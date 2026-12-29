/* ---------- habilidade de cada carro ----------
   Um botão só, com um poder diferente por carro e tempo de recarga. O Dragão fica de fora: já tem salto e piloto */
const near_ = (r) => cops.filter((c) => Math.hypot(c.x - P.x, c.y - P.y) < r + c.l * 0.4);
/* arremessa a viatura para longe de um ponto */
function fling(c, x, y, push, stun, harm_) {
  const a = Math.atan2(c.y - y, c.x - x),
    k = push / Math.max(1, c.t.mass * 0.7);
  c.vx += Math.cos(a) * k;
  c.vy += Math.sin(a) * k;
  c.stun = Math.max(c.stun, stun);
  c.hp -= harm_;
  c.flash = 0.08;
}
const waveRing = (r, col) => {
  part(4, P.x, P.y, 0, 0, 0.4, r, col);
  for (let i = 0; i < 18; i++) part(1, P.x, P.y, Math.cos(i / 18 * TAU) * r * 2.2, Math.sin(i / 18 * TAU) * r * 2.2, 0.4, 3, col);
};
const SKILLS = {
  classico: {
    name: 'PNEUS',
    wait: 14,
    info: 'Solta três pneus que saem rolando e tonteiam as viaturas',
    run() {
      for (const k of [-1, 0, 1]) {
        const a = P.a + Math.PI + k * 0.38;
        tossed.push({ kind: 'pneu', x: P.x + Math.cos(a) * 34, y: P.y + Math.sin(a) * 34, vx: P.vx * 0.35 + Math.cos(a) * 260, vy: P.vy * 0.35 + Math.sin(a) * 260, life: 5, spin: rnd(0, TAU) });
      }
    },
  },
  hatch: {
    name: 'TURBO',
    wait: 13,
    info: 'Uma arrancada de 2 segundos a qualquer hora',
    run() {
      P.nitro = Math.max(P.nitro, 2);
      whoosh();
    },
  },
  muscle: {
    name: 'AVANÇO',
    wait: 16,
    info: 'Dispara para a frente e joga longe quem estiver no caminho, sem amassar o seu carro',
    run() {
      P.nitro = Math.max(P.nitro, 1.8);
      P.ramT = 1.9;
      whoosh();
      for (let i = 0; i < 10; i++) smoke(P.x - Math.cos(P.a) * 28 + rnd(-12, 12), P.y - Math.sin(P.a) * 28 + rnd(-12, 12), '#d8dbe0', rnd(10, 18));
    },
  },
  rally: {
    name: 'POEIRÃO',
    wait: 20,
    info: 'Levanta uma nuvem de poeira e a polícia perde você de vista por 3 segundos',
    run() {
      P.ghost = Math.max(P.ghost, 3);
      for (let i = 0; i < 34; i++) smoke(P.x + rnd(-110, 110), P.y + rnd(-110, 110), i % 2 ? '#c9a877' : '#b08f60', rnd(22, 44));
    },
  },
  super: {
    name: 'REFLEXO',
    wait: 20,
    info: 'Por 3,5 segundos a polícia e as balas ficam em câmera lenta, você não',
    run() {
      P.slowT = 3.5;
      [880, 660, 440].forEach((f, i) => beep(f, 0.16, i * 0.09, 0.04, 'sine'));
    },
  },
  picape: {
    name: 'BARRIS',
    wait: 18,
    info: 'Derruba três barris da caçamba, que explodem na viatura que encostar',
    run() {
      for (const k of [-1, 0, 1]) tossed.push({ kind: 'barril', x: P.x - Math.cos(P.a) * 44 - Math.sin(P.a) * k * 46, y: P.y - Math.sin(P.a) * 44 + Math.cos(P.a) * k * 46, vx: P.vx * 0.3, vy: P.vy * 0.3, life: 11, spin: k });
      thud();
    },
  },
  hiper: {
    name: 'JATO',
    wait: 17,
    info: 'Passa do limite do motor por 2 segundos',
    run() {
      P.nitro = Math.max(P.nitro, 2.1);
      P.jetT = 2.1;
      whoosh();
      waveRing(70, '#38d9ff');
    },
  },
  tahoe: {
    name: 'ÓLEO',
    wait: 15,
    info: 'Deixa um rastro de óleo e quem vem atrás roda',
    run() {
      P.oil = Math.max(P.oil, 2.4);
    },
  },
  monstro: {
    name: 'ESMAGAR',
    wait: 14,
    info: 'Pula sem rampa e a queda amassa tudo em volta',
    can: () => !P.air,
    run() {
      P.air = P.hopping = P.smash = true;
      P.vz = 215;
      P.slow = 0.75;
      P.from = { y: P.y, dir: P.vy > 0 ? 1 : -1 };
      whoosh();
    },
  },
  suburban: {
    name: 'BLINDAR',
    wait: 24,
    info: 'Fecha a blindagem: 4 segundos sem tomar dano',
    run() {
      P.shield = Math.max(P.shield, 4);
      waveRing(60, '#4fb8ff');
      beep(300, 0.2, 0, 0.05, 'triangle');
    },
  },
  blindada: {
    name: 'RAJADA',
    wait: 20,
    info: 'O atirador descarrega a metralhadora sem parar por 4 segundos',
    run() {
      P.rage = 4;
      P.gunT = 0;
    },
  },
  moto: {
    name: 'GIRO',
    wait: 14,
    info: 'O Zé gira batendo e derruba todo mundo que está em volta',
    run() {
      const hit = near_(92);
      for (const c of hit) fling(c, P.x, P.y, 620, 1.7, 42);
      waveRing(92, '#ffd23f');
      punchSound(P.x, P.y, true);
      P.recoil = 1;
      if (hit.length) say(hit.length > 1 ? 'NOCAUTE GERAL!' : 'NOCAUTE!');
    },
  },
  banana: {
    name: 'CACHO',
    wait: 15,
    info: 'Joga o cacho inteiro: uma casca para cada viatura por perto',
    run() {
      const list = near_(PEEL.reach).slice(0, 6);
      for (const c of list) throwPeel(c);
      for (let i = list.length; i < 4; i++) {
        const a = P.a + Math.PI + (i - 1.5) * 0.4,
          d = 90 + i * 22;
        peels.push({ fx: P.x, fy: P.y, x: P.x + Math.cos(a) * d, y: P.y + Math.sin(a) * d, t: 0, life: PEEL.life, a: rnd(0, TAU) });
      }
      P.recoil = 1;
    },
  },
};
let tossed = [], // pneus e barris soltos na pista
  skillT = 0;
const mySkill = () => (foot || policeMode() ? null : SKILLS[P.kind]);
function resetSkill() {
  tossed = [];
  skillT = 3;
}
function useSkill() {
  const s = mySkill();
  if (state !== 'play' || arrest || paused || !s || skillT > 0 || P.fuel <= 0 || P.giveUp || (s.can && !s.can())) return;
  skillT = s.wait;
  s.run();
  $('bSkill').classList.remove('ready');
}
function updateSkill(dt, alive) {
  if (alive && !foot) skillT = Math.max(0, skillT - dt);
  for (const k of ['ramT', 'slowT', 'jetT', 'rage']) if (P[k] > 0) P[k] -= dt;
  if (P.ramT > 0 && alive)
    for (const c of cops) {
      if ((c.rammed || 0) > T || Math.hypot(c.x - P.x, c.y - P.y) > (c.l + P.l) * 0.5 + 8) continue;
      c.rammed = T + 0.7;
      fling(c, P.x - Math.cos(P.a) * 20, P.y - Math.sin(P.a) * 20, 900, 1.6, 48);
      sparks(c.x, c.y, 14);
      crash('metal');
      shake = Math.max(shake, 7);
    }
  /* o tempo só pesa para eles */
  if (P.slowT > 0) {
    const k = Math.exp(-4 * dt);
    for (const c of cops) {
      const v = Math.hypot(c.vx, c.vy);
      if (v > 190) (c.vx *= k), (c.vy *= k);
    }
    for (const s of shots) (s.x -= s.vx * dt * 0.62), (s.y -= s.vy * dt * 0.62);
  }
  if (P.jetT > 0 && !P.air) for (const k of [-1, 1]) part(1, P.x - Math.cos(P.a) * 30 - Math.sin(P.a) * k * 9, P.y - Math.sin(P.a) * 30 + Math.cos(P.a) * k * 9, -P.vx * 0.15, -P.vy * 0.15, 0.35, 4, '#7ff0ff');
  if (P.smash && !P.air) {
    P.smash = false;
    for (const c of near_(170)) fling(c, P.x, P.y, 520, 1.6, 62);
    waveRing(170, '#ffb04a');
    shake = Math.max(shake, 14);
    boom();
  }
  for (const q of tossed) {
    q.life -= dt;
    const rolls = q.kind === 'pneu',
      k = Math.exp(-(rolls ? 0.25 : 2.6) * dt);
    q.vx *= k;
    q.vy *= k;
    q.x += q.vx * dt;
    q.y += q.vy * dt;
    q.spin += (Math.hypot(q.vx, q.vy) / 9) * dt;
    if (inTown(q) && townField && wallAt(...toTown(town, q.x, q.y)) < 5) (q.vx *= -0.6), (q.vy *= -0.6), (q.x += q.vx * dt * 2), (q.y += q.vy * dt * 2);
    for (const c of cops) {
      if (Math.hypot(c.x - q.x, c.y - q.y) > (rolls ? 27 : 32) || (rolls && c.stun > 0)) continue;
      q.life = 0;
      if (rolls) {
        c.stun = 1.6;
        c.hp -= 24;
        sparks(q.x, q.y, 6);
        thud();
      } else {
        part(4, q.x, q.y, 0, 0, 0.4, 100, '#ffd25a');
        for (let i = 0; i < 8; i++) part(3, q.x + rnd(-30, 30), q.y + rnd(-30, 30), rnd(-80, 80), rnd(-80, 80), 0.5, rnd(16, 28));
        for (const o of cops) if (Math.hypot(o.x - q.x, o.y - q.y) < 105) fling(o, q.x, q.y, 420, 1.2, 78);
        boom();
      }
      break;
    }
  }
  tossed = tossed.filter((q) => q.life > 0 && Math.hypot(q.x - P.x, q.y - P.y) < 1900);
}
const looseTyre = new Mesh((m) => {
    m.rod([0, 0, -3.6], [0, 0, 3.6], 9, '#1a1b1f', MATTE, 18);
    m.rod([0, 0, -3.9], [0, 0, 3.9], 5, '#c9ced8', PAINT, 14);
    m.box(0, -4.4, 0, 1.6, 8.8, 8.2, '#7c828e', PAINT);
  }),
  looseBarrel = new Mesh((m) => {
    m.rod([0, 0, 0], [0, 25, 0], 9.4, '#c8281e', PAINT, 18);
    for (const y of [1, 8.5, 16, 23.5]) m.rod([0, y, 0], [0, y + 1.4, 0], 10.1, '#8e1a13', PAINT, 18);
    m.rod([0, 11, 0], [0, 14.4, 0], 9.7, '#ffd23f', PAINT, 18);
    m.rod([3, 25, 2], [3, 26.4, 2], 1.8, '#2a2d33', SATIN, 8);
  });
function drawTossed(now) {
  for (const q of tossed) {
    const fade = Math.min(1, q.life * 3);
    decal(CELL.soft, q.x, q.y, 14, '#000000', 0.5 * fade, false);
    if (q.kind === 'pneu') put(looseTyre, q.x, 9, q.y, Math.atan2(q.vy, q.vx), { pitch: -q.spin, s: fade });
    else {
      put(looseBarrel, q.x, 0, q.y, q.spin, { s: fade });
      billboard(CELL.soft, q.x, 28, q.y, 8 + Math.sin(now / 90) * 3, '#ff5a2a', 0.9 * fade, true);
    }
  }
}
function drawSkill(px, py, now) {
  if (P.ramT > 0) {
    billboard(CELL.soft, px + Math.cos(P.a) * 34, 12, py + Math.sin(P.a) * 34, 34, '#ff9a2e', 0.9, true);
    addLight(px + Math.cos(P.a) * 40, 20, py + Math.sin(P.a) * 40, 150, '#ff9a2e', 1);
  }
  if (P.slowT > 0) decal(CELL.ring, px, py, 60 + Math.sin(now / 120) * 5, '#b58cff', 0.8, true);
  if (P.jetT > 0) billboard(CELL.soft, px - Math.cos(P.a) * 40, 10, py - Math.sin(P.a) * 40, 26, '#7ff0ff', 1, true);
}
/* a tela inteira arroxeia enquanto o tempo está lento */
function drawSlow() {
  if (!(P.slowT > 0)) return;
  g.fillStyle = `rgba(96,60,190,${0.16 * Math.min(1, P.slowT * 2)})`;
  g.fillRect(0, 0, W, H);
}
function skillButton() {
  const s = mySkill(),
    on = s && state === 'play' && !arrest;
  set('bSkill', on ? s.name + (skillT > 0 ? '\n' + Math.ceil(skillT) + 's' : '') : '', (e, v) => {
    e.hidden = !v;
    if (!v) return;
    e.textContent = v;
    e.classList.toggle('wait', v.includes('\n'));
    e.classList.toggle('ready', !v.includes('\n'));
  });
}
$('bSkill').addEventListener('pointerdown', (e) => {
  e.preventDefault();
  useSkill();
});
addEventListener('keydown', (e) => {
  if (!e.repeat && /^q$/i.test(e.key) && !/INPUT/.test(e.target.tagName)) useSkill();
});
