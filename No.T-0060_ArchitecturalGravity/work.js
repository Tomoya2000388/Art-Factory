import {runWork,R,C,N,f,THREE,TAU,EASE,clamp,lerp,smooth,DATA} from '../No.0000_Home/studio/architecture/kit.js?v=20261231-13';
import {Sim} from './sim.js?v=20261231-13';
import {loadModel,isModel} from './models.js?v=20261231-13';
const V3=THREE.Vector3,FPS=30,store={own:null},points={get list(){return api?.state.points||[]},set list(v){api.state.points=v},placing:false};let api=null;
const stored=(()=>{try{const v=JSON.parse(localStorage.getItem('gravity_points_v1'));if(Array.isArray(v))return v.filter(p=>Array.isArray(p)&&p.every(Number.isFinite)).slice(0,20)}catch{}return []})();
const T=(name,note,look,thumb=.5)=>({name,note,look,thumb});
const BASE={rig:'none',src:'top',win:'sill',gmode:'steady',count:140,size:1,mix:'ball',bounce:.55,mutual:'on',play:'fwd',trail:0,slide:'off',again:'off',beam:'solid'};
const types={
 rain:T('窓台で弾むボール','上から降るボールが、窓台やひさしに当たって跳ね回ります。',{...BASE,bounce:.72,count:130}),
 pinball:T('ピンボール','窓が跳ね返す壁になり、当たるたびに光ります。',{...BASE,win:'bumper',bounce:.85,count:34,size:1.4,skin:'metal',trail:.8,grav:.7,emitT:.35,again:'on',frameBox:'off',hit:1.4,colors:['#FF4FD8','#7A5CFF','#31E1FF']}),
 domino:T('建物ドミノ','階ごとに並んだドミノが、上の階から順に倒れていきます。',{...BASE,rig:'domino',beam:'none',shelf:'floors',win:'none',count:0,mix:'box',bounce:.05,size:1.2,dur:14},.45),
 pendulum:T('窓に下がる振り子','すべての窓から下がった玉が、少しずつずれながら揺れます。',{...BASE,rig:'pendulum',win:'none',count:0,skin:'light',trail:.7,size:1.3,mutual:'off'},.35),
 marble:T('ピタゴラ装置','玉が坂道を転がり、風車を回し、ドミノを倒して下まで進みます。',{...BASE,rig:'marble',beam:'none',win:'none',grav:1.8,slope:9,count:30,size:1.3,emitT:.6,bounce:.2,trail:.4,dur:16},.5),
 suck:T('窓に吸い込まれる粒子','粒子が渦を巻いて窓に吸い込まれ、別の窓から飛び出します。',{...BASE,win:'hole',src:'all',gmode:'zero',count:420,size:.42,skin:'light',mutual:'off',trail:.8,emitT:.5,reuse:'on',glow:1.1},.55),
 flip:T('重力の反転','積もった玉が、重力が逆さになるたびに天井へ落ちていきます。',{...BASE,gmode:'flip',count:190,emitT:.25,bounce:.35,frameBox:'on',win:'shelf',dur:12},.62),
 pop:T('窓からあふれる玉','窓の1つずつから、色とりどりの玉が噴き出します。',{...BASE,src:'windows',win:'none',count:260,power:1,bounce:.5,emitT:.75}),
 roof:T('屋根をすべる玉','玉が屋根の線に沿って転がり、端から窓台へ次々と落ちていきます。',{...BASE,slide:'on',win:'sill',count:150,size:1.15,bounce:.45,emitT:.7,skin:'candy'}),
 rotor:T('回る風車','窓の前で回る風車が、降ってくる物をはじき飛ばします。',{...BASE,rig:'rotor',win:'none',count:150,mix:'mix',bounce:.4}),
 tumble:T('崩れる積み木','窓台に積まれた積み木が、地震で崩れ落ちます。',{...BASE,rig:'blocks',count:0,mix:'box',bounce:.08,gmode:'quake',skin:'wood',win:'sill'},.5),
 float:T('無重力の漂流','重力が消え、物がゆっくり漂って建物の形にぶつかります。',{...BASE,gmode:'zero',src:'all',win:'solid',count:90,mix:'mix',bounce:.95,size:1.6,frameBox:'on',emitT:.05,power:.35}),
 rise:T('逆再生で積み上がる','散らばった積み木が、ひとりでに窓台へ戻って積み上がります。',{...BASE,rig:'blocks',count:0,mix:'box',bounce:.1,gmode:'quake',skin:'wood',play:'rev'},.6)
};
const SKIN={toy:'しま模様のボール',candy:'つやのある玉',metal:'金属',light:'光る',stone:'石',wood:'木'};
const ROLE={sill:'窓台で受ける',solid:'かたまり',bumper:'強くはね返す',hole:'吸い込む',shelf:'上下の棚',none:'当たらない'};
const rig=(...a)=>s=>a.includes(s.rig);
runWork({no:'T-0060',slug:'ArchitecturalGravity',title:'Architectural Gravity 建物の重力',types,typeTitle:'演出',defaults:{persp:.8,eyeY:.15,light:1.05,lightX:-.5,lightY:.75,amb:.2,winGlow:.15,glow:.7,dur:10},colors:['#FF4D4D','#FFD24D','#4DC3FF','#4DFF9A','#FF8AD8'],colorLabel:'物の色',keep:[],
 timeNote:'動きは1/120秒の固定した刻みで計算します。同じ設定とシードなら、何度書き出しても同じ動きです。',
 sections:[
  {title:'重力',items:[
   C('gmode','重力の動き',{steady:'一定',flip:'反転する',turn:'回り続ける',zero:'無重力',quake:'地震'},'steady',{cols:3,rnd:['steady','steady','flip','turn']}),
   R('grav','重力の強さ',.1,3,.05,1,f.x,{when:s=>s.gmode!=='zero'}),R('gdir','重力の向き',-180,180,5,0,v=>v===0?'真下':Math.abs(v)===180?'真上':f.deg(v),{when:s=>s.gmode!=='zero'}),
   R('gn','1本の中の回数',1,8,1,2,v=>v+' 回',{when:s=>['flip','turn','quake'].includes(s.gmode)}),R('quakeP','揺れの強さ',.1,3,.05,1,f.pct,{when:s=>s.gmode==='quake'})]},
  {title:'落とす物',items:[
   R('count','数',0,800,5,140,v=>v+' 個',{rnd:[60,260],note:'多いほど計算に時間がかかります。'}),R('size','大きさ',.2,4,.02,1,f.pct,{rnd:[.7,1.6]}),R('sizeVar','大きさのばらつき',0,1,.05,.4,f.off(f.pct)),
   C('mix','形',{ball:'球',box:'箱',gem:'六角形',mix:'まぜる',own:'自分のモデル'},'ball',{cols:3}),C('skin','質感',SKIN,'toy',{cols:3,rnd:true}),
   R('bounce','はね返り',0,1,.01,.55,f.pct),R('friction','すべりにくさ',0,1,.02,.4,f.pct),C('mutual','物どうしの衝突',{on:'する',off:'しない'},'on',{cols:2})]},
  {title:'発生点',items:[DATA('points',stored),
   C('src','どこから',{top:'上から',windows:'窓から',all:'全体に',left:'左から',right:'右から',points:'置いた点から'},'top',{cols:3,rnd:['top','windows','left']}),
   R('emitT','出し続ける時間',0,1,.02,.6,v=>v===0?'一度に':'全体の '+f.pct(v)),R('power','飛び出す勢い',0,3,.05,.4,f.off(f.pct)),R('emitA','飛び出す向き',-180,180,5,0,v=>v===0?'標準':f.deg(v))]},
  {title:'建物の当たり方',items:[
   C('win','窓',ROLE,'sill',{cols:3,rnd:['sill','solid','bumper','shelf']}),C('beam','ひさし・屋根・飾り',{solid:'当たる',none:'当たらない'},'solid',{cols:2,note:'横帯と、いちばん上の屋根は、物が止まってしまうため、初めは当たりません。領域を選ぶと1つずつ変えられます。'}),C('slide','屋根のすべり台',{off:'なし',on:'屋根の線に沿って転がす'},'off',{cols:2}),C('again','下に落ちた物',{off:'消える',on:'また上から'},'off',{cols:2}),C('col','柱',{none:'当たらない',solid:'当たる'},'none',{cols:2}),
   C('shelf','階の床',{none:'なし',floors:'階ごとに床を作る'},'none',{cols:2}),C('frameBox','建物の外枠',{floor:'下だけ',on:'囲む',off:'なし'},'floor',{cols:3}),
   R('suckR','吸い込む範囲',.05,1,.01,.35,v=>'壁の高さの '+f.pct(v),{when:s=>s.win==='hole'}),R('suckK','吸い込む強さ',.1,4,.05,1,f.pct,{when:s=>s.win==='hole'}),R('swirl','渦の強さ',-2,2,.05,.8,f.off(f.pct),{when:s=>s.win==='hole'}),C('reuse','吸い込まれた後',{on:'別の窓から出る',off:'消える'},'on',{cols:2,when:s=>s.win==='hole'})]},
  {title:'仕掛け',items:[
   C('rig','仕掛け',{none:'なし',domino:'ドミノ',pendulum:'振り子',marble:'坂道',rotor:'風車',blocks:'積み木'},'none',{cols:3}),
   R('rigN','細かさ・数',.3,3,.05,1,f.pct,{when:s=>s.rig!=='none'}),R('rigS','速さ・勢い',.1,3,.05,1,f.pct,{when:rig('rotor','pendulum','domino')}),R('slope','坂の傾き',2,20,.5,7,f.deg,{when:rig('marble')})]},
  {title:'光と軌跡',items:[
   R('hit','当たった窓が光る',0,3,.05,.45,f.off(f.pct),{live:true}),R('spark','ぶつかった火花',0,3,.05,.6,f.off(f.pct),{live:true}),R('trail','軌跡',0,1,.02,0,f.off(f.pct),{live:true}),R('trailL','軌跡の長さ',2,24,1,12,v=>v+' コマ',{live:true,when:s=>s.trail>0}),
   C('relief','当たる形の見せ方',{relief:'立体',line:'光る線',none:'見せない'},'relief',{cols:3}),C('wallShow','壁',{show:'絵柄を映す',black:'黒（物だけ）'},'show',{cols:2,note:'「黒」では、実際の壁の上に、落ちる物と光だけが見えます。'})]},
  {title:'再生のしかた',items:[C('play','向き',{fwd:'ふつう',rev:'逆再生',ping:'行って戻る'},'fwd',{cols:3,note:'「行って戻る」は、最後のコマが最初のコマにつながります。'}),C('out','終わり方',{fade:'小さくなって消える',cut:'そのまま'},'fade',{cols:2,when:s=>s.play==='fwd'})]}
 ],
 setup(a){
  api=a;const {$}=a,d=document.createElement('div');d.className='af-control';d.innerHTML='<div class="ff-grid" style="--cols:2;margin-top:0"><button type="button" id="pt-add" aria-pressed="false">画面を押して点を置く</button><button type="button" id="pt-clear">点を全部消す</button></div><p id="pt-note" class="af-note"></p>';a.panel('発生点を画面に置く').append(d);
  const save=()=>{try{localStorage.setItem('gravity_points_v1',JSON.stringify(points.list))}catch{}$('pt-note').textContent=`置いた点：${points.list.length}（最大20）。点の上を押すと消えます。`;$('pt-add').setAttribute('aria-pressed',points.placing);$('af-preview').style.cursor=points.placing?'crosshair':'';draw()};
  const g=document.createElementNS('http://www.w3.org/2000/svg','g');const draw=()=>{const b=a.b;if(!b)return;if(!g.isConnected)a.guide.append(g);g.replaceChildren();const see=points.placing||a.state.src==='points';a.guide.classList.toggle('on',see);a.guide.style.pointerEvents=points.placing?'':'none';if(!see)return;if(!points.placing&&a.state.src!=='points')return;for(const p of points.list){const e=document.createElementNS('http://www.w3.org/2000/svg','circle');for(const [k,v] of Object.entries({cx:p[0]*b.W,cy:p[1]*b.H,r:b.H*.022,fill:'#ff2d3e',stroke:'#fff','stroke-width':b.H*.006}))e.setAttribute(k,v);g.append(e)}};a.drawPoints=draw;a.savePoints=save;
  $('pt-add').onclick=()=>{if(a.locked())return;points.placing=!points.placing;save();if(points.placing&&a.state.src!=='points')a.set({src:'points'})};$('pt-clear').onclick=()=>{if(a.locked())return;points.list=[];save()};
  $('af-preview').addEventListener('pointerdown',e=>{if(!points.placing||a.studio.active())return;e.preventDefault();e.stopPropagation();const [x,y]=a.toPixel(e),b=a.b,p=[x/b.W,y/b.H];if(!p.every(v=>v>=0&&v<=1))return;const i=points.list.findIndex(q=>Math.hypot((q[0]-p[0])*b.W,(q[1]-p[1])*b.H)<b.H*.025);if(i>=0)points.list=points.list.filter((_,j)=>j!==i);else if(points.list.length<20)points.list=[...points.list,p];save()},true);save();
  const m=document.createElement('div');m.className='af-control';m.innerHTML='<div class="ff-grid" style="--cols:1;margin-top:0"><button type="button" id="model-pick">落とす物に3Dモデルを使う（GLB・FBX・OBJ）</button></div><input id="model-file" type="file" accept=".glb,.gltf,.bin,.fbx,.obj,.png,.jpg,.jpeg" multiple hidden><p id="model-name" class="af-note">当たり判定は、モデルを囲む箱で行います。外部には送信しません。</p>';a.panel('3Dモデル').append(m);
  const note=$('model-name').textContent,off=a.unloadButton($('model-name'),{keys:{mix:'ball'},clear(){store.own=null;$('model-name').textContent=note}});
  a.openModel=async files=>{if(a.locked())return;a.setBusy(true,'モデルを読み込んでいます…');try{store.own=await loadModel(files);$('model-name').textContent=store.own.name;off.remember();off.show();a.rebuildScene();a.set({mix:'own'})}catch(e){a.toast(e.message||'このモデルは読み込めませんでした')}a.setBusy(false)};$('model-pick').onclick=()=>$('model-file').click();$('model-file').onchange=e=>{const x=[...e.target.files];e.target.value='';if(x.length)void a.openModel(x)};
 },
 rebuild:['dur'],
 refresh(a){a.savePoints?.()},
 onBuilding(a){a.drawPoints?.()},
 drop(files,a){if(!files.some(isModel))return false;void a.openModel(files);return true},
 regionPanel(el,regions,a){
  if(!regions.length){el.innerHTML='<p class="af-note">領域を選ぶと、1つずつ当たり方を変えられます。</p>';return}const v=regions[0].data?.gravity||{},items={'':'全体と同じ',...ROLE};
  el.innerHTML=`<div class="af-row">選んだ領域（${regions.length}）の当たり方</div><div class="ff-grid" style="--cols:3">${Object.entries(items).map(([k,l])=>`<button type="button" data-as="${k}" aria-pressed="${(v.as||'')===k}">${l}</button>`).join('')}</div>`;for(const e of el.querySelectorAll('[data-as]'))e.onclick=()=>{if(a.locked())return;const g=e.dataset.as?{as:e.dataset.as}:null;a.setRegionData(regions.map(r=>r.id),{gravity:g});for(const r of regions)r.data={...r.data,gravity:g};this.regionPanel(el,regions,a)};
 },
 build(c,s){
  const {scene,wall}=c,rnd=c.rand,H=wall.h,black=s.wallShow==='black',prot=H*.035,total=Math.max(2,Math.round(s.dur*FPS)),frames=s.play==='ping'?Math.ceil(total/2)+1:total,q=c.thumb?.6:1;
  const G=9.8*s.grav*.62,ga=s.gdir*Math.PI/180,gdir=a=>[Math.sin(a)*G,-Math.cos(a)*G],per=frames/FPS/Math.max(1,s.gn);
  const gravity=t=>{if(s.gmode==='zero')return [0,0];if(s.gmode==='flip'){const n=s.gn+1,k=Math.floor(t/(frames/FPS)*n);return gdir(ga+(k%2?Math.PI:0))}if(s.gmode==='turn')return gdir(ga+t/(frames/FPS)*TAU*s.gn);const g=gdir(ga);if(s.gmode==='quake'){const p=(t%per)/per,e=smooth(.12,.2,p)*(1-smooth(.5,.62,p));g[0]+=Math.sin(t*3.9)*G*1.7*e*s.quakeP;g[1]+=Math.sin(t*23+1)*G*.8*e*s.quakeP}return g};
  const windows=c.regions.filter(r=>(r.type==='window'||r.type==='door')&&r.on!==false),near=r=>Math.min(...windows.filter(q=>q!==r&&q.y0<r.y1&&r.y0<q.y1).map(q=>q.x0>=r.x1?q.x0-r.x1:q.x1<=r.x0?r.x0-q.x1:9e9),9e9);
  // 窓のすき間を通れない大きさなら、通れるところまで小さくする
  const gaps=windows.map(near).sort((a,b)=>a-b),room=gaps[gaps.length>>1]??9e9;
  // すき間が狭い窓並びのピンボールは、市松に1つおきの窓だけを壁にする
  const skip=new Set;if(s.win==='bumper'&&windows.length>7&&room<H*.06){const rows=[];for(const r of windows.slice().sort((a,b)=>b.cy-a.cy)){const L=rows.find(L=>Math.abs(L[0].cy-r.cy)<r.h*.5);L?L.push(r):rows.push([r])}rows.forEach((L,j)=>L.sort((a,b)=>a.cx-b.cx).forEach((r,i)=>{if((i+j)%2)skip.add(r.id)}))}
  let r0=H*.021*s.size;if(['solid','bumper'].includes(s.win)&&windows.length>1)r0=Math.min(r0,Math.max(H*.007,(skip.size?H*.06:room)*.38/(1+.5*s.sizeVar)));
  const sillW=(r,t)=>{const g=near(r),need=r0*3.6*(1+.4*s.sizeVar);return Math.max(r.w*.35,Math.min(r.w+t*2,r.w+g-need))},rigged=['domino','pendulum','marble','rotor','blocks'].includes(s.rig),max=Math.min(1400,s.count+(rigged?700:0)+4);
  let hurry=skip.size?1.4:1;const sim=new Sim({gravity:t=>gravity(t).map(v=>v*hurry*hurry),frames,max,rand:rnd,sub:c.thumb?2:4,mutual:s.mutual==='on'});sim.box={x0:wall.x0-H*.3,x1:wall.x1+H*.3,y0:wall.y0-H*.25,y1:wall.y1+H*.45};
  const out=c.outline?.length?c.outline.reduce((a,b)=>polyArea(b)>polyArea(a)?b:a):[[wall.x0,wall.y0],[wall.x1,wall.y0],[wall.x1,wall.y1],[wall.x0,wall.y1]];
  const topY=x=>{let y=-1e9;for(let i=0,j=out.length-1;i<out.length;j=i++){const a=out[j],b=out[i];if(a[0]>x!==b[0]>x)y=Math.max(y,a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0]))}return y<-1e8?wall.y1:y};
  // 高さ y で、建物の中にある横の範囲
  const spans=y=>{const X=[];for(let i=0,j=out.length-1;i<out.length;j=i++){const a=out[j],b=out[i];if(a[1]>y!==b[1]>y)X.push(a[0]+(b[0]-a[0])*(y-a[1])/(b[1]-a[1]))}X.sort((a,b)=>a-b);const L=[];for(let i=0;i+1<X.length;i+=2)if(X[i+1]-X[i]>H*.06)L.push([X[i],X[i+1]]);return L};
  // ---------- 建物の当たる形 ----------
  const shown=[],B=s.bounce*.9,role=r=>r.data?.gravity?.as||(r.type==='window'||r.type==='door'?s.win:r.type==='column'?s.col:['beam','roof','ornament'].includes(r.type)?(s.beam==='solid'&&r.w<wall.w*.25&&!(r.type==='roof'&&r.y1>topY(r.cx)-H*.05)?'solid':'none'):'none');
  const big=r=>r.loops.reduce((a,b)=>b.length&&polyArea(b)>polyArea(a)?b:a),slab=(x,y,w,h,a,o={})=>{sim.slab(x,y,w,h,a,{bounce:B,friction:.35+s.friction*.4,...o});shown.push({x,y,w,h,a,region:o.region,k:o.look})};
  for(const r of c.regions){if(r.on===false||r.type==='wall')continue;const as=skip.has(r.id)&&!r.data?.gravity?.as?'none':role(r),t=Math.min(H*.03,r.h*.12);if(as==='none')continue;
   if(as==='sill'||as==='shelf')slab(r.cx,r.y0-t/2,sillW(r,t),t,0,{region:r.id});if(as==='shelf')slab(r.cx,r.y1+t/2,sillW(r,t),t,0,{region:r.id});
   if(as==='solid'||as==='bumper'){sim.solid(big(r),{region:r.id,bounce:as==='bumper'?(skip.size?.8:1.18):B,friction:.3+s.friction*.4});shown.push({poly:big(r),region:r.id,k:as,win:r.type==='window'})}
   if(as==='hole')sim.holes.push({x:r.cx,y:r.cy,R:Math.max(H*s.suckR,Math.max(r.w,r.h)*.75),r:Math.min(r.w,r.h)*.36,k:9*s.suckK,swirl:s.swirl,drag:.7,region:r.id,w:r})}
  if(s.frameBox==='on')sim.solid(out,{bounce:B,friction:s.friction});else if(s.frameBox==='floor'||s.shelf==='floors'||rigged)sim.solid([[wall.x0-9,wall.y0],[wall.x1+9,wall.y0]],{bounce:B,friction:s.friction,open:true});
  const fl=(c.floors?.length?c.floors:[{y0:wall.y0,y1:wall.y1}]).map(v=>({y0:v.y0,y1:v.y1})).sort((a,b)=>a.y0-b.y0);
  if(s.shelf==='floors')for(const v of fl.slice(1))for(const [a,b] of spans(v.y0+H*.01))slab((a+b)/2,v.y0-H*.008,b-a,H*.016,0,{look:'shelf'});
  if(s.slide==='on')roofSlide();
  // 屋根の線を玉3つぶん下げた坂。谷と端にすき間を空けて、下へ落とす
  function roofSlide(){const n=240,g=r0*2.6,pt=Array.from({length:n+1},(_,i)=>{const x=lerp(wall.x0+.01,wall.x1-.01,i/n);return [x,topY(x)-r0*3.2]}),run=[];let cur=[pt[0]];for(let i=1;i<=n;i++){if(Math.abs(pt[i][1]-pt[i-1][1])>H*.035){run.push(cur);cur=[]}cur.push(pt[i])}run.push(cur);
   for(let R of run){if(R.length<6)continue;const lo=Math.min(...R.map(p=>p[1])),hi=Math.max(...R.map(p=>p[1]));const cut=[R[0][0],R.at(-1)[0]];
    // 平らな屋根は、小さな山をいくつか並べて、谷のすき間から落とす
    if(hi-lo<H*.025){const L=R.at(-1)[0]-R[0][0],m=Math.max(1,Math.round(L/(H*.42))),w=L/m,a=R[0][0];R=R.map(([x,y])=>[x,y-Math.abs(((x-a)%w)-w/2)*.24]);for(let i=1;i<m;i++)cut.push(a+w*i)}
    for(let i=3;i<R.length-3;i++)if(R[i][1]<R[i-3][1]-1e-4&&R[i][1]<R[i+3][1]-1e-4)cut.push(R[i][0]);let part=[];const end=()=>{if(part.length>2){sim.solid(part,{bounce:B*.6,friction:.4,open:true});const low=part.map(([x,y])=>[x,y-H*.014]).reverse();shown.push({poly:[...low,...part],k:'ramp',thin:true})}part=[]};for(const p of R)cut.some(q=>Math.abs(q-p[0])<g)?end():part.push(p);end()}}
  // ---------- 物の形 ----------
  const kinds=s.mix==='mix'?['ball','box','gem']:s.mix==='own'?['own']:[s.mix],ob=store.own&&ownSize(store.own),thing=o=>{const k=kinds[Math.floor(rnd()*kinds.length)],z=r0*(1+(rnd()*2-1)*.55*s.sizeVar),w=k==='own'&&ob?2*z*ob.x:z*(1.5+rnd()*.7),h=k==='own'&&ob?2*z*ob.y:z*(1.5+rnd()*.5);return {kind:k==='own'?'box':k,own:k==='own'&&!!ob,r:z,w,h,dz:k==='own'?z*2:z*1.7,bounce:s.bounce,friction:s.friction,tint:rnd(),...o}};
  const roofY=topY;
  // ---------- 仕掛け ----------
  const rods=[],lenP=H*.001;
  const rowDomino=(x0,x1,y,dir,h,o={})=>{const w=h*.2,gap=h*.55/Math.max(.3,s.rigN),n=Math.max(2,Math.floor((x1-x0-h*.6)/gap)),L=[];for(let i=0;i<n;i++){const k=dir>0?i:n-1-i,x=x0+h*.3+gap*(k+.5)*((x1-x0-h*.6)/gap/n);const d=sim.add({kind:'box',w,h,dz:h*.5,x,y:y+h/2+.002,r:h/2,bounce:.02,friction:.32,adamp:.2,tint:i/n,region:undefined,solid:true,...o});if(d)L.push(d)}L.dir=dir;return L};
  if(s.rig==='domino'){const rows=[],lv=s.shelf==='floors'?fl.flatMap(v=>{const h=Math.min(v.y1-v.y0,H*.4);return spans(v.y0+h*.35).map(([a,b])=>[a+H*.03,b-H*.03,v.y0,h])}):windows.map(r=>[r.x0,r.x1,r.y0,r.h]);lv.sort((a,b)=>b[2]-a[2]||a[0]-b[0]);lv.forEach(([a,b,y,h],i)=>rows.push(rowDomino(a,b,y,i%2?-1:1,Math.min(h*.55,H*.085*s.size))));
   // 前の列の最後が倒れたら、次の列の最初を押す
   let k=0,next=.35,from=0;const live=rows.filter(r=>r.length>3),need=live.reduce((n,r)=>n+r.length*Math.sqrt(r[0].h/6)*.42/Math.sqrt(s.grav),0)/(frames/FPS*.8);hurry=clamp(need,1,4)*Math.max(.5,s.rigS);sim.sub=Math.ceil(sim.sub*Math.sqrt(hurry));globalThis.__need=[need,hurry];sim.hooks.push(t=>{if(k<live.length&&next!==null&&t>=next){const o=live[k][0];if(o.body){const m=o.body.getMass(),p=o.body.getWorldPoint(new globalThis.planck.Vec2(0,o.h*.45*2.4));o.body.applyLinearImpulse(new globalThis.planck.Vec2(live[k].dir*m*2.1*Math.sqrt(o.h*2.4)*hurry,0),p,true)}next=null;from=t}
    if(next===null&&k<live.length){const L=live[k],e=L.at(-1);if(!e.body||Math.abs(e.body.getAngle())>.5||t-from>(L.length*.17+.8)/Math.sqrt(hurry)){k++;next=t+.12}}})}
  if(s.rig==='pendulum'){const n0=Math.max(1,windows.length),all=(windows.length?windows:c.bays).flatMap(r=>{const n=Math.max(1,Math.round(r.w/(H*.1)*s.rigN)),w=r.w/n;return Array.from({length:n},(_,i)=>({x:r.x0+w*(i+.5),y:r.y1,L:Math.min(H*.36,Math.max(r.h*.82,H*.12)),region:r.id}))}).sort((a,b)=>a.x-b.x).slice(0,600);
   // 長さを少しずつ変え、周期のずれで波を作る
   all.forEach((p,i)=>{const L=p.L*(1-.3*i/Math.max(1,all.length)),a=.75*Math.min(1.7,s.rigS),R=Math.min(r0,H*.09),x=p.x+Math.sin(a)*L,y=p.y-Math.cos(a)*L,o=sim.add({kind:'ball',r:R,x,y,a:0,bounce:.95,friction:.1,adamp:0,damp:0,tint:i/all.length,density:2,fixed:true});if(!o)return;sim.pin(o,p.x,p.y);rods.push({o,x:p.x,y:p.y})})}
  if(s.rig==='rotor'){const L=(windows.length?windows:c.bays).slice().sort((a,b)=>a.cx-b.cx).filter((r,i,A)=>s.rigN>=1||i%Math.round(1/s.rigN)===0);L.forEach((r,i)=>{const n=Math.max(1,Math.min(6,Math.round(r.w/(r.h*1.5)*Math.max(1,s.rigN)))),w=r.w/n;for(let j=0;j<n;j++){const d=Math.min(Math.max(w,H*.12),r.h*1.35,H*.34);sim.add({kind:'cross',type:'kinematic',w:d,h:d*.1,r:d/2,dz:H*.05,x:r.x0+w*(j+.5),y:r.cy,spin:(j+i)%2?-2.4*s.rigS:2.4*s.rigS,bounce:.4,friction:.5,tint:(i+j*.5)/L.length,solid:true,region:r.id})}})}
  if(s.rig==='blocks'){const L=windows.length?windows:c.bays;let left=max-s.count-8;for(const r of L){const u=Math.min(r0*2.3,r.h*.3,r.w*.24),n=Math.max(1,Math.floor(r.w*.92/(u*1.9)*Math.min(1,s.rigN))),rows=Math.max(1,Math.floor(r.h*.85/u*Math.min(1.4,s.rigN)));for(let j=0;j<rows&&left>0;j++)for(let i=0;i<n-(j%2)&&left>0;i++){left--;sim.add({kind:'box',w:u*1.8,h:u*.97,dz:u*.9,r:u*.9,x:r.cx+(i-(n-(j%2)-1)/2)*u*1.9,y:r.y0+u*(j+.5),bounce:.03,friction:.62,tint:rnd(),solid:true})}}}
  const entry=[];
  if(s.rig==='marble'){ // 横に長い建物は、坂道の塔をいくつか並べる
   const nc=Math.max(1,Math.round(wall.w/(H*1.35))),W=wall.w/nc,n=Math.max(3,Math.min(8,Math.round(H/(r0*8.5)*s.rigN))),step=H*.88/n,gap=Math.max(r0*6,W*.12),h=Math.max(H*.012,r0*.35);
   // 動画の長さの中で、下まで届く速さにする（長い坂ほど時間がかかる）
   {const L=W-gap-H*.03,g=Math.max(1,Math.hypot(...gravity(0))),a=Math.min(s.slope*Math.PI/180,Math.atan(step*.42/L));hurry=clamp(n*(1.9*Math.sqrt(2*L/(.6*g*Math.sin(a)))+.35)/(frames/FPS*.6),1,2.4);sim.sub=Math.ceil(sim.sub*Math.sqrt(hurry))}
   for(let k=0;k<nc;k++){const mid=wall.x0+W*(k+.5),top=roofY(mid)-H*.07,flip=k%2?-1:1;for(let i=0;i<n;i++){const dir=(i%2?-1:1)*flip,L=W-gap-H*.03,x=mid-dir*gap/2,ang=Math.min(s.slope*Math.PI/180,Math.atan(step*.42/L)),cy=top-step*(i+.5);if(cy<wall.y0+h*2)break;slab(x,cy,L,h,-dir*ang,{bounce:.05,friction:.5,look:'ramp',region:'ramp'+k+'_'+i});slab(x-dir*(L/2+h/2),cy+Math.sin(ang)*L/2+r0*1.6,h,r0*4,0,{bounce:.1,look:'ramp',region:'ramp'+k+'_'+i});if(!i)entry.push([x-dir*(L/2-r0*2),cy+Math.sin(ang)*L/2+r0*2.6]);
    const y=u=>cy-u*Math.tan(ang)*L*.5+h/2,kind=(i+k)%3; // u: -1（高い側）〜1（低い側）
    if(kind===1){const D=Math.min(step*.6,H*.13);for(const u of [-.3,.4])sim.add({kind:'cross',type:'kinematic',w:D,h:D*.13,r:D/2,dz:H*.05,x:x+dir*u*L/2,y:y(u)+D/2+r0*1.35,a:u*3+.4,spin:dir*2.2*s.rigS*hurry,bounce:.1,friction:.2,tint:.5+u*.4,solid:true,fixed:true})}
    if(kind===2){const m=Math.max(3,Math.round(6*s.rigN)),h2=Math.min(step*.5,r0*3.4);for(let j=0;j<m;j++){const u=-.45+j*.9/(m-1),fx=x+dir*u*L/2,o=sim.add({kind:'box',w:r0*.28,h:h2,dz:H*.045,r:h2/2,x:fx,y:y(u)+h2/2+r0*.5,bounce:.05,friction:.2,density:.08,adamp:.5,tint:j/m,solid:true,fixed:true});if(o)sim.pin(o,fx,y(u)+h2+r0*.45)}}}}
   for(const o of sim.bodies)if(o.pinned&&o.body)sim.pin(o,o.x,o.y)}
  // ---------- 落とす物の発生 ----------
  const span=frames/FPS*s.emitT,pts=points.list.map(p=>[(p[0]-.5)*c.w,(.5-p[1])*10]),src=s.src==='points'&&!pts.length?'top':s.src,cnt=Math.round(s.count*(c.thumb?.7:1)),turn=s.emitA*Math.PI/180,spin=(x,y)=>[x*Math.cos(turn)-y*Math.sin(turn),x*Math.sin(turn)+y*Math.cos(turn)],inside=(x,y)=>inPoly(out,x,y)&&!shown.some(o=>o.poly&&inPoly(o.poly,x,y));
  for(let i=0;i<cnt;i++){const at=.02+(span<=0?0:span*(i+rnd()*.8)/cnt),o=thing({at});const P=s.power*9;let x,y,vx=0,vy=0;
   if(entry.length){[x,y]=entry[i%entry.length];y+=rnd()*r0*.3}else if(src==='windows'&&windows.length){const r=windows[Math.floor(rnd()*windows.length)];x=r.x0+r.w*(.2+.6*rnd());y=r.y0+r.h*(.3+.4*rnd());const a=(rnd()-.5)*2.2;vx=Math.sin(a)*P*(.6+.6*rnd());vy=Math.cos(a)*P*(.6+.6*rnd())}else if(src==='all'){let n=0;do{x=lerp(wall.x0,wall.x1,rnd());y=lerp(wall.y0,wall.y1,rnd())}while(!inside(x,y)&&++n<60);const a=rnd()*TAU;vx=Math.cos(a)*P;vy=Math.sin(a)*P}else if(src==='left'||src==='right'){const d=src==='left'?1:-1;x=d>0?wall.x0+r0*2:wall.x1-r0*2;y=lerp(wall.y0+H*.55,wall.y1-H*.1,rnd());vx=d*(P*1.6+2)*(.6+.7*rnd());vy=P*rnd()*.6}else if(src==='points'){const p=pts[i%pts.length];x=p[0]+(rnd()-.5)*r0;y=p[1];const a=(rnd()-.5)*.9;vx=Math.sin(a)*P;vy=Math.cos(a)*P}else{x=lerp(wall.x0+r0*3,wall.x1-r0*3,rnd());y=topY(x)-r0*1.5;if(s.frameBox!=='on'&&s.slide!=='on')y+=r0*4;vx=(rnd()-.5)*P;vy=-P*rnd()}
   [vx,vy]=spin(vx,vy);Object.assign(o,{x,y,vx,vy,a:rnd()*TAU,spin:(rnd()-.5)*6});sim.add(o)}
  if(s.again==='on')sim.lost=(o,t)=>{if(!o.solid&&t<frames/FPS*.82)o.make(o.x,o.y,o.vx,o.vy,o.a,o.spin)};
  // 吸い込まれたら、別の窓から出す
  if(s.reuse==='on')sim.swallow=(o,h,t)=>{if(sim.holes.length<2)return;let g;do g=sim.holes[Math.floor(rnd()*sim.holes.length)];while(g===h);const a=rnd()*TAU,V=globalThis.planck.Vec2;o.body.setPosition(new V(g.x*2.4,g.y*2.4));o.body.setLinearVelocity(new V(Math.cos(a)*7*2.4*.5*s.suckK**.5,Math.sin(a)*7*2.4*.5*s.suckK**.5));o.scale=.05;o.out=t+1.1;o.warp=sim.now};
  // ---------- 見た目：壁と、当たる形 ----------
  const walls=[];if(!black){const wm=c.wallMaterial();for(const g of [c.sheet(-c.w/2,-5,c.w/2,5),c.uv(new THREE.ShapeGeometry((c.outline?.length?c.outline:[out]).map(p=>new THREE.Shape(p.map(v=>new THREE.Vector2(v[0],v[1]))))))]){const m=new THREE.Mesh(g,wm);m.receiveShadow=true;scene.add(m);walls.push(m)}}
  const lamps=[],poly=p=>new THREE.Shape(p.map(v=>new THREE.Vector2(...v)));
  for(const w of windows){const m=new THREE.MeshBasicMaterial({transparent:true,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor,blendSrcAlpha:THREE.OneFactor,blendDstAlpha:THREE.OneFactor,depthWrite:false}),o=new THREE.Mesh(new THREE.ShapeGeometry(poly(big(w))).translate(0,0,.012),m);o.visible=false;scene.add(o);lamps.push({o,id:w.id,u:rnd()})}
  if(s.relief!=='none')for(const v of shown){const p=v.poly||[[-v.w/2,-v.h/2],[v.w/2,-v.h/2],[v.w/2,v.h/2],[-v.w/2,v.h/2]].map(([x,y])=>[v.x+x*Math.cos(v.a)-y*Math.sin(v.a),v.y+x*Math.sin(v.a)+y*Math.cos(v.a)]);
   if(s.relief==='relief'){const g=new THREE.ExtrudeGeometry(poly(p),{depth:v.poly&&!v.thin?prot*1.2:prot*2.4,bevelEnabled:false});c.uv(g);const m=v.poly&&!v.thin?c.wallMaterial():new THREE.MeshStandardMaterial({color:v.k==='ramp'?'#c98f52':s.wallColor,roughness:.7});if(v.poly&&!v.thin&&black){m.map=null;m.userData.wall=false}const o=new THREE.Mesh(g,m);o.castShadow=o.receiveShadow=true;scene.add(o);if(v.k==='bumper'||v.k==='ramp')lamps.push({rim:edge(p,H*.008),id:v.region,z:v.poly?prot*1.25:prot*2.45,u:rnd(),base:v.k==='bumper'?.35:0})}
   else lamps.push({rim:edge(p,H*.005),id:v.region,z:.02,u:rnd(),base:.5})}
  for(const l of lamps)if(l.rim){const m=new THREE.MeshBasicMaterial();l.o=new THREE.Mesh(l.rim.translate(0,0,l.z),m);scene.add(l.o)}
  // ---------- 見た目：物 ----------
  const SK={toy:[.38,0],candy:[.12,0],metal:[.22,1],light:[.5,0],stone:[.95,0],wood:[.75,0]}[s.skin],mat=()=>{const m=new THREE.MeshStandardMaterial({roughness:SK[0],metalness:SK[1],vertexColors:true,envMapIntensity:SK[1]?1.6:1});m.onBeforeCompile=o=>{o.fragmentShader=o.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb=min(diffuseColor.rgb,vec3(.93));');if(s.skin==='light')o.fragmentShader=o.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*1.7;')};return m};
  const paint=(g,fn)=>{const p=g.attributes.position,a=new Float32Array(p.count*3),n=g.attributes.normal;for(let i=0;i<p.count;i++){const v=fn(p.getX(i),p.getY(i),p.getZ(i),n);a.set(Array.isArray(v)?v:[v,v,v],i*3)}g.setAttribute('color',new THREE.BufferAttribute(a,3));return g},nz=(x,y,z)=>.5+.5*Math.sin(x*7+Math.sin(y*9)*2+z*5),grain=(x,y,z)=>s.skin==='wood'?.55+.35*Math.sin(y*30+Math.sin(x*4)*3)*.5+.15:s.skin==='stone'?.45+.3*nz(x*2,y*2,z*2):1;
  // ボールは、転がりが見えるように色を塗り分ける
  const ballG=()=>{const g=new THREE.SphereGeometry(1,28,18).toNonIndexed();g.computeVertexNormals();const h=new THREE.SphereGeometry(1,28,18).toNonIndexed();g.setAttribute('normal',h.attributes.normal);const p=g.attributes.position,a=new Float32Array(p.count*3);for(let i=0;i<p.count;i+=3){const x=(p.getX(i)+p.getX(i+1)+p.getX(i+2))/3,y=(p.getY(i)+p.getY(i+1)+p.getY(i+2))/3,z=(p.getZ(i)+p.getZ(i+1)+p.getZ(i+2))/3,t=Math.floor((Math.atan2(y,x)/TAU+1)*6)%2,v=s.skin==='toy'?(z>.93||t?1:-1):s.skin==='light'||s.skin==='candy'?1:s.skin==='metal'?(t?1:.6):grain(x,y,z);for(let k=0;k<3;k++)a.set(v<0?[9,9,9]:[v,v,v],(i+k)*3)}g.setAttribute('color',new THREE.BufferAttribute(a,3));return g};
  const boxG=()=>{const w=.5,b=.07,sh=new THREE.Shape([[-w+b,-w],[w-b,-w],[w,-w+b],[w,w-b],[w-b,w],[-w+b,w],[-w,w-b],[-w,-w+b]].map(p=>new THREE.Vector2(...p)));const g=new THREE.ExtrudeGeometry(sh,{depth:1-b*2,bevelEnabled:true,bevelSize:0,bevelThickness:b,bevelSegments:1}).translate(0,0,-.5+b);return paint(g,grain)};
  const cap=(g,n)=>{if(!n)return null;const m=new THREE.InstancedMesh(g,mat(),n);m.castShadow=m.receiveShadow=true;m.frustumCulled=false;m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);scene.add(m);return m};
  const L={ball:[],box:[],gem:[],cross:[]};for(const o of sim.bodies)if(!o.own)L[o.kind].push(o);const mesh={ball:cap(ballG(),L.ball.length),box:cap(boxG(),L.box.length),gem:cap(paint(new THREE.CylinderGeometry(1,1,1,6).rotateX(Math.PI/2).rotateZ(Math.PI/6).toNonIndexed(),grain),L.gem.length),cross:cap(paint(crossG(),grain),L.cross.length)};for(const k in mesh)if(mesh[k]&&k!=='ball')mesh[k].geometry.attributes.normal&&k==='gem'&&mesh[k].geometry.computeVertexNormals();
  // 自分のモデルは、中の形ごとにまとめて描く
  const own=[],owned=sim.bodies.filter(o=>o.own);if(owned.length){store.own.root.updateMatrixWorld(true);store.own.root.traverse(o=>{if(!o.isMesh)return;const m=[].concat(o.material)[0].clone();for(const v of Object.values(m))if(v?.isTexture)v.keep=true;const g=o.geometry.clone().applyMatrix4(o.matrixWorld);g.morphAttributes={};g.translate(-store.own.center.x,-store.own.center.y,-store.own.center.z);const i=new THREE.InstancedMesh(g,m,owned.length);i.castShadow=i.receiveShadow=true;i.frustumCulled=false;scene.add(i);own.push(i)})}
  const rodM=rods.length?cap(paint(new THREE.CylinderGeometry(1,1,1,6),()=>1),rods.length):null;if(rodM){rodM.material.dispose();rodM.material=new THREE.MeshStandardMaterial({color:'#c8c2b4',roughness:.4,metalness:.6})}
  // ---------- 軌跡と火花 ----------
  const TN=Math.min(420,sim.count),TL=24,tg=new THREE.BufferGeometry,tp=new Float32Array(TN*TL*6),tc=new Float32Array(TN*TL*6),ti=[];for(let i=0;i<TN;i++)for(let j=0;j<TL-1;j++){const a=(i*TL+j)*2;ti.push(a,a+1,a+2,a+1,a+3,a+2)}tg.setAttribute('position',new THREE.BufferAttribute(tp,3));tg.setAttribute('color',new THREE.BufferAttribute(tc,3));tg.setIndex(ti);
  const add={transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor,blendSrcAlpha:THREE.OneFactor,blendDstAlpha:THREE.OneFactor,side:THREE.DoubleSide},trail=new THREE.Mesh(tg,new THREE.MeshBasicMaterial({vertexColors:true,...add}));trail.frustumCulled=false;scene.add(trail);
  const SN=700,sp=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({map:dot(),...add}),SN);sp.frustumCulled=false;sp.setColorAt(0,new THREE.Color);scene.add(sp);
  const M=new THREE.Matrix4,Q=new THREE.Quaternion,P=new V3,S=new V3,Z=new V3(0,0,1),st={},st2={},col=new THREE.Color,hash=n=>{const v=Math.sin(n*127.1+3.3)*43758.5453;return v-Math.floor(v)};let warm=false;
  const tints=new Map,put=(m,i,o,z,sx,sy,sz)=>{m.setMatrixAt(i,M.compose(P.set(st.x,st.y,z),Q.setFromAxisAngle(Z,st.a),S.set(sx*st.s,sy*st.s,sz*st.s)))};
  return {sim,update(t,ns){s=ns;if(walls.length){walls[0].visible=s.clip!=='free';walls[1].visible=s.clip==='free'}
   const F=frames-1,fr=s.play==='rev'?F-t.frame:s.play==='ping'?F*(1-Math.abs(1-2*t.p)):Math.min(F,t.frame);sim.run(Math.ceil(fr)+1);const end=s.play==='fwd'&&s.out==='fade'?1-EASE.in(clamp((t.p-.94)/.055)):1;
   for(const k in L){const m=mesh[k];if(!m)continue;L[k].forEach((o,i)=>{sim.at(fr,o.i,st);st.s*=end;const z=.02+prot+(k==='ball'?0:0)+hash(o.i)*(s.mutual==='on'?prot*.4:prot*1.6);if(k==='ball')put(m,i,o,z+o.r*.4,o.r,o.r,o.r);else if(k==='gem')put(m,i,o,z,o.r,o.r,o.dz);else put(m,i,o,z,o.w,o.h*(k==='cross'?1/.1*1:1),o.dz);m.setColorAt(i,o.c??=c.palette(o.tint*c.palN.value).clone())});m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true;m.userData.on=true}
   if(own.length){owned.forEach((o,i)=>{sim.at(fr,o.i,st);const k=2*o.r*store.own.scale*st.s*end;M.compose(P.set(st.x,st.y,.05+prot+o.r),Q.setFromAxisAngle(Z,st.a),S.set(k,k,k));for(const m of own)m.setMatrixAt(i,M)});for(const m of own)m.instanceMatrix.needsUpdate=true}
   if(rodM){rods.forEach((r,i)=>{sim.at(fr,r.o.i,st);const dx=st.x-r.x,dy=st.y-r.y,l=Math.hypot(dx,dy);M.compose(P.set((st.x+r.x)/2,(st.y+r.y)/2,.02+prot),Q.setFromAxisAngle(Z,Math.atan2(dy,dx)-Math.PI/2),S.set(H*.0022*end,l*(end>0?1:0),H*.0022*end));rodM.setMatrixAt(i,M)});rodM.instanceMatrix.needsUpdate=true}
   // 軌跡
   trail.visible=s.trail>0;if(trail.visible){const n=s.trailL;let v=0;for(let i=0;i<TN;i++){const o=sim.bodies[i];if(o.kind==='cross')o.no=true;let px=0,py=0,ok=!o.no;sim.at(fr,o.i,st);if(!st.s)ok=false;col.copy(o.c||col.set('#fff'));const hx=st.x,hy=st.y;px=hx;py=hy;let a0=0,dead=false;for(let j=0;j<TL;j++){const k=Math.min(j,n),dirF=s.play==='rev'?1:-1,ff=fr+dirF*k*.9;if(j&&!dead){sim.at(clamp(ff,0,F),o.i,st2);if(!st2.s||Math.hypot(st2.x-px,st2.y-py)>H*.16||ff<0||ff>sim.done)dead=true}const x=j&&!dead?st2.x:px,y=j&&!dead?st2.y:py,dx=x-px,dy=y-py,l=Math.hypot(dx,dy);if(l>1e-4)a0=Math.atan2(dy,dx);const w=(ok?o.r*st.s:0)*.75*(1-k/n),e=ok&&!dead?(1-k/n)**1.6*s.trail*.55*end:0,z=.03+prot*.6;tp.set([x-Math.sin(a0)*w,y+Math.cos(a0)*w,z,x+Math.sin(a0)*w,y-Math.cos(a0)*w,z],v*3);tc.set([col.r*e,col.g*e,col.b*e,col.r*e,col.g*e,col.b*e],v*3);v+=2;px=x;py=y}}tg.attributes.position.needsUpdate=tg.attributes.color.needsUpdate=true}
   // 火花
   let n=0;if(s.spark>0){const A=sim.hits;for(let i=A.length-1;i>=0&&n<SN;i--){const h=A[i],age=(s.play==='rev'?h.f-fr:fr-h.f)/FPS;if(age>.4){if(s.play!=='rev')break;continue}if(age<0)continue;const u=age/.4;for(let j=0;j<5&&n<SN;j++){const a=hash(i*7.7+j)*TAU,v=H*(.25+.6*hash(i*3.1+j*1.7))*h.p,x=h.x+Math.cos(a)*v*age,y=h.y+Math.sin(a)*v*age-H*.5*age*age,k=Math.min(H*.022,r0*1.5)*(1-u)*(.5+h.p);sp.setMatrixAt(n,M.compose(P.set(x,y,.05+prot*2.2),Q.identity(),S.set(k,k,k)));sp.setColorAt(n,col.copy(c.palette(hash(i)*8)).lerp(P.set(1,1,1)&&new THREE.Color(1,1,1),.5).multiplyScalar(s.spark*2.4*(1-u)*end));n++}}}sp.count=n;sp.instanceMatrix.needsUpdate=true;sp.instanceColor.needsUpdate=true;
   for(const l of lamps){const g=(sim.lamp(fr,l.id)*s.hit*1.5+(l.base||0))*(l.rim?1.6:.9)*end;l.o.visible=g>.004;l.o.material.color.copy(c.palette(l.u*8)).multiplyScalar(g)}
  }};
 }});
const polyArea=p=>{let a=0;for(let i=0,j=p.length-1;i<p.length;j=i++)a+=p[j][0]*p[i][1]-p[i][0]*p[j][1];return Math.abs(a/2)};
const inPoly=(p,x,y)=>{let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++)if((p[i][1]>y)!==(p[j][1]>y)&&x<(p[j][0]-p[i][0])*(y-p[i][1])/(p[j][1]-p[i][1])+p[i][0])c=!c;return c};
function ownSize(m){m.root.updateMatrixWorld(true);const b=new THREE.Box3().setFromObject(m.root),v=b.getSize(new V3);return {x:Math.max(.1,v.x*m.scale),y:Math.max(.1,v.y*m.scale)}}
// 輪郭に沿う細い帯
function edge(p,w){const n=p.length,o=[];let ar=0;for(let i=0,j=n-1;i<n;j=i++)ar+=p[j][0]*p[i][1]-p[i][0]*p[j][1];const s=ar<0?-1:1,q=p.map((v,i)=>{const a=p[(i+n-1)%n],b=p[(i+1)%n],e=[v[0]-a[0],v[1]-a[1]],f2=[b[0]-v[0],b[1]-v[1]],l=Math.hypot(...e)||1,m=Math.hypot(...f2)||1,x=-e[1]/l-f2[1]/m,y=e[0]/l+f2[0]/m,k=Math.max(.35,1+(e[1]*f2[1]+e[0]*f2[0])/l/m);return [v[0]+x*w*s/k,v[1]+y*w*s/k]});for(let i=0;i<n;i++){const j=(i+1)%n;const a=[p[i],p[j],q[j],p[i],q[j],q[i]];for(const v of s>0?a:[a[0],a[2],a[1],a[3],a[5],a[4]])o.push(v[0],v[1],0)}const g=new THREE.BufferGeometry;g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(o),3));return g}
function crossG(){const a=.5,b=.05,s=new THREE.Shape([[-a,-b],[-b,-b],[-b,-a],[b,-a],[b,-b],[a,-b],[a,b],[b,b],[b,a],[-b,a],[-b,b],[-a,b]].map(p=>new THREE.Vector2(...p)));return new THREE.ExtrudeGeometry(s,{depth:1,bevelEnabled:false}).translate(0,0,-.5)}
let dotT=null;function dot(){if(dotT)return dotT;const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'#fff');r.addColorStop(.3,'#999');r.addColorStop(1,'#000');g.fillStyle=r;g.fillRect(0,0,64,64);dotT=new THREE.CanvasTexture(c);dotT.keep=true;return dotT}
