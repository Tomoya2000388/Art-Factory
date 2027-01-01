// 端末の中の保存場所（IndexedDB）。書き込みは管理画面だけが行い、上映画面は読むだけ。
const NAME = 'art-factory-living-ocean', VERSION = 1;
const STORES = ['projects', 'artworks', 'assets', 'sessions', 'meta'];
let opening = null;
const ask = (r) => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });

export function open() {
  return opening ||= new Promise((ok, no) => {
    const r = indexedDB.open(NAME, VERSION);
    r.onupgradeneeded = () => {
      const d = r.result;
      d.createObjectStore('projects', { keyPath: 'id' });
      for (const s of ['artworks', 'assets']) d.createObjectStore(s, { keyPath: 'id' }).createIndex('project', 'projectId');
      d.createObjectStore('sessions', { keyPath: 'projectId' });
      d.createObjectStore('meta', { keyPath: 'key' });
    };
    r.onsuccess = () => { r.result.onversionchange = () => { r.result.close(); opening = null; }; r.result.onclose = () => { opening = null; }; ok(r.result); };
    r.onerror = () => { opening = null; no(r.error); }; r.onblocked = () => no(new Error('blocked'));
  });
}
// 1つのまとまりとして読み書きする。途中で失敗したら、すべて無かったことにする
export async function transaction(mode, work) {
  const d = await open(), tx = d.transaction(STORES, mode, { durability: mode === 'readwrite' ? 'strict' : 'default' });
  const done = new Promise((ok, no) => { tx.oncomplete = () => ok(); tx.onabort = () => no(tx.error || new Error('aborted')); tx.onerror = () => {}; });
  const on = Object.fromEntries(STORES.map((s) => { const o = tx.objectStore(s); return [s, {
    get: (k) => ask(o.get(k)), put: (v) => ask(o.put(v)), delete: (k) => ask(o.delete(k)), all: () => ask(o.getAll()),
    of: (projectId) => ask(o.index('project').getAll(projectId)), keysOf: (projectId) => ask(o.index('project').getAllKeys(projectId)),
  }]; }));
  let out;
  try { out = await work(on); } catch (e) { try { tx.abort(); } catch { /* すでに止まっている */ } done.catch(() => {}); throw e; }
  await done;
  return out;
}
export const read = (work) => transaction('readonly', work);
export const write = (work) => transaction('readwrite', work);
