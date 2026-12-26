// Askfall: Öppen värld — monstren sedda snett uppifrån: Likhund, Gravriddare, Hängling
'use strict';
const MPAL = {
  // 1-5 flått kött, d/b/B/t ben, e/E ögonglöd, r/R blod, i/I/j järn
  hund: { 1: '#1c1014', 2: '#3c2026', 3: '#683238', 4: '#95504a', 5: '#b9705e', d: '#4a4438', b: '#7d745e', B: '#b9b091', t: '#e6dfc6', e: '#ff3a2a', E: '#ffc49a', k: '#0a0408', r: '#74101a', R: '#b3202a', i: '#2f2d3b', I: '#7d7b94', j: '#b4b2c8' },
  // 1-5 stål, u rost, s/S visirglöd, x/X stearin, n/m/M/c mantel, q/Q blodrött foder, a/o ben, w/W/D/Y kistträ, i/I/j järn
  riddare: { 1: '#16161f', 2: '#2c2e3c', 3: '#4a4d62', 4: '#767a94', 5: '#b4b8d0', u: '#8a4a2a', s: '#9fd4ff', S: '#f2fbff', x: '#e2dac0', X: '#a89f88', k: '#08060c', n: '#120d16', m: '#231a28', M: '#372839', c: '#523c54', q: '#5a1420', Q: '#96202c', a: '#8a8074', o: '#b8b09a', w: '#241810', W: '#42301f', D: '#64482c', Y: '#86663e', i: '#2f2d3b', I: '#5b596e', j: '#9896ac' },
  // 1-4 ruttet kött, g/h/H/G säckväv, c-tal trasor, p/P rep, e/E/y galla och öga, a ben, i/I/j järn
  hangd: { 1: '#161c19', 2: '#2c3a32', 3: '#4c6050', 4: '#7c9072', 5: '#a4b490', g: '#261f18', h: '#463c30', H: '#6c5e4a', G: '#978568', C: '#1c1822', D: '#2f2939', F: '#484056', J: '#655b73', p: '#5a4a2c', P: '#a08c58', e: '#c8f040', E: '#f6ffc0', y: '#8cbc30', Y: '#587c1c', a: '#b8b09a', i: '#2f2d3b', I: '#5b596e', j: '#9896ac', k: '#070905' }
};
const MW = 44, MH = 50, MFY = 44;   // ramstorlek och fotlinje för monster

// Ett formlager: fyll en mask med former och måla den sedan i hårda tonband.
// Ljuset kommer uppifrån höger: kanter mot upp/höger blir ljusa, mot ner/vänster mörka.
function mLayer() {
  const m = new Uint8Array(MW * MH);
  const at = (x, y) => x >= 0 && y >= 0 && x < MW && y < MH && m[y * MW + x] === 1;
  const L = {
    at,
    set(x, y) { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < MW && y < MH) m[y * MW + x] = 1; },
    r(x, y, w, h) { x = Math.round(x); y = Math.round(y); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) L.set(x + i, y + j); },
    ell(cx, cy, rx, ry) {
      cx = Math.round(cx); cy = Math.round(cy);
      for (let y = -ry; y <= ry; y++) { const w = Math.floor(rx * Math.sqrt(Math.max(0, 1 - (y * y) / (ry * ry + 0.0001))) + 0.35); L.r(cx - w, cy + y, w * 2 + 1, 1); }
    },
    ln(x0, y0, x1, y1, w) {
      x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1); w = w || 1;
      const steep = Math.abs(y1 - y0) >= Math.abs(x1 - x0);
      let dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1, e = dx + dy;
      for (;;) {
        if (steep) L.r(x0 - (w >> 1), y0, w, 1); else L.r(x0, y0 - (w >> 1), 1, w);
        if (x0 === x1 && y0 === y1) break;
        const e2 = 2 * e;
        if (e2 >= dy) { e += dy; x0 += sx; }
        if (e2 <= dx) { e += dx; y0 += sy; }
      }
    },
    top(x) { for (let y = 0; y < MH; y++) if (at(x, y)) return y; return -1; },
    paint(p, tones, cap) {
      cap = cap || 4;
      const run = (x, y, dx, dy) => { let k = 0; while (k < cap && at(x + dx * (k + 1), y + dy * (k + 1))) k++; return k; };
      for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
        if (!m[y * MW + x]) continue;
        const s = run(x, y, 0, -1) - run(x, y, 0, 1) + run(x, y, 1, 0) - run(x, y, -1, 0);
        p.p(x, y, tones[s <= 1 - cap ? 3 : s < 0 ? 2 : s <= cap - 2 ? 1 : 0]);
      }
    }
  };
  return L;
}
const mPts = (p, pts, col) => { for (const q of pts) p.p(q[0], q[1], col); };

// ================= LIKHUND =================
// Benkedja (svans, kedja): punkter i tur och ordning, varannan ljus
function mChain(p, x, y, pts, a, b, tip) {
  pts.forEach((q, i) => p.p(x + q[0], y + q[1], i === pts.length - 1 && tip ? tip : i & 1 ? a : b));
}
function hundLeg(L, sx, sy, fx, fy, hind) {
  if (!hind) { const ex = Math.round((sx + fx) / 2) - (Math.abs(fx - sx) > 4 ? 0 : 1), ey = Math.round((sy + fy) / 2); L.ln(sx, sy, ex, ey, 2); L.ln(ex, ey, fx, fy, 2); return; }
  if (Math.abs(fx - sx) > 5 || fy - sy < 5) { const mx = Math.round((sx + fx) / 2), my = Math.round((sy + fy) / 2) + 1; L.ln(sx, sy, mx, my, 3); L.ln(mx, my, fx, fy, 2); return; }
  const kx = sx + 2, ky = sy + Math.round((fy - sy) * 0.4), hx = fx - 2, hy = fy - 3;   // knä fram, has bak
  L.ln(sx, sy, kx, ky, 3); L.ln(kx, ky, hx, hy, 2); L.ln(hx, hy, fx, fy, 2);
}
function hundSkullSide(p, pal, x, y, jaw, mood) {
  // trasigt öra bakom hjässan
  mPts(p, [[x + 1, y - 1], [x + 1, y - 2], [x, y - 3]], pal[3]); mPts(p, [[x + 2, y - 1], [x + 2, y - 2], [x + 1, y - 3]], pal[4]); p.p(x, y - 1, pal[2]);
  p.grid(x, y, ['..dBBt......', '.dBBBBtt....', 'dbBkkkBBtt..', 'dbBkkkBBBBBt', '.dbBkBBBBkBt', '..ddbbBBBBb.'], pal);
  p.p(x + 4, y + 3, mood === 'stun' ? pal.r : pal.e);
  if (mood === 'hot') { p.p(x + 5, y + 3, pal.e); p.p(x + 4, y + 2, pal.e); p.p(x + 4, y + 3, pal.E); p.p(x + 3, y + 4, pal.R); }
  for (let i = 0; i < 4; i++) p.p(x + 5 + i * 2, y + 6, pal.t);
  p.p(x + 11, y + 7, pal.t);
  if (jaw) {
    p.r(x + 4, y + 6, 7, jaw + 1, pal.k); p.r(x + 3, y + 6, 1, jaw + 1, pal.d);
    for (let i = 0; i < 4; i++) p.p(x + 5 + i * 2, y + 6, pal.t);
    p.p(x + 10, y + 7, pal.t);
    if (jaw > 1) { p.r(x + 5, y + 5 + jaw, 4, 1, pal.R); p.p(x + 5, y + 5 + jaw, pal.r); }
    for (let i = 0; i < 3; i++) p.p(x + 6 + i * 2, y + 6 + jaw, pal.t);
    if (mood === 'stun') { p.p(x + 10, y + 6 + jaw, pal.R); p.p(x + 11, y + 7 + jaw, pal.R); p.p(x + 11, y + 8 + jaw, pal.r); }
  }
  p.grid(x, y + 7 + jaw, ['...dbBBBBBb.', '....ddbbb...'], pal);
}
function hundSide(p, pal, anim, f) {
  const F = MFY, fl = [pal[1], pal[2], pal[3], pal[4]], dk = [pal[1], pal[1], pal[2], pal[3]];
  let hx = 13, hy = F - 11, cx = 25, cy = F - 11, hdx = 0, hdy = 0, jaw = 0, mood = '';
  let nH = [12, F - 1], fH = [17, F - 2], nF = [27, F - 1], fF = [30, F - 2];
  let tail = [[-4, -2], [-5, -1], [-6, 0], [-7, 1], [-7, 2], [-8, 3]];
  if (anim === 'walk') {
    const up = f & 1;
    tail = [[-4, -3], [-5, -3], [-6, -4 + up], [-7, -4 + up], [-8, -3 - up], [-9, -3 - up]];
    if (f === 0) { hy -= 2; cy -= 1; nH = [20, F - 1]; fH = [23, F - 2]; nF = [24, F - 2]; fF = [27, F - 3]; hdy = 1; }
    else if (f === 1) { cy -= 2; hy -= 1; nH = [8, F - 1]; fH = [11, F - 2]; nF = [33, F - 6]; fF = [35, F - 7]; }
    else if (f === 2) { hy -= 3; cy -= 3; nH = [6, F - 5]; fH = [8, F - 7]; nF = [35, F - 4]; fF = [37, F - 6]; hdy = 1; }
    else { hy -= 2; cy += 0; nH = [11, F - 6]; fH = [14, F - 7]; nF = [31, F - 1]; fF = [33, F - 2]; hdy = 1; }
  } else if (anim === 'wind') {
    hy = F - 12; cy = F - 8; hdy = 2; jaw = 1; mood = 'hot';
    nF = [31, F - 1]; fF = [34, F - 2]; nH = [11, F - 1]; fH = [16, F - 2];
    tail = [[-4, -3], [-5, -4], [-5, -5], [-6, -6], [-6, -7], [-7, -8]];
    if (f & 1) hdx = -1;
  } else if (anim === 'strike') {
    hx = 13; hy = F - 14; cx = 25; cy = F - 18; hdy = 2; jaw = 3; mood = 'hot';
    nF = [36, F - 9]; fF = [38, F - 12]; nH = [5, F - 6]; fH = [7, F - 9];
    tail = [[-4, -2], [-5, -2], [-6, -1], [-7, -1], [-8, 0], [-9, 0]];
  } else if (anim === 'stun') { hdy = 5; jaw = 2; mood = 'stun'; nF = [29, F - 1]; fF = [32, F - 2]; nH = [10, F - 1]; tail = [[-4, -1], [-4, 0], [-5, 1], [-5, 2], [-5, 3], [-6, 4]]; }
  const head = [cx + 5 + hdx, cy - 8 + hdy];
  const paw = (q, far) => { const air = q[1] < F - 2; p.r(q[0] - 1, q[1], air ? 2 : 3, 1, far ? pal.d : pal.b); p.p(q[0] + (air ? 1 : 2), q[1] + (air ? 1 : 0), far ? pal.b : pal.t); };
  // bortre ben
  const A = mLayer();
  hundLeg(A, hx + 3, hy + 1, fH[0], fH[1] - 1, true); hundLeg(A, cx + 3, cy + 1, fF[0], fF[1] - 1, false);
  A.paint(p, dk); paw(fH, true); paw(fF, true);
  // svans
  mChain(p, hx, hy, tail, pal.b, pal.B, pal.t);
  // kropp: bakdel, djup bröstkorg, indragen buk, nacke
  const B = mLayer();
  B.ell(hx, hy, 4, 4); B.ell(cx, cy, 5, 5); B.ln(hx, hy - 1, cx, cy - 2, 5);
  B.ln(cx + 2, cy - 3, head[0] + 2, head[1] + 4, 5);
  B.paint(p, fl);
  // ryggrad med taggar
  for (let x = hx - 2, n = 0; x <= cx + 4; x++, n++) {
    const y = B.top(x); if (y < 0) continue;
    p.p(x, y, n % 3 === 1 ? pal.t : pal.b);
    if (n % 3 === 1) p.p(x, y - 1, pal.B);
  }
  // revben över bröstkorgen, mörka hål emellan
  for (let i = 0; i < 4; i++) {
    const rx = cx - 4 + i * 2;
    p.p(rx, cy - 2, pal.t); p.p(rx, cy - 1, pal.B); p.p(rx, cy, pal.B); p.p(rx - 1, cy + 1, pal.B); p.p(rx - 1, cy + 2, pal.b); p.p(rx - 1, cy + 3, pal.b);
    p.p(rx + 1, cy - 1, pal[1]); p.p(rx + 1, cy, pal[1]); p.p(rx, cy + 1, pal[1]); p.p(rx, cy + 2, pal[1]);
  }
  // köttsår på länden
  p.p(hx + 4, hy, pal.R); p.p(hx + 5, hy, pal.R); p.p(hx + 5, hy + 1, pal.r); p.p(hx + 6, hy - 1, pal.R); p.p(hx - 1, hy - 1, pal[4]);
  // hitre ben
  const N = mLayer();
  hundLeg(N, hx, hy + 2, nH[0], nH[1] - 1, true); hundLeg(N, cx + 1, cy + 2, nF[0], nF[1] - 1, false);
  N.paint(p, fl); paw(nH, false); paw(nF, false);
  p.p(hx, hy + 2, pal[4]); p.p(cx + 1, cy + 2, pal[4]);
  // järnkrage och avsliten kedja
  const kx = head[0] - 2, ky = head[1] + 2;
  p.r(kx, ky, 2, 6, pal.I); p.r(kx, ky + 4, 2, 2, pal.i); p.p(kx + 1, ky, pal.j); p.p(kx + 1, ky + 1, pal.j);
  const sw = anim === 'walk' ? (f & 1 ? -1 : -2) : anim === 'strike' ? -2 : 0;
  mChain(p, kx, ky + 6, [[0, 0], [sw < 0 ? -1 : 0, 1], [sw < -1 ? -2 : 0, 2], [sw, 3]], pal.I, pal.i, pal.j);
  hundSkullSide(p, pal, head[0], head[1], jaw, mood);
}
function hundSkullFront(p, pal, x, y, jaw, mood) {
  // spetsiga, trasiga öron
  mPts(p, [[x, y + 1], [x, y], [x - 1, y - 1], [x - 1, y]], pal[4]); p.p(x + 1, y + 1, pal[1]); p.p(x + 1, y, pal[1]); p.p(x - 1, y - 2, pal[3]); p.p(x, y + 2, pal[1]);
  mPts(p, [[x + 10, y + 1], [x + 10, y], [x + 11, y - 1], [x + 11, y]], pal[5]); p.p(x + 9, y + 1, pal[1]); p.p(x + 9, y, pal[1]); p.p(x + 11, y - 2, pal[4]); p.p(x + 10, y + 2, pal[1]);
  p.grid(x, y, ['...dBBBt...', '..dBBBBBt..', '.dBBBBBBBt.', '.dkkBBBkkt.', '.dkkbBBkkt.', '..dbBBBBt..', '...dBBBt...', '...dBBBt...', '...dBkBt...', '...dbkBt...'], pal);
  const ec = mood === 'stun' ? pal.r : pal.e;
  p.p(x + 3, y + 4, ec); p.p(x + 7, y + 4, ec);
  if (mood === 'hot') { p.p(x + 3, y + 3, pal.e); p.p(x + 7, y + 3, pal.e); p.p(x + 2, y + 4, pal.e); p.p(x + 8, y + 4, pal.e); p.p(x + 3, y + 4, pal.E); p.p(x + 7, y + 4, pal.E); p.p(x + 2, y + 5, pal.R); p.p(x + 8, y + 5, pal.R); }
  // huggtänder vid nosens sidor
  p.r(x + 2, y + 8, 1, 3, pal.t); p.r(x + 8, y + 8, 1, 3, pal.t); p.p(x + 2, y + 8, pal.B); p.p(x + 8, y + 8, pal.B);
  if (jaw) {
    p.r(x + 3, y + 10, 5, jaw, pal.k);
    if (jaw > 1) { p.r(x + 4, y + 8 + jaw, 3, 2, pal.R); p.p(x + 4, y + 9 + jaw, pal.r); }
    p.p(x + 4, y + 10, pal.t); p.p(x + 6, y + 10, pal.t);
    p.p(x + 3, y + 9 + jaw, pal.t); p.p(x + 7, y + 9 + jaw, pal.t);
    if (mood === 'stun') p.r(x + 5, y + 10 + jaw, 1, 2, pal.R);
  }
  p.grid(x, y + 10 + jaw, ['...dbBBB...', '....dbb....'], pal);
}
function hundFront(p, pal, anim, f) {
  const F = MFY, X = 22, fl = [pal[1], pal[2], pal[3], pal[4]], dk = [pal[1], pal[1], pal[2], pal[3]];
  let by = 0, hd = 0, jaw = 0, mood = '', lift = [0, 0, 0, 0], spread = 0, sway = 0, air = 0;
  if (anim === 'walk') { lift = [[3, 0, 0, 2], [0, 0, 0, 0], [0, 3, 2, 0], [0, 0, 0, 0]][f]; by = f & 1 ? 0 : -1; hd = f & 1; sway = f === 0 ? -1 : f === 2 ? 1 : 0; }
  else if (anim === 'wind') { by = 1; hd = 2; jaw = 1; mood = 'hot'; spread = 2; sway = f & 1 ? 1 : 0; }
  else if (anim === 'strike') { air = 5; hd = 1; jaw = 3; mood = 'hot'; }
  else if (anim === 'stun') { hd = 2; jaw = 2; mood = 'stun'; spread = 1; }
  const top = F - air, hs = anim === 'wind' ? -2 : 0;   // i ansatsen skjuter länden upp
  // svans bakom, uppåt
  const tsw = anim === 'walk' ? (f < 2 ? -1 : 1) : anim === 'wind' ? 0 : 1;
  mChain(p, X, top - 23 + by + hs, [[0, 1], [0, 0], [tsw, -1], [tsw, -2], [tsw * 2, -3], [tsw * 2, -4]], pal.b, pal.B, pal.t);
  // bakben, längre bort
  const A = mLayer(), hp = [];
  for (const s of [-1, 1]) {
    const li = s < 0 ? 2 : 3, x = X + s * (9 + (air ? 1 : 0)), fy = top - 5 - lift[li] - (air ? 9 : 0);
    A.ell(X + s * 5, top - 18 + by + hs, 2, 3); A.ln(X + s * 7, top - 14 + by + hs, x, fy - 1, 2); hp.push([x, fy, s]);
  }
  A.paint(p, dk);
  for (const q of hp) { const x0 = q[0] - 1 + (q[2] > 0 ? 0 : -1); p.r(x0, q[1], 3, 1, pal.d); p.p(q[2] > 0 ? x0 + 2 : x0, q[1], pal.b); }
  // kropp uppifrån: länd, smal midja, breda bogar
  const B = mLayer();
  B.ell(X, top - 19 + by + hs, 5, 3); B.r(X - 4, top - 18 + by + hs, 9, 7 - hs); B.ell(X + sway, top - 9 + by, 6, 4);
  B.paint(p, fl);
  // ryggrad och revben
  for (let i = 0; i < 9 - hs; i++) { const y = top - 21 + by + hs + i; p.p(X, y, i & 1 ? pal.b : pal.t); if (i % 3 === 0) p.p(X + 1, y, pal.B); }
  for (let i = 0; i < 3; i++) {
    const y = top - 17 + by + i * 2, w = 2 + (i > 0 ? 1 : 0);
    for (const s of [-1, 1]) { p.r(s < 0 ? X - 1 - w : X + 2, y, w, 1, s < 0 ? pal.b : pal.B); p.r(s < 0 ? X - 1 - w : X + 2, y + 1, w, 1, pal[1]); }
  }
  p.p(X + 3, top - 20 + by + hs, pal.R); p.p(X + 4, top - 19 + by + hs, pal.R); p.p(X + 4, top - 18 + by + hs, pal.r);
  // bringan i skugga under huvudet
  p.r(X - 4, top - 6 + by, 9, 2, pal[1]); p.r(X - 3, top - 4 + by, 7, 1, pal[1]);
  // framben
  const N = mLayer(), fp = [];
  for (const s of [-1, 1]) {
    const li = s < 0 ? 0 : 1;
    let x = X + s * (6 + spread), fy = top - 1 - lift[li];
    if (air) { x = X + s * 8; fy = top - 2; }
    N.ell(X + s * 6 + sway, top - 9 + by, 1, 2); N.ln(X + s * 6 + sway, top - 8 + by, x, fy - 1, 2);
    fp.push([x, fy, s]);
  }
  N.paint(p, fl);
  for (const q of fp) { const x0 = q[0] - 2 + (q[2] > 0 ? 1 : 0); p.r(x0, q[1], 3, 1, pal.b); p.p(x0, q[1], pal.t); p.p(x0 + 2, q[1], pal.t); if (air) { p.p(x0, q[1] + 1, pal.t); p.p(x0 + 2, q[1] + 1, pal.t); p.p(x0 + 1, q[1] + 1, pal.B); } }
  // krage och kedja
  const hy = top - 15 + by + hd;
  p.r(X - 5 + sway, hy + 2, 2, 2, pal.I); p.r(X + 4 + sway, hy + 2, 2, 2, pal.I); p.p(X + 5 + sway, hy + 2, pal.j); p.p(X - 5 + sway, hy + 3, pal.i);
  const cs = anim === 'walk' ? (f & 1 ? 0 : -1) : 0;
  mChain(p, X - 5 + sway, hy + 4, [[0, 0], [0, 1], [cs, 2], [cs, 3]], pal.I, pal.i, pal.j);
  hundSkullFront(p, pal, X - 5 + sway, hy, jaw, mood);
}
function hundBack(p, pal, anim, f) {
  const F = MFY, X = 22, fl = [pal[1], pal[2], pal[3], pal[4]], dk = [pal[1], pal[1], pal[2], pal[3]];
  let by = 0, hd = 0, lift = [0, 0, 0, 0], spread = 0, sway = 0, air = 0;
  if (anim === 'walk') { lift = [[2, 0, 0, 3], [0, 0, 0, 0], [0, 2, 3, 0], [0, 0, 0, 0]][f]; by = f & 1 ? 0 : -1; sway = f === 0 ? -1 : f === 2 ? 1 : 0; }
  else if (anim === 'wind') { hd = 3; spread = 1; }
  else if (anim === 'strike') { air = 5; hd = -1; }
  else if (anim === 'stun') { hd = 3; spread = 1; }
  const top = F - air, hx = X + sway, hy = top - 25 + by + hd;
  // framben, längst bort
  const A = mLayer(), ap = [];
  for (const s of [-1, 1]) {
    const li = s < 0 ? 0 : 1; let x = X + s * 8, fy = top - 13 - lift[li];
    if (air) { x = X + s * 6; fy = top - 26; }
    if (!air) continue;
    A.ln(X + s * 6 + sway, top - 17 + by, x, fy + 1, 2); ap.push([x, fy, s]);
  }
  A.paint(p, dk);
  for (const q of ap) { p.r(q[0] - 1, q[1], 2, 1, pal.d); p.p(q[0] + (q[2] > 0 ? 0 : -1), q[1] - (air ? 1 : 0), pal.b); }
  // huvudet sett bakifrån: nos, hjässa, öron
  p.r(hx - 1, hy - 3, 3, 3, pal.b); p.r(hx + 1, hy - 3, 1, 3, pal.B); p.p(hx, hy - 4, pal.k);
  const S = mLayer(); S.ell(hx, hy + 1, 3, 2); S.paint(p, [pal.d, pal.b, pal.B, pal.t]);
  p.p(hx, hy, pal.b); p.p(hx, hy + 2, pal.b);
  mPts(p, [[hx - 4, hy], [hx - 4, hy + 1], [hx - 5, hy], [hx - 5, hy - 1]], pal[3]); mPts(p, [[hx + 4, hy], [hx + 4, hy + 1], [hx + 5, hy], [hx + 5, hy - 1]], pal[4]);
  // kropp: bogar längst bort, smal midja, länd närmast
  const B = mLayer();
  B.r(hx - 2, hy + 3, 5, 3); B.ell(X + sway, top - 17 + by, 6, 3); B.r(X - 4, top - 16 + by, 9, 8); B.ell(X, top - 8 + by, 6, 4);
  B.paint(p, fl);
  // järnkrage
  const cy = Math.max(hy + 4, top - 21 + by);
  p.r(hx - 3, cy, 7, 1, pal.I); p.r(hx + 2, cy, 2, 1, pal.j); p.p(hx - 3, cy, pal.i);
  // ryggrad och revben
  for (let i = 0; i < 14; i++) { const y = top - 19 + by + i; p.p(X, y, i & 1 ? pal.t : pal.b); if (i % 3 === 1) p.p(X + 1, y, pal.B); }
  for (let i = 0; i < 3; i++) {
    const y = top - 17 + by + i * 2, w = i === 0 ? 3 : 2;
    for (const s of [-1, 1]) { p.r(s < 0 ? X - 1 - w : X + 2, y, w, 1, s < 0 ? pal.b : pal.B); p.r(s < 0 ? X - 1 - w : X + 2, y + 1, w, 1, pal[1]); }
  }
  p.p(X - 4, top - 7 + by, pal.R); p.p(X - 3, top - 7 + by, pal.R); p.p(X - 3, top - 6 + by, pal.r); p.p(X - 5, top - 8 + by, pal.R);
  // bakben närmast
  const N = mLayer(), np = [];
  for (const s of [-1, 1]) {
    const li = s < 0 ? 2 : 3; let x = X + s * (6 + spread), fy = top - 1 - lift[li];
    if (air) { x = X + s * 5; fy = top + 3; }
    N.ell(X + s * 5, top - 7 + by, 2, 3); N.ln(X + s * 6, top - 5 + by, x, fy - 1, 2); np.push([x, fy, s]);
  }
  N.paint(p, fl);
  for (const q of np) { const x0 = q[0] - 2 + (q[2] > 0 ? 1 : 0); p.r(x0, q[1], 3, 1, pal.b); p.p(x0 + 1 + q[2], q[1], pal.t); }
  // svans över länden
  const tsw = anim === 'walk' ? (f < 2 ? -1 : 1) : 1;
  if (anim === 'wind') mChain(p, X, top - 6 + by, [[0, 0], [1, -1], [2, -1], [3, -2], [4, -3], [5, -3]], pal.b, pal.B, pal.t);
  else mChain(p, X, top - 5 + by, [[0, 0], [0, 1], [tsw, 2], [tsw, 3], [tsw * 2, 4], [tsw * 2, 5]].slice(0, air ? 6 : 5), pal.b, pal.B, pal.t);
}

// ================= GRAVRIDDARE =================
// Gravljusens lågor ritas av spelet vid fötter-23: ljustopparna ligger på fötter-22,
// x = mitten-4 och mitten+1 (fram/bak), mitten+5 och mitten+8 (sida).
const KN = {
  headD: ['..x....x..', '..x....x..', '..x4455X..', '.3x444x55.', '2344444553', '2ksS45Ssk3', '2344445553', '234k45k453', '.23k4k4k3.', '..233442..'],
  headU: ['..x....x..', '..x....x..', '..x4455x..', '.3x44445X.', '2334444553', '2334444553', '2232323253', '2233444453', '.22334443.', '..223332..'],
  headS: ['...x..x.', '...x..x.', '..3x45x.', '.34x4455', '23444455', '2344ksSk', '23444555', '2344k4k5', '.2334445', '..22334.'],
  shD: ['...wWD...', '..wWWWD..', '.wWWoWWD.', 'wWWWoWWDY', 'iIIIIIjIi', 'wWoooooDY', 'wWWWoWWDY', '.wWWoWWD.', '.wWWoWWD.', '.iIIIjIi.', '.wWWoWWD.', '..wWWDY..', '..wWWD...', '...wW....'],
  shS: ['..WD.', '.wWDY', 'wWWoY', 'wWWoD', 'iIIjI', 'wWooD', 'wWWoD', 'wWWoD', 'iIIjI', 'wWWoD', '.wWDY', '.wWD.', '..wD.'],
  shU: ['..wW', '.wWD', 'wWWD', 'iIIj', 'wWWD', 'wWWD', 'wWWD', 'iIIj', 'wWWD', '.wWD', '..wW']
};
function knHelm(pal, anim) {
  return anim === 'stun' ? Object.assign({}, pal, { s: '#3a4a5c', S: '#5a7088' }) : anim === 'wind' ? Object.assign({}, pal, { s: '#f2fbff', k: '#9fd4ff' }) : pal;
}
function riddareFront(p, pal, anim, f) {
  const F = MFY, st = anim === 'stun', wd = anim === 'wind', sk = anim === 'strike', wk = anim === 'walk';
  const s = wk ? [1, 0, -1, 0][f] : sk ? 1 : 0, bob = wk ? f & 1 : 0, sl = st ? 1 : 0;
  const arm = [pal[1], pal[2], pal[3], pal[4]], dk = [pal[1], pal[1], pal[2], pal[3]], hi = [pal[2], pal[3], pal[4], pal[5]], clk = [pal.n, pal.m, pal.M, pal.c];
  // mantel bakom
  const C = mLayer(), fw = wd ? 1 : 0;
  C.r(14 - fw, F - 13, 14 + fw * 2, 5);
  for (let x = 13 - fw; x <= 28 + fw; x++) { const k = (x * 7 + (wk ? f : 0) * 3) % 5; C.r(x, F - 9, 1, k < 2 ? 8 : k < 4 ? 7 : 6); }
  if (sk) { C.r(10, F - 11, 4, 6); C.r(11, F - 5, 2, 2); C.set(10, F - 4); }
  C.paint(p, clk);
  p.r(20, F - 6, 2, 4, pal.q); p.p(21, F - 6, pal.Q); p.p(21, F - 5, pal.Q);
  // ben
  const A = mLayer(), ly = F - 1 - (s < 0 ? 2 : 0), ry = F - 1 - (s > 0 ? 2 : 0);
  A.r(17, F - 6, 3, ly - (F - 6)); A.r(22, F - 6, 3, ry - (F - 6));
  A.paint(p, dk);
  p.r(16, ly, 4, 1, pal[2]); p.p(16, ly, pal[1]); p.p(19, ly, pal[3]); p.r(22, ry, 4, 1, pal[2]); p.p(22, ry, pal[1]); p.p(25, ry, pal[3]);
  p.r(17, F - 6, 3, 1, pal[4]); p.p(19, F - 6, pal[5]); p.r(22, F - 6, 3, 1, pal[4]); p.p(24, F - 6, pal[5]);
  // harnesk
  const T = mLayer(); T.r(16, F - 13 + sl, 10, 6); T.r(15, F - 7 + sl, 12, 2); T.paint(p, dk);
  p.r(16, F - 8 + sl, 10, 1, pal[1]); p.p(20, F - 8 + sl, pal.o); p.p(21, F - 8 + sl, pal.a);
  p.r(20, F - 12 + sl, 1, 4, pal[1]); p.r(21, F - 12 + sl, 1, 4, pal[3]);   // bröstplåtens kam
  p.p(18, F - 10 + sl, pal.u); p.p(23, F - 11 + sl, pal.u); p.p(24, F - 10 + sl, pal.u);
  mPts(p, [[18, F - 6 + sl], [21, F - 6 + sl], [24, F - 6 + sl]], pal[1]);
  // blodrött vapenskynke
  p.r(19, F - 6 + sl, 4, 3, pal.q); p.r(21, F - 6 + sl, 2, 2, pal.Q); p.p(19, F - 3 + sl, pal.q); p.p(21, F - 3 + sl, pal.q); p.p(22, F - 3 + sl, pal.Q);
  // axelplåtar
  const Pd = mLayer(); Pd.ell(15, F - 12 + sl - (wd ? 1 : 0) - (wk && f === 0 ? 1 : 0), 3, 2); Pd.ell(26, F - 12 + sl - (wk && f === 2 ? 1 : 0), 3, 2); Pd.paint(p, hi);
  p.r(13, F - 10 + sl - (wd ? 1 : 0), 5, 1, pal[1]); p.r(24, F - 10 + sl, 5, 1, pal[1]);
  // svärdsarm och handske
  const G0 = mLayer(); G0.r(13, F - 9 + sl - (wd ? 1 : 0), 3, 3 + (st ? 2 : 0)); G0.paint(p, dk);
  const G = mLayer(); G.r(15 - (st ? 2 : 0), F - 11 + sl + (st ? 5 : 0) - (wd ? 1 : 0), 3, 3); G.paint(p, hi);
  p.r(15 - (st ? 2 : 0), F - 8 + sl + (st ? 5 : 0) - (wd ? 1 : 0), 3, 1, pal[1]);
  // hjälm med gravljus
  p.grid(16, F - 22 + (st ? 2 : 0), KN.headD, knHelm(pal, anim));
  // kistlocket
  let sx = 21, sy = F - 15 + bob, rows = KN.shD;
  if (wd) { sx = 19; sy = F - 16; } else if (sk) { sx = 27; sy = F - 13; rows = rows.slice(0, 13); } else if (st) { sx = 25; sy = F - 11; rows = rows.slice(0, 11); }
  p.grid(sx, sy, rows, pal);
  if (!st) { p.r(sx + 1, sy + 6, 2, 2, pal[3]); p.p(sx + 2, sy + 6, pal[4]); }   // handskens fingrar om kanten
}
function riddareBack(p, pal, anim, f) {
  const F = MFY, st = anim === 'stun', wd = anim === 'wind', sk = anim === 'strike', wk = anim === 'walk';
  const s = wk ? [1, 0, -1, 0][f] : sk ? -1 : 0, bob = wk ? f & 1 : 0, sl = st ? 1 : 0;
  const arm = [pal[1], pal[2], pal[3], pal[4]], hi = [pal[2], pal[3], pal[4], pal[5]], clk = [pal.n, pal.m, pal.M, pal.c];
  // ben under mantelfållen
  const A = mLayer(), ly = F - 1 - (s < 0 ? 2 : 0), ry = F - 1 - (s > 0 ? 2 : 0);
  A.r(17, F - 6, 3, ly - (F - 6)); A.r(22, F - 6, 3, ry - (F - 6)); A.paint(p, arm);
  p.r(17, ly, 3, 1, pal[1]); p.r(22, ry, 3, 1, pal[1]); p.p(19, ly, pal[2]); p.p(24, ry, pal[2]);
  // kistlocket på vänsterarmen, sett från insidan
  let sx = 11, sy = F - 14 + bob;
  if (wd) sy = F - 16; else if (sk) { sx = 8; sy = F - 12; } else if (st) { sx = 10; sy = F - 11; }
  p.grid(sx, sy, st ? KN.shU.slice(0, 11) : KN.shU, pal);
  // svärdsarm
  const G = mLayer(); G.r(26, F - 10 + sl - (wd ? 1 : 0), 3, 3); G.r(26, F - 8 + sl - (wd ? 2 : 0) + (st ? 2 : 0), 3, 3); G.paint(p, arm); p.r(26, F - 7 + sl - (wd ? 2 : 0) + (st ? 2 : 0), 3, 2, pal[4]); p.p(28, F - 7 + sl - (wd ? 2 : 0) + (st ? 2 : 0), pal[5]); p.p(26, F - 6 + sl - (wd ? 2 : 0) + (st ? 2 : 0), pal[3]);
  // axelplåtar
  const Pd = mLayer(); Pd.ell(15, F - 12 + sl - (wk && f === 0 ? 1 : 0), 3, 2); Pd.ell(26, F - 12 + sl - (wd ? 1 : 0) - (wk && f === 2 ? 1 : 0), 3, 2); Pd.paint(p, hi);
  p.r(13, F - 10 + sl, 3, 1, pal[1]); p.r(26, F - 10 + sl - (wd ? 1 : 0), 3, 1, pal[1]);
  // manteln över ryggen, trasig fåll
  const C = mLayer(), fw = wd || sk ? 1 : 0, sw = wk ? (f === 0 ? -1 : f === 2 ? 1 : 0) : 0;
  for (let i = 0; i < 11; i++) { const half = 5 + Math.min(2, i >> 1) + (i > 4 ? fw : 0), sh = i > 6 ? sw : 0; C.r(21 - half + sh, F - 13 + i + sl, half * 2, 1); }
  for (let x = 13 - fw; x <= 28 + fw; x++) { const k = (x * 7 + (wk ? f : 0) * 3) % 5; if (k < 3) C.set(x + sw, F - 2); if (k === 0) C.set(x + sw, F - 1); }
  C.paint(p, clk);
  for (const x of [17, 21, 25]) p.r(x + (wk && bob ? 0 : 0), F - 9, 1, 7, pal.n);
  for (const x of [19, 23]) { p.r(x, F - 10, 1, 5, pal.c); p.r(x, F - 5, 1, 2, pal.M); }
  p.r(18, F - 3, 1, 1, pal.q); p.r(22, F - 3, 2, 1, pal.q); p.p(23, F - 3, pal.Q); p.p(26, F - 4, pal.q);
  // pälskrage
  p.grid(15, F - 13 + sl, ['.aoaaoaoaoo.', 'a.aa.a.aa.ao', '..a..a..a...'], pal);
  // hjälm bakifrån
  p.grid(16, F - 22 + (st ? 2 : 0), KN.headU, pal);
}
function riddareSide(p, pal, anim, f) {
  const F = MFY, st = anim === 'stun', wd = anim === 'wind', sk = anim === 'strike', wk = anim === 'walk';
  const s = wk ? [3, 0, -3, 0][f] : sk ? 3 : wd ? -2 : 0, bob = wk ? f & 1 : 0, sl = st ? 1 : 0;
  const arm = [pal[1], pal[2], pal[3], pal[4]], dk = [pal[1], pal[1], pal[2], pal[3]], hi = [pal[2], pal[3], pal[4], pal[5]], clk = [pal.n, pal.m, pal.M, pal.c];
  // mantel bakåt
  const C = mLayer(), bil = wk ? (f & 1 ? 1 : 0) + (f === 2 ? 2 : 0) : sk ? 3 : wd ? -1 : 0;
  const cx0 = i => Math.round(18 - Math.min(i, 5) * 0.4 - bil * i / 8);
  for (let i = 0; i < 12; i++) { const x0 = cx0(i); C.r(x0, F - 13 + i, 23 - x0, 1); if (i === 11) for (let x = x0 - 1; x < 21; x++) if ((x * 5 + (wk ? f : 0)) % 3 === 0) C.set(x, F - 1); }
  C.paint(p, clk);
  for (let i = 4; i < 12; i++) { const x0 = cx0(i); p.p(x0 + 2, F - 13 + i, pal.n); if (i > 6) p.p(x0 + 4, F - 13 + i, pal.c); }
  p.p(19, F - 3, pal.q); p.p(20, F - 3, pal.Q); p.p(20, F - 2, pal.q);
  // ben: bortre först
  const leg = (x, lift, tones, far) => {
    const L = mLayer(), fy = F - 1 - lift - (far ? 1 : 0); L.r(x, F - 6, 3, fy - (F - 6)); L.paint(p, tones);
    p.r(x, fy, 4, 1, far ? pal[1] : pal[2]); p.p(x + 3, fy, far ? pal[2] : pal[4]); p.r(x, F - 6, 3, 1, far ? pal[2] : pal[4]);
  };
  leg(23 - s, wk && f === 3 ? 1 : 0, dk, true);
  leg(22 + s, wk && f === 1 ? 1 : 0, arm, false);
  // harnesk, framåtlutat
  const T = mLayer(); T.r(20, F - 13 + sl, 8, 6); T.r(21, F - 14 + sl, 7, 1); T.r(20, F - 7 + sl, 8, 2); T.paint(p, dk);
  p.r(20, F - 8 + sl, 8, 1, pal[1]); p.p(26, F - 8 + sl, pal.o); p.p(25, F - 11 + sl, pal.u); p.p(26, F - 10 + sl, pal.u); mPts(p, [[22, F - 6 + sl], [25, F - 6 + sl]], pal[1]);
  p.r(25, F - 6 + sl, 2, 3, pal.q); p.p(26, F - 6 + sl, pal.Q); p.p(26, F - 5 + sl, pal.Q);
  // kistlocket framför kroppen
  let sx = 29, sy = F - 15 + bob, rows = KN.shS;
  if (wd) { sx = 28; sy = F - 17; } else if (sk) { sx = 24; sy = F - 11; rows = rows.slice(0, 11); } else if (st) { sx = 30; sy = F - 10; rows = rows.slice(0, 10); }
  p.grid(sx, sy, rows, pal);
  // hjälm, framskjuten över sköldkanten
  p.grid(24, F - 22 + (st ? 2 : 0), KN.headS, knHelm(pal, anim));
  // axelplåt och svärdsarm närmast
  const Pd = mLayer(); Pd.ell(22, F - 12 + sl - (wd ? 1 : 0), 3, 2); Pd.paint(p, hi);
  p.r(20, F - 10 + sl - (wd ? 1 : 0), 5, 1, pal[1]);
  const G0 = mLayer(); G0.r(21, F - 9 + sl - (wd ? 1 : 0), 3, 2); G0.paint(p, arm);
  const gx = 21 + (sk ? 2 : 0), gy = F - 7 + sl - (wd ? 2 : 0) + (st ? 1 : 0);
  const G = mLayer(); G.r(gx, gy, 3, 3); G.paint(p, hi); p.r(gx, gy + 3, 3, 1, pal[1]); p.r(gx - 1, gy, 1, 3, pal[1]);
}

// ================= HÄNGLING =================
function hangdDraw(p, pal, anim, f) {
  const F = MFY, T = F - 34, sw = f ? 1 : -1;
  const fl = [pal[1], pal[2], pal[3], pal[4]], dk = [pal[1], pal[1], pal[2], pal[3]], sack = [pal.g, pal.h, pal.H, pal.G], rag = [pal.C, pal.D, pal.F, pal.J];
  let lean = sw * 2, lag = -sw, hdx = 1, hdy = 0, knee = 0, arms = 'hang', eye = 'on', mouth = 0;
  if (anim === 'wind') { lean = -3 - f; lag = 2; arms = 'up'; knee = 3; eye = 'hot'; hdy = -1; }
  else if (anim === 'strike') { lean = 9; lag = -5; arms = 'reach'; eye = 'hot'; hdx = 2; mouth = 1; }
  else if (anim === 'spit') { lean = 3 - f; lag = -1; arms = 'back'; hdx = 3; hdy = 1; mouth = 2; eye = 'hot'; }
  else if (anim === 'stun') { lean = sw; lag = sw; hdx = -1; hdy = 2; eye = 'off'; arms = 'limp'; }
  const cxAt = y => 22 + Math.round(lean * (y / 40));
  const hx = cxAt(T + 4) + hdx, tx = cxAt(T + 14), px = cxAt(T + 20), fx = cxAt(T + 27) + lag;
  // repet upp ur bild, snaran och knuten
  for (let y = 0; y < T + 8 + hdy; y++) { const x = Math.round(22 + (hx - 2 - 22) * (y / (T + 8 + hdy))); p.p(x, y, y % 3 === 0 ? pal.P : pal.p); }
  // bortre arm
  const sh = [tx - 5, T + 12], sh2 = [tx + 4, T + 12];
  const armTo = (L, a, e, h) => { L.ln(a[0], a[1], e[0], e[1], 2); L.ln(e[0], e[1], h[0], h[1], 1); };
  let e1, h1, e2, h2;
  if (arms === 'up') { e1 = [tx - 8, T + 11]; h1 = [tx - 9, T + 6]; e2 = [tx + 7, T + 12]; h2 = [tx + 9, T + 7]; }
  else if (arms === 'reach') { e1 = [tx - 1, T + 16]; h1 = [tx + 6, T + 18]; e2 = [tx + 7, T + 11]; h2 = [tx + 11, T + 14]; }
  else if (arms === 'back') { e1 = [tx - 8, T + 14]; h1 = [tx - 10, T + 18]; e2 = [tx + 3, T + 16]; h2 = [tx - 1, T + 20]; }
  else if (arms === 'limp') { e1 = [tx - 5, T + 17]; h1 = [tx - 5, T + 22]; e2 = [tx + 5, T + 17]; h2 = [tx + 5, T + 22]; }
  else { e1 = [tx - 6, T + 16]; h1 = [tx - 6 + lag, T + 21]; e2 = [tx + 6, T + 16]; h2 = [tx + 6 + lag, T + 21]; }
  const hand = (h, up) => { const d = up ? -1 : 1; p.r(h[0] - 1, h[1] + (up ? -1 : 0), 2, 2, pal[4]); p.p(h[0] - 1, h[1] + d * 2 - (up ? 1 : 0), pal.a); p.p(h[0] + 1, h[1] + d * 2 - (up ? 1 : 0), pal.a); p.p(h[0], h[1] + d * 3 - (up ? 1 : 0), pal.a); };
  const A1 = mLayer(); armTo(A1, sh, e1, h1); A1.paint(p, dk); hand(h1, arms === 'up');
  // ben: slappa, tårna nedåt, en fotboja med kedjestump
  const Lg = mLayer(), ft = [];
  for (const s of [-1, 1]) {
    const hip = [px + s * 2, T + 21], foot = [fx + s * 2 + (s > 0 ? lag : 0), T + 28 - knee - (s > 0 && anim === 'idle' ? 1 : 0)], kn = [Math.round((hip[0] + foot[0]) / 2) + (knee ? s * 2 + 1 : 0), T + 24 - (knee ? 1 : 0)];
    Lg.ln(hip[0], hip[1], kn[0], kn[1], 2); Lg.ln(kn[0], kn[1], foot[0], foot[1], 2); Lg.r(foot[0] - 1, foot[1], 2, 2); ft.push(foot);
  }
  Lg.paint(p, fl);
  for (const q of ft) { p.p(q[0], q[1] + 2, pal[4]); p.p(q[0] - 1, q[1] + 2, pal[2]); }
  p.r(ft[1][0] - 1, ft[1][1] - 2, 2, 1, pal.I); p.p(ft[1][0], ft[1][1] - 2, pal.j);
  mChain(p, ft[1][0] + 1, ft[1][1] - 1, [[0, 0], [0, 1], [lag < 0 ? -1 : 1, 2]], pal.I, pal.i, pal.j);
  // höftskynke i trasor
  const R = mLayer(); R.r(px - 3, T + 19, 7, 3);
  for (let i = 0; i < 7; i++) { const k = (i * 5 + 2) % 4; if (k) R.r(px - 3 + i, T + 22, 1, k); }
  R.paint(p, rag);
  // bål: utmärglad, revbenen syns
  const B = mLayer(); B.r(tx - 4, T + 11, 9, 2); B.r(tx - 3, T + 13, 7, 4); B.r(tx - 2, T + 17, 5, 2); B.paint(p, fl);
  for (let i = 0; i < 3; i++) { const y = T + 13 + i * 2; p.r(tx - 2, y, 2, 1, pal[4]); p.r(tx + 1, y, 2, 1, pal[5]); p.r(tx - 2, y + 1, 2, 1, pal[1]); p.r(tx + 1, y + 1, 2, 1, pal[1]); p.p(tx, y, pal[2]); }
  // trasig särk över ena axeln
  mPts(p, [[tx - 4, T + 11], [tx - 3, T + 12], [tx - 2, T + 13], [tx - 3, T + 11], [tx - 2, T + 12]], pal.F); mPts(p, [[tx - 1, T + 13], [tx - 4, T + 12], [tx - 3, T + 13], [tx - 3, T + 14]], pal.D);
  // säckhuva med ett glödande öga
  const hy = T + hdy;
  const H = mLayer(); H.ell(hx, hy + 4, 4, 4); H.r(hx - 4, hy + 10, 9, 1); H.r(hx - 3, hy + 8, 7, 2);
  H.set(hx - 4, hy + 11); H.set(hx - 1, hy + 11); H.set(hx + 3, hy + 11);
  H.paint(p, sack);
  mPts(p, [[hx - 1, hy + 1], [hx - 1, hy + 3], [hx - 2, hy + 5], [hx - 3, hy + 4], [hx - 2, hy + 4]], pal.g);   // söm och igensytt öga
  p.r(hx - 3, hy + 9, 7, 1, pal.p); p.p(hx + 1, hy + 9, pal.P); p.p(hx + 3, hy + 9, pal.P); p.p(hx - 2, hy + 9, pal.P);   // snaran
  p.r(hx - 5, hy + 6, 2, 4, pal.p); p.p(hx - 4, hy + 6, pal.P); p.p(hx - 4, hy + 8, pal.P); p.p(hx - 5, hy + 10, pal.p);   // knuten
  p.r(hx + 1, hy + 3, 2, 3, pal.k);
  if (eye !== 'off') { p.p(hx + 1, hy + 4, pal.e); p.p(hx + 2, hy + 4, pal.E); } else p.p(hx + 1, hy + 4, pal.Y);
  if (eye === 'hot') { p.p(hx + 1, hy + 4, pal.E); p.p(hx + 1, hy + 3, pal.e); p.p(hx + 2, hy + 3, pal.e); p.p(hx + 3, hy + 4, pal.e); p.p(hx + 1, hy + 5, pal.y); }
  if (mouth) {
    p.r(hx, hy + 7, 3, mouth, pal.k); p.p(hx + 1, hy + 6 + mouth, pal.y);
    if (mouth === 2) { p.r(hx + 3, hy + 7, 2, 2, pal.e); p.p(hx + 5, hy + 7, pal.E); p.p(hx + 6, hy + 8, pal.y); p.p(hx + 4, hy + 9, pal.y); p.p(hx + 7, hy + 7, pal.e); p.p(hx + 5, hy + 10, pal.Y); }
  } else { p.r(hx, hy + 7, 3, 1, pal.g); p.p(hx + 1, hy + 8, pal.Y); if (f) p.p(hx + 1, hy + 9, pal.y); }
  // hitre arm
  const A2 = mLayer(); armTo(A2, sh2, e2, h2); A2.paint(p, fl); hand(h2, arms === 'up');
}

function monFrame(type, dir, anim, f, variant) {
  const key = 'm' + type + dir + anim + f + (variant || '');
  return sprite(key, MW, MH, p => {
    const pal = MPAL[type], flip = dir === 3, d = dir === 3 ? 2 : dir;
    if (flip) { p.g.save(); p.g.translate(MW, 0); p.g.scale(-1, 1); }
    if (type === 'hund') { if (d === 2) hundSide(p, pal, anim, f); else if (d === 0) hundFront(p, pal, anim, f); else hundBack(p, pal, anim, f); }
    else if (type === 'riddare') { if (d === 2) riddareSide(p, pal, anim, f); else if (d === 0) riddareFront(p, pal, anim, f); else riddareBack(p, pal, anim, f); }
    else if (type === 'hangd') hangdDraw(p, pal, anim, f);
    if (flip) p.g.restore();
  });
}
// Gravriddarens långsvärd (32 vinklar)
function knightSword(ai) {
  return sprite('ks' + ai, 56, 56, (p, g) => {
    const a = ai / WANG * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a), c = 28;
    for (let y = 0; y < 56; y++) for (let x = 0; x < 56; x++) {
      const dx = x + 0.5 - c, dy = y + 0.5 - c, u = dx * ca + dy * sa, v = -dx * sa + dy * ca, av = Math.abs(v); let col = null;
      if (u >= -3 && u < 0.5 && av <= 0.9) col = '#2e2018';
      else if (u >= 0.5 && u < 2 && av <= 3.6) col = av > 2.4 ? '#7d7b94' : '#4d4b60';
      else if (u >= 2 && u <= 22) { const hw = u < 18 ? 1.5 : 1.5 * (22 - u) / 4; if (av <= hw) col = v > 0.3 ? '#a9acc4' : v < -0.5 ? '#454759' : ((u | 0) % 7 === 5 ? '#8a4a2a' : '#6f728a'); }
      if (col) { g.fillStyle = col; g.fillRect(x, y, 1, 1); }
    }
  });
}
const MON_INFO = {
  hund: { name: 'LIKHUND', hp: 40, dmg: 9, spd: 62, xp: 12, r: 5, h: 20, desc: 'FLÅDD GRAVHUND I BRUTEN KEDJA' },
  riddare: { name: 'GRAVRIDDARE', hp: 130, dmg: 18, spd: 24, xp: 30, r: 6, h: 26, desc: 'DÖD RIDDARE BAKOM ETT KISTLOCK' },
  hangd: { name: 'HÄNGLING', hp: 65, dmg: 12, spd: 36, xp: 20, r: 5, h: 34, desc: 'HÄNGD SOM ALDRIG TOGS NER' }
};
const ELITE_NAME = { hund: 'FLOCKLEDAREN', riddare: 'GRAVFÄLTETS VÄKTARE', hangd: 'DEN FÖRSTE HÄNGDE' };
