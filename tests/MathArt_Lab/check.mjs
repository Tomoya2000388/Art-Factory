// 作品の点検（ブラウザ不要）：node tests/MathArt_Lab/check.mjs MA-0084 MA-0080 …（番号なしなら公開中の全部）
// 数学の性質（check）、設定の範囲、見本、いろいろな値での数式（KaTeXで組めるか）、表、画面に出す文を調べる。
import {createRequire} from 'module';import {existsSync,readFileSync} from 'fs';
const root=new URL('../../site/MathArt_Lab/',import.meta.url),katex=createRequire(import.meta.url)('../../site/MathArt_Lab/vendor/katex/katex.min.js');
const {works,folder}=await import(new URL('catalog.js',root)),{ready}=await import(new URL('ready.js',root)),base=await import(new URL('kit/base.js',root));
const {columns}=await import(new URL('columns.js',root)),{kanji}=await import('./kanji.mjs');
const {prepare,defaults,tidy}=await import(new URL('kit/stage.js',root));let bad=0;
const ids=process.argv.slice(2).length?process.argv.slice(2):Object.keys(ready).filter(k=>ready[k]);
for(const id of ids){const w=works.find(x=>x.id===id),er=[];try{
 if(!w)throw Error('一覧にない番号です');const K={...base};if(w.dim==='3D')Object.assign(K,await import(new URL('kit/space.js',root)));
 const W=prepare((await import(new URL(`works/${folder(id)}/work.js`,root))).default(K)),R=base.random(id),keys=new Set;
 for(const p of W.params){if(keys.has(p.k))er.push(`設定 ${p.k} が2つある`);keys.add(p.k);if(!p.ja)er.push(`設定 ${p.k} に日本語名がない`);if(p.type==='range'&&(p.v<p.min||p.v>p.max))er.push(`${p.k} の初期値が範囲外`);if(p.type==='pick'&&!p.opts.some(o=>o[0]===p.v))er.push(`${p.k} の初期値が選択肢にない`)}
 if(!W.params.some(p=>p.main))er.push('main の設定がない');if(W.presets.length<3)er.push('見本は3つ以上');if(!W.hint)er.push('hint がない');if(W.colors.some(c=>!/^#[0-9a-f]{6}$/i.test(c)))er.push('色は #rrggbb');
 const states=[defaults(W),...W.presets.map(p=>{for(const k in p.p)if(!keys.has(k))er.push(`見本「${p.ja}」に知らない設定 ${k}`);const s=tidy(W,{...defaults(W),...p,p:{...defaults(W).p,...p.p}});for(const k in p.p)if(typeof p.p[k]!=='object'&&s.p[k]!==p.p[k])er.push(`見本「${p.ja}」の ${k}=${p.p[k]} が範囲外`);if(p.colors&&p.colors.length!==W.colors.length)er.push(`見本「${p.ja}」の色の数が違う`);return s})];
 for(const e of['min','max'])states.push(tidy(W,{p:Object.fromEntries(W.params.map(p=>[p.k,p.type==='range'?p[e]:p.v]))}));
 for(let i=0;i<60;i++)states.push(tidy(W,{p:Object.fromEntries(W.params.map(p=>[p.k,p.type==='range'?R.range(p.min,p.max):p.type==='pick'?R.pick(p.opts)[0]:p.type==='toggle'?R()<.5:p.v]))}));
 const L=W.learn,seen=new Set,text=s=>{if(seen.has(s))return;seen.add(s);if(/NaN|undefined|\[object/.test(s))er.push('おかしな文字：'+s.slice(0,80));for(const m of String(s).matchAll(/\$([^$]+)\$/g))form(m[1])},form=s=>{if(/NaN|undefined|Infinity/.test(s))er.push('おかしな数式：'+s.slice(0,120));try{katex.renderToString(s,{strict:false})}catch(e){er.push(e.message)}};
 if(!L.tex||!L.ask)er.push('learn.tex と learn.ask が必要');for(const p of W.params)if(p.tex)form(p.tex);if(L.about)text(L.about);(L.ask||[]).forEach(text);
 const co=columns[id];if(!co||!co.title||!co.math||!co.look||co.use.length<1)er.push('columns.js にコラムがない（見出し・使っている数学・数学の話・見る所）');else{const all=[co.title,...co.use,co.math,co.look];co.deep.forEach(d=>{if(!d.text)er.push('コラムの行の形が違う：'+d.label);else text(d.text);if(d.tex)form(d.tex)});all.push(...co.deep.filter(d=>d.label!=='おとなの数学').map(d=>d.label+d.text));all.forEach(text);if(co.tex)form(co.tex);else er.push('コラムの5行目（代表の式）がない');if(!co.deep.length)er.push('コラムに、濃い数学の行（定義・定理など）がない');if(w.stage==='e'){const ok=new Set(kanji.slice(1,+w.key[1]+1).join('')),ng=new Set([...all.join('').replace(/\{[^{}|]+\|[^{}|]+\}|\$[^$]+\$/g,'')].filter(c=>/\p{Script=Han}/u.test(c)&&!ok.has(c)));if(ng.size)er.push('コラムに、ふりがなのない習っていない漢字：'+[...ng].join(''))}}
 for(const s of states){for(const f of[...(L.tex?.(s.p,{})||[]),...(L.more?.(s.p,{})||[])]){if(f.note)text(f.note);if(f.tex)form(f.tex)}if(L.table){const t=L.table(s.p,{});for(const r of t.rows){if(r.length!==t.head.length)er.push('表の列の数が合わない');r.forEach(c=>text(String(c)))}}}
 const c=W.check?.();if(!c?.length)er.push('check（数学の点検）がない');else for(const [n,ok] of c)if(!ok)er.push('数学の点検に失敗：'+n);
 const src=readFileSync(new URL(`works/${folder(id)}/work.js`,root),'utf8');if(/^\s*import\s/m.test(src))er.push('import は使わず K から受け取る');if(/Math\.random|Date\.now|\beval\b|new Function/.test(src))er.push('Math.random・Date.now・eval は使わない（乱数は a.random）');
 if(!existsSync(new URL(`works/${folder(id)}/thumb.webp`,root)))er.push('thumb.webp がない（tests/MathArt_Lab/shot.mjs で作る）');
}catch(e){er.push(e.stack)}
 const u=[...new Set(er)];if(u.length)bad++;console.log(u.length?`✗ ${id}\n   ${u.slice(0,12).join('\n   ')}`:`✓ ${id} ${w.en}`)}
process.exitCode=bad?1:0;
