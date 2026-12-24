/* ---------- desenho ---------- */
const burnt = new Map();
function charred(sp) {
  let c = burnt.get(sp);
  if (!c) {
    c = document.createElement('canvas');
    c.width = sp.width;
    c.height = sp.height;
    const x = c.getContext('2d');
    x.drawImage(sp, 0, 0);
    x.globalCompositeOperation = 'source-atop';
    x.fillStyle = '#000000bb';
    x.fillRect(0, 0, c.width, c.height);
    burnt.set(sp, c);
  }
  return c;
}
function img(s, x, y, a, sc = 1) {
  if (a) {
    g.save();
    g.translate(x, y);
    g.rotate(a);
    g.drawImage(s, (-s.w * sc) / 2, (-s.h * sc) / 2, s.w * sc, s.h * sc);
    g.restore();
  } else g.drawImage(s, x - (s.w * sc) / 2, y - (s.h * sc) / 2, s.w * sc, s.h * sc);
}
function drawCar(c, sp, k, now) {
  const x = lerp(c.px, c.x, k),
    y = lerp(c.py, c.y, k),
    a = c.pa + wrap(c.a - c.pa) * k,
    l = c.l,
    w = c.w;
  g.save();
  g.translate(x, y);
  g.fillStyle = '#0004';
  g.save();
  g.translate(5, 8);
  g.rotate(a);
  g.beginPath();
  g.roundRect(-l / 2, -w / 2, l, w, 8);
  g.fill();
  g.restore();
  g.rotate(a);
  /* rodas: as dianteiras viram */
  g.fillStyle = '#07080a';
  for (const s of [-1, 1]) {
    g.fillRect(-l * 0.36, (s * w) / 2 - 3.5, 11, 7);
    g.save();
    g.translate(l * 0.3, (s * w) / 2);
    g.rotate(c.steer * 0.5);
    g.fillRect(-5.5, -3.5, 11, 7);
    g.restore();
  }
  g.drawImage(sp, -sp.w / 2, -sp.h / 2, sp.w, sp.h);
  const dmg = 1 - clamp(c.hp / c.max, 0, 1);
  if (dmg > 0.15) {
    g.strokeStyle = '#0b0d10';
    g.lineWidth = 1.6;
    g.fillStyle = '#0b0d1099';
    for (let i = 0; i < Math.ceil(dmg * 6); i++) {
      const u = (hash(i, 3) - 0.5) * l * 0.85,
        v = (hash(i, 7) - 0.5) * w * 0.85;
      g.beginPath();
      g.moveTo(u, v);
      g.lineTo(u + 6, v + 3);
      g.lineTo(u + 2, v + 6);
      g.lineTo(u + 9, v + 8);
      g.stroke();
      if (dmg > 0.5) {
        g.beginPath();
        g.arc(u, v, 3.5, 0, TAU);
        g.fill();
      }
    }
  }
  if (c.flash > 0) {
    g.globalCompositeOperation = 'lighter';
    g.globalAlpha = 0.55;
    g.drawImage(sp, -sp.w / 2, -sp.h / 2, sp.w, sp.h);
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'source-over';
  }
  if (c !== P) {
    const f = ((now / 130) | 0) % 2;
    g.fillStyle = f ? '#ff5348' : '#7a1f1b';
    g.fillRect(-5, -w / 2 + 4, 6, w / 2 - 4);
    g.fillStyle = f ? '#163c7a' : '#54a0ff';
    g.fillRect(-5, 0, 6, w / 2 - 4);
    g.globalCompositeOperation = 'lighter';
    g.drawImage(f ? GLOW.r : GLOW.b, -42, (f ? -w / 3 : w / 3) - 40, 80, 80);
    g.globalCompositeOperation = 'source-over';
  }
  g.restore();
  if (c.stun > 0) {
    g.strokeStyle = '#ffe66d';
    g.lineWidth = 3;
    g.beginPath();
    g.arc(x, y, l * 0.65, now / 100, now / 100 + 4);
    g.stroke();
  }
  if (c.aim > 0) aimLine(c, x, y, now);
}
function aimLine(c, x, y, now) {
  const ang = Math.atan2(P.y - y, P.x - x);
  g.strokeStyle = '#ff3b30';
  g.lineWidth = 2.5;
  g.globalAlpha = 0.4 + 0.6 * clamp(1 - c.aim / 0.6, 0, 1);
  g.setLineDash([12, 9]);
  g.beginPath();
  g.moveTo(x + Math.cos(ang) * 30, y + Math.sin(ang) * 30);
  g.lineTo(P.x, P.y);
  g.stroke();
  g.setLineDash([]);
  g.globalAlpha = 1;
  g.fillStyle = '#ff3b30';
  g.font = '24px Impact,"Arial Black",sans-serif';
  g.textAlign = 'center';
  g.fillText('!', x, y - 34);
}
function drawHeli(now) {
  const h = heli;
  g.save();
  g.translate(h.x + 45, h.y + 60);
  g.rotate(h.a);
  g.fillStyle = '#0004';
  g.fillRect(-55, -5, 75, 10);
  g.beginPath();
  g.ellipse(0, 0, 28, 16, 0, 0, TAU);
  g.fill();
  g.restore();
  g.save();
  g.translate(h.x, h.y);
  g.rotate(h.a);
  rr(g, -60, -4, 45, 8, 3, '#1d2b4f');
  rr(g, -64, -14, 8, 28, 3, '#f4f5f7');
  g.fillStyle = '#14171d';
  g.fillRect(-16, -24, 34, 4);
  g.fillRect(-16, 20, 34, 4);
  g.fillStyle = '#24386e';
  g.beginPath();
  g.ellipse(0, 0, 30, 17, 0, 0, TAU);
  g.fill();
  g.fillStyle = '#8fc0ea';
  g.beginPath();
  g.ellipse(17, 0, 10, 11, 0, 0, TAU);
  g.fill();
  g.rotate(now / 45);
  g.fillStyle = '#e6ebf2aa';
  g.fillRect(-58, -2.5, 116, 5);
  g.fillRect(-2.5, -58, 5, 116);
  g.restore();
  if (h.aim > 0) aimLine(h, h.x, h.y, now);
}
const hudCache = {};
function set(id, v, fn) {
  if (hudCache[id] !== v) {
    hudCache[id] = v;
    fn($(id), v);
  }
}
const txt = (e, v) => (e.textContent = v);
function draw(k, fd, now) {
  const px = lerp(P.px, P.x, k),
    py = lerp(P.py, P.y, k);
  const s = 1 - Math.exp(-7 * fd);
  lookX += (P.vx * 0.17 - lookX) * s;
  lookY += (P.vy * 0.17 - lookY) * s;
  zoom += (baseZ * (1 - clamp((Math.hypot(P.vx, P.vy) - 250) / 2600, 0, 0.14)) - zoom) * s;
  camX = px + lookX;
  camY = py + lookY;
  const pal = palette(camY),
    Z = zoom;
  g.setTransform(D, 0, 0, D, 0, 0);
  g.fillStyle = pal.ground;
  g.fillRect(0, 0, W, H);
  g.translate(W / 2 + (shake > 0.3 ? rnd(-shake, shake) : 0), H / 2 + (shake > 0.3 ? rnd(-shake, shake) : 0));
  g.scale(Z, Z);
  g.translate(-camX, -camY);
  const hw = W / Z / 2 + 70,
    hh = H / Z / 2 + 70;
  const [ba, bb, bt] = blend(camY),
    vx0 = camX - hw - 40,
    vy0 = camY - hh - 40,
    vw = hw * 2 + 80,
    vh = hh * 2 + 80;
  g.fillStyle = GROUND[ba];
  g.fillRect(vx0, vy0, vw, vh);
  if (bt) {
    g.globalAlpha = bt;
    g.fillStyle = GROUND[bb];
    g.fillRect(vx0, vy0, vw, vh);
    g.globalAlpha = 1;
  }
  for (let ix = Math.floor((camX - hw) / 85); ix <= (camX + hw) / 85; ix++)
    for (let iy = Math.floor((camY - hh) / 85); iy <= (camY + hh) / 85; iy++) {
      const n = hash(ix, iy);
      if (n < 0.35) continue;
      const x = ix * 85 + hash(iy, ix) * 70,
        y = iy * 85 + n * 70;
      if (Math.abs(x - roadX(y)) < ROAD / 2 + 40) continue;
      const d = DECO[biomeAt(y)][((n * 97) % 3) | 0];
      g.drawImage(d, x - d.w / 2, y - d.h / 2, d.w, d.h);
    }
  const y0 = Math.floor((camY - hh) / 80) * 80,
    y1 = camY + hh + 80;
  const line = (off, w, col) => {
    g.strokeStyle = col;
    g.lineWidth = w;
    g.beginPath();
    for (let y = y0; y <= y1; y += 40) g.lineTo(roadX(y) + off, y);
    g.stroke();
  };
  line(0, ROAD + 50, '#0000002e');
  line(0, ROAD + 38, pal.edge);
  line(0, ROAD, ASPHALT[ba]);
  if (bt) {
    g.globalAlpha = bt;
    line(0, ROAD, ASPHALT[bb]);
    g.globalAlpha = 1;
  }
  /* zebras nas bordas */
  for (const [col, par] of [
    ['#e8473d', 0],
    ['#f4efe2', 1],
  ]) {
    g.strokeStyle = col;
    g.lineWidth = 9;
    g.beginPath();
    for (let y = y0 - 80; y <= y1; y += 40)
      if ((((y / 40) % 2) + 2) % 2 === par)
        for (const o of [-ROAD / 2 - 5, ROAD / 2 + 5]) {
          g.moveTo(roadX(y) + o, y);
          g.lineTo(roadX(y + 40) + o, y + 40);
        }
    g.stroke();
  }
  line(-ROAD / 2 + 12, 5, '#f4efe2');
  line(ROAD / 2 - 12, 5, '#f4efe2');
  line(-5, 4, '#ffb224');
  line(5, 4, '#ffb224');
  g.strokeStyle = '#f4efe2bb';
  g.lineWidth = 5;
  g.beginPath();
  for (let y = y0; y <= y1; y += 80)
    for (const o of [-ROAD / 4, ROAD / 4]) {
      g.moveTo(roadX(y) + o, y);
      g.lineTo(roadX(y + 38) + o, y + 38);
    }
  g.stroke();
  g.lineCap = 'round';
  g.strokeStyle = '#0b0d1166';
  g.lineWidth = 5;
  g.beginPath();
  for (const q of skids) {
    g.moveTo(q.x, q.y);
    g.lineTo(q.x + q.dx, q.y + q.dy);
  }
  g.stroke();
  g.lineCap = 'butt';
  for (const o of oils) {
    g.globalAlpha = Math.min(0.85, o.life);
    circ(g, o.x, o.y, 17, '#07080a');
  }
  g.globalAlpha = 1;
  for (const q of strips) {
    g.fillStyle = '#14171d';
    g.fillRect(q.x - q.len / 2, q.y - 5, q.len, 10);
    g.fillStyle = '#e6ebf2';
    g.beginPath();
    for (let x = q.x - q.len / 2 + 4; x < q.x + q.len / 2 - 6; x += 12) {
      g.moveTo(x, q.y);
      g.lineTo(x + 4, q.y - 12);
      g.lineTo(x + 8, q.y);
      g.moveTo(x, q.y);
      g.lineTo(x + 4, q.y + 12);
      g.lineTo(x + 8, q.y);
    }
    g.fill();
    g.fillStyle = '#ffb224';
    g.fillRect(q.x - q.len / 2 - 8, q.y - 8, 8, 16);
    g.fillRect(q.x + q.len / 2, q.y - 8, 8, 16);
  }
  for (const o of boxes) {
    const bob = 1 + Math.sin(now / 180) * 0.09;
    g.globalCompositeOperation = 'lighter';
    img(GLOW.h, o.x, o.y, 0, bob * 1.1);
    g.globalCompositeOperation = 'source-over';
    g.strokeStyle = ITEMS[o.k];
    g.lineWidth = 3;
    g.beginPath();
    g.arc(o.x, o.y, 32 + Math.sin(now / 180) * 4, 0, TAU);
    g.stroke();
    img(boxSprite[o.k], o.x, o.y, Math.sin(now / 400) * 0.2, bob);
  }
  for (const w of wrecks) {
    g.save();
    g.translate(w.x, w.y);
    g.globalAlpha = Math.min(1, w.life);
    circ(g, 0, 0, 30, '#0005');
    g.rotate(w.a);
    g.drawImage(charred(w.sp), -w.sp.w / 2, -w.sp.h / 2, w.sp.w, w.sp.h);
    g.restore();
  }
  for (const c of units) drawCar(c, c.t.sp, k, now);
  for (const c of cops) drawCar(c, c.t.sp, k, now);
  if (state !== 'over' || P.hp > 0) drawCar(P, P.sp, k, now);
  if (P.shield > 0) {
    g.strokeStyle = '#b07cff';
    g.lineWidth = 4;
    g.globalAlpha = P.shield < 1.5 && ((now / 100) | 0) % 2 ? 0.3 : 0.9;
    g.beginPath();
    g.arc(px, py, 37, 0, TAU);
    g.stroke();
    g.globalAlpha = 1;
  }
  const vis = [];
  for (let i = Math.floor((camY - hh) / 150) - 2; i <= (camY + hh) / 150 + 1; i++)
    for (const o of cell(i))
      if (Math.abs(o.x - camX) < hw + 40) {
        o.d = (o.x - camX) ** 2 + (o.y - camY) ** 2;
        vis.push(o);
      }
  vis.sort((a, b) => b.d - a.d);
  for (const o of vis) prop3d(o);
  if (heli) drawHeli(now);
  g.lineWidth = 4;
  g.strokeStyle = '#ffe58a';
  g.beginPath();
  for (const q of shots) {
    g.moveTo(q.x, q.y);
    g.lineTo(q.x - q.vx * 0.025, q.y - q.vy * 0.025);
  }
  g.stroke();
  for (const p of parts) {
    const q = p.life / p.max;
    if (p.t === 0) {
      g.globalAlpha = q * 0.6;
      circ(g, p.x, p.y, p.r * (2 - q), p.col);
    } else if (p.t === 2) {
      g.globalAlpha = Math.min(1, q * 2);
      g.save();
      g.translate(p.x, p.y);
      g.rotate(p.a);
      g.fillStyle = p.col;
      g.fillRect(-p.r / 2, -p.r / 4, p.r, p.r / 2 + 1);
      g.restore();
    } else if (p.t === 4) {
      g.globalAlpha = q;
      g.strokeStyle = p.col;
      g.lineWidth = 2 + q * 10;
      g.beginPath();
      g.arc(p.x, p.y, p.r * (1 - q) + 8, 0, TAU);
      g.stroke();
    }
  }
  g.globalAlpha = 1;
  g.globalCompositeOperation = 'lighter';
  for (const p of parts) {
    const q = p.life / p.max;
    if (p.t === 3) {
      g.globalAlpha = q;
      g.drawImage(q > 0.6 ? GLOW.f : GLOW.o, p.x - p.r, p.y - p.r, p.r * 2, p.r * 2);
    } else if (p.t === 1) {
      g.globalAlpha = q;
      g.strokeStyle = p.col;
      g.lineWidth = p.r;
      g.beginPath();
      g.moveTo(p.x, p.y);
      g.lineTo(p.x - p.vx * 0.04, p.y - p.vy * 0.04);
      g.stroke();
    }
  }
  g.globalAlpha = 1;
  g.globalCompositeOperation = 'source-over';
  if (pulse > 0) {
    g.strokeStyle = '#ffb224';
    g.lineWidth = pulse * 22;
    g.beginPath();
    g.arc(px, py, (0.5 - pulse) * 1040, 0, TAU);
    g.stroke();
  }
  if (pal.dark > 0) {
    g.fillStyle = `rgba(4,8,30,${pal.dark})`;
    g.fillRect(camX - hw - 40, camY - hh - 40, hw * 2 + 80, hh * 2 + 80);
    g.globalCompositeOperation = 'lighter';
    g.globalAlpha = pal.dark * 1.6;
    for (const c of [P, ...cops]) {
      const f = Math.cos(c.a),
        h = Math.sin(c.a);
      img(GLOW.h, c.x + f * 75, c.y + h * 75, 0, 1);
      img(GLOW.h, c.x + f * 150, c.y + h * 150, 0, 1.5);
    }
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'source-over';
  }
  g.setTransform(D, 0, 0, D, 0, 0);
  const wb = biomeAt(camY);
  if (season) season.sky(now);
  else if (wb === 3 || wb === 1) {
    g.fillStyle = wb === 3 ? '#ffffffcc' : '#b9d86a99';
    for (let i = 0; i < (wb === 3 ? 60 : 18); i++) {
      const sp = 20 + hash(i, 7) * 60,
        x = (((hash(i, 1) * W + Math.sin(now / 900 + i) * 25 - camX * 0.3) % W) + W) % W,
        y = (((hash(i, 2) * H + (now * sp) / 1000 - camY * 0.3) % H) + H) % H,
        q = 1.5 + hash(i, 3) * 2.5;
      g.fillRect(x, y, q, q);
    }
  }
  if (P.nitro > 0) {
    g.strokeStyle = '#ffffff66';
    g.lineWidth = 2;
    g.beginPath();
    for (let i = 0; i < 22; i++) {
      const x = hash(i, 4) * W,
        y = (hash(i, 5) * H + now * 1.6) % H;
      g.moveTo(x, y);
      g.lineTo(x, y + 30 + hash(i, 6) * 40);
    }
    g.stroke();
  }
  g.drawImage(vignette, 0, 0, W, H);
  /* indicadores na borda: viaturas e a caixa mais próxima */
  /* setas num anel em volta do carro, para não ficarem sob os controles */
  const cx = (px - camX) * Z + W / 2,
    cy = (py - camY) * Z + H / 2,
    rx = W * 0.4,
    ry = Math.min(H * 0.3, W * 0.62);
  const arrow = (wx, wy, col, label) => {
    const x = (wx - camX) * Z + W / 2,
      y = (wy - camY) * Z + H / 2;
    if (x > 0 && x < W && y > 0 && y < H) return;
    const a = Math.atan2(y - cy, x - cx),
      near = clamp(1 - (Math.hypot(wx - px, wy - py) - 500) / 1200, 0, 1);
    g.save();
    g.translate(clamp(cx + Math.cos(a) * rx, 20, W - 20), clamp(cy + Math.sin(a) * ry, 110, H - 20));
    if (label) {
      circ(g, 0, 0, 14, '#10141d');
      circ(g, 0, 0, 11, col);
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
  if (ng && P.fuel < 50) arrow(ng.x, ng.y, ITEMS.G, '⛽');
  if (flash > 0) {
    g.fillStyle = `rgba(255,220,150,${flash * 2})`;
    g.fillRect(0, 0, W, H);
  }

  set('score', Math.floor(score), txt);
  set('money', cashFmt(save.money), txt);
  set('time', Math.floor(T / 60) + ':' + String(Math.floor(T % 60)).padStart(2, '0'), txt);
  set('stars', '★'.repeat(Math.min(5, 1 + Math.floor(T / 30))), txt);
  set('life', Math.ceil(clamp((P.hp / P.max) * 100, 0, 100)), (e, v) => {
    e.firstChild.style.transform = `scaleX(${v / 100})`;
    e.firstChild.style.background = v < 35 ? '#ff4438' : '#43d17a';
  });
  set('fuel', Math.ceil(P.fuel), (e, v) => {
    e.firstChild.style.transform = `scaleX(${v / 100})`;
    e.firstChild.style.background = v < 28 ? '#ff4438' : '#ffb224';
  });
  set('bust', Math.round(bust * 20) / 20, (e, v) => (e.firstChild.style.transform = `scaleX(${v})`));
  set(
    'fx',
    P.fuel <= 0
      ? 'Acabou a gasolina!'
      : P.fuel < 28 && bust <= 0.2
        ? 'Gasolina acabando!'
        : bust > 0.2
          ? 'ACELERA! Estão te prendendo'
          : P.flat > 0
            ? 'Pneu furado'
            : P.shield > 0
              ? 'Escudo ' + Math.ceil(P.shield) + 's'
              : P.nitro > 0
                ? 'Nitro'
                : '',
    txt,
  );
}
