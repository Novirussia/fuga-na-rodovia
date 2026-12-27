/* ---------- resgate de códigos ----------
   Fica nas opções. O servidor diz o que o código vale e se este aparelho já usou */
let carCode = ''; // de quem comprou o Dragão com dinheiro real: leva o carro para outro celular
async function findCarCode() {
  if (!save.owned.dragao || carCode) return;
  try {
    carCode = (await call('my_code', { p_device: deviceId() })) || '';
  } catch (e) {
    return;
  }
  if (carCode && !$('shop').hidden && shopTab === 'carros') renderShop();
}
function renderCarCode(box, el) {
  if (!carCode) return;
  const area = el('div', 'car-code', null, box);
  el('div', 'info', 'Código para levar este carro a outro celular. Guarde e não mostre a ninguém:', area);
  el('b', '', carCode, area);
}
let redeeming = false;
async function redeemCode(event) {
  event.preventDefault();
  const code = $('codeInput').value.trim(),
    say_ = (text) => ($('codeMsg').textContent = text);
  if (!code || redeeming) return;
  redeeming = true;
  $('codeGo').disabled = true;
  say_('Conferindo o código...');
  try {
    if (isLink(code)) {
      say_(await useLink(code));
      redeeming = false;
      $('codeGo').disabled = false;
      return;
    }
    const r = await call('redeem', { p_device: deviceId(), p_code: code });
    if (!r.ok) {
      say_(r.why);
      $('codeInput').select();
    } else {
      const car = CARS.find((c) => c.id === r.car);
      useWallet(r);
      if (car) save.car = car.id;
      persist();
      $('codeInput').value = '';
      $('codeInput').blur();
      say_('Resgatado: ' + [r.gift ? cashFmt(r.gift) : '', car ? car.name : ''].filter(Boolean).join(' e ') + '.');
      if (state === 'menu') {
        reset();
        renderHome();
      }
      if (car && state === 'menu') {
        $('options').hidden = true;
        showReveal();
      } else beep(880, 0.1);
    }
  } catch (e) {
    say_(/^HTTP/.test(e.message) ? 'Não consegui resgatar. Tente de novo.' : 'Sem conexão. Tente de novo.');
  }
  redeeming = false;
  $('codeGo').disabled = false;
}
$('codeForm').addEventListener('submit', redeemCode);
