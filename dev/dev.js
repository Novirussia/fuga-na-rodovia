/* ---------- painel do desenvolvedor ----------
   Só no navegador, pelo endereço /painel, e sempre com senha: o aplicativo não tem painel.
   Quem confere é o servidor; a senha e a chave da sessão nunca ficam guardadas no aparelho */
const dev = { key: '', god: false, fuel: false, calm: false, cheated: false, ready: false, tab: 'testar' };
const devBox = document.createElement('div');
devBox.id = 'dev';
devBox.hidden = true;
document.body.append(devBox);

function make(tag, cls, text, parent) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  if (parent) parent.append(e);
  return e;
}
const devCall = (name, body = {}) => call(name, { p_key: dev.key, ...body });
const clock = (s) =>
  s >= 3600 ? num(s / 3600, 1) + ' h' : Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
const carName = (id) => (CARS.find((c) => c.id === id) || { name: id }).name;
const devNum = (v) => Number(v || 0).toLocaleString('pt-BR');

function devClose() {
  devBox.hidden = true;
  if (state === 'menu') renderHome();
}
function devFrame(title) {
  devBox.textContent = '';
  devBox.hidden = false;
  const root = make('div', '', null, devBox),
    top = make('div', 'dev-top', null, root);
  make('h2', '', title, top);
  make('button', 'ghost', state === 'play' ? 'Voltar à partida' : 'Fechar', top).onclick = devClose;
  return root;
}
/* primeira vez: cria a senha com o código de ativação, que vale uma vez. Depois, só a senha */
async function devLogin() {
  make('p', 'info', 'Carregando...', devFrame('Painel'));
  try {
    const st = await call('dev_open', { p_device: deviceId() });
    if (!devBox.hidden) devForm(st.state === 'nova', '');
  } catch (e) {
    make('p', 'info', 'Sem conexão com o servidor.', devFrame('Painel'));
  }
}
const DEV_SAY = { errada: 'Senha errada.', codigo: 'Código de ativação errado ou vencido.', curta: 'Muito curta: use pelo menos 10.', espere: 'Muitas tentativas. Espere 15 minutos.', nova: 'A senha ainda não foi criada.' };
function devForm(first, message) {
  const root = devFrame(first ? 'Crie sua senha' : 'Painel'),
    form = make('form', 'dev-pass', null, root),
    field = (label, type, auto) => Object.assign(make('input', '', null, make('label', '', label, form)), { type, autocomplete: auto, maxLength: 60 }),
    code = first ? field('Código de ativação', 'text', 'off') : null,
    one = field(first ? 'Senha nova' : 'Senha', 'password', first ? 'new-password' : 'current-password'),
    two = first ? field('Repita a senha', 'password', 'new-password') : null;
  make('button', 'shop-btn', first ? 'Criar senha e entrar' : 'Entrar', form);
  const note = make('p', 'info', message || (first ? 'Use pelo menos 10 letras ou números, e não repita a senha de outro lugar.' : ''), root);
  (code || one).focus();
  form.onsubmit = async (e) => {
    e.preventDefault();
    if (first && one.value.length < 10) return (note.textContent = DEV_SAY.curta);
    if (first && one.value !== two.value) return (note.textContent = 'As duas senhas estão diferentes.');
    note.textContent = 'Conferindo...';
    try {
      const st = await call('dev_open', { p_device: deviceId(), p_pass: one.value, p_code: first ? code.value : null });
      if (st.key) {
        dev.key = st.key;
        devUnlock();
        return devOpen();
      }
      if (!first) one.value = '';
      note.textContent = DEV_SAY[st.state] || 'Não deu certo.';
    } catch (err) {
      note.textContent = /^HTTP/.test(err.message) ? 'O servidor recusou (' + err.message + ').' : 'Sem conexão com o servidor.';
    }
  };
}

/* ---------- abas ---------- */
const DEV_TABS = {
  testar: ['Testar', devTest],
  numeros: ['Números', devStats],
  jogadores: ['Jogadores', devPlayers],
  codigos: ['Códigos', devGift],
  loja: ['Loja', devShop],
  moderar: ['Moderar', devModerate],
};
function devOpen() {
  sirenOff();
  if (!dev.key) return devLogin();
  devShow(state === 'play' ? 'testar' : dev.tab);
}
async function devShow(tab) {
  dev.tab = tab;
  const root = devFrame('Painel'),
    nav = make('nav', 'dev-tabs', null, root),
    body = make('div', 'dev-body', null, root);
  for (const [id, [label]] of Object.entries(DEV_TABS)) {
    const b = make('button', id === tab ? 'on' : '', label, nav);
    b.setAttribute('aria-pressed', String(id === tab));
    b.onclick = () => devShow(id);
  }
  nav.scrollLeft = nav.querySelector('.on').offsetLeft - nav.clientWidth / 2 + 40;
  devBox.scrollTop = 0;
  if (tab !== 'testar') make('p', 'info', 'Carregando...', body);
  try {
    await DEV_TABS[tab][1](body, () => {
      if (dev.tab !== tab || !body.isConnected) throw new Error('trocou de aba');
      body.textContent = '';
    });
  } catch (e) {
    if (!body.isConnected || dev.tab !== tab) return;
    if (/^HTTP 40[13]/.test(e.message)) return (dev.key = ''), devForm(false, 'Sua sessão terminou. Digite a senha de novo.');
    body.textContent = '';
    make('p', 'info', /^HTTP/.test(e.message) ? 'O servidor não aceitou o pedido (' + e.message + ').' : 'Sem conexão com o servidor.', body);
    make('button', 'shop-btn', 'Tentar de novo', body).onclick = () => devShow(tab);
  }
}
const devCard = (parent, title) => {
  const c = make('section', 'dev-card', null, parent);
  if (title) make('h3', '', title, c);
  return c;
};
/* botão que pede confirmação e mostra se falhou */
function devAsk(parent, label, fn, cls = '') {
  const b = make('button', cls, label, parent);
  b.onclick = async () => {
    if (b.textContent !== 'Confirmar?') return (b.textContent = 'Confirmar?');
    b.disabled = true;
    try {
      await fn();
    } catch (e) {
      b.disabled = false;
      b.textContent = 'Falhou';
    }
  };
  return b;
}

/* ---------- números ---------- */
async function devStats(root, ready) {
  const data = await devCall('dev_stats');
  data.blocked = await devCall('dev_blocked');
  ready();
  const now = make('div', 'dev-big', null, root);
  for (const [label, value] of [['jogando agora', data.active], ['jogadores hoje', data.players_today], ['partidas hoje', data.runs_today]]) {
    const t = make('div', '', null, now);
    make('b', '', devNum(value), t);
    t.append(label);
  }
  const bars = (title, rows, show) => {
    const c = devCard(root, title);
    if (!rows.length) make('p', 'info', 'Nada ainda.', c);
    const max = Math.max(1, ...rows.map((r) => r[1]));
    for (const r of rows) {
      const line = make('div', 'dev-row', null, c);
      line.style.setProperty('--part', (r[1] / max) * 100 + '%');
      make('span', '', r[0], line);
      make('b', '', show ? show(r) : devNum(r[1]), line);
    }
  };
  bars('Últimos 7 dias', data.days, (r) => devNum(r[1]) + ' partidas · ' + devNum(r[2]) + ' pessoas');
  const all = devCard(root, 'Desde o começo'),
    tiles = make('div', 'dev-tiles', null, all);
  for (const [label, value] of [
    ['jogadores', devNum(data.players)],
    ['em 7 dias', devNum(data.players_week)],
    ['partidas', devNum(data.runs)],
    ['tempo médio', clock(data.avg_time)],
    ['maior fuga', clock(data.max_time)],
    ['tempo jogado', clock(data.total_time)],
    ['pontuação média', devNum(data.avg_score)],
    ['maior pontuação', devNum(data.max_score)],
    ['viaturas destruídas', devNum(data.kills)],
  ]) {
    const t = make('div', '', null, tiles);
    make('b', '', value, t);
    t.append(label);
  }
  bars('Carros mais usados', data.cars.map(([id, v]) => [carName(id), v]));
  bars('Como as partidas terminam', data.reasons);
  bars('Partidas recusadas', data.blocked);
}

/* ---------- jogadores: procurar, dar dinheiro ou carro ---------- */
async function devPlayers(root, ready) {
  const first = await devCall('dev_players');
  ready();
  const form = make('form', '', null, root),
    find = make('input', '', null, form),
    list = make('div', '', null, root);
  find.placeholder = 'Apelido ou código';
  find.setAttribute('aria-label', 'Apelido ou código');
  make('button', 'shop-btn', 'Procurar', form);
  const card = (q, box) => {
    box.textContent = '';
    const top = make('div', 'dev-who', null, box);
    make('b', '', (q.troll ? '🤡 ' : '') + q.name, top);
    make('span', 'cash', cashFmt(q.money), top);
    make('p', 'info', 'Código ' + q.code + ' · ' + devNum(q.runs) + ' partidas' + (q.best ? ' · melhor ' + devNum(q.best) : '') + (q.last ? ' · última em ' + q.last : ''), box);
    make('p', 'info', (q.cars || []).map(carName).join(', '), box);
    const more = make('details', '', null, box);
    make('summary', '', 'Dar ou tirar', more);
    const note = make('p', 'info', '', null),
      send = async (what, done) => {
        note.textContent = 'Enviando...';
        try {
          const [fresh] = await devCall('dev_players', { p_device: q.device, ...what });
          card(fresh, box);
          box.querySelector('details').open = true;
          box.querySelector('details p').textContent = done;
          if (q.device === deviceId()) syncWallet();
        } catch (e) {
          note.textContent = 'Não deu certo. Tente de novo.';
        }
      },
      cash = make('form', '', null, more),
      value = Object.assign(make('input', '', null, cash), { type: 'number', step: 1000, placeholder: 'Dinheiro (negativo tira)' });
    value.setAttribute('aria-label', 'Dinheiro');
    make('button', 'shop-btn', 'Enviar', cash);
    cash.onsubmit = (e) => {
      e.preventDefault();
      const v = Math.round(+value.value);
      if (v) send({ p_money: v }, (v > 0 ? 'Enviado: ' : 'Tirado: ') + cashFmt(Math.abs(v)));
    };
    const cars = make('form', '', null, more),
      pick = make('select', '', null, cars);
    pick.setAttribute('aria-label', 'Carro');
    for (const c of CARS) if (c.price) make('option', '', ((q.cars || []).includes(c.id) ? 'Tirar ' : 'Dar ') + c.name, pick).value = c.id;
    make('button', 'shop-btn', 'Confirmar', cars);
    cars.onsubmit = (e) => {
      e.preventDefault();
      const has = (q.cars || []).includes(pick.value);
      send(has ? { p_take: pick.value } : { p_car: pick.value }, carName(pick.value) + (has ? ' tirado' : ' entregue'));
    };
    more.append(note);
  };
  const show = (rows) => {
    list.textContent = '';
    if (!rows.length) make('p', 'info', 'Ninguém com esse nome.', list);
    for (const q of rows) card(q, devCard(list));
  };
  form.onsubmit = async (e) => {
    e.preventDefault();
    list.textContent = 'Procurando...';
    try {
      show(await devCall('dev_players', { p_find: find.value.trim() }));
    } catch (err) {
      list.textContent = 'Sem conexão. Tente de novo.';
    }
  };
  show(first);
}

/* ---------- loja: vitrine e compras ---------- */
async function devShop(root, ready) {
  const cars = await devCall('dev_catalog'),
    bought = await devCall('dev_purchases');
  ready();
  const shelf = devCard(root, 'Carros na loja'),
    rows = make('div', '', null, shelf);
  make('p', 'info', 'Quem já tem o carro continua com ele, mesmo fora da loja.', shelf);
  const draw = (list) => {
    rows.textContent = '';
    for (const q of list) {
      if (q.car === 'classico') continue;
      const line = make('div', 'dev-car', null, rows),
        name = make('div', '', null, line);
      make('b', '', carName(q.car), name);
      make('small', '', q.owners + (q.owners === 1 ? ' dono' : ' donos'), name);
      const price = Object.assign(make('input', '', null, line), { type: 'number', min: 1000, step: 1000, value: q.price });
      price.setAttribute('aria-label', 'Preço de ' + carName(q.car));
      const send = async (what) => {
          try {
            draw(await devCall('dev_catalog', { p_car: q.car, ...what }));
            syncWallet();
          } catch (e) {
            price.setCustomValidity('Não salvou');
            price.reportValidity();
          }
        },
        sw = make('button', 'dev-switch', q.listed ? 'Na loja' : 'Escondido', line);
      sw.setAttribute('role', 'switch');
      sw.setAttribute('aria-checked', String(q.listed));
      sw.onclick = () => send({ p_listed: !q.listed });
      price.oninput = () => price.setCustomValidity('');
      price.onchange = () => +price.value >= 1000 && send({ p_price: Math.round(+price.value) });
    }
  };
  draw(cars);
  const last = devCard(root, 'Últimas compras');
  if (!bought.length) make('p', 'info', 'Nada ainda.', last);
  for (const q of bought) {
    const line = make('div', 'dev-row', null, last),
      text = make('span', '', itemName(q.item), line);
    make('small', '', q.player + ' (' + q.code + ') · ' + q.at + ' · nº ' + q.id, text);
    make('b', '', q.price ? cashFmt(q.price) : 'painel', line);
  }
}

/* ---------- moderar: trapaça, análise e ranking ---------- */
async function devModerate(root, ready) {
  const fair_ = await devCall('dev_fair'),
    data = await devCall('dev_stats'),
    police = await devCall('dev_police');
  ready();
  devFair(devCard(root), fair_);
  for (const [title, list, cop] of [['Ranking do fugitivo', data.scores], ['Ranking da polícia', police, true]]) {
    const c = devCard(root, title);
    if (!list.length) make('p', 'info', 'Nada ainda.', c);
    list.forEach((s, i) => {
      const line = make('div', 'dev-row', null, c);
      make('span', '', i + 1 + 'º ' + s.name, line);
      make('b', '', devNum(s.score), line);
      devAsk(line, 'Apagar', async () => {
        await (cop ? devCall('dev_police', { p_delete: s.id }) : devCall('dev_delete_score', { p_id: s.id }));
        line.remove();
      });
    });
  }
  const out = devCard(root, 'Este aparelho');
  devAsk(out, 'Sair do painel', async () => {
    await call('dev_logout', { p_key: dev.key }).catch(() => {});
    location.reload();
  }, 'ghost');
}

/* ---------- códigos: você cria, a pessoa digita nas Opções e ganha ---------- */
async function devGift(root, ready) {
  const list = await devCall('dev_codes');
  ready();
  const card = devCard(root, 'Dar um carro ou dinheiro'),
    form = make('form', 'dev-code', null, card),
    pick = { car: '' },
    row = make('div', 'dev-cars', null, form);
  for (const c of [{ id: '', name: 'Só dinheiro' }, ...CARS.filter((q) => q.price)]) {
    const b = make('button', c.id === pick.car ? 'on' : '', null, row);
    b.type = 'button';
    if (c.id) {
      const pic = make('canvas', '', null, b);
      pic.width = 288;
      pic.height = 156;
      if (glReady()) pic.getContext('2d').drawImage(carPhoto(c), 0, 0);
    } else make('i', '', '$', b);
    make('span', '', c.name, b);
    b.onclick = () => {
      pick.car = c.id;
      for (const q of row.children) q.classList.toggle('on', q === b);
      if (c.id && money.value === '50000') money.value = 0;
      if (!c.id && !+money.value) money.value = 50000;
    };
  }
  const field = (label, attrs) => {
      const l = make('label', '', label, form);
      return Object.assign(make('input', '', null, l), attrs);
    },
    money = field('Dinheiro', { type: 'number', min: 0, max: 50000000, value: 50000 }),
    uses = field('Quantas pessoas podem usar', { type: 'number', min: 1, max: 100000, value: 1 }),
    days = field('Vale por quantos dias', { type: 'number', min: 1, max: 3650, value: 30 }),
    code = field('Nome do código (opcional)', { maxLength: 24, autocomplete: 'off', spellcheck: false, placeholder: 'eu sorteio um' });
  make('button', 'shop-btn', 'Criar código', form);
  const note = make('p', 'info', '', card),
    fresh = make('div', 'dev-new', null, card),
    all = devCard(root, 'Códigos criados'),
    rows = make('div', '', null, all),
    what = (q) => [q.car ? carName(q.car) : '', q.money ? cashFmt(q.money) : ''].filter(Boolean).join(' e '),
    draw = (codes) => {
      rows.textContent = '';
      if (!codes.length) make('p', 'info', 'Nenhum ainda.', rows);
      for (const q of codes) {
        const line = make('div', 'dev-row', null, rows),
          text = make('span', '', q.code + ' · ' + what(q), line);
        make('small', '', q.used + ' de ' + q.uses + (q.uses === 1 ? ' uso' : ' usos') + ' · até ' + q.until + (q.over ? ' · encerrado' : ''), text);
        if (!q.over) make('button', '', 'Copiar', line).onclick = (e) => copyCode(q, e.target);
        devAsk(line, 'Apagar', async () => draw(await devCall('dev_codes', { p_delete: q.code })));
      }
    },
    copyCode = async (q, b) => {
      const text = 'Resgate no Fuga na rodovia: ' + what(q) + '!\nCódigo: ' + q.code + '\nDigite em Opções, Resgatar código.\n' + GAME_URL;
      try {
        await navigator.clipboard.writeText(text);
        b.textContent = 'Copiado';
      } catch (e) {
        b.textContent = q.code;
      }
    };
  form.onsubmit = async (e) => {
    e.preventDefault();
    const text = code.value.replace(/\s/g, '').toUpperCase();
    if (text && !/^[A-Z0-9-]{4,24}$/.test(text)) return (note.textContent = 'No nome, use de 4 a 24 letras sem acento, números ou hífen.');
    if (!(+money.value > 0) && !pick.car) return (note.textContent = 'Escolha um carro ou um valor em dinheiro.');
    note.textContent = 'Criando...';
    fresh.textContent = '';
    try {
      const codes = await devCall('dev_codes', { p_code: text, p_money: Math.round(+money.value), p_car: pick.car || null, p_uses: Math.round(+uses.value), p_days: Math.round(+days.value) });
      note.textContent = '';
      code.value = '';
      draw(codes);
      /* o mais novo vem primeiro */
      make('span', '', what(codes[0]), fresh);
      make('b', '', codes[0].code, fresh);
      make('button', 'shop-btn', 'Copiar para mandar', fresh).onclick = (ev) => copyCode(codes[0], ev.target);
    } catch (err) {
      note.textContent = /^HTTP/.test(err.message) ? 'Não deu. Talvez esse nome já exista.' : 'Sem conexão.';
    }
  };
  draw(list);
}
/* suspeitos de trapaça, partidas em análise e apelidos */
function devFair(root, fair_) {
  root.textContent = '';
  const row = (text, ...buttons) => {
    const line = make('div', 'dev-row', null, root);
    make('span', '', text, line);
    for (const [label, action, target] of buttons) {
      const b = make('button', '', label, line);
      b.onclick = async () => {
        b.disabled = true;
        try {
          devFair(root, await devCall('dev_fair', { p_action: action, p_target: target }));
        } catch (e) {
          b.disabled = false;
          b.textContent = 'Falhou';
        }
      };
    }
  };
  const title = (text, list) => {
    make('h3', '', text, root);
    if (!list.length) make('p', 'info', 'Nada por aqui.', root);
  };
  title('Trapaceiros', fair_.players);
  for (const q of fair_.players)
    row((q.troll ? '🤡 ' : '') + q.name + ' (' + q.device.slice(0, 6) + ') · ' + q.strikes + ' tentativas' + (q.why ? ' · ' + q.why : ''), q.troll ? ['Perdoar', 'perdoar', q.device] : ['Zombar', 'zombar', q.device], ...(q.troll ? [] : [['Perdoar', 'perdoar', q.device]]));
  title('Recordes em análise', fair_.review);
  for (const q of fair_.review)
    row(q.name + ' · ' + q.score.toLocaleString('pt-BR') + ' pontos em ' + clock(q.duration) + ' · ' + q.kills + ' viaturas' + (q.mode === 'policia' ? ' (polícia)' : '') + (q.offline ? ' (offline)' : '') + ' · ' + (q.hint ? '⚠ ' + q.hint : '✓ parece pessoa, ' + q.touches + ' toques'), ['Aprovar', 'aprovar', q.id], ['Recusar', 'recusar', q.id]);
  title('Dinheiro retido', fair_.held);
  for (const q of fair_.held)
    row(q.name + ' (' + q.code + ') · ' + cashFmt(q.held) + ' de ' + cashFmt(q.money) + ' em ' + clock(q.duration) + ' · ' + q.kills + (q.mode === 'policia' ? ' capturas' : ' viaturas') + ' · ' + q.why, ['Liberar', 'pagar', q.id], ['Recusar', 'negar', q.id]);
  title('Possíveis robôs no ranking', fair_.robots);
  for (const q of fair_.robots) row(q.name + ' · ' + q.score.toLocaleString('pt-BR') + ' pontos em ' + clock(q.duration) + (q.mode === 'policia' ? ' (polícia)' : '') + ' · ' + q.hint, ['Tirar', 'tirar', q.id]);
  title('Donos de apelido', fair_.nicks);
  for (const q of fair_.nicks) row(q.name + ' (' + q.code + ')', ['Liberar', 'soltar', q.name]);
}
/* 'melhoria:hatch:motor:2' vira 'Hatch turbo, Motor nível 2' */
function itemName(item) {
  const [kind, a, b, c] = item.split(':'),
    car = (id) => (CARS.find((q) => q.id === id) || { name: id }).name;
  if (kind === 'carro') return car(a);
  if (kind === 'codigo') return 'Código ' + a;
  if (kind === 'seguranca') return 'Segurança privada, chamada ' + a;
  if (kind === 'dinheiro real') return car(a) + ' (dinheiro real)';
  if (kind === 'melhoria') return car(a) + ', ' + (UPS.find(([k]) => k === b) || [0, b])[1] + ' nível ' + c;
  if (kind === 'personagem') return (BODY[a] || { title: a }).title + ' nível ' + b;
  if (LOOKS[kind]) return LOOKS[kind].title + ' ' + (LOOKS[kind].list[a] || [a])[0];
  return 'Liberado: ' + a;
}
/* ---------- testar: garagem, trapaças e a partida ao vivo ---------- */
const devGroups = new Set(['Trapaças']); // grupos abertos
function devTest(root) {
  const redraw = () => {
    const y = devBox.scrollTop,
      x = (root.querySelector('.dev-cars') || {}).scrollLeft;
    root.textContent = '';
    devTest(root);
    devBox.scrollTop = y;
    if (x) root.querySelector('.dev-cars').scrollLeft = x;
  };
  const group = (title, open = devGroups.has(title)) => {
      const d = make('details', 'dev-card', null, root);
      d.open = open;
      make('summary', '', title, d);
      d.ontoggle = () => devGroups[d.open ? 'add' : 'delete'](title);
      return make('div', 'dev-btns', null, d);
    },
    add = (box, label, fn, on) => {
      const b = make('button', on ? 'on' : '', label, box);
      if (on !== undefined) b.setAttribute('aria-pressed', String(Boolean(on)));
      b.onclick = () => {
        fn();
        redraw();
      };
      return b;
    },
    garage = (fn) => () => {
      fn();
      persist();
      devCall('dev_wallet', { p_device: deviceId(), p_money: save.money, p_owned: save.owned }).catch(() => say('Sem conexão: não salvou'));
      if (state === 'menu') reset();
    },
    live = (fn) => () => {
      dev.cheated = true;
      playId = null;
      fn();
    },
    flip = (k) => () => {
      dev[k] = !dev[k];
      if (dev[k] && state === 'play') {
        dev.cheated = true;
        playId = null;
      }
    };
  /* trapaças sempre à mão */
  const cheats = devCard(root, state === 'play' ? 'Partida · ' + clock(T) : 'Trapaças'),
    switches = make('div', 'dev-cheats', null, cheats);
  for (const [k, label] of [['god', 'Imortal'], ['fuel', 'Gasolina infinita'], ['calm', 'Sem polícia']]) add(switches, label, flip(k), dev[k]);
  make('p', 'info', 'Partida com trapaça não conta no ranking nem dá dinheiro.', cheats);

  let box;
  if (season && season.rehearse) {
    box = group('Ano Novo');
    add(box, 'Ver a virada (feche o painel)', () => season.rehearse());
  }
  if (state === 'play') {
    box = group('Tempo');
    add(box, '+ 30 s', live(() => ((T += 30), (clock_ += 30))));
    add(box, '+ 2 min', live(() => (T += 120)));
    if (!policeMode())
      for (const [label, at] of [['3:40 Viaturas novas', 218], ['4:50 Night Stalkers', 288], ['5:40 Segurança privada', 340], ['7:00 Inteligência', 418], ['8:00 Força Aérea', 478], ['8:30 Astros 2020', 508], ['11:00 Tudo junto', 658]])
        add(box, label, live(() => ((T = at), resetWar())));
    box = group('Lugar');
    BIOMES.forEach((b, i) => add(box, b.name, live(() => devTravel(i)), biomeAt(P.y) === i));
    if (!policeMode()) {
      add(box, 'Havana', live(devHavana));
      add(box, 'Glória', live(() => devTown(1)));
      add(box, 'Túnel', live(() => trechoDev('tunel')));
      add(box, 'Ponte', live(() => trechoDev('ponte')));
    }
    add(box, 'Rampa na frente', live(() => spawnRamp(P.x + P.vx * 0.9, P.y + P.vy * 0.9, P.vy > 0 ? 1 : -1)));
    box = group('Polícia');
    add(box, 'Destruir todas', live(() => [...cops, ...units].forEach((c) => (c.hp = 0))));
    add(box, 'Bloqueio na rodovia', live(spawnBlock));
    add(box, 'Helicóptero', live(() => ((T = Math.max(T, 111)), (heliT = 0))));
    for (const t of TYPES) add(box, t.name, live(() => spawnCop(t)));
    box = group('Meu carro agora');
    if (mySkill()) add(box, 'Recarregar habilidade', live(() => (skillT = 0)));
    add(box, 'Consertar', live(() => ((P.hp = P.max), (P.flat = 0))));
    add(box, 'Quase quebrado', live(() => (P.hp = P.max * 0.12)));
    if (!foot && !policeMode()) add(box, 'Acabar a gasolina', live(() => (P.fuel = 0)));
    if (foot) add(box, 'Voltar ao carro', live(backToCar));
    if (!policeMode()) add(box, 'Neutralizar', live(() => foot || ((T = Math.max(T, WAR.stalkers)), war.ns.length || callStalkers(), (war.downAt = T), (P.hp = 0))));
    box = group('Itens na frente');
    const names = { G: 'Gasolina', $: 'Malote', N: 'Nitro', E: 'Escudo', '+': 'Reparo', P: 'Pulso', O: 'Óleo', S: 'Spikes (polícia)', B: 'Bloqueio (polícia)', R: 'Reforço (polícia)' };
    for (const k in ITEMS) add(box, names[k] || k, live(() => boxes.push({ x: P.x + P.vx * 0.6, y: P.y + P.vy * 0.6, k })));
    box = group('Clima e hora');
    for (const [label, kind] of [['Chuva', 'chuva'], ['Neblina', 'neblina'], ['Nevasca', 'nevasca']]) add(box, label, live(() => (startWeather(kind, 60), (sky.hurry = T + 6))), sky.kind === kind);
    add(box, 'Céu limpo', live(() => ((sky.kind = ''), (sky.next = T + 60), (sky.hurry = T + 6))), !sky.kind);
    for (const [label, temp] of [['Calor de 38°', 38], ['Frio', 15]]) add(box, label, live(() => ((outside = { sky: 'limpo', temp, at: performance.now() }), (sky.warm = false), (sky.melt = heat() * 0.5))));
    add(box, 'Noite', live(() => ((sky.sunset = T), (sky.sunrise = T + 110), (sky.hurry = T + 6))), sky.dark > 0.5);
    add(box, 'Dia', live(() => ((sky.sunset = T + 90), (sky.sunrise = T + 190), (sky.hurry = T + 6))), sky.dark <= 0.5);
    return;
  }

  /* carros em fila, com foto: tocou, usou */
  const cars = devCard(root, 'Carro'),
    row = make('div', 'dev-cars', null, cars);
  for (const c of CARS) {
    const b = make('button', save.car === c.id ? 'on' : '', null, row),
      pic = make('canvas', '', null, b);
    pic.width = 288;
    pic.height = 156;
    if (glReady()) pic.getContext('2d').drawImage(carPhoto(c), 0, 0);
    make('span', '', c.name, b);
    make('small', '', save.owned[c.id] ? (save.car === c.id ? 'em uso' : 'seu') : c.hidden ? 'escondido' : cashFmt(c.price), b);
    b.setAttribute('aria-pressed', String(save.car === c.id));
    b.onclick = () => {
      garage(() => {
        save.owned[c.id] = save.owned[c.id] || {};
        save.car = c.id;
      })();
      redraw();
    };
  }
  const level = (v) =>
    garage(() => {
      const c = CARS.find((q) => q.id === save.car);
      for (const [key] of UPS) save.owned[c.id][key] = v ? c.lim : 0;
    });
  box = make('div', 'dev-btns', null, cars);
  add(box, 'Melhorias no máximo', level(true));
  add(box, 'Tirar melhorias', level(false));
  add(box, 'Liberar todos', garage(() => CARS.forEach((c) => (save.owned[c.id] = save.owned[c.id] || {}))));
  add(box, 'Ver animação de entrega', () => {
    if (!save.car || save.car === 'classico') save.car = 'dragao';
    save.owned[save.car] = save.owned[save.car] || {};
    devBox.hidden = true;
    showReveal();
  });

  const mine = devCard(root, 'Minha carteira · ' + cashFmt(save.money));
  box = make('div', 'dev-btns', null, mine);
  add(box, '+ $ 100 mil', garage(() => (save.money += 1e5)));
  add(box, '+ $ 1 milhão', garage(() => (save.money += 1e6)));
  add(box, 'Visual e personagem completos', () => {
    save.items = Object.entries(LOOKS).flatMap(([kind, l]) => Object.keys(l.list).map((id) => kind + ':' + id));
    persist();
    save.body = Object.fromEntries(Object.keys(BODY).map((k) => [k, BODY[k].prices.length]));
    devCall('dev_items', { p_device: deviceId() }).catch(() => say('Sem conexão: não salvou'));
  });
  devAsk(box, 'Zerar dinheiro', async () => {
    garage(() => (save.money = 0))();
    redraw();
  });
  make('p', 'info', 'Durante a partida, o botão DEV abre tempo, lugar, polícia, itens e clima.', root);
}

/* deixa o carro na rodovia, pouco antes da próxima Havana */
/* leva para a entrada de uma cidade da lista */
function devTown(n) {
  if (!towns.has(n)) towns.set(n, makeTown(n));
  devMove(towns.get(n).south + 1300);
}
function devHavana() {
  let t = null;
  for (let y = P.y - 300; !t || t.south > P.y - 300; y -= 500) {
    if (y < -60000) return say('Havana já passou as duas vezes');
    t = townSpot(y, 0);
    if (t && t.place.force) t = null;
  }
  devMove(t.south + 1300);
}
/* leva o carro para antes do próximo túnel ou ponte */
function trechoDev(kind) {
  for (let n = 0; n < 80; n++) {
    const t = trechoOf(n);
    if (t && t.kind === kind && t.south < P.y - 300) return devMove(t.south + 700);
  }
}
/* leva o carro para o começo da próxima faixa daquela região */
function devTravel(i) {
  let n = Math.floor((LEAD - P.y) / SPAN) + 1;
  while (((n % 4) + 4) % 4 !== i) n++;
  devMove(LEAD - n * SPAN - 60);
}
function devMove(y) {
  if (foot) backToCar();
  P.y = P.py = y;
  P.x = P.px = roadX(P.y);
  camX = P.x;
  camY = P.y;
  cops = [];
  units = [];
  strips = [];
  shots = [];
  boxes = [];
  skids = [];
  barriers = [];
  ramps = [];
  runners = [];
  allies = [];
  oils = [];
  heli = null;
  resetWar();
  nextBox = P.y - 700;
  nextGas = P.y - 2600;
}

/* só depois da senha certa: liga as trapaças e o botão DEV.
   Partida com trapaça não entra no ranking, no recorde nem nas estatísticas. */
function devUnlock() {
  if (dev.ready) return;
  dev.ready = true;
  const open = make('button', '', 'DEV', document.body);
  open.id = 'devOpen';
  open.onclick = devOpen;

  const base = { update, reset, over, endPlay };
  update = (dt) => {
    if (!devBox.hidden) return; // painel aberto pausa a partida
    if (state === 'play') {
      if (dev.god) {
        P.hp = P.max;
        bust = P.flat = 0;
      }
      if (dev.fuel) P.fuel = 100;
      if (dev.calm) {
        cops = [];
        units = [];
        officers = [];
        strips = [];
        heli = null;
        resetWar();
        spawnT = unitT = spikeT = heliT = 1;
      }
    }
    base.update(dt);
  };
  reset = () => {
    base.reset();
    dev.cheated = dev.god || dev.fuel || dev.calm;
  };
  over = (why) => {
    const keep = best;
    base.over(why);
    if (!dev.cheated) return;
    best = keep;
    try {
      localStorage.setItem(bestKey(), keep);
    } catch (e) {}
    $('sBest').textContent = keep.toLocaleString('pt-BR');
    $('record').textContent = 'Partida de teste: não conta';
  };
  endPlay = (why) => (dev.cheated ? (playDone = Promise.resolve({ test: true })) : base.endPlay(why));
}

/* chaves guardadas por versões antigas não valem mais */
try {
  localStorage.removeItem('fuga-dev');
} catch (e) {}
/* /painel leva para cá */
const devRoute = () => {
  if (location.hash !== '#dev' || window.FugaApp) return;
  history.replaceState(null, '', location.pathname);
  devOpen();
};
addEventListener('hashchange', devRoute);
addEventListener('load', devRoute);
