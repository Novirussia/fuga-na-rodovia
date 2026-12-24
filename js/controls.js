/* ---------- controles ---------- */
const zone = $('zone'),
  stick = $('stick'),
  knob = $('knob');
let pid = null,
  ox = 0,
  oy = 0;
function move(e) {
  const r = zone.getBoundingClientRect();
  let dx = e.clientX - r.left - ox,
    dy = e.clientY - r.top - oy;
  const d = Math.hypot(dx, dy),
    m = 40;
  if (d > m) {
    dx *= m / d;
    dy *= m / d;
  }
  input.x = dx / m;
  input.y = dy / m;
  knob.style.transform = `translate(${dx}px,${dy}px)`;
}
zone.addEventListener('pointerdown', (e) => {
  if (pid !== null) return;
  e.preventDefault();
  pid = e.pointerId;
  zone.setPointerCapture(pid);
  const r = zone.getBoundingClientRect();
  ox = clamp(e.clientX - r.left, 70, r.width - 30);
  oy = clamp(e.clientY - r.top, 40, r.height - 70);
  stick.style.left = ox + 'px';
  stick.style.top = oy + 'px';
  move(e);
});
zone.addEventListener('pointermove', (e) => {
  if (e.pointerId === pid) move(e);
});
function release() {
  pid = null;
  input.x = input.y = 0;
  knob.style.transform = '';
  stick.style.left = '';
  stick.style.top = '';
}
for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture'])
  zone.addEventListener(ev, (e) => {
    if (e.pointerId === pid) release();
  });
const bD = $('bDrift'),
  setD = (v) => {
    input.drift = v;
    bD.classList.toggle('on', v);
  };
bD.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  bD.setPointerCapture(e.pointerId);
  setD(true);
});
for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture'])
  bD.addEventListener(ev, () => setD(false));
$('game').addEventListener('contextmenu', (e) => e.preventDefault());
const MAP = {
  arrowleft: 'l',
  a: 'l',
  arrowright: 'r',
  d: 'r',
  arrowup: 'up',
  w: 'up',
  arrowdown: 'dn',
  s: 'dn',
  ' ': 'd',
  shift: 'd',
};
for (const ev of ['keydown', 'keyup'])
  addEventListener(ev, (e) => {
    const k = MAP[e.key.toLowerCase()];
    if (k && state === 'play' && !/INPUT/.test(e.target.tagName)) {
      keys[k] = ev === 'keydown';
      e.preventDefault();
    }
  });
addEventListener('blur', () => {
  for (const k in keys) keys[k] = false;
  release();
  setD(false);
});

function over(why) {
  state = 'over';
  sirenOff();
  release();
  setD(false);
  $('msg').textContent = '';
  const s = Math.floor(score),
    rec = s > best;
  if (rec) {
    best = s;
    try {
      localStorage.setItem('fuga-best', s);
    } catch (e) {}
  }
  $('why').textContent = why;
  $('final').textContent = s.toLocaleString('pt-BR');
  $('record').textContent = rec ? 'Novo recorde!' : '';
  $('sCash').textContent = cashFmt(earned);
  $('sTime').textContent = Math.floor(T / 60) + ':' + String(Math.floor(T % 60)).padStart(2, '0');
  $('sKills').textContent = kills;
  $('sBoxes').textContent = got;
  $('sDist').textContent = (dist / 8000).toFixed(1).replace('.', ',') + ' km';
  $('sBest').textContent = best.toLocaleString('pt-BR');
  offerScore(s, T);
  endPlay(why);
  clearTimeout(endId);
  endId = setTimeout(() => {
    $('end').hidden = false;
  }, 900);
}
function start() {
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)();
    AC.resume();
  } catch (e) {}
  for (const k in keys) keys[k] = false;
  release();
  setD(false);
  clearTimeout(endId);
  reset();
  state = 'play';
  startRun();
  startPlay();
  $('screen').style.display = 'none';
  $('end').hidden = true;
  $('go').blur();
  $('again').blur();
}
$('go').onclick = $('again').onclick = start;
for (const b of document.querySelectorAll('.openShop'))
  b.onclick = () => {
    notice = null;
    renderShop();
    $('shop').hidden = false;
  };
/* tela inicial: carro escolhido, recorde e dinheiro */
function renderHome() {
  const c = CARS.find((c) => c.id === save.car),
    x = $('heroCar').getContext('2d'),
    k = Math.min(4, 232 / c.sp.w);
  x.clearRect(0, 0, 360, 240);
  x.save();
  x.translate(180, 120);
  x.rotate(-Math.PI / 2);
  x.drawImage(c.sp, (-c.sp.w * k) / 2, (-c.sp.h * k) / 2, c.sp.w * k, c.sp.h * k);
  x.restore();
  $('heroStats').textContent = 'Recorde ' + best.toLocaleString('pt-BR') + '  ·  ' + cashFmt(save.money);
}
$('closeShop').onclick = () => {
  $('shop').hidden = true;
  renderHome();
};
renderHome();

reset();
const STEP = 1 / 60;
let last = performance.now(),
  acc = 0;
function loop(now) {
  const fd = Math.min(0.1, (now - last) / 1000);
  last = now;
  acc += fd;
  if (state === 'play' && maxD > 1) {
    slow = fd > 0.022 ? slow + 1 : Math.max(0, slow - 1);
    if (slow > 40) {
      maxD = 1;
      resize();
    }
  }
  while (acc >= STEP) {
    if (state !== 'menu') update(STEP);
    acc -= STEP;
  }
  draw(state === 'menu' ? 1 : acc / STEP, fd, now);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
