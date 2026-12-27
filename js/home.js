/* ---------- tela inicial e troca de modo ---------- */
const MODE_INFO = {
  fuga: { go: 'Fugir', again: 'Fugir de novo', tag: 'Destrua viaturas, pegue os presentes e não seja preso.', kills: 'Viaturas destruídas' },
  policia: { go: 'Perseguir', again: 'Nova patrulha', tag: 'Você é a polícia. Bata nos fugitivos antes que o tempo acabe.', kills: 'Fugitivos capturados' },
};
const bestOf = (m) => {
  try {
    return +localStorage.getItem(bestKey(m)) || 0;
  } catch (e) {
    return 0;
  }
};
function renderHome() {
  const info = MODE_INFO[gameMode];
  $('go').textContent = info.go;
  $('again').textContent = info.again;
  $('heroStats').textContent = info.tag;
  $('homeCash').textContent = cashFmt(save.money);
  $('killsLabel').textContent = info.kills;
  document.body.classList.toggle('cop', policeMode());
  for (const b of $('plates').children) {
    const m = b.dataset.mode,
      on = m === gameMode,
      pic = b.querySelector('canvas').getContext('2d');
    b.setAttribute('aria-checked', String(on));
    b.querySelector('span').textContent = 'Recorde ' + bestOf(m).toLocaleString('pt-BR');
    if (!glReady()) continue;
    pic.clearRect(0, 0, 288, 156);
    pic.drawImage(m === 'policia' ? photo(POLICE.car, 288, 156, { siren: true, now: 0 }) : carPhoto(CARS.find((c) => c.id === save.car)), 0, 0);
  }
}
/* giroflex varre a tela e, no meio, o carro da cena troca */
let swapping = false;
function setMode(m) {
  if (m === gameMode || swapping) return;
  const swap = () => {
    gameMode = m;
    best = bestOf(m);
    try {
      localStorage.setItem('fuga-modo', m);
    } catch (e) {}
    reset();
    renderHome();
  };
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return swap();
  swapping = true;
  const wipe = $('wipe');
  wipe.className = m === 'policia' ? 'run' : 'run back';
  setTimeout(swap, 330);
  setTimeout(() => {
    wipe.className = '';
    swapping = false;
  }, 760);
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)();
    AC.resume();
    squelch(0, 0.05);
    if (m === 'policia') {
      beep(720, 0.16, 0.05, 0.03, 'triangle');
      beep(1080, 0.2, 0.2, 0.03, 'triangle');
    } else beep(150, 0.35, 0.08, 0.05, 'sawtooth');
  } catch (e) {}
}
for (const b of $('plates').children) b.onclick = () => setMode(b.dataset.mode);
$('plates').addEventListener('keydown', (e) => {
  if (/^Arrow(Left|Right)$/.test(e.key)) {
    const next = e.key === 'ArrowRight' ? 'policia' : 'fuga';
    setMode(next);
    $('plates').querySelector(`[data-mode=${next}]`).focus();
  }
});
/* deslizar a tela também troca */
let swipe = null;
$('heroCar').addEventListener('pointerdown', (e) => (swipe = e.clientX));
addEventListener('pointerup', (e) => {
  if (swipe !== null && state === 'menu' && Math.abs(e.clientX - swipe) > 50) setMode(e.clientX < swipe ? 'policia' : 'fuga');
  swipe = null;
});
try {
  if (localStorage.getItem('fuga-modo') === 'policia') gameMode = 'policia';
} catch (e) {}
best = bestOf(gameMode);
/* no navegador do Android, um toque já baixa o aplicativo; dentro dele o botão não aparece */
$('getApp').hidden = !/Android/i.test(navigator.userAgent) || Boolean(window.FugaApp);
$('getApp').addEventListener('click', () => {
  $('getApp').textContent = 'Baixando… Abra o arquivo no final';
  setTimeout(() => ($('getApp').textContent = 'Baixar o app'), 12000);
});
