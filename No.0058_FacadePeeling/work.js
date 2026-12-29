import {runWork,R,C,K,N,f,THREE,TAU,EASE,clamp,lerp,smooth} from '../No.0000_Home/studio/architecture/kit.js?v=20261229-1';
import {paintWall} from '../No.0000_Home/studio/architecture/wall.js?v=20261229-1';
import {panels,createSkin,idTexture} from './skin.js';
import {loadModel,isModel} from './model.js';
import {createInner,maskTexture} from './inner.js';
const T=(name,group,note,look,thumb=.5)=>({name,group,note,look,thumb}),A='1枚でめくる',B='窓や柱からはがれる',D='ちぎれる・落ちる',E='貼る・ただよう';
const types={
 paper:T('壁紙をはがす',A,'建物の角から、壁全体が1枚の壁紙のようにめくれます。',{unit:'whole',from:'corner',ang:165,rad:.13,flow:'both'},0.2),
 rollup:T('下から巻き取る',A,'壁が下から巻き上げられ、太い巻き物になっていきます。',{unit:'whole',from:'bottom',bend:'roll',rad:.07,skew:0,back:'plain',backCol:'#E8DCC4'},0.21),
 curtain:T('左右に開く皮',A,'真ん中から左右へめくれて、中の世界が現れます。',{unit:'half',ang:150,rad:.16,order:'all',inner:'stars',flow:'both'},0.24),
 floors:T('階ごとにめくれる',A,'階の境目で切れて、横へ順にめくれていきます。',{unit:'floor',from:'left',ang:170,rad:.1,order:'top',stagger:1.2,back:'metal',backCol:'#D9A441'},0.26),
 petal:T('窓から開く花びら',B,'窓枠の四辺から壁がめくれ、花が咲くように開きます。',{unit:'petal',ang:115,rad:.09,end:'stay',amount:.92,order:'center',stagger:1.4,back:'plain',backCol:'#E46A5E',inner:'light'},0.38),
 bays:T('区画がはがれる',B,'窓を囲む壁が1枚ずつめくれ、裏の色が見えます。',{unit:'bay',from:'random',ang:150,rad:.09,order:'random',stagger:1.6,back:'metal',backCol:'#D9A441'},0.27),
 column:T('柱と壁を分けてはがす',B,'登録した壁・柱・屋根ごとに、別々の向きへめくれます。',{unit:'region',from:'random',ang:160,rad:.1,order:'left',stagger:1.2},0.27),
 strips:T('縦の帯を巻き上げる',B,'窓や柱の縁で切れた帯が、のれんのように巻き上がります。',{unit:'vstrip',from:'bottom',bend:'roll',rad:.045,count:14,order:'left',stagger:1.6,inner:'frame'},0.26),
 flesh:T('建物の皮膚',D,'皮膚のようにちぎれてめくれ、下から脈打つ肉が見えます。',{unit:'scrap',from:'random',ang:170,rad:.07,count:7,tear:.35,thickness:.02,back:'skin',backCol:'#C98A78',edgeCol:'#8E2A2A',inner:'flesh',colors:['#FF5A4A','#8A0F1E'],order:'random',stagger:1.8,end:'stay',amount:.9,wall:'plain',wallColor:'#D9B8A4'},0.32),
 layers:T('重なった外壁',D,'石の下かられんが、その下から金属と、何層もの壁がはがれます。',{unit:'scrap',from:'corner',count:5,layers:3,tear:.25,ang:165,rad:.09,order:'left',stagger:1.3,layerGap:.45,dur:14,back:'paper',backCol:'#CFC4B0'},0.3),
 scrap:T('ポスターをちぎる',D,'不ぞろいな紙片になってはがれ落ち、紙の繊維が壁に残ります。',{unit:'scrap',from:'top',count:10,tear:.5,thickness:.006,ang:150,rad:.06,end:'fall',order:'random',stagger:2,back:'paper',backCol:'#F1EBDD',edgeCol:'#FFFFFF'},0.25),
 peelfall:T('はがれ落ちる外壁',D,'厚い外壁が上からはがれ、重そうに落ちていきます。',{unit:'bay',from:'top',thickness:.035,ang:70,rad:.35,end:'fall',order:'top',stagger:1.8,back:'paper',backCol:'#8C857A',edgeCol:'#6B6258'},0.3),
 wrap:T('皮を貼っていく',E,'空から来た帯が貼り付いて、建物ができあがります。',{unit:'vstrip',from:'top',count:9,flow:'from',end:'fly',ang:140,rad:.14,order:'center',stagger:1.6,back:'paper',backCol:'#E8DCC4'},0.5),
 butterfly:T('蝶のように飛び立つ',E,'壁がうすい紙片になって、舞い上がっていきます。',{unit:'scrap',count:22,from:'random',thickness:.004,flutter:.9,ang:120,rad:.12,end:'fly',order:'left',stagger:2.4,back:'plain',backCol:'#6FC7D8',inner:'stars'},0.25),
 breeze:T('風にはためく皮',E,'浮いた皮が、めくれかけたまま風にゆれ続けます。',{unit:'hstrip',from:'right',count:6,flow:'loop',amount:.62,ang:95,rad:.5,flutter:1.2,order:'random',stagger:.5,back:'metal',backCol:'#B9C2CC'},0.3)
};
const L={live:true},not=(k,v)=>({live:true,when:s=>s[k]!==v}),sheets=new Map;
const UNDER={brick:'れんが',metal:'金属板',concrete:'コンクリート',stone:'石積み',plain:'無地'};
let api=null,picking=false,keepIds=[],model=null;
runWork({no:'0058',slug:'FacadePeeling',title:'Facade Peeling 建物の皮をはがす',typeTitle:'はがし方',types,media:{A:'壁に貼る映像',B:'皮の裏の映像',C:'奥の世界の映像'},
 defaults:{persp:.8,eyeY:.05,lightX:-.55,lightY:.75,amb:.24,winGlow:.9,glow:.8},colors:['#FFE2A8','#FF7A3C'],
 timeNote:'「はがれて、戻る」と「ゆれ続ける」は、最後のコマが最初のコマにつながります。',
 sections:[
  {title:'はがす単位と向き',items:[
   C('unit','はがす単位',{whole:'壁全体を1枚',half:'左右2枚',floor:'階ごと',bay:'窓の区画',petal:'窓の四辺',region:'領域ごと',vstrip:'縦の帯',hstrip:'横の帯',scrap:'不ぞろいな紙片'},'whole'),
   R('count','分ける数',2,30,1,8,f.int,{when:s=>['vstrip','hstrip','scrap'].includes(s.unit)}),R('uneven','幅のばらつき',0,1,.05,.4,f.off(f.pct),{when:s=>['vstrip','hstrip'].includes(s.unit)}),C('snap','切れ目',{1:'窓や柱の縁に合わせる',0:'均等'},1,{cols:2,num:true,when:s=>['vstrip','hstrip'].includes(s.unit)}),
   C('from','はがれ始め',{auto:'自動',corner:'角',top:'上の縁',bottom:'下の縁',left:'左の縁',right:'右の縁',angle:'角度で指定',point:'指した場所',random:'ばらばら'},'auto'),R('angle','進む向き',-180,180,5,45,f.deg,{when:s=>s.from==='angle'}),
   C('windows','窓の扱い',{stay:'窓は壁に残る',with:'窓も一緒にはがれる'},'stay',{cols:2})]},
  {title:'めくれ方',items:[
   C('bend','曲がり方',{flap:'めくれる',roll:'巻き取る'},'flap',{cols:2,...L}),R('ang','めくれる角度',20,200,5,160,f.deg,{live:true,when:s=>s.bend==='flap'}),R('rad','曲がりにくさ',.02,.8,.01,.12,v=>'半径 '+f.pct(v),L),
   R('thickness','皮の厚さ',.002,.08,.001,.01,v=>'壁の高さの '+(v*100).toFixed(1)+'%'),R('skew','はがれる線のゆがみ',0,1.5,.05,.5,f.off(f.pct),L),R('flutter','ばたつき',0,2,.05,.15,f.off(f.pct),L),R('tear','ちぎれた縁',0,1,.02,0,f.off(f.pct),{...L,note:'ちぎれ残った部分は、壁に付いたままになります。'}),
   C('end','はがれた後',{fall:'落ちる',fly:'舞い上がる',stay:'めくれたまま残る'},'fly',{cols:3,...L}),R('amount','めくれる量',.1,1,.02,1,f.pct,{live:true,when:s=>s.end==='stay'||s.flow==='loop'})]},
  {title:'進み方',items:[
   C('flow','始まりと終わり',{both:'はがれて、戻る',to:'はがれる',from:'貼り付いていく',loop:'ゆれ続ける'},'both',{cols:2,...L}),
   C('order','順番',{all:'一斉に',left:'左から',right:'右から',top:'上から',bottom:'下から',center:'中央から',point:'指した場所から',random:'ばらばら'},'all',{cols:4,...L}),R('stagger','順番のずれ',0,4,.1,1,f.off(f.n1),{live:true,when:s=>s.order!=='all'||s.layers>1}),
   R('hold','中を見せる時間',0,.7,.01,.15,f.off(f.pct),not('flow','loop')),R('back2','貼り戻す速さ',.4,4,.1,1.6,v=>'はがす時の '+v.toFixed(1)+' 倍',{live:true,when:s=>s.flow==='both'}),C('ease','速さの変化',{soft:'なめらか',inout:'きびきび',in:'だんだん速く',linear:'一定'},'soft',{cols:4,...L}),
   C('beat','テンポで刻む',{off:'刻まない',on:'拍ごとに進む'},'off',{cols:2,...L}),R('bpm','テンポ',40,200,1,120,v=>v+' BPM',{live:true,when:s=>s.beat==='on'&&s.timeBy!=='bpm'}),
   R('px','指した場所の左右',0,1,.01,.5,f.pct,{when:s=>s.from==='point'||s.order==='point'}),R('py','指した場所の高さ',0,1,.01,.5,f.pct,{when:s=>s.from==='point'||s.order==='point'})]},
  {title:'皮の素材と層',items:[
   C('back','裏面の材質',{plain:'無地',paper:'しみのある紙',metal:'金属',stripe:'しま',skin:'血管',grid:'格子',media:'読み込んだ映像'},'paper',L),K('backCol','裏面の色','#E8DCC4',L),K('edgeCol','切り口の色','#FFF6E4',L),
   R('layers','外壁の層',1,4,1,1,v=>v+' 層'),R('layerGap','次の層がはがれるまで',.1,1.5,.05,.5,f.pct,{live:true,when:s=>s.layers>1}),C('u1','2層目',UNDER,'brick',{when:s=>s.layers>1}),C('u2','3層目',UNDER,'metal',{when:s=>s.layers>2}),C('u3','4層目',UNDER,'concrete',{when:s=>s.layers>3}),
   R('seam','はがれる線の光',0,3,.05,.35,f.off(f.pct),L)]},
  {title:'奥の世界',items:[
   C('inner','奥に見えるもの',{light:'光',frame:'光る骨組み',stars:'星空',flesh:'脈打つ肉',media:'読み込んだ映像',black:'黒'},'light',L),R('innerPow','明るさ',0,3,.05,1,f.off(f.pct),L),R('innerZ','奥行き',.02,1.5,.02,.25,v=>'壁の高さの '+f.pct(v),L),R('innerN','脈・またたきの回数',1,24,1,8,v=>v+' 回',{live:true,when:s=>['stars','flesh'].includes(s.inner)})]},
  {title:'奥に置く3Dモデル',items:[R('mSize','大きさ',.1,3,.02,.85,v=>'壁の高さの '+f.pct(v),L),R('mx','左右',0,1,.01,.5,f.pct,L),R('my','高さ',-.5,1,.01,0,f.pct,L),R('mz','奥行きの位置',-1,.5,.02,-.4,v=>v<0?'奥へ '+f.pct(-v):'手前へ '+f.pct(v),L),R('mRot','向き',-180,180,5,0,f.deg,L),R('mSpin','1本の中で回る数',-4,4,1,0,f.off(v=>v+' 回転'),L),R('mAnim','動きの速さ',0,3,.05,1,f.x,L),R('mClip','動きの番号',1,20,1,1,f.int,{...L,note:'モデルに複数の動きが入っているときに切り替えます。'})]}
 ],
 saveFav(v){v.keepIds=[...keepIds]},loadFav(v){keepIds=Array.isArray(v.keepIds)?v.keepIds.filter(x=>typeof x==='string'):[];api?.rebuildScene()},
 onBuilding(){},
 setup(a){
  api=a;const sec=[...document.querySelectorAll('.af-section')].find(e=>e.querySelector('h2')?.textContent==='はがす単位と向き'),d=document.createElement('div');d.className='af-control';d.innerHTML='<div class="ff-grid" style="--cols:2;margin-top:0"><button id="pk" type="button" aria-pressed="false">残す領域を選ぶ</button><button id="pk0" type="button">すべてはがす</button><button id="pp" type="button" aria-pressed="false">はがれ始める場所を指す</button></div><p id="pk-n" class="af-note"></p>';sec.append(d);
  const {$}=a,g=a.guide,show=()=>{$('pk').setAttribute('aria-pressed',String(picking==='keep'));$('pp').setAttribute('aria-pressed',String(picking==='point'));g.classList.toggle('on',!!picking);const rs=(a.ctx?.regions||[]).filter(r=>keepIds.includes(r.id));$('pk-n').textContent=picking==='point'?'画面の好きな場所を押すと、そこからはがれ始めます。':rs.length?`残す領域：${rs.length} か所`:'画面を押すと、その壁や柱だけをはがさずに残せます。';g.replaceChildren();if(picking==='keep')for(const r of a.ctx?.regions||[]){if(r.on===false)continue;const p=document.createElementNS('http://www.w3.org/2000/svg','path');p.setAttribute('d',r.px.loops.map(L=>'M'+L.map(v=>v.join()).join('L')+'Z').join(''));p.setAttribute('fill-rule','evenodd');p.setAttribute('fill',keepIds.includes(r.id)?'#ff5a5f88':'#ffffff10');p.setAttribute('stroke','#fff8');p.setAttribute('stroke-width',a.b.H/500);g.append(p)}};
  $('pk').onclick=()=>{if(!a.locked()){picking=picking==='keep'?false:'keep';show()}};$('pp').onclick=()=>{if(!a.locked()){picking=picking==='point'?false:'point';show()}};$('pk0').onclick=()=>{if(!a.locked()){keepIds=[];show();a.refresh()}};
  g.addEventListener('pointerdown',e=>{if(!picking||a.locked())return;const [x,y]=a.toPixel(e),b=a.b,i=b.label[clamp(Math.floor(y),0,b.H-1)*b.W+clamp(Math.floor(x),0,b.W-1)];
   if(picking==='point'){a.set({px:clamp((x-b.wall.x0)/(b.wall.x1-b.wall.x0)),py:clamp((b.wall.y1-y)/(b.wall.y1-b.wall.y0)),from:'point',order:'point'});picking=false;show();return}
   const r=i&&a.ctx.regions[i-1];if(!r)return;keepIds=keepIds.includes(r.id)?keepIds.filter(v=>v!==r.id):[...keepIds,r.id];show();a.refresh()});
  a.showPick=show;show();
  const ms=[...document.querySelectorAll('.af-section')].find(e=>e.querySelector('h2')?.textContent==='奥に置く3Dモデル'),m=document.createElement('div');m.className='af-control';m.innerHTML='<div class="ff-grid" style="--cols:2;margin-top:0"><button id="md" type="button">モデルを読み込む</button><button id="md0" type="button">モデルを外す</button></div><input id="md-f" type="file" accept=".glb,.gltf,.fbx,.obj" hidden><p id="md-n" class="af-note">GLB・FBX・OBJが使えます。モデルに付いた動きも再生します。ファイルは外部に送信しません。</p>';ms.querySelector('h2').after(m);
  const put=x=>{const old=model;model=x;old?.group.removeFromParent();old?.dispose();$('md-n').textContent=x?`${x.name}${x.length?`（動き ${x.count} 種類）`:''}`:'GLB・FBX・OBJが使えます。';a.rebuildScene();a.refresh()};
  a.openModel=async x=>{if(a.locked())return;a.setBusy(true,'モデルを読み込んでいます…');try{put(await loadModel(x));}catch(e){console.warn(e);a.toast('このモデルは読み込めませんでした。1つのGLBにまとめたファイルを使ってください')}a.setBusy(false)};
  $('md').onclick=()=>$('md-f').click();$('md-f').onchange=e=>{const x=e.target.files[0];e.target.value='';if(x)void a.openModel(x)};$('md0').onclick=()=>{if(!a.locked()&&model)put(null)};
 },
 drop(files,a){const x=files.find(isModel);if(!x)return false;void a.openModel(x);return true},
 build(c,s){
  const {wall:w}=c,H=w.h,list=panels(c,{...s}),mask=maskTexture(c),paint=k=>{let m=sheets.get(c.b);if(!m){for(const v of sheets.values())for(const q of Object.values(v))Object.values(q).forEach(t=>t.dispose());sheets.clear();sheets.set(c.b,m={})}if(!m[k]){m[k]=paintWall(k,c.b).maps;Object.values(m[k]).forEach(t=>t.keep=true)}return m[k]},maps=[null,...[s.u1,s.u2,s.u3].slice(0,s.layers-1).map(paint)],skin=createSkin(c,s,list,{layers:s.layers,maps,mask,idTex:idTexture(c)}),{U}=skin;
  if(s.windows==='stay'){const gm=c.wallMaterial(),glass=new THREE.Mesh(c.sheet(-c.w/2,-5,c.w/2,5),gm);gm.onBeforeCompile=o=>{o.uniforms.mask={value:mask};o.vertexShader='varying vec2 vM;\n'+o.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\nvM=uv;');o.fragmentShader='uniform sampler2D mask;varying vec2 vM;\n'+o.fragmentShader.replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\nif(texture2D(mask,vec2(vM.x,1.-vM.y)).g<.02)discard;')};gm.customProgramCacheKey=()=>'peelGlass';glass.position.z=-.002;glass.receiveShadow=true;c.scene.add(glass)}
  const inner=createInner(c,[...(c.floors||[]).map(v=>v.y0),w.y1],(c.cols||[]).slice(0,32));
  // 奥の面にも、めくれた皮の影を落とす
  const sh=new THREE.Mesh(new THREE.PlaneGeometry(c.w*3,40),new THREE.ShadowMaterial({opacity:.55}));sh.receiveShadow=true;c.scene.add(sh);
  const mine=c.thumb?null:model;if(mine)c.scene.add(mine.group);
  const late=p=>{const x=(p.cx-w.x0)/w.w,y=(p.cy-w.y0)/H,o=s.order;return clamp(o==='left'?x:o==='right'?1-x:o==='top'?1-y:o==='bottom'?y:o==='center'?Math.hypot((x-.5)*w.w,(y-.5)*H)/Math.hypot(w.w,H)*2:o==='point'?Math.hypot((x-s.px)*w.w,(y-s.py)*H)/Math.hypot(w.w,H):o==='random'?p.r[2]:0)};
  // 0=貼り付いている 1=はがれきった
  const clock=p=>{const h=s.hold;if(s.flow==='both'){const a=(1-h-.06)/(1+1/s.back2),b=a/s.back2;return p<.03?0:p<.03+a?(p-.03)/a:p<.03+a+h?1:Math.max(0,1-(p-.03-a-h)/b)}const q=clamp((p-(s.flow==='from'?h*.3:h*.3))/(1-h));return s.flow==='from'?1-q:q};
  return {update(t,now){s=now||s;
   let q=clock(t.p);if(s.beat==='on'&&s.flow!=='loop'){const m=Math.max(1,Math.round(t.dur*(s.timeBy==='bpm'?s.tbpm:s.bpm)/60*(1-s.hold)/(s.flow==='both'?2:1))),x=q*m,i=Math.floor(x);q=(i+smooth(0,.55,x-i))/m}
   const e=EASE[s.ease],st=s.order==='all'?0:s.stagger,span=1+(s.layers-1)*s.layerGap,stay=s.end==='stay';
   for(let l=0;l<s.layers;l++)for(const p of list){
    let F,T=0;if(s.flow==='loop'){F=p.L*s.amount*(.86+.14*Math.sin(TAU*(t.p+late(p)*s.stagger*.3)))}
    else{const x=clamp((q*span-l*s.layerGap)*(1+st)-late(p)*st);if(stay)F=e(x)*p.L*s.amount;else{F=e(clamp(x/.72))*p.L*1.001;T=clamp((x-.62)/.38);T=T*T*1.15;if(x>=1)T=5}}
    skin.put(l,p,F,T)}
   skin.flush(H*.004+s.thickness*H*.2);skin.keep(keepIds);U.rad.value=s.rad*H;U.ang.value=s.ang*Math.PI/180;U.roll.value=s.bend==='roll'?1:0;U.thick.value=s.thickness*H;U.flut.value=s.flutter;U.tm.value=t.p*TAU*Math.max(1,Math.round(t.dur/2.2));U.tear.value=s.tear;U.skew.value=s.skew;U.bc.value.set(s.backCol);U.ec.value.set(s.edgeCol);U.seam.value=s.seam;U.lc.value.copy(c.pal[0]);U.fallK.value=s.end==='fall'?1:0;U.bk.value={plain:0,paper:1,metal:2,stripe:3,skin:4,grid:5,media:6}[s.back];
   if(s.back==='media'){const m=c.clipTexture('B');if(m){c.fitClip(m,'B');U.film.value=m;U.rep.value.set(m.repeat.x,m.repeat.y,m.offset.x,m.offset.y)}else U.bk.value=0}
   const b=inner.U;b.mode.value={black:0,light:1,frame:2,media:3,stars:4,flesh:5}[s.inner];b.k0.value.copy(c.pal[0]);b.k1.value.copy(c.pal[c.palN.value-1]);b.lum.value=s.inner==='black'?0:s.innerPow*(s.inner==='light'?.6:1);b.tm.value=t.p*TAU*s.innerN;
   if(s.inner==='media'){const m=c.clipTexture('C');if(m){c.fitClip(m,'C');b.map.value=m;b.rep.value.set(m.repeat.x,m.repeat.y,m.offset.x,m.offset.y)}else b.mode.value=0}
   inner.mesh.position.z=Math.min(-s.innerZ*H,mine?(s.mz-mine.rad*s.mSize)*H:0)-s.layers*.05; // モデルより必ず奥
   sh.position.z=inner.mesh.position.z+.01;if(mine){const g=mine.group;g.position.set(lerp(w.x0,w.x1,s.mx),w.y0+s.my*H,s.mz*H);g.scale.setScalar(s.mSize*H);g.rotation.y=s.mRot*Math.PI/180+t.p*TAU*s.mSpin;mine.pose(t.sec*s.mAnim,Math.round(s.mClip)-1)}
  },dispose(){mine?.group.removeFromParent();skin.dispose()}};
 },
 refresh(a){a.showPick?.()}
});
