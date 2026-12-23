/* ---------- som ---------- */
let AC,
  noise,
  muted = false,
  sirenT = 0,
  sirenHi = false,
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
function siren(dt) {
  sirenT -= dt;
  if (sirenT > 0) return;
  sirenT = 0.45;
  let n = 1e4;
  for (const c of cops) n = Math.min(n, Math.hypot(c.x - P.x, c.y - P.y));
  if (n < 900) {
    sirenHi = !sirenHi;
    beep(sirenHi ? 880 : 620, 0.4, 0, 0.03 * (1 - n / 1000), 'triangle');
  }
}
$('mute').onclick = (e) => {
  muted = !muted;
  e.target.textContent = 'Som: ' + (muted ? 'desligado' : 'ligado');
  e.target.blur();
};
