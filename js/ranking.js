/* ---------- ranking ---------- */
const online = () => Boolean(RANKING.url && RANKING.key);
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
    ...options,
    headers: { apikey: RANKING.key, 'Content-Type': 'application/json', ...options.headers },
  });
  if (!res.ok) throw new Error('HTTP ' + res.status);
  return res;
}

const rpc = (name, body) => api('rpc/' + name, { method: 'POST', body: JSON.stringify(body) });
let currentRun = Promise.resolve(null); // código da partida, emitido pelo servidor
function startRun() {
  currentRun = online()
    ? rpc('start_run', {})
        .then((r) => r.json())
        .catch(() => null)
    : Promise.resolve(null);
}

async function showRanking() {
  const list = $('rankList'),
    status = $('rankStatus');
  $('rank').hidden = false;
  list.textContent = '';
  status.textContent = 'Carregando...';
  let rows = bestPerName(localScores()),
    note = 'Somente neste aparelho.';
  if (online()) {
    try {
      rows = await (await api('scores?select=name,score&order=score.desc&limit=20')).json();
      note = 'Ranking global.';
    } catch (e) {
      note = 'Sem conexão com o ranking global. Mostrando o deste aparelho.';
    }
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

function offerScore(value, seconds) {
  pending = value > 0 ? { score: value, duration: Math.floor(seconds), run: currentRun } : null;
  $('saveScore').hidden = !pending;
  $('saveMsg').textContent = '';
  try {
    $('playerName').value = localStorage.getItem('fuga-name') || '';
  } catch (e) {}
}

async function saveScore(event) {
  event.preventDefault();
  const name = $('playerName').value.trim().slice(0, 16);
  if (!pending || !name) return;
  const { score, duration, run } = pending;
  pending = null;
  $('saveScore').hidden = true;
  const list = bestPerName([...localScores(), { name, score }]);
  try {
    localStorage.setItem('fuga-name', name);
    localStorage.setItem('fuga-rank', JSON.stringify(list));
  } catch (e) {}
  $('saveMsg').textContent = 'Pontuação salva.';
  if (!online()) return;
  try {
    const id = await run;
    if (!id) throw new Error('partida sem código do servidor');
    await rpc('submit_score', { p_run: id, p_name: name, p_score: score, p_duration: duration });
    $('saveMsg').textContent = 'Enviada. O ranking guarda o melhor resultado de cada apelido.';
  } catch (e) {
    $('saveMsg').textContent = 'Salva só no aparelho: o ranking global não aceitou ou está fora do ar.';
  }
}

$('saveScore').addEventListener('submit', saveScore);
$('closeRank').onclick = () => ($('rank').hidden = true);
for (const b of document.querySelectorAll('.openRank')) b.onclick = showRanking;
