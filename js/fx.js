// Askfall: Öppen värld — rörelse och effekter i originalets anda:
// levande mantel, efterbilder, damm, glöd från klingan, träffstjärnor, ljuspelare, blixtar, kråkor, irrbloss
'use strict';
G.ghosts = []; G.stars = []; G.pillars = []; G.flash = 0;
G.arcs = []; G.marks = []; G.shocks = []; G.rays = []; G.puffs = []; G.drops = []; G.stains = []; G.gibs = []; G.halves = [];
const Amb = { crows: [], wisps: [], boltT: 6, bolt: null };

// ---------- manteln: två strängar med fem leder som släpar efter rörelsen ----------
function capeInit(h) { h.cape = [0, 1].map(() => [0, 1, 2, 3, 4].map(i => ({ x: h.x, y: h.y - 12 + i * 2 }))); h.px = h.x; h.py = h.y; }
function capeAnchors(h) {
  const y = h.y - 12 - heroJump(h);
  if (h.dir === 2) return [[h.x - 4, y], [h.x - 2, y + 1]];
  if (h.dir === 3) return [[h.x + 4, y], [h.x + 2, y + 1]];
  return [[h.x - 4, y], [h.x + 4, y]];
}
function capeUpdate(h, dt) {
  if (!h.cape) capeInit(h);
  const vx = (h.x - h.px) / Math.max(dt, 0.001), vy = (h.y - h.py) / Math.max(dt, 0.001); h.px = h.x; h.py = h.y;
  const sp = Math.hypot(vx, vy), bx = sp > 8 ? -vx / sp : (h.dir === 2 ? -0.35 : h.dir === 3 ? 0.35 : 0), by = sp > 8 ? -vy / sp : 0, k = clamp(sp / 90, 0, 1.4);
  const an = capeAnchors(h), t = G.time;
  for (let s = 0; s < 2; s++) {
    let px = an[s][0], py = an[s][1];
    for (let i = 0; i < 5; i++) {
      const n = h.cape[s][i];
      let dx = bx * k * 1.5 + Math.sin(t * 5 + i * 0.9 + s * 2) * 0.22 * (0.4 + k), dy = 1 + by * k * 1.2; const L = Math.hypot(dx, dy) || 1;
      const tx = px + dx / L * 2.3, ty = py + dy / L * 2.3, f = 1 - Math.pow(0.0002, dt) * (0.55 + i * 0.07);
      n.x += (tx - n.x) * clamp(f, 0.05, 1); n.y += (ty - n.y) * clamp(f, 0.05, 1);
      const d = Math.hypot(n.x - px, n.y - py); if (d > 3.2) { n.x = px + (n.x - px) / d * 3.2; n.y = py + (n.y - py) / d * 3.2; }
      px = n.x; py = n.y;
    }
  }
}
function capeDraw(g, h, form) {
  if (!h.cape || h.dead || h.state === 'roll') return;
  const pal = (form ? HPALW : HPAL)[h.cls], an = capeAnchors(h), p = P(g);
  const cols = h.cls ? [pal.M, pal.m, pal.m, pal.h, pal.h] : [pal.M, pal.M, pal.m, pal.h, pal.c];
  for (let pass = 0; pass < 2; pass++) for (let s = 0; s < 2; s++) {
    let px = Math.round(an[s][0]), py = Math.round(an[s][1]);
    for (let i = 0; i < 5; i++) {
      const n = h.cape[s][i], nx = Math.round(n.x), ny = Math.round(n.y), w = i < 3 ? 1 : 0;
      if (!pass) { p.line(px - 1, py, nx - 1, ny, OUTLINE); p.line(px + 1 + w, py, nx + 1 + w, ny, OUTLINE); p.line(px, py + 1, nx, ny + 1, OUTLINE); p.line(px + w, py + 1, nx + w, ny + 1, OUTLINE); }
      else { p.line(px, py, nx, ny, cols[i]); if (w) p.line(px + 1, py, nx + 1, ny, i ? pal.m : cols[i]); if (i === 4 && form && Math.floor(G.time * 10 + s) % 2) p.p(nx, ny + 1, h.cls ? '#ffffff' : '#ffb04a'); }
      px = nx; py = ny;
    }
  }
}

// ---------- efterbilder, stjärnor, pelare ----------
function ghost(c, x, y, col, life) { G.ghosts.push({ c, x: Math.round(x), y: Math.round(y), col, life: life || 0.22, max: life || 0.22, key: c._k || (c._k = 'g' + Math.random()) }); if (G.ghosts.length > 24) G.ghosts.shift(); }
function hitStar(x, y, col, big) { G.stars.push({ x, y, col: col || '#ffffff', life: big ? 0.16 : 0.11, max: big ? 0.16 : 0.11, big: !!big }); }
function pillar(x, y, cols, life) { G.pillars.push({ x, y, cols, life: life || 0.7, max: life || 0.7 }); }
function fxUpdate(dt, h) {
  for (const L of [G.ghosts, G.stars, G.pillars]) for (let i = L.length - 1; i >= 0; i--) { L[i].life -= dt; if (L[i].life <= 0) L.splice(i, 1); }
  G.flash = Math.max(0, G.flash - dt);
  fxCombat(dt);
  // blixtar över heden
  Amb.boltT -= dt;
  if (Amb.boltT <= 0) { Amb.boltT = 7 + Math.random() * 11; G.flash = 0.22; Amb.bolt = { x: 40 + Math.random() * (W - 80), seed: (Math.random() * 999) | 0, t: 0.16 }; Sfx.thunder(); }
  if (Amb.bolt) { Amb.bolt.t -= dt; if (Amb.bolt.t <= 0) Amb.bolt = null; }
  // kråkor: sitter och pickar, lyfter när någon kommer nära
  for (const c of Amb.crows) {
    c.t += dt;
    if (c.st === 0) { if (dist(c.x, c.y, h.x, h.y) < 46) { c.st = 1; c.t = 0; c.vx = (c.x < h.x ? -1 : 1) * (40 + Math.random() * 30); c.vy = -50 - Math.random() * 20; c.z = 0; tone(700, 500, 0.12, 0.05, 'sawtooth'); part(c.x, c.y - 2, c.vx * 0.3, 10, 0.8, '#0c0a10', 30); } }
    else if (c.st === 1) { c.x += c.vx * dt; c.y += c.vy * dt * 0.4; c.z += 70 * dt; if (c.t > 4) c.st = 2; }
  }
  // irrbloss
  for (const w of Amb.wisps) { w.t += dt; w.x = w.hx + Math.sin(w.t * 0.5 + w.ph) * 18 + Math.sin(w.t * 1.3) * 5; w.y = w.hy + Math.cos(w.t * 0.37 + w.ph) * 10; }
}
function ambInit() {
  for (const L of [G.arcs, G.marks, G.shocks, G.rays, G.puffs, G.drops, G.stains, G.gibs, G.halves, G.ghosts, G.stars, G.pillars]) L.length = 0;
  for (const k in GIB) { gibSprite(k, GORE.red); gibSprite(k, GORE.green); }   // ritas i förväg så att första dråpet inte hackar
  Amb.crows.length = 0; Amb.wisps.length = 0; const R = REGIONS[0]; const rng = mkRng(4711);
  for (let i = 0; i < 400 && Amb.crows.length < 34; i++) { const tx = R.x0 + 6 + ((rng() * (R.x1 - R.x0 - 12)) | 0), ty = R.y0 + 6 + ((rng() * (R.y1 - R.y0 - 12)) | 0), x = tx * TILE + 8, y = ty * TILE + 8; if (!World.blocked(x, y, 6) && dist(x, y, World.start.x, World.start.y) > 60) Amb.crows.push({ x, y, st: 0, t: rng() * 9, z: 0, f: rng() < 0.5 }); }
  for (let i = 0; i < 300 && Amb.wisps.length < 22; i++) { const tx = R.x0 + 4 + ((rng() * (R.x1 - R.x0 - 8)) | 0), ty = R.y0 + 4 + ((rng() * (R.y1 - R.y0 - 8)) | 0), c = World.get(tx, ty); if (c === T.BOG || c === T.PEAT || c === T.HEATH) Amb.wisps.push({ hx: tx * TILE + 8, hy: ty * TILE + 4, x: 0, y: 0, t: rng() * 20, ph: rng() * 6 }); }
}
const CROW = { sit: ['..kk..', '.kKkb.', 'kkKk..', 'kkkk..', '.k.k..'], peck: ['......', '.kk...', 'kkKk..', 'kkkKkb', '.k.k..'], f0: ['k....k', 'kk..kk', '.kKKk.', '..kk..'], f1: ['......', '.kKKk.', 'kkkkkk', 'k....k'] };
function crowSprite(k) { return sprite('crow' + k, 8, 7, p => p.grid(1, 1, CROW[k], { k: '#16131c', K: '#2e2a3a', b: '#8a8474' })); }
function drawCrowsGround(g, cx, cy, list) {
  for (const c of Amb.crows) { if (c.st !== 0 || c.x < cx - 10 || c.x > cx + W + 10 || c.y < cy - 10 || c.y > cy + H + 10) continue; list.push({ y: c.y, fn: () => { const s = crowSprite(Math.floor(c.t * 1.7) % 5 === 0 ? 'peck' : 'sit'); if (c.f) { g.save(); g.translate(Math.round(c.x) + 4, 0); g.scale(-1, 1); g.drawImage(s, 0, Math.round(c.y) - 6); g.restore(); } else g.drawImage(s, Math.round(c.x) - 4, Math.round(c.y) - 6); } }); }
}
function drawFxUnder(g) {   // under figurerna: markmärken, blod och efterbilder
  drawGround(g);
  for (const s of G.ghosts) { const k = s.life / s.max; if (k < 0.5 && Math.floor(s.life * 60) % 2) continue; g.drawImage(tinted(s.key, s.c, s.col), s.x, s.y); }
}
function drawFxOver(g, t, cx, cy) {   // över figurerna: stjärnor, pelare, flygande kråkor, irrbloss
  drawAir(g, t); drawStars(g);
  for (const p of G.pillars) { const k = p.life / p.max, w = Math.max(1, Math.round(7 * k)), X = Math.round(p.x), Y = Math.round(p.y); g.fillStyle = p.cols[0]; g.fillRect(X - w, Y - 150, w * 2 + 1, 150); g.fillStyle = p.cols[1]; g.fillRect(X - Math.max(0, w - 2), Y - 150, Math.max(1, w * 2 - 3), 150); if (w > 3) { g.fillStyle = p.cols[2]; g.fillRect(X - 1, Y - 150, 3, 150); } for (let i = 0; i < 8; i++) { g.fillStyle = p.cols[2]; g.fillRect(X - w - 3 + ((hash2(i, Math.floor(t * 20), 4) * (w * 2 + 7)) | 0), Y - ((hash2(i, Math.floor(t * 20), 5) * 90) | 0), 1, 2); } }
  for (const w of Amb.wisps) { if (w.x < cx - 4 || w.x > cx + W + 4 || w.y < cy - 4 || w.y > cy + H + 4) continue; const on = Math.floor(w.t * 3) % 5, X = Math.round(w.x), Y = Math.round(w.y); if (on === 4) continue; g.fillStyle = '#275a53'; g.fillRect(X - 1, Y, 3, 1); g.fillRect(X, Y - 1, 1, 3); g.fillStyle = on ? '#9ccfa8' : '#f4fbe2'; g.fillRect(X, Y, 1, 1); }
  for (const c of Amb.crows) { if (c.st !== 1) continue; const s = crowSprite(Math.floor(c.t * 9) % 2 ? 'f0' : 'f1'); g.drawImage(s, Math.round(c.x) - 4, Math.round(c.y - c.z) - 4); }
}
function drawLightning(g) {   // skärmrymd: blixt och blekt sken
  if (G.flash > 0.12) { g.fillStyle = 'rgba(170,225,205,0.28)'; g.fillRect(0, 0, W, H); }
  if (Amb.bolt) { let x = Amb.bolt.x, y = 0; g.fillStyle = '#f4fbe2'; for (let i = 0; i < 26 && y < 150; i++) { const nx = x + Math.round((hash2(i, Amb.bolt.seed, 1) - 0.5) * 14), ny = y + 4 + ((hash2(i, Amb.bolt.seed, 2) * 5) | 0); P(g).line(x, y, nx, ny, i % 5 === 4 ? '#9ccfa8' : '#f4fbe2'); if (hash2(i, Amb.bolt.seed, 3) > 0.8) P(g).line(nx, ny, nx + (hash2(i, Amb.bolt.seed, 4) > 0.5 ? 9 : -9), ny + 8, '#9ccfa8'); x = nx; y = ny; } }
}
// Vredens aura: flammor som stiger runt hjälten i tre hårda lager
function drawWrathAura(g, h, t) {
  const F = h.cls ? FIRE.holy : FIRE.hot, st = Math.floor(t * 10), X = Math.round(h.x), Y = Math.round(h.y);
  for (let i = 0; i < 9; i++) { const x = X - 9 + i * 2 + ((hash2(i, st, 21) * 2) | 0), hgt = 5 + ((hash2(i, st, 22) * 13) | 0), y0 = Y - 2 - ((hash2(i, 3, 23) * 6) | 0); g.fillStyle = F[0]; g.fillRect(x, y0 - hgt, 1, hgt); g.fillStyle = F[1]; g.fillRect(x, y0 - Math.round(hgt * 0.6), 1, Math.round(hgt * 0.6)); g.fillStyle = F[2]; g.fillRect(x, y0 - Math.round(hgt * 0.25), 1, Math.max(1, Math.round(hgt * 0.25))); }
  // glödande ring på marken
  for (let i = 0; i < 24; i++) { const a = i / 24 * 6.283 + t * 1.5; if (i % 3 === st % 3) continue; g.fillStyle = i % 2 ? F[1] : F[2]; g.fillRect(Math.round(X + Math.cos(a) * 15), Math.round(Y + Math.sin(a) * 6), 1, 1); }
}

// =====================================================================
// Strid: blod, styckade kroppar, markmärken, stötvågor, ljusstrålar, dammoln, huggbågar
// Allt i hela pixlar och hårda band. Marksaker ritas under figurerna, flygande saker över.
// =====================================================================
const GORE = { red: ['#30050a', '#5c0a10', '#8c1420', '#c81e28', '#ff4a3a'], green: ['#12240a', '#24400e', '#42701a', '#9ac83c', '#d8f070'] };
const DUST = ['#4a4f50', '#7a8486', '#b4bab4'];
function bloodPal(m) { return m && m.type === 'hangd' ? GORE.green : GORE.red; }
function capList(L, n) { if (L.length > n) L.splice(0, L.length - n); }
// Blodpölar som ligger kvar (ritas av game.js). Listan hålls kort.
function bloodDecal(x, y, r, c) { if (!G.decals) return; G.decals.push({ x: Math.round(x), y: Math.round(y), r, c, s: Math.random() * 99 }); capList(G.decals, 150); }
function bloodPool(x, y, r, B) { bloodDecal(x, y, r, B[0]); bloodDecal(x + (Math.random() - 0.5) * r, y + (Math.random() - 0.5) * 2, Math.max(2, r * 0.5), B[1]); for (let i = 0; i < 5; i++) stain(x + (Math.random() - 0.5) * r * 3, y + (Math.random() - 0.5) * r, B[i ? 2 : 3], 1 + (i & 1)); }
function stain(x, y, c, w) { G.stains.push({ x: Math.round(x), y: Math.round(y), c, w: w || 1 }); capList(G.stains, 260); }
// Riktad blodstråle: droppar med höjd som faller, landar och blir fläckar
function bloodSpray(x, y, z, ang, n, pow, B, spread, up) {
  for (let i = 0; i < n; i++) {
    const a = ang + (Math.random() - 0.5) * (spread || 0.9), s = pow * (0.25 + Math.random() * 0.95);
    G.drops.push({ x, y, z: z + Math.random() * 4, vx: Math.cos(a) * s, vy: Math.sin(a) * s * 0.8, vz: (up || 1) * (20 + Math.random() * 90), B, big: Math.random() < 0.22 });
  }
  capList(G.drops, 280);
}
// Köttstycken, benbitar, rustningsskärvor och sten. a-e blod mörk->ljus, w/i/s ben, k/l/L stål, x/y/z sten
const GIB = {
  meatA: ['.bcc.', 'bcdec', 'abcdc', '.abb.'], meatB: ['.cd.', 'bcec', 'abc.'], meatC: ['cd', 'bc'],
  gut: ['.cd..c.', 'c..dc.d', 'b...b..'], bone: ['w....cd', 'iwwwwdc', 'i....bc'], rib: ['.iww.', 'i...w', 's...c'],
  skull: ['.iww.', 'iwwww', 'iawaw', '.iww.', '.s.i.'], shard: ['..L', '.lL', 'kl.', 'k..'], shardB: ['lLL', 'kl.'],
  stoneA: ['.yz.', 'xyzz', 'xxy.'], stoneB: ['yz', 'xy'], stoneC: ['z', 'y']
};
const GIBPAL = { w: '#e8dcc0', i: '#a89c82', s: '#6a604e', k: '#454759', l: '#8a8ea8', L: '#d0d4e8', x: '#2c3134', y: '#4c5354', z: '#7a8486' };
function gibSprite(kind, B) {
  const rows = GIB[kind]; B = B || GORE.red;
  return sprite('gib' + kind + (B === GORE.green ? 'g' : 'r'), rows[0].length + 2, rows.length + 2, p => p.grid(1, 1, rows, Object.assign({ a: B[0], b: B[1], c: B[2], d: B[3], e: B[4] }, GIBPAL)));
}
function flipC(c) { if (!c._f) { const f = mkCanvas(c.width, c.height); f.g.translate(c.width, 0); f.g.scale(-1, 1); f.g.drawImage(c, 0, 0); c._f = f; } return c._f; }
function gib(x, y, z, vx, vy, vz, c, B, o) {
  const q = { x, y, z, vx, vy, vz, c, B, t: Math.random(), rest: 0, b: 0, stay: 5 + Math.random() * 4 }; if (o) Object.assign(q, o);
  G.gibs.push(q);
  if (G.gibs.length > 90) { const i = G.gibs.findIndex(e => e.rest > 0 && !e.own); G.gibs.splice(i < 0 ? 0 : i, 1); }
  return q;
}
function gibBurst(x, y, z, ang, n, pow, kinds, B, spread, dry) {
  for (let i = 0; i < n; i++) {
    const a = ang + (Math.random() - 0.5) * (spread || 6.283), s = pow * (0.35 + Math.random() * 0.8);
    gib(x, y, z + Math.random() * 6, Math.cos(a) * s, Math.sin(a) * s * 0.8, 50 + Math.random() * 110, gibSprite(kinds[(Math.random() * kinds.length) | 0], B), dry ? null : B, dry ? { stay: 2.5 + Math.random() * 2 } : null);
  }
}
// Monsterrutans pixlar, lästa en enda gång per ruta (läsning från duk är långsam)
function framePx(fr) {
  if (!fr._px) { const c = document.createElement('canvas'); c.width = fr.width; c.height = fr.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(fr, 0, 0); fr._px = g.getImageData(0, 0, fr.width, fr.height).data; }
  return fr._px;
}
// En bit av själva monstret: sex pixlar ur kroppen med blodig underkant och mörk kontur
function bodyPiece(fr, I, B) {
  const src = framePx(fr), w = fr.width, hh = fr.height, c = mkCanvas(8, 8), im = c.g.createImageData(8, 8), d = im.data, op = new Uint8Array(64);
  const sx = (w >> 1) - 7 + ((Math.random() * 9) | 0), sy = MFY - 10 - ((Math.random() * Math.max(1, I.h - 10)) | 0); let n = 0;
  const put = (x, y, c3) => { const i = (y * 8 + x) * 4; d[i] = c3[0]; d[i + 1] = c3[1]; d[i + 2] = c3[2]; d[i + 3] = 255; };
  for (let y = 0; y < 6; y++) for (let x = 0; x < 6; x++) {
    if ((y === 0 && (x === 0 || x === 5)) || (y === 5 && x < 2) || sy + y < 0 || sy + y >= hh) continue;
    const si = ((sy + y) * w + sx + x) * 4; if (!src[si + 3]) continue;
    put(x + 1, y + 1, [src[si], src[si + 1], src[si + 2]]); op[(y + 1) * 8 + x + 1] = 1; n++;
  }
  if (n < 12) return null;
  for (let x = 1; x < 7; x++) for (let y = 6; y > 0; y--) if (op[y * 8 + x]) { put(x, y, hexRGB(B[x & 1 ? 2 : 3])); break; }
  const oc = hexRGB(OUTLINE);
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { if (op[y * 8 + x]) continue; if ((x > 0 && op[y * 8 + x - 1]) || (x < 7 && op[y * 8 + x + 1]) || (y > 0 && op[y * 8 + x - 8]) || (y < 7 && op[y * 8 + x + 8])) put(x, y, oc); }
  c.g.putImageData(im, 0, 0); return c;
}
// Kroppen klyvs längs en linje: två hela halvor med våt snittyta som flyger isär och sedan faller i bitar
function cutBody(fr, x, y, ca, vx, vy, B, cols, I, elite) {
  const w = fr.width, hh = fr.height, sg = fr.g || fr.getContext('2d'), src = framePx(fr);
  const mx = w / 2, my = MFY - Math.max(6, I.h * 0.5), nx = Math.cos(ca + 1.5708), ny = Math.sin(ca + 1.5708);
  const hs = [mkCanvas(w, hh), mkCanvas(w, hh)], ims = [sg.createImageData(w, hh), sg.createImageData(w, hh)], b3 = hexRGB(B[3]), b2 = hexRGB(B[2]);
  for (let py = 0; py < hh; py++) for (let px = 0; px < w; px++) {
    const i = (py * w + px) * 4; if (!src[i + 3]) continue;
    const dd = (px + 0.5 - mx) * nx + (py + 0.5 - my) * ny, o = ims[dd > 0 ? 0 : 1].data, ad = Math.abs(dd), c = ad < 0.8 ? b3 : ad < 1.7 ? b2 : null;
    o[i] = c ? c[0] : src[i]; o[i + 1] = c ? c[1] : src[i + 1]; o[i + 2] = c ? c[2] : src[i + 2]; o[i + 3] = 255;
  }
  hs[0].g.putImageData(ims[0], 0, 0); hs[1].g.putImageData(ims[1], 0, 0);
  G.halves.push({ c: hs, fr, I, x, y, mx, my, nx, ny, ca, vx, vy, t: 0, B, cols, elite: !!elite });
}
function halfOff(c, s) {
  const t = c.t, up = c.ny * s < -0.3 ? 1 : 0.4;
  return [Math.round(c.nx * s * 46 * t + c.vx * t), Math.round(Math.min(3, c.ny * s * 22 * t + c.vy * t * 0.5 - up * 72 * t + 200 * t * t))];
}
// Markmärken
function crackMark(x, y, r, cols, life, n) {
  const br = [], seed = (Math.random() * 999) | 0; n = n || 7;
  for (let i = 0; i < n; i++) {
    let a = i / n * 6.283 + hash2(i, seed, 1) * 0.7, px = 0, py = 0; const pts = [[0, 0]], segs = 3 + ((hash2(i, seed, 2) * 2) | 0), L = r * (0.6 + hash2(i, seed, 3) * 0.4) / segs;
    for (let j = 0; j < segs; j++) { a += (hash2(i * 7 + j, seed, 4) - 0.5) * 1.2; px += Math.cos(a) * L; py += Math.sin(a) * L * 0.8; pts.push([Math.round(px), Math.round(py)]); }
    br.push(pts);
    if (hash2(i, seed, 5) > 0.45) { const b = pts[1 + ((hash2(i, seed, 6) * (segs - 1)) | 0)], a2 = a + (hash2(i, seed, 7) > 0.5 ? 1.1 : -1.1); br.push([b, [Math.round(b[0] + Math.cos(a2) * L * 0.9), Math.round(b[1] + Math.sin(a2) * L * 0.7)]]); }
  }
  G.marks.push({ kind: 'crack', x: Math.round(x), y: Math.round(y), r, cols, life, max: life, br });
}
function mark(kind, x, y, r, cols, life, delay) { G.marks.push({ kind, x: Math.round(x), y: Math.round(y), r, cols, life, max: life, delay: delay || 0 }); }
function shock(x, y, r0, r1, life, cols, w, delay) { G.shocks.push({ x: Math.round(x), y: Math.round(y), r0, r1, life, max: life, cols, w: w || 4, delay: delay || 0 }); }
function ray(x, y, hgt, w, cols, life, delay) { G.rays.push({ x: Math.round(x), y: Math.round(y), h: hgt, w, cols, life: life || 0.35, max: life || 0.35, delay: delay || 0 }); }
function puff(x, y, vx, vy, r, life, cols) { G.puffs.push({ x, y, vx, vy, r, life: life || 0.4, max: life || 0.4, cols: cols || DUST }); capList(G.puffs, 60); }
function puffRing(x, y, n, spd, r, cols) { for (let i = 0; i < n; i++) { const a = i / n * 6.283 + Math.random() * 0.5; puff(x + Math.cos(a) * 3, y + Math.sin(a) * 2, Math.cos(a) * spd, Math.sin(a) * spd * 0.7, r, 0.32 + Math.random() * 0.2, cols); } }
function twinkle(x, y, col, life) { G.stars.push({ tw: 1, x, y, col, life: life || 0.3, max: life || 0.3 }); }
function gash(x, y, a, len, col, life) { G.stars.push({ gash: 1, x, y, a, len, col, life: life || 0.13, max: life || 0.13 }); }
// Glöd som stiger (krigaren) eller ljusstoft (paladinen)
function emberShower(x, y, n, cols, spd, rise) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, s = spd * (0.2 + Math.random() * 0.8); part(x + Math.cos(a) * 4, y + Math.sin(a) * 3, Math.cos(a) * s, Math.sin(a) * s * 0.5 - (rise || 40) * (0.4 + Math.random()), 0.5 + Math.random() * 0.7, cols[1 + ((Math.random() * 2) | 0)], -30 - Math.random() * 50, Math.random() < 0.25 ? 2 : 1); } }

function fxCombat(dt) {
  for (const L of [G.shocks, G.rays, G.marks, G.puffs]) for (let i = L.length - 1; i >= 0; i--) { const e = L[i]; if (e.delay > 0) { e.delay -= dt; continue; } e.life -= dt; if (e.life <= 0) L.splice(i, 1); }
  for (const e of G.puffs) { e.x += e.vx * dt; e.y += e.vy * dt; const k = Math.pow(0.02, dt); e.vx *= k; e.vy *= k; }
  for (let i = G.arcs.length - 1; i >= 0; i--) { const a = G.arcs[i]; if (a.live) { if (!a.h || a.h.arc !== a || a.h.state !== 'atk') a.live = false; else continue; } a.life -= dt; if (a.life <= 0) G.arcs.splice(i, 1); }
  for (let i = G.drops.length - 1; i >= 0; i--) {
    const d = G.drops[i]; d.px = d.x; d.pz = d.z; d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt; d.vz -= 460 * dt;
    if (d.z <= 0) {
      const r = Math.random(); stain(d.x, d.y, d.B[r < 0.5 ? 1 : r < 0.92 ? 2 : 3], d.big ? 2 : 1);
      if (Math.random() < (d.big ? 0.4 : 0.05)) bloodDecal(d.x, d.y, 2 + Math.random() * 1.6, d.B[Math.random() < 0.6 ? 0 : 1]);
      G.drops.splice(i, 1);
    }
  }
  for (let i = G.gibs.length - 1; i >= 0; i--) {
    const q = G.gibs[i]; q.t += dt;
    if (q.own && !q.own.dead) { G.gibs.splice(i, 1); continue; }
    if (q.rest > 0) { if (!q.own) { q.rest -= dt; if (q.rest <= 0) G.gibs.splice(i, 1); } continue; }
    const nx = q.x + q.vx * dt, ny = q.y + q.vy * dt;
    if (World.blocked(nx, ny, 1)) { q.vx = 0; q.vy = 0; } else { q.x = nx; q.y = ny; }
    q.z += q.vz * dt; q.vz -= 520 * dt;
    if (q.B && Math.random() < dt * 5) G.drops.push({ x: q.x, y: q.y, z: q.z, vx: 0, vy: 0, vz: 0, B: q.B, big: false });
    if (q.z <= 0) {
      q.z = 0;
      if (!q.b && q.vz < -70) { q.b = 1; q.vz *= -0.38; q.vx *= 0.45; q.vy *= 0.45; if (q.B) stain(q.x, q.y, q.B[2], 2); else part(q.x, q.y, 0, -12, 0.25, DUST[1]); }
      else { q.rest = q.stay; if (q.B) { bloodDecal(q.x, q.y + 1, 2 + Math.random() * 2, q.B[Math.random() < 0.5 ? 0 : 1]); stain(q.x + 2, q.y + 1, q.B[3], 1); } if (q.land) q.land(q); }
    }
  }
  for (let i = G.halves.length - 1; i >= 0; i--) {
    const c = G.halves[i]; c.t += dt;
    const cx = c.x + c.mx, cy = c.y + MFY;
    if (c.t < 0.3 && Math.random() < dt * 24) bloodSpray(cx + c.vx * c.t, cy, Math.max(4, c.I.h * 0.5), Math.random() * 6.283, 1, 70, c.B, 6.283, 1.3);
    if (c.t >= 0.4) {
      for (const s of [1, -1]) {
        const o = halfOff(c, s), gx = cx + o[0], gy = cy + Math.max(-2, o[1] * 0.3), a = Math.atan2(c.ny * s * 0.6 + c.vy * 0.01, c.nx * s + c.vx * 0.01);
        for (let k = 0; k < (c.elite ? 4 : 2); k++) { const pc = bodyPiece(c.fr, c.I, c.B); if (pc) { const aa = a + (Math.random() - 0.5) * 2.2, sp = 30 + Math.random() * 60; gib(gx, gy, 3 + Math.random() * 8, Math.cos(aa) * sp, Math.sin(aa) * sp * 0.8, 60 + Math.random() * 90, pc, c.B); } }
        gibBurst(gx, gy, 4, a, c.elite ? 4 : 1, 70, c.kinds || ['meatA', 'meatB', 'meatC', 'bone', 'rib', 'gut'], c.B, 2.6);
        bloodSpray(gx, gy, 5, a, c.elite ? 8 : 3, 80, c.B, 3);
        bloodPool(gx, gy + 1, 3 + Math.random() * 2, c.B);
      }
      G.halves.splice(i, 1);
    }
  }
  // vigd mark: ljusstoft stiger ur marken
  for (const z of G.zones) if (Math.random() < dt * 14) { const a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * z.r; part(z.x + Math.cos(a) * r, z.y + Math.sin(a) * r * 0.8, 0, -14 - Math.random() * 16, 0.7 + Math.random() * 0.5, Math.random() < 0.3 ? '#ffffff' : Math.random() < 0.5 ? '#ffe690' : '#f0b030'); }
}
function onScr(x, y, m) { return x > G.vx - m && x < G.vx + W + m && y > G.vy - m && y < G.vy + H + m; }
// Elliptisk ring med given bredd, ritad rad för rad
function annulus(g, x, y, R, w, col, skip) {
  const Ry = Math.max(1, Math.round(R * 0.8)), Ri = R - w, Riy = Ri * 0.8; g.fillStyle = col;
  for (let j = -Ry; j <= Ry; j++) {
    if (skip && ((j + skip) & 1)) continue;
    const xo = Math.floor(R * Math.sqrt(Math.max(0, 1 - (j * j) / (Ry * Ry + 0.01))) + 0.4), xi = Ri > 0 && Math.abs(j) < Riy ? Math.floor(Ri * Math.sqrt(Math.max(0, 1 - (j * j) / (Riy * Riy + 0.01))) + 0.4) : -1;
    if (xi < 0) g.fillRect(x - xo, y + j, xo * 2 + 1, 1); else if (xo > xi) { g.fillRect(x - xo, y + j, xo - xi, 1); g.fillRect(x + xi + 1, y + j, xo - xi, 1); }
  }
}
function drawGround(g) {   // under figurerna: sprickor, sot, stötvågor, fläckar, liggande bitar, damm
  const p = P(g), t = G.time;
  for (const m of G.marks) {
    if (m.delay > 0 || !onScr(m.x, m.y, 60)) continue;
    const k = m.life / m.max, age = m.max - m.life, X = m.x, Y = m.y;
    if (m.life < 0.5 && Math.floor(m.life * 20) % 2) continue;
    if (m.kind === 'crack') {
      const hot = k > 0.8 ? m.cols[2] : k > 0.6 ? m.cols[1] : k > 0.4 ? m.cols[0] : null, grow = Math.min(1, age / 0.08);
      const cr = Math.max(2, Math.round(m.r * 0.24 * grow));
      p.ell(X, Y + 1, cr + 1, Math.max(1, Math.round(cr * 0.6)), '#07060a');
      for (const pts of m.br) for (let j = 0; j + 1 < pts.length; j++) {
        if (j / (pts.length - 1) > grow) break;
        const a = pts[j], b = pts[j + 1];
        p.line(X + a[0], Y + a[1] + 1, X + b[0], Y + b[1] + 1, '#07060a'); p.line(X + a[0], Y + a[1], X + b[0], Y + b[1], j === 0 ? '#07060a' : '#130f14');
        if (j === 0) p.line(X + a[0] + 1, Y + a[1], X + b[0] + 1, Y + b[1], '#07060a');
        if (hot && j / (pts.length - 1) < (k - 0.4) * 1.9) p.line(X + a[0], Y + a[1], X + b[0], Y + b[1], j === 0 && k > 0.7 ? m.cols[2] : hot);
      }
      if (hot) { p.ell(X, Y + 1, Math.max(1, cr - 1), Math.max(1, Math.round(cr * 0.4)), hot); if (k > 0.7) p.ell(X, Y + 1, Math.max(1, cr - 3), 1, '#ffffff'); }
    } else if (m.kind === 'scorch') {
      const R = Math.round(m.r), Ry = Math.round(R * 0.7); g.fillStyle = '#0c0a0e';
      for (let j = -Ry; j <= Ry; j++) { const w = Math.floor(R * Math.sqrt(1 - (j * j) / (Ry * Ry + 0.01))); for (let i = -w; i <= w; i++) { const e = (i * i) / (R * R) + (j * j) / (Ry * Ry); if ((e > 0.45 || k < 0.4) && ((i + j) & 1)) continue; if (e > 0.8 && ((i + j * 3) & 3)) continue; g.fillRect(X + i, Y + j, 1, 1); } }
    } else if (m.kind === 'star') {   // fyruddig ljusstjärna i marken med ring
      const L = Math.round(m.r * Math.min(1, age / 0.14)), dim = k < 0.25, pulse = Math.floor(t * 3) % 2;
      for (let pass = 0; pass < 3; pass++) {
        if (dim && pass === 2) continue;
        g.fillStyle = m.cols[pass]; const T = [3, 1.6, 0.4][pass], LL = Math.round(L * [1, 0.86, 0.62 + pulse * 0.1][pass]);
        for (let d = 0; d <= LL; d++) {
          if (dim && (d & 1)) continue;
          const hw = Math.round(T * (1 - d / (LL + 1))), dy = Math.round(d * 0.8), hy = Math.max(0, hw - 1);
          g.fillRect(X + d, Y - hy, 1, hy * 2 + 1); g.fillRect(X - d, Y - hy, 1, hy * 2 + 1);
          if (d <= LL * 0.8) { g.fillRect(X - hw, Y + dy, hw * 2 + 1, 1); g.fillRect(X - hw, Y - dy, hw * 2 + 1, 1); }
        }
      }
      for (let i = 0; i < 4; i++) { const a = 0.785 + i * 1.5708, d = L * 0.42; g.fillStyle = m.cols[1]; g.fillRect(Math.round(X + Math.cos(a) * d), Math.round(Y + Math.sin(a) * d * 0.8), 2, 1); }
    } else if (m.kind === 'rune') {   // runcirkel
      const R = Math.round(m.r * Math.min(1, age / 0.1));
      for (let i = 0; i < 20; i++) { const a = i / 20 * 6.283 + t * 2; g.fillStyle = i % 5 === 0 ? m.cols[2] : m.cols[1]; g.fillRect(Math.round(X + Math.cos(a) * R), Math.round(Y + Math.sin(a) * R * 0.5), i % 5 === 0 ? 2 : 1, 1); }
      for (let i = 0; i < 4; i++) { const a = i * 1.5708 - t * 3, x1 = Math.round(X + Math.cos(a) * R * 0.55), y1 = Math.round(Y + Math.sin(a) * R * 0.28); g.fillStyle = m.cols[0]; g.fillRect(x1 - 1, y1, 3, 1); g.fillStyle = m.cols[2]; g.fillRect(x1, y1 - 1, 1, 2); }
    }
  }
  for (const s of G.shocks) {
    if (s.delay > 0 || !onScr(s.x, s.y, 80)) continue;
    const k = 1 - s.life / s.max, R = Math.round(s.r0 + (s.r1 - s.r0) * (1 - (1 - k) * (1 - k))), w = Math.max(1, Math.round(s.w * (1 - k * 0.8))), sk = k > 0.6 ? 1 + (Math.floor(k * 30) & 1) : 0;
    annulus(g, s.x, s.y, R, w, s.cols[0], sk); if (w > 1) annulus(g, s.x, s.y, R, Math.max(1, Math.round(w * 0.6)), s.cols[1], sk); if (k < 0.75) annulus(g, s.x, s.y, R, 1, s.cols[2], sk);
  }
  for (const s of G.stains) { if (!onScr(s.x, s.y, 4)) continue; g.fillStyle = s.c; g.fillRect(s.x, s.y, s.w, 1); if (s.w > 1) g.fillRect(s.x + (s.y & 1), s.y + 1, 1, 1); }
  for (const q of G.gibs) {
    if (!(q.rest > 0) || !onScr(q.x, q.y, 40)) continue;
    if (!q.own && q.rest < 0.9 && Math.floor(q.rest * 14) % 2) continue;
    if (q.own) { const w = weaponSprite(q.own.cls, 0, q.ai, 0); g.drawImage(w, Math.round(q.x - Math.cos(q.ai / WANG * 6.283) * q.len) - WSZ / 2, Math.round(q.y - Math.sin(q.ai / WANG * 6.283) * q.len) - WSZ / 2); g.fillStyle = '#07060a'; g.fillRect(Math.round(q.x) - 2, Math.round(q.y), 5, 1); continue; }
    const c = q.fl ? flipC(q.c) : q.c; g.drawImage(c, Math.round(q.x) - (c.width >> 1), Math.round(q.y) - c.height + 2);
  }
  for (const e of G.puffs) {
    if (e.delay > 0) continue;
    const k = 1 - e.life / e.max, r = Math.max(1, Math.round(e.r * (k < 0.55 ? 0.6 + k * 0.9 : 1.1 - (k - 0.55) * 1.6))), X = Math.round(e.x), Y = Math.round(e.y);
    if (k < 0.75) p.ell(X, Y, r, Math.max(1, Math.round(r * 0.7)), e.cols[0]);
    if (r > 1) p.ell(X + 1, Y - 1, r - 1, Math.max(1, Math.round((r - 1) * 0.6)), e.cols[1]);
    if (r > 2 && k < 0.6) { g.fillStyle = e.cols[2]; g.fillRect(X + 1, Y - Math.round(r * 0.5) - 1, 2, 1); g.fillRect(X + 2, Y - Math.round(r * 0.5), 1, 1); }
  }
}
function drawAir(g, t) {   // över figurerna: halvor, flygande bitar, droppar, strålar, bågar
  const p = P(g);
  for (const c of G.halves) {
    const mx = c.x + c.mx, my = c.y + c.my;
    for (const s of [1, -1]) {
      const o = halfOff(c, s), img = c.c[s > 0 ? 0 : 1], low = c.ny * s > 0.5, crop = low ? Math.min(c.fr.height - 4, Math.round(c.t / 0.4 * 9)) : 0;
      if (crop) g.drawImage(img, 0, 0, img.width, MFY - crop, c.x + o[0], c.y + crop, img.width, MFY - crop); else g.drawImage(img, c.x + o[0], c.y + o[1]);
    }
    if (c.t < 0.09) { const ca = Math.cos(c.ca) * 11, sa = Math.sin(c.ca) * 11; p.line(mx - ca, my - sa + 1, mx + ca, my + sa + 1, c.cols[1]); p.line(mx - ca, my - sa - 1, mx + ca, my + sa - 1, c.cols[2]); p.line(mx - ca * 1.25, my - sa * 1.25, mx + ca * 1.25, my + sa * 1.25, '#ffffff'); }
  }
  for (const q of G.gibs) {
    if (q.rest > 0 || !onScr(q.x, q.y, 60)) continue;
    const X = Math.round(q.x), Y = Math.round(q.y);
    g.fillStyle = 'rgba(2,5,7,0.42)'; g.fillRect(X - 1, Y, 3, 1);
    if (q.own) { const ai = angIdx(q.t * 16), w = weaponSprite(q.own.cls, 0, ai, 0); g.drawImage(w, X - WSZ / 2, Y - Math.round(q.z) - 10 - WSZ / 2); continue; }
    const c = Math.floor(q.t * 11) % 2 ? flipC(q.c) : q.c; q.fl = Math.floor(q.t * 11) % 2;
    g.drawImage(c, X - (c.width >> 1), Y - Math.round(q.z) - c.height + 2);
  }
  for (const d of G.drops) {
    const X = Math.round(d.x), Y = Math.round(d.y - d.z);
    if (d.px !== undefined) { g.fillStyle = d.B[2]; g.fillRect(Math.round(d.px), Math.round(d.y - d.pz), 1, 1); }
    g.fillStyle = d.B[3]; g.fillRect(X, Y, d.big ? 2 : 1, d.big ? 2 : 1); if (d.big) { g.fillStyle = d.B[4]; g.fillRect(X + 1, Y, 1, 1); }
  }
  for (const r of G.rays) {
    if (r.delay > 0) continue;
    const k = r.life / r.max, w = Math.max(0, Math.round(r.w * (k > 0.6 ? 1 : k / 0.6))), X = r.x, Y = r.y, st = Math.floor(t * 30) & 1;
    for (let yy = 0; yy < r.h; yy++) {
      const u = yy / r.h; if (u > 0.82 ? (yy & 3) : u > 0.55 ? ((yy + st) & 1) : 0) continue;
      const x = X + Math.round(yy * 0.3);
      if (w > 0) { g.fillStyle = r.cols[0]; g.fillRect(x - w, Y - yy, w * 2 + 1, 1); }
      if (w > 1) { g.fillStyle = r.cols[1]; g.fillRect(x - w + 1, Y - yy, w * 2 - 1, 1); }
      if (k > 0.3 || !(yy & 1)) { g.fillStyle = r.cols[2]; g.fillRect(x, Y - yy, 1, 1); }
    }
    if (w > 0) { p.ell(X, Y, w + 3, 2, r.cols[0]); p.ell(X, Y, w + 1, 1, r.cols[2]); }
  }
  for (const a of G.arcs) {
    const f = a.live ? 0 : 1 - a.life / a.max;
    if (a.kind === 'thrust') drawThrust(g, a.x, a.y, a.a1, a.R, a.cols, a.wide, f);
    else if (a.kind === 'bash') { drawSlash(g, a.x, a.y, a.a1 - 0.95, a.a1, a.R, a.cols, a.wide, f); drawSlash(g, a.x, a.y, a.a1 + 0.95, a.a1, a.R, a.cols, a.wide, f); }
    else { drawSlash(g, a.x, a.y, a.a0, a.a1, a.R, a.cols, a.wide, f); if (a.inner) drawSlash(g, a.x, a.y, a.a0 + (a.a1 - a.a0) * 0.35, a.a1, a.R - a.inner, a.cols, Math.max(2, a.wide - 5), Math.min(1, f + 0.25)); }
  }
}
function drawStars(g) {
  const p = P(g);
  for (const s of G.stars) {
    const k = 1 - s.life / s.max, X = Math.round(s.x), Y = Math.round(s.y);
    if (s.tw) {   // glimt: liten fyruddig stjärna som blinkar till
      const r = k < 0.25 ? 1 : k < 0.6 ? 2 : k < 0.85 ? 1 : 0;
      g.fillStyle = s.col; g.fillRect(X - r, Y, r * 2 + 1, 1); g.fillRect(X, Y - r, 1, r * 2 + 1); g.fillStyle = '#ffffff'; g.fillRect(X, Y, 1, 1);
    } else if (s.gash) {   // snitt: vit kärna med färgad kant längs hugget
      const ca = Math.cos(s.a), sa = Math.sin(s.a) * 0.82, L = s.len, f0 = k < 0.4 ? -1 : -1 + (k - 0.4) * 2.6, nx = Math.round(-Math.sin(s.a)), ny = Math.round(Math.cos(s.a));
      const x0 = X + ca * L * f0, y0 = Y + sa * L * f0, x1 = X + ca * L, y1 = Y + sa * L;
      if (k < 0.55) { p.line(X + ca * L * f0 * 0.6 + nx, Y + sa * L * f0 * 0.6 + ny, X + ca * L * 0.6 + nx, Y + sa * L * 0.6 + ny, s.col); p.line(X + ca * L * f0 * 0.6 - nx, Y + sa * L * f0 * 0.6 - ny, X + ca * L * 0.6 - nx, Y + sa * L * 0.6 - ny, s.col); }
      p.line(x0, y0, x1, y1, k < 0.55 ? '#ffffff' : s.col);
    } else {      // träffstjärna: långa strålar i kors, korta diagonaler, vit kärna
      const r = Math.round((s.big ? 11 : 7) * (0.45 + k * 0.55)), d = Math.round(r * 0.55), c = k < 0.45 ? '#ffffff' : s.col;
      if (k < 0.6) { g.fillStyle = s.col; g.fillRect(X - d, Y - 1, d * 2 + 1, 3); g.fillRect(X - 1, Y - d, 3, d * 2 + 1); }
      g.fillStyle = c; g.fillRect(X - r, Y, r * 2 + 1, 1); g.fillRect(X, Y - r, 1, r * 2 + 1);
      for (let i = 1; i <= (s.big ? d : d - 1); i++) { if (k > 0.5 && i < d * 0.5) continue; g.fillRect(X - i, Y - i, 1, 1); g.fillRect(X + i, Y - i, 1, 1); g.fillRect(X - i, Y + i, 1, 1); g.fillRect(X + i, Y + i, 1, 1); }
      if (k < 0.45) { g.fillStyle = '#ffffff'; g.fillRect(X - 2, Y - 1, 5, 3); g.fillRect(X - 1, Y - 2, 3, 5); }
    }
  }
}
