import {createWorkbench,range,choice,palette,color,media,note,action,fmt,samplePicture} from '../../../Shared/studio/workbench.js?v=20261231-14';
import {createEngine} from './engine.js?v=20261231-14';
const kinds={image:'画像・動画',color:'色',none:'透明'};
createWorkbench({
 no:'T-0054',file:'InkDiffusionReveal',title:'Ink Diffusion Reveal',engine:createEngine,plays:{once:'切り替え',loop:'行き来するループ'},keep:['points','fit','rest'],vary:['place','count','flow','freq','rough','detail','fingers','band','curve','stagger','drip','rise'],
 defaults:{play:'once',inSec:4,holdSec:1,outSec:0,loopSec:10,rest:.15,fromKind:'image',toKind:'image',fromColor:'#F4EFE6',toColor:'#101014',fit:'cover',place:'random',count:5,points:[[.3,.45],[.7,.6]],stagger:.6,seed:3,
  flow:.8,freq:1.4,rough:.14,detail:4,fingers:.4,rise:0,drip:0,curve:1.4,soft:.004,grain:.2,ink:1,band:.16,colors:['#05070F','#12204A','#2C5AA8'],edgeDark:.4,relief:.5,refr:.6,lineGlow:0,lineColor:'#FFB347',steps:28,quality:'fine'},
 points:{points:{label:'インクを置いた場所',group:'インクが落ちる場所',min:0,max:24,step:.01,digits:3,when:s=>s.place==='click'}},
 sections:[
  ['切り替える絵',[choice('fromKind','前',kinds,3),{...media('before','前の画像・動画',{video:true,hint:'なにも読み込まないときは、見本の絵を使います。'}),sample:()=>samplePicture(2),when:s=>s.fromKind==='image'},{...color('fromColor','前の色'),when:s=>s.fromKind==='color'},
   choice('toKind','後',kinds,3),{...media('after','後の画像・動画',{video:true,hint:'なにも読み込まないときは、見本の絵を使います。'}),sample:()=>samplePicture(1),when:s=>s.toKind==='image'},{...color('toColor','後の色'),when:s=>s.toKind==='color'},choice('fit','絵の入れ方',{cover:'画面いっぱい',contain:'全体を見せる'},2),
   note('前か後を「透明」にすると、After Effectsで下に置いた映像が見えます。書き出しは透過PNG連番を使ってください。',s=>s.fromKind==='none'||s.toKind==='none')]],
  ['インクが落ちる場所',[choice('place','場所',{center:'中央',random:'ばらばら',around:'まわり',top:'上',bottom:'下',left:'左',right:'右',windows:'建物の窓',click:'自分で置く'},3),range('count','数',1,24,1,undefined,s=>['random','around','top','bottom','left','right'].includes(s.place)),range('stagger','落ちる時間のずれ',0,1,.05,fmt.or0(fmt.pct)),
   note('下の「仕上げ・背景」で建物の透過PNGを読み込むと、窓の中心からにじみます（多いときは24個まで）。',s=>s.place==='windows'),note('プレビューを押した所にインクが落ちます（24個まで）。',s=>s.place==='click'),{...action('置いた場所を消す',api=>api.set({points:[]})),when:s=>s.place==='click'}]],
  ['広がり方',[range('curve','広がる速さの変化',.3,4,.05,v=>v<.95?`はじめが速い ${v.toFixed(2)}`:v>1.05?`終わりが速い ${v.toFixed(2)}`:'一定'),range('flow','乱流の強さ',0,3,.05,fmt.or0(fmt.f2)),range('freq','渦の細かさ',.4,6,.1,fmt.f1),range('fingers','指のような広がり',0,2,.05,fmt.or0(fmt.f2)),range('rough','縁の乱れ',0,.6,.01,fmt.or0(fmt.f2)),range('detail','縁の細かさ',1,20,.5,fmt.f1),range('rise','上る・沈む',-2,2,.05,fmt.or0(fmt.sign)),range('drip','したたり',0,2,.05,fmt.or0(fmt.f2)),range('steps','渦の計算の細かさ',8,48,2)]],
  ['インクの見た目',[range('ink','インクの濃さ',0,1,.05,fmt.or0(fmt.pct)),note('濃さを0にすると、インクの色を見せずに、絵どうしが直接切り替わります。',s=>s.ink===0),range('band','インクの帯の幅',0,1,.01,fmt.f2,s=>s.ink>0),range('soft','縁のぼけ',0,.2,.002,fmt.or0(v=>v.toFixed(3))),range('grain','紙のざらつき',0,2,.05,fmt.or0(fmt.f2)),range('edgeDark','縁の濃いにじみ',0,1,.05,fmt.or0(fmt.pct)),range('relief','つや・盛り上がり',0,1,.05,fmt.or0(fmt.pct)),range('refr','縁の屈折',0,3,.05,fmt.or0(fmt.f2)),range('lineGlow','縁の光',0,2,.05,fmt.or0(fmt.f2)),{...color('lineColor','縁の光の色'),when:s=>s.lineGlow>0}]]],
 themes:[['藍',{colors:['#05070F','#12204A','#2C5AA8']}],['墨',{colors:['#050505','#1C1B1A','#4A4744']}],['朱',{colors:['#3A0508','#C2182B','#FF6B4A']}],['五彩',{colors:['#6A5CFF','#FF2E93','#FFB347','#38D9FF']}],['金',{colors:['#3A1D04','#B8741A','#FFE08A']}],['翡翠',{colors:['#02201C','#0F8F78','#A8F0C6']}]],
 colorItems:[palette('colors','インクの配色',6,s=>s.ink>0)],
 playItems:[range('inSec','前から後へ切り替わる時間',.5,20,.1,fmt.sec,s=>s.play==='once'),range('holdSec','見せる時間',0,20,.5,fmt.sec,s=>s.play==='once'),range('outSec','前へ戻る時間',0,20,.1,fmt.or0(fmt.sec),s=>s.play==='once'),range('loopSec','1周の長さ',2,30,1,fmt.sec,s=>s.play==='loop'),range('rest','止まって見せる割合',0,.7,.05,fmt.or0(fmt.pct),s=>s.play==='loop')],
 outputs:{reveal:['切り替えマット','後の絵が見える所が白、前の絵の所が黒です。After Effectsのルミナンスマットに使えます。'],ink:['インクだけ','背景を透明にして、インクの帯だけを出します。']},
 looks:{
  water:['水に落ちる藍',{}],
  sumi:['和紙に墨',{place:'random',count:3,colors:['#050505','#1C1B1A','#4A4744'],fromKind:'color',fromColor:'#F1EBDD',toKind:'color',toColor:'#0B0B0C',flow:.25,freq:2.4,rough:.22,detail:9,fingers:.6,grain:1.2,soft:.02,edgeDark:.8,relief:0,refr:0,band:.5,curve:.7}],
  milk:['五色の絵の具',{place:'random',count:7,colors:['#6A5CFF','#FF2E93','#FFB347','#38D9FF'],flow:1.7,freq:1.1,rough:.06,fingers:.2,band:.5,relief:.7,soft:.003,edgeDark:0,grain:0}],
  drip:['上から垂れる',{place:'top',count:8,drip:1.3,flow:.25,freq:2,rough:.04,fingers:.1,colors:['#3A0508','#C2182B','#FF6B4A'],band:.3,relief:.9,soft:.002,curve:1.6,stagger:.3,grain:0}],
  smoke:['煙のように上る',{place:'bottom',count:6,rise:.8,flow:2,freq:1.6,rough:.3,detail:3,soft:.1,ink:.85,band:.5,colors:['#1C1B1A','#5A5753','#C9C4BC'],edgeDark:0,relief:0,grain:0}],
  burn:['燃え広がる',{place:'around',count:7,flow:.2,rough:.35,detail:7,fingers:.5,ink:1,band:.06,colors:['#050302','#1A0C06','#3A1A0A'],lineGlow:1.2,lineColor:'#FF7A1A',soft:.002,relief:0,refr:.3,glow:.5}],
  gold:['金の縁取り',{place:'center',flow:1.2,freq:1.8,rough:.05,fingers:.6,band:.05,colors:['#3A1D04','#B8741A','#FFE08A'],relief:1,soft:.002,edgeDark:0,lineGlow:.15,lineColor:'#FFE08A',curve:1.6}],
  direct:['絵がにじみ合う',{ink:0,count:6,flow:1.3,rough:.25,soft:.05,refr:2,grain:.5}],
  reveal:['壁が染まる（透明から）',{fromKind:'none',place:'left',count:6,flow:1,rough:.15,colors:['#02201C','#0F8F78','#A8F0C6'],band:.3,relief:.4}]
 }
});
