/* ---------- personagens ----------
   Corpo articulado e esculpido: cada parte é uma pele contínua, com luz suave, que nasce na junta e desce.
   A frente é +x; o lado direito é +z e o esquerdo é o mesmo molde espelhado */
const BONE = { thigh: 6.2, shin: 6.6, torso: 9.6, upper: 4.9, fore: 4.5, hip: 12.8, shoulder: 3.6 };
const bell = (v, at, width) => Math.exp(-(((v - at) / width) ** 2));
const ramp = (a, b, v) => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
const tone = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
/* pontos intermediários para a silhueta sair curva */
function curve(rows, k) {
  const out = [];
  for (let i = 0; i + 1 < rows.length; i++) {
    const at = (j) => rows[clamp(i + j, 0, rows.length - 1)];
    for (let q = 0; q < k; q++) {
      const t = q / k;
      out.push(
        rows[i].map((_, c) => {
          const [a, b, d, e] = [at(-1)[c], at(0)[c], at(1)[c], at(2)[c]];
          return b + 0.5 * t * (d - a + t * (2 * a - 5 * b + 4 * d - e + t * (3 * (b - d) + e - a)));
        }),
      );
    }
  }
  return [...out, rows[rows.length - 1]];
}
/* corpo torneado: cada linha é [altura, frente, meia-espessura, meia-largura]; "sq" deixa o corte mais quadrado,
   "fold" amassa o tecido e "along" deita a peça ao longo de x */
function turn(m, rows, col, { mat = MATTE, n = 14, sq = 1, fold = 0, k = 2, side = 0, along = false, close = true } = {}) {
  const pow = (v) => Math.sign(v) * Math.abs(v) ** sq,
    rings = curve(rows, k).map(([y, x, rx, rz], i) =>
      Array.from({ length: n }, (_, j) => {
        const a = (j / n) * TAU,
          f = 1 + fold * (Math.sin(y * 3.1 + a * 2) * 0.6 + Math.sin(y * 5.3 - a * 3 + i) * 0.4),
          px = x + pow(Math.cos(a)) * Math.max(rx, 0.01) * f,
          pz = side + pow(Math.sin(a)) * Math.max(rz, 0.01) * f;
        return along ? [y, px, pz] : [px, y, pz];
      }),
    );
  m.skin(rings, col, mat, close);
}
/* cordão que passa pelos pontos: sobrancelha, alça, dedo, zíper */
function cord(m, pts, r, col, mat = MATTE, n = 6, r2 = r) {
  const path = curve(pts, 2);
  m.skin(
    path.map((p, i) => {
      const d = unit(sub3(path[Math.min(i + 1, path.length - 1)], path[Math.max(i - 1, 0)])),
        u = unit(cross(d, Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])),
        v = cross(d, u),
        q = lerp(r, r2, i / (path.length - 1)) * (i && i < path.length - 1 ? 1 : 0.7);
      return Array.from({ length: n }, (_, j) => {
        const c = Math.cos((j / n) * TAU) * q,
          s = Math.sin((j / n) * TAU) * q;
        return [0, 1, 2].map((t) => p[t] + u[t] * c + v[t] * s);
      });
    }),
    col,
    mat,
    true,
  );
}

/* ---------- cabeça ---------- */
const FACE_ROWS = [-1, -0.97, -0.9, -0.8, -0.7, -0.61, -0.54, -0.47, -0.41, -0.34, -0.26, -0.18, -0.1, -0.02, 0.06, 0.14, 0.22, 0.31, 0.42, 0.55, 0.69, 0.82, 0.92, 0.98, 1];
const FACE_COLS = 38;
/* ponto do rosto: "a" gira a partir do nariz, "v" sobe do queixo (-1) ao topo (1) */
function faceAt(a, v, off = 0) {
  const w = Math.abs(wrap(a)),
    r = Math.sqrt(Math.max(0, 1 - v * v)) ** 0.86,
    front = Math.cos(a),
    low = ramp(0, -1, v),
    bump =
      bell(w, 0, 0.17) * bell(v, -0.15, 0.13) * 0.72 + // ponta do nariz
      bell(w, 0, 0.13) * bell(v, 0.1, 0.2) * 0.3 +
      bell(w, 0.2, 0.1) * bell(v, -0.2, 0.07) * 0.16 -
      bell(w, 0.42, 0.2) * bell(v, 0.1, 0.13) * 0.32 + // olhos fundos
      bell(w, 0.4, 0.34) * bell(v, 0.3, 0.1) * 0.16 +
      bell(w, 0.72, 0.28) * bell(v, -0.1, 0.18) * 0.16 +
      bell(w, 0, 0.3) * (bell(v, -0.45, 0.06) + bell(v, -0.57, 0.06)) * 0.13 +
      bell(w, 0, 0.42) * bell(v, -0.84, 0.16) * 0.34 -
      bell(w, 1.1, 0.4) * bell(v, -0.55, 0.3) * 0.12;
  const rx = (front > 0 ? 2.5 - low * 0.25 : 2.75 - low * 1.05) + off + bump,
    rz = 2.2 - low * 0.62 + off + bump * 0.5;
  return [0.25 + front * r * rx, 3.75 + v * (3.05 + off * 0.8), Math.sin(a) * r * rz];
}
const faceGrid = (off) =>
  FACE_ROWS.map((v) =>
    Array.from({ length: FACE_COLS }, (_, j) => {
      const t = (j / FACE_COLS) * TAU,
        a = t - 0.6 * Math.sin(t); // mais pontos no rosto do que na nuca
      return faceAt(a, v, typeof off === 'function' ? off(Math.abs(wrap(a)), v) : off);
    }),
  );
/* casca sobre a cabeça: cabelo, barba, gorro. "mask" diz onde ela aparece (0 a 1) */
const cover = (m, mask, thick, col, mat = MATTE) => {
  const seen = (i, j) => {
    const t = (j / FACE_COLS) * TAU;
    return mask(Math.abs(wrap(t - 0.6 * Math.sin(t))), FACE_ROWS[i]) * (thick + 0.16) > 0.1;
  };
  m.skin(
    faceGrid((w, v) => mask(w, v) * (thick + 0.16) - 0.16),
    col,
    mat,
    false,
    false,
    (i, j) => !seen(i, j),
  );
};
const hairline = (w, v) => ramp(-0.12, 0.1, v - (0.52 - 0.3 * ramp(0.75, 1.3, w) + 0.12 * bell(w, 1.62, 0.25) - 0.8 * ramp(1.85, 2.3, w)));
const beardMask = (w, v) =>
  ramp(1.5, 1.2, w) * ramp(0, -0.14, v + 0.24 - 0.22 * ramp(0.45, 1.1, w)) * (1 - 0.95 * bell(w, 0, 0.3) * bell(v, -0.51, 0.08));
function headMesh(skin, wear, { eyes = '#3a2415', brow = '#23150d', lips = 0.4, lashes = false } = {}) {
  const base = rgb(skin),
    dark = base.map((v, i) => v * [0.8, 0.66, 0.62][i]),
    lip = base.map((v, i) => v * [0.86, 0.6, 0.58][i]);
  return new Mesh((m) => {
    turn(m, [[-2.6, -0.5, 1.35, 1.45], [-0.6, -0.35, 1.25, 1.3], [1.2, -0.2, 1.3, 1.35], [2.4, -0.1, 1.1, 1.2]], skin, { n: 12 });
    m.skin(faceGrid(0), (i, j) => {
      const v = FACE_ROWS[i],
        t = (j / FACE_COLS) * TAU,
        w = Math.abs(wrap(t - 0.6 * Math.sin(t)));
      let c = tone(base, dark, bell(w, 0.42, 0.24) * bell(v, 0.12, 0.13) * 0.55 + bell(w, 0.17, 0.08) * bell(v, -0.27, 0.05) * 0.6 + ramp(-0.75, -1, v) * 0.5);
      c = tone(c, lip, bell(w, 0, 0.27) * ramp(0.13, 0.05, Math.abs(v + 0.51)) * lips * 2);
      return c;
    });
    for (const s of [-1, 1]) {
      const p = (a, v, off) => faceAt(s * a, v, off),
        [ex, ey, ez] = p(0.42, 0.1, -0.3);
      m.ball(ex, ey, ez, 0.63, '#f6f4ef', SATIN, 14);
      const look = (r, out, col, mat) => m.ball(ex + 0.93 * out, ey, ez + s * 0.16 * out, r, col, mat, 10);
      look(0.39, 0.33, eyes, SATIN);
      look(0.23, 0.5, '#07080a', GLASS);
      m.ball(ex + 0.93 * 0.68, ey + 0.17, ez + s * 0.16 * 0.68 - 0.1, 0.085, '#ffffff', LIT, 6); // brilho do olho
      if (lashes) cord(m, [p(0.18, 0.15, 0.16), p(0.44, 0.255, 0.3), p(0.74, 0.17, 0.2)], 0.13, '#0d0806', MATTE, 5, 0.05);
      cord(m, [p(0.19, 0.12, 0.06), p(0.3, 0.215, 0.2), p(0.46, 0.225, 0.2), p(0.66, 0.11, 0.06)], 0.12, tone(base, [0.08, 0.05, 0.04], 0.55), MATTE, 5); // pálpebra
      cord(m, [p(0.2, 0.02, 0.05), p(0.42, -0.02, 0.12), p(0.64, 0.05, 0.05)], 0.09, dark, MATTE, 5);
      cord(m, [p(0.15, 0.31, 0.06), p(0.36, 0.4, 0.1), p(0.66, 0.33, 0.04)], 0.19, brow, MATTE, 6, 0.1);
      const [ax, ay, az] = p(1.62, 0.02, 0.02);
      m.ball(ax, ay, az, 0.66, skin, MATTE, 10, 1.25, 0.8);
      m.ball(ax + 0.12, ay, az + s * 0.36, 0.4, dark, MATTE, 8, 1.3, 0.8);
    }
    if (wear) wear(m);
  });
}
const hair = (col, thick = 0.3) => (m) => cover(m, hairline, thick, col);
const beard = (col, thick = 0.2) => (m) => {
  cover(m, beardMask, thick, col);
  for (const s of [-1, 1]) cord(m, [faceAt(0, -0.35, 0.14), faceAt(s * 0.2, -0.37, 0.16), faceAt(s * 0.42, -0.5, 0.08)], 0.2, col, MATTE, 6, 0.1);
};
const moustache = (col) => (m) => {
  for (const s of [-1, 1]) cord(m, [faceAt(0, -0.34, 0.14), faceAt(s * 0.18, -0.36, 0.18), faceAt(s * 0.36, -0.46, 0.08)], 0.25, col, MATTE, 6, 0.1);
};
const beanie = (col, band) => (m) => {
  cover(m, (w, v) => ramp(-0.06, 0.08, v - 0.46 + 0.3 * ramp(0.5, 2, w)), 0.42, col);
  const rim = (v) => Array.from({ length: 21 }, (_, i) => faceAt((i / 20) * TAU, v + 0.07 - 0.28 * ramp(0.5, 2, Math.abs(wrap((i / 20) * TAU))), 0.42));
  cord(m, rim(0.46), 0.42, band, MATTE, 6);
  cord(m, rim(0.58), 0.4, band, MATTE, 6);
};
const shades = (m) => {
  for (const s of [-1, 1]) {
    const p = (a, v) => faceAt(s * a, v, 0.42);
    m.skin([[p(0.12, 0.2), p(0.12, 0.16), p(0.12, 0.12)], [p(0.2, 0.25), p(0.18, 0.08), p(0.24, -0.04)], [p(0.45, 0.26), p(0.45, 0.08), p(0.45, -0.1)], [p(0.7, 0.23), p(0.74, 0.1), p(0.68, -0.03)], [p(0.78, 0.18), p(0.8, 0.14), p(0.78, 0.1)]], '#0b0d12', PAINT, false, [0, 4, 0]);
    cord(m, [p(0.1, 0.2), p(0.45, 0.28), p(0.8, 0.2), p(1.2, 0.16), p(1.6, 0.14)], 0.12, '#14171d', PAINT, 5);
  }
};
/* quepe: copa inclinada, faixa, aba curva e distintivo */
const policeCap = (m) => m.at(-0.15, 0.95, 0, 0.97, 0, capShape);
const capShape = (m) => {
  const ring = (y, tilt, rx, rz, cx = 0) =>
    Array.from({ length: 22 }, (_, j) => {
      const a = (j / 22) * TAU;
      return [0.2 + cx + Math.cos(a) * rx, y + Math.cos(a) * tilt, Math.sin(a) * rz];
    });
  m.skin([ring(4.75, 0.1, 2.74, 2.44), ring(5.9, 0.25, 2.74, 2.46)], '#0c1430', SATIN);
  m.skin([ring(5.8, 0.25, 2.7, 2.42), ring(6.5, 0.45, 3.1, 2.85), ring(7.05, 0.6, 3.65, 3.4, 0.1), ring(7.35, 0.66, 3.6, 3.35, 0.1), ring(7.6, 0.62, 2.9, 2.7, 0.1), ring(7.7, 0.4, 1.5, 1.4), ring(7.7, 0.1, 0.1, 0.1)], '#1b2c5c');
  cord(m, Array.from({ length: 23 }, (_, j) => ring(7.2, 0.63, 3.68, 3.43, 0.1)[j % 22]), 0.13, '#0c1430', SATIN, 5);
  const brim = (r, y) => Array.from({ length: 11 }, (_, j) => {
    const a = lerp(-1.15, 1.15, j / 10);
    return [0.2 + Math.cos(a) * (2.6 + r * Math.cos(a * 1.25)), y - Math.abs(Math.sin(a)) * 0.25 - r * 0.3, Math.sin(a) * (2.4 + r * 0.25)];
  });
  m.skin([brim(0, 5.05), brim(0.9, 5.08), brim(1.75, 4.95), brim(1.8, 4.85), brim(0.9, 4.95), brim(0, 4.92)], '#080a10', PAINT, false, [0, 2, 0]);
  cord(m, [[2.4, 5.2, -1.6], [2.95, 5.3, 0], [2.4, 5.2, 1.6]], 0.13, '#e0b23c', PAINT, 5);
  m.ball(3.3, 6.45, 0, 0.62, '#f0c04a', PAINT, 10, 1.15, 0.45);
  m.ball(3.5, 6.45, 0, 0.3, '#24407f', PAINT, 8, 1, 0.5);
};

/* ---------- mãos, braços e pernas ---------- */
function hand(m, y, col) {
  turn(m, [[y + 0.5, 0, 0.62, 0.5], [y - 0.1, 0.05, 0.72, 0.46], [y - 0.9, 0.05, 0.85, 0.44], [y - 1.35, 0.02, 0.76, 0.38], [y - 1.55, 0, 0.3, 0.2]], col, { n: 10 });
  for (let i = 0; i < 4; i++) {
    const x = 0.62 - i * 0.4,
      l = [0.85, 1, 0.92, 0.7][i];
    cord(m, [[x, y - 1.2, 0], [x, y - 1.2 - l * 0.6, -0.08], [x * 0.95, y - 1.25 - l * 0.95, -0.42], [x * 0.9, y - 1.15 - l * 0.9, -0.72]], 0.23, col, MATTE, 6, 0.18);
  }
  cord(m, [[0.55, y - 0.25, -0.1], [1.05, y - 0.75, -0.25], [1.05, y - 1.35, -0.45]], 0.27, col, MATTE, 6, 0.2);
}
/* dobras do tecido: meias-luas em volta do membro */
const foldTone = (hex, k) => tone(rgb(hex), rgb(k < 0 ? '#000000' : '#ffffff'), Math.abs(k));
const creases = (m, col, list) => {
  for (const [y, rx, rz, from, slant] of list)
    cord(m, Array.from({ length: 9 }, (_, i) => {
      const a = from + (i / 8) * 2.7;
      return [Math.cos(a) * rx, y + Math.sin((i / 8) * Math.PI) * slant, Math.sin(a) * rz];
    }), 0.17, foldTone(col, -0.13), MATTE, 5, 0.04);
};
const upperArm = (col, patch) =>
  new Mesh((m) => {
    turn(m, [[1.1, -0.1, 0.25, 0.2], [0.8, 0, 0.95, 0.8], [0, 0, 1.42, 1.2], [-1.1, 0.02, 1.46, 1.26], [-2.3, 0.08, 1.26, 1.1], [-3.5, 0.06, 1.12, 1], [-4.6, 0, 0.98, 0.9], [-5.3, 0, 0.98, 0.9], [-5.8, 0, 0.5, 0.5]], col, { fold: 0.03 });
    creases(m, col, [[-4.2, 1.04, 0.96, -1.2, 0.5], [-4.9, 1, 0.92, -0.9, -0.4], [-0.6, 1.44, 1.24, 0.4, -0.7]]);
    if (patch) {
      m.box(0, -1.7, 1.24, 1.5, 1.5, 0.25, patch, SATIN, 0.75);
      m.box(0, -1.3, 1.36, 0.7, 0.7, 0.2, '#24407f', SATIN);
    }
  });
const foreArm = (sleeve, skin, { bare = false, watch } = {}) =>
  new Mesh((m) => {
    if (bare) {
      turn(m, [[0.8, 0, 0.7, 0.7], [0, 0, 1.0, 0.98], [-1.2, 0, 1.05, 1], [-3.2, 0, 0.72, 0.68], [-4.6, 0, 0.6, 0.5]], skin);
      turn(m, [[0.9, 0, 0.8, 0.8], [0.3, 0, 1.2, 1.15], [-0.5, 0, 1.26, 1.22], [-0.9, 0, 1.15, 1.1], [-0.8, 0, 0.9, 0.9]], sleeve, { fold: 0.05 });
    } else {
      turn(m, [[0.9, 0, 0.55, 0.55], [0.4, 0, 1, 0.94], [-0.9, 0.06, 1.18, 1.06], [-2.2, 0.02, 0.98, 0.9], [-3.1, 0, 0.84, 0.78], [-3.7, 0, 0.92, 0.86]], sleeve, { fold: 0.045 });
      creases(m, sleeve, [[-0.2, 1.08, 1, -1.4, 0.4], [-2.6, 0.92, 0.86, 0.6, 0.35], [-3.1, 0.86, 0.8, -1.6, -0.3]]);
      turn(m, [[-3.5, 0, 0.92, 0.86], [-3.65, 0, 1.0, 0.94], [-4.25, 0, 0.94, 0.88], [-4.35, 0, 0.6, 0.55]], sleeve, { n: 12 });
    }
    if (watch) turn(m, [[-4.0, 0, 0.7, 0.62], [-4.1, 0, 0.82, 0.74], [-4.5, 0, 0.82, 0.74], [-4.6, 0, 0.7, 0.62]], watch, { mat: SATIN, n: 10 });
    hand(m, -4.6, skin);
  });
const thighMesh = (col, extra) =>
  new Mesh((m) => {
    turn(m, [[1.5, 0, 0.6, 0.6], [0.9, 0, 1.6, 1.4], [-0.6, -0.08, 2.02, 1.68], [-2.4, 0, 1.8, 1.54], [-4.4, 0.05, 1.4, 1.3], [-5.6, 0.14, 1.28, 1.2], [-6.3, 0.16, 1.32, 1.22], [-7.1, 0.05, 0.9, 0.85]], col, { fold: 0.028 });
    creases(m, col, [[-0.9, 1.98, 1.66, -0.9, 0.7], [-5.2, 1.36, 1.26, 1.9, 0.5], [-5.9, 1.36, 1.24, 1.7, -0.4]]);
    if (extra) extra(m);
  });
/* pé: cabedal, bico, sola e cadarço */
function foot3d(m, col, sole, toe, lace) {
  turn(m, [[-1.75, -5.7, 0.35, 0.5], [-1.5, -5.35, 0.95, 0.95], [-0.5, -5.1, 1.2, 1.08], [0.8, -5.35, 1.0, 1.1], [2.1, -5.72, 0.66, 1.15], [3.1, -5.88, 0.45, 0.92], [3.55, -5.95, 0.2, 0.4]], col, { mat: SATIN, along: true, sq: 0.86 });
  turn(m, [[-6.6, 0.85, 2.6, 1.05], [-6.5, 0.85, 2.72, 1.16], [-6.1, 0.85, 2.74, 1.18], [-6, 0.85, 2.6, 1.05]], sole, { mat: SATIN, n: 18, k: 1, sq: 0.85 });
  if (toe) turn(m, [[2.3, -5.82, 0.62, 1.16], [3.15, -5.92, 0.5, 0.96], [3.68, -5.98, 0.22, 0.42]], toe, { mat: SATIN, along: true, n: 12 });
  if (lace) for (let i = 0; i < 3; i++) cord(m, [[0.85 + i * 0.5, -4.52 - i * 0.24, -0.62], [0.95 + i * 0.5, -4.3 - i * 0.24, 0], [0.85 + i * 0.5, -4.52 - i * 0.24, 0.62]], 0.13, lace, MATTE, 5);
}
const shinMesh = (col, { shoes, sole, toe, lace, boot, short }) =>
  new Mesh((m) => {
    turn(m, [[1, 0.1, 0.8, 0.8], [0.3, 0.14, 1.26, 1.18], [-1.4, -0.22, 1.4, 1.22], [-3, -0.1, 1.1, 1.02], [-4, 0, 1.06, 1], [-4.75, 0, boot ? 1.1 : 1.32, boot ? 1.05 : 1.2], [-4.95, 0, 0.8, 0.8]], col, { fold: 0.04 });
    if (!short) creases(m, col, [[-0.1, 1.3, 1.22, 1.8, 0.4], [-3.7, 1.14, 1.08, -1.3, 0.4], [-4.25, 1.2, 1.12, 0.2, -0.3]]);
    if (boot) {
      turn(m, [[-2.7, -0.05, 1, 1], [-2.75, -0.05, 1.3, 1.24], [-3.2, -0.05, 1.3, 1.24], [-4.4, -0.05, 1.2, 1.12], [-5.6, 0, 1.2, 1.1]], shoes, { mat: SATIN });
      for (let i = 0; i < 4; i++) m.box(1.16, -3.4 - i * 0.42, 0, 0.3, 0.14, 1, '#3a3f4b', SATIN);
    }
    foot3d(m, shoes, sole, toe, lace);
  });

/* ---------- tronco ---------- */
const CHEST = [[0.5, 0, 1.86, 2.5], [1.8, 0, 1.84, 2.4], [3.6, 0.06, 2.06, 2.68], [5.4, 0.14, 2.38, 3.2], [7, 0.1, 2.36, 3.6], [8.2, -0.1, 1.95, 3.45], [9, -0.2, 1.62, 2.6], [9.6, -0.25, 1.4, 1.7], [9.9, -0.25, 1.1, 1.2]];
const grow = (rows, x, z = x) => rows.map(([y, c, rx, rz]) => [y, c, rx + x, rz + z]);
const torsoMesh = (col, pants, belt, wear, rows = CHEST) =>
  new Mesh((m) => {
    turn(m, [[-2.6, 0, 0.5, 0.6], [-2.1, -0.05, 1.5, 1.9], [-0.8, -0.18, 2.12, 2.72], [0.4, -0.08, 2, 2.66], [1, 0, 1.8, 2.4]], pants, { n: 18, sq: 0.9 });
    turn(m, rows, col, { n: 24, sq: 0.86, fold: 0.014 });
    turn(m, [[0.35, 0, 1.9, 2.5], [0.45, 0, 2.14, 2.8], [1.25, 0, 2.12, 2.78], [1.35, 0, 1.9, 2.5]], belt, { mat: SATIN, n: 20, k: 1, sq: 0.86 });
    m.box(2.12, 0.42, 0, 0.35, 0.9, 1.1, '#cfa23a', PAINT);
    if (wear) wear(m);
  });

/* letras de placa, desenhadas ponto a ponto */
const GLYPHS = { P: ['111', '101', '111', '100', '100'], O: ['111', '101', '101', '101', '111'], L: ['100', '100', '100', '100', '111'], I: ['1', '1', '1', '1', '1'], C: ['111', '100', '100', '100', '111'], A: ['111', '101', '111', '101', '101'] };
function lettering(m, word, x, y, size, col, dir) {
  const width = [...word].reduce((s, c) => s + GLYPHS[c][0].length + 1, -1);
  let at = -width / 2;
  for (const c of word) {
    GLYPHS[c].forEach((row, r) => {
      for (let i = 0; i < row.length; i++) {
        let j = i;
        while (row[j] === '1') j++;
        if (j === i) continue;
        const z0 = (at + i) * size * -dir,
          z1 = (at + j) * size * -dir,
          y0 = y - r * size;
        m.face([[x, y0, z0], [x, y0, z1], [x, y0 - size * 1.02, z1], [x, y0 - size * 1.02, z0]], col, SATIN, [0, y, 0]);
        i = j;
      }
    });
    at += GLYPHS[c][0].length + 1;
  }
}
const vest = (col, tag, word) => (m) => {
  const V = grow([[1.7, 0, 1.92, 2.5], ...CHEST.slice(2, 5), [8, -0.05, 2, 2.7], [8.5, -0.1, 1.8, 2.3]], 0.42, 0.34);
  turn(m, [[1.6, 0, 1.9, 2.5], ...V, [8.6, -0.1, 1.7, 2.2]], col, { mat: SATIN, n: 20, sq: 0.8 });
  for (const s of [-1, 1]) cord(m, [[2.2, 7.9, s * 1.9], [1.2, 9.2, s * 2.05], [-0.4, 9.55, s * 2.05], [-1.7, 9, s * 2], [-2.3, 7.8, s * 1.9]], 0.5, col, SATIN, 6);
  /* placa das costas e do peito */
  m.box(-2.62, 5.3, 0, 0.7, 1.75, 5.1, '#0a0d14', SATIN);
  m.box(2.72, 6.2, 0, 0.6, 1.1, 3.6, '#0a0d14', SATIN);
  if (word) {
    lettering(m, word, -3, 6.62, 0.185, tag, -1);
    lettering(m, word, 3.04, 7.02, 0.125, tag, 1);
  } else m.box(-2.75, 5.7, 0, 0.6, 0.9, 4, tag, SATIN);
  for (const z of [-1.75, 0, 1.75]) {
    m.box(2.75, 2.5, z, 1.1, 1.9, 1.45, '#0f131c', SATIN, 0.92, 0.95);
    m.box(2.85, 3.95, z, 1.15, 0.55, 1.55, '#1b2130', SATIN);
  }
  /* rádio no ombro, com fio */
  m.box(2.1, 7.4, -2.5, 0.8, 1.5, 0.9, '#0a0c11', SATIN);
  m.rod([2.1, 8.8, -2.7], [2, 10.2, -2.8], 0.12, '#0a0c11', SATIN, 5);
  cord(m, [[2.3, 7.4, -2.6], [2.7, 5.8, -3], [2.2, 3.6, -3.1], [1.2, 1.6, -3]], 0.13, '#0a0c11', SATIN, 5);
  m.ball(2.75, 5.5, 1.9, 0.6, '#f0c04a', PAINT, 10, 1.15, 0.4);
  /* cinto: coldre, algemas e lanterna */
  m.box(0.3, -1.6, 2.95, 1.6, 2.6, 0.9, '#0a0c11', SATIN, 1.1);
  m.box(0.1, 0.7, 3, 0.9, 1.2, 0.7, '#23272f', PAINT);
  m.box(-1.9, 0.1, 1.4, 0.8, 1.2, 1.2, '#0a0c11', SATIN);
  m.rod([0, 1.1, -3], [0, -1.6, -3.05], 0.36, '#15181f', PAINT, 8);
  m.box(1.6, 0, -2.4, 0.9, 1.3, 1, '#0a0c11', SATIN);
};
const SKIN = ['#d9986e', '#a8683f', '#6b4029', '#c98558'];
const person = ({ skin, shirt, sleeve = shirt, patch, pants, shoes, sole = '#12141a', toe, lace, boot, belt = '#12141a', head, face, wear, glove, bare, watch, knee }) => ({
  torso: torsoMesh(shirt, pants, belt, wear),
  head: headMesh(skin, head, face),
  upper: upperArm(sleeve, patch),
  fore: foreArm(sleeve, glove || skin, { bare, watch }),
  thigh: thighMesh(pants, knee),
  shin: shinMesh(pants, { shoes, sole, toe, lace, boot }),
});
const wearAll = (...list) => (m) => list.forEach((f) => f(m));
const officerLook = (skin, head, face) =>
  person({ skin, shirt: '#223c78', patch: '#e8c15a', pants: '#131d3c', shoes: '#0b0d12', boot: true, belt: '#0b0d12', watch: '#15181f', head: wearAll(head, policeCap), face, wear: vest('#111827', '#f4f5f7', 'POLICIA') });
/* moletom com capuz, bolso, zíper e a mochila cheia de dinheiro */
const hoodie = (col, dark, pack) => (m) => {
  turn(m, [[0.1, 0, 2.05, 2.7], [0.2, 0, 2.36, 3], [1.45, 0, 2.36, 3], [1.6, 0, 2.05, 2.7]], dark, { n: 20, sq: 0.86 });
  cord(m, Array.from({ length: 17 }, (_, i) => {
    const a = (i / 16) * TAU;
    return [-0.35 + Math.cos(a) * 1.75, 9.35 + Math.cos(a) * -0.75, Math.sin(a) * 1.9];
  }), 0.62, col, MATTE, 8);
  turn(m, [[7, -2.2, 0.3, 0.8], [7.7, -2.35, 0.85, 1.75], [8.7, -2.1, 1.05, 2], [9.7, -1.6, 0.85, 1.7], [10.1, -1.4, 0.3, 0.8]], col, { n: 12 });
  turn(m, [[1.7, 1.95, 0.35, 1.7], [1.9, 2, 0.5, 1.9], [3.3, 2.1, 0.5, 1.6], [3.9, 2.1, 0.3, 1.2]], dark, { n: 14, sq: 0.7 });
  cord(m, [[1.75, 8.7, 0], [2.4, 7, 0], [2.52, 5.2, 0], [2.3, 3.6, 0]], 0.13, '#e9e4d8', SATIN, 5);
  for (const s of [-1, 1]) {
    cord(m, [[1.5, 8.7, s * 0.6], [2.45, 7.4, s * 0.75], [2.6, 5.9, s * 0.7]], 0.14, '#f4f5f7', MATTE, 5);
  }
  if (pack) moneyPack(m);
};
/* mochila cheia de dinheiro */
const moneyPack = (m) => {
  for (const s of [-1, 1]) cord(m, [[-2.2, 8.2, s * 2], [-0.4, 9.45, s * 2.25], [1.6, 8.6, s * 2.2], [2.55, 6.6, s * 2.25], [1.8, 4, s * 2.85], [-0.6, 2.8, s * 2.95], [-2.4, 2.6, s * 2.2]], 0.44, '#1b1e26', SATIN, 6);
  turn(m, [[1.4, -3.5, 0.9, 1.5], [1.7, -3.6, 1.5, 2.2], [4, -3.75, 1.75, 2.45], [6.4, -3.6, 1.55, 2.3], [7.6, -3.4, 1, 1.8], [7.9, -3.3, 0.4, 1]], '#23262f', { mat: SATIN, n: 16, sq: 0.7 });
  turn(m, [[2, -5, 0.4, 1.3], [2.3, -5.15, 0.6, 1.7], [4, -5.2, 0.6, 1.7], [4.5, -5, 0.35, 1.3]], '#2f3440', { mat: SATIN, n: 14, sq: 0.7 });
  cord(m, [[-4.6, 5.4, -2], [-5.2, 5.6, 0], [-4.6, 5.4, 2]], 0.13, '#ff7a1a', SATIN, 5);
  for (const [x, z, t] of [[-3.7, -0.8, 0.25], [-3.2, 0.5, -0.2], [-3.9, 1, 0.1]]) m.at(x, 7.3, z, 1, t, () => {
    m.box(0, 0, 0, 0.5, 1.6, 1.5, '#4f9a57');
    m.box(0, 0.55, 0, 0.56, 0.4, 1.56, '#e8e2c8');
  });
};
const CAST = {
  fugitive: person({
    skin: SKIN[3],
    shirt: '#e2631a',
    pants: '#29456f',
    shoes: '#e9e6df',
    sole: '#d8372a',
    toe: '#f4f3ef',
    lace: '#d8372a',
    watch: '#15181f',
    head: wearAll(hair('#2a190f'), beanie('#20232c', '#e2631a'), beard('#2f1d12')),
    wear: hoodie('#d25811', '#c04f0e', true),
  }),
  officers: [
    officerLook(SKIN[0], wearAll(hair('#3a2414'), moustache('#3a2414')), { eyes: '#3b5a6e', brow: '#3a2414' }),
    officerLook(SKIN[1], (m) => {
      hair('#1a100a', 0.36)(m);
      m.ball(-3, 3.2, 0, 1.25, '#1a100a', MATTE, 12); // coque
    }, { lips: 0.42 }),
    officerLook(SKIN[2], wearAll(hair('#0f0a08', 0.14), beard('#120b08', 0.08)), { brow: '#0d0806' }),
  ],
  /* equipe dos Night Stalkers: tudo preto e visor verde */
  stalker: person({
    skin: SKIN[1],
    shirt: '#14171c',
    pants: '#101318',
    shoes: '#08090c',
    boot: true,
    glove: '#08090c',
    head: (m) => {
      cover(m, (w, v) => ramp(0.02, -0.12, v + 0.02 - 0.7 * ramp(0.7, 1.3, w)), 0.2, '#0c0e12');
      cover(m, (w, v) => ramp(-0.05, 0.06, v - 0.36 + 0.75 * ramp(0.85, 1.5, w)), 0.8, '#1a1e25', SATIN);
      for (const s of [-1, 1]) {
        const [x, y, z] = faceAt(s * 0.32, 0.1, 0.7);
        m.rod([x - 0.4, y, z], [x + 1.4, y, z], 0.62, '#0a0b0e', SATIN, 10);
        m.rod([x + 1.35, y, z], [x + 1.5, y, z], 0.5, '#58ff8a', LIT, 10);
      }
    },
  }),
  tactical: person({
    skin: SKIN[1],
    shirt: '#262c39',
    pants: '#1e2430',
    shoes: '#0b0d12',
    boot: true,
    glove: '#12151c',
    head: (m) => {
      cover(m, (w, v) => ramp(0.02, -0.12, v + 0.02 - 0.7 * ramp(0.7, 1.3, w)), 0.2, '#141821'); // balaclava
      cover(m, (w, v) => ramp(-0.05, 0.06, v - 0.36 + 0.75 * ramp(0.85, 1.5, w)), 0.75, '#2a3140', SATIN);
      cord(m, Array.from({ length: 13 }, (_, i) => faceAt(lerp(-0.95, 0.95, i / 12), 0.42, 0.74)), 0.22, '#12151c', SATIN, 6);
      const lens = [0.26, 0.2, 0.08, -0.04, -0.1].map((v) => Array.from({ length: 11 }, (_, i) => faceAt(lerp(-0.82, 0.82, i / 10), v, 0.62)));
      m.skin(lens, '#27506e', GLASS, false, [0, 4, 0]);
      for (const v of [0.28, -0.12]) cord(m, Array.from({ length: 11 }, (_, i) => faceAt(lerp(-0.88, 0.88, i / 10), v, 0.6)), 0.2, '#0b0d12', SATIN, 6);
      for (const s of [-1, 1]) m.ball(...faceAt(s * 1.6, 0.05, 0.75), 0.85, '#1b202b', SATIN, 10, 1.2, 1);
    },
    wear: vest('#0f131c', '#ffd23f', 'POLICIA'),
    knee: (m) => m.ball(0.75, -6.1, 0, 1.05, '#0f131c', SATIN, 10, 1.25, 0.85),
  }),
  gunner: person({
    skin: SKIN[1],
    shirt: '#56613a',
    pants: '#434a2e',
    shoes: '#241810',
    boot: true,
    bare: true,
    watch: '#15181f',
    head: wearAll(hair('#17100b', 0.34), beard('#1b120c', 0.32), shades, (m) => {
      /* boina caída para o lado */
      cover(m, (w, v) => ramp(-0.05, 0.06, v - 0.44 + 0.2 * ramp(0.5, 2, w)), 0.3, '#8f1f17');
      m.skin([[5.9, 0, 2.6, 2.4], [6.5, 0.25, 3.05, 3.1], [6.95, 0.5, 2.9, 3], [7.25, 0.4, 1.8, 1.9], [7.3, 0.3, 0.05, 0.05]].map(([y, cz, rx, rz]) => Array.from({ length: 18 }, (_, j) => {
        const a = (j / 18) * TAU,
          z = cz + Math.sin(a) * rz;
        return [0.1 + Math.cos(a) * rx, y - z * 0.24, z];
      })), '#a8261c');
      m.ball(2.75, 6.1, -1, 0.42, '#f0c04a', PAINT, 8, 1, 0.5);
    }),
    wear: (m) => {
      /* lenço, colete de carregadores e fita de munição */
      cord(m, Array.from({ length: 15 }, (_, i) => [-0.3 + Math.cos((i / 14) * TAU) * 1.6, 9.4 - Math.cos((i / 14) * TAU) * 0.5, Math.sin((i / 14) * TAU) * 1.75]), 0.6, '#7f1812', MATTE, 7);
      turn(m, [[7.2, 2.3, 0.1, 0.1], [8.2, 2, 0.35, 0.9], [9.2, 1.4, 0.4, 1.4]], '#7f1812', { n: 10 });
      turn(m, grow([[1.7, 0, 1.92, 2.5], ...CHEST.slice(2, 4), [6, 0.08, 2.3, 3.2]], 0.3, 0.25), '#363c26', { mat: SATIN, n: 20, sq: 0.84 });
      for (const z of [-1.9, -0.65, 0.65, 1.9]) m.box(2.75, 2.3, z, 0.95, 2.5, 1.05, '#2a2f1e', SATIN, 0.9);
      for (let i = 0; i < 15; i++) {
        const t = i / 14,
          z = lerp(2.7, -2.7, t),
          y = lerp(8.4, 2.6, t);
        m.at(2.45 + Math.sin(t * Math.PI) * 0.5, y, z, 1, 0, () => m.rod([-0.1, -0.35, -0.3], [0.1, 0.45, 0.4], 0.2, i % 2 ? '#dcae3f' : '#b98a24', PAINT, 6));
      }
    },
  }),
};
const cuffMesh = new Mesh((m) => {
  for (const s of [-1, 1]) cord(m, Array.from({ length: 13 }, (_, i) => [Math.cos((i / 12) * TAU) * 0.85, 0.5, s * 0.95 + Math.sin((i / 12) * TAU) * 0.8]), 0.2, '#d5dbe4', PAINT, 6);
  m.rod([0, 0.5, -0.3], [0, 0.5, 0.3], 0.16, '#d5dbe4', PAINT, 6);
});

/* ---------- poses: ângulo de cada membro (0 = para baixo, positivo = para a frente) ----------
   ou/of abrem braço e antebraço para fora, lo abre as pernas, tw gira o tronco */
const P_ = ['hip', 'lean', 'tl', 'sl', 'tr', 'sr', 'ul', 'fl', 'ur', 'fr', 'tip', 'nod', 'ou', 'of', 'lo', 'tw'];
const pose = (...v) => Object.fromEntries(P_.map((k, i) => [k, v[i] || 0]));
const POSES = {
  idle: pose(12.75, 0.02, 0.15, 0.02, -0.1, -0.2, -0.04, 0.42, -0.1, 0.36, 0, 0, 0.2, -0.04, 0.09, 0.05),
  handsUp: pose(12.75, -0.05, 0.12, 0.05, -0.1, -0.2, 2.5, 3.05, 2.5, 3.05, 0, -0.05, 0.35, 0.1, 0.08),
  kneel: pose(7.7, 0.04, 0.08, -1.5, -0.04, -1.5, 2.35, 3.9, 2.35, 3.9, 0, 0.2, 0.62, -0.55, 0.12),
  kneelCuffed: pose(7.7, 0.2, 0.08, -1.5, -0.04, -1.5, -0.5, -0.75, -0.5, -0.75, 0, 0.5, 0.05, -0.6, 0.12),
  prone: pose(12.8, 0, 0.06, 0, -0.1, -0.35, 2.3, 2.9, 1.9, 2.7, 1.5, 0, 0.4, 0, 0.14),
  proneCuffed: pose(12.8, 0, 0.04, 0, -0.06, -0.3, -0.4, -0.65, -0.4, -0.65, 1.5, 0, 0.05, -0.6, 0.1),
  aim: pose(12.1, 0.12, 0.45, 0.1, -0.35, -0.62, 1.4, 1.55, 1.4, 1.55, 0, 0, -0.22, -0.5, 0.12),
  cuff: pose(11.6, 0.6, 0.5, -0.25, -0.1, -0.7, 0.7, 1.15, 0.7, 1.15, 0, 0.25, 0, -0.35, 0.08),
  cuffLow: pose(7.4, 0.75, 1.35, 0, -0.1, -1.55, 0.5, 0.95, 0.5, 0.95, 0, 0.3, 0, -0.35, 0.08),
  gunner: pose(12.75, 0.12, 0.15, 0, -0.2, -0.3, 0.95, 1.5, 0.95, 1.5, 0, 0, 0.1, -0.35, 0.14),
};
function runPose(ph, speed) {
  const amp = clamp(speed / 150, 0, 1.2);
  if (amp < 0.08) return POSES.idle;
  const s = Math.sin(ph),
    c = Math.cos(ph),
    tl = 0.16 + 0.85 * s * amp,
    tr = 0.16 - 0.85 * s * amp;
  return pose(
    ...[12.35 + Math.abs(c) * 0.9 * amp, 0.06 + 0.2 * amp],
    ...[tl, tl - (0.2 + 1.25 * Math.max(0, c)) * amp, tr, tr - (0.2 + 1.25 * Math.max(0, -c)) * amp],
    ...[-0.85 * s * amp, -0.85 * s * amp + 1.5 * amp, 0.85 * s * amp, 0.85 * s * amp + 1.5 * amp],
    ...[0, -0.08 * amp, 0.16, -0.22 * amp, 0.02, 0.2 * s * amp],
  );
}
/* leva a pose atual até a desejada, sem saltos */
function easePose(p, goal, k) {
  p.pose ||= { ...goal };
  for (const n of P_) p.pose[n] += (goal[n] - p.pose[n]) * k;
}
function putPerson(who, x, y, z, yaw, q, o = {}) {
  const B = who.bone || BONE, // cada elenco pode ter as próprias medidas
    s = (o.s || 1) * (who.size || 1),
    ca = Math.cos(yaw) * s,
    sa = Math.sin(yaw) * s,
    ct = Math.cos(q.tip),
    st = Math.sin(q.tip),
    /* f: para a frente, u: para cima, w: para o lado */
    seg = (mesh, f, u, w, ang, extra) => {
      const f2 = f * ct + u * st - 13 * st,
        u2 = u * ct - f * st + 2.6 * st;
      put(mesh, x + ca * f2 - sa * w, y + u2 * s, z + sa * f2 + ca * w, yaw + ((extra && extra.twist) || 0), { s, pitch: ang - q.tip, flash: o.flash, ...extra });
    },
    /* dois ossos em sequência; "side" espelha o molde para o lado esquerdo */
    chain = (a, b, f, u, w, a1, a2, len, side, out1, out2) => {
      seg(a, f, u, w, a1, { roll: -side * out1, sz: side });
      const r = Math.cos(out1) * len,
        f1 = f + Math.sin(a1) * r,
        u1 = u - Math.cos(a1) * r,
        w1 = w + side * Math.sin(out1) * len;
      seg(b, f1, u1, w1, a2, { roll: -side * out2, sz: side });
      return [f1, u1, w1];
    };
  chain(who.thigh, who.shin, 0, q.hip, -1.45, q.tl, q.sl, B.thigh, -1, q.lo, q.lo * 0.5);
  chain(who.thigh, who.shin, 0, q.hip, 1.45, q.tr, q.sr, B.thigh, 1, q.lo, q.lo * 0.5);
  const twist = -q.tw;
  seg(who.torso, 0, q.hip, 0, -q.lean, { twist });
  if (o.back) seg(o.back, 0, q.hip, 0, -q.lean, { twist });
  if (o.vest) seg(o.vest, 0, q.hip, 0, -q.lean, { twist });
  const up = (d) => [Math.sin(q.lean) * d, q.hip + Math.cos(q.lean) * d],
    [sf, su] = up(B.arm || 7.9),
    [hf, hu] = up(B.torso + 0.35),
    sw = Math.sin(twist) * B.shoulder,
    cw = Math.cos(twist) * B.shoulder;
  seg(who.head, hf, hu, 0, -q.lean * 0.5 - q.nod);
  for (const m of who.top || []) seg(m, hf, hu, 0, -q.lean * 0.5 - q.nod);
  chain(who.upper, who.fore, sf + sw, su, -cw, q.ul, q.fl, B.upper, -1, q.oul ?? q.ou, q.ofl ?? q.of);
  const [ef, eu, ew] = chain(who.upper, who.fore, sf - sw, su, cw, q.ur, q.fr, B.upper, 1, q.our ?? q.ou, q.ofr ?? q.of);
  if (o.held) {
    const l = (B.fore + 1.2) * Math.cos(q.of);
    seg(o.held, ef + Math.sin(q.fr) * l - (o.heldBack || 0), eu - Math.cos(q.fr) * l, o.heldAt ?? ew + Math.sin(q.of) * l, o.heldAngle ?? 0, { twist: o.heldTwist || 0, ...(o.heldScale && { s: o.heldScale * s }) });
  }
}
