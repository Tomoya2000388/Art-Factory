// 位置合わせに使う画像（Line画像など）を、出力と同じ縦横比の1枚にする。透明な所に黒い線の画像は、壁で見えるように白い線へ変える
export async function guideCanvas(blob, w, h) {
  const url = URL.createObjectURL(blob), img = new Image(); img.src = url; try { await img.decode(); } finally { URL.revokeObjectURL(url); }
  const c = new OffscreenCanvas(w, h), g = c.getContext('2d'), iw = img.naturalWidth || 1920, ih = img.naturalHeight || 1080, k = Math.min(w / iw, h / ih); g.imageSmoothingQuality = 'high'; g.drawImage(img, (w - iw * k) / 2, (h - ih * k) / 2, iw * k, ih * k);
  const s = new OffscreenCanvas(480, 270), q = s.getContext('2d', { willReadFrequently: true }); q.drawImage(img, 0, 0, 480, 270); const d = q.getImageData(0, 0, 480, 270).data; let clear = 0, ink = 0, sum = 0;
  for (let i = 0; i < d.length; i += 4) { const a = d[i + 3]; if (a < 20) clear++; else { ink += a; sum += (d[i] + d[i + 1] + d[i + 2]) / 3 * a; } }
  if (clear > 480 * 270 * 0.1 && ink && sum / ink < 90) { g.globalCompositeOperation = 'source-in'; g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); }
  g.globalCompositeOperation = 'destination-over'; g.fillStyle = '#000'; g.fillRect(0, 0, w, h); return c;
}
