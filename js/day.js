/* ---------- desafio do dia ----------
   O servidor escolhe, mede e paga. Aqui só se mostra a resposta: nada de progresso, meta ou prêmio sai do aparelho */
const DAY_KEY = 'fuga-dia';
let dayInfo = null; // última resposta: { d, end }, com o fim do dia no relógio do aparelho
let dayHidden = false; // o servidor não tem o desafio ou recusou
let dayOff = false; // sem internet
let daySent = 0; // número de cada pedido, para uma resposta velha não passar por cima de uma nova
let daySeen = 0;
let dayOpening = false;
let dayClaiming = null; // só um pagamento de cada vez
let dayAgain = false;
let dayWant = false; // a partida que acabou de terminar espera a linha na tela de fim
let dayGot = 0;

const dayCard = node('button', '');
dayCard.id = 'dayCard';
dayCard.type = 'button';
dayCard.hidden = true;
$('plates').before(dayCard);
const dayLine = node('p', '');
dayLine.id = 'dayLine';
dayLine.setAttribute('role', 'status');
dayLine.hidden = true;
$('saveMsg').after(dayLine);

const dayValid = (d) => Boolean(d && typeof d.text === 'string' && d.goal > 0 && (d.mode === 'fuga' || d.mode === 'policia'));
function dayToday() {
  try {
    return new Date().toLocaleDateString('sv-SE', { timeZone: 'America/Sao_Paulo' });
  } catch (e) {
    return '';
  }
}
/* meta de tempo vem em segundos e aparece como minutos:segundos */
function dayCount(d, v) {
  return (d.metric ? d.metric === 'time' : /minuto/i.test(d.text)) ? Math.floor(v / 60) + ':' + String(Math.floor(v % 60)).padStart(2, '0') : v.toLocaleString('pt-BR');
}
const dayNow = (d) => Math.max(0, Math.min(d.goal, Number(d.now) || 0));
const dayProgress = (d) => dayCount(d, dayNow(d)) + ' de ' + dayCount(d, d.goal);
const dayPrize = (v) => '+ ' + cashFmt(Number(v) || 0);
function dayLeft(end) {
  const s = Math.max(0, (end - Date.now()) / 1000);
  return 'Acaba em ' + (s >= 3600 ? Math.floor(s / 3600) + ' h' : Math.max(1, Math.ceil(s / 60)) + ' min');
}

function dayDraw() {
  /* sem internet, só vale o que foi guardado no mesmo dia */
  const known = dayInfo && (!dayOff || dayInfo.d.day === dayToday()) ? dayInfo : null;
  dayCard.hidden = dayHidden || (!known && !dayOff);
  $('card').classList.toggle('day-on', !dayCard.hidden);
  dayCard.textContent = '';
  if (dayCard.hidden) return;
  const head = node('span', 'day-head', null, dayCard);
  node('b', '', 'DESAFIO DO DIA', head);
  if (!known) return void node('span', 'day-note', 'O desafio do dia aparece quando a internet voltar.', dayCard);
  const d = known.d;
  if (d.paid && !save.troll) return void node('span', 'day-done', 'Feito! ' + dayPrize(d.prize) + '. Amanhã tem outro.', dayCard);
  if (!dayOff) node('small', '', dayLeft(known.end), head);
  node('span', 'day-task', d.text, dayCard);
  if (dayOff) return void node('span', 'day-note', 'Sem internet, as partidas não contam para o desafio.', dayCard);
  const row = node('span', 'day-row', null, dayCard);
  const bar = node('i', 'day-bar', null, row);
  node('u', '', null, bar).style.width = (100 * dayNow(d)) / d.goal + '%';
  node('span', '', dayProgress(d), row);
  if (!save.troll) node('em', '', dayPrize(d.prize), row);
}

function dayStore() {
  try {
    if (dayInfo) localStorage.setItem(DAY_KEY, JSON.stringify(dayInfo));
    else localStorage.removeItem(DAY_KEY);
  } catch (e) {}
}
function dayTake(d, seq) {
  if (seq < daySeen || !dayValid(d)) return;
  daySeen = seq;
  dayHidden = dayOff = false;
  dayInfo = { d, end: Date.now() + (Math.max(0, Number(d.left) || 0) + 2) * 1000 };
  dayStore();
  dayDraw();
}
function dayFail(e, seq) {
  if (seq < daySeen) return;
  if (/^HTTP/.test(e && e.message)) {
    dayHidden = true;
    dayInfo = null;
    dayStore();
  } else dayOff = true;
  dayDraw();
}

async function dayLoad() {
  if (dayOpening) return;
  dayOpening = true;
  const seq = ++daySent;
  try {
    const d = await call('day_open', { p_device: deviceId() });
    dayTake(d, seq);
    if (d && d.ready) dayClaim(); // pagamento que ficou pelo caminho
  } catch (e) {
    dayFail(e, seq);
  }
  dayOpening = false;
}
/* pedido feito enquanto outro está no ar: repete uma vez no fim, para contar a partida mais nova */
function dayClaim() {
  if (dayClaiming) {
    dayAgain = true;
    return dayClaiming;
  }
  dayClaiming = (async () => {
    let fresh = false;
    do {
      dayAgain = false;
      fresh = false;
      const seq = ++daySent;
      try {
        const r = await call('day_claim', { p_device: deviceId() });
        if (!r) continue;
        if (r.money != null) useWallet(r);
        if (dayWant) dayGot += Number(r.got) || 0;
        dayTake(r.dia, seq);
        fresh = dayValid(r.dia);
        dayDraw();
        if (state === 'menu') renderHome();
      } catch (e) {
        dayFail(e, seq);
      }
    } while (dayAgain);
    dayClaiming = null;
    if (fresh) dayEndLine();
  })();
  return dayClaiming;
}
function dayEndLine() {
  if (!dayWant || !dayInfo) return;
  const d = dayInfo.d;
  if (dayGot > 0) dayLine.textContent = 'Desafio do dia feito! ' + dayPrize(dayGot);
  else if (d.paid && !save.troll) dayLine.textContent = 'Desafio do dia feito! Amanhã tem outro.';
  else dayLine.textContent = 'Desafio do dia: ' + dayProgress(d);
  dayLine.hidden = false;
}
/* partida aceita pelo servidor. Se outra já começou, só atualiza em silêncio */
function dayAfterRun() {
  dayWant = state !== 'play';
  return dayClaim();
}

dayCard.onclick = () => {
  if (dayInfo && (!dayOff || dayInfo.d.day === dayToday())) setMode(dayInfo.d.mode);
};
/* a linha é da partida que acabou: some quando a tela de fim fecha ou outra fuga começa */
new MutationObserver(() => {
  if (!$('end').hidden) return;
  dayWant = false;
  dayGot = 0;
  dayLine.hidden = true;
}).observe($('end'), { attributeFilter: ['hidden'] });
/* o aviso de conexão muda quando a internet cai ou volta */
new MutationObserver(() => {
  dayOff = !connected;
  dayDraw();
}).observe($('netStatus'), { childList: true });
/* virou o dia: busca o desafio novo quando a página estiver à vista */
function dayTick() {
  if (document.hidden || state === 'play') return;
  if (dayInfo && Date.now() >= dayInfo.end) dayLoad();
  dayDraw();
}
setInterval(dayTick, 30000);
document.addEventListener('visibilitychange', dayTick);

try {
  const kept = JSON.parse(localStorage.getItem(DAY_KEY));
  if (kept && dayValid(kept.d) && kept.d.day === dayToday()) dayInfo = kept;
} catch (e) {}
dayDraw();
