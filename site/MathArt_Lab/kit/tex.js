// 数式（KaTeX、同梱）と、ふりがなつきの文。
const base=new URL('../vendor/katex/',import.meta.url);let ready;
export const loadTex=()=>ready||=new Promise((ok,no)=>{const l=document.createElement('link');l.rel='stylesheet';l.href=new URL('katex.min.css',base);document.head.append(l);const s=document.createElement('script');s.src=new URL('katex.min.js',base);s.onload=()=>ok(window.katex);s.onerror=no;document.head.append(s)});
export function tex(el,src,display=false){if(el._tex===src)return el;el._tex=src;loadTex().then(k=>{if(el._tex===src)k.render(src,el,{displayMode:display,throwOnError:false,strict:false,trust:false})}).catch(()=>{el.textContent=src});return el}
// 幅に収まらない式を縮める（組み終わってから）
export const fit=(el,min=.7)=>loadTex().then(()=>{el.style.fontSize='';const w=el.clientWidth,s=el.scrollWidth;if(w&&s>w)el.style.fontSize=parseFloat(getComputedStyle(el).fontSize)*Math.max(min,w/s*.98)+'px'}).catch(()=>{});
// 文の中の {漢字|かんじ} はふりがな、$...$ は数式になる。HTMLとしては扱わない
export function rich(el,text){if(el._rich===text)return el;el._rich=text;el.replaceChildren();
 for(const part of String(text).split(/(\$[^$]+\$|\{[^{}|]+\|[^{}|]+\})/)){if(!part)continue;
  if(part[0]==='$'&&part.length>2)el.append(tex(document.createElement('span'),part.slice(1,-1)));
  else if(part[0]==='{'&&part.includes('|')){const [a,b]=part.slice(1,-1).split('|'),r=document.createElement('ruby'),t=document.createElement('rt');t.textContent=b;r.append(a,t);el.append(r)}
  else el.append(part)}return el}
