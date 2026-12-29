/* ---------- servidor: carteira e partidas ----------
   O dinheiro e os carros valem o que está no servidor; aqui fica só uma cópia para jogar sem internet.
   Cada aparelho tem um número aleatório, sem nenhum dado da pessoa. */
const NONE = Promise.resolve(null);
let play = NONE, // código da partida atual
  playDone = NONE, // resposta do servidor sobre a última partida
  connected = false,
  walletReady = NONE;

async function call(name, body, options) {
  const res = await api('rpc/' + name, { method: 'POST', body: JSON.stringify(body), ...options }),
    text = await res.text();
  return text ? JSON.parse(text) : null;
}
function deviceId() {
  try {
    let id = localStorage.getItem('fuga-id');
    if (!id) localStorage.setItem('fuga-id', (id = crypto.randomUUID()));
    return id;
  } catch (e) {
    return null;
  }
}
function setConnected(on) {
  connected = on;
  $('netStatus').textContent = on ? (sentOffline ? (sentOffline > 1 ? sentOffline + ' partidas offline enviadas ao ranking.' : 'Partida offline enviada ao ranking.') : '') : 'Modo offline: sua pontuação entra no ranking quando a internet voltar.';
}
let ownerHere = false; // esta carteira é do dono do jogo
function useWallet(w) {
  if (!w || !w.owned) return;
  save.money = w.money;
  save.owned = { classico: {}, ...w.owned };
  save.items = w.items || save.items;
  save.badges = w.badges || save.badges;
  save.stats = w.stats || save.stats;
  save.body = w.body || save.body;
  if ('troll' in w) save.troll = Boolean(w.troll);
  if (w.cars) shopCars(w.cars);
  if (w.dev) {
    ownerHere = true;
    if (typeof devInvite === 'function') devInvite();
  }
  if (!save.owned[save.car] || !CARS.some((c) => c.id === save.car)) save.car = 'classico';
  persist();
  announce(w.news);
}
/* partidas feitas sem internet esperam aqui. O servidor confere cada uma e o tempo somado delas */
const QUEUE = 'fuga-pendentes';
function waiting() {
  try {
    const list = JSON.parse(localStorage.getItem(QUEUE));
    return Array.isArray(list) ? list : [];
  } catch (e) {
    return [];
  }
}
function setWaiting(list) {
  try {
    localStorage.setItem(QUEUE, JSON.stringify(list));
  } catch (e) {}
}
function keepRun({ result: r, mode: m, car }) {
  const run = { id: crypto.randomUUID(), mode: m, car, score: r.p_score, duration: r.p_duration, kills: r.p_kills, boxes: r.p_boxes, jumps: r.p_jumps, flights: r.p_flights, why: r.p_reason, log: r.p_log };
  /* cabem 30: se encher, sai a mais fraca */
  const list = [...waiting(), run];
  if (list.length > 30) list.splice(list.indexOf(list.reduce((a, b) => (b.score < a.score ? b : a))), 1);
  setWaiting(list);
  if (navigator.onLine) setTimeout(syncWallet, 5000); // a falha pode ter sido só um instante
}
let sentOffline = 0;
async function sendWaiting(starting = false) {
  const list = waiting();
  if (!list.length || !savedName() || (state === 'play' && !starting)) return;
  try {
    const r = await call('offline_sync', { p_device: deviceId(), p_runs: list, p_name: savedName() });
    sentOffline = r.troll ? 0 : r.good;
    save.troll = Boolean(r.troll);
  } catch (e) {
    /* apelido de outra pessoa: guarda as partidas até ele escolher um que seja dele */
    if (/apelido/.test(e.message)) return dropName();
    if (!/^HTTP 4/.test(e.message)) throw e;
  }
  const done = new Set(list.map((q) => q.id));
  setWaiting(waiting().filter((q) => !done.has(q.id)));
}
async function syncWallet() {
  try {
    await sendWaiting();
    useWallet(await call('wallet_open', { p_device: deviceId(), p_local: { money: save.money, owned: save.owned } }));
    dayLoad();
    setConnected(true);
  } catch (e) {
    setConnected(false);
  }
  if (state === 'menu') {
    reset();
    renderHome();
  }
}
/* o servidor confere o preço e o saldo; devolve se deu certo */
const purchase = (car, up = null) => spend('wallet_buy', { p_car: car, p_up: up });
const purchaseBody = (attr) => spend('body_buy', { p_attr: attr });
const purchaseItem = (item) => spend('style_buy', { p_item: item });
let receipt = 0; // número da última compra, dado pelo servidor
const receiptLine = () => (receipt ? ['Compra nº ' + receipt + ' confirmada pelo servidor.'] : []);
async function spend(name, what) {
  try {
    const w = await call(name, { p_device: deviceId(), ...what });
    useWallet(w);
    receipt = (w && w.receipt) || 0;
    setConnected(true);
    return true;
  } catch (e) {
    if (!/^HTTP/.test(e.message)) setConnected(false);
    return false;
  }
}

function startPlay() {
  playDone = NONE;
  nextBeat = 10;
  const car = save.car,
    began = performance.now();
  play = walletReady.then(() => sendWaiting(true)).then(() => call('log_play', { p_device: deviceId(), p_car: car, p_mode: gameMode, p_late: Math.round((performance.now() - began) / 1000) })).then(
    (id) => {
      setConnected(true);
      return id;
    },
    () => {
      setConnected(false);
      return null;
    },
  );
}
/* conta ao servidor como a partida está indo; sem isso o dinheiro grande espera conferência */
let nextBeat = 10;
function sendBeat() {
  if (T < nextBeat) return;
  nextBeat = T + 20;
  if (playId) call('play_beat', { p_id: playId, p_t: Math.floor(T), p_score: Math.floor(score), p_kills: kills, p_boxes: got, p_money: earned }).catch(() => {});
}
const runResult = (why) => ({
  p_score: Math.floor(score),
  p_duration: Math.floor(T),
  p_kills: kills,
  p_boxes: got,
  p_money: earned,
  p_reason: fair && fair.broken ? 'trapaça: ' + fair.why : why,
  p_jumps: jumps,
  p_flights: flights,
  p_log: handsLog(),
});
/* responde {ok, money}, {ok: false, blocked} ou {offline: true} */
function endPlay(why) {
  const result = runResult(why),
    kept = { offline: true, result, mode: gameMode, car: save.car },
    current = play;
  sentOffline = 0;
  play = NONE;
  playDone = current
    .then((id) => (id ? call('finish_run', { p_id: id, ...result }) : kept))
    .catch(() => {
      setConnected(false);
      return kept;
    });
  playDone.then((r) => {
    if (r && 'troll' in r) {
      save.troll = Boolean(r.troll);
      persist();
    }
    if (r && r.ok) useWallet(r);
    if (r && r.ok) dayAfterRun();
    if (r && r.offline) keepRun(r);
  });
  return playDone;
}
/* fechou o jogo no meio da fuga: entrega o que já ganhou */
let playId = null;
addEventListener('pagehide', () => {
  if (state !== 'play' || !playId) return;
  forfeit();
  call('finish_run', { p_id: playId, ...runResult('Fechou o jogo') }, { keepalive: true }).catch(() => {});
});
/* o navegador trouxe de volta uma página que já entregou a partida: começa do zero */
addEventListener('pageshow', (e) => e.persisted && location.reload());
addEventListener('online', syncWallet);
addEventListener('offline', () => setConnected(false));

/* o jogo abre da cópia guardada no aparelho, sem esperar a internet. Enquanto isso o sw.js confere o site,
   baixa a versão nova inteira e avisa: a troca acontece na tela inicial, nunca no meio da partida */
let newVersion = false;
const checkSite = () => navigator.serviceWorker.controller && navigator.serviceWorker.controller.postMessage('conferir');
function useNewVersion() {
  if (newVersion && state === 'menu' && !document.hidden && !covered() && !document.querySelector('#game.room')) location.reload();
}
if ('serviceWorker' in navigator && isSecureContext && location.protocol !== 'file:') {
  navigator.serviceWorker
    .register('sw.js')
    .then((r) => r.active && r.update())
    .catch(() => {});
  /* quando quem troca é o próprio guardião da cópia, o recado não vem: vale a troca de controle, menos na primeira visita */
  let hadKeeper = Boolean(navigator.serviceWorker.controller);
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (hadKeeper) {
      newVersion = true;
      useNewVersion();
    }
    hadKeeper = true;
  });
  navigator.serviceWorker.addEventListener('message', (e) => {
    if (e.data !== 'versao-nova') return;
    newVersion = true;
    useNewVersion();
  });
  setInterval(() => (newVersion ? useNewVersion() : document.hidden || checkSite()), 60000);
  document.addEventListener('visibilitychange', () => (newVersion ? useNewVersion() : document.hidden || checkSite()));
}
