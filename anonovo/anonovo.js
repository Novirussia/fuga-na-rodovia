/* ---------- especial de Ano Novo ----------
   Tudo do evento fica nesta pasta. Liga em 31 de dezembro e desliga sozinho depois de 3 de janeiro, todo ano.
   Entra por cima do Natal: troca dois dos quatro mapas e deixa os de neve como estão */
const isNewYear = (d = new Date()) => (d.getMonth() === 11 && d.getDate() === 31) || (d.getMonth() === 0 && d.getDate() <= 3);
if (isNewYear()) newYear();
function newYear() {
  document.documentElement.classList.add('virada');
  const today = new Date(),
    YEAR = today.getFullYear() + (today.getMonth() === 11 ? 1 : 0),
    MIDNIGHT = new Date(YEAR, 0, 1).getTime(),
    GOLD = '#ffc93a',
    WHITE = '#f8f6ef',
    PARTY = ['#ffd23f', '#ff4f7a', '#3fc8ff', '#5dea8a', '#ffffff'];

  /* ---------- mapas ---------- */
  const night = { night: 1, snow: 0, air: '', thaw: undefined };
  Object.assign(BIOMES[0], night, {
    name: 'Orla da Virada',
    ground: '#94836a',
    speck: '#7a6a53',
    edge: '#b5ab98',
    road: '#3b3f4a',
    sun: [0.5, 0.5, 0.86],
    sky: [0.24, 0.25, 0.5],
    bounce: [0.17, 0.13, 0.18],
    fog: [0.07, 0.06, 0.17],
  });
  Object.assign(BIOMES[2], night, {
    name: 'Cidade da Virada',
    ground: '#3a4258',
    speck: '#2c3347',
    edge: '#5d6579',
    road: '#33373f',
    sun: [0.36, 0.4, 0.74],
    sky: [0.22, 0.24, 0.48],
    bounce: [0.14, 0.12, 0.22],
    fog: [0.05, 0.04, 0.13],
  });

  /* ---------- modelos ---------- */
  /* cordão de luzes entre dois pontos, com a barriga do peso */
  const lights = (m, a, b, n, sag = 5, r = 1.5) => {
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      m.ball(lerp(a[0], b[0], t), lerp(a[1], b[1], t) - Math.sin(t * Math.PI) * sag, lerp(a[2], b[2], t), r, PARTY[i % 5], BLINK, 5);
    }
  };
  const bottle = (m, x, y, z, s = 1) => {
    m.cone(x, y, z, 5 * s, 5 * s, 15 * s, 12, '#1f5a34', PAINT);
    m.cone(x, y + 15 * s, z, 5 * s, 2 * s, 6 * s, 12, '#1f5a34', PAINT);
    m.cone(x, y + 21 * s, z, 2.1 * s, 1.8 * s, 6 * s, 10, GOLD, PAINT);
    m.ball(x, y + 28 * s, z, 2.3 * s, GOLD, PAINT, 8);
    m.cone(x, y + 4 * s, z, 5.25 * s, 5.25 * s, 7 * s, 12, WHITE, SATIN);
    m.cone(x, y + 6.6 * s, z, 5.4 * s, 5.4 * s, 1.6 * s, 12, GOLD, PAINT);
  };
  const coconut = (lean) =>
    new Mesh((m) => {
      const spine = curve([[0, -10, 0], [lean * 0.25, 20, 0], [lean * 0.7, 48, 0], [lean * 1.25, 74, 0]], 3);
      spine.slice(1).forEach((p, i) => m.rod(spine[i], p, 3.6 - i * 0.16, i % 2 ? '#8d7350' : '#7a6243', MATTE, 8, 3.5 - i * 0.16));
      for (let i = 0; i < 26; i++) {
        const t = i / 26,
          k = t * (spine.length - 1),
          p = spine[Math.floor(k)],
          q = spine[Math.min(spine.length - 1, Math.floor(k) + 1)],
          f = k % 1,
          a = i * 0.95;
        if (lerp(p[1], q[1], f) > 2) m.ball(lerp(p[0], q[0], f) + Math.cos(a) * 4, lerp(p[1], q[1], f), Math.sin(a) * 4, 1.25, PARTY[i % 5], BLINK, 5);
      }
      const x = lean * 1.25;
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * TAU,
          up = i % 2 ? 8 : 2,
          c = Math.cos(a),
          s = Math.sin(a),
          ring = (r, y, w) => [[x + c * r - s * w, y - 2, s * r + c * w], [x + c * r, y, s * r], [x + c * r + s * w, y - 2, s * r - c * w]];
        m.loft([ring(1, 74, 1), ring(13, 77 + up, 5), ring(26, 70 + up * 0.8, 4.4), ring(37, 54 + up * 0.5, 0.6)], i % 3 ? '#3b8547' : '#56a552', MATTE);
      }
      for (let i = 0; i < 4; i++) m.ball(x + Math.cos(i * 1.6) * 4, 71, Math.sin(i * 1.6) * 4, 2.9, '#6b4a2a', SATIN, 7);
    });
  /* tenda da festa: mesa, garrafas e cordão de luz */
  const tent = (a, b) =>
    new Mesh((m) => {
      const w = 22;
      for (const x of [-w, w]) for (const z of [-w, w]) m.rod([x, -12, z], [x, 38, z], 1.3, '#e8e4da', SATIN, 6);
      const ring = (y, r) => Array.from({ length: 16 }, (_, j) => {
        const q = (j / 16) * TAU + 0.0001,
          k = r / Math.max(Math.abs(Math.cos(q)), Math.abs(Math.sin(q)));
        return [Math.cos(q) * k, y, Math.sin(q) * k];
      });
      m.loft([ring(34, w + 4), ring(39, w + 3), ring(48, w * 0.55), ring(62, 1)], a, SATIN);
      m.loft([ring(33, w + 4.6), ring(36, w + 4.6)], b, SATIN);
      m.ball(0, 64, 0, 3, GOLD, LIT, 8);
      for (const s of [-1, 1]) {
        lights(m, [-w - 4, 34, s * (w + 5)], [w + 4, 34, s * (w + 5)], 9, 5);
        lights(m, [s * (w + 5), 34, -w - 4], [s * (w + 5), 34, w + 4], 9, 5);
      }
      m.box(0, 0, 0, 30, 13, 16, WHITE, SATIN);
      m.box(0, 13, 0, 32, 1.4, 18, b, SATIN);
      bottle(m, -8, 14, 0, 0.55);
      bottle(m, 7, 14, 3, 0.55);
      for (const x of [-1, 2, 12]) m.cone(x, 14, -4, 0.7, 1.7, 5, 7, '#ffe9a8', GLASS);
    });
  /* morteiros de fogos fincados na areia */
  const mortar = new Mesh((m) => {
    m.box(0, 0, 0, 30, 7, 15, '#8a5a34', MATTE);
    for (let i = 0; i < 6; i++) m.rod([(i % 3) * 9 - 9, 3, i < 3 ? -3.6 : 3.6], [(i % 3) * 9.6 - 9.6, 21, i < 3 ? -4.4 : 4.4], 3.1, i % 2 ? '#c4261c' : '#24428f', SATIN, 9);
    m.box(0, 2, 7.6, 22, 3, 0.8, GOLD, SATIN);
  });
  /* letreiro no alto dos prédios, virado para quem dirige */
  const SEGMENTS = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg' };
  const yearSign = (m, y, col) => {
    const w = 12,
      h = 12,
      t = 3.2;
    [...String(YEAR)].forEach((d, i) => {
      const x = (i - 1.5) * 19,
        bars = { a: [0, 2 * h, w, t], g: [0, h, w, t], d: [0, 0, w, t], b: [w / 2, h * 1.5, t, h], f: [-w / 2, h * 1.5, t, h], c: [w / 2, h / 2, t, h], e: [-w / 2, h / 2, t, h] };
      for (const k of SEGMENTS[d]) {
        const [bx, by, bw, bh] = bars[k];
        m.box(x + bx, y + 5 + by - bh / 2, 30, bw + (bw > t ? t : 0), bh, 3.4, col, LIT);
      }
      m.rod([x, y - 2, 28], [x, y + 6, 28], 1, '#5b6377', SATIN, 5);
    });
  };
  const block = (wall, roof, floors, seed, col) =>
    new Mesh((m) => {
      tower(wall, roof, floors, seed)(m);
      if (col) yearSign(m, floors * 17 + 11, col);
      lights(m, [-40, floors * 17 + 9, 40.5], [40, floors * 17 + 9, 40.5], 14, 0, 1.8);
      lights(m, [-40, floors * 8.5 + 6, 40.5], [40, floors * 8.5 + 6, 40.5], 12, 7, 1.8);
    });
  const streetLamp = new Mesh((m) => {
    lampPost(m, '#ffe2a0');
    lights(m, [0, 8, 3], [0, 72, 3], 11, 0, 1.4);
    lights(m, [0, 8, -3], [0, 72, -3], 11, 0, 1.4);
    m.ball(0, 80, 0, 4.4, GOLD, LIT, 8);
  });
  const palms = [coconut(8), coconut(-6), coconut(13)];
  PROPS[0] = [{ mesh: [tent(WHITE, '#2f7fd6'), mortar, tent('#fff1c9', '#d8a21c'), mortar, tent(WHITE, '#1f9a6a')] }, { mesh: palms }];
  PROPS[2] = [
    { mesh: [block('#39425f', '#4b5578', 5, 1, GOLD), block('#4a3f58', '#5b4a66', 7, 2), block('#31505c', '#3f5f6e', 6, 3, '#ff5f8a'), block('#46486a', '#565a7c', 8, 4)] },
    { mesh: [streetLamp], light: '#ffd590' },
  ];
  for (const m of palms) breakable(m, true, 'wood', '#7a6243', '#3b8547');
  breakable(streetLamp, false, 'metal', '#5b6377', '#ffd98a');
  breakable(mortar, false, 'wood', '#8a5a34', GOLD);
  /* flores brancas na areia e confete na calçada */
  DECO[0] = [
    new Mesh((m) => {
      for (let i = 0; i < 6; i++) {
        const a = i * 1.05,
          x = Math.cos(a) * 5,
          z = Math.sin(a) * 5;
        m.rod([0, 0, 0], [x, 7, z], 0.6, '#4c8a4a', MATTE, 4);
        m.ball(x, 8, z, 2.3, '#ffffff', SATIN, 6, 0.7);
      }
    }),
    new Mesh((m) => {
      for (let i = 0; i < 5; i++) m.rod([0, 0, 0], [Math.cos(i * 1.3) * 7, 9, Math.sin(i * 1.3) * 7], 0.9, '#8fa35a', MATTE, 3, 0.1);
    }),
  ];
  DECO[2] = [
    new Mesh((m) => {
      for (let i = 0; i < 12; i++) m.box(rnd(-14, 14), 0, rnd(-14, 14), 2.6, 0.5, 1.7, PARTY[i % 5], SATIN);
    }),
    new Mesh((m) => m.ball(0, 2, 0, 8, '#2f4a3a', MATTE, 8, 0.8)),
  ];
  /* o nitro vira champanhe; a letra continua em cima */
  boxMesh.N = new Mesh((m) => bottle(m, 0, 0, 0, 1.15));

  /* ---------- fogos ---------- */
  const shells = [];
  let nextShell = 0,
    shift = 0; // só o ensaio do painel adianta o relógio
  const left = () => MIDNIGHT - Date.now() - shift,
    partying = () => left() <= 0 && left() > -40000;
  const few = () => (gfx.level >= 2 ? 22 : gfx.fx ? 38 : 28);
  function fire(now, x, z, h, size, rise = 0.8) {
    if (shells.length > (gfx.level >= 2 ? 6 : 8)) return;
    const n = few(),
      kind = (Math.random() * 4) | 0,
      col = PARTY[(Math.random() * 5) | 0],
      other = kind === 2 ? '#ffb84a' : PARTY[(Math.random() * 5) | 0],
      tilt = rnd(-0.9, 0.9);
    shells.push({
      ...{ at: now, x, z, h, size, rise, kind, heard: false, col: kind === 2 ? GOLD : col },
      sparks: Array.from({ length: n }, (_, i) => {
        const a = i * 2.39996,
          y = kind === 1 ? 0 : 1 - (2 * (i + 0.5)) / n, // tipo 1 é um anel
          r = Math.sqrt(1 - y * y),
          px = Math.cos(a) * r,
          v = rnd(0.86, 1.06);
        return [(px * Math.cos(tilt) - y * Math.sin(tilt)) * v, (px * Math.sin(tilt) + y * Math.cos(tilt)) * v, Math.sin(a) * r * v, i % 2 ? other : col];
      }),
    });
  }
  let popSound;
  function pop(f) {
    if (!AC || muted || state !== 'play' || paused) return;
    popSound ||= recipe(1.1, (t, n, low) => low * Math.exp(-t * 17) * 7 + Math.sin(TAU * 62 * t) * Math.exp(-t * 15) + (t > 0.16 && Math.abs(n) > 0.93 ? n * 0.8 * Math.exp(-(t - 0.16) * 3.4) : 0));
    playAt(popSound, f.x, f.z, partying() ? 0.2 : 0.09, rnd(0.8, 1.2));
  }
  function drawShell(f, now) {
    const t = (now - f.at) / 1000;
    if (t < f.rise) {
      const q = t / f.rise;
      for (let i = 0; i < 6; i++) {
        const p = Math.max(0, q - i * 0.035);
        billboard(CELL.soft, f.x, f.h * p * (2 - p), f.z, 6 - i * 0.7, i ? '#ffa94a' : '#fff3cf', 0.9 - i * 0.14, true);
      }
      return true;
    }
    const life = f.kind === 2 ? 2.4 : 1.7,
      q = (t - f.rise) / life;
    if (q >= 1) return false;
    if (!f.heard) {
      f.heard = true;
      pop(f);
    }
    const flash = Math.max(0, 1 - q * 7),
      fade = q < 0.55 ? 1 : 1 - (q - 0.55) / 0.45;
    if (flash) billboard(CELL.soft, f.x, f.h, f.z, f.size * 0.9, f.col, flash * 0.8, true);
    addLight(f.x, f.h + 20, f.z, f.size * 3.4, f.col, 2.4 * (1 - q) ** 2);
    const tail = gfx.level >= 2 ? 2 : 4;
    const reach = (k) => f.size * (1 - Math.exp(-4.2 * k)),
      drop = (k) => f.size * (f.kind === 2 ? 0.85 : 0.42) * k * k;
    f.sparks.forEach(([x, y, z, col], i) => {
      if (q > 0.5 && f.kind === 3 && (i + ((now / 70) | 0)) % 3 === 0) return; // cintila
      for (let k = 0; k < tail; k++) {
        const w = Math.max(0, q - k * 0.035),
          r = reach(w);
        billboard(CELL.soft, f.x + x * r, Math.max(2, f.h + y * r - drop(w)), f.z + z * r, f.size * (0.1 - k * 0.018) * (1.15 - q * 0.5), q < 0.08 ? '#fffaf0' : col, fade * (0.86 - k * 0.2), true);
      }
    });
    return true;
  }
  /* no início eles estouram atrás do carro; na partida, fora da pista, para não tapar ninguém */
  function launch(now) {
    if (state === 'menu') {
      const d = rnd(300, 560),
        side = rnd(-0.34, 0.34) * (d + 300) * Math.min(1.6, W / H + 0.1);
      return fire(now, camX - Math.sin(cam.yaw) * d + Math.cos(cam.yaw) * side, camY - Math.cos(cam.yaw) * d - Math.sin(cam.yaw) * side, rnd(70, 125), rnd(48, 74));
    }
    const y = camY - rnd(-40, foot ? 260 : 520),
      side = Math.random() < 0.5 ? -1 : 1,
      far = foot ? rnd(110, 230) : rnd(135, 265);
    fire(now, (foot ? camX : roadX(y)) + side * far, y, foot ? rnd(40, 90) : rnd(45, 90), foot ? rnd(35, 55) : rnd(80, 125));
  }
  function confetti(now, n) {
    const R = Math.min(cam.dist * 0.55, 560),
      top = Math.min(cam.dist * 0.45, 380),
      fit = (v, m) => ((v % m) + m) % m;
    for (let i = 0; i < n; i++) {
      const x = camX - R + fit(hash(i, 1) * R * 2 + Math.sin(now / 700 + i) * 18 - camX + carried[0], R * 2),
        h = fit(hash(i, 3) * top - (now / 1000) * (26 + hash(i, 7) * 26), top),
        z = camY - R + fit(hash(i, 2) * R * 2 - camY + carried[1], R * 2);
      if (Math.hypot(x - camX - cam.eye[0], h - cam.eye[1], z - camY - cam.eye[2]) < 170) continue; // colado na câmera vira um borrão
      billboard(
        CELL.solid,
        x,
        h,
        z,
        1.3 + (cam.dist / 900) * 1.6,
        PARTY[i % 5],
        0.9 * Math.abs(Math.cos(now / 240 + i)) + 0.1,
        false,
        now / 260 + i,
      );
    }
  }

  /* ---------- a cada quadro ---------- */
  const winter = season && season.scene,
    seen = new WeakSet();
  season = {
    scene(now, pal) {
      const snowy = pal.snow > 0.3;
      if (winter && snowy) winter(now, pal);
      if (trechoRoof()) return;
      /* viatura destruída também vira fogos */
      for (const w of wrecks)
        if (!seen.has(w)) {
          seen.add(w);
          if (!w.quiet) fire(now, w.x, w.y, 60, 90, 0.12);
        }
      if (now > nextShell && !paused) {
        nextShell = now + (partying() ? rnd(130, 330) : state === 'menu' ? rnd(450, 1000) : snowy ? rnd(2600, 4200) : rnd(850, 1700));
        launch(now);
      }
      for (let i = shells.length - 1; i >= 0; i--) if (!drawShell(shells[i], now)) shells.splice(i, 1);
      if (partying()) confetti(now, gfx.fx ? 170 : 60);
      else if (!snowy && gfx.fx) confetti(now, 34);
    },
    carry(dx, dy) {
      for (const f of shells) (f.x += dx), (f.z += dy);
    },
    /* no início a câmera baixa um pouco e deixa o céu aparecer */
    camera(goal) {
      goal.pitch = 0.2;
      goal.up = 10;
    },
    /* o painel mostra a virada na hora; depois o relógio volta ao normal */
    rehearse() {
      shift = MIDNIGHT - Date.now() - 13000;
      setTimeout(() => (shift = 0), 56000);
    },
  };

  /* ---------- contagem regressiva ---------- */
  const tag = document.querySelector('.natal-tag') || document.createElement('p');
  tag.className = 'natal-tag virada-tag';
  if (!tag.isConnected) $('title').before(tag);
  const big = document.createElement('div');
  big.id = 'virada';
  big.setAttribute('aria-live', 'polite');
  big.hidden = true;
  $('game').append(big);
  const two = (n) => String(n).padStart(2, '0');
  function show(text, cls) {
    if (big.textContent === text) return;
    big.textContent = text;
    big.className = '';
    void big.offsetWidth; // recomeça a animação
    big.className = cls;
    big.hidden = !text;
  }
  function tick() {
    const ms = left(),
      s = Math.ceil(ms / 1000);
    if (ms > 0) {
      const clockText = two(Math.floor(s / 3600)) + ':' + two(Math.floor(s / 60) % 60) + ':' + two(s % 60);
      tag.innerHTML = '';
      tag.append('FALTAM ', Object.assign(document.createElement('b'), { textContent: clockText }), ' PARA ' + YEAR);
      if (s <= 10) {
        if (big.textContent !== String(s) && state === 'play') beep(s > 3 ? 660 : 880, 0.14, 0, 0.06, 'triangle');
        show(String(s), 'count');
      } else show('', '');
    } else {
      tag.textContent = 'FELIZ ' + YEAR + '!';
      show(ms > -9000 && state !== 'over' ? 'FELIZ ' + YEAR + '!' : '', 'party');
    }
  }
  tick();
  setInterval(tick, 200);

  /* ---------- roupa da virada: branco e cartola ---------- */
  const hatRing = (y, r, lift = 0) =>
    Array.from({ length: 24 }, (_, j) => {
      const a = (j / 24) * TAU;
      return [0.05 + Math.cos(a) * r * 1.06, y + 0.55 + Math.sin(a) ** 2 * lift, Math.sin(a) * r * 0.95];
    });
  HATS.cartola = () => (m) => {
    const c = '#14161d';
    m.skin([hatRing(4.9, 2.6), hatRing(5.1, 4.1, 0.5), hatRing(4.95, 4.15, 0.5), hatRing(4.75, 2.6)], c, PAINT);
    m.skin([hatRing(4.9, 2.65), hatRing(7.4, 2.5), hatRing(9.9, 2.85), hatRing(10.05, 2.7), hatRing(10, 0.02)], c, PAINT, true);
    m.skin([hatRing(5, 2.76), hatRing(6.2, 2.7)], GOLD, PAINT);
    for (let i = 0; i < 18; i++) {
      const a = i * 2.4,
        y = 7.35 + (i / 18) * 2.7;
      m.ball(0.05 + Math.cos(a) * 2.72, y, Math.sin(a) * 2.45, 0.2, PARTY[i % 5], LIT, 5);
    }
  };
  HATS.festa = () => (m) => {
    for (let i = 0; i < 6; i++) m.cone(0, 5.2 + i, 0, 2.3 - i * 0.37, 2.3 - (i + 1) * 0.37, 1.02, 16, i % 2 ? '#ffffff' : '#ff4f7a', SATIN);
    for (let i = 0; i < 7; i++) m.ball(Math.cos(i * 0.9) * 0.6, 11.5 + (i % 2) * 0.4, Math.sin(i * 0.9) * 0.6, 0.45, PARTY[i % 5], SATIN, 6);
  };
  HERO.Cabeça.chapeu.list.push({ id: 'cartola', name: 'Cartola da virada' }, { id: 'festa', name: 'Chapéu de festa' });
  Object.assign(HERO_BASE, { chapeu: 'cartola', roupa: 'camiseta', corRoupa: '#e9e6df', corCalca: '#e4e0d6' });
}
