// 練習モード。本番と同じ判定（engine.js）を、このページの中だけで動かす。通信はせず、開き直すと最初に戻る
import {Engine,wall,dayOf,firstGuess} from './engine.js';
import {Hub} from './hub.js';
import {memory} from './memory.js';
import {clock,relayUrl,relayText,isOcean} from './link.js';
import {h,btn,dialog,toast} from '../../../Shared/support-kit/ui.js?v=2';
const $=id=>document.getElementById(id),TZ='Asia/Tokyo',MIN=60000,make=(t,p={})=>Object.assign(document.createElement(t),p);
let shift=0,links=[],engine=null,hub=null,images=new Map,n=0;
const now=()=>Date.now()+shift,admin={role:'admin',name:'PC'},PC={role:'admin',id:'admin'},hash=a=>{const {secret,again,...x}=a||{};if(secret)x.hash='practice:'+secret;if(again)x.again='practice:'+again;return x};
const DAY=dayOf(Date.now(),TZ),at=(h,m=0)=>wall(DAY,h*60+m,TZ),setTime=t=>{shift=t-Date.now()},run=(op,a)=>engine.handle(admin,op,a),T=t=>'T'+t,L=t=>'L'+t;

// ---------- 場面 ----------
const sizes=[2,2,3,4,1,2,5,3,2,4],guest=(i,size)=>{const w={role:'guest',id:'crowd'+i},q=engine.handle(w,'quote',{size});if(q.ok&&q.slot)engine.handle(w,q.kind==='lottery'?'enter':'issue',{size,slot:q.slot.id})};
const crowd=k=>{for(let i=0;i<k;i++)guest(++n,sizes[n%sizes.length])};
const timed=(h,m)=>{run('mode',{to:'wait'});run('mode',{to:'timed',first:T(at(h,m))})};
const SCENES=[
 ['運営前','WEBで先に案内する時の画面。「高度権限」の「運営中」を押すと始まります。「個別発券」の「特別なゲストへ先に渡す」も試せます。',()=>{setTime(at(8,30));run('phase',{to:'before'})}],
 ['ダイレクトイン','混む前。「高度権限」で「ウェイト表記」を押すと、スマホに待ち時間が出ます。',()=>setTime(at(9,3))],
 ['待ち時間','「高度権限」の「＋5」で待ち時間が変わります。「整理券配布」を押すと、ラインカットです。',()=>{setTime(at(10,12));run('mode',{to:'wait'});run('wait',{minutes:30})}],
 ['整理券','スマホで人数を選んで券を受け取り、「着券」で「スマホの券をかざす」を押してください。',()=>{setTime(at(10,40));timed(11,0);crowd(18)}],
 ['抽選','スマホで申し込み、「高度権限」の「抽選」で当選人数を入れてから、「1時間進める」で結果が出ます。',()=>{setTime(at(13,20));timed(13,30);run('mode',{to:'lottery'});crowd(9)}],
 ['ダウン','急な退出の場面。「高度権限」の「ダウン発行」でQRコードを出し、「スマホで読み取る」を押すと、スマホにエクスプレスパスが出ます。',()=>{setTime(at(10,40));timed(11,0);const a={role:'guest',id:'g1'},q=engine.handle(a,'quote',{size:2}),t=engine.handle(a,'issue',{size:2,slot:q.slot.id}).ticket;crowd(18);setTime(at(11,5));engine.handle({role:'staff',id:'s1',name:'入口のタブレット'},'scan',{qr:t.qr});for(let i=1;i<7;i++){const k=engine.tickets[i];if(k)engine.handle({role:'staff',id:'s1',name:'入口のタブレット'},'scan',{qr:k.qr})}}],
 ['当選と落選','スマホ1は当選、スマホ2は落選。当選した券は、時間になると同じQRコードで入れます。',()=>{setTime(at(13,20));timed(13,30);run('mode',{to:'lottery'});const s=L(at(15));const a={role:'guest',id:'g1'},b={role:'guest',id:'g2'};engine.handle(a,'enter',{size:4,slot:engine.lottery().id});engine.handle(b,'enter',{size:2,slot:engine.lottery().id});const id=engine.held(a).slot;run('target',{slot:id,target:{n:4}});const keep=engine.pick;engine.pick=m=>m-1;setTime(at(14,45));engine.tick();engine.pick=keep}]
];
function reset(i){
 n=0;engine=new Engine(memory(),{now});hub=new Hub(engine,()=>links);setTime(at(8));
 run('setup',{id:'practice',name:'Living Ocean',date:DAY,open:540,close:1080});run('quotas',{list:engine.slots.filter(s=>s.k==='T').map(s=>[s.id,20])});run('phase',{to:'open'});run('joinKey',{hash:'practice:practice-tablets'});
 for(const [id,name,role] of [['s1','入口のタブレット','staff'],['s2','入口のスマホ','staff'],['h1','責任者のタブレット','high']]){const r=engine.handle({role:'device',id},'join',{hash:'practice:practice-tablets',name});run('approve',{code:r.device.code,role})}
 SCENES[i][2]();$('hint').textContent=SCENES[i][1];[...$('scenes').children].forEach((b,j)=>b.setAttribute('aria-pressed',i===j));
 engine.tick();for(const l of links)hub.hello(l);tell();
}
// ---------- 画面とのつなぎ ----------
window.queuePractice={
 now,image:k=>images.get(k)||'',keep(kind,blob){const k=kind+'-'+Date.now().toString(36);images.set(k,URL.createObjectURL(blob));return k},address:()=>'https://（本番のアドレス）',
 attach(as,client,emit){const l={role:as,id:as==='admin'?'admin':client,send:o=>{const c=JSON.stringify(o);queueMicrotask(()=>{if(links.includes(l))emit(JSON.parse(c))})}};links=links.filter(x=>x.id!==l.id||x.role!==l.role);links.push(l);return{call:(op,a)=>JSON.parse(JSON.stringify(hub.run(l,op,hash(a)))),hello:()=>hub.hello(l),close(){links=links.filter(x=>x!==l)}}},
 // いまスマホに出ている券。カメラの代わり
 shown:()=>{const t=engine.held({id:phone});return t&&['valid','waiting','won'].includes(t.status)?t.qr:null},
 openClaim(secret){view('guest');frames[phone].contentWindow.location.hash='c='+secret},
 openSign(){desk('sign')},
 openJoin(secret){desk('x1');const f=frames.x1;f.src='./staff.html?c=x1&k='+Date.now()+'#j='+secret}
};
setInterval(()=>{hub.tick();$('now').textContent=clock(now(),TZ)},500);
const tell=()=>{$('now').textContent=clock(now(),TZ)};
const skip=m=>{shift+=m*MIN;hub.tick();for(const l of links)hub.hello(l);tell()};
$('t10').onclick=()=>skip(10);$('t60').onclick=()=>skip(60);$('crowd').onclick=()=>{crowd(10);engine.effects.desk=true;hub.push();for(const l of links)hub.hello(l)};
// ---------- 本番：中継所の接続コードを1回だけ貼ってもらい、その中継所の管理画面へ移る。コードはこのブラウザにだけ覚える ----------
const SAVE='afq-relay',saved=()=>{try{return localStorage.getItem(SAVE)||''}catch{return''}},keep=v=>{try{v?localStorage.setItem(SAVE,v):localStorage.removeItem(SAVE)}catch{}},enter=u=>{location.href=u.origin+'/admin#'+encodeURIComponent(u.key)};
const setCode=()=>{
 const code=h('input',{type:'text',autocomplete:'off',spellcheck:false,maxLength:400,'aria-label':'接続コード'}),msg=h('p',{className:'warn'}),go=()=>{const u=relayUrl(code.value);if(!u){msg.textContent='接続コードが正しくありません。途中で切れていないか確かめてください。';return}if(isOcean(u)){msg.textContent='これはLiving Oceanの接続コードです。整理券システムの接続コードを貼り付けてください。';return}keep(relayText(u.origin,u.key));enter(u)};code.addEventListener('keydown',e=>{if(e.key==='Enter')go()});// onkeydown に書くと、false を返した時に文字が打てなくなる
 dialog('中継所の接続コード',h('p',{},'「https://」から始まる接続コードを、そのまま貼り付けてください。Living Oceanとは別の、整理券システム独自のコードです。'),h('label',{className:'stack'},h('span',{className:'soft'},'接続コード'),code),msg,h('p',{className:'soft'},'入れるのは初めの1回だけで、あとから消せます。コードは、整理券システムの管理画面の「接続コードを写す」で取れます。ほかの人に見せないでください。'),
  h('div',{className:'row end'},h('a',{className:'text',href:'https://github.com/Tomoya2000388/Art-Factory/blob/main/docs/Production_Tools/No.P-0006_worker/README.md',target:'_blank',rel:'noopener'},'中継所がまだない団体の方へ'),btn('イベントの画面へ進む',go,{className:'btn solid'})));code.focus();
};
$('real').onclick=()=>{const u=relayUrl(saved());if(!u||isOcean(u)){keep('');return setCode()}dialog('本番のイベント',h('p',{},'来場者のスマホとスタッフの端末を、中継所を通してつなぎます。本物の端末を使う練習も、ここから始めます。'),h('p',{className:'soft'},`中継所：${new URL(u.origin).host}`),h('div',{className:'row end'},btn('接続コードを消す',()=>{keep('');$('dlg').close();toast('接続コードを消しました')}),btn('変える',setCode),btn('イベントの画面へ進む',()=>enter(u),{className:'btn solid'})))};
// ---------- 見る画面 ----------
const frames={};let phone='g1',desks='s1';
const frame=(id,src,box)=>{if(!frames[id]){frames[id]=make('iframe',{src,title:id,allow:'camera'});box.append(frames[id])}return frames[id]};
const DESK=[['s1','着券','./staff.html?c=s1'],['s2','着券スマホ','./staff.html?c=s2'],['h1','高度権限','./staff.html?c=h1'],['pc','PC','./admin.html?c=pc'],['sign','入口の画面','./sign.html?c=sign']];
function phoneOn(id){phone=id;frame(id,'./guest.html?c='+id,$('pbox'));for(const [k,f] of Object.entries(frames))if(k[0]==='g')f.hidden=k!==id;[...$('ptabs').children].forEach(b=>b.setAttribute('aria-pressed',b.dataset.id===id))}
function desk(id){desks=id;if(id==='x1'&&!$('dtabs').querySelector('[data-id=x1]'))tab('x1','追加の端末');const d=DESK.find(d=>d[0]===id);frame(id,d?d[2]:'about:blank',$('dbox'));for(const [k,f] of Object.entries(frames))if(k[0]!=='g')f.hidden=k!==id;[...$('dtabs').children].forEach(b=>b.setAttribute('aria-pressed',b.dataset.id===id));view(id)}
const tab=(id,l)=>{const b=make('button',{type:'button',className:'btn',textContent:l,onclick:()=>desk(id)});b.dataset.id=id;$('dtabs').append(b)};
const small=matchMedia('(max-width:900px)');function view(id){$('phones').toggleAttribute('data-off',id!=='guest');$('desks').toggleAttribute('data-off',id==='guest');[...$('who').children].forEach(b=>b.setAttribute('aria-pressed',b.dataset.id===id))}
SCENES.forEach(([t],i)=>$('scenes').append(make('button',{type:'button',textContent:t,onclick:()=>{reset(i);if(!small.matches)desk(i===3?'s1':'h1')}})));
for(const i of [1,2,3]){const b=make('button',{type:'button',className:'btn',textContent:'スマホ'+i,onclick:()=>phoneOn('g'+i)});b.dataset.id='g'+i;$('ptabs').append(b)}
DESK.forEach(([id,l])=>tab(id,l));for(const [id,l] of [['guest','来場者'],...DESK]){const b=make('button',{type:'button',textContent:l,onclick:()=>id==='guest'?view('guest'):desk(id)});b.dataset.id=id;$('who').append(b)}
reset(3);phoneOn('g1');desk('s1');if(small.matches)view('guest');
window.__practice={get engine(){return engine},reset,skip};
