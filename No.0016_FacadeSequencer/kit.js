// 建物を使う制作ツールの画面と操作。設定の一覧から共通UIの部品を並べ、画像・動画の読み込み、再生、録画、お気に入りをまとめて扱う
import {createStudio,bindRange,bindPalette,bindColor,isShortcut,normalizeHex} from '../No.0000_Home/studio/studio.js?v=20261228-3';
import {analyze,inkRatio} from './building.js?v=20261228-2';
import {SAMPLES} from './samples.js?v=20261228-2';
import {makeZip} from './zip.js?v=20261228-2';

export const FPS=30;
export const f1=v=>v.toFixed(1),f2=v=>v.toFixed(2),pct=v=>Math.round(v*100)+'%',sec=v=>f1(v)+' 秒',px=v=>v+' px',or0=(f,z='なし')=>v=>v?f(v):z;
const $=id=>document.getElementById(id);
const SLOTS={black:['Black','窓などを塗った画像'],line:['Line','窓の細かい線'],nothing:['Nothing','外枠だけ']};
const key=k=>`<span class="af-key">${k}</span>`;

function markup(d){
 return `<div class="af-workspace">
<main class="af-left">
<header class="af-bar"><a class="af-home" href="../No.0000_Home/">← ART FACTORY</a><div class="af-title">${d.title} <small>No.${d.no}</small></div><div class="af-output"></div><div id="af-codec" class="af-codec">MP4 · 確認中</div></header>
<div id="af-stage" class="af-stage"><div id="af-preview" class="af-preview"><canvas id="canvas" width="1920" height="1080" aria-label="${d.title}のプレビュー"></canvas>
<canvas id="edit" hidden aria-label="領域の編集画面"></canvas><div id="handles"></div>
<div id="edit-bar" hidden><span id="tools" style="display:contents"></span><button id="edit-close" type="button">形を閉じる</button><button id="edit-undo" type="button">元に戻す</button><button id="edit-done" type="button" aria-pressed="true">編集を終える</button></div>
<div id="busy" role="status" hidden>建物を読み取っています…</div>
<div id="toast" class="af-hint" role="status"></div><div id="error" class="af-overlay" hidden><h2>描画を開始できませんでした</h2><p id="error-text"></p></div></div></div>${d.below||''}
</main>
<aside id="af-console" class="af-console" aria-label="制作コンソール">
<section class="af-rec"><div class="af-rec-heading">RECORDING CONSOLE <span id="af-state" class="af-badge" role="status">CHECKING</span></div><div class="af-clock"><div><small>ELAPSED TIME (SEC)</small><output id="af-time" class="af-time">00.00</output></div><div class="af-spec"><span>1920 × 1080</span><span>30 FPS / MP4</span></div></div><button id="af-record" class="af-record" type="button" disabled>● 録画開始 (SPACE)</button><p class="af-note">最初のコマから1コマずつ書き出すので、重い設定でもコマ落ちしません。</p><p id="af-status" class="af-status" role="status"></p></section>
<div class="af-settings">
<section class="af-section"><h2 class="af-section-title">建物の画像</h2>
<div class="af-control"><div class="fk-grid" style="--cols:1;margin-top:0"><button id="pick-all" type="button">Black・Line・Nothingをまとめて読み込む</button></div><input id="files" type="file" accept="image/*,.svg" multiple hidden>
<div id="slots" class="fk-slots"></div><p id="found" class="af-note"></p>
<p class="af-note">PNG・JPEG・SVGが使えます。ドラッグ＆ドロップでも読み込めます。画像は外部に送信されません。</p></div>
<div class="af-control"><div class="af-row">見本の建物</div><div id="samples" class="fk-grid" style="--cols:2"></div></div>
<div class="af-control"><div class="af-row">領域の読み取り方</div><div id="sources" class="fk-grid"></div><div class="fk-grid" style="--cols:1"><button id="edit-open" type="button">領域を足す・消す ${key('E')}</button></div></div>
<div class="af-control"><div class="af-row">出力サイズ</div><div id="fits" class="fk-grid" style="--cols:2"></div></div>
</section>
${d.styles?`<section class="af-section"><h2 class="af-section-title">${d.styleTitle||'動きのタイプ'}（${Object.keys(d.styles).length}種類）</h2>
<div class="af-control"><div class="af-row"><span id="now"></span><span class="af-key">1–9・V</span></div><p id="style-note" class="af-note"></p><div id="styles" class="fk-kinds"></div>
<div class="fk-grid" style="--cols:2"><button id="random" type="button">おまかせ ${key('N')}</button><button id="reset" type="button">初期値に戻す ${key('R')}</button></div>
<div class="fk-seed"><label for="seed">シード（ばらつき方）</label><input id="seed" type="text" inputmode="numeric" maxlength="6" autocomplete="off"><button id="reseed" type="button">変える ${key('S')}</button></div></div></section>`:''}
<section class="af-section"><h2 class="af-section-title">再生・書き出し</h2>
<div class="af-control"><label for="frame">再生位置<output id="frame-value"></output></label><input id="frame" type="range" min="0" max="60" step="1" value="0"></div>
<div class="af-control af-buttons"><button id="restart" type="button">最初から ${key('T')}</button><button id="pause" type="button"></button></div>
<div id="play-items"></div>
<div class="af-control"><div class="fk-grid" style="--cols:1;margin-top:0"><button id="shot" type="button">1回ぶんをMP4で書き出す</button></div><p id="shot-note" class="af-note"></p></div>
</section>
<div id="sections" style="display:contents"></div>
<section class="af-section"><h2 class="af-section-title">合成用</h2>
<div class="af-control"><div class="af-row">出力する素材 ${key('M')}</div><div id="outputs" class="fk-grid"></div><p class="af-note" id="output-note"></p></div>
${d.alpha?`<div class="af-control"><div class="fk-grid" style="--cols:2;margin-top:0"><button id="alpha-png" type="button">透過PNG（1枚）</button><button id="alpha-zip" type="button">透過PNG連番（ZIP）</button></div><p class="af-note">連番は1回ぶん・${d.alphaMax||300}枚までです。長い素材は、黒背景のMP4を「スクリーン」や「加算」で重ねる方法が軽く済みます。</p></div>`:''}
</section>
<section class="af-section"><h2 class="af-section-title">設定の保存 <output id="fav-count"></output></h2>
<div class="af-control"><div class="fk-grid" style="--cols:1;margin-top:0"><button id="save-fav" type="button">今の設定をお気に入りに保存</button></div><div id="favs" class="fk-favs"></div>
<div class="fk-grid" style="--cols:2"><button id="save-json" type="button">設定をファイルに保存</button><button id="load-json" type="button">ファイルから読み込む</button></div><input id="json-file" type="file" accept=".json,application/json" hidden></div></section>
<section class="af-section"><h2 class="af-section-title">表示・書き出し</h2><div class="af-control"><div class="fk-grid" style="--cols:1;margin-top:0"><button id="guides" type="button" aria-pressed="true">位置の目印を表示 ${key('H')}</button></div></div><div class="af-control af-buttons"><button type="button" id="af-full">全画面 ${key('F')}</button><button type="button" id="af-png">PNG保存</button></div></section>
</div></aside></div>`;
}
export function save(blob,name){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),60000)}

export function createTool(d){
 document.body.innerHTML=markup(d);
 const FAV_KEY=d.name.toLowerCase()+'_favorites_v1',FAV_MAX=12,styleIds=Object.keys(d.styles||{}),first=styleIds[0];
 const defaults={seed:42,...structuredClone(d.defaults),...(first?{style:first,...structuredClone(d.styles[first].look)}:{})};
 const state={...structuredClone(defaults),output:'normal'};
 let engine=null,failed=false,ready=false,paused=false,frame=0,dirty=true,busy=true,b=null,toastTimer=0,thumbs=[],exporting=false,zipping=false,wasRecording=false,guides=true;
 let pics=null,sampleId=Object.keys(SAMPLES)[0],source='auto',fit='image',edits=[],editing=false,tool='rect',draft=null,hover=null,compare=null;
 const total=()=>Math.max(1,Math.round(d.duration(state)*FPS));
 const recording=()=>['recording','saving'].includes($('af-console').dataset.state);
 function toast(text){const e=$('toast');e.textContent=text;e.style.opacity=1;clearTimeout(toastTimer);toastTimer=setTimeout(()=>{e.style.opacity=0},4000)}
 function fail(e){console.error(e);failed=true;$('error').hidden=false;$('error-text').textContent=(e?.message||String(e))+'\nブラウザのハードウェアアクセラレーション（WebGL2）を有効にして、再読み込みしてください。';studio?.refresh()}
 const locked=()=>{if(studio.active()||zipping){toast('書き出しが終わってから操作してください');return true}return false};

 // ---------- 壁に貼る写真・動画 ----------
 const media={};for(const [id,m] of Object.entries(d.media||{}))media[id]={...m,id,name:''};
 const seek=(v,t)=>new Promise((res,rej)=>{
  t=Math.min(Math.max(0,t%Math.max(.05,v.duration-.02)),Math.max(0,v.duration-.02))+.002;if(!v.seeking&&Math.abs(v.currentTime-t)<.001&&v.readyState>=2){res();return}
  let over=false,sought=false,shown=!v.requestVideoFrameCallback,wait=0;const timer=setTimeout(()=>done(Error('動画の読み込みが止まりました。')),10000);
  const done=e=>{if(over)return;over=true;clearTimeout(timer);clearTimeout(wait);v.onseeked=v.onerror=null;e?rej(e):res()},both=()=>{if(sought&&shown)done()};
  if(!shown)v.requestVideoFrameCallback(()=>{shown=true;both()});
  v.onseeked=()=>{sought=true;both();if(!over)wait=setTimeout(()=>done(),120)};v.onerror=()=>done(Error('動画を読み込めませんでした。'));v.currentTime=t;
 });
 function upload(m){const p=m.video||m.image;if(!engine?.setMedia)return;if(p&&!(m.video&&m.video.readyState<2)){engine.setMedia(m.id,p,p.videoWidth||p.width,p.videoHeight||p.height);m.shown=m.video?.currentTime}dirty=true}
 function dropMedia(m){if(m.video){m.video.pause();m.video.removeAttribute('src');m.video.load();URL.revokeObjectURL(m.url)}m.video=m.image=null;m.name=''}
 async function loadMedia(id,file){
  const m=media[id];if(!file||!m||locked())return false;
  if(file.type.startsWith('image/')||/\.svg$/i.test(file.name)){try{const c=await readImage(file);dropMedia(m);m.image=c;m.own=true}catch{toast('この画像は読み込めませんでした');return false}}
  else{
   const v=document.createElement('video'),url=URL.createObjectURL(file);v.muted=true;v.loop=true;v.playsInline=true;v.preload='auto';v.src=url;
   const ok=await new Promise(r=>{v.onloadeddata=()=>r(v.videoWidth>0);v.onerror=()=>r(false);setTimeout(()=>r(false),15000);v.load()});
   if(!ok){URL.revokeObjectURL(url);toast('この動画は再生できない形式です。H.264のMP4に変換してください');return false}
   dropMedia(m);Object.assign(m,{video:v,url,own:true});
  }
  m.name=file.name;m.onload?.(state);upload(m);mediaUI();queueThumbs();refresh();return true;
 }
 function mediaUI(){for(const m of Object.values(media)){if(!m.canvas)continue;const p=m.video||m.image,g=m.canvas.getContext('2d');m.canvas.width=240;m.canvas.height=p?Math.max(30,Math.min(150,Math.round(240*(p.videoHeight||p.height)/(p.videoWidth||p.width)))):60;if(p)try{g.drawImage(p,0,0,m.canvas.width,m.canvas.height)}catch{}m.text.textContent=m.name||(p?'見本の絵':'未読み込み')}}
 const follow=()=>{for(const m of Object.values(media)){const v=m.video;if(!v)continue;const t=(frame/FPS)%Math.max(.05,v.duration-.02);if(!v.seeking&&Math.abs(v.currentTime-t)>(paused?.02:.2))v.currentTime=t;if(!paused&&v.paused)v.play().catch(()=>{});else if(paused&&!v.paused)v.pause();if(!v.seeking&&v.currentTime!==m.shown)upload(m)}};

 // ---------- 録画（共通モジュール） ----------
 const canvas=$('canvas');
 try{engine=d.engine({canvas,onLost(){fail(Error('描画が中断されました。'))}})}catch(e){fail(e)}
 const studio=createStudio({
  canvas,size:()=>b?{width:b.W,height:b.H}:{width:1920,height:1080},quality:2.2,
  filename:{toString:()=>`${d.name}-${b?.W}x${b?.H}-${state.style||'seq'}-${state.output}-${state.seed}`},
  canRecord:()=>!!engine&&!failed&&!busy&&!!b&&!editing,
  frameLimit:()=>exporting?total():Infinity,
  async prepareFrame(i){
   if(!i)for(const m of Object.values(media))m.video?.pause();
   frame=d.sim?i:i%total();
   for(const m of Object.values(media))if(m.video){await seek(m.video,frame/FPS);upload(m)}
  },
  beforeFrame(){if(!failed)draw()},
  onSave(blob,name,{download}){download(blob,name)}
 });
 function draw(){
  engine.render(Math.floor(frame),state,state.output,recording()?Infinity:4);dirty=!!engine.behind;
  const n=total();$('frame').value=Math.min(n-1,Math.floor(frame));$('frame-value').textContent=`${f2(Math.floor(frame)/FPS)} / ${f2(n/FPS)} 秒`;d.onFrame?.(Math.floor(frame),n);
 }
 function restart(){frame=0;dirty=true;if(paused){paused=false;refresh()}}

 // ---------- 建物の画像 ----------
 const outputSize=p=>{if(fit!=='image')return [1920,1080];const k=Math.min(1,4096/p.width,2304/p.height,Math.sqrt(3840*2160/(p.width*p.height)));return [p.width,p.height].map(v=>Math.max(64,Math.round(v*k/2)*2))};
 // 1920×1080に収めるときは、余白を黒（建物の外）にする
 function place(p,W,H,outer=true){
  if(!p||fit==='image')return p;const k=Math.min(W/p.width,H/p.height),w=Math.round(p.width*k),h=Math.round(p.height*k),c=document.createElement('canvas');c.width=W;c.height=H;
  const g=c.getContext('2d');if(outer){g.fillStyle='#000';g.fillRect(0,0,W,H);g.clearRect((W-w)>>1,(H-h)>>1,w,h)}g.imageSmoothingQuality='high';g.drawImage(p,(W-w)>>1,(H-h)>>1,w,h);return c;
 }
 function setBusy(v){busy=v;$('busy').hidden=!v;studio.refresh()}
 function rebuild(keep){
  setBusy(true);
  setTimeout(()=>{
   try{
    const main=pics.nothing||pics.black||pics.line,[W,H]=outputSize(main),set={};for(const k of Object.keys(SLOTS))set[k]=place(pics[k],W,H);
    b=analyze(set,W,H,{source,edits});b.pictures=set;engine?.setBuilding(b,state);
    if(media.tex&&!media.tex.own){media.tex.image=compare?place(compare,W,H,false):null;upload(media.tex)}
    $('af-preview').style.setProperty('--ratio',W/H);document.querySelector('.af-output').textContent=`OUTPUT: ${W}×${H}px / ${FPS} FPS`;document.querySelector('.af-spec span').textContent=`${W} × ${H}`;
    $('found').textContent=`読み取り結果：窓 ${b.windows.length}・柱と壁 ${b.cells('pier').length}`+(b.windows.length?'':'（窓が見つかりません。「読み取り方」を変えるか、領域を足してください）');
    for(const [k,s] of Object.entries(slotUI)){const p=pics[k],g=s.canvas.getContext('2d');s.canvas.width=180;s.canvas.height=Math.round(180*main.height/main.width);if(p)g.drawImage(p,0,0,s.canvas.width,s.canvas.height);s.label.textContent=p?(p.name||'見本'):'未読み込み'}
    mediaUI();d.onBuilding?.(b,!!keep);if(!keep)frame=0;queueThumbs();
   }catch(e){fail(e)}
   setBusy(false);studio.resize();refresh();if(editing)drawEdit();
  },30);
 }
 async function readImage(file){
  let bmp;
  if(/\.svg$/i.test(file.name)||file.type==='image/svg+xml'){ // SVGは、出力の大きさに合わせて描き直す
   const text=await file.text(),doc=new DOMParser().parseFromString(text,'image/svg+xml'),s=doc.documentElement;if(s.nodeName!=='svg')throw Error('SVGではありません');
   const vb=(s.getAttribute('viewBox')||'').split(/[\s,]+/).map(Number),num=a=>/%/.test(s.getAttribute(a)||'')?0:parseFloat(s.getAttribute(a))||0,w=num('width')||vb[2]||1920,h=num('height')||vb[3]||1080,k=Math.max(1,1920/w);
   if(!s.getAttribute('viewBox'))s.setAttribute('viewBox',`0 0 ${w} ${h}`);s.setAttribute('width',Math.round(w*k));s.setAttribute('height',Math.round(h*k));
   const url=URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(doc)],{type:'image/svg+xml'}));bmp=new Image();
   try{await new Promise((r,j)=>{bmp.onload=r;bmp.onerror=()=>j(Error('SVGを読めません'));bmp.src=url})}finally{URL.revokeObjectURL(url)}
  }else bmp=await createImageBitmap(file);
  const k=Math.min(1,8192/Math.max(bmp.width,bmp.height)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(bmp.width*k));c.height=Math.max(1,Math.round(bmp.height*k));c.getContext('2d').drawImage(bmp,0,0,c.width,c.height);bmp.close?.();c.name=file.name;return c;
 }
 async function loadPictures(files,slot){
  if(locked())return;const next=sampleId?{}:{...pics},left=[];let photo=null;
  try{for(const f of files){const p=await readImage(f),n=f.name.toLowerCase(),k=files.length===1&&slot?slot:Object.keys(SLOTS).find(s=>n.includes(s));if(k)next[k]=p;else if(n.includes('compare'))photo=p;else left.push(p)}}catch{toast('読み込めない画像がありました');return}
  if(left.length===1&&files.length===1&&!photo)next.black=left[0]; // 1枚だけなら、領域の画像とみなす
  else if(left.length){
   const free=['nothing','line','black'].filter(k=>!next[k]);if(left.length!==free.length){toast('どの画像か分かりませんでした。下の枠を押して1枚ずつ選んでください');return}
   left.sort((p,q)=>inkRatio(p)-inkRatio(q)).forEach((p,i)=>{next[free[i]]=p});
  }
  if(photo){compare=photo;if(media.tex){dropMedia(media.tex);media.tex.own=false;media.tex.onload?.(state)}}else if(sampleId){compare=null;if(media.tex&&!media.tex.own)dropMedia(media.tex)}
  if(!Object.keys(next).length){if(pics)rebuild();return}
  const sizes=Object.values(next).map(p=>p.width/p.height);if(Math.max(...sizes)/Math.min(...sizes)>1.01)toast('縦横比の違う画像があります。同じ大きさで書き出した画像を使ってください');
  pics=next;sampleId='';edits=[];rebuild();
 }
 function useSample(id){const s=SAMPLES[id][1]();pics={black:s.black,line:s.line,nothing:s.nothing};compare=s.photo;sampleId=id;edits=[];source='auto';if(media.tex){dropMedia(media.tex);media.tex.own=false}rebuild()}
 const slotUI={};let slotPick='';
 for(const [k,[name,title]] of Object.entries(SLOTS)){const e=document.createElement('button'),c=document.createElement('canvas'),l=document.createElement('small');e.type='button';e.title=title;e.append(c,name,l);e.onclick=()=>{slotPick=k;$('files').multiple=false;$('files').click()};$('slots').append(e);slotUI[k]={canvas:c,label:l}}
 $('pick-all').onclick=()=>{slotPick='';$('files').multiple=true;$('files').click()};
 $('files').onchange=async e=>{const f=[...e.target.files];e.target.value='';if(f.length)await loadPictures(f,slotPick)};
 addEventListener('dragover',e=>e.preventDefault());
 addEventListener('drop',e=>{e.preventDefault();const f=[...(e.dataTransfer?.files||[])],p=f.filter(x=>x.type.startsWith('image/')||/\.svg$/i.test(x.name)),v=f.find(x=>x.type.startsWith('video/'));if(p.length)void loadPictures(p,'');if(v)void loadMedia(Object.keys(media)[0],v);d.onDrop?.(f)});

 // ---------- 領域の編集 ----------
 const TOOLS={rect:'四角を足す',poly:'多角形を足す',erase:'領域を消す'};
 function setEditing(v){if(v&&(locked()||!b))return;editing=v;draft=hover=null;$('edit').hidden=$('edit-bar').hidden=!v;$('handles').hidden=v||!guides;studio.refresh();if(v){mark('tools',tool);drawEdit();toast('ドラッグで囲んだ所が、新しい領域（窓と同じ扱い）になります')}}
 function drawEdit(){
  const e=$('edit'),g=e.getContext('2d'),{W,H}=b,u=W/1920;e.width=W;e.height=H;g.fillStyle='#e9e9ee';g.fillRect(0,0,W,H);if(media.tex?.image){g.globalAlpha=.45;g.drawImage(media.tex.image,0,0,W,H);g.globalAlpha=1}
  g.textAlign='center';g.textBaseline='middle';g.font=`700 ${Math.round(20*u)}px system-ui`;
  for(const r of b.windows){g.beginPath();for(const l of r.loops){l.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.closePath()}g.fillStyle=`hsla(${r.id*47%360},70%,45%,.7)`;g.fill('evenodd');g.fillStyle='#fff';g.fillText(r.id+1,r.cx,r.cy)}
  g.fillStyle='#000c';g.globalAlpha=.8;if(b.pictures.nothing)g.drawImage(b.pictures.nothing,0,0,W,H);g.globalAlpha=1;
  if(draft){g.strokeStyle='#ed454b';g.lineWidth=4*u;g.beginPath();const p=tool==='rect'?box(draft[0],hover||draft[0]):[...draft,...(hover?[hover]:[])];p.forEach(q=>g.lineTo(q[0]*W,q[1]*H));if(tool==='rect')g.closePath();g.stroke()}
  $('edit-close').hidden=tool!=='poly'||!draft||draft.length<3;$('edit-undo').disabled=!edits.length&&!draft;
 }
 const box=(a,c)=>[[a[0],a[1]],[c[0],a[1]],[c[0],c[1]],[a[0],c[1]]],change=e=>{edits=[...edits,e];rebuild(true)};
 const spot=(e,el)=>{const r=el.getBoundingClientRect();return [(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height]},inside=p=>p.map(v=>Math.min(.9999,Math.max(0,v)));
 const closePoly=()=>{const p=draft;draft=hover=null;if(p?.length>2)change({add:p})};
 $('edit').addEventListener('pointerdown',e=>{if(e.button||busy)return;$('edit').setPointerCapture(e.pointerId);const p=inside(spot(e,$('edit')));if(tool==='rect')draft=[p];else if(tool==='poly'){if(draft?.length>2&&Math.hypot((p[0]-draft[0][0])*b.W,(p[1]-draft[0][1])*b.H)<18*b.W/1920)return closePoly();draft=[...(draft||[]),p]}else change({erase:p});drawEdit()});
 $('edit').addEventListener('pointermove',e=>{if(draft){hover=inside(spot(e,$('edit')));drawEdit()}});
 $('edit').addEventListener('pointerup',e=>{if(tool!=='rect'||!draft)return;const a=draft[0],c=inside(spot(e,$('edit')));draft=hover=null;if(Math.abs(a[0]-c[0])*b.W>6&&Math.abs(a[1]-c[1])*b.H>6)change({add:box(a,c)});else drawEdit()});
 const undo=()=>{if(draft){draft.pop();if(!draft.length)draft=null;drawEdit()}else if(edits.length){edits=edits.slice(0,-1);rebuild(true)}};
 $('edit-close').onclick=closePoly;$('edit-undo').onclick=undo;$('edit-done').onclick=()=>setEditing(false);$('edit-open').onclick=()=>setEditing(!editing);

 // ---------- 位置の目印（ドラッグで動かす。録画には映らない） ----------
 function drawHandles(){
  const root=$('handles');root.hidden=editing||!guides;if(root.dragging)return;const list=d.handles?.(state)||[];root.replaceChildren();
  list.forEach((h,i)=>{
   const e=document.createElement('button');e.type='button';e.className='fk-handle';e.style.left=`clamp(14px,${h.at[0]*100}%,calc(100% - 14px))`;e.style.top=`clamp(14px,${h.at[1]*100}%,calc(100% - 14px))`;e.style.setProperty('--c',h.color||'#fff');e.textContent=h.label;e.title=h.title||h.label;
   e.onpointerdown=ev=>{if(ev.button||studio.active())return;ev.preventDefault();ev.stopPropagation();e.setPointerCapture(ev.pointerId);root.dragging=true};
   e.onpointermove=ev=>{if(!root.dragging||!e.hasPointerCapture(ev.pointerId))return;const p=spot(ev,$('canvas')).map(v=>+Math.min(1,Math.max(0,v)).toFixed(4));e.style.left=p[0]*100+'%';e.style.top=p[1]*100+'%';e.moved=true;h.move(p);refresh()};
   e.onpointerup=e.onpointercancel=()=>{const moved=e.moved;root.dragging=e.moved=false;if(moved){h.done?.();refresh()}};if(h.remove)e.ondblclick=()=>{if(!locked()){h.remove();refresh()}};root.append(e);
  });
 }
 $('canvas').addEventListener('pointerdown',e=>{if(!e.button&&b&&!editing&&!studio.active())d.onStage?.(spot(e,$('canvas')),e)});
 $('guides').onclick=()=>{guides=!guides;refresh()};

 // ---------- UI部品 ----------
 function choices(root,items,onPick){for(const [value,label] of Object.entries(items)){const e=document.createElement('button');e.type='button';e.dataset.value=value;e.textContent=label;e.onclick=()=>onPick(value);root.append(e)}}
 function mark(root,value){for(const e of (typeof root==='string'?$(root):root).children)if(e.dataset.value!==undefined)e.setAttribute('aria-pressed',String(e.dataset.value===String(value)))}
 const pals={},shows=[];
 const changed=()=>{if(ready)refresh()};
 function item(root,spec){
  if(typeof spec==='function'){spec(root,tool_);return}
  const [t,...rest]=spec.split(':'),id=rest.join(':'),div=document.createElement('div');div.className='af-control';
  if(t==='n'){div.innerHTML=`<p class="af-note">${id}</p>`;root.append(div);return}
  if(t==='r'){
   const [label,min,max,step,format=String,show]=d.ranges[id];div.innerHTML=`<label for="${id}">${label}<output id="${id}-value"></output></label><input id="${id}" type="range" min="${min}" max="${max}" step="${step}" value="${state[id]}">`;root.append(div);
   bindRange(id,v=>{if(ready&&(studio.active()||zipping)){$(id).value=state[id];return}state[id]=v;changed()},format);if(show)shows.push([div,show]);
  }else if(t==='c'){
   const [label,items,cols=3,note,show]=d.choices[id];div.innerHTML=`<div class="af-row">${label}</div><div class="fk-grid" id="c-${id}" style="--cols:${cols}"></div>${note?`<p class="af-note">${note}</p>`:''}`;root.append(div);
   choices($('c-'+id),items,v=>{if(!locked())set({[id]:v})});if(show)shows.push([div,show]);
  }else if(t==='p'||t==='col'){
   const [label,opt={},show]=d.colors[id];div.id='p-'+id;root.append(div);const on=v=>{state[id]=v;changed()};
   pals[id]=t==='p'?bindPalette(div.id,{colors:state[id],label,onChange:on,...opt}):(()=>{const c=bindColor(div.id,{value:state[id],label,onChange:on,...opt});return {set:v=>c.set([v])}})();if(show)shows.push([div,show]);
  }else if(t==='themes'){
   div.innerHTML=`<div class="af-row">配色 ${key('C')}</div><div id="themes" class="fk-grid" style="--cols:4"></div>`;root.append(div);
   d.themes.forEach(([name,change],i)=>{const e=document.createElement('button'),s=document.createElement('span'),c=Object.values(change).find(Array.isArray);e.type='button';e.dataset.value=i;e.title=e.ariaLabel=name;s.className='fk-swatch';s.style.background=c.length>1?`linear-gradient(135deg,${c})`:c[0];e.append(s);e.onclick=()=>{if(!locked())apply(change)};$('themes').append(e)});
  }else if(t==='m'){
   const m=media[id],e=document.createElement('button'),c=document.createElement('canvas'),l=document.createElement('small'),inp=document.createElement('input');e.type='button';e.className='fk-clip';e.append(c,m.label,l);inp.type='file';inp.accept='video/*,image/*,.svg';inp.hidden=true;e.onclick=()=>inp.click();inp.onchange=()=>{const f=inp.files[0];inp.value='';void loadMedia(id,f)};m.canvas=c;m.text=l;div.append(e,inp);if(m.note){const p=document.createElement('p');p.className='af-note';p.textContent=m.note;div.append(p)}root.append(div);
  }
 }
 const themeOf=()=>(d.themes||[]).findIndex(t=>Object.entries(t[1]).every(([k,v])=>JSON.stringify(state[k])===JSON.stringify(v)));
 const kindUI={};
 const thumbState=id=>({...structuredClone(d.defaults),...structuredClone(d.styles[id].look),style:id,output:'normal',seed:state.seed});
 function queueThumbs(){if(d.thumbs!==false)thumbs=styleIds.slice()}
 function drawThumb(){
  const id=thumbs.shift(),s=thumbState(id),c=kindUI[id].canvas,{x0,y0}=b.wall,r=b.h/b.w,n=Math.round(d.duration(s)*FPS);engine.render(Math.floor(n*(d.styles[id].thumb??.4)),s,'normal');
  c.width=240;c.height=Math.max(40,Math.min(150,Math.round(240*r)));c.getContext('2d').drawImage($('canvas'),x0,y0,b.w,b.h,0,0,c.width,c.height);dirty=true;
 }
 function refresh(){
  if(!ready)return;d.normalize?.(state,b);
  for(const id of Object.keys(d.ranges))if($(id)){$(id).value=state[id];$(id+'-value').textContent=(d.ranges[id][4]||String)(state[id])}
  for(const k of Object.keys(d.choices))if($('c-'+k))mark('c-'+k,state[k]);
  for(const [div,show] of shows)div.hidden=!show(state,b);
  if($('themes'))mark('themes',themeOf());
  for(const id of styleIds)kindUI[id].button.setAttribute('aria-pressed',String(id===state.style));
  if(first){$('now').textContent=d.styles[state.style].name;$('style-note').textContent=d.styles[state.style].note||'';if(document.activeElement!==$('seed'))$('seed').value=state.seed}
  mark('outputs',state.output);$('output-note').textContent=d.notes?.[state.output]||'';mark('fits',fit);mark('sources',source);mark('samples',sampleId);
  const n=total();$('frame').max=n-1;$('frame').disabled=!!d.sim;if(!d.sim&&frame>=n)frame=0;$('shot-note').textContent=d.shotNote?d.shotNote(state,n):`${f2(n/FPS)}秒（${n}コマ）で1周し、最初のコマに戻ります。くり返してもつながります。`;
  $('pause').innerHTML=`${paused?'再生':'一時停止'} ${key('P')}`;$('guides').setAttribute('aria-pressed',String(guides));$('guides').parentElement.parentElement.hidden=!d.handles;
  d.onRefresh?.(state,b);dirty=true;drawHandles();
 }
 // 色を含む変更をまとめて反映する
 function apply(change){ready=false;Object.assign(state,structuredClone(change));for(const [k,p] of Object.entries(pals))p.set(state[k]);ready=true;refresh()}
 const set=change=>{Object.assign(state,change);refresh()};
 function choose(id){const keep=Object.fromEntries((d.keep||[]).map(k=>[k,state[k]]));apply({...structuredClone(d.defaults),...structuredClone(d.styles[id].look),...keep,style:id,seed:state.seed});restart()}
 const newSeed=()=>{set({seed:Math.floor(Math.random()*1e6)});if(d.sim)restart()};
 const tool_={state,set,apply,refresh,restart,toast,locked,studio,get b(){return b},get frame(){return frame},seekTo(f){if(d.sim||studio.active())return;frame=Math.max(0,Math.min(total()-1,f));dirty=true},get paused(){return paused},setPaused(v){paused=v;refresh()},redraw(){dirty=true},total,engine,recording,item,mark,choices,loadMedia,busy:()=>busy,editing:()=>editing};
 for(const spec of d.play||[])item($('play-items'),spec);
 for(const [title,items] of d.sections){const s=document.createElement('section');s.className='af-section';s.innerHTML=`<h2 class="af-section-title">${title}</h2>`;$('sections').append(s);for(const i of items)item(s,i)}
 for(const id of styleIds){const e=document.createElement('button');e.type='button';e.title=d.styles[id].note||'';const c=document.createElement('canvas');c.width=240;c.height=70;if(d.thumbs!==false)e.append(c);e.append(d.styles[id].name);e.onclick=()=>{if(!locked())choose(id)};$('styles').append(e);kindUI[id]={button:e,canvas:c}}
 choices($('outputs'),d.outputs,v=>{if(!locked())set({output:v})});
 choices($('sources'),{auto:'自動',black:'黒い部分',enclosed:'線で囲まれた所'},v=>{if(!locked()){source=v;rebuild()}});
 choices($('fits'),{image:'画像と同じ',fhd:'1920×1080'},v=>{if(!locked()&&fit!==v){fit=v;edits=[];rebuild()}});
 choices($('samples'),Object.fromEntries(Object.entries(SAMPLES).map(([k,v])=>[k,v[0]])),v=>{if(!locked())useSample(v)});
 choices($('tools'),TOOLS,v=>{tool=v;draft=hover=null;mark('tools',v);drawEdit()});

 // ---------- 操作 ----------
 function random(){const c=d.random?.(state);if(c){apply({...c,seed:Math.floor(Math.random()*1e6)});restart();toast(first?`「${d.styles[state.style].name}」をもとに作りました`:'おまかせで作りました')}}
 function reset(){choose(state.style||first);toast('このタイプの初期値に戻しました')}
 const togglePause=()=>{paused=!paused;refresh()},guard=f=>()=>{if(!locked())f()},cycle=(l,v,n=1)=>l[(l.indexOf(v)+n+l.length)%l.length];
 if(first){$('random').onclick=guard(random);$('reset').onclick=guard(reset);$('reseed').onclick=guard(newSeed);$('seed').addEventListener('change',e=>{const v=parseInt(e.target.value.normalize('NFKC').replace(/\D/g,''),10);if(!locked()&&Number.isFinite(v))set({seed:v});e.target.value=state.seed});$('seed').addEventListener('keydown',e=>{if(e.key==='Enter')e.target.blur()})}
 $('restart').onclick=guard(restart);$('pause').onclick=guard(togglePause);
 $('frame').addEventListener('input',e=>{if(studio.active()||zipping)return;paused=true;frame=Number(e.target.value);refresh()});
 $('shot').onclick=()=>{if(locked())return;if($('af-record').disabled){toast('このブラウザではMP4を書き出せません（パソコンのChromeをお試しください）');return}exporting=true;studio.start();if(!studio.active())exporting=false};
 addEventListener('keydown',e=>{
  if(editing){if((e.ctrlKey||e.metaKey)&&e.code==='KeyZ'){e.preventDefault();undo();return}if(e.key==='Escape'){if(draft){draft=hover=null;drawEdit()}else setEditing(false);return}if(e.key==='Enter'&&draft&&tool==='poly'){closePoly();return}}
  if(!isShortcut(e)||studio.active()||zipping||busy)return;if(e.code==='KeyE'){setEditing(!editing);return}if(editing)return;
  if(d.onKey?.(e))return;const n=/^(?:Digit|Numpad)([1-9])$/.exec(e.code);
  if(n&&first){if(styleIds[n[1]-1])choose(styleIds[n[1]-1])}
  else if(e.code==='KeyV'&&first)choose(cycle(styleIds,state.style,e.shiftKey?-1:1));
  else if(e.code==='KeyC'&&d.themes)apply(d.themes[(themeOf()+1)%d.themes.length][1]);
  else if(e.code==='KeyM')set({output:cycle(Object.keys(d.outputs),state.output)});
  else if(e.code==='KeyH'){guides=!guides;refresh()}
  else if(e.code==='KeyS'&&first)newSeed();else if(e.code==='KeyN'&&first)random();else if(e.code==='KeyR'&&first)reset();else if(e.code==='KeyT')restart();else if(e.code==='KeyP')togglePause();
 });
 // ---------- 透過PNG ----------
 if(d.alpha){
  const alphaBlob=()=>{const c=document.createElement('canvas');c.width=b.W;c.height=b.H;c.getContext('2d').putImageData(engine.transparentImage(Math.floor(frame),state),0,0);return new Promise((r,j)=>c.toBlob(v=>v?r(v):j(Error('PNGを生成できませんでした。')),'image/png'))};
  $('alpha-png').onclick=async()=>{if(locked()||busy)return;try{save(await alphaBlob(),`${d.name}-alpha-${Date.now()}.png`);studio.setStatus('背景なしの透過PNGを保存しました。')}catch(e){studio.setStatus(e.message)}dirty=true};
  $('alpha-zip').onclick=async()=>{
   if(locked()||busy)return;const n=total(),max=d.alphaMax||300;if(n>max){toast(`1回ぶんが${n}枚あります。${max}枚（${f1(max/FPS)}秒）以下にしてください`);return}
   zipping=true;const files=[],btn=$('alpha-zip'),label=btn.textContent;
   try{for(let i=0;i<n;i++){frame=i;for(const m of Object.values(media))if(m.video){m.video.pause();await seek(m.video,i/FPS);upload(m)}files.push([`${d.name}_${String(i).padStart(4,'0')}.png`,await alphaBlob()]);btn.textContent=`${i+1} / ${n}`;await new Promise(r=>setTimeout(r))}save(await makeZip(files),`${d.name}-alpha-${n}f.zip`);studio.setStatus(`透過PNG連番（${n}枚）を保存しました。`)}
   catch(e){studio.setStatus('連番を書き出せませんでした：'+(e.message||e))}zipping=false;btn.textContent=label;frame=0;dirty=true;
  };
 }
 // ---------- お気に入り・ファイル ----------
 const loadFavs=()=>{try{const v=JSON.parse(localStorage.getItem(FAV_KEY));return Array.isArray(v)?v.filter(x=>x&&typeof x==='object'):[]}catch{return []}};
 const saveFavs=l=>{try{localStorage.setItem(FAV_KEY,JSON.stringify(l));return true}catch{toast('このブラウザには保存できませんでした');return false}};
 // 保存データが古い・壊れている場合も、使える値だけを取り出す
 function clean(it){
  const out=structuredClone(d.defaults);if(first){out.style=Object.hasOwn(d.styles,it.style)?it.style:first;Object.assign(out,structuredClone(d.styles[out.style].look))}
  for(const [k,[,min,max]] of Object.entries(d.ranges))if(Number.isFinite(it[k]))out[k]=Math.min(max,Math.max(min,it[k]));
  for(const [k,[,items]] of Object.entries(d.choices))if(Object.hasOwn(items,it[k]))out[k]=it[k];
  for(const k of Object.keys(d.colors)){const c=it[k],m=d.colors[k][1]?.max||6;if(Array.isArray(c)&&Array.isArray(out[k])&&c.length&&c.length<=m&&c.every(normalizeHex))out[k]=c.map(normalizeHex);else if(typeof c==='string'&&normalizeHex(c)&&typeof out[k]==='string')out[k]=normalizeHex(c)}
  if(Number.isFinite(it.seed))out.seed=it.seed;d.clean?.(it,out);return out;
 }
 const bare=()=>{const {output,...r}=structuredClone(state);return r};
 function renderFavs(){
  const list=loadFavs();$('fav-count').textContent=`${list.length} / ${FAV_MAX}`;$('favs').replaceChildren();
  list.forEach((raw,i)=>{const it=clean(raw),row=document.createElement('div'),load=document.createElement('button'),del=document.createElement('button'),sub=document.createElement('small');row.className='fk-fav';load.type=del.type='button';load.textContent=first?d.styles[it.style].name:`設定 ${list.length-i}`;sub.textContent=`${f1(d.duration(it))}秒・シード ${it.seed}`;load.append(sub);load.onclick=()=>{if(locked())return;apply(clean(raw));restart();toast('お気に入りを復元しました')};del.textContent='×';del.setAttribute('aria-label',`${i+1}番目のお気に入りを削除`);del.onclick=()=>{const l=loadFavs();l.splice(i,1);saveFavs(l);renderFavs()};row.append(load,del);$('favs').append(row)});
 }
 $('save-fav').onclick=()=>{const l=loadFavs();if(l.length>=FAV_MAX){toast(`保存できるのは${FAV_MAX}件までです`);return}l.unshift(bare());if(saveFavs(l)){renderFavs();toast('お気に入りに保存しました')}};
 $('save-json').onclick=()=>save(new Blob([JSON.stringify({tool:d.name,...bare()},null,1)],{type:'application/json'}),`${d.name}-${Date.now()}.json`);
 $('load-json').onclick=()=>{if(!locked())$('json-file').click()};
 $('json-file').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;try{const v=JSON.parse(await f.text());if(v.tool!==d.name)throw 0;apply(clean(v));restart();toast('設定を読み込みました')}catch{toast('この作品の設定ファイルではないようです')}};

 // ---------- 描画ループ ----------
 ready=true;renderFavs();d.init?.(tool_);useSample(sampleId);
 let last=performance.now();
 function loop(now){
  const dt=Math.min(.1,(now-last)/1000);last=now;
  if(!failed&&engine&&b&&!busy&&!zipping){
   try{
    if(studio.active())wasRecording=true;
    else{
     if(wasRecording){wasRecording=false;exporting=false;frame=0;dirty=true}
     if(thumbs.length&&!editing)drawThumb();
     else if(!paused&&!editing&&!engine.behind){const from=Math.floor(frame);frame+=d.sim?Math.min(1.5,dt*FPS):dt*FPS;frame%=total();if(Math.floor(frame)!==from)dirty=true}
     follow();if(dirty&&!editing)draw();
    }
   }catch(e){fail(e)}
  }
  requestAnimationFrame(loop);
 }
 requestAnimationFrame(loop);
 return tool_;
}
