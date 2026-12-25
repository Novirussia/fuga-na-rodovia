/* ---------- atributos do personagem ----------
   Valem na fuga a pé. O preço e o nível que valem são os do servidor */
const WEAPONS = [
  null,
  { name: 'Pistola', damage: 11, rate: 0.34, ammo: 18, spread: 0.05 },
  { name: 'Submetralhadora', damage: 9, rate: 0.11, ammo: 50, spread: 0.1 },
  { name: 'Fuzil', damage: 17, rate: 0.13, ammo: 70, spread: 0.05 },
];
const BODY = {
  velocidade: { title: 'Velocidade', prices: [15000, 30000, 60000, 120000], show: (n) => num(15.2 * (1 + 0.065 * n), 1) + ' km/h' },
  folego: { title: 'Condicionamento', prices: [12000, 25000, 50000, 100000], show: (n) => 'corre ' + num(3.3 * (1 + 0.35 * n), 1) + ' s sem parar' },
  colete: { title: 'Colete à prova de balas', prices: [20000, 45000, 90000, 180000], show: (n) => (n ? 'segura ' + 15 * n + '% do dano' : 'sem colete') },
  arma: { title: 'Arma', prices: [40000, 120000, 280000], show: (n) => (n ? WEAPONS[n].name + ', ' + WEAPONS[n].ammo + ' tiros' : 'desarmado') },
};
const bodyLevel = (k) => clamp(Math.floor((save.body && save.body[k]) || 0), 0, BODY[k].prices.length);
const vestMesh = new Mesh((m) => {
  turn(m, [[1.6, 0, 2, 2.6], ...grow([[1.7, 0, 1.92, 2.5], ...CHEST.slice(2, 5), [8, -0.05, 2, 2.7]], 0.62, 0.45), [8.2, -0.05, 2, 2.6]], '#3b4030', { mat: SATIN, n: 20, sq: 0.8 });
  for (const z of [-1.75, 0, 1.75]) {
    m.box(3, 2.5, z, 1.1, 2, 1.45, '#24281d', SATIN, 0.92, 0.95);
    m.box(3.1, 4.1, z, 1.15, 0.5, 1.55, '#2f3426', SATIN);
  }
});
const gunMeshes = [
  null,
  pistolMesh,
  new Mesh((m) => {
    m.box(1.4, 0.3, 0, 6.4, 1.6, 1.1, '#1d2129', PAINT);
    m.box(0.6, -1.6, 0, 1.1, 2.2, 0.8, '#14171d', SATIN);
    m.box(2.6, -2.6, 0, 1.1, 3.2, 0.8, '#2a2e38', SATIN);
  }),
  new Mesh((m) => {
    m.box(1.4, 0.3, 0, 8, 1.6, 1.1, '#3a2a1c', SATIN);
    m.rod([5, 0.9, 0], [11, 0.9, 0], 0.4, '#1d2129', PAINT, 6);
    m.box(-4, -0.4, 0, 3.4, 2, 1, '#3a2a1c', SATIN);
    m.rod([2.6, 0, 0], [3.8, -3.6, 0], 0.8, '#1d2129', SATIN, 5);
    m.box(1.4, 1.9, 0, 3, 0.8, 0.7, '#14171d', SATIN);
  }),
];
/* arma: mira sozinha no policial mais perto enquanto o botão está apertado */
function updateWeapon(dt, alive) {
  P.fireT = (P.fireT || 0) - dt;
  const w = WEAPONS[bodyLevel('arma')];
  P.aimAt = null;
  if (!w || !alive || !(input.fire || keys.x) || foot.ammo <= 0) return;
  const o = officers.reduce((m, q) => {
    const d = Math.hypot(q.x - P.x, q.y - P.y);
    return d < 330 && !q.down && (!m || d < m.d) ? { q, d } : m;
  }, null);
  if (!o) return;
  P.aimAt = o.q;
  if (P.fireT > 0) return;
  P.fireT = w.rate;
  foot.ammo--;
  const a = Math.atan2(o.q.y - P.y, o.q.x - P.x) + rnd(-w.spread, w.spread),
    x = P.x + Math.cos(a) * 13,
    y = P.y + Math.sin(a) * 13;
  rounds.push({ x, y, vx: Math.cos(a) * 800, vy: Math.sin(a) * 800, life: 0.45, man: true, damage: w.damage });
  part(3, x, y, 0, 0, 0.06, 7);
  gunshot(P);
  if (foot.ammo <= 0) say('ACABOU A MUNIÇÃO!');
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
  say('POLICIAL FORA DE COMBATE! + 60');
}

/* ---------- aba "Personagem" da loja ---------- */
let heroShots = {};
function renderBody(list, el) {
  const stage = el('div', 'stage', null, list),
    pic = el('canvas', '', null, stage),
    key = bodyLevel('colete') > 0 ? 'c' + bodyLevel('arma') : 'n' + bodyLevel('arma');
  heroShots[key] ||= portrait(() => putHero(0, -8.2, 0, 0.62, bodyLevel('arma') ? POSES.aim : POSES.idle, { s: 1.12 }), 288, 300);
  pic.width = 576;
  pic.height = 600;
  pic.className = 'tall';
  pic.getContext('2d').drawImage(heroShots[key], 0, 0, 576, 600);
  el('div', 'name', 'Seu personagem', stage);
  el('p', 'info', 'Quando a gasolina acaba, ele desce do carro e foge a pé. Estes atributos valem nessa hora.', list);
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
/* fugitivo com o equipamento que comprou */
function putHero(x, y, z, a, q, o = {}) {
  putPerson(CAST.fugitive, x, y, z, a, q, { ...o, vest: bodyLevel('colete') > 0 && vestMesh, ...(!o.held && q.ur > 1.2 && q.ur < 1.6 && bodyLevel('arma') ? { held: gunMeshes[bodyLevel('arma')], heldAt: 0.2 } : {}) });
}
$('bFire').addEventListener('pointerdown', (e) => {
  e.preventDefault();
  $('bFire').setPointerCapture(e.pointerId);
  input.fire = true;
});
for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) $('bFire').addEventListener(ev, () => (input.fire = false));
