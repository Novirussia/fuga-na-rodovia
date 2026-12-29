/* ---------- visual do carro ----------
   Cada item é comprado uma vez e serve em todos os carros. O preço que vale é o do servidor. */
const LOOKS = {
  cor: {
    title: 'Pintura',
    list: {
      azul: ['Azul', '#1f6bff', 20000],
      verde: ['Verde', '#23b455', 20000],
      amarelo: ['Amarelo', '#ffce1f', 20000],
      laranja: ['Laranja', '#ff7a14', 20000],
      rosa: ['Rosa', '#ff4fa0', 20000],
      branco: ['Branco', '#f2f4f7', 30000],
      preto: ['Preto', '#15171d', 45000],
      roxo: ['Roxo', '#7d2be0', 45000],
      cromo: ['Cromado', '#c3ccd8', 112500],
      ouro: ['Ouro', '#e0a100', 225000],
    },
  },
  faixa: {
    title: 'Faixas',
    list: {
      branco: ['Brancas', '#f6f8fb', 15000],
      preto: ['Pretas', '#11141a', 15000],
      vermelho: ['Vermelhas', '#e8261c', 15000],
      amarelo: ['Amarelas', '#ffd23f', 15000],
      azul: ['Azuis', '#1f8bff', 15000],
      ouro: ['Ouro', '#dba520', 75000],
    },
  },
  roda: {
    title: 'Rodas',
    list: {
      branco: ['Brancas', '#ffffff', 25000],
      preto: ['Pretas', '#23262d', 25000],
      vermelho: ['Vermelhas', '#ff3a2a', 35000],
      azul: ['Azuis', '#2f8bff', 35000],
      ouro: ['Ouro', '#ffc22e', 100000],
    },
  },
  neon: {
    title: 'Neon',
    list: {
      azul: ['Azul', '#22b8ff', 50000],
      vermelho: ['Vermelho', '#ff2a3c', 50000],
      verde: ['Verde', '#2dff7a', 50000],
      roxo: ['Roxo', '#a03cff', 50000],
      rosa: ['Rosa', '#ff4fd0', 50000],
      arcoiris: ['Arco-íris', 'arcoiris', 300000],
    },
  },
  fumaca: {
    title: 'Fumaça do drift',
    list: {
      vermelho: ['Vermelha', '#ff5a50', 30000],
      azul: ['Azul', '#4fb0ff', 30000],
      verde: ['Verde', '#5ee08a', 30000],
      rosa: ['Rosa', '#ff86cf', 30000],
      preto: ['Preta', '#23262d', 30000],
      arcoiris: ['Arco-íris', 'arcoiris', 200000],
    },
  },
};
/* cores originais de cada carro, trocadas na hora de montar o modelo */
const FACTORY = {
  classico: { cor: ['#e02a20', '#b81d16'], faixa: ['#fff6e6'] },
  azulao: { cor: ['#1757dc'], faixa: ['#f6f7f9'] },
  hatch: { cor: ['#35b85a'], faixa: ['#10141d'] },
  rally: { cor: ['#1f5fe0'], faixa: ['#ffd23f'] },
  muscle: { cor: ['#ff9d14'], faixa: ['#10141d'] },
  super: { cor: ['#12c3d8'] },
  picape: { cor: ['#4a505e', '#3b404c'], faixa: ['#e02a20'] },
  blindada: { cor: ['#5b6340', '#4c5436'] },
  hiper: { cor: ['#7d1fd6'] },
  dragao: { cor: ['#e8500f'] },
  monstro: { cor: ['#d81e68'] },
};
const lookColor = (kind, id) => (id && LOOKS[kind].list[id] ? LOOKS[kind].list[id][1] : null);
/* arco-íris: muda de cor com o tempo */
function shade(col, now = performance.now()) {
  if (col !== 'arcoiris') return col;
  const h = Math.floor((now / 90) % 36) / 6,
    f = (n) => {
      const k = (n + h) % 6;
      return Math.round(255 * (1 - 0.85 * clamp(Math.min(k, 4 - k), 0, 1)))
        .toString(16)
        .padStart(2, '0');
    };
  return '#' + f(5) + f(3) + f(1);
}
/* carros de evento têm modelo próprio e aceitam só neon e fumaça */
const paintable = (id) => id === 'moto' || Boolean(FACTORY[id]);
const customCache = new Map();
function customModel(id, look = {}) {
  if (id === 'moto') return motoModel(look);
  const base = CARS.find((c) => c.id === id).model;
  if (!paintable(id) || !(look.cor || look.faixa || look.roda)) return base;
  const key = [id, look.cor, look.faixa, look.roda].join();
  if (!customCache.has(key)) {
    const cor = lookColor('cor', look.cor),
      faixa = lookColor('faixa', look.faixa),
      own = FACTORY[id];
    paintSwap = {};
    if (cor) for (const c of own.cor) paintSwap[c] = cor;
    if (faixa && own.faixa) for (const c of own.faixa) paintSwap[c] = faixa;
    addStripe = faixa && !own.faixa ? faixa : null;
    const model = BUILD[id]();
    paintSwap = {};
    addStripe = null;
    const rim = lookColor('roda', look.roda);
    if (rim) {
      const metal = rgb('#a9b1bd').map((v) => v ** 2.2);
      model.rim = rgb(rim).map((v, i) => v ** 2.2 / metal[i]);
    }
    customCache.set(key, model);
  }
  return customCache.get(key);
}
/* só vale o que foi comprado */
function lookOf(car) {
  const wanted = (save.looks && save.looks[car]) || {},
    out = {};
  for (const kind in LOOKS) if (wanted[kind] && save.items.includes(kind + ':' + wanted[kind])) out[kind] = wanted[kind];
  return out;
}

/* ---------- aba "Visual" da loja ---------- */
let trial = null; // o que está sendo experimentado
function renderLooks(list, el) {
  const id = save.car,
    c = CARS.find((q) => q.id === id),
    now = lookOf(id);
  if (!trial || trial.car !== id) trial = { car: id, look: { ...now } };
  const look = trial.look,
    stage = el('div', 'stage', null, list),
    pic = el('canvas', '', null, stage),
    glow = lookColor('neon', look.neon),
    puff = lookColor('fumaca', look.fumaca);
  pic.width = 576;
  pic.height = 312;
  pic.getContext('2d').drawImage(carPhoto(c, look), 0, 0, 576, 312);
  const paint = (n, col) => {
    n.style.setProperty('--glow', col === 'arcoiris' ? '#ff4fd0' : col);
    if (col === 'arcoiris') n.classList.add('rainbow');
  };
  if (glow) paint(el('i', 'glow', null, stage), glow);
  if (puff) paint(el('i', 'puff', null, stage), puff);
  el('div', 'name', c.name, stage);
  if (!paintable(id)) el('p', 'info', 'Este carro especial aceita neon e fumaça. A pintura dele é única.', list);

  for (const kind in LOOKS) {
    if (!paintable(id) && kind !== 'neon' && kind !== 'fumaca') continue;
    const { title, list: options } = LOOKS[kind],
      box = el('div', 'item look', null, list),
      head = el('div', 'head', null, box),
      pick = look[kind],
      text = el('div', '', null, head);
    el('div', 'name', title, text);
    const has = !pick || save.items.includes(kind + ':' + pick);
    el('div', 'info', pick ? options[pick][0] + (has ? ' · já comprado' : ' · só prévia') : kind === 'neon' ? 'Sem neon' : 'Original', text);
    const used = now[kind] === pick,
      b = el('button', 'shop-btn', used ? 'Em uso' : has ? 'Usar' : cashFmt(options[pick][2]), head);
    b.disabled = used || (!has && save.money < options[pick][2]);
    b.onclick = () => (has ? wear(id, kind, pick) : buyLook(id, kind, pick));
    const row = el('div', 'swatches', null, box);
    for (const opt of [null, ...Object.keys(options)]) {
      const s = el('button', 'swatch', null, row),
        name = opt ? options[opt][0] : kind === 'neon' ? 'Sem neon' : 'Original';
      s.title = name;
      s.setAttribute('aria-label', name + (opt && !save.items.includes(kind + ':' + opt) ? ', ' + cashFmt(options[opt][2]) : ''));
      s.setAttribute('aria-pressed', String((opt || undefined) === pick));
      if (!opt) s.classList.add('none');
      else if (options[opt][1] === 'arcoiris') s.classList.add('rainbow');
      else s.style.background = options[opt][1];
      if (opt && !save.items.includes(kind + ':' + opt)) s.classList.add('locked');
      s.onclick = () => {
        look[kind] = opt || undefined;
        renderShop();
      };
    }
  }
}
function wear(car, kind, id) {
  save.looks = save.looks || {};
  save.looks[car] = { ...save.looks[car], [kind]: id };
  if (!id) delete save.looks[car][kind];
  notice = null;
  changed();
}
async function buyLook(car, kind, id) {
  if (buying) return;
  buying = true;
  const ok = await purchaseItem(kind + ':' + id);
  buying = false;
  if (ok) {
    wear(car, kind, id);
    notice = withReceipt({ title: LOOKS[kind].title + ': ' + LOOKS[kind].list[id][0], lines: ['Comprado uma vez, serve em todos os seus carros.'] });
    return changed();
  }
  notice = { title: 'A compra não foi feita.', lines: ['Confira a internet e tente de novo.'] };
  changed();
}
