/* ---------- clima e hora do dia ----------
   A noite cai e passa com o tempo da partida. Chuva, neblina e nevasca vêm sorteadas, uma de cada vez.
   Chuva deixa a pista lisa para todo mundo; na neblina você vê menos, mas a polícia também */
const SKY = { night: [28, 52, 46, 78], first: [14, 26], lasts: [22, 34], rest: [16, 28] };
const NIGHT = { sun: [0.3, 0.38, 0.68], sky: [0.19, 0.24, 0.44], bounce: [0.11, 0.12, 0.2], fog: [0.03, 0.045, 0.1] };
const calmMotion = matchMedia('(prefers-reduced-motion: reduce)');
let sky = null;
function resetSky() {
  const at = rnd(SKY.night[0], SKY.night[1]);
  sky = { dark: 0, rain: 0, fog: 0, storm: 0, kind: '', next: rnd(...SKY.first), last: '', sunset: at, sunrise: at + rnd(SKY.night[2], SKY.night[3]), told: false, bolt: 0, boltAt: 5, thunderAt: 0 };
}
/* na região gelada a chuva vira nevasca */
function startWeather(kind, time = rnd(...SKY.lasts)) {
  if (kind === 'chuva' && biome === 3) kind = 'nevasca';
  sky.kind = sky.last = kind;
  sky.next = T + time;
  say({ chuva: 'CHUVA! Pista lisa', neblina: 'NEBLINA!', nevasca: 'NEVASCA!' }[kind]);
  if (!policeMode()) radio(kind);
}
function updateSky(dt) {
  if (T > sky.next)
    if (sky.kind) {
      sky.kind = '';
      sky.next = T + rnd(...SKY.rest);
    } else startWeather(sky.last === 'chuva' || (sky.last !== 'neblina' && Math.random() < 0.35) ? 'neblina' : 'chuva');
  if (T > sky.sunrise) {
    sky.sunset = T + rnd(48, 70);
    sky.sunrise = sky.sunset + rnd(SKY.night[2], SKY.night[3]);
    sky.told = false;
  }
  const ease = (k, goal, speed) => (sky[k] += (goal - sky[k]) * (1 - Math.exp(-dt * speed)));
  ease('dark', T > sky.sunset && T < sky.sunrise - 7 ? 1 : 0, 0.42);
  ease('rain', sky.kind === 'chuva' ? 1 : 0, 0.7);
  ease('fog', sky.kind === 'neblina' ? 1 : sky.kind === 'nevasca' ? 0.8 : 0, 0.6);
  ease('storm', sky.kind === 'nevasca' ? 1 : 0, 0.7);
  if (sky.dark > 0.55 && !sky.told && BIOMES[biome].night < 0.6) {
    sky.told = true;
    say('ANOITECEU');
    if (!policeMode()) radio('noite');
  }
  /* relâmpago: um clarão curto e o trovão chega depois */
  sky.bolt = Math.max(0, sky.bolt - dt * 2.6);
  if (sky.rain > 0.7 && T > sky.boltAt) {
    sky.bolt = calmMotion.matches ? 0 : 1;
    sky.boltAt = T + rnd(7, 15);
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
  pal.wet = r;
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
