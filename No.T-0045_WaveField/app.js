import {createLab,fmt} from '../No.0000_Home/studio/lab/lab.js?v=20261231-10';
import {LOOKS} from './looks.js?v=20261231-10';
import {createEngine} from './engine.js?v=20261231-10';
const three=s=>['mesh','dots'].includes(s.view),points=s=>['line','ring','random'].includes(s.src),osc=s=>s.src!=='rain'&&s.src!=='none',has=s=>s.obst!=='none'||s.wallUse!=='pass',lit=s=>['liquid','mesh'].includes(s.view);
let engine=null;
export const lab=createLab({
 no:'T-0045',name:'Wave Field',file:'WaveField',usesBeat:true,
 rates:{pulseSec:'period'},still:s=>s.pen!=='wave',tools:['pen','penW','touch','dropSize'],acts:true,
 defaults:{look:'pair',src:'line',count:2,gap:.7,turn:90,srcX:0,srcY:0,ringR:.7,srcShape:'WAVE',phase:0,detune:0,power:1,mode:'steady',pulseSec:2.5,pulseBeats:2,waves:2,move:'none',moveR:.4,moveV:.5,drops:6,dropSize:.05,
  wave:.16,speedC:.8,damp:.1,bound:'absorb',res:'540',obst:'none',obstShape:'WAVE',obstX:0,obstSize:.4,slits:2,slitGap:.4,slitW:.09,pillars:6,kind:'hard',slow:.6,wallUse:'pass',wallShow:.3,wallColor:'#8A93A6',pen:'wave',penW:.05,touch:.8,
  view:'glow',gainV:1,trailE:1.2,relief:1,gloss:.8,light:120,lineW:1,height:1,mesh:30,dotRows:200,jit:.8,size:1,alpha:.35,colors:['#2FA8E0','#0B3C6F','#7A1206','#FF5A1F'],bloom:.5,cam:{yaw:.4,pitch:.55,dist:3}},
 looks:LOOKS,jitter:['wave','count','view'],camera:three,drag:s=>three(s)?'camera':'paint',maskHint:'「障害物」で黒い所を波が跳ね返る壁にしたり、「波を起こすもの」で窓のふちから波を出したりできます。',
 colorsLabel:'作品の配色（谷 → 山）',
 sections:[
  {title:'波を起こすもの',items:[
   {k:'src',label:'波源',cols:3,reset:true,opts:{line:'並んだ点',ring:'輪',random:'散らばる点',plane:'左からの平らな波',rain:'雨粒',shape:'文字・画像',window:'窓のふち',none:'なし（手で起こす）'}},{note:'「建物の画像」を読み込むと、窓のふちから波が出ます。',show:s=>s.src==='window'},
   {k:'srcShape',shape:true,label:'波を出す文字・画像',show:s=>s.src==='shape'},{k:'count',label:'波源の数',min:1,max:48,step:1,show:points},{k:'gap',label:'波源の間隔',min:.02,max:1.6,step:.005,fmt:fmt.f3,show:s=>s.src==='line'},{k:'ringR',label:'輪の大きさ',min:.05,max:1.2,step:.01,fmt:fmt.f2,show:s=>s.src==='ring'},{k:'turn',label:'並ぶ向き',min:0,max:360,step:1,fmt:fmt.deg,show:s=>['line','ring'].includes(s.src)},
   {k:'srcX',label:'左右の位置',min:-1.7,max:1.7,step:.01,fmt:fmt.f2,show:s=>['line','ring'].includes(s.src)},{k:'srcY',label:'上下の位置',min:-.95,max:.95,step:.01,fmt:fmt.f2,show:s=>['line','ring'].includes(s.src)},
   {k:'phase',label:'隣とのずれ（波の進む向きが変わります）',min:-180,max:180,step:1,fmt:fmt.deg,show:s=>points(s)&&s.count>1},{k:'detune',label:'高さのばらつき（うなり）',min:0,max:.5,step:.005,fmt:fmt.off(fmt.pct),show:s=>points(s)&&s.count>1},{k:'power',label:'波の強さ',min:.1,max:3,step:.05,fmt:fmt.x,show:osc},
   {k:'mode',label:'出し方',cols:3,opts:{steady:'続ける',pulse:'間をあける',beat:'拍に合わせる'},show:osc},{k:'pulseSec',label:'間隔',min:.3,max:10,step:.1,fmt:fmt.sec,show:s=>osc(s)&&s.mode==='pulse'},{k:'pulseBeats',label:'何拍ごとに出すか',min:1,max:16,step:1,show:s=>osc(s)&&s.mode==='beat'},{k:'waves',label:'1回に出す波の数',min:1,max:12,step:.5,show:s=>osc(s)&&s.mode!=='steady'},
   {k:'move',label:'波源の動き',cols:4,opts:{none:'なし',circle:'円',swing:'往復',drift:'ただよう'},show:points},{k:'moveR',label:'動く範囲',min:.05,max:1.2,step:.01,fmt:fmt.f2,show:s=>points(s)&&s.move!=='none'},{k:'moveV',label:'動く速さ（1で波と同じ速さ）',min:.05,max:3,step:.05,fmt:fmt.x,show:s=>points(s)&&s.move!=='none'},
   {k:'drops',label:'雨粒の量',min:.2,max:60,step:.2,fmt:v=>v.toFixed(1)+' 粒/秒',show:s=>s.src==='rain'},{k:'dropSize',label:'雨粒・指の大きさ',min:.02,max:.3,step:.005,fmt:fmt.f3,show:s=>s.src==='rain'||s.pen==='wave'}
  ]},
  {title:'波の性質',items:[
   {k:'wave',label:'波長',min:.05,max:1,step:.005,fmt:fmt.f3,show:osc},{k:'speedC',label:'伝わる速さ',min:.1,max:2,step:.05,fmt:fmt.f2},{k:'damp',label:'減衰',min:0,max:2,step:.01,fmt:fmt.off(fmt.f2)},
   {k:'bound',label:'画面の端',cols:3,reset:true,opts:{absorb:'通り抜ける',reflect:'跳ね返る',wrap:'反対側から出る'}},{k:'res',label:'計算の細かさ',cols:4,reset:true,opts:{270:'粗い',540:'標準',720:'細かい',1080:'最高'}},{note:'波長が短いときや、大きく映すときは細かくしてください。細かいほど重くなりますが、録画は1コマずつ進むのでコマ落ちしません。'}
  ]},
  {title:'障害物',items:[
   {k:'obst',label:'形',cols:3,opts:{none:'なし',slits:'すき間のある壁',disc:'円柱',pillars:'並ぶ柱',wedge:'くさび',lens:'レンズ',ellipse:'楕円の部屋',maze:'迷路',shape:'文字・画像'}},
   {k:'slits',label:'すき間の数',min:1,max:12,step:1,fixed:true,show:s=>s.obst==='slits'},{k:'slitGap',label:'すき間どうしの間隔',min:.05,max:1.2,step:.01,fmt:fmt.f2,fixed:true,show:s=>s.obst==='slits'},{k:'slitW',label:'すき間の幅',min:.02,max:.8,step:.01,fmt:fmt.f2,fixed:true,show:s=>s.obst==='slits'},{k:'pillars',label:'柱の細かさ',min:2,max:16,step:1,fixed:true,show:s=>s.obst==='pillars'},
   {k:'obstX',label:'左右の位置',min:-1.6,max:1.6,step:.01,fmt:fmt.f2,fixed:true,show:s=>['slits','disc','pillars','wedge','lens'].includes(s.obst)},{k:'obstSize',label:'大きさ',min:.05,max:.95,step:.01,fmt:fmt.f2,fixed:true,show:s=>['disc','pillars','wedge','lens','ellipse'].includes(s.obst)},{k:'obstShape',shape:true,label:'障害物にする文字・画像',show:s=>s.obst==='shape'},
   {k:'kind',label:'当たった波は',cols:2,opts:{hard:'跳ね返る（自由端）',fixed:'裏返って跳ね返る（固定端）',soak:'吸い込まれる',slow:'速さが変わる（屈折）'}},{k:'slow',label:'中での速さ',min:.2,max:1.8,step:.02,fmt:fmt.x,show:s=>s.kind==='slow'},
   {k:'wallUse',label:'建物の画像',cols:3,opts:{pass:'使わない',avoid:'黒を障害物に',only:'黒の中だけ'}},{k:'wallShow',label:'障害物の見え方',min:0,max:1,step:.02,fmt:fmt.off(fmt.pct,'見せない')},
   {k:'pen',label:'画面をなぞると',cols:3,opts:{wave:'波を起こす',draw:'障害物を描く',erase:'描いた所を消す'},show:s=>!three(s)},{k:'touch',label:'手で起こす波の強さ',min:.1,max:3,step:.05,fmt:fmt.x,show:s=>s.pen==='wave'&&!three(s)},{k:'penW',label:'ペンの太さ',min:.02,max:.4,step:.01,fmt:fmt.f2,show:s=>s.pen!=='wave'&&!three(s)},{buttons:[['描いた障害物をすべて消す',l=>l.act('clearPaint')]],show:s=>!three(s)}
  ]},
  {title:'見え方',items:[
   {k:'view',label:'表し方',cols:4,opts:{glow:'山と谷の光',color:'色の面',liquid:'水面',lines:'波の線',energy:'強さ（平均）',mesh:'立体の面・網',dots:'光の粒'}},{k:'gainV',label:'見え方の強さ',min:.1,max:6,step:.05,fmt:fmt.x},{k:'trailE',label:'平均する時間',min:.05,max:5,step:.05,fmt:fmt.sec,show:s=>s.view==='energy'},
   {k:'relief',label:'凹凸の強さ',min:0,max:4,step:.05,fmt:fmt.x,show:s=>s.view==='liquid'},{k:'lineW',label:'線の太さ',min:.3,max:6,step:.1,fmt:fmt.x,show:s=>s.view==='lines'},{k:'height',label:'波の高さ',min:0,max:4,step:.05,fmt:fmt.x,show:three},{k:'mesh',label:'網目の細かさ（0は面）',min:0,max:60,step:1,fmt:fmt.off(fmt.int,'面'),show:s=>s.view==='mesh'},
   {k:'dotRows',label:'粒の列の数',min:20,max:400,step:5,show:s=>s.view==='dots'},{k:'jit',label:'粒のばらつき',min:0,max:1,step:.05,fmt:fmt.off(fmt.pct),show:s=>s.view==='dots'},{k:'size',label:'粒の大きさ',min:.3,max:5,step:.05,fmt:fmt.x,show:s=>s.view==='dots'},{k:'alpha',label:'粒の明るさ',min:.02,max:1,step:.01,fmt:fmt.pct,show:s=>s.view==='dots'},
   {k:'gloss',label:'つや',min:0,max:3,step:.05,fmt:fmt.f2,show:lit},{k:'light',label:'光の向き',min:0,max:360,step:1,fmt:fmt.deg,show:lit}
  ]}
 ],
 colorItems:[{k:'wallColor',color:true,label:'障害物の色'}],
 engine:lab=>engine=createEngine(lab)
});
window.lab=lab;lab.engine=engine;
