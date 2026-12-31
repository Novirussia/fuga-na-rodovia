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
  input.x = input.y = input.side = 0;
  input.up = false;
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
  f: 'b',
  control: 'b',
  x: 'x',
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
  setBrake(false);
  input.fire = false;
});

function over(why) {
  learnRun(why);
  state = 'over';
  sirenOff();
  rainOff();
  $('radio').hidden = true;
  radio(why === 'O fugitivo escapou' ? 'escapou' : 'fim');
  release();
  setD(false);
  setBrake(false);
  input.fire = false;
  $('msg').textContent = '';
  const s = Math.floor(score),
    rec = s > best && !(fair && fair.broken);
  if (rec) {
    best = s;
    try {
      localStorage.setItem(bestKey(), s);
    } catch (e) {}
  }
  if (!policeMode()) keepGhost(s);
  $('why').textContent = save.troll ? 'Nem trapaceando!' : why;
  $('final').textContent = s.toLocaleString('pt-BR');
  $('record').textContent = rec ? 'Novo recorde!' : '';
  $('sCash').textContent = cashFmt(earned);
  $('sLost').hidden = $('lostLabel').hidden = !lostCash;
  $('sLost').textContent = '− ' + cashFmt(lostCash);
  $('sTime').textContent = Math.floor(T / 60) + ':' + String(Math.floor(T % 60)).padStart(2, '0');
  $('sKills').textContent = kills;
  $('sBoxes').textContent = got;
  $('sDist').textContent = (dist / 8000).toFixed(1).replace('.', ',') + ' km';
  $('sBest').textContent = best.toLocaleString('pt-BR');
  $('sJumps').textContent = jumps;
  lastRun = {
    mode: gameMode,
    why,
    score: s,
    record: rec,
    kills,
    time: $('sTime').textContent,
    model: foot ? foot.car.model : P.model,
    facts: [
      ['TEMPO', $('sTime').textContent],
      [policeMode() ? 'CAPTURAS' : 'VIATURAS', String(kills)],
      ['SALTOS', String(jumps)],
    ],
  };
  const id = play;
  offerScore(s, endPlay(why), id, rec);
  clearTimeout(endId);
  endId = setTimeout(() => {
    $('end').hidden = false;
  }, 900);
}
function start() {
  lookOutside(); // renova se já faz tempo
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)();
    AC.resume();
  } catch (e) {}
  for (const k in keys) keys[k] = false;
  release();
  setD(false);
  setBrake(false);
  input.fire = false;
  clearTimeout(endId);
  state = 'play';
  reset();
  radioState.until = 0;
  radio(policeMode() ? 'patrulha' : 'inicio');
  setPause(false);
  startPlay();
  playId = null;
  play.then((id) => (playId = id));
  $('game').classList.remove('menu');
  $('screen').style.display = 'none';
  $('end').hidden = true;
  $('go').blur();
  $('again').blur();
}
$('go').onclick = $('again').onclick = start;
$('toHome').onclick = () => {
  clearTimeout(endId);
  state = 'menu';
  hush();
  $('end').hidden = true;
  $('msg').textContent = '';
  $('screen').style.display = '';
  $('game').classList.add('menu');
  reset();
  renderHome();
  useNewVersion();
};
for (const b of document.querySelectorAll('.openShop'))
  b.onclick = () => {
    notice = trial = null;
    renderShop();
    $('shop').hidden = false;
    findCarCode();
  };
for (const b of document.querySelectorAll('#shopTabs button'))
  b.onclick = () => {
    shopTab = b.dataset.tab;
    notice = trial = null;
    $('shop').scrollTop = 0;
    renderShop();
  };
$('closeShop').onclick = () => {
  $('shop').hidden = true;
  renderHome();
};
renderHome();

reset();
walletReady = syncWallet();
lookOutside();
const STEP = 1 / 60;
let last = performance.now(),
  acc = 0,
  due = 0,
  restAt = 0,
  shown = false;
/* o instante da batida final, antes de abrir o resultado */
const crashing = () => state === 'over' && P.hp <= 0 && !foot && overT < 0.3 && !calmMotion.matches;
const covered = () => ['options', 'shop', 'rank', 'badges', 'share', 'end'].some((id) => !$(id).hidden);
/* bateria: 60 quadros por segundo no máximo (mesmo em tela de 90 ou 120 Hz), 30 na tela inicial,
   e nada é desenhado quando outra tela cobre a cena ou o jogo está escondido */
function loop(now) {
  if (paused || (state !== 'play' && covered())) {
    last = now;
    acc = 0;
    if (!paused && now - restAt > 2500) quiet();
    setTimeout(() => requestAnimationFrame(loop), 120);
    return;
  }
  requestAnimationFrame(loop);
  if (!shown) {
    last = now;
    if (!glReady()) return;
    shown = true;
    renderHome();
  }
  if (now < due - 2) return;
  const gap = 1000 / (state === 'menu' && !reveal ? 30 : 60);
  due = Math.max(due + gap, now + gap / 2);
  if (state !== 'menu') restAt = now;
  else if (now - restAt > 4000) quiet();
  const fd = Math.min(0.1, (now - last) / 1000);
  last = now;
  timeScale += ((state === 'play' && P.air ? P.slow : crashing() ? 0.25 : 1) - timeScale) * Math.min(1, fd * 9);
  acc += fd * timeScale; // câmera lenta durante o salto e na batida final
  /* ritmo médio dos quadros: se ficar lento por um segundo, tira os efeitos; depois, pontos da tela */
  gfx.pace += (fd - gfx.pace) * 0.05;
  if (state === 'play' && gfx.level < GFX_STEPS.length - 1) {
    slow = gfx.pace > 0.0195 ? slow + fd : 0;
    if (slow > 1) {
      setGfx(gfx.level + 1);
      gfx.pace = STEP;
      if (shadow.size !== gfx.shade) shadowSize(gfx.shade);
      resize();
      try {
        localStorage.setItem('fuga-nivel', JSON.stringify({ level: gfx.level, at: Date.now() }));
      } catch (e) {}
    }
  }
  while (acc >= STEP) {
    acc -= STEP;
    if (state === 'menu') continue;
    try {
      update(STEP);
    } catch (e) {
      gameSlip(e);
    }
  }
  if (reveal) stepReveal(fd);
  draw(state === 'menu' ? 1 : acc / STEP, fd, now);
}
requestAnimationFrame((now) => {
  loop(now);
  if (window.requestIdleCallback) requestIdleCallback(warmMeshes, { timeout: 900 });
});
