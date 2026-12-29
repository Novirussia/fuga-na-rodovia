/* ---------- Samuel ao volante do Azulão ----------
   Preguiçoso de carteirinha: cochila se ninguém dirige, mas na hora do aperto vira goleiro */
const SAMUEL = { idle: 3, heal: 15, rate: 5, again: 30, save: 5, reach: 78, haul: 5, gas: 9, quiet: 11 };
const samuel = { nap: 0, dive: 0, grab: 0, dir: 0, fly: 0, idle: 0, napping: false, healed: 0, wait: 0, keep: 0, fed: 0, talkT: 0, was: '', air: false, lv: 1, kills: 0, saves: 0 };
let returned = []; // o que ele agarrou e jogou de volta
const samuelCar = () => P.kind === 'azulao' && !foot && !policeMode();
const coffee = () => (samuelCar() ? 1.3 : 1); // o nitro dele é café: dura mais
function resetSamuel() {
  Object.assign(samuel, { nap: 0, dive: 0, grab: 0, dir: P.a, fly: 0, idle: 0, napping: false, healed: 0, wait: 0, keep: 0, fed: 0, talkT: 0, was: '', air: false, lv: 1, kills: 0, saves: 0 });
  returned = [];
}
/* fala dele: nunca passa por cima de um aviso do jogo nem repete em seguida */
function samuelSays(text, sure = false) {
  if (msgT > 0 || (!sure && (T < samuel.talkT || text === samuel.was))) return;
  samuel.talkT = T + SAMUEL.quiet;
  samuel.was = text;
  say('“' + text + '”');
}
const handsOff = () => !(input.x || input.y || input.side || input.up || input.drift || input.brake || input.fire || Object.values(keys).some(Boolean));
function wakeUp() {
  if (!samuel.napping) return;
  samuel.napping = false;
  samuel.wait = SAMUEL.again;
}
SKILLS.azulao = {
  name: 'DEFESA',
  wait: 25,
  info: 'O Samuel sai pelo teto e, por 5 segundos, agarra tiros e spikes e joga de volta na polícia',
  run() {
    wakeUp();
    samuel.nap = 0;
    samuel.keep = SAMUEL.save;
    samuel.dir = P.a;
    whoosh();
    beep(520, 0.09, 0, 0.05, 'square');
    beep(780, 0.14, 0.09, 0.05, 'square');
  },
};
/* agarra o que vem e devolve na viatura mais perto */
function samuelGrabs(x, y) {
  samuel.grab = 1;
  samuel.dir = Math.atan2(y - P.y, x - P.x);
  samuel.saves++;
  sparks(P.x + Math.cos(samuel.dir) * 30, P.y + Math.sin(samuel.dir) * 30, 8);
  beep(1250, 0.07, 0, 0.05, 'triangle');
  const c = nearestTarget(P, cops, 700);
  if (c) returned.push({ x: P.x, y: P.y, h: 36, to: c, life: 1.6, spin: 0 });
  if (samuel.saves % 5 === 1) say('DEFENDEU!');
}
function updateSamuel(dt, alive) {
  const S = samuel,
    ease = (k, goal, v) => (S[k] += (goal - S[k]) * (1 - Math.exp(-v * dt)));
  S.grab = Math.max(0, S.grab - dt * 2.4);
  S.fly = Math.max(0, S.fly - dt);
  S.wait = Math.max(0, S.wait - dt);
  if (!samuelCar() || !alive) {
    S.napping = false;
    S.keep = 0;
  } else {
    /* defesa */
    S.keep = Math.max(0, S.keep - dt);
    if (S.keep > 0) {
      for (const s of shots) {
        if (s.life <= 0 || Math.hypot(s.x - P.x, s.y - P.y) > SAMUEL.reach) continue;
        s.life = 0;
        samuelGrabs(s.x, s.y);
      }
      for (const s of strips) {
        if (s.used || s.ally || Math.abs(s.y - P.y) > SAMUEL.reach + 30 || Math.abs(s.x - P.x) > (s.len || 0) / 2 + 26) continue;
        s.used = true;
        s.life = 0;
        samuelGrabs(s.x, s.y);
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
    else if (!S.napping && S.wait <= 0 && S.idle >= SAMUEL.idle) {
      S.napping = true;
      S.healed = 0;
      say('Zzz...');
    }
    if (S.napping && S.healed < SAMUEL.heal && P.hp < P.max && cops.some((c) => Math.hypot(c.x - P.x, c.y - P.y) < 900)) {
      const h = Math.min(SAMUEL.rate * dt, SAMUEL.heal - S.healed, P.max - P.hp);
      S.healed += h;
      P.hp += h;
    }
    /* o urubu limpa a pista e volta com gasolina */
    if (kills > S.kills) {
      if (Math.random() < 0.3) samuelSays('Vai tomando');
      S.kills = kills;
      if (Math.floor(kills / SAMUEL.haul) > S.fed) {
        S.fed = Math.floor(kills / SAMUEL.haul);
        S.fly = 2.6;
        P.fuel = Math.min(100, P.fuel + SAMUEL.gas);
        say('O URUBU TROUXE GASOLINA!');
      }
    }
    /* o que ele tem a dizer */
    if (T > 1.2 && !S.was) samuelSays('Serei o próprio Senna', true);
    if (P.air && !S.air) S.climbed = true;
    if (S.climbed && !P.air) {
      S.climbed = false;
      samuelSays('Subi uma subida, já cansei');
    }
    if (level > S.lv && msgT <= 0) {
      S.lv = level;
      samuelSays('Oloco!');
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
  if (samuel.keep > 0) decal(CELL.ring, P.x, P.y, SAMUEL.reach * 0.9, '#ff9a3a', 0.35 + 0.2 * Math.sin(samuel.keep * 14), true);
  if (samuel.nap > 0.6)
    for (let i = 0; i < 3; i++) {
      const t = (performance.now() / 2600 + i / 3) % 1;
      billboard(CELL.ring, P.x + 14 + t * 26, 38 + t * 40, P.y - 8 - t * 10, 3 + t * 6, '#ffffff', (1 - t) * samuel.nap, false);
    }
}
/* pedir a defesa antes da hora: ele recusa */
$('bSkill').addEventListener('pointerdown', () => {
  if (samuelCar() && state === 'play' && skillT > 0 && skillT < SKILLS.azulao.wait - 1) samuelSays('Negativo, preguiça');
});
