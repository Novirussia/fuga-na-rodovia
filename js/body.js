/* ---------- atributos do personagem ----------
   Valem na fuga a pé. O preço e o nível que valem são os do servidor */
const WEAPONS = [
  null,
  { name: 'Pistola', damage: 17, rate: 0.24, ammo: 36, mag: 9, drop: 3, reload: 0.85, spread: 0.035, kick: 0.3, pitch: 1.15 },
  { name: 'Submetralhadora', damage: 10, rate: 0.085, ammo: 100, mag: 30, drop: 3, reload: 1.3, spread: 0.075, kick: 0.11, pitch: 1.35 },
  { name: 'Fuzil', damage: 20, rate: 0.12, ammo: 125, mag: 25, drop: 0, reload: 1.7, spread: 0.04, kick: 0.17, pitch: 0.9 },
];
const BODY = {
  velocidade: { title: 'Velocidade', prices: [15000, 30000, 60000, 120000], show: (n) => num(15.2 * (1 + 0.065 * n), 1) + ' km/h' },
  folego: { title: 'Condicionamento', prices: [12000, 25000, 50000, 100000], show: (n) => 'corre ' + num(3.3 * (1 + 0.35 * n), 1) + ' s sem parar' },
  colete: { title: 'Colete à prova de balas', prices: [20000, 45000, 90000, 180000], show: (n) => (n ? 'segura ' + 15 * n + '% do dano' : 'sem colete') },
  arma: { title: 'Arma', prices: [40000, 120000, 280000], show: (n) => (n ? WEAPONS[n].name + ', ' + WEAPONS[n].ammo + ' tiros' : 'desarmado') },
  espada: { title: 'Espada', prices: [90000], show: (n) => (n ? 'derruba de perto, rebate balas e não gasta munição' : 'sem espada') },
};
const bodyLevel = (k) => clamp(Math.floor((save.body && save.body[k]) || 0), 0, BODY[k].prices.length);
const vestMesh = new Mesh((m) => {
  turn(m, [[1.6, 0, 2, 2.6], ...grow([[1.7, 0, 1.92, 2.5], ...CHEST.slice(2, 5), [8, -0.05, 2, 2.7]], 0.62, 0.45), [8.2, -0.05, 2, 2.6]], '#3b4030', { mat: SATIN, n: 20, sq: 0.8 });
  for (const z of [-1.75, 0, 1.75]) {
    m.box(3, 2.5, z, 1.1, 2, 1.45, '#24281d', SATIN, 0.92, 0.95);
    m.box(3.1, 4.1, z, 1.15, 0.5, 1.55, '#2f3426', SATIN);
  }
});
/* ---------- tiro ----------
   Segure o botão: ele trava no alvo mais perigoso, atira na cadência da arma e recarrega sozinho.
   Parado acerta mais; rajada longa espalha. Sem policial por perto, mira nas viaturas */
const AIM = { reach: 390, cars: 300, speed: 1080, crit: 0.14 };
function pickTarget() {
  const way = Math.hypot(input.x, input.y) > 0.3 ? Math.atan2(input.y, input.x) : P.a,
    worst = (list, reach, extra) =>
      list.reduce((m, q) => {
        const dx = q.x - P.x,
          dy = q.y - P.y,
          d = Math.hypot(dx, dy);
        if (d > reach || extra(q)) return m;
        const v = d + 45 * Math.abs(wrap(Math.atan2(dy, dx) - way)) - (q === P.aimAt ? 70 : 0) - (q.aim > 0 || q.burst > 0 ? 60 : 0);
        return !m || v < m.v ? { q, v } : m;
      }, null);
  return worst(officers, AIM.reach, (o) => o.down || o.leave) || worst([...cops, ...units], AIM.cars, (c) => c.ally || c.hp <= 0);
}
function click(f, delay = 0) {
  beep(f, 0.035, delay, 0.05, 'square');
}
function startReload(w) {
  if (P.reloadT > 0 || foot.mag >= w.mag || foot.ammo <= foot.mag) return;
  P.reloadT = w.reload;
  click(420);
  click(300, w.reload * 0.45);
  click(620, w.reload * 0.9);
}
function updateWeapon(dt, alive) {
  P.fireT = (P.fireT || 0) - dt;
  P.kick = (P.kick || 0) * Math.exp(-16 * dt);
  P.bloom = Math.max(0, (P.bloom || 0) - dt * 1.7);
  P.muzzle = Math.max(0, (P.muzzle || 0) - dt);
  const w = WEAPONS[bodyLevel('arma')],
    pressed = alive && (input.fire || keys.x);
  if (!w || !alive) return (P.aimAt = null);
  foot.mag ??= Math.min(w.mag, foot.ammo);
  if (P.reloadT > 0) {
    P.reloadT -= dt;
    if (P.reloadT <= 0) foot.mag = Math.min(w.mag, foot.ammo);
  }
  if (!pressed || foot.ammo <= 0 || P.swingT > 0 || swordTurn()) {
    P.aimAt = null;
    if (foot.mag < w.mag * 0.34) startReload(w);
    return;
  }
  const t = pickTarget();
  P.aimAt = t && t.q;
  if (foot.mag <= 0) return startReload(w);
  if (!t || P.fireT > 0 || P.reloadT > 0) return;
  const q = t.q,
    reach = HOLD[bodyLevel('arma')].reach,
    fly = Math.hypot(q.x - P.x, q.y - P.y) / AIM.speed,
    line = Math.atan2(q.y + q.vy * fly - P.y, q.x + q.vx * fly - P.x);
  if (Math.abs(wrap(line - P.a)) > 0.7) return; // ainda está virando
  P.fireT = w.rate;
  foot.mag--;
  foot.ammo--;
  const loose = w.spread * (0.45 + P.bloom * 1.7 + (Math.hypot(P.vx, P.vy) > 60 ? 0.6 : 0)),
    a = line + rnd(-loose, loose),
    ca = Math.cos(a),
    sa = Math.sin(a),
    x = P.x + ca * reach,
    y = P.y + sa * reach,
    crit = Math.random() < AIM.crit;
  P.bloom = Math.min(1, P.bloom + w.kick);
  P.kick = Math.min(1, P.kick + 0.75);
  P.muzzle = 0.05;
  rounds.push({ x, y, vx: ca * AIM.speed, vy: sa * AIM.speed, life: 0.38, man: true, crit, damage: w.damage * (crit ? 2 : 1) });
  part(3, x + ca * 3, y + sa * 3, ca * 60, sa * 60, 0.05, 8);
  part(3, x + ca * 9, y + sa * 9, ca * 90, sa * 90, 0.04, 5);
  part(0, x, y, ca * 26, sa * 26, 0.35, 3.4, '#c9ced8');
  part(1, P.x + ca * 6, P.y + sa * 6, -sa * rnd(60, 110), ca * rnd(60, 110), 0.4, 1.3, '#f0c04a'); // cápsula
  if (AC && !muted && shotSound !== undefined) playAt(shotSound, P.x, P.y, 0.24, w.pitch * rnd(0.95, 1.05));
  else gunshot(P);
  if (foot.ammo <= 0) say(hasSword() ? 'SEM MUNIÇÃO: use a espada!' : 'ACABOU A MUNIÇÃO!');
  else if (foot.mag <= 0) startReload(w);
}
/* bala do personagem: para no primeiro policial ou viatura do caminho */
function manRound(s, ox, oy) {
  const dx = s.x - ox,
    dy = s.y - oy,
    len = dx * dx + dy * dy || 1,
    miss = (q) => {
      const t = clamp(((q.x - ox) * dx + (q.y - oy) * dy) / len, 0, 1);
      return Math.hypot(ox + dx * t - q.x, oy + dy * t - q.y);
    },
    o = officers.find((q) => !q.down && miss(q) < 13);
  if (suspect) {
    if (miss(suspect) < 13) {
      s.life = 0;
      hitSuspect(s);
    }
    return;
  }
  if (o) {
    s.life = 0;
    const v = Math.hypot(s.vx, s.vy);
    o.vx += (s.vx / v) * 70;
    o.vy += (s.vy / v) * 70;
    o.burst = 0;
    o.cool = Math.max(o.cool, 0.5);
    sparks(o.x, o.y, s.crit ? 8 : 3);
    P.hitT = 0.14;
    if (s.crit) say('TIRO CERTEIRO!');
    return hitOfficer(o, s.damage);
  }
  const c = [...cops, ...units].find((q) => !q.ally && miss(q) < q.w * 0.6);
  if (!c) return;
  s.life = 0;
  c.hp -= s.damage * 0.55;
  c.flash = 0.05;
  P.hitT = 0.14;
  sparks(s.x, s.y, 4);
  if (AC && !muted && Math.random() < 0.5) bulletHit();
}
/* mira no alvo, vida dele e pente */
function drawAim() {
  if (!foot || arrest) return;
  P.hitT = Math.max(0, (P.hitT || 0) - 1 / 60);
  const q = P.aimAt;
  if (q) {
    const p = project(q.x, groundAt(q.x, q.y) + 14, q.y),
      r = (q.t ? 30 : 17) + (P.bloom || 0) * 9,
      col = P.hitT > 0 ? '#ffffff' : P.reloadT > 0 ? '#ffb224' : '#ff4438';
    g.strokeStyle = col;
    g.lineWidth = 2.6;
    g.beginPath();
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      g.moveTo(p.x + a * r, p.y + b * (r - 7));
      g.lineTo(p.x + a * r, p.y + b * r);
      g.lineTo(p.x + a * (r - 7), p.y + b * r);
    }
    if (P.hitT > 0) for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) (g.moveTo(p.x + a * 5, p.y + b * 5), g.lineTo(p.x + a * 10, p.y + b * 10));
    g.stroke();
    if (!q.t) {
      const full = q === suspect ? SERVICE.life : q.tac ? 60 : 34;
      g.fillStyle = '#0009';
      g.fillRect(p.x - 16, p.y - r - 9, 32, 5);
      g.fillStyle = '#ff5b4a';
      g.fillRect(p.x - 15, p.y - r - 8, 30 * clamp((q.life ?? full) / full, 0, 1), 3);
    }
  }
  const w = foot.cop ? SERVICE : WEAPONS[bodyLevel('arma')];
  if (!w || !(P.reloadT > 0)) return;
  const me = project(P.x, 30, P.y);
  g.lineWidth = 4;
  g.strokeStyle = '#0008';
  g.beginPath();
  g.arc(me.x, me.y - 14, 12, 0, TAU);
  g.stroke();
  g.strokeStyle = '#ffb224';
  g.beginPath();
  g.arc(me.x, me.y - 14, 12, -Math.PI / 2, -Math.PI / 2 + TAU * (1 - P.reloadT / w.reload));
  g.stroke();
}
/* policial atingido cai e sai da perseguição */
function hitOfficer(o, damage) {
  o.life = (o.life ?? (o.tac ? 60 : 34)) - damage;
  o.flash = 0.08;
  o.aim = 0;
  if (o.life > 0) return;
  o.down = 4;
  o.vx = o.vy = 0;
  score += 60;
  const w = foot && WEAPONS[bodyLevel('arma')];
  if (w) foot.ammo += w.drop; // munição que ele deixou cair
  say('POLICIAL FORA DE COMBATE! + 60');
}

/* ---------- aba "Personagem" da loja ---------- */
function renderBody(list, el) {
  renderHero(list, el);
  if (zeTime()) el('p', 'info', 'Este é o piloto da moto. A pé ele luta no soco: armas e espada não valem com ele, e a polícia também não atira. Para editar o outro personagem, use um carro.', list);
  else el('p', 'info', 'Quando a gasolina acaba, ele desce do carro e foge a pé. Estes atributos valem nessa hora.', list);
  for (const k in BODY) {
    const { title, prices, show } = BODY[k],
      n = bodyLevel(k),
      full = n >= prices.length,
      box = el('div', 'item', null, list),
      row = el('div', 'up', null, box),
      text = el('div', '', null, row);
    el('b', '', title, text);
    el('div', 'pips', '■'.repeat(n) + '□'.repeat(prices.length - n), text);
    el('div', 'info', full ? show(n) : show(n) + ' → ' + show(n + 1), text);
    const b = el('button', 'shop-btn', full ? 'Máximo' : cashFmt(prices[n]), row);
    b.disabled = full || save.money < prices[n];
    b.onclick = () => buyBody(k);
  }
}
async function buyBody(k) {
  if (buying) return;
  buying = true;
  const ok = await purchaseBody(k);
  buying = false;
  notice = ok
    ? withReceipt({ title: BODY[k].title + ' nível ' + bodyLevel(k), lines: [BODY[k].show(bodyLevel(k))] })
    : { title: 'A compra não foi feita.', lines: ['Confira a internet e tente de novo.'] };
  changed();
}
/* fugitivo com a aparência escolhida e o colete, se tiver */
function putHero(x, y, z, a, q, o = {}) {
  if (foot && foot.car && foot.car.kind === 'moto') return putZe(x, y, z, a, q, o);
  if (foot && foot.car && foot.car.kind === 'azulao') return putPerson(GOLEIRO, x, y, z, a, q, { ...o, vest: null });
  putPerson(heroPerson(), x, y, z, a, q, { ...o, vest: bodyLevel('colete') > 0 && vestMesh });
}
$('bFire').addEventListener('pointerdown', (e) => {
  e.preventDefault();
  $('bFire').setPointerCapture(e.pointerId);
  input.fire = true;
});
for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) $('bFire').addEventListener(ev, () => (input.fire = false));
