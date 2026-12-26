/* ---------- modo polícia ----------
   Você dirige a viatura: bata no fugitivo até ele parar, antes que o tempo acabe */
const RANKS = [
  { at: 0, name: 'Viatura', model: POLICE.car, l: 50, w: 26, vmax: 540, acc: 1000, turn: 6.2, hp: 170, mass: 2.4, flatT: 3 },
  { at: 4, name: 'Interceptador', model: POLICE.fast, l: 52, w: 25, vmax: 590, acc: 1120, turn: 6.4, hp: 200, mass: 2.6, flatT: 3 },
  { at: 9, name: 'Federal', model: POLICE.fed, l: 54, w: 27, vmax: 640, acc: 1240, turn: 6.4, hp: 250, mass: 3, flatT: 2.5 },
];
const WANTED = ['classico', 'hatch', 'muscle', 'rally', 'super', 'picape', 'hiper', 'monstro', 'blindada'];
let runners = [],
  clock_ = 0,
  nextRunner = 0;
const policeMode = () => gameMode === 'policia';
const patrolCar = () => {
  const { model, l, w, vmax, acc, turn, hp, mass, flatT } = RANKS[0];
  return { model, l, w, vmax, acc, turn, hp, mass, flatT, look: {} };
};
function resetChase() {
  runners = [];
  suspect = null;
  clock_ = 60;
  nextRunner = 0.8;
}
function spawnRunner() {
  const n = kills,
    id = WANTED[n < 9 ? n : (Math.random() * 9) | 0],
    c = CARS.find((q) => q.id === id),
    paints = Object.keys(LOOKS.cor.list),
    y = P.y - (n ? 850 : 520),
    hp = Math.min(55 + n * 16, 260);
  runners.push(
    car(roadX(y) + rnd(-0.3, 0.3) * ROAD, y, -Math.PI / 2, {
      model: customModel(id, { cor: paints[(Math.random() * paints.length) | 0] }),
      name: c.name,
      l: c.l,
      w: c.w,
      mass: Math.min(c.mass, 2.4),
      hp,
      max: hp,
      top: Math.min(405 + n * 15, 590),
      vy: -380,
      lane: 0,
      laneT: 0,
      turbo: 0,
      turboT: rnd(4, 7),
      oilT: rnd(3, 6),
      spikeT: rnd(6, 9),
      cool: 2,
      aim: 0,
      burst: 0,
    }),
  );
  radio('alvo', { car: c.name });
}
function updateChase(dt, alive) {
  if (alive) {
    clock_ -= dt;
    if (!suspect && !runners.some((c) => !c.caught)) {
      nextRunner -= dt;
      if (nextRunner <= 0) spawnRunner();
    }
    if (clock_ < 10 && Math.floor(clock_) !== Math.floor(clock_ + dt)) beep(1200, 0.06);
  }
  const level = kills;
  for (const c of runners) {
    if (c.caught) {
      c.caught -= dt;
      c.a += c.whirl * dt * Math.min(1, c.caught / 2);
      drive(c, dt, 0, 0, 0, 0, 1.4);
      if (Math.random() < 0.3) smoke(c.x, c.y, '#cfd3da', 9);
      continue;
    }
    const gap = P.y - c.y, // positivo: o fugitivo está na frente
      d = Math.hypot(P.x - c.x, P.y - c.y);
    c.stun -= dt;
    c.laneT -= dt;
    c.turbo -= dt;
    c.turboT -= dt;
    if (c.laneT <= 0) {
      /* com você colado, foge para o lado mais livre */
      const side = d < 220 ? Math.sign(c.x - P.x || 1) : Math.random() < 0.5 ? -1 : 1;
      c.lane = clamp(side * rnd(0.1, 0.4), -0.4, 0.4) * ROAD;
      c.laneT = rnd(0.7, 2.2) / (1 + level * 0.06);
    }
    if (c.turboT <= 0 && d < 260) {
      c.turbo = 1.1 + Math.min(level, 10) * 0.06;
      c.turboT = rnd(6, 9);
    }
    const goal = Math.atan2(-240, roadX(c.y - 240) + c.lane - c.x),
      far = gap > 1100 ? 0.62 : gap > 750 ? 0.82 : gap < -120 ? 0.7 : 1,
      top = c.top * far * (c.turbo > 0 ? 1.35 : 1) * (c.stun > 0 ? 0.35 : 1);
    drive(c, dt, clamp(wrap(goal - c.a) * 3, -1, 1), c.turbo > 0 ? 1200 : 620, top, 3.4, 6);
    if (c.turbo > 0) part(3, c.x - Math.cos(c.a) * 28, c.y - Math.sin(c.a) * 28, 0, 0, 0.2, 12);
    if (alive && gap > 0) {
      c.oilT -= dt;
      if (level >= 2 && c.oilT <= 0 && d < 520) {
        oils.push({ x: c.x, y: c.y + 34, life: 8 });
        c.oilT = rnd(3, 6);
      }
      c.spikeT -= dt;
      if (level >= 6 && c.spikeT <= 0 && d < 560 && d > 150) {
        strips.push({ x: c.x, y: c.y + 60, len: 100, life: 8 });
        c.spikeT = rnd(6, 10);
      }
      if (level >= 4 && !c.model.armed) aimAt(c, dt, 480);
      if (c.burst > 0) openedFire(c);
    }
    hitProps(c);
    trapRunner(c);
    const h = collide(P, c);
    if (h) {
      c.hp -= h > 50 ? h * 0.17 * (P.nitro > 0 ? 1.5 : 1) : 14 * dt;
      if (h > 90) hurt(h * 0.012);
    }
    if (c.hp < c.max * 0.6 && Math.random() < 0.25) smoke(c.x + Math.cos(c.a) * 14, c.y + Math.sin(c.a) * 14, '#30333a', rnd(6, 11));
    if (alive && c.hp <= 0) (bails(c) ? bailOut : capture)(c);
  }
  updateSuspect(dt, alive);
  updateAllies(dt, alive);
  runners = runners.filter((c) => (c.caught === undefined || c.caught > 0) && Math.abs(c.y - P.y) < 3200);
  /* óleo do fugitivo: a viatura desliza */
  P.slip = Math.max(0, (P.slip || 0) - dt);
  if (!P.air && !foot) for (const o of oils) if (Math.hypot(o.x - P.x, o.y - P.y) < 30) P.slip = 0.9;
}
function capture(c) {
  c.caught = 3.2;
  c.whirl = rnd(5, 8) * (Math.random() < 0.5 ? -1 : 1);
  c.aim = c.burst = 0;
  kills++;
  const cash = 400 + 60 * kills;
  score += 500 + 100 * kills + 10 * Math.floor(clamp(clock_, 0, 99));
  earn(cash);
  clock_ = Math.min(99, clock_ + Math.max(13, 24 - kills * 0.6));
  nextRunner = 1.6;
  P.hp = Math.min(P.max, P.hp + P.max * 0.15);
  part(4, c.x, c.y, 0, 0, 0.4, 90, '#4fb0ff');
  sparks(c.x, c.y, 24);
  shake = Math.max(shake, 8);
  beep(660, 0.09);
  beep(880, 0.09, 0.09);
  beep(1320, 0.16, 0.18);
  const rank = RANKS.find((r) => r.at === kills);
  if (rank) {
    const { model, l, w, vmax, acc, turn, hp, mass, flatT } = rank;
    Object.assign(P, { model, l, w, vmax, acc, turn, mass, flatT, max: hp, hp });
    say('PROMOVIDO! Nova viatura: ' + rank.name);
  } else say('CAPTURADO! + $ ' + cash);
  const fresh = unlockAt(kills);
  if (fresh) {
    if (!rank) say('CAPTURADO! Reforço liberado: ' + fresh.name);
    radio('liberado', { name: fresh.name });
  } else radio('captura', { car: c.name });
}
