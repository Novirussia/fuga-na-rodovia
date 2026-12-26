/* ---------- modo polícia: troca de tiros ----------
   Se o suspeito atira, a viatura e o reforço revidam sozinhos, e a central libera mais viaturas */
const FIRE = { reach: 450, speed: 1150, burst: 3, gap: 0.11, rest: 1.1, allyRest: 1.7, damage: 2.2, person: 7, maxAllies: 7, backupEvery: 7 };
const hostile = () => [...runners.filter((c) => c.fired && !c.caught), ...(suspect && suspect.fired && !suspect.held && !(suspect.stun > 0) ? [suspect] : [])];
const underFire = () => policeMode() && hostile().length > 0;
const backupEvery = () => (underFire() ? FIRE.backupEvery : TOOL.backupEvery);
/* chamado a cada tiro do suspeito; só o primeiro conta */
function openedFire(c) {
  if (c.fired || !policeMode() || state !== 'play') return;
  c.fired = true;
  tools.backup = 0;
  say('ELE ATIROU! Revidando. Reforço liberado');
  radio('armado');
}
function returnFire(dt, alive) {
  if (!policeMode()) return;
  const foes = alive ? hostile() : [];
  for (const c of [foot ? foot.car : P, ...allies]) {
    c.lawT = (c.lawT ?? rnd(0.2, 0.7)) - dt;
    if (c.lawT > 0 || !foes.length || c.stun > 0) continue;
    const t = foes.reduce((m, q) => (Math.hypot(q.x - c.x, q.y - c.y) < Math.hypot(m.x - c.x, m.y - c.y) ? q : m)),
      d = Math.hypot(t.x - c.x, t.y - c.y);
    if (d > FIRE.reach) continue;
    c.lawN = (c.lawN || 0) + 1;
    c.lawT = c.lawN % FIRE.burst ? FIRE.gap : c.ally ? FIRE.allyRest * rnd(0.8, 1.3) : FIRE.rest;
    const fly = d / FIRE.speed,
      a = Math.atan2(t.y + t.vy * fly - c.y, t.x + t.vx * fly - c.x) + rnd(-0.05, 0.05),
      x = c.x + Math.cos(a) * 24,
      y = c.y + Math.sin(a) * 24;
    rounds.push({ x, y, vx: Math.cos(a) * FIRE.speed, vy: Math.sin(a) * FIRE.speed, life: 0.42, law: true });
    part(3, x, y, c.vx, c.vy, 0.06, 10);
    gunshot(c);
  }
}
function lawRound(s, ox, oy) {
  const dx = s.x - ox,
    dy = s.y - oy,
    len = dx * dx + dy * dy || 1,
    miss = (q) => {
      const t = clamp(((q.x - ox) * dx + (q.y - oy) * dy) / len, 0, 1);
      return Math.hypot(ox + dx * t - q.x, oy + dy * t - q.y);
    },
    c = runners.find((q) => !q.caught && miss(q) < q.w * 0.62);
  if (c) {
    s.life = 0;
    c.hp -= FIRE.damage;
    c.flash = 0.05;
    return sparks(s.x, s.y, 3);
  }
  if (suspect && suspect.shown && miss(suspect) < 12) {
    s.life = 0;
    hitSuspect({ damage: FIRE.person });
  }
}
