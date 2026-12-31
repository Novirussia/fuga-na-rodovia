/* ---------- vilarejos ----------
   Poucos, escondidos fora da rodovia e em lugares novos a cada partida. Na beira da pista só há uma plaquinha
   de madeira e uma estrada de terra. No meio de cada um, um baú com um item que não existe em outro lugar */
const VILLAGE = { every: 16000, chance: 0.6, room: 300 };
let villageSeed = 0;
const villages = new Map();
function resetVillages() {
  villageSeed = Math.random() * 900;
  villages.clear();
}
/* o vilarejo do trecho n, ou null */
function villageOf(n) {
  if (villages.has(n)) return villages.get(n);
  const h = (k) => hash(n + villageSeed, k + 0.5);
  let v = null;
  const y = -(n + 0.35 + h(2) * 0.4) * VILLAGE.every;
  if (h(1) < VILLAGE.chance && !townSpot(y, 2600)) {
    const
      side = h(3) < 0.5 ? -1 : 1,
      gate = y + 330;
    v = {
      y,
      x: roadX(y) + side * (ROAD / 2 + 720 + h(4) * 420),
      side,
      b: biomeAt(y),
      sign: { x: roadX(gate + 170) + side * (ROAD / 2 + 26), y: gate + 170 },
      open: false,
      seen: false,
      props: [],
    };
    v.path = [
      [roadX(gate) + side * (ROAD / 2 - 6), gate],
      [roadX(gate) + side * (ROAD / 2 + 240), gate - 60],
      [v.x - side * 250, y + 130],
      [v.x, y + 34],
    ];
    const add = (mesh, dx, dy, r, yaw, sc = 1) => v.props.push({ mesh, x: v.x + dx, y: v.y + dy, r: r * sc, yaw, sc, b: v.b, t: 3, v: 0.5 });
    const entry = Math.atan2(118, -side * 250), // por onde a estrada chega
      style = HOMES[BIOMES[v.b].snow > 0.3 ? 3 : v.b],
      homes = 5 + Math.floor(h(5) * 3);
    for (let i = 0; i < homes; i++) {
      /* em roda, deixando livre o lado da estrada */
      const a = entry + lerp(0.75, TAU - 0.75, homes > 1 ? i / (homes - 1) : 0.5),
        far = 165 + h(10 + i) * 45;
      add(style[i % 2], Math.cos(a) * far, Math.sin(a) * far, 40, a + Math.PI, 0.9 + h(20 + i) * 0.2);
      if (i % 2) add(hayMesh, Math.cos(a + 0.3) * (far - 62), Math.sin(a + 0.3) * (far - 62), 11, h(30 + i) * TAU);
    }
    for (let i = 0; i < 9; i++) {
      const a = entry + lerp(0.6, TAU - 0.6, i / 8);
      add(fenceMesh, Math.cos(a) * 262, Math.sin(a) * 262, 13, a + Math.PI / 2);
    }
    add(wellMesh, -side * 6, -92, 19, 0);
    for (const s of [-1, 1]) add(torchMesh, s * 34, 12, 5, 0);
    v.props.push({ mesh: woodSign, ...v.sign, r: 5, yaw: side > 0 ? 0 : Math.PI, sc: 1, b: v.b, t: 3, v: 0.5 });
  }
  villages.set(n, v);
  if (villages.size > 40) villages.delete(villages.keys().next().value);
  return v;
}
const villageIndex = (y) => Math.floor(-y / VILLAGE.every);
function nearVillage(y, reach = 1100) {
  for (const n of [villageIndex(y - reach), villageIndex(y + reach)]) {
    const v = n >= 0 && villageOf(n);
    if (v && Math.abs(v.y - y) < reach) return v;
  }
  return null;
}
/* abre espaço para as casas e para a estrada de terra */
function onVillage(v, x, y, extra = 0) {
  if (Math.hypot(x - v.x, y - v.y) < VILLAGE.room + extra) return true;
  for (let i = 0; i + 1 < v.path.length; i++) {
    const [ax, ay] = v.path[i],
      dx = v.path[i + 1][0] - ax,
      dy = v.path[i + 1][1] - ay,
      t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy), 0, 1);
    if (Math.hypot(ax + dx * t - x, ay + dy * t - y) < 46 + extra) return true;
  }
  return Math.hypot(x - v.sign.x, y - v.sign.y) < 40 + extra;
}

/* ---------- modelos ---------- */
const home3d = (wall, roof, { flat = false, snow = false, door = '#4a2f1d' } = {}) =>
  new Mesh((m) => {
    const w = 27,
      d = 22;
    m.box(0, -30, 0, w * 2, flat ? 70 : 62, d * 2, wall, MATTE);
    if (flat) {
      m.box(0, 39, 0, w * 2 + 4, 5, d * 2 + 4, roof, MATTE);
      for (const z of [-14, -5, 5, 14]) m.rod([-w - 6, 34, z], [w + 6, 34, z], 1.5, '#6b4526', MATTE, 6);
      m.box(-12, 44, -8, 18, 14, 16, wall, MATTE);
    } else {
      const gable = (x) => [
        [x, 32, -d],
        [x, 54, 0],
        [x, 32, d],
      ];
      m.loft([gable(-w), gable(w)], wall, MATTE);
      for (const s of [-1, 1]) {
        const slab = (x, o, t) => [
          [x, 27 + o, s * (d + 6)],
          [x, 55 + o, 0],
          [x, 55 + o + t, 0],
          [x, 27 + o + t, s * (d + 6)],
        ];
        m.loft([slab(-w - 5, 0, 3), slab(w + 5, 0, 3)], roof, MATTE);
        if (snow) m.loft([slab(-w - 4, 3, 4), slab(w + 4, 3, 4)], '#f2f7fb', SATIN);
      }
      m.box(-14, 40, -9, 9, 26, 9, '#7a4a3a');
    }
    /* porta e janelas acesas, viradas para o largo */
    m.box(w, 0, 0, 2, 22, 12, door, SATIN);
    m.ball(w + 1.6, 11, 3.6, 1, '#e0b23c', PAINT, 6);
    for (const z of [-14, 14]) {
      m.box(w, 11, z, 1.6, 10, 9, '#ffcf70', LIT);
      m.box(w + 0.8, 11, z, 1.2, 10, 1, '#f4f0e6');
    }
    for (const s of [-1, 1])
      for (const x of [-13, 11]) {
        m.box(x, 11, s * d, 11, 10, 1.6, '#ffcf70', LIT);
        m.box(x, 11, s * (d + 0.8), 1, 10, 1.2, '#f4f0e6');
      }
  });
const HOMES = [
  [home3d('#d9a878', '#a86c43', { flat: true }), home3d('#c98f63', '#8d5633', { flat: true, door: '#2f6f74' })],
  [home3d('#7c5535', '#8c3b26'), home3d('#94683f', '#3f5a34', { door: '#8c3b26' })],
  [home3d('#8a4a3c', '#3a3f4c'), home3d('#6d7485', '#5a2f2a', { door: '#c9a13a' })],
  [home3d('#6b4a33', '#4a3a32', { snow: true }), home3d('#8f3430', '#40281f', { snow: true, door: '#d9dfe6' })],
];
const fenceMesh = new Mesh((m) => {
  for (const x of [-34, 0, 34]) m.box(x, -14, 0, 4, 32, 4, '#7a5636', MATTE, 0.8, 0.8);
  for (const y of [5, 12]) m.box(0, y, 0, 76, 3, 2.2, '#96704a');
});
const hayMesh = new Mesh((m) => {
  m.rod([-9, 9, 0], [9, 9, 0], 10, '#d9b24c', MATTE, 14);
  for (const x of [-9.4, 9.4]) m.rod([x, 9, 0], [x * 1.02, 9, 0], 7, '#b98f35', MATTE, 14);
});
const wellMesh = new Mesh((m) => {
  m.cone(0, -12, 0, 17, 16, 24, 12, '#8d929c', MATTE, 0.97);
  m.cone(0, 12, 0, 12, 12, 0.6, 12, '#17364a', GLASS);
  for (const x of [-14, 14]) m.box(x, 6, 0, 3, 32, 3, '#6b4526');
  m.rod([-14, 34, 0], [14, 34, 0], 2, '#6b4526', MATTE, 8);
  m.rod([0, 34, 0], [0, 22, 0], 0.6, '#d8c9a4');
  m.cone(0, 16, 0, 3, 4, 6, 8, '#8a5a34');
  m.cone(0, 38, 0, 23, 2, 15, 4, '#8c3b26', MATTE, 1, Math.PI / 4);
});
const torchMesh = new Mesh((m) => {
  m.rod([0, -10, 0], [0, 30, 0], 1.8, '#5d3f28', MATTE, 7);
  m.cone(0, 30, 0, 2.4, 4.4, 6, 8, '#3a3f4b', SATIN);
  m.ball(0, 38, 0, 4, '#ff9a2e', LIT, 8, 1.5);
});
const woodSign = new Mesh((m) => {
  m.box(0, -10, 0, 4, 44, 4, '#6b4a2e', MATTE, 0.9, 0.9);
  m.box(-2, 22, 0, 30, 11, 3, '#a87b4b');
  m.loft([[[13, 33, -1.5], [13, 22, -1.5], [22, 27.5, -1.5]], [[13, 33, 1.5], [13, 22, 1.5], [22, 27.5, 1.5]]], '#a87b4b');
  for (const s of [-1, 1]) {
    m.box(-6, 24.6, s * 1.7, 9, 5, 0.6, '#5d3a20');
    m.loft([[[-12, 29.6, s * 1.5], [-6, 33, s * 1.5], [0, 29.6, s * 1.5]], [[-12, 29.6, s * 2.1], [-6, 33, s * 2.1], [0, 29.6, s * 2.1]]], '#5d3a20');
  }
});
const chestBase = (m) => {
  m.box(0, 0, 0, 24, 13, 17, '#7a4522', SATIN);
  for (const x of [-10.5, 0, 10.5]) m.box(x, -0.2, 0, 3, 13.6, 18, '#e0b23c', PAINT);
  m.box(0, 11, 0, 25, 2.2, 18, '#e0b23c', PAINT);
};
const chestLid = (m) => {
  const arc = (x) => Array.from({ length: 9 }, (_, i) => [x, Math.sin((i / 8) * Math.PI) * 8, -Math.cos((i / 8) * Math.PI) * 8.6]);
  m.loft([arc(-12), arc(12)], '#8f5229', SATIN);
  for (const x of [-10.5, 0, 10.5]) m.loft([arc(x - 1.5), arc(x + 1.5)].map((r) => r.map(([a, b, c]) => [a, b * 1.07, c * 1.05])), '#e0b23c', PAINT);
};
const chestShut = new Mesh((m) => {
    chestBase(m);
    m.at(0, 13, 0, 1, 0, () => chestLid(m));
    m.box(0, 9.6, 9, 5, 6.4, 2, '#f4cf5a', PAINT);
    m.box(0, 11.4, 10, 1.4, 2.6, 0.8, '#2a1a0c');
  }),
  chestOpen = new Mesh((m) => {
    chestBase(m);
    m.box(0, 11.6, 0, 20, 2.4, 13, '#ffe066', LIT);
    /* tampa em pé, atrás */
    const keep = m.move;
    m.move = ([x, y, z]) => keep([x, 13 + z + 8, -9 - y]);
    chestLid(m);
    m.move = keep;
  });
for (const m of [fenceMesh, hayMesh, woodSign, torchMesh]) breakable(m, false, 'wood', '#96704a', '#d9b24c');

/* ---------- item especial ---------- */
const TREASURE = [
  { name: 'FANTASMA', info: 'A polícia perdeu você de vista', col: '#58e6d9', radio: 'fantasma', use: () => (P.ghost = 14) },
  { name: 'FÚRIA', info: 'Passe por cima de tudo', col: '#ff5a2e', radio: 'furia', use: () => ((P.nitro = 10), (P.shield = 11)) },
  {
    name: 'APAGÃO',
    info: 'Todas as viaturas pararam',
    col: '#ffb224',
    radio: 'apagao',
    use() {
      pulse = 0.5;
      for (const c of [...cops, ...units, ...officers]) {
        c.stun = 6;
        c.aim = c.burst = 0;
        if (!c.goal) c.hp -= 25;
      }
      if (heli) heli.life = Math.min(heli.life, 0);
      for (const h of war.ns) h.life = Math.min(h.life, 0);
      war.missiles = [];
    },
  },
];
function openChest(v) {
  v.open = true;
  const list = foot ? [TREASURE[2]] : TREASURE,
    t = list[(Math.random() * list.length) | 0],
    cash = pay(60) + pay(450);
  P.hp = P.max;
  P.flat = 0;
  if (foot) {
    foot.can = true;
    foot.breath = 1;
  } else P.fuel = 100;
  t.use();
  got++;
  score += 25;
  earn(cash);
  say(t.name + '! ' + t.info);
  radio(t.radio);
  for (let i = 0; i < 26; i++) part(1, v.x, v.y, rnd(-300, 300), rnd(-300, 300), rnd(0.4, 0.8), 3, i % 2 ? '#ffe066' : t.col);
  part(4, v.x, v.y, 0, 0, 0.5, 120, t.col);
  [523, 659, 784, 1047].forEach((f, i) => beep(f, 0.16, i * 0.09, 0.05, 'triangle'));
}
function updateVillages(dt, alive) {
  if (P.ghost > 0) P.ghost -= dt;
  const v = nearVillage(P.y, 700);
  if (!v || !alive) return;
  const d = Math.hypot(v.x - P.x, v.y - P.y);
  if (d < 430 && !v.seen) {
    v.seen = true;
    say('VILAREJO ENCONTRADO!');
    radio('vila');
  }
  if (!v.open && !P.air && d < 46) openChest(v);
}
function drawVillage(now) {
  const v = nearVillage(camY, cam.range + 700);
  if (!v) return;
  const dirt = BIOMES[v.b].snow ? '#9aa6b4' : v.b === 2 ? '#5b5348' : '#8a6238';
  for (let i = 0; i + 1 < v.path.length; i++) {
    const [ax, ay] = v.path[i],
      [bx, by] = v.path[i + 1],
      n = Math.ceil(Math.hypot(bx - ax, by - ay) / 45);
    for (let k = 0; k < n; k++) {
      const p = (t) => [lerp(ax, bx, t), lerp(ay, by, t)],
        [x1, y1] = p(k / n),
        [x2, y2] = p((k + 1) / n);
      if (Math.abs(y1 - camY) > cam.range + 80 || Math.abs(x1 - camX) > cam.range + 80) continue;
      ribbon(x1, y1, x2, y2, 24, dirt, 0.5, false);
    }
  }
  if (Math.hypot(v.x - camX, v.y - camY) > cam.range + 320) return;
  const y = groundAt(v.x, v.y);
  decal(CELL.smoke, v.x, v.y, 150, dirt, 0.55, false);
  put(v.open ? chestOpen : chestShut, v.x, y, v.y, v.side > 0 ? 0.35 : -0.35, { s: 1.25 });
  for (const s of [-1, 1]) {
    const x = v.x + s * 34,
      f = 1 + Math.sin(now / 70 + s * 2) * 0.12;
    billboard(CELL.soft, x, y + 40, v.y + 12, 16 * f, '#ffb04a', 0.6, true);
  }
  addLight(v.x, y + 44, v.y + 12, 240, '#ffb04a', 0.9 + scene.night);
  /* fumaça das chaminés: dá para notar de longe */
  if (v.b)
    v.props.slice(0, 1).forEach((o) => {
      for (let i = 0; i < 4; i++) {
        const q = (now / 2600 + i / 4) % 1;
        billboard(CELL.smoke, o.x + q * 24, groundAt(o.x, o.y) + 72 + q * 70, o.y - q * 18, 10 + q * 22, '#cfd6de', 0.4 * (1 - q), false, q * 2);
      }
    });
  if (v.open) return;
  const glow = 0.75 + Math.sin(now / 260) * 0.2;
  decal(CELL.ring, v.x, v.y, 40 + Math.sin(now / 260) * 4, '#ffe066', glow, true);
  decal(CELL.soft, v.x, v.y, 90, '#ffc93a', 0.6 * glow, true);
  for (let i = 0; i < 5; i++) billboard(CELL.soft, v.x, y + 24 + i * 24, v.y, 24 - i * 3, '#ffe066', 0.34 * glow * (1 - i / 6), true);
}
