// 台紙1ページ分のHTML。印刷用PDF（sheets/）は、tests/No.I-0002_LivingOcean/build-sheets.mjs がこれをPDFにしたもの。
import { PAGE, MARK, ART, LINE, SPECIES, template, markOrigin } from './templates.js';
import { encode, bit, CELLS } from '../../core/marker-code.js';

function marker(code, version, corner) {
  const [x, y] = markOrigin(corner), u = MARK.size / CELLS, word = encode(code, version, corner);
  let out = `<rect x="${x - 2}" y="${y - 2}" width="${MARK.size + 4}" height="${MARK.size + 4}" fill="#fff"/><rect x="${x}" y="${y}" width="${MARK.size}" height="${MARK.size}" fill="#111"/>`;
  const n = CELLS - 2;
  for (let i = 0; i < n * n; i++) if (bit(word, i)) out += `<circle cx="${(x + (i % n + 1.5) * u).toFixed(3)}" cy="${(y + ((i / n | 0) + 1.5) * u).toFixed(3)}" r="${(u * 0.47).toFixed(3)}" fill="#fff"/>`;
  return out;
}
// 枠の模様。ゆっくり重なる波の線
function waves() {
  let d = '';
  for (let k = 0; k < 74; k++) {
    const y0 = 5 + k * 2.75;
    for (let x = 5; x <= 292; x += 3.5) {
      const y = y0 + 2.1 * Math.sin(x * 0.085 + k * 0.33) + 1.1 * Math.sin(x * 0.041 - k * 0.21);
      d += `${x === 5 ? 'M' : 'L'}${x} ${y.toFixed(2)}`;
    }
  }
  return d;
}
const ruby = (list) => list.map(([t, k]) => k ? `<ruby>${t}<rt>${k}</rt></ruby>` : t).join('');

export function sheet(type, logo) {
  const t = template(type), s = SPECIES[type], { w, h } = PAGE;
  const id = `${t.id} v${t.version}`;
  return `<section class="sheet" data-type="${type}">
<svg viewBox="0 0 ${w} ${h}">
<clipPath id="edge"><rect x="5" y="5" width="${w - 10}" height="${h - 10}"/></clipPath>
<path d="${waves()}" fill="none" stroke="#d3d3d3" stroke-width="1" clip-path="url(#edge)"/>
<rect x="28" y="9.5" width="241" height="15.5" rx="2" fill="#fff"/>
<rect x="11" y="28" width="12" height="154" rx="2" fill="#fff"/><rect x="${w - 23}" y="28" width="12" height="154" rx="2" fill="#fff"/>
<rect x="196" y="189.5" width="73" height="6" rx="1.5" fill="#fff"/>
<rect x="${ART.x}" y="${ART.y}" width="${ART.w}" height="${ART.h}" rx="6" fill="#fff" stroke="#111" stroke-width=".7"/>
${[0, 1, 2, 3].map((i) => marker(s.code, t.version, i)).join('')}
<g transform="translate(${ART.x} ${ART.y})" fill="none" stroke-linecap="round" stroke-linejoin="round">
${t.guides.map((d) => `<path d="${d}" stroke="#b9b9b9" stroke-width=".55" stroke-dasharray="1.9 1.7"/>`).join('')}
<path d="${t.outline}" stroke="#222" stroke-width="${LINE}"/></g>
</svg>
<div class="logo">${logo}</div>
<div class="call"><p><b>Color inside the lines!</b><b lang="ja">${ruby([['線', 'せん'], ['の'], ['中', 'なか'], ['に、すきな'], ['色', 'いろ'], ['や'], ['模様', 'もよう'], ['をかいてね！']])}</b></p><p><span lang="zh-CN">请在线内画上喜欢的颜色和花纹。</span><span lang="ko">선 안쪽에 좋아하는 색과 무늬를 그려 주세요!</span></p></div>
<div class="names">${s.names.map((n, i) => `<span lang="${['en', 'ja', 'zh-CN', 'ko'][i]}">${n}</span>`).join('<i></i>')}</div>
<p class="side left">${s.en}</p><p class="side right" lang="ja">${ruby(s.fact)}</p>
<p class="id">Living Ocean&ensp;${id}&ensp;/&ensp;© Art Factory</p>
</section>`;
}
export const SHEET_CSS = `@page{size:297mm 210mm;margin:0}*{box-sizing:border-box}html,body{margin:0}
.sheet{position:relative;width:297mm;height:210mm;overflow:hidden;background:#fff;color:#111;font-family:"M PLUS Rounded 1c","Noto Sans SC","Noto Sans KR",sans-serif;font-weight:700;break-after:page}
.sheet:last-child{break-after:auto}.sheet svg{display:block}.sheet>svg{position:absolute;inset:0;width:297mm;height:210mm}
.sheet [lang="zh-CN"]{font-family:"Noto Sans SC"}.sheet [lang=ko]{font-family:"Noto Sans KR"}
.sheet p{margin:0}.logo{position:absolute;left:31mm;top:13.4mm;width:38mm}.logo svg{width:100%;height:auto}
.call{position:absolute;left:74mm;top:9.5mm;height:15.5mm;display:flex;flex-direction:column;justify-content:center;gap:.6mm;white-space:nowrap}
.call p:first-child{font-size:3.5mm;line-height:5.6mm;font-weight:800}.call b{font-weight:800}.call p:last-child{font-size:2.35mm;line-height:3.2mm}.call p>*+*{margin-left:4mm}
.sheet rt{font-size:1.45mm;font-weight:700}
.names{position:absolute;right:31mm;top:12.6mm;height:9.4mm;padding:0 4mm;border:.35mm solid #111;border-radius:1.5mm;display:flex;align-items:center;gap:2.4mm;font-size:3.1mm;white-space:nowrap}.names i{width:.25mm;height:4mm;background:#111}
.side{position:absolute;top:28mm;height:154mm;width:12mm;writing-mode:vertical-rl;display:flex;align-items:center;justify-content:center;font-size:3.1mm;letter-spacing:.03em;white-space:nowrap}
.side.right{display:block;text-align:center;line-height:12mm;font-size:3.5mm;letter-spacing:.08em}
.left{left:11mm}.right{right:11mm}
.id{position:absolute;right:30mm;top:189.5mm;line-height:6mm;font-size:2.2mm;letter-spacing:.04em;white-space:nowrap}`;
