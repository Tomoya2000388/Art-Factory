// 整理券システムのサーバー（Cloudflare Workers）。画面のファイルは静的に配り、ここには /api/ だけが来る。
// 券・枠・抽選・履歴の正本は、イベントごとに1つの EventRoom。判定は site/ の engine.js（練習モードと同じもの）。
//   POST /api/login                PCの管理画面に入る（鍵 ADMIN_KEY。中継点のURLの「#」から後ろ）
//   POST /api/relay                入っているPCに、鍵をもう一度渡す（中継点のURLを写すため）
//   GET・POST・DELETE /api/events  イベントの一覧・作成・削除（PCだけ）。GET ?backup=番号 はファイルに保存する中身、POST {restore} はそれを読み込む
//   POST /api/e/番号/操作           操作。どの権限で来たかは Cookie で決まる（x-as は、どの Cookie を使うかだけ）
//   GET  /api/e/番号/live           変化の知らせ（WebSocket）
//   PUT・GET /api/e/番号/image/…    見出しの絵とロゴ
import {DurableObject} from 'cloudflare:workers';
import {Engine} from '../../../site/Production_Tools/works/No.P-0006_ExhibitionQueueManager/engine.js';
import {Hub} from '../../../site/Production_Tools/works/No.P-0006_ExhibitionQueueManager/hub.js';

const DAY=86400,enc=new TextEncoder,IMG=1.5*1024*1024;
const json=(o,status=200,h={})=>Response.json(o,{status,headers:{'cache-control':'no-store','x-content-type-options':'nosniff',...h}});
const hex=b=>[...new Uint8Array(b)].map(v=>v.toString(16).padStart(2,'0')).join('');
const sha=async s=>hex(await crypto.subtle.digest('SHA-256',enc.encode(s)));
const same=async(a,b)=>{const [x,y]=await Promise.all([a,b].map(s=>crypto.subtle.digest('SHA-256',enc.encode(s))));return crypto.subtle.timingSafeEqual(x,y)};
const mac=async(key,s)=>hex(await crypto.subtle.sign('HMAC',await crypto.subtle.importKey('raw',enc.encode(key),{name:'HMAC',hash:'SHA-256'},false,['sign']),enc.encode(s)));
const random=()=>{const b=crypto.getRandomValues(new Uint8Array(24));return btoa(String.fromCharCode(...b)).replace(/\+/g,'-').replace(/\//g,'_')};
const jar=req=>Object.fromEntries((req.headers.get('cookie')||'').split(';').map(s=>s.trim().split('=')).filter(x=>x.length>1).map(([k,...v])=>[k,v.join('=')]));
const KEY=/^[A-Za-z0-9_-]{32}$/;
const bake=(req,name,value,path,age)=>`${name}=${value}; Path=${path}; Max-Age=${age}; HttpOnly; SameSite=Strict${new URL(req.url).protocol==='https:'?'; Secure':''}`;
async function isAdmin(req,env){const [until,sign]=(jar(req).afq_admin||'').split('.');return !!env.ADMIN_KEY&&+until>Date.now()&&await same(sign||'',await mac(env.ADMIN_KEY,'admin.'+until))}

export default{
 async fetch(req,env){
  const u=new URL(req.url),p=u.pathname.split('/').slice(2);if(!u.pathname.startsWith('/api/'))return new Response('Not found',{status:404});
  // ほかのサイトからの操作を断る
  const origin=req.headers.get('origin');if((req.method!=='GET'||req.headers.get('upgrade'))&&origin!==u.origin)return json({ok:false,code:'origin'},403);
  try{
   if(p[0]==='login'&&req.method==='POST'){
    const {key=''}=await req.json(),book=env.BOOK.getByName('book');if(!env.ADMIN_KEY||env.ADMIN_KEY.length<20)return json({ok:false,code:'nokey'},503);
    if(!await book.allow())return json({ok:false,code:'slow'},429);if(typeof key!=='string'||!await same(key,env.ADMIN_KEY)){await book.failed();return json({ok:false,code:'key'},403)}
    const until=Date.now()+30*DAY*1000;return json({ok:true},200,{'set-cookie':bake(req,'afq_admin',`${until}.${await mac(env.ADMIN_KEY,'admin.'+until)}`,'/api',30*DAY)});
   }
   if(p[0]==='relay'&&req.method==='POST')return await isAdmin(req,env)?json({ok:true,key:env.ADMIN_KEY}):json({ok:false,code:'role'},403);
   if(p[0]==='logout')return json({ok:true},200,{'set-cookie':bake(req,'afq_admin','','/api',0)});
   if(p[0]==='events'){
    if(!await isAdmin(req,env))return json({ok:false,code:'role'},403);const book=env.BOOK.getByName('book');
    const backup=u.searchParams.get('backup');if(req.method==='GET'&&backup){if(!await book.has(backup))return json({ok:false,code:'event'});return json({ok:true,backup:await env.EVENT.getByName(backup).backup()})}
    if(req.method==='GET')return json({ok:true,now:Date.now(),events:await book.list()});
    if(+(req.headers.get('content-length')||0)>25e6)return json({ok:false,code:'big'},413);const a=await req.json();
    if(req.method==='POST'){
     let id=Array.from(crypto.getRandomValues(new Uint8Array(8)),b=>'abcdefghjkmnpqrstuvwxyz23456789'[b%31]).join(''),old=a.restore?.id;
     // 消したイベントは同じ番号で戻すので、配ったQRコードやURLがそのまま使える。まだあるイベントなら、別の番号の控えになる
     if(a.restore){if(/^[a-z0-9]{8}$/.test(old||'')&&!await book.has(old))id=old;const r=await env.EVENT.getByName(id).restore(a.restore,id);if(r.ok)await book.put(id);return json({...r,id,same:id===old})}
     const base=a.from?await env.EVENT.getByName(String(a.from)).copy():{};
     const r=await env.EVENT.getByName(id).create({...base,name:a.name??base.name,date:a.date,practice:a.practice===true,id});if(r.ok)await book.put(id);return json({...r,id});
    }
    if(req.method==='DELETE'){if(!await book.has(a.id))return json({ok:false,code:'event'});await env.EVENT.getByName(a.id).erase();await book.drop(a.id);return json({ok:true})}
   }
   if(p[0]==='e'&&/^[a-z0-9]{8}$/.test(p[1]||''))return await env.EVENT.getByName(p[1]).fetch(req);
   return json({ok:false,code:'path'},404);
  }catch(e){if(e instanceof SyntaxError)return json({ok:false,code:'value'},400);console.error(e.stack||e);return json({ok:false,code:'server'},500)}
 }
};

// イベントの一覧と、鍵の試しすぎ止め
export class Book extends DurableObject{
 constructor(ctx,env){super(ctx,env);this.fails=[];ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS events(id TEXT PRIMARY KEY, at INTEGER)')}
 allow(){const t=Date.now();this.fails=this.fails.filter(x=>t-x<60000);return this.fails.length<10}
 failed(){this.fails.push(Date.now())}
 ids(){return this.ctx.storage.sql.exec('SELECT id FROM events ORDER BY at DESC LIMIT 200').toArray().map(r=>r.id)}
 has(id){return this.ids().includes(id)}put(id){this.ctx.storage.sql.exec('INSERT OR REPLACE INTO events VALUES(?,?)',id,Date.now())}drop(id){this.ctx.storage.sql.exec('DELETE FROM events WHERE id=?',id)}
 async list(){return(await Promise.all(this.ids().map(async id=>{try{return await this.env.EVENT.getByName(id).card()}catch{return null}}))).filter(Boolean)}
}

export class EventRoom extends DurableObject{
 constructor(ctx,env){
  super(ctx,env);const sql=ctx.storage.sql;this.sql=sql;this.tables();
  const store={
   load:()=>sql.exec('SELECT k,v FROM docs').toArray().map(r=>[r.k,JSON.parse(r.v)]),
   commit:(changes,audit)=>ctx.storage.transactionSync(()=>{for(const [k,v] of changes)sql.exec('INSERT OR REPLACE INTO docs VALUES(?,?)',k,JSON.stringify(v));for(const a of audit)sql.exec('INSERT INTO audit(at,who,role,action,target,before,after) VALUES(?,?,?,?,?,?,?)',a.at,a.who,a.role,a.action,a.target,a.before,a.after)}),
   log:({ticket,limit})=>sql.exec(`SELECT at,who,role,action,target,before,after FROM audit ${ticket?'WHERE target=?':''} ORDER BY id DESC LIMIT ?`,...(ticket?[ticket,limit]:[limit])).toArray()
  };
  // 時計のずれ。練習用のイベントだけが持つ（試験の時は TEST_CLOCK で動かす。試験の .dev.vars にだけ書き、本番には入れない）
  this.gap=+(ctx.storage.kv.get('gap')||0);this.e=new Engine(store,{now:()=>Date.now()+this.gap});this.hub=new Hub(this.e,()=>this.links(),{later:f=>this.later(f)});ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping','pong'));
 }
 tables(){this.sql.exec('CREATE TABLE IF NOT EXISTS docs(k TEXT PRIMARY KEY, v TEXT) WITHOUT ROWID');this.sql.exec("CREATE TABLE IF NOT EXISTS audit(id INTEGER PRIMARY KEY, at INTEGER, who TEXT, role TEXT, action TEXT, target TEXT, before TEXT, after TEXT)");this.sql.exec("CREATE INDEX IF NOT EXISTS audit_target ON audit(target) WHERE target<>''");this.sql.exec('CREATE TABLE IF NOT EXISTS images(name TEXT PRIMARY KEY, type TEXT, data BLOB)')}
 links(){return this.ctx.getWebSockets().filter(w=>w.readyState===1).map(w=>({...w.deserializeAttachment(),send:o=>{try{w.send(JSON.stringify(o))}catch{}}}))}
 // スタッフの画面への知らせは、1秒に1回まで
 later(f){if(this.timer){this.again=true;return}f();this.timer=setTimeout(()=>{this.timer=null;if(this.again){this.again=false;this.later(f)}},1000)}
 // 次に自動で起きること（抽選の確定など）の時刻に起こしてもらう。少し遅れても、次に誰かが来た時にも確かめる
 async plan(){const t=this.e.ev?this.e.wake():null,at=t&&Math.max(t-this.gap,Date.now()+500);if(at!==this.planned){this.planned=at;if(at)await this.ctx.storage.setAlarm(at);else await this.ctx.storage.deleteAlarm()}}
 async alarm(){this.planned=undefined;this.hub.tick();await this.plan()}
 async create(a){const r=this.e.handle({role:'admin',name:'PC'},'setup',a);if(r.ok&&a.practice)this.rewind();await this.plan();return r}
 // 練習：時計を、開始の10分前に合わせる
 rewind(){this.shift(this.e.openAt()-600000-Date.now())}
 shift(gap){this.gap=gap;this.ctx.storage.kv.put('gap',gap);this.planned=undefined}
 copy(){const {brand,...c}=this.e.copy();return{...c,brand:{...brand,image:null,logo:null}}}
 card(){const e=this.e;if(!e.ev)return null;e.tick();return{id:e.ev.id,name:e.ev.name,date:e.ev.date,mode:e.ev.mode,phase:e.pub().phase,ended:e.ev.ended,practice:!!e.ev.practice,tickets:e.tickets.length}}
 // ファイルに保存する中身。端末の登録と発行中のQRは入れない（戻した後に登録し直す）
 backup(){
  const b64=d=>{const b=new Uint8Array(d);let s='';for(let i=0;i<b.length;i+=32768)s+=String.fromCharCode(...b.subarray(i,i+32768));return btoa(s)};
  const docs=this.sql.exec('SELECT k,v FROM docs').toArray().filter(r=>r.k!=='devices').map(r=>{const v=JSON.parse(r.v);return[r.k,r.k==='event'?{...v,joins:[],downs:[],confirms:[]}:v]});
  return{format:'afq-backup',version:1,id:this.e.ev.id,name:this.e.ev.name,date:this.e.ev.date,savedAt:Date.now(),gap:this.gap,docs,audit:this.sql.exec('SELECT at,who,role,action,target,before,after FROM audit ORDER BY id').toArray(),images:this.sql.exec('SELECT name,type,data FROM images').toArray().map(i=>({...i,data:b64(i.data)}))};
 }
 async restore(b,id){
  const s=(v,n=400)=>typeof v==='string'&&v.length<=n,types=['image/png','image/jpeg','image/webp'];
  if(this.e.ev||b?.format!=='afq-backup'||b.version!==1||!Array.isArray(b.docs)||!Array.isArray(b.audit)||!Array.isArray(b.images))return{ok:false,code:'file'};
  const docs=new Map(b.docs),ev=docs.get('event');if(!ev||!s(ev.name)||!/^\d{4}-\d\d-\d\d$/.test(ev.date)||![...docs.keys()].every(k=>/^(event|slots|t:\d+|c:\d+|draw:L\d+)$/.test(k))||!b.images.every(i=>/^(header|logo)-[a-z0-9]+$/.test(i.name)&&types.includes(i.type)))return{ok:false,code:'file'};
  try{
   docs.set('event',{...ev,id,joins:[],downs:[],confirms:[]});
   this.ctx.storage.transactionSync(()=>{
    for(const [k,v] of docs)this.sql.exec('INSERT INTO docs VALUES(?,?)',k,JSON.stringify(v));
    for(const a of b.audit)this.sql.exec('INSERT INTO audit(at,who,role,action,target,before,after) VALUES(?,?,?,?,?,?,?)',+a.at||0,...['who','role','action','target','before','after'].map(k=>String(a[k]??'').slice(0,2000)));
    for(const i of b.images)this.sql.exec('INSERT INTO images VALUES(?,?,?)',i.name,i.type,Uint8Array.from(atob(i.data),c=>c.charCodeAt(0)).buffer);
   });
   if(ev.practice&&Number.isFinite(b.gap))this.shift(b.gap);this.e.read();this.e.tick();this.e.desk({role:'admin'});this.hub.seen=this.hub.sight();await this.plan();return{ok:true};
  }catch(e){console.error(e.stack||e);await this.erase();return{ok:false,code:'file'}}
 }
 async erase(){for(const w of this.ctx.getWebSockets())w.close(4010,'erased');await this.ctx.storage.deleteAlarm();await this.ctx.storage.deleteAll();this.gap=0;this.tables();this.e.read()}

 async fetch(req){
  const u=new URL(req.url),[,,,id,op,name]=u.pathname.split('/');if(!this.e.ev||this.e.ev.id!==id)return json({ok:false,code:'event'},404);
  if(op==='image'&&req.method==='GET'){const r=this.sql.exec('SELECT type,data FROM images WHERE name=?',name||'').toArray()[0];return r?new Response(r.data,{headers:{'content-type':r.type,'cache-control':'public, max-age=31536000, immutable','x-content-type-options':'nosniff','content-security-policy':"default-src 'none'"}}):new Response('',{status:404})}
  const live=op==='live',as=live?u.searchParams.get('as'):req.headers.get('x-as');if(!['guest','device','admin'].includes(as))return json({ok:false,code:'role'},403);
  // 誰から来たか。鍵は Cookie にだけ入れ、ここから先はハッシュだけを使う
  let link={role:as},cookie;
  if(as==='admin'){if(!await isAdmin(req,this.env))return json({ok:false,code:'role'},403);link.id='admin'}
  else{const c=(as==='guest'?'afq_g_':'afq_d_')+id;let key=jar(req)[c];if(!KEY.test(key||'')){if(live)return json({ok:false,code:'role'},403);key=random();cookie=bake(req,c,key,'/api/e/'+id,(as==='guest'?30:90)*DAY)}link.id=await sha(key)}
  if(live){if(req.headers.get('upgrade')!=='websocket')return json({ok:false,code:'value'},426);const {0:client,1:server}=new WebSocketPair;this.ctx.acceptWebSocket(server);server.serializeAttachment(link);this.e.tick();this.hub.hello({...link,send:o=>server.send(JSON.stringify(o))});this.hub.push();return new Response(null,{status:101,webSocket:client})}
  if(op==='image'){if(req.method!=='PUT'||as!=='admin')return json({ok:false,code:'role'},403);return this.picture(req,name)}
  if(req.method!=='POST')return json({ok:false,code:'path'},405);if(+(req.headers.get('content-length')||0)>100000)return json({ok:false,code:'value'},413);
  const a=await req.json();if(op==='testclock'&&this.env.TEST_CLOCK==='on'){this.shift(a.at-Date.now());if(!a.quiet)this.hub.tick();await this.plan();return json({ok:true})}if(!a||typeof a!=='object')return json({ok:false,code:'value'},400);delete a.hash;
  // 練習用のイベントだけ：時刻を進める（PCと高度権限）
  if(op==='skip'){const w=this.hub.who(link);if(!this.e.ev.practice||!['admin','high'].includes(w.role))return json({ok:false,code:'role'});if(![10,60].includes(a.minutes))return json({ok:false,code:'value'});this.shift(this.gap+a.minutes*60000);this.hub.tick();this.hub.all();await this.plan();return json({ok:true})}
  // 合言葉（引換・端末の登録）は、ハッシュにしてから判定へ渡す
  if(typeof a.secret==='string'){a.hash=await sha(a.secret);delete a.secret}if(typeof a.again==='string')a.again=await sha(a.again);
  if(op==='setup'){delete a.id;delete a.quotas}
  const r=this.hub.run(link,op,a);if(op==='restart'&&r.ok){this.rewind();this.hub.tick();this.hub.all()}await this.plan();return json(r,200,cookie?{'set-cookie':cookie}:{});
 }
 async picture(req,kind){
  if(!['header','logo'].includes(kind))return json({ok:false,code:'value'},400);const b=new Uint8Array(await req.arrayBuffer());if(!b.length||b.length>IMG)return json({ok:false,code:'big'},413);
  const s=String.fromCharCode(...b.slice(0,12)),type=s.startsWith('\x89PNG')?'image/png':s.startsWith('\xff\xd8\xff')?'image/jpeg':s.startsWith('RIFF')&&s.endsWith('WEBP')?'image/webp':null;if(!type)return json({ok:false,code:'format'},415);
  const n=kind+'-'+Date.now().toString(36);this.ctx.storage.transactionSync(()=>{this.sql.exec('DELETE FROM images WHERE name LIKE ?',kind+'-%');this.sql.exec('INSERT INTO images VALUES(?,?,?)',n,type,b.buffer)});return json({ok:true,name:n});
 }
 webSocketMessage(){}
 webSocketClose(w,code){try{w.close(code===1005||code===1006?1000:code)}catch{}}
}
