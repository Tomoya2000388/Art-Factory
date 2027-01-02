// 整理券の判定と記録。画面も通信も知らない。Cloudflare（本番）と練習モード（ブラウザの中）が、同じこのファイルを使う。
//   ・時刻はすべてサーバーの時計（now）で判定する。端末の時計は使わない
//   ・1回の操作は「調べる→変える→まとめて保存」で、途中で待たない。断る時は、何も変える前に断る
//   ・合言葉やブラウザの鍵は、ハッシュにしてから渡してもらう（ここでは平文を見ない）
const MIN=60000,HOUR=60*MIN,PAGE=40,STEP={T:10*MIN,L:30*MIN},LIVE=['valid','waiting','won'];
export const LOTTERY={cutoff:75*MIN,target:70*MIN,result:60*MIN};
export class Refuse extends Error{constructor(code,more={}){super(code);this.code=code;this.more=more}}
const no=(code,more)=>{throw new Refuse(code,more)};
const int=(v,a,b)=>Number.isInteger(v)&&v>=a&&v<=b?v:no('value');
const text=(v,n)=>typeof v==='string'?v.replace(/[\x00-\x1f]/g,' ').trim().slice(0,n):'';
// その場所（tz）の日付と分から、世界共通の時刻へ
export function wall(date,min,tz){
 const [y,m,d]=date.split('-').map(Number),guess=Date.UTC(y,m-1,d)+min*MIN,off=t=>{const p=Object.fromEntries(new Intl.DateTimeFormat('en-US',{timeZone:tz,hourCycle:'h23',year:'numeric',month:'numeric',day:'numeric',hour:'numeric',minute:'numeric'}).formatToParts(t).map(x=>[x.type,+x.value]));return Date.UTC(p.year,p.month-1,p.day,p.hour,p.minute)-Math.floor(t/MIN)*MIN};
 return guess-off(guess-off(guess));
}
export const dayOf=(t,tz)=>new Intl.DateTimeFormat('sv-SE',{timeZone:tz,year:'numeric',month:'2-digit',day:'2-digit'}).format(t);
// 初回の入場時間の候補：端末の時刻＋20分を、10分単位に切り上げる（9:03 → 9:30）
export const firstGuess=t=>Math.ceil((t+20*MIN)/STEP.T)*STEP.T;

const RANK={guest:0,device:0,staff:1,high:2,admin:3};
const NEED={state:0,quote:0,issue:0,enter:0,claimView:0,redeem:0,join:0,
 desk:1,scan:1,confirm:1,
 mode:2,wait:2,pause:2,quotas:2,hours:2,target:2,early:2,claim:2,claimState:2,claimVoid:2,find:2,cancel:2,log:2,approve:2,revoke:2,
 setup:3,joinKey:3,dump:3,end:3};

export class Engine{
 // store: {load():[[key,値]…], commit(変わった分のMap, 履歴の配列), log({ticket,limit})}
 constructor(store,{now=Date.now,bytes=n=>crypto.getRandomValues(new Uint8Array(n))}={}){this.store=store;this.clock=now;this.bytes=bytes;this.miss=new Map;this.now=now();this.read()}
 read(){
  const m=new Map(this.store.load());this.ev=m.get('event')||null;this.slots=m.get('slots')||[];this.devices=m.get('devices')||[];this.tickets=[];this.claims=[];this.draws={};
  for(const [k,v] of m){const [a,b]=k.split(':');if(a==='t')v.forEach((t,i)=>{this.tickets[b*PAGE+i]=t});if(a==='c')v.forEach((c,i)=>{this.claims[b*PAGE+i]=c});if(a==='draw')this.draws[b]=v}
  this.byNo=new Map;this.byQr=new Map;this.byId=new Map;this.bySession=new Map;this.tickets.forEach((t,i)=>{t.i=i;this.index(t)});this.claims.forEach((c,i)=>{c.i=i});this.dirty=new Set;this.audit=[];this.clear();
 }
 clear(){this.effects={all:false,desk:false,sessions:new Set,devices:false}}
 index(t){this.byNo.set(t.no,t);this.byQr.set(t.qr,t);this.byId.set(t.id,t);this.bySession.set(t.session,t)}
 value(k){const [a,b]=k.split(':'),page=(list)=>list.slice(b*PAGE,(+b+1)*PAGE).map(({i,...o})=>o);return a==='event'?this.ev:a==='slots'?this.slots:a==='devices'?this.devices:a==='draw'?this.draws[b]:page(a==='t'?this.tickets:this.claims)}
 flush(){if(this.dirty.size||this.audit.length)this.store.commit(new Map([...this.dirty].map(k=>[k,this.value(k)])),this.audit);this.dirty=new Set;this.audit=[]}
 touch(x){this.dirty.add(typeof x==='string'?x:(x.no?'t:':'c:')+Math.floor(x.i/PAGE));this.effects.desk=true;if(x.no)this.effects.sessions.add(x.session)}
 note(who,action,target='',before='',after=''){this.audit.push({at:this.now,who:who.name||who.role,role:who.role,action,target,before:String(before),after:String(after)})}
 token(n=16){return btoa(String.fromCharCode(...this.bytes(n))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=/g,'')}
 // 0〜n-1 の、かたよりのない乱数
 pick(n){if(n<2)return 0;const top=Math.floor(2**32/n)*n;for(;;){const b=this.bytes(4),v=(b[0]*2**24)+(b[1]<<16)+(b[2]<<8)+b[3];if(v<top)return v%n}}

 // ---------- 入口。断った時は {ok:false, code}。思わぬ失敗の時は、保存してある状態に戻す ----------
 handle(who,op,args={}){
  this.now=this.clock();this.clear();
  try{
   if(!(op in NEED))no('op');
   if(!this.ev&&op!=='setup')no('event');
   if(RANK[who.role]<NEED[op])no('role');
   if(this.ev)this.advance();
   const out=this[op](who,args&&typeof args==='object'?args:{})||{};this.flush();return{ok:true,now:this.now,...out};
  }catch(e){
   if(e instanceof Refuse){this.flush();return{ok:false,code:e.code,now:this.now,...e.more}}
   this.read();throw e;
  }
 }
 tick(){this.now=this.clock();this.clear();if(!this.ev)return;this.advance();this.flush()}
 // 次に自動で何かが起きる時刻（抽選の確定、受付の終わり）
 wake(){
  const t=[];for(const s of this.slots){if(s.k==='L'&&!this.draws[s.id]&&this.entrants(s).length)t.push(s.start-LOTTERY.result);if(this.ev?.mode==='timed'&&s.k==='T'&&s.start>this.now&&s.quota>s.issued)t.push(s.start);if(this.ev?.mode==='lottery'&&s.k==='L'&&s.start-LOTTERY.cutoff>this.now)t.push(s.start-LOTTERY.cutoff)}
  return t.length?Math.min(...t):null;
 }
 advance(){
  for(const s of this.slots)if(s.k==='L'&&!this.draws[s.id]&&this.now>=s.start-LOTTERY.result&&this.entrants(s).length)this.draw(s);
  if(this.ev.mode==='timed')this.toLottery();
 }

 // ---------- 入場時間の枠 ----------
 openAt(){return wall(this.ev.date,this.ev.open,this.ev.tz)}
 closeAt(){return wall(this.ev.date,this.ev.close,this.ev.tz)}
 makeSlots(){
  const a=this.openAt(),b=this.closeAt(),old=new Map(this.slots.map(s=>[s.id,s])),out=[];
  for(const k of ['T','L'])for(let t=a;t+HOUR<=b;t+=STEP[k]){const id=k+t,o=old.get(id);old.delete(id);out.push(o?{...o,off:false}:k==='T'?{id,k,start:t,quota:0,issued:0,off:false}:{id,k,start:t,target:null,off:false})}
  for(const o of old.values())if(this.tickets.some(t=>t.slot===o.id))out.push({...o,off:true});// 券が出ている枠は、時間の外になっても残す
  this.slots=out.sort((x,y)=>x.k===y.k?x.start-y.start:x.k<y.k?1:-1);this.touch('slots');
 }
 slot(id){return this.slots.find(s=>s.id===id)||no('slot')}
 left(s){return Math.max(s.quota-s.issued,0)}
 timed(size=1){const e=this.ev;return this.now<this.closeAt()?this.slots.find(s=>s.k==='T'&&!s.off&&s.start>this.now&&s.start>=(e.first||0)&&this.left(s)>=size):undefined}
 lottery(){return this.slots.find(s=>s.k==='L'&&!s.off&&this.now<s.start-LOTTERY.cutoff)}
 // 通常の枠がなくなったら抽選へ。受け付けられる抽選がない時は移らず「配布終了」と出す（戻れない切り替えを、意味なく起こさない）
 toLottery(){const e=this.ev;if(!e.useLottery||this.timed()||!this.lottery())return false;e.mode='lottery';e.locked=true;this.touch('event');this.effects.all=true;this.note({role:'system',name:'自動'},'mode','','timed','lottery');return true}
 entrants(s){return this.tickets.filter(t=>t.slot===s.id&&t.status==='waiting')}

 // ---------- 抽選：グループごとに全員当選か全員落選。1つの枠につき1回だけ ----------
 draw(s){
  const list=this.entrants(s);for(let i=list.length-1;i>0;i--){const j=this.pick(i+1);[list[i],list[j]]=[list[j],list[i]]}
  const all=!!s.target?.all;let rest=s.target?.n??0,groups=0,people=0;
  const rows=list.map((t,rank)=>{const win=all||t.size<=rest;if(win){if(!all)rest-=t.size;groups++;people+=t.size}t.status=win?'won':'lost';this.touch(t);return{ticket:t.id,size:t.size,rank,win}});
  this.draws[s.id]={at:this.now,target:s.target,groups:list.length,people:list.reduce((a,t)=>a+t.size,0),winGroups:groups,winPeople:people,rows};
  this.touch('draw:'+s.id);this.note({role:'system',name:'自動'},'draw',s.id,all?'全員当選':s.target?s.target.n+'名まで':'人数の登録なし',`当選${people}名 落選${this.draws[s.id].people-people}名`);
 }

 // ---------- 来場者 ----------
 pub(){
  const e=this.ev,closed=e.ended||this.now>=this.closeAt();
  let can=e.mode==='timed'?(this.timed()?'timed':'none'):e.mode==='lottery'?(this.lottery()?'lottery':'none'):'free';if(closed)can='none';
  return{id:e.id,name:e.name,sub:e.sub,date:e.date,tz:e.tz,openAt:this.openAt(),closeAt:this.closeAt(),mode:e.mode,wait:e.wait,can,closed,issuePaused:e.issuePaused,admissionPaused:e.admissionPaused,maxGroup:e.maxGroup,brand:e.brand,showIssued:e.showIssued};
 }
 mine(t){
  if(!t)return null;const s=t.slot&&this.slots.find(x=>x.id===t.slot);
  return{no:t.no,qr:['valid','waiting','won'].includes(t.status)?t.qr:null,kind:t.kind,size:t.size,start:s?.start??null,end:s?s.start+HOUR:null,result:t.kind==='lottery'?s.start-LOTTERY.result:null,status:t.status,prev:t.prev,issued:t.issued,used:t.used||null};
 }
 held(who){return this.bySession.get(who.id)}
 state(who){return{pub:this.pub(),ticket:who.role==='guest'?this.mine(this.held(who)):null}}
 // 1つのブラウザに1グループ1枚。取り消されるまで、次は取れない
 free(who){if(who.role!=='guest'||!who.id)no('role');const t=this.held(who);return !t||t.status==='canceled'}
 accept(mode){const e=this.ev;if(e.ended||this.now>=this.closeAt())no('closed');if(e.issuePaused)no('paused');if(mode&&e.mode!==mode)no('mode',{pub:this.pub()})}
 offer(s){return s&&{id:s.id,start:s.start,end:s.start+HOUR,cutoff:s.k==='L'?s.start-LOTTERY.cutoff:s.start,result:s.k==='L'?s.start-LOTTERY.result:null}}
 quote(who,{size}){
  int(size,1,this.ev.maxGroup);if(!this.free(who))return{ticket:this.mine(this.held(who))};this.accept();
  const m=this.ev.mode,s=m==='timed'?this.timed(size):m==='lottery'?this.lottery():no('mode',{pub:this.pub()});
  if(!s)no(m==='timed'&&this.timed()?'nofit':'none');return{kind:m,slot:this.offer(s)};
 }
 number(){for(;;){let s='';while(s.length<12)s+=this.pick(10);if(!this.byNo.has(s))return s}}
 make(t){const o={id:this.token(9),no:this.number(),qr:this.token(16),issued:this.now,...t,i:this.tickets.length};this.tickets.push(o);this.index(o);this.touch(o);return o}
 issue(who,{size,slot}){
  int(size,1,this.ev.maxGroup);if(!this.free(who))return{ticket:this.mine(this.held(who)),again:true};this.accept('timed');
  const s=this.timed(size);if(!s)no(this.timed()?'nofit':'none');if(s.id!==slot)no('moved',{slot:this.offer(s),kind:'timed'});
  s.issued+=size;this.touch('slots');const t=this.make({session:who.id,kind:'timed',size,slot:s.id,status:'valid'});this.note({role:'guest',name:'来場者'},'issue',t.no,'',size+'名');
  this.toLottery();if(!this.timed())this.effects.all=true;return{ticket:this.mine(t)};
 }
 enter(who,{size,slot}){
  int(size,1,this.ev.maxGroup);if(!this.free(who))return{ticket:this.mine(this.held(who)),again:true};this.accept('lottery');
  const s=this.lottery();if(!s)no('none');if(s.id!==slot)no('moved',{slot:this.offer(s),kind:'lottery'});
  const t=this.make({session:who.id,kind:'lottery',size,slot:s.id,status:'waiting'});this.note({role:'guest',name:'来場者'},'enter',t.no,'',size+'名');return{ticket:this.mine(t)};
 }

 // ---------- 個別発券 ----------
 claimOf(hash){const c=this.claims.find(c=>c.hash===hash);if(!c)no('claim');return c}
 claimInfo(c){const s=c.slot&&this.slot(c.slot),t=c.ticket&&this.byId.get(c.ticket);return{kind:c.kind,size:c.size,start:s?.start??null,end:s?s.start+HOUR:null,expires:c.expires,state:c.state==='open'&&this.now>=c.expires?'expired':c.state,no:t?.no||null,status:t?.status||null}}
 claim(who,{kind,size,slot,reason,hash,again}){
  if(typeof hash!=='string'||hash.length<16)no('value');const old=this.claims.find(c=>c.hash===hash);if(old)return{claim:this.claimInfo(old)};
  if(this.ev.issuePaused)no('paused');if(this.ev.ended)no('closed');if(!['special','pass'].includes(kind))no('value');int(size,1,200);reason=text(reason,200);if(!reason)no('reason');
  if(kind==='special'){const s=this.slot(slot);if(s.k!=='T'||s.start+HOUR<=this.now)no('slot')}
  // 作り直す時は、前のQRコードを使えなくする
  if(again){const p=this.claims.find(c=>c.hash===again);if(p?.state==='done')no('claimUsed');if(p?.state==='open'){p.state='void';this.touch(p)}}
  const c={hash,kind,size,slot:kind==='special'?slot:null,reason,by:who.name||who.role,at:this.now,expires:this.now+5*MIN,state:'open',i:this.claims.length};this.claims.push(c);this.touch(c);
  this.note(who,'claim','',`${kind==='pass'?'入場確約券':'個別発券整理券'} ${size}名`,reason);return{claim:this.claimInfo(c)};
 }
 claimState(who,{hash}){return{claim:this.claimInfo(this.claimOf(hash))}}
 claimVoid(who,{hash}){const c=this.claimOf(hash);if(c.state==='done')no('claimUsed');c.state='void';this.touch(c);this.note(who,'claimVoid');return{claim:this.claimInfo(c)}}
 claimView(who,{hash}){const c=this.claimOf(hash),t=this.held(who);return{claim:{...this.claimInfo(c),no:null,status:null},mine:!!(t&&c.ticket===t.id),busy:!!t&&LIVE.includes(t.status)}}
 redeem(who,{hash}){
  if(who.role!=='guest'||!who.id)no('role');const c=this.claimOf(hash),t=this.held(who);
  if(c.state==='done'){if(t&&c.ticket===t.id)return{ticket:this.mine(t),again:true};no('claimUsed')}
  if(c.state!=='open')no('claimVoid');if(this.now>=c.expires)no('claimOld');if(this.ev.issuePaused)no('paused');if(this.ev.ended)no('closed');
  if(t&&LIVE.includes(t.status))no('hold');// 有効な券を持つ端末は、先にスタッフが取り消す
  const n=this.make({session:who.id,kind:c.kind,size:c.size,slot:c.slot,status:'valid',reason:c.reason,by:c.by});c.state='done';c.ticket=n.id;this.touch(c);this.note({role:'guest',name:'来場者'},'redeem',n.no,'',`${n.size}名 ${c.reason}`);
  this.effects.claim=c.hash;return{ticket:this.mine(n)};
 }

 // ---------- 着券 ----------
 lookup(who,{qr,no:num}){
  const k=who.id,m=this.miss.get(k)||{n:0,t:0};if(this.now-m.t>MIN){m.n=0;m.t=this.now}if(m.n>=40)no('slow');
  const t=typeof qr==='string'?this.byQr.get(qr):typeof num==='string'&&/^\d{12}$/.test(num)?this.byNo.get(num):null;if(!t){m.n++;this.miss.set(k,m);no('unknown')}return t;
 }
 show(t){const s=t.slot&&this.slots.find(x=>x.id===t.slot);return{no:t.no,kind:t.kind,size:t.size,start:s?.start??null,end:s?s.start+HOUR:null,status:t.status,used:t.used||null,timing:t.timing||null}}
 usable(t){
  const e=this.ev;if(t.status==='used')no('used',{ticket:this.show(t)});if(e.admissionPaused)no('stopped',{ticket:this.show(t)});if(!['valid','won'].includes(t.status))no(t.status,{ticket:this.show(t)});
  const a=wall(e.date,0,e.tz),b=Math.max(wall(e.date,1440,e.tz),this.closeAt());if(e.ended||this.now<a||this.now>=b)no('day',{ticket:this.show(t)});
 }
 timing(t){
  if(!t.slot)return'pass';const s=this.slot(t.slot);if(this.now>=s.start+HOUR)return'late';if(this.now>=s.start)return'in';
  const step=STEP[s.k],n=s.k==='L'?this.ev.earlyL:this.ev.earlyT,o=this.openAt(),grid=o+Math.floor((this.now-o)/step)*step;return s.start<=grid+n*step?'early':'before';
 }
 use(who,t,timing,req){t.prev=t.status;t.status='used';t.used=this.now;t.timing=timing;t.req=req;t.usedBy=who.name||who.role;this.touch(t);this.note(who,'use',t.no,timing,t.size+'名');return{done:true,ticket:this.show(t)}}
 scan(who,a){
  const t=this.lookup(who,a),req=text(a.req,40);if(t.status==='used'&&req&&t.req===req)return{done:true,ticket:this.show(t),again:true};// 通信が切れて送り直した時
  this.usable(t);const timing=this.timing(t);if(timing!=='before')return this.use(who,t,timing,req);
  const token=this.token(16);this.ev.confirms=[...(this.ev.confirms||[]).filter(c=>c.until>this.now).slice(-20),{token,ticket:t.id,who:who.id,until:this.now+2*MIN}];this.touch('event');return{done:false,token,ticket:this.show(t)};
 }
 confirm(who,{token,req}){
  req=text(req,40);const c=(this.ev.confirms||[]).find(c=>c.token===token&&c.who===who.id);if(!c)no('confirmOld');const t=this.byId.get(c.ticket);if(t.status==='used'&&req&&t.req===req)return{done:true,ticket:this.show(t),again:true};
  if(c.until<=this.now)no('confirmOld');this.usable(t);return this.use(who,t,this.timing(t),req);
 }

 // ---------- 高度権限：検索と取消 ----------
 full(t){const d=this.draws[t.slot],r=d?.rows.find(r=>r.ticket===t.id);return{...this.show(t),prev:t.prev||null,issued:t.issued,canceled:t.canceled||null,cancelReason:t.cancelReason||'',reason:t.reason||'',by:t.by||'',usedBy:t.usedBy||'',draw:r?{at:d.at,win:r.win}:null,extra:t.kind==='special'||t.kind==='pass'}}
 find(who,a){const t=this.lookup(who,a);return{ticket:this.full(t),log:this.store.log({ticket:t.no,limit:50})}}
 cancel(who,a){
  const t=this.lookup(who,a);if(t.status==='canceled')return{ticket:this.full(t),log:this.store.log({ticket:t.no,limit:50}),again:true};if(t.status==='used')no('used',{ticket:this.full(t)});
  t.prev=t.status;t.status='canceled';t.canceled=this.now;t.cancelReason=text(a.reason,200);this.touch(t);this.note(who,'cancel',t.no,t.prev,t.cancelReason);this.flush();return{ticket:this.full(t),log:this.store.log({ticket:t.no,limit:50})};
 }
 log(who,{limit=200}){return{log:this.store.log({limit:int(limit,1,500)})}}

 // ---------- 高度権限：運用 ----------
 mode(who,{to,first}){
  const e=this.ev,from=e.mode;if(from===to&&to!=='timed')return{pub:this.pub()};if(e.locked)no('locked');if(e.ended)no('closed');
  if(!({direct:['wait'],wait:['direct','timed'],timed:['wait','lottery']}[from]||[]).includes(to))no('mode',{pub:this.pub()});
  if(to==='timed'){const s=this.slot(first);if(s.k!=='T'||s.off||s.start<=this.now)no('past');const b=e.first;e.first=s.start;if(!this.timed()){e.first=b;no('quota')}}
  if(to==='lottery'){if(!e.useLottery)no('nolottery');if(!this.lottery())no('none');e.locked=true}
  e.mode=to;this.touch('event');this.effects.all=true;this.note(who,'mode','',from,to);return{pub:this.pub()};
 }
 wait(who,{minutes}){const e=this.ev,b=e.wait;e.wait=int(minutes,0,999);if(b!==e.wait){this.touch('event');this.effects.all=true;this.note(who,'wait','',b+'分',e.wait+'分')}return{before:b}}
 pause(who,{issue,admission,reason}){const e=this.ev;for(const [k,v] of [['issuePaused',issue],['admissionPaused',admission]])if(typeof v==='boolean'&&e[k]!==v){e[k]=v;this.touch('event');this.effects.all=true;this.note(who,k,'',v?'':'停止中',(v?'停止 ':'再開 ')+text(reason,100))}}
 early(who,{timed,lottery}){const e=this.ev,before={timed:e.earlyT,lottery:e.earlyL};int(timed,0,60);int(lottery,0,20);if(timed!==e.earlyT||lottery!==e.earlyL){e.earlyT=timed;e.earlyL=lottery;this.touch('event');this.note(who,'early','',`整理券${before.timed} 当選券${before.lottery}`,`整理券${timed} 当選券${lottery}`)}return{before}}
 // 枠の人数。すでに出した人数より少なくしても、出した券は有効なまま
 quotas(who,{list,sure}){
  if(!Array.isArray(list)||!list.length||list.length>200)no('value');const set=list.map(([id,n])=>{const s=this.slot(id);if(s.k!=='T')no('slot');return[s,int(n,0,9999)]}),before=set.map(([s])=>[s.id,s.quota]);
  for(const [s,n] of set)s.quota=n;
  if(this.ev.mode==='timed'&&!this.timed()&&!sure){for(const [id,n] of before)this.slot(id).quota=n;no('soldout')}// 全部なくなると抽選へ移って戻れないので、先に確かめる
  const ch=before.filter(([id,n])=>this.slot(id).quota!==n);if(ch.length){this.touch('slots');this.note(who,'quotas','',ch.length+'枠',ch.slice(0,6).map(([id,n])=>`${this.clockText(this.slot(id).start)} ${n}→${this.slot(id).quota}`).join('、')+(ch.length>6?' ほか':''));this.effects.all=true;if(this.ev.mode==='timed')this.toLottery()}return{before};
 }
 clockText(t){return new Intl.DateTimeFormat('ja-JP',{timeZone:this.ev.tz,hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(t)}
 span(open,close){int(open,0,1430);int(close,10,2870);if(open%10||close%10)no('value');if(close<=open)close+=1440;if(close-open<60||close-open>1440)no('value');return[open,close]}
 hours(who,{open,close}){const e=this.ev,before={open:e.open,close:e.close};[open,close]=this.span(open,close);if(open!==e.open||close!==e.close){e.open=open;e.close=close;this.touch('event');this.makeSlots();this.effects.all=true;this.note(who,'hours','',`${before.open/60}時〜${before.close/60}時`,`${open/60}時〜${close/60}時`)}return{before}}
 target(who,{slot,target}){
  const s=this.slot(slot);if(s.k!=='L')no('slot');if(this.now>=s.start-LOTTERY.target)no('late');const t=target==null?null:target.all===true?{all:true}:{n:int(target.n,0,9999)},w=x=>x?x.all?'全員当選':x.n+'名まで':'未登録',b=s.target;
  s.target=t;this.touch('slots');this.note(who,'target',this.clockText(s.start),w(b),w(t));return{before:b};
 }

 // ---------- 端末 ----------
 join(who,{hash,name}){
  if(!who.id)no('role');const d=this.devices.find(d=>d.id===who.id);if(d)return{device:this.dev(d)};if(!hash||hash!==this.ev.joinHash)no('join');if(this.devices.length>=40)no('full');
  let code;do code=String(this.pick(10000)).padStart(4,'0');while(this.devices.some(d=>d.code===code));
  const n={id:who.id,code,name:text(name,30)||'端末',role:null,at:this.now};this.devices.push(n);this.touch('devices');this.effects.devices=true;return{device:this.dev(n)};
 }
 dev(d){return{code:d.code,name:d.name,role:d.role,at:d.at}}
 // 高度権限の端末が許せるのは「着券」だけ。高度権限を渡せるのはPCだけ
 approve(who,{code,role,name}){
  const d=this.devices.find(d=>d.code===code)||no('device');if(!['staff','high'].includes(role))no('value');if(who.role!=='admin'&&(role==='high'||d.role==='high'))no('role');
  const b=d.role;d.role=role;if(name!=null)d.name=text(name,30)||d.name;this.touch('devices');this.effects.devices=true;this.note(who,'device',d.name,b||'待ち',role);
 }
 revoke(who,{code}){const i=this.devices.findIndex(d=>d.code===code);if(i<0)return;const d=this.devices[i];if(who.role!=='admin'&&d.role==='high')no('role');this.devices.splice(i,1);this.touch('devices');this.effects.devices=true;this.effects.revoked=d.id;this.note(who,'device',d.name,d.role||'待ち','外した')}
 joinKey(who,{hash}){if(typeof hash!=='string'||hash.length<16)no('value');this.ev.joinHash=hash;this.touch('event');this.note(who,'joinKey')}

 // ---------- PC：イベントの設定 ----------
 setup(who,a){const fresh=!this.ev;try{return this.change(who,a,fresh)}catch(e){if(fresh)this.ev=null;throw e}}
 change(who,a,fresh){
  if(fresh){this.ev={id:text(a.id,20),name:'',sub:'',date:dayOf(this.now,'Asia/Tokyo'),tz:'Asia/Tokyo',open:540,close:1080,mode:'direct',locked:false,issuePaused:false,admissionPaused:false,wait:0,first:null,earlyT:0,earlyL:0,maxGroup:10,useLottery:true,showIssued:false,ended:false,brand:{colors:['#ff4f9a','#ff9a3d','#5b7bff'],image:null,logo:null,flower:true},confirms:[]}}
  const e=this.ev,before=JSON.stringify([e.name,e.sub,e.date,e.tz,e.maxGroup,e.useLottery]);
  const next={};
  if(a.date!=null&&a.date!==e.date){if(!/^\d{4}-\d\d-\d\d$/.test(a.date)||isNaN(Date.parse(a.date)))no('value');if(this.tickets.length)no('hasTickets');next.date=a.date}
  if(a.tz!=null&&a.tz!==e.tz){try{new Intl.DateTimeFormat('en',{timeZone:a.tz})}catch{no('value')}if(this.tickets.length)no('hasTickets');next.tz=a.tz}
  if(a.name!=null)next.name=text(a.name,60)||'無題のイベント';if(a.sub!=null)next.sub=text(a.sub,80);if(a.maxGroup!=null)next.maxGroup=int(a.maxGroup,1,100);
  for(const k of ['useLottery','showIssued'])if(a[k]!=null)next[k]=!!a[k];if(a.open!=null)[next.open,next.close]=this.span(a.open,a.close);
  if(a.brand){const b=a.brand,c=b.colors??e.brand.colors;if(!Array.isArray(c)||c.length!==3||!c.every(x=>/^#[0-9a-f]{6}$/i.test(x)))no('value');const pic=v=>v===undefined?undefined:v===null?null:typeof v==='string'&&v.length<400?v:no('value');const im=pic(b.image),lo=pic(b.logo);next.brand={colors:c,image:im===undefined?e.brand.image:im,logo:lo===undefined?e.brand.logo:lo,flower:b.flower??e.brand.flower}}
  Object.assign(e,next);this.touch('event');if(fresh||next.date||next.tz||next.open!=null)this.makeSlots();
  if(fresh&&Array.isArray(a.quotas)){const q=new Map(a.quotas);for(const s of this.slots)if(s.k==='T'){const n=q.get((s.start-this.openAt())/MIN);if(Number.isInteger(n)&&n>=0&&n<=9999)s.quota=n}}
  if(fresh){for(const k of ['earlyT','earlyL'])if(Number.isInteger(a[k])&&a[k]>=0&&a[k]<=20)e[k]=a[k]}
  this.effects.all=true;this.note(who,fresh?'create':'setup','',fresh?'':before,JSON.stringify([e.name,e.sub,e.date,e.tz,e.maxGroup,e.useLottery]));return{pub:this.pub()};
 }
 end(who,{ended}){const e=this.ev;if(e.ended!==!!ended){e.ended=!!ended;this.touch('event');this.effects.all=true;this.note(who,'end','','',ended?'終了':'終了を取り消し')}}
 dump(){return{tickets:this.tickets.map(t=>this.full(t)),log:this.store.log({limit:100000})}}
 // 次の日のイベントを作る時に写す設定（券・履歴・端末は写さない）
 copy(){const e=this.ev,o=this.openAt();return{name:e.name,sub:e.sub,tz:e.tz,open:e.open,close:e.close,maxGroup:e.maxGroup,useLottery:e.useLottery,showIssued:e.showIssued,brand:{...e.brand},earlyT:e.earlyT,earlyL:e.earlyL,quotas:this.slots.filter(s=>s.k==='T'&&!s.off).map(s=>[(s.start-o)/MIN,s.quota])}}

 // ---------- スタッフの画面に出すもの（権限ごと） ----------
 desk(who){
  const e=this.ev,head={pub:this.pub(),role:who.role,me:who.name||''};if(RANK[who.role]<2)return head;
  const sum={normal:0,special:0,unused:0,admitted:0,groups:0,entry:0,canceled:0,lost:0},by={};
  for(const t of this.tickets){const b=by[t.slot]||={used:0,live:0,extra:0,groups:0,people:0};if(t.kind==='timed')sum.normal+=t.size;if(t.kind==='special'||t.kind==='pass'){sum.special+=t.size;b.extra+=t.size}if(t.kind==='lottery'){sum.groups++;sum.entry+=t.size}
   if(t.status==='valid'||t.status==='won'){sum.unused+=t.size;b.live+=t.size}if(t.status==='used'){sum.admitted+=t.size;b.used+=t.size}if(t.status==='canceled')sum.canceled+=t.size;if(t.status==='lost')sum.lost+=t.size;if(t.status==='waiting'){b.groups++;b.people+=t.size}}
  return{...head,sum,first:e.first,locked:e.locked,useLottery:e.useLottery,earlyT:e.earlyT,earlyL:e.earlyL,open:e.open,close:e.close,ended:e.ended,
   slots:this.slots.map(s=>{const b=by[s.id]||{};return s.k==='T'?{id:s.id,k:'T',start:s.start,quota:s.quota,issued:s.issued,extra:b.extra||0,live:b.live||0,used:b.used||0,off:s.off}:{id:s.id,k:'L',start:s.start,target:s.target,groups:b.groups||0,people:b.people||0,used:b.used||0,live:b.live||0,off:s.off,draw:this.draws[s.id]?(({rows,...d})=>d)(this.draws[s.id]):null}}),
   devices:this.devices.map(d=>this.dev(d)),claims:this.claims.slice(-12).reverse().map(c=>({...this.claimInfo(c),reason:c.reason,at:c.at,by:c.by}))};
 }
}
