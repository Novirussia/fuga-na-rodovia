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
  saiu: ['Ele saiu da rodovia e está seguindo por fora!', 'Suspeito fora da pista! Vão pelo mato atrás dele.', 'Ele cortou por fora da rodovia. Não percam de vista.'],
  naPista: ['Ele voltou para a rodovia.', 'Suspeito de volta na pista, sentido {dir}.'],
  passou: ['Ele furou o bloqueio! Repito, ele furou o bloqueio!', 'O bloqueio não segurou. Ele passou por cima dos spikes!', 'Bloqueio rompido! Continuem a perseguição.'],
  desviou: ['Ele contornou o bloqueio pelo acostamento!', 'Passou por fora do bloqueio! Quem deixou aquele lado aberto?'],
  cercado: ['Ele está cercado! Não deixem ele sair!', 'Fecharam ele! Segurem firme!'],
  escapuliu: ['Ele escapou do cerco! Vai, vai, vai!', 'Não acredito, ele saiu do meio de todo mundo.'],
  sumiu: ['Perdemos contato visual. Alguém está vendo o suspeito?', 'Ele abriu vantagem. Acelerem!'],
  achado: ['Achei ele! Retomando a perseguição.', 'Suspeito localizado de novo, sentido {dir}.'],
  avariado: ['O carro dele está soltando fumaça. Falta pouco!', 'Ele está quase parando. Mais uma batida!'],
  dez: ['Já perdemos dez viaturas! Quem é esse motorista?'],
  minutos: ['Já faz {name} que ele está fugindo. Isso tem que acabar.'],
  armado: ['Cuidado! Tem um atirador no veículo!', 'Estamos sendo alvejados! Mantenham distância!'],
  bateria: ['O suspeito está ficando sem bateria. Mantenham a pressão.'],
  raio: ['Ele pegou uma bateria! Não deixem ele voltar para o carro!'],
  chuva: ['Chuva forte na rodovia. Atenção, unidades, a pista está lisa.', 'Está chovendo muito. Segurem a distância na curva.'],
  neblina: ['Neblina fechada na rodovia. Aproximem as viaturas, não estamos vendo nada.', 'Visibilidade quase zero. Procurem pelo farol dele.'],
  nevasca: ['Nevasca na região! Reduzam e não percam o suspeito de vista.'],
  calor: ['Que calor é esse? A neve está derretendo na pista!', 'Com esse sol não vai sobrar um boneco de neve. Cuidado com as poças.'],
  noite: ['Anoiteceu. Liguem os faróis e mantenham contato visual.', 'Ele vai tentar sumir no escuro. Luz alta, todas as unidades.'],
  galao: ['Ele pegou um galão! Não deixem ele voltar para o carro!'],
  vila: ['Suspeito entrando em um vilarejo. Cuidado com os moradores!', 'Ele se escondeu em um vilarejo. Cerquem as saídas.'],
  fantasma: ['Cadê ele? Ele sumiu na nossa frente!', 'Perdemos o suspeito! Procurem por toda a área.'],
  furia: ['Ele ficou maluco! Saiam da frente!'],
  apagao: ['Central, as viaturas apagaram! Todas elas!'],
  batedor: ['Esse gosta de bater. Mandem os blindados!'],
  corredor: ['Esse aí só corre. Quero as viaturas mais rápidas!'],
  tatica: ['A gente já conhece esse motorista. Usem a mesma tática da última vez!'],
  vigia: ['Ele sempre vai atrás de {name}. Fiquem de olho!'],
  trapaca: [
    'Atenção, unidades: o trapaceiro voltou. Podem rir à vontade.',
    'Central, é ele mesmo. O campeão de mentirinha.',
    'Olha lá, precisou de trapaça e ainda dirige assim.',
    'Reduzam a velocidade, pessoal. Ele se perde sozinho.',
    'Alguém avisa que o recorde dele não vale nada?',
    'Preparem a pipoca. O espertinho está na pista de novo.',
    'Suspeito em um carro rosa, muito fácil de achar.',
    'Ele hackeou o jogo, mas esqueceu de hackear a habilidade.',
    'Unidades, não riam no rádio. Eu disse, não riam!',
    'Minha avó dirige melhor. E ela não trapaceia.',
    'Troféu de participação a caminho, sentido {dir}.',
    'Senhor, o circo ligou. Querem o palhaço de volta.',
  ],
  esquerda: ['Ele sempre foge pela esquerda. Fechem ali!', 'Conheço esse motorista: ele vai desviar para a esquerda.'],
  direita: ['Ele sempre foge pela direita. Fechem ali!', 'Conheço esse motorista: ele vai desviar para a direita.'],
  meio: ['Ele não sai do meio da pista. Spikes no centro!'],
  acostamento: ['Bloqueio montado, e desta vez com viatura no acostamento. Ele sempre foge por ali!'],
  caatinga: ['Caatinga na escuta. Entrou no nosso território, daqui não sai.', 'Fecha as saídas! A Caatinga assume a ocorrência.'],
  sniper: ['Atirador no telhado, alvo na mira.', 'Sniper em posição. Aguardando o tiro limpo.'],
  stalkers: ['Night Stalkers no ar. Cinco aeronaves, assumindo o alvo.', 'Os Night Stalkers chegaram. Abram espaço no céu!'],
  retirada: ['Todas as viaturas, recuem! Os Night Stalkers assumem daqui.'],
  retomada: ['Os Night Stalkers deixaram a área. Viaturas, retomem a perseguição!'],
  neutralizado: ['Veículo neutralizado. Equipe em solo, desçam pelas cordas!'],
  inteligencia: ['A inteligência já sabe como ele dirige. Todas as unidades, usem as posições novas.'],
  fab: ['Força Aérea acionada. Caças Gripen a caminho. Viaturas, saiam de baixo!'],
  tucano: ['Super Tucanos em apoio, iniciando a passagem.'],
  astros: ['Bateria Astros em posição. Mísseis teleguiados, fogo!'],
  abatido: ['Alvo abatido. Encerrem a operação.'],
  tempo: ['O tempo está acabando, viatura. Rápido!'],
  escapou: ['Perdemos o fugitivo. Volte para a base.'],
};
/* o que é mais urgente passa na frente do intervalo entre as falas */
const URGENT = new Set(['caatinga', 'sniper', 'stalkers', 'retirada', 'retomada', 'neutralizado', 'inteligencia', 'fab', 'tucano', 'astros', 'abatido', 'trapaca', 'saiu', 'passou', 'desviou', 'vila', 'fantasma', 'furia', 'apagao', 'achado', 'ape', 'atirar', 'voltou', 'rendeu', 'preso', 'bloqueio', 'acostamento', 'heli', 'voo', 'captura', 'fim', 'escapou', 'inicio', 'patrulha', 'tempo', 'liberado', 'chamou', 'spikes', 'cerco']);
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
