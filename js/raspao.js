/* ---------- raspão e sequência ----------
   Passar em alta velocidade colado numa viatura, sem encostar, dá um empurrão de nitro e um gole de gasolina.
   Emendar vários aumenta o empurrão. Destruir viaturas em sequência conserta um pouco a lataria.
   Nada disso dá pontos nem dinheiro */
const RASPAO = { side: 66, speed: 230, chain: 4.5, wait: 0.18, kills: 5 };
const skimBox = document.createElement('div');
skimBox.id = 'skim';
skimBox.hidden = true;
const skimText = skimBox.appendChild(document.createElement('b')),
  skimBar = skimBox.appendChild(document.createElement('i'));
$('msg').after(skimBox);
let skim = null;
function resetSkim() {
  skim = { n: 0, until: 0, wait: [], side: new WeakMap(), row: 0, rowAt: -99, kills, show: 0, best: 0 };
  skimBox.hidden = true;
}
function skimShow(text, seconds, hot) {
  skimText.textContent = text;
  skimBox.hidden = false;
  skimBox.className = hot ? 'hot' : '';
  skim.show = T + seconds;
  skim.span = seconds;
  if (!calmMotion.matches) skimBox.animate([{ transform: 'scale(1.35)' }, { transform: 'none' }], { duration: 180, easing: 'ease-out' });
}
function updateSkim(alive) {
  if (!skim || !alive || foot || policeMode()) {
    if (!skimBox.hidden) skimBox.hidden = true;
    return;
  }
  const ca = Math.cos(P.a),
    sa = Math.sin(P.a);
  for (const c of [...cops, ...units]) {
    const dx = c.x - P.x,
      dy = c.y - P.y,
      ahead = dx * ca + dy * sa,
      was = skim.side.get(c);
    skim.side.set(c, ahead);
    if (was === undefined || was > 0 === ahead > 0 || Math.abs(was - ahead) > 90) continue;
    if (P.air || P.ghost > 0 || c.stun > 0 || T - (c.skimAt ?? -9) < 2.5) continue;
    if (Math.abs(dy * ca - dx * sa) > RASPAO.side || Math.hypot(P.vx - (c.vx || 0), P.vy - (c.vy || 0)) < RASPAO.speed) continue;
    c.skimAt = T;
    skim.wait.push({ c, at: T });
  }
  /* espera um instante: se encostou logo depois, foi batida e não raspão */
  skim.wait = skim.wait.filter(({ c, at }) => {
    if (T - (c.rubAt ?? -9) < 0.4) {
      skim.n = 0;
      return false;
    }
    if (T - at < RASPAO.wait) return true;
    skim.n = T < skim.until ? skim.n + 1 : 1;
    skim.until = T + RASPAO.chain;
    skim.best = Math.max(skim.best, skim.n);
    P.nitro = Math.max(P.nitro, Math.min(0.5 + 0.3 * skim.n, 2));
    P.fuel = Math.min(100, P.fuel + 2);
    skimShow(skim.n > 1 ? 'RASPÃO x' + skim.n : 'RASPÃO!', RASPAO.chain, skim.n > 2);
    whoosh();
    beep(520 + 90 * Math.min(skim.n, 6), 0.09, 0, 0.04, 'triangle');
    return false;
  });
  if (kills > skim.kills) {
    skim.row = (T - skim.rowAt < RASPAO.kills ? skim.row : 0) + kills - skim.kills;
    skim.rowAt = T;
    if (skim.row > 1) {
      P.hp = Math.min(P.max, P.hp + P.max * 0.03 * Math.min(skim.row, 4));
      skimShow(skim.row === 2 ? 'DUPLA!' : skim.row === 3 ? 'TRIPLA!' : 'SEQUÊNCIA x' + skim.row, 2, true);
    }
  }
  skim.kills = kills;
  if (skimBox.hidden) return;
  if (T > skim.show) skimBox.hidden = true;
  else skimBar.style.transform = `scaleX(${clamp((skim.show - T) / skim.span, 0, 1).toFixed(3)})`;
}
