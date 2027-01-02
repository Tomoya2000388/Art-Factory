// 本物のサーバー（wrangler dev）と、本物の画面での通し試験。
//   準備：docs/Production_Tools/No.P-0006_worker で .dev.vars に ADMIN_KEY="test-key-for-local-only-0123" と TEST_CLOCK="on" を書き、npx wrangler dev --port 8799
//   DEPS=<playwright-core を入れたフォルダ> CHROME=<Chromeの場所> OUT=<画像の出力先> node tests/No.P-0006_ExhibitionQueueManager/server.mjs
import {createRequire} from 'node:module';import {execFileSync} from 'node:child_process';import {writeFileSync} from 'node:fs';import assert from 'node:assert/strict';
import {wall} from '../../site/Production_Tools/works/No.P-0006_ExhibitionQueueManager/engine.js';
const {chromium}=createRequire(process.env.DEPS+'/')('playwright-core'),B='http://localhost:8799',OUT=process.env.OUT,DAY='2027-05-03',at=(h,m=0,s=0)=>wall(DAY,h*60+m,'Asia/Tokyo')+s*1000;
let n=0;const ok=(name,v=true)=>{assert.ok(v,name);console.log(`ok ${++n} ${name}`)};
// ブラウザ1つ分のつなぎ（Cookie を持つ）
class Client{constructor(as){this.as=as;this.jar={}}async call(path,{body={},method='POST',origin=B,as=this.as,raw}={}){const r=await fetch(B+'/api/'+path,{method,headers:{origin,'content-type':'application/json',...(as?{'x-as':as}:{}),cookie:Object.entries(this.jar).map(x=>x.join('=')).join('; ')},body:method==='GET'?undefined:raw??JSON.stringify(body)});for(const c of r.headers.getSetCookie()){const [k,v]=c.split(';')[0].split(/=(.*)/);this.jar[k]=v}return{status:r.status,...await r.json().catch(()=>({}))}}}
const pc=new Client('admin');
ok('合言葉が違うと入れない',(await pc.call('login',{body:{key:'x'}})).code==='key');ok('入る前は一覧を見られない',(await pc.call('events',{method:'GET'})).code==='role');ok('合言葉で入る',(await pc.call('login',{body:{key:'test-key-for-local-only-0123'}})).ok);ok('ほかのサイトからの操作は断る',(await pc.call('events',{body:{name:'x'},origin:'https://evil.example'})).code==='origin');
const made=await pc.call('events',{body:{name:'Living Ocean',date:DAY}}),id=made.id;ok('イベントを作る',made.ok);const E=(c,op,body,o)=>c.call(`e/${id}/${op}`,{body,...o}),clock=(t,o)=>E(pc,'testclock',{at:t,...o});await clock(at(8,40));
const T=(h,m)=>'T'+at(h,m),L=(h,m)=>'L'+at(h,m);
// 権限
const g=()=>new Client('guest'),a=g(),b=g();ok('来場者の案内',(await E(a,'state')).pub.mode==='direct');ok('T28 来場者は取消できない',(await E(a,'cancel',{no:'1'})).code==='role');ok('T28 PCのふりはできない',(await E(a,'mode',{to:'wait'},{as:'admin'})).code==='role');const tab=new Client('device');ok('登録していない端末は着券できない',(await E(tab,'scan',{no:'000000000000'})).code==='role');
const key='j'.repeat(22);await E(pc,'joinKey',{secret:key});const dev=(await E(tab,'join',{secret:key,name:'iPad'})).device;ok('登録すると4桁の番号が出る',/^\d{4}$/.test(dev.code));ok('許可の前は使えない',(await E(tab,'scan',{no:'000000000000'})).code==='role');await E(pc,'approve',{code:dev.code,role:'staff'});ok('許可すると使える',(await E(tab,'scan',{no:'000000000000'})).code==='unknown');ok('着券の端末は検索できない',(await E(tab,'find',{no:'000000000000'})).code==='role');
// T04 T25 T21：本当に同時に送る
await E(pc,'quotas',{list:[[T(9),4],[T(9,10),300]]});await E(pc,'mode',{to:'wait'});await E(pc,'mode',{to:'timed',first:T(9)});
const many=Array.from({length:40},g);await Promise.all(many.map(c=>E(c,'state')));const r=await Promise.all(many.map(c=>E(c,'issue',{size:4,slot:T(9)})));ok('T04 40台が同時でも、最後の4名は1組だけ',r.filter(x=>x.ok).length===1&&r.filter(x=>x.code==='moved').length===39);
const w=many[r.findIndex(x=>x.ok)],wt=r.find(x=>x.ok).ticket,again=await Promise.all(Array.from({length:6},()=>E(w,'issue',{size:4,slot:T(9)})));ok('T05 連打しても同じ券',again.every(x=>x.ticket.no===wt.no));
const s='c'.repeat(22);await E(pc,'claim',{kind:'pass',size:2,reason:'試験',secret:s});await Promise.all([E(a,'state'),E(b,'state')]);const c2=await Promise.all([a,b].map(c=>E(c,'redeem',{secret:s})));ok('T25 引換は1台だけ',c2.filter(x=>x.ok).length===1);
await clock(at(9,5));const tab2=new Client('device'),d2=(await E(tab2,'join',{secret:key})).device;await E(pc,'approve',{code:d2.code,role:'high'});const two=await Promise.all([E(tab,'scan',{qr:wt.qr,req:'r1'}),E(tab2,'scan',{qr:wt.qr,req:'r2'})]);ok('T21 2台で同時に読んでも1回',two.filter(x=>x.done).length===1&&two.filter(x=>x.code==='used').length===1);
ok('高度権限は、高度権限を渡せない',(await E(tab2,'approve',{code:dev.code,role:'high'})).code==='role');
// 別のイベント
const ev2=(await pc.call('events',{body:{from:id,date:'2027-05-04'}})).id,o=await pc.call(`e/${ev2}/find`,{body:{no:wt.no}});ok('T31 別のイベントからは見えない',o.code==='unknown');const copied=await pc.call(`e/${ev2}/desk`);ok('設定と人数を次の日へ写せる',copied.pub.name==='Living Ocean'&&copied.slots[1].quota===300&&copied.slots[1].issued===0);await pc.call('events',{method:'DELETE',body:{id:ev2}});ok('消したイベントは開けない',(await pc.call(`e/${ev2}/desk`)).status===404);
ok('画像でないものは断る',(await pc.call(`e/${id}/image/header`,{method:'PUT',raw:'<svg onload=1>'})).code==='format');

// ---------- 本物の画面 ----------
const br=await chromium.launch({executablePath:process.env.CHROME}),errs=[],ctx=async(vw,vh,o={})=>{const c=await br.newContext({viewport:{width:vw,height:vh},locale:'ja-JP',...o}),p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>/Content Security|Refused/.test(m.text())&&errs.push(m.text()));return p};
const shot=(p,x)=>OUT&&p.screenshot({path:`${OUT}/${x}.png`});
const adm=await ctx(1440,900);await adm.goto(B+'/admin');await adm.locator('input').fill('test-key-for-local-only-0123');await adm.getByRole('button',{name:'入る'}).click();await adm.locator('.evgo').first().waitFor();await shot(adm,'s-list');await adm.locator('.evgo').first().click();await adm.locator('.steps').waitFor();await adm.locator('#nav button').filter({hasText:'イベント'}).click();await adm.waitForTimeout(2500);await shot(adm,'s-event');ok('PCの画面が開く');
const ph=await ctx(390,844,{hasTouch:true,isMobile:true});await ph.goto(`${B}/guest?e=${id}`);await ph.locator('.go').click();await ph.locator('.time').waitFor();await ph.locator('.go').click();await ph.locator('.slab').waitFor();const no=(await ph.locator('.no').innerText()).replace(/\D/g,'');ok('スマホで券を受け取る',no.length===12);await ph.reload();await ph.locator('.slab').waitFor();ok('T33 開き直しても同じ券',(await ph.locator('.no').innerText()).replace(/\D/g,'')===no);
// 本物のカメラの代わりに、スマホの画面を写した映像を見せる
await ph.waitForTimeout(1500);await ph.screenshot({path:'/tmp/afq-phone.png'});execFileSync('ffmpeg',['-v','error','-y','-loop','1','-i','/tmp/afq-phone.png','-vf','crop=390:250:0:594,rotate=0.12:fillcolor=gray,scale=900:-2,pad=1280:960:(ow-iw)/2:(oh-ih)/2:gray,format=yuv420p','-frames:v','20','/tmp/afq-cam.y4m']);
await clock(at(9,10));const br2=await chromium.launch({executablePath:process.env.CHROME,args:['--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream','--use-file-for-fake-video-capture=/tmp/afq-cam.y4m']});const c3=await br2.newContext({viewport:{width:1180,height:820},locale:'ja-JP',permissions:['camera']});await c3.addCookies(Object.entries(tab.jar).map(([name,value])=>({name,value,domain:'localhost',path:'/api/e/'+id,httpOnly:true,sameSite:'Strict'})));const t=await c3.newPage();t.on('pageerror',e=>errs.push(e.message));t.on('console',m=>/Content Security|Refused/.test(m.text())&&errs.push(m.text()));
await t.goto(`${B}/staff?e=${id}`);await t.locator('.result.ok').waitFor({timeout:15000});ok('カメラで読んで、すぐ着券（jsQR）',(await t.locator('.result').innerText()).includes('着券しました'));await shot(t,'s-scan');await ph.getByText('ようこそ').waitFor({timeout:4000});ok('スマホの画面が、その場で変わる');await shot(ph,'s-welcome');await t.waitForTimeout(3000);ok('写したままでも、もう一度は読まない',await t.locator('.result.ok').count()===1);await br2.close();
// 抽選：アラームだけで結果が出るか
const lo=await ctx(390,844,{hasTouch:true,isMobile:true});await clock(at(13,40));await E(pc,'quotas',{list:[[T(14),5]]});await E(pc,'mode',{to:'lottery'});await lo.goto(`${B}/guest?e=${id}`);await lo.locator('.go').click();await lo.locator('.go').click();await lo.getByText('抽選の結果待ち').waitFor();await E(pc,'target',{slot:L(15),target:{all:true}});await shot(lo,'s-wait');
await clock(at(13,59,57),{quiet:true});const t0=Date.now();await lo.getByText('当選しました').waitFor({timeout:12000});ok(`T11 14:00に自動で結果が届く（${((Date.now()-t0)/1000).toFixed(1)}秒後）`);await shot(lo,'s-won');
await E(tab2,'pause',{admission:true,issue:true});await lo.getByText('入場を止めています').waitFor();ok('T32 緊急停止がスマホにも出る');
// 通信が切れた時
await lo.context().setOffline(true);await lo.waitForTimeout(300);await lo.context().setOffline(false);ok('画面のエラーなし',errs.length===0||console.log(errs));
await br.close();await pc.call('events',{method:'DELETE',body:{id}});console.log('全部合格');
