/* ---------- painel e indicadores ---------- */
const hudCache = {};
function set(id, v, fn) {
  if (hudCache[id] !== v) {
    hudCache[id] = v;
    fn($(id), v);
  }
}
const txt = (e, v) => (e.textContent = v);
/* com o galão na mão: seta preta grande até o carro. Fora da tela ela aponta a direção;
   com o carro à vista, fica pulando em cima dele */
function carArrow(c, me, px, py, rx, ry, now, { col = '#000', label = 'SEU CARRO', size = 1 } = {}) {
  const seen = onScreen(c.x, c.y, -30),
    a = seen ? Math.PI / 2 : Math.atan2((c.y - py) * 0.85, c.x - px),
    top = seen && project(c.x, 40, c.y),
    x = seen ? top.x : clamp(me.x + Math.cos(a) * rx * 0.8, 40, W - 40),
    y = seen ? Math.max(130, top.y - 30 - Math.abs(Math.sin(now / 170)) * 12) : clamp(me.y + Math.sin(a) * ry * 0.8, 150, H - 40),
    k = size * (seen ? 1 : 1 + Math.sin(now / 160) * 0.08);
  g.save();
  g.translate(x, y);
  g.save();
  g.rotate(a);
  g.scale(k, k);
  g.beginPath();
  for (const [u, v] of [[27, 0], [2, -21], [2, -9], [-22, -9], [-22, 9], [2, 9], [2, 21]]) g.lineTo(u, v);
  g.closePath();
  g.lineJoin = 'round';
  g.strokeStyle = '#fff';
  g.lineWidth = 6;
  g.stroke();
  g.fillStyle = col;
  g.fill();
  g.restore();
  g.font = '700 13px system-ui,sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.lineWidth = 4;
  g.strokeStyle = '#fff';
  g.fillStyle = '#000';
  const ly = seen || Math.sin(a) < 0 ? (seen ? -36 * size : 40 * size) : -40 * size;
  g.strokeText(label, 0, ly);
  g.fillText(label, 0, ly);
  g.restore();
}
/* setas, avisos de velocidade e painel, por cima da cena */
function drawHud(px, py, now) {
  g.setTransform(D, 0, 0, D, 0, 0);
  g.clearRect(0, 0, W, H);
  if (state === 'menu') return;
  if (!trechoRoof()) drawRain(now);
  drawGloriaHud();
  if (P.nitro > 0) {
    g.strokeStyle = '#ffffff55';
    g.lineWidth = 2;
    g.beginPath();
    for (let i = 0; i < 26; i++) {
      const a = hash(i, 4) * TAU,
        q = 0.55 + ((hash(i, 5) + now / 420) % 1) * 0.6,
        r = (Math.hypot(W, H) / 2) * q;
      g.moveTo(W / 2 + Math.cos(a) * r, H / 2 + Math.sin(a) * r);
      g.lineTo(W / 2 + Math.cos(a) * (r + 46), H / 2 + Math.sin(a) * (r + 46));
    }
    g.stroke();
  }
  /* setas num anel em volta do carro, para não ficarem sob os controles */
  const me = project(px, 0, py),
    rx = W * 0.4,
    ry = Math.min(H * 0.3, W * 0.62);
  const arrow = (wx, wy, col, label) => {
    if (arrest || onScreen(wx, wy)) return;
    const a = Math.atan2((wy - py) * 0.85, wx - px),
      near = clamp(1 - (Math.hypot(wx - px, wy - py) - 500) / 1200, 0, 1);
    g.save();
    g.translate(clamp(me.x + Math.cos(a) * rx, 20, W - 20), clamp(me.y + Math.sin(a) * ry, 110, H - 20));
    if (label) {
      const dot = (r, c) => {
        g.fillStyle = c;
        g.beginPath();
        g.arc(0, 0, r, 0, TAU);
        g.fill();
      };
      dot(14, '#10141d');
      dot(11, col);
      g.fillStyle = '#10141d';
      g.font = '13px Impact,"Arial Black",sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(label, 0, 1);
    } else {
      g.rotate(a);
      const q = 0.8 + near * 0.7 + (near > 0.6 ? Math.sin(now / 90) * 0.12 : 0);
      g.scale(q, q);
      g.beginPath();
      g.moveTo(13, 0);
      g.lineTo(-9, -11);
      g.lineTo(-3, 0);
      g.lineTo(-9, 11);
      g.closePath();
      g.fillStyle = col;
      g.strokeStyle = '#fff';
      g.lineWidth = 2;
      g.stroke();
      g.fill();
    }
    g.restore();
  };
  for (const c of cops) arrow(c.x, c.y, '#ff2d20');
  if (heli && heli.life > 0) arrow(heli.x, heli.y, '#3b8cff', 'H');
  if (war && state !== 'menu') {
    for (const h of war.ns) if (h.life > 0) arrow(h.x, h.y, '#9aa4b2', 'N');
    for (const m of war.missiles) if (m.lock) arrow(m.x, m.y, '#ff2d20', '!');
  }
  drawTownHud(arrow, px, py, now);
  drawEntrance(me, px, py, rx, ry, now);
  const wall = units.find((u) => u.block);
  if (wall && (wall.y - py) * P.vy > 0 && Math.hypot(wall.x - px, wall.y - py) < 1700) arrow(roadX(wall.y), wall.y, '#ff9a1f', '!');
  for (const c of runners) {
    if (c.caught) continue;
    arrow(c.x, c.y, '#4fd8ff');
    if (!onScreen(c.x, c.y)) continue;
    /* barra de resistência do fugitivo */
    const q = project(c.x, 46, c.y),
      left = clamp(c.hp / c.max, 0, 1);
    g.fillStyle = '#10141dcc';
    g.fillRect(q.x - 27, q.y - 5, 54, 10);
    g.fillStyle = left < 0.35 ? '#ff4438' : '#ffb224';
    g.fillRect(q.x - 25, q.y - 3, 50 * left, 6);
  }
  let nb,
    nd = 1e9,
    ng,
    gd = 1e9;
  for (const o of boxes) {
    const d = Math.hypot(o.x - px, o.y - py);
    if (o.k === 'G') {
      if (d < gd) {
        gd = d;
        ng = o;
      }
    } else if (d < nd) {
      nd = d;
      nb = o;
    }
  }
  if (nb) arrow(nb.x, nb.y, ITEMS[nb.k], nb.k);
  if (ng && P.fuel < 50) arrow(ng.x, ng.y, itemColor('G'), electric() ? '⚡' : '⛽');
  if (flash > 0) {
    g.fillStyle = `rgba(255,220,150,${flash * 2})`;
    g.fillRect(0, 0, W, H);
  }

  drawSlow();
  drawAim();
  drawGuardHud();
  drawWarNote(now);
  drawGhostNote(px, py);
  drawClown(px, py, now);
  set('score', Math.floor(score), txt);
  set('money', cashFmt(save.money + earned), txt);
  set('time', Math.floor(T / 60) + ':' + String(Math.floor(T % 60)).padStart(2, '0'), txt);
  if (policeMode()) {
    if (suspect && !suspect.held) {
      carArrow(suspect, me, px, py, rx, ry, now, { col: '#e8281c', label: 'SUSPEITO', size: 0.72 });
      if (suspect.gas && !suspect.gas.held) arrow(suspect.gas.x, suspect.gas.y, itemColor('G'), 'G');
    }
  } else if (foot && !arrest) {
    if (foot.can || foot.free) carArrow(foot.car, me, px, py, rx, ry, now);
    else for (const o of boxes) if (o.k === (foot.wreck ? '+' : 'G')) arrow(o.x, o.y, itemColor(o.k), foot.wreck ? '+' : electric() ? '⚡' : 'G');
  }
  const armedNow = Boolean(foot && !foot.cop && !arrest && (bodyLevel('arma') || hasSword() || boxer()));
  set('hpLabel', foot ? 'VIDA' : 'LATARIA', txt);
  set('bDrift', foot ? 'CORRER' : 'DRIFT', txt);
  set('bGiveUp', canSurrender() ? (!foot && P.giveUp ? 'CONTINUAR' : 'SE RENDER') : '', (e, v) => ((e.hidden = !v), v && (e.textContent = v)));
  set('bFire', mayShoot() ? (P.reloadT > 0 ? 'RECARGA' : 'ATIRAR\n' + (foot.mag ?? SERVICE.mag)) : onFootCop() ? (foot.volt > 0 ? 'TASER\n' + Math.ceil(foot.volt) + 's' : 'TASER') : armedNow ? (boxer() ? 'SOCO' : swordTurn() ? 'GOLPEAR' : P.reloadT > 0 ? 'RECARGA' : 'ATIRAR\n' + (foot.mag ?? Math.min(WEAPONS[bodyLevel('arma')].mag, foot.ammo)) + '/' + (foot.ammo - (foot.mag ?? Math.min(WEAPONS[bodyLevel('arma')].mag, foot.ammo)))) : '', (e, v) => {
    e.hidden = !v;
    e.textContent = v;
  });
  set('msg', onFootCop(), () => $('game').classList.toggle('patrol', onFootCop()));
  set('tools', onFootCop() && underFire(), (e, v) => $('game').classList.toggle('alert', v));
  set('game', Boolean(arrest), (e, v) => e.classList.toggle('arrest', v));
  updateRadio();
  drawTools();
  const cop = policeMode();
  set('stars', cop ? kills + (kills === 1 ? ' captura' : ' capturas') : '★'.repeat(Math.min(5, 1 + Math.floor(T / 30))), txt);
  set('tankLabel', cop ? 'TEMPO ' + Math.max(0, Math.ceil(clock_)) + 's' : foot ? 'FÔLEGO' : P.kind === 'dragao' ? 'BATERIA' : 'GASOLINA', txt);
  dragonButtons();
  townButtons();
  skillButton();
  coffeeButton();
  set('life', Math.ceil(clamp((P.hp / P.max) * 100, 0, 100)), (e, v) => {
    e.firstChild.style.transform = `scaleX(${v / 100})`;
    e.firstChild.style.background = v < 35 ? '#ff4438' : '#43d17a';
  });
  set('fuel', Math.ceil(cop ? clamp(clock_ / 0.6, 0, 100) : foot ? foot.breath * 100 : P.fuel), (e, v) => {
    e.firstChild.style.transform = `scaleX(${v / 100})`;
    e.firstChild.style.background = v < 28 ? '#ff4438' : '#ffb224';
  });
  set('bust', Math.round(bust * 20) / 20, (e, v) => (e.firstChild.style.transform = `scaleX(${v})`));
  set(
    'fx',
    P.fuel <= 0 && !foot
      ? (P.kind === 'dragao' ? 'Acabou a bateria!' : 'Acabou a gasolina!')
      : P.fuel < 28 && !foot && bust <= 0.2
        ? (electric() ? 'Bateria acabando!' : 'Gasolina acabando!')
        : bust > 0.2
          ? 'ACELERA! Estão te prendendo'
          : P.jam > 0
            ? 'Motor falhando'
          : P.flat > 0
            ? 'Pneu furado'
            : P.ghost > 0
              ? 'Fantasma ' + Math.ceil(P.ghost) + 's'
            : P.shield > 0
              ? 'Escudo ' + Math.ceil(P.shield) + 's'
              : P.nitro > 0
                ? 'Nitro'
                : '',
    txt,
  );
}
