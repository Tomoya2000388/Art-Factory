// スマホの中で台紙を読み取り、絵を切り抜くための係（Web Worker）。写真は外へ出さない。
// phone.html に入れる形（cut.txt）は tests/No.I-0002_LivingOcean/build-phone.mjs で作る。
import * as theme from '../../../site/Interactive/works/No.I-0002_LivingOcean/themes/ocean/templates.js';
import { locate, straighten } from '../../../site/Interactive/works/No.I-0002_LivingOcean/core/extract.js';

onmessage = ({ data: { image, width } }) => {
  const place = locate(image, theme), p = place.problems;
  // 管理画面（manager/main.js の receive）と同じ分け方にする
  const code = p.includes('two-sheets') ? 'two' : p.length && p.every((x) => x === 'bent') ? 'bent' : p.length || !place.type || !place.matrix ? 'sheet' : '';
  if (code) return postMessage({ code });
  const t = theme.template(place.type, place.version), flat = straighten(image, place.matrix, theme, t.art, width);
  postMessage({ type: place.type, outline: t.outline, line: t.line, art: t.art, flat }, [flat.data.buffer]);
};
