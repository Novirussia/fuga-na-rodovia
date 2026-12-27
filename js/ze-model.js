/* ---------- Zé Nocaute e a moto de entrega ----------
   Forma medida nos desenhos e vestida com a própria imagem (img/moto.webp). O mapa (img/moto-mapa.png) diz o que é
   colete, pele, bermuda, tinta... e cada parte pode trocar de cor sem perder o traço */
const ZE_LOOK = {
  Rosto: {
    pele: { title: 'Pele', list: palette_([['#b77d55', 'Original'], ['#f2c9a5', 'Clara'], ['#d9986e', 'Bege'], ['#8a5a3a', 'Marrom'], ['#5a3826', 'Escura']]) },
    barba: { title: 'Barba', list: lookList({ cheia: 'Cheia', nada: 'Sem barba' }) },
    corBarba: { title: 'Cor da barba', list: palette_([['#3a2a22', 'Original'], ['#17110d', 'Preta'], ['#7a4a22', 'Mel'], ['#c79a4a', 'Loira'], ['#a8431c', 'Ruiva'], ['#a9aeb6', 'Grisalha']]) },
    oculos: { title: 'Óculos', list: lookList({ nada: 'Nenhum', escuros: 'Escuros' }) },
  },
  Cabelo: {
    cabelo: { title: 'Corte', list: lookList({ moicano: 'Moicano', careca: 'Careca', bone: 'Boné', bandana: 'Bandana' }) },
    corCabelo: { title: 'Cor', list: palette_([['#ecdca4', 'Original'], ['#17110d', 'Preto'], ['#7a4a22', 'Castanho'], ['#e0451c', 'Ruivo'], ['#d8372a', 'Vermelho'], ['#2f6bff', 'Azul'], ['#ff4fa0', 'Rosa'], ['#39c26a', 'Verde'], ['#9a4dff', 'Roxo'], ['#f4f5f7', 'Branco']]) },
  },
  Roupa: {
    colete: { title: 'Colete', list: palette_([['#d23c37', 'Original'], ['#ff7a14', 'Laranja'], ['#f0c04a', 'Amarelo'], ['#1f8a4c', 'Verde'], ['#1f5fe0', 'Azul'], ['#7a3cff', 'Roxo'], ['#ff5fa8', 'Rosa'], ['#2a2d36', 'Preto'], ['#e9e6df', 'Branco']]) },
    regata: { title: 'Regata', list: palette_([['#e8be4f', 'Original'], ['#e9e6df', 'Branca'], ['#2a2d36', 'Preta'], ['#c4261c', 'Vermelha'], ['#1f8a4c', 'Verde'], ['#1f5fe0', 'Azul'], ['#ff5fa8', 'Rosa']]) },
    luvas: { title: 'Luvas de boxe', list: palette_([['#3f8a54', 'Original'], ['#c4261c', 'Vermelhas'], ['#1f5fe0', 'Azuis'], ['#e0a100', 'Douradas'], ['#2a2d36', 'Pretas'], ['#ff5fa8', 'Rosas']]) },
  },
  Pernas: {
    bermuda: { title: 'Bermuda', list: palette_([['#434f60', 'Original'], ['#23262d', 'Preta'], ['#8a7348', 'Cáqui'], ['#4b5a36', 'Verde'], ['#7a2320', 'Vinho'], ['#d9d5ca', 'Branca'], ['#2f62c4', 'Azul']]) },
    tenis: { title: 'Tênis', list: palette_([['#c83a38', 'Original'], ['#e9e6df', 'Branco'], ['#23262d', 'Preto'], ['#1f5fe0', 'Azul'], ['#f0c04a', 'Amarelo'], ['#1f8a4c', 'Verde']]) },
  },
};
const ZE_BASE = Object.fromEntries(Object.values(ZE_LOOK).flatMap((g) => Object.entries(g).map(([k, o]) => [k, o.list[0].id])));
function zeLook() {
  const mine = save.ze || {},
    out = {};
  for (const g of Object.values(ZE_LOOK)) for (const k in g) out[k] = g[k].list.some((o) => o.id === mine[k]) ? mine[k] : ZE_BASE[k];
  return out;
}

/* ---------- troca de cores na imagem ---------- */
const zeSheet = { raw: null, map: null, mid: [], key: null, moto: {} };
const zeReady = Promise.all(['motoSkin', 'motoMap'].map((id) => new Promise((ok) => ($(id).complete && $(id).naturalWidth ? ok() : $(id).addEventListener('load', ok))))).then(() => {
  const read = (id) => {
    const c = document.createElement('canvas');
    c.width = $(id).naturalWidth;
    c.height = $(id).naturalHeight;
    const x = c.getContext('2d', { willReadFrequently: true });
    x.drawImage($(id), 0, 0);
    return x.getImageData(0, 0, c.width, c.height);
  };
  zeSheet.raw = read('motoSkin');
  const m = read('motoMap').data;
  zeSheet.map = new Uint8Array(m.length / 4).map((_, i) => Math.round(m[i * 4] / 20));
  /* claridade média de cada parte: a cor nova mantém sombra, dobra e contorno */
  const sum = new Float64Array(12),
    n = new Float64Array(12),
    px = zeSheet.raw.data;
  zeSheet.map.forEach((k, i) => {
    if (!k) return;
    sum[k] += Math.max(px[i * 4], px[i * 4 + 1], px[i * 4 + 2]);
    n[k]++;
  });
  zeSheet.mid = [...sum].map((v, k) => v / (n[k] || 1));
  sheets.moto = texture(zeSheet.raw, gl.CLAMP_TO_EDGE);
  zeSheet.key = '';
  if (typeof renderHome === 'function' && state === 'menu') {
    photos.clear();
    renderHome();
    if (!$('shop').hidden) renderShop();
  }
});
function dressSheet(moto = zeSheet.moto) {
  zeSheet.moto = moto;
  if (!zeSheet.raw) return;
  const L = zeLook(),
    pick = (k) => (L[k] === ZE_BASE[k] ? null : L[k]),
    bald = L.cabelo !== 'moicano',
    skin = L.pele,
    want = [null, pick('colete'), pick('regata'), pick('bermuda'), pick('luvas'), pick('tenis'), pick('pele'), bald ? skin : pick('corCabelo'), L.barba === 'nada' ? skin : pick('corBarba'), lookColor('cor', moto.cor), lookColor('faixa', moto.faixa), lookColor('roda', moto.roda)],
    key = want.join();
  if (key === zeSheet.key || (!zeSheet.key && !want.some(Boolean))) return;
  zeSheet.key = key;
  const out = new ImageData(new Uint8ClampedArray(zeSheet.raw.data), zeSheet.raw.width, zeSheet.raw.height),
    d = out.data,
    to = want.map((c) => c && rgb(c).map((v) => v * 255));
  zeSheet.map.forEach((k, i) => {
    const c = to[k];
    if (!c) return;
    const j = i * 4,
      shaved = (k === 8 && L.barba === 'nada') || (k === 7 && bald),
      q = Math.max(d[j], d[j + 1], d[j + 2]) / zeSheet.mid[k],
      t = shaved ? 0.9 + clamp(q - 1, -0.6, 0.6) * 0.12 : q;
    for (let e = 0; e < 3; e++) d[j + e] = t <= 1 ? c[e] * t : c[e] + (255 - c[e]) * Math.min(1, (t - 1) * 0.6);
  });
  gl.activeTexture(gl.TEXTURE2);
  gl.bindTexture(gl.TEXTURE_2D, sheets.moto);
  gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, out);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.bindTexture(gl.TEXTURE_2D, skinTex);
  gl.activeTexture(gl.TEXTURE0);
}

/* ---------- modelos ---------- */
const ZE = (() => {
  const W = 1590,
    H = 600,
    { at, arc, pow } = AGENTS.kit,
    uv = (name, px, py) => {
      const [x, y, u, v] = ZE_DATA.at[name];
      return [(px - x + u) / W, (py - y + v) / H, 0];
    },
    sheet = (build) => Object.assign(new Mesh(build), { sheet: 'moto' });
  /* --- Zé --- */
  const K = 0.0472,
    flip = (px) => 857 - px,
    skinAt = (t = 0.5) => uv('armf', lerp(43, 52, t), 68 + t * 8);
  /* membro medido no desenho: cada linha é [altura, contorno de fora, contorno de dentro, fundo da frente, fundo de trás].
     A imagem inteira do músculo veste a peça, da frente e de costas */
  const muscle = (m, rows, y0, mid, front, back, k = 2, n = 14) => {
    const R = curve(rows, k);
    for (const [a0, a1, paint] of [[-Math.PI / 2, Math.PI / 2, front], [Math.PI / 2, Math.PI * 1.5, back]]) {
      const cols = arc(a0, a1, n);
      m.skin(
        R.map(([y, x0, x1, df, db]) => cols.map((a) => {
          const c = pow(Math.cos(a), 0.94),
            px = (x0 + x1) / 2 - pow(Math.sin(a), 0.94) * Math.max(0.2, (x1 - x0) / 2);
          return [c * Math.max(0.2, c > 0 ? df : db) * K, (y0 - y) * K, (mid(y) - px) * K];
        })),
        (i, j) => {
          const [y, x0, x1] = R[i],
            h = Math.max(0, (x1 - x0) / 2 - 3);
          return paint((x0 + x1) / 2 - Math.sin(cols[j]) * h, y);
        },
        2.012,
        false,
        [0, (y0 - (R[0][0] + R[R.length - 1][0]) / 2) * K, 0],
      );
    }
  };
  /* ponta arredondada, para a junta dobrar sem abrir fresta */
  const cap = (row, dir, r = 17) => [0.5, 0.8, 0.95, 1].map((t) => {
    const [y, a, b, f, k] = row,
      q = Math.sqrt(1 - t * t),
      c = (a + b) / 2;
    return [y + dir * r * t, c + (a - c) * q, c + (b - c) * q, f * q, k * q];
  });
  const ELB = 122,
    L1 = 88,
    L2 = 58,
    /* no topo do ombro a cor vem de um pouco abaixo, longe do contorno preto */
    onArm = (n) => (x, y) => { const t = ramp(34, 10, y); return uv(n, lerp(x, 45, t * 0.8), lerp(y, 27, t)); },
    armF = onArm('armf'),
    armB = onArm('armb'),
    ARM = [[9, 47, 50, 2, 2], [11, 43, 51, 9, 9], [15, 39, 52, 15, 15], [22, 34, 54, 20, 20], [30, 31, 57, 23, 22], [40, 29, 60, 24, 22], [50, 29.5, 61, 23, 22], [60, 31.5, 63, 22, 23], [70, 30, 65, 23.5, 23], [82, 29, 67, 25, 22], [94, 28.5, 67, 24, 20], [104, 28, 65, 21, 19], [113, 27, 64, 19, 19.5], [122, 25, 63, 18.5, 20], [132, 23, 62.5, 19, 20], [142, 23, 61, 19, 18.5], [152, 24.5, 58, 17.5, 16.5], [162, 25.5, 55.5, 16, 15], [167, 26, 54.5, 15.5, 14.5], [168.5, 25.5, 55, 16.4, 15.4], [180, 27, 54, 15, 14], [190, 28, 54, 13.5, 13]],
    armRow = (y) => [y, ...[1, 2, 3, 4].map((c) => at(ARM, y, c))];
  const upper = sheet((m) => muscle(m, [...ARM.filter((r) => r[0] < ELB), armRow(ELB), ...cap(armRow(ELB), 1)], 34, () => 42, armF, armB, 3));
  const fore = sheet((m) => {
    muscle(m, [...cap(armRow(ELB), -1).reverse(), armRow(ELB), ...ARM.filter((r) => r[0] > ELB)], ELB, () => 42, armF, armB, 3);
    /* mão fechada: palma enfaixada, quatro dedos dobrados e polegar por cima */
    const y0 = -(L2 + 6) * K,
      palm = [[0.1, 0.52, 0.4], [-0.25, 0.66, 0.5], [-0.75, 0.82, 0.58], [-1.15, 0.86, 0.6], [-1.42, 0.8, 0.56], [-1.6, 0.5, 0.36], [-1.64, 0.05, 0.05]];
    m.skin(curve(palm.map(([y, a, b]) => [y + y0, a, b]), 2).map(([y, a, b]) => arc(0, TAU, 18).slice(0, 18).map((t) => [pow(Math.cos(t), 0.8) * a, y, pow(Math.sin(t), 0.8) * b])), (i, j) => uv('armf', 42 + Math.cos((j / 18) * TAU) * 9, 178 + i * 2.2), 2.01);
    for (let f = 0; f < 4; f++) {
      const x = 0.62 - f * 0.41,
        r = [0.23, 0.245, 0.235, 0.205][f],
        k = [0, -0.06, -0.03, 0.06][f],
        path = curve([[x, y0 - 1.25 + k, 0.36], [x, y0 - 1.68 + k, 0.2], [x, y0 - 1.86 + k, -0.18], [x, y0 - 1.62 + k, -0.52], [x * 0.98, y0 - 1.2 + k, -0.6], [x * 0.96, y0 - 0.98 + k, -0.4]], 3);
      m.skin(path.map((p, i) => {
        const q = path[Math.min(i + 1, path.length - 1)],
          o = path[Math.max(i - 1, 0)],
          d = unit(sub3(q, o)),
          v = unit(cross(d, [1, 0, 0])),
          w = r * (i && i < path.length - 1 ? 1 : 0.6);
        return arc(0, TAU, 9).slice(0, 9).map((t) => [p[0] + Math.cos(t) * w, p[1] + v[1] * Math.sin(t) * w, p[2] + v[2] * Math.sin(t) * w]);
      }), (i) => skinAt(0.3 + 0.4 * Math.sin(i)), 2.03, true);
    }
    const th = curve([[0.62, y0 - 0.35, -0.15], [1.02, y0 - 0.72, -0.42], [0.9, y0 - 1.15, -0.78], [0.42, y0 - 1.35, -0.86]], 3);
    m.skin(th.map((p, i) => {
      const d = unit(sub3(th[Math.min(i + 1, th.length - 1)], th[Math.max(i - 1, 0)])),
        u = unit(cross(d, [0, 0, 1])),
        v = cross(d, u),
        w = 0.27 * (i < th.length - 1 ? 1 : 0.55);
      return arc(0, TAU, 9).slice(0, 9).map((t) => p.map((c, e) => c + u[e] * Math.cos(t) * w + v[e] * Math.sin(t) * w));
    }), (i) => skinAt(0.3 + 0.4 * Math.sin(i)), 2.03, true);
  });
  const legF = (x, y) => uv('zfront', x, y),
    legB = (x, y) => uv('zback', flip(x), y),
    /* contorno de frente e de lado, linha por linha */
    LEG = (() => {
      const read = (n) => Array.from({ length: ZE_DATA.moto[n].length / 3 }, (_, i) => ZE_DATA.moto[n].slice(i * 3, i * 3 + 3)),
        side = read('pernal');
      return read('pernaf').filter(([y]) => y < 610).map(([y, a, b]) => [y, a, Math.min(b, 182), Math.max(5, lerp(440, 450, clamp((y - 528) / 80, 0, 1)) - at(side, y, 1)), at(side, y, 2) - lerp(440, 450, clamp((y - 528) / 80, 0, 1))]);
    })(),
    legRow = (y) => [y, ...[1, 2, 3, 4].map((c) => at(LEG, y, c))],
    axis = (y) => (y < 528 ? lerp(150, 136, (y - 405) / 123) : lerp(136, 129.5, (y - 528) / 80));
  const thigh = sheet((m) => muscle(m, [[388, 135, 165, 18, 16], ...LEG.filter(([y]) => y < 528), legRow(528), ...cap(legRow(528), 1, 20)], 405, axis, legF, legB, 2)),
    shin = sheet((m) => {
      muscle(m, [...cap(legRow(528), -1, 20).reverse(), legRow(528), ...LEG.filter(([y]) => y > 528), [618, 115, 144, 15, 16], [634, 116, 143, 14, 15]], 528, axis, legF, legB, 2);
      const shoe = [[379, 661, 668], [383, 655, 672], [392, 648, 675], [404, 641, 676], [415, 630, 676], [424, 619, 676], [434, 613, 676], [450, 612, 676], [466, 613, 676], [474, 622, 672]],
        wide = [[379, 6], [386, 16], [400, 21], [420, 21], [440, 19], [464, 18], [474, 11]];
      m.skin(
        shoe.map(([px, a, b]) => arc(0, TAU, 16).slice(0, 16).map((t) => [(452 - px) * K, (528 - lerp(a, b, 0.5 - pow(Math.sin(t), 0.7) / 2)) * K, pow(Math.cos(t), 0.7) * at(wide, px) * K])),
        (i, j) => {
          const [px, a, b] = shoe[i];
          return uv('zshoe', clamp(px, 386, 468), lerp(a, b, 0.5 - pow(Math.sin((j / 16) * TAU), 0.7) * 0.28));
        },
        2.03,
        true,
      );
    });
  const torso = sheet((m) => {
    const wide = [[196, 25], [201, 30], [206, 41], [211, 53], [216, 61], [222, 66], [232, 68], [300, 67], [340, 66], [385, 70], [398, 69]],
      front = [[196, 14], [206, 20], [220, 34], [236, 44], [256, 53], [285, 57], [330, 58], [370, 60], [398, 58]],
      back = [[196, 36], [212, 44], [228, 50], [256, 52], [300, 49], [345, 46], [370, 49], [398, 47]],
      ys = [196, 200, 204, 207, 210, 213, 217, 221, 226, 233, 240, 248, 256, 264, 272, 281, 290, 300, 310, 320, 330, 340, 350, 360, 370, 379, 386, 392, 398];
    const side = (rows, f, b, wd, r = 0.94) => {
      for (const [name, a0, a1] of [['zfront', -Math.PI / 2, Math.PI / 2], ['zback', Math.PI / 2, Math.PI * 1.5]]) {
        const cols = arc(a0, a1, 24);
        m.skin(
          rows.map((y) => cols.map((a) => [pow(Math.cos(a), 0.82) * at(Math.cos(a) > 0 ? f : b, y) * K, (405 - y) * K, pow(Math.sin(a), 0.82) * at(wd, y) * K])),
          (i, j) => {
            const x = 185 - pow(Math.sin(cols[j]), 0.82) * at(wd, rows[i]) * r;
            const y = rows[i] - (name === 'zback' ? 8 * ramp(262, 300, rows[i]) * ramp(392, 345, rows[i]) : 0); // a faixa refletiva encontra a da frente
            return uv(name, name === 'zfront' ? x : flip(x), clamp(y, 199, 436));
          },
          2.015,
          false,
          [0, 4, 0],
        );
      }
    };
    /* quadril da bermuda por baixo do colete */
    side([384, 400, 418, 434, 446], [[384, 50], [418, 48], [434, 44], [446, 26]], [[384, 42], [418, 40], [446, 24]], [[384, 64], [418, 68], [434, 69], [446, 48]]);
    side(ys, front, back, wide);
    /* luvas penduradas no peito */
    for (const s of [-1, 1]) {
      const cx = 185 + s * 38.5;
      for (const [y, w, h, z] of [[250, 14, 11, 58], [286, 23, 31, 64]]) {
        const G = arc(-1, 1, 6);
        m.skin(
          G.map((v) => G.map((u) => {
            const k = Math.sqrt(1 - (u * v) ** 2 / 2),
              r = Math.sqrt(Math.max(0, 1 - Math.min(1, (u * k) ** 2 + (v * k) ** 2)));
            return [(z - 18 + r * 24) * K, (405 - (y + v * h * Math.sqrt(1 - (u * u) / 2))) * K, -(cx + u * w * Math.sqrt(1 - (v * v) / 2) - 185) * K];
          })),
          (i, j) => uv('zfront', cx + G[j] * w * 0.92 * Math.sqrt(1 - G[i] ** 2 / 2), y + G[i] * h * 0.94 * Math.sqrt(1 - G[j] ** 2 / 2)),
          2.08,
          false,
          [0, 4, 0],
        );
      }
    }
  });
  /* --- cabeça --- */
  const top = 117,
    HW = [[top, 0.5], [top + 0.7, 6], [top + 2, 11], [122, 18.5], [127, 24], [133, 28.5], [142, 30], [166, 29.5], [174, 28.5], [182, 27], [190, 24], [197, 19], [203, 14], [207, 24], [214, 25]],
    HF = [[top, 0.5], [top + 0.7, 9], [top + 2, 15], [122, 23], [127, 29], [133, 34], [142, 37], [152, 37], [166, 38], [178, 38.5], [190, 38.5], [198, 36], [203, 27], [207, 17], [214, 16]],
    HB = [[top, 0.5], [top + 0.7, 9], [top + 2, 15], [122, 22], [127, 27], [133, 31], [142, 33], [156, 32], [170, 28], [184, 26], [214, 32]],
    nose = (y) => 7.5 * bell(y, 164, 5) + 3 * bell(y, 156, 6) + 2 * bell(y, 178, 4),
    spot = (y, a) => {
      const c = Math.cos(a);
      return [(c > 0 ? c * at(HF, y) : c * at(HB, y)) + bell(wrap(a), 0, 0.18) * nose(y), Math.sin(a) * at(HW, y)];
    },
    put3 = (y, a, off = 0) => {
      const [x, z] = spot(y, a),
        r = Math.hypot(x, z) || 1;
      return [(x + (x / r) * off) * K, (205 - y) * K, (z + (z / r) * off) * K];
    };
  const face_ = sheet((m) => {
    const ys = [top, top + 0.7, top + 2, 121, 123.5, 126, 129, 133, 137, 141, 145, 149, 152, 155, 158, 161, 164, 167, 170, 173, 176, 179, 183, 187, 191, 195, 198, 200.5, 203, 205, 207, 211, 216],
      paper = {
        zface: (x, z, y) => [1207 - z * 1.84, 99 + (y - 101) * 1.865],
        zhead: (x, z, y) => [432 - x * 0.96, y],
        znape: (x, z, y) => [672 + z * 0.96, y],
      };
    for (const [name, a0, a1, k] of [['zface', -0.85, 0.85, 26], ['zhead', 0.85, 2.2, 12], ['zhead', -2.2, -0.85, 12], ['znape', 2.2, TAU - 2.2, 18]]) {
      const cols = arc(a0, a1, k);
      m.skin(
        ys.map((y) => cols.map((a) => put3(y, a))),
        (i, j) => {
          const [x, z] = spot(ys[i], cols[j]);
          return uv(name, ...paper[name](x, z, clamp(ys[i], name === 'zface' ? 121 : 122, name === 'zface' ? 200 : 206)));
        },
        2.03,
        false,
        [0, 2, 0],
      );
    }
    for (const s of [-1, 1]) {
      const q = arc(0, TAU, 12);
      m.skin([0.2, 0.7, 1].map((r, i) => q.map((t) => [(-3 + Math.cos(t) * 6.5 * r) * K, (205 - 159 + Math.sin(t) * 11 * r) * K, s * (30 + [5, 5, 1][i]) * K])), (i, j) => uv('zface', 1207 - s * 60 + Math.cos(q[j]) * 5 * [0.2, 0.7, 1][i], 203 - Math.sin(q[j]) * 15 * [0.2, 0.7, 1][i]), 2.02, false, [0, 2, 0]);
    }
  });
  const ridge = (off) =>
    Array.from({ length: 17 }, (_, i) => {
      const t = lerp(0.62, 3.55, i / 16), // da testa até a nuca, por cima
        r = lerp(33, 32, i / 16) + off * (0.55 + 0.45 * Math.sin((i / 16) * Math.PI) ** 0.6);
      return [(Math.cos(t) * r * (Math.cos(t) > 0 ? 1.08 : 1) + 1) * K, (205 - 149 + Math.sin(t) * r * 0.98) * K, 0];
    });
  const EXTRA = {
    moicano: (c) => (m) => {
      /* base cheia e fios finos por cima, penteados para trás */
      const a = curve(ridge(-4), 3),
        b = curve(ridge(9), 3);
      m.skin(a.map((p, i) => arc(0, TAU, 10).slice(0, 10).map((t) => {
        const k = 0.5 + 0.5 * Math.cos(t),
          w = Math.sin(t) * (0.52 - 0.3 * k) * (i && i < a.length - 1 ? 1 : 0.2);
        return [lerp(p[0], b[i][0], k), lerp(p[1], b[i][1], k), w];
      })), c, MATTE, true);
      const root = curve(ridge(-1), 4),
        tip = curve(ridge(17), 4);
      for (let i = 0; i < 150; i++) {
        const k = (hash(i, 3) * (root.length - 8)) | 0,
          z = (hash(i, 7) - 0.5) * 1.15,
          h = 0.62 + hash(i, 9) * 0.42,
          p = root[k],
          e = tip[Math.min(root.length - 1, k + 3 + ((hash(i, 5) * 4) | 0))];
        cord(m, [[p[0], p[1], z], [lerp(p[0], e[0], h * 0.55), lerp(p[1], e[1], h * 0.55), z * 1.12], [lerp(p[0], e[0], h), lerp(p[1], e[1], h), z * 0.75]], 0.17, mix(c, i % 3 ? '#ffffff' : '#000000', 0.05 + hash(i, 11) * 0.14), MATTE, 4, 0.03);
      }
    },
    careca: () => () => {},
    bone: (c) => (m) => {
      const ys = [top - 3, top - 2.6, top - 1.8, top - 0.5, 119, 121.5, 124.5, 128, 132, 138];
      m.skin(ys.map((y, i) => arc(0, TAU, 24).slice(0, 24).map((a) => { const p = put3(Math.max(y + 1, top + 0.3), a, i > 2 ? 3.2 : 1.6); return [p[0], (205 - y + 1) * K, p[2]]; })), c, SATIN);
      const brim = (r, y) => arc(-1, 1, 12).map((a) => [Math.cos(a) * (36 + r) * K, (205 - y) * K - Math.sin(a) ** 2 * 0.35, Math.sin(a) * (31 + r * 0.15) * K]);
      m.skin([brim(0, 136), brim(18, 137), brim(30, 139), brim(30, 141), brim(18, 139.5), brim(0, 138)], mix(c, '#000000', 0.25), SATIN, false, [0, 2, 0]);
      m.ball(0, (205 - top + 4) * K, 0, 0.25, mix(c, '#ffffff', 0.3), MATTE, 7);
    },
    bandana: (c) => (m) => {
      const ys = [top - 1.2, top - 1, top - 0.4, 118.5, 120.5, 123, 126, 130, 134, 139];
      m.skin(ys.map((y, i) => arc(0, TAU, 24).slice(0, 24).map((a) => { const p = put3(Math.max(y + 1, top + 0.2), a, i > 2 ? 1.6 : 0.8); return [p[0], (205 - y + 1) * K, p[2]]; })), c, MATTE);
      for (let i = 0; i < 16; i++) m.ball(...put3(lerp(123, 137, hash(i, 2)), i * 2.4, 3), 0.14, '#ffffff', MATTE, 6);
      for (const s of [-1, 1]) cord(m, [[-34 * K, 66 * K, s * 0.1], [-44 * K, 56 * K, s * 0.6], [-46 * K, 36 * K, s * 0.9]], 0.32, c, MATTE, 6, 0.1);
    },
  };
  const hairCache = new Map(),
    hairOf = (L) => {
      const key = L.cabelo + (L.cabelo === 'careca' ? '' : L.corCabelo);
      if (!hairCache.has(key)) hairCache.set(key, new Mesh(EXTRA[L.cabelo](L.corCabelo)));
      return hairCache.get(key);
    };
  const shades_ = new Mesh((m) => {
    for (const s of [-1, 1]) {
      m.skin([[150, 0.13, 0.92], [154, 0.12, 0.96], [159, 0.15, 0.92], [163, 0.27, 0.8]].map(([y, a, b]) => arc(s * a, s * b, 6).map((q) => put3(y, q, 2.4))), '#0b0c10', PAINT, false, [0, 2, 0]);
      cord(m, [put3(151, s * 0.95, 2.4), [6 * K, 54 * K, s * 32 * K], [-2 * K, 53 * K, s * 32 * K]], 0.08, '#101116', SATIN, 5);
    }
    cord(m, [put3(152, -0.14, 3), put3(152, 0.14, 3)], 0.1, '#101116', SATIN, 5);
  });
  const bone = { thigh: 123 * K, shin: 7, torso: 200 * K - 0.35, upper: L1 * K, fore: L2 * K, hip: 12.8, shoulder: 81 * K, arm: 7.88 };
  const person_ = () => {
    const L = zeLook();
    return { torso, upper, fore, thigh, shin, bone, size: 1.05, head: face_, top: [hairOf(L), L.oculos === 'escuros' && shades_].filter(Boolean) };
  };

  /* --- moto --- */
  const Q = 0.0845,
    MX = 262,
    GY = 542,
    X = (px) => (MX - px) * Q,
    Y = (py) => (GY - py) * Q;
  /* corpo fechado a partir da silhueta de lado; "half" diz a meia largura em cada ponto */
  const slab = (m, name, half, gloss = 2.1, n = 9, topped = 0) => {
    const c = ZE_DATA.moto[name],
      cols = [];
    for (let i = 0; i < c.length; i += 3) cols.push(c.slice(i, i + 3));
    const ring = ([px, a, b]) => {
      const one = arc(0, 1, n).map((t) => {
        const y = lerp(a, b, 0.5 - Math.cos(t * Math.PI) / 2),
          e = Math.min(1, Math.min(y - a, b - y) / Math.min(9, (b - a) / 2 + 0.1));
        return [y, half(px, y) * (0.35 + 0.65 * Math.sqrt(Math.max(0, 1 - (1 - e) ** 2)))];
      });
      return [...one, ...[...one].reverse().map(([y, z]) => [y, -z])];
    };
    const R = cols.map(ring),
      N_ = R[0].length,
      pt = (i, j) => [X(cols[i][0]), Y(R[i][j][0]), R[i][j][1] * Q],
      side = (i, j) => {
        const [px, a, b] = cols[i];
        return uv('mside', clamp(px, cols[0][0] + 2, cols[cols.length - 1][0] - 2), clamp(R[i][j][0], a + Math.min(6, (b - a) * 0.2), b - 2));
      };
    if (!topped) return m.skin(R.map((r, i) => r.map((_, j) => pt(i, j))), side, gloss, true);
    /* laterais com a vista de lado; em cima, a vista de cima (tampa do tanque e banco) */
    const inside = [X((cols[0][0] + cols[cols.length - 1][0]) / 2), Y((cols[4][1] + cols[4][2]) / 2), 0],
      mid = cols.map(([px, a, b]) => [X(px), Y(lerp(a, b, 0.5)), 0]);
    const right = Array.from({ length: n + 1 - topped }, (_, j) => j + topped),
      left = right.map((j) => N_ - 1 - j),
      over = [...Array.from({ length: topped + 1 }, (_, j) => N_ - 1 - topped + j), ...Array.from({ length: topped + 1 }, (_, j) => j)];
    for (const set of [right, left]) m.skin(R.map((_, i) => set.map((j) => pt(i, j))), (i, j) => side(i, set[j]), gloss, false, mid[mid.length >> 1]);
    m.skin(R.map((_, i) => over.map((j) => pt(i, j))), (i, j) => uv('mtop', clamp(893 + (cols[i][0] - 51) * 0.9217, 1047, 1180), clamp(380 + R[i][over[j]][1] * 0.88, 346, 414)), gloss, false, mid[mid.length >> 1]);
    m.skin([[...right, ...left.slice().reverse()].map((j) => pt(0, j)), [...right, ...left.slice().reverse()].map(() => mid[0])], '#16171b', MATTE);
    m.skin([[...right, ...left.slice().reverse()].map((j) => pt(cols.length - 1, j)), [...right, ...left.slice().reverse()].map(() => mid[mid.length - 1])], '#16171b', MATTE);
  };
  const sm = (a, b, v) => ramp(a, b, v);
  const bodyHalf = (px, y) => {
    /* tanque largo, banco fino, rabeta estreita e motor no meio */
    const tank = lerp(24, 40, sm(172, 205, px)) * lerp(1, 0.55, sm(262, 305, px)) * lerp(0.72, 1, sm(331, 356, y)),
      seat = lerp(21, 25, sm(300, 360, px)) * lerp(1, 0.62, sm(390, 474, px)),
      upper_ = px < 300 ? tank : seat,
      low = lerp(24, 27, sm(230, 270, px)) * lerp(1, 0.62, sm(300, 350, px)) * lerp(1, 0.6, sm(478, 496, y));
    return lerp(upper_, low, sm(392, 412, y));
  };
  /* baú de cantos arredondados, com tampa saliente */
  const box = (m) => {
    const A = [374, 247],
      B = [466, 237],
      C = [475, 331],
      D_ = [384, 341],
      p = (u, v) => [lerp(lerp(A[0], B[0], u), lerp(D_[0], C[0], u), v), lerp(lerp(A[1], B[1], u), lerp(D_[1], C[1], u), v)],
      rows = [[0, 0.8], [0.012, 0.9], [0.035, 0.965], [0.07, 0.995], [0.15, 1.015], [0.2, 1.015], [0.215, 0.985], [0.5, 0.985], [0.86, 0.985], [0.94, 0.965], [0.98, 0.92], [1, 0.84]],
      n = 13,
      face = (k) => arc(-1, 1, n).map((t) => {
        /* contorno quadrado com quina redonda: cada face é um quarto da volta */
        const a = (t * Math.PI) / 4 + (k * Math.PI) / 2,
          c = Math.cos(a),
          s_ = Math.sin(a),
          r = (Math.abs(c) ** 9 + Math.abs(s_) ** 9) ** (-1 / 9);
        return [c * r, s_ * r];
      }),
      at_ = ([u, w], [v, g]) => {
        const [px, py] = p(0.5 - (u * g) / 2, v);
        return [X(px), Y(py), w * g * 46 * Q];
      },
      inside = [X(425), Y(290), 0];
    for (let k = 0; k < 4; k++) {
      const F_ = face(k);
      m.skin(rows.map((r) => F_.map((q) => at_(q, r))), (i, j) => {
        const [u, w] = F_[j],
          v = clamp(rows[i][0], 0.02, 0.98);
        if (k === 1 || k === 3) return uv('mside', ...p(clamp(0.5 - u / 2, 0.02, 0.98), v));
        if (k === 2) return uv('mback', lerp(749.5, 841.5, clamp(0.5 + w / 2, 0.02, 0.98)), lerp(239, 336, v));
        return uv('mfront', lerp(645, 553, clamp(0.5 + w / 2, 0.03, 0.97)), v < 0.3 ? lerp(241, 270, v / 0.3) : 266);
      }, 2.05, false, inside);
    }
    const lid = [0, 1, 2, 3].flatMap((k) => face(k).slice(0, -1));
    m.skin([1, 0.7, 0.3, 0.01].map((r) => lid.map(([u, w]) => { const q = at_([u * r, w * r], rows[0]); return [q[0], q[1] + (1 - r * r) * 0.35, q[2]]; })), (i, j) => uv('mtop', 1224.5 - lid[j][0] * 37 * [1, 0.7, 0.3, 0.01][i], 380.5 + lid[j][1] * 38 * [1, 0.7, 0.3, 0.01][i]), 2.05);
    m.skin([1, 0.01].map((r) => lid.map(([u, w]) => at_([u * r, w * r], rows[rows.length - 1]))), '#4a1210', MATTE);
  };
  const DK = '#1b1c21',
    CR = '#8d949e',
    rod_ = (m, a, b, r, col, mat = SATIN, n = 12, r2 = r) => m.rod([X(a[0]), Y(a[1]), a[2] * Q], [X(b[0]), Y(b[1]), b[2] * Q], r, col, mat, n, r2);
  const body = sheet((m) => {
    slab(m, 'corpo', bodyHalf, 2.04, 18, 3);
    slab(m, 'balanca', () => 11, 2.05, 5);
    for (const s of [-1, 1]) {
      m.at(0, 0, s * 20 * Q, 1, 0, () => slab(m, 'pedaleira', () => 3, 2.1, 5));
      rod_(m, [362, 392, s * 22], [392, 462, s * 22], 0.55, '#23252b');
      for (let i = 0; i < 8; i++) rod_(m, [365 + i * 2.4, 402 + i * 5.6, s * 22], [366 + i * 2.4, 404.5 + i * 5.6, s * 22], 0.85, '#101115', SATIN, 12);
      rod_(m, [392, 462, s * 20], [404, 474, s * 12], 0.6, CR, PAINT);
      rod_(m, [296, 484, s * 16], [292, 486, s * 52], 0.55, '#15161a');
      rod_(m, [388, 384, s * 26], [402, 344, s * 26], 0.4, DK);
      rod_(m, [402, 344, s * 26], [470, 336, s * 24], 0.42, DK);
      rod_(m, [454, 382, s * 12], [454, 382, s * 36], 0.35, DK);
      m.ball(X(454), Y(382), s * 39 * Q, 0.62, '#ff8a1c', PAINT, 8, 0.8, 1.2);
    }
    /* escapamento do lado direito: curva do motor e ponteira arredondada */
    const pipe = (pts, col, mat) => {
      const path = curve(pts.map(([x, y, z, r]) => [X(x), Y(y), z * Q, r]), 4);
      m.skin(path.map((q, i) => {
        const a = path[Math.min(i + 1, path.length - 1)],
          b = path[Math.max(i - 1, 0)],
          d = unit(sub3(a, b)),
          u = unit(cross(d, [0, 1, 0])),
          v = cross(d, u);
        return arc(0, TAU, 14).slice(0, 14).map((t) => [0, 1, 2].map((e) => q[e] + (u[e] * Math.cos(t) + v[e] * Math.sin(t)) * q[3]));
      }), col, mat, true);
    };
    pipe([[222, 440, 14, 0.42], [226, 466, 20, 0.45], [244, 488, 27, 0.48], [280, 492, 30, 0.5], [325, 486, 33, 0.55]], CR, PAINT);
    pipe([[318, 487, 33, 0.5], [330, 485, 34, 1], [352, 477, 36, 1.4], [390, 463, 38, 1.55], [424, 450, 39, 1.5], [432, 447, 39, 1.25], [433, 446.6, 39, 0.8]], '#2a2c33', PAINT);
    pipe([[350, 474, 45, 0.2], [358, 471, 46.5, 0.75], [382, 462, 48.5, 0.9], [402, 455, 48.5, 0.75], [408, 453, 47, 0.2]], CR, PAINT);
    /* rabeta: lanterna e para-lama da placa */
    const tail_ = arc(-1, 1, 10);
    m.skin([[352, 0.55], [357, 0.9], [365, 1], [374, 0.85], [380, 0.45]].map(([y, w], i) => tail_.map((t) => [X(475 - t * t * 9 - [6, 2, 0, 2, 6][i]), Y(y), t * w * 27 * Q])), '#f0261d', LIT, false, [X(430), Y(366), 0]);
    m.loft([[455, 376], [466, 392], [485, 436]].map(([x, y], i) => { const w = [13, 11, 9][i] * Q; return [[X(x), Y(y), -w], [X(x + 7), Y(y - 3), -w], [X(x + 7), Y(y - 3), w], [X(x), Y(y), w]]; }), '#17181d', SATIN);
    rod_(m, [436, 372, 0], [458, 384, 0], 0.9, '#17181d');
    box(m);
  });
  const PIV = [X(178), Y(345)],
    steer = sheet((m) => {
      const keep = m.move;
      m.move = (p) => keep([p[0] - PIV[0], p[1] - PIV[1], p[2]]);
      slab(m, 'paralama', (px, y) => 17 * lerp(1, 0.8, sm(430, 476, y)), 2.05, 12);
      slab(m, 'farol', (px, y) => lerp(17, 25, sm(136, 160, px)) * lerp(0.55, 1, sm(309, 338, y)) * lerp(1, 0.8, sm(362, 381, y)), 2.05, 14);
      const q = arc(0, TAU, 18);
      m.skin([0, 0.55, 1].map((r, i) => q.map((t) => [X([129, 131, 137][i]), Y(357 + Math.sin(t) * 22 * r), -Math.cos(t) * 21 * r * Q])), (i, j) => uv('mfront', 598 + Math.cos(q[j]) * 20 * [0, 0.55, 1][i], 353 + Math.sin(q[j]) * 20 * [0, 0.55, 1][i]), 2.08, false, [X(160), Y(350), 0]);
      m.ball(X(130), Y(357), 0, 0.5, '#fff3cf', LIT, 7);
      for (const s of [-1, 1]) {
        rod_(m, [182, 338, s * 17], [140, 430, s * 17], 0.36, '#7c828a', PAINT, 14);
        rod_(m, [150, 408, s * 17], [116, 482, s * 17], 0.5, '#5b6067', PAINT, 14);
        m.ball(X(116), Y(480), s * 17 * Q, 0.66, '#4a4e55', PAINT, 12, 1, 1.1);
        cord(m, [[190, 328, s * 8], [200, 314, s * 24], [203, 309, s * 42], [214, 312, s * 60], [222, 316, s * 79]].map(([x, y, z]) => [X(x), Y(y), z * Q]), 0.34, CR, PAINT, 7);
        rod_(m, [213, 312, s * 54], [223, 316, s * 80], 0.42, '#121317', MATTE, 12);
        m.ball(X(223), Y(316), s * 80 * Q, 0.5, '#1d1e23', SATIN, 10);
        rod_(m, [198, 314, s * 52], [204, 320, s * 78], 0.18, CR, PAINT, 5);
        m.box(X(206), Y(318), s * 46 * Q, 1.2, 1.1, 1.2, DK, SATIN);
        cord(m, [[204, 306, s * 44], [206, 288, s * 58], [212, 276, s * 70]].map(([x, y, z]) => [X(x), Y(y), z * Q]), 0.16, DK, SATIN, 5);
        m.ball(X(213), Y(270), s * 75 * Q, 1.15, '#23252b', PAINT, 10, 0.75, 0.4);
        m.ball(X(215.5), Y(270), s * 75 * Q, 0.95, '#a9c4d6', GLASS, 10, 0.72, 0.3);
        rod_(m, [160, 340, s * 22], [160, 340, s * 38], 0.28, DK);
        m.ball(X(160), Y(340), s * 42 * Q, 0.6, '#ff8a1c', PAINT, 8, 0.8, 1.2);
      }
      m.box(X(192), Y(330), 0, 2.4, 1.7, 5, '#15161a', PAINT, 0.8);
      for (const s of [-1, 1]) m.ball(X(195), Y(312), s * 1.25, 0.95, '#0c0d10', GLASS, 10, 0.35, 1);
      rod_(m, [204, 312, -27], [222, 300, -27], 0.22, DK);
      m.box(X(222), Y(300), -2.3, 0.3, 2, 1.1, '#0e0f13', PAINT);
      m.box(X(223.8), Y(299), -2.3, 0.1, 1.7, 0.9, '#5fd0ff', LIT);
      m.move = keep;
    });
  const tyre = sheet((m) => {
    const n = 40,
      ring_ = (r, z) => Array.from({ length: n }, (_, j) => [Math.cos((j / n) * TAU) * r, Math.sin((j / n) * TAU) * r, z]);
    m.skin([ring_(0.76, -0.42), ring_(0.86, -0.5), ring_(0.94, -0.45), ring_(0.985, -0.25), ring_(1, 0), ring_(0.985, 0.25), ring_(0.94, 0.45), ring_(0.86, 0.5), ring_(0.76, 0.42)], '#16171a', MATTE);
    for (const s of [-1, 1]) {
      const q = arc(0, TAU, 40),
        R = [0.02, 0.25, 0.55, 0.76, 0.9];
      m.skin(R.map((r, i) => q.map((t) => [Math.cos(t) * r, Math.sin(t) * r, s * [0.6, 0.5, 0.26, 0.4, 0.44][i]])), (i, j) => uv('wheel', 70 + Math.cos(q[j]) * 69 * R[i], 70 - Math.sin(q[j]) * 69 * R[i]), 2.12, false, [0, 0, 0]);
    }
  });
  return { person: person_, body, steer, tyre, PIV, wheels: [{ x: X(118), z: 0, r: 67 * Q, w: 2.6, front: true }, { x: X(404), z: 0, r: 67 * Q, w: 3.2, front: false }], plates: [{ x: X(483), y: Y(410), s: 0.42 }], seat: [X(322), Y(357)] };
})();

/* ---------- desenho ---------- */
function putZe(x, y, z, yaw, q, o = {}) {
  dressSheet();
  const who = ZE.person();
  putPerson(who, x, y, z, yaw, q, o);
}
/* sentado, mãos no guidão. "hit" vai de 1 a 0 e "side" é o lado do soco */
const ridePose = (now, hit = 0, side = 1) => {
  const k = Math.sin(now / 210) * 0.02,
    out = hit > 0 ? Math.sin(Math.min(1, (1 - hit) * 2.2) * Math.PI * 0.5) * (hit < 0.3 ? hit / 0.3 : 1) : 0,
    arm = (s) => (out && side === s ? { u: lerp(0.85, 0.5, out), f: lerp(1.22, 0.55, out), o: lerp(0.3, 1.42, out), e: lerp(0.12, 1.45, out) } : { u: 0.85, f: 1.22, o: 0.3, e: 0.12 }),
    l = arm(-1),
    r = arm(1);
  return { ...pose(12.8, 0.3 + k, 1.02, -0.42, 1.02, -0.42, l.u, l.f, r.u, r.f, 0, -0.18, 0.3, 0.12, 0.3, out * side * 0.45), oul: l.o, our: r.o, ofl: l.e, ofr: r.e };
};
/* braços cruzados, um pé cruzado na frente do outro; respira e olha em volta */
const waitPose = (now) => {
  const b = Math.sin(now / 900) * 0.015;
  return { ...pose(12.2, -0.13 + b, 0.3, 0.2, 0.42, 0.12, 0.42, 1.42, 0.52, 1.62, 0, 0.1 + Math.sin(now / 2300) * 0.05, 0.1, 0, 0.03), oul: 0.12, our: 0.12, ofl: -1.12, ofr: -1.12 };
};
function putMoto(model, x, y, z, a, s = {}) {
  dressSheet(model.look || {});
  const ca = Math.cos(a),
    sa = Math.sin(a),
    burnt = s.tint === CHAR,
    lean = s.empty || s.rest ? -0.13 : burnt ? s.roll || 0 : clamp(-(s.roll || 0) * 2.7, -0.3, 0.3),
    sl = Math.sin(lean),
    cl = Math.cos(lean),
    pitch = s.pitch || 0,
    o = { pitch, roll: lean, flash: s.flash, tint: s.tint },
    at = (px, py, pz = 0) => {
      const u = py * cl - pz * sl,
        w = py * sl + pz * cl;
      return [x + ca * (px - u * pitch) - sa * w, y + u + px * Math.sin(pitch), z + sa * (px - u * pitch) + ca * w];
    };
  put(ZE.body, x, y, z, a, o);
  put(ZE.steer, ...at(...ZE.PIV), a + (s.steer || 0) * 0.3, o);
  for (const w of ZE.wheels) {
    /* roda girando e inclinada junto com a moto */
    const t = -(s.spin || 0) / w.r,
      cs = Math.cos(t),
      ss = Math.sin(t),
      p = Math.asin(clamp(ss * cl, -1, 1));
    put(ZE.tyre, ...at(w.x, w.r), a + (w.front ? (s.steer || 0) * 0.3 : 0) + Math.atan2(ss * sl, cs), { sx: w.r, sy: w.r, sz: w.w, pitch: p, roll: Math.atan2(sl, cs * cl), tint: burnt ? [0.3, 0.3, 0.3] : undefined, flash: s.flash });
  }
  if (s.plate) putPlates(model, s.plate, x, y, z, a, pitch, lean, s.flash);
  if (s.empty || burnt) return;
  if (s.rest) {
    /* encostado no banco, de costas para a moto */
    const px = -2.6,
      pz = -6.7;
    return putZe(x + ca * px - sa * pz, y, z + sa * px + ca * pz, a - Math.PI / 2, waitPose(s.now || 0), {});
  }
  const [rx, ry, rz] = at(ZE.seat[0], ZE.seat[1] + 1.2);
  putZe(rx, ry - 12.8 * 1.05, rz, a, ridePose(s.now || 0, s.recoil || 0, s.turret > 0 ? 1 : -1), { flash: s.flash });
}
Object.assign(PLAYER.moto, { body: ZE.body, tyre: ZE.tyre, wheels: ZE.wheels, plates: ZE.plates, bar: null, draw: putMoto, far: 0.93, lift: -9, look: {} });
/* uma versão para cada pintura, porque a loja guarda a foto por modelo */
const motoVersions = new Map();
function motoModel(look = {}) {
  const own = { cor: look.cor, faixa: look.faixa, roda: look.roda },
    key = JSON.stringify([own, zeLook()]);
  if (!motoVersions.has(key)) {
    if (motoVersions.size > 14) {
      for (const m of motoVersions.values()) photos.delete(m);
      motoVersions.clear();
    }
    motoVersions.set(key, { ...PLAYER.moto, look: own });
  }
  return motoVersions.get(key);
}
