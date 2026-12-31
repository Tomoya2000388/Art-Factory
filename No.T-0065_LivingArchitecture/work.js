import {runWork,R,C,K,f,THREE,TAU,EASE,clamp,lerp,smooth,DATA} from '../No.0000_Home/studio/architecture/kit.js?v=20261231-14';
import {ring,area,face,holedWall,outlineWall,reveal,merge,barsTexture,patchPanel} from './frames.js?v=20261231-14';
import {loadModel,loadUrl,isModel} from './models.js?v=20261231-14';
import {puppet,neko,ghost,modelActor,inPlace,clipFor,windowClip,POSE_OF} from './actors.js?v=20261231-14';
import {world,SCENES,Plan,sample,visits,rowsOf} from './plan.js?v=20261231-14';
import {hand,handObject} from './hands.js?v=20261231-14';
const V3=THREE.Vector3,PI=Math.PI,store={own:null,robot:null,human:null,get picks(){return api?.state.picks||{}},set picks(v){api.state.picks=v},wait:{}},route={get list(){return api?.state.route||[]},set list(v){api.state.route=v},placing:false};let api=null,handGeo=null;
const stored=(()=>{try{const v=JSON.parse(localStorage.getItem('living_route_v1'));if(Array.isArray(v))return v.filter(p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)).slice(0,24)}catch{}return []})();
const T=(name,note,look,thumb=.5)=>({name,note,look,thumb});
const BASE={scene:'peek',cast:'mix',count:6,size:.8,open:'always',hideCol:'on',step:'walk',gap:1};
const types={
 ninja:T('忍者屋敷','忍者が窓から現れ、宙返りで飛び移り、柱を登り、屋根を走って姿を消します。',{...BASE,scene:'ninja',cast:'ninja',count:7,speed:1.15,colors:['#FFB04D','#FF5A3D','#FFD98A']},.42),
 peek:T('かくれんぼ','いろいろな住人が、窓からひょっこり顔を出しては隠れます。',{...BASE,scene:'peek',count:9,size:.95},.4),
 hop:T('窓から窓へ','窓を出て、ひさしを足場に次々と飛び移ります。',{...BASE,scene:'hop',cast:'kid',count:6},.45),
 climb:T('柱をよじ登る','猿たちが柱を登り、途中の窓へ飛び移ります。',{...BASE,scene:'climb',cast:'monkey',count:7,size:.9,dur:12},.5),
 chase:T('追いかけっこ','どろぼうを警察が追って、各階を端から端まで走り抜けます。柱の裏に隠れます。',{...BASE,scene:'chase',cast:'thief',count:5,dur:14},.35),
 cats:T('猫の通り道','猫が窓の下のひさしを歩き、座ってこちらを見ます。',{...BASE,scene:'cats',cast:'neko',count:7,size:.75,dur:14},.45),
 roof:T('屋根の行進','住人たちが屋根の線に沿って行進します。',{...BASE,scene:'roof',cast:'mix',count:9,size:.9,sync:1},.5),
 party:T('窓ごとのダンス','すべての窓で、拍に合わせて踊ります。',{...BASE,scene:'dance',cast:'mix',count:40,size:.95,sync:1,timeBy:'bpm',tbpm:120,tbeats:16,lampBeat:'on',colors:['#FF4FA3','#6A5CFF','#28E0FF','#FFD84D']},.3),
 shadow:T('窓の影絵','明かりのともった窓に、人影が映ります。',{...BASE,scene:'dance',cast:'kid',count:60,size:.98,skin:'shadow',sync:.3,lampAll:1.5,wallShow:'black',colors:['#FFC36B','#FFE3A8','#FF9A4D']},.3),
 giant:T('建物の中の巨人','巨人が建物の中を歩き、窓ごしにこちらをのぞきます。',{...BASE,scene:'giant',cast:'monkey',count:1,speed:1,bars:0,dur:12},.4),
 hands:T('窓をつかむ巨大な手','窓の中から大きな手が出て壁をつかみ、間の窓から目がのぞきます。',{...BASE,scene:'hands',count:0,dur:10,lampAll:0,colors:['#FF6A4D','#C23A2E']},.45),
 clean:T('窓ふきの人たち','屋根からロープで下り、窓を1枚ずつふいていきます。',{...BASE,scene:'clean',cast:'kid',count:5,size:.85,dur:14},.45),
 ghosts:T('おばけの館','おばけが窓から窓へ、ふわふわと飛び回ります。',{...BASE,scene:'ghosts',cast:'ghost',count:9,size:1,sync:0,hideCol:'off',light:.75,amb:.14,colors:['#7A6BFF','#4DFFD2','#B08CFF']},.4),
 robot:T('ロボットの住人','動き付きの3Dモデルが、歩きや走りを切り替えながら窓を渡ります。自分のモデルにも替えられます。',{...BASE,scene:'hop',cast:'robot',count:5,size:.95},.45),
 route:T('登録した道をたどる','画面の窓を順に押すと、その順番に、歩く・登る・跳ぶを選んで進みます。',{...BASE,scene:'route',cast:'nyan',count:3,size:.9,dur:12},.4)
};
const SCN={peek:'顔を出す',hop:'窓から窓へ',climb:'柱を登る',ninja:'全部まぜる',chase:'追いかけっこ',ledge:'ひさしを歩く',cats:'歩く＋窓へ跳ぶ',roof:'屋根を行進',dance:'窓で踊る',ghosts:'飛び回る',clean:'窓をふく',giant:'中に巨人',hands:'巨大な手',route:'登録した道'},CAST={mix:'まぜる',ninja:'忍者',kid:'子ども',monkey:'猿',neko:'猫',nyan:'二本足の猫',thief:'どろぼうと警察',ghost:'おばけ',robot:'ロボット',human:'人（実写の動き）',own:'自分のモデル'};
const PICK={walk:'歩く',run:'走る',jump:'跳ぶ・乗りこえる',climb:'登る',idle:'待つ・のぞく',wave:'手をふる・喜ぶ',dance:'踊る',sit:'座る'},ALIAS={sneak:'walk',naruto:'run',spin:'jump',vault:'jump',fly:'jump',peek:'idle',hide:'idle',hang:'climb',cheer:'wave',wipe:'wave'};
const no=(...a)=>s=>!a.includes(s.scene),is=(...a)=>s=>a.includes(s.scene);
const need=k=>{if(store[k])return true;store.wait[k]??=loadUrl(new URL(`./models/${k}.glb`,import.meta.url).href).then(m=>{m.clips.forEach(c=>inPlace(c,m.root));m.name=CAST[k];store[k]=m;api.drawPicks?.();api.rebuildScene();api.queueThumbs?.()}).catch(()=>api.toast('見本のモデルを読み込めませんでした'));return false};
runWork({no:'T-0065',slug:'LivingArchitecture',title:'Living Architecture 建物の住人たち',types,typeTitle:'演出',defaults:{persp:.75,eyeY:.05,light:1.1,lightX:-.45,lightY:.7,amb:.3,winGlow:0,glow:.5,dur:10},colors:['#FFC36B','#FF8A5C','#FFE3A8'],colorLabel:'窓の明かりの色',keep:[],
 timeNote:'動きは、1本の長さにぴったり収まって、最初に戻るように組み立てます。長さを変えると、同じ道をその長さで進みます。',
 sections:[
  {title:'キャラクター',items:[
   C('cast','だれが出るか',CAST,'mix',{cols:3,rnd:['mix','ninja','kid','monkey','neko','nyan','ghost','robot'],when:no('hands')}),
   R('count','人数',1,60,1,6,v=>v+' 人',{rnd:[3,12],when:no('hands','giant')}),R('size','大きさ',.3,2.5,.02,.8,v=>'窓の高さの '+f.pct(v),{rnd:[.6,1.1],when:no('hands')}),R('sizeVar','大きさのばらつき',0,.6,.02,.12,f.off(f.pct),{when:no('hands','giant')}),
   C('skin','見た目',{real:'そのまま',shadow:'影絵',color:'明かりの色で塗る'},'real',{cols:3})]},
  {title:'経路と動き',items:[DATA('route',stored),DATA('picks',{}),
   C('scene','動き方',SCN,'peek',{cols:3}),R('speed','速さ',.3,3,.05,1,f.pct,{rnd:[.8,1.4],note:'速くすると、同じ長さの中で通る窓が増えます。',when:no('hands')}),R('sync','そろい具合',0,1,.05,.4,v=>v===0?'ばらばら':v===1?'そろう':f.pct(v),{rnd:true}),
   R('leap','ジャンプの高さ',.2,3,.05,1,f.pct,{rnd:[.7,1.5],when:no('hands','giant','roof','dance')}),C('step','歩き方',{walk:'歩く',sneak:'忍び足',run:'走る'},'walk',{cols:3,rnd:true,when:is('roof','ledge','cats','giant')}),R('gap','前の人との間',.3,4,.05,1,f.pct,{when:is('chase')}),
   C('puff','着地の土けむり',{on:'出す',off:'なし'},'on',{cols:2,live:true,when:no('hands','ghosts','dance')})]},
  {title:'足場と隠れる場所',items:[
   C('hideCol','柱',{on:'裏に隠れる',off:'前を通る'},'on',{cols:2,note:'領域を選ぶと、窓・柱・ひさしの使い方を1つずつ決められます。'}),C('hideBeam','ひさし・飾り',{on:'裏に隠れる',off:'前を通る'},'off',{cols:2}),
   C('roofBy','屋根の道',{in:'建物の内側（屋根のすぐ下）',on:'屋根の上（建物の外）'},'in',{cols:2,note:'「屋根の上」は建物の外にはみ出すので、「映像を出す範囲」も建物の外まで広げてください。'})]},
  {title:'窓',items:[
   C('open','窓の開き方',{always:'いつも開いている',doors:'来たら両開き',lift:'来たら巻き上がる',melt:'来たら溶ける'},'always',{cols:2,rnd:true}),R('bars','窓の桟（Lineの線）',0,6,.25,0,f.off(v=>v+' px')),R('thick','壁の厚み',0,.5,.01,.14,f.off(f.pct)),
   R('lampAll','部屋の明かり',0,3,.05,.22,f.off(f.pct),{live:true}),R('lampOn','人が来た窓の明かり',0,3,.05,1.2,f.off(f.pct),{live:true}),C('lampBeat','明かりの点滅',{off:'しない',on:'拍で変わる'},'off',{cols:2,live:true}),
   R('inLit','部屋の中の人の明るさ',.1,2,.05,1,f.pct,{live:true}),C('wallShow','壁',{show:'絵柄を映す',black:'黒（人と明かりだけ）'},'show',{cols:2,note:'「黒」では、実際の壁の上に、キャラクターと窓の明かりだけが見えます。'})]},
  {title:'巨大な手と目',items:[
   R('handN','手の組',1,6,1,2,v=>v+' 組',{when:is('hands')}),R('handS','手の大きさ',.4,2.5,.05,1,f.pct,{when:is('hands')}),K('handC','手の色','#d9a07c',{when:is('hands')}),C('eyeShow','目',{on:'のぞく',off:'なし'},'on',{cols:2,when:is('hands')}),R('grip','力の入れ具合',0,1,.05,.6,f.pct,{live:true,when:is('hands')})]}
 ],
 setup(a){
  api=a;const {$}=a;
  const m=document.createElement('div');m.className='af-control';m.innerHTML='<div class="ff-grid" style="--cols:1;margin-top:0"><button type="button" id="model-pick">自分の3Dモデルを使う（GLB・FBX・OBJ）</button></div><input id="model-file" type="file" accept=".glb,.gltf,.bin,.fbx,.obj,.png,.jpg,.jpeg" multiple hidden><p id="model-name" class="af-note">MixamoのFBXは、歩く・跳ぶなど複数のファイルをまとめて選ぶと、動きを全部読み込みます。外部には送信しません。</p><div id="picks"></div>';a.panel('3Dモデル').append(m);
  a.drawPicks=()=>{const el=$('picks'),k=a.state.cast,src=['own','robot','human'].includes(k)?store[k]:null;el.replaceChildren();if(!src)return;const p=store.picks[k]||{},put=(q,v)=>{store.picks={...store.picks,[k]:{...store.picks[k],[q]:v}}};if(!src.clips.length){el.innerHTML='<p class="af-note">このモデルには動きが入っていないため、形のまま移動します。</p>';return}
   for(const [act,l] of Object.entries(PICK)){const r=document.createElement('label'),s=document.createElement('select');r.className='af-row';r.style.marginTop='6px';r.append(l+' ');const auto=clipFor(src.clips,act,0);s.append(new Option('自動（'+(auto?.name||'なし').slice(0,24)+'）','0'));src.clips.forEach((c,i)=>s.append(new Option(c.name.slice(0,40)||'動き'+(i+1),i+1)));s.value=String(p[act]||0);s.dataset.act=act;s.onchange=()=>{if(a.locked()){s.value=String(p[act]||0);return}put(act,+s.value)};r.append(s);el.append(r)}
   const r=document.createElement('label'),s=document.createElement('select');r.className='af-row';r.style.marginTop='6px';r.append('正面の向き ');for(const v of [0,90,180,270])s.append(new Option(v+'°',v));s.value=p.turn||0;s.onchange=()=>{if(a.locked()){s.value=p.turn||0;return}put('turn',+s.value)};r.append(s);el.append(r)};
  const note=$('model-name').textContent,off=a.unloadButton($('model-name'),{keys:{cast:'mix'},clear(){store.own=null;$('model-name').textContent=note;setTimeout(a.drawPicks)}});
  a.openModel=async files=>{if(a.locked())return;a.setBusy(true,'モデルを読み込んでいます…');try{
    const main=files.filter(f=>/\.(fbx|glb|gltf)$/i.test(f.name)),name=f=>f.name.replace(/\.[^.]+$/,'');let o;
    if(main.length>1){const rest=files.filter(f=>!main.includes(f)),L=[];for(const f of main.sort((a,b)=>b.size-a.size)){try{L.push([f,await loadModel([f,...rest])])}catch(e){if(!L.length&&f===main.at(-1))throw e}}if(!L.length)throw Error('このモデルは読み込めませんでした');o=L[0][1];o.clips=L.flatMap(([f,m])=>m.clips.map((c,i)=>{const d=c.clone();d.name=/mixamo|^take|^armature|^animation|^layer/i.test(c.name)||!c.name?name(f)+(i?i+1:''):c.name;return d}));o.name=main.map(f=>f.name).join('、')}
    else{o=await loadModel(files);if(o.clips.length===1&&/mixamo|^take/i.test(o.clips[0].name))o.clips[0].name=name(main[0]||files[0])}
    o.clips.forEach(c=>inPlace(c,o.root));store.own=o;store.picks={...store.picks,own:{}};$('model-name').textContent=`${o.name}（動き ${o.clips.length} 種類）`;off.remember();off.show();a.rebuildScene();a.set({cast:'own'});a.drawPicks()}catch(e){a.toast(e.message||'このモデルは読み込めませんでした')}a.setBusy(false)};
  $('model-pick').onclick=()=>$('model-file').click();$('model-file').onchange=e=>{const x=[...e.target.files];e.target.value='';if(x.length)void a.openModel(x)};
  const d=document.createElement('div');d.className='af-control';d.innerHTML='<div class="ff-grid" style="--cols:3;margin-top:0"><button type="button" id="rt-add" aria-pressed="false">道を登録する</button><button type="button" id="rt-back">1つ戻す</button><button type="button" id="rt-clear">全部消す</button></div><p id="rt-note" class="af-note"></p>';a.panel('歩く道').append(d);
  const g=document.createElementNS('http://www.w3.org/2000/svg','g'),el=(n,o,t)=>{const e=document.createElementNS('http://www.w3.org/2000/svg',n);for(const k in o)e.setAttribute(k,o[k]);if(t)e.textContent=t;g.append(e)};
  a.drawRoute=()=>{const b=a.b;if(!b)return;if(!g.isConnected)a.guide.append(g);g.replaceChildren();const see=route.placing;a.guide.classList.toggle('on',see);a.guide.style.pointerEvents='none';if(!see)return;const P=route.list.map(p=>[p[0]*b.W,p[1]*b.H]);if(P.length>1)el('polyline',{points:P.map(p=>p.join()).join(' '),fill:'none',stroke:'#ff2d3e','stroke-width':b.H*.006,'stroke-dasharray':b.H*.015});P.forEach((p,i)=>{el('circle',{cx:p[0],cy:p[1],r:b.H*.026,fill:'#ff2d3e',stroke:'#fff','stroke-width':b.H*.005});el('text',{x:p[0],y:p[1]+b.H*.012,fill:'#fff','font-size':b.H*.034,'font-weight':700,'text-anchor':'middle'},i+1)})};
  a.saveRoute=()=>{try{localStorage.setItem('living_route_v1',JSON.stringify(route.list))}catch{}$('rt-note').textContent=route.placing?`画面の窓や足場を、通る順に押してください（${route.list.length} か所）。`:route.list.length>1?`登録した道：${route.list.length} か所。動き方を「登録した道」にすると使います。`:'道が未登録のときは、おまかせの道を通ります。';$('rt-add').setAttribute('aria-pressed',route.placing);$('rt-add').textContent=route.placing?'登録を終わる':'道を登録する';$('af-preview').style.cursor=route.placing?'crosshair':'';a.drawRoute()};
  $('rt-add').onclick=()=>{if(a.locked())return;route.placing=!route.placing;a.saveRoute();if(a.state.scene!=='route')a.set({scene:'route'})};$('rt-back').onclick=()=>{if(a.locked())return;route.list=route.list.slice(0,-1);a.saveRoute()};$('rt-clear').onclick=()=>{if(a.locked())return;route.list=[];a.saveRoute()};
  $('af-preview').addEventListener('pointerdown',e=>{if(!route.placing||a.studio.active())return;e.preventDefault();e.stopPropagation();const [x,y]=a.toPixel(e),p=[x/a.b.W,y/a.b.H];if(!p.every(v=>v>=0&&v<=1)||route.list.length>=24)return;route.list=[...route.list,p];a.saveRoute()},true);a.saveRoute();
 },
 rebuild:['dur'],
 refresh(a){const s=a.state,k=s.cast+JSON.stringify(s.picks);if(this.cast!==k){this.cast=k;a.drawPicks?.()}a.saveRoute?.()},
 onBuilding(a){a.drawRoute?.()},
 drop(files,a){if(!files.some(isModel))return false;void a.openModel(files);return true},
 regionPanel(el,regions,a){
  if(!regions.length){el.innerHTML='<p class="af-note">窓・柱・ひさしを選ぶと、キャラクターの通り方を1つずつ決められます。</p>';return}
  const t=regions[0].type,items=t==='window'||t==='door'?{'':'ふつう',must:'よく通る',peek:'のぞくだけ',none:'使わない'}:t==='column'?{'':'全体と同じ',climb:'登る柱',hide:'裏に隠れる',none:'使わない'}:{'':'全体と同じ',path:'足場にする',hide:'裏に隠れる',none:'使わない'},v=regions[0].data?.live?.role||'',same=regions.filter(r=>r.type===t||(['window','door'].includes(t)&&['window','door'].includes(r.type)));
  el.innerHTML=`<div class="af-row">選んだ領域（${same.length}）の役割</div><div class="ff-grid" style="--cols:2">${Object.entries(items).map(([k,l])=>`<button type="button" data-role="${k}" aria-pressed="${v===k}">${l}</button>`).join('')}</div>`;
  for(const e of el.querySelectorAll('[data-role]'))e.onclick=()=>{if(a.locked())return;const g=e.dataset.role?{role:e.dataset.role}:null;a.setRegionData(same.map(r=>r.id),{live:g});for(const r of same)r.data={...r.data,live:g};this.regionPanel(el,regions,a)};
 },
 build(c,s){
  const {scene,wall}=c,rnd=c.rand,role=r=>r.data?.live?.role||'',regs=c.regions.filter(r=>r.on!==false),black=s.wallShow==='black';
  const wins=(regs.some(r=>r.type==='window'||r.type==='door')?regs.filter(r=>r.type==='window'||r.type==='door'):[]).map(r=>{const L=r.loops.map(ring).filter(l=>l.length>2),big=L.reduce((a,b)=>Math.abs(area(b))>Math.abs(area(a))?b:a,L[0]);return {...r,role:role(r),ring:big,islands:L.filter(l=>l!==big)}}).filter(w=>w.ring&&w.role!=='none'&&Math.min(w.w,w.h)>.03);
  const hs=wins.map(w=>w.h).sort((a,b)=>a-b),mid=hs[hs.length>>1]||wall.h*.15,quad=s.cast==='neko',H=clamp(mid*s.size,wall.h*.035,wall.h*.6);
  // 小さすぎる窓は、通り道に使わない
  const usable=wins.filter(w=>w.h>H*.62&&w.w>H*.3),W0=usable.length?usable:wins.length?wins:c.bays.map((b,i)=>({...b,id:'bay'+i,ring:null,islands:[],role:''}));
  // ---------- 壁と窓 ----------
  const t=Math.max(.004,s.thick*mid),bye=m=>black?new THREE.MeshStandardMaterial({color:0,metalness:1,roughness:1,envMapIntensity:0,side:m.side}):m,wm=[holedWall,outlineWall].map(f=>{const m=new THREE.Mesh(f(c,wins),bye(c.wallMaterial()));m.receiveShadow=!black;m.renderOrder=-10;scene.add(m);return m});
  if(wins.length&&t>.005){const rv=new THREE.Mesh(c.uv(merge(wins.map(w=>reveal(w.ring,0,-t)))),bye(c.wallMaterial({side:THREE.DoubleSide})));rv.receiveShadow=true;scene.add(rv)}
  const bt=s.bars>0?barsTexture(c.b,s.bars*c.b.H/1080):null;if(bt&&wins.length){const o=new THREE.Mesh(c.uv(merge(wins.map(w=>face(w.ring,-t*.5)))),new THREE.MeshStandardMaterial({color:black?'#000':'#4a4038',roughness:.6,map:bt,alphaTest:.5}));o.renderOrder=-8;scene.add(o)}
  // 窓の奥。人が来ると明かりがつく
  const gH=wall.h*.9,deep=s.scene==='giant'?gH*1.15:Math.max(H*.95,mid*.8),lamps=wins.map((w,i)=>{const u={uWin:{value:new THREE.Vector4(w.x0-.01,w.x1+.01,w.y0-.01,w.y1+.01)},uC:{value:new THREE.Color},uB:{value:new THREE.Vector4(w.cx,w.cy,w.w/2,w.h/2)}},k=1+deep/8+.4,o=new THREE.Mesh(new THREE.PlaneGeometry(w.w*k+deep*1.6,w.h*k+deep*1.6),new THREE.ShaderMaterial({uniforms:u,vertexShader:'varying vec3 p;void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}',fragmentShader:`varying vec3 p;uniform vec4 uWin,uB;uniform vec3 uC;void main(){vec3 e=cameraPosition;vec2 h=e.xy+(p.xy-e.xy)*(e.z/(e.z-p.z));if(h.x<uWin.x||h.x>uWin.y||h.y<uWin.z||h.y>uWin.w)discard;vec2 q=(h-uB.xy)/uB.zw;float d=length(q-vec2(0.,.45));vec3 c=uC*(.35+1.05*exp(-d*d*1.1));c*=mix(.55,1.,smoothstep(-1.,-.55,q.y));gl_FragColor=vec4(c,1.);}`}));o.position.set(w.cx,w.cy,-deep);o.renderOrder=-9;scene.add(o);return {w,u,ph:rnd()}});
  // 来たときに開く窓
  const MODE={lift:2,melt:4,doors:5},panels=[];if(s.open!=='always')for(const w of wins)for(const side of s.open==='doors'?[-1,1]:[0]){const u={pOpen:{value:0},pMode:{value:MODE[s.open]},pSide:{value:side},pBlack:{value:black?1:0},pBox:{value:new THREE.Vector4(w.cx,w.cy,w.w/2,w.h/2)},pGlow:{value:new THREE.Color}},o=new THREE.Mesh(c.uv(face(w.ring,0)),patchPanel(bye(c.wallMaterial({side:THREE.DoubleSide})),u)),h=new THREE.Group;h.position.set(side?w.cx+side*w.w/2:0,0,-t*.7-.004);o.position.x=-h.position.x;o.receiveShadow=true;h.add(o);scene.add(h);panels.push({h,u,side,w})}
  // ---------- 道の材料 ----------
  const out=c.outline?.length?c.outline.reduce((a,b)=>Math.abs(area(b))>Math.abs(area(a))?b:a):[[wall.x0,wall.y0],[wall.x1,wall.y0],[wall.x1,wall.y1],[wall.x0,wall.y1]];
  const topY=x=>{let y=-1e9;for(let i=0,j=out.length-1;i<out.length;j=i++){const a=out[j],b=out[i];if(a[0]>x!==b[0]>x)y=Math.max(y,a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0]))}return y<-1e8?topY(clamp(x,wall.x0+.02,wall.x1-.02)):y};
  const spans=y=>{const X=[];for(let i=0,j=out.length-1;i<out.length;j=i++){const a=out[j],b=out[i];if(a[1]>y!==b[1]>y)X.push(a[0]+(b[0]-a[0])*(y-a[1])/(b[1]-a[1]))}X.sort((a,b)=>a-b);const L=[];for(let i=0;i+1<X.length;i+=2)L.push([X[i],X[i+1]]);return L};
  const over=s.roofBy==='on',N=260,line=Array.from({length:N+1},(_,i)=>{const x=lerp(wall.x0,wall.x1,i/N);let y=1e9;if(over)y=topY(x);else for(let k=-3;k<=3;k++)y=Math.min(y,topY(clamp(x+k*H*.09,wall.x0+.02,wall.x1-.02)));return y-(over?0:H*1.06)}),sm=line.map((_,i)=>{let a=0,n=0;const r=over?1:4;for(let k=-r;k<=r;k++){const v=line[clamp(i+k,0,N)];a+=v;n++}return a/n}),roofY=x=>{const q=clamp((x-wall.x0)/wall.w)*N,i=Math.min(N-1,Math.floor(q));return lerp(sm[i],sm[i+1],q-i)};
  const cr=regs.filter(r=>r.type==='column'&&role(r)!=='none'),climbs=cr.filter(r=>role(r)==='climb'),tall=climbs.length?climbs:cr.filter(r=>r.h>H*2.2);let cols=[...new Set(tall.map(r=>+r.cx.toFixed(2)))];
  if(cols.length<2&&!climbs.length){const X=W0.slice().sort((a,b)=>a.x0-b.x0),L=[];let e=null;for(const w of X){if(e!==null&&w.x0-e>H*.18)L.push((e+w.x0)/2);e=e===null?w.x1:Math.max(e,w.x1)}cols=[...cols,...L]}
  cols=cols.filter(x=>x>wall.x0+H*.3&&x<wall.x1-H*.3).sort(()=>rnd()-.5);
  const giant=s.scene==='giant',handsOn=s.scene==='hands';
  // ---------- 前にある柱・ひさし（見えない板で隠す） ----------
  const cover=regs.filter(r=>r.type==='column'?(role(r)==='hide'||role(r)===''&&s.hideCol==='on'&&r.h>H*1.6):['beam','ornament','roof'].includes(r.type)&&(role(r)==='hide'||role(r)===''&&s.hideBeam==='on'&&r.type!=='roof'));let mask=null;const zc=H*.42;
  if(cover.length&&!handsOn){const g=[];for(const r of cover)for(const l of r.loops){const p=ring(l);if(p.length>2&&area(p)>1e-4)g.push(face(p,0))}if(g.length){mask=new THREE.Mesh(merge(g),new THREE.MeshBasicMaterial({colorWrite:false}));mask.renderOrder=-7;mask.frustumCulled=false;scene.add(mask)}}
  // ---------- 登場人物 ----------
  const nBeat=s.timeBy==='bpm'?s.tbeats:Math.max(2,Math.round(s.dur*2)),nIdle=4*Math.max(1,Math.round(s.dur*1.05/4)),rate=(act,tt)=>['dance','cheer'].includes(act)?tt/s.dur*nBeat/2:tt/s.dur*nIdle;
  const mk=H=>world({H,wall,wins:W0.filter(w=>w.role!=='peek'||s.scene==='peek'),cols,topY,roofY,spans,rnd,dur:s.dur,sync:s.sync,speed:s.speed,jump:s.leap,rate,beat:s.timeBy==='bpm'?s.dur/s.tbeats:0,reach:Math.max(H*4,wall.h*.55),gap:s.gap,walkAct:s.step});
  const W=mk(H);{const p=W.pick;W.pick=(a,b,f=()=>rnd())=>p(a,b,w=>f(w)+(w.role==='must'?wall.h*.25:0))}
  W.order=W0.map((_,i)=>i).map(i=>[rnd()-(W0[i].role==='must'?2:0),i]).sort((a,b)=>a[0]-b[0]).map(v=>v[1]);
  for(const r of regs)if(role(r)==='path'){rowsOf(W).unshift({y:r.y1,near:x=>clamp(x,r.x0,r.x1)})}
  W.stops=route.list.map(([x,y])=>{const X=(x-.5)*c.w,Y=(.5-y)*10,w=W0.find(w=>X>w.x0-.03&&X<w.x1+.03&&Y>w.y0-.03&&Y<w.y1+.03);return w?{win:w}:{x:X,y:Y-H*.5}});
  let n=handsOn?0:giant?1:s.count;if(s.scene==='dance')n=Math.min(n,W0.length);if(c.thumb)n=Math.min(n,s.scene==='dance'?14:7);
  const MIX=['kid','nyan','monkey','ninja','ghost','police','kid','thief'],cast=[],plans=[];
  for(let i=0;i<n;i++){const model=['robot','human','own'].includes(s.cast);let kind=s.cast;if(kind==='mix'){kind=MIX[i%MIX.length];if(kind==='ghost'&&!['peek','dance','hop'].includes(s.scene))kind='kid'}if(kind==='thief'&&s.cast==='thief')kind=i%5===0?'thief':'police';
   const col=s.skin==='color'?'#'+c.ramp(n>1?i/(n-1):0).getHexString():undefined;let a;
   if(model&&(kind==='own'?store.own:need(kind)))a=modelActor(store[kind],new Proxy(store.picks[kind]||{},{get:(o,k)=>o[k]??o[ALIAS[k]]}),{turn:store.picks[kind]?.turn,color:col});
   else if(kind==='neko')a=neko(rnd,{color:col});else if(kind==='ghost')a=ghost(rnd,{color:col});else a=puppet(model?'kid':kind,rnd,{color:col});
   const seen=new Set;a.root.traverse(o=>{for(const m of [o.material].flat())if(m&&!seen.has(m)){seen.add(m);if(s.skin==='shadow'){m.map=null;m.vertexColors=false;m.color?.set(black?'#010101':'#08080c');m.emissive?.set(0);m.emissiveMap=null;m.envMapIntensity=0;m.roughness=1;m.metalness=0;m.needsUpdate=true}}});
   a.k=giant?1:1+(rnd()*2-1)*s.sizeVar;a.h=H;let p;
   if(giant){const G=gH*clamp(s.size,.5,1.3),w=mk(G),z=-gH*.42,x0=wall.x0-G*.5,x1=wall.x1+G*.5,y=wall.y0-G*.02;a.h=G;p=new Plan(w);const at=x=>[x,y,z],m=Math.max(2,Math.min(4,Math.round(wall.w/G))),q=Math.max(.2,G/wall.h*.5),v=(x1-x0)/(G*Math.max(1,s.dur*.5));p.pos=at(x0);for(let j=1;j<=m;j++){p.go(s.step,at(lerp(x0,x1,j/(m+1))),v,{});p.act(['peek','wave','idle','cheer'][(j-1)%4],2,null,{yaw:0})}p.go(s.step,at(x1),v,{});p.hide(.2);p.fit(s.dur)}
   else p=SCENES[s.scene](W,i,n);p.T=s.dur;
   scene.add(a.root);cast.push(a);plans.push(p);
   if(s.scene==='clean'){const r=new THREE.Mesh(new THREE.CylinderGeometry(H*.012,H*.012,1,6),new THREE.MeshStandardMaterial({color:s.skin==='shadow'?'#08080c':'#cdbb94',roughness:.9}));r.castShadow=true;scene.add(r);a.rope=r}}
  const see=visits(plans,W),shift=plans.map((p,i)=>p.shift||p.shift0?1:0);
  // ---------- 土けむり ----------
  const lands=[];plans.forEach((p,i)=>{if(p.S&&!giant)for(const q of p.S)if(q.leap&&cast[i].kind!=='ghost')lands.push({i,t:((q.a+(q.b-q.a)*.88-(p.shift0||0)+(p.shift||0))%s.dur+s.dur)%s.dur,p:q.to,k:cast[i].k})});
  const PN=6,puff=new THREE.InstancedMesh(new THREE.SphereGeometry(1,10,7),new THREE.MeshStandardMaterial({color:s.skin==='shadow'?'#111':'#e8dfd0',roughness:1,transparent:true,opacity:.75}),Math.max(1,Math.min(240,(n||1)*2*PN)));puff.frustumCulled=false;puff.renderOrder=20;scene.add(puff);
  // ---------- 巨大な手と目 ----------
  const paws=[],eyes=[];if(handsOn){handGeo??=hand();const u={},mat=()=>new THREE.MeshPhysicalMaterial({color:s.skin==='shadow'?'#08080c':s.skin==='color'?c.ramp(.2):s.handC,roughness:.62,envMapIntensity:.6,sheen:.4,sheenRoughness:.5,sheenColor:new THREE.Color('#ff9a80')}),L=W0.filter(w=>w.role!=='peek').sort((a,b)=>a.cx-b.cx),pairs=[];
   // 同じ高さで1〜3つ離れた窓の組を選ぶ
   for(const a of L)for(const b of L){const d=b.cx-a.cx;if(d>mid*1.4&&d<mid*7&&Math.abs(a.cy-b.cy)<mid*.3){const m=L.filter(w=>w!==a&&w!==b&&w.cx>a.cx&&w.cx<b.cx&&Math.abs(w.cy-a.cy)<mid*.6);pairs.push({a,b,m,k:rnd()+(m.length===1?1.2:m.length===2?.8:0)+(a.role==='must'||b.role==='must'?3:0)})}}
   if(!pairs.length)for(const a of L)pairs.push({a,b:a,m:[],k:rnd()});pairs.sort((a,b)=>b.k-a.k);const used=new Set,sel=[];for(const p of pairs){if(sel.length>=s.handN)break;const all=[p.a,p.b,...p.m];if(all.some(w=>used.has(w.id)))continue;all.forEach(w=>used.add(w.id));sel.push(p)}
   sel.forEach((p,i)=>{const ph=s.sync>=1?0:i/sel.length*(1-s.sync*.6);for(const [w,d] of [[p.a,-1],[p.b,1]]){const m=mat(),uw={uWin:{value:new THREE.Vector4(w.x0,w.x1,w.y0,w.y1)},uLit:{value:.55}};windowClip(m,uw);const o=handObject(handGeo,m),g=new THREE.Group;o.castShadow=o.receiveShadow=true;o.frustumCulled=false;g.add(o);scene.add(g);paws.push({g,o,w,d,ph,S:Math.min(w.h*1.05,mid*1.5)*s.handS})}
    if(s.eyeShow==='on'){const w=p.m.length?p.m[p.m.length>>1]:null;if(w){const R=Math.min(w.w,w.h)*.6,uw={uWin:{value:new THREE.Vector4(w.x0,w.x1,w.y0,w.y1)},uLit:{value:1}},sm=new THREE.MeshPhysicalMaterial({color:'#fff',roughness:.12,clearcoat:1,envMapIntensity:.7});sm.map=irisTex(c.ramp(.4));sm.map.keep=false;windowClip(sm,uw);const e=new THREE.Mesh(new THREE.SphereGeometry(R,48,32),sm),lid=new THREE.Group,lm=new THREE.MeshStandardMaterial({color:s.handC,roughness:.7,side:THREE.DoubleSide});windowClip(lm,uw);const up=new THREE.Mesh(new THREE.SphereGeometry(R*1.05,40,20,0,TAU,0,PI/2),lm),dn=up.clone();dn.rotation.x=PI;lid.add(up,dn);e.position.set(w.cx,w.cy,-R*1.06);lid.position.copy(e.position);scene.add(e,lid);eyes.push({e,up,dn,w,ph,R,i})}}})}
  const M=new THREE.Matrix4,Q=new THREE.Quaternion,P0=new V3,S0=new V3,col=new THREE.Color,blend=(a,list)=>{let A=null;for(const q of list){const act=q.act==='run'?a.runAct:q.act==='jump'?a.jumpAct:q.act,v=POSE_OF(a,act)(q.p,q.k);if(!A)A=v.map(x=>x*q.w);else for(let i=0;i<A.length;i++)A[i]+=(v[i]||0)*q.w}return A};
  return {update(t,ns){s=ns;const E=c.eye,tt=t.p*2*Math.max(1,Math.round(t.dur/2)),T=t.p*t.dur,busy=new Map;
   wm[0].visible=s.clip!=='free';wm[1].visible=s.clip==='free';
   if(mask){const k=1-zc/E.z;mask.scale.set(k,k,1);mask.position.set(E.x*(1-k),E.y*(1-k),zc)}
   for(let i=0;i<cast.length;i++){const a=cast[i],p=plans[i],o=sample(p,T,giant?{...W,H:a.h,rate}:W),z=(i%5-2)*H*.012;a.root.visible=!o.gone;if(a.rope)a.rope.visible=!o.gone;if(o.gone)continue;
    a.root.position.set(o.x,o.y,o.z+z);a.root.rotation.set(0,o.yaw,0);if(o.tilt)a.root.rotation.z=o.tilt;a.root.scale.setScalar(a.h*a.k);
    if(a.model)a.play(o.list);else{const A=blend(a,o.list),sit=o.list.reduce((v,q)=>v+(q.act==='sit'?q.w:0),0);if(!a.quad&&sit)A[2]-=.29*sit;const top=o.list[0];a.pose(A,tt+i*.5,{speed:o.speed,flip:a.jumpAct==='spin'&&o.leap?TAU*smooth(.14,.88,o.flipK)*(top.act==='jump'?1:0):0})}
    const w=o.win||o.win2;a.u.uWin.value.set(...(w&&!giant?[w.x0,w.x1,w.y0,w.y1]:[-1e6,1e6,-1e6,1e6]));a.u.uLit.value=s.inLit;
    if(a.rope){const y1=topY(clamp(o.x,wall.x0+.02,wall.x1-.02))+H*2.2,y0=o.y+H*.55;a.rope.position.set(p.rope,(y0+y1)/2,W.zOut*1.75);a.rope.scale.set(1,Math.max(.01,y1-y0),1)}
   }
   for(const l of lamps){let v=handsOn?0:giant?.5:see(l.w.id,T,s.dur);if(handsOn)for(const e of paws)if(e.w.id===l.w.id)v=Math.max(v,env(e.ph,t.p)*.4);busy.set(l.w.id,v);let g=s.lampAll*(.7+.5*l.ph)+s.lampOn*v*.75;if(s.lampBeat==='on'){const b=t.p*nBeat,j=Math.floor(b)%nBeat,h=Math.sin(j*12.99+l.ph*78.2)*43758.5;g*=.25+(h-Math.floor(h)>.45?1.35:.3)*(1-.55*(b%1));l.u.uC.value.copy(c.palette(l.ph+j*.25)).multiplyScalar(g)}else l.u.uC.value.copy(c.palette(l.ph)).multiplyScalar(g)}
   for(const p of panels){const e=EASE.inout(clamp((handsOn?Math.max(0,...paws.filter(q=>q.w.id===p.w.id).map(q=>env(q.ph,t.p)*3),...eyes.filter(q=>q.w.id===p.w.id).map(q=>env(q.ph,t.p)*3)):giant?1:see(p.w.id,T,s.dur,.55))*1.05));p.u.pOpen.value=e;p.h.rotation.y=p.side?-p.side*-e*1.7:0;p.u.pGlow.value.set(0);p.h.visible=e<1||!!p.side}
   // 着地の土けむり
   let m=0;if(s.puff==='on')for(const l of lands){const q=((T-l.t)%s.dur+s.dur)%s.dur/.55;if(q>=1||m+PN>puff.instanceMatrix.count)continue;for(let j=0;j<PN;j++){const d=j%2?1:-1,e=1-(1-q)**2,r=H*l.k*(.05+.012*(j%3))*Math.sin(Math.min(1,q*1.15+.12)*PI);puff.setMatrixAt(m++,M.compose(P0.set(l.p[0]+d*H*(.08+e*(.16+.09*(j>>1))),l.p[1]+H*(.02+e*.05*(j%3)),l.p[2]+H*.05*(j%3-1)),Q.identity(),S0.setScalar(Math.max(1e-4,r))))}}puff.count=m;puff.instanceMatrix.needsUpdate=true;
   for(const p of paws){const k=env(p.ph,t.p),{w,d,S}=p,q=((t.p+p.ph)%1+1)%1,o=EASE.soft(clamp(k*1.3)),g=EASE.inout(clamp(k*2.2-1.2)),edge=d<0?w.x0:w.x1,shake=Math.sin(q*TAU*Math.round(t.dur*3))*.012*g*s.grip;
    // 指先を外へ向け、手の甲を手前に。手首で折れて腕は窓の奥へ
    const x=edge-d*S*lerp(.95,.1,o)+shake*S,y=w.cy+S*.06*Math.sin(q*TAU)*(1-g),z=S*lerp(-.55,.17,smooth(.0,.45,k));p.g.position.set(x,y,z);p.g.rotation.set(0,0,0);p.g.rotation.order='ZYX';p.g.rotation.set(0,PI,d*PI/2*-1+d*.12);p.g.scale.setScalar(S);p.g.rotation.z=-d*PI/2+d*.1;
    p.o.rotation.x=lerp(.9,0,o)*-1;p.o.userData.pose(f=>lerp(.42,.1+.1*s.grip*g+.04*Math.sin(q*TAU*4+f)*(1-g),o),-1.45,lerp(.05,.16,g));p.g.visible=k>.001}
   for(const y of eyes){const k=env(y.ph,t.p),q=((t.p+y.ph)%1+1)%1,o=smooth(.55,.95,k)*(1-Math.max(...[.42,.47,.66].map(v=>Math.exp(-(((q-v)/.012)**2)))))*.62;y.up.rotation.x=-o;y.dn.rotation.x=PI+o*.75;y.e.rotation.set(.12*Math.sin(q*TAU*2),-PI/2+.55*Math.sin(q*TAU*2+y.i),0);y.e.visible=y.up.visible=y.dn.visible=k>.02;const z=-y.R*1.06,dy=-(y.w.h/2+y.R)*1.15*(1-EASE.soft(clamp(k/.55)));const v=1-z/E.z;y.e.position.set(E.x+(y.w.cx-E.x)*v,E.y+(y.w.cy+dy-E.y)*v,z);y.up.parent.position.copy(y.e.position)}
  }};
 }});
// 出る→つかむ→引っこむ
const env=(ph,p)=>{const q=((p+ph)%1+1)%1;return smooth(.06,.26,q)*(1-smooth(.76,.93,q))};
function irisTex(col){const c=document.createElement('canvas');c.width=1024;c.height=512;const g=c.getContext('2d');g.fillStyle='#f6f0ea';g.fillRect(0,0,1024,512);const x=512,y=256,h='#'+col.getHexString();g.strokeStyle='rgba(190,40,40,.35)';for(let i=0;i<46;i++){const a=i/46*TAU;g.lineWidth=1+i%3;g.beginPath();let r=215;g.moveTo(x+Math.cos(a)*r,y+Math.sin(a)*r);while(r>95){r-=22;g.lineTo(x+Math.cos(a+Math.sin(i*7+r)*.07)*r,y+Math.sin(a+Math.sin(i*7+r)*.07)*r)}g.stroke()}
 const G=g.createRadialGradient(x,y,20,x,y,78);G.addColorStop(0,'#1a0d08');G.addColorStop(.45,h);G.addColorStop(.85,h);G.addColorStop(1,'#140a08');g.fillStyle=G;g.beginPath();g.arc(x,y,78,0,TAU);g.fill();g.strokeStyle='rgba(255,240,200,.28)';g.lineWidth=1.5;for(let i=0;i<70;i++){const a=i/70*TAU;g.beginPath();g.moveTo(x+Math.cos(a)*36,y+Math.sin(a)*36);g.lineTo(x+Math.cos(a)*72,y+Math.sin(a)*72);g.stroke()}g.fillStyle='#050304';g.beginPath();g.arc(x,y,35,0,TAU);g.fill();const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t}
