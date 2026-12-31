import {runWork,R,C,K,N,f,THREE,TAU,EASE,clamp,lerp,smooth} from '../No.0000_Home/studio/architecture/kit.js?v=20261231-14';
import {Solid,makeAir,solidMaterial,stencil} from './solid.js?v=20261231-14';
import {WORLDS} from './worlds.js?v=20261231-14';
import {POP,SUITS} from './poppers.js?v=20261231-14';
import {ring,inset,face,holedWall,outlineWall,reveal,frame,merge,barsTexture,patchPanel,shape} from './frames.js?v=20261231-14';
import {loadModel,isModel} from './models.js?v=20261231-14';
import {clone} from '../No.0000_Home/studio/architecture/vendor/SkeletonUtils.js';
const V3=THREE.Vector3,names=Object.keys(WORLDS),store={own:null};let api=null;
const T=(name,note,look,thumb=.5)=>({name,note,look,thumb});
const types={
 mix:T('窓ごとに別の世界','窓の1つずつが、違う世界の入口になります。',{world:'mix',link:'each',vpMove:.25}),
 ufo:T('光の回廊と飛び出すUFO','ネオンの回廊の奥から、UFOが窓の外まで飛び出します。',{world:'tunnel',link:'each',pop:'ufo',popD:.9,frameGlow:.5,colors:['#FF4FD8','#7A5CFF','#31E1FF']},.52),
 space:T('建物の中は宇宙','全部の窓が1つの宇宙につながり、惑星が見えます。',{world:'space',link:'all',depth:1.2,eyeMove:'lr',eyeAmp:.5,colors:['#7A5CFF','#FF6FB0']}),
 ocean:T('海に沈んだ館','どの窓からも同じ海が見え、魚の群れが窓から窓へ泳ぎます。',{world:'ocean',link:'all',depth:1,eyeMove:'lr',eyeAmp:.3}),
 cave:T('地下の結晶洞窟','階ごとに、光る結晶の洞窟が広がります。',{world:'cave',link:'floor',trans:'dissolve',colors:['#8FF6FF','#7A5CFF','#FF6FD0']}),
 sky:T('雲の上の島','窓を開けると、浮かぶ島と雲の海が広がります。',{world:'sky',link:'floor',trans:'doors',depth:1}),
 forest:T('光る森','建物の奥に、光るきのこと蛍の森が続きます。',{world:'forest',link:'all',trans:'iris',colors:['#7CFFB0','#FFE27A','#5ad0ff']}),
 rooms:T('誰かの部屋','窓ごとに家具の違う部屋があり、順番に明かりがつきます。',{world:'parlor',link:'each',trans:'fade',order:'random',depth:.9}),
 library:T('無限の図書館','奥まで続く本棚から、本が飛び出します。',{world:'library',link:'each',pop:'book',popD:.55,trans:'doors'},.52),
 machine:T('時計じかけの内部','壁の中で、大きな歯車とピストンが動き続けます。',{world:'machine',link:'floor',trans:'shutter',order:'ltr'}),
 city:T('夜の街への窓','窓の奥に別の街があり、車の光が流れます。',{world:'city',link:'all',trans:'split',eyeMove:'ud',eyeAmp:.3,colors:['#FF4FD8','#31E1FF']}),
 snow:T('雪の村','オーロラの下の小さな村に、雪が降ります。',{world:'snow',link:'floor',trans:'iris',colors:['#7CFFB0','#7A5CFF']})
};
const TRANS={iris:'円く開く',doors:'扉が開く',shutter:'巻き上げ',split:'左右に分かれる',dissolve:'溶ける',fade:'明かりがつく',none:'開いたまま'},LINK={each:'窓ごと',floor:'階ごと',all:'全部つなぐ'};
const PWORLD={auto:'おまかせ',...Object.fromEntries(names.map(k=>[k,WORLDS[k][0]])),own:'自分のモデル',shut:'閉じたまま'};
const own=r=>r.data?.portal||{};
// 並び順。0〜1で返す
function orders(list,how,rand,wall){const v=list.map((w,i)=>how==='ltr'?w.cx:how==='rtl'?-w.cx:how==='center'?Math.hypot((w.cx-wall.cx)/wall.w,(w.cy-wall.cy)/wall.w):how==='up'?w.cy:how==='down'?-w.cy:how==='random'?rand():0),a=Math.min(...v),b=Math.max(...v);return v.map(x=>b-a<1e-6?0:(x-a)/(b-a))}
runWork({no:'T-0058',rates:{popC:'rate',mSpin:'rate'},slug:'WindowPortal',title:'Window Portal 異世界への窓',types,typeTitle:'演出',defaults:{persp:.55,eyeY:-.1,winGlow:.08,glow:.8,dur:10,light:.9,amb:.12,lightX:-.6,lightY:.7},colors:['#8FF6FF','#7A5CFF'],colorLabel:'世界の光の色',keep:[],
 timeNote:'「開いて閉じる」と「開いたまま」は、最後のコマが最初のコマにつながります。',
 sections:[
  {title:'窓の奥の世界',items:[
   C('world','世界',{mix:'窓ごとに別々',...Object.fromEntries(names.map(k=>[k,WORLDS[k][0]])),own:'自分のモデル'},'mix',{cols:3,rnd:['mix',...names]}),
   C('link','部屋のつながり',LINK,'each',{cols:3,rnd:true,note:'つなげた窓からは、同じ1つの空間が見えます。'}),
   R('depth','奥行き',.3,3,.05,1,f.x,{rnd:[.7,1.6]}),R('roomy','部屋を窓より広く',1,2.5,.05,1,f.x,{when:s=>s.link==='each'}),R('fine','中の物の大きさ',.4,2,.05,1,f.pct),
   R('roomLight','部屋の明るさ',0,3,.05,1,f.pct,{live:true}),R('flick','明かりのまたたき',0,1,.05,0,f.off(f.pct),{live:true})]},
  {title:'パースと消失点',items:[
   R('vpX','消失点の左右',-1.5,1.5,.02,0,f.side,{live:true}),R('vpY','消失点の高さ',-1.5,1.5,.02,0,f.tall,{live:true}),
   R('align','窓ごとに正面から見る',0,1,.02,.55,f.off(f.pct,'建物で1つの視点'),{live:true,note:'0%にすると、すべての窓が1つの視点にそろいます。横に長い建物では、上げると奥まで見えます。'}),
   R('vpMove','消失点の動き',0,1.5,.05,0,f.off(f.pct),{live:true})]},
  {title:'開き方',items:[
   C('trans','開き方',TRANS,'iris',{cols:3,rnd:true}),C('cycle','1本の流れ',{both:'開いて閉じる',open:'開くだけ',close:'閉じるだけ'},'both',{cols:3,live:true,when:s=>s.trans!=='none'}),
   R('transT','遷移の時間',.2,5,.1,1.4,f.sec,{live:true,when:s=>s.trans!=='none'}),R('spread','窓ごとのずれ',0,1,.02,.5,f.off(f.pct,'一斉に'),{live:true,when:s=>s.trans!=='none'}),
   C('order','開く順番',{ltr:'左から',rtl:'右から',center:'中央から',up:'下から',down:'上から',random:'ばらばら'},'center',{cols:3,rnd:true}),
   R('edge','開くふちの光',0,3,.05,1,f.off(f.pct),{live:true,when:s=>!['none','doors','fade'].includes(s.trans)})]},
  {title:'枠と壁',items:[
   R('thick','枠の厚み（奥行き）',0,1.5,.01,.28,f.off(f.pct,'薄い')),R('frameW','額縁の太さ',0,.3,.005,.05,f.off(f.pct)),K('frameC','枠の色','#8d8172'),R('frameGlow','額縁の光',0,3,.05,0,f.off(f.pct),{live:true}),
   R('bars','Lineの窓の桟を残す',0,12,.5,0,f.off(v=>'太さ '+v)),
   C('wallShow','壁',{show:'絵柄を映す',black:'黒（窓の中だけ）'},'show',{cols:2,note:'「黒」では、実際の建物の壁がそのまま見え、窓の中だけが光ります。'})]},
  {title:'窓からの飛び出し',items:[
   C('pop','飛び出す物',{none:'なし',auto:'世界に合わせる',...Object.fromEntries(Object.entries(POP).map(([k,v])=>[k,v[0]])),own:'自分のモデル'},'none',{cols:3,rnd:['none','auto','ufo','whale','star','plane'],note:'「なし」のときは、窓の外へは何もはみ出しません。'}),
   R('popD','飛び出す距離',-.5,2,.05,.7,v=>v<=0?'窓の中だけ':f.pct(v),{live:true,when:s=>s.pop!=='none'}),R('popS','大きさ',.2,2,.05,1,f.pct,{live:true,when:s=>s.pop!=='none'}),R('popN','飛び出す窓の割合',.05,1,.05,.5,f.pct,{when:s=>s.pop!=='none'}),R('popC','1本の中の回数',1,6,1,1,v=>v+' 回',{live:true,when:s=>s.pop!=='none'}),R('popW','外での動きの広さ',0,2,.05,.8,f.pct,{live:true,when:s=>s.pop!=='none'})]},
  {title:'自分のモデル',when:()=>true,items:[R('mSize','モデルの大きさ',.1,3,.05,1,f.pct,{live:true}),R('mTurn','向き',-180,180,1,0,f.deg,{live:true}),R('mSpin','回転',0,6,1,0,f.off(v=>v+' 周'),{live:true}),R('mClip','モデルの動き',1,20,1,1,v=>v+' 番目')]}
 ],
 setup(a){
  api=a;const {$}=a,d=document.createElement('div');d.className='af-control';d.innerHTML='<div class="ff-grid" style="--cols:1;margin-top:0"><button type="button" id="model-pick">3Dモデルを読み込む（GLB・FBX・OBJ）</button></div><input id="model-file" type="file" accept=".glb,.gltf,.bin,.fbx,.obj,.png,.jpg,.jpeg" multiple hidden><p id="model-name" class="af-note">部屋の中や、飛び出す物に使えます。画面へのドロップでも読み込めます。外部には送信しません。</p>';a.panel('3Dモデル').append(d);
  const note=$('model-name').textContent,off=a.unloadButton($('model-name'),{keys:{world:'mix',pop:'none'},clear(){store.own=null;$('model-name').textContent=note}});
  a.openModel=async files=>{if(a.locked())return;a.setBusy(true,'モデルを読み込んでいます…');try{store.own=await loadModel(files);$('model-name').textContent=`${store.own.name}（動き ${store.own.clips.length} 種類）`;off.remember();off.show();a.rebuildScene();a.set(a.state.world==='own'||a.state.pop==='own'?{}:{pop:'own'})}catch(e){a.toast(e.message||'このモデルは読み込めませんでした')}a.setBusy(false)};
  $('model-pick').onclick=()=>$('model-file').click();$('model-file').onchange=e=>{const x=[...e.target.files];e.target.value='';if(x.length)void a.openModel(x)};
 },
 rebuild:['colors'],
 drop(files,a){if(!files.some(isModel))return false;void a.openModel(files);return true},
 // 選んだ窓だけの設定
 regionPanel(el,regions,a){
  const list=regions.filter(r=>r.type==='window'||r.type==='door');if(!list.length){el.innerHTML='<p class="af-note">窓を選ぶと、その窓だけの世界や奥行きを決められます。</p>';return}
  const v=own(list[0]),num=(k,l,min,max,step,def,fmt)=>`<div class="af-control"><label>${l}<output>${v[k]===undefined?'全体と同じ':fmt(v[k])}</output></label><input type="range" data-k="${k}" min="${min}" max="${max}" step="${step}" value="${v[k]??def}"></div>`;
  el.innerHTML=`<div class="af-row">選んだ窓（${list.length}）だけの設定</div><div class="af-control"><label>世界</label><select data-k="world" style="width:100%;font:inherit;padding:8px;border-radius:8px">${Object.entries(PWORLD).map(([k,l])=>`<option value="${k}"${(v.world||'auto')===k?' selected':''}>${l}</option>`).join('')}</select></div><div class="af-control"><label>部屋ID（同じ番号の窓は、同じ空間につながる）</label><input type="text" data-k="room" maxlength="12" value="${String(v.room||'').replace(/[<>"&]/g,'')}" placeholder="空欄なら全体の設定" style="width:100%;box-sizing:border-box;font:inherit;padding:8px;border-radius:8px"></div>${num('depth','奥行き',.3,3,.05,1,f.x)}${num('vpX','消失点の左右',-1.5,1.5,.02,0,f.side)}${num('vpY','消失点の高さ',-1.5,1.5,.02,0,f.tall)}${num('light','明るさ',0,3,.05,1,f.pct)}${num('thick','枠の厚み',0,1.5,.01,.28,f.pct)}<div class="af-control"><label>飛び出し</label><div class="ff-grid" style="--cols:3">${[['','全体と同じ'],['on','この窓から出す'],['off','出さない']].map(([k,l])=>`<button type="button" data-pop="${k}" aria-pressed="${(v.pop||'')===k}">${l}</button>`).join('')}</div></div><div class="ff-grid" style="--cols:1"><button type="button" data-clear>この窓の設定を消す</button></div>`;
  const save=n=>{a.setRegionData(list.map(r=>r.id),{portal:n});for(const r of list)r.data={...r.data,portal:n};this.regionPanel(el,regions,a)};
  const put=p=>{if(a.locked())return;const n={...v,...p};for(const k of Object.keys(n))if(n[k]===''||n[k]==='auto'||n[k]===undefined)delete n[k];save(n)};
  for(const e of el.querySelectorAll('[data-k]'))e.onchange=()=>put({[e.dataset.k]:e.type==='range'?Number(e.value):e.value.trim()});for(const e of el.querySelectorAll('[data-pop]'))e.onclick=()=>put({pop:e.dataset.pop});el.querySelector('[data-clear]').onclick=()=>{if(!a.locked())save(null)};
 },
 build(c,s){
  const {scene,wall}=c,rnd=c.rand;c.renderer.localClippingEnabled=true;
  let list=c.regions.filter(r=>(r.type==='window'||r.type==='door')&&r.on!==false&&r.w>.05&&r.h>.05);
  if(!list.length)list=c.bays.map((b,i)=>{const m=Math.min(b.w,b.h)*.14,x0=b.x0+m,x1=b.x1-m,y0=b.y0+m,y1=b.y1-m;return {id:'b'+i,x0,x1,y0,y1,w:x1-x0,h:y1-y0,cx:b.cx,cy:b.cy,loops:[[[x0,y0],[x1,y0],[x1,y1],[x0,y1]]],data:{},floor:Math.round((b.cy-wall.y0)/wall.h*3)}});
  list=list.slice(0,250);
  const wins=list.map(r=>{const L=r.loops.map(ring).filter(l=>l.length>2),big=L.reduce((a,b)=>Math.abs(shapeArea(b))>Math.abs(shapeArea(a))?b:a);return {...r,r,o:own(r),ring:big,islands:L.filter(l=>l!==big),m:Math.min(r.w,r.h)}}),ord=orders(wins,s.order,rnd,wall);wins.forEach((w,i)=>{w.ord=ord[i]});
  // ---------- 壁と枠 ----------
  const black=s.wallShow==='black',holeW=wins.map(w=>w.o.world==='shut'?{...w,islands:[]}:w),blackM=()=>new THREE.ShaderMaterial({vertexShader:'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'void main(){gl_FragColor=vec4(0.);}',blending:THREE.NoBlending});
  const wm=black?blackM():c.wallMaterial(),walls=[holedWall,outlineWall].map(f=>{const m=new THREE.Mesh(f(c,holeW),wm);m.receiveShadow=true;m.renderOrder=-10;scene.add(m);return m});
  const fm=new THREE.MeshStandardMaterial({color:s.frameC,roughness:.7,envMapIntensity:.5}),gm=new THREE.MeshStandardMaterial({color:s.frameC,roughness:.45,metalness:.15}),rv=[],fr=[];
  for(const w of wins){w.t=(w.o.thick??s.thick)*w.m;const fw=Math.min(.3,s.frameW)*w.m;if(w.t>.005)rv.push(reveal(w.ring,0,-w.t));for(const q of w.islands)fr.push(new THREE.ExtrudeGeometry(shape(q),{depth:Math.max(.02,w.t),bevelEnabled:false}).translate(0,0,-Math.max(.02,w.t)-.002));if(fw>.004)fr.push(frame(w.ring,fw,Math.max(.03,Math.min(w.t*.6,fw*1.6))).translate(0,0,-.003))}
  for(const [L,m] of [[rv,fm],[fr,gm]])if(L.length){const o=new THREE.Mesh(merge(L),m);o.receiveShadow=true;o.castShadow=m===gm;o.renderOrder=-9;scene.add(o)}
  let bars=null;if(s.bars>0){const t=barsTexture(c.b,s.bars*c.b.H/1080);if(t){const g=[];for(const w of wins)if(w.o.world!=='shut')g.push(c.uv(face(w.ring,0)).translate(0,0,-Math.max(.01,w.t*.3)));bars=new THREE.Mesh(merge(g),new THREE.MeshStandardMaterial({color:s.frameC,roughness:.6,alphaMap:null,map:t,alphaTest:.5}));bars.renderOrder=-8;bars.receiveShadow=true;scene.add(bars)}}
  // ---------- 部屋に分ける ----------
  const groups=new Map,pickWorld=(w,i)=>w.o.world&&w.o.world!=='auto'?w.o.world:s.world==='mix'?null:s.world,mixed=names.slice().sort(()=>rnd()-.5);
  wins.forEach((w,i)=>{if(w.o.world==='shut')return;const k=w.o.room?'id:'+w.o.room:s.link==='all'&&!w.o.world?'all':s.link==='floor'&&!w.o.world?'floor'+(w.floor??0):'w'+i;if(!groups.has(k))groups.set(k,[]);groups.get(k).push(w)});
  const rooms=[];let gi=0;
  for(const [key,ws] of groups){
   if(gi>=254)break;const i=gi++,x0=Math.min(...ws.map(w=>w.x0)),x1=Math.max(...ws.map(w=>w.x1)),y0=Math.min(...ws.map(w=>w.y0)),y1=Math.max(...ws.map(w=>w.y1)),joined=ws.length>1,o=ws.find(w=>Object.keys(w.o).length)?.o||{},cx=(x0+x1)/2,cy=(y0+y1)/2,k=joined?1:s.roomy,w=(x1-x0)*k,h=(y1-y0)*k,q=Math.min(w,h)*(key==='all'?.62:1)*s.fine,tz=-Math.max(...ws.map(v=>v.t))*.9,id=ws.map(v=>pickWorld(v)).find(Boolean)||mixed[i%mixed.length],air=makeAir();
   const g=new THREE.Group;g.matrixAutoUpdate=false;scene.add(g);
   // 横に長すぎる部屋でも奥行きが足りるようにする
   const r={i,x0:cx-w/2,x1:cx+w/2,y0:joined&&s.link!=='all'?y0-(y1-y0)*.06:cy-h/2,y1:cy+h/2,w,h,cx,cy,q,D:q/s.fine*1.45*s.depth*(o.depth??1)*(joined?1.25:1),rand:rnd,air,ref:i+1,group:g,mat:(p={})=>solidMaterial(air,{ref:i+1,cut:1,...p}),palC:t=>c.ramp(t),every:(n,t)=>Math.max(1,Math.round(t.dur/n)),solid(sol,p){const m=new THREE.Mesh(sol.build(),r.mat(p));m.frustumCulled=false;g.add(m);return m}};
   r.h=r.y1-r.y0;r.cy=(r.y0+r.y1)/2;const D0=r.D,wd=WORLDS[id]?id:'tunnel',up=WORLDS[wd][1](r);r.lc??=new THREE.Color(1,1,1);const room={r,ws,o,id,up,g,D0,tz};
   // 自分のモデルを部屋に置く
   if(id==='own'&&store.own){const m=ownModel(s,rnd);m.stencil(i+1,true);g.add(m.root);room.own=m}
   // ステンシル：この部屋が見えてよい窓の範囲
   const st=new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:false});st.stencilWrite=true;st.stencilRef=i+1;st.stencilFunc=THREE.AlwaysStencilFunc;st.stencilZPass=THREE.ReplaceStencilOp;const sm=new THREE.Mesh(merge(ws.map(v=>face(v.ring,0))),st);sm.renderOrder=-7;scene.add(sm);
   ws.forEach(v=>{v.room=room});rooms.push(room);
  }
  // ---------- 閉じた窓 ----------
  const MODE={iris:1,shutter:2,split:3,dissolve:4,fade:4.2,doors:5},panels=[];
  wins.forEach(w=>{const shut=w.o.world==='shut';if(s.trans==='none'&&!shut)return;const z=-Math.max(.012,w.t*.85),mk=side=>{const u={pOpen:{value:0},pMode:{value:shut?1:MODE[s.trans]||1},pSide:{value:side},pBlack:{value:black?1:0},pBox:{value:new THREE.Vector4(w.cx,w.cy,w.w/2,w.h/2)},pGlow:{value:new THREE.Color}},m=patchPanel(black?new THREE.MeshStandardMaterial({color:0,metalness:1,roughness:1,envMapIntensity:0,side:THREE.DoubleSide}):c.wallMaterial({side:THREE.DoubleSide}),u),o=new THREE.Mesh(c.uv(face(w.ring,0)),m);o.receiveShadow=true;o.renderOrder=-6;const h=new THREE.Group;h.position.set(side?w.cx+side*w.w/2:0,0,z);o.position.x=side?-h.position.x:0;h.add(o);scene.add(h);return {h,u,side,w,shut,m}};panels.push(...(s.trans==='doors'&&!shut?[mk(-1),mk(1)]:[mk(0)]));if(s.trans==='fade'&&!shut)panels.at(-1).fade=true});
  // ---------- 飛び出す物 ----------
  const pops=[];if(s.pop!=='none'){const share=rooms.length?wins.map((w,i)=>({w,k:rnd()})):[],need=Math.max(1,Math.round(wins.length*s.popN)),chosen=new Set(share.filter(v=>v.w.room&&v.w.o.pop!=='off').sort((a,b)=>a.k-b.k).slice(0,need).map(v=>v.w));for(const w of wins)if(w.room&&w.o.pop==='on')chosen.add(w);
   for(const w of chosen){const kind=s.pop==='auto'?(w.room.id==='own'?'star':SUITS[w.room.id]):s.pop,ref=w.room.r.ref,air=w.room.r.air;if(kind==='own'){if(!store.own)continue;const a=ownModel(s,rnd),b=ownModel(s,rnd);a.stencil(ref,true);b.stencil(0,false);w.room.g.add(a.root,b.root);pops.push({w,own:[a,b],k:{},ph:rnd()});continue}
    const [,make,k]=POP[kind]||POP.star,geo=make(),warp=k.swim?`wv.x+=sin(uT*6.2832*${k.swim<1?6:18}.+position.z*4.)*(.35-position.z)*${k.swim<1?'.09':'.16'}*uQ0;`:k.flap?'{float a=.35+.85*sin(uT*6.2832*16.);wv.y=abs(position.x)*sin(a);wv.x=position.x*cos(a);}':'';const inn=new THREE.Mesh(geo,solidMaterial(air,{ref,cut:1,warp:warp.replace('*uQ0',''),side:THREE.DoubleSide})),out=new THREE.Mesh(geo,solidMaterial({...air,uFd:{value:0},uAo:{value:0},uDir:{value:new THREE.Color(1.1,1.05,1)},uDv:{value:new V3(-.5,.6,.65).normalize()},uAt:{value:new THREE.Color('#8a92a8')},uAb:{value:new THREE.Color('#4a4a5a')},uLp:{value:new V3},uLr:{value:6}},{ref:0,cut:-1,warp:warp.replace('*uQ0',''),side:THREE.DoubleSide}));out.castShadow=true;out.renderOrder=8;inn.frustumCulled=out.frustumCulled=false;w.room.g.add(inn,out);pops.push({w,inn,out,k,ph:rnd()})}}
  const tmp=new THREE.Color,P=(p,w,t)=>{ // 奥から出て、窓の外で輪を描き、奥へ戻る
   const q=w.m,D=w.room.r.D,a=t*TAU,k=(1-Math.cos(a))/2,z=lerp(-Math.min(D*.6,q*2.2),s.popD*q*1.1,EASE.soft(k)),o=smooth(0,Math.max(.05,s.popD)*q*1.1,z);return p.set(w.cx+Math.sin(a)*o*q*s.popW*1.6+Math.sin(a*2)*q*.08*(1-o),w.cy+o*q*s.popW*.25+Math.sin(a*2)*q*.06,z-w.room.tz)},p0=new V3,p1=new V3;
  const env=(w,t)=>{if(s.trans==='none')return 1;const L=s.transT/t.dur,room=Math.min(L,.45),span=s.cycle==='both'?.5-room*1.02-.04:1-room*1.02-.06,at=x=>clamp((t.p-x)/room),d=.02+w.ord*Math.max(0,span)*s.spread;if(s.cycle==='open')return at(d);if(s.cycle==='close')return 1-at(d);return Math.min(at(d),1-clamp((t.p-(1-.02-room-w.ord*Math.max(0,span)*s.spread))/room))};
  return {update(t,ns){s=ns;walls[0].visible=s.clip!=='free';walls[1].visible=s.clip==='free';
   const n=Math.max(1,Math.round(t.dur/8));gm.emissive.copy(c.palette(t.p)).multiplyScalar(s.frameGlow*1.4);
   for(const w of wins)w.open=env(w,t);
   for(const {r,ws,o,up,g,own,tz} of rooms){
    const u=r.air,D=c.eye.z,mv=s.vpMove*.5,a=t.p*TAU+r.i*2.4,al=s.align,fx=(c.eye.x-r.cx)/D,fy=(c.eye.y-r.cy)/D,sx=al*fx-((o.vpX??s.vpX)+Math.sin(a)*mv)*r.w/r.D*.5,sy=al*fy-((o.vpY??s.vpY)+Math.cos(a)*mv)*r.h/r.D*.5;
    u.uSh.value.set(sx,sy);g.matrix.set(1,0,sx,sx*tz,0,1,sy,sy*tz,0,0,1,tz,0,0,0,1);g.matrixWorldNeedsUpdate=true;
    const op=Math.max(...ws.map(w=>w.open)),fl=1-s.flick*(.5+.5*Math.sin(t.p*TAU*Math.round(t.dur*2.3)+r.i*7)*Math.sin(t.p*TAU*Math.round(t.dur*3.7)+r.i*3)),L=s.roomLight*(o.light??1)*(s.trans==='fade'?EASE.soft(op):1)*fl;
    g.visible=op>0;u.uT.value=t.p*n;u.uE.value=Math.sqrt(s.roomLight)*fl;u.uOpen.value=L;u.uLc.value.copy(r.lc);if(r.dir)u.uDir.value.copy(r.dir);u.uC0.value.copy(c.ramp(0));u.uC1.value.copy(c.ramp(1));if(op>0)up(t);
    r.gain=L;own?.pose(r.cx,r.y0,-r.D*.45,r.h*.72*s.mSize,s.mTurn*Math.PI/180+t.p*TAU*s.mSpin,t);
   }
   for(const {g,r} of rooms)g.traverse(m=>{if(m.material?.uniforms?.uGain)m.material.uniforms.uGain.value=r.gain});
   for(const v of panels){const e=EASE.inout(v.shut?0:v.w.open);v.h.visible=v.w.open<1||v.shut;v.u.pOpen.value=e;v.u.pGlow.value.copy(c.palette(v.w.ord)).multiplyScalar(s.edge);if(v.side)v.h.rotation.y=v.side*-e*1.75;if(v.fade)v.u.pOpen.value=Math.min(1,v.w.open*3)}
   for(const v of pops){const w=v.w,tt=t.p*s.popC+v.ph*.35-.175+(s.trans==='none'?v.ph:0),k=v.k,S=w.m*.8*s.popS;P(p0,w,tt);P(p1,w,tt+.004);const d=p1.sub(p0),yaw=Math.atan2(d.x,d.z),pitch=-Math.atan2(d.y,Math.hypot(d.x,d.z)),vis=w.open>.6;
    if(v.own){for(const m of v.own){m.pose(p0.x,p0.y-S*.5,p0.z,S*s.mSize,s.mTurn*Math.PI/180+t.p*TAU*s.mSpin,t);m.root.visible=vis}continue}
    for(const m of [v.inn,v.out]){m.visible=vis;m.position.copy(p0);m.scale.setScalar(S);if(k.spin)m.rotation.set(.22,t.p*TAU*n*4,Math.sin(tt*TAU)*-.35,'ZXY');else if(k.roll)m.rotation.set(.25*Math.sin(tt*TAU),.5*Math.sin(tt*TAU),t.p*TAU*n*2);else if(k.face)m.rotation.set(.9+Math.sin(tt*TAU*2)*.2,Math.sin(tt*TAU)*.5,Math.sin(tt*TAU)*.3);else if(k.up)m.rotation.set(0,t.p*TAU*n,Math.sin(tt*TAU*2)*.12);else m.rotation.set(k.flap?pitch*.5+.7:pitch*.6,yaw,Math.sin(tt*TAU)*(k.bank?-.8:-.25),'YXZ')}
    v.out.material.uniforms.uLp.value.set(p0.x-3,p0.y+4,p0.z+5);v.out.material.uniforms.uSh.value.copy(w.room.r.air.uSh.value)}
   if(bars)bars.material.color.set(black?'#000000':s.frameC);
  }};
 }});
const shapeArea=p=>{let a=0;for(let i=0,j=p.length-1;i<p.length;j=i++)a+=p[j][0]*p[i][1]-p[i][0]*p[j][1];return a/2};
// 読み込んだモデル。inside=壁より奥だけ、そうでなければ手前だけを描く
function ownModel(s){
 const src=store.own,root=new THREE.Group,m=clone(src.root),mx=src.clips.length?new THREE.AnimationMixer(m):null,cl=src.clips[(s.mClip-1)%Math.max(1,src.clips.length)];if(mx)mx.clipAction(cl).play();root.add(m);
 return {root,stencil(ref,inside){m.traverse(o=>{if(!o.isMesh)return;o.frustumCulled=false;o.castShadow=!inside;const f=q=>{const x=q.clone();for(const v of Object.values(x))if(v?.isTexture)v.keep=true;x.clippingPlanes=[new THREE.Plane(new V3(0,0,inside?-1:1),0)];return stencil(x,ref)};o.material=Array.isArray(o.material)?o.material.map(f):f(o.material);o.geometry=o.geometry.clone();if(!inside)o.renderOrder=8})},
 pose(x,y,z,h,ry,t){const k=h*src.scale;root.position.set(x,y,z);root.rotation.y=ry;root.scale.setScalar(k);m.position.set(-src.center.x,-src.center.y+.5/src.scale,-src.center.z);if(mx){const n=Math.max(1,Math.round(t.dur/cl.duration));mx.setTime((t.p*n%1)*cl.duration)}}};
}
