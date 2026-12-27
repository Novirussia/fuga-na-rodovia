/* ---------- Dragão E9 ----------
   Hipercarro elétrico. SALTO tira o carro do chão sem rampa; PILOTO dirige sozinho por até 20 segundos.
   Só ele acelera a mais: joystick para a frente, seta para cima no teclado ou na tela */
const DRAGON = { hop: 9, pilot: 20, rest: 20, boost: 1.24 };
const dragon = { hop: 0, pilot: 0, rest: 0, plan: 0, steer: 0, push: false, path: [] };
const hasDragon = () => P.kind === 'dragao' && !foot && !policeMode();
/* o carro da partida é elétrico, mesmo com o motorista a pé */
const electric = () => (foot ? foot.car : P).kind === 'dragao' && !policeMode();
function resetDragon() {
  dragon.hop = dragon.rest = 2;
  dragon.pilot = dragon.plan = dragon.steer = 0;
  dragon.push = false;
  dragon.path = [];
  P.push = 0;
}
function hop() {
  if (state !== 'play' || arrest || !hasDragon() || dragon.hop > 0 || P.air || P.fuel <= 0) return;
  dragon.hop = DRAGON.hop;
  P.air = P.hopping = true;
  P.vz = 235;
  P.slow = 0.75;
  P.from = { y: P.y, dir: P.vy > 0 ? 1 : -1 };
  whoosh();
  for (let i = 0; i < 12; i++) part(1, P.x, P.y, rnd(-200, 200), rnd(-200, 200), 0.4, 3, '#ff9a2e');
  part(4, P.x, P.y, 0, 0, 0.35, 70, '#ff9a2e');
}
function pilot() {
  if (state !== 'play' || arrest || !hasDragon()) return;
  /* desligou antes do fim: a contagem volta inteira. Usou os 20 segundos: espera recarregar */
  if (dragon.pilot > 0) return stopPilot(0);
  if (dragon.rest > 0) return;
  dragon.pilot = DRAGON.pilot;
  dragon.plan = 0;
  dragon.steer = P.steer;
  say('PILOTO AUTOMÁTICO');
  [660, 990, 1320].forEach((f, i) => beep(f, 0.08, i * 0.07, 0.04, 'sine'));
}
function stopPilot(rest) {
  dragon.pilot = 0;
  dragon.rest = rest;
  dragon.push = false;
  dragon.path = [];
  say('Piloto desligado: é com você');
  beep(440, 0.12, 0, 0.04, 'sine');
}
/* quem está acelerando a mais: o piloto ou a pessoa, empurrando para onde o carro aponta */
function wantsPush() {
  if (!hasDragon() || P.fuel <= 0 || P.giveUp) return false;
  if (dragon.pilot > 0) return dragon.push;
  if (input.up) return true;
  const x = input.x + (keys.r ? 1 : 0) - (keys.l ? 1 : 0),
    y = input.y + (keys.dn ? 1 : 0) - (keys.up ? 1 : 0);
  return Math.hypot(x, y) > 0.8 && Math.abs(wrap(Math.atan2(y, x) - P.a)) < 0.5;
}

/* ---------- piloto automático ----------
   Dez vezes por segundo ele ensaia várias manobras com a física do próprio carro, prevê para onde
   cada viatura vai e fica com a que termina mais inteira. Também busca raio, reparo e escudo no caminho */
const PLAN = { step: 0.08, steps: 21, turns: [-1, -0.7, -0.45, -0.25, -0.12, 0, 0.12, 0.25, 0.45, 0.7, 1] };
function scan(way) {
  const still = [],
    moving = [],
    prizes = [],
    near = (o, m = 1250) => Math.abs(o.x - P.x) < m && Math.abs(o.y - P.y) < m;
  for (const u of units) if (near(u)) still.push([u.x, u.y, u.w * 0.5 + 22, 5]);
  for (const q of barriers) if (near(q)) still.push([q.x, q.y, 34, 3]);
  for (const z of war.zones) if (near(z)) still.push([z.x, z.y, z.r + 14, z.small ? 1 : 4]);
  for (const m of war.missiles) if (near(m) && m.lock) moving.push({ x: m.x, y: m.y, vx: Math.cos(m.a) * m.v, vy: Math.sin(m.a) * m.v, top: m.v, lazy: false });
  for (let i = Math.floor((P.y - 1250) / 150); i <= Math.floor((P.y + 1250) / 150); i++)
    for (const o of cell(i)) {
      if (o.gone || !near(o)) continue;
      const brk = propMesh(o).brk;
      still.push([o.x, o.y, o.r + P.w * 0.6, brk && !brk.heavy ? 0.5 : 4]);
    }
  for (const c of cops) if (near(c, 900) && !(P.ghost > 0)) moving.push({ x: c.x, y: c.y, vx: c.vx, vy: c.vy, top: c.t.max * pace() * 1.2, lazy: c.stun > 0 });
  for (const o of boxes) {
    if (!near(o, 1100)) continue;
    const worth = o.k === 'G' ? (P.fuel < 65 ? 4 : 0.8) : o.k === '+' ? (P.hp < P.max * 0.75 ? 3.5 : 0.7) : o.k === 'E' ? 1.8 : o.k === 'P' && cops.length > 2 ? 1.6 : 1;
    if ((o.y - P.y) * way > -60) prizes.push([o.x, o.y, worth]);
  }
  return { still, moving, prizes, nails: strips.filter((q) => !q.ally && near(q)) };
}
/* ensaia uma manobra: vira por meio segundo e depois volta para o rumo da pista */
function rehearse(turn, push, way, world, keep) {
  const { step, steps } = PLAN,
    max = P.vmax * (P.nitro > 0 ? 1.42 : 1) * (push ? DRAGON.boost : 1) * (P.flat > 0 ? 0.66 : 1),
    chase = world.moving.map((c) => ({ ...c })),
    got = new Set();
  let { x, y, a, vx, vy } = P,
    cost = 0,
    first = 9;
  for (let i = 1; i <= steps; i++) {
    const t = i * step,
      sp = Math.hypot(vx, vy),
      ahead = clamp(sp * 0.6, 160, 420),
      lane = clamp((x - roadX(y)) / ROAD, -0.3, 0.3) * ROAD,
      home = Math.atan2(way * ahead, roadX(y + way * ahead) + lane - x),
      s = t < 0.5 ? turn : clamp(wrap(home - a) * 3, -1, 1);
    a += s * P.turn * clamp(0.6 + sp / 300, 0, 1) * step;
    const v = sp + clamp(max - sp, -200 * step, P.acc * step),
      hold = 1 - Math.exp(-11 * wetGrip() * step);
    vx += (Math.cos(a) * v - vx) * hold;
    vy += (Math.sin(a) * v - vy) * hold;
    x += vx * step;
    y += vy * step;
    if (keep) keep.push([x, y]);
    const soon = 1.35 - t * 0.45,
      hit = (w) => {
        cost += w * soon;
        if (w > 1 && t < first) first = t;
      };
    for (const [ox, oy, r, w] of world.still) {
      const dx = x - ox,
        dy = y - oy;
      if (Math.abs(dx) > r + 30 || Math.abs(dy) > r + 30) continue;
      const gap = Math.hypot(dx, dy) - r;
      if (gap < 0) hit(w);
      else if (gap < 26) cost += w * 0.16 * (1 - gap / 26) * soon;
    }
    for (const q of world.nails) if (Math.abs(y - q.y) < 26 + Math.abs(vy) * step * 0.5 && Math.abs(x - q.x) < q.len / 2 + 22) hit(P.flat > 0 ? 0.6 : 3.2);
    for (const c of chase) {
      const dx = x + vx * 0.25 - c.x,
        dy = y + vy * 0.25 - c.y,
        d = Math.hypot(dx, dy) || 1,
        k = c.lazy ? 0 : 1 - Math.exp(-2.6 * step);
      c.vx += ((dx / d) * c.top - c.vx) * k;
      c.vy += ((dy / d) * c.top - c.vy) * k;
      c.x += c.vx * step;
      c.y += c.vy * step;
      const gap = Math.hypot(x - c.x, y - c.y) - 42;
      if (gap < 34) cost += (gap < 0 ? 1 : 0.35 * (1 - gap / 34)) * (0.5 + Math.hypot(vx - c.vx, vy - c.vy) / 330) * soon;
    }
    for (const q of world.prizes)
      if (!got.has(q) && Math.abs(x - q[0]) < 38 && Math.abs(y - q[1]) < 44) {
        got.add(q);
        cost -= q[2];
      }
    /* perto da borda já começa a pesar; fora da pista pesa bem mais */
    const side = Math.abs(x - roadX(y)) / (ROAD / 2);
    if (side > 0.72) cost += (side - 0.72) * (side > 1 ? 1.5 : 0.5);
  }
  /* avançar vale; terminar torto ou parado, não */
  cost -= ((y - P.y) * way) / 900;
  cost += Math.abs(wrap(a - Math.atan2(way, 0))) * 0.5 + Math.abs(turn) * 0.12 + Math.abs(turn - dragon.steer) * 0.22;
  return { cost, turn, push, first };
}
function pilotSteer(dt) {
  dragon.plan -= dt;
  if (dragon.plan <= 0) {
    dragon.plan = 0.1;
    const way = (Math.abs(P.vy) > 60 ? P.vy : Math.sin(P.a)) > 0 ? 1 : -1,
      world = scan(way);
    let best = null;
    for (const push of P.fuel > 22 ? [false, true] : [false])
      for (const turn of PLAN.turns) {
        const r = rehearse(turn, push, way, world);
        if (!best || r.cost < best.cost) best = r;
      }
    dragon.goal = best.turn;
    dragon.push = best.push;
    dragon.path = [];
    rehearse(best.turn, best.push, way, world, dragon.path);
    /* nenhuma manobra escapa e a batida é agora: pula por cima */
    if (best.first < 0.42 && best.cost > 2.5 && dragon.hop <= 0 && !P.air) hop();
  }
  dragon.steer += (dragon.goal - dragon.steer) * (1 - Math.exp(-14 * dt));
  return dragon.steer;
}
function updateDragon(dt) {
  if (!hasDragon()) return;
  P.push += ((wantsPush() ? 1 : 0) - P.push) * (1 - Math.exp(-6 * dt));
  dragon.hop = Math.max(0, dragon.hop - dt);
  if (dragon.pilot > 0) {
    dragon.pilot -= dt;
    if (dragon.pilot <= 0) stopPilot(DRAGON.rest);
  } else dragon.rest = Math.max(0, dragon.rest - dt);
  if (P.push > 0.5 && !P.air)
    for (const s of [-1, 1])
      if (Math.random() < 0.6) part(1, P.x - Math.cos(P.a) * 30 + Math.sin(P.a) * s * 9, P.y - Math.sin(P.a) * 30 - Math.cos(P.a) * s * 9, -P.vx * 0.15 + rnd(-40, 40), -P.vy * 0.15 + rnd(-40, 40), 0.3, 3, '#7ff0ff');
}
function drawDragon(px, py, ph, now) {
  if (!hasDragon()) return;
  if (P.push > 0.3) {
    addLight(px - Math.cos(P.a) * 34, ph + 12, py - Math.sin(P.a) * 34, 120, '#7ff0ff', P.push);
    decal(CELL.soft, px - Math.cos(P.a) * 40, py - Math.sin(P.a) * 40, 34, '#38d9ff', 0.8 * P.push, true);
  }
  if (dragon.pilot <= 0) return;
  decal(CELL.ring, px, py, 46 + Math.sin(now / 160) * 4, '#38d9ff', 0.6 + Math.sin(now / 110) * 0.2, true, ph + 1);
  addLight(px, ph + 26, py, 190, '#38d9ff', 0.8);
  /* o caminho que ele escolheu, desenhado no asfalto */
  dragon.path.forEach(([x, y], i) => {
    if (i > 1 && i % 2 && Math.hypot(x - px, y - py) > 50) decal(CELL.soft, x, y, 13 - i * 0.3, '#38d9ff', 0.95 - i * 0.035, true);
  });
}
function dragonButtons() {
  const on = hasDragon() && state === 'play' && !arrest,
    tag = (id, name, wait, active, off) =>
      set(id, on ? (active ? 'on' + Math.ceil(dragon.pilot) : wait > 0 ? 'w' + Math.ceil(wait) : 'ok') : '', (e, v) => {
        e.hidden = !v;
        if (!v) return;
        e.classList.toggle('wait', v[0] === 'w');
        e.classList.toggle('on', v[0] === 'o' && v[1] === 'n');
        e.textContent = v === 'ok' ? name : (v[0] === 'o' ? off : name) + '\n' + v.replace(/\D/g, '') + 's';
      });
  tag('bHop', 'SALTO', dragon.hop, false);
  tag('bPilot', 'PILOTO', dragon.rest, dragon.pilot > 0, 'DESLIGAR');
  set('padUp', hasDragon(), (e, v) => (e.hidden = !v));
}
for (const [id, fn] of [
  ['bHop', hop],
  ['bPilot', pilot],
])
  $(id).addEventListener('pointerdown', (e) => {
    e.preventDefault();
    fn();
  });
addEventListener('keydown', (e) => {
  if (e.repeat || /INPUT/.test(e.target.tagName)) return;
  if (/^e$/i.test(e.key)) hop();
  if (/^q$/i.test(e.key)) pilot();
});
