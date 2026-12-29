/* ---------- levar o jogo para outro aparelho ----------
   Um código de uso único liga o outro aparelho à mesma carteira: nada é copiado, então nada se perde nem se duplica */
let linkBusy = false,
  swapOk = ''; // código já avisado de que vai trocar a carteira daqui
async function makeLink() {
  if (linkBusy) return;
  linkBusy = true;
  $('linkMake').disabled = true;
  $('linkMsg').textContent = 'Gerando o código...';
  try {
    await walletReady;
    const code = await call('link_start', { p_device: deviceId(), p_extra: { car: save.car, looks: save.looks, hero: save.hero, ze: save.ze, best: bestOf('fuga'), cop: bestOf('policia') } });
    $('linkCode').textContent = code;
    $('linkBox').hidden = false;
    $('linkMsg').textContent = 'No outro aparelho, abra Opções e digite em "Resgatar código". Vale 24 horas e uma vez só. Não mostre a ninguém: quem usar entra na sua carteira.';
  } catch (e) {
    $('linkMsg').textContent = 'Sem conexão. Tente de novo.';
  }
  linkBusy = false;
  $('linkMake').disabled = false;
}
$('linkMake').onclick = makeLink;
$('linkCopy').onclick = async () => {
  try {
    await navigator.clipboard.writeText($('linkCode').textContent);
    $('linkCopy').textContent = 'Copiado';
  } catch (e) {
    getSelection().selectAllChildren($('linkCode'));
    $('linkCopy').textContent = 'Segure para copiar';
  }
  setTimeout(() => ($('linkCopy').textContent = 'Copiar'), 2500);
};
const isLink = (code) => /^APP[A-Z0-9]{10}$/.test(code.toUpperCase().replace(/[^A-Z0-9]/g, ''));
/* devolve o texto para a tela; quando dá certo, o jogo reabre já na outra carteira */
async function useLink(code) {
  const cars = Object.keys(save.owned).length;
  if ((save.money > 0 || cars > 1) && swapOk !== code) {
    swapOk = code;
    return 'Este aparelho já tem ' + cashFmt(save.money) + (cars > 1 ? ' e ' + cars + ' carros' : '') + ', e isso sai daqui para entrar a outra carteira. Toque em Resgatar de novo para confirmar.';
  }
  const r = await call('link_finish', { p_device: deviceId(), p_code: code });
  if (!r.ok) return r.why;
  const x = r.extra || {},
    put_ = (k, v) => (v ? localStorage.setItem(k, v) : localStorage.removeItem(k));
  put_('fuga-id', r.device);
  put_('fuga-name', r.name);
  put_(QUEUE, '');
  put_('fuga-save', JSON.stringify({ money: 0, car: x.car, owned: { classico: {}, ...(x.car && { [x.car]: {} }) }, looks: x.looks || {}, hero: x.hero || {}, ze: x.ze || {} }));
  put_(bestKey('fuga'), Number(x.best) > 0 ? String(x.best) : '');
  put_(bestKey('policia'), Number(x.cop) > 0 ? String(x.cop) : '');
  setTimeout(() => location.reload(), 1800);
  return 'Pronto! Seu dinheiro e seus carros estão aqui. Abrindo...';
}
/* ---------- mudança de endereço ----------
   Quando ligada, o endereço antigo abre o novo levando a carteira por um código de uso único, que vai depois do # e não passa por servidor nenhum */
const NEW_HOME = 'https://fuga-na-rodovia.vercel.app/',
  MOVING = false;
async function moveHome() {
  if (!MOVING || location.origin === new URL(NEW_HOME).origin || !/github\.io$/.test(location.hostname) || (window.FugaApp && !window.FugaApp.moves)) return;
  let code = '';
  try {
    if (save.money > 0 || Object.keys(save.owned).length > 1 || bestOf('fuga') || bestOf('policia')) {
      await walletReady;
      if (waiting().length) return; // ainda há partida offline para enviar: muda na próxima vez
      code = await call('link_start', { p_device: deviceId(), p_extra: { car: save.car, looks: save.looks, hero: save.hero, ze: save.ze, best: bestOf('fuga'), cop: bestOf('policia') } });
    }
  } catch (e) {
    return; // sem conexão continua jogando aqui
  }
  if (state === 'menu') location.replace(NEW_HOME + (code ? '#' + code : ''));
}
async function arrive() {
  const code = decodeURIComponent(location.hash.slice(1));
  if (!isLink(code)) return;
  history.replaceState(null, '', location.pathname);
  try {
    await walletReady;
    const text = await useLink(code);
    if (!/^Pronto/.test(text)) {
      /* este aparelho já tem uma carteira aqui: quem decide é a pessoa */
      document.querySelector('.openOptions').click();
      $('codeInput').value = code;
      $('codeMsg').textContent = text;
    } else $('netStatus').textContent = text;
  } catch (e) {
    document.querySelector('.openOptions').click();
    $('codeInput').value = code;
    $('codeMsg').textContent = 'Sem conexão. Toque em Resgatar para tentar de novo.';
  }
}
addEventListener('load', () => (location.hash.length > 5 ? arrive() : moveHome()));
/* quem baixa o aplicativo e já tem alguma coisa recebe o código na hora */
$('getApp').addEventListener('click', () => {
  if (save.money <= 0 && Object.keys(save.owned).length < 2) return;
  document.querySelector('.openOptions').click();
  $('linkArea').scrollIntoView();
  makeLink().then(() => $('linkMsg').scrollIntoView({ block: 'end' }));
});
