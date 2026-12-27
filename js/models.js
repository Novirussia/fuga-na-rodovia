/* ---------- modelos 3D (a frente aponta para +x) ---------- */
const DARK = '#14171d',
  WINDOW = '#16222f';
const wheelMesh = new Mesh((m) => {
  m.rod([0, 0, -0.5], [0, 0, 0.5], 1, '#0b0c0f', MATTE, 14);
  m.rod([0, 0, -0.54], [0, 0, 0.54], 0.62, '#a9b1bd', PAINT, 10);
  m.rod([0, 0, -0.57], [0, 0, 0.57], 0.2, '#2a2e38', SATIN, 6);
});
const lampRed = new Mesh((m) => m.box(0, 0, 0, 1, 1, 1, '#ff2418', LIT, 0.8, 0.9)),
  lampBlue = new Mesh((m) => m.box(0, 0, 0, 1, 1, 1, '#1f5cff', LIT, 0.8, 0.9)),
  rotorMesh = new Mesh((m) => {
    m.box(0, 0, 0, 128, 1, 5, '#30343c');
    m.box(0, 0, 0, 5, 1, 128, '#30343c');
  });

/* seção transversal da carroceria, com cantos chanfrados */
const slice = (x, w, y0, y1, c = 2.4) => {
  const half = [
    [w * 0.84, y0],
    [w, y0 + (y1 - y0) * 0.32],
    [w * 0.97, y1 - c],
    [w * 0.8, y1],
  ];
  return [...half.map(([z, y]) => [x, y, z]), ...half.reverse().map(([z, y]) => [x, y, -z])];
};
const slab = (x0, x1, w, y, c = 3) => [
  [x0 + c, y, -w],
  [x1 - c, y, -w],
  [x1, y, -w + c],
  [x1, y, w - c],
  [x1 - c, y, w],
  [x0 + c, y, w],
  [x0, y, w - c],
  [x0, y, -w + c],
];
/* carro completo a partir de medidas; "extra" acrescenta os detalhes */
function vehicle(o, extra) {
  const { l, w, col } = o,
    h = l / 2,
    v = w / 2,
    low = o.low ?? 3,
    belt = o.belt ?? 12.5,
    hood = o.hood ?? belt - 1.6,
    nose = o.nose ?? 0.74,
    deck = o.deck ?? belt - 0.4,
    roof = o.roof ?? belt + 7,
    [rb, fb, rt, ft] = o.cabin ?? [-0.64, 0.34, -0.42, 0.08],
    r = o.wheel ?? 4.8;
  const body = new Mesh((m) => {
    m.loft(
      [
        slice(-h, v * 0.86, low + 2, deck - 2.5),
        slice(-h + 2.5, v * 0.97, low, deck),
        slice(-h * 0.55, v, low, belt),
        slice(h * 0.3, v * 0.97, low, belt),
        slice(h * 0.62, v * 0.98, low, hood),
        slice(h - 4, v * lerp(nose, 1, 0.62), low, hood - 1.5),
        slice(h, v * nose, low + 1.5, hood - 4),
      ],
      col,
      PAINT,
    );
    // vidros e teto
    const cw = v * 0.84,
      tw = v * 0.66;
    m.loft([slab(rb * h, fb * h, cw, belt - 0.6), slab(rt * h, ft * h, tw, roof)], WINDOW, GLASS);
    m.loft([slab(rt * h - 0.6, ft * h + 0.6, tw + 0.5, roof - 0.5), slab(rt * h + 1, ft * h - 1, tw - 1, roof + 0.9)], o.top ?? col, PAINT);
    for (const s of [-1, 1]) {
      const mid = lerp(rb, fb, 0.46) * h,
        midT = lerp(rt, ft, 0.4) * h;
      m.rod([mid, belt - 0.6, s * cw], [midT, roof, s * tw], 0.9, o.top ?? col, PAINT, 4);
      m.rod([rb * h + 2, belt - 0.6, s * (cw - 1)], [rt * h + 1, roof, s * (tw - 0.6)], 0.9, o.top ?? col, PAINT, 4);
      m.rod([fb * h - 2, belt - 0.6, s * (cw - 1)], [ft * h - 1, roof, s * (tw - 0.6)], 0.7, o.top ?? col, PAINT, 4);
      m.box(fb * h - 5, belt - 0.5, s * (v + 1.2), 3, 2.4, 3, col, PAINT); // retrovisor
      m.box(h - 2.6, hood - 5.4, s * v * nose * 0.82, 4, 2.4, v * 0.3, '#fff3cf', LIT);
      m.box(-h + 0.6, deck - 5, s * v * 0.66, 2, 2.3, v * 0.34, '#ff1f1a', LIT);
      m.box(0, low - 0.6, s * (v - 0.8), l * 0.5, 2, 1.6, DARK);
      for (const x of [-0.6, 0.6]) m.rod([x * h, r, s * (v - 5.4)], [x * h, r, s * (v + 0.25)], r + 1.1, '#0a0b0e', MATTE, 12);
    }
    m.box(h - 1, low + 0.4, 0, 2.6, 3, v * nose * 1.1, DARK, SATIN);
    m.box(-h + 0.8, low + 0.2, 0, 2.4, 3, v * 1.2, DARK, SATIN);
    const k = { h, v, low, belt, hood, deck, roof, rt: rt * h, ft: ft * h, fb: fb * h, rb: rb * h };
    if (extra) extra(m, k);
    if (addStripe) stripes(m, k, addStripe, [-3.4, 3.4], 2.6);
  });
  const wheels = [];
  for (const x of [-0.6, 0.6])
    for (const s of [-1, 1]) wheels.push({ x: x * h, z: s * (v - 1.6), r, w: o.tire ?? 4.6, front: x > 0 });
  const plates = [{ x: -h - 0.7, y: Math.max(low + 2.6, (low + deck) / 2 - 0.4) }, { x: h + (o.plate ?? 0.6), y: low + 2.4, s: 0.86 }];
  return { body, wheels, plates, bar: o.bar ? { x: ((rt + ft) / 2) * h, y: roof + 0.8, w: w * 0.6 } : null };
}
/* faixas pintadas no capô, teto e porta-malas */
function stripes(m, k, col, at, width) {
  for (const z of at) {
    m.box((k.fb + k.h) / 2 - 1.5, k.hood - 0.7, z, k.h - k.fb - 9, 1.15, width, col, PAINT);
    m.box((k.rt + k.ft) / 2, k.roof + 0.4, z, k.ft - k.rt - 3, 0.8, width, col, PAINT);
    m.box((k.rb - k.h) / 2, k.deck - 0.6, z, k.h + k.rb - 5, 0.9, width, col, PAINT);
  }
}
function wing(m, k, col, height, width = 1) {
  for (const s of [-1, 1]) m.box(-k.h + 4, k.deck - 1, s * k.v * 0.55, 2.4, height, 1.2, DARK);
  m.box(-k.h + 3, k.deck + height - 1.4, 0, 6, 1.3, k.v * 2 * width, col, PAINT);
}
const bullbar = (m, k, col = '#8d95a1') => {
  m.rod([k.h + 2.4, 5, -k.v * 0.8], [k.h + 2.4, 5, k.v * 0.8], 1, col, SATIN);
  m.rod([k.h + 2, 10, -k.v * 0.7], [k.h + 2, 10, k.v * 0.7], 1, col, SATIN);
  for (const s of [-1, 1]) m.rod([k.h + 2.4, 3, s * k.v * 0.5], [k.h + 1.4, 11, s * k.v * 0.5], 1.1, col, SATIN);
};

/* ---------- polícia ---------- */
const whiteDoors = (m, k) => {
  for (const s of [-1, 1]) m.box(-1, k.low + 1.6, s * (k.v - 0.35), k.h * 0.92, k.belt - k.low - 3.6, 1.2, '#eef1f5', PAINT);
};
const POLICE = {
  car: vehicle({ l: 50, w: 26, col: '#1b1f28', top: '#eef1f5', bar: true }, whiteDoors),
  fast: vehicle(
    { l: 52, w: 25, col: '#1d44b8', belt: 11.5, roof: 17.5, nose: 0.62, cabin: [-0.6, 0.38, -0.34, 0.04], bar: true },
    (m, k) => {
      stripes(m, k, '#eef1f5', [0], 5);
      wing(m, k, '#122a75', 3);
    },
  ),
  suv: vehicle(
    { l: 58, w: 32, col: '#23262e', low: 5, belt: 17, roof: 26, hood: 16, nose: 0.86, wheel: 6.4, tire: 6, cabin: [-0.94, 0.36, -0.86, 0.12], top: '#eef1f5', bar: true },
    (m, k) => {
      whiteDoors(m, k);
      bullbar(m, k);
      for (const s of [-1, 1]) m.rod([k.rt + 3, k.roof + 1.6, s * 8], [-4, k.roof + 1.6, s * 8], 0.7, DARK);
    },
  ),
  tank: vehicle(
    { l: 72, w: 40, col: '#4d5f3a', low: 6, belt: 22, roof: 31, hood: 20, deck: 21, nose: 0.8, wheel: 8, tire: 8, cabin: [-0.92, 0.42, -0.8, 0.24], top: '#5c7046', bar: true },
    (m, k) => {
      m.cone(-10, k.roof, 0, 9, 7, 6, 10, '#3c4b2d', SATIN);
      m.rod([-8, k.roof + 3.5, 0], [20, k.roof + 4.5, 0], 1.6, DARK, SATIN, 8);
      m.box(k.h + 2, 5, 0, 5, 12, k.v * 1.9, '#7d8590', SATIN, 0.6);
      for (const s of [-1, 1]) m.box(0, 8, s * k.v, 46, 10, 2, '#3a4a2b', SATIN);
    },
  ),
  ram: vehicle(
    { l: 58, w: 30, col: '#f0640f', low: 4, belt: 15, roof: 23, nose: 0.9, wheel: 6, tire: 6, bar: true },
    (m, k) => {
      stripes(m, k, DARK, [-7, 0, 7], 2.6);
      m.loft(
        [
          [[k.h, 2, -18], [k.h + 3, 2, -18], [k.h + 1, 14, -18], [k.h - 1, 14, -18]],
          [[k.h + 5, 2, 0], [k.h + 9, 2, 0], [k.h + 6, 14, 0], [k.h + 4, 14, 0]],
          [[k.h, 2, 18], [k.h + 3, 2, 18], [k.h + 1, 14, 18], [k.h - 1, 14, 18]],
        ],
        '#aab2bd',
        SATIN,
      );
    },
  ),
  spiker: vehicle(
    { l: 56, w: 29, col: '#e0bb12', low: 4, belt: 14, roof: 22, deck: 9, cabin: [-0.12, 0.42, -0.06, 0.2], wheel: 5.6, tire: 5.4, bar: true },
    (m, k) => {
      m.box(-k.h * 0.58, 9, 0, k.h * 0.8, 4, k.v * 1.8, DARK);
      for (let i = 0; i < 4; i++) for (const s of [-1, 0, 1]) m.cone(-24 + i * 5.4, 13, s * 7, 2, 0, 7, 5, '#d5dbe4', PAINT);
    },
  ),
  fed: vehicle(
    { l: 54, w: 27, col: '#0c0e13', belt: 12, roof: 18, nose: 0.66, bar: true, cabin: [-0.68, 0.36, -0.44, 0.06] },
    (m, k) => stripes(m, k, '#e8b923', [0], 3.4),
  ),
  moto: (() => {
    const body = new Mesh((m) => {
      m.loft([slice(-13, 2.6, 6, 10, 1), slice(-4, 3.6, 5, 12, 1), slice(6, 3.6, 5, 13, 1), slice(12, 1.6, 8, 12, 1)], '#eef1f5', PAINT);
      m.box(-8, 8, 0, 8, 4, 9, '#1d3a96', PAINT);
      m.rod([10, 14, -7], [10, 14, 7], 0.8, DARK);
      m.box(13, 9, 0, 2, 3, 3, '#fff3cf', LIT);
      m.box(-14, 9, 0, 1.5, 2, 3, '#ff1f1a', LIT);
      m.rod([-3, 11, 0], [0, 20, 0], 3.4, '#1a2036', MATTE, 7, 4); // piloto
      for (const s of [-1, 1]) {
        m.rod([0, 19, s * 4], [9, 14.5, s * 6], 1.3, '#1a2036');
        m.rod([-2, 11, s * 2.4], [4, 6, s * 4], 1.6, '#1a2036');
      }
      m.ball(2, 24, 0, 3.7, '#f4f5f7', PAINT, 10);
      m.box(4.6, 23, 0, 2, 2, 5, WINDOW, GLASS);
    });
    return {
      body,
      wheels: [
        { x: -11, z: 0, r: 5.4, w: 3, front: false },
        { x: 11, z: 0, r: 5.4, w: 2.6, front: true },
      ],
      bar: { x: -10, y: 13, w: 7 },
    };
  })(),
};
const heliMesh = new Mesh((m) => {
  m.ball(2, 0, 0, 17, '#24386e', PAINT, 14, 0.85, 1.45);
  m.ball(13, 2, 0, 13, WINDOW, GLASS, 12, 0.8, 1.05);
  m.rod([-18, 2, 0], [-62, 7, 0], 5, '#24386e', PAINT, 8, 2);
  m.box(-62, 5, 0, 9, 15, 1.6, '#eef1f5', PAINT, 0.6);
  m.box(-56, 7, 0, 7, 1.2, 20, '#eef1f5', PAINT);
  m.rod([0, 12, 0], [0, 20, 0], 2, DARK);
  for (const s of [-1, 1]) {
    m.rod([-18, -20, s * 13], [22, -20, s * 13], 1.3, '#8d95a1', SATIN);
    for (const x of [-9, 12]) m.rod([x, -8, s * 8], [x, -20, s * 13], 1, '#8d95a1', SATIN);
  }
});

/* ---------- carros do jogador ---------- */
const BUILD = {
  classico: () => vehicle({ l: 50, w: 25, col: '#e02a20', belt: 12, roof: 18.5, nose: 0.7 }, (m, k) => {
    stripes(m, k, '#fff6e6', [-3.4, 3.4], 2.6);
    wing(m, k, '#b81d16', 3.5);
  }),
  hatch: () => vehicle({ l: 44, w: 25, col: '#35b85a', belt: 13, roof: 21, deck: 12.6, nose: 0.82, cabin: [-0.96, 0.4, -0.8, 0.12] }, (m, k) => {
    m.box(k.rt - 1, k.roof - 0.4, 0, 5, 1.2, k.v * 1.3, DARK, SATIN);
    stripes(m, k, '#10141d', [5], 3);
  }),
  rally: () => vehicle({ plate: 3.4, l: 52, w: 27, col: '#1f5fe0', low: 4.4, belt: 14, roof: 21.5, wheel: 5.6, tire: 5.6 }, (m, k) => {
    stripes(m, k, '#ffd23f', [-5, 5], 3);
    wing(m, k, '#ffd23f', 7, 1.02);
    m.rod([k.h + 2, 9.5, -9], [k.h + 2, 9.5, 9], 0.8, DARK);
    for (const z of [-7, -2.4, 2.4, 7]) m.rod([k.h, 9.5, z], [k.h + 3, 9.5, z], 2.1, '#fff3cf', LIT, 10);
    m.box(k.ft - 7, k.roof + 0.6, 0, 6, 2.6, 6, DARK, SATIN, 0.7);
  }),
  muscle: () => vehicle({ l: 54, w: 27, col: '#ff9d14', belt: 12.5, hood: 12.4, roof: 18.5, nose: 0.88, cabin: [-0.72, 0.18, -0.42, -0.06], wheel: 5.4, tire: 6 }, (m, k) => {
    stripes(m, k, '#10141d', [-3.6, 3.6], 3.4);
    m.box(k.h * 0.52, k.hood - 0.6, 0, 11, 3.6, 7, DARK, SATIN, 0.8);
    m.box(-k.h + 3, k.deck - 0.5, 0, 4, 1.8, k.v * 1.7, DARK, SATIN);
  }),
  super: () => vehicle({ l: 54, w: 27, col: '#12c3d8', low: 2.4, belt: 10.5, hood: 8.6, roof: 15.5, nose: 0.6, cabin: [-0.5, 0.5, -0.26, 0.12], wheel: 5 }, (m, k) => {
    for (let i = 0; i < 4; i++) m.box(-13 - i * 3, k.belt - 0.6, 0, 1.6, 1.2, 14, DARK, SATIN);
    for (const s of [-1, 1]) m.box(-7, 5, s * (k.v - 0.2), 9, 4, 1.4, DARK);
    wing(m, k, '#0b2a33', 4.5);
  }),
  picape: () => vehicle({ plate: 3.8, l: 60, w: 32, col: '#4a505e', low: 6, belt: 18, hood: 17.6, roof: 27, deck: 11, nose: 0.9, cabin: [-0.16, 0.42, -0.1, 0.18], wheel: 7.4, tire: 7 }, (m, k) => {
    const x = -k.h * 0.58;
    m.box(x, 10, 0, k.h * 0.82, 2, k.v * 1.86, '#20232b');
    for (const s of [-1, 1]) {
      m.box(x, 10, s * (k.v - 1.6), k.h * 0.84, 8.6, 2.6, '#4a505e', PAINT);
      m.rod([-5, 18, s * 11], [-5, 30, s * 9], 1.2, '#aab2bd', SATIN);
    }
    m.rod([-5, 30, -9], [-5, 30, 9], 1.2, '#aab2bd', SATIN);
    for (const z of [-6, 0, 6]) m.box(-3.6, 30, z, 2, 3, 4, '#fff3cf', LIT);
    m.box(-k.h + 1, 10, 0, 2.4, 8.4, k.v * 1.8, '#3b404c', PAINT);
    bullbar(m, k, '#c9ced8');
    m.box(k.h * 0.68, k.hood - 0.6, 0, 14, 1.2, 5, '#e02a20', PAINT);
  }),
  blindada: () => vehicle({ l: 62, w: 34, col: '#5b6340', low: 7, belt: 19, hood: 18.4, roof: 28, deck: 12, nose: 0.92, cabin: [-0.1, 0.42, -0.04, 0.2], wheel: 8, tire: 8 }, (m, k) => {
    const x = -k.h * 0.56;
    m.box(x, 11.5, 0, k.h * 0.86, 2, k.v * 1.86, '#23261c');
    for (const s of [-1, 1]) {
      m.box(x, 11, s * (k.v - 1.2), k.h * 0.88, 10.5, 3, '#5b6340', PAINT); // laterais blindadas
      for (const q of [-0.86, -0.56, -0.26]) m.box(k.h * q, 13, s * (k.v + 0.5), 7.6, 7, 1.2, '#4c5436', SATIN);
      m.box(4, 9, s * (k.v + 0.3), 17, 9, 1.4, '#4c5436', SATIN); // chapa na porta
      m.box(6.6, k.belt + 1.4, s * (k.v * 0.8), 9, 3.4, 1.2, '#30352a', SATIN); // fresta na janela
      m.rod([k.h * 0.12, 21, s * (k.v + 1)], [-k.h * 0.02, 32, s * (k.v - 2)], 0.9, DARK, SATIN); // snorkel e antena
    }
    m.box(-k.h + 1, 11, 0, 3, 10, k.v * 1.8, '#4c5436', SATIN);
    for (let i = 0; i < 5; i++) m.box(k.h * 0.3 + 4.4 - i * 0.55, k.belt + 0.9 + i * 1.75, 0, 1.2, 0.9, k.v * 1.42, '#30352a', SATIN); // grade no para-brisa
    m.loft(
      [
        [[k.h - 1, 4, -19], [k.h + 3, 4, -19], [k.h + 1, 17, -18], [k.h - 2, 17, -18]],
        [[k.h + 4, 3, 0], [k.h + 9, 3, 0], [k.h + 6, 18, 0], [k.h + 2, 18, 0]],
        [[k.h - 1, 4, 19], [k.h + 3, 4, 19], [k.h + 1, 17, 18], [k.h - 2, 17, 18]],
      ],
      '#3b4030',
      SATIN,
    );
    for (const z of [-11, -4, 4, 11]) m.cone(k.h + 5 - Math.abs(z) * 0.16, 9, z, 1.7, 0.2, 6, 5, '#aab2bd', SATIN);
    for (const z of [-8, 8]) m.rod([k.h * 0.12, k.roof + 2, z], [k.h * 0.12 + 3, k.roof + 2, z], 2.3, '#fff3cf', LIT, 10);
    m.box(k.h * 0.6, k.hood - 0.5, 0, 12, 2.4, 12, '#4c5436', SATIN, 0.85);
    m.rod([-4, 13, 13], [-4, 25, 13], 3, '#c0392b', SATIN, 8);
  }),
  dragao: () => vehicle({ l: 60, w: 32, col: '#e8500f', low: 2, belt: 10.4, hood: 8.4, roof: 15.4, nose: 0.8, cabin: [-0.4, 0.5, -0.16, 0.14], wheel: 5.4, tire: 6, top: '#0b0d12' }, (m, k) => {
    const carbon = '#0b0d12',
      ice = '#38d9ff';
    /* bico em garras, com a boca em carbono */
    m.loft([[[k.h - 5, 1.4, -13.5], [k.h + 2.6, 1.4, -11], [k.h + 2.2, 2.6, -11], [k.h - 5, 2.6, -13.5]], [[k.h - 5, 1.4, 0], [k.h + 5, 1.4, 0], [k.h + 4.6, 2.6, 0], [k.h - 5, 2.6, 0]], [[k.h - 5, 1.4, 13.5], [k.h + 2.6, 1.4, 11], [k.h + 2.2, 2.6, 11], [k.h - 5, 2.6, 13.5]]], carbon, SATIN);
    for (const s of [-1, 1]) {
      m.loft([[[k.h - 1, 2.4, s * 12.6], [k.h + 1.6, 2.4, s * 11], [k.h - 3, 7.2, s * 12.4]], [[k.h - 1, 2.4, s * 10.6], [k.h + 2.4, 2.4, s * 9], [k.h - 3, 6.6, s * 10.8]]], carbon, SATIN);
      /* para-lamas altos por cima das rodas, com filete de luz na frente */
      for (const x of [-0.6, 0.6])
        m.loft([[-9.4, 7.6], [-5.6, 11.8], [0, 13.4], [5.6, 11.6], [9.4, 7.2]].map(([d, y]) => [[x * k.h + d, 6.4, s * (k.v - 7)], [x * k.h + d, 6.4, s * (k.v + 0.9)], [x * k.h + d, y - 0.9, s * (k.v + 0.9)], [x * k.h + d, y, s * (k.v - 1.4)], [x * k.h + d, y - 0.4, s * (k.v - 7)]]), '#e8500f', PAINT);
      m.rod([k.h - 5.4, 9.9, s * (k.v - 6.6)], [k.h - 3.4, 8, s * (k.v - 0.6)], 0.5, '#fff3cf', LIT, 6);
      m.loft([[[k.h * 0.62, 8.6, s * 9], [k.h * 0.2, 11, s * 10.6], [k.h * 0.2, 8.6, s * 13]], [[k.h * 0.58, 8.8, s * 6.6], [k.h * 0.2, 10.8, s * 8.4], [k.h * 0.22, 8.8, s * 9]]], carbon, SATIN); // saída de ar do capô
      /* laterais largas, entrada de ar e saia */
      m.loft([[[2, 3, s * (k.v - 0.6)], [2, 8, s * (k.v - 0.4)], [-1, 8.6, s * (k.v - 1.6)]], [[-15, 3, s * (k.v + 1.4)], [-15, 9, s * (k.v + 0.6)], [-15, 10.6, s * (k.v - 2)]]], carbon, SATIN);
      m.box(-1, 1.2, s * (k.v + 0.9), 33, 1.4, 2.6, carbon, SATIN);
      m.rod([-17, 2.9, s * (k.v + 2.1)], [15, 2.9, s * (k.v + 1.8)], 0.42, ice, LIT, 6);
      /* espinha dupla e barbatanas */
      m.loft([[[-6, 14.6, s * 3.4], [-6, 14.6, s * 5], [-6, 15.6, s * 4.2]], [[-27, 9.6, s * 6.4], [-27, 9.6, s * 8], [-27, 15.2, s * 7.4]]], '#e8500f', PAINT);
      m.rod([-k.h + 0.4, 7.2, s * 2], [-k.h + 1, 7.8, s * 13], 0.6, '#ff2a1a', LIT, 6);
      m.cone(-k.h - 0.4, 2.6, s * 7, 1.6, 1.3, 3.2, 10, ice, LIT);
    }
    for (let i = 0; i < 6; i++) m.box(-9.5 - i * 2.7, k.belt + 1.6 - i * 0.34, 0, 1.5, 1.3, 7.6 - i * 0.5, carbon, SATIN, 0.7); // escamas do motor
    /* asa grande em dois andares */
    for (const s of [-1, 1]) {
      m.loft([[[-24, 9, s * 8], [-20, 9, s * 8], [-24, 9, s * 9]], [[-31, 19, s * 10], [-27, 19, s * 10], [-31, 19, s * 11]]], carbon, SATIN);
      m.loft([[[-34, 15.4, s * 16.4], [-23.6, 17.4, s * 16.4], [-24.6, 22, s * 16.4], [-34.6, 22.4, s * 16.4]], [[-34, 15.4, s * 17.2], [-23.6, 17.4, s * 17.2], [-24.6, 22, s * 17.2], [-34.6, 22.4, s * 17.2]]], '#e8500f', PAINT);
    }
    m.loft([[[-33.6, 19, -16.6], [-24.6, 18.4, -16.6], [-25, 19.8, -16.6], [-33.6, 20.6, -16.6]], [[-33.6, 19, 16.6], [-24.6, 18.4, 16.6], [-25, 19.8, 16.6], [-33.6, 20.6, 16.6]]], carbon, PAINT);
    m.box(-33.8, 20.2, 0, 0.9, 0.7, 31, '#ff2a1a', LIT);
    for (const z of [-9, -4.5, 0, 4.5, 9]) m.box(-k.h - 0.2, 1.4, z, 5, 3.4, 0.6, carbon, SATIN); // difusor
  }),
  hiper: () => vehicle({ l: 56, w: 28, col: '#7d1fd6', low: 2.2, belt: 10, hood: 7.8, roof: 14.6, nose: 0.52, cabin: [-0.46, 0.52, -0.2, 0.14], wheel: 5.2, tire: 5.4 }, (m, k) => {
    m.box(-14, k.belt - 0.6, 0, 16, 4.4, 1.4, '#12061f', PAINT, 0.4);
    for (const s of [-1, 1]) {
      m.box(-2, 3.4, s * k.v, 30, 1, 1, '#19e6ff', LIT);
      m.box(-13, k.belt - 0.7, s * 7, 12, 1.4, 4, '#12061f', SATIN);
    }
    wing(m, k, '#12061f', 6, 1.05);
    m.box(-k.h + 1, 6, 0, 1.4, 1.2, 20, '#ff1f6a', LIT);
  }),
  monstro: () => {
    const o = vehicle({ l: 58, w: 30, col: '#d81e68', low: 14, belt: 26, hood: 25, roof: 34, deck: 19, nose: 0.9, cabin: [-0.2, 0.4, -0.12, 0.16], wheel: 1 }, (m, k) => {
      m.box(-k.h * 0.6, 18, 0, k.h * 0.72, 1.5, k.v * 1.8, '#20232b');
      for (const s of [-1, 1]) {
        m.box(-k.h * 0.6, 18, s * (k.v - 1.4), k.h * 0.76, 8, 2.4, '#d81e68', PAINT);
        for (const x of [-18, 18]) m.rod([x, 11, s * 4], [x * 0.7, 18, s * 10], 1.4, '#ffd23f', SATIN);
      }
      for (const x of [-18, 18]) m.rod([x, 11, -15], [x, 11, 15], 2, '#30343c', SATIN);
      bullbar(m, { ...k, low: 14 }, '#c9ced8');
      m.box(k.h * 0.6, k.hood - 0.5, 0, 9, 5, 9, '#c9ced8', PAINT, 0.7);
    });
    o.wheels = [-18, 18].flatMap((x) => [-1, 1].map((s) => ({ x, z: s * 18, r: 11, w: 11, front: x > 0 })));
    return o;
  },
};
const PLAYER = Object.fromEntries(Object.entries(BUILD).map(([id, build]) => [id, build()]));

/* ---------- itens e obstáculos da pista ---------- */
const boxMesh = {};
for (const k in ITEMS)
  boxMesh[k] = new Mesh((m) => {
    if (k === 'G') return jerrycan(m);
    m.box(0, 0, 0, 27, 24, 27, ITEMS[k], PAINT, 0.94, 0.94);
    for (const a of [-1, 1])
      for (const b of [-1, 1]) {
        m.rod([a * 13.2, 0, b * 13.2], [a * 12.4, 24, b * 12.4], 1.6, DARK, SATIN, 4);
        m.rod([a * 13.2, 1, -13], [a * 13.2, 1, 13], 1.4, DARK, SATIN, 4);
        m.rod([-12.5, 24, b * 12.5], [12.5, 24, b * 12.5], 1.5, DARK, SATIN, 4);
        m.rod([a * 12.5, 24, -12.5], [a * 12.5, 24, 12.5], 1.5, DARK, SATIN, 4);
      }
  });
/* energia do carro elétrico: um raio em pé, no lugar do galão */
const BOLT = '#c8ff3d';
const boltMesh = new Mesh((m) => {
  const shape = [[5, 36], [-9, 16], [-1.5, 16], [-6, 0], [10, 21], [2, 21]],
    face = (z, grow) => shape.map(([x, y]) => [x * grow, 18 + (y - 18) * grow, z]);
  /* dois pedaços convexos formam o raio */
  for (const part_ of [[0, 1, 2, 5], [2, 3, 4, 5]]) {
    const cut = (z, g) => part_.map((i) => face(z, g)[i]);
    m.loft([cut(-4, 0.94), cut(-2.6, 1.06), cut(2.6, 1.06), cut(4, 0.94)], BOLT, LIT);
  }
  m.rod([0, -1, 0], [0, 1.4, 0], 9, '#0b0d12', SATIN, 16);
  m.rod([0, 1.4, 0], [0, 2.2, 0], 7.4, '#38d9ff', LIT, 16);
});
const itemMesh = (k) => (k === 'G' && electric() ? boltMesh : boxMesh[k]);
const itemColor = (k) => (k === 'G' && electric() ? BOLT : ITEMS[k]);
function jerrycan(m) {
  m.loft([slab(-12, 12, 8, 0, 3), slab(-12, 12, 8, 24, 3), slab(-9, 9, 6, 27, 3)], '#e8362b', PAINT);
  m.rod([8, 26, 0], [12, 33, 0], 2.6, '#ffd23f', PAINT, 8);
  m.rod([-8, 30, 0], [4, 30, 0], 1.3, DARK, SATIN);
  for (const x of [-8, 4]) m.rod([x, 26, 0], [x, 30, 0], 1.3, DARK, SATIN);
  for (const s of [-1, 1])
    for (const q of [-1, 1]) m.rod([-7 * q, 5, s * 8], [7 * q, 19, s * 8], 1.2, '#ffd23f', PAINT, 4);
}
const spikeMesh = new Mesh((m) => {
  m.box(0, 0, 0, 12, 1.6, 12, DARK);
  for (const s of [-1, 1]) for (const x of [-3, 3]) m.cone(x, 1.4, s * 3.4, 2, 0, 8, 5, '#dfe5ee', PAINT);
});
const barrierMesh = new Mesh((m) => {
  for (const s of [-1, 1]) {
    m.box(s * 20, 0, 0, 3, 17, 3, '#8d95a1', SATIN);
    m.box(s * 20, 0, 0, 4, 2, 16, '#30343c');
    m.ball(s * 20, 20, 0, 2.6, '#ff9a1f', BLINK, 7);
  }
  for (let i = 0; i < 6; i++) for (const y of [5, 12]) m.box(-21 + i * 8.4, y, 0, 8.4, 5, 2, i % 2 ? '#f4f5f7' : '#ff5a1a', PAINT);
});
const rampMesh = new Mesh((m) => {
  const l = 130,
    w = 104,
    h = 32,
    n = 8,
    at = (x, z, low = 0) => [x - l / 2, low ? 0 : (h * x) / l, z];
  for (let i = 0; i < n; i++) {
    const x0 = (l * i) / n,
      x1 = (l * (i + 1)) / n,
      ring = (x) => [at(x, -w / 2, 1), at(x, w / 2, 1), at(x, w / 2), at(x, -w / 2)];
    m.loft([ring(x0 + 0.01), ring(x1)], i % 2 ? '#23262d' : '#ffb224', SATIN);
  }
  for (const s of [-1, 1]) {
    m.rod([-l / 2, 1, (s * w) / 2], [l / 2, h + 1, (s * w) / 2], 2.2, '#f4f5f7', SATIN);
    for (let i = 1; i < 6; i++) m.ball(-l / 2 + (l * i) / 5, (h * i) / 5 + 3, (s * w) / 2, 2.6, '#3fe0ff', BLINK, 6);
  }
});
const bitMesh = new Mesh((m) => m.box(0, -0.5, 0, 1, 1, 0.7, '#ffffff', SATIN));

/* ---------- cenário ---------- */
const rock = (m, r, h, cols, seed) => {
  let y = 0;
  cols.forEach((c, i) => {
    const q = 1 - i * 0.17,
      next = 1 - (i + 1) * 0.17,
      step = h / cols.length;
    m.cone(0, y - (i ? 0 : 14), 0, r * q, r * lerp(q, next, 0.55), step + (i ? 0 : 14), 9, c, MATTE, 0.9, seed + i);
    y += step;
  });
};
const conifer = (m, layers, trunk, snow) => {
  m.cone(0, -14, 0, 4.5, 3, 32, 7, trunk);
  layers.forEach(([y, r, h, c], i) => {
    m.cone(0, y, 0, r, r * 0.12, h, 12, c, MATTE, 0.78, i + 1);
    if (snow) m.cone(0, y + h * 0.36, 0, r * 0.68, r * 0.08, h * 0.68, 12, snow, SATIN, 0.7, i + 1.4);
  });
};
const PINE = (a, b, c) => [
  [14, 27, 30, a],
  [32, 22, 28, b],
  [50, 16, 26, b],
  [66, 10, 24, c],
];
const lampPost = (m, glow = '#ffe9b0') => {
  m.cone(0, -14, 0, 3.4, 1.8, 90, 7, '#5b6377', SATIN);
  m.rod([0, 74, 0], [14, 80, 0], 1.4, '#5b6377', SATIN);
  m.box(16, 77, 0, 13, 3, 7, '#3d4458', SATIN);
  m.box(16, 75.6, 0, 11, 1.6, 5.6, glow, LIT);
};
const tower = (wall, roof, floors, lit) => (m) => {
  const s = 38,
    h = floors * 17 + 8;
  m.box(0, -30, 0, s * 2, h + 30, s * 2, wall, SATIN);
  m.box(0, h, 0, s * 2 + 4, 4, s * 2 + 4, roof, MATTE);
  m.box(-10, h + 4, -12, 26, 12, 20, '#4a5268');
  m.cone(18, h + 4, 14, 9, 9, 12, 10, '#8a93ad', SATIN);
  for (let f = 0; f < floors; f++)
    for (let i = 0; i < 4; i++)
      for (let side = 0; side < 4; side++) {
        const on = hash(f * 7 + i, side + lit) < 0.55,
          u = (i - 1.5) * 17,
          c = on ? ['#ffd27a', '#ffe9bd', '#9fd4ff'][(hash(i, f + side) * 3) | 0] : '#1a2136',
          x = side < 2 ? u : (side === 2 ? 1 : -1) * s,
          z = side < 2 ? (side ? 1 : -1) * s : u;
        m.box(x, 8 + f * 17, z, side < 2 ? 9 : 1, 9, side < 2 ? 1 : 9, c, on ? LIT : GLASS);
      }
};
/* cada região tem dois tipos de objeto: [t = 0, t = 1]. A altura acompanha a escala.
   "light" acende uma lâmpada no topo; "tall" estica pela variação do objeto */
const PROPS = [
  [
    { mesh: [new Mesh((m) => rock(m, 27, 46, ['#8d4f35', '#b06a47', '#c98a60', '#dba27a'], 2)), new Mesh((m) => rock(m, 25, 62, ['#7d4630', '#a05d3f', '#c98a60', '#d99a70'], 5))] },
    {
      mesh: [
        new Mesh((m) => {
          const c = '#3b8a48';
          m.cone(0, -14, 0, 6.5, 6, 58, 9, c, MATTE, 0.86);
          m.ball(0, 44, 0, 6, c, MATTE, 9);
          for (const [s, y, t] of [[-1, 18, 22], [1, 26, 18]]) {
            m.rod([0, y, 0], [s * 15, y + 2, 0], 4.2, c, MATTE, 8);
            m.rod([s * 15, y, 0], [s * 15, y + t, 0], 4.2, c, MATTE, 8);
            m.ball(s * 15, y + t, 0, 4.2, c, MATTE, 8);
          }
        }),
      ],
    },
  ],
  [
    { mesh: [new Mesh((m) => conifer(m, PINE('#1e4d2a', '#27613a', '#357a47'), '#5a3d27'))] },
    {
      mesh: [
        new Mesh((m) => {
          m.cone(0, -14, 0, 6, 4, 42, 8, '#5d3f28');
          for (const [x, y, z, r, c] of [[0, 46, 0, 22, '#4a7d2e'], [13, 38, 7, 15, '#3f6e27'], [-13, 40, -5, 16, '#55893a'], [2, 60, -3, 14, '#68a044']])
            m.ball(x, y, z, r, c, MATTE, 9, 0.85);
        }),
      ],
    },
  ],
  [
    {
      mesh: [
        new Mesh(tower('#39425f', '#4b5578', 5, 1)),
        new Mesh(tower('#4a3f58', '#5b4a66', 7, 2)),
        new Mesh(tower('#31505c', '#3f5f6e', 9, 3)),
      ],
    },
    { mesh: [new Mesh((m) => lampPost(m))], light: '#ffd590' },
  ],
  [
    { mesh: [new Mesh((m) => conifer(m, PINE('#234a42', '#2f6255', '#3b7564'), '#4f3a2a', '#f1f7fb'))] },
    { mesh: [new Mesh((m) => rock(m, 21, 30, ['#6d7d92', '#8e9fb4', '#eaf2f8'], 3))] },
  ],
];
/* placas de trânsito, iguais em todas as regiões */
const signPost = (m, h = 62) => m.rod([0, -10, 0], [0, h, 0], 1.7, '#8d95a1', SATIN);
const SIGNS = [
  new Mesh((m) => {
    signPost(m, 52);
    m.rod([0, 58, 0], [0, 58, 2.4], 15, '#e0261c', SATIN, 18);
    m.rod([0, 58, 2.2], [0, 58, 3], 11.4, '#f6f8fb', SATIN, 18);
    for (const [x, y, w, h] of [[-4, 58, 2, 10], [-1.6, 53.8, 5, 2], [3.6, 58, 2, 10], [6.2, 53.8, 5, 2]]) m.box(x, y - h / 2, 3.2, w, h, 0.8, '#14171d');
  }),
  new Mesh((m) => {
    signPost(m, 50);
    m.rod([0, 57, 0], [0, 57, 2.4], 17, '#14171d', SATIN, 4);
    m.rod([0, 57, 2.2], [0, 57, 3], 14.6, '#ffc21f', SATIN, 4);
    m.box(0, 53, 3.2, 2.6, 11, 0.8, '#14171d');
    m.box(0, 48.6, 3.2, 2.6, 2.6, 0.8, '#14171d');
  }),
  new Mesh((m) => {
    for (const x of [-14, 14]) m.rod([x, -10, 0], [x, 44, 0], 1.7, '#8d95a1', SATIN);
    m.box(0, 40, 0, 50, 24, 2.4, '#f4f5f7', SATIN);
    m.box(0, 41.2, 1.2, 47.6, 21.6, 1.4, '#0d7a43', SATIN);
    for (const [y, w] of [[54, 30], [46, 22]]) m.box(-4, y, 2.2, w, 3, 0.6, '#f4f5f7', SATIN);
    m.box(17, 50, 2.2, 7, 3, 0.6, '#f4f5f7', SATIN);
  }),
];
/* o que quebra na batida: "heavy" derruba e machuca; o resto voa longe e quase não segura.
   Quem não está aqui (pedra, casa, prédio, gelo) é sólido */
const breakable = (mesh, heavy, sound, ...cols) => (mesh.brk = { heavy, sound, cols });
breakable(PROPS[0][1].mesh[0], true, 'wood', '#3b8a48', '#5aa766');
breakable(PROPS[1][0].mesh[0], true, 'wood', '#27613a', '#5a3d27');
breakable(PROPS[1][1].mesh[0], true, 'wood', '#4a7d2e', '#5d3f28');
breakable(PROPS[2][1].mesh[0], false, 'metal', '#5b6377', '#ffe9b0');
breakable(PROPS[3][0].mesh[0], true, 'wood', '#2f6255', '#f1f7fb');
for (const m of SIGNS) breakable(m, false, 'metal', '#8d95a1', '#f6f8fb');
const propMesh = (o) => {
  if (o.mesh) return o.mesh;
  const set = o.t === 2 ? SIGNS : PROPS[o.b][o.t].mesh;
  return set[((o.v * 997) | 0) % set.length];
};
/* miudezas do chão, sem colisão */
const DECO = [
  [
    new Mesh((m) => {
      for (let i = 0; i < 7; i++) m.rod([0, 0, 0], [Math.cos(i * 0.9) * 8, 9, Math.sin(i * 0.9) * 8], 1, '#93a257', MATTE, 3, 0.1);
    }),
    new Mesh((m) => rock(m, 7, 7, ['#a5674a', '#c98a60'], 4)),
  ],
  [
    new Mesh((m) => {
      m.ball(0, 3, 0, 9, '#35682f', MATTE, 8, 0.7);
      m.ball(7, 2, 4, 6, '#447a37', MATTE, 8, 0.7);
    }),
    new Mesh((m) => {
      for (let i = 0; i < 5; i++) m.ball(Math.cos(i * 1.3) * 7, 3, Math.sin(i * 1.3) * 7, 1.7, i % 2 ? '#f2d45c' : '#f07a9a', MATTE, 5);
    }),
  ],
  [new Mesh((m) => m.ball(0, 2, 0, 8, '#2f4a3a', MATTE, 8, 0.8)), new Mesh((m) => m.box(0, 0, 0, 10, 8, 8, '#4a526b', SATIN))],
  [
    new Mesh((m) => m.ball(0, 0, 0, 13, '#f2f8fc', SATIN, 9, 0.45)),
    new Mesh((m) => rock(m, 7, 8, ['#8796a8', '#eef5fa'], 6)),
  ],
];

/* ---------- desenho de um veículo ---------- */
const CHAR = [0.05, 0.05, 0.055];
function putVehicle(o, x, y, z, a, s = {}) {
  const { pitch = 0, roll = 0, steer = 0, spin = 0, flash = 0, tint, now = 0, siren, plate } = s,
    ca = Math.cos(a),
    sa = Math.sin(a);
  put(o.body, x, y, z, a, { pitch, roll, flash, tint });
  const sp = Math.sin(pitch),
    sr = Math.sin(roll);
  for (const w of o.wheels)
    put(o.tyre || wheelMesh, x + ca * w.x - sa * w.z, y + w.r + (s.lift ? w.x * sp - w.z * sr : 0), z + sa * w.x + ca * w.z, a + (w.front ? steer * 0.5 : 0), {
      sx: w.r,
      sy: w.r,
      sz: w.w,
      pitch: -spin / w.r,
      tint: tint ? [0.3, 0.3, 0.3] : o.rim,
      flash: flash > 1.5 ? flash : 0,
    });
  if (plate) putPlates(o, plate, x, y, z, a, pitch, roll, flash);
  if (!o.bar) return;
  const b = o.bar,
    f = ((now / 110) | 0) % 4,
    dim = [0.16, 0.16, 0.16];
  for (const side of [-1, 1]) {
    const bx = b.x - (b.y - 8) * pitch,
      bz = side * b.w * 0.27 + (b.y - 8) * roll;
    put(side < 0 ? lampRed : lampBlue, x + ca * bx - sa * bz, y + b.y + b.x * sp, z + sa * bx + ca * bz, a, {
      sx: 5,
      sy: 3.2,
      sz: b.w * 0.5,
      tint: siren && f !== (side < 0 ? 1 : 3) && f < 2 === side < 0 ? undefined : dim,
    });
  }
}
