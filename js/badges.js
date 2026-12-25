/* ---------- conquistas ----------
   Quem confere e paga é o servidor; esta lista só mostra */
const BADGES = [
  ['primeira', 'Primeira fuga', 'Termine uma partida', 'runs', 1, 500],
  ['recruta', 'Inimigo público', 'Destrua 50 viaturas no total', 'kills', 50, 3000],
  ['demolidor', 'Demolidor', 'Destrua 300 viaturas no total', 'kills', 300, 15000],
  ['furia', 'Fúria', 'Destrua 30 viaturas em uma fuga', 'best_kills', 30, 5000],
  ['tres', 'Difícil de pegar', 'Fuja por 3 minutos', 'best_time', 180, 8000],
  ['cinco', 'Lenda da rodovia', 'Fuja por 5 minutos', 'best_time', 300, 25000],
  ['dezmil', 'Dez mil', 'Faça 10.000 pontos em uma fuga', 'best_score', 10000, 8000],
  ['vinte', 'Fora do alcance', 'Faça 20.000 pontos em uma fuga', 'best_score', 20000, 20000],
  ['coletor', 'Colecionador', 'Pegue 200 caixas no total', 'boxes', 200, 5000],
  ['salto', 'Decolagem', 'Salte em uma rampa', 'jumps', 1, 1000],
  ['piloto', 'Piloto de voo', 'Salte em 40 rampas', 'jumps', 40, 12000],
  ['voo', 'Por cima da lei', 'Salte por cima de 5 bloqueios', 'flights', 5, 8000],
  ['garagem', 'Garagem cheia', 'Tenha 3 carros', 'cars', 3, 10000],
  ['estilo', 'Cheio de estilo', 'Compre 5 itens de visual', 'items', 5, 5000],
  ['algema', 'Primeira captura', 'Pegue um fugitivo no modo polícia', 'catches', 1, 2000],
  ['xerife', 'Xerife', 'Capture 40 fugitivos no total', 'catches', 40, 15000],
  ['linha', 'Linha dura', 'Capture 8 fugitivos em uma patrulha', 'best_catches', 8, 12000],
].map(([id, name, info, stat, goal, prize]) => ({ id, name, info, stat, goal, prize }));
const node = (tag, cls, text, parent) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  if (parent) parent.append(e);
  return e;
};
function renderBadges() {
  const list = $('badgeList'),
    has = new Set(save.badges);
  list.textContent = '';
  $('badgeCount').textContent = has.size + ' de ' + BADGES.length;
  for (const b of BADGES) {
    const done = has.has(b.id),
      now = Math.min(b.goal, Number(save.stats[b.stat]) || 0),
      show = (v) => (b.stat === 'best_time' ? Math.floor(v / 60) + ':' + String(v % 60).padStart(2, '0') : v.toLocaleString('pt-BR')),
      row = node('li', 'badge' + (done ? ' done' : ''), null, list);
    node('i', 'medal', done ? '★' : '', row);
    const text = node('div', '', null, row);
    node('b', '', b.name, text);
    node('span', '', b.info, text);
    if (!done) {
      const bar = node('div', 'progress', null, text);
      node('u', '', null, bar).style.width = (100 * now) / b.goal + '%';
      node('small', '', show(now) + ' de ' + show(b.goal), text);
    }
    node('em', '', (done ? '' : '+ ') + cashFmt(b.prize), row);
  }
}
/* aviso de conquista nova, um de cada vez */
const toasts = [];
function announce(ids) {
  for (const id of ids || []) {
    const b = BADGES.find((q) => q.id === id);
    if (b) toasts.push(b);
  }
  if ($('toast').hidden) nextToast();
}
function nextToast() {
  const b = toasts.shift(),
    t = $('toast');
  if (!b) return (t.hidden = true);
  t.textContent = '';
  node('i', 'medal', '★', t);
  const text = node('div', '', null, t);
  node('b', '', 'Conquista: ' + b.name, text);
  node('span', '', b.info + '  ·  + ' + cashFmt(b.prize), text);
  t.hidden = false;
  beep(784, 0.1);
  beep(1175, 0.18, 0.1);
  setTimeout(nextToast, 3200);
}
for (const b of document.querySelectorAll('.openBadges'))
  b.onclick = () => {
    renderBadges();
    $('badges').hidden = false;
  };
$('closeBadges').onclick = () => ($('badges').hidden = true);
