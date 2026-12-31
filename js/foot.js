/* ---------- fuga a pé ----------
   Sem gasolina, o motorista desce e corre; os policiais descem atrás dele.
   Com um galão na mão dá para voltar ao carro e continuar a fuga */
const FOOT = { run: 152, sprint: 222, fireAt: 10, crew: 8 };
let foot = null, // { t, can, breath, car }
  arrest = null, // { kind, t, cuff, lead }
  officers = [],
  lostCash = 0;
function resetFoot() {
  foot = arrest = null;
  officers = [];
  rounds = [];
  peels = [];
  lostCash = 0;
}
/* P passa a ser a pessoa; o carro fica guardado e parado na pista */
function leaveCar(hunt = true, broken = false) {
  const left = P,
    sx = Math.sin(left.a) * (hunt ? 27 : 38),
    sy = -Math.cos(left.a) * (hunt ? 27 : 38);
  Object.assign(left, { vx: 0, vy: 0, plain: true, flash: 0, nitro: 0, z: 0, pz: 0 });
  P = car(left.x + sx, left.y + sy, left.a, {
    ...{ model: null, look: left.look, l: 11, w: 11, mass: 0.3, hp: 100, max: 100 },
    ...{ nitro: 0, shield: Math.max(0, left.shield), oil: 0, oilT: 0, flat: 0, fuel: 0, warned: true, step: 0, stepAt: 0 },
  });
  const w = WEAPONS[bodyLevel('arma')];
  foot = { t: 0, can: false, breath: 1, car: left, ammo: w ? w.ammo : 0, wreck: broken };
  skids.length = 0;
  if (!hunt) return;
  ranDry = !broken;
  bust = 0;
  /* um galão por perto dá a chance de voltar */
  boxes = boxes.filter((o) => o.k !== 'G' || Math.hypot(o.x - P.x, o.y - P.y) > 900);
  const s = Math.random() < 0.5 ? -1 : 1,
    y = P.y - rnd(480, 640);
  if (inTown(P)) townBox(broken ? '+' : 'G', 260, 620);
  else boxes.push({ x: roadX(y) + s * rnd(0.1, 0.42) * ROAD, y, k: broken ? '+' : 'G' });
  dragon.pilot = 0;
  if (boxer()) shots = [];
  if (broken) {
    say('CARRO NEUTRALIZADO! Corra e ache um KIT DE REPARO');
    return radio(nsHere() ? 'neutralizado' : 'ape');
  }
  say(electric() ? 'SEM BATERIA! Corra e ache o raio' : boxer() ? 'SEM GASOLINA! Eles vêm na mão: resolva no soco' : 'SEM GASOLINA! Corra e ache um galão');
  radio('ape');
}
function backToCar() {
  const me = foot.car,
    fixed = foot.wreck,
    shield = P.shield,
    fuel = foot.free ? Math.min(100, foot.fuel + (foot.can ? 45 : 0)) : 45;
  me.man = P.hp;
  P = me;
  Object.assign(P, { fuel, plain: false, warned: false, shield, px: P.x, py: P.y, pa: P.a, flat: 0, lastSp: 0 });
  if (fixed) Object.assign(P, { hp: P.max * 0.5, shield: Math.max(shield, 3) });
  foot = null;
  for (const c of cops) c.halt = c.crew = false;
  for (const o of officers) o.leave = true;
  say('DE VOLTA AO VOLANTE!');
  radio('voltou');
  beep(520, 0.1);
  beep(780, 0.16, 0.1);
}
function walkPlayer(dt, alive) {
  let x = input.x + (keys.r ? 1 : 0) - (keys.l ? 1 : 0),
    y = input.y + (keys.dn ? 1 : 0) - (keys.up ? 1 : 0),
    want = Math.min(1, Math.hypot(x, y));
  if (mode === 'setas' && !want) {
    /* com as setas ele corre sozinho e você só vira */
    P.a += input.side * 3.6 * dt;
    want = 1;
    x = Math.cos(P.a);
    y = Math.sin(P.a);
  }
  if (!alive || want < 0.15) want = 0;
  const wind = foot.breath > (foot.tired ? 0.3 : 0.02),
    sprint = want && wind && (input.drift || keys.d);
  foot.tired = !wind;
  foot.breath = clamp(foot.breath + dt * (sprint ? -0.3 / (1 + 0.35 * bodyLevel('folego')) : (want ? 0.13 : 0.3) * (1 + 0.2 * bodyLevel('folego'))), 0, 1);
  const a = Math.atan2(y, x),
    v = want * (sprint ? FOOT.sprint : FOOT.run) * (foot.can ? 0.92 : 1) * (P.aimAt ? 0.8 : 1) * (1 + 0.065 * bodyLevel('velocidade')),
    k = 1 - Math.exp(-(arrest ? 7 : 11) * dt);
  P.vx += (Math.cos(a) * v - P.vx) * k;
  P.vy += (Math.sin(a) * v - P.vy) * k;
  if (want) P.a += wrap(a - P.a) * (1 - Math.exp(-13 * dt));
  P.x += P.vx * dt;
  P.y += P.vy * dt;
  P.steer = 0;
  const sp = Math.hypot(P.vx, P.vy);
  walkCycle(P, sp, dt);
  if (alive) {
    foot.t += dt;
    if (!foot.cop) {
      if (boxer()) updateBoxing(dt, alive);
      else {
        updateWeapon(dt, alive);
        updateSword(dt, alive);
      }
    }
    if (P.aimAt) face(P, P.aimAt.x, P.aimAt.y, dt * 2);
    dist += sp * dt;
    solidCars(P);
    if (foot.can && !foot.free && Math.hypot(P.x - foot.car.x, P.y - foot.car.y) < 44) backToCar();
  }
  return { dry: false, sp, drift: false };
}
/* passada, pegadas na neve e poeira */
function walkCycle(o, sp, dt) {
  o.step = (o.step || 0) + sp * dt * 0.105;
  if (sp > 40 && o.step - (o.stepAt || 0) > Math.PI) {
    o.stepAt = o.step;
    o.foot = -(o.foot || 1);
    const ca = Math.cos(o.a),
      sa = Math.sin(o.a);
    skids.push({ x: o.x - sa * 2 * o.foot, y: o.y + ca * 2 * o.foot, dx: ca * 4, dy: sa * 4, life: 5, w: 1.1 });
    if (sp > 190) smoke(o.x, o.y, BIOMES[biome].snow ? '#f2f7fb' : '#c9bda8', 4);
  }
}
/* gente não atravessa carro */
function solidCars(o) {
  for (const c of [...cops, ...units, ...(foot ? [foot.car, ...runners, ...allies] : []), ...guards]) {
    const ca = Math.cos(c.a),
      sa = Math.sin(c.a),
      dx = o.x - c.x,
      dy = o.y - c.y,
      along = clamp(dx * ca + dy * sa, -c.l * 0.32, c.l * 0.32),
      nx = dx - ca * along,
      ny = dy - sa * along,
      d = Math.hypot(nx, ny) || 1,
      r = c.w / 2 + 5;
    if (d < r) {
      o.x += (nx / d) * (r - d);
      o.y += (ny / d) * (r - d);
    }
  }
}
function solidProps(o) {
  townPush(o);
  trechoPush(o);
  const i = Math.floor(o.y / 150);
  for (let k = i - 1; k <= i + 1; k++)
    for (const q of cell(k)) {
      if (q.gone) continue;
      const dx = o.x - q.x,
        dy = o.y - q.y,
        d = Math.hypot(dx, dy) || 1,
        r = q.r + 5;
      if (d < r) {
        o.x += (dx / d) * (r - d);
        o.y += (dy / d) * (r - d);
      }
    }
}

/* ---------- policiais ---------- */
function addOfficer(x, y, a) {
  const tac = T > 90 && Math.random() < 0.4;
  officers.push(
    car(x, y, a, {
      who: inGloria() ? CAATINGA.who : tac ? CAST.tactical : CAST.officers[(Math.random() * 3) | 0],
      tac,
      l: 10,
      w: 10,
      off: rnd(-1, 1),
      shooter: officers.length % 2 === 0,
      cool: rnd(0.4, 2),
      aim: 0,
      burst: 0,
      grab: 0,
      step: rnd(0, 6),
      wait: 1, // tempo de abrir a porta e descer
    }),
  );
  return officers[officers.length - 1];
}
function unload(c) {
  c.crew = true;
  const n = c.t.model === POLICE.moto ? 1 : 2;
  for (let i = 0; i < n && officers.length < FOOT.crew; i++) {
    const s = i ? 1 : -1,
      ca = Math.cos(c.a),
      sa = Math.sin(c.a);
    addOfficer(c.x + ca * 4 - sa * s * (c.w / 2 + 8), c.y + sa * 4 + ca * s * (c.w / 2 + 8), c.a);
  }
}
/* viaturas chegam, freiam a uma distância e soltam os policiais */
function footCars(dt, alive) {
  spawnT -= dt;
  if (alive && spawnT <= 0 && !nsHere() && !(hunt.in && hunt.calm > 0) && cops.length < Math.min(hunt.in ? 3 : 5, 2 + foot.t / 14)) {
    spawnCop(inGloria() ? CAATINGA_CAR : TYPES.filter((t) => T >= t.at && t.mass < 2)[0]);
    spawnT = 3;
  }
  for (const c of cops) {
    const d = Math.hypot(P.x - c.x, P.y - c.y),
      sp = Math.hypot(c.vx, c.vy);
    c.sees = copSees(c);
    c.stun -= dt;
    if (d > 780) c.halt = c.crew = false;
    if (d < 250 && (c.sees || !hunt.in)) c.halt = true;
    if (nsHere()) c.halt = false;
    if (c.halt) {
      const k = Math.exp(-3.4 * dt);
      c.vx *= k;
      c.vy *= k;
      drive(c, dt, 0, 0, 0, 0, 7);
      if (sp > 120) skids.push({ x: c.x, y: c.y, dx: -c.vx * dt, dy: -c.vy * dt, life: 2 });
      if (sp < 70 && !c.crew) unload(c);
    } else {
      const goal = hunt.in ? townGoal(c, d) : null,
        [tx, ty] = goal ? [goal.x, goal.y] : townPath(c, P.x + c.off, P.y),
        diff = wrap(Math.atan2(ty - c.y, tx - c.x) + (nsHere() ? Math.PI : 0) - c.a);
      drive(c, dt, clamp(diff * 3, -1, 1), c.t.acc * 1.2, Math.min(c.t.max, 150 + d * 0.7) * (Math.abs(diff) > 1.4 ? 0.5 : 1), c.t.turn, 6);
    }
    hitProps(c);
    collide(c, foot.car);
  }
  for (let i = 0; i < cops.length; i++) for (let j = i + 1; j < cops.length; j++) collide(cops[i], cops[j]);
}
/* corre até um ponto; devolve a distância que falta */
function runTo(o, x, y, v, dt) {
  const dx = x - o.x,
    dy = y - o.y,
    d = Math.hypot(dx, dy) || 1,
    k = 1 - Math.exp(-9 * dt),
    q = Math.min(v, d * 7);
  o.vx += ((dx / d) * q - o.vx) * k;
  o.vy += ((dy / d) * q - o.vy) * k;
  if (q > 25) o.a += wrap(Math.atan2(o.vy, o.vx) - o.a) * k;
  o.x += o.vx * dt;
  o.y += o.vy * dt;
  walkCycle(o, Math.hypot(o.vx, o.vy), dt);
  return d;
}
const face = (o, x, y, dt) => (o.a += wrap(Math.atan2(y - o.y, x - o.x) - o.a) * (1 - Math.exp(-10 * dt)));
function updateOfficers(dt, alive) {
  for (const o of officers) {
    o.goal = null;
    o.stun -= dt;
    if (o.down) {
      o.down -= dt;
      o.goal = POSES.prone;
      if (o.down <= 0) o.done = true;
      continue;
    }
    if (o.leave || !foot) {
      /* você foi embora de carro: eles voltam para a viatura */
      const c = cops.reduce((m, q) => (!m || Math.hypot(q.x - o.x, q.y - o.y) < Math.hypot(m.x - o.x, m.y - o.y) ? q : m), null);
      if (!c || runTo(o, c.x, c.y, 170, dt) < 34) o.done = true;
      continue;
    }
    if (arrest) continue;
    o.wait -= dt;
    if (o.wait > 0) {
      face(o, P.x, P.y, dt);
      continue;
    }
    const d = Math.hypot(P.x - o.x, P.y - o.y);
    if (d > 950) o.done = true;
    for (const q of oils) if (o.stun <= 0 && Math.hypot(q.x - o.x, q.y - o.y) < 22) o.stun = 1.6;
    if (o.stun > 0) {
      o.goal = POSES.prone;
      o.vx = o.vy = 0;
      continue;
    }
    if (boxer()) {
      o.aim = o.burst = 0;
      fightOfficer(o, d, dt, alive);
      continue;
    }
    if (o.burst > 0 || o.aim > 0) {
      face(o, P.x, P.y, dt);
      o.vx = o.vy = 0;
      o.goal = o.tac ? POSES.long : POSES.aim;
      if (o.aim > 0) {
        o.aim -= dt;
        if (o.aim <= 0) {
          o.burst = 3;
          o.shotT = 0;
        }
      } else {
        o.shotT -= dt;
        if (o.shotT <= 0) {
          o.shotT = 0.2;
          o.burst--;
          const a = Math.atan2(P.y - o.y, P.x - o.x) + rnd(-0.1, 0.1),
            x = o.x + Math.cos(a) * 13,
            y = o.y + Math.sin(a) * 13;
          shots.push({ x, y, vx: Math.cos(a) * 640, vy: Math.sin(a) * 640, life: 0.7 });
          part(3, x, y, 0, 0, 0.06, 6);
          gunshot(o);
          if (!o.burst) o.cool = rnd(2.2, 4);
        }
      }
      continue;
    }
    o.cool -= dt;
    if (alive && foot.t > FOOT.fireAt && o.shooter && o.cool <= 0 && d > 70 && d < 330 && townClear(o.x, o.y, P.x, P.y)) {
      o.aim = 0.75;
      if (!foot.warned) {
        foot.warned = true;
        say('A POLÍCIA ESTÁ ATIRANDO!');
        radio('atirar');
      }
      continue;
    }
    /* cerca: cada um mira um lado diferente enquanto está longe */
    const v = Math.min(116 + foot.t * 1.5 + T * 0.05, 176) * (o.tac ? 0.95 : 1),
      wide = d > 90 ? o.off * Math.min(d * 0.45, 110) : 0,
      q = Math.atan2(P.y - o.y, P.x - o.x);
    runTo(o, ...townPath(o, P.x + P.vx * 0.25 - Math.sin(q) * wide, P.y + P.vy * 0.25 + Math.cos(q) * wide), v, dt);
    solidProps(o);
    if (d < 16 && P.shield <= 0 && alive) {
      o.grab += dt;
      if (o.grab > 0.3) startArrest('capturado', o);
    } else o.grab = 0;
  }
  for (let i = 0; i < officers.length; i++) {
    const a = officers[i];
    for (let j = i + 1; j < officers.length; j++) {
      const b = officers[j],
        dx = b.x - a.x,
        dy = b.y - a.y,
        d = Math.hypot(dx, dy) || 1;
      if (d < 13) {
        const q = (13 - d) / 2 / d;
        a.x -= dx * q;
        a.y -= dy * q;
        b.x += dx * q;
        b.y += dy * q;
      }
    }
    if (foot && !arrest) solidCars(a);
  }
  officers = officers.filter((o) => !o.done);
}

/* ---------- prisão ---------- */
const canSurrender = () =>
  state === 'play' &&
  !policeMode() &&
  !arrest &&
  (Boolean(foot) || P.giveUp || nsHere() || cops.some((c) => Math.hypot(c.x - P.x, c.y - P.y) < 620));
function surrender() {
  if (!canSurrender()) return;
  if (foot) return startArrest('rendido');
  /* no carro ele encosta antes; tocar de novo desiste */
  if (T - (P.giveUpAt ?? -9) < 0.8) return; // toque repetido na pressa não cancela
  P.giveUp = !P.giveUp;
  P.giveUpAt = T;
  say(P.giveUp ? 'Encostando para se render…' : 'Acelera!');
}
/* preso perde tudo o que ganhou na partida; quem se rende fica com a metade */
function startArrest(kind, lead) {
  if (P.giveUp) kind = 'rendido'; // já tinha pedido para se render: vale a rendição, mesmo que o cerquem antes de parar
  const keep = Math.floor(earned * (kind === 'rendido' ? 0.5 : kind === 'morto' ? WAR.keep : 0));
  lostCash = earned - keep;
  earned = keep;
  if (!foot) leaveCar(false);
  P.shield = 0;
  bust = 0;
  shots = [];
  arrest = { kind, t: 0, cuff: 0, lead, floor: kind === 'capturado' || kind === 'nocaute' || kind === 'ferido' || kind === 'morto' };
  for (const o of officers) o.aim = o.burst = o.stun = 0;
  if (kind === 'capturado') {
    shake = 6;
    thud();
    for (let i = 0; i < 8; i++) smoke(P.x + rnd(-10, 10), P.y + rnd(-10, 10), BIOMES[biome].snow ? '#f2f7fb' : '#c9bda8', 7);
  }
  for (const c of cops) if (Math.hypot(c.x - P.x, c.y - P.y) < 420) c.halt = true;
  say(kind === 'rendido' ? 'VOCÊ SE RENDEU' : kind === 'morto' ? 'VOCÊ FOI ABATIDO!' : kind === 'nocaute' ? 'VOCÊ FOI NOCAUTEADO!' : kind === 'ferido' ? 'VOCÊ FOI ATINGIDO!' : 'PEGARAM VOCÊ!');
  radio(kind === 'rendido' ? 'rendeu' : kind === 'morto' ? 'abatido' : 'preso');
}
function updateArrest(dt) {
  const A = arrest;
  A.t += dt;
  if (A.kind === 'morto') {
    P.goal = POSES.prone;
    for (const o of officers) if (!o.down) face(o, P.x, P.y, dt);
    if (A.t > 2.8 && state === 'play') over('Você foi abatido');
    return;
  }
  P.goal = A.floor ? (A.cuff > 0.8 ? POSES.proneCuffed : POSES.prone) : A.cuff > 0.8 ? POSES.kneelCuffed : A.t < 0.7 ? POSES.handsUp : POSES.kneel;
  if (!A.lead || !officers.includes(A.lead)) {
    A.lead = officers.filter((o) => !o.down).reduce((m, o) => (!m || Math.hypot(o.x - P.x, o.y - P.y) < Math.hypot(m.x - P.x, m.y - P.y) ? o : m), null);
    /* ninguém por perto ainda: alguém desce da viatura mais próxima */
    if (!A.lead && A.t > 0.8) {
      const c = cops.find((q) => Math.hypot(q.x - P.x, q.y - P.y) < 320),
        a = c ? Math.atan2(c.y - P.y, c.x - P.x) : P.a + 2.6;
      const mate = (q, r) => {
        const o = addOfficer(P.x + Math.cos(q) * r, P.y + Math.sin(q) * r, a + Math.PI);
        return nsHere() ? Object.assign(o, { who: CAST.stalker, tac: true }) : o;
      };
      A.lead = mate(a, 95);
      mate(a + 0.7, 110).shooter = true;
    }
  }
  /* sai de trás dos carros para a cena ficar à vista */
  if (A.t < 0.9)
    for (const c of [foot.car, ...cops]) {
      const dx = P.x - c.x,
        dy = c.y - P.y;
      if (Math.abs(dx) < 48 && dy > -30 && dy < 75) P.x += (dx < 0 ? -1 : 1) * 75 * dt;
    }
  /* vira para a câmera, e quem algema fica por trás */
  P.a += wrap((A.floor ? Math.PI + 0.35 : Math.PI / 2 + 0.55) - P.a) * (1 - Math.exp(-6 * dt));
  const ca = Math.cos(P.a),
    sa = Math.sin(P.a);
  officers.forEach((o, i) => {
    if (o.down) return;
    if (o === A.lead) {
      /* por trás de quem está ajoelhado; ao lado de quem está no chão */
      const tx = A.floor ? P.x - sa * 8.5 - ca * 1 : P.x - ca * 9.5,
        ty = A.floor ? P.y + ca * 8.5 - sa * 1 : P.y - sa * 9.5,
        left = runTo(o, tx, ty, 135, dt);
      o.goal = null;
      if (left < 5 || A.t > 7) {
        if (A.t > 7) {
          o.x = tx;
          o.y = ty;
        }
        o.vx = o.vy = 0;
        o.a += wrap((A.floor ? P.a - Math.PI / 2 : P.a) - o.a) * (1 - Math.exp(-12 * dt));
        o.goal = A.floor ? POSES.cuffLow : POSES.cuff;
        const before = A.cuff;
        A.cuff += dt;
        if (before <= 0.8 && A.cuff > 0.8) {
          say('PRESO!');
          beep(2400, 0.04, 0, 0.04);
          beep(2900, 0.05, 0.09, 0.04);
        }
      }
      return;
    }
    const q = P.a + 1.1 + i * 1.35,
      left = runTo(o, P.x + Math.cos(q) * 40, P.y + Math.sin(q) * 40, 130, dt);
    o.goal = null;
    if (left < 14) {
      face(o, P.x, P.y, dt);
      o.goal = i % 2 || A.kind !== 'rendido' ? POSES.aim : POSES.idle;
    }
  });
  if (A.cuff > 2.6 && state === 'play') over(A.kind === 'nocaute' ? 'Você foi nocauteado' : A.kind === 'rendido' ? 'Você se rendeu' : 'Você foi preso');
}

/* ---------- desenho ---------- */
function drawPeople(k, fd, now) {
  const ease = 1 - Math.exp(-14 * fd);
  const show = (o, who, extra) => {
    const x = lerp(o.px, o.x, k),
      y = lerp(o.py, o.y, k),
      a = o.pa + wrap(o.a - o.pa) * k;
    easePose(o, o.goal || runPose(o.step || 0, Math.hypot(o.vx, o.vy)), ease);
    const look = { flash: o.flash > 0 ? 0.35 : 0, ...extra };
    if (who) putPerson(who, x, groundAt(x, y) + Math.max(0, o.drop || 0) * 92, y, a, o.pose, look);
    else putHero(x, groundAt(x, y), y, a, o.pose, look);
    return [x, y];
  };
  for (const o of officers) {
    const [x, y] = show(o, o.who, o.goal === POSES.aim ? { held: ARMS.pistola, heldAt: 0.2 } : o.goal === POSES.long ? { held: ARMS.sub, heldAt: 1.1 } : {});
    if (o.aim > 0) aimLine(o, x, y, groundAt(x, y) + 20, now);
    if (o.stun > 0) for (let i = 0; i < 3; i++) billboard(CELL.star, x + Math.cos(now / 260 + i * 2.1) * 9, groundAt(x, y) + 13, y + Math.sin(now / 260 + i * 2.1) * 9, 4, '#ffe66d', 1, true, i);
  }
  drawGuardMen(show);
  drawSuspect(show, now);
  if (!foot || foot.cop) return;
  const box = boxer(),
    gun = !box && HOLD[bodyLevel('arma')],
    busy = !arrest && gun && (P.aimAt || P.reloadT > 0),
    walk = arrest ? null : runPose(P.step || 0, Math.hypot(P.vx, P.vy)),
    /* na recarga a mão esquerda desce até o pente e volta */
    dip = P.reloadT > 0 ? Math.sin(clamp(P.reloadT / WEAPONS[bodyLevel('arma')].reload, 0, 1) * Math.PI) : 0;
  if (!arrest) P.goal = box ? boxGoal(walk) : P.swingT > 0 ? { ...walk, ur: 1.5, fr: 1.65, ul: -0.5, fl: 0.4, tw: P.swingDir * 0.5 * (P.swingT / SWORD.rate - 0.5) } : busy ? { ...walk, ...gun.arms, ul: gun.arms.ul - dip * 0.9, fl: gun.arms.fl - dip * 0.35, lean: walk.lean - (P.kick || 0) * 0.08 } : bodyLevel('arma') > 1 && !foot.can ? { ...walk, ...CARRY } : null;
  const cuffed = arrest && arrest.cuff > 0.8,
    [x, y] = show(P, null, swordPose(foot.can ? { held: itemMesh(foot.wreck ? '+' : 'G'), heldScale: 0.36, ...(hasSword() && !box && { back: swordOnBack }) } : cuffed ? { held: cuffMesh, heldAt: 0 } : arrest || box ? {} : heroGear(Boolean(busy), P.kick)));
  if (P.muzzle > 0) addLight(x + Math.cos(P.a) * 18, groundAt(x, y) + 20, y + Math.sin(P.a) * 18, 130, '#ffcf70', 2.2);
  drawSwing(x, y);
  if (!arrest) {
    decal(CELL.ring, x, y, 15 + Math.sin(now / 200), '#ffb224', 0.75, true);
    if (P.shield > 0) billboard(CELL.ring, x, groundAt(x, y) + 13, y, 22, '#b07cff', 0.9, true);
  }
}
$('bGiveUp').addEventListener('pointerdown', (e) => {
  e.preventDefault();
  surrender();
});
addEventListener('keydown', (e) => {
  if (!e.repeat && e.key.toLowerCase() === 'r' && !/INPUT/.test(e.target.tagName)) surrender();
});
