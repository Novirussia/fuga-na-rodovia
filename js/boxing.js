/* ---------- Zé Nocaute: soco ----------
   Na moto ele bate em quem encosta. A pé a polícia guarda a arma e vai na mão: ninguém atira, e quem cai primeiro perde */
const BOX = { rate: 0.3, reach: 31, jab: 14, cross: 17, upper: 32, wind: 0.36, hurt: 6, near: 2, side: 40, fist: 16 };
const boxer = () => Boolean(foot && !foot.cop && foot.car && foot.car.kind === 'moto');
const punchSound = (x, y, big) => {
  if (!AC || muted) return;
  BOX.sound ||= recipe(0.2, (t, n, low) => (low * 6 * Math.exp(-t * 28) + n * 0.7 * Math.exp(-t * 90)) * 0.9);
  playAt(BOX.sound, x, y, big ? 0.55 : 0.36, big ? 0.75 : rnd(0.95, 1.2));
};
const punchStar = (x, y, big) => {
  part(4, x, y, 0, 0, big ? 0.3 : 0.18, big ? 34 : 17, '#ffe27a');
  for (let i = 0; i < (big ? 8 : 4); i++) part(1, x, y, rnd(-170, 170), rnd(-170, 170), 0.3, 2.4, i % 2 ? '#ffffff' : '#ffd23f');
};

/* ---------- na moto ---------- */
function updateBiker(dt, alive) {
  if (P.kind !== 'moto' || foot) return;
  P.recoil = Math.max(0, (P.recoil || 0) - dt * 3.2);
  P.fistT = (P.fistT || 0) - dt;
  if (!alive || P.fistT > 0 || P.air) return;
  const ca = Math.cos(P.a),
    sa = Math.sin(P.a);
  let hit = null;
  for (const c of cops) {
    if (c.stun > 0) continue;
    const dx = c.x - P.x,
      dy = c.y - P.y,
      along = dx * ca + dy * sa,
      side = dy * ca - dx * sa;
    if (Math.abs(along) > c.l * 0.5 + 12 || Math.abs(side) > c.w / 2 + P.w / 2 + 25) continue;
    if (!hit || Math.abs(side) < Math.abs(hit.side)) hit = { c, side };
  }
  if (!hit) return;
  const s = hit.side > 0 ? 1 : -1,
    c = hit.c,
    big = (P.fists = (P.fists || 0) + 1) % 4 === 0,
    push = (big ? 560 : 270) / Math.max(1, c.t.mass * 0.8);
  P.fistT = big ? 0.75 : 0.5;
  P.recoil = 1;
  P.turret = s;
  c.vx += -sa * s * push;
  c.vy += ca * s * push;
  c.stun = big ? 1.7 : 0.75;
  c.hp -= big ? BOX.fist * 3.2 : BOX.fist;
  c.flash = 0.08;
  punchStar(P.x - sa * s * 20, P.y + ca * s * 20, big);
  punchSound(P.x, P.y, big);
  if (big) say('NOCAUTE!');
}

/* ---------- a pé ---------- */
const STANCE = { ul: 0.95, fl: 2.45, ur: 0.7, fr: 2.55, ou: 0.12, of: -0.35, lean: 0.12 };
const boxNear = (reach) => nearOfficer(reach);
function updateBoxing(dt, alive) {
  for (const c of [...cops, ...units, ...war.ns, ...(heli ? [heli] : [])]) c.aim = c.burst = 0; // ninguém nem aponta
  /* caiu uma turma, desce outra: cada vez maior */
  foot.waveT = (foot.waveT ?? 6) - dt;
  if (alive && foot.waveT <= 0) {
    foot.waveT = 3;
    const up = officers.filter((o) => !o.down && !o.leave).length;
    if (up < Math.min(FOOT.crew - 1, 2 + Math.floor(foot.t / 20))) {
      const c = cops.filter((q) => q.halt && q.crew && Math.hypot(q.x - P.x, q.y - P.y) < 520).sort((a, b) => Math.hypot(a.x - P.x, a.y - P.y) - Math.hypot(b.x - P.x, b.y - P.y))[0];
      if (c) unload(c);
      else if (cops.length < 5) spawnT = 0;
    }
  }
  P.jabT = Math.max(0, (P.jabT || 0) - dt);
  P.comboT = (P.comboT || 0) - dt;
  P.hitT = Math.max(0, P.hitT || 0);
  P.muzzle = 0;
  const press = alive && (input.fire || keys.x),
    near = boxNear(72);
  P.aimAt = press && near ? near.o : null;
  if (!press || P.jabT > 0) return;
  if (P.comboT <= 0) P.combo = 0;
  const n = (P.combo = (P.combo || 0) + 1),
    kind = n % 3 === 0 ? 'upper' : n % 3 === 1 ? 'jab' : 'cross',
    big = kind === 'upper';
  P.jabT = big ? BOX.rate * 1.5 : BOX.rate;
  P.jabAll = P.jabT;
  P.jabKind = kind;
  P.comboT = 1;
  if (near) {
    P.a = Math.atan2(near.o.y - P.y, near.o.x - P.x);
    const step = near.d > 17 ? 120 : 0;
    P.vx += Math.cos(P.a) * step;
    P.vy += Math.sin(P.a) * step;
  }
  let landed = false;
  for (const o of officers) {
    const dx = o.x - P.x,
      dy = o.y - P.y;
    if (o.down || o.drop > 0 || Math.hypot(dx, dy) > BOX.reach || Math.abs(wrap(Math.atan2(dy, dx) - P.a)) > (big ? 1.2 : 0.8)) continue;
    landed = true;
    const push = big ? 230 : 95;
    o.vx = Math.cos(P.a) * push;
    o.vy = Math.sin(P.a) * push;
    o.hitT = big ? 0.75 : 0.32;
    if (big || Math.random() < 0.7) o.wind = 0; // soco certo costuma interromper o dele
    punchStar(o.x - Math.cos(P.a) * 5, o.y - Math.sin(P.a) * 5, big);
    hitOfficer(o, BOX[kind]);
    if (o.down) say(big ? 'NOCAUTE! + 60' : 'POLICIAL NO CHÃO! + 60');
    if (!big) break;
  }
  if (landed) {
    punchSound(P.x, P.y, big);
    if (big) shake = Math.max(shake, 4);
    P.hitT = 0.14;
  } else beep(190, 0.05, 0, 0.025, 'triangle');
}
/* só dois ou três atacam por vez; os outros cercam e esperam a vez */
function fightOfficer(o, d, dt, alive) {
  if (o.hitT > 0) {
    o.hitT -= dt;
    const k = Math.exp(-6 * dt);
    o.vx *= k;
    o.vy *= k;
    o.x += o.vx * dt;
    o.y += o.vy * dt;
    o.goal = POSES.hitBack;
    return solidProps(o);
  }
  o.jabShow = Math.max(0, (o.jabShow || 0) - dt);
  const rank = officers.filter((q) => q !== o && !q.down && !q.leave && !(q.stun > 0) && Math.hypot(q.x - P.x, q.y - P.y) < d).length,
    fights = rank < Math.min(5, BOX.near + (T > 240 ? 1 : 0) + Math.floor(foot.t / 30)), // cada vez vem mais gente junto
    a = Math.atan2(o.y - P.y, o.x - P.x),
    v = Math.min(118 + foot.t * 1.2, 172) * (o.tac ? 0.95 : 1);
  if (o.wind > 0) {
    face(o, P.x, P.y, dt);
    o.vx = o.vy = 0;
    o.goal = POSES.windUp;
    o.wind -= dt;
    if (o.wind > 0) return;
    o.jabShow = 0.22;
    o.jabT = rnd(0.9, 1.9) / (1 + foot.t / 90);
    if (alive && d < 27 && P.shield <= 0) {
      const push = 150;
      P.vx -= Math.cos(a) * push;
      P.vy -= Math.sin(a) * push;
      hurt((o.tac ? BOX.hurt * 1.5 : BOX.hurt) * (1 + foot.t / 70) * (1 - 0.15 * bodyLevel('colete')));
      punchStar(P.x, P.y, false);
      punchSound(P.x, P.y, false);
    }
    return;
  }
  const stay = fights ? 18 : 58;
  if (o.jabShow > 0) {
    o.goal = POSES.punch;
    o.vx = o.vy = 0;
    return;
  }
  if (fights ? d > 24 : Math.abs(d - stay) > 9) {
    /* quem espera anda em volta, sem parar atrás do colega */
    const q = fights ? a : a + (o.off > 0 ? 0.35 : -0.35);
    runTo(o, ...townPath(o, P.x + Math.cos(q) * stay, P.y + Math.sin(q) * stay), v, dt);
    solidProps(o);
  } else {
    o.vx = o.vy = 0;
    face(o, P.x, P.y, dt);
    o.goal = POSES.guardUp;
    o.jabT = (o.jabT ?? rnd(0.3, 0.9)) - dt;
    if (fights && alive && o.jabT <= 0 && foot.t > 1.5) o.wind = BOX.wind;
  }
}
Object.assign(POSES, {
  guardUp: { ...POSES.idle, tl: 0.32, sl: -0.05, tr: -0.25, sr: -0.45, hip: 12.3, ...STANCE },
  windUp: { ...POSES.idle, tl: 0.35, sl: 0, tr: -0.4, sr: -0.6, hip: 12, ...STANCE, ur: -0.7, fr: 1.5, tw: -0.5 },
  punch: { ...POSES.idle, tl: 0.55, sl: 0.1, tr: -0.5, sr: -0.7, hip: 12, ...STANCE, ur: 1.5, fr: 1.55, ou: 0, of: -0.1, tw: 0.55, lean: 0.25 },
  hitBack: { ...POSES.idle, tl: 0.5, sl: 0.2, tr: 0.1, sr: -0.3, hip: 12.2, lean: -0.38, ul: 0.5, fl: 1, ur: 0.4, fr: 0.9, ou: 0.7, of: 0.4, nod: -0.4 },
});
/* a perna corre, os punhos ficam em guarda e o golpe entra por cima */
function boxGoal(walk) {
  const q = { ...walk, ...(foot.can ? {} : STANCE), lean: walk.lean + 0.08 };
  if (!(P.jabT > 0)) return Math.hypot(P.vx, P.vy) > 150 && !boxNear(130) ? walk : q;
  const t = 1 - P.jabT / P.jabAll,
    k = Math.sin(Math.min(1, t * 1.6) * Math.PI);
  if (P.jabKind === 'jab') return { ...q, ul: lerp(0.95, 1.52, k), fl: lerp(2.45, 1.55, k), tw: -0.5 * k };
  if (P.jabKind === 'cross') return { ...q, ur: lerp(0.7, 1.52, k), fr: lerp(2.55, 1.55, k), tw: 0.65 * k };
  return { ...q, ur: lerp(-0.3, 1.9, Math.min(1, t * 2)), fr: lerp(1.2, 2.75, Math.min(1, t * 2)), tw: 0.6 * k, hip: q.hip + k * 0.8, lean: q.lean - 0.2 * k };
}
