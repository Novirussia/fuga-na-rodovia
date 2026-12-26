/* ---------- recursos do modo polícia ----------
   Reforço recarrega com o tempo; spikes e bloqueio são contados e voltam nos itens da pista */
const RESERVES = [
  [0, 'Viatura', POLICE.car],
  [1, 'Moto policial', POLICE.moto],
  [3, 'Interceptador', POLICE.fast],
  [5, 'SUV armada', POLICE.suv],
  [7, 'Aríete', POLICE.ram],
  [9, 'Lançadora de spikes', POLICE.spiker],
  [11, 'Blindado', POLICE.tank],
  [14, 'Federal', POLICE.fed],
].map(([at, name, model]) => ({ at, name, t: TYPES.find((q) => q.model === model) }));
const TOOL = { backupEvery: 16, maxAllies: 4, spikes: 3, blocks: 2, maxSpikes: 6, maxBlocks: 4 };
let allies = [],
  tools = { backup: 0, spikes: 0, blocks: 0 };
function resetTools() {
  allies = [];
  tools = { backup: 5, spikes: TOOL.spikes, blocks: TOOL.blocks };
}
const target = () => {
  let best_ = null,
    near = 1e9;
  for (const c of runners) {
    const d = Math.hypot(c.x - P.x, c.y - P.y);
    if (!c.caught && d < near) {
      near = d;
      best_ = c;
    }
  }
  return best_;
};
const deny = (text) => {
  say(text);
  beep(180, 0.12, 0, 0.05, 'sawtooth');
};
function callBackup() {
  if (state !== 'play' || !policeMode()) return;
  if (foot && !underFire()) return deny('Volte para a viatura');
  if (tools.backup > 0) return deny('Reforço em ' + Math.ceil(tools.backup) + 's');
  if (allies.length >= (underFire() ? FIRE.maxAllies : TOOL.maxAllies)) return deny('Todas as viaturas já estão na rua');
  tools.backup = backupEvery();
  /* metade das vezes vem a mais nova já liberada */
  const open = RESERVES.filter((r) => kills >= r.at),
    pick = Math.random() < 0.5 ? open[open.length - 1] : open[(Math.random() * open.length) | 0],
    t = pick.t,
    y = P.y + 620,
    x = roadX(y) + rnd(-0.35, 0.35) * ROAD;
  allies.push(
    car(x, y, -Math.PI / 2, { t, l: t.l, w: t.w, mass: Math.min(t.mass, 1.6), hp: 60, max: 60, vy: -620, ally: true, life: 28, off: rnd(-60, 60), dropT: 3 }),
  );
  say('Reforço: ' + pick.name + '!');
  radio('chamou', { name: pick.name });
}
/* faixa de spikes bem na frente do fugitivo */
function dropSpikes() {
  if (state !== 'play' || !policeMode()) return;
  if (foot) return deny('Volte para a viatura');
  const c = target();
  if (tools.spikes <= 0) return deny('Sem spikes. Pegue o item S');
  if (!c || Math.abs(c.y - P.y) > 1300) return deny('Fugitivo longe demais');
  tools.spikes--;
  const y = c.y - 470;
  strips.push({ x: roadX(y) + clamp(c.x - roadX(c.y) + rnd(-30, 30), -0.3 * ROAD, 0.3 * ROAD), y, len: 215, life: 14, ally: true });
  say('Spikes na pista!');
  radio('spikes');
}
/* viaturas fecham o lado em que ele está e os spikes fecham o outro */
function setBlock() {
  if (state !== 'play' || !policeMode()) return;
  if (foot) return deny('Volte para a viatura');
  const c = target();
  if (tools.blocks <= 0) return deny('Sem bloqueio. Pegue o item B');
  if (!c || Math.abs(c.y - P.y) > 1300) return deny('Fugitivo longe demais');
  tools.blocks--;
  const y = c.y - 980,
    s = c.x < roadX(c.y) ? -1 : 1,
    half = ROAD / 2,
    open = RESERVES.filter((r) => kills >= r.at && r.t !== RESERVES[1].t);
  for (let i = 0; i < 4; i++) {
    const t = open[(Math.random() * open.length) | 0].t,
      x = roadX(y) + s * (i + 0.5) * (half / 4);
    units.push(
      car(x, y + rnd(-7, 7), (i % 2 ? Math.PI : 0) + rnd(-0.14, 0.14), { t, l: t.l, w: t.w, mass: 1.5, hp: 80, max: 80, fixed: true, quiet: true, ally: true, block: true }),
    );
    barriers.push({ x, y: y + 74, a: rnd(-0.1, 0.1), ally: true });
  }
  strips.push({ x: roadX(y) - s * half * 0.5, y, len: half - 8, life: 40, ally: true });
  say('BLOQUEIO MONTADO!');
  radio('cerco');
}
/* itens S, B e R; devolve falso se o item não é daqui */
function chargeTool(k) {
  if (k === 'S') {
    tools.spikes = Math.min(TOOL.maxSpikes, tools.spikes + 2);
    say('+ 2 SPIKES!');
  } else if (k === 'B') {
    tools.blocks = Math.min(TOOL.maxBlocks, tools.blocks + 1);
    say('+ 1 BLOQUEIO!');
  } else if (k === 'R') {
    tools.backup = 0;
    say('REFORÇO PRONTO!');
  } else return false;
  return true;
}
/* o que esta captura liberou */
function unlockAt(n) {
  const r = RESERVES.find((q) => q.at === n);
  if (n % 4 === 0) tools.blocks = Math.min(TOOL.maxBlocks, tools.blocks + 1);
  tools.spikes = Math.min(TOOL.maxSpikes, tools.spikes + (n % 2 ? 0 : 1));
  return r;
}
function updateAllies(dt, alive) {
  if (alive) tools.backup = Math.max(0, tools.backup - dt);
  const c = target();
  for (const a of allies) {
    a.life -= dt;
    a.stun -= dt;
    const leaving = a.life < 0 || !c,
      lead = c ? Math.min(Math.hypot(c.x - a.x, c.y - a.y) / 900, 0.5) : 0,
      gx = leaving && !c ? P.x + a.off * 2 : c.x + c.vx * lead + (Math.abs(c.y - a.y) > 160 ? a.off : 0),
      gy = leaving && !c ? P.y - 160 : c.y + c.vy * lead,
      diff = wrap(Math.atan2(gy - a.y, gx - a.x) - a.a),
      far = Math.hypot(gx - a.x, gy - a.y),
      top = (a.life < 0 ? 0.55 : 1) * Math.max(a.t.max, (c ? c.top : P.vmax) * (far > 380 ? 1.4 : 1.12));
    if (a.stun > 0) {
      a.a += 7 * dt * Math.min(a.stun, 1);
      drive(a, dt, 0, 0, 0, 0, 1);
    } else if (foot && far < 230) drive(a, dt, 0, 0, 0, 0, 7); // você está a pé: param em volta
    else drive(a, dt, clamp(diff * 3, -1, 1), a.t.acc * 1.7, top * (Math.abs(diff) > 1.6 ? 0.5 : 1), a.t.turn * 1.15, 6);
    if (a.t.spiker && c && a.y < c.y - 60) {
      a.dropT -= dt;
      if (a.dropT <= 0) {
        strips.push({ x: a.x, y: a.y + 50, len: 110, life: 8, ally: true });
        a.dropT = 5;
      }
    }
    for (const s of strips)
      if (!s.ally && a.stun <= 0 && segHit(a, s)) {
        a.stun = 1.4;
        sparks(a.x, a.y, 8);
      }
    hitProps(a);
    if (!foot) collide(P, a);
    if (c) {
      const h = collide(a, c);
      if (h > 60) c.hp -= h * 0.075 * a.t.dmg;
    }
  }
  for (let i = 0; i < allies.length; i++) for (let j = i + 1; j < allies.length; j++) collide(allies[i], allies[j]);
  allies = allies.filter((a) => a.life > -8 && !(a.life < 0 && !onScreen(a.x, a.y, 80)) && Math.abs(a.y - P.y) < 2400);
}
/* fugitivo contra spikes e viaturas do bloqueio */
function trapRunner(c) {
  for (const s of strips) {
    if (!s.ally || s.hit === c || !segHit(c, s)) continue;
    s.hit = c;
    c.hp -= 20 + c.max * 0.16;
    c.stun = 1.7;
    c.turbo = 0;
    sparks(c.x, c.y, 18);
    if (onScreen(c.x, c.y)) say('PNEU FURADO!');
    boom();
  }
  for (const u of units) {
    if (!u.ally) continue;
    const h = collide(c, u);
    if (h > 60) {
      c.hp -= h * 0.11;
      c.stun = Math.max(c.stun, 0.7);
      boom();
    }
  }
}

/* botões */
const press = (id, fn) =>
  $(id).addEventListener('pointerdown', (e) => {
    e.preventDefault();
    fn();
  });
press('bBackup', callBackup);
press('bSpikes', dropSpikes);
press('bBlock', setBlock);
const setBrake = (v) => {
  input.brake = v;
  $('bBrake').classList.toggle('on', v);
};
$('bBrake').addEventListener('pointerdown', (e) => {
  e.preventDefault();
  $('bBrake').setPointerCapture(e.pointerId);
  setBrake(true);
});
for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) $('bBrake').addEventListener(ev, () => setBrake(false));
addEventListener('keydown', (e) => {
  if (e.repeat || /INPUT/.test(e.target.tagName)) return;
  ({ 1: callBackup, 2: dropSpikes, 3: setBlock })[e.key]?.();
});
function drawTools() {
  if (!policeMode()) return;
  const wait = Math.ceil(tools.backup),
    label = (id, n) =>
      set(id, n, (e, v) => {
        e.querySelector('span').textContent = v;
        e.classList.toggle('off', v === 'x0' || /s$/.test(v));
      });
  label('bBackup', wait ? wait + 's' : 'PRONTO');
  label('bSpikes', 'x' + tools.spikes);
  label('bBlock', 'x' + tools.blocks);
  $('bBackup').style.setProperty('--fill', 100 - (100 * tools.backup) / backupEvery() + '%');
}
