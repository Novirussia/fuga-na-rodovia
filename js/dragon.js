/* ---------- Dragão E9 ----------
   Hipercarro elétrico. SALTO tira o carro do chão sem rampa; PILOTO desvia sozinho por alguns segundos.
   As duas habilidades recarregam, então continuam sendo escolha de quem dirige */
const DRAGON = { hop: 9, pilot: 7, rest: 17 };
const dragon = { hop: 0, pilot: 0, rest: 0, aim: null };
const hasDragon = () => P.kind === 'dragao' && !foot && !policeMode();
function resetDragon() {
  dragon.hop = 2;
  dragon.pilot = 0;
  dragon.rest = 2;
  dragon.aim = null;
}
function hop() {
  if (state !== 'play' || arrest || !hasDragon() || dragon.hop > 0 || P.air || P.fuel <= 0) return;
  dragon.hop = DRAGON.hop;
  P.air = P.hopping = true;
  P.vz = 235;
  P.slow = 0.75;
  P.from = { y: P.y, dir: P.vy > 0 ? 1 : -1 };
  whoosh();
  for (let i = 0; i < 12; i++) part(1, P.x, P.y, rnd(-200, 200), rnd(-200, 200), 0.4, 3, '#ff9a2e');
  part(4, P.x, P.y, 0, 0, 0.35, 70, '#ff9a2e');
}
function pilot() {
  if (state !== 'play' || arrest || !hasDragon() || dragon.rest > 0 || dragon.pilot > 0) return;
  dragon.pilot = DRAGON.pilot;
  dragon.aim = P.a;
  say('PILOTO AUTOMÁTICO');
  [660, 990, 1320].forEach((f, i) => beep(f, 0.08, i * 0.07, 0.04, 'sine'));
}
/* perigo de seguir por um ângulo: olha pouco mais de um segundo à frente */
function pathRisk(a, v, dangers) {
  const ca = Math.cos(a),
    sa = Math.sin(a);
  let risk = 0;
  for (const o of dangers) {
    let near = 1e9;
    for (let t = 0.12; t < 1.25; t += 0.16) {
      const gap = Math.hypot(P.x + ca * v * t - o.x - o.vx * t, P.y + sa * v * t - o.y - o.vy * t) - o.r;
      if (gap < near) near = gap + t * 14;
    }
    if (near < 46) risk += o.w * (1 - near / 46) ** 2 + (near < 0 ? o.w : 0);
  }
  return risk;
}
function lookAround() {
  const list = [],
    see = (x, y, r, w, vx = 0, vy = 0) => Math.hypot(x - P.x, y - P.y) < 950 && list.push({ x, y, r, w, vx, vy });
  for (const c of cops) see(c.x, c.y, 34, 3, c.vx, c.vy);
  for (const u of units) see(u.x, u.y, 40, 4);
  for (const s of strips) if (!s.ally) for (let k = -1; k <= 1; k += 0.5) see(s.x + k * s.len, s.y, 20, 3.4);
  for (const o of oils) see(o.x, o.y, 20, 0.8);
  for (const q of barriers) see(q.x, q.y, 24, 3);
  for (let i = Math.floor((P.y - 900) / 150); i <= Math.floor((P.y + 900) / 150); i++) for (const o of cell(i)) if (!(o.hide > 0) && !o.gone) see(o.x, o.y, (o.r || 10) + 16, 2.4);
  return list;
}
/* escolhe o caminho mais livre perto de onde a pessoa quer ir */
function pilotSteer(dt) {
  const v = Math.max(260, Math.hypot(P.vx, P.vy)),
    dir = P.vy > 0 ? 1 : -1,
    held = Math.hypot(input.x, input.y) > 0.12,
    want = held ? Math.atan2(input.y, input.x) : Math.atan2(dir * 320, roadX(P.y + dir * 320) - P.x),
    dangers = lookAround();
  let best = P.a,
    low = 1e9;
  for (let k = -9; k <= 9; k++) {
    const a = P.a + k * 0.13,
      x = P.x + Math.cos(a) * v * 0.7,
      y = P.y + Math.sin(a) * v * 0.7,
      out = Math.max(0, Math.abs(x - roadX(y)) - ROAD * 0.44) / 90,
      cost = pathRisk(a, v, dangers) * 3 + Math.abs(wrap(a - want)) * (held ? 0.4 : 0.45) + Math.abs(wrap(a - dragon.aim)) * 0.35 + Math.min(out, 2) * 0.5;
    if (cost < low) {
      low = cost;
      best = a;
    }
  }
  dragon.aim = best;
  /* bloqueio sem saída logo à frente: usa o salto se ele estiver pronto */
  if (dragon.hop <= 0 && !P.air && strips.some((s) => s.block && (s.y - P.y) * P.vy > 0 && Math.abs(s.y - P.y) < v * 0.42 && Math.abs(P.x - roadX(P.y)) < ROAD / 2)) hop();
  return clamp(wrap(best - P.a) * 5, -1, 1);
}
function updateDragon(dt) {
  if (!hasDragon()) return;
  dragon.hop = Math.max(0, dragon.hop - dt);
  if (dragon.pilot > 0) {
    dragon.pilot -= dt;
    if (dragon.pilot <= 0) {
      dragon.rest = DRAGON.rest;
      say('Piloto desligado: é com você');
      beep(440, 0.12, 0, 0.04, 'sine');
    }
  } else dragon.rest = Math.max(0, dragon.rest - dt);
}
function drawDragon(px, py, ph, now) {
  if (!hasDragon() || dragon.pilot <= 0) return;
  const pulse_ = 0.6 + Math.sin(now / 110) * 0.2;
  decal(CELL.ring, px, py, 46 + Math.sin(now / 160) * 4, '#38d9ff', pulse_, true, ph + 1);
  addLight(px, ph + 26, py, 190, '#38d9ff', 0.8);
  /* caminho que ele escolheu */
  const a = dragon.aim,
    ca = Math.cos(a),
    sa = Math.sin(a);
  for (let i = 0; i < 5; i++) {
    const d = 56 + ((i * 34 + now / 6) % 170);
    decal(CELL.soft, px + ca * d, py + sa * d, 15 - d / 24, '#38d9ff', 0.9 * (1 - d / 240), true);
  }
}
function dragonButtons() {
  const on = hasDragon() && state === 'play' && !arrest,
    tag = (id, name, wait, active) =>
      set(id, on ? (active ? 'on' + Math.ceil(dragon.pilot) : wait > 0 ? 'w' + Math.ceil(wait) : 'ok') : '', (e, v) => {
        e.hidden = !v;
        if (!v) return;
        e.classList.toggle('wait', v[0] === 'w');
        e.classList.toggle('on', v[0] === 'o' && v[1] === 'n');
        e.textContent = v === 'ok' ? name : name + '\n' + v.replace(/\D/g, '') + 's';
      });
  tag('bHop', 'SALTO', dragon.hop, false);
  tag('bPilot', 'PILOTO', dragon.rest, dragon.pilot > 0);
}
for (const [id, fn] of [
  ['bHop', hop],
  ['bPilot', pilot],
])
  $(id).addEventListener('pointerdown', (e) => {
    e.preventDefault();
    fn();
  });
addEventListener('keydown', (e) => {
  if (e.repeat || /INPUT/.test(e.target.tagName)) return;
  if (/^e$/i.test(e.key)) hop();
  if (/^q$/i.test(e.key)) pilot();
});
