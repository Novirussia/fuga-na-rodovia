/* ---------- viaturas ---------- */
const TYPES = [
  {
    name: 'Viatura',
    at: 0,
    max: 415,
    acc: 340,
    turn: 2.6,
    l: 50,
    w: 26,
    mass: 1,
    hp: 40,
    dmg: 1,
    model: POLICE.car,
  },
  {
    name: 'Interceptor',
    at: 25,
    max: 470,
    acc: 400,
    turn: 2.9,
    l: 52,
    w: 25,
    mass: 1.1,
    hp: 50,
    dmg: 1.2,
    model: POLICE.fast,
  },
  {
    name: 'SUV armada',
    at: 55,
    max: 440,
    acc: 360,
    turn: 2.6,
    l: 58,
    w: 32,
    mass: 2,
    hp: 95,
    dmg: 1.6,
    model: POLICE.suv,
    gun: true,
  },
  {
    name: 'Blindado',
    at: 100,
    max: 420,
    acc: 330,
    turn: 2.3,
    l: 72,
    w: 40,
    mass: 3.6,
    hp: 190,
    dmg: 1,
    model: POLICE.tank,
  },
  {
    name: 'Moto policial',
    at: 14,
    max: 505,
    acc: 520,
    turn: 3.8,
    l: 34,
    w: 14,
    mass: 0.5,
    hp: 16,
    dmg: 0.7,
    model: POLICE.moto,
  },
  {
    name: 'Aríete',
    at: 40,
    max: 430,
    acc: 390,
    turn: 2.5,
    l: 58,
    w: 30,
    mass: 2.6,
    hp: 110,
    dmg: 2,
    model: POLICE.ram,
    ram: true,
  },
  {
    name: 'Lançadora de spikes',
    at: 75,
    max: 495,
    acc: 420,
    turn: 2.7,
    l: 56,
    w: 29,
    mass: 1.8,
    hp: 80,
    dmg: 1.3,
    model: POLICE.spiker,
    spiker: true,
  },
  {
    name: 'Federal',
    at: 130,
    max: 520,
    acc: 520,
    turn: 3.3,
    l: 54,
    w: 27,
    mass: 1.6,
    hp: 100,
    dmg: 1.6,
    model: POLICE.fed,
    gun: true,
  },
  { name: 'Interceptador tático', at: 220, max: 545, acc: 560, turn: 3.4, l: 55, w: 28, mass: 1.8, hp: 130, dmg: 1.6, model: POLICE.tactic, ram: true },
  { name: 'Viatura de pulso', at: 240, max: 500, acc: 450, turn: 2.9, l: 60, w: 31, mass: 2, hp: 110, dmg: 1.2, model: POLICE.jammer, jam: true },
  { name: 'Caveirão', at: 262, max: 440, acc: 360, turn: 2.3, l: 78, w: 42, mass: 4.4, hp: 300, dmg: 1, model: POLICE.skull, gun: true, few: 2 },
].sort((a, b) => a.at - b.at);
/* as que ficam paradas na beira da pista */
const SUV = TYPES.find((t) => t.model === POLICE.suv),
  VIAT = TYPES.find((t) => t.model === POLICE.car);
/* viatura que vem na contramão: em vez de se jogar no carro, escolhe um lado, freia,
   passa rente e só depois faz a volta para perseguir. Devolve o ponto que ela mira, ou null */
const PASS = { gap: 58, wide: 150, slow: 0.5 };
function headOn(c) {
  const v = Math.hypot(P.vx, P.vy);
  if (v < 150 || P.air) return null;
  const hx = P.vx / v,
    hy = P.vy / v,
    dx = c.x - P.x,
    dy = c.y - P.y,
    ahead = dx * hx + dy * hy,
    side = dy * hx - dx * hy,
    facing = Math.cos(c.a) * hx + Math.sin(c.a) * hy;
  if (ahead < -70 || ahead > 1500 || facing > (c.lane ? 0.1 : -0.25)) return (c.lane = 0), null;
  /* decide o lado uma vez e não troca: assim dá para o jogador ler o movimento */
  c.lane ||= side < 0 ? -1 : 1;
  const gap = clamp(side * c.lane, PASS.gap + c.w, PASS.wide + c.w) * c.lane,
    f = ahead - 230; // mira logo à frente do próprio nariz: corrige a faixa depressa
  return [P.x + hx * f - hy * gap, P.y + hy * f + hx * gap];
}
/* dificuldade: velocidade, dano e valor das recompensas sobem com o tempo */
/* o dano para de subir em 5:30: dali em diante quem aperta é a força máxima (war.js) */
const pace = () => clamp(0.94 + T / 280, 0.94, 1.4) + clamp((T - 480) / 900, 0, 0.15),
  harm = () => 1 + Math.min(T, 330) / 110,
  pay = (v) => Math.round((v * (1 + T / 90)) / 10) * 10;
