/* ---------- força máxima ----------
   A fuga longa piora por etapas, e cada uma soma com as anteriores:
   4:50 cinco helicópteros dos Night Stalkers · 7:00 inteligência · 8:00 Força Aérea · 8:30 Astros 2020.
   Depois disso tudo fica mais frequente a cada 45 s */
const WAR = { stalkers: 290, intel: 420, air: 480, astros: 510, keep: 0.25 };
let war = null;
function resetWar() {
  war = {
    ...{ told: {}, ns: [], downAt: -99, drop: 0, zones: [], jets: [], missiles: [], queue: [] },
    ...{ gripenT: 1.5, tucanoT: 7, astrosT: 2.5, truckT: 0, side: 0 },
    know: { dodge: [0, 0], lanes: [0, 0, 0, 0, 0], want: {} }, // só o que ele fez nesta partida
  };
}
const warHeat = () => Math.max(0, (T - WAR.astros) / 45);
/* aviso em faixa própria: as outras mensagens não cobrem */
function warn(text, time = 2.4, side = 0) {
  war.note = { text, side, t: time };
}
function warOnce(key, at, fn) {
  if (T < at || war.told[key]) return;
  war.told[key] = true;
  fn();
}

/* ---------- inteligência ----------
   Usa junto as três coisas aprendidas na partida: o lado para onde desvia, a faixa e o item preferidos */
const smart = () => Boolean(war && war.told.intel);
const topOf = (list) => list.indexOf(Math.max(...list));
function startIntel() {
  const { dodge, want } = war.know,
    item = Object.keys(want).reduce((a, k) => (!a || want[k] > want[a] ? k : a), null),
    hits = kills / (T / 60) > 5;
  plan = { item, types: TYPES.filter((t) => (hits ? t.mass >= 2 : t.max >= 490)), say: item ? 'vigia' : 'tatica' };
  war.side = dodge[0] + dodge[1] > 2 ? (dodge[1] > dodge[0] ? 1 : -1) : 0;
  radio('inteligencia');
}

/* ---------- Night Stalkers ---------- */
/* enquanto eles estão no ar, a polícia comum recua e não manda ninguém */
const nsHere = () => Boolean(war && war.ns.some((h) => h.life > 0));
function callStalkers() {
  const a = rnd(0, TAU);
  war.ns = Array.from({ length: 5 }, (_, i) =>
    car(P.x + Math.cos(a) * 1150 + (i - 2) * 90, P.y + Math.sin(a) * 1150 + Math.abs(i - 2) * 80, a + Math.PI, { ns: true, i, life: 42, cool: 1.6 + i * 0.7, aim: 0, burst: 0 }),
  );
  heli = null;
  heliT = 30;
}
function updateStalkers(dt, alive) {
  /* eles vêm uma vez só por partida */
  if (alive && !foot && !inGloria())
    warOnce('ns', WAR.stalkers, () => {
      callStalkers();
      warn('NIGHT STALKERS! 5 helicópteros', 3.5);
      radio('stalkers');
      war.orderT = 6;
    });
  if (war.orderT > 0 && (war.orderT -= dt) <= 0) radio('retirada');
  if (nsHere()) {
    war.lead = true;
    if (!arrest) for (const o of officers) if (o.who !== CAST.stalker) o.leave = true;
  } else if (war.lead) {
    war.lead = false;
    spawnT = 0.5;
    if (alive) radio('retomada');
  }
  const busy = war.ns.filter((h) => h.aim > 0 || h.burst > 0).length;
  let slots = 2 - busy;
  for (const h of war.ns) {
    h.px = h.x;
    h.py = h.y;
    h.pa = h.a;
    h.life -= dt;
    if (foot && !arrest) h.life = Math.max(h.life, 4); // com você a pé eles não vão embora
    const out = h.life < 0,
      q = T * 0.32 + (h.i * TAU) / 5,
      R = out ? 1900 : (foot ? 200 : 250) + (h.i % 2) * 80,
      k = 1 - Math.exp(-(out ? 0.7 : 1.9) * dt);
    h.x += (P.x + Math.cos(q) * R - h.x) * k + (out ? 0 : P.vx * dt * 0.86);
    h.y += (P.y + Math.sin(q) * R * 0.9 - h.y) * k + (out ? 0 : P.vy * dt * 0.86);
    h.a += wrap(Math.atan2(P.y - h.y, P.x - h.x) - h.a) * (1 - Math.exp(-5 * dt));
    if (out || !alive || (foot && foot.t < 6)) {
      h.aim = h.burst = 0;
      continue;
    }
    /* no máximo dois atiram ao mesmo tempo */
    if (h.aim <= 0 && h.burst <= 0 && h.cool <= dt) {
      if (slots > 0) slots--;
      else h.cool = rnd(0.3, 0.9);
    }
    aimAt(h, dt, 520 * sight());
    if (foot) h.burst = Math.min(h.burst, 4);
  }
  if (war.ns.length && war.ns.every((h) => h.life < -4)) war.ns = [];
}
/* o carro parou por causa deles: a fuga continua a pé e uma equipe desce pelas cordas */
const neutralized = () => war.ns.length > 0 && T - war.downAt < 5;
function knockOut() {
  flash = 0.25;
  boom();
  sparks(P.x, P.y, 30);
  debris(P.x, P.y, 14, '#2b313d');
  for (let i = 0; i < 10; i++) smoke(P.x + rnd(-18, 18), P.y + rnd(-18, 18), '#22252b', rnd(12, 22));
  leaveCar(true, true);
  P.shield = 3;
  shots = [];
  war.drop = 5;
  war.dropT = 1.6;
}
function ropeTeam(dt) {
  for (const o of officers) if (o.drop > 0) o.drop -= dt;
  if (!foot || arrest) return;
  /* sozinhos no caso, eles mandam mais gente quando a equipe cai */
  if (war.drop <= 0 && nsHere() && officers.filter((o) => o.who === CAST.stalker && !o.down).length < 2) {
    war.drop = 2;
    war.dropT = 5;
  }
  if (war.drop <= 0 || (war.dropT -= dt) > 0) return;
  const h = war.ns[war.drop % Math.max(1, war.ns.length)];
  if (!h) return (war.drop = 0);
  war.dropT = 0.7;
  war.drop--;
  const o = addOfficer(h.x, h.y, h.a);
  Object.assign(o, { who: CAST.stalker, tac: true, wait: 1.6, drop: 1.5, shooter: war.drop % 2 === 0 });
}

/* ---------- explosões anunciadas no chão ---------- */
function blast(x, y, r, share, small, bomb) {
  const d = Math.hypot(P.x - x, P.y - y);
  if (d < r + P.w * 0.3 && state === 'play' && !arrest && !trechoHide()) hurt(P.max * (bomb && d < F35.direct + P.w * 0.3 ? 9 : share), 'tiro'); // bomba em cheio não tem volta
  for (const c of [...cops, ...units, ...guards]) if (Math.hypot(c.x - x, c.y - y) < r) c.hp -= small ? 12 : bomb ? 999 : 80;
  for (const o of officers) if (!o.down && Math.hypot(o.x - x, o.y - y) < r) o.stun = 2;
  sparks(x, y, small ? 6 : 20);
  part(4, x, y, 0, 0, small ? 0.2 : 0.45, small ? 26 : r * 1.15, '#ffd25a');
  for (let i = 0; i < (small ? 2 : 9); i++) part(3, x + rnd(-r, r) * 0.4, y + rnd(-r, r) * 0.4, rnd(-80, 80), rnd(-80, 80), rnd(0.25, 0.7), small ? 12 : rnd(20, 38));
  for (let i = 0; i < (small ? 1 : 5); i++) smoke(x + rnd(-r, r) * 0.5, y + rnd(-r, r) * 0.5, '#2a2620', small ? 8 : rnd(14, 26));
  if (d < 900) shake = Math.max(shake, (small ? 4 : 13) * (1 - d / 900));
  if (small) return bulletHit();
  if (bomb) return bombSound(x, y);
  boom();
}
const heading = () => (P.vy > 60 ? 1 : -1);
/* os caças acertam um lado inteiro da pista. O outro fica livre */
function gripenStrike(side) {
  const dir = heading(),
    cy = P.y + P.vy * 2.4;
  for (let i = -3; i <= 5; i++) {
    const y = cy + dir * i * 118;
    war.zones.push({ x: roadX(y) + side * ROAD * 0.26 + rnd(-10, 10), y, r: 96, t: 2.5 + (i + 3) * 0.06, all: 2.5 + (i + 3) * 0.06, share: 0.34, missile: true });
  }
  for (const s of [-1, 1]) war.jets.push({ kind: 'gripen', x: roadX(P.y) + side * ROAD * 0.26 + s * 70, y: P.y - dir * (2300 + s * 120), vx: 0, vy: dir * 1500 + P.vy * 0.6, h: 250, life: 4.2 });
  warn(side < 0 ? 'MÍSSEIS! Vá para a DIREITA' : 'MÍSSEIS! Vá para a ESQUERDA', 2.7, -side);
  for (let i = 0; i < 5; i++) beep(1250, 0.07, i * 0.2, 0.05);
  jetSound();
}
/* os Super Tucanos varrem com metralhadora a faixa onde você está */
function tucanoRun() {
  const dir = heading(),
    off = clamp(P.x - roadX(P.y), -ROAD * 0.45, ROAD * 0.45),
    cy = P.y + P.vy * 1.5;
  for (let i = -3; i < 13; i++) {
    const y = cy + dir * i * 46 + P.vy * 0.055 * i;
    war.zones.push({ x: roadX(y) + off + (i % 2 ? 13 : -13), y, r: 27, t: 1.4 + (i + 3) * 0.055, all: 1.4 + (i + 3) * 0.055, share: 0.055, small: true });
  }
  for (const s of [-1, 1]) war.jets.push({ kind: 'tucano', x: roadX(P.y) + off + s * 62, y: P.y - dir * (900 + s * 70), vx: 0, vy: dir * 620 + P.vy, h: 150, life: 4.5 });
  warn('SUPER TUCANOS! Saia da linha', 1.8);
}
function updateZones(dt) {
  for (const z of war.zones) if ((z.t -= dt) <= 0) blast(z.x, z.y, z.r, z.share, z.small, z.bomb);
  war.zones = war.zones.filter((z) => z.t > 0);
  for (const j of war.jets) {
    j.life -= dt;
    j.x += j.vx * dt;
    j.y += j.vy * dt;
    if (j.kind === 'tucano' && Math.abs(j.y - P.y) < 700 && Math.random() < 0.5) part(3, j.x, j.y, 0, 0, 0.05, 9);
  }
  war.jets = war.jets.filter((j) => j.life > 0);
}

/* ---------- Astros 2020: míssil teleguiado ----------
   Ele vira pouco: um desvio na hora certa faz o míssil passar reto e perder você */
const GUIDED = { turn: 1.3, share: 0.32, near: 27 };
const ASTROS = { name: 'Astros 2020', max: 0, acc: 0, turn: 0, l: 92, w: 38, mass: 5, hp: 150, dmg: 1, model: POLICE.astros };
function parkAstros() {
  const dir = heading(),
    y = P.y + dir * 1500,
    s = Math.random() < 0.5 ? -1 : 1;
  if (trechoNear(y, 150)) return;
  units.push(car(roadX(y) + s * (ROAD / 2 + 48), y, dir > 0 ? -Math.PI / 2 + s * 0.3 : Math.PI / 2 - s * 0.3, { t: ASTROS, l: 92, w: 38, mass: 5, hp: 150, max: 150, cool: 99, aim: 0, burst: 0, side: s, fixed: true, quiet: true, astros: true }));
}
function launchGuided() {
  const truck = units.find((u) => u.astros && Math.abs(u.y - P.y) < 1700 && Math.hypot(u.x - P.x, u.y - P.y) > 350),
    a = Math.atan2(P.vy, P.vx) + rnd(-0.9, 0.9) + (Math.random() < 0.3 ? Math.PI : 0),
    x = truck ? truck.x : P.x + Math.cos(a) * 1250,
    y = truck ? truck.y : P.y + Math.sin(a) * 1250,
    v = Math.max(640, Math.hypot(P.vx, P.vy) * 1.2 + 120);
  war.missiles.push({ x, y, px: x, py: y, a: Math.atan2(P.y - y, P.x - x), v, life: 6, lock: true, best: 1e9, beepT: 0, h: truck ? 60 : 150 });
  if (truck) for (let i = 0; i < 12; i++) smoke(x + rnd(-24, 24), y + rnd(-24, 24), '#d8d2c4', rnd(12, 24));
  whoosh();
}
function updateGuided(dt, alive) {
  for (const m of war.missiles) {
    m.px = m.x;
    m.py = m.y;
    m.life -= dt;
    m.h += (22 - m.h) * (1 - Math.exp(-2.4 * dt));
    const d = Math.hypot(P.x - m.x, P.y - m.y),
      goal = Math.atan2(P.y + P.vy * Math.min(d / m.v, 0.5) - m.y, P.x + P.vx * Math.min(d / m.v, 0.5) - m.x);
    if (m.lock) {
      m.a += clamp(wrap(goal - m.a), -GUIDED.turn * dt, GUIDED.turn * dt);
      m.best = Math.min(m.best, d);
      m.beepT -= dt;
      if (alive && m.beepT <= 0) {
        m.beepT = clamp(d / 2600, 0.07, 0.4);
        beep(1700, 0.04, 0, 0.035, 'sine');
      }
      /* passou por você, ou você sumiu: perdeu o alvo */
      if (P.ghost > 0 || trechoHide() || !alive || (m.best < 260 && d > m.best + 45)) {
        m.lock = false;
        m.life = Math.min(m.life, 0.7);
        if (alive) say('DESVIOU DO MÍSSIL!');
      }
    }
    m.x += Math.cos(m.a) * m.v * dt;
    m.y += Math.sin(m.a) * m.v * dt;
    if (Math.random() < 0.8) smoke(m.x - Math.cos(m.a) * 14, m.y - Math.sin(m.a) * 14, '#e6e2d8', 5);
    part(3, m.x - Math.cos(m.a) * 16, m.y - Math.sin(m.a) * 16, 0, 0, 0.1, 9);
    const hit = m.h < 60 && [...cops, ...units].some((c) => !c.astros && Math.hypot(c.x - m.x, c.y - m.y) < c.w * 0.7);
    if (d < GUIDED.near && !P.air && m.h < 60) {
      m.life = 0;
      blast(m.x, m.y, 60, GUIDED.share);
    } else if (hit || m.life <= 0) {
      m.life = 0;
      blast(m.x, m.y, 60, 0.14);
    }
  }
  war.missiles = war.missiles.filter((m) => m.life > 0);
}

/* ---------- comando geral ---------- */
function updateWar(dt, alive) {
  if (!war || policeMode()) return;
  if (P.jam > 0) P.jam -= dt;
  if (war.note && (war.note.t -= dt) <= 0) war.note = null;
  updateStalkers(dt, alive);
  ropeTeam(dt);
  updateF35(dt, alive);
  updateZones(dt);
  updateGuided(dt, alive);
  if (!alive) return;
  warOnce('intel', WAR.intel, startIntel);
  if (foot || P.ghost > 0 || trechoHide() || inGloria()) return; // a pé, o céu espera
  warOnce('air', WAR.air, () => {
    warn('FORÇA AÉREA ACIONADA!', 1.5);
    radio('fab');
  });
  warOnce('astros', WAR.astros, () => {
    warn('ASTROS 2020! Mísseis teleguiados', 3);
    radio('astros');
  });
  const heat = warHeat();
  if (war.told.air) {
    war.gripenT -= dt;
    war.tucanoT -= dt;
    if (war.gripenT <= 0) {
      /* com a inteligência, eles miram o lado que você prefere */
      const lane = war.know.lanes,
        left = lane[0] + lane[1],
        right = lane[3] + lane[4],
        way = travel(),
        liked = Math.abs(left - right) < 5 ? 0 : (right > left ? 1 : -1) * way,
        side = liked && Math.random() < 0.6 ? liked : Math.random() < 0.5 ? -1 : 1;
      gripenStrike(side);
      if (heat > 2) war.queue.push({ t: 3.4, fn: () => gripenStrike(-side) }); // depois das 10:00 os dois lados, um de cada vez
      war.gripenT = Math.max(7, 13 - heat);
      war.tucanoT = Math.max(war.tucanoT, heat > 2 ? 6 : 3.4);
    } else if (war.tucanoT <= 0 && war.gripenT > 2.2) {
      tucanoRun();
      if (!war.told.tucano) radio('tucano');
      war.told.tucano = true;
      war.tucanoT = Math.max(6, 12 - heat);
    }
  }
  if (war.told.astros) {
    war.astrosT -= dt;
    war.truckT -= dt;
    if (war.truckT <= 0 && !units.some((u) => u.astros)) {
      parkAstros();
      war.truckT = 26;
    }
    if (war.astrosT <= 0) {
      const n = Math.min(4, 1 + Math.floor(heat / 1.5));
      for (let i = 0; i < n; i++) war.queue.push({ t: i * 0.65, fn: launchGuided });
      war.astrosT = Math.max(5, 9.5 - heat * 0.6) + n * 0.4;
    }
  }
  for (const q of war.queue) if ((q.t -= dt) <= 0) q.fn();
  war.queue = war.queue.filter((q) => q.t > 0);
}
/* viatura de pulso: carrega, avisa com um anel e apaga o motor de quem está perto */
function jamPulse(c, dt, d) {
  c.jamT = (c.jamT ?? 2) - dt;
  if (c.jamA > 0) {
    c.jamA -= dt;
    if (c.jamA > 0) return;
    c.jamT = rnd(4, 6);
    part(4, c.x, c.y, 0, 0, 0.35, 150, '#b79bff');
    beep(180, 0.3, 0, 0.06, 'sawtooth');
    if (d < 210 && P.shield <= 0 && !P.air) {
      P.jam = 1.8;
      say('PULSO! Motor falhando');
    }
  } else if (c.jamT <= 0 && d < 230) {
    c.jamA = 0.9;
    beep(700, 0.5, 0, 0.03, 'sine');
  }
}

/* ---------- som e desenho ---------- */
let jetNoise;
function jetSound() {
  if (!AC || muted) return;
  jetNoise ||= recipe(3.4, (t, n, low) => {
    const near = Math.exp(-((t - 1.7) ** 2) * 2.2);
    return (low * 5 + n * 0.55 * near + Math.sin(TAU * (900 * t - 90 * t * t)) * 0.12) * near;
  });
  playAt(jetNoise, P.x, P.y, 0.34);
}
function drawWar(k, now) {
  if (!war || state === 'menu') return;
  for (const c of cops)
    if (c.jamA > 0) {
      const q = 1 - c.jamA / 0.9;
      decal(CELL.ring, c.x, c.y, 60 + 210 * q, '#b79bff', 0.9, true);
      addLight(c.x, 50, c.y, 180, '#8a5cff', 1.5 * q);
    }
  for (const h of war.ns) {
    const x = lerp(h.px, h.x, k),
      z = lerp(h.py, h.y, k),
      a = h.pa + wrap(h.a - h.pa) * k,
      y = 158 + (h.i % 2) * 34 + Math.sin(now / 430 + h.i) * 5;
    put(stalkerMesh, x, y, z, a, { pitch: -0.13, flash: h.burst > 0 && ((now / 50) | 0) % 2 ? 0.2 : 0 });
    put(rotorMesh, x, y + 27, z, now / 24 + h.i, { s: 1.15 });
    put(rotorMesh, x - Math.cos(a) * 80, y + 24, z - Math.sin(a) * 80, a, { s: 0.22, pitch: now / 26, roll: Math.PI / 2 });
    decal(CELL.soft, x, z, 74, '#000000', 0.42, false);
    if (foot && h.i % 2 === 0) {
      decal(CELL.soft, P.x + Math.cos(now / 700 + h.i) * 26, P.y + Math.sin(now / 800 + h.i) * 26, 80, '#d9ffe0', 0.16, true);
      addLight(P.x, 90, P.y, 240, '#d9ffe0', 0.25);
    }
    if (h.aim > 0) aimLine(h, x, z, y - 8, now);
  }
  /* soldados descendo pela corda */
  for (const o of officers) if (o.drop > 0) ribbon(o.x, o.y, o.x + 0.5, o.y + 0.5, 1.2, '#0b0d11', 1, false, groundAt(o.x, o.y), 160);
  for (const z of war.zones) {
    if (z.bomb) {
      /* só a sombra e a própria bomba, que desce com o embalo do avião */
      const q = clamp(1 - z.t / 1.3, 0, 1);
      if (!q) continue;
      const far = (1 - q) * 330;
      decal(CELL.soft, z.x, z.y, 22 + 34 * q, '#000000', 0.25 + 0.5 * q, false);
      put(missileMesh, z.x - Math.cos(z.a) * far, 8 + 250 * (1 - q * q), z.y - Math.sin(z.a) * far, z.a, { pitch: -0.25 - 1.05 * q, s: 1.7 });
      continue;
    }
    const q = clamp(1 - z.t / z.all, 0, 1),
      blink = 0.55 + 0.45 * Math.sin(now / (z.small ? 40 : 70));
    decal(CELL.ring, z.x, z.y, z.r * 1.25, '#ff2d20', 0.95 * blink, true);
    decal(CELL.soft, z.x, z.y, z.r * (0.5 + q), '#ff2d20', 0.35 + 0.4 * q, true);
    if (z.missile && z.t < 0.6) {
      const h = (z.t / 0.6) * 420;
      put(missileMesh, z.x, h, z.y, Math.PI / 2, { pitch: -1.35, s: 1.5 });
      billboard(CELL.soft, z.x, h + 26, z.y, 26, '#ffb84a', 0.9, true);
    }
  }
  for (const j of war.jets) {
    const a = Math.atan2(j.vy, j.vx);
    decal(CELL.soft, j.x, j.y, 62, '#000000', 0.4, false);
    if (j.kind === 'f35') {
      drawF35(j, now);
      continue;
    }
    if (j.kind === 'gripen') {
      put(gripenMesh, j.x, j.h, j.y, a, { s: 1.25 });
      for (let i = 1; i < 5; i++) billboard(CELL.soft, j.x - Math.cos(a) * (62 + i * 16), j.h, j.y - Math.sin(a) * (62 + i * 16), 15 - i * 2, i < 3 ? '#ffe0a0' : '#ff8a3a', 0.9 - i * 0.16, true);
    } else {
      put(tucanoMesh, j.x, j.h, j.y, a, { s: 1.15 });
      put(bladeMesh, j.x + Math.cos(a) * 54, j.h, j.y + Math.sin(a) * 54, a, { s: 1.1, roll: now / 20 });
    }
  }
  for (const m of war.missiles) {
    const x = lerp(m.px, m.x, k),
      z = lerp(m.py, m.y, k);
    put(missileMesh, x, m.h, z, m.a, { s: 1.5 });
    billboard(CELL.soft, x - Math.cos(m.a) * 26, m.h, z - Math.sin(m.a) * 26, 24, '#ffb84a', 1, true);
    addLight(x, m.h + 20, z, 170, '#ffa040', 1.6);
    decal(CELL.ring, x, z, 22, '#ff2d20', 0.8, true);
    if (m.lock) decal(CELL.ring, P.x, P.y, 40 + Math.sin(now / 50) * 5, '#ff2d20', 0.9, true);
  }
}
function drawWarNote(now) {
  if (!war || state !== 'play') return;
  const lock = war.missiles.some((m) => m.lock && Math.hypot(m.x - P.x, m.y - P.y) < 900),
    note = war.note || (lock ? { text: 'MÍSSIL! Desvie na última hora', side: 0 } : null);
  if (!note) return;
  g.save();
  g.font = '700 17px system-ui, sans-serif';
  g.textAlign = 'center';
  const w = Math.min(W - 24, g.measureText(note.text).width + (note.side ? 74 : 34)),
    x = W / 2,
    y = Math.min(262, H * 0.36);
  g.fillStyle = ((now / 220) | 0) % 2 ? '#c4180ef2' : '#e8281cf2';
  g.fillRect(x - w / 2, y - 19, w, 36);
  g.fillStyle = '#ffffff';
  g.fillText(note.text, x - note.side * 12, y + 5);
  if (note.side) {
    const ax = x + note.side * (w / 2 - 14);
    g.beginPath();
    g.moveTo(ax, y - 1);
    g.lineTo(ax - note.side * 15, y - 11);
    g.lineTo(ax - note.side * 15, y + 9);
    g.fill();
  }
  g.restore();
}
