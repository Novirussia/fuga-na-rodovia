/* ---------- metralhadora da picape blindada ----------
   O atirador mira sozinho: na polícia quando é sua, em você quando é a do fugitivo */
const GUN = { x: -17, y: 13, range: 480, speed: 1150, damage: 5 };
let rounds = [];
const gunMesh = new Mesh((m) => {
  m.box(1.5, -1.6, 0, 9, 3.4, 2.8, '#1d2129', SATIN);
  m.rod([5, 0.4, 0], [19, 0.4, 0], 0.85, '#343a46', PAINT, 8);
  m.rod([9, 0.4, 0], [15, 0.4, 0], 1.25, '#1d2129', SATIN, 8);
  m.rod([18, 0.4, 0], [20.4, 0.4, 0], 1.3, '#14171d', SATIN, 8);
  m.box(2, -3.4, 2.6, 4, 3.6, 2.6, '#5b6340', SATIN);
  for (let i = 0; i < 4; i++) m.box(2, 0.2 + i * 0.1, 1.4 + i * 0.5, 2.6, 0.6, 0.5, '#d9a93a', PAINT);
  for (const s of [-1, 1]) m.box(6.4, -1.4, s * 3.6, 1.2, 7, 4.4, '#4c5436', SATIN);
  m.rod([0, -2, 0], [0, -11, 0], 1.1, '#343a46', SATIN, 7, 1.6);
});
function putArmed(model, x, y, z, a, s = {}) {
  putVehicle(model, x, y, z, a, s);
  const aim = s.turret ?? a,
    ca = Math.cos(a),
    sa = Math.sin(a),
    bx = x + ca * GUN.x,
    bz = z + sa * GUN.x,
    by = y + GUN.y - Math.sin(s.pitch || 0) * 17;
  if (s.tint === CHAR || s.empty) return;
  const kick = s.recoil || 0;
  put(gunMesh, bx + Math.cos(aim) * (5 - kick), by + 14.5, bz + Math.sin(aim) * (5 - kick), aim, { flash: s.flash });
  putPerson(CAST.gunner, bx - Math.cos(aim) * (3.4 + kick * 0.5), by - 3, bz - Math.sin(aim) * (3.4 + kick * 0.5), aim, POSES.gunner, { s: 0.92, flash: s.flash });
}
/* vale também para as versões pintadas */
const armed = (model) => Object.assign(model, { draw: putArmed, armed: true });
function nearestTarget(c, list, reach = GUN.range) {
  let best_ = null,
    near = reach;
  for (const q of list) {
    const d = Math.hypot(q.x - c.x, q.y - c.y);
    if (d < near) {
      near = d;
      best_ = q;
    }
  }
  return best_;
}
function updateGun(c, list, dt, fire) {
  const t = nearestTarget(c, list);
  c.turret ??= c.a;
  const goal = t ? Math.atan2(t.y + t.vy * 0.2 - c.y, t.x + t.vx * 0.2 - c.x) : c.a;
  c.turret += clamp(wrap(goal - c.turret), -5 * dt, 5 * dt);
  c.recoil = (c.recoil || 0) * Math.exp(-18 * dt);
  c.gunT = (c.gunT || 0) - dt;
  if (!t || !fire || Math.abs(wrap(goal - c.turret)) > 0.18) return;
  /* rajada de 14 tiros e pausa para esfriar o cano */
  if (c.gunT > 0) return;
  c.belt = (c.belt || 0) + 1;
  c.gunT = c.rage > 0 ? 0.045 : c.belt % 14 ? 0.1 : 1.3;
  c.recoil = 1.8;
  const a = c.turret + rnd(-0.045, 0.045),
    x = c.x + Math.cos(c.a) * GUN.x + Math.cos(a) * 24,
    y = c.y + Math.sin(c.a) * GUN.x + Math.sin(a) * 24,
    shot = { x, y, vx: Math.cos(a) * GUN.speed, vy: Math.sin(a) * GUN.speed, life: 0.5 };
  if (c === P) rounds.push(shot);
  else openedFire(c), shots.push({ ...shot, vx: shot.vx * 0.75, vy: shot.vy * 0.75, life: 0.65 });
  part(3, x, y, c.vx, c.vy, 0.07, 13);
  if (AC && !muted && shotSound !== undefined) playAt(shotSound, c.x, c.y, 0.14, rnd(1.2, 1.32));
  else gunshot(c);
}
function updateGuns(dt, alive) {
  if (P.model && P.model.armed) updateGun(P, [...cops, ...units.filter((u) => !u.ally)], dt, alive && !foot);
  for (const c of runners) if (!c.caught && c.model.armed) updateGun(c, foot ? [] : [P, ...allies], dt, alive);
  returnFire(dt, alive);
  for (const s of rounds) {
    const ox = s.x,
      oy = s.y;
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.life -= dt;
    if (s.law) {
      lawRound(s, ox, oy);
      continue;
    }
    if (s.guard) {
      guardRound(s, ox, oy);
      continue;
    }
    if (s.man) {
      manRound(s, ox, oy);
      continue;
    }
    for (const c of [...cops, ...units]) {
      const dx = s.x - ox,
        dy = s.y - oy,
        t = clamp(((c.x - ox) * dx + (c.y - oy) * dy) / (dx * dx + dy * dy), 0, 1);
      if (c.ally || Math.hypot(ox + dx * t - c.x, oy + dy * t - c.y) > c.w * 0.62) continue;
      s.life = 0;
      c.hp -= GUN.damage;
      c.flash = 0.05;
      sparks(c.x + rnd(-8, 8), c.y + rnd(-8, 8), 3);
      break;
    }
  }
  rounds = rounds.filter((s) => s.life > 0);
}
{
  const build = BUILD.blindada;
  BUILD.blindada = () => armed(build());
  armed(PLAYER.blindada);
}
