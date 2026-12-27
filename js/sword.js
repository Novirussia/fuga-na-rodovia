/* ---------- espada ----------
   Arma de perto, sem munição. O mesmo botão da arma de fogo golpeia quando há policial ao alcance ou a munição acabou.
   Durante o golpe as balas que chegam pela frente são rebatidas */
const SWORD = { reach: 54, arc: 1.25, damage: 40, rate: 0.42, sweep: 0.2 };
const blade = (m, a, b, w) => {
  const d = unit(sub3(b, a)),
    side = unit(cross(d, [0, 0, 1])),
    at = (t, k) => [0, 1].map((s) => [0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * t + side[i] * (s ? k : -k))),
    ring = (t, k) => {
      const [p, q] = at(t, k),
        c = a.map((v, i) => v + (b[i] - v) * t);
      return [p, [c[0], c[1], c[2] - 0.22], q, [c[0], c[1], c[2] + 0.22]];
    };
  m.loft([ring(0, w), ring(0.86, w * 0.8), ring(1, 0.05)], '#e6edf6', PAINT);
};
const swordMesh = new Mesh((m) => {
  m.rod([-2.4, 0, 0], [1, 0, 0], 0.42, '#5a2a1c', SATIN, 8);
  m.ball(-2.7, 0, 0, 0.72, '#e0b23c', PAINT, 8);
  m.rod([1.2, -2, 0], [1.2, 2, 0], 0.42, '#e0b23c', PAINT, 8);
  blade(m, [1.4, 0, 0], [17, 0, 0], 1.05);
  m.box(7.6, -0.12, 0, 10.5, 0.24, 0.5, '#8fa2b8', PAINT);
});
/* guardada nas costas quando as mãos estão ocupadas */
const swordOnBack = new Mesh((m) => {
  m.rod([-2.7, 0.5, 3], [-2.7, 9.2, -2.6], 0.75, '#3a1f16', SATIN, 7, 0.95);
  m.rod([-2.7, 9.2, -2.6], [-2.7, 12, -4.4], 0.45, '#5a2a1c', SATIN, 7);
  m.rod([-2.7, 8.2, -4.1], [-2.7, 10.4, -1.3], 0.4, '#e0b23c', PAINT, 7);
  m.ball(-2.7, 12.3, -4.6, 0.7, '#e0b23c', PAINT, 7);
});
const hasSword = () => bodyLevel('espada') > 0;
const nearOfficer = (reach) =>
  officers.reduce((best_, o) => {
    const d = Math.hypot(o.x - P.x, o.y - P.y);
    return !o.down && d < reach && (!best_ || d < best_.d) ? { o, d } : best_;
  }, null);
/* o botão vira golpe quando alguém chega perto ou quando não há tiro para dar */
function swordTurn() {
  if (!foot || arrest || !hasSword() || boxer()) return false;
  return !WEAPONS[bodyLevel('arma')] || foot.ammo <= 0 || Boolean(nearOfficer(SWORD.reach + 8));
}
let swishSound;
function swing() {
  const near = nearOfficer(SWORD.reach + 14);
  if (near) P.a = Math.atan2(near.o.y - P.y, near.o.x - P.x);
  P.swingT = SWORD.rate;
  P.swingDir = -(P.swingDir || 1);
  for (const o of officers) {
    const a = Math.atan2(o.y - P.y, o.x - P.x);
    if (o.down || Math.hypot(o.x - P.x, o.y - P.y) > SWORD.reach || Math.abs(wrap(a - P.a)) > SWORD.arc) continue;
    o.vx += Math.cos(a) * 190;
    o.vy += Math.sin(a) * 190;
    sparks(o.x, o.y, 5);
    hitOfficer(o, SWORD.damage);
    if (AC && !muted) bulletHit();
  }
  if (AC && !muted) {
    swishSound ||= recipe(0.24, (t, n, low) => (n - low) * Math.sin(Math.min(1, t / 0.24) * Math.PI) ** 2 * 0.8);
    playAt(swishSound, P.x, P.y, 0.3, rnd(0.9, 1.15));
  }
}
function updateSword(dt, alive) {
  P.swingT = Math.max(0, (P.swingT || 0) - dt);
  if (!hasSword() || !alive) return;
  if (P.swingT <= 0 && (input.fire || keys.x) && swordTurn()) swing();
  if (P.swingT < SWORD.rate - SWORD.sweep) return;
  for (const s of shots) {
    const dx = s.x - P.x,
      dy = s.y - P.y;
    if (s.life <= 0 || Math.hypot(dx, dy) > 46 || Math.abs(wrap(Math.atan2(dy, dx) - P.a)) > SWORD.arc) continue;
    s.life = 0;
    sparks(s.x, s.y, 5);
    if (AC && !muted) bulletHit();
  }
}
/* no golpe a lâmina varre de um lado ao outro; fora dele vale o que já está na mão */
function swordPose(gear) {
  if (!foot || arrest || !(P.swingT > 0)) return gear;
  const t = clamp((SWORD.rate - P.swingT) / SWORD.sweep, 0, 1);
  return { held: swordMesh, heldTwist: P.swingDir * lerp(1.35, -1.35, t * t * (3 - 2 * t)), heldAngle: 0.05 };
}
function drawSwing(x, y) {
  if (!foot || arrest || !(P.swingT > SWORD.rate - SWORD.sweep - 0.1)) return;
  const t = clamp((SWORD.rate - P.swingT) / SWORD.sweep, 0, 1),
    fade = clamp((P.swingT - (SWORD.rate - SWORD.sweep - 0.1)) / 0.14, 0, 1),
    h = groundAt(x, y) + 12;
  for (let i = 0; i < 12; i++) {
    const a = (k) => P.a + P.swingDir * lerp(1.35, -1.35, k),
      k0 = (i / 12) * t,
      k1 = ((i + 1) / 12) * t;
    for (const [r, w, col] of [[33, 9, '#8fdcff'], [40, 2.6, '#ffffff']]) ribbon(x + Math.cos(a(k0)) * r, y + Math.sin(a(k0)) * r, x + Math.cos(a(k1)) * r, y + Math.sin(a(k1)) * r, w, col, 0.85 * fade * (i + 2) / 13, true, h, h);
  }
}
