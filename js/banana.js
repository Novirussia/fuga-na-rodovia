/* ---------- copiloto da Banana Fórmula ----------
   Só existe neste carro: vai sentada na lateral e joga cascas na frente das viaturas */
const PEEL = { reach: 560, every: 1.9, fly: 0.5, life: 9, max: 9, damage: 14, slide: 1.8 };
let peels = [];
const COPILOT = (() => {
  const blond = '#e9bb4d',
    glow = '#f7d87c',
    white = '#f4f3ea',
    green = '#2f7a1c',
    lime = '#b9e01f',
    yellow = '#ffd23f',
    skin = '#f0c29c';
  /* cabelo comprido: solto nas costas, com mechas que o vento leva para trás do carro */
  const mane = (m) => {
    hair(blond, 0.44)(m);
    turn(m, [[5.7, -1.5, 0.9, 1.95], [3.6, -2, 1.2, 2.55], [1, -2.2, 1.25, 2.85], [-1.8, -2.45, 1.15, 2.9], [-4.6, -2.8, 0.95, 2.6], [-6.8, -3.1, 0.6, 1.9], [-7.9, -3.2, 0.15, 0.9]], blond, { n: 18, fold: 0.08, k: 3 });
    /* repartido no meio: cada lado desce da risca, contorna o rosto e cai no ombro */
    for (const s of [-1, 1]) {
      cord(m, [faceAt(s * 0.1, 0.93, 0.2), faceAt(s * 0.55, 0.72, 0.5), faceAt(s * 1.05, 0.4, 0.5), [0.55, 1.9, s * 2.55], [0.5, -0.8, s * 2.95], [0.7, -3.4, s * 2.8], [0.5, -5.4, s * 2.5]], 0.95, blond, MATTE, 9, 0.3);
      cord(m, [faceAt(s * 0.4, 0.96, 0.24), faceAt(s * 1.1, 0.66, 0.55), [-0.5, 2.6, s * 2.6], [-0.7, -0.8, s * 3.05], [-0.8, -4.6, s * 2.9], [-1, -6.6, s * 2.5]], 1.05, glow, MATTE, 9, 0.3);
    }
    /* o vento abre o cabelo para trás do carro */
    for (let i = 0; i < 6; i++) cord(m, [[-1.9, 4.4 - i * 0.7, -0.9 - i * 0.1], [-2.5, 1.6 - i * 0.9, -1.9], [-2.9, -1.6 - i * 0.7, i * 0.12 - 3.1], [-2.9, -4.4 - i * 0.5, i * 0.35 - 4.8], [-2.6, -6 - i * 0.35, i * 0.7 - 6.6]], 1.15, i % 2 ? glow : blond, MATTE, 9, 0.25);
    /* óculos de corrida erguidos na cabeça */
    const rise = (w) => 0.8 - 0.42 * ramp(0.6, 2, w),
      band = Array.from({ length: 21 }, (_, i) => faceAt((i / 20) * TAU, rise(Math.abs(wrap((i / 20) * TAU))), 0.85));
    cord(m, band, 0.36, green, SATIN, 6);
    for (const s of [-1, 1]) {
      const [x, y, z] = faceAt(s * 0.42, 0.79, 0.95);
      m.ball(x, y, z, 1.02, white, SATIN, 14, 0.72, 0.8);
      m.ball(x + 0.42, y + 0.3, z, 0.82, '#e08a12', GLASS, 14, 0.7, 0.7);
    }
  };
  /* macacão de piloto: faixa verde nos lados, zíper, gola e uma bananinha no peito */
  const suit = (m) => {
    neckRing(m, green, 0.5, 9.45);
    cord(m, [[1.35, 9, 0], [2.1, 7.4, 0], [2.45, 5.8, 0], [2.02, 3.4, 0], [1.95, 1.5, 0]], 0.12, '#c9ced8', PAINT, 5);
    for (const s of [-1, 1]) {
      cord(m, [[0.1, 8.2, s * 3], [0.2, 6.4, s * 3.02], [0.1, 4.2, s * 2.42], [0.1, 1.6, s * 2.3]], 0.6, green, SATIN, 7);
      cord(m, [[1.1, 8.8, s * 1.75], [1.95, 7.2, s * 1.85], [2.08, 5.8, s * 1.85]], 0.2, lime, SATIN, 5);
    }
    cord(m, [[2.42, 7.1, 0.75], [2.62, 6.55, 1.1], [2.42, 6.4, 1.75]], 0.24, yellow, PAINT, 6, 0.12);
  };
  const stripe = (m) => cord(m, [[0.1, 0.6, 1.5], [0, -2, 1.68], [0.05, -4.4, 1.38], [0.1, -6.4, 1.28]], 0.34, lime, SATIN, 6);
  return {
    torso: torsoMesh(white, white, green, suit, NARROW),
    head: headMesh(skin, mane, { eyes: '#2f6fae', brow: '#a87a2c', lips: 0.8, lashes: true }),
    upper: upperArm(green),
    fore: foreArm(green, yellow, {}),
    thigh: thighMesh(white, stripe),
    shin: shinMesh(white, { shoes: green, sole: '#12141a', boot: true }),
  };
})();
const SEAT = { x: -1.2, y: 11.1, z: -8.4, s: 0.8 };
/* sentada na lateral, pernas para fora. "swing" vai de 1 (braço armado) a 0 (já soltou) */
const sitPose = (now, swing, tw, armed) => {
  const k = Math.sin(now / 230) * 0.07;
  return pose(12.8, 0.02 + (armed ? -0.08 : 0.14) * (swing > 0 ? 1 : 0), 1.32 + k, 0.3 - k, 1.14 - k, 0.02 + k * 2, -0.42, -0.2, swing > 0 ? lerp(0.9, 2.65, swing) : 0.55, swing > 0 ? lerp(1, 3.5, swing) : 1.75, 0, -0.05, 0.3, 0.05, 0.1, tw);
};
function putCopilot(x, y, z, yaw, now, swing = 0, tw = 0, full = true, flash = 0) {
  putPerson(COPILOT, x, y - 11 * SEAT.s, z, yaw, sitPose(now, swing, tw, full), { s: SEAT.s, flash, held: full ? BANANA.peel : null, heldScale: 0.42 });
}
BANANA.model.draw = (model, x, y, z, a, s = {}) => {
  putVehicle(model, x, y, z, a, s);
  if (s.tint === CHAR || s.empty) return;
  const ca = Math.cos(a),
    sa = Math.sin(a),
    /* acompanha a inclinação do carro */
    up = SEAT.x * Math.sin(s.pitch || 0) - SEAT.z * Math.sin(s.roll || 0),
    at = (px, pz) => [x + ca * px - sa * pz, z + sa * px + ca * pz],
    [cx, cz] = at(SEAT.x, SEAT.z),
    [bx, bz] = at(4.4, -8.2),
    yaw = a - Math.PI / 2 - 0.3,
    swing = s.recoil || 0,
    tw = s.turret === undefined ? 0 : -clamp(wrap(s.turret - yaw), -0.75, 0.75);
  put(BANANA.bunch, bx, y + 10.4 + up, bz, a - 0.5, { flash: s.flash });
  putCopilot(cx, y + SEAT.y + up, cz, yaw, s.now || 0, swing, tw, swing <= 0 || swing > 0.35, s.flash);
};
function throwPeel(c) {
  /* mira onde a viatura vai estar quando a casca cair, um pouco à frente dela */
  const t = PEEL.fly + 0.25,
    x = c.x + c.vx * t,
    y = c.y + c.vy * t,
    d = Math.hypot(x - P.x, y - P.y),
    k = Math.min(1, 480 / (d || 1));
  peels.push({ fx: P.x + Math.sin(P.a) * 14, fy: P.y - Math.cos(P.a) * 14, x: P.x + (x - P.x) * k + rnd(-10, 10), y: P.y + (y - P.y) * k + rnd(-10, 10), t: 0, life: PEEL.life, a: rnd(0, TAU) });
  if (peels.length > PEEL.max) peels.shift();
  beep(520, 0.1, 0, 0.03, 'sine');
  beep(780, 0.08, 0.05, 0.025, 'sine');
}
function updatePeels(dt, alive) {
  if (P.kind === 'banana' && !foot && !policeMode()) {
    const was = P.recoil || 0;
    P.recoil = Math.max(0, was - dt * 2.6);
    P.peelT = (P.peelT ?? 1.2) - dt;
    const t = alive && !(P.ghost > 0) && nearestTarget(P, cops.filter((c) => !(c.stun > 0) && !peels.some((q) => q.mark === c && q.t < PEEL.fly + 0.4)), PEEL.reach);
    if (t) P.turret = Math.atan2(t.y - P.y, t.x - P.x);
    if (t && P.peelT <= 0) {
      P.peelT = PEEL.every;
      P.recoil = 1;
      P.peelFor = t;
    }
    /* a casca sai da mão no meio do movimento */
    if (was > 0.35 && P.recoil <= 0.35 && P.peelFor) {
      if (cops.includes(P.peelFor)) {
        throwPeel(P.peelFor);
        peels[peels.length - 1].mark = P.peelFor;
      }
      P.peelFor = null;
    }
  }
  for (const q of peels) {
    q.t += dt;
    q.life -= dt;
    if (q.t < PEEL.fly) continue;
    for (const c of cops) {
      if (c.stun > 0 || Math.hypot(c.x - q.x, c.y - q.y) > 27) continue;
      q.life = 0;
      c.stun = PEEL.slide;
      c.hp -= PEEL.damage;
      c.flash = 0.06;
      part(4, q.x, q.y, 0, 0, 0.3, 44, '#ffd23f');
      for (let i = 0; i < 8; i++) part(1, q.x, q.y, rnd(-160, 160), rnd(-160, 160), 0.4, 3, '#ffd23f');
      [900, 700, 520, 380].forEach((f, i) => beep(f, 0.07, i * 0.05, 0.03, 'sine'));
      break;
    }
  }
  peels = peels.filter((q) => q.life > 0 && Math.hypot(q.x - P.x, q.y - P.y) < 1800);
}
function drawPeels() {
  for (const q of peels) {
    const k = Math.min(1, q.t / PEEL.fly),
      x = lerp(q.fx, q.x, k),
      y = lerp(q.fy, q.y, k);
    put(BANANA.peel, x, groundAt(x, y) + lerp(20, 0, k) + Math.sin(k * Math.PI) * 34, y, q.a + (1 - k) * 9, { s: 1.7, pitch: (1 - k) * 7 });
    if (k === 1) decal(CELL.ring, q.x, q.y, 25, '#ffd23f', 0.55 * Math.min(1, q.life), false);
  }
}
