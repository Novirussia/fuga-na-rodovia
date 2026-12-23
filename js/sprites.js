/* ---------- sprites pré-desenhados (o carro aponta para a direita) ---------- */
function sprite(w, h, fn) {
  const c = document.createElement('canvas'),
    s = 3;
  c.width = w * s;
  c.height = h * s;
  const x = c.getContext('2d');
  x.scale(s, s);
  x.translate(w / 2, h / 2);
  fn(x);
  c.w = w;
  c.h = h;
  return c;
}
function path(x, p, fill) {
  x.beginPath();
  x.moveTo(p[0], p[1]);
  for (let i = 2; i < p.length; i += 2) x.lineTo(p[i], p[i + 1]);
  x.closePath();
  if (fill) {
    x.fillStyle = fill;
    x.fill();
  }
}
function rr(x, a, b, w, h, r, f) {
  x.beginPath();
  x.roundRect(a, b, w, h, r);
  x.fillStyle = f;
  x.fill();
}
function sheen(x, w, c) {
  const gr = x.createLinearGradient(0, -w / 2, 0, w / 2);
  gr.addColorStop(0, c[0]);
  gr.addColorStop(0.35, c[1]);
  gr.addColorStop(0.65, c[1]);
  gr.addColorStop(1, c[0]);
  return gr;
}
function body(x, l, w, cols, nose) {
  const h = l / 2,
    v = w / 2;
  x.beginPath();
  x.moveTo(-h + 4, -v);
  x.bezierCurveTo(-h * 0.45, -v - 2.5, -h * 0.2, -v + 2, 0, -v + 1.5);
  x.bezierCurveTo(h * 0.3, -v + 1, h * 0.45, -v - 2, h * 0.68, -v);
  x.bezierCurveTo(h * 0.93, -v + 1, h, -v * nose, h, 0);
  x.bezierCurveTo(h, v * nose, h * 0.93, v - 1, h * 0.68, v);
  x.bezierCurveTo(h * 0.45, v + 2, h * 0.3, v - 1, 0, v - 1.5);
  x.bezierCurveTo(-h * 0.2, v - 2, -h * 0.45, v + 2.5, -h + 4, v);
  x.quadraticCurveTo(-h, v, -h, v - 5);
  x.lineTo(-h, -v + 5);
  x.quadraticCurveTo(-h, -v, -h + 4, -v);
  x.closePath();
  x.fillStyle = sheen(x, w, cols);
  x.fill();
  x.lineWidth = 1.2;
  x.strokeStyle = '#0a0c10';
  x.stroke();
}
function glass(x, l, w) {
  const v = w / 2,
    gr = x.createLinearGradient(-l * 0.3, -v, l * 0.2, v);
  gr.addColorStop(0, '#0e1826');
  gr.addColorStop(0.5, '#3d6285');
  gr.addColorStop(1, '#101b2b');
  path(x, [l * 0.04, -v + 4, l * 0.19, -v + 3, l * 0.21, 0, l * 0.19, v - 3, l * 0.04, v - 4], gr);
  path(x, [-l * 0.3, -v + 5, -l * 0.2, -v + 4.5, -l * 0.2, v - 4.5, -l * 0.3, v - 5], gr);
  x.fillStyle = gr;
  x.fillRect(-l * 0.19, -v + 2.6, l * 0.21, 2);
  x.fillRect(-l * 0.19, v - 4.6, l * 0.21, 2);
  x.strokeStyle = '#ffffff55';
  x.lineWidth = 1;
  x.beginPath();
  x.moveTo(l * 0.08, -v + 6);
  x.lineTo(l * 0.17, -2);
  x.stroke();
}
function lights(x, l, w) {
  const h = l / 2,
    v = w / 2;
  for (const s of [-1, 1]) {
    path(x, [h - 7, s * (v - 3), h - 2, s * (v - 5), h - 3, s * (v - 9), h - 8, s * (v - 6)], '#fff4b8');
    rr(x, -h + 0.5, s * (v - 6) - 3, 3, 6, 1, '#ff2d2d');
    path(x, [l * 0.1, s * v, l * 0.05, s * (v + 4), l * 0.02, s * (v + 3.5), l * 0.06, s * v], '#14171d');
  }
}
const redSprite = sprite(64, 40, (x) => {
  const l = 50,
    w = 25;
  body(x, l, w, ['#8e0f14', '#ff3b30'], 0.55);
  x.fillStyle = '#fff6e6';
  for (const s of [-4.5, 1.5]) {
    x.fillRect(5, s, 19, 3);
    x.fillRect(-24, s, 9, 3);
  }
  glass(x, l, w);
  rr(x, -10, -8.5, 12, 17, 4, sheen(x, w, ['#b5141b', '#ff5247']));
  x.fillStyle = '#fff6e6';
  x.fillRect(-10, -4.5, 12, 3);
  x.fillRect(-10, 1.5, 12, 3);
  rr(x, -27, -13, 5, 26, 2, '#14171d');
  rr(x, -26, -12, 2, 24, 1, '#444b58');
  x.fillStyle = '#5a0a0d';
  for (const s of [-7, 5]) x.fillRect(11, s, 7, 2);
  lights(x, l, w);
});
function police(kind) {
  const d = {
    car: { l: 50, w: 26, c: ['#11141b', '#2b313d'] },
    fast: { l: 52, w: 25, c: ['#0c1c55', '#2a52c4'] },
    suv: { l: 58, w: 32, c: ['#15171c', '#3a404c'] },
    tank: { l: 72, w: 40, c: ['#27331f', '#5b6e45'] },
  }[kind];
  return sprite(d.l + 14, d.w + 16, (x) => {
    const { l, w, c } = d,
      v = w / 2,
      h = l / 2;
    if (kind === 'tank') {
      rr(x, -h, -v, l, w, 6, sheen(x, w, c));
      x.strokeStyle = '#10150c';
      x.lineWidth = 1.5;
      x.stroke();
      rr(x, h - 20, -v + 4, 10, w - 8, 3, '#1c2c42');
      rr(x, -h + 8, -v + 5, 30, w - 10, 4, '#6d8153');
      x.fillStyle = '#2b3721';
      for (let i = -h + 12; i < -h + 34; i += 6) x.fillRect(i, -v + 8, 2, w - 16);
      x.fillStyle = '#39462d';
      x.beginPath();
      x.arc(8, 0, 8, 0, TAU);
      x.fill();
      rr(x, 8, -2, 17, 4, 1, '#14171d');
      rr(x, h - 3, -v - 1, 6, w + 2, 2, '#9aa2ad');
      for (const s of [-1, 1]) rr(x, -h + 4, s * v - 2, l - 20, 4, 1, '#1b2115');
    } else {
      body(x, l, w, c, kind === 'suv' ? 0.85 : 0.62);
      if (kind !== 'fast') {
        x.fillStyle = '#f4f5f7';
        rr(x, -l * 0.22, -v + 1, l * 0.34, w - 2, 3, '#f4f5f7');
      } else {
        x.fillStyle = '#e9edf5';
        x.fillRect(-h + 6, -2.5, l - 10, 5);
      }
      glass(x, l, w);
      rr(x, -l * 0.19, -v + 4.5, l * 0.23, w - 9, 3, kind === 'fast' ? '#1d3a96' : '#f4f5f7');
      if (kind === 'suv') {
        rr(x, h - 2, -v + 3, 5, w - 6, 2, '#aab2bd');
        x.strokeStyle = '#14171d';
        x.lineWidth = 2;
        x.strokeRect(-h + 5, -v + 6, 13, w - 12);
        for (const s of [-1, 1]) rr(x, -l * 0.2, s * (v - 4) - 1, l * 0.3, 2, 1, '#14171d');
      }
      lights(x, l, w);
    }
    rr(x, -6, -v + 3, 8, w - 6, 2, '#14171d');
  });
}
const TYPES = [
  {
    name: 'Viatura',
    at: 0,
    max: 415,
    acc: 340,
    turn: 2.6,
    l: 50,
    w: 26,
    mass: 1,
    hp: 40,
    dmg: 1,
    sp: police('car'),
  },
  {
    name: 'Interceptor',
    at: 25,
    max: 470,
    acc: 400,
    turn: 2.9,
    l: 52,
    w: 25,
    mass: 1.1,
    hp: 50,
    dmg: 1.2,
    sp: police('fast'),
  },
  {
    name: 'SUV armada',
    at: 55,
    max: 440,
    acc: 360,
    turn: 2.6,
    l: 58,
    w: 32,
    mass: 2,
    hp: 95,
    dmg: 1.6,
    sp: police('suv'),
    gun: true,
  },
  {
    name: 'Blindado',
    at: 100,
    max: 420,
    acc: 330,
    turn: 2.3,
    l: 72,
    w: 40,
    mass: 3.6,
    hp: 190,
    dmg: 2.1,
    sp: police('tank'),
  },
];
/* dificuldade: velocidade, dano e valor das recompensas sobem com o tempo */
const pace = () => clamp(0.8 + T / 400, 0.8, 1.28),
  harm = () => 1 + T / 110,
  pay = (v) => Math.round((v * (1 + T / 60)) / 10) * 10;
const motoSprite = sprite(46, 28, (x) => {
  rr(x, -17, -3, 9, 6, 3, '#07080a');
  rr(x, 9, -3, 9, 6, 3, '#07080a');
  path(x, [-13, -4, 8, -5, 14, 0, 8, 5, -13, 4], '#f4f5f7');
  x.fillStyle = '#1d3a96';
  x.fillRect(-9, -4, 7, 8);
  rr(x, 6, -9, 3, 18, 1, '#14171d');
  circ0(x, 0, 0, 6, '#11141b');
  circ0(x, 2, -1, 2, '#7fb2e0');
});
function circ0(x, a, b, r, c) {
  x.fillStyle = c;
  x.beginPath();
  x.arc(a, b, r, 0, TAU);
  x.fill();
}
const ramSprite = sprite(74, 48, (x) => {
  const l = 58,
    w = 30;
  body(x, l, w, ['#a33c00', '#ff7a1a'], 0.9);
  x.fillStyle = '#10141d';
  for (let i = -27; i < -8; i += 8) path(x, [i, -13, i + 4, -13, i + 10, 13, i + 6, 13], '#10141d');
  glass(x, l, w);
  rr(x, -11, -10, 13, 20, 3, '#22262f');
  rr(x, 27, -18, 7, 36, 2, '#c9ced8');
  x.fillStyle = '#10141d';
  for (const q of [-13, -4, 5]) x.fillRect(29, q, 4, 8);
  lights(x, l, w);
});
const spikerSprite = sprite(72, 46, (x) => {
  const l = 56,
    w = 29;
  body(x, l, w, ['#8d7500', '#f2cf1d'], 0.9);
  rr(x, -26, -12, 24, 24, 2, '#22262f');
  for (let i = -23; i < -4; i += 6) path(x, [i, -8, i + 4, 0, i, 8], '#e6ebf2');
  glass(x, l, w);
  rr(x, -4, -9, 8, 18, 2, '#22262f');
  lights(x, l, w);
});
const fedSprite = sprite(68, 42, (x) => {
  const l = 54,
    w = 27;
  body(x, l, w, ['#050608', '#20232b'], 0.4);
  x.fillStyle = '#e8b923';
  x.fillRect(-25, -2, 50, 4);
  glass(x, l, w);
  rr(x, -10, -8, 12, 16, 4, '#14161c');
  rr(x, -29, -14, 5, 28, 2, '#e8b923');
  lights(x, l, w);
});
const SUV = TYPES[2],
  VIAT = TYPES[0];
TYPES.push(
  {
    name: 'Moto policial',
    at: 14,
    max: 505,
    acc: 520,
    turn: 3.8,
    l: 34,
    w: 14,
    mass: 0.5,
    hp: 16,
    dmg: 0.7,
    sp: motoSprite,
  },
  {
    name: 'Aríete',
    at: 40,
    max: 430,
    acc: 390,
    turn: 2.5,
    l: 58,
    w: 30,
    mass: 2.6,
    hp: 110,
    dmg: 2,
    sp: ramSprite,
    ram: true,
  },
  {
    name: 'Lançadora de spikes',
    at: 75,
    max: 495,
    acc: 420,
    turn: 2.7,
    l: 56,
    w: 29,
    mass: 1.8,
    hp: 80,
    dmg: 1.3,
    sp: spikerSprite,
    spiker: true,
  },
  {
    name: 'Federal',
    at: 130,
    max: 520,
    acc: 520,
    turn: 3.3,
    l: 54,
    w: 27,
    mass: 1.6,
    hp: 100,
    dmg: 1.6,
    sp: fedSprite,
    gun: true,
  },
);
TYPES.sort((a, b) => a.at - b.at);
const ITEMS = {
  G: '#ff5a3c',
  $: '#ffe066',
  N: '#38d9ff',
  E: '#b07cff',
  '+': '#43d17a',
  P: '#ffb224',
  O: '#c9ced8',
};
function glow(col, r) {
  return sprite(r * 2, r * 2, (x) => {
    const gr = x.createRadialGradient(0, 0, 0, 0, 0, r);
    gr.addColorStop(0, col);
    gr.addColorStop(1, col.slice(0, 7) + '00');
    x.fillStyle = gr;
    x.fillRect(-r, -r, r * 2, r * 2);
  });
}
const GLOW = {
  r: glow('#ff443899', 40),
  b: glow('#3b8cff99', 40),
  f: glow('#ffd25aee', 20),
  o: glow('#ff6a1fcc', 24),
  h: glow('#fff2b066', 60),
};
const boxSprite = {};
for (const k in ITEMS)
  boxSprite[k] = sprite(48, 48, (x) => {
    if (k === 'G') {
      rr(x, -15, -17, 30, 36, 6, '#10141d');
      rr(x, -12, -12, 24, 28, 4, '#e8362b');
      rr(x, -12, -17, 13, 6, 2, '#e8362b');
      rr(x, 4, -19, 8, 8, 2, '#ffd23f');
      x.strokeStyle = '#ffd23f';
      x.lineWidth = 3;
      x.beginPath();
      x.moveTo(-8, -8);
      x.lineTo(8, 12);
      x.moveTo(8, -8);
      x.lineTo(-8, 12);
      x.stroke();
      return;
    }
    rr(x, -19, -19, 38, 38, 8, '#10141d');
    rr(x, -16, -16, 32, 32, 6, ITEMS[k]);
    rr(x, -13, -13, 26, 8, 4, '#ffffff55');
    x.fillStyle = '#10141d';
    x.font = '22px Impact,"Arial Black",sans-serif';
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.fillText(k, 0, 2);
  });
