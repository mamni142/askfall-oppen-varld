// Askfall: Öppen värld — markens och föremålens pixelkonst. Ljuset faller snett uppifrån höger, plana tonband, mörk kontur.
'use strict';
// Markpaletter, mörkast först. Grunden är djupt blågrönt, skiffer och aska; accenterna är få och mättade.
const GP = {
  grass: ['#122420', '#19312a', '#1f3d30', '#285139', '#3a7244', '#5c9e58'],
  heath: ['#151b22', '#1e2a2e', '#263838', '#33243e', '#7a3464', '#b04e86', '#e078b0'],
  ash: ['#1d1e26', '#282a32', '#33363e', '#42464e', '#5c6068', '#888a8c'],
  path: ['#1c1512', '#2e241d', '#3d3126', '#4d3f30', '#665640', '#8a7858'],
  peat: ['#101017', '#1a1922', '#22232c', '#2c2f37', '#3d4444', '#566058'],
  bog: ['#071116', '#0b1d24', '#102a32', '#1b4148', '#346866', '#6aa69a'],
  stone: ['#0d0e16', '#181b27', '#202534', '#293040', '#343d4e', '#48566a'],
  wood: ['#120c08', '#2c1e12', '#40301c', '#5a442a', '#7c603c', '#a08454'],
  cliff: ['#090a11', '#12131c', '#1c1e2a', '#282c3a', '#383f4e', '#505c6a', '#7c8e94'],
  wall: ['#0d0e16', '#1c1f2c', '#2b3140', '#3e4858', '#586876', '#7c9098', '#aabcb4']
};
const MOSS = ['#12281e', '#1e4a2c', '#327438', '#5aa44a'];
const CHUNK = 16, CPX = CHUNK * TILE;
const Chunks = new Map();
const HARD = v => v === T.VOID || v === T.CLIFF || v === T.WALL;

// Mjuka markslag hämtas med brusförskjutning så att gränserna blir oregelbundna
function softTerr(px, py) {
  const a = World.get(px >> 4, py >> 4);
  if (HARD(a)) return a;
  const wx = px + Math.round((vnoise(px / 10, py / 10, 61) - 0.5) * 15), wy = py + Math.round((vnoise(px / 10, py / 10, 62) - 0.5) * 15);
  const b = World.get(wx >> 4, wy >> 4);
  if (HARD(b)) return a;
  if (a === T.STONE || a === T.BRIDGE || b === T.STONE || b === T.BRIDGE) return a; // lagd sten och plank har raka kanter
  return b;
}
// Tonband per markslag: stora lugna fält med skarpa kanter. BLADE ger fälten en taggig överkant, som strån.
const BLADE = [0, 1, 3, 1, 0, 2, 1, 2];
function bandOf(t, px, py) {
  switch (t) {
    case T.GRASS: { const n = fbm(px / 44, (py + BLADE[px & 7]) / 30, 50); return n < 0.4 ? 0 : n > 0.57 ? 2 : 1; }
    case T.HEATH: { if (fbm(px / 24, (py + BLADE[px & 7]) / 11, 63) > 0.6) return 2; return fbm(px / 36, py / 26, 52) > 0.5 ? 1 : 0; }
    case T.ASH: { const n = fbm(px / 40, (py + (BLADE[px & 7] >> 1)) / 17, 53); return n < 0.42 ? 0 : n > 0.6 ? 2 : 1; }
    case T.PATH: return fbm(px / 26, py / 16, 54) > 0.5 ? 1 : 0;
    case T.PEAT: { const n = fbm(px / 26, (py + (BLADE[px & 7] >> 1)) / 15, 55); return n < 0.36 ? 0 : n > 0.58 ? 2 : 1; }
    case T.CLIFF: case T.VOID: { const n = fbm(((px >> 2) * 4 + (((py / 3) | 0) & 1) * 2) / 30, ((py / 3) | 0) * 3 / 20, 67); return n < 0.4 ? 0 : n > 0.56 ? 2 : 1; }   // kantiga hällar i trappsteg
  }
  return 0;
}
function buildChunk(cx, cy) {
  const c = mkCanvas(CPX, CPX), g = c.g, ox = cx * CPX, oy = cy * CPX;
  { let any = false; for (let ty = -2; ty < CHUNK + 2 && !any; ty++) for (let tx = -2; tx < CHUNK + 2; tx++) if (World.get(cx * CHUNK + tx, cy * CHUNK + ty) !== T.VOID) { any = true; break; } if (!any) { g.fillStyle = '#050709'; g.fillRect(0, 0, CPX, CPX); return c; } }   // bara tomrum
  // 1. markslag, tonband och avstånd till närmaste gräns, med marginal runt biten
  const M = 20, DM = M * 3, N = CPX + 2 * M, NN = N * N, terr = new Uint8Array(NN), band = new Uint8Array(NN), dst = new Uint8Array(NN);
  for (let y = 0, i = 0; y < N; y++) for (let x = 0; x < N; x++, i++) { const t = softTerr(ox + x - M, oy + y - M); terr[i] = t === T.VOID ? T.CLIFF : t; }
  for (let y = M - 2; y < N - M + 2; y++) for (let x = M - 2; x < N - M + 2; x++) { const i = y * N + x; band[i] = bandOf(terr[i], ox + x - M, oy + y - M); }
  for (let y = 0, i = 0; y < N; y++) for (let x = 0; x < N; x++, i++) { const t = terr[i]; dst[i] = (x > 0 && y > 0 && x < N - 1 && y < N - 1 && (terr[i - 1] !== t || terr[i + 1] !== t || terr[i - N] !== t || terr[i + N] !== t)) ? 0 : DM; }
  for (let y = 1; y < N; y++) for (let x = 1; x < N - 1; x++) { const i = y * N + x, v = Math.min(dst[i - 1] + 3, dst[i - N] + 3, dst[i - N - 1] + 4, dst[i - N + 1] + 4); if (v < dst[i]) dst[i] = v; }
  for (let y = N - 2; y >= 0; y--) for (let x = N - 2; x >= 1; x--) { const i = y * N + x, v = Math.min(dst[i + 1] + 3, dst[i + N] + 3, dst[i + N + 1] + 4, dst[i + N - 1] + 4); if (v < dst[i]) dst[i] = v; }
  const G1 = GP.grass, HE = GP.heath, AS = GP.ash, PA = GP.path, PE = GP.peat, BO = GP.bog, ST = GP.stone, WO = GP.wood, CL = GP.cliff;
  const CR = ['#050709', '#07080d', '#0b0c14'].concat(CL);
  const vn = new Map(), voidNear = (tx, ty) => { const k = tx + ty * 1000; let v = vn.get(k); if (v === undefined) { v = 5; for (let r = 0; r < 5 && v === 5; r++) for (let dy = -r; dy <= r && v === 5; dy++) for (let dx = -r; dx <= r; dx++) if (World.get(tx + dx, ty + dy) === T.VOID) { v = r; break; } vn.set(k, v); } return v; };
  const turf = v => v === T.GRASS || v === T.HEATH || v === T.CLIFF || v === T.WALL;
  const pix = (i, px, py) => {
    const t = terr[i], b = band[i], d = dst[i];
    switch (t) {
      case T.GRASS: case T.HEATH: {
        if (d === 0) {     // torvkant: mörk mot söder och väster, ljus mot norr och öster, ljus läpp över vatten
          const dn = terr[i + N], lf = terr[i - 1];
          if (dn === T.BOG) return t === T.GRASS ? G1[4] : '#4a5a52';
          if (!turf(dn) || !turf(lf)) return t === T.GRASS ? '#0c1a17' : '#0e1318';
          if (!turf(terr[i - N]) || !turf(terr[i + 1])) return t === T.GRASS ? G1[4] : '#3a4c48';
        }
        const ub = terr[i - N] === t ? band[i - N] : b;
        if (t === T.GRASS) return b === 0 ? (ub !== 0 ? G1[0] : G1[1]) : b === 2 ? (ub !== 2 ? G1[4] : G1[3]) : G1[2];
        if (b === 2) return ub !== 2 ? HE[4] : (terr[i + N] === t && band[i + N] !== 2) ? HE[0] : HE[3];
        return b ? HE[2] : HE[1];
      }
      case T.ASH: { const ub = terr[i - N] === t ? band[i - N] : b; return b === 0 ? (ub !== 0 ? AS[0] : AS[1]) : b === 2 ? (ub !== 2 ? AS[4] : AS[3]) : AS[2]; }
      case T.PATH: {
        if (d === 0) return PA[0]; if (d < 5) return PA[1];
        if (d >= 25 && d <= 29 && vnoise(px / 19, py / 19, 64) > 0.4) return PA[1];   // hjulspår följer vägkanten
        return b ? PA[3] : PA[2];
      }
      case T.PEAT: {
        if (d === 0 && terr[i + N] === T.BOG) return PE[4];
        const ub = terr[i - N] === t ? band[i - N] : b;
        return b === 0 ? (ub !== 0 ? PE[0] : PE[1]) : b === 2 ? (ub !== 2 ? PE[4] : PE[3]) : PE[2];
      }
      case T.BOG: {
        if (terr[i - N] !== t || terr[i - 2 * N] !== t) return '#04080b';                    // strandbrinkens mörka framsida
        if (terr[i - 3 * N] !== t) return hash2(px >> 1, py, 56) > 0.3 ? BO[4] : BO[3];     // ljus vattenlinje under brinken
        if (d === 0) return BO[0];
        const sd = d + ((vnoise(px / 9, py / 7, 58) * 14) | 0);
        if (sd >= 15 && (py + ((vnoise(px / 17, py / 9, 57) * 9) | 0)) % 7 === 0 && vnoise(px / 12, py / 5, 59) > 0.6) return BO[3];   // lugna krusningar
        return sd < 11 ? BO[3] : sd < 30 ? BO[2] : sd < 51 ? BO[1] : BO[0];
      }
      case T.STONE: {
        const row = py >> 3, by = py & 7, sx = px + ((hash2(row, 3, 59) * 16) | 0), cell = sx >> 4, split = hash2(cell, row, 65) > 0.62;
        const w = split ? 8 : 16, lx = sx & (w - 1), id = hash2(split ? cell * 2 + ((sx >> 3) & 1) : cell * 2, row, 66);
        if (id < 0.05) return (by === 0 || lx === w - 1) ? '#0b0b12' : by === 7 ? PE[3] : PE[1];        // urfallen häll
        const joint = by === 7 || lx === w - 1;
        if (joint) return vnoise(px / 11, py / 11, 68) > 0.68 ? MOSS[1] : ST[0];
        const tone = id > 0.72 ? 3 : id < 0.3 ? 1 : 2;
        if (by === 0 || lx === w - 2) return ST[tone + 1];
        if (lx === 0 || by === 6) return ST[tone - 1];
        if (id > 0.94 && w === 16 && by > 0 && by < 6 && lx - by === 5) return ST[0];                   // spricka
        return ST[tone];
      }
      case T.BRIDGE: {
        const by = py & 7, row = py >> 3, sx = px + row * 11, lx = sx & 31; if (by === 7) return WO[0];
        if (lx === 0) return WO[0];
        const id = hash2(sx >> 5, row, 60);
        if (by === 0) return id > 0.5 ? WO[4] : WO[3];
        if ((lx === 2 || lx === 29) && by === 3) return '#9aa0a8';       // spik
        if (by === 6) return WO[1];
        if (id > 0.82 && by === 3 && lx > 8 && lx < 22) return WO[1];    // ådring
        return id > 0.5 ? WO[3] : WO[2];
      }
      case T.CLIFF: {      // hällar i trappsteg; berget mörknar ju närmare tomrummet utanför kartan det ligger
        const nv = voidNear(px >> 4, py >> 4); if (nv === 0 && d >= 51) return CR[0];
        const L = Math.min(nv >= 5 ? 0 : 5 - nv, d < 27 ? 1 : 9), ib = 5 + b - L;
        if (L < 2 && d >= 9) {       // mossfällar på hällarna
          const by = py + BLADE[px & 7], m = fbm(px / 21, by / 13, 69);
          if (m > 0.56) return fbm(px / 21, (by - 1) / 13, 69) <= 0.56 ? MOSS[2] : fbm(px / 21, (by + 2) / 13, 69) <= 0.56 ? '#0c1c16' : m > 0.64 ? MOSS[1] : MOSS[0];
        }
        const rb = terr[i + 1] === t ? band[i + 1] : b, ub = terr[i - N] === t ? band[i - N] : b;
        if (rb < b || ub < b) return CR[ib + 1];
        if (rb > b || ub > b) return CR[Math.max(0, ib - 2)];
        return CR[ib];
      }
      case T.WALL: return GP.wall[3];
    }
    return '#050709';
  };
  const img = g.createImageData(CPX, CPX), dd = img.data, ccache = {};
  for (let y = 0; y < CPX; y++) for (let x = 0; x < CPX; x++) {
    const xq = x & ~1, yq = y & ~1, col = pix((yq + M) * N + xq + M, ox + xq, oy + yq);   // marken läggs i block om 2 x 2 pixlar, som kuberna
    const rgb = ccache[col] || (ccache[col] = hexRGB(col)), o = (y * CPX + x) * 4;
    dd[o] = rgb[0]; dd[o + 1] = rgb[1]; dd[o + 2] = rgb[2]; dd[o + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  g.save(); g.translate(-ox, -oy);
  const p = P(g);
  const at = (x, y) => { const lx = x - ox + M, ly = y - oy + M; return (lx < 0 || ly < 0 || lx >= N || ly >= N) ? -1 : ly * N + lx; };
  const isT = (x, y, t) => { const i = at(x, y); return i >= 0 && terr[i] === t; };
  // 2. inbakade småsaker: tuvor, blommor i ängar, ljungkvistar, svamp, grus, pölar, näckrosblad
  for (let ty = -1; ty <= CHUNK; ty++) for (let tx = -1; tx <= CHUNK; tx++) {
    const wx = cx * CHUNK + tx, wy = cy * CHUNK + ty, t = World.get(wx, wy), X = wx * TILE, Y = wy * TILE;
    if (HARD(t)) continue;
    const meadow = fbm(wx / 5, wy / 5, 75);
    for (let k = 0; k < 4; k++) {
      const h = hash2(wx, wy, 70 + k), x = X + ((hash2(wx, wy, 80 + k) * 13) | 0), y = Y + 3 + ((hash2(wx, wy, 90 + k) * 12) | 0), i = at(x, y);
      if (i < 0 || terr[i] !== t || dst[i] < 9) continue;
      if (t === T.GRASS) {
        if (meadow > 0.64 && k < 3) {            // blomsteräng: benvita klockor och kalla blå stjärnor
          if (h < 0.5) { p.r(x, y - 2, 1, 3, G1[4]); p.r(x, y - 4, 2, 2, '#cbc19e'); p.p(x + 1, y - 4, '#efe8cc'); p.p(x - 1, y - 1, G1[4]); }
          else if (h < 0.8) { p.p(x, y, G1[4]); p.r(x - 1, y - 2, 3, 1, '#3f9cc0'); p.r(x, y - 3, 1, 3, '#3f9cc0'); p.p(x, y - 2, '#d8f4ff'); }
          else { p.r(x, y - 1, 1, 2, G1[4]); p.r(x - 1, y - 3, 3, 2, '#b4182a'); p.p(x, y - 3, '#e8364a'); p.p(x, y - 2, '#2a0a10'); }
        } else if (h < 0.2) { p.r(x, y, 5, 1, G1[0]); p.p(x, y - 1, G1[4]); p.r(x + 2, y - 2, 1, 2, G1[5]); p.p(x + 4, y - 1, G1[4]); }
        else if (h > 0.975) { p.r(x, y - 1, 3, 2, '#4a5462'); p.r(x + 1, y - 1, 2, 1, '#7c8c94'); p.r(x, y + 1, 3, 1, G1[0]); }
        else if (h > 0.955 && k === 0) { p.r(x - 1, y - 2, 3, 1, '#b4182a'); p.p(x, y - 3, '#e8364a'); p.p(x - 1, y - 2, '#e8364a'); p.p(x + 1, y - 2, '#ffd8c0'); p.p(x, y - 1, '#cbc19e'); p.p(x, y, G1[0]); }
      } else if (t === T.HEATH) {
        if (band[i] === 2) {                      // ljungkvist med blom
          if (h < 0.22) { p.r(x, y - 1, 3, 1, HE[4]); p.p(x, y - 2, HE[5]); p.p(x + 2, y - 2, HE[5]); p.p(x + 1, y - 3, HE[6]); }
          else if (h < 0.4) { p.p(x, y, HE[5]); p.p(x + 1, y - 1, HE[6]); p.p(x + 3, y, HE[4]); p.p(x + 4, y - 1, HE[5]); }
          else if (h < 0.52) { p.r(x, y, 2, 1, HE[5]); p.p(x + 1, y - 1, HE[6]); }
        } else if (h < 0.16) { p.r(x, y, 5, 1, HE[0]); p.p(x, y - 1, '#3e5a4a'); p.r(x + 2, y - 2, 1, 2, '#58806a'); p.p(x + 4, y - 1, '#3e5a4a'); }
        else if (h > 0.97) { p.r(x, y - 1, 3, 2, '#4a5462'); p.r(x + 1, y - 1, 2, 1, '#7c8c94'); p.r(x, y + 1, 3, 1, HE[0]); }
      } else if (t === T.PATH) {
        const mid = dst[i] >= 38;
        if (mid && h < 0.3) { p.r(x, y, 4, 1, PA[0]); p.p(x, y - 1, '#2e5a3e'); p.p(x + 2, y - 1, '#3a7244'); p.p(x + 2, y - 2, '#3a7244'); }
        else if (h < 0.14) { p.r(x, y, 2, 1, PA[5]); p.r(x, y + 1, 2, 1, PA[0]); }
        else if (h > 0.95) { p.r(x, y, 3, 2, '#4a5462'); p.r(x + 1, y, 2, 1, '#84989a'); p.r(x, y + 2, 3, 1, PA[0]); }
        else if (h > 0.89) { p.r(x, y, 4, 1, PA[1]); p.r(x + 1, y + 1, 4, 1, PA[1]); p.r(x + 1, y - 1, 3, 1, PA[4]); }
      } else if (t === T.ASH) {
        if (h < 0.3) { const w = 4 + ((h * 20) | 0); p.r(x, y, w, 1, AS[0]); p.r(x + 1, y - 1, w - 2, 1, AS[4]); }   // vindrillor
        else if (h > 0.965) { p.r(x, y, 3, 1, '#2a0e08'); p.p(x + 1, y - 1, '#2a0e08'); p.p(x + 1, y, '#e07a2a'); p.p(x + 2, y, '#84340f'); }   // glöd
        else if (h > 0.93) { p.r(x, y, 3, 1, '#9c9276'); p.p(x + 3, y - 1, '#cbc19e'); p.p(x, y + 1, AS[0]); }                               // benskärva
        else if (h > 0.9) { p.line(x, y, x + 4, y - 2, '#101015'); p.p(x + 2, y - 2, '#101015'); }                                            // förkolnad kvist
      } else if (t === T.PEAT) {
        if (h < 0.06 && isT(x + 6, y, t) && isT(x - 2, y, t)) { p.r(x, y, 5, 1, BO[0]); p.r(x - 1, y + 1, 7, 2, BO[1]); p.r(x, y + 3, 5, 1, BO[1]); p.r(x + 1, y + 2, 3, 1, BO[3]); p.r(x, y + 4, 5, 1, PE[4]); }   // vattenpöl
        else if (h < 0.4 && meadow > 0.6 && k < 3) { p.r(x, y - 3, 1, 4, '#3e5a4a'); p.r(x, y - 5, 2, 2, '#cbc19e'); p.p(x + 1, y - 5, '#efe8cc'); p.p(x, y, PE[0]); }   // ängsull
        else if (h > 0.5 && h < 0.56) { p.r(x, y, 4, 2, MOSS[1]); p.r(x + 1, y - 1, 3, 1, MOSS[2]); p.p(x + 3, y - 1, MOSS[3]); p.r(x, y + 2, 4, 1, PE[0]); }
        else if (h > 0.95) { p.r(x - 1, y - 2, 3, 1, '#9c9276'); p.p(x, y - 3, '#cbc19e'); p.p(x, y - 1, '#6a614e'); p.p(x, y, PE[0]); }   // blek svamp
      } else if (t === T.BOG) {
        if (h < 0.09 && dst[i] >= 14 && isT(x + 4, y, t) && isT(x - 1, y + 2, t)) { p.r(x, y, 4, 2, MOSS[1]); p.r(x + 1, y - 1, 3, 1, MOSS[1]); p.r(x + 2, y - 1, 2, 1, MOSS[2]); p.p(x + 3, y, MOSS[2]); p.p(x + 1, y, BO[0]); p.r(x, y + 2, 4, 1, BO[0]); if (h < 0.03) { p.p(x + 1, y - 1, '#efe8cc'); p.p(x + 1, y - 2, '#e078b0'); } }
      } else if (t === T.STONE) {
        if (h < 0.06 && k === 0) { p.r(x, y, 3, 1, ST[0]); p.p(x, y - 1, '#2e5a3e'); p.p(x + 2, y - 1, '#3a7244'); p.p(x + 2, y - 2, '#3a7244'); }
        else if (h > 0.97) { p.r(x, y, 2, 2, ST[4]); p.p(x + 1, y, ST[5]); p.r(x, y + 2, 2, 1, ST[0]); }
      }
    }
  }
  // häxringar: en krets av röda svampar på gräset
  for (let ry = Math.floor((oy - 16) / 144); ry <= Math.floor((oy + CPX + 16) / 144); ry++) for (let rx = Math.floor((ox - 16) / 144); rx <= Math.floor((ox + CPX + 16) / 144); rx++) {
    if (hash2(rx, ry, 76) > 0.55) continue;
    const fx = rx * 144 + 20 + ((hash2(rx, ry, 77) * 104) | 0), fy = ry * 144 + 20 + ((hash2(rx, ry, 78) * 104) | 0);
    let ok = true; for (const [dx, dy] of [[0, 0], [-12, 0], [12, 0], [0, -9], [0, 9]]) if (World.get((fx + dx) >> 4, (fy + dy) >> 4) !== T.GRASS) ok = false;
    if (!ok) continue;
    for (let k = 0; k < 9; k++) { const a = k / 9 * 6.283 + 0.4, x = fx + Math.round(Math.cos(a) * 10), y = fy + Math.round(Math.sin(a) * 7), big = (k % 3) === 0; p.r(x - 1, y - 2, 3, 1, '#b4182a'); p.p(x, y - 3, '#e8364a'); p.p(x + 1, y - 2, '#ffd8c0'); if (big) { p.r(x - 2, y - 2, 5, 1, '#b4182a'); p.r(x - 1, y - 3, 3, 1, '#e8364a'); p.p(x - 1, y - 3, '#ffd8c0'); p.p(x + 1, y - 2, '#ffd8c0'); } p.p(x, y - 1, '#cbc19e'); p.p(x, y, G1[0]); }
  }
  // 3. hårda rutor: klippa och mur med framsida i två våningar
  for (let ty = -1; ty <= CHUNK; ty++) for (let tx = -1; tx <= CHUNK; tx++) {
    const wx = cx * CHUNK + tx, wy = cy * CHUNK + ty, t = World.get(wx, wy), X = wx * TILE, Y = wy * TILE;
    if (t !== T.CLIFF && t !== T.WALL) continue;
    const cliff = t === T.CLIFF, C = cliff ? GP.cliff : GP.wall, same = (dx, dy) => { const v = World.get(wx + dx, wy + dy); return v === t || v === T.VOID; };
    const S = same(0, 1), Nn = same(0, -1), E = same(1, 0), Wn = same(-1, 0);
    if (!cliff) {       // murkrön: täckhällar
      p.r(X, Y, 16, 16, C[3]);
      for (let j = 0; j < 2; j++) for (let i2 = 0; i2 < 2; i2++) { const id = hash2(wx * 2 + i2, wy * 2 + j, 100), sx = X + i2 * 8, sy = Y + j * 8; p.r(sx, sy, 8, 8, id > 0.6 ? C[4] : id < 0.25 ? C[2] : C[3]); p.r(sx, sy + 7, 8, 1, C[1]); p.r(sx, sy, 1, 8, C[1]); p.r(sx + 1, sy, 7, 1, id > 0.6 ? C[5] : C[4]); if (id > 0.88) { p.p(sx + 3, sy + 3, C[1]); p.p(sx + 4, sy + 4, C[1]); p.p(sx + 5, sy + 4, C[1]); } if (id < 0.12) { p.r(sx + 2, sy + 4, 3, 2, MOSS[1]); p.r(sx + 3, sy + 3, 2, 1, MOSS[2]); } }
    } else {
      for (let k = 0; k < 2; k++) { const h = hash2(wx, wy, 100 + k), x = X + 2 + ((hash2(wx, wy, 104 + k) * 10) | 0), y = Y + 3 + ((hash2(wx, wy, 108 + k) * 10) | 0); const i = at(x, y); if (i < 0 || dst[i] > 38) continue; if (h < 0.16) { p.r(x, y, 4, 2, MOSS[0]); p.r(x + 1, y - 1, 3, 1, MOSS[1]); p.p(x + 3, y - 1, MOSS[2]); } else if (h > 0.9) { p.r(x, y, 3, 2, C[4]); p.r(x + 1, y, 2, 1, C[6]); p.r(x, y + 2, 3, 1, C[0]); } }
    }
    if (!Nn) { p.r(X, Y, 16, 1, C[6]); p.r(X, Y + 1, 16, 1, C[5]); }
    if (!E) p.r(X + 15, Y, 1, 16, C[5]);
    if (!Wn) p.r(X, Y, 1, 16, C[0]);
    const S2 = S && World.get(wx, wy + 1) === t && !same(0, 2), thin = !S && (World.get(wx, wy - 1) !== t);
    if (S && !S2) continue;
    // framsidan är 24 px hög (fy 0..23): övre rutan bär de översta 8, nedre rutan resten; tunn mur visar bara fy 13..23
    const y0 = S2 ? Y + 8 : thin ? Y + 5 : Y, f0 = S2 ? 0 : thin ? 13 : 8, fh = S2 ? 8 : thin ? 11 : 16, lip = S2 || thin ? f0 : -9;
    for (let x = 0; x < 16; x++) {
      const xw = X + x;
      if (cliff) {
        // berglager som böljar, med ojämn tjocklek, lodräta sprickor inom lagren och ljusa avsatser
        const off = (vnoise(xw / 9, 0.5, 140) * 6) | 0, ck = hash2(xw, 3, 141), ckLay = (ck * 40) & 3;
        const mossLen = vnoise(xw / 6, wy * 3.7, 150) > 0.62 ? 2 + ((hash2(xw, wy, 151) * 4) | 0) : 0;
        for (let j = 0; j < fh; j++) {
          const fy = f0 + j, sy = fy + off, lay = sy < 5 ? 0 : sy < 11 ? 1 : sy < 15 ? 2 : sy < 22 ? 3 : 4, seam = sy === 4 || sy === 10 || sy === 14 || sy === 21, ledge = sy === 5 || sy === 11 || sy === 15 || sy === 22;
          let col;
          if (fy === lip) col = C[6]; else if (fy === lip + 1) col = C[5];
          else if (fy >= 22 || (fy === 21 && hash2(xw >> 1, wy, 160) > 0.5)) col = C[0];
          else if (seam) col = C[1];
          else if (ck > 0.88 && lay === ckLay) col = C[1];
          else if (ledge && vnoise(xw / 5, lay * 3.3, 142) > 0.42) col = fy < 12 ? C[5] : C[4];
          else { const tn = (fy < 9 ? 4 : fy < 16 ? 3 : 2) + (vnoise(xw / 12, lay * 4.7 + 9, 143) > 0.62 ? 1 : 0) - (vnoise(xw / 10, lay * 2.9 + 3, 144) < 0.3 ? 1 : 0); col = C[tn]; }
          if (mossLen && fy > lip && fy - lip <= mossLen + 1) col = fy - lip === 1 ? MOSS[2] : fy - lip > mossLen ? MOSS[0] : MOSS[1];
          p.p(xw, y0 + j, col);
        }
      } else {
        const ivy = vnoise(xw / 5, wy * 2.3, 152) > 0.68 ? 3 + ((hash2(xw, wy, 153) * 7) | 0) : 0;
        for (let j = 0; j < fh; j++) {
          const fy = f0 + j; let col;
          if (fy === lip) col = C[6]; else if (fy === lip + 1) col = C[5];
          else if (fy >= 22) col = C[0];
          else {
            const r = ((fy - 2) / 5) | 0, by = (fy - 2) % 5, sx = xw + ((r & 1) ? 6 : 0) + ((hash2(r, 5, 143) * 3) | 0), bx = ((sx % 11) + 11) % 11, id = hash2(Math.floor(sx / 11), r + wy * 9, 144);
            const tone = (id > 0.75 ? 4 : id < 0.22 ? 2 : 3) - (fy > 16 ? 1 : 0);
            col = by === 4 || bx === 10 ? C[0] : by === 0 || bx === 9 ? C[tone + 1] : bx === 0 ? C[tone - 1] : C[tone];
            if (id > 0.9 && by > 0 && by < 4 && bx === 3 + by) col = C[0];
          }
          if (ivy && fy > lip && fy - lip <= ivy) col = ((xw + fy) & 3) === 0 ? MOSS[3] : fy - lip === ivy ? MOSS[0] : (xw & 1) ? MOSS[1] : MOSS[2];
          p.p(xw, y0 + j, col);
        }
      }
    }
    if (!cliff && !S && (wx & 1) === 0) {      // spetsbågig blindnisch i murens framsida
      const ny = thin ? Y + 7 : Y + 4, nh = thin ? 7 : 10, D = '#07070d';
      p.r(X + 5, ny + 2, 6, nh - 2, D); p.r(X + 6, ny + 1, 4, 1, D); p.r(X + 7, ny, 2, 1, D);
      p.r(X + 11, ny + 2, 1, nh - 2, C[5]); p.p(X + 10, ny + 1, C[5]); p.p(X + 9, ny, C[5]); p.r(X + 4, ny + 2, 1, nh - 2, C[1]); p.p(X + 5, ny + 1, C[1]); p.p(X + 6, ny, C[1]);
      p.r(X + 4, ny + nh, 8, 1, C[5]); p.r(X + 8, ny + 2, 1, nh - 2, C[1]);
    }
    if (!E) p.r(X + 15, y0, 1, fh - (f0 + fh >= 22 ? 2 : 0), C[5]);
    if (!Wn) p.r(X, y0 + (lip === f0 ? 2 : 0), 2, fh - (lip === f0 ? 2 : 0), C[0]);
  }
  // 4. skugga under framsidor (på marken nedanför) och i lä väster om höga block
  for (let ty = -1; ty <= CHUNK; ty++) for (let tx = -1; tx <= CHUNK; tx++) {
    const wx = cx * CHUNK + tx, wy = cy * CHUNK + ty, t = World.get(wx, wy), up = World.get(wx, wy - 1);
    if (HARD(t)) continue;
    if (up === T.CLIFF || up === T.WALL) { g.fillStyle = 'rgba(3,4,10,0.55)'; g.fillRect(wx * TILE, wy * TILE, 16, 3); g.fillStyle = 'rgba(3,4,10,0.3)'; g.fillRect(wx * TILE, wy * TILE + 3, 16, 4); }
    const rt = World.get(wx + 1, wy);
    if (rt === T.CLIFF || rt === T.WALL) { g.fillStyle = 'rgba(3,4,10,0.38)'; g.fillRect(wx * TILE + 11, wy * TILE, 5, 16); }
  }
  g.restore();
  return c;
}
// Grannbitar byggs i förväg, en i taget mellan bildrutorna, så att världen inte hackar när den rullar in
const chunkQ = []; let chunkTimer = 0;
function pumpChunks() {
  chunkTimer = 0;
  while (chunkQ.length) { const [x, y] = chunkQ.shift(), k = x + y * 1000; if (Chunks.has(k)) continue; Chunks.set(k, buildChunk(x, y)); break; }
  if (chunkQ.length) chunkTimer = setTimeout(pumpChunks, 40);
}
function getChunk(cx, cy) {
  const k = cx + cy * 1000; let c = Chunks.get(k);
  if (!c) { c = buildChunk(cx, cy); Chunks.set(k, c); }
  if (!c.nb) {
    c.nb = true;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if ((dx || dy) && !Chunks.has(cx + dx + (cy + dy) * 1000)) chunkQ.push([cx + dx, cy + dy]);
    if (!chunkTimer && chunkQ.length) chunkTimer = setTimeout(pumpChunks, 40);
  }
  return c;
}

// ---------- föremål ----------
const LEAF = [['#0a1a10', '#143020', '#22492a', '#356a34'], ['#0d1c18', '#16342a', '#235240', '#377656'], ['#280e08', '#52200e', '#84340f', '#b85218'], ['#0b1c10', '#18321a', '#2a5022', '#44742c']];
const LEAFHI = ['#4c8a3e', '#4e9072', '#e07a2a', '#62923a'];
const BARK = ['#0d0806', '#231810', '#3a2a1c', '#56422c', '#74603c'], DEADB = ['#0c0a10', '#231f28', '#3c3640', '#5a5458', '#807870'];
const STN = ['#11121b', '#232737', '#343c4e', '#4a5668', '#6a7c88', '#98aaa8', '#c8d4c4'], BONE = ['#3a342c', '#6a614e', '#9c9276', '#cbc19e', '#efe8cc'];
const IRON = ['#040508', '#11141b', '#1d222c', '#2e3542', '#485262', '#72808f'], BRZ = ['#120a04', '#3a2408', '#6a4510', '#9a6c1c', '#c8963c', '#ffe08a'];
const BLOOD = ['#3c0610', '#780c14', '#b4182a', '#e8364a'], WAX = ['#6a614e', '#a89c7c', '#d8cfae', '#fff6d0'], IVY = ['#0f2a22', '#1c4a36', '#2e7050', '#52a070'];
const SLATE = ['#0c0c16', '#17182a', '#24263c', '#32364e', '#454a68', '#646c8a'], VERD = ['#14201e', '#243a34', '#38584c', '#548068', '#80aa8c', '#b4d4b0'];
const HE5 = GP.heath[5], HE6 = GP.heath[6];
const DEEP = '#07070d', ROPE = ['#4a3c26', '#6a5a3a', '#9a8a5a'];

function blob(p, cx, cy, r, ry, C) {      // lövklump i fyra toner, ljus uppe till höger
  p.ell(cx, cy, r, ry, C[0]);
  p.ell(cx + 1, cy - 1, r - 1, ry - 1, C[1]);
  p.ell(cx + Math.round(r * 0.3), cy - Math.round(ry * 0.35), Math.round(r * 0.55), Math.max(1, Math.round(ry * 0.5)), C[2]);
  p.p(cx + Math.round(r * 0.45), cy - Math.round(ry * 0.6), C[3]); p.p(cx + Math.round(r * 0.2), cy - Math.round(ry * 0.5), C[3]);
}
function branch(p, rng, x, y, ang, len, th, C, depth) {
  for (let i = 0; i < len; i++) {
    const t = Math.max(1, Math.round(th * (1 - i / len * 0.35)));
    const X = Math.round(x - t / 2), Y = Math.round(y);
    p.r(X, Y, t, 1, C[1]); if (t > 1) p.p(X + t - 1, Y, C[2]); if (t > 2) p.p(X, Y, C[0]);
    if (t > 3 && (i % 5) === 2) p.p(X + 1, Y, C[0]);
    x += Math.cos(ang); y += Math.sin(ang); ang += (rng() - 0.5) * 0.22;
  }
  if (depth <= 0 || th < 1) return [[x, y]];
  const tips = [], n = th > 3 ? 3 : 2;
  for (let k = 0; k < n; k++) {
    const a = ang + (k - (n - 1) / 2) * (0.75 + rng() * 0.35) + (rng() - 0.5) * 0.3;
    tips.push(...branch(p, rng, x, y, a, len * (0.58 + rng() * 0.2), th - 1.4, C, depth - 1));
  }
  return tips;
}
// Knotig gren: samlar segment som sedan ritas i tre pass (mörk undersida, mellanton, ljus kant uppe till höger)
function limb(seg, rng, x, y, ang, len, th, depth, bend) {
  for (let i = 0; i < len; i++) { seg.push([x, y, th * (1 - i / len * 0.38)]); x += Math.cos(ang); y += Math.sin(ang); ang += bend + (rng() - 0.5) * 0.34; }
  if (depth <= 0) return [[Math.round(x), Math.round(y)]];
  const tips = [];
  for (let k = 0; k < 2; k++) { const s = k ? 1 : -1, a = ang + s * (0.45 + rng() * 0.55); tips.push(...limb(seg, rng, x, y, a, len * (0.56 + rng() * 0.24), th * 0.6, depth - 1, s * 0.05 * rng())); }
  return tips;
}
function drawLimbs(p, seg, C) {
  const q = seg.map(s => { const t = Math.max(1, Math.round(s[2])); return [Math.round(s[0] - t / 2), Math.round(s[1] - t / 2), t]; });
  for (const [x, y, t] of q) p.r(x, y, t, t, t > 1 ? C[1] : C[2]);
  for (const [x, y, t] of q) if (t > 1) p.r(x + 1, y, t - 1, t - 1, C[2]);
  for (const [x, y, t] of q) if (t > 3) p.r(x + t - 1, y, 1, t - 2, C[3]);
}
// Stenblock i trekvartsvy: ljus ovansida (d rader), framsida (h rader) med ljus överkant, mörk vänsterkant och mörk fot
function slab(p, x, y, w, d, h, C, t) {
  t = t || 3;
  p.r(x, y, w, d, C[t + 2]); p.r(x, y, w, 1, C[Math.min(C.length - 1, t + 3)]);
  p.r(x, y + d, w, h, C[t]); p.r(x, y + d, w, 1, C[t + 1]); p.r(x, y + d, 2, h, C[t - 1]); p.r(x + w - 1, y + d, 1, h, C[t + 1]); p.r(x, y + d + h - 1, w, 1, C[t - 2]);
}
function ashC(C, i, j, w, seed, t) {
  const r = (j / 5) | 0, by = j % 5, sx = i + ((r & 1) ? 5 : 0) + (seed % 7), bx = sx % 10, id = hash2((sx / 10) | 0, r, 200 + seed), tone = id > 0.72 ? t + 1 : id < 0.24 ? t - 1 : t;
  return by === 4 || bx === 9 ? C[t - 2] : i < 2 ? C[tone - 1] : i === w - 1 ? C[tone + 2] : by === 0 || bx === 8 ? C[tone + 1] : C[tone];
}
function ashlar(p, x, y, w, h, C, seed, t) { t = t || 3; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) p.p(x + i, y + j, ashC(C, i, j, w, seed, t)); }
function mossOn(p, x, y, w, seed) {       // mossa som hänger ner från en kant
  for (let i = 0; i < w; i++) { const h = hash2(i, seed, 210); if (h < 0.4) continue; const len = 1 + (((h * 37) | 0) % 3); p.r(x + i, y, 1, len, MOSS[1]); p.p(x + i, y, h > 0.8 ? MOSS[3] : MOSS[2]); if (len > 2) p.p(x + i, y + len - 1, MOSS[0]); }
}
function ivy(p, x, y, len, seed) {        // murgröna som klättrar uppåt från (x, y)
  let cx = x;
  for (let j = 0; j < len; j++) {
    const h = hash2(j, seed, 211); if (j % 3 === 2) cx += h < 0.4 ? -1 : h > 0.6 ? 1 : 0;
    p.p(cx, y - j, IVY[0]);
    if (j % 2 === 0) { const s = (j % 4 === 0) ? -1 : 1; p.p(cx + s, y - j, IVY[2]); p.p(cx + s, y - j - 1, h > 0.5 ? IVY[3] : IVY[1]); if (h > 0.7) p.p(cx + s * 2, y - j, IVY[1]); }
  }
}
function candle(p, x, y, h, lit) {        // vaxljus, två pixlar brett, foten på rad y; ger lågans plats
  p.r(x, y - h + 1, 2, h, WAX[2]); p.r(x, y - h + 1, 1, h, WAX[1]); p.p(x + 1, y - h + 1, WAX[3]); p.p(x - 1, y, WAX[1]); p.p(x + 2, y - 1, WAX[2]);
  if (!lit) p.p(x, y - h, '#1a140c');
  return [x, y - h];
}
// Ljussätter en enfärgad form: kant mot höger/uppåt blir ljus, kant mot vänster/nedåt mörk
function bevel(p, w, h, mid, hi, lo) {
  const d = p.g.getImageData(0, 0, w, h).data, m = hexRGB(mid), is = (x, y) => x >= 0 && y >= 0 && x < w && y < h && d[(y * w + x) * 4 + 3] > 0;
  const own = (x, y) => { const i = (y * w + x) * 4; return d[i + 3] > 0 && d[i] === m[0] && d[i + 1] === m[1] && d[i + 2] === m[2]; };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { if (!own(x, y)) continue; if (!is(x + 1, y) || !is(x, y - 1)) p.p(x, y, hi); else if (!is(x - 1, y) || !is(x, y + 1)) p.p(x, y, lo); }
}
const SKULL = ['.cddd.', 'cdddde', 'ckddke', 'cdkdde', '.cdde.', '.bcbc.'];
function skull(p, x, y, C) { C = C || BONE; p.grid(x, y, SKULL, { b: C[1], c: C[2], d: C[3], e: C[4], k: '#0a0408' }); }

const ROCKS = [['...bccde....', '..bcccddee..', '.bcccbdddde.', 'bbccbbcdddd.', 'bbcbbccccdd.', 'abbbbbccccc.', '.aabbbbbbb..', '...aaaaa....'], ['.....bccdde.....', '...bbcccdddee...', '..bccccbddddde..', '.bbccccbcdddde..', '.bcccbbbccdddd..', 'bbccbbccccccdd..', 'bbcbbcccccccccd.', 'abbbbbbcccccccc.', 'aabbbbbbbbcccb..', '.aaaabbbbbbbb...', '...aaaaaaaa.....'], ['......bcccdd........', '....bbccccddde......', '...bcccccdddddee....', '..bccccccdddddde....', '.bbcccccbddddddee...', '.bccccccbcdddddde...', 'bbcccccbbccdddddd...', 'bcccccbbcccccdddd...', 'bbccccbccccccccdd...', 'abbcccbcccccccccd...', 'aabbbbbbccccccccc...', '.aaabbbbbbbccccb....', '..aaaaabbbbbbbb.....', '....aaaaaaaaa.......']];
const OBJ_ART = {
  tree(o) {
    // stort träd med krona i klumpar: mörk undersida nere till vänster, ljusa toppar uppe till höger
    return { c: sprite('tree' + o.v, 68, 88, p => {
      const rng = mkRng(700 + o.v * 13), C = LEAF[o.v % 4], HI = LEAFHI[o.v % 4];
      p.r(30, 80, 8, 2, BARK[1]); p.r(27, 82, 14, 1, BARK[1]); p.r(25, 83, 5, 1, BARK[0]); p.r(38, 83, 5, 1, BARK[1]); p.p(40, 82, BARK[2]);
      branch(p, rng, 34, 81, -Math.PI / 2 + (rng() - 0.5) * 0.16, 30, 6.4, BARK, 1);
      for (let y = 52; y < 80; y += 5) { p.p(32 + ((rng() * 3) | 0), y, BARK[0]); p.p(36, y + 2, BARK[3]); }
      const bl = [];
      for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283 + rng() * 0.3, rr = 0.75 + rng() * 0.35; bl.push([34 + Math.cos(a) * 19 * rr, 30 + Math.sin(a) * 15 * rr, 8 + rng() * 4]); }
      for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 + rng(), rr = 0.3 + rng() * 0.3; bl.push([34 + Math.cos(a) * 19 * rr, 28 + Math.sin(a) * 15 * rr, 9 + rng() * 4]); }
      bl.push([35, 20, 11]);
      // bakre klumpar först (nere till vänster), ljusa sist
      bl.sort((a, b) => (a[0] - a[1]) - (b[0] - b[1]));
      for (const b of bl) {
        const lit = (b[0] - 34) / 19 - (b[1] - 30) / 15;     // -2 mörkast, +2 ljusast
        const pal = lit < -0.5 ? [C[0], C[0], C[1], C[1]] : lit > 0.75 ? [C[1], C[2], C[3], HI] : C;
        blob(p, Math.round(b[0]), Math.round(b[1]), Math.round(b[2]), Math.round(b[2] * 0.82), pal);
      }
      // lövflikar: mörka hack och ljusa blad
      for (let i = 0; i < 70; i++) { const x = 8 + ((rng() * 52) | 0), y = 6 + ((rng() * 44) | 0); const d = p.g.getImageData(x, y, 1, 1).data; if (!d[3]) continue; const up = (x - 34) / 19 - (y - 30) / 15; if (up > 0.2) { p.p(x, y, C[3]); if (rng() > 0.6) p.p(x + 1, y - 1, HI); } else { p.p(x, y, C[0]); p.p(x + 1, y, C[0]); } }
      // hängande flikar i kronans nederkant
      for (let i = 0; i < 9; i++) { const x = 16 + ((rng() * 36) | 0); for (let y = 52; y > 30; y--) { if (p.g.getImageData(x, y, 1, 1).data[3]) { p.r(x, y + 1, 1, 1 + ((rng() * 3) | 0), C[1]); break; } } }
      // rötter som griper om marken
      p.r(28, 81, 12, 2, BARK[1]); p.r(25, 83, 7, 1, BARK[1]); p.r(22, 84, 5, 1, BARK[0]); p.r(37, 83, 7, 1, BARK[2]); p.r(42, 84, 4, 1, BARK[1]); p.r(32, 83, 4, 2, BARK[1]); p.p(39, 82, BARK[3]); p.p(43, 83, BARK[3]);
    }), ax: 34, ay: 84, sh: 17, sway: 50 };
  },
  deadtree(o) {
    // knotigt, dött träd: tjock stam, rötter, klolika kvistar; några bär något i grenarna
    const v = o.v & 3, eyes = v === 3 && o.id % 3 === 0;
    return { c: sprite('dtree' + v + (eyes ? 'e' : ''), 76, 80, p => {
      const rng = mkRng(911 + v * 37), seg = [], C = DEADB;
      const lean = (rng() - 0.5) * 0.3;
      for (const [dx, a, l] of [[-3, 2.5, 8], [3, 0.6, 9], [-1, 2.0, 5], [2, 1.1, 6]]) limb(seg, rng, 38 + dx, 71, a, l, 3.2, 0, a > 1.57 ? 0.07 : -0.07);
      const tips = limb(seg, rng, 38, 73, -Math.PI / 2 + lean, 24 + v * 2, 8.4, 3, -lean * 0.05);
      drawLimbs(p, seg, C);
      // barkfåror och ljus kant på stammen
      for (let y = 54; y < 73; y += 3) { const x = 35 + ((rng() * 5) | 0); p.r(x, y, 1, 2, C[0]); } for (let y = 56; y < 72; y += 5) p.p(41, y, C[4]);
      if (v === 0 || v === 3) { p.r(36, 60, 3, 5, DEEP); p.p(37, 59, DEEP); p.r(35, 60, 1, 5, C[3]); p.r(36, 65, 3, 1, C[3]); }       // hål i stammen
      if (eyes) { p.p(36, 61, '#3fd0c0'); p.p(38, 61, '#3fd0c0'); }                                                                         // något ser på dig
      if (v === 2) for (const [x, y] of [[42, 64], [33, 59], [42, 55]]) { p.r(x, y, 3, 1, '#e07a2a'); p.r(x, y + 1, 3, 1, '#84340f'); p.p(x + 1, y - 1, '#ffb85a'); }   // tickor
      const hang = tips.filter(t => t[1] < 46 && t[1] > 8 && Math.abs(t[0] - 38) > 7).sort((a, b) => b[1] - a[1]);
      if (v === 1 && hang[0]) { const [x, y] = hang[0]; for (let j = 0; j < 12; j++) p.p(x, y + j, ROPE[1 + (j & 1)]); p.r(x - 2, y + 12, 5, 1, ROPE[2]); p.r(x - 2, y + 13, 1, 4, ROPE[1]); p.r(x + 2, y + 13, 1, 4, ROPE[1]); p.r(x - 1, y + 17, 3, 1, ROPE[1]); p.p(x, y + 11, ROPE[0]); }   // snara
      if (v === 2) hang.slice(0, 3).forEach(([x, y], k) => { const l = 6 + k * 3; for (let j = 0; j < l; j++) p.p(x, y + j, ROPE[1]); if (k === 1) skull(p, x - 3, y + l); else { p.r(x - 1, y + l, 3, 1, BONE[3]); p.p(x, y + l + 1, BONE[2]); p.p(x - 1, y + l + 2, BONE[3]); p.p(x + 1, y + l + 2, BONE[3]); } });   // benamuletter
      if (v === 0) { p.r(37, 75, 3, 1, MOSS[1]); p.p(33, 76, MOSS[2]); }
    }), ax: 38, ay: 75, sh: 10 };
  },
  rock(o) {
    // kantigt block i fasetter: ljus sida uppe till höger, mossa i lä
    const R = ROCKS[o.v % 3], w = R[0].length, h = R.length;
    return { c: sprite('rock' + o.v, w + 4, h + 4, p => {
      p.grid(2, 2, R, { a: STN[1], b: STN[2], c: STN[3], d: STN[4], e: STN[5] });
      p.r(3, h - 1, 3, 1, MOSS[1]); p.p(4, h - 2, MOSS[2]); p.p(2, h, MOSS[1]); p.r(5, h, 3, 1, MOSS[1]); p.p(6, h - 1, MOSS[3]);
      if (o.v % 3 === 2) { p.r(8, 3, 4, 1, MOSS[1]); p.r(9, 2, 2, 1, MOSS[2]); p.p(10, 2, MOSS[3]); p.p(13, 8, STN[1]); p.p(14, 9, STN[1]); }
      if (o.v % 3 === 1) { p.p(9, 6, STN[1]); p.p(10, 7, STN[1]); p.p(10, 8, STN[1]); }
    }), ax: (w >> 1) + 2, ay: h + 1, sh: (w >> 1) + 1 };
  },
  bush(o) {
    return { c: sprite('bush' + o.v, 30, 22, p => {
      const C = LEAF[o.v === 2 ? 2 : 1], HI = LEAFHI[o.v === 2 ? 2 : 1];
      blob(p, 8, 14, 6, 5, [C[0], C[0], C[1], C[1]]); blob(p, 21, 14, 6, 5, C); blob(p, 14, 10, 8, 7, C); blob(p, 19, 8, 5, 4, [C[1], C[2], C[3], HI]);
      p.p(11, 6, C[3]); p.p(16, 5, HI); p.p(22, 11, C[3]); p.p(6, 12, C[0]); p.p(12, 15, C[0]); p.p(17, 14, C[0]);
      if (o.v === 0) { for (const [x, y] of [[9, 11], [15, 13], [20, 9], [23, 15]]) { p.p(x, y, BLOOD[2]); p.p(x, y + 1, BLOOD[1]); } p.p(20, 8, '#ff6a5a'); }
      if (o.v === 1) for (const [x, y] of [[10, 9], [17, 7], [22, 12], [13, 13]]) { p.p(x, y, '#efe8cc'); p.p(x + 1, y, '#cbc19e'); }
    }), ax: 14, ay: 19, sh: 11 };
  },
  bones(o) {
    return { c: sprite('bones' + o.v, 20, 12, p => {
      if (o.v) {      // bröstkorg med skalle
        p.r(2, 7, 10, 1, BONE[2]); for (let i = 0; i < 4; i++) { p.r(3 + i * 2, 3, 1, 4, BONE[3]); p.p(3 + i * 2, 2, BONE[4]); p.p(3 + i * 2, 8, BONE[1]); } p.r(2, 3, 8, 1, BONE[1]);
        skull(p, 12, 3); p.p(1, 9, BONE[2]); p.p(11, 10, BONE[1]);
      } else {        // korslagda ben
        p.line(2, 8, 12, 3, BONE[2]); p.line(3, 3, 13, 9, BONE[3]); p.r(1, 7, 2, 2, BONE[3]); p.p(1, 9, BONE[2]); p.r(12, 2, 2, 2, BONE[4]); p.p(14, 3, BONE[3]); p.r(2, 2, 2, 2, BONE[3]); p.r(13, 9, 2, 2, BONE[3]); p.p(15, 9, BONE[2]);
        p.r(16, 6, 3, 1, BONE[2]); p.p(17, 5, BONE[3]);
      }
    }), ax: 10, ay: 9, flat: true };
  },
  reeds() {
    // kaveldun i en tuva
    return { c: sprite('reeds', 20, 26, p => {
      const G = ['#143428', '#1e5038', '#34784c', '#5aa468'];
      for (const [x, y, lean] of [[3, 9, -1], [6, 4, 0], [9, 7, 0], [12, 2, 0], [15, 6, 1], [17, 11, 1]]) {
        for (let j = y; j < 23; j++) p.p(x + (j < y + 5 ? lean : 0), j, (j & 3) === 0 ? G[1] : G[2]);
        const hx = x + lean; p.r(hx, y - 1, 2, 5, '#40301c'); p.r(hx + 1, y - 1, 1, 4, '#7c603c'); p.p(hx, y - 2, G[3]); p.p(hx, y - 3, G[2]);
      }
      for (const [x, y, s] of [[4, 14, -1], [8, 12, 1], [11, 15, -1], [14, 13, 1], [7, 17, -1]]) { p.line(x, 22, x + s * 3, y, G[1]); p.p(x + s * 3, y, G[3]); p.p(x + s * 4, y - 1, G[2]); }
      p.r(2, 22, 16, 1, G[0]); p.r(4, 23, 12, 1, '#0b1d24');
    }), ax: 10, ay: 22, flat: true };
  },
  grave(o) {
    const v = o.v % 3;
    return { c: sprite('grave' + v, 24, 32, p => {
      const C = STN;
      if (v === 0) {          // spetsbågig häll med fyrpass och inskrift
        [[10, 13], [9, 14], [8, 15], [7, 16]].forEach(([a, b], j) => p.r(a, 5 + j, b - a + 1, 1, C[3])); p.r(7, 9, 10, 15, C[3]);
        bevel(p, 24, 32, C[3], C[5], C[2]); p.r(15, 9, 2, 15, C[5]); p.r(15, 10, 1, 14, C[4]);
        p.r(10, 9, 4, 4, C[1]); p.r(11, 10, 2, 2, C[4]); p.p(10, 9, C[3]); p.p(13, 9, C[3]); p.p(10, 12, C[3]); p.p(13, 12, C[3]);
        p.r(9, 15, 5, 1, C[1]); p.r(9, 17, 4, 1, C[1]); p.r(10, 19, 4, 1, C[1]); p.r(9, 21, 3, 1, C[1]);
        p.p(14, 13, C[1]); p.p(13, 14, C[1]);
        mossOn(p, 7, 9, 4, 3); p.p(8, 7, MOSS[2]); p.p(9, 6, MOSS[1]);
      } else if (v === 1) {   // ringkors på hög fot
        for (let y = 2; y < 16; y++) for (let x = 4; x < 20; x++) { const d2 = (x - 11.5) * (x - 11.5) + (y - 8.5) * (y - 8.5); if (d2 > 14 && d2 < 34) p.p(x, y, C[3]); }
        p.r(10, 1, 4, 23, C[3]); p.r(4, 7, 16, 4, C[3]);
        bevel(p, 24, 32, C[3], C[5], C[2]); p.r(11, 8, 2, 2, C[1]); p.p(12, 8, C[5]); p.r(11, 14, 1, 8, C[2]); p.r(12, 3, 1, 3, C[4]); p.r(16, 8, 2, 1, C[4]);
        p.r(11, 17, 2, 1, C[1]); p.r(11, 19, 2, 1, C[1]); p.p(5, 7, MOSS[2]); p.r(4, 8, 2, 1, MOSS[1]); p.p(10, 2, MOSS[2]);
      } else {                // knäckt häll som lutar, krönet ligger i gräset
        p.r(7, 14, 10, 10, C[3]); p.r(7, 13, 7, 1, C[3]); p.r(7, 12, 4, 1, C[3]); p.r(7, 11, 2, 1, C[3]);
        bevel(p, 24, 32, C[3], C[5], C[2]); p.r(15, 15, 2, 9, C[4]); p.r(16, 14, 1, 10, C[5]);
        p.line(9, 14, 13, 19, C[1]); p.p(13, 20, C[1]); p.r(9, 21, 4, 1, C[1]);
        p.r(1, 23, 6, 4, C[3]); p.r(2, 22, 4, 1, C[5]); p.r(1, 23, 6, 1, C[4]); p.r(1, 26, 6, 1, C[1]); p.p(1, 23, C[2]);
        skull(p, 17, 22); mossOn(p, 7, 14, 6, 9); p.p(8, 11, MOSS[2]);
      }
      slab(p, 4, 23, 16, 1, 4, C, 3);
      if (v === 2) { p.r(1, 23, 5, 4, C[3]); p.r(2, 22, 4, 1, C[5]); p.r(1, 23, 5, 1, C[4]); p.r(1, 26, 5, 1, C[1]); skull(p, 17, 22); }
      p.r(4, 26, 3, 1, MOSS[1]); p.p(5, 25, MOSS[2]); p.p(18, 26, MOSS[1]); p.p(9, 27, MOSS[2]);
      if (v === 0) { p.p(17, 26, HE5); p.p(18, 25, HE6); p.p(19, 26, HE5); p.p(18, 27, GP.grass[4]); }
    }), ax: 12, ay: 27, sh: 7 };
  },
  cross(o) {
    const v = o.v % 3;
    return { c: sprite('cross' + v, 20, 34, p => {
      if (v === 0) {          // träkors med litet tak och torkad krans
        p.r(9, 5, 2, 25, BARK[2]); p.r(10, 5, 1, 25, BARK[3]); p.r(4, 12, 12, 2, BARK[2]); p.r(4, 12, 12, 1, BARK[4]); p.p(4, 13, BARK[1]); p.p(15, 12, BARK[4]);
        p.line(9, 2, 3, 8, BARK[1]); p.line(9, 3, 4, 8, BARK[2]); p.line(10, 2, 16, 8, BARK[4]); p.line(10, 3, 15, 8, BARK[3]); p.p(9, 1, BARK[3]); p.p(10, 1, BARK[4]);
        for (const [x, y, c] of [[8, 14, ROPE[1]], [7, 15, HE5], [7, 16, ROPE[1]], [8, 17, HE6], [9, 18, ROPE[1]], [10, 18, HE5], [11, 17, ROPE[2]], [12, 16, HE5], [12, 15, ROPE[1]], [11, 14, HE6]]) p.p(x, y, c);
        p.r(9, 22, 2, 1, BARK[0]); p.p(9, 26, BARK[0]);
      } else if (v === 1) {   // smideskors med treklöver och slingor
        p.r(9, 4, 2, 26, IRON[3]); p.r(10, 4, 1, 26, IRON[5]); p.r(3, 11, 14, 2, IRON[3]); p.r(3, 11, 14, 1, IRON[5]);
        for (const [x, y] of [[9, 2], [1, 11], [17, 11]]) { p.r(x, y, 2, 2, IRON[4]); p.p(x + 1, y, IRON[5]); } p.r(8, 3, 4, 1, IRON[4]); p.r(2, 10, 1, 4, IRON[4]); p.r(17, 10, 1, 4, IRON[4]);
        for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const x = sx < 0 ? 8 : 11, y = sy < 0 ? 10 : 13; p.p(x, y, IRON[4]); p.p(x + sx, y + sy, IRON[4]); p.p(x + sx * 2, y + sy, IRON[3]); p.p(x + sx, y + sy * 2, IRON[3]); p.p(x + sx * 3, y, IRON[4]); p.p(x, y + sy * 3, IRON[4]); }
        p.r(9, 11, 2, 2, BRZ[4]); p.p(10, 11, BRZ[5]); p.r(9, 20, 2, 1, IRON[1]);
      } else {                // lutande järnkors med en blodröd trasa
        p.line(8, 30, 11, 4, IRON[3]); p.line(9, 30, 12, 4, IRON[5]); p.line(4, 13, 16, 10, IRON[3]); p.line(4, 12, 16, 9, IRON[5]); p.r(11, 3, 2, 2, IRON[4]);
        for (let j = 0; j < 9; j++) { const w = j < 6 ? 3 : j < 8 ? 2 : 1, x = 5 + (j > 3 ? 1 : 0); p.r(x, 14 + j, w, 1, BLOOD[1]); p.p(x + w - 1, 14 + j, BLOOD[2]); if (j === 2 || j === 5) p.p(x, 14 + j, BLOOD[0]); }
      }
      p.r(6, 29, 8, 2, STN[3]); p.r(6, 29, 8, 1, STN[5]); p.r(6, 30, 2, 1, STN[2]); p.p(13, 30, STN[4]); p.r(6, 31, 8, 1, STN[1]); p.p(7, 28, MOSS[2]); p.p(12, 28, MOSS[1]);
    }), ax: 10, ay: 31, sh: 5 };
  },
  statue() {
    // den gråtande ängeln: huvklädd gestalt med fällda vingar på en sockel, blodtårar, offerljus vid foten
    return { c: sprite('statue', 40, 72, p => {
      const C = STN, X0 = 8, Y0 = 2;
      // sockel
      slab(p, 8, 60, 24, 2, 5, C, 3); p.r(13, 64, 1, 2, C[1]); p.r(21, 62, 1, 2, C[1]); p.r(27, 64, 1, 2, C[1]);
      p.r(10, 48, 20, 12, C[3]); p.r(10, 48, 2, 12, C[2]); p.r(29, 48, 1, 12, C[5]); p.r(13, 50, 14, 7, C[1]); p.r(14, 51, 13, 6, C[2]); p.r(16, 52, 8, 1, C[1]); p.r(15, 54, 10, 1, C[1]); p.r(17, 55, 6, 1, C[1]); p.r(10, 59, 20, 1, C[2]);
      p.r(8, 43, 24, 2, C[5]); p.r(8, 43, 24, 1, C[6]); p.r(8, 45, 24, 1, C[5]); p.r(8, 46, 24, 1, C[4]); p.r(9, 47, 22, 1, C[1]); p.r(8, 45, 2, 2, C[3]);
      // vingar: vänster i skugga, höger i ljus, fjädrar i bågar
      const WING = [[4, 5], [3, 6], [2, 6], [1, 7], [1, 7], [0, 7], [0, 7], [0, 7], [0, 7], [0, 7], [0, 7], [0, 7], [0, 7], [0, 7], [0, 7], [0, 6], [1, 6], [1, 6], [1, 6], [1, 6], [1, 6], [2, 6], [2, 6], [2, 6], [2, 6], [3, 6], [3, 6], [3, 6], [4, 6], [4, 6], [5, 6]];
      WING.forEach(([a, b], r) => { for (let c = a; c <= b; c++) {
        const top = r === 0 || c < WING[r - 1][0], sc = (r % 5 === 4 && c % 3 !== 1) || (r % 5 === 0 && c % 3 === 1 && r > 0);
        p.p(X0 + c, Y0 + r, c === a ? C[1] : top ? C[4] : sc ? C[1] : c === b ? C[2] : C[3]);
        p.p(X0 + 23 - c, Y0 + r, c === a ? C[6] : top ? C[6] : sc ? C[3] : c === b ? C[3] : r < 14 ? C[5] : C[4]);
      } });
      // kåpa
      for (let r = 12; r <= 41; r++) { const a = r < 21 ? 7 : r < 37 ? 6 : 5, b = 24 - a; for (let c = a; c <= b; c++) {
        let t = c <= 8 ? 3 : c <= 14 ? 4 : 5; if (c === a) t = 2; else if (c === b) t = 6;
        if ((c === 9 && r > 21) || (c === 12 && r > 24) || (c === 15 && r > 19 && r < 39) || (c === 17 && r > 29)) t = c < 14 ? 2 : 3;
        else if (c === 13 && r > 25 && r < 41) t = 5;
        if (r === 41) t = Math.max(1, t - 2);
        p.p(X0 + c, Y0 + r, C[t]);
      } }
      p.r(X0 + 8, Y0 + 11, 9, 1, C[4]); p.r(X0 + 14, Y0 + 11, 3, 1, C[5]);
      // ärmar, underarmar, knäppta händer
      p.r(X0 + 7, Y0 + 13, 3, 9, C[3]); p.r(X0 + 7, Y0 + 13, 1, 9, C[2]); p.r(X0 + 15, Y0 + 13, 3, 9, C[5]); p.r(X0 + 17, Y0 + 13, 1, 9, C[6]); p.r(X0 + 15, Y0 + 13, 1, 9, C[4]);
      p.r(X0 + 8, Y0 + 20, 3, 3, C[3]); p.r(X0 + 9, Y0 + 23, 2, 2, C[2]); p.p(X0 + 9, Y0 + 25, C[2]); p.r(X0 + 14, Y0 + 20, 3, 3, C[5]); p.r(X0 + 14, Y0 + 23, 2, 2, C[4]); p.p(X0 + 15, Y0 + 25, C[4]);
      p.r(X0 + 9, Y0 + 17, 7, 3, C[4]); p.r(X0 + 9, Y0 + 19, 7, 1, C[2]); p.r(X0 + 13, Y0 + 17, 3, 2, C[5]); p.r(X0 + 10, Y0 + 20, 5, 1, C[1]);
      p.r(X0 + 11, Y0 + 14, 3, 4, C[5]); p.p(X0 + 12, Y0 + 13, C[6]); p.r(X0 + 12, Y0 + 15, 1, 3, C[3]); p.p(X0 + 13, Y0 + 14, C[6]);
      // huva och ansikte
      p.grid(X0 + 8, Y0 + 2, ['...333...', '..34455..', '.3445556.', '.34kkk56.', '.3kfffk6.', '.3kefek5.', '.3krfrk5.', '.34rfr45.', '..34f45..', '...345...'], { 3: C[3], 4: C[4], 5: C[5], 6: C[6], k: DEEP, f: C[5], e: DEEP, r: BLOOD[3] });
      p.p(X0 + 11, Y0 + 9, BLOOD[2]); p.p(X0 + 13, Y0 + 9, BLOOD[2]);
      // blodtårar som droppar över händerna och ner på sockeln
      p.p(X0 + 11, Y0 + 11, BLOOD[1]); p.p(X0 + 13, Y0 + 12, BLOOD[1]); p.p(X0 + 12, Y0 + 15, BLOOD[2]); p.p(X0 + 12, Y0 + 16, BLOOD[1]); p.p(X0 + 12, Y0 + 21, BLOOD[1]); p.p(X0 + 12, Y0 + 23, BLOOD[2]); p.p(X0 + 12, Y0 + 24, BLOOD[1]); p.p(X0 + 12, Y0 + 31, BLOOD[1]);
      p.r(19, 43, 3, 1, BLOOD[2]); p.p(20, 44, BLOOD[1]); p.r(20, 45, 1, 3, BLOOD[1]); p.p(20, 46, BLOOD[2]);
      // mossa, murgröna, lavar
      p.r(X0 + 3, Y0, 3, 1, MOSS[2]); p.p(X0 + 2, Y0 + 2, MOSS[1]); p.p(X0 + 4, Y0 + 1, MOSS[3]); p.p(X0 + 7, Y0 + 12, MOSS[2]); p.p(X0 + 8, Y0 + 12, MOSS[1]); p.p(X0 + 19, Y0 + 1, MOSS[2]);
      ivy(p, 11, 59, 14, 4); ivy(p, 9, 66, 7, 6); mossOn(p, 8, 45, 6, 5); mossOn(p, 24, 62, 6, 2);
      // offerljus och blommor på foten
      candle(p, 11, 61, 5, true); candle(p, 28, 61, 3, true); p.p(15, 61, BLOOD[2]); p.p(16, 60, BLOOD[3]); p.p(17, 61, BLOOD[2]); p.p(16, 61, GP.grass[4]);
    }), ax: 20, ay: 66, sh: 13, flames: [[-9, -10], [8, -8]] };
  },
  pillar(o) {
    // knippepelare ur kapellets valv: hel med kapitäl och valvanfang, bruten, eller bara en stubbe
    const v = o.v % 3;
    return { c: sprite('pillar' + v, 26, 76, p => {
      const C = STN, top = [18, 44, 53][v], COL = [1, 2, 3, 2, 4, 4, 5, 3];
      slab(p, 5, 63, 16, 2, 6, C, 3); p.g.clearRect(5, 70, 1, 1); p.r(9, 66, 1, 3, C[1]); p.r(16, 67, 1, 3, C[1]);
      p.r(8, 60, 10, 1, C[4]); p.r(7, 61, 12, 2, C[3]); p.r(7, 62, 12, 1, C[1]); p.r(16, 60, 2, 1, C[5]); p.r(17, 61, 2, 1, C[5]); p.r(7, 61, 2, 1, C[2]);
      for (let y = top; y < 60; y++) for (let i = 0; i < 8; i++) p.p(9 + i, y, C[COL[i]]);
      for (let y = 59 - 11; y > top + 2; y -= 11) { p.r(9, y, 8, 1, C[1]); p.r(11, y + 1, 5, 1, C[5]); }
      if (v === 0) {
        p.r(8, 40, 10, 1, C[5]); p.r(8, 41, 10, 1, C[2]); p.r(8, 40, 2, 1, C[3]);
        // kapitäl med bladverk, täckplatta och två brutna valvribbor
        p.r(8, 17, 10, 1, C[4]); [[7, 18], [7, 18], [6, 19], [6, 19], [5, 20]].forEach(([a, b], k) => { const y = 16 - k; for (let x = a; x <= b; x++) p.p(x, y, x <= a + 1 ? C[2] : x >= b - 1 ? C[5] : (x % 3 === 0 ? C[2] : k > 2 && x % 3 === 1 ? C[5] : C[3])); });
        p.r(4, 9, 18, 3, C[4]); p.r(4, 11, 18, 1, C[2]); p.r(4, 9, 2, 2, C[3]); p.r(21, 9, 1, 2, C[5]); p.r(4, 7, 18, 2, C[5]); p.r(4, 7, 18, 1, C[6]);
        for (const [x, y] of [[6, 4], [3, 1]]) { p.r(x, y, 4, 3, C[3]); p.r(x, y, 4, 1, C[5]); p.r(x, y, 1, 3, C[2]); } p.g.clearRect(3, 1, 1, 1);
        for (const [x, y] of [[15, 4], [18, 1]]) { p.r(x, y, 4, 3, C[4]); p.r(x, y, 4, 1, C[6]); p.r(x + 3, y, 1, 3, C[5]); } p.r(21, 0, 3, 1, C[5]); p.g.clearRect(21, 3, 1, 1);
        ivy(p, 9, 62, 30, 11); ivy(p, 16, 40, 12, 13); mossOn(p, 4, 9, 5, 8);
      } else {
        // brottytan: taggig, med ljus ovansida
        p.g.clearRect(9, top, 3, 2); p.g.clearRect(12, top, 1, 1); p.g.clearRect(16, top, 1, 3); p.g.clearRect(15, top, 1, 1);
        p.r(12, top + 1, 3, 1, C[6]); p.r(9, top + 2, 3, 1, C[6]); p.p(13, top, C[6]); p.p(14, top, C[6]); p.p(15, top + 1, C[6]); p.p(16, top + 3, C[6]); p.r(10, top + 3, 2, 1, C[5]);
        p.line(12, top + 2, 13, top + 7, C[1]);
        if (v === 1) { ivy(p, 16, 62, 16, 21); mossOn(p, 9, top + 3, 4, 7); }
        else { p.r(19, 67, 5, 4, C[3]); p.r(19, 66, 5, 1, C[5]); p.r(19, 67, 5, 1, C[4]); p.r(23, 67, 1, 4, C[4]); p.r(19, 70, 5, 1, C[1]); p.r(20, 68, 1, 2, C[1]); mossOn(p, 9, top + 3, 6, 4); p.r(2, 70, 3, 1, C[4]); p.p(3, 69, C[5]); }
      }
      p.r(5, 68, 3, 2, MOSS[1]); p.p(6, 67, MOSS[2]); p.p(19, 69, MOSS[1]);
    }), ax: 13, ay: 70, sh: 9 };
  },
  altar() {
    // stenaltare med blindbågar, blodröd duk med guldring, mässingsstakar, kalk och offerljus
    return { c: sprite('altar', 40, 44, p => {
      const C = STN;
      slab(p, 4, 35, 32, 2, 4, C, 3); p.r(12, 38, 1, 2, C[1]); p.r(24, 38, 1, 2, C[1]); p.r(31, 38, 1, 2, C[1]);
      p.r(7, 24, 26, 12, C[3]); p.r(7, 24, 2, 12, C[2]); p.r(32, 24, 1, 12, C[5]); p.r(7, 34, 26, 1, C[4]); p.r(7, 35, 26, 1, C[1]); p.r(7, 24, 26, 1, C[1]);
      for (const x of [9, 25]) { p.r(x, 28, 6, 6, DEEP); p.r(x + 1, 27, 4, 1, DEEP); p.r(x + 2, 26, 2, 1, DEEP); p.r(x + 5, 28, 1, 6, C[5]); p.p(x + 4, 27, C[5]); p.p(x + 3, 26, C[5]); p.r(x + 2, 29, 2, 5, C[1]); p.p(x + 2, 28, C[1]); }
      slab(p, 5, 19, 30, 3, 2, C, 4); p.r(5, 23, 30, 1, C[2]);
      // duken
      p.r(15, 19, 10, 3, BLOOD[2]); p.r(15, 19, 10, 1, BLOOD[3]); p.r(15, 19, 1, 3, BLOOD[1]);
      for (let j = 0; j < 12; j++) { const ins = j < 8 ? 0 : j - 7, x = 15 + ins, w = 10 - ins * 2; if (w <= 0) break; p.r(x, 22 + j, w, 1, BLOOD[1]); p.r(x + w - 2, 22 + j, 2, 1, BLOOD[2]); p.p(x, 22 + j, BLOOD[0]); if (j >= 7) { p.p(x, 22 + j, BRZ[4]); p.p(x + w - 1, 22 + j, BRZ[5]); } }
      p.r(15, 22, 10, 1, BLOOD[0]); p.r(18, 24, 4, 1, BRZ[4]); p.r(18, 27, 4, 1, BRZ[3]); p.r(17, 25, 1, 2, BRZ[3]); p.r(22, 25, 1, 2, BRZ[5]); p.r(19, 25, 2, 2, BLOOD[3]);
      // mässingsstakar
      for (const [x, h] of [[9, 5], [29, 3]]) { p.r(x - 1, 20, 4, 1, BRZ[2]); p.r(x, 19, 2, 1, BRZ[3]); p.r(x, 12, 2, 7, BRZ[3]); p.r(x + 1, 12, 1, 7, BRZ[5]); p.r(x - 1, 15, 4, 1, BRZ[4]); p.r(x - 1, 11, 4, 1, BRZ[4]); p.p(x + 2, 11, BRZ[5]); candle(p, x, 10, h, true); }
      // kalk, och låga offerljus med vaxrinn
      p.r(19, 14, 3, 2, BRZ[4]); p.p(21, 14, BRZ[5]); p.p(19, 15, BRZ[2]); p.r(20, 16, 1, 2, BRZ[3]); p.r(19, 18, 3, 1, BRZ[3]); p.p(21, 18, BRZ[5]);
      candle(p, 13, 19, 3, true); candle(p, 31, 36, 3, true); p.p(12, 21, WAX[2]); p.p(12, 22, WAX[1]);
      mossOn(p, 4, 37, 6, 6); p.p(33, 29, C[1]); p.p(32, 30, C[1]); p.p(32, 31, C[1]);
    }), ax: 20, ay: 40, sh: 17, flames: [[-11, -35], [9, -33], [-7, -24], [11, -7]] };
  },
  rune(o) {
    // rest runsten: fasetterad bautasten med en försänkt spegel där runan glöder
    const v = o.v % 3;
    return { c: sprite('rune' + v, 22, 40, p => {
      const C = STN, tilt = v - 1, PROF = [3, 5, 6, 7, 8, 8, 9, 9, 9, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 11, 11, 11, 11, 11, 12, 12];
      PROF.forEach((w, r) => { const y = 5 + r, x = 11 - (w >> 1) + Math.round(tilt * (29 - r) / 12) - (r < 4 ? 1 : 0);
        for (let i = 0; i < w; i++) p.p(x + i, y, i === 0 ? C[1] : i === 1 ? C[2] : i >= w - 1 ? C[5] : i >= w - 3 ? C[4] : C[3]);
        if (r < 2) p.r(x + 1, y, w - 1, 1, C[6]); else if (r < 4) p.r(x + w - 2, y, 2, 1, C[6]); });
      const rx = 11 + tilt;
      p.r(rx - 2, 19, 5, 10, C[2]); p.r(rx - 2, 19, 5, 1, C[1]); p.r(rx - 2, 19, 1, 10, C[1]);
      for (let i = 0; i < 3; i++) { p.p(rx - 2 + i * 2, 16, C[1]); p.p(rx - 1 + i * 2, 15, C[1]); p.p(rx - 2 + i * 2, 31, C[1]); }
      p.line(rx + 2 + tilt, 8, rx + 4 + tilt, 12, C[2]);
      p.r(5, 34, 12, 1, C[1]); p.r(4, 33, 3, 1, MOSS[1]); p.p(5, 32, MOSS[2]); p.p(16, 33, '#1a8a8a'); p.p(15, 34, '#3fd0c0'); p.p(7, 34, '#1a8a8a');
    }), ax: 11, ay: 35, sh: 7, rune: [o.v - 1, o.v] };
  },
  lantern() {
    // smidd lyktstolpe med krok; lyktan hänger i en ring
    return { c: sprite('lantern', 20, 46, p => {
      p.r(3, 39, 8, 1, STN[5]); p.r(3, 40, 8, 3, STN[3]); p.r(3, 40, 2, 3, STN[2]); p.r(10, 40, 1, 3, STN[4]); p.r(3, 42, 8, 1, STN[1]);
      p.r(6, 12, 2, 28, IRON[2]); p.r(7, 12, 1, 28, IRON[4]); p.r(5, 37, 4, 2, IRON[3]); p.p(8, 37, IRON[5]); p.r(5, 24, 4, 1, IRON[4]); p.r(5, 13, 4, 1, IRON[4]);
      for (const [x, y] of [[7, 11], [7, 10], [8, 9], [9, 8], [10, 7], [11, 7], [12, 7], [13, 7], [14, 8], [15, 9]]) { p.p(x, y, IRON[3]); p.p(x, y - 1, IRON[5]); }
      p.p(9, 11, IRON[3]); p.p(10, 10, IRON[3]); p.p(10, 11, IRON[4]); p.p(11, 12, IRON[3]); p.p(10, 13, IRON[3]); p.p(9, 13, IRON[4]);
      p.p(15, 10, IRON[4]); p.p(15, 11, IRON[5]); p.r(13, 12, 5, 1, IRON[4]); p.r(12, 13, 7, 1, IRON[3]); p.r(12, 13, 7, 1, IRON[3]); p.p(18, 13, IRON[5]);
      p.r(12, 14, 7, 8, IRON[1]); p.r(13, 15, 5, 6, '#84340f'); p.r(14, 16, 3, 5, '#e07a2a'); p.r(15, 18, 1, 3, '#ffe6a0'); p.r(15, 14, 1, 8, IRON[2]); p.g.fillStyle = '#e07a2a'; p.g.fillRect(15, 17, 1, 3);
      p.r(12, 22, 7, 1, IRON[4]); p.p(18, 22, IRON[5]); p.r(14, 23, 3, 1, IRON[2]); p.p(15, 24, IRON[4]);
      ivy(p, 5, 38, 9, 3); p.p(4, 39, MOSS[2]);
    }), ax: 7, ay: 42, sh: 5, flames: [[8, -22]], lamp: true };
  },
  sign() {
    // vägvisare med tre pekande brädor
    return { c: sprite('sign', 28, 36, p => {
      p.r(13, 5, 3, 27, BARK[2]); p.r(15, 5, 1, 27, BARK[4]); p.r(13, 5, 1, 27, BARK[1]); p.r(12, 3, 5, 2, BARK[3]); p.r(12, 3, 5, 1, BARK[4]); p.p(13, 14, BARK[0]); p.p(14, 26, BARK[0]);
      const board = (x, y, w, dir) => { p.r(x, y, w, 5, BARK[3]); p.r(x, y, w, 1, BARK[4]); p.r(x, y + 4, w, 1, BARK[1]); const tx = dir > 0 ? x + w : x - 2; p.r(tx, y + 1, 2, 3, BARK[3]); p.g.clearRect(dir > 0 ? tx + 1 : tx, y + 1, 1, 1); p.g.clearRect(dir > 0 ? tx + 1 : tx, y + 3, 1, 1); p.p(dir > 0 ? tx : tx + 1, y + 1, BARK[4]); for (let i = 2; i < w - 2; i += 3) p.r(x + i, y + 2, 2, 1, BARK[0]); p.p(14, y + 2, IRON[5]); };
      board(7, 7, 17, 1); board(4, 14, 17, -1); board(9, 21, 13, 1);
      p.r(7, 7, 3, 1, MOSS[1]); p.p(8, 6, MOSS[2]);
      p.r(10, 31, 9, 2, STN[3]); p.r(10, 31, 9, 1, STN[5]); p.r(10, 31, 2, 2, STN[2]); p.r(10, 33, 9, 1, STN[1]);
    }), ax: 14, ay: 33, sh: 5 };
  },
  rest(o) {
    // klockstapeln: stenfot i två steg, grova stolpar, brant spåntak med drakhuvuden, bronsklocka och offerljus
    const lit = o.lit ? 1 : 0;
    return { c: sprite('rest' + lit, 44, 72, p => {
      const C = STN;
      slab(p, 7, 62, 30, 2, 5, C, 3); for (const x of [13, 22, 30]) p.r(x, 65, 1, 3, C[1]);
      slab(p, 10, 54, 24, 3, 5, C, 3); for (const x of [16, 27]) p.r(x, 58, 1, 3, C[1]);
      // stolpar, ok och snedsträvor
      for (const x of [12, 28]) { p.r(x, 22, 4, 34, BARK[2]); p.r(x, 22, 1, 34, BARK[1]); p.r(x + 3, 22, 1, 34, BARK[4]); p.r(x + 2, 22, 1, 34, BARK[3]); p.r(x, 40, 4, 2, IRON[3]); p.r(x, 40, 4, 1, IRON[5]); p.p(x + 1, 47, BARK[0]); p.p(x + 1, 33, BARK[0]); p.r(x, 24, 4, 4, BARK[1]); }
      p.line(16, 37, 20, 29, BARK[1]); p.line(17, 37, 21, 29, BARK[3]); p.line(27, 37, 23, 29, BARK[1]); p.line(26, 37, 22, 29, BARK[2]);
      p.r(10, 25, 24, 4, BARK[2]); p.r(10, 25, 24, 1, BARK[4]); p.r(10, 28, 24, 1, BARK[0]); p.r(33, 25, 1, 3, BARK[4]); p.r(10, 26, 1, 2, BARK[1]);
      // tak
      for (let j = 0; j < 16; j++) { const e = Math.round(j * 6 / 15), x0 = 8 - e, x1 = 35 + e;
        for (let x = x0; x <= x1; x++) { const cr = j >> 2, m = j & 3, sx = x + (cr & 1) * 2; let c = x - x0 < 3 ? SLATE[2] : x1 - x < 8 ? SLATE[4] : SLATE[3]; if (m === 3) c = SLATE[1]; else if (sx % 4 === 0) c = SLATE[1]; else if (m === 0 && x1 - x < 14) c = SLATE[5]; p.p(x, 6 + j, c); } }
      p.r(2, 22, 40, 1, BARK[1]); p.r(4, 23, 36, 1, BARK[0]); p.r(34, 22, 8, 1, BARK[3]);
      p.r(6, 4, 32, 2, BARK[2]); p.r(6, 4, 32, 1, BARK[4]);
      for (const [x, y] of [[5, 3], [4, 2], [3, 1], [3, 0], [2, 1]]) { p.p(x, y, BARK[3]); p.p(43 - x, y, BARK[4]); } p.p(4, 3, BARK[1]); p.p(39, 3, BARK[2]); p.p(1, 2, BARK[3]); p.p(42, 2, BARK[4]);
      p.r(21, 0, 2, 4, IRON[4]); p.r(20, 1, 4, 1, IRON[4]); p.p(22, 0, IRON[5]); p.p(23, 1, IRON[5]);
      p.r(5, 17, 4, 2, MOSS[1]); p.r(6, 16, 4, 1, MOSS[2]); p.p(8, 15, MOSS[3]); p.r(11, 20, 3, 1, MOSS[1]); p.p(4, 20, MOSS[2]); p.r(12, 8, 2, 1, MOSS[1]);
      // klocka
      const B = lit ? BRZ : VERD;
      p.r(21, 29, 2, 2, IRON[4]); p.p(22, 29, IRON[5]);
      [[20, 23], [19, 24], [18, 25], [18, 25], [18, 25], [18, 25], [17, 26], [17, 26], [17, 26], [16, 27], [16, 27], [15, 28]].forEach(([a, b], k) => { const y = 31 + k; for (let x = a; x <= b; x++) p.p(x, y, x === a ? B[1] : x - a < 3 ? B[2] : b - x < 2 ? B[4] : b - x < 4 ? B[5] : B[3]); if (k === 4 || k === 9) p.r(a, y, b - a + 1, 1, B[2]); });
      p.r(15, 42, 14, 1, B[4]); p.r(25, 42, 4, 1, B[5]); p.r(16, 43, 12, 1, B[1]); p.r(21, 34, 2, 2, B[2]); p.p(22, 34, B[4]);
      p.r(21, 44, 2, 2, IRON[3]); p.p(22, 45, IRON[5]); for (let j = 0; j < 7; j++) p.p(21 + ((j >> 1) & 1), 46 + j, ROPE[1 + (j & 1)]); p.r(21, 53, 2, 1, ROPE[2]);
      // offerljus, skalle och ljung på foten; benamuletter under takfoten
      candle(p, 17, 56, 5, lit); candle(p, 20, 56, 3, lit); candle(p, 25, 56, 4, lit); candle(p, 9, 63, 4, lit); candle(p, 34, 63, 3, lit);
      skull(p, 28, 58); p.p(13, 63, HE5); p.p(14, 62, HE6); p.p(15, 63, HE5); p.p(14, 63, GP.grass[4]);
      for (const [x, l] of [[5, 5], [38, 4]]) { for (let j = 0; j < l; j++) p.p(x, 24 + j, ROPE[1]); p.r(x - 1, 24 + l, 3, 1, BONE[3]); p.p(x, 25 + l, BONE[2]); }
      ivy(p, 12, 55, 16, 17); mossOn(p, 7, 64, 5, 12); mossOn(p, 28, 57, 5, 14);
    }), ax: 22, ay: 68, sh: 16, flames: o.lit ? [[-5, -17], [-2, -15], [3, -16], [-13, -9], [12, -8]] : [] };
  },
  chest(o) {
    // järnbeslagen kista med välvt lock och mässingslås
    const op = o.opened ? 1 : 0;
    return { c: sprite('chest' + op, 24, 26, p => {
      p.r(3, 13, 18, 9, BARK[2]); p.r(3, 13, 18, 1, BARK[0]); p.r(3, 13, 1, 9, BARK[1]); p.r(20, 13, 1, 9, BARK[3]); p.r(3, 21, 18, 1, BARK[0]); p.r(3, 17, 18, 1, BARK[1]); p.r(4, 14, 16, 1, BARK[3]);
      const strap = (x, y, h) => { p.r(x, y, 2, h, IRON[3]); p.r(x + 1, y, 1, h, IRON[5]); };
      if (op) {
        p.r(3, 2, 18, 8, BARK[1]); p.r(3, 2, 18, 1, BARK[4]); p.r(3, 2, 1, 8, BARK[0]); p.r(20, 2, 1, 8, BARK[3]); p.r(4, 3, 16, 6, BLOOD[0]); p.r(4, 3, 16, 1, DEEP); p.r(12, 4, 7, 4, BLOOD[1]);
        strap(6, 2, 8); strap(16, 2, 8); p.r(3, 10, 18, 3, DEEP); p.r(3, 10, 18, 1, BARK[1]); p.p(9, 12, BRZ[4]); p.p(13, 12, BRZ[5]); p.p(14, 11, BRZ[3]);
      } else {
        p.r(4, 4, 16, 1, BARK[4]); p.r(3, 5, 18, 2, BARK[3]); p.r(3, 7, 18, 6, BARK[2]); p.r(3, 7, 18, 1, BARK[3]); p.r(3, 5, 1, 8, BARK[1]); p.r(20, 6, 1, 7, BARK[3]); p.r(3, 12, 18, 1, BARK[0]);
        strap(6, 4, 9); strap(16, 4, 9); p.p(7, 4, '#aab6c2'); p.p(17, 4, '#aab6c2');
        p.r(10, 10, 4, 6, BRZ[3]); p.r(10, 10, 4, 1, BRZ[5]); p.r(13, 11, 1, 5, BRZ[4]); p.r(11, 12, 2, 2, DEEP); p.p(11, 14, DEEP); p.p(10, 15, BRZ[2]);
      }
      strap(6, 13, 9); strap(16, 13, 9); p.p(6, 15, '#aab6c2'); p.p(16, 15, '#aab6c2'); p.p(6, 19, '#aab6c2'); p.p(16, 19, '#aab6c2'); p.r(3, 20, 2, 2, IRON[3]); p.r(19, 20, 2, 2, IRON[4]);
    }), ax: 12, ay: 22, sh: 10 };
  },
  gallows(o) {
    // galgen: grov stolpe i stenröse, bom med snedsträva; en bär en snara och en kråka, den andra en järnbur med ben
    const f = o.flip ? 1 : 0;
    return { c: sprite('gallows' + f, 50, 72, p => {
      const X = (x, w) => f ? 50 - x - (w || 1) : x, r = (x, y, w, h, c) => p.r(X(x, w), y, w, h, c), ln = (x0, y0, x1, y1, c) => p.line(X(x0), y0, X(x1), y1, c);
      // stenröse och stöttor
      ln(5, 66, 10, 54, BARK[1]); ln(6, 66, 11, 54, BARK[2]); ln(20, 66, 15, 54, BARK[2]); ln(19, 66, 14, 54, BARK[3]);
      const px0 = X(10, 5); for (let i = 0; i < 5; i++) p.r(px0 + i, 4, 1, 63, [BARK[0], BARK[1], BARK[2], BARK[2], BARK[4]][i]);
      p.p(px0 + 2, 3, BARK[3]); p.r(px0 + 1, 4, 3, 1, BARK[3]); for (const y of [20, 33, 47, 58]) { p.p(px0 + 1 + (y & 1), y, BARK[0]); p.p(px0 + 2, y + 1, BARK[0]); }
      p.r(px0, 44, 5, 2, IRON[3]); p.r(px0, 44, 5, 1, IRON[5]);
      // bom och snedsträva
      r(8, 8, 34, 4, BARK[2]); r(8, 8, 34, 1, BARK[4]); r(8, 11, 34, 1, BARK[0]); p.p(X(41), 9, BARK[4]); p.p(X(41), 10, BARK[4]); r(40, 8, 2, 4, IRON[3]); r(40, 8, 2, 1, IRON[5]);
      ln(15, 28, 29, 12, BARK[1]); ln(15, 27, 28, 12, BARK[3]); ln(15, 26, 27, 12, BARK[2]);
      for (const [x, y, w] of [[4, 65, 6], [14, 66, 7], [9, 67, 6]]) { r(x, y, w, 3, STN[3]); r(x, y, w, 1, STN[5]); r(x, y + 2, w, 1, STN[1]); p.p(X(x), y + 1, STN[2]); }
      p.p(X(6), 64, MOSS[2]); p.p(X(17), 65, MOSS[1]);
      if (!f) {
        for (let j = 0; j < 17; j++) p.p(X(34), 12 + j, ROPE[1 + (j & 1)]); r(33, 28, 3, 2, ROPE[2]); r(32, 30, 1, 5, ROPE[1]); r(36, 30, 1, 5, ROPE[1]); r(33, 35, 3, 1, ROPE[1]); p.p(X(33), 29, ROPE[0]);
        for (let j = 0; j < 5; j++) p.p(X(24), 12 + j, ROPE[1]); p.p(X(23), 17, ROPE[2]); p.p(X(25), 17, ROPE[0]);
        // kråka på bommen
        const kx = X(17, 7); p.r(kx + 1, 4, 5, 3, '#1a1c26'); p.r(kx + 2, 3, 3, 1, '#1a1c26'); p.r(kx + (f ? 0 : 4), 2, 3, 2, '#1a1c26'); p.r(kx + 2, 4, 2, 1, '#3a4052'); p.p(kx + 5, 2, '#3a4052'); p.p(kx + 5, 3, BLOOD[3]); p.p(kx + 7, 3, BRZ[3]); p.p(kx, 6, '#1a1c26'); p.p(kx + 3, 7, BRZ[2]);
      } else {
        // järnbur med kvarlevor
        const cx = X(29, 11); for (let j = 0; j < 5; j++) p.p(cx + 5, 12 + j, j & 1 ? IRON[5] : IRON[3]);
        p.r(cx + 3, 17, 5, 1, IRON[4]); p.r(cx + 1, 18, 9, 1, IRON[4]); p.r(cx, 19, 11, 1, IRON[3]);
        for (const x of [0, 3, 7, 10]) { p.r(cx + x, 20, 1, 21, x > 5 ? IRON[5] : IRON[3]); }
        for (const y of [25, 33, 40]) { p.r(cx, y, 11, 1, IRON[3]); p.r(cx + 6, y, 5, 1, IRON[5]); }
        skull(p, cx + 3, 21); p.r(cx + 4, 28, 4, 1, BONE[2]); p.r(cx + 4, 30, 4, 1, BONE[3]); p.r(cx + 5, 27, 1, 6, BONE[2]); p.r(cx + 4, 32, 3, 1, BONE[1]);
        p.r(cx + 4, 41, 1, 5, BONE[2]); p.r(cx + 6, 41, 1, 4, BONE[3]); p.p(cx + 4, 46, BONE[3]); p.p(cx + 7, 45, BONE[2]);
        p.r(cx + 1, 41, 9, 1, IRON[2]);
      }
    }), ax: f ? 37 : 12, ay: 68, sh: 8 };
  },
  skulls() {
    // skallhög med lösa ben
    return { c: sprite('skulls', 28, 20, p => {
      p.line(2, 16, 9, 14, BONE[2]); p.line(18, 17, 25, 15, BONE[1]); p.p(1, 16, BONE[3]); p.p(26, 15, BONE[3]);
      skull(p, 3, 10, [BONE[0], BONE[0], BONE[1], BONE[2], BONE[3]]); skull(p, 18, 10, [BONE[0], BONE[0], BONE[1], BONE[2], BONE[3]]);
      skull(p, 10, 11); skull(p, 7, 5); skull(p, 14, 6); skull(p, 11, 1);
      p.r(4, 16, 20, 1, BONE[0]); p.p(22, 8, BONE[2]); p.p(23, 9, BONE[3]);
    }), ax: 14, ay: 17, flat: true };
  },
  gate(o) {
    // Röda porten: spetsbåge mellan strävpelare med fialer, gavel med blodröd ros, fällgaller med ringens sigill, facklor och fanor
    const op = o.open ? 1 : 0;
    return { c: sprite('gate' + op, 68, 100, p => {
      const C = GP.wall, open = [];
      for (let x = 16; x <= 51; x++) {
        const dx = Math.abs(x - 33.5), top = Math.round(6 + dx * 1.03), right = x > 33, ccx = right ? 28 : 39;
        for (let y = top; y < 96; y++) {
          const r = y < 54 ? Math.hypot(x - ccx, y - 54) : (x >= 18 && x <= 49 ? 0 : 30);
          if (r < 22) { open.push([x, y]); continue; }
          if (y >= 54) continue;
          let c;
          if (r < 26.5) { const a = Math.atan2(54 - y, right ? x - ccx : ccx - x) * 7.5; c = a - Math.floor(a) < 0.16 ? C[1] : r >= 25.4 ? (right ? C[6] : C[5]) : r < 23 ? (right ? C[4] : C[2]) : right ? C[5] : C[4]; }
          else c = ashC(C, x - 16, y, 36, 3, 3);
          if (y <= top + 1) c = right ? C[6] : C[5];
          p.p(x, y, c);
        }
        if (x > 17 && x < 50 && (x - 16) % 5 === 2 && dx > 3) { p.r(x, top - 2, 2, 2, right ? C[6] : C[5]); p.p(x, top - 1, right ? C[4] : C[3]); }
      }
      p.r(33, 1, 2, 6, C[5]); p.r(34, 1, 1, 6, C[6]); p.r(31, 3, 6, 1, C[5]); p.p(36, 3, C[6]);
      // rosfönstret
      for (let y = 14; y <= 25; y++) for (let x = 28; x <= 39; x++) { const d = Math.hypot(x - 33.5, y - 19.5); if (d > 5.6) continue; p.p(x, y, d > 4.2 ? (x > 33 && y < 20 ? C[6] : x < 33 && y > 19 ? C[1] : C[4]) : (x === 33 || x === 34 || y === 19 || y === 20) ? C[1] : (x > 33 && y < 20) ? BLOOD[3] : (x < 33 && y > 19) ? BLOOD[1] : BLOOD[2]); }
      p.r(33, 19, 2, 2, BRZ[4]); p.p(34, 19, BRZ[5]);
      skull(p, 31, 28);
      // strävpelare med sockel, gördelgesims och fial
      for (const x of [4, 50]) {
        ashlar(p, x, 34, 14, 62, C, x, 3);
        p.r(x - 1, 90, 16, 1, C[6]); p.r(x - 1, 91, 16, 5, C[3]); p.r(x - 1, 91, 2, 5, C[2]); p.r(x + 14, 91, 1, 5, C[5]); p.r(x - 1, 95, 16, 1, C[1]); p.r(x + 4, 92, 1, 3, C[1]); p.r(x + 10, 92, 1, 3, C[1]);
        p.r(x - 1, 58, 16, 1, C[6]); p.r(x - 1, 59, 16, 1, C[4]); p.r(x, 60, 14, 1, C[1]);
        p.r(x - 1, 32, 16, 2, C[5]); p.r(x - 1, 32, 16, 1, C[6]); p.r(x, 34, 14, 1, C[1]);
        p.r(x + 3, 22, 8, 10, C[4]); p.r(x + 3, 22, 1, 10, C[2]); p.r(x + 10, 22, 1, 10, C[6]); p.r(x + 6, 25, 2, 6, DEEP); p.p(x + 6, 24, DEEP); p.p(x + 7, 24, C[6]); p.r(x + 8, 25, 1, 6, C[6]); p.r(x + 2, 21, 10, 1, C[6]);
        for (let j = 0; j < 13; j++) { const w = 2 + (((j + 1) * 6 / 13) | 0), w2 = w & ~1, x0 = x + 7 - (w2 >> 1); p.r(x0, 8 + j, w2, 1, C[3]); p.r(x0 + (w2 >> 1), 8 + j, w2 >> 1, 1, C[5]); p.p(x0 + w2 - 1, 8 + j, C[6]); if (j % 4 === 2) { p.p(x0 - 1, 8 + j, C[4]); p.p(x0 + w2, 8 + j, C[6]); } }
        p.r(x + 6, 5, 2, 3, C[5]); p.p(x + 7, 5, C[6]); p.p(x + 7, 4, C[6]);
        // fackla och fana
        p.r(x + 5, 67, 1, 3, IRON[2]); p.r(x + 4, 66, 4, 1, IRON[3]); p.r(x + 3, 64, 6, 2, IRON[2]); p.r(x + 3, 64, 6, 1, IRON[4]); p.r(x + 4, 63, 4, 1, '#84340f'); p.p(x + 6, 63, '#e07a2a');
        p.r(x + 2, 71, 10, 1, BRZ[3]); p.p(x + 11, 71, BRZ[5]);
        [16, 14, 15, 17, 15, 13, 16, 15].forEach((l, i) => { p.r(x + 3 + i, 72, 1, l, i === 0 ? BLOOD[0] : i > 5 ? BLOOD[2] : BLOOD[1]); });
        p.r(x + 5, 76, 4, 1, BRZ[4]); p.r(x + 5, 79, 4, 1, BRZ[3]); p.r(x + 5, 77, 1, 2, BRZ[3]); p.r(x + 8, 77, 1, 2, BRZ[5]); p.r(x + 3, 72, 8, 1, BLOOD[0]);
      }
      // öppningen
      if (!op) {
        for (const [x, y] of open) p.p(x, y, DEEP);
        const topAt = x => { let t = 96; for (const [ox, oy] of open) if (ox === x && oy < t) t = oy; return t; };
        for (let x = 19; x <= 47; x += 4) { const t = topAt(x) ; p.r(x, t, 2, 96 - t, IRON[2]); p.r(x + 1, t, 1, 96 - t, IRON[4]); p.r(x, 94, 2, 2, IRON[1]); }
        for (const y of [58, 76, 88]) { p.r(18, y, 32, 2, IRON[3]); p.r(18, y, 32, 1, IRON[5]); for (let x = 19; x <= 47; x += 4) p.p(x + 1, y, BRZ[4]); }
        for (let y = 62; y <= 73; y++) for (let x = 28; x <= 39; x++) { const d = Math.hypot(x - 33.5, y - 67.5); if (d > 5.6) continue; p.p(x, y, d > 4.4 ? IRON[4] : d > 2.9 ? (x > 33 && y < 68 ? BLOOD[3] : BLOOD[2]) : IRON[1]); }
        p.r(33, 67, 2, 2, BRZ[4]); p.p(34, 67, BRZ[5]);
      } else {
        for (const [x, y] of open) { const edge = !open.some(q => q[0] === x && q[1] === y - 3); if (edge || x < 21) p.p(x, y, DEEP); }
        for (let x = 19; x <= 47; x += 4) { let t = 96; for (const [ox, oy] of open) if (ox === x && oy < t) t = oy; p.r(x, t, 2, 9, IRON[2]); p.r(x + 1, t, 1, 9, IRON[4]); p.p(x + 1, t + 9, IRON[5]); p.p(x, t + 9, IRON[3]); }
      }
      ivy(p, 61, 94, 34, 7); ivy(p, 6, 94, 18, 9); mossOn(p, 3, 91, 8, 5); mossOn(p, 52, 59, 6, 3); mossOn(p, 20, 30, 5, 8);
    }), ax: 34, ay: 95, sh: 0, flames: [[-24, -33], [22, -33]] };
  },
  gateSide(o) {
    // port tvärs över vägen, sedd från sidan: vakttorn med spåntak i norr, låg portstolpe med fyrfat i söder, järngaller däremellan
    const op = o.open ? 1 : 0;
    return { c: sprite('gateS' + op, 32, 114, p => {
      const C = GP.wall;
      // tornet
      ashlar(p, 6, 28, 20, 29, C, 5, 3); p.r(5, 56, 22, 1, C[6]); p.r(5, 57, 22, 4, C[3]); p.r(5, 57, 2, 4, C[2]); p.r(26, 57, 1, 4, C[5]); p.r(5, 60, 22, 1, C[1]); p.r(12, 58, 1, 2, C[1]); p.r(20, 58, 1, 2, C[1]);
      p.r(15, 37, 2, 9, DEEP); p.p(15, 36, DEEP); p.r(17, 37, 1, 9, C[6]); p.p(16, 36, C[6]); p.r(14, 46, 4, 1, C[5]);
      p.r(4, 24, 24, 2, C[5]); p.r(4, 24, 24, 1, C[6]); p.r(4, 26, 24, 2, C[3]); for (let x = 6; x < 27; x += 4) p.r(x, 26, 2, 2, DEEP); p.r(4, 26, 1, 2, C[2]);
      for (let j = 0; j < 16; j++) { const hw = 1 + Math.round(j * 12 / 15), x0 = 16 - hw; for (let i = 0; i < hw * 2; i++) { const x = x0 + i, m = j & 3, sx = x + ((j >> 2) & 1) * 2; let c = i < hw * 0.5 ? SLATE[2] : i >= hw * 1.4 ? SLATE[4] : SLATE[3]; if (m === 3 || sx % 4 === 0) c = SLATE[1]; else if (m === 0 && i >= hw) c = SLATE[5]; p.p(x, 8 + j, c); } }
      p.r(15, 2, 2, 6, IRON[3]); p.r(16, 2, 1, 6, IRON[5]); p.r(17, 2, 6, 4, BLOOD[2]); p.r(17, 2, 6, 1, BLOOD[3]); p.r(17, 5, 6, 1, BLOOD[1]); p.g.clearRect(22, 3, 1, 2); p.g.clearRect(21, 4, 1, 1);
      mossOn(p, 5, 26, 7, 4); ivy(p, 23, 59, 22, 15);
      if (!op) {
        // järngaller mellan torn och stolpe, med ringens sigill
        p.r(9, 61, 14, 32, DEEP);
        for (const x of [10, 15, 20]) { p.r(x, 61, 2, 32, IRON[2]); p.r(x + 1, 61, 1, 32, IRON[4]); }
        for (const y of [63, 69, 83, 89]) { p.r(9, y, 14, 2, IRON[3]); p.r(9, y, 14, 1, IRON[5]); for (const x of [10, 15, 20]) p.p(x + 1, y, BRZ[4]); }
        for (let y = 72; y <= 80; y++) for (let x = 11; x <= 20; x++) { const d = Math.hypot(x - 15.5, y - 76); if (d > 4.4) continue; p.p(x, y, d > 3.3 ? IRON[4] : d > 1.5 ? (x > 15 && y < 76 ? BLOOD[3] : BLOOD[2]) : BRZ[4]); }
        p.p(16, 75, BRZ[5]);
      }
      // södra portstolpen med fyrfat
      ashlar(p, 8, 97, 16, 14, C, 9, 3); p.r(7, 108, 18, 3, C[3]); p.r(7, 108, 18, 1, C[5]); p.r(7, 108, 2, 3, C[2]); p.r(7, 110, 18, 1, C[1]);
      p.r(7, 93, 18, 3, C[5]); p.r(7, 93, 18, 1, C[6]); p.r(7, 96, 18, 1, C[1]); p.r(7, 94, 2, 2, C[4]);
      p.r(10, 89, 12, 4, C[4]); p.r(16, 89, 6, 4, C[5]); p.r(10, 89, 12, 1, C[6]); p.r(13, 87, 6, 2, C[5]); p.r(13, 87, 6, 1, C[6]); p.r(13, 87, 2, 2, C[4]);
      p.r(13, 84, 6, 3, IRON[2]); p.r(12, 84, 8, 1, IRON[4]); p.p(19, 84, IRON[5]); p.r(15, 87, 2, 1, IRON[1]); p.r(14, 83, 4, 1, '#84340f'); p.p(16, 83, '#e07a2a');
      mossOn(p, 7, 96, 6, 9);
    }), ax: 16, ay: 98, sh: 0, flames: [[-1, -16]] };
  }
};
function objArt(o) { return OBJ_ART[o.kind](o); }

// Liten låga i fyra toner, hoppar mellan tre former
function drawFlame(g, x, y, t, seed, big) {
  const f = Math.floor(t * 9 + seed * 7) % 3;
  g.fillStyle = '#84340f'; g.fillRect(x - 1, y - 1, 3, 2); if (big) g.fillRect(x - 2, y - 1, 5, 2);
  g.fillStyle = '#e0641a'; g.fillRect(x - 1, y - 2, 3, 2); g.fillRect(x - (f === 1 ? 1 : 0), y - 3, 2, 1);
  g.fillStyle = '#ff9a3a'; g.fillRect(x - (f === 1 ? 1 : 0), y - 3 - (f === 2 ? 1 : 0), 1 + (f === 0 ? 1 : 0), 3);
  g.fillStyle = '#ffe6a0'; g.fillRect(x, y - 1, 1, 1 + (f === 1 ? 0 : 1));
  if (f === 2) { g.fillStyle = '#ff9a3a'; g.fillRect(x + 1, y - 5, 1, 1); }
}
