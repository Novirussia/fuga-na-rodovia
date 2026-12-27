/* ---------- copiloto da Banana Fórmula ----------
   Só existe neste carro: vai sentada na lateral e joga cascas na frente das viaturas */
const PEEL = { reach: 560, every: 1.9, fly: 0.5, life: 9, max: 9, damage: 14, slide: 1.8, miss: 0.35 };
let peels = [];
const COPILOT = (() => {
  const bytes = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0)),
    unpack = ({ r, c, p, k }) => {
      const at = new Int16Array(bytes(p).buffer),
        tint = bytes(k),
        three = (list, i, j, by) => [0, 1, 2].map((e) => list[(i * c + j) * 3 + e] / by);
      return [Array.from({ length: r }, (_, i) => Array.from({ length: c }, (_, j) => three(at, i, j, 1000))), (i, j) => three(tint, i, j, 255)];
    },
    skin = (m, name) => {
      const q = COPILOT_PARTS[name],
        [rings, paint] = unpack(q);
      m.skin(rings, paint, q.mat === 's' ? SATIN : MATTE, true);
    },
    piece = (name, extra) =>
      new Mesh((m) => {
        skin(m, name);
        if (extra) extra(m);
      });
  return {
    head: piece('head', (m) => {
      skin(m, 'tail');
      m.rod([-2.05, 6.15, 0], [-2.55, 6.45, 0], 0.92, '#23702a', SATIN, 16);
      turn(m, [[-0.9, -0.05, 0.98, 1.02], [0.1, 0, 0.9, 0.95], [1.4, 0.15, 0.95, 1]], '#e3a27a', { n: 16 });
    }),
    torso: piece('torso'),
    thigh: piece('thigh'),
    shin: piece('shin'),
    upper: piece('upper'),
    fore: piece('fore', (m) => hand(m, -3, '#23682a')),
  };
})();
/* ela tem as próprias medidas: cabeça grande, braços e tronco curtos */
const COPILOT_BONE = { thigh: 4.485, shin: 7.5, torso: 8.62, upper: 4.306, fore: 3, hip: 12, shoulder: 2.2 };
const SEAT = { x: -2, y: 11.1, z: -8.3, s: 0.76 };
/* sentada na lateral, pernas para fora. "swing" vai de 1 (braço armado) a 0 (já soltou) */
const sitPose = (now, swing, tw, armed) => {
  const k = Math.sin(now / 230) * 0.07;
  return pose(12.8, 0.02 + (armed ? -0.08 : 0.14) * (swing > 0 ? 1 : 0), 1.32 + k, 0.3 - k, 1.14 - k, 0.02 + k * 2, -0.42, -0.2, swing > 0 ? lerp(0.9, 2.65, swing) : 0.55, swing > 0 ? lerp(1, 3.5, swing) : 1.75, 0, -0.05, 0.3, 0.05, 0.1, tw);
};
function putCopilot(x, y, z, yaw, now, swing = 0, tw = 0, full = true, flash = 0) {
const keep = { ...BONE };
  Object.assign(BONE, COPILOT_BONE);
  putPerson(COPILOT, x, y - 11.7 * SEAT.s, z, yaw, sitPose(now, swing, tw, full), { s: SEAT.s, flash, held: full ? BANANA.peel : null, heldScale: 0.4 });
  Object.assign(BONE, keep);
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
    [bx, bz] = at(3.1, -9.6),
    yaw = a - Math.PI / 2 - 0.3,
    swing = s.recoil || 0,
    tw = s.turret === undefined ? 0 : -clamp(wrap(s.turret - yaw), -0.75, 0.75);
  put(BANANA.bunch, bx, y + 9.7 + up, bz, a - 0.5, { flash: s.flash });
  putCopilot(cx, y + SEAT.y + up, cz, yaw, s.now || 0, swing, tw, swing <= 0 || swing > 0.35, s.flash);
};
function throwPeel(c) {
  /* mira onde a viatura vai estar quando a casca cair, um pouco à frente dela */
  const t = PEEL.fly + 0.25,
    x = c.x + c.vx * t,
    y = c.y + c.vy * t,
    d = Math.hypot(x - P.x, y - P.y),
    k = Math.min(1, 480 / (d || 1)),
    /* a mão nem sempre está boa: algumas saem para o lado */
    off = Math.random() < PEEL.miss ? rnd(55, 95) * (Math.random() < 0.5 ? -1 : 1) : 0,
    va = Math.atan2(c.vy, c.vx);
  peels.push({ fx: P.x + Math.sin(P.a) * 14, fy: P.y - Math.cos(P.a) * 14, x: P.x + (x - P.x) * k + rnd(-10, 10) - Math.sin(va) * off, y: P.y + (y - P.y) * k + rnd(-10, 10) + Math.cos(va) * off, t: 0, life: PEEL.life, a: rnd(0, TAU) });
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
