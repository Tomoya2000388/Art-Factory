// 生き物ごとの泳ぎ方。長さは画面の高さ＝1、時間は秒。左向きが yaw=0、右向きが yaw=π。
import { ART } from './templates.js';
const TAU = Math.PI * 2, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), rnd = (a, b) => a + Math.random() * (b - a);
const near = (v, to, k, dt) => v + (to - v) * (1 - Math.exp(-k * dt));
export const FLOOR = 0.905, FALL = 2.4;
const HALF_H = ART.h / ART.w / 2, FOOT = (152 - ART.h / 2) / ART.w;

// speed：ふだんの速さ、turn：向きを変える速さ、beat：ひれを動かす速さ、wave：体の波の大きさ
const SWIM = {
  fish: { speed: 0.075, turn: 2.3, beat: 7.5, wave: 0.62, tilt: 0.5 },
  shark: { speed: 0.095, turn: 0.85, beat: 3.1, wave: 0.5, tilt: 0.32 },
  squid: { speed: 0.05, turn: 1.3, beat: 3, wave: 0.16, tilt: 0.45 },
  turtle: { speed: 0.05, turn: 0.75, beat: 1.9, wave: 0.05, tilt: 0.5 },
  ray: { speed: 0.07, turn: 0.8, beat: 2.5, wave: 0.1, tilt: 0.42 },
};
// 絵の中で体が占める大きさ（横・縦の半分。絵の横幅＝1）。建物の壁に当たる所を決める
const EXTENT = { fish: [0.42, 0.29], shark: [0.475, 0.295], jellyfish: [0.277, 0.293], squid: [0.465, 0.225], turtle: [0.462, 0.312], ray: [0.45, 0.298], anemone: [0.362, 0.305] };
const extent = (a, w) => { const s = a.size || w.body(a.type).size * w.unit, e = EXTENT[a.type]; return [e[0] * s * Math.max(0.35, Math.abs(Math.cos(a.yaw || 0))), e[1] * s]; };
// 壁に入らないよう、やわらかく押し戻す。押され続けたら行き先を変える
function avoid(a, w, dt, leaving) {
  if (!w.wall || (leaving && a.clock > 14)) return; const [l, h] = extent(a, w), p = w.wall.push(a.x, a.y, l, h, leaving); if (!p) return;
  const k = 1 - Math.exp(-9 * dt); a.x += p[0] * k; a.y += p[1] * k; if (p[1] * a.vy < 0) a.vy *= Math.exp(-4 * dt);
  a.press = Math.hypot(p[0], p[1]) > 0.006 ? (a.press || 0) + dt : 0; if (!leaving && a.press > 1) { a.press = 0; a.goal = 0; }
}
// 壁に当たらずに行ける目標を探す。今の目標で行けるなら、そのまま
function reach(a, w, left, right, top, bottom) {
  if (!w.wall) return; const e = EXTENT[a.type], s = a.size || w.body(a.type).size * w.unit, l = e[0] * s, h = e[1] * s; let best = -9, to = null;
  for (let i = 0; i < 24; i++) { const x = i ? rnd(left, Math.max(left, right)) : a.tx, y = i ? clamp(a.y + rnd(-0.4, 0.4), top, bottom) : a.ty, c = Math.min(0.015, w.wall.clear(a.x, a.y, x, y, l, h)) + Math.min(0.015, Math.hypot(x - a.x, y - a.y) * 0.05); if (c > best) { best = c; to = [x, y]; } if (c >= 0.0299) break; }
  [a.tx, a.ty] = to;
}
// 待ち列から出てきた直後（または再開した時）の位置と向き
export function place(a, w, resume) {
  const b = w.body(a.type), m = b.size * w.unit * 0.55;
  Object.assign(a, {
    depth: b.settles ? rnd(0.1, 0.5) : 0.03, yaw: Math.random() < 0.5 ? 0 : Math.PI, spin: 0, bend: 0, roll: 0, phase: rnd(0, TAU), amp: 1, pulse: 0, pace: rnd(0.85, 1.15), seed: Math.random(),
    vx: 0, vy: 0, clock: 0, goal: 0, tx: 0, ty: 0, burst: 0, wait: rnd(0.5, 2), fade: 1, splashed: !!resume, grow: 1,
    x: a.spot ? a.spot.x : rnd(Math.min(m, w.aspect / 2), Math.max(w.aspect - m, w.aspect / 2)), y: -b.size * w.unit * 0.55,
  });
  if (a.type === 'jellyfish' || a.type === 'anemone') a.yaw = 0;
  // 建物の形がある時は、その場所の天井から落ちてくる。壁のない列は避ける
  if (!a.spot) if (w.wall) { const s = b.size * w.unit, e = EXTENT[a.type]; a.x = w.wall.entry(e[0] * s, e[1] * s); }
  a.from = Math.min(0.6, w.top(a.x)); a.y += a.from;
  if (resume) {
    a.y = rnd(0.2, 0.7);
    if (Number.isFinite(resume.x)) { a.x = clamp(resume.x, 0, 1) * w.aspect; a.y = resume.y; a.depth = resume.depth ?? a.depth; a.yaw = resume.yaw ?? a.yaw; }
    if (a.state === 'settled') { a.x = a.spot.x; a.y = bedY(a, w); }
  } else { a.vy = 0.82; }
  a.turn = a.depth / 1.9;
}
// 手前と奥を、だれもが同じ割合で行き来する。入った時はいちばん手前にいて、約50秒ごとにまた手前へ来る
const ROUND = 50;
function drift(a, dt) { a.turn += dt * a.pace / ROUND; const t = a.turn % 1; a.depth = near(a.depth, 0.95 * (t < 0.5 ? 2 * t : 2 - 2 * t), 0.6, dt); }
// 根元が着く高さと、その時の絵の中心
export const groundY = (a) => a.spot?.y ?? FLOOR + 0.045 * (1 - a.depth * 2);
const bedY = (a, w) => groundY(a) - FOOT * w.body(a.type).size * w.unit;

// 1歩進める。出来事（入水・退場完了）は w.splash / w.gone で知らせる
export function update(a, dt, w) {
  a.clock += dt;
  const type = a.type;
  if (type === 'jellyfish') pulse(a, dt, 0.52 * a.pace); else if (type !== 'anemone') a.phase += dt * SWIM[type].beat * a.pace * (0.55 + 0.9 * a.amp);
  if (type === 'anemone') a.phase += dt * 0.9 * a.pace;
  if (a.state === 'falling') return fall(a, dt, w);
  if (a.state === 'leaving') return leave(a, dt, w);
  if (type === 'anemone') return a.state === 'settled' ? sit(a, dt, w) : seek(a, dt, w);
  if (type === 'jellyfish') return float(a, dt, w);
  swim(a, dt, w);
}
// 天井より上へ行かせない。傾いた天井では、なめらかに押し下げる
function under(a, w, top, bottom, dt) { if (w.wall) return clamp(a.y, Math.min(a.y, top), Math.max(bottom, near(a.y, bottom, 3, dt))); const low = Math.min(bottom - 0.05, top + w.low(a.x)); return Math.min(bottom, a.y < low ? Math.max(top, near(a.y, low, 3, dt)) : a.y); }
function fall(a, dt, w) {
  const drop = 0.55 + 0.25 * a.seed;
  if (!a.splashed && a.y > (a.from || 0) + 0.03) { a.splashed = true; w.splash(a); }
  // 水の抵抗でだんだん遅くなる
  a.vy = near(a.vy, 0.06, a.splashed ? 2.3 - drop : 0.2, dt);
  a.y += a.vy * dt; a.x += Math.sin(a.clock * 3 + a.seed * 9) * 0.012 * dt * (a.spot ? 0.3 : 1);
  a.amp = near(a.amp, 0.6 + a.vy, 4, dt); a.roll = near(a.roll, Math.sin(a.clock * 5 + a.seed * 6) * 0.16 * clamp(a.vy * 2, 0, 1), 4, dt);
  let landed = false; if (a.spot) a.y = Math.min(a.y, bedY(a, w)); else if (w.wall) { const [l, h] = extent(a, w), y = w.wall.under(a.x, l) - h - 0.012; if (a.y > y && a.y > a.from + h) { a.y = near(a.y, y, 6, dt); landed = true; } }
  if (a.clock > FALL || landed) { a.state = a.spot ? 'seek' : 'swim'; a.goal = 0; a.clock = 0; }
}
function aim(a, w) {
  const s = w.body(a.type).size * w.unit * 0.42, left = s, right = w.aspect - s;
  // 今向いている側へ大きく進むことが多く、ときどき引き返す
  const facing = a.yaw > Math.PI / 2 ? 1 : -1, go = Math.random() < 0.78 ? facing : -facing;
  a.tx = right > left ? clamp(a.x + go * rnd(0.35, 1.3), left, right) : w.aspect / 2;
  if (Math.abs(a.tx - a.x) < 0.12 && right > left) a.tx = a.x - w.aspect / 2 > 0 ? rnd(left, w.aspect * 0.5) : rnd(w.aspect * 0.5, right);
  a.ty = clamp(a.y + rnd(-0.28, 0.28), 0.13 + w.low(a.tx), a.type === 'ray' ? 0.8 : 0.74);
  reach(a, w, left, right, 0.1, a.type === 'ray' ? 0.8 : 0.78); a.goal = rnd(6, 15);
}
// 退場は、時間がたつほど少しずつ速くする。横に長い画面でも待たせない
const hurry = (a, w) => (1 + clamp((a.clock - 2) / 8, 0, 1.5)) * clamp(w.aspect / 1.78, 1, 2);
function swim(a, dt, w, out) {
  const s = SWIM[a.type], b = w.body(a.type);
  a.goal -= dt;
  if (!out && (a.goal <= 0 || Math.hypot(a.tx - a.x, a.ty - a.y) < 0.07)) aim(a, w);
  // 速さ：魚は短い加速と惰性、イカは噴射と滑走、ほかはゆったり
  a.wait -= dt; let want = s.speed * a.pace * (out ? hurry(a, w) * 1.7 : 1);
  if (a.type === 'fish') { if (a.wait <= 0) { a.burst = 1; a.wait = rnd(1.1, 3.6); } a.burst = near(a.burst, 0, 1.9, dt); want *= 0.75 + 2.1 * a.burst; a.amp = near(a.amp, 0.28 + 1.0 * a.burst + (out ? 0.3 : 0), 7, dt); }
  else if (a.type === 'squid') { if (a.wait <= 0) { a.burst = 1; a.wait = rnd(2, 3.8); } a.burst = near(a.burst, 0, 1.5, dt); a.pulse = near(a.pulse, a.burst > 0.55 ? 1 : 0, 9, dt); want *= 0.5 + 5.2 * a.burst * a.burst; a.amp = near(a.amp, 1 - 0.6 * a.burst, 4, dt); }
  else if (a.type === 'turtle') { a.pulse = Math.sin(a.phase); want *= 0.8 + 0.5 * Math.max(0, Math.cos(a.phase)); a.amp = near(a.amp, 0.9, 2, dt); }
  else a.amp = near(a.amp, 0.85 + 0.15 * Math.sin(a.clock * 0.4), 2, dt);
  a.v = near(a.v || 0, want, a.type === 'squid' || a.type === 'fish' ? 5 : 1.6, dt);

  const dx = a.tx - a.x, facing = Math.cos(a.yaw) < 0 ? 1 : -1;
  let goal = a.face ?? (facing > 0 ? Math.PI : 0);
  if (Math.abs(dx) > 0.05) goal = dx > 0 ? Math.PI : 0;
  a.face = goal;
  // 向きは急に変えず、頭から先に曲がる。サメは大きな弧を描く
  const gap = goal - a.yaw, spin = clamp(gap * 2.6, -s.turn, s.turn) * a.pace;
  a.spin = near(a.spin, spin, 3.2, dt); a.yaw += a.spin * (1 + 0.9 * Math.sin(a.yaw) ** 2) * dt;
  a.bend = near(a.bend, clamp(-a.spin * 0.75, -1.15, 1.15), 3.5, dt);
  const ahead = -Math.cos(a.yaw) * a.v;
  let vy = clamp((a.ty - a.y) * 0.5, -1, 1) * a.v * (s.tilt + 0.25);
  // 近くの仲間とはゆるく間をあけ、同じ種類どうしは少しだけ寄る
  for (const o of w.actors) {
    if (o === a || o.state === 'falling') continue;
    const ox = a.x - o.x, oy = a.y - o.y, d = Math.hypot(ox, oy * 1.3) + 0.001, r = (b.size + w.body(o.type).size) * w.unit * 0.36;
    if (d < r && Math.abs(a.depth - o.depth) < 0.45) { const k = (1 - d / r); vy += (oy >= 0 ? 1 : -1) * k * 0.035; a.depth += Math.sign(a.depth - o.depth || 1) * k * 0.05 * dt; }
    else if (a.type === 'fish' && o.type === 'fish' && d < 0.5 && !out) vy += -oy * 0.05;
  }
  a.vy = near(a.vy, vy, 1.8, dt); a.vx = ahead;
  const [fx, fy] = w.flow(a.x, a.y);
  a.x += (ahead + fx) * dt; a.y += (a.vy + fy) * dt;
  // 向きを変える間は奥行きにも動くので、弧を描いて見える
  if (!out) drift(a, dt); a.depth = clamp(a.depth + Math.sin(a.yaw) * a.v * 0.9 * dt, 0, 1);
  a.roll = near(a.roll, clamp(-a.vy / (a.v + 0.03) * s.tilt, -0.5, 0.5) * Math.cos(a.yaw), 2.4, dt);
  avoid(a, w, dt, out);
  if (!out) { a.y = under(a, w, 0.08, 0.84, dt); const m = b.size * w.unit * 0.2; if (w.aspect > 2 * m) a.x = clamp(a.x, m, w.aspect - m); }
}
// クラゲ：すばやく縮み、ゆっくり広がる
function pulse(a, dt, rate) {
  a.phase += dt * rate * TAU; const t = (a.phase / TAU) % 1;
  a.pulse = t < 0.28 ? Math.sin(t / 0.28 * Math.PI / 2) : Math.cos((t - 0.28) / 0.72 * Math.PI / 2) ** 1.2; a.push = t < 0.28 ? 1 : 0;
}
function float(a, dt, w, out) {
  a.goal -= dt;
  if (a.goal <= 0) { a.ty = Math.max(rnd(0.2, 0.66), 0.16 + w.low(a.x)); a.tx = clamp(a.x + rnd(-0.4, 0.4), 0.12 * w.unit, w.aspect - 0.12 * w.unit); reach(a, w, 0.12 * w.unit, w.aspect - 0.12 * w.unit, 0.16, 0.7); a.goal = rnd(8, 18); }
  const up = out ? 1 : clamp((a.y - a.ty) * 5 + 0.45, 0.06, 1);
  a.vy += (-a.push * 0.3 * up + 0.018) * dt; a.vy *= Math.exp(-1.15 * dt);
  a.vx = near(a.vx, clamp((a.tx - a.x) * 0.12, -0.022, 0.022) * (out ? 3 * hurry(a, w) : 1), 0.8, dt);
  for (const o of w.actors) if (o !== a && o.type === 'jellyfish') { const ox = a.x - o.x, d = Math.hypot(ox, a.y - o.y); if (d < 0.2 * w.unit) a.vx += Math.sign(ox || 1) * 0.02 * dt; }
  if (!out) drift(a, dt); const [fx, fy] = w.flow(a.x, a.y); a.x += (a.vx + fx * 1.4) * dt; a.y += (a.vy + fy) * dt;
  a.yaw = 0.42 * Math.sin(a.clock * 0.23 + a.seed * 9); a.roll = near(a.roll, clamp((a.vx + fx) * 6, -0.3, 0.3) + 0.08 * Math.sin(a.clock * 0.5 + a.seed * 5), 1, dt); a.amp = 1;
  avoid(a, w, dt, out); if (!out) a.y = under(a, w, 0.1, 0.8, dt);
}
// イソギンチャク：予約した場所へ漂いながら降りて、根元を着ける
function seek(a, dt, w) {
  const by = bedY(a, w), dx = a.spot.x - a.x, dy = by - a.y;
  a.vx = near(a.vx, clamp(dx * 0.6, -0.07, 0.07) + Math.sin(a.clock * 1.3 + a.seed * 7) * 0.022 * clamp(dy * 5, 0, 1), 1.6, dt); a.vy = near(a.vy, clamp(dy * 0.7, 0.012, 0.085), 1.6, dt);
  a.x += a.vx * dt; a.y = Math.min(by, a.y + a.vy * dt); a.amp = near(a.amp, 1.5, 1, dt);
  a.roll = near(a.roll, clamp(a.vx * 3, -0.2, 0.2) * clamp(dy * 5, 0, 1), 2, dt);
  if (dy < 0.004 && Math.abs(dx) < 0.004) { a.state = 'settled'; a.clock = 0; }
}
function sit(a, dt, w) { a.x = near(a.x, a.spot.x, 2, dt); a.y = near(a.y, bedY(a, w), 2, dt); a.roll = near(a.roll, 0, 2, dt); a.amp = near(a.amp, 1, 1, dt); a.vx = a.vy = 0; }
function leave(a, dt, w) {
  const m = w.body(a.type).size * w.unit * 0.62;
  if (!a.exit) { a.exit = a.type === 'jellyfish' || a.type === 'anemone' ? (a.x > w.aspect / 2 ? 1 : -1) : (Math.cos(a.yaw) < 0 ? 1 : -1); a.clock = 0; a.way = null; if (w.wall) { const e = w.wall.exit(a.x, a.y, ...extent(a, w), a.exit); a.exit = e.dir; a.way = e.y; } }
  if (a.type === 'anemone') { a.vx = near(a.vx, a.exit * 0.1 * hurry(a, w) * clamp(a.clock / 3, 0, 1), 1, dt); a.vy = near(a.vy, a.y > (a.way ?? 0.55) ? -0.07 : 0.01, 0.9, dt); a.x += a.vx * dt; a.y += a.vy * dt + Math.sin(a.clock * 1.4) * 0.008 * dt; a.roll = near(a.roll, a.exit * 0.28, 0.8, dt); a.amp = near(a.amp, 1.6, 1, dt); avoid(a, w, dt, true); }
  else if (a.type === 'jellyfish') { a.goal = 9; a.tx = a.x + a.exit; if (a.way != null) a.ty = a.way; float(a, dt, w, true); }
  else { a.tx = a.exit > 0 ? w.aspect + 2 : -2; a.ty = a.way ?? clamp(a.y, 0.15, 0.75); swim(a, dt, w, true); }
  if (a.x < -m || a.x > w.aspect + m || a.y < -m * 2 * HALF_H - 0.12) w.gone(a);
}
