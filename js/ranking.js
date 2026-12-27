/* ---------- ranking ---------- */
let pending = null; // resultado da última partida, ainda não salvo

const rankKey = (m) => (m === 'policia' ? 'fuga-rank-policia' : 'fuga-rank');
function localScores(m = gameMode) {
  try {
    const list = JSON.parse(localStorage.getItem(rankKey(m)));
    return Array.isArray(list) ? list : [];
  } catch (e) {
    return [];
  }
}

/* um lugar por apelido: fica só o melhor resultado de cada um */
function bestPerName(list) {
  const seen = new Set();
  return [...list]
    .sort((a, b) => b.score - a.score)
    .filter((row) => {
      const key = String(row.name).toLowerCase();
      return !seen.has(key) && seen.add(key);
    })
    .slice(0, 20);
}

async function api(path, options = {}) {
  const res = await fetch(RANKING.url + '/rest/v1/' + path, {
    signal: AbortSignal.timeout(9000),
    ...options,
    headers: { apikey: RANKING.key, 'Content-Type': 'application/json', ...options.headers },
  });
  if (!res.ok) {
    const why = await res.json().catch(() => null);
    throw new Error('HTTP ' + res.status + ' ' + ((why && why.message) || ''));
  }
  return res;
}

let rankMode = 'fuga';
async function showRanking(m) {
  rankMode = m;
  for (const b of $('rankTabs').children) b.setAttribute('aria-selected', String(b.dataset.mode === m));
  const list = $('rankList'),
    status = $('rankStatus');
  $('rank').hidden = false;
  list.textContent = '';
  status.textContent = 'Carregando...';
  let rows = bestPerName(localScores(m)),
    note;
  try {
    rows = await (await api((m === 'policia' ? 'scores_police' : 'scores') + '?select=name,score&order=score.desc&limit=20')).json();
    note = 'Ranking global.';
  } catch (e) {
    note = 'Sem conexão com o ranking global. Mostrando o deste aparelho.';
  }
  if (rankMode !== m) return; // trocou de aba enquanto carregava
  list.textContent = '';
  for (const row of rows.slice(0, 20)) {
    const li = document.createElement('li'),
      name = document.createElement('span'),
      points = document.createElement('b');
    name.textContent = row.name;
    points.textContent = Number(row.score).toLocaleString('pt-BR');
    li.append(name, points);
    list.append(li);
  }
  if (save.troll) {
    const li = document.createElement('li');
    li.textContent = '🤡 Você: último lugar. Trapaça não conta.';
    list.append(li);
  }
  status.textContent = rows.length ? note : 'Nenhuma pontuação ainda. ' + note;
}

function keepLocal(name, score) {
  try {
    localStorage.setItem(rankKey(gameMode), JSON.stringify(bestPerName([...localScores(), { name, score }])));
  } catch (e) {}
}
function savedName() {
  try {
    return localStorage.getItem('fuga-name') || '';
  } catch (e) {
    return '';
  }
}
function dropName() {
  try {
    localStorage.removeItem('fuga-name');
  } catch (e) {}
}
/* só oferece o ranking global quando o servidor confirmou a partida */
async function offerScore(value, done, id, record) {
  pending = null;
  $('saveScore').hidden = true;
  $('saveMsg').textContent = value > 0 ? 'Conferindo a partida...' : '';
  const r = await done;
  if (done !== playDone) return; // já começou outra fuga
  $('saveMsg').textContent = '';
  if (value <= 0 || !r || r.test) return;
  if (save.troll) return ($('saveMsg').textContent = 'Trapaça não entra no ranking. Se foi engano, fale com o dono do jogo.');
  if (r.gone) return ($('saveMsg').textContent = 'Esta partida já tinha sido entregue.');
  if (r.ok) {
    if (r.held > 0) $('sCash').textContent = (earned > r.held ? cashFmt(earned - r.held) + ' + ' : '') + cashFmt(r.held) + ' em conferência';
    const run = { score: value, id: await id };
    if (done !== playDone) return;
    pending = run;
    $('playerName').value = savedName();
    /* recorde novo de quem já tem apelido vai direto para o ranking */
    if (record && savedName()) sendScore(savedName());
    else $('saveScore').hidden = false;
    return;
  }
  $('sCash').textContent = 'não contou';
  if (!r.offline) return ($('saveMsg').textContent = 'Esta partida não passou na conferência do servidor.');
  pending = { score: value, offline: true };
  if (savedName()) return sendScore(savedName());
  $('saveMsg').textContent = 'Sem internet. Coloque seu apelido para entrar no ranking quando ela voltar.';
  $('playerName').value = '';
  $('saveScore').hidden = false;
}

async function sendScore(name) {
  const run = pending;
  if (!run || !name) return;
  pending = null;
  $('saveScore').hidden = true;
  keepLocal(name, run.score);
  try {
    localStorage.setItem('fuga-name', name);
  } catch (e) {}
  const done = playDone,
    tell = (text) => done === playDone && ($('saveMsg').textContent = text);
  if (run.offline) return tell('Partida guardada. Ela entra no ranking global, como ' + name + ', quando a internet voltar. O dinheiro não conta.');
  tell('Enviando ao ranking...');
  try {
    const r = await call('rank_run', { p_id: run.id, p_name: name });
    tell(
      r === 'analise'
        ? 'Que partida! O top 3 passa por uma conferência rápida antes de aparecer no ranking.'
        : 'No ranking como ' + name + '. Vale o melhor resultado de cada apelido.',
    );
  } catch (e) {
    const taken = /apelido/.test(e.message);
    if (taken) dropName();
    tell(taken ? 'Esse apelido já é de outro jogador ou não é válido. Escolha outro.' : 'Não consegui enviar ao ranking global. Toque em Salvar para tentar de novo.');
    if (done !== playDone) return; // já começou outra fuga
    pending = run;
    $('saveScore').hidden = false;
  }
}
function saveScore(event) {
  event.preventDefault();
  sendScore($('playerName').value.trim().slice(0, 16));
}

$('saveScore').addEventListener('submit', saveScore);
$('closeRank').onclick = () => ($('rank').hidden = true);
for (const b of document.querySelectorAll('.openRank')) b.onclick = () => showRanking(gameMode);
for (const b of $('rankTabs').children) b.onclick = () => showRanking(b.dataset.mode);
