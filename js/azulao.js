/* ---------- o goleiro ao volante do Azulão ----------
   Preguiçoso de carteirinha: cochila se ninguém dirige, mas na hora do aperto vira goleiro */
const KEEPER = { idle: 3, heal: 15, rate: 5, again: 30, save: 5, reach: 78, haul: 5, gas: 30, quiet: 11, thirst: 45, flights: 22, cup: 20, shot: 2.6 };
const keeper = { nap: 0, dive: 0, grab: 0, dir: 0, bird: null, birdT: 0, coffeeT: 0, idle: 0, napping: false, healed: 0, wait: 0, keep: 0, fed: 0, talkT: 0, was: '', air: false, lv: 1, kills: 0, saves: 0 };
let returned = []; // o que ele agarrou e jogou de volta
const keeperCar = () => P.kind === 'azulao' && !foot && !policeMode();
const coffee = () => (keeperCar() ? 1.3 : 1); // o nitro dele é café: dura mais
function resetKeeper() {
  Object.assign(keeper, { nap: 0, dive: 0, grab: 0, dir: P.a, bird: null, birdT: 8, coffeeT: 3, taught: false, idle: 0, napping: false, healed: 0, wait: 0, keep: 0, fed: 0, talkT: 0, was: '', air: false, lv: 1, kills: 0, saves: 0 });
  returned = [];
}
/* fala dele: nunca passa por cima de um aviso do jogo nem repete em seguida */
function keeperSays(text, sure = false) {
  if (msgT > 0 || (!sure && (T < keeper.talkT || text === keeper.was))) return;
  keeper.talkT = T + KEEPER.quiet;
  keeper.was = text;
  say('“' + text + '”');
}
const handsOff = () => !(input.x || input.y || input.side || input.up || input.drift || input.brake || input.fire || Object.values(keys).some(Boolean));
function wakeUp() {
  if (!keeper.napping) return;
  keeper.napping = false;
  keeper.wait = KEEPER.again;
}
SKILLS.azulao = {
  name: 'DEFESA',
  wait: 25,
  info: 'O goleiro sai pelo teto e, por 5 segundos, agarra tiros e spikes e joga de volta na polícia',
  run() {
    wakeUp();
    keeper.nap = 0;
    keeper.keep = KEEPER.save;
    keeper.dir = P.a;
    whoosh();
    beep(520, 0.09, 0, 0.05, 'square');
    beep(780, 0.14, 0.09, 0.05, 'square');
  },
};
/* agarra o que vem e devolve na viatura mais perto */
function keeperGrabs(x, y) {
  keeper.grab = 1;
  keeper.dir = Math.atan2(y - P.y, x - P.x);
  keeper.saves++;
  sparks(P.x + Math.cos(keeper.dir) * 30, P.y + Math.sin(keeper.dir) * 30, 8);
  beep(1250, 0.07, 0, 0.05, 'triangle');
  const c = nearestTarget(P, cops, 700);
  if (c) returned.push({ x: P.x, y: P.y, h: 36, to: c, life: 1.6, spin: 0 });
  if (keeper.saves % 5 === 1) say('DEFENDEU!');
}
/* vai até o galão mais perto; se não houver nenhum, acha um fora da pista, à frente */
function sendBird() {
  const near = boxes.filter((o) => o.k === 'G' && Math.hypot(o.x - P.x, o.y - P.y) < 1300).sort((a, b) => Math.hypot(a.x - P.x, a.y - P.y) - Math.hypot(b.x - P.x, b.y - P.y))[0],
    dir = P.vy > 100 ? 1 : -1,
    y = P.y + dir * 620;
  keeper.fed = Math.floor(kills / KEEPER.haul);
  keeper.bird = { x: P.x, y: P.y, h: 24, a: P.a, can: false, t: 0, box: near || null, tx: near ? near.x : roadX(y) + (Math.random() < 0.5 ? -1 : 1) * (ROAD / 2 + 70), ty: near ? near.y : y };
  say('O URUBU FOI BUSCAR GASOLINA!');
  beep(300, 0.18, 0, 0.05, 'sawtooth');
  beep(240, 0.22, 0.16, 0.05, 'sawtooth');
}
function flyBird(dt) {
  const b = keeper.bird;
  b.t += dt;
  if (b.box && !boxes.includes(b.box)) b.box = null; // você passou por cima dele antes
  const tx = b.can ? P.x : b.tx,
    ty = b.can ? P.y : b.ty,
    d = Math.hypot(tx - b.x, ty - b.y),
    /* sempre mais rápido que o carro, para nunca ficar para trás */
    v = (Math.hypot(P.vx, P.vy) + (b.can ? 190 : 340)) * dt,
    lift = b.can ? (d < 160 ? 30 : 74) : d < 150 ? 12 : 74;
  b.a += wrap(Math.atan2(ty - b.y, tx - b.x) - b.a) * (1 - Math.exp(-9 * dt));
  b.h += (lift - b.h) * (1 - Math.exp(-6 * dt));
  if (d > v + 12) {
    b.x += ((tx - b.x) / d) * v;
    b.y += ((ty - b.y) / d) * v;
    if (b.t < 9) return;
  }
  if (!b.can) {
    b.can = true;
    b.t = 0;
    if (b.box) boxes = boxes.filter((o) => o !== b.box);
    beep(900, 0.07, 0, 0.05, 'triangle');
    return;
  }
  keeper.bird = null;
  keeper.birdT = KEEPER.flights;
  P.fuel = Math.min(100, P.fuel + KEEPER.gas);
  say('O URUBU TROUXE GASOLINA!');
  beep(660, 0.09, 0, 0.05, 'triangle');
  beep(990, 0.14, 0.08, 0.05, 'triangle');
}
/* o café é o nitro dele: um gole a cada 20 segundos, na hora que você quiser */
function drinkCoffee() {
  if (state !== 'play' || arrest || paused || !keeperCar() || P.giveUp || P.fuel <= 0) return;
  if (keeper.coffeeT > 0) return void (keeper.coffeeT < KEEPER.cup - 1 && keeperSays('Jaja, primeiro café'));
  keeper.coffeeT = KEEPER.cup;
  wakeUp();
  P.nitro = Math.max(P.nitro, KEEPER.shot * coffee());
  whoosh();
  say('CAFÉ PURO!');
}
function coffeeButton() {
  const on = keeperCar() && state === 'play' && !arrest,
    t = Math.ceil(keeper.coffeeT);
  set('bCoffee', on ? (P.nitro > 0 ? 'on' : t > 0 ? 'w' + t : 'ok') : '', (e, v) => {
    e.hidden = !v;
    e.className = v[0] === 'w' ? 'wait' : v;
    if (v) e.textContent = 'CAFÉ' + (v[0] === 'w' ? '\n' + v.slice(1) + 's' : '');
  });
}
function updateKeeper(dt, alive) {
  const S = keeper,
    ease = (k, goal, v) => (S[k] += (goal - S[k]) * (1 - Math.exp(-v * dt)));
  S.grab = Math.max(0, S.grab - dt * 2.4);
  S.coffeeT = Math.max(0, S.coffeeT - dt);
  S.birdT = Math.max(0, S.birdT - dt);
  S.wait = Math.max(0, S.wait - dt);
  if (!keeperCar() || !alive) {
    S.napping = false;
    S.keep = 0;
    S.bird = null;
  } else {
    /* defesa */
    S.keep = Math.max(0, S.keep - dt);
    if (S.keep > 0) {
      for (const s of shots) {
        if (s.life <= 0 || Math.hypot(s.x - P.x, s.y - P.y) > KEEPER.reach) continue;
        s.life = 0;
        keeperGrabs(s.x, s.y);
      }
      for (const s of strips) {
        if (s.used || s.ally || Math.abs(s.y - P.y) > KEEPER.reach + 30 || Math.abs(s.x - P.x) > (s.len || 0) / 2 + 26) continue;
        s.used = true;
        s.life = 0;
        keeperGrabs(s.x, s.y);
      }
      if (S.grab < 0.1) {
        const c = nearestTarget(P, cops, 900);
        if (c) S.dir += wrap(Math.atan2(c.y - P.y, c.x - P.x) - S.dir) * (1 - Math.exp(-7 * dt));
      }
    }
    /* cochilo */
    const calm = handsOff() && !P.air && !P.giveUp && P.fuel > 0 && !inTown(P) && S.keep <= 0 && P.nitro <= 0;
    S.idle = calm ? S.idle + dt : 0;
    if (!calm) wakeUp();
    else if (!S.napping && S.wait <= 0 && S.idle >= KEEPER.idle) {
      S.napping = true;
      S.healed = 0;
      say('Zzz... COCHILANDO');
    }
    if (S.napping && S.healed < KEEPER.heal && P.hp < P.max && cops.some((c) => Math.hypot(c.x - P.x, c.y - P.y) < 900)) {
      const h = Math.min(KEEPER.rate * dt, KEEPER.heal - S.healed, P.max - P.hp);
      S.healed += h;
      P.hp += h;
    }
    if (kills > S.kills) {
      if (Math.random() < 0.3) keeperSays('Vai tomando');
      S.kills = kills;
    }
    /* a cada 5 viaturas, ou com o tanque baixo, o urubu sai para buscar um galão */
    const owed = Math.floor(kills / KEEPER.haul) > S.fed && P.fuel < 92,
      thirsty = P.fuel < KEEPER.thirst && S.birdT <= 0;
    if (!S.bird && (owed || thirsty) && !inTown(P)) sendBird();
    if (S.bird) flyBird(dt);
    /* ensina uma vez por partida, quando o cochilo faria diferença */
    if (!S.taught && S.wait <= 0 && !S.napping && S.keep <= 0 && T > 6 && P.hp < P.max * 0.75 && msgT <= 0) {
      S.taught = true;
      say('SOLTE TUDO por 3 segundos: ele cochila e conserta o carro');
      msgT = 3.4;
    }
    /* o que ele tem a dizer */
    if (T > 1.2 && !S.was) keeperSays('Serei o próprio Senna', true);
    if (P.air && !S.air) S.climbed = true;
    if (S.climbed && !P.air) {
      S.climbed = false;
      keeperSays('Subi uma subida, já cansei');
    }
    if (level > S.lv && msgT <= 0) {
      S.lv = level;
      keeperSays('Oloco!');
    }
    S.air = P.air;
  }
  ease('nap', S.napping ? 1 : 0, S.napping ? 2.2 : 9);
  ease('dive', S.keep > 0 ? 1 : 0, 10);
  if (S.nap < 0.01 && !S.napping) S.nap = 0;
  if (S.dive < 0.01 && S.keep <= 0) S.dive = 0;
  for (const q of returned) {
    q.life -= dt;
    q.spin += dt * 16;
    if (!cops.includes(q.to)) q.life = 0;
    const d = Math.hypot(q.to.x - q.x, q.to.y - q.y),
      v = 900 * dt;
    q.h += (14 - q.h) * Math.min(1, dt * 5);
    if (d > v + 16) {
      q.x += ((q.to.x - q.x) / d) * v;
      q.y += ((q.to.y - q.y) / d) * v;
    } else if (q.life > 0) {
      q.life = 0;
      fling(q.to, P.x, P.y, 260, 1, 34);
      sparks(q.to.x, q.to.y, 12);
      crash('metal');
    }
  }
  returned = returned.filter((q) => q.life > 0);
}
function drawReturned() {
  for (const q of returned) {
    put(AZULAO.star, q.x, q.h, q.y, q.spin, { s: 1.7, pitch: q.spin * 0.7 });
    billboard(CELL.soft, q.x, q.h, q.y, 16, '#ffe9a8', 0.6, true);
  }
  if (keeper.keep > 0) decal(CELL.ring, P.x, P.y, KEEPER.reach * 0.9, '#ff9a3a', 0.35 + 0.2 * Math.sin(keeper.keep * 14), true);
  if (keeper.nap > 0.6)
    for (let i = 0; i < 3; i++) {
      const t = (performance.now() / 2600 + i / 3) % 1;
      billboard(CELL.ring, P.x + 14 + t * 26, 38 + t * 40, P.y - 8 - t * 10, 3 + t * 6, '#ffffff', (1 - t) * keeper.nap, false);
    }
}
$('bCoffee').addEventListener('pointerdown', (e) => {
  e.preventDefault();
  drinkCoffee();
});
addEventListener('keydown', (e) => {
  if (!e.repeat && /^v$/i.test(e.key) && !/INPUT/.test(e.target.tagName)) drinkCoffee();
});
/* pedir a defesa antes da hora: ele recusa */
$('bSkill').addEventListener('pointerdown', () => {
  if (keeperCar() && state === 'play' && skillT > 0 && skillT < SKILLS.azulao.wait - 1) keeperSays('Negativo, preguiça');
});
