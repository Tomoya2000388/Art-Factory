import {runWork,R,C,K,N,f,THREE,TAU,EASE,clamp,lerp,smooth} from './base/kit.js';
import {Membrane,NOISE} from './membrane.js';
import {face,hand,handObject,serpent,scales} from './shapes.js';
import {loadModel,loadUrl,isModel} from './models.js';
import {clone} from './vendor/SkeletonUtils.js';
const V3=THREE.Vector3,OBJ={hand:'手',face:'顔',scream:'叫ぶ顔',human:'人',robot:'ロボット',serpent:'大蛇',ball:'球',own:'自分のモデル',none:'なし'};
const MAT={wall:'壁と同じ色',marble:'白い大理石',gold:'金',black:'黒い石',light:'光る',own:'元の色'};
const T=(name,note,look,thumb=.5)=>({name,note,look,thumb});
const types={
 hands:T('無数の手','壁の裏から、たくさんの手が押し出てきます。',{obj:'hand',count:20,size:.46,push:.6,cycles:2,order:'random'},.45),
 face:T('巨大な顔','大きな顔が、壁を押して浮かび上がります。',{obj:'face',count:1,size:1.45,push:1.7,sway:.3,cycles:1,tension:.9}),
 walkers:T('壁の中を歩く人','壁の内側を、人が歩いて横切ります。',{obj:'human',count:6,size:1,push:.75,act:'walk',clip:3,cycles:2,tension:.3,soft:1}),
 breakout:T('突き破る手','巨大な手が壁を破り、破片が飛びます。',{obj:'hand',count:3,size:.98,push:2.4,cycles:1,order:'random',tear:.95,debris:1,omat:'marble',arm:1.05,tension:.5},.5),
 serpent:T('壁を泳ぐ大蛇','大蛇が壁の下をうねり、ときどき外へ顔を出します。',{obj:'serpent',count:1,size:.72,push:1.6,tear:1.1,omat:'gold',debris:.6,tension:.35,cycles:1,dur:12},.62),
 balls:T('押し寄せる球','球が裏側を転がり、壁がゴムのように膨らみます。',{obj:'ball',count:16,size:.42,push:1.1,act:'roam',cycles:1,tension:1.1,fade:.35}),
 scream:T('叫ぶ顔の群れ','口を開けた顔が、次々と押し寄せます。',{obj:'scream',count:12,size:.72,push:.95,cycles:2,order:'random',sway:.5,tension:.28,soft:1}),
 breath:T('呼吸する壁','壁全体が、生き物のようにゆっくり波打ちます。',{obj:'none',swell:1,swellSize:1,swellTurn:2,tension:1.6,fade:.15}),
 dance:T('踊るロボット','ロボットが壁の裏で踊り、表面が形を写し取ります。',{obj:'robot',count:5,size:.95,push:.7,act:'stay',clip:1,tension:.3,soft:0}),
 title:T('文字が浮き出る','文字やロゴが、壁の内側から押し出されます。',{obj:'none',textH:.7,wave:1,tension:.35,swell:.25},.5)
};
const store={hand:null,face:null,scream:null,human:null,robot:null,own:null},text={value:'LIVING',logo:null};let api=null;
const need=async(k,s)=>{if(store[k]||store[k+'?'])return;store[k+'?']=true;try{store[k]=await loadUrl(`./models/${k}.glb`)}catch(e){api?.toast('見本のモデルを読み込めませんでした')}api?.rebuildScene();api?.queueThumbs()};
// 文字やロゴを、壁の形に合わせた白黒の絵にする
function textTexture(c){
 const W=1536,H=Math.round(W*10/c.w),cv=document.createElement('canvas');cv.width=W;cv.height=H;const g=cv.getContext('2d'),k=W/c.w,w=c.wall.w*k,h=c.wall.h*k,X=(c.wall.cx+c.w/2)*k,Y=(5-c.wall.cy)*k;g.fillStyle='#000';g.fillRect(0,0,W,H);
 if(text.logo){const p=text.logo,s=Math.min(w*.86/p.width,h*.74/p.height),t=document.createElement('canvas');t.width=W;t.height=H;const q=t.getContext('2d',{willReadFrequently:true});q.drawImage(p,X-p.width*s/2,Y-p.height*s/2,p.width*s,p.height*s);const d=q.getImageData(0,0,W,H);let clear=false;for(let i=3;i<d.data.length;i+=4)if(d.data[i]<128){clear=true;break}for(let i=0;i<d.data.length;i+=4){const a=d.data[i+3]/255;d.data[i]=d.data[i+1]=d.data[i+2]=text.solid?255*a:a*(255-(d.data[i]+d.data[i+1]+d.data[i+2])/3);d.data[i+3]=255}q.putImageData(d,0,0);g.drawImage(t,0,0)}
 else{const L=text.value.split('\n').slice(0,4),font=s=>`900 ${s}px "Arial Black","Hiragino Kaku Gothic StdN","Noto Sans JP","Yu Gothic",sans-serif`;let s=h*.8/L.length;g.font=font(s);const m=Math.max(...L.map(t=>g.measureText(t).width),1);s*=Math.min(1,w*.88/m);g.font=font(s);g.fillStyle='#fff';g.textAlign='center';g.textBaseline='middle';L.forEach((t,i)=>g.fillText(t,X,Y+(i-(L.length-1)/2)*s*1.12+s*.04))}
 const t=new THREE.CanvasTexture(cv);t.colorSpace=THREE.NoColorSpace;return t;
}
runWork({no:'0028',slug:'LivingWall',title:'Living Wall 生きている壁',types,defaults:{persp:.6,eyeY:0,light:1.1,lightX:-.75,lightY:.6,amb:.12,winGlow:.35,env:.3},colors:['#FF7A2A','#FFD9A0'],colorLabel:'裂け目と接触の光の色',typeTitle:'動きの種類',keep:[],
 timeNote:'最後のコマは最初のコマにつながります。',
 sections:[
  {title:'壁の裏にいるもの',items:[
   C('obj','モデル',OBJ,'hand',{cols:3}),R('count','数',1,40,1,12,v=>v+' 体',{when:s=>s.obj!=='none',rnd:[1,18]}),R('size','大きさ',.15,2.5,.01,.5,v=>'壁の高さの '+f.pct(v),{when:s=>s.obj!=='none',live:true}),
   C('place','並べ方',{grid:'全体に',row:'横一列',window:'窓の位置'},'grid',{when:s=>!['none','serpent'].includes(s.obj)&&s.act!=='walk'}),
   R('clip','モデルの動き',1,14,1,1,v=>v+' 番目',{when:s=>['human','robot','own'].includes(s.obj)}),R('clipSpeed','モデルの動きの速さ',0,3,.05,1,f.off(f.x,'止める'),{live:true,when:s=>['human','robot','own'].includes(s.obj)}),
   R('turn','向き',-180,180,1,0,f.deg,{live:true,when:s=>!['none','serpent','ball'].includes(s.obj)}),R('curl','指の曲がり',0,1,.02,.35,f.pct,{live:true,when:s=>s.obj==='hand'}),R('arm','腕を奥へ倒す',0,1.5,.05,.6,v=>f.deg(v*57.3),{live:true,when:s=>s.obj==='hand'}),R('lean','傾きのばらつき',0,1,.02,.35,f.off(f.pct),{live:true,when:s=>!['none','serpent','ball'].includes(s.obj)})]},
  {title:'動き',items:[
   C('act','出てき方',{press:'押して戻る',stay:'出たまま',walk:'横切る',roam:'漂う'},'press',{cols:4,live:true,when:s=>!['none','serpent'].includes(s.obj)}),R('push','押し出す量',0,4,.05,1,f.pct,{live:true,rnd:[.5,2]}),R('cycles','1本の中の回数',1,8,1,1,v=>v+' 回',{live:true}),
   C('order','出る順番',{all:'一斉に',ltr:'左から',center:'中央から',random:'ばらばら'},'all',{cols:4,live:true,when:s=>s.act==='press'&&!['none','serpent'].includes(s.obj)}),R('sway','首を振る・揺れる',0,1.5,.02,.15,f.off(f.pct),{live:true,when:s=>!['none','serpent','ball'].includes(s.obj)}),C('dir','進む向き',{1:'右へ','-1':'左へ'},1,{num:true,cols:2,live:true,when:s=>s.act==='walk'||s.obj==='serpent'})]},
  {title:'壁のやわらかさ',items:[R('tension','伸びの広がり',.1,4,.05,.6,v=>v<.4?'張りつく '+v.toFixed(2):v>1.8?'大きく膨らむ '+v.toFixed(2):v.toFixed(2),{live:true,rnd:[.25,1.6]}),R('fade','盛り上がりの絵柄を薄く',0,1,.02,.7,f.off(f.pct),{live:true,note:'窓や目地の絵柄を抑えて、形を見やすくします。'}),R('carve','形の陰影',0,2,.02,1,f.off(f.pct),{live:true}),R('soft','壁の厚み（なめらかさ）',0,40,1,3,f.off(v=>String(v),'薄い'),{live:true}),
   R('swell','壁全体のうねり',0,2,.02,0,f.off(f.pct),{live:true}),R('swellSize','うねりの大きさ',.3,3,.05,1,f.pct,{live:true,when:s=>s.swell>0}),R('swellTurn','うねりの速さ',1,8,1,2,v=>v+' 周',{live:true,when:s=>s.swell>0})]},
  {title:'破れる壁',items:[R('tear','破れる高さ',0,3,.05,0,f.off(v=>v.toFixed(2)+(v<.6?'（すぐ破れる）':'')),{live:true,rnd:[0,0]}),R('rough','裂け目のぎざぎざ',0,1,.02,.6,f.pct,{live:true,when:s=>s.tear>0}),R('crack','ひび',0,1,.02,.7,f.off(f.pct),{live:true,when:s=>s.tear>0}),R('debris','飛び散る破片',0,3,.1,0,f.off(f.pct),{when:s=>s.tear>0}),
   C('omat','中のモデルの質感',MAT,'wall',{when:s=>s.tear>0}),R('inner','裂け目の奥の光',0,3,.05,1,f.off(f.pct),{live:true,when:s=>s.tear>0})]},
  {title:'表面の光',items:[R('touch','触れた部分が光る',0,2,.05,0,f.off(f.pct),{live:true}),R('contour','等高線',0,2,.05,0,f.off(f.pct),{live:true}),R('contourN','等高線の細かさ',2,40,1,12,f.int,{live:true,when:s=>s.contour>0}),C('skin','壁の仕上げ',{wall:'壁のまま',rubber:'ゴム',chrome:'液体の金属'},'wall',{live:true})]},
  {title:'文字・ロゴ',items:[R('textH','浮き出す高さ',0,2,.02,0,f.off(f.pct),{live:true}),R('wave','左から順に出す',0,1,.05,.6,f.off(f.pct,'一斉に'),{live:true,when:s=>s.textH>0})]}
 ],
 setup(a){
  api=a;void need('human');void need('robot');const {$}=a,sec=[...document.querySelectorAll('#custom .af-section')],d=document.createElement('div');d.className='af-control';d.innerHTML='<div class="ff-grid" style="--cols:1;margin-top:0"><button type="button" id="model-pick">3Dモデルを読み込む（GLB・FBX・OBJ）</button></div><input id="model-file" type="file" accept=".glb,.gltf,.bin,.fbx,.obj,.png,.jpg,.jpeg" multiple hidden><p id="model-name" class="af-note">人体・顔・手・動物など、動きの付いたモデルも使えます。画面へのドロップでも読み込めます。ファイルは外部に送信しません。</p>';sec[0].append(d);
  a.openModel=async files=>{if(a.locked())return;a.setBusy(true,'モデルを読み込んでいます…');try{const m=await loadModel(files);store.own=m;$('model-name').textContent=`${m.name}（動き ${m.clips.length} 種類）`;a.rebuildScene();a.set({obj:'own',clip:1})}catch(e){a.toast(e.message||'このモデルは読み込めませんでした')}a.setBusy(false)};
  $('model-pick').onclick=()=>$('model-file').click();$('model-file').onchange=e=>{const x=[...e.target.files];e.target.value='';if(x.length)void a.openModel(x)};
  const q=document.createElement('div');q.className='af-control';q.innerHTML='<label for="text-in">文字（改行で4行まで）</label><textarea id="text-in" rows="2" maxlength="60" style="width:100%;box-sizing:border-box;font:inherit;padding:8px;border-radius:8px;border:1px solid #cbd0d8;background:#fff;color:#111;resize:vertical"></textarea><div class="ff-grid" style="--cols:2"><button type="button" id="logo-pick">ロゴ画像を使う</button><button type="button" id="logo-clear">文字に戻す</button></div><input id="logo-file" type="file" accept="image/*,.svg" hidden><p class="af-note">ロゴは背景が透明のPNGか、白地に黒の画像が使えます。</p>';sec[5].append(q);
  $('text-in').value=text.value;$('text-in').oninput=e=>{if(a.locked()){e.target.value=text.value;return}text.value=e.target.value||' ';text.logo=null;a.rebuildScene();if(!a.state.textH)a.set({textH:.7})};
  $('logo-pick').onclick=()=>$('logo-file').click();$('logo-file').onchange=async e=>{const x=e.target.files[0];e.target.value='';if(!x||a.locked())return;try{const p=await a.readImage(x),d=p.getContext('2d').getImageData(0,0,p.width,p.height).data;let n=0;for(let i=3;i<d.length;i+=4)if(d[i]<40)n++;text.solid=n>d.length/4*.03;text.logo=p;a.rebuildScene();a.set({textH:a.state.textH||.7})}catch{a.toast('この画像は読み込めませんでした')}};$('logo-clear').onclick=()=>{if(!a.locked()){text.logo=null;a.rebuildScene()}};
 },
 drop(files,a){if(!files.some(isModel))return false;void a.openModel(files);return true},
 saveFav(v){v.text=text.value},loadFav(v){if(typeof v.text==='string'){text.value=v.text.slice(0,60);text.logo=null;api.$('text-in').value=text.value;api.rebuildScene()}},
 build(c,s){
  const {wall,scene}=c,r=c.rand,H=wall.h,W=c.thumb?512:1280,mem=new Membrane(c.renderer,c.w,W);
  // ---------- 壁 ----------
  const nx=c.thumb?200:Math.min(720,Math.round(c.w*20)),ny=Math.round(nx*10/c.w),U={mT:{value:mem.out.texture},tear:{value:0},rough:{value:0},crack:{value:0},c0:{value:new THREE.Color},c1:{value:new THREE.Color},touch:{value:0},fade:{value:0},flat0:{value:0},carve:{value:0},plain:{value:new THREE.Color},cont:{value:new THREE.Vector2},wh:{value:new THREE.Vector2(c.w,10)},cell:{value:1.9/H},seed:{value:s.seed%97},back:{value:0}};
  const VH='varying vec2 vM;uniform sampler2D mT;uniform float back;',FH=`varying vec2 vM;uniform sampler2D mT;uniform float tear,rough,crack,touch,cell,seed,back;uniform vec3 c0,c1,plain;uniform float fade,carve,flat0;uniform vec2 cont,wh;
vec2 r2(vec2 p){p+=seed;return fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))))*43758.5453);}
vec2 vor(vec2 x){vec2 n=floor(x),f=fract(x),mg,mr;float d=8.,id=0.;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 g=vec2(i,j),r=g+r2(n+g)-f;float q=dot(r,r);if(q<d){d=q;mr=r;mg=g;id=r2(n+g+9.).x;}}d=8.;for(int j=-2;j<=2;j++)for(int i=-2;i<=2;i++){vec2 g=mg+vec2(i,j),r=g+r2(n+g)-f;if(dot(mr-r,mr-r)>1e-5)d=min(d,dot(.5*(mr+r),normalize(r-mr)));}return vec2(d,id);}
float torn;vec2 vo;void cut(){vec4 m=texture2D(mT,vM);torn=-9.;vo=vec2(1.);if(tear>0.){vec2 p=vM*wh*cell;vo=vor(p*2.6+.13*sin(p.yx*9.));torn=m.b-tear*(1.+rough*(vo.y-.5)*.9)*(1.+back*.07);if(torn>0.)discard;}}`;
  const patch=(mt,depth)=>{mt.onBeforeCompile=o=>{Object.assign(o.uniforms,U,{back:{value:mt.userData.back||0}});o.vertexShader=o.vertexShader.replace('#include <common>','#include <common>\n'+VH).replace('#include <begin_vertex>','#include <begin_vertex>\nvM=uv;{float hq=texture2D(mT,uv).b;transformed.z+=hq+smoothstep(0.,.15,hq)*.07;}transformed.z-=back*'+(H*.022).toFixed(4)+';');
   o.fragmentShader=o.fragmentShader.replace('#include <common>','#include <common>\n'+FH).replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\ncut();');
   if(!depth)o.fragmentShader=o.fragmentShader.replace('#include <normal_fragment_maps>',`vec4 mq=texture2D(mT,vM);normal=normalize(vec3(-mq.rg,1.));if(back>.5)normal=-normal;
#include <normal_fragment_maps>`).replace('#include <color_fragment>',`#include <color_fragment>
{vec4 m0=texture2D(mT,vM);float hh=m0.b,sl=length(m0.rg);diffuseColor.rgb=mix(diffuseColor.rgb,plain,max(flat0,fade*smoothstep(.02,.28,hh)));diffuseColor.rgb*=mix(1.,1./(1.+sl*sl*.55),min(1.,carve))*(1.-max(0.,carve-1.)*.5*smoothstep(.1,1.2,sl));if(tear>0.&&crack>0.){float near=smoothstep(-.75*tear,-.02,torn),w=near*near*.075*crack;diffuseColor.rgb*=1.-smoothstep(w,w*.35,vo.x)*step(.001,w)*.93;}if(back>.5)diffuseColor.rgb*=.35;}`).replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
{float hh=mq.b;totalEmissiveRadiance*=1.-max(flat0,fade*smoothstep(.02,.28,hh));float st=clamp(length(mq.rg),0.,1.);totalEmissiveRadiance+=c0*touch*mq.a*(.25+st*1.4)*1.5;if(tear>0.){float g=smoothstep(-.22*tear,0.,torn);totalEmissiveRadiance+=c0*g*g*uInner*.9*(back>.5?1.6:.5);float near=smoothstep(-.6*tear,-.02,torn);totalEmissiveRadiance+=c1*uInner*crack*near*near*near*smoothstep(.05,.0,vo.x)*1.4;}
if(cont.x>0.){float q=hh*cont.y,l=abs(fract(q-.5)-.5)/max(fwidth(q),1e-4);totalEmissiveRadiance+=mix(c0,c1,clamp(hh/3.,0.,1.))*cont.x*1.6*smoothstep(1.6,.4,l)*smoothstep(.02,.1,hh);}}`).replace('#include <common>','#include <common>\nuniform float uInner;');o.uniforms.uInner=UI;};mt.customProgramCacheKey=()=>'living'+(depth?1:0);return mt},UI={value:1};
  const wm=patch(c.wallMaterial()),geo=c.sheet(-c.w/2,-5,c.w/2,5,nx,ny),front=new THREE.Mesh(geo,wm);front.frustumCulled=false;front.castShadow=front.receiveShadow=true;front.customDepthMaterial=patch(new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,side:THREE.DoubleSide}),true);scene.add(front);
  const back=new THREE.MeshStandardMaterial({color:s.wallColor,roughness:.95});back.userData.back=1;patch(back);back.customProgramCacheKey=()=>'livingback';back.side=THREE.DoubleSide;const rim=new THREE.Mesh(geo,back);rim.frustumCulled=false;rim.receiveShadow=true;scene.add(rim);
  const glowM=new THREE.ShaderMaterial({uniforms:{c:{value:new THREE.Color},a:{value:1}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:NOISE+'varying vec2 u;uniform vec3 c;uniform float a;void main(){float n=n3(vec3(u*vec2(26.,8.),1.));gl_FragColor=vec4(c*a*(.03+.42*n*n*n+.16*n)+.006,1.);}'}),deep=new THREE.Mesh(new THREE.PlaneGeometry(c.w*2,24),glowM);deep.position.z=-H*1.1;scene.add(deep);const lamp=new THREE.PointLight(0xffffff,1,0,1);lamp.position.set(wall.cx,wall.cy-H*.3,-H*.7);scene.add(lamp);
  // ---------- 壁の裏のモデル ----------
  const kind=s.obj==='own'&&!store.own?'human':s.obj,G=new THREE.Group;scene.add(G);const acts=[],mats=[],asset=store[kind];
  const om=()=>{const m={wall:{color:s.wallColor,roughness:.8},marble:{color:'#B9B4AC',roughness:.38},gold:{color:'#F0B040',roughness:.28,metalness:1},black:{color:'#1c1d22',roughness:.25,metalness:.3},light:{color:'#222',roughness:.6},own:{color:{hand:'#D9A184',face:'#D9A184',scream:'#D9A184',serpent:'#3E7A4A',ball:c.pal[0]}[kind]||'#C9B8A8',roughness:.6}}[s.omat]||{};const x=new THREE.MeshStandardMaterial(m);x.keep=true;mats.push(x);return x},shared=om();
  let count=kind==='none'?0:kind==='serpent'?Math.min(3,s.count):s.count;
  const spots=[];{const w=c.windows;if(s.place==='window'&&w.length){for(let i=0;i<count;i++){const q=w[Math.floor((i+.5)*w.length/count)%w.length];spots.push([q.cx,q.cy])}}else{const rows=s.place==='row'||s.act==='walk'||count<3?1:clamp(Math.round(Math.sqrt(count*H/wall.w*.8)),1,8),per=Math.ceil(count/rows);for(let i=0;i<count;i++){const y=Math.floor(i/per),k=Math.min(per,count-y*per),x=(i%per+.5+(rows>1?(y%2-.5)*.4:0))/k;spots.push([wall.x0+wall.w*clamp(x+(count>3?(r()-.5)*.5/k:0),.03,.97),rows>1?wall.y0+H*((y+.5)/rows+(r()-.5)*.35/rows):wall.cy])}}}
  const put=(o,zf)=>{o.traverse(n=>{if(n.isMesh){n.layers.enable(1);n.frustumCulled=false;n.castShadow=n.receiveShadow=true}});const g=new THREE.Group;g.add(o);G.add(g);const [x,y]=spots[acts.length]||[wall.cx,wall.cy],a={g,o,zf,x,y,k:r(),q:r(),v:r(),i:acts.length};acts.push(a);return a};
  if(['face','scream'].includes(kind)){const m=store[kind]||=face(kind==='scream'?1:0);for(let i=0;i<count;i++){const o=new THREE.Mesh(m.geo.clone(),shared);o.position.y=.03;put(o,m.zf)}}
  if(kind==='hand'){const m=store.hand||=hand(),gg={...m,geo:m.geo.clone()};for(let i=0;i<count;i++){const o=handObject(gg,shared);o.position.y=-.42;const a=put(o,.12);a.flip=r()<.5?-1:1}}
  if(kind==='ball'){const g=new THREE.SphereGeometry(.5,48,32);for(let i=0;i<count;i++){const a=put(new THREE.Mesh(g,shared),.5);a.big=.55+a.k*.9}}
  if(kind==='serpent'){shared.bumpMap=scales();shared.bumpScale=6}if(kind==='serpent')for(let i=0;i<count;i++){const o=serpent(shared);o.userData.path=true;put(o,0)}
  if(['human','robot','own'].includes(kind)){if(asset){for(let i=0;i<count;i++){const o=clone(asset.root);o.traverse(n=>{if(n.isMesh){n.geometry=n.geometry.clone();if(s.omat!=='own')n.material=shared;else n.material=[].concat(n.material).map(m=>{const x=m.clone();x.metalness=Math.min(.6,x.metalness||0);return x})[0]}});const h=new THREE.Group;h.add(o);h.scale.setScalar(asset.scale);h.position.copy(asset.center).multiplyScalar(-asset.scale);const a=put(h,asset.zf);a.xf=asset.xf;if(asset.clips.length){const q=asset.clips[Math.min(s.clip,asset.clips.length)-1];a.mx=new THREE.AnimationMixer(o);a.mx.clipAction(q).play();a.len=q.duration}}}}
  // ---------- 文字 ----------
  let img=null;if(s.textH>0||s.id==='title'){img=textTexture(c)}
  const env=(a,p)=>{if(s.act==='stay'||s.act==='walk')return 1;const off={all:0,ltr:(a.x-wall.x0)/wall.w*.6,center:Math.abs(a.x-wall.cx)/wall.w*1.2*.6,random:a.k}[s.order],u=(((p*s.cycles-off)%1)+1)%1;return smooth(.02,.3,u)*(1-smooth(.62,.9,u))};
  // 1コマぶん、モデルを動かす
  const pose=p=>{const S=s.size*H,unit=H*.3;for(const a of acts){
   if(a.o.userData.path){const R=S*.17,span=wall.w*1.25,dir=s.dir,L=.62,ph=p*s.cycles+a.i/acts.length;a.o.userData.shape(k=>{const u=(((ph-k*L*.5)%1)+1)%1,v=u/.8;if(u>.8){const w=(u-.8)/.2,e=w*w*(3-2*w);return [wall.cx+dir*(.5-e)*span,wall.cy,-60*Math.sin(Math.PI*w)-R*2]}const x=(v-.5)*span,y=H*.27*Math.sin(v*TAU*1.5+a.i*2.1)+H*.05*Math.sin(v*TAU*4),z=-R*1.05+s.push*unit*(.55+1.0*(1-smooth(.04,.2,k))+.75*Math.sin(v*TAU*2.5+.6+a.i*1.7))*smooth(0,.12,v)*(1-smooth(.88,1,v))-R*2*(1-smooth(0,.1,v)*(1-smooth(.9,1,v)));return [wall.cx+dir*x,wall.cy+y,z]},R);continue}
   const e=env(a,p),sz=S*(a.big||1),sw=Math.sin(TAU*(p*s.cycles+a.q)),sw2=Math.sin(TAU*(p*s.cycles*2+a.v));let x=a.x,y=a.y,k=e;
   if(s.act==='walk'){const span=wall.w+S*1.6,n=acts.length;x=wall.x0-S*.8+(((a.i/n+s.dir*p*s.cycles/Math.max(1,n)*Math.max(1,Math.round(n*.4)))%1)+1)%1*span}
   if(s.act==='roam'){x+=Math.sin(TAU*(p*s.cycles+a.q))*wall.w*.09;y+=Math.sin(TAU*(p*s.cycles*(a.v<.5?1:2)+a.v))*H*.17;k=.55+.45*Math.sin(TAU*(p*s.cycles+a.k))}
   const ry=s.turn/57.2958+(s.act==='walk'&&kind!=='hand'?s.dir*Math.PI/2:0),zf=a.xf?Math.abs(Math.cos(ry))*a.zf+Math.abs(Math.sin(ry))*a.xf:a.zf,z=-zf*sz-.25+k*(s.push*unit*(a.big?.6+a.k*.6:1)+.25);a.g.position.set(x,y,z);a.g.scale.set(sz*(a.flip||1),sz,sz);
   a.g.rotation.set(sw2*s.sway*.18,ry+sw*s.sway,(a.v-.5)*s.lean*(kind==='hand'?2.6:1.2)+sw2*s.sway*.12);
   if(kind==='hand')a.o.userData.pose(j=>clamp(s.curl*(.75+.5*Math.sin(TAU*(p*s.cycles*2+a.k)-j*.7))+(1-e)*.15),s.arm,.16+.1*sw);
   if(a.mx){const n=Math.round(s.dur*s.clipSpeed/a.len)||(s.clipSpeed?1:0);a.mx.setTime(((p*n+a.k)%1)*a.len*.9999)}}G.updateMatrixWorld(true)};
  // ---------- 破片 ----------
  let deb=null;const dots=[];if(s.debris>0&&s.tear>0&&!c.thumb&&acts.length){
   // 1本ぶんを先に動かして、どこがいつ破れるかを調べる
   const K=48,w=mem.probe.width,h=mem.probe.height,buf=new Float32Array(w*h*4),was=new Uint8Array(w*h),ev=[];for(let i=-1;i<K;i++){pose(((i+K)%K)/K);mem.depthTo(scene,mem.probe);c.renderer.readRenderTargetPixels(mem.probe,0,0,w,h,buf);for(let j=0;j<w*h;j++){const on=buf[j*4]>s.tear?1:0;if(on&&!was[j]&&i>=0)ev.push([((j%w+.5)/w-.5)*c.w,(Math.floor(j/w)+.5)/h*10-5,buf[j*4],i/K]);was[j]=on}}
   const n=Math.min(1600,Math.round(420*s.debris));if(ev.length){const m=patchless(),g=new THREE.DodecahedronGeometry(1,0);g.scale(1,.8,.45);deb=new THREE.InstancedMesh(g,m,n);deb.frustumCulled=false;deb.castShadow=true;scene.add(deb);for(let i=0;i<n;i++){const e=ev[Math.floor(r()*ev.length)],z=H*(.008+.03*r()**3);dots.push({p:[e[0]+(r()-.5)*.3,e[1]+(r()-.5)*.3,e[2]],t:e[3]+(r()-.5)*.05,v:[(r()-.5)*H*.9,(r()-.15)*H*.8,H*(.3+r()*1.1)],z,ax:new V3(r()-.5,r()-.5,r()-.5).normalize(),w:(r()-.5)*16})}}}
  function patchless(){return new THREE.MeshStandardMaterial({color:s.wallColor,roughness:.9})}
  const M=new THREE.Matrix4,Q=new THREE.Quaternion,p3=new V3,s3=new V3;
  return {update(t){
   pose(t.p);const u=mem.combine.uniforms;u.img.value=img;u.sw.value.set(s.swell*H*.42,1.45/(H*.42)/s.swellSize/2.4,.55*s.swellTurn**.5,0);u.cyc.value=t.p*TAU*Math.max(1,Math.round(s.swellTurn/2));
   {const e=t.p<.5?smooth(.06,.42,t.p):1-smooth(.62,.94,t.p);u.im.value.set(s.textH*H*.2,e,s.wave)}
   const show=s.tear>0;for(const a of acts)a.o.traverse(n=>{if(n.isMesh)n.layers.mask=show?3:2});
   mem.solve(scene,s.tension*H*.12,s.soft,c.thumb);
   U.tear.value=s.tear*H*.17;U.rough.value=s.rough;U.crack.value=s.crack;U.touch.value=s.touch;U.fade.value=s.fade;U.carve.value=s.carve;U.plain.value.set(s.wallColor).multiplyScalar(.92);U.cont.value.set(s.contour,s.contourN/(H*.3));U.c0.value.copy(c.palette(0));U.c1.value.copy(c.ramp(1));UI.value=s.inner;
   const lit=s.skin==='wall';wm.roughness=lit?(s.wall==='metal'?.42:.88):s.skin==='rubber'?.32:.16;wm.metalness=lit?(s.wall==='metal'?.75:0):s.skin==='rubber'?0:1;{const ev=lit?null:c.scene.environment;if(wm.envMap!==ev){wm.envMap=ev;wm.needsUpdate=true}wm.envMapIntensity=s.skin==='rubber'?.7:1.5;U.flat0.value=s.skin==='chrome'?1:0;if(s.skin==='chrome')U.plain.value.set('#D5DAE2')}
   rim.visible=deep.visible=lamp.visible=show;glowM.uniforms.c.value.copy(c.palette(0));glowM.uniforms.a.value=s.inner;lamp.color.copy(c.palette(.3));lamp.intensity=s.inner*22;back.color.set(s.wallColor);for(const m of mats){if(s.omat==='wall')m.color.set(s.wallColor);if(s.omat==='light')m.emissive.copy(c.palette(.5)).multiplyScalar(1.6)}
   if(deb){const T=s.dur,g=H*2.2;dots.forEach((d,i)=>{const a=(((t.p-d.t)%1)+1)%1*T,k=a<2.6?1:0;p3.set(d.p[0]+d.v[0]*a,d.p[1]+d.v[1]*a-g*a*a/2,d.p[2]+d.v[2]*a/(1+a*.6));Q.setFromAxisAngle(d.ax,d.w*a);s3.setScalar(k*d.z);deb.setMatrixAt(i,M.compose(p3,Q,s3))});deb.instanceMatrix.needsUpdate=true}
  },dispose(){mem.dispose();img?.dispose()}};
 }});
