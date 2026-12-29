/* ---------- Azulão: o carro do goleiro ----------
   Compacto retrô de aço com turbo, urubu na tampa e duas bandeiras. A frente aponta para +x */
const AZULAO = (() => {
  const BLUE = '#1757dc',
    STEEL = '#8f969f',
    CHROME = '#c9d0d9',
    BLACK = '#14171d',
    WHITE = '#f6f7f9',
    TAUS = (n) => Array.from({ length: n }, (_, i) => (i / n) * TAU),
    pw = (v, e) => Math.sign(v) * Math.abs(v) ** e,
    at = (list, v, c) => {
      if (v <= list[0][0]) return list[0][c];
      for (let i = 1; i < list.length; i++) if (v <= list[i][0]) return lerp(list[i - 1][c], list[i][c], (v - list[i - 1][0]) / (list[i][0] - list[i - 1][0]));
      return list[list.length - 1][c];
    },
    ring = (x, y, z, r, axis = 'x', n = 28) => [...TAUS(n), 0, TAU / n].map((a) => (axis === 'x' ? [x, y + Math.sin(a) * r, z + Math.cos(a) * r] : axis === 'y' ? [x + Math.cos(a) * r, y, z + Math.sin(a) * r] : [x + Math.cos(a) * r, y + Math.sin(a) * r, z]));

  /* --- figuras: bandeiras e emblema, desenhadas uma vez --- */
  const TEX = 1024;
  function drawArt() {
    const c = document.createElement('canvas');
    c.width = c.height = TEX;
    const x = c.getContext('2d'),
      disc = (a, b, r, f) => {
        x.fillStyle = f;
        x.beginPath();
        x.arc(a, b, r, 0, TAU);
        x.fill();
      },
      lozenge = (a, b, f) => {
        x.fillStyle = f;
        x.beginPath();
        x.moveTo(a, 179);
        x.lineTo(256, b);
        x.lineTo(512 - a, 179);
        x.lineTo(256, 358 - b);
        x.fill();
      },
      field = () => {
        x.fillStyle = '#009b3a';
        x.fillRect(0, 0, 512, 358);
      };
    /* República */
    x.save();
    field();
    lozenge(36, 28, '#fedf00');
    disc(256, 179, 88, '#002776');
    x.save();
    x.beginPath();
    x.arc(256, 179, 88, 0, TAU);
    x.clip();
    x.strokeStyle = '#fff';
    x.lineWidth = 21;
    x.beginPath();
    x.arc(216, 358, 206, 0, TAU);
    x.stroke();
    x.fillStyle = '#009b3a';
    x.font = 'bold 13px sans-serif';
    x.textAlign = 'center';
    x.translate(216, 358);
    [...'ORDEM E PROGRESSO'].forEach((q, i) => {
      x.save();
      x.rotate(-0.27 + i * 0.056);
      x.fillText(q, 0, -201);
      x.restore();
    });
    x.restore();
    for (const [a, b, r] of [[300, 138, 3], [206, 196, 4], [226, 214, 3], [252, 206, 4], [256, 228, 3], [270, 240, 4], [238, 236, 3], [290, 218, 4], [310, 206, 3], [300, 232, 3], [218, 232, 2.5], [256, 252, 3]]) disc(a, b, r, '#fff');
    x.restore();
    /* Império */
    x.save();
    x.translate(512, 0);
    field();
    lozenge(0, 0, '#fedf00');
    x.lineWidth = 7;
    for (const s of [-1, 1]) {
      x.strokeStyle = '#12612f';
      x.beginPath();
      x.moveTo(256, 282);
      x.quadraticCurveTo(256 + s * 92, 250, 256 + s * 76, 128);
      x.stroke();
      for (let i = 0; i < 8; i++) {
        const t = i / 8,
          a = 256 + s * (20 + 66 * Math.sin(t * 1.9)),
          b = 276 - t * 142;
        x.fillStyle = i % 2 ? '#0b7a35' : '#12612f';
        x.beginPath();
        x.ellipse(a, b, 13, 6, s * (i % 2 ? 0.9 : -0.5), 0, TAU);
        x.fill();
        if (s < 0) disc(a + 6, b + 4, 4, '#c7261c');
      }
    }
    x.fillStyle = '#0b7a35';
    x.beginPath();
    x.moveTo(204, 122);
    x.lineTo(308, 122);
    x.lineTo(308, 200);
    x.quadraticCurveTo(304, 246, 256, 264);
    x.quadraticCurveTo(208, 246, 204, 200);
    x.fill();
    for (const [r, f] of [[42, '#fff'], [39, '#1450b4'], [29, '#fff'], [27, '#0b7a35']]) disc(256, 184, r, f);
    x.fillStyle = '#c7261c';
    x.fillRect(251, 158, 10, 52);
    x.fillRect(230, 179, 52, 10);
    x.strokeStyle = '#fedf00';
    x.lineWidth = 4;
    x.beginPath();
    x.arc(256, 184, 17, 0, TAU);
    x.stroke();
    for (const a of TAUS(19)) disc(256 + Math.cos(a) * 34, 184 + Math.sin(a) * 34, 2.4, '#fff');
    x.fillStyle = '#0b7a35';
    x.beginPath();
    x.arc(256, 104, 34, Math.PI, 0);
    x.fill();
    x.strokeStyle = '#e0a800';
    x.lineWidth = 6;
    for (const r of [34, 14]) {
      x.beginPath();
      x.ellipse(256, 104, r, 34, 0, Math.PI, 0);
      x.stroke();
    }
    x.fillStyle = '#e0a800';
    x.fillRect(218, 102, 76, 14);
    disc(256, 66, 6, '#e0a800');
    disc(256, 109, 4, '#c7261c');
    x.restore();
    /* emblema do urubu */
    x.save();
    x.translate(0, 400);
    x.scale(2, 2);
    disc(128, 128, 126, '#14171d');
    disc(128, 128, 116, '#ffc21f');
    x.fillStyle = '#14161c';
    x.beginPath();
    x.moveTo(24, 92);
    x.quadraticCurveTo(80, 66, 128, 112);
    x.quadraticCurveTo(176, 66, 232, 92);
    for (const [a, b] of [[218, 110], [224, 126], [203, 130], [203, 148], [180, 148]]) x.lineTo(a, b);
    x.quadraticCurveTo(156, 158, 150, 176);
    for (const [a, b] of [[164, 216], [128, 202], [92, 216], [106, 176]]) x.lineTo(a, b);
    x.quadraticCurveTo(100, 158, 76, 148);
    for (const [a, b] of [[53, 148], [53, 130], [32, 126], [38, 110]]) x.lineTo(a, b);
    x.fill();
    disc(128, 86, 21, '#14161c');
    x.beginPath();
    x.moveTo(140, 76);
    x.lineTo(174, 91);
    x.lineTo(166, 101);
    x.lineTo(140, 98);
    x.fill();
    x.restore();
    return c;
  }
  const art = (build) => Object.assign(new Mesh(build), { sheet: 'azulao' }),
    CLOTH = 2.05;

  /* --- carroceria: [x, meia largura, de baixo, de cima] --- */
  const HULL = [[-23.6, 9.6, 6.2, 12], [-23, 10.4, 5, 13.6], [-21, 11, 4.2, 14.9], [-16, 11.5, 3.7, 15.6], [-6, 11.8, 3.4, 15.5], [6, 11.8, 3.4, 15.3], [13, 11.4, 3.6, 15.1], [19, 10.9, 4, 14.5], [22.6, 10.3, 4.6, 13.5], [24, 9.6, 5.4, 12.2], [24.5, 8.4, 6.4, 11]],
    /* cabine: [y, meio, meio comprimento, meia largura] */
    CAB = [[14.6, -3.4, 13.6, 10.5], [17, -3.6, 12.6, 10.1], [19.6, -4, 11.2, 9.5], [21.8, -4.4, 9.8, 8.8]],
    cabAt = (y, a, off = 0) => {
      const e = 0.46;
      return [at(CAB, y, 1) + pw(Math.cos(a), e) * (at(CAB, y, 2) + off), y, pw(Math.sin(a), e) * (at(CAB, y, 3) + off)];
    },
    ROOF = 24,
    HOLE = [-3.8, 5]; // teto solar: meio e raio
  function hull(m) {
    const n = 40;
    m.skin(
      curve(HULL, 4).map(([x, w, a, b]) => TAUS(n).map((t) => [x, (a + b) / 2 + (pw(Math.sin(t), 0.5) * (b - a)) / 2, pw(Math.cos(t), 0.42) * w])),
      BLUE,
      PAINT,
      true,
    );
    /* cabine de vidro, colunas e teto */
    m.skin(curve(CAB, 3).map(([y]) => TAUS(44).map((a) => cabAt(y, a))), '#17222e', GLASS);
    m.skin(
      curve([[21.2, 10, 8.95], [21.7, 10.5, 9.4], [22.4, 10.5, 9.4], [23.1, 9.9, 8.9], [23.6, 8.6, 7.8], [23.9, 6.6, 6.2], [23.95, 5, 5]], 3).map(([y, rx, rz], i, R) => {
        const e = lerp(0.46, 1, clamp((i / (R.length - 1)) * 1.6 - 0.6, 0, 1));
        return TAUS(44).map((a) => [lerp(-4.4, HOLE[0], clamp((i / (R.length - 1)) * 2 - 1, 0, 1)) + pw(Math.cos(a), e) * rx, y, pw(Math.sin(a), e) * rz]);
      }),
      BLUE,
      PAINT,
    );
    for (const s of [-1, 1])
      for (const [a, r] of [[0.5, 0.75], [1.5, 0.7], [2.55, 1.25]]) cord(m, [14.6, 16.5, 18.5, 20.3, 22].map((y) => cabAt(y, s * a, 0.05)), r, BLUE, PAINT, 8);
    /* teto solar aberto */
    cord(m, ring(HOLE[0], ROOF + 0.05, 0, HOLE[1], 'y', 36), 0.62, CHROME, PAINT, 8);
    m.skin([[HOLE[1], 23.95], [4.6, 23.2], [4.4, 22.4]].map(([r, y]) => TAUS(30).map((a) => [HOLE[0] + Math.cos(a) * r, y, Math.sin(a) * r])), '#0a0c10', MATTE, true);
    /* friso cromado na linha das janelas */
    for (const s of [-1, 1]) cord(m, [-16, -10, -3, 4, 10, 16].map((x) => [x, 14.5, s * (at(HULL, x, 1) + 0.02)]), 0.28, CHROME, PAINT, 6);
    /* listra branca no capô */
    m.skin([-0.75, 0.75].map((z) => [11, 13, 15, 17, 19, 21, 22.6, 23.8].map((x) => [x, at(curve(HULL, 4), x, 3) + 0.14, z])), WHITE, PAINT, false, [16, 0, 0]);
    /* venezianas da tampa de trás */
    for (let i = 0; i < 3; i++) m.rod([-20.4 + i * 1.3, at(HULL, -20.4 + i * 1.3, 3) + 0.15, -5.4], [-20.4 + i * 1.3, at(HULL, -20.4 + i * 1.3, 3) + 0.15, 5.4], 0.34, '#0e2f7c', SATIN, 6);
  }
  /* para-lama de quina reta com aba, próprio dele */
  function fender(m, x, s) {
    const arc = Array.from({ length: 25 }, (_, i) => lerp(-0.12, Math.PI + 0.12, i / 24)),
      p = (r, z, e = 0.62) => arc.map((a) => [x + pw(Math.cos(a), e) * r, 5.7 + pw(Math.sin(a), e) * r * 0.93, s * z]);
    m.skin([p(8.6, 9.4), p(8.9, 11.5), p(8.8, 13), p(8.3, 14.1), p(7.6, 14.6), p(7, 14.4)], BLUE, PAINT, false, [x, 5, s * 9]);
    m.skin([p(7, 14.4, 0.8), p(6.8, 12, 0.85), p(6.7, 9.5, 0.9), p(0.2, 9.4, 0.9)], '#0a0b0e', MATTE, false, [x, 30, s * 9]);
  }
  /* placa de aço com rebites, seguindo a porta */
  function door(m, s) {
    const x0 = -5,
      x1 = 6.4,
      y0 = 4.9,
      y1 = 13.6,
      Z = (y) => 11.75 * (1 - Math.abs((y - 9.4) / 6.2) ** 5 * 0.16) + 0.28,
      g = Array.from({ length: 13 }, (_, i) => (i / 12) * 2 - 1),
      p = (u, v, off = 0) => {
        const k = 1 - 0.05 * (u * v) ** 6,
          y = lerp(y0, y1, 0.5 + (v * k) / 2),
          rim = Math.max(Math.abs(u), Math.abs(v)) > 0.99 ? -0.6 : 0;
        return [lerp(x0, x1, 0.5 + (u * k) / 2), y, s * (Z(y) + rim + off)];
      };
    m.skin(g.map((v) => g.map((u) => p(u, v))), (i, j) => rgb(mix(STEEL, hash(i * 3.1, j * 1.7) > 0.5 ? '#ffffff' : '#5c636d', 0.12 * hash(i, j + 5))), 0.42, false, [0, 9, 0]);
    for (const t of [-0.88, -0.44, 0, 0.44, 0.88]) for (const [u, v] of [[t, 0.88], [t, -0.88], [0.9, t], [-0.9, t]]) m.ball(...p(u, v, 0.02), 0.3, '#5f6771', SATIN, 8);
    cord(m, [p(-0.72, 0.62, 0.25), p(-0.6, 0.64, 0.6), p(-0.36, 0.64, 0.6), p(-0.26, 0.62, 0.25)], 0.26, CHROME, PAINT, 6);
    /* estribo */
    m.skin([[-7.6, 0.4], [-7, 1.1], [0, 1.25], [7, 1.1], [7.6, 0.4]].map(([x, r]) => TAUS(12).map((a) => [x, 3.5 + Math.sin(a) * r * 0.55, s * (12.6 + Math.cos(a) * r * 1.3)])), STEEL, SATIN, true);
    /* retrovisor */
    cord(m, [[7.6, 14.8, s * 10.8], [7.9, 15.6, s * 12.4]], 0.32, BLUE, PAINT, 6);
    m.ball(7.7, 16.1, s * 13.4, 1.5, BLUE, PAINT, 14, 0.85, 0.62);
    m.ball(7.1, 16.1, s * 13.4, 1.25, '#a7b4c4', GLASS, 12, 0.8, 0.45);
  }
  function front(m) {
    /* grade larga com barras em pé */
    const e = 0.62,
      oval = (x, ry, rz) => TAUS(36).map((a) => [x, 9.2 + pw(Math.sin(a), e) * ry, pw(Math.cos(a), e) * rz]);
    m.skin([oval(23.6, 2.9, 7), oval(24.75, 2.75, 6.8), oval(24.5, 2.4, 6.4)], CHROME, PAINT);
    m.face(oval(24.55, 2.5, 6.5), '#0b0d11', MATTE, [0, 9, 0]);
    for (let i = -6; i <= 6; i++) {
      const h = 2.35 * Math.sqrt(Math.max(0, 1 - Math.abs(i / 7.2) ** 3.2));
      m.rod([24.75, 9.2 - h, i * 0.92], [24.75, 9.2 + h, i * 0.92], 0.2, CHROME, PAINT, 6);
    }
    for (const s of [-1, 1]) {
      m.rod([20.6, 10.4, s * 11.4], [23.4, 10.4, s * 11.4], 2.9, BLUE, PAINT, 20, 2.8);
      cord(m, ring(23.4, 10.4, s * 11.4, 2.55), 0.42, CHROME, PAINT, 8);
      m.ball(23.1, 10.4, s * 11.4, 2.4, '#fff4d0', LIT, 16, 1, 0.45);
    }
  }
  function bumper(m, dir) {
    const X = 26.6,
      c = (x, y, z) => [dir * x, y, z];
    cord(m, [c(23, 5.4, -13.4), c(25.4, 5.4, -11.8), c(X, 5.4, -7), c(X + 0.3, 5.4, 0), c(X, 5.4, 7), c(25.4, 5.4, 11.8), c(23, 5.4, 13.4)], 1.15, STEEL, SATIN, 12);
    for (const s of [-1, 1]) {
      cord(m, [c(X - 0.6, 3.6, s * 5.6), c(X + 0.7, 4.2, s * 5.6), c(X + 0.9, 6.2, s * 5.6), c(X - 0.1, 8, s * 5.6)], 0.8, STEEL, SATIN, 10);
      cord(m, [c(X, 7.6, s * 5.6), c(X - 0.4, 7.7, s * 9), c(24.4, 7.5, s * 12)], 0.42, STEEL, SATIN, 8);
      m.rod(c(20, 5.4, s * 6), c(26, 5.4, s * 6), 0.7, '#3a404a', SATIN, 8);
    }
  }
  /* motor à mostra */
  function engine(m) {
    const oval = (x, k) => TAUS(32).map((a) => [x, 9.8 + pw(Math.sin(a), 0.8) * 3.7 * k, pw(Math.cos(a), 0.8) * 7 * k]);
    m.skin([oval(-23.2, 1.06), oval(-23.9, 1.05), oval(-23.9, 0.97), oval(-22.6, 0.93)], '#0e2f7c', PAINT);
    m.face(oval(-23.65, 0.99), '#0c0e13', MATTE, [0, 9, 0]);
    for (const s of [-1, 1]) {
      m.ball(-23.4, 9.4, s * 4.3, 2, '#59616c', SATIN, 14, 1, 0.7);
      for (const y of [8, 9.2, 10.4]) m.rod([-24.7, y, s * 3.3], [-24.7, y, s * 5.5], 0.36, CHROME, PAINT, 8);
      /* escapes virados para cima, abertos na ponta */
      cord(m, [[-22.8, 9.6, s * 5], [-24.4, 10.2, s * 6], [-25.6, 12.2, s * 6.8], [-26.8, 14.8, s * 7.5]], 1.12, CHROME, PAINT, 14, 1.35);
      cord(m, TAUS(14).concat(0, 0.45).map((a) => [-26.95 + Math.cos(a) * 1.15, 15.2 + Math.cos(a) * 0.5, s * 7.6 + Math.sin(a) * 1.2]), 0.24, CHROME, PAINT, 6);
      const d = unit([-1.2, 2.6, s * 0.7]),
        tip = [-26.8, 14.8, s * 7.5];
      m.rod(tip.map((v, i) => v + d[i] * 0.2), tip.map((v, i) => v + d[i] * 0.62), 1.02, '#08090c', MATTE, 14);
      /* lanternas */
      m.ball(-23.1, 9.6, s * 12, 1.8, '#ff2418', LIT, 16, 1.25, 0.62);
      m.ball(-22.75, 9.6, s * 12, 2.15, CHROME, PAINT, 16, 1.25, 0.5);
    }
    /* turbina: caracol, boca e palhetas */
    m.skin([...TAUS(30), TAU].map((a, i) => { const r = 2.35 + (i / 30) * 0.35, t = 0.85 + (i / 30) * 0.35; return TAUS(12).map((b) => { const q = r + Math.cos(b) * t; return [-24.6 + Math.sin(b) * t, 9.7 + Math.sin(a) * q, Math.cos(a) * q]; }); }), CHROME, PAINT);
    m.rod([-25.2, 9.7, 0], [-24.2, 9.7, 0], 1.75, '#2a2f38', SATIN, 20);
    cord(m, ring(-25.4, 9.7, 0, 1.7), 0.24, CHROME, PAINT, 6);
    for (const a of TAUS(9)) m.rod([-25.35, 9.7, 0], [-25.35, 9.7 + Math.sin(a) * 1.5, Math.cos(a) * 1.5], 0.2, '#dfe5ec', PAINT, 5);
    m.ball(-25.4, 9.7, 0, 0.55, CHROME, PAINT, 10);
    cord(m, [[-24.6, 12.4, 0.6], [-24.9, 13, 2], [-25.2, 12.1, 3.6], [-25.3, 9.8, 4.1], [-25.1, 7.7, 3.7], [-24.2, 6.9, 2.6]], 0.82, '#d8322a', PAINT, 12);
  }
  const POLES = [{ x: 17.5, y: 14.4, z: -9.6, h: 9.5, w: 8.4, t: 5.9, kind: 0 }, { x: -15.5, y: 15.2, z: -9.3, h: 21, w: 13.6, t: 9.5, kind: 1 }],
    masts = (m) => {
      for (const p of POLES) {
        m.rod([p.x, p.y - 1, p.z], [p.x, p.y + p.h, p.z], 0.26, '#e8ebf0', PAINT, 8);
        m.ball(p.x, p.y + p.h + 0.2, p.z, 0.55, '#ffc93a', PAINT, 10);
      }
    },
    /* pano em vários momentos do balanço: trocar de um para o outro faz a bandeira tremular */
    FRAMES = 8,
    flags = POLES.map((p) =>
      Array.from({ length: FRAMES }, (_, f) =>
        art((m) => {
          const nu = 14,
            nv = 5,
            grid = Array.from({ length: nv + 1 }, (_, i) => Array.from({ length: nu + 1 }, (_, j) => {
              const u = j / nu,
                v = i / nv,
                a = u * 7.5 - (f / FRAMES) * TAU;
              return [-u * p.w * 0.97, -v * p.t - u * u * p.t * 0.1 + Math.sin(a * 0.8 + 1) * 0.05 * p.t * u, (Math.sin(a + v * 0.7) * 0.11 * p.w * (0.25 + u)) * Math.min(1, u * 4)];
            }));
          for (const back of [0, 1]) m.skin(grid.map((r) => r.map(([a, b, c]) => [a, b, c + (back ? 0.03 : -0.03)])), (i, j) => [((p.kind ? 512 : 0) + 3 + (j / nu) * 506) / TEX, (3 + (i / nv) * 352) / TEX, 0], CLOTH, false, [-p.w / 2, -p.t / 2, back ? -50 : 50]);
        }),
      ),
    ),
    badge = art((m) => {
      for (const s of [-1, 1]) m.skin([0.02, 0.5, 0.93, 1].map((r, i) => TAUS(28).map((a) => [3.2 + Math.cos(a) * 1.95 * r, 10.2 + Math.sin(a) * 1.95 * r, s * (12.32 - (i === 3 ? 0.25 : 0))])), (i, j) => { const a = (j / 28) * TAU, r = [0.02, 0.5, 0.93, 1][i]; return [(256 + s * Math.cos(a) * 250 * r) / TEX, (656 - Math.sin(a) * 250 * r) / TEX, 0]; }, 2.3, false);
    });

  /* --- urubu --- */
  const FEATHER = '#1b1d23',
    vulture = new Mesh((m) => {
      /* corpo inclinado, com o peito cheio */
      m.skin(curve([[-5.3, 1.6, 0.35, 0.7], [-4, 2.3, 0.8, 1.3], [-2, 3.7, 1.7, 2], [0, 5, 2.25, 2.4], [1.4, 6.4, 1.9, 2.1], [2, 7.5, 1.2, 1.3]], 4).map(([x, y, ry, rz]) => TAUS(18).map((a) => [x - Math.sin(a) * ry * 0.55, y + Math.sin(a) * ry, Math.cos(a) * rz])), FEATHER, 0.2, true);
      for (const s of [-1, 1]) {
        /* asa fechada em três camadas de penas grandes */
        for (const [k, off, len] of [[0, 0.1, 1], [1, 0.35, 0.8], [2, 0.55, 0.58]])
          for (let i = 0; i < 5 - k; i++) {
            const t = i / 4,
              x0 = lerp(1.5, -0.6, t) - k * 0.1,
              y0 = lerp(6.7, 5.2, t) + k * 0.25;
            cord(m, [[x0, y0, s * (1.9 + off * 0.7)], [x0 - 2.2 * len, y0 - 1.7 * len, s * (2.35 + off)], [x0 - 4.6 * len, y0 - 3.7 * len, s * (1.75 + off * 0.8)]], 0.62, i % 2 ? '#23262d' : '#16181d', 0.2, 8, 0.22);
          }
        cord(m, [[0.3, 3.4, s * 0.9], [0.7, 1.7, s * 1], [0.5, 0.3, s * 1.05]], 0.34, '#a79aa0', SATIN, 8);
        for (const a of [-0.5, 0, 0.5]) cord(m, [[0.5, 0.35, s * 1.05], [1.1, 0.35, s * 1.05 + a * 0.6], [1.8, 0.1, s * 1.05 + a * 1.3]], 0.2, '#a79aa0', SATIN, 6, 0.1);
      }
      /* rabo */
      for (const z of [-0.8, 0, 0.8]) cord(m, [[-4, 2.4, z * 0.6], [-6, 0.9, z], [-7, 0.2, z * 1.2]], 0.55, '#14161b', 0.2, 8, 0.3);
      /* gola */
      for (const a of TAUS(13)) cord(m, [[1.75 + Math.cos(a) * 0.8, 7.7, Math.sin(a) * 0.95], [1.85 + Math.cos(a) * 1.55, 7.35, Math.sin(a) * 1.7], [1.8 + Math.cos(a) * 1.9, 6.6, Math.sin(a) * 2]], 0.46, '#25282f', 0.15, 7, 0.16);
    }),
    /* a cabeça gira em separado; a origem é o pescoço */
    vultureHead = new Mesh((m) => {
      const SKIN_ = '#8f8490';
      cord(m, [[-0.1, -0.6, 0], [0.25, 0.6, 0], [0.35, 1.9, 0]], 0.72, SKIN_, 0.15, 12, 0.66);
      m.skin(curve([[-1, 0.2, 0.2], [-0.8, 0.8, 0.78], [-0.1, 1.15, 1.05], [0.8, 1.08, 0.98], [1.6, 0.72, 0.62], [2, 0.42, 0.38]], 3).map(([x, ry, rz]) => TAUS(18).map((a) => [x + 0.35, 2.7 + Math.sin(a) * ry, Math.cos(a) * rz])), SKIN_, 0.15, true);
      /* bico em gancho */
      cord(m, [[2, 2.62, 0], [3, 2.6, 0], [3.8, 2.3, 0], [4, 1.5, 0]], 0.46, '#efe3cb', SATIN, 12, 0.1);
      cord(m, [[2, 2.2, 0], [3.2, 2, 0]], 0.26, '#d9c9ad', SATIN, 8, 0.12);
      for (const s of [-1, 1]) {
        m.ball(1.15, 2.95, s * 0.82, 0.36, '#f3efe6', SATIN, 10);
        m.ball(1.4, 2.88, s * 0.94, 0.19, '#1a1013', PAINT, 8);
        /* pálpebra caída, cara de sono */
        m.skin([0.1, 0.55, 1.05, 1.5].map((v) => Array.from({ length: 9 }, (_, j) => { const h = lerp(-1.5, 1.5, j / 8); return [1.15 + Math.cos(h) * Math.cos(v) * 0.46, 2.93 + Math.sin(v) * 0.46, s * (0.82 + Math.sin(h) * Math.cos(v) * 0.46 * 0.9)]; })), '#7b707d', 0.15, false, [1.15, 2.9, s * 0.82]);
      }
      for (let i = 0; i < 3; i++) cord(m, [[-0.3 + i * 0.5, 3.72, -0.55], [-0.3 + i * 0.5, 3.86, 0], [-0.3 + i * 0.5, 3.72, 0.55]], 0.09, '#756a78', 0.1, 5);
    });

  /* asa aberta, para o susto e para o voo */
  const wingOpen = new Mesh((m) => {
    cord(m, [[0, 0, 0.6], [0.8, 0.5, 4], [0.2, 0.7, 8]], 0.7, FEATHER, 0.2, 10, 0.35);
    for (let i = 0; i < 9; i++) {
      const t = i / 8,
        z = lerp(1.2, 8, t),
        out = lerp(-0.3, 3.6, t ** 2);
      cord(m, [[0.6, 0.4, z], [-1.8, 0.2, z + out * 0.4], [lerp(-5.4, -3.6, t), -0.15, z + out]], 0.72, i % 2 ? '#23262d' : '#16181d', 0.2, 8, 0.2);
    }
  });
  /* estrela de metal que ele agarra e devolve */
  const star = new Mesh((m) => {
    for (const d of [[1, 0, 0], [-0.33, 0.94, 0], [-0.33, -0.47, 0.82], [-0.33, -0.47, -0.82]]) m.rod([0, 0, 0], d.map((v) => v * 5.6), 1.5, CHROME, PAINT, 8, 0.08);
    m.ball(0, 0, 0, 1.7, STEEL, PAINT, 12);
  });

  /* --- roda de cinco raios com calota azul --- */
  const tyre = new Mesh((m) => {
    const hoop = (r, z) => TAUS(36).map((a) => [Math.cos(a) * r, Math.sin(a) * r, z]);
    m.skin([hoop(0.7, -0.44), hoop(0.8, -0.5), hoop(0.93, -0.46), hoop(0.99, -0.3), hoop(1, 0), hoop(0.99, 0.3), hoop(0.93, 0.46), hoop(0.8, 0.5), hoop(0.7, 0.44)], '#15171b', MATTE);
    for (const s of [-1, 1]) {
      m.skin([hoop(0.71, s * 0.45), hoop(0.66, s * 0.5), hoop(0.6, s * 0.46), hoop(0.57, s * 0.2)], '#a9b1bd', PAINT);
      m.face(hoop(0.6, s * 0.2), '#1b1e25', MATTE, [0, 0, 0]);
      for (const a of TAUS(5)) {
        const c = Math.cos(a),
          q = Math.sin(a),
          p = (r, w, z) => [c * r - q * w, q * r + c * w, s * z];
        m.skin([[-1, 0.26], [-0.7, 0.4], [0.7, 0.4], [1, 0.26]].map(([w, z]) => [[0.1, 0.1], [0.3, 0.105], [0.5, 0.125], [0.63, 0.17]].map(([r, k]) => p(r, w * k, z + (r > 0.55 ? 0.05 : 0)))), '#a9b1bd', PAINT, false, [0, 0, 0]);
      }
      m.ball(0, 0, s * 0.4, 0.19, BLUE, PAINT, 14);
    }
  });

  const build = () => ({
    body: new Mesh((m) => {
      hull(m);
      for (const x of [15.2, -14.6]) for (const s of [-1, 1]) fender(m, x, s);
      for (const s of [-1, 1]) door(m, s);
      front(m);
      bumper(m, 1);
      bumper(m, -1);
      engine(m);
      masts(m);
      m.box(0, 2.4, 0, 40, 2, 18, '#101217');
    }),
    tyre,
    wheels: [15.2, -14.6].flatMap((x) => [-1, 1].map((s) => ({ x, z: s * 11.9, r: 5.7, w: 5, front: x > 0 }))),
    plates: [{ x: -28.2, y: 5.4, s: 0.8 }, { x: 27.9, y: 5.4, s: 0.8 }],
    bar: null,
    draw,
    perch: [-18.6, 15.3],
  });
  const putBird = (x, y, z, a, { pitch = 0, roll = 0, look = 0, peck = 0, open = 0, flap = 0, s = 0.98 }) => {
      const ca = Math.cos(a),
        sa = Math.sin(a),
        f = 1.75 + peck * 3.2;
      put(vulture, x, y, z, a, { s, pitch, roll });
      put(vultureHead, x + ca * f * s, y + (7.4 - peck * 0.8) * s, z + sa * f * s, a + look, { s, pitch: -peck * 0.75 });
      if (open > 0.05) for (const side of [-1, 1]) put(wingOpen, x, y + 5.6 * s, z, a, { s, sz: side * open * s, roll: side * flap });
    },
    drawBird = (b, now) => {
      const h = groundAt(b.x, b.y) + b.h;
      putBird(b.x, h, b.y, b.a, { pitch: -0.35, open: 1, flap: Math.sin(now / 70) * 0.75, s: 1.7 });
      if (b.can) put(boxMesh.G, b.x, h - 17, b.y, b.a, { s: 0.75 });
      decal(CELL.soft, b.x, b.y, 24, '#000000', 0.35, false);
    },
    CALM = { nap: 0, dive: 0, grab: 0, dir: 0, bird: null },
    ASLEEP = { ...GOLEIRO, top: [...GOLEIRO.top, GOLEIRO.lids] };
  /* s.rest: parado na tela inicial; s.keeper: o que ele está fazendo durante a fuga (js/azulao.js) */
  function draw(model, x, y, z, a, s = {}) {
    putVehicle(model, x, y, z, a, s);
    const { pitch = 0, roll = 0, flash = 0, tint, now = 0 } = s,
      ca = Math.cos(a),
      sa = Math.sin(a),
      spot = (px, py, pz) => {
        const fx = px - py * pitch,
          fz = pz + py * roll;
        return [x + ca * fx - sa * fz, y + py + px * Math.sin(pitch) - pz * Math.sin(roll), z + sa * fx + ca * fz];
      },
      o = { pitch, roll, flash, tint };
    put(badge, x, y, z, a, o);
    if (tint === CHAR || s.empty) return;
    const quick = s.rest ? 210 : 70;
    for (let i = 0; i < 2; i++) {
      const p = POLES[i],
        f = Math.floor(now / quick + i * 3) % FRAMES;
      put(flags[i][f], ...spot(p.x, p.y + p.h - 0.4, p.z), a, { pitch, roll });
    }
    const q = s.keeper || CALM,
      nap = q.nap,
      dive = q.dive,
      back = 2.6 * nap, // abre espaço para a cabeça dele
      look = Math.sin(now / 1900) * 0.8 * (s.rest ? 1 : 0.35) * (1 - nap),
      /* no cochilo o urubu cutuca o dono: duas bicadas e uma pausa */
      beat = (now / 1000) % 2.6,
      peck = nap * (0.42 + 0.3 * (beat < 1 ? Math.max(0, Math.sin(beat * TAU * 2)) : 0)),
      [vx, vy, vz] = spot(model.perch[0] - back, model.perch[1], 0);
    /* em viagem ele é desenhado onde está de verdade */
    if (q.bird) drawBird(q.bird, now);
    else putBird(vx, vy, vz, a, { pitch, roll, look, peck, open: dive, flap: -0.75 + Math.sin(now / 60) * 0.12 });
    if (nap > 0.02) {
      /* apagado: escorrega para fora do teto de barriga para cima, com os braços largados */
      const breath = Math.sin(now / 900) * 0.03,
        t = lerp(0.1, 1.27, nap) + breath,
        [px, py, pz] = spot(0.6, lerp(6, 22.4, nap), 0);
      putPerson(ASLEEP, px, py, pz, a, { ...pose(12.75, 0, -t, -t, -t, -t, 0.12, 0.05, 0.02, 0.1, -t, -0.12 + breath, 0, 0, 0, 0), oul: 1.12, our: 1.0, ofl: 0.6, ofr: 0.72 });
    } else if (dive > 0.02) {
      /* defesa: vira para o perigo e se estica todo, um braço na bola e o outro para trás */
      const [px, py, pz] = spot(HOLE[0], ROOF - 12.75 * 0.87 - lerp(16, -1.5, dive), 0),
        reach = lerp(0.7, 1, q.grab) * dive;
      putPerson(GOLEIRO, px, py, pz, q.dir, { ...pose(12.75, 0.95 * reach, 0, 0, 0, 0, -0.75, -0.6, lerp(1.5, 2.05, q.grab), lerp(1.9, 2.05, q.grab), 0, -0.55, 0, 0, 0, 0.35), oul: 0.6, our: 0.05, ofl: 0.5, ofr: 0, }, { held: q.grab > 0.3 ? star : null, heldScale: 0.62 });
    } else if (s.rest && !s.alone) {
      /* encostado na porta, de braços cruzados */
      const px = 1.5,
        pz = -15.6;
      putPerson(GOLEIRO, x + ca * px - sa * pz, y, z + sa * px + ca * pz, a - Math.PI / 2, waitPose(now), {});
    }
  }
  const load = () => (sheets.azulao = texture(drawArt(), gl.CLAMP_TO_EDGE));
  load();
  return { build, star };
})();
BUILD.azulao = AZULAO.build;
PLAYER.azulao = CARS.find((c) => c.id === 'azulao').model = AZULAO.build();
