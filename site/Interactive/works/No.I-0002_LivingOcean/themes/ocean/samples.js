// 見本の生き物。クレヨンで塗ったような絵をその場で描く（参加者の作品とは別に扱う）。
import { ART, ORDER, template } from './templates.js';
import { maskCanvas } from '../../core/extract.js';

const PALETTES = [
  ['#ff6b35', '#ffd23f', '#3a86ff'], ['#ef476f', '#ffd166', '#06d6a0'], ['#8338ec', '#ff99c8', '#fcf6bd'], ['#118ab2', '#9bf6ff', '#ffadad'],
  ['#2a9d8f', '#e9c46a', '#e76f51'], ['#f72585', '#4cc9f0', '#b8f2e6'], ['#43aa8b', '#f9c74f', '#f3722c'], ['#5e60ce', '#80ffdb', '#ffc6ff'],
];
function random(seed) { let s = seed * 2654435761 >>> 0 || 1; return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return (s >>> 0) / 4294967296; }; }
const EYES = { fish: [[50, 76, 6]], shark: [[36, 72, 4]], jellyfish: [[104, 62, 5], [137, 62, 5]], squid: [[145, 68, 4.5], [145, 90, 4.5]], turtle: [[24, 69, 4], [24, 89, 4]], ray: [[34, 69, 3.6], [34, 89, 3.6]], anemone: [[106, 112, 5], [135, 112, 5]] };

// g は「輪郭の座標（mm）」に合わせてあること
export function crayon(g, type, seed) {
  const r = random(seed * 97 + 13), t = template(type), [base, second, accent] = PALETTES[(seed * 3 + t.code) % PALETTES.length], path = new Path2D(t.outline);
  g.save(); g.clip(path); g.lineCap = g.lineJoin = 'round';
  // 何度も往復して塗った跡
  const scribble = (color, width, gap, angle, alpha) => {
    g.save(); g.translate(ART.w / 2, ART.h / 2); g.rotate(angle); g.strokeStyle = color; g.lineWidth = width; g.globalAlpha = alpha; g.beginPath();
    for (let y = -150; y < 150; y += gap) { g.moveTo(-150, y + r() * 2); for (let x = -150; x < 150; x += 24) g.lineTo(x + r() * 6, y + (r() - 0.5) * gap * 1.5); }
    g.stroke(); g.restore();
  };
  g.fillStyle = base; g.globalAlpha = 0.55; g.fillRect(0, 0, ART.w, ART.h); g.globalAlpha = 1;
  const lean = -0.5 + r() * 0.4;
  scribble(base, 3.4, 3.1, lean, 0.75); scribble(base, 2.2, 4.4, lean + 0.25, 0.6);
  const kind = (seed + t.code) % 4;
  g.strokeStyle = g.fillStyle = second;
  if (kind === 0) for (let x = 44 + r() * 10; x < 235; x += 27) { g.globalAlpha = 0.9; g.lineWidth = 9; g.beginPath(); g.moveTo(x, -5); for (let y = 0; y <= 165; y += 11) g.lineTo(x + Math.sin(y * 0.05) * 6 + (r() - 0.5) * 2, y); g.stroke(); }
  if (kind === 1) for (let i = 0; i < 64; i++) { g.globalAlpha = 0.9; g.beginPath(); g.ellipse(r() * 241, r() * 158, 3.4 + r() * 4, 3.2 + r() * 4, r() * 3, 0, 7); g.fill(); }
  if (kind === 2) for (let y = 8 + r() * 8; y < 158; y += 20) { g.globalAlpha = 0.9; g.lineWidth = 6.5; g.beginPath(); for (let x = -5; x < 246; x += 7) g.lineTo(x, y + ((x / 7 | 0) % 2 ? 5 : -5) + (r() - 0.5) * 1.6); g.stroke(); }
  if (kind === 3) for (let i = 0; i < 26; i++) { const x = r() * 241, y = r() * 158, s = 5 + r() * 5, a = r() * 6; g.globalAlpha = 0.95; g.beginPath(); for (let k = 0; k < 10; k++) { const q = k % 2 ? s * 0.45 : s, o = a + k * Math.PI / 5; g.lineTo(x + Math.cos(o) * q, y + Math.sin(o) * q); } g.closePath(); g.fill(); }
  g.globalAlpha = 0.95; g.strokeStyle = accent; g.lineWidth = 2.6;
  for (const d of t.guides) g.stroke(new Path2D(d));
  // 紙の目。白い粒を散らしてクレヨンのかすれを出す
  g.fillStyle = '#fff'; for (let i = 0; i < 2600; i++) { g.globalAlpha = 0.1 + r() * 0.3; g.fillRect(r() * 241, r() * 158, 0.5 + r() * 0.9, 0.4 + r() * 0.5); }
  g.globalAlpha = 1;
  for (const [x, y, s] of EYES[type]) { g.fillStyle = '#fff'; g.beginPath(); g.ellipse(x, y, s * 1.15, s, 0.2, 0, 7); g.fill(); g.strokeStyle = '#1b1b1f'; g.lineWidth = 1.2; g.stroke(); g.fillStyle = '#1b1b1f'; g.beginPath(); g.arc(x - s * 0.2, y + s * 0.1, s * 0.52, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x - s * 0.4, y - s * 0.15, s * 0.17, 0, 7); g.fill(); }
  g.restore();
}
export function sampleCanvas(type, seed, width = 1024) {
  const t = template(type), k = width / ART.w, c = new OffscreenCanvas(width, Math.round(width * ART.h / ART.w)), g = c.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
  g.save(); g.scale(k, k); crayon(g, type, seed); g.strokeStyle = '#26262b'; g.lineWidth = t.line; g.lineJoin = 'round'; g.stroke(new Path2D(t.outline)); g.restore();
  g.globalCompositeOperation = 'destination-in'; g.drawImage(maskCanvas(t, width), 0, 0);
  return c;
}
// 1回目に登場する14体の顔ぶれ
export const sampleList = Array.from({ length: 14 }, (_, i) => ({ type: ['fish', 'turtle', 'jellyfish', 'anemone', 'shark', 'ray', 'squid'][i % 7], seed: i + 1 })).filter((s) => ORDER.includes(s.type));
