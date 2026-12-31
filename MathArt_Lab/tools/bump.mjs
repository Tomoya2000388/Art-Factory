// 土台（kit/・一覧）を変えた後に、読み込みの ?v= を全部1つ上げる：node MathArt_Lab/tools/bump.mjs
import {readdirSync,readFileSync,writeFileSync} from 'fs';const r=new URL('../',import.meta.url),f=[...readdirSync(r).filter(n=>/\.(html|js)$/.test(n)&&!/^(ready|catalog)/.test(n)),...readdirSync(new URL('kit/',r)).filter(n=>n.endsWith('.js')).map(n=>'kit/'+n)];
let m=0;const all=f.map(n=>[n,readFileSync(new URL(n,r),'utf8')]);for(const [,s] of all)for(const x of s.matchAll(/\?v=(\d+)/g))m=Math.max(m,+x[1]);for(const [n,s] of all)writeFileSync(new URL(n,r),s.replace(/\?v=\d+/g,'?v='+(m+1)));console.log('v='+(m+1));
