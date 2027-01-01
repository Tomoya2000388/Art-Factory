// オフライン版のZIPを、今公開しているファイルからその場で作る。一覧は files.json
import { zip } from '../core/zip.js';
export async function offlineZip(progress) {
  const here = new URL('../', import.meta.url), root = new URL('../../../', here), list = await (await fetch(new URL('files.json', here), { cache: 'no-cache' })).json(), out = []; let n = 0;
  const jobs = list.files.slice(), pull = async () => { for (let f; (f = jobs.shift());) { const r = await fetch(new URL(f.path, root)); if (!r.ok) throw new Error(f.path); const b = await r.blob(); if (b.size !== f.size) throw new Error(`size ${f.path}`); out.push({ name: `LivingOcean/${f.as || f.path}`, blob: b, mode: f.mode }); progress(++n / list.files.length * 0.9); } };
  await Promise.all(Array.from({ length: 6 }, pull)); out.sort((a, b) => a.name < b.name ? -1 : 1); return zip(out, (p) => progress(0.9 + p * 0.1));
}
