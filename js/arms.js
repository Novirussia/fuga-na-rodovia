/* ---------- armas ----------
   Desenho próprio, com a empunhadura na origem e o cano para +x */
const STEEL = '#23272f',
  BLACK = '#0d0f14',
  POLY = '#2f343f';
const bolts = (m, list, z = 0.7) => {
  for (const [x, y] of list) for (const s of [-1, 1]) m.rod([x, y, s * z], [x, y, s * (z + 0.08)], 0.12, '#8d95a1', PAINT, 6);
};
const magazine = (m, x, y, len, bend, col, w = 0.62) => {
  let px = x,
    py = y;
  for (let i = 0; i < 5; i++) {
    const a = -Math.PI / 2 + (i / 5) * bend,
      nx = px + Math.cos(a) * (len / 5),
      ny = py + Math.sin(a) * (len / 5);
    m.rod([px, py, 0], [nx, ny, 0], w, col, SATIN, 8);
    m.rod([nx - 0.02, ny - 0.03, 0], [nx + 0.02, ny + 0.03, 0], w * 1.08, BLACK, SATIN, 8);
    px = nx;
    py = ny;
  }
  m.rod([px, py, 0], [px + 0.05, py - 0.25, 0], w * 1.15, BLACK, SATIN, 6);
};
const trigger = (m, x = 1.05) => {
  cord(m, [[x - 0.55, 0.1, 0], [x - 0.35, -0.75, 0], [x + 0.45, -0.75, 0], [x + 0.75, 0.1, 0]], 0.11, BLACK, SATIN, 5);
  cord(m, [[x, 0.1, 0], [x + 0.14, -0.5, 0]], 0.09, '#8d95a1', SATIN, 5);
};
const handle = (m, col, lean = 0.32, len = 2.5) => {
  m.loft([[0, 0.25], [0.35, -0.6], [0.75, -len * 0.75], [1, -len]].map(([t, y]) => {
    const x = -y * -lean - 0.1,
      r = 0.62 - t * 0.04;
    return [[x - r, y, -0.4], [x + r, y, -0.4], [x + r, y, 0.4], [x - r, y, 0.4]];
  }), col, SATIN);
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) m.box(-lean * (0.6 + i * 0.42) - 0.1, -0.75 - i * 0.42, s * 0.42, 0.9, 0.14, 0.08, BLACK);
};
const ARMS = {
  pistola: new Mesh((m) => {
    handle(m, '#5b3a22', 0.22, 2.1);
    m.box(-0.5, -2.35, 0, 1.15, 0.3, 0.86, BLACK, SATIN);
    m.box(1.35, 0.15, 0, 3.7, 0.55, 0.78, STEEL, SATIN);
    m.box(1.45, 0.65, 0, 4.4, 0.95, 0.86, '#3d434f', PAINT, 0.99, 0.72);
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) m.box(-0.45 + i * 0.24, 0.72, s * 0.42, 0.09, 0.75, 0.08, BLACK);
    m.box(1.5, 1.05, 0.4, 1, 0.42, 0.12, '#b9c0ca', PAINT);
    m.rod([3.6, 1.05, 0], [4, 1.05, 0], 0.27, '#8d95a1', PAINT, 10);
    m.rod([3.95, 1.05, 0], [4.03, 1.05, 0], 0.15, '#000000', MATTE, 8);
    m.box(3.3, 1.6, 0, 0.25, 0.26, 0.14, '#ff4a2e', LIT);
    for (const s of [-1, 1]) m.box(-0.55, 1.6, s * 0.2, 0.25, 0.24, 0.13, BLACK);
    m.box(2.7, -0.25, 0, 1.3, 0.42, 0.6, BLACK, SATIN);
    trigger(m);
  }),
  sub: new Mesh((m) => {
    handle(m, POLY, 0.25, 2.3);
    trigger(m, 1.2);
    m.box(1.9, 0.15, 0, 6, 1.15, 1.2, STEEL, SATIN, 1, 0.85);
    m.box(1.5, 1.28, 0, 5, 0.42, 0.7, '#3d434f', PAINT, 1, 0.8);
    m.rod([4.6, 0.85, 0], [8.4, 0.85, 0], 0.72, POLY, SATIN, 10, 0.66);
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) m.box(5.2 + i * 0.75, 0.72, s * 0.63, 0.4, 0.3, 0.16, BLACK);
    m.rod([8.3, 0.85, 0], [9.7, 0.85, 0], 0.32, '#15181f', PAINT, 10);
    m.rod([9.6, 0.85, 0], [10.2, 0.85, 0], 0.46, '#8d95a1', PAINT, 10);
    magazine(m, 2.9, 0.1, 4.3, 0.42, '#4a5160', 0.55);
    /* coronha dobrável de aço */
    for (const y of [0.95, 0.35]) m.rod([-1.1, y, 0], [-4.9, y - 0.25, 0], 0.17, '#8d95a1', PAINT, 6);
    m.box(-5.1, -0.85, 0, 0.55, 2.2, 1, BLACK, SATIN);
    /* mira de ponto vermelho */
    m.box(1.8, 1.7, 0, 1.7, 0.3, 0.7, BLACK, SATIN);
    cord(m, [[2.3, 1.9, -0.5], [2.3, 2.75, -0.5], [2.3, 2.95, 0], [2.3, 2.75, 0.5], [2.3, 1.9, 0.5]], 0.13, BLACK, SATIN, 5);
    m.box(2.3, 2, 0, 0.08, 0.8, 0.86, '#4fc3ff', GLASS);
    m.ball(2.2, 2.4, 0, 0.13, '#ff2a1a', LIT, 6);
    m.rod([6.4, 0.2, 0], [6.2, -1.7, 0], 0.42, POLY, SATIN, 8, 0.36);
    bolts(m, [[0, 0.8], [3.4, 0.8]], 0.6);
  }),
  fuzil: new Mesh((m) => {
    const tan = '#b08a5a';
    handle(m, tan, 0.3, 2.5);
    trigger(m, 1.25);
    m.box(1.7, 0.1, 0, 5.4, 1.35, 1.15, STEEL, SATIN, 1, 0.9);
    m.box(1.4, 1.42, 0, 5.6, 0.5, 0.95, '#3d434f', PAINT, 1, 0.75);
    /* guarda-mão com trilhos */
    m.box(6.9, 0.3, 0, 5, 1.5, 1.3, tan, SATIN, 0.98, 0.84);
    for (let i = 0; i < 6; i++) {
      m.box(4.9 + i * 0.78, 1.8, 0, 0.42, 0.24, 0.62, BLACK, SATIN);
      for (const s of [-1, 1]) m.box(5 + i * 0.75, 0.85, s * 0.63, 0.42, 0.42, 0.14, BLACK);
    }
    m.rod([9.3, 1.05, 0], [13.2, 1.05, 0], 0.32, '#15181f', PAINT, 10);
    m.rod([12.9, 1.05, 0], [14.3, 1.05, 0], 0.5, '#8d95a1', PAINT, 10);
    for (const x of [13.2, 13.7]) m.rod([x, 1.05, -0.55], [x, 1.05, 0.55], 0.14, BLACK, MATTE, 6);
    cord(m, [[10.6, 1.1, 0], [10.8, 1.9, 0], [10.8, 2.5, 0]], 0.15, BLACK, SATIN, 5);
    magazine(m, 2.9, 0.1, 4.8, 0.85, '#6b5638', 0.62);
    /* coronha vazada */
    m.rod([-1, 0.95, 0], [-3.4, 0.85, 0], 0.42, BLACK, SATIN, 8);
    m.loft([[[-3, 1.4, -0.45], [-3, 0.1, -0.45], [-3, 0.1, 0.45], [-3, 1.4, 0.45]], [[-6.6, 1.35, -0.5], [-6.6, -1.7, -0.5], [-6.6, -1.7, 0.5], [-6.6, 1.35, 0.5]]], tan, SATIN);
    m.box(-6.8, -1.7, 0, 0.4, 3.05, 1.05, BLACK, SATIN);
    /* luneta */
    m.rod([-0.6, 2.9, 0], [3.8, 2.9, 0], 0.42, BLACK, PAINT, 10);
    m.rod([3.4, 2.9, 0], [5, 2.9, 0], 0.46, BLACK, PAINT, 12, 0.76);
    m.rod([-1.2, 2.9, 0], [-0.4, 2.9, 0], 0.62, BLACK, PAINT, 12, 0.5);
    m.rod([4.95, 2.9, 0], [5.06, 2.9, 0], 0.6, '#5fd0ff', GLASS, 12);
    for (const x of [0.4, 2.8]) m.box(x, 1.85, 0, 0.6, 0.9, 0.7, STEEL, SATIN);
    m.rod([1.6, 3.2, 0], [1.6, 3.75, 0], 0.3, STEEL, SATIN, 8);
    m.rod([7.6, 0.2, 0], [7.2, -1.7, 0], 0.44, BLACK, SATIN, 8, 0.38);
    bolts(m, [[0.2, 0.7], [3.9, 0.7], [-4.6, 0.6]], 0.55);
  }),
};
/* fuzil e submetralhadora: uma mão no punho junto ao peito, a outra à frente */
Object.assign(POSES, {
  long: pose(12.1, 0.1, 0.45, 0.1, -0.35, -0.62, 1.05, 1.5, 0.35, 1.7, 0, 0.05, -0.18, -0.45, 0.12),
});
const HOLD = [
  null,
  { mesh: ARMS.pistola, at: 0.2, arms: { ul: 1.42, fl: 1.55, ur: 1.4, fr: 1.55 }, reach: 13 },
  { mesh: ARMS.sub, at: 1.1, arms: { ul: 1.05, fl: 1.52, ur: 0.4, fr: 1.68, ou: -0.18, of: -0.42 }, reach: 17 },
  { mesh: ARMS.fuzil, at: 1.1, arms: { ul: 1.1, fl: 1.5, ur: 0.35, fr: 1.7, ou: -0.18, of: -0.45 }, reach: 21 },
];
/* parado ou correndo, arma longa vai cruzada no peito; pistola, ao lado do corpo */
const CARRY = { ul: 0.55, fl: 1.75, ur: 0.05, fr: 1.2, ou: 0.02, of: -0.4 };
function heroGear(aiming, kick = 0) {
  const n = bodyLevel('arma'),
    h = HOLD[n],
    back = h && hasSword() ? { back: swordOnBack } : {};
  if (!h) return hasSword() ? { held: swordMesh, heldAngle: 0.95 } : {};
  if (aiming) return { ...back, held: h.mesh, heldAt: h.at, heldAngle: kick * 0.22, heldBack: kick * 1.1 };
  return { ...back, held: h.mesh, ...(n > 1 ? { heldTwist: -0.95, heldAngle: 0.42 } : { heldAngle: -1.05 }) };
}
