/* ---------- cena: monta cada quadro em 3D ---------- */
const cam = { yaw: 0, pitch: 0.3, dist: 200, up: 0, mat: null, eye: [0, 0, 0], range: 900 };
const SUN = unit([-0.6, 0.72, 0.34]);

/* ponto do mundo para ponto da tela */
function project(x, h, y) {
  const m = cam.mat,
    a = x - origin.x,
    b = y - origin.z,
    w = m[3] * a + m[7] * h + m[11] * b + m[15];
  return {
    x: ((m[0] * a + m[4] * h + m[8] * b + m[12]) / w * 0.5 + 0.5) * W,
    y: (0.5 - (m[1] * a + m[5] * h + m[9] * b + m[13]) / w * 0.5) * H,
    w,
  };
}
function onScreen(x, y, margin = 0) {
  if (!cam.mat) return false;
  const p = project(x, 0, y),
    m = margin * zoom;
  return p.w > 0 && p.x > -m && p.x < W + m && p.y > -m && p.y < H + m;
}
/* a moto é pequena: a câmera chega bem perto e deita um pouco, para ainda mostrar a pista à frente */
const RIDE = { near: 0.41, ahead: 0.125, pitch: 0.67 };
/* no início a câmera passeia em volta do carro; na partida, sobe e acompanha de cima */
function moveCamera(px, py, now, s) {
  const menu = state === 'menu',
    sp = Math.hypot(P.vx, P.vy),
    riding = P.kind === 'moto' && !foot,
    ease = menu ? 1 : 1 - (1 - s) ** 0.55;
  lookX += ((menu ? 0 : P.vx * 0.15) - lookX) * s;
  lookY += ((menu ? 0 : P.vy * (riding ? RIDE.ahead : 0.15) + (arrest ? 0 : foot ? 12 : 40)) - lookY) * s;
  const goal = menu
    ? { yaw: -2.3 + Math.sin(now / 5200) * 0.5, pitch: 0.36, dist: clamp((150 / Math.min(W / H, 1.3)) * (1 - 0.24 * clamp((0.56 - W / H) / 0.1, 0, 1)), 230, 370), up: -12 }
    : { yaw: 0, pitch: riding ? RIDE.pitch : PITCH, dist: camDist * (1 + 0.14 * clamp((sp - 250) / 450, 0, 1)) * (riding ? RIDE.near : P.air ? 0.68 : 1 - 0.24 * hunt.wide), up: 0 };
  if (menu && season && season.camera) season.camera(goal);
  if (reveal) revealCamera(goal);
  if (P.air && !menu && !riding) goal.pitch = 0.7;
  if (foot && foot.cop && suspect && suspect.held) Object.assign(goal, { dist: camDist * 0.24, pitch: 0.6, up: 6 });
  else if (foot && !menu) {
    /* a pé a câmera desce; na prisão chega bem perto e gira devagar */
    goal.dist = camDist * (boxer() ? 0.27 : 0.4); // na briga dá para ver os socos
    goal.pitch = boxer() ? 0.74 : 0.86;
    if (arrest) Object.assign(goal, { dist: camDist * 0.19, pitch: 0.42, yaw: 0.55 * Math.sin(arrest.t * 0.35 + 0.4), up: 10 });
  }
  if (!menu) trechoCamera(goal);
  if (state === 'over' && P.hp <= 0 && !foot) goal.dist *= 0.55; // chega perto da batida final
  if (!menu) goal.dist *= 1 - 0.48 * keeper.nap; // chega perto para ver o cochilo
  for (const k in goal) cam[k] += (goal[k] - cam[k]) * ease;
  camX = px + lookX;
  camY = py + lookY;
  origin.x = camX;
  origin.z = camY;
  const j = shake > 0.3 ? shake * 1.3 : 0,
    to = [rnd(-j, j), groundAt(camX, camY) * 0.6 + cam.up, rnd(-j, j)],
    flat = Math.cos(cam.pitch) * cam.dist;
  cam.eye = [to[0] + Math.sin(cam.yaw) * flat, to[1] + Math.sin(cam.pitch) * cam.dist, to[2] + Math.cos(cam.yaw) * flat];
  const view = lookAt(cam.eye, to);
  cam.mat = mul4(perspective(FOV, W / H, 12, 4200), view);
  cam.range = clamp(cam.dist * 0.68, 420, 1050);
  cameraAxes.r = [view[0], view[4], view[8]];
  cameraAxes.u = [view[1], view[5], view[9]];
}

/* carro com suspensão: inclina nas curvas, nas arrancadas e nos morros */
function drawCar(c, model, k, now, fd) {
  const x = lerp(c.px, c.x, k),
    y = lerp(c.py, c.y, k),
    a = c.pa + wrap(c.a - c.pa) * k,
    ca = Math.cos(a),
    sa = Math.sin(a),
    f = c.l * 0.4,
    r = c.w * 0.4,
    front = groundAt(x + ca * f, y + sa * f),
    back = groundAt(x - ca * f, y - sa * f),
    right = groundAt(x - sa * r, y + ca * r),
    left = groundAt(x + sa * r, y - ca * r),
    sp = c.vx * ca + c.vy * sa,
    push = clamp((sp - (c.lastSp ?? sp)) / Math.max(fd, 0.005) / 9000, -0.09, 0.07),
    e = 1 - Math.exp(-9 * fd);
  c.lastSp = sp;
  c.lean = (c.lean || 0) + (-clamp(c.steer, -1, 1) * clamp(sp / 500, 0, 1) * 0.13 - (c.lean || 0)) * e;
  c.squat = (c.squat || 0) + (push - (c.squat || 0)) * e;
  c.spin = ((c.spin || 0) + sp * fd) % 1e4;
  const mine = c === P,
    cop = policeMode() ? mine || Boolean(c.ally) : !mine && !c.plain,
    under = mine ? null : rampUnder(x, y),
    lift = mine ? lerp(P.pz || 0, P.z || 0, k) : under ? under.h : 0,
    h = (front + back) / 2 + lift,
    hurtBy = 1 - clamp(c.hp / c.max, 0, 1),
    soot = 1 - hurtBy * 0.5,
    pose = {
      pitch:
        Math.atan2(front - back, f * 2) +
        c.squat +
        (mine && P.air ? clamp(P.vz / 900, -0.22, 0.3) : lift ? Math.atan2(RAMP.h, RAMP.l) : 0),
      roll: -Math.atan2(right - left, r * 2) + c.lean,
      steer: clamp(c.steer, -1, 1),
      spin: c.spin,
      flash: c.flash > 0 ? 0.35 : 0,
      tint: hurtBy > 0.15 ? [soot, soot, soot] : undefined,
      lift: true,
      siren: cop,
      empty: c.plain,
      rest: mine && state === 'menu' && !reveal, // na tela inicial o piloto espera fora da moto
      turret: c.turret,
      recoil: c.recoil,
      plate: (mine && !policeMode()) || (foot && c === foot.car) ? plateMesh(savedName()) : null,
      now,
      keeper: mine ? keeper : null,
    };
  /* sombra de contato, comprida como o carro; some quando ele sai do chão */
  if (gfx.fx && lift < 40) quad(CELL.soft, x, (front + back) / 2 + 0.8, y, ...[ca * c.l * 0.78, 0, sa * c.l * 0.78], ...[-sa * c.w * 0.92, 0, ca * c.w * 0.92], '#000000', 0.62 * (1 - lift / 40), false);
  (model.draw || putVehicle)(model, x, h, y, a, pose);
  if (scene.night > 0.05) {
    for (const s of [-1, 1])
      billboard(CELL.soft, x + ca * (c.l / 2 + 2) - sa * c.w * 0.32 * s, h + 9, y + sa * (c.l / 2 + 2) + ca * c.w * 0.32 * s, 13, '#ffefc0', 0.7 * scene.night, true);
    if (!mine) decal(CELL.soft, x + ca * 90, y + sa * 90, 75, '#ffe2a0', 0.22 * scene.night, true);
  }
  const neon = mine && lookColor('neon', P.look.neon);
  if (neon) {
    const col = shade(neon, now);
    decal(CELL.soft, x, y, 62, col, 0.75 * clamp(1 - lift / 90, 0, 1), true);
    addLight(x, h + 5, y, 130, col, 1.5);
  }
  if (cop) {
    const red = ((now / 220) | 0) % 2,
      col = red ? '#ff2a1a' : '#2a62ff',
      side = red ? -5 : 5;
    billboard(CELL.soft, x - sa * side, h + 24, y + ca * side, 30, col, 0.4, true);
    addLight(x, h + 40, y, 210, col, 0.45 + scene.night * 1.7);
  }
  if (c.stun > 0)
    for (let i = 0; i < 4; i++) {
      const q = now / 260 + (i * TAU) / 4;
      billboard(CELL.star, x + Math.cos(q) * 24, h + 36, y + Math.sin(q) * 24, 8, '#ffe66d', 1, true, q);
    }
  if (c.aim > 0) aimLine(c, x, y, h + 16, now);
}
function aimLine(c, x, y, h, now) {
  const a = 0.35 + 0.6 * clamp(1 - c.aim / 0.6, 0, 1);
  ribbon(x, y, P.x, P.y, 1.4, '#ff2d20', a, true, h, groundAt(P.x, P.y) + 10);
  decal(CELL.ring, P.x, P.y, 30 + Math.sin(now / 60) * 4, '#ff2d20', a, false);
}
function drawHeli(h, now) {
  const y = 170 + Math.sin(now / 400) * 5;
  put(heliMesh, h.x, y, h.y, h.a, { pitch: -0.12 });
  put(rotorMesh, h.x, y + 20, h.y, now / 28);
  put(rotorMesh, h.x - Math.cos(h.a) * 63, y + 12, h.y - Math.sin(h.a) * 63, h.a, { s: 0.2, pitch: now / 30, roll: Math.PI / 2 });
  billboard(CELL.soft, h.x, y - 18, h.y, 26, ((now / 300) | 0) % 2 ? '#ff2a1a' : '#ffffff', 0.7, true);
  decal(CELL.soft, h.x + Math.cos(h.a) * 60, h.y + Math.sin(h.a) * 60, 120, '#fff2c8', 0.3 + 0.25 * scene.night, true);
  addLight(h.x + Math.cos(h.a) * 60, 60, h.y + Math.sin(h.a) * 60, 230, '#fff2c8', 0.55 + 0.6 * scene.night);
  if (h.aim > 0) aimLine(h, h.x, h.y, y, now);
}

/* objetos fixos ao lado da pista */
function drawProp(o) {
  const mesh = propMesh(o),
    y = groundAt(o.x, o.y),
    size = { s: o.sc, sy: 0.85 + o.v * 0.3 };
  if (mesh.melts && sky.melt > 0.05) Object.assign(size, { s: o.sc * (1 - 0.12 * sky.melt), sy: size.sy * (1 - 0.6 * sky.melt) }); // boneco de neve murcha
  if (o.gone) return drawBroken(o, mesh, y, size);
  if (o.mesh) return put(mesh, o.x, y, o.y, o.yaw, { s: o.sc });
  put(mesh, o.x, y, o.y, o.t === 2 || (o.b === 2 && !o.t) ? 0 : o.v * TAU, size);
  if (o.t === 2) return;
  const kind = PROPS[o.b][o.t];
  if (kind.light && scene.night > 0.05) {
    const a = o.v * TAU,
      x = o.x + Math.cos(a) * 14 * o.sc,
      z = o.y + Math.sin(a) * 14 * o.sc;
    billboard(CELL.soft, x, y + 74 * o.sc, z, 26, kind.light, 0.45 * scene.night, true);
    addLight(x, y + 62 * o.sc, z, 230, kind.light, (scene.snow ? 0.6 : 1.5) * scene.night);
  }
}
/* árvore tomba para a frente da batida e fica caída um tempo; coisa leve sai voando */
function drawBroken(o, mesh, y, size) {
  const t = (performance.now() - o.gone) / 1000,
    ca = Math.cos(o.fall),
    sa = Math.sin(o.fall);
  if (mesh.brk.heavy) {
    if (t > 6) return;
    const q = Math.min(1, t / 0.55),
      sink = clamp(t - 5, 0, 1) * 40;
    put(mesh, o.x + ca * 14 * q, y + 3 - sink, o.y + sa * 14 * q, o.fall, { ...size, pitch: -1.45 * q * q });
    return;
  }
  if (t > 1.5) return;
  const far = o.push * 0.75 * t,
    x = o.x + ca * far,
    z = o.y + sa * far;
  put(mesh, x, groundAt(x, z) + 6 + 150 * t - 130 * t * t, z, o.fall, { ...size, pitch: -7 * t, roll: 2.5 * t });
}
function drawScenery() {
  const wide = cam.range + 120;
  for (let i = Math.floor((camY - wide) / 150) - 1; i <= (camY + wide * 0.8) / 150; i++)
    for (const o of cell(i)) if (Math.abs(o.x - camX) < wide) drawProp(o);
  const S = 105,
    v = nearVillage(camY, cam.range + 700);
  for (let ix = Math.floor((camX - wide * 0.8) / S); ix <= (camX + wide * 0.8) / S; ix++)
    for (let iy = Math.floor((camY - wide) / S); iy <= (camY + wide * 0.8) / S; iy++) {
      const n = hash(ix, iy);
      if (n < 0.5) continue;
      const x = ix * S + hash(iy, ix) * 80,
        y = iy * S + ((n * 57) % 1) * 80;
      if (Math.abs(x - roadX(y)) < ROAD / 2 + 34 || (v && onVillage(v, x, y)) || onTown(x, y, 10) || trechoBare(x, y)) continue;
      const set = DECO[biomeAt(y)];
      put(set[((n * 97) | 0) % set.length], x, groundAt(x, y), y, n * 40, { s: 0.7 + ((n * 13) % 1) * 0.7 });
    }
}
/* neve, folhas ou poeira em volta da câmera */
function drawWeather(kind, now) {
  if (!kind) return;
  const snow = kind === 'snow',
    storm = state === 'menu' ? 0 : sky.storm,
    n = snow ? 260 + Math.round(200 * storm) : 46,
    R = Math.min(cam.dist * 0.6, 760),
    top = Math.min(cam.dist * 0.5, 480),
    fit = (v, m) => ((v % m) + m) % m;
  for (let i = 0; i < n; i++) {
    const fall = snow ? 34 + hash(i, 7) * 40 + storm * 60 : 12,
      sway = Math.sin(now / 900 + i) * 14,
      x = camX - R + fit(hash(i, 1) * R * 2 + sway - (snow ? now / 60 + storm * now / 3.2 : now / 25) - camX, R * 2),
      z = camY - R + fit(hash(i, 2) * R * 2 + sway - camY, R * 2),
      y = fit(hash(i, 3) * top - (now / 1000) * fall, top),
      r = (snow ? 1.4 + hash(i, 4) * 1.6 : 2.2) * (cam.dist / 900 + 0.25);
    if (snow) billboard(CELL.soft, x, y, z, r * 1.7, '#ffffff', 0.95, false);
    else billboard(CELL.solid, x, y, z, r * 0.6, kind === 'leaf' ? '#a9cf5b' : '#e8bd8c', 0.75, false, now / 300 + i);
  }
}
function drawEffects(px, py, ph, now) {
  for (const q of skids)
    ribbon(q.x, q.y, q.x + q.dx, q.y + q.dy, q.w || 2.6, '#0b0d11', Math.min(0.5, q.life * 0.3), false);
  drawPeels();
  drawTossed(now);
  drawReturned();
  for (const o of oils) decal(CELL.smoke, o.x, o.y, 26, '#050608', Math.min(1, o.life), false);
  for (const q of strips) {
    const n = Math.round(q.len / 12);
    for (let i = 0; i < n; i++) put(spikeMesh, q.x + (i - (n - 1) / 2) * 12, 0, q.y);
    decal(CELL.ring, q.x, q.y, 26 + Math.sin(now / 150) * 4, '#ff3b30', 0.5, true);
  }
  for (const r of ramps) put(rampMesh, r.x, 0, r.y, r.a);
  for (const o of barriers) put(barrierMesh, o.x, groundAt(o.x, o.y), o.y, o.a);
  for (const o of boxes) {
    const y = groundAt(o.x, o.y),
      up = 9 + Math.sin(now / 260 + o.x - carried[0]) * 4;
    put(itemMesh(o.k), o.x, y + up, o.y, now / 900 + o.x - carried[0], { s: o.k === 'G' && electric() ? 1.6 : 1.15 });
    decal(CELL.soft, o.x, o.y, 62, itemColor(o.k), 0.55, true);
    decal(CELL.ring, o.x, o.y, 34 + Math.sin(now / 220) * 3, itemColor(o.k), 0.9, false);
    billboard(CELL[o.k === 'G' && electric() ? 'raio' : o.k], o.x, y + up + 50, o.y, 13, '#ffffff', 1, false);
  }
  for (const w of wrecks) {
    /* capota no ar antes de parar em chamas */
    const t = clamp((6 - w.life) / 0.75, 0, 1),
      y = groundAt(w.x, w.y),
      up = Math.sin(t * Math.PI) * 34;
    (w.model.draw || putVehicle)(w.model, w.x, y + up + (t < 1 ? 8 : 0), w.y, w.a, { roll: t < 1 ? t * TAU : 0, tint: CHAR, now });
    const burn = clamp(w.life - 1.5, 0, 1);
    for (let i = 0; burn > 0 && i < 3; i++) {
      const q = (now / 520 + i / 3 + Math.abs(w.x - carried[0])) % 1;
      billboard(CELL.smoke, w.x + Math.sin(i * 4) * 8, y + up + 14 + q * 26, w.y + Math.cos(i * 4) * 6, 17 * (1.2 - q), q < 0.4 ? '#ffc04a' : '#ff5a1a', burn * (1 - q), true);
    }
    if (burn) addLight(w.x, y + 30, w.y, 190, '#ff8a3a', burn * 1.6);
  }
  if (P.ghost > 0 && !foot) {
    const a = P.ghost < 2 && ((now / 120) | 0) % 2 ? 0.25 : 0.8;
    for (let i = 0; i < 3; i++) billboard(CELL.smoke, px + Math.sin(now / 300 + i * 2.1) * 18, ph + 14 + i * 6, py + Math.cos(now / 340 + i * 2.1) * 18, 34, '#8ff5ea', a * 0.4, false, now / 900 + i);
    decal(CELL.soft, px, py, 74, '#58e6d9', a * 0.5, true);
  }
  if (P.shield > 0 && !foot) {
    const a = P.shield < 1.5 && ((now / 100) | 0) % 2 ? 0.3 : 0.9;
    billboard(CELL.ring, px, ph + 12, py, 50, '#b07cff', a, true);
    billboard(CELL.soft, px, ph + 12, py, 58, '#7a3cff', a * 0.5, true);
    decal(CELL.soft, px, py, 80, '#7a3cff', a * 0.4, true);
  }
  for (const q of [...shots, ...rounds]) {
    const len = Math.hypot(q.vx, q.vy) || 1;
    ribbon(q.x, q.y, q.x - (q.vx / len) * 30, q.y - (q.vy / len) * 30, 1.8, '#ffe58a', 1, true, 14, 14);
    billboard(CELL.soft, q.x, 14, q.y, 11, '#ffb84a', 0.9, true);
  }
  for (const p of parts) {
    const q = p.life / p.max,
      age = p.max - p.life,
      y = groundAt(p.x, p.y);
    if (p.t === 0) billboard(CELL.smoke, p.x, y + 10 + age * 34, p.y, p.r * (3 - q * 1.6), p.col, q * 0.6, false, p.a * 0.2);
    else if (p.t === 1) {
      const h = y + 9 + Math.max(0, 60 * age - 150 * age * age);
      ribbon(p.x, p.y, p.x - p.vx * 0.045, p.y - p.vy * 0.045, 0.9, p.col, q, true, h, h + 2);
    } else if (p.t === 2)
      put(bitMesh, p.x, y + 1.5 + Math.abs(Math.sin(Math.min(age * 4, Math.PI * 2))) * 26 * Math.max(0, 1 - age), p.y, p.a, { s: p.r, pitch: p.a * 1.7, tint: linear(p.col) });
    else if (p.t === 3)
      billboard(CELL.smoke, p.x, y + 12 + age * 40, p.y, p.r * 1.35, q > 0.6 ? '#ffd873' : '#ff6a1f', q, true, p.a);
    else {
      decal(CELL.ring, p.x, p.y, p.r * (1.6 - q * 1.4) + 10, p.col, q, true);
      billboard(CELL.soft, p.x, y + 24, p.y, p.r * 1.3, '#ffc56a', q * q, true);
      addLight(p.x, y + 46, p.y, 460, '#ffa040', q * 3);
    }
  }
  if (P.nitro > 0) addLight(px, ph + 14, py, 150, '#4ab8ff', 2);
  if (pulse > 0) {
    const r = (0.5 - pulse) * 1040;
    decal(CELL.ring, px, py, r * 1.28, '#ffb224', pulse * 2, true, ph + 8);
    addLight(px, ph + 40, py, 520, '#ffb224', pulse * 5);
  }
}

const scene = { night: 0, snow: 0 };
function draw(k, fd, now) {
  if (roomOn) return drawRoom(fd, now);
  const px = lerp(P.px, P.x, k),
    py = lerp(P.py, P.y, k),
    ph = groundAt(px, py) + (P.z || 0),
    s = 1 - Math.exp(-7 * fd);
  moveCamera(px, py, now, s);
  const pal = trechoLight(tintSky(townLight(palette(camY)))),
    dir = SUN;
  scene.night = pal.night;
  scene.snow = pal.snow;
  drawScenery();
  for (const c of units) drawCar(c, c.t.model, k, now, fd);
  for (const c of cops) drawCar(c, c.t.model, k, now, fd);
  for (const c of allies) drawCar(c, c.t.model, k, now, fd);
  for (const c of runners) drawCar(c, c.model, k, now, fd);
  drawGuards(k, fd, now);
  if (foot) drawCar(foot.car, foot.car.model, k, now, fd);
  else if (state !== 'over' || P.hp > 0) drawCar(P, P.model, k, now, fd);
  drawPeople(k, fd, now);
  if (heli) drawHeli(heli, now);
  drawWar(k, now);
  if (!loop_) drawVillage(now);
  if (state !== 'menu') drawTown(now, fd);
  if (state !== 'menu' && !loop_) drawTrechos(now, fd, pal);
  drawGhost(now);
  drawDragon(px, py, ph, now);
  if (!foot) drawSkill(px, py, now);
  if (reveal) drawReveal(px, py, ph, now);
  drawEffects(px, py, ph, now);
  if (season && season.scene) season.scene(now, pal);
  drawWeather(pal.air, now);
  if (!trechoRoof()) drawSplashes(now);
  renderScene(
    cam,
    pal,
    { dir, sun: pal.sun, sky: pal.sky, bounce: pal.bounce, fog: pal.fog, fogRange: skyRange([clamp(cam.dist * 0.62, 420, 1330), clamp(cam.dist * 1.5, 1150, 1560)]) },
    pal.night > 0.05 && !foot
      ? { pos: [px - origin.x, ph + 13, py - origin.z], dir: [Math.cos(P.a) * 0.994, -0.11, Math.sin(P.a) * 0.994, pal.night * (pal.snow ? 0.6 : 1.3)] }
      : null,
    now,
  );
  drawHud(px, py, now);
}
