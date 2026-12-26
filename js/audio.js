// Askfall: Öppen värld — ljud helt i WebAudio (inga filer): effekter och en låg vinddrönare
'use strict';
let AC = null, MASTER = null, sndOn = true;
function audioInit() {
  if (AC) { if (AC.state === 'suspended') AC.resume(); return; }
  try {
    AC = new (window.AudioContext || window.webkitAudioContext)(); MASTER = AC.createGain(); MASTER.gain.value = 0.5; MASTER.connect(AC.destination);
    // drönare: två svävande sågtänder genom lågpass + vindbrus
    const lp = AC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 170; const dg = AC.createGain(); dg.gain.value = 0.07; lp.connect(dg); dg.connect(MASTER);
    [36.7, 36.95, 55.2].forEach(f => { const o = AC.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.connect(lp); o.start(); });
    const lfo = AC.createOscillator(), lg = AC.createGain(); lfo.frequency.value = 0.07; lg.gain.value = 60; lfo.connect(lg); lg.connect(lp.frequency); lfo.start();
    const nb = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate), d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const ns = AC.createBufferSource(); ns.buffer = nb; ns.loop = true; const bp = AC.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 420; bp.Q.value = 0.6; const ng = AC.createGain(); ng.gain.value = 0.035;
    const l2 = AC.createOscillator(), l2g = AC.createGain(); l2.frequency.value = 0.11; l2g.gain.value = 0.02; l2.connect(l2g); l2g.connect(ng.gain); l2.start();
    ns.connect(bp); bp.connect(ng); ng.connect(MASTER); ns.start(); audioInit.noise = nb;
  } catch (e) { AC = null; }
}
addEventListener('keydown', audioInit); addEventListener('pointerdown', audioInit);
function tone(f0, f1, dur, vol, type, delay) {
  if (!AC || !sndOn) return; const t = AC.currentTime + (delay || 0), o = AC.createOscillator(), g = AC.createGain();
  o.type = type || 'sine'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0008, t + dur); o.connect(g); g.connect(MASTER); o.start(t); o.stop(t + dur + 0.02);
}
function noise(dur, freq, vol, q, delay, f1) {
  if (!AC || !sndOn || !audioInit.noise) return; const t = AC.currentTime + (delay || 0), s = AC.createBufferSource(), b = AC.createBiquadFilter(), g = AC.createGain();
  s.buffer = audioInit.noise; b.type = 'bandpass'; b.frequency.setValueAtTime(freq, t); if (f1) b.frequency.exponentialRampToValueAtTime(f1, t + dur); b.Q.value = q || 1;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0008, t + dur); s.connect(b); b.connect(g); g.connect(MASTER); s.start(t, Math.random()); s.stop(t + dur + 0.02);
}
const Sfx = {
  swing(h) { noise(h ? 0.22 : 0.13, h ? 500 : 900, h ? 0.3 : 0.2, 1.2, 0, h ? 180 : 2400); },
  hit(h) { noise(0.09, 1400, 0.3, 0.8); tone(h ? 150 : 220, 60, h ? 0.16 : 0.1, 0.3, 'square'); },
  slam() { tone(90, 30, 0.3, 0.5, 'sine'); noise(0.25, 200, 0.35, 0.7, 0, 60); },
  roll() { noise(0.2, 600, 0.12, 0.8, 0, 200); },
  hurt() { tone(300, 90, 0.2, 0.3, 'sawtooth'); noise(0.12, 800, 0.25); },
  die() { tone(220, 40, 0.9, 0.4, 'sawtooth'); this.bell(0.5); },
  kill() { noise(0.2, 700, 0.3, 0.7, 0, 150); tone(120, 40, 0.25, 0.35, 'square'); },
  clang() { tone(1900, 1500, 0.18, 0.2, 'square'); tone(2850, 2400, 0.14, 0.12, 'square'); noise(0.05, 4000, 0.2); },
  bolt() { tone(900, 300, 0.2, 0.22, 'triangle'); noise(0.15, 3000, 0.08, 2); },
  heal() { tone(440, 660, 0.2, 0.2, 'triangle'); tone(660, 880, 0.25, 0.15, 'triangle', 0.1); },
  soul() { tone(1300, 1800, 0.07, 0.07, 'sine'); },
  lvl() { [392, 494, 587, 784].forEach((f, i) => tone(f, f, 0.3, 0.2, 'triangle', i * 0.09)); this.bell(0.3); },
  wrath() { tone(70, 220, 0.5, 0.5, 'sawtooth'); noise(0.6, 300, 0.4, 0.6, 0, 1800); },
  holy() { [523, 659, 784].forEach((f, i) => tone(f, f, 0.5, 0.14, 'sine', i * 0.05)); },
  growl(t) { if (t === 'hund') { tone(110, 70, 0.3, 0.25, 'sawtooth'); } else if (t === 'riddare') { tone(70, 50, 0.4, 0.3, 'square'); } else { tone(300, 200, 0.5, 0.12, 'sawtooth'); } },
  spit() { noise(0.15, 500, 0.2, 2, 0, 1200); },
  splat() { noise(0.2, 400, 0.25, 0.8, 0, 100); },
  bell(v) { const vol = v || 0.4; [0.5, 1, 2, 2.4, 3, 4.2, 5.4].forEach((k, i) => tone(110 * k, 110 * k, 2.6 / (1 + i * 0.4), vol / (1 + i * 0.8), 'sine')); },
  ui() { tone(520, 520, 0.05, 0.12, 'triangle'); }, ok() { tone(392, 392, 0.08, 0.15, 'triangle'); tone(587, 587, 0.14, 0.15, 'triangle', 0.07); }, no() { tone(160, 120, 0.12, 0.15, 'square'); },
  chest() { tone(200, 300, 0.12, 0.2, 'square'); tone(600, 900, 0.3, 0.15, 'triangle', 0.1); },
  thunder() { noise(1.6, 120, 0.5, 0.5, 0, 40); }
};
