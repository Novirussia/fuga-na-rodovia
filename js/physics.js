/* ---------- física ---------- */
function drive(c, dt, steer, thr, max, turn, grip) {
  c.steer += (steer - c.steer) * Math.min(1, dt * (c === P ? 30 : 12));
  let fx = Math.cos(c.a),
    fy = Math.sin(c.a),
    f = c.vx * fx + c.vy * fy,
    s = -c.vx * fy + c.vy * fx;
  const sp = Math.hypot(c.vx, c.vy);
  c.a += c.steer * turn * clamp(0.6 + sp / 300, 0, 1) * dt;
  fx = Math.cos(c.a);
  fy = Math.sin(c.a);
  /* a velocidade acompanha o nariz aos poucos: é isso que faz o drift */
  f = c.vx * fx + c.vy * fy;
  s = -c.vx * fy + c.vy * fx;
  if (f < max) f = Math.min(max, f + thr * dt);
  else f -= (f - max) * 1.8 * dt;
  const s2 = s * Math.exp(-grip * dt);
  f += (Math.abs(s) - Math.abs(s2)) * (f >= 0 ? 0.55 : 0);
  s = s2;
  c.vx = fx * f - fy * s;
  c.vy = fy * f + fx * s;
  c.x += c.vx * dt;
  c.y += c.vy * dt;
  return s;
}
function collide(a, b) {
  if (P.air && (a === P || b === P)) return 0;
  const dx0 = b.x - a.x,
    dy0 = b.y - a.y;
  if (dx0 * dx0 + dy0 * dy0 > 5600) return 0;
  const r = (a.w + b.w) / 2,
    ax = Math.cos(a.a),
    ay = Math.sin(a.a),
    bx = Math.cos(b.a),
    by = Math.sin(b.a),
    ao = (a.l - a.w) / 2,
    bo = (b.l - b.w) / 2;
  let top = 0;
  for (let i = -1; i < 2; i += 2)
    for (let j = -1; j < 2; j += 2) {
      const px = a.x + ax * ao * i,
        py = a.y + ay * ao * i;
      let dx = b.x + bx * bo * j - px,
        dy = b.y + by * bo * j - py;
      const d = Math.hypot(dx, dy);
      if (d >= r || d < 0.01) continue;
      dx /= d;
      dy /= d;
      const ma = a.fixed ? 0 : 1 / a.mass,
        mb = b.fixed ? 0 : 1 / b.mass,
        sum = ma + mb || 1,
        over = ((r - d) * 0.8) / sum;
      a.x -= dx * over * ma;
      a.y -= dy * over * ma;
      b.x += dx * over * mb;
      b.y += dy * over * mb;
      const rel = (a.vx - b.vx) * dx + (a.vy - b.vy) * dy;
      if (rel > 0) {
        const k = (1.35 * rel) / sum;
        a.vx -= k * dx * ma;
        a.vy -= k * dy * ma;
        b.vx += k * dx * mb;
        b.vy += k * dy * mb;
        if (rel > 110) {
          const x = px + (dx * r) / 2,
            y = py + (dy * r) / 2;
          sparks(x, y, Math.min(18, (rel / 25) | 0));
          debris(x, y, Math.min(8, (rel / 60) | 0), '#b9c0cc');
          a.flash = b.flash = 0.1;
        }
        top = Math.max(top, rel);
      } else top = Math.max(top, 0.1);
    }
  return top;
}
/* derruba árvore, poste, placa... A árvore segura e machuca; coisa pequena quase não. */
function smash(c, o, speed) {
  if (c === P && foot) return false;
  const brk = propMesh(o).brk;
  if (!brk || speed < 90 || (c !== P && brk.heavy)) return false;
  o.gone = performance.now();
  o.fall = Math.atan2(c.vy, c.vx);
  o.push = Math.min(speed, 600);
  debris(o.x, o.y, brk.heavy ? 14 : 8, brk.cols[0]);
  debris(o.x, o.y, brk.heavy ? 8 : 5, brk.cols[1]);
  if (brk.sound === 'metal') sparks(o.x, o.y, 9);
  if (BIOMES[o.b].snow) for (let i = 0; i < 7; i++) smoke(o.x + rnd(-14, 14), o.y + rnd(-14, 14), '#f2f7fb', rnd(8, 15));
  if (c !== P) return true;
  const keep = brk.heavy ? 0.58 : 0.93;
  c.vx *= keep;
  c.vy *= keep;
  c.flash = 0.1;
  crash(brk.sound);
  hurt(brk.heavy ? speed * 0.032 : speed * 0.006);
  return true;
}
function hitProps(c) {
  townPush(c);
  trechoPush(c);
  // viatura fora da tela atravessa o cenário, para chegar sempre até você
  if (c === P ? P.air : !onScreen(c.x, c.y, 40)) return;
  const i = Math.floor(c.y / 150);
  for (let k = i - 1; k <= i + 1; k++)
    for (const o of cell(k)) {
      if (o.gone) continue;
      let dx = c.x - o.x,
        dy = c.y - o.y;
      const m = o.r + c.w * 0.6;
      if (Math.abs(dx) > m || Math.abs(dy) > m) continue;
      const d = Math.hypot(dx, dy);
      if (d >= m || d < 0.01) continue;
      dx /= d;
      dy /= d;
      if (smash(c, o, -(c.vx * dx + c.vy * dy))) continue;
      c.x += dx * (m - d);
      c.y += dy * (m - d);
      const v = c.vx * dx + c.vy * dy;
      if (v < 0 && c !== P) {
        // viatura só desliza em volta: cenário não causa dano nela
        c.vx -= v * dx;
        c.vy -= v * dy;
      } else if (v < 0) {
        c.vx -= 1.4 * v * dx;
        c.vy -= 1.4 * v * dy;
        if (-v > 90 && !foot) {
          sparks(c.x - (dx * c.w) / 2, c.y - (dy * c.w) / 2, 8);
          debris(c.x - (dx * c.w) / 2, c.y - (dy * c.w) / 2, 4, '#8a7a66');
          c.flash = 0.1;
          hurt(-v * 0.035);
        }
      }
    }
}
function segHit(c, s) {
  return Math.abs(c.y - s.y) < c.l * 0.45 && Math.abs(c.x - s.x) < s.len / 2 + c.w * 0.3;
}
function updateHeli(dt) {
  if (inGloria()) return;
  if (!heli) {
    heliT -= dt;
    if (heliT <= 0 && T > 110 && !(war && war.ns.length)) {
      const a = rnd(0, TAU);
      heli = {
        x: P.x + Math.cos(a) * 900,
        y: P.y + Math.sin(a) * 900,
        a: 0,
        o: a,
        life: 16,
        cool: 1.5,
        aim: 0,
        burst: 0,
      };
      say('Helicóptero na área!');
      radio('heli');
    }
    return;
  }
  const h = heli;
  h.life -= dt;
  h.o += dt * 0.5;
  const out = h.life < 0,
    tx = P.x + Math.cos(h.o) * (out ? 1600 : 230),
    ty = P.y + Math.sin(h.o) * (out ? 1600 : 230),
    k = 1 - Math.exp(-(out ? 0.8 : 2.2) * dt);
  h.x += (tx - h.x) * k + (out ? 0 : P.vx * dt * 0.85);
  h.y += (ty - h.y) * k + (out ? 0 : P.vy * dt * 0.85);
  h.a = Math.atan2(P.y - h.y, P.x - h.x);
  if (!out) aimAt(h, dt, 460 * sight());
  if (h.life < -3) {
    heli = null;
    heliT = rnd(14, 22);
  }
}
function aimAt(c, dt, dist) {
  if ((P.ghost > 0 && !policeMode()) || boxer() || (c !== heli && !c.ns && !townClear(c.x, c.y, P.x, P.y)) || ((c === heli || c.ns) && trechoHide())) return (c.aim = c.burst = 0); // com o Zé a pé ninguém atira
  const d = Math.hypot(P.x - c.x, P.y - c.y);
  if (c.aim > 0) {
    c.aim -= dt;
    if (c.aim <= 0) {
      c.burst = Math.min((c.t && c.t.hot ? 12 : 7) + Math.floor(T / 14), 18); // rajada cresce com o tempo
      c.shotT = 0;
      const t = d / 850;
      c.sa = Math.atan2(P.y + P.vy * t * 0.75 - c.y, P.x + P.vx * t * 0.75 - c.x);
    }
  } else if (c.burst > 0) {
    c.shotT -= dt;
    if (c.shotT <= 0) {
      c.burst--;
      c.shotT = 0.08;
      /* a mira corrige devagar durante a rajada: dá para escapar mudando de direção */
      c.sa += clamp(wrap(Math.atan2(P.y - c.y, P.x - c.x) - c.sa), -0.03, 0.03);
      const hot = Boolean(c.t && c.t.hot),
        wide = hot ? 0.05 : 0.08,
        a = c.sa + rnd(-wide, wide);
      shots.push({
        x: c.x + Math.cos(a) * 30,
        y: c.y + Math.sin(a) * 30,
        vx: Math.cos(a) * 850,
        vy: Math.sin(a) * 850,
        life: 1,
        ns: c.ns,
        hot,
        high: c === heli,
      });
      part(3, c.x + Math.cos(a) * 32, c.y + Math.sin(a) * 32, 0, 0, 0.08, 16);
      gunshot(c);
    }
  } else {
    c.cool -= dt;
    if (c.cool <= 0 && d < dist && d > 110) {
      const hot = c.t && c.t.hot;
      c.aim = hot ? 0.42 : 0.6;
      c.cool = (hot ? rnd(0.9, 1.7) : rnd(2, 3.2)) / Math.min(2, harm() * 0.8 + 0.2);
    }
  }
}

const input = { x: 0, y: 0, side: 0, drift: false, brake: false, fire: false },
  keys = {};
/* setas: um volante. Toque curto corrige de leve; segurando, a curva vai fechando.
   Ao soltar ele volta ao centro e, se o carro já estiver quase reto, acompanha a pista */
function wheel(dt) {
  const side = input.side;
  P.held = side && side === P.side ? P.held + dt : 0;
  P.side = side;
  const goal = side * (0.36 + 0.36 * clamp(P.held / 0.35, 0, 1));
  P.wheel = (P.wheel || 0) + (goal - (P.wheel || 0)) * (1 - Math.exp(-dt * (side ? 15 : 18)));
  if (side || input.drift || keys.d || inGloria()) return P.wheel;
  const way = Math.sin(P.a) < 0 ? -1 : 1,
    road = Math.atan2(way * 60, roadX(P.y + way * 60) - roadX(P.y)),
    miss = wrap(road - P.a);
  return P.wheel + (Math.abs(miss) < 0.45 ? miss * 0.25 : 0);
}
function control(dt) {
  let x = input.x,
    y = input.y;
  const kx = (keys.r ? 1 : 0) - (keys.l ? 1 : 0),
    ky = (keys.dn ? 1 : 0) - (keys.up ? 1 : 0);
  if (kx || ky) {
    const h = Math.hypot(kx, ky);
    x = kx / h;
    y = ky / h;
  }
  if (mode === 'setas' && !x && !y) return wheel(dt);
  return Math.hypot(x, y) > 0.12 ? clamp(wrap(Math.atan2(y, x) - P.a) * 4, -1, 1) : 0;
}
/* a polícia aparece cada vez mais: viaturas, tocaias, spikes e bloqueios */
function sendPolice(dt) {
  if (inTown(P)) return sendTown(dt);
  if (P.ghost > 0 || nsHere()) return;
  spawnT -= dt;
  if (spawnT <= 0 && cops.length < Math.min(2 + Math.floor(T / 16), 14 + clamp(Math.floor((T - 220) / 50), 0, 4))) {
    spawnCop();
    spawnT = Math.max(0.4, 2.6 - T / 65);
  }
  unitT -= dt;
  if (unitT <= 0) {
    spawnUnit();
    unitT = Math.max(4, 15 - T / 15);
  }
  spikeT -= dt;
  if (spikeT <= 0) {
    spawnSpikes();
    spikeT = Math.max(3.5, 13 - T / 18);
  }
  blockT -= dt;
  if (blockT <= 0 && Math.abs(P.vy) > 120 && Math.abs(P.x - roadX(P.y)) < ROAD) {
    spawnBlock();
    blockT = Math.max(24, 46 - T / 10);
    unitT = Math.max(unitT, 7);
    spikeT = Math.max(spikeT, 7);
  }
}
/* volante, motor, gasolina e marcas no chão */
function drivePlayer(dt, alive) {
  const drift = alive && (input.drift || keys.d),
    off = Math.abs(P.x - roadX(P.y)) > ROAD / 2 && !inTown(P);
  if (alive && !policeMode()) {
    if (P.fuel < 25 && !P.warned) radio(electric() ? 'bateria' : 'gasolina');
    P.warned = P.fuel < 25;
    P.fuel = Math.max(0, P.fuel - dt * (P.nitro > 0 ? 3.6 : 2.4) * (P.kind === 'dragao' ? 0.75 + 0.45 * P.push : 1) * (inGloria() ? 0.55 : 1));
    if (P.fuel <= 0) P.nitro = 0;
  }
  const dry = P.fuel <= 0;
  P.dryT = dry ? (P.dryT || 0) + dt : 0;
  const push = P.push || 0; // só o carro elétrico acelera a mais
  let max = P.nitro > 0 ? P.vmax * (1.42 + 0.08 * push) : P.vmax * (1 + (DRAGON.boost - 1) * push);
  if (P.jetT > 0) max *= 1.2;
  if (off) max *= 0.9;
  if (P.flat > 0) max *= 0.66;
  if (P.jam > 0) max *= 0.62;
  const braking = alive && !P.air && (P.giveUp || P.leaving || (hunt.in && (input.brake || keys.b)) || (policeMode() && (input.brake || keys.b || pullOver())));
  if (P.leaving && (!alive || !hunt.in)) P.leaving = false;
  const guide = alive && hunt.in && townField && !inGloria() && // em Glória as ruas são largas e a direção é toda sua
     !drift && !P.air && !P.giveUp && !(P.slip > 0) ? townGuide() : null;
  if (guide) max = Math.min(max, guide.max);
  if (braking) max = 60;
  if (!alive || dry) max = 0;
  const grip = P.air ? 0.2 : P.slip > 0 ? 0.8 : (drift ? 2 : 13) * (biome === 3 ? 0.7 : 1) * wetGrip();
  const slip = drive(
    P,
    dt,
    alive ? (dragon.pilot > 0 && hasDragon() && !P.giveUp ? pilotSteer(dt) : guide ? guide.steer : control(dt)) * (P.air ? 0.3 : 1) : 0,
    alive && !dry && !P.air && !braking ? (P.nitro > 0 ? P.acc * 1.4 : P.acc) * (1 + 0.35 * push) : 0,
    max,
    drift ? P.turn * 1.2 : P.turn,
    grip,
  );
  const sp = Math.hypot(P.vx, P.vy),
    fx = Math.cos(P.a),
    fy = Math.sin(P.a);
  if (alive) dist += sp * dt;
  if (guide && !braking && sp > guide.max) {
    const k = Math.exp(-2.6 * dt);
    P.vx *= k;
    P.vy *= k;
  }
  if (braking) {
    const k = Math.exp(-2.4 * dt);
    P.vx *= k;
    P.vy *= k;
    if (sp > 160)
      for (const q of P.kind === 'moto' ? [0] : [-10, 10]) skids.push({ x: P.x - fx * 17 - fy * q, y: P.y - fy * 17 + fx * q, dx: -P.vx * dt * 1.3, dy: -P.vy * dt * 1.3, life: 2 });
  }
  if (P.leaving && sp < 85) return leaveInTown(), { dry: false, sp, drift: false };
  if (alive) updateDragon(dt);
  updateRamps(dt, alive);
  if (Math.abs(slip) > 75 && sp > 150 && !P.air) {
    if (alive && !policeMode()) score += Math.abs(slip) * dt * 0.25;
    for (const k of P.kind === 'moto' ? [0] : [-10, 10])
      skids.push({
        x: P.x - fx * 17 - fy * k,
        y: P.y - fy * 17 + fx * k,
        dx: -P.vx * dt * 1.3,
        dy: -P.vy * dt * 1.3,
        life: 3,
      });
    const puff = lookColor('fumaca', P.look.fumaca);
    if (puff) smoke(P.x - fx * 24, P.y - fy * 24, shade(puff), rnd(8, 13));
    else if (Math.random() < 0.5)
      smoke(P.x - fx * 24, P.y - fy * 24, off || BIOMES[biome].snow ? BIOMES[biome].speck : '#d8dbe0', rnd(5, 9));
  }
  if (P.nitro > 0) part(3, P.x - fx * 28, P.y - fy * 28, -fx * 60, -fy * 60, 0.22, 13);
  if (P.hp < P.max * 0.45 && Math.random() < (P.hp < P.max * 0.25 ? 0.4 : 0.15))
    smoke(P.x + fx * 16, P.y + fy * 16, '#2a2d33', rnd(6, 11));
  if (P.oil > 0) {
    P.oil -= dt;
    P.oilT -= dt;
    if (P.oilT <= 0) {
      P.oilT = 0.09;
      oils.push({ x: P.x - fx * 32, y: P.y - fy * 32, life: 7 });
    }
  }
  return { dry, sp, drift };
}
function update(dt) {
  for (const c of [P, ...cops, ...units, ...runners, ...allies, ...officers, ...guards, ...guardMen]) {
    c.px = c.x;
    c.py = c.y;
    c.pa = c.a;
    c.flash -= dt;
  }
  const alive = state === 'play' && !arrest;
  msgT -= dt;
  if (msgT <= 0 && $('msg').textContent) $('msg').textContent = '';
  if (alive) {
    T += dt;
    score += dt * 12;
  } else if (!arrest) overT += dt;
  const lv = 1 + Math.floor(T / 18);
  if (lv > level && !policeMode()) {
    const n = TYPES.find((t) => t.at && t.at > T - 18 && t.at <= T);
    level = lv;
    if (!inGloria()) say(n ? 'Chegou: ' + n.name + '!' : 'Procurado nível ' + lv);
    if (n && !inGloria()) radio('reforco', { name: n.name });
  }
  const b = biomeAt(P.y);
  if (b !== biome && !inTown(P)) {
    biome = b;
    say(BIOMES[b].name);
    if (alive && !policeMode()) radio('regiao', { name: BIOMES[b].name });
  }

  updateTown(dt, alive);
  updateGloria(dt, alive);
  updateTrechos(dt, alive);
  /* jogador */
  P.nitro -= dt;
  P.shield -= dt;
  P.flat -= dt;
  const { dry, sp, drift } = foot ? walkPlayer(dt, alive) : drivePlayer(dt, alive);
  updateKeeper(dt, alive);

  if (alive) {
    if (!policeMode() && !foot) {
      sendPolice(dt);
      if (!inTown(P)) updateHabits(dt);
      updateCalls(dt);
    }
    if (!policeMode()) updateVillages(dt, alive);
    updateSky(dt);
    updateGhost();
    updateClown();
    watchFair(dt);
    watchHands();
    sendBeat();
    if (P.y < nextBox + Math.max(H / zoom, 900)) {
      if (P.y < nextBox - 600) nextBox = P.y - 900;
      addBox(nextBox);
      nextBox -= rnd(1100, 1700);
    } else if (P.vy > 100 && !boxes.some((o) => o.y > P.y && o.y < P.y + 1800))
      addBox(P.y + Math.max(H / zoom, 900) * 0.7);
  }

  if (alive) wildItems(dt, sp);
  if (policeMode()) updateChase(dt, alive);
  if (alive && !policeMode() && !(foot && foot.t < FOOT.fireAt)) updateHeli(dt);
  if (alive && !policeMode()) {
    /* galões: um a cada trecho, e um extra quando o tanque está baixo */
    const gas = (y) => boxes.push({ x: roadX(y) + rnd(-0.36, 0.36) * ROAD, y, k: 'G' });
    if (P.y < nextGas + Math.max(H / zoom, 900)) {
      gas(Math.min(nextGas, P.y - 700));
      nextGas = Math.min(nextGas, P.y - 700) - rnd(7000, 9500);
    }
    if (P.fuel < 28 && !(foot && (foot.can || foot.free)) && !boxes.some((o) => o.k === 'G' && Math.hypot(o.x - P.x, o.y - P.y) < 1500)) {
      const dir = P.vy > 100 ? 1 : -1;
      if (P.wild === undefined) gas(P.y + dir * Math.max(H / zoom, 900) * 0.65);
      else wildBox('G');
    }
  }
  let touching = false;
  if (foot && !foot.cop) footCars(dt, alive);
  else for (const c of cops) {
    const d = Math.hypot(P.x - c.x, P.y - c.y),
      lead = Math.min(d / 900, 0.55),
      retreat = nsHere(),
      lost = retreat ? [c.x + (c.x - P.x) * 3, c.y + (c.y - P.y) * 3] : P.ghost > 0 && (c.lost ||= [P.x + rnd(-700, 700), P.y + rnd(-500, 500)]),
      goal = lost && retreat ? null : townGoal(c, d),
      pass = lost || goal ? null : headOn(c),
      [gx, gy] = goal ? [goal.x, goal.y] : lost || pass || [P.x + P.vx * lead + (d > 180 ? c.off : 0), P.y + P.vy * lead];
    if (!lost) c.lost = null;
    let diff = wrap(Math.atan2(gy - c.y, gx - c.x) - c.a);
    const ci = Math.floor(c.y / 150),
      ca = Math.cos(c.a),
      sa = Math.sin(c.a);
    for (let k = ci - 1; k <= ci + 1; k++)
      for (const o of cell(k)) {
        if (o.gone) continue;
        const dx = o.x - c.x,
          dy = o.y - c.y,
          ahead = dx * ca + dy * sa,
          side = dy * ca - dx * sa;
        if (ahead > 0 && ahead < 150 && Math.abs(side) < o.r + c.w * 0.7) diff += side > 0 ? -0.8 : 0.8;
      }
    c.stun -= dt;
    if (c.stun > 0) {
      c.a += 8 * dt * Math.min(c.stun, 1);
      drive(c, dt, 0, 0, 0, 0, 0.9);
      if (Math.random() < 0.25) smoke(c.x, c.y, '#cfd3da', 8);
    } else {
      /* quem vem atrás mantém o fôlego até encostar; antes largava a perseguição a meia tela */
      const behind = (c.x - P.x) * P.vx + (c.y - P.y) * P.vy < 0,
        boost = goal ? (goal.direct ? 1.05 : goal.calm ? 0.55 : 0.9) : pass || (lost && !retreat) ? PASS.slow : d > (behind ? 230 : 480) ? 1.35 : 1;
      drive(
        c,
        dt,
        clamp(diff * 3, -1, 1),
        c.t.acc * boost * pace() * 1.25,
        c.t.max * pace() * boost * (goal ? clamp(1.15 - Math.abs(diff), 0.34, 1) : Math.abs(diff) > 1.6 ? 0.55 : 1) * (P.slowT > 0 ? 0.4 : 1),
        c.t.turn * (goal ? 1.9 : 1),
        (goal ? 8 : Math.abs(diff) > 1 ? 3 : 6) * wetGrip(),
      );
      if (retreat) c.aim = c.burst = c.charge = 0;
      else if (c.t.gun && alive && !c.quit) aimAt(c, dt, (c.t.hot ? 640 : 520) * sight());
      if (c.t.jam && alive && !lost) jamPulse(c, dt, d);
      if (alive && !lost && (c.t.ram || c.t.spiker)) {
        c.skill -= dt;
        c.charge -= dt;
        if (c.skill <= 0) {
          if (c.t.ram && !pass && d < 420 && Math.abs(diff) < 0.6) {
            c.charge = 0.9;
            c.skill = rnd(3, 5);
          } else if (c.t.spiker && d < 650 && (c.x - P.x) * P.vx + (c.y - P.y) * P.vy > 0) {
            strips.push({ x: c.x - ca * 55, y: c.y - sa * 55, len: 110, life: 9, owner: c });
            c.skill = rnd(3.5, 5.5);
          }
        }
        if (c.charge > 0 && !pass) {
          c.vx += ca * 700 * dt;
          c.vy += sa * 700 * dt;
          part(3, c.x - ca * 32, c.y - sa * 32, 0, 0, 0.2, 12);
        }
      }
    }
    for (const o of oils)
      if (c.stun <= 0 && Math.abs(o.x - c.x) < 26 && Math.abs(o.y - c.y) < 26) c.stun = 1.4;
    for (const s of strips)
      if (c.stun <= 0 && s.owner !== c && !s.block && segHit(c, s)) {
        c.stun = 1.6;
        c.hp -= 15;
        sparks(c.x, c.y, 8);
      }
    hitProps(c);
    if (c.hp < c.max * 0.55 && Math.random() < 0.2)
      smoke(c.x + ca * 14, c.y + sa * 14, '#30333a', rnd(5, 10));
    if (c.hp < c.max * 0.25 && Math.random() < 0.25)
      part(3, c.x + ca * 14 + rnd(-6, 6), c.y + sa * 14 + rnd(-6, 6), 0, -20, 0.3, 11);
    const h = collide(P, c);
    if (h) {
      touching = true;
      c.rubAt = T;
      if (h > 80 && !(P.ramT > 0)) {
        /* o blindado empurra encostado: conta uma batida de cada vez, e com teto menor */
        const heavy = c.t.mass > 3;
        if (!heavy || T - (c.hitAt ?? -9) > 0.6) {
          c.hitAt = T;
          hurt(Math.min(heavy ? 9 : 22, h * 0.022 * c.t.dmg * harm()) * (goal ? 0.6 : 1)); // rua estreita: não dá para desviar de tudo
        }
        c.hp -= h * (P.shield > 0 ? 0.3 : 0.09) * (drift ? 1.5 : 1);
      }
    }
  }
  updateOfficers(dt, alive);
  updateWar(dt, alive);
  if (arrest) updateArrest(dt);
  updateGuns(dt, alive);
  updatePeels(dt, alive);
  updateSkill(dt, alive);
  updateGuards(dt, alive);
  updateBiker(dt, alive);
  for (const u of units) {
    if (!u.quiet && alive && !foot && !nsHere()) {
      aimAt(u, dt, 640 * sight());
      const d = Math.hypot(u.x - P.x, u.y - P.y);
      if (d < 520) u.seen = true;
      /* a que está parada na pista só arranca depois que o carro passa por ela */
      const passed = (u.x - P.x) * P.vx + (u.y - P.y) * P.vy < 0 || sp < 150;
      if (u.seen && passed && d > 300) {
        u.chase = true;
        Object.assign(u, { fixed: false, mass: SUV.mass, off: rnd(-35, 35), skill: 3, charge: 0 });
        cops.push(u);
      }
    }
    const h = collide(P, u);
    if (h) u.rubAt = T;
    if (h > 80 && !u.ally && !foot) {
      hurt(h * 0.02);
      u.hp -= h * 0.18;
    }
    for (const c of cops) {
      const q = collide(c, u);
      if (q > 110 && !u.block) {
        c.hp -= q * 0.13;
        u.hp -= q * 0.1;
      }
    }
  }
  for (let i = 0; i < cops.length; i++)
    for (let j = i + 1; j < cops.length; j++) {
      const h = collide(cops[i], cops[j]);
      if (h > 110) {
        const k = cops[i].t.hot && cops[j].t.hot ? 0.04 : 0.13; // a Caatinga sabe andar junta
        cops[i].hp -= h * k;
        cops[j].hp -= h * k;
      }
    }
  for (const w of wrecks) {
    const c = w;
    if (Math.hypot(c.vx, c.vy) > 60) {
      const dx = P.x - c.x,
        dy = P.y - c.y;
      if (dx * dx + dy * dy < 1400) hurt(0.3);
    }
  }
  hitProps(P);

  for (const s of strips) {
    s.life -= dt;
    if (!s.used && !s.ally && alive && !foot && !P.air && segHit(P, s)) {
      s.used = true;
      if (P.shield <= 0) {
        P.flat = P.flatT;
        hurt(12 * harm());
        say('PNEU FURADO!');
        if (!policeMode()) radio('furou');
        sparks(P.x, P.y, 20);
        boom();
      }
    }
  }
  barriers = barriers.filter((o) => {
    if (!P.air && !foot && Math.abs(o.x - P.x) < 34 && Math.abs(o.y - P.y) < 24) {
      debris(o.x, o.y, 10, '#ff7a1a');
      sparks(o.x, o.y, 6);
      if (!o.ally) hurt(2);
      return false;
    }
    return Math.abs(o.y - P.y) < 2200;
  });
  for (const s of shots) {
    const ox = s.x,
      oy = s.y;
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.life -= dt;
    if (town && !s.ns && !s.high && inTown(s) && wallAt(...toTown(town, s.x, s.y)) < -2) s.life = 0;
    /* testa o trecho percorrido pela bala */
    const dx = s.x - ox,
      dy = s.y - oy,
      t = clamp(((P.x - ox) * dx + (P.y - oy) * dy) / (dx * dx + dy * dy), 0, 1);
    if (Math.hypot(ox + dx * t - P.x, oy + dy * t - P.y) < (foot ? 9 : 17) && !P.air) {
      s.life = 0;
      if (foot) hurt(11 * (1 - 0.15 * bodyLevel('colete')), 'tiro');
      else {
        sparks(P.x, P.y, 7);
        bulletHit();
        if (s.ns) war.downAt = T;
        hurt(s.ns ? 3.2 + 0.3 * warHeat() : (s.hot ? 1.9 : 1.8) * harm(), 'tiro');
      }
    }
  }

  const dead = (c) => {
    if (c.hp <= 0) {
      explode(c);
      if (alive) {
        const p = Math.round(100 * c.mass);
        score += p;
        kills++;
        const $$ = pay(c.mass * 85);
        earn($$);
        say('Viatura destruída! + $ ' + $$);
        if (kills % 4 === 1) radio('baixa');
      }
      return true;
    }
    return false;
  };
  cops = cops.filter((c) => !dead(c) && !(nsHere() && Math.hypot(c.x - P.x, c.y - P.y) > 420 && !onScreen(c.x, c.y, 60)));
  for (const c of cops)
    if (alive && !(P.ghost > 0) && !nsHere() && !(hunt.in && hunt.calm > 0) && Math.hypot(c.x - P.x, c.y - P.y) > Math.max(1500, Math.hypot(W, H) / zoom)) place(c);
  updateSkim(alive);
  units = units.filter((c) => !c.chase && !dead(c) && Math.abs(c.y - P.y) < 2200);
  boxes = boxes.filter((o) => {
    if (alive && Math.hypot(o.x - P.x, o.y - P.y) < 44) {
      let cash = pay(60);
      if (!policeMode() && !foot) learnWant(o.k, true);
      if (chargeTool(o.k)) {
        // spikes, bloqueio ou reforço do modo polícia
      } else if (o.k === 'G') {
        if (foot) {
          if (!foot.wreck) foot.can = true;
          radio(electric() ? 'raio' : 'galao');
        } else P.fuel = Math.min(100, P.fuel + 45);
        if (foot && foot.wreck) say('O carro precisa de um KIT DE REPARO');
        else say(electric() ? (foot ? 'ENERGIA NA MÃO! Volte para o carro' : 'ENERGIA!') : foot ? 'GALÃO NA MÃO! Volte para o carro' : 'GASOLINA!');
      } else if (o.k === '$') {
        cash += pay(450);
        say('MALOTE! + ' + cashFmt(cash));
      } else if (o.k === 'N') {
        if (foot) foot.breath = 1;
        else P.nitro = 3.5 * coffee();
        say(foot ? 'FÔLEGO CHEIO!' : coffee() > 1 ? 'CAFÉ PURO!' : 'NITRO!');
      } else if (o.k === 'E') {
        P.shield = 7;
        say('ESCUDO!');
      } else if (o.k === '+') {
        P.hp = Math.min(P.max, P.hp + P.max * 0.35);
        P.flat = 0;
        if (foot && foot.wreck) foot.can = true;
        say(foot ? (foot.wreck ? 'KIT DE REPARO NA MÃO! Volte para o carro' : 'CURATIVO!') : 'REPARO!');
      } else if (o.k === 'O') {
        const w = foot && !foot.cop && WEAPONS[bodyLevel('arma')];
        if (w) foot.ammo += w.mag;
        else if (foot) for (let i = 0; i < 7; i++) oils.push({ x: P.x + rnd(-45, 45), y: P.y + rnd(-45, 45), life: 9 });
        else P.oil = 3;
        say(w ? 'MUNIÇÃO! + ' + w.mag + ' tiros' : 'ÓLEO NA PISTA!');
      } else {
        pulse = 0.5;
        say('PULSO!');
        for (const c of [...cops, ...units, ...runners, ...officers])
          if (Math.hypot(c.x - P.x, c.y - P.y) < 520) {
            c.stun = 2.6;
            c.hp -= 25;
            c.aim = c.burst = 0;
          }
      }
      earn(cash);
      score += 25;
      got++;
      for (let i = 0; i < 14; i++) part(1, o.x, o.y, rnd(-220, 220), rnd(-220, 220), 0.45, 3, itemColor(o.k));
      part(4, o.x, o.y, 0, 0, 0.35, 60, itemColor(o.k));
      beep(660, 0.08);
      beep(990, 0.12, 0.08);
      return false;
    }
    return Math.abs(o.y - P.y) < 2200;
  });
  for (const w of wrecks) {
    w.life -= dt;
    w.x += w.vx * dt;
    w.y += w.vy * dt;
    w.a += w.va * dt;
    const k = Math.exp(-2.2 * dt);
    w.vx *= k;
    w.vy *= k;
    w.va *= k;
    if (Math.random() < 0.3)
      part(3, w.x + rnd(-12, 12), w.y + rnd(-8, 8), rnd(-10, 10), -25, 0.4, rnd(9, 16));
    if (Math.random() < 0.18) smoke(w.x, w.y, '#1d2025', rnd(8, 15));
  }
  wrecks = wrecks.filter((w) => w.life > 0);
  oils = oils.filter((o) => (o.life -= dt) > 0);
  strips = strips.filter((s) => s.life > 0 && Math.abs(s.y - P.y) < 2200);
  shots = shots.filter((s) => s.life > 0);
  for (const s of skids) s.life -= dt;
  while (skids.length && (skids[0].life <= 0 || skids.length > 320)) skids.shift();
  updateParts(dt);

  shake *= Math.exp(-7 * dt);
  pulse -= dt;
  flash -= dt;
  if (alive) {
    bust = clamp(bust + dt * (sp < 120 && touching && !(P.ghost > 0) ? 0.6 : -0.5), 0, 1);
    siren();
    if (foot) {
      if (foot.cop) {
        if (P.hp <= 0) over('Policial ferido');
        else if (clock_ <= 0) over('O fugitivo escapou');
      } else if (P.hp <= 0) startArrest(boxer() ? 'nocaute' : T >= WAR.stalkers ? 'morto' : 'ferido');
    } else if (P.hp <= 0 && !policeMode() && (neutralized() || guarded())) {
      knockOut();
      if (guarded()) guardsDown();
    }
    else if (P.hp <= 0) {
      flash = 0.25;
      explode({ x: P.x, y: P.y, a: P.a, vx: P.vx, vy: P.vy, t: { model: P.model } });
      over(policeMode() ? 'Viatura destruída' : 'Carro destruído');
    } else if (policeMode()) {
      if (clock_ < 12 && !P.warned) radio('tempo');
      P.warned = clock_ < 12;
      if (clock_ <= 0) over('O fugitivo escapou');
    } else if (P.giveUp && !P.air && (Math.hypot(P.vx, P.vy) < 90 || T - P.giveUpAt > 2.5)) startArrest('rendido');
    else if (bust >= 1) startArrest('preso');
    else if (dry && !P.giveUp && !P.air && Math.hypot(P.vx, P.vy) < (P.dryT > 5 ? 900 : P.dryT > 2 ? 170 : 45)) leaveCar(); // batida não o mantém preso no carro
  }
}
/* faíscas, fumaça e pedaços soltos */
function updateParts(dt) {
  for (const p of parts) {
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.a += p.va * dt;
    const k = Math.exp(-(p.t === 2 ? 3 : 1.5) * dt);
    p.vx *= k;
    p.vy *= k;
    if (p.t === 2) p.va *= k;
  }
  parts = parts.filter((p) => p.life > 0);
}
