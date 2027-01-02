// イベント1つ分のZIP（manifest.json と assets/）の書き出しと読み込み
import { read, write } from './db.js';
import { uid } from './bus.js';
import { clean } from './warp.js';
import { zip, unzip } from './zip.js';
import { SCHEMA, newProject, newSession } from './store.js';

const FORMAT = 'art-factory-living-ocean', EXT = { 'image/webp': 'webp', 'image/png': 'png', 'image/jpeg': 'jpg', 'image/svg+xml': 'svg' };
const MIME = /^(image\/(webp|png|jpeg|svg\+xml)|audio\/[\w.+-]+|video\/mp4)$/, KINDS = ['source', 'texture', 'thumb', 'logo', 'audio', 'building', 'guide'];
export async function exportProject(id, progress) {
  const { project, artworks, session, assets } = await read(async (t) => ({ project: await t.projects.get(id), artworks: await t.artworks.of(id), session: await t.sessions.get(id), assets: await t.assets.of(id) }));
  // 変換前の元ファイルは、撮影場所が入っていることがあるので書き出さない
  const works = artworks.filter((a) => !a.input).map(({ label, input, error, ...a }) => a), list = assets.filter((a) => a.kind !== 'input');
  const entry = list.map((a) => ({ id: a.id, kind: a.kind, type: a.type, size: a.size, path: `assets/${a.id}.${EXT[a.type] || 'bin'}` }));
  const manifest = { format: FORMAT, schemaVersion: SCHEMA, exportedAt: new Date().toISOString(), project, artworks: works, session, assets: entry }; manifest.project = { ...project, remote: undefined };
  return { name: project.name, skipped: artworks.length - works.length, blob: await zip([{ name: 'manifest.json', blob: new Blob([JSON.stringify(manifest)]) }, ...list.map((a, i) => ({ name: entry[i].path, blob: a.blob }))], progress) };
}
const no = (code) => { throw Object.assign(new Error(code), { code }); };
const num = (v, a, b, d) => Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : d;
// 中身をすべて確かめてから、新しいイベントとして1回で保存する。だめなら何も残さない
export async function importProject(blob, theme) {
  const files = await unzip(blob), text = files.get('manifest.json'); if (!text || text.size > 50e6) no('no-manifest');
  let m; try { m = JSON.parse(await text.text()); } catch { no('no-manifest'); }
  if (m?.format !== FORMAT || !m.project || !Array.isArray(m.artworks) || !Array.isArray(m.assets)) no('no-manifest'); if (!(m.schemaVersion <= SCHEMA)) no('newer'); if (m.artworks.length > 5000) no('zip-many');
  const ids = new Map(), assets = [], projectId = uid();
  for (const a of m.assets) { const f = files.get(a?.path); if (!f || typeof a.id !== 'string' || ids.has(a.id) || a.size !== f.size || !MIME.test(a.type) || !KINDS.includes(a.kind)) no('asset-missing'); ids.set(a.id, { id: uid(), kind: a.kind }); assets.push({ id: ids.get(a.id).id, projectId, kind: a.kind, type: a.type, size: f.size, blob: new Blob([f], { type: a.type }) }); }
  const ref = (id, kind) => { if (!id) return null; const a = ids.get(id); if (!a || a.kind !== kind) no('asset-missing'); return a.id; };
  const refs = (o = {}) => { const r = { source: ref(o.source, 'source') }; if (o.texture) { r.texture = ref(o.texture, 'texture'); r.thumb = ref(o.thumb, 'thumb'); } return r; };
  const place = (p) => { if (!p) return null; const nums = (a, n) => a == null ? null : Array.isArray(a) && a.length === n && a.every(Number.isFinite) ? a : no('artwork'); return { corners: p.corners == null ? null : Array.isArray(p.corners) && p.corners.length === 4 ? p.corners.map((c) => nums(c, 2)) : no('artwork'), matrix: nums(p.matrix, 9), size: nums(p.size, 2), problems: Array.isArray(p.problems) ? p.problems.filter((x) => typeof x === 'string') : [] }; };
  const tone = (t = {}) => ({ light: num(t?.light, 0, 1, 1), bright: num(t?.bright, -1, 1, 0), contrast: num(t?.contrast, -1, 1, 0), warm: num(t?.warm, -1, 1, 0) });
  const works = new Map(), list = [];
  for (const a of m.artworks) {
    if (typeof a?.id !== 'string' || works.has(a.id) || !['fix', 'review', 'approved'].includes(a.status)) no('artwork');
    const known = a.type && theme.template(a.type, a.version), ready = a.status !== 'fix'; if (ready && (!known || !a.assets?.texture)) no('artwork');
    const w = { id: uid(), projectId, number: num(a.number, 1, 1e6, list.length + 1), status: a.status, type: known ? a.type : null, version: known ? a.version : null, label: '', input: null, place: place(a.place), tone: tone(a.tone), assets: refs(a.assets), createdAt: num(a.createdAt, 0, 1e14, Date.now()), approvedAt: num(a.approvedAt, 0, 1e14, 0), edited: num(a.edited, 0, 1e6, 0) };
    if (a.draft && theme.template(a.draft.type, a.draft.version)) w.draft = { type: a.draft.type, version: a.draft.version, tone: tone(a.draft.tone), place: place(a.draft.place), assets: refs(a.draft.assets) };
    works.set(a.id, w); list.push(w);
  }
  const p = newProject(await freeName(String(m.project.name || 'イベント').slice(0, 70))), s = m.project;
  Object.assign(p, { id: projectId, background: theme.BACKGROUNDS[s.background] ? s.background : p.background, cap: Math.round(num(s.cap, 1, 80, 40)), size: num(s.size, 0.3, 1.5, 1), quality: ['light', 'standard', 'high'].includes(s.quality) ? s.quality : 'standard', auto: s.auto !== false, samples: !!s.samples, autoApprove: !!s.autoApprove, mute: !!s.mute, nextNumber: Math.max(1, ...list.map((w) => w.number + 1)) });
  if (s.output) p.output = { kind: String(s.output.kind || 'free').slice(0, 8), w: Math.round(num(s.output.w, 64, 16384, 1920)), h: Math.round(num(s.output.h, 64, 16384, 1080)) };
  for (const k of Object.keys(p.sound)) { const o = s.sound?.[k]; if (o) p.sound[k] = { asset: ref(o.asset, 'audio'), name: String(o.name || '').slice(0, 120), volume: num(o.volume, 0, 1, 0.6), mute: !!o.mute }; }
  if (s.logo) p.logo = { asset: ref(s.logo.asset, 'logo'), name: String(s.logo.name || '').slice(0, 120), show: s.logo.show !== false, x: ['left', 'center', 'right'].includes(s.logo.x) ? s.logo.x : 'right', y: ['top', 'center', 'bottom'].includes(s.logo.y) ? s.logo.y : 'bottom', size: num(s.logo.size, 0.03, 0.6, 0.14) };
  if (s.building) p.building = { asset: ref(s.building.asset, 'building'), name: String(s.building.name || '').slice(0, 120), show: s.building.show !== false, invert: !!s.building.invert };
  if (s.warp) { const mesh = clean(s.warp.mesh); p.warp = { on: !!s.warp.on && !!mesh, lock: !!s.warp.lock, mesh }; } if (s.guide) p.guide = { asset: ref(s.guide.asset, 'guide'), name: String(s.guide.name || '').slice(0, 120) };
  const se = newSession(projectId), put = (x) => { const w = works.get(x?.id); return w?.status === 'approved' ? w : null; }, used = new Set();
  // 上映していた作品は、続きから出す
  for (const l of m.session?.live || []) { const w = put(l); if (w && !used.has(w.id)) { used.add(w.id); se.live.push({ id: w.id, type: w.type, state: ['settled', 'seek', 'swim'].includes(l.state) ? l.state : 'swim', x: num(l.x, 0, 1, 0.5), y: num(l.y, 0, 1, 0.5), depth: num(l.depth, 0, 1, 0.5), yaw: num(l.yaw, 0, 3.15, 0), at: num(l.at, 0, 1e14, 0), spot: Number.isFinite(l.spot) ? num(l.spot, 0, 1, 0.5) : null }); } }
  for (const q of m.session?.queue || []) { const w = put(q); if (w && !used.has(w.id)) { used.add(w.id); se.queue.push({ id: w.id, type: w.type, seq: se.nextSeq++ }); } }
  await write(async (t) => { await t.projects.put(p); await t.sessions.put(se); for (const a of assets) await t.assets.put(a); for (const w of list) await t.artworks.put(w); });
  return { project: p, works: list.length };
}

// 同じ名前のイベントが並ぶと、消す時に取り違える。復元した方に（復元）を付ける
async function freeName(name) { const used = new Set((await read((t) => t.projects.all())).map((p) => p.name)); let n = name; for (let i = 1; used.has(n); i++) n = `${name}（復元${i > 1 ? i : ''}）`; return n; }
