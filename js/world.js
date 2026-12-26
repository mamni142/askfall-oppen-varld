// Askfall: Öppen värld — kartan: en sammanhängande värld, regioner, föremål, kollision, dimma
'use strict';
const WT = 240, HT = 168;               // hela världen i rutor
const T = { VOID: 0, GRASS: 1, HEATH: 2, ASH: 3, PATH: 4, BOG: 5, STONE: 6, WALL: 7, CLIFF: 8, PEAT: 9, BRIDGE: 10 };
const SOLID_T = []; SOLID_T[T.VOID] = SOLID_T[T.BOG] = SOLID_T[T.WALL] = SOLID_T[T.CLIFF] = true;

// De fem platserna. Bara Askheden är byggd i första etappen; de andra har sin plats på kartan.
const REGIONS = [
  { key: 'hed', name: 'ASKHEDEN', sub: 'DÄR SOLEN DOG', x0: 70, y0: 98, x1: 170, y1: 168, built: true, weather: 'ash' },
  { key: 'stad', name: 'DEN DRÄNKTA STADEN', sub: 'PESTENS GATOR', x0: 0, y0: 60, x1: 70, y1: 168, built: false, weather: 'rain' },
  { key: 'faste', name: 'FROSTFÄSTET', sub: 'BERGET SOM TIGER', x0: 170, y0: 0, x1: 240, y1: 120, built: false, weather: 'snow' },
  { key: 'katedral', name: 'RÖDA KATEDRALEN', sub: 'UNDER RINGEN', x0: 70, y0: 30, x1: 170, y1: 98, built: false, weather: 'ember' },
  { key: 'krypta', name: 'KRYPTAN UNDER KLOCKAN', sub: 'EDENS SLUT', x0: 70, y0: 0, x1: 170, y1: 30, built: false, weather: 'dust' }
];
function regionAt(tx, ty) {
  for (const r of REGIONS) if (tx >= r.x0 && tx < r.x1 && ty >= r.y0 && ty < r.y1) return r;
  return null;
}

const World = {
  t: new Uint8Array(WT * HT),
  explored: new Uint8Array(WT * HT),
  objs: [], buckets: new Map(), rests: [], chests: [], gates: [], camps: [], lights: [],
  start: { x: 0, y: 0 },
  get(tx, ty) { return (tx < 0 || ty < 0 || tx >= WT || ty >= HT) ? T.VOID : this.t[ty * WT + tx]; },
  set(tx, ty, v) { if (tx >= 0 && ty >= 0 && tx < WT && ty < HT) this.t[ty * WT + tx] = v; },
  solidTile(tx, ty) { return !!SOLID_T[this.get(tx, ty)]; },

  addObj(o) {
    o.id = this.objs.length; this.objs.push(o);
    const bx = Math.floor(o.x / 64), by = Math.floor(o.y / 64), k = bx + by * 1000;
    let b = this.buckets.get(k); if (!b) { b = []; this.buckets.set(k, b); } b.push(o);
    return o;
  },
  // föremål i en rektangel (pixlar), med marginal för höga sprites
  objsIn(x0, y0, x1, y1, out) {
    out.length = 0;
    const bx0 = Math.floor((x0 - 48) / 64), bx1 = Math.floor((x1 + 48) / 64), by0 = Math.floor((y0 - 16) / 64), by1 = Math.floor((y1 + 80) / 64);
    for (let by = by0; by <= by1; by++) for (let bx = bx0; bx <= bx1; bx++) {
      const b = this.buckets.get(bx + by * 1000); if (b) for (const o of b) if (!o.gone) out.push(o);
    }
    return out;
  },
  // Är en cirkel (fötter) blockerad av terräng eller föremål?
  blocked(x, y, r) {
    const tx0 = Math.floor((x - r) / TILE), tx1 = Math.floor((x + r) / TILE), ty0 = Math.floor((y - r) / TILE), ty1 = Math.floor((y + r) / TILE);
    for (let ty = ty0; ty <= ty1; ty++) for (let tx = tx0; tx <= tx1; tx++) if (this.solidTile(tx, ty)) return true;
    const bx0 = Math.floor((x - 40) / 64), bx1 = Math.floor((x + 40) / 64), by0 = Math.floor((y - 40) / 64), by1 = Math.floor((y + 40) / 64);
    for (let by = by0; by <= by1; by++) for (let bx = bx0; bx <= bx1; bx++) {
      const b = this.buckets.get(bx + by * 1000); if (!b) continue;
      for (const o of b) {
        if (!o.box || o.gone || o.open === 'pass') continue;
        const c = o.box, ax = o.x + c[0], ay = o.y + c[1];
        const nx = clamp(x, ax, ax + c[2]), ny = clamp(y, ay, ay + c[3]);
        if ((x - nx) * (x - nx) + (y - ny) * (y - ny) < r * r) return true;
      }
    }
    return false;
  },
  // Fri sikt/gång mellan två punkter (grov stegning)
  clearLine(ax, ay, bx, by) {
    const d = dist(ax, ay, bx, by), n = Math.ceil(d / 8);
    for (let i = 1; i < n; i++) { const t = i / n; if (this.solidTile(Math.floor(lerp(ax, bx, t) / TILE), Math.floor(lerp(ay, by, t) / TILE))) return false; }
    return true;
  },
  reveal(px, py, rad) {
    const cx = Math.floor(px / TILE), cy = Math.floor(py / TILE); let n = 0;
    for (let y = -rad; y <= rad; y++) for (let x = -rad; x <= rad; x++) {
      if (x * x + y * y > rad * rad) continue;
      const tx = cx + x, ty = cy + y; if (tx < 0 || ty < 0 || tx >= WT || ty >= HT) continue;
      const i = ty * WT + tx; if (!this.explored[i]) { this.explored[i] = 1; n++; }
    }
    return n;
  }
};

// ---------- bygg världen ----------
function buildWorld() {
  const w = World, R = REGIONS[0], rng = mkRng(90417);
  const inR = (x, y) => x >= R.x0 && x < R.x1 && y >= R.y0 && y < R.y1;
  // 1. grundmark + klippkant med ojämn insida
  for (let y = R.y0; y < R.y1; y++) for (let x = R.x0; x < R.x1; x++) {
    const edge = Math.min(x - R.x0, R.x1 - 1 - x, y - R.y0, R.y1 - 1 - y);
    const wob = 2.2 + fbm(x / 6, y / 6, 11) * 4.5;
    let v = T.GRASS;
    if (edge < wob) v = T.CLIFF;
    else {
      const h = fbm(x / 9, y / 9, 1), a = fbm(x / 12, y / 12, 2), b = fbm(x / 8, y / 8, 3);
      if (h > 0.6) v = T.HEATH;
      if (a > 0.63) v = T.ASH;
      // myrmark i sydväst och längs östra kanten
      const bogW = clamp(1 - dist(x, y, 92, 150) / 26, 0, 1), bogE = clamp(1 - dist(x, y, 158, 140) / 16, 0, 1);
      const bw = Math.max(bogW, bogE);
      if (bw > 0.05 && b + bw * 0.42 > 0.74) v = T.PEAT;
      if (bw > 0.15 && b + bw * 0.42 > 0.86) v = T.BOG;
    }
    w.set(x, y, v);
  }
  // några klippöar inne på heden
  const crag = (cx, cy, rx, ry) => { for (let y = -ry; y <= ry; y++) for (let x = -rx; x <= rx; x++) if ((x * x) / (rx * rx) + (y * y) / (ry * ry) < 0.8 + hash2(cx + x, cy + y, 5) * 0.4) w.set(cx + x, cy + y, T.CLIFF); };
  crag(104, 127, 4, 2); crag(138, 131, 3, 2); crag(131, 152, 3, 2); crag(88, 120, 2, 3); crag(155, 118, 3, 2); crag(112, 147, 2, 2);

  // 2. vägar
  const path = (pts, wd) => {
    for (let i = 0; i < pts.length - 1; i++) {
      const [ax, ay] = pts[i], [bx, by] = pts[i + 1], n = Math.ceil(dist(ax, ay, bx, by) * 2);
      for (let s = 0; s <= n; s++) {
        const t = s / n, x = lerp(ax, bx, t), y = lerp(ay, by, t);
        const ox = (vnoise(x / 5, y / 5, 21) - 0.5) * 2.4, oy = (vnoise(x / 5, y / 5, 22) - 0.5) * 2.4;
        for (let dy = -wd; dy <= wd; dy++) for (let dx = -wd; dx <= wd; dx++) {
          if (dx * dx + dy * dy > wd * wd + 0.6) continue;
          const tx = Math.round(x + ox + dx), ty = Math.round(y + oy + dy);
          if (!inR(tx, ty)) continue;
          const c = w.get(tx, ty);
          if (c === T.BOG) w.set(tx, ty, T.BRIDGE); else if (c !== T.BRIDGE && c !== T.STONE) w.set(tx, ty, T.PATH);
        }
      }
    }
  };
  const CX = 120, CY = 136;  // korsvägen
  path([[120, 160], [121, 150], [119, 143], [CX, CY]], 1);
  path([[CX, CY], [121, 126], [118, 116], [120, 106], [120, 98]], 1);          // norrut mot katedralen
  path([[CX, CY], [108, 134], [97, 136], [86, 131], [78, 132], [70, 132]], 1); // västerut mot staden
  path([[CX, CY], [132, 138], [143, 134], [156, 128], [169, 126]], 1);         // österut mot berget
  path([[121, 126], [132, 121], [142, 114]], 1);                               // kapellruinen
  path([[118, 116], [108, 113], [98, 110]], 1);                                // galgbacken
  path([[132, 138], [140, 146], [148, 152]], 1);                               // gravfältet
  path([[97, 136], [94, 144], [90, 152]], 1);                                  // myren
  // öppna portgluggarna i klippkanten
  const gap = (x0, y0, x1, y1) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) w.set(x, y, T.PATH); };
  gap(119, 98, 121, 104); gap(70, 131, 76, 133); gap(163, 125, 169, 127);

  // 3. byggnadsverk
  const rect = (x0, y0, x1, y1, v) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) w.set(x, y, v); };
  // kapellruinen (nordost)
  rect(139, 106, 152, 115, T.STONE);
  for (let x = 139; x <= 152; x++) { if (hash2(x, 1, 9) > 0.18) w.set(x, 106, T.WALL); if (x < 144 || x > 147) if (hash2(x, 2, 9) > 0.3) w.set(x, 115, T.WALL); }
  for (let y = 106; y <= 115; y++) { if (hash2(3, y, 9) > 0.25) w.set(139, y, T.WALL); if (hash2(4, y, 9) > 0.2) w.set(152, y, T.WALL); }
  w.set(139, 106, T.WALL); w.set(152, 106, T.WALL); w.set(139, 115, T.WALL); w.set(152, 115, T.WALL);
  w.set(139, 110, T.STONE); w.set(139, 111, T.STONE);  // västra dörren
  // gravfältet (sydost): stenlagd gång
  rect(146, 150, 150, 154, T.STONE);
  // stenplatta vid korsvägen och vid starten
  rect(119, 135, 121, 137, T.STONE); rect(119, 158, 121, 160, T.STONE);
  // galgbacken: askfläck
  for (let y = 105; y <= 114; y++) for (let x = 91; x <= 102; x++) if (dist(x, y, 96.5, 109.5) < 5.2 + hash2(x, y, 4) && w.get(x, y) !== T.CLIFF) w.set(x, y, T.ASH);
  // vaktruin vid östra bron
  rect(158, 122, 161, 123, T.STONE); w.set(158, 122, T.WALL); w.set(161, 122, T.WALL); w.set(159, 122, T.WALL);

  // 4. föremål
  const px = t => t * TILE + 8;
  const free = (tx, ty) => { const c = w.get(tx, ty); return c === T.GRASS || c === T.HEATH || c === T.ASH || c === T.PEAT; };
  const O = (kind, x, y, extra) => w.addObj(Object.assign({ kind, x, y }, OBJ_DEF[kind] || {}, extra || {}));
  // viloplatser (klockstaplar)
  w.rests.push(O('rest', px(120), px(158) + 4, { name: 'KLOCKSTAPELN VID HEDEN', rid: 0 }));
  w.rests.push(O('rest', px(122), px(134), { name: 'KORSVÄGENS KLOCKA', rid: 1 }));
  w.rests.push(O('rest', px(145), px(109), { name: 'KAPELLRUINENS KLOCKA', rid: 2 }));
  w.start = { x: px(120), y: px(160) + 6 };
  O('klockare', px(123) + 2, px(160));
  // portar
  w.gates.push(O('gate', 120 * TILE + 8, 101 * TILE, { gid: 'n', to: 'katedral', label: 'RÖDA PORTEN' }));
  w.gates.push(O('gateSide', 73 * TILE, 133 * TILE + 8, { gid: 'w', to: 'stad', label: 'PESTPORTEN' }));
  w.gates.push(O('gateSide', 166 * TILE, 127 * TILE + 8, { gid: 'e', to: 'faste', label: 'BERGSBRON' }));
  // kistor
  const chest = (tx, ty, loot) => w.chests.push(O('chest', px(tx), px(ty) + 4, { cid: w.chests.length, loot }));
  chest(149, 108, 'flask'); chest(148, 152, 'rune'); chest(87, 154, 'flask'); chest(96, 107, 'rune'); chest(160, 123, 'xp');
  // galgbacken
  O('gallows', px(96), px(109)); O('gallows', px(100), px(111), { flip: true });
  O('skulls', px(94), px(112)); O('skulls', px(99), px(108));
  // gravfält
  for (let i = 0; i < 26; i++) {
    const tx = 141 + (i % 7) * 2 + (i % 2), ty = 147 + Math.floor(i / 7) * 3;
    if (tx >= 146 && tx <= 150 && ty >= 150 && ty <= 154) continue;
    if (!free(tx, ty) && w.get(tx, ty) !== T.PATH) continue;
    if (w.get(tx, ty) === T.PATH) continue;
    O(hash2(tx, ty, 8) > 0.72 ? 'cross' : 'grave', px(tx) + ((hash2(tx, ty, 6) * 5) | 0) - 2, px(ty), { v: (hash2(tx, ty, 7) * 3) | 0 });
  }
  O('statue', px(148), px(150) - 2);
  // kapellet: pelare, altare
  O('pillar', px(142), px(109), { v: 0 }); O('pillar', px(149), px(109) + 2, { v: 1 }); O('pillar', px(142), px(113), { v: 1 }); O('pillar', px(149), px(113), { v: 2 });
  O('altar', px(146) - 8, px(108));
  // stencirkel väster om korsvägen
  for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2 + 0.3; O('rune', px(108) + Math.round(Math.cos(a) * 30), px(142) + Math.round(Math.sin(a) * 22), { v: i % 3 }); }
  // lyktor längs vägen
  [[118, 150], [122, 141], [117, 128], [122, 112], [110, 135], [90, 130], [133, 136], [150, 131], [136, 119], [103, 112]].forEach(([tx, ty]) => { if (w.get(tx, ty) !== T.PATH && !w.solidTile(tx, ty)) O('lantern', px(tx), px(ty)); });
  // vägvisare
  O('sign', px(118), px(138), { text: 'N: KATEDRALEN   V: STADEN   Ö: BERGET' });
  // träd, buskar, stenar
  for (let y = R.y0 + 1; y < R.y1 - 1; y++) for (let x = R.x0 + 1; x < R.x1 - 1; x++) {
    if (!free(x, y)) continue;
    // håll fritt nära särskilda platser
    let near = false;
    for (const o of w.objs) if (Math.abs(o.x - px(x)) < 20 && Math.abs(o.y - px(y)) < 22) { near = true; break; }
    if (near) continue;
    let pathNear = false;
    for (let dy = -1; dy <= 1 && !pathNear; dy++) for (let dx = -1; dx <= 1; dx++) { const c = w.get(x + dx, y + dy); if (c === T.PATH || c === T.STONE || c === T.BRIDGE) { pathNear = true; break; } }
    const c = w.get(x, y), h = hash2(x, y, 31), dens = fbm(x / 10, y / 10, 40);
    const jx = px(x) + ((hash2(x, y, 32) * 9) | 0) - 4, jy = px(y) + ((hash2(x, y, 33) * 7) | 0) - 3;
    const edge = Math.min(x - R.x0, R.x1 - 1 - x, y - R.y0, R.y1 - 1 - y);
    const treeP = pathNear ? 0 : (c === T.ASH ? 0.035 : c === T.PEAT ? 0.06 : 0.02 + Math.max(0, dens - 0.45) * 0.42) + (edge < 9 ? 0.07 : 0);
    if (h < treeP && (x + y * 3) % 2 === 0) {
      const leafy = c !== T.ASH && hash2(x, y, 34) < 0.55;
      O(leafy ? 'tree' : 'deadtree', jx, jy, { v: (hash2(x, y, 35) * 4) | 0 });
    } else if (h > 0.972 && !pathNear) O('rock', jx, jy, { v: (hash2(x, y, 36) * 3) | 0 });
    else if (h > 0.945 && h <= 0.972 && c !== T.ASH) O('bush', jx, jy, { v: (hash2(x, y, 37) * 3) | 0 });
    else if (h > 0.938 && h <= 0.945) O('bones', jx, jy, { v: (hash2(x, y, 38) * 2) | 0 });
    else if (c === T.PEAT && h > 0.90 && h <= 0.938) O('reeds', jx, jy);
  }

  // 5. monsterläger: typ, mitt, antal, spridning
  const camp = (type, tx, ty, n, spread, elite) => w.camps.push({ type, x: px(tx), y: px(ty), n, spread: spread || 40, elite: !!elite });
  camp('hund', 113, 148, 2, 30); camp('hund', 128, 144, 2, 36); camp('hund', 110, 124, 3, 40); camp('hund', 132, 126, 2, 30);
  camp('hund', 84, 140, 3, 40); camp('hund', 156, 136, 3, 36); camp('hund', 128, 108, 3, 40);
  camp('riddare', 144, 151, 2, 40); camp('riddare', 151, 148, 1, 10); camp('riddare', 145, 111, 2, 30); camp('riddare', 112, 110, 1, 10);
  camp('riddare', 80, 126, 2, 30); camp('riddare', 160, 126, 1, 10); camp('riddare', 120, 110, 2, 20);
  camp('hangd', 96, 111, 3, 44); camp('hangd', 90, 150, 2, 40); camp('hangd', 136, 157, 2, 30); camp('hangd', 158, 112, 2, 30);
  camp('hund', 100, 158, 1, 6, true);   // Flockledaren i myren
  camp('riddare', 147, 153, 1, 6, true); // Gravfältets väktare
  camp('hangd', 97, 106, 1, 6, true);    // Den förste hängde
}

// Föremålens kollisionslådor (relativt fotpunkten) och ritstorlek
const OBJ_DEF = {
  tree: { box: [-4, -5, 8, 6] }, deadtree: { box: [-3, -5, 7, 6] }, rock: { box: [-7, -6, 14, 7] }, bush: { box: [-7, -5, 14, 6] },
  bones: {}, reeds: {}, grave: { box: [-4, -4, 9, 5] }, cross: { box: [-2, -3, 5, 4] }, statue: { box: [-7, -6, 14, 7] },
  pillar: { box: [-5, -5, 10, 6] }, altar: { box: [-12, -8, 24, 9] }, rune: { box: [-4, -4, 9, 5] }, lantern: { box: [-2, -3, 4, 4] },
  sign: { box: [-3, -3, 6, 4] }, rest: { box: [-9, -5, 18, 6] }, chest: { box: [-7, -7, 14, 8] }, gallows: { box: [-11, -4, 6, 5] }, skulls: {},
  gate: { box: [-24, -12, 48, 12] }, gateSide: { box: [-6, -24, 12, 48] }
};

// ---------- sparad dimma ----------
function packExplored() {
  const e = World.explored; let s = '';
  for (let i = 0; i < e.length; i += 6) { let v = 0; for (let b = 0; b < 6; b++) if (e[i + b]) v |= 1 << b; s += String.fromCharCode(48 + v); }
  return s;
}
function unpackExplored(s) {
  const e = World.explored; if (!s) return;
  for (let i = 0; i < s.length; i++) { const v = s.charCodeAt(i) - 48; for (let b = 0; b < 6; b++) if (i * 6 + b < e.length) e[i * 6 + b] = (v >> b) & 1; }
}
