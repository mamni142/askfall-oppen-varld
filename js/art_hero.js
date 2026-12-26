// Askfall: Öppen värld — de två hjältarna sedda snett uppifrån: Krigaren och Paladinen, fyra riktningar
'use strict';
// Paletter ur Askfall. 1-5 rustning mörk->ljus, k visir, e ögon, d/g/G beslag, c/C/n tyg, m/M/h mantel, L bälte, w spänne, f/F päls, i/I/B vapenrock
const HPAL = [
  { 1: '#221f32', 2: '#3a3552', 3: '#5c567e', 4: '#8c86b2', 5: '#d6d0f0', k: '#020103', e: '#ff3a6a', d: '#3a1208', g: '#9a4226', G: '#e08a50', c: '#96121f', C: '#d82c3a', n: '#22060f', m: '#4a0e1a', M: '#7a1626', h: '#b8283a', L: '#3e242a', w: '#c8bfae' },
  { 1: '#1e2434', 2: '#353e56', 3: '#56607c', 4: '#8a94b0', 5: '#e0e8f8', k: '#020306', e: '#9fdcff', d: '#5a3a0c', g: '#c88a1c', G: '#ffd870', c: '#8a90a0', C: '#d8dce8', n: '#1a1728', m: '#2c2742', M: '#463e64', h: '#c88a1c', L: '#4a3220', w: '#d8d0c0', f: '#3a322c', F: '#6a5c4c', i: '#3a3040', I: '#564a5c', B: '#d8dce8' }
];
// vredesformen: förkolnad krigare, vitguld paladin
const HPALW = [
  { 1: '#090506', 2: '#1b0c0d', 3: '#2a1211', 4: '#4e2018', 5: '#e8641a', k: '#010000', e: '#ffd27a', d: '#3a0c04', g: '#7a2410', G: '#e8641a', c: '#8a160a', C: '#ff5a1a', n: '#150403', m: '#260705', M: '#3a0b07', h: '#b83a14', L: '#2a1211', w: '#ffd27a' },
  { 1: '#8a7a5a', 2: '#c2b282', 3: '#e6d8a8', 4: '#fff4d0', 5: '#ffffff', k: '#3a2a10', e: '#ffffff', d: '#a06a10', g: '#f0b838', G: '#fff6b8', c: '#e8d49a', C: '#ffffff', n: '#b89a58', m: '#e8d49a', M: '#fff4d0', h: '#ffe690', L: '#a06a10', w: '#ffffff', f: '#c2b282', F: '#fff4d0', i: '#e6d8a8', I: '#fff4d0', B: '#ffffff' }
];
const FIRE = { dark: ['#4a0a14', '#a8161c', '#f0482a'], keen: ['#5a0c0c', '#d8300e', '#ff8a3a'], hot: ['#5a1006', '#d8400e', '#ff9a2a'], holy: ['#a06a10', '#f0b030', '#ffe690'] };

// ---- delar som teckenrutnät (14 breda, hjälten är centrerad på kolumn 7) ----
const HG = [{
  // KRIGAREN: behornad hjälm med kopparband och glödande springa, tung axelplåt, armar med kopparhandskar, röd tygtrasa, mantel
  headD: ['......233344....', '.....2334444...5', '....233444444.55', '....23444444454.', '....2gGGGGGGg4..', '....2kkekkekk3..', '....22kkkkkk23..', '.....223333322..', '......222222....'],
  headU: ['......433332....', '.5...4444332....', '.45.344444432...', '..45344444432...', '....34444C4432..', '....2333Cc3322..', '.....222cC222...', '......22Cc22....', '.......2cC2.....'],
  headS: ['......233344....', '..5..2334444....', '.55.23444444....', '..5423444444g...', '....2gGGGGGGG...', '...c2344kkekk...', '..cC2334kkkk....', '..cc.2333332....', '..c...22222.....'],
  bodyD: ['.55443222233n...', '5544g3333343nn..', '5443GgG3334432n.', '.432333333322n..', '.43n2333332n32..', '.32nLLLwLLLn32..', '.5gn2cCCc22ng4..', '...n21cCc12n....', '....n.cCc.n.....'],
  bodyU: ['...n33222cC22445', '..nn3mmmcCmm4455', '.n23mMmmmCmMm445', '.223mMmmmmmMm34.', '.23nmMmmhmmMn32.', '.23nmMmmmmmMn32.', '.4gnmmMmmmMmng5.', '...nnmMmmmMnn...', '....nmn.mmn.n...'],
  bodyS: ['.....n3455443...', '....nn455gG543..', '...nnm44433332..', '..nnmM3432332...', '..nmMm3432332...', '..nmMmL43LLw....', '.nnmMm25g2c.....', '.n.nmM21cCc.....', '.n..nm.1cC......'],
  roll: ['.....nnn......', '...nn3443n....', '..n334445cn...', '.n3344g45cCn..', '.n234gGg4cCn..', '.n2334g443cn..', '..n2233332n...', '...nn222nn....', '.....nnn......'],
  roll2: ['....nnnnn.....', '..nn34443nn...', '.n3445544C3n..', '.n345gGg5Ccn..', '.n234GgG4c2n..', '.n22345432mn..', '..nm22332mn...', '...nnmmmnn....', '.....nnn......'],
  dead: ['......................', '....nn.......2332.....', '.5.nmMn3443334443..33.', '55mmMm4455gG4k4432222.', '.nnmmn3344334443..22..', '..nn....cC...22.......']
}, {
  // PALADINEN: krönt tunnhjälm med gyllene näsjärn, pälskrage, benvit vapenrock med kors, sköld, mantel med guldfåll
  headD: ['......G.GG.G....', '......gGGGGg....', '.....23444443...', '....2344444453..', '....2gGGGGGGg3..', '....2kekGGkek3..', '....234kGGk432..', '.....23344332...', '......222222....'],
  headU: ['......G.GG.G....', '......gGGGGg....', '.....34444432...', '....3444444432..', '....3444cC4432..', '....2334cC3322..', '.....223Cc222...', '......22cC22....', '........c.......'],
  headS: ['.......G.G.G....', '.......gGGGg....', '...c..2344443...', '..cC.234444453..', '..cC.2gGGGGGGg..', '..cc..2344kekG..', '...c..2334kkG...', '......2333332...', '.......22222....'],
  bodyD: ['..fF445555544Ff.', '.34gGFfFfFfFGg43', '.443IIIBBIII344.', '.33nIIBBBBIIn33.', '.32nIIIBBIIIn23.', '.32nLLLLwLLLn23.', '.5Gn2iIBBIi2nG5.', '...n.iIBBIi.n...', '....hiIBBIih....'],
  bodyU: ['..fF445555544Ff.', '.34gGfFfFfFfGg43', '.443nmmMmmMmn344', '.33nmmMmmmMmmn33', '.32nmMmmmmmmMn23', '.32nmMmmmmmmMn23', '.5GnmMmmmmmmMnG5', '...nmMmmmmmmMn..', '...hhhhhhhhhhh..'],
  bodyS: ['.....nfF45544F..', '....nnFf4gG44f..', '...nnm2IIBI32...', '..nnmM2I43I2....', '..nmMm2I43I2....', '..nmMmLL43Lw....', '.hnmMm2i5GBi....', '.hh.mM.iBBi.....', '.h...m.iBBi.....'],
  roll: ['.....hnn......', '...nn3443n....', '..h334445Fn...', '.n3344G45IBn..', '.n234GGG4IBn..', '.n2334G443In..', '..h2233332n...', '...nn222hh....', '.....nnn......'],
  roll2: ['....nnhnn.....', '..hn34443nn...', '.n3445544B3n..', '.n345GgG5BIn..', '.n234gGg4I2n..', '.n22345432mh..', '..nm22332mn...', '...hnmmmnn....', '.....nnn......'],
  dead: ['......................', '....hn.......2442.....', '..GnmMn3443FF4443..33.', '.Ggmmm4455IB4k4432222.', '..GnmM3344II4443..22..', '..hh....BB...22.......'],
  shieldD: ['3444445', '34GGG45', '344G445', '3GGGGG5', '344G445', '334G443', '.34G43.', '..343..', '...3...'],
  shieldS: ['.345.', '34G45', '3GGG5', '34G45', '34G45', '.3G4.', '.345.', '..3..'],
  shieldU: ['21.', '321', '321', '321', '321', '.21', '.2.']
}];

const HW = 40, HH = 46, HOX = 12, HFY = 39;   // ramstorlek, rutnätets x-förskjutning, fotlinje
// Ben i gång: sex rutor. dir 0 ner, 1 upp, 2 sida
function heroLegs(p, pal, dir, f, moving, stance) {
  const x0 = HOX, y = HFY - 6;
  const leg = (x, yy, len, a, b, toe) => { p.r(x, yy, 3, len, a); p.r(x + 2, yy, 1, len, b); p.r(x, yy + (len >> 1), 3, 1, pal[1]); p.r(x - (toe < 0 ? 1 : 0), yy + len, 3 + Math.abs(toe), 1, pal[1]); p.p(x + 1, yy + len - 1, pal[4]); };
  if (dir === 2) {
    // sex steg: kontakt, ned, passering, kontakt (andra benet), ned, passering
    const S = [3, 2, 0, -3, -2, 0][f % 6], lift = [0, 0, 1, 0, 0, 1][f % 6], s = moving ? S : (stance | 0);
    leg(x0 + 6 - s, y, 5 - (moving && s > 0 ? 0 : moving ? lift : 0), pal[1], pal[2], 1);
    leg(x0 + 7 + s, y, 5 - (moving && s < 0 ? 0 : moving ? lift : 0), pal[2], pal[3], 1);
  } else {
    const L = moving ? [1, 0, -1, -1, 0, 1][f % 6] : (stance ? (stance > 0 ? 1 : -1) : 0);
    leg(x0 + 4, y, 5 + L, pal[2], pal[3], -1);
    leg(x0 + 9, y, 5 - L, pal[2], pal[3], 1);
  }
}
// En hel kroppsruta. anim: idle (2), walk (6), atk (0 ansats, 1 genomslag), roll (4), hurt, dead (2). Riktning: 0 ner, 1 upp, 2 höger, 3 vänster
function heroFrame(cls, form, dir, anim, f) {
  const key = 'h' + cls + form + dir + anim + f;
  return sprite(key, HW, HH, p => {
    const pal = (form ? HPALW : HPAL)[cls], G = HG[cls], flip = dir === 3, d = dir === 3 ? 2 : dir, sfx = d === 0 ? 'D' : d === 1 ? 'U' : 'S';
    const q = p;
    if (flip) { p.g.save(); p.g.translate(HW, 0); p.g.scale(-1, 1); }
    if (anim === 'dead') {
      if (f < 1) { q.grid(HOX, HFY - 15, G['head' + sfx], pal); q.grid(HOX, HFY - 7, G['body' + sfx].slice(0, 6), pal); q.r(HOX + 4, HFY - 1, 8, 1, pal[1]); }
      else q.grid(HOX - 3, HFY - 6, G.dead, pal);
    } else if (anim === 'roll') {
      const rows = (f & 1) ? G.roll2 : G.roll;
      q.grid(HOX + 1, HFY - 10, f >= 2 ? rows.slice().reverse() : rows, pal, f >= 2);
    } else {
      const moving = anim === 'walk', atk = anim === 'atk';
      // kroppen gungar: lägst vid kontakt, högst vid passering
      const bob = moving ? [0, 1, 0, 0, 1, 0][f % 6] : 0, breath = anim === 'idle' && f === 1 ? 1 : 0;
      const lx = atk ? (d === 2 ? [-1, 2, 1][f] : 0) : anim === 'hurt' ? (d === 2 ? -2 : 0) : 0, ly = atk ? (d === 0 ? [-1, 1, 1][f] : d === 1 ? [1, -1, 0][f] : [0, 1, 1][f]) : anim === 'hurt' ? 1 : 0;
      const by = HFY - 14 + bob + ly;
      heroLegs(q, pal, d, f, moving, atk ? [-1, 3, 2][f] : anim === 'hurt' ? -2 : 0);
      if (cls === 1 && d === 1) q.grid(HOX, by + 2, G.shieldU, pal);
      q.grid(HOX + lx, by, G['body' + sfx], pal);
      // armarna pendlar i gången
      if (moving && d !== 2) { const a = [1, 0, -1, -1, 0, 1][f % 6]; if (a > 0) { q.p(HOX + 1, by + 7, pal[3]); q.p(HOX + 2, by + 7, pal.g); } else if (a < 0) { q.p(HOX + 13, by + 7, pal[3]); q.p(HOX + 12, by + 7, pal.g); } }
      const hy = by - 8 + breath + (atk && f ? 1 : 0) + (anim === 'hurt' ? 1 : 0);
      q.grid(HOX + lx + (atk && d === 2 && f ? 1 : 0), hy, G['head' + sfx], pal);
      if (cls === 1) {
        if (d === 0) q.grid(HOX + 9, by + 2 - (atk ? (f ? 3 : 1) : 0), G.shieldD, pal);
        else if (d === 2) q.grid(HOX + 10 + lx + (atk && f ? 1 : 0), by + 1, G.shieldS, pal);
      }
    }
    if (flip) p.g.restore();
  });
}

// ---- vapen: ritas i 32 vinklar med omvänd avbildning så att varje pixel blir hel ----
const WSZ = 72, WANG = 32;
function weaponPix(cls, form, u, v, lv) {
  const av = Math.abs(v);
  if (cls === 0) {
    if (u < -6 || u > 30) return null;
    if (u < -4.5) return av <= 1.4 ? (form ? '#ffd27a' : '#f0482a') : null;         // knappens sten
    if (u < 0.5) return av <= 0.9 ? (v > 0 ? '#3e242a' : '#20131a') : null;         // grepp
    if (u < 2.5) return av <= 5 ? (av > 3.6 ? '#e08a50' : av < 1 ? (form ? '#ff8a2a' : '#ff7a3a') : '#9a4226') : null;  // parerstång
    const hw = u < 24 ? 2.6 : 2.6 * (30 - u) / 6;
    if (av > hw) return null;
    if (u > 28) return '#ffffff';
    if (av < 0.6 && u < 20) return ((u | 0) % 5 === 3) ? (form ? '#ff9a2a' : lv > 0.5 ? '#ff8a3a' : '#c8301a') : '#07050c';     // blodränna med runor
    if (v > hw - 1.1) return form ? '#ffd27a' : lv > 0.9 ? '#ffffff' : '#dcd6f0';
    if (v < -hw + 1.1) return form ? '#4e2018' : '#726c96';
    return form ? '#2a1211' : '#474262';
  }
  if (u < -5 || u > 25) return null;
  if (u < 15) { if (av > 1) return null; if ((u > 1.5 && u < 3.5) || (u > 10.5 && u < 12.5) || u < -3.5) return av < 0.5 ? '#ffd870' : '#c88a1c'; return v > 0 ? '#5a4028' : '#2a1c12'; }  // skaft med guldband
  if (u <= 21) {   // dubbelt huvud
    const flare = 5.4 + Math.abs(u - 18) * 0.25;
    if (av > flare) return null;
    if (av > flare - 1.3) return form ? '#ffffff' : '#c4cce0';
    if (av < 0.8 || (av < 2.6 && Math.abs(u - 18) < 0.8)) return form ? '#ffffff' : lv > 0.5 ? '#ffe690' : '#e8a020';   // korsruna
    if (u < 16 || u > 20) return '#c88a1c';
    return v > 0 ? (form ? '#fff4d0' : '#727c98') : (form ? '#e6d8a8' : '#434c66');
  }
  return av <= (25 - u) * 0.55 ? (form ? '#ffffff' : '#c4cce0') : null;   // pik
}
function weaponSprite(cls, form, ai, lv) {
  const lk = lv > 0.9 ? 2 : lv > 0.5 ? 1 : 0;
  return sprite('w' + cls + form + '_' + ai + '_' + lk, WSZ, WSZ, (p, g) => {
    const a = ai / WANG * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a), c = WSZ / 2;
    for (let y = 0; y < WSZ; y++) for (let x = 0; x < WSZ; x++) {
      const dx = x + 0.5 - c, dy = y + 0.5 - c, col = weaponPix(cls, form, dx * ca + dy * sa, -dx * sa + dy * ca, lk / 2);
      if (col) { g.fillStyle = col; g.fillRect(x, y, 1, 1); }
    }
  });
}
function angIdx(a) { return ((Math.round(a / (Math.PI * 2) * WANG) % WANG) + WANG) % WANG; }

// Mörk eld längs eggen / helig låga på hammaren. Stegas 10 ggr/s i tre hårda lager.
function drawWeaponFire(g, x, y, ang, cls, form, lv, t) {
  const F = form ? (cls ? FIRE.holy : FIRE.hot) : cls ? FIRE.holy : lv > 0.6 ? FIRE.keen : FIRE.dark;
  const st = Math.floor(t * 10), ca = Math.cos(ang), sa = Math.sin(ang);
  const maxH = Math.round(2 + lv * lv * 7 + (form ? 4 : 0));
  const u0 = cls ? 15 : 4, u1 = cls ? 22 : 28, step = cls ? 1 : 2;
  for (let u = u0; u <= u1; u += step) {
    const h = Math.round(hash2(u, st, 7 + cls) * maxH * (cls ? 1 : 0.5 + u / 40));
    if (h < 1) continue;
    const bx = Math.round(x + ca * u), by = Math.round(y + sa * u), sw = Math.round((hash2(u, st, 9) - 0.5) * 2);
    for (let i = 0; i < h; i++) {
      g.fillStyle = i < h * 0.34 ? F[2] : i < h * 0.7 ? F[1] : F[0];
      g.fillRect(bx + (i > h * 0.6 ? sw : 0), by - 2 - i, i < h * 0.34 ? 2 : 1, 1);
    }
  }
}
// Hugg-båge: en fylld skära i tre hårda band. a1 är eggen (där vapnet är nu), a0 svansen.
// Ljusast ytterst och längst fram, smalnar av bakåt och löses upp i rutmönster. fade 0..1 löser upp hela bågen.
function drawSlash(g, x, y, a0, a1, R, cols, wide, fade) {
  const dir = a1 >= a0 ? 1 : -1, span = Math.min(Math.abs(a1 - a0), 6.1); if (span < 0.06) return;
  const SQ = 0.82, x0 = Math.round(x), y0 = Math.round(y), f = fade || 0, ry = Math.ceil((R + 1) * SQ), rin = R - wide - 1, W2 = wide * (1 - f * 0.45);
  let last = '';
  for (let py = -ry; py <= ry; py++) {
    const vy = py / SQ;
    for (let px = -R - 1; px <= R + 1; px++) {
      const r = Math.hypot(px, vy); if (r > R + 0.5 || r < rin) continue;
      let da = (a1 - Math.atan2(vy, px)) * dir; da = ((da % 6.283185) + 6.283185) % 6.283185;
      if (da > span) continue;
      const k = da / span, th = W2 * (k < 0.1 ? 0.55 + k * 4.5 : Math.pow(1 - (k - 0.1) / 0.9, 0.75)), d = R - r;
      if (d > th) continue;
      const thr = Math.max(f * 1.1 - 0.1, (k - 0.55) * 1.5);
      if (thr > 0 && (((px + x0) + (py + y0) * 3) & 3) / 4 < thr) continue;
      const c = (k < 0.16 && d < 2.2 && f < 0.3) ? '#ffffff' : d < 1.2 ? (k < 0.6 ? cols[2] : cols[1]) : d < th * 0.55 ? cols[1] : cols[0];
      if (c !== last) { g.fillStyle = c; last = c; }
      g.fillRect(x0 + px, y0 + py, 1, 1);
    }
  }
}
// Stöt: en kil av ljus längs anfallsriktningen, vit kärna, spetsig mot målet
function drawThrust(g, x, y, a, L, cols, wide, fade) {
  const SQ = 0.82, x0 = Math.round(x), y0 = Math.round(y), ca = Math.cos(a), sa = Math.sin(a), f = fade || 0, u0 = L * f * 0.75;
  let last = '';
  for (let py = -L - 2; py <= L + 2; py++) {
    const vy = py / SQ;
    for (let px = -L - 2; px <= L + 2; px++) {
      const u = px * ca + vy * sa; if (u < u0 || u > L) continue;
      const v = Math.abs(-px * sa + vy * ca), k = u / L, hw = (k > 0.78 ? (1 - k) / 0.22 : 0.2 + 0.8 * k / 0.78) * wide * (1 - f * 0.5);
      if (v > hw + 0.3) continue;
      if ((f > 0.35 || k < 0.3) && ((px + x0 + py + y0) & 1)) continue;
      const c = v < 0.8 ? (k > 0.45 ? '#ffffff' : cols[2]) : v < hw * 0.6 ? cols[1] : cols[0];
      if (c !== last) { g.fillStyle = c; last = c; }
      g.fillRect(x0 + px, y0 + py, 1, 1);
    }
  }
}
// Paladinens heliga sigill under fötterna
function drawSigil(g, x, y, t, lv, form) {
  const rx = 13, ry = 6, col = form ? '#fff6b8' : '#c88a1c';
  for (let i = 0; i < 28; i++) { const a = i / 28 * 6.283 + t * 0.5; if (i % 2 && lv < 0.5) continue; g.fillStyle = i % 7 === 0 ? '#fff6d0' : col; g.fillRect(Math.round(x + Math.cos(a) * rx), Math.round(y + Math.sin(a) * ry), i % 7 === 0 ? 2 : 1, 1); }
  for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 - t * 0.8; g.fillStyle = '#ffd870'; g.fillRect(Math.round(x + Math.cos(a) * 7), Math.round(y + Math.sin(a) * 3), 1, 1); }
  g.fillStyle = col; g.fillRect(x - 2, y, 5, 1); g.fillRect(x, y - 1, 1, 3);
}
