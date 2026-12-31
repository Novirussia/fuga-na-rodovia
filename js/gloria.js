/* ---------- Glória é da Caatinga ----------
   Dentro da cidade só roda a polícia da Caatinga, e ela chega atirando.
   Quem aguenta 3 minutos lá dentro ganha o prêmio e o dobro dos pontos feitos ali */
const GLORIA_RULES = { stay: 180, prize: 100000, most: [4, 5, 6], every: 2.2, points: 9000 };
const CAATINGA_CAR = { name: 'Caatinga', at: 1e9, max: 452, acc: 410, turn: 2.95, l: 61, w: 28, mass: 1.9, hp: 170, dmg: 0.6, model: CAATINGA.model, gun: true, hot: true };
const inGloria = () => Boolean(hunt && hunt.in && town && town.place.force);
let gloria = null;
const resetGloria = () => (gloria = { t: 0, on: false, out: 0, from: 0, won: false, owed: 0, gasT: 6, kitT: 20, sent: false, fade: 0, snipers: [], sniperT: 14 });
const gloriaClosed = () => inGloria() && gloria && !gloria.won;
/* o relógio que vale para o prêmio é o do servidor */
function gloriaCall(name) {
  return playId ? call(name, { p_id: playId }) : Promise.reject(new Error('offline'));
}
function sendCaatinga(dt) {
  if (P.ghost > 0 || hunt.calm > 0) return;
  spawnT -= dt;
  const most = GLORIA_RULES.most[Math.min(2, Math.floor(gloria.t / 60))] - (foot ? 1 : 0);
  if (spawnT > 0 || cops.filter((c) => c.t.hot).length >= most) return;
  spawnCop(CAATINGA_CAR);
  spawnT = GLORIA_RULES.every;
}
function enterGloria() {
  gloria.on = true;
  gloria.t = 0;
  gloria.from = score;
  gloria.sent = false;
  spawnT = 0;
  heli = null;
  /* as outras viaturas não entram: quem está fora da tela some, quem aparece dá meia-volta */
  cops = cops.filter((c) => onScreen(c.x, c.y, 60) || c.t.hot);
  for (const c of cops) c.quit = !c.t.hot;
  say('TERRITÓRIO DA CAATINGA!');
  radio('caatinga');
  if (!gloria.won) gloriaCall('gloria_enter').then(() => (gloria.sent = true)).catch(() => {});
  for (let i = 0; i < 3; i++) spawnCop(CAATINGA_CAR);
}
function winGloria() {
  gloria.won = true;
  gloria.owed = Math.min(GLORIA_RULES.points, Math.max(0, Math.floor(score - gloria.from)));
  say('3 MINUTOS! SAÍDAS ABERTAS');
  [523, 659, 784, 1047, 1319].forEach((f, i) => beep(f, 0.16, i * 0.09, 0.05, 'triangle'));
  for (let i = 0; i < 40; i++) part(1, P.x, P.y, rnd(-320, 320), rnd(-320, 320), rnd(0.6, 1.2), 3, ['#ffd23f', '#43d17a', '#ff4f5e', '#3fb8ff'][i % 4]);
  gloriaCall('gloria_win')
    .then((r) => {
      if (!r || !r.ok) return say(r && r.why ? r.why : 'O prêmio não foi liberado');
      save.money += r.prize;
      persist();
      say('PRÊMIO DE GLÓRIA! + ' + cashFmt(r.prize));
      coin();
    })
    .catch(() => say('Sem internet: o prêmio em dinheiro só sai com conexão'));
}
function updateGloria(dt, alive) {
  if (!gloria) return;
  /* viatura que não é dali vai embora assim que sai da tela; a Caatinga não passa da entrada */
  for (const c of cops) if (c.t.hot && !inGloria()) c.quit = true;
  if (cops.some((c) => c.quit)) cops = cops.filter((c) => !c.quit || onScreen(c.x, c.y, 40));
  if (!alive) return void (gloria.fade = 0);
  /* os pontos em dobro entram aos poucos no placar */
  if (gloria.owed > 0) {
    const k = Math.min(gloria.owed, Math.ceil(dt * 1500));
    gloria.owed -= k;
    score += k;
  }
  if (!inGloria()) {
    /* uma escapada curta não zera a contagem */
    gloria.fade = 0;
    if (gloria.on && (gloria.out += dt) > 4) {
      gloria.on = false;
      if (!gloria.won) say('VOCÊ SAIU DE GLÓRIA');
    }
    return;
  }
  gloria.out = 0;
  if (!gloria.on) enterGloria();
  for (const c of cops) if (!c.t.hot) c.quit = true;
  gloria.t += dt;
  /* céu limpo de sertão */
  sky.kind = '';
  sky.next = Math.max(sky.next, T + 15);
  for (const k of ['rain', 'fog', 'storm', 'dark']) sky[k] *= Math.exp(-1.4 * dt);
  heli = null;
  gloriaLoop(dt);
  if (!arrest) updateSnipers(dt);
  if (!gloria.won && gloria.t >= GLORIA_RULES.stay) winGloria();
  /* três minutos gastam mais de um tanque: gasolina e conserto aparecem nas ruas */
  if (foot) return;
  gloria.gasT -= dt;
  gloria.kitT -= dt;
  if (gloria.gasT <= 0 && P.fuel < 62 && !boxes.some((o) => o.k === 'G' && Math.hypot(o.x - P.x, o.y - P.y) < 900)) {
    gloria.gasT = 7;
    townBox('G', 320, 1000);
  }
  if (gloria.kitT <= 0 && P.hp < P.max * 0.8) {
    gloria.kitT = 12;
    townBox('+', 380, 1100);
  }
}
/* ---------- a cidade não tem fim ----------
   Enquanto ela está fechada, quem chega na ponta de uma rua entra pelo outro lado da cidade, na rua mais parecida, no mesmo embalo */
const gloriaEnds = (() => {
  const [V0, V1, , U1] = GLORIA.size,
    wide = U1 - GLORIA.size[2],
    rim = 153,
    out = { left: [], right: [], up: [], down: [] };
  for (const s of PLACES.gloria.map.streets)
    for (const [a, b] of [[s.pts[0], s.pts[1]], [s.pts[s.pts.length - 1], s.pts[s.pts.length - 2]]]) {
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1,
        end = { x: a[0], y: a[1], dx: (b[0] - a[0]) / len, dy: (b[1] - a[1]) / len, half: s.half },
        side = a[0] < 25 ? 'left' : a[0] > wide - rim - 25 ? 'right' : a[1] < V0 + rim + 25 ? 'up' : a[1] > V1 - rim - 25 ? 'down' : '';
      if (side && !out[side].some((q) => Math.hypot(q.x - end.x, q.y - end.y) < 60)) out[side].push(end);
    }
  return out;
})();
const ACROSS = { left: 'right', right: 'left', up: 'down', down: 'up' };
function gloriaLoop(dt) {
  gloria.fade = Math.max(0, gloria.fade - dt * 2.6);
  if (!gloriaClosed()) return;
  const [u, v] = toTown(town, P.x, P.y);
  if (foot) {
    if (u < 14) P.x += (14 - u) * town.side; // a pé ninguém sai
    return;
  }
  const vu = P.vx * town.side,
    vv = P.vy * town.side;
  for (const side in gloriaEnds)
    for (const e of gloriaEnds[side]) {
      const deep = (u - e.x) * e.dx + (v - e.y) * e.dy, // quanto falta para a ponta
        off = Math.abs((v - e.y) * e.dx - (u - e.x) * e.dy);
      if (off > e.half + 30 || deep > 190 || deep < -120) continue;
      const going = -(vu * e.dx + vv * e.dy);
      if (going < 20) continue;
      /* a poeira sobe antes de a rua acabar: por isso a passagem não dá tranco */
      gloria.fade = Math.max(gloria.fade, clamp((190 - deep) / 120, 0, 1));
      if (deep > 70) continue;
      const list = gloriaEnds[ACROSS[side]],
        key = side === 'left' || side === 'right' ? 'y' : 'x',
        size = key === 'y' ? [GLORIA.size[0], GLORIA.size[1]] : [0, GLORIA.size[3] - GLORIA.size[2]],
        to = list.reduce((p, q) => (Math.abs(q[key] - e[key]) < Math.abs(p[key] - e[key]) ? q : p));
      return jumpAcross(to, going, size);
    }
}
function jumpAcross(to, speed) {
  const [x, y] = fromTown(town, to.x + to.dx * 105, to.y + to.dy * 105),
    a = Math.atan2(to.dy * town.side, to.dx * town.side),
    v = Math.max(speed, 260);
  P.x = P.px = x;
  P.y = P.py = y;
  P.a = P.pa = a;
  P.guide = undefined;
  P.vx = Math.cos(a) * v;
  P.vy = Math.sin(a) * v;
  camX = x;
  camY = y;
  lookX = lookY = 0;
  gloria.fade = 1;
  shots = [];
  skids.length = 0;
  gloria.snipers = [];
  hunt.flow = null;
  hunt.last = { x, y };
  P.way = null;
  /* quem vinha atrás dá a volta e reaparece por perto */
  for (const c of cops) placeInTown(c);
  for (const o of officers) o.leave = true;
}

/* ---------- atirador de elite ----------
   Fica num telhado. A mira vermelha segue você e trava um instante antes do tiro: mudar de direção ou frear na hora certa escapa */
const SNIPER = { aim: 1.5, lock: 0.36, r: 21, dmg: 17 };
function addSniper() {
  const [pu, pv] = toTown(town, P.x, P.y),
    spots = [];
  for (const b of town.place.look.blocks) {
    if (Math.abs(b.x - pu) > 700 || Math.abs(b.y - pv) > 700) continue;
    for (const h of b.homes) {
      const x = (h.x0 + h.x1) / 2,
        y = (h.y0 + h.y1) / 2,
        d = Math.hypot(x - pu, y - pv),
        [wx, wy] = fromTown(town, x, y);
      if (d > 170 && d < 420 && onScreen(wx, wy, -30)) spots.push([wx, wy, Math.min(h.top, 60)]);
    }
  }
  if (!spots.length) return false;
  const [x, y, h] = spots[(Math.random() * spots.length) | 0];
  gloria.snipers.push({ x, y, h, t: SNIPER.aim, tx: P.x, ty: P.y, done: 0 });
  if (!gloria.warned) {
    gloria.warned = true;
    say('SNIPER NO TELHADO!');
    radio('sniper');
  }
  return true;
}
function updateSnipers(dt) {
  const hidden = !cops.some((c) => c.sees);
  gloria.sniperT -= dt * (hidden && gloria.t > 8 ? 2.2 : 1); // despistou as viaturas: o telhado assume
  if (gloria.sniperT <= 0 && !(P.ghost > 0)) {
    gloria.sniperT = addSniper() ? rnd(8, 12) - Math.min(4, gloria.t / 45) : 1;
    if (gloria.t > 110 && Math.random() < 0.5) addSniper();
  }
  for (const s of gloria.snipers) {
    const was = s.t;
    s.t -= dt;
    if (s.t > SNIPER.lock) {
      s.tx = P.x;
      s.ty = P.y;
    } else if (was > SNIPER.lock) {
      s.tx = P.x + P.vx * SNIPER.lock;
      s.ty = P.y + P.vy * SNIPER.lock;
      beep(1500, 0.07, 0, 0.05, 'square');
    }
    if (was > 0 && s.t <= 0) {
      gunshot(s);
      gunshot(s);
      shake = Math.max(shake, 5);
      sparks(s.tx, s.ty, 16);
      part(4, s.tx, s.ty, 0, 0, 0.25, 46, '#fff1c0');
      if (Math.hypot(P.x - s.tx, P.y - s.ty) < SNIPER.r + (foot ? 0 : 8) && !P.air) {
        hurt(foot ? 34 : SNIPER.dmg, 'tiro');
        say('SNIPER TE ACERTOU!');
      }
    }
  }
  gloria.snipers = gloria.snipers.filter((s) => s.t > -0.8);
}
function drawSnipers(now) {
  if (!gloria) return;
  for (const s of gloria.snipers) {
    const a = Math.atan2(s.ty - s.y, s.tx - s.x),
      locked = s.t <= SNIPER.lock,
      h = s.h - 8;
    putPerson(CAATINGA.who, s.x, h, s.y, a, POSES.aim, { held: CAATINGA.rifle, s: 1.25 });
    if (s.t > 0) {
      const on = locked ? 1 : 0.35 + 0.35 * (1 - s.t / SNIPER.aim);
      ribbon(s.x, s.y, s.tx, s.ty, locked ? 2.6 : 1.3, '#ff1f14', on, true, h + 15, 9);
      billboard(CELL.soft, s.x, h + 15, s.y, locked ? 26 : 14, '#ff3020', 0.9, true);
      decal(CELL.ring, s.tx, s.ty, locked ? 24 : 40 * (s.t / SNIPER.aim) + 20, '#ff2a1a', 0.95, true);
    } else if (s.t > -0.12) {
      ribbon(s.x, s.y, s.tx, s.ty, 3.4, '#fff3c4', 1, true, h + 15, 9);
      billboard(CELL.soft, s.x, h + 15, s.y, 44, '#ffe2a0', 1, true);
    }
  }
}
/* quanto falta, no alto da tela */
function drawGloriaHud() {
  if (gloria && gloria.fade > 0 && state === 'play') {
    g.fillStyle = `rgba(214,184,136,${(gloria.fade * 0.98).toFixed(3)})`;
    g.fillRect(0, 0, W, H);
  }
  if (!gloriaClosed() || arrest || state !== 'play') return;
  const s = Math.max(0, Math.ceil(GLORIA_RULES.stay - gloria.t)),
    text = 'AGUENTE ' + Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0') + '  •  $ 100 MIL',
    y = 330;
  g.save();
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = '800 14px system-ui,sans-serif';
  const w = Math.max(170, g.measureText(text).width + 26);
  g.fillStyle = '#10141de0';
  g.beginPath();
  g.roundRect(W / 2 - w / 2, y - 14, w, 32, 8);
  g.fill();
  g.fillStyle = '#ffd23f';
  g.fillText(text, W / 2, y);
  g.fillStyle = '#ffffff30';
  g.fillRect(W / 2 - w / 2 + 12, y + 11, w - 24, 3);
  g.fillStyle = '#ffd23f';
  g.fillRect(W / 2 - w / 2 + 12, y + 11, (w - 24) * clamp(gloria.t / GLORIA_RULES.stay, 0, 1), 3);
  g.restore();
}
