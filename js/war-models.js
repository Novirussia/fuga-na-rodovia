/* ---------- modelos 3D da força máxima (a frente aponta para +x) ---------- */
/* placa fina na horizontal: pontos [x, z] vistos de cima, na altura y */
const plate3d = (m, pts, y, t, col, mat = SATIN) => m.loft([pts.map(([x, z]) => [x, y, z]), pts.map(([x, z]) => [x, y + t, z])], col, mat);
/* placa fina em pé: pontos [x, y] vistos de lado */
const fin3d = (m, pts, z, t, col, mat = SATIN) => m.loft([pts.map(([x, y]) => [x, y, z - t / 2]), pts.map(([x, y]) => [x, y, z + t / 2])], col, mat);

Object.assign(POLICE, {
  /* perseguição tática: baixa, larga, com para-choque de impacto */
  tactic: vehicle({ l: 55, w: 28, col: '#2b2f38', low: 2.8, belt: 12, hood: 11, roof: 17.6, nose: 0.8, wheel: 5.4, tire: 6, cabin: [-0.62, 0.32, -0.36, 0], top: '#14171d', bar: true }, (m, k) => {
    stripes(m, k, '#ff3b30', [-4, 4], 1.8);
    bullbar(m, k, '#5b626e');
    wing(m, k, '#14171d', 5, 0.95);
    for (const s of [-1, 1]) {
      m.box(-2, 6.4, s * (k.v + 0.2), 26, 1.6, 0.8, '#ff3b30', PAINT);
      m.box(k.h * 0.5, k.hood - 0.4, s * 6, 7, 1.6, 3.2, DARK, SATIN, 0.7);
    }
  }),
  /* viatura de pulso: furgão com a antena que apaga motores */
  jammer: vehicle({ l: 60, w: 31, col: '#e8ecf2', low: 5, belt: 18, hood: 14.6, deck: 17.6, roof: 27, nose: 0.84, wheel: 6, tire: 6, cabin: [-0.95, 0.5, -0.9, 0.24], bar: false }, (m, k) => {
    for (const s of [-1, 1]) {
      m.box(-6, 11, s * k.v, 40, 5, 1.2, '#6a3cff', PAINT);
      m.box(-12, 21, s * (k.v * 0.82), 22, 5.4, 1.4, '#e8ecf2', PAINT);
    }
    m.cone(-12, k.roof, 0, 6, 4.6, 4, 12, '#2a2e38', SATIN);
    m.rod([-12, k.roof + 3, 0], [-12, k.roof + 15, 0], 1.3, '#8d95a1', PAINT, 8);
    for (let i = 0; i < 3; i++) m.rod([-12, k.roof + 6 + i * 3.4, 0], [-12, k.roof + 7.2 + i * 3.4, 0], 6 - i * 1.4, i % 2 ? '#8d95a1' : '#6a3cff', PAINT, 14);
    m.ball(-12, k.roof + 17, 0, 2.6, '#b79bff', LIT, 10);
    bullbar(m, k);
  }),
  /* Caveirão: caixa blindada alta, com torre */
  skull: vehicle({ l: 78, w: 42, col: '#16181d', low: 7, belt: 26, hood: 23, deck: 25.4, roof: 36, nose: 0.86, wheel: 9, tire: 9, cabin: [-0.94, 0.46, -0.9, 0.3], top: '#1d2027', bar: true }, (m, k) => {
    for (const s of [-1, 1]) {
      m.box(-9, 16, s * (k.v + 0.2), 50, 14, 1.6, '#20242c', SATIN);
      for (const x of [-28, -15, -2]) {
        m.box(x, 30, s * (k.v * 0.82), 7, 3.4, 2, '#0a0b0e', GLASS);
        m.rod([x, 25.4, s * (k.v + 0.6)], [x, 25.4, s * (k.v + 2)], 1.4, '#0a0b0e', MATTE, 8);
      }
      m.ball(k.h * 0.18, 18, s * (k.v + 0.9), 5, '#eef1f5', MATTE, 12, 1.1, 0.25); // caveira na porta
      for (const q of [-1.7, 1.7]) m.ball(k.h * 0.18 + q, 18.6, s * (k.v + 1.9), 1.35, '#0a0b0e', MATTE, 8, 1.1, 0.4);
      m.box(k.h * 0.18, 13.4, s * (k.v + 1.2), 5, 2.4, 1.2, '#eef1f5', MATTE);
    }
    m.box(k.h + 2, 5, 0, 5, 15, k.v * 1.9, '#3a3f4a', SATIN, 0.6);
    for (let i = 0; i < 4; i++) m.box(k.h * 0.4 + 3 - i * 0.8, k.belt + 1 + i * 2.4, 0, 1.4, 1, k.v * 1.4, '#0a0b0e', SATIN);
    m.cone(-8, k.roof, 0, 10, 8, 6, 10, '#20242c', SATIN);
    for (const z of [-2, 2]) m.rod([-4, k.roof + 4, z], [18, k.roof + 5, z], 1.1, '#0a0b0e', PAINT, 8);
  }),
  /* caminhão lançador de foguetes, seis por seis, com a rampa levantada */
  astros: (() => {
    const green = '#56633c',
      dark = '#414c2c',
      body = new Mesh((m) => {
        m.box(0, 8, 0, 92, 4, 24, '#23271c', SATIN);
        m.loft([slice(22, 17, 11, 33), slice(30, 18, 11, 34), slice(42, 17.4, 11, 25), slice(47, 15.6, 11, 22)], green, PAINT);
        m.loft([[[40.6, 25.6, -14], [31.4, 33.4, -13.4], [31.4, 33.4, 13.4], [40.6, 25.6, 14]], [[41.8, 25.9, -14], [32.6, 34, -13.4], [32.6, 34, 13.4], [41.8, 25.9, 14]]], WINDOW, GLASS);
        for (const s of [-1, 1]) {
          m.box(28, 24, s * 17.4, 9, 7, 1.4, WINDOW, GLASS);
          m.box(47.4, 14, s * 10.4, 1.6, 3, 4.4, '#fff3cf', LIT);
          m.rod([24, 12, s * 15], [24, 40, s * 13], 1, DARK, SATIN, 6);
          for (const x of [-34, -12]) m.rod([x, 9, s * 13], [x, -1, s * 19], 1.6, '#8d95a1', SATIN, 8);
        }
        m.cone(-14, 12, 0, 13, 11, 5, 14, dark, SATIN);
        /* caixa com os tubos, apontada para cima e para a frente */
        const at = (u, v, z) => [-34 + u * 0.88 - v * 0.47, 17 + u * 0.47 + v * 0.88, z];
        m.loft([[at(0, 0, -15), at(0, 17, -15), at(0, 17, 15), at(0, 0, 15)], [at(48, 0, -15), at(48, 17, -15), at(48, 17, 15), at(48, 0, 15)]], green, PAINT);
        for (const v of [4.6, 12.4]) for (const z of [-9.6, 0, 9.6]) {
          m.rod(at(46, v, z), at(49.4, v, z), 3.7, dark, SATIN, 12);
          m.rod(at(49, v, z), at(50, v, z), 2.9, '#0a0b0e', MATTE, 12);
          m.cone(...at(49, v, z), 2, 0.4, 3, 8, '#e8362b', PAINT);
        }
        for (const s of [-1, 1]) m.rod([-6, 14, s * 10], at(30, 0, s * 12), 1.8, '#8d95a1', PAINT, 8);
      });
    return { body, wheels: [-34, -18, 34].flatMap((x) => [-1, 1].map((s) => ({ x, z: s * 15, r: 8.4, w: 7, front: x > 0 }))) };
  })(),
});

/* helicóptero preto de assalto, luzes apagadas */
const stalkerMesh = new Mesh((m) => {
  const black = '#15181d',
    grey = '#23272f';
  m.loft([slice(-30, 4, 2, 11, 1.6), slice(-20, 11, -9, 13), slice(-6, 13.6, -13, 14), slice(14, 13.6, -13, 12), slice(25, 12, -12, 7), slice(34, 7, -10, -1, 1.6)], black, SATIN);
  m.loft([slice(-16, 7, 12, 19), slice(-4, 8.6, 12, 21), slice(10, 6, 11, 18)], grey, SATIN); // motores
  m.rod([-28, 6, 0], [-76, 11, 0], 4.6, black, SATIN, 10, 2);
  fin3d(m, [[-84, 28], [-76, 28], [-66, 9], [-76, 8]], 0, 1.8, black);
  plate3d(m, [[-78, -15], [-69, -13], [-69, 13], [-78, 15]], 9, 1.2, grey);
  m.loft([[[33, -3, -6.4], [24.6, 6.4, -10.6], [24.6, 6.4, 10.6], [33, -3, 6.4]], [[34, -2.6, -6.4], [25.6, 7.2, -10.6], [25.6, 7.2, 10.6], [34, -2.6, 6.4]]], '#0f2a22', GLASS);
  for (const s of [-1, 1]) {
    m.box(2, -7, s * 13.4, 17, 14, 1, '#05070a', MATTE); // porta aberta
    plate3d(m, [[-6, s * 13], [8, s * 13], [6, s * 27], [-4, s * 27]], -1, 1.6, grey);
    m.rod([-9, -4, s * 25], [11, -4, s * 25], 3.6, black, SATIN, 10);
    m.rod([10.6, -4, s * 25], [11.4, -4, s * 25], 2.8, '#4a505c', PAINT, 10);
    m.rod([12, -4, s * 15], [27, -5, s * 15.4], 0.9, '#3a404c', PAINT, 8); // metralhadora da porta
    m.rod([18, -12, s * 9], [18, -19, s * 13], 1.2, grey, SATIN, 6);
    m.rod([18, -19, s * 11.6], [18, -19, s * 14.6], 3.4, '#0a0b0e', MATTE, 12);
  }
  m.rod([-58, 6, 0], [-58, -8, 0], 1, grey, SATIN, 6);
  m.rod([34, -7, 0], [48, -8, 0], 0.9, '#4a505c', PAINT, 6); // sonda de reabastecimento
  m.rod([0, 19, 0], [0, 27, 0], 2, DARK);
});
/* caça de asa em delta, com as asinhas na frente */
const gripenMesh = new Mesh((m) => {
  const grey = '#7f8b99',
    dark = '#5e6977';
  m.loft([slice(-48, 6, -5, 6, 1.6), slice(-20, 8.6, -7, 7), slice(12, 8, -6, 7), slice(34, 5, -4, 5, 1.4), slice(52, 2, -2, 2, 0.6), slice(64, 0.4, -0.4, 0.4, 0.1)], grey, SATIN);
  m.loft([slice(10, 3, 6, 9, 1), slice(20, 3.8, 6, 12, 1.4), slice(34, 2, 4, 7, 0.8)], '#1a2a33', GLASS);
  for (const s of [-1, 1]) {
    plate3d(m, [[14, s * 7], [-34, s * 44], [-42, s * 44], [-42, s * 6]], -1, 1.6, grey);
    plate3d(m, [[30, s * 6], [16, s * 21], [11, s * 21], [15, s * 6]], 3, 1.2, dark);
    m.box(8, -1, s * 8.6, 17, 8, 4, dark, SATIN);
    m.rod([-44, -1, s * 44.6], [-16, -1, s * 44.6], 1.1, '#e9edf2', PAINT, 8);
    m.rod([-32, -4.4, s * 26], [-2, -4.4, s * 26], 1.7, '#e9edf2', PAINT, 8);
    m.rod([-14, 0.9, s * 30], [-14, 1.3, s * 30], 5, '#1f8a4c', PAINT, 16); // insígnia
    m.rod([-14, 1.2, s * 30], [-14, 1.5, s * 30], 3.4, '#ffd23f', PAINT, 16);
    m.rod([-14, 1.4, s * 30], [-14, 1.7, s * 30], 2, '#1f5fe0', PAINT, 16);
  }
  fin3d(m, [[-20, 6], [-38, 27], [-47, 27], [-46, 6]], 0, 1.6, dark);
  m.rod([-54, 0.5, 0], [-46, 0.5, 0], 5, '#2a2e36', PAINT, 14);
  m.rod([-55, 0.5, 0], [-53, 0.5, 0], 3.8, '#ff9a3a', LIT, 14);
});
/* avião de hélice, de ataque leve */
const tucanoMesh = new Mesh((m) => {
  const green = '#5b6a45',
    dark = '#46532f';
  m.loft([slice(-46, 1.8, 0, 4, 0.6), slice(-20, 5, -4, 6, 1.4), slice(6, 6.4, -6, 7), slice(28, 5.6, -5, 5.6, 1.6), slice(42, 3.4, -3, 3.4, 1)], green, SATIN);
  m.loft([slice(-16, 3, 5, 8, 1), slice(-4, 4, 5, 12.4, 1.6), slice(8, 4, 5, 12, 1.6), slice(18, 2.6, 5, 7, 1)], '#1a2a33', GLASS);
  for (const s of [-1, 1]) {
    plate3d(m, [[12, s * 5], [6, s * 48], [-5, s * 48], [-10, s * 5]], -4, 1.8, dark);
    plate3d(m, [[-36, s * 1.4], [-39, s * 18], [-46, s * 18], [-46, s * 1.4]], 2, 1.2, dark);
    m.rod([4, -5, s * 20], [17, -5, s * 20], 1.3, DARK, SATIN, 8);
    m.rod([-6, -6.4, s * 30], [12, -6.4, s * 30], 2.2, '#8d95a1', SATIN, 8);
    m.rod([-1, -2.2, s * 38], [-1, -1.6, s * 38], 4.4, '#ffd23f', PAINT, 14);
    m.rod([-1, -2, s * 38], [-1, -1.4, s * 38], 2.4, '#1f5fe0', PAINT, 14);
  }
  fin3d(m, [[-34, 4], [-42, 21], [-49, 21], [-47, 3]], 0, 1.4, dark);
  m.cone(45, 0.2, 0, 0.1, 0.1, 0.1, 4, dark);
  m.rod([41, 0, 0], [49, 0, 0], 3, '#c9ced8', PAINT, 10, 0.5);
  m.box(-44, 6, 0, 5, 3, 1.8, '#ffd23f', PAINT);
});
const bladeMesh = new Mesh((m) => {
  m.box(0, -17, 0, 1, 34, 3, '#14171d', MATTE);
  m.box(0, -1.5, 0, 1, 3, 34, '#14171d', MATTE);
});
const missileMesh = new Mesh((m) => {
  m.rod([-14, 0, 0], [10, 0, 0], 2.6, '#e9edf2', PAINT, 10);
  m.rod([10, 0, 0], [18, 0, 0], 2.6, '#e8362b', PAINT, 10, 0.3);
  m.rod([-2, 0, 0], [0, 0, 0], 2.75, '#ffb224', PAINT, 10);
  for (const s of [-1, 1]) {
    plate3d(m, [[-6, s * 2], [-13, s * 8], [-15, s * 8], [-14, s * 2]], -0.4, 0.8, '#5e6977');
    fin3d(m, [[-6, s * 2], [-13, s * 8], [-15, s * 8], [-14, s * 2]], 0, 0.8, '#5e6977');
  }
  m.rod([-15.4, 0, 0], [-14, 0, 0], 2, '#ffd873', LIT, 8);
});
