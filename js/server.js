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
  $('netStatus').textContent = on ? '' : 'Modo offline: vale só a pontuação e o recorde neste aparelho.';
}
function useWallet(w) {
  if (!w || !w.owned) return;
  save.money = w.money;
  save.owned = { classico: {}, ...w.owned };
  save.items = w.items || save.items;
  save.badges = w.badges || save.badges;
  save.stats = w.stats || save.stats;
  save.body = w.body || save.body;
  if (!save.owned[save.car] || !CARS.some((c) => c.id === save.car)) save.car = 'classico';
  persist();
  announce(w.news);
}
async function syncWallet() {
  try {
    useWallet(await call('wallet_open', { p_device: deviceId(), p_local: { money: save.money, owned: save.owned } }));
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
async function spend(name, what) {
  try {
    useWallet(await call(name, { p_device: deviceId(), ...what }));
    setConnected(true);
    return true;
  } catch (e) {
    if (!/^HTTP/.test(e.message)) setConnected(false);
    return false;
  }
}

function startPlay() {
  playDone = NONE;
  const car = save.car;
  play = walletReady.then(() => call('log_play', { p_device: deviceId(), p_car: car, p_mode: gameMode })).then(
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
const runResult = (why) => ({
  p_score: Math.floor(score),
  p_duration: Math.floor(T),
  p_kills: kills,
  p_boxes: got,
  p_money: earned,
  p_reason: why,
  p_jumps: jumps,
  p_flights: flights,
});
/* responde {ok, money}, {ok: false, blocked} ou {offline: true} */
function endPlay(why) {
  const result = runResult(why),
    current = play;
  play = NONE;
  playDone = current
    .then((id) => (id ? call('finish_run', { p_id: id, ...result }) : { offline: true }))
    .catch(() => {
      setConnected(false);
      return { offline: true };
    });
  playDone.then((r) => {
    if (r && r.ok) useWallet(r);
  });
  return playDone;
}
/* fechou o jogo no meio da fuga: entrega o que já ganhou */
let playId = null;
addEventListener('pagehide', () => {
  if (state === 'play' && playId)
    call('finish_run', { p_id: playId, ...runResult('Fechou o jogo') }, { keepalive: true }).catch(() => {});
});
addEventListener('online', syncWallet);
addEventListener('offline', () => setConnected(false));

/* guarda o jogo no aparelho para abrir sem internet */
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});

/* jogo aberto há muito tempo: se saiu versão nova no site, recarrega sozinho, mas só na tela inicial */
const loadedAt = Date.parse(document.lastModified);
let lookedAt = Date.now();
async function lookForUpdate() {
  const idle = () => !document.hidden && $('game').classList.contains('menu') && ['options', 'shop', 'rank', 'badges', 'share'].every((id) => $(id).hidden);
  if (!idle() || !navigator.onLine || location.protocol !== 'https:' || Date.now() - lookedAt < 60000) return;
  lookedAt = Date.now();
  try {
    const res = await fetch('./', { method: 'HEAD', cache: 'no-store' }),
      stamp = res.headers.get('last-modified');
    if (!res.ok || !(Date.parse(stamp) > loadedAt) || sessionStorage.getItem('fuga-versao') === stamp || !idle()) return;
    sessionStorage.setItem('fuga-versao', stamp); // no máximo uma recarga por versão
    location.reload();
  } catch (e) {}
}
document.addEventListener('visibilitychange', lookForUpdate);
setInterval(lookForUpdate, 300000);
