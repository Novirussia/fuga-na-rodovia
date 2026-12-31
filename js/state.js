/* ---------- estado ---------- */
let P,
  cops,
  boxes,
  oils,
  strips,
  units,
  shots,
  skids,
  parts,
  wrecks,
  barriers,
  T,
  score,
  state = 'menu',
  spawnT,
  unitT,
  spikeT,
  blockT,
  level,
  biome,
  msgT = 0,
  shake = 0,
  pulse = 0,
  bust = 0,
  flash = 0,
  overT = 0,
  nextBox,
  best = 0;
let nextGas = 0,
  heli = null,
  heliT = 0,
  kills = 0,
  got = 0,
  dist = 0,
  endId = 0;
const bestKey = (m = gameMode) => (m === 'policia' ? 'fuga-best-policia' : 'fuga-best');
let camX = 0,
  camY = 0,
  lookX = 0,
  lookY = 0,
  zoom = 1;
try {
  best = +localStorage.getItem(bestKey()) || 0;
} catch (e) {}
function car(x, y, a, o) {
  return Object.assign({ x, y, a, px: x, py: y, pa: a, vx: 0, vy: 0, steer: 0, flash: 0, stun: 0 }, o);
}
function reset() {
  const a = Math.atan2(-1, -0.17);
  const m = policeMode() ? patrolCar() : myCar();
  P = car(0, 0, a, { ...m, max: m.hp, nitro: 0, shield: 0, oil: 0, oilT: 0, flat: 0, fuel: 100 });
  P.vx = Math.cos(a) * 200;
  P.vy = Math.sin(a) * 200;
  cops = [];
  boxes = [];
  oils = [];
  strips = [];
  units = [];
  shots = [];
  skids = [];
  parts = [];
  wrecks = [];
  barriers = [];
  ramps = [];
  rampT = 9;
  jumps = flights = 0;
  resetChase();
  resetTools();
  resetFoot();
  resetGuards();
  resetWar();
  resetVillages();
  resetTown();
  resetTrechos();
  resetCalls();
  makePlan();
  resetSky();
  resetFair();
  resetSkim();
  resetGloria();
  resetHands();
  resetDragon();
  resetSkill();
  resetKeeper();
  resetGhost();
  resetClown();
  cells.clear();
  T = 0;
  habitTalkT = 20;
  score = 0;
  kills = got = dist = earned = 0;
  heli = null;
  heliT = 0;
  spawnT = 1.2;
  unitT = 14;
  spikeT = 10;
  blockT = 40;
  level = 1;
  biome = 0;
  bust = 0;
  shake = 0;
  pulse = 0;
  flash = 0;
  overT = 0;
  camX = P.x;
  camY = P.y;
  lookX = lookY = 0;
  zoom = baseZ;
  nextBox = -330;
  if (!policeMode()) addBox(nextBox, 'N');
  nextBox = -1600;
  nextGas = -2600;
}
function say(t) {
  $('msg').textContent = t;
  msgT = 1.8;
}
function addBox(y, k, x = roadX(y) + rnd(-0.36, 0.36) * ROAD) {
  const ks = policeMode() ? [...'SSBBRNE+P$'] : [...'$NE+PO'];
  boxes.push({ x, y, k: k || ks[(Math.random() * ks.length) | 0] });
}
/* fora da pista os itens aparecem no caminho do carro, longe de árvores e casas */
function wildBox(k) {
  if (inTown(P)) return townBox(k);
  const a = Math.atan2(P.vy, P.vx) + rnd(-0.32, 0.32),
    far = Math.max(H / zoom, 900) * 0.72;
  let x = P.x + Math.cos(a) * far,
    y = P.y + Math.sin(a) * far;
  const i = Math.floor(y / 150);
  for (let n = i - 1; n <= i + 1; n++)
    for (const o of cell(n))
      if (Math.hypot(o.x - x, o.y - y) < o.r + 44) x += (x < o.x ? -1 : 1) * (o.r + 50);
  addBox(y, k, x);
}
function wildItems(dt, speed) {
  if (Math.abs(P.x - roadX(P.y)) < ROAD / 2 + 50) return (P.wild = undefined);
  P.wild = (P.wild ?? 700) + speed * dt;
  if (P.wild < 1250) return;
  P.wild = rnd(0, 250);
  wildBox(!policeMode() && P.fuel < 60 && Math.random() < 0.35 ? 'G' : undefined);
}
function part(t, x, y, vx, vy, life, r, col) {
  if (parts.length > 260) parts.shift();
  parts.push({ t, x, y, vx, vy, life, max: life, r, col, a: rnd(0, TAU), va: rnd(-12, 12) });
}
function sparks(x, y, n) {
  for (let i = 0; i < n; i++) {
    const a = rnd(0, TAU),
      v = rnd(120, 420);
    part(1, x, y, Math.cos(a) * v, Math.sin(a) * v, rnd(0.15, 0.45), 2, '#ffdf7a');
  }
}
function debris(x, y, n, col) {
  for (let i = 0; i < n; i++) {
    const a = rnd(0, TAU),
      v = rnd(60, 330);
    part(2, x, y, Math.cos(a) * v, Math.sin(a) * v, rnd(0.7, 1.6), rnd(3, 8), i % 3 ? col : '#9fc4e0');
  }
}
function smoke(x, y, col, r) {
  part(0, x, y, rnd(-25, 25), rnd(-25, 25), rnd(0.5, 1), r, col);
}
function explode(c) {
  sparks(c.x, c.y, 26);
  debris(c.x, c.y, 18, '#2b313d');
  for (let i = 0; i < 12; i++)
    part(3, c.x + rnd(-16, 16), c.y + rnd(-16, 16), rnd(-90, 90), rnd(-90, 90), rnd(0.3, 0.8), rnd(20, 40));
  for (let i = 0; i < 8; i++) smoke(c.x + rnd(-20, 20), c.y + rnd(-20, 20), '#22252b', rnd(12, 24));
  part(4, c.x, c.y, 0, 0, 0.45, 110, '#ffd25a');
  wrecks.push({
    x: c.x,
    y: c.y,
    a: c.a,
    vx: c.vx * 0.7,
    vy: c.vy * 0.7,
    va: rnd(6, 11) * (Math.random() < 0.5 ? -1 : 1),
    model: c.t.model,
    life: 6,
  });
  if (wrecks.length > 8) wrecks.shift();
  const d = Math.hypot(c.x - P.x, c.y - P.y);
  if (d < 700) {
    shake = Math.max(shake, 12 * (1 - d / 700));
    boom();
  }
}
function hurt(d, by = 'batida') {
  if (P.shield > 0 || P.air || state !== 'play') return;
  if (guarded()) d *= GUARD.cover; // a escolta segura parte do impacto
  damage[by] += d;
  P.hp -= d;
  P.flash = 0.12;
  shake = Math.min(14, shake + d * 0.7);
}

/* coloca a viatura fora da tela: frente, lados ou trás */
function place(c) {
  if (inTown(P) && placeInTown(c)) return;
  const head = Math.atan2(P.vy, P.vx),
    q = cops.some((o) => o.lane) ? rnd(0.3, 1) : Math.random(); // uma de frente por vez
  if (q >= 0.3 && trechoPlace(c)) return;
  const rel =
    q < 0.3 ? rnd(-0.6, 0.6) : q < 0.72 ? rnd(0.9, 2.2) * (Math.random() < 0.5 ? -1 : 1) : rnd(2.4, 3.9);
  let R = 450;
  do {
    R += 40;
    c.x = c.px = P.x + Math.cos(head + rel) * R;
    c.y = c.py = P.y + Math.sin(head + rel) * R;
  } while (R < 1350 && onScreen(c.x, c.y, 60));
  c.a = c.pa = Math.atan2(P.y - c.y, P.x - c.x);
  c.vx = Math.cos(c.a) * c.t.max * pace() * 0.85;
  c.vy = Math.sin(c.a) * c.t.max * pace() * 0.85;
  c.aim = c.burst = c.lane = 0;
  if (q >= 0.3) return;
  /* de frente: já entra numa faixa ao lado, reta e em velocidade de cruzar */
  const known = recall(favorite), // fecha o lado para onde ele costuma desviar
    s = known || (rel < 0 ? -1 : 1),
    far = Math.hypot(c.x - P.x, c.y - P.y),
    off = s * rnd(95, 150),
    v = c.t.max * pace() * PASS.slow;
  c.x = c.px = P.x + Math.cos(head) * far - Math.sin(head) * off;
  c.y = c.py = P.y + Math.sin(head) * far + Math.cos(head) * off;
  c.a = c.pa = wrap(head + Math.PI);
  c.vx = Math.cos(c.a) * v;
  c.vy = Math.sin(c.a) * v;
  c.lane = s;
  if (known) habitRadio(known > 0 ? 'direita' : 'esquerda');
}
function spawnCop(type) {
  const avail = TYPES.filter((t) => T >= t.at && !(t.few && cops.filter((c) => c.t === t).length >= t.few)),
    t = type || (inGloria() ? CAATINGA_CAR : null) || plannedType(avail) || (Math.random() < 0.35 ? avail[avail.length - 1] : avail[(Math.random() * avail.length) | 0]);
  const c = car(0, 0, 0, {
    t,
    l: t.l,
    w: t.w,
    mass: t.mass,
    hp: t.hp,
    max: t.hp,
    off: rnd(-35, 35),
    cool: rnd(1, 2.5),
    aim: 0,
    burst: 0,
    skill: rnd(2, 4),
    charge: 0,
  });
  place(c);
  cops.push(c);
}
function spawnUnit() {
  const bait = guardedBox(),
    y = bait ? bait.y : P.y - (Math.max(H / zoom, 800) * 0.75 + rnd(150, 500)),
    s = bait ? (bait.x < roadX(bait.y) ? -1 : 1) : Math.random() < 0.5 ? -1 : 1;
  if (trechoNear(y, 150)) return;
  units.push(
    car(roadX(y) + s * (ROAD / 2 + 22), y, -Math.PI / 2 + s * -0.5, {
      t: SUV,
      l: 58,
      w: 32,
      mass: 5,
      hp: 70,
      max: 70,
      cool: 0.6,
      aim: 0,
      burst: 0,
      side: s,
      fixed: true,
    }),
  );
}
function spawnSpikes() {
  const y = P.y - (Math.max(H / zoom, 800) * 0.65 + rnd(100, 400)),
    lane = recall(favoriteLane), // a faixa onde ele mais anda
    way = travel(),
    s = lane === 2 || !lane ? (Math.random() < 0.5 ? -1 : 1) : (lane - 2) * way;
  if (trechoNear(y, 150)) return;
  if (lane) habitRadio(lane === 2 ? 'meio' : s * way > 0 ? 'direita' : 'esquerda');
  strips.push({ x: roadX(y) + (lane === 2 ? rnd(-0.05, 0.05) : s * rnd(0.16, 0.26)) * ROAD, y, len: rnd(150, 210), life: 25 });
  units.push(
    car(roadX(y) + s * (ROAD / 2 + 24), y + 34, -Math.PI / 2, {
      t: VIAT,
      l: 50,
      w: 26,
      mass: 4,
      hp: 45,
      max: 45,
      cool: 99,
      aim: 0,
      burst: 0,
      side: s,
      fixed: true,
      quiet: true,
    }),
  );
}
/* bloqueio: viaturas fecham um lado da via e uma fileira de spikes fecha o outro.
   Dá para sair pelo acostamento, encarar os spikes ou abrir caminho na batida */
function spawnBlock() {
  const dir = P.vy > 100 ? 1 : -1,
    y = P.y + dir * (Math.max(H / zoom, 900) * 0.95 + 200),
    s = Math.random() < 0.5 ? -1 : 1,
    half = ROAD / 2,
    n = 4;
  if (trechoNear(y, 1100)) return;
  for (let i = 0; i < n; i++) {
    const t = i % 2 ? SUV : VIAT,
      x = roadX(y) + s * (i + 0.5) * (half / n);
    units.push(
      car(x, y + rnd(-7, 7), (i % 2 ? Math.PI : 0) + rnd(-0.14, 0.14), {
        t,
        l: t.l,
        w: t.w,
        mass: 5,
        hp: 80,
        max: 80,
        cool: rnd(0.2, 1),
        aim: 0,
        burst: 0,
        side: s,
        fixed: true,
        block: true,
        quiet: t === VIAT,
      }),
    );
    barriers.push({ x, y: y - dir * 74, a: rnd(-0.1, 0.1) });
  }
  /* se ele sempre foge pelo mesmo acostamento, uma viatura espera ali; o outro fica livre */
  const exit = recall(favoriteExit);
  if (exit)
    units.push(car(roadX(y) + exit * -dir * (half + 34), y, rnd(-0.14, 0.14), { t: SUV, l: SUV.l, w: SUV.w, mass: 5, hp: 80, max: 80, cool: 1, aim: 0, burst: 0, side: exit * -dir, fixed: true, block: true }));
  strips.push({ x: roadX(y) - s * half * 0.5, y, len: half - 8, life: 40, block: true });
  /* rampa do lado das viaturas: quem acertar passa voando */
  const ry = y - dir * 215;
  spawnRamp(roadX(ry) + s * half * 0.5, ry, dir, true);
  rampT = Math.max(rampT, 14);
  say('BLOQUEIO NA RODOVIA!');
  radio(exit ? 'acostamento' : 'bloqueio');
}
