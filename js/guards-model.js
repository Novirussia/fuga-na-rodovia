/* ---------- agentes e armas da segurança privada ----------
   A forma sai da silhueta dos desenhos e a imagem deles veste o modelo (img/carros.webp).
   Medidas em pontos do desenho: K é o tamanho de um ponto no jogo */
const AGENTS = (() => {
  const W = 2360,
    H = 1100,
    K = 0.046,
    view = GUARD_DATA.at,
    at = (list, v, c = 1) => {
      if (v <= list[0][0]) return list[0][c];
      for (let i = 1; i < list.length; i++) if (v <= list[i][0]) return lerp(list[i - 1][c], list[i][c], (v - list[i - 1][0]) / (list[i][0] - list[i - 1][0]));
      return list[list.length - 1][c];
    },
    uv = (name, px, py) => {
      const [x, y, u, v] = view[name];
      return [(px - x + u) / W, (py - y + v) / H, 0];
    },
    /* o desenho de costas é o de frente virado */
    flip = (px) => 866 - px,
    arc = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => lerp(a, b, i / n)),
    pow = (v, q) => Math.sign(v) * Math.abs(v) ** q;
  /* manga, perna: cada linha é [altura, largura e fundo em pontos, centro no desenho, lado de fora] */
  /* linhas intermediárias em curva: o contorno sai redondo, sem degrau */
  const smoothRows = (rows, k) => {
    const flat = rows.map(([y, w, d, c, o = [-1, 0], off = 0]) => [y, w, d, c[0], c[1], o[0], o[1], off]);
    return curve(flat, k).map(([y, w, d, cx, cy, ox, oy, off]) => [y, Math.max(0.5, w), Math.max(0.5, d), [cx, cy], [ox, oy], off]);
  };
  const MAN = { K, front: 'front', back: 'back', flip, uv };
  const limb = (m, rows, reach = 0.46, { K, front, back, flip, uv: spot = uv, fine = 1 } = MAN) => {
    if (fine > 1) rows = smoothRows(rows, fine);
    const sq = 0.92;
    for (const [name, a0, a1] of [[front, -Math.PI / 2, Math.PI / 2], [back, Math.PI / 2, Math.PI * 1.5]]) {
      const cols = arc(a0, a1, 9 * fine);
      m.skin(
        rows.map(([y, wide, deep, , , off = 0]) => cols.map((a) => [pow(Math.cos(a), sq) * deep * K + off * K, y, pow(Math.sin(a), sq) * wide * K])),
        (i, j) => {
          const [, wide, , c, out = [-1, 0]] = rows[i],
            q = Math.sin(cols[j]) * wide * reach,
            x = c[0] + out[0] * q,
            y = c[1] + out[1] * q;
          return spot(name, name === front ? x : flip(x), y);
        },
        2.012,
        false,
        [0, (rows[0][0] + rows[rows.length - 1][0]) / 2, 0],
      );
    }
  };
  const DARK = '#1b1c20';
  /* braço: do ombro (126,226) ao cotovelo e ao punho, inclinado no desenho */
  const S = [126, 226],
    E = [89, 322],
    N = [66, 382],
    F = [62, 440],
    leg = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]),
    outOf = (a, b) => [-(b[1] - a[1]) / leg(a, b), (b[0] - a[0]) / leg(a, b)],
    onto = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)],
    armRow = (a, b, t, wide, deep, y0 = 0) => [-(y0 + leg(a, b) * t) * K, wide, deep, onto(a, b, t), outOf(a, b)];
  const upper = new Mesh((m) => {
    limb(m, [[9 * K, 3, 3, onto(S, E, 0.05), outOf(S, E)], [7 * K, 10, 12, onto(S, E, 0.05), outOf(S, E)], [2 * K, 16, 18, onto(S, E, 0.06), outOf(S, E)], armRow(S, E, 0.08, 19.5, 21), armRow(S, E, 0.2, 20, 22), armRow(S, E, 0.45, 18.5, 20), armRow(S, E, 0.7, 18, 18.5), armRow(S, E, 0.95, 18, 18), armRow(S, E, 1.08, 14, 14)]);
  });
  const fore = new Mesh((m) => {
    limb(m, [[10 * K, 10, 10, E, outOf(E, N)], [5 * K, 16.5, 17, E, outOf(E, N)], armRow(E, N, 0.12, 18, 18.5), armRow(E, N, 0.5, 16, 16.5), armRow(E, N, 0.86, 14.5, 14.5), armRow(E, N, 0.9, 15.5, 15), armRow(E, N, 1, 14, 13)]);
    /* mão fechada na luva */
    const L = leg(E, N);
    limb(m, [armRow(N, F, -0.05, 12, 11.5, L), armRow(N, F, 0.12, 13, 13, L), armRow(N, F, 0.35, 14, 15, L), armRow(N, F, 0.6, 13, 15, L), armRow(N, F, 0.8, 10, 12, L), armRow(N, F, 0.86, 3, 4, L)]);
    m.rod([0.55, -(L + 12) * K, -0.2], [0.95, -(L + 32) * K, -0.45], 0.27, '#22242a', MATTE, 7, 0.2);
  });
  /* perna: quadril em 400, joelho em 530, sola em 678 */
  const LEG = [[400, 162, 32], [425, 161, 30.5], [455, 160, 29], [485, 158, 25.5], [515, 156, 23], [530, 154, 21.5], [560, 151, 22], [590, 149, 20], [620, 146, 20], [650, 144, 18]],
    DEEP = [[400, 38], [450, 32.5], [495, 27.5], [540, 25], [585, 23], [645, 23]],
    legRow = (y, y0, grow = 1) => [(y0 - y) * K, at(LEG, y, 2) * grow, at(DEEP, y) * grow, [at(LEG, y), y]];
  const thigh = new Mesh((m) => limb(m, [legRow(384, 400, 0.6), ...[400, 425, 455, 485, 515, 530].map((y) => legRow(y, 400)), legRow(538, 400, 0.7)], 0.76));
  const shoeOn = (m) => {
    /* sapato social */
    const shoe = [[382, 667, 669], [386, 660, 674], [394, 657, 676], [406, 655, 677], [414, 649, 677], [422, 644, 677], [434, 641, 675], [450, 641, 676], [466, 643, 675], [472, 655, 672]],
      wide = [[382, 5], [388, 14], [400, 19], [420, 19], [440, 16], [462, 16], [472, 10]];
    m.skin(
      shoe.map(([px, a, b]) => arc(0, TAU, 14).slice(0, 14).map((t) => [(446 - px) * K, (530 - lerp(a, b, 0.5 - pow(Math.sin(t), 0.7) / 2)) * K, pow(Math.cos(t), 0.7) * at(wide, px) * K])),
      (i, j) => {
        const [px, a, b] = shoe[i];
        return uv('shoe', px, lerp(a, b, 0.5 - pow(Math.sin((j / 14) * TAU), 0.7) * 0.42));
      },
      2.05,
      true,
    );
  };
  const shin = new Mesh((m) => {
    limb(m, [legRow(522, 530, 0.7), ...[530, 545, 560, 590, 620, 645, 655].map((y) => legRow(y, 530))], 0.76);
    shoeOn(m);
  });
  const torso = new Mesh((m) => {
    const wide = [[192, 24], [200, 34], [208, 54], [216, 63], [228, 66], [245, 64], [300, 63], [334, 63], [342, 57], [365, 60], [395, 65], [416, 68]],
      front = [[192, 6], [200, 18], [212, 32], [225, 40], [240, 48], [262, 52], [284, 54], [290, 60], [330, 61], [338, 53], [360, 50], [416, 50]],
      back = [[192, 34], [212, 48], [228, 54], [255, 56], [300, 52], [330, 47], [345, 42], [370, 44], [416, 49]],
      ys = [192, 200, 208, 216, 228, 245, 262, 284, 292, 312, 330, 338, 346, 365, 390, 416];
    for (const [name, a0, a1] of [['front', -Math.PI / 2, Math.PI / 2], ['back', Math.PI / 2, Math.PI * 1.5]]) {
      const cols = arc(a0, a1, 16);
      m.skin(
        ys.map((y) => cols.map((a) => {
          const c = Math.cos(a);
          return [pow(c, 0.8) * at(c > 0 ? front : back, y) * K, (400 - y) * K, pow(Math.sin(a), 0.8) * at(wide, y) * K];
        })),
        (i, j) => {
          const x = 195 - pow(Math.sin(cols[j]), 0.8) * at(wide, ys[i]) * 0.94;
          return uv(name, name === 'front' ? x : flip(x), ys[i] + 1);
        },
        2.012,
        false,
        [0, 4, 0],
      );
    }
    /* por baixo do paletó */
    m.face(arc(0, TAU, 18).slice(1).map((a) => [Math.cos(a) * 48 * K, -14 * K, Math.sin(a) * 65 * K]), DARK, MATTE, [0, 4, 0]);
    /* bolsos do colete, com volume */
    for (const [x, y, w, h] of [[168, 309, 25, 46], [224, 311, 24, 44]]) {
      const pad = arc(0, 1, 3);
      m.skin(
        pad.map((v) => [...pad.map((u) => [(56 + (u > 0.1 && u < 0.9 && v > 0.1 && v < 0.9 ? 12 : 0)) * K, (400 - (y - h / 2 + v * h)) * K, -(x - w / 2 + u * w - 195) * K])]),
        (i, j) => uv('front', x - w / 2 + pad[j] * w, y - h / 2 + pad[i] * h),
        2.02,
        false,
        [0, 4, 0],
      );
    }
  });
  const headOf = (n) =>
    new Mesh((m) => {
      const bald = n === 1,
        top = bald ? 107 : 104,
        ys = [top, top + 2, top + 6, 116, 122, 129, 136, 142, 148, 153, 158, 163, 168, 174, 180, 185, 189, 193, 204],
        wide = [[top, 1], [top + 2, 9], [top + 6, 16], [116, 22.5], [122, 25.5], [130, 27], [146, 27.5], [158, 27], [166, 25], [174, 22], [180, 20], [186, 17], [189, 16.5], [204, 18]],
        front = [[top, 1], [top + 2, 13], [top + 6, 22], [116, 29], [122, 32], [130, 34.5], [142, 34.5], [150, 33.5], [160, 34], [168, 34], [176, 34], [181, 33], [185, 27], [188, 14], [193, 11], [204, 11]],
        back = [[top, 1], [top + 2, 11], [top + 6, 18], [116, 24], [122, 28], [130, 30.5], [140, 30], [152, 27], [166, 24], [180, 22], [204, 24]],
        nose = (y) => 7 * bell(y, 160, 5) + 3 * bell(y, 152, 6) + 1.5 * bell(y, 172, 4),
        spot = (y, a) => {
          const c = Math.cos(a);
          return [(c > 0 ? c * at(front, y) : c * at(back, y)) + bell(wrap(a), 0, 0.17) * nose(y), Math.sin(a) * at(wide, y)];
        },
        cut = 0.8,
        far = 2.05,
        paint = {
          ['face' + n]: (x, z, y) => [1180 - z * 2.2, 103 + (y - 104) * 2.146],
          ['head' + n]: (x, z, y) => [432 - x * 0.97, y],
          ['nape' + n]: (x, z, y) => [671 + z * 0.97, y],
        };
      for (const [name, a0, a1, k] of [['face' + n, -cut, cut, 16], ['head' + n, cut, far, 6], ['head' + n, -far, -cut, 6], ['nape' + n, far, TAU - far, 10]]) {
        const cols = arc(a0, a1, k);
        m.skin(
          ys.map((y) => cols.map((a) => {
            const [x, z] = spot(y, a);
            return [x * K, (194 - y) * K, z * K];
          })),
          (i, j) => {
            const [x, z] = spot(ys[i], cols[j]);
            return uv(name, ...paint[name](x, z, clamp(ys[i], top + 3, 200)));
          },
          2.02,
          false,
          [0, 1.8, 0],
        );
      }
      for (const s of [-1, 1]) {
        m.ball(-0.1, (194 - 155) * K, s * 27.5 * K, 0.36, bald ? '#cf9a7c' : '#d39f7e', MATTE, 9, 1.35, 0.55);
        /* óculos com volume: lente e haste */
        const lens = (y, a) => {
          const [x, z] = spot(y, a);
          return [(x + 2.2) * K, (194 - y) * K, z * 1.04 * K];
        };
        m.skin([[146, 0.16, 0.86], [149.5, 0.13, 0.94], [153, 0.16, 0.92], [156, 0.26, 0.8]].map(([y, a, b]) => arc(s * a, s * b, 6).map((q) => lens(y, q))), '#0b0c10', PAINT, false, [0, 1.8, 0]);
        cord(m, [lens(147, s * 0.9), [6 * K, (194 - 148) * K, s * 28.6 * K], [-3 * K, (194 - 149) * K, s * 28.6 * K]], 0.075, '#101116', SATIN, 5);
      }
      cord(m, [[0, 0, 0], [1, 0, 0]].map((_, i) => [(38 + 1) * K, (194 - 148) * K, (i ? 4 : -4) * K]), 0.08, '#101116', SATIN, 5);
      /* fio do rádio */
      cord(m, arc(0, 1, 14).map((t) => [(-2 - t * 9 + Math.sin(t * 40) * 1.4) * K, (194 - 158 - t * 34) * K, -(28 - t * 7 + Math.cos(t * 40) * 1.4) * K]), 0.05, '#c9cdd3', SATIN, 4);
    });
  const bone = { thigh: 130 * K, shin: 6.6, torso: 206 * K - 0.35, upper: leg(S, E) * K, fore: leg(E, N) * K, hip: 12.8, shoulder: 69 * K };
  const body = { torso, upper, fore, thigh, shin, bone, size: 1.12 };
  /* ---------- agente de camisa branca ---------- */
  const woman = (() => {
    const K = 0.0412,
      flip = (px) => 336.5 - px,
      her = { K, front: 'wfront', back: 'wback', flip },
      S = [108, 791],
      E = [90, 888],
      N = [60, 946],
      F = [40, 1004],
      row = (a, b, t, wide, deep, y0 = 0) => [-(y0 + leg(a, b) * t) * K, wide, deep, onto(a, b, t), outOf(a, b)],
      upper = new Mesh((m) => {
        limb(m, [[9 * K, 3, 3, onto(S, E, 0.04), outOf(S, E)], [7 * K, 9, 10, onto(S, E, 0.04), outOf(S, E)], [2 * K, 14.5, 16, onto(S, E, 0.05), outOf(S, E)], row(S, E, 0.08, 17, 18.5), row(S, E, 0.3, 17, 18), row(S, E, 0.6, 16, 16.5), row(S, E, 0.85, 17, 17), row(S, E, 0.98, 18, 18), row(S, E, 1.03, 13, 13)], 0.7, her);
      }),
      fore = new Mesh((m) => {
        /* manga dobrada, braço e luva */
        limb(m, [[8 * K, 10, 10, E, outOf(E, N)], [4 * K, 16, 16, E, outOf(E, N)], row(E, N, 0.1, 17.5, 17.5), row(E, N, 0.17, 17, 17), row(E, N, 0.18, 12.5, 12.5)], 0.6, her);
        limb(m, [row(E, N, 0.14, 12.5, 12.5), row(E, N, 0.35, 12.5, 12.5), row(E, N, 0.6, 11, 11), row(E, N, 0.86, 9.5, 9.5)], 0.6, her);
        const L = leg(E, N);
        limb(m, [row(E, N, 0.84, 11.5, 11), row(E, N, 1, 10.5, 10), row(N, F, 0.15, 12, 12, L), row(N, F, 0.35, 13, 14, L), row(N, F, 0.6, 12, 14, L), row(N, F, 0.78, 9, 11, L), row(N, F, 0.84, 3, 4, L)], 0.5, her);
        m.rod([0.5, -(L + 10) * K, -0.2], [0.85, -(L + 30) * K, -0.4], 0.24, '#15161a', MATTE, 7, 0.17);
      }),
      LEG = [[970, 134, 37], [1000, 132, 35.5], [1030, 132, 30.5], [1056, 133, 26.5], [1084, 131.5, 24], [1110, 130, 23], [1160, 126, 21.5], [1212, 123, 19.5], [1240, 122, 19]],
      DEEP = [[970, 43], [1005, 38], [1056, 29], [1110, 24.5], [1150, 24], [1215, 21.5]],
      legRow = (y, y0, grow = 1) => [(y0 - y) * K, at(LEG, y, 2) * grow, at(DEEP, y) * grow, [at(LEG, y), y]];
    const thigh = new Mesh((m) => limb(m, [legRow(956, 970, 0.6), ...[970, 1000, 1030, 1056, 1084, 1110].map((y) => legRow(y, 970)), legRow(1118, 970, 0.7)], 0.76, her)),
      shin = new Mesh((m) => {
        limb(m, [legRow(1102, 1110, 0.7), ...[1110, 1135, 1160, 1185, 1212, 1236, 1245].map((y) => legRow(y, 1110))], 0.76, her);
        m.at(0, -0.95, 0, 0.89, 0, shoeOn);
      }),
      torso = new Mesh((m) => {
        const wide = [[760, 15], [768, 20], [776, 37], [783, 51], [792, 57], [806, 54], [834, 51], [862, 47], [891, 46], [905, 49], [918, 56], [936, 65], [960, 71], [985, 70], [996, 52]],
          front = [[760, 8], [770, 16], [782, 25], [796, 31], [816, 40], [834, 43], [850, 39], [870, 32], [891, 29], [906, 31], [940, 35], [985, 32], [996, 22]],
          back = [[760, 20], [776, 28], [796, 34], [830, 33], [870, 28], [895, 28], [910, 31], [935, 41], [958, 46], [982, 42], [996, 26]],
          ys = [760, 768, 776, 783, 792, 806, 820, 834, 848, 862, 878, 891, 899, 911, 924, 942, 960, 978, 990, 996];
        for (const [name, a0, a1] of [['wfront', -Math.PI / 2, Math.PI / 2], ['wback', Math.PI / 2, Math.PI * 1.5]]) {
          const cols = arc(a0, a1, 16);
          m.skin(
            ys.map((y) => cols.map((a) => [pow(Math.cos(a), 0.86) * at(Math.cos(a) > 0 ? front : back, y) * K, (970 - y) * K, pow(Math.sin(a), 0.86) * at(wide, y) * K])),
            (i, j) => {
              const x = 168.3 - pow(Math.sin(cols[j]), 0.86) * at(wide, ys[i]) * 0.88;
              return uv(name, name === 'wfront' ? x : flip(x), clamp(ys[i], 766, 984));
            },
            2.012,
            false,
            [0, 4, 0],
          );
        }
        /* gravata com volume */
        const tie = [[782, 5], [789, 8], [796, 6], [820, 8.5], [850, 10.5], [884, 12], [898, 1]];
        m.skin(tie.map(([y, w]) => [-1, 0, 1].map((s) => [(at(front, y) + (s ? 0.4 : 2)) * K, (970 - y) * K, -s * w * K])), '#17181c', SATIN, false, [0, 4, 0]);
      }),
      head = new Mesh((m) => {
        const Y0 = 768,
          ys = [676, 678, 682, 688, 696, 705, 714, 722, 729, 734, 739, 744, 749, 753, 757, 761, 766, 778],
          wide = [[676, 1], [678, 10], [682, 17], [688, 23.5], [696, 28.5], [705, 31], [722, 31], [730, 29], [738, 25.5], [746, 21], [752, 17], [757, 14.5], [778, 15]],
          front = [[676, 1], [678, 11], [682, 19], [688, 26], [696, 30], [706, 31], [716, 30], [724, 30], [736, 30.5], [746, 30], [752, 28], [756, 22], [759, 12], [778, 10]],
          back = [[676, 1], [678, 12], [682, 20], [688, 27], [698, 33], [710, 34], [726, 30], [740, 23], [752, 18], [778, 19]],
          nose = (y) => 5 * bell(y, 733, 4) + 2 * bell(y, 726, 5) + 1.6 * bell(y, 743, 3.5),
          spot = (y, a) => {
            const c = Math.cos(a);
            return [(c > 0 ? c * at(front, y) : c * at(back, y)) + bell(wrap(a), 0, 0.17) * nose(y), Math.sin(a) * at(wide, y)];
          },
          sheets = {
            wface: (x, z, y) => [587 - z * 2.2, 1002 + (y - 722) * 2.36],
            whead: (x, z, y) => [625.8 - clamp(x, -30, 24) * 0.83, 21.6 + (y - 669) * 0.866],
            wback: (x, z, y) => [168.3 + z * 0.92, y],
          };
        for (const [name, a0, a1, k] of [['wface', -0.95, 0.95, 18], ['whead', 0.95, 2, 6], ['whead', -2, -0.95, 6], ['wback', 2, TAU - 2, 12]]) {
          const cols = arc(a0, a1, k);
          m.skin(
            ys.map((y) => cols.map((a) => {
              const [x, z] = spot(y, a);
              return [x * K, (Y0 - y) * K, z * K];
            })),
            (i, j) => {
              const [x, z] = spot(ys[i], cols[j]);
              return uv(name, ...sheets[name](x, z, clamp(ys[i], 681, 764)));
            },
            2.03,
            false,
            [0, 1.8, 0],
          );
        }
        /* coque */
        const HAIR = '#211916',
          bun = [-35 * K, (Y0 - 686) * K, 0];
        m.ball(...bun, 14 * K, HAIR, SATIN, 14, 0.95, 1.1);
        for (const r of [0.2, 0.9, 1.6]) cord(m, arc(0, TAU, 12).map((t) => [bun[0] + Math.cos(t) * 13.5 * K * Math.cos(r), bun[1] + Math.sin(t) * 13 * K, Math.cos(t) * 14 * K * Math.sin(r)]), 0.13, '#2e2420', SATIN, 5);
        for (const s of [-1, 1]) {
          const lens = (y, a) => {
            const [x, z] = spot(y, a);
            return [(x + 2.4) * K, (Y0 - y) * K, z * 1.05 * K];
          };
          m.skin([[715, 0.12, 0.98], [719, 0.12, 0.98], [724, 0.15, 0.93], [729, 0.25, 0.82]].map(([y, a, b]) => arc(s * a, s * b, 6).map((q) => lens(y, q))), '#0c0b0c', PAINT, false, [0, 1.8, 0]);
          cord(m, [lens(716, s * 0.95), [8 * K, (Y0 - 717) * K, s * 32 * K], [-2 * K, (Y0 - 718) * K, s * 32 * K]], 0.08, '#0c0b0c', SATIN, 5);
          /* fone e microfone */
          m.ball(-1 * K, (Y0 - 724) * K, s * 32 * K, 0.36, '#131418', SATIN, 10, 1.25, 0.6);
          cord(m, [[0, (Y0 - 728) * K, s * 33 * K], [16 * K, (Y0 - 741) * K, s * 29 * K], [27 * K, (Y0 - 744) * K, s * 19 * K]], 0.055, '#131418', SATIN, 5);
          m.ball(28 * K, (Y0 - 744) * K, s * 17 * K, 0.17, '#131418', MATTE, 8);
        }
        cord(m, [-1, 1].map((s) => [33.5 * K, (Y0 - 716) * K, s * 4 * K]), 0.09, '#0c0b0c', SATIN, 5);
        cord(m, arc(0, 1, 16).map((t) => [(2 + t * 24 + Math.sin(t * 44) * 1.6) * K, (Y0 - 730 - t * 52) * K, -(31 - t * 4 + Math.cos(t * 44) * 1.6) * K]), 0.07, '#131418', SATIN, 4);
      });
    return { head, torso, upper, fore, thigh, shin, bone: { thigh: 140 * K, shin: 7, torso: 202 * K - 0.35, upper: leg(S, E) * K, fore: leg(E, N) * K, hip: 12.8, shoulder: 58 * K, arm: 7.45 }, size: 1.12 };
  })();
  /* arma: colunas de tinta do desenho viram um corpo com espessura e quinas quebradas */
  const G = 0.031;
  const gun = (name) => {
    const { o, z, c } = GUARD_DATA.guns[name];
    return new Mesh((m) => {
      for (const list of c) {
        const rows = [];
        for (let i = 0; i < list.length; i += 3) rows.push(list.slice(i, i + 3));
        const ring = ([px, a, b]) => {
          const t = Math.min(z, (b - a) / 2),
            e = Math.min(5, (b - a) / 3);
          return [[a, -t * 0.55], [a + e, -t], [b - e, -t], [b, -t * 0.55], [b, t * 0.55], [b - e, t], [a + e, t], [a, t * 0.55]].map(([y, w]) => [px, y, w]);
        };
        const pts = rows.map(ring);
        m.skin(pts.map((r) => r.map(([x, y, w]) => [(x - o[0]) * G, (o[1] - y) * G, w * G])), (i, j) => {
          const [px, y] = pts[i][j];
          return uv(name, px, clamp(y, rows[i][1] + 1.5, rows[i][2] - 1.5));
        }, 2.07, true);
      }
    });
  };
  return {
    kit: { at, arc, pow, limb, leg, outOf, onto },
    list: [...[0, 1].map((n) => ({ ...body, head: headOf(n) })), woman], 
    guns: { sr16: gun('sr16'), p90: gun('p90'), glock: gun('glock'), sig: gun('sig') },
  };
})();
