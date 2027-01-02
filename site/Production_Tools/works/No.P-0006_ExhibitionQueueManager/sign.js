// 入口に置くタブレットの画面。見るだけで、操作はない。出す内容は、サーバーから届いた案内（pub）だけで決める
import {connect,eventId,practice,clock} from './link.js';
import {garden} from './flower.js';
import {qrcode} from './qrcode.mjs';
const $=id=>document.getElementById(id),main=$('main'),link=connect('guest');let pub=null,gone=false,drawn='',flowers=null;
const h=(t,c,...k)=>{const e=document.createElement(t);if(c)e.className=c;e.append(...k.filter(x=>x!=null&&x!==false));return e};
function qr(text){const q=qrcode(0,'M');q.addData(text);q.make();const n=q.getModuleCount(),s=12,c=h('canvas','qr');c.width=c.height=(n+8)*s;c.setAttribute('role','img');c.setAttribute('aria-label','QRコード');const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.fillStyle='#000';for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(q.isDark(y,x))g.fillRect((x+4)*s,(y+4)*s,s,s);return c}
const url=()=>practice?new URL('./',location.href).href:`${link.address()}/guest?e=${pub.id}`;
// {num:大きな数字, ja, en, note:[日本語,英語], ask:QRコードの下の言葉}
function view(){
 if(gone)return{ja:'イベントが見つかりません',en:'Event not found'};
 const ticket=pub.mode==='timed'||pub.mode==='lottery',lot=pub.mode==='lottery',get=lot?['QRコードを読み取って、抽選に申し込めます','Scan to enter the lottery']:['QRコードを読み取って、整理券を受け取れます','Scan to get a timed ticket'];
 if(pub.phase==='before')return{ja:'運営前',en:'Not open yet',note:[`${clock(pub.openAt,pub.tz)} から`,`Opens at ${clock(pub.openAt,pub.tz)}`]};
 if(pub.ended||!ticket&&pub.can==='none')return{ja:'本日終了',en:'Closed for today'};
 if(ticket&&pub.can==='none'&&!pub.admissionPaused)return{ja:'本日発券終了',en:'No more tickets today',note:['本日有効なチケットをお持ちの方のみ入場できます','Valid ticket holders for today may still enter']};
 if(pub.admissionPaused)return{ja:'システムの不具合のため休止中',en:'Temporarily closed due to a system issue',note:ticket&&['券をお持ちの方は、復旧した場合は時間が過ぎていても使用できます','Once we reopen, tickets stay valid even if their time has passed'],ask:ticket&&!pub.issuePaused&&pub.can!=='none'&&get};
 if(!ticket)return{num:pub.wait,ja:'分待ち',en:'min wait'};
 if(pub.issuePaused)return{ja:'発券を一時停止しています',en:'Tickets are paused',note:['券をお持ちの方は入場できます','Ticket holders may enter']};
 return{ja:lot?'抽選券発券中':'整理券発券中',en:lot?'Lottery tickets available':'Timed tickets available',ask:get};
}
function show(){
 if(!pub&&!gone)return;const v=view();$('bad').hidden=link.online;$('prac').hidden=!pub?.practice;
 const logo=pub?.brand.logo?link.image(pub.brand.logo):'',b=$('brand'),k=logo+(pub?.name||'');if(b.dataset.k!==k){b.dataset.k=k;const i=new Image;i.src=logo;i.alt=pub?.name||'';b.replaceChildren(logo?i:pub?.name||'')}
 const key=JSON.stringify(v);if(key!==drawn){
  drawn=key;document.body.dataset.kind=v.ask?'qr':v.num!=null?'num':'text';document.body.classList.toggle('long',v.ja.length>8);
  main.replaceChildren(h('section','',v.num!=null?h('h1','num',String(v.num),h('span','',v.ja)):h('h1','',v.ja),h('p','en',v.en),v.note&&h('p','note',v.note[0]),v.note&&h('p','en small',v.note[1])),...(v.ask?[h('figure','',qr(url()),h('figcaption','',h('b','',v.ask[0]),h('span','',v.ask[1])))]:[]));
 }
 const f=pub&&pub.brand.flower!==false;$('flowers').hidden=!f;if(!f)return;flowers||=garden($('flowers'),{colors:pub.brand.colors});flowers.colors(pub.brand.colors);
 const wide=innerWidth>innerHeight,kind=document.body.dataset.kind;flowers.place(wide?(kind==='qr'?.56:1.02):.9);flowers.set({seed:pub.id,count:kind==='qr'?6:8,state:v.num!=null||v.ask?'bloom':'rest'});
}
// 置いている間、画面を消さない
let lock=null;const awake=async()=>{if(document.hidden||lock&&!lock.released)return;try{lock=await navigator.wakeLock?.request('screen')}catch{}};
document.addEventListener('visibilitychange',awake);addEventListener('pointerdown',awake);addEventListener('resize',show);awake();
const can=document.documentElement.requestFullscreen&&!practice;$('full').hidden=!can;$('full').onclick=()=>document.documentElement.requestFullscreen().catch(()=>{});document.addEventListener('fullscreenchange',()=>{$('full').hidden=!can||!!document.fullscreenElement});
link.on(m=>{if(m.t==='state')pub=m.pub;show()});
// つながりが切れたまま古い表示を続けないように、1分ごとにも確かめる
const load=async()=>{const r=await link.call('state',{},{tries:3});if(r.ok){pub=r.pub;gone=false}else if(r.code==='event'||r.code==='path')gone=true;show();return r};
setInterval(()=>{if(!document.hidden&&!link.online)load()},60000);
(async()=>{if(!eventId){gone=true;return show()}await load();if(!gone)link.start()})();
