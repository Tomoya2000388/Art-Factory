// 会場で見せる上映ウィンドウ。操作の部品は一切出さず、管理画面からの知らせで動く。
import { Stage } from './stage.js';
import { Sound } from './audio.js';
import { Bus, Inbox, uid } from '../core/bus.js';
import { read } from '../core/db.js';
import { readBuilding } from '../core/building.js';
import { clean, isFlat, flat } from '../core/warp.js';
import { guideCanvas } from '../core/guide.js';
import { drawMesh } from '../core/warp-draw.js';
import * as theme from '../themes/ocean/theme.js';

const canvas = document.getElementById('c'), me = uid(), inbox = new Inbox(), sound = new Sound();
let project = null, stage = null, works = new Map(), loading = 0, dirty = false, logoAsset = null, wallKey = '', entered = 0, splashes = 0, failed = new Set();
const live = { until: 0 }, marks = document.getElementById('marks'); let warpKey = '', guideKey = '';
const blobOf = (id) => read(async (t) => (await t.assets.get(id))?.blob);

const bus = new Bus('show', async (m) => {
  if (m.kind === 'hello') return report();
  if (m.kind === 'close') return close();
  if (m.kind === 'switch') return load(m.projectId);
  if (m.kind === 'resync') return load(m.projectId, true);
  if (m.kind === 'erased') { if (m.projectId === project?.id) { stage.clear(); sound.clear(); project = null; inbox.projectId = null; } return; }
  if (m.kind === 'warp') { if (m.projectId === project?.id) { Object.assign(live, { on: !!m.on, mesh: clean(m.mesh), view: m.view, picked: m.picked, until: m.view === 'off' ? 0 : performance.now() + 3500 }); if (m.view === 'off' && m.mesh) project.warp = { ...project.warp, on: live.on, mesh: live.mesh }; warp(); } return; }
  if (m.kind === 'audition') return audition(m);
  if (m.kind === 'urgent' && m.projectId === project?.id) { Object.assign(project, m.patch); apply(); return report(); }       // 黒画面など、保存より先に反映する
  if (m.kind !== 'command') return;
  const what = inbox.judge(m);
  if (what === 'reload') return load(project.id, true);
  if (what !== 'apply') return;
  project = m.project; apply();
  if (m.type === 'remove') for (const id of m.ids) { works.delete(id); if (stage.director.live.has(id)) { stage.director.remove(id); stage.renderer.dropWork(id); } }
  if (m.type === 'approve') { await fetchWorks(m.ids); for (const id of m.ids) if (stage.director.live.has(id)) stage.bring(stage.director.live.get(id)); }
  if (m.type === 'exit') for (const id of m.ids) stage.director.leave(stage.director.live.get(id));
  if (m.type === 'again') await fetchWorks(m.ids);
  stage.director.setQueue(m.queue); report();
});
async function fetchWorks(ids) { const list = await read(async (t) => { const out = []; for (const id of ids) out.push(await t.artworks.get(id)); return out; }); for (const w of list) if (w?.status === 'approved') works.set(w.id, w); }

// 保存されている状態から組み立て直す。same：同じイベントの続き（出ている生き物はそのまま）
async function load(id, same) {
  const turn = ++loading;
  const d = await read(async (t) => { const pid = id || (await t.meta.get('active'))?.value; return pid ? { project: await t.projects.get(pid), works: await t.artworks.of(pid), session: await t.sessions.get(pid) } : null; });
  if (turn !== loading || !d?.project) return;
  const keep = same && project?.id === d.project.id; project = d.project; inbox.projectId = project.id; inbox.revision = project.revision;
  works = new Map(d.works.filter((w) => w.status === 'approved').map((w) => [w.id, w]));
  if (!keep) {
    stage.clear(); sound.clear(); logoAsset = null; stage.fadeIn = 0; failed.clear(); stage.director.cursor = d.session?.cursor || 0;
    apply();
    for (const l of [...(d.session?.live || [])].sort((a, b) => (a.at || 0) - (b.at || 0))) {
      if (!works.has(l.id) || stage.director.live.has(l.id)) continue;
      const A = stage.renderer.aspect, a = stage.director.restore({ id: l.id, type: works.get(l.id).type, at: l.at, since: l.at }, l.state, l.spot != null ? { x: l.spot * A } : null);
      if (a) theme.place(a, stage.world(), { x: l.x, y: l.y, depth: l.depth, yaw: l.yaw });
    }
  } else { apply(); for (const id of stage.director.live.keys()) if (!id.startsWith('sample-') && !works.has(id)) { stage.director.remove(id); stage.renderer.dropWork(id); } }
  stage.director.setQueue(d.session?.queue || []); document.title = `上映｜${project.name}`; report();
}
function apply() {
  const p = project; stage.configure({ quality: p.quality, cap: p.cap, auto: p.auto }); stage.setSize(p.size || 1); fit();
  stage.renderer.setBackground(p.background); stage.setMode(p.mode); if (p.samples !== stage.sampling) stage.samples(p.samples);
  stage.logo = p.logo; if (p.logo.asset !== logoAsset) { logoAsset = p.logo.asset; setLogo(); }
  warp(); const wall = p.building?.asset && p.building.show ? `${p.building.asset}${p.building.invert}` : ''; if (wall !== wallKey) { wallKey = wall; setWall(); }
  sound.sync(p, blobOf).then(report, () => {});
}
// メッシュワーピング。合わせている間は届いた形をすぐに使い、知らせが3.5秒とぎれたら、保存した形だけに戻す（目印が壁に残らないように）
function warp() {
  const on = performance.now() < live.until, w = on ? live : project?.warp, mesh = w?.on && w.mesh ? w.mesh : null, key = mesh && !isFlat(mesh) ? JSON.stringify(mesh) : '';
  if (key !== warpKey) { warpKey = key; stage.renderer.setWarp(key ? mesh : null); }
  const view = on && live.view !== 'off' ? live.view : ''; if (view !== stage.guide) { stage.guide = view; stage.still = ''; } if (view === 'line') guideImage();
  marks.hidden = !view || stage.mode === 'black'; if (marks.hidden) return;
  const r = canvas.getBoundingClientRect(), W = Math.round(r.width * devicePixelRatio), H = Math.round(r.height * devicePixelRatio), g = marks.getContext('2d'); marks.width = W; marks.height = H; marks.style.width = `${r.width}px`; marks.style.height = `${r.height}px`;
  drawMesh(g, mesh || flat(), ([x, y]) => [x * W, y * H], Math.max(1, Math.min(W, H) / 900), new Set(live.picked));
}
setInterval(() => { if (stage?.guide && performance.now() >= live.until) { warp(); report(); } }, 250);
async function guideImage() {
  const want = `${project.guide?.asset || ''}|${stage.output.join()}`; if (want === guideKey) return; guideKey = want; stage.guideImage = null; if (!project.guide?.asset) return;
  try { const c = await guideCanvas(await blobOf(project.guide.asset), ...stage.output); if (want === guideKey) stage.guideImage = c; } catch (e) { console.warn('位置合わせの画像を表示できません', e); }
}
async function setWall() {
  const want = wallKey; if (!want) { stage.waiting = false; return stage.setBuilding(null); }
  stage.waiting = !stage.renderer.building;          // 形を読み終わるまで、壁の外へ光を出さない
  try { const b = await readBuilding(await blobOf(project.building.asset), project.building); if (want === wallKey) stage.setBuilding(b); } catch (e) { console.warn('建物の形を読めません', e); if (want === wallKey) stage.setBuilding(null); }
  if (want === wallKey) { stage.waiting = false; stage.fadeIn = 0; } report();
}
async function setLogo() {
  const want = logoAsset; if (!want) return stage.renderer.setLogo(null);
  try {
    const url = URL.createObjectURL(await blobOf(want)), img = new Image(); img.src = url; await img.decode(); URL.revokeObjectURL(url);
    const w = img.naturalWidth || 1024, h = img.naturalHeight || 512, k = 1536 / Math.max(w, h), c = new OffscreenCanvas(Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k))), g = c.getContext('2d');
    g.imageSmoothingQuality = 'high'; g.drawImage(img, 0, 0, c.width, c.height); if (want === logoAsset) stage.renderer.setLogo(c);
  } catch { console.warn('ロゴを表示できません'); }
}
// 出力の画素数は設定のまま。画面には縦横比を保って収める
function fit() {
  const o = project?.output || { w: 1920, h: 1080 }, k = Math.min(innerWidth / o.w, innerHeight / o.h); canvas.style.width = `${Math.round(o.w * k * devicePixelRatio) / devicePixelRatio}px`; canvas.style.height = `${Math.round(o.h * k * devicePixelRatio) / devicePixelRatio}px`;
  const w = Math.min(o.w, stage.renderer.max), h = Math.min(o.h, stage.renderer.max); if (!stage.output || stage.output[0] !== w || stage.output[1] !== h) stage.resize(w, h);
}
function snapshot() {
  const A = stage.renderer.aspect, live = [];
  for (const a of stage.director.live.values()) if (!a.sample && a.state !== 'leaving') live.push({ id: a.id, type: a.type, state: a.state === 'falling' ? (a.spot ? 'seek' : 'swim') : a.state, x: a.x / A, y: a.y, depth: a.depth, yaw: a.yaw, at: a.since, spot: a.spot ? a.spot.x / A : null });
  return { cursor: stage.director.cursor, live, applied: inbox.revision };
}
let gone = false;                              // 閉じた後に「上映中」と送らない
function report() {
  if (!stage || gone) return; const r = stage.renderer, c = stage.director.counts(), rect = canvas.getBoundingClientRect(), states = {}; for (const a of stage.director.live.values()) if (!a.sample) states[a.id] = a.state;
  bus.send('manager', 'status', { show: me, projectId: project?.id, applied: inbox.revision, session: snapshot(), states, queue: stage.director.queue.map((q) => q.id), failed: [...failed], counts: c, cap: stage.director.cap, mode: stage.mode, fps: Math.round(stage.governor.fps * 10) / 10, inner: r.size, output: [canvas.width, canvas.height], shown: [Math.round(rect.width * devicePixelRatio), Math.round(rect.height * devicePixelRatio)], max: r.max, level: stage.governor.level, quality: stage.quality, log: stage.governor.log.slice(-20), gpu: r.gpu, full: !!document.fullscreenElement, hidden: document.hidden, sound: sound.state(), entered, splashes, lost: r.lost, building: !!r.building, warp: !!r.warp, guide: stage.guide || '', memory: performance.memory?.usedJSHeapSize });
}
let trying = null;
async function audition(m) {
  if (trying) { try { trying.stop(); } catch { /* もう止まっている */ } trying = null; } if (m.stop) return;
  try { const c = sound.make(), b = await c.decodeAudioData(await m.blob.arrayBuffer()), s = c.createBufferSource(), g = c.createGain(); s.buffer = b; g.gain.value = (m.volume ?? 0.7) ** 1.6; s.connect(g); g.connect(sound.limit); if (m.seam) { s.loop = true; s.start(0, Math.max(0, b.duration - 3)); s.stop(c.currentTime + Math.min(6, b.duration + 3)); } else { s.start(); s.stop(c.currentTime + 12); } trying = s; } catch { bus.send('manager', 'audition-failed', {}); }
}
const allow = () => { if (!sound.allowed) sound.unlock().then(report); };
addEventListener('pointerdown', allow); addEventListener('keydown', (e) => { allow(); if (e.key === 'f' || e.key === 'F') toggle(); });
addEventListener('dblclick', () => toggle()); const toggle = () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch(() => {});
addEventListener('resize', () => { if (stage) { fit(); warp(); report(); } }); document.addEventListener('fullscreenchange', report); document.addEventListener('visibilitychange', report); addEventListener('contextmenu', (e) => e.preventDefault());
addEventListener('pagehide', () => { gone = true; bus.send('manager', 'bye', { show: me, projectId: project?.id, session: stage && snapshot() }); }); addEventListener('pageshow', () => { gone = false; });
sound.onState = () => report();
navigator.wakeLock && document.addEventListener('visibilitychange', () => !document.hidden && navigator.wakeLock.request('screen').catch(() => {}));

// 上映ウィンドウは1つだけ。2つ目は案内を出して止まる
async function main() {
  if (navigator.locks) { const ok = await new Promise((r) => navigator.locks.request('living-ocean-show', { ifAvailable: true }, (l) => { r(!!l); return l ? new Promise(() => {}) : undefined; })); if (!ok) { document.getElementById('note').hidden = false; return; } }
  try { stage = new Stage(canvas, theme); } catch { const n = document.getElementById('note'); n.textContent = 'このブラウザでは上映できません。Google Chromeの最新版で、グラフィックの支援機能（ハードウェアアクセラレーション）をオンにして開いてください。'; n.hidden = false; return; }
  stage.load = async (a, size) => { const w = works.get(a.id), b = w && await blobOf(w.assets.texture); if (!b) return null; const img = await createImageBitmap(b); if (img.width <= size) return img; const k = size / img.width, s = await createImageBitmap(img, { resizeWidth: size, resizeHeight: Math.round(img.height * k), resizeQuality: 'high' }); img.close(); return s; };
  stage.onEnter = (a) => { a.since = Date.now(); entered++; dirty = true; }; stage.onGone = () => { dirty = true; }; stage.onLeave = () => { dirty = true; }; stage.onSplash = () => { splashes++; sound.hit(); }; stage.onSampleSplash = () => sound.hit(); stage.onFail = (id) => { failed.add(id); dirty = true; }; stage.onLogo = () => { logoAsset = null; if (project) apply(); };
  fit(); navigator.wakeLock?.request('screen').catch(() => {}); await load();
  // 上限は毎秒30コマ。動きの速さは経過時間で決めるので、コマ数が落ちても速さは変わらない
  const STEP = 1000 / 30; let due = performance.now(), last = due;
  const loop = (now) => { requestAnimationFrame(loop); if (now < due - 4) return; const dt = (now - last) / 1000; last = now; due = Math.max(due + STEP, now - STEP); stage.frame(dt); stage.measure(dt); if (dirty) { dirty = false; report(); } };
  requestAnimationFrame(loop); setInterval(report, 1000);
  window.show = { stage, sound, inbox };
}
main();

export { stage };
