/* ---------- painel do desenvolvedor ----------
   Abre com #dev no endereço. A senha é conferida no servidor, que devolve uma
   chave de sessão com validade de 7 dias. Só essa chave fica no aparelho, nunca a senha. */
const dev = { key: '', god: false, fuel: false, calm: false, cheated: false, ready: false };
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

function devFrame(title) {
  devBox.textContent = '';
  devBox.hidden = false;
  const root = make('div', '', null, devBox),
    top = make('div', 'dev-top', null, root);
  make('h2', '', title, top);
  make('button', 'ghost', 'Fechar', top).onclick = () => {
    devBox.hidden = true;
    if (state === 'menu') renderHome();
  };
  return root;
}
function devLogin(message = '') {
  const root = devFrame('Desenvolvedor'),
    form = make('form', '', null, root),
    input = make('input', '', null, form);
  input.type = 'password';
  input.placeholder = 'Senha';
  input.setAttribute('aria-label', 'Senha');
  input.autocomplete = 'current-password';
  make('button', 'shop-btn', 'Entrar', form);
  make('p', 'info', message, root);
  form.onsubmit = async (e) => {
    e.preventDefault();
    try {
      await devEnter(input.value.trim());
    } catch (err) {
      return devLogin(/^HTTP 4/.test(err.message) ? 'Senha errada.' : 'Sem conexão com o servidor.');
    }
    devOpen();
  };
}
async function devEnter(password) {
  dev.key = await call('dev_login', { p_key: password });
  try {
    localStorage.setItem('fuga-dev', dev.key);
  } catch (e) {}
}
async function devOpen() {
  sirenOff();
  if (!dev.key) return devLogin();
  make('p', 'info', 'Carregando...', devFrame('Desenvolvedor'));
  let data = null;
  try {
    data = await devCall('dev_stats');
    data.blocked = await devCall('dev_blocked');
    data.police = await devCall('dev_police');
    data.purchases = await devCall('dev_purchases');
    data.fair = await devCall('dev_fair');
    data.codes = await devCall('dev_codes');
  } catch (e) {
    const offline = !/^HTTP 4/.test(e.message);
    if (!offline) return devLogin('Sua sessão terminou. Entre de novo.');
    if (!dev.ready) return devLogin('Sem conexão com o servidor.');
  }
  if (data) devUnlock();
  if (!devBox.hidden) devPanel(data);
}

/* códigos que o jogador resgata nas opções: dinheiro, carro ou os dois */
function devCodes(root, list) {
  root.textContent = '';
  make('h3', '', 'Códigos de resgate', root);
  const form = make('form', 'dev-code', null, root),
    field = (label, attrs, tag = 'input') => {
      const l = make('label', '', label, form);
      return Object.assign(make(tag, '', null, l), attrs);
    },
    code = field('Código (vazio: eu sorteio um)', { maxLength: 24, autocomplete: 'off', spellcheck: false, placeholder: 'NATAL2026' }),
    money = field('Dinheiro', { type: 'number', min: 0, max: 50000000, value: 50000 }),
    car = field('Carro', {}, 'select'),
    uses = field('Quantas pessoas podem usar', { type: 'number', min: 1, max: 100000, value: 10 }),
    days = field('Vale por quantos dias', { type: 'number', min: 1, max: 3650, value: 30 });
  make('option', '', 'Nenhum', car).value = '';
  for (const c of CARS) if (c.price) make('option', '', c.name, car).value = c.id;
  make('button', 'shop-btn', 'Criar código', form);
  const note = make('p', 'info', '', root);
  form.onsubmit = async (e) => {
    e.preventDefault();
    const text = code.value.replace(/\s/g, '').toUpperCase();
    if (text && !/^[A-Z0-9-]{4,24}$/.test(text)) return (note.textContent = 'Use de 4 a 24 letras sem acento, números ou hífen.');
    if (!(+money.value > 0) && !car.value) return (note.textContent = 'Escolha dinheiro, um carro ou os dois.');
    note.textContent = 'Criando...';
    try {
      devCodes(root, await devCall('dev_codes', { p_code: text, p_money: Math.round(+money.value), p_car: car.value || null, p_uses: Math.round(+uses.value), p_days: Math.round(+days.value) }));
    } catch (err) {
      note.textContent = /^HTTP/.test(err.message) ? 'Não deu. Talvez esse código já exista.' : 'Sem conexão.';
    }
  };
  for (const q of list) {
    const line = make('div', 'dev-row', null, root),
      name = (CARS.find((c) => c.id === q.car) || { name: q.car }).name;
    make('span', '', q.code + ' · ' + [q.money ? cashFmt(q.money) : '', q.car ? name : ''].filter(Boolean).join(' e ') + ' · ' + q.used + ' de ' + q.uses + ' usos · até ' + q.until + (q.over ? ' · encerrado' : ''), line);
    const b = make('button', '', 'Apagar', line);
    b.onclick = async () => {
      if (b.textContent !== 'Confirmar?') return (b.textContent = 'Confirmar?');
      try {
        devCodes(root, await devCall('dev_codes', { p_delete: q.code }));
      } catch (e) {
        b.textContent = 'Falhou';
      }
    };
  }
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
function devPanel(data) {
  const root = devFrame('Desenvolvedor');
  devControls(make('div', '', null, root), data);
  if (!data) return make('p', 'info', 'Estatísticas indisponíveis: sem conexão.', root);
  const n = (v) => Number(v).toLocaleString('pt-BR');
  make('h3', '', 'Estatísticas', root);
  const tiles = make('div', 'dev-tiles', null, root);
  for (const [label, value] of [
    ['Jogadores', n(data.players)],
    ['Jogadores hoje', n(data.players_today)],
    ['Jogadores em 7 dias', n(data.players_week)],
    ['Partidas', n(data.runs)],
    ['Partidas hoje', n(data.runs_today)],
    ['Jogando agora (aprox.)', n(data.active)],
    ['Tempo médio', clock(data.avg_time)],
    ['Maior fuga', clock(data.max_time)],
    ['Tempo total jogado', clock(data.total_time)],
    ['Pontuação média', n(data.avg_score)],
    ['Maior pontuação', n(data.max_score)],
    ['Viaturas destruídas', n(data.kills)],
  ]) {
    const t = make('div', '', null, tiles);
    make('b', '', value, t);
    t.append(label);
  }
  const bars = (title, rows, show) => {
    make('h3', '', title, root);
    if (!rows.length) make('p', 'info', 'Nada ainda.', root);
    const max = Math.max(1, ...rows.map((r) => r[1]));
    for (const r of rows) {
      const line = make('div', 'dev-row', null, root);
      line.style.setProperty('--part', (r[1] / max) * 100 + '%');
      make('span', '', r[0], line);
      make('b', '', show ? show(r) : n(r[1]), line);
    }
  };
  bars('Últimos 7 dias', data.days, (r) => n(r[1]) + ' partidas · ' + n(r[2]) + ' jogadores');
  bars(
    'Carros mais usados',
    data.cars.map(([id, v]) => [(CARS.find((c) => c.id === id) || { name: id }).name, v]),
  );
  bars('Como as partidas terminam', data.reasons);
  bars('Trapaças barradas', data.blocked);

  devFair(make('div', '', null, root), data.fair);
  devCodes(make('div', '', null, root), data.codes);
  make('h3', '', 'Últimas compras', root);
  if (!data.purchases.length) make('p', 'info', 'Nada ainda.', root);
  for (const q of data.purchases) {
    const line = make('div', 'dev-row', null, root);
    make('span', '', 'nº ' + q.id + ' · ' + q.at + ' · ' + q.player + ' (' + q.code + ') · ' + itemName(q.item), line);
    make('b', '', q.price ? cashFmt(q.price) : 'painel', line);
  }

  make('h3', '', 'Ranking', root);
  if (!data.scores.length) make('p', 'info', 'Nada ainda.', root);
  for (const s of [...data.scores, ...data.police.map((q) => ({ ...q, police: true }))]) {
    const line = make('div', 'dev-row', null, root);
    make('span', '', s.name + (s.police ? ' (polícia)' : ''), line);
    make('b', '', n(s.score), line);
    const del = make('button', '', 'Apagar', line);
    del.onclick = async () => {
      if (del.textContent === 'Apagar') return (del.textContent = 'Confirmar?');
      del.disabled = true;
      try {
        await (s.police ? devCall('dev_police', { p_delete: s.id }) : devCall('dev_delete_score', { p_id: s.id }));
        line.remove();
      } catch (e) {
        del.disabled = false;
        del.textContent = 'Falhou';
      }
    };
  }
  make('button', 'ghost', 'Sair do modo desenvolvedor', make('p', '', null, root)).onclick = async () => {
    await call('dev_logout', { p_key: dev.key }).catch(() => {});
    try {
      localStorage.removeItem('fuga-dev');
    } catch (e) {}
    location.replace(location.pathname);
  };
}

function devControls(root, data) {
  const redraw = () => {
    root.textContent = '';
    devControls(root, data);
  };
  const group = (title) => {
    make('h3', '', title, root);
    return make('div', 'dev-btns', null, root);
  };
  const add = (box, label, fn, on) => {
    make('button', 'shop-btn' + (on ? ' on' : ''), label, box).onclick = () => {
      fn();
      redraw();
    };
  };
  const garage = (fn) => () => {
    fn();
    persist();
    devCall('dev_wallet', { p_device: deviceId(), p_money: save.money, p_owned: save.owned }).catch(() => say('Sem conexão: não salvou'));
    if (state === 'menu') reset();
  };
  let box = group('Garagem · ' + cashFmt(save.money));
  add(box, '+ $ 100 mil', garage(() => (save.money += 1e5)));
  add(box, '+ $ 1 milhão', garage(() => (save.money += 1e6)));
  add(box, 'Zerar dinheiro', garage(() => (save.money = 0)));
  add(
    box,
    'Liberar todos os carros',
    garage(() => {
      for (const c of CARS) save.owned[c.id] = save.owned[c.id] || {};
    }),
  );
  if (state === 'menu') {
    add(box, 'Ver entrega do Dragão E9', () => {
      root.closest('#dev').hidden = true;
      save.owned.dragao = save.owned.dragao || {};
      save.car = 'dragao';
      showReveal();
    });
    if (save.owned.dragao)
      add(
        box,
        'Tirar Dragão E9',
        garage(() => {
          delete save.owned.dragao;
          if (save.car === 'dragao') save.car = 'classico';
        }),
      );
  }
  const level = (v) =>
    garage(() => {
      const c = CARS.find((c) => c.id === save.car);
      for (const [key] of UPS) save.owned[c.id][key] = v ? c.lim : 0;
    });
  add(box, 'Liberar visual e personagem', () => {
    save.items = Object.entries(LOOKS).flatMap(([kind, l]) => Object.keys(l.list).map((id) => kind + ':' + id));
    persist();
    save.body = Object.fromEntries(Object.keys(BODY).map((k) => [k, BODY[k].prices.length]));
    devCall('dev_items', { p_device: deviceId() }).catch(() => say('Sem conexão: não salvou'));
  });
  add(box, 'Melhorias no máximo', level(true));
  add(box, 'Tirar melhorias', level(false));

  box = group('Carro em uso');
  for (const c of CARS)
    add(
      box,
      c.name,
      garage(() => {
        save.owned[c.id] = save.owned[c.id] || {};
        save.car = c.id;
      }),
      save.car === c.id,
    );

  box = group('Trapaças');
  const flip = (k) => () => {
    dev[k] = !dev[k];
    if (dev[k] && state === 'play') {
      dev.cheated = true;
      playId = null;
    }
  };
  add(box, 'Imortal', flip('god'), dev.god);
  add(box, 'Gasolina infinita', flip('fuel'), dev.fuel);
  add(box, 'Sem polícia', flip('calm'), dev.calm);

  if (state !== 'play')
    return make('p', 'info', 'Durante a partida, abra o botão DEV para mudar tempo, região, polícia e itens.', root);
  const live = (fn) => () => {
    dev.cheated = true;
    playId = null;
    fn();
  };
  box = group('Partida · ' + clock(T));
  add(box, '+ 30 s', live(() => ((T += 30), (clock_ += 30))));
  add(box, '+ 2 min', live(() => (T += 120)));
  add(box, 'Destruir viaturas', live(() => [...cops, ...units].forEach((c) => (c.hp = 0))));
  add(box, 'Bloqueio na rodovia', live(spawnBlock));
  if (!foot && !policeMode()) add(box, 'Acabar a gasolina', live(() => (P.fuel = 0)));
  if (foot) add(box, 'Voltar ao carro', live(backToCar));
  add(box, 'Rampa na frente', live(() => spawnRamp(P.x + P.vx * 0.9, P.y + P.vy * 0.9, P.vy > 0 ? 1 : -1)));
  add(box, 'Chamar helicóptero', live(() => ((T = Math.max(T, 111)), (heliT = 0))));
  if (!policeMode()) {
    box = group('Força máxima (pula para a hora)');
    for (const [label, at] of [['3:40 Viaturas novas', 218], ['4:50 Night Stalkers', 288], ['5:40 Segurança privada', 340], ['7:00 Inteligência', 418], ['8:00 Força Aérea', 478], ['8:30 Astros 2020', 508], ['11:00 Tudo junto', 658]]) add(box, label, live(() => ((T = at), resetWar())));
    add(box, 'Neutralizar o carro', live(() => (foot || ((T = Math.max(T, WAR.stalkers)), war.ns.length || callStalkers(), (war.downAt = T), (P.hp = 0)))));
  }
  box = group('Região');
  BIOMES.forEach((b, i) => add(box, b.name, live(() => devTravel(i)), biomeAt(P.y) === i));
  if (!policeMode()) add(box, 'Havana', live(devHavana));
  if (!policeMode()) add(box, 'Túnel', live(() => trechoDev('tunel')));
  if (!policeMode()) add(box, 'Ponte', live(() => trechoDev('ponte')));
  box = group('Clima e hora');
  for (const [label, kind] of [['Chuva', 'chuva'], ['Neblina', 'neblina'], ['Nevasca', 'nevasca']]) add(box, label, live(() => (startWeather(kind, 60), (sky.hurry = T + 6))), sky.kind === kind);
  add(box, 'Céu limpo', live(() => ((sky.kind = ''), (sky.next = T + 60), (sky.hurry = T + 6))), !sky.kind);
  for (const [label, temp] of [['Calor de 38°', 38], ['Frio', 15]]) add(box, label, live(() => ((outside = { sky: 'limpo', temp, at: performance.now() }), (sky.warm = false), (sky.melt = heat() * 0.5))));
  add(box, 'Noite', live(() => ((sky.sunset = T), (sky.sunrise = T + 110), (sky.hurry = T + 6))), sky.dark > 0.5);
  add(box, 'Dia', live(() => ((sky.sunset = T + 90), (sky.sunrise = T + 190), (sky.hurry = T + 6))), sky.dark <= 0.5);
  box = group('Chamar polícia');
  for (const t of TYPES)
    add(
      box,
      t.name,
      live(() => {
        spawnCop(t);
      }),
    );
  box = group('Soltar item na frente');
  const names = { G: 'Gasolina', $: 'Malote', N: 'Nitro', E: 'Escudo', '+': 'Reparo', P: 'Pulso', O: 'Óleo', S: 'Spikes (polícia)', B: 'Bloqueio (polícia)', R: 'Reforço (polícia)' };
  for (const k in ITEMS)
    add(box, names[k] || k, live(() => boxes.push({ x: P.x + P.vx * 0.6, y: P.y + P.vy * 0.6, k })));
}

/* deixa o carro na rodovia, pouco antes da próxima Havana */
function devHavana() {
  let t = null;
  for (let y = P.y - 300; !t || t.south > P.y - 300; y -= 500) t = townAt(y, 0);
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
  let n = Math.floor(-P.y / SPAN) + 1;
  while (((n % 4) + 4) % 4 !== i) n++;
  devMove(-(n * SPAN + 60));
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

const devRoute = () => {
  if (location.hash !== '#dev') return;
  history.replaceState(null, '', location.pathname);
  devOpen();
};
addEventListener('hashchange', devRoute);
addEventListener('load', async () => {
  try {
    dev.key = localStorage.getItem('fuga-dev') || '';
  } catch (e) {}
  if (location.hash === '#dev') return devRoute();
  if (!dev.key) return;
  /* versão antiga guardava a senha: troca pela chave de sessão e apaga a senha */
  if (!/^[0-9a-f]{64}$/.test(dev.key))
    await devEnter(dev.key).catch((e) => {
      if (/^HTTP 4/.test(e.message)) localStorage.removeItem('fuga-dev');
    });
  try {
    await devCall('dev_stats');
    devUnlock();
  } catch (e) {}
});
