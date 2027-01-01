// ベンチマークの画面。作品側の測定は ../studio/bench.js、保存と区分は store.js。
import {works as all} from '../../Tools/catalog.js?v=10';
import {readResults,clearResults,readRun,writeRun,addResult,level,LEVEL,FAIL} from './store.js?v=1';
// さくっと計測で測る作品：実機で遅かった作品と、計算や描画の負荷が大きかった作品。新しく重い作品を足したら、ここにも足す
const HEAVY=['0002','0003','0004','0007','0008','0012','0014','0017','0022','0027','0047','0048','0053','0055','0064','0065'].map(n=>'T-'+n);
const $=id=>document.getElementById(id),h=(tag,cls,...kids)=>{const e=document.createElement(tag);if(cls)e.className=cls;e.append(...kids);return e};
const works=all.filter(w=>w.id.startsWith('T-')),SEC=11,mins=n=>`約${Math.max(1,Math.round(n*SEC/60))}分`;
const q=new URLSearchParams(location.search).get('ui'),touch=matchMedia('(pointer:coarse)').matches; // 端末の見分け方は入口（entrance.js）と同じ
let ui=['phone','tablet','desktop'].includes(q)?q:!touch?'desktop':Math.min(screen.width,screen.height)<600?'phone':'tablet';
const go=run=>{const w=run.list[run.i];location.href=`../../Tools/${w.href}?${ui==='desktop'?'':'ui='+ui+'&'}bench=1`};
function start(list){
 if(!list.length)return;const run={i:0,open:false,list:list.map(w=>({id:w.id,href:w.links.find(l=>l.main).href.split('?')[0]}))};
 if(!writeRun(ui,run)){alertText('このブラウザには結果を保存できないため、測れません。プライベートブラウズを使っている場合は、ふつうの画面で開いてください。');return}
 go(run);
}
const alertText=t=>{$('resume').hidden=false;$('rest').textContent=t;$('resume').querySelector('.acts').hidden=true};
const heavy=works.filter(w=>HEAVY.includes(w.id)),careful=()=>{const r=readResults(ui);return works.filter(w=>['heavy','warn','crash'].includes(level(r[w.id])))};
function show(){
 for(const b of $('kinds').children)b.setAttribute('aria-pressed',String(b.dataset.ui===ui));
 // 測定中の印が残ったまま戻ってきた＝その作品で画面が落ちた
 let run=readRun(ui);if(run?.open){addResult(ui,run.list[run.i].id,{fail:'crash'});run.i++;run.open=false;writeRun(ui,run)}
 if(run&&run.i>=run.list.length){writeRun(ui,null);run=null}
 $('resume').querySelector('.acts').hidden=false;$('resume').hidden=!run;$('starts').hidden=!!run;if(run)$('rest').textContent=`測定の途中です。あと${run.list.length-run.i}作品（${mins(run.list.length-run.i)}）残っています。`;
 $('short').lastChild.textContent=`重い作品を中心に${heavy.length}作品　${mins(heavy.length)}`;$('full').lastChild.textContent=`全${works.length}作品　${mins(works.length)}`;
 const saved=readResults(ui),rows=works.filter(w=>saved[w.id]).map(w=>({w,r:saved[w.id],k:level(saved[w.id])}));$('result').hidden=!rows.length;if(!rows.length)return;
 $('when').textContent=`${works.length}作品のうち${rows.length}作品を測定ずみ　${new Date(Math.max(...rows.map(x=>x.r.at))).toLocaleDateString('ja-JP',{year:'numeric',month:'long',day:'numeric'})}`;
 $('sums').replaceChildren(...Object.entries(LEVEL).map(([k,l])=>{const n=rows.filter(x=>x.k===k).length;return h('div',k+(n?' on':''),h('dt','',l.name),h('dd','',String(n)))}));
 $('list').href=`../../Tools/${ui}/`;$('again').hidden=!!run||!careful().length;
 const line=({w,r})=>{const i=h('i');i.style.width=(r.fail?0:r.avg)+'%';return h('li','',h('span','no','No.'+w.no),h('span','',w.name,h('span','ja',w.ja)),h('span','bar',i),h('span','val',r.fail?FAIL[r.fail]:r.avg+'%'))};
 $('rows').replaceChildren(...['crash','warn','heavy',null,'ok'].flatMap(k=>{const l=rows.filter(x=>x.k===k).sort((a,b)=>(a.r.avg??-1)-(b.r.avg??-1));return l.length?[h('h3',k&&k!=='ok'?'care':'',k?LEVEL[k].name:'測れなかった作品'),h('ul','',...l.map(line))]:[]}));
}
for(const b of $('kinds').children)b.onclick=()=>{ui=b.dataset.ui;history.replaceState(null,'','?ui='+ui);show()};
$('short').onclick=()=>start(heavy);$('full').onclick=()=>start(works);$('again').onclick=()=>start(careful());
$('go-on').onclick=()=>{const r=readRun(ui);r?go(r):show()};$('drop').onclick=()=>{writeRun(ui,null);show()};
const NAME={phone:'スマホ版',tablet:'タブレット版',desktop:'PC版'},flash=(b,t)=>{const o=b.textContent;b.textContent=t;setTimeout(()=>{b.textContent=o},2000)};
$('copy').onclick=async()=>{const s=readResults(ui),t=`${NAME[ui]} ${screen.width}x${screen.height}\n${navigator.userAgent}\n`+works.filter(w=>s[w.id]).map(w=>`${w.no}:${s[w.id].fail||s[w.id].avg+'/'+s[w.id].low}`).join(' ');try{await navigator.clipboard.writeText(t);flash($('copy'),'コピーしました')}catch{flash($('copy'),'コピーできませんでした')}};
// 消す時は、もう一度押して確かめる
let sure=0;$('clear').onclick=()=>{if(!sure){$('clear').textContent='もう一度押すと消えます';sure=setTimeout(()=>{sure=0;$('clear').textContent='結果を消す'},4000);return}clearTimeout(sure);sure=0;$('clear').textContent='結果を消す';clearResults(ui);show()};
addEventListener('pageshow',e=>{if(e.persisted)show()});
show();
