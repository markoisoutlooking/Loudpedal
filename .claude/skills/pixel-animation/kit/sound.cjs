// Our sounds for films: made here from sines, noise and filters. Nothing is recorded or borrowed.
"use strict";
const SR = 48000, TAU = Math.PI * 2;
const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, lerp = (a, b, k) => a + (b - a) * k;
let seed = 7; const rnd = () => { seed = Math.imul(seed ^ seed >>> 15, 1 | seed) + 0x6D2B79F5 | 0; let z = Math.imul(seed ^ seed >>> 7, 61 | seed) ^ seed; return ((z ^ z >>> 14) >>> 0) / 2147483648 - 1; };
// a curve through points [time, value]
const curve = p => t => { if (t <= p[0][0]) return p[0][1]; for (let i = 1; i < p.length; i++) if (t < p[i][0]) return lerp(p[i - 1][1], p[i][1], (t - p[i - 1][0]) / (p[i][0] - p[i - 1][0] || 1e-9)); return p[p.length - 1][1]; };
function band() { let l = 0, b = 0; return (x, f, q) => { const g = 2 * Math.sin(Math.PI * Math.min(f, 9000) / SR); l += g * b; const h = x - l - q * b; b += g * h; return { l, b, h }; }; }
class Mix {
  constructor(len) { this.n = Math.ceil(len * SR); this.L = new Float32Array(this.n); this.R = new Float32Array(this.n); this.S = new Float32Array(this.n); }
  // f(seconds since start) -> sample. pan -1..1, wet: how much goes into the room
  add(t0, dur, f, { pan = 0, wet = .2, dry = 1 } = {}) { const a = Math.round(t0 * SR), l = Math.cos((pan + 1) * Math.PI / 4) * dry, r = Math.sin((pan + 1) * Math.PI / 4) * dry;
    for (let i = 0; i < dur * SR; i++) { const j = a + i; if (j < 0 || j >= this.n) continue; const v = f(i / SR); this.L[j] += v * l; this.R[j] += v * r; this.S[j] += v * wet; } }
  room(decay = 3.2) { // eight echoes that feed each other
    const d = [1601, 1867, 2053, 2251, 2399, 2617, 2797, 3089].map(v => v * 2), q = d.map(v => new Float32Array(v)), lp = new Float32Array(8), g = d.map(v => Math.pow(10, -3 * v / SR / decay));
    for (let i = 0; i < this.n; i++) { let s = 0; const o = []; for (let k = 0; k < 8; k++) { lp[k] += .42 * (q[k][i % d[k]] - lp[k]); o[k] = lp[k] * g[k]; s += o[k]; } for (let k = 0; k < 8; k++) q[k][i % d[k]] = this.S[i] + o[k] - s / 4; this.L[i] += (o[0] + o[2] + o[4] + o[6]) * .5; this.R[i] += (o[1] + o[3] + o[5] + o[7]) * .5; } }
  wav(file, peak = .74) { let m = 0; for (let i = 0; i < this.n; i++) { this.L[i] = Math.tanh(this.L[i]); this.R[i] = Math.tanh(this.R[i]); m = Math.max(m, Math.abs(this.L[i]), Math.abs(this.R[i])); }
    const b = Buffer.alloc(44 + this.n * 4); b.write("RIFF", 0); b.writeUInt32LE(36 + this.n * 4, 4); b.write("WAVEfmt ", 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(2, 22); b.writeUInt32LE(SR, 24); b.writeUInt32LE(SR * 4, 28); b.writeUInt16LE(4, 32); b.writeUInt16LE(16, 34); b.write("data", 36); b.writeUInt32LE(this.n * 4, 40);
    for (let i = 0; i < this.n; i++) { b.writeInt16LE(this.L[i] / m * peak * 32767 | 0, 44 + i * 4); b.writeInt16LE(this.R[i] / m * peak * 32767 | 0, 46 + i * 4); } require("fs").writeFileSync(file, b); }
}
const DO = [0, 2, 4, 5, 7, 9, 11];
const kit = {
  // one whistled note: a sine that slides in, trembles, with breath round it
  note(m, t, f, d, v, o = {}) { let ph = 0; const bp = band(), from = o.from ?? .93, trem = o.trem ?? .011, br = o.breath ?? .05; m.add(t, d + .25, s => { const k = clamp(s / .1), F = f * lerp(from, 1, k * (2 - k)) * (1 + trem * clamp((s - .15) * 4) * Math.sin(TAU * (o.rate ?? 5.1) * s)) * (1 - (o.fall ?? 0) * Math.pow(clamp(s / d), 3)); ph += TAU * F / SR;
    const e = clamp(s / .06) * clamp((d + .2 - s) / .22); return v * e * (Math.sin(ph) * (o.tone ?? 1) + .07 * Math.sin(2 * ph) + br * 9 * bp(rnd(), F, .06).b * .25); }, o); },
  whistle(m, t, f, step, vol, o = {}) { DO.forEach((n, i) => kit.note(m, t + i * step, f * Math.pow(2, n / 12), i === 6 ? step * 2.1 : step * .86, typeof vol === "function" ? vol(i) : vol, { ...o, fall: i === 6 ? .05 : 0 })); },
  // bone set down on metal: short ringing tones and a click, then the lid answers low
  clack(m, t, v, o = {}) { const fs = [940, 1530, 2390, 3470, 5120].map(f => f * (o.pitch ?? 1)); m.add(t, .7, s => 1.7 * v * (fs.reduce((a, f, i) => a + Math.sin(TAU * f * s) * Math.exp(-s * (38 + i * 22)) / (1 + i * .5), 0) * .5 + rnd() * Math.exp(-s * 420) * .9 + (o.lid ?? .5) * (Math.sin(TAU * 127 * s) * Math.exp(-s * 15) + .5 * Math.sin(TAU * 211 * s) * Math.exp(-s * 20))), { wet: .25, ...o }); },
  rattle(m, t, v, n = 5, o = {}) { for (let i = 0; i < n; i++) kit.clack(m, t + i * .055 + Math.abs(rnd()) * .05, v * (.4 + .6 * Math.abs(rnd())), { lid: 0, pitch: .8 + .5 * Math.abs(rnd()), ...o }); },
  step(m, t, v, o) { const b = band(); m.add(t, .5, s => v * (Math.sin(TAU * (62 - 40 * s) * s) * Math.exp(-s * 16) + b(rnd(), 1500, .9).b * .5 * Math.exp(-s * 13) * (.5 + .5 * Math.sin(s * 190))), o); },
  bark(m, t, v, o = {}) { const p = o.pitch ?? 1, a = band(), b = band(); let ph = 0; m.add(t, .32, s => { const f = p * (230 + 210 * Math.sin(Math.PI * clamp(s / .17))); ph += f / SR; const x = (ph % 1 * 2 - 1) * .7 + rnd() * .4; return v * clamp(s / .012) * Math.exp(-s * 11) * (a(x, 720 * p, .35).b + .7 * b(x, 1500 * p, .35).b); }, o); },
  breath(m, t, d, v, o = {}) { const a = band(), b = band(); m.add(t, d, s => { const e = Math.pow(Math.sin(Math.PI * clamp(s / d)), 1.6), x = rnd(); return v * e * (a(x, lerp(o.f0 ?? 900, o.f1 ?? 500, s / d), .5).b + .4 * b(x, 2300, .6).b); }, { wet: .05, ...o }); },
  heart(m, t, v) { for (const [d, k] of [[0, 1], [.2, .7]]) m.add(t + d, .3, s => v * k * Math.sin(TAU * (58 - 55 * s) * s) * Math.exp(-s * 17) * clamp(s / .006), { wet: .05 }); },
  hit(m, t, v, f = 46) { let b = band(); m.add(t, 3.5, s => v * (Math.sin(TAU * (f * s + 9 * (1 - Math.exp(-s * 9)) / 9)) * Math.exp(-s * 1.5) + b(rnd(), 240, .6).l * .8 * Math.exp(-s * 5)), { wet: .4 }); },
  // strings that don't agree: each slides its own way
  dread(m, t, d, vol, fs, o = {}) { fs.forEach((f, i) => { let ph = i, lp = 0; m.add(t, d, s => { ph += f * (1 + (o.slide ?? .04) * (i % 2 ? 1 : -1) * s / d + .003 * Math.sin(s * (3 + i))) / SR; lp += .09 * ((ph % 1 * 2 - 1) - lp); return .7 * lp * vol(s / d) / fs.length * (1 + .25 * Math.sin(s * (5.3 + i * .7))); }, { pan: (i / (fs.length - 1 || 1) - .5) * 1.4, wet: .5 }); }); },
  creak(m, t, d, v, f = 90, o = {}) { let ph = 0; const a = band(), b = band(); m.add(t, d, s => { const k = s / d; ph += f * (1 + .9 * k + .3 * Math.sin(s * 7) + .25 * rnd()) / SR; const x = ph % 1 < .06 ? 1 : 0; return v * Math.sin(Math.PI * k) * (a(x, 780 + 300 * k, .12).b + b(x, 1730, .14).b * .6); }, o); },
  // four cylinders: firing pulses through a pipe. rpm, vol, inside (0 out on the road, 1 in the cabin)
  engine(m, t, d, rpm, vol, inside) { let ph = 0, n = 0, amp = 1, lp = 0, l2 = 0; const a = band(), b = band(); m.add(t, d, s => { const T = t + s, v = vol(T); if (v <= 0) return 0; const q = ph; ph += rpm(T) / 30 / SR; if (Math.floor(ph) !== Math.floor(q)) { n++; amp = .8 + .2 * rnd() + (n % 4 === 0 ? .12 : 0); }
      const u = ph % 1, x = (Math.exp(-u * 7) * 2 - .5) * amp + rnd() * .1 * Math.exp(-u * 4), y = a(x, 130, .5).l * .8 + b(x, 420, .5).b * .4, k = inside(T) ? .07 : .2; lp += k * (y - lp); l2 += k * (lp - l2); return .5 * v * lerp(lp, l2 * 1.3, inside(T)); }, { wet: .03 }); },
  crank(m, t, d, v) { const a = band(); let ph = 0; m.add(t, d, s => { const w = .5 + .5 * Math.sin(TAU * 4.6 * s); ph += (92 + 34 * w - 12 * s) / SR; const x = (ph % 1 * 2 - 1) + .3 * rnd(); return v * clamp(s / .03) * clamp((d - s) / .05) * (.45 + .55 * w) * (a(x, 640 + 200 * w, .4).b + .3 * Math.sin(TAU * 52 * s)); }, { wet: .06 }); },
  insects(m, t, d, vol) { for (let i = 0; i < 7; i++) { const f = 3900 + i * 190 + 60 * rnd(), rate = 15 + i * 1.3, slow = .5 + .11 * i, pan = (i / 6 - .5) * 1.7, p0 = Math.abs(rnd()) * 6; m.add(t, d, s => { const v = vol(t + s); if (v <= 0) return 0; const g = Math.max(0, Math.sin(TAU * slow * s + p0)), c = Math.max(0, Math.sin(TAU * rate * s)); return v * .16 * g * c * c * Math.sin(TAU * f * s); }, { pan, wet: .12 }); } },
  wind(m, t, d, vol) { for (const pan of [-.7, .7]) { const a = band(), b = band(); let p = 0; m.add(t, d, s => { const x = rnd(); p = .97 * p + .03 * x; const g = .6 + .4 * Math.sin(s * .41 + pan * 2) * Math.sin(s * .17 + 1); return .16 * vol(t + s) * g * (a(p * 6, 260 + 120 * g, .35).b + .06 * b(x, 900 + 500 * g, .08).b * g); }, { pan, wet: .1 }); } },
  bird(m, t, v, f, pan) { let ph = 0; m.add(t, .3, s => { ph += TAU * f * (1 + .22 * Math.sin(TAU * 7 * s)) / SR; return v * Math.sin(ph) * Math.pow(Math.sin(Math.PI * clamp(s / .3)), 2); }, { pan, wet: .5 }); },
};
module.exports = { Mix, curve, clamp, lerp, rnd, ...kit };
