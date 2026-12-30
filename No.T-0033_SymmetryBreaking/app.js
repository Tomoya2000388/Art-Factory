import {createLab,fmt} from '../No.0000_Home/studio/lab/lab.js?v=20261231-10';
import {createEngine} from './engine.js?v=20261231-10';
const blade=s=>s.model==='blade',ring=s=>s.model==='ring',line=s=>blade(s)||ring(s),area=s=>!line(s);
const LOOKS={
 turbine:['ねじれる花',{model:'blade',fold:12,perFold:2,rings:9,unit:'petal',couple:.7,colors:['#17408B','#E8E4D8','#E0452F']}],
 shatter:['ばらばらに倒れる',{model:'blade',fold:16,perFold:3,rings:14,unit:'plate',couple:.04,wid:.86,len:.95,lag:.6,twist:1.3,colors:['#0E5E6F','#FFE6D5','#FF7A6B']}],
 choose:['左と右に分かれる群れ',{model:'blade',fold:24,perFold:3,rings:20,unit:'leaf',couple:.45,lag:.3,perturb:3,colors:['#5B1AFF','#6CF6FF','#FF2E9A'],hue:1,bloom:.7,edge:.6}],
 alternate:['一つおきの秩序',{model:'blade',fold:8,perFold:4,rings:8,unit:'petal',couple:-.7,stagger:false,colors:['#6B4312','#FFF3CC','#E0A63A']}],
 needle:['針の海',{model:'blade',fold:36,perFold:3,rings:24,unit:'needle',couple:.55,len:1.6,lean:1,twist:.6,hole:.08,colors:['#02060F','#2FA8E0','#E8FBFF'],bloom:.6}],
 drop:['真円がゆがむ',{model:'ring',lobes:5,lines:70,lag:.5,couple:.6,colors:['#0A7D78','#52F2A0','#C78BFF']}],
 crown:['王冠',{model:'ring',lobes:7,lines:44,rise:.9,couple:.9,lineW:2.4,twist:1.4,edge:.6,cam:{yaw:0,pitch:-.9,dist:2.9},colors:['#7A1206','#FF5A1F','#FFE9A8']}],
 phase:['相転移',{model:'field',fold:12,waves:14,template:'petal',drive:.5,style:'relief',edge:.9,couple:-.6,colors:['#17408B','#0B0B16','#E0452F']}],
 domain:['大きな選択',{model:'field',fold:8,waves:10,template:'rings',drive:.2,style:'metal',edge:.6,couple:.2,colors:['#0B3C6F','#E8FBFF','#7A1206']}],
 crystal:['くずれる曼荼羅',{model:'wave',fold:12,waves:18,template:'wave',drive:.35,style:'relief',perturb:1,noise:1.2,colors:['#0A0703','#6B4312','#E0A63A','#FFF3CC']}],
 ripple:['波紋から迷路へ',{model:'wave',fold:8,waves:20,template:'rings',drive:.3,style:'neon',noise:1.2,colors:['#5B1AFF','#FF2E9A','#6CF6FF']}],
 seven:['七回対称の崩壊',{model:'wave',fold:7,waves:15,template:'wave',drive:.45,style:'metal',quad:.5,noise:1.2,colors:['#020910','#0A7D78','#52F2A0','#C78BFF']}]
};
export const lab=createLab({
 no:'T-0033',name:'Symmetry Breaking',file:'SymmetryBreaking',
 rates:{spin:'rate',courseSec:'period'},acts:true,
 defaults:{look:'turbine',model:'blade',course:'cycle',courseSec:16,muMin:-.5,muMax:1,rate:1,perturb:1,noise:.1,bias:0,couple:.7,lag:.35,drive:.3,shift:.4,quad:0,compete:1.6,fold:12,perFold:2,rings:9,stagger:true,unit:'petal',len:1.5,wid:1,twist:1.1,lean:.6,rise:.25,bend:.35,hole:.14,lines:60,lobes:5,lineW:1.8,waves:22,template:'wave',res:'540',style:'relief',relief:1,gloss:.6,edge:.25,hue:.85,disc:0,clearLow:false,spin:0,plot:false,
  colors:['#17408B','#E8E4D8','#E0452F'],bloom:.35,cam:{yaw:0,pitch:0,dist:2.7},fov:44},
 looks:LOOKS,jitter:['fold','couple','lag','twist','lean','unit','waves'],camera:line,drag:s=>line(s)?'camera':'paint',colorsLabel:'作品の配色（左 → 対称 → 右）',
 sections:[
  {title:'分岐のしくみ',items:[
   {k:'model',label:'モデル',cols:2,reset:true,opts:{blade:'要素の分岐（鏡映）',ring:'円の変形（回転）',field:'場の相転移',wave:'波模様の不安定化'}},
   {note:s=>({blade:'1枚ずつが dx/dt = μx − x³ + h に従います。μが負なら左右対称、正になると右か左を選びます。',ring:'真円が不安定になり、花びらの数の違う変形どうしが競い合います。',field:'μφ − φ³ と拡散の釣り合いで、場所ごとに2つの状態の片方が選ばれます。',wave:'決まった波長の模様だけが育つ方程式です。n回対称の型から始まり、μが上がると好む波長が短くなり、ゆらぎが育って崩れます。'})[s.model]},
   {k:'course',label:'μの動かし方',cols:3,opts:{cycle:'対称→破れ→再対称',ramp:'対称→破れ',hold:'ずっと破れた側'}},{k:'courseSec',label:'1周（変化）の時間',min:4,max:60,step:1,fmt:fmt.sec,show:s=>s.course!=='hold'},
   {k:'muMin',label:'μの始まり（負で対称が安定）',min:-2,max:0,step:.05,fmt:fmt.f2},{k:'muMax',label:'μの終わり（大きいほど強く破れる）',min:0,max:1.8,step:.05,fmt:fmt.f2},{k:'rate',label:'非対称化の進む速さ',min:.1,max:4,step:.05,fmt:fmt.x},
   {k:'perturb',label:'最初の微小なゆらぎ',min:0,max:10,step:.1,fmt:fmt.x,reset:true},{k:'noise',label:'続くゆらぎ',min:0,max:3,step:.05,fmt:fmt.off(fmt.f2)},{k:'bias',label:'左右の偏り h',min:-1,max:1,step:.02,fmt:fmt.f2},
   {k:'couple',label:'隣とのそろい方',min:-1,max:1,step:.02,fmt:v=>v<0?'逆向き '+v.toFixed(2):v.toFixed(2),show:s=>s.model!=='wave'},{k:'lag',label:'内から外への時間差',min:0,max:1,step:.05,fmt:fmt.off(fmt.pct),show:line},{k:'drive',label:'対称な型の強さ',min:0,max:1.5,step:.05,fmt:fmt.f2,show:area},{k:'shift',label:'波長の変化（崩れやすさ）',min:0,max:1.2,step:.05,fmt:fmt.pct,show:s=>s.model==='wave'},{k:'quad',label:'点と縞の偏り',min:-1,max:1,step:.05,fmt:fmt.f2,show:s=>s.model==='wave'},{k:'compete',label:'変形どうしの競争',min:1,max:3,step:.05,fmt:fmt.f2,show:ring},
   {buttons:[['今すぐゆらぎを与える',l=>l.act('kick')]]},{note:'画面をなぞると、その場所だけを押せます（Shiftで逆向き）。',show:area}]},
  {title:'秩序変数',items:[{custom:(b,l)=>{l.panelBox=b}},{k:'plot',toggle:true,label:'グラフを映像の中にも入れる'}]},
  {title:'形',items:[
   {k:'fold',label:'対称の回数（n回対称）',min:2,max:36,step:1,fmt:v=>v+' 回',reset:true,show:s=>!ring(s)},{k:'perFold',label:'1区画の枚数',min:1,max:6,step:1,reset:true,show:blade},{k:'rings',label:'輪の数',min:1,max:32,step:1,reset:true,show:blade},{k:'stagger',toggle:true,label:'輪ごとに互い違い',show:blade,reset:true},
   {k:'unit',label:'要素の形',cols:4,opts:{petal:'花びら',leaf:'葉',plate:'板',needle:'針'},show:blade},{k:'len',label:'長さ',min:.3,max:4,step:.05,fmt:fmt.x,show:blade},{k:'wid',label:'幅',min:.1,max:2,step:.05,fmt:fmt.x,show:blade},{k:'bend',label:'反り',min:-1.5,max:1.5,step:.05,fmt:fmt.f2,show:blade},
   {k:'lines',label:'円の数',min:3,max:140,step:1,reset:true,show:ring},{k:'lobes',label:'選ばれやすい花びらの数',min:2,max:9,step:.5,fmt:fmt.f1,show:ring},{k:'lineW',label:'線の太さ',min:.5,max:8,step:.1,fmt:fmt.f1,show:ring},
   {k:'twist',label:'ねじれ・変形の大きさ',min:0,max:3,step:.05,fmt:fmt.x,show:line},{k:'lean',label:'倒れ・ひねり',min:-2,max:2,step:.05,fmt:fmt.f2,show:line},{k:'rise',label:'高さ',min:-1.5,max:1.5,step:.05,fmt:fmt.f2,show:line},{k:'hole',label:'中心の穴',min:.02,max:.7,step:.01,fmt:fmt.pct,show:line},{k:'spin',label:'全体の回転',min:-3,max:3,step:.1,fmt:fmt.off(fmt.x),show:line},
   {k:'template',label:'対称な型',cols:3,reset:true,opts:{wave:'重ねた波',rings:'同心円',petal:'花'},show:area},{k:'waves',label:'模様の細かさ',min:6,max:60,step:1,show:area,reset:true},{k:'disc',label:'円形に切り抜く',min:0,max:1,step:.02,fmt:fmt.off(fmt.pct),show:area},{k:'res',label:'計算の細かさ',cols:3,reset:true,opts:{360:'軽い',540:'標準',810:'細かい'},show:area}]},
  {title:'見え方',items:[{k:'style',label:'質感',cols:4,opts:{flat:'平面',relief:'浮き彫り',neon:'光の線',metal:'液体金属'},show:area},{k:'relief',label:'凹凸',min:0,max:3,step:.05,fmt:fmt.x,show:area},{k:'gloss',label:'つや',min:0,max:2,step:.05,fmt:fmt.f2,show:s=>!ring(s)},{k:'edge',label:'縁・境目の光',min:0,max:3,step:.05,fmt:fmt.off(fmt.f2)},{k:'hue',label:'左右を色分けする',min:0,max:1,step:.05,fmt:fmt.pct,show:line},{k:'clearLow',toggle:true,label:'まだ決まっていない所を透明にする',show:area}]}
 ],
 engine:l=>{const e=createEngine(l);l.kick=e.kick;l.panel(l.panelBox);return e}
});
window.lab=lab;
