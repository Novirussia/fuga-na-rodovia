/* ---------- a polícia aprende ----------
   Guarda só no aparelho alguns hábitos de quem joga e usa isso para escolher onde se posicionar.
   As medidas mais novas pesam mais, então mudar de estilo confunde a polícia de novo */
const HABIT_KEY = 'fuga-habitos',
  HABIT_LIMIT = 0.7; // nunca acerta sempre: 3 em cada 10 vezes ela chuta
const freshHabits = () => ({ right: 0.5, dodges: 0, lanes: [0.05, 0.3, 0.3, 0.3, 0.05], time: 0, exits: [0, 0], blocks: 0, loss: { batida: 0, tiro: 0, cerco: 0, gasolina: 0 }, runs: 0, attack: 0.35, want: {} });
let habits = freshHabits(),
  habitSaveT = 0,
  habitTalkT = 0;
const share = (v) => typeof v === 'number' && v >= 0 && v <= 1;
try {
  const h = JSON.parse(localStorage.getItem(HABIT_KEY));
  if (h && share(h.right) && h.lanes?.length === 5 && h.lanes.every(share) && h.exits?.length === 2 && h.exits.every(share) && [h.dodges, h.time, h.blocks].every((v) => v >= 0)) {
    const base = freshHabits();
    habits = { ...base, ...h };
    if (!share(habits.attack) || !(habits.runs >= 0) || !Object.keys(base.loss).every((k) => share((habits.loss || {})[k]))) Object.assign(habits, { loss: base.loss, runs: 0, attack: base.attack });
    if (typeof habits.want !== 'object' || !habits.want || !Object.values(habits.want).every((w) => Array.isArray(w) && share(w[0]) && w[1] >= 0)) habits.want = {};
  }
} catch (e) {}
function saveHabits() {
  try {
    localStorage.setItem(HABIT_KEY, JSON.stringify(habits));
  } catch (e) {}
}
/* sentido da viagem: direita e esquerda são sempre as de quem dirige */
const travel = () => (P.vy > 0 ? -1 : 1);
/* -1 e 1 são as bordas da pista; passou disso, é acostamento */
const across = () => ((P.x - roadX(P.y)) / (ROAD / 2)) * travel();

/* lado para onde ele mais desvia: 1 direita, -1 esquerda, 0 quando ainda não dá para saber */
function favorite() {
  if (smart() && war.side) return war.side;
  if (habits.dodges < 6 || Math.abs(habits.right - 0.5) < 0.1) return 0;
  return habits.right > 0.5 ? 1 : -1;
}
/* acostamento por onde ele costuma furar o bloqueio */
function favoriteExit() {
  const i = habits.exits[1] > habits.exits[0] ? 1 : 0;
  return habits.blocks >= 2 && habits.exits[i] > 0.4 ? (i ? 1 : -1) : 0;
}
/* faixa onde ele mais anda, de 1 a 3 (só dentro da pista) */
function favoriteLane() {
  if (smart()) return topOf(war.know.lanes.slice(1, 4)) + 1;
  const road = habits.lanes.slice(1, 4),
    top = Math.max(...road);
  return habits.time > 60 && top > 0.45 ? road.indexOf(top) + 1 : 0;
}
const recall = (what) => (Math.random() < (smart() ? 0.9 : HABIT_LIMIT) ? what() : 0);
function habitRadio(kind) {
  if (T < habitTalkT || performance.now() < radioState.until) return;
  habitTalkT = T + 35;
  radio(kind);
}

function learn(threat, side) {
  const v = Math.hypot(P.vx, P.vy),
    ahead = ((threat.x - P.x) * P.vx + (threat.y - P.y) * P.vy) / v;
  if (threat.studied || Math.hypot(threat.x - P.x, threat.y - P.y) > 1100) return;
  if (threat.from === undefined) {
    if (ahead > 60 && ahead < 620) threat.from = side;
    return;
  }
  if (ahead > 0) return;
  threat.studied = true;
  const moved = side - threat.from;
  if (Math.abs(moved) < 0.12) return;
  habits.right += ((moved > 0 ? 1 : 0) - habits.right) * 0.12;
  habits.dodges = Math.min(habits.dodges + 1, 999);
  war.know.dodge[moved > 0 ? 1 : 0]++;
}
function updateHabits(dt) {
  watchBoxes();
  if (P.air || Math.hypot(P.vx, P.vy) < 150) return;
  const side = across();
  if (Math.abs(side) < 3) {
    const zone = side < -1 ? 0 : side < -0.33 ? 1 : side < 0.33 ? 2 : side < 1 ? 3 : 4,
      k = dt / 45;
    habits.lanes = habits.lanes.map((v, i) => v + ((i === zone ? 1 : 0) - v) * k);
    habits.time = Math.min(habits.time + dt, 9999);
    war.know.lanes[zone] += dt;
    for (const c of cops) if (c.lane) learn(c, side);
    for (const s of strips) {
      if (s.owner || s.ally) continue;
      const before = s.studied;
      if (!s.block) learn(s, side);
      else if (!before && s.from === undefined) learn(s, side);
      else if (!before && (s.y - P.y) * P.vy < 0) {
        /* furou o bloqueio: por onde? */
        s.studied = true;
        const out = side < -1 ? 0 : side > 1 ? 1 : -1;
        habits.exits = habits.exits.map((v, i) => v + ((i === out ? 1 : 0) - v) * 0.35);
        habits.blocks = Math.min(habits.blocks + 1, 999);
      }
    }
  }
  if ((habitSaveT -= dt) < 0) {
    habitSaveT = 8;
    saveHabits();
  }
}

/* ---------- estilo de jogo ----------
   Como ele costuma perder, se ataca ou só foge, e que item ele não resiste. No começo de cada partida
   a polícia escolhe no máximo UMA dessas informações para usar: muda quem vem, não quantos vêm */
const WANTS = { N: 'nitro', E: 'escudo', '+': 'reparo', $: 'malote', P: 'pulso', O: 'óleo', G: 'gasolina' };
let plan = null,
  damage = { batida: 0, tiro: 0 },
  ranDry = false;
function learnWant(k, took) {
  if (!WANTS[k]) return;
  const w = (habits.want[k] ||= [0.4, 0]);
  w[0] += ((took ? 1 : 0) - w[0]) * 0.18;
  w[1] = Math.min(w[1] + 1, 999);
  if (took) war.know.want[k] = (war.know.want[k] || 0) + 1;
}
/* item que ficou para trás sem ele ir buscar também ensina */
function watchBoxes() {
  for (const o of boxes) {
    const d = Math.hypot(o.x - P.x, o.y - P.y);
    if (!o.noticed) o.noticed = d < 620;
    else if (!o.missed && d > 260 && (o.x - P.x) * P.vx + (o.y - P.y) * P.vy < 0) {
      o.missed = true;
      learnWant(o.k, false);
    }
  }
}
function favoriteItem() {
  const all = Object.entries(habits.want).filter(([k, w]) => WANTS[k] && w[1] >= 5);
  if (all.length < 3) return null;
  const mean = all.reduce((s, [, w]) => s + w[0], 0) / all.length,
    [k, w] = all.reduce((a, b) => (b[1][0] > a[1][0] ? b : a));
  return w[0] > 0.5 && w[0] > mean + 0.12 ? k : null;
}
function learnRun(why) {
  if (policeMode() || T < 12 || (typeof dev !== 'undefined' && dev.cheated)) return;
  const cause = ranDry && foot ? 'gasolina' : /destru/.test(why) ? (damage.tiro > damage.batida ? 'tiro' : 'batida') : 'cerco';
  for (const k in habits.loss) habits.loss[k] += ((k === cause ? 1 : 0) - habits.loss[k]) * 0.25;
  habits.attack += (clamp(kills / (T / 60) / 8, 0, 1) - habits.attack) * 0.25;
  habits.runs = Math.min(habits.runs + 1, 999);
  saveHabits();
}
function makePlan() {
  plan = null;
  damage = { batida: 0, tiro: 0 };
  ranDry = false;
  if (policeMode() || habits.runs < 3 || Math.random() > HABIT_LIMIT) return;
  const ideas = [],
    type = (test, say_) => ideas.push({ types: TYPES.filter(test), say: say_ }),
    [cause, much] = Object.entries(habits.loss).reduce((a, b) => (b[1] > a[1] ? b : a)),
    item = favoriteItem();
  if (much > 0.42) {
    if (cause === 'batida') type((t) => t.ram || t.mass >= 2, 'tatica');
    if (cause === 'tiro') type((t) => t.gun, 'tatica');
    if (cause === 'cerco') type((t) => t.max >= 470, 'tatica');
    if (cause === 'gasolina') ideas.push({ item: 'G', say: 'vigia' });
  }
  if (habits.attack > 0.6) type((t) => t.mass >= 2, 'batedor');
  if (habits.attack < 0.2) type((t) => t.max >= 470, 'corredor');
  if (item) ideas.push({ item, say: 'vigia' });
  plan = ideas[(Math.random() * ideas.length) | 0] || null;
}
/* parte das viaturas segue o plano; o resto continua sorteado */
function plannedType(avail) {
  if (!plan || !plan.types || Math.random() > 0.35) return null;
  const list = avail.filter((t) => plan.types.includes(t));
  if (!list.length) return null;
  if (T > 12) tellPlan();
  return list[(Math.random() * list.length) | 0];
}
/* a viatura do acostamento pode esperar ao lado do item preferido, sempre fora da tela */
function guardedBox() {
  if (!plan || !plan.item || Math.random() > HABIT_LIMIT) return null;
  const o = boxes.find((b) => b.k === plan.item && (b.y - P.y) * P.vy > 0 && Math.abs(b.y - P.y) > 500 && !onScreen(b.x, b.y, 40) && Math.abs(b.x - roadX(b.y)) < ROAD / 2);
  if (o) tellPlan();
  return o;
}
function tellPlan() {
  if (plan.told || performance.now() < radioState.until) return;
  plan.told = true;
  radio(plan.say, { name: WANTS[plan.item] });
}
