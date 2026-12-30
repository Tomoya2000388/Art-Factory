// 作品選択（試作）。作品は枠を持たず、光の粒になって隣の作品へ流れ込む。人が触れた所だけ流れが変わり、近づいた作品は像を結ぶ。
import {works} from '../catalog.js?v=3';
import * as devices from '../devices.js?v=8';
import {context,program,texture,full} from '../gl.js';
const $=id=>document.getElementById(id),q=new URLSearchParams(location.search),coarse=matchMedia('(pointer:coarse)').matches,still=matchMedia('(prefers-reduced-motion:reduce)').matches;
const auto=!coarse?'desktop':Math.min(screen.width,screen.height)<600?'phone':'tablet',device=['phone','tablet','desktop'].includes(q.get('device'))?q.get('device'):auto,short=device==='phone'?'スマホ':'タブレット';
const h=(tag,props={},...kids)=>{const e=document.createElement(tag);for(const [k,v] of Object.entries(props))k in e?e[k]=v:e.setAttribute(k,v);e.append(...kids.filter(x=>x!=null&&x!==false));return e};
const norm=s=>String(s||'').normalize('NFKC').toLowerCase(),clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const fit=w=>device==='desktop'?'ok':devices[device][w.no]||'wait';
$('plain').href=`../${device}/`;
const LIVE=device==='desktop'?12:device==='tablet'?9:5,GRAINS=device==='desktop'?5200:device==='tablet'?3600:3000;
const rnd=(i,k)=>{const x=Math.sin(i*127.1+k*311.7)*43758.5453;return x-Math.floor(x)};

const items=works.map((w,i)=>{
 const b=h('button',{type:'button'},h('small',{},'No.'+w.no+({no:`　${short}版では動作しません`,warn:'　動作しない可能性があります'}[fit(w)]||'')),h('b',{},w.name));if(fit(w)==='no')b.className='no';
 const it={w,i,b,x:0,y:0,s:0,tx:0,ty:0,ts:0,a:0,ta:1,f:0,on:true,text:norm([w.no,'no.'+w.no,w.name,w.ja,w.category,w.text,w.meta,w.pm,w.search,...w.tags].join(' '))};
 b.onclick=()=>pick(it);b.onfocus=()=>{if(b.matches(':focus-visible'))goal=it.ty-innerHeight*.45};$('names').append(h('li',{},b));return it;
});

// ───── 配置：上下に流れ続ける川。端と始まりはつながっている
const state={q:q.get('q')||'',cat:q.get('cat')||'',pm:q.get('pm')==='1'};
let W=innerWidth,H=innerHeight,cam=0,vel=0,goal=null,loopH=0,shown=items,picked=null,unit=400;
function layout(first){
 W=innerWidth;H=innerHeight;const n=shown.length,C=Math.min(Math.max(1,n),W<620?1:W/H<1?2:W<1500?3:4),cw=C===1&&W>=620?Math.min(W,820):W/C;unit=cw;
 const size=C===1?Math.min(cw*1.12,H*.9):cw*1.24,cols=Array.from({length:C},()=>[]);shown.forEach((it,i)=>cols[i%C].push(it));
 const step=size*.5625*(C===1?1.0:.86),most=Math.max(1,...cols.map(c=>c.length)),span=most*step;
 loopH=span>H*1.35?span:0;const top=loopH?0:Math.max(0,(H-span)/2);
 cols.forEach((col,c)=>{const gap=loopH?loopH/col.length:step;col.forEach((it,k)=>{
  it.ts=size*(.92+rnd(it.i,1)*.3);it.ty=top+(k+.5)*gap+(C>1?(c%2?.26:-.1)*step:0)+(rnd(it.i,2)-.5)*step*.16;
  it.tx=W/2+(c-(C-1)/2)*cw+(rnd(it.i,3)-.5)*cw*(C===1?.16:.14);if(first){it.x=it.tx;it.y=it.ty;it.s=it.ts}});});
}
function show(first){
 const terms=norm(state.q).trim().split(/\s+/).filter(Boolean);
 for(const it of items){it.on=(!state.cat||it.w.category===state.cat)&&(!state.pm||it.w.tags.includes('PM特化'))&&terms.every(t=>it.text.includes(t));it.b.disabled=!it.on}
 shown=items.filter(i=>i.on);$('none').hidden=shown.length>0;
 // 並べ替える前に、今見えている位置へそろえておく（いちばん近い所から流れて集まるように）
 if(!first&&loopH)for(const it of items)it.y=wrap(it.y);const old=cam;layout(first);if(!first){for(const it of items)it.y-=old;cam=0;vel=0;goal=null}
 for(const b of $('flows').children)b.setAttribute('aria-pressed',String(b.dataset.pm?state.pm:b.dataset.cat===state.cat));
 if(!first){const u=new URLSearchParams;for(const k of ['device','test'])if(q.has(k))u.set(k,q.get(k));for(const [k,v] of Object.entries(state))if(v)u.set(k,v===true?'1':v);history.replaceState(null,'',u.size?'?'+u:location.pathname)}
 wake();
}
// 川はつながっているので、画面に近い方の位置に置き直す
const wrap=y=>{if(!loopH)return y;const m=cam+H/2;return y-Math.round((y-m)/loopH)*loopH};
const order=['建築物特化系','建築錯視・空間変形系','数理・パーティクル系','幾何学・空間構造系','物理シミュレーション系','光学・マテリアル系','人体・生命・生物表現系','映像変換・トランジション系','特殊演出・インタラクティブ系','実験的表現・数理アート系'];
for(const c of ['',...order.filter(c=>works.some(w=>w.category===c)),...new Set(works.map(w=>w.category).filter(c=>!order.includes(c)))])$('flows').append(h('button',{type:'button','data-cat':c,onclick:()=>{state.cat=c;show()}},c?c.replace(/系$/,''):'すべて'));
$('flows').append(h('button',{type:'button','data-pm':'1',onclick:()=>{state.pm=!state.pm;show()}},'PM特化'));
$('search').value=state.q;$('search').oninput=e=>{state.q=e.target.value;show()};

// ───── 選ぶ
const root='../../';
function pick(it){
 if(picked===it)return;picked=it;const w=it.w,k=fit(w),main=w.links.filter(l=>l.main),rest=w.links.filter(l=>!l.main);
 const link=(l,c)=>{const ui=(k==='ok'||k==='warn')&&device!=='desktop'?(l.href.includes('?')?'&':'?')+'ui='+device:'',a=h('a',{href:root+l.href+ui,className:c},l.label);if(l.download)a.download=l.download;if(k==='warn'&&c)a.onclick=e=>{e.preventDefault();ask(a.href)};return a};
 // 重くて動かないかもしれない作品は、開く前に一度たしかめる
 const ask=url=>{const go=h('a',{href:url,className:'main'},'それでも開く');$('work').replaceChildren(h('small',{},'No.'+w.no+' '+w.name),h('h1',{id:'work-name',className:'ask'},'動作しない可能性があります'),h('p',{},`この作品は処理が重く、${short}では動きが止まったり、画面が閉じたりすることがあります。`),h('div',{className:'go'},go,h('button',{type:'button',onclick:leave},'やめる')));go.focus({preventScroll:true})};
 $('work').replaceChildren(...[h('small',{},'No.'+w.no),h('h1',{id:'work-name',tabIndex:-1},w.name,!!w.ja&&h('span',{},w.ja)),h('p',{},w.text),h('p',{className:'about'},[w.category,...w.tags].join('、')),
  k!=='ok'&&h('p',{className:'about'},k==='no'?`${short}版では動作しません。`:k==='warn'?`${short}では動作しない可能性があります。`:`${short}用の操作画面は準備中です。今はPC用の画面で開きます。`),
  h('div',{className:'go'},...(k==='no'?[]:[...main.map(l=>link(l,'main')),...rest.map(l=>link(l,''))]),h('button',{type:'button',onclick:leave},'戻る'))].filter(Boolean));
 $('work').hidden=false;document.body.classList.add('picked');$('work').offsetWidth;$('work').classList.add('on');$('work-name').focus({preventScroll:true});$('work-name').style.outline='none';vel=0;goal=null;wake();
}
function leave(){if(!picked)return;const b=picked.b;picked=null;document.body.classList.remove('picked');$('work').classList.remove('on');$('work').hidden=true;b.focus({preventScroll:true});wake()}
addEventListener('keydown',e=>{if(e.key==='Escape')leave();if(e.target===$('search')||picked)return;const d={ArrowDown:.4,ArrowUp:-.4,PageDown:.85,PageUp:-.85}[e.key];if(d){e.preventDefault();goal=(goal??cam)+d*H;wake()}});

// ───── 触れる：動かす・かき混ぜる
const stage=$('stage'),ptr={x:-1e4,y:-1e4,seen:false,down:false,moved:0,id:0},wakeTrail=Array.from({length:8},()=>[0,0,0,0]);let head=0,lastStir=0;
const stir=(x,y,dx,dy)=>{const now=performance.now();if(now-lastStir>45){head=(head+1)%8;lastStir=now;wakeTrail[head]=[x,y+cam,0,0]}const t=wakeTrail[head];t[2]=clamp(t[2]+dx,-160,160);t[3]=clamp(t[3]+dy,-160,160)};
const under=(x,y)=>{let best=null,bd=1;for(const it of items){if(!it.on||it.a<.3)continue;const d=Math.max(Math.abs(x-it.sx)/(it.s*.46),Math.abs(y-it.sy)/(it.s*.27));if(d<bd){bd=d;best=it}}return best};
stage.addEventListener('pointerdown',e=>{ptr.down=true;ptr.moved=0;ptr.id=e.pointerId;ptr.x=e.clientX;ptr.y=e.clientY;ptr.seen=true;vel=0;goal=null;stage.setPointerCapture(e.pointerId);wake()});
stage.addEventListener('pointermove',e=>{const dx=ptr.seen?e.clientX-ptr.x:0,dy=ptr.seen?e.clientY-ptr.y:0;ptr.x=e.clientX;ptr.y=e.clientY;ptr.seen=true;stir(ptr.x,ptr.y,dx,dy);if(ptr.down){ptr.moved+=Math.abs(dx)+Math.abs(dy);if(!picked){cam-=dy;vel=vel*.6-dy*60*.4;stage.classList.toggle('drag',ptr.moved>8)}}wake()});
stage.addEventListener('pointerup',e=>{if(ptr.down&&ptr.moved<=8){if(picked)leave();else{const it=under(e.clientX,e.clientY);if(it)pick(it)}}ptr.down=false;stage.classList.remove('drag');if(e.pointerType!=='mouse')ptr.seen=false});
stage.addEventListener('pointercancel',()=>{ptr.down=false;stage.classList.remove('drag');ptr.seen=false});stage.addEventListener('pointerleave',()=>{if(!ptr.down)ptr.seen=false});
addEventListener('wheel',e=>{if(picked||e.ctrlKey)return;const d=e.deltaY*(e.deltaMode===1?18:e.deltaMode===2?H:1);goal=null;cam+=d*.55;vel=clamp(vel+d*3.2,-3200,3200);stir(e.clientX,e.clientY,0,-d*.4);wake()},{passive:true});

// ───── 描く
const NOISE=`uniform float uT;uniform vec4 uW[8];
float psi(vec2 p){return sin(p.x*1.9+uT*.13+1.4*sin(p.y*1.1-uT*.09))+.55*sin(p.y*3.1+uT*.17+1.2*sin(p.x*2.3+uT*.07))+.3*sin((p.x+p.y)*4.7-uT*.21);}
vec2 flow(vec2 p){float e=.02,a=psi(p);return vec2(psi(p+vec2(0,e))-a,a-psi(p+vec2(e,0)))/e*.3;}
vec2 stirred(vec2 p){vec2 s=vec2(0);for(int i=0;i<8;i++){vec2 d=(p-uW[i].xy)/130.;s+=uW[i].zw*exp(-dot(d,d));}return s;}`;
const HASH='float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}';
const IMG=NOISE+`uniform vec2 uV;uniform vec4 uR;uniform float uC,uU;out vec2 uv;out vec2 wp;
void main(){vec2 c=vec2(gl_VertexID&1,gl_VertexID>>1)*1.5-.75;uv=vec2(c.x+.5,.5-c.y);vec2 p=uR.xy+c*uR.z*vec2(1,.5625);wp=p+vec2(0,uC);gl_Position=vec4(p/uV*vec2(2,-2)+vec2(-1,1),0,1);}`;
const IMGF=NOISE+HASH+`uniform sampler2D uA,uB;uniform float uM,uF,uL,uU,uR2,uG;in vec2 uv;in vec2 wp;out vec4 o;
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
void main(){vec2 q=abs(uv-.5)*2.;float d=pow(q.x*q.x*q.x+q.y*q.y*q.y,1./3.);vec2 w=wp/uU;vec2 fl=flow(w*1.6);
 float e=smoothstep(.45,1.15,d)*(1.-uF*.85);vec2 st=stirred(wp)/uR2;
 vec2 p=uv+vec2(fl.x,-fl.y)*(.012*(1.-uF)+.09*e)-vec2(st.x,-st.y/.5625)*(.55*(1.-uF*.7));
 float n=vn(w*5.+fl*.8)*.62+vn(w*13.-fl)*.38;float dd=d+(n-.5)*mix(.75,.12,uF);
 float m=1.-smoothstep(mix(.42,.8,uF),mix(1.12,1.03,uF),dd);m*=1.-smoothstep(1.1,1.42,d);if(m<=.002)discard;
 vec3 c=mix(texture(uA,p).rgb,texture(uB,p).rgb,uM);c=1.-pow(1.-min(c,vec3(1)),vec3(mix(uG,1.,max(0.,uF-.8)*5.)));o=vec4(c*m*m*uL,1);}`;
const DOT=NOISE+`uniform vec2 uV;uniform vec4 uR;uniform float uC,uU,uF,uL,uM,uP,uS,uG;uniform sampler2D uA,uB;out vec3 vc;
float h1(float n){return fract(sin(n)*43758.5453);}
void main(){float id=float(gl_VertexID),life=5.+5.*h1(id*1.31+uS),tt=uT/life+h1(id*2.17+uS),k=floor(tt),a=fract(tt);
 vec2 u=vec2(h1(id*3.7+k*1.9+uS),h1(id*5.3+k*2.7+uS*1.7));vec2 q=(u-.5)*2.;float d=pow(pow(abs(q.x),3.)+pow(abs(q.y),3.),1./3.);
 vec3 c=mix(textureLod(uA,u,2.).rgb,textureLod(uB,u,0.).rgb,uM);c=min(c*uG,vec3(1));float l=max(c.r,max(c.g,c.b));
 vec2 p=uR.xy+vec2(q.x,-q.y)*.5*uR.z*vec2(1,.5625)+vec2(0,uC);float go=a*uU*.85*(1.-uF*.75);
 for(int i=0;i<6;i++){vec2 f=flow(p/uU*1.6);p+=f*go/6.*(.6+.8*h1(id*7.1));}
 p+=stirred(p)*1.5*smoothstep(0.,.25,a);
 vec2 s=(p-vec2(0,uC))/uV;float show=smoothstep(.12,.4,l)*smoothstep(.25,.9,d+a*.6);
 float fade=smoothstep(0.,.18,a)*(1.-smoothstep(.55,1.,a));vc=c/max(l,.2)*fade*show*uL*(.35+.65*l);
 gl_Position=show*fade<.01?vec4(3,3,0,1):vec4(s*vec2(2,-2)+vec2(-1,1),0,1);gl_PointSize=uP*(.7+1.5*pow(h1(id*9.7),6.));}`;
const DOTF='in vec3 vc;out vec4 o;void main(){vec2 p=gl_PointCoord-.5;float a=smoothstep(.5,.1,length(p));o=vec4(vc*a*.55,1);}';
const FADE='uniform sampler2D uA;uniform vec2 uO;uniform float uK;in vec2 uv;out vec4 o;void main(){vec2 p=uv+uO;vec3 c=p.y<0.||p.y>1.?vec3(0):texture(uA,p).rgb;o=vec4(max(c*uK-.0012,0.),1);}';
const COMP='uniform sampler2D uA;in vec2 uv;out vec4 o;void main(){vec3 c=texture(uA,uv).rgb;o=vec4(1.-exp(-c*1.9),1);}';
const FV='out vec2 uv;void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);uv=p*.5+.5;gl_Position=vec4(p,0,1);}';

let gl,P={},buf=[],trail=false,raf=0,last=0,time=100+Math.random()*400,scale=1,slow=16,count=0,idle=0,blank,ready=false;
function start(){
 gl=context(stage,{alpha:false});P={img:program(gl,IMG,IMGF),dot:program(gl,DOT,DOTF),fade:program(gl,FV,FADE),comp:program(gl,FV,COMP)};gl.bindVertexArray(gl.createVertexArray());blank=texture(gl);
 trail=!!gl.getExtension('EXT_color_buffer_float')||!!gl.getExtension('EXT_color_buffer_half_float');
}
function size(){
 const w=innerWidth,hh=innerHeight,max=device==='phone'?1.1e6:2.6e6,s=Math.min(devicePixelRatio||1,2,Math.sqrt(max/(w*hh)))*scale,cw=Math.max(2,Math.round(w*s)),ch=Math.max(2,Math.round(hh*s));if(stage.width===cw&&stage.height===ch)return false;
 stage.width=cw;stage.height=ch;for(const b of buf){gl.deleteTexture(b.t);gl.deleteFramebuffer(b.f)}buf=[];
 if(trail)for(let i=0;i<2;i++){const t=gl.createTexture(),f=gl.createFramebuffer(),bw=Math.ceil(cw/2),bh=Math.ceil(ch/2);gl.bindTexture(gl.TEXTURE_2D,t);gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA16F,bw,bh);for(const [a,b] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,a,b);
  gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE){trail=false;buf=[];break}gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT);buf.push({t,f,w:bw,h:bh})}
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);return true;
}
// 絵：近い作品だけ読み込み、近い順に動画を再生する
const mini=document.createElement('canvas');mini.width=32;mini.height=18;const mc=mini.getContext('2d',{willReadFrequently:true});
// 暗い作品は明るさを少し持ち上げ、暗がりの中でも見つけられるようにする
const gain=im=>{mc.drawImage(im,0,0,32,18);const d=mc.getImageData(0,0,32,18).data;let l=0;for(let i=0;i<d.length;i+=4)l+=Math.max(d[i],d[i+1],d[i+2])/255;l/=576;return clamp(.24/Math.max(l,.02),.82,2.1)};
let loading=0;
function image(it){if(it.tex||it.req||loading>5)return;it.req=true;loading++;const im=new Image;im.src=`../thumbs/${it.w.no}.webp`;im.decode().then(()=>{if(!gl)return;it.tex=texture(gl,im,{mip:true,wrap:gl.MIRRORED_REPEAT});it.g=gain(im);it.born=time}).catch(()=>{it.tex=blank}).finally(()=>{loading--;wake()})}
function play(it){
 if(it.v||it.bad||still)return;const v=document.createElement('video');Object.assign(v,{muted:true,loop:true,playsInline:true,preload:'auto',src:`../clips/${it.w.no}.mp4`});v.setAttribute('playsinline','');v.setAttribute('muted','');v.onerror=()=>{it.bad=true;stop(it)};it.v=v;it.m=0;it.at=-1;v.play().catch(()=>{});
}
function stop(it){const v=it.v;if(!v)return;it.v=null;it.m=0;v.onerror=null;v.pause();v.removeAttribute('src');v.load();if(it.vt){gl.deleteTexture(it.vt);it.vt=null}}
function videos(near){
 const keep=new Set(near.slice(0,LIVE));for(const it of items)if(it.v&&!keep.has(it)&&!near.slice(0,LIVE+3).includes(it))stop(it);
 let n=items.filter(i=>i.v).length;for(const it of keep)if(!it.v&&it.tex&&n<LIVE+3){play(it);n++}
 for(const it of near){const v=it.v;if(!v)continue;if(v.paused&&!document.hidden)v.play().catch(()=>{});if(v.readyState<2||v.currentTime===it.at)continue;it.at=v.currentTime;
  if(!it.vt)it.vt=texture(gl,v,{wrap:gl.MIRRORED_REPEAT});else{gl.bindTexture(gl.TEXTURE_2D,it.vt);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,v)}}
}
const uni=(p,name,...v)=>{const l=p.u[name];if(l)gl['uniform'+v.length+'f'](l,...v)},tex=(p,name,i,t)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t);if(p.u[name])gl.uniform1i(p.u[name],i)};
function frame(dt){
 time+=dt;const ease=k=>1-Math.exp(-dt*k),before=cam;
 if(goal!=null){cam+=(goal-cam)*ease(6);if(Math.abs(goal-cam)<.5)goal=null}else if(!ptr.down&&!picked){cam+=vel*dt;vel*=Math.exp(-dt*3.2);if(!still&&loopH)cam+=dt*9}
 if(!loopH&&!ptr.down)cam+=(0-cam)*ease(4);
 // 近づいた作品（指の端末では画面の中央）が像を結ぶ
 for(const it of items){it.sx=it.x;it.sy=wrap(it.y)-cam}
 const near0=picked||(ptr.down&&ptr.moved>8?null:ptr.seen&&!coarse?under(ptr.x,ptr.y):coarse?under(W/2,H*.46):null);stage.classList.toggle('on-work',!!near0&&!picked);
 const wide=W>760&&W>H,ps=wide?Math.min(W*.66,(H-90)*1.72):Math.min(W*1.08,H*.8),px=wide?W-ps*.5-W*.005:W/2,py=wide?H*.47:Math.max(H*.27,ps*.29+40);
 for(const it of items){
  const me=it===picked,mv=ease(me||picked?4.2:2.6);let tx=it.tx,ty=it.ty,ts=it.ts;if(me){tx=px;ty=py+cam;ts=ps}
  if(!it.on){tx=it.x;ty=it.y;ts=it.s*1.02}
  if(me)it.y=wrap(it.y);else if(it.on){const y=wrap(ty);it.y=wrap(it.y);if(Math.abs(y-it.y)>H*2.5)it.y=y;ty=y}
  it.x+=(tx-it.x)*mv;it.y+=(ty-it.y)*mv;it.s+=(ts-it.s)*mv;
  it.a+=((it.on?(picked&&!me?.1:1):0)-it.a)*ease(it.on?2.4:3.2);it.f+=((it===near0?(me?1:.8):0)-it.f)*ease(me?4:3.4);
  if(it.v)it.m=it.vt?Math.min(1,(it.m||0)+dt*1.4):0;it.sx=it.x;it.sy=(me?it.y:wrap(it.y))-cam}
 const seen=items.filter(it=>it.a>.004&&it.sy>-it.s*.45&&it.sy<H+it.s*.45),cy=H/2,dist=it=>it===picked?-1:Math.hypot((it.sx-W/2)*.5,it.sy-cy),near=[...seen].sort((a,b)=>dist(a)-dist(b));
 for(const it of near)if(!it.tex)image(it);if(loopH||true)for(const it of items)if(!it.tex&&it.on&&it.sy>-H&&it.sy<H*2)image(it);
 videos(near.filter(i=>i.on));
 for(const t of wakeTrail){t[2]*=Math.exp(-dt*1.9);t[3]*=Math.exp(-dt*1.9)}
 const trailArr=new Float32Array(wakeTrail.flat()),S=stage.width/W;
 const common=p=>{gl.useProgram(p.p);uni(p,'uT',time);uni(p,'uV',W,H);uni(p,'uC',cam);uni(p,'uU',unit);if(p.u['uW[0]'])gl.uniform4fv(p.u['uW[0]'],trailArr)};
 const each=(p,fn)=>{for(const it of seen){if(!it.tex)continue;const up=Math.min(1,(time-it.born)*.8);uni(p,'uR',it.sx,it.sy,it.s,0);uni(p,'uF',it.f);uni(p,'uG',it.g||1);uni(p,'uL',it.a*up);const m=it.vt?it.m*it.m*(3-2*it.m):0;uni(p,'uM',m);tex(p,'uA',0,it.tex);tex(p,'uB',1,it.vt||it.tex);fn(it)}};
 // 粒：半分の解像度の別の面に描き、少しずつ消して筋にする
 gl.disable(gl.BLEND);
 if(trail){const [a,b]=buf;gl.bindFramebuffer(gl.FRAMEBUFFER,b.f);gl.viewport(0,0,b.w,b.h);const p=P.fade;gl.useProgram(p.p);tex(p,'uA',0,a.t);uni(p,'uO',0,-(cam-before)/H);uni(p,'uK',Math.exp(-dt*1.4));gl.drawArrays(gl.TRIANGLES,0,3)}
 else{gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,stage.width,stage.height);gl.clearColor(.0196,.0235,.0314,1);gl.clear(gl.COLOR_BUFFER_BIT)}
 const dots=()=>{gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);common(P.dot);uni(P.dot,'uP',Math.max(1,(trail?1.05:1.7)*S));each(P.dot,it=>{uni(P.dot,'uS',it.i*.37);gl.drawArrays(gl.POINTS,0,GRAINS)})};
 if(trail){dots();gl.disable(gl.BLEND);gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,stage.width,stage.height);gl.clearColor(.0196,.0235,.0314,1);gl.clear(gl.COLOR_BUFFER_BIT)}
 gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_COLOR);common(P.img);each(P.img,it=>{uni(P.img,'uR2',it.s);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)});
 if(trail){const p=P.comp;gl.useProgram(p.p);tex(p,'uA',0,buf[1].t);gl.drawArrays(gl.TRIANGLES,0,3);buf.reverse()}else dots();
 const foot=H-$('flows').offsetHeight+44;
 for(const it of items){const vis=it.on&&!picked&&it.sy>-it.s*.4&&it.sy<H+it.s*.4,o=vis?it.a*clamp((it.sy+it.s*.155-66)/50,0,1)*clamp((foot-it.sy-it.s*.155-40)/50,0,1)*(it.f>.3?1:.86):0,key=o<.01?0:1;
  if(key||it.lab){it.b.style.opacity=o.toFixed(2);it.b.style.pointerEvents=o>.5?'auto':'none';it.b.style.transform=`translate(${clamp(it.sx-it.s*.36,10,W-190).toFixed(1)}px,${(it.sy+it.s*.155).toFixed(1)}px)`;it.lab=key}}
}
function loop(now){
 raf=requestAnimationFrame(loop);const ms=now-last;last=now;if(ms<=0)return;frame(Math.min(ms/1000,.05));
 if(++count>30&&ready){slow=slow*.95+ms*.05;if(slow>25&&scale>.5&&count>70){scale*=.8;count=0;slow=16;if(size())frame(0)}}
 if(still&&++idle>120){cancelAnimationFrame(raf);raf=0}
}
function wake(){idle=0;if(!raf&&gl&&!document.hidden){last=performance.now();raf=requestAnimationFrame(loop)}}
document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelAnimationFrame(raf);raf=0;for(const i of items)i.v?.pause()}else wake()});
addEventListener('resize',()=>{if(!gl)return;layout();if(size())frame(0);wake()});
const KEY='af-space';addEventListener('pagehide',()=>{try{sessionStorage.setItem(KEY,JSON.stringify([location.search,cam]))}catch{}for(const i of items)if(i.v)stop(i)});
addEventListener('pageshow',e=>{if(e.persisted)wake()});
const giveUp=e=>{console.warn(e);cancelAnimationFrame(raf);gl=null;location.replace($('plain').href)};
stage.addEventListener('webglcontextlost',e=>{e.preventDefault();location.reload()});

show(true);try{const [s,c]=JSON.parse(sessionStorage.getItem(KEY)||'[]');if(s===location.search&&loopH)cam=c}catch{}
try{start();size();frame(0);wake();setTimeout(()=>ready=true,2500)}catch(e){giveUp(e)}
if(q.has('test'))window.__space={frame,items,pick,leave,show,state,get cam(){return cam},set cam(v){cam=v},stop(){cancelAnimationFrame(raf);raf=1},stir,ptr,live:()=>items.filter(i=>i.v).length,err:()=>gl.getError()};
