// Askfall: Öppen värld — statusrad, minikarta, karta, hjälteskärm, rutor och titel
'use strict';
const HUDIC = { atk: [0x01, 0x03, 0x06, 0x4c, 0x38, 0x30, 0x48], heavy: [0x41, 0x63, 0x36, 0x1c, 0x08, 0x00, 0x7f], roll: [0x3c, 0x42, 0x02, 0x0a, 0x1e, 0x08, 0x00], cast: [0x40, 0x24, 0x1c, 0x3e, 0x1c, 0x08, 0x00], virvel: [0x38, 0x45, 0x41, 0x49, 0x41, 0x51, 0x0e], fall: [0x08, 0x08, 0x08, 0x2a, 0x1c, 0x08, 0x7f], kast: [0x30, 0x78, 0x78, 0x38, 0x04, 0x02, 0x01], vigd: [0x08, 0x2a, 0x1c, 0x7f, 0x1c, 0x2a, 0x08] };
const INK = '#050308';
function icon7(g, rows, x, y, col) { g.fillStyle = col; for (let j = 0; j < 7; j++) for (let i = 0; i < 7; i++) if (rows[j] >> (6 - i) & 1) g.fillRect(x + i, y + j, 1, 1); }
function panel(g, x, y, w, h) {
  g.fillStyle = INK; g.fillRect(x - 1, y - 1, w + 2, h + 2); g.fillStyle = '#14121c'; g.fillRect(x, y, w, h);
  g.fillStyle = '#5e5c78'; g.fillRect(x, y, w, 1); g.fillStyle = '#383646'; g.fillRect(x, y + h - 1, w, 1); g.fillRect(x, y, 1, h); g.fillRect(x + w - 1, y, 1, h);
  g.fillStyle = '#c8963c'; g.fillRect(x, y, 2, 2); g.fillRect(x + w - 2, y, 2, 2); g.fillRect(x, y + h - 2, 2, 2); g.fillRect(x + w - 2, y + h - 2, 2, 2);
  g.fillStyle = '#ffe6a0'; g.fillRect(x, y, 1, 1); g.fillRect(x + w - 2, y, 1, 1);
}
function bar(g, x, y, w, h, k, cols, lag) {
  g.fillStyle = INK; g.fillRect(x - 1, y - 1, w + 2, h + 2); g.fillStyle = cols[3]; g.fillRect(x, y, w, h);
  if (lag > k) { g.fillStyle = '#f0e8d0'; g.fillRect(x, y, Math.ceil(w * clamp(lag, 0, 1)), h); }
  const fw = Math.ceil(w * clamp(k, 0, 1)); if (fw <= 0) return;
  g.fillStyle = cols[1]; g.fillRect(x, y, fw, h); g.fillStyle = cols[0]; g.fillRect(x, y, fw, 1); if (h > 2) { g.fillStyle = cols[2]; g.fillRect(x, y + h - (h > 4 ? 2 : 1), fw, h > 4 ? 2 : 1); }
}
const Hud = { hpLag: 1, banners: [], prompt: '', card: null };
function banner(a, b) { Hud.banners.push({ a, b: b || '', t: 0 }); }
function drawHud(g, h, t, dt) {
  FG = g;
  const x0 = 138, y0 = 236, mhp = heroMaxHp(h), mm = heroMaxMana(h);
  Hud.hpLag = Math.max(h.hp / mhp, Hud.hpLag - dt * 0.35);
  panel(g, x0, y0, 204, 32);
  // erfarenhet längs överkanten
  g.fillStyle = '#3a2408'; g.fillRect(x0 + 4, y0 + 2, 196, 2); g.fillStyle = '#c8963c'; g.fillRect(x0 + 4, y0 + 2, Math.round(196 * h.xp / xpNeed(h.lvl)), 2); g.fillStyle = '#ffe08a'; g.fillRect(x0 + 4, y0 + 2, Math.round(196 * h.xp / xpNeed(h.lvl)), 1);
  bar(g, x0 + 8, y0 + 8, 62, 7, h.hp / mhp, ['#ff8a7a', '#e02a2a', '#8a0e16', '#2a060a'], Hud.hpLag);
  hfText(HF3, Math.ceil(h.hp) + '/' + mhp, x0 + 39, y0 + 9, '#fff0e0', 1);
  bar(g, x0 + 8, y0 + 18, 62, 4, h.mana / mm, ['#e8eeff', '#5a72f0', '#2636b0', '#0c1030']);
  bar(g, x0 + 8, y0 + 25, 62, 2, h.st / 100, h.st < 22 && Math.floor(t * 8) % 2 ? ['#8e1420', '#8e1420', '#8e1420', '#1c1a10'] : ['#dce6a0', '#7e9048', '#7e9048', '#1c1a10']);
  // flaska
  const fx = x0 + 75, fy = y0 + 8;
  g.fillStyle = INK; g.fillRect(fx, fy, 11, 14); g.fillStyle = '#26232e'; g.fillRect(fx + 1, fy + 1, 9, 12);
  g.fillStyle = '#8a8474'; g.fillRect(fx + 4, fy + 2, 3, 2); g.fillStyle = h.flasks ? '#e02a2a' : '#3a2a2e'; g.fillRect(fx + 3, fy + 5, 5, 6); g.fillRect(fx + 2, fy + 6, 7, 4); g.fillStyle = h.flasks ? '#ff8a7a' : '#4a3a3e'; g.fillRect(fx + 3, fy + 6, 2, 1); g.fillStyle = '#d8d0b8'; g.fillRect(fx + 4, fy + 4, 3, 1);
  hfText(HF3, String(h.flasks), fx + 9, fy + 8, h.flasks ? '#ffffff' : '#8a8474', 2); hfText(HF3, 'F', fx + 5, fy + 17, '#8a8474', 1);
  // runsten
  const cx = x0 + 102, cy = y0 + 16, R = 10, lv = h.wrath > 0 ? h.wrath / 7 : h.rage / 100, full = h.rage >= 100;
  const GC = h.cls ? ['#fff8dc', '#ffd060', '#c8963c'] : ['#bff8ee', '#3fd0c0', '#1a7a8a'];
  for (let y = -R; y <= R; y++) {
    const w = R - Math.abs(y);
    g.fillStyle = '#c8963c'; g.fillRect(cx - w - 1, cy + y, w * 2 + 3, 1);
    if (w > 0) { g.fillStyle = '#0a0810'; g.fillRect(cx - w + 1, cy + y, w * 2 - 1, 1); if ((R - y) / (2 * R) <= lv && w > 1) { g.fillStyle = h.wrath > 0 ? (h.cls ? '#ffe690' : '#ff7a3a') : full && Math.floor(t * 8) % 2 ? '#ffffff' : (y < 0 && (R - y) / (2 * R) > lv - 0.08 ? GC[0] : y > 4 ? GC[2] : GC[1]); g.fillRect(cx - w + 2, cy + y, w * 2 - 3, 1); } }
  }
  g.fillStyle = '#ffe6a0'; g.fillRect(cx - 1, cy - R - 1, 3, 1); g.fillRect(cx - R - 1, cy, 1, 1);
  if (h.wrath > 0) hfText(HF5, String(Math.ceil(h.wrath)), cx + 1, cy - 3, '#ffffff', 1); else hfText(HF3, 'I', cx + 1, cy - 2, full ? '#050308' : '#6a6880', 1, 3);
  // nivåsköld
  g.fillStyle = INK; g.fillRect(cx - 8, y0 - 8, 17, 9); g.fillStyle = '#7a5a20'; g.fillRect(cx - 7, y0 - 7, 15, 8); g.fillStyle = '#c8963c'; g.fillRect(cx - 7, y0 - 7, 15, 1);
  hfText(HF3, String(h.lvl), cx + 1, y0 - 5, h.lvlT > 0 && Math.floor(t * 10) % 2 ? '#ffffff' : '#ffe6a0', 1);
  // förmågor
  const sk = SKILLS[h.cls], sock = [['atk', 'J', true], ['heavy', 'K', h.st >= 25], ['roll', 'L', h.st >= 22], ['cast', 'U', h.mana >= 34], [sk[0].id, 'O', hasSkill(h, 0) && (h.cls ? h.mana >= 25 : h.st >= 30)], [sk[1].id, 'P', hasSkill(h, 1) && h.mana >= (h.cls ? 40 : 25)]];
  sock.forEach((s, i) => {
    const sx = x0 + 120 + i * 13, sy = y0 + 8, locked = i >= 4 && !hasSkill(h, i - 4);
    g.fillStyle = INK; g.fillRect(sx, sy, 11, 11); g.fillStyle = s[2] ? '#2e2c3c' : '#1c1a24'; g.fillRect(sx + 1, sy + 1, 9, 9); g.fillStyle = '#5e5c78'; g.fillRect(sx + 1, sy + 1, 9, 1);
    if (locked) hfText(HF3, String(sk[i - 4].lvl), sx + 6, sy + 3, '#5e5c78', 1, 3); else icon7(g, HUDIC[s[0]], sx + 2, sy + 2, s[2] ? '#ffe6a0' : '#4a4858');
    hfText(HF3, s[1], sx + 6, sy + 15, s[2] ? '#b8b09a' : '#4a4858', 1);
  });
  if (h.ap > 0) hfText(HF3, 'TAB · NYA POÄNG', x0 + 102, y0 - 16, Math.floor(t * 2.5) % 2 ? '#ffe6a0' : '#c8963c', 1);
  // anvisning
  if (Hud.prompt) { const w = hfW(HF5, Hud.prompt) + 12; panel(g, (W - w) >> 1, 204, w, 13); hfText(HF5, Hud.prompt, W / 2, 207, '#ffe6a0', 1); }
  // baner
  const b = Hud.banners[0];
  if (b) {
    b.t += dt; const show = b.t < 2.6 && (b.t > 0.12 || Math.floor(b.t * 40) % 2);
    if (show) { hfText(HF5, b.a, W / 2, 44, b.t < 0.3 ? '#ffffff' : '#ffe6a0', 1, 2, 2); if (b.b) hfText(HF5, b.b, W / 2, 64, '#d8c8b8', 1); const w = Math.min(180, hfW(HF5, b.a) * 2 + 20); g.fillStyle = '#c8963c'; g.fillRect((W - w) >> 1, 40, w, 1); g.fillStyle = '#7a5a20'; g.fillRect((W - w) >> 1, 61, w, 1); }
    if (b.t > 2.9) Hud.banners.shift();
  }
}
function drawMinimap(g, h, t) {
  const S = 54, x0 = W - S - 8, y0 = 8, hx = Math.floor(h.x / TILE), hy = Math.floor(h.y / TILE), sx = hx - (S >> 1), sy = hy - (S >> 1);
  panel(g, x0 - 2, y0 - 2, S + 4, S + 4);
  g.fillStyle = '#050709'; g.fillRect(x0, y0, S, S);
  g.drawImage(MapImg, sx, sy, S, S, x0, y0, S, S); g.drawImage(FogImg, sx, sy, S, S, x0, y0, S, S);
  const dot = (tx, ty, c, sz) => { const px = x0 + tx - sx, py = y0 + ty - sy; if (px >= 1 && py >= 1 && px < S - 1 && py < S - 1) { g.fillStyle = INK; g.fillRect(px - 1, py - 1, sz + 2, sz + 2); g.fillStyle = c; g.fillRect(px, py, sz, sz); } };
  for (const r of World.rests) if (World.explored[Math.floor(r.y / TILE) * WT + Math.floor(r.x / TILE)]) dot(Math.floor(r.x / TILE), Math.floor(r.y / TILE), r.lit ? '#ffe08a' : '#9a8650', 2);
  for (const c of World.chests) if (!c.opened && World.explored[Math.floor(c.y / TILE) * WT + Math.floor(c.x / TILE)]) dot(Math.floor(c.x / TILE), Math.floor(c.y / TILE), '#c8963c', 1);
  for (const m of G.mons) if (!m.dead && m.aggro) dot(Math.floor(m.x / TILE), Math.floor(m.y / TILE), m.elite ? '#ff7a3a' : '#e02a2a', 1);
  if (Math.floor(t * 4) % 2) dot(hx, hy, '#ffffff', 1); else dot(hx, hy, '#bff8ee', 1);
  FG = g; const r = regionAt(hx, hy); if (r) hfText(HF3, r.name, x0 + S / 2, y0 + S + 6, '#b8b09a', 1);
  hfText(HF3, 'M · KARTA', x0 + S / 2, y0 + S + 14, '#6a6880', 1);
}
function drawFullMap(g, h, t) {
  FG = g; g.fillStyle = 'rgba(3,4,8,0.86)'; g.fillRect(0, 0, W, H);
  const vw = 176, vh = 104, x0 = 16, y0 = 30, hx = Math.floor(h.x / TILE), hy = Math.floor(h.y / TILE);
  const sx = clamp(hx - (vw >> 1), 0, WT - vw), sy = clamp(hy - (vh >> 1), 0, HT - vh);
  hfText(HF5, 'ASKFALL · KARTA', x0, 10, '#ffe6a0', 0, 2, 2);
  panel(g, x0 - 2, y0 - 2, vw * 2 + 4, vh * 2 + 4); g.fillStyle = '#050709'; g.fillRect(x0, y0, vw * 2, vh * 2);
  g.drawImage(MapImg, sx, sy, vw, vh, x0, y0, vw * 2, vh * 2); g.drawImage(FogImg, sx, sy, vw, vh, x0, y0, vw * 2, vh * 2);
  const at = (tx, ty) => [x0 + (tx - sx) * 2, y0 + (ty - sy) * 2], vis = (tx, ty) => tx >= sx && ty >= sy && tx < sx + vw && ty < sy + vh;
  for (const r of REGIONS) {
    const cx = (r.x0 + r.x1) / 2, cy = (r.y0 + r.y1) / 2; if (!vis(cx, cy)) continue; let [px, py] = at(cx, cy); px = clamp(px, x0 + 70, x0 + vw * 2 - 70); py = clamp(py, y0 + 16, y0 + vh * 2 - 16);
    if (r.built) hfText(HF5, r.name, px, clamp(y0 + (r.y0 - sy) * 2 + 6, y0 + 6, y0 + vh * 2 - 14), '#ffe6a0', 1); else { hfText(HF5, r.name, px, py - 8, '#5e5c78', 1); hfText(HF3, 'VÄGEN DIT ÄR ÄNNU STÄNGD', px, py + 4, '#4a4858', 1); }
  }
  const ex = (o) => World.explored[Math.floor(o.y / TILE) * WT + Math.floor(o.x / TILE)];
  for (const r of World.rests) if (ex(r) && vis(r.x / TILE, r.y / TILE)) { const [px, py] = at(Math.floor(r.x / TILE), Math.floor(r.y / TILE)); g.fillStyle = INK; g.fillRect(px - 3, py - 4, 7, 8); g.fillStyle = r.lit ? '#ffe08a' : '#9a8650'; g.fillRect(px - 1, py - 3, 3, 1); g.fillRect(px - 2, py - 2, 5, 4); g.fillRect(px, py + 2, 1, 1); }
  for (const c of World.chests) if (ex(c) && !c.opened) { const [px, py] = at(Math.floor(c.x / TILE), Math.floor(c.y / TILE)); g.fillStyle = INK; g.fillRect(px - 2, py - 2, 6, 5); g.fillStyle = '#c8963c'; g.fillRect(px - 1, py - 1, 4, 3); }
  for (const gt of World.gates) if (ex(gt)) { const [px, py] = at(Math.floor(gt.x / TILE), Math.floor(gt.y / TILE)); g.fillStyle = INK; g.fillRect(px - 3, py - 3, 7, 7); g.fillStyle = '#a81c28'; g.fillRect(px - 2, py - 2, 5, 5); g.fillStyle = INK; g.fillRect(px - 1, py - 1, 1, 4); g.fillRect(px + 1, py - 1, 1, 4); }
  World.camps.forEach((c, i) => { if (c.elite && !Save.elites[i] && World.explored[Math.floor(c.y / TILE) * WT + Math.floor(c.x / TILE)]) { const [px, py] = at(Math.floor(c.x / TILE), Math.floor(c.y / TILE)); g.fillStyle = INK; g.fillRect(px - 3, py - 3, 7, 7); g.fillStyle = '#ff7a3a'; g.fillRect(px - 2, py, 5, 2); g.fillRect(px - 2, py - 2, 1, 2); g.fillRect(px, py - 2, 1, 2); g.fillRect(px + 2, py - 2, 1, 2); } });
  { const [px, py] = at(hx, hy); g.fillStyle = INK; g.fillRect(px - 2, py - 2, 5, 5); g.fillStyle = Math.floor(t * 4) % 2 ? '#ffffff' : '#3fd0c0'; g.fillRect(px - 1, py - 1, 3, 3); }
  // teckenförklaring
  const lx = x0 + vw * 2 + 14; let ly = 34;
  const leg = (c, s) => { g.fillStyle = INK; g.fillRect(lx - 1, ly - 1, 6, 6); g.fillStyle = c; g.fillRect(lx, ly, 4, 4); hfText(HF3, s, lx + 9, ly, '#b8b09a'); ly += 10; };
  hfText(HF3, 'TECKEN', lx, ly - 12, '#ffe6a0');
  leg('#ffffff', 'DU'); leg('#ffe08a', 'KLOCKSTAPEL'); leg('#c8963c', 'KISTA'); leg('#ff7a3a', 'ELITFLOCK'); leg('#a81c28', 'STÄNGD PORT');
  hfText(HF3, 'M · STÄNG', lx, H - 26, '#6a6880');
  let n = 0, tot = 0; const R = REGIONS[0]; for (let y = R.y0; y < R.y1; y++) for (let x = R.x0; x < R.x1; x++) { if (World.t[y * WT + x] !== T.CLIFF) { tot++; if (World.explored[y * WT + x]) n++; } }
  hfText(HF3, 'ASKHEDEN UTFORSKAD', x0, H - 22, '#b8b09a'); hfText(HF5, Math.floor(n / tot * 100) + '%', x0 + 84, H - 24, '#ffe6a0'); hfText(HF3, 'PORTARNA MOT STADEN, BERGET OCH KATEDRALEN ÄR ÄNNU STÄNGDA', x0 + 120, H - 22, '#6a6880');
}
const ATTR = [['str', 'STYRKA', 'NÄRSTRIDSSKADA +6%'], ['agi', 'SMIDIGHET', 'FART +2%, BILLIGARE RULLNING'], ['vit', 'LIVSKRAFT', 'MAXIMAL HÄLSA +12'], ['ene', 'ENERGI', 'MANA +12, ÅTERHÄMTNING']];
const CharUI = { sel: 0 };
function charInput(h) {
  if (hit('up')) { CharUI.sel = (CharUI.sel + 3) % 4; Sfx.ui(); } if (hit('down')) { CharUI.sel = (CharUI.sel + 1) % 4; Sfx.ui(); }
  if (hit('light') || hit('ok') || hit('right')) { if (h.ap > 0) { h.ap--; h.at[ATTR[CharUI.sel][0]]++; if (ATTR[CharUI.sel][0] === 'vit') h.hp += 12; Sfx.ok(); } else Sfx.no(); }
}
function drawChar(g, h, t) {
  FG = g; g.fillStyle = 'rgba(3,4,8,0.86)'; g.fillRect(0, 0, W, H);
  panel(g, 40, 22, 400, 226);
  hfText(HF5, CLS_NAME[h.cls], 56, 34, '#ffe6a0', 0, 2, 2); hfText(HF3, CLS_KIND[h.cls], 56, 54, '#b8b09a');
  hfText(HF5, 'NIVÅ ' + h.lvl, 424, 34, '#ffe6a0', 2); hfText(HF3, 'XP ' + h.xp + '/' + xpNeed(h.lvl), 424, 46, '#c8963c', 2);
  g.drawImage(heroFrame(h.cls, 0, 0, 'walk', Math.floor(t * 9) % 6), 200, 26);
  hfText(HF5, 'EGENSKAPER', 56, 72, '#c8963c'); hfText(HF3, 'POÄNG ATT FÖRDELA: ' + h.ap, 150, 74, h.ap ? '#ffe6a0' : '#6a6880');
  ATTR.forEach((a, i) => {
    const y = 88 + i * 20, sel = i === CharUI.sel;
    if (sel) { g.fillStyle = '#4a0a14'; g.fillRect(52, y - 4, 190, 17); g.fillStyle = '#d82c3a'; g.fillRect(52, y - 4, 190, 1); }
    hfText(HF5, a[1], 58, y, sel ? '#fff0d0' : '#9a8a8e'); hfText(HF5, String(h.at[a[0]]), 232, y, '#ffe6a0', 2); hfText(HF3, a[2], 58, y + 9, sel ? '#d8c8b8' : '#6a6880');
  });
  hfText(HF3, 'PIL UPP/NER VÄLJER · J ELLER ENTER LÄGGER EN POÄNG', 56, 172, '#6a6880');
  hfText(HF5, 'FÖRMÅGOR', 262, 72, '#c8963c');
  SKILLS[h.cls].forEach((s, i) => { const ok = hasSkill(h, i), y = 88 + i * 20; icon7(g, HUDIC[s.id], 264, y, ok ? '#ffe6a0' : '#4a4858'); hfText(HF5, s.name, 276, y, ok ? '#fff0d0' : '#6a6880'); hfText(HF3, ok ? 'TANGENT ' + (i ? 'P' : 'O') : 'LÅSES UPP PÅ NIVÅ ' + s.lvl, 276, y + 9, ok ? '#b8b09a' : '#6a6880'); });
  hfText(HF3, 'HÄLSA ' + Math.ceil(h.hp) + '/' + heroMaxHp(h) + '   MANA ' + Math.floor(h.mana) + '/' + heroMaxMana(h), 262, 134, '#b8b09a');
  hfText(HF3, 'SKADA +' + (h.at.str * 6) + '%   FART +' + (h.at.agi * 2) + '%', 262, 144, '#b8b09a');
  hfText(HF5, 'TANGENTER', 56, 188, '#c8963c');
  ['WASD/PILAR GÅ · J HUGG · K TUNGT HUGG · L/MELLANSLAG RULLA', 'U RUNBULT · I VREDE (FULL RUNSTEN) · O, P FÖRMÅGOR', 'E ANVÄND/VILA · F FLASKA · M KARTA · ESC PAUS'].forEach((s, i) => hfText(HF3, s, 56, 202 + i * 9, '#b8b09a'));
  hfText(HF3, 'TAB · STÄNG', 424, 236, '#6a6880', 2);
}
function drawDialog(g, d, t) {
  FG = g; panel(g, 60, 186, 360, 46);
  hfText(HF5, d.who, 70, 193, '#ffe6a0', 0, 2);
  const lines = hfWrap(HF5, d.lines[d.i], 336), shown = Math.floor(d.t * 40); let cnt = 0;
  lines.forEach((l, i) => { const s = l.slice(0, Math.max(0, shown - cnt)); cnt += l.length; hfText(HF5, s, 70, 205 + i * 10, '#e8d8c8'); });
  if (Math.floor(t * 3) % 2) hfText(HF3, 'ENTER', 410, 223, '#c8963c', 2);
}
function drawCard(g, c, t) {
  FG = g; g.fillStyle = '#030206'; g.fillRect(0, 0, W, H);
  hfText(HF5, c.title, W / 2, 66, '#ffe6a0', 1, 1, 3); g.fillStyle = '#7a0a10'; g.fillRect(W / 2 - 70, 96, 140, 1); g.fillStyle = '#c8963c'; g.fillRect(W / 2 - 2, 95, 5, 3);
  hfText(HF3, c.sub, W / 2, 102, '#c8963c', 1);
  const lines = hfWrap(HF5, c.text, 340); lines.forEach((l, i) => hfText(HF5, l, W / 2, 126 + i * 12, '#d8c8b8', 1));
  if (Math.floor(t * 2.5) % 2) hfText(HF3, 'ENTER', W / 2, 232, '#c8963c', 1);
}
// Titelbilden: den röda ringen över heden
let TitleBG = null;
function titleBG() {
  if (TitleBG) return TitleBG;
  const c = mkCanvas(W, H), p = P(c.g);
  ['#070209', '#0b030a', '#14050e', '#1f0713', '#2e0918', '#440b1d'].forEach((col, i) => p.r(0, [0, 40, 78, 110, 136, 156][i], W, H, col));
  for (let i = 0; i < 70; i++) p.p((hash2(i, 1, 3) * W) | 0, (hash2(i, 2, 3) * 120) | 0, hash2(i, 3, 3) > 0.7 ? '#ffe8b4' : '#821426');
  // ringen
  const cx = 330, cy = 74; p.ell(cx, cy, 44, 44, '#600e22'); p.ell(cx, cy, 39, 39, '#a81c28'); p.ell(cx, cy, 35, 35, '#f0602c'); p.ell(cx, cy, 33, 33, '#ffe8b4'); p.ell(cx, cy, 31, 31, '#030206');
  for (let i = 0; i < 40; i++) { const a = i / 40 * 6.283, r = 36 + hash2(i, 5, 9) * 12; p.line(cx + Math.cos(a) * 34, cy + Math.sin(a) * 34, cx + Math.cos(a) * r, cy + Math.sin(a) * r, i % 3 ? '#d2302a' : '#f0602c'); }
  p.ell(cx, cy, 31, 31, '#030206');
  // katedralens siluett och heden
  const sil = '#0b030a';
  for (let x = 0; x < W; x++) { const hgt = 178 - Math.round(fbm(x / 60, 1, 4) * 26); p.r(x, hgt, 1, H, '#14050e'); }
  p.r(300, 120, 60, 70, sil); p.r(306, 84, 12, 40, sil); p.r(342, 84, 12, 40, sil); for (let i = 0; i < 16; i++) { p.r(306 + (i >> 1), 84 - i * 2, 12 - i, 2, sil); p.r(342 + (i >> 1), 84 - i * 2, 12 - i, 2, sil); } p.r(322, 104, 16, 20, sil); for (let i = 0; i < 8; i++) p.r(322 + i, 104 - i * 2, 16 - i * 2, 2, sil);
  [[312, 130], [330, 126], [346, 130], [330, 150]].forEach(([x, y]) => { p.r(x, y, 3, 8, '#a81c28'); p.r(x + 1, y + 1, 1, 5, '#f0602c'); });
  for (let x = 0; x < W; x++) { const hgt = 204 - Math.round(fbm(x / 34, 2, 6) * 20); p.r(x, hgt, 1, H, '#070209'); if (hash2(x, 7, 2) > 0.86) p.r(x, hgt - 2 - ((hash2(x, 8, 2) * 4) | 0), 1, 6, '#070209'); }
  // galge och döda träd i förgrunden
  p.r(60, 150, 4, 60, '#030206'); p.r(60, 150, 30, 3, '#030206'); p.line(64, 164, 74, 153, '#030206'); p.r(84, 153, 1, 16, '#030206'); p.r(82, 169, 5, 8, '#030206');
  const rng = mkRng(5); branch(P(c.g), rng, 420, 212, -1.5, 30, 6, ['#030206', '#030206', '#030206'], 3); branch(P(c.g), rng, 150, 216, -1.65, 22, 4, ['#030206', '#030206', '#030206'], 3);
  return TitleBG = c;
}
function drawTitle(g, t, sel, hasSave) {
  FG = g; g.drawImage(titleBG(), 0, 0);
  for (let i = 0; i < 46; i++) { const x = (hash2(i, 1, 77) * W + t * (6 + hash2(i, 2, 77) * 10)) % W, y = (hash2(i, 3, 77) * H + t * (14 + hash2(i, 4, 77) * 18)) % H; g.fillStyle = i % 5 === 0 ? '#f0602c' : '#6a614e'; g.fillRect(x | 0, y | 0, 1, 1); }
  hfText(HF5, 'ASKFALL', 24, 28, '#f2e4ce', 0, 1, 5);
  hfText(HF5, 'ÖPPEN VÄRLD', 26, 72, '#ffe6a0', 0, 2, 2);
  hfText(HF3, 'EN ED UNDER DEN RÖDA RINGEN', 26, 94, '#e6b8ac');
  const items = hasSave ? ['FORTSÄTT', 'NYTT SPEL'] : ['NYTT SPEL'];
  panel(g, 24, 180, 134, 14 + items.length * 16);
  items.forEach((s, i) => { const y = 188 + i * 16; if (i === sel) { g.fillStyle = '#4a0a14'; g.fillRect(28, y - 4, 126, 15); g.fillStyle = '#d82c3a'; g.fillRect(28, y - 4, 126, 1); } hfText(HF5, s, 36, y, i === sel ? '#fff0d0' : '#9a8a8e'); if (i === sel) hfText(HF3, 'ENTER', 150, y + 1, '#ffe690', 2); });
  hfText(HF3, 'WASD/PILAR · J HUGG · K TUNGT · L RULLA · U BULT · I VREDE · E VILA · M KARTA', W / 2, 256, '#6a6880', 1);
}
function drawSelect(g, t, sel) {
  FG = g; g.fillStyle = '#030206'; g.fillRect(0, 0, W, H);
  hfText(HF5, 'VÄLJ DIN HJÄLTE', W / 2, 22, '#ffe6a0', 1, 2, 2);
  for (let c = 0; c < 2; c++) {
    const x = 60 + c * 190, on = c === sel; panel(g, x, 52, 170, 176);
    if (on) { g.fillStyle = '#d82c3a'; g.fillRect(x, 52, 170, 1); g.fillRect(x, 227, 170, 1); }
    // liten scen: stenplatta, hjälten i gång
    const cx = x + 85, cy = 118; g.fillStyle = '#0a1011'; P(g).ell(cx, cy, 44, 20, '#111d1c'); P(g).ell(cx, cy - 1, 40, 17, '#1e322d'); P(g).ell(cx + 4, cy - 2, 30, 11, '#2a433c');
    if (c === 1) drawSigil(g, cx, cy, t, 1, 0);
    g.fillStyle = 'rgba(0,0,0,0.4)'; P(g).ell(cx, cy, 8, 3, 'rgba(0,0,0,0.4)');
    const dir = on ? [0, 2, 1, 3][Math.floor(t / 1.6) % 4] : 0, fr = heroFrame(c, 0, dir, on ? 'walk' : 'idle', on ? Math.floor(t * 10) % 6 : Math.floor(t * 2) % 2);
    const wa = [-1.0, -2.1, -2.25, -0.9][dir], ai = angIdx(wa), an = ai / WANG * 6.283, hx = cx + Math.round(Math.cos(an) * 4) + [3, -3, -2, 2][dir], hy = cy - 11 + Math.round(Math.sin(an) * 3);
    if (dir !== 1) { g.drawImage(weaponSprite(c, 0, ai, 1), hx - WSZ / 2, hy - WSZ / 2); drawWeaponFire(g, hx, hy, an, c, 0, on ? 0.9 : 0.3, t); }
    g.drawImage(fr, cx - HW / 2, cy - HFY);
    if (dir === 1) { g.drawImage(weaponSprite(c, 0, ai, 1), hx - WSZ / 2, hy - WSZ / 2); drawWeaponFire(g, hx, hy, an, c, 0, on ? 0.9 : 0.3, t); }
    hfText(HF5, CLS_NAME[c], cx, 150, on ? '#fff0d0' : '#9a8a8e', 1, on ? 2 : 0, 2); hfText(HF3, CLS_KIND[c], cx, 172, on ? '#ffe6a0' : '#6a6880', 1);
    const d = c ? ['SKÖLDSTÖT SOM BLOCKERAR', 'KASTAD HAMMARE · VIGD MARK', 'TÅLIG I VREDE, HELAR'] : ['LÅNGA SVEPANDE HUGG', 'VIRVELHUGG · FALLHUGG', 'DUBBEL SKADA I VREDE'];
    d.forEach((s, i) => hfText(HF3, s, cx, 186 + i * 9, on ? '#b8b09a' : '#4a4858', 1));
  }
  hfText(HF3, 'VÄNSTER/HÖGER VÄLJER · ENTER BÖRJAR', W / 2, 244, '#c8963c', 1);
}
