// 3Dの動きを、After Effectsの3Dレイヤー＋キーフレームを組み立てるスクリプト（.jsx）に書き出す
import {apply,aeOrientation} from './rigid.js?v=20261228-5';
import {evaluate} from './transitions.js?v=20261231-12';
import {viewOf} from './engine.js?v=20261231-12';
const KIND={A:0,B:1,side:2};
const r2=v=>Math.round(v*100)/100+0,r3=v=>Math.round(v*1000)/1000+0;

// 面ごとに、見えるコマと位置・向きを集める。1度も見えない面はレイヤーにしない
export function bake(scene,S,b,time){
 const view=viewOf(S,b.W,b.H),tracks=new Map,{first,last}=time;
 for(let f=first;f<=last;f++)evaluate(scene,S,time.at(f),(face,m,dim)=>{
  if(!(face.src in KIND)||dim<=.002)return;
  const q=face.poly[0],p=apply(m,q[0],q[1]);if((view[0]-p[0])*m.r[2]+(view[1]-p[1])*m.r[5]+(-view[2]-p[2])*m.r[8]>=0)return;
  let t=tracks.get(face);if(!t)tracks.set(face,t={face,frames:[],m:[]});t.frames.push(f);t.m.push(m);
 });
 return [...tracks.values()].sort((a,c)=>(a.face.bias||0)-(c.face.bias||0));
}
export function makeScript(scene,S,b,time,info){
 const {W,H}=b,[ex,ey,D]=viewOf(S,W,H),CW=2*Math.max(ex,W-ex),CH=2*Math.max(ey,H-ey),ox=CW/2-ex,oy=CH/2-ey;let sw=4,sh=4;
 const layers=bake(scene,S,b,time).map(({face,frames,m})=>{
  const P=face.poly,xs=P.map(q=>q[0]),ys=P.map(q=>q[1]),x0=Math.min(...xs),y0=Math.min(...ys),x1=Math.max(...xs),y1=Math.max(...ys),c=[(x0+x1)/2,(y0+y1)/2],side=KIND[face.src]===2,dx=side?x0:0,dy=side?y0:0;
  if(side){sw=Math.max(sw,Math.ceil(x1-x0));sh=Math.max(sh,Math.ceil(y1-y0))}
  const pos=m.map(q=>{const v=apply(q,c[0],c[1]);return [r2(v[0]+ox),r2(v[1]+oy),r2(v[2])]}),ori=m.map(q=>aeOrientation(q).map(v=>r3(((v%360)+360)%360)));
  // 動かない区間のキーは省く
  const slim=v=>{const s=v.map(String),keep=v.map((_,i)=>i).filter(i=>!(s[i]===s[i-1]&&s[i]===s[i+1])&&!(s[i]===s[i-1]&&i===v.length-1));return keep.length<2?[v[0]]:[keep.map(i=>frames[i]),keep.map(i=>v[i])]};
  const gaps=[];for(let i=1;i<frames.length;i++)if(frames[i]>frames[i-1]+1)gaps.push([frames[i-1]+1,frames[i]]);
  return [KIND[face.src],P.map(q=>[r2(q[0]-dx),r2(q[1]-dy)]),[r2(c[0]-dx),r2(c[1]-dy)],frames[0],frames.at(-1)+1,slim(pos),slim(ori),gaps];
 });
 const data={name:info.name,W,H,CW,CH,ox,oy,D,fps:time.fps,total:time.total,first:time.first,last:time.last,bStart:info.bStart,sw,sh,side:[1,3,5].map(i=>r3(parseInt(S.side.slice(i,i+2),16)/255)),blur:S.blur>1?1:0};
 const text=`// ${info.name} / FacadeFlip 3D (Art Factory No.0006)
// After Effects: ファイル > スクリプト > スクリプトファイルを実行
(function(){
var d=${JSON.stringify(data)};
var L=[
${layers.map(l=>JSON.stringify(l)).join(',\n')}
];
var here=null;try{here=new File($.fileName).parent}catch(e){}
function pick(){ // AとBに使う素材を選ぶ
 var items=[],names=['（あとで入れる：仮の素材で作る）'],i,it;
 for(i=1;i<=app.project.numItems;i++){it=app.project.item(i);if((it instanceof CompItem)||((it instanceof FootageItem)&&it.width>0&&!(it.mainSource instanceof SolidSource))){items.push(it);names.push(it.name)}}
 var w=new Window('dialog','FacadeFlip 3D：'+d.name);w.orientation='column';w.alignChildren='fill';
 w.add('statictext',undefined,'切り替える2つの映像を選んでください（プロジェクト内の素材・コンポ）');
 var a=w.add('group');a.add('statictext',undefined,'A（切り替え前）');var da=a.add('dropdownlist',undefined,names);da.selection=0;
 var b=w.add('group');b.add('statictext',undefined,'B（切り替え後）');var db=b.add('dropdownlist',undefined,names);db.selection=0;
 w.add('statictext',undefined,'3Dレイヤー '+L.length+' 枚を作ります。枚数が多いと数分かかります。');
 var g=w.add('group');g.alignment='right';g.add('button',undefined,'キャンセル',{name:'cancel'});g.add('button',undefined,'作成',{name:'ok'});
 if(w.show()!==1)return null;
 return [da.selection.index?items[da.selection.index-1]:null,db.selection.index?items[db.selection.index-1]:null];
}
var src=pick();if(!src)return;
var T=d.total/d.fps,step=0;
app.beginUndoGroup('FacadeFlip 3D');
try{
 var folder=app.project.items.addFolder('FacadeFlip_'+d.name);
 function comp(n,w,h){var c=app.project.items.addComp(n,w,h,1,T,d.fps);c.parentFolder=folder;return c}
 function tr(l,n){return l.property('ADBE Transform Group').property(n)}
 function slot(n,item,color,start){ // 映像を入れるコンポ。中身を差し替えると全体に反映される
  var c=comp(n,d.W,d.H),l;
  if(item){l=c.layers.add(item);l.startTime=start;var k=Math.max(d.W/item.width,d.H/item.height)*100;tr(l,'ADBE Scale').setValue([k,k])}
  else{l=c.layers.addSolid(color,n+'_仮',d.W,d.H,1,T);var t=c.layers.addText(n);tr(t,'ADBE Position').setValue([d.W/2,d.H/2]);tr(t,'ADBE Scale').setValue([d.H/2.2,d.H/2.2])}
  return c;
 }
 step=1;
 var cA=slot('A_切り替え前',src[0],[0.79,0.34,0.18],0),cB=slot('B_切り替え後',src[1],[0.14,0.41,0.72],d.bStart/d.fps);
 var c3=comp('3D',d.CW,d.CH);try{c3.renderer='ADBE Advanced 3d'}catch(e){}
 c3.motionBlur=!!d.blur;c3.shutterAngle=180;c3.shutterPhase=-90;
 step=2;
 var solid=null,i,j,l,s,p,m,shape,times,v;
 function keys(prop,k){
  if(k.length===1){prop.setValue(k[0]);return}
  times=[];for(j=0;j<k[0].length;j++)times.push(k[0][j]/d.fps);prop.setValuesAtTimes(times,k[1]);
 }
 for(i=0;i<L.length;i++){
  s=L[i];
  if(s[0]===2){
   if(!solid){l=c3.layers.addSolid(d.side,'側面',d.sw,d.sh,1,T);solid=l.source;solid.parentFolder=folder}else l=c3.layers.add(solid);
  }else l=c3.layers.add(s[0]?cB:cA);
  l.name=(s[0]===2?'側面':s[0]?'B':'A')+' '+(i+1);l.threeDLayer=true;l.motionBlur=!!d.blur;
  shape=new Shape();shape.vertices=s[1];shape.closed=true;
  m=l.property('ADBE Mask Parade').addProperty('ADBE Mask Atom');m.property('ADBE Mask Shape').setValue(shape);
  tr(l,'ADBE Anchor Point').setValue([s[2][0],s[2][1],0]);keys(tr(l,'ADBE Position'),s[5]);keys(tr(l,'ADBE Orientation'),s[6]);
  if(s[7].length){ // 裏を向いているコマは隠す
   p=tr(l,'ADBE Opacity');times=[s[3]/d.fps];v=[100];for(j=0;j<s[7].length;j++){times.push(s[7][j][0]/d.fps,s[7][j][1]/d.fps);v.push(0,100)}
   p.setValuesAtTimes(times,v);for(j=1;j<=p.numKeys;j++)p.setInterpolationTypeAtKey(j,KeyframeInterpolationType.HOLD,KeyframeInterpolationType.HOLD);
  }
  l.inPoint=s[3]/d.fps;l.outPoint=Math.min(T,s[4]/d.fps);
 }
 step=3;
 var cam=c3.layers.addCamera('観客の視点',[d.CW/2,d.CH/2]);cam.autoOrient=AutoOrientType.NO_AUTO_ORIENT;
 cam.property('ADBE Camera Options Group').property('ADBE Camera Zoom').setValue(d.D);tr(cam,'ADBE Position').setValue([d.CW/2,d.CH/2,-d.D]);
 step=4;
 var out=comp('FacadeFlip_完成',d.W,d.H);out.bgColor=[0,0,0];out.motionBlur=!!d.blur;
 out.layers.addSolid([0,0,0],'黒',d.W,d.H,1,T).source.parentFolder=folder;
 l=out.layers.add(c3);tr(l,'ADBE Anchor Point').setValue([d.ox,d.oy]);tr(l,'ADBE Position').setValue([0,0]);l.inPoint=d.first/d.fps;l.outPoint=Math.min(T,(d.last+1)/d.fps);
 // 切り替えの前後は、分割していない映像をそのまま見せる
 if(d.first>0){l=out.layers.add(cA);l.outPoint=d.first/d.fps}
 if(d.last+1<d.total){l=out.layers.add(cB);l.inPoint=(d.last+1)/d.fps}
 step=5;
 var missing=[];
 function overlay(file,label,mode){
  var f=here?new File(here.fsName+'/'+file):null;if(!f||!f.exists){missing.push(file);return}
  var o=new ImportOptions(f),it=app.project.importFile(o);it.parentFolder=folder;var q=out.layers.add(it);q.name=label;if(mode)q.blendingMode=mode;
 }
 overlay('shade.mp4','影（乗算）',BlendingMode.MULTIPLY);
 overlay('light.mp4','光（加算）',BlendingMode.ADD);
 overlay('mask.png','建物の外を黒にする',null);
 out.openInViewer();
 alert('「FacadeFlip_完成」を作りました。\\n\\n映像の差し替え：「A_切り替え前」「B_切り替え後」のコンポの中身を入れ替えてください。'+(missing.length?'\\n\\n見つからなかったファイル：'+missing.join(', ')+'\\nZIPをすべて展開したフォルダの中で実行すると、自動で重なります。':''));
}catch(e){alert('作成中に止まりました（手順 '+step+' / 行 '+e.line+'）：\\n'+e.toString())}
finally{app.endUndoGroup()}
})();
`;
 // 日本語版・英語版のどちらでも文字化けしないように、ASCIIだけで書く
 return {text:text.replace(/[^\x00-\x7f]/g,c=>'\\u'+c.charCodeAt(0).toString(16).padStart(4,'0')),layers:layers.length};
}
