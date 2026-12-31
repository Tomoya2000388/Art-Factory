import {createLab,fmt} from '../No.0000_Home/studio/lab/lab.js?v=20261231-12';
import {createEngine} from './engine.js?v=20261231-12';
const C=(...a)=>a;
const LOOKS={
 murmuration:['ムクドリの大群',{count:40000,shape:'bird',size:1,predators:1,flockPull:1,ali:1.1,coh:.8,sep:.9,colors:C('#0B1626','#2B4C74','#9CC6E8','#FFFFFF')}],
 sardine:['イワシの渦',{count:40000,shape:'fish',size:1.5,radius:.1,flockPull:1.4,orbit:.4,ali:1.6,coh:.6,wander:.35,predators:2,edge:'round',colorBy:'dir',colors:C('#04202E','#1B6E8C','#9FE6F2','#FFFFFF')}],
 light:['光の群れ',{count:60000,shape:'dot',size:1.1,alpha:.6,bloom:1.1,wander:.9,colorBy:'speed',colors:C('#5B1AFF','#FF2E9A','#6CF6FF')}],
 comet:['流れ星の群れ',{count:16000,shape:'streak',size:2.4,streak:2,ali:1.8,maxSpeed:1.3,minSpeed:.6,wander:.8,bloom:.9,colors:C('#7A1206','#FF5A1F','#FFE9A8')}],
 word:['文字に集まる',{count:40000,shape:'dot',size:1.1,alpha:.8,goalMode:'cycle',goalShape:'SWARM',goalSize:1.15,goalSec:12,wander:.8,bloom:.8,colorBy:'random',cam:{yaw:0,pitch:0,dist:3},colors:C('#2FA8E0','#6CF6FF','#E8FBFF')}],
 split:['分かれて、また集まる',{count:36000,shape:'plane',size:1.4,flocks:4,flockPull:2,mergeSec:14,spread:.62,colorBy:'flock',colors:C('#17408B','#E8E4D8','#E0452F','#FFB13B')}],
 pillar:['柱をよける群れ',{count:36000,shape:'fish',size:1.4,obsCount:4,obsSize:.26,edge:'wrap',ali:1.7,flockPull:0,wander:.35,start:'wide',colorBy:'dir',colors:C('#0E5E6F','#FF7A6B','#FFE6D5')}],
 silk:['絹の軌跡',{count:9000,shape:'dot',size:.7,trail:40,trailW:1.6,trailA:.1,wander:.9,ali:1.5,flockPull:1.2,bloom:.3,colors:C('#0A7D78','#52F2A0','#C78BFF')}],
 hunt:['逃げまどう',{count:50000,shape:'streak',size:1.8,streak:1.2,predators:4,predRange:.75,flee:1.8,predSpeed:1.6,maxSpeed:1.4,bloom:.7,colors:C('#4A4A4A','#FFFFFF')}],
 enter:['横から飛び込む',{count:36000,shape:'bird',size:1.1,start:'side',flockPull:1,orbit:.8,ali:1.4,minSpeed:.5,maxSpeed:1.2,colors:C('#6B4312','#E0A63A','#FFF3CC')}]
};
export const lab=createLab({
 no:'T-0010',name:'Swarm Dynamics',file:'SwarmDynamics',
 rates:{orbit:'rate',predSpeed:'rate',goalSec:'period',mergeSec:'period'},
 defaults:{look:'murmuration',count:40000,quality:'normal',radius:.1,sep:1,sepRange:.45,ali:1.2,coh:.8,minSpeed:.3,maxSpeed:.9,agile:4,wander:.6,start:'ball',edge:'turn',area:1,depth:.8,flocks:1,flockPull:1.2,orbit:1,spread:.5,mergeSec:0,predators:0,predRange:.55,predSpeed:1,flee:1,predShow:false,mouse:'camera',obsCount:0,obsSize:.25,obsMove:1,obsShow:true,wallAvoid:false,goalMode:'off',goalFrom:'shape',goalShape:'SWARM',goalSize:.9,goalPull:1,goalSec:12,
  shape:'bird',size:1,alpha:1,streak:1.5,colorBy:'speed',fog:.6,trail:0,trailW:1.5,trailA:.3,colors:['#0B1626','#2B4C74','#9CC6E8','#FFFFFF'],bloom:.25,cam:{yaw:.25,pitch:.12,dist:3.1},fov:42},
 looks:LOOKS,jitter:['sep','ali','coh','wander','radius','colorBy','maxSpeed'],
 drag:s=>s.mouse==='camera'?'camera':'paint',
 maskHint:'「黒い所をよける」をONにすると、窓や柱が群れの障害物になります。黒い所を群れの集まる形にもできます。',
 sections:[
  {title:'群れの規則',items:[
   {k:'count',label:'数',min:1000,max:200000,step:1000,fmt:v=>v.toLocaleString()+' 羽',reset:true,fixed:true},
   {k:'radius',label:'仲間が見える距離',min:.04,max:.3,step:.005,fmt:fmt.f3},{k:'sep',label:'分離（ぶつからない）',min:0,max:4,step:.05,fmt:fmt.x},{k:'sepRange',label:'分離が働く近さ',min:.1,max:1,step:.05,fmt:fmt.pct},{k:'ali',label:'整列（向きをそろえる）',min:0,max:4,step:.05,fmt:fmt.x},{k:'coh',label:'結合（仲間に寄る）',min:0,max:4,step:.05,fmt:fmt.x},
   {k:'minSpeed',label:'最低速度',min:0,max:1.5,step:.05,fmt:fmt.f2},{k:'maxSpeed',label:'最高速度',min:.1,max:3,step:.05,fmt:fmt.f2},{k:'agile',label:'曲がる力',min:.5,max:12,step:.1,fmt:fmt.f1},{k:'wander',label:'気流（うねり）',min:0,max:3,step:.05,fmt:fmt.off(fmt.f2)},
   {k:'quality',label:'1つの升で見る仲間の数',cols:3,opts:{fast:'4（軽い）',normal:'8',fine:'16（重い）'}}]},
  {title:'集合・分裂・旋回',items:[
   {k:'flocks',label:'群れの数',min:0,max:8,step:1,fmt:fmt.off(v=>v+' つ','目印なし')},{k:'flockPull',label:'目印へ引かれる力',min:0,max:4,step:.05,fmt:fmt.x},{k:'orbit',label:'目印が動く速さ',min:0,max:3,step:.05,fmt:fmt.off(fmt.x,'停止')},{k:'spread',label:'群れどうしの間隔',min:.1,max:.9,step:.02,fmt:fmt.pct,show:s=>s.flocks>1},{k:'mergeSec',label:'分裂 ⇄ 集合の周期',min:0,max:40,step:1,fmt:fmt.off(fmt.sec,'分かれたまま'),show:s=>s.flocks>1},
   {k:'start',label:'始まり方',cols:4,reset:true,opts:{ball:'かたまり',wide:'散らばる',side:'横から',point:'一点から'}},{k:'edge',label:'端の扱い',cols:3,reset:true,opts:{turn:'引き返す',round:'丸い水槽',wrap:'反対側へ'}},{k:'area',label:'動き回る広さ',min:.4,max:2.5,step:.05,fmt:fmt.x},{k:'depth',label:'奥行き',min:.05,max:2,step:.05,fmt:fmt.x}]},
  {title:'形への誘導',items:[
   {k:'goalMode',label:'形に集まる',cols:3,opts:{off:'なし',cycle:'集まる⇄散る',on:'集まり続ける'}},{k:'goalFrom',label:'集まる形',cols:2,opts:{shape:'文字・画像',window:'建物の黒い所'},show:s=>s.goalMode!=='off'},{k:'goalShape',shape:true,label:'文字・画像',show:s=>s.goalMode!=='off'&&s.goalFrom==='shape'},{k:'goalSize',label:'形の大きさ',min:.2,max:1.4,step:.02,fmt:fmt.x,show:s=>s.goalMode!=='off'&&s.goalFrom==='shape'},{k:'goalPull',label:'集まる強さ',min:.2,max:3,step:.05,fmt:fmt.x,show:s=>s.goalMode!=='off'},{k:'goalSec',label:'1周の時間',min:4,max:40,step:1,fmt:fmt.sec,show:s=>s.goalMode==='cycle'}]},
  {title:'捕食者・障害物',items:[
   {k:'predators',label:'捕食者の数',min:0,max:5,step:1,fmt:fmt.off(v=>v+' 体')},{k:'predRange',label:'逃げ始める距離',min:.1,max:1.5,step:.05,fmt:fmt.f2},{k:'flee',label:'逃げる強さ',min:0,max:4,step:.05,fmt:fmt.x},{k:'predSpeed',label:'捕食者の速さ',min:.1,max:4,step:.05,fmt:fmt.x},{k:'predShow',toggle:true,label:'捕食者を光らせる'},
   {k:'mouse',label:'画面のドラッグ',cols:2,opts:{camera:'カメラを回す',predator:'捕食者になる'}},
   {k:'obsCount',label:'丸い障害物の数',min:0,max:6,step:1,fmt:fmt.off(String)},{k:'obsSize',label:'障害物の大きさ',min:.05,max:.7,step:.01,fmt:fmt.f2,show:s=>s.obsCount>0},{k:'obsMove',label:'障害物の揺れ',min:0,max:4,step:.1,fmt:fmt.off(fmt.x),show:s=>s.obsCount>0},{k:'obsShow',toggle:true,label:'障害物を描く',show:s=>s.obsCount>0},{k:'wallAvoid',toggle:true,label:'建物の黒い所をよける'}]},
  {title:'見え方',items:[
   {k:'shape',label:'1羽の形',cols:5,opts:{bird:'鳥',fish:'魚',plane:'紙飛行機',dot:'光の粒',streak:'光の筋'}},{k:'size',label:'大きさ',min:0,max:6,step:.1,fmt:fmt.off(fmt.x,'描かない')},{k:'streak',label:'筋の長さ',min:.2,max:6,step:.1,fmt:fmt.x,show:s=>s.shape==='streak'},{k:'alpha',label:'濃さ',min:.05,max:1,step:.05,fmt:fmt.pct,show:s=>['dot','streak'].includes(s.shape)},{k:'colorBy',label:'色の付け方',cols:5,opts:{speed:'速さ',dir:'向き',density:'密集',flock:'群れ',random:'ばらばら'}},{k:'fog',label:'遠くを暗くする',min:0,max:3,step:.05,fmt:fmt.off(fmt.f2)},
   {k:'trail',label:'軌跡の長さ',min:0,max:60,step:2,fmt:fmt.off(v=>v+' コマ'),reset:true,fixed:true},{k:'trailW',label:'軌跡の太さ',min:.4,max:8,step:.1,fmt:fmt.f1,show:s=>s.trail>0},{k:'trailA',label:'軌跡の濃さ',min:.02,max:1,step:.02,fmt:fmt.pct,show:s=>s.trail>0},{note:'軌跡は数が多いほど短くなります（長さ×数に上限があるため）。',show:s=>s.trail>0}]}
 ],
 engine:createEngine
});
window.lab=lab;
