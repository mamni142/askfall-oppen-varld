// Askfall: Öppen värld — hjälte, monster, skott, effekter
'use strict';
const G = { heroes: [], mons: [], shots: [], parts: [], texts: [], rings: [], cuts: [], souls: [], zones: [], time: 0, shake: 0, stop: 0, cam: { x: 0, y: 0 } };

// ---------- effekter ----------
function part(x, y, vx, vy, life, col, grav, sz) { G.parts.push({ x, y, vx, vy, life, max: life, col, grav: grav || 0, sz: sz || 1, z: 0 }); }
function burst(x, y, n, cols, spd, life, grav) {
  for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, s = spd * (0.3 + Math.random() * 0.7); part(x, y, Math.cos(a) * s, Math.sin(a) * s * 0.8 - (grav ? 30 : 0), life * (0.5 + Math.random() * 0.5), cols[(Math.random() * cols.length) | 0], grav, Math.random() < 0.3 ? 2 : 1); }
}
function floatText(x, y, s, col, big, st) { G.texts.push({ x, y, s: String(s), col, life: 0.9, max: 0.9, big: !!big, st: st || 0 }); }
function ring(x, y, r0, r1, life, col) { G.rings.push({ x, y, r0, r1, life, max: life, col }); }
// 0 krigaren (glöd), 1 krigaren i vrede, 2 blod, 3 paladinen (guld), 4 paladinen i vrede (vitguld)
const FXC = [['#5a0c14', '#d8281e', '#ff8a3a'], ['#7a1c06', '#ff5a14', '#ffe0a0'], ['#3a060c', '#8c1420', '#ff2a4a'], ['#a06a10', '#f0b030', '#fff6d0'], ['#f0b030', '#ffe690', '#ffffff']];
const RUNE = ['#1a7a8a', '#3fd0c0', '#bff8ee'];

// ---------- hjälten ----------
const ATK = [
  [ // Krigaren: stigande hugg, klyvning, snurrande backhand, begravning
    { dur: 0.34, a0: 0.10, a1: 0.19, reach: 34, dmg: 22, arc: 2.5, rg: 6, lunge: 60 },
    { dur: 0.36, a0: 0.11, a1: 0.21, reach: 35, dmg: 26, arc: 2.6, rg: 7, lunge: 60 },
    { dur: 0.40, a0: 0.12, a1: 0.26, reach: 36, dmg: 30, arc: 6.283, rg: 8, lunge: 40 },
    { dur: 0.62, a0: 0.20, a1: 0.30, reach: 38, dmg: 56, arc: 2.2, rg: 12, lunge: 80, slam: true }
  ],
  [ // Paladinen: sköldstöt, hammarstöt, tvåhandssving, stigande dom
    { dur: 0.24, a0: 0.06, a1: 0.14, reach: 22, dmg: 13, arc: 1.6, rg: 6, lunge: 90, bash: true },
    { dur: 0.22, a0: 0.06, a1: 0.12, reach: 28, dmg: 17, arc: 1.2, rg: 6, lunge: 50, thrust: true },
    { dur: 0.34, a0: 0.11, a1: 0.20, reach: 31, dmg: 29, arc: 2.8, rg: 8, lunge: 50 },
    { dur: 0.50, a0: 0.15, a1: 0.24, reach: 31, dmg: 45, arc: 2.2, rg: 12, lunge: 60, slam: true }
  ]
];
const HEAVY = [{ dur: 0.78, a0: 0.38, a1: 0.50, reach: 42, dmg: 70, arc: 3.0, rg: 12, lunge: 70, heavy: true, slam: true }, { dur: 0.82, a0: 0.42, a1: 0.54, reach: 36, dmg: 70, arc: 2.6, rg: 12, lunge: 60, heavy: true, slam: true }];
const CLS_NAME = ['KRIGAREN', 'PALADINEN'], CLS_KIND = ['TVÅHANDSSVÄRD · VREDE', 'HAMMARE OCH SKÖLD · LJUS'];
const SKILLS = [[{ id: 'virvel', name: 'VIRVELHUGG', lvl: 2 }, { id: 'fall', name: 'FALLHUGG', lvl: 4 }], [{ id: 'kast', name: 'KASTAD HAMMARE', lvl: 2 }, { id: 'vigd', name: 'VIGD MARK', lvl: 4 }]];
const xpNeed = lvl => 50 + lvl * 30;

function newHero(cls) {
  const h = { cls, x: World.start.x, y: World.start.y, fa: Math.PI / 2, dir: 0, lvl: 1, xp: 0, ap: 0, at: { str: 0, agi: 0, vit: 0, ene: 0 },
    hp: 100, st: 100, mana: 100, rage: 0, wrath: 0, state: 'idle', t: 0, combo: 0, queued: false, hitSet: null, inv: 0, flash: 0, flasks: 3, maxFlasks: 3,
    wt: 0, moving: false, kx: 0, ky: 0, atk: null, side: 1, rest: 0, dead: false, deadT: 0, souls: 0, hurtT: 0, lvlT: 0, stepD: 0 };
  return h;
}
const heroMaxHp = h => 100 + 12 * h.at.vit + 4 * (h.lvl - 1);
const heroMaxMana = h => 100 + 12 * h.at.ene;
const heroSpeed = h => (h.wrath > 0 ? 98 : 84) * (1 + 0.02 * h.at.agi);
function heroDmg(h, base) { return base * (1 + 0.06 * h.at.str) * (h.wrath > 0 ? (h.cls ? 1.5 : 2) : 1); }
function heroFx(h) { return h.wrath > 0 ? (h.cls ? 4 : 1) : h.cls ? 3 : 0; }
function hasSkill(h, i) { return h.lvl >= SKILLS[h.cls][i].lvl; }

function moveBody(e, dx, dy, r) {
  if (dx && !World.blocked(e.x + dx, e.y, r)) e.x += dx; else if (dx) { const s = Math.sign(dx); while (Math.abs(dx) > 1 && World.blocked(e.x + dx, e.y, r)) dx -= s; if (!World.blocked(e.x + dx, e.y, r)) e.x += dx; }
  if (dy && !World.blocked(e.x, e.y + dy, r)) e.y += dy; else if (dy) { const s = Math.sign(dy); while (Math.abs(dy) > 1 && World.blocked(e.x, e.y + dy, r)) dy -= s; if (!World.blocked(e.x, e.y + dy, r)) e.y += dy; }
}
function setDir(h, a) {
  h.fa = a; const c = Math.cos(a), s = Math.sin(a);
  if (Math.abs(c) > Math.abs(s) + 0.01) h.dir = c > 0 ? 2 : 3; else if (Math.abs(s) > Math.abs(c) + 0.01) h.dir = s > 0 ? 0 : 1;
  else if (h.dir < 2 && Math.abs(c) > 0.1) { /* diagonal: behåll */ }
}
function startAtk(h, def, combo) {
  h.state = 'atk'; h.t = 0; h.atk = def; h.combo = combo; h.queued = false; h.hitSet = new Set(); h.side = -h.side; h.arc = null; h.slammed = false; h.glint = false;
  Sfx.swing(def.heavy);
}
function heroInput(h, dt, inp) {
  let ix = (inp.right ? 1 : 0) - (inp.left ? 1 : 0), iy = (inp.down ? 1 : 0) - (inp.up ? 1 : 0);
  const free = h.state === 'idle';
  h.moving = false;
  if (free) {
    if (ix || iy) { const a = Math.atan2(iy, ix); setDir(h, a); const sp = heroSpeed(h) * dt; moveBody(h, Math.cos(a) * sp, Math.sin(a) * sp, 4); h.moving = true; h.wt += dt; }
    else h.wt += dt;
    h.comboT = (h.comboT || 0) - dt;
    if (hit('light')) startAtk(h, ATK[h.cls][h.comboT > 0 ? h.combo % 4 : 0], h.comboT > 0 ? h.combo : 0);
    else if (hit('heavy') && h.st >= 25) { h.st -= 25; startAtk(h, HEAVY[h.cls], 0); }
    else if (hit('roll')) tryRoll(h, ix, iy);
    else if (hit('bolt') && h.mana >= 34) { h.mana -= 34; h.state = 'cast'; h.t = 0; h.shot = false; h.kast = false; mark('rune', h.x, h.y, 14, RUNE, 0.5); }
    else if (hit('wrath') && h.rage >= 100) goWrath(h);
    else if (hit('skill1') && hasSkill(h, 0)) useSkill(h, 0);
    else if (hit('skill2') && hasSkill(h, 1)) useSkill(h, 1);
    else if (hit('flask') && h.flasks > 0 && h.hp < heroMaxHp(h)) { h.flasks--; h.hp = Math.min(heroMaxHp(h), h.hp + 45); burst(h.x, h.y - 10, 14, ['#ff8a7a', '#e02a2a', '#8a0e16'], 40, 0.6); shock(h.x, h.y, 3, 16, 0.3, ['#8a0e16', '#e02a2a', '#ff8a7a'], 2); for (let i = 0; i < 3; i++) twinkle(h.x - 8 + i * 8, h.y - 14 - (i & 1) * 8, '#ff8a7a', 0.3 + i * 0.08); floatText(h.x, h.y - 26, '+45', '#ff8a7a'); Sfx.heal(); }
  } else if (h.state === 'atk') {
    if (hit('light')) h.queued = true;
    if (hit('roll') && h.t > h.atk.a1) tryRoll(h, ix, iy);
    if (ix || iy) h.aim = Math.atan2(iy, ix);
  }
}
function tryRoll(h, ix, iy) {
  const cost = 22 * (1 - 0.04 * h.at.agi);
  if (h.st < cost) return;
  h.st -= cost; h.state = 'roll'; h.t = 0; h.inv = Math.max(h.inv, 0.36);
  h.ra = (ix || iy) ? Math.atan2(iy, ix) : h.fa; setDir(h, h.ra); Sfx.roll();
  // avstamp: dammstöt bakåt
  const ba = h.ra + Math.PI;
  for (let i = -1; i <= 1; i++) puff(h.x + Math.cos(ba) * 3, h.y + Math.sin(ba) * 2, Math.cos(ba + i * 0.7) * 60, Math.sin(ba + i * 0.7) * 42, i ? 3 : 4, 0.4 + Math.random() * 0.1);
  shock(h.x, h.y, 2, 11, 0.2, DUST, 2);
  for (let i = 0; i < 6; i++) part(h.x, h.y, Math.cos(ba + (Math.random() - 0.5) * 1.6) * (30 + Math.random() * 50), Math.sin(ba + (Math.random() - 0.5) * 1.6) * 30 - 20, 0.3 + Math.random() * 0.2, DUST[1 + ((Math.random() * 2) | 0)], 160);
}
function goWrath(h) {
  const fc = FXC[h.cls ? 4 : 1];
  h.rage = 0; h.wrath = 7; h.inv = Math.max(h.inv, 0.6); G.shake = 9; G.stop = 0.16;
  pillar(h.x, h.y, h.cls ? ['#f0b030', '#ffe690', '#ffffff'] : ['#5a1006', '#d8400e', '#ff9a2a'], 1.0); G.flash = 0.2;
  ring(h.x, h.y - 6, 4, 70, 0.5, fc[2]); burst(h.x, h.y - 10, 30, fc, 120, 0.8);
  shock(h.x, h.y, 4, 64, 0.5, fc, 6); shock(h.x, h.y, 4, 44, 0.45, fc, 3, 0.14); puffRing(h.x, h.y, 8, 60, 3);
  emberShower(h.x, h.y - 4, 36, fc, 90, 60);
  if (h.cls) { mark('star', h.x, h.y, 30, FXC[3], 2.4); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283 + 0.3; ray(h.x + Math.cos(a) * 34, h.y + Math.sin(a) * 26, 120, i & 1 ? 1 : 2, fc, 0.4, 0.05 + i * 0.045); twinkle(h.x + Math.cos(a) * 22, h.y - 14 + Math.sin(a) * 16, '#ffe690', 0.3 + i * 0.05); } }
  else { crackMark(h.x, h.y, 34, fc, 2.8, 9); mark('scorch', h.x, h.y, 20, null, 4); gibBurst(h.x, h.y, 2, 0, 8, 90, ['stoneA', 'stoneB', 'stoneC'], null, 6.283, true); }
  floatText(h.x, h.y - 34, 'VREDE', h.cls ? '#ffe6a0' : '#ffb04a', true, h.cls ? 2 : 1); Sfx.wrath();
  for (const m of G.mons) if (!m.dead && dist(m.x, m.y, h.x, h.y) < 70) hitMon(m, heroDmg(h, 30), Math.atan2(m.y - h.y, m.x - h.x), true, h);
}
function useSkill(h, i) {
  const id = SKILLS[h.cls][i].id, fc = FXC[heroFx(h)];
  if (id === 'virvel') { if (h.st < 30) return; h.st -= 30; h.state = 'virvel'; h.t = 0; h.tick = 0; h.spun = false; h.gT = 0; }
  else if (id === 'fall') { if (h.mana < 25) return; h.mana -= 25; h.state = 'fall'; h.t = 0; h.slammed = false; h.gT = 0; h.inv = Math.max(h.inv, 0.5); h.fx0 = h.x; h.fy0 = h.y; puffRing(h.x, h.y, 5, 30, 2); shock(h.x, h.y, 2, 12, 0.22, DUST, 2); }
  else if (id === 'kast') {
    if (h.mana < 25) return; h.mana -= 25; G.shots.push({ kind: 'hammer', x: h.x, y: h.y - 8, a: h.fa, t: 0, owner: h, hitT: new Map(), spin: 0 }); Sfx.swing(true); h.state = 'cast'; h.t = 0.1; h.shot = true; h.kast = true;
    shock(h.x + Math.cos(h.fa) * 8, h.y + Math.sin(h.fa) * 6, 2, 14, 0.25, fc, 2); twinkle(h.x + Math.cos(h.fa) * 12, h.y - 10 + Math.sin(h.fa) * 9, '#ffe690', 0.25);
  }
  else if (id === 'vigd') {
    if (h.mana < 40) return; h.mana -= 40; G.zones.push({ x: h.x, y: h.y, r: 34, t: 7, tick: 0, owner: h }); if (G.zones.length > 4) G.zones.shift(); ring(h.x, h.y, 4, 34, 0.4, '#ffd060'); Sfx.holy();
    mark('star', h.x, h.y, 31, FXC[3], 7); shock(h.x, h.y, 4, 36, 0.45, FXC[3], 5); pillar(h.x, h.y, ['#a06a10', '#f0b030', '#fff6d0'], 0.45);
    for (let k = 0; k < 6; k++) { const a = k / 6 * 6.283 + 0.5; ray(h.x + Math.cos(a) * 30, h.y + Math.sin(a) * 24, 110, k & 1 ? 1 : 2, FXC[4], 0.4, k * 0.06); twinkle(h.x + Math.cos(a) * 18, h.y - 12 + Math.sin(a) * 14, '#fff6d0', 0.35 + k * 0.06); }
    emberShower(h.x, h.y, 16, FXC[4], 50, 30); h.state = 'cast'; h.t = 0.1; h.shot = true; h.kast = true;
  }
}
function gainXp(h, n) {
  h.xp += n; floatText(h.x, h.y - 30, '+' + n + ' XP', '#c8963c');
  while (h.xp >= xpNeed(h.lvl)) {
    h.xp -= xpNeed(h.lvl); h.lvl++; h.ap += 3; h.hp = heroMaxHp(h); h.mana = heroMaxMana(h); h.lvlT = 2.6;
    pillar(h.x, h.y, ['#c8963c', '#ffe6a0', '#ffffff'], 0.9); ring(h.x, h.y - 6, 4, 60, 0.6, '#ffe6a0'); burst(h.x, h.y - 10, 30, ['#ffe6a0', '#c8963c', '#ffffff'], 90, 0.9); Sfx.lvl();
    shock(h.x, h.y, 4, 50, 0.5, ['#c8963c', '#ffe6a0', '#ffffff'], 4); for (let i = 0; i < 6; i++) twinkle(h.x + Math.cos(i * 1.05) * 20, h.y - 14 + Math.sin(i * 1.05) * 14, '#ffe6a0', 0.3 + i * 0.07);
    banner('NIVÅ ' + h.lvl, 'NYA POÄNG ATT FÖRDELA · TAB');
    for (let i = 0; i < 2; i++) if (SKILLS[h.cls][i].lvl === h.lvl) banner('NY FÖRMÅGA: ' + SKILLS[h.cls][i].name, 'TANGENT ' + (i ? 'P' : 'O'));
  }
}
function hurtHero(h, dmg, fromX, fromY, kb) {
  if (h.inv > 0 || h.dead || h.state === 'rest') return false;
  if (h.wrath > 0 && h.cls === 1) dmg *= 0.6;
  // Paladinen blockerar framifrån under sköldstötens gardfönster
  if (h.cls === 1 && h.state === 'atk' && h.atk.bash && h.t < 0.2 && Math.abs(angDiff(Math.atan2(fromY - h.y, fromX - h.x), h.fa)) < 1.2) {
    floatText(h.x, h.y - 28, 'BLOCKERAD', '#ffe6a0'); h.rage = Math.min(100, h.rage + 4); h.inv = 0.3; burst(h.x, h.y - 10, 8, FXC[3], 60, 0.3);
    const bx = h.x + Math.cos(h.fa) * 9, by = h.y - 10 + Math.sin(h.fa) * 7; hitStar(bx, by, '#ffe690', true); shock(h.x + Math.cos(h.fa) * 8, h.y + Math.sin(h.fa) * 6, 2, 14, 0.2, FXC[3], 2); for (let i = 0; i < 8; i++) part(bx, by, Math.cos(h.fa + (Math.random() - 0.5) * 2.4) * (60 + Math.random() * 80), Math.sin(h.fa + (Math.random() - 0.5) * 2.4) * 70 - 20, 0.2 + Math.random() * 0.2, i % 3 ? '#ffe690' : '#ffffff', 200);
    G.stop = Math.max(G.stop, 0.05); G.shake = Math.max(G.shake, 3); Sfx.clang(); return false;
  }
  const a = Math.atan2(h.y - fromY, h.x - fromX);
  h.hp -= dmg; h.inv = 0.7; h.hurtInv = 0.7; h.flash = 0.16; hitStar(h.x, h.y - 10, '#ff2a4a', true); gash(h.x, h.y - 10, a + 1.2, 11, '#ff2a4a', 0.14); G.shake = Math.max(G.shake, 5); G.stop = 0.07;
  h.kx = Math.cos(a) * (kb || 120); h.ky = Math.sin(a) * (kb || 120); h.ha = a;
  bloodSpray(h.x, h.y, 11, a, clamp(Math.round(dmg * 0.7), 5, 14), 110, GORE.red, 1.1); burst(h.x, h.y - 10, 5, FXC[2], 70, 0.35, 200);
  ghost(heroFrame(h.cls, h.wrath > 0 ? 1 : 0, h.dir, 'hurt', 0), h.x - HW / 2, h.y - HFY, '#8c1420', 0.2);
  floatText(h.x, h.y - 28, Math.round(dmg), '#ff5a4a'); Sfx.hurt();
  if (h.state !== 'atk' || !h.atk.heavy) { h.state = 'hurt'; h.t = 0; }
  if (h.hp <= 0) {
    h.hp = 0; h.dead = true; h.state = 'dead'; h.t = 0; h.wrath = 0; h.fell = false; h.poolT = 0; G.shake = 12; G.stop = 0.28; Sfx.die();
    bloodSpray(h.x, h.y, 12, a, 26, 150, GORE.red, 1.6, 1.4); bloodSpray(h.x, h.y, 12, 0, 10, 60, GORE.red, 6.283, 1.6);
    shock(h.x, h.y, 3, 34, 0.4, [GORE.red[1], GORE.red[3], '#ffffff'], 4); gash(h.x, h.y - 10, a - 1.2, 16, '#ffffff', 0.2);
    // vapnet slungas ur handen: svärdet står kvar i jorden, hammaren blir liggande
    gib(h.x, h.y, 10, Math.cos(a) * 55 + (Math.random() - 0.5) * 30, Math.sin(a) * 40 + (Math.random() - 0.5) * 20, 170, null, null, { own: h, ai: h.cls ? 1 : 9, len: h.cls ? 9 : 24, stay: 1e9, land: q => { G.shake = Math.max(G.shake, 2.5); puffRing(q.x, q.y, 4, 22, 2); Sfx.clang(); } });
  }
  return true;
}
// Den döde: faller ihop, blodet breder ut sig, bleka ljus stiger ur kroppen
function deathFx(h, dt) {
  if (!h.fell && h.t >= 0.45) { h.fell = true; G.shake = Math.max(G.shake, 4); puffRing(h.x, h.y, 6, 34, 3); bloodPool(h.x, h.y + 1, 5, GORE.red); bloodSpray(h.x, h.y, 3, 0, 8, 50, GORE.red, 6.283, 0.8); }
  if (h.fell) {
    h.poolT -= dt;
    if (h.t < 4 && h.poolT <= 0) { h.poolT = 0.55; bloodDecal(h.x + (Math.random() - 0.5) * 12, h.y + 1 + Math.random() * 2, 3 + Math.min(4, h.t), GORE.red[Math.random() < 0.7 ? 0 : 1]); }
    if (Math.random() < dt * 5) part(h.x + (Math.random() - 0.5) * 16, h.y - 2 - Math.random() * 5, (Math.random() - 0.5) * 6, -12 - Math.random() * 12, 1 + Math.random() * 0.6, Math.random() < 0.3 ? '#f4fbe2' : Math.random() < 0.5 ? '#9ccfa8' : '#3fd0c0');
    if (Math.random() < dt * 0.9) twinkle(h.x + (Math.random() - 0.5) * 18, h.y - 6 - Math.random() * 14, '#9ccfa8', 0.4);
  }
}
// Huggets förlopp: ansats (drar tillbaka), genomslag (snabbt, bromsar in), eftersläng och återhämtning
function atkSwing(h) {
  const d = h.atk, t = h.t, s = h.side, t0 = Math.max(0.02, d.a0 - 0.06), t1 = d.a1 + 0.02;
  const w = clamp(t / t0, 0, 1), we = w * w * (3 - 2 * w), k = clamp((t - t0) / (t1 - t0), 0, 1), e = d.arc > 6 ? k * k * (3 - 2 * k) : 1 - Math.pow(1 - k, 2.4);
  const r = clamp((t - t1) / Math.max(0.01, d.dur - t1), 0, 1), re = r * r * (3 - 2 * r);
  let a, thr = 0, lift = 0;
  if (d.bash) a = h.fa + s * (1.9 + 0.3 * we - 0.5 * e + 0.3 * re);
  else if (d.thrust) { a = h.fa + s * 0.3 * we * (1 - e); thr = -5 * we + 14 * e - 7 * re; }
  else {
    const half = d.arc > 6 ? Math.PI : d.arc / 2, A0 = h.fa - s * (d.slam ? d.arc * 0.85 : half), A1 = h.fa + s * (d.slam ? d.arc * 0.15 : half);
    a = A0 - s * 0.5 * we + (A1 + s * 0.28 - A0 + s * 0.5) * e - s * 0.22 * re;
    if (d.slam) lift = (d.heavy ? 9 : 7) * we * (1 - e * e);
  }
  return { a, thr, lift, we, k, e, r, re, t0, t1, f: t < t0 ? 0 : t < t1 + 0.05 ? 1 : 2 };
}
// Vinkeln vapnet har just nu (för ritning och träff)
function weaponAngle(h) {
  if (h.state === 'atk') return atkSwing(h).a;
  if (h.state === 'virvel') return h.t < 0.14 ? h.fa - 1.5 * (h.t / 0.14) : h.fa - 1.5 + (h.t - 0.14) * 17;
  if (h.state === 'fall') { const k = clamp(h.t / 0.36, 0, 1); return h.fa - h.side * 2.6 * (1 - k * k * k); }
  if (h.state === 'cast') return h.fa - (h.kast ? 1.9 - clamp((h.t - 0.1) / 0.1, 0, 1) * 2.3 : 0.9);
  const sw = h.moving ? Math.sin(h.wt * 9) * 0.08 : 0;
  return [-1.0, -2.1, -2.25, -0.9][h.dir] + sw;
}
function sweepHit(h, def, reach, arc, cx, cy) {
  for (const m of G.mons) {
    if (m.dead || h.hitSet.has(m)) continue;
    const d = dist(cx, cy, m.x, m.y - 4); if (d > reach + m.r) continue;
    const a = Math.atan2(m.y - 4 - cy, m.x - cx);
    if (arc < 6 && d > 8 && Math.abs(angDiff(a, h.fa)) > arc / 2 + 0.25) continue;
    h.hitSet.add(m);
    const res = hitMon(m, heroDmg(h, def.dmg), a, !!def.heavy, h, def);
    if (res) { h.rage = Math.min(100, h.rage + (h.wrath > 0 ? 0 : def.rg)); G.stop = Math.max(G.stop, def.heavy ? 0.1 : def.slam ? 0.07 : 0.045); G.shake = Math.max(G.shake, def.heavy ? 6.5 : def.slam ? 4.5 : 2.5); }
  }
}
function updateHero(h, dt, inp) {
  h.inv -= dt; h.flash -= dt; h.lvlT -= dt; h.hurtInv = (h.hurtInv || 0) - dt; capeUpdate(h, dt);
  if (h.dead) { h.t += dt; deathFx(h, dt); return; }
  const mhp = heroMaxHp(h), mmana = heroMaxMana(h);
  h.st = Math.min(100, h.st + 30 * dt * (h.state === 'idle' ? 1 : 0.4)); h.mana = Math.min(mmana, h.mana + 9 * (1 + 0.1 * h.at.ene) * dt);
  if (h.wrath > 0) {
    h.wrath -= dt; if (Math.random() < dt * 30) part(h.x + (Math.random() - 0.5) * 12, h.y - Math.random() * 20, 0, -30, 0.5, FXC[h.cls ? 4 : 1][(Math.random() * 3) | 0]);
    if (h.wrath <= 0) { puffRing(h.x, h.y, 5, 30, 2); shock(h.x, h.y, 3, 22, 0.3, FXC[h.cls ? 3 : 0], 2); }
    else if (h.moving && h.state === 'idle') { h.wgT = (h.wgT || 0) - dt; if (h.wgT <= 0) { h.wgT = 0.1; ghost(heroFrame(h.cls, 1, h.dir, 'walk', Math.floor(h.wt * 12) % 6), h.x - HW / 2, h.y - HFY, FXC[h.cls ? 3 : 1][h.cls ? 1 : 0], 0.2); } }
  }
  if (h.kx || h.ky) { moveBody(h, h.kx * dt, h.ky * dt, 4); h.kx *= Math.pow(0.002, dt); h.ky *= Math.pow(0.002, dt); if (Math.abs(h.kx) + Math.abs(h.ky) < 4) h.kx = h.ky = 0; }
  heroInput(h, dt, inp);
  h.t += dt;
  const cx = h.x, cy = h.y - 6, form = h.wrath > 0 ? 1 : 0, fc = FXC[heroFx(h)];
  switch (h.state) {
    case 'atk': {
      const d = h.atk, sw = atkSwing(h);
      if (h.t < d.a0 && h.aim != null && h.t < 0.05) { setDir(h, h.aim); }
      if (h.t > d.a0 - 0.04 && h.t < d.a1) moveBody(h, Math.cos(h.fa) * d.lunge * dt, Math.sin(h.fa) * d.lunge * dt, 4);
      const tipx = cx + Math.cos(sw.a) * (d.reach - 6), tipy = cy - 4 - sw.lift + Math.sin(sw.a) * (d.reach - 6) * 0.82;
      // ansats till tunga hugg: glöd dras in mot vapnet, eggen blänker till strax före hugget
      if ((d.heavy || d.slam) && h.t < sw.t0) {
        if (Math.random() < dt * (d.heavy ? 46 : 24)) { const a = Math.random() * 6.283, r = 12 + Math.random() * 10; part(tipx + Math.cos(a) * r, tipy + Math.sin(a) * r * 0.8, -Math.cos(a) * r * 4, -Math.sin(a) * r * 3.2, 0.22, fc[1 + ((Math.random() * 2) | 0)]); }
        if (!h.glint && h.t >= sw.t0 - 0.1) { h.glint = true; hitStar(tipx, tipy, fc[2], d.heavy); }
      }
      // huggbågen följer vapnet och blir sedan hängande kvar i luften
      if (h.t >= sw.t0 && h.t <= sw.t1 + 0.03) {
        if (!h.arc) { const L = d.heavy || d.slam ? 0.22 : 0.16; h.arc = { h, live: true, kind: d.bash ? 'bash' : d.thrust ? 'thrust' : 'arc', x: h.x, y: h.y - 10, as: sw.a, a0: sw.a, a1: sw.a, R: d.reach - 2, cols: fc, wide: d.heavy ? 10 : d.slam ? 8 : d.bash ? 5 : d.thrust ? 4 : 6, inner: d.heavy ? 11 : 0, life: L, max: L, span: d.arc > 6 ? 3.4 : Math.min(d.arc * 0.85, 2.4) }; G.arcs.push(h.arc); }
        const A = h.arc; A.x = h.x; A.y = h.y - 10 - Math.round(sw.lift);
        if (A.kind === 'arc') { A.a1 = sw.a; A.a0 = sw.a - h.side * Math.min(Math.abs(sw.a - A.as), A.span); }
        else if (A.kind === 'thrust') { A.a1 = h.fa; A.R = Math.round((d.reach + 8) * Math.max(0.35, sw.e)); }
        else { A.a1 = h.fa; A.R = Math.round(d.reach - 5 + 7 * sw.e); }
      } else if (h.arc && h.arc.live && h.t > sw.t1 + 0.03) {
        const A = h.arc; A.live = false;
        if (A.kind === 'arc') for (let i = 0; i < (h.cls ? 3 : 2); i++) { const a = A.a0 + (A.a1 - A.a0) * Math.random(); twinkle(A.x + Math.cos(a) * (A.R - 2), A.y + Math.sin(a) * (A.R - 2) * 0.82, fc[2], 0.22 + i * 0.07); }
      }
      if (h.t >= d.a0 && h.t <= d.a1) {
        sweepHit(h, d, d.reach, d.arc, cx, cy);
        for (let i = 0; i < 2; i++) part(tipx + (Math.random() - 0.5) * 6, tipy + (Math.random() - 0.5) * 6, (Math.random() - 0.5) * 30, -10 - Math.random() * 30, 0.3 + Math.random() * 0.3, Math.random() < 0.3 ? (h.cls ? '#ffffff' : '#ffe0a0') : fc[1 + ((Math.random() * 2) | 0)], -40);
        if (d.slam || d.heavy || d.arc > 6) { h.gT = (h.gT || 0) - dt; if (h.gT <= 0) { h.gT = 0.04; ghost(heroFrame(h.cls, form, h.dir, 'atk', 1), h.x - HW / 2, h.y - HFY, fc[0], 0.18); } }
      }
      if (d.slam && !h.slammed && h.t >= d.a1) {
        h.slammed = true; const sx = cx + Math.cos(h.fa) * (d.reach - 8), sy = cy + Math.sin(h.fa) * (d.reach - 8) + 6;
        ring(sx, sy, 3, d.heavy ? 26 : 16, 0.3, fc[2]); burst(sx, sy, d.heavy ? 12 : 7, ['#687070', '#4c5354', fc[1]], 70, 0.5, 220); G.shake = Math.max(G.shake, d.heavy ? 7 : 3.5); Sfx.slam();
        crackMark(sx, sy, d.heavy ? 24 : 15, fc, d.heavy ? 2.4 : 1.5, d.heavy ? 8 : 6); shock(sx, sy, 3, d.heavy ? 32 : 20, 0.32, fc, d.heavy ? 5 : 3);
        gibBurst(sx, sy, 2, h.fa, d.heavy ? 7 : 4, 75, ['stoneA', 'stoneB', 'stoneC'], null, 4, true); puffRing(sx, sy, d.heavy ? 6 : 4, 36, d.heavy ? 3 : 2);
        if (h.cls) { ray(sx, sy, 120, d.heavy ? 3 : 2, FXC[4], 0.36); for (let i = 0; i < (d.heavy ? 4 : 2); i++) { const a = h.fa + (i - (d.heavy ? 1.5 : 0.5)) * 1.3; ray(sx + Math.cos(a) * 15, sy + Math.sin(a) * 11, 90, 1, FXC[4], 0.3, 0.06 + i * 0.04); } mark('star', sx, sy, d.heavy ? 18 : 12, FXC[3], d.heavy ? 1.4 : 0.9); emberShower(sx, sy, d.heavy ? 14 : 8, FXC[4], 50, 30); }
        else { emberShower(sx, sy, d.heavy ? 26 : 14, fc, 70, 55); if (d.heavy) mark('scorch', sx, sy, 15, null, 3.5); }
        if (d.heavy && h.cls === 1) G.shots.push({ kind: 'wave', x: sx, y: sy, a: h.fa, t: 0, owner: h, hitT: new Map() });
      }
      if (h.t >= d.dur || (h.queued && h.t >= d.a1 + 0.05 && !d.heavy)) {
        const nxt = d.heavy ? 0 : (h.combo + 1) % 4; h.slammed = false;
        if (h.arc) h.arc.live = false;
        if (h.queued && !d.heavy) { if (h.aim != null) setDir(h, h.aim); startAtk(h, ATK[h.cls][nxt], nxt); }
        else { h.state = 'idle'; h.combo = nxt; h.comboT = 0.45; h.atk = null; }
        h.aim = null;
      }
      break;
    }
    case 'roll': {
      const sp = h.t < 0.26 ? 200 : 90; moveBody(h, Math.cos(h.ra) * sp * dt, Math.sin(h.ra) * sp * dt, 4);
      if (Math.random() < dt * 60) part(h.x + (Math.random() - 0.5) * 8, h.y, (Math.random() - 0.5) * 24 - Math.cos(h.ra) * 20, -12 - Math.sin(h.ra) * 14, 0.35, DUST[1 + ((Math.random() * 2) | 0)], 0, Math.random() < 0.3 ? 2 : 1);
      h.gT = (h.gT || 0) - dt; if (h.gT <= 0) { h.gT = 0.045; ghost(heroFrame(h.cls, form, h.dir, 'roll', Math.floor(h.t / 0.085) % 4), h.x - HW / 2, h.y - HFY, fc[h.t < 0.15 ? 1 : 0], 0.2); }
      if (h.t >= 0.34) {   // landning: dammpuff åt sidorna
        h.state = 'idle';
        for (const s of [-1, 1]) puff(h.x, h.y + 1, Math.cos(h.ra + s * 1.5708) * 40 + Math.cos(h.ra) * 14, Math.sin(h.ra + s * 1.5708) * 28 + Math.sin(h.ra) * 10, 3, 0.34);
        puff(h.x + Math.cos(h.ra) * 4, h.y + 1, Math.cos(h.ra) * 30, Math.sin(h.ra) * 20, 3, 0.3); shock(h.x, h.y, 2, 12, 0.2, DUST, 2);
      }
      break;
    }
    case 'hurt': if (h.t >= 0.22) h.state = 'idle'; break;
    case 'cast': {
      const hx = cx + Math.cos(h.fa) * 9, hy = cy - 4 + Math.sin(h.fa) * 7;
      if (!h.shot && Math.random() < dt * 70) { const a = Math.random() * 6.283, r = 9 + Math.random() * 7; part(hx + Math.cos(a) * r, hy + Math.sin(a) * r, -Math.cos(a) * r * 5, -Math.sin(a) * r * 5, 0.18, RUNE[1 + ((Math.random() * 2) | 0)]); }
      if (!h.shot && h.t >= 0.16) { h.shot = true; G.shots.push({ kind: 'bolt', x: cx + Math.cos(h.fa) * 8, y: cy - 2 + Math.sin(h.fa) * 8, a: h.fa, t: 0, owner: h }); Sfx.bolt(); hitStar(hx, hy, RUNE[2], false); shock(h.x + Math.cos(h.fa) * 6, h.y + Math.sin(h.fa) * 5, 2, 12, 0.2, RUNE, 2); for (let i = 0; i < 6; i++) part(hx, hy, Math.cos(h.fa + (Math.random() - 0.5) * 1.6) * (40 + Math.random() * 60), Math.sin(h.fa + (Math.random() - 0.5) * 1.6) * (40 + Math.random() * 60), 0.2 + Math.random() * 0.15, RUNE[1 + (i & 1)]); }
      if (h.t >= 0.34) h.state = 'idle';
      break;
    }
    case 'virvel': {
      h.tick -= dt;
      if (!h.spun && h.t > 0.14) { h.spun = true; puffRing(h.x, h.y, 7, 50, 2); shock(h.x, h.y, 4, 36, 0.3, fc, 3); }
      if (h.t > 0.14) {
        const wa = weaponAngle(h), sp = 1;
        for (let i = 0; i < 2; i++) { const a = wa + i * Math.PI, r = 30; part(h.x + Math.cos(a) * r, cy - 4 + Math.sin(a) * r * 0.82, -Math.sin(a) * 70 * sp + Math.cos(a) * 30, Math.cos(a) * 56 * sp + Math.sin(a) * 24 - 16, 0.25 + Math.random() * 0.3, Math.random() < 0.25 ? '#ffe0a0' : fc[1 + ((Math.random() * 2) | 0)], -30, Math.random() < 0.2 ? 2 : 1); }
        h.gT = (h.gT || 0) - dt; if (h.gT <= 0) { h.gT = 0.07; ghost(heroFrame(h.cls, form, [2, 0, 3, 1][Math.floor(h.t * 11) % 4], 'atk', 1), h.x - HW / 2, h.y - HFY, fc[0], 0.16); }
      }
      if (h.t > 0.14 && h.tick <= 0) { h.tick = 0.11; h.hitSet = new Set(); sweepHit(h, { dmg: 22, rg: 3, spin: true }, 36, 6.283, cx, cy); for (const m of G.mons) if (!m.dead && dist(m.x, m.y, h.x, h.y) < 50 && MON_INFO[m.type].r < 6) { m.kx -= (m.x - h.x) * 1.5; m.ky -= (m.y - h.y) * 1.5; } Sfx.swing(); }
      const ix = (inp.right ? 1 : 0) - (inp.left ? 1 : 0), iy = (inp.down ? 1 : 0) - (inp.up ? 1 : 0);
      if (ix || iy) { const a = Math.atan2(iy, ix); moveBody(h, Math.cos(a) * 40 * dt, Math.sin(a) * 40 * dt, 4); }
      if (h.t >= 0.9) { h.state = 'idle'; shock(h.x, h.y, 6, 40, 0.3, fc, 2); emberShower(h.x, h.y - 6, 14, fc, 80, 30); }
      break;
    }
    case 'fall': {
      if (h.t < 0.36) {
        moveBody(h, Math.cos(h.fa) * 170 * dt, Math.sin(h.fa) * 170 * dt, 4);
        h.gT = (h.gT || 0) - dt; if (h.gT <= 0) { h.gT = 0.045; ghost(heroFrame(h.cls, form, h.dir, 'atk', 0), h.x - HW / 2, h.y - HFY - heroJump(h), fc[0], 0.2); }
        if (Math.random() < dt * 40) part(h.x + (Math.random() - 0.5) * 8, h.y - heroJump(h) - 8, (Math.random() - 0.5) * 20, 10, 0.3, fc[1 + ((Math.random() * 2) | 0)]);
      } else if (!h.slammed) {
        h.slammed = true; h.hitSet = new Set(); sweepHit(h, { dmg: 70, rg: 10, heavy: true, slam: true }, 40, 6.283, cx, cy);
        const sx = h.x + Math.cos(h.fa) * 10, sy = h.y + Math.sin(h.fa) * 8;
        ring(h.x, h.y, 4, 40, 0.35, fc[2]); burst(sx, sy, 14, ['#687070', fc[1], fc[2]], 110, 0.6, 240); G.shake = 9; Sfx.slam();
        crackMark(sx, sy, 32, fc, 2.8, 9); mark('scorch', sx, sy, 18, null, 4); shock(sx, sy, 4, 42, 0.36, fc, 6); shock(sx, sy, 4, 28, 0.36, fc, 3, 0.1);
        gibBurst(sx, sy, 2, 0, 9, 100, ['stoneA', 'stoneB', 'stoneC'], null, 6.283, true); puffRing(sx, sy, 8, 56, 3); emberShower(sx, sy, 30, fc, 90, 60);
        G.arcs.push({ kind: 'arc', x: h.x, y: h.y - 10, a0: h.fa - h.side * 2.3, a1: h.fa, R: 36, cols: fc, wide: 10, inner: 11, life: 0.22, max: 0.22 });
        G.stop = Math.max(G.stop, 0.06);
      }
      if (h.t >= 0.62) { h.state = 'idle'; h.slammed = false; }
      break;
    }
  }
  if (h.moving) { h.dustT = (h.dustT || 0) - dt; if (h.dustT <= 0) { h.dustT = 0.2; part(h.x - Math.cos(h.fa) * 3, h.y + 1, -Math.cos(h.fa) * 8, -6, 0.3, '#3b4144'); } }
  // paladinens fotspår av ljus
  if (h.cls === 1 && h.moving) { h.stepD += dt; if (h.stepD > 0.3) { h.stepD = 0; part(h.x, h.y, 0, 0, 0.8, '#c88a1c'); } }
  // själar
  for (let i = G.souls.length - 1; i >= 0; i--) {
    const s = G.souls[i]; s.t += dt;
    if (s.t < 0.35) { s.x += s.vx * dt; s.y += s.vy * dt; s.vx *= 0.9; s.vy *= 0.9; }
    else { const a = Math.atan2(h.y - 10 - s.y, h.x - s.x), sp = 60 + s.t * 220; s.x += Math.cos(a) * sp * dt; s.y += Math.sin(a) * sp * dt; if (dist(s.x, s.y, h.x, h.y - 10) < 6) { h.hp = Math.min(mhp, h.hp + 2); h.mana = Math.min(mmana, h.mana + 6); G.souls.splice(i, 1); twinkle(h.x, h.y - 12, '#bff8ee', 0.2); Sfx.soul(); } }
  }
}
function heroJump(h) { return h.state === 'fall' && h.t < 0.36 ? Math.round(Math.sin(h.t / 0.36 * Math.PI) * 14) : 0; }
function drawHero(g, h, t) {
  const form = h.wrath > 0 ? 1 : 0, pal = (form ? HPALW : HPAL)[h.cls], fc = FXC[heroFx(h)];
  let anim = 'idle', f = Math.floor(h.wt * 2.2) % 2, dir = h.dir, bo = 0, lift = 0, thr = 0, jx = 0;
  const sw = h.state === 'atk' && !h.dead ? atkSwing(h) : null;
  if (h.dead) { anim = 'dead'; f = h.t < 0.45 ? 0 : 1; if (h.t < 0.4) jx = Math.floor(h.t * 30) % 2 ? 1 : -1; }
  else if (h.state === 'roll') { anim = 'roll'; f = Math.floor(h.t / 0.085) % 4; }
  else if (h.state === 'hurt') { anim = 'hurt'; f = 0; if (h.t < 0.1) jx = Math.floor(h.t * 50) % 2 ? 1 : -1; }
  else if (sw) {
    anim = 'atk'; f = sw.f; bo = h.t < sw.t0 ? -2 * sw.we : (h.atk.bash ? 4 : 2) * (1 - sw.re); lift = sw.lift; thr = sw.thr;
    if (h.atk.arc > 6 && sw.k > 0 && sw.k < 1) { const O = [2, 0, 3, 1]; dir = O[(O.indexOf(h.dir) + h.side * Math.floor(sw.e * 4) + 8) % 4]; }
  }
  else if (h.state === 'virvel') { anim = 'atk'; f = h.t < 0.14 ? 0 : 1; if (h.t >= 0.14) dir = [2, 0, 3, 1][Math.floor(h.t * 11) % 4]; else bo = -2; }
  else if (h.state === 'cast') { anim = 'atk'; f = h.t < 0.16 ? 0 : h.t < 0.28 ? 1 : 2; bo = h.t < 0.16 ? -1 : 1; }
  else if (h.state === 'fall') { anim = 'atk'; f = h.t < 0.36 ? 0 : h.t < 0.5 ? 1 : 2; lift = h.t < 0.36 ? 6 : 0; }
  else if (h.moving) { anim = 'walk'; f = Math.floor(h.wt * 12) % 6; }
  const jy = heroJump(h), X = Math.round(h.x + Math.cos(h.fa) * bo) + jx, Y = Math.round(h.y + Math.sin(h.fa) * bo * 0.8) - jy;
  if (h.hurtInv > 0 && h.hurtInv < 0.6 && !h.dead && Math.floor(t * 20) % 2) return;   // blinkar efter träff
  if (form && !h.dead) drawWrathAura(g, h, t);
  if (anim === 'walk' && (f === 0 || f === 3) && h.stepF !== f) { part(h.x - Math.cos(h.fa) * 3, h.y, -Math.cos(h.fa) * 10 + (Math.random() - 0.5) * 8, -8, 0.28, '#574937', 60); part(h.x, h.y, (Math.random() - 0.5) * 12, -5, 0.22, '#3b3227', 60); }
  h.stepF = anim === 'walk' ? f : -1;
  let body = heroFrame(h.cls, form, dir, anim, f);
  const tint = h.flash > 0.08 ? '#ffffff' : h.flash > 0 ? '#ff2a4a' : null;
  if (tint) body = tinted('h' + h.cls + form + dir + anim + f, body, tint);
  const act = h.state === 'atk' || h.state === 'virvel' || h.state === 'fall' || h.state === 'cast';
  const showW = !h.dead && h.state !== 'roll' && !(h.cls === 1 && G.shots.some(s => s.kind === 'hammer' && s.owner === h));   // hammaren är borta medan den flyger
  const wa = weaponAngle(h), ai = angIdx(wa), wang = ai / WANG * Math.PI * 2, lv = h.rage / 100;
  const hx = X + Math.round(Math.cos(wang) * 4) + (act ? 0 : [3, -3, -2, 2][h.dir]) + Math.round(Math.cos(h.fa) * thr), hy = Y - 11 + Math.round(Math.sin(wang) * 3) + Math.round(Math.sin(h.fa) * thr * 0.82) - Math.round(lift);
  const behind = act ? Math.sin(wang) < -0.15 : h.dir !== 1;
  const drawW = () => {
    if (!showW) return;
    let w = weaponSprite(h.cls, form, ai, lv); if (tint) w = tinted('w' + h.cls + form + ai, w, tint);
    g.drawImage(w, hx - WSZ / 2, hy - WSZ / 2);
    if (lv > 0.15 || form || h.cls === 0) drawWeaponFire(g, hx, hy, wang, h.cls, form, Math.max(lv, h.cls ? 0.2 : 0.3), t);
    if (act && !tint) {   // handskarna om greppet
      const gx = hx + Math.round(Math.cos(wang) * 2), gy = hy + Math.round(Math.sin(wang) * 2);
      g.fillStyle = pal.d; g.fillRect(hx - 1, hy, 2, 2); g.fillStyle = pal.g; g.fillRect(hx - 1, hy - 1, 2, 2); g.fillStyle = pal.G; g.fillRect(hx, hy - 1, 1, 1);
      if (h.cls === 0 || (h.atk && !h.atk.bash && !h.atk.thrust)) { g.fillStyle = pal.g; g.fillRect(gx - 1, gy - 1, 2, 2); g.fillStyle = pal.G; g.fillRect(gx, gy - 1, 1, 1); }
    }
  };
  if (behind) drawW();
  if (dir !== 1) capeDraw(g, h, form);
  g.drawImage(body, X - HW / 2, Y - HFY);
  if (dir === 1) capeDraw(g, h, form);
  if (!behind) drawW();
  // virvelhugget: två motställda skäror som jagar varandra runt krigaren
  if (h.state === 'virvel' && h.t > 0.14) { const fd = h.t > 0.76 ? (h.t - 0.76) / 0.14 * 0.85 : 0; drawSlash(g, X, Y - 10, wa - 2.5, wa, 34, fc, 7, fd); drawSlash(g, X, Y - 10, wa + Math.PI - 1.7, wa + Math.PI, 29, fc, 4, Math.min(1, fd + 0.15)); }
  // runkulan som samlas i handen före skottet
  if (h.state === 'cast' && !h.shot) { const k = clamp(h.t / 0.16, 0, 1), r = 1 + Math.round(k * 2), ox = X + Math.round(Math.cos(h.fa) * 9), oy = Y - 11 + Math.round(Math.sin(h.fa) * 7); for (let j = -r; j <= r; j++) { const w = r - Math.abs(j); g.fillStyle = RUNE[1]; g.fillRect(ox - w, oy + j, w * 2 + 1, 1); } g.fillStyle = RUNE[2]; g.fillRect(ox - 1, oy, 3, 1); g.fillRect(ox, oy - 1, 1, 3); g.fillStyle = '#ffffff'; g.fillRect(ox, oy, 1, 1); }
}

// ---------- monster ----------
function spawnMon(type, x, y, elite, campI, k) {
  const I = MON_INFO[type];
  const m = { type, x, y, hx: x, hy: y, hp: I.hp * (elite ? 2.6 : 1), max: I.hp * (elite ? 2.6 : 1), r: I.r, state: 'idle', t: Math.random() * 2, fa: Math.random() * 6.28, dir: 0, elite: !!elite, flash: 0,
    kx: 0, ky: 0, blocks: 0, cd: 1 + Math.random(), wt: Math.random() * 3, aggro: false, wx: x, wy: y, campI, k, ta: 0, tx: 0, ty: 0, dives: 0, side: Math.random() < 0.5 ? 1 : -1, hitDone: false, showHp: 0 };
  G.mons.push(m); return m;
}
function monDir(m) { const c = Math.cos(m.fa), s = Math.sin(m.fa); m.dir = Math.abs(c) > Math.abs(s) ? (c > 0 ? 2 : 3) : (s > 0 ? 0 : 1); }
function monMove(m, a, sp, dt) {
  const dx = Math.cos(a) * sp * dt, dy = Math.sin(a) * sp * dt, ox = m.x, oy = m.y;
  moveBody(m, dx, dy, m.r - 1);
  if (Math.abs(m.x - ox) + Math.abs(m.y - oy) < Math.abs(dx + dy) * 0.3 + 0.01) { m.stuck = (m.stuck || 0) + dt; if (m.stuck > 0.25) { m.detour = a + m.side * 1.4; m.detT = 0.5; m.stuck = 0; m.side = -m.side; } } else m.stuck = 0;
}
function hitMon(m, dmg, ang, heavy, h, def) {
  if (m.dead || m.state === 'sleep' || m.state === 'spawn') return false;
  m.aggro = true; m.showHp = 3;
  if (m.type === 'riddare' && m.state !== 'stun' && m.state !== 'strike' && m.state !== 'wind') {
    const front = Math.abs(angDiff(ang + Math.PI, m.fa)) < 1.25;
    if (front) {
      m.blocks++; burst(m.x, m.y - 12, 8, ['#ffffff', '#a9acc4', '#ffe6ae'], 70, 0.3); Sfx.clang();
      if (heavy || m.blocks >= (m.elite ? 4 : 5) || (def && def.bash)) { m.state = 'stun'; m.t = 0; m.blocks = 0; floatText(m.x, m.y - 34, 'GARDEN BRUTEN', '#ffe6a0', true, 2); dmg *= 0.5; G.shake = Math.max(G.shake, 5); }
      else { floatText(m.x, m.y - 32, 'BLOCKAD', '#a9acc4'); m.flash = 0.08; if (h) { h.kx = -Math.cos(ang) * 110; h.ky = -Math.sin(ang) * 110; } return false; }
    }
  }
  if (m.elite && !heavy) dmg *= 0.85;
  const crit = false;
  m.hp -= dmg; m.flash = heavy ? 0.14 : 0.1;
  const kb = (heavy ? 170 : 90) / (m.type === 'riddare' ? 3 : 1) / (m.elite ? 1.6 : 1);
  m.kx += Math.cos(ang) * kb; m.ky += Math.sin(ang) * kb;
  const fc = FXC[h ? heroFx(h) : 0], B = bloodPal(m), I = MON_INFO[m.type], armored = m.type === 'riddare', big = heavy || !!(def && def.slam);
  // blodet följer hugget: snett utåt i svingens riktning, rakt bakåt vid stötar och skott
  const swing = !!(h && def && h.state === 'atk' && h.atk === def && !def.thrust && !def.bash && !def.slam), sa = swing ? ang + h.side * 0.9 : def && def.spin ? ang + 1.2 : ang, hz = Math.min(14, I.h * 0.55);
  bloodSpray(m.x, m.y, hz, sa, clamp(Math.round(dmg / (armored ? 9 : 5)), 2, big ? 13 : 6), big ? 150 : 105, B, swing ? 0.8 : 1.3, big ? 1.3 : 1);
  burst(m.x, m.y - 8, big ? 6 : 3, [B[2], B[3], B[4]], big ? 110 : 80, 0.3, 220);
  if (big) { bloodSpray(m.x, m.y, hz, 0, 5, 46, B, 6.283, 1.9); gibBurst(m.x, m.y, hz, sa, heavy ? 2 : 1, 85, armored ? ['shard', 'shardB', 'meatC'] : ['meatB', 'meatC'], B, 1.3); bloodDecal(m.x + Math.cos(sa) * 6, m.y + Math.sin(sa) * 4 + 1, 2.5 + Math.random() * 2, B[0]); }
  if (armored) for (let i = 0; i < (big ? 9 : 5); i++) part(m.x, m.y - 12, Math.cos(sa + (Math.random() - 0.5) * 1.8) * (60 + Math.random() * 110), Math.sin(sa + (Math.random() - 0.5) * 1.8) * 80 - 30, 0.15 + Math.random() * 0.22, i % 3 ? '#ffe6ae' : '#ffffff', 220);
  burst(m.x, m.y - 10, 4, fc, 60, 0.25);
  gash(m.x, m.y - Math.min(12, I.h * 0.5), swing ? ang + h.side * 1.5708 : ang, big ? 16 : 10, fc[2], big ? 0.17 : 0.12);
  floatText(m.x + (Math.random() - 0.5) * 8, m.y - MON_INFO[m.type].h - 4, Math.round(dmg), heavy ? '#ffe6a0' : '#f0e0d0', heavy, heavy ? 2 : 0);
  hitStar(m.x - Math.cos(ang) * 3, m.y - 10, fc[2], heavy);
  Sfx.hit(heavy);
  if (m.hp <= 0) { killMon(m, ang, h); return true; }
  const interruptible = m.type !== 'riddare' ? (m.state !== 'strike') : heavy;
  if (interruptible && m.state !== 'stun' && !(m.elite && !heavy)) { m.state = 'hurt'; m.t = 0; }
  return true;
}
function killMon(m, ang, h) {
  m.dead = true;
  const I = MON_INFO[m.type];
  // kroppen klyvs längs hugget: två halvor flyger isär, faller i stycken och blir liggande i sitt blod
  const fr = monFrame(m.type, m.dir, 'idle', 0), B = bloodPal(m), fc = FXC[h ? heroFx(h) : 0];
  const down = !!(h && (h.state === 'fall' || (h.state === 'atk' && h.atk && h.atk.slam)));
  const kinds = m.type === 'riddare' ? ['shard', 'shardB', 'bone', 'skull', 'meatB', 'rib'] : m.type === 'hund' ? ['meatA', 'meatB', 'meatC', 'bone', 'rib', 'gut'] : ['gut', 'meatB', 'meatC', 'bone', 'skull', 'rib'];
  cutBody(fr, Math.round(m.x) - MW / 2, Math.round(m.y) - MFY, down ? 1.5708 + (Math.random() - 0.5) * 0.5 : (Math.random() - 0.5) * 0.9, Math.cos(ang) * 46, Math.sin(ang) * 34, B, fc, I, m.elite);
  G.halves[G.halves.length - 1].kinds = kinds;
  bloodSpray(m.x, m.y, I.h * 0.5, ang, m.elite ? 26 : 11, 150, B, 2.0, 1.4); bloodSpray(m.x, m.y, I.h * 0.5, 0, m.elite ? 12 : 5, 60, B, 6.283, 1.8);
  gibBurst(m.x, m.y, I.h * 0.5, ang, m.elite ? 6 : 2, 115, kinds, B, 2.4);
  burst(m.x, m.y - 8, m.elite ? 16 : 8, [B[2], B[3], B[4]], 130, 0.45, 260);
  bloodPool(m.x, m.y + 1, 5 + Math.random() * 2 + (m.elite ? 2 : 0), B); if (m.elite) { bloodPool(m.x - 8, m.y + 3, 4, B); bloodPool(m.x + 9, m.y - 1, 4, B); }
  ring(m.x, m.y - 6, 3, m.elite ? 40 : 22, 0.3, '#ffffff'); G.shake = Math.max(G.shake, m.elite ? 12 : 6); G.stop = Math.max(G.stop, m.elite ? 0.25 : 0.07);
  const n = m.elite ? 10 : 2;
  for (let i = 0; i < n; i++) { const a = Math.random() * 6.283; G.souls.push({ x: m.x, y: m.y - 8, vx: Math.cos(a) * 80, vy: Math.sin(a) * 60, t: -i * 0.03 }); }
  Sfx.kill();
  if (h) {
    gainXp(h, I.xp * (m.elite ? 3 : 1));
    if (h.wrath > 0 && h.cls === 0) h.hp = Math.min(heroMaxHp(h), h.hp + 3);
    if (m.elite) { h.rage = Math.min(100, h.rage + 30); banner(ELITE_NAME[m.type] + ' FÖLL', 'ELITFLOCKEN ÄR SLAGEN'); Save.elites[m.campI] = 1; }
  }
}
function nearestHero(m) { let b = null, bd = 1e9; for (const h of G.heroes) { if (h.dead) continue; const d = dist(m.x, m.y, h.x, h.y); if (d < bd) { bd = d; b = h; } } return b; }
function updateMon(m, dt) {
  const I = MON_INFO[m.type], h = nearestHero(m);
  m.flash -= dt; m.showHp -= dt; m.t += dt; m.cd -= dt; m.wt += dt;
  if (m.hp < m.max * 0.45 && m.state === 'walk' && Math.random() < dt * 5) stain(m.x + (Math.random() - 0.5) * 5, m.y + (Math.random() - 0.5) * 2, bloodPal(m)[1 + ((Math.random() * 2) | 0)], 1 + ((Math.random() * 2) | 0));
  if (m.kx || m.ky) { moveBody(m, m.kx * dt, m.ky * dt, m.r - 1); const k = Math.pow(0.001, dt); m.kx *= k; m.ky *= k; if (Math.abs(m.kx) + Math.abs(m.ky) < 3) m.kx = m.ky = 0; }
  const hd = h ? dist(m.x, m.y, h.x, h.y) : 1e9, ha = h ? Math.atan2(h.y - m.y, h.x - m.x) : 0;
  const spd = I.spd * (m.elite ? 1.12 : 1), dmgK = m.elite ? 1.3 : 1;
  if (m.state === 'sleep') { if (h && hd < 112) { m.state = 'spawn'; m.t = 0; m.fa = ha; monDir(m); if (m.type !== 'hangd') { burst(m.x, m.y, 16, ['#30281f', '#262019', '#4a3f31'], 60, 0.6, 200); Sfx.slam(); } } return; }
  if (m.state === 'spawn') { if (m.type !== 'hangd' && Math.random() < dt * 40) part(m.x + (Math.random() - 0.5) * 14, m.y, (Math.random() - 0.5) * 40, -30 - Math.random() * 30, 0.4, Math.random() < 0.5 ? '#30281f' : '#4a3f31', 200); if (m.t >= 0.7) { m.state = 'walk'; m.t = 0; m.aggro = true; if (m.elite && !m.named) { m.named = true; banner('ELITFLOCK: ' + ELITE_NAME[m.type], I.desc); } Sfx.growl(m.type); } return; }
  if (!m.aggro && h && hd < (m.type === 'hangd' ? 110 : 92) && World.clearLine(m.x, m.y, h.x, h.y)) { m.aggro = true; if (m.elite && !m.named) { m.named = true; banner('ELITFLOCK: ' + ELITE_NAME[m.type], I.desc); } Sfx.growl(m.type); }
  if (m.aggro && (!h || dist(m.x, m.y, m.hx, m.hy) > 260 || hd > 230)) { m.aggro = false; m.state = 'idle'; m.blocks = 0; }
  if (m.detT > 0) m.detT -= dt;
  const go = (a, s) => monMove(m, m.detT > 0 ? m.detour : a, s, dt);
  switch (m.state) {
    case 'idle': case 'walk': {
      if (!m.aggro) {
        if (m.hp < m.max) m.hp = Math.min(m.max, m.hp + m.max * 0.2 * dt);
        if (dist(m.x, m.y, m.wx, m.wy) < 4 || m.t > 4) { if (m.t > 2 + (m.k % 3)) { const a = Math.random() * 6.28, r = 10 + Math.random() * 30; m.wx = m.hx + Math.cos(a) * r; m.wy = m.hy + Math.sin(a) * r; m.t = 0; } m.state = 'idle'; }
        else { const a = Math.atan2(m.wy - m.y, m.wx - m.x); m.fa = a; monDir(m); go(a, spd * 0.4); m.state = 'walk'; }
        break;
      }
      m.state = 'walk';
      if (m.type === 'hund') {
        // kretsar på avstånd, går sedan in för bett
        if (hd > 62) { m.fa = ha; go(ha, spd); }
        else if (m.cd > 0) { const a = ha + m.side * (hd < 40 ? 2.0 : 1.45); m.fa = ha; go(a, spd * 0.75); if (Math.random() < dt * 0.4) m.side = -m.side; }
        else if (hd < 70) { m.state = 'wind'; m.t = 0; m.ta = ha; m.fa = ha; }
      } else if (m.type === 'riddare') {
        // vänder sig långsamt
        const dA = angDiff(ha, m.fa), tr = 3.2 * dt; m.fa += clamp(dA, -tr, tr);
        if (hd > 24) go(m.fa, spd);
        if (m.cd <= 0 && Math.abs(dA) < 0.5) {
          if (hd < 17) { m.state = 'wind'; m.t = 0; m.atk = 'stot'; m.ta = ha; }
          else if (hd < 34) { m.state = 'wind'; m.t = 0; m.atk = 'hugg'; m.ta = ha; }
        }
      } else if (m.type === 'hangd') {
        m.fa = ha;
        if (hd > 96) go(ha, spd); else if (hd < 58) go(ha + Math.PI, spd * 0.8); else go(ha + m.side * 1.57, spd * 0.5);
        if (m.cd <= 0 && hd < 120) {
          if (hd < 80 && Math.random() < 0.5) { m.state = 'wind'; m.t = 0; m.atk = 'slang'; m.ta = ha; }
          else { m.state = 'wind'; m.t = 0; m.atk = 'spott'; m.tx = h.x + (h.moving ? Math.cos(h.fa) * 14 : 0); m.ty = h.y + (h.moving ? Math.sin(h.fa) * 14 : 0); }
        }
      }
      monDir(m);
      break;
    }
    case 'wind': {
      const fast = m.elite ? 0.85 : 1;
      const wd = (m.type === 'hund' ? 0.42 : m.type === 'riddare' ? (m.atk === 'stot' ? 0.4 : 0.72) : m.atk === 'slang' ? 0.7 : 0.62) * fast;
      if (m.type === 'hund' && m.t < wd * 0.6 && h) { m.ta = ha; m.fa = ha; monDir(m); }
      if (m.type === 'hangd' && m.atk === 'slang' && m.t < wd * 0.7 && h) { m.ta = ha; }
      if (m.t >= wd) {
        m.state = 'strike'; m.t = 0; m.hitDone = false;
        if (m.type === 'hangd' && m.atk === 'spott') { G.shots.push({ kind: 'bile', x: m.x, y: m.y - 22, sx: m.x, sy: m.y - 22, tx: m.tx, ty: m.ty, t: 0, dmg: 8 * dmgK }); Sfx.spit(); }
        else Sfx.swing(m.type === 'riddare');
        if (m.type === 'riddare' && m.atk === 'hugg') G.shake = Math.max(G.shake, 1);
      }
      break;
    }
    case 'strike': {
      if (m.type === 'hund') {
        monMove(m, m.ta, 215, dt);
        if (!m.hitDone && h && hd < 11) { m.hitDone = hurtHero(h, I.dmg * dmgK, m.x, m.y) || h.inv > 0; }
        if (m.t >= 0.22) { m.state = 'rec'; m.t = 0; m.cd = 0.9 + Math.random() * 1.4; }
      } else if (m.type === 'riddare') {
        if (m.atk === 'stot') {
          monMove(m, m.ta, 160, dt);
          if (!m.hitDone && h && hd < 14) m.hitDone = hurtHero(h, 8 * dmgK, m.x, m.y, 240) || h.inv > 0;
          if (m.t >= 0.18) { m.state = 'rec'; m.t = 0.5; m.cd = 1.2; }
        } else {
          if (!m.hitDone && m.t >= 0.08 && h) { m.hitDone = true; if (hd < 36 && Math.abs(angDiff(ha, m.ta)) < 1.1) hurtHero(h, I.dmg * dmgK, m.x, m.y, 150); const sx = m.x + Math.cos(m.ta) * 24, sy = m.y + Math.sin(m.ta) * 20; burst(sx, sy, 8, ['#687070', '#4c5354'], 60, 0.4, 200); ring(sx, sy, 2, 14, 0.25, '#a9acc4'); Sfx.slam(); G.shake = Math.max(G.shake, 3); }
          if (m.t >= 0.2) { m.state = 'rec'; m.t = 0; m.cd = 1.4 + Math.random(); }
        }
      } else {
        if (m.atk === 'slang') {
          moveFree(m, m.ta, 185, dt);
          if (!m.hitDone && h && hd < 12) m.hitDone = hurtHero(h, I.dmg * dmgK, m.x, m.y, 160) || h.inv > 0;
          if (m.t >= 0.58) { m.state = 'rec'; m.t = -0.3; m.cd = 2 + Math.random() * 1.5; }
        } else if (m.t >= 0.3) { m.state = 'rec'; m.t = 0.3; m.cd = 1.6 + Math.random() * 1.6; }
      }
      break;
    }
    case 'rec': if (m.t >= (m.type === 'riddare' ? 1.0 : m.type === 'hund' ? 0.5 : 1.0)) { m.state = 'walk'; m.t = 0; } break;
    case 'hurt': if (m.t >= 0.24) { m.state = 'walk'; m.t = 0; if (m.type === 'hund') m.cd = Math.max(m.cd, 0.5); } break;
    case 'stun': if (m.t >= 1.5) { m.state = 'walk'; m.t = 0; m.cd = 0.6; } break;
  }
  // tryck isär monster
  for (const o of G.mons) { if (o === m || o.dead) continue; const d = dist(m.x, m.y, o.x, o.y), mn = m.r + o.r + 2; if (d < mn && d > 0.01) { const p = (mn - d) * 0.5; moveBody(m, (m.x - o.x) / d * p, (m.y - o.y) / d * p, m.r - 1); } }
}
function moveFree(m, a, sp, dt) { moveBody(m, Math.cos(a) * sp * dt, Math.sin(a) * sp * dt, m.r - 1); }
// Varningar på marken innan ett anfall
function drawMonTell(g, m, t) {
  if (m.state !== 'wind') return;
  const bl = Math.floor(t * 14) % 2, X = Math.round(m.x), Y = Math.round(m.y), c = bl ? '#ff3a2a' : '#8c1420';
  g.fillStyle = c;
  if (m.type === 'hund' || (m.type === 'hangd' && m.atk === 'slang') || (m.type === 'riddare' && m.atk === 'stot')) {
    const len = m.type === 'hund' ? 46 : m.type === 'hangd' ? 100 : 28, ca = Math.cos(m.ta), sa = Math.sin(m.ta);
    for (let d = 10; d < len; d += 6) { const px = X + ca * d, py = Y + sa * d; g.fillRect(Math.round(px), Math.round(py), 2, 1); g.fillRect(Math.round(px - ca * 2 + sa * 2), Math.round(py - sa * 2 - ca * 2), 1, 1); g.fillRect(Math.round(px - ca * 2 - sa * 2), Math.round(py - sa * 2 + ca * 2), 1, 1); }
  } else if (m.type === 'riddare') {
    for (let a = -1.1; a <= 1.1; a += 0.09) g.fillRect(Math.round(X + Math.cos(m.ta + a) * 34), Math.round(Y + Math.sin(m.ta + a) * 30), 1, 1);
    for (let d = 8; d < 34; d += 4) { g.fillRect(Math.round(X + Math.cos(m.ta - 1.1) * d), Math.round(Y + Math.sin(m.ta - 1.1) * d * 0.88), 1, 1); g.fillRect(Math.round(X + Math.cos(m.ta + 1.1) * d), Math.round(Y + Math.sin(m.ta + 1.1) * d * 0.88), 1, 1); }
  } else if (m.type === 'hangd') {
    const tx = Math.round(m.tx), ty = Math.round(m.ty); g.fillStyle = bl ? '#d8f070' : '#6a9e2a';
    for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; g.fillRect(Math.round(tx + Math.cos(a) * 11), Math.round(ty + Math.sin(a) * 7), 1, 1); }
  }
}
function drawMon(g, m, t) {
  if (m.state === 'sleep') return;
  if (m.state === 'spawn') {   // reser sig ur jorden / firas ner i sitt rep
    const k = clamp(m.t / 0.7, 0, 1), X = Math.round(m.x), Y = Math.round(m.y);
    g.save();
    if (m.type === 'hangd') g.translate(0, -Math.round((1 - k) * (1 - k) * 90));
    else { g.beginPath(); g.rect(X - 30, Y - 60, 60, 61); g.clip(); g.translate(Math.round(Math.sin(m.t * 40) * (1 - k) * 1.5), Math.round((1 - k) * MON_INFO[m.type].h)); }
    drawMonBody(g, m, t); g.restore();
    if (m.type !== 'hangd') { g.fillStyle = '#262019'; g.fillRect(X - 9, Y - 1, 18, 2); g.fillStyle = '#4a3f31'; g.fillRect(X - 7, Y - 2, 5, 1); g.fillRect(X + 2, Y - 2, 4, 1); }
    return;
  }
  drawMonBody(g, m, t);
}
function drawMonBody(g, m, t) {
  let anim = 'idle', f = 0;
  if (m.state === 'walk') { anim = 'walk'; f = Math.floor(m.wt * (m.type === 'hund' ? 10 : 5)) % 4; }
  else if (m.state === 'wind') anim = 'wind'; else if (m.state === 'strike') anim = m.type === 'hangd' && m.atk === 'spott' ? 'spit' : 'strike';
  else if (m.state === 'stun') anim = 'stun';
  if (m.type === 'hangd') { f = Math.floor(m.wt * 3) % 2; if (anim === 'walk') anim = 'idle'; }
  const dir = m.type === 'hangd' ? (Math.cos(m.fa) < 0 ? 3 : 2) : m.dir;
  // kroppsspråk: andning, ansats bakåt med darrning, utfall framåt, ryck vid träff
  const aa = m.ta !== undefined ? m.ta : m.fa; let ox = 0, oy = 0;
  if (m.state === 'wind') { const k = Math.min(1, m.t / 0.25); ox = -Math.cos(aa) * 2 * k + (m.t > 0.2 && Math.floor(t * 30) % 2 ? 1 : 0); oy = -Math.sin(aa) * 1.5 * k; }
  else if (m.state === 'strike') { const k = Math.min(1, m.t / 0.08); ox = Math.cos(aa) * 3 * k; oy = Math.sin(aa) * 2 * k; }
  else if (m.state === 'hurt') { ox = Math.floor(t * 40) % 2 ? 1 : -1; }
  else if (m.state === 'stun') { ox = Math.round(Math.sin(t * 5 + (m.k || 0)) * 1); }
  else if (m.type !== 'hangd' && m.state !== 'walk') oy = Math.sin(t * 2.2 + (m.k || 0)) > 0.3 ? 1 : 0;
  if (m.type === 'hangd') ox += Math.sin(m.wt * 1.2 + (m.k || 0)) * 2;
  if (m.state === 'walk' && m.type === 'hund' && t - (m.dustT || 0) > 0.2) { m.dustT = t; part(m.x - Math.cos(m.fa) * 6, m.y, -Math.cos(m.fa) * 14, -10, 0.3, '#4a3f31', 60); }
  const X = Math.round(m.x + ox), Y = Math.round(m.y + oy) + (m.type === 'hangd' ? Math.round(Math.sin(m.wt * 2.4) * 1.5) : 0);
  let c = monFrame(m.type, dir, anim, f); const key = 'm' + m.type + dir + anim + f;
  if (m.flash > 0) c = tinted(key, c, '#ffffff');
  // elit: flammande aura bakom
  if (m.elite) { const st = Math.floor(t * 10); for (let i = 0; i < 7; i++) { const hgt = 4 + ((hash2(i, st, 3) * 9) | 0), x = X - 9 + i * 3; g.fillStyle = '#b8480e'; g.fillRect(x, Y - MON_INFO[m.type].h - hgt + 6, 2, hgt); g.fillStyle = '#ff7a3a'; g.fillRect(x, Y - MON_INFO[m.type].h - hgt + 9, 1, Math.max(1, hgt - 5)); } }
  // riddarens svärd
  if (m.type === 'riddare') {
    let wa = m.fa - 1.9;
    if (m.state === 'wind' && m.atk === 'hugg') wa = m.ta - 2.4 - Math.min(1, m.t / 0.5) * 0.5; else if (m.state === 'strike' && m.atk === 'hugg') wa = m.ta - 2.4 + Math.min(1, m.t / 0.1) * 3.2; else if (m.state === 'rec') wa = m.ta + 0.8; else if (m.state === 'stun') wa = m.fa + 1.2;
    const ai = angIdx(wa), an = ai / WANG * 6.283, sx = X + Math.round(Math.cos(an) * 5) - (m.dir === 0 ? 5 : m.dir === 1 ? -5 : 0), sy = Y - 11 + Math.round(Math.sin(an) * 3);
    const sw = knightSword(ai), back = Math.sin(an) < -0.1;
    if (back) g.drawImage(sw, sx - 28, sy - 28);
    g.drawImage(c, X - MW / 2, Y - MFY);
    if (!back) g.drawImage(sw, sx - 28, sy - 28);
    if (m.state === 'strike' && m.atk === 'hugg') drawSlash(g, X, Y - 8, wa - 1.6, wa, 30, ['#454759', '#a9acc4', '#ffffff'], 4);
    // gravljusens lågor
    if (m.state !== 'stun') { const hx = m.dir === 2 ? [-2, 2] : m.dir === 3 ? [0, -4] : m.dir === 1 ? [2, -4] : [-4, 2], hyy = m.dir === 2 ? [-29, -32] : m.dir === 3 ? [-32, -29] : m.dir === 1 ? [-30, -32] : [-31, -29]; drawFlame(g, X + hx[0], Y + hyy[0], t, m.k); drawFlame(g, X + hx[1], Y + hyy[1], t, m.k + 3); }
    else for (let i = 0; i < 3; i++) { const a = t * 6 + i * 2.09; g.fillStyle = '#ffe6a0'; g.fillRect(Math.round(X + Math.cos(a) * 7), Math.round(Y - 26 + Math.sin(a) * 2), 1, 1); }
  } else g.drawImage(c, X - MW / 2, Y - MFY);
  // glimt vid anfallspunkten sista ögonblicket
  if (m.state === 'wind') { const fy = Y - MON_INFO[m.type].h + 3, fx = X + Math.round(Math.cos(m.fa) * 5); if (Math.floor(t * 30) % 2) { g.fillStyle = '#ffffff'; g.fillRect(fx - 2, fy, 5, 1); g.fillRect(fx, fy - 2, 1, 5); } }
  // livmätare
  if ((m.showHp > 0 || m.elite) && m.hp < m.max || (m.elite && m.aggro)) {
    const w = m.elite ? 28 : 16, bx = X - (w >> 1), by = Y - MON_INFO[m.type].h - (m.elite ? 12 : 6);
    g.fillStyle = '#050308'; g.fillRect(bx - 1, by - 1, w + 2, 4); g.fillStyle = '#5a0810'; g.fillRect(bx, by, w, 2);
    g.fillStyle = '#e02a2a'; g.fillRect(bx, by, Math.max(0, Math.ceil(w * m.hp / m.max)), 2); g.fillStyle = '#ff8a7a'; g.fillRect(bx, by, Math.max(0, Math.ceil(w * m.hp / m.max)), 1);
    if (m.elite) { g.fillStyle = '#c8963c'; g.fillRect(bx - 2, by - 1, 1, 4); g.fillRect(bx + w + 1, by - 1, 1, 4); FG = g; hfText(HF3, ELITE_NAME[m.type], X, by - 8, '#ffb04a', 1); }
  }
}

// ---------- skott och zoner ----------
function updateShots(dt) {
  for (let i = G.shots.length - 1; i >= 0; i--) {
    const s = G.shots[i]; s.t += dt; let dead = false;
    if (s.kind === 'bolt') {
      s.x += Math.cos(s.a) * 220 * dt; s.y += Math.sin(s.a) * 220 * dt;
      if (Math.random() < dt * 60) part(s.x, s.y, (Math.random() - 0.5) * 20, (Math.random() - 0.5) * 20, 0.25, Math.random() < 0.5 ? '#3fd0c0' : '#1a7a8a');
      for (const m of G.mons) if (!m.dead && dist(s.x, s.y, m.x, m.y - 8) < m.r + 5) { hitMon(m, heroDmg(s.owner, 30) / (s.owner.wrath > 0 ? (s.owner.cls ? 1.5 : 2) : 1), s.a, false, s.owner); s.owner.rage = Math.min(100, s.owner.rage + 5); dead = true; break; }
      if (s.t > 1.1 || World.solidTile(Math.floor(s.x / TILE), Math.floor((s.y + 6) / TILE)) && World.get(Math.floor(s.x / TILE), Math.floor((s.y + 6) / TILE)) !== T.BOG) dead = true;
      if (dead) { burst(s.x, s.y, 12, ['#bff8ee', '#3fd0c0', '#1a7a8a'], 90, 0.35); hitStar(s.x, s.y, RUNE[2], true); shock(s.x, s.y + 8, 2, 16, 0.28, RUNE, 3); mark('rune', s.x, s.y + 8, 11, RUNE, 0.5); for (let k = 0; k < 3; k++) twinkle(s.x + (Math.random() - 0.5) * 18, s.y + (Math.random() - 0.5) * 14, RUNE[2], 0.25 + k * 0.08); }
    } else if (s.kind === 'hammer') {
      const out = s.t < 0.42; s.spin += dt * 22;
      if (out) { s.x += Math.cos(s.a) * 200 * dt; s.y += Math.sin(s.a) * 200 * dt; }
      else { const a = Math.atan2(s.owner.y - 8 - s.y, s.owner.x - s.x); s.x += Math.cos(a) * 240 * dt; s.y += Math.sin(a) * 240 * dt; if (dist(s.x, s.y, s.owner.x, s.owner.y - 8) < 8 || s.t > 3) { dead = true; burst(s.x, s.y, 7, FXC[3], 60, 0.3); twinkle(s.x, s.y - 2, '#fff6d0', 0.25); shock(s.owner.x, s.owner.y, 2, 10, 0.18, FXC[3], 1); } }
      for (const m of G.mons) if (!m.dead && dist(s.x, s.y, m.x, m.y - 8) < m.r + 7 && (s.hitT.get(m) || -1) < s.t - 0.35) { s.hitT.set(m, s.t); hitMon(m, heroDmg(s.owner, 40), s.a, false, s.owner); s.owner.rage = Math.min(100, s.owner.rage + 5); shock(m.x, m.y, 2, 14, 0.22, FXC[3], 2); twinkle(m.x, m.y - 16, '#fff6d0', 0.25); G.stop = Math.max(G.stop, 0.035); G.shake = Math.max(G.shake, 2.5); }
      if (Math.random() < dt * 50) part(s.x + (Math.random() - 0.5) * 10, s.y + (Math.random() - 0.5) * 8, 0, -8, 0.3 + Math.random() * 0.2, Math.random() < 0.3 ? '#ffffff' : '#ffd060');
      if (!s.tw || s.t - s.tw > 0.09) { s.tw = s.t; twinkle(s.x + (Math.random() - 0.5) * 14, s.y + (Math.random() - 0.5) * 10, '#ffe690', 0.22); }
    } else if (s.kind === 'wave') {
      s.x += Math.cos(s.a) * 150 * dt; s.y += Math.sin(s.a) * 150 * dt;
      for (const m of G.mons) if (!m.dead && !s.hitT.has(m) && dist(s.x, s.y, m.x, m.y) < m.r + 12) { s.hitT.set(m, 1); hitMon(m, heroDmg(s.owner, 30) * Math.max(0.38, 1 - s.t), s.a, false, s.owner); }
      if (Math.random() < dt * 50) part(s.x + (Math.random() - 0.5) * 16, s.y, 0, -30, 0.4, Math.random() < 0.5 ? '#ffe690' : '#f0b030');
      if (s.t > 0.9 || World.solidTile(Math.floor(s.x / TILE), Math.floor(s.y / TILE))) dead = true;
    } else if (s.kind === 'bile') {
      const k = s.t / 0.75; s.x = lerp(s.sx, s.tx, k); s.y = lerp(s.sy, s.ty, k) - Math.sin(k * Math.PI) * 26;
      if (k >= 1) { dead = true; burst(s.tx, s.ty, 14, ['#9ac83c', '#d8f070', '#42701a'], 70, 0.5, 160); ring(s.tx, s.ty, 2, 12, 0.25, '#d8f070'); Sfx.splat(); for (const h of G.heroes) if (dist(h.x, h.y, s.tx, s.ty) < 13) hurtHero(h, s.dmg, s.tx, s.ty, 60); }
    }
    if (dead) G.shots.splice(i, 1);
  }
  for (let i = G.zones.length - 1; i >= 0; i--) {
    const z = G.zones[i]; z.t -= dt; z.tick -= dt;
    if (z.tick <= 0) { z.tick = 0.5; for (const h of G.heroes) if (!h.dead && dist(h.x, h.y, z.x, z.y) < z.r) { h.hp = Math.min(heroMaxHp(h), h.hp + 3); part(h.x, h.y - 20, 0, -20, 0.5, '#ffe690'); } for (const m of G.mons) if (!m.dead && dist(m.x, m.y, z.x, z.y) < z.r + m.r) { ray(m.x, m.y, 70, 1, FXC[4], 0.24); hitMon(m, 12, Math.atan2(m.y - z.y, m.x - z.x), false, z.owner); } shock(z.x, z.y, 6, z.r, 0.4, FXC[3], 2); }
    if (z.t <= 0) G.zones.splice(i, 1);
  }
}
function drawShot(g, s, t) {
  const X = Math.round(s.x), Y = Math.round(s.y);
  if (s.kind === 'bolt') {   // runbult: romb i tre band, avsmalnande svans och två glimtar som kretsar
    const ca = Math.cos(s.a), sa = Math.sin(s.a), nx = Math.round(-sa), ny = Math.round(ca), p = P(g);
    p.line(X - ca * 4 + nx, Y - sa * 4 + ny, X - ca * 11 + nx, Y - sa * 11 + ny, RUNE[0]); p.line(X - ca * 4 - nx, Y - sa * 4 - ny, X - ca * 11 - nx, Y - sa * 11 - ny, RUNE[0]);
    p.line(X - ca * 3, Y - sa * 3, X - ca * 15, Y - sa * 15, RUNE[1]); p.line(X - ca * 3, Y - sa * 3, X - ca * 8, Y - sa * 8, RUNE[2]);
    for (let d = 17; d < 24; d += 2) p.p(Math.round(X - ca * d), Math.round(Y - sa * d), RUNE[d < 20 ? 1 : 0]);
    for (let i = 0; i < 2; i++) { const ph = t * 20 + i * 3.1416, d = 8 + i * 6, v = Math.sin(ph) * 4; p.p(Math.round(X - ca * d - sa * v), Math.round(Y - sa * d + ca * v), Math.cos(ph) > 0 ? RUNE[2] : RUNE[1]); }
    const dia = (r, c) => { g.fillStyle = c; for (let j = -r; j <= r; j++) { const w = r - Math.abs(j); g.fillRect(X - w, Y + j, w * 2 + 1, 1); } };
    dia(5, '#0b2a34'); dia(4, RUNE[0]); dia(3, RUNE[1]); dia(2, RUNE[2]); g.fillStyle = '#ffffff'; g.fillRect(X - 1, Y, 3, 1); g.fillRect(X, Y - 1, 1, 3);
    if (Math.floor(t * 20) % 2) { g.fillStyle = RUNE[2]; g.fillRect(X - 7, Y, 2, 1); g.fillRect(X + 6, Y, 2, 1); g.fillRect(X, Y - 7, 1, 2); g.fillRect(X, Y + 6, 1, 2); }
  }
  else if (s.kind === 'hammer') {   // kastad hammare: snurrar i en gyllene skära
    const ai = angIdx(s.spin), an = ai / WANG * 6.283, fc = FXC[s.owner.wrath > 0 ? 4 : 3];
    drawSlash(g, X, Y, an - 2.8, an, 15, fc, 5); drawSlash(g, X, Y, an + Math.PI - 1.6, an + Math.PI, 12, fc, 3, 0.3);
    const w = weaponSprite(1, s.owner.wrath > 0 ? 1 : 0, ai, 1); g.drawImage(w, X - WSZ / 2 - Math.round(Math.cos(an) * 12), Y - WSZ / 2 - Math.round(Math.sin(an) * 12));
  }
  else if (s.kind === 'wave') {   // domens våg: en skära av ljus med lågor längs kammen
    const fd = s.t > 0.6 ? Math.min(1, (s.t - 0.6) / 0.3) : 0, bx = X - Math.cos(s.a) * 16, by = Y - Math.sin(s.a) * 13;
    drawSlash(g, bx, by, s.a - 0.95, s.a, 21, FXC[3], 6, fd); drawSlash(g, bx, by, s.a + 0.95, s.a, 21, FXC[3], 6, fd);
    const ca = Math.cos(s.a + 1.57), sa = Math.sin(s.a + 1.57);
    for (let d = -12; d <= 12; d++) { if (fd > 0.5 && (d & 1)) continue; const hgt = 3 + ((hash2(d, Math.floor(t * 12), 5) * 8) | 0) - Math.abs(d) / 3; const px = Math.round(X + ca * d), py = Math.round(Y + sa * d * 0.8); g.fillStyle = '#f0b030'; g.fillRect(px, py - hgt, 1, hgt); g.fillStyle = '#ffe690'; g.fillRect(px, py - Math.max(1, hgt - 3), 1, Math.max(1, hgt - 3)); g.fillStyle = '#ffffff'; g.fillRect(px, py - 1, 1, 1); }
  }
  else if (s.kind === 'bile') { g.fillStyle = '#42701a'; g.fillRect(X - 2, Y - 2, 5, 5); g.fillStyle = '#9ac83c'; g.fillRect(X - 2, Y - 1, 5, 3); g.fillRect(X - 1, Y - 2, 3, 5); g.fillStyle = '#d8f070'; g.fillRect(X, Y - 1, 2, 1); }
}
