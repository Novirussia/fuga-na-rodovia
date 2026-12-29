/* ---------- garagem em 3D ----------
   Sala com os carros do jogador: o escolhido gira na plataforma e os outros ficam estacionados atrás */
let roomOn = false;
let roomId = null; // carro na plataforma
let roomAt = 0; // posição dele na lista, para quando ele sumir
let roomYaw = 0;
let roomHold = 0; // segundos sem girar sozinho depois de arrastar
let roomKey = ''; // o que está escrito no painel
let roomDrag = null;
const roomStill = matchMedia('(prefers-reduced-motion: reduce)');
const roomTop = 6; // altura da plataforma
/* vagas atrás da plataforma, as que aparecem melhor primeiro */
const roomSlots = [[-58, -106], [58, -106], [-31, -182], [31, -182], [-94, -176], [94, -176]];

/* ---------- peças da sala ---------- */
/* contorno das paredes visto de cima: laterais retas e fundo arredondado */
const roomWall = (() => {
  const half = [
    [275, 440],
    [275, 180],
  ];
  for (let i = 0; i <= 14; i++) {
    const a = (i / 14) * (Math.PI / 2);
    half.push([275 * Math.pow(Math.max(0, Math.cos(a)), 0.6), -80 - 175 * Math.pow(Math.sin(a), 0.6)]);
  }
  const all = [...half, ...half.slice(0, -1).reverse().map(([x, z]) => [-x, z])];
  /* para cada ponto, a direção que aponta para dentro da sala */
  return all.map(([x, z], i) => {
    const a = all[Math.max(0, i - 1)],
      b = all[Math.min(all.length - 1, i + 1)],
      dx = b[0] - a[0],
      dz = b[1] - a[1],
      n = Math.hypot(dx, dz) || 1;
    return { x, z, ix: dz / n, iz: -dx / n };
  });
})();
const roomLine = (y, off) => roomWall.map((p) => [p.x + p.ix * off, y, p.z + p.iz * off]);
/* volta redonda em torno de um ponto */
const roomRing = (x, y, z, r, n = 32) =>
  Array.from({ length: n }, (_, i) => [x + Math.cos((i / n) * TAU) * r, y, z + Math.sin((i / n) * TAU) * r]);
/* retângulo de cantos redondos */
const roomRound = (x, y, z, hw, hd, r) => {
  const out = [];
  [[1, 1], [-1, 1], [-1, -1], [1, -1]].forEach(([sx, sz], k) => {
    for (let i = 0; i <= 5; i++) {
      const a = ((k + i / 5) * Math.PI) / 2;
      out.push([x + sx * (hw - r) + Math.cos(a) * r, y, z + sz * (hd - r) + Math.sin(a) * r]);
    }
  });
  return out;
};
/* bloco arredondado, com a quina de cima macia */
const roomBlock = (m, x, y, z, hw, hh, hd, r, col, mat) =>
  m.skin(
    [
      roomRound(x, y, z, hw - 1, hd - 1, r),
      roomRound(x, y + 1, z, hw, hd, r),
      roomRound(x, y + hh - 1, z, hw, hd, r),
      roomRound(x, y + hh, z, hw - 1, hd - 1, r),
    ],
    col,
    mat,
    true,
  );
const roomTyre = (m, x, y, z) =>
  m.skin(
    Array.from({ length: 13 }, (_, i) => {
      const a = (i / 12) * TAU;
      return roomRing(x, y + Math.sin(a) * 4.4, z, 12.5 + Math.cos(a) * 4.8, 24);
    }),
    '#17181c',
    0.22,
  );

const roomShell = new Mesh((m) => {
  /* piso encerado */
  m.face(roomLine(1.5, 0), '#2b2725', 0.46, [0, -40, 0]);
  /* parede com rodapé escuro, filete e a quina do teto curvada */
  const bands = [
    [1.5, 0, '#241d1b'],
    [22, 0, '#2d2421'],
    [22, 0, '#d98a1f'],
    [24.5, 0, '#d98a1f'],
    [24.5, 0, '#57453a'],
    [76, 0, '#4a3a31'],
    [88, 3, '#44362e'],
    [97, 11, '#362b26'],
    [103, 23, '#2a211e'],
    [106, 40, '#1b1614'],
  ];
  const colors = bands.map((b) => rgb(b[2]));
  m.skin(bands.map(([y, off]) => roomLine(y, off)), (r) => colors[r], 0.12, false, [0, 40, -3000]);
  /* colunas */
  for (const i of [3, 7, 11, 15]) {
    for (const p of [roomWall[i], roomWall[roomWall.length - 1 - i]]) {
      m.rod([p.x + p.ix, 1.5, p.z + p.iz], [p.x + p.ix, 78, p.z + p.iz], 3.4, '#2c2422', SATIN, 14);
    }
  }
  /* faixas pintadas no chão: a volta da plataforma e as vagas */
  const flat = (x0, z0, x1, z1, w, col) => {
    const dx = x1 - x0,
      dz = z1 - z0,
      n = Math.hypot(dx, dz),
      ux = (-dz / n) * w,
      uz = (dx / n) * w;
    m.face([[x0 + ux, 1.8, z0 + uz], [x1 + ux, 1.8, z1 + uz], [x1 - ux, 1.8, z1 - uz], [x0 - ux, 1.8, z0 - uz]], col, 0.3, [x0, -40, z0]);
  };
  const outer = roomRing(0, 0, 0, 61, 56);
  outer.forEach((p, i) => {
    const q = outer[(i + 1) % outer.length];
    flat(p[0], p[2], q[0], q[2], 0.9, '#9a7427');
  });
  for (const x of [-124, -62, 0, 62, 124]) flat(x, -222, x, -146, 0.9, '#8d877c');
  for (const x of [-92, -30, 30, 92]) flat(x, -128, x * 0.92, -70, 0.9, '#8d877c');
});
const roomTubes = new Mesh((m) => {
  const line = roomLine(73, 6);
  for (let i = 1; i + 1 < line.length - 1; i++) m.rod(line[i], line[i + 1], 1.5, '#ffd59a', LIT, 12);
  for (const s of [-1, 1]) {
    m.rod([s * 118, 34, -238], [s * 118, 66, -238], 1.7, '#ffe6c2', LIT, 12);
    for (const y of [32, 66]) m.rod([s * 118, y, -238], [s * 118, y + 2, -238], 2.4, '#8a8f99', PAINT, 12);
  }
});
const roomThings = new Mesh((m) => {
  /* armário de ferramentas */
  const cab = (x, z) => {
    roomBlock(m, x, 7, z, 27, 36, 11, 4, '#b3231c', PAINT);
    roomBlock(m, x, 43, z, 29, 3.4, 12.5, 4, '#1d1f25', SATIN);
    for (let i = 0; i < 4; i++) {
      const y = 9.5 + i * 8.2;
      roomBlock(m, x, y, z + 10, 24, 7, 2.2, 1.6, '#c82d23', PAINT);
      m.rod([x - 15, y + 5, z + 13.4], [x + 15, y + 5, z + 13.4], 0.8, '#d5dae2', PAINT, 12);
    }
    for (const s of [-1, 1]) m.ball(x + s * 21, 4.6, z + 6, 3.4, '#101115', SATIN, 14);
  };
  cab(-64, -234);
  /* painel com chaves penduradas: argola em cima e boca aberta embaixo */
  roomBlock(m, -64, 50, -247, 28, 19, 1.5, 1.4, '#20252f', MATTE);
  for (let i = 0; i < 5; i++) {
    const x = -84 + i * 10,
      top = 65 - (i % 2),
      low = 55 + i * 0.8,
      steel = '#c6ccd6';
    m.rod([x, low, -244.4], [x, top - 2.6, -244.4], 0.8, steel, PAINT, 12);
    for (let j = 0; j < 12; j++) {
      const a = (j / 12) * TAU,
        b = ((j + 1) / 12) * TAU;
      m.rod([x + Math.cos(a) * 2, top + Math.sin(a) * 2, -244.4], [x + Math.cos(b) * 2, top + Math.sin(b) * 2, -244.4], 0.75, steel, PAINT, 12);
    }
    for (const side of [-1, 1]) {
      m.rod([x, low + 0.6, -244.4], [x + side * 2.1, low - 1.2, -244.4], 1, steel, PAINT, 12);
      m.rod([x + side * 2.1, low - 1.2, -244.4], [x + side * 1.5, low - 3.6, -244.4], 1, steel, PAINT, 12, 0.6);
    }
  }
  /* pilhas de pneus */
  for (let i = 0; i < 4; i++) roomTyre(m, 70 + (i % 2), 6 + i * 8.9, -232);
  for (let i = 0; i < 2; i++) roomTyre(m, 98, 6 + i * 8.9, -228);
  for (let i = 0; i < 3; i++) roomTyre(m, -205, 6 + i * 8.9, -150);
  /* tambores e um segundo armário nas laterais (aparecem com o celular deitado) */
  cab(188, -196);
  for (const [x, z, col] of [[-190, -186, '#1f4fa8'], [222, -140, '#b57b16']]) {
    const rows = [[1.5, 12], [3, 14], [12, 14], [13, 14.9], [15, 14], [27, 14], [29, 14.9], [30, 14], [38, 14], [39.5, 12.6]];
    m.skin(rows.map(([y, r]) => roomRing(x, y, z, r, 24)), col, PAINT, true);
  }
});
const roomTable = new Mesh((m) => {
  const rows = [[1.6, 52], [3, 51], [5.2, 49], [6, 47]];
  m.skin(rows.map(([y, r]) => roomRing(0, y, 0, r, 56)), '#444a56', PAINT);
  m.face(roomRing(0, 6, 0, 47, 56), '#2a2d35', 0.45, [0, -40, 0]);
  const edge = roomRing(0, 3.3, 0, 51.2, 56);
  edge.forEach((p, i) => m.rod(p, edge[(i + 1) % edge.length], 0.55, '#ff9a2e', LIT, 12));
  /* parafusos e marcas: mostram que a plataforma está girando */
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU,
      c = Math.cos(a),
      s = Math.sin(a);
    m.ball(c * 43, 5.8, s * 43, 1.5, '#b9c0cc', PAINT, 12, 0.6);
    if (!(i % 3)) m.rod([c * 30, 5.7, s * 30], [c * 39, 5.7, s * 39], 0.7, '#8b93a3', SATIN, 12);
  }
});

/* ---------- o que aparece ---------- */
const roomCars = () => CARS.filter((c) => save.owned[c.id]);
/* mantém o carro escolhido mesmo que a lista mude (compra em outro aparelho, código, carro de evento) */
function roomPick(list) {
  let i = list.findIndex((c) => c.id === roomId);
  if (i < 0) i = clamp(roomAt, 0, list.length - 1);
  roomAt = i;
  roomId = list[i].id;
  return list[i];
}
function roomPut(c, x, h, y, yaw, pose) {
  const model = customModel(c.id, lookOf(c.id));
  /* model.lift só enquadra a foto da loja: somado aqui, a moto afunda no chão */
  /* o trenó é comprido para a frente por causa das renas: recua e encolhe um pouco para caber */
  const back = c.id === 'treno' ? 17 : 0;
  (model.draw || putVehicle)(model, x - Math.cos(yaw) * back, h, y - Math.sin(yaw) * back, yaw, back ? { ...pose, scale: 0.85 } : pose);
}
/* a câmera fica parada de frente; a imagem é deslocada para o carro cair no espaço livre do painel */
function roomCamera() {
  const panel = $('roomPanel'),
    side = panel.offsetWidth < W * 0.75,
    freeW = side ? W - panel.offsetWidth : W,
    freeH = side ? H : H - panel.offsetHeight,
    dist = 340,
    tilt = 0.23,
    to = [0, 16, 0],
    eye = [0, to[1] + Math.sin(tilt) * dist, Math.cos(tilt) * dist],
    f = Math.max(60, Math.min((freeW * 0.43 * dist) / 50, (freeH * 0.5 * dist) / 62)),
    view = lookAt(eye, to),
    lens = perspective(2 * Math.atan(H / 2 / f), W / H, 20, 4200);
  lens[8] = -(freeW / W - 1);
  lens[9] = -(1 - (freeH * (side ? 0.62 : 0.65) * 2) / H);
  cameraAxes.r = [view[0], view[4], view[8]];
  cameraAxes.u = [view[1], view[5], view[9]];
  return { eye, mat: mul4(lens, view), range: 260 };
}
const roomPal = {
  ground: [0.02, 0.016, 0.013],
  speck: [0.02, 0.016, 0.013],
  edge: [0.02, 0.016, 0.013],
  road: [0.02, 0.016, 0.013],
  snow: 0,
  night: 0,
};
const roomEnv = {
  dir: unit([0.22, 0.85, 0.48]),
  sun: [0.95, 0.82, 0.66],
  sky: [0.42, 0.38, 0.36],
  bounce: [0.2, 0.15, 0.12],
  fog: [0.006, 0.004, 0.003],
  fogRange: [900, 1600],
};
function drawRoom(fd, now) {
  const list = roomCars();
  /* a partida ou a entrega de um carro começou: a garagem sai da frente */
  if (state !== 'menu' || reveal || !list.length) return roomClose();
  const car = roomPick(list);
  roomRender(list);
  if (roomHold > 0) roomHold -= fd;
  else if (!roomDrag && !roomStill.matches) roomYaw = (roomYaw + fd * 0.25) % TAU;
  origin.x = origin.z = 0;
  put(roomShell, 0, 0, 0);
  put(roomTubes, 0, 0, 0);
  put(roomThings, 0, 0, 0);
  put(roomTable, 0, 0, 0, roomYaw);
  const plate = plateMesh(savedName());
  roomPut(car, 0, roomTop, 0, roomYaw, { plate, now, steer: 0.35, rest: true });
  const others = [...list.slice(roomAt + 1), ...list.slice(0, roomAt)].slice(0, gfx.level >= 2 ? 2 : 4);
  others.forEach((c, i) => {
    const [x, z] = roomSlots[i];
    roomPut(c, x, 1.5, z, Math.atan2(260 - z, -x), { plate, now, steer: 0, rest: true });
  });
  const neon = lookColor('neon', lookOf(car.id).neon);
  if (neon) {
    const col = shade(neon, now);
    decal(CELL.soft, 0, 0, 56, col, 0.8, true, roomTop + 0.7);
    addLight(0, roomTop + 6, 0, 130, col, 1.5);
  }
  addLight(55, 95, 85, 240, '#ffe3bd', 0.95);
  addLight(0, 72, -205, 210, '#ffb871', 0.85);
  addLight(-125, 62, -90, 220, '#ff9d52', 0.65);
  addLight(125, 62, -90, 220, '#ffd2a0', 0.65);
  renderScene(roomCamera(), roomPal, roomEnv, null, now);
  g.setTransform(D, 0, 0, D, 0, 0);
  g.clearRect(0, 0, W, H);
}

/* ---------- painel ---------- */
function roomRender(list) {
  const c = list[roomAt],
    u = save.owned[c.id],
    used = save.car === c.id,
    key = [c.id, roomAt, list.length, used, ...UPS.map(([k]) => u[k] || 0)].join();
  if (key === roomKey) return;
  roomKey = key;
  const s = stats(c, u),
    skill = SKILLS[c.id];
  $('roomName').textContent = c.name;
  $('roomCount').textContent = roomAt + 1 + ' de ' + list.length;
  $('roomSpeed').textContent = SHOW.motor[0][1](s);
  $('roomHp').textContent = SHOW.res[0][1](s);
  $('roomTurn').textContent = SHOW.dir[0][1](s);
  $('roomUps').textContent = '';
  for (const [k, label] of UPS) {
    const n = Math.min(u[k] || 0, c.lim),
      row = $('roomUps').appendChild(document.createElement('div')),
      pips = document.createElement('span');
    row.append(label, pips);
    pips.setAttribute('role', 'img');
    pips.setAttribute('aria-label', n + ' de ' + c.lim);
    for (let i = 0; i < c.lim; i++) pips.appendChild(document.createElement('i')).className = i < n ? 'on' : '';
  }
  $('roomSkill').hidden = !skill;
  $('roomSkill').textContent = skill ? '⚡ ' + skill.name + ': ' + skill.info : '';
  $('roomPrev').hidden = $('roomNext').hidden = list.length < 2;
  $('roomAlone').hidden = list.length > 1;
  $('roomUse').textContent = used ? 'Em uso' : 'Usar este carro';
  $('roomUse').disabled = used;
}
function roomStep(by) {
  const list = roomCars();
  if (list.length < 2) return;
  roomPick(list);
  roomAt = (roomAt + by + list.length) % list.length;
  roomId = list[roomAt].id;
  roomRender(list);
}
function openRoom() {
  if (state !== 'menu' || reveal || !glReady()) return;
  roomOn = true;
  roomId = save.car;
  roomAt = 0;
  roomKey = '';
  roomYaw = Math.PI / 2 - 0.75; // de três quartos
  roomHold = 0;
  roomDrag = null;
  if (document.activeElement) document.activeElement.blur();
  $('game').classList.add('room');
  $('room').hidden = false;
  const list = roomCars();
  roomPick(list);
  roomRender(list);
}
function roomClose() {
  if (!roomOn) return;
  roomOn = false;
  roomDrag = null;
  $('room').hidden = true;
  $('game').classList.remove('room');
}
function roomUse() {
  const c = roomPick(roomCars());
  save.car = c.id;
  persist();
  reset();
  renderHome();
  beep(880, 0.1);
}
function roomShop() {
  const c = roomPick(roomCars());
  save.car = c.id;
  persist();
  reset();
  renderHome();
  roomClose();
  shopTab = 'carros';
  notice = trial = null;
  $('shop').hidden = false;
  renderShop();
  findCarCode();
  /* a loja já abre no carro que estava na plataforma */
  const item = document.querySelector('#list .item.sel');
  if (item) requestAnimationFrame(() => item.scrollIntoView({ block: 'center' }));
}

/* ---------- botões, arrastar e teclado ---------- */
document.querySelector('#card .openShop').insertAdjacentHTML('afterend', '<button class="ghost openRoom">Garagem</button>');
$('game').insertAdjacentHTML(
  'beforeend',
  `<div id="room" hidden role="dialog" aria-label="Garagem">
    <h2>Garagem</h2>
    <div id="roomPanel">
      <div id="roomHead">
        <button class="ghost" id="roomPrev" aria-label="Carro anterior">‹</button>
        <div><b id="roomName"></b><span id="roomCount"></span></div>
        <button class="ghost" id="roomNext" aria-label="Próximo carro">›</button>
      </div>
      <dl id="roomStats">
        <div><dt>Velocidade</dt><dd id="roomSpeed"></dd></div>
        <div><dt>Lataria</dt><dd id="roomHp"></dd></div>
        <div><dt>Curva</dt><dd id="roomTurn"></dd></div>
      </dl>
      <div id="roomUps"></div>
      <p id="roomSkill"></p>
      <p id="roomAlone">Seus próximos carros aparecem aqui.</p>
      <button class="shop-btn" id="roomUse">Usar este carro</button>
      <div id="roomMore">
        <button class="ghost" id="roomGoShop">Melhorar na loja</button>
        <button class="ghost" id="closeRoom">Voltar</button>
      </div>
    </div>
  </div>`,
);
document.querySelector('#card .openRoom').onclick = openRoom;
$('roomPrev').onclick = () => roomStep(-1);
$('roomNext').onclick = () => roomStep(1);
$('roomUse').onclick = roomUse;
$('roomGoShop').onclick = roomShop;
$('closeRoom').onclick = roomClose;
$('room').addEventListener('pointerdown', (e) => {
  if (roomDrag || e.target.closest('#roomPanel')) return;
  e.preventDefault();
  roomDrag = { id: e.pointerId, x: e.clientX };
  $('room').setPointerCapture(e.pointerId);
});
$('room').addEventListener('pointermove', (e) => {
  if (!roomDrag || e.pointerId !== roomDrag.id) return;
  roomYaw = (roomYaw - (e.clientX - roomDrag.x) * 0.012) % TAU;
  roomDrag.x = e.clientX;
});
for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture'])
  $('room').addEventListener(ev, (e) => {
    if (!roomDrag || e.pointerId !== roomDrag.id) return;
    roomDrag = null;
    roomHold = 3;
  });
addEventListener('keydown', (e) => {
  if (!roomOn) return;
  if (e.key === 'Escape') roomClose();
  else if (e.key === 'ArrowLeft') roomStep(-1);
  else if (e.key === 'ArrowRight') roomStep(1);
  else return;
  e.preventDefault();
});
