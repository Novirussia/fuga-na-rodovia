/* ---------- Nossa Senhora da Glória em 3D ----------
   As ruas são as de verdade, alargadas. As casas seguem o jeito do sertão: porta na calçada, platibanda colorida e telhado de barro */
const GLORIA_WALLS = ['#f2c230', '#37b3ad', '#ee7f63', '#6fb4e8', '#f4ecd8', '#7cc06a', '#e58ab4', '#b99ad8'],
  GLORIA_TRIM = ['#ffffff', '#fff3cf', '#ffffff', '#fdf6e4', '#2f7fb8', '#fff8dc', '#ffffff', '#ffe9a8'];
/* folha de 8 cores por 8 peças: três térreos, andar de cima, platibanda, telha, parede do lado e laje */
function drawGloria() {
  const c = document.createElement('canvas');
  c.width = c.height = 1024;
  const x = c.getContext('2d');
  for (let i = 0; i < 8; i++)
    for (let r = 0; r < 8; r++) {
      const X = i * 128,
        Y = r * 128,
        wall = GLORIA_WALLS[i],
        trim = GLORIA_TRIM[i],
        wood = ['#2c6a9a', '#7a3b22', '#2f7a4c', '#8a2f28', '#5a3a22', '#e8e2d2', '#24508f', '#6b4a2e'][(i * 3 + r) % 8],
        box = (col, a, b, w, h) => ((x.fillStyle = col), x.fillRect(X + a, Y + b, w, h));
      if (r === 5) {
        /* telha de barro: canais e fileiras, com umas mais escuras */
        box(['#c4683c', '#b85a34', '#cc7446', '#a8523a', '#c06a48', '#b4603a', '#d07c4c', '#ad5836'][i], 0, 0, 128, 128);
        for (let a = 0; a < 16; a++) {
          box('#00000038', a * 8, 0, 2, 128);
          box('#ffffff26', a * 8 + 4, 0, 2, 128);
          for (let b = 0; b < 8; b++) if (hash(a + i * 20, b) < 0.24) box(hash(b, a) < 0.5 ? '#5a2a1a55' : '#f0a87040', a * 8 + 2, b * 16, 6, 16);
        }
        for (let b = 0; b < 8; b++) box('#0000002e', 0, b * 16, 128, 2);
        continue;
      }
      if (r === 7) {
        box(['#b5aa98', '#a59c8e', '#beb29c', '#9d958a', '#b0a792', '#a8a092', '#c0b7a4', '#989086'][i], 0, 0, 128, 128);
        for (let n = 0; n < 30; n++) box(n % 2 ? '#0000000f' : '#ffffff14', hash(n, i) * 110, hash(i, n) * 110, 8 + hash(n, 2) * 24, 6 + hash(2, n) * 20);
        continue;
      }
      box(wall, 0, 0, 128, 128);
      for (let n = 0; n < 18; n++) box(n % 2 ? '#00000010' : '#ffffff18', hash(n, i + r) * 112, hash(i + r, n) * 112, 6 + hash(n, 3) * 22, 4 + hash(3, n) * 18);
      const door = (a, w, h, col) => {
          box(trim, a - 4, 128 - h - 4, w + 8, h + 4);
          box(col, a, 128 - h, w, h);
          box('#00000040', a + w / 2 - 1, 128 - h, 2, h);
          for (const s of [0.12, 0.56]) box('#ffffff2a', a + 4, 128 - h * (1 - s), w - 8, h * 0.3);
        },
        window_ = (a, b, w, h, col) => {
          box(trim, a - 4, b - 4, w + 8, h + 8);
          box(col, a, b, w, h);
          box('#1f2d38', a + 4, b + 5, w / 2 - 6, h * 0.42);
          box('#1f2d38', a + w / 2 + 2, b + 5, w / 2 - 6, h * 0.42);
          for (let q = 0; q < 4; q++) box('#00000026', a + 3, b + h * 0.58 + q * 5, w - 6, 2);
        },
        roll = (a, w, h, col) => {
          box('#3a3a3e', a - 3, 128 - h - 3, w + 6, h + 3);
          box(col, a, 128 - h, w, h);
          for (let q = 0; q < h; q += 6) box('#00000022', a, 128 - h + q, w, 2);
        };
      if (r < 3) box(['#8a5a3a', '#5d6a74', '#9a3f34', '#44607a', '#b0834c', '#4b6b46', '#8b4f63', '#5f5478'][i], 0, 112, 128, 16); // barrado
      if (r === 0) {
        window_(8, 38, 30, 44, wood);
        door(51, 26, 84, wood);
        window_(90, 38, 30, 44, wood);
      } else if (r === 1) {
        roll(6, 58, 88, i % 2 ? '#c9cdd2' : '#d8d2c4');
        door(76, 20, 82, wood);
        window_(103, 42, 20, 38, wood);
      } else if (r === 2) {
        roll(6, 52, 74, '#cfd3d6');
        roll(70, 52, 74, '#cfd3d6');
        box(['#c4261c', '#1f5fa8', '#1f8a4c', '#e08a12', '#8a2f9a', '#c4261c', '#13708a', '#2b2f3a'][i], 0, 14, 128, 30);
        x.fillStyle = '#fff';
        x.font = '900 19px Arial, sans-serif';
        x.textAlign = 'center';
        x.textBaseline = 'middle';
        x.fillText(['MERCADINHO', 'FARMÁCIA', 'PADARIA', 'BAR E LANCHE', 'MODAS', 'AÇOUGUE', 'RAÇÕES', 'CELULAR'][i], X + 64, Y + 30, 118);
      } else if (r === 3) {
        for (const a of [12, 50, 88]) window_(a, 34, 28, 50, wood);
        box(trim, 0, 0, 128, 6);
        box('#e9e4d8', 0, 100, 128, 5);
      } else if (r === 4) {
        /* platibanda: moldura e desenho geométrico, diferente em cada cor */
        box(trim, 0, 0, 128, 18);
        box(trim, 0, 104, 128, 14);
        x.fillStyle = trim;
        for (let a = 0; a < 4; a++) {
          const cx = X + 16 + a * 32,
            cy = Y + 61;
          x.beginPath();
          if (i % 4 === 0) x.moveTo(cx, cy - 28), x.lineTo(cx + 13, cy), x.lineTo(cx, cy + 28), x.lineTo(cx - 13, cy);
          else if (i % 4 === 1) x.arc(cx, cy, 13, 0, TAU);
          else if (i % 4 === 2) x.rect(cx - 11, cy - 24, 22, 10), x.rect(cx - 7, cy - 8, 14, 10), x.rect(cx - 3, cy + 8, 6, 14);
          else x.moveTo(cx - 14, cy + 26), x.lineTo(cx, cy - 26), x.lineTo(cx + 14, cy + 26);
          x.fill();
        }
      }
    }
  return c;
}
const gloriaFloors = (home) => home.floors;
/* parede com um pedaço da folha: a e b são os pés, y0 e y1 as alturas */
function gloriaQuad(m, p, col, row, out, u1 = 1) {
  const n = unit(out),
    U = (q) => (col + 0.015 + q * u1 * 0.97) / 8,
    V = (q) => (row + 0.985 - q * 0.97) / 8,
    v = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([a, b], i) => ({ p: m.move(p[i]), n, c: [U(a), V(b), 0] })),
    e = cross(sub3(p[1], p[0]), sub3(p[2], p[0])),
    turned = e[0] * n[0] + e[1] * n[1] + e[2] * n[2] > 0;
  for (const t of turned ? [[2, 1, 0], [3, 2, 0]] : [[0, 1, 2], [0, 2, 3]]) m.tris.push({ v: t.map((k) => v[k]), mat: 2.01 });
}
function raiseCasa(m, home, seed) {
  const [a, b, c, d] = home.pts,
    h = (k) => hash(seed, k + 0.4),
    col = Math.floor(h(2) * 8),
    wide = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1,
    deep = Math.hypot(d[0] - a[0], d[1] - a[1]) || 1,
    out = [(a[0] - d[0]) / deep, 0, (a[1] - d[1]) / deep], // para a rua
    right = [(b[0] - a[0]) / wide, 0, (b[1] - a[1]) / wide],
    n = home.floors,
    top = n * TOWN_FLOOR,
    at = (q, r, y) => [lerp(lerp(a[0], b[0], q), lerp(d[0], c[0], q), r), y, lerp(lerp(a[1], b[1], q), lerp(d[1], c[1], q), r)],
    minus = right.map((v) => -v),
    ground = h(3) < 0.52 ? 0 : h(3) < 0.78 ? 1 : 2;
  gloriaQuad(m, [at(0, 0, 0), at(1, 0, 0), at(1, 0, TOWN_FLOOR), at(0, 0, TOWN_FLOOR)], col, ground, out);
  if (n > 1) gloriaQuad(m, [at(0, 0, TOWN_FLOOR), at(1, 0, TOWN_FLOOR), at(1, 0, top), at(0, 0, top)], col, 3, out);
  if (h(6) < 0.2) {
    /* laje reta com caixa-d'água azul */
    for (const [p, q, o] of [[at(0, 0, 0), at(0, 1, 0), minus], [at(1, 0, 0), at(1, 1, 0), right], [at(0, 1, 0), at(1, 1, 0), out.map((v) => -v)]]) gloriaQuad(m, [p, q, [q[0], top + 4, q[2]], [p[0], top + 4, p[2]]], col, 6, o);
    gloriaQuad(m, [at(0, 0, top), at(1, 0, top), at(1, 0, top + 4), at(0, 0, top + 4)], col, 6, out);
    gloriaQuad(m, [at(0, 0, top + 4), at(1, 0, top + 4), at(1, 1, top + 4), at(0, 1, top + 4)], Math.floor(h(7) * 8), 7, [0, 1, 0]);
    if (deep > 40) {
      const q = at(0.7, 0.62, top + 4);
      m.cone(q[0], q[1], q[2], 5.4, 6, 8, 10, '#2f72c0', SATIN);
      m.cone(q[0], q[1] + 8, q[2], 6.3, 2, 1.6, 10, '#3f86d8', SATIN);
    }
    return;
  }
  const rim = top + 11,
    eave = top + 3,
    ridge = eave + Math.min(17, deep * 0.24),
    tile = Math.floor(h(5) * 8);
  /* platibanda na frente, com espessura */
  gloriaQuad(m, [at(0, 0, top), at(1, 0, top), at(1, 0, rim), at(0, 0, rim)], col, 4, out);
  const k = 2.6 / deep;
  m.face([at(0, 0, rim), at(1, 0, rim), at(1, k, rim), at(0, k, rim)], GLORIA_TRIM[col], MATTE, at(0.5, 0.5, 0));
  m.face([at(0, k, rim), at(1, k, rim), at(1, k, eave), at(0, k, eave)], GLORIA_WALLS[col], MATTE, at(0.5, -1, top));
  for (const [q, o] of [[0, minus], [1, right]]) {
    gloriaQuad(m, [at(q, 0, 0), at(q, 1, 0), at(q, 1, eave), at(q, 0, eave)], col, 6, o);
    m.face([at(q, k, eave), at(q, 1, eave), at(q, 0.52, ridge)], GLORIA_WALLS[col], MATTE, at(0.5, 0.5, 0));
    m.face([at(q, 0, eave), at(q, k, eave), at(q, k, rim), at(q, 0, rim)], GLORIA_WALLS[col], MATTE, at(0.5, 0.5, 0));
  }
  gloriaQuad(m, [at(0, 1, 0), at(1, 1, 0), at(1, 1, eave), at(0, 1, eave)], col, 6, out.map((v) => -v));
  const up = (s) => [out[0] * s * 0.45, 1, out[2] * s * 0.45],
    span = Math.min(1, wide / 60);
  gloriaQuad(m, [at(0, k, eave), at(1, k, eave), at(1, 0.52, ridge), at(0, 0.52, ridge)], tile, 5, up(1), span);
  gloriaQuad(m, [at(0, 1.05, eave - 1.5), at(1, 1.05, eave - 1.5), at(1, 0.52, ridge), at(0, 0.52, ridge)], tile, 5, up(-1), span);
  m.rod(at(0, 0.52, ridge), at(1, 0.52, ridge), 1.1, '#a34e2e', MATTE, 5);
  if (h(8) < 0.16) m.rod(at(0.8, 0.75, eave), at(0.8, 0.75, ridge + 9), 0.35, '#8b9099', SATIN, 4); // antena
}

/* ---------- lugares de verdade ---------- */
const gable = (m, w, l, y, rise, col, wall, over = 3) => {
  /* telhado de duas águas ao longo de z */
  for (const s of [-1, 1]) m.face([[s * (w / 2 + over), y - 1, -l / 2 - over], [s * (w / 2 + over), y - 1, l / 2 + over], [0, y + rise, l / 2 + over], [0, y + rise, -l / 2 - over]], col, MATTE, [0, 0, 0]);
  for (const s of [-1, 1]) m.face([[-w / 2, y, (s * l) / 2], [w / 2, y, (s * l) / 2], [0, y + rise, (s * l) / 2]], wall, MATTE, [0, 0, 0]);
  for (let q = 1; q < 6; q++) for (const s of [-1, 1]) m.rod([(s * (w / 2 + over) * q) / 6, y - 1 + (rise + 1) * (1 - q / 6) + 0.3, -l / 2 - over], [(s * (w / 2 + over) * q) / 6, y - 1 + (rise + 1) * (1 - q / 6) + 0.3, l / 2 + over], 0.5, '#9c4a2c', MATTE, 4);
  m.rod([0, y + rise, -l / 2 - over], [0, y + rise, l / 2 + over], 1.2, '#a34e2e', MATTE, 5);
};
const crossOn = (m, x, y, z, s, col = '#f6f1e2') => {
  m.box(x, y, z, 1.4 * s, 13 * s, 1.4 * s, col, SATIN);
  m.box(x, y + 7.6 * s, z, 7 * s, 1.4 * s, 1.4 * s, col, SATIN);
};
/* letreiro lido dos dois lados, porque a cidade pode aparecer girada */
const bothWays = (m, w, h, y, z, col, text, dot, ink) => {
  m.box(0, y, z, w, h, 2.4, col, SATIN);
  for (const yaw of [0, Math.PI]) m.at(0, y + h / 2, z, 1, yaw, () => drawLetters(m, text, dot, 0, 0, 1.8, ink));
};
const church = (big) => (m) => {
  const w = big ? 62 : 34,
    l = big ? 116 : 56,
    h = big ? 56 : 32,
    z0 = big ? -14 : -7,
    W_ = '#f7f2e4',
    T_ = big ? '#e6b23c' : '#5b9fd4';
  m.at(0, 0, z0, 1, 0, () => {
    m.box(0, 0, 0, w, h, l, W_, MATTE);
    gable(m, w, l, h, w * 0.32, '#c4683c', W_);
    m.box(0, 0, 0, w + 1.6, 6, l + 1.6, T_, MATTE);
    for (const s of [-1, 1])
      for (let i = 0; i < (big ? 5 : 3); i++) {
        const z = -l / 2 + ((i + 0.7) * l) / (big ? 5.4 : 3.4);
        m.box((s * w) / 2, h * 0.34, z, 1.4, h * 0.38, big ? 8 : 6, '#4f7f9e', GLASS);
        m.ball((s * w) / 2, h * 0.72, z, big ? 4 : 3, '#4f7f9e', GLASS, 10, 1, 0.3);
      }
    if (big) for (const s of [-1, 1]) m.box(s * (w / 2 + 8), 0, -l / 2 + 26, 18, 32, 44, W_, MATTE), m.box(s * (w / 2 + 8), 32, -l / 2 + 26, 20, 2, 46, '#b85a34', MATTE);
  });
  const f = z0 + l / 2;
  /* fachada e torre */
  m.box(0, 0, f + 1, w + 6, h + w * 0.3, 5, W_, MATTE);
  for (const s of [-1, 1]) m.box((s * (w + 2)) / 2, 0, f + 2, 5, h + w * 0.3 + 3, 7, T_, MATTE), m.cone((s * (w + 2)) / 2, h + w * 0.3 + 3, f + 2, 3.4, 0.2, 9, 8, T_, MATTE);
  const t = big ? 26 : 13,
    th = big ? 104 : 54,
    tz = f + (big ? 8 : 4);
  m.box(0, 0, tz, t, th, t, W_, MATTE);
  for (const y of [h * 0.86, th - t * 0.95, th]) m.box(0, y, tz, t + 3, 2.4, t + 3, T_, MATTE);
  for (const yaw of [0, Math.PI / 2, Math.PI, -Math.PI / 2])
    m.at(0, 0, tz, 1, yaw, () => {
      m.box(0, th - t * 0.85, t / 2, t * 0.4, t * 0.5, 0.8, '#2b2f38', MATTE);
      m.ball(0, th - t * 0.35, t / 2, t * 0.2, '#2b2f38', MATTE, 10, 1, 0.3);
    });
  m.ball(0, th - t * 0.6, tz, t * 0.2, '#c9962f', PAINT, 10);
  m.cone(0, th + 2, tz, t * 0.72, 0.4, t * 1.15, 4, T_, SATIN);
  crossOn(m, 0, th + t * 1.05, tz, big ? 1.4 : 0.8);
  /* porta, óculo e escada */
  m.box(0, 0, tz + t / 2, t * 0.52, t * 0.92, 1.2, '#5a3320', SATIN);
  m.ball(0, t * 0.92, tz + t / 2, t * 0.26, '#5a3320', SATIN, 12, 1, 0.3);
  m.ball(0, h * 0.98, tz + t / 2, t * 0.17, '#8fd0f0', GLASS, 12, 1, 0.4);
  for (const s of [-1, 1]) m.box(s * w * 0.35, h * 0.36, f + 3.4, w * 0.12, h * 0.34, 1.4, '#4f7f9e', GLASS);
  for (let i = 0; i < 3; i++) m.box(0, -1, tz + t / 2 + 4 + i * 3.4, t + 16 - i * -4, 5 - i * 1.5, 5, '#cfc6b2', MATTE);
};
const barracks = (m) => {
  const S_ = '#b79a66',
    G_ = '#5c5a3c';
  m.box(0, -1, 0, 186, 1.6, 126, '#8d8067', MATTE);
  /* muro com guaritas */
  for (const s of [-1, 1]) {
    m.box(s * 92, 0, 0, 4, 16, 126, S_, MATTE);
    m.box(s * 92, 16, 0, 5.4, 1.8, 126, G_, MATTE);
    for (const z of [-60, 60]) {
      m.box(s * 88, 0, z, 15, 34, 15, S_, MATTE);
      m.box(s * 88, 22, z, 16, 7, 16, '#2a2d2a', GLASS);
      m.cone(s * 88, 34, z, 13, 1, 9, 4, '#4c5134', MATTE);
    }
  }
  m.box(0, 0, -61, 184, 16, 4, S_, MATTE);
  m.box(0, 16, -61, 184, 1.8, 5.4, G_, MATTE);
  for (const s of [-1, 1]) m.box(s * 60, 0, 61, 62, 16, 4, S_, MATTE), m.box(s * 60, 16, 61, 62, 1.8, 5.4, G_, MATTE), m.box(s * 28, 0, 61, 5, 40, 6, G_, MATTE);
  bothWays(m, 62, 15, 34, 61, '#3f4530', 'CAATINGA', 1.18, '#f3dfa6');
  for (let i = 0; i < 7; i++) m.rod([-24 + i * 8, 0, 60], [-24 + i * 8, 15, 60], 0.5, '#23262a', SATIN, 5);
  /* prédio, torre d'água camuflada e bandeira */
  m.box(-22, 0, -32, 108, 27, 40, '#cdb487', MATTE);
  m.box(-22, 27, -32, 112, 3, 44, G_, MATTE);
  for (let i = 0; i < 7; i++) m.box(-66 + i * 15, 10, -11.8, 8, 9, 0.8, '#26333c', GLASS);
  m.box(-22, 0, -11.6, 11, 19, 1, '#3b3322', SATIN);
  for (const [x, z] of [[-50, -36], [-30, -28], [-4, -36], [14, -28]]) m.box(x, 30, z, 12, 4, 9, '#8f949c', SATIN);
  for (const [x, z] of [[-9, -9], [9, -9], [-9, 9], [9, 9]]) m.rod([64 + x, 0, -36 + z], [64 + x * 0.8, 40, -36 + z * 0.8], 1.2, '#4d5134', SATIN, 6);
  m.cone(64, 40, -36, 14, 14, 18, 14, '#8d8455', MATTE);
  for (let i = 0; i < 9; i++) m.ball(64 + Math.cos(i * 2.4) * 13, 44 + (i % 4) * 4, -36 + Math.sin(i * 2.4) * 13, 5, ['#6b4a2e', '#5f6b3e', '#c9b07a'][i % 3], MATTE, 7, 0.7);
  m.cone(64, 58, -36, 15, 1, 6, 14, '#4c5134', MATTE);
  m.rod([64, 0, 24], [64, 62, 24], 0.9, '#d5d9de', SATIN, 7);
  m.box(74, 47, 24, 19, 13, 0.7, '#1f9a4c', SATIN);
  m.face([[66.5, 53.5, 24.6], [74, 58.6, 24.6], [81.5, 53.5, 24.6], [74, 48.4, 24.6]], '#ffd23f', SATIN, [74, 53, 0]);
  m.ball(74, 53.5, 24.5, 2.7, '#24428f', SATIN, 10, 1, 0.3);
  /* sacos de areia */
  for (const s of [-1, 1]) for (let i = 0; i < 10; i++) m.ball(s * 28 + (i % 5) * s * 7, 2.4 + Math.floor(i / 5) * 4, 52, 4, i % 2 ? '#c2a673' : '#ad9260', MATTE, 7, 0.62, 0.8);
};
const TARPS = ['#e2392c', '#2f7fd6', '#f2c230', '#2f9a5c', '#ff8a2a', '#f4f0e4'];
const stall = (i) =>
  new Mesh((m) => {
    const col = TARPS[i % 6],
      two = TARPS[(i + 2) % 6];
    for (const x of [-11, 11]) for (const z of [-8, 8]) m.rod([x, -6, z], [x, z > 0 ? 23 : 27, z], 0.6, '#7a5a38', MATTE, 5);
    for (let k = 0; k < 4; k++) m.face([[-13 + k * 6.5, 28, -10], [-6.5 + k * 6.5, 28, -10], [-6.5 + k * 6.5, 22, 11], [-13 + k * 6.5, 22, 11]], k % 2 ? two : col, MATTE, [0, 0, 0]);
    m.box(0, 9, 0, 23, 1.6, 14, '#a9804e', MATTE);
    for (let k = 0; k < 12; k++) m.ball(-9 + (k % 6) * 3.7, 12, k < 6 ? -3 : 3, 1.9, ['#f28c1e', '#c4261c', '#5aa03a', '#f2d23a', '#7a3a8a', '#e8b06a'][(k + i) % 6], MATTE, 6, 0.8);
  });
const stalls = [0, 1, 2, 3, 4, 5].map(stall);
const market = (m) => {
  m.box(0, -1, 0, 196, 2, 126, '#a59c8c', MATTE);
  for (let i = 0; i < 6; i++) for (const s of [-1, 1]) m.box(-85 + i * 34, 0, s * 54, 4, 30, 4, '#d8cfba', MATTE);
  m.at(0, 0, 0, 1, Math.PI / 2, () => gable(m, 122, 190, 30, 20, '#b9c2c9', '#d8cfba', 4));
  bothWays(m, 74, 14, 32, 66, '#1f7a4c', 'FEIRA', 1.5, '#fff6d8');
  for (let i = 0; i < 10; i++) m.box(-80 + (i % 5) * 40, 0, i < 5 ? -28 : 28, 26, 10, 12, TARPS[i % 6], MATTE);
};
const plainHall = (w, l, text, col) => (m) => {
  m.box(0, 0, 0, w, 30, l, '#efe8d8', MATTE);
  m.box(0, 0, 0, w + 1.4, 9, l + 1.4, col, MATTE);
  m.box(0, 30, 0, w + 5, 3, l + 5, col, MATTE);
  m.box(0, 33, 0, w - 8, 1, l - 8, '#b5aa98', MATTE);
  for (const s of [-1, 1]) for (let i = 0; i < Math.floor(w / 17); i++) m.box(-w / 2 + 12 + i * 17, 13, (s * l) / 2, 10, 10, 1.4, '#2f4654', GLASS);
  bothWays(m, text.length * 9.5 + 14, 15, 33, l / 2 - 6, col, text, 1.45, '#ffffff');
};
const GLORIA_BUILDS = {
  igreja: [church(true), 104],
  capela: [church(false), 54],
  quartel: [barracks, 40],
  feira: [market, 50],
  rodoviaria: [plainHall(176, 86, 'RODOVIARIA', '#1f5fa8'), 48],
  escola: [plainHall(166, 96, 'ESCOLA', '#c4622a'), 48],
};

/* ---------- coisas da rua ---------- */
const mandacaru = new Mesh((m) => {
  const G_ = '#4f8a4a',
    limb_ = (pts, r) => {
      cord(m, curve(pts, 4), r, G_, MATTE, 9);
      const e = pts[pts.length - 1];
      m.ball(...e, r, G_, MATTE, 9);
      m.ball(e[0], e[1] + r * 1.1, e[2], r * 0.55, '#d8436a', MATTE, 7);
    };
  limb_([[0, -6, 0], [0, 26, 0], [0.5, 54, 0]], 4.2);
  limb_([[0, 16, 0], [10, 18, 2], [14, 26, 3], [14, 44, 3]], 3.1);
  limb_([[0, 24, 0], [-9, 26, -3], [-13, 33, -4], [-13, 50, -4]], 3);
  limb_([[0, 12, 0], [-2, 13, 9], [-3, 20, 13], [-3, 32, 13]], 2.6);
});
const juazeiro = new Mesh((m) => {
  cord(m, [[0, -8, 0], [1, 10, 0], [-1, 24, 1]], 3.6, '#6d5238', MATTE, 8);
  for (let i = 0; i < 11; i++) {
    const a = i * 2.4,
      r = i ? 9 + (i % 3) * 5 : 0;
    m.ball(Math.cos(a) * r, 33 + (i % 4) * 4, Math.sin(a) * r, 11, ['#4c7d35', '#5f9440', '#3f6d30', '#6fa04a'][i % 4], MATTE, 8, 0.72);
  }
});
breakable(mandacaru, false, 'wood', '#4f8a4a', '#d8436a');
breakable(juazeiro, true, 'wood', '#6d5238', '#5f9440');
for (const s of stalls) breakable(s, false, 'wood', '#a9804e', '#f28c1e', '#e2392c');
/* carro popular estacionado */
const popCars = ['#e9e7e2', '#c4261c', '#3b404a', '#2f62c4', '#b9bfc7', '#e0a020'].map((col) => {
  const mesh = new Mesh((m) => {
    const cut = (x, w, y, h) => [[x, y, -w], [x, y + h * 0.65, -w - 0.7], [x, y + h, -w * 0.9], [x, y + h, w * 0.9], [x, y + h * 0.65, w + 0.7], [x, y, w]];
    m.loft([cut(-21, 9.4, 5, 8), cut(-19, 10.6, 3.8, 11), cut(0, 11, 3.4, 11), cut(12, 11, 3.4, 10), cut(20, 10.2, 3.8, 7.6), cut(22, 8.8, 5, 5)], col, PAINT);
    const roof = (x, w, h) => [[x, 13, -9.8], [x * 0.94, 13 + h, -w], [x * 0.94, 13 + h, w], [x, 13, 9.8]];
    m.loft([roof(-20, 7.4, 0.6), roof(-15, 8, 9)], '#1c2730', GLASS);
    m.loft([roof(-15, 8, 9.1), roof(1, 8.2, 9.1)], col, PAINT);
    m.loft([roof(1, 8.2, 9), roof(11, 7.8, 0.4)], '#1c2730', GLASS);
    for (const s of [-1, 1]) {
      m.box(-7, 15, s * 9.1, 17, 5, 0.7, '#1c2730', GLASS);
      m.ball(20.6, 9, s * 7, 1.8, '#fff4d0', GLASS, 7);
      m.box(-21, 11, s * 8, 0.8, 3, 2.2, '#c22a22', SATIN);
      for (const x of [-13, 13]) m.rod([x, 4.6, s * 8], [x, 4.6, s * 11.4], 4.6, '#17181c', MATTE, 12), m.rod([x, 4.6, s * 11.2], [x, 4.6, s * 11.8], 2.7, '#a9aeb6', PAINT, 8);
    }
  });
  breakable(mesh, false, 'metal', '#c9ced8', col);
  return mesh;
});
/* bandeirinhas de um lado ao outro da rua */
const bunting = new Mesh((m) => {
  for (const s of [-1, 1]) m.rod([0, -8, s * 60], [0, 66, s * 60], 1.1, '#8a6a44', MATTE, 6);
  for (let i = 0; i < 24; i++) {
    const t = i / 23,
      z = lerp(-59, 59, t),
      y = 64 - Math.sin(t * Math.PI) * 11;
    if (i < 23) m.rod([0, y, z], [0, 64 - Math.sin(((i + 1) / 23) * Math.PI) * 11, lerp(-59, 59, (i + 1) / 23)], 0.22, '#e8e4da', MATTE, 3);
    /* deitadas o bastante para aparecer de cima */
    m.face([[0, y, z - 2.1], [0, y, z + 2.1], [5, y - 4.4, z + 2.1], [3.4, y - 3, z], [5, y - 4.4, z - 2.1]], ['#ff4f5e', '#ffd23f', '#3fb8ff', '#5dda7a', '#ff8ad0', '#ffffff'][i % 6], MATTE, [4, y - 40, z]);
    m.face([[0, y, z - 2.1], [0, y, z + 2.1], [5, y - 4.4, z + 2.1], [3.4, y - 3, z], [5, y - 4.4, z - 2.1]], ['#ff4f5e', '#ffd23f', '#3fb8ff', '#5dda7a', '#ff8ad0', '#ffffff'][i % 6], MATTE, [4, y + 40, z]);
  }
});

/* ---------- a cidade montada ---------- */
{
  const G = PLACES.gloria,
    marks = GLORIA.marks.map(([kind, v, u, w, h]) => ({ kind, x: u - GLORIA.size[2], y: v, w, h }));
  /* a avenida de contorno não existe no mapa: ela fecha a volta na cidade */
  Object.assign(G, { floors: gloriaFloors, kerb: 1.2, kerbCol: '#cfc2a4', trees: 9 });
  const blocks = townBlocksOf(G, raiseCasa);
  for (const k of marks) {
    const [build, top] = GLORIA_BUILDS[k.kind],
      [x0, x1, y0, y1] = [k.x - k.w / 2, k.x + k.w / 2, k.y - k.h / 2, k.y + k.h / 2];
    blocks.push({ mesh: new Mesh(build), homes: [{ pts: [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], x0, x1, y0, y1, top }], sy: 1, x: k.x, y: k.y, r: Math.hypot(k.w, k.h) / 2 });
  }
  const near = (kind) => marks.find((k) => k.kind === kind),
    fair_ = near('feira'),
    away = (a, b, extra) => marks.some((k) => Math.abs(k.x - a) < k.w / 2 + extra && Math.abs(k.y - b) < k.h / 2 + extra);
  G.look = {
    light: { ground: '#b08d5c', speck: '#8c6d42', edge: '#c7a876', road: '#5f5a55', sun: [3.1, 2.5, 1.62], sky: [0.44, 0.58, 0.8], bounce: [0.42, 0.33, 0.21], fog: [0.8, 0.77, 0.68] },
    facades: drawGloria,
    blocks,
    lines: townLinesOf(G.map, 50, false),
    palm: mandacaru,
    tree: [juazeiro, juazeiro, flameTree],
    cars: popCars,
    parkOn: 48,
    signs: ['Avenida Antônio Alves Feitosa', 'Avenida Manoel Venâncio Cunha', 'Avenida Lourival Batista', 'Rua Senador Leite Neto', 'Rua Padre José de Anchieta', 'Rua Monte Alegre', 'Rua Quinze de Agosto', 'Rua Frei Paulo', 'Rua Boca da Mata'],
    short: { 'Avenida Antônio Alves Feitosa': 'Av. Antônio A. Feitosa', 'Avenida Manoel Venâncio Cunha': 'Av. Manoel Venâncio', 'Avenida Lourival Batista': 'Av. Lourival Batista' },
    keepOff: (a, b) => away(a, b, 12),
    /* barracas da feira perto do mercado e das praças, e bandeirinhas nas ruas do centro */
    extra(t, add) {
      const F = townField,
        big = near('igreja');
      t.over = [];
      townMap.streets.forEach((s, n) => {
        for (let i = 0; i + 1 < s.pts.length; i++) {
          const [a, b] = [s.pts[i], s.pts[i + 1]],
            len = Math.hypot(b[0] - a[0], b[1] - a[1]),
            c = (b[0] - a[0]) / len,
            e = (b[1] - a[1]) / len,
            free = (d) => !townMap.nodes.some((q, j) => townMap.links[j].length > 2 && Math.hypot(q[0] - a[0] - c * d, q[1] - a[1] - e * d) < 96);
          for (let d = 60; d < len - 50; d += 34) {
            const u = a[0] + c * d,
              v = a[1] + e * d,
              k = hash(n * 7 + i, d + 0.3);
            if (Math.hypot(u - fair_.x, v - fair_.y) < 560 && k < 0.7 && free(d))
              for (const w of [-1, 1]) {
                const p = [u - e * w * (s.half - 11), v + c * w * (s.half - 11)];
                if (fieldAt(F.road, ...p) < -7) add({ mesh: stalls[Math.floor(hash(d, n + w) * 6)], r: 11, yaw: Math.atan2(e, c) * 1 + (t.side < 0 ? Math.PI : 0) + (w > 0 ? Math.PI : 0), t: 3 }, ...p);
              }
          }
          for (let d = 110; d < len - 90; d += 190) {
            const u = a[0] + c * d,
              v = a[1] + e * d;
            if (Math.hypot(u - big.x, v - big.y) > 1500 || s.half > 50 || !free(d)) continue;
            const [x, y] = fromTown(t, u, v);
            t.over.push({ x, y, yaw: -Math.atan2(e, c) + (t.side < 0 ? Math.PI : 0), s: (s.half + 8) / 60 });
          }
        }
      });
    },
  };
}
