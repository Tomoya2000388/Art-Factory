// イベント（プロジェクト）・作品・素材・上映状態の読み書き。1回の操作＝1回の保存で、終わってから上映画面へ知らせる。
import { read, write } from './db.js';
import { uid } from './bus.js';

export const SCHEMA = 1;
export const newProject = (name) => ({
  id: uid(), schemaVersion: SCHEMA, revision: 1, name, theme: 'ocean', background: 'reef', cap: 40, size: 1, quality: 'standard', auto: true, mode: 'play', samples: false, autoApprove: false, building: { asset: null, show: true, invert: false, name: '' }, remote: { on: false, room: null }, warp: { on: false, lock: false, mesh: null }, guide: { asset: null, name: '' },
  output: { kind: '16:9', w: 1920, h: 1080 }, mute: false,
  sound: { bgm: { asset: null, volume: 0.6, mute: false }, ambient: { asset: null, volume: 0.6, mute: false }, splash: { asset: null, volume: 0.8, mute: false } },
  logo: { asset: null, show: true, x: 'right', y: 'bottom', size: 0.14 }, createdAt: Date.now(), updatedAt: Date.now(), nextNumber: 1,
});
export const newSession = (projectId) => ({ projectId, queue: [], nextSeq: 1, cursor: 0, live: [], applied: 0, at: Date.now() });
const assetIds = (a) => [...Object.values(a.assets || {}), ...Object.values(a.draft?.assets || {}), a.input?.asset].filter(Boolean);

export class Store {
  constructor(tell) { this.tell = tell; }
  async start(makeName) {
    return write(async (t) => {
      const all = await t.projects.all(), m = await t.meta.get('active');
      let p = all.find((x) => x.id === m?.value) || all.sort((a, b) => b.updatedAt - a.updatedAt)[0];
      if (!p) { p = newProject(makeName()); await t.projects.put(p); await t.sessions.put(newSession(p.id)); }
      await t.meta.put({ key: 'active', value: p.id });
      return p;
    });
  }
  projects() { return read(async (t) => { const out = []; for (const p of await t.projects.all()) out.push({ ...p, works: (await t.artworks.of(p.id)).filter((a) => a.status === 'approved').length }); return out.sort((a, b) => b.updatedAt - a.updatedAt); }); }
  load(id) { return read(async (t) => ({ project: await t.projects.get(id), artworks: (await t.artworks.of(id)).sort((a, b) => a.number - b.number), session: await t.sessions.get(id) })); }
  asset(id) { return id ? read(async (t) => (await t.assets.get(id))?.blob || null) : Promise.resolve(null); }
  // 変更を1つ保存して知らせる。fn の中で project・session を書き換える
  async change(projectId, type, ids, fn, { quiet = false } = {}) {
    const out = await write(async (t) => {
      const project = await t.projects.get(projectId); if (!project) throw new Error('no project');
      const session = await t.sessions.get(projectId) || newSession(projectId);
      const asset = async (kind, blob) => { const id = uid(); await t.assets.put({ id, projectId, kind, type: blob.type, size: blob.size, blob }); return id; };
      const value = await fn({ t, project, session, asset });
      project.updatedAt = Date.now(); if (!quiet) project.revision++;
      await t.projects.put(project); await t.sessions.put(session);
      return { project, session, value };
    });
    if (!quiet) this.tell('command', { projectId, revision: out.project.revision, commandId: uid(), type, ids, project: out.project, queue: out.session.queue });
    return out;
  }
  async activate(id) { const p = await write(async (t) => { const x = await t.projects.get(id); await t.meta.put({ key: 'active', value: id }); return x; }); this.tell('switch', { projectId: id }); return p; }
  create(name, copy) { const p = newProject(name); if (copy) for (const k of ['background', 'cap', 'size', 'quality', 'auto', 'output', 'warp']) if (copy[k] !== undefined) p[k] = structuredClone(copy[k]); return write(async (t) => { await t.projects.put(p); await t.sessions.put(newSession(p.id)); return p; }); }
  // 読み込んだファイルを、ページごとの「待機」として登録する
  addInput(projectId, blob, pages, label) {
    return this.change(projectId, 'input', [], async ({ t, project, asset }) => {
      const input = await asset('input', blob), made = [];
      for (let i = 1; i <= pages; i++) { const a = { id: uid(), projectId, number: project.nextNumber++, status: 'waiting', type: null, version: null, label: pages > 1 ? `${label} ${i}ページ目` : label, input: { asset: input, page: pages > 1 || /pdf/i.test(blob.type) || /\.pdf$/i.test(label) ? i : 0 }, assets: {}, createdAt: Date.now() }; await t.artworks.put(a); made.push(a); }
      return made;
    }, { quiet: true });
  }
  // 変換の結果を保存する。元のファイルは、全ページの変換が済んだら捨てる（写真の位置情報を残さないため）
  converted(projectId, id, result, error) {
    return this.change(projectId, 'converted', [id], async ({ t, asset }) => {
      const a = await t.artworks.get(id); if (!a) return null;
      if (error) { a.status = 'failed'; a.error = error; } else {
        const p = result.place; a.error = null; a.type = p.type; a.version = p.version; a.place = { corners: p.corners, matrix: p.matrix, problems: p.problems, size: result.size }; a.tone = { light: 1, bright: 0, contrast: 0, warm: 0 };
        a.assets = { source: await asset('source', result.source) }; if (result.texture) { a.assets.texture = await asset('texture', result.texture); a.assets.thumb = await asset('thumb', result.thumb); }
        a.status = result.texture && !p.problems.length ? 'review' : 'fix';
        const input = a.input?.asset; a.input = null; await t.artworks.put(a);
        if (input && !(await t.artworks.of(projectId)).some((o) => o.input?.asset === input)) await t.assets.delete(input);
      }
      await t.artworks.put(a); return a;
    }, { quiet: true });
  }
  // 手で直した結果。承認済みの作品は「下書き」として持ち、もう一度承認するまで上映は変えない
  redone(projectId, id, result, tone) {
    return this.change(projectId, 'redone', [id], async ({ t, asset }) => {
      const a = await t.artworks.get(id); if (!a) return null; const p = result.place, live = a.status === 'approved', base = live ? a.draft : a;
      const old = { ...(base?.assets || {}) }, next = { type: p.type, version: p.version, tone, place: { corners: p.corners, matrix: p.matrix, problems: p.problems, size: result.size }, assets: { source: result.source ? await asset('source', result.source) : (base?.assets?.source || a.assets.source), texture: await asset('texture', result.texture), thumb: await asset('thumb', result.thumb) } };
      if (live) a.draft = next; else Object.assign(a, next, { status: 'review' });
      for (const k of Object.values(old)) if (k && !assetIds(a).includes(k)) await t.assets.delete(k);
      await t.artworks.put(a); return a;
    }, { quiet: true });
  }
  approve(projectId, ids) {
    return this.change(projectId, 'approve', ids, async ({ t, session }) => {
      const done = [];
      for (const id of ids) {
        const a = await t.artworks.get(id); if (!a) continue;
        if (a.status === 'approved' && a.draft) { const old = Object.values(a.assets); Object.assign(a, a.draft); a.draft = null; for (const k of old) if (!assetIds(a).includes(k)) await t.assets.delete(k); a.edited = (a.edited || 0) + 1; await t.artworks.put(a); done.push(id); continue; }
        if (a.status !== 'review' || !a.assets.texture) continue;
        a.status = 'approved'; a.label = ''; a.approvedAt = Date.now(); await t.artworks.put(a); session.queue.push({ id, type: a.type, seq: session.nextSeq++ }); done.push(id);
      }
      return done;
    });
  }
  discardDraft(projectId, id) { return this.change(projectId, 'draft', [id], async ({ t }) => { const a = await t.artworks.get(id), d = a.draft; a.draft = null; for (const k of Object.values(d?.assets || {})) if (!assetIds(a).includes(k)) await t.assets.delete(k); await t.artworks.put(a); return a; }, { quiet: true }); }
  // もう一度登場させる。待っている・出ている作品は並べない
  again(projectId, ids) {
    return this.change(projectId, 'again', ids, async ({ t, session }) => {
      const busy = new Set([...session.queue.map((q) => q.id), ...session.live.map((l) => l.id)]), done = [];
      for (const id of ids) { const a = await t.artworks.get(id); if (a?.status !== 'approved' || busy.has(id)) continue; busy.add(id); session.queue.push({ id, type: a.type, seq: session.nextSeq++ }); done.push(id); }
      return done;
    });
  }
  // 海から退場させる。登録は残り、あとで再登場できる
  exit(projectId, ids) { return this.change(projectId, 'exit', ids, ({ session }) => { const gone = new Set(ids); session.queue = session.queue.filter((q) => !gone.has(q.id)); session.live = session.live.filter((l) => !gone.has(l.id)); }); }
  remove(projectId, ids) {
    return this.change(projectId, 'remove', ids, async ({ t, session }) => {
      const gone = new Set(ids), used = [];
      for (const id of ids) { const a = await t.artworks.get(id); if (!a) continue; used.push(...assetIds(a)); await t.artworks.delete(id); }
      const keep = new Set((await t.artworks.of(projectId)).flatMap(assetIds)); for (const k of used) if (!keep.has(k)) await t.assets.delete(k);
      session.queue = session.queue.filter((q) => !gone.has(q.id)); session.live = session.live.filter((l) => !gone.has(l.id));
    });
  }
  settings(projectId, patch) { return this.change(projectId, 'settings', [], ({ project }) => { Object.assign(project, patch); }); }
  setFile(projectId, where, key, blob) {
    return this.change(projectId, 'settings', [], async ({ t, project, asset }) => {
      const slot = where === 'logo' ? project.logo : where === 'building' ? (project.building ||= { show: true, invert: false }) : where === 'guide' ? (project.guide ||= {}) : project.sound[key], old = slot.asset; slot.asset = blob ? await asset(where === 'sound' ? 'audio' : where, blob) : null; slot.name = blob?.name || '';
      if (old) await t.assets.delete(old);
    });
  }
  // 上映画面から届いた今の様子を残す（版は上げない）
  saveSession(projectId, s) {
    return this.change(projectId, 'session', [], ({ session }) => { session.cursor = Math.max(session.cursor, s.cursor); session.queue = session.queue.filter((q) => q.seq > session.cursor); session.live = s.live; session.applied = s.applied; session.at = Date.now(); }, { quiet: true });
  }
  // 端末ごとの設定（イベントにもZIPにも入れない）
  note(key, value) { return value === undefined ? read(async (t) => (await t.meta.get(key))?.value) : write((t) => t.meta.put({ key, value })); }
  async erase(projectId) {
    await write(async (t) => { for (const s of ['artworks', 'assets']) for (const k of await t[s].keysOf(projectId)) await t[s].delete(k); await t.sessions.delete(projectId); await t.projects.delete(projectId); });
    this.tell('erased', { projectId });
  }
}
