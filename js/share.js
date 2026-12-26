/* ---------- cartão para compartilhar ---------- */
const GAME_URL = 'https://novirussia.github.io/fuga-na-rodovia/',
  APK_URL = 'https://github.com/Novirussia/fuga-na-rodovia/releases/latest';
/* código QR do APK_URL, uma linha por número hexadecimal */
const QR = '1fc55f27f 1054b4841 174173f5d 175de945d 174857a5d 105b65841 1fd55557f e33f00 1f7a3e0aa 10a59f247 164f843a 1691a1cd4 54d684b8 f1813a63 4f2d5f2 1daa77be4 17660a4b2 1985d7e4b ff4f0cca 50d92d84 156949712 10a80fa4b 1073315ea 152245efc 1af23a5f1 15d6b1d 1fdcf1b5a 104db0f1e 175d681f3 1758172b3 175b34e0c 105a43cec 1fde3a74a'.split(' ');
let lastRun = null;
function drawCard(cv2, run) {
  const w = (cv2.width = 1080),
    h = (cv2.height = 1350),
    x = cv2.getContext('2d'),
    cop = run.mode === 'policia',
    main = cop ? '#4fb4ff' : '#ffb224',
    display = 'Impact,"Arial Black",sans-serif',
    write = (text, px, py, size, col, align = 'left', max) => {
      x.font = size + 'px ' + display;
      x.fillStyle = col;
      x.textAlign = align;
      x.fillText(text, px, py, max);
    };
  const sky = x.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, cop ? '#0a1c4a' : '#3a0f1c');
  sky.addColorStop(0.55, '#141a2a');
  sky.addColorStop(1, '#0c0f17');
  x.fillStyle = sky;
  x.fillRect(0, 0, w, h);
  /* feixes do giroflex */
  for (const [col, from, to] of [
    ['#ff2a1a', -0.95, -0.55],
    ['#2a62ff', 0.55, 0.95],
  ]) {
    const ray = x.createRadialGradient(540, 620, 0, 540, 620, 900);
    ray.addColorStop(0, col + '99');
    ray.addColorStop(1, col + '00');
    x.fillStyle = ray;
    x.beginPath();
    x.moveTo(540, 640);
    x.arc(540, 640, 1000, from - Math.PI / 2, to - Math.PI / 2);
    x.fill();
  }
  /* pista */
  const poly = (col, ...p) => {
    x.fillStyle = col;
    x.beginPath();
    p.forEach(([a, b]) => x.lineTo(a, b));
    x.fill();
  };
  poly('#30353f', [420, 470], [660, 470], [1130, 960], [-50, 960]);
  for (let i = 0; i < 5; i++) {
    const t0 = (i / 5) ** 1.7,
      t1 = ((i + 0.5) / 5) ** 1.7,
      y0 = 470 + 490 * t0,
      y1 = 470 + 490 * t1;
    poly('#ffd23f', [540 - 3 - 9 * t0, y0], [540 + 3 + 9 * t0, y0], [540 + 3 + 9 * t1, y1], [540 - 3 - 9 * t1, y1]);
  }
  poly('#e8362b', [410, 470], [420, 470], [-50, 960], [-90, 960]);
  poly('#e8362b', [660, 470], [670, 470], [1170, 960], [1130, 960]);
  x.drawImage(photo(run.model, 900, 488, { siren: cop, now: 0, plate: cop ? null : plateMesh(savedName()) }), 90, 440);

  write('FUGA NA RODOVIA', 540, 118, 74, '#fff6e6', 'center');
  write(cop ? 'MODO POLÍCIA' : run.why.toUpperCase(), 540, 178, 36, main, 'center', 900);
  write(run.score.toLocaleString('pt-BR'), 540, 372, 190, main, 'center', 980);
  write(run.record ? 'NOVO RECORDE!' : 'PONTOS', 540, 430, 38, run.record ? '#43d17a' : '#fff6e6', 'center');
  /* números da partida */
  run.facts.forEach(([label, value], i) => {
    const px = 60 + i * 330;
    x.fillStyle = '#1c2230';
    x.beginPath();
    x.roundRect(px, 975, 300, 128, 16);
    x.fill();
    write(value, px + 150, 1040, 54, '#fff6e6', 'center', 270);
    write(label, px + 150, 1082, 25, '#aab4c8', 'center', 270);
  });
  /* rodapé com o QR */
  const n = QR.length,
    s = 5;
  x.fillStyle = '#fff';
  x.fillRect(60, 1132, n * s + 30, n * s + 30);
  x.fillStyle = '#10141d';
  QR.forEach((row, r) => {
    const bits = parseInt(row, 16) ? BigInt('0x' + row) : 0n;
    for (let c = 0; c < n; c++) if ((bits >> BigInt(n - 1 - c)) & 1n) x.fillRect(75 + c * s, 1147 + r * s, s, s);
  });
  write('Consegue fazer mais?', 290, 1190, 50, '#fff6e6', 'left', 740);
  write('Aponte a câmera para baixar no Android', 290, 1242, 32, main, 'left', 740);
  write(GAME_URL.replace('https://', '').replace(/\/$/, ''), 290, 1290, 32, '#aab4c8', 'left', 740);
}
const shareText = (run) =>
  (run.mode === 'policia'
    ? 'Capturei ' + run.kills + (run.kills === 1 ? ' fugitivo' : ' fugitivos') + ' e fiz '
    : 'Escapei da polícia por ' + run.time + ' e fiz ') +
  run.score.toLocaleString('pt-BR') +
  ' pontos no Fuga na rodovia! Consegue mais?\nBaixe para Android: ' +
  APK_URL +
  '\nJogue no navegador: ' +
  GAME_URL;
const toBlob = () => new Promise((ok) => $('cardImage').toBlob(ok, 'image/png'));
/* abre a tela de envio do aparelho com o cartão e o texto na legenda; falso se não der */
async function sendCard(text) {
  if (window.FugaApp && window.FugaApp.share) {
    window.FugaApp.share($('cardImage').toDataURL('image/png').split(',')[1], text);
    return true;
  }
  try {
    const file = new File([await toBlob()], 'fuga-na-rodovia.png', { type: 'image/png' });
    if (!navigator.canShare || !navigator.canShare({ files: [file] })) return false;
    await navigator.share({ files: [file], text });
    return true;
  } catch (e) {
    return e.name === 'AbortError'; // a pessoa desistiu de enviar
  }
}
async function copyText() {
  const box = $('shareText');
  try {
    await navigator.clipboard.writeText(box.value);
    $('shareMsg').textContent = 'Texto com os links copiado. Cole onde quiser.';
  } catch (e) {
    box.focus();
    box.select();
    $('shareMsg').textContent = 'Segure no texto para copiar.';
  }
}
async function saveCard() {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(await toBlob());
  a.download = 'fuga-na-rodovia.png';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
$('openShare').onclick = async () => {
  const text = shareText(lastRun);
  drawCard($('cardImage'), lastRun);
  if (await sendCard(text)) return;
  /* computador ou aplicativo antigo: mostra o cartão para salvar e copiar */
  const oldApp = /; wv\)/.test(navigator.userAgent);
  $('shareText').value = text;
  $('saveCard').hidden = oldApp;
  $('shareMsg').textContent = oldApp ? 'Para enviar o cartão direto daqui, atualize o aplicativo para a versão 1.1.' : '';
  $('share').hidden = false;
};
$('saveCard').onclick = saveCard;
$('copyCard').onclick = copyText;
$('closeShare').onclick = () => ($('share').hidden = true);
