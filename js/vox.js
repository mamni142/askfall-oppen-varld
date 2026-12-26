// Askfall: Öppen värld — blockstil. Figurer och föremål byggs av små kuber (x höger, y mot kameran, z uppåt)
// och ritas snett uppifrån: varje kub visar en ljus ovansida och en mörkare framsida. Ljuset faller uppifrån höger.
'use strict';
const VU = 2;   // en kub är 2 x 2 skärmpixlar
const VMAT = {
  // hjältar
  wst: ['#2a2433', '#4a4460', '#7a7494', '#a8a2c0'], wcl: ['#161019', '#2a2230', '#3e3248'], red: ['#5a0e16', '#9c1a22', '#d83a2a', '#ff6a4a'],
  cop: ['#5a2a10', '#a8521c', '#e08a3a', '#ffc070'], bone: ['#6a614e', '#b0a684', '#e8e0c0'], weye: ['#ffb02a'], vis: ['#0a0810'], emb: ['#3a0c0a', '#8a1c10', '#e0521c', '#ffb050'],
  pst: ['#4a5266', '#7c88a0', '#b4c0d4', '#e6eef8'], pcl: ['#8a8474', '#cfc8b0', '#f4eeda'], gld: ['#7a5210', '#c8961c', '#ffd860', '#fff2b0'],
  nvy: ['#141a2c', '#222c48', '#34446a'], peye: ['#8fd8ff'], glo: ['#a8781c', '#e8c860', '#fff2b0', '#ffffff'], boot: ['#120c0e', '#241a1c', '#3a2a2a'],
  // natur och sten
  bark: ['#231810', '#3a2a1c', '#56422c', '#74603c'], stone: ['#1a1c2a', '#2e3246', '#4a5068', '#747a94'], stoneD: ['#10111a', '#1e2030', '#30344a'],
  moss: ['#1d3d24', '#2e5a30', '#4c8a3e'], berry: ['#8c1420', '#c22a2a', '#ff6a5a'], rune: ['#3fd0c0'],
  leaf0: ['#143020', '#22492a', '#3a7a3a', '#5aa84c'], leaf1: ['#16342a', '#235240', '#3a8262', '#58b084'],
  leaf2: ['#52200e', '#84340f', '#c85a1a', '#f08a3a'], leaf3: ['#18321a', '#2a5022', '#4c8230', '#74b044']
};
function Vox() { this.m = new Map(); }
Vox.prototype.set = function (x, y, z, c) { if (z < 0) return; this.m.set(((z + 8) << 16) | ((y + 64) << 8) | (x + 64), c); };
Vox.prototype.has = function (x, y, z) { return this.m.has(((z + 8) << 16) | ((y + 64) << 8) | (x + 64)); };
Vox.prototype.box = function (x0, y0, z0, w, d, h, c) { for (let z = z0; z < z0 + h; z++) for (let y = y0; y < y0 + d; y++) for (let x = x0; x < x0 + w; x++) this.set(x, y, z, c); return this; };
// klot med ojämn yta; rough 0 ger ett slätt klot
Vox.prototype.ball = function (cx, cy, cz, rx, ry, rz, c, seed, rough) {
  for (let z = cz - rz - 1; z <= cz + rz + 1; z++) for (let y = cy - ry - 1; y <= cy + ry + 1; y++) for (let x = cx - rx - 1; x <= cx + rx + 1; x++) {
    const d = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 + ((z - cz) / rz) ** 2;
    if (d <= 1 + (hash2(x * 3 + z * 11, y * 5 - z * 7, seed || 0) - 0.5) * (rough || 0)) this.set(x, y, z, c);
  }
  return this;
};
// vrid n kvartsvarv kring z-axeln
Vox.prototype.rot = function (n) {
  n = ((n % 4) + 4) % 4; if (!n) return this;
  const r = new Vox();
  for (const [k, c] of this.m) { let x = (k & 255) - 64, y = ((k >> 8) & 255) - 64; const z = (k >> 16) - 8; for (let i = 0; i < n; i++) { const t = x; x = -y - 1; y = t; } r.set(x, y, z, c); }
  return r;
};
Vox.prototype.draw = function (g, ox, oy, seed, clean, ky) {
  ky = ky || VU;   // skärmpixlar per kub i djupled; 1 ger en lägre kamera (mer framsida, mindre tak)
  const arr = [];
  for (const [k, c] of this.m) arr.push([(k & 255) - 64, ((k >> 8) & 255) - 64, (k >> 16) - 8, c]);
  arr.sort((a, b) => a[1] - b[1] || a[2] - b[2]);
  for (const [x, y, z, c] of arr) {
    const top = !this.has(x, y, z + 1), fr = !this.has(x, y + 1, z); if (!top && !fr) continue;
    const M = VMAT[c], n = M.length, sx = ox + x * VU, sy = oy + y * ky - z * VU, h = clean ? 0.3 : hash2(x * 7 + z * 13, y * 5 + z * 3, seed || 0);
    if (fr) {   // framsida: mellanton, mörk under överhäng
      let i = Math.min(1, n - 1);
      if (this.has(x, y + 1, z + 1) || this.has(x + 1, y + 1, z)) i = 0; else if (clean) { if (!this.has(x - 1, y, z) || !this.has(x, y, z - 1) && z > 0) i = 0; else if (!this.has(x + 1, y, z) && n > 2) i = 2; } else if (h < 0.14) i = 0; else if (!this.has(x + 1, y, z) && n > 2 && h > 0.5) i = 2;
      g.fillStyle = M[i]; g.fillRect(sx, sy, VU, VU);
    }
    if (top) {  // ovansida: ljus ton, skuggad av det som står till höger
      let i = Math.min(2, n - 1);
      if (this.has(x + 1, y, z + 1) || this.has(x + 1, y - 1, z + 1)) i = Math.max(0, i - 1); else if (clean) { if (n > 3 && !this.has(x + 1, y, z) ) i = 3; } else if (n > 3 && h > 0.72) i = 3; else if (h < 0.1) i = Math.max(0, i - 1);
      g.fillStyle = M[i]; g.fillRect(sx, sy - ky, VU, ky);
    }
  }
};
const VOXC = new Map();
function voxSprite(key, w, h, ox, oy, build, seed) {
  let c = VOXC.get(key);
  if (!c) { c = mkCanvas(w, h); const m = new Vox(); build(m); m.draw(c.g, ox, oy, seed || 0); VOXC.set(key, c); }
  return c;
}

// ---------- hjältarna ----------
// Modellen byggs vänd mot kameran och vrids sedan till rätt håll. dir: 0 ner, 1 upp, 2 höger, 3 vänster
function heroVoxSpecial(cls, form, anim, f) {
  const v = new Vox(), war = cls === 0;
  const steel = form ? (war ? 'emb' : 'glo') : (war ? 'wst' : 'pst'), leg = war ? 'wcl' : 'nvy', eye = war ? 'weye' : 'peye';
  if (anim === 'roll') {   // hopkrupen i rullningen: ett klot med band som vandrar
    v.ball(0, 0, 4, 4, 4, 4, steel, 3, 0);
    for (const [k] of v.m) { const x = (k & 255) - 64, z = (k >> 16) - 8, s = ((x + z * 2 + f * 3) % 8 + 8) % 8; if (s < 2) v.m.set(k, war ? 'red' : 'gld'); else if (s === 4) v.m.set(k, leg); }
    return v;
  }
  // fallen: utsträckt på marken
  v.box(-7, -2, 0, 9, 5, 2, steel); v.box(-7, -1, 0, 4, 3, 1, leg); v.box(-9, -2, 0, 2, 5, 1, 'boot'); v.box(2, -3, 0, 5, 7, 4, steel);
  v.box(-3, -2, 2, 4, 5, 1, war ? 'red' : 'pcl'); v.box(3, 4, 1, 3, 1, 1, 'vis'); v.set(4, 4, 1, eye);
  if (war) { v.box(7, -1, 2, 1, 2, 2, 'bone'); v.box(2, -2, 4, 5, 2, 1, 'red'); } else for (const x of [2, 4, 6]) v.set(x, -3, 4, 'gld');
  return v;
}
// Hjälten byggs i delar (ben, bål, huvud, armar, sköld) som var och en kan flyttas en pixel i taget.
// Delarna vrids till rätt håll och ritas bakifrån och framåt. dir: 0 ner, 1 upp, 2 höger, 3 vänster
function heroParts(cls, form, anim, f) {
  const war = cls === 0, steel = form ? (war ? 'emb' : 'glo') : (war ? 'wst' : 'pst'), leg = war ? 'wcl' : 'nvy', trim = war ? 'cop' : 'gld', eye = war ? 'weye' : 'peye';
  const P = [], part = (c, pr, o, build) => { const v = new Vox(); build(v); P.push({ v, c, pr, o }); };
  let bob = 0, lean = 0, hl = 0, lLy = 0, lLz = 0, lRy = 0, lRz = 0, aLy = 0, aLz = 0, aRy = 0, aRz = 0, lh = 3;
  if (anim === 'walk') {
    const p = f / 6 * 6.283, s = Math.sin(p), c = Math.cos(p);
    lLy = Math.round(s * 3); lRy = -lLy; lLz = c > 0 ? Math.round(c * 2) : 0; lRz = c < 0 ? Math.round(-c * 2) : 0; bob = Math.abs(c) > 0.6 ? 1 : 0;
    aLy = -Math.round(s * 2); aRy = -aLy; hl = 1;
  } else if (anim === 'idle') { if (f & 1) { bob = -1; aLz = -1; aRz = -1; } }
  else if (anim === 'atk') {
    if (f === 0) { lean = -2; hl = -3; aRz = 6; aRy = -2; aLy = 2; lLy = 2; lRy = -2; }
    else if (f === 1) { lean = 2; hl = 3; aRy = 5; aRz = 3; aLy = -2; lLy = -3; lRy = 3; bob = -1; }
    else { lean = 1; hl = 2; aRy = 3; aRz = 0; aLy = -1; lLy = -2; lRy = 2; }
  } else if (anim === 'hurt') { lean = -2; hl = -3; aLz = 3; aRz = 3; aLy = -1; aRy = -1; bob = -1; lLy = 1; lRy = 2; }
  else if (anim === 'dead') { lh = 1; lean = 1; hl = 4; aLz = -2; aRz = -2; bob = -1; }
  const T = lh;   // bålens botten, i kuber
  part([-2, 0], 0, [0, lLy, lLz], v => { v.box(-3, -1, 0, 2, 3, lh, leg); v.box(-3, -1, 0, 2, 4, 1, 'boot'); });
  part([1.5, 0], 0, [0, lRy, lRz], v => { v.box(1, -1, 0, 2, 3, lh, leg); v.box(1, -1, 0, 2, 4, 1, 'boot'); });
  part([0, 0], 1, [0, lean, bob], v => {   // bål, bälte, vapenrock, axelplåtar
    v.box(-3, -2, T, 6, 5, 4, steel); v.box(-3, -2, T, 6, 5, 1, trim);
    if (war) { v.box(-1, 2, T, 2, 1, 4, 'red'); v.box(-1, 3, Math.max(0, T - 2), 2, 1, 3, 'red'); v.box(-1, -3, Math.max(0, T - 1), 2, 1, 3, 'red'); v.set(-3, 2, T + 2, 'cop'); v.set(2, 2, T + 2, 'cop'); }
    else { v.box(-2, 2, T + 1, 4, 1, 3, 'pcl'); v.box(-1, 2, T + 2, 2, 1, 2, 'gld'); v.box(-2, 3, Math.max(0, T - 2), 4, 1, 3, 'pcl'); v.box(-2, 3, Math.max(0, T - 2), 4, 1, 1, 'nvy'); v.box(-2, -3, Math.max(0, T - 1), 4, 1, 4, 'nvy'); }
    v.box(-5, -2, T + 2, 2, 5, 2, steel); v.box(3, -2, T + 2, 2, 5, 2, steel); v.box(-5, -2, T + 3, 2, 5, 1, trim); v.box(3, -2, T + 3, 2, 5, 1, trim);
    if (war) { v.set(-5, 0, T + 4, 'bone'); v.set(4, 0, T + 4, 'bone'); }
  });
  part([0, 0.2], 2, [0, lean + hl, bob], v => {   // stor hjälm
    const z = T + 4;
    v.box(-4, -3, z, 8, 7, 5, steel); v.box(-3, -2, z + 5, 6, 5, 1, steel);
    v.box(-3, 3, z + 2, 6, 1, 1, 'vis'); v.box(-4, 1, z + 2, 1, 3, 1, 'vis'); v.box(3, 1, z + 2, 1, 3, 1, 'vis');
    v.set(-2, 3, z + 2, eye); v.set(1, 3, z + 2, eye); v.set(-4, 2, z + 2, eye); v.set(3, 2, z + 2, eye);
    if (war) {   // kopparband, horn, röd kam med svans
      v.box(-4, -3, z + 3, 8, 7, 1, 'cop'); v.box(-1, 3, z, 2, 1, 2, 'vis');
      v.box(-6, 0, z + 3, 2, 1, 1, 'bone'); v.box(-6, 0, z + 4, 1, 1, 2, 'bone'); v.box(4, 0, z + 3, 2, 1, 1, 'bone'); v.box(5, 0, z + 4, 1, 1, 2, 'bone');
      v.box(-1, -2, z + 6, 2, 5, 1, 'red'); v.box(-1, -4, z + 3, 2, 1, 3, 'red'); v.box(-1, -4, z + 1, 2, 1, 2, 'red');
    } else {     // gyllene krona och näsjärn
      v.box(-4, -3, z + 4, 8, 7, 1, 'gld'); v.box(-3, -2, z + 4, 6, 5, 1, 'pst');
      for (const x of [-4, -2, 1, 3]) { v.set(x, 3, z + 5, 'gld'); v.set(x, -3, z + 5, 'gld'); }
      v.set(-4, 0, z + 5, 'gld'); v.set(3, 0, z + 5, 'gld'); v.box(-1, 3, z + 2, 2, 1, 2, 'gld'); v.set(0, 3, z + 5, 'gld'); v.set(-1, 3, z + 5, 'gld'); v.set(-1, 3, z + 6, 'gld');
    }
  });
  part([-4.5, 0.1], 3, [0, lean + aLy, bob + aLz], v => { v.box(-5, -1, T - 1, 2, 3, 3, leg); v.box(-5, -1, T - 1, 2, 3, 1, trim); });
  part([4, 0.1], 3, [0, lean + aRy, bob + aRz], v => { v.box(3, -1, T - 1, 2, 3, 3, leg); v.box(3, -1, T - 1, 2, 3, 1, trim); });
  if (!war) part([-5.5, 3], 4, [0, lean + aLy, bob + aLz + (anim === 'atk' && f === 1 ? 3 : 0)], v => {   // sköld med kors
    const z = Math.max(1, T - 1);
    v.box(-8, 2, z, 5, 1, 6, 'pst'); v.box(-7, 2, z - 1, 3, 1, 1, 'pst'); v.box(-8, 2, z + 5, 5, 1, 1, 'gld');
    v.box(-6, 3, z + 1, 1, 1, 4, 'gld'); v.box(-7, 3, z + 3, 3, 1, 1, 'gld');
  });
  return P;
}
function heroFrame(cls, form, dir, anim, f) {
  f = f | 0;
  const key = 'vh' + cls + form + dir + anim + f;
  return sprite(key, HW, HH, p => {
    if (anim === 'roll' || (anim === 'dead' && f >= 1)) { heroVoxSpecial(cls, form, anim, f).rot(anim === 'roll' ? 0 : [0, 2, 3, 1][dir]).draw(p.g, HW / 2, HFY - 2, cls * 5 + 1, true, 1); return; }
    const n = [0, 2, 3, 1][dir];
    const parts = heroParts(cls, form, anim, f).map(q => {
      let cx = q.c[0], cy = q.c[1], ox = q.o[0], oy = q.o[1];
      for (let i = 0; i < n; i++) { let t = cx; cx = -cy; cy = t; t = ox; ox = -oy; oy = t; }
      return { v: q.v.rot(n), ox, oy, oz: q.o[2], cy, pr: q.pr };
    }).sort((a, b) => a.cy - b.cy || a.pr - b.pr);
    for (const q of parts) q.v.draw(p.g, HW / 2 + q.ox, HFY - 2 + Math.round(q.oy / 2) - q.oz, cls * 5 + 1, true, 1);
  });
}

// ---------- natur ----------
OBJ_ART.tree = function (o) {
  const v = o.v % 4;
  return { c: voxSprite('vtree' + v, 56, 86, 28, 76, m => {
    const rng = mkRng(700 + v * 13), L = 'leaf' + v;
    m.box(-1, -1, 0, 3, 3, 14, 'bark'); m.set(-2, 0, 0, 'bark'); m.set(2, 0, 0, 'bark'); m.set(0, 2, 0, 'bark'); m.set(-2, 1, 0, 'bark'); m.set(1, -2, 0, 'bark');
    m.ball(0, 0, 21, 9, 7, 7, L, v * 3 + 1, 0.5);
    for (let i = 0; i < 5; i++) { const a = rng() * 6.283; m.ball(Math.round(Math.cos(a) * 6), Math.round(Math.sin(a) * 4), 17 + ((rng() * 7) | 0), 5, 4, 4, L, i + v * 9, 0.6); }
  }, v + 2), ax: 28, ay: 76, sh: 17, sway: 46 };
};
OBJ_ART.rock = function (o) {
  const v = o.v % 3, r = 3 + v;
  return { c: voxSprite('vrock' + v, 36, 30, 18, 22, m => {
    m.ball(0, 0, 0, r + 1, Math.max(2, r - 1), r, 'stone', v + 40, 0.5);
    for (const [k, c] of m.m) { const x = (k & 255) - 64, y = ((k >> 8) & 255) - 64, z = (k >> 16) - 8; if (c === 'stone' && x < 0 && !m.has(x, y, z + 1) && hash2(x, y, 44 + v) > 0.45) m.m.set(k, 'moss'); }
  }, v + 5), ax: 18, ay: 22, sh: r * 2 + 2 };
};
OBJ_ART.bush = function (o) {
  const v = o.v % 3, L = v === 2 ? 'leaf2' : 'leaf1';
  return { c: voxSprite('vbush' + v, 36, 30, 18, 22, m => {
    m.ball(0, 0, 1, 5, 3, 4, L, v + 60, 0.6); m.ball(-3, 1, 0, 3, 2, 3, L, v + 61, 0.5); m.ball(3, 0, 1, 3, 2, 3, L, v + 62, 0.5);
    if (v === 0) for (const [k] of m.m) { const x = (k & 255) - 64, y = ((k >> 8) & 255) - 64, z = (k >> 16) - 8; if ((!m.has(x, y + 1, z) || !m.has(x, y, z + 1)) && hash2(x * 3, y + z * 5, 66) > 0.9) m.m.set(k, 'berry'); }
  }, v + 7), ax: 18, ay: 22, sh: 11 };
};
OBJ_ART.grave = function (o) {
  const v = o.v % 3;
  return { c: voxSprite('vgrave' + v, 24, 32, 12, 24, m => {
    m.box(-3, -1, 0, 6, 3, 1, 'stoneD');
    if (v === 0) { m.box(-2, 0, 1, 4, 2, 6, 'stone'); m.box(-1, 0, 7, 2, 2, 1, 'stone'); m.box(-1, 1, 3, 2, 1, 1, 'rune'); m.set(0, 1, 2, 'rune'); m.set(0, 1, 4, 'rune'); m.set(0, 1, 5, 'rune'); }
    else if (v === 1) { m.box(-1, 0, 1, 2, 2, 8, 'stone'); m.box(-3, 0, 6, 6, 2, 2, 'stone'); m.set(0, 1, 4, 'rune'); m.set(0, 1, 3, 'rune'); }
    else { m.box(-2, 0, 1, 4, 2, 4, 'stone'); m.box(-2, 0, 5, 2, 2, 2, 'stone'); m.set(1, 0, 5, 'stone'); m.set(3, 2, 0, 'stone'); m.set(-1, 1, 2, 'rune'); m.set(0, 1, 3, 'rune'); }
    m.set(-3, 1, 1, 'moss'); m.set(2, 1, 1, 'moss');
  }, v + 9), ax: 12, ay: 24, sh: 6 };
};

// ---------- monstren i blockstil ----------
Object.assign(VMAT, {
  flesh: ['#3a0c12', '#74101a', '#b3202a', '#e0463a'], hide: ['#241a1e', '#4a3438', '#7a5650', '#a8806a'], kbone: ['#6a614e', '#b0a684', '#e8e0c0', '#fff6dc'],
  iron: ['#11141b', '#2e3542', '#485262', '#72808f'], heye: ['#ff3a2a'], ksteel: ['#1c1c28', '#343646', '#565a72', '#8a8eaa'], cloak: ['#15101a', '#261c2a', '#3a2a3c', '#523a54'],
  kred: ['#500810', '#8c1420', '#c22a2a'], keye: ['#bfe0ff'], keyeW: ['#ffffff'], keyeD: ['#4a5a70'], wood: ['#2e2018', '#4a3424', '#6a4c30', '#8a6a40'], wax: ['#a89c7c', '#d8cfae', '#fff6d0'],
  sack: ['#3a3024', '#5a4a36', '#7e6a4c', '#a08a62'], rot: ['#1c221f', '#34423a', '#566a56', '#869878'], rope: ['#6a5a3a', '#9a8a5a', '#c0b078'], geye: ['#c8f060'], geyeW: ['#ffffff'], bile: ['#5a8a1c', '#9ac83c', '#d8f070'],
  rag: ['#1a1420', '#2e2234', '#463450'], black: ['#0a0408']
});
// Rita en lista delar: vrid n kvartsvarv, sortera bakifrån och framåt
function voxParts(g, P, n, cx, by, seed) {
  const parts = P.map(q => {
    let x = q.c[0], y = q.c[1], ox = q.o[0], oy = q.o[1];
    for (let i = 0; i < n; i++) { let t = x; x = -y; y = t; t = ox; ox = -oy; oy = t; }
    return { v: q.v.rot(n), ox, oy, oz: q.o[2], cy: y, pr: q.pr };
  }).sort((a, b) => a.cy - b.cy || a.pr - b.pr);
  for (const q of parts) q.v.draw(g, cx + q.ox, by + Math.round(q.oy / 2) - q.oz, seed, true, 1);
}
function monParts(type, anim, f) {
  const P = [], part = (c, pr, o, build) => { const v = new Vox(); build(v); P.push({ v, c, pr, o }); };
  if (type === 'hund') {
    // flådd gravhund: kropp längs y, skallen fram, revben och ryggrad i ben
    let bz = 0, hy = 0, hz = 0, jaw = 0, fy = 0, ky = 0, lz = [0, 0, 0, 0], ly = [0, 0, 0, 0];
    if (anim === 'walk') { const p = f / 4 * 6.283, s = Math.sin(p), c = Math.cos(p); ly = [Math.round(s * 3), -Math.round(s * 3), -Math.round(s * 3), Math.round(s * 3)]; lz = [c > 0.3 ? 2 : 0, c < -0.3 ? 2 : 0, c < -0.3 ? 2 : 0, c > 0.3 ? 2 : 0]; bz = f & 1; hz = (f & 1) ? 0 : 1; }
    else if (anim === 'wind') { bz = -2; hz = -3; hy = -1; jaw = 1; ly = [2, 2, -1, -1]; }
    else if (anim === 'strike') { bz = 4; hz = 5; hy = 3; jaw = 3; ly = [5, 5, -5, -5]; lz = [5, 5, 3, 3]; fy = 0; }
    else if (anim === 'stun') { bz = -1; hz = -4; hy = 0; }
    const legs = [[-4, 2], [3, 2], [-4, -5], [3, -5]];
    legs.forEach((L, i) => part([L[0], L[1]], 0, [0, ly[i], lz[i]], v => { v.box(L[0], L[1], 0, 1, 2, 4, i < 2 ? 'hide' : 'flesh'); v.box(L[0], L[1], 0, 1, 3, 1, 'kbone'); }));
    part([0, -1], 1, [0, 0, bz], v => {
      v.box(-3, -5, 3, 6, 9, 4, 'flesh'); v.box(-3, -5, 3, 6, 3, 4, 'hide'); v.box(-3, 2, 3, 6, 2, 5, 'hide');
      for (let y = -2; y <= 1; y += 2) { v.box(-3, y, 4, 6, 1, 3, 'kbone'); }
      v.box(-1, -5, 7, 2, 9, 1, 'kbone'); for (let y = -4; y <= 3; y += 2) { v.set(0, y, 8, 'kbone'); v.set(-1, y, 8, 'kbone'); }
      v.box(-1, -7, 6, 2, 2, 1, 'kbone'); v.box(-1, -8, 7, 1, 1, 1, 'kbone');   // bensvans
      v.box(-3, 3, 3, 6, 1, 5, 'iron'); v.set(-2, 4, 2, 'iron'); v.set(-2, 4, 1, 'iron');   // halsring med bruten kedja
    });
    part([0, 5], 2, [0, hy, bz + hz], v => {   // skalle med nos
      v.box(-3, 4, 4, 6, 3, 4, 'kbone'); v.box(-2, 7, 4, 4, 3, 3, 'kbone'); v.set(-3, 6, 6, 'black'); v.set(2, 6, 6, 'black'); v.set(-3, 6, 7, 'heye'); v.set(2, 6, 7, 'heye'); v.set(-2, 6, 7, 'heye'); v.set(1, 6, 7, 'heye');
      v.set(-3, 4, 8, 'hide'); v.set(2, 4, 8, 'hide'); v.set(-1, 9, 5, 'black'); v.set(0, 9, 5, 'black'); v.box(-2, 9, 4, 4, 1, 1, 'kbone');
    });
    part([0, 6], 3, [0, hy, bz + hz - jaw], v => { v.box(-2, 5, 3, 4, 5, 1, 'kbone'); if (jaw) { v.box(-1, 6, 4, 2, 3, 1, 'kred'); } });
    return P;
  }
  if (type === 'riddare') {
    // död riddare: stor hjälm med gravljus, mantel, kistlock till sköld
    let bob = 0, lean = 0, hl = 0, lLy = 0, lRy = 0, lLz = 0, lRz = 0, sy = 0, sz = 0, sx = 0, aRz = 0, aRy = 0, eye = 'keye';
    if (anim === 'walk') { const p = f / 4 * 6.283, s = Math.sin(p), c = Math.cos(p); lLy = Math.round(s * 3); lRy = -lLy; lLz = c > 0.3 ? 2 : 0; lRz = c < -0.3 ? 2 : 0; bob = f & 1; sz = (f & 1) ? 0 : 1; aRy = -Math.round(s * 2); }
    else if (anim === 'wind') { lean = -2; hl = -2; sz = 3; aRz = 5; eye = 'keyeW'; lLy = 2; lRy = -2; }
    else if (anim === 'strike') { lean = 3; hl = 3; sx = -5; sz = -1; aRy = 5; aRz = 2; lLy = -3; lRy = 3; bob = -1; }
    else if (anim === 'stun') { lean = 1; hl = 4; sz = -5; sy = 1; bob = -2; aRz = -2; eye = 'keyeD'; }
    const T = 2;
    part([-2, 0], 0, [0, lLy, lLz], v => { v.box(-3, -1, 0, 2, 3, T, 'ksteel'); v.box(-3, -1, 0, 2, 4, 1, 'black'); });
    part([1.5, 0], 0, [0, lRy, lRz], v => { v.box(1, -1, 0, 2, 3, T, 'ksteel'); v.box(1, -1, 0, 2, 4, 1, 'black'); });
    part([0, -3], 0, [0, lean - 1, bob], v => { v.box(-4, -4, 1, 8, 1, T + 5, 'cloak'); v.box(-4, -3, T + 2, 8, 1, 3, 'cloak'); for (const x of [-4, -1, 2]) v.set(x, -4, 0, 'cloak'); });   // mantel med trasig fåll
    part([0, 0], 1, [0, lean, bob], v => {
      v.box(-3, -2, T, 6, 5, 4, 'ksteel'); v.box(-3, -2, T, 6, 5, 1, 'iron'); v.box(-1, 2, T, 2, 1, 4, 'kred'); v.box(-1, 3, Math.max(0, T - 2), 2, 1, 3, 'kred');
      v.box(-5, -2, T + 2, 2, 5, 2, 'ksteel'); v.box(3, -2, T + 2, 2, 5, 2, 'ksteel'); v.set(-5, 0, T + 4, 'iron'); v.set(4, 0, T + 4, 'iron');
    });
    part([0, 0.2], 2, [0, lean + hl, bob], v => {
      const z = T + 4;
      v.box(-4, -3, z, 8, 7, 5, 'ksteel'); v.box(-3, -2, z + 5, 6, 5, 1, 'ksteel'); v.box(-4, -3, z + 3, 8, 7, 1, 'iron');
      v.box(-3, 3, z + 2, 6, 1, 1, eye); v.box(-4, 1, z + 2, 1, 3, 1, eye); v.box(3, 1, z + 2, 1, 3, 1, eye); v.box(-1, 3, z, 2, 1, 2, 'black'); v.set(-1, 3, z + 2, 'black'); v.set(0, 3, z + 2, 'black');
      if (anim !== 'stun') { v.box(-2, -1, z + 6, 1, 1, 2, 'wax'); v.box(1, 1, z + 6, 1, 1, 2, 'wax'); } else { v.set(-2, -1, z + 6, 'wax'); v.set(1, 1, z + 6, 'wax'); }
    });
    part([4, 0.1], 3, [0, lean + aRy, bob + aRz], v => { v.box(3, -1, T - 1, 2, 3, 3, 'ksteel'); v.box(3, -1, T - 1, 2, 3, 1, 'iron'); });
    part([-5.5, 3], 4, [sx, lean + sy, bob + sz], v => {   // kistlocket
      v.box(-8, 2, 1, 6, 1, 9, 'wood'); v.box(-7, 2, 0, 4, 1, 1, 'wood'); v.box(-7, 2, 10, 4, 1, 1, 'wood');
      v.box(-8, 3, 2, 6, 1, 1, 'iron'); v.box(-8, 3, 8, 6, 1, 1, 'iron'); v.box(-6, 3, 3, 2, 1, 5, 'kbone'); v.box(-7, 3, 6, 4, 1, 1, 'kbone');
    });
    return P;
  }
  // hängling: lik i rep, säckhuva med ett lysande öga
  let sw = (f & 1) ? 1 : -1, lg = -sw, az = 0, ay = 0, by = 0, hy2 = 0, kn = 0, eye = 'geye', spit = false;
  if (anim === 'wind') { kn = 3; az = 6; ay = 1; eye = 'geyeW'; }
  else if (anim === 'strike') { by = 5; ay = 4; az = 4; lg = -3; }
  else if (anim === 'spit') { hy2 = 3; spit = true; eye = 'geyeW'; }
  else if (anim === 'stun') { sw = 0; lg = 0; eye = 'black'; az = -1; }
  const H = 2;   // hänger två kuber över marken
  part([0, 0], 0, [sw, by, 0], v => { for (let z = H + 15; z < 23; z++) v.set(0, 0, z, 'rope'); });
  part([-1, 0], 1, [sw + lg, by, kn], v => { v.box(-2, -1, H, 1, 2, 5, 'rot'); v.box(-2, -1, H, 1, 3, 1, 'black'); });
  part([1, 0], 1, [sw + lg, by, kn ? kn - 1 : 0], v => { v.box(1, -1, H, 1, 2, 5, 'rot'); v.box(1, -1, H, 1, 3, 1, 'black'); v.box(1, -1, H + 1, 1, 2, 1, 'iron'); });
  part([0, 0], 2, [sw, by, 0], v => {
    v.box(-2, -1, H + 5, 4, 3, 5, 'rot'); v.box(-2, -1, H + 4, 4, 3, 2, 'rag'); v.set(-1, 1, H + 3, 'rag'); v.set(1, 1, H + 3, 'rag');
    for (let z = H + 7; z <= H + 9; z += 2) v.box(-2, 1, z, 4, 1, 1, 'kbone');
  });
  part([-3, 0.1], 3, [sw, by + ay, az], v => { v.box(-3, 0, H + 4, 1, 1, 6, 'rot'); v.box(-3, 0, H + 3, 1, 2, 1, 'kbone'); });
  part([3, 0.1], 3, [sw, by + ay, az], v => { v.box(2, 0, H + 4, 1, 1, 6, 'rot'); v.box(2, 0, H + 3, 1, 2, 1, 'kbone'); });
  part([0, 0.3], 4, [sw, by + hy2, 0], v => {
    const z = H + 10;
    v.box(-3, -2, z, 6, 5, 5, 'sack'); v.box(-2, -1, z + 5, 4, 3, 1, 'sack'); v.box(-3, -2, z, 6, 5, 1, 'rope');
    v.set(-2, 2, z + 3, eye); v.set(-2, 2, z + 2, 'black'); v.box(0, 2, z + 3, 2, 1, 1, 'black'); v.set(-3, 1, z + 3, eye);
    if (spit) { v.box(-1, 3, z + 1, 2, 2, 1, 'bile'); v.set(0, 5, z, 'bile'); }
  });
  return P;
}
function monFrame(type, dir, anim, f, variant) {
  f = f | 0;
  const key = 'vm' + type + dir + anim + f + (variant || '');
  return sprite(key, MW, MH, p => { voxParts(p.g, monParts(type, anim, f), [0, 2, 3, 1][dir], MW / 2, MFY - 2, type.length + 3); });
}

// ---------- byggnader och föremål i blockstil ----------
Object.assign(VMAT, {
  slate: ['#1a1c2a', '#2e3246', '#4a5068', '#747a94'], slateD: ['#10111a', '#1e2030', '#30344a'], roof: ['#141220', '#262236', '#3c3654', '#585078'],
  brz: ['#3a2408', '#9a6c1c', '#c8963c', '#ffe08a'], vert: ['#143a34', '#2a6e5e', '#58b094', '#8ad8bc'], glass: ['#8c1420', '#e02a2a', '#ff6a4a'],
  dbark: ['#0e0b0c', '#2a2420', '#4a4238', '#6e6250'], ember: ['#ff9a3a']
});
function vobj(key, w, h, ox, oy, build, seed) {
  let c = VOXC.get(key);
  if (!c) { c = mkCanvas(w, h); const m = new Vox(); build(m); m.draw(c.g, ox, oy, seed || 0, true); VOXC.set(key, c); }
  return c;
}
// gren: en rad kuber som vandrar i rummet och kan dela sig
function vlimb(m, rng, x, y, z, dx, dy, dz, len, mat, depth) {
  for (let i = 0; i < len; i++) { m.set(Math.round(x), Math.round(y), Math.round(z), mat); x += dx; y += dy; z += dz; dx += (rng() - 0.5) * 0.3; dy += (rng() - 0.5) * 0.2; }
  if (depth > 0) for (let k = 0; k < 2; k++) vlimb(m, rng, x, y, z, dx + (k ? 0.7 : -0.7) + (rng() - 0.5) * 0.4, dy + (rng() - 0.5) * 0.6, 0.5 + rng() * 0.4, Math.max(2, Math.round(len * 0.65)), mat, depth - 1);
  return [x, y, z];
}
OBJ_ART.deadtree = function (o) {
  const v = o.v & 3;
  return { c: vobj('vdtree' + v, 64, 84, 32, 74, m => {
    const rng = mkRng(900 + v * 17);
    m.box(-1, -1, 0, 3, 3, 9 + v, 'dbark'); m.box(-2, -1, 0, 5, 3, 2, 'dbark'); m.set(-3, 0, 0, 'dbark'); m.set(3, 1, 0, 'dbark'); m.set(0, 2, 0, 'dbark'); m.set(-2, 2, 0, 'dbark');
    m.set(0, 1, 5, 'black'); m.set(0, 1, 6, 'black');   // hål i stammen
    const top = 9 + v, tips = [];
    for (let k = 0; k < 4; k++) { const a = k / 4 * 6.283 + rng(); tips.push(vlimb(m, rng, 0, 0, top - 1 - (k & 1) * 2, Math.cos(a) * 0.8, Math.sin(a) * 0.5, 0.8, 6 + ((rng() * 3) | 0), 'dbark', 2)); }
    vlimb(m, rng, 0, 0, top, 0.1, 0, 1, 5, 'dbark', 1);
    if (v === 1) { const t = tips[0]; for (let z = Math.round(t[2]) - 1; z > Math.round(t[2]) - 7; z--) m.set(Math.round(t[0]), Math.round(t[1]), z, 'rope'); m.box(Math.round(t[0]) - 1, Math.round(t[1]), Math.round(t[2]) - 9, 3, 1, 2, 'rope'); }
    if (v === 2) { m.set(-2, 1, 4, 'kbone'); m.set(2, 1, 6, 'kbone'); m.box(1, 2, 3, 2, 1, 1, 'kred'); }
  }, v + 20), ax: 32, ay: 74, sh: 10 };
};
OBJ_ART.cross = function (o) {
  const v = o.v % 3, M = v ? 'iron' : 'wood';
  return { c: vobj('vcross' + v, 24, 36, 12, 28, m => {
    m.box(-1, -1, 0, 3, 3, 1, 'slateD'); m.box(0, 0, 1, 1, 1, 10, M); m.box(-2, 0, 7, 5, 1, 1, M);
    if (v === 0) { m.box(-2, 0, 11, 5, 1, 1, 'wood'); m.box(-1, 0, 12, 3, 1, 1, 'wood'); m.set(0, 1, 7, 'kbone'); }
    else if (v === 1) { m.set(-2, 0, 8, 'iron'); m.set(2, 0, 8, 'iron'); m.set(0, 0, 11, 'iron'); m.set(-1, 0, 9, 'iron'); m.set(1, 0, 9, 'iron'); }
    else { m.box(1, 1, 5, 1, 1, 3, 'kred'); m.set(2, 1, 4, 'kred'); }
    m.set(-1, 1, 0, 'moss');
  }, v + 30), ax: 12, ay: 28, sh: 5 };
};
OBJ_ART.statue = function () {
  return { c: vobj('vstatue', 44, 64, 22, 52, m => {
    m.box(-5, -3, 0, 10, 7, 1, 'slateD'); m.box(-4, -3, 1, 8, 6, 3, 'slate'); m.box(-5, -3, 4, 10, 7, 1, 'slate');
    m.box(-2, -1, 5, 4, 3, 8, 'slate'); m.box(-3, -1, 5, 6, 3, 3, 'slate');           // kåpa
    m.box(-2, -2, 13, 4, 4, 4, 'slate'); m.box(-1, 1, 14, 2, 1, 2, 'black');             // huva med mörkt ansikte
    m.set(-1, 2, 13, 'kred'); m.set(0, 2, 12, 'kred'); m.set(-1, 2, 11, 'kred');         // gråter blod
    for (let i = 0; i < 9; i++) { const w = i < 6 ? 3 : i < 8 ? 2 : 1; m.box(-3 - w, -2, 7 + i, w, 1, 1, 'slate'); m.box(3, -2, 7 + i, w, 1, 1, 'slate'); }   // vingar
    m.box(-1, 1, 8, 2, 1, 2, 'slate');                                                    // knäppta händer
    m.box(-5, 3, 5, 1, 1, 2, 'wax'); m.box(4, 3, 5, 1, 1, 2, 'wax'); m.set(-4, -3, 5, 'moss'); m.set(3, 3, 1, 'moss'); m.set(-5, 1, 1, 'moss');
  }, 41), ax: 22, ay: 52, sh: 13, flames: [[-9, -9], [9, -9]] };
};
OBJ_ART.pillar = function (o) {
  const v = o.v % 3;
  return { c: vobj('vpillar' + v, 40, 68, 16, 58, m => {
    m.box(-3, -3, 0, 6, 6, 2, 'slate'); m.box(-4, -4, 0, 8, 8, 1, 'slateD');
    const H = v === 0 ? 18 : v === 1 ? 9 : 3;
    m.box(-2, -2, 2, 4, 4, H, 'slate'); for (let z = 3; z < 2 + H; z += 3) m.box(-2, -2, z, 4, 4, 1, 'slateD');
    if (v === 0) { m.box(-3, -3, 20, 6, 6, 2, 'slate'); m.box(-4, -3, 22, 8, 6, 1, 'slate'); m.box(-5, -1, 23, 3, 2, 1, 'slate'); m.box(3, -1, 23, 4, 2, 1, 'slate'); m.set(7, -1, 24, 'slate'); }
    else if (v === 1) { m.set(-2, -2, 11, 'slate'); m.set(1, 1, 11, 'slate'); m.set(-2, 1, 12, 'slate'); m.set(0, 2, 1, 'slateD'); }
    else { m.box(4, 0, 0, 4, 4, 3, 'slate'); m.box(4, 0, 1, 4, 4, 1, 'slateD'); m.set(-1, 0, 5, 'moss'); }
    m.set(-3, 2, 2, 'moss'); m.set(2, 2, 2, 'moss');
  }, v + 50), ax: 16, ay: 58, sh: 9 };
};
OBJ_ART.altar = function () {
  return { c: vobj('valtar', 44, 48, 22, 38, m => {
    m.box(-7, -4, 0, 14, 8, 1, 'slateD'); m.box(-6, -4, 1, 12, 7, 4, 'slate'); m.box(-7, -4, 5, 14, 8, 1, 'slate');
    for (const x of [-5, -2, 1, 4]) m.box(x, 3, 1, 1, 1, 3, 'slateD');                    // blindbågar
    m.box(-2, -4, 6, 4, 8, 1, 'kred'); m.box(-2, 4, 2, 4, 1, 4, 'kred'); m.box(-1, 5, 3, 2, 1, 1, 'brz');
    m.box(-6, -1, 6, 1, 1, 3, 'brz'); m.box(-6, -1, 9, 1, 1, 1, 'wax'); m.box(5, -1, 6, 1, 1, 3, 'brz'); m.box(5, -1, 9, 1, 1, 1, 'wax');
    m.box(0, 0, 7, 1, 1, 1, 'brz'); m.box(-1, 0, 8, 2, 1, 1, 'brz');                    // kalk
  }, 61), ax: 22, ay: 38, sh: 17, flames: [[-11, -23], [11, -23]] };
};
OBJ_ART.rune = function (o) {
  const v = o.v % 3;
  return { c: vobj('vrune' + v, 24, 44, 12, 32, m => {
    m.box(-3, -2, 0, 6, 5, 1, 'slateD'); m.box(-2, -1, 1, 4, 3, 9 + v, 'slate'); m.box(-1, -1, 10 + v, 3 - (v & 1), 3, 2, 'slate'); m.set(-2, 1, 1, 'moss'); m.set(1, 1, 2, 'moss');
    m.box(-1, 1, 4, 2, 1, 5, 'slateD');   // nisch för runan
  }, v + 70), ax: 12, ay: 32, sh: 7, rune: [0, o.v] };
};
OBJ_ART.lantern = function () {
  return { c: vobj('vlantern', 28, 44, 8, 36, m => {
    m.box(-1, -1, 0, 3, 3, 1, 'slateD'); m.box(0, 0, 1, 1, 1, 13, 'iron'); m.box(0, 0, 13, 5, 1, 1, 'iron'); m.set(1, 0, 12, 'iron');
    m.set(4, 0, 12, 'iron'); m.box(3, -1, 8, 3, 3, 1, 'iron'); m.box(3, -1, 9, 3, 3, 2, 'brz'); m.box(3, -1, 11, 3, 3, 1, 'iron'); m.set(4, 1, 9, 'ember'); m.set(4, 1, 10, 'ember');
  }, 81), ax: 8, ay: 36, sh: 5, flames: [[9, -19]], lamp: true };
};
OBJ_ART.sign = function () {
  return { c: vobj('vsign', 28, 36, 14, 28, m => {
    m.box(-1, -1, 0, 3, 3, 1, 'slateD'); m.box(0, 0, 1, 1, 1, 11, 'wood'); m.box(-4, 1, 8, 8, 1, 2, 'wood'); m.box(-3, 1, 5, 7, 1, 2, 'wood'); m.set(4, 1, 9, 'wood'); m.set(-4, 1, 5, 'wood');
    m.set(-2, 2, 9, 'black'); m.set(0, 2, 9, 'black'); m.set(2, 2, 8, 'black'); m.set(-1, 2, 6, 'black'); m.set(1, 2, 5, 'black');
  }, 82), ax: 14, ay: 28, sh: 5 };
};
OBJ_ART.rest = function (o) {
  const lit = o.lit ? 1 : 0;
  return { c: vobj('vrest' + lit, 44, 64, 22, 50, m => {
    m.box(-7, -3, 0, 14, 7, 1, 'slateD'); m.box(-6, -2, 1, 12, 5, 1, 'slate');
    m.box(-5, -1, 2, 1, 2, 12, 'wood'); m.box(4, -1, 2, 1, 2, 12, 'wood'); m.box(-6, -1, 13, 12, 2, 1, 'wood'); m.box(-4, -1, 11, 1, 2, 2, 'wood'); m.box(3, -1, 11, 1, 2, 2, 'wood');
    m.box(-8, -3, 14, 16, 6, 1, 'roof'); m.box(-7, -2, 15, 14, 4, 1, 'roof'); m.box(-5, -1, 16, 10, 2, 1, 'roof'); m.set(-8, 0, 15, 'roof'); m.set(7, 0, 15, 'roof');
    const B = lit ? 'gld' : 'vert';
    m.box(-1, 0, 12, 2, 1, 1, 'iron'); m.box(-2, -1, 9, 4, 3, 3, B); m.box(-3, -1, 8, 6, 3, 1, B); m.box(-1, 0, 6, 2, 1, 2, 'iron');
    if (lit) { m.box(-4, 2, 2, 1, 1, 2, 'wax'); m.box(-1, 2, 2, 1, 1, 1, 'wax'); m.box(2, 2, 2, 1, 1, 2, 'wax'); m.set(0, 1, 9, 'ember'); }
    else { m.set(-4, 2, 2, 'wax'); m.set(2, 2, 2, 'wax'); m.set(-6, 2, 1, 'moss'); }
    m.box(4, 2, 2, 2, 1, 1, 'kbone'); m.set(4, 3, 2, 'black');
  }, 90 + lit), ax: 22, ay: 50, sh: 16, flames: o.lit ? [[-7, -5], [-1, -3], [5, -5]] : [] };
};
OBJ_ART.chest = function (o) {
  const op = o.opened ? 1 : 0;
  return { c: vobj('vchest' + op, 28, 30, 14, 20, m => {
    m.box(-4, -3, 0, 8, 5, 3, 'wood'); m.box(-4, -3, 0, 1, 5, 3, 'iron'); m.box(3, -3, 0, 1, 5, 3, 'iron');
    if (op) { m.box(-4, -4, 3, 8, 1, 4, 'wood'); m.box(-4, -4, 3, 1, 1, 4, 'iron'); m.box(3, -4, 3, 1, 1, 4, 'iron'); m.box(-3, -2, 2, 6, 3, 1, 'black'); m.set(-1, 0, 2, 'gld'); }
    else { m.box(-4, -3, 3, 8, 5, 2, 'wood'); m.box(-4, -3, 3, 1, 5, 2, 'iron'); m.box(3, -3, 3, 1, 5, 2, 'iron'); m.box(-1, 2, 2, 2, 1, 2, 'gld'); m.box(-4, -3, 5, 8, 5, 0, 'wood'); }
  }, 95 + op), ax: 14, ay: 20, sh: 10 };
};
OBJ_ART.gallows = function (o) {
  const f = o.flip ? -1 : 1;
  return { c: vobj('vgallows' + (o.flip ? 1 : 0), 64, 56, 32, 46, m => {
    m.box(-7, -2, 0, 6, 4, 1, 'wood'); m.box(-5, -1, 1, 2, 2, 16, 'wood');
    for (let i = 0; i < 9; i++) m.box(-5 + f * i + (f < 0 ? 1 : 0), -1, 16, 1, 2, 1, 'wood');
    for (let i = 1; i < 4; i++) m.set(-5 + f * i + (f < 0 ? 1 : 0), 0, 16 - i - (i > 1 ? 1 : 0), 'wood');
    const rx = -5 + f * 8 + (f < 0 ? 1 : 0);
    for (let z = 9; z < 16; z++) m.set(rx, 0, z, 'rope');
    if (o.flip) { m.box(rx - 1, -1, 4, 3, 3, 5, 'iron'); m.box(rx, 0, 5, 1, 2, 3, 'kbone'); m.set(rx, 1, 7, 'black'); }
    else { m.box(rx - 1, 0, 7, 3, 1, 2, 'rope'); m.set(rx, 0, 8, 'black'); m.box(-4, -1, 17, 2, 1, 2, 'black'); m.set(-3, 0, 18, 'black'); }
  }, 97), ax: 32, ay: 46, sh: 6 };
};
OBJ_ART.skulls = function () {
  return { c: vobj('vskulls', 28, 20, 14, 12, m => {
    for (const [x, y, z] of [[-4, 0, 0], [-1, 1, 0], [2, 0, 0], [-2, -1, 2], [1, -1, 2]]) { m.box(x, y, z, 3, 2, 2, 'kbone'); m.set(x, y + 1, z + 1, 'black'); m.set(x + 2, y + 1, z + 1, 'black'); }
  }, 98), ax: 14, ay: 12, flat: true };
};
OBJ_ART.gate = function (o) {
  const op = o.open ? 1 : 0;
  return { c: vobj('vgate' + op, 60, 84, 30, 76, m => {
    for (const x of [-12, 7]) {     // portpelare med strävor och spira
      m.box(x, -6, 0, 5, 6, 20, 'slate'); m.box(x - (x < 0 ? 1 : 0), -1, 0, 6, 1, 6, 'slate'); m.box(x, -6, 20, 5, 6, 1, 'slateD');
      m.box(x + 1, -5, 21, 3, 4, 2, 'slate'); m.box(x + 2, -4, 23, 1, 2, 3, 'slate');
      for (let z = 4; z < 20; z += 5) m.box(x, -6, z, 5, 6, 1, 'slateD');
    }
    m.box(-7, -6, 15, 14, 6, 6, 'slate'); m.box(-6, -1, 13, 2, 1, 2, 'slate'); m.box(4, -1, 13, 2, 1, 2, 'slate'); m.box(-7, -1, 14, 1, 1, 1, 'slate'); m.box(6, -1, 14, 1, 1, 1, 'slate');   // spetsbåge
    m.box(-6, -6, 21, 12, 6, 2, 'slate'); m.box(-4, -6, 23, 8, 6, 2, 'slate'); m.box(-2, -6, 25, 4, 6, 2, 'slate'); m.box(-1, -5, 27, 2, 4, 2, 'slate');   // gavel
    m.box(-2, -1, 18, 4, 1, 4, 'glass'); m.set(-2, -1, 18, 'slate'); m.set(1, -1, 18, 'slate'); m.set(-2, -1, 21, 'slate'); m.set(1, -1, 21, 'slate'); m.box(-1, -1, 19, 2, 1, 2, 'kred');   // rosettfönster
    m.box(-1, 0, 15, 2, 1, 2, 'kbone'); m.set(-1, 0, 16, 'black'); m.set(0, 0, 16, 'black');   // slutsten: skalle
    if (op) m.box(-7, -5, 0, 14, 1, 15, 'black');
    else { m.box(-7, -3, 0, 14, 1, 15, 'black'); for (let x = -7; x < 7; x += 2) m.box(x, -2, 0, 1, 1, 15, 'iron'); for (const z of [4, 9, 13]) m.box(-7, -2, z, 14, 1, 1, 'iron'); m.box(-2, -1, 6, 4, 1, 4, 'kred'); m.box(-1, -1, 7, 2, 1, 2, 'black'); }
    for (const x of [-10, 9]) { m.box(x, 0, 8, 1, 1, 2, 'iron'); m.set(x, 0, 10, 'ember'); }
    for (const x of [-11, 8]) { m.box(x, 0, 12, 3, 1, 5, 'kred'); m.set(x + 1, 0, 11, 'kred'); m.set(x + 1, 1, 14, 'brz'); }   // fanor
    m.set(-12, -1, 1, 'moss'); m.set(11, -1, 2, 'moss'); m.set(-8, -1, 0, 'moss');
  }, 99), ax: 30, ay: 76, sh: 0, flames: [[-19, -21], [19, -21]] };
};
OBJ_ART.gateSide = function (o) {
  const op = o.open ? 1 : 0;
  return { c: vobj('vgateS' + op, 28, 112, 14, 80, m => {
    for (const [y0, H] of [[-14, 22], [9, 16]]) {     // två vakttorn med koniskt tak
      m.box(-3, y0, 0, 6, 5, H, 'slate'); for (let z = 4; z < H; z += 5) m.box(-3, y0, z, 6, 5, 1, 'slateD');
      m.box(-4, y0 - 1, H, 8, 7, 1, 'slateD'); m.box(-3, y0, H + 1, 6, 5, 2, 'roof'); m.box(-2, y0 + 1, H + 3, 4, 3, 2, 'roof'); m.box(-1, y0 + 2, H + 5, 2, 1, 2, 'roof');
      m.box(-1, y0 + 4, Math.round(H * 0.55), 2, 1, 3, 'black');
    }
    m.box(0, -13, 31, 1, 1, 3, 'iron'); m.box(1, -13, 32, 3, 1, 2, 'kred');   // vimpel
    if (!op) { for (let y = -9; y < 9; y += 2) m.box(0, y, 0, 1, 1, 11, 'iron'); for (const z of [3, 7, 10]) m.box(0, -9, z, 1, 18, 1, 'iron'); m.box(0, -1, 4, 1, 2, 3, 'kred'); }
    m.box(-1, 11, 23, 2, 1, 1, 'iron'); m.set(0, 11, 24, 'ember'); m.set(-3, 13, 1, 'moss'); m.set(2, 13, 0, 'moss');
  }, 100), ax: 14, ay: 80, sh: 0, flames: [[0, -30]] };
};
