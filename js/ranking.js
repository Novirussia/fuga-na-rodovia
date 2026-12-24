/* ---------- ranking ---------- */
let pending = null; // resultado da última partida, ainda não salvo

function localScores() {
  try {
    const list = JSON.parse(localStorage.getItem('fuga-rank'));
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
  if (!res.ok) throw new Error('HTTP ' + res.status);
  return res;
}

async function showRanking() {
  const list = $('rankList'),
    status = $('rankStatus');
  $('rank').hidden = false;
  list.textContent = '';
  status.textContent = 'Carregando...';
  let rows = bestPerName(localScores()),
    note;
  try {
    rows = await (await api('scores?select=name,score&order=score.desc&limit=20')).json();
    note = 'Ranking global.';
  } catch (e) {
    note = 'Sem conexão com o ranking global. Mostrando o deste aparelho.';
  }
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
  status.textContent = rows.length ? note : 'Nenhuma pontuação ainda. ' + note;
}

function keepLocal(name, score) {
  try {
    localStorage.setItem('fuga-rank', JSON.stringify(bestPerName([...localScores(), { name, score }])));
  } catch (e) {}
}
function savedName() {
  try {
    return localStorage.getItem('fuga-name') || '';
  } catch (e) {
    return '';
  }
}
/* só oferece o ranking global quando o servidor confirmou a partida */
async function offerScore(value, done, id) {
  pending = null;
  $('saveScore').hidden = true;
  $('saveMsg').textContent = value > 0 ? 'Conferindo a partida...' : '';
  const r = await done;
  if (done !== playDone) return; // já começou outra fuga
  $('saveMsg').textContent = '';
  if (value <= 0 || !r || r.test) return;
  if (r.ok) {
    pending = { score: value, id: await id };
    $('playerName').value = savedName();
    $('saveScore').hidden = false;
    return;
  }
  $('sCash').textContent = 'não contou';
  if (r.offline) keepLocal(savedName() || 'Você', value);
  $('saveMsg').textContent = r.offline
    ? 'Modo offline: a pontuação e o recorde ficaram neste aparelho. O ranking global e o dinheiro não contam.'
    : 'Esta partida não passou na conferência do servidor.';
}

async function saveScore(event) {
  event.preventDefault();
  const name = $('playerName').value.trim().slice(0, 16);
  if (!pending || !name) return;
  const { score, id } = pending;
  pending = null;
  $('saveScore').hidden = true;
  keepLocal(name, score);
  try {
    localStorage.setItem('fuga-name', name);
  } catch (e) {}
  $('saveMsg').textContent = 'Enviando...';
  try {
    await call('rank_run', { p_id: id, p_name: name });
    $('saveMsg').textContent = 'Enviada. O ranking guarda o melhor resultado de cada apelido.';
  } catch (e) {
    $('saveMsg').textContent = 'Salva só no aparelho: não consegui enviar ao ranking global.';
  }
}

$('saveScore').addEventListener('submit', saveScore);
$('closeRank').onclick = () => ($('rank').hidden = true);
for (const b of document.querySelectorAll('.openRank')) b.onclick = showRanking;
