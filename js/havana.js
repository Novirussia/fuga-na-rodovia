/* ---------- cidades ----------
   Havana e Nossa Senhora da Glória usam o mesmo motor. Cada uma tem mapa, luz, casas e regras próprias.
   Um pedaço de verdade do Vedado ao lado da rodovia: ruas, quadras, prédios e mar saem do OpenStreetMap
   (js/havana-data.js). Entra quem quiser: as esquinas escondem o carro e a polícia precisa procurar */
const TOWN = { gap: 190, cell: 10, hide: 6, calm: 13, stay: 70, prizes: 2, view: 640 };
/* medidas da cidade: x cresce para o mar, y acompanha a rodovia */
/* cidade que se repete: enquanto "loop_" vale, passar da borda é entrar na mesma cidade de novo, sem emenda */
let loop_ = null;
const around = (d, size) => d - size * Math.round(d / size), // caminho mais curto dando a volta
  wrapTo = (v, from, size) => from + (((v - from) % size) + size) % size,
  nearU = (d) => (loop_ ? around(d, loop_[0]) : d),
  nearV = (d) => (loop_ ? around(d, loop_[1]) : d);
function readTown(DATA, ways_) {
  const [TV0, TV1, TU0] = DATA.size;
  const pts = (a, from = 0) => {
      const o = [];
      let u = 0,
        v = 0;
      for (let i = from; i < a.length; i += 2) o.push([(u += a[i + 1]) - TU0, (v += a[i])]);
      return o;
    },
    nodes = [],
    links = [];
  for (let i = 0; i < DATA.nodes.length; i += 2) nodes.push([DATA.nodes[i + 1] - TU0, DATA.nodes[i]]);
  for (const _ of nodes) links.push([]);
  for (let i = 0; i < DATA.edges.length; i += 2) {
    const [a, b] = [DATA.edges[i], DATA.edges[i + 1]],
      gap = (k) => (DATA.loop ? around(nodes[a][k] - nodes[b][k], DATA.loop[k]) : nodes[a][k] - nodes[b][k]),
      d = Math.hypot(gap(0), gap(1));
    links[a].push([b, d]);
    links[b].push([a, d]);
  }
  const coast = pts(DATA.coast).filter((p) => p[1] > TV0 - 60 && p[1] < TV1 + 40),
    streets = DATA.streets.map((s) => ({ name: DATA.names[s[0]], half: s[1], pts: pts(s, 2) })),
    ways = [], // entradas com placa
    gates = []; // toda rua que chega até a rodovia
  /* nas pontas a costa abre para fora, e o mar nunca chega perto da rodovia */
  if (coast.length) {
    coast.unshift([5700, TV0 - 860]);
    coast.push([5700, TV1 + 860]);
  }
  for (const s of streets)
    for (let i = 0; i + 1 < s.pts.length; i++) {
      const [a, b] = [s.pts[i], s.pts[i + 1]];
      if ((a[0] - 60) * (b[0] - 60) >= 0 || Math.abs(a[1] - b[1]) > 60) continue;
      const at = lerp(a[1], b[1], (60 - a[0]) / (b[0] - a[0]));
      if (!gates.some((w) => Math.abs(w - at) < 40)) gates.push(at);
      if (!ways.some((w) => Math.abs(w - at) < 700)) ways.push(at);
    }
  return { nodes, links, coast, streets, gates, ways: ways_ || ways.sort((a, b) => a - b), blocks: DATA.blocks.map((b) => pts(b)), grass: DATA.grass.map((b) => pts(b)), homes: DATA.homes.map((h) => ({ floors: h[0], pts: pts(h, 1) })) };
}
/* área coberta pelo mapa de distâncias: "box" */
const makePlace = (id, DATA, o) => ({ id, V0: DATA.size[0], V1: DATA.size[1], box: { x: -120, y: DATA.size[0] - 900, w: o.wide, h: DATA.size[1] - DATA.size[0] + 1800 }, map: readTown(DATA, o.ways), field: null, look: null, ...o });
const PLACES = {
  havana: makePlace('havana', HAVANA, { wide: 5720, label: 'HAVANA', hello: 'LA HABANA', f35: true }),
  gloria: makePlace('gloria', GLORIA, { wide: 6130, loop: GLORIA.loop, label: 'GLÓRIA', hello: 'NOSSA SENHORA DA GLÓRIA', force: true, ways: [-2690, -1487, 5, 1014] }),
};
/* onde cada uma aparece na partida: Havana duas vezes, Glória uma */
const TOWN_STOPS = [
  [PLACES.havana, 9000],
  [PLACES.gloria, 31200],
  [PLACES.havana, 56000],
];
/* a cidade em uso. townAt() troca quando o jogador chega perto de outra */
let place_ = null,
  TV0,
  TV1,
  TOWN_BOX,
  townMap,
  townField;
function usePlace(q) {
  if (place_ === q) return;
  place_ = q;
  [TV0, TV1, TOWN_BOX, townMap, townField] = [q.V0, q.V1, q.box, q.map, q.field];
}
usePlace(PLACES.havana);
const inside = (poly, x, y) => {
  let r = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [ax, ay] = poly[i],
      [bx, by] = poly[j];
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) r = !r;
  }
  return r;
};
const segDist = (x, y, a, b) => {
  const dx = b[0] - a[0],
    dy = b[1] - a[1],
    t = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1);
  return Math.hypot(a[0] + dx * t - x, a[1] + dy * t - y);
};
/* mapa de distâncias: até o asfalto, a quadra, o mar e o gramado. Serve para desenhar o chão e para bater nas paredes */
function buildField() {
  if (!townField) for (const _ of fieldSteps(place_));
}
/* em pedaços: feito aos poucos enquanto a tela inicial está aberta, para não travar na chegada */
function* fieldSteps(place) {
  const { map: townMap, box: TOWN_BOX, V0: TV0, V1: TV1 } = place,
    C = TOWN.cell,
    nx = TOWN_BOX.w / C,
    ny = Math.ceil(TOWN_BOX.h / C),
    FAR = 99,
    layer = () => new Float32Array(nx * ny).fill(FAR),
    [road, block, sea, grass] = [layer(), layer(), layer(), layer()];
  const each = (x0, y0, x1, y1, fn) => {
    for (let j = Math.max(0, Math.floor((y0 - TOWN_BOX.y) / C)); j < Math.min(ny, Math.ceil((y1 - TOWN_BOX.y) / C) + 1); j++)
      for (let i = Math.max(0, Math.floor((x0 - TOWN_BOX.x) / C)); i < Math.min(nx, Math.ceil((x1 - TOWN_BOX.x) / C) + 1); i++) fn(j * nx + i, TOWN_BOX.x + (i + 0.5) * C, TOWN_BOX.y + (j + 0.5) * C);
  };
  for (const s of townMap.streets)
    for (let n = 0; n + 1 < s.pts.length; n++) {
      const len = Math.hypot(s.pts[n + 1][0] - s.pts[n][0], s.pts[n + 1][1] - s.pts[n][1]),
        cuts = Math.ceil(len / 260),
        at = (t) => [lerp(s.pts[n][0], s.pts[n + 1][0], t), lerp(s.pts[n][1], s.pts[n + 1][1], t)];
      for (let k = 0; k < cuts; k++) {
        const a = at(k / cuts),
          b = at((k + 1) / cuts),
          m = s.half + 82;
        each(Math.min(a[0], b[0]) - m, Math.min(a[1], b[1]) - m, Math.max(a[0], b[0]) + m, Math.max(a[1], b[1]) + m, (q, x, y) => (road[q] = Math.min(road[q], segDist(x, y, a, b) - s.half)));
      }
      yield;
    }
  for (const [list, out] of [[townMap.blocks, block], [townMap.grass, grass]])
    for (const poly of list) {
      const xs = poly.map((p) => p[0]),
        ys = poly.map((p) => p[1]);
      each(Math.min(...xs) - 82, Math.min(...ys) - 82, Math.max(...xs) + 82, Math.max(...ys) + 82, (q, x, y) => {
        let d = 1e9;
        for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) d = Math.min(d, segDist(x, y, poly[i], poly[j]));
        out[q] = Math.min(out[q], inside(poly, x, y) ? -d : d);
      });
      yield;
    }
  /* o mar fica do lado de fora da linha da costa */
  const shore = [...townMap.coast, [9000, TV1 + 900], [9000, TV0 - 900]];
  for (let j = 0; townMap.coast.length && j < ny; j++) {
    const y = TOWN_BOX.y + (j + 0.5) * C,
      near = townMap.coast.map((p, i) => [p, townMap.coast[i + 1]]).filter(([a, b]) => b && Math.min(a[1], b[1]) < y + 100 && Math.max(a[1], b[1]) > y - 100);
    const cuts = []; // onde a linha da costa cruza esta fileira
    for (let i = 0; i < shore.length; i++) {
      const [a, b] = [shore[i], shore[(i + 1) % shore.length]];
      if (a[1] > y !== b[1] > y) cuts.push(((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]);
    }
    if (j % 24 === 0) yield;
    for (let i = 0; i < nx; i++) {
      const x = TOWN_BOX.x + (i + 0.5) * C;
      let d = FAR,
        wet = false;
      for (const q of cuts) if (q > x) wet = !wet;
      for (const [a, b] of near) if (Math.min(a[0], b[0]) < x + 100 && Math.max(a[0], b[0]) > x - 100) d = Math.min(d, segDist(x, y, a, b));
      sea[j * nx + i] = wet ? -d : d;
    }
  }
  const px = new ImageData(nx, ny);
  [road, block, sea, grass].forEach((l, k) => l.forEach((d, i) => (px.data[i * 4 + k] = 128 + d * 1.6)));
  place.field = { nx, ny, road, block, sea, grass, px, tex: null };
  if (place === place_) townField = place.field;
}
/* valor suave do mapa no ponto; fora dele não há parede */
function fieldAt(list, x, y) {
  if (loop_) {
    x = wrapTo(x, 0, loop_[0]);
    y = wrapTo(y, TV0, loop_[1]);
  }
  const F = townField,
    i = (x - TOWN_BOX.x) / TOWN.cell - 0.5,
    j = (y - TOWN_BOX.y) / TOWN.cell - 0.5;
  if (i < 0 || j < 0 || j >= F.ny - 1) return 99;
  const a = Math.min(i | 0, F.nx - 2),
    b = j | 0,
    u = Math.min(i - a, 1),
    v = j - b,
    q = b * F.nx + a;
  return lerp(lerp(list[q], list[q + 1], u), lerp(list[q + F.nx], list[q + F.nx + 1], u), v);
}
const wallAt = (x, y) => Math.min(fieldAt(townField.block, x, y), fieldAt(townField.sea, x, y) - 5);

/* ---------- onde ela aparece ---------- */
let townSeed = 0,
  town = null, // a cidade perto do jogador
  hunt = null; // estado da perseguição lá dentro
const towns = new Map();
function resetTown() {
  loop_ = null;
  townSeed = Math.random() * 900;
  towns.clear();
  town = null;
  hunt = newHunt();
}
const newHunt = () => ({ in: false, seen: 0, lost: 0, last: null, calm: 0, time: 0, prizes: 0, closed: false, chased: false, flowT: 0, flow: null, street: '', streetT: 0, name: '', wide: 0 });
/* a cidade cujo trecho passa por y, com folga. "south" é a borda por onde se chega */
function townSpot(y, slack = 1400) {
  if (policeMode()) return null;
  for (let n = 0; n < TOWN_STOPS.length; n++) {
    if (!towns.has(n)) towns.set(n, makeTown(n));
    const t = towns.get(n);
    if (y < t.south + slack && y > t.north - slack) return t;
  }
  return null;
}
function townAt(y, slack) {
  const t = townSpot(y, slack);
  if (t) usePlace(t.place);
  return t;
}
function makeTown(n) {
  const [place, first] = TOWN_STOPS[n],
    { V0: TV0, V1: TV1 } = place;
  const h = (k) => hash(n * 5.3 + townSeed, k + 0.9),
    side = h(1) < 0.5 ? -1 : 1,
    south = -(first + h(2) * 1000),
    north = south - (TV1 - TV0),
    Y = side > 0 ? south - TV1 : south + TV0;
  let far = -1e9;
  for (let y = south; y >= north; y -= 60) far = Math.max(far, roadX(y) * side);
  const X = side * (far + ROAD / 2 + TOWN.gap),
    t = { n, place, side, X, Y, south, north, told: 0, cells: null };
  /* terreno plano da rodovia até o mar */
  const [a, b] = [X - side * 900, X + side * 8600];
  t.flat = [Math.min(a, b), north - 900, Math.max(a, b), south + 900];
  return t;
}
const toTown = (t, x, y) => [(x - t.X) * t.side, (y - t.Y) * t.side],
  fromTown = (t, x, y) => [t.X + x * t.side, t.Y + y * t.side];
/* 0 dentro da cidade, 1 longe dela. Igual a relief() em gl.js */
function townFlat(x, y) {
  const t = townAt(y);
  if (!t) return 1;
  const [a, b, c, d] = t.flat,
    q = clamp(Math.hypot(Math.max(a - x, 0, x - c), Math.max(b - y, 0, y - d)) / 350, 0, 1);
  return q * q * (3 - 2 * q);
}
/* onde não pode nascer árvore, pedra ou placa da rodovia */
function onTown(x, y, extra = 0) {
  if (loop_) return true;
  const t = townAt(y);
  if (!t) return false;
  const [u, v] = toTown(t, x, y);
  if (v < TV0 - 1000 || v > TV1 + 1000 || u < -1500) return false;
  if (u > -70 - extra && v > TV0 - 40 - extra && v < TV1 + 40 + extra) return true;
  if (townField && fieldAt(townField.sea, u, v) < 40 + extra) return true;
  return u < 0 && townMap.gates.some((w) => Math.abs(w - v) < 56 + extra);
}
const inTown = (o) => {
  const t = town;
  if (!t) return false;
  if (loop_) return true;
  const [u, v] = toTown(t, o.x, o.y);
  return u > -20 && v > TV0 - 30 && v < TV1 + 30;
};

/* ---------- paredes, vista e caminhos ---------- */
/* mantém carro ou pessoa fora das quadras e do mar; devolve a força da batida */
function townPush(c) {
  if (!town || !townField) return 0;
  const [u, v] = toTown(town, c.x, c.y);
  if ((!loop_ && (u < -60 || v < TOWN_BOX.y || v > TOWN_BOX.y + TOWN_BOX.h)) || wallAt(u, v) > c.l * 0.5 + c.w + 12) return 0;
  const reach = Math.max(0, (c.l - c.w) * 0.42),
    r = c.w * 0.5 + 2;
  let hit = 0;
  for (const k of reach ? [1, -1, 0] : [0]) {
    const [x, y] = toTown(town, c.x + Math.cos(c.a) * reach * k, c.y + Math.sin(c.a) * reach * k),
      d = wallAt(x, y);
    if (d >= r) continue;
    let gx = wallAt(x + 6, y) - wallAt(x - 6, y),
      gy = wallAt(x, y + 6) - wallAt(x, y - 6);
    const g_ = Math.hypot(gx, gy) || 1;
    gx = (gx / g_) * town.side;
    gy = (gy / g_) * town.side;
    const out = Math.min(r - d, 14);
    c.x += gx * out;
    c.y += gy * out;
    const n = c.vx * gx + c.vy * gy;
    if (n >= 0) continue;
    hit = Math.max(hit, -n);
    c.vx -= 1.12 * n * gx;
    c.vy -= 1.12 * n * gy;
    /* o nariz acompanha a parede, para o carro não ficar preso de frente */
    if (k > 0 && Math.hypot(c.vx, c.vy) > 40) c.a += clamp(wrap(Math.atan2(c.vy, c.vx) - c.a), -0.16, 0.16);
  }
  if (c === P && !foot && hit > 170 && T - (P.wallAt ?? -9) > 0.5) {
    P.wallAt = T;
    sparks(P.x + Math.cos(P.a) * 20, P.y + Math.sin(P.a) * 20, 8);
    P.flash = 0.1;
    crash('metal');
    hurt(Math.min(4, hit * 0.009) * (town.place.force ? 0.5 : 1));
  }
  return hit;
}
/* há prédio ou mar entre os dois pontos? */
function townClear(x0, y0, x1, y1, room = 3) {
  if (!town || !townField) return true;
  const [ax, ay] = toTown(town, x0, y0),
    [bx, by] = [ax + (x1 - x0) * town.side, ay + (y1 - y0) * town.side],
    len = Math.hypot(bx - ax, by - ay);
  for (let s = 0; s < len; ) {
    const d = wallAt(ax + ((bx - ax) * s) / len, ay + ((by - ay) * s) / len);
    if (d < room && s > 14 && s < len - 14) return false;
    s += Math.max(9, Math.min(d, 60));
  }
  return true;
}
/* distância pelas ruas, de todas as esquinas até o ponto */
function townFlow(x, y) {
  const [u, v] = toTown(town, x, y),
    { nodes, links } = townMap,
    dist_ = nodes.map(() => 1e9),
    open = [];
  let near = 1e9,
    first = 0;
  nodes.forEach(([a_, b_], i) => {
    const a = u + nearU(a_ - u),
      b = v + nearV(b_ - v),
      d = Math.hypot(a - u, b - v);
    if (d < near) [near, first] = [d, i];
    if (d < 420 && townClear(x, y, ...fromTown(town, a, b), 12)) open.push(((dist_[i] = d), i));
  });
  if (!open.length) open.push(((dist_[first] = near), first));
  while (open.length) {
    let m = 0;
    for (let i = 1; i < open.length; i++) if (dist_[open[i]] < dist_[open[m]]) m = i;
    const a = open.splice(m, 1)[0];
    for (const [b, d] of links[a])
      if (dist_[a] + d < dist_[b] - 0.1) {
        dist_[b] = dist_[a] + d;
        if (!open.includes(b)) open.push(b);
      }
  }
  return dist_;
}
/* próxima esquina no caminho, ou o próprio alvo quando ele está à vista */
function townWay(c, x, y, flow) {
  if (!town || !townField || !(inTown(c) || inTown({ x, y }))) return [x, y];
  c.wayT = (c.wayT || 0) - 1;
  if (c.wayT > 0 && c.way) return c.way === 'x' ? [x, y] : c.way;
  c.wayT = 7 + ((Math.random() * 5) | 0);
  const room = Math.min(c.w * 0.55, 16);
  if (townClear(c.x, c.y, x, y, room)) return (c.way = 'x'), [x, y];
  const [u, v] = toTown(town, c.x, c.y);
  let best = 1e9,
    pick = null;
  townMap.nodes.forEach(([a_, b_], i) => {
    const a = u + nearU(a_ - u),
      b = v + nearV(b_ - v),
      d = Math.hypot(a - u, b - v);
    if (d > 760 || flow[i] > 1e8) return;
    const cost = d * 0.97 + flow[i];
    if (cost < best && (d < 30 || townClear(c.x, c.y, ...fromTown(town, a, b), room))) [best, pick] = [cost, [a, b]];
  });
  if (pick) c.way = fromTown(town, ...pick);
  else {
    /* num jardim, sem esquina à vista: primeiro volta para a rua */
    const f = (a, b) => fieldAt(townField.road, a, b),
      gx = f(u - 12, v) - f(u + 12, v),
      gy = f(u, v - 12) - f(u, v + 12),
      n = Math.hypot(gx, gy);
    c.way = n > 1 ? fromTown(town, u + (gx / n) * 90, v + (gy / n) * 90) : [x, y];
  }
  return c.way;
}
const flowTo = () => (hunt.flow ||= townFlow(P.x, P.y));
/* caminho de quem corre atrás de você: policial a pé, escolta */
const townPath = (c, x, y) => (town && inTown(P) ? townWay(c, x, y, flowTo()) : [x, y]);
/* ponto da cidade no mundo, na repetição mais perto do jogador */
const nearMe = (a, b) => {
  const [u, v] = toTown(town, P.x, P.y);
  return fromTown(town, u + nearU(a - u), v + nearV(b - v));
};
const randomCorner = (min, max, ok = () => true) => {
  for (let i = 0; i < 60; i++) {
    const [x, y] = nearMe(...townMap.nodes[(Math.random() * townMap.nodes.length) | 0]),
      d = Math.hypot(x - P.x, y - P.y);
    if (d > min && d < max && ok(x, y)) return [x, y];
  }
  return null;
};
const copSees = (c) => !(P.ghost > 0) && c.stun <= 0 && Math.hypot(c.x - P.x, c.y - P.y) < TOWN.view && townClear(c.x, c.y, P.x, P.y);
/* alvo de cada viatura na cidade: vê, persegue; perdeu de vista, vai até onde viu por último e depois ronda */
function townGoal(c, d) {
  /* não pode ficar deste lado da entrada: volta para o seu */
  if (c.quit && town) {
    const [x, y] = fromTown(town, c.t.hot ? 700 : -260, town.place.map.ways[2]);
    c.sees = false;
    return { x, y, calm: true };
  }
  if (!town || !townField || !(inTown(P) || inTown(c))) return null;
  c.sees = copSees(c);
  if (c.sees) c.patrol = null;
  const knows = c.sees || hunt.closed || !inTown(P) || hunt.lost < 1.2;
  if (knows) {
    if (P.ghost > 0 && !hunt.closed) return roam(c);
    c.patrol = null;
    const lead = Math.min(d / 900, 0.4);
    if (c.sees) return { x: P.x + P.vx * lead + (d > 180 ? c.off * 0.5 : 0), y: P.y + P.vy * lead, direct: true };
    const [x, y] = townWay(c, P.x, P.y, flowTo());
    return { x, y };
  }
  if (!c.patrol && hunt.last && Math.hypot(hunt.last.x - c.x, hunt.last.y - c.y) > 110) {
    const [x, y] = townWay(c, hunt.last.x, hunt.last.y, (hunt.last.flow ||= townFlow(hunt.last.x, hunt.last.y)));
    return { x, y };
  }
  return roam(c);
}
function roam(c) {
  if (!c.patrol || Math.hypot(c.patrol.x - c.x, c.patrol.y - c.y) < 90 || (c.patrol.t -= 1 / 60) < 0) {
    const q = randomCorner(150, 1500) || [c.x, c.y];
    c.patrol = { x: q[0], y: q[1], t: 9, flow: townFlow(...q) };
    c.way = null;
  }
  const [x, y] = townWay(c, c.patrol.x, c.patrol.y, c.patrol.flow);
  return { x, y, calm: true };
}
/* viatura nova entra por uma esquina fora da tela */
function placeInTown(c) {
  const q = randomCorner(520, 1500, (x, y) => !onScreen(x, y, 70)) || randomCorner(700, 3000);
  if (!q) return false;
  [c.x, c.y] = [c.px, c.py] = q;
  c.a = c.pa = Math.atan2(P.y - c.y, P.x - c.x);
  c.vx = c.vy = 0;
  c.aim = c.burst = c.lane = 0;
  c.way = c.patrol = null;
  return true;
}
function sendTown(dt) {
  if (inGloria()) return sendCaatinga(dt);
  if (P.ghost > 0 || nsHere() || hunt.calm > 0) return;
  spawnT -= dt;
  if (spawnT > 0 || cops.length >= Math.min(hunt.closed ? 5 : 3, 1 + Math.floor(T / 45))) return;
  spawnCop();
  spawnT = hunt.closed ? 1.8 : Math.max(3, 5.5 - T / 90);
}
/* item no asfalto, à frente de quem dirige pela cidade */
function townBox(k, min = 420, max = 1100) {
  const head = Math.atan2(P.vy, P.vx);
  let best = null;
  for (let i = 0; i < 40; i++) {
    const n = (Math.random() * townMap.nodes.length) | 0,
      link = townMap.links[n][0];
    if (!link) continue;
    const t = rnd(0.2, 0.8),
      [a, b] = [townMap.nodes[n], townMap.nodes[link[0]]],
      [x, y] = nearMe(a[0] + nearU(b[0] - a[0]) * t, a[1] + nearV(b[1] - a[1]) * t),
      d = Math.hypot(x - P.x, y - P.y),
      off = Math.abs(wrap(Math.atan2(y - P.y, x - P.x) - head));
    if (d < min || d > max || boxes.some((o) => Math.hypot(o.x - x, o.y - y) < 260)) continue;
    if (!best || off < best.off) best = { x, y, off };
  }
  if (best) addBox(best.y, k, best.x);
}
function streetName(x, y) {
  const [u, v] = toTown(town, x, y);
  let best = 1e9,
    name = '';
  for (const s of townMap.streets) {
    if (!s.name) continue;
    for (let i = 0; i + 1 < s.pts.length; i++) {
      const [a, b] = [s.pts[i], s.pts[i + 1]];
      if (Math.min(a[0], b[0]) > u + 90 || Math.max(a[0], b[0]) < u - 90 || Math.min(a[1], b[1]) > v + 90 || Math.max(a[1], b[1]) < v - 90) continue;
      /* na esquina vale a rua que segue na direção do carro */
      const turn = Math.abs(Math.sin(Math.atan2(b[1] - a[1], b[0] - a[0]) - P.a)),
        d = segDist(u, v, a, b) - s.half + turn * 60;
      if (d < best) [best, name] = [d, s.name];
    }
  }
  return best < 60 ? name : '';
}
function updateTown(dt, alive) {
  town = townAt(P.y);
  if (!town) return void (hunt.in && (hunt = newHunt()));
  if (!townField) buildField();
  const now = inTown(P) || (hunt.in && inTown({ x: P.x + town.side * 110, y: P.y })), // folga na beirada, para não ficar entrando e saindo
    talk = alive && T - (hunt.toldAt ?? -9) > 5;
  if (now !== hunt.in && talk) hunt.toldAt = T;
  if (!now && alive && !foot && !town.told && P.y < town.south + 1500 && P.y > town.south) {
    town.told = 1;
    say(town.place.label + (town.side > 0 ? ' À DIREITA!' : ' À ESQUERDA!'));
  }
  if (now !== hunt.in) {
    if (now) {
      if (talk) say(town.place.hello);
      hunt.toldAt = T;
      dragon.pilot = 0;
      units = units.filter((u) => onScreen(u.x, u.y, 60));
    } else if (talk) say('DE VOLTA À RODOVIA');
    hunt.in = now;
    hunt.lost = 0;
    hunt.chased = false;
    for (const c of cops) c.way = c.patrol = null;
  }
  hunt.wide += ((now && !foot ? 1 : 0) - hunt.wide) * (1 - Math.exp(-1.8 * dt));
  if ((hunt.flowT -= dt) <= 0) {
    hunt.flowT = 0.35;
    hunt.flow = null;
  }
  if (!now || !alive) return;
  hunt.time += dt;
  hunt.calm -= dt;
  /* sobram poucas viaturas: com as bombas caindo, o resto fica na rodovia */
  const most = town.place.force ? 6 : hunt.closed ? 5 : 3;
  if (cops.length > most) {
    const extra = cops.find((c) => !c.sees && !onScreen(c.x, c.y, 60));
    if (extra) cops.splice(cops.indexOf(extra), 1);
  }
  if ((hunt.streetT -= dt) <= 0) {
    hunt.streetT = 0.25;
    hunt.name = streetName(P.x, P.y);
  }
  /* ninguém mora aqui: depois de um tempo cercam o bairro e sabem onde você está */
  if (!town.place.force && !hunt.closed && hunt.time > TOWN.stay) {
    hunt.closed = true;
    hunt.calm = 0;
    say('CERCO FECHADO! VOLTE PARA A RODOVIA');
    beep(220, 0.3, 0, 0.06, 'sawtooth');
  }
  const seen = cops.some((c) => c.sees) || nsHere() || officers.some((o) => !o.down && townClear(o.x, o.y, P.x, P.y));
  if (seen) {
    hunt.chased = true;
    hunt.lost = 0;
    hunt.last = { x: P.x, y: P.y };
    hunt.calm = Math.min(hunt.calm, 0);
  } else if (hunt.lost < 1.2) hunt.last = { x: P.x, y: P.y };
  if (!seen && hunt.chased && !hunt.closed) {
    hunt.lost += dt;
    if (hunt.lost > TOWN.hide) escaped();
  }
}
function escaped() {
  hunt.chased = false;
  hunt.calm = town && town.place.force ? 5 : TOWN.calm;
  cops = cops.filter((c) => onScreen(c.x, c.y, 60));
  if (heli) heli.life = Math.min(heli.life, 0);
  for (const o of officers) o.leave = true;
  if (hunt.prizes++ >= TOWN.prizes) return say('DESPISTOU DE NOVO!');
  const cash = pay(700);
  earn(cash);
  score += 150;
  P.hp = Math.min(P.max, P.hp + P.max * 0.12);
  say('DESPISTOU A POLÍCIA! + ' + cashFmt(cash));
  [523, 659, 784, 1047].forEach((f, i) => beep(f, 0.14, i * 0.08, 0.05, 'triangle'));
}
/* ---------- direção na cidade ----------
   O volante procura a rua: segurando para um lado, o carro reduz sozinho e entra na próxima esquina que abrir.
   Sem tocar em nada ele acompanha a rua. Com o DRIFT apertado a direção volta a ser toda sua */
function clearAlong(a, reach = 280) {
  const [u, v] = toTown(town, P.x, P.y),
    c = Math.cos(a) * town.side,
    s = Math.sin(a) * town.side,
    r = P.w * 0.5 + 7;
  for (let d = 18; d < reach; ) {
    const w = wallAt(u + c * d, v + s * d),
      need = d < 45 ? r * 0.55 : r;
    if (w < need) return d;
    d += Math.max(10, w - need);
  }
  return reach;
}
function townGuide() {
  let x = input.x + (keys.r ? 1 : 0) - (keys.l ? 1 : 0),
    y = input.y + (keys.dn ? 1 : 0) - (keys.up ? 1 : 0),
    want = P.a;
  if (Math.hypot(x, y) > 0.12) want = Math.atan2(y, x);
  else if (mode === 'setas' && input.side) want = P.a + input.side * 1.2;
  let best = -1e9,
    a = want;
  for (let i = -10; i <= 10; i++) {
    const q = want + i * 0.16,
      value = clearAlong(q) / 280 - Math.abs(i * 0.16) * 0.42 - Math.abs(wrap(q - P.a)) * 0.1 + (P.guide !== undefined && Math.abs(wrap(q - P.guide)) < 0.12 ? 0.08 : 0);
    if (value > best) [best, a] = [value, q];
  }
  P.guide = a;
  /* fica no meio da rua */
  const [u, v] = toTown(town, P.x + Math.cos(a) * 55, P.y + Math.sin(a) * 55),
    px = -Math.sin(a) * 26 * town.side,
    py = Math.cos(a) * 26 * town.side,
    right = wallAt(u + px, v + py),
    left = wallAt(u - px, v - py);
  if (Math.min(left, right) < 44) a += clamp((right - left) * 0.006, -0.22, 0.22);
  const turn_ = Math.abs(wrap(a - P.a)),
    waiting = Math.abs(wrap(want - a)) > 0.6; // quer virar e ainda não abriu a esquina
  return {
    steer: clamp(wrap(a - P.a) * 4, -1, 1),
    max: Math.max(150, Math.min(P.vmax * 0.92, 150 + clearAlong(P.a) * 1.55, turn_ > 0.25 ? 480 - (turn_ - 0.25) * 260 : 1e9, waiting ? 290 : 1e9)),
  };
}
/* ---------- descer do carro ---------- */
function exitButton() {
  if (state !== 'play' || arrest || policeMode()) return;
  if (foot) {
    if (foot.free && Math.hypot(P.x - foot.car.x, P.y - foot.car.y) < 80) backToCar();
    return;
  }
  if (hunt.in) P.leaving = !P.leaving;
}
function leaveInTown() {
  const fuel = P.fuel,
    man = P.man ?? 100;
  P.leaving = false;
  leaveCar(false);
  Object.assign(foot, { free: true, fuel });
  P.hp = man;
  bust = 0;
  spawnT = 2.5;
  setBrake(false);
  say('A PÉ! Esconda-se e volte para o carro');
}
{
  const b = $('bExit');
  b.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    exitButton();
  });
  addEventListener('keydown', (e) => {
    if (!e.repeat && e.key.toLowerCase() === 'c' && !/INPUT/.test(e.target.tagName)) exitButton();
  });
}
function townButtons() {
  const near = foot && foot.free && !arrest && Math.hypot(P.x - foot.car.x, P.y - foot.car.y) < 80,
    drive_ = hunt.in && !foot && !arrest && state === 'play' && !policeMode();
  set('bExit', near ? 'ENTRAR' : drive_ ? (P.leaving ? 'PARANDO' : 'DESCER') : '', (e, v) => ((e.hidden = !v), v && (e.textContent = v), e.classList.toggle('on', v === 'PARANDO')));
  if (hudCache.townDrive !== drive_) {
    hudCache.townDrive = drive_;
    document.body.classList.toggle('town', drive_);
    if (!drive_ && !policeMode()) setBrake(false);
  }
}
/* seta grande até a próxima entrada, com a distância */
function drawEntrance(me, px, py, rx, ry, now) {
  if (!town || hunt.in || foot || arrest || state !== 'play') return;
  const way = P.vy > 100 ? 1 : -1;
  let best = 1900,
    goal = null;
  for (const w of townMap.ways) {
    const [x, y] = fromTown(town, -60, w),
      d = (y - py) * way;
    if (d > -30 && d < best) [best, goal] = [d, { x, y }];
  }
  if (goal) carArrow(goal, me, px, py, rx, ry, now, { col: '#17a34a', label: best < 120 ? 'ENTRE AQUI' : town.place.label + ' ' + Math.round(best / 110) * 10 + ' m', size: 1.05 });
}
/* placa da rua, tempo escondido e a saída mais próxima */
function drawTownHud(arrow, px, py, now) {
  if (!town || !hunt.in || arrest) return;
  let exit = null,
    near = 1e9;
  for (const w of townMap.ways) {
    const [x, y] = fromTown(town, -90, w),
      d = Math.hypot(x - px, y - py);
    if (d < near) [near, exit] = [d, [x, y]];
  }
  if (exit && !loop_) arrow(...exit, '#43d17a', 'S');
  const y = 262;
  g.save();
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  if (hunt.name) {
    g.font = '700 14px system-ui,sans-serif';
    const w = g.measureText(hunt.name).width + 24;
    g.fillStyle = '#f4f6fb';
    g.beginPath();
    g.roundRect(W / 2 - w / 2 - 2, y - 14, w + 4, 28, 6);
    g.fill();
    g.fillStyle = '#15479c';
    g.beginPath();
    g.roundRect(W / 2 - w / 2, y - 12, w, 24, 5);
    g.fill();
    g.fillStyle = '#fff';
    g.fillText(hunt.name, W / 2, y + 1);
  }
  const text = hunt.closed ? 'CERCO FECHADO' : hunt.chased && hunt.lost > 0.6 ? 'FORA DA VISTA' : '';
  if (text) {
    g.font = '700 12px system-ui,sans-serif';
    g.fillStyle = '#10141dcc';
    g.fillRect(W / 2 - 62, y + 20, 124, hunt.closed ? 20 : 27);
    g.fillStyle = hunt.closed ? (((now / 300) | 0) % 2 ? '#ff6a5e' : '#fff') : '#7df0a5';
    g.fillText(text, W / 2, y + 31);
    if (!hunt.closed) g.fillRect(W / 2 - 56, y + 40, 112 * clamp(hunt.lost / TOWN.hide, 0, 1), 4);
  }
  g.restore();
}
/* prepara o mapa nos momentos livres */
{
  const steps = (function* () {
      for (const q of Object.values(PLACES)) if (!q.field) yield* fieldSteps(q);
    })(),
    idle = window.requestIdleCallback || ((fn) => setTimeout(() => fn({ timeRemaining: () => 6 }), 60)),
    work = (free) => {
      do if (steps.next().done) return;
      while (free.timeRemaining() > 4);
      idle(work);
    };
  setTimeout(() => idle(work), 1200);
}
