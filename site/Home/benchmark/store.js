// ベンチマークの結果。この端末のブラウザの中だけに、画面の種類（phone / tablet / desktop）ごとに保存する。
//   artfactory_bench_種類      … 結果 {results:{id:{avg,low,at} または {fail,at}}}
//   artfactory_bench_run_種類  … 測っている途中の状態（studio/touch-boot.js が作品側で読み書きする）
const get=k=>{try{return JSON.parse(localStorage.getItem(k))}catch{return null}},put=(k,v)=>{try{v?localStorage.setItem(k,JSON.stringify(v)):localStorage.removeItem(k);return true}catch{return false}};
export const readResults=ui=>get('artfactory_bench_'+ui)?.results||{},clearResults=ui=>put('artfactory_bench_'+ui,null);
export const readRun=ui=>get('artfactory_bench_run_'+ui),writeRun=(ui,v)=>put('artfactory_bench_run_'+ui,v);
export function addResult(ui,id,r){const results=readResults(ui);results[id]={...r,at:Date.now()};return put('artfactory_bench_'+ui,{results})}

// 区分（2026-12-31に決めた）。ok＝表記なし、heavy＝表記だけ、warn・crash＝表記と確認画面
export const LEVEL={
 ok:{name:'なめらかに動く'},
 heavy:{name:'動作が重い場合があります'},
 warn:{name:'動作しない場合があります',ask:'動きが止まったり、操作に反応しなくなったりすることがあります。'},
 crash:{name:'アプリが落ちる場合があります',ask:'画面が突然閉じたり、読み込み直されたりすることがあります。'}};
// fail の種類：crash＝測定中に落ちた、draw＝描けない、stuck＝再生が進まない、time＝時間切れ、load＝読み込めない（通信の都合もあるので区分しない）
export const FAIL={crash:'測定中に落ちた',draw:'描画できない',stuck:'再生が進まない',time:'時間内に測れない',load:'読み込めない'};
export function level(r){
 if(!r)return null;
 if(r.fail)return r.fail==='crash'?'crash':r.fail==='load'?null:'warn';
 return r.avg>=90?'ok':r.avg>=80?'heavy':r.avg>=70?'warn':'crash';
}
