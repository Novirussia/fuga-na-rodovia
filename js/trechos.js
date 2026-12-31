/* ---------- túnel e ponte: regras ----------
   De tempos em tempos a rodovia entra numa montanha ou atravessa um rio. No túnel não há acostamento e o céu
   perde você por alguns segundos; na ponte dá para jogar viatura na água. Só existe no modo fuga */
const TRECHO = { first: 4000, base: 4300, every: 6500, len: 2200, ramp: 180, shelter: 8 };
let trechoSeed = 0,
  trechoLast = null; // o último que foi anunciado
const trechoList = new Map();
function resetTrechos() {
  trechoSeed = Math.random() * 900;
  trechoList.clear();
  trechoLast = null;
}
/* o trecho número n, ou null quando cairia em cima de Havana ou de um vilarejo */
function trechoOf(n) {
  if (trechoList.has(n)) return trechoList.get(n);
  const h = hash(n * 3.7 + trechoSeed, 2.3),
    south = n ? -(TRECHO.base + n * TRECHO.every + h * 900) : -(TRECHO.first + h * 400),
    north = south - TRECHO.len,
    mid = south - TRECHO.len / 2,
    tunnel = (n + (hash(trechoSeed, 7.1) < 0.5 ? 0 : 1)) % 2 === 0;
  let t = null;
  if (![south, mid, north].some((y) => townSpot(y, 2300)) && !nearVillage(mid, 2000))
    t = {
      n,
      kind: tunnel ? 'tunel' : 'ponte',
      south,
      north,
      height: tunnel ? 150 : -95,
      reach: tunnel ? 260 : 60, // o barranco do rio é curto, para a água aparecer na tela do celular
      used: 0, // quanto do esconderijo já foi gasto
      said: false,
      told: false,
      open: 0, // teto aberto, para enxergar o carro
      cones: null,
    };
  trechoList.set(n, t);
  return t;
}
/* o trecho que passa por y, com folga. Chamada o tempo todo: tem que ser barata */
function trechoNear(y, slack = 0) {
  if (policeMode()) return null;
  const base = Math.floor((-y - TRECHO.first) / TRECHO.every);
  for (let n = Math.max(0, base - 1); n <= base + 1; n++) {
    const t = trechoOf(n);
    if (t && y <= t.south + slack && y >= t.north - slack) return t;
  }
  return null;
}
const trechoAt = (y) => trechoNear(y, 0);
/* você está debaixo da montanha? */
function trechoRoof() {
  const t = trechoAt(P.y);
  return t && t.kind === 'tunel' && Math.abs(P.x - roadX(P.y)) < ROAD / 2 + 40 ? t : null;
}
/* e o teto ainda esconde você de quem está no céu? */
function trechoHide() {
  const t = trechoRoof();
  return Boolean(t) && t.used < TRECHO.shelter;
}
const trechoStep = (a, b, v) => {
  const k = clamp((v - a) / (b - a), 0, 1);
  return k * k * (3 - 2 * k);
};
/* a montanha e o rio no relevo. Igual a relief() em gl.js; "e" é a distância até a beira da pista */
function trechoGround(e, y, h) {
  const t = trechoNear(y, 0);
  if (!t) return h;
  const q = trechoStep(0, TRECHO.ramp, Math.min(t.south - y, y - t.north));
  return Math.max(h * (1 - q) + t.height * q * trechoStep(40, t.reach, e), -70);
}
/* na ponte a câmera abre um pouco, para mostrar o rio dos dois lados. Entra e sai aos poucos */
function trechoZoom() {
  const t = trechoNear(P.y, 400);
  if (!t || t.kind !== 'ponte' || foot) return 1;
  return 1 + 0.2 * trechoStep(-350, 150, Math.min(t.south - P.y, P.y - t.north));
}
/* a câmera dentro de um trecho; na prisão ela não gira, para não entrar na parede nem no morro */
function trechoCamera(goal) {
  goal.dist *= trechoZoom();
  if (arrest && trechoAt(P.y)) goal.yaw = 0;
}
/* o que a placa de vídeo precisa saber */
function trechoUniform(y) {
  const t = trechoNear(y, 1700);
  return t ? [t.south, t.north, t.height, t.reach] : [-1e7, 1e7, 0, 260];
}
/* onde não nasce enfeite no chão: no rio e no corte da montanha */
function trechoBare(x, y) {
  const t = trechoAt(y);
  return Boolean(t) && (t.kind === 'ponte' || Math.abs(x - roadX(y)) - ROAD / 2 < 230);
}
/* cones de obra: fecham um lado da pista no miolo do túnel */
function trechoCones(t) {
  if (t.cones) return t.cones;
  const side = hash(t.n + trechoSeed, 4.4) < 0.5 ? -1 : 1,
    count = 5 + (hash(t.n + trechoSeed, 5.5) < 0.5 ? 0 : 1),
    start = t.south - TRECHO.len * 0.36,
    gap = (TRECHO.len * 0.28) / (count - 1);
  t.cones = Array.from({ length: count }, (_, i) => {
    const y = start - i * gap;
    return { mesh: trechoConeMesh, x: roadX(y) + side * ROAD * (0.46 - 0.13 * Math.min(i, 2)), y, b: biomeAt(y), t: 3, v: 0.5, sc: 1, yaw: 0, r: 8 };
  });
  return t.cones;
}
/* tira o cenário do caminho e põe os cones. i é o mesmo pedaço de 150 de cell() */
function trechoCell(c, i) {
  const t = trechoNear(i * 150 + 75, 200);
  if (!t) return c;
  const tunnel = t.kind === 'tunel',
    edge = tunnel ? 70 : 20,
    keep = tunnel ? 230 : 1e9;
  c = c.filter((o) => o.y > t.south + edge || o.y < t.north - edge || Math.abs(o.x - roadX(o.y)) - ROAD / 2 > keep);
  if (tunnel) c.push(...trechoCones(t).filter((o) => Math.floor(o.y / 150) === i));
  return c;
}
/* caiu da ponte: vai para o rio. Quem destrói e paga é a regra de sempre */
function trechoSplash(c, x, side) {
  c.x = x;
  c.hp = 0;
  c.vx = side * 90;
  c.vy *= 0.25;
  for (let i = 0; i < 14; i++) smoke(c.x + rnd(-26, 26), c.y + rnd(-30, 30), '#e4f4ff', rnd(10, 22));
  debris(c.x, c.y, 16, '#bfe4ff');
  part(4, c.x, c.y, 0, 0, 0.6, 120, '#cdeeff');
}
/* parede e guarda-corpo: mantém carro ou pessoa na pista; devolve a força da batida */
function trechoPush(c) {
  const t = trechoAt(c.y);
  if (!t) return 0;
  const mid = roadX(c.y),
    s = c.x < mid ? -1 : 1,
    lim = ROAD / 2 + 8 - c.w / 2,
    over = Math.abs(c.x - mid) - lim;
  if (over <= 0) return 0;
  /* normal da pista neste ponto, apontando para fora */
  const k = (roadX(c.y + 20) - roadX(c.y - 20)) / 40,
    len = Math.hypot(1, k),
    nx = s / len,
    ny = (-s * k) / len,
    out = c.vx * nx + c.vy * ny;
  if (t.kind === 'ponte' && out > 130 && cops.includes(c) && c.t.mass <= 3 && Math.min(t.south - c.y, c.y - t.north) > 120 && Math.hypot(P.x - c.x, P.y - c.y) < 110) {
    trechoSplash(c, mid + s * (ROAD / 2 + 68), s);
    return out;
  }
  if (over > 30 && (c.py > t.south || c.py < t.north)) {
    /* veio de fora da pista: para na face da montanha (ou no barranco) e escorrega para a estrada */
    c.y = c.py > t.south ? t.south + 0.5 : t.north - 0.5;
    c.vy = 0;
    c.x -= s * Math.min(14, over);
    return 0;
  }
  /* muito longe só acontece com quem acabou de ser colocado: volta direto para a pista */
  if (c !== P && over > 70) {
    c.x = mid + s * (lim - 12);
    c.vx *= 0.3;
    return 0;
  }
  c.x -= s * Math.min(14, over);
  if (out <= 0) return 0;
  c.vx -= 1.12 * out * nx;
  c.vy -= 1.12 * out * ny;
  if (Math.hypot(c.vx, c.vy) > 40) c.a += clamp(wrap(Math.atan2(c.vy, c.vx) - c.a), -0.1, 0.1);
  if (c === P && !foot && out > 170 && T - (P.railAt ?? -9) > 0.5) {
    P.railAt = T;
    sparks(P.x + nx * 14, P.y + ny * 14, 8);
    P.flash = 0.1;
    crash('metal');
    hurt(Math.min(4, out * 0.009));
  }
  return out;
}
/* viatura que chega perto de um trecho vem por trás, já na pista */
function trechoPlace(c) {
  if (!trechoNear(P.y, 700)) return false;
  const way = P.vy > 60 ? 1 : -1;
  let R = 450;
  do {
    R += 40;
    c.y = c.py = P.y - way * R;
    c.x = c.px = roadX(c.y) + rnd(-0.34, 0.34) * ROAD;
  } while (R < 1350 && onScreen(c.x, c.y, 60));
  c.a = c.pa = Math.atan2(way * 60, roadX(c.y + way * 60) - roadX(c.y));
  c.vx = Math.cos(c.a) * c.t.max * pace() * 0.85;
  c.vy = Math.sin(c.a) * c.t.max * pace() * 0.85;
  c.aim = c.burst = c.lane = 0;
  return true;
}
function updateTrechos(dt, alive) {
  const near = trechoNear(P.y, 950);
  if (near && !near.told && alive && !trechoAt(P.y)) {
    near.told = true;
    trechoLast = near;
    say(near.kind === 'tunel' ? 'TÚNEL À FRENTE!' : 'PONTE À FRENTE! Jogue as viaturas no rio');
  }
  /* foi embora: se voltar, avisa de novo */
  if (trechoLast && (P.y > trechoLast.south + 1600 || P.y < trechoLast.north - 1600)) {
    trechoLast.told = false;
    trechoLast = null;
  }
  const roof = alive && trechoRoof();
  if (roof && roof.used < TRECHO.shelter) {
    if (!roof.said && ((heli && heli.life > 0) || nsHere())) {
      roof.said = true;
      say('O HELICÓPTERO PERDEU VOCÊ!');
    }
    roof.used += dt;
    if (roof.said && roof.used >= TRECHO.shelter) say('ELES ACHARAM VOCÊ!');
    /* o que o céu já tinha atirado fica na pedra */
    else shots = shots.filter((s) => !s.high && !s.ns);
  }
  /* nada de spikes aqui dentro, e a segurança contratada não atravessa parede */
  if (strips.length) strips = strips.filter((s) => !trechoAt(s.y));
  for (const c of guards) trechoPush(c);
  for (const c of guardMen) trechoPush(c);
}
