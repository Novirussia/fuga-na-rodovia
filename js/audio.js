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
/* sirene de viatura: uma só, com timbre de corneta; o LFO faz o tom subir e descer */
function sirenVoice() {
  const osc = AC.createOscillator(),
    lfo = AC.createOscillator(),
    sweep = AC.createGain(),
    low = AC.createBiquadFilter(),
    high = AC.createBiquadFilter(),
    vol = AC.createGain();
  const harmonics = [0, 1, 0.35, 0.18, 0.06];
  osc.setPeriodicWave(AC.createPeriodicWave(new Float32Array(harmonics.length), new Float32Array(harmonics)));
  osc.frequency.value = 920;
  lfo.frequency.value = 0.25;
  sweep.gain.value = 650; // em centésimos de semitom: varre de uns 630 a 1340 Hz
  low.type = 'lowpass';
  low.frequency.value = 2600;
  high.type = 'highpass';
  high.frequency.value = 450;
  vol.gain.value = 0;
  lfo.connect(sweep).connect(osc.detune);
  osc.connect(high).connect(low).connect(vol).connect(AC.destination);
  osc.start();
  lfo.start();
  return { lfo, vol };
}
/* só a viatura mais próxima toca: longe é o toque longo, colada é o rápido */
function siren() {
  if (!AC) return;
  if (!sirens) sirens = [sirenVoice()];
  const d = Math.min(1e4, ...cops.map((c) => Math.hypot(c.x - P.x, c.y - P.y))),
    level = muted ? 0 : 0.035 * clamp(1 - d / 1100, 0, 1),
    [s] = sirens;
  s.vol.gain.setTargetAtTime(level, AC.currentTime, 0.3);
  s.lfo.frequency.setTargetAtTime(d < 170 ? 3 : 0.25, AC.currentTime, 0.15);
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
