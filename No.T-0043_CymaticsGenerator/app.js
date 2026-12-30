import {createLab,fmt} from '../No.0000_Home/studio/lab/lab.js?v=20261231-10';
import {BANDS,bandOf,bandHz} from '../No.0000_Home/studio/lab/audio.js?v=20261229-6';
import {BODIES,DRIVE,LOOKS,modesOf,slots} from './modes.js?v=20261231-10';
import {createEngine} from './engine.js?v=20261231-10';
const three=s=>['surface','dots'].includes(s.view)||s.view==='sand'&&s.space,sand=s=>s.view==='sand',manual=s=>s.source==='modes',heard=s=>['music','mic'].includes(s.source),split=s=>['tile','window'].includes(s.area),hz=v=>Math.round(v)+' Hz';
let engine=null,drawSpec=null;
const slot=i=>[{k:'n'+i,label:`${i}つ目：横（円では、まわりの数）`,min:0,max:14,step:1,show:s=>manual(s)&&s.modes>=i},{k:'m'+i,label:`${i}つ目：縦（円では、輪の数）`,min:0,max:12,step:1,show:s=>manual(s)&&s.modes>=i&&s.body!=='water'},{k:'a'+i,label:`${i}つ目の強さ`,min:-1,max:1,step:.05,fmt:fmt.f2,show:s=>manual(s)&&s.modes>=i&&s.modes>1}];
export const lab=createLab({
 no:'T-0043',name:'Cymatics Generator',file:'Cymatics',usesBeat:true,
 rates:{spin:'rate',sweepSec:'period'},paint:false,
 defaults:{look:'sand',body:'plate',source:'freq',freq:620,width:.05,drive:'center',modes:2,...slots([5,3],[8,2,.5],[3,7,.4],[11,6,.3]),sign:'plus',fold:7,listen:'pitch',shift:1,sweep:'none',sweepTo:1500,sweepSec:8,sweepBeats:2,
  area:'square',tiles:4,margin:.06,spread:.6,rot:0,spin:0,amp:1,vib:.8,view:'sand',space:false,count:120000,power:1,agit:.5,band:.3,agility:1,back:.15,settle:0,grain:'light',size:1,alpha:.35,hop:.6,colorBy:'random',contours:1,lineW:1,relief:1,gloss:.8,light:120,height:.8,mesh:0,dotRows:110,colors:['#6B4312','#E0A63A','#FFF3CC'],bloom:.5,cam:{yaw:.5,pitch:.6,dist:3}},
 looks:LOOKS,jitter:['freq','drive','body'],camera:three,drag:s=>three(s)?'camera':'none',maskHint:'「板の置き方」で「窓ごと」を選ぶと、窓1つずつが別の板になり、それぞれの大きさで模様が出ます。',
 colorsLabel:'作品の配色（谷・弱い → 山・強い）',
 sections:[
  {title:'振動するもの',items:[
   {k:'body',label:'種類',cols:2,opts:BODIES,pick(b,lab){if(b==='drum'||b==='disc'){if(lab.state.area==='square')lab.set({area:'circle'})}else if(lab.state.area==='circle')lab.set({area:'square'})}},
   {k:'fold',label:'波の向きの数（模様の対称）',min:2,max:13,step:1,show:s=>s.body==='water'},
   {k:'source',label:'模様の決め方',cols:2,opts:{freq:'周波数で共鳴させる',modes:'形を直接選ぶ',music:'曲に合わせる',mic:'マイクに合わせる'}},
   {k:'freq',label:'周波数',min:60,max:2500,step:1,fmt:hz,show:s=>s.source==='freq'},
   {k:'width',label:'共鳴の広さ（広いほど多くの形が混ざる）',min:.01,max:.5,step:.01,fmt:fmt.f2,show:s=>!manual(s)&&!(heard(s)&&s.listen==='all')},
   {k:'drive',label:'揺らす場所',cols:3,opts:Object.fromEntries(Object.entries(DRIVE).map(([k,v])=>[k,v[0]])),show:s=>!manual(s)&&s.body!=='water'},{note:'揺らした場所が動かない形（そこが節になる形）は現れません。周波数は板の大きさや材質で変わるので、実物の値とは一致しません。',show:s=>!manual(s)&&s.body!=='water'},
   {k:'modes',label:'重ねる形の数',min:1,max:4,step:1,show:manual},{k:'sign',label:'縦横を入れ替えた形を',cols:2,opts:{plus:'足す',minus:'引く'},show:s=>manual(s)&&s.body==='plate'},...slot(1),...slot(2),...slot(3),...slot(4)
  ]},
  {title:'周波数の動き',show:s=>s.source==='freq',items:[
   {k:'sweep',label:'自動で変える',cols:3,opts:{none:'なし',up:'上がる',back:'往復',step:'段階で上げる',beat:'拍で変える'}},{k:'sweepTo',label:'変化先の周波数',min:60,max:2500,step:1,fmt:hz,show:s=>s.sweep!=='none'},{k:'sweepSec',label:'かける時間（段階では1段の時間）',min:.5,max:60,step:.5,fmt:fmt.sec,show:s=>['up','back','step'].includes(s.sweep)},{k:'sweepBeats',label:'何拍ごとに変えるか',min:1,max:16,step:1,show:s=>s.sweep==='beat'}
  ]},
  {title:'音の解析',show:heard,items:[
   {custom:micBox},{note:'曲は「自動変化・音楽連動」の「曲を選ぶ」で読み込みます。読み込むまでは、代わりの音で動かします。',show:s=>s.source==='music'},{custom:specBox},
   {k:'listen',label:'音の使い方',cols:2,opts:{pitch:'いちばん強い音',all:'すべての高さを混ぜる'}},{k:'shift',label:'音の高さの倍率',min:.25,max:4,step:.05,fmt:fmt.x,show:s=>s.listen==='pitch'}
  ]},
  {title:'板の置き方',items:[
   {k:'area',label:'場所',cols:3,reset:true,opts:{full:'画面全体',square:'正方形',circle:'円',tile:'並べる',window:'窓ごと'}},{note:'「建物の画像」を読み込むと、窓ごとに分かれます。',show:s=>s.area==='window'},
   {k:'tiles',label:'縦に並べる数',min:1,max:10,step:1,reset:true,show:s=>s.area==='tile'},{k:'spread',label:'板ごとの音の違い',min:0,max:2,step:.05,fmt:fmt.off(fmt.x),show:split},{k:'margin',label:'余白',min:0,max:.5,step:.01,fmt:fmt.pct,show:s=>['square','circle','tile'].includes(s.area)},
   {k:'rot',label:'模様の角度',min:0,max:360,step:1,fmt:fmt.deg,show:s=>['drum','disc','water'].includes(s.body)},{k:'spin',label:'模様の回転',min:-3,max:3,step:.05,fmt:fmt.off(fmt.x),show:s=>['drum','disc','water'].includes(s.body)}
  ]},
  {title:'見え方',items:[
   {k:'view',label:'表し方',cols:4,opts:{sand:'砂',lines:'節線',color:'色の面',relief:'浮き彫り',liquid:'水面',surface:'立体の面',dots:'光の粒'}},
   {k:'space',toggle:true,label:'立体で見る（砂が跳ねる）',show:sand},{k:'hop',label:'跳ねる高さ',min:0,max:3,step:.05,fmt:fmt.x,show:s=>sand(s)&&s.space},
   {k:'count',label:'砂の量',min:5000,max:400000,step:5000,fmt:fmt.int,reset:true,show:sand},{k:'power',label:'節線へ集まる力',min:0,max:4,step:.05,fmt:fmt.x,show:sand},{k:'band',label:'線の幅（摩擦）',min:0,max:1.5,step:.02,fmt:fmt.off(fmt.f2),show:sand},{k:'agit',label:'はじける強さ',min:0,max:3,step:.05,fmt:fmt.f2,show:sand},{k:'agility',label:'砂の動く速さ',min:.5,max:5,step:.5,fmt:fmt.x,show:sand},{k:'back',label:'砂をまき足す量',min:0,max:3,step:.05,fmt:fmt.off(fmt.f2),show:sand},
   {k:'grain',label:'砂の質感',cols:2,opts:{light:'光の粒',real:'砂つぶ'},show:sand},{k:'colorBy',label:'砂の色',cols:3,opts:{random:'1粒ずつ',still:'集まり具合',radius:'中心から'},show:sand},{k:'size',label:'粒の大きさ',min:.3,max:4,step:.05,fmt:fmt.x,show:s=>['sand','dots'].includes(s.view)},{k:'alpha',label:'粒の明るさ',min:.02,max:1,step:.01,fmt:fmt.pct,show:s=>s.view==='dots'||sand(s)&&s.grain==='light'},
   {k:'contours',label:'線の本数（1は節線だけ）',min:1,max:8,step:1,show:s=>s.view==='lines'},{k:'lineW',label:'線の太さ',min:.3,max:8,step:.1,fmt:fmt.x,show:s=>s.view==='lines'},
   {k:'vib',label:'揺れの速さ（0で止める）',min:0,max:4,step:.05,fmt:fmt.off(fmt.x),show:s=>!sand(s)},{k:'amp',label:'揺れの大きさ',min:.1,max:3,step:.05,fmt:fmt.x},{k:'relief',label:'凹凸の強さ',min:0,max:4,step:.05,fmt:fmt.x,show:s=>['relief','liquid'].includes(s.view)},{k:'height',label:'高さ',min:0,max:3,step:.05,fmt:fmt.x,show:s=>['surface','dots'].includes(s.view)},{k:'mesh',label:'網目の細かさ（0は面）',min:0,max:40,step:1,fmt:fmt.off(fmt.int,'面'),show:s=>s.view==='surface'},{k:'dotRows',label:'粒の列の数',min:20,max:260,step:2,show:s=>s.view==='dots'},
   {k:'gloss',label:'つや',min:0,max:3,step:.05,fmt:fmt.f2,show:s=>['relief','liquid','surface'].includes(s.view)},{k:'light',label:'光の向き',min:0,max:360,step:1,fmt:fmt.deg,show:s=>['relief','liquid','surface'].includes(s.view)}
  ]}
 ],
 engine:lab=>{const e=createEngine(lab);engine=e;e.after=(p,f)=>{if(f%4===0)drawSpec?.(p)};return e}
});
// マイクの音は端末の中だけで解析し、保存も送信もしない
async function openMic(){
 const stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false}}),ctx=new (window.AudioContext||window.webkitAudioContext)(),an=ctx.createAnalyser();an.fftSize=4096;an.smoothingTimeConstant=.6;ctx.createMediaStreamSource(stream).connect(an);
 const raw=new Float32Array(an.frequencyBinCount),bands=new Float32Array(BANDS);let top=1e-3,pitch=300;
 return {read(){an.getFloatFrequencyData(raw);bands.fill(0);let best=0,peak=0,sum=0;for(let i=1;i<raw.length;i++){const f=i*ctx.sampleRate/an.fftSize,a=Math.pow(10,Math.max(-120,raw[i])/20),b=bandOf(f);if(b>=0&&b<BANDS)bands[b]+=a*a;if(f>50&&f<4000){sum+=a*a;if(a>best){best=a;peak=f}}}const lv=Math.sqrt(sum);top=Math.max(lv,top*.998,.003);for(let i=0;i<BANDS;i++)bands[i]=Math.min(1.2,Math.sqrt(bands[i])/top);if(lv>top*.08&&peak)pitch+=(peak-pitch)*.35;return {bands,pitch,level:lv/top}},stop(){stream.getTracks().forEach(t=>t.stop());ctx.close()}};
}
function micBox(box,lab){
 const b=document.createElement('button'),g=document.createElement('div'),n=document.createElement('p');b.type='button';g.className='lab-grid';g.style.setProperty('--cols',1);n.className='af-note';n.textContent='マイクの音はこの端末の中だけで解析し、保存も送信もしません。マイクに合わせた動きは、毎回同じにはなりません。';g.append(b);box.append(g,n);
 const sync=()=>{b.textContent=engine?.mic?'マイクを止める':'マイクを使う';box.hidden=lab.state.source!=='mic'};lab.onRefresh(sync);
 b.onclick=async()=>{if(engine.mic){engine.mic.stop();engine.setMic(null);sync();return}try{engine.setMic(await openMic())}catch{lab.toast('マイクを使えませんでした。ブラウザの許可を確認してください')}sync()};
}
// 周波数ごとの強さと、揺れている形の固有周波数を並べて見せる
function specBox(box,lab){
 const c=document.createElement('canvas'),o=document.createElement('output'),r=document.createElement('div');c.width=600;c.height=150;c.style.cssText='width:100%;display:block;margin-top:8px;border-radius:6px;background:#0b0b0d';r.className='af-row';r.append('周波数の強さ',o);box.append(r,c);const g=c.getContext('2d'),x=f=>Math.log(f/40)/Math.log(200)*600;
 drawSpec=p=>{if(!heard(p)||!engine)return;const i=engine.info(),b=i.spec?.bands;g.clearRect(0,0,600,150);if(b)for(let k=0;k<BANDS;k++){const h=Math.min(1,b[k])*125;g.fillStyle='#4aa8ff';g.fillRect(k*12.5+1,130-h,10.5,h)}
  const all=modesOf(p.body,1);g.fillStyle='#ff4757';for(const m of i.modes||[]){const f=all.find(q=>q[0]===m[0]&&q[1]===m[1]&&q[2]===m[2])?.[3];if(f)g.fillRect(x(f)-1,132,3,14)}
  o.textContent=i.spec?`いちばん強い音 ${Math.round(i.spec.pitch)} Hz`:'音がありません'};
}
window.lab=lab;lab.engine=engine;
