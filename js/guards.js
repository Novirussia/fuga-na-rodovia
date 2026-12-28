/* ---------- segurança privada ----------
   A partir dos 5 minutos dá para contratar uma escolta: cinco carros que cercam o seu, atiram e batem na polícia.
   Se o seu carro parar, os agentes descem e protegem você a pé. O servidor cobra e conta as três chamadas */
const GUARD = {
  from: 300,
  cost: [500000, 1500000, 3000000],
  time: [30, 60, 60],
  onFoot: 20, // tempo mínimo quando o carro para no meio da proteção
  again: 22,
  reach: 430,
  speed: 1200,
  /* lugar de cada carro em volta do seu: à frente e para o lado */
  cars: [
    ['suburban', 112, 0, 'sr16'],
    ['tahoe', 8, -60, 'p90'],
    ['tahoe', 8, 60, 'p90'],
    ['suburban', -98, -34, 'sr16'],
    ['suburban', -98, 34, 'sr16'],
  ],
  cover: 0.5,
  hp: { suburban: 620, tahoe: 520 },
  man: 90,
};
const GUARD_ARMS = {
  sr16: { mesh: AGENTS.guns.sr16, burst: 3, gap: 0.11, rest: 1.15, damage: 4.4, person: 13, pitch: 0.92 },
  p90: { mesh: AGENTS.guns.p90, burst: 5, gap: 0.07, rest: 1.1, damage: 2.5, person: 8, pitch: 1.4 },
  glock: { mesh: AGENTS.guns.glock, burst: 2, gap: 0.2, rest: 0.9, damage: 3, person: 11, pitch: 1.15, small: true },
  sig: { mesh: AGENTS.guns.sig, burst: 2, gap: 0.22, rest: 0.9, damage: 3.2, person: 12, pitch: 1.1, small: true },
};
let guards = [],
  guardMen = [],
  detail = null; // { used, t, wait, at, head }
function resetGuards() {
  guards = [];
  guardMen = [];
  detail = { used: 0, t: 0, wait: false, at: -99, head: P.a, told: false };
}
const guarded = () => Boolean(detail && detail.t > 0 && guards.some((c) => !c.gone));
/* partida de teste do painel DEV: não vale nada, então também não cobra */
const testRun = () => typeof dev !== 'undefined' && dev.cheated;
const mayHire = () => state === 'play' && !policeMode() && !arrest && T >= GUARD.from && (testRun() || (Boolean(playId) && connected)) && detail.used < 3 && detail.t <= 0 && T - detail.at > GUARD.again;
const priceTag = (n) => (n < 1e6 ? '$ ' + n / 1000 + ' mil' : '$ ' + num(n / 1e6, n % 1e6 ? 1 : 0) + (n < 2e6 ? ' milhão' : ' milhões'));
async function hireGuards() {
  if (!mayHire() || detail.wait || paused) return;
  const n = detail.used + 1,
    cost = GUARD.cost[n - 1],
    id = playId,
    mine = detail;
  if (testRun()) return sendGuards(n);
  if (save.money < cost) return deny('Falta saldo na carteira: custa ' + priceTag(cost));
  mine.wait = true;
  let r = null,
    refused = false;
  /* se a internet falhar no meio, pergunta de novo: o servidor não cobra a mesma chamada duas vezes */
  for (let i = 0; i < 3 && !r; i++) {
    try {
      r = await call('guard_call', { p_device: deviceId(), p_play: id, p_n: n });
    } catch (e) {
      refused = /^HTTP 4/.test(e.message);
      if (refused) break;
      await new Promise((ok) => setTimeout(ok, 700));
    }
  }
  mine.wait = false;
  if (r && r.ok) {
    save.money = r.money;
    persist();
  }
  if (detail !== mine || state !== 'play') return;
  if (!r || !r.ok) return deny(refused ? 'A segurança não atendeu. Nada foi cobrado' : 'Sem resposta da internet. Toque de novo');
  if (!arrest) sendGuards(n);
}
function sendGuards(n) {
  detail.used = n;
  detail.at = T;
  detail.t = GUARD.time[n - 1];
  detail.head = Math.hypot(P.vx, P.vy) > 60 ? Math.atan2(P.vy, P.vx) : P.a;
  for (const c of guards) c.gone = true;
  const ca = Math.cos(detail.head),
    sa = Math.sin(detail.head),
    far = Math.max(H / zoom, 700) * 0.62 + 120;
  GUARD.cars.forEach(([kind, ahead, side, gun], i) => {
    const c = CARS.find((q) => q.id === kind),
      b = -far - (i % 3) * 85;
    guards.push(
      car(P.x + ca * b - sa * side * 1.3, P.y + sa * b + ca * side * 1.3, detail.head, {
        ...{ t: { model: PLAYER[kind], dmg: 1, mass: 3 }, l: c.l, w: c.w, mass: 3.4, hp: GUARD.hp[kind], max: GUARD.hp[kind] },
        ...{ vx: P.vx * 1.3, vy: P.vy * 1.3, plain: true, ahead, side, i, gun: GUARD_ARMS[gun], coolT: 0.6 + i * 0.2, crew: false },
      }),
    );
  });
  say('SEGURANÇA PRIVADA A CAMINHO!');
  radioState.until = 0;
  radio('armado');
  [330, 440, 660].forEach((f, i) => beep(f, 0.12, i * 0.1, 0.06));
}
function guardShot(c, gun, x, y, foe, person) {
  const d = Math.hypot(foe.x - x, foe.y - y),
    fly = d / GUARD.speed,
    a = Math.atan2(foe.y + foe.vy * fly - y, foe.x + foe.vx * fly - x) + rnd(-0.05, 0.05);
  c.aimA = a;
  c.shown = 0.9;
  rounds.push({ x, y, vx: Math.cos(a) * GUARD.speed, vy: Math.sin(a) * GUARD.speed, life: 0.42, guard: true, damage: gun.damage * (person ? 0.8 : 1), person: gun.person });
  part(3, x + Math.cos(a) * 14, y + Math.sin(a) * 14, c.vx, c.vy, 0.06, person ? 8 : 11);
  if (AC && !muted && shotSound !== undefined) playAt(shotSound, x, y, 0.12, gun.pitch * rnd(0.95, 1.05));
  else gunshot(c);
}
/* rajada curta e pausa; devolve se atirou agora */
function trigger_(c, dt, foe) {
  c.coolT -= dt;
  if (!foe || c.coolT > 0) return false;
  c.shotsN = (c.shotsN || 0) + 1;
  c.coolT = c.shotsN % c.gun.burst ? c.gun.gap : c.gun.rest * rnd(0.8, 1.25);
  return true;
}
function guardRound(s, ox, oy) {
  const dx = s.x - ox,
    dy = s.y - oy,
    len = dx * dx + dy * dy || 1,
    miss = (q) => {
      const t = clamp(((q.x - ox) * dx + (q.y - oy) * dy) / len, 0, 1);
      return Math.hypot(ox + dx * t - q.x, oy + dy * t - q.y);
    },
    o = officers.find((q) => !q.down && miss(q) < 13);
  if (o) {
    s.life = 0;
    o.burst = 0;
    sparks(o.x, o.y, 3);
    return hitOfficer(o, s.person);
  }
  const c = [...cops, ...units].find((q) => !q.ally && miss(q) < q.w * 0.62);
  if (!c) return;
  s.life = 0;
  c.hp -= s.damage;
  c.flash = 0.05;
  sparks(s.x, s.y, 3);
}
/* entram na frente das balas da polícia */
function takeBullets(dt) {
  for (const s of shots) {
    if (s.life <= 0) continue;
    const hit = (q, r) => {
      const dx = s.vx * dt,
        dy = s.vy * dt,
        t = clamp(((q.x - s.x) * dx + (q.y - s.y) * dy) / (dx * dx + dy * dy || 1), 0, 1);
      return Math.hypot(s.x + dx * t - q.x, s.y + dy * t - q.y) < r;
    };
    const m = guardMen.find((q) => !q.down && hit(q, 8)),
      c = !m && guards.find((q) => hit(q, 17));
    if (!m && !c) continue;
    s.life = 0;
    s.x = s.y = 1e7; // gasta aqui, não chega em você
    if (c) {
      c.hp -= s.ns ? 5 : 2.6;
      c.flash = 0.05;
      sparks(c.x + rnd(-9, 9), c.y + rnd(-9, 9), 4);
      if (Math.random() < 0.4) bulletHit();
    } else {
      m.life -= 11;
      m.flash = 0.08;
      if (m.life <= 0) m.down = 5;
    }
  }
}
function updateGuards(dt, alive) {
  if (alive && !detail.told && mayHire()) {
    detail.told = true;
    say('SEGURANÇA PRIVADA LIBERADA!');
  }
  if (!guards.length && !guardMen.length) return (detail.t = 0);
  const was = detail.t,
    on = alive && was > 0 && guards.concat(guardMen).some((c) => !c.gone && !c.down);
  detail.t = on ? Math.max(0, was - dt) : 0;
  if (was > 0 && detail.t <= 0) {
    for (const c of guards) c.gone = true;
    if (alive) say(guards.length || guardMen.some((m) => !m.down) ? 'A SEGURANÇA FOI EMBORA' : 'A SEGURANÇA CAIU!');
  }
  const sp = Math.hypot(P.vx, P.vy);
  if (!foot && sp > 60) detail.head += wrap(Math.atan2(P.vy, P.vx) - detail.head) * (1 - Math.exp(-4 * dt));
  takeBullets(dt);
  /* quem está mais perto de cada viatura sai da formação e bate nela; dois ficam sempre com você */
  const free = guards.filter((c) => !c.gone && c.hp > 0),
    marks = new Map();
  if (on && !foot && !nsHere())
    for (const q of cops.filter((c) => Math.hypot(c.x - P.x, c.y - P.y) < 250).sort((a, b) => Math.hypot(a.x - P.x, a.y - P.y) - Math.hypot(b.x - P.x, b.y - P.y))) {
      if (free.length <= 2) break;
      const c = nearestTarget(q, free, 230);
      if (!c) continue;
      marks.set(c, q);
      free.splice(free.indexOf(c), 1);
    }
  const ca = Math.cos(detail.head),
    sa = Math.sin(detail.head);
  for (const c of guards) {
    const mark = marks.get(c);
    let gx, gy, bx, by;
    c.shown = (c.shown || 0) - dt;
    if (c.gone) {
      /* vão ficando para trás até sumir */
      c.outT = (c.outT || 0) + dt;
      bx = Math.cos(c.a) * 150;
      by = Math.sin(c.a) * 150;
      gx = c.x;
      gy = c.y;
    } else if (mark) {
      [gx, gy, bx, by] = [mark.x + mark.vx * 0.1, mark.y + mark.vy * 0.1, mark.vx, mark.vy];
    } else if (foot) {
      const q = detail.head + 0.65 + (c.i * TAU) / 5;
      [gx, gy, bx, by] = [P.x + Math.cos(q) * 118, P.y + Math.sin(q) * 118, 0, 0];
      const left = Math.hypot(gx - c.x, gy - c.y);
      if (left < (c.parked ? 90 : 26)) {
        c.parked = true;
        [gx, gy] = [c.x, c.y];
      } else c.parked = false;
    } else [gx, gy, bx, by] = [P.x + ca * c.ahead - sa * c.side, P.y + sa * c.ahead + ca * c.side, P.vx, P.vy];
    if (!c.gone) [gx, gy] = townPath(c, gx, gy);
    let dx = gx - c.x,
      dy = gy - c.y;
    const d = Math.hypot(dx, dy) || 1,
      extra = Math.min(d * (mark ? 5 : 3.2), foot ? 620 : mark ? 420 : 520),
      k = 1 - Math.exp(-(foot ? 4 : 7) * dt);
    c.vx += (bx + (dx / d) * extra - c.vx) * k;
    c.vy += (by + (dy / d) * extra - c.vy) * k;
    c.x += c.vx * dt;
    c.y += c.vy * dt;
    const v = Math.hypot(c.vx, c.vy);
    if (v > 45) {
      const turn_ = wrap(Math.atan2(c.vy, c.vx) - c.a);
      c.a += turn_ * (1 - Math.exp(-7 * dt));
      c.steer += (clamp(turn_ * 3, -1, 1) - c.steer) * Math.min(1, dt * 10);
    }
    /* nunca atrapalham o seu carro: quem sai da frente são eles */
    if (!foot && !P.air) {
      dx = c.x - P.x;
      dy = c.y - P.y;
      const along = clamp(dx * Math.cos(P.a) + dy * Math.sin(P.a), -26, 26),
        nx = dx - Math.cos(P.a) * along,
        ny = dy - Math.sin(P.a) * along,
        q = Math.hypot(nx, ny) || 1;
      if (q < 36) {
        c.x += (nx / q) * (36 - q);
        c.y += (ny / q) * (36 - q);
      }
    }
    if (!c.gone && !foot && Math.hypot(c.x - P.x, c.y - P.y) > 1300) Object.assign(c, { x: P.x - ca * 760, y: P.y - sa * 760, px: P.x - ca * 760, py: P.y - sa * 760, vx: P.vx, vy: P.vy });
    hitProps(c);
    for (const q of cops) {
      const h = collide(c, q);
      if (h < 50) continue;
      q.hp -= h * 0.12;
      c.hp -= h * 0.028 * (q.t.dmg || 1);
      if (h > 170 && !(q.stun > 0)) q.stun = 0.5;
    }
    for (const u of units) {
      if (u.ally) continue;
      const h = collide(c, u);
      if (h < 60) continue;
      u.hp -= h * 0.3;
      c.hp -= h * 0.02;
    }
    if (c.hp < c.max * 0.4 && Math.random() < 0.2) smoke(c.x + Math.cos(c.a) * 18, c.y + Math.sin(c.a) * 18, '#30333a', rnd(6, 11));
    if (on && !foot && !c.gone) {
      const foe = nearestTarget(c, [...cops, ...units.filter((u) => !u.ally && !u.astros)], GUARD.reach);
      if (trigger_(c, dt, foe)) guardShot(c, c.gun, c.x, c.y, foe);
    }
    if (on && foot && !c.gone && !c.crew && v < 170 && Math.hypot(c.x - P.x, c.y - P.y) < 240) guardsOut(c);
  }
  for (let i = 0; i < guards.length; i++)
    for (let j = i + 1; j < guards.length; j++) {
      const a = guards[i],
        b = guards[j],
        dx = b.x - a.x,
        dy = b.y - a.y,
        d = Math.hypot(dx, dy) || 1;
      if (d > 46) continue;
      const q = (46 - d) / 2 / d;
      a.x -= dx * q;
      a.y -= dy * q;
      b.x += dx * q;
      b.y += dy * q;
    }
  if (!foot) for (const c of guards) if (c.crew && !guardMen.some((m) => m.from === c)) c.crew = false;
  updateGuardMen(dt, on);
  guards = guards.filter((c) => {
    if (c.hp <= 0) {
      explode(c);
      if (alive) say('PERDEMOS UM CARRO DA ESCOLTA!');
      return false;
    }
    return !(c.gone && c.outT > 0.6 && (!onScreen(c.x, c.y, 90) || c.outT > 7));
  });
}

/* ---------- a pé ---------- */
const GUARD_KIT = ['sr16', 'p90', 'glock', 'sr16', 'p90', 'sr16', 'sig', 'p90'];
function guardsOut(c) {
  c.crew = true;
  for (const s of c.t.model === PLAYER.suburban ? [-1, 1] : [1]) {
    const n = detail.men || 0,
      sa = Math.sin(c.a),
      ca = Math.cos(c.a);
    detail.men = n + 1;
    guardMen.push(
      car(c.x + ca * 5 - sa * s * (c.w / 2 + 8), c.y + sa * 5 + ca * s * (c.w / 2 + 8), c.a, {
        ...{ who: AGENTS.list[n % 3], gun: GUARD_ARMS[GUARD_KIT[n % 8]], from: c, n: n % 8, l: 10, w: 10 },
        ...{ life: GUARD.man, coolT: rnd(0.5, 1.1), step: rnd(0, 6), pushT: 0, wait: 0.25 },
      }),
    );
  }
}
function updateGuardMen(dt, on) {
  for (const m of guardMen) {
    m.goal = null;
    m.shown = (m.shown || 0) - dt;
    if (m.down) {
      m.down -= dt;
      m.vx = m.vy = 0;
      m.goal = POSES.prone;
      if (m.down <= 0) m.done = true;
      continue;
    }
    if (!on || !foot) {
      /* de volta para o carro; sem carro, vão embora correndo */
      const c = nearestTarget(m, guards, 900),
        away = Math.atan2(m.y - P.y, m.x - P.x);
      m.leaveT = (m.leaveT || 0) + dt;
      if ((c ? runTo(m, c.x, c.y, 260, dt) < 30 : runTo(m, m.x + Math.cos(away) * 200, m.y + Math.sin(away) * 200, 200, dt) < 0) || m.leaveT > 5) m.done = true;
      continue;
    }
    m.wait -= dt;
    if (m.wait > 0) continue;
    const q = detail.head + (m.n * TAU) / 8 + 0.3,
      tx = P.x + P.vx * 0.3 + Math.cos(q) * 42,
      ty = P.y + P.vy * 0.3 + Math.sin(q) * 42,
      far = Math.hypot(tx - m.x, ty - m.y),
      foe = nearestTarget(m, officers.filter((o) => !o.down && !o.leave && !(o.drop > 0)), 330) || nearestTarget(m, cops, 270);
    m.pushT -= dt;
    if (far > (foe ? 75 : 14)) runTo(m, tx, ty, 265, dt);
    else {
      m.vx = m.vy = 0;
      if (foe) {
        face(m, foe.x, foe.y, dt * 1.6);
        m.goal = m.gun.small ? POSES.aim : POSES.long;
      } else face(m, m.x + Math.cos(q), m.y + Math.sin(q), dt);
    }
    if (trigger_(m, dt, foe)) guardShot(m, m.gun, m.x + Math.cos(m.a) * 8, m.y + Math.sin(m.a) * 8, foe, true);
    /* de perto, derruba quem tenta agarrar você */
    const near = m.pushT <= 0 && officers.find((o) => !o.down && o.stun <= 0 && Math.hypot(o.x - m.x, o.y - m.y) < 22);
    if (near) {
      m.pushT = 0.8;
      near.stun = 1.3;
      near.grab = near.aim = near.burst = 0;
      thud();
    }
    solidProps(m);
    solidCars(m);
  }
  for (let i = 0; i < guardMen.length; i++)
    for (let j = i + 1; j < guardMen.length; j++) {
      const a = guardMen[i],
        b = guardMen[j],
        d = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      if (d > 13) continue;
      const q = (13 - d) / 2 / d;
      a.x -= (b.x - a.x) * q;
      a.y -= (b.y - a.y) * q;
    }
  guardMen = guardMen.filter((m) => !m.done);
}
/* o carro parou com a escolta por perto: a proteção continua no chão */
function guardsDown() {
  detail.t = Math.max(detail.t, GUARD.onFoot);
  for (const c of guards) c.crew = false;
  say('SEGURANÇAS EM SOLO! Ache um KIT DE REPARO');
}

/* ---------- desenho e botão ---------- */
function drawGuards(k, fd, now) {
  for (const c of guards) {
    drawCar(c, c.t.model, k, now, fd);
    if (!(c.shown > 0) || foot) continue;
    /* o agente atira pela janela do lado do alvo */
    const x = lerp(c.px, c.x, k),
      y = lerp(c.py, c.y, k),
      a = c.pa + wrap(c.a - c.pa) * k,
      s = Math.sin(wrap(c.aimA - a)) > 0 ? 1 : -1,
      gx = x + Math.cos(a) * 3 - Math.sin(a) * s * 14,
      gy = y + Math.sin(a) * 3 + Math.cos(a) * s * 14,
      h = groundAt(x, y) + 20.5;
    put(c.gun.mesh, gx, h, gy, c.aimA, { s: 1.15 });
    put(AGENTS.list[0].fore, gx - Math.cos(c.aimA) * 6, h - 0.4, gy - Math.sin(c.aimA) * 6, c.aimA, { s: 1.12, pitch: 1.5 });
  }
}
function drawGuardMen(show) {
  for (const m of guardMen) {
    const aim = m.goal === POSES.aim || m.goal === POSES.long,
      small = m.gun.small;
    if (!m.goal && !small) m.goal = { ...runPose(m.step || 0, Math.hypot(m.vx, m.vy)), ...CARRY };
    show(m, m.who, m.down ? {} : { held: m.gun.mesh, ...(aim ? { heldAt: small ? 0.2 : 1 } : small ? { heldAngle: -1.05 } : { heldTwist: -0.95, heldAngle: 0.42 }) });
  }
}
function drawGuardHud() {
  for (const c of guards) {
    if (c.gone || !onScreen(c.x, c.y)) continue;
    const q = project(c.x, 46, c.y);
    g.fillStyle = '#10141dcc';
    g.fillRect(q.x - 21, q.y - 4, 42, 8);
    g.fillStyle = c.hp < c.max * 0.35 ? '#ff4438' : '#4fb8ff';
    g.fillRect(q.x - 19, q.y - 2, 38 * clamp(c.hp / c.max, 0, 1), 4);
  }
  const cost = GUARD.cost[detail.used],
    text = detail.t > 0 && !arrest ? 'PROTEÇÃO\n' + Math.ceil(detail.t) + 's' : detail.wait ? 'CHAMANDO…' : mayHire() ? 'SEGURANÇA\nPRIVADA\n' + (testRun() ? 'TESTE GRÁTIS' : priceTag(cost)) : '';
  set('bGuard', text, (e, v) => {
    e.hidden = !v;
    e.textContent = v;
    e.classList.toggle('on', /^PROT/.test(v));
  });
  $('bGuard').classList.toggle('off', detail.t <= 0 && save.money < cost && !testRun());
}
$('bGuard').addEventListener('pointerdown', (e) => {
  e.preventDefault();
  hireGuards();
});
addEventListener('keydown', (e) => {
  if (!e.repeat && e.key.toLowerCase() === 'g' && !/INPUT/.test(e.target.tagName)) hireGuards();
});
