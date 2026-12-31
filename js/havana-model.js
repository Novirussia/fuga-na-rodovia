/* ---------- Havana em 3D ----------
   Prédios levantados do contorno real de cada um, com fachadas coloridas, mais palmeiras, carros antigos, muretas e placas */
const TOWN_WALLS = ['#e9c46a', '#7cc6c0', '#e79a8b', '#9cc3e6', '#f1e3c4', '#b9d39a', '#d8a7c7', '#e8b07a'],
  TOWN_FLOOR = 26;
/* folha com as fachadas: 8 cores, 2 estilos, 4 andares cada */
function drawFacades() {
  const c = document.createElement('canvas');
  c.width = c.height = 1024;
  const x = c.getContext('2d'),
    box = (col, a, b, w, h) => ((x.fillStyle = col), x.fillRect(a, b, w, h));
  TOWN_WALLS.forEach((wall, i) => {
    for (let k = 0; k < 2; k++) {
      const X = i * 128,
        Y = k * 512,
        shutters = ['#2f6f74', '#3f5a34', '#8c3b26', '#24508f', '#6b4a2e', '#c9553d', '#2d7a5f', '#5a3f7a'][(i + k * 3) % 8];
      box(wall, X, Y, 128, 512);
      /* reboco gasto pelo sol e pela maresia */
      for (let n = 0; n < 46; n++) {
        x.globalAlpha = 0.05 + hash(n, i) * 0.08;
        box(n % 3 ? '#5b4a3a' : '#ffffff', X + hash(n, i + 9) * 118, Y + hash(i + k, n) * 490, 6 + hash(n, 3) * 26, 4 + hash(3, n) * 34);
      }
      x.globalAlpha = 1;
      for (let f = 0; f < 4; f++) {
        const y = Y + (3 - f) * 128;
        box('#f7f1e2', X, y, 128, 9); // cornija de cada andar
        box('#0000002e', X, y + 9, 128, 6);
        for (let w = 0; w < 3; w++) {
          const a = X + 8 + w * 42;
          if (!f) {
            /* térreo: colunas do portal, portas altas com arco e grade */
            box('#f7f1e2', X + w * 42 - 3, y + 9, 9, 119);
            box('#2a2420', a, y + 38, 28, 90);
            x.beginPath();
            x.arc(a + 14, y + 39, 14, Math.PI, TAU);
            x.fill();
            box(k && w === 1 ? '#f2d48a' : shutters, a + 3, y + 46, 10, 82);
            box(k && w === 1 ? '#f2d48a' : shutters, a + 15, y + 46, 10, 82);
          } else {
            /* andares: janela com persiana, umas com luz, e sacada de ferro */
            box('#f7f1e2', a - 2, y + 26, 32, 70);
            box((w + f + i) % 4 === 0 ? '#f6cf7a' : '#2b3640', a + 2, y + 30, 24, 62);
            box(shutters, a + 2, y + 30, 7, 62);
            box(shutters, a + 19, y + 30, 7, 62);
            for (let q = 0; q < 8; q++) box('#ffffff40', a + 2, y + 34 + q * 7, 7, 2), box('#ffffff40', a + 19, y + 34 + q * 7, 7, 2);
          }
        }
        if (f && k) {
          box('#e6ddca', X, y + 98, 128, 7);
          for (let q = 0; q < 21; q++) box('#3a3a3e', X + q * 6 + 2, y + 72, 2, 26);
          box('#3a3a3e', X, y + 70, 128, 3);
        }
      }
    }
  });
  return c;
}
/* corta um polígono qualquer em triângulos */
function triangles(poly) {
  const p = poly.slice(),
    out = [],
    area = p.reduce((s, a, i) => s + a[0] * p[(i + 1) % p.length][1] - p[(i + 1) % p.length][0] * a[1], 0);
  if (area < 0) p.reverse();
  const turn = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  for (let guard = 0; p.length > 3 && guard < 200; guard++) {
    let cut = -1;
    for (let i = 0; i < p.length; i++) {
      const a = p[(i + p.length - 1) % p.length],
        b = p[i],
        c = p[(i + 1) % p.length];
      if (turn(a, b, c) <= 0) continue;
      if (p.some((q) => q !== a && q !== b && q !== c && turn(a, b, q) >= 0 && turn(b, c, q) >= 0 && turn(c, a, q) >= 0)) continue;
      cut = i;
      out.push([a, b, c]);
      break;
    }
    if (cut < 0) break;
    p.splice(cut, 1);
  }
  if (p.length === 3) out.push(p);
  return out;
}
const lookLeft = (poly) => poly.reduce((s, a, i) => s + a[0] * poly[(i + 1) % poly.length][1] - poly[(i + 1) % poly.length][0] * a[1], 0) > 0;
const homeFloors = (home, seed) => (home.floors > 9 ? 4 : home.floors ? clamp(home.floors, 1, 4) : 1 + Math.floor(hash(seed, 1.4) * 2.6));
function raiseHome(m, home, seed) {
  const pts = lookLeft(home.pts) ? home.pts : home.pts.slice().reverse(),
    n = pts.length,
    h = (k) => hash(seed, k + 0.4),
    floors = homeFloors(home, seed),
    col = Math.floor(h(2) * 8),
    style = h(3) < 0.5 ? 0 : 1,
    top = floors * TOWN_FLOOR,
    rim = top + 5;
  for (let i = 0; i < n; i++) {
    const a = pts[i],
      b = pts[(i + 1) % n],
      len = Math.hypot(b[0] - a[0], b[1] - a[1]),
      nor = [(b[1] - a[1]) / len, 0, -(b[0] - a[0]) / len],
      cells_ = Math.max(1, Math.round(len / 78));
    for (let k = 0; k < cells_; k++) {
      const [s, t] = [k / cells_, (k + 1) / cells_],
        wide = Math.min(1, len / cells_ / 60), // parede curta mostra só parte da fachada
        P_ = (q, y) => m.move([lerp(a[0], b[0], q), y, lerp(a[1], b[1], q)]),
        U = (q) => (col + 0.012 + q * 0.976 * (wide < 0.5 ? 0.34 : wide < 0.8 ? 0.67 : 1)) / 8,
        V = (f) => (style + 1 - f / 4) / 2,
        v = [
          { p: P_(s, 0), n: nor, c: [U(0), V(0.02), 0] },
          { p: P_(t, 0), n: nor, c: [U(1), V(0.02), 0] },
          { p: P_(t, rim), n: nor, c: [U(1), V(floors - 0.01), 0] },
          { p: P_(s, rim), n: nor, c: [U(0), V(floors - 0.01), 0] },
        ];
      for (const t3 of [[0, 1, 2], [0, 2, 3]]) m.tris.push({ v: t3.map((e) => v[e]), mat: 2.01 });
    }
  }
  /* laje com beiral claro, caixa-d'água e puxadinho */
  const roof = ['#b9aa92', '#a8a196', '#c3a184', '#9d8f80', '#b8674a', '#c8bda6'][Math.floor(h(4) * 6)],
    flat = (poly, y, c) => {
      for (const t of triangles(poly)) m.face(t.map((p) => [p[0], y, p[1]]), c, MATTE, [t[0][0], y - 9, t[0][1]]);
    };
  flat(pts, rim, '#e9e0cc');
  const mid = pts.reduce((s, p) => [s[0] + p[0] / n, s[1] + p[1] / n], [0, 0]),
    /* recuo do beiral: cada canto anda para dentro */
    inner = pts.map((p, i) => {
      const a = pts[(i + n - 1) % n],
        b = pts[(i + 1) % n],
        u = [p[0] - a[0], p[1] - a[1]],
        w = [b[0] - p[0], b[1] - p[1]],
        lu = Math.hypot(...u) || 1,
        lw = Math.hypot(...w) || 1,
        q = [-u[1] / lu - w[1] / lw, u[0] / lu + w[0] / lw],
        k = 2.6 / Math.max(0.5, (q[0] * q[0] + q[1] * q[1]) / 2);
      return [p[0] + q[0] * k, p[1] + q[1] * k];
    });
  flat(inner, rim + 0.5, roof);
  if (!inside(inner, ...mid)) return;
  if (h(5) < 0.5) m.cone(mid[0], rim, mid[1], 5, 5, 8, 9, h(6) < 0.6 ? '#3f7fc4' : '#4b4f58', SATIN);
  if (h(7) < 0.35 && inside(inner, mid[0] + 12, mid[1] + 9)) m.box(mid[0] + 12, rim, mid[1] + 9, 13, 12, 12, TOWN_WALLS[Math.floor(h(8) * 8)]);
}
/* uma malha por quadra: a que está longe nem é desenhada */
const townBlocksOf = (place, raise) => {
  const townMap = place.map;
  return townMap.blocks.map((poly, i) => {
  const xs = poly.map((p) => p[0]),
    ys = poly.map((p) => p[1]),
    x = (Math.min(...xs) + Math.max(...xs)) / 2,
    y = (Math.min(...ys) + Math.max(...ys)) / 2,
    list = townMap.homes.filter((h) => inside(poly, ...h.pts.reduce((s, p) => [s[0] + p[0] / h.pts.length, s[1] + p[1] / h.pts.length], [0, 0]))),
    local = (p) => [p[0] - x, p[1] - y],
    mesh = new Mesh((m) => {
      list.forEach((h, k) => raise(m, { ...h, pts: h.pts.map(local) }, i * 40 + k));
      /* mureta dos jardins na calçada */
      const edge = poly.map(local);
      edge.forEach((a, k) => {
        const b = edge[(k + 1) % edge.length],
          len = Math.hypot(b[0] - a[0], b[1] - a[1]);
        if (len > 6) m.at((a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2, 1, Math.atan2(b[1] - a[1], b[0] - a[0]), () => m.box(0, 0, 0, len + 3, place.kerb || 8, 3.4, place.kerbCol || '#efe6d2'));
      });
      /* árvores de quintal onde sobra espaço */
      for (let k = 0, n = 0; k < 40 && n < (place.trees || 7); k++) {
        const px = lerp(Math.min(...xs), Math.max(...xs), hash(i, k)),
          py = lerp(Math.min(...ys), Math.max(...ys), hash(k, i + 0.5));
        if (!inside(poly, px, py) || poly.some((a, q) => segDist(px, py, a, poly[(q + 1) % poly.length]) < 15) || list.some((h) => inside(h.pts, px, py) || h.pts.some((a, q) => segDist(px, py, a, h.pts[(q + 1) % h.pts.length]) < 9))) continue;
        n++;
        m.ball(px - x, 20 + hash(k, 4) * 10, py - y, 11 + hash(k, 5) * 7, ['#3f7a35', '#4d8a3c', '#356b33'][k % 3], MATTE, 8, 0.8);
      }
    });
  mesh.sheet = place.id;
  const homes = list.map((h, k) => ({ pts: h.pts, x0: Math.min(...h.pts.map((p) => p[0])), x1: Math.max(...h.pts.map((p) => p[0])), y0: Math.min(...h.pts.map((p) => p[1])), y1: Math.max(...h.pts.map((p) => p[1])), top: (place.floors || homeFloors)(h, i * 40 + k) * TOWN_FLOOR + 14 }));
  return { mesh, homes, sy: 1, x, y, r: Math.hypot(Math.max(...xs) - x, Math.max(...ys) - y) };
  });
};
/* faixas pintadas no asfalto e a mureta do Malecón */
const townLinesOf = (townMap, wideFrom, thin) => new Mesh((m) => {
  const cross_ = townMap.nodes.filter((_, i) => townMap.links[i].length > 2);
  for (const s of townMap.streets)
    for (let i = 0; i + 1 < s.pts.length; i++) {
      const [a, b] = [s.pts[i], s.pts[i + 1]],
        len = Math.hypot(b[0] - a[0], b[1] - a[1]),
        yaw = Math.atan2(b[1] - a[1], b[0] - a[0]);
      if (!thin && s.half <= wideFrom) continue;
      for (let d = 24; d < len - 20; d += 44) {
        const x = lerp(a[0], b[0], d / len),
          y = lerp(a[1], b[1], d / len);
        if (cross_.some((q) => Math.abs(q[0] - x) < 74 && Math.abs(q[1] - y) < 74)) continue;
        const wide = s.half > wideFrom ? 1.7 : 1.2,
          c = Math.cos(yaw),
          e = Math.sin(yaw),
          at = (u, v) => [x + u * c - v * e, 0.7, y + u * e + v * c];
        m.face([at(-10, -wide), at(10, -wide), at(10, wide), at(-10, wide)], s.half > wideFrom ? '#e9b23a' : '#d9d5c8', MATTE, [x, -9, y]);
      }
    }
});
const seaWall = new Mesh((m) => {
  const c = PLACES.havana.map.coast;
  for (let i = 0; i + 1 < c.length; i++) {
    const [a, b] = [c[i], c[i + 1]],
      len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    m.at((a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2, 1, Math.atan2(b[1] - a[1], b[0] - a[0]), () => {
      m.box(0, -6, 0, len + 5, 17, 9, '#cfc6b4');
      m.box(0, 11, 0, len + 5, 2.4, 11, '#e6dfcf');
    });
  }
});
const royalPalm = new Mesh((m) => {
  m.rod([0, -8, 0], [0, 22, 0], 3.4, '#cfc9bb', MATTE, 9, 4);
  m.rod([0, 22, 0], [1, 58, 0], 4, '#cfc9bb', MATTE, 9, 2.6);
  m.rod([1, 58, 0], [1.3, 70, 0], 2.8, '#6f9a45', SATIN, 9, 1.8);
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * TAU + (i % 2) * 0.2,
      up = i % 2 ? 11 : 4,
      c = Math.cos(a),
      s = Math.sin(a),
      ring = (r, y, w) => [[1.3 + c * r - s * w, y - 2.2, s * r + c * w], [1.3 + c * r, y, s * r], [1.3 + c * r + s * w, y - 2.2, s * r - c * w]];
    m.loft([ring(1, 69, 1), ring(12, 71 + up, 4.6), ring(24, 65 + up * 0.9, 4.2), ring(34, 53 + up * 0.6, 0.6)], i % 3 ? '#3f8a3a' : '#54a046', MATTE);
  }
});
const flameTree = new Mesh((m) => {
  m.rod([0, -8, 0], [0, 26, 0], 4, '#6b5138', MATTE, 8, 3);
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4,
      r = i ? 15 : 0;
    m.ball(Math.cos(a) * r, 34 + (i % 3) * 5, Math.sin(a) * r, 12, ['#3f7a35', '#e2542e', '#4d8a3c', '#ef7a3a'][i % 4], MATTE, 8, 0.7);
  }
});
breakable(royalPalm, true, 'wood', '#cfc9bb', '#3f8a3a');
breakable(flameTree, true, 'wood', '#6b5138', '#e2542e');
/* carro dos anos 50 estacionado */
const oldCars = ['#e0455a', '#3fb6b0', '#f2c14e', '#f08fb0', '#6fa8dc', '#8bc58a'].map(
  (col) =>
    new Mesh((m) => {
      const cut = (x, w, y, h) => [[x, y, -w], [x, y + h * 0.7, -w - 0.8], [x, y + h, -w * 0.82], [x, y + h, w * 0.82], [x, y + h * 0.7, w + 0.8], [x, y, w]];
      m.loft([cut(-27, 9.5, 5, 7), cut(-24, 11, 4, 9.6), cut(-9, 11.6, 3.6, 10.4), cut(10, 11.6, 3.6, 10.4), cut(23, 11, 4, 9.6), cut(27, 9.4, 5, 7.4)], col, PAINT);
      const roof = (x, w, h) => [[x, 13, -10], [x * 0.92, 13 + h, -w], [x * 0.92, 13 + h, w], [x, 13, 10]];
      m.loft([roof(-13, 7.4, 1), roof(-8, 8, 8.6)], '#1d2a33', GLASS);
      m.loft([roof(-8, 8, 8.8), roof(5, 8, 8.8)], '#f6f1e4', PAINT);
      m.loft([roof(5, 8, 8.6), roof(12, 7.4, 1)], '#1d2a33', GLASS);
      for (const s of [-1, 1]) {
        m.box(-22, 12, s * 9.6, 13, 4.4, 1.6, col, PAINT, 0.8, 0.5); // rabo de peixe
        m.box(0, 8.6, s * 12, 44, 1, 0.7, '#e9edf2', PAINT);
        m.ball(27, 9.6, s * 7, 2.5, '#fff4d0', GLASS, 8);
        m.ball(-27, 10, s * 7.4, 1.8, '#c22a22', SATIN, 7);
        for (const x of [-16, 16]) {
          m.rod([x, 5, s * 8.6], [x, 5, s * 12], 5, '#17181c', MATTE, 12);
          m.rod([x, 5, s * 11.8], [x, 5, s * 12.4], 3.2, '#f2f2ee', PAINT, 10);
        }
      }
      for (const x of [-28, 28]) m.box(x, 4.6, 0, 2.4, 3, 21, '#dfe4ea', PAINT);
    }),
);
for (const m of oldCars) breakable(m, false, 'metal', '#c9ced8', '#e0455a');

/* ---------- letreiros ---------- */
const TOWN_MARKS = { '\u0301': [2, 4], '\u0300': [8, 4], '\u0302': [4, 10], '\u0303': [13, 18] };
function drawLetters(m, text, dot, cx, cy, z, col) {
  const parts_ = [];
  for (const c of text.normalize('NFD').toUpperCase())
    if (/[\u0300-\u036f]/.test(c)) parts_.length && (parts_[parts_.length - 1].mark = c);
    else parts_.push({ c });
  const left = cx - ((parts_.length * 6 - 1) * dot) / 2,
    row = (bits, x0, y) => {
      for (let x = 0; x < 5; x++) {
        if (!((bits >> (4 - x)) & 1)) continue;
        const from = x;
        while (x < 4 && (bits >> (3 - x)) & 1) x++;
        m.box(x0 + ((from + x + 1) / 2) * dot, y, z, (x - from + 1) * dot, dot, 0.8, col, SATIN);
      }
    };
  parts_.forEach(({ c, mark }, n) => {
    const x0 = left + n * 6 * dot,
      top = cy + 3.5 * dot;
    (PLATE_FONT[c] || []).forEach((bits, y) => row(bits, x0, top - (y + 1) * dot));
    if (TOWN_MARKS[mark]) TOWN_MARKS[mark].forEach((bits, y) => row(bits, x0, top + (2 - y) * dot - dot * 0.6));
  });
}
const townPanels = new Map();
/* placa virada para quem vem subindo a pista; cada linha é [texto, tamanho do ponto] */
function townPanel(lines, col, post, arrow = 0) {
  const key = col + arrow + lines.join();
  if (!townPanels.has(key))
    townPanels.set(
      key,
      new Mesh((m) => {
        const wide = Math.max(...lines.map(([t, d]) => t.length * 6 * d)) + 14 + (arrow ? 44 : 0),
          tall = lines.reduce((s, [, d]) => s + 11 * d, 0) + 7;
        m.at(0, post + tall / 2, 0, 1, 0, () => {
          m.box(0, -tall / 2 - 1.5, -1.5, wide + 3, tall + 3, 2, '#f4f5f7', SATIN);
          m.box(0, -tall / 2, 0, wide, tall, 2, col, SATIN);
          let y = tall / 2;
          for (const [t, d] of lines) {
            y -= 6.2 * d + 2;
            drawLetters(m, t, d, arrow ? -arrow * 22 : 0, y, 1.4, '#ffffff');
            y -= 4.8 * d - 2;
          }
          if (arrow) {
            const x = arrow * (wide / 2 - 26);
            m.box(x - arrow * 5, -3.5, 1.4, 22, 7, 0.8, '#ffffff', SATIN);
            m.face([[x + arrow * 4, -11, 2.2], [x + arrow * 18, 0, 2.2], [x + arrow * 4, 11, 2.2]], '#ffffff', SATIN, [x, 0, -9]);
          }
        });
        for (const s of wide > 80 ? [-1, 1] : [0]) m.rod([s * wide * 0.36, -10, -3], [s * wide * 0.36, post + tall, -3], wide > 80 ? 3 : 1.3, '#8d95a1', SATIN, 8);
      }),
    );
  return townPanels.get(key);
}

const townGantry = new Mesh((m) => {
  const x = ROAD / 2 + 24;
  for (const s of [-1, 1]) m.rod([s * x, -10, 0], [s * x, 150, 0], 5, '#8d95a1', SATIN, 10);
  for (const y of [98, 146]) m.rod([-x, y, -4], [x, y, -4], 3, '#8d95a1', SATIN, 8);
  for (const s of [-1, 1]) m.box(s * x, 0, 0, 20, 12, 20, '#ffc21a', PAINT);
});
/* pórtico aceso na boca de cada entrada */
const mouthPost = new Mesh((m) => {
  m.box(0, -6, 0, 20, 18, 20, '#f2ede0', MATTE);
  m.box(0, 12, 0, 12, 84, 12, '#0f8a45', PAINT);
  for (const y of [26, 46, 66]) m.box(0, y, 0, 13.4, 7, 13.4, '#d8ffe4', LIT);
  m.ball(0, 104, 0, 9, '#8dffb4', LIT, 12);
});
/* setas pintadas na pista, acendendo em sequência na direção da rua, e luz dos dois lados */
function drawMouth(t, y, now, reach) {
  if (Math.abs(y - camY) > reach + 500) return;
  const s = t.side,
    edge = (q) => roadX(q) + s * (ROAD / 2),
    chevron = (x, z, a, on, size) => {
      const c = Math.cos(a),
        e = Math.sin(a);
      for (const k of [-1, 1]) ribbon(x + c * size, z + e * size, x - c * size * 0.35 - e * k * size, z - e * size * 0.35 + c * k * size, 6.5, on ? '#7dffae' : '#19b95a', on ? 1 : 0.75, on, 1.6, 1.6);
    },
    lit = (now / 110) | 0;
  /* sobe pela faixa do lado da cidade e vira na entrada */
  for (let i = 0; i < 7; i++) {
    const z = y + 470 - i * 62;
    chevron(edge(z) - s * 40, z, -Math.PI / 2, lit % 12 === i, 21);
  }
  for (let i = 0; i < 5; i++) {
    const x = edge(y) - s * 34 + s * i * 58;
    if ((t.X - x) * s > -40) chevron(x, y, s > 0 ? 0 : Math.PI, lit % 12 === 7 + i, 25);
  }
  for (const k of [-1, 1]) {
    const x = edge(y) + s * 30,
      z = y + k * 56;
    put(mouthPost, x, 0, z);
    billboard(CELL.soft, x, 104, z, 44 + Math.sin(now / 160) * 6, '#3dff8a', 0.85, true);
    decal(CELL.soft, x, z, 80, '#2bff7a', 0.5, true);
  }
  addLight(edge(y) + s * 40, 70, y, 280, '#4dff94', 1.1 + scene.night * 1.5);
  put(townPanel([[t.place.label, 4.6]], '#0f8a45', 58, s), edge(y - 62) + s * 128, 0, y - 62);
}
/* ---------- o que fica nas ruas ---------- */
function townProps(t) {
  if (t.cells) return t.cells;
  t.cells = new Map();
  if (!townField) buildField();
  const add = (o, u, v) => {
    const [x, y] = fromTown(t, u, v),
      i = Math.floor(y / 150);
    if (!t.cells.has(i)) t.cells.set(i, []);
    t.cells.get(i).push({ x, y, b: 2, sc: 1, v: hash(u, v), yaw: 0, ...o });
  };
  const F = townField;
  const L = t.place.look;
  for (let u = 40; u < t.place.wide - 420; u += 88)
    for (let v = TV0; v < TV1; v += 88) {
      const a = u + (hash(u, v) - 0.5) * 34,
        b = v + (hash(v, u) - 0.5) * 34;
      if (fieldAt(F.grass, a, b) > -11 || fieldAt(F.road, a, b) < 16 || fieldAt(F.sea, a, b) < 40 || (L.keepOff && L.keepOff(a, b))) continue;
      if (hash(a, b) < 0.22) continue;
      const palm = hash(b, a) < 0.68;
      add({ mesh: palm ? L.palm : L.tree[Math.floor(hash(a, b + 3) * L.tree.length)], r: palm ? 6 : 8, yaw: hash(a, 2) * TAU, sc: 0.85 + hash(2, b) * 0.35, t: 3 }, a, b);
    }
  townMap.streets.forEach((s, n) => {
    for (let i = 0; i + 1 < s.pts.length; i++) {
      const [a, b] = [s.pts[i], s.pts[i + 1]],
        len = Math.hypot(b[0] - a[0], b[1] - a[1]),
        c = (b[0] - a[0]) / len,
        e = (b[1] - a[1]) / len;
      for (let d = 90; d < len - 70; d += 128) {
        const k = hash(n * 9 + i, d),
          w = k < 0.5 ? -1 : 1,
          far = (off) => [a[0] + c * d - e * off * w, a[1] + e * d + c * off * w];
        if (townMap.nodes.some((q, j) => townMap.links[j].length > 2 && Math.hypot(q[0] - a[0] - c * d, q[1] - a[1] - e * d) < 100)) continue;
        const lamp = far(s.half + 6);
        if (((d / 128) | 0) % 2 === 0) {
          if (fieldAt(F.road, ...lamp) > 3 && fieldAt(F.block, ...lamp) > 3) add({ t: 1, r: 4 }, ...lamp);
        } else if (s.half <= L.parkOn && k % 0.1 < 0.062) {
          const spot = far(s.half - 13);
          if (fieldAt(F.road, ...spot) < -9) add({ mesh: L.cars[Math.floor(hash(d, n) * L.cars.length)], r: 13, yaw: Math.atan2(e * t.side, c * t.side) + (k < 0.25 ? Math.PI : 0), t: 3 }, ...spot);
        }
      }
    }
  });
  /* placas azuis nas esquinas das avenidas */
  const big = L.signs,
    done = [];
  t.signs = [];
  for (const s of townMap.streets)
    if (big.includes(s.name))
      for (let i = 0; i + 1 < s.pts.length; i++) {
        const [a, b] = [s.pts[i], s.pts[i + 1]],
          len = Math.hypot(b[0] - a[0], b[1] - a[1]);
        for (let d = 60; d < len; d += 180) {
          const u = lerp(a[0], b[0], d / len),
            v = lerp(a[1], b[1], d / len);
          if (done.some((q) => Math.hypot(q[0] - u, q[1] - v) < (q[2] === s.name ? 900 : 200))) continue;
          for (const off of [s.half + 7, -s.half - 7]) {
            const p = [u - ((b[1] - a[1]) / len) * off, v + ((b[0] - a[0]) / len) * off];
            if (fieldAt(F.road, ...p) < 4 || fieldAt(F.block, ...p) < 3 || fieldAt(F.sea, ...p) < 8) continue;
            done.push([u, v, s.name]);
            const [x, y] = fromTown(t, ...p);
            t.signs.push({ x, y, name: L.short[s.name] || s.name });
            break;
          }
        }
      }
  if (L.extra) L.extra(t, add);
  return t.cells;
}
/* luz de fim de tarde no Caribe, misturada conforme a câmera entra na cidade */
const CARIBE = { ground: '#8fa35c', speck: '#6f8a48', edge: '#b7a67e', road: '#4c4e55', sun: [2.95, 2.45, 1.75], sky: [0.46, 0.64, 0.84], bounce: [0.36, 0.32, 0.24], fog: [0.62, 0.78, 0.88] };
PLACES.havana.look = { light: CARIBE, facades: drawFacades, blocks: townBlocksOf(PLACES.havana, raiseHome), lines: townLinesOf(PLACES.havana.map, 41, true), palm: royalPalm, tree: [flameTree], cars: oldCars, parkOn: 43, signs: ['Calle 23', 'Línea', 'Malecón', 'Avenida de los Presidentes', 'Calle 17', 'Calzada', 'Calle L'], short: { 'Avenida de los Presidentes': 'Avenida G' } };
function townLight(pal) {
  const t = state === 'menu' ? null : townAt(camY);
  if (!t) return pal;
  const [u, v] = toTown(t, camX, camY),
    CARIBE = t.place.look.light,
    k = loop_ ? 1 : clamp((u + 500) / 420, 0, 1) * clamp((v - TV0 + 420) / 420, 0, 1) * clamp((TV1 + 420 - v) / 420, 0, 1);
  if (k <= 0) return pal;
  /* em Glória é sempre fim de tarde, com o sol do sertão */
  if (t.place.force) pal.night *= 1 - k;
  const day = k * (1 - pal.night);
  for (const n of ['ground', 'speck', 'edge', 'road']) {
    const to = linear(CARIBE[n]);
    pal[n] = pal[n].map((q, i) => lerp(q, to[i], day));
  }
  for (const n of ['sun', 'sky', 'bounce', 'fog']) pal[n] = pal[n].map((q, i) => lerp(q, CARIBE[n][i], day));
  pal.snow *= 1 - k;
  if (k > 0.5) pal.air = '';
  return pal;
}
/* prédio entre a câmera e você abaixa, para o carro nunca sumir atrás dele */
function liftView(t, fd) {
  const [px0, py0] = toTown(t, P.x, P.y),
    way = t.side, // para onde fica a câmera, nas medidas da cidade
    slope = Math.tan(cam.pitch);
  for (const [i, b] of t.place.look.blocks.entries()) {
    const px = b.x + nearU(px0 - b.x),
      py = b.y + nearV(py0 - b.y);
    let low = t.ruins && t.ruins.has(i) ? 0.2 : 1; // escombro
    if (Math.abs(b.x - px) < b.r + 40 && Math.abs(b.y - py) < b.r + 190)
      for (const h of b.homes)
        for (let k = 12; k < 180; k += 12) {
          const y = py + way * k;
          if (y < h.y0 || y > h.y1 || px + 16 < h.x0 || px - 16 > h.x1) continue;
          if ([-14, 0, 14].some((e) => inside(h.pts, px + e, y))) low = Math.min(low, Math.max(0.16, (k * slope * 0.8) / h.top));
        }
    b.sy += (Math.min(1, low) - b.sy) * (1 - Math.exp(-9 * fd));
  }
}
function drawTown(now, fd) {
  const t = townAt(camY);
  if (!t) return;
  if (!townField) buildField();
  const L = t.place.look;
  sheets[t.place.id] ||= texture(L.facades(), gl.CLAMP_TO_EDGE);
  const reach = cam.range + 260,
    /* na cidade que se repete, vale a cópia mais perto da câmera */
    seen = (x, y) => [camX + nearU(x - camX), camY + nearV(y - camY)],
    yaw = t.side > 0 ? 0 : Math.PI;
  for (const [i, b] of L.blocks.entries()) {
    const [x, y] = seen(...fromTown(t, b.x, b.y)),
      ruin = t.ruins && t.ruins.has(i);
    if (Math.abs(x - camX) < reach + b.r && Math.abs(y - camY) < reach + b.r) put(b.mesh, x, 0, y, yaw, b.sy < 0.99 || ruin ? { sy: b.sy, tint: ruin ? [0.3, 0.27, 0.25] : undefined } : undefined);
  }
  liftView(t, fd);
  const [u] = toTown(t, camX, camY);
  if (loop_) drawLoopLines(t, L.lines, yaw, reach);
  else if (u > -reach) {
    put(L.lines, t.X, 0, t.Y, yaw);
    if (townMap.coast.length) put(seaWall, t.X, 0, t.Y, yaw);
  }
  drawRuins(t, now, reach);
  if (t.place.force) drawSnipers(now);
  townProps(t);
  for (const o of t.over || []) {
    const [x, y] = seen(o.x, o.y);
    if (Math.abs(x - camX) < reach && Math.abs(y - camY) < reach) put(bunting, x, 0, y, o.yaw, { sz: o.s });
  }
  for (const s of t.signs) {
    const [x, y] = seen(s.x, s.y);
    if (Math.abs(x - camX) < reach && Math.abs(y - camY) < reach) put(townPanel([[s.name, 1.5]], '#15479c', 30), x, 0, y);
  }
  if (loop_) return;
  /* placas verdes na rodovia: uma antes e outra em cada entrada */
  for (const y of [t.south + 1250, t.south + 420])
    if (Math.abs(y - camY) < reach + 200) {
      put(townGantry, roadX(y), 0, y);
      put(townPanel([[t.place.label, 7]], '#0f8a45', 92, t.side), roadX(y) + t.side * 96, 0, y);
    }
  for (const w of townMap.ways) drawMouth(t, fromTown(t, 0, w)[1], now, reach);
}
/* manda para o chão o lugar da cidade e o mapa dela */
function useTown(G) {
  const t = townAt(origin.z);
  gl.uniform4f(G.uTown, t ? t.X : 0, t ? t.Y : 0, t ? t.side : 1, t && townField ? 1 : 0);
  gl.uniform1i(G.uTownMap, 3);
  gl.uniform3f(G.uLoop, ...(loop_ || [1, 1]), loop_ ? 1 : 0);
  if (!t || !townField) return;
  if (!townField.tex) {
    townField.tex = texture(townField.px, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.bindTexture(gl.TEXTURE_2D, shadow.tex);
  }
  gl.activeTexture(gl.TEXTURE3);
  gl.bindTexture(gl.TEXTURE_2D, townField.tex);
  gl.activeTexture(gl.TEXTURE0);
  gl.uniform4f(G.uTownBox, TOWN_BOX.x, TOWN_BOX.y, townField.nx * TOWN.cell, townField.ny * TOWN.cell);
  gl.uniform1fv(
    G.uWays,
    Array.from({ length: 16 }, (_, i) => townMap.gates[i] ?? 1e6),
  );
}
