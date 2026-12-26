// Askfall: Öppen värld — grundverktyg (canvas, slump, sprite-cache, inmatning)
'use strict';
const W = 480, H = 270, TILE = 16;
const OUTLINE = '#0b080d';

// ---------- slump ----------
function hash2(x, y, s) {
  let h = (x * 374761393 + y * 668265263 + (s | 0) * 1442695041) | 0;
  h = (h ^ (h >>> 13)) * 1274126177 | 0;
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
function mkRng(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function vnoise(x, y, s) {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const a = hash2(xi, yi, s), b = hash2(xi + 1, yi, s), c = hash2(xi, yi + 1, s), d = hash2(xi + 1, yi + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function fbm(x, y, s) { return vnoise(x, y, s) * 0.6 + vnoise(x * 2.1, y * 2.1, s + 7) * 0.28 + vnoise(x * 4.3, y * 4.3, s + 13) * 0.12; }
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const dist = (ax, ay, bx, by) => Math.hypot(bx - ax, by - ay);
function angDiff(a, b) { let d = a - b; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; }

// ---------- canvas ----------
function mkCanvas(w, h) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); g.imageSmoothingEnabled = false; c.g = g; return c;
}
// En pixelpensel som ritar hela pixlar
function P(g) {
  return {
    g,
    r(x, y, w, h, c) { g.fillStyle = c; g.fillRect(x | 0, y | 0, w | 0, h | 0); },
    p(x, y, c) { g.fillStyle = c; g.fillRect(x | 0, y | 0, 1, 1); },
    // rad av pixlar ur en sträng, tecken -> palett
    row(x, y, s, pal) {
      for (let i = 0; i < s.length; i++) { const c = pal[s[i]]; if (c) { g.fillStyle = c; g.fillRect(x + i, y, 1, 1); } }
    },
    grid(x, y, rows, pal, flip) {
      for (let j = 0; j < rows.length; j++) {
        const s = rows[j], n = s.length;
        for (let i = 0; i < n; i++) {
          const c = pal[s[i]]; if (!c) continue;
          g.fillStyle = c; g.fillRect(x + (flip ? n - 1 - i : i), y + j, 1, 1);
        }
      }
    },
    // linje med heltalspixlar
    line(x0, y0, x1, y1, c) {
      x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
      g.fillStyle = c;
      let dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1, e = dx + dy;
      for (;;) {
        g.fillRect(x0, y0, 1, 1);
        if (x0 === x1 && y0 === y1) break;
        const e2 = 2 * e;
        if (e2 >= dy) { e += dy; x0 += sx; }
        if (e2 <= dx) { e += dx; y0 += sy; }
      }
    },
    // fylld ellips med hela pixlar
    ell(cx, cy, rx, ry, c) {
      g.fillStyle = c;
      for (let y = -ry; y <= ry; y++) {
        const w = Math.floor(rx * Math.sqrt(Math.max(0, 1 - (y * y) / (ry * ry + 0.0001))) + 0.35);
        g.fillRect(Math.round(cx) - w, Math.round(cy) + y, w * 2 + 1, 1);
      }
    }
  };
}
// Lägger en mörk kontur runt allt som är ritat på duken (1 px, fyra håll)
function outlineCanvas(c, col) {
  const w = c.width, h = c.height, g = c.g;
  const src = g.getImageData(0, 0, w, h), d = src.data;
  const out = g.createImageData(w, h), o = out.data;
  const cc = hexRGB(col || OUTLINE);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4;
    if (d[i + 3] > 0) { o[i] = d[i]; o[i + 1] = d[i + 1]; o[i + 2] = d[i + 2]; o[i + 3] = 255; continue; }
    if ((x > 0 && d[i - 1] > 0) || (x < w - 1 && d[i + 7] > 0) || (y > 0 && d[i - w * 4 + 3] > 0) || (y < h - 1 && d[i + w * 4 + 3] > 0)) {
      o[i] = cc[0]; o[i + 1] = cc[1]; o[i + 2] = cc[2]; o[i + 3] = 255;
    }
  }
  g.putImageData(out, 0, 0);
  return c;
}
function hexRGB(h) { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
// Enfärgad silhuett av en sprite (för träffblink)
function tintCanvas(src, col) {
  const c = mkCanvas(src.width, src.height);
  c.g.drawImage(src, 0, 0);
  c.g.globalCompositeOperation = 'source-in';
  c.g.fillStyle = col; c.g.fillRect(0, 0, c.width, c.height);
  return c;
}
// Sprite-cache: nyckel -> duk (ritas en gång, med kontur)
const SPR = new Map();
function sprite(key, w, h, draw, noOutline) {
  let c = SPR.get(key);
  if (c) return c;
  c = mkCanvas(w, h);
  draw(P(c.g), c.g);
  if (!noOutline) outlineCanvas(c);
  SPR.set(key, c);
  return c;
}
const TINTS = new Map();
function tinted(key, src, col) {
  const k = key + '|' + col; let c = TINTS.get(k);
  if (!c) { c = tintCanvas(src, col); TINTS.set(k, c); }
  return c;
}

// ---------- inmatning ----------
const Keys = {}, Pressed = {};
const KEYMAP = {
  ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
  KeyJ: 'light', KeyK: 'heavy', Space: 'roll', KeyL: 'roll', KeyU: 'bolt', KeyI: 'wrath', KeyO: 'skill1', KeyP: 'skill2',
  KeyE: 'use', KeyF: 'flask', KeyM: 'map', Tab: 'char', KeyC: 'char', Escape: 'pause', Enter: 'ok',
  KeyZ: 'light', KeyX: 'heavy', KeyQ: 'flask'
};
addEventListener('keydown', e => {
  const k = KEYMAP[e.code];
  if (k) { if (!Keys[k]) Pressed[k] = true; Keys[k] = true; e.preventDefault(); }
  Pressed.any = true;
});
addEventListener('keyup', e => { const k = KEYMAP[e.code]; if (k) { Keys[k] = false; e.preventDefault(); } });
addEventListener('blur', () => { for (const k in Keys) Keys[k] = false; });
function hit(k) { return !!Pressed[k]; }
function clearPressed() { for (const k in Pressed) delete Pressed[k]; }
