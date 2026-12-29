/* ---------- garagem ---------- */
PLAYER.moto = {}; // o desenho vem de ze-model.js
const CARS = [
  {
    id: 'hatch',
    name: 'Hatch turbo',
    info: 'Pequeno e bom de curva',
    price: 100000,
    lim: 3,
    base: 15000,
    model: PLAYER.hatch,
    l: 44,
    w: 25,
    speed: 525,
    acc: 950,
    turn: 6.3,
    hp: 110,
    mass: 2.2,
  },
  {
    id: 'rally',
    name: 'Rali 4x4',
    info: 'Curvas fechadas',
    price: 380000,
    lim: 4,
    base: 38000,
    model: PLAYER.rally,
    l: 52,
    w: 27,
    speed: 585,
    acc: 1150,
    turn: 6.7,
    hp: 165,
    mass: 2.9,
  },
  {
    id: 'dragao',
    name: 'Dragão E9',
    info: 'Elétrico e forte. Acelera a mais, salta sem rampa e dirige sozinho por 20 segundos',
    price: 6000000,
    lim: 5,
    base: 500000,
    model: PLAYER.dragao,
    l: 60,
    w: 32,
    speed: 700,
    acc: 1550,
    turn: 6.8,
    hp: 340,
    mass: 4,
  },
  {
    id: 'hiper',
    name: 'Hipercarro',
    info: 'Velocidade extrema',
    price: 1600000,
    lim: 5,
    base: 120000,
    model: PLAYER.hiper,
    l: 56,
    w: 28,
    speed: 690,
    acc: 1300,
    turn: 6.4,
    hp: 170,
    mass: 2.8,
  },
  {
    id: 'monstro',
    name: 'Monster truck',
    info: 'Passa por cima de todo mundo',
    price: 2200000,
    lim: 5,
    base: 140000,
    model: PLAYER.monstro,
    l: 58,
    w: 36,
    speed: 590,
    acc: 1000,
    turn: 5.4,
    hp: 400,
    mass: 6,
  },
  {
    id: 'classico',
    name: 'Clássico',
    info: 'O carro de começo',
    price: 0,
    lim: 3,
    base: 6000,
    model: PLAYER.classico,
    l: 50,
    w: 25,
    speed: 500,
    acc: 850,
    turn: 5.6,
    hp: 100,
    mass: 2.4,
  },
  {
    id: 'muscle',
    name: 'Muscle V8',
    info: 'Mais forte e mais rápido',
    price: 220000,
    lim: 4,
    base: 25000,
    model: PLAYER.muscle,
    l: 54,
    w: 27,
    speed: 545,
    acc: 930,
    turn: 5.5,
    hp: 140,
    mass: 2.9,
  },
  {
    id: 'super',
    name: 'Superesportivo',
    info: 'O mais veloz, lataria média',
    price: 600000,
    lim: 5,
    base: 55000,
    model: PLAYER.super,
    l: 54,
    w: 27,
    speed: 620,
    acc: 1100,
    turn: 6.1,
    hp: 130,
    mass: 2.6,
  },
  {
    id: 'blindada',
    name: 'Picape blindada',
    info: 'Atirador na caçamba dispara sozinho contra a polícia',
    price: 2800000,
    lim: 5,
    base: 160000,
    model: PLAYER.blindada,
    l: 62,
    w: 34,
    speed: 585,
    acc: 1000,
    turn: 5.5,
    hp: 360,
    mass: 4.4,
  },
  {
    id: 'tahoe',
    name: 'Tahoe blindado',
    info: 'Carro de segurança privada: aguenta muita pancada e ainda responde bem',
    price: 1800000,
    lim: 5,
    base: 250000,
    model: PLAYER.tahoe,
    l: 64,
    w: 29,
    speed: 605,
    acc: 1080,
    turn: 5.8,
    hp: 350,
    mass: 4,
  },
  {
    id: 'suburban',
    name: 'Suburban blindado',
    info: 'O maior da segurança privada: a lataria mais forte da loja',
    price: 2500000,
    lim: 5,
    base: 350000,
    model: PLAYER.suburban,
    l: 70,
    w: 29,
    speed: 590,
    acc: 1010,
    turn: 5.3,
    hp: 440,
    mass: 4.7,
  },
  {
    id: 'moto',
    name: 'Moto de entrega',
    hidden: true, // guardada: ainda não foi para a loja
    info: 'Rápida e fina, passa em qualquer brecha. O Zé Nocaute dá soco em quem encosta e briga a pé sem arma',
    price: 130000,
    lim: 5,
    base: 18000,
    model: PLAYER.moto,
    l: 38,
    w: 15,
    speed: 665,
    acc: 1450,
    turn: 7.8,
    hp: 105,
    mass: 1.3,
  },
  {
    id: 'azulao',
    name: 'Azulão',
    hidden: true, // em teste: ainda não foi para a loja
    info: 'Compacto de aço com turbo. O goleiro defende tiro com a mão, acelera no café e o urubu busca gasolina. Solte os controles por 3 segundos: ele cochila e recupera lataria',
    price: 420000,
    lim: 5,
    base: 42000,
    model: null, // entra quando js/azulao-model.js carrega
    l: 52,
    w: 28,
    speed: 590,
    acc: 900,
    turn: 5.3,
    hp: 190,
    mass: 3.4,
  },
  {
    id: 'banana',
    name: 'Banana Fórmula',
    info: 'Voa baixo e gruda na curva, mas quebra fácil. A copiloto joga cascas nas viaturas',
    price: 3500000,
    hidden: true, // fora da loja por enquanto: só para quem já tem ou ganhou por código
    lim: 5,
    base: 400000,
    model: PLAYER.banana,
    l: 66,
    w: 32,
    speed: 740,
    acc: 1650,
    turn: 7.6,
    hp: 140,
    mass: 2.2,
  },
  {
    id: 'picape',
    name: 'Picape reforçada',
    info: 'Tanque de guerra: atropela viatura',
    price: 1000000,
    lim: 5,
    base: 85000,
    model: PLAYER.picape,
    l: 60,
    w: 32,
    speed: 570,
    acc: 920,
    turn: 5.2,
    hp: 260,
    mass: 4.5,
  },
].sort((a, b) => a.price - b.price);
/* preço e vitrine valem os do servidor: { carro: [preço, base das melhorias, à venda] } */
function shopCars(list) {
  for (const c of CARS) if (list[c.id]) [c.price, c.base] = list[c.id], (c.hidden = !list[c.id][2]);
  CARS.sort((a, b) => a.price - b.price);
}
const UPS = [
  ['motor', 'Motor', 'velocidade e arrancada'],
  ['res', 'Resistência', 'lataria'],
  ['dir', 'Direção', 'curvas'],
  ['pneu', 'Pneus', 'spikes duram menos'],
];
let save = { money: 0, car: 'classico', owned: { classico: {} }, items: [], badges: [], stats: {}, looks: {}, body: {} };
function loadSave() {
  try {
    const d = JSON.parse(localStorage.getItem('fuga-save'));
    if (!d || !d.owned) return;
    // carro de evento que saiu do ar: volta ao clássico sem perder o dinheiro
    const ok = d.owned[d.car] && CARS.some((c) => c.id === d.car);
    d.owned.classico = d.owned.classico || {};
    save = {
      money: +d.money || 0,
      car: ok ? d.car : 'classico',
      owned: d.owned,
      items: Array.isArray(d.items) ? d.items : [],
      badges: Array.isArray(d.badges) ? d.badges : [],
      stats: d.stats || {},
      looks: d.looks || {},
      body: d.body || {},
      hero: d.hero || {},
      ze: d.ze || {},
      troll: Boolean(d.troll),
    };
  } catch (e) {}
}
loadSave();
const persist = () => {
  try {
    localStorage.setItem('fuga-save', JSON.stringify(save));
  } catch (e) {}
};
const cashFmt = (v) => '$ ' + v.toLocaleString('pt-BR');
let earned = 0;
/* o ganho da fuga só entra na carteira quando o servidor confirma */
function earn(v) {
  earned += v;
}
function stats(c, u) {
  const n = (k) => Math.min(u[k] || 0, c.lim);
  return {
    vmax: c.speed * (1 + 0.04 * n('motor')),
    acc: c.acc * (1 + 0.07 * n('motor')),
    turn: c.turn * (1 + 0.05 * n('dir')),
    hp: Math.round(c.hp * (1 + 0.12 * n('res'))),
    flatT: 4 * (1 - 0.14 * n('pneu')),
  };
}
function myCar() {
  const c = CARS.find((c) => c.id === save.car);
  const look = lookOf(c.id);
  return { kind: c.id, model: customModel(c.id, look), look, l: c.l, w: c.w, mass: c.mass, ...stats(c, save.owned[c.id]) };
}
const num = (v, d = 0) => v.toLocaleString('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d });
const SHOW = {
  motor: [
    ['Velocidade máxima', (s) => num(s.vmax * 0.4) + ' km/h'],
    ['Arrancada', (s) => num(s.acc / 8.5) + ' pts'],
  ],
  res: [['Lataria', (s) => num(s.hp) + ' pts']],
  dir: [['Poder de curva', (s) => num(s.turn * 18) + ' pts']],
  pneu: [['Pneu furado dura', (s) => num(s.flatT, 1) + ' s']],
};
let notice = null;
let buying = false;
const withReceipt = (n) => ({ ...n, lines: [...n.lines, ...receiptLine()] });
/* tenta comprar no servidor; done() monta o aviso de sucesso */
async function checkout(car, up, done) {
  if (buying) return;
  buying = true;
  const ok = await purchase(car, up);
  buying = false;
  notice = ok ? withReceipt(done()) : { title: 'A compra não foi feita.', lines: ['Confira a internet e tente de novo.'] };
  changed();
}
const buyUpgrade = (c, u, key, label) => {
  const before = stats(c, u);
  return checkout(c.id, key, () => {
    const now = save.owned[c.id],
      after = stats(c, now);
    return {
      title: label + ' nível ' + now[key] + ' instalado no ' + c.name,
      lines: SHOW[key].map(([n, f]) => n + ': ' + f(before) + ' → ' + f(after)),
    };
  });
};
const buyCar = (c) =>
  checkout(c.id, null, () => {
    save.car = c.id;
    return {
      title: 'Você comprou o ' + c.name + '!',
      lines: [
        'Velocidade: ' + num(c.speed * 0.4) + ' km/h',
        'Lataria: ' + c.hp + ' pts',
        'Melhorias até o nível ' + c.lim,
      ],
    };
  });

/* foto de um modelo, tirada uma vez só */
const photos = new Map();
function photo(model, w = 288, h = 156, pose = {}) {
  const key = w + 'x' + h + (pose.plate ? plateText(savedName()) : '');
  if (!photos.has(model)) photos.set(model, {});
  const own = photos.get(model);
  return (own[key] ||= portrait(() => (model.draw || putVehicle)(model, 0, model.lift || 0, 0, model.side ?? 0.12, pose), w, h, model.far));
}
/* as fotos tiradas antes de a imagem da lataria chegar são refeitas */
skinReady.then(() => {
  for (const m of [PLAYER.tahoe, PLAYER.suburban]) photos.delete(m);
  if (typeof renderHome === 'function' && state === 'menu') renderHome();
  if (!$('shop').hidden) renderShop();
});
const carPhoto = (c, look = lookOf(c.id)) => photo(customModel(c.id, look), 288, 156, { plate: plateMesh(savedName()) });
let shopTab = 'carros';
function renderShop() {
  $('wallet').textContent = cashFmt(save.money);
  const list = $('list'),
    at = $('shop').scrollTop; // a página não sai do lugar ao comprar
  list.style.minHeight = list.offsetHeight + 'px';
  list.textContent = '';
  queueMicrotask(() => {
    list.style.minHeight = '';
    $('shop').scrollTop = at;
  });
  const el = (tag, cls, text, parent) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    parent.appendChild(e);
    return e;
  };
  if (notice) {
    const n = el('div', 'notice', null, list);
    el('b', '', notice.title, n);
    for (const t of notice.lines) el('div', '', t, n);
    n.setAttribute('role', 'status');
    /* some sozinho, ou ao tocar */
    const mine = notice,
      close = () => {
        if (notice === mine) notice = null;
        for (const e of document.querySelectorAll('#list .notice')) if (notice === null) e.remove();
      };
    n.onclick = close;
    mine.timer ||= setTimeout(close, 4500);
  }
  for (const b of document.querySelectorAll('#shopTabs button')) b.setAttribute('aria-selected', String(b.dataset.tab === shopTab));
  if (shopTab === 'visual') return renderLooks(list, el);
  if (shopTab === 'pessoa') return renderBody(list, el);
  const btn = (parent, label, off, fn) => {
    const b = el('button', 'shop-btn', label, parent);
    b.disabled = off;
    b.onclick = fn;
  };
  for (const c of CARS) {
    if (c.hidden && !save.owned[c.id]) continue;
    const u = save.owned[c.id],
      sel = save.car === c.id,
      box = el('div', 'item' + (sel ? ' sel' : ''), null, list),
      head = el('div', 'head', null, box);
    const pic = el('canvas', '', null, head);
    pic.width = 288;
    pic.height = 156;
    pic.getContext('2d').drawImage(carPhoto(c), 0, 0);
    const t = el('div', '', null, head);
    el('div', 'name', c.name, t);
    el('div', 'info', c.info, t);
    if (SKILLS[c.id]) el('div', 'info skill', '⚡ ' + SKILLS[c.id].name + ': ' + SKILLS[c.id].info, t);
    const now = stats(c, u || {});
    el('div', 'info', num(now.vmax * 0.4) + ' km/h · Lataria ' + now.hp, t);
    if (!u)
      btn(head, cashFmt(c.price), save.money < c.price, () => buyCar(c));
    else
      btn(head, sel ? 'Em uso' : 'Usar', sel, () => {
        save.car = c.id;
        notice = null;
        changed();
      });
    if (!u) {
      el('div', 'info', 'Aceita melhorias até o nível ' + c.lim, box);
      continue;
    }
    if (c.id === 'dragao') renderCarCode(box, el);
    const grid = el('div', 'up', null, box);
    for (const [key, label, desc] of UPS) {
      const n = Math.min(u[key] || 0, c.lim),
        price = c.base * (n + 1),
        t2 = el('div', '', null, grid);
      el('div', '', label + ' (' + desc + ')', t2);
      el('div', 'pips', '■'.repeat(n) + '□'.repeat(c.lim - n), t2);
      for (const [name, f] of SHOW[key])
        el(
          'div',
          'info',
          n >= c.lim
            ? name + ': ' + f(now)
            : name + ': ' + f(now) + ' → ' + f(stats(c, { ...u, [key]: n + 1 })),
          t2,
        );
      btn(grid, n >= c.lim ? 'Máximo' : cashFmt(price), n >= c.lim || save.money < price, () =>
        buyUpgrade(c, u, key, label),
      );
    }
  }
}
function changed() {
  persist();
  renderShop();
  if (state === 'menu') reset();
  beep(880, 0.1);
}
