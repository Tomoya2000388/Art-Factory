// 色の変換。原本は必ず #RRGGBB（大文字）。RGB・HSVはそこから計算する。
export function normalizeHex(v){
 const s=String(v).trim().replace(/^#/,'');
 if(/^[0-9a-f]{3}$/i.test(s))return '#'+[...s].map(c=>c+c).join('').toUpperCase();
 return /^[0-9a-f]{6}$/i.test(s)?'#'+s.toUpperCase():null;
}
export const hexToRgb=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));
export const rgbToHex=rgb=>'#'+rgb.map(v=>Math.max(0,Math.min(255,Math.round(v))).toString(16).padStart(2,'0')).join('').toUpperCase();
// H 0以上360未満、S・V 0〜100（小数のまま返す。無彩色は H=0）
export function rgbToHsv([r,g,b]){
 const max=Math.max(r,g,b),d=max-Math.min(r,g,b);let h=0;
 if(d)h=max===r?((g-b)/d+6)%6:max===g?(b-r)/d+2:(r-g)/d+4;
 return [h*60,max?d/max*100:0,max/255*100];
}
export function hsvToRgb([h,s,v]){
 s/=100;v/=100;const f=n=>{const k=(n+h/60)%6;return (v-v*s*Math.max(0,Math.min(k,4-k,1)))*255};
 return [f(5),f(3),f(1)];
}
export const hexToHsv=hex=>rgbToHsv(hexToRgb(hex));
export const hsvToHex=hsv=>rgbToHex(hsvToRgb(hsv));
// 表示用に丸めたHSV（359.6が360と出ないようにする）
export const roundHsv=([h,s,v])=>[Math.round(h)%360,Math.round(s),Math.round(v)];
export const rgbText=hex=>`rgb(${hexToRgb(hex).join(', ')})`;
export const hsvText=hex=>{const [h,s,v]=roundHsv(hexToHsv(hex));return `${h}°, ${s}%, ${v}%`};
// その色の上に置く文字の色（コントラスト比が高い方）
export function ink(hex){
 const [r,g,b]=hexToRgb(hex).map(v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4}),l=.2126*r+.7152*g+.0722*b;
 return l>.179?'#000000':'#FFFFFF';
}
// 文章の中から色コードを順番に拾う（# なしは6桁だけ）
export function findHexes(text){
 const out=[];for(const m of String(text).matchAll(/#([0-9a-f]{6}|[0-9a-f]{3})(?![0-9a-z])|(?<![0-9a-z#])[0-9a-f]{6}(?![0-9a-z])/gi)){const h=normalizeHex(m[0]);if(!out.includes(h))out.push(h)}
 return out;
}
