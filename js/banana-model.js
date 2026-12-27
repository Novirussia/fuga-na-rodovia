/* ---------- Banana Fórmula ----------
   Carro de corrida feito de banana verde. A copiloto e as cascas ficam em banana.js */
const BANANA = (() => {
  const BG = { skin: '#5c9c1c', dark: '#376812', lite: '#7fb52a', tip: '#2e2413', stem: '#86a838', flesh: '#f6ecc4', peel: '#d5dc92' };
  const mixc = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  /* casca: anéis com cinco quinas ao longo de um arco. plane 'y' curva para cima, 'z' curva de lado */
  const peelBody = (m, o) => {
    const { L, R, B = 0.7, plane = 'y', sign = 1, y = 12, z = 0, x = 0, flat = 1, from = -1, to = 1, col = BG, stem = true, wide = 1, twist = 0, rows = 44 } = o,
      rho = L / (2 * Math.sin(B)), n = 30, rings = [], info = [];
    const [cs, cd, cl, ct, ck] = [col.skin, col.dark, col.lite, col.tip, col.stem].map(rgb);
    const prof = (s) => {
      if (s < -0.62 && stem) { if (s < -0.97) return 0.27; const q = Math.max(0, (s + 0.86) / 0.24); return 0.2 + 0.62 * q * q * (3 - 2 * q); }          // cabo
      const e = Math.abs(s); if (!stem && s < 0) return Math.sqrt(Math.max(0.02, 1 - e ** 3.2));
      if (s > 0.94) return 0.24 - (s - 0.94) * 1.2;
      return s > 0 ? 0.24 + 0.76 * Math.pow(Math.max(0, 1 - (s / 0.95) ** 2.9), 0.62) : 0.82 + 0.18 * (1 - (e / 0.62) ** 2);
    };
    for (let i = 0; i <= rows; i++) {
      const s = from + (to - from) * (i / rows), a = s * B, off = rho * (1 - Math.cos(a)) * sign, p = prof(s) * R,
        c = plane === 'y' ? [x + rho * Math.sin(a), y + off, z] : [x + rho * Math.sin(a), y, z + off],
        nr = plane === 'y' ? [-Math.sin(a) * sign, Math.cos(a), 0] : [0, 1, 0],
        sd = plane === 'y' ? [0, 0, 1] : [-Math.sin(a) * sign, 0, Math.cos(a)];
      info.push(s);
      rings.push(Array.from({ length: n }, (_, j) => {
        const g = (j / n) * TAU, q = p * (1 + 0.075 * Math.cos(5 * (g + twist))), u = Math.cos(g) * q * flat, v = Math.sin(g) * q * wide;
        return [c[0] + nr[0] * u + sd[0] * v, c[1] + nr[1] * u + sd[1] * v, c[2] + nr[2] * u + sd[2] * v];
      }));
    }
    m.skin(rings, (r, j) => {
      const s = info[r], k = Math.cos(5 * ((j / n) * TAU + twist));
      if (s > 0.95 || (stem && s < -0.97)) return ct;
      let c = k > 0.95 ? cd : k < -0.6 ? cl : cs;
      if (stem && s < -0.62) c = mixc(ck, c, clamp((s + 0.9) / 0.28, 0, 1));
      if (s > 0.82) c = mixc(c, cd, (s - 0.82) / 0.13);
      return c;
    }, PAINT, true);
    const at = (s, u = 0, v = 0) => { // ponto na superfície: u para cima, v de lado (em raios)
      u *= prof(s); v *= prof(s);
      const a = s * B, off = rho * (1 - Math.cos(a)) * sign;
      return plane === 'y' ? [x + rho * Math.sin(a) - Math.sin(a) * sign * u * R, y + off + Math.cos(a) * u * R * flat, z + v * R * wide]
        : [x + rho * Math.sin(a) - Math.sin(a) * sign * v * R, y + u * R * flat, z + off + Math.cos(a) * v * R * wide];
    };
    return at;
  }
  const CARB = '#15181d', LIME = '#b9e01f', DEEP = '#2f6a14', STEEL = '#aab2bd';
  const tube = (m, pts, r, col, mat = SATIN, n = 10) => { for (let i = 0; i + 1 < pts.length; i++) m.rod(pts[i], pts[i + 1], r, col, mat, n); for (const p of pts.slice(1, -1)) m.ball(...p, r, col, mat, n); };
  /* asa: perfil curvo de ponta a ponta. (x,y) é a frente, c o comprimento, tilt a inclinação */
  const foil = (m, x, y, c, half, tilt, col, thick = 1, sweep = 0, drop = 0) => {
    const rings = [];
    for (let i = 0; i <= 12; i++) {
      const q = i / 6 - 1, z = q * half, dx = -sweep * q * q, dy = drop * (1 - q * q);
      rings.push([[0, 0], [0.12, 0.5], [0.45, 0.62], [1, 0.12], [1, -0.08], [0.45, -0.2], [0.12, -0.35]].map(([u, v]) => [x + dx - u * c * Math.cos(tilt) - v * thick * Math.sin(tilt) * 1.4, y + dy + u * c * Math.sin(tilt) + v * thick * 1.4, z]));
    }
    m.loft(rings, col, PAINT);
  };
  const panel = (m, pts, z, t, col, mat = PAINT) => m.loft([pts.map(([x, y]) => [x, y, z - t / 2]), pts.map(([x, y]) => [x, y, z + t / 2])], col, mat);
  const build = (m, ws) => {
    peelBody(m, { L: 80, R: 8.6, B: 0.4, y: 9.6, wide: 1.06, rows: 64 });
    /* assoalho e difusor */
    m.loft([slab(-27, 15, 13.6, 2.1, 5), slab(-27, 15, 13.6, 3.2, 5)], CARB, SATIN);
    m.loft([[[15, 2.1, -6], [15, 3.2, -6], [15, 3.2, 6], [15, 2.1, 6]], [[24, 2.6, -3], [24, 3.5, -3], [24, 3.5, 3], [24, 2.6, 3]]], CARB, SATIN);
    for (const z of [-8, -4, 0, 4, 8]) panel(m, [[-26, 2.4], [-34, 4], [-34, 8.6], [-26, 5.4]], z, 0.5, CARB, SATIN);
    m.loft([[[-26, 5, -9], [-26, 5.8, -9], [-26, 5.8, 9], [-26, 5, 9]], [[-34, 8, -9], [-34, 8.8, -9], [-34, 8.8, 9], [-34, 8, 9]]], CARB, SATIN);
    /* laterais com a boca de ar */
    for (const s of [-1, 1]) {
      const cut = (x, z0, z1, y0, y1, k = 0.3) => [[x, y0, s * z0], [x, y0, s * (z1 - k * 2)], [x, y0 + (y1 - y0) * 0.3, s * z1], [x, y1 - (y1 - y0) * 0.25, s * z1], [x, y1, s * (z1 - k * 5)], [x, y1, s * z0]];
      m.loft([cut(8.6, 5, 12.6, 5.6, 12.6), cut(5, 5, 13.4, 3.4, 13.6), cut(-4, 5, 13.2, 3.4, 13.4), cut(-13, 4, 10.8, 3.2, 11.2), cut(-22, 3, 7, 3.2, 8)], DEEP, PAINT);
      m.loft([cut(8.7, 6.4, 11.8, 6.6, 11.8), cut(8.95, 6.4, 11.8, 6.6, 11.8)], '#050608', MATTE);
      tube(m, [[8, 13.2, s * 6.4], [5, 14.1, s * 12.4], [-4, 13.9, s * 12.2], [-13, 11.6, s * 9.8]], 0.32, LIME, PAINT, 6);
      for (let i = 0; i < 4; i++) m.box(-3 - i * 2.4, 13.1 - i * 0.4, s * (9.6 - i * 0.3), 1.2, 0.8, 4 - i * 0.4, CARB, SATIN);
      /* aletas e retrovisor */
      panel(m, [[14, 3], [11, 3], [10, 10.4], [12.4, 9.4]], s * 11.6, 0.5, CARB, SATIN);
      panel(m, [[17, 3], [14.6, 3], [13.6, 8.6], [15.8, 7.6]], s * 9.4, 0.5, CARB, SATIN);
      tube(m, [[7, 15.6, s * 6.6], [7.6, 17.4, s * 9.6]], 0.35, CARB, SATIN, 6);
      m.box(7.4, 16.6, s * 10.9, 1.8, 2.2, 3.4, LIME, PAINT, 0.8); m.box(6.35, 16.9, s * 10.9, 0.3, 1.6, 2.8, '#9db4c4', GLASS);
    }
    /* cabine, banco e piloto */
    m.loft([[[-9, 15.6, -4.4], [6.4, 16.2, -3.6], [8.6, 16.6, 0], [6.4, 16.2, 3.6], [-9, 15.6, 4.4]], [[-9.4, 19.2, -5], [6.8, 18.4, -4.2], [9.8, 18.1, 0], [6.8, 18.4, 4.2], [-9.4, 19.2, 5]]], CARB, SATIN);
    m.loft([[[-8, 19.1, -4], [6, 18.45, -3.3], [8, 18.2, 0], [6, 18.45, 3.3], [-8, 19.1, 4]], [[-8, 19.4, -4], [6, 18.7, -3.3], [8, 18.45, 0], [6, 18.7, 3.3], [-8, 19.4, 4]]], '#050608', MATTE);
    m.ball(-3.6, 18.6, 0, 3.9, '#2c5c14', SATIN, 16, 0.8, 0.8);
    m.ball(-2.8, 22.2, 0, 3.05, '#ffd23f', PAINT, 22, 1.02, 1.08);
    m.ball(-1.75, 22.3, 0, 2.8, '#0d1118', GLASS, 24, 0.46, 1.04);
    m.box(-3.4, 24.6, 0, 4.4, 0.75, 1.1, '#2f6a14', PAINT, 0.7);
    tube(m, [[3.6, 19.8, -1.8], [3.9, 20.9, 0], [3.6, 19.8, 1.8]], 0.4, STEEL, SATIN, 8);
    for (const s of [-1, 1]) tube(m, [[-3.6, 19.8, s * 3.1], [0.6, 19.3, s * 3.2], [3.5, 19.9, s * 1.9]], 0.75, '#2c5c14', SATIN, 8);
    /* halo */
    tube(m, [[9.2, 17.8, 0], [7.6, 20.4, 0], [5.4, 23.9, 0]], 0.55, CARB, SATIN);
    for (const s of [-1, 1]) tube(m, [[5.4, 23.9, 0], [4.8, 24, s * 2], [2.6, 23.9, s * 3.8], [-1.6, 23.4, s * 4.8], [-6, 22.2, s * 5], [-9, 19.4, s * 4.6]], 0.72, CARB, SATIN);
    /* tomada de ar e barbatana */
    const air = (x, w, y0, y1) => [[x, y0, -w], [x, y1 - w * 0.7, -w], [x, y1, -w * 0.45], [x, y1, w * 0.45], [x, y1 - w * 0.7, w], [x, y0, w]];
    m.loft([air(-8.4, 3, 19, 27.2), air(-10, 3.4, 17, 27.8), air(-16, 3, 16.6, 25.4), air(-24, 1.6, 17, 21.6), air(-30, 0.6, 17.6, 19.6)], DEEP, PAINT);
    m.loft([air(-8.3, 2.3, 22.6, 26.6), air(-8.1, 2.3, 22.6, 26.6)], '#050608', MATTE);
    panel(m, [[-14, 25], [-31, 26.4], [-33, 19], [-26, 19]], 0, 0.5, LIME);
    m.box(-9.6, 27.4, 0, 1.6, 1.2, 1.4, CARB, SATIN);
    /* asa da frente: três lâminas, presas ao bico */
    foil(m, 43.6, 3, 5, 17.4, 0.06, CARB, 0.9, 5);
    foil(m, 39.6, 4.1, 3.8, 17.2, 0.3, DEEP, 0.8, 4.6);
    foil(m, 36.6, 5.9, 3.2, 17, 0.5, LIME, 0.7, 4.2);
    for (const s of [-1, 1]) {
      panel(m, [[41, 2], [40, 5.8], [35, 9], [29.6, 9], [29.6, 2]], s * 17.4, 0.7, LIME);
      m.box(35, 2, s * 18.3, 11, 0.6, 2, CARB, SATIN);
      m.loft([[[42, 3, s * 2.6], [36.4, 3, s * 2.6], [36.4, 3, s * 3.2], [42, 3, s * 3.2]], [[37.4, 14.6, s * 1.3], [32.6, 13, s * 2.4], [32.6, 13, s * 3], [37.4, 14.6, s * 1.9]]], CARB, SATIN);
    }
    /* asa traseira */
    foil(m, -30.5, 26.4, 6, 13.2, 0.2, DEEP, 1, 0, -1);
    foil(m, -36, 28.6, 4, 13.2, 0.62, LIME, 0.8);
    foil(m, -32, 13.4, 4, 12.6, 0.24, CARB, 0.8);
    for (const s of [-1, 1]) {
      panel(m, [[-28.6, 23], [-29.4, 30.6], [-31, 32.4], [-41, 32.4], [-41, 24], [-37.4, 19], [-36, 11], [-31, 11], [-32, 19]], s * 13.2, 0.7, DEEP);
      for (const y of [27, 29, 31]) m.box(-39, y - 0.3, s * 13.65, 3, 0.55, 0.2, LIME, PAINT);
      tube(m, [[-28, 15.6, s * 1.6], [-32, 21, s * 1.8], [-34, 26.6, s * 1.8]], 0.55, CARB, SATIN, 8);
    }
    m.box(-37.2, 12, 0, 1, 3.6, 2.4, '#ff1f1a', LIT); m.rod([-34, 11.4, 0], [-30, 11.2, 0], 1.5, STEEL, PAINT, 14, 1.8);
    /* suspensão: braços em V, em cima e embaixo, e a barra inclinada */
    for (const w of ws) {
      const s = Math.sign(w.z), f = w.x > 0, zi = f ? 3.6 : 3.2, zo = w.z - s * (w.w * 0.5 + 0.2), yi = f ? 10.5 : 9;
      for (const d of [-5, 4.4]) { m.rod([w.x + d, yi + 2.6, s * zi], [w.x + d * 0.12, w.r + 2.4, zo], 0.42, CARB, SATIN, 8); m.rod([w.x + d, yi - 3.6, s * zi], [w.x + d * 0.12, w.r - 2.2, zo], 0.42, CARB, SATIN, 8); }
      m.rod([w.x + 0.6, yi + 3.4, s * zi], [w.x, w.r - 1.6, zo], 0.36, LIME, PAINT, 8);
      m.rod([w.x, w.r, zo - s * 1], [w.x, w.r, zo + s * 0.6], w.r * 0.58, STEEL, SATIN, 18);
    }
  }
  const WS = [[24, 15.6, 6.4, 7], [-22, 15.4, 7.2, 9.4]].flatMap(([x, z, r, w]) => [-1, 1].map((s) => ({ x, z: s * z, r, w, front: x > 0 })));
  /* o desenho é grande: no jogo ele entra com 80% do tamanho */
  const S = 0.8;
  const tyre = new Mesh((m) => {
    const ring = (z0, z1, r, col, mat, r2 = r) => m.rod([0, 0, z0], [0, 0, z1], r, col, mat, 22, r2);
    ring(-0.44, 0.44, 1, '#0e0f12', MATTE);
    for (const s of [-1, 1]) {
      ring(s * 0.44, s * 0.5, 1, '#0e0f12', MATTE, 0.95);
      ring(s * 0.49, s * 0.53, 0.86, LIME, PAINT);
      ring(s * 0.5, s * 0.565, 0.76, '#0e0f12', MATTE);
      ring(s * 0.55, s * 0.6, 0.62, '#2a2e36', SATIN);
      for (let i = 0; i < 5; i++) {
        const c = Math.cos((i / 5) * TAU),
          q = Math.sin((i / 5) * TAU);
        m.rod([c * 0.1, q * 0.1, s * 0.62], [c * 0.58, q * 0.58, s * 0.62], 0.06, '#c9ced8', PAINT, 5);
      }
      m.rod([0, 0, s * 0.6], [0, 0, s * 0.7], 0.14, '#ffd23f', PAINT, 10);
    }
  });
  const model = {
    body: new Mesh((m) => m.at(0, 0, 0, S, 0, () => build(m, WS))),
    wheels: WS.map((w) => ({ x: w.x * S, z: w.z * S, r: w.r * S, w: w.w * S, front: w.front })),
    tyre,
    plates: [{ x: -28.4, y: 6.6, s: 0.8 }],
    bar: null,
    /* na foto da loja: mais distância e o lado da copiloto virado para a câmera */
    far: 1.42,
    side: Math.PI / 2 - 0.12,
  };
  /* casca aberta no chão: quatro tiras saindo do cabo */
  const peel = new Mesh((m) => {
    const out = '#ffd42e',
      inn = '#fff1b8';
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * TAU + 0.4,
        c = Math.cos(a),
        s = Math.sin(a),
        rows = [[0.6, 5.2, 1.7], [2.6, 4.6, 2.3], [5, 2.4, 2.4], [7.6, 0.9, 2], [10, 0.7, 1.1], [11.4, 1.5, 0.2]],
        at = (r, y, w) => [c * r - s * w, y, s * r + c * w];
      m.loft(rows.map(([r, y, w]) => [at(r, y - 0.5, -w), at(r, y - 0.5, w), at(r, y + 0.15, w * 0.7), at(r, y + 0.15, -w * 0.7)]), i % 2 ? out : inn, SATIN);
      m.loft(rows.map(([r, y, w]) => [at(r, y - 0.9, -w * 0.9), at(r, y - 0.9, w * 0.9), at(r, y - 0.5, w), at(r, y - 0.5, -w)]), out, SATIN);
    }
    m.cone(0, 4.4, 0, 1.9, 0.9, 3, 7, out, SATIN);
    m.cone(0, 7.2, 0, 0.95, 0.7, 1.2, 7, '#5d4a22', MATTE);
  });
  /* cacho de munição, preso ao lado dela */
  const bunch = new Mesh((m) => {
    const ripe = { skin: '#f7c91f', dark: '#c99a10', lite: '#ffe25a', tip: '#2e2413', stem: '#b7b83a' };
    for (let i = 0; i < 4; i++) m.at(0, 0, (i - 1.5) * 1.5, 0.3, (i - 1.5) * 0.16, () => peelBody(m, { L: 24, R: 3.4, B: 0.8, y: 4 + (i % 2) * 1.2, col: ripe, rows: 16 }));
  });
  return { model, peel, bunch, build, peelBody, WS, S };
})();
PLAYER.banana = BANANA.model;
