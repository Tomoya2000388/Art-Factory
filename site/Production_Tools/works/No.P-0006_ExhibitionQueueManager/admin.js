// PCの管理画面：合言葉で入り、イベントを選ぶ。「イベント」のページ（名前・日時・見た目・入口のQRコード）はPCだけ
import {connect,practice,eventId,api,now} from './link.js';
import {h,fill,btn,dialog,toast,deliver,fileName} from '../../../Shared/support-kit/ui.js?v=2';
import {mount,MODE,PHASE,qr,say,copy,guestUrl} from './desk.js?v=3';
const $=id=>document.getElementById(id),root=$('root'),field=(l,...x)=>h('label',{className:'stack'},h('span',{className:'soft'},l),...x);
const today=()=>new Intl.DateTimeFormat('sv-SE',{dateStyle:'short'}).format(Date.now());
const tell=r=>{const [a,b]=say(r.code);toast(b?a+'。'+b:a)};

function login(text=''){
 const key=h('input',{type:'password',autocomplete:'current-password','aria-label':'合言葉'}),msg=h('p',{className:'warn'},text);
 const f=h('form',{className:'lone',onsubmit:async e=>{e.preventDefault();const r=await api('login',{body:{key:key.value.trim()}});if(r.ok)return list();msg.textContent=r.code==='nokey'?'サーバーに合言葉がまだ入っていません。':r.code==='slow'?'続けて間違えたため、1分ほど止めています。':say(r.code)[0]}},h('h1',{},'整理券システム'),h('p',{className:'soft'},'PCの管理画面です。合言葉を入れてください。'),key,msg,h('button',{type:'submit',className:'btn solid wide'},'入る'));fill(root,f);key.focus();
}
async function list(){
 document.title='整理券システム';history.replaceState(null,'',location.pathname);const r=await api('events',{method:'GET',tries:2});if(!r.ok)return r.code==='role'?login():login(say(r.code)[0]);
 const ev=r.events;
 const make=(copyOf='')=>{const name=h('input',{type:'text',maxLength:60,placeholder:'例：Living Ocean'}),date=h('input',{type:'date',value:today()}),drill=h('input',{type:'checkbox'}),from=h('select',{},h('option',{value:''},'写さない（新しく作る）'),ev.map(e=>h('option',{value:e.id,selected:e.id===copyOf},`${e.date}　${e.name}`)));
  dialog('新しいイベント',field('名前',name),field('開催日',date),ev.length>0&&field('ほかのイベントの設定と人数を写す',from),h('label',{className:'check'},drill,'練習用にする（本物の端末どうしで通信し、時刻を進められます）'),h('p',{className:'soft'},'1日につき1つ作ります。何日も続く時は、前の日の設定を写せます。見出しの画像とロゴは写りません。'),h('div',{className:'row end'},btn('作る',async()=>{const r=await api('events',{body:{name:name.value.trim()||undefined,date:date.value,from:from.value||undefined,practice:drill.checked}});if(!r.ok)return tell(r);$('dlg').close();open(r.id)},{className:'btn solid'})))};
 // ファイルに保存・読み込み。中には券のQRコードの元も入るので、人には渡さない
 const keep=async e=>{const r=await api('events?backup='+e.id,{method:'GET',tries:2});if(!r.ok)return tell(r);await deliver(new Blob([JSON.stringify(r.backup)],{type:'application/json'}),fileName(`${e.name}_${e.date}_保存`,'json'));toast('保存しました。券の情報も入っているので、人には渡さないでください')};
 const file=h('input',{type:'file',accept:'.json,application/json',hidden:true,onchange:async()=>{const f=file.files[0];file.value='';if(!f)return;let b;try{b=JSON.parse(await f.text())}catch{return tell({code:'file'})}const r=await api('events',{body:{restore:b}});if(!r.ok)return tell(r);await list();toast(r.same?'読み込みました。前に配ったQRコードとURLもそのまま使えます':'別のイベントとして読み込みました。QRコードとURLは新しくなります')}});
 const erase=e=>{const sure=h('input',{type:'text','aria-label':'イベントの名前',oninput:()=>{yes.disabled=sure.value.trim()!==(e.name||'').trim()}}),yes=btn('消す（戻せません）',async()=>{const r=await api('events',{method:'DELETE',body:{id:e.id}});$('dlg').close();r.ok?list():tell(r)},{className:'btn danger',disabled:true});dialog('イベントを消しますか？',h('p',{},`${e.date}　${e.name}（券 ${e.tickets}枚）`),h('p',{},'券も記録もすべて消えます。あとで戻せるようにするには、先に「ファイルに保存」をしてください。'),field('確かめのため、イベントの名前を入れてください',sure),h('div',{className:'row end'},btn('やめる',()=>$('dlg').close()),yes))};
 fill(root,h('header',{id:'top'},h('h1',{},'整理券システム'),h('span',{className:'grow'}),btn('ログアウト',async()=>{await api('logout',{body:{}});login()})),h('div',{className:'events'},h('div',{className:'row'},btn('新しいイベントを作る',()=>make(),{className:'btn solid'}),file,btn('ファイルから読み込む',()=>file.click())),h('p',{className:'soft'},'設定・券・記録は、イベントごとに自動で保存されます。名前を押すと切り替わります。'),!ev.length&&h('p',{className:'soft'},'まだイベントがありません。'),ev.sort((a,b)=>b.date.localeCompare(a.date)).map(e=>h('div',{className:'ev'},h('button',{type:'button',className:'evgo',onclick:()=>open(e.id)},h('small',{},e.date),h('b',{},e.name||'無題のイベント',e.practice&&h('em',{},'練習用')),h('span',{},`${e.phase==='open'?MODE[e.mode]:PHASE[e.phase]}　券 ${e.tickets}枚`)),h('div',{className:'row'},btn('ファイルに保存',()=>keep(e)),btn('写して作る',()=>make(e.id)),btn('消す',()=>erase(e)))))));
}
function open(id){
 if(!practice)history.replaceState(null,'','?e='+id);const link=connect('admin',{id}),body=mount(root,link,{extra:{event:eventPage},onExit:practice?null:list});
 link.on(m=>{if(m.t==='desk')body.update(m.desk);else if(m.t==='claims')body.claims();else if(m.t==='online')body.online()});
 link.call('desk',{},{tries:2}).then(r=>{if(r.ok){body.update(r);link.start()}else{body.stop();practice||list();tell(r)}});
}
// 画像は、送る前に小さくする
async function shrink(file,max,type){const u=URL.createObjectURL(file);try{const i=new Image;i.src=u;await i.decode();const k=Math.min(1,max/Math.max(i.naturalWidth,i.naturalHeight)),c=h('canvas',{width:Math.round(i.naturalWidth*k),height:Math.round(i.naturalHeight*k)});c.getContext('2d').drawImage(i,0,0,c.width,c.height);const to=(t,q)=>new Promise(r=>c.toBlob(r,t,q));let b=await to('image/webp',.82);if(!b||b.type!=='image/webp')b=await to(type,.82);return b}finally{URL.revokeObjectURL(u)}}

const LOOKS=[['花園',['#ff4f9a','#ff9a3d','#5b7bff']],['海',['#2f8cff','#3fe0d0','#8a6bff']],['森',['#7bd44a','#ffd34d','#2fb98a']],['宇宙',['#7a5cff','#ff5fc8','#4fa8ff']],['夕やけ',['#ff5a3c','#ffb02e','#d6409f']],['雪',['#e9f1ff','#a9c6ff','#ffffff']]];
function eventPage(T){
 let preview='valid',frame=null;
 // 見本は、本物の来場者の画面に、作り物の券を渡して見せる
 const fake=()=>{const p=T.desk.pub,t=now(),s=Math.ceil(t/600000)*600000,b={no:'483792016502',qr:'sample-ticket-only',size:4,issued:t,used:null,result:null,start:s,end:s+3600000,prev:null},X={timed:{...b,kind:'timed',status:'valid'},waiting:{...b,kind:'lottery',status:'waiting',result:t+1200000},won:{...b,kind:'lottery',status:'won'},lost:{...b,kind:'lottery',status:'lost',qr:null},used:{...b,kind:'timed',status:'used',qr:null,used:t},express:{...b,kind:'express',status:'valid',start:null,end:null},halt:{...b,kind:'timed',status:'valid'}};X.valid=X.timed;const mode=preview==='direct'?{mode:'direct',can:'free'}:preview==='wait'?{mode:'wait',can:'free',wait:30}:{};return{pub:{...p,...mode,closed:false,ended:false,phase:'open',finished:false,issuePaused:false,admissionPaused:preview==='halt'},ticket:X[preview]||null}};
 window.queuePreview={now,keep(){},image:n=>T.link.image(n),address:()=>'',attach(as,c,emit){frame=emit;return{call:async()=>({ok:true,now:now(),...fake()}),hello(){},close(){}}}};
 const look=()=>{if(frame&&T.desk)frame({t:'state',now:now(),...fake()})};
 const set=async(a,back)=>{const r=await T.act('setup',a,()=>back);if(r.ok)look();return r};
 const shot=h('iframe',{title:'来場者の画面の見本',src:'./guest.html'.replace('.html',location.pathname.endsWith('.html')?'.html':'')});const pane=h('section',{className:'phonebox'},h('div',{className:'seg'}),shot),form=h('section',{className:'form'});fill(T.view,h('div',{className:'two eventpage'},form,pane));
 const paint=()=>{
  const d=T.desk,p=d.pub,b=p.brand,url=guestUrl(T),text=(k,v,max,l)=>{const i=h('input',{type:'text',value:v,maxLength:max,onchange:()=>set({[k]:i.value},{[k]:v}),onkeydown:e=>e.key==='Enter'&&i.blur()});return field(l,i)},check=(k,l,v)=>h('label',{className:'check'},h('input',{type:'checkbox',checked:v,onchange:e=>set({[k]:e.target.checked},{[k]:v})}),l);
  const pick=(kind,l,max)=>{const key=kind==='header'?'image':'logo',i=h('input',{type:'file',accept:'image/png,image/jpeg,image/webp',hidden:true,onchange:async()=>{const f=i.files[0];if(!f)return;try{const blob=await shrink(f,max,kind==='logo'?'image/png':'image/jpeg');if(!blob||blob.size>1.4e6)return toast('画像が大きすぎます');const r=await T.link.upload(kind,blob);if(!r.ok)return tell(r);await set({brand:{[key]:r.name}},{brand:{[key]:null}})}catch{toast('この画像は読めません。PNGかJPEGにしてください')}}});return h('div',{className:'row'},h('span',{style:{minWidth:'110px'}},l),i,btn(b[key]?'取り替える':'画像を選ぶ',()=>i.click()),b[key]&&btn('外す',()=>set({brand:{[key]:null}},{brand:{[key]:b[key]}})))};
  const save=async()=>{const c=qr(url,24);c.toBlob(async x=>{await deliver(x,fileName(`${p.name}_入口QR`,'png'))})};
  const day=h('input',{type:'date',value:p.date,onchange:async()=>{const r=await set({date:day.value},{date:p.date});if(!r.ok)day.value=p.date}}),zone=h('select',{onchange:async()=>{const r=await set({tz:zone.value},{tz:p.tz});if(!r.ok)zone.value=p.tz}},[...new Set([p.tz,'Asia/Tokyo','Asia/Seoul','Asia/Shanghai','Asia/Taipei','Asia/Singapore','Europe/London','Europe/Paris','America/New_York','America/Los_Angeles','Australia/Sydney'])].map(z=>h('option',{value:z,selected:z===p.tz},z))),max=h('input',{type:'text',inputMode:'numeric',maxLength:3,value:p.maxGroup,onchange:()=>{const n=+max.value;n>=1&&n<=100?set({maxGroup:n},{maxGroup:p.maxGroup}):max.value=p.maxGroup}});
  fill(form,h('h2',{},'イベント'),text('name',p.name,60,'名前'),h('div',{className:'duo'},field('開催日',day),field('時刻の基準',zone)),field('1グループの上限（名）',max),check('useLottery','整理券がなくなったら、抽選に切り替える',d.useLottery),check('showIssued','券に、受け取った時刻を出す',p.showIssued),
   h('hr'),h('h2',{},'券の見た目'),h('div',{className:'looks'},LOOKS.map(([n,c])=>h('button',{type:'button','data-k':'look'+n,'aria-pressed':c.join()===b.colors.join(),onclick:()=>set({brand:{colors:c}},{brand:{colors:b.colors}})},h('i',{style:{background:`linear-gradient(90deg,${c[0]} 33.3%,${c[1]} 33.3% 66.6%,${c[2]} 66.6%)`}}),n))),
   h('div',{className:'row'},b.colors.map((c,i)=>h('input',{type:'color',id:'flower'+i,value:c,'aria-label':`花の色${i+1}`,onchange:e=>{const n=[...b.colors];n[i]=e.target.value.toLowerCase();set({brand:{colors:n}},{brand:{colors:b.colors}})}})),h('label',{className:'check'},h('input',{type:'checkbox',checked:b.flower!==false,onchange:e=>set({brand:{flower:e.target.checked}},{brand:{flower:!e.target.checked}})}),'人数だけ花を咲かせる')),
   pick('header','見出しの画像',1400),pick('logo','ロゴ',700),h('p',{className:'soft'},'使ってよい画像だけを入れてください。QRコードの色は、読み取れなくなるので変えられません。'),
   h('hr'),h('h2',{},'入口のQRコード'),practice?h('p',{className:'soft'},'本番では、ここに会場へ貼るQRコードが出ます。'):h('div',{className:'entry'},qr(url,5),h('div',{},h('p',{className:'soft'},'会場の入口に貼ります。来場者はこれを読むだけで使えます。'),h('p',{className:'url'},url),h('div',{className:'row'},btn('PNGで保存',save),btn('URLを写す',()=>copy(url))))),
   h('hr'),h('h2',{},'WEBで案内するURL'),h('p',{className:'soft'},'SNSやホームページに載せるためのURLです。運営前は日時、運営中は待ち時間や「整理券発券中」が見られます。会場にいない人が先に取らないように、このURLからは整理券を受け取れません。'),!practice&&h('p',{className:'url'},guestUrl(T,true)),h('div',{className:'row'},btn('WEB案内用のURLを写す',()=>copy(guestUrl(T,true)),{'data-k':'web'})),
   h('hr'),h('p',{className:'soft'},'運営の開始と終了は「運用」のボタンで切り替えます。受付は終わりの時刻に自動で止まります。'));
  fill(pane.firstChild,[['valid','整理券'],['waiting','結果待ち'],['won','当選'],['lost','落選'],['used','入場後'],['express','エクスプレス'],['halt','休止中'],['wait','ウェイト']].map(([k,l])=>btn(l,()=>{preview=k;look();paint()},{'aria-pressed':preview===k,'data-k':'p-'+k})));look();
 };
 return{paint,stop(){delete window.queuePreview}};
}
if(practice)open('practice');else if(eventId)open(eventId);else list();
