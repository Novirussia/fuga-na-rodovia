/* ---------- clima e hora do dia ----------
   A partida segue o tempo que faz na região do jogador, e ele só muda numa fuga longa. Sem essa resposta, um
   clima pode ser sorteado. Tudo entra e sai devagar; a noite cai uma vez e demora a passar.
   Chuva deixa a pista lisa para todo mundo; na neblina você vê menos, mas a polícia também */
const SKY = { dusk: [55, 100], night: [85, 120], day: [130, 170], turn: [110, 160], real: [95, 140], drawn: [60, 90] };
const NIGHT = { sun: [0.3, 0.38, 0.68], sky: [0.19, 0.24, 0.44], bounce: [0.11, 0.12, 0.2], fog: [0.03, 0.045, 0.1] };
const calmMotion = matchMedia('(prefers-reduced-motion: reduce)');
let sky = null;
function resetSky() {
  const at = rnd(...SKY.dusk),
    real = outside ? (outside.sky === 'limpo' ? '' : outside.sky) : null,
    first = real ?? (Math.random() < 0.45 ? (Math.random() < 0.6 ? 'chuva' : 'neblina') : '');
  sky = {
    ...{ dark: 0, rain: 0, fog: 0, storm: 0, bolt: 0, boltAt: 9, thunderAt: 0, melt: heat() * (state === 'menu' ? 0.6 : 0.3) },
    ...{ kind: '', first, next: real ? 1.5 : first ? rnd(22, 45) : rnd(...SKY.turn), last: '', phase: rnd(0, TAU), hurry: 0 },
    ...{ sunset: at, sunrise: at + rnd(...SKY.night), told: false, warm: false },
  };
  /* já estava chovendo ou com neblina quando a fuga começou */
  if (real === 'chuva') sky.rain = 0.45;
  if (real === 'neblina') sky.fog = 0.45;
}
/* na região gelada a chuva vira nevasca */
function startWeather(kind, time = rnd(...SKY.drawn)) {
  if (kind === 'chuva' && biome === 3 && sky.melt < 0.5) kind = 'nevasca';
  sky.kind = sky.last = kind;
  sky.next = T + time;
  say({ chuva: 'CHUVA! Pista lisa', neblina: 'NEBLINA!', nevasca: 'NEVASCA!' }[kind]);
  if (!policeMode()) radio(kind);
}
function updateSky(dt) {
  if (T > sky.next)
    if (sky.kind) {
      sky.kind = '';
      sky.next = T + rnd(...SKY.turn);
    } else if (sky.first) {
      startWeather(sky.first, rnd(...(outside ? SKY.real : SKY.drawn)));
      sky.first = '';
    } else startWeather(sky.last === 'chuva' ? 'neblina' : 'chuva');
  if (T > sky.sunrise) {
    sky.sunset = T + rnd(...SKY.day);
    sky.sunrise = sky.sunset + rnd(...SKY.night);
    sky.told = false;
  }
  const hurry = T < sky.hurry ? 6 : 1, // só o painel de testes apressa
    ease = (k, goal, speed) => (sky[k] += (goal - sky[k]) * (1 - Math.exp(-dt * speed * hurry))),
    wave = 0.8 + 0.2 * Math.sin(T / 15 + sky.phase); // aperta e afrouxa ao longo da fuga
  ease('dark', T > sky.sunset && T < sky.sunrise - 20 ? 1 : 0, 0.11);
  ease('rain', sky.kind === 'chuva' ? wave : 0, 0.15);
  ease('fog', (sky.kind === 'neblina' ? 1 : sky.kind === 'nevasca' ? 0.8 : 0) * wave, 0.13);
  ease('storm', sky.kind === 'nevasca' ? wave : 0, 0.15);
  if (sky.dark > 0.55 && !sky.told && BIOMES[biome].night < 0.6) {
    sky.told = true;
    say('ANOITECEU');
    if (!policeMode()) radio('noite');
  }
  /* calor derrete o especial de inverno aos poucos */
  if (BIOMES[biome].thaw) {
    ease('melt', heat(), 0.022);
    if (heat() > 0.2 && !sky.warm && T > 7) {
      sky.warm = true;
      say(outside.temp + '° AÍ FORA: a neve está derretendo!');
      if (!policeMode()) radio('calor');
    }
  }
  /* relâmpago: um clarão curto e o trovão chega depois */
  sky.bolt = Math.max(0, sky.bolt - dt * 2.6);
  if (sky.rain > 0.6 && T > sky.boltAt) {
    sky.bolt = calmMotion.matches ? 0 : 1;
    sky.boltAt = T + rnd(12, 26);
    sky.thunderAt = T + rnd(0.5, 1.6);
  }
  if (sky.thunderAt && T > sky.thunderAt) {
    sky.thunderAt = 0;
    thunder();
  }
  rainSound();
}
/* quanto o pneu segura e até onde a polícia enxerga */
const wetGrip = () => 1 - 0.34 * sky.rain - 0.22 * sky.storm;
const sight = () => 1 - 0.38 * sky.fog;
/* escurece, molha ou embaça as cores da região */
function tintSky(pal) {
  if (pal.thaw && sky.melt > 0.01) {
    pal.melt = sky.melt;
    pal.snow *= 1 - 0.9 * sky.melt;
    pal.wet = 0.6 * sky.melt;
    if (sky.melt > 0.4 && pal.air === 'snow') pal.air = '';
  }
  if (state === 'menu') return pal;
  const mix = (k, to, t) => (pal[k] = pal[k].map((v, i) => lerp(v, to[i], t))),
    scale = (k, m) => (pal[k] = pal[k].map((v) => v * m)),
    d = sky.dark * 0.94 * (1 - pal.night),
    r = sky.rain;
  for (const k in NIGHT) mix(k, NIGHT[k], d);
  pal.night = Math.max(pal.night, sky.dark * 0.94, (r * 0.3 + sky.fog * 0.35) * 1);
  if (r > 0.01) {
    scale('sun', 1 - 0.78 * r);
    scale('sky', 1 - 0.24 * r);
    scale('road', 1 - 0.5 * r);
    scale('ground', 1 - 0.34 * r);
    scale('speck', 1 - 0.3 * r);
    scale('edge', 1 - 0.42 * r);
    pal.snow *= 1 - 0.55 * r; // a água leva o gelo do asfalto
    const grey = (pal.fog[0] + pal.fog[1] + pal.fog[2]) / 3;
    mix('fog', [grey * 0.66, grey * 0.74, grey * 0.84], r);
  }
  if (sky.fog > 0.01) {
    const g = lerp(0.62, 0.1, Math.max(sky.dark, pal.night > 0.9 ? 1 : 0));
    mix('fog', [g * 0.95, g, g * 1.06], sky.fog);
    scale('sun', 1 - 0.55 * sky.fog);
    mix('sky', [g * 0.9, g * 0.95, g], sky.fog * 0.6);
  }
  if (sky.bolt > 0) {
    const b = sky.bolt * sky.bolt * 1.5;
    for (const k of ['sun', 'sky']) pal[k] = pal[k].map((v, i) => v + [0.8, 0.9, 1.1][i] * b * (k === 'sun' ? 1 : 0.5));
  }
  pal.wet = Math.max(r, pal.wet || 0);
  if (sky.storm > 0.4) pal.air = 'snow';
  else if (r > 0.3) pal.air = '';
  return pal;
}
/* até onde a vista alcança, medido a partir do carro */
function skyRange(range) {
  if (state === 'menu') return range;
  const f = sky.fog,
    n = 0.12 * sky.dark + 0.12 * sky.rain;
  return [lerp(range[0], 150, f) * (1 - n), lerp(range[1], 640, f) * (1 - n)];
}
/* riscos por cima da cena: chuva quase em pé, nevasca deitada pelo vento */
function drawRain(now) {
  streaks(now, sky.rain, maxD > 1 ? 190 : 110, clamp(-P.vx / 2600, -0.2, 0.2) - 0.12, 1.9, '208,226,246', 0.62, 1.4);
  streaks(now, sky.storm, maxD > 1 ? 130 : 75, -1.9, 0.75, '255,255,255', 0.75, 2.2);
}
function streaks(now, amount, many, slant, fast, color, alpha, thick) {
  if (amount < 0.04) return;
  g.strokeStyle = `rgba(${color},${alpha * amount})`;
  g.lineWidth = thick;
  g.lineCap = 'round';
  g.beginPath();
  for (let i = 0; i < many * amount; i++) {
    const run = hash(i, 24) + (now / 1000) * fast * (0.75 + hash(i, 21) * 0.6),
      len = (slant < -1 ? 7 : 16) + hash(i, 23) * (slant < -1 ? 10 : 26),
      y = (run % 1) * (H + 80) - 40,
      span = W + Math.abs(slant) * H,
      x = ((hash(i, 22) + Math.floor(run) * 0.37) % 1) * span + (y - (slant < 0 ? 0 : H)) * slant;
    g.moveTo(x, y);
    g.lineTo(x + len * slant, y + len);
  }
  g.stroke();
  g.lineCap = 'butt';
}
function drawSplashes(now) {
  if (sky.rain < 0.2) return;
  const R = Math.min(cam.dist * 0.5, 520);
  for (let i = 0; i < 40; i++) {
    const t = now / 420 + hash(i, 31),
      k = t % 1,
      n = Math.floor(t);
    decal(CELL.ring, camX + (hash(n, i) * 2 - 1) * R, camY + (hash(i, n + 5) * 2 - 1) * R, 4 + k * 15, '#e8f4ff', (1 - k) * 0.85 * sky.rain, true);
  }
}

/* ---------- som ---------- */
let rainLoop = null,
  thunderSound;
function rainSound() {
  if (!AC) return;
  const want = muted ? 0 : sky.rain * 0.085 + sky.storm * 0.07;
  if (!rainLoop) {
    if (want < 0.004) return;
    const src = AC.createBufferSource(),
      tone = AC.createBiquadFilter(),
      out = AC.createGain();
    src.buffer = recipe(3, (t, n, low) => n * 0.42 + low * 0.9);
    src.loop = true;
    tone.type = 'lowpass';
    out.gain.value = 0;
    src.connect(tone).connect(out).connect(AC.destination);
    src.start(0, 0.1);
    src.loopStart = 0.1;
    src.loopEnd = 2.9;
    rainLoop = { out, tone };
  }
  rainLoop.out.gain.setTargetAtTime(want, AC.currentTime, 0.3);
  rainLoop.tone.frequency.setTargetAtTime(sky.storm > sky.rain ? 620 : 5200, AC.currentTime, 0.3);
}
function rainOff() {
  if (rainLoop) rainLoop.out.gain.setTargetAtTime(0, AC.currentTime, 0.12);
}
function thunder() {
  if (!AC || muted) return;
  thunderSound ||= recipe(3.2, (t, n, low) => low * 5 * (Math.exp(-t * 1.6) + 0.8 * Math.exp(-((t - 0.5) ** 2) * 30) + 0.5 * Math.exp(-((t - 1.2) ** 2) * 12)) * Math.min(1, t * 14));
  playAt(thunderSound, P.x + rnd(-300, 300), P.y, 0.3, rnd(0.7, 1));
}
