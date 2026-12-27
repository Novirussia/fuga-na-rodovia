/* ---------- opções de controle: joystick na tela, setas na tela ou controle de console ---------- */
const MODES = [
  ['joystick', 'Joystick', 'Arraste o polegar no lado esquerdo da tela.'],
  ['setas', 'Setas', 'Esquerda e direita, como um volante. Toque de leve para corrigir e segure para fechar a curva.'],
  ['console', 'Controle de console', 'Xbox, PlayStation e outros, por Bluetooth ou cabo. Analógico ou direcional dirige; A/X, R1 ou R2 faz drift. No modo polícia: L2 freia, L1 chama reforço, X/quadrado joga spikes e Y/triângulo monta o bloqueio.'],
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
  $('game').classList.toggle('arrows', mode === 'setas');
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
      fingers.clear();
      arrows();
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
    renderGhostSwitch();
    $('options').hidden = false;
  };
function renderVoice() {
  $('voice').setAttribute('aria-checked', String(voiceOn));
  $('voice').querySelector('span').textContent = voiceOn ? 'Ligada. As falas também aparecem escritas.' : 'Desligada. As falas aparecem só escritas.';
}
$('voice').onclick = () => {
  voiceOn = !voiceOn;
  try {
    localStorage.setItem('fuga-voz', voiceOn ? 'sim' : 'nao');
  } catch (e) {}
  if (!voiceOn) hush();
  renderVoice();
};
renderVoice();
const GFX = {
  auto: 'Automático. Usa todos os efeitos e alivia sozinho se o jogo ficar lento.',
  alto: 'Alto. Todos os efeitos e imagem mais nítida. Gasta mais bateria.',
  leve: 'Leve. Sem efeitos, para celular mais simples ou que esquenta.',
};
const renderGfx = () => ($('gfxPick').querySelector('span').textContent = GFX[gfx.pick] + ' Toque para mudar.');
$('gfxPick').onclick = () => {
  const list = Object.keys(GFX);
  setGfx(list[(list.indexOf(gfx.pick) + 1) % list.length]);
  try {
    localStorage.setItem('fuga-graficos', gfx.pick);
  } catch (e) {}
  shadowSize(gfx.pick === 'alto' ? 2048 : gfx.pick === 'leve' ? 1024 : 1536);
  resize();
  renderGfx();
};
renderGfx();
$('closeOptions').onclick = () => ($('options').hidden = true);

/* setas na tela: vale o dedo que tocou por último, e dá para deslizar de uma para a outra */
const fingers = new Map();
function arrows() {
  const now = [...fingers.values()];
  input.side = (now.filter((q) => q.side).pop() || { side: 0 }).side;
  input.up = now.some((q) => q.up);
  for (const i of $('pad').children) i.classList.toggle('on', i.id ? input.up : Number(i.dataset.side) === input.side);
}
function pointArrow(e) {
  const r = $('pad').getBoundingClientRect();
  const x = (e.clientX - r.left) / r.width,
    up = !$('padUp').hidden && e.clientY < $('padUp').getBoundingClientRect().bottom + 5;
  /* nos cantos de cima o mesmo dedo acelera e vira */
  fingers.set(e.pointerId, { up, side: up && x > 0.3 && x < 0.7 ? 0 : x < 0.5 ? -1 : 1 });
  arrows();
}
$('pad').addEventListener('pointerdown', (e) => {
  e.preventDefault();
  $('pad').setPointerCapture(e.pointerId);
  pointArrow(e);
});
$('pad').addEventListener('pointermove', (e) => {
  if (fingers.has(e.pointerId)) pointArrow(e);
});
for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture'])
  $('pad').addEventListener(ev, (e) => {
    if (fingers.delete(e.pointerId)) arrows();
  });

/* controle de console: lido a cada quadro, funciona em qualquer modo */
const pad = { steering: false, drift: false, brake: false, ok: false, back: false, rumbleAt: 0 };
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
  const cop = policeMode(),
    drift = state === 'play' && (cop ? down(0, 5, 7) : down(0, 2, 5, 7)),
    brake = state === 'play' && cop && down(6);
  if (drift !== pad.drift) setD((pad.drift = drift));
  if (brake !== pad.brake) setBrake((pad.brake = brake));
  /* X spikes, Y bloqueio, L1 reforço */
  for (const [i, fn] of [
    [2, dropSpikes],
    [3, setBlock],
    [4, callBackup],
  ]) {
    const on = down(i);
    if (on && !pad[i] && cop) fn();
    pad[i] = on;
  }

  /* menus: A/X ou Start joga, B/círculo volta */
  if (down(3) && !pad.hop && !cop) hop();
  if (down(4) && !pad.auto && !cop) pilot();
  pad.hop = down(3);
  pad.auto = down(4);
  if (foot) input.fire = down(2) || (input.fire && !pad.fire);
  pad.fire = down(2);
  if (down(1) && !pad.back && state === 'play') surrender();
  const menuKey = down(9);
  if (menuKey && !pad.menu && state === 'play') {
    setPause(!paused);
    pad.ok = true;
  }
  pad.menu = menuKey;
  const ok = down(0, 9),
    back = down(1),
    overlay = ['share', 'badges', 'options', 'rank', 'shop'].find((id) => !$(id).hidden);
  if (ok && !pad.ok && !overlay && (state === 'menu' || !$('end').hidden)) start();
  if (back && !pad.back && overlay) $({ share: 'closeShare', badges: 'closeBadges', options: 'closeOptions', rank: 'closeRank', shop: 'closeShop' }[overlay]).click();
  pad.ok = ok;
  pad.back = back;
  if (p && state === 'play' && shake > 4 && now > pad.rumbleAt && p.vibrationActuator && p.vibrationActuator.playEffect) {
    pad.rumbleAt = now + 220;
    const force = clamp(shake / 14, 0.2, 1);
    p.vibrationActuator
      .playEffect('dual-rumble', { duration: 180, strongMagnitude: force, weakMagnitude: force * 0.6 })
      .catch(() => {});
  }
  if (p) requestAnimationFrame(readPad);
  else setTimeout(readPad, 700, performance.now());
}
applyMode();
requestAnimationFrame(readPad);
