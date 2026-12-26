// Askfall: Öppen värld — pixeltypsnitt (samma tre bitmappstypsnitt som Askfalls statusrad: 3x5, 5x7, 7x9)
'use strict';
const HF3 = hfMake(5, 'A30205070505 B30605060506 C30304040403 D30605050506 E30704060407 F30704060404 G30304050503 H30505070505 I30702020207 J30101010502 K30505060505 L30404040407 M30507070505 N30605050505 O30205050502 P30605060404 Q30205050703 R30605060505 S30304020106 T30702020202 U30505050507 V30505050502 W30505070705 X30505020505 Y30505020202 Z30701020407 030705050507 130206020207 230601020407 330601020106 430505070101 530704060106 630304070507 730701020202 830705070507 930705070106 +30002070200 -30000070000 :10001000100 .10000000001 ,20000000102 !10101010001 /30101020404 ·10000010000 ?30601020002 %30501020405');
const HF5 = hfMake(7, 'A5040a11111f1111 B51e11111e11111e C50f10101010100f D51e11111111111e E51f10101e10101f F51f10101e101010 G50f10101311110f H51111111f111111 I307020202020207 J50702020202120c K511121418141211 L51010101010101f M5111b1515111111 N511191515131111 O50e11111111110e P51e11111e101010 Q50e11111115120d R51e11111e141211 S50f10100e01011e T51f040404040404 U51111111111110e V51111110a0a0404 W511111115151b11 X511110a040a1111 Y511110a04040404 Z51f01020408101f 050e11131519110e 15040c040404040e 250e11010204081f 351e01010e01011e 4502060a121f0202 551f101e0101110e 650e10101e11110e 751f010204040808 850e11110e11110e 950e11110f01010e +50004041f040400 -40000000f000000 !101010101010001 .100000000000001 :100000100000100 /501010204081010 ,200000000000102 ?50e110102040004 ·100000001000000 %518190204081303');
const HF7 = hfMake(9, '073e636363636363633e 160c1c3c0c0c0c0c0c3f 273e6303060c1830607f 373e6303031e0303633e 47060e1e36667f060606 577f60607e030303633e 671e30607e636363633e 777f0306060c0c181818 873e6363633e6363633e 973e6363633f0303063c +600000c0c3f3f0c0c00 -5000000001f1f000000 !2030303030303000303');
function hfMake(h, data) {
  const f = { h, g: {}, list: [], cw: 0, ch: h + 5, sp: h > 5 ? 3 : 2, cache: [new Map(), new Map(), new Map(), new Map()] };
  for (const t of data.split(' ')) {
    const w = +t[1], rows = []; for (let i = 0; i < h; i++) rows.push(parseInt(t.substr(2 + i * 2, 2), 16));
    f.g[t[0]] = { w, rows, acc: 0, i: f.list.length }; f.list.push(f.g[t[0]]); f.cw = Math.max(f.cw, w + 2);
  }
  for (const [c, b, a] of [['Å', 'A', 2], ['Ä', 'A', 1], ['Ö', 'O', 1], ['É', 'E', 2]]) if (f.g[b]) { f.g[c] = { w: f.g[b].w, rows: f.g[b].rows, acc: a, i: f.list.length }; f.list.push(f.g[c]); }
  return f;
}
// stil: 0 bläckkontur, 1 blod, 2 guld, 3 ingen kontur
function hfAtlas(f, col, st) {
  const M = f.cache[st]; let A = M.get(col); if (A) return A;
  const c = mkCanvas(f.cw * f.list.length, f.ch), x = c.g, rgb = hexRGB(col),
    mix = (t, k) => 'rgb(' + rgb.map((v, i) => Math.round(v + (t[i] - v) * k)).join(',') + ')',
    base = mix(rgb, 0), lite = mix([255, 255, 255], 0.55), dark = st === 1 ? '#b01420' : st === 2 ? '#c8741a' : mix([10, 4, 12], 0.42),
    ink = st === 1 ? '#2a0408' : st === 2 ? '#2a1204' : '#050308', nd = f.h > 7 ? 3 : f.h > 5 ? 2 : 1;
  for (let pass = st === 3 ? 1 : 0; pass < 2; pass++) f.list.forEach((G, gi) => {
    const x0 = gi * f.cw + 1, y0 = 3,
      px = (X, Y) => {
        if (!pass) { x.fillStyle = ink; x.fillRect(x0 + X - 1, y0 + Y - 1, 3, 4); }
        else { x.fillStyle = Y <= 0 ? lite : Y >= f.h - nd || (f.h > 5 && Y === f.h - nd - 1 && (X & 1)) ? dark : base; x.fillRect(x0 + X, y0 + Y, 1, 1); }
      };
    for (let Y = 0; Y < f.h; Y++) for (let X = 0; X < G.w; X++) if (G.rows[Y] >> (G.w - 1 - X) & 1) px(X, Y);
    if (G.acc === 1) { px(G.w > 3 ? 1 : 0, -2); px(G.w > 3 ? 3 : 2, -2); } else if (G.acc === 2) px(G.w >> 1, -2);
  });
  M.set(col, c); return c;
}
function hfW(f, s) { let w = 0; for (let i = 0; i < s.length; i++) { const G = f.g[s[i]]; w += (G ? G.w : f.sp) + 1; } return w - 1; }
// y är versalhöjdens överkant; al 0 vänster, 1 mitt, 2 höger; sc heltalsskala
let FG = null; // aktiv ritkontext för text
function hfText(f, s, x, y, col, al, st, sc) {
  st = st || 0; sc = sc || 1; s = String(s).toUpperCase();
  const A = hfAtlas(f, col, st); if (al) x -= al === 1 ? (hfW(f, s) * sc) >> 1 : hfW(f, s) * sc;
  x = Math.round(x); y = Math.round(y);
  for (let i = 0; i < s.length; i++) {
    const G = f.g[s[i]]; if (!G) { x += (f.sp + 1) * sc; continue; }
    FG.drawImage(A, G.i * f.cw, 0, G.w + 2, f.ch, x - sc, y - 3 * sc, (G.w + 2) * sc, f.ch * sc); x += (G.w + 1) * sc;
  }
}
// radbrytning efter bredd
function hfWrap(f, s, maxW) {
  const words = String(s).toUpperCase().split(' '), lines = []; let cur = '';
  for (const w of words) { const t = cur ? cur + ' ' + w : w; if (hfW(f, t) > maxW && cur) { lines.push(cur); cur = w; } else cur = t; }
  if (cur) lines.push(cur); return lines;
}
