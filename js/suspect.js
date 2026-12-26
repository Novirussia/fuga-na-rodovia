/* ---------- modo polícia: perseguição a pé ----------
   Carro do fugitivo parado, ele desce e corre. Chegue perto: a viatura freia sozinha, você desce,
   derruba com o taser ou alcança na corrida e algema. Depois volta para a viatura.
   Se ele pegar o galão e chegar ao carro, a fuga de carro recomeça */
const CHASE = { reach: 330, run: 128, sprint: 196, taser: 135, recharge: 3.2, tackle: 17, lost: 900, time: 40 };
const SUSPECTS = [
  { chapeu: 'gorro', roupa: 'moletom', corRoupa: '#7a3cff' },
  { chapeu: 'bone', corChapeu: '#c4261c', roupa: 'jaqueta', corRoupa: '#20232c', barba: 'rala', oculos: 'escuros' },
  { chapeu: 'nada', cabelo: 'moicano', corCabelo: '#39c26a', roupa: 'camiseta', corRoupa: '#20232c', calca: 'cargo', corCalca: '#4b5a36', barba: 'nada', pele: '#f2c9a5' },
  { corpo: 'b', chapeu: 'nada', cabelo: 'longo', corCabelo: '#a8431c', barba: 'nada', roupa: 'jaqueta', corRoupa: '#c4261c', corCalca: '#15181f', oculos: 'lenco', corChapeu: '#20232c' },
  { chapeu: 'cowboy', corChapeu: '#7a4a2a', barba: 'bigode', roupa: 'florida', corRoupa: '#1f8a4c', calca: 'bermuda', corCalca: '#8a7348' },
  { chapeu: 'nada', cabelo: 'dreads', pele: '#7a4a2e', barba: 'barba', roupa: 'listrada', corRoupa: '#1f5fe0' },
];
/* arma do policial: munição não acaba, só para para trocar o pente. Vale quando o suspeito mostra a arma */
const SERVICE = { damage: 12, rate: 0.2, mag: 15, reload: 1, spread: 0.05, reach: 340, life: 60 };
const mayShoot = () => Boolean(onFootCop() && suspect && suspect.shown && !suspect.held);
let suspect = null; // pessoa em fuga; suspect.ride é o carro que ficou
const onFootCop = () => Boolean(foot && foot.cop);
const taserMesh = new Mesh((m) => {
  handle(m, BLACK, 0.2, 2);
  m.box(1.2, 0.45, 0, 3.4, 1.2, 1, '#f0c04a', SATIN, 0.95, 0.8);
  m.box(3, 0.45, 0, 0.5, 1, 1.05, BLACK, SATIN);
  for (const s of [-1, 1]) m.ball(3.3, 0.5, s * 0.28, 0.16, '#7fdcff', LIT, 6);
});
/* o primeiro sempre corre; depois, pouco mais da metade */
const bails = (c) => !c.refueled && !suspect && !foot && (kills === 0 || Math.random() < 0.55);
function bailOut(c) {
  const s = c.x < roadX(c.y) ? -1 : 1;
  Object.assign(c, { caught: 90, whirl: 0, aim: 0, burst: 0, turbo: 0 });
  const id = (kills + ((Math.random() * 3) | 0)) % SUSPECTS.length;
  suspect = car(c.x - Math.sin(c.a) * 26 * s, c.y + Math.cos(c.a) * 26 * s, s > 0 ? 0 : Math.PI, {
    ...{ ride: c, look: SUSPECTS[id], l: 11, w: 11, side: s, t: 0, wind: 1, weave: rnd(0, 6), step: 0 },
    ...{ gun: c.fired || (kills >= 2 && Math.random() < 0.55), life: SERVICE.life, cool: rnd(1.5, 3), aim: 0, burst: 0, stun: 0, cuff: 0 },
  });
  /* o galão cai longe do carro, para o lado que ele corre */
  c.vx *= 0.2; // para logo, senão o carro rola até o galão
  c.vy *= 0.2;
  const gy = c.y - rnd(400, 560);
  suspect.gas = { x: roadX(gy) + s * rnd(0.35, 0.8) * ROAD, y: gy, held: false };
  clock_ = Math.min(99, clock_ + 12);
  say('ELE FUGIU A PÉ! Não deixe pegar a gasolina');
  radio('ape');
  sparks(c.x, c.y, 14);
}
/* perto do suspeito a viatura freia para você descer */
const pullOver = () => suspect && !suspect.held && !foot && suspect.t > 1.1 && Math.hypot(suspect.x - P.x, suspect.y - P.y) < CHASE.reach;
function stepOut() {
  leaveCar(false);
  Object.assign(foot, { cop: true, volt: 2 });
  P.a = Math.atan2(suspect.y - P.y, suspect.x - P.x);
  say('CORRA! Use o TASER ou alcance ele');
}
function stepIn() {
  if (!onFootCop()) return;
  const me = foot.car;
  P = me;
  Object.assign(P, { plain: false, px: P.x, py: P.y, pa: P.a, lastSp: 0 });
  foot = null;
  input.fire = false;
}
function fireTaser() {
  const s = suspect,
    d = s ? Math.hypot(s.x - P.x, s.y - P.y) : 1e9;
  if (foot.volt > 0 || !s || s.held) return;
  if (d > CHASE.taser) return deny('Longe demais para o taser');
  foot.volt = CHASE.recharge;
  P.a = Math.atan2(s.y - P.y, s.x - P.x);
  foot.arc = 0.28;
  const hit = Math.random() < 0.94 - 0.4 * (d / CHASE.taser);
  foot.arcAt = hit ? null : { x: s.x + rnd(-32, 32), y: s.y + rnd(-32, 32) };
  beep(1900, 0.05, 0, 0.05, 'sawtooth');
  beep(1300, 0.14, 0.05, 0.05, 'sawtooth');
  if (!hit) return say('ERROU!');
  s.stun = 2.4;
  s.aim = s.burst = 0;
  sparks(s.x, s.y, 14);
  say('NA MOSCA! Vá algemar');
}
function fireService(dt, alive) {
  P.fireT = (P.fireT || 0) - dt;
  P.kick = (P.kick || 0) * Math.exp(-16 * dt);
  P.bloom = Math.max(0, (P.bloom || 0) - dt * 1.7);
  P.muzzle = Math.max(0, (P.muzzle || 0) - dt);
  foot.mag ??= SERVICE.mag;
  if (P.reloadT > 0 && (P.reloadT -= dt) <= 0) foot.mag = SERVICE.mag;
  const s = suspect,
    d = s ? Math.hypot(s.x - P.x, s.y - P.y) : 1e9,
    on = alive && mayShoot() && !(s.stun > 0) && d < SERVICE.reach && (input.fire || keys.x);
  P.aimAt = on ? s : null;
  if (!on || P.fireT > 0 || P.reloadT > 0) return;
  const line = Math.atan2(s.y + s.vy * (d / AIM.speed) - P.y, s.x + s.vx * (d / AIM.speed) - P.x);
  if (Math.abs(wrap(line - P.a)) > 0.7) return;
  const loose = SERVICE.spread * (0.5 + P.bloom * 1.5 + (Math.hypot(P.vx, P.vy) > 60 ? 0.6 : 0)),
    a = line + rnd(-loose, loose),
    ca = Math.cos(a),
    sa = Math.sin(a),
    x = P.x + ca * 13,
    y = P.y + sa * 13;
  P.fireT = SERVICE.rate;
  P.bloom = Math.min(1, P.bloom + 0.25);
  P.kick = 0.8;
  P.muzzle = 0.05;
  rounds.push({ x, y, vx: ca * AIM.speed, vy: sa * AIM.speed, life: 0.36, man: true, damage: SERVICE.damage });
  part(3, x + ca * 3, y + sa * 3, ca * 60, sa * 60, 0.05, 8);
  part(1, P.x + ca * 6, P.y + sa * 6, -sa * rnd(60, 110), ca * rnd(60, 110), 0.4, 1.3, '#f0c04a');
  gunshot(P);
  if (--foot.mag <= 0) {
    P.reloadT = SERVICE.reload;
    click(420);
    click(620, 0.9);
  }
}
/* ferido, ele larga a arma e fica no chão até ser algemado */
function hitSuspect(shot) {
  const s = suspect;
  if (s.held || s.stun > 0) return;
  s.life -= shot.damage;
  s.flash = 0.12;
  s.burst = 0;
  P.hitT = 0.14;
  sparks(s.x, s.y, 4);
  if (s.life > 0) return;
  Object.assign(s, { stun: 20, gun: false, shown: false, aim: 0, burst: 0 });
  P.aimAt = null;
  input.fire = false;
  say('SUSPEITO NO CHÃO! Vá algemar');
}
function runAway(s, dt) {
  const d = Math.hypot(P.x - s.x, P.y - s.y),
    chased = d < 210,
    level = Math.min(kills, 14);
  s.wind = clamp(s.wind + dt * (chased && !s.tired ? -0.2 : 0.16), 0, 1);
  if (s.wind <= 0) s.tired = true;
  if (s.wind > 0.55) s.tired = false;
  s.weave += dt * 1.7;
  /* foge de você e para o mato, em zigue-zague; carros e árvores ele contorna */
  const off = Math.abs(s.x - roadX(s.y)) > ROAD * 1.5 ? 0 : 0.8;
  let hx = (s.x - P.x) / (d || 1) + s.side * off,
    hy = (s.y - P.y) / (d || 1) - 0.35;
  /* atrás do galão, e depois de volta ao carro; só desvia quando você está em cima */
  const goal = s.gas ? (s.gas.held ? s.ride : s.gas) : null;
  if (goal) {
    const gx = goal.x - s.x,
      gy = goal.y - s.y,
      g_ = Math.hypot(gx, gy) || 1,
      fear = clamp((150 - d) / 90, 0, 1) * 1.3;
    hx = gx / g_ + ((s.x - P.x) / (d || 1)) * fear;
    hy = gy / g_ + ((s.y - P.y) / (d || 1)) * fear;
  }
  const n = Math.hypot(hx, hy) || 1,
    a = Math.atan2(hy / n, hx / n) + Math.sin(s.weave) * (goal ? 0.25 : 0.5),
    v = (chased && !s.tired ? CHASE.sprint : s.tired ? CHASE.run * 0.86 : CHASE.run) + level * 2.2 + (s.t < 3 ? 60 : 0) - (s.gas && s.gas.held ? 14 : 0);
  runTo(s, s.x + Math.cos(a) * 200, s.y + Math.sin(a) * 200, v, dt);
}
/* galão: ele pega, você pode tirar do caminho, e ele larga quando cai. Devolve true se ele voltou ao carro */
function gasRun(s) {
  const q = s.gas;
  if (!q) return false;
  if (q.held) {
    q.x = s.x;
    q.y = s.y;
    if (s.stun > 0) q.held = false;
    return !(s.stun > 0) && Math.hypot(s.ride.x - s.x, s.ride.y - s.y) < 40;
  }
  if (foot && Math.hypot(q.x - P.x, q.y - P.y) < 24) {
    s.gas = null;
    say('VOCÊ TIROU O GALÃO DELE!');
    beep(660, 0.08);
    beep(990, 0.12, 0.08);
  } else if (s.stun <= 0 && Math.hypot(q.x - s.x, q.y - s.y) < 18) {
    q.held = true;
    say('ELE PEGOU A GASOLINA! Não deixe voltar ao carro');
  }
  return false;
}
function driveOff(s) {
  const c = s.ride;
  delete c.caught;
  Object.assign(c, { refueled: true, hp: c.max * 0.5, stun: 0, turbo: 1.2, turboT: rnd(5, 8), oilT: rnd(3, 6), cool: 2, laneT: 0, a: Math.atan2(-240, roadX(c.y - 240) - c.x) });
  suspect = null;
  clock_ = Math.min(99, clock_ + 10);
  stepIn();
  say('ELE VOLTOU PARA O CARRO! Atrás dele');
  radio('voltou');
}
function updateSuspect(dt, alive) {
  if (foot && foot.cop) {
    foot.volt -= dt;
    foot.arc = (foot.arc || 0) - dt;
    fireService(dt, alive);
    if (alive && !mayShoot() && (input.fire || keys.x)) fireTaser();
  }
  const s = suspect;
  if (!s) return;
  s.px = s.x;
  s.py = s.y;
  s.pa = s.a;
  s.goal = null;
  if (s.held) return cuffing(s, dt, alive);
  if (!alive) return void (s.vx = s.vy = 0);
  s.t += dt;
  s.stun -= dt;
  s.flash -= dt;
  const d = Math.hypot(P.x - s.x, P.y - s.y);
  if (!foot && pullOver() && !P.air && Math.hypot(P.vx, P.vy) < 95) return stepOut();
  if (s.stun > 0) {
    s.goal = POSES.prone;
    s.vx = s.vy = 0;
    if (Math.random() < 0.25) part(1, s.x + rnd(-8, 8), s.y + rnd(-8, 8), rnd(-40, 40), rnd(-40, 40), 0.2, 2, '#7fdcff');
  } else if (s.aim > 0 || s.burst > 0) {
    /* armado: para, mira e atira. É a hora do taser */
    face(s, P.x, P.y, dt);
    s.vx = s.vy = 0;
    s.goal = POSES.aim;
    if (s.aim > 0) {
      s.aim -= dt;
      if (s.aim <= 0) {
        s.burst = 2;
        s.shotT = 0;
      }
    } else if ((s.shotT -= dt) <= 0) {
      s.shotT = 0.28;
      s.burst--;
      const a = Math.atan2(P.y - s.y, P.x - s.x) + rnd(-0.12, 0.12),
        x = s.x + Math.cos(a) * 13,
        y = s.y + Math.sin(a) * 13;
      shots.push({ x, y, vx: Math.cos(a) * 640, vy: Math.sin(a) * 640, life: 0.7 });
      part(3, x, y, 0, 0, 0.06, 6);
      gunshot(s);
      openedFire(s);
    }
  } else {
    runAway(s, dt);
    solidProps(s);
    s.cool -= dt;
    if (s.gun && foot && s.cool <= 0 && d > 60 && d < 300) {
      s.aim = 0.8;
      s.cool = rnd(4, 6);
      if (!s.shown) {
        say('ELE ESTÁ ARMADO! Pode atirar');
        radio('atirar');
      }
      s.shown = true;
    }
  }
  if (gasRun(s)) return driveOff(s);
  /* a viatura empurra, não atropela */
  if (!foot && d < 30) {
    s.x += ((s.x - P.x) / (d || 1)) * (30 - d);
    s.y += ((s.y - P.y) / (d || 1)) * (30 - d);
  }
  if (foot && d < CHASE.tackle + (s.stun > 0 ? 6 : 0)) {
    s.held = 0.001;
    s.goal = POSES.prone;
    s.vx = s.vy = 0;
    shots = [];
    shake = 5;
    thud();
    for (let i = 0; i < 6; i++) smoke(s.x + rnd(-9, 9), s.y + rnd(-9, 9), BIOMES[biome].snow ? '#f2f7fb' : '#c9bda8', 6);
    say('PEGOU!');
    radio('preso');
  } else if (s.t > CHASE.time || d > CHASE.lost + (foot ? 0 : 900)) {
    say('ELE SUMIU!');
    radio('sumiu');
    s.ride.caught = 1;
    suspect = null;
    nextRunner = 1.2;
    stepIn();
  }
}
/* ajoelha ao lado, algema e volta para a viatura */
function cuffing(s, dt, alive) {
  s.held += dt;
  s.goal = s.held > 1 ? POSES.proneCuffed : POSES.prone;
  if (!foot) return;
  const k = 1 - Math.exp(-10 * dt);
  P.x += (s.x - Math.sin(s.a) * 8.5 - P.x) * k;
  P.y += (s.y + Math.cos(s.a) * 8.5 - P.y) * k;
  P.a += wrap(s.a - Math.PI / 2 - P.a) * k;
  P.vx = P.vy = 0;
  if (s.held > 1 && s.held - dt <= 1) {
    beep(2400, 0.04, 0, 0.04);
    beep(2900, 0.05, 0.09, 0.04);
  }
  if (s.held < 2 || !alive) return;
  const c = s.ride;
  suspect = null;
  stepIn();
  capture(c);
}
function drawSuspect(show, now) {
  const s = suspect;
  if (s) {
    const cuffed = s.held > 1,
      [x, y] = show(s, heroPerson({ ...HERO_BASE, chapeu: 'nada', ...s.look }), cuffed ? { held: cuffMesh, heldAt: 0 } : s.goal === POSES.aim ? { held: ARMS.pistola, heldAt: 0.2 } : s.gas && s.gas.held ? { held: itemMesh('G'), heldScale: 0.36 } : {});
    if (s.gas && !s.gas.held) {
      const { x: gx, y: gy } = s.gas;
      put(itemMesh('G'), gx, groundAt(gx, gy) + 9 + Math.sin(now / 260) * 2, gy, now / 700, { s: 0.8 });
      decal(CELL.ring, gx, gy, 24, itemColor('G'), 0.8, true);
    }
    if (!s.held) decal(CELL.ring, x, y, 16 + Math.sin(now / 160) * 2, s.stun > 0 ? '#7fdcff' : '#ff4438', 0.9, true);
    if (s.aim > 0) aimLine(s, x, y, groundAt(x, y) + 20, now);
  }
  if (!onFootCop()) return;
  const gun = mayShoot() || P.reloadT > 0,
    busy = s && !s.held && (gun || foot.arc > 0 || (s.stun <= 0 && foot.volt <= 0 && Math.hypot(s.x - P.x, s.y - P.y) < CHASE.taser));
  P.goal = s && s.held ? POSES.cuffLow : busy ? { ...runPose(P.step || 0, Math.hypot(P.vx, P.vy)), ...HOLD[1].arms } : null;
  const [x, y] = show(P, CAST.officers[0], s && s.held ? {} : { held: gun ? ARMS.pistola : taserMesh, ...(busy ? { heldAt: 0.2, heldAngle: (P.kick || 0) * 0.22, heldBack: P.kick || 0 } : { heldAngle: -1.05 }) });
  if (!(s && s.held)) decal(CELL.ring, x, y, 15, '#4fb0ff', 0.75, true);
  if (P.muzzle > 0) addLight(x + Math.cos(P.a) * 18, groundAt(x, y) + 20, y + Math.sin(P.a) * 18, 130, '#ffcf70', 2.2);
  if (foot.arc > 0 && (foot.arcAt || s)) {
    /* dois fios elétricos, tremendo */
    const t = foot.arcAt || s,
      h = groundAt(x, y) + 17;
    for (const w of [-1, 1]) {
      let ax = x + Math.cos(P.a) * 12,
        ay = y + Math.sin(P.a) * 12;
      for (let i = 1; i <= 7; i++) {
        const j = i < 7 ? 5 : 0,
          bx = lerp(x, t.x, i / 7) + rnd(-j, j) + w,
          by = lerp(y, t.y, i / 7) + rnd(-j, j);
        ribbon(ax, ay, bx, by, 1.7, '#8fe3ff', 1, true, h, h - (i === 7 ? 6 : 0));
        ax = bx;
        ay = by;
      }
    }
    addLight(t.x, groundAt(t.x, t.y) + 12, t.y, 90, '#7fdcff', 1.8);
  }
}
