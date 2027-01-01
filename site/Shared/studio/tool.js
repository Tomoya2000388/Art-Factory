// Art Factory Studio V2：素材・物理の作品（No.T-0022〜）の画面。設定の一覧（cfg）から、カメラ・建物マスク・音の連動・仕上げまでをまとめて用意する。
// 描画の道具（gl.js）と音の解析（audio.js）は各作品のものを受け取る。使い方は各作品の kit.js と docs/studio.md を参照。
import {mansion,mansionBlack} from './mansion.js?v=20261231-14';
import {createSuite,P,h,normalizeHex} from './suite.js?v=20261231-14';
import {createBuildingImages,sortPictures,readPicture,isBuildingDrop} from './building-images.js?v=20261231-14';
export const FPS=30;
const SIZES={hd:[1920,1080,'1920×1080'],wide:[3840,1080,'3840×1080'],uhd:[3840,2160,'3840×2160'],square:[1920,1920,'1920×1920'],tall:[1080,1920,'1080×1920']};
const f2=v=>v.toFixed(2),pct=v=>Math.round(v*100)+'%',sec=v=>v+' 秒';
export const fmt={f1:v=>v.toFixed(1),f2,f3:v=>v.toFixed(3),pct,sec,deg:v=>Math.round(v)+'°',int:String,x:v=>v.toFixed(2)+'x',n:u=>v=>v.toLocaleString()+u,or0:(f,z='なし')=>v=>v?f(v):z};

// cfg.stateful  前のコマの結果を積み重ねる作品（engine.reset / step を使う）
// cfg.live(s)   その設定では積み重ねが無く、resetだけで形が決まる時にtrue（resetの項目もなめらかに動かせる）
// cfg.rates     「1周あたり何回」「秒あたり」の速さの設定（suite.jsのrates）
export function createTool(cfg,{createGL,createPost,distanceField,camera,lin,srgb,analyze,createPlayer}){
 const stateful=!!cfg.stateful,lookIds=Object.keys(cfg.looks);
 const DEFAULTS={look:lookIds[0],background:'#000000',frameSize:'hd',sec:cfg.sec||10,seed:7,clip:'none',photoK:0,glow:.4,glowSize:1,exposure:1,sat:1,contrast:1,sync:'none',syncAmt:.6,bpm:120,sound:'low',text:'ART',lite:cfg.lite?1:0,autoCam:'none',camAmp:20,...cfg.camera?{yaw:0,pitch:0,dist:5,fov:35,panX:0,panY:0}:{},...cfg.defaults};
 Object.assign(DEFAULTS,structuredClone(cfg.looks[DEFAULTS.look][1]));DEFAULTS.output='normal';DEFAULTS.lite=!!DEFAULTS.lite;
 if(cfg.shape)DEFAULTS.shapeSrc??='text';
 const state=structuredClone(DEFAULTS),OUTPUTS={normal:'通常',matte:'白黒マット',...cfg.outputs};
 const NOTES={normal:'黒背景で書き出し、編集ソフトで「スクリーン」や「加算」で重ねるか、白黒マットと組み合わせて使います。',matte:'黒背景の「通常」とこの素材を1本ずつ書き出すと、ルミナンスマットで透過合成できます。いつ書き出しても同じ動きになるので、2本がそろいます。',...cfg.outputNotes};
 const suite=createSuite({no:cfg.no,title:cfg.name}),{canvas,toast}=suite;
 let G=null,post3=null,engine=null,rt=null,track=null,trackName='',audible=true,photoTex=null,origin=0,base=0,stale=false,showPoints=true,selected={};
 const player=createPlayer(),sources={},images={};
 const total=()=>Math.max(1,Math.round(state.sec*FPS));
 const api={images,state,building:null,shape:null,size:[1920,1080],toast,lin,srgb,camera,total,
  // 0〜1の拍。テンポは1周にちょうど収まる回数へそろえる（テンポにキーがある時は、そろえずになめらかに変える）
  pulse(fr){
   if(state.sync==='none'||!cfg.pulse)return 0;
   if(state.sync==='bpm'){const beats=state.sec*state.bpm/60,n=stateful||suite.kf.isAnimated('bpm')?beats:Math.max(1,Math.round(beats)),p=(stateful?fr+base:fr)/total()*n,x=p-Math.floor(p);return Math.exp(-x*4)*Math.min(1,x*14)*state.syncAmt}
   if(!track)return 0;const l=track.at((fr+base)/FPS);return({low:l[0],mid:l[1],high:l[2],all:(l[0]+l[1]+l[2])/3})[state.sound]*state.syncAmt;
  },
  // 自動の動きを足したカメラ
  view(fr){
   const p=(fr+base)/total(),s={...state};
   if(state.autoCam==='turn')s.yaw+=360*p;
   if(state.autoCam==='sway'){s.yaw+=Math.sin(p*6.28319)*state.camAmp;s.pitch=Math.max(-89,Math.min(89,s.pitch+Math.sin(p*12.56637)*state.camAmp*.18))}
   if(state.autoCam==='push')s.dist*=1-(.5-.5*Math.cos(p*6.28319))*state.camAmp/110;
   return camera(s,canvas.width/canvas.height);
  },
  set:v=>{Object.assign(state,structuredClone(v))},invalidate:()=>void suite.reload()};
 try{G=createGL(canvas);api.G=G;post3=createPost(G);engine=cfg.engine(G,api)}catch(e){suite.fail(e)}

 // ---- 形（文字・ロゴ）と建物 ----
 // 画像の「描かれている部分」を0〜1で取り出す。透明部分のある画像は不透明な所、ない画像は暗い所か明るい所の少ないほう
 function silhouette(img,w,h,pad=.86){
  const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d',{willReadFrequently:true}),k=Math.min(w*pad/img.width,h*pad/img.height);
  g.drawImage(img,(w-img.width*k)/2,(h-img.height*k)/2,img.width*k,img.height*k);const d=g.getImageData(0,0,w,h).data,a=new Float32Array(w*h),x0=Math.ceil((w-img.width*k)/2)+1,y0=Math.ceil((h-img.height*k)/2)+1;
  let clear=0,dark=0,n=0;for(let y=y0;y<h-y0;y++)for(let x=x0;x<w-x0;x++){const i=(y*w+x)*4;n++;if(d[i+3]<128)clear++;else if(d[i]+d[i+1]+d[i+2]<384)dark++}
  const byAlpha=clear>n*.02,useDark=dark<n/2;
  for(let i=0;i<w*h;i++){const l=(d[i*4]+d[i*4+1]+d[i*4+2])/765,al=d[i*4+3]/255;a[i]=byAlpha?al:al*(useDark?1-l:l)}
  return a;
 }
 function makeShape(img){const w=512,h=288,a=silhouette(img,w,h),d=distanceField(a,w,h);return {w,h,alpha:a,sdf:d}} // 上が0行目
 function textCanvas(t,font='900'){
  const c=document.createElement('canvas');c.width=1536;c.height=864;const g=c.getContext('2d'),lines=String(t||' ').split(/[\/／\n]/);
  g.textAlign='center';g.textBaseline='middle';let s=600/lines.length;const f=()=>g.font=`${font} ${s}px "Hiragino Sans","Noto Sans JP","Arial Black",Arial,sans-serif`;f();
  const m=Math.max(...lines.map(l=>g.measureText(l).width));s=Math.min(s,s*1450/m);f();g.fillStyle='#000';lines.forEach((l,i)=>g.fillText(l,768,432+(i-(lines.length-1)/2)*s*1.05));return c;
 }
 api.shapeOf=img=>makeShape(img);api.textCanvas=textCanvas;
 // 一度作った形は使い回す（文字がキーで切り替わっても、描くたびに作り直さない）
 const shapes=new Map;let shapeCount=0,logoCount=0;
 function updateShape(){
  if(!cfg.shape||!G)return;const logo=state.shapeSrc==='logo'&&images.logo,key=logo?'logo:'+logoCount:'text:'+state.text;
  try{let s=shapes.get(key);if(!s){s=makeShape(logo?images.logo:textCanvas(state.text));s.version=++shapeCount;shapes.set(key,s);if(shapes.size>24)shapes.delete(shapes.keys().next().value)}api.shape=s}catch{toast('形を作れませんでした')}
 }
 let buildingCount=0;
 function updateBuilding(){
  if(!G)return;const [W,H]=api.size,src=sources.sample?mansionBlack(W,H):null,black=src||sources.black||(sources.nothing?null:sources.line),nothing=sources.nothing;
  api.building?.tex&&G.gl.deleteTexture(api.building.tex.tex);api.building=null;
  if(black||nothing){
   const s=Math.min(1,1920/W),w=Math.round(W*s),h=Math.round(H*s);
   const dark=img=>{const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d',{willReadFrequently:true}),k=Math.min(w/img.width,h/img.height);g.fillStyle='#000';g.fillRect(0,0,w,h);const x=(w-img.width*k)/2,y=(h-img.height*k)/2;g.fillStyle='#fff';g.fillRect(x,y,img.width*k,img.height*k);g.drawImage(img,x,y,img.width*k,img.height*k);const d=g.getImageData(0,0,w,h).data,a=new Float32Array(w*h);for(let i=0;i<w*h;i++)a[i]=1-(d[i*4]+d[i*4+1]+d[i*4+2])/765;return a};
   const b=dark(black||nothing),out=new Uint8Array(w*h);
   if(nothing&&!src){const n=dark(nothing);for(let i=0;i<w*h;i++)out[i]=n[i]>.5?1:0}
   else{ // 画像の端とつながっている黒を、建物の外とみなす
    const st=[];for(let x=0;x<w;x++)st.push(x,(h-1)*w+x);for(let y=0;y<h;y++)st.push(y*w,y*w+w-1);
    while(st.length){const i=st.pop();if(out[i]||b[i]<=.5)continue;out[i]=1;const x=i%w;if(x)st.push(i-1);if(x<w-1)st.push(i+1);if(i>=w)st.push(i-w);if(i<w*(h-1))st.push(i+w)}
   }
   const px=new Uint8Array(w*h*4),wall=new Float32Array(w*h);
   for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x,j=((h-1-y)*w+x)*4,v=out[i]?0:1-b[i];wall[i]=v;px[j]=v*255;px[j+1]=out[i]?0:255;px[j+2]=out[i]?0:b[i]*255;px[j+3]=255}
   api.building={w,h,wall,out,tex:G.texture(w,h,{fmt:'rgba8',data:px}),version:++buildingCount}; // wall/outは上が0行目
  }
  if(photoTex){G.gl.deleteTexture(photoTex.tex);photoTex=null}
  if(sources.compare){const c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d'),i=sources.compare,k=Math.min(W/i.width,H/i.height);g.drawImage(i,(W-i.width*k)/2,(H-i.height*k)/2,i.width*k,i.height*k);photoTex=G.texture(W,H,{fmt:'rgba8',data:c})}
 }
 const names={};let pictures=null;
 function mediaChanged(){suite.schedule();void suite.reload().then(()=>suite.settle())}
 function useSample(quiet){for(const k of ['black','line','nothing'])delete sources[k];sources.sample=true;updateBuilding();showPictures();if(!quiet){suite.edit({frameSize:'wide',...(state.clip==='none'?{clip:'wall'}:{})});toast('見本の建物を読み込みました')}mediaChanged()}
 function clearBuilding(){for(const k of ['black','line','nothing','compare','sample'])delete sources[k];delete names.building;updateBuilding();suite.edit({clip:'none',photoK:0});showPictures();mediaChanged()}
 let sampleSet=null;
 function showPictures(){if(!pictures)return;const {black,line,nothing,compare,sample}=sources;if(sample)sampleSet??=mansion();const s=sample?sampleSet:{black,line,nothing};pictures.update({black:s.black,line:s.line,nothing:s.nothing},{sample:sample?'mansion':'',photo:compare?.name||''})}
 async function loadBuilding(list,slot=''){
  if(suite.busy()){toast('書き出しが終わってから読み込んでください');return}
  try{
   const {black,line,nothing}=sources,{pics,photo,warn}=await sortPictures(list,slot,{black,line,nothing},f=>readPicture(f,3840)),v={},own=Object.keys(pics).length>0;
   if(own)delete sources.sample;Object.assign(sources,pics);if(photo)sources.compare=photo;
   const c=pics.nothing||pics.black||pics.line||photo,ratio=c.width/c.height,best=Object.entries(SIZES).sort((a,b)=>Math.abs(Math.log(a[1][0]/a[1][1]/ratio))-Math.abs(Math.log(b[1][0]/b[1][1]/ratio)))[0][0],now=SIZES[state.frameSize];let text='建物の画像を読み込みました';
   if(Math.abs(Math.log(now[0]/now[1]/ratio))>.05&&best!==state.frameSize){v.frameSize=best;text='画像の比率に合わせて、出力サイズを変えました'}
   if(photo&&!state.photoK)v.photoK=.5;if(own&&state.clip==='none')v.clip=pics.black?'wall':'inside';
   suite.edit(v);updateBuilding();names.building=[...Object.values(pics),photo].filter(Boolean).map(p=>p.name).join('、');showPictures();toast(warn||text);mediaChanged();
  }catch(e){console.error(e);toast(e.message||'このファイルは読み込めませんでした')}
 }
 async function loadImage(slot,file){
  if(!file)return;if(suite.busy()){toast('書き出しが終わってから読み込んでください');return}
  try{
   if(cfg.loaders?.[slot])await cfg.loaders[slot](file,api,v=>suite.edit(v));
   else{
    const bmp=await createImageBitmap(file),k=Math.min(1,3840/Math.max(bmp.width,bmp.height)),c=document.createElement('canvas');c.width=Math.round(bmp.width*k);c.height=Math.round(bmp.height*k);c.getContext('2d').drawImage(bmp,0,0,c.width,c.height);bmp.close();
    images[slot]=c;if(slot==='logo'){logoCount++;suite.edit({shapeSrc:'logo'});updateShape()}
   }
   names[slot]=file.name;mediaChanged();
  }catch(e){console.error(e);toast('このファイルは読み込めませんでした'+(e?.jp?'：'+e.jp:''))}
 }
 // 読み込んだ画像・動画・モデルを外す。作品側で後始末が要るものは cfg.unload[slot] に書く
 function removeSlot(slot){
  if(!names[slot]||suite.busy())return;delete names[slot];delete images[slot];
  if(slot==='logo'){suite.edit({shapeSrc:'text'});updateShape()}
  cfg.unload?.[slot]?.(api,v=>suite.edit(v));mediaChanged();toast('外しました');
 }
 let syncBefore='none';
 function removeAudio(){if(!track||suite.busy())return;player.stop();track=null;trackName='';if(state.sync==='audio')suite.edit({sync:syncBefore});mediaChanged();suite.schedule();toast('外しました')}
 async function loadAudio(f){if(!f)return;trackName='解析しています…';suite.schedule();try{track=await analyze(f);trackName=f.name;if(state.sync!=='audio')syncBefore=state.sync;suite.edit({sync:'audio'});mediaChanged()}catch(e){trackName='';toast(e.message)}suite.schedule()}

 // ---- 設定の並び ----
 const items=[],points=[],resets=[],files=[],made=new Set,FIXED=new Set(['frameSize','sec','lite',...(cfg.fixed||[])]);
 const buttons=(list,cols=2)=>h('div',{class:'v2-extra'},h('div',{class:'v2-grid',style:`--cols:${cols}`},...list.map(([text,run])=>h('button',{type:'button',text,onclick:()=>{if(!suite.busy())run()}}))));
 const note=(text,show)=>({el:h('div',{class:'v2-extra'},h('p',{class:'v2-help',text})),show:show||(()=>true)});
 function convert(it){
  const when=it.show,o={when,...(FIXED.has(it.k)?{static:true}:{})};
  if(it.t==='note')return note(it.x,when);
  if(it.t==='buttons')return {el:buttons(it.list.map(([l,run])=>[l,()=>run(api,state,api.set)]),it.cols),show:when||(()=>true)};
  if(it.t==='files'){for(const [slot,label] of it.slots)files.push({slot,label,accept:it.accept||'image/*',note:it.note});return it.note?null:null}
  if(made.has(it.k))throw Error('設定が重複しています：'+it.k);made.add(it.k);items.push(it);if(it.reset)resets.push(it.k);
  if(stateful&&it.reset&&it.t!=='points')o.hint='計算の始まりに使う値です。キーを打つと、その時刻から作り直します';
  if(it.t==='range')return P.range(it.k,it.l,it.min,it.max,it.step,{format:it.f||String,...o,...it.hard});
  if(it.t==='choice')return P.choice(it.k,it.l||'',it.o,o);
  if(it.t==='toggle')return P.toggle(it.k,it.l,o);
  if(it.t==='text')return P.text(it.k,it.l,it.max||40,o);
  if(it.t==='color')return P.color(it.k,it.l,{presets:it.presets?.map(p=>Array.isArray(p)?p:[p.label,p.value]),...o});
  if(it.t==='palette')return P.colors(it.k,it.l,it.max||6,o);
  if(it.t==='points'){
   points.push(it);const p=P.points(it.k,it.l,{...o,min:it.min??1,max:it.max,step:1});
   p.extra=h('div',{class:'v2-extra'},h('div',{class:'v2-grid',style:'--cols:3'},
    h('button',{type:'button',text:'＋ 追加',onclick(){const l=state[it.k];if(suite.busy())return;if(l.length>=it.max){toast(`${it.max}か所までです`);return}const [w,hh]=api.size,n=l.length;selected[it.k]=n;suite.edit({[it.k]:[...l,[Math.round(w*(.25+.5*((n*.618)%1))),Math.round(hh*(.3+.4*((n*.37)%1)))]]})}}),
    h('button',{type:'button',text:'− 削除',onclick(){removePoint(it,selected[it.k]??state[it.k].length-1)}}),
    h('button',{type:'button',text:'印の表示',onclick(){showPoints=!showPoints;suite.schedule()}})),h('p',{class:'v2-help',text:(it.note||'')+'座標はAfter Effectsと同じく左上が 0, 0 です。プレビューの丸い印をドラッグしても動かせます。'}));
   return p;
  }
  throw Error('使えない設定の種類です：'+it.t);
 }
 function removePoint(it,i){const l=state[it.k];if(!suite.busy()&&l.length>(it.min??1)&&l[i])suite.edit({[it.k]:l.filter((_,j)=>j!==i)})}
 const group=(title,list,open)=>({id:title,label:title,items:list.map(convert).filter(Boolean),open});
 const groups=cfg.groups.map((g,i)=>group(g.title,g.items,!g.closed&&i<3));
 groups.push(group('配色・背景',[...cfg.colors||[],{t:'color',k:'background',l:'背景色 (Background)',presets:[['黒','#000000'],['グリーン','#00FF00'],['ブルー','#0000FF']]}]));
 if(cfg.camera)groups.push(group('カメラ',[
  {t:'note',x:'プレビューのドラッグで回転、ホイールで寄り引き、Shift＋ドラッグで平行移動できます。'},
  {t:'buttons',list:(cfg.cams||[['正面',{yaw:0,pitch:0}],['斜め上',{yaw:-28,pitch:28}],['真上',{yaw:0,pitch:85}],['見上げ',{yaw:20,pitch:-20}]]).map(([l,v])=>[l,()=>suite.edit({...v,panX:0,panY:0})]),cols:4},
  {t:'range',k:'yaw',l:'横の角度',min:-180,max:180,step:.5,f:v=>v.toFixed(1)+'°',hard:{min:-36000,max:36000}},{t:'range',k:'pitch',l:'縦の角度',min:cfg.minPitch??-89,max:89,step:.5,f:v=>v.toFixed(1)+'°'},
  {t:'range',k:'dist',l:'距離',min:cfg.camera.min||1.5,max:cfg.camera.max||14,step:.05,f:f2},{t:'range',k:'fov',l:'画角',min:8,max:80,step:1,f:v=>v.toFixed(1)+'°',hard:{type:'number'}},
  {t:'range',k:'panX',l:'横の移動',min:-3,max:3,step:.01,f:f2,hard:{min:-50,max:50}},{t:'range',k:'panY',l:'縦の移動',min:-3,max:3,step:.01,f:f2,hard:{min:-50,max:50}},
  {t:'choice',k:'autoCam',l:'自動の動き',o:{none:'なし',turn:'一周',sway:'ゆれる',push:'寄り引き'}},
  {t:'range',k:'camAmp',l:'動きの大きさ',min:1,max:90,step:1,f:fmt.deg,show:s=>s.autoCam==='sway'||s.autoCam==='push'}]));
 groups.push(group('建物マスク',[
  {t:'choice',k:'clip',l:'切り抜き',o:{none:'なし',inside:'建物の形',wall:'壁だけ',window:'窓だけ'}},{t:'range',k:'photoK',l:'写真を下に敷く明るさ',min:0,max:1,step:.05,f:fmt.or0(pct)},
  {t:'note',x:'建物の画像は、左の「素材・プロジェクト」で読み込みます。敷いた写真は書き出しにも入るので、確認用に使ってください。'}],cfg.maskClosed===false));
 if(cfg.pulse)groups.push(group('音・テンポ連動',[
  {t:'choice',k:'sync',l:'連動のしかた',o:{none:'なし',bpm:'テンポ',audio:'音声'}},{t:'range',k:'syncAmt',l:cfg.pulse,min:0,max:1.5,step:.05,f:pct,show:s=>s.sync!=='none'},
  {t:'range',k:'bpm',l:'テンポ (BPM)',min:40,max:200,step:1,f:v=>String(Math.round(v*10)/10),show:s=>s.sync==='bpm',hard:{type:'number'}},{t:'choice',k:'sound',l:'反応する音',o:{low:'低音',mid:'中音',high:'高音',all:'全体'},show:s=>s.sync==='audio'}],false));
 groups.push(group('仕上げ',[{t:'range',k:'exposure',l:'明るさ',min:.2,max:3,step:.05,f:f2},{t:'range',k:'contrast',l:'コントラスト',min:.6,max:1.8,step:.05,f:f2},{t:'range',k:'sat',l:'彩度',min:0,max:2,step:.05,f:f2},{t:'range',k:'glow',l:'グロー（光のにじみ）',min:0,max:2,step:.05,f:fmt.or0(f2)},{t:'range',k:'glowSize',l:'グローの広がり',min:.2,max:1.6,step:.05,f:f2}]));
 {const n=h('p',{class:'v2-help'}),g=group('出力',[{t:'range',k:'sec',l:stateful?'1回の長さ':'1周の長さ（ループ）',min:2,max:60,step:1,f:sec},{t:'choice',k:'frameSize',l:'出力サイズ',o:Object.fromEntries(Object.entries(SIZES).map(([k,v])=>[k,v[2]]))},{t:'choice',k:'output',l:'出力する素材',o:OUTPUTS}]);
  g.items.push({el:h('div',{class:'v2-extra'},n),show:()=>true,update(v){n.textContent=NOTES[v.output]||''}},P.seed(),P.toggle('lite','プレビューを軽くする',{static:true,hint:'軽くするのはプレビューだけです。書き出しは、いつも最高画質です'}));groups.push(g);made.add('seed');made.add('lite')}
 const params=[P.data('look')];for(const k in DEFAULTS)if(!made.has(k)&&k!=='look')params.push(k==='shapeSrc'?P.choice(k,'形の元',{text:'文字',logo:'ロゴ画像'},{static:true}):P.data(k));

 // ---- 素材（左のパネル） ----
 const picker=(slot,label,accept)=>{const f=h('input',{type:'file',accept,hidden:true,onchange(){void loadImage(slot,f.files[0]);f.value=''}});return h('div',{},h('button',{type:'button',text:label,style:'width:100%',onclick:()=>f.click()}),f)};
 const status=[],nameOf=slot=>{const p=h('p',{class:'v2-help'});status.push(()=>{p.hidden=!names[slot];p.textContent=names[slot]||''});return p};
 const offOf=slot=>{const b=h('button',{type:'button',hidden:true,text:'外す',style:'width:100%;margin-top:4px',onclick:()=>removeSlot(slot)});status.push(()=>{b.hidden=!names[slot]});return b};
 const seen=new Set;for(const f of files){if(seen.has(f.slot))continue;seen.add(f.slot);suite.block('project',f.label,picker(f.slot,'読み込む…',f.accept),nameOf(f.slot),offOf(f.slot),f.note?h('p',{class:'v2-help',text:f.note}):null)}
 pictures=createBuildingImages(suite,{load:loadBuilding,locked:()=>{if(!suite.busy())return false;toast('書き出しが終わってから読み込んでください');return true},samples:{mansion:'洋館'},sample:()=>useSample(),clear:clearBuilding,compare:true,use:'この作品では、BlackとNothingの黒い所を使います（Lineは絵には使いません）。Black1枚だけでも、窓と建物の外を自動で見分けます。'});showPictures();
 if(cfg.pulse){
  const f=h('input',{type:'file',accept:'audio/*',hidden:true,onchange(){void loadAudio(f.files[0]);f.value=''}}),p=h('p',{class:'v2-help'}),b=h('button',{type:'button',onclick(){audible=!audible;if(!audible)player.stop();suite.schedule()}});
  const off=h('button',{type:'button',id:'audio-off',hidden:true,text:'外す',style:'width:100%;margin-top:4px',onclick:removeAudio});status.push(()=>{off.hidden=!track});
  status.push(()=>{p.textContent=trackName?`${trackName}${track?`（${track.duration.toFixed(1)}秒）`:''}。0フレーム目と曲の先頭がそろいます。MP4に音は入りません。`:'曲を選ぶと、音に合わせて動きます。MP4に音は入りません。';b.textContent=`再生中に鳴らす：${audible?'ON':'OFF'}`;b.disabled=!track});
  suite.block('project','曲（音の連動）',h('div',{class:'v2-stack two'},h('button',{type:'button',text:'曲を選ぶ…',onclick:()=>f.click()}),b),off,p,f);
 }
 addEventListener('dragover',e=>e.preventDefault());
 addEventListener('drop',e=>{e.preventDefault();const l=[...(e.dataTransfer?.files||[])],f=l[0];if(!f)return;if(isBuildingDrop(l)){void loadBuilding(l);return}if(f.type.startsWith('audio/')&&cfg.pulse){void loadAudio(f);return}const slot=(typeof cfg.dropSlot==='function'?cfg.dropSlot(f):cfg.dropSlot)||(cfg.shape?'logo':'');if(slot)void loadImage(slot,f);else void loadBuilding([f])});

 // ---- 見本 ----
 // 見本は見た目と動きだけを変え、背景・サイズ・建物・出力は残す
 const KEEP=['background','frameSize','clip','photoK','seed','lite','output','sync','bpm','syncAmt','sound',...cfg.keep||[]];
 function lookChange(id){
  const own=cfg.looks[id][1],v={...structuredClone(DEFAULTS),...structuredClone(own),look:id};for(const k of KEEP)if(!(k in own))delete v[k];
  const [w,hh]=api.size;for(const it of points)if(v[it.k])v[it.k]=v[it.k].map(p=>[Math.round(p[0]*w/1920),Math.round(p[1]*hh/1080)]);
  if(images.logo&&state.shapeSrc==='logo')v.shapeSrc='logo';else if(cfg.shape&&!('text' in own))v.text=state.text;
  // 見本が付けた切り抜きは、次の見本へ持ち越さない
  if(!('clip' in own)&&'clip' in (cfg.looks[state.look]?.[1]||{}))v.clip='none';
  if(!api.building&&(v.clip&&v.clip!=='none'||cfg.looks[id][3])){useSample(true);toast('見本の建物を使っています。「素材・プロジェクト」で自分の画像に替えられます')}
  return v;
 }
 const colorsOf=(id,v)=>[cfg.looks[id]?.[2]||v?.colors||cfg.looks[id]?.[1].colors||DEFAULTS.colors||['#888888']].flat();
 function random(){
  const pick=a=>a[Math.floor(Math.random()*a.length)],id=pick(lookIds),v={...lookChange(id),seed:1+Math.floor(Math.random()*99999)},now={...state,...v};
  for(const it of cfg.groups.flatMap(g=>g.items)){
   if(it.fix||it.show&&!it.show(now))continue;
   if(it.t==='range'&&!it.reset&&Math.random()<.6)v[it.k]=+Math.min(it.max,Math.max(it.min,Math.round((now[it.k]+(Math.random()-.5)*.35*(it.max-it.min))/it.step)*it.step)).toFixed(4);
   if(it.t==='choice'&&it.rand&&Math.random()<.5)v[it.k]=pick(Object.keys(it.o));
  }
  if(cfg.themes&&Math.random()<.6)Object.assign(v,structuredClone(pick(cfg.themes)[1]));
  suite.edit(v);toast(`「${cfg.looks[id][0]}」をもとに作りました`);
 }

 // ---- 描画 ----
 const picks=new Map(items.filter(i=>i.pick).map(i=>[i.k,i.pick]));resets.push('seed');
 const begin=()=>{origin=0;base=0;stale=false;engine.reset?.(state);if(!cfg.live?.(state))engine.step(state,0)};
 const seek=v=>{const x=SIZES[v.frameSize];return {width:x[0],height:x[1]}};
 let ready=false;updateShape();
 suite.start({
  state,groups,params,samples:[...lookIds.map(id=>cfg.looks[id][1]),...(cfg.themes||[]).map(t=>t[1])],outputs:OUTPUTS,sim:stateful,
  simIds:stateful?[...resets,'text','shapeSrc','frameSize','sec']:[],rates:{bpm:'rate',...cfg.rates},wraps:!stateful,
  begin,
  advance(f){
   if(cfg.live?.(state)){origin=0;return}
   // resetの付いた設定がキーで変わった時は、そのフレームから作り直す
   base=0;if(suite.due(resets,f)){origin=base=f;engine.reset?.(state)}else base=origin;
   engine.step(state,f-origin);
  },
  changed(keys){if(keys.includes('text')||keys.includes('shapeSrc'))updateShape();if(stateful&&cfg.live?.(state)&&keys.some(k=>resets.includes(k)||k==='text'))stale=true},
  show(f,{hq,alpha}){
   if(stale){engine.reset?.(state);stale=false}
   const n=total(),frame=stateful?f-origin:f%n;base=f-frame;
   const q=hq||!state.lite?1:.5,w=Math.round(canvas.width*q),hh=Math.round(canvas.height*q),{gl}=G;
   if(!rt||rt.w!==w||rt.h!==hh){rt?.free();rt=G.target(w,hh,{fmt:'rgba16f'})}
   const out=alpha&&state.output==='matte'?'normal':state.output,custom=out!=='normal'&&out!=='matte';
   gl.disable(gl.BLEND);engine.render(state,{frame,phase:frame/n,time:frame/FPS,target:rt,w,h:hh,output:out});
   gl.disable(gl.BLEND);gl.disable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);gl.depthMask(true);
   post3(rt,{mode:alpha?2:out==='matte'?1:0,raw:custom,clip:{none:0,inside:1,wall:2,window:3}[state.clip],wall:api.building?.tex,photo:photoTex,photoK:custom||alpha?0:state.photoK,back:custom?cfg.outputBack?.[out]||[0,0,0]:srgb(state.background),exposure:state.exposure,glow:state.glow,glowSize:state.glowSize,sat:state.sat,contrast:state.contrast});
  },
  async prepare(f){if(!cfg.prepare||!api.video)return false;await cfg.prepare(stateful?f:f%total(),api,state,true)},
  exactMedia:()=>!!api.video,
  follow(f,playing,started){
   if(track&&audible&&state.sync==='audio'){if(!playing)player.stop();else if(started&&f/FPS<track.duration)player.play(track,f/FPS)}else player.stop();
   const v=api.video;if(!v)return;if(!playing){v.pause();return}
   const speed=state.vSpeed||1,d=v.duration||1,want=(stateful?f:f%total())/FPS*speed%d;v.loop=true;v.playbackRate=Math.max(.1,Math.min(8,speed));
   if(started||Math.abs(v.currentTime-want)>.35&&Math.abs(v.currentTime-want)<d-.35)v.currentTime=want;if(v.paused)v.play().catch(()=>{});
  },
  ready:()=>!!engine,size:seek,resize(w,hh){canvas.width=w;canvas.height=hh;api.size=[w,hh];updateBuilding();if(ready&&stateful)queueMicrotask(()=>void suite.reload())},
  quality:1.6,file:v=>`${cfg.file}-${v.look}-${v.seed}`,cycle:v=>v.sec*FPS,
  // 選んだ時に、合う設定も一緒に変える（見本など、まとめて変える時は使わない）
  companion(c){const ids=Object.keys(c);if(ids.length!==1)return {};const id=ids[0];if(id==='text'&&cfg.shape&&state.shapeSrc!=='text')return {shapeSrc:'text'};return picks.get(id)?.(c[id],state)||{}},
  remap(c){if(!c.frameSize||c.frameSize===state.frameSize||!points.length)return null;const a=SIZES[state.frameSize],b=SIZES[c.frameSize];if(!b)return null;return Object.fromEntries(points.map(it=>[it.k,l=>l.map(p=>[Math.round(p[0]*b[0]/a[0]),Math.round(p[1]*b[1]/a[1])])]))},
  looks:lookIds.map(id=>({id,label:cfg.looks[id][0],colors:colorsOf(id)})),look:v=>v.look,pick:id=>suite.edit(lookChange(id)),
  themes:cfg.themes?.map(([label,change])=>({label,colors:[change.colors||Object.values(change)].flat().filter(c=>typeof c==='string'&&normalizeHex(c)),change})),random,reseed:true,
  favorites:{key:cfg.file.toLowerCase()+'_favorites_v1',max:12,label:(v,c)=>({colors:v.colors||colorsOf(c.look),text:`${cfg.looks[c.look]?.[0]||'設定'}・シード ${c.seed}`}),read:(v,c)=>({...c,look:Object.hasOwn(cfg.looks,String(c.look))?c.look:lookIds[0],lite:state.lite,...(typeof v.band==='string'?{sound:v.band}:{})})},
  media:()=>[...Object.values(names),...(track?[trackName]:[])],
  refresh(v){for(const f of status)f();drawHandles(v)}
 });
 ready=true;

 // ---- 点の印とカメラの操作 ----
 const box=suite.preview.appendChild(h('div'));
 const visible=(it,v)=>showPoints&&(!it.show||it.show(v));
 function drawHandles(v){
  const list=points.filter(it=>visible(it,v)).flatMap(it=>v[it.k].map((p,i)=>({it,p,i})));
  while(box.children.length>list.length)box.lastChild.remove();
  list.forEach(({it,p,i},n)=>{
   let b=box.children[n];if(!b){b=h('button',{type:'button',class:'v2-handle'});box.append(b);
    b.onpointerdown=e=>{e.preventDefault();e.stopPropagation();if(suite.busy())return;b.setPointerCapture(e.pointerId);selected[b.it.k]=b.i;suite.schedule()};
    b.onpointermove=e=>{if(b.hasPointerCapture(e.pointerId))move(b.it,b.i,e)};
    b.ondblclick=()=>removePoint(b.it,b.i)}
   b.it=it;b.i=i;b.textContent=i+1;b.title=`${it.l} ${i+1}`;b.style.left=p[0]/api.size[0]*100+'%';b.style.top=p[1]/api.size[1]*100+'%';b.classList.toggle('sel',i===selected[it.k]);
  });
 }
 function move(it,i,e){const r=canvas.getBoundingClientRect(),p=[Math.round((e.clientX-r.left)/r.width*api.size[0]),Math.round((e.clientY-r.top)/r.height*api.size[1])];if(state[it.k][i])api.set({[it.k]:state[it.k].map((q,j)=>j===i?p:q)})}
 let drag=null;canvas.style.touchAction='none';if(cfg.camera)canvas.style.cursor='grab';
 canvas.addEventListener('pointerdown',e=>{
  if(e.button||suite.busy())return;const it=points.find(it=>visible(it,state));
  if(cfg.camera){drag=[e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId)}
  else if(it){drag={it,i:Math.min(selected[it.k]??0,state[it.k].length-1)};canvas.setPointerCapture(e.pointerId);move(it,drag.i,e)}
 });
 canvas.addEventListener('pointermove',e=>{
  if(!drag||suite.busy())return;if(drag.it){move(drag.it,drag.i,e);return}
  const r=canvas.getBoundingClientRect(),dx=(e.clientX-drag[0])/r.height,dy=(e.clientY-drag[1])/r.height;drag=[e.clientX,e.clientY];
  if(e.shiftKey){const k=2*state.dist*Math.tan(state.fov*Math.PI/360);api.set({panX:state.panX-dx*k,panY:state.panY+dy*k})}
  else api.set({yaw:state.yaw-dx*180,pitch:Math.max(cfg.minPitch??-89,Math.min(89,state.pitch+dy*140))});
 });
 for(const t of ['pointerup','pointercancel'])canvas.addEventListener(t,()=>{drag=null});
 canvas.addEventListener('wheel',e=>{if(!cfg.camera||suite.busy())return;e.preventDefault();api.set({dist:Math.min(cfg.camera.max||14,Math.max(cfg.camera.min||1.5,state.dist*Math.exp(e.deltaY*.001)))})},{passive:false});
 return suite;
}
