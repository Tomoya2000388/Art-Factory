// 来場者のスマホ画面。今どの画面を出すかは、サーバーから届いた案内（pub）と自分の券（ticket）だけで決める
import {connect,eventId,practice,now,four,clock,qrText} from './link.js';
import {garden} from './flower.js';
import {WORDS} from './words.js';
import {qrcode} from './qrcode.mjs';
const $=id=>document.getElementById(id),main=$('main'),root=document.documentElement,link=connect('guest');
let pub=null,ticket,lang=pick(),step=null,size=2,offer=null,kind='',warn='',busy=false,claim=null,gone=false,drawn='',flowers=null,retry=0;
function pick(){try{const l=localStorage.getItem('afq:lang');if(l)return l}catch{}return practice||/^ja/.test(navigator.language)?'ja':'en'}
const w=(k,v)=>(WORDS[lang][k]??k).replace('{}',v??'');
function h(tag,props={},...kids){const e=document.createElement(tag);for(const [k,v] of Object.entries(props)){if(k.startsWith('on'))e.addEventListener(k.slice(2),v);else if(k in e)e[k]=v;else e.setAttribute(k,v)}e.append(...kids.flat().filter(k=>k!=null&&k!==false));return e}
const icon=d=>{const s=document.createElementNS('http://www.w3.org/2000/svg','svg'),p=document.createElementNS('http://www.w3.org/2000/svg','path');s.setAttribute('viewBox','0 0 24 24');s.setAttribute('aria-hidden','true');p.setAttribute('d',d);s.append(p);return s};
const ICON={ok:'M4 12.5 10 18 20 6.5',clock:'M12 2.5a9.5 9.5 0 1 0 0 19 9.5 9.5 0 0 0 0-19M12 7v5.5l3.5 2',dots:'M4 12h.01M12 12h.01M20 12h.01',x:'M5.5 5.5l13 13M18.5 5.5l-13 13',stop:'M12 2.5a9.5 9.5 0 1 0 0 19 9.5 9.5 0 0 0 0-19M5.5 5.5l13 13'};
// WEBで事前に案内するためのURL（&web）では、様子を見せるだけで、整理券は出さない
const web=new URLSearchParams(location.search).has('web'),day=()=>new Intl.DateTimeFormat(lang==='ja'?'ja-JP':'en-US',{timeZone:pub.tz,month:'long',day:'numeric',weekday:'short'}).format(pub.openAt);
const T=t=>clock(t,pub.tz),time=(a,b)=>h('p',{className:'time'},T(a),h('i',{},'–'),T(b)),state=(i,t)=>h('p',{className:'state'},icon(ICON[i]),h('span',{},t)),P=(t,c='soft')=>h('p',{className:c},t),people=n=>lang==='ja'?n+'名':n===1?'1 person':n+' people';
const go=(t,f,o={})=>h('button',{type:'button',className:'go',onclick:f,disabled:busy,...o},t),back=(t,f)=>h('button',{type:'button',className:'back',onclick:f},t);
const pair=(...xs)=>h('div',{className:'pair'},xs.filter(Boolean).map(([l,v])=>h('div',{},h('span',{className:'soft'},l),h('b',{},v))));
function qr(text){const q=qrcode(0,'M');q.addData(text);q.make();const n=q.getModuleCount(),m=4,s=6,c=h('canvas',{width:(n+m*2)*s,height:(n+m*2)*s,role:'img'});c.setAttribute('aria-label','QR');const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.fillStyle='#000';for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(q.isDark(y,x))g.fillRect((x+m)*s,(y+m)*s,s,s);return c}
const digits=no=>h('span',{className:'no'},four(no).split(' ').map(x=>h('span',{},x)));
function enlarge(){const t=ticket;document.body.classList.add('big');const o=h('button',{type:'button',className:'full',onclick:()=>{document.body.classList.remove('big');o.remove()}},qr(qrText(pub.id,t.qr)),h('span',{className:'no'},four(t.no)));o.setAttribute('aria-label',w('back'));document.body.append(o);o.focus()}
const slab=(t,note)=>[h('button',{type:'button',className:'slab',onclick:enlarge},qr(qrText(pub.id,t.qr)),h('span',{},digits(t.no),h('small',{},note))),h('div',{className:'under'})];

// 人数を選ぶ部品
function counter(){
 const max=pub.maxGroup,out=h('output',{},String(size)),less=h('button',{type:'button','aria-label':'−1',onclick:()=>set(-1)},icon('M4 12h16')),more=h('button',{type:'button','aria-label':'+1',onclick:()=>set(1)},icon('M4 12h16M12 4v16'));
  const ok=()=>{less.disabled=size<=1;more.disabled=size>=max},set=d=>{size=Math.max(1,Math.min(max,size+d));out.textContent=size;ok();scene()};ok();
 return h('div',{className:'count'},less,out,more);
}
const tickets=()=>pub.mode==='timed'||pub.mode==='lottery';
// ---------- 画面 ----------
const SCREENS={
 missing:()=>[h('h1',{},w('noEvent')),P(w('noEventNote'),'soft gap')],
 load:()=>[],
 halt:()=>[h('h1',{},w('halt')),P(w('haltNote'),'soft gap')],
 wait:()=>[h('p',{className:'huge'},String(pub.wait),h('span',{},w('waitUnit'))),P(w(web?'webWait':'waitNote'),'soft gap2')],
 before:()=>[h('h1',{},w('pre')),P(w('preTime'),'soft gap2'),h('p',{className:'day'},day()),time(pub.openAt,pub.closeAt),P(w('preNote'),'soft gap')],
 webinfo:()=>[h('h1',{},w(pub.mode==='lottery'?'webLottery':'webTimed')),P(w('webNote'),'soft gap')],
 none:()=>[h('h1',{},w(pub.ended?'over':tickets()?'none':'closed')),tickets()&&!pub.ended&&P(w('noneNote'),'soft gap')],
 paused:()=>[h('h1',{},w('paused')),P(w('pausedNote'),'soft gap')],
 count:()=>[pub.admissionPaused&&P(w('haltIssue'),'note top'),P(w(pub.can==='lottery'?'lottery':'timed'),'lab'),h('h1',{},w('howMany')),counter(),P(w('howNote')),warn&&P(w(warn),'note'),go(w('next'),quote)],
 nofit:()=>[h('h1',{},w('nofit')),P(w('nofitNote'),'soft gap'),go(w('back'),()=>{step=null;show()})],
 offer:()=>{const L=kind==='lottery';return[warn&&P(w(warn),'note'),P(w(L?'lotAt':'timedAt'),'lab'),time(offer.start,offer.end),pair([w(L?'lottery':'timed'),people(size)],L&&[w('lotResult'),T(offer.result)]),P(w(L?'lotNote':'timedNote'),'soft gap'),P(w('warnOnce')),back(w('back'),()=>{step=null;warn='';show()}),go(w(L?'apply':'get'),take)]},
 claim:()=>{const c=claim.claim;if(claim.busy&&c?.state==='open')return[h('h1',{},w('hold')),P(w('holdNote'),'soft gap'),go(w('seeTicket'),leave)];
  if(!c||c.state!=='open')return[h('h1',{},w(c?.state==='done'?'claimUsed':c?.state==='expired'?'claimOld':'claimBad')),P(w('claimAsk'),'soft gap'),go(w('home'),leave)];
  if(c.size==null)return[P(w(c.kind),'lab'),h('h1',{},w('howMany')),counter(),P(w('expressHow')),warn&&P(w(warn),'note'),go(w('redeem'),redeem)];
  return[P(w(c.kind),'lab'),c.start?time(c.start,c.end):h('h1',{},w('passTime')),pair([w('ppl'),people(c.size)]),P(w('claimNote'),'soft gap'),P(w('all')),warn&&P(w(warn),'note'),go(w('redeem'),redeem)]},
 // ---------- 券 ----------
 valid:()=>{const t=ticket,won=t.status==='won',early=t.kind==='express'&&(pub.phase==='before'||now()<pub.openAt),on=!early&&(t.start==null||now()>=t.start),off=pub.admissionPaused;return[P(w(t.kind),'lab'),won&&h('h1',{},w('won')),t.start==null?[h('h1',{},w('passTime')),P(w(t.kind==='express'?'expressNote':'passNote',day()))]:time(t.start,t.end),h('div',{className:'pair',style:'align-items:baseline;gap:22px;margin-top:10px'},h('b',{},people(t.size)),off?state('stop',w('halt')):state(on?'ok':'clock',on?w('open'):w('before',early?`${day()} ${T(pub.openAt)}`:T(t.start)))),early&&P(w('expressKeep')),pub.showIssued&&P(w('issued',T(t.issued))),...(off?[P(w('haltTicket'),'note'),h('p',{className:'numline'},four(t.no))]:slab(t,w('show')))]},
 waiting:()=>{const t=ticket,late=now()>=t.result;return[P(w('lottery'),'lab'),h('h1',{},w(late?'checking':'waiting')),P(w('lotResult'),'soft gap'),h('p',{className:'time'},T(t.result)),pair([w('ifWon'),T(t.start)+' – '+T(t.end)],[w('ppl'),people(t.size)]),P(w('waitingNote'),'soft gap'),...(pub.admissionPaused?[h('div',{className:'gap'},state('stop',w('halt'))),P(w('haltTicket'),'note'),h('p',{className:'numline'},four(t.no))]:slab(t,w('ask')))]},
 lost:()=>{const t=ticket;return[P(w('lottery'),'lab'),h('div',{},state('x',w('lost'))),h('h1',{className:'gap'},w('lostNote')),pair([w('target'),T(t.start)+' – '+T(t.end)],[w('ppl'),people(t.size)]),h('hr',{className:'rule'}),P(w('ask')),h('p',{className:'numline'},four(t.no))]},
 used:()=>{const t=ticket;return[h('h1',{style:'font-size:52px'},w('used')),h('div',{className:'gap'},state('ok',w('usedNote',T(t.used)))),h('hr',{className:'rule'}),P(`${w(t.kind)}　${t.start?T(t.start)+' – '+T(t.end)+'　':''}${people(t.size)}`),h('p',{className:'numline'},four(t.no))]},
 canceled:()=>{const t=ticket;return[h('div',{},state('x',w('canceled'))),P(w('canceledNote'),'soft gap'),h('hr',{className:'rule'}),P(`${w(t.kind)}　${t.start?T(t.start)+' – '+T(t.end)+'　':''}${people(t.size)}`),h('p',{className:'numline'},four(t.no)),['direct','wait'].includes(pub.mode)||pub.can==='timed'||pub.can==='lottery'?go(w(!tickets()?'home':'again'),()=>{fresh=t.no;step=null;show()}):null]}
};
let fresh='';// 取り消された券を見終わって、次を取りに進んだ時の番号
const front=()=>pub.phase==='before'?'before':pub.can==='none'?'none':pub.admissionPaused&&(!tickets()||pub.issuePaused)?'halt':pub.issuePaused&&tickets()?'paused':!tickets()?'wait':web?'webinfo':step||'count';
function current(){
 if(gone)return'missing';if(!pub)return'load';if(claim)return'claim';
 if(ticket&&!(ticket.status==='canceled'&&fresh===ticket.no)){const s=ticket.status;return s==='won'?'valid':s}
 return front();
}
function scene(){
 const s=current(),t=ticket,own=['valid','waiting','lost','used','canceled'].includes(s);if(!pub)return;const pic=$('pic'),src=pub.brand.image?link.image(pub.brand.image):'';if((pic.dataset.src||'')!==src){pic.dataset.src=src;if(src)pic.src=src}pic.hidden=!src;
 const flower=pub.brand.flower!==false;$('flowers').hidden=!flower;if(!flower)return;flowers||=(()=>{const g=garden($('flowers'),{colors:pub.brand.colors});addEventListener('pointerdown',e=>{if(!e.target.closest('button'))g.tap(e.clientX-$('flowers').getBoundingClientRect().left,e.clientY)});return g})();
 flowers.colors(pub.brand.colors);const top=main.firstChild?.offsetTop+main.offsetTop;if(top>0)flowers.place(Math.max(.26,Math.min(.5,(top+(own?56:36))/innerHeight)));const n=Math.min(10,own?t.size:s==='claim'&&claim.claim?claim.claim.size??size:s==='count'||s==='offer'||s==='nofit'?size:5);
 flowers.set({seed:own?t.no:s==='claim'?'claim':pub.id,count:src&&!own?Math.min(n,3):n,state:s==='valid'||s==='wait'||s==='webinfo'||s==='count'||s==='offer'?'bloom':s==='waiting'||s==='claim'?'bud':s==='used'?'fly':s==='lost'||s==='canceled'?'fall':'rest'});
}
function show(){
 root.lang=lang;$('lang').textContent=w('other');$('prac').hidden=!pub?.practice;$('prac').textContent=w('practice');const s=current();$('bad').hidden=link.online;$('bad').textContent=w('offline');
 if(pub){document.title=pub.name;const logo=pub.brand.logo?link.image(pub.brand.logo):'',b=$('brand'),key=logo+pub.name+pub.sub;if(b.dataset.key!==key){b.dataset.key=key;b.replaceChildren(logo?h('img',{src:logo,alt:pub.name}):pub.name)}}
 const t=ticket,key=JSON.stringify([s,lang,pub&&[pub.wait,pub.can,pub.admissionPaused,pub.issuePaused,pub.closed,pub.ended,pub.finished,pub.phase,pub.openAt,pub.closeAt,now()<pub.openAt,pub.mode,pub.tz,pub.maxGroup,pub.showIssued],t,warn,busy,offer,claim,s==='valid'&&t.start!=null&&now()>=t.start,s==='waiting'&&now()>=t.result]);if(key===drawn){scene();return}
 const same=drawn&&JSON.parse(drawn)[0]===s;drawn=key;const el=h('section',{className:['valid','waiting'].includes(s)&&!pub.admissionPaused?'ticket':''},SCREENS[s]().flat());if(same)el.style.animation='none';main.replaceChildren(el);if(!same)scrollTo(0,0);if(!['valid','waiting'].includes(s)||pub.admissionPaused){document.querySelector('.full')?.click()}scene();
}
// ---------- 操作 ----------
async function ask(op,args,o){if(busy)return{ok:false,code:'busy'};busy=true;warn='';show();const r=await link.call(op,args,o);busy=false;if(r.pub)pub=r.pub;if(r.ticket!==undefined)ticket=r.ticket;if(!r.ok&&['net','server','slow'].includes(r.code))warn=r.code==='net'?'net':'error';return r}
async function quote(){const r=await ask('quote',{size},{tries:2});if(r.ok&&r.slot){offer=r.slot;kind=r.kind;step='offer'}else if(r.code==='nofit')step='nofit';else if(!r.ok&&!warn)await refresh();show()}
// 通信が切れて送り直しても、1つのブラウザに1枚しか出ない
async function take(){const r=await ask(kind==='lottery'?'enter':'issue',{size,slot:offer.id},{tries:3});if(r.ok)step=null;else if(r.code==='moved'){offer=r.slot;kind=r.kind;warn='moved'}else if(r.code==='nofit')step='nofit';else if(!warn){step=null;await refresh()}show()}
async function redeem(){const r=await ask('redeem',{secret:claim.secret,...(claim.claim?.size==null?{size}:{})},{tries:3});if(r.ok)leave();else if(!warn){await look(claim.secret)}show()}
async function look(secret){const r=await link.call('claimView',{secret},{tries:3});if(r.ok&&r.mine){leave();return}claim={secret,claim:r.claim,busy:r.busy};if(!r.ok&&r.code==='net')warn='net'}
function leave(){claim=null;warn='';history.replaceState(null,'',location.pathname+location.search);show()}
async function refresh(){const r=await link.call('state',{},{tries:4});if(r.ok){pub=r.pub;ticket=r.ticket;gone=false}else if(r.code==='event'||r.code==='path')gone=true;return r}
link.on(m=>{if(m.t==='state'){const was=ticket?.status;pub=m.pub;if('ticket'in m)ticket=m.ticket;if(step&&pub.can!==kind&&kind){step=null}if(was!==ticket?.status&&ticket?.status==='used')navigator.vibrate?.(60)}show()});
$('lang').onclick=()=>{lang=lang==='ja'?'en':'ja';try{localStorage.setItem('afq:lang',lang)}catch{}show()};
// 時刻が来たら画面を切り替える。結果が届かない時は、間をあけて問い合わせる
setInterval(()=>{if(!pub||document.hidden)return;show();if(ticket?.status==='waiting'&&now()>ticket.result+4000&&Date.now()>retry){retry=Date.now()+15000+Math.random()*15000;refresh().then(show)}},1000);
addEventListener('hashchange',boot);
async function boot(){const c=/c=([\w-]{20,40})/.exec(location.hash);if(c)await look(c[1]);show()}
(async()=>{if(!eventId)gone=true;else{const r=await refresh();if(r.ok||r.code!=='event')link.start();if(!r.ok&&!gone){warn='net'}}await boot()})();
