/* ---------- registro dos comandos ----------
   Conta os toques e teclas da partida e anota o andamento a cada 10 segundos. Vai junto com o resultado,
   para saber se quem dirigiu foi uma pessoa. Não guarda onde a pessoa tocou nem nada dela */
let hands = null;
function resetHands() {
  hands = { ev: 0, fake: 0, pad: 0, free: 0, n: 0, sum: 0, sq: 0, turnAt: 0, side: 0, x: 0, y: 0, at: 0, line: [] };
}
for (const ev of ['pointerdown', 'pointermove', 'pointerup', 'keydown', 'keyup'])
  addEventListener(
    ev,
    (e) => {
      if (!hands || state !== 'play' || e.repeat) return;
      hands.at = performance.now();
      if (!e.isTrusted) hands.fake++;
      else if (ev !== 'pointerup' && ev !== 'keyup') hands.ev++;
    },
    true,
  );
function watchHands() {
  const q = hands;
  if (!q) return;
  if (pad.steering) q.pad++;
  /* o volante mudou sem ninguém tocar em nada */
  else if ((Math.abs(input.x - q.x) > 0.02 || Math.abs(input.y - q.y) > 0.02) && performance.now() - q.at > 300) q.free++;
  q.x = input.x;
  q.y = input.y;
  /* ritmo das trocas de lado: gente varia, relógio não */
  const x = input.x + input.side + (keys.r ? 1 : 0) - (keys.l ? 1 : 0),
    side = Math.abs(x) > 0.2 ? Math.sign(x) : 0;
  if (side && side !== q.side) {
    if (q.side && T - q.turnAt < 5) {
      const d = T - q.turnAt;
      q.n++;
      q.sum += d;
      q.sq += d * d;
    }
    q.side = side;
    q.turnAt = T;
  }
  if (T >= (q.line.length + 1) * 10) q.line.push([Math.floor(score), kills, got]);
}
function handsLog() {
  const q = hands;
  if (!q) return null;
  const mean = q.n ? q.sum / q.n : 0,
    cv = mean ? Math.sqrt(Math.max(0, q.sq / q.n - mean * mean)) / mean : 1;
  return { v: 1, ev: q.ev, fake: q.fake, pad: q.pad, free: q.free, n: q.n, cv: Math.round(cv * 100) / 100, web: Boolean(navigator.webdriver), line: q.line };
}
