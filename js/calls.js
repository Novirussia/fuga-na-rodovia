/* ---------- a central comenta a fuga ----------
   Observa a partida e puxa a fala certa. Cada assunto tem um descanso, para não virar falatório */
let callState = {};
function resetCalls() {
  callState = { rest: {}, away: 0, back: 0, out: false, clear: 0, minutes: 0, ring: false, ghost: false };
}
function callOnce(kind, rest = 1e9, data) {
  if (T < (callState.rest[kind] || 0)) return false;
  if (performance.now() < radioState.until && !URGENT.has(kind)) return false;
  callState.rest[kind] = T + rest;
  radio(kind, data);
  return true;
}
const MINUTES = [[60, 'um minuto'], [120, 'dois minutos'], [180, 'três minutos'], [300, 'cinco minutos'], [600, 'dez minutos']];
function updateCalls(dt) {
  if (policeMode() || foot || arrest || inTown(P)) return;
  const S = callState,
    side = Math.abs(P.x - roadX(P.y)) / (ROAD / 2);
  /* dentro e fora da rodovia */
  S.away = side > 1.5 ? S.away + dt : 0;
  S.back = side < 0.95 ? S.back + dt : 0;
  if (!S.out && S.away > 2.2) S.out = callOnce('saiu', 14) || S.out;
  if (S.out && S.back > 1.2) {
    S.out = false;
    callOnce('naPista', 14);
  }
  /* furou o bloqueio por terra (pelo ar quem fala é a rampa) */
  for (const s of strips)
    if (s.block && !s.told && (s.y - P.y) * (P.vy || -1) < 0 && Math.abs(s.y - P.y) < 260 && !P.air) {
      s.told = true;
      callOnce(side > 1 ? 'desviou' : 'passou', 5);
    }
  /* cerco apertado e fuga do cerco */
  if (bust > 0.55 && !S.ring) S.ring = callOnce('cercado', 18);
  if (S.ring && bust < 0.05) {
    S.ring = false;
    callOnce('escapuliu', 18);
  }
  /* ninguém por perto há um tempo */
  S.clear = T > 25 && !nsHere() && !(P.ghost > 0) && !cops.some((c) => Math.hypot(c.x - P.x, c.y - P.y) < 820) ? S.clear + dt : 0;
  if (S.clear > 5) callOnce('sumiu', 45);
  if (S.ghost && !(P.ghost > 0)) callOnce('achado', 5);
  S.ghost = P.ghost > 0;
  if (P.hp < P.max * 0.28 && P.hp > 0) callOnce('avariado', 70);
  if (kills >= 10) callOnce('dez');
  const m = MINUTES[S.minutes];
  if (m && T > m[0] && callOnce('minutos', 1, { name: m[1] })) S.minutes++;
  if (rounds.some((s) => !s.man)) callOnce('armado', 80);
}
