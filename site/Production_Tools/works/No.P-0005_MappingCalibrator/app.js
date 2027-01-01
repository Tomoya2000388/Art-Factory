// 画面と操作。解析と塗り分けは engine.js（analysis.worker.js の中で動く）、縞と球は pattern.js、動画は video.js、画像は picture.js。
import {h,fill,btn,icon,X_MARK,toast,dialog,whenReleased,typing,shortcuts,narrow,storage,fileName,deliver} from '../../../Shared/support-kit/ui.js?v=2';
import {mansion} from '../../../Shared/studio/mansion.js?v=20261231-14';
import * as E from './engine.js?v=2';
import * as P from './pattern.js?v=2';
import * as V from './video.js?v=1';
import {open,pixels} from './picture.js?v=2';
const $=id=>document.getElementById(id),touch=matchMedia('(pointer:coarse)');
const phone=narrow(()=>{render();requestAnimationFrame(fit)}),mid=matchMedia('(max-width:1180px)');mid.addEventListener('change',()=>render());

/* ---------- 状態 ---------- */
const KEEP=['mode','kinds','tones','line','angle','flow','stripe','laps','fps','sec']; // 次に開いた時も残す設定。「窓は黄色」のような色の決まりも残す。画像と、画像ごとの調整は残さない
const FRESH={kind:'auto',th:64,fix:0,min:16,closed:{},edits:[],hide:[],ok:false,band:null,ball:null}; // 画像ごとの調整
const fresh=()=>({img:null,...structuredClone(FRESH),mode:'kind',kinds:{},tones:{},line:'white',angle:30,flow:1,stripe:[...P.COLORS],laps:2,fps:30,sec:10});
let s=fresh(),tab='align',sel=0,undo=[],redo=[],last='',imgs=new Map,A=null,showOrig=false,job=null;
const store=storage('artfactory:p0005:settings:v1');
{const {text}=store.load();try{const d=JSON.parse(text||'{}');for(const k of KEEP)if(k in d)s[k]=d[k];tidy()}catch{s=fresh()}}
function tidy(){const n=(v,a,b,d)=>v!==null&&Number.isFinite(+v)?Math.max(a,Math.min(b,Math.round(+v))):d,p=pic();
 if(!['kind','sym','each'].includes(s.mode))s.mode='kind';for(const [k,keys] of [['kinds',Object.keys(E.KIND)],['tones',['0','1','2','3']]])s[k]=Object.fromEntries(keys.filter(q=>/^#[0-9A-F]{6}$/.test(s[k]?.[q])).map(q=>[q,s[k][q]]));
 s.th=n(s.th,8,240,64);s.fix=n(s.fix,0,E.REPAIR,0);s.min=n(s.min,0,5000,16);s.laps=n(s.laps,1,5,2);s.sec=n(s.sec,5,30,10);if(![30,60].includes(s.fps))s.fps=30;if(!['white','black','none'].includes(s.line))s.line='white';s.angle=n(s.angle,-60,60,30);s.flow=n(s.flow,0,4,1);s.stripe=P.COLORS.map((c,i)=>/^#[0-9A-F]{6}$/.test(s.stripe?.[i])?s.stripe[i]:c);
 s.band=p?n(s.band,2,Math.max(p.w,p.h)>>1,null):null;s.ball=p?n(s.ball,4,Math.min(p.w,p.h),null):null}
last=JSON.stringify(s);
function pic(){return imgs.get(s.img)||null}
function commit(){tidy();const now=JSON.stringify(s);if(now!==last){undo.push(last);if(undo.length>100)undo.shift();redo=[];last=now;keep();sweep()}refresh()}
function restore(t){last=t;s=JSON.parse(t);keep();refresh()}
const doUndo=()=>{if(undo.length){redo.push(last);restore(undo.pop())}},doRedo=()=>{if(redo.length){undo.push(last);restore(redo.pop())}};
const keep=()=>store.save(JSON.stringify(Object.fromEntries(KEEP.map(k=>[k,s[k]]))),true);
function sweep(){const live=new Set([last,...undo,...redo].map(t=>JSON.parse(t).img));for(const [k,p] of imgs)if(!live.has(k)){URL.revokeObjectURL(p.url);imgs.delete(k)}}
function refresh(){analyze();show();render()}
// 解析の条件を変えたら、確認はやり直し
const redoCheck=()=>{s.ok=false};

/* ---------- 解析：古い結果は捨てる ---------- */
let worker=null,inWorker=null,seq=0,busy='';
const want=()=>s.img?JSON.stringify([s.img,s.kind,s.th,s.fix,s.min,s.closed]):'';
function analyze(){
 const key=want();if(key===(busy||A?.key||''))return;
 if(!key){stop();A=null;return}if(key===A?.key){stop();return}
 if(busy&&JSON.parse(busy)[0]!==s.img)stop();busy=key;void send(key);
}
function stop(){seq++;busy='';worker?.terminate();worker=null;inWorker=null}
async function send(key){
 const id=++seq,p=pic(),img=s.img,q={id,kind:s.kind,opts:{th:s.th,fix:s.fix,min:s.min,closed:s.closed}};if(A&&A.img!==img)A=null;
 try{
  let buf=null;if(inWorker!==img){buf=await pixels(p);if(id!==seq)return}
  if(!worker){worker=new Worker('analysis.worker.js?v=2',{type:'module'});worker.onerror=e=>{e.preventDefault?.();failed(img,key,'解析を始められませんでした。ページを読み込み直してください。')};
   worker.onmessage=({data:r})=>{if(r.id!==seq)return;const done=busy;busy='';if(r.error){failed(img,done,r.error);return}A={...r,key:done,img:s.img,w:pic().w,h:pic().h};if(sel>A.list.length)sel=0;refresh()}}
  inWorker=img;worker.postMessage({...q,rgba:buf,w:p.w,h:p.h},buf?[buf]:[]);
 }catch(e){if(id===seq)failed(img,key,String(e.message||e))}
}
function failed(img,key,text){stop();A={key,img,error:text,list:[],w:pic()?.w,h:pic()?.h};refresh();dialog('線を調べられませんでした',h('p',{},text))}

/* ---------- 領域ごとの色と、使う・使わない ---------- */
// 直した所は、番号ではなく「押した点」で覚える。線の拾い方を変えて番号がずれても、同じ場所に効く
// 色は、仲間（壁・窓・枠…。対称に塗る時の窓は4つに分かれる）ごとに決まり、1か所だけの直しがその上に重なる
const groupOf=(k,tone)=>s.mode==='sym'&&k==='window'&&tone!==null?'window'+tone:k;
const colorOf=g=>/\d$/.test(g)?s.tones[g.at(-1)]??E.SYM[+g.at(-1)]:s.kinds[g]??E.KIND[g][1];
let memo={};
function areas(){
 if(!A?.lab)return [];const key=JSON.stringify([A.key,s.edits,s.hide,s.mode,s.kinds,s.tones]);if(memo.key===key)return memo.L;
 const e=new Map;for(const q of s.edits){const k=A.lab[q.y*A.w+q.x];if(k)e.set(k,{...e.get(k),...q})}
 const L=A.list.map((o,i)=>{const q=e.get(i+1)??{},kind=q.k??o.kind,g=groupOf(kind,o.tone),off=q.off??s.hide.includes(g);return {kind,g,off,c:q.c??(s.mode==='each'?E.PALETTE[o.color]:colorOf(g))}});memo={key,L};return L;
}
// 直す相手：この場所だけ・同じ形ぜんぶ・同じ仲間ぜんぶ
let scope='group';
function members(k=sel){
 const L=areas(),o=A.list[k-1],w=q=>q.x1-q.x0+1,h=q=>q.y1-q.y0+1,near=(a,b)=>Math.abs(a-b)<=Math.max(3,b*.06),all=L.map((q,i)=>i+1);
 return scope==='one'?[k]:scope==='shape'?all.filter(i=>{const q=A.list[i-1];return i===k||near(w(q),w(o))&&near(h(q),h(o))&&near(q.area,o.area)}):all.filter(i=>s.mode==='each'?L[i-1].kind===L[k-1].kind:L[i-1].g===L[k-1].g);
}
function edit(v,live=false){ // v は {c:色}・{off:使わない}・{k:種類} のどれか
 const g=areas()[sel-1].g,group=scope==='group'&&s.mode!=='each',ids=new Set(members());
 const change=(q)=>{const e={...q,...v};if('k' in v)delete e.c;if(group){for(const n in v)delete e[n]}return e},old=new Map;
 for(const q of s.edits){const k=A.lab[q.y*A.w+q.x];if(ids.has(k))old.set(k,{...old.get(k),...q})}
 s.edits=s.edits.filter(q=>!ids.has(A.lab[q.y*A.w+q.x]));
 for(const k of ids){const [x,y]=A.list[k-1].at,e={...change(old.get(k)??{}),x,y};if('c' in e||'off' in e||'k' in e)s.edits.push(e)}
 if(group&&v.c)paintGroup(g,v.c);if(group&&'off' in v)s.hide=v.off?[...new Set([...s.hide,g])]:s.hide.filter(q=>q!==g);
 if(live){show();return}if('off' in v)redoCheck();commit();
}
const paintGroup=(g,c)=>{if(/\d$/.test(g))s.tones={...s.tones,[g.at(-1)]:c};else s.kinds={...s.kinds,[g]:c}};
const ready=()=>!!A?.lab&&!busy,usable=()=>ready()?areas().filter(a=>!a.off).length:0;

/* ---------- 絵：型合わせ・歪み補正。書き出しも同じ canvas・同じ関数を使う ---------- */
const canvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
let alignKey='',cut=null,cutKey='';
function paintAlign(){
 const c=$('align'),key=ready()?JSON.stringify([memoKey(),s.line]):'';if(!key||key===alignKey)return;alignKey=key;
 if(c.width!==A.w||c.height!==A.h){c.width=A.w;c.height=A.h}
 const g=c.getContext('2d',{alpha:false,willReadFrequently:true}),m=g.createImageData(A.w,A.h);E.paint(m.data,A,[null,...areas().map(a=>a.off?null:E.rgb(a.c))],s.line);g.putImageData(m,0,0);
}
const memoKey=()=>{areas();return memo.key};
const size=()=>{const p=pic();return {band:s.band??P.autoBand(p.w),d:s.ball??P.autoBall(p.w,p.h)}};
// 建物の形のほかを黒くする型抜き
function cutout(){
 const p=pic(),on=p&&ready(),key=on?JSON.stringify([s.img,memoKey()]):'';if(key===cutKey)return cut;cutKey=key;if(cut)cut.width=0;if(!on)return cut=null;
 cut=canvas(p.w,p.h);const g=cut.getContext('2d'),m=g.createImageData(p.w,p.h),use=new Uint8Array(A.list.length+1);areas().forEach((a,i)=>{use[i+1]=a.off?0:1});E.stencil(m.data,A,use);g.putImageData(m,0,0);return cut;
}
const look=()=>({band:size().band,angle:s.angle,flow:s.flow,colors:s.stripe});
// 歪み補正の1コマ
function warpFrame(c,k,N){const p=pic(),{d}=size();P.drawWarp(c.getContext('2d',{alpha:false}),p.w,p.h,look(),cutout(),d,P.ballAt(k,N,{H:p.h,d,laps:s.laps}),k,N,N/s.fps)}
let playing=true,clock=0,lastT=0,drawn='',raf=0;
const total=()=>P.frames(s.sec,s.fps);
function tick(t){raf=0;if(tab!=='warp'||!pic()||job)return;const dt=Math.min(.1,(t-lastT)/1000||0);lastT=t;if(playing)clock=(clock+dt)%(total()/s.fps);frame();if(playing)raf=requestAnimationFrame(tick)}
function frame(){
 const c=$('warp'),p=pic(),N=total(),k=Math.min(N-1,Math.floor(clock*s.fps+1e-6));if(c.width!==p.w||c.height!==p.h){c.width=p.w;c.height=p.h;drawn=''}
 const key=JSON.stringify([s.img,k,N,look(),size().d,s.laps,cutout()&&cutKey]);if(key!==drawn){warpFrame(c,k,N);drawn=key}const r=$('seek');if(r){r.max=N-1;if(document.activeElement!==r||playing)r.value=k;$('time').textContent=`${(k/s.fps).toFixed(1)} / ${s.sec}.0秒`}
}
function show(){
 const p=pic(),w=tab==='warp';$('stage').hidden=!p;$('blank').hidden=!!p;if(!p){alignKey='';return}
 if($('orig').src!==p.url)$('orig').src=p.url;const st=$('stage').style;st.width=p.w+'px';st.height=p.h+'px';
 if(!w)paintAlign();const veil=!w&&(showOrig||!ready());$('orig').hidden=!veil;$('align').hidden=w||veil;$('warp').hidden=!w;outline();
 if(w){if(!raf){lastT=performance.now();raf=requestAnimationFrame(tick)}}
 if(p!==show.p){show.p=p;fit()}
}
// 選んだ場所のふちを、白と黒の線で囲む
function outline(){
 const c=$('mark'),o=sel&&tab!=='warp'&&ready()&&!showOrig?A.list[sel-1]:null;c.hidden=!o;if(!o){c.width=c.height=0;return}
 const t=Math.max(1,Math.round(2/view.k)),m=t*3,x0=o.x0-m,y0=o.y0-m;c.width=o.x1-o.x0+1+m*2;c.height=o.y1-o.y0+1+m*2;c.style.left=x0+'px';c.style.top=y0+'px';
 const g=c.getContext('2d'),W=A.w,L=A.lab,edge=[];for(let y=Math.max(0,o.y0-1);y<=Math.min(A.h-1,o.y1+1);y++)for(let x=Math.max(0,o.x0-1);x<=Math.min(W-1,o.x1+1);x++){const i=y*W+x;if(L[i]===sel&&(x===0||y===0||x===W-1||y===A.h-1||L[i-1]!==sel||L[i+1]!==sel||L[i-W]!==sel||L[i+W]!==sel))edge.push(x-x0,y-y0)}
 for(const [col,q] of [['#000',t*1.5+1],['#fff',t]]){g.fillStyle=col;for(let i=0;i<edge.length;i+=2)g.fillRect(Math.round(edge[i]-q),Math.round(edge[i+1]-q),Math.round(q*2),Math.round(q*2))}
 // 場所の中は隠さない
 for(let y=o.y0;y<=o.y1;y++)for(let x=o.x0;x<=o.x1;){if(L[y*W+x]!==sel){x++;continue}const a=x;while(x<=o.x1&&L[y*W+x]===sel)x++;g.clearRect(a-x0,y-y0,x-a,1)}
}

/* ---------- 拡大・移動・押して選ぶ ---------- */
const view={k:1,x:0,y:0,fit:true};
function put(){const e=$('stage').style;e.transform=`translate(${view.x}px,${view.y}px) scale(${view.k})`;$('stage').classList.toggle('big',view.k*devicePixelRatio>=3);const z=$('zoom');if(z)z.textContent=Math.round(view.k*devicePixelRatio*100)+'%';clearTimeout(put.t);if(sel)put.t=setTimeout(outline,120)}
function fit(){const p=pic(),b=$('view');if(!p||!b.clientWidth)return;const m=phone()?0:20;view.k=Math.min((b.clientWidth-m*2)/p.w,(b.clientHeight-m*2)/p.h);view.x=(b.clientWidth-p.w*view.k)/2;view.y=(b.clientHeight-p.h*view.k)/2;view.fit=true;put()}
function zoomTo(k,x=$('view').clientWidth/2,y=$('view').clientHeight/2){const p=pic();if(!p)return;const min=Math.min($('view').clientWidth/p.w,$('view').clientHeight/p.h)*.5;k=Math.max(min,Math.min(16,k));view.x=x-(x-view.x)*k/view.k;view.y=y-(y-view.y)*k/view.k;view.k=k;view.fit=false;hold();put()}
// 画像を画面の外へ見失わないようにする
function hold(){const p=pic(),b=$('view'),m=60;view.x=Math.min(b.clientWidth-m,Math.max(m-p.w*view.k,view.x));view.y=Math.min(b.clientHeight-m,Math.max(m-p.h*view.k,view.y))}
new ResizeObserver(()=>{if(view.fit)fit();else if(pic()){hold();put()}}).observe($('view'));
const fingers=new Map;let moved=0;const local=e=>{const b=$('view').getBoundingClientRect();return [e.clientX-b.left,e.clientY-b.top]};
$('view').addEventListener('pointerdown',e=>{if(!pic()||e.button>1||e.target.closest('button'))return;$('view').setPointerCapture(e.pointerId);if(!fingers.size)moved=0;fingers.set(e.pointerId,local(e))});
$('view').addEventListener('pointermove',e=>{const a=fingers.get(e.pointerId);if(!a)return;const b=local(e),other=[...fingers].find(([k])=>k!==e.pointerId)?.[1];moved+=Math.hypot(b[0]-a[0],b[1]-a[1]);
 if(other){moved=99;const q=Math.hypot(b[0]-other[0],b[1]-other[1])/Math.max(1,Math.hypot(a[0]-other[0],a[1]-other[1]));view.x+=(b[0]-a[0])/2;view.y+=(b[1]-a[1])/2;zoomTo(view.k*q,(b[0]+other[0])/2,(b[1]+other[1])/2)}
 else if(moved>5){view.x+=b[0]-a[0];view.y+=b[1]-a[1];view.fit=false;hold();put()}fingers.set(e.pointerId,b)});
for(const n of ['pointerup','pointercancel'])$('view').addEventListener(n,e=>{if(!fingers.delete(e.pointerId)||n==='pointercancel'||fingers.size||moved>5||e.button>0)return;pick(...local(e))});
$('view').addEventListener('wheel',e=>{if(!pic())return;e.preventDefault();zoomTo(view.k*Math.exp(-e.deltaY*(e.ctrlKey?.01:.0016)*(e.deltaMode?16:1)),...local(e))},{passive:false});
function pick(x,y){
 if(tab==='warp'){play();return}if(!ready()||showOrig)return;const X=Math.floor((x-view.x)/view.k),Y=Math.floor((y-view.y)/view.k),k=X>=0&&Y>=0&&X<A.w&&Y<A.h?A.lab[Y*A.w+X]:0;
 sel=k===sel?0:k;if(sel&&tab==='image')tab='align';show();render();if(sel&&phone())$('edit').scrollTop=0;
}
const play=()=>{playing=!playing;lastT=performance.now();if(playing&&!raf)raf=requestAnimationFrame(tick);render()};

/* ---------- 画像 ---------- */
async function take(files){
 files=[...files];if(!files.length||job)return;if(files.length>1){dialog('画像は1枚だけです',h('p',{},'建物のLineの画像を1枚だけ選んでください。'));return}
 state('画像を確認中');try{const p=await open(files[0]),id=Math.random().toString(36).slice(2);p.url=URL.createObjectURL(p.blob);imgs.set(id,p);Object.assign(s,structuredClone(FRESH),{img:id});sel=0;showOrig=false;commit()}
 catch(e){render();dialog('この画像は使えません',h('p',{},e.message||'別の画像で試してください。'),s.img&&h('p',{className:'soft'},'今の画像と調整は、そのまま残っています。'))}
}
const choose=()=>{const i=h('input',{type:'file',accept:'image/png,image/webp,image/jpeg',onchange:()=>take(i.files)});i.click()};
async function sample(){const c=mansion().line,b=await new Promise(ok=>c.toBlob(ok));take([new File([b],'見本の洋館_Line.png',{type:'image/png'})])}
const drop=()=>{Object.assign(s,structuredClone(FRESH),{img:null});sel=0;commit();toast('画像を外しました（元に戻すで戻せます）')};

/* ---------- 画面 ---------- */
const TABS=[['image','画像'],['align','型合わせ'],['warp','歪み補正']],state=t=>{$('state').textContent=t};
const go=k=>{tab=k;if(k==='warp')sel=0;show();render();$('edit').scrollTop=0};
const render=whenReleased(()=>{
 const focus=document.activeElement?.id,small=phone(),one=small||mid.matches,p=pic();
 $('b-undo').disabled=!undo.length||!!job;$('b-redo').disabled=!redo.length||!!job;$('b-export').disabled=!p;document.body.classList.toggle('one',one);document.body.classList.toggle('none',!p);
 state(busy?'線を調べています':'');if(!one&&tab==='image')tab='align';
 const tabs=l=>l.map(([k,t])=>h('button',{type:'button',role:'tab','aria-selected':String(tab===k),onclick:()=>go(k)},t,k==='align'&&!!p&&ready()&&!s.ok&&usable()>0&&h('i',{className:'dot','aria-label':'確認がまだ'})));
 $('tabs').hidden=one&&!small;fill($('tabs'),small?tabs(TABS):one?[]:tabs(TABS.slice(1)));
 const S={image:secImage,align:secAlign,warp:secWarp};
 if(one){fill($('list'));fill($('edit'),!small&&h('nav',{className:'side',role:'tablist'},tabs(TABS)),h('div',{className:'sec'},S[tab]()))}
 else{fill($('list'),secImage());fill($('edit'),S[tab]())}
 fill($('blank'),p?[]:h('div',{},h('h2',{},'Lineの型をここに入れる'),h('p',{className:'soft'},'線で囲まれた場所を自動で塗り分けて、MadMapperでの型合わせに使う画像と映像を作ります。'),h('div',{className:'row'},btn('Lineの画像を選ぶ',choose,{className:'btn solid'}),btn('見本の洋館で試す',sample))));
 info();if(focus&&$(focus)&&document.activeElement!==$(focus))$(focus).focus({preventScroll:true});
});
function info(){
 const box=$('info');box.hidden=!pic();if(box.hidden)return;const zoom=h('div',{className:'seg zooms'},btn('全体',fit,{title:'全体を見る'}),btn('100%',()=>zoomTo(1/devicePixelRatio),{title:'画像の1画素を、画面の1画素で見る'}),h('span',{id:'zoom',className:'soft'},Math.round(view.k*devicePixelRatio*100)+'%'));
 if(tab==='warp'){const N=total();fill(box,icon(playing?'M8 5v14M16 5v14':'M7 4v16l13-8z',playing?'止める（スペース）':'動かす（スペース）',play,{},!playing),h('input',{id:'seek',type:'range',min:0,max:N-1,step:1,value:0,'aria-label':'見る所',oninput:e=>{playing=false;clock=+e.target.value/s.fps;frame()},onchange:()=>render()}),h('span',{id:'time',className:'soft'}),zoom);frame();return}
 const n=usable();fill(box,h('div',{className:'seg'},btn('塗り分け',()=>{showOrig=false;show();render()},{'aria-pressed':String(!showOrig)}),btn('元の絵',()=>{showOrig=true;show();render()},{'aria-pressed':String(showOrig)})),zoom,
  ready()&&n>0&&h('label',{className:'check right confirm'+(s.ok?'':' todo')},h('input',{id:'ok',type:'checkbox',checked:s.ok,onchange:e=>{s.ok=e.target.checked;commit()}}),'塗り分けを見て、合っている'));
}
const pressed=(list,now,set)=>h('div',{className:'seg even'},list.map(([v,t])=>btn(t,()=>{set(v);commit()},{'aria-pressed':String(v===now)})));
const slide=(id,label,value,min,max,step,text,set)=>h('label',{className:'stack'},h('span',{className:'head'},label,h('b',{id:id+'-v'},text(value))),h('input',{id,type:'range',min,max,step,value,oninput:e=>{$(id+'-v').textContent=text(+e.target.value)},onchange:e=>{set(+e.target.value);commit()}}));
let more=false;
function secImage(){
 const p=pic();if(!p)return [h('h2',{},'画像'),h('p',{className:'soft'},'建物の線だけを描いた画像（Lineの型）を1枚入れます。'),btn('Lineの画像を選ぶ',choose,{className:'btn solid wide'}),btn('見本の洋館で試す',sample,{className:'btn wide'}),h('p',{className:'soft small'},'PNG（おすすめ）・WebP・JPEG、3840×2160くらいまで。画像は、この端末の外へは送りません。')];
 const R=(k,v)=>()=>{s[k]=v;redoCheck();commit()},kindName=Object.fromEntries(E.KINDS),n=A?.list.length??0,off=ready()?n-usable():0,edges={t:'上',r:'右',b:'下',l:'左'};
 return [h('h2',{},'画像'),h('div',{className:'item'},h('div',{className:'file'},h('b',{title:p.name},p.name),h('small',{},`${p.type}　${p.w}×${p.h}`)),h('div',{className:'seg'},btn('差し替え',choose),icon(X_MARK,'画像を外す',drop))),
  h('hr'),h('div',{className:'sum'},h('b',{},ready()?n:'…'),h('span',{className:'soft'},'か所を塗り分け'+(off?`（うち${off}か所は使わない）`:''))),
  notes(p),
  h('div',{className:'stack'},h('span',{},'線の種類'),h('div',{className:'grid2'},[['auto',ready()&&s.kind==='auto'?`自動（${kindName[A.kind]}）`:'自動'],...E.KINDS].map(([v,t])=>btn(t,()=>{s.kind=v;redoCheck();commit()},{'aria-pressed':String(s.kind===v)})))),
  h('div',{className:'stack'},h('span',{className:'head'},'線の切れ目をつなぐ',ready()&&s.fix>0&&h('span',{className:'soft'},`${A.plain} → ${n}か所`)),pressed([[0,'なし'],[1,'弱'],[2,'中'],[3,'強']],s.fix,v=>{s.fix=v;redoCheck()})),
  h('details',{open:more,ontoggle:e=>{more=e.target.open}},h('summary',{},'細かい調整'),h('div',{className:'sec'},
   slide('th','線とみなす濃さ',s.th,8,240,1,v=>v,v=>{s.th=v;redoCheck()}),h('p',{className:'soft small'},'小さくすると、薄い線も拾います。'),
   slide('min','小さなごみを無視する',s.min,0,400,4,v=>v?v+'画素より小さい所':'無視しない',v=>{s.min=v;redoCheck()}),
   h('div',{className:'stack'},h('span',{},'画像の端を線とみなす'),h('div',{className:'seg even'},Object.entries(edges).map(([k,t])=>btn(t,()=>{s.closed={...s.closed,[k]:!s.closed[k]};redoCheck();commit()},{'aria-pressed':String(!!s.closed[k])})))),h('p',{className:'soft small'},'建物が画像の端で切れていて、端の場所が塗られない時に使います。')))].flat();
}
function notes(p){
 if(!ready())return null;const out=[],n=A.list.length;
 if(!n)out.push(['線で囲まれた場所が見つかりません。線の種類を変えるか、切れ目をつないでみてください。']);
 if(A.look.photo)out.push(['写真か、色の多い画像のようです。線だけの画像を使ってください。']);
 if(p.type==='JPEG')out.push(['JPEGは線のまわりがにじみます。できればPNGで入れてください。']);
 if(!s.fix&&A.mended>n)out.push([`線に小さな切れ目がありそうです。つなぐと ${n} → ${A.mended}か所になります。`,'つないでみる',()=>{s.fix=2;redoCheck();commit()}]);
 return out.map(([t,b,f])=>h('div',{className:'note'},h('p',{},t),b&&btn(b,f)));
}
const MODES=[['kind','種類で統一'],['sym','対称'],['each','ばらばら']];
const SAY={kind:'窓は窓、壁は壁の色にそろえます。',sym:'窓の色が、左右と上下で対称になるように塗ります。',each:'1か所ずつ、となりと違う色で塗ります。'};
const groupName=g=>/\d$/.test(g)?'窓 '+'ABCD'[g.at(-1)]:E.KIND[g][0];
function secAlign(){
 if(!pic())return [h('h2',{},'型合わせ'),h('p',{className:'soft'},'画像を入れると、窓・壁・枠などを見分けて塗り分けます。投影して、色の境目を建物に合わせます。')];
 const L=areas(),a=sel&&L[sel-1],off=L.filter(q=>q.off).length,rows=new Map;for(const q of L)rows.set(q.g,(rows.get(q.g)||0)+1);const order=['wall','window','window0','window1','window2','window3','frame','eave','trim'].filter(g=>rows.has(g));
 const first=!!a&&phone();// スマホでは、選んだ場所の設定を一番上に出す
 return [h('h2',{},'型合わせ'),first&&[...picked(a),h('hr')],
  h('div',{className:'stack'},h('span',{},'塗り方'),pressed(MODES,s.mode,v=>{s.mode=v}),h('p',{className:'soft small'},SAY[s.mode])),
  s.mode!=='each'&&h('div',{className:'kinds'},order.map(g=>h('label',{className:s.hide.includes(g)?'off':''},h('input',{id:'k-'+g,type:'color',value:colorOf(g),'aria-label':groupName(g)+'の色',oninput:e=>{paintGroup(g,e.target.value.toUpperCase());show()},onchange:commit}),h('b',{},groupName(g)),h('span',{className:'soft'},s.hide.includes(g)?'使わない':rows.get(g)+'か所')))),
  h('div',{className:'stack'},h('span',{},'線'),pressed([['white','白'],['black','黒'],['none','なし']],s.line,v=>{s.line=v})),h('hr'),
  a?!first&&picked(a):h('p',{className:'soft'},ready()&&!L.length?'塗り分ける場所がありません。':(phone()?'上の絵の':'絵の中の')+'場所を押すと、色や種類を直したり、使わない場所（黒）にしたりできます。'),
  off>0&&btn(`使わない${off}か所を、全部戻す`,()=>{s.hide=[];s.edits=s.edits.map(({off,...e})=>e).filter(e=>e.c||e.k);redoCheck();commit()},{className:'text left'}),
  (s.edits.some(e=>e.c||e.k)||Object.keys({...s.kinds,...s.tones}).length>0)&&btn('色と種類を最初に戻す',()=>{s.kinds={};s.tones={};s.edits=s.edits.filter(e=>'off' in e).map(({c,k,...e})=>e);commit()},{className:'text left'})].flat();
}
function picked(a){
 const n=k=>{const was=scope;scope=k;const c=members().length;scope=was;return c},set=v=>{scope=v;render()};
 return [h('div',{className:'head'},h('h3',{},`選んだ場所：${s.mode==='each'?E.KIND[a.kind][0]:groupName(a.g)}${a.off?'（使わない）':''}`)),
  h('div',{className:'seg even scope'},[['one','ここだけ'],['shape','同じ形'],['group','同じ種類']].map(([v,t])=>btn([t,h('small',{},n(v)+'か所')],()=>set(v),{'aria-pressed':String(scope===v)}))),
  !a.off&&h('div',{className:'swatches'},E.PALETTE.map((c,i)=>{const b=h('button',{type:'button','aria-label':`色${i+1}`,title:c,'aria-pressed':String(a.c===c),onclick:()=>edit({c})});b.style.background=c;return b})),
  !a.off&&h('label',{className:'pick'},'ほかの色',h('input',{id:'k-pick',type:'color',value:a.c,'aria-label':'選んだ場所の色',oninput:e=>edit({c:e.target.value.toUpperCase()},true),onchange:e=>edit({c:e.target.value.toUpperCase()})})),
  !a.off&&scope!=='group'&&s.mode!=='each'&&h('div',{className:'stack'},h('span',{},'種類が違う時は'),h('div',{className:'grid3'},Object.entries(E.KIND).map(([k,[t]])=>btn(t,()=>edit({k}),{'aria-pressed':String(a.kind===k)})))),
  btn(a.off?'使う':'使わない'+(touch.matches?'':'（Delete）'),()=>edit({off:!a.off}),{className:'btn wide'})];
}
function px(id,label,now,auto,min,max,set){return h('div',{className:'num'},h('label',{htmlFor:id},label),h('div',{className:'row'},h('input',{id,type:'number',inputMode:'numeric',min,max,value:now??auto,onchange:e=>{set(e.target.value===''?null:Math.max(min,Math.min(max,+e.target.value)));commit()},onkeydown:e=>{if(e.key==='Enter')e.target.blur()}}),h('span',{},'px'),now!==null&&btn('標準',()=>{set(null);commit()})))}
function secWarp(){
 const p=pic();if(!p)return [h('h2',{},'歪み補正'),h('p',{className:'soft'},'左から右へ流れる斜めの縞の上を、球が上から下へ動く映像です。建物の形の中だけに映ります。縞の曲がりや球のつぶれで、歪みを見つけます。画像と同じ大きさで作ります。')];
 const {band,d}=size(),n=usable();
 return [h('h2',{},'歪み補正'),
  ready()&&(!n?h('p',{className:'warn small'},'映す場所がありません。「画像」で線の拾い方を変えるか、「型合わせ」で使う場所を戻してください。'):!s.ok&&h('p',{className:'warn small'},'書き出す前に、「型合わせ」で塗り分けを確認してください。')),
  h('div',{className:'stack'},h('span',{},'縞の色の組み合わせ'),h('div',{className:'combos'},P.PAIRS.map(([name,a,b])=>{const e=h('button',{type:'button',title:name,'aria-label':name,'aria-pressed':String(s.stripe[0]===a&&s.stripe[1]===b),onclick:()=>{s.stripe=[a,b];commit()}});e.style.background=`repeating-linear-gradient(120deg,${a} 0 12px,${b} 12px 24px)`;return e}))),
  h('div',{className:'two stripes'},s.stripe.map((c,i)=>h('label',{className:'pick'},'色'+(i+1),h('input',{id:'c-'+i,type:'color',value:c,'aria-label':'縞の色'+(i+1),oninput:e=>{s.stripe=s.stripe.map((q,j)=>j===i?e.target.value.toUpperCase():q);show()},onchange:commit})))),
  slide('angle','縞の傾き',s.angle,-60,60,5,v=>v+'度',v=>{s.angle=v}),
  slide('flow','縞の速さ',s.flow,0,4,.5,v=>v?`毎秒${v}本`:'止める',v=>{s.flow=v}),h('p',{className:'soft small'},s.flow?`左から右へ、毎秒${Math.round(P.drift(look(),total()/s.fps))}px動きます。`:'縞は止まったままです。'),
  px('band','縞1本の幅',s.band,band,2,Math.max(p.w,p.h)>>1,v=>{s.band=v}),px('ball','球の直径',s.ball,d,4,Math.min(p.w,p.h),v=>{s.ball=v}),h('hr'),
  slide('laps','球が通る回数',s.laps,1,5,1,v=>v+'回',v=>{s.laps=v}),h('p',{className:'soft small'},`${s.sec}秒で${s.laps}回（毎秒${Math.round(P.speed({H:p.h,d,laps:s.laps},total()/s.fps))}px）。くり返し再生しても、つなぎ目で跳びません。`)];
}

/* ---------- 書き出し ---------- */
const stem=()=>pic().name.replace(/\.[^.]*$/,'')||'building';
let exportOpen=false,pad=false,probe=null;
const gate=()=>{ // 書き出せない理由
 if(busy||!A)return '線を調べています';if(!usable())return '塗り分けた場所がありません';return s.ok?'':'先に、塗り分けを見て確認してください'};
function exporter(){
 const p=pic();if(!p||job)return;exportOpen=true;const odd=!!(p.w%2||p.h%2),W=p.w+(pad&&p.w%2),H=p.h+(pad&&p.h%2),key=[W,H,s.fps].join();
 if(probe?.key!==key){probe={key,list:null};const mine=probe;V.options(W,H,s.fps).then(l=>{mine.list=l;if(probe===mine&&exportOpen&&$('dlg').open&&!job)exporter()})}
 const list=probe.list,ext=list?.[0]?.ext,set=f=>{f();commit();exporter()},row=(which,name,sub,why,run)=>h('button',{type:'button',className:'out',disabled:!!why&&why!==gate(),onclick:()=>{if(why){$('dlg').close();go('align');$('ok')?.focus();toast(why);return}run()}},h('b',{},name),h('span',{},sub),why&&h('span',{className:'warn'},why));
 const vid=which=>gate()||(list===null?'このブラウザを調べています':!list.length?'このブラウザでは、この大きさの動画を作れません':'');
 dialog('書き出す',h('p',{className:'soft'},`大きさは、入れた画像と同じ ${p.w}×${p.h}。音は入りません。`),
  h('div',{className:'outs'},row('png','型合わせの画像','PNG',gate(),()=>run('png')),row('align','型合わせの映像',`${(ext||'mp4').toUpperCase()}　${s.sec}秒　${s.fps}fps　止まった絵`,vid('align'),()=>run('align')),row('warp','歪み補正の映像',`${(ext||'mp4').toUpperCase()}　${s.sec}秒　${s.fps}fps　建物の形だけ`,vid('warp'),()=>run('warp'))),
  h('div',{className:'two'},h('div',{className:'stack'},h('span',{},'なめらかさ'),h('div',{className:'seg even'},[30,60].map(v=>btn(v+'fps',()=>set(()=>{s.fps=v}),{'aria-pressed':String(s.fps===v)})))),h('label',{className:'stack'},h('span',{className:'head'},'長さ',h('b',{id:'x-sec'},s.sec+'秒')),h('input',{type:'range',min:5,max:30,step:1,value:s.sec,oninput:e=>{$('x-sec').textContent=e.target.value+'秒'},onchange:e=>set(()=>{s.sec=+e.target.value})}))),
  odd&&h('label',{className:'check'},h('input',{type:'checkbox',checked:pad,onchange:e=>{pad=e.target.checked;exporter()}}),h('span',{},'右や下に1pxの黒を足して、MP4にする',h('small',{className:'soft'},'画像の大きさが奇数なので、このままではMP4にできません。絵の位置はずれません。'))),
  ext==='webm'&&!(odd&&!pad)&&h('p',{className:'warn small'},'このブラウザではMP4を作れないため、WebMで保存します。MadMapperで読めるか、先に確かめてください。Chrome・Edge・Safariなら、MP4にできることが多いです。'));
}
$('dlg').addEventListener('close',()=>{exportOpen=false;if(job){job.stop=true}});
async function run(which){
 if(job)return;const p=pic(),mine=job={stop:false},W=which==='png'?p.w:p.w+(pad&&p.w%2),H=which==='png'?p.h:p.h+(pad&&p.h%2),N=total(),fps=s.fps,name=e=>fileName(`${stem()}_${which==='warp'?'DISTORTION':'ALIGN'}_${W}x${H}${which==='png'?'':`_${fps}fps_${s.sec}s`}`,e),t0=performance.now();
 const bar=h('progress',{max:N,value:0}),text=h('p',{},'準備中');dialog(which==='png'?'画像を作っています':'映像を作っています',bar,text,btn('やめる',()=>{mine.stop=true}));render();let out=null;
 try{
  let blob,ext='png';paintAlign();
  if(which==='png')blob=await new Promise(r=>$('align').toBlob(r,'image/png'));
  else{const c=canvas(W,H),g=c.getContext('2d',{alpha:false});g.fillStyle='#000';g.fillRect(0,0,W,H);if(which==='align')g.drawImage($('align'),0,0);
   mine.progress=(k,n)=>{bar.value=k;text.textContent=`${k} / ${n}コマ　${((performance.now()-t0)/1000).toFixed(0)}秒経過`};
   ({blob,ext}=await V.makeVideo({canvas:c,N,fps,job:mine,list:probe.list,draw:k=>{if(which==='warp')warpFrame(c,k,N)}}));c.width=0}
  if(mine.stop)throw new V.Cancelled;if(!blob)throw Error('画像を作れませんでした');out={blob,name:name(ext)};
 }catch(e){job=null;show();render();if(e instanceof V.Cancelled||mine.stop){if($('dlg').open)exporter();toast('書き出しをやめました');return}console.error(e);dialog('書き出せませんでした',h('p',{},'大きさ・長さ・なめらかさを下げるか、Chromeの最新版で試してください。画像（PNG）は、そのまま保存できます。'),h('p',{className:'soft small'},String(e.message||e)),btn('もう一度',exporter,{className:'btn solid'}));return}
 job=null;show();render();const save=()=>deliver(out.blob,out.name),mb=out.blob.size/1048576;
 dialog('できました',h('p',{},h('b',{className:'fname'},out.name),h('span',{className:'soft'},`${mb<.1?'0.1MB以下':mb.toFixed(1)+'MB'}`+(which==='png'?'':`　${N}コマ`))),h('div',{className:'row'},btn(touch.matches?'保存する':'もう一度保存',save,{className:touch.matches?'btn solid':'btn'}),btn('ほかも書き出す',exporter)));
 if(!touch.matches)void save();
}
addEventListener('beforeunload',e=>{if(job){e.preventDefault();e.returnValue=''}});

/* ---------- 操作 ---------- */
$('b-undo').onclick=doUndo;$('b-redo').onclick=doRedo;$('b-export').onclick=exporter;
shortcuts({undo:doUndo,redo:doRedo,busy:()=>!!job,remove:()=>{if(!sel||!ready()||tab==='warp')return false;if(!areas()[sel-1].off)edit({off:true});return true},
 other:e=>{if(typing()||e.target.matches?.('select')||!pic())return;if(e.code==='Space'&&tab==='warp'&&!e.target.matches?.('button,input,summary')){e.preventDefault();play()}else if(e.key==='Escape'&&sel){sel=0;show();render()}}});
let over=0;const files=e=>[...e.dataTransfer?.types||[]].includes('Files');
addEventListener('dragenter',e=>{if(files(e)){e.preventDefault();over++;document.body.classList.add('over')}});addEventListener('dragover',e=>{if(files(e))e.preventDefault()});addEventListener('dragleave',e=>{if(files(e)&&--over<=0){over=0;document.body.classList.remove('over')}});
addEventListener('drop',e=>{if(!files(e))return;e.preventDefault();over=0;document.body.classList.remove('over');if(!$('dlg').open)take(e.dataTransfer.files)});
if(new URLSearchParams(location.search).has('test'))window.__calib={get s(){return s},get A(){return A},areas,ready,take,view};
show();render();
