import {runWork,R,C,K,f,THREE,TAU,EASE,clamp,lerp,smooth} from '../No.0000_Home/studio/architecture/kit.js?v=20261231-12';
import {makeAir,solidMaterial,stencil,Solid} from './solid.js?v=20261231-12';
import {ROOMS,THEMES} from './rooms.js?v=20261231-12';
import {ORGANS} from './organs.js?v=20261231-12';
import {crowd} from './people.js?v=20261231-12';
import {ring,face,holedWall,merge,barsTexture,inset,shape} from './frames.js?v=20261231-12';
import {clip,bbox,spans,levels,walls,area,band,CUT,patchCut,rubble,patchRubble,holeTexture} from './section.js?v=20261231-12';
import {loadModel,isModel} from './models.js?v=20261231-12';
import {clone} from '../No.0000_Home/studio/architecture/vendor/SkeletonUtils.js';
const V3=THREE.Vector3,store={own:null},T=(name,note,look,thumb=.5)=>({name,note,look,thumb});let api=null;
const types={
 doll:T('人形の家','外壁が扉のように開き、家具と住人のいる部屋が現れます。',{how:'doors',dir:'center',theme:'house',lit:'reveal',people:.9}),
 scan:T('断面スキャン','光の線が通り過ぎると、壁の中の部屋が順に見えていきます。',{how:'scan',dir:'ltr',theme:'all',grid:1,colors:['#31E1FF','#7A5CFF','#FF4FD8']},.3),
 band:T('通り過ぎる断面','断面の帯が建物を横切り、通った所だけ中が見えます。',{how:'band',dir:'ltr',aper:.42,theme:'house',people:.9,colors:['#FFD36B','#FF7A45','#FF4FD8']},.55),
 lift:T('一階ずつ持ち上がる','外壁が階ごとに巻き上がり、上の階から中が見えます。',{how:'lift',theme:'hotel',lit:'reveal',people:.8}),
 fall:T('壁が崩れて中が見える','外壁がかけらになって崩れ落ち、断面だけが残ります。最後は元に戻ります。',{how:'fall',dir:'center',theme:'all',people:.7},.32),
 lens:T('のぞき穴','丸い断面が建物の上を動き回り、中の暮らしをのぞきます。',{how:'lens',theme:'house',lit:'on',people:1,aper:.8}),
 night:T('夜の窓明かり','壁はそのまま。部屋の明かりがついたり消えたりし、窓越しに人の動きが見えます。',{how:'shut',theme:'hotel',lit:'random',people:1,light:.35,amb:.05,scenes:1,colors:['#FFD9A0','#8FD3FF']}),
 worlds:T('階ごとに別世界','海、森、宇宙、機械。階ごとに違う世界が入れ替わります。',{how:'scan',dir:'up',theme:'worlds',roomW:9,people:0,scenes:2,colors:['#8FF6FF','#7A5CFF','#FF6FD0']},.4),
 party:T('ダンスビル','どの部屋もダンスフロア。拍に合わせて床と照明が変わります。',{how:'scan',dir:'center',theme:'party',lit:'on',people:1,roomW:1.8,colors:['#FF4FD8','#31E1FF','#FFD23C']}),
 works:T('巨大な機械の体内','壁の中いっぱいに、大きな歯車とコンベヤーが動いています。',{how:'scan',dir:'center',inner:'works',ragged:.06,colors:['#FFB347','#FF6A3A','#7FD8FF']}),
 pipes:T('配管とボイラー','窓を縫うように管が走り、蒸気と光る液体が流れます。',{how:'fall',dir:'ltr',inner:'pipes',colors:['#7CFFB0','#31E1FF','#FFB347']}),
 vessels:T('建物の心臓','中央の心臓が打つたび、血管を伝って脈が窓まで届きます。',{how:'scan',dir:'center',inner:'vessels',ragged:.16,timeBy:'bpm',tbpm:72,tbeats:12,colors:['#FF3B4E','#5A7BFF']}),
 nerves:T('建物の神経','脳から出た信号が、神経を伝って窓ごとの細胞を光らせます。',{how:'scan',dir:'down',inner:'nerves',ragged:.1,colors:['#7FE8FF','#FF7AE0']})
};
const DIR={ltr:'左から',rtl:'右から',up:'下から',down:'上から',center:'中央から',diag:'ななめ'},DN={ltr:0,rtl:1,up:2,down:3,center:4,diag:5},ALLR={...Object.fromEntries(Object.entries(ROOMS).map(([k,v])=>[k,v[0]])),own:'自分のモデル'};
const polyDir=(d,b,x,y)=>{const u=(x-b.x0)/b.w,v=(y-b.y0)/b.h;return d==='ltr'?u:d==='rtl'?1-u:d==='up'?v:d==='down'?1-v:d==='center'?Math.hypot(u-.5,v-.5)*1.4142:(u+v)/2};
const ownRoom=r=>r.data?.cut?.room||'';
runWork({no:'T-0059',rates:{litN:'rate',mSpin:'rate'},slug:'ArchitecturalCutaway',title:'Architectural Cutaway 建物の断面',types,typeTitle:'演出',defaults:{persp:.55,eyeY:-.05,winGlow:0,glow:.8,dur:10,light:.9,amb:.12,lightX:-.6,lightY:.7},colors:['#FFD36B','#FF7A45','#7A5CFF'],colorLabel:'光の色',keep:[],
 timeNote:'「開いて閉じる」では、最後のコマが最初のコマにつながります。「BPMと拍数」にすると、心臓や照明が拍に合います。',
 sections:[
  {title:'建物の中身',items:[
   C('inner','中身',{rooms:'部屋',...Object.fromEntries(Object.entries(ORGANS).map(([k,v])=>[k,v[0]])),own:'自分のモデルを1つ'},'rooms',{cols:2,rnd:['rooms','works','pipes','vessels','nerves']}),
   C('theme','部屋の種類',{...Object.fromEntries(Object.entries(THEMES).map(([k,v])=>[k,v[0]])),party:'全部ダンスフロア',own:'自分のモデル'},'house',{cols:2,rnd:['house','hotel','work','fun','worlds','all'],when:s=>s.inner==='rooms',note:'「領域を編集する」で窓を選ぶと、その部屋や階だけ別の部屋に変えられます。'}),
   R('people','住人の多さ',0,1,.05,.7,f.off(f.pct,'いない'),{when:s=>s.inner==='rooms',rnd:[.4,1]}),R('manS','住人の大きさ',.4,1.8,.05,1,f.pct,{when:s=>s.inner==='rooms'}),
   R('scenes','場面の数（途中で部屋が入れ替わる）',1,3,1,1,v=>v===1?'入れ替えない':v+' 場面',{when:s=>s.inner==='rooms'}),R('beatRate','拍動・流れの速さ',.3,3,.05,1,f.x,{live:true,when:s=>s.inner!=='rooms'&&s.inner!=='own'})]},
  {title:'階と部屋の区切り',items:[
   R('floorsN','階数',0,12,1,0,v=>v?v+' 階':'自動（検出した階）',{note:'数を変えても、床はできるだけ窓を横切らない高さに寄せます。正確な位置は「領域を編集する」の「階」で動かせます。'}),R('floorY','床の高さをずらす',-1,1,.02,0,f.tall),
   R('roomW','部屋の幅',.7,9,.1,1.7,v=>v>=9?'階ぜんぶ':'階の高さの '+v.toFixed(1)+' 倍',{when:s=>s.inner==='rooms'}),R('slab','床の厚み',.01,.25,.005,.075,f.pct),R('part','外壁・仕切りの厚み',.01,.25,.005,.07,f.pct),R('depth','奥行き',.4,2.5,.05,1,f.x),
   R('align','部屋ごとに正面から見る',0,1,.02,.45,f.off(f.pct,'建物で1つの視点'),{live:true})]},
  {title:'外壁の開き方',items:[
   C('how','開き方',{scan:'線が通って消える',band:'帯だけ見える',lens:'のぞき穴',doors:'扉のように開く',lift:'階ごとに巻き上げ',fall:'崩れ落ちる',shut:'開かない（窓から見る）',none:'最初から断面'},'scan',{cols:2,rnd:['scan','band','lens','doors','lift','fall']}),
   C('dir','断面の方向',DIR,'ltr',{cols:3,rnd:true,when:s=>['scan','band','fall','doors','lift'].includes(s.how)}),
   C('cyc','1本の流れ',{both:'開いて閉じる',open:'開くだけ',close:'閉じるだけ',hand:'手で動かす'},'both',{cols:2,live:true,when:s=>!['shut','none','band'].includes(s.how)}),
   R('scan','スキャンの位置',0,1,.005,.5,f.pct,{live:true,when:s=>s.cyc==='hand'||s.how==='band'||s.how==='lens',note:'「手で動かす」では、この値をキーフレームで動かせます。のぞき穴と帯では、始まりの位置をずらします。'}),
   R('transT','開くのにかける時間',.3,8,.1,2.4,f.sec,{live:true,when:s=>!['shut','none','band','lens'].includes(s.how)}),R('aper','開口比（どこまで開くか）',.1,1,.01,1,f.pct,{live:true}),
   R('ragged','切り口のぎざぎざ',0,.4,.01,0,f.off(f.pct,'まっすぐ'),{live:true,when:s=>['scan','band','lens'].includes(s.how)}),R('size','かけらの大きさ',.15,1.2,.05,.5,f.x,{when:s=>s.how==='fall'}),R('leaf','扉・巻き上げの枚数',1,16,1,0,v=>v?v+' 枚':'自動',{when:s=>['doors','lift'].includes(s.how)}),
   R('edge','切り口の光',0,4,.05,1.4,f.off(f.pct),{live:true}),R('grid','走査の格子',0,3,.05,0,f.off(f.pct),{live:true})]},
  {title:'見せる物',items:[
   C('vWall','外壁',{show:'見せる',black:'黒（実物の壁を残す）',hide:'隠す'},'show',{cols:3}),C('vCol','柱・梁',{on:'残す',off:'隠す'},'on',{cols:2}),C('vSlab','床・仕切り',{on:'見せる',off:'隠す'},'on',{cols:2}),C('vRoom','部屋の中',{on:'見せる',off:'隠す'},'on',{cols:2}),
   K('cutC','切り口の色','#efe6d8'),R('cutGlow','切り口のふちの光',0,3,.05,.35,f.off(f.pct),{live:true}),R('thick','窓の奥まり（壁の厚み）',0,1,.01,.25,f.pct),R('bars','Lineの窓の桟を残す',0,12,.5,3,f.off(v=>'太さ '+v))]},
  {title:'部屋の照明',items:[
   C('lit','明かり',{on:'ついたまま',reveal:'壁が開くとつく',random:'ついたり消えたり',seq:'順番につく',beat:'拍で変わる'},'reveal',{cols:2,live:true,when:s=>s.inner==='rooms'}),R('roomLight','明るさ',0,3,.05,1,f.pct,{live:true}),R('dark','消えた部屋の明るさ',0,1,.01,.05,f.pct,{live:true,when:s=>s.inner==='rooms'}),R('litN','1本で切り替わる回数',1,12,1,3,v=>v+' 回',{live:true,when:s=>['random','beat','seq'].includes(s.lit)}),R('tint','光の色を混ぜる',0,1,.02,0,f.off(f.pct),{live:true})]},
  {title:'自分のモデル',items:[R('mSize','モデルの大きさ',.1,3,.05,1,f.pct),R('mTurn','向き',-180,180,1,0,f.deg,{live:true}),R('mSpin','回転',0,6,1,0,f.off(v=>v+' 周'),{live:true}),R('mClip','モデルの動き',1,20,1,1,v=>v+' 番目')]}
 ],
 setup(a){
  api=a;const {$}=a,d=document.createElement('div');d.className='af-control';d.innerHTML='<div class="ff-grid" style="--cols:1;margin-top:0"><button type="button" id="model-pick">3Dモデルを読み込む（GLB・FBX・OBJ）</button></div><input id="model-file" type="file" accept=".glb,.gltf,.bin,.fbx,.obj,.png,.jpg,.jpeg" multiple hidden><p id="model-name" class="af-note">建物いっぱいに1つ、または部屋ごとに置けます。画面へのドロップでも読み込めます。外部には送信しません。</p>';a.panel('3Dモデル').append(d);
  const note=$('model-name').textContent,off=a.unloadButton($('model-name'),{keys:{inner:'rooms',theme:'house'},clear(){store.own=null;$('model-name').textContent=note}});
  a.openModel=async files=>{if(a.locked())return;a.setBusy(true,'モデルを読み込んでいます…');try{store.own=await loadModel(files);$('model-name').textContent=`${store.own.name}（動き ${store.own.clips.length} 種類）`;off.remember();off.show();a.rebuildScene();a.set(a.state.inner==='own'||a.state.theme==='own'?{}:{inner:'own'})}catch(e){a.toast(e.message||'このモデルは読み込めませんでした')}a.setBusy(false)};
  $('model-pick').onclick=()=>$('model-file').click();$('model-file').onchange=e=>{const x=[...e.target.files];e.target.value='';if(x.length)void a.openModel(x)};
 },
 rebuild:['colors'],
 drop(files,a){if(!files.some(isModel))return false;void a.openModel(files);return true},
 regionPanel(el,regions,a){
  const list=regions.filter(r=>r.type==='window'||r.type==='door');if(!list.length){el.innerHTML='<p class="af-note">窓を選ぶと、その窓のある部屋の種類を決められます。</p>';return}
  const now=ownRoom(list[0]);el.innerHTML=`<div class="af-row">選んだ窓（${list.length}）のある部屋</div><div class="af-control"><select data-room style="width:100%;font:inherit;padding:8px;border-radius:8px">${Object.entries({'':'おまかせ',...ALLR}).map(([k,l])=>`<option value="${k}"${now===k?' selected':''}>${l}</option>`).join('')}</select></div><div class="ff-grid" style="--cols:2"><button type="button" data-floor>同じ階を全部この部屋に</button><button type="button" data-clear>おまかせに戻す</button></div>`;
  const save=(ids,k)=>{if(a.locked())return;const v=k?{room:k}:null;a.setRegionData(ids,{cut:v});for(const r of list)r.data={...r.data,cut:v};this.regionPanel(el,regions,a)},sel=el.querySelector('[data-room]');sel.onchange=()=>save(list.map(r=>r.id),sel.value);el.querySelector('[data-clear]').onclick=()=>save(list.map(r=>r.id),'');
  el.querySelector('[data-floor]').onclick=()=>{const F=new Set(list.map(r=>r.floor));save(a.shared.regions.filter(r=>(r.type==='window'||r.type==='door')&&F.has(r.floor)).map(r=>r.id),sel.value)};
 },
 build(c,s){
  const {scene,wall}=c,rnd=c.rand;c.renderer.localClippingEnabled=true;const polys=c.outline.map(ring).filter(p=>p.length>2&&Math.abs(area(p))>wall.w*wall.h*.004);if(!polys.length)polys.push([[wall.x0,wall.y0],[wall.x1,wall.y0],[wall.x1,wall.y1],[wall.x0,wall.y1]]);
  const wins=c.regions.filter(r=>(r.type==='window'||r.type==='door')&&r.on!==false).slice(0,300),F=levels(c,s.floorsN,s.floorY),hs=F.map(v=>v[1]-v[0]).sort((a,b)=>a-b),fh=hs[hs.length>>1],pt=s.part*fh,sl=s.slab*fh,whole=s.inner!=='rooms',B={x0:wall.x0,y0:wall.y0,w:wall.w,h:wall.h};
  const inner=polys.map(p=>{const q=ring(inset(p,pt));return Math.abs(area(q))<Math.abs(area(p))&&area(q)>0?q:p}),D=fh*1.02*s.depth;
  // ---------- 部屋の割り付け ----------
  const cells=[];
  if(whole)inner.forEach(p=>{const b=bbox(p);if(b.w*b.h>wall.w*wall.h*.02)cells.push({poly:p,b,fi:0,whole:true})});
  else F.forEach(([y0,y1],fi)=>{const row=wins.filter(w=>w.cy>y0&&w.cy<y1),lo=fi?y0+sl/2:y0+sl*.6,hi=fi<F.length-1?y1-sl/2:y1+1,peak=(a,b)=>Math.max(...[.1,.3,.5,.7,.9].map(u=>{for(let y=wall.y1-.03;y>y1;y-=.12)if(spans(inner,y).some(v=>v[0]<=a+(b-a)*u&&v[1]>=a+(b-a)*u))return y;return y1}));for(const p of inner)for(const [a,b] of spans([p],y0+(y1-y0)*.16)){const X=[a,...(s.roomW>=9?[]:walls(a,b,row,s.roomW*fh,rnd)),b];for(let i=0;i+1<X.length;i++){const up=fi===F.length-2&&peak(X[i],X[i+1])-y1<fh*.3?1:0,q=clip(p,X[i]+(i?pt/2:-.01),lo,X[i+1]-(i<X.length-2?pt/2:-.01),hi+up);if(q.length<3||Math.abs(area(q))<fh*fh*.04)continue;const bb=bbox(q);if(bb.w<fh*.16||bb.h<fh*.16)continue;cells.push({poly:q,b:bb,fi,wins:row.filter(w=>w.cx>bb.x0&&w.cx<bb.x1)})}}});
  cells.splice(250);const nF=F.length;
  // ---------- 切り口（外周・床・仕切り） ----------
  const cm=new THREE.MeshStandardMaterial({color:s.cutC,roughness:.8,envMapIntensity:.5}),gm=new THREE.MeshBasicMaterial({color:'#fff'}),holes=cells.map(v=>v.poly),flat=[],slabs=[],lines=[];
  if(s.vSlab==='on'){for(const p of polys)flat.push(new THREE.ShapeGeometry(shape(p)));
   if(whole)for(let i=1;i<nF;i++)for(const p of inner)for(const [a,b] of spans([p],F[i][0])){const g=new THREE.BoxGeometry(b-a,sl,D*.3);g.translate((a+b)/2,F[i][0],-D*.15-.012);slabs.push(g)}
   if(slabs.length){const o=new THREE.Mesh(c.uv(merge(slabs)),new THREE.MeshStandardMaterial({color:s.cutC,roughness:.8,envMapIntensity:.5}));o.position.z=-.012;o.renderOrder=-8;scene.add(o)}
   // 部屋の開いている所はステンシルで除いて塗る
   cm.stencilWrite=true;cm.stencilRef=0;cm.stencilFunc=THREE.EqualStencilFunc;const m=new THREE.Mesh(c.uv(merge(flat)),cm);m.position.z=-.012;m.receiveShadow=true;m.renderOrder=-9;scene.add(m);
   const lw=fh*.012;for(const p of whole?inner:holes){lines.push(band(p,inset(p,-lw)))}const l=new THREE.Mesh(merge(lines),gm);l.position.z=-.008;l.renderOrder=-8;scene.add(l)}
  // ---------- 部屋 ----------
  const rooms=[],top=F.length-1,every=(n,t)=>Math.max(1,Math.round(t.dur/n));let prev='';
  const pick=(cell,k)=>{const o=cell.wins.map(ownRoom).find(Boolean);if(o)return o;if(s.theme==='party')return 'disco';if(s.theme==='own')return 'own';const t=(THEMES[s.theme]||THEMES.house)[1];if(t.one)return t.one[(cell.fi+k*3+s.seed)%t.one.length];let L=cell.fi===0?t.low:cell.fi>=top&&nF>1?t.top:t.mid;L=L.filter(v=>v!=='stairs'||cell.b.w<fh*2.4);let v,n=0;do v=L[Math.floor(rnd()*L.length)];while(v===prev&&++n<6);return prev=v};
  cells.forEach((cell,i)=>{
   const {b}=cell,ref=i+1,st=new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:false});st.stencilWrite=true;st.stencilRef=ref;st.stencilFunc=THREE.AlwaysStencilFunc;st.stencilZPass=THREE.ReplaceStencilOp;const sm=new THREE.Mesh(face(cell.poly,-.01),st);sm.renderOrder=-12;scene.add(sm);
   const variants=[];for(let k=0;k<(whole?1:s.scenes);k++){
    const g=new THREE.Group,air=makeAir();g.matrixAutoUpdate=false;scene.add(g);const y1=Math.min(b.y1,b.y0+Math.max(fh,(b.y1-b.y0)))+.001,r={i,x0:b.x0,x1:b.x1,y0:b.y0,y1,w:b.w,h:y1-b.y0,cx:b.cx,cy:(b.y0+y1)/2,q:whole?fh:Math.min(fh,y1-b.y0+fh*.15),D,rand:rnd,air,ref,group:g,spots:[],beatRate:s.beatRate,palC:t=>c.ramp(t),every,mat:(p={})=>solidMaterial(air,{ref,cut:1,...p}),solid(sol,p){const m=new THREE.Mesh(sol.build(),r.mat(p));m.frustumCulled=false;g.add(m);return m}};
    r.fits=(x,y)=>spans([cell.poly],y).some(v=>v[0]<x&&v[1]>x);r.lc=new THREE.Color(1,1,1);const v={r,g,D0:D};
    if(whole)r.rows=F.map(([p,q],j)=>({i:j,y0:p,y1:q,y:(p+q)/2,wins:wins.filter(w=>w.cy>p&&w.cy<q&&w.cx>b.x0&&w.cx<b.x1)})).map(w=>({...w,real:w.wins.length>0,y:w.wins.length?w.wins.reduce((a,x)=>a+x.cy,0)/w.wins.length:w.y,wins:w.wins.length?w.wins:c.bays.filter(x=>x.cy>w.y0&&x.cy<w.y1)}));
    const id=whole?s.inner:pick(cell,k),own=id==='own';v.id=id;
    if(own){const zf=store.own?store.own.zf*r.h*(whole?.86:.74)*s.mSize:0;r.D=Math.max(D,zf*2.4);v.z=-Math.max(r.D*.5,zf*1.06+.02);const D2=r.D,o=new Solid;o.room(r.x0,r.y0,-D2,r.x1,r.y1,0,{floor:'#5a5f68',ceil:'#3a3e46',back:'#4a505a',side:'#4a505a',pf:'tile',gf:.8});r.solid(o);r.lc.set('#fff2e0').multiplyScalar(2);air.uLp.value.set(r.cx,r.y1-r.q*.2,-D2*.3);air.uLr.value=Math.max(r.w,r.h);air.uB0.value.set(r.x0,r.y0,-D2);air.uB1.value.set(r.x1,r.y1,0);air.uQ.value=r.q;if(store.own){v.own=ownModel(s);v.own.stencil(ref);g.add(v.own.root)}v.up=()=>{}}
    else{const f0=whole?ORGANS[id]:ROOMS[id]||ROOMS.parlor;v.up=f0[1](r)||(()=>{});r.lc??=new THREE.Color(1,1,1)}
    const L=r.spots.map(p=>({p,k:rnd()})).sort((a,b)=>a.k-b.k).filter((p,j)=>j<Math.round(r.spots.length*s.people+.2)&&s.people>0).map(p=>p.p);v.men=crowd(r,L,s.manS);v.hold=r.lc.clone();variants.push(v)}
   rooms.push({cell,i,ph:rnd(),variants,e:polyDir(s.dir,B,b.cx,b.cy)});
  });
  // ---------- 柱と梁 ----------
  const t=Math.max(.02,s.thick*fh*.5);
  const keep=c.regions.filter(r=>r.on!==false&&(r.type==='column'&&r.h>fh*.8||r.type==='beam'&&r.w>Math.min(wall.w*.3,fh*2.2)));let cols=null;if(keep.length){const g=[];for(const r of keep)for(const l of r.loops){const p=ring(l);if(p.length>2)g.push(new THREE.ExtrudeGeometry(shape(p),{depth:t*.35,bevelEnabled:false}).translate(0,0,-t*.35-.003))}if(g.length){cols=new THREE.Mesh(c.uv(merge(g)),c.wallMaterial());cols.castShadow=cols.receiveShadow=true;cols.renderOrder=-7;scene.add(cols)}}
  // ---------- 外壁 ----------
  const u={uA:{value:-9},uB:{value:-9},uDir:{value:DN[s.dir]},uRag:{value:0},uLens:{value:s.how==='lens'?1:0},uBox:{value:new THREE.Vector4(B.x0,B.y0,B.w,B.h)},uEye:{value:new V3},uGlow:{value:new THREE.Color},uFall:{value:wall.h},uSpan:{value:.45}},panes=[],W=wins.map(w=>{const L=w.loops.map(ring).filter(l=>l.length>2),big=L.reduce((a,b)=>Math.abs(area(b))>Math.abs(area(a))?b:a);return {...w,loops:w.loops,ring:big,islands:L.filter(l=>l!==big)}}),black=s.vWall==='black',fix=m=>black?new THREE.MeshStandardMaterial({color:0,metalness:1,roughness:1,envMapIntensity:0,side:m.side}):m;
  if(s.how!=='none'){
   const bt=s.bars>0&&s.vWall!=='hide'?barsTexture(c.b,s.bars*c.b.H/1080):null,bg=bt?c.uv(merge(W.map(w=>face(w.ring,-t*.5)))):null,bm=()=>fix(new THREE.MeshStandardMaterial({color:'#4a4038',roughness:.6,map:bt,alphaTest:.5}));
   if(s.how==='fall'){const m=patchRubble(fix(c.wallMaterial()),u,holeTexture(c,W,polys)),o=new THREE.Mesh(rubble(c,wall.x0,wall.y0,wall.x1,wall.y1,s.size,t,rnd,(x,y)=>polyDir(s.dir,B,x,y)),m);o.frustumCulled=false;o.receiveShadow=true;scene.add(o);panes.push({o,fall:true});if(bg){const b=new THREE.Mesh(bg,bm());b.receiveShadow=true;scene.add(b);panes.push({o:b,bar:true})}}
   else{
    const g=c.uv(new THREE.ExtrudeGeometry([...polys.map(p=>shape(p,W.map(w=>w.ring).filter(q=>{const b=bbox(q),z=bbox(p);return b.x0>z.x0&&b.x1<z.x1&&b.y0>z.y0-.001&&b.y1<z.y1}).map(q=>q.map(v=>[v[0],Math.max(v[1],bbox(p).y0+.004)])))),...W.flatMap(w=>w.islands.map(p=>shape(p)))],{depth:t,bevelEnabled:false}).translate(0,0,-t)),add=(pane,p={})=>{const h=new THREE.Group,mk=(geo,m)=>{const o=new THREE.Mesh(geo,patchCut(m,u,{pane}));o.receiveShadow=true;o.castShadow=!!pane;o.frustumCulled=false;h.add(o);return o};mk(g,fix(c.wallMaterial({side:THREE.DoubleSide})));if(bg)mk(bg,bm());scene.add(h);panes.push({o:h,pane,...p})};
    if(s.how==='doors'){const n=s.leaf||Math.max(2,Math.round(wall.w/(fh*1.15)/2)*2);const X=[wall.x0];for(let i=1;i<n;i++){let x=lerp(wall.x0,wall.x1,i/n),best=1e9,bx=x;for(let d=-.5;d<=.5;d+=.02){const z=x+d*wall.w/n,hit=W.filter(w=>z>w.x0-.05&&z<w.x1+.05).length,cost=hit*3+Math.abs(d);if(cost<best){best=cost;bx=z}}X.push(bx)}X.push(wall.x1);for(let i=0;i<n;i++){const side=i%2?1:-1;add(new THREE.Vector4(i?X[i]:-1e6,i<n-1?X[i+1]:1e6,-1e6,1e6),{hinge:side<0?X[i]:X[i+1],side,ord:polyDir(s.dir,B,(X[i]+X[i+1])/2,B.y0+B.h*.5)})}}
    else if(s.how==='lift'){let L=F;if(s.leaf){L=[];for(let i=0;i<s.leaf;i++)L.push([lerp(wall.y0,wall.y1,i/s.leaf),lerp(wall.y0,wall.y1,(i+1)/s.leaf)])}L.forEach(([a,b],i)=>add(new THREE.Vector4(-1e6,1e6,i?a:-1e6,i<L.length-1?b:1e6),{up:wall.y1-a+.5,ord:s.dir==='up'?i/Math.max(1,L.length-1):1-i/Math.max(1,L.length-1)}))}
    else add(null);
   }}
  // ---------- 切り口の光 ----------
  const om=new THREE.ShaderMaterial({uniforms:{...u,uK:{value:0},uG:{value:0},uC:{value:new THREE.Color}},transparent:true,depthTest:false,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor,blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneFactor,vertexShader:'varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`varying vec2 p;uniform float uK,uG;uniform vec3 uC;${CUT}\nvoid main(){float e=cutE(p),k=uLens>.5?uEye.z:(uDir<1.5?uBox.z:uDir<3.5?uBox.w:max(uBox.z,uBox.w)*.7);float da=abs(e-uA)*k,db=abs(e-uB)*k;if(uA<-.3)da=99.;if(uB>1.25&&uLens<.5)db=99.;if(uB<-.15&&uLens<.5)db=99.;float d=min(da,db);vec3 c=uC*(exp(-d*22.)*2.2+exp(-d*2.6)*.35)*uK;vec2 g=abs(fract(p*2.5)-.5),w=fwidth(p*2.5);float l=max(smoothstep(.5-w.x*1.6,.5,g.x),smoothstep(.5-w.y*1.6,.5,g.y));c+=uC*l*exp(-d*.75)*uG*.9;gl_FragColor=vec4(c,0.);}`}),ov=new THREE.Mesh(new THREE.PlaneGeometry(c.w,10),om);ov.position.z=.02;ov.renderOrder=60;scene.add(ov);const lineable=['scan','band','lens'].includes(s.how);
  const tmp=new THREE.Color;
  return {update(t,ns){s=ns;
   t.beats=s.timeBy==='bpm'?t.p*s.tbeats:t.p*Math.max(1,Math.round(t.dur*2));
   // 開き具合
   const L=Math.min(.46,s.transT/t.dur),p=t.p,rg=s.ragged*.5,full=lerp(0,1.0001+rg,s.aper)+.04;let a=-9,b=-9,k=0;
   if(s.how==='band'){const w=s.aper,q=((p+s.scan-.5)%1+1)%1;b=q*(1+w+rg*2+.06)-rg-.03;a=b-w}
   else if(s.how==='lens'){a=-1;b=1;const x=(p+s.scan-.5)*TAU,R0=s.aper*Math.min(wall.h*.62,wall.w*.4);u.uEye.value.set(wall.cx+Math.sin(x)*(wall.w/2-R0*.7),wall.cy+Math.sin(x*2)*Math.max(0,wall.h/2-R0*.55),R0*(s.cyc==='hand'?1:.92+.08*Math.cos(x*3)));if(s.cyc==='open')u.uEye.value.z*=EASE.soft(clamp(p/L));if(s.cyc==='close')u.uEye.value.z*=EASE.soft(clamp((1-p)/L))}
   else if(s.how!=='shut'){const o=EASE.inout(clamp(p/L)),z=EASE.inout(clamp((p-(1-L))/L));if(s.cyc==='hand')k=s.scan;else if(s.cyc==='open')k=o;else if(s.cyc==='close')k=1-z;else k=s.how==='scan'?o:o*(1-z);b=lerp(-.04-rg,full,k);if(s.how==='scan'&&s.cyc==='both'&&z>0)a=lerp(-.04-rg,full,z)}
   if(s.how==='none')k=1;
   u.uRag.value=s.ragged;u.uGlow.value.copy(c.palette(p)).multiplyScalar(lineable?s.edge*1.6:0);
   if(lineable){u.uA.value=a;u.uB.value=b}else{u.uA.value=-9;u.uB.value=s.how==='fall'?k*s.aper:-9}
   const show=s.vWall!=='hide',mv=(q,o)=>EASE.inout(clamp((q*1.55-o*.55)));
   for(const v of panes){v.o.visible=show;if(v.bar)v.o.visible=show&&k<.02;if(v.fall)v.o.visible=show&&k*s.aper<1;if(v.hinge!==undefined){const e=mv(k,v.ord)*s.aper,m=v.o,q=e*1.72,sc=1-smooth(.86,1,e);m.position.set(v.hinge-v.hinge*Math.cos(q)*sc,0,v.side<0?v.hinge*Math.sin(q)*sc:-v.hinge*Math.sin(q)*sc);m.rotation.y=v.side<0?-q:q;m.position.x=v.hinge-Math.cos(m.rotation.y)*v.hinge*sc;m.position.z=Math.sin(m.rotation.y)*v.hinge*sc;m.scale.set(Math.max(.001,sc),1,1);v.o.visible=show&&sc>.01}if(v.up!==undefined){const e=mv(k,v.ord)*s.aper;v.o.position.set(0,v.up*e,e>0?.05+.1*v.ord:0);v.o.visible=show&&e<.999}}
   om.uniforms.uK.value=lineable?s.edge:0;om.uniforms.uG.value=lineable?s.grid:0;om.uniforms.uC.value.copy(c.palette(p));ov.visible=lineable&&(s.edge>0||s.grid>0);
   gm.color.copy(tmp.set(s.cutC).multiplyScalar(.25)).add(c.palette(p*1).multiplyScalar(s.cutGlow*1.6));if(cols)cols.visible=s.vCol==='on';
   // 部屋の光と動き
   const n=Math.max(1,Math.round(t.dur/8)),seen=e=>s.how==='shut'||s.how==='none'||s.how==='lens'?1:s.how==='band'?smooth(a-.12,a,e)*(1-smooth(b-.08,b+.04,e)):lineable?smooth(e-.02,e+.1,b)*(1-smooth(e-.02,e+.08,a)):smooth(.25,.75,mv(k,e));
   for(const {cell,i,ph,variants,e} of rooms){
    const sc=variants.length,fl=(p*sc+sc-(cell.fi/nF)*.25+.12)%sc,vi=Math.floor(fl),fr=fl-vi,dim=sc>1?smooth(0,.06,fr)*(1-smooth(.94,1,fr)):1;let on=1;
    if(!whole){if(s.lit==='reveal')on=seen(e);else if(s.lit==='random'){const x=p*s.litN+ph*7,j=Math.floor(x),h=q=>{const v=Math.sin(((q%s.litN+s.litN)%s.litN)*91.7+i*37.3)*43758.5;return v-Math.floor(v)>.42?1:0},base=Math.floor(ph*7);on=lerp(h(j-base-1),h(j-base),smooth(0,.06,x-j))}else if(s.lit==='seq'){const x=(p*s.litN-e*.7+1)%1;on=smooth(0,.05,x)*(1-smooth(.62,.75,x))}else if(s.lit==='beat'){const j=Math.floor(t.beats),v=Math.sin(j*12.99+i*78.2)*43758.5;on=v-Math.floor(v)>.5?1-.5*(t.beats-j):0}}
    variants.forEach((v,vk)=>{const {r,g}=v,A=r.air,vis=vk===vi&&s.vRoom==='on';g.visible=vis;if(!vis)return;
     const E=c.eye,al=whole?0:s.align,dx=al*(E.x-r.cx)/E.z,dy=al*(E.y-r.cy)/E.z;A.uSh.value.set(dx,dy);g.matrix.set(1,0,dx,-dx*.014,0,1,dy,-dy*.014,0,0,1,-.014,0,0,0,1);g.matrixWorldNeedsUpdate=true;
     r.beatRate=whole&&s.timeBy==='bpm'?s.tbpm/60*(s.beatRate>=1?Math.round(s.beatRate):1/Math.round(1/s.beatRate)):s.beatRate;A.uT.value=p*n;A.uC0.value.copy(c.ramp(0));A.uC1.value.copy(c.ramp(1));if(v.id!=='disco')r.lc.copy(v.hold);if(r.dir)A.uDir.value.copy(r.dir);v.up(t);v.men(t);
     const G=Math.max(s.dark,on)*s.roomLight*dim;A.uE.value=Math.sqrt(s.roomLight);A.uOpen.value=G;A.uLc.value.copy(r.lc);if(s.tint>0)A.uLc.value.lerp(tmp.copy(c.palette(ph+p)).multiplyScalar(2.2),s.tint);if(G!==v.G){v.G=G;g.traverse(m=>{if(m.material?.uniforms?.uGain)m.material.uniforms.uGain.value=G})}
     v.own?.pose(r.cx,r.y0,v.z,r.h*(whole?.86:.74)*s.mSize,s.mTurn*Math.PI/180+p*TAU*s.mSpin,t)})}
  }};
 }});
function ownModel(s){
 const src=store.own,root=new THREE.Group,m=clone(src.root),mx=src.clips.length?new THREE.AnimationMixer(m):null,cl=src.clips[(s.mClip-1)%Math.max(1,src.clips.length)];if(mx)mx.clipAction(cl).play();root.add(m);
 return {root,stencil(ref){m.traverse(o=>{if(!o.isMesh)return;o.frustumCulled=false;const f=q=>{const x=q.clone();for(const v of Object.values(x))if(v?.isTexture)v.keep=true;x.clippingPlanes=[new THREE.Plane(new V3(0,0,-1),0)];return stencil(x,ref)};o.material=Array.isArray(o.material)?o.material.map(f):f(o.material);o.geometry=o.geometry.clone()})},
 pose(x,y,z,h,ry,t){const k=h*src.scale;root.position.set(x,y,z);root.rotation.y=ry;root.scale.setScalar(k);m.position.set(-src.center.x,-src.center.y+.5/src.scale,-src.center.z);if(mx){const n=Math.max(1,Math.round(t.dur/cl.duration));mx.setTime((t.p*n%1)*cl.duration)}}};
}
