import {createLab,fmt} from '../No.0000_Home/studio/lab/lab.js?v=20261231-14';
import {RULES,PATTERNS,LOOKS,VARS,parseRule,parseRLE} from './rules.js?v=20261231-14';
import {createEngine} from './engine.js?v=20261231-14';
const is=(...m)=>s=>m.includes(s.model),solid=s=>['blocks','tower'].includes(s.style),smooth=s=>['relief','metal','neon','glow'].includes(s.style),labels=o=>Object.fromEntries(Object.entries(o).map(([k,v])=>[k,v[0]]));
let engine=null,show=null;
const FORMULAS=[['ライフゲーム','max(step(abs(n-3),0.5), c*step(abs(n-2),0.5))',{levels:2,radius:1,init:'random'}],['めぐる波','mod(m+a*0.1, 1)',{levels:0,radius:2,a:.35,init:'random'}],['増える市松','mod(n+c, 2)',{levels:2,radius:1,init:'symmetric',rate:12}],['連続の生命','c+0.12*(2*exp(-((m-a)/(b*0.2))^2)-1)',{levels:0,radius:5,a:.25,b:.3,init:'random',density:.5}]];
export const lab=createLab({
 no:'T-0039',name:'Cellular Automata',file:'CellularAutomata',usesBeat:true,
 still:true,tools:['pen','brush'],acts:true,
 defaults:{look:'life',model:'life',rule:'B3/S23',rule2:'B36/S23',split:'none',splitShape:'LIFE',hood:'moore',radius:13,states:3,threshold:3,bLo:.28,bHi:.38,sLo:.28,sHi:.48,mu:.15,sigma:.015,steps:10,rings:'one',evo:0,lineRule:30,lineDown:false,formula:FORMULAS[0][1],a:.3,b:.3,levels:2,
  init:'random',density:.3,copies:24,pattern:'glider',turn:true,rle:'bob$2bo$3o!',seedShape:'LIFE',pen:'free',brush:1,
  rate:12,ease:.25,beatStep:false,perBeat:2,mutate:0,disaster:0,disasterSize:.3,rescue:'sow',boundary:'wrap',wallUse:'pass',winCell:false,res:'90',
  style:'cells',cell:'round',gap:.16,trail:.5,trailLen:10,colorBy:'age',ageLen:25,relief:1,gloss:.6,light:130,lineW:1,height:.5,layers:48,layerH:1,colors:['#0B3C6F','#2FA8E0','#E8FBFF'],bloom:.5,cam:{yaw:.6,pitch:.5,dist:4}},
 looks:LOOKS,jitter:['density','cell','gap','trail','rate'],
 camera:solid,drag:s=>solid(s)?'camera':'paint',maskHint:'黒い所を障害物にする、窓のふちから増やす、窓1つを1マスとして点灯させる、などができます（「世界の決まり」「始まりの形」）。',
 colorsLabel:'作品の配色（若い・弱い → 長生き・強い）',
 sections:[
  {title:'更新の規則',items:[
   {k:'model',label:'種類',cols:2,reset:true,opts:{life:'生と死（B/S規則）',ltl:'広い近所を見る',lenia:'なめらかな生命（Lenia）',cyclic:'めぐる色',rps:'陣取り',line:'1行の規則',custom:'規則を自分で書く'},
    pick(m,lab){const d={life:{rule:'B3/S23',res:'90',init:'random',density:.3,rate:12,style:'cells',hood:'moore',colorBy:'age'},ltl:{radius:5,res:'270',init:'random',density:.5,rate:20,style:'glow',hood:'moore'},lenia:{mu:.15,sigma:.018,radius:12,rings:'edge',res:'270',init:'patches',copies:24,rate:30,style:'relief',colorBy:'value'},cyclic:{states:14,threshold:1,radius:1,hood:'neumann',res:'270',init:'random',rate:24,style:'cells',colorBy:'state',gap:0,cell:'square'},rps:{states:5,threshold:3,res:'180',init:'tribes',rate:30,style:'cells',colorBy:'state',gap:0,cell:'square',hood:'moore'},line:{lineRule:30,rescue:'none',res:'180',init:'pattern',rate:30,style:'cells',colorBy:'time'},custom:{radius:1,levels:2,init:'random',res:'135',style:'cells',colorBy:'age'}}[m];lab.set(d)}},
   {label:'有名な規則',buttons:Object.values(RULES).map(([t,r])=>[t,lab=>{lab.set({rule:r});lab.restart()}]),cols:3,show:is('life')},
   {k:'rule',text:true,check:parseRule,label:'規則（B 生まれる数 / S 生き残る数 / 状態の数）',show:is('life'),max:40},
   {note:'B3/S23は「周りに3つで生まれ、2つか3つで生き残る」という意味です。',show:is('life')},
   {k:'bLo',label:'生まれる割合（下限）',min:0,max:1,step:.01,fmt:fmt.pct,show:is('ltl')},{k:'bHi',label:'生まれる割合（上限）',min:0,max:1,step:.01,fmt:fmt.pct,show:is('ltl')},{k:'sLo',label:'生き残る割合（下限）',min:0,max:1,step:.01,fmt:fmt.pct,show:is('ltl')},{k:'sHi',label:'生き残る割合（上限）',min:0,max:1,step:.01,fmt:fmt.pct,show:is('ltl')},
   {k:'mu',label:'育つのにちょうどよい混み具合',min:.05,max:.4,step:.001,fmt:fmt.f3,show:is('lenia')},{k:'sigma',label:'許せる幅',min:.005,max:.08,step:.0005,fmt:fmt.f4,show:is('lenia')},{k:'steps',label:'時間の細かさ',min:2,max:30,step:1,show:is('lenia')},{k:'rings',label:'まわりの見え方',cols:3,opts:{one:'輪1つ',edge:'輪2つ',three:'輪3つ'},show:is('lenia')},
   {k:'evo',label:'進化（性質が受け継がれ、少しずつ変わる）',min:0,max:1,step:.05,fmt:fmt.off(fmt.pct),show:is('lenia')},
   {k:'states',label:'色（状態）の数',min:3,max:24,step:1,show:is('cyclic','rps'),reset:true},{k:'threshold',label:'塗り替わるのに必要な数',min:1,max:12,step:1,show:is('cyclic','rps')},
   {k:'lineRule',label:'規則の番号',min:0,max:255,step:1,show:is('line'),reset:true},{label:'有名な番号',buttons:[30,45,73,90,110,150].map(n=>[String(n),lab=>{lab.set({lineRule:n});lab.restart()}]),cols:6,show:is('line')},{k:'lineDown',toggle:true,label:'上から下へ流す',show:is('line'),reset:true},
   {k:'formula',text:true,vars:VARS,label:'次の値 =',show:is('custom'),reset:true},{note:'c：自分の値、n：まわり8つの合計、m：近所の平均、a・b：下の係数、x y：場所、t：秒。step(しきい値, 値)で条件を書けます。値は0〜1に収まります。式は計算の記号としてだけ読み取り、プログラムとしては実行しません。',show:is('custom')},
   {label:'式の見本',buttons:FORMULAS.map(([t,f,o])=>[t,lab=>{lab.set({formula:f,...o});lab.restart()}]),cols:2,show:is('custom')},
   {k:'a',label:'係数 a',min:0,max:1,step:.005,fmt:fmt.f3,show:is('custom')},{k:'b',label:'係数 b',min:0,max:1,step:.005,fmt:fmt.f3,show:is('custom')},{k:'levels',label:'値の段階（0は連続）',min:0,max:16,step:1,show:is('custom')},
   {k:'radius',label:'近所の広さ',min:1,max:18,step:1,fmt:v=>v+' セル',show:is('lenia','ltl','cyclic','custom')},{note:'広いほど計算が重くなります。録画は1コマずつ進むので、映像はコマ落ちしません。',show:is('lenia','ltl')},
   {k:'hood',label:'近所の形',cols:4,opts:{moore:'四角',neumann:'ひし形',circle:'丸',hex:'六角'},show:is('life','ltl','cyclic','rps')}
  ]},
  {title:'始まりの形',items:[
   {k:'init',label:'最初の置き方',cols:3,reset:true,opts:{random:'でたらめ',symmetric:'対称',patches:'かたまり',tribes:'領地',pattern:'図形',orbium:'生き物',shape:'文字・画像',edge:'窓のふち',rle:'描いた形'}},
   {k:'density',label:'多さ',min:.02,max:1,step:.01,fmt:fmt.pct,reset:true,show:s=>['random','symmetric','patches','shape','tribes'].includes(s.init)},
   {k:'pattern',label:'図形',cols:3,opts:labels(PATTERNS),reset:true,show:s=>s.init==='pattern'&&s.model!=='line'},{k:'copies',label:'数',min:1,max:80,step:1,reset:true,show:s=>['pattern','patches','orbium','tribes','rle'].includes(s.init)&&s.model!=='line'},{k:'turn',toggle:true,label:'向きをばらばらにする',reset:true,show:s=>['pattern','rle'].includes(s.init)},
   {k:'seedShape',shape:true,label:'始まりにする文字・画像',reset:true,show:s=>s.init==='shape'},
   {k:'rle',text:true,check:parseRLE,max:60000,label:'図形の文字列（RLE形式。貼り付けられます）',reset:true,show:s=>s.init==='rle'},
   {buttons:[['今の盤面を始まりとして覚える',lab=>{const r=engine.snapshot(lab.live);if(r.endsWith(' !')){lab.toast('生きたセルがありません');return}if(r.length>60000){lab.toast('セルが多すぎます。マス目を大きくしてください');return}lab.set({init:'rle',rle:r,copies:1});lab.toast('今の盤面を覚えました。「最初から」でここから始まります')}]],show:s=>s.model!=='line'}
  ]},
  {title:'盤面を描く',show:s=>!solid(s)&&s.model!=='line',items:[
   {note:'画面をなぞるとセルを置き、Shiftまたは右ボタンで消します。一時停止（P）中も編集できます。'},
   {k:'pen',label:'置くもの',cols:3,opts:{free:'ペン',...labels(PATTERNS)}},{k:'brush',label:'ペンの太さ',min:1,max:16,step:1,show:s=>s.pen==='free'},
   {buttons:[['1世代だけ進める',lab=>lab.act('advance')]]},{custom:meter}
  ]},
  {title:'世界の決まり',items:[
   {k:'rate',label:'進む速さ',min:.5,max:60,step:.5,fmt:v=>v+' 世代/秒',show:s=>!s.beatStep},{k:'ease',label:'世代の間のなめらかさ',min:.02,max:1,step:.02,fmt:fmt.pct,show:s=>s.rate<30&&!s.beatStep},{k:'beatStep',toggle:true,label:'拍に合わせて進める'},{k:'perBeat',label:'1拍に進む世代',min:1,max:8,step:1,show:s=>s.beatStep},
   {k:'mutate',label:'突然変異',min:0,max:1,step:.01,fmt:fmt.off(fmt.pct)},{k:'disaster',label:'絶滅の出来事（まとめて消える間隔）',min:0,max:20,step:.5,fmt:fmt.off(fmt.sec)},{k:'disasterSize',label:'消える範囲',min:.05,max:1.2,step:.05,fmt:fmt.f2,show:s=>s.disaster>0},
   {k:'rescue',label:'ほとんど絶滅したとき',cols:2,opts:{none:'そのまま',sow:'種をまき足す'}},
   {k:'split',label:'場所で規則を変える',cols:4,opts:{none:'なし',half:'左右',inside:'形の外だけ',outside:'形の中だけ'},show:is('life','ltl','lenia')},{k:'rule2',text:true,check:parseRule,max:40,label:'もう1つの規則（B/S は「何も生きられない」）',show:s=>s.split!=='none'&&s.model==='life'},{k:'splitShape',shape:true,label:'境目にする文字・画像',show:s=>['inside','outside'].includes(s.split)},
   {k:'boundary',label:'端の扱い',cols:2,opts:{wrap:'反対側とつなぐ',wall:'外は空き地'}},{k:'res',label:'マス目の細かさ（縦の数）',cols:4,reset:true,opts:{36:'36',54:'54',90:'90',135:'135',180:'180',270:'270',540:'540',720:'720'}},
   {k:'wallUse',label:'建物とセル',cols:3,reset:true,opts:{pass:'重ねるだけ',avoid:'黒を障害物に',only:'黒の中だけ'}},{k:'winCell',toggle:true,label:'窓1つを1マスとして点灯（建物の画像が必要）'}
  ]},
  {title:'見え方',items:[
   {k:'style',label:'質感',cols:4,reset:true,opts:{cells:'マス目',glow:'発光',relief:'浮き彫り',neon:'光の線',metal:'液体金属',blocks:'立体の街',tower:'時間の塔'}},
   {k:'cell',label:'マスの形',cols:5,opts:{square:'四角',round:'角丸',circle:'丸',ring:'輪',diamond:'ひし形'},show:s=>s.style==='cells'},{k:'gap',label:'すき間',min:0,max:.7,step:.01,fmt:fmt.off(fmt.pct),show:s=>s.style==='cells'||solid(s)},
   {k:'trail',label:'死んだ跡の残光',min:0,max:1,step:.05,fmt:fmt.off(fmt.pct),show:s=>s.style!=='tower'},{k:'trailLen',label:'残光の長さ',min:1,max:80,step:1,fmt:v=>v+' 世代',show:s=>s.trail>0&&s.style!=='tower'},
   {k:'colorBy',label:'色の決め方',cols:3,opts:{age:'年齢',state:'状態',tribe:'血筋',value:'濃さ',time:'高さ・時間'}},{k:'ageLen',label:'色が変わり切る年齢',min:2,max:200,step:1,fmt:v=>v+' 世代',show:s=>s.colorBy==='age'},
   {k:'relief',label:'凹凸の強さ',min:0,max:3,step:.05,fmt:fmt.x,show:s=>['relief','metal'].includes(s.style)},{k:'lineW',label:'線の太さ',min:.3,max:4,step:.1,fmt:fmt.x,show:s=>s.style==='neon'},{k:'height',label:'建物の高さ',min:.05,max:1.5,step:.05,fmt:fmt.f2,show:s=>s.style==='blocks'},{k:'layers',label:'積む世代の数',min:8,max:96,step:1,reset:true,show:s=>s.style==='tower'},{k:'layerH',label:'1段の厚み',min:.3,max:3,step:.05,fmt:fmt.x,show:s=>s.style==='tower'},
   {k:'gloss',label:'つや',min:0,max:2,step:.05,fmt:fmt.f2,show:s=>smooth(s)||solid(s)},{k:'light',label:'光の向き',min:0,max:360,step:1,fmt:fmt.deg,show:s=>['relief','metal'].includes(s.style)||solid(s)}
  ]}
 ],
 engine:lab=>{const e=createEngine(lab);engine=e;let last=-99;e.after=(p,f)=>{if(Math.abs(f-last)<30||lab.busy())return;last=f;show?.(e.gen,e.population())};return e}
});
function meter(box){const o=document.createElement('output'),d=document.createElement('div');d.className='af-row';d.append('世代 / 生きている割合',o);box.append(d);show=(g,n)=>o.textContent=`${g} / ${(n*100).toFixed(1)}%`}
window.lab=lab;lab.engine=engine;
