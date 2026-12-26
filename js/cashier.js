/* ---------- compra em dinheiro real ----------
   O carro só aparece à venda quando a loja está aberta no servidor. No modo de teste, só o dono do jogo vê.
   O CPF vai direto ao pagamento e é apagado da tela: não fica neste aparelho nem no nosso servidor */
const cashier = { mode: '', cents: 0, step: '', note: '', order: null, code: '', seen: 0 };
const reais = (c) => 'R$ ' + (c / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2 });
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
    cashier.cents = r.cents;
    if (save.owned.dragao) cashier.code = (await call('my_code', { p_device: deviceId() })) || '';
    if (!cashier.order) {
      const o = JSON.parse(localStorage.getItem(ORDER) || 'null');
      if (o && o.order && Date.now() < o.until) {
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
async function placeOrder(cpf) {
  cashier.note = 'Criando o Pix…';
  renderShop();
  try {
    const r = await shopCall('comprar', { device: deviceId(), cpf, dev: devKey() });
    keepOrder({ order: r.order, pix: r.pix, url: r.url, test: r.test, until: Date.now() + 19 * 60000 });
    cashier.step = 'pagar';
    cashier.note = '';
    watchOrder();
  } catch (e) {
    cashier.note = /fetch|abort|timed/i.test(e.message) ? 'Sem conexão. Tente de novo.' : e.message;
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
      cashier.seen++;
      const r = await shopCall('conferir', { device: deviceId(), order: o.order, ask: cashier.seen % 4 === 0 });
      if (r.status === 'pago') return paidOrder(r.code);
      if (/cancelado|expirado|falhou/.test(r.status)) {
        keepOrder(null);
        cashier.step = '';
        cashier.note = r.status === 'expirado' ? 'O Pix venceu sem pagamento. É só gerar outro.' : 'O pagamento não foi concluído.';
        if (!$('shop').hidden) renderShop();
        return;
      }
    } catch (e) {}
    if (Date.now() > o.until + 600000) keepOrder(null);
    watchOrder();
  }, wait);
}
/* voltou do app do banco: confere na hora */
document.addEventListener('visibilitychange', () => {
  if (document.hidden || !cashier.order) return;
  cashier.seen = 3;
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
async function copyText(text, input, button) {
  try {
    await navigator.clipboard.writeText(text);
    button.textContent = 'Copiado!';
  } catch (e) {
    input.focus();
    input.select();
    button.textContent = document.execCommand && document.execCommand('copy') ? 'Copiado!' : 'Selecione e copie';
  }
}
/* cartão do carro na loja: vitrine, CPF, Pix copia e cola, código de recuperação */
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
      b = btn('Copiar código', () => copyText(cashier.code, i, b));
    return;
  }
  if (cashier.mode === 'teste') el('div', 'info warn', 'MODO DE TESTE: só você vê isto e nenhum dinheiro é cobrado.', area);
  const back = () => ((cashier.step = cashier.note = ''), renderShop());
  if (!cashier.step) {
    if (forSale())
      btn('Comprar por ' + reais(cashier.cents), () => {
        cashier.step = 'cpf';
        cashier.note = '';
        renderShop();
      }, 'real');
    btn('Já comprei: usar código', () => {
      cashier.step = 'codigo';
      cashier.note = '';
      renderShop();
    }, 'plain');
  }
  if (cashier.step === 'cpf') {
    el('div', 'info', 'CPF de quem vai pagar o Pix. O serviço de pagamento exige; o jogo não guarda.', area);
    const cpf = field({ inputMode: 'numeric', placeholder: '000.000.000-00', maxLength: 14, ariaLabel: 'CPF de quem vai pagar' }),
      label = el('label', 'info', null, area),
      ok = el('input', '', null, label);
    ok.type = 'checkbox';
    label.append(' Tenho 18 anos ou mais, ou um responsável autorizou esta compra.');
    btn('Gerar Pix de ' + reais(cashier.cents), () => {
      if (!ok.checked) return ((cashier.note = 'Marque a autorização para continuar.'), (said.textContent = cashier.note));
      const v = cpf.value;
      cpf.value = '';
      placeOrder(v);
    }, 'real');
    btn('Voltar', back, 'plain');
    el('div', 'info', 'Compra única, sem mensalidade. Dá para desistir em até 7 dias e receber o dinheiro de volta; o carro sai da garagem.', area);
  }
  if (cashier.step === 'pagar' && cashier.order) {
    const o = cashier.order;
    el('div', 'info', 'Copie o código, abra o app do seu banco e escolha Pix copia e cola. Quando o pagamento cair, o carro aparece aqui sozinho.', area);
    const i = field({ readOnly: true, ariaLabel: 'Pix copia e cola' }, o.pix),
      b = btn('Copiar código Pix', () => copyText(o.pix, i, b), 'real');
    if (o.url && !inApp) {
      const a = el('a', 'info', 'Ver o QR Code', area);
      Object.assign(a, { href: o.url, target: '_blank', rel: 'noopener noreferrer' });
    }
    if (o.test && owner())
      btn('Simular pagamento', async () => {
        try {
          const r = await shopCall('simular', { device: deviceId(), order: o.order, dev: devKey() });
          cashier.note = r.ok ? 'Pagamento simulado. Aguarde o aviso…' : 'O simulador não respondeu.';
        } catch (e) {
          cashier.note = e.message;
        }
        renderShop();
      }, 'plain');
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
