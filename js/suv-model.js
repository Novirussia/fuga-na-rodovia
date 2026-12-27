/* ---------- Suburban e Tahoe ----------
   A forma sai da silhueta do desenho (tabelas em pontos da imagem) e a lataria usa a própria imagem como adesivo.
   side: perfil com a frente para a esquerda; half: meia largura em cada altura; nose/tail: arredondado visto de cima */
const GUARD_CARS = (() => {
  const W = 2360,
    H = 1100,
    at = (list, v) => {
      if (v <= list[0][0]) return list[0][1];
      for (let i = 1; i < list.length; i++) if (v <= list[i][0]) return lerp(list[i - 1][1], list[i][1], (v - list[i - 1][0]) / (list[i][0] - list[i - 1][0]));
      return list[list.length - 1][1];
    },
    range = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => lerp(a, b, i / n));
  const make = (o) => {
    const { k, mid, ground, front, back } = o,
      wide = k * 1.08,
      X = (px) => (mid - px) * k,
      Y = (py) => (ground - py) * k,
      arch = (px) => {
        let y = at(o.low, px);
        for (const c of o.axles) {
          const d = Math.abs(px - c);
          if (d < o.arch) y = Math.min(y, o.hub - Math.sqrt(o.arch * o.arch - d * d));
        }
        return y;
      },
      half = (py) => at(o.half, py),
      /* recorte da imagem de cada vista: canto na folha e canto no atlas */
      uv = ([x, y, u, v], px, py) => [(px - x + u) / W, (py - y + v) / H, 0],
      side = (px, py) => uv(o.view.side, px, py),
      top = (px, z) => uv(o.view.top, o.view.top[0] + ((px - o.view.side[0]) * o.topLen), o.topMid - z * o.topWide),
      sheet = (m, grid, inside) => m.skin(grid.map((r) => r.map((c) => c[0])), (i, j) => grid[i][j][1], 2 + 0.04, false, inside);
    const body = new Mesh((m) => {
      const core = [0, Y(250), 0],
        cut = 0.84,
        noseCut = at(o.nose, cut),
        tailCut = at(o.tail, cut),
        x0 = front + noseCut,
        x1 = back - tailCut,
        ease = (v) => v * v * (3 - 2 * v),
        /* largura do carro visto de cima em cada ponto do comprimento */
        plan = (px) => {
          const inv = (list, d) => at(list.map(([r, v]) => [v, r]), d);
          return Math.min(inv(o.nose, px - front), inv(o.tail, back - px));
        };
      const cols = [];
      for (let px = x0; px < x1; ) {
        cols.push(px);
        px += o.axles.some((c) => Math.abs(px - c) < o.arch + 7) ? 4.5 : 13;
      }
      cols.push(x1);
      const rows = [0, 0.16, 0.32, 0.46, 0.57, 0.66, 0.74, 0.82, 0.9, 0.955, 1];
      for (const s of [-1, 1])
        sheet(
          m,
          cols.map((px) => {
            const lo = arch(px),
              nearFront = ease(clamp((front + noseCut + 40 - px) / 40, 0, 1)),
              nearBack = ease(clamp((px - x1 + 45) / 45, 0, 1)),
              hi = at(o.roof, px + (at(o.face, o.hoodTop) - front) * nearFront - (back - at(o.rear, o.glassTop)) * nearBack);
            return rows.map((q) => {
              const y = lerp(lo, hi, q),
                x = px + (at(o.face, y) - front) * nearFront - (back - at(o.rear, y)) * nearBack;
              return [[X(x), Y(y), s * half(y) * plan(px) * wide], side(x, y)];
            });
          }),
          core,
        );
      /* capô, para-brisa e teto */
      const across = [-1, -0.985, -0.93, -0.7, -0.35, 0, 0.35, 0.7, 0.93, 0.985, 1],
        long = [...range(0, 1, 46)];
      sheet(
        m,
        long.map((t) =>
          across.map((r) => {
            const nose = at(o.nose, Math.abs(r) * cut),
              tail = at(o.tail, Math.abs(r) * cut),
              a = at(o.face, o.hoodTop) + nose,
              b = at(o.rear, o.glassTop) - tail,
              px = lerp(a, b, t),
              y = at(o.roof, px),
              z = r * half(y) * Math.min(plan(px), lerp(cut, 1, ease(clamp(Math.min(t, 1 - t) * 9, 0, 1))));
            return [[X(px), Y(y) + (1 - r * r) * 0.55 * ease(clamp(Math.min(t, 1 - t) * 6, 0, 1)), z * wide], top(px, z)];
          }),
        ),
        core,
      );
      /* frente e traseira */
      for (const [face, round, view, dir, high] of [
        [o.face, o.nose, o.view.front, 1, o.hoodTop],
        [o.rear, o.tail, o.view.back, -1, o.glassTop],
      ])
        sheet(
          m,
          range(0, 1, 18).map((q) =>
            range(-cut, cut, 14).map((r) => {
              const off = at(round, Math.abs(r)),
                y = lerp(at(o.low, dir > 0 ? front + 12 : back - 30), at(o.roof, at(face, high) + dir * off), q),
                x = at(face, y) + dir * off,
                z = r * half(y);
              return [[X(x), Y(y), z * wide], uv(view, (dir > 0 ? o.frontMid - z : o.backMid + z), y)];
            }),
          ),
          core,
        );
      /* por baixo e dentro das caixas de roda */
      m.box(X(mid), Y(ground - 38), 0, (back - front - 50) * k, 7, half(250) * wide * 1.3, '#08090b', MATTE);
      m.box(X((o.axles[0] + o.axles[1]) / 2), Y(at(o.low, mid)) - 0.1, 0, (o.axles[1] - o.axles[0] - o.arch * 2) * k, 1.6, half(250) * wide * 1.94, '#0c0d10', MATTE);
      const D = '#1a1c21',
        z = (v) => v * wide,
        line = (pts, r, col = D) => {
          for (let i = 0; i + 1 < pts.length; i++) m.rod(...[pts[i], pts[i + 1]].map(([a, b, c]) => [X(a), Y(b), z(c)]), r, col, SATIN, 6);
        };
      for (const s of [-1, 1]) {
        /* retrovisor */
        m.box(X(o.mirror[0]), Y(o.mirror[1]), s * z(half(o.mirror[1]) + 14), 1.5, 2, 3, '#24262c', PAINT, 0.85, 0.9);
        m.box(X(o.mirror[0]), Y(o.mirror[1]) + 0.2, s * z(half(o.mirror[1]) + 1), 0.8, 0.7, 2.4, D, SATIN);
        /* quebra-mato */
        const b = o.bar;
        line([[b + 14, 203, 60], [b + 7, 212, 60], [b + 2, 240, 60], [b + 3, 280, 60], [b + 12, 295, 60], [front + 6, 296, 60]].map(([a, h, c]) => [a, h + o.dy, s * c]), 0.42);
        line([[b + 14, 203, 60], [front + 6, 205, 60]].map(([a, h, c]) => [a, h + o.dy, s * c]), 0.35);
        /* faróis e lanternas com luz própria */
        m.box(X(front + at(o.nose, 0.76)), Y(o.lamp), s * z(half(o.lamp) * 0.75), 0.9, 0.9, 1.4, '#fff3cf', LIT);
        m.box(X(at(o.rear, 215) - at(o.tail, 0.83)), Y(222 + o.dy), s * z(half(215) * 0.83), 0.7, 2.2, 0.8, '#ff1f1a', LIT);
        /* estrobo discreto */
        m.box(X(b + 1), Y(238 + o.dy), s * z(60), 0.5, 1.2, 0.5, '#3a7bff', BLINK);
        m.box(X(front + 0.5), Y(216 + o.dy), s * z(34), 0.7, 0.6, 2, s > 0 ? '#3a7bff' : '#dfe9ff', BLINK);
      }
      line([[o.bar + 8, 295 + o.dy, -60], [o.bar + 8, 295 + o.dy, 60]], 0.4);
      line([[o.bar + 2, 254 + o.dy, -60], [o.bar + 2, 254 + o.dy, 60]], 0.34);
      o.extra(m, { X, Y, z, line, D, k });
    });
    const wheels = o.axles.flatMap((a, i) => [-1, 1].map((s) => ({ x: X(a), z: s * (half(250) * wide - 2), r: o.tire * k, w: 4.4, front: !i }))),
      disc = (m, s) =>
        m.skin(
          [1, 0.02].map((r) => range(0, 1, 26).map((t) => [Math.cos(t * TAU) * r, Math.sin(t * TAU) * r, s * 0.5])),
          (i, j) => side(o.axles[0] + Math.cos((j / 26) * TAU) * o.tire * (i ? 0.02 : 0.97), o.hub - Math.sin((j / 26) * TAU) * o.tire * (i ? 0.02 : 0.97)),
          2 + SATIN,
          false,
          [0, 0, 0],
        );
    return {
      body,
      wheels,
      tyre: new Mesh((m) => {
        m.loft([-0.5, -0.4, 0.4, 0.5].map((v, i) => Array.from({ length: 24 }, (_, j) => [Math.cos((j / 24) * TAU) * (i % 3 ? 1 : 0.95), Math.sin((j / 24) * TAU) * (i % 3 ? 1 : 0.95), v])), '#121316', MATTE, false);
        disc(m, 1);
        disc(m, -1);
      }),
      plates: [
        { x: X(at(o.rear, o.plate[1]) + 1), y: Y(o.plate[1]), s: 0.62 },
        { x: X(at(o.face, o.plate[0]) - 1.5), y: Y(o.plate[0]), s: 0.62 },
      ],
      bar: null,
      far: o.far,
    };
  };
  const nose = [[0, 0], [0.48, 0], [0.58, 4], [0.67, 10], [0.77, 17], [0.84, 25], [0.9, 35], [0.96, 46], [1, 62]],
    tail = [[0, 0], [0.38, 0], [0.66, 6], [0.84, 16], [0.93, 32], [0.97, 45], [1, 62]];
  const suburban = make({
    k: 0.118, mid: 985, ground: 335, front: 703, back: 1284, dy: 0, bar: 678, far: 1.2,
    axles: [803, 1152], hub: 290, tire: 45.5, arch: 52,
    roof: [[703, 206], [708, 201], [714, 197], [724, 194.5], [760, 189], [800, 184.5], [832, 182], [846, 179], [858, 172], [880, 158], [900, 146], [920, 134.5], [935, 129], [960, 125.5], [990, 124], [1010, 122.5], [1200, 122.5], [1240, 126], [1262, 130], [1284, 133]],
    low: [[703, 296], [714, 306], [750, 307], [760, 300], [1200, 300], [1255, 293], [1284, 284]],
    face: [[197, 712], [204, 706], [212, 703], [250, 703], [290, 705], [306, 713]],
    rear: [[128, 1268], [138, 1268], [141, 1257], [186, 1279], [200, 1283], [248, 1284], [253, 1292], [274, 1292], [284, 1276]],
    half: [[121, 64], [124, 71], [130, 78], [140, 83], [160, 91], [180, 99], [188, 104], [196, 110], [204, 114], [215, 115.5], [290, 116], [300, 113], [307, 107]],
    nose, tail, spoiler: 1268, hoodTop: 197, glassTop: 131, mirror: [886, 187], lamp: 218, plate: [277, 219],
    topLen: 589 / 617, topMid: 549, topWide: 104 / 116, frontMid: 191, backMid: 503.5,
    view: { side: [678, 92, 0, 0], top: [56, 429, 0, 520], front: [60, 92, 625, 0], back: [372, 92, 625, 250] },
    extra(m, { X, Y, z, line, D, k }) {
      for (const x of [1037, 1190]) {
        line([[x, 115, -66], [x, 115, 66]], 0.4);
        for (const s of [-1, 1]) m.box(X(x), Y(123), s * z(66), 1.6, 0.9, 1, D, SATIN);
      }
      for (const s of [-1, 1]) line([[1213, 122, s * 58], [1217, 94, s * 58]], 0.13);
    },
  });
  const tahoe = make({
    k: 0.1095, mid: 994, ground: 345, front: 719, back: 1283, dy: 3, bar: 694, far: 1.14,
    axles: [826, 1157], hub: 296, tire: 48.5, arch: 55,
    roof: [[719, 209], [724, 203], [730, 199], [740, 196], [775, 189], [810, 184], [850, 181], [868, 177], [890, 164], [910, 151.5], [930, 139], [945, 130], [960, 125], [985, 122.5], [1020, 121.5], [1040, 118], [1100, 117], [1200, 117], [1225, 120], [1250, 125], [1264, 128], [1283, 131]],
    low: [[719, 298], [728, 303], [770, 304], [780, 306], [1100, 307], [1205, 305], [1258, 299], [1283, 290]],
    face: [[199, 728], [206, 722], [214, 719], [252, 719], [292, 721], [304, 729]],
    rear: [[126, 1266], [135, 1266], [138, 1257], [185, 1277], [200, 1281], [254, 1283], [259, 1292], [282, 1292], [291, 1276]],
    half: [[116, 72], [120, 79], [126, 87], [135, 93], [150, 99], [170, 107], [180, 110], [190, 116], [200, 122], [210, 125], [298, 125], [308, 118]],
    nose, tail, spoiler: 1266, hoodTop: 199, glassTop: 128, mirror: [925, 187], lamp: 222, plate: [286, 221],
    topLen: 602 / 603, topMid: 550, topWide: 120 / 125, frontMid: 200, backMid: 520.5,
    view: { side: [693, 79, 0, 248], top: [57, 414, 0, 762], front: [60, 79, 625, 500], back: [382, 79, 625, 772] },
    extra(m, { X, Y, z, line, D }) {
      /* bagageiro */
      const c = [[1036, 99], [1218, 99]];
      for (const s of [-1, 1]) {
        line([[1024, 111, s * 70], [1036, 99, s * 73], [1218, 99, s * 73], [1223, 111, s * 70], [1024, 111, s * 70]], 0.38);
        for (const x of [1060, 1125, 1190]) line([[x, 99, s * 73], [x, 117, s * 68]], 0.42);
        line([[1196, 108, s * 52], [1197, 80, s * 52]], 0.13);
      }
      for (const [x, y] of c) line([[x, y, -73], [x, y, 73]], 0.38);
      for (let x = 1050; x < 1220; x += 24) line([[x, 111, -70], [x, 111, 70]], 0.26);
      /* barra de luz */
      m.box(X(994), Y(120), 0, 2.4, 0.5, z(140), D, SATIN);
      for (let i = 0; i < 7; i++) m.box(X(994), Y(118), z((i - 3) * 21.5), 3.2, 0.9, z(19.5), i < 3 ? '#2f7bff' : i > 3 ? '#e9f1ff' : '#8fb8ff', BLINK);
    },
  });
  return { suburban, tahoe };
})();
Object.assign(PLAYER, GUARD_CARS);
