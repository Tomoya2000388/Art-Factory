// 数学のコラム（文は ../columns.js）を組み立てる。作品の画面と、一覧の作品紹介で使う
import {columns} from '../columns.js?v=5';
import {tex,rich} from './tex.js?v=5';
const el=(t,c,s)=>{const e=document.createElement(t);if(c)e.className=c;return s==null?e:rich(e,s)};
export const tags=id=>columns[id].use.map(t=>el('span','',t));
export function column(box,id){const c=columns[id],f=el('div','tex');if(c.tex)tex(f,c.tex,true);box.replaceChildren(el('h3','',c.title),el('p','',c.math),...(c.tex?[f]:[]),el('h4','','ここを見てみよう'),el('p','',c.look),...c.deep.map(d=>{const b=el('section','deep'),x=el('div','tex');b.append(el('h4','',d.label),el('p','',d.text));if(d.tex)b.append(tex(x,d.tex,true));return b}))}
