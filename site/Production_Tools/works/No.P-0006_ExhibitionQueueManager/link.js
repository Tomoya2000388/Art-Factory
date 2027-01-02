// 画面とサーバーのやりとり。練習モードでは、同じ画面のまま、親ページの中にある判定へつなぐ
const q=new URLSearchParams(location.search);
export const practice=(()=>{try{return parent!==window&&(parent.queuePreview||parent.queuePractice)||null}catch{return null}})();
export const eventId=practice?'practice':(q.get('e')||'').replace(/[^a-z0-9]/g,'');
let gap=0;export const now=()=>practice?practice.now():Date.now()+gap;// サーバーの時刻（画面に出すためのもの。判定はサーバーがする）
export const skew=()=>-gap;
export const secret=()=>btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(16)))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=/g,'');
export const requestId=()=>secret();
const wait=ms=>new Promise(r=>setTimeout(r,ms));
// 通信そのものの失敗は {ok:false, code:'net'}。断られた時はサーバーの code
export async function api(path,{body,method='POST',as,raw,tries=1}={}){
 for(let n=0;;n++){
  try{
   const sent=Date.now(),c=new AbortController,t=setTimeout(()=>c.abort(),12000);
   const r=await fetch('/api/'+path,{method,credentials:'same-origin',cache:'no-store',signal:c.signal,headers:{...(as?{'x-as':as}:{}),...(raw?{}:{'content-type':'application/json'})},body:raw??(body===undefined?undefined:JSON.stringify(body))}).finally(()=>clearTimeout(t));
   const o=await r.json();if(o.now)gap=o.now-(sent+Date.now())/2;return o;
  }catch{if(n+1>=tries)return{ok:false,code:'net'};await wait(600*2**n)}
 }
}
export function connect(as,{id=eventId,client}={}){
 const on=new Set,link={online:true,on:f=>on.add(f),emit:m=>{for(const f of on)f(m)}};
 if(practice){const p=practice.attach(as,client||q.get('c')||as,link.emit);link.call=async(op,args)=>{await 0;return p.call(op,args)};link.image=n=>practice.image(n);link.upload=async(k,b)=>({ok:true,name:practice.keep(k,b)});link.start=()=>p.hello();link.close=()=>p.close();link.address=practice.address;return link}
 link.call=(op,args,o={})=>api(`e/${id}/${op}`,{body:args||{},as,...o});
 link.image=n=>`/api/e/${id}/image/${n}`;
 link.upload=(kind,blob)=>api(`e/${id}/image/${kind}`,{method:'PUT',raw:blob,as});
 link.address=()=>location.origin;
 let ws=null,fails=0,timer=0,ping=0,closed=false,alive=0;
 const state=v=>{if(link.online!==v){link.online=v;link.emit({t:'online',online:v})}};
 const open=()=>{
  clearTimeout(timer);if(closed||ws&&ws.readyState<2)return;const s=ws=new WebSocket(`${location.origin.replace('http','ws')}/api/e/${id}/live?as=${as}`);
  s.onopen=()=>{fails=0;alive=Date.now();state(true)};
  s.onmessage=e=>{alive=Date.now();if(e.data==='pong')return;const m=JSON.parse(e.data);if(m.now)gap=m.now-Date.now();link.emit(m)};
  s.onclose=()=>{if(ws!==s)return;ws=null;if(closed)return;if(++fails>1)state(false);if(document.hidden)return;timer=setTimeout(open,Math.min(30000,800*2**fails)*(.6+Math.random()*.8))};
 };
 // 画面を見ている間だけ生存確認する。戻ってきた時はすぐつなぎ直す
 const back=()=>{if(document.hidden||closed)return;if(ws&&ws.readyState===1&&Date.now()-alive>45000){const s=ws;ws=null;s.close()}fails=0;open()};
 link.start=()=>{open();ping=setInterval(()=>{if(document.hidden)return;if(ws?.readyState===1){if(Date.now()-alive>70000){const s=ws;ws=null;s.close();open();return}ws.send('ping')}},25000);document.addEventListener('visibilitychange',back);addEventListener('online',back);addEventListener('pageshow',back)};
 link.close=()=>{closed=true;clearInterval(ping);clearTimeout(timer);ws?.close()};
 return link;
}
// 中継所の接続コード：https://（中継所）#（鍵）。形はLiving Oceanと同じだが、整理券システム独自のもの
export function relayUrl(text){try{const u=new URL(String(text).trim());if(u.protocol!=='https:'&&!/^(localhost|127\.0\.0\.1)$/.test(u.hostname)||u.username)return null;const key=decodeURIComponent(u.hash.slice(1));return key?{origin:u.origin,key}:null}catch{return null}}
export const isOcean=u=>/^https:\/\/living-ocean\./.test(u?.origin||'');// まちがえて貼りやすいので、移る前に知らせる
export const relayText=(origin,key)=>`${origin}#${encodeURIComponent(key)}`;
// 12桁の番号は 4-4-4 で見せる
export const four=s=>s.replace(/(\d{4})(?=\d)/g,'$1 ');
export const clock=(t,tz)=>t==null?'':new Intl.DateTimeFormat('ja-JP',{timeZone:tz,hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(t);
// 券のQRコードの中身。ほかのイベントの券だと分かるように、イベントの番号も入れる
export const qrText=(ev,token)=>`AFQ:${ev}:${token}`;
export function readQr(text,ev){const m=/^AFQ:([a-z0-9]+):([\w-]{10,40})$/.exec(text||'');return!m?{bad:'notTicket'}:m[1]!==ev?{bad:'otherEvent'}:{qr:m[2]}}
