/* ---------- personagem do jogador ----------
   Aparência livre e de graça; fica guardada no aparelho. Cada peça é montada uma vez e reaproveitada */
const lookList = (o) => Object.entries(o).map(([id, name]) => ({ id, name }));
const palette_ = (list) => list.map(([id, name]) => ({ id, name, col: id }));
const HERO = {
  Rosto: {
    corpo: { title: 'Corpo', list: lookList({ a: 'Largo', b: 'Fino' }) },
    pele: { title: 'Pele', list: palette_([['#f2c9a5', 'Clara'], ['#d9986e', 'Bege'], ['#c98558', 'Morena'], ['#a8683f', 'Bronze'], ['#7a4a2e', 'Marrom'], ['#4c2d1c', 'Escura']]) },
    olhos: { title: 'Olhos', list: palette_([['#3a2415', 'Castanhos'], ['#6b4a1e', 'Mel'], ['#2f6b46', 'Verdes'], ['#2f6fae', 'Azuis'], ['#7a2a8f', 'Violeta']]) },
    barba: { title: 'Barba', list: lookList({ nada: 'Sem barba', rala: 'Rala', barba: 'Cheia', cavanhaque: 'Cavanhaque', bigode: 'Bigode' }) },
  },
  Cabelo: {
    cabelo: { title: 'Corte', list: lookList({ curto: 'Curto', raspado: 'Raspado', topete: 'Topete', moicano: 'Moicano', afro: 'Black power', longo: 'Longo', coque: 'Coque', dreads: 'Dreads', careca: 'Careca' }) },
    corCabelo: { title: 'Cor', list: palette_([['#17100b', 'Preto'], ['#2a190f', 'Castanho'], ['#7a4a22', 'Mel'], ['#d9a94a', 'Loiro'], ['#a8431c', 'Ruivo'], ['#9aa0a8', 'Grisalho'], ['#2f6bff', 'Azul'], ['#ff4fa0', 'Rosa'], ['#39c26a', 'Verde']]) },
  },
  Cabeça: {
    chapeu: { title: 'Chapéu', list: lookList({ nada: 'Nenhum', gorro: 'Gorro', bone: 'Boné', bandana: 'Bandana', capacete: 'Capacete', cowboy: 'Chapéu' }) },
    corChapeu: { title: 'Cor', list: palette_([['#20232c', 'Preto'], ['#e2631a', 'Laranja'], ['#c4261c', 'Vermelho'], ['#1f5fe0', 'Azul'], ['#1f8a4c', 'Verde'], ['#f0c04a', 'Amarelo'], ['#f4f5f7', 'Branco'], ['#7a4a2a', 'Couro']]) },
    oculos: { title: 'Rosto', list: lookList({ nada: 'Nada', escuros: 'Óculos escuros', grau: 'Óculos de grau', lenco: 'Lenço' }) },
  },
  Roupa: {
    roupa: { title: 'Peça', list: lookList({ moletom: 'Moletom', jaqueta: 'Jaqueta', camiseta: 'Camiseta', listrada: 'Camisa listrada', florida: 'Camisa florida', terno: 'Terno' }) },
    corRoupa: { title: 'Cor', list: palette_([['#e2631a', 'Laranja'], ['#c4261c', 'Vermelho'], ['#1f5fe0', 'Azul'], ['#1f8a4c', 'Verde'], ['#f0c04a', 'Amarelo'], ['#7a3cff', 'Roxo'], ['#ff5fa8', 'Rosa'], ['#20232c', 'Preto'], ['#e9e6df', 'Branco'], ['#5a3a26', 'Marrom']]) },
  },
  Pernas: {
    calca: { title: 'Peça', list: lookList({ jeans: 'Jeans', cargo: 'Cargo', bermuda: 'Bermuda' }) },
    corCalca: { title: 'Cor', list: palette_([['#29456f', 'Azul'], ['#15181f', 'Preto'], ['#6d7485', 'Cinza'], ['#8a7348', 'Cáqui'], ['#4b5a36', 'Verde'], ['#7a2320', 'Vinho'], ['#e4e0d6', 'Branco']]) },
    pes: { title: 'Pés', list: lookList({ tenis: 'Tênis', bota: 'Bota' }) },
    corPes: { title: 'Cor', list: palette_([['#e9e6df', 'Branco'], ['#15181f', 'Preto'], ['#d8372a', 'Vermelho'], ['#1f5fe0', 'Azul'], ['#f0c04a', 'Amarelo'], ['#6b4326', 'Marrom']]) },
  },
};
const HERO_BASE = { corpo: 'a', pele: '#c98558', olhos: '#3a2415', barba: 'barba', cabelo: 'curto', corCabelo: '#2a190f', chapeu: 'gorro', corChapeu: '#20232c', oculos: 'nada', roupa: 'moletom', corRoupa: '#e2631a', calca: 'jeans', corCalca: '#29456f', pes: 'tenis', corPes: '#e9e6df' };
const heroOption = (k) => Object.values(HERO).find((g) => g[k])[k];
/* escolhas válidas; o que não existe mais volta ao padrão */
function heroLook() {
  const mine = save.hero || {},
    out = {};
  for (const k in HERO_BASE) out[k] = heroOption(k).list.some((o) => o.id === mine[k]) ? mine[k] : HERO_BASE[k];
  return out;
}

/* ---------- cabelo ---------- */
const mix = (hex, to, t) => tone(rgb(hex), rgb(to), t);
const overTop = (from, to, n, off) =>
  Array.from({ length: n }, (_, i) => {
    const t = lerp(from, to, i / (n - 1)); // 0 na testa, 1 na nuca, passando pelo topo
    return t < 0.5 ? faceAt(0, lerp(0.4, 0.999, t * 2), off) : faceAt(Math.PI, lerp(0.999, -0.1, t * 2 - 1), off);
  });
const HAIRS = {
  curto: (c) => (m) => {
    hair(c, 0.34)(m);
    for (let i = 0; i < 7; i++) cord(m, [faceAt((i - 3) * 0.2, 0.6, 0.3), faceAt((i - 3) * 0.22 + 0.1, 0.76, 0.52), faceAt((i - 3) * 0.3 + 0.2, 0.9, 0.4)], 0.3, i % 2 ? c : mix(c, '#ffffff', 0.08), MATTE, 6, 0.12);
  },
  raspado: (c) => hair(c, 0.07),
  topete: (c) => (m) => {
    hair(c, 0.26)(m);
    for (let i = 0; i < 9; i++) {
      const a = (i - 4) * 0.17;
      cord(m, [faceAt(a, 0.5, 0.1), faceAt(a * 0.9, 0.62, 1.05), faceAt(a * 0.9, 0.86, 1.35), faceAt(a * 1.6, 0.985, 0.7)], 0.5, i % 2 ? c : mix(c, '#ffffff', 0.1), MATTE, 7, 0.2);
    }
  },
  moicano: (c) => (m) => {
    hair(c, 0.05)(m);
    const base = overTop(0.23, 0.9, 13, 0.05),
      tip = overTop(0.2, 0.96, 13, 2.2);
    base.forEach((p, i) => cord(m, [p, tone(p, tip[i], 0.55), tip[i]], 0.62, i % 2 ? c : mix(c, '#ffffff', 0.14), MATTE, 7, 0.12));
  },
  afro: (c) => (m) => {
    cover(m, (w, v) => ramp(-0.1, 0.16, v - (0.42 - 0.32 * ramp(0.8, 1.35, w) - 0.75 * ramp(1.7, 2.3, w))), 1.75, c);
    for (let i = 0; i < 46; i++) {
      const a = hash(i, 1) * TAU,
        v = lerp(0.3, 0.98, hash(i, 2));
      if (Math.abs(wrap(a)) < 0.9 && v < 0.62) continue;
      m.ball(...faceAt(a, v, 1.35), 0.75, c, MATTE, 11);
    }
  },
  longo: (c, thick = 0.42) => (m) => {
    hair(c, thick)(m);
    turn(m, [[5.6, -1.6, 0.8, 1.9], [3.5, -2.05, 1.05, 2.5], [1, -2.15, 1.05, 2.75], [-1.6, -2.35, 0.95, 2.8], [-4.2, -2.6, 0.7, 2.4], [-5.4, -2.7, 0.2, 1.4]], c, { n: 16, fold: 0.07, k: 3 });
    for (const s of [-1, 1]) cord(m, [faceAt(s * 1.15, 0.36, thick * 0.6), [0.35, 2.6, s * 2.42], [0.1, 0.6, s * 2.5], [0, -2.6, s * 2.6]], 0.62, mix(c, '#ffffff', 0.06), MATTE, 7, 0.2);
  },
  coque: (c) => (m) => {
    hair(c, 0.3)(m);
    m.ball(-1.5, 7.3, 0, 1.5, c, MATTE, 12);
    cord(m, Array.from({ length: 11 }, (_, i) => [-1.15 + Math.cos((i / 10) * TAU) * 0.8, 6.25 + Math.cos((i / 10) * TAU) * 0.35, Math.sin((i / 10) * TAU) * 0.9]), 0.24, '#e8362b', MATTE, 6);
  },
  dreads: (c, thick = 0.34) => (m) => {
    hair(c, thick)(m);
    for (let i = 0; i < 19; i++) {
      const a = lerp(0.85, TAU - 0.85, i / 18),
        [x, y, z] = faceAt(a, 0.35, 0.3),
        d = 0.35 + hash(i, 3) * 0.25;
      cord(m, [...(thick > 0.2 ? [faceAt(a * 0.5 + Math.PI * 0.5, 0.95, 0.25), faceAt(a, 0.62, 0.55)] : [faceAt(a, 0.36, 0.1)]), [x * 1.12, y - 1, z * 1.14], [x * 1.15 - d, y - 4.2 - hash(i, 4) * 1.6, z * 1.12]], 0.42, i % 3 ? c : mix(c, '#ffffff', 0.1), MATTE, 6, 0.26);
    }
  },
  careca: () => () => {},
};
const BEARDS = {
  nada: () => () => {},
  rala: (c) => (m) => cover(m, beardMask, 0.02, c),
  barba: (c) => beard(c),
  cavanhaque: (c) => (m) => {
    cover(m, (w, v) => ramp(0.5, 0.3, w) * ramp(-0.56, -0.68, v), 0.28, c);
    moustache(c)(m);
  },
  bigode: (c) => moustache(c),
};

/* ---------- chapéus e óculos ---------- */
const crown = (m, col, thick = 0.42, low = 0.42) => cover(m, (w, v) => ramp(-0.05, 0.05, v - low + 0.16 * ramp(0.5, 2, w)), thick, col);
const HATS = {
  nada: () => () => {},
  gorro: (c) => beanie(c, mix(c, '#ffffff', 0.22)),
  bone: (c) => (m) => {
    crown(m, c, 0.5);
    const brim = (r, y) => Array.from({ length: 13 }, (_, j) => {
      const a = lerp(-1.02, 1.02, j / 12);
      return [0.35 + Math.cos(a) * (2.45 + r), y - Math.abs(Math.sin(a)) ** 2 * 0.55 - r * 0.14, Math.sin(a) * (2.35 + r * 0.12)];
    });
    m.skin([brim(0, 5.15), brim(1.4, 5.2), brim(2.6, 5.1), brim(2.65, 4.95), brim(1.4, 5.02), brim(0, 4.98)], mix(c, '#000000', 0.25), SATIN, false, [0, 2, 0]);
    m.ball(-0.1, 7.25, 0, 0.3, mix(c, '#ffffff', 0.3), MATTE, 7);
    m.ball(2.95, 6, 0, 0.75, '#ffffff', MATTE, 10, 0.8, 0.25);
  },
  bandana: (c) => (m) => {
    crown(m, c, 0.26, 0.4);
    for (let i = 0; i < 16; i++) {
      const a = i * 2.4,
        v = 0.5 + (i / 16) * 0.45;
      m.ball(...faceAt(a, v, 0.3), 0.15, '#ffffff', MATTE, 6);
    }
    for (const s of [-1, 1]) cord(m, [[-2.6, 4.2, s * 0.2], [-3.5, 3.4, s * 0.7], [-3.8, 2, s * 1]], 0.4, c, MATTE, 6, 0.12);
    m.ball(-2.75, 4.2, 0, 0.5, c, MATTE, 8);
  },
  capacete: (c) => (m) => {
    cover(m, (w, v) => ramp(-0.05, 0.05, v - 0.38 + 1.1 * ramp(0.85, 1.4, w)), 0.95, c, PAINT);
    cord(m, overTop(0.1, 0.9, 11, 1), 0.34, '#ffffff', PAINT, 6);
    const lens = [0.36, 0.24, 0.1, -0.04].map((v) => Array.from({ length: 13 }, (_, i) => faceAt(lerp(-0.95, 0.95, i / 12), v, 0.78)));
    m.skin(lens, '#1c2f45', GLASS, false, [0, 4, 0]);
    for (const s of [-1, 1]) cord(m, [faceAt(s * 1.3, -0.35, 0.6), faceAt(s * 0.9, -0.85, 0.3), faceAt(0, -0.98, 0.2)], 0.24, '#15181f', SATIN, 6);
  },
  cowboy: (c) => (m) => {
    const ring = (y, rx, rz, lift = 0) => Array.from({ length: 24 }, (_, j) => {
      const a = (j / 24) * TAU;
      return [0.15 + Math.cos(a) * rx, y + Math.sin(a) ** 2 * lift, Math.sin(a) * rz];
    });
    m.skin([ring(4.9, 2.7, 2.4), ring(5.1, 4.8, 4.5, 1.3), ring(4.95, 4.85, 4.55, 1.3), ring(4.75, 2.7, 2.4)], c, SATIN);
    m.skin([ring(4.9, 2.72, 2.42), ring(6.4, 2.6, 2.25), ring(7.9, 2.2, 1.8), ring(8.3, 1.5, 0.9), ring(7.9, 0.6, 0.2)], c, SATIN, true);
    m.skin([ring(5, 2.8, 2.5), ring(5.7, 2.76, 2.44)], '#2a1a10', SATIN);
  },
};
const GLASSES = {
  nada: () => () => {},
  escuros: () => shades,
  grau: () => (m) => {
    for (const s of [-1, 1]) {
      cord(m, Array.from({ length: 13 }, (_, i) => faceAt(s * (0.44 + Math.cos((i / 12) * TAU) * 0.29), 0.09 + Math.sin((i / 12) * TAU) * 0.17, 0.46)), 0.11, '#15181f', PAINT, 5);
      cord(m, [faceAt(s * 0.74, 0.13, 0.42), faceAt(s * 1.2, 0.15, 0.3), faceAt(s * 1.6, 0.14, 0.3)], 0.1, '#15181f', PAINT, 5);
    }
    cord(m, [faceAt(-0.15, 0.14, 0.42), faceAt(0, 0.18, 0.4), faceAt(0.15, 0.14, 0.42)], 0.1, '#15181f', PAINT, 5);
  },
  lenco: (c) => (m) => {
    cover(m, (w, v) => ramp(0.02, -0.08, v + 0.1 - 0.12 * bell(w, 0, 0.3)) * ramp(2.2, 1.9, w), 0.3, c);
    for (let i = 0; i < 9; i++) m.ball(...faceAt((i - 4) * 0.26, i % 2 ? -0.42 : -0.72, 0.36), 0.14, '#ffffff', MATTE, 6);
    turn(m, [[-2.6, 1.1, 0.2, 0.3], [-1.6, 1.2, 0.9, 1.4], [-0.4, 0.9, 1.3, 1.9], [0.6, 0.5, 1.2, 1.7]], c, { n: 12, fold: 0.06 });
  },
};

/* ---------- roupas ---------- */
const NARROW = CHEST.map(([y, x, rx, rz]) => [y, x + bell(y, 6.2, 1.5) * 0.18, rx * (0.95 - 0.08 * bell(y, 3, 1.6)), rz * (0.91 - 0.1 * bell(y, 3.2, 1.6))]);
/* casaco aberto na frente: "gap" diz a largura da abertura em cada altura */
function coat(m, rows, col, gap, mat = SATIN) {
  const n = 32,
    pow = (v) => Math.sign(v) * Math.abs(v) ** 0.86,
    rings = curve(grow(rows, 0.32, 0.3), 2).map(([y, x, rx, rz]) =>
      Array.from({ length: n }, (_, j) => {
        const open = gap(y),
          a = lerp(open, TAU - open, j / (n - 1));
        return [x + pow(Math.cos(a)) * rx, y, pow(Math.sin(a)) * rz];
      }),
    );
  m.skin(rings, col, mat, false, [0, 5, 0]);
  return [rings.map((r) => r[0]), rings.map((r) => r[n - 1])];
}
const neckRing = (m, col, r, y = 9.5) => cord(m, Array.from({ length: 15 }, (_, i) => [-0.35 + Math.cos((i / 14) * TAU) * 1.65, y - Math.cos((i / 14) * TAU) * 0.6, Math.sin((i / 14) * TAU) * 1.8]), r, col, SATIN, 7);
const TOPS = {
  moletom: (c) => ({ shirt: c, wear: hoodie(mix(c, '#000000', 0.07), mix(c, '#000000', 0.18), false) }),
  jaqueta: (c, rows) => ({
    shirt: '#e9e6df',
    sleeve: c,
    wear: (m) => {
      const sides = coat(m, rows, c, (y) => 0.32 + 0.3 * ramp(5, 9.4, y));
      sides.forEach((p, k) => {
        cord(m, p.filter((_, i) => i % 2 === 0), 0.2, '#c9ced8', PAINT, 5);
        const s = k ? -1 : 1;
        for (const y of [3.4, 4.6, 5.8]) cord(m, [[2.3, y, s * 1.4], [2.35, y - 0.12, s * 1.9], [1.9, y, s * 2.5]], 0.1, mix(c, '#000000', 0.25), SATIN, 5);
        m.box(2.45, 6.9, s * 1.9, 0.3, 0.2, 1.3, '#c9ced8', PAINT);
        m.box(2.2, 2.6, s * 1.9, 0.3, 0.2, 1.3, '#c9ced8', PAINT);
      });
      cord(m, Array.from({ length: 15 }, (_, i) => {
        const a = 0.75 + (i / 14) * (TAU - 1.5);
        return [-0.35 + Math.cos(a) * 1.7, 9.55 - Math.cos(a) * 0.5, Math.sin(a) * 1.85];
      }), 0.55, mix(c, '#ffffff', 0.08), SATIN, 7);
      turn(m, [[0.2, 0, 2.1, 2.7], [0.3, 0, 2.46, 3.08], [1.6, 0, 2.46, 3.08], [1.75, 0, 2.05, 2.7]], mix(c, '#000000', 0.3), { n: 20, sq: 0.86, mat: SATIN });
    },
  }),
  camiseta: (c, rows) => ({
    shirt: c,
    bare: true,
    wear: (m) => {
      neckRing(m, mix(c, '#000000', 0.2), 0.24, 9.55);
      /* estampa: raio */
      const x = Math.max(...rows.map((r) => r[1] + r[2])) + 0.02;
      m.loft([[[x, 8, -0.2], [x, 6, -1.3], [x, 6, 0.1]], [[x + 0.12, 8, -0.2], [x + 0.12, 6, -1.3], [x + 0.12, 6, 0.1]]], '#ffffff', MATTE);
      m.loft([[[x, 6.4, -0.1], [x, 6.4, 1.3], [x, 4.2, 0.2]], [[x + 0.12, 6.4, -0.1], [x + 0.12, 6.4, 1.3], [x + 0.12, 4.2, 0.2]]], '#ffffff', MATTE);
    },
  }),
  listrada: (c, rows) => ({
    shirt: '#f4f5f7',
    sleeve: c,
    bare: true,
    wear: (m) => {
      for (let i = 0; i < 5; i++) {
        const y = 1.8 + i * 1.5,
          at = (q) => curve(rows, 6).reduce((b, r) => (Math.abs(r[0] - q) < Math.abs(b[0] - q) ? r : b));
        turn(m, [y, y + 0.05, y + 0.7, y + 0.75].map((q, k) => [q, at(q)[1], at(q)[2] + (k % 3 ? 0.17 : 0), at(q)[3] + (k % 3 ? 0.17 : 0)]), c, { n: 22, sq: 0.86, k: 1 });
      }
      neckRing(m, c, 0.3, 9.5);
    },
  }),
  florida: (c, rows) => ({
    shirt: c,
    bare: true,
    wear: (m) => {
      const R = curve(rows, 3);
      for (let i = 0; i < 34; i++) {
        const r = R[Math.floor(lerp(2, R.length - 5, hash(i, 5)))],
          a = hash(i, 6) * TAU,
          x = r[1] + Math.cos(a) * r[2],
          z = Math.sin(a) * r[3],
          col = ['#ffffff', '#ffd23f', '#ff8a5c', '#7fe0c0'][i % 4];
        for (let k = 0; k < 4; k++) m.ball(x, r[0] + Math.sin(k * 1.57) * 0.36, z + Math.cos(k * 1.57) * 0.36 * Math.abs(Math.cos(a)), 0.27, col, MATTE, 6);
        m.ball(x + Math.cos(a) * 0.14, r[0], z + Math.sin(a) * 0.14, 0.2, '#e2631a', MATTE, 6);
      }
      for (const s of [-1, 1]) m.loft([[[2, 9, s * 0.2], [2.4, 7.6, s * 0.4], [1.9, 8.4, s * 1.8]], [[2.2, 9.1, s * 0.2], [2.6, 7.6, s * 0.4], [2.1, 8.5, s * 1.85]]], mix(c, '#ffffff', 0.15), MATTE);
      for (const y of [2.6, 4.2, 5.8]) m.ball(2.5, y, 0, 0.17, '#ffffff', SATIN, 7);
    },
  }),
  terno: (c, rows) => ({
    shirt: '#f4f5f7',
    sleeve: c,
    wear: (m) => {
      const sides = coat(m, rows, c, (y) => 0.05 + 0.66 * ramp(3.4, 8.8, y), MATTE);
      sides.forEach((p, k) => {
        const s = k ? -1 : 1;
        m.loft([[[2.35, 8.9, s * 1.1], [2.72, 4, s * 0.15], [2.6, 6.9, s * 2.4]], [[2.55, 9, s * 1.1], [2.95, 4, s * 0.15], [2.85, 7, s * 2.45]]], mix(c, '#ffffff', 0.12), SATIN);
        m.loft([[[1.5, 9.7, s * 0.1], [1.95, 8.5, s * 0.15], [1.4, 9, s * 1.3]], [[1.7, 9.8, s * 0.1], [2.15, 8.5, s * 0.15], [1.6, 9.1, s * 1.35]]], '#ffffff', SATIN);
      });
      m.loft([[[2.1, 8.7, -0.35], [2.1, 8.7, 0.35], [2.35, 8.7, 0]], [[2.5, 5, -0.6], [2.5, 5, 0.6], [2.75, 5, 0]], [[2.55, 4.2, -0.05], [2.55, 4.2, 0.05], [2.6, 4.2, 0]]], '#c4261c', SATIN);
      for (const y of [2.2, 3.4]) m.ball(2.62, y, 0.15, 0.2, '#15181f', SATIN, 7);
      m.box(2.5, 6.5, 2.05, 0.2, 0.55, 1, '#ffffff');
    },
  }),
};
const LEGS = {
  jeans: (c) => ({
    thigh: thighMesh(c, (m) => {
      const seam = mix(c, '#ffffff', 0.35);
      cord(m, [[0.1, 0.4, 1.5], [0.05, -3, 1.6], [0.1, -6.4, 1.3]], 0.07, seam, MATTE, 4);
      cord(m, [[1.6, 0.6, 0.2], [1.75, -0.7, 0.75], [1.35, -1.1, 1.25]], 0.08, seam, MATTE, 4);
      m.box(-1.95, -1.9, 0.2, 0.3, 1.8, 1.7, mix(c, '#000000', 0.12), MATTE);
    }),
    shin: c,
  }),
  cargo: (c) => ({
    thigh: thighMesh(c, (m) => {
      m.box(0.1, -4.9, 1.6, 2.1, 2.5, 0.8, mix(c, '#000000', 0.1), MATTE, 0.96);
      m.box(0.1, -2.7, 1.68, 2.25, 0.7, 0.85, mix(c, '#ffffff', 0.1), MATTE);
      m.ball(0.1, -2.5, 2.15, 0.16, '#c9ced8', PAINT, 6);
      m.ball(0.9, -6.2, 0, 0.95, mix(c, '#000000', 0.2), MATTE, 9, 1.2, 0.8);
    }),
    shin: c,
  }),
  bermuda: (c) => ({
    thigh: thighMesh(c, (m) => {
      turn(m, [[-4.2, 0.03, 1.5, 1.4], [-6, 0.1, 1.72, 1.62], [-6.9, 0.1, 1.74, 1.64], [-6.95, 0.1, 1.3, 1.25]], c, { fold: 0.03 });
      cord(m, [[0.1, 0.4, 1.42], [0.05, -3, 1.48], [0.1, -6.6, 1.62]], 0.13, '#ffffff', MATTE, 5);
    }),
    shin: null,
  }),
};
const heroParts = new Map();
/* debaixo do chapéu o cabelo fica baixo */
const UNDER = {
  longo: (c) => (m) => HAIRS.longo(c, 0.1)(m),
  dreads: (c) => (m) => HAIRS.dreads(c, 0.1)(m),
};
const part_ = (key, build) => {
  if (!heroParts.has(key)) heroParts.set(key, build());
  return heroParts.get(key);
};
function heroPerson(look = heroLook()) {
  const L = look,
    rows = L.corpo === 'b' ? NARROW : CHEST,
    top = () => TOPS[L.roupa](L.corRoupa, rows),
    plain = part_(['t', L.roupa, L.corRoupa, L.corpo].join(), top),
    legs = part_(['l', L.calca, L.corCalca].join(), () => LEGS[L.calca](L.corCalca)),
    under = L.chapeu === 'nada' || L.cabelo === 'careca' ? HAIRS[L.cabelo] : UNDER[L.cabelo] || HAIRS.raspado,
    /* cabelo colorido não pinta a barba */
    dyed = ['#2f6bff', '#ff4fa0', '#39c26a'].includes(L.corCabelo) ? '#23150d' : L.corCabelo;
  return {
    torso: part_(['torso', L.roupa, L.corRoupa, L.corCalca, L.corpo].join(), () => torsoMesh(plain.shirt, L.corCalca, '#12141a', wearAll(plain.wear, moneyPack), rows)),
    head: part_(['head', L.pele, L.olhos, L.barba, L.cabelo, L.corCabelo, L.chapeu, L.corChapeu, L.oculos, L.corpo].join(), () =>
      headMesh(L.pele, wearAll(under(L.corCabelo), BEARDS[L.barba](dyed), HATS[L.chapeu](L.corChapeu), GLASSES[L.oculos](L.corChapeu === '#20232c' ? '#c4261c' : L.corChapeu)), { eyes: L.olhos, brow: mix(dyed, '#120b07', 0.4), lips: L.corpo === 'b' ? 0.75 : 0.4, lashes: L.corpo === 'b' }),
    ),
    upper: part_(['upper', plain.sleeve || plain.shirt].join(), () => upperArm(plain.sleeve || plain.shirt)),
    fore: part_(['fore', plain.sleeve || plain.shirt, L.pele, Boolean(plain.bare)].join(), () => foreArm(plain.sleeve || plain.shirt, L.pele, { bare: plain.bare, watch: '#15181f' })),
    thigh: legs.thigh,
    shin: part_(['shin', legs.shin || L.pele + 'p', L.pes, L.corPes].join(), () =>
      shinMesh(legs.shin || L.pele, L.pes === 'bota' ? { short: !legs.shin, shoes: L.corPes, sole: '#12141a', boot: true } : { short: !legs.shin, shoes: L.corPes, sole: L.corPes === '#e9e6df' ? '#d8372a' : '#f4f3ef', toe: '#f4f3ef', lace: L.corPes === '#e9e6df' ? '#d8372a' : '#f4f3ef' }),
    ),
  };
}

/* ---------- aparência, na loja ---------- */
let heroTab = 'Rosto',
  heroYaw = 0.62;
/* com a moto escolhida, quem aparece para editar é o Zé Nocaute */
const zeTime = () => save.car === 'moto';
function drawHero(pic) {
  if (zeTime()) return drawZe(pic);
  const close = heroTab === 'Rosto' || heroTab === 'Cabelo' || heroTab === 'Cabeça',
    h = HOLD[bodyLevel('arma')],
    q = h && !close ? { ...POSES.aim, ...h.arms } : POSES.idle,
    shot = portrait(() => putHero(0, close ? -62 : -8.2, 0, heroYaw, q, { s: close ? 2.62 : 1.12, ...(close ? {} : heroGear(Boolean(h))) }), 288, 300),
    g_ = pic.getContext('2d');
  g_.clearRect(0, 0, 576, 600);
  g_.drawImage(shot, 0, 0, 576, 600);
}
function drawZe(pic) {
  const close = heroTab === 'Rosto' || heroTab === 'Cabelo',
    shot = portrait(() => putZe(0, close ? -65 : -8.2, 0, heroYaw, close ? POSES.idle : POSES.guardUp, { s: close ? 2.5 : 1.05 }), 288, 300),
    g_ = pic.getContext('2d');
  g_.clearRect(0, 0, 576, 600);
  g_.drawImage(shot, 0, 0, 576, 600);
}
function renderHero(list, el) {
  const ze = zeTime(),
    groups = ze ? ZE_LOOK : HERO;
  if (!groups[heroTab]) heroTab = 'Rosto';
  const stage = el('div', 'stage hero', null, list),
    pic = el('canvas', 'tall', null, stage),
    look = ze ? zeLook() : heroLook();
  pic.width = 576;
  pic.height = 600;
  drawHero(pic);
  el('div', 'name', ze ? 'Zé Nocaute · arraste para girar' : 'Arraste para girar', stage);
  let from = null,
    busy = false;
  pic.addEventListener('pointerdown', (e) => {
    from = e.clientX;
    pic.setPointerCapture(e.pointerId);
  });
  pic.addEventListener('pointermove', (e) => {
    if (from === null || busy) return;
    heroYaw -= (e.clientX - from) * 0.013;
    from = e.clientX;
    busy = true;
    requestAnimationFrame(() => {
      drawHero(pic);
      busy = false;
    });
  });
  for (const ev of ['pointerup', 'pointercancel']) pic.addEventListener(ev, () => (from = null));
  const box = el('div', 'item look', null, list),
    tabs = el('div', 'chips', null, box);
  for (const name in groups) {
    const b = el('button', 'chip', name, tabs);
    b.setAttribute('aria-pressed', String(name === heroTab));
    b.onclick = () => {
      heroTab = name;
      renderShop();
    };
  }
  for (const [k, { title, list: options }] of Object.entries(groups[heroTab])) {
    const now = options.find((o) => o.id === look[k]);
    el('div', 'info pick', title + ': ' + now.name, box);
    const row = el('div', options[0].col ? 'swatches' : 'chips', null, box);
    for (const o of options) {
      const b = el('button', o.col ? 'swatch' : 'chip', o.col ? null : o.name, row);
      if (o.col) b.style.background = o.col;
      b.setAttribute('aria-label', title + ' ' + o.name);
      b.setAttribute('aria-pressed', String(o.id === look[k]));
      b.onclick = () => {
        save[ze ? 'ze' : 'hero'] = { ...look, [k]: o.id };
        persist();
        renderShop();
      };
    }
  }
}
