/* ---------- entrega do carro ----------
   Cena de poucos segundos depois da compra: o carro cai do céu, a câmera dá a volta, ele salta girando e fica pronto para dirigir */
const REVEAL = { drop: 0.9, land: 1.5, hop: 3.7, down: 4.75, end: 5.4 };
let reveal = null;
function showReveal(code) {
  if (state !== 'menu') $('toHome').onclick();
  if (gameMode !== 'fuga') gameMode = 'fuga';
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)();
    AC.resume();
  } catch (e) {}
  reset();
  renderHome();
  $('shop').hidden = true;
  $('revealName').textContent = CARS.find((c) => c.id === save.car).name;
  $('revealCode').textContent = code || '';
  $('revealKeep').hidden = !code;
  $('revealCopy').textContent = 'Copiar código';
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  reveal = { t: still ? REVEAL.end : 0, a: P.a, done: {} };
  $('game').classList.add('reveal');
  $('reveal').className = '';
  $('reveal').hidden = false;
  if (!still) [98, 104, 110, 117, 123].forEach((f, i) => beep(f, 0.22, i * 0.17, 0.05, 'sawtooth'));
}
function hideReveal() {
  if (!reveal) return;
  reveal = null;
  shake = 0;
  $('reveal').hidden = true;
  $('game').classList.remove('reveal');
  reset();
  renderHome();
}
const once = (key, at, fn) => {
  if (reveal.t < at || reveal.done[key]) return;
  reveal.done[key] = true;
  /* quem pulou a cena não ouve tudo de uma vez */
  if (reveal.t < at + 0.3) fn();
};
function touchDown(big) {
  shake = big ? 11 : 7;
  thud();
  if (big) boom();
  part(4, P.x, P.y, 0, 0, 0.6, big ? 170 : 110, '#38d9ff');
  part(4, P.x, P.y, 0, 0, 0.45, big ? 110 : 70, '#ff9a2e');
  sparks(P.x, P.y, big ? 46 : 24);
  for (let i = 0; i < (big ? 9 : 5); i++) {
    const a = rnd(0, TAU);
    part(0, P.x + Math.cos(a) * 44, P.y + Math.sin(a) * 44, Math.cos(a) * 170, Math.sin(a) * 170, rnd(0.35, 0.7), rnd(6, 11), '#cfd8e6');
  }
}
function stepReveal(fd) {
  const r = reveal;
  r.t += fd;
  const { t } = r,
    R = REVEAL,
    fall = clamp((t - R.drop) / (R.land - R.drop), 0, 1),
    leap = clamp((t - R.hop) / (R.down - R.hop), 0, 1),
    turn = leap * leap * (3 - 2 * leap),
    settle = t > R.land ? Math.abs(Math.sin((t - R.land) * 9)) * 13 * Math.exp(-(t - R.land) * 5) : 0;
  P.z = P.pz = fall < 1 ? 560 * (1 - fall * fall) : settle + 62 * 4 * leap * (1 - leap);
  P.a = P.pa = r.a + turn * TAU;
  P.steer = t > R.land && t < R.hop ? Math.sin((t - R.land) * 3.2) * 0.8 : 0;
  updateParts(fd);
  shake *= Math.exp(-7 * fd);
  once('fall', R.drop, whoosh);
  once('land', R.land, () => {
    touchDown(true);
    [262, 330, 392, 523, 659, 784].forEach((f, i) => beep(f, 0.3, 0.12 + i * 0.09, 0.05, 'triangle'));
  });
  once('hop', R.hop, () => {
    whoosh();
    sparks(P.x, P.y, 20);
  });
  once('down', R.down, () => {
    touchDown(false);
    [523, 659, 784, 1047].forEach((f) => beep(f, 0.7, 0.05, 0.03, 'triangle'));
  });
  if (leap > 0 && leap < 0.8) for (const s of [-1, 1]) part(1, P.x - Math.cos(P.a) * 30 + Math.sin(P.a) * s * 12, P.y - Math.sin(P.a) * 30 - Math.cos(P.a) * s * 12, rnd(-70, 70), rnd(-70, 70), 0.35, 3, s > 0 ? '#ff9a2e' : '#38d9ff');
  const stage = (t >= R.land ? 'landed ' : '') + (t >= R.down ? 'ready' : '');
  if ($('reveal').className !== stage) $('reveal').className = stage;
}
function revealCamera(goal) {
  const { t } = reveal,
    k = clamp((t - REVEAL.land) / (REVEAL.end - REVEAL.land), 0, 1),
    round = k * k * (3 - 2 * k),
    near = clamp(135 / Math.min(W / H, 1.3), 205, 330);
  goal.yaw = -2.9 + round * (TAU + 0.6) + Math.sin(Math.max(0, t - REVEAL.end) / 5) * 0.5;
  goal.pitch = lerp(0.13, 0.34, round);
  goal.dist = near * (t < REVEAL.land ? 1.1 : lerp(0.82, 1, round));
  goal.up = t < REVEAL.land ? 34 : lerp(20, 2, round) + (t > REVEAL.hop ? P.z * 0.6 : 0);
}
/* alvo aceso no asfalto antes da queda e brilho em volta do carro depois */
function drawReveal(px, py, ph, now) {
  const { t } = reveal,
    ground = groundAt(px, py);
  if (t < REVEAL.land) {
    for (let i = 0; i < 3; i++) {
      const k = (t * 1.5 + i / 3) % 1;
      decal(CELL.ring, px, py, 110 * (1 - k) + 14, '#38d9ff', k * Math.min(1, t * 3), true, ground + 1);
    }
    addLight(px, ground + 30, py, 260, '#38d9ff', Math.min(1.6, t * 2));
  } else {
    const glow = 0.45 + 0.6 * Math.exp(-(t - REVEAL.land) * 2);
    decal(CELL.ring, px, py, 62 + Math.sin(now / 300) * 3, '#ff9a2e', glow, true, ground + 1);
    addLight(px, ground + 40, py, 230, '#ff9a2e', glow);
  }
}
$('reveal').addEventListener('click', (e) => {
  if (reveal && reveal.t < REVEAL.end && !e.target.closest('button')) reveal.t = REVEAL.end;
});
$('revealGo').onclick = () => {
  hideReveal();
  start();
};
$('revealShop').onclick = () => {
  hideReveal();
  shopTab = 'carros';
  renderShop();
  $('shop').hidden = false;
};
$('revealCopy').onclick = async () => {
  const b = $('revealCopy');
  try {
    await navigator.clipboard.writeText($('revealCode').textContent);
    b.textContent = 'Copiado!';
  } catch (e) {
    getSelection().selectAllChildren($('revealCode'));
    b.textContent = document.execCommand('copy') ? 'Copiado!' : 'Selecione e copie';
  }
};
