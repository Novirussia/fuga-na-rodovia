/* ---------- viatura e policial da Caatinga ----------
   As formas saem das medidas das vistas do desenho, e o próprio desenho veste os modelos (img/caatinga.webp).
   Emblema e pintura são inventados para o jogo */
const CAATINGA = (() => {
  const W = 1344,
    H = 1062,
    { at, arc, pow, limb, leg, outOf, onto } = AGENTS.kit,
    range = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => lerp(a, b, i / n)),
    sheet = (build) => Object.assign(new Mesh(build), { sheet: 'caatinga' });

  /* ----- viatura ----- */
  const K = 0.155,
    WIDE = K * 1.18,
    X = (px) => (458 - px) * K,
    Y = (py) => (464 - py) * K,
    uv = (px, py) => [px / W, (py - 65) / H, 0],
    side = (px, py, s) => uv(s < 0 ? px : 1344 - px, py), // cada lado usa a sua vista, para o nome não sair espelhado
    top = (px, z) => uv(533 + (px - 260) * 1.126, 159 - z),
    BELT = [[272, 366], [277, 362], [290, 358], [307, 354], [330, 350], [357, 346], [380, 349], [510, 347], [651, 347]],
    ROOF = [[357, 346], [386, 328], [415, 311], [435, 306], [470, 304], [507, 305], [519, 310], [527, 346]],
    LOW = [[272, 402], [282, 420], [300, 422], [527, 425], [640, 422], [651, 417]],
    HALF = [[304, 50], [312, 54], [330, 58], [346, 63], [352, 71], [360, 75], [400, 76.5], [425, 74]],
    PLAN = [[272, 0.82], [280, 0.92], [292, 0.98], [312, 1], [640, 1], [651, 0.97]],
    AXLES = [332, 565],
    HUB = 429.5,
    low = (px) => {
      let y = at(LOW, px);
      for (const c of AXLES) if (Math.abs(px - c) < 38) y = Math.min(y, HUB - 48 * Math.sqrt(1 - ((px - c) / 38) ** 2));
      return y;
    },
    D = '#191b1f',
    P_ = (px, py, z) => [X(px), Y(py), z * WIDE],
    body = sheet((m) => {
      const core = [0, Y(385), 0],
        skin = (grid) => m.skin(grid.map((r) => r.map((c) => c[0])), (i, j) => grid[i][j][1], 2.04, false, core),
        cols = [272, 275, 279, 284, 290];
      for (let px = 294; px < 645; px += AXLES.some((c) => Math.abs(px - c) < 44) ? 5 : 14) cols.push(px);
      cols.push(645, 651);
      const inner = cols.filter((px) => px >= 357 && px <= 527);
      if (inner[0] > 357) inner.unshift(357);
      inner.push(527);
      for (const s of [-1, 1]) {
        skin(cols.map((px) => [0, 0.08, 0.2, 0.45, 0.7, 0.88, 0.96, 1].map((q) => {
          const y = lerp(at(BELT, px), low(px), q);
          return [P_(px, y, s * at(HALF, y) * at(PLAN, px)), side(px, y, s)];
        })));
        /* cabine */
        skin(inner.map((px) => range(0, 1, 6).map((q) => {
          const y = lerp(at(ROOF, px), at(BELT, px), q);
          return [P_(px, y, s * at(HALF, y)), side(px, y, s)];
        })));
      }
      /* capô, para-brisa e teto */
      const across = [-1, -0.97, -0.85, -0.5, 0, 0.5, 0.85, 0.97, 1],
        over = (list, height, crown) => skin(list.map((px) => across.map((r) => {
          const y = at(height, px),
            z = r * at(HALF, y) * (px < 357 ? at(PLAN, px) : 1);
          return [[X(px), Y(y) + (1 - r * r) * crown, z * WIDE], top(px, z)];
        })));
      over([272, 277, 284, 292, 302, 315, 330, 345, 357], BELT, 1);
      over([357, 372, 386, 400, 415, 425, 435, 452, 470, 490, 507, 514, 519], ROOF, 0.6);
      m.face([P_(519, 310, -54), P_(519, 310, 54), P_(527, 346, 63), P_(527, 346, -63)], '#10141a', GLASS, core);
      /* frente e tampa traseira */
      skin(range(0, 1, 8).map((q) => range(-1, 1, 14).map((r) => {
        const y = lerp(366, 402, q),
          z = r * at(HALF, y) * 0.82;
        return [P_(272 - (1 - r * r) * 5, y, z), uv(136.5 - z * 1.12, y)];
      })));
      skin(range(0, 1, 8).map((q) => range(-1, 1, 14).map((r) => {
        const y = lerp(347, 417, q),
          z = r * at(HALF, y) * 0.97;
        return [P_(651 + (1 - r * r) * 2, y, z), uv(1208 + z, y)];
      })));
      /* caçamba: assoalho e lados do desenho de cima */
      const bed = (px, z) => top(px, z);
      skin([530, 560, 590, 620, 641].map((px) => range(-1, 1, 10).map((r) => [P_(px, 377, r * 60), bed(px, r * 60)])));
      for (const s of [-1, 1]) {
        m.face([P_(530, 347, s * 61), P_(643, 347, s * 61), P_(643, 377, s * 60), P_(530, 377, s * 60)], '#1c1d20', MATTE, P_(586, 360, s * 200));
        skin(range(528, 651, 6).map((px) => [61, 66, 71.5].map((z) => [P_(px, 347, s * z), bed(px, s * z)])));
      }
      m.face([P_(530, 347, -61), P_(530, 347, 61), P_(530, 377, 61), P_(530, 377, -61)], '#1c1d20', MATTE, P_(300, 360, 0));
      m.face([P_(643, 347, -61), P_(643, 347, 61), P_(643, 377, 61), P_(643, 377, -61)], '#1c1d20', MATTE, P_(900, 360, 0));
      skin([643, 651].map((px) => range(-1, 1, 8).map((r) => [P_(px, 347, r * 70), bed(px, r * 70)])));
      /* chassi, caixas de roda e para-choques */
      m.box(X(455), Y(424), 0, 340 * K, 6, 100 * WIDE, '#0b0c0e', MATTE);
      m.box(X(449), Y(428), 0, 150 * K, 1.4, 154 * WIDE, D, MATTE);
      m.box(X(266), Y(420), 0, 2.6, 5, 146 * WIDE, D, SATIN, 0.8, 0.9);
      m.box(X(260), Y(413), 0, 1.6, 3, 86 * WIDE, '#24262b', SATIN);
      m.box(X(655), Y(418), 0, 1.8, 3, 136 * WIDE, D, SATIN);
      const rod = (pts, r, col = D) => {
        for (let i = 0; i + 1 < pts.length; i++) m.rod(P_(...pts[i]), P_(...pts[i + 1]), r, col, SATIN, 7);
      };
      for (const s of [-1, 1]) {
        rod([[263, 402, s * 34], [262, 372, s * 34], [268, 364, s * 34]], 0.5);
        rod([[264, 402, s * 60], [267, 372, s * 60], [274, 366, s * 58], [268, 364, s * 34]], 0.42);
        /* santantônio e barra lateral */
        rod([[532, 347, s * 62], [529, 304, s * 52]], 0.75);
        rod([[533, 306, s * 52], [545, 306, s * 54], [570, 347, s * 60]], 0.62);
        rod([[566, 335, s * 62], [628, 335, s * 62], [636, 347, s * 62]], 0.5);
        m.box(X(389), Y(352), s * 77 * WIDE, 1.6, 2.4, 4.4, D, SATIN, 0.8, 0.9);
        /* faróis, lanternas e luzes auxiliares */
        m.ball(X(271), Y(376), s * 50 * WIDE, 1.05, '#fff3cf', LIT, 8, 0.7, 1.5);
        m.ball(X(261), Y(385), s * 20 * WIDE, 1.15, '#fff8e4', LIT, 10);
        m.box(X(652.5), Y(386), s * 70 * WIDE, 0.6, 4, 1.5, '#ff1f1a', LIT);
        m.ball(X(528), Y(300), s * 38 * WIDE, 1.2, '#efe7cf', LIT, 9);
        /* giroflex que pisca alternado */
        for (const k of [0.32, 0.8]) m.box(X(440), Y(301), s * 40 * k * WIDE, 3, 2.3, 18 * WIDE, s > 0 ? '#ff2a1c' : '#2a62ff', BLINK, 0.85, 0.9);
      }
      rod([[263, 372, -34], [263, 372, 34]], 0.5);
      rod([[263, 388, -60], [263, 388, 60]], 0.34);
      rod([[529, 304, -52], [529, 304, 52]], 0.75);
      m.box(X(440), Y(305), 0, 2.6, 1, 88 * WIDE, D, SATIN);
      m.box(X(440), Y(301), 0, 2.8, 2, 10 * WIDE, '#d9dde2', SATIN);
      /* snorkel e guincho */
      rod([[352, 352, 74], [385, 330, 66], [398, 306, 60]], 0.75);
      m.box(X(396), Y(306), 60 * WIDE, 2, 1.8, 1.6, D, SATIN);
      m.box(X(259), Y(404), 0, 0.8, 1.4, 24 * WIDE, '#8f949c', SATIN);
      /* estepe em pé atrás da cabine */
      m.rod(P_(540, 352, -14), P_(540, 352, 14), 0.1, D, MATTE, 3);
    }),
    disc = (m, s) =>
      m.skin([1, 0.02].map((r) => range(0, 1, 26).map((t) => [Math.cos(t * TAU) * r, Math.sin(t * TAU) * r, s * 0.5])), (i, j) => uv(332 + Math.cos((j / 26) * TAU) * 34 * (i ? 0.02 : 0.96), HUB - Math.sin((j / 26) * TAU) * 34 * (i ? 0.02 : 0.96)), 2.1, false, [0, 0, 0]),
    truck = {
      body,
      wheels: AXLES.flatMap((a, i) => [-1, 1].map((s) => ({ x: X(a), z: s * 69 * WIDE, r: 34.5 * K, w: 4.8, front: !i }))),
      tyre: sheet((m) => {
        m.loft([-0.5, -0.38, 0.38, 0.5].map((v, i) => Array.from({ length: 24 }, (_, j) => [Math.cos((j / 24) * TAU) * (i % 3 ? 1 : 0.93), Math.sin((j / 24) * TAU) * (i % 3 ? 1 : 0.93), v])), '#1d1a17', MATTE, false);
        for (let i = 0; i < 16; i++) m.at(0, 0, 0, 1, 0, () => m.rod([Math.cos((i / 16) * TAU) * 0.99, Math.sin((i / 16) * TAU) * 0.99, -0.44], [Math.cos((i / 16) * TAU + 0.16) * 0.99, Math.sin((i / 16) * TAU + 0.16) * 0.99, 0.44], 0.05, '#131110', MATTE, 4));
        disc(m, 1);
        disc(m, -1);
      }),
      bar: null,
      far: 1.15,
    };

  /* ----- policial ----- */
  const k = 12.75 / 311,
    HIP = 395,
    KNEE = 536,
    NECK = 166,
    MID = 200,
    spot = (px, py) => [px / W, (py - 60 + 410) / H, 0],
    front = (z, y) => spot(MID - z, y),
    back = (z, y) => spot(539 + z, y),
    prof = (x, y) => spot(820 - x, y),
    HIM = { K: k, front: 'front', back: 'back', flip: (px) => 739 - px, uv: (_, px, py) => spot(px, py), fine: 2 },
    S = [126, 204],
    E = [92, 300],
    N = [72, 376],
    F = [64, 432],
    row = (a, b, t, wide, deep, y0 = 0) => [-(y0 + leg(a, b) * t) * k, wide, deep, onto(a, b, t), outOf(a, b)],
    upper = sheet((m) => limb(m, [[12 * k, 4, 4, onto(S, E, 0.04), outOf(S, E)], [9 * k, 16, 17, onto(S, E, 0.05), outOf(S, E)], [2 * k, 25, 27, onto(S, E, 0.08), outOf(S, E)], row(S, E, 0.12, 28, 30), row(S, E, 0.35, 28, 30), row(S, E, 0.7, 25, 27), row(S, E, 1, 24, 25), row(S, E, 1.12, 17, 18)], 0.72, HIM)),
    fore = sheet((m) => {
      limb(m, [[12 * k, 14, 14, E, outOf(E, N)], [5 * k, 23, 24, E, outOf(E, N)], row(E, N, 0.12, 25, 26), row(E, N, 0.5, 23, 24), row(E, N, 0.9, 19, 20), row(E, N, 1, 17, 18)], 0.72, HIM);
      const L = leg(E, N);
      limb(m, [row(N, F, -0.05, 16, 15, L), row(N, F, 0.15, 18, 18, L), row(N, F, 0.45, 19, 21, L), row(N, F, 0.7, 17, 20, L), row(N, F, 0.9, 11, 14, L), row(N, F, 0.98, 3, 4, L)], 0.55, HIM);
    }),
    LEG = [[395, 166, 38], [430, 164, 38], [480, 160, 34], [520, 154, 29], [536, 152, 29], [566, 150, 27], [600, 150, 27], [640, 149, 26], [672, 146, 25]],
    DEEP = [[395, 46], [440, 42], [500, 34], [536, 35], [566, 31], [610, 32], [672, 28]],
    legRow = (y, y0, grow = 1) => [(y0 - y) * k, at(LEG, y, 2) * grow, at(DEEP, y) * grow, [at(LEG, y), y]],
    thigh = sheet((m) => {
      limb(m, [legRow(378, HIP, 0.6), ...[395, 430, 480, 520, 536].map((y) => legRow(y, HIP)), legRow(548, HIP, 0.7)], 0.8, HIM);
    }),
    shin = sheet((m) => {
      limb(m, [legRow(526, KNEE, 0.7), ...[536, 550, 566, 585, 610, 640, 660].map((y) => legRow(y, KNEE)), legRow(676, KNEE, 0.95)], 0.8, HIM);
      /* joelheira saltada e coturno */
      const pad = range(-1, 1, 6);
      m.skin(pad.map((v) => pad.map((u) => {
        const r = Math.max(0, 1 - Math.max(u * u, v * v) * 0.95);
        return [(30 + 11 * Math.sqrt(r)) * k, (4 - v * 29) * k, u * 25 * (1 - v * v * 0.2) * k];
      })), (i, j) => spot(151 - pad[j] * 23, 533 + pad[i] * 28), 2.1, false, [0, 0, 0]);
      const shoe = [[-34, 676, 700, 14], [-28, 664, 705, 24], [-8, 662, 706, 27], [16, 664, 706, 29], [36, 676, 706, 31], [54, 684, 706, 28], [66, 692, 704, 14]];
      m.skin(curve(shoe, 2).map(([x, a, b, w]) => Array.from({ length: 14 }, (_, j) => {
        const q = (j / 14) * TAU;
        return [x * k, (KNEE - lerp(a, b, 0.5 - pow(Math.sin(q), 0.7) / 2)) * k, pow(Math.cos(q), 0.7) * w * k];
      })), (i, j) => prof(lerp(-30, 50, i / 12), lerp(672, 702, 0.5 - Math.sin((j / 14) * TAU) / 2)), 2.05, true);
    }),
    torso = sheet((m) => {
      const wide = [[158, 24], [170, 30], [180, 44], [190, 62], [204, 72], [230, 74], [300, 74], [334, 72], [346, 64], [362, 66], [392, 68], [425, 66]],
        fd = [[158, 24], [172, 32], [186, 38], [210, 50], [240, 60], [275, 64], [280, 72], [330, 72], [338, 56], [350, 48], [375, 50], [425, 46]],
        bd = [[158, 28], [172, 36], [190, 46], [214, 56], [260, 60], [322, 58], [338, 50], [346, 52], [385, 54], [425, 50]],
        ys = [158, 164, 172, 180, 188, 196, 206, 220, 236, 255, 272, 279, 292, 310, 328, 337, 346, 358, 374, 392, 408, 425];
      for (const [a0, a1, paint, s] of [[-Math.PI / 2, Math.PI / 2, front, 1], [Math.PI / 2, Math.PI * 1.5, back, -1]]) {
        const cols = arc(a0, a1, 18);
        m.skin(ys.map((y) => cols.map((a) => [pow(Math.cos(a), 0.8) * at(s > 0 ? fd : bd, y) * k, (HIP - y) * k, pow(Math.sin(a), 0.8) * at(wide, y) * k])), (i, j) => paint(pow(Math.sin(cols[j]), 0.8) * at(wide, ys[i]) * 0.92, ys[i]), 2.03, false, [0, 4, 0]);
      }
    }),
    head = sheet((m) => {
      const ys = [92, 100, 108, 114, 120, 126, 131, 136, 141, 146, 151, 156, 161, 166, 176],
        wide = [[92, 30], [108, 33], [130, 33], [144, 29], [154, 23], [161, 19], [176, 22]],
        fd = [[92, 36], [108, 40], [118, 40], [126, 38], [150, 40], [158, 38], [163, 22], [176, 22]],
        bd = [[92, 32], [120, 32], [140, 28], [156, 24], [176, 26]],
        nose = (y) => 9 * bell(y, 137, 5) + 5 * bell(y, 129, 6),
        point = (y, a) => {
          const c = Math.cos(a);
          return [c * at(c > 0 ? fd : bd, y) + bell(wrap(a), 0, 0.17) * nose(y), Math.sin(a) * at(wide, y)];
        };
      for (const [a0, a1, n, paint] of [
        [-1, 1, 20, (x, z, y) => front(z * 0.96, clamp(y, 112, 170))],
        [1, 2.1, 6, (x, z, y) => prof(clamp(x, -26, 34), clamp(y, 114, 160))],
        [-2.1, -1, 6, (x, z, y) => prof(clamp(x, -26, 34), clamp(y, 114, 160))],
        [2.1, TAU - 2.1, 10, (x, z, y) => back(z * 0.9, clamp(y, 124, 160))],
      ]) {
        const cols = arc(a0, a1, n);
        m.skin(ys.map((y) => cols.map((a) => { const [x, z] = point(y, a); return [x * k, (NECK - y) * k, z * k]; })), (i, j) => paint(...point(ys[i], cols[j]), ys[i]), 2.03, false, [0, 1.5, 0]);
      }
      for (const s of [-1, 1]) m.ball(-2 * k, (NECK - 132) * k, s * 34 * k, 0.36, '#8f5a40', MATTE, 8, 1.4, 0.55);
      /* chapéu: copa e aba, pintadas pela vista de cima */
      const from = (x, z) => spot(1122 - z * 0.98, 318 + x * 0.98),
        ring = (r, y, bend = 0) => Array.from({ length: 28 }, (_, j) => {
          const a = (j / 28) * TAU,
            c = Math.cos(a),
            s = Math.sin(a);
          return [c * r * (c > 0 ? 1.12 : 1) + 3, y - bend * s * s, s * r * 0.92];
        }),
        rows = [ring(38, 112), ring(56, 113, 3), ring(66, 116, 12), ring(67, 113, 13), ring(56, 108, 4), ring(40, 104), ring(38, 92), ring(35, 76), ring(28, 69), ring(1, 67)];
      m.skin(rows.map((r) => r.map(([x, y, z]) => [x * k, (NECK - y) * k, z * k])), (i, j) => from(rows[i][j][0] * 0.86, rows[i][j][2] * 0.86), 2.03, true);
      cord(m, Array.from({ length: 24 }, (_, j) => { const a = (j / 23) * TAU; return [(Math.cos(a) * (Math.cos(a) > 0 ? 44 : 39) + 3) * k, (NECK - 102) * k, Math.sin(a) * 36.5 * k]; }), 0.22, '#6b5233', MATTE, 6);
      /* lenço no pescoço */
      cord(m, Array.from({ length: 18 }, (_, j) => { const a = (j / 17) * TAU; return [(Math.cos(a) * 28 + 3) * k, (NECK - 170 - Math.cos(a) * 6) * k, Math.sin(a) * 29 * k]; }), 0.3, '#a08a62', MATTE, 7);
    }),
    who = { torso, upper, fore, thigh, shin, head, bone: { thigh: (KNEE - HIP) * k, shin: (706 - KNEE) * k, torso: (HIP - NECK) * k - 0.35, upper: leg(S, E) * k, fore: leg(E, N) * k, hip: 12.75, shoulder: (MID - S[0] - 4) * k, arm: (HIP - S[1]) * k }, size: 1.08 };

  /* fuzil: simples e escuro, comprido o bastante para ler de cima */
  const rifle = new Mesh((m) => {
    m.box(0, -0.45, 0, 6, 1.5, 0.95, '#22242a', SATIN, 0.9, 0.8);
    m.rod([3, 0.35, 0], [9.6, 0.35, 0], 0.3, '#17181c', SATIN, 7);
    m.rod([3, 0.3, 0], [6.4, 0.3, 0], 0.58, '#4a4030', SATIN, 8);
    m.box(-5, -1, 0, 4, 1.7, 0.8, '#4a4030', SATIN, 0.8, 0.8);
    m.box(1.3, -2.8, 0, 1.1, 2.6, 0.7, '#17181c', SATIN);
    m.box(-1.8, -2.2, 0, 0.9, 1.9, 0.7, '#17181c', SATIN);
    m.rod([-0.8, 1.6, 0], [2, 1.6, 0], 0.38, '#101116', SATIN, 7);
  });
  /* atirador em pé na caçamba, virado para você */
  const crew = (x, h, y, a, pose) => {
    if (gfx.level > 2 || (pose && pose.empty)) return;
    const ca = Math.cos(a),
      sa = Math.sin(a),
      yaw = state === 'menu' ? a : Math.atan2(P.y - y, P.x - x);
    for (const s of gfx.level > 1 ? [0] : [-1, 1]) {
      const bx = X(s ? 582 + s * 22 : 582),
        bz = s * 5;
      putPerson(who, x + ca * bx - sa * bz, h + Y(377), y + sa * bx + ca * bz, yaw, POSES.gunner, { held: rifle, s: 0.92 });
    }
  };
  const model = { ...truck, draw: (m, x, h, y, a, pose) => (putVehicle(truck, x, h, y, a, pose), crew(x, h, y, a, pose)) };
  return { model, truck, who, rifle };
})();
{
  const img = $('caatingaSkin'),
    load = () => (sheets.caatinga = texture(img, gl.CLAMP_TO_EDGE));
  if (img.complete && img.naturalWidth) load();
  else img.addEventListener('load', load);
}
