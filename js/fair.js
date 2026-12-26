/* ---------- jogo limpo ----------
   Percebe quando alguém mexe nos números da partida pelo lado de fora. Quem decide o que fazer é o servidor */
let fair = null;
const FIXED = ['max', 'vmax', 'acc', 'turn', 'mass', 'flatT'];
function resetFair() {
  fair = { car: P, was: FIXED.map((k) => P[k]), score: 0, earned: 0, time: 0, broken: false };
}
function watchFair(dt) {
  if (!fair || fair.broken || (typeof dev !== 'undefined' && dev.cheated)) return;
  const jump = 12000 + 300 * kills,
    cash = 15 * 450 * (1 + T / 90) + 60 * kills + 5000;
  if (
    score - fair.score > jump ||
    earned - fair.earned > cash ||
    T - fair.time > dt + 0.01 ||
    P.hp > P.max + 0.5 ||
    P.fuel > 100.5 ||
    P.nitro > 10.5 ||
    P.shield > 11.5 ||
    P.ghost > 14.5 ||
    (!policeMode() && P === fair.car && FIXED.some((k, i) => P[k] !== fair.was[i]))
  )
    fair.broken = true;
  fair.score = score;
  fair.earned = earned;
  fair.time = T;
}

/* ---------- castigo de quem trapaceia ----------
   Quando o servidor marca o aparelho, toda partida vira palhaçada e nada entra no ranking */
const clown = { at: 0, slip: 0 };
const JOKES = ['OLHA O TRAPACEIRO!', 'CAMPEÃO DE MENTIRINHA', 'CADÊ O HABILIDOSO?', 'HACKER DE FIM DE SEMANA', 'NEM ASSIM?', 'SEU RECORDE: ZERO'];
function resetClown() {
  clown.at = 2.5;
  clown.slip = 16;
  if (save.troll && P.look && !policeMode()) {
    P.look = { ...P.look, cor: 'rosa', fumaca: 'rosa', neon: 'rosa' };
    P.model = customModel(save.car, P.look);
  }
}
const sadHorn = () => [392, 370, 349, 311].forEach((f, i) => beep(f, i === 3 ? 0.7 : 0.24, i * 0.27, 0.05, 'sawtooth'));
function updateClown() {
  if (!save.troll) return;
  if (T > clown.at) {
    clown.at = T + rnd(11, 16);
    radioState.until = 0;
    radio('trapaca');
    say(JOKES[(Math.random() * JOKES.length) | 0]);
    sadHorn();
    for (let i = 0; i < 24; i++) part(1, P.x, P.y, rnd(-260, 260), rnd(-260, 260), rnd(0.5, 1), 3, ['#ff4fa0', '#ffd23f', '#38d9ff', '#43d17a'][i % 4]);
  }
  if (T > clown.slip && !foot && !P.air) {
    clown.slip = T + rnd(20, 28);
    P.slip = 0.9;
    say('ESCORREGOU NA BANANA!');
  }
}
function drawClown(px, py, now) {
  if (!save.troll || state === 'menu' || arrest) return;
  const q = project(px, 60, py),
    y = q.y - 16 + Math.sin(now / 180) * 5;
  g.save();
  g.translate(q.x, y);
  g.rotate(Math.sin(now / 260) * 0.08);
  g.font = '30px system-ui,sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('🤡', 0, -22);
  g.font = '700 15px system-ui,sans-serif';
  g.lineWidth = 5;
  g.lineJoin = 'round';
  g.strokeStyle = '#fff';
  g.fillStyle = '#e0157a';
  g.strokeText('TRAPACEIRO', 0, 4);
  g.fillText('TRAPACEIRO', 0, 4);
  g.restore();
}

/* ---------- pausa ---------- */
let paused = false;
function setPause(on) {
  if (on && (state !== 'play' || arrest || paused)) return;
  if (!on && !paused) return;
  paused = on;
  $('pause').hidden = !on;
  release();
  setD(false);
  setBrake(false);
  input.fire = false;
  for (const k in keys) keys[k] = false;
  if (AC) AC[on ? 'suspend' : 'resume']();
  if (!on) return;
  const risk = leaving();
  $('pauseInfo').textContent = policeMode() ? '' : risk ? 'Com a polícia por perto, sair agora conta como rendição: você perde 50% do dinheiro da partida.' : 'Sem polícia por perto, você pode sair e ficar com todo o dinheiro da partida.';
  $('resume').focus();
}
/* sair com a polícia em cima não pode ser jeito de escapar da prisão */
const leaving = () => !policeMode() && canSurrender();
function forfeit() {
  if (!leaving()) return;
  const keep = Math.floor(earned / 2);
  lostCash = earned - keep;
  earned = keep;
}
$('bPause').onclick = () => {
  setPause(true);
  $('bPause').blur();
};
$('resume').onclick = () => setPause(false);
$('quit').onclick = () => {
  setPause(false);
  forfeit();
  over('Você saiu da partida');
};
addEventListener('keydown', (e) => {
  if (!/^(p|escape)$/i.test(e.key) || /INPUT/.test(e.target.tagName) || state !== 'play' || e.repeat) return;
  e.preventDefault();
  setPause(!paused);
});
document.addEventListener('visibilitychange', () => document.hidden && setPause(true));
