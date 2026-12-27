/* evento de temporada: um arquivo à parte preenche (ex.: natal/natal.js) */
let season = null;
let gameMode = 'fuga'; // 'fuga' ou 'policia'
const $ = (id) => document.getElementById(id);
const cv = $('c'),
  g = cv.getContext('2d');
const TAU = Math.PI * 2,
  rnd = (a, b) => a + Math.random() * (b - a),
  clamp = (v, a, b) => (v < a ? a : v > b ? b : v),
  lerp = (a, b, t) => a + (b - a) * t;
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const hash = (a, b) => {
  const n = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return n - Math.floor(n);
};
/* cor de cada item: Gasolina, $ malote, Nitro, Escudo, + reparo, Pulso, Óleo.
   Só no modo polícia: Spikes, Bloqueio e Reforço */
const ITEMS = {
  G: '#ff5a3c',
  $: '#ffe066',
  N: '#38d9ff',
  E: '#b07cff',
  '+': '#43d17a',
  P: '#ffb224',
  O: '#c9ced8',
  S: '#8fb4ff',
  B: '#ff8f3a',
  R: '#4f8dff',
};
/* câmera: vista de cima, inclinada para mostrar a altura das coisas */
const FOV = 0.66,
  PITCH = 1.01;
let W,
  H,
  D,
  baseZ,
  camDist,
  maxD = 1.5,
  slow = 0;
/* gráficos: começa completo e alivia sozinho se o aparelho não acompanhar.
   O nível fica guardado por uma semana, para a próxima partida já começar lisa */
const GFX_STEPS = [
  { fx: true, d: 1.5, shade: 1536 },
  { fx: false, d: 1.5, shade: 1536 },
  { fx: false, d: 1, shade: 1024 },
  { fx: false, d: 0.7, shade: 1024 },
];
const gfx = { level: 0, fx: true, shade: 1536, pace: 1 / 60 };
function setGfx(level) {
  gfx.level = level;
  gfx.fx = GFX_STEPS[level].fx;
  gfx.shade = GFX_STEPS[level].shade;
  maxD = GFX_STEPS[level].d;
  slow = 0;
}
try {
  localStorage.removeItem('fuga-graficos');
  const v = JSON.parse(localStorage.getItem('fuga-nivel'));
  if (v && GFX_STEPS[v.level] && Date.now() - v.at < 6048e5) setGfx(v.level);
} catch (e) {}
function resize() {
  D = Math.min(devicePixelRatio || 1, maxD);
  W = cv.clientWidth;
  H = cv.clientHeight;
  for (const c of [cv, $('c3d')]) {
    c.width = W * D;
    c.height = H * D;
  }
  camDist = Math.max(580 / (2 * Math.tan(FOV / 2) * (W / H)), 1020);
  baseZ = H / (0.85 * camDist); // pontos da tela por unidade do mundo
}
addEventListener('resize', resize);
resize();
const ROAD = 470, // três faixas para cada lado
  roadX = (y) => Math.sin(y / 1400) * 140 + Math.sin(y / 3100) * 220;
