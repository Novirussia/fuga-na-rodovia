/* ---------- cenários ---------- */
const BIOMES = [
  { name: 'Deserto', ground: '#c88b5c', speck: '#ac7048', edge: '#926447', road: '#40444f', dark: 0 },
  { name: 'Floresta', ground: '#3f6b3a', speck: '#325a30', edge: '#6b5a3c', road: '#373c43', dark: 0 },
  {
    name: 'Cidade à noite',
    ground: '#232838',
    speck: '#2d3346',
    edge: '#565d70',
    road: '#2b2f3a',
    dark: 0.24,
  },
  { name: 'Serra nevada', ground: '#dfe8ef', speck: '#c3d2df', edge: '#aebdca', road: '#5a6270', dark: 0 },
];
const SPAN = 13000,
  BLEND = 1600;
const biomeAt = (y) => ((Math.floor(-y / SPAN) % 4) + 4) % 4;
const mix = (a, b, t) => {
  const p = parseInt(a.slice(1), 16),
    q = parseInt(b.slice(1), 16),
    f = (s) => lerp((p >> s) & 255, (q >> s) & 255, t) | 0;
  return `rgb(${f(16)},${f(8)},${f(0)})`;
};
function palette(y) {
  const k = -y / SPAN,
    i = Math.floor(k),
    a = BIOMES[((i % 4) + 4) % 4],
    b = BIOMES[(((i + 1) % 4) + 4) % 4],
    t = clamp(((k - i) * SPAN) / BLEND - (SPAN / BLEND - 1), 0, 1);
  if (!t) return a;
  const o = { dark: lerp(a.dark, b.dark, t) };
  for (const n of ['ground', 'speck', 'edge', 'road']) o[n] = mix(a[n], b[n], t);
  return o;
}
const circ = (x, a, b, r, c) => {
  x.fillStyle = c;
  x.beginPath();
  x.arc(a, b, r, 0, TAU);
  x.fill();
};
/* ---------- peças 3D: camadas empilhadas com perspectiva ---------- */
function blob(r, col, n = 14, jag = 0.8, seed = 1, lit) {
  return sprite(r * 2 + 8, r * 2 + 8, (x) => {
    const shape = (k, dx, dy, c) => {
      x.fillStyle = c;
      x.beginPath();
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU,
          q = r * k * (i % 2 ? jag : 1) * (0.9 + hash(i, seed) * 0.1);
        x.lineTo(dx + Math.cos(a) * q, dy + Math.sin(a) * q);
      }
      x.closePath();
      x.fill();
    };
    shape(1, 0, 0, col);
    if (lit) shape(0.62, -r * 0.14, -r * 0.16, lit);
  });
}
const L = {
  mesa: [
    blob(30, '#6e4332', 11, 0.86, 2),
    blob(27, '#8a5540', 11, 0.86, 3),
    blob(23, '#a36a4d', 11, 0.86, 4),
    blob(18, '#c08561', 11, 0.88, 5, '#dba27a'),
  ],
  pine: [
    blob(30, '#173d22', 18, 0.66, 1),
    blob(24, '#22522c', 18, 0.66, 2, '#2f6a38'),
    blob(17, '#2e6a36', 16, 0.66, 3, '#428a47'),
    blob(9, '#468f4a', 14, 0.66, 4, '#6cb063'),
  ],
  oak: [
    blob(26, '#355c22', 16, 0.86, 5),
    blob(21, '#4a7d2e', 16, 0.86, 6, '#629a3a'),
    blob(12, '#6fa842', 12, 0.86, 7, '#93c457'),
  ],
  snowpine: [
    blob(30, '#234a42', 18, 0.66, 1, '#d7e6ee'),
    blob(23, '#2f6255', 18, 0.66, 2, '#e4eff5'),
    blob(16, '#3b7564', 16, 0.66, 3, '#eef6fa'),
    blob(8, '#dcebf2', 14, 0.66, 4, '#fff'),
  ],
  snowrock: [
    blob(26, '#76869b', 11, 0.86, 2),
    blob(21, '#98a8bb', 11, 0.86, 3),
    blob(16, '#d9e5ee', 11, 0.86, 4, '#fff'),
  ],
};
const DECO = [
  [blob(9, '#8d9a52', 12, 0.45, 2), blob(5, '#8a5a40', 8, 0.85, 3, '#b0785a'), blob(3, '#e3b38a', 7, 0.8, 4)],
  [
    blob(11, '#2c5a2a', 12, 0.7, 2, '#3f7a38'),
    blob(6, '#58903f', 10, 0.5, 3),
    blob(3, '#f2d45c', 8, 0.55, 4),
  ],
  [blob(8, '#2f4a3a', 10, 0.8, 2, '#3f624a'), blob(4, '#444c63', 8, 0.9, 3), blob(3, '#555e78', 6, 0.9, 4)],
  [
    blob(10, '#c9dae6', 12, 0.8, 2, '#fff'),
    blob(5, '#8796a8', 8, 0.85, 3, '#b9c6d4'),
    blob(4, '#6f8f86', 10, 0.45, 4),
  ],
];
function face(x1, y1, x2, y2, lx, ly, col, lit) {
  g.fillStyle = col;
  g.beginPath();
  g.moveTo(x1, y1);
  g.lineTo(x2, y2);
  g.lineTo(x2 + lx, y2 + ly);
  g.lineTo(x1 + lx, y1 + ly);
  g.closePath();
  g.fill();
  g.strokeStyle = lit;
  g.lineWidth = 3;
  g.setLineDash([6, 8]);
  g.beginPath();
  for (const q of [0.25, 0.5, 0.75]) {
    g.moveTo(x1 + lx * q, y1 + ly * q);
    g.lineTo(x2 + lx * q, y2 + ly * q);
  }
  g.stroke();
  g.setLineDash([]);
}
function pole(x1, y1, x2, y2, w, col) {
  g.strokeStyle = col;
  g.lineWidth = w;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(x1, y1);
  g.lineTo(x2, y2);
  g.stroke();
  g.lineCap = 'butt';
}
function prop3d(o) {
  const { x, y, sc } = o,
    kx = (x - camX) * 0.0023,
    ky = (y - camY) * 0.0016;
  if (o.b === 2) {
    if (o.t) {
      const h = 70,
        tx = x + kx * h,
        ty = y + ky * h;
      pole(x + 2, y + 3, x + 30, y + 22, 5, '#0004');
      pole(x, y, tx, ty, 5, '#8b93a8');
      g.globalCompositeOperation = 'lighter';
      img(GLOW.h, tx, ty, 0, 1);
      g.globalCompositeOperation = 'source-over';
      circ(g, tx, ty, 6, '#fff3c4');
      return;
    }
    const s = 38 * sc,
      h = 70 + o.v * 150,
      lx = kx * h,
      ly = ky * h,
      roof = ['#4b5578', '#5b4a66', '#3f5f6e', '#565b6b'][(o.v * 40) & 3];
    g.fillStyle = '#0005';
    g.fillRect(x - s + 14, y - s + 18, s * 2, s * 2);
    if (lx > 0) face(x - s, y - s, x - s, y + s, lx, ly, '#2b3150', '#ffd97766');
    else face(x + s, y - s, x + s, y + s, lx, ly, '#2b3150', '#ffd97766');
    if (ly > 0) face(x - s, y - s, x + s, y - s, lx, ly, '#1f243c', '#9fd4ff55');
    else face(x - s, y + s, x + s, y + s, lx, ly, '#1f243c', '#9fd4ff55');
    g.fillStyle = roof;
    g.fillRect(x - s + lx, y - s + ly, s * 2, s * 2);
    g.strokeStyle = '#ffffff30';
    g.lineWidth = 3;
    g.strokeRect(x - s + lx + 2, y - s + ly + 2, s * 2 - 4, s * 2 - 4);
    g.fillStyle = '#272d44';
    g.fillRect(x + lx - s * 0.55, y + ly - s * 0.6, s * 0.6, s * 0.45);
    circ(g, x + lx + s * 0.4, y + ly + s * 0.35, s * 0.2, '#8a93ad');
    return;
  }
  if (o.b === 0 && o.t) {
    const h = 62 * sc,
      tx = x + kx * h,
      ty = y + ky * h - h * 0.18;
    pole(x, y, x + 34 * sc, y + 24 * sc, 9 * sc, '#0003');
    for (const [w, c] of [
      [13, '#25552f'],
      [9, '#3d8a4c'],
      [3, '#74bd7c'],
    ]) {
      const q = w * sc,
        arm = (d, f) => {
          const ax = lerp(x, tx, f),
            ay = lerp(y, ty, f);
          pole(ax, ay, ax + d * 17 * sc, ay, q * 0.75, c);
          pole(ax + d * 17 * sc, ay, ax + d * 17 * sc + kx * 14, ay - 17 * sc, q * 0.75, c);
        };
      pole(x, y, tx, ty, q, c);
      arm(-1, 0.42);
      arm(1, 0.62);
    }
    return;
  }
  const set = o.b === 0 ? L.mesa : o.b === 1 ? (o.t ? L.oak : L.pine) : o.t ? L.snowrock : L.snowpine,
    h = (o.b === 0 ? 38 : o.b === 3 && o.t ? 28 : o.t ? 46 : 80) * sc;
  g.globalAlpha = 0.28;
  img(set[0], x + h * 0.32, y + h * 0.26, 0, sc);
  g.globalAlpha = 1;
  if (o.b === 1 && o.t) pole(x, y, x + kx * h * 0.5, y + ky * h * 0.5, 9 * sc, '#5d3f28');
  const n = set.length;
  for (let i = 0; i < n; i++) {
    const q = (h * i) / (n - 1);
    img(set[i], x + kx * q, y + ky * q - q * 0.12, 0, sc);
  }
}
/* chão e asfalto com textura */
function tile(base, c1, c2, streak) {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const x = c.getContext('2d');
  x.fillStyle = base;
  x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 520; i++) {
    x.fillStyle = i % 3 ? c1 : c2;
    const s = 1 + hash(i, 3) * 4;
    x.fillRect(hash(i, 1) * 250, hash(i, 2) * 250, streak ? s * 3 : s, s * 0.8);
  }
  return g.createPattern(c, 'repeat');
}
const GROUND = [
  tile('#c88b5c', '#b97c4f', '#d69d6e', true),
  tile('#3f6b3a', '#37602f', '#4c7c42'),
  tile('#232838', '#1e2331', '#2b3143'),
  tile('#dfe8ef', '#cfdbe6', '#f3f8fb'),
];
const ASPHALT = ['#40444f', '#373c43', '#2b2f3a', '#5a6270'].map((c) => tile(c, '#0000002e', '#ffffff17'));
const vignette = sprite(128, 128, (x) => {
  const gr = x.createRadialGradient(0, 0, 30, 0, 0, 90);
  gr.addColorStop(0, '#0000');
  gr.addColorStop(1, '#000000a0');
  x.fillStyle = gr;
  x.fillRect(-64, -64, 128, 128);
});
function blend(y) {
  const k = -y / SPAN,
    i = Math.floor(k);
  return [
    ((i % 4) + 4) % 4,
    (((i + 1) % 4) + 4) % 4,
    clamp(((k - i) * SPAN) / BLEND - (SPAN / BLEND - 1), 0, 1),
  ];
}

const cells = new Map();
function cell(i) {
  let c = cells.get(i);
  if (c) return c;
  c = [];
  const y = i * 150,
    b = biomeAt(y);
  for (const s of [-1, 1])
    for (let k = 0; k < 3; k++) {
      const h = hash(i * 3 + k, s);
      if (h < (b === 2 ? 0.2 : 0.34)) continue;
      const yy = y + hash(i, k * 5 + s) * (b === 2 ? 40 : 130),
        t = hash(k + s, i) < 0.65 ? 0 : 1;
      const off = b === 2 ? (t ? 30 + k * 170 : 68 + k * 120) : 40 + hash(i + k * 17, s * 3) * 46 + k * 95;
      const sc = 0.75 + hash(s * 9 + k, i) * 0.45;
      c.push({
        x: roadX(yy) + s * (ROAD / 2 + off),
        y: yy,
        b,
        t,
        sc,
        v: hash(i * 7, k + s),
        r: (b === 2 ? (t ? 6 : 36) : b === 0 && !t ? (k ? 17 : 9) : 10) * sc,
      });
    }
  cells.set(i, c);
  if (cells.size > 90)
    for (const k of cells.keys()) {
      if (Math.abs(k - i) > 40) cells.delete(k);
    }
  return c;
}
