/* ---------- F-35 ----------
   A forma sai das medidas das vistas do desenho e a pintura é o próprio desenho (img/f35.webp).
   Ele só aparece em Havana. Nada na tela avisa: dá para ouvir o caça, ver a sombra crescendo no asfalto e a bomba caindo.
   A explosão pega também a polícia e os prédios */
const F35 = { first: 4, gap: [3.6, 6], aim: 1.8, r: 100, share: 0.2, direct: 50, cityEvery: [0.9, 2.1] };
const f35Mesh = new Mesh((m) => {
  const K = 0.25, // pontos do desenho para medidas do jogo
    W_ = 1344,
    H_ = 756,
    mid = 247,
    X = (px) => (px - 670) * K,
    top = (px, z) => [px / W_, (mid + z) / H_, 0],
    under = (px, z) => [(598 - (1019 - px) * 0.8) / W_, (557 - z * 0.8) / H_, 0],
    side = (sx, sy) => [sx / W_, sy / H_, 0],
    at = (list, v) => {
      if (v <= list[0][0]) return list[0][1];
      for (let i = 1; i < list.length; i++) if (v <= list[i][0]) return lerp(list[i - 1][1], list[i][1], (v - list[i - 1][0]) / (list[i][0] - list[i - 1][0]));
      return list[list.length - 1][1];
    },
    /* meia largura, altura do dorso e fundo da barriga ao longo do corpo */
    half = [[404, 30], [430, 36], [452, 62], [500, 74], [560, 80], [700, 80], [780, 77], [822, 69], [826, 43], [860, 40], [900, 35], [940, 28.5], [970, 23], [1000, 13], [1019, 1]],
    back = [[404, 26], [440, 33], [520, 37], [700, 38], [800, 37], [830, 35], [880, 31], [930, 22], [970, 14], [1000, 7], [1019, 0]],
    belly = [[404, 27], [440, 38], [500, 55], [560, 60], [700, 57], [800, 52], [830, 48], [880, 44], [930, 38], [970, 29], [1000, 14], [1019, 0]],
    stops = [404, 416, 430, 442, 452, 475, 500, 530, 560, 610, 660, 700, 740, 780, 805, 822, 826, 843, 860, 880, 900, 920, 940, 955, 970, 985, 1000, 1010, 1019];
  /* corpo: metade de cima e metade de baixo se encontram na quina lateral */
  for (const [heights, paint, s] of [[back, top, 1], [belly, under, -1]]) {
    const N = 16,
      grid = stops.map((px) =>
        Array.from({ length: N + 1 }, (_, j) => {
          const q = (j / N) * 2 - 1,
            z = at(half, px) * Math.sin((q * Math.PI) / 2),
            y = at(heights, px) * Math.pow(Math.max(0, 1 - Math.abs(Math.sin((q * Math.PI) / 2)) ** 2.3), 0.62);
          return { p: [X(px), s * y * K, z * K], c: paint(px, z * 0.95) };
        }),
      );
    m.skin(grid.map((r) => r.map((v) => v.p)), (i, j) => grid[i][j].c, 2.05, false, [0, 0, 0]);
  }
  /* cabine de vidro, em cima do nariz */
  {
    const len = [808, 818, 832, 850, 870, 890, 910, 926, 938],
      grid = len.map((px) => {
        const t = (px - 808) / 130,
          w = 23 * Math.pow(Math.sin(Math.PI * clamp(t * 0.9 + 0.05, 0, 1)), 0.6),
          h = 25 * Math.pow(Math.max(0, Math.sin(Math.PI * Math.pow(t, 0.8))), 0.75);
        return Array.from({ length: 11 }, (_, j) => {
          const a = (j / 10) * Math.PI;
          return { p: [X(px), (at(back, px) - 9 + h * Math.sin(a) + 3) * K, -Math.cos(a) * w * K], c: top(px, -Math.cos(a) * w * 0.94 - 4) };
        });
      });
    m.skin(grid.map((r) => r.map((v) => v.p)), (i, j) => grid[i][j].c, 2.75, false, [X(870), 0, 0]);
  }
  /* asas e estabilizadores: placas finas com a vista de cima no dorso e a de baixo na barriga */
  const plate = (pts, y, thick, tipY = y) => {
    const far = Math.max(...pts.map((p) => Math.abs(p[1]))),
      root = Math.min(...pts.map((p) => Math.abs(p[1]))),
      c = [pts.reduce((s, p) => s + p[0], 0) / pts.length, pts.reduce((s, p) => s + p[1], 0) / pts.length],
      lift = (z) => lerp(y, tipY, (Math.abs(z) - root) / (far - root));
    for (const s of [1, -1])
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i],
          b = pts[(i + 1) % pts.length],
          paint = s > 0 ? top : under,
          v = [a, b, c].map((p, k) => ({ p: [X(p[0]), (lift(p[1]) + (k === 2 ? s * thick : 0)) * K, p[1] * K], n: unit([(p[0] - c[0]) * 0.0016, s, (p[1] - c[1]) * 0.0012]), c: paint(...p) }));
        m.tris.push({ v, mat: 2.05 });
      }
  };
  for (const s of [-1, 1]) {
    const tip = s < 0 ? 221 : 211;
    plate([[705, s * 76], [664, s * (s < 0 ? 98 : 92)], [577, s * tip], [508, s * tip], [476, s * 72]], -2, 5, -6);
    plate([[505, s * 62], [448, s * (s < 0 ? 100 : 92)], [410, s * (s < 0 ? 147 : 138)], [352, s * (s < 0 ? 147 : 138)], [328, s * 47], [426, s * 36]], -3, 3);
    /* cauda inclinada para fora, pintada com a vista de lado */
    const fin = [[842, 486], [768, 412], [723, 412], [754, 488]],
      P_ = ([sx, sy], w) => {
        const h = (490 - sy) * 1.2;
        return [X(1019 - (1276 - sx) * 1.195), (h + 14) * K, s * (52 + h * 0.36 + w) * K];
      };
    for (const w of [1.6, -1.6]) {
      const v = fin.map((f) => ({ p: P_(f, w), n: unit([0, -0.34 * Math.sign(w), s * Math.sign(w)]), c: side(clamp(f[0], 736, 832), clamp(f[1], 418, 482)) }));
      for (const t of [[0, 1, 2], [0, 2, 3]]) m.tris.push({ v: t.map((e) => v[e]), mat: 2.05 });
    }
    /* boca das entradas de ar */
    m.loft([[[X(823), 5, s * 10.6], [X(823), -9.5, s * 10.6], [X(823), -7, s * 16.4], [X(823), 3, s * 16.6]], [[X(827), 5, s * 11], [X(827), -9, s * 11], [X(812), -7, s * 16.6], [X(812), 3, s * 16.8]]], '#15181d', MATTE);
  }
  /* bocal do motor, com a pós-combustão acesa */
  const ring = (px, r) => Array.from({ length: 18 }, (_, i) => [X(px), Math.cos((i / 18) * TAU) * r * K, Math.sin((i / 18) * TAU) * r * K]);
  m.skin([ring(408, 30), ring(396, 29), ring(384, 25)], '#6d6157', PAINT);
  m.face(ring(386, 23), '#ff9a3a', LIT, [X(420), 0, 0]);
});
f35Mesh.sheet = 'f35';
{
  const img = $('f35Skin'),
    load = () => (sheets.f35 = texture(img, gl.CLAMP_TO_EDGE));
  if (img.complete && img.naturalWidth) load();
  else img.addEventListener('load', load);
}

/* ---------- ataque ---------- */
/* o avião cruza a cidade e chega em cima do alvo junto com a bomba */
function f35Pass(x, y, t, a) {
  const v = 1500;
  t -= 0.75; // passa antes de a bomba chegar ao chão
  war.jets.push({ kind: 'f35', x: x - Math.cos(a) * v * t, y: y - Math.sin(a) * v * t, vx: Math.cos(a) * v, vy: Math.sin(a) * v, h: 235, life: t + 1.5 });
}
/* bomba na rua, no caminho de quem dirige: dá para frear, acelerar ou dobrar a esquina */
function f35Strike() {
  const n = hunt.closed ? 3 : hunt.strikes > 1 ? 2 : 1,
    sp = Math.hypot(P.vx, P.vy),
    a = sp > 60 ? Math.atan2(P.vy, P.vx) : P.a;
  let spot = null;
  for (let i = 0; i < n; i++) {
    const t = F35.aim + i * 0.45,
      far = Math.min(sp * F35.aim * 0.78, 600) + i * 210;
    let [x, y] = [P.x + Math.cos(a) * far, P.y + Math.sin(a) * far];
    /* sempre no asfalto: o ponto de rua mais próximo do previsto */
    const [u, v] = toTown(town, x, y);
    if (fieldAt(townField.road, u, v) > -8) {
      let best = 1e9,
        near = [u, v];
      for (const s of townMap.streets)
        for (let k = 0; k + 1 < s.pts.length; k++) {
          const [p, q] = [s.pts[k], s.pts[k + 1]],
            dx = q[0] - p[0],
            dy = q[1] - p[1],
            w = clamp(((u - p[0]) * dx + (v - p[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1),
            d = Math.hypot(p[0] + dx * w - u, p[1] + dy * w - v);
          if (d < best) [best, near] = [d, [p[0] + dx * w, p[1] + dy * w]];
        }
      [x, y] = fromTown(town, ...near);
    }
    if (war.zones.some((z) => Math.hypot(z.x - x, z.y - y) < 120)) continue;
    war.zones.push({ x, y, r: F35.r, t, all: t, share: F35.share, bomb: true });
    spot ||= [x, y, t];
  }
  if (!spot) return;
  const dir_ = rnd(0, TAU);
  for (const z of war.zones) if (z.bomb) z.a ??= dir_;
  f35Pass(...spot, dir_);
  hunt.strikes = (hunt.strikes || 0) + 1;
  jetSound();
}
/* o resto do bombardeio cai nos quarteirões em volta: o prédio vira escombro e fica soltando fumaça */
function hitBlock() {
  const [pu, pv] = toTown(town, P.x, P.y),
    list = PLACES.havana.look.blocks.map((b, i) => [b, i, Math.hypot(b.x - pu, b.y - pv)]).filter(([b, i, d]) => b.homes.length && d > 330 && d < 1000 && !town.ruins.has(i));
  if (!list.length || town.ruins.size > 60) return;
  const [b, i] = list[(Math.random() * list.length) | 0],
    [x, y] = fromTown(town, b.x, b.y);
  town.ruins.set(i, T);
  sparks(x, y, 14);
  part(4, x, y, 0, 0, 0.5, 190, '#ffd25a');
  for (let k = 0; k < 10; k++) part(3, x + rnd(-90, 90), y + rnd(-90, 90), rnd(-90, 90), rnd(-90, 90), rnd(0.4, 0.9), rnd(26, 48));
  for (let k = 0; k < 7; k++) smoke(x + rnd(-100, 100), y + rnd(-100, 100), '#8d8478', rnd(20, 36));
  const d = Math.hypot(x - P.x, y - P.y);
  shake = Math.max(shake, 7 * (1 - d / 1100));
  bombSound(x, y);
}
function updateF35(dt, alive) {
  if (!town || !town.place.f35) return;
  if (!bombs.clips.length) loadBombs();
  if (!alive || !hunt.in || !town || !townField || nsHere() || arrest) return;
  town.ruins ||= new Map();
  hunt.cityT = (hunt.cityT ?? 1.5) - dt;
  if (hunt.cityT <= 0) {
    hunt.cityT = rnd(...F35.cityEvery);
    hitBlock();
  }
  if (P.ghost > 0) return;
  hunt.f35T = (hunt.f35T ?? F35.first) - dt;
  if (hunt.f35T > 0) return;
  hunt.f35T = rnd(...F35.gap) * (hunt.closed ? 0.7 : 1) * (foot ? 1.7 : 1);
  f35Strike();
}
/* cinco explosões diferentes, sorteadas sem repetir a anterior. Longe chega atrasada, mais baixa e abafada */
const bombs = { clips: [], last: -1, out: null, playing: 0 };
function loadBombs() {
  if (!AC || bombs.clips.length) return;
  for (let i = 0; i < 5; i++)
    fetch('som/bomba-' + (i + 1) + '.mp3')
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error('HTTP ' + r.status))))
      .then((b) => AC.decodeAudioData(b))
      .then((b) => (bombs.clips[i] = b))
      .catch(() => {});
  bombs.clips.length = 5;
}
function bombSound(x, y) {
  if (!AC || muted) return;
  loadBombs();
  const ready = [0, 1, 2, 3, 4].filter((i) => bombs.clips[i] && i !== bombs.last);
  if (!ready.length) return boom();
  if (bombs.playing > 5) return;
  wake();
  if (!bombs.out) {
    /* várias ao mesmo tempo não podem estourar o alto-falante */
    bombs.out = AC.createDynamicsCompressor();
    bombs.out.threshold.value = -14;
    bombs.out.ratio.value = 8;
    bombs.out.connect(AC.destination);
  }
  const i = (bombs.last = ready[(Math.random() * ready.length) | 0]),
    near = clamp(1 - Math.hypot(x - P.x, y - P.y) / 1500, 0.16, 1),
    src = AC.createBufferSource(),
    air = AC.createBiquadFilter(),
    pan = AC.createStereoPanner(),
    vol = AC.createGain();
  src.buffer = bombs.clips[i];
  src.playbackRate.value = rnd(0.88, 1.1);
  air.type = 'lowpass';
  air.frequency.value = 500 + 13000 * near ** 3;
  pan.pan.value = clamp((x - P.x) / 600, -0.8, 0.8);
  vol.gain.value = 0.95 * near ** 1.3;
  src.connect(air).connect(pan).connect(vol).connect(bombs.out);
  bombs.playing++;
  src.onended = () => bombs.playing--;
  src.start(AC.currentTime + (1 - near) * 0.35);
}
/* entulho por cima do quarteirão que caiu */
const rubbleMesh = new Mesh((m) => {
  for (let i = 0; i < 16; i++) {
    const a = hash(i, 1) * TAU,
      r = Math.sqrt(hash(i, 2)) * 40,
      s = 7 + hash(i, 3) * 13;
    m.at(Math.cos(a) * r, -3, Math.sin(a) * r, 1, hash(i, 5) * TAU, () => m.box(0, 0, 0, s * 1.5, s * (0.5 + hash(i, 4) * 0.7), s, ['#6f665c', '#8b8074', '#4d4742', '#9a7f68', '#7d8a88'][i % 5], MATTE, 0.6 + hash(i, 6) * 0.35, 0.5 + hash(i, 7) * 0.4));
  }
  for (let i = 0; i < 6; i++) m.rod([hash(i, 8) * 60 - 30, 0, hash(i, 9) * 60 - 30], [hash(i, 10) * 70 - 35, 14 + hash(i, 11) * 14, hash(i, 12) * 70 - 35], 1.1, '#3a3532', MATTE, 5);
});
function drawF35(j, now) {
  const a = Math.atan2(j.vy, j.vx),
    ca = Math.cos(a),
    sa = Math.sin(a);
  put(f35Mesh, j.x, j.h, j.y, a, { s: 1.12, roll: Math.sin(now / 600) * 0.05, tint: [0.66, 0.68, 0.73] });
  for (let i = 0; i < 5; i++) billboard(CELL.soft, j.x - ca * (84 + i * 15), j.h, j.y - sa * (84 + i * 15), 15 - i * 2.2, i < 2 ? '#cfe4ff' : '#ff9a4a', 0.85 - i * 0.15, true);
}
/* fogo e coluna de fumaça nos quarteirões atingidos */
function drawRuins(t, now, reach) {
  if (!t.ruins) return;
  for (const i of t.ruins.keys()) {
    const b = PLACES.havana.look.blocks[i],
      [x, y] = fromTown(t, b.x, b.y);
    if (Math.abs(x - camX) > reach || Math.abs(y - camY) > reach) continue;
    for (const [n, h] of b.homes.entries()) {
      if (n % 3 || n > 14) continue;
      const [hx, hy] = fromTown(t, (h.x0 + h.x1) / 2, (h.y0 + h.y1) / 2);
      put(rubbleMesh, hx, h.top * 0.18, hy, n * 1.7 + i, { s: clamp((h.x1 - h.x0 + h.y1 - h.y0) / 150, 0.45, 1.3) });
    }
    for (let k = 0; k < 5; k++) {
      const q = (now / 3600 + k / 5 + i * 0.37) % 1;
      billboard(CELL.smoke, x + q * 46 + Math.sin(k * 2.3 + i) * 26, 18 + q * 150, y - q * 30, 26 + q * 48, '#2b2826', 0.5 * (1 - q), false, q * 2 + k);
    }
    for (let k = 0; k < 3; k++) billboard(CELL.smoke, x + Math.sin(k * 2.6 + i) * 44, 22 + Math.abs(Math.sin(now / 160 + k)) * 9, y + Math.cos(k * 2.1 + i) * 40, 17, k % 2 ? '#ffb04a' : '#ff6a2a', 0.8, true, now / 400 + k);
    addLight(x, 46, y, 260, '#ff8a3a', 0.8 + 0.25 * Math.sin(now / 90 + i) + scene.night);
  }
}
