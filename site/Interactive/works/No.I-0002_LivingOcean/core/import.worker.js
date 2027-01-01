// 取り込み係。画像とPDFをページに分け、位置合わせと切り抜きを行う。すべて端末の中だけで処理する。
import * as theme from '../themes/ocean/templates.js';
import { locate, fromCorners, cutout, TONE } from './extract.js';

const LONG = 3508;                  // 保存しておく原稿の長辺（A4を300dpiで読んだ大きさ）
let pdfjs = null, pdf = { key: null, doc: null, task: null };

const canvasOf = (w, h) => new OffscreenCanvas(Math.max(1, Math.round(w)), Math.max(1, Math.round(h)));
const pixels = (c) => c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, c.width, c.height);
const fail = (code, retry = false) => Object.assign(new Error(code), { code, retry });

async function openPdf(key, blob) {
  if (pdf.key === key) return pdf.doc;
  await closePdf();
  if (!pdfjs) {
    globalThis.pdfjsWorker = await import('../vendor/pdfjs/pdf.worker.min.mjs');
    pdfjs = await import('../vendor/pdfjs/pdf.min.mjs');
  }
  const base = new URL('../vendor/pdfjs/', import.meta.url).href;
  class Canvases {
    create(w, h) { const canvas = canvasOf(w, h); return { canvas, context: canvas.getContext('2d', { willReadFrequently: true }) }; }
    reset(o, w, h) { o.canvas.width = Math.max(1, w); o.canvas.height = Math.max(1, h); }
    destroy(o) { o.canvas.width = o.canvas.height = 0; o.canvas = o.context = null; }
  }
  class NoFilters { addFilter() { return 'none'; } addHCMFilter() { return 'none'; } addAlphaFilter() { return 'none'; } addLuminosityFilter() { return 'none'; } addKnockoutFilter() { return 'none'; } addHighlightHCMFilter() { return 'none'; } addSelectionHCMFilter() { return 'none'; } addSelectionFilter() { return 'none'; } createSelectionStyle() { return null; } destroy() {} }
  const task = pdfjs.getDocument({
    data: new Uint8Array(await blob.arrayBuffer()), cMapUrl: base + 'cmaps/', cMapPacked: true, standardFontDataUrl: base + 'standard_fonts/', wasmUrl: base + 'wasm/', iccUrl: base + 'iccs/',
    ownerDocument: { fonts: self.fonts, createElement: () => canvasOf(1, 1) }, CanvasFactory: Canvases, FilterFactory: NoFilters, useWorkerFetch: true, isEvalSupported: false, enableXfa: false,
  });
  try { pdf = { key, task, doc: await task.promise }; } catch (e) { throw fail(e?.name === 'PasswordException' ? 'pdf-password' : 'pdf-broken'); }
  return pdf.doc;
}
async function closePdf() { try { await pdf.task?.destroy(); } catch { /* 閉じられなくても次へ進む */ } pdf = { key: null, doc: null, task: null }; }

// 原稿1ページを、向きを直した画像にする。turn は時計回りに90度ずつ
async function loadPage({ key, blob, page }, turn = 0) {
  let src;
  if (page) {
    const doc = await openPdf(key, blob);
    let p; try { p = await doc.getPage(page); } catch { throw fail('page-broken', true); }
    const one = p.getViewport({ scale: 1 }), view = p.getViewport({ scale: Math.min(LONG, 2800) / Math.max(one.width, one.height) });
    src = canvasOf(view.width, view.height);
    const g = src.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#fff'; g.fillRect(0, 0, src.width, src.height);
    try { await p.render({ canvas: null, canvasContext: g, viewport: view, annotationMode: pdfjs.AnnotationMode.ENABLE, background: '#fff' }).promise; } catch { throw fail('page-broken', true); } finally { p.cleanup(); }
  } else {
    let img;
    try { img = await createImageBitmap(blob, { imageOrientation: 'from-image' }); } catch { throw fail(/heic|heif|tiff/i.test(blob.type) ? 'format' : 'image-broken'); }
    const k = Math.min(1, LONG / Math.max(img.width, img.height));
    src = canvasOf(img.width * k, img.height * k);
    const g = src.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; g.fillStyle = '#fff'; g.fillRect(0, 0, src.width, src.height); g.drawImage(img, 0, 0, src.width, src.height); img.close();
  }
  if (!(turn % 4)) return src;
  const odd = turn % 2, c = canvasOf(odd ? src.height : src.width, odd ? src.width : src.height), g = c.getContext('2d', { willReadFrequently: true });
  g.translate(c.width / 2, c.height / 2); g.rotate(turn * Math.PI / 2); g.drawImage(src, -src.width / 2, -src.height / 2);
  return c;
}
const blobOf = (c, type, quality) => c.convertToBlob({ type, quality });
async function small(c, size) {
  const k = size / Math.max(c.width, c.height), s = canvasOf(c.width * k, c.height * k), g = s.getContext('2d');
  g.imageSmoothingQuality = 'high'; g.drawImage(c, 0, 0, s.width, s.height);
  return s;
}
async function cut(canvas, place, tone) {
  const t = theme.template(place.type, place.version), c = cutout(pixels(canvas), place.matrix, t, theme, 1024, tone);
  const [texture, thumb] = await Promise.all([blobOf(c, 'image/webp', 0.93), small(c, 320).then((s) => blobOf(s, 'image/webp', 0.86))]);
  return { texture, thumb };
}

const jobs = {
  // ファイルを開いて、何ページあるかを返す
  async open({ key, blob }) {
    const head = new Uint8Array(await blob.slice(0, 1024).arrayBuffer());
    const isPdf = String.fromCharCode(...head).includes('%PDF-');
    return { pdf: isPdf, pages: isPdf ? (await openPdf(key, blob)).numPages : 1 };
  },
  async close() { await closePdf(); return {}; },
  // 1ページを読み、目印を探し、切り抜くところまで
  async page({ source }) {
    const c = await loadPage(source), place = locate(pixels(c), theme);
    // 位置情報などを残さないよう、画素だけを入れ直して保存する
    const keep = await blobOf(c, 'image/jpeg', 0.92);
    const ok = place.type && place.matrix && !place.problems.includes('bad-corners');
    return { place, source: keep, size: [c.width, c.height], ...(ok ? await cut(c, place, TONE) : {}) };
  },
  // 手で直した条件で作り直す
  async redo({ blob, turn = 0, corners, matrix, type, version, tone, find }) {
    const c = await loadPage({ blob }, turn);
    let place;
    if (find) place = locate(pixels(c), theme);
    else {
      matrix ||= fromCorners(corners, theme);
      if (!matrix) throw fail('bad-corners');
      if (!theme.template(type, version)) throw fail('unknown-version');
      place = { type, version, corners, matrix, problems: [] };
    }
    const ok = place.type && place.matrix && !place.problems.includes('bad-corners');
    return { place, size: [c.width, c.height], ...(turn % 4 ? { source: await blobOf(c, 'image/jpeg', 0.92) } : {}), ...(ok ? await cut(c, place, tone || TONE) : {}) };
  },
};
let chain = Promise.resolve();
onmessage = ({ data: { id, job, ...rest } }) => {
  chain = chain.then(async () => {
    try { postMessage({ id, ok: true, result: await jobs[job](rest) }); } catch (e) { postMessage({ id, ok: false, code: e.code || 'unknown', retry: e.retry ?? !e.code, detail: String(e.message || e) }); }
  });
};
