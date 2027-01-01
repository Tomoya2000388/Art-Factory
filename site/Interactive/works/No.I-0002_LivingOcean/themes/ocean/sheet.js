// 台紙1ページ分のHTML。印刷用PDF（sheets/）は、tests/No.I-0002_LivingOcean/build-sheets.mjs がこれをPDFにしたもの。
import { PAGE, MARK, ART, LINE, SPECIES, template, markOrigin } from './templates.js';
import { encode, bit, CELLS } from '../../core/marker-code.js';

function marker(code, version, corner) {
  const [x, y] = markOrigin(corner), u = MARK.size / CELLS, word = encode(code, version, corner);
  let out = `<rect x="${x - 2}" y="${y - 2}" width="${MARK.size + 4}" height="${MARK.size + 4}" fill="#fff"/><rect x="${x}" y="${y}" width="${MARK.size}" height="${MARK.size}" fill="#111"/>`;
  const n = CELLS - 2, q = u * 0.84, e = (u - q) / 2;
  for (let i = 0; i < n * n; i++) if (bit(word, i)) out += `<rect x="${(x + (i % n + 1) * u + e).toFixed(3)}" y="${(y + ((i / n | 0) + 1) * u + e).toFixed(3)}" width="${q.toFixed(3)}" height="${q.toFixed(3)}" fill="#fff"/>`;
  return out;
}
// 左右の帯。3つの波を足した長さの線を並べる。波の組み合わせは種類ごとに違い、同じ帯は2つとない
function band(code, side) {
  let d = ''; const top = ART.y, n = 106, x = side ? PAGE.w - 11 : 11, go = side ? -1 : 1;
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1) * Math.PI * 2, v = (Math.sin(t * (code + 1)) + Math.sin(t * (2 * code + 3) + code) * 0.6 + Math.sin(t * 2 + side * Math.PI) * 0.9) / 2.5;
    d += `M${x} ${(top + i * ART.h / (n - 1)).toFixed(2)}h${(go * (6.2 + 5.2 * v)).toFixed(2)}`;
  }
  return d;
}
const ruby = (list) => list.map(([t, k]) => k ? `<ruby>${t}<rt>${k}</rt></ruby>` : t).join('');

export function sheet(type, logo) {
  const t = template(type), s = SPECIES[type], { w, h } = PAGE;
  const id = `${t.id} v${t.version}`;
  return `<section class="sheet" data-type="${type}">
<svg viewBox="0 0 ${w} ${h}">
<path d="${band(s.code, 0)}${band(s.code, 1)}" fill="none" stroke="#9a9a9a" stroke-width=".5"/>
<rect x="${ART.x}" y="${ART.y}" width="${ART.w}" height="${ART.h}" fill="#fff" stroke="#111" stroke-width=".35"/>
${[0, 1, 2, 3].map((i) => marker(s.code, t.version, i)).join('')}
<g transform="translate(${ART.x} ${ART.y})" fill="none" stroke-linecap="round" stroke-linejoin="round">
${t.guides.map((d) => `<path d="${d}" stroke="#b9b9b9" stroke-width=".55" stroke-dasharray="1.9 1.7"/>`).join('')}
<path d="${t.outline}" stroke="#222" stroke-width="${LINE}"/></g>
</svg>
<div class="title"><b lang="ja">${/[一-龠]/.test(s.ja) ? ruby([[s.ja, s.kana]]) : s.ja}</b><p>${[0, 2, 3].map((i) => `<span lang="${['en', 'ja', 'zh-CN', 'ko'][i]}">${s.names[i]}</span>`).join('')}</p></div>
<div class="call"><p lang="ja">${ruby([['線', 'せん'], ['の'], ['中', 'なか'], ['に、すきな'], ['色', 'いろ'], ['や'], ['模様', 'もよう'], ['をかいてね！']])}</p><p><span>Color inside the lines!</span><span lang="zh-CN">请在线内画上喜欢的颜色和花纹。</span><span lang="ko">선 안쪽에 좋아하는 색과 무늬를 그려 주세요!</span></p></div>
<div class="logo">${logo}</div>
<div class="fact"><p lang="ja">${ruby(s.fact)}</p><p>${s.en}</p></div>
<p class="id">Living Ocean<br>${id}<br>© Art Factory</p>
</section>`;
}
export const SHEET_CSS = `@page{size:297mm 210mm;margin:0}*{box-sizing:border-box}html,body{margin:0}
.sheet{position:relative;width:297mm;height:210mm;overflow:hidden;background:#fff;color:#111;font-family:"M PLUS Rounded 1c","Noto Sans SC","Noto Sans KR",sans-serif;font-weight:700;break-after:page}
.sheet:last-child{break-after:auto}.sheet svg{display:block}.sheet>svg{position:absolute;inset:0;width:297mm;height:210mm}
.sheet [lang="zh-CN"]{font-family:"Noto Sans SC"}.sheet [lang=ko]{font-family:"Noto Sans KR"}
.sheet p{margin:0}.sheet rt{font-size:1.5mm;font-weight:700}
.title{position:absolute;left:28mm;top:10mm;height:15mm;display:flex;align-items:center;gap:4mm;white-space:nowrap}.title b{font-size:9.6mm;line-height:1;font-weight:800;letter-spacing:-.02em}.title p{display:flex;flex-direction:column;font-size:2.7mm;line-height:3.9mm}
.title rt{font-size:2mm;letter-spacing:.05em}
.call{position:absolute;right:28mm;top:10mm;height:15mm;display:flex;flex-direction:column;justify-content:center;align-items:flex-end;white-space:nowrap}.call p:first-child{font-size:4.6mm;line-height:7.6mm;font-weight:800}.call p:last-child{font-size:2.35mm;line-height:3.6mm}.call span+span{margin-left:3.5mm}
.logo{position:absolute;left:28mm;top:190.4mm;width:36mm}.logo svg{width:100%;height:auto}
.fact{position:absolute;left:72mm;top:187.4mm;height:12.6mm;display:flex;flex-direction:column;justify-content:center;white-space:nowrap;padding-left:5mm}.fact::before{content:"";position:absolute;left:0;top:2.2mm;bottom:1.2mm;width:.35mm;background:#111}.fact p:first-child{font-size:3.4mm;line-height:5.6mm}.fact p:last-child{font-size:2.5mm;line-height:3.6mm}
.id{position:absolute;right:28mm;top:188.6mm;font-size:2.1mm;line-height:3.3mm;letter-spacing:.03em;text-align:right;white-space:nowrap}`;
