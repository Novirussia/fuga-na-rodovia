/* ---------- compra em dinheiro real ----------
   O carro só aparece à venda quando a loja está aberta no servidor. No modo de teste, só o dono do jogo vê.
   O pagamento é em satoshis pela rede Lightning, direto para a carteira do dono; nenhum dado de quem paga é pedido */
const cashier = { mode: '', sats: 0, step: '', note: '', order: null, code: '' };
const satsFmt = (v) => v.toLocaleString('pt-BR') + ' sats';
const ORDER = 'fuga-pedido';
const inApp = /; wv\)/.test(navigator.userAgent);
const owner = () => typeof dev !== 'undefined' && dev.ready;
const forSale = () => cashier.mode === 'aberta' || (cashier.mode === 'teste' && owner());
async function shopCall(action, data = {}) {
  const res = await fetch(RANKING.url + '/functions/v1/loja', {
    method: 'POST',
    headers: { apikey: RANKING.key, 'Content-Type': 'application/json' },
    body: JSON.stringify({ action, ...data }),
    signal: AbortSignal.timeout(25000),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.error || 'Sem resposta do servidor.');
  return body;
}
const devKey = () => (owner() ? dev.key : undefined);
function keepOrder(o) {
  cashier.order = o;
  try {
    if (o) localStorage.setItem(ORDER, JSON.stringify(o));
    else localStorage.removeItem(ORDER);
  } catch (e) {}
}
async function openCashier() {
  try {
    const r = await shopCall('estado');
    cashier.mode = r.mode;
    cashier.sats = r.sats;
    if (save.owned.dragao) cashier.code = (await call('my_code', { p_device: deviceId() })) || '';
    if (!cashier.order) {
      const o = JSON.parse(localStorage.getItem(ORDER) || 'null');
      if (o && o.invoice && Date.now() < o.until) {
        cashier.order = o;
        cashier.step = 'pagar';
        watchOrder();
      } else keepOrder(null);
    }
  } catch (e) {
    return;
  }
  if (!$('shop').hidden && shopTab === 'carros') renderShop();
}
let ordering = false;
async function placeOrder() {
  if (ordering) return;
  ordering = true;
  cashier.note = 'Criando a cobrança…';
  renderShop();
  try {
    const r = await shopCall('comprar', { device: deviceId(), dev: devKey() });
    keepOrder({ order: r.order, invoice: r.invoice, sats: r.sats, until: Date.now() + 50 * 60000 });
    cashier.step = 'pagar';
    cashier.note = '';
    watchOrder();
  } catch (e) {
    cashier.note = netNote(e);
  }
  ordering = false;
  renderShop();
}
const netNote = (e) => (/fetch|abort|timed/i.test(e.message) ? 'Sem conexão. Tente de novo.' : e.message);
/* pagou, mas fechou o jogo antes de o carro chegar */
async function findPaid() {
  cashier.note = 'Procurando seu pagamento…';
  renderShop();
  try {
    const r = await shopCall('atrasado', { device: deviceId() });
    if (r.status === 'pago') return paidOrder(r.code);
    cashier.note = 'Nenhum pagamento novo deste aparelho.';
  } catch (e) {
    cashier.note = netNote(e);
  }
  renderShop();
}
let watching = 0;
function watchOrder(wait = 5000) {
  clearTimeout(watching);
  const o = cashier.order;
  if (!o) return;
  watching = setTimeout(async () => {
    if (document.hidden || state === 'play') return watchOrder();
    try {
      const r = await shopCall('conferir', { device: deviceId(), order: o.order });
      if (r.status === 'pago') return paidOrder(r.code);
      if (/cancelado|expirado|falhou/.test(r.status)) {
        keepOrder(null);
        cashier.step = '';
        cashier.note = 'O pagamento não foi concluído.';
        if (!$('shop').hidden) renderShop();
        return;
      }
    } catch (e) {}
    if (Date.now() > o.until) {
      keepOrder(null);
      cashier.step = '';
      cashier.note = 'A cobrança venceu. É só gerar outra.';
      if (!$('shop').hidden) renderShop();
      return;
    }
    watchOrder();
  }, wait);
}
/* voltou da carteira: confere na hora */
document.addEventListener('visibilitychange', () => {
  if (document.hidden || !cashier.order) return;
  watchOrder(900);
});
async function paidOrder(code) {
  keepOrder(null);
  cashier.code = code || '';
  cashier.step = cashier.note = '';
  await syncWallet();
  save.car = 'dragao';
  notice = null;
  changed();
  showReveal(code);
}
async function useCode(code) {
  cashier.note = 'Conferindo o código…';
  renderShop();
  try {
    useWallet(await call('restore_car', { p_device: deviceId(), p_code: code }));
    cashier.code = code.trim().toUpperCase();
    cashier.step = cashier.note = '';
    notice = { title: 'Dragão E9 recuperado', lines: ['Ele saiu do aparelho antigo e agora está aqui.'] };
    save.car = 'dragao';
    return changed();
  } catch (e) {
    cashier.note = /^HTTP/.test(e.message) ? 'Esse código não foi encontrado.' : 'Sem conexão. Tente de novo.';
  }
  renderShop();
}
/* dentro do aplicativo o jeito novo de copiar pode ser negado; o antigo funciona, desde que rode já no toque */
async function copyField(text, input, button) {
  input.focus({ preventScroll: true });
  input.setSelectionRange(0, text.length);
  let ok = false;
  try {
    ok = document.execCommand('copy');
  } catch (e) {}
  try {
    await navigator.clipboard.writeText(text);
    ok = true;
  } catch (e) {}
  if (button) button.textContent = ok ? 'Copiado! Cole na carteira' : 'Segure no código e copie';
  return ok;
}
/* cartão do carro na loja: vitrine, cobrança com QR Code, código de recuperação */
function renderCashier(box, el, owned) {
  const btn = (label, fn, cls = '') => {
      const b = el('button', 'shop-btn ' + cls, label, area);
      b.onclick = fn;
      return b;
    },
    area = el('div', 'cashier', null, box),
    field = (attrs, value = '') => {
      const i = el('input', '', null, area);
      Object.assign(i, { autocomplete: 'off', spellcheck: false, value }, attrs);
      return i;
    };
  if (owned) {
    if (!cashier.code) return area.remove();
    el('div', 'info', 'Código para levar este carro a outro celular. Guarde e não mostre a ninguém:', area);
    const i = field({ readOnly: true }, cashier.code),
      b = btn('Copiar código', () => copyField(cashier.code, i, b));
    return;
  }
  if (cashier.mode === 'teste') el('div', 'info warn', 'MODO DE TESTE: só você vê isto. O pagamento é de verdade.', area);
  const back = () => ((cashier.step = cashier.note = ''), renderShop());
  const go = (step) => () => {
    cashier.step = step;
    cashier.note = '';
    renderShop();
  };
  if (!cashier.step) {
    if (forSale()) btn('Comprar por ' + satsFmt(cashier.sats), go('ok'), 'real');
    btn('Paguei e o carro não chegou', findPaid, 'plain');
    btn('Já comprei: usar código', go('codigo'), 'plain');
  }
  if (cashier.step === 'ok') {
    el('div', 'info', 'Pagamento em bitcoin pela rede Lightning. Você precisa de uma carteira, como a Wallet of Satoshi.', area);
    const label = el('label', 'info', null, area),
      ok = el('input', '', null, label);
    ok.type = 'checkbox';
    label.append(' Tenho 18 anos ou mais, ou um responsável autorizou esta compra.');
    btn('Gerar cobrança de ' + satsFmt(cashier.sats), () => {
      if (!ok.checked) return ((cashier.note = 'Marque a autorização para continuar.'), (said.textContent = cashier.note));
      placeOrder();
    }, 'real');
    btn('Voltar', back, 'plain');
    el('div', 'info', 'Compra única, sem mensalidade. Dá para desistir em até 7 dias e receber o valor de volta; o carro sai da garagem.', area);
  }
  if (cashier.step === 'pagar' && cashier.order) {
    const o = cashier.order;
    el('div', 'info', 'Copie a cobrança de ' + satsFmt(o.sats) + ' e cole na sua carteira, ou leia o QR Code com outro celular. O carro chega sozinho segundos depois.', area);
    const pic = el('canvas', 'qr', null, area);
    pic.setAttribute('role', 'img');
    pic.setAttribute('aria-label', 'QR Code da cobrança');
    if (!drawQr(pic, o.invoice)) pic.remove();
    const i = field({ readOnly: true, ariaLabel: 'Cobrança Lightning' }, o.invoice),
      b = btn('Copiar cobrança', () => copyField(o.invoice, i, b), 'real');
    if (!inApp) {
      const open = el('a', 'shop-btn plain', 'Abrir na carteira', area);
      open.href = 'lightning:' + o.invoice;
      /* sem carteira ligada a esse tipo de link o navegador não faz nada: a cobrança já fica copiada */
      open.addEventListener('click', () => {
        copyField(o.invoice, i);
        setTimeout(() => {
          if (!document.hidden) said.textContent = 'Se nenhuma carteira abriu, abra a sua e cole: a cobrança já está copiada.';
        }, 1800);
      });
    }
    btn('Cancelar', () => {
      clearTimeout(watching);
      keepOrder(null);
      back();
    }, 'plain');
  }
  if (cashier.step === 'codigo') {
    el('div', 'info', 'Digite o código que apareceu quando você comprou.', area);
    const i = field({ placeholder: 'XXXX-XXXX-XXXX-XXXX', maxLength: 24, ariaLabel: 'Código do carro' });
    btn('Recuperar carro', () => i.value.trim() && useCode(i.value), 'real');
    btn('Voltar', back, 'plain');
  }
  const said = el('div', 'info note', cashier.note, area);
}
