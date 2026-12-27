/* ---------- carro fantasma ----------
   Grava o caminho da melhor fuga neste aparelho e a repete ao lado da partida, sem bater em nada.
   Vem desligado; liga nas Opções */
const GHOST = { rate: 8, most: 20 * 60 * 8, at: 'fuga-fantasma' };
let ghostOn = false,
  ghost = null,
  trail = null; // o que está sendo gravado agora
try {
  ghostOn = localStorage.getItem('fuga-fantasma-ligado') === 'sim';
} catch (e) {}
/* cada ponto vira quatro letras: passo em x, passo em y, ângulo e altura */
const packPoint = (dx, dy, a, z) => String.fromCharCode(2100 + clamp(dx, -2000, 2000), 2100 + clamp(dy, -2000, 2000), 100 + Math.round((((a % TAU) + TAU) % TAU) * 57.2958), 100 + clamp(Math.round(z), 0, 900));
function readGhost() {
  try {
    const o = JSON.parse(localStorage.getItem(GHOST.at) || 'null');
    if (!o || typeof o.d !== 'string' || !(o.d.length > 40)) return null;
    const pts = [];
    let x = 0,
      y = 0;
    for (let i = 0; i + 3 < o.d.length; i += 4) {
      x += o.d.charCodeAt(i) - 2100;
      y += o.d.charCodeAt(i + 1) - 2100;
      pts.push([x, y, (o.d.charCodeAt(i + 2) - 100) / 57.2958, o.d.charCodeAt(i + 3) - 100]);
    }
    const id = CARS.some((c) => c.id === o.car) ? o.car : 'classico',
      model = customModel(id, o.look || {});
    return { score: +o.score || 0, pts, model: model.body && model.wheels ? model : PLAYER.classico, done: false };
  } catch (e) {
    return null;
  }
}
function resetGhost() {
  trail = policeMode() ? null : { d: [], x: 0, y: 0, car: P.kind, look: P.look };
  ghost = ghostOn && !policeMode() && state !== 'menu' ? readGhost() : null;
}
function updateGhost() {
  if (trail && trail.d.length < GHOST.most && T * GHOST.rate >= trail.d.length) {
    const c = foot ? foot.car : P,
      dx = Math.round(c.x - trail.x),
      dy = Math.round(c.y - trail.y);
    trail.d.push(packPoint(dx, dy, c.a, c.z || 0));
    trail.x += clamp(dx, -2000, 2000);
    trail.y += clamp(dy, -2000, 2000);
  }
  if (ghost && !ghost.done && T * GHOST.rate > ghost.pts.length) {
    ghost.done = true;
    say('VOCÊ DUROU MAIS QUE O FANTASMA!');
  }
}
/* só guarda se foi melhor que a gravada, sem trapaça nem painel de testes */
function keepGhost(value) {
  const run = trail;
  trail = null;
  if (!run || run.d.length < 40 || save.troll || (fair && fair.broken) || (typeof dev !== 'undefined' && dev.cheated)) return;
  try {
    const old = JSON.parse(localStorage.getItem(GHOST.at) || 'null');
    if (old && old.score >= value) return;
    localStorage.setItem(GHOST.at, JSON.stringify({ score: value, car: run.car, look: run.look, d: run.d.join('') }));
  } catch (e) {}
}
function ghostNow() {
  if (!ghost || ghost.done || state !== 'play' || arrest) return null;
  const t = T * GHOST.rate,
    i = Math.min(Math.floor(t), ghost.pts.length - 2),
    a = ghost.pts[i],
    b = ghost.pts[i + 1],
    k = clamp(t - i, 0, 1);
  return { x: lerp(a[0], b[0], k), y: lerp(a[1], b[1], k), a: a[2] + wrap(b[2] - a[2]) * k, z: lerp(a[3], b[3], k), v: Math.hypot(b[0] - a[0], b[1] - a[1]) * GHOST.rate };
}
function drawGhost(now) {
  const q = ghostNow();
  if (!q || Math.hypot(q.x - P.x, q.y - P.y) < 30 || Math.hypot(q.x - camX, q.y - camY) > 1500) return;
  const y = groundAt(q.x, q.y) + q.z;
  putVehicle(ghost.model, q.x, y, q.y, q.a, { flash: 2, spin: (q.v * now) / 1000 });
  decal(CELL.ring, q.x, q.y, 44, '#1668ff', 0.9, false);
  addLight(q.x, y + 20, q.y, 130, '#2f8bff', 0.9);
}
function drawGhostNote(px, py) {
  const q = ghostNow();
  if (!q) return;
  const ahead = ((q.y - py) * (P.vy > 0 ? 1 : -1)) / 8,
    far = Math.abs(ahead) < 6 ? 'Lado a lado com o fantasma' : 'Fantasma ' + Math.round(Math.abs(ahead)).toLocaleString('pt-BR') + ' m ' + (ahead > 0 ? 'à frente' : 'atrás');
  g.font = '700 13px system-ui, sans-serif';
  g.textAlign = 'center';
  g.lineWidth = 4;
  g.strokeStyle = '#06141cd0';
  g.fillStyle = '#9fecff';
  g.strokeText(far, W / 2, 200);
  g.fillText(far, W / 2, 200);
}
function renderGhostSwitch() {
  const has = Boolean(readGhost());
  $('ghostOn').setAttribute('aria-checked', String(ghostOn));
  $('ghostOn').querySelector('span').textContent = (ghostOn ? 'Ligado. ' : 'Desligado. ') + (has ? 'Corra ao lado da sua melhor fuga gravada.' : 'Sua próxima fuga já será gravada para você correr contra ela.');
}
$('ghostOn').onclick = () => {
  ghostOn = !ghostOn;
  try {
    localStorage.setItem('fuga-fantasma-ligado', ghostOn ? 'sim' : 'nao');
  } catch (e) {}
  renderGhostSwitch();
};
