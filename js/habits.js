/* ---------- a polícia aprende ----------
   Guarda só no aparelho alguns hábitos de quem joga e usa isso para escolher onde se posicionar.
   As medidas mais novas pesam mais, então mudar de estilo confunde a polícia de novo */
const HABIT_KEY = 'fuga-habitos',
  HABIT_LIMIT = 0.7; // nunca acerta sempre: 3 em cada 10 vezes ela chuta
const freshHabits = () => ({ right: 0.5, dodges: 0, lanes: [0.05, 0.3, 0.3, 0.3, 0.05], time: 0, exits: [0, 0], blocks: 0 });
let habits = freshHabits(),
  habitSaveT = 0,
  habitTalkT = 0;
const share = (v) => typeof v === 'number' && v >= 0 && v <= 1;
try {
  const h = JSON.parse(localStorage.getItem(HABIT_KEY));
  if (h && share(h.right) && h.lanes?.length === 5 && h.lanes.every(share) && h.exits?.length === 2 && h.exits.every(share) && [h.dodges, h.time, h.blocks].every((v) => v >= 0)) habits = h;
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
  const road = habits.lanes.slice(1, 4),
    top = Math.max(...road);
  return habits.time > 60 && top > 0.45 ? road.indexOf(top) + 1 : 0;
}
const recall = (what) => (Math.random() < HABIT_LIMIT ? what() : 0);
function habitRadio(kind) {
  if (T < habitTalkT || performance.now() < radioState.until) return;
  habitTalkT = T + 35;
  radio(kind);
}
const sideName = (s) => (s > 0 ? 'direita' : 'esquerda');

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
}
function updateHabits(dt) {
  if (P.air || Math.hypot(P.vx, P.vy) < 150) return;
  const side = across();
  if (Math.abs(side) < 3) {
    const zone = side < -1 ? 0 : side < -0.33 ? 1 : side < 0.33 ? 2 : side < 1 ? 3 : 4,
      k = dt / 45;
    habits.lanes = habits.lanes.map((v, i) => v + ((i === zone ? 1 : 0) - v) * k);
    habits.time = Math.min(habits.time + dt, 9999);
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

/* o que a polícia já descobriu, em Opções */
function renderHabits() {
  const known = [],
    s = favorite(),
    e = favoriteExit(),
    l = favoriteLane();
  if (s) known.push('desvia mais para a ' + sideName(s) + ' (' + Math.round((s > 0 ? habits.right : 1 - habits.right) * 100) + '% das vezes)');
  if (e) known.push('fura bloqueio pelo acostamento da ' + sideName(e));
  if (l) known.push(l === 2 ? 'anda quase sempre no meio da pista' : 'anda quase sempre na ' + sideName(l - 2) + ' da pista');
  $('habitText').textContent = known.length ? 'Ela já percebeu que você ' + known.join('; ') + '.' : 'Ela ainda não descobriu seus hábitos. Continue jogando.';
  $('forget').hidden = !habits.time;
}
$('forget').onclick = () => {
  habits = freshHabits();
  saveHabits();
  renderHabits();
};
