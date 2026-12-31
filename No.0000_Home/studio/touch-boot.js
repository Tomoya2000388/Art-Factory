// タッチ版の起動。?ui=tablet / ?ui=phone の時だけ touch.js・touch.css を読む。付いていなければPC版のまま。
// touch.js か touch.css を直したら、下の V だけを上げる（作品側の index.html は触らなくてよい）。
(()=>{
 const V='20261231-t10',d=document,q=new URLSearchParams(location.search),ui=q.get('ui'),base=d.currentScript.src;
 // 配色の読み込み（saved-palettes.js）と拍でキーフレーム（saved-beats.js）はPC版とタブレット版だけ。直したら P・Q を上げる
 const P='4',Q='2',part=n=>import(new URL(n,base).href).then(m=>m.ready).catch(()=>{}),palettes=async()=>{await part('saved-palettes.js?v='+P);await part('saved-beats.js?v='+Q)};
 // ベンチマーク（../benchmark/）から ?bench で開かれた時。測定は bench.js。直したら M を上げる
 const M='1';
 if(q.has('bench'))(()=>{
  const kind=ui==='tablet'||ui==='phone'?ui:'desktop',RUN='artfactory_bench_run_'+kind,OUT='artfactory_bench_'+kind;
  const get=k=>{try{return JSON.parse(localStorage.getItem(k))}catch{return null}},put=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}},s=get(RUN),job=s?.list[s.i],page=new URL('../benchmark/?ui='+kind,base).href;
  if(!job||!location.pathname.includes(job.href))return;
  // open は「この作品を画面に出して測っている最中」の印。ふつうに離れた時や裏に回った時は外すので、残っていれば測定中に落ちたと分かる
  const open=v=>{const n=get(RUN);if(n&&n.i===s.i&&!B.over){n.open=v;put(RUN,n)}};
  const B=window.__bench={index:s.i,total:s.list.length,over:false,
   finish(r){if(B.over)return;B.over=true;const n=get(RUN);if(!n||n.i!==s.i)return;const o=get(OUT)||{results:{}};o.results[job.id]={...r,at:Date.now()};put(OUT,o);n.i=s.i+1;n.open=false;put(RUN,n);const next=n.list[n.i];location.replace(next?new URL('../../'+next.href+'?'+(kind==='desktop'?'':'ui='+kind+'&')+'bench=1',base).href:page)},
   quit(){open(false);B.over=true;location.replace(page)}};
  if(s.open){B.finish({fail:'crash'});return}
  open(!d.hidden);addEventListener('pagehide',()=>open(false));addEventListener('pageshow',()=>open(!d.hidden));d.addEventListener('visibilitychange',()=>open(!d.hidden));
  let left=90;setInterval(()=>{if(!d.hidden&&--left<=0)B.finish({fail:window.__studio?.kf?'time':'load'})},1000);
  addEventListener('DOMContentLoaded',()=>{void import(new URL('bench.js?v='+M,base).href)});
 })();
 if(ui!=='tablet'&&ui!=='phone'){
  // PC版の見た目（黒地に白）の試作。?skin=black の時だけ pc-skin.css を読む。直したら K を上げる
  const K='2';
  if(q.get('skin')==='black'){const s=d.createElement('link');s.rel='stylesheet';s.href=new URL('pc-skin.css?v='+K,base).href;d.head.append(s);d.documentElement.dataset.pcSkin='black'}
  addEventListener('DOMContentLoaded',palettes);return}
 const link=d.createElement('link');link.rel='stylesheet';link.href=new URL('touch.css?v='+V,base).href;d.head.append(link);
 // 見た目（黒地に白。2026-12-31に標準になった）。直したら S を上げる
 const S='2',s2=d.createElement('link');s2.rel='stylesheet';s2.href=new URL('touch-skin.css?v='+S,base).href;d.head.append(s2);d.documentElement.dataset.skin='black';
 d.documentElement.classList.add('tc-wait');d.querySelector('meta[name=viewport]').content='width=device-width,initial-scale=1,viewport-fit=cover';
 addEventListener('DOMContentLoaded',async()=>{if(ui==='tablet')await palettes();void import(new URL('touch.js?v='+V,base).href)});
})();
