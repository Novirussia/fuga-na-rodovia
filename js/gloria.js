/* ---------- Glória é da Caatinga ----------
   Dentro da cidade só roda a polícia da Caatinga, e ela chega atirando.
   Quem aguenta 3 minutos lá dentro ganha o prêmio e o dobro dos pontos feitos ali */
const GLORIA_RULES = { stay: 180, prize: 100000, most: [4, 5, 6], every: 2.2, points: 9000 };
const CAATINGA_CAR = { name: 'Caatinga', at: 1e9, max: 452, acc: 410, turn: 2.95, l: 61, w: 28, mass: 1.9, hp: 170, dmg: 0.6, model: CAATINGA.model, gun: true, hot: true };
const inGloria = () => Boolean(hunt && hunt.in && town && town.place.force);
let gloria = null;
const resetGloria = () => (gloria = { t: 0, on: false, out: 0, from: 0, won: false, owed: 0, gasT: 6, kitT: 20, sent: false, snipers: [], sniperT: 14 });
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
  say('3 MINUTOS! PONTOS EM DOBRO');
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
  if (!alive) return;
  /* os pontos em dobro entram aos poucos no placar */
  if (gloria.owed > 0) {
    const k = Math.min(gloria.owed, Math.ceil(dt * 1500));
    gloria.owed -= k;
    score += k;
  }
  if (!inGloria()) {
    /* uma escapada curta não zera a contagem */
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
  loopTown();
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
   Enquanto ela está fechada, o mapa se repete dos quatro lados: passou da avenida de contorno, é Glória de novo.
   A troca liga e desliga só quando as bordas estão fora da tela, e a volta é uma soma exata: nada muda na imagem */
function loopTown() {
  if (!town || !town.place.loop) return;
  const [w, h] = town.place.loop,
    [u, v] = toTown(town, P.x, P.y),
    wide = clamp(W / zoom / 2 + 260, 700, w * 0.4),
    /* a câmera vê mais longe para cima do que para baixo; com a cidade girada, inverte */
    far = clamp(H / zoom / 2 + 420, 850, h * 0.4),
    near = far * 0.72,
    [up, down] = town.side > 0 ? [far, near] : [near, far],
    deep = u > wide && u < w - wide && v > TV0 + up && v < TV1 - down;
  if (!loop_ && deep && !gloria.won) {
    loop_ = [w, h];
    town.flat0 = town.flat;
    town.flat = [-1e7, -1e7, 1e7, 1e7];
    boxes = boxes.filter((o) => toTown(town, o.x, o.y)[0] > 0);
    units = [];
    barriers = [];
    loopCells.clear();
    nextBox = Math.min(nextBox, P.y - 500);
  } else if (loop_ && deep && gloria.won) {
    loop_ = null;
    town.flat = town.flat0;
    cells.clear();
    nextBox = P.y - 600;
    nextGas = P.y - 2600;
    say('SAÍDAS ABERTAS');
  }
  if (!loop_) return;
  const dx = (wrapTo(u, 0, w) - u) * town.side,
    dy = (wrapTo(v, TV0, h) - v) * town.side;
  if (Math.abs(dx) > 1 || Math.abs(dy) > 1) carryAll(dx, dy);
  /* quem ficou para trás aparece na cópia mais perto de você */
  for (const list of [cops, boxes, officers, wrecks, guards, guardMen])
    for (const o of list) {
      const ox = nearU(o.x - P.x) - (o.x - P.x),
        oy = nearV(o.y - P.y) - (o.y - P.y);
      if (Math.abs(ox) < 1 && Math.abs(oy) < 1) continue;
      carry(o, ox, oy);
      o.way = o.patrol = null;
    }
  if (foot && foot.car) carry(foot.car, nearU(foot.car.x - P.x) - (foot.car.x - P.x), nearV(foot.car.y - P.y) - (foot.car.y - P.y));
}
function carry(o, dx, dy) {
  for (const k of ['x', 'px', 'tx', 'ox']) if (typeof o[k] === 'number') o[k] += dx;
  for (const k of ['y', 'py', 'ty', 'oy']) if (typeof o[k] === 'number') o[k] += dy;
  if (Array.isArray(o.way)) o.way = [o.way[0] + dx, o.way[1] + dy];
  if (o.patrol) (o.patrol.x += dx), (o.patrol.y += dy);
}
/* todo mundo anda junto a mesma distância */
function carryAll(dx, dy) {
  const all = new Set([P, foot && foot.car, hunt.last, keeper && keeper.bird, ...[cops, units, allies, runners, officers, guards, guardMen, boxes, shots, parts, skids, wrecks, oils, strips, barriers, peels, gloria.snipers].flat()]);
  for (const o of all) if (o) carry(o, dx, dy);
  camX += dx;
  camY += dy;
  carried[0] += dx;
  carried[1] += dy;
  nextBox += dy;
  nextGas += dy;
  if (season && season.carry) season.carry(dx, dy);
}
/* postes, carros parados e árvores: os da cidade e as cópias do outro lado da borda */
const loopCells = new Map();
function loopCell(i) {
  const [w, h] = loop_,
    [u] = toTown(town, P.x, P.y),
    half = u > w / 2 ? 1 : 0,
    key = i * 2 + half,
    old = loopCells.get(key);
  if (old) return old;
  const base = townProps(town),
    turn = Math.round(h / 150),
    out = [];
  for (const n of [-turn, 0, turn])
    for (const o of base.get(i + n) || []) {
      const [q] = toTown(town, o.x, o.y),
        far = half ? (q < w * 0.3 ? w : 0) : q > w * 0.7 ? -w : 0;
      if (!n && !far) {
        out.push(o);
        continue;
      }
      const copy = Object.create(o, { x: { value: o.x + far * town.side }, y: { value: o.y - n * 150 } });
      for (const k of ['gone', 'fall', 'push']) Object.defineProperty(copy, k, { get: () => o[k], set: (v) => (o[k] = v) });
      out.push(copy);
    }
  loopCells.set(key, out);
  if (loopCells.size > 160) loopCells.clear();
  return out;
}
function drawLoopLines(t, mesh, yaw, reach) {
  const [w, h] = loop_;
  for (const i of [-1, 0, 1])
    for (const j of [-1, 0, 1]) {
      const [u, v] = toTown(t, camX - i * w * t.side, camY - j * h * t.side);
      if (u > -reach && u < w + reach && v > TV0 - reach && v < TV1 + reach) put(mesh, t.X + i * w * t.side, 0, t.Y + j * h * t.side, yaw);
    }
}

/* ---------- atirador de elite ----------
   Fica num telhado. A mira vermelha segue você e trava um instante antes do tiro: mudar de direção ou frear na hora certa escapa */
const SNIPER = { aim: 1.5, lock: 0.36, r: 21, dmg: 17 };
function addSniper() {
  const [pu, pv] = toTown(town, P.x, P.y),
    spots = [];
  for (const b of town.place.look.blocks) {
    if (Math.abs(nearU(b.x - pu)) > 700 || Math.abs(nearV(b.y - pv)) > 700) continue;
    for (const h of b.homes) {
      const x = (h.x0 + h.x1) / 2,
        y = (h.y0 + h.y1) / 2,
        d = Math.hypot(nearU(x - pu), nearV(y - pv)),
        [wx, wy] = nearMe(x, y);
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
