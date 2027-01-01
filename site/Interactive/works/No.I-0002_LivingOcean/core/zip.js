// ZIPの読み書き（圧縮なし）。中身は画像や音なので、圧縮してもほとんど縮まない。
const TABLE = new Uint32Array(256).map((_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ n >>> 1 : n >>> 1; return n >>> 0; });
export function crc32(u8, crc = 0) { crc = ~crc; for (let i = 0; i < u8.length; i++) crc = TABLE[(crc ^ u8[i]) & 255] ^ crc >>> 8; return ~crc >>> 0; }
const utf = new TextEncoder();
// files: [{name, blob, mode}]。大きくてもメモリーにためないよう、Blobをつなげるだけにする
export async function zip(files, progress) {
  const parts = [], central = []; let at = 0, n = 0;
  const now = new Date(), time = now.getHours() << 11 | now.getMinutes() << 5 | now.getSeconds() >> 1, date = now.getFullYear() - 1980 << 9 | now.getMonth() + 1 << 5 | now.getDate();
  for (const f of files) {
    const name = utf.encode(f.name), blob = f.blob instanceof Blob ? f.blob : new Blob([f.blob]); let crc = 0;
    for (let p = 0; p < blob.size; p += 4194304) crc = crc32(new Uint8Array(await blob.slice(p, p + 4194304).arrayBuffer()), crc);
    const head = (sig, extra) => { const d = new DataView(new ArrayBuffer(sig === 0x04034b50 ? 30 : 46)); let o = 0; const w2 = (v) => { d.setUint16(o, v, true); o += 2; }, w4 = (v) => { d.setUint32(o, v, true); o += 4; }; w4(sig); if (extra) w2(0x031e); w2(20); w2(0x0800); w2(0); w2(time); w2(date); w4(crc); w4(blob.size); w4(blob.size); w2(name.length); w2(0); if (extra) { w2(0); w2(0); w2(0); w4(((0o100000 | (f.mode || 0o644)) << 16) >>> 0); w4(at); } return d.buffer; };
    central.push(head(0x02014b50, true), name); parts.push(head(0x04034b50), name, blob); at += 30 + name.length + blob.size; progress?.(++n / files.length);
    if (at > 0xfffffff0) throw new Error('too-big');
  }
  const size = central.reduce((s, p) => s + p.byteLength, 0), e = new DataView(new ArrayBuffer(22)); e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, size, true); e.setUint32(16, at, true);
  return new Blob([...parts, ...central, e.buffer], { type: 'application/zip' });
}
export const safeName = (n) => n.length < 200 && !n.includes('\\') && !n.startsWith('/') && !/^[a-z]:/i.test(n) && !/[\0-\x1f]/.test(n) && !n.split('/').some((p) => p === '..' || p === '.' || p === '');
// 読み込む前に、場所・大きさ・名前・壊れていないかをすべて確かめる
export async function unzip(blob, { files: most = 5000, total = 3e9 } = {}) {
  const bad = (why) => { throw Object.assign(new Error(why), { code: why }); }, tail = Math.min(blob.size, 65557), end = new DataView(await blob.slice(blob.size - tail).arrayBuffer());
  let e = tail - 22; while (e >= 0 && end.getUint32(e, true) !== 0x06054b50) e--; if (e < 0) bad('zip-broken');
  const count = end.getUint16(e + 10, true), size = end.getUint32(e + 12, true), at = end.getUint32(e + 16, true); if (count > most) bad('zip-many'); if (at + size > blob.size) bad('zip-broken');
  const d = new DataView(await blob.slice(at, at + size).arrayBuffer()), out = new Map(); let p = 0, sum = 0;
  for (let i = 0; i < count; i++) {
    if (p + 46 > d.byteLength || d.getUint32(p, true) !== 0x02014b50) bad('zip-broken');
    const way = d.getUint16(p + 10, true), crc = d.getUint32(p + 16, true), pack = d.getUint32(p + 20, true), full = d.getUint32(p + 24, true), nl = d.getUint16(p + 28, true), xl = d.getUint16(p + 30, true), cl = d.getUint16(p + 32, true), from = d.getUint32(p + 42, true);
    let name; try { name = new TextDecoder('utf-8', { fatal: true }).decode(new Uint8Array(d.buffer, p + 46, nl)); } catch { bad('zip-name'); } p += 46 + nl + xl + cl;
    if (name.endsWith('/') || name.startsWith('__MACOSX/') || /(^|\/)\.DS_Store$/.test(name)) continue;
    if (!safeName(name) || out.has(name)) bad('zip-name'); sum += full; if (sum > total) bad('zip-big'); if (way !== 0 && way !== 8) bad('zip-broken');
    const h = new DataView(await blob.slice(from, from + 30).arrayBuffer()); if (h.byteLength < 30 || h.getUint32(0, true) !== 0x04034b50) bad('zip-broken');
    const start = from + 30 + h.getUint16(26, true) + h.getUint16(28, true); if (start + pack > blob.size) bad('zip-broken'); let body = blob.slice(start, start + pack);
    if (way === 8) { const rd = body.stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader(), bits = []; let n = 0; try { for (;;) { const { done, value } = await rd.read(); if (done) break; n += value.length; if (n > full) bad('zip-big'); bits.push(value); } } catch (x) { bad(x.code || 'zip-broken'); } body = new Blob(bits); }
    if (body.size !== full) bad('zip-broken'); let c = 0; for (let k = 0; k < full; k += 4194304) c = crc32(new Uint8Array(await body.slice(k, k + 4194304).arrayBuffer()), c); if (c !== crc) bad('zip-broken'); out.set(name, body);
  }
  return out;
}
