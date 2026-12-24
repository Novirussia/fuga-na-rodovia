/* ---------- especial de Natal ----------
   Tudo do evento fica nesta pasta. Para desligar, tire as duas linhas de natal/ do index.html. */

/* mapa: Polo Norte */
Object.assign(BIOMES[0], { name: 'Polo Norte', ground: '#e8f1f8', speck: '#c9dcea', edge: '#ffffff', road: '#657183' });
Object.assign(BIOMES[1], { name: 'Bosque de Natal', ground: '#d5e6ee', speck: '#b8d0de', edge: '#f2f8fc', road: '#586576' });
Object.assign(BIOMES[2], { name: 'Vila do Papai Noel', ground: '#8795b8', speck: '#7886aa', edge: '#c8d3ea', road: '#3c455c', dark: 0.24 });
Object.assign(BIOMES[3], { name: 'Geleiras', ground: '#d3eaf5', speck: '#aed3e8', edge: '#e9f7ff', road: '#5d738a' });
BIOMES.forEach((b, i) => {
  GROUND[i] = tile(b.ground, b.speck, '#ffffff', i === 0);
  ASPHALT[i] = tile(b.road, '#0000002e', '#ffffff30');
});
const drift_ = [
  blob(10, '#c9dae6', 12, 0.8, 2, '#fff'),
  blob(5, '#8fc3dd', 8, 0.85, 3, '#d8f2ff'),
  blob(4, '#2f6255', 10, 0.45, 4),
];
DECO.fill(drift_);

/* enfeites do cenário */
const gift = (col, ribbon, label) =>
  sprite(48, 48, (x) => {
    rr(x, -18, -14, 36, 34, 5, '#10141d');
    rr(x, -16, -12, 32, 30, 3, col);
    x.fillStyle = ribbon;
    x.fillRect(-3.5, -12, 7, 30);
    x.fillRect(-16, -0.5, 32, 7);
    rr(x, -17, -15, 34, 8, 2, col);
    x.fillStyle = ribbon;
    x.fillRect(-3.5, -15, 7, 8);
    for (const s of [-1, 1]) {
      x.beginPath();
      x.ellipse(s * 7, -18, 8, 4.5, s * 0.45, 0, TAU);
      x.fill();
    }
    circ0(x, 0, -16, 3.5, '#ffd23f');
    if (label) {
      circ0(x, 0, 4, 10, '#fff');
      x.fillStyle = '#10141d';
      x.font = '15px Impact,"Arial Black",sans-serif';
      x.textAlign = 'center';
      x.textBaseline = 'middle';
      x.fillText(label, 0, 5);
    }
  });

/* caixas de item viram presentes (a letra continua mostrando o que tem dentro) */
for (const k in ITEMS)
  if (k !== 'G') boxSprite[k] = gift(ITEMS[k], k === '$' || k === 'O' || k === 'P' ? '#d8252f' : '#fff', k);
const gasCan = boxSprite.G;
boxSprite.G = sprite(48, 48, (x) => {
  x.drawImage(gasCan, -24, -24, 48, 48);
  for (const s of [-1, 1]) path(x, [0, -14, s * 11, -21, s * 11, -8], '#2faf5f');
  circ0(x, 0, -14, 4, '#ffd23f');
});

const LIGHTS = ['#ff4438', '#ffd23f', '#54c8ff', '#63e08a'];
function xmasTree(x, y, kx, ky, sc, n) {
  const h = 85 * sc,
    set = L.snowpine;
  g.globalAlpha = 0.25;
  img(set[0], x + h * 0.32, y + h * 0.26, 0, sc);
  g.globalAlpha = 1;
  for (let i = 0; i < set.length; i++) {
    const q = (h * i) / (set.length - 1);
    img(set[i], x + kx * q, y + ky * q - q * 0.12, 0, sc);
  }
  const blink = (performance.now() / 420) | 0;
  for (let i = 0; i < 9; i++) {
    const f = i / 9,
      a = i * 2.4 + n * 7,
      r = 24 * (1 - f) * sc,
      q = h * f;
    circ(g, x + kx * q + Math.cos(a) * r, y + ky * q - q * 0.12 + Math.sin(a) * r, 3 * sc, LIGHTS[(i + blink) % 4]);
  }
  const tx = x + kx * h,
    ty = y + ky * h - h * 0.12;
  g.fillStyle = '#ffd23f';
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5 - Math.PI / 2,
      r = (i % 2 ? 4 : 10) * sc;
    g.lineTo(tx + Math.cos(a) * r, ty + Math.sin(a) * r);
  }
  g.fill();
}
function snowman(x, y, kx, ky, sc) {
  circ(g, x + 9, y + 9, 13 * sc, '#0003');
  circ(g, x, y, 14 * sc, '#f7fbff');
  circ(g, x + kx * 20, y + ky * 20 - 8 * sc, 10 * sc, '#fff');
  const hx = x + kx * 40,
    hy = y + ky * 40 - 16 * sc;
  circ(g, hx, hy, 8 * sc, '#fff');
  circ(g, hx - 3 * sc, hy, 1.5 * sc, '#10141d');
  circ(g, hx + 3 * sc, hy, 1.5 * sc, '#10141d');
  pole(hx, hy + 2 * sc, hx, hy + 9 * sc, 3 * sc, '#ff8a1f');
  pole(hx - 8 * sc, hy - 5 * sc, hx + 8 * sc, hy - 5 * sc, 4 * sc, '#d8252f');
  pole(hx, hy - 7 * sc, hx, hy - 12 * sc, 9 * sc, '#d8252f');
}
const giftPile = [gift('#d8252f', '#ffd23f'), gift('#1f8a4c', '#fff'), gift('#2f74ff', '#ffd23f')];
const basicProp = prop3d;
prop3d = function (o) {
  const { x, y, sc } = o,
    kx = (x - camX) * 0.0023,
    ky = (y - camY) * 0.0016;
  if (o.b === 2) {
    if (o.t) {
      // poste com pisca-pisca
      basicProp(o);
      const blink = (performance.now() / 300) | 0;
      for (let i = 1; i < 6; i++)
        circ(g, x + kx * i * 12 + (i % 2 ? 5 : -5), y + ky * i * 12, 3, LIGHTS[(i + blink) % 4]);
      return;
    }
    // casa de madeira com telhado coberto de neve
    const s = 38 * sc,
      h = 50 + o.v * 80,
      lx = kx * h,
      ly = ky * h,
      wall = ['#9c3b33', '#7a4a2e', '#2f6b4a', '#8a2f45'][(o.v * 40) & 3];
    g.fillStyle = '#0004';
    g.fillRect(x - s + 14, y - s + 18, s * 2, s * 2);
    if (lx > 0) face(x - s, y - s, x - s, y + s, lx, ly, wall, '#ffd977aa');
    else face(x + s, y - s, x + s, y + s, lx, ly, wall, '#ffd977aa');
    if (ly > 0) face(x - s, y - s, x + s, y - s, lx, ly, wall, '#ffd977aa');
    else face(x - s, y + s, x + s, y + s, lx, ly, wall, '#ffd977aa');
    const rx = x + lx,
      ry = y + ly;
    g.fillStyle = '#fff';
    g.fillRect(rx - s - 4, ry - s - 4, s * 2 + 8, s + 4);
    g.fillStyle = '#dbe8f4';
    g.fillRect(rx - s - 4, ry, s * 2 + 8, s + 4);
    pole(rx - s - 4, ry, rx + s + 4, ry, 3, '#b3c8dd');
    g.fillStyle = '#6b3a2a';
    g.fillRect(rx + s * 0.35, ry - s * 0.65, s * 0.35, s * 0.35);
    for (let i = 0; i < 7; i++) circ(g, rx - s + (i * s) / 3, ry + s + 3, 2.6, LIGHTS[i % 4]);
    return;
  }
  if (o.b === 0 && o.t) return snowman(x, y, kx, ky, sc);
  if (o.b === 0) {
    g.globalAlpha = 0.25;
    img(giftPile[0], x + 14, y + 14, 0, sc * 1.1);
    g.globalAlpha = 1;
    const i = (o.v * 97) | 0;
    img(giftPile[i % 3], x, y, o.v - 0.5, sc * 1.2);
    img(giftPile[(i + 1) % 3], x + kx * 34, y + ky * 34 - 8, 0.5 - o.v, sc * 0.8);
    return;
  }
  if (o.b === 1) return xmasTree(x, y, kx, ky, sc, o.v);
  basicProp(o);
};

/* trenó do Papai Noel: visto de cima, aponta para a direita */
function reindeer(x, px, py, nose) {
  for (const s of [-1, 1]) {
    pole_(x, px - 6, py + s * 3, px - 9, py + s * 8, 2.2, '#4a2e18');
    pole_(x, px + 5, py + s * 3, px + 9, py + s * 8, 2.2, '#4a2e18');
    pole_(x, px + 9, py, px + 12, py + s * 8, 1.6, '#d9b98a');
    pole_(x, px + 11, py + s * 5, px + 15, py + s * 7, 1.4, '#d9b98a');
  }
  x.fillStyle = '#8a5a30';
  x.beginPath();
  x.ellipse(px - 1, py, 10, 5.5, 0, 0, TAU);
  x.fill();
  circ0(x, px + 9, py, 4.2, '#a06d3c');
  circ0(x, px + 13, py, 2, nose);
}
function pole_(x, x1, y1, x2, y2, w, col) {
  x.strokeStyle = col;
  x.lineWidth = w;
  x.lineCap = 'round';
  x.beginPath();
  x.moveTo(x1, y1);
  x.lineTo(x2, y2);
  x.stroke();
}
const sleighSprite = sprite(96, 46, (x) => {
  for (const s of [-1, 1]) {
    pole_(x, -44, s * 17, -6, s * 17, 3.5, '#ffd23f');
    pole_(x, -6, s * 17, 0, s * 12, 3.5, '#ffd23f');
    pole_(x, -6, s * 8, 34, s * 9, 1.2, '#5a3316');
  }
  reindeer(x, 14, -10, '#2a1a10');
  reindeer(x, 14, 10, '#2a1a10');
  reindeer(x, 32, 0, '#ff2d20');
  rr(x, -44, -15, 40, 30, 9, '#10141d');
  rr(x, -42, -13, 36, 26, 8, '#c81e29');
  rr(x, -40, -11, 32, 3, 2, '#ffd23f');
  rr(x, -40, 8, 32, 3, 2, '#ffd23f');
  circ0(x, -33, 0, 10, '#6b3a1e'); // saco de presentes
  rr(x, -38, -7, 7, 7, 1, '#2f74ff');
  rr(x, -33, 0, 7, 7, 1, '#1f8a4c');
  circ0(x, -17, 0, 8.5, '#e8262f'); // Papai Noel
  circ0(x, -13, 0, 5.5, '#fff');
  circ0(x, -16, 0, 4.5, '#f0bd96');
  circ0(x, -18, 0, 4.5, '#d8252f');
  circ0(x, -23, -3, 2.5, '#fff');
});
CARS.push({
  id: 'treno',
  name: 'Trenó do Papai Noel',
  info: 'Especial de Natal: as renas voam por cima dos spikes',
  price: 200000,
  lim: 5,
  base: 22000,
  sp: sleighSprite,
  l: 62,
  w: 30,
  speed: 640,
  acc: 1150,
  turn: 6.6,
  hp: 200,
  mass: 3,
});
CARS.sort((a, b) => a.price - b.price);
loadSave(); // agora que o trenó existe, quem já o comprou o recebe de volta

const basicCar = myCar;
myCar = () => ({ ...basicCar(), sleigh: save.car === 'treno' });
const basicHit = segHit;
segHit = (c, s) => !(c === P && P.sleigh) && basicHit(c, s);
const basicDraw = drawCar;
drawCar = function (c, sp, k, now) {
  if (c !== P || !c.sleigh) return basicDraw(c, sp, k, now);
  const x = lerp(c.px, c.x, k),
    y = lerp(c.py, c.y, k),
    a = c.pa + wrap(c.a - c.pa) * k;
  g.save();
  g.translate(x, y);
  g.fillStyle = '#0003';
  g.beginPath();
  g.ellipse(8, 12, 34, 14, a, 0, TAU);
  g.fill();
  g.rotate(a);
  /* rastro de pó mágico */
  for (let i = 0; i < 14; i++) {
    const q = (now / 600 + i / 14) % 1;
    g.globalAlpha = 1 - q;
    circ(g, -44 - q * 70, Math.sin(i * 5 + now / 200) * 14 * q, 2.6, i % 2 ? '#ffd23f' : '#8fe0ff');
  }
  g.globalAlpha = 1;
  g.drawImage(sp, -sp.w / 2, -sp.h / 2, sp.w, sp.h);
  if (c.flash > 0) {
    g.globalCompositeOperation = 'lighter';
    g.globalAlpha = 0.55;
    g.drawImage(sp, -sp.w / 2, -sp.h / 2, sp.w, sp.h);
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'source-over';
  }
  g.restore();
};

/* céu: neve caindo e o Papai Noel passando por cima */
season = {
  sky(now) {
    g.fillStyle = '#ffffffd9';
    for (let i = 0; i < 80; i++) {
      const v = 18 + hash(i, 7) * 55,
        x = (((hash(i, 1) * W + Math.sin(now / 900 + i) * 25 - camX * 0.3) % W) + W) % W,
        y = (((hash(i, 2) * H + (now * v) / 1000 - camY * 0.3) % H) + H) % H;
      g.beginPath();
      g.arc(x, y, 0.8 + hash(i, 3) * 1.8, 0, TAU);
      g.fill();
    }
    const every = 16000,
      flight = 6000,
      n = Math.floor(now / every),
      t = (now % every) / flight;
    if (t > 1) return;
    const right = hash(n, 9) < 0.5,
      x = right ? lerp(-130, W + 130, t) : lerp(W + 130, -130, t),
      y = H * (0.2 + hash(n, 4) * 0.25) + Math.sin(t * 9) * 14,
      sc = clamp(W / 330, 1.2, 2);
    g.save();
    g.translate(x, y);
    g.globalAlpha = 0.18;
    g.fillStyle = '#10141d';
    g.beginPath();
    g.ellipse(30, 80, 46 * sc, 12 * sc, 0, 0, TAU);
    g.fill();
    g.scale(right ? sc : -sc, sc);
    for (let i = 0; i < 16; i++) {
      const q = (now / 700 + i / 16) % 1;
      g.globalAlpha = 1 - q;
      circ(g, -46 - q * 80, Math.sin(i * 4) * 16 * q, 2, i % 2 ? '#ffd23f' : '#fff');
    }
    g.globalAlpha = 1;
    g.drawImage(sleighSprite, -sleighSprite.w / 2, -sleighSprite.h / 2, sleighSprite.w, sleighSprite.h);
    g.restore();
  },
};

/* selo na tela inicial */
const tag = document.createElement('p');
tag.className = 'natal-tag';
tag.textContent = 'ESPECIAL DE NATAL';
$('title').before(tag);

/* presente por link: entrega o trenó neste aparelho (aqui fica só o resumo do código) */
async function redeemGift() {
  const code = new URLSearchParams(location.hash.slice(1)).get('presente');
  if (!code || !crypto.subtle) return;
  const sum = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(code));
  const hex = [...new Uint8Array(sum)].map((b) => b.toString(16).padStart(2, '0')).join('');
  if (hex !== 'b35639fc5ecdc09ee0c62bf148eb33b56efd2507866de160879c239bfc8af1b1') return;
  save.owned.treno = save.owned.treno || {};
  save.car = 'treno';
  persist();
  history.replaceState(null, '', location.pathname);
  if (state === 'menu') {
    reset();
    renderHome();
  }
}
addEventListener('hashchange', redeemGift);
addEventListener('load', redeemGift); // depois que o resto do jogo carregou
