/* ---------- opções de controle: joystick na tela, setas na tela ou controle de console ---------- */
const MODES = [
  ['joystick', 'Joystick', 'Arraste o polegar no lado esquerdo da tela.'],
  ['setas', 'Setas', 'Quatro setas na tela. Deslize entre elas para ir na diagonal.'],
  ['console', 'Controle de console', 'Xbox, PlayStation e outros, por Bluetooth ou cabo. Analógico ou direcional dirige; A/X, R1 ou R2 faz drift.'],
];
let mode = 'joystick',
  padName = '';
try {
  const m = localStorage.getItem('fuga-controle');
  if (MODES.some(([id]) => id === m)) mode = m;
} catch (e) {}

/* sem controle conectado, o joystick continua na tela para ninguém ficar sem dirigir */
function applyMode() {
  const console_ = mode === 'console' && padName;
  $('zone').hidden = mode === 'setas' || Boolean(console_);
  $('pad').hidden = mode !== 'setas';
  $('bDrift').hidden = Boolean(console_);
  $('padStatus').textContent = padName
    ? 'Controle conectado: ' + padName
    : mode === 'console'
      ? 'Nenhum controle encontrado. Conecte o controle no aparelho e aperte qualquer botão dele.'
      : '';
}
function renderModes() {
  const box = $('modes');
  box.textContent = '';
  for (const [id, title, text] of MODES) {
    const b = document.createElement('button'),
      name = document.createElement('b'),
      info = document.createElement('span');
    b.className = 'mode';
    b.setAttribute('role', 'radio');
    b.setAttribute('aria-checked', id === mode);
    name.textContent = title;
    info.textContent = text;
    b.append(name, info);
    b.onclick = () => {
      mode = id;
      try {
        localStorage.setItem('fuga-controle', id);
      } catch (e) {}
      release();
      arrows(0, 0);
      renderModes();
      applyMode();
    };
    box.append(b);
  }
}
for (const b of document.querySelectorAll('.openOptions'))
  b.onclick = () => {
    renderModes();
    applyMode();
    $('options').hidden = false;
  };
$('closeOptions').onclick = () => ($('options').hidden = true);

/* setas na tela: o ângulo do dedo escolhe uma de oito direções */
let arrowPointer = null;
function arrows(x, y) {
  const n = Math.hypot(x, y) || 1;
  input.x = x / n;
  input.y = y / n;
  for (const i of $('pad').children)
    i.classList.toggle(
      'on',
      { left: x < 0, right: x > 0, up: y < 0, down: y > 0 }[i.dataset.dir],
    );
}
function pointArrows(e) {
  const r = $('pad').getBoundingClientRect(),
    dx = e.clientX - r.left - r.width / 2,
    dy = e.clientY - r.top - r.height / 2;
  if (Math.hypot(dx, dy) < 14) return arrows(0, 0);
  const a = (Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) * Math.PI) / 4;
  arrows(Math.round(Math.cos(a)), Math.round(Math.sin(a)));
}
$('pad').addEventListener('pointerdown', (e) => {
  if (arrowPointer !== null) return;
  e.preventDefault();
  arrowPointer = e.pointerId;
  $('pad').setPointerCapture(e.pointerId);
  pointArrows(e);
});
$('pad').addEventListener('pointermove', (e) => {
  if (e.pointerId === arrowPointer) pointArrows(e);
});
for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture'])
  $('pad').addEventListener(ev, (e) => {
    if (e.pointerId !== arrowPointer) return;
    arrowPointer = null;
    arrows(0, 0);
  });

/* controle de console: lido a cada quadro, funciona em qualquer modo */
const pad = { steering: false, drift: false, ok: false, back: false, rumbleAt: 0 };
function readPad(now) {
  const p = navigator.getGamepads && [...navigator.getGamepads()].find((q) => q && q.connected),
    name = p ? p.id.replace(/\(.*/, '').trim().slice(0, 40) || 'controle' : '';
  if (name !== padName) {
    padName = name;
    applyMode();
  }
  const down = (...list) => Boolean(p) && list.some((i) => p.buttons[i] && (p.buttons[i].pressed || p.buttons[i].value > 0.4));
  let x = p ? p.axes[0] || 0 : 0,
    y = p ? p.axes[1] || 0 : 0;
  if (Math.hypot(x, y) < 0.25) {
    x = down(15) - down(14);
    y = down(13) - down(12);
  }
  /* só mexe na direção quando está em uso, para não atrapalhar toque e teclado */
  const steering = Boolean(x || y);
  if (steering || pad.steering) {
    input.x = x;
    input.y = y;
  }
  pad.steering = steering;
  const drift = state === 'play' && down(0, 2, 5, 7);
  if (drift !== pad.drift) setD((pad.drift = drift));

  /* menus: A/X ou Start joga, B/círculo volta */
  const ok = down(0, 9),
    back = down(1),
    overlay = ['options', 'rank', 'shop'].find((id) => !$(id).hidden);
  if (ok && !pad.ok && !overlay && (state === 'menu' || !$('end').hidden)) start();
  if (back && !pad.back && overlay) $({ options: 'closeOptions', rank: 'closeRank', shop: 'closeShop' }[overlay]).click();
  pad.ok = ok;
  pad.back = back;
  if (p && state === 'play' && shake > 4 && now > pad.rumbleAt && p.vibrationActuator && p.vibrationActuator.playEffect) {
    pad.rumbleAt = now + 220;
    const force = clamp(shake / 14, 0.2, 1);
    p.vibrationActuator
      .playEffect('dual-rumble', { duration: 180, strongMagnitude: force, weakMagnitude: force * 0.6 })
      .catch(() => {});
  }
  requestAnimationFrame(readPad);
}
applyMode();
requestAnimationFrame(readPad);
