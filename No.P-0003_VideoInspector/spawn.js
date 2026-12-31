// 公開版の係の作り方。Blob から始めると、ページと同じ「通信禁止」の決まり（CSP）が係にもかかる。オフライン版では tools/build.mjs が別の作り方に差し替える
let url;export const OFFLINE=false;
export const spawn=()=>new Worker(url??=URL.createObjectURL(new Blob([`import ${JSON.stringify(new URL('./engine.worker.js?v=1',import.meta.url).href)}`],{type:'text/javascript'})),{type:'module'});
