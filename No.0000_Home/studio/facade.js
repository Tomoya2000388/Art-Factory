// Art Factory Studio V2：建物の光と流体の作品（No.T-0013〜T-0015）の画面。
// 建物の画像（Black・Line・Nothing）の読み込み、領域の編集、写真・動画、位置の目印をまとめて用意し、設定の一覧（d）からUIを作る。
// 画像の読み取り（building.js）と見本の建物（samples.js）は各作品のものを受け取る。使い方は各作品の kit.js と README.md を参照。
import {createSuite,P,h,download,normalizeHex,stamp} from './suite.js?v=20261231-10';
export {download,h};
export const FPS=30;
export const f1=v=>v.toFixed(1),f2=v=>v.toFixed(2),pct=v=>Math.round(v*100)+'%',sec=v=>f1(v)+' 秒',px=v=>+v.toFixed(1)+' px',or0=(f,z='なし')=>v=>v?f(v):z;
const SLOTS={black:['Black','窓などを塗った画像'],line:['Line','窓の細かい線'],nothing:['Nothing','外枠だけ']},TOOLS={rect:'四角を足す',poly:'多角形を足す',erase:'領域を消す'};

/* d: {no,name,title,duration(s)→秒, defaults, styles:{id:{name,note,look,thumb}}, themes:[[名前,変更]], engine({canvas,onLost})→engine,
   ranges:{id:[名前,最小,最大,刻み,表示,show(s,b)]}, choices:{id:[名前,選択肢,列,説明,show]}, colors:{id:[名前,{max,presets},show]}, points:{id:[名前,{min,max,size,axes,step},show]},
   play:[…], sections:[[見出し,['r:id','c:id','p:id'(複数色),'col:id'(1色),'pt:id'(点),'n:説明',fn(root,tool)]]], panels:[[見出し,fn(root,tool)]] 左の素材欄,
   media:{id:{label,note,onload(s)}}, outputs, notes, keep, fixed:[id] キーを打てない設定, rates, companion(c,s), normalize(s,b), clean(raw,out),
   handles(s)→[{label,color,title,at:[x,y],move(p),remove?}], onStage(p,e), onKey(e), onDrop(files), onBuilding(b), onRefresh(v), onFrame(f), random(s), init(tool), alpha, thumbs}
   engine: {setBuilding(b,state), setMedia?(id,src,w,h), transparentImage?(frame,state)} と、
     derive(v,frame) そのフレームの値を作り替える、setup(suite) 画面を作る前の追加、intercept(changes) 編集の横取り
     ふつうの作品は render(frame,state,output,total)、積み重ねる作品（d.sim）は begin(state)・step(state)・show(state,output)  */
export function createFacadeTool({analyze,inkRatio,SAMPLES}){return function createTool(d){
 const styleIds=Object.keys(d.styles),first=styleIds[0],lookOf=id=>({...structuredClone(d.defaults),...structuredClone(d.styles[id].look),style:id});
 const defaults={seed:42,...lookOf(first)},state={...structuredClone(defaults),output:'normal'};
 const suite=createSuite({no:d.no,title:d.title}),{canvas,toast,fail}=suite;
 if(!document.querySelector('link[href*="studio/facade.css"]'))document.head.append(h('link',{rel:'stylesheet',href:new URL('./facade.css?v=20261231-10',import.meta.url).href}));
 let engine=null,busy=true,b=null,thumbs=[],guides=true,shown=0,pics=null,sampleId=Object.keys(SAMPLES)[0],source='auto',fit='image',edits=[],editing=false,tool='rect',draft=null,hover=null,compare=null,begun=false;
 const still=new URLSearchParams(location.search).has('still'),total=(s=state)=>Math.max(1,Math.round(d.duration(s)*FPS)),status=[];
 const locked=()=>{if(suite.busy()){toast('書き出しが終わってから操作してください');return true}return false};

 // ---------- 壁に貼る写真・動画 ----------
 const media={};for(const [id,m] of Object.entries(d.media||{}))media[id]={...m,id,name:''};
 const videos=()=>Object.values(media).filter(m=>m.video);
 const seekVideo=(v,t)=>new Promise((res,rej)=>{
  t=Math.min(Math.max(0,t%Math.max(.05,v.duration-.02)),Math.max(0,v.duration-.02))+.002;if(!v.seeking&&Math.abs(v.currentTime-t)<.001&&v.readyState>=2){res();return}
  let over=false,sought=false,seen=!v.requestVideoFrameCallback,wait=0;const timer=setTimeout(()=>done(Error('動画の読み込みが止まりました。')),10000);
  const done=e=>{if(over)return;over=true;clearTimeout(timer);clearTimeout(wait);v.onseeked=v.onerror=null;e?rej(e):res()},both=()=>{if(sought&&seen)done()};
  if(!seen)v.requestVideoFrameCallback(()=>{seen=true;both()});
  v.onseeked=()=>{sought=true;both();if(!over)wait=setTimeout(()=>done(),120)};v.onerror=()=>done(Error('動画を読み込めませんでした。'));v.currentTime=t;
 });
 function upload(m){const p=m.video||m.image;if(!engine?.setMedia)return;if(p&&!(m.video&&m.video.readyState<2)){engine.setMedia(m.id,p,p.videoWidth||p.width,p.videoHeight||p.height);m.shown=m.video?.currentTime}}
 function dropMedia(m){if(m.video){m.video.pause();m.video.removeAttribute('src');m.video.load();URL.revokeObjectURL(m.url)}m.video=m.image=null;m.name=''}
 async function loadMedia(id,file){
  const m=media[id];if(!file||!m||locked())return false;
  if(file.type.startsWith('image/')||/\.svg$/i.test(file.name)){try{const c=await readImage(file);dropMedia(m);m.image=c;m.own=true}catch{toast('この画像は読み込めませんでした');return false}}
  else{
   const url=URL.createObjectURL(file),v=h('video',{muted:true,loop:true,playsInline:true,preload:'auto',src:url});v.muted=true;
   const ok=await new Promise(r=>{v.onloadeddata=()=>r(v.videoWidth>0);v.onerror=()=>r(false);setTimeout(()=>r(false),15000);v.load()});
   if(!ok){URL.revokeObjectURL(url);toast('この動画は再生できない形式です。H.264のMP4に変換してください');return false}
   dropMedia(m);Object.assign(m,{video:v,url,own:true});
  }
  m.name=file.name;m.onload?.(state);upload(m);mediaUI();queueThumbs();suite.redraw();suite.settle();return true;
 }
 // 外すと、見本の建物なら見本の絵に、自分の建物ならCompare（あれば）に戻る
 async function removeMedia(id){const m=media[id];if(!m?.own||locked())return;dropMedia(m);m.own=false;engine?.setMedia?.(m.id,null,1,1);m.onclear?.(state);suite.edit({});await rebuild();suite.redraw();suite.settle();toast(`「${m.label}」を外しました`)}
 function mediaUI(){for(const m of Object.values(media)){const p=m.video||m.image,g=m.canvas.getContext('2d');m.canvas.width=240;m.canvas.height=p?Math.max(30,Math.min(110,Math.round(240*(p.videoHeight||p.height)/(p.videoWidth||p.width)))):40;if(p)try{g.drawImage(p,0,0,m.canvas.width,m.canvas.height)}catch{}m.text.textContent=m.name||(p?'見本の絵':'未読み込み');if(m.off)m.off.hidden=!m.own||!p}}
 function follow(f,playing){
  const t=(d.sim?f:f%total())/FPS;for(const m of videos()){const v=m.video;if(!playing){v.pause();continue}const want=t%Math.max(.05,v.duration-.02);if(!v.seeking&&Math.abs(v.currentTime-want)>.2)v.currentTime=want;if(v.paused)v.play().catch(()=>{});if(!v.seeking&&v.currentTime!==m.shown)upload(m)}
  d.onFrame?.(f,playing);
 }

 // ---------- 建物の画像 ----------
 try{engine=d.engine({canvas,onLost(){fail(Error('描画が中断されました。'))}})}catch(e){fail(e)}
 const outputSize=p=>{if(fit!=='image')return [1920,1080];const k=Math.min(1,4096/p.width,2304/p.height,Math.sqrt(3840*2160/(p.width*p.height)));return [p.width,p.height].map(v=>Math.max(64,Math.round(v*k/2)*2))};
 // 1920×1080に収めるときは、余白を黒（建物の外）にする
 function place(p,W,H,outer=true){
  if(!p||fit==='image')return p;const k=Math.min(W/p.width,H/p.height),w=Math.round(p.width*k),hh=Math.round(p.height*k),c=document.createElement('canvas');c.width=W;c.height=H;
  const g=c.getContext('2d');if(outer){g.fillStyle='#000';g.fillRect(0,0,W,H);g.clearRect((W-w)>>1,(H-hh)>>1,w,hh)}g.imageSmoothingQuality='high';g.drawImage(p,(W-w)>>1,(H-hh)>>1,w,hh);return c;
 }
 function rebuild(keep){
  busy=true;suite.transport?.stop();suite.schedule?.();
  return new Promise(done=>setTimeout(()=>{
   try{
    const main=pics.nothing||pics.black||pics.line,[W,H]=outputSize(main),set={};for(const k of Object.keys(SLOTS))set[k]=place(pics[k],W,H);
    b=analyze(set,W,H,{source,edits});b.pictures=set;engine?.setBuilding(b,state);
    if(media.tex&&!media.tex.own){media.tex.image=compare?place(compare,W,H,false):null;upload(media.tex)}
    for(const [k,s] of Object.entries(slotUI)){const p=pics[k],g=s.canvas.getContext('2d');s.canvas.width=180;s.canvas.height=Math.round(180*main.height/main.width);if(p)g.drawImage(p,0,0,s.canvas.width,s.canvas.height);s.label.textContent=p?(p.name||'見本'):'未読み込み'}
    mediaUI();d.onBuilding?.(b,!!keep);queueThumbs();
   }catch(e){fail(e)}
   busy=false;suite.sizeChanged();if(keep)suite.reload();else{suite.reload();void suite.seek(0)}suite.settle();suite.schedule();if(editing)drawEdit();done();
  },30));
 }
 async function readImage(file){
  let bmp;
  if(/\.svg$/i.test(file.name)||file.type==='image/svg+xml'){ // SVGは、出力の大きさに合わせて描き直す
   const text=await file.text(),doc=new DOMParser().parseFromString(text,'image/svg+xml'),s=doc.documentElement;if(s.nodeName!=='svg')throw Error('SVGではありません');
   const vb=(s.getAttribute('viewBox')||'').split(/[\s,]+/).map(Number),num=a=>/%/.test(s.getAttribute(a)||'')?0:parseFloat(s.getAttribute(a))||0,w=num('width')||vb[2]||1920,hh=num('height')||vb[3]||1080,k=Math.max(1,1920/w);
   if(!s.getAttribute('viewBox'))s.setAttribute('viewBox',`0 0 ${w} ${hh}`);s.setAttribute('width',Math.round(w*k));s.setAttribute('height',Math.round(hh*k));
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
  if(!Object.keys(next).length){if(pics)void rebuild();return}
  const sizes=Object.values(next).map(p=>p.width/p.height);if(Math.max(...sizes)/Math.min(...sizes)>1.01)toast('縦横比の違う画像があります。同じ大きさで書き出した画像を使ってください');
  pics=next;sampleId='';edits=[];void rebuild();
 }
 function useSample(id,keep=[],read='auto'){const s=SAMPLES[id][1]();pics={black:s.black,line:s.line,nothing:s.nothing};compare=s.photo;sampleId=id;edits=keep;source=read;if(media.tex){dropMedia(media.tex);media.tex.own=false}return rebuild()}

 // ---------- 領域の編集 ----------
 const layer=suite.preview.appendChild(h('div',{class:'fc-layer'})),edit=suite.preview.appendChild(h('canvas',{class:'fc-edit',hidden:true,'aria-label':'領域の編集画面'}));
 const toolButtons=Object.entries(TOOLS).map(([k,t])=>h('button',{type:'button',text:t,onclick(){tool=k;draft=hover=null;drawEdit()}})),closeBtn=h('button',{type:'button',text:'形を閉じる',onclick:()=>closePoly()}),undoBtn=h('button',{type:'button',text:'元に戻す',onclick:()=>undoEdit()});
 const bar=suite.preview.appendChild(h('div',{class:'fc-bar',hidden:true},...toolButtons,closeBtn,undoBtn,h('button',{type:'button',text:'編集を終える',onclick:()=>setEditing(false)})));
 function setEditing(v){if(v&&(locked()||!b))return;editing=v;draft=hover=null;edit.hidden=bar.hidden=!v;suite.transport.stop();if(v){drawEdit();toast('ドラッグで囲んだ所が、新しい領域（窓と同じ扱い）になります')}suite.schedule()}
 function drawEdit(){
  const g=edit.getContext('2d'),{W,H}=b,u=W/1920;edit.width=W;edit.height=H;g.fillStyle='#e9e9ee';g.fillRect(0,0,W,H);if(media.tex?.image){g.globalAlpha=.45;g.drawImage(media.tex.image,0,0,W,H);g.globalAlpha=1}
  g.textAlign='center';g.textBaseline='middle';g.font=`700 ${Math.round(20*u)}px system-ui`;
  for(const r of b.windows){g.beginPath();for(const l of r.loops){l.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.closePath()}g.fillStyle=`hsla(${r.id*47%360},70%,45%,.7)`;g.fill('evenodd');g.fillStyle='#fff';g.fillText(r.id+1,r.cx,r.cy)}
  g.fillStyle='#000c';g.globalAlpha=.8;if(b.pictures.nothing)g.drawImage(b.pictures.nothing,0,0,W,H);g.globalAlpha=1;
  if(draft){g.strokeStyle='#ed454b';g.lineWidth=4*u;g.beginPath();const p=tool==='rect'?box(draft[0],hover||draft[0]):[...draft,...(hover?[hover]:[])];p.forEach(q=>g.lineTo(q[0]*W,q[1]*H));if(tool==='rect')g.closePath();g.stroke()}
  toolButtons.forEach((x,i)=>x.setAttribute('aria-pressed',String(Object.keys(TOOLS)[i]===tool)));closeBtn.hidden=tool!=='poly'||!draft||draft.length<3;undoBtn.disabled=!edits.length&&!draft;
 }
 const box=(a,c)=>[[a[0],a[1]],[c[0],a[1]],[c[0],c[1]],[a[0],c[1]]],change=e=>{edits=[...edits,e];void rebuild(true)};
 const spot=(e,el)=>{const r=el.getBoundingClientRect();return [(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height]},inside=p=>p.map(v=>Math.min(.9999,Math.max(0,v)));
 const closePoly=()=>{const p=draft;draft=hover=null;if(p?.length>2)change({add:p})};
 edit.addEventListener('pointerdown',e=>{if(e.button||busy)return;edit.setPointerCapture(e.pointerId);const p=inside(spot(e,edit));if(tool==='rect')draft=[p];else if(tool==='poly'){if(draft?.length>2&&Math.hypot((p[0]-draft[0][0])*b.W,(p[1]-draft[0][1])*b.H)<18*b.W/1920)return closePoly();draft=[...(draft||[]),p]}else change({erase:p});drawEdit()});
 edit.addEventListener('pointermove',e=>{if(draft){hover=inside(spot(e,edit));drawEdit()}});
 edit.addEventListener('pointerup',e=>{if(tool!=='rect'||!draft)return;const a=draft[0],c=inside(spot(e,edit));draft=hover=null;if(Math.abs(a[0]-c[0])*b.W>6&&Math.abs(a[1]-c[1])*b.H>6)change({add:box(a,c)});else drawEdit()});
 const undoEdit=()=>{if(draft){draft.pop();if(!draft.length)draft=null;drawEdit()}else if(edits.length){edits=edits.slice(0,-1);void rebuild(true)}};

 // ---------- 位置の目印（ドラッグで動かす。書き出しには映らない） ----------
 let dragging=null;
 function drawHandles(v){
  layer.hidden=editing||!guides||!b;if(layer.hidden)return;const list=d.handles?.(state)||[];
  while(layer.children.length>list.length)layer.lastChild.remove();
  list.forEach((m,i)=>{
   let e=layer.children[i];
   if(!e){e=layer.appendChild(h('button',{type:'button',class:'fc-handle'}));
    e.onpointerdown=ev=>{if(ev.button||suite.busy())return;ev.preventDefault();ev.stopPropagation();e.setPointerCapture(ev.pointerId);dragging=e};
    e.onpointermove=ev=>{if(dragging!==e||!e.hasPointerCapture(ev.pointerId))return;e.spec.move(spot(ev,canvas).map(q=>+Math.min(1,Math.max(0,q)).toFixed(4)))};
    e.onpointerup=e.onpointercancel=()=>{dragging=null};e.ondblclick=()=>{if(e.spec.remove&&!locked())e.spec.remove()}}
   e.spec=m;e.textContent=m.label;e.title=m.title||m.label;e.style.setProperty('--c',m.color||'#fff');e.style.left=`clamp(14px,${m.at[0]*100}%,calc(100% - 14px))`;e.style.top=`clamp(14px,${m.at[1]*100}%,calc(100% - 14px))`;
  });
 }
 canvas.addEventListener('pointerdown',e=>{if(!e.button&&b&&!editing&&!suite.busy())d.onStage?.(spot(e,canvas),e)});

 d.setup?.(suite,h); // 下のパネルにタブを足す、など
 // ---------- 設定の並び ----------
 const fixed=new Set(d.fixed||[]),have=new Set,add=p=>{if(have.has(p.id))throw Error('設定が重複しています：'+p.id);have.add(p.id);return p};
 const api={state,suite,set:c=>suite.edit(c),apply:c=>suite.edit(c),refresh(){suite.redraw();suite.schedule()},restart:()=>suite.restart(),toast,locked,get b(){return b},get frame(){return shown},seekTo:f=>void suite.seek(Math.max(0,Math.min(suite.kf.duration-1,Math.round(f)))),get paused(){return !suite.playing},redraw:()=>suite.redraw(),total,engine,loadMedia,busy:()=>busy,editing:()=>editing,h,P,spot:e=>spot(e,canvas)};
 function convert(it){
  if(typeof it==='function'){const root=h('div',{class:'v2-extra'}),r=it(root,api)||{};return {el:root,show:r.show||(()=>true),update:r.update}}
  if(typeof it!=='string')return it.el?it:add(it);
  const [t,...rest]=it.split(':'),id=rest.join(':'),o=show=>({when:show?s=>!!show(s,b):undefined,...(fixed.has(id)?{static:true}:{})});
  if(t==='n')return {el:h('div',{class:'v2-extra'},h('p',{class:'v2-help',text:id})),show:()=>true};
  if(t==='r'){const [label,min,max,step,format=String,show,extra]=d.ranges[id];return add(P.range(id,label,min,max,step,{format,...o(show),...extra}))}
  if(t==='c'){const [label,items,,note,show,extra]=d.choices[id];return add(P.choice(id,label,items,{...(note?{hint:note}:{}),...o(show),...extra}))}
  if(t==='p'){const [label,opt={},show]=d.colors[id];return add(P.colors(id,label,opt.max||6,o(show)))}
  if(t==='col'){const [label,opt={},show]=d.colors[id];return add(P.color(id,label,{presets:opt.presets?.map(p=>[p.label,p.value]),...o(show)}))}
  if(t==='pt'){const [label,opt,show]=d.points[id];return add(P.points(id,label,{...opt,...o(show)}))}
  return null; // themes: と m: は、左のパネルにある
 }
 const group=(label,items,open)=>({id:label,label,items:items.map(convert).filter(Boolean),open});
 const groups=d.sections.map(([t,items],i)=>group(t,items,i<3)),note=h('p',{class:'v2-help'});
 groups.push(group('長さ・出力',[...d.play||[],{el:h('div',{class:'v2-extra'},note),show:()=>true,update(v){note.textContent=d.notes?.[v.output]||''}}]));
 groups.at(-1).items.splice(-1,0,add(P.choice('output','出力する素材',d.outputs)),add(P.seed('seed','シード（ばらつき方）',{max:999999,...(fixed.has('seed')?{static:true}:{})})));
 const params=[...(d.params||[]).map(add),...Object.keys(defaults).filter(k=>!have.has(k)).map(k=>P.data(k))];

 // ---------- 素材（左のパネル） ----------
 const slotUI={},pick=(accept,multiple,run)=>{const f=h('input',{type:'file',accept,multiple,hidden:true,onchange(){const l=[...f.files];f.value='';if(l.length)run(l)}});return f};
 const all=pick('image/*,.svg',true,f=>void loadPictures(f,'')),slots=h('div',{class:'fc-slots'}),found=h('p',{class:'v2-help'}),choose=(items,get,run)=>{const e=h('div',{class:'v2-grid',style:'--cols:2'},...Object.entries(items).map(([k,t])=>h('button',{type:'button',text:t,onclick(){if(!locked())run(k)}})));status.push(()=>[...e.children].forEach((x,i)=>x.setAttribute('aria-pressed',String(Object.keys(items)[i]===get()))));return e};
 for(const [k,[name,title]] of Object.entries(SLOTS)){const c=h('canvas',{width:180,height:100}),l=h('small'),f=pick('image/*,.svg',false,x=>void loadPictures(x,k));slots.append(h('div',{},h('button',{type:'button',title,onclick:()=>f.click()},c,name,l),f));slotUI[k]={canvas:c,label:l}}
 const editBtn=h('button',{type:'button',text:'領域を足す・消す（E）',style:'width:100%',onclick:()=>setEditing(!editing)}),guideBtn=h('button',{type:'button',onclick(){guides=!guides;suite.schedule()}});
 suite.block('project','建物の画像',h('button',{type:'button',text:'Black・Line・Nothingをまとめて読み込む…',style:'width:100%',onclick:()=>all.click()}),all,slots,found,h('p',{class:'v2-help',text:'PNG・JPEG・SVGが使えます。ドラッグ＆ドロップでも読み込めます。画像は外部に送信されません。'}));
 suite.block('project','見本の建物',choose(Object.fromEntries(Object.entries(SAMPLES).map(([k,v])=>[k,v[0]])),()=>sampleId,k=>void useSample(k)));
 suite.block('project','領域の読み取り方',choose({auto:'自動',black:'黒い部分',enclosed:'線で囲まれた所'},()=>source,k=>{source=k;void rebuild()}),h('div',{style:'margin-top:4px'},editBtn));
 suite.block('project','出力サイズ',choose({image:'画像と同じ',fhd:'1920×1080'},()=>fit,k=>{if(fit!==k){fit=k;edits=[];void rebuild()}}));
 for(const m of Object.values(media)){m.canvas=h('canvas',{width:240,height:40});m.text=h('small');const f=pick('video/*,image/*,.svg',false,([x])=>void loadMedia(m.id,x));suite.block('project',m.label,h('button',{type:'button',class:'fc-clip',onclick:()=>f.click()},m.canvas,'読み込む…',m.text),m.off=h('button',{type:'button',hidden:true,text:'外す',style:'width:100%;margin-top:4px',onclick:()=>void removeMedia(m.id)}),f,m.note?h('p',{class:'v2-help',text:m.note}):null)}
 for(const [title,build] of d.panels||[]){const root=h('div'),r=build(root,api);if(r?.update)status.push(()=>r.update(state));suite.block('project',title,root)}
 if(d.handles)suite.compbar.querySelector('#v2-png').before(guideBtn);
 addEventListener('dragover',e=>e.preventDefault());
 addEventListener('drop',e=>{e.preventDefault();const f=[...(e.dataTransfer?.files||[])],p=f.filter(x=>x.type.startsWith('image/')||/\.svg$/i.test(x.name)),v=f.find(x=>x.type.startsWith('video/'));if(p.length)void loadPictures(p,'');if(v)void loadMedia(Object.keys(media)[0],v);d.onDrop?.(f)});

 // ---------- 見本の絵 ----------
 const cards={};if(d.thumbs!==false)for(const id of styleIds)cards[id]=h('canvas',{width:240,height:80});
 function queueThumbs(){if(d.thumbs!==false&&!d.sim){thumbs=styleIds.slice();requestAnimationFrame(drawThumb)}}
 function drawThumb(){
  if(!thumbs.length||!b||busy)return;if(suite.playing||suite.busy()||editing){setTimeout(drawThumb,400);return}
  const id=thumbs.shift(),s={...lookOf(id),output:'normal',seed:state.seed},c=cards[id],{x0,y0}=b.wall,n=total(s);
  try{engine.render(Math.floor(n*(d.styles[id].thumb??.4)),s,'normal',n);c.width=240;c.height=Math.max(40,Math.min(150,Math.round(240*b.h/b.w)));c.getContext('2d').drawImage(canvas,x0,y0,b.w,b.h,0,0,c.width,c.height);suite.redraw()}catch(e){fail(e)}
  if(thumbs.length)requestAnimationFrame(drawThumb);
 }

 // ---------- 開始 ----------
 const clean=v=>{const out={};d.clean?.(v,out);return out};
 suite.start({
  state,groups,params,samples:styleIds.map(id=>d.styles[id].look),outputs:d.outputs,sim:!!d.sim,autoplay:false,rates:d.rates,wraps:!d.sim,
  ready:()=>!!engine&&!!b&&!busy,begin:()=>engine.begin(state),advance:()=>engine.step(state),
  derive(v,f){d.normalize?.(v,b);return d.derive?.(v,f)||v},intercept:d.intercept,
  show(f,{alpha}){const n=total();shown=d.sim?f:f%n;if(!alpha){if(d.sim)engine.show(state,state.output);else engine.render(shown,state,state.output,n)}},
  alpha:!!d.alpha,alphaBlob(){const c=document.createElement('canvas');c.width=b.W;c.height=b.H;c.getContext('2d').putImageData(engine.transparentImage(shown,state),0,0);return new Promise((r,j)=>c.toBlob(v=>v?r(v):j(Error('PNGを生成できませんでした。')),'image/png'))},
  async prepare(f){if(!videos().length)return false;const t=(d.sim?f:f%total())/FPS;for(const m of videos()){m.video.pause();await seekVideo(m.video,t);upload(m)}},follow,
  size:()=>b?{width:b.W,height:b.H}:{width:1920,height:1080},resize(){},quality:2.2,cycle:v=>total(v),file:v=>`${d.name}-${b?.W}x${b?.H}-${v.style}-${v.seed}`,
  companion(c){const extra=d.companion?.(c,state)||{},n={...suite.kf.values(suite.frame),...c,...extra},was={...n};d.normalize?.(n,b);for(const k in n)if(n[k]!==was[k])extra[k]=n[k];return extra},
  looks:styleIds.map(id=>({id,label:d.styles[id].name,hint:d.styles[id].note,...(cards[id]?{node:cards[id]}:{colors:d.styles[id].look.colors||d.defaults.colors})})),looksTitle:`${d.styleTitle||'動きのタイプ'}（${styleIds.length}種類）`,look:v=>v.style,
  pick(id){suite.edit({...lookOf(id),...Object.fromEntries((d.keep||[]).map(k=>[k,state[k]])),seed:state.seed})},
  themes:d.themes?.map(([label,c])=>({label,colors:Object.values(c).find(Array.isArray)||Object.values(c).filter(x=>typeof x==='string'),change:c})),
  random(){const c=d.random?.(state);if(c){suite.edit({...c,seed:Math.floor(Math.random()*1e6)});toast(`「${d.styles[state.style].name}」をもとに作りました`)}},reseed:true,
  reset:()=>lookOf(state.style||first),
  favorites:{key:d.name.toLowerCase()+'_favorites_v1',max:12,base:v=>lookOf(Object.hasOwn(d.styles,v.style)?v.style:first),read(v,c){if(!Object.hasOwn(d.styles,c.style))c.style=first;return Object.assign(c,clean(v))},label:(v,c)=>({text:d.styles[c.style].name,colors:c.colors,note:`${f1(d.duration(c))}秒・シード ${c.seed}`})},
  oldFile:v=>v?.tool===d.name?v:null,media:()=>[...(sampleId?[]:Object.values(pics||{}).map(p=>p?.name)),...Object.values(media).map(m=>m.name),...(d.mediaNames?.()||[])].filter(Boolean),
  projectData:()=>({sample:sampleId,source,fit,edits}),
  async loadProject(x){if(['auto','black','enclosed'].includes(x.source))source=x.source;if(['image','fhd'].includes(x.fit))fit=x.fit;const l=Array.isArray(x.edits)?x.edits.filter(e=>e&&(Array.isArray(e.add)||Array.isArray(e.erase))).slice(0,200):[];if(Object.hasOwn(SAMPLES,x.sample))await useSample(x.sample,l,source);else if(!sampleId&&pics){edits=l;await rebuild()}},
  keys(e){
   if(editing){if(e.key==='Escape'){if(draft){draft=hover=null;drawEdit()}else setEditing(false);return true}if(e.key==='Enter'&&draft&&tool==='poly'){closePoly();return true}}
   if(e.code==='KeyE'){setEditing(!editing);return true}if(e.code==='KeyH'&&d.handles){guides=!guides;suite.schedule();return true}return !!d.onKey?.(e);
  },
  views:()=>d.handles?[{label:'位置の目印を表示',hint:'H',checked:guides,run(){guides=!guides;suite.schedule()}}]:[],
  refresh(v){
   for(const f of status)f();if(b)found.textContent=busy?'建物を読み取っています…':`読み取り結果：窓 ${b.windows.length}・柱と壁 ${b.cells('pier').length}`+(b.windows.length?'':'（窓が見つかりません。「読み取り方」を変えるか、領域を足してください）');
   guideBtn.textContent='目印';guideBtn.setAttribute('aria-pressed',String(guides));editBtn.setAttribute('aria-pressed',String(editing));drawHandles(v);d.onRefresh?.(v,b);
  }
 });
 addEventListener('keydown',e=>{if(editing&&(e.ctrlKey||e.metaKey)&&e.code==='KeyZ'){e.preventDefault();e.stopImmediatePropagation();undoEdit()}},true);
 d.init?.(api);suite.wait=()=>!busy&&!!b;
 void useSample(sampleId).then(()=>{if(begun||still)return;begun=true;const go=()=>{if(thumbs.length&&!suite.failed){setTimeout(go,60);return}void suite.transport.play()};go()});
 return api;
}}
