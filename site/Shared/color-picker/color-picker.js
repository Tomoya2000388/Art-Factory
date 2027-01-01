// 全作品で共通の色選び。もとは No.P-0001 Color Palette Manager の色の欄。使い方は docs/color-picker.md。
// <head> で読み込むだけで、ページの中の <input type="color"> を押した時に、ブラウザやOSの標準のカラーパネルの代わりにこれが開く。
// 標準のパネルは、MacのSafariで「カラーパネルを表示…」から色を変えると固まることがあった（2027-01-01）。
// 選んでいる間は input、離した時に change を、元の <input> に送る。作品側の書き方は標準の時と同じでよい。
(()=>{
'use strict';
if(window.afColorPicker)return;
const TAG='af-color-picker',KEY='artfactory:color-picker:recent:v1',BASIC=['#FF3B30','#FF8A00','#FFD400','#16D45C','#00D9FF','#2F6BFF','#7A3DFF','#FF43C0','#FFFFFF','#808080','#000000'];
const CSS=`:host{all:initial;position:fixed;inset:auto;margin:0;padding:0;border:0;background:none;overflow:visible;z-index:2147483647;color-scheme:dark;font:400 13px/1.4 Archivo,"Hiragino Sans","Yu Gothic UI","Noto Sans JP",sans-serif;font-variant-numeric:tabular-nums}
*{box-sizing:border-box;-webkit-tap-highlight-color:transparent}
.box{width:276px;max-height:calc(100dvh - 16px);overflow:auto;display:grid;gap:10px;padding:12px;background:#000;color:#f5f4f0;border:1px solid rgba(245,244,240,.38);user-select:none;-webkit-user-select:none}
.head{display:flex;align-items:center;gap:8px;min-height:28px}.head i{width:28px;height:28px;flex:none;border:1px solid rgba(245,244,240,.38)}.head b{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:13px}
button,input{font:inherit;color:inherit;border-radius:0;margin:0}
button{min-height:36px;padding:0 10px;background:none;border:1px solid rgba(245,244,240,.38);cursor:pointer;white-space:nowrap}
button:active{background:#f5f4f0;color:#111}
.x{width:36px;padding:0;font-size:20px;line-height:1}
:focus-visible{outline:2px solid #f5f4f0;outline-offset:2px}
.sv{position:relative;height:168px;touch-action:none;cursor:crosshair}.sv u{position:absolute;width:20px;height:20px;margin:-10px;border:2px solid #fff;border-radius:50%;box-shadow:0 0 0 1px #000,inset 0 0 0 1px #000;pointer-events:none}
.hue{position:relative;height:28px;touch-action:none;cursor:ew-resize;background:linear-gradient(90deg,#f00,#ff0 16.67%,#0f0 33.33%,#0ff 50%,#00f 66.67%,#f0f 83.33%,#f00)}.hue u{position:absolute;top:-3px;bottom:-3px;width:10px;margin-left:-5px;background:#fff;border:2px solid #000;pointer-events:none}
.row{display:flex;gap:6px}input{flex:1;width:0;min-width:0;height:36px;padding:0 8px;background:#000;border:1px solid rgba(245,244,240,.17);user-select:text;-webkit-user-select:text}.hex{font-size:16px;font-weight:700}.bad{border-color:#ffd27a}
.rgb{align-items:center}.rgb span{width:30px;color:#b4b7b6}.rgb input{text-align:center}
.chips{display:grid;grid-template-columns:repeat(11,1fr);gap:4px}.chips button{min-height:0;height:auto;aspect-ratio:1;padding:0;border:1px solid rgba(245,244,240,.3)}
.chips:empty{display:none}
:host(.sheet) .box{width:100vw;padding:12px 16px calc(12px + env(safe-area-inset-bottom));border-width:1px 0 0;gap:12px}:host(.sheet) .sv{height:min(150px,22dvh)}:host(.sheet) .hue{height:36px}:host(.sheet) .x,:host(.sheet) button{min-height:44px}:host(.sheet) .x{width:44px}:host(.sheet) input{height:44px;font-size:16px}:host(.sheet) .chips{gap:6px}:host(.sheet) .chips button{min-height:0}
:host(.touch) .x{width:44px;min-height:44px}:host(.touch) input{font-size:16px}`;

/* ---------- 色の計算 ---------- */
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const toRgb=x=>[1,3,5].map(i=>parseInt(x.slice(i,i+2),16)),toHex=a=>'#'+a.map(v=>clamp(Math.round(v),0,255).toString(16).padStart(2,'0')).join('').toUpperCase();
const toHsv=x=>{const [r,g,b]=toRgb(x).map(v=>v/255),M=Math.max(r,g,b),d=M-Math.min(r,g,b);return [!d?0:60*(M===r?((g-b)/d+6)%6:M===g?(b-r)/d+2:(r-g)/d+4),M?d/M*100:0,M*100]};
const fromHsv=([h,s,v])=>{s/=100;v/=100;const f=n=>{const k=(n+h/60)%6;return (v-v*s*Math.max(0,Math.min(k,4-k,1)))*255};return toHex([f(5),f(3),f(1)])};
const parse=t=>{let v=String(t).trim().normalize('NFKC').replace(/^#/,'');if(/^[0-9a-f]{3}$/i.test(v))v=[...v].map(c=>c+c).join('');return /^[0-9a-f]{6}$/i.test(v)?'#'+v.toUpperCase():null};

/* ---------- 画面の部品 ---------- */
const el=(tag,props={},...kids)=>{const e=document.createElement(tag);for(const [k,v] of Object.entries(props))k in e?e[k]=v:e.setAttribute(k,v);e.append(...kids.filter(Boolean));return e};
const list=r=>{const a=r.getRootNode();return [...a.querySelectorAll('input[type=color]')]};
const nameOf=i=>(i.getAttribute('aria-label')||i.labels?.[0]?.textContent||i.title||'').trim();
let host=null,ui=null,now=null,hsv=[0,0,0],hex='#000000',dragging=false,timer=0,frame=0,shut=null;

function build(){
 host=document.createElement(TAG);host.setAttribute('role','dialog');for(const [k,v] of [['display','block'],['visibility','visible'],['opacity','1'],['pointer-events','auto'],['transform','none']])host.style.setProperty(k,v,'important'); // 作品側の「ほかは隠す」指定に負けない
 const root=host.attachShadow({mode:'open'});
 try{const s=new CSSStyleSheet;s.replaceSync(CSS);root.adoptedStyleSheets=[s]}catch{root.append(el('style',{textContent:CSS}))}
 ui={chip:el('i'),title:el('b'),sv:el('div',{className:'sv',tabIndex:0,role:'group','aria-label':'鮮やかさと明るさ（矢印キーで調整）'},el('u')),hue:el('div',{className:'hue',tabIndex:0,role:'slider','aria-label':'色相','aria-valuemin':0,'aria-valuemax':359},el('u')),
  hex:el('input',{className:'hex',type:'text',maxLength:9,autocomplete:'off',spellcheck:false,'aria-label':'カラーコード'}),rgb:['赤','緑','青'].map(n=>el('input',{type:'text',inputMode:'numeric',maxLength:3,autocomplete:'off','aria-label':n})),basic:el('div',{className:'chips'}),recent:el('div',{className:'chips'})};
 const close_=el('button',{type:'button',className:'x',textContent:'×','aria-label':'閉じる',onclick:()=>close(true)}),copy=el('button',{type:'button',textContent:'コピー',onclick:async()=>{try{await navigator.clipboard.writeText(hex);copy.textContent='済み'}catch{ui.hex.select();copy.textContent='⌘C'}setTimeout(()=>{copy.textContent='コピー'},1200)}});
 const eye='EyeDropper' in window&&el('button',{type:'button',textContent:'拾う',title:'画面から色を拾う',onclick:async()=>{try{const v=(await new EyeDropper().open()).sRGBHex;const c=parse(v)||toHex(v.match(/\d+/g).slice(0,3).map(Number));pick(c)}catch{}}});
 ui.basic.append(...BASIC.map(chip));
 root.append(el('div',{className:'box'},el('div',{className:'head'},ui.chip,ui.title,close_),ui.sv,ui.hue,el('div',{className:'row'},ui.hex,eye,copy),el('div',{className:'row rgb'},el('span',{textContent:'RGB'}),...ui.rgb),ui.basic,ui.recent));
 drag(ui.sv,(x,y)=>{hsv=[hsv[0],x*100,100-y*100]});drag(ui.hue,x=>{hsv=[x*359.99,hsv[1],hsv[2]]});
 ui.hex.onchange=()=>{const c=parse(ui.hex.value);ui.hex.classList.toggle('bad',!c);if(c)pick(c)};ui.hex.oninput=()=>ui.hex.classList.remove('bad');ui.hex.onfocus=()=>ui.hex.select();
 for(const i of ui.rgb){i.onfocus=()=>i.select();i.onchange=()=>{const v=ui.rgb.map(q=>/^\d+$/.test(q.value)?+q.value:NaN),ok=v.every(n=>n<=255);i.classList.toggle('bad',!ok);if(ok)pick(toHex(v))}}
 // 中の操作を、作品側の「入力欄が変わった」処理に拾わせない
 for(const t of ['input','change','click','dblclick','contextmenu','wheel','paste','copy','cut'])host.addEventListener(t,e=>e.stopPropagation());
}
function chip(c){const b=el('button',{type:'button',title:c,'aria-label':c,onclick:()=>pick(c)});b.style.background=c;return b}
function drag(box,f){
 let id=null;const at=e=>{const r=box.getBoundingClientRect();if(!r.width||!r.height)return;f(clamp((e.clientX-r.left)/r.width,0,1),clamp((e.clientY-r.top)/r.height,0,1));live()};
 box.addEventListener('pointerdown',e=>{if(id!==null||e.button)return;id=e.pointerId;e.preventDefault();box.focus({preventScroll:true});try{box.setPointerCapture(id)}catch{}dragging=true;at(e)});
 box.addEventListener('pointermove',e=>{if(e.pointerId===id)at(e)});
 const end=e=>{if(e.pointerId!==id)return;id=null;dragging=false;done()};box.addEventListener('pointerup',end);box.addEventListener('pointercancel',end);
}

/* ---------- 元の入力欄とのやりとり ---------- */
// 変えるたびに画面を作り直す作品では、元の入力欄が新しいものに入れ替わる。同じ名前・同じ順番の欄を探し直す
function target(){
 if(!now)return null;if(now.el.isConnected)return now.el;
 const all=[...now.root.querySelectorAll('input[type=color]')],e=now.id?all.find(i=>i.id===now.id):all.filter(i=>nameOf(i)===now.name)[now.nth];return e?(now.el=e):null;
}
function send(type){const e=target();if(!e){close();return}if(type==='input')e.value=hex.toLowerCase();e.dispatchEvent(new Event(type,{bubbles:true,composed:type==='input'}))}
function show(){
 const at=document.activeElement===host?host.shadowRoot.activeElement:null;ui.chip.style.background=hex;ui.sv.style.background=`linear-gradient(0deg,#000,transparent),linear-gradient(90deg,#fff,hsl(${hsv[0]} 100% 50%))`;
 ui.sv.firstChild.style.left=hsv[1]+'%';ui.sv.firstChild.style.top=100-hsv[2]+'%';ui.hue.firstChild.style.left=hsv[0]/3.6+'%';ui.hue.setAttribute('aria-valuenow',Math.round(hsv[0])%360);
 if(at!==ui.hex)ui.hex.value=hex;toRgb(hex).forEach((v,i)=>{if(at!==ui.rgb[i])ui.rgb[i].value=v});
}
// 描画の重い作品でも詰まらないよう、送るのは1コマに1回まで
function live(){const c=fromHsv(hsv);if(c!==hex){hex=c;now.dirty=true;if(!frame)frame=requestAnimationFrame(()=>{frame=0;if(now)send('input')})}show()}
function done(){if(!now)return;if(frame){cancelAnimationFrame(frame);frame=0;send('input')}if(now?.dirty){now.dirty=false;now.used=true;send('change')}}
function set(c){hex=c;const v=toHsv(c);if(!v[1]||!v[2])v[0]=hsv[0];if(!v[2])v[1]=hsv[1];hsv=v}
function pick(c){if(!now)return;if(c!==hex){set(c);now.dirty=true;send('input');done()}if(now){ui.hex.value=hex;for(const q of [ui.hex,...ui.rgb])q.classList.remove('bad');show()}}
// 取り消しや見本の切り替えで、元の色が外から変わった時に追いかける
function follow(){if(!now||dragging||frame)return;const e=target();if(!e){close();return}const v=e.value.toUpperCase();if(v!==hex&&parse(v)){set(v);show()}}

/* ---------- 開く・閉じる ---------- */
const recent=()=>{try{const a=JSON.parse(localStorage.getItem(KEY));return Array.isArray(a)?a.filter(c=>/^#[0-9A-F]{6}$/.test(c)).slice(0,11):[]}catch{return []}};
const remember=c=>{try{localStorage.setItem(KEY,JSON.stringify([c,...recent().filter(x=>x!==c)].slice(0,11)))}catch{}};
function place(){
 if(!now)return;const coarse=matchMedia('(pointer:coarse)').matches,sheet=coarse&&innerWidth<=600;host.classList.toggle('sheet',sheet);host.classList.toggle('touch',coarse);const s=host.style;
 if(sheet){s.left='0';s.top='auto';s.bottom='0';return}
 const e=target(),r=e?.getBoundingClientRect(),b=host.shadowRoot.firstElementChild?.nodeName==='STYLE'?host.shadowRoot.lastElementChild:host.shadowRoot.firstElementChild,w=b.offsetWidth,h=b.offsetHeight,m=8;s.bottom='auto';if(!r||!r.width&&!r.height&&!r.top)return;
 const under=r.bottom+m+h<=innerHeight-m,over=r.top-m-h>=m;let x=r.left,y=under?r.bottom+m:over?r.top-m-h:clamp(r.top,m,Math.max(m,innerHeight-h-m));
 if(!under&&!over)x=r.left-w-m>=m?r.left-w-m:r.right+m; // 上にも下にも入らない時は、横に出す
 s.left=clamp(x,m,Math.max(m,innerWidth-w-m))+'px';s.top=clamp(y,m,Math.max(m,innerHeight-h-m))+'px';
}
function open(e){
 if(e.disabled||e.matches?.(':disabled'))return;if(now)close();if(!host)build();
 const root=e.getRootNode(),name=nameOf(e);now={el:e,root,id:e.id,name,nth:list(e).filter(i=>nameOf(i)===name).indexOf(e),dirty:false,used:false};
 set(parse(e.value)||'#000000');ui.title.textContent=name.replace(/\s*カラーピッカー$/,'')||'色';host.setAttribute('aria-label',ui.title.textContent+'を選ぶ');ui.recent.replaceChildren(...recent().map(chip));for(const q of [ui.hex,...ui.rgb])q.classList.remove('bad');
 // 開いているダイアログの中の色は、そのダイアログの中に置く（外に置くと押せない）
 (e.closest('dialog[open]')||document.fullscreenElement||document.body).append(host);try{host.popover='manual';host.showPopover()}catch{}
 show();place();ui.sv.focus({preventScroll:true});timer=setInterval(follow,200);
}
function close(back=false){
 if(!now)return;const n=now;if(host.shadowRoot.activeElement?.matches('input'))host.shadowRoot.activeElement.blur();if(now&&(frame||n.dirty))done();const e=target();clearInterval(timer);cancelAnimationFrame(frame);frame=0;dragging=false;now=null;if(n.used)remember(hex);host.remove();if(back)e?.focus({preventScroll:true});
}

/* ---------- 標準のパネルを開かせない ---------- */
const colorInput=e=>{const t=e.composedPath()[0];return t instanceof HTMLInputElement&&t.type==='color'?t:null},inside=e=>!!host&&e.composedPath().includes(host);
addEventListener('click',e=>{const i=colorInput(e);if(!i)return;e.preventDefault();if(shut===i){shut=null;return}open(i)},true);
const native=HTMLInputElement.prototype.showPicker;if(native)HTMLInputElement.prototype.showPicker=function(){if(this.type==='color')open(this);else native.call(this)};
addEventListener('pointerdown',e=>{shut=null;if(!now||inside(e))return;const t=target(),i=colorInput(e);if(t&&(i===t||[...t.labels||[]].some(l=>e.composedPath().includes(l))))shut=t;close()},true);
// 文字の入力中は、作品のショートカットを動かさない。取り消し・やり直しだけは作品に渡す
addEventListener('keydown',e=>{
 if(!now)return;const cmd=e.ctrlKey||e.metaKey;if(e.key==='Escape'&&!e.isComposing){e.preventDefault();e.stopImmediatePropagation();close(true);return}
 if(!inside(e))return;const t=e.composedPath()[0],k=e.key.toLowerCase();if(cmd&&(k==='z'||k==='y')){t.matches('input')&&t.blur();return}
 const d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,1],ArrowDown:[0,-1]}[e.key];
 if(d&&(t===ui.sv||t===ui.hue)){e.preventDefault();e.stopImmediatePropagation();const n=e.shiftKey?10:1;hsv=t===ui.sv?[hsv[0],clamp(hsv[1]+d[0]*n,0,100),clamp(hsv[2]+d[1]*n,0,100)]:[clamp(hsv[0]+(d[0]+d[1])*n,0,359.99),hsv[1],hsv[2]];live();return}
 if(t.matches('input')){e.stopImmediatePropagation();if(e.key==='Enter'&&!e.isComposing)t.blur()}
 else if(e.key==='Tab'||t.matches('button')&&(e.key==='Enter'||e.key===' '))e.stopImmediatePropagation();
},true);
addEventListener('keyup',e=>{if(now&&!dragging&&inside(e)){if(now.dirty)done();if(e.composedPath()[0].matches('input'))e.stopImmediatePropagation()}},true);
addEventListener('resize',place);document.addEventListener('scroll',e=>{if(now&&!(e.target===host))place()},true);
document.addEventListener('fullscreenchange',()=>close());addEventListener('pagehide',()=>close());
window.afColorPicker={open,close};
})();
