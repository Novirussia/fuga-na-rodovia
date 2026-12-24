/* ---------- garagem ---------- */
const muscleSprite = sprite(68, 42, (x) => {
  const l = 54,
    w = 27;
  body(x, l, w, ['#9a5a00', '#ffb224'], 0.85);
  x.fillStyle = '#10141d';
  for (const s of [-6, 1]) {
    x.fillRect(6, s, 20, 5);
    x.fillRect(-26, s, 10, 5);
  }
  glass(x, l, w);
  rr(x, -11, -9.5, 13, 19, 3, sheen(x, w, ['#c47c00', '#ffc24a']));
  rr(x, 9, -4, 10, 8, 2, '#2a2e38');
  rr(x, -28, -13, 5, 26, 1, '#10141d');
  lights(x, l, w);
});
const superSprite = sprite(68, 42, (x) => {
  const l = 54,
    w = 27;
  body(x, l, w, ['#055a66', '#19d3e6'], 0.35);
  path(x, [25, 0, 9, -8, 9, 8], '#08323a');
  glass(x, l, w);
  rr(x, -9, -7, 10, 14, 5, '#0d2530');
  x.fillStyle = '#0d2530';
  for (const s of [-11, 7]) {
    x.fillRect(-22, s, 12, 4);
  }
  rr(x, -29, -15, 6, 30, 2, '#10141d');
  rr(x, -28, -14, 2, 28, 1, '#19d3e6');
  lights(x, l, w);
});
const truckSprite = sprite(74, 50, (x) => {
  const l = 60,
    w = 32;
  body(x, l, w, ['#1b1d22', '#4a4f5c'], 0.9);
  rr(x, -28, -13, 23, 26, 3, '#15171c');
  x.fillStyle = '#343945';
  for (let i = -25; i < -8; i += 5) x.fillRect(i, -11, 2, 22);
  glass(x, l, w);
  rr(x, -10, -11, 13, 22, 3, '#5b6170');
  rr(x, 28, -14, 5, 28, 2, '#c9ced8');
  x.fillStyle = '#ff3b30';
  x.fillRect(8, -2, 18, 4);
  lights(x, l, w);
});
const hatchSprite = sprite(60, 40, (x) => {
  body(x, 44, 25, ['#1f6b2e', '#4fd16a'], 0.8);
  glass(x, 44, 25);
  rr(x, -13, -9, 16, 18, 4, sheen(x, 25, ['#2a8a3c', '#6fe088']));
  rr(x, -23, -11, 4, 22, 1, '#10141d');
  lights(x, 44, 25);
});
const rallySprite = sprite(68, 44, (x) => {
  body(x, 52, 27, ['#0b3a8a', '#2f74ff'], 0.7);
  x.fillStyle = '#ffd23f';
  x.fillRect(-20, -12, 34, 4);
  x.fillRect(-20, 8, 34, 4);
  glass(x, 52, 27);
  rr(x, -10, -9, 13, 18, 3, '#f4f5f7');
  for (const s of [-6, 0, 6]) rr(x, 20, s - 2, 4, 4, 2, '#fff4b8');
  rr(x, -28, -14, 6, 28, 2, '#ffd23f');
  lights(x, 52, 27);
});
const hyperSprite = sprite(70, 44, (x) => {
  body(x, 56, 28, ['#3b0a66', '#a43cff'], 0.25);
  path(x, [26, 0, 6, -10, 6, 10], '#1a0730');
  glass(x, 56, 28);
  rr(x, -9, -7, 10, 14, 5, '#12061f');
  x.fillStyle = '#19e6ff';
  for (const s of [-12, 10]) x.fillRect(-20, s, 30, 2);
  rr(x, -30, -16, 6, 32, 2, '#12061f');
  lights(x, 56, 28);
});
const monsterSprite = sprite(82, 62, (x) => {
  for (const a of [-25, 13]) for (const b of [-24, 13]) rr(x, a, b, 18, 11, 4, '#07080a');
  body(x, 58, 30, ['#7a0c3d', '#e0246f'], 0.9);
  glass(x, 58, 30);
  rr(x, -10, -11, 13, 22, 3, '#b0185a');
  rr(x, -27, -11, 14, 22, 2, '#15171c');
  rr(x, 28, -15, 6, 30, 2, '#c9ced8');
  lights(x, 58, 30);
});
const CARS = [
  {
    id: 'hatch',
    name: 'Hatch turbo',
    info: 'Pequeno e bom de curva',
    price: 40000,
    lim: 3,
    base: 7000,
    sp: hatchSprite,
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
    price: 180000,
    lim: 4,
    base: 18000,
    sp: rallySprite,
    l: 52,
    w: 27,
    speed: 585,
    acc: 1150,
    turn: 6.7,
    hp: 165,
    mass: 2.9,
  },
  {
    id: 'hiper',
    name: 'Hipercarro',
    info: 'Velocidade extrema',
    price: 750000,
    lim: 5,
    base: 55000,
    sp: hyperSprite,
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
    price: 1000000,
    lim: 5,
    base: 70000,
    sp: monsterSprite,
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
    base: 3000,
    sp: redSprite,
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
    price: 100000,
    lim: 4,
    base: 12000,
    sp: muscleSprite,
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
    price: 250000,
    lim: 5,
    base: 25000,
    sp: superSprite,
    l: 54,
    w: 27,
    speed: 620,
    acc: 1100,
    turn: 6.1,
    hp: 130,
    mass: 2.6,
  },
  {
    id: 'picape',
    name: 'Picape blindada',
    info: 'Tanque de guerra: atropela viatura',
    price: 500000,
    lim: 5,
    base: 40000,
    sp: truckSprite,
    l: 60,
    w: 32,
    speed: 570,
    acc: 920,
    turn: 5.2,
    hp: 260,
    mass: 4.5,
  },
].sort((a, b) => a.price - b.price);
const UPS = [
  ['motor', 'Motor', 'velocidade e arrancada'],
  ['res', 'Resistência', 'lataria'],
  ['dir', 'Direção', 'curvas'],
  ['pneu', 'Pneus', 'spikes duram menos'],
];
let save = { money: 0, car: 'classico', owned: { classico: {} } };
function loadSave() {
  try {
    const d = JSON.parse(localStorage.getItem('fuga-save'));
    if (!d || !d.owned) return;
    // carro de evento que saiu do ar: volta ao clássico sem perder o dinheiro
    const ok = d.owned[d.car] && CARS.some((c) => c.id === d.car);
    d.owned.classico = d.owned.classico || {};
    save = { money: +d.money || 0, car: ok ? d.car : 'classico', owned: d.owned };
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
function earn(v) {
  save.money += v;
  earned += v;
  persist();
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
  return { sp: c.sp, l: c.l, w: c.w, mass: c.mass, ...stats(c, save.owned[c.id]) };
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
function buy(c, u, key, label, price) {
  const before = stats(c, u);
  save.money -= price;
  u[key] = (u[key] || 0) + 1;
  const after = stats(c, u);
  notice = {
    title: label + ' nível ' + u[key] + ' instalado no ' + c.name,
    lines: SHOW[key].map(([n, f]) => n + ': ' + f(before) + ' → ' + f(after)),
  };
  changed();
}

function renderShop() {
  $('wallet').textContent = cashFmt(save.money);
  const list = $('list');
  list.textContent = '';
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
  }
  const btn = (parent, label, off, fn) => {
    const b = el('button', 'shop-btn', label, parent);
    b.disabled = off;
    b.onclick = fn;
  };
  for (const c of CARS) {
    const u = save.owned[c.id],
      sel = save.car === c.id,
      box = el('div', 'item' + (sel ? ' sel' : ''), null, list),
      head = el('div', 'head', null, box);
    const pic = el('canvas', '', null, head);
    pic.width = 288;
    pic.height = 156;
    const x = pic.getContext('2d'),
      k = Math.min(3.6, 280 / c.sp.w);
    x.drawImage(c.sp, 144 - (c.sp.w * k) / 2, 78 - (c.sp.h * k) / 2, c.sp.w * k, c.sp.h * k);
    const t = el('div', '', null, head);
    el('div', 'name', c.name, t);
    el('div', 'info', c.info, t);
    const now = stats(c, u || {});
    el('div', 'info', num(now.vmax * 0.4) + ' km/h · Lataria ' + now.hp, t);
    if (!u)
      btn(head, cashFmt(c.price), save.money < c.price, () => {
        save.money -= c.price;
        save.owned[c.id] = {};
        save.car = c.id;
        notice = {
          title: 'Você comprou o ' + c.name + '!',
          lines: [
            'Velocidade: ' + num(c.speed * 0.4) + ' km/h',
            'Lataria: ' + c.hp + ' pts',
            'Melhorias até o nível ' + c.lim,
          ],
        };
        changed();
      });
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
        buy(c, u, key, label, price),
      );
    }
  }
}
function changed() {
  persist();
  renderShop();
  $('shop').scrollTop = notice ? 0 : $('shop').scrollTop;
  if (state === 'menu') reset();
  beep(880, 0.1);
}
