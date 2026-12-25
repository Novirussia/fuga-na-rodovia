/* ---------- rádio da polícia ----------
   Legenda na tela, chiado e a fala gravada, em voz/. O nome do arquivo sai do próprio texto:
   mudou a frase, precisa gravar de novo (sem o arquivo, fica só a legenda) */
const LINES = {
  inicio: ['Todas as unidades, suspeito em fuga pela rodovia, sentido {dir}.', 'Central para viaturas: veículo {car} não parou. Iniciem perseguição.'],
  bloqueio: ['Bloqueio montado adiante. Fechem as duas pistas!', 'Unidades em posição. Ele não passa por aqui.'],
  heli: ['Águia no ar. Estou vendo o suspeito.', 'Apoio aéreo a caminho, mantenham contato visual.'],
  reforco: ['Enviando reforço: {name} na área.', '{name} entrando na perseguição.'],
  baixa: ['Perdemos uma viatura! Repito, viatura fora de combate.', 'Ele derrubou mais um dos nossos! Preciso de apoio!', 'Viatura destruída. Cuidado, ele é perigoso.'],
  voo: ['Ele voou por cima do bloqueio! Vocês viram isso?', 'Central, o suspeito pulou a barreira. Não acredito.'],
  furou: ['Pneu furado! Ele está perdendo velocidade.', 'Os spikes funcionaram. Cerquem ele!'],
  gasolina: ['O suspeito está ficando sem gasolina. Mantenham a pressão.'],
  regiao: ['Suspeito entrando em {name}, sentido {dir}.', 'Atenção, unidades: ele chegou em {name}.'],
  fim: ['Perseguição encerrada. Bom trabalho, pessoal.', 'Suspeito parado. Câmbio e desligo.'],
  patrulha: ['Viatura, fugitivos na rodovia. Capture todos que puder.', 'Central para viatura: a rodovia é sua. Boa caçada.'],
  alvo: ['Fugitivo adiante, em um {car}. Pode interceptar.', 'Novo alvo: {car}, em alta velocidade.', 'Procurado visto em um {car}. Vá atrás dele.'],
  captura: ['Fugitivo detido. Excelente trabalho!', 'Boa captura! Já tem outro na pista.', 'Positivo, {car} apreendido.'],
  liberado: ['Reforço liberado: {name}.', 'Boa captura! Agora você pode chamar {name}.'],
  chamou: ['{name} a caminho.', 'Positivo, enviando {name}. Aguente firme!'],
  spikes: ['Spikes na pista, bem na frente dele.', 'Faixa de spikes lançada.'],
  cerco: ['Bloqueio montado. Ele não tem saída!', 'Rodovia fechada adiante. Empurre ele para cá.'],
  ape: ['Ele abandonou o veículo! Suspeito a pé!', 'Suspeito correndo a pé. Desçam das viaturas!'],
  atirar: ['Suspeito não obedece. Autorizado a disparar.', 'Parado, polícia! Pare ou vamos atirar!'],
  voltou: ['Ele voltou para o carro! Retomem a perseguição!'],
  rendeu: ['O suspeito se rendeu. Podem algemar.', 'Ele está de joelhos. Aproximem com cuidado.'],
  preso: ['Suspeito no chão! Algemem ele.', 'Pegamos ele! Suspeito detido.'],
  esquerda: ['Ele sempre foge pela esquerda. Fechem ali!', 'Conheço esse motorista: ele vai desviar para a esquerda.'],
  direita: ['Ele sempre foge pela direita. Fechem ali!', 'Conheço esse motorista: ele vai desviar para a direita.'],
  meio: ['Ele não sai do meio da pista. Spikes no centro!'],
  acostamento: ['Bloqueio montado, e desta vez com viatura no acostamento. Ele sempre foge por ali!'],
  tempo: ['O tempo está acabando, viatura. Rápido!'],
  escapou: ['Perdemos o fugitivo. Volte para a base.'],
};
/* o que é mais urgente passa na frente do intervalo entre as falas */
const URGENT = new Set(['ape', 'atirar', 'voltou', 'rendeu', 'preso', 'bloqueio', 'acostamento', 'heli', 'voo', 'captura', 'fim', 'escapou', 'inicio', 'patrulha', 'tempo', 'liberado', 'chamou', 'spikes', 'cerco']);
const radioState = { until: 0, hideAt: 0, last: '', turn: 0, talkUntil: 0 };
let voiceOn = true;
try {
  voiceOn = localStorage.getItem('fuga-voz') !== 'nao';
} catch (e) {}
let hiss;
function squelch(delay = 0, vol = 0.07) {
  if (!AC || muted) return;
  wake();
  hiss ||= recipe(0.26, (t, n, low) => (n - low * 2) * 0.5 * Math.min(1, t * 60) * (t > 0.2 ? 0.4 : 1) + (t < 0.05 ? Math.sin(TAU * 1450 * t) * 0.5 : 0));
  const src = AC.createBufferSource(),
    band = AC.createBiquadFilter(),
    gain = AC.createGain();
  src.buffer = hiss;
  band.type = 'bandpass';
  band.frequency.value = 1700;
  band.Q.value = 0.8;
  gain.gain.value = vol;
  src.connect(band).connect(gain).connect(AC.destination);
  src.start(AC.currentTime + delay);
}
function voiceFile(text) {
  let h = 5381;
  for (const ch of text) h = ((h * 33) ^ ch.codePointAt(0)) >>> 0;
  return 'voz/' + h.toString(36) + '.mp3';
}
const clips = new Map();
let speaking = null;
async function talk(text) {
  if (!voiceOn || muted || !AC) return;
  const file = voiceFile(text),
    turn = (radioState.turn = (radioState.turn || 0) + 1);
  try {
    if (!clips.has(file))
      clips.set(
        file,
        fetch(file).then(async (r) => {
          if (!r.ok) throw new Error('HTTP ' + r.status);
          return AC.decodeAudioData(await r.arrayBuffer());
        }),
      );
    const buffer = await clips.get(file);
    if (turn !== radioState.turn || muted || !voiceOn) return; // já veio outra fala
    if (speaking) speaking.stop();
    const src = AC.createBufferSource(),
      vol = AC.createGain();
    src.buffer = buffer;
    vol.gain.value = 0.55;
    src.connect(vol).connect(AC.destination);
    src.start(AC.currentTime + 0.14);
    speaking = src;
    radioState.talkUntil = AC.currentTime + 0.14 + buffer.duration;
    radioState.hideAt = Math.max(radioState.hideAt, performance.now() + buffer.duration * 1000 + 700);
    squelch(0.16 + buffer.duration, 0.05);
  } catch (e) {
    clips.delete(file);
  }
}
function hush() {
  radioState.turn = (radioState.turn || 0) + 1;
  radioState.talkUntil = 0;
  if (speaking) speaking.stop();
  speaking = null;
}
function radio(kind, data = {}) {
  const now = performance.now();
  if (now < radioState.until && !URGENT.has(kind)) return;
  const pool = LINES[kind].filter((t) => t !== radioState.last),
    line = (pool.length ? pool : LINES[kind])[(Math.random() * (pool.length || 1)) | 0],
    all = { dir: P.vy > 0 ? 'sul' : 'norte', car: CARS.find((c) => c.id === save.car).name, ...data },
    text = line.replace(/\{(\w+)\}/g, (_, k) => all[k]);
  radioState.last = line;
  radioState.until = now + 7000;
  radioState.hideAt = now + 1800 + text.length * 55;
  $('radioText').textContent = text;
  $('radio').hidden = false;
  squelch();
  talk(text);
}
function updateRadio() {
  if (!$('radio').hidden && performance.now() > radioState.hideAt) $('radio').hidden = true;
}
