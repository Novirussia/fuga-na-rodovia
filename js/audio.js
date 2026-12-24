/* ---------- som ---------- */
let AC,
  noise,
  muted = false,
  sirens = null,
  lastBoom = 0;
function beep(f, d, delay = 0, vol = 0.05, type = 'square') {
  if (!AC || muted) return;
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
/* sirene: um oscilador cujo tom sobe e desce (o LFO faz a varredura) */
function sirenVoice(base, depth) {
  const osc = AC.createOscillator(),
    lfo = AC.createOscillator(),
    sweep = AC.createGain(),
    filter = AC.createBiquadFilter(),
    vol = AC.createGain();
  osc.type = 'sawtooth';
  osc.frequency.value = base;
  lfo.type = 'triangle';
  lfo.frequency.value = 0.3;
  sweep.gain.value = depth;
  filter.type = 'lowpass';
  filter.frequency.value = 2200;
  vol.gain.value = 0;
  lfo.connect(sweep).connect(osc.frequency);
  osc.connect(filter).connect(vol).connect(AC.destination);
  osc.start();
  lfo.start();
  return { lfo, vol };
}
/* as duas viaturas mais próximas tocam: longe é o toque longo, perto é o rápido */
function siren() {
  if (!AC) return;
  if (!sirens) sirens = [sirenVoice(950, 320), sirenVoice(820, 250)];
  const near = cops.map((c) => Math.hypot(c.x - P.x, c.y - P.y)).sort((a, b) => a - b);
  sirens.forEach((s, i) => {
    const d = near[i] ?? Infinity,
      level = muted || d > 1500 ? 0 : 0.012 + 0.04 * clamp(1 - d / 1100, 0, 1);
    s.vol.gain.setTargetAtTime(level * (i ? 0.6 : 1), AC.currentTime, 0.12);
    s.lfo.frequency.setTargetAtTime(d < 260 ? 3.4 + i : 0.3 + i * 0.13, AC.currentTime, 0.08);
  });
}
function sirenOff() {
  if (sirens) for (const s of sirens) s.vol.gain.setTargetAtTime(0, AC.currentTime, 0.1);
}
document.addEventListener('visibilitychange', () => {
  if (AC) AC[document.hidden ? 'suspend' : 'resume']();
});
$('mute').onclick = (e) => {
  muted = !muted;
  if (muted) sirenOff();
  e.target.textContent = 'Som: ' + (muted ? 'desligado' : 'ligado');
  e.target.blur();
};
