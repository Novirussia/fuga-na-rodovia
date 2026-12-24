/* evento de temporada: um arquivo à parte preenche (ex.: natal/natal.js) */
let season = null;
const $ = (id) => document.getElementById(id);
const cv = $('c'),
  g = cv.getContext('2d', { alpha: false });
const TAU = Math.PI * 2,
  rnd = (a, b) => a + Math.random() * (b - a),
  clamp = (v, a, b) => (v < a ? a : v > b ? b : v),
  lerp = (a, b, t) => a + (b - a) * t;
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const hash = (a, b) => {
  const n = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return n - Math.floor(n);
};
let W,
  H,
  D,
  baseZ,
  maxD = 1.5,
  slow = 0;
function resize() {
  D = Math.min(devicePixelRatio || 1, maxD);
  W = cv.clientWidth;
  H = cv.clientHeight;
  cv.width = W * D;
  cv.height = H * D;
  baseZ = clamp(Math.min(W, H) / 610, 0.6, 1.1);
}
addEventListener('resize', resize);
resize();
const ROAD = 350,
  roadX = (y) => Math.sin(y / 1400) * 140 + Math.sin(y / 3100) * 220;
