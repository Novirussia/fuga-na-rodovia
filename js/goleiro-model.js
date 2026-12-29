/* ---------- o goleiro ----------
   Forma medida nas vistas do desenho e vestida com a própria imagem (img/goleiro.webp). As luvas são modeladas.
   Medidas em pontos do desenho: K é o tamanho de um ponto no jogo */
const GOLEIRO = (() => {
  const W = 810,
    H = 584,
    K = 12.75 / 227,
    HIP = 440,
    KNEE = 530,
    SOLE = 667,
    NECK = 240,
    MID = 183, // meio do corpo na vista de frente; 672 na de costas; 424 é o eixo na de lado
    { at, arc, pow } = AGENTS.kit,
    uv = (px, py) => [(px - 20) / W, (py - 96) / H, 0],
    front = (z, y) => uv(MID - z, y),
    back = (z, y) => uv(672 + z, y),
    side = (x, y) => uv(424 + x, y),
    sheet = (build) => Object.assign(new Mesh(build), { sheet: 'goleiro' }),
    CLOTH = 2.02,
    /* peça de corpo inteiro: metade da frente com a vista de frente, metade de trás com a de costas.
       cada linha: [altura, meio, meia largura, fundo da frente, fundo de trás] */
    tube = (m, rows, k, place, fp, bp, sq = 0.92, shrink = 0.8, n = 14) => {
      const R = curve(rows, k);
      for (const [a0, a1, paint] of [[-Math.PI / 2, Math.PI / 2, fp], [Math.PI / 2, Math.PI * 1.5, bp]]) {
        const cols = arc(a0, a1, n);
        m.skin(
          R.map(([y, c, w, f, b]) => cols.map((a) => place(pow(Math.cos(a), sq) * (Math.cos(a) > 0 ? f : b), y, c + pow(Math.sin(a), sq) * w))),
          (i, j) => paint(R[i][1] + pow(Math.sin(cols[j]), sq) * R[i][2] * shrink, R[i][0]),
          CLOTH,
          false,
          place(0, (R[0][0] + R[R.length - 1][0]) / 2, R[R.length >> 1][1]),
        );
      }
    },
    /* ponta redonda, para a junta dobrar sem abrir fresta */
    cap = ([y, c, w, f, b], dir, r) => [0.5, 0.8, 0.95, 1].map((t) => {
      const q = Math.sqrt(1 - t * t);
      return [y + dir * r * t, c, w * q, f * q, b * q];
    });

  /* --- pernas: "c" é a distância do meio do corpo --- */
  const HIPZ = 1.45 / K,
    leg = (y0) => (x, y, z) => [x * K, (y0 - y) * K, (z - HIPZ) * K],
    LEG = [[448, 28, 28, 40, 34], [462, 27.5, 27, 32, 27], [480, 30.5, 25, 29, 25], [504, 32, 23.5, 27, 23], [530, 34, 22.5, 25, 23], [552, 35.5, 22, 20, 28], [576, 36, 21.5, 17, 30], [600, 38.5, 22.5, 17, 32], [614, 38, 22.5, 18, 33], [622, 38, 21.5, 18, 32]],
    legRow = (y) => [y, ...[1, 2, 3, 4].map((c) => at(LEG, y, c))],
    thigh = sheet((m) => tube(m, [[428, 24, 26, 34, 30], ...LEG.filter((r) => r[0] < KNEE), legRow(KNEE), ...cap(legRow(KNEE), 1, 22)], 3, leg(HIP), front, back)),
    shin = sheet((m) => {
      tube(m, [...cap(legRow(KNEE), -1, 22).reverse(), legRow(KNEE), ...LEG.filter((r) => r[0] > KNEE), [623, 38, 10, 8, 20]], 3, leg(KNEE), front, back);
      /* tênis em fatias, do calcanhar ao bico: [de lado, alto, baixo, meia largura] */
      const S = curve([[-35, 640, 655, 4], [-33, 634, 664, 13], [-26, 624, 666, 20], [-12, 614, 667, 22], [2, 609, 667, 23], [12, 610, 667, 24], [22, 618, 667, 26], [33, 631, 667, 28], [45, 639, 667, 28.5], [55, 645, 667, 25], [62, 652, 666, 17], [65, 658, 664, 6]], 2),
        n = 20,
        put_ = leg(KNEE),
        q = (j) => (j / n) * TAU;
      m.skin(
        S.map(([x, a, b, w]) => Array.from({ length: n }, (_, j) => put_(x, lerp(a, b, 0.5 - pow(Math.sin(q(j)), 0.75) / 2), 40 + pow(Math.cos(q(j)), 0.62) * w * (Math.sin(q(j)) > 0 ? 1 - 0.3 * Math.sin(q(j)) : 1)))),
        (i, j) => {
          const [x, a, b] = S[i];
          return side(clamp(x, -32, 60), lerp(a, b, 0.5 - pow(Math.sin(q(j)), 0.75) * 0.44));
        },
        2.12,
        true,
      );
    });

  /* --- tronco, com o capuz caído nas costas --- */
  const torso = sheet((m) => {
    const wide = [[230, 24], [234, 30], [238, 42], [244, 52], [252, 57], [262, 63], [272, 66], [285, 65], [300, 61], [330, 59.5], [370, 60], [398, 63], [408, 63], [416, 60], [421, 57], [439, 56], [450, 52]],
      fd = [[230, 20], [238, 32], [250, 36], [264, 37], [290, 43], [312, 45], [350, 47], [396, 54], [410, 53], [420, 49], [439, 46], [450, 42]],
      bd = [[230, 34], [240, 44], [262, 46], [300, 43], [340, 42], [390, 45], [410, 44], [420, 39], [439, 37], [450, 34]],
      ys = [230, 232, 234, 237, 240, 244, 248, 253, 258, 264, 271, 279, 288, 298, 308, 318, 330, 345, 360, 375, 388, 398, 406, 412, 416, 419, 422, 430, 440, 450],
      spot = (y, a) => {
        const c = Math.cos(a),
          s = Math.sin(a),
          low = (1 - ramp(236, 292, y)) * (c > 0 ? 24 * c ** 3 : 0), // o decote desce na frente
          hood = c < 0 ? 26 * bell(y, 270, 27) * (-c) ** 1.4 : 5 * c * bell(y, 250, 9) * (1 - bell(a, 0, 0.35));
        return [pow(c, 0.86) * at(c > 0 ? fd : bd, y) + (c < 0 ? -hood : hood), y + low, pow(s, 0.86) * at(wide, y)];
      };
    for (const [a0, a1, paint] of [[-Math.PI / 2, Math.PI / 2, front], [Math.PI / 2, Math.PI * 1.5, back]]) {
      const cols = arc(a0, a1, 26);
      m.skin(
        ys.map((y) => cols.map((a) => { const [x, h, z] = spot(y, a); return [x * K, (HIP - h) * K, z * K]; })),
        (i, j) => {
          const [, h, z] = spot(ys[i], cols[j]);
          /* perto da gola as costas são cobertas pelo cabelo no desenho: a cor vem do capuz mais abaixo */
          return paint === back ? back(z * 0.94, clamp(h, 286, 437)) : front(z * 0.94, clamp(h, 250, 437));
        },
        CLOTH,
        false,
        [0, (HIP - 340) * K, 0],
      );
    }
    /* cordões */
    for (const s of [-1, 1]) cord(m, [[37 * K, (HIP - 262) * K, s * 16 * K], [43 * K, (HIP - 278) * K, s * 17.5 * K], [46.5 * K, (HIP - 296) * K, s * 17.5 * K], [48 * K, (HIP - 311) * K, s * 17 * K]], 1.9 * K, '#eef0f4', SATIN, 7);
  });

  /* --- braço: no desenho ele abre para fora; aqui é endireitado --- */
  const S0 = [120, 275],
    ELB = 72,
    WRIST = 131,
    armAt = (s0) => (x, s, w) => [x * K, (s0 - s) * K, w * K],
    ARM = [[-14, -3, 12, 13, 13], [-8, -2, 20, 21, 21], [2, 0, 25, 25, 25], [20, 0, 26, 26, 26], [45, 0, 25.5, 25.5, 25], [72, 0, 24.5, 24.5, 24.5], [90, 0, 25.5, 25, 25], [108, 0, 26.5, 26, 26], [120, 0, 26, 26, 26], [127, 0, 23, 23.5, 23.5], [131, 0, 18, 19, 19], [128, 0, 13, 14, 14]],
    armRow = (s) => [s, 0, ...[2, 3, 4].map((c) => at(ARM, s, c))],
    /* manga: o lado de fora vem da vista de lado, onde o braço aparece inteiro */
    sleeve = (m, rows, place) => {
      const R = curve(rows, 3);
      for (const [a0, a1, paint] of [[-0.05, Math.PI + 0.05, (x, s) => side(x * 0.8 - 9, S0[1] + s * 0.93)], [Math.PI + 0.05, TAU - 0.05, (x, s) => side(x * 0.8 - 9, S0[1] + s * 0.93)]]) {
        const cols = arc(a0, a1, 16);
        m.skin(
          R.map(([s, c, w, f, b]) => cols.map((a) => place(Math.cos(a) * (Math.cos(a) > 0 ? f : b), s, c + Math.sin(a) * w))),
          (i, j) => paint(Math.cos(cols[j]) * R[i][3], clamp(R[i][0], -2, 126)),
          CLOTH,
          false,
          place(0, (R[0][0] + R[R.length - 1][0]) / 2, 0),
        );
      }
    },
    upper = sheet((m) => sleeve(m, [[-17, -4, 1, 1, 1], ...ARM.slice(0, 5), armRow(ELB), ...cap(armRow(ELB), 1, 23)], armAt(0))),
    fore = sheet((m) => {
      sleeve(m, [...cap(armRow(ELB), -1, 23).reverse(), armRow(ELB), ...ARM.slice(6)], armAt(ELB));
      /* luva */
      const P_ = armAt(ELB),
        WHITE = '#e9e5dd',
        ORANGE = '#ff7a1f',
        n = 22,
        ring = ([s, rx, rz, x = 0, z = 0]) => Array.from({ length: n }, (_, j) => P_(x + pow(Math.cos((j / n) * TAU), 0.86) * rx, s, z + pow(Math.sin((j / n) * TAU), 0.86) * rz)),
        shape = (rows, col = WHITE) => m.skin(curve(rows, 3).map(ring), col, SATIN, true);
      shape([[126, 15, 13], [129, 21, 17], [134, 23, 18.5], [145, 23.5, 18.5], [150, 22.5, 17.5], [152, 18, 14]]);
      shape([[147, 17, 13], [152, 22, 14.5], [162, 27, 15.5], [174, 29, 15], [184, 28.5, 13.5], [192, 26, 11], [197, 18, 7]]);
      const finger = (path, r) => {
        const C = curve(path.map((p, i) => [...p, r * (i === path.length - 1 ? 0.93 : 1)]), 4),
          u = unit(sub3(C[C.length - 1], C[C.length - 2])),
          tip = C[C.length - 1];
        for (const t of [0.45, 0.75, 0.93, 1]) C.push([tip[0] + u[0] * r * t, tip[1] + u[1] * r * t, tip[2] + u[2] * r * t, Math.max(0.05, r * Math.sqrt(1 - t * t))]);
        m.skin(C.map((p, i) => {
          const d = unit(sub3(C[Math.min(i + 1, C.length - 1)], C[Math.max(i - 1, 0)])),
            a = unit(cross(d, [0, 0, 1])),
            b = cross(d, a);
          return Array.from({ length: 12 }, (_, j) => {
            const c = Math.cos((j / 12) * TAU) * p[3],
              s = Math.sin((j / 12) * TAU) * p[3];
            return P_(p[0] + a[0] * c + b[0] * s, p[1] + a[1] * c + b[1] * s, p[2] + a[2] * c + b[2] * s);
          });
        }), WHITE, SATIN, true);
      };
      [[20, 205, 7.6], [6.8, 211, 8], [-6.8, 209, 7.8], [-19.5, 201, 7]].forEach(([x, end, r]) => finger([[x * 0.95, 180, 1], [x, 194, 0], [x * 1.02, end, -5]], r));
      finger([[17, 158, -5], [30, 170, -8], [37, 183, -10], [38, 193, -11]], 7.8);
      /* placas laranja nas costas da mão e no punho, saltadas e de quina redonda */
      const plate = (s0, s1, w, rx, rz, x0 = 0) => {
        const g = arc(-1, 1, 9);
        m.skin(
          [1.12, 1].flatMap((grow_, layer) => (layer ? g : [])).map((v) => g.map((u) => {
            const e = Math.max(Math.abs(u), Math.abs(v)),
              rnd_ = Math.sqrt(1 - (u * u * v * v) * 0.55),
              x = x0 + u * w * rnd_,
              s = lerp(s0, s1, 0.5 + (v * rnd_) / 2);
            return P_(x, s, rz * Math.sqrt(Math.max(0, 1 - Math.min(0.96, ((x - x0) / rx) ** 2))) + (e > 0.99 ? -2 : e > 0.7 ? 1.5 : 2));
          })),
          ORANGE,
          SATIN,
          false,
          P_(x0, (s0 + s1) / 2, -30),
        );
      };
      plate(132, 147, 17, 23.5, 18.8);
      plate(155, 175, 20, 28.5, 15.4);
      plate(179, 189, 20, 28.5, 13.6);
    });

  /* --- cabeça --- */
  const headPt = (x, y, z) => [x * K, (NECK - y) * K, z * K],
    HW = [[112, 1], [114, 14], [120, 26], [130, 34], [142, 37.5], [160, 39], [175, 39], [190, 37.5], [200, 35], [208, 30], [215, 25], [222, 19.5], [228, 18], [240, 18], [266, 21]],
    HF = [[112, 1], [114, 20], [120, 33], [130, 42], [140, 46.5], [150, 49.5], [158, 50], [166, 49], [176, 50.5], [198, 51.5], [204, 52], [208, 51], [214, 50], [221, 47], [227, 39], [231, 27], [236, 20], [246, 19], [266, 26]],
    HB = [[112, 1], [114, 20], [120, 30], [135, 42], [160, 45], [190, 42], [210, 32], [230, 26], [266, 30]],
    nose = (y) => 11.5 * bell(y, 193, 7) + 7 * bell(y, 182, 8) + 3.5 * bell(y, 171, 8),
    faceSpot = (y, a) => {
      const c = Math.cos(a),
        w = Math.abs(wrap(a));
      return [c * at(c > 0 ? HF : HB, y) + bell(w, 0, 0.17 + 0.05 * bell(y, 194, 6)) * nose(y) - 2.6 * bell(w, 0.42, 0.2) * bell(y, 176, 8) + 1.6 * bell(w, 0, 0.4) * bell(y, 205, 4), pow(Math.sin(a), 0.94) * at(HW, y)];
    },
    head = sheet((m) => {
      const ys = [112, 114, 120, 127, 134, 141, 147, 152, 156, 160, 164, 168, 172, 176, 180, 184, 187, 190, 193, 196, 199, 202, 205, 208, 211, 215, 219, 223, 227, 231, 236, 243, 252, 266];
      for (const [a0, a1, k, paint] of [
        [-1.3, 1.3, 42, (x, z, y) => front(z * 0.94, clamp(y, 138, 256))],
        [1.3, 2, 8, (x, z, y) => side(clamp(x, y > 170 && y < 204 ? 12 : -4, 60), clamp(y, 150, 236))],
        [-2, -1.3, 8, (x, z, y) => side(clamp(x, y > 170 && y < 204 ? 12 : -4, 60), clamp(y, 150, 236))],
        [2, TAU - 2, 10, () => front(0, 244)],
      ]) {
        const cols = arc(a0, a1, k);
        m.skin(ys.map((y) => cols.map((a) => { const [x, z] = faceSpot(y, a); return headPt(x, y, z); })), (i, j) => { const [x, z] = faceSpot(ys[i], cols[j]); return paint(x, z, ys[i]); }, 2.05, false, headPt(0, 190, 0));
      }
      /* orelhas */
      for (const s of [-1, 1]) {
        const q = Array.from({ length: 18 }, (_, j) => (j / 18) * TAU),
          R = [[0.05, 10], [0.4, 9.5], [0.75, 11], [0.95, 9.5], [1, 6], [0.85, -2]];
        m.skin(R.map(([r, o]) => q.map((t) => headPt(-5 + Math.cos(t) * 10.5 * r - 0.25 * o, 186 - Math.sin(t) * 16 * r * (1 + 0.12 * Math.sin(t)), s * (37 + o)))), (i, j) => uv(417.5 + Math.cos(q[j]) * 9 * Math.min(R[i][0], 0.92), 186 - Math.sin(q[j]) * 14 * Math.min(R[i][0], 0.92)), 2.05);
      }
    });

  /* pálpebras fechadas, para o cochilo */
  const lids = new Mesh((m) => {
    const at_ = (y, a, off) => {
      const [x, z] = faceSpot(y, a),
        l = Math.hypot(x, z);
      return headPt(x + (x / l) * off, y, z + (z / l) * off);
    };
    for (const s of [-1, 1]) {
      const g = Array.from({ length: 11 }, (_, i) => i / 10);
      m.skin(g.map((v) => g.map((u) => at_(lerp(168.5, 184, v), s * lerp(0.2, 0.86, u), 0.2 + 1.5 * Math.sin(u * Math.PI) * Math.sin(v * Math.PI) ** 0.7))), (i) => rgb(mix('#d79a72', '#b87450', 0.25 + 0.5 * Math.abs(i / 10 - 0.35))), 0.05, false, headPt(0, 176, 0));
      cord(m, g.map((u) => at_(181.5 + 2.6 * Math.sin(u * Math.PI), s * lerp(0.21, 0.85, u), 1)), 1 * K, '#2b1a14', MATTE, 6, 0.8 * K);
    }
  });

  /* --- cabelo: uma casca com espessura, repartida ao meio, atrás da orelha e solta nas costas --- */
  const CW = [[109, 0.05], [111, 13], [114, 23], [120, 33], [128, 40.5], [138, 46], [150, 49.5], [168, 51], [190, 51], [204, 52], [216, 55], [228, 59], [240, 61], [252, 59], [266, 54], [284, 46]],
    CB = [[109, 0.05], [111, 16], [114, 26], [120, 35], [132, 45], [144, 50.5], [160, 53], [192, 53.5], [204, 56], [216, 60.5], [228, 66], [240, 71], [252, 73.5], [264, 73], [276, 69], [284, 64]],
    CF = [[109, 0.05], [111, 16], [114, 26], [120, 38], [128, 46.5], [136, 51], [146, 53], [162, 53], [172, 44], [186, 24], [204, 14], [228, 16], [284, 18]],
    edge = [[134, 0], [137, 0.25], [142, 0.5], [148, 0.78], [156, 1], [164, 1.16], [170, 1.42], [176, 1.86], [186, 1.95], [197, 1.95], [205, 1.88], [214, 1.72], [228, 1.5], [244, 1.36], [284, 1.28]],
    hair = sheet((m) => {
      const ys = [109, 111, 114, 118, 123, 128, 133, 137, 142, 147, 152, 158, 164, 170, 176, 182, 189, 196, 202, 208, 214, 221, 228, 235, 242, 249, 256, 263, 270, 277, 284],
        /* as pontas não acabam na mesma altura */
        end = (w) => lerp(247, 282, ramp(1.25, 2.6, w)) - 7 * Math.abs(Math.sin(w * 5.2 + 0.4)),
        fall = (y, w) => (y < 214 ? y : 214 + ((y - 214) * (end(w) - 214)) / 70),
        lock = (y, w) => 1.5 * Math.cos(w * 10.4 + 0.8) * ramp(126, 170, y), // mechas grossas
        spot = (y, w, s, off = 0) => {
          const c = Math.cos(w),
            f = fall(y, w),
            o = lock(y, w) + off;
          return [c * (at(c > 0 ? CF : CB, y) + o), f, s * pow(Math.sin(w), 0.94) * (at(CW, y) + o)];
        };
      for (const s of [-1, 1]) {
        const parts = [
          [0, 0.95, 9, (x, z, y) => front(z * 0.97, clamp(y, 118, 230))],
          [0.95, 2.35, 16, (x, z, y) => side(clamp(x, y > 164 && y < 208 ? -200 : -60, y > 164 && y < 208 ? -22 : y >= 208 ? -4 : 44), clamp(y, 120, 262))],
          [2.35, Math.PI, 12, (x, z, y) => back(z * 0.96, clamp(y, 122, 274))],
        ];
        for (const [w0, w1, k, paint] of parts) {
          const g = Array.from({ length: k + 1 }, (_, j) => j / k),
            W_ = (i, j) => {
              const lo = Math.max(w0, at(edge, ys[i]));
              return lerp(Math.min(lo, w1), w1, g[j]);
            },
            pts = ys.map((y, i) => g.map((_, j) => spot(y, W_(i, j), s)));
          m.skin(pts.map((r) => r.map((p) => headPt(...p))), (i, j) => paint(...[pts[i][j][0], pts[i][j][2], pts[i][j][1]]), 2.16, false, headPt(0, 190, 0), (i, j) => at(edge, ys[i]) > w1 + 0.001);
        }
        /* beirada do cabelo: fecha a espessura até o rosto */
        const rim = ys.filter((y) => y >= 133);
        m.skin(
          rim.map((y) => {
            const w = at(edge, y),
              [x, f, z] = spot(y, w, s),
              /* na testa a beirada afunda até a pele; atrás da orelha e no pescoço ela entra para dentro */
              q = ramp(162, 184, y),
              r = lerp(0.88, 0.6, q);
            return [0, 0.4, 1].map((t) => headPt(lerp(x, x * lerp(0.88, 1, q) - 5 * q, t), f - 1.5 * t * (1 - q), lerp(z, z * r, t)));
          }),
          '#4a372e',
          MATTE,
          false,
          headPt(-400, 190, 0),
        );
        /* fios de dentro: tapam o vão entre o pescoço e a casca */
        if (s > 0)
          m.skin(
            curve([[188, 14, 26], [200, 16, 33], [214, 17, 38], [230, 18, 42], [246, 18, 43], [256, 15, 38]], 2).map(([y, rx, rz]) => Array.from({ length: 28 }, (_, j) => {
              const a = (j / 28) * TAU,
                k = 1 + 0.035 * Math.cos(a * 9);
              return headPt(-27 + Math.cos(a) * rx * k, y, Math.sin(a) * rz * k);
            })),
            '#3a2a23',
            MATTE,
            true,
          );
        /* por baixo das pontas */
        const last = Array.from({ length: 21 }, (_, j) => lerp(1.28, Math.PI, j / 20));
        m.skin([[0, 0], [-7, -5], [-26, -30]].map(([o, h]) => last.map((w) => { const [x, f, z] = spot(284, w, s, o); return headPt(x, f + h, z); })), () => side(-52, 236), 2.05, false, headPt(-20, -400, 0));
      }
    });
  const bone = { thigh: (KNEE - HIP) * K, shin: (SOLE - KNEE) * K, torso: (HIP - NECK) * K - 0.35, upper: ELB * K, fore: (WRIST - ELB) * K, hip: 12.75, shoulder: (MID - S0[0]) * K, arm: (HIP - S0[1]) * K };
  return { torso, upper, fore, thigh, shin, bone, size: 0.87, head, top: [hair], lids };
})();
{
  const img = $('goleiroSkin'),
    load = () => (sheets.goleiro = texture(img, gl.CLAMP_TO_EDGE));
  if (img.complete && img.naturalWidth) load();
  else img.addEventListener('load', load);
}
