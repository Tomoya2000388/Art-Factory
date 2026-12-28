import {createLab,fmt} from '../No.0000_Home/studio/lab/lab.js?v=20261229-5';
import {MODELS,LOOKS,VARS} from './models.js?v=20261229-5';
import {createEngine} from './engine.js?v=20261229-5';
const custom=s=>s.model==='custom',gs=s=>s.model==='gs',shaded=s=>['relief','metal','solid'].includes(s.style);
export const lab=createLab({
 no:'0010',name:'Reaction Diffusion',file:'ReactionDiffusion',
 defaults:{look:'coral',model:'gs',a:.0545,b:.062,du:1,dv:.5,rate:1,iters:24,fText:MODELS.gs.f,gText:MODELS.gs.g,u0:1,v0:0,u1:.5,v1:.5,lo:.06,hi:.36,showWhat:'v',vary:'none',varyAmt:.5,varyShape:'',aniso:0,ang:0,wind:0,noise:0,boundary:'wrap',res:'540',
  init:'spots',seedCount:36,seedSize:1,seedShape:'ART',brush:.03,wallUse:'pass',style:'relief',level:0,contrast:1,relief:1,gloss:.6,light:130,lightSpin:0,front:0,lineW:1,height:.3,clearLow:false,colors:['#071018','#0E5E6F','#FF7A6B','#FFE6D5'],bloom:.35,cam:{yaw:.35,pitch:.75,dist:2.6}},
 looks:LOOKS,jitter:['style','aniso','ang','light','seedCount'],
 camera:s=>s.style==='solid',drag:s=>s.style==='solid'?'camera':'paint',
 maskHint:'黒い所を障害物にしたり、窓のふちから模様を生やしたりできます（「始まりの形」「建物と模様」）。',
 sections:[
  {title:'反応のしくみ',items:[
   {k:'model',label:'モデル',cols:2,reset:true,opts:Object.fromEntries(Object.entries(MODELS).map(([k,v])=>[k,v.label])),pick(m,lab){const d={gs:{a:.0545,b:.062,du:1,dv:.5,rate:1},fhn:{a:.03,b:.25,du:1,dv:0,rate:.7,init:'broken'},bru:{a:3,b:5.6,du:.12,dv:1,rate:.0025,init:'noise',iters:40},sch:{a:.1,b:.9,du:.025,dv:1,rate:.005,init:'noise',iters:40}}[m];if(d)lab.set(d)}},
   {k:'fText',text:true,vars:VARS,label:'uの反応 f =',show:custom,reset:true},{k:'gText',text:true,vars:VARS,label:'vの反応 g =',show:custom,reset:true},
   {note:'使える変数：u v a b x y t。関数：sin cos exp log sqrt abs tanh min max pow など。式は計算の記号としてだけ読み取り、プログラムとしては実行しません。',show:custom},
   {buttons:[['今のモデルの式を編集する',lab=>{const s=lab.state,m=MODELS[s.model];const rest=s.model==='gs'?[1,0]:s.model==='bru'?[s.a,s.b/s.a]:s.model==='sch'?[s.a+s.b,s.b/(s.a+s.b)**2]:[-.6,-.3];lab.set({model:'custom',fText:m.f,gText:m.g,u0:rest[0],v0:rest[1],u1:m.seed[0],v1:m.seed[1],lo:m.lo,hi:m.hi,showWhat:m.show});lab.restart()}]],show:s=>!custom(s)},
   {k:'a',label:'a（Gray-Scottでは供給 feed）',min:0,max:6,step:.0005,fmt:fmt.f4,show:s=>!gs(s)&&s.model!=='fhn'},
   {k:'b',label:'b（Gray-Scottでは除去 kill）',min:0,max:12,step:.0005,fmt:fmt.f4,show:s=>!gs(s)&&s.model!=='fhn'},
   {k:'rate',label:'反応の速さ（小さいほど模様が大きい）',min:.0005,max:1.5,step:.0005,fmt:fmt.f4},
   {k:'du',label:'uの拡散係数',min:0,max:1,step:.005,fmt:fmt.f3},{k:'dv',label:'vの拡散係数',min:0,max:1,step:.005,fmt:fmt.f3},
   {k:'iters',label:'1コマの計算回数（進む速さ）',min:1,max:60,step:1,fmt:v=>v+' 回'},
   {k:'u0',label:'uの初期値',min:-3,max:6,step:.05,fmt:fmt.f2,show:custom,reset:true},{k:'v0',label:'vの初期値',min:-3,max:6,step:.05,fmt:fmt.f2,show:custom,reset:true},{k:'u1',label:'種のu',min:-3,max:6,step:.05,fmt:fmt.f2,show:custom,reset:true},{k:'v1',label:'種のv',min:-3,max:6,step:.05,fmt:fmt.f2,show:custom,reset:true},
   {k:'showWhat',label:'絵にする濃度',cols:2,opts:{u:'u',v:'v'},show:custom},{k:'lo',label:'いちばん暗くなる濃度',min:-3,max:6,step:.02,fmt:fmt.f2,show:custom},{k:'hi',label:'いちばん明るくなる濃度',min:-3,max:8,step:.02,fmt:fmt.f2,show:custom}
  ]},
  {title:'始まりの形',items:[
   {k:'init',label:'種の置き方',cols:3,reset:true,opts:{center:'中央',spots:'散らす',grid:'格子',ring:'同心円',line:'線',bottom:'下から',noise:'一面',broken:'切れた波',shape:'文字・画像',edge:'窓のふち'}},
   {k:'seedCount',label:'種の数',min:1,max:200,step:1,show:s=>['spots','grid','ring','broken'].includes(s.init),reset:true},{k:'seedSize',label:'種の大きさ',min:.3,max:6,step:.1,fmt:fmt.x,show:s=>['center','spots','grid','bottom'].includes(s.init),reset:true},
   {k:'seedShape',shape:true,label:'種にする文字・画像',reset:true,show:s=>s.init==='shape',hint:'透過画像は不透明な部分、写真は明るい部分から模様が育ちます。'},
   {k:'brush',label:'筆の太さ（画面をなぞると種を足せます）',min:.005,max:.15,step:.005,fmt:fmt.f3,show:s=>s.style!=='solid'},{note:'Shiftまたは右ボタンを押しながらなぞると消せます。',show:s=>s.style!=='solid'}
  ]},
  {title:'場所による違い・流れ',items:[
   {k:'vary',label:'反応の条件を場所で変える',cols:3,opts:{none:'なし',left:'左右',up:'上下',center:'中心から',image:'画像で'}},{k:'varyAmt',label:'違いの大きさ',min:-1,max:1,step:.05,fmt:fmt.f2,show:s=>s.vary!=='none'},{k:'varyShape',shape:true,label:'条件にする画像',show:s=>s.vary==='image',hint:'明るい所と暗い所で、違う模様になります。'},
   {k:'aniso',label:'向きのそろい方',min:0,max:.95,step:.05,fmt:fmt.off(fmt.pct)},{k:'ang',label:'向き',min:0,max:180,step:1,fmt:fmt.deg,show:s=>s.aniso>0||s.wind>0},{k:'wind',label:'流れ',min:0,max:1,step:.02,fmt:fmt.off(fmt.pct)},{k:'noise',label:'ゆらぎ（ノイズ）',min:0,max:1,step:.02,fmt:fmt.off(fmt.pct)},
   {k:'boundary',label:'端の扱い',cols:2,reset:true,opts:{wrap:'反対側とつなぐ（周期）',wall:'壁で止める（零流束）'}},
   {k:'wallUse',label:'建物と模様（建物の画像を読み込んだとき）',cols:3,reset:true,opts:{pass:'重ねるだけ',avoid:'黒を障害物に',only:'黒の中だけ'}}
  ]},
  {title:'見え方',items:[
   {k:'style',label:'質感',cols:5,opts:{flat:'平面',relief:'浮き彫り',neon:'光の線',metal:'液体金属',solid:'立体'}},
   {k:'level',label:'明るさの基準',min:-.5,max:.5,step:.01,fmt:fmt.f2},{k:'contrast',label:'コントラスト',min:.3,max:3,step:.05,fmt:fmt.x},
   {k:'relief',label:'凹凸の強さ',min:0,max:3,step:.05,fmt:fmt.x,show:s=>['relief','metal'].includes(s.style)},{k:'height',label:'隆起の高さ',min:-.6,max:1,step:.02,fmt:fmt.f2,show:s=>s.style==='solid'},{k:'gloss',label:'つや',min:0,max:2,step:.05,fmt:fmt.f2,show:shaded},{k:'light',label:'光の向き',min:0,max:360,step:1,fmt:fmt.deg,show:shaded},{k:'lightSpin',label:'光の回転',min:0,max:5,step:.1,fmt:fmt.off(fmt.x),show:shaded},{k:'lineW',label:'線の太さ',min:.3,max:4,step:.1,fmt:fmt.x,show:s=>s.style==='neon'},
   {k:'front',label:'動いている所を光らせる',min:0,max:3,step:.05,fmt:fmt.off(fmt.f2)},{k:'clearLow',toggle:true,label:'薄い所を透明にする'},
   {k:'res',label:'模様の細かさ（計算の格子）',cols:4,reset:true,opts:{270:'大きい',360:'やや大',540:'標準',900:'細かい'}}
  ]},
  {title:'Gray-Scott・FitzHughの細かい調整',show:s=>gs(s)||s.model==='fhn',items:[{custom:fine}]}
 ],
 engine:createEngine
});
// a・bの使える範囲はモデルごとに大きく違うので、狭い範囲のモデルには専用のスライダーを出す
function fine(box,lab){
 const rows=[['a',{gs:['供給 feed',.005,.11,.0005],fhn:['回復の速さ',.002,.12,.001]}],['b',{gs:['除去 kill',.04,.07,.0002],fhn:['回復の強さ',0,1.5,.01]}]];
 for(const [k,by] of rows){const i=document.createElement('input'),l=document.createElement('label'),o=document.createElement('output'),t=document.createElement('span');i.type='range';i.setAttribute('aria-label',k);l.append(t,o);box.append(l,i);
  i.oninput=()=>lab.set({[k]:+i.value});
  const sync=()=>{const r=by[lab.state.model];if(!r)return;t.textContent=r[0];i.min=r[1];i.max=r[2];i.step=r[3];i.value=lab.state[k];o.textContent=lab.state[k].toFixed(4)};lab.onRefresh(sync)}
}
window.lab=lab;
