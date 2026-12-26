/* ---------- especial de Natal ----------
   Tudo do evento fica nesta pasta. Liga em 1º de dezembro e desliga sozinho depois de 8 de janeiro, todo ano. */
const isChristmas = (d = new Date()) => d.getMonth() === 11 || (d.getMonth() === 0 && d.getDate() <= 8);
if (isChristmas()) christmas();
function christmas() {
  document.documentElement.classList.add('natal');

  /* mapa: Polo Norte, com luz fria de inverno */
  const winter = { edge: '#dfe9f2', road: '#565f6c', snow: 0.75, night: 0, air: 'snow' };
  Object.assign(BIOMES[0], winter, {
    name: 'Polo Norte',
    thaw: '#8a7a52',
    ground: '#e9f1f8',
    speck: '#c6d7e6',
    sun: [1.9, 1.55, 1.25],
    sky: [0.44, 0.58, 0.86],
    bounce: [0.3, 0.34, 0.44],
    fog: [0.72, 0.72, 0.86],
  });
  Object.assign(BIOMES[1], winter, {
    name: 'Bosque de Natal',
    thaw: '#4f7a3c',
    ground: '#dfe9f3',
    speck: '#b9cde0',
    sun: [1.7, 1.15, 0.8],
    sky: [0.38, 0.42, 0.7],
    bounce: [0.28, 0.25, 0.36],
    fog: [0.62, 0.46, 0.56],
    night: 0.25,
  });
  Object.assign(BIOMES[2], winter, {
    name: 'Vila do Papai Noel',
    thaw: '#56684a',
    ground: '#a9b8d6',
    speck: '#8698bd',
    edge: '#b9c6df',
    road: '#40475a',
    sun: [0.4, 0.5, 0.85],
    sky: [0.22, 0.28, 0.54],
    bounce: [0.14, 0.15, 0.26],
    fog: [0.05, 0.075, 0.17],
    night: 1,
  });
  Object.assign(BIOMES[3], winter, {
    name: 'Geleiras',
    thaw: '#7d8a80',
    ground: '#d5ebf6',
    speck: '#a3cbe2',
    edge: '#d9edf8',
    sun: [1.7, 1.75, 1.8],
    sky: [0.42, 0.64, 0.9],
    bounce: [0.26, 0.38, 0.48],
    fog: [0.5, 0.72, 0.88],
    snow: 0.95,
  });

  /* ---------- modelos ---------- */
  const FESTIVE = ['#ff3a2a', '#ffd23f', '#3fb8ff', '#4fe07a'];
  const GOLD = '#ffc93a',
    RED = '#d21f2b',
    SNOW = '#f6faff';
  function giftBox(m, w, h, col, ribbon) {
    m.box(0, 0, 0, w, h, w, col, SATIN);
    m.box(0, h - 5, 0, w + 2.4, 5.4, w + 2.4, col, PAINT);
    m.box(0, 0, 0, w * 0.2, h + 0.9, w + 3, ribbon, PAINT);
    m.box(0, 0, 0, w + 3, h + 0.9, w * 0.2, ribbon, PAINT);
    for (const s of [-1, 1]) {
      const q = w * 0.27;
      m.rod([0, h + 1, 0], [s * q, h + 7, s * 2], 1.2, ribbon, PAINT, 6, 3.2);
      m.rod([s * q, h + 7, s * 2], [s * q * 1.5, h + 3, s * 3], 3.2, ribbon, PAINT, 6, 1);
    }
    m.ball(0, h + 2.4, 0, 2.6, ribbon, PAINT, 8);
  }
  /* caixas de item viram presentes; a letra continua flutuando em cima */
  for (const k in ITEMS)
    boxMesh[k] = new Mesh((m) => {
      if (k !== 'G') return giftBox(m, 26, 22, ITEMS[k], '$OP'.includes(k) ? RED : '#ffffff');
      jerrycan(m);
      for (const s of [-1, 1]) m.rod([-3, 29, 0], [-3, 34, s * 8], 1, '#2faf5f', PAINT, 6, 3.4);
    });

  const giftPile = (a, b, c) =>
    new Mesh((m) => {
      m.at(0, -3, 0, 1, 0.3, () => giftBox(m, 32, 26, a, GOLD));
      m.at(-3, 24, 2, 1, 1.1, () => giftBox(m, 20, 16, b, SNOW));
      m.at(20, -3, 17, 1, 0.8, () => giftBox(m, 17, 14, c, RED));
    });
  const snowman = new Mesh((m) => {
    m.ball(0, 9, 0, 14, SNOW, SATIN, 12, 0.92);
    m.ball(0, 28, 0, 10, SNOW, SATIN, 12);
    m.ball(0, 43, 0, 7.4, SNOW, SATIN, 12);
    m.cone(0, 48, 0, 9.5, 9.5, 1.4, 12, '#1a1d25', SATIN);
    m.cone(0, 49, 0, 6, 5.6, 9, 12, '#1a1d25', SATIN);
    m.cone(0, 49.4, 0, 6.3, 6.3, 2.4, 12, RED, SATIN);
    m.cone(0, 34.5, 0, 8, 6.6, 4, 12, RED, SATIN);
    m.box(7, 25, 3.4, 2.6, 11, 4, RED, SATIN);
    m.rod([6.5, 43, 0], [15, 42, 0], 1.7, '#ff8a1f', MATTE, 6, 0.2);
    for (const s of [-1, 1]) {
      m.ball(6.4, 45.4, s * 2.6, 1.1, '#10141d', GLASS, 6);
      m.rod([0, 30, s * 8], [3, 38, s * 21], 0.9, '#5a3d27');
    }
    for (const y of [23, 28, 33]) m.ball(9.6 - Math.abs(28 - y) * 0.2, y, 0, 1.2, '#10141d', SATIN, 6);
  });
  const candyCane = new Mesh((m) => {
    let last = [0, -14, 0];
    const spine = [];
    for (let i = 0; i <= 9; i++) spine.push([0, i * 6, 0]);
    for (let i = 1; i <= 7; i++) spine.push([11 - Math.cos((i / 6) * Math.PI) * 11, 54 + Math.sin((i / 6) * Math.PI) * 11, 0]);
    spine.forEach((p, i) => {
      m.rod(last, p, 3.6, i % 2 ? RED : SNOW, PAINT, 8);
      last = p;
    });
  });
  const xmasTree = new Mesh((m) => {
    const layers = PINE('#17512f', '#1e6339', '#2a7a48');
    conifer(m, layers, '#5a3d27', SNOW);
    layers.forEach(([y, r], i) => {
      for (let k = 0; k < 9 - i * 2; k++) {
        const a = (k / (9 - i * 2)) * TAU + i;
        m.ball(Math.cos(a) * r * 0.86, y + 2.5, Math.sin(a) * r * 0.86, 2.3, FESTIVE[(k + i) % 4], BLINK, 6);
      }
    });
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU + Math.PI / 2;
      m.rod([0, 93, 0], [Math.cos(a) * 7.5, 93 + Math.sin(a) * 7.5, 0], 2.6, GOLD, LIT, 5, 0.2);
    }
  });
  const cabin = (wall, roof) =>
    new Mesh((m) => {
      const w = 32,
        d = 27;
      m.box(0, -30, 0, w * 2, 72, d * 2, wall, MATTE);
      for (let y = 3; y < 40; y += 7) m.box(0, y, 0, w * 2 + 1.6, 1.3, d * 2 + 1.6, '#3a2418');
      // oitão e telhado com neve
      const gable = (x) => [
        [x, 42, -d],
        [x, 66, 0],
        [x, 42, d],
      ];
      m.loft([gable(-w), gable(w)], wall, MATTE);
      for (const s of [-1, 1]) {
        const plank = (x, o, t) => [
          [x, 36 + o, s * (d + 7)],
          [x, 67 + o, 0],
          [x, 67 + o + t, 0],
          [x, 36 + o + t, s * (d + 7)],
        ];
        m.loft([plank(-w - 6, 0, 3), plank(w + 6, 0, 3)], roof, MATTE);
        m.loft([plank(-w - 5, 3, 5), plank(w + 5, 3, 5)], SNOW, SATIN);
        for (let i = 0; i < 11; i++) m.ball(-w - 4 + i * 7.4, 35, s * (d + 8), 2, FESTIVE[i % 4], BLINK, 6);
        for (const x of [-16, 16]) {
          m.box(x, 13, s * d, 14, 14, 2, '#ffcf70', LIT);
          m.box(x, 13, s * (d + 1), 1.4, 14, 1.6, '#f4f5f7');
          m.box(x, 19.4, s * (d + 1), 14, 1.4, 1.6, '#f4f5f7');
          m.box(x, 11, s * (d + 1.5), 17, 2.4, 4, SNOW, SATIN);
        }
        m.box(s * w, 0, 0, 2, 24, 14, RED, SATIN);
        m.cone(s * (w + 1.4), 26, 0, 3.4, 3.4, 1, 10, '#2faf5f');
      }
      m.box(17, 52, -9, 11, 30, 11, '#8a4a3a');
      m.box(17, 82, -9, 14, 4, 14, SNOW, SATIN);
    });
  const partyLamp = new Mesh((m) => {
    lampPost(m, '#ffd98a');
    for (let i = 0; i < 9; i++) {
      const a = i * 1.9;
      m.ball(Math.cos(a) * 3.6, 6 + i * 7.5, Math.sin(a) * 3.6, 1.9, FESTIVE[i % 4], BLINK, 5);
    }
    m.ball(0, 80, 0, 4, SNOW, SATIN, 7, 0.6);
  });
  const iceberg = (seed) =>
    new Mesh((m) => {
      for (let i = 0; i < 5; i++) {
        const a = i * 1.26 + seed,
          r = i ? 12 : 0,
          h = i ? 20 + hash(i, seed) * 22 : 56;
        m.cone(Math.cos(a) * r, -12, Math.sin(a) * r, 10 - (i ? 2 : 0), 1.6, h + 12, 6, i % 2 ? '#7cc4e8' : '#a9ddf5', GLASS, 0.92, seed + i);
      }
      m.ball(0, 0, 0, 22, SNOW, SATIN, 10, 0.24);
    });
  snowman.melts = true;
  const lamp = PROPS[2][1];
  PROPS[0] = [
    { mesh: [giftPile(RED, '#1f8a4c', '#2f74ff'), giftPile('#1f8a4c', '#7a3cff', GOLD), giftPile('#2f74ff', RED, SNOW)] },
    { mesh: [snowman, candyCane] },
  ];
  PROPS[1] = [{ mesh: [xmasTree] }, { mesh: [xmasTree, candyCane, snowman] }];
  PROPS[2] = [
    { mesh: [cabin('#7a4a2e', '#5b2a22'), cabin('#8f3430', '#40281f'), cabin('#2f5f48', '#4a2a20')] },
    { ...lamp, mesh: [partyLamp] },
  ];
  PROPS[3] = [{ mesh: [iceberg(1), iceberg(2), iceberg(3)] }, { mesh: PROPS[3][1].mesh }];
  breakable(xmasTree, true, 'wood', '#1e6339', '#ffd23f');
  breakable(partyLamp, false, 'metal', '#5b6377', '#ffd98a');
  breakable(candyCane, false, 'wood', RED, SNOW);
  breakable(snowman, false, 'wood', SNOW, RED);
  for (const m of PROPS[0][0].mesh) breakable(m, false, 'wood', RED, GOLD);
  DECO.fill(DECO[3]);

  /* ---------- trenó do Papai Noel ---------- */
  const sleighMesh = new Mesh((m) => {
    for (const s of [-1, 1]) {
      m.rod([-24, 2, s * 11], [14, 2, s * 11], 1.3, GOLD, PAINT);
      m.rod([14, 2, s * 11], [21, 6, s * 11], 1.3, GOLD, PAINT);
      m.rod([21, 6, s * 11], [20, 13, s * 11], 1.3, GOLD, PAINT);
      for (const x of [-16, 8]) m.rod([x, 2, s * 11], [x, 8, s * 10], 1, GOLD, PAINT);
    }
    const hull = (x, w, y0, y1) => [
      [x, y0, -w * 0.8],
      [x, y0, w * 0.8],
      [x, y1, w],
      [x, y1, -w],
    ];
    m.loft([hull(-26, 11, 11, 28), hull(-22, 12, 7, 26), hull(-6, 12, 6, 17), hull(9, 11.5, 7, 16), hull(17, 9, 10, 22)], RED, PAINT);
    for (const s of [-1, 1]) {
      m.rod([-26, 28.4, s * 11], [-7, 18, s * 12], 1.1, GOLD, PAINT);
      m.rod([-7, 18, s * 12], [17, 22.4, s * 9], 1.1, GOLD, PAINT);
    }
    m.rod([17, 22.4, -9], [17, 22.4, 9], 1.1, GOLD, PAINT);
    // saco de presentes
    m.ball(-17, 27, 0, 11, '#8a5a2e', MATTE, 10, 0.95);
    m.at(-20, 34, -4, 0.36, 0.5, () => giftBox(m, 24, 20, '#2f74ff', GOLD));
    m.at(-14, 34, 5, 0.32, 1.2, () => giftBox(m, 24, 22, '#1f8a4c', SNOW));
    // Papai Noel
    m.ball(0, 22, 0, 8.2, RED, SATIN, 12, 1.05);
    m.cone(0, 19.6, 0, 8.5, 8.3, 2.4, 12, '#15171d', SATIN);
    m.ball(1, 32.6, 0, 4.9, '#f0bd96', SATIN, 10);
    m.ball(3, 30.2, 0, 4.6, SNOW, MATTE, 10, 1.1);
    m.cone(0.4, 34.6, 0, 5.4, 5, 2.4, 12, SNOW, MATTE);
    m.rod([0.4, 36.6, 0], [-3, 43, 0], 4.6, RED, SATIN, 10, 1.4);
    m.ball(-4, 43.6, 0, 1.9, SNOW, MATTE, 7);
    for (const s of [-1, 1]) {
      m.ball(5.4, 33.6, s * 1.9, 0.8, '#10141d', GLASS, 5);
      m.rod([0, 26, s * 6.6], [9, 22.5, s * 6], 2.4, RED, SATIN, 7);
      m.ball(10.4, 22.4, s * 5.8, 2.3, '#1a1d25', SATIN, 6);
      m.rod([10.4, 22.4, s * 5.8], [36, 17, s * 6], 0.5, '#4a2e18');
    }
  });
  const reindeerMesh = (nose) =>
    new Mesh((m) => {
      m.ball(0, 14, 0, 5, '#8a5a30', MATTE, 9, 0.95, 1.75);
      m.rod([6, 16, 0], [11, 23, 0], 2.8, '#8a5a30', MATTE, 7, 2.2);
      m.ball(13.4, 24, 0, 3, '#9c6a3c', MATTE, 8, 0.9, 1.4);
      m.ball(17.6, 23.6, 0, 1.4, nose, nose === RED ? LIT : SATIN, 6);
      m.ball(-8.6, 16, 0, 2, SNOW, MATTE, 6);
      m.cone(4, 10, 0, 5.4, 5.4, 1.6, 9, RED, SATIN);
      for (const s of [-1, 1]) {
        m.rod([12, 26, s * 1.4], [10, 34, s * 6], 0.75, '#d9b98a', MATTE, 5);
        m.rod([11, 30, s * 3.6], [14, 34, s * 4.4], 0.6, '#d9b98a', MATTE, 5);
        m.rod([10.4, 32, s * 5], [7.4, 36, s * 5], 0.6, '#d9b98a', MATTE, 5);
      }
    });
  const legMesh = new Mesh((m) => m.rod([0, 0, 0], [0, -11, 0], 1.3, '#5b3a1e', MATTE, 6, 0.9));
  const deer = reindeerMesh('#2a1a10'),
    rudolph = reindeerMesh(RED);
  /* renas galopando à frente do trenó; "fly" recolhe as patas no ar */
  const TEAM = [
    [35, -8, deer],
    [35, 8, deer],
    [57, 0, rudolph],
  ];
  function putSleigh(model, x, y, z, a, s = {}) {
    const { pitch = 0, roll = 0, flash = 0, tint, now = 0, spin = 0, scale = 1, team = TEAM } = s,
      ca = Math.cos(a),
      sa = Math.sin(a),
      base = { roll, flash, tint, s: scale };
    put(sleighMesh, x, y, z, a, { ...base, pitch });
    team.forEach(([dx, dz, mesh], i) => {
      const gait = spin / 26 + i * 1.7,
        px = x + (ca * dx - sa * dz) * scale,
        pz = z + (sa * dx + ca * dz) * scale,
        py = y + (Math.abs(Math.sin(gait)) * 3.4 + dx * Math.sin(pitch)) * scale;
      put(mesh, px, py, pz, a, { ...base, pitch: pitch + Math.sin(gait) * 0.07 });
      for (const fx of [-5, 5])
        for (const fz of [-2.6, 2.6])
          put(legMesh, px + (ca * fx - sa * fz) * scale, py + 11.5 * scale, pz + (sa * fx + ca * fz) * scale, a, {
            ...base,
            pitch: Math.sin(gait + (fx > 0 ? 0 : 2.4) + fz * 0.2) * 0.75,
          });
    });
  }
  function stardust(x, y, z, a, len, now) {
    for (let i = 0; i < 22; i++) {
      const q = (now / 750 + i / 22) % 1,
        side = Math.sin(i * 5 + now / 260) * 15 * (0.4 + q);
      billboard(CELL.star, x - Math.cos(a) * (22 + q * len) - Math.sin(a) * side, y + 14 + Math.sin(i * 3 + now / 300) * 8, z - Math.sin(a) * (22 + q * len) + Math.cos(a) * side, 7 * (1.1 - q), i % 2 ? '#ffd86a' : '#a6e6ff', 1 - q, true, i + now / 400);
    }
  }
  const SLEIGH = {
    draw(model, x, y, z, a, s) {
      putSleigh(model, x, y, z, a, s);
      if (s.now && s.lift) stardust(x, y, z, a, 90, s.now);
    },
  };
  CARS.push({
    id: 'treno',
    name: 'Trenó do Papai Noel',
    info: 'Especial de Natal: as renas voam por cima dos spikes',
    price: 450000,
    lim: 5,
    base: 45000,
    model: SLEIGH,
    l: 62,
    w: 28,
    speed: 640,
    acc: 1150,
    turn: 6.6,
    hp: 200,
    mass: 3,
  });
  CARS.sort((a, b) => a.price - b.price);
  loadSave(); // agora que o trenó existe, quem já o comprou o recebe de volta
  const basicHit = segHit;
  segHit = (c, s) => !(c === P && P.model === SLEIGH) && basicHit(c, s);

  /* ---------- Papai Noel passando por cima do mapa ---------- */
  const BIG_TEAM = [...TEAM.slice(0, 2), [57, -8, deer], [57, 8, deer], [79, 0, rudolph]];
  season = {
    scene(now) {
      if (state === 'menu') return;
      const every = 15000,
        n = Math.floor(now / every),
        t = (now % every) / 6500;
      if (t > 1) return;
      const dir = hash(n, 9) < 0.5 ? 1 : -1,
        a = dir > 0 ? -0.22 : Math.PI + 0.22,
        x = camX + lerp(-820, 820, t) * dir,
        z = camY - 130 - hash(n, 4) * 260 - t * 180,
        y = 190 + Math.sin(t * 8) * 16;
      putSleigh(SLEIGH, x, y, z, a, { pitch: Math.cos(t * 8) * 0.12, spin: now / 3, scale: 1.7, team: BIG_TEAM });
      stardust(x, y + 8, z, a, 230, now);
      addLight(x, y, z, 260, '#ffd86a', 1.5);
    },
  };

  /* selo na tela inicial */
  const tag = document.createElement('p');
  tag.className = 'natal-tag';
  tag.textContent = 'ESPECIAL DE NATAL';
  $('title').before(tag);

  /* o fugitivo e a polícia entram no clima */
  const santaHat = (m) => {
    cover(m, (w, v) => ramp(-0.06, 0.08, v - 0.46 + 0.3 * ramp(0.5, 2, w)), 0.4, RED);
    cord(m, Array.from({ length: 21 }, (_, i) => faceAt((i / 20) * TAU, 0.52 - 0.28 * ramp(0.5, 2, Math.abs(wrap((i / 20) * TAU))), 0.4)), 0.72, SNOW, MATTE, 9);
    cord(m, [[0, 5, 0], [-0.7, 6.6, 0.2], [-2.3, 7.6, 0.7], [-3.8, 7, 1.3], [-4.5, 5.6, 1.7]], 2.35, RED, MATTE, 14, 0.5);
    m.ball(-4.6, 5.1, 1.75, 0.95, SNOW, MATTE, 12);
  };
  HATS.natal = () => santaHat;
  HERO.Cabeça.chapeu.list.push({ id: 'natal', name: 'Gorro de Natal' });
  HERO_BASE.chapeu = 'natal';
}
