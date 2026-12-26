/* ---------- som ---------- */
let AC,
  noise,
  muted = false,
  lastBoom = 0;
/* fora da partida o som desliga por completo; acorda sozinho no próximo barulho */
function quiet() {
  if (AC && AC.state === 'running' && AC.currentTime > radioState.talkUntil + 1) AC.suspend();
}
function wake() {
  restAt = performance.now();
  if (AC.state === 'suspended' && !document.hidden) AC.resume();
}
function beep(f, d, delay = 0, vol = 0.05, type = 'square') {
  if (!AC || muted) return;
  wake();
  const o = AC.createOscillator(),
    v = AC.createGain(),
    t = AC.currentTime + delay;
  o.type = type;
  o.frequency.value = f;
  v.gain.setValueAtTime(vol, t);
  v.gain.exponentialRampToValueAtTime(0.001, t + d);
  o.connect(v).connect(AC.destination);
  o.start(t);
  o.stop(t + d);
}
function boom() {
  if (!AC || muted || AC.currentTime - lastBoom < 0.15) return;
  lastBoom = AC.currentTime;
  if (!noise) {
    noise = AC.createBuffer(1, AC.sampleRate * 0.6, AC.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 2;
  }
  const s = AC.createBufferSource(),
    f = AC.createBiquadFilter(),
    v = AC.createGain();
  s.buffer = noise;
  f.type = 'lowpass';
  f.frequency.value = 700;
  v.gain.value = 0.3;
  s.connect(f).connect(v).connect(AC.destination);
  s.start();
}
/* ---------- tiros ---------- */
let shotSound, hitSound;
/* monta um som curto a partir de uma fórmula: fn(tempo, ruído, ruído grave) */
function recipe(seconds, fn) {
  const rate = AC.sampleRate,
    buf = AC.createBuffer(1, rate * seconds, rate),
    d = buf.getChannelData(0);
  let low = 0;
  for (let i = 0; i < d.length; i++) {
    const n = Math.random() * 2 - 1;
    low += (n - low) * 0.12;
    d[i] = Math.tanh(fn(i / rate, n, low)) * Math.min(1, (d.length - i) / 800);
  }
  return buf;
}
/* toca um som num ponto do mapa: longe fica baixo e abafado, e vem do lado certo */
function playAt(buffer, x, y, volume, speed = 1) {
  const d = Math.hypot(x - P.x, y - P.y),
    near = clamp(1 - d / 1100, 0.08, 1),
    src = AC.createBufferSource(),
    air = AC.createBiquadFilter(),
    pan = AC.createStereoPanner(),
    vol = AC.createGain();
  src.buffer = buffer;
  src.playbackRate.value = speed;
  air.type = 'lowpass';
  air.frequency.value = 900 + 11000 * near * near;
  pan.pan.value = clamp((x - P.x) / 500, -0.85, 0.85);
  vol.gain.value = volume * near;
  src.connect(air).connect(pan).connect(vol).connect(AC.destination);
  src.start();
}
/* estalo seco, pancada grave do cano e o eco morrendo na estrada */
function gunshot(c) {
  if (!AC || muted) return;
  shotSound ||= recipe(0.75, (t, n, low) => {
    const crack = n * Math.exp(-t * 130) * 2.6,
      blast = low * Math.exp(-t * 24) * 7,
      thump = Math.sin(TAU * (46 * t + 5.5 * (1 - Math.exp(-t * 26)))) * Math.exp(-t * 19) * 1.5,
      echo = t > 0.07 ? low * (Math.exp(-(t - 0.07) * 7) * 0.8 + (t > 0.19 ? Math.exp(-(t - 0.19) * 9) * 0.6 : 0)) : 0;
    return crack + blast + thump + echo;
  });
  playAt(shotSound, c.x, c.y, 0.3, rnd(0.92, 1.08));
}
/* bala na lataria */
function bulletHit() {
  if (!AC || muted) return;
  hitSound ||= recipe(0.32, (t, n) => {
    const ring = (f, k, a) => Math.sin(TAU * f * t) * Math.exp(-t * k) * a;
    return n * Math.exp(-t * 160) * 1.4 + ring(2130, 22, 0.5) + ring(3370, 30, 0.35) + ring(5210, 38, 0.2) + ring(240, 40, 0.9);
  });
  playAt(hitSound, P.x, P.y, 0.16, rnd(0.85, 1.2));
}

/* salto e pouso */
let airSound, landSound;
function whoosh() {
  if (!AC || muted) return;
  airSound ||= recipe(0.9, (t, n, low) => low * 2.4 * Math.sin(Math.min(1, t / 0.9) * Math.PI) + (t < 0.12 ? n * 0.5 * Math.exp(-t * 40) : 0));
  playAt(airSound, P.x, P.y, 0.22);
}
function thud() {
  if (!AC || muted) return;
  landSound ||= recipe(0.45, (t, n, low) => Math.sin(TAU * (58 * t + 3 * (1 - Math.exp(-t * 20)))) * Math.exp(-t * 14) * 2 + low * Math.exp(-t * 20) * 5 + n * Math.exp(-t * 60) * 0.6);
  playAt(landSound, P.x, P.y, 0.32);
}

/* batida em árvore (estalo de madeira) ou em poste e placa (lata) */
const crashSound = {};
function crash(kind) {
  if (!AC || muted) return;
  crashSound[kind] ||=
    kind === 'wood'
      ? recipe(0.6, (t, n, low) => {
          const snap = (at) => (t > at ? n * Math.exp(-(t - at) * 90) : 0);
          return snap(0) * 1.6 + snap(0.05) + snap(0.13) * 0.7 + low * Math.exp(-t * 13) * 6 + Math.sin(TAU * 74 * t) * Math.exp(-t * 18);
        })
      : recipe(0.5, (t, n) => {
          const ring = (f, k, a) => Math.sin(TAU * f * t) * Math.exp(-t * k) * a;
          return n * Math.exp(-t * 90) + ring(410, 12, 0.7) + ring(1130, 15, 0.5) + ring(1870, 20, 0.35) + ring(120, 26, 0.9);
        });
  playAt(crashSound[kind], P.x, P.y, 0.26, rnd(0.88, 1.14));
}

/* ---------- sirene de viatura ----------
   Imita o circuito de uma sirene eletrônica de verdade: o tom sobe carregando e desce
   descarregando, sai quase quadrado do amplificador e passa pela corneta do alto-falante.
   "wail" é o toque longo; "yelp" é o rápido, usado de perto. */
const SIREN = { wail: [5.2, 2, 620, 1480], yelp: [2.4, 8, 680, 1450], pack: [6.4, 3, 560, 1300] },
  SIREN_RATE = 24000,
  sirenWaves = {};
function sirenLoop(name) {
  const d = (sirenWaves[name] ||= sirenWave(...SIREN[name])),
    buf = AC.createBuffer(1, d.length, SIREN_RATE);
  buf.copyToChannel(d, 0);
  return buf;
}
/* a conta não depende do som estar ligado: dá para adiantar antes da partida */
function sirenWave(seconds, cycles, low, high) {
  const rate = SIREN_RATE,
    n = Math.round(rate * seconds),
    d = new Float32Array(n),
    freq = new Float32Array(n);
  let total = 0;
  for (let i = 0; i < n; i++) {
    const t = ((i / n) * cycles) % 1,
      rise = 0.42,
      v =
        t < rise
          ? (1 - Math.exp((-3 * t) / rise)) / (1 - Math.exp(-3))
          : (Math.exp((-2.2 * (t - rise)) / (1 - rise)) - Math.exp(-2.2)) / (1 - Math.exp(-2.2));
    freq[i] = low * (high / low) ** v;
    total += freq[i] / rate;
  }
  const fit = Math.round(total) / total; // número inteiro de ondas: o laço não estala
  let phase = 0;
  for (let i = 0; i < n; i++) {
    phase += (freq[i] * fit) / rate;
    const w = Math.sin(phase * TAU);
    d[i] = Math.tanh(3.2 * w + 0.5 * Math.sin(phase * TAU * 2 + 0.6)) * 0.8;
  }
  return d;
}
/* eco da rua */
function streetEcho() {
  const n = AC.sampleRate * 1.3,
    buf = AC.createBuffer(2, n, AC.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch);
    let smooth = 0;
    for (let i = 0; i < n; i++) {
      smooth += ((Math.random() * 2 - 1) * Math.exp((-5 * i) / n) - smooth) * 0.35;
      d[i] = i < AC.sampleRate * 0.02 ? 0 : smooth;
    }
  }
  return buf;
}
function makeSiren() {
  const filter = (type, f, q, gain = 0) => {
    const b = AC.createBiquadFilter();
    b.type = type;
    b.frequency.value = f;
    b.Q.value = q;
    b.gain.value = gain;
    return b;
  };
  const chain = [
    filter('highpass', 480, 0.7),
    filter('peaking', 1150, 1.4, 7),
    filter('peaking', 2500, 2, 5),
    filter('lowpass', 4200, 0.7),
  ];
  for (let i = 1; i < chain.length; i++) chain[i - 1].connect(chain[i]);
  const air = chain[3],
    pan = AC.createStereoPanner(),
    out = AC.createGain(),
    dry = AC.createGain(),
    wet = AC.createGain(),
    echo = AC.createConvolver();
  echo.buffer = streetEcho();
  out.gain.value = 0;
  air.connect(dry).connect(pan);
  air.connect(echo).connect(wet).connect(pan);
  pan.connect(out).connect(AC.destination);
  const voice = (buffer) => {
    const src = AC.createBufferSource(),
      vol = AC.createGain();
    src.buffer = buffer;
    src.loop = true;
    vol.gain.value = 0;
    src.connect(vol).connect(chain[0]);
    src.start();
    return { src, vol };
  };
  return { wail: voice(sirenLoop('wail')), yelp: voice(sirenLoop('yelp')), pack: voice(sirenLoop('pack')), air, pan, out, dry, wet };
}
let sirens = null,
  yelping = false;
/* ouve-se a viatura mais próxima: volume, lado, abafamento e efeito Doppler vêm da posição dela */
function siren() {
  if (!AC) return;
  if (!sirens) sirens = makeSiren();
  let c = null,
    d = 1e4,
    crowd = 0;
  if (policeMode()) {
    // é a sua própria sirene: acelera quando o fugitivo está perto
    c = P;
    d = runners.some((q) => !q.caught && Math.hypot(q.x - P.x, q.y - P.y) < 330) ? 200 : 700;
    crowd = 1;
  }
  for (const q of cops) {
    const e = Math.hypot(q.x - P.x, q.y - P.y);
    crowd += clamp(1.4 - e / 1000, 0, 1);
    if (e < d) {
      d = e;
      c = q;
    }
  }
  const S = sirens,
    to = (param, v, s = 0.12) => param.setTargetAtTime(v, AC.currentTime, s),
    near = clamp(1 - d / 1300, 0, 1),
    more = clamp((crowd - 1) / 7, 0, 1); // de uma viatura até oito em volta
  const duck = AC.currentTime < radioState.talkUntil ? 0.4 : 1; // abaixa enquanto o rádio fala
  to(S.out.gain, muted ? 0 : (0.035 + 0.085 * more) * near ** 1.3 * duck, 0.2);
  to(S.pack.vol.gain, crowd > 2 ? 0.25 + 0.55 * more : 0, 0.5); // coro das outras viaturas
  if (!c) return;
  yelping = d < (yelping ? 330 : 230);
  to(S.wail.vol.gain, yelping ? 0 : 1, 0.05);
  to(S.yelp.vol.gain, yelping ? 1 : 0, 0.05);
  to(S.air.frequency, 1300 + 3400 * near);
  to(S.dry.gain, 0.35 + 0.65 * near);
  to(S.wet.gain, 0.9 - 0.5 * near);
  to(S.pan.pan, clamp((c.x - P.x) / 600, -0.8, 0.8));
  const closing = ((c.vx - P.vx) * (P.x - c.x) + (c.vy - P.vy) * (P.y - c.y)) / (d || 1),
    doppler = clamp(1 + closing / 5200, 0.93, 1.07);
  to(S.wail.src.playbackRate, doppler);
  to(S.yelp.src.playbackRate, doppler);
}
function sirenOff() {
  if (sirens) sirens.out.gain.setTargetAtTime(0, AC.currentTime, 0.1);
}
document.addEventListener('visibilitychange', () => {
  if (AC) AC[document.hidden || paused || state !== 'play' ? 'suspend' : 'resume']();
});
$('mute').onclick = (e) => {
  muted = !muted;
  if (muted) {
    sirenOff();
    hush();
  }
  e.target.textContent = 'Som: ' + (muted ? 'desligado' : 'ligado');
  e.target.blur();
};
