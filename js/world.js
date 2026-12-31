/* ---------- cenários ----------
   ground/speck/edge/road: cores do chão. sun, sky, bounce e fog: luz do sol, do céu, refletida e névoa.
   snow: gelo no asfalto. night: faróis e postes acesos. air: o que cai do céu */
const BIOMES = [
  {
    name: 'Deserto',
    ground: '#d59a68',
    speck: '#b4764b',
    edge: '#a5724c',
    road: '#4b4d55',
    sun: [2.9, 2.35, 1.7],
    sky: [0.5, 0.6, 0.78],
    bounce: [0.42, 0.28, 0.18],
    fog: [0.86, 0.6, 0.42],
    snow: 0,
    night: 0,
    air: 'dust',
  },
  {
    name: 'Floresta',
    ground: '#4f8a3f',
    speck: '#376a30',
    edge: '#7d6a45',
    road: '#43474e',
    sun: [2.6, 2.4, 1.85],
    sky: [0.46, 0.62, 0.72],
    bounce: [0.2, 0.26, 0.14],
    fog: [0.42, 0.6, 0.58],
    snow: 0,
    night: 0,
    air: 'leaf',
  },
  {
    name: 'Cidade à noite',
    ground: '#3a4258',
    speck: '#2c3347',
    edge: '#5d6579',
    road: '#33373f',
    sun: [0.34, 0.42, 0.72],
    sky: [0.2, 0.25, 0.46],
    bounce: [0.12, 0.12, 0.2],
    fog: [0.03, 0.045, 0.1],
    snow: 0,
    night: 1,
    air: '',
  },
  {
    name: 'Serra nevada',
    ground: '#e6eef5',
    speck: '#c3d3e2',
    edge: '#d3dfe9',
    road: '#59616d',
    sun: [1.75, 1.62, 1.45],
    sky: [0.5, 0.62, 0.84],
    bounce: [0.32, 0.36, 0.44],
    fog: [0.62, 0.74, 0.88],
    snow: 0.7,
    night: 0,
    air: 'snow',
  },
];
const SPAN = 13000,
  BLEND = 1600,
  LEAD = 1000; // a primeira região já começa antes da largada: é ela que aparece atrás do carro no início
const biomeAt = (y) => ((Math.floor((LEAD - y) / SPAN) % 4) + 4) % 4;
const linear = (hex) => rgb(hex).map((v) => v ** 2.2);
/* cores e luz no ponto y, já misturadas na divisa entre duas regiões */
function palette(y) {
  const k = (LEAD - y) / SPAN,
    i = Math.floor(k),
    a = BIOMES[((i % 4) + 4) % 4],
    b = BIOMES[(((i + 1) % 4) + 4) % 4],
    t = clamp(((k - i) * SPAN) / BLEND - (SPAN / BLEND - 1), 0, 1),
    o = { snow: lerp(a.snow, b.snow, t), night: lerp(a.night, b.night, t), air: t < 0.5 ? a.air : b.air };
  const blend = (p, q) => p.map((v, n) => lerp(v, q[n], t));
  for (const n of ['ground', 'speck', 'edge', 'road']) o[n] = blend(linear(a[n]), linear(b[n]));
  if (a.thaw && b.thaw) o.thaw = blend(linear(a.thaw), linear(b.thaw));
  for (const n of ['sun', 'sky', 'bounce', 'fog']) o[n] = blend(a[n], b[n]);
  return o;
}
/* altura do terreno: plano na pista, com morros longe dela. Igual a relief() em gl.js */
function groundAt(x, y) {
  const e = Math.abs(x - roadX(y)) - ROAD / 2;
  if (e <= 40) return 0;
  let m = clamp((e - 65) / 400, 0, 1);
  if (!m) return trechoGround(e, y, 0);
  m *= m * (3 - 2 * m) * townFlat(x, y);
  return trechoGround(e, y, m * (30 + 22 * Math.sin(x * 0.0061 + Math.sin(y * 0.0037) * 1.3) + 15 * Math.sin(y * 0.0083 + x * 0.004)));
}

/* ---------- objetos ao lado da pista ---------- */
const cells = new Map();
function cell(i) {
  if (loop_) return loopCell(i);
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
  /* placa na beira da pista, de vez em quando */
  if (hash(i, 77) < 0.16) {
    const s = hash(i, 78) < 0.7 ? 1 : -1,
      yy = y + 70;
    c.push({ x: roadX(yy) + s * (ROAD / 2 + 28), y: yy, b, t: 2, sc: 1, v: hash(i, 79), r: 5 });
  }
  const v = nearVillage(y, 1200);
  if (v) {
    c = c.filter((o) => !onVillage(v, o.x, o.y, o.r));
    c.push(...v.props.filter((o) => Math.floor(o.y / 150) === i));
  }
  const t = townAt(y);
  if (t) c = c.filter((o) => !onTown(o.x, o.y, o.r)).concat(townProps(t).get(i) || []);
  c = trechoCell(c, i);
  cells.set(i, c);
  if (cells.size > 90)
    for (const k of cells.keys()) {
      if (Math.abs(k - i) > 40) cells.delete(k);
    }
  return c;
}
