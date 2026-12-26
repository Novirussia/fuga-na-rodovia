/* ---------- clima da região ----------
   A partida começa com o tempo que faz lá fora: chuva, neblina ou calor. O servidor descobre a região na hora
   e não guarda nada; aqui a resposta fica só na memória e some quando o jogo fecha */
let outside = null; // { sky, temp, at }
async function lookOutside() {
  if (outside && performance.now() - outside.at < 25 * 60000) return;
  try {
    const res = await fetch(RANKING.url + '/functions/v1/clima', {
        method: 'POST',
        headers: { apikey: RANKING.key, 'Content-Type': 'application/json' },
        body: '{}',
        signal: AbortSignal.timeout(20000),
      }),
      r = await res.json();
    outside = r.sky ? { sky: r.sky, temp: r.temp, at: performance.now() } : null;
  } catch (e) {
    /* sem internet o clima é sorteado */
  }
  if (state === 'menu') sky.melt = heat() * 0.6;
}
/* 0 até 26 graus; no máximo a partir de 34 */
const heat = () => (outside ? clamp((outside.temp - 26) / 8, 0, 1) : 0);
