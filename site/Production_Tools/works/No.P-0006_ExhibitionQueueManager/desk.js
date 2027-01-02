// スタッフの画面（着券・高度権限・PCで同じもの）。出すページは、サーバーから届いた権限で決まる。権限の判定はサーバーがする
import {connect,practice,eventId,now,skew,secret,requestId,four,clock,qrText,readQr} from './link.js';
import {h,fill,btn,svg,dialog,toast,banner,shortcuts,whenReleased,deliver,fileName} from '../../../Shared/support-kit/ui.js?v=2';
import {camera} from './camera.js';
import {WAIT,firstGuess} from './engine.js';
import {qrcode} from './qrcode.mjs';
const $=id=>document.getElementById(id),MIN=60000;
export const MODE={direct:'ダイレクトイン',wait:'ウェイト表記',timed:'整理券配布',lottery:'抽選券配布'},KIND={timed:'通常整理券',special:'個別発券整理券',pass:'入場確約券',express:'エクスプレスパス',down:'エクスプレスパス（ダウン）',lottery:'抽選券'},STATUS={valid:'未使用',waiting:'抽選の結果待ち',won:'当選（未使用）',lost:'落選',used:'使用済み',canceled:'取消済み'},ROLE={staff:'着券',high:'高度権限',admin:'PC'};
const TIMING={in:'時間内',late:'時間超過',excused:'入場休止があったため有効',early:'先行受入',before:'時間前',pass:'時間指定なし'};
export const PHASE={before:'運営前',open:'運営中',after:'運営終了'};
// URLを写す。web は、様子を見せるだけのURL
export const guestUrl=(T,web)=>`${T.link.address()}/guest?e=${T.desk.pub.id}${web?'&web':''}`;
export async function copy(t){try{await navigator.clipboard.writeText(t);toast('写しました')}catch{dialog('このURLを写してください',h('p',{className:'url'},t))}}
const tickets=p=>p.mode==='timed'||p.mode==='lottery';
// 断られた時の言葉：[大きい文字, 説明]
export const SAY={unknown:['見つかりません','このイベントの券ではないか、番号が違います。'],otherEvent:['別のイベントの券です','このイベントでは使えません。'],notTicket:['券のQRコードではありません','来場者のスマホに出ているQRコードを読み取ってください。'],before:['まだ運営前です','「運用」で「運営中」にすると使えます。'],file:['このファイルは読み込めません','この画面で保存したファイルを選んでください。'],used:['使用済みの券です','もう入場しています。'],waiting:['抽選の結果待ちです','まだ入場できません。'],lost:['落選した券です','入場できません。'],canceled:['取り消された券です','入場できません。'],stopped:['入場を止めています','再開するまで着券できません。'],day:['今日の券ではありません','イベントの当日だけ使えます。'],confirmOld:['もう一度読み取ってください','確認の時間が切れました。'],slow:['少し待ってください','続けて間違えたため、1分ほど止めています。'],
 net:['通信できません','つながりを確かめて、もう一度押してください。'],role:['この端末ではできません','権限が変わった可能性があります。'],server:['うまくいきませんでした','もう一度押してください。'],locked:['抽選からは戻せません',''],past:['その時間はもう始まっています','先の時間を選んでください。'],quota:['人数が入っていません','選んだ時間から後ろの枠に、人数を入れてください。'],none:['受け付けられる枠がありません',''],late:['登録の締切をすぎました','当選人数は変えられません。'],reason:['理由を書いてください',''],paused:['発券を止めています','再開してから作ってください。'],claimUsed:['もう引き換えられています',''],hasTickets:['券が出ているので変えられません','別の日は、新しいイベントを作ってください。'],value:['入れた値を確かめてください',''],slot:['その時間は選べません',''],closed:['受付は終わっています',''],nolottery:['抽選を使わない設定です','PCの「イベント」で変えられます。'],mode:['今の状態からは切り替えられません',''],key:['中継点のURLが違います',''],event:['イベントが見つかりません',''],full:['登録できる端末は40台までです',''],device:['その端末は見つかりません',''],join:['登録用のQRコードが古くなっています','PCか高度権限の端末で、新しいQRコードを出してください。']};
export const say=c=>SAY[c]||SAY.server;
export const qr=(text,s=6)=>{const q=qrcode(0,'M');q.addData(text);q.make();const n=q.getModuleCount(),c=h('canvas',{width:(n+8)*s,height:(n+8)*s,className:'qr',role:'img','aria-label':'QRコード'}),g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.fillStyle='#000';for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(q.isDark(y,x))g.fillRect((x+4)*s,(y+4)*s,s,s);return c};
const ICON={scan:'M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4M4 12h16',ops:'M4 6h10M18 6h2M4 12h2M10 12h10M4 18h8M16 18h4M14 4v4M6 10v4M12 16v4',slots:'M4 5h16v15H4zM4 10h16M9 3v4M15 3v4',lottery:'M4 4h16v16H4zM8.5 8.5h.01M15.5 15.5h.01M12 12h.01M15.5 8.5h.01M8.5 15.5h.01',down:'M3 6l7 6-7 6M12 6l7 6-7 6M21.5 6v12',claim:'M4 7h16v4a2 2 0 0 0 0 4v3H4v-3a2 2 0 0 0 0-4zM12 9.5v6M9 12.5h6',find:'M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13M15.5 15.5 21 21',devices:'M5 3h14v18H5zM10 18h4',log:'M5 4h14v16H5zM8.5 9h7M8.5 13h7M8.5 17h4',event:'M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2',ok:'M4 12.5 10 18 20 6.5',x:'M5 5l14 14M19 5 5 19',warn:'M12 3 2.5 20h19zM12 10v5M12 17.5v.5'};
const PAGES=[['scan','着券',1],['ops','運用',2],['slots','整理券の枠',2],['lottery','抽選',2],['claim','個別発券',2],['down','ダウン発行',2],['find','検索・取消',2],['devices','端末',2],['log','記録',2],['event','イベント',3]],RANK={staff:1,high:2,admin:3};
const save=(k,v)=>{try{localStorage.setItem('afq:'+k,v)}catch{}},load=k=>{try{return localStorage.getItem('afq:'+k)}catch{return null}};
const field=(l,...x)=>h('label',{className:'stack'},h('span',{className:'soft'},l),...x),num=(v,o={})=>h('input',{type:'text',inputMode:'numeric',maxLength:4,value:v==null?'':String(v),autocomplete:'off',...o}),read=e=>{const s=e.value.normalize('NFKC').trim();return/^\d+$/.test(s)?+s:null};
const stat=(l,v,u='名')=>h('div',{className:'stat'},h('span',{},l),h('b',{},String(v)),h('i',{},u));

// 来場者へ向ける全画面のQRコード。QRコードのほかは、渡した言葉だけを出す（理由や発券の内容は出さない）
function present(code,{words=[],acts=()=>[],close=()=>{}}={}){
 const left=h('p',{className:'left5'}),row=h('div',{className:'row'}),body=h('div',{className:'body'}),box=h('div',{className:'present',role:'dialog','aria-modal':'true','aria-label':'QRコード'},body,left,row),shut=()=>{removeEventListener('keydown',key,true);box.remove();$('root').inert=false;close()},key=e=>{if(e.key==='Escape')shut();e.stopPropagation()};
 const open=()=>{fill(body,words.map(([t,c])=>h('p',{className:c},t)),qr(code,10));box.classList.remove('over')};open();
 const api={shut,open,time(t){left.textContent=t},over(t){fill(body,h('h2',{},t));left.textContent='';box.classList.add('over');api.row()},row(){fill(row,...acts(api),btn('閉じる',shut))}};
 api.row();document.body.append(box);$('root').inert=true;addEventListener('keydown',key,true);row.lastChild.focus({preventScroll:true});return api;
}
const mmss=ms=>{const s=Math.max(0,Math.ceil(ms/1000));return`${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`};

// ---------- 画面の本体 ----------
export function mount(root,link,{extra={},onExit}={}){
 let desk=null,page='',cleanup=null,late=false,undo=[],redo=[];const at=t=>clock(t,desk.pub.tz),span=s=>`${at(s)}–${at(s+60*MIN)}`;
 const head=h('header',{id:'top'}),drill=h('div',{id:'drill',hidden:true}),nav=h('nav',{id:'nav','aria-label':'画面'}),view=h('div',{id:'page'});fill(root,head,drill,h('div',{id:'body'},nav,view));
 const call=async(op,args,o)=>{const r=await link.call(op,args,o);if(!r.ok&&!o?.quiet){const [a,b]=say(r.code);toast(b?a+'。'+b:a)}return r};
 // 元に戻せる操作：人数・待ち時間・先行受入・当選人数（モードの切り替えや取消は戻せない）
 const act=async(op,args,back)=>{const r=await call(op,args);if(r.ok&&back){undo.push([op,back(r),args]);undo.length>50&&undo.shift();redo=[]}return r};
 const move=async(from,to,i)=>{const x=from.pop();if(!x){toast(i===1?'元に戻せる操作はありません':'やり直せる操作はありません');return}const r=await call(x[0],x[i]);if(r.ok){to.push(x);toast(i===1?'元に戻しました':'やり直しました')}};
 shortcuts({undo:()=>move(undo,redo,1),redo:()=>move(redo,undo,2),remove:()=>{const b=view.querySelector('[data-selected] [data-remove]');if(b){b.click();return true}}});
 const tools={pushUndo:x=>{undo.push(x);redo=[]},view,call,act,at,span,link,get desk(){return desk},draw:()=>draw(),go:p=>go(p)};
 const VIEW={scan:scanPage,ops:opsPage,slots:slotsPage,lottery:lotteryPage,claim:claimPage,down:downPage,find:findPage,devices:devicesPage,log:logPage,...extra};
 let paint=null;
 function go(p,arg){cleanup?.();cleanup=null;page=p;save('page:'+desk.role,p);view.className='p-'+p;view.scrollTop=0;const v=VIEW[p](tools,arg);paint=v.paint;cleanup=v.stop;marks();paint?.()}
 const editing=()=>view.contains(document.activeElement)&&document.activeElement.matches('input:not([type=checkbox],[type=color]),select,textarea');
 const draw=whenReleased(()=>{if(editing()){late=true;return}late=false;const k=document.activeElement?.dataset?.k;paint?.();if(k)view.querySelector(`[data-k="${CSS.escape(k)}"]`)?.focus({preventScroll:true})});
 view.addEventListener('focusout',()=>setTimeout(()=>{if(late)draw()},0));
 function marks(){
  const list=PAGES.filter(([id,,r])=>RANK[desk.role]>=r&&VIEW[id]);nav.hidden=list.length<2;
  fill(nav,list.map(([id,t])=>{const b=h('button',{type:'button','aria-current':id===page?'page':null,onclick:()=>go(id)},svg(ICON[id]),h('span',{},t));return b}));
 }
 const clockEl=h('b',{className:'clock'}),stateEl=h('span',{className:'link'}),modeEl=h('span',{className:'mode'}),nameEl=h('h1',{});
 fill(head,onExit&&h('button',{type:'button',className:'btn',onclick:()=>{stop();onExit()}},'一覧'),nameEl,modeEl,h('span',{className:'grow'}),stateEl,clockEl);
 const timer=setInterval(()=>{if(!desk)return;clockEl.textContent=new Intl.DateTimeFormat('ja-JP',{timeZone:desk.pub.tz,hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}).format(now());warnings()},250);
 // 抽選の登録締切が近いのに、人数が入っていない時に知らせる（5分前から、1分前は強く）
 let told='';function warnings(){
  let text='',acts=[];if(!link.online)text='通信が切れています。着券の結果が分からない時は、つながってから同じ券をもう一度読み取ってください。';
  else if(desk.slots){const s=desk.slots.find(s=>s.k==='L'&&!s.draw&&s.groups&&!s.target&&now()<s.start-70*MIN&&now()>s.start-75*MIN);if(s){const left=Math.ceil((s.start-70*MIN-now())/MIN);text=`${span(s.start)} の当選人数が未登録です。あと${left}分で締め切り、登録がないと全員落選になります。`;acts=[['登録する',()=>go('lottery')]]}}
  if(text===told)return;told=text;if(text)banner(text,...acts);else $('banner').hidden=true;
 }
 function update(d){
  const first=!desk,role=desk?.role;desk=d;document.title=d.pub.name+'｜整理券';nameEl.textContent=d.pub.name;const p=d.pub;
  modeEl.textContent=MODE[p.mode]+(p.mode==='wait'?` ${p.wait}分`:'')+(p.can==='none'?tickets(p)?'（発券終了）':'（受付終了）':'');if(p.phase!=='open')modeEl.textContent=PHASE[p.phase];modeEl.classList.toggle('stop',p.phase==='before'||p.issuePaused||p.admissionPaused);if(p.phase==='open'&&(p.issuePaused||p.admissionPaused))modeEl.textContent=[p.admissionPaused&&'入場停止中',p.issuePaused&&'発券停止中'].filter(Boolean).join('・');root.classList.toggle('solo',d.role==='staff');train(p,d.role);
  if(first||role!==d.role){const w=load('page:'+d.role),ok=PAGES.find(([id,,r])=>id===w&&RANK[d.role]>=r&&VIEW[id]);go(d.role==='staff'?'scan':ok?w:'ops')}else{marks();draw()}
 }
 // 通信する練習用イベント：時刻を進めたり、来場者を増やしたりできる（本番のイベントには出ない）
 let drilled='';function train(p,role){const k=p.practice?role:'';if(k===drilled)return;drilled=k;drill.hidden=!k;if(k)fill(drill,h('b',{},'練習モード'),role!=='staff'&&[btn('10分進める',()=>call('skip',{minutes:10})),btn('1時間進める',()=>call('skip',{minutes:60})),btn('来場者を増やす',async()=>{const r=await call('crowd',{n:10});if(r.ok)toast(r.done?`${r.done}組が受け取りました`:'今は、受け取れる整理券や抽選がありません')}),btn('最初からやり直す',()=>dialog('練習を最初からやり直しますか？',h('p',{},'この練習用イベントの券がすべて消え、開始の10分前に戻ります。人数の設定と端末の登録は残ります。'),h('div',{className:'row end'},btn('やめる',()=>$('dlg').close()),btn('やり直す',async()=>{$('dlg').close();undo=[];redo=[];await call('restart',{})},{className:'btn solid'}))))])}
 const online=()=>{stateEl.textContent=link.online?'接続中':'通信なし';stateEl.classList.toggle('bad',!link.online)};online();
 function stop(){clearInterval(timer);cleanup?.();link.close();$('banner').hidden=true}
 return{update,online,stop,claims:()=>view.dispatchEvent(new Event('claims')),get desk(){return desk},go};
}

// ---------- 読み取りの部品（カメラと番号の入力） ----------
function scanner({found,number,label,tone=''}){
 const video=h('video',{muted:true,playsInline:true}),msg=h('p',{className:'cammsg'}),frame=h('div',{className:'cam '+tone},video,h('i',{}),msg),pad=h('div',{className:'pad',hidden:true}),box=h('div',{className:'scanner'});let cam=null,digits='';
 const out=h('output',{className:'digits'}),show=()=>{out.textContent=digits?four(digits.padEnd(12,'・')).replace(/・/g,'·'):'12桁の番号';out.classList.toggle('empty',!digits);ok.disabled=digits.length!==12},push=d=>{if(digits.length<12){digits+=d;show()}},ok=h('button',{type:'button',className:'btn solid',onclick:()=>{const d=digits;digits='';show();number(d)}},label);
 fill(pad,out,h('div',{className:'keys'},['1','2','3','4','5','6','7','8','9'].map(d=>h('button',{type:'button',onclick:()=>push(d)},d)),h('button',{type:'button',className:'small',onclick:()=>{digits='';show()}},'全部消す'),h('button',{type:'button',onclick:()=>push('0')},'0'),h('button',{type:'button',className:'small',onclick:()=>{digits=digits.slice(0,-1);show()}},'1つ消す')),ok);show();
 const key=e=>{if(pad.hidden||$('dlg').open||e.ctrlKey||e.metaKey||e.target.matches?.('input,textarea'))return;if(/^\d$/.test(e.key))push(e.key);else if(e.key==='Backspace'){digits=digits.slice(0,-1);show()}else if(e.key==='Enter'&&!ok.disabled&&document.activeElement!==ok){ok.click()}else return;e.preventDefault()};
 const paste=e=>{if(pad.hidden||e.target.matches?.('input,textarea'))return;digits=(e.clipboardData.getData('text').normalize('NFKC').match(/\d/g)||[]).join('').slice(0,12);show()};addEventListener('keydown',key);addEventListener('paste',paste);
 const swap=h('button',{type:'button',className:'btn',onclick:()=>{const p=pad.hidden;pad.hidden=!p;frame.hidden=p;swap.textContent=p?'カメラで読む':'番号で入れる';if(p)cam?.stop();else begin()}},'番号で入れる'),flip=h('button',{type:'button',className:'btn',onclick:()=>cam?.flip().catch(fail)},'カメラを切り替える');
 const fail=e=>{msg.textContent=e.name==='NotAllowedError'?'カメラの使用が許可されていません。ブラウザの設定で許可するか、「番号で入れる」を使ってください。':'カメラが見つかりません。「番号で入れる」を使ってください。';flip.hidden=true};
 function begin(){
  if(practice){flip.hidden=true;fill(msg,'練習モードではカメラを使いません。',h('button',{type:'button',className:'btn solid',onclick:()=>{const t=practice.shown();t?found(qrText(eventId,t)):toast('スマホに、QRコードの出ている券がありません')}},'スマホの券をかざす'));return}
  cam||=camera(video,found);cam.start().catch(fail);
 }
 fill(box,frame,pad,h('div',{className:'row under'},swap,flip));begin();
 return{el:box,pause:v=>cam?.pause(v),forget:()=>cam?.forget(),stop(){cam?.stop();removeEventListener('keydown',key);removeEventListener('paste',paste)}};
}
// 音：小さく1回＝着券、低く2回＝止まった。スタッフが消せる
let audio=null;function beep(ok){if(load('sound')==='off')return;try{audio||=new AudioContext;audio.resume();const t=audio.currentTime;for(const [at,f,l] of ok?[[0,1320,.12]]:[[0,300,.13],[.2,300,.16]]){const o=audio.createOscillator(),g=audio.createGain();o.type=ok?'sine':'triangle';o.frequency.value=f;g.gain.setValueAtTime(0,t+at);g.gain.linearRampToValueAtTime(.35,t+at+.01);g.gain.exponentialRampToValueAtTime(.001,t+at+l);o.connect(g).connect(audio.destination);o.start(t+at);o.stop(t+at+l+.02)}}catch{}if(load('vibe')!=='off')navigator.vibrate?.(ok?50:[80,60,80])}

// ---------- 着券 ----------
function scanPage(T){
 const panel=h('div',{className:'result idle','aria-live':'assertive'}),count=h('p',{className:'soft'});let busy=false,state='idle',n=0,people=0;
 const sc=scanner({found:t=>{const r=readQr(t,T.desk.pub.id);r.bad?answer({ok:false,code:r.bad}):send({qr:r.qr})},number:no=>send({no}),label:'着券する'});
 const info=t=>[h('p',{className:'who'},h('b',{},String(t.size)),'名'),h('p',{className:'when'},t.start?T.span(t.start):'時間指定なし'),h('p',{},KIND[t.kind],'　',h('span',{className:'num'},four(t.no)))];
 const put=(s,icon,title,...x)=>{state=s;panel.className='result '+s;fill(panel,icon&&svg(ICON[icon]),h('h2',{},title),...x);panel.style.animation='none';panel.offsetWidth;panel.style.animation=''};
 const idle=()=>put('idle','',T.desk.pub.admissionPaused?'入場を止めています':'券を読み取ってください',h('p',{},T.desk.pub.admissionPaused?'再開するまで着券できません。':'来場者のQRコードを枠に入れてください。読み取ると、すぐに使用済みになります。'));
 const release=()=>{sc.pause(false);sc.forget()};
 async function send(a,req=requestId()){
  if(busy||state==='early')return;busy=true;sc.pause(true);const r=await T.link.call('scan',{...a,req},{tries:3});busy=false;
  if(!r.ok&&(r.code==='net'||r.code==='server'))return unsure(()=>{release();state='idle';send(a,req)});answer(r);
 }
 // 通信が切れて結果が分からない時。成功とは扱わず、同じ券で照会し直す
 const unsure=again=>{beep(false);put('unsure','warn','着券結果未確認',h('p',{},'通信が切れて、使用済みになったか分かりません。まだ入場させず、照会してください。'),h('div',{className:'acts'},btn('照会する',again,{className:'btn solid'}),btn('やめる',()=>{release();idle()})))};
 function answer(r){
  if(r.ok&&r.done){beep(true);n++;people+=r.ticket.size;fill(count,`この端末で ${n}組 ${people}名`);const t=r.ticket;put('ok','ok','着券しました',...info(t),t.timing!=='in'&&t.timing!=='pass'&&h('p',{className:'tag'},TIMING[t.timing]),h('p',{className:'next'},'次の券を読み取ってください'));sc.pause(false);return}
  if(r.ok){beep(false);const left=Math.ceil((r.ticket.start-now())/MIN);put('early','warn','指定の時間より前です',...info(r.ticket),h('p',{},`今は ${T.at(now())}。始まるまで あと${left>=60?Math.floor(left/60)+'時間':''}${left%60}分`),h('div',{className:'acts'},btn('戻る',()=>{release();idle()}),btn(`使用済みにする（${r.ticket.size}名）`,()=>sure(r.token),{className:'btn solid'})));return}
  beep(false);const [a,b]=say(r.code),t=r.ticket;put('no','x',a,h('p',{},t?.used?`${T.at(t.used)} に着券しています。`:b),t&&info(t));sc.pause(false);
 }
 async function sure(token,req=requestId()){if(busy)return;busy=true;const r=await T.link.call('confirm',{token,req},{tries:3});busy=false;state='idle';if(!r.ok&&(r.code==='net'||r.code==='server'))return unsure(()=>sure(token,req));sc.forget();answer(r)}
 const sound=(k,l)=>{const b=btn('',()=>{save(k,load(k)==='off'?'on':'off');set();if(k==='sound')beep(true)}),set=()=>{const on=load(k)!=='off';b.textContent=l+(on?'あり':'なし');b.setAttribute('aria-pressed',on)};set();return b};
 fill(T.view,h('div',{className:'scan'},h('div',{className:'left'},sc.el,h('div',{className:'row'},sound('sound','音'),sound('vibe','振動'),count)),panel));idle();
 return{paint:()=>{if(state==='idle')idle()},stop:sc.stop};
}

// ---------- 運用 ----------
function opsPage(T){
 const paint=()=>{
  const d=T.desk,p=d.pub,s=d.sum,m=p.mode,can={direct:['wait'],wait:['direct','timed'],timed:['wait',d.useLottery&&'lottery'],lottery:[]}[m];
  const step=(id,i)=>{const on=id===m,ok=can.includes(id)&&!d.locked&&!d.ended;return h('button',{type:'button','data-k':'m-'+id,className:'step','aria-pressed':on,disabled:!on&&!ok,onclick:()=>!on&&change(id)},h('span',{},MODE[id]),h('small',{},on?'今はこれ':ok?(id==='timed'?'ラインカット':id==='lottery'?'券が残っていても移れる':'切り替える'):d.locked?'戻せない':'—'))};
  const first=d.slots.find(x=>x.k==='T'&&x.start>=(d.first||0)&&x.start>now()&&x.quota>x.issued),next=d.slots.filter(x=>x.k==='L'&&!x.draw&&x.groups).slice(0,3);
  fill(T.view,h('div',{className:'phase'},h('div',{className:'seg'},['before','open','after'].map(k=>btn(PHASE[k],()=>k!==p.phase&&turn(k),{'aria-pressed':p.phase===k,'data-k':'ph-'+k}))),btn('WEB案内用のURLを写す',()=>copy(guestUrl(T,true)),{'data-k':'web'})),p.phase!=='open'&&h('p',{className:'warn'},p.phase==='before'?'運営前です。来場者には開始の日時だけが出て、発券も着券もできません。始める時に「運営中」を押してください。':'運営は終了しています。発券も着券もできません。'),h('div',{className:'steps'},['direct','wait','timed','lottery'].map(step)),
   h('div',{className:'two'},h('section',{className:m==='wait'?'':'dim'},h('h2',{},'待ち時間'),waitBox(d),m==='direct'&&h('p',{className:'soft'},'ダイレクトインの間、来場者と入口の画面には「5分待ち」と出ます。')),
   h('section',{},h('h2',{},'停止'),h('div',{className:'stops'},stopBtn('admissionPaused','入場','admission'),stopBtn('issuePaused','発券','issue')),p.admissionPaused&&p.issuePaused?null:btn('緊急停止（入場も発券も止める）',()=>ask('入場も発券も止めますか？','来場者の画面にも、すぐに出ます。','止める',()=>T.call('pause',{issue:true,admission:true})),{className:'btn danger','data-k':'em'}),p.admissionPaused&&h('p',{className:'soft'},tickets(p)?'来場者の券はQRコードを隠し、「システムの不具合のため休止中」と出しています。休止と重なった券は、再開すれば時間がすぎていても着券できます。':'来場者と入口の画面に「システムの不具合のため休止中」と出しています。'))),
   p.phase==='open'&&!p.closed&&endBox(p),
   h('div',{className:'stats'},stat('通常の発券',s.normal),stat('個別発券',s.special),stat('まだ来ていない',s.unused),stat('着券した',s.admitted),d.useLottery&&stat('抽選の申込',s.entry),d.useLottery&&stat('申込の組数',s.groups,'組')),
   h('button',{type:'button',className:'passes','data-k':'passes',onclick:()=>T.go('down')},passText('ダウンエクスプレス',d.pass.down),passText('エクスプレス',d.pass.express),d.doors.length>0&&h('b',{className:'tag'},`ダウン発行中（${d.doors.length}か所）`)),
   m==='timed'&&!p.finished&&h('p',{},first?`いま配っている時間：${T.span(first.start)}（残り${first.quota-first.issued}名）`:'配れる枠がありません。'),
   next.map(x=>h('p',{},`抽選 ${T.span(x.start)}：${x.groups}組 ${x.people}名、${x.target?x.target.all?'全員当選':x.target.n+'名まで当選':'当選人数は未登録'}、結果 ${T.at(x.start-60*MIN)}`)),
   h('section',{},h('h2',{},'先行受入'),h('p',{className:'soft'},'指定の時間より前に来た券を、確認なしで着券できる幅です。'),h('div',{className:'row'},early('整理券（10分ごと）','timed',d.earlyT,10),d.useLottery&&early('当選券（30分ごと）','lottery',d.earlyL,30))));
 };
 const ask=(title,text,yes,f)=>{dialog(title,h('p',{},text),h('div',{className:'row end'},btn('やめる',()=>$('dlg').close()),btn(yes,async()=>{$('dlg').close();await f()},{className:'btn solid'})))};
 const turn=to=>{const go=()=>T.call('phase',{to}),n=T.desk.sum.unused;if(to==='open')return go();ask(to==='before'?'運営前に戻しますか？':'運営を終了しますか？',to==='before'?'発券も着券もできなくなり、来場者には開始の日時だけが出ます。':`発券も着券もできなくなります。未使用の券（${n}名）も使えません。あとで「運営中」に戻せます。`,to==='before'?'運営前にする':'運営を終了する',go)};
 const endBox=p=>{const t=tickets(p),w=t?'発券':'受付';return h('section',{},h('h2',{},`本日の${w}`),h('div',{className:'row'},h('p',{className:'grow'},p.finished?`終了しています。来場者には「本日の${w}は終了しました」、入口の画面には「${t?'本日発券終了':'本日終了'}」と出ています。`:t?'整理券が残っていても、いつでも抽選へ移れます。「終了する」は、抽選へ進まずに今日の発券を終わりにします。出した券はそのまま使えます。':'終了すると、新しい人の案内を終わりにします。'),p.mode==='timed'&&!T.desk.locked&&T.desk.useLottery&&btn('残りを配らず、抽選へ移る',()=>change('lottery'),{'data-k':'tolot'}),btn(p.finished?`${w}を再開する`:`本日の${w}を終了する`,()=>ask(p.finished?`${w}を再開しますか？`:`本日の${w}を終了しますか？`,p.finished?'':'来場者と入口の画面に、すぐに出ます。あとで再開できます。',p.finished?'再開する':'終了する',()=>T.call('finish',{finished:!p.finished})),{'data-k':'fin'})))};
 const passText=(l,p)=>h('span',{},h('small',{},l),h('b',{},String(p.groups)),'組 ',h('b',{},String(p.people)),`名（まだ来ていない ${p.live}名）`);
 const stopBtn=(k,l,a)=>{const on=T.desk.pub[k];return h('button',{type:'button','data-k':k,className:'stopb'+(on?' on':''),onclick:()=>on?ask(l+'を再開しますか？','',`${l}を再開する`,()=>T.call('pause',{[a]:false})):T.call('pause',{[a]:true})},h('b',{},on?l+'停止中':l),h('span',{},on?'押すと再開':'動いています。押すと停止'))};
 const setWait=n=>T.act('wait',{minutes:Math.max(WAIT,Math.min(999,n))},r=>({minutes:r.before}));
 const waitBox=d=>{const i=num(d.wait,{'aria-label':'待ち時間（分）',maxLength:3,style:{width:Math.max(1,String(d.wait).length)*46+14+'px'},oninput:()=>{i.style.width=Math.max(1,i.value.length)*46+14+'px'},onchange:()=>{const v=read(i);if(v==null){i.value=d.wait;return}if(v<WAIT){toast(`待ち時間は${WAIT}分からです`);i.value=WAIT;i.dispatchEvent(new Event('input'))}setWait(v)},onkeydown:e=>e.key==='Enter'&&i.blur()});return h('div',{className:'waitbox'},btn('−5',()=>setWait(d.wait-5),{'data-k':'w-',disabled:d.wait<=WAIT}),h('label',{},i,'分'),btn('＋5',()=>setWait(d.wait+5),{'data-k':'w+'}))};
 const early=(l,k,v,step)=>{const s=n=>T.act('early',{timed:T.desk.earlyT,lottery:T.desk.earlyL,[k]:Math.max(0,Math.min(k==='timed'?60:20,n))},r=>r.before);return h('div',{className:'adj'},h('span',{},l),btn('−',()=>s(v-1),{'data-k':k+'-','aria-label':l+'を減らす'}),h('b',{},v?`${v}枠先まで`:'受け入れない'),btn('＋',()=>s(v+1),{'data-k':k+'+','aria-label':l+'を増やす'}))};
 function change(to){
  const d=T.desk;if(to==='direct')return ask('ダイレクトインに戻しますか？','待ち時間の表示が消えます。','切り替える',()=>T.call('mode',{to}));
  if(to==='wait')return d.pub.mode==='direct'?T.call('mode',{to}):ask('ウェイト表記に戻しますか？',`新しい整理券は出なくなります。出した整理券（未使用 ${d.sum.unused}名）はそのまま使えるので、来場する分の入場枠を現場で空けておいてください。`,'切り替える',()=>T.call('mode',{to}));
  if(to==='lottery'){const first=d.slots.find(s=>s.k==='L'&&!s.off&&now()<s.start-75*MIN),rest=d.slots.filter(s=>s.k==='T'&&!s.off&&s.start>now()&&s.start>=(d.first||0)).reduce((a,s)=>a+Math.max(0,s.quota-s.issued),0);if(!first)return toast('これから受け付けられる抽選がありません（入場の75分前まで）');return dialog('抽選に切り替えますか？',h('p',{},rest?`まだ配っていない整理券が${rest}名分あります。切り替えると、この分は配らなくなります。`:'配れる整理券は残っていません。'),h('p',{},`最初の抽選は ${T.span(first.start)} の回です。出した整理券（未使用 ${d.sum.unused}名）は、そのまま使えます。`),h('p',{className:'warn'},'切り替えると、整理券やウェイト表記には戻せません。'),h('div',{className:'row end'},btn('やめる',()=>$('dlg').close()),btn('抽選に切り替える',async()=>{$('dlg').close();await T.call('mode',{to})},{className:'btn solid','data-k':'lotgo'})))}
  // ラインカット：最初に配る時間を決める。候補だけは、この端末の時計から出す
  const drill=practice||d.pub.practice,mine=drill?now():Date.now(),gap=drill?0:Math.abs(skew()),want=firstGuess(mine),list=d.slots.filter(s=>s.k==='T'&&!s.off&&s.start>now()),sel=h('select',{'aria-label':'最初に配る時間'},list.map(s=>h('option',{value:s.id,selected:s.start===(list.find(x=>x.start>=want)||{}).start},`${T.span(s.start)}　${s.quota?`残り${Math.max(0,s.quota-s.issued)}名`:'人数なし'}`)));
  if(!list.length)return toast('これから始まる枠がありません');
  dialog('整理券の配布を始める（ラインカット）',h('p',{},'いま並んでいる人はこれまでどおり案内し、これから来る人に整理券を配ります。'),field('最初に配る時間（今の時刻＋20分から）',sel),gap>60000&&h('p',{className:'warn'},`この端末の時計が、サーバーと${Math.round(gap/60000)||1}分ほどずれています。最初の時間を確かめてください。`),d.slots.every(s=>s.k!=='T'||!s.quota)&&h('p',{className:'warn'},'枠の人数がまだ入っていません。先に「整理券の枠」で入れてください。'),h('div',{className:'row end'},btn('やめる',()=>$('dlg').close()),btn('配布を始める',async()=>{const r=await T.call('mode',{to,first:sel.value});if(r.ok)$('dlg').close()},{className:'btn solid'})));
 }
 return{paint};
}

// ---------- 整理券の枠 ----------
function slotsPage(T){
 const set=async list=>{const r=await T.link.call('quotas',{list});if(r.ok){undoPush(list,r.before);return}if(r.code!=='soldout'){toast(say(r.code)[0]);return T.draw()}
  dialog('配れる枠がなくなります',h('p',{},'この人数にすると、通常の枠がすべて埋まります。受け付けられる抽選がある時は自動で抽選へ移り、戻せません。'),h('div',{className:'row end'},btn('やめる',()=>{$('dlg').close();T.draw()}),btn('この人数にする',async()=>{$('dlg').close();await T.act('quotas',{list,sure:true},r=>({list:r.before}))},{className:'btn solid'})))};
 const undoPush=(list,before)=>{T.pushUndo?.(['quotas',{list:before},{list}])};
 let bulk=null,old=false;
 const paint=()=>{
  const d=T.desk,rows=d.slots.filter(s=>s.k==='T'),all=num(bulk,{'aria-label':'一括で入れる人数',oninput:()=>{bulk=read(all)}}),past=s=>s.start<=now();
  const opt=(v,next)=>Array.from({length:next?144:144},(_,i)=>i*10+(next?10:0)).map(m=>h('option',{value:m,selected:m===v},`${m>1440?'翌':''}${Math.floor((m>1440?m-1440:m)/60)}:${String(m%60).padStart(2,'0')}`)),o=h('select',{'aria-label':'始まり'},opt(d.open)),c=h('select',{'aria-label':'終わり'},opt(d.close>1440?d.close-1440:d.close,true));
  fill(T.view,h('div',{className:'row bar2'},field('運営時間',h('div',{className:'row'},o,h('span',{},'〜'),c,btn('枠を作り直す',()=>T.act('hours',{open:+o.value,close:+c.value},r=>r.before)))),field('一括登録',h('div',{className:'row'},all,btn('すべての枠に入れる',()=>{const n=read(all);if(n==null)return toast('人数を入れてください');set(rows.filter(s=>!past(s)&&!s.off).map(s=>[s.id,n]))},{className:'btn solid'})))),
   h('p',{className:'soft'},'10分ごと、入場できるのは1時間です。人数を減らしても、もう出した券は使えます。取り消しても、枠は戻りません。'),
   rows.some(past)&&btn(old?'すぎた枠を隠す':`すぎた枠も見る（${rows.filter(past).length}）`,()=>{old=!old;paint()},{className:'text','data-k':'old'}),h('div',{className:'table slots',role:'table'},h('div',{className:'tr th',role:'row'},['入場の時間','配る人数','発券','残り','個別','着券'].map(x=>h('span',{role:'columnheader'},x))),
    rows.filter(s=>old||!past(s)).map(s=>{const left=Math.max(0,s.quota-s.issued),i=num(s.quota,{'aria-label':T.span(s.start)+'の人数',disabled:s.off,onchange:()=>{const n=read(i);if(n==null){i.value=s.quota;return}set([[s.id,n]])},onkeydown:e=>{if(e.key==='Enter'){const a=[...T.view.querySelectorAll('.slots input')];a[a.indexOf(i)+1]?.focus()??i.blur()}},onfocus:()=>i.select()});
     return h('div',{className:'tr'+(past(s)||s.off?' past':''),role:'row'},h('b',{role:'cell'},T.span(s.start),s.off&&h('small',{},'時間外')),h('span',{role:'cell'},i),h('span',{role:'cell','data-l':'発券'},String(s.issued)),h('span',{role:'cell','data-l':'残り'},s.quota?String(left):'—'),h('span',{role:'cell','data-l':'個別'},String(s.extra)),h('span',{role:'cell','data-l':'着券'},String(s.used)),h('i',{className:'fill',style:{width:(s.quota?Math.min(100,s.issued/s.quota*100):0)+'%'}}))})));
 };
 return{paint};
}

// ---------- 抽選 ----------
function lotteryPage(T){
 const set=(s,target)=>T.act('target',{slot:s.id,target},r=>({slot:s.id,target:r.before}));
 const paint=()=>{
  const d=T.desk,t=now(),list=d.slots.filter(s=>s.k==='L'&&(s.groups||s.draw||!s.off&&t<s.start-75*MIN)),done=list.filter(s=>s.draw).reverse(),soon=list.filter(s=>!s.draw);
  const row=s=>{const a=s.start-75*MIN,b=s.start-70*MIN,c=s.start-60*MIN,locked=t>=b,i=num(s.target?.n,{'aria-label':T.span(s.start)+'の当選人数',placeholder:'人数',disabled:locked||s.target?.all,onchange:()=>{const n=read(i);set(s,n==null?null:{n})},onkeydown:e=>e.key==='Enter'&&i.blur()});
   return h('div',{className:'draw'+(s.groups&&!s.target&&!locked?' need':'')},h('div',{},h('b',{className:'t'},T.span(s.start)),h('p',{className:'soft'},`申込の締切 ${T.at(a)}　人数の締切 ${T.at(b)}　結果 ${T.at(c)}`)),h('p',{className:'n'},h('b',{},String(s.groups)),'組　',h('b',{},String(s.people)),'名',h('small',{},t<a?'受付中':'受付終了')),
    h('div',{className:'row'},h('label',{className:'target'},i,'名まで当選'),btn('全員当選',()=>set(s,s.target?.all?null:{all:true}),{'aria-pressed':!!s.target?.all,disabled:locked,'data-k':s.id})),h('p',{className:s.target?'':'warn'},locked?(s.target?'登録済み。結果を待っています':'登録なし。全員落選になります'):s.target?'':s.groups?'未登録のままだと全員落選':''))};
  fill(T.view,!d.useLottery&&h('p',{className:'warn'},'このイベントは、抽選を使わない設定です。'),h('p',{className:'soft'},'グループごとに全員当選か全員落選です。人数ぴったりになるような調整や、繰り上げはしません。'),d.pub.mode!=='lottery'&&h('p',{},'まだ抽選には切り替わっていません。整理券がなくなると自動で始まります。当選人数は先に入れておけます。'),
   soon.length?h('div',{className:'draws'},soon.map(row)):h('p',{},'これからの抽選はありません。'),
   done.length>0&&h('h2',{},'結果が出た抽選'),done.map(s=>h('div',{className:'draw done'},h('div',{},h('b',{className:'t'},T.span(s.start)),h('p',{className:'soft'},`${T.at(s.draw.at)} に確定　${s.draw.target?s.draw.target.all?'全員当選':s.draw.target.n+'名まで':'登録なし'}`)),h('p',{className:'n'},h('b',{},String(s.draw.winPeople)),`名 当選（${s.draw.winGroups}組）`),h('p',{},`${s.draw.people-s.draw.winPeople}名 落選（${s.draw.groups-s.draw.winGroups}組）`),h('p',{},`着券 ${s.used}名`))));
 };const timer=setInterval(()=>T.draw(),15000);return{paint,stop:()=>clearInterval(timer)};
}

// ---------- 個別発券 ----------
function claimPage(T){
 let who='';const dated=t=>new Intl.DateTimeFormat('ja-JP',{timeZone:T.desk.pub.tz,month:'long',day:'numeric',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(t),linkOf=x=>`${T.link.address()}/guest?e=${T.desk.pub.id}#c=${x.link}`;
 // 特別なゲストへ先に渡す、エクスプレスパスの受取URL
 const ready=async()=>{const n=who.trim();if(!n)return toast('渡す相手を書いてください');const s=secret(),r=await T.call('claim',{kind:'express',reason:n,secret:s,link:s},{tries:2});if(r.ok){who='';toast('作りました。一覧からURLかQRコードを渡してください');paint()}};
 const savePng=x=>qr(linkOf(x),24).toBlob(async b=>{await deliver(b,fileName(`${T.desk.pub.name}_エクスプレス_${x.name}`,'png'))});
 const inviteList=d=>h('section',{},h('h2',{},`用意した受取URL（${d.invites.length}）`),!d.invites.length&&h('p',{className:'soft'},'まだありません。'),d.invites.map(x=>h('div',{className:'dev invite'},h('b',{},x.name),h('span',{},{open:'まだ受け取っていません',done:`${x.size}名　${x.status==='used'?'着券済み':x.status==='canceled'?'取消済み':'受け取り済み'}`,void:'取り消しました',expired:'期限が切れました'}[x.state]),h('div',{className:'row'},x.state==='open'&&[btn('URLを写す',()=>copy(linkOf(x)),{'data-k':'u'+x.link}),btn('QRコードを出す',()=>{const p=present(linkOf(x),{acts:()=>practice?[btn('スマホで読み取る',()=>{p.shut();practice.openClaim(x.link)},{className:'btn solid'})]:[]})},{'data-k':'q'+x.link}),btn('PNGで保存',()=>savePng(x)),btn('取り消す',()=>dialog('この受取URLを使えなくしますか？',h('p',{},x.name),h('div',{className:'row end'},btn('やめる',()=>$('dlg').close()),btn('使えなくする',async()=>{const r=await T.call('claimVoid',{secret:x.link});if(r.ok)$('dlg').close()},{className:'btn solid'}))))],x.no&&h('span',{className:'num'},four(x.no))))));
 let kind='special',size=2,slot='',reason='',key='',info=null,tick=0;const reasons=['お詫び','案内の間違い','体調・介助','関係者','その他'];
 // 渡す時は、理由も内容も出さず、QRコードだけを全画面で見せる
 const give=()=>{card=present(`${T.link.address()}/guest?e=${T.desk.pub.id}#c=${key}`,{acts:()=>[practice&&info.state==='open'&&btn('スマホで読み取る',()=>{const k=key;card.shut();practice.openClaim(k)},{className:'btn solid'})].filter(Boolean),close:()=>{card=null}});card.time(left())};
 const settle=()=>{if(card&&info&&info.state!=='open')card.over(info.state==='done'?'受け取りました':info.state==='expired'?'期限が切れました':'取り消しました')};let card=null;
 const make=async()=>{if(!reason.trim())return toast('理由を書いてください');const s=secret(),r=await T.call('claim',{kind,size:kind==='express'?undefined:size,slot:kind==='special'?slot:undefined,reason,secret:s,again:key||undefined},{tries:2});if(r.ok){key=s;info=r.claim;paint();if(info.state==='open')give()}};
 const poll=async()=>{if(!key||info?.state!=='open')return;const r=await T.link.call('claimState',{secret:key},{quiet:true});if(r.ok){info=r.claim;paint();settle()}};T.view.addEventListener('claims',poll);tick=setInterval(()=>{if(info?.state==='open'){if(now()>=info.expires){info={...info,state:'expired'};paint();settle()}else{card?.time(left());const e=T.view.querySelector('.left5');if(e)e.textContent=left()}}},500);
 const left=()=>'あと '+mmss(info.expires-now());
 const paint=()=>{
  const d=T.desk,slots=d.slots.filter(s=>s.k==='T'&&s.start+60*MIN>now());if(!slots.some(s=>s.id===slot))slot=(slots.find(s=>s.start>now())||slots[0])?.id||'';const cur=slots.find(s=>s.id===slot),off=d.pub.issuePaused&&kind!=='express',over=kind==='special'&&cur&&cur.issued+cur.extra+size>cur.quota;
  const why=h('input',{type:'text',value:reason,maxLength:200,placeholder:'例：案内の間違いのお詫び','aria-label':'発券の理由',oninput:()=>{reason=why.value}});
  const invite=kind==='invite',name=h('input',{type:'text',value:who,maxLength:200,placeholder:'例：機材協力 〇〇大学 △△教授','aria-label':'渡す相手',oninput:()=>{who=name.value},onkeydown:e=>e.key==='Enter'&&ready()});
  const form=h('section',{className:'form'},h('div',{className:'seg'},[['special','時間を決める'],['pass','時間指定なし（入場確約券）'],['express','エクスプレスパス'],['invite','特別なゲストへ先に渡す']].map(([k,l])=>btn(l,()=>{kind=k;paint()},{'aria-pressed':kind===k,'data-k':k}))),invite?[h('p',{},'エクスプレスパスを受け取るためのQRコードとURLを、イベントの前から用意できます。1つにつき1組、1回だけです。人数は受け取る人が入れます。'),field('渡す相手（スタッフだけに見えます）',name),h('p',{className:'soft'},`受け取りの期限は、イベントの終了時刻（${dated(d.pub.closeAt)}）です。`),btn('受取用のURLとQRコードを作る',ready,{className:'btn solid wide',disabled:d.ended||d.pub.closed,'data-k':'inv'})]:kind==='express'?h('p',{},'列に並ばず、時間指定なしで入れる券です。人数は、QRコードを読み取った来場者が入れます。'):h('div',{className:'adj big'},h('span',{},'人数'),btn('−',()=>{size=Math.max(1,size-1);paint()},{'data-k':'s-','aria-label':'減らす'}),h('b',{},size+'名'),btn('＋',()=>{size=Math.min(200,size+1);paint()},{'data-k':'s+','aria-label':'増やす'})),
   kind==='special'&&field('入場の時間',h('select',{onchange:e=>{slot=e.target.value;e.target.blur();paint()}},slots.map(s=>h('option',{value:s.id,selected:s.id===slot},`${T.span(s.start)}　発券${s.issued}/${s.quota}名${s.extra?`＋個別${s.extra}名`:''}`)))),over&&h('p',{className:'warn'},'通常の枠の人数を超えます。個別発券として別に数えるので、このまま出せます。'),
   !invite&&[field('理由（必ず残します）',why),h('div',{className:'row'},reasons.map(r=>btn(r,()=>{reason=r;paint()},{'aria-pressed':reason===r,'data-k':'r-'+r}))),off&&h('p',{className:'warn'},'発券を止めているので、今は作れません。エクスプレスパスは作れます。'),btn(key&&info?.state!=='done'?'新しいQRコードを作り直す':'引換QRコードを作る',make,{className:'btn solid wide',disabled:off||d.ended,'data-k':'make'})]);
  const t=info,card=invite?inviteList(d):!t?h('section',{className:'claimcard empty'},h('p',{className:'soft'},'作ったQRコードを、来場者のスマホで読み取ってもらいます。QRコードだけが全画面に出るので、理由は見えません。使えるのは5分間、1回だけです。')):h('section',{className:'claimcard '+t.state},t.state==='open'?[h('h2',{},'引換を待っています'),h('p',{className:'left5'},left()),btn('QRコードだけを大きく出す',give,{className:'btn solid','data-k':'give'})]:h('h2',{},t.state==='done'?'引き換えました':t.state==='expired'?'期限が切れました':'取り消しました'),h('p',{},`${KIND[t.kind]}　${t.size?t.size+'名':'人数は来場者が入力'}　${t.start?T.span(t.start):'時間指定なし'}`),t.no&&h('p',{className:'num'},four(t.no)),
   h('div',{className:'row'},t.state==='open'&&btn('取り消す',async()=>{const r=await T.call('claimVoid',{secret:key});if(r.ok){info=r.claim;paint()}}),t.state==='done'&&btn('次の人の分を作る',()=>{key='';info=null;reason='';paint()})));
  fill(T.view,kind!=='invite'&&h('p',{className:'soft'},'有効な券を持っている人には、先に「検索・取消」で今の券を取り消してから渡してください。'),h('div',{className:'two'},form,card),!invite&&d.claims.length>0&&h('h2',{},'最近の個別発券'),!invite&&d.claims.map(c=>h('p',{className:'line'},h('span',{className:'num'},T.at(c.at)),` ${KIND[c.kind]} ${c.size?c.size+'名 ':''}${c.start?T.span(c.start):''}　${c.reason}　`,h('b',{},{open:'引換待ち',done:'引換済み',void:'取消',expired:'期限切れ'}[c.state]),c.no?`　${four(c.no)}`:'')));
 };return{paint,stop:()=>{clearInterval(tick);card?.shut();T.view.removeEventListener('claims',poll)}};
}

// ---------- エクスプレスパス（ダウン）：体験中に退出をお願いした人へ ----------
function downPage(T){
 const K='down:'+T.desk.pub.id,get=()=>{try{return JSON.parse(sessionStorage.getItem('afq:'+K))}catch{return null}},put=v=>{try{v?sessionStorage.setItem('afq:'+K,JSON.stringify(v)):sessionStorage.removeItem('afq:'+K)}catch{}};let mine=get(),card=null;
 const on=()=>mine&&mine.until>now();
 const ready=async more=>{const key=on()?mine.key:secret();if(!on()||more){const r=await T.call('downOpen',{secret:key},{tries:3});if(!r.ok)return false;mine={key,until:r.until};put(mine)}return true};
 const end=async()=>{const r=await T.call('downClose',{secret:mine.key},{tries:3});if(!r.ok)return;mine=null;put(null);card?.shut();paint()};
 const give=async()=>{if(card||!await ready())return;const key=mine.key;card=present(`${T.link.address()}/guest?e=${T.desk.pub.id}#c=${key}`,{words:[['エクスプレスパス','title'],['QRコードを読み取り、人数を入れてください','guide'],['Scan the code and enter the number of people','guide en']],close:()=>{card=null;paint()},
   acts:api=>on()?[practice&&btn('スマホで読み取る',()=>{api.shut();practice.openClaim(key)},{className:'btn solid'}),btn('30分延ばす',async()=>{if(await ready(true))clock()}),btn('発行を終える',end)].filter(Boolean):[btn('もう一度出す',()=>{card.shut();give()},{className:'btn solid'})]});clock()};
 const clock=()=>{if(!mine)return;if(card){if(on())card.time('あと '+mmss(mine.until-now()));else if(!document.querySelector('.present.over'))card.over('期限が切れました')}const e=T.view.querySelector('.left5');if(e)e.textContent=on()?'あと '+mmss(mine.until-now()):''};
 const tick=setInterval(()=>{const was=!!T.view.querySelector('.left5');clock();if(was&&!on())paint()},500);
 const sum=(l,p)=>h('section',{},h('h2',{},l),h('div',{className:'stats'},stat('発行した組',p.groups,'組'),stat('発行した人数',p.people),stat('着券した',p.used),stat('まだ来ていない',p.live)));
 const paint=()=>{const d=T.desk;if(mine&&!d.doors.length&&on()&&d.ended)mine=null;
  fill(T.view,h('div',{className:'two'},h('section',{},h('h2',{},'ダウンの発行'),h('p',{},'体験中に退出をお願いした人へ、列に並ばず、時間指定なしで入り直せる券を渡します。来場者がQRコードを読み取り、人数を入れると受け取れます。'),h('p',{className:'soft'},'来場者の画面には「エクスプレスパス」とだけ出ます。入場や発券を止めていても発行できます。QRコードは30分で使えなくなります。'),
    btn(on()?'ダウン発行用のQRコードをもう一度見せる':'ダウン発行用のQRコードを出す',give,{className:'btn solid wide','data-k':'give',disabled:d.ended}),on()&&h('div',{className:'row'},h('p',{className:'left5'}),btn('発行を終える',end,{'data-k':'end'}))),
   h('section',{},h('h2',{},'発行中の場所'),d.doors.length?[...d.doors.map(x=>h('p',{className:'line'},x.by,h('small',{},`${T.at(x.until)} まで`))),btn('すべて終える',async()=>{const r=await T.call('downClose',{all:true});if(r.ok){mine=null;put(null);paint()}},{'data-k':'all'})]:h('p',{className:'soft'},'ありません。'))),
   h('div',{className:'two'},sum('ダウンエクスプレス',d.pass.down),sum('エクスプレス（個別発券）',d.pass.express)),h('h2',{},'最近の発行'),
   d.recent.length?d.recent.map(t=>h('p',{className:'line'},h('span',{className:'num'},T.at(t.at)),h('b',{},t.kind==='down'?'ダウン':'エクスプレス'),`${t.size}名`,h('span',{},t.used?`着券 ${T.at(t.used)}`:STATUS[t.status]),h('span',{className:'num'},four(t.no)),h('small',{},t.by))):h('p',{className:'soft'},'まだありません。'));clock()};
 return{paint,stop:()=>{clearInterval(tick);card?.shut()}};
}

// ---------- 検索・取消 ----------
const ACTION={issue:'発券',enter:'抽選に申込',redeem:'個別発券を引換',use:'着券',cancel:'取消',draw:'抽選の確定',down:'ダウンを発行',downOpen:'ダウン発行用のQRを出した',downClose:'ダウンの発行を終えた',finish:'本日の発券・受付',restart:'練習をやり直した',mode:'運用の切り替え',wait:'待ち時間',issuePaused:'発券の停止・再開',admissionPaused:'入場の停止・再開',early:'先行受入',quotas:'枠の人数',hours:'運営時間',target:'当選人数',claim:'個別発券を作成',claimVoid:'個別発券を取消',device:'端末',joinKey:'端末の登録用QR',create:'イベントを作成',setup:'イベントの設定',phase:'運営の状態'},word=v=>MODE[v]||PHASE[v]||STATUS[v]||TIMING[v]||{staff:'着券',high:'高度権限'}[v]||v;
const logRow=(T,a)=>h('p',{className:'line'},h('span',{className:'num'},T.at(a.at)),h('b',{},ACTION[a.action]||a.action),h('span',{},[a.target&&/^\d{12}$/.test(a.target)?four(a.target):/^L\d+$/.test(a.target)?T.span(+a.target.slice(1)):a.target,a.action==='setup'?'':[word(a.before),word(a.after)].filter(Boolean).join(' → ')].filter(Boolean).join('　')),h('small',{},a.who));
function findPage(T){
 let t=null,log=[],busy=false,err=null;const out=h('section',{className:'found'});
 const look=async a=>{if(busy)return;busy=true;const r=await T.link.call('find',a,{tries:2});busy=false;if(r.ok){t=r.ticket;log=r.log;err=null}else{t=null;err=r.code}show()};
 const sc=scanner({tone:'search',found:x=>{const r=readQr(x,T.desk.pub.id);if(r.bad){t=null;err=r.bad;show()}else look({qr:r.qr})},number:no=>look({no}),label:'検索する'});
 const line=(l,v)=>v&&h('p',{className:'kv'},h('span',{},l),h('b',{},v)),w=x=>x&&T.at(x);
 function cancel(){const why=h('input',{type:'text',maxLength:200,placeholder:'例：人数の間違い','aria-label':'取消の理由'});dialog(`${t.size}名の券を取り消しますか？`,h('p',{className:'num'},four(t.no)),h('p',{},'この券は使えなくなり、同じスマホで新しく受け取れるようになります。取り消した人数の枠は戻りません。元に戻すこともできません。'),t.kind==='lottery'&&t.draw&&h('p',{},'ほかの人の繰り上げ当選もありません。'),field('理由',why),h('div',{className:'row end'},btn('やめる',()=>$('dlg').close()),btn('取り消して、取り直せるようにする',async()=>{const r=await T.call('cancel',{no:t.no,reason:why.value},{tries:3});if(r.ok){$('dlg').close();t=r.ticket;log=r.log;show()}},{className:'btn solid'})))}
 async function use(){const r=await T.link.call('scan',{no:t.no,req:requestId()},{tries:3});if(r.ok&&!r.done)return dialog('指定の時間より前です',h('p',{},`${t.size}名　${T.span(t.start)}`),h('div',{className:'row end'},btn('戻る',()=>$('dlg').close()),btn(`使用済みにする（${t.size}名）`,async()=>{$('dlg').close();const q=await T.call('confirm',{token:r.token,req:requestId()});if(q.ok)look({no:t.no})},{className:'btn solid'})));if(!r.ok)toast(say(r.code)[0]);look({no:t.no})}
 function show(){
  if(!t){fill(out,h('h2',{},err?say(err)[0]:'券を探す'),h('p',{className:'soft'},err?say(err)[1]:'QRコードを読むか、12桁の番号を入れてください。使用済み・取消済み・落選の券も探せます。探すだけでは、券は変わりません。'));return}
  fill(out,h('h2',{},STATUS[t.status]),h('p',{className:'num big'},four(t.no)),line('券の種類',KIND[t.kind]),line('人数',t.size+'名'),line('時間',t.start?T.span(t.start):'時間指定なし'),line('受け取り',w(t.issued)),t.draw&&line('抽選',`${w(t.draw.at)} ${t.draw.win?'当選':'落選'}`),t.used&&line('着券',`${w(t.used)} ${TIMING[t.timing]||''}（${t.usedBy}）`),t.canceled&&line('取消',`${w(t.canceled)}（前は${STATUS[t.prev]}）${t.cancelReason}`),t.extra&&line('個別発券の理由',`${t.reason}（${t.by}）`),
   h('div',{className:'row acts'},['valid','won'].includes(t.status)&&btn('着券する',use,{className:'btn'}),['valid','waiting','won','lost'].includes(t.status)&&btn('取り消す・取り直しを許可',cancel,{className:'btn danger'})),h('h3',{},'この券の履歴'),log.map(a=>logRow(T,a)));
 }
 fill(T.view,h('div',{className:'scan find'},h('div',{className:'left'},h('p',{className:'searchtag'},'検索用。ここで読んでも着券しません'),sc.el),out));show();return{stop:sc.stop};
}

// ---------- 端末・記録 ----------
function devicesPage(T){
 const own=T.desk.role==='admin',K='join:'+T.desk.pub.id;let key=load(K);
 const signUrl=()=>`${T.link.address()}/sign?e=${T.desk.pub.id}`;
 const fresh=async()=>{const s=secret(),r=await T.call('joinKey',{secret:s,again:key||undefined});if(r.ok){key=s;save(K,s);paint()}};
 const paint=()=>{const d=T.desk,wait=d.devices.filter(x=>!x.role),ok=d.devices.filter(x=>x.role),name=x=>h('b',{},x.code+'　'+x.name);
  fill(T.view,h('div',{className:'two'},h('section',{},h('h2',{},'端末を登録する'),key?[h('div',{className:'joinqr'},qr(`${T.link.address()}/staff?e=${d.pub.id}#j=${key}`)),h('p',{className:'soft'},'スタッフのタブレットやスマホで読み取り、出てきた4桁の番号を、この画面で許可してください。'+(own?'':'高度権限を渡せるのはPCだけです。')),h('div',{className:'row'},btn('QRコードを新しくする',fresh),practice&&btn('練習用のタブレットで読み取る',()=>practice.openJoin(key)))]:btn('登録用のQRコードを出す',fresh,{className:'btn solid'}),h('h2',{className:'mt'},'入口に置くタブレット'),h('p',{className:'soft'},'待ち時間や「整理券発券中」とQRコードを、離れて読める大きさで出す画面です。置くタブレットで読み取ってください。登録はいりません。'),practice?btn('入口の画面を見る',()=>practice.openSign()):h('div',{className:'row'},btn('入口の画面のQRコードを出す',()=>present(signUrl())),btn('この端末で開く',()=>open(signUrl(),'_blank','noopener')))),
   h('section',{},h('h2',{},`許可を待っている端末（${wait.length}）`),!wait.length&&h('p',{className:'soft'},'ありません。'),wait.map(x=>h('div',{className:'dev'},name(x),h('div',{className:'row'},btn('着券を許可',()=>T.call('approve',{code:x.code,role:'staff'}),{className:'btn solid'}),own&&btn('高度権限を許可',()=>T.call('approve',{code:x.code,role:'high'})),btn('断る',()=>T.call('revoke',{code:x.code}))))),
   h('h2',{},`使える端末（${ok.length}）`),!ok.length&&h('p',{className:'soft'},'ありません。'),ok.map(x=>h('div',{className:'dev'},name(x),h('span',{},ROLE[x.role]),h('div',{className:'row'},(own||x.role!=='high')&&[btn('名前',()=>{const i=h('input',{type:'text',value:x.name,maxLength:30,'aria-label':'端末の名前'});dialog('端末の名前',i,h('div',{className:'row end'},btn('決める',async()=>{await T.call('approve',{code:x.code,role:x.role,name:i.value});$('dlg').close()},{className:'btn solid'})))}),own&&btn(x.role==='staff'?'高度権限にする':'着券だけにする',()=>T.call('approve',{code:x.code,role:x.role==='staff'?'high':'staff'})),btn('外す',()=>T.call('revoke',{code:x.code}))]))))))};
 return{paint};
}
function logPage(T){
 let log=null;const get=async()=>{const r=await T.call('log',{limit:200});if(r.ok){log=r.log;show()}};const cell=v=>{const s=String(v??'');return'"'+(/^[=+\-@\t]/.test(s)?"'"+s:s).replace(/"/g,'""')+'"'},csv=rows=>new Blob(['\ufeff'+rows.map(r=>r.map(cell).join(',')).join('\r\n')],{type:'text/csv'});
 const out=async()=>{const r=await T.call('dump',{});if(!r.ok)return;const p=T.desk.pub,full=t=>t?new Intl.DateTimeFormat('sv-SE',{timeZone:p.tz,dateStyle:'short',timeStyle:'medium'}).format(t):'';
  await deliver(csv([['番号','券の種類','人数','入場開始','入場終了','状態','取消の前','受け取り','抽選','着券','着券の時間帯','着券した端末','取消','取消の理由','個別発券の理由'],...r.tickets.map(t=>[four(t.no),KIND[t.kind],t.size,full(t.start),full(t.end),STATUS[t.status],STATUS[t.prev]||'',full(t.issued),t.draw?t.draw.win?'当選':'落選':'',full(t.used),TIMING[t.timing]||'',t.usedBy,full(t.canceled),t.cancelReason,t.reason])]),fileName(`${p.name}_${p.date}_券`,'csv'));
  await deliver(csv([['時刻','操作','対象','前','後','した人'],...r.log.map(a=>[full(a.at),ACTION[a.action]||a.action,a.target,word(a.before),word(a.after),a.who])]),fileName(`${p.name}_${p.date}_記録`,'csv'))};
 const show=()=>fill(T.view,h('div',{className:'row'},btn('新しくする',get),T.desk.role==='admin'&&btn('券と記録をCSVで保存',out)),h('div',{className:'log'},log?log.map(a=>logRow(T,a)):h('p',{},'読み込んでいます')));
 show();get();return{};
}

// ---------- タブレット：登録と許可待ち ----------
async function staff(){
 const root=$('root'),link=connect('device');let body=null,wait=null;
 const note=(a,b,big)=>{body?.stop?.();body=null;fill(root,h('div',{className:'lone'},h('h1',{},a),big&&h('p',{className:'code'},big),h('p',{className:'soft'},b)))};
 const guess=()=>/iPad/.test(navigator.userAgent)||/Mac/.test(navigator.userAgent)&&navigator.maxTouchPoints>1?'iPad':/iPhone/.test(navigator.userAgent)?'iPhone':/Android/.test(navigator.userAgent)?(/Mobile/.test(navigator.userAgent)?'Androidスマホ':'Androidタブレット'):'パソコン';
 const ready=d=>{if(!body){body=mount(root,link)}body.update(d)};
 const device=d=>{if(d?.role){if(!body){link.call('desk').then(r=>r.ok&&ready(r))}return}if(d)note('許可を待っています','責任者の画面に、この番号が出ています。同じ番号か確かめて、許可してもらってください。',d.code);else note('この端末は登録されていません','PCの「端末」に出ているQRコードを、この端末で読み取ってください。')};
 link.on(m=>{if(m.t==='desk')ready(m.desk);else if(m.t==='device'){if(m.device!==undefined)device(m.device)}else if(m.t==='claims')body?.claims();else if(m.t==='online')body?.online()});
 if(!eventId)return note('イベントが分かりません','PCの「端末」に出ているQRコードを読み取ってください。');
 const enter=async()=>{const j=/j=([\w-]{20,40})/.exec(location.hash);if(!j)return;const r=await link.call('join',{secret:j[1],name:guess()},{tries:3});history.replaceState(null,'',location.pathname+location.search);if(r.ok)device(r.device);else{const [a,b]=say(r.code);note(a,b)}return true};
 if(!await enter()){const r=await link.call('state',{},{tries:3});if(!r.ok){const [a,b]=say(r.code);note(a,b)}}
 link.start();addEventListener('hashchange',enter);
 // 受付の間、画面を消さない
 let lock=null;const awake=async()=>{if(document.hidden||lock&&!lock.released)return;try{lock=await navigator.wakeLock?.request('screen')}catch{}};document.addEventListener('visibilitychange',awake);addEventListener('pointerdown',awake);awake();
}
if(document.body.classList.contains('staff'))staff();
