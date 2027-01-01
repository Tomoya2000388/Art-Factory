// 「海」のテーマ。種類・台紙・動き・背景をここで束ねる。別のテーマを作る時は、このフォルダと同じ形でもう1つ用意する。
export * from './templates.js';
import { SPECIES, ART } from './templates.js';
import { update, place, groundY } from './behavior.js';
import { DEFORM } from './deform.glsl.js';
import { BACKGROUNDS, scenery } from './backgrounds.js';
import { sampleCanvas, sampleList } from './samples.js';

export const id = 'ocean', version = 1;
export const title = { en: 'Living Ocean', ja: '生きている海' };
// size：台紙の絵の横幅（241mm）が、画面の高さの何倍になるか。half：海底で場所をとる幅の半分
export const BODY = { fish: { size: 0.27 }, shark: { size: 0.44 }, jellyfish: { size: 0.3 }, squid: { size: 0.33 }, turtle: { size: 0.34 }, ray: { size: 0.37 }, anemone: { size: 0.25, settles: true, reach: 92 / ART.w } };
export const settles = (type) => !!BODY[type]?.settles;
export const unit = (aspect) => Math.min(1, aspect / 1);
export const half = (type, aspect) => BODY[type].size * unit(aspect) * BODY[type].reach;
export { SPECIES, update, place, groundY, DEFORM, BACKGROUNDS, scenery, sampleCanvas, sampleList };
