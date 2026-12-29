/* ---------- rampas ----------
   No ar o carro passa por cima de tudo e o tempo corre mais devagar */
const RAMP = { l: 130, w: 104, h: 32, g: 560 };
let ramps = [],
  rampT = 0,
  jumps = 0,
  flights = 0,
  timeScale = 1;
function spawnRamp(x, y, dir, block = false) {
  ramps.push({ x, y, dir, block, a: Math.atan2(dir * 60, roadX(y + dir * 60) - roadX(y)) });
}
/* rampa embaixo do ponto: a altura e quanto falta para a ponta */
function rampUnder(x, y) {
  for (const r of ramps) {
    const dx = x - r.x,
      dy = y - r.y,
      ca = Math.cos(r.a),
      sa = Math.sin(r.a),
      along = dx * ca + dy * sa + RAMP.l / 2;
    if (along > 0 && along < RAMP.l && Math.abs(dy * ca - dx * sa) < RAMP.w / 2)
      return { r, h: (RAMP.h * along) / RAMP.l, left: RAMP.l - along, ca, sa };
  }
  return null;
}
function updateRamps(dt, alive) {
  if (foot) return;
  P.pz = P.z || 0;
  ramps = ramps.filter((r) => Math.abs(r.y - P.y) < 2200);
  if (P.air) {
    P.vz -= RAMP.g * dt;
    P.z += P.vz * dt;
    if (P.z <= 0) land(alive);
    return;
  }
  const u = rampUnder(P.x, P.y);
  P.z = u ? u.h : 0;
  if (alive && u) {
    const v = P.vx * u.ca + P.vy * u.sa;
    if (v > 170 && u.left < v * dt + 8) {
      P.air = true;
      P.vz = 150 + v * 0.3;
      P.slow = u.r.block ? 0.42 : 0.62;
      P.from = { y: P.y, dir: u.r.dir };
      jumps++;
      whoosh();
    }
  }
  if (!alive) return;
  rampT -= dt;
  if (rampT <= 0 && Math.abs(P.vy) > 120 && Math.abs(P.x - roadX(P.y)) < ROAD * 0.7) {
    const dir = P.vy > 0 ? 1 : -1,
      y = P.y + dir * (Math.max(H / zoom, 900) * 0.8 + 200);
    if (!units.some((q) => Math.abs(q.y - y) < 500) && !trechoNear(y, 1100)) spawnRamp(roadX(y) + rnd(-0.3, 0.3) * ROAD, y, dir);
    rampT = rnd(15, 25);
  }
}
function land(alive) {
  P.z = P.vz = 0;
  P.air = false;
  shake = Math.max(shake, 7);
  thud();
  for (let i = 0; i < 10; i++) smoke(P.x + rnd(-20, 20), P.y + rnd(-16, 16), BIOMES[biome].snow ? '#eef4fa' : '#b9b2a6', rnd(8, 15));
  sparks(P.x, P.y, 10);
  const byWill = P.hopping;
  P.hopping = false;
  if (!alive) return;
  const { y, dir } = P.from,
    over_ = units.some((u) => u.block && (u.y - y) * dir > 0 && (P.y - u.y) * dir > 0);
  if (byWill) {
    /* salto por habilidade não rende pontos: senão era só ficar pulando */
    if (over_) {
      say('VOOU POR CIMA DO BLOQUEIO!');
      radio('voo');
    }
  } else if (over_) {
    flights++;
    score += 600;
    say('VOOU POR CIMA DO BLOQUEIO! + 600');
    radio('voo');
  } else {
    score += 250;
    say('SALTO! + 250');
  }
  for (const c of cops)
    if (Math.hypot(c.x - P.x, c.y - P.y) < 42) {
      c.hp -= 70;
      c.stun = 1.2;
    }
}
