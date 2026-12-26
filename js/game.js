// Askfall: Öppen värld — huvudloop, lägen, ritning, sparning
'use strict';
const CV = document.getElementById('c'), CG = CV.getContext('2d'); CG.imageSmoothingEnabled = false;
function fit() {
  // hela skärmpixlar per spelpixel (räknat i enhetens pixlar), så att inga pixlar blir dubbla eller suddiga
  const dpr = window.devicePixelRatio || 1, s = Math.max(1, Math.floor(Math.min(innerWidth * dpr / W, innerHeight * dpr / H)));
  CV.style.width = (W * s / dpr) + 'px'; CV.style.height = (H * s / dpr) + 'px';
}
addEventListener('resize', fit); fit();

const SAVE_KEY = 'askfall.oppen.v1';
const Save = { elites: {}, chests: {}, rests: {}, restAt: 0, talked: false };
let MapImg = null, FogImg = null;
const MAPCOL = ['#050709', '#21392c', '#33283a', '#4c5354', '#635946', '#17343a', '#48705f', '#74a084', '#131d1d', '#1a2420', '#7c603c'];
G.decals = [];
let mode = 'title', menuSel = 0, selCls = 0, overlay = null, dialog = null, card = null, deadT = 0, restT = 0, modeT = 0;
let weather = [];

OBJ_DEF.klockare = { box: [-4, -3, 8, 4] };
OBJ_ART.klockare = () => ({ c: sprite('klockare', 16, 28, p => {
  p.grid(1, 1, ['....aaaa......', '...abbbba.....', '..abbccbba....', '..abkkkkcba...', '..abkkekcba...', '..abkkkkcba...', '..aabkkcbaa...', '.aabbddcbbaa..', '.abbbddccbba..', 'abbbbbdcccbba.', 'abbabbbccabba.', 'abbabbbccabbag', 'abbabbbcca.gGG', '.aaabbbcca.GgG', '...abbbcca..G.', '...abbbbca....', '...abbbbcca...', '..abbbbbcca...', '..abbabbcca...', '..abbabbbca...', '.abbbabbbcca..', '.abb.abb.bca..', '.ab..ab...ba..', '..a...a....a..'],
    { a: '#14302f', b: '#275a53', c: '#4a917a', d: '#9ccfa8', k: '#030206', e: '#d0ecc4', g: '#6a5a34', G: '#9a8650' });
}), ax: 8, ay: 26, sh: 6, ghost: true });

function buildMapImg() {
  MapImg = mkCanvas(WT, HT); FogImg = mkCanvas(WT, HT);
  const g = MapImg.g;
  for (let y = 0; y < HT; y++) for (let x = 0; x < WT; x++) { g.fillStyle = MAPCOL[World.t[y * WT + x]]; g.fillRect(x, y, 1, 1); }
  for (const o of World.objs) if (o.kind === 'tree' || o.kind === 'deadtree') { g.fillStyle = o.kind === 'tree' ? '#12281a' : '#2a2420'; g.fillRect(Math.floor(o.x / TILE), Math.floor(o.y / TILE), 1, 1); }
  refreshFog();
}
function refreshFog() {
  const g = FogImg.g; g.clearRect(0, 0, WT, HT); g.fillStyle = '#050709';
  for (let y = 0; y < HT; y++) { let run = -1; for (let x = 0; x <= WT; x++) { const un = x < WT && !World.explored[y * WT + x]; if (un && run < 0) run = x; if (!un && run >= 0) { g.fillRect(run, y, x - run, 1); run = -1; } } }
}
function revealAt(h) {
  const rad = 10, cx = Math.floor(h.x / TILE), cy = Math.floor(h.y / TILE), g = FogImg.g;
  for (let y = -rad; y <= rad; y++) for (let x = -rad; x <= rad; x++) {
    if (x * x + y * y > rad * rad) continue; const tx = cx + x, ty = cy + y; if (tx < 0 || ty < 0 || tx >= WT || ty >= HT) continue;
    const i = ty * WT + tx; if (!World.explored[i]) { World.explored[i] = 1; g.clearRect(tx, ty, 1, 1); }
  }
}
function saveGame() {
  const h = G.heroes[0]; if (!h) return;
  try { localStorage.setItem(SAVE_KEY, JSON.stringify({ v: 1, cls: h.cls, lvl: h.lvl, xp: h.xp, ap: h.ap, at: h.at, rage: h.rage, flasks: h.maxFlasks, s: Save, ex: packExplored() })); } catch (e) { }
}
function loadGame() { try { const s = JSON.parse(localStorage.getItem(SAVE_KEY)); return s && s.v === 1 ? s : null; } catch (e) { return null; } }
function resetMons() {
  G.mons.length = 0; G.shots.length = 0; G.zones.length = 0; G.souls.length = 0;
  World.camps.forEach((c, i) => {
    if (c.elite && Save.elites[i]) return;
    for (let k = 0; k < c.n; k++) {
      let x = c.x, y = c.y;
      for (let tr = 0; tr < 12; tr++) { const a = hash2(i, k, 200 + tr) * 6.283, r = hash2(i, k, 300 + tr) * c.spread; x = c.x + Math.cos(a) * r; y = c.y + Math.sin(a) * r; if (!World.blocked(x, y, 7)) break; }
      if (World.blocked(x, y, 7)) continue;
      const m = spawnMon(c.type, x, y, c.elite, i, k); if (i % 2 === 1 || c.elite) m.state = 'sleep';   // varannan flock ligger begravd tills du kommer nära
    }
  });
}
function startGame(cls, sv) {
  for (const o of World.objs) { if (o.kind === 'rest') o.lit = false; if (o.kind === 'chest') o.opened = false; }
  World.explored.fill(0); Save.elites = {}; Save.chests = {}; Save.rests = { 0: 1 }; Save.restAt = 0; Save.talked = false;
  const h = newHero(cls);
  if (sv) {
    Object.assign(Save, sv.s); h.lvl = sv.lvl; h.xp = sv.xp; h.ap = sv.ap; h.at = sv.at; h.rage = sv.rage || 0; h.maxFlasks = sv.flasks || 3; h.flasks = h.maxFlasks; unpackExplored(sv.ex);
    const r = World.rests[Save.restAt] || World.rests[0]; h.x = r.x; h.y = r.y + 10;
  }
  for (const r of World.rests) r.lit = !!Save.rests[r.rid];
  for (const c of World.chests) c.opened = !!Save.chests[c.cid];
  h.hp = heroMaxHp(h); h.mana = heroMaxMana(h);
  G.heroes = [h]; G.parts.length = 0; G.texts.length = 0; G.rings.length = 0; G.cuts.length = 0; G.decals.length = 0; Hud.banners.length = 0; Hud.hpLag = 1;
  resetMons(); refreshFog(); revealAt(h); ambInit(); capeInit(h);
  G.cam.x = h.x - W / 2; G.cam.y = h.y - H / 2 - 10;
  weather = []; for (let i = 0; i < 120; i++) weather.push({ x: Math.random() * W, y: Math.random() * H, vx: -14 - Math.random() * 14, vy: 26 + Math.random() * 30, k: i % 9 === 0 ? 2 : i % 4 === 0 ? 1 : 0, ph: Math.random() * 6 });
  mode = 'play'; overlay = null; dialog = null;
  if (!sv) { card = { title: 'ASKHEDEN', sub: 'DÄR SOLEN DOG', text: 'Solen dog över Askfall. Under den röda ringen reste sig de döda, och klockorna tystnade. Du svor en gång att skydda staden. Nu återstår bara eden, och ' + (cls ? 'hammaren.' : 'svärdet.') }; mode = 'card'; }
  else banner('ASKHEDEN', 'DÄR SOLEN DOG');
}
function doRest(h, r) {
  h.state = 'rest'; h.t = 0; restT = 1.3; Sfx.bell(0.5);
  r.lit = true; Save.rests[r.rid] = 1; Save.restAt = r.rid;
}
function finishRest(h) {
  h.state = 'idle'; h.hp = heroMaxHp(h); h.mana = heroMaxMana(h); h.st = 100; h.flasks = h.maxFlasks;
  resetMons(); saveGame(); banner('VILAD', 'FRAMSTEGEN ÄR SPARADE · MONSTREN HAR REST SIG IGEN');
}
function respawn() {
  const h = G.heroes[0], r = World.rests[Save.restAt] || World.rests[0];
  h.dead = false; h.state = 'idle'; h.x = r.x; h.y = r.y + 10; h.dir = 0; h.fa = Math.PI / 2; h.hp = heroMaxHp(h); h.mana = heroMaxMana(h); h.st = 100; h.flasks = h.maxFlasks; h.inv = 1.5; h.kx = h.ky = 0;
  resetMons(); capeInit(h); pillar(h.x, h.y, ['#275a53', '#9ccfa8', '#f4fbe2'], 0.9); G.cam.x = h.x - W / 2; G.cam.y = h.y - H / 2 - 10; banner('RES DIG, EDSVUREN', r.name);
}
function nearestUse(h) {
  let best = null, bd = 26;
  const list = World.objsIn(h.x - 40, h.y - 40, h.x + 40, h.y + 40, []);
  for (const o of list) {
    if (!(o.kind === 'rest' || o.kind === 'chest' || o.kind === 'gate' || o.kind === 'gateSide' || o.kind === 'sign' || o.kind === 'klockare')) continue;
    if (o.kind === 'chest' && o.opened) continue;
    const d = (o.kind === 'gate' || o.kind === 'gateSide') ? Math.max(Math.abs(o.x - h.x) - 18, Math.abs(o.y - 12 - h.y) - 22, 0) + 8 : dist(o.x, o.y - 2, h.x, h.y);
    if (d < bd) { bd = d; best = o; }
  }
  return best;
}
const KLOCK = ['Du kom för sent, edsvuren. Askfall har redan brunnit.', 'Men klockan i katedralen har inte slagit sitt sista slag. Någon håller den tyst.', 'Heden ligger öppen åt alla håll. Vila vid klockstaplarna, så minns världen var du stod.', 'De som reser sig ur askan minns inte längre vad de var.'];
function useObj(h, o) {
  if (o.kind === 'rest') doRest(h, o);
  else if (o.kind === 'chest') {
    o.opened = true; Save.chests[o.cid] = 1; Sfx.chest(); burst(o.x, o.y - 8, 16, ['#ffe08a', '#c8963c', '#ffffff'], 70, 0.7, 120);
    if (o.loot === 'flask') { h.maxFlasks++; h.flasks++; banner('EN FLASKA TILL', 'DU BÄR NU ' + h.maxFlasks + ' FLASKOR'); }
    else if (o.loot === 'rune') { h.ap += 2; banner('RUNSKÄRVA', '+2 POÄNG ATT FÖRDELA · TAB'); }
    else { gainXp(h, 80); }
    saveGame();
  } else if (o.kind === 'gate' || o.kind === 'gateSide') { banner(o.label, 'STÄNGD · VÄGEN DIT ÖPPNAS I NÄSTA ETAPP'); Sfx.no(); }
  else if (o.kind === 'sign') dialog = { who: 'VÄGVISARE', lines: [o.text], i: 0, t: 0 };
  else if (o.kind === 'klockare') { dialog = { who: 'KLOCKAREN', lines: KLOCK, i: 0, t: 0 }; Save.talked = true; Sfx.bell(0.2); }
}

// ---------- uppdatering ----------
function update(dt) {
  modeT += dt;
  if (mode === 'title') {
    const sv = loadGame(), n = sv ? 2 : 1;
    if (hit('up') || hit('down')) { menuSel = (menuSel + 1) % n; Sfx.ui(); }
    if (hit('ok') || hit('light')) { Sfx.ok(); if (sv && menuSel === 0) startGame(sv.cls, sv); else { mode = 'select'; modeT = 0; } }
    return;
  }
  if (mode === 'select') {
    if (hit('left') || hit('right')) { selCls = 1 - selCls; Sfx.ui(); }
    if (hit('pause')) mode = 'title';
    if (hit('ok') || hit('light')) { Sfx.ok(); startGame(selCls, null); }
    return;
  }
  if (mode === 'card') { if ((hit('ok') || hit('light')) && modeT > 0.3) { mode = 'play'; banner(card.title, card.sub); card = null; } return; }
  const h = G.heroes[0];
  if (dialog) { dialog.t += dt; if (hit('ok') || hit('use') || hit('light')) { if (dialog.t * 40 < dialog.lines[dialog.i].length) dialog.t = 99; else { dialog.i++; dialog.t = 0; if (dialog.i >= dialog.lines.length) dialog = null; } Sfx.ui(); } return; }
  if (overlay) {
    if (overlay === 'map' && (hit('map') || hit('pause'))) overlay = null;
    else if (overlay === 'char') { if (hit('char') || hit('pause')) { overlay = null; saveGame(); } else charInput(h); }
    else if (overlay === 'pause') { if (hit('pause') || hit('ok')) overlay = null; }
    return;
  }
  if (hit('map')) { overlay = 'map'; Sfx.ui(); return; }
  if (hit('char')) { overlay = 'char'; Sfx.ui(); return; }
  if (hit('pause')) { overlay = 'pause'; return; }
  if (G.stop > 0) { G.stop -= dt; return; }
  G.time += dt;
  if (h.state === 'rest') { restT -= dt; h.t += dt; if (restT <= 0) finishRest(h); }
  else {
    if (h.dead) { deadT += dt; if (deadT > 1.6 && hit('ok')) { deadT = 0; respawn(); } } else deadT = 0;
    updateHero(h, dt, Keys);
    Hud.prompt = '';
    if (!h.dead && h.state === 'idle') {
      const o = nearestUse(h);
      if (o) {
        Hud.prompt = o.kind === 'rest' ? 'E · VILA VID ' + o.name : o.kind === 'chest' ? 'E · ÖPPNA KISTAN' : o.kind === 'sign' ? 'E · LÄS' : o.kind === 'klockare' ? 'E · TALA MED KLOCKAREN' : 'E · ' + o.label;
        if (hit('use')) useObj(h, o);
      }
    }
    for (const m of G.mons) if (!m.dead && (Math.abs(m.x - h.x) < 340 && Math.abs(m.y - h.y) < 240)) updateMon(m, dt);
    for (let i = G.mons.length - 1; i >= 0; i--) if (G.mons[i].dead) G.mons.splice(i, 1);
    updateShots(dt);
  }
  revealAt(h); fxUpdate(dt, h);
  // effekter
  for (let i = G.parts.length - 1; i >= 0; i--) { const p = G.parts[i]; p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.grav) { p.vy += p.grav * dt; } p.vx *= 0.96; if (p.life <= 0) G.parts.splice(i, 1); }
  for (let i = G.texts.length - 1; i >= 0; i--) { const p = G.texts[i]; p.life -= dt; p.y -= dt * (p.life > 0.6 ? 40 : 8); if (p.life <= 0) G.texts.splice(i, 1); }
  for (let i = G.rings.length - 1; i >= 0; i--) { G.rings[i].life -= dt; if (G.rings[i].life <= 0) G.rings.splice(i, 1); }
  for (let i = G.cuts.length - 1; i >= 0; i--) { const c = G.cuts[i]; c.t += dt; if (c.t > 0.7) G.cuts.splice(i, 1); }
  G.shake = Math.max(0, G.shake - dt * 30);
  // kamera
  const tx = h.x - W / 2 + Math.cos(h.fa) * 14, ty = h.y - H / 2 - 10 + Math.sin(h.fa) * 10, k = 1 - Math.pow(0.004, dt);
  G.cam.x += (tx - G.cam.x) * k; G.cam.y += (ty - G.cam.y) * k;
  for (const w of weather) { w.x += (w.vx + Math.sin(G.time * 1.3 + w.ph) * 8) * dt; w.y += w.vy * dt; if (w.y > H + 2) { w.y = -2; w.x = Math.random() * (W + 60); } if (w.x < -2) w.x = W + 2; }
}

// ---------- ritning ----------
const DARK = mkCanvas(W, H), DISCS = new Map();
function disc(r) { let c = DISCS.get(r); if (!c) { c = mkCanvas(r * 2 + 1, r * 2 + 1); P(c.g).ell(r, r, r, Math.round(r * 0.8), '#ffffff'); DISCS.set(r, c); } return c; }
const drawList = [], objBuf = [];
const TUFT = [['#16291f', '#356039', '#5c9a54', '#e8e0b8', '#86c06a'], ['#1a2223', '#3e5240', '#96406a', '#e07aa8', '#c85a8a'], ['#0f1513', '#2a3a30', '#44604c', '#9ab89a', '#5a7a60']];
const GLOWS = new Map();
function glowDisc(r) { let c = GLOWS.get(r); if (!c) { c = mkCanvas(r * 2 + 1, r * 2 + 1); P(c.g).ell(r, r, r, Math.round(r * 0.8), '#ff9a3a'); GLOWS.set(r, c); } return c; }
const FOGS = [];
function fogSprite(i) { if (!FOGS[i]) { const c = mkCanvas(150, 34), p = P(c.g); for (let y = 0; y < 34; y++) for (let x = 0; x < 150; x++) { const e = 1 - Math.max(Math.abs(x - 75) / 75, Math.abs(y - 17) / 17); if (fbm(x / 26 + i * 9, y / 9 + i * 5, 80 + i) * 0.7 + e * 0.5 > 0.72) p.p(x, y, '#9db8ae'); } FOGS[i] = c; } return FOGS[i]; }
function shadow(g, x, y, rx) { if (!rx) return; g.fillStyle = 'rgba(2,5,7,0.42)'; const ry = Math.max(1, Math.round(rx * 0.38)); for (let j = -ry; j <= ry; j++) { const w = Math.floor(rx * Math.sqrt(1 - (j * j) / (ry * ry + 0.01)) + 0.35); g.fillRect(Math.round(x) - w, Math.round(y) + j, w * 2 + 1, 1); } }
function renderWorld(g, t) {
  const h = G.heroes[0];
  let cx = Math.round(clamp(G.cam.x, REGIONS[0].x0 * TILE - 40, REGIONS[0].x1 * TILE - W + 40)), cy = Math.round(clamp(G.cam.y, REGIONS[0].y0 * TILE - 40, REGIONS[0].y1 * TILE - H + 60));
  if (G.shake > 0.5) { cx += Math.round((Math.random() - 0.5) * G.shake); cy += Math.round((Math.random() - 0.5) * G.shake); }
  G.vx = cx; G.vy = cy;
  g.fillStyle = '#050709'; g.fillRect(0, 0, W, H);
  g.save(); g.translate(-cx, -cy);
  for (let y = Math.floor(cy / CPX); y <= Math.floor((cy + H) / CPX); y++) for (let x = Math.floor(cx / CPX); x <= Math.floor((cx + W) / CPX); x++) g.drawImage(getChunk(x, y), x * CPX, y * CPX);
  // vattenglitter i myren (den röda ringen speglas)
  const st = Math.floor(t * 3);
  for (let ty = Math.floor(cy / TILE); ty <= Math.floor((cy + H) / TILE) + 1; ty++) for (let tx = Math.floor(cx / TILE); tx <= Math.floor((cx + W) / TILE); tx++) {
    const tt = World.get(tx, ty);
    if (tt === T.GRASS || tt === T.HEATH || tt === T.PEAT) {   // grästuvor som böjer sig i vindbyarna
      const dens = fbm(tx / 5, ty / 5, 74), nT = tt === T.PEAT ? 1 : dens > 0.6 ? 3 : dens > 0.48 ? 2 : 1;
      const C = tt === T.GRASS ? TUFT[0] : tt === T.HEATH ? TUFT[1] : TUFT[2];
      const gust = Math.sin(t * 1.5 - tx * 0.55 - ty * 0.3) + Math.sin(t * 0.37 + ty * 0.2) * 0.6, sw = gust > 0.9 ? 1 : gust < -1.1 ? -1 : 0;
      for (let k = 0; k < nT; k++) {
        const r0 = hash2(tx, ty, 71 + k * 7); if (r0 > (tt === T.PEAT ? 0.2 : nT > 1 ? 0.85 : 0.46)) continue;
        const bx = tx * TILE + 2 + ((hash2(tx, ty, 72 + k * 7) * 11) | 0), by = ty * TILE + 5 + ((hash2(tx, ty, 73 + k * 7) * 10) | 0), tall = nT > 1 ? 2 : 0;
        g.fillStyle = C[0]; g.fillRect(bx - 1, by, 5, 1);
        g.fillStyle = C[1]; g.fillRect(bx, by - 2 - tall, 1, 2 + tall); g.fillRect(bx + 2, by - 1 - tall, 1, 1 + tall); g.fillRect(bx + 3, by - 2, 1, 2);
        g.fillStyle = C[2]; g.fillRect(bx + sw, by - 4 - tall, 1, 2); g.fillRect(bx + 2 + sw, by - 3 - tall, 1, 2); g.fillRect(bx + 3 + sw, by - 3, 1, 1);
        if (tall) { g.fillStyle = C[4]; g.fillRect(bx + sw, by - 5 - tall, 1, 1); g.fillRect(bx + 2 + sw, by - 4 - tall, 1, 1); }
        if (r0 < 0.07) { g.fillStyle = C[3]; g.fillRect(bx + sw, by - 5 - tall, 1, 1); g.fillRect(bx + 3 + sw, by - 4, 1, 1); }
      }
      continue;
    }
    if (tt !== T.BOG) continue;
    { const ph = ((t * 5 + hash2(tx, ty, 9) * 16) % 16) | 0, ry = 3 + ((hash2(tx, ty, 10) * 10) | 0); if (hash2(tx, ty, 11) > 0.45) { g.fillStyle = '#1b4148'; g.fillRect(tx * TILE + ph, ty * TILE + ry, Math.min(4, 16 - ph), 1); g.fillStyle = '#346866'; g.fillRect(tx * TILE + ph + 1, ty * TILE + ry, Math.min(1, 15 - ph), 1); } }
    if (World.get(tx, ty - 1) !== T.BOG) continue;
    const r = hash2(tx, ty, st % 7); if (r > 0.6) { g.fillStyle = r > 0.92 ? '#a81c28' : '#2c5654'; g.fillRect(tx * TILE + ((hash2(tx, ty, 5) * 12) | 0), ty * TILE + ((hash2(tx, ty, 6 + st % 3) * 12) | 0), r > 0.92 ? 2 : 3, 1); }
  }
  // blodfläckar
  for (const d of G.decals) { g.fillStyle = d.c; const r = Math.round(d.r); for (let j = -2; j <= 2; j++) { const w = Math.round(r * (1 - Math.abs(j) / 3) + hash2(j, d.s | 0, 3) * 2); g.fillRect(Math.round(d.x) - w, Math.round(d.y) + j, w * 2, 1); } }
  // zoner, sigill, skuggor, varningar
  for (const z of G.zones) { for (let i = 0; i < 40; i++) { const a = i / 40 * 6.283 + t * 0.4; if (z.t < 1 && i % 2) continue; g.fillStyle = i % 5 === 0 ? '#fff6d0' : '#c88a1c'; g.fillRect(Math.round(z.x + Math.cos(a) * z.r), Math.round(z.y + Math.sin(a) * z.r * 0.8), i % 5 === 0 ? 2 : 1, 1); } drawSigil(g, Math.round(z.x), Math.round(z.y), -t, 1, 0); }
  World.objsIn(cx - 40, cy - 20, cx + W + 40, cy + H + 92, objBuf);
  drawList.length = 0;
  for (const o of objBuf) { const a = objArt(o); o._a = a; if (a.flat) { g.drawImage(a.c, Math.round(o.x) - a.ax, Math.round(o.y) - a.ay); continue; } shadow(g, o.x - Math.round(a.sh * 0.45), o.y + 1, Math.round(a.sh * 1.25)); drawList.push({ y: o.y, o }); }
  for (const m of G.mons) { if (m.dead || m.state === 'sleep') continue; if (m.state === 'spawn') { drawList.push({ y: m.y, m }); continue; } shadow(g, m.x, m.y + (m.type === 'hangd' ? 1 : 0), m.type === 'hund' ? 8 : m.type === 'hangd' ? 5 : 7); drawMonTell(g, m, t); drawList.push({ y: m.y, m }); }
  for (const hh of G.heroes) { if (hh.cls === 1 && !hh.dead) drawSigil(g, Math.round(hh.x), Math.round(hh.y), t, hh.rage / 100, hh.wrath > 0); shadow(g, hh.x, hh.y, hh.state === 'fall' ? 4 : 7); drawList.push({ y: hh.y + 0.1, h: hh }); }
  for (const s of G.shots) { if (s.kind === 'bile') shadow(g, lerp(s.sx, s.tx, s.t / 0.75), lerp(s.sy + 22, s.ty, s.t / 0.75), 3); drawList.push({ y: s.kind === 'bile' ? s.ty : s.y + 8, s }); }
  drawCrowsGround(g, cx, cy, drawList);
  drawList.sort((a, b) => a.y - b.y);
  drawFxUnder(g);
  for (const d of drawList) {
    if (d.o) {
      const o = d.o, a = o._a, X = Math.round(o.x), Y = Math.round(o.y);
      if (a.ghost) { g.globalAlpha = 0.85; g.drawImage(a.c, X - a.ax, Y - a.ay + Math.round(Math.sin(t * 1.6) * 1.5)); g.globalAlpha = 1; if (Math.floor(t * 2) % 2) { g.fillStyle = '#9ccfa8'; g.fillRect(X, Y - 21 + Math.round(Math.sin(t * 1.6) * 1.5), 1, 1); } continue; }
      if (a.sway) { const dx = Math.round(Math.sin(t * 0.9 + o.id * 1.7) * 1.3 + Math.sin(t * 2.3 + o.id) * 0.5); g.drawImage(a.c, 0, a.sway, a.c.width, a.c.height - a.sway, X - a.ax, Y - a.ay + a.sway, a.c.width, a.c.height - a.sway); g.drawImage(a.c, 0, 0, a.c.width, a.sway, X - a.ax + dx, Y - a.ay, a.c.width, a.sway); }
      else g.drawImage(a.c, X - a.ax, Y - a.ay);
      if (a.flames) for (let i = 0; i < a.flames.length; i++) drawFlame(g, X + a.flames[i][0], Y + a.flames[i][1], t, o.id + i, false);
      if (a.rune) { const on = Math.floor(t * 2 + o.id) % 3; g.fillStyle = on ? '#3fd0c0' : '#bff8ee'; const rx = X + a.rune[0], ry = Y - 14; g.fillRect(rx, ry, 1, 6); g.fillRect(rx - 1, ry + 1 + a.rune[1], 3, 1); g.fillRect(rx + 1, ry + 3, 1, 1); }
    } else if (d.fn) d.fn(); else if (d.m) drawMon(g, d.m, t); else if (d.h) drawHero(g, d.h, t); else drawShot(g, d.s, t);
  }
  // kluvna kroppar
  for (const c of G.cuts) {
    if (c.t > 0.45 && Math.floor(c.t * 30) % 2) continue;
    if (c.t < 0.1) { const ca = Math.cos(c.a) * 16, sa = Math.sin(c.a) * 16, mx0 = c.x + MW / 2, my0 = c.y + MFY - 10, pp = P(g); pp.line(mx0 - ca, my0 - sa, mx0 + ca, my0 + sa, '#ff2a4a'); pp.line(mx0 - ca * 0.6, my0 - sa * 0.6 - 1, mx0 + ca * 0.6, my0 + sa * 0.6 - 1, '#ffffff'); }
    const off = c.t * 60, nx = Math.cos(c.a + 1.57), ny = Math.sin(c.a + 1.57), mx = c.x + MW / 2, my = c.y + MFY - 10;
    for (const s of [1, -1]) { g.save(); g.beginPath(); const ca = Math.cos(c.a) * 60, sa = Math.sin(c.a) * 60, ox = nx * off * s * 0.5 + c.vx * c.t, oy = ny * off * s * 0.5 + c.vy * c.t + c.t * c.t * 60; g.translate(Math.round(ox), Math.round(oy)); g.moveTo(mx - ca, my - sa); g.lineTo(mx + ca, my + sa); g.lineTo(mx + ca + nx * 80 * s, my + sa + ny * 80 * s); g.lineTo(mx - ca + nx * 80 * s, my - sa + ny * 80 * s); g.closePath(); g.clip(); g.drawImage(c.c, c.x, c.y); g.restore(); }
  }
  for (const s of G.souls) { if (s.t < 0) continue; const X = Math.round(s.x), Y = Math.round(s.y); g.fillStyle = '#3fd0c0'; g.fillRect(X - 2, Y - 1, 5, 3); g.fillRect(X - 1, Y - 2, 3, 5); g.fillStyle = '#e8fff8'; g.fillRect(X - 1, Y - 1, 3, 3); }
  for (const p of G.parts) { g.fillStyle = p.col; g.fillRect(Math.round(p.x), Math.round(p.y), p.sz, p.sz); }
  for (const r of G.rings) { const k = 1 - r.life / r.max, rad = lerp(r.r0, r.r1, k), n = Math.ceil(rad * 4); if (k > 0.7 && Math.floor(k * 40) % 2) continue; g.fillStyle = r.col; for (let i = 0; i < n; i++) { if (k > 0.5 && i % 2) continue; const a = i / n * 6.283; g.fillRect(Math.round(r.x + Math.cos(a) * rad), Math.round(r.y + Math.sin(a) * rad * 0.8), 1, 1); } }
  drawFxOver(g, t, cx, cy);
  FG = g; for (const p of G.texts) hfText(p.big ? HF7 : (p.s.length > 6 || isNaN(+p.s) ? HF3 : HF5), p.s, p.x, p.y, p.col, 1, p.st);
  g.restore();
  // askregn
  // dimslöjor som driver över heden
  for (let i = 0; i < 5; i++) { const f = fogSprite(i % 3), fx = ((i * 211 - cx * 0.6 - t * (5 + i * 2)) % (W + 160) + (W + 160)) % (W + 160) - 150, fy = ((i * 97 - cy * 0.6) % (H + 60) + (H + 60)) % (H + 60) - 40; g.globalAlpha = 0.1; g.drawImage(f, Math.round(fx), Math.round(fy)); } g.globalAlpha = 1;
  for (const w of weather) { g.fillStyle = w.k === 2 ? '#ff9a3a' : w.k === 1 ? '#a8a290' : '#6c7876'; if (w.k === 0) { g.fillRect(w.x | 0, w.y | 0, 1, 2); g.fillRect((w.x | 0) + 1, (w.y | 0) - 2, 1, 2); } else g.fillRect(w.x | 0, w.y | 0, w.k === 1 && Math.floor(t * 3 + w.ph) % 2 ? 2 : 1, 1); }
  // mörker med ljushål i hårda band
  const dg = DARK.g; dg.globalCompositeOperation = 'source-over'; dg.clearRect(0, 0, W, H); dg.fillStyle = 'rgba(3,7,12,0.24)'; dg.fillRect(0, 0, W, H);
  dg.globalCompositeOperation = 'destination-out';
  const hole = (x, y, r, fl) => { const rr = r + (fl ? (Math.floor(t * 8 + x) % 3) - 1 : 0); for (const [k, a] of [[1, 0.45], [0.7, 0.5], [0.42, 0.6]]) { const d = disc(Math.round(rr * k)); dg.globalAlpha = a; dg.drawImage(d, Math.round(x - cx) - (d.width >> 1), Math.round(y - cy) - (d.height >> 1)); } };
  for (const hh of G.heroes) hole(hh.x, hh.y - 8, hh.wrath > 0 ? 64 : 48 + Math.round(hh.rage / 100 * 10), false);
  for (const o of objBuf) { const a = o._a; if (a && a.flames && a.flames.length) hole(o.x, o.y - 14, a.lamp ? 44 : 64, true); else if (o.kind === 'rune') hole(o.x, o.y - 10, 14, false); else if (o.kind === 'klockare') hole(o.x, o.y - 12, 22, false); }
  for (const m of G.mons) if (!m.dead && m.state !== 'sleep' && (m.type === 'riddare' || m.elite)) hole(m.x, m.y - 16, m.elite ? 30 : 18, true);
  for (const s of G.shots) if (s.kind !== 'bile') hole(s.x, s.y, 22, true);
  dg.globalAlpha = 1; if (G.flash <= 0.12) g.drawImage(DARK, 0, 0);
  // varmt sken kring eldar, i hårda band
  g.globalCompositeOperation = 'lighter';
  for (const o of objBuf) { const a = o._a; if (!(a && a.flames && a.flames.length)) continue; const fl = (Math.floor(t * 8 + o.x) % 3) - 1, base = a.lamp ? 40 : 60; for (const [k, al] of [[1, 0.06], [0.7, 0.07], [0.45, 0.07], [0.22, 0.07]]) { const d = glowDisc(Math.round((base + fl) * k)); g.globalAlpha = al; g.drawImage(d, Math.round(o.x - cx) - (d.width >> 1), Math.round(o.y - 12 - cy) - (d.height >> 1)); } }
  g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  drawLightning(g);
  if (h.wrath > 0) { g.fillStyle = h.cls ? 'rgba(255,220,130,0.07)' : 'rgba(255,80,20,0.09)'; g.fillRect(0, 0, W, H); }
  if (h.hp / heroMaxHp(h) < 0.3 && !h.dead) { g.fillStyle = '#8c1420'; const n = Math.floor(t * 2) % 2 ? 3 : 2; g.fillRect(0, 0, W, n); g.fillRect(0, H - n, W, n); g.fillRect(0, 0, n, H); g.fillRect(W - n, 0, n, H); }
}
let lastT = 0, acc = 0, lastDt = 1 / 60;
function render(t) {
  const g = CG;
  if (mode === 'title') { drawTitle(g, t, menuSel, !!loadGame()); return; }
  if (mode === 'select') { drawSelect(g, t, selCls); return; }
  if (mode === 'card') { drawCard(g, card, t); return; }
  const h = G.heroes[0];
  renderWorld(g, G.time);
  drawHud(g, h, t, lastDt); drawMinimap(g, h, t);
  if (h.state === 'rest') { const k = Math.sin(clamp(1 - restT / 1.3, 0, 1) * Math.PI); g.fillStyle = 'rgba(3,2,6,' + (Math.round(k * 5) / 6).toFixed(2) + ')'; g.fillRect(0, 0, W, H); FG = g; hfText(HF5, 'KLOCKAN SLÅR', W / 2, 120, '#ffe6a0', 1, 2, 2); }
  if (h.dead && deadT > 0.9) { g.fillStyle = 'rgba(20,2,4,0.6)'; g.fillRect(0, 0, W, H); FG = g; hfText(HF5, 'DU FÖLL', W / 2, 104, '#e02a2a', 1, 1, 4); if (deadT > 1.6 && Math.floor(t * 2.5) % 2) hfText(HF5, 'ENTER FÖR ATT RESA DIG IGEN', W / 2, 150, '#d8c8b8', 1); }
  if (dialog) drawDialog(g, dialog, t);
  if (overlay === 'map') drawFullMap(g, h, t); else if (overlay === 'char') drawChar(g, h, t);
  else if (overlay === 'pause') { g.fillStyle = 'rgba(3,4,8,0.7)'; g.fillRect(0, 0, W, H); FG = g; hfText(HF5, 'PAUS', W / 2, 110, '#ffe6a0', 1, 2, 3); hfText(HF3, 'ESC ELLER ENTER FORTSÄTTER · FRAMSTEG SPARAS VID KLOCKSTAPLARNA', W / 2, 146, '#b8b09a', 1); }
}
function frame(ms) {
  const t = ms / 1000; let dt = Math.min(0.05, t - lastT); lastT = t; if (!(dt > 0)) dt = 1 / 60; lastDt = dt;
  try { update(dt); render(t); } catch (e) { console.error(e); if (!frame.err) { frame.err = true; FG = CG; hfText(HF3, 'FEL: ' + String(e.message).slice(0, 80), 4, 4, '#ff5a4a'); } }
  clearPressed();
  requestAnimationFrame(frame);
}
buildWorld(); buildMapImg();
requestAnimationFrame(frame);
