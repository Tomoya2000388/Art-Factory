// タッチ版の起動。?ui=tablet / ?ui=phone の時だけ touch.js・touch.css を読む。付いていなければPC版のまま。
// touch.js か touch.css を直したら、下の V だけを上げる（作品側の index.html は触らなくてよい）。
(()=>{
 const V='20261230-t9',d=document,q=new URLSearchParams(location.search),ui=q.get('ui'),base=d.currentScript.src;
 // 配色の読み込み（saved-palettes.js）と拍でキーフレーム（saved-beats.js）はPC版とタブレット版だけ。直したら P・Q を上げる
 const P='4',Q='2',part=n=>import(new URL(n,base).href).then(m=>m.ready).catch(()=>{}),palettes=async()=>{await part('saved-palettes.js?v='+P);await part('saved-beats.js?v='+Q)};
 if(ui!=='tablet'&&ui!=='phone'){addEventListener('DOMContentLoaded',palettes);return}
 const link=d.createElement('link');link.rel='stylesheet';link.href=new URL('touch.css?v='+V,base).href;d.head.append(link);
 // 見た目の試作（白と黒。touch-skin.css）。?skin=black / ?skin=white で開いたタブだけに効き、?skin=off で戻る。付けなければ何も読まない
 let skin=q.get('skin');try{if(skin)sessionStorage.setItem('af_skin',skin);else skin=sessionStorage.getItem('af_skin')}catch{}
 if(skin==='black'||skin==='white'){d.documentElement.dataset.skin=skin;const s=d.createElement('link');s.rel='stylesheet';s.href=new URL('touch-skin.css?v=1',base).href;d.head.append(s)}
 d.documentElement.classList.add('tc-wait');d.querySelector('meta[name=viewport]').content='width=device-width,initial-scale=1,viewport-fit=cover';
 addEventListener('DOMContentLoaded',async()=>{if(ui==='tablet')await palettes();void import(new URL('touch.js?v='+V,base).href)});
 // 速さの自動測定（studio/check/）から開かれた時。途中で落ちて読み込み直された作品は「落ちた」と記録して先へ進む
 if(!q.has('bench'))return;
 const KEY='artfactory_speedcheck2_'+ui,read=()=>{try{return JSON.parse(localStorage.getItem(KEY))}catch{return null}},s=read(),job=s?.list[s.i];
 if(!job||!location.pathname.includes(job.href))return;
 const B=window.__bench={job,index:s.i,total:s.list.length,over:false,
  finish(result){if(B.over)return;B.over=true;const n=read();n.results[job.no]=result;n.i=s.i+1;n.tries=0;localStorage.setItem(KEY,JSON.stringify(n));const next=n.list[n.i];location.replace(next?new URL('../../'+next.href+'?ui='+ui+'&bench=1',base).href:new URL('check/?ui='+ui,base).href)},
  quit(){B.over=true;const n=read();n.tries=0;localStorage.setItem(KEY,JSON.stringify(n));location.replace(new URL('check/?ui='+ui,base).href)}};
 s.tries=(s.tries||0)+1;localStorage.setItem(KEY,JSON.stringify(s));
 if(s.tries>2){B.finish({fail:'途中で落ちた'});return}
 let left=60;setInterval(()=>{if(!d.hidden&&--left<=0)B.finish({fail:'60秒たっても測れない'})},1000);
})();
