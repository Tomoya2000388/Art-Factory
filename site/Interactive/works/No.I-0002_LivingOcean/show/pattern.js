// テストパターン：外枠、方眼、円、四隅の目印、中心線、画素数
export function pattern(w, h, place, name = [w, h]) {
  const c = new OffscreenCanvas(w, h), g = c.getContext('2d'), m = Math.min(w, h), u = Math.max(1, Math.round(m / 720)), step = m / 9;
  g.fillStyle = '#0b0c0e'; g.fillRect(0, 0, w, h);
  g.strokeStyle = '#6a6f75'; g.lineWidth = u; g.beginPath();
  for (let x = w / 2 % step; x < w; x += step) { g.moveTo(x, 0); g.lineTo(x, h); } for (let y = h / 2 % step; y < h; y += step) { g.moveTo(0, y); g.lineTo(w, y); } g.stroke();
  g.strokeStyle = '#fff'; g.lineWidth = 2 * u; g.beginPath(); g.moveTo(w / 2, 0); g.lineTo(w / 2, h); g.moveTo(0, h / 2); g.lineTo(w, h / 2); g.stroke();
  g.beginPath(); g.arc(w / 2, h / 2, m * 0.44, 0, 7); g.stroke(); g.beginPath(); g.arc(w / 2, h / 2, step, 0, 7); g.stroke();
  for (const x of [step * 1.5, w - step * 1.5]) for (const y of [step * 1.5, h - step * 1.5]) { g.beginPath(); g.arc(x, y, step, 0, 7); g.stroke(); }
  const s = m * 0.07; ['#ff4d4d', '#4dff7c', '#4d9dff', '#ffe14d'].forEach((k, i) => { const r = i === 1 || i === 2, b = i > 1; g.fillStyle = k; g.fillRect(r ? w - s : 0, b ? h - 6 * u : 0, s, 6 * u); g.fillRect(r ? w - 6 * u : 0, b ? h - s : 0, 6 * u, s); g.font = `700 ${m * 0.03}px sans-serif`; g.textAlign = r ? 'right' : 'left'; g.textBaseline = b ? 'bottom' : 'top'; g.fillText(['左上', '右上', '右下', '左下'][i], r ? w - s * 0.4 : s * 0.4, b ? h - s * 0.35 : s * 0.35); });
  g.strokeStyle = '#fff'; g.lineWidth = 2 * u; g.strokeRect(u, u, w - 2 * u, h - 2 * u);
  g.fillStyle = '#0b0c0e'; g.fillRect(w / 2 - m * 0.2, h / 2 - m * 0.045, m * 0.4, m * 0.09); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 ${m * 0.05}px sans-serif`; g.fillText(name.join(' × '), w / 2, h / 2);
  // 建物の形がある時は、映さない所を赤く、壁の上端と床を線で示す
  if (place) {
    const o = new OffscreenCanvas(w, h), q = o.getContext('2d'); q.fillStyle = '#000'; q.fillRect(0, 0, w, h); q.drawImage(place.mask, ...place.image); q.globalCompositeOperation = 'difference'; q.fillStyle = '#fff'; q.fillRect(0, 0, w, h); q.globalCompositeOperation = 'multiply'; q.fillStyle = '#8c1f1f'; q.fillRect(0, 0, w, h);
    g.globalCompositeOperation = 'lighten'; g.drawImage(o, 0, 0); g.globalCompositeOperation = 'source-over'; g.strokeStyle = '#4dd2ff'; g.lineWidth = 3 * u; g.setLineDash([12 * u, 8 * u]); g.strokeRect(...place.box); g.setLineDash([]);
  }
  return c;
}
