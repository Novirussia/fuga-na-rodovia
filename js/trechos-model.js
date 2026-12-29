/* ---------- túnel e ponte em 3D ----------
   Cada trecho é montado em pedaços que acompanham a curva da estrada. Nas peças, x é a largura da pista
   e z é o comprimento, com o sul (de onde se chega primeiro) em +z */
const TRECHO_N = 18, // pedaços por trecho
  TRECHO_L = TRECHO.len / TRECHO_N,
  TRECHO_HALF = ROAD / 2;
/* meio teto da montanha: [distância do meio da pista, altura]. A aba de fora entra no chão */
const TRECHO_ROOF = [
  [0, 170],
  [60, 167],
  [120, 160],
  [180, 149],
  [235, 134],
  [272, 119],
  [312, 107],
  [352, 100],
  [392, 101],
  [432, 101],
  [470, 74],
  [520, -8],
];
function trechoRoofAt(x) {
  for (let i = 1; i < TRECHO_ROOF.length; i++) {
    const [a, b] = [TRECHO_ROOF[i - 1], TRECHO_ROOF[i]];
    if (x <= b[0]) return lerp(a[1], b[1], (x - a[0]) / (b[0] - a[0]));
  }
  return -8;
}
const trechoGrey = (v) => [v, v, v];
/* retângulo de cantos redondos, deitado, na altura y */
const trechoRound = (x, y, z, a, b, n = 20) =>
  Array.from({ length: n }, (_, i) => {
    const q = (i / n) * TAU,
      c = Math.cos(q),
      s = Math.sin(q);
    return [x + Math.sign(c) * Math.abs(c) ** 0.45 * a, y, z + Math.sign(s) * Math.abs(s) ** 0.45 * b];
  });
/* cano de 12 lados que passa por vários pontos, numa pele só (leve no celular) */
function trechoPipe(m, pts, r, col, mat) {
  const rings = pts.map((p, i) => {
    const d = unit(sub3(pts[Math.min(i + 1, pts.length - 1)], pts[Math.max(i - 1, 0)])),
      u = unit(cross(d, Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])),
      v = cross(d, u);
    return Array.from({ length: 12 }, (_, k) => {
      const c = Math.cos((k / 12) * TAU) * r,
        e = Math.sin((k / 12) * TAU) * r;
      return [p[0] + u[0] * c + v[0] * e, p[1] + u[1] * c + v[1] * e, p[2] + u[2] * c + v[2] * e];
    });
  });
  m.skin(rings, col, mat, true);
}
/* poste curto com a ponta arredondada */
function trechoPost(m, x, z, h, r, col, mat) {
  m.skin(
    [
      [0, r * 0.75],
      [h - r, r * 0.75],
      [h - r * 0.4, r * 1.3],
      [h + r * 0.7, r],
      [h + r * 1.2, 0.3],
    ].map(([y, q]) => Array.from({ length: 12 }, (_, k) => [x + Math.cos((k / 12) * TAU) * q, y, z + Math.sin((k / 12) * TAU) * q])),
    col,
    mat,
  );
}

/* cone de obra: quebra fácil */
const trechoConeMesh = new Mesh((m) => {
  m.skin(
    [0, 2.4, 3.2].map((y, i) => trechoRound(0, y, 0, 8 - i, 8 - i)),
    '#23262d',
    SATIN,
    true,
  );
  const r = (y) => lerp(5.6, 1.5, (y - 3) / 19);
  [3, 8, 12.5, 16, 22].reduce((a, b, i) => (m.cone(0, a, 0, r(a), r(b), b - a, 16, i % 2 ? '#f4f5f7' : '#ff6a13', PAINT), b));
  m.ball(0, 22, 0, 1.7, '#ff6a13', PAINT, 12);
});
breakable(trechoConeMesh, false, 'wood', '#ff6a13', '#f4f5f7');

/* ---------- túnel ---------- */
/* parede curva com faixa de azulejo, meia costela e a fita de lâmpadas, dos dois lados */
const trechoWall = new Mesh((m) => {
  const z = TRECHO_L / 2 + 2,
    R = TRECHO_HALF,
    face = [
      [12, -6, '#77736c'],
      [19, 10, '#8b867e'],
      [23, 22, '#8b867e'],
      [23, 22, '#dfe9e4'],
      [25, 37, '#eef6f1'],
      [23, 52, '#dfe9e4'],
      [23, 52, '#2f8f86'],
      [21.5, 57, '#2f8f86'],
      [21.5, 57, '#a29d93'],
      [16, 75, '#a29d93'],
      [10, 90, '#97928a'],
      [4, 100, '#8b867e'],
      [3, 106, '#b9b4aa'],
      [10, 111, '#b9b4aa'],
      [26, 110, '#8b867e'],
      [42, 103, '#77736c'],
      [50, 80, '#6a665f'],
      [52, -6, '#5d5952'],
    ];
  for (const s of [-1, 1]) {
    m.skin(
      [-z, z].map((at) => face.map(([x, y]) => [s * (R + x), y, at])),
      (_, i) => rgb(face[i][2]),
      SATIN,
    );
    /* juntas dos azulejos */
    for (let i = -2; i <= 2; i++) {
      const at = (i / 5) * TRECHO_L;
      for (const [y0, x0, y1, x1] of [[22, 22.6, 37, 24.6], [37, 24.6, 52, 22.6]])
        m.face([[s * (R + x0), y0, at - 0.7], [s * (R + x0), y0, at + 0.7], [s * (R + x1), y1, at + 0.7], [s * (R + x1), y1, at - 0.7]], '#8fa5a0', MATTE, [s * (R + 60), 37, at]);
    }
    const rib = -TRECHO_L / 2 + 6;
    trechoPipe(m, [[s * (R + 14), -4, rib], [s * (R + 22), 26, rib], [s * (R + 20), 58, rib], [s * (R + 9), 90, rib], [s * (R + 3), 105, rib], [s * (R + 12), 112, rib]], 4.2, '#c6c0b4', SATIN);
    m.rod([s * (R + 6), 104, -z * 0.56], [s * (R + 6), 104, z * 0.72], 3.4, '#3b3a38', SATIN, 12);
    m.rod([s * (R + 3.6), 101.5, -z * 0.52], [s * (R + 3.6), 101.5, z * 0.68], 2.6, '#ffd58a', LIT, 12);
    /* balizas baixas, para ler a parede de cima */
    trechoPost(m, s * (R + 15), TRECHO_L / 4, 6, 2, '#ffb224', LIT);
  }
});
/* meia cobertura de um lado (s). Fechada parece a própria montanha; a pintura vem da cor do chão */
const trechoRoofPiece = (s, v) =>
  new Mesh((m) => {
    const z = TRECHO_L / 2 + 2,
      rings = [-z, -z / 2, 0, z / 2, z].map((at, r) =>
        TRECHO_ROOF.map(([x, y], i) => {
          const rough = r % 4 && i && i < TRECHO_ROOF.length - 1 ? (hash(i * 3 + v, r + 0.3) - 0.5) * 13 : 0;
          return [s * x, y + rough, at];
        }),
      );
    m.skin(rings, (r, i) => trechoGrey(r % 4 ? 0.9 + hash(i + v * 7, r) * 0.13 : 0.96), MATTE, false, [0, -200, 0]);
    /* pedras e moitas soltas, para não ficar liso */
    for (let i = 0; i < 2; i++) {
      const x = 40 + hash(i + v * 9, 1.7) * 340,
        at = (hash(i, v + 2.9) - 0.5) * (TRECHO_L - 30),
        r = 6 + hash(v + 5, i) * 9;
      if (i % 2) m.ball(s * x, trechoRoofAt(x) + r * 0.2, at, r, trechoGrey(0.66 + hash(i, v) * 0.14), MATTE, 12, 0.62, 1.3);
      else
        for (let k = 0; k < 2; k++)
          m.ball(s * (x + (k - 1) * r * 0.7), trechoRoofAt(x) + r * 0.25, at + (k % 2) * r * 0.6, r * (k ? 0.75 : 0.55), trechoGrey(0.56 + k * 0.06), MATTE, 12, 0.8);
    }
  });
const trechoRoofs = [-1, 1].map((s) => [trechoRoofPiece(s, 1), trechoRoofPiece(s, 2)]);
/* altura de fora do arco da boca */
const trechoArch = (x) => 106 + 44 * Math.sqrt(Math.max(0, 1 - (x / (TRECHO_HALF + 34)) ** 2));
/* paredão de rocha em volta da boca, de um lado; abre junto com o teto */
const trechoCliffs = [-1, 1].map(
  (s) =>
    new Mesh((m) => {
      const xs = [0, 45, 90, 135, 180, 225, TRECHO_HALF + 34, TRECHO_HALF + 34, 312, 352, 392, 432, 470, 520],
        rings = xs.map((x, i) => {
          const low = i < 7 ? trechoArch(x) + 8 : -10,
            top = Math.max(low, trechoRoofAt(x) + 1);
          return [0, 0.25, 0.5, 0.75, 1].map((f, k) => [s * x, lerp(low, top, f), (k % 4 ? (hash(i * 5, k + 1.1) - 0.5) * 17 : 0) - 4]);
        });
      m.skin(rings, (i, k) => trechoGrey(0.7 + hash(i + 3, k * 2 + 0.7) * 0.22), MATTE, false, [0, 0, -300]);
    }),
);
/* pedras do arco, de um lado: elas saem da frente junto com o teto */
const trechoArches = [-1, 1].map(
  (s) =>
    new Mesh((m) => {
      const R = TRECHO_HALF + 24,
        K = 8,
        at = (t, out) => [s * Math.cos(t) * (R + out * 0.5), 108 + Math.sin(t) * (30 + out)];
      for (let i = 0; i < K; i++) {
        const t0 = (i / K) * (Math.PI / 2) + 0.004,
          t1 = ((i + 1) / K) * (Math.PI / 2) - 0.004,
          key = i === K - 1 ? 5 : 0;
        m.skin(
          [t0, (t0 + t1) / 2, t1].map((t) => {
            const [a, b] = at(t, -2 - key),
              [c, d] = at(t, 17 + key);
            return [
              [a, b, -18],
              [a, b, 10],
              [lerp(a, c, 0.15), lerp(b, d, 0.15), 14 + key],
              [lerp(a, c, 0.85), lerp(b, d, 0.85), 14 + key],
              [c, d, 10],
              [c, d, -18],
            ];
          }),
          key ? '#e8dcc0' : i % 2 ? '#b9ab92' : '#cbbfa6',
          MATTE,
          true,
        );
      }
    }),
);
/* colunas da boca e muros baixos para os lados */
const trechoJambs = new Mesh((m) => {
  const R = TRECHO_HALF;
  for (const s of [-1, 1]) {
    const x = s * (R + 38);
    [-10, 22, 54, 86].forEach((y, i) =>
      m.skin(
        [
          [0, -3],
          [3, 0],
          [29, 0],
          [32, -3],
        ].map(([h, d]) => trechoRound(x, y + h, -4, 24 + d - i, 20 + d)),
        i % 2 ? '#b9ab92' : '#cbbfa6',
        MATTE,
        true,
      ),
    );
    m.skin(
      [
        [116, 24],
        [126, 29],
        [132, 24],
        [136, 10],
      ].map(([y, a]) => trechoRound(x, y, -4, a, a - 3)),
      '#e8dcc0',
      SATIN,
      true,
    );
    m.ball(x, 144, -4, 8, '#ffd58a', LIT, 12);
    /* muro de arrimo que desce para os lados */
    for (let i = 0; i < 6; i++) {
      const at = s * (R + 76 + i * 30),
        h = 74 - i * 11;
      m.skin(
        [
          [-8, 17, 11],
          [h - 5, 16, 10],
          [h, 13, 7],
          [h + 2, 6, 3],
        ].map(([y, a, b]) => trechoRound(at, y, 2, a, b)),
        i % 2 ? '#a99c85' : '#bbae95',
        MATTE,
        true,
      );
    }
  }
});

/* ---------- ponte ---------- */
/* calçada e guarda-corpo, dos dois lados */
const trechoDeck = new Mesh((m) => {
  const z = TRECHO_L / 2 + 2,
    R = TRECHO_HALF,
    side = [
      [8, -4, '#8d8a84'],
      [10, 0.9, '#bdb8ae'],
      [36, 1, '#c9c4b9'],
      [36, 1, '#8f8b84'],
      [40, 3.4, '#a7a29a'],
      [45, 1, '#a7a29a'],
      [45, -9, '#77736c'],
      [39, -17, '#5f5c57'],
      [24, -21, '#4d4b47'],
      [10, -12, '#4d4b47'],
    ];
  for (const s of [-1, 1]) {
    m.skin(
      [-z, z].map((at) => side.map(([x, y]) => [s * (R + x), y, at])),
      (_, i) => rgb(side[i][2]),
      MATTE,
    );
    for (let i = 0; i < 4; i++) {
      const at = -TRECHO_L / 2 + ((i + 0.5) * TRECHO_L) / 4;
      trechoPost(m, s * (R + 14), at, 26, 2.8, '#e7ebf0', PAINT);
    }
    m.rod([s * (R + 14), 23, -z], [s * (R + 14), 23, z], 2.3, '#d9465a', PAINT, 12);
    m.rod([s * (R + 14), 12, -z], [s * (R + 14), 12, z], 1.6, '#e7ebf0', PAINT, 12);
  }
});
/* pilares dentro da água */
const trechoPiers = new Mesh((m) => {
  for (const s of [-1, 1]) {
    const x = s * (TRECHO_HALF + 30);
    m.skin(
      [
        [-84, 19, 30],
        [-62, 17, 28],
        [-58, 12, 18],
        [-18, 11, 16],
        [-10, 15, 21],
        [-4, 13, 19],
      ].map(([y, a, b]) => trechoRound(x, y, 0, a, b)),
      '#aba598',
      MATTE,
      true,
    );
  }
});
/* poste de luz de um lado, com o braço curto virado para a pista */
const trechoPole = new Mesh((m) => {
  for (const s of [-1, 1]) {
    const x = s * (TRECHO_HALF + 38);
    m.cone(x, 0, 0, 5, 3.4, 8, 12, '#4a515e', SATIN);
    trechoPipe(m, [[x, 6, 0], [x, 72, 0], [x - s * 4, 86, 0], [x - s * 12, 92, 0], [x - s * 24, 92, 0]], 2.2, '#8d95a1', SATIN);
    m.ball(x - s * 26, 91, 0, 4.6, '#8d95a1', SATIN, 12, 0.6, 1.5);
    m.ball(x - s * 26, 88.6, 0, 3.4, '#ffe9b0', LIT, 12, 0.6, 1.3);
  }
});
/* ponte pênsil: duas torres, cabos grossos e tirantes logo por fora do guarda-corpo.
   "d" é a distância a partir da ponta sul; o cabo desce até quase o chão no meio do vão */
const TRECHO_TOWERS = [600, 1600],
  TRECHO_TOP = 138,
  TRECHO_RED = '#d8542c';
function trechoCableH(d) {
  const [a, b] = TRECHO_TOWERS,
    half = (b - a) / 2;
  if (d > a && d < b) return 22 + (TRECHO_TOP - 22) * ((d - a - half) / half) ** 2;
  return 6 + (TRECHO_TOP - 6) * clamp((d <= a ? d : TRECHO.len - d) / a, 0, 1) ** 1.6;
}
/* um pedaço de cabo por pedaço da ponte: a altura depende do lugar */
const trechoCables = Array.from(
  { length: TRECHO_N },
  (_, i) =>
    new Mesh((m) => {
      for (const s of [-1, 1]) {
        const x = s * (TRECHO_HALF + 25),
          at = (k) => [x, trechoCableH((i + k / 4) * TRECHO_L), TRECHO_L / 2 - (k / 4) * TRECHO_L];
        trechoPipe(m, [0, 1, 2, 3, 4].map(at), 6.2, TRECHO_RED, PAINT);
        for (const k of [0.5, 1.5, 2.5, 3.5]) {
          const p = at(k);
          if (p[1] > 12) m.rod([x, 0, p[2]], p, 1.5, '#eef1f5', PAINT, 12);
        }
      }
    }),
);
const trechoTower = new Mesh((m) => {
  for (const s of [-1, 1]) {
    const x = s * (TRECHO_HALF + 27);
    m.skin(
      [
        [-84, 24],
        [-60, 21],
        [-56, 15],
        [-6, 15],
        [-4, 17],
        [4, 17],
        [6, 13],
        [TRECHO_TOP + 6, 10],
        [TRECHO_TOP + 9, 13],
        [TRECHO_TOP + 16, 13],
        [TRECHO_TOP + 19, 7],
      ].map(([y, a]) => trechoRound(x, y, 0, a, a + 4)),
      (i) => rgb(i < 4 ? '#b9b2a4' : TRECHO_RED),
      PAINT,
      true,
    );
    m.ball(x, TRECHO_TOP + 23, 0, 4.5, '#ffe9b0', LIT, 12);
  }
});
/* travessa alta e fina por cima da pista, feita na altura zero para poder sumir sem sair do lugar */
const trechoBeam = new Mesh((m) => {
  const x = TRECHO_HALF + 27;
  m.rod([-x, 0, 0], [x, 0, 0], 4.2, TRECHO_RED, PAINT, 12);
});
/* a travessa afina e some quando ficaria na frente do seu carro */
function drawTrechoBeam(x, y, yaw) {
  const car_ = project(P.x, 12, P.y),
    bar = project(x + (P.x - x), TRECHO_TOP, y),
    s = clamp((Math.abs(bar.y - car_.y) - 45) / 70, 0, 1);
  if (bar.w > 0 && s > 0.05) put(trechoBeam, x, TRECHO_TOP, y, yaw, { sy: s, sz: s });
}
/* cabeceira de pedra nas duas pontas */
const trechoHeads = new Mesh((m) => {
  for (const s of [-1, 1]) {
    const x = s * (TRECHO_HALF + 52);
    m.skin(
      [
        [-80, 30, 40],
        [-30, 25, 33],
        [26, 22, 29],
        [30, 26, 33],
        [38, 26, 33],
        [43, 20, 26],
      ].map(([y, a, b]) => trechoRound(x, y, 0, a, b)),
      '#cbbfa6',
      MATTE,
      true,
    );
    m.cone(x, 42, 0, 8, 6, 10, 16, '#b9ab92', MATTE);
    m.ball(x, 57, 0, 8, '#ffd58a', LIT, 12);
  }
});

/* ---------- desenho ---------- */
/* posição e direção da estrada em y */
const trechoYaw = (y) => -Math.atan((roadX(y + 40) - roadX(y - 40)) / 80);
function drawTunnel(t, now, fd, pal, reach) {
  /* teto aberto com você dentro ou na boca. Do lado norte fica aberto um pouco mais: ele taparia o carro */
  const goal = P.y < t.south + 150 && P.y > t.north - 280 ? 1 : 0;
  t.open += (goal - t.open) * (1 - Math.exp(-7 * fd));
  const open = t.open,
    off = open * (TRECHO_HALF + 46),
    roof = { sx: 1 - 0.55 * open, sy: 1 - 0.3 * open, tint: pal.ground },
    stone = { sx: roof.sx, sy: roof.sy },
    rock = { sx: roof.sx, sy: roof.sy, tint: pal.ground.map((v, i) => lerp(v, [0.23, 0.19, 0.16][i], 0.45)) };
  for (let i = 0; i < TRECHO_N; i++) {
    const y = t.south - (i + 0.5) * TRECHO_L;
    if (Math.abs(y - camY) > reach) continue;
    const x = roadX(y),
      yaw = trechoYaw(y);
    put(trechoWall, x, 0, y, yaw);
    for (const k of [0, 1]) put(trechoRoofs[k][i % 2], x + (k ? off : -off), 0, y, yaw, roof);
  }
  for (const [y, turn] of [
    [t.south, 0],
    [t.north, Math.PI],
  ]) {
    if (Math.abs(y - camY) > reach) continue;
    const x = roadX(y),
      yaw = trechoYaw(y) + turn;
    put(trechoJambs, x, 0, y, yaw);
    for (const k of [0, 1]) {
      const s = k ? 1 : -1,
        at = x + (turn ? -s : s) * off;
      put(trechoArches[k], at, 0, y, yaw, stone);
      put(trechoCliffs[k], at, 0, y, yaw, rock);
    }
  }
  /* as quatro lâmpadas mais perto de você */
  if (open < 0.05) return;
  const near = clamp(Math.floor((t.south - P.y) / TRECHO_L - 0.5), 0, TRECHO_N - 2);
  for (const i of [near, near + 1]) {
    const y = t.south - (i + 0.5) * TRECHO_L;
    for (const s of [-1, 1]) {
      const x = roadX(y) + s * (TRECHO_HALF - 30);
      addLight(x, 80, y, 270, '#ffb45a', 0.85 * open);
      if (gfx.fx) decal(CELL.soft, x + s * 26, y, 66, '#ffb45a', 0.2 * open, true);
    }
  }
}
function drawBridge(t, now, reach) {
  for (let i = 0; i < TRECHO_N; i++) {
    const y = t.south - (i + 0.5) * TRECHO_L;
    if (Math.abs(y - camY) > reach) continue;
    const x = roadX(y),
      yaw = trechoYaw(y);
    put(trechoDeck, x, 0, y, yaw);
    put(trechoCables[i], x, 0, y, yaw);
    if (i % 2) put(trechoPiers, x, 0, y, yaw);
    if (i % 3 !== 1) continue;
    put(trechoPole, x, 0, y, yaw);
    if (scene.night < 0.05) continue;
    for (const s of [-1, 1]) {
      const at = x + s * (TRECHO_HALF + 20);
      billboard(CELL.soft, at, 89, y, 24, '#ffe9b0', 0.5 * scene.night, true);
      if (Math.abs(y - P.y) < 320) addLight(at, 74, y, 250, '#ffe2a0', 1.2 * scene.night);
    }
  }
  for (const d of TRECHO_TOWERS) {
    const y = t.south - d;
    if (Math.abs(y - camY) > reach) continue;
    const x = roadX(y),
      yaw = trechoYaw(y);
    put(trechoTower, x, 0, y, yaw);
    drawTrechoBeam(x, y, yaw);
  }
  for (const y of [t.south, t.north]) if (Math.abs(y - camY) < reach) put(trechoHeads, roadX(y), 0, y, trechoYaw(y));
}
/* placas verdes mil antes de cada ponta, viradas para quem chega */
function drawTrechoSigns(t, reach) {
  for (const [y, s] of [
    [t.south + 1000, 1],
    [t.north - 1000, -1],
  ]) {
    if (Math.abs(y - camY) > reach + 200) continue;
    const turn = s > 0 ? 0 : Math.PI;
    put(townGantry, roadX(y), 0, y, turn);
    put(townPanel([[t.kind === 'tunel' ? 'TÚNEL' : 'PONTE', 7]], '#0f8a45', 92), roadX(y) + s * 96, 0, y, turn);
  }
}
function drawTrechos(now, fd, pal) {
  const reach = cam.range + 260,
    t = trechoNear(camY, reach + 1200);
  if (!t) return;
  drawTrechoSigns(t, reach);
  if (t.kind === 'tunel') drawTunnel(t, now, fd, pal, reach);
  else drawBridge(t, now, reach);
}
/* dentro do túnel: pouco sol e céu, lâmpadas e faróis, sem neve nem chuva. Entra e sai em um instante */
let trechoDim = 0,
  trechoStamp = 0;
function trechoLight(pal) {
  const now = performance.now(),
    goal = state !== 'menu' && trechoRoof() ? 1 : 0;
  trechoDim += (goal - trechoDim) * (1 - Math.exp(-Math.min(0.1, (now - trechoStamp) / 1000) / 0.13));
  trechoStamp = now;
  const k = trechoDim;
  if (k < 0.01) return pal;
  const mix = (n, to) => (pal[n] = pal[n].map((v, i) => lerp(v, to[i], k)));
  mix('sun', [0.3, 0.24, 0.18]);
  mix('sky', [0.34, 0.31, 0.3]);
  mix('bounce', [0.3, 0.23, 0.17]);
  mix('fog', [0.05, 0.04, 0.035]);
  pal.night = Math.max(pal.night, 0.85 * k);
  pal.snow *= 1 - k;
  if (pal.wet) pal.wet *= 1 - k;
  if (k > 0.3) pal.air = '';
  return pal;
}
