import {runWork,R,C,K,N,f,THREE,TAU,clamp,lerp,smooth} from './base/kit.js?v=20261231-12';
import {buildingGeometry,elasticMaterial} from './elastic.js?v=20261231-12';
import {analyzeSound} from './sound.js?v=20261231-12';
const T=(name,note,look,thumb=.5)=>({name,note,look,thumb}),SN=1024,EN=32;
const types={
 jelly:T('ゼリーのビル','拍に合わせて、建物がぷるぷると左右に揺れます。',{sway:1,squash:.35,drive:'beat',bpm:100},.09),
 twist:T('雑巾しぼり','建物がねじれて、弾むように戻ります。',{twist:1,drive:'env',cycles:1,bounce:3},.4),
 dance:T('踊るビル','拍ごとに縮んで伸び、腰を振って踊ります。',{squash:1,sway:.6,drive:'beat',bpm:120},.1),
 pull:T('つまんで引っ張る','壁の数か所が引っ張られ、離れると震えながら戻ります。',{pull:1,points:4,drive:'env',cycles:2,bounce:4},.2),
 ripple:T('衝撃の波紋','何かがぶつかったように、壁を波が広がります。',{ripple:1,points:5,cycles:2,drive:'env'},.12),
 puff:T('風船の壁','窓の区画が、風船のように膨らんではしぼみます。',{puff:1,drive:'beat',bpm:80,wall:'plain'},.13),
 flag:T('旗のようになびく','建物全体が、布のように波打ちます。',{wave:1,drive:'loop',cycles:2}),
 eq:T('音で伸びる建物','低い音から高い音までが、建物の高さになります。音楽を読み込めます。',{eq:1.2,drive:'beat',bpm:120,stress:.35,colors:['#31E1FF','#FF4FD8']},.03),
 melt:T('とろける建物','建物が溶けて垂れ、ぷるんと元の形に戻ります。',{melt:1,drive:'env',cycles:1,bounce:2,holdE:.5},.45),
 quake:T('揺れる階','階ごとにずれながら、激しく揺れます。',{shake:1,drive:'beat',bpm:60},.03)
};
const DR={env:'変形して弾んで戻る',beat:'拍に合わせる',audio:'音楽に合わせる',loop:'なめらかに往復'};
let sound=null,player=null,sounding=false,lastDraw=0;
const wave=(u,f,d)=>Math.exp(-u*d)*Math.sin(TAU*f*u);
// 合図の曲線。1本ぶんを先に作るので、場所ごとに遅らせて読める
// x: 伸び縮み y: 左右に交互 z: 0〜1の強さ w: 揺れの強さ
function signals(s){
 const S=new Float32Array(SN*4),E=new Float32Array(SN*EN*4),beats=Math.max(2,Math.round(s.dur*s.bpm/60/2)*2),bn=5.5-s.elastic*3.6,hash=(a,b)=>{const v=Math.sin(a*127.1+b*311.7+s.seed)*43758.5;return v-Math.floor(v)};
 if(s.drive==='audio'&&sound){
  // 音の強さに、ばねを引かせる
  const steps=4,dt=s.dur/SN/steps,at=(b,t)=>{const x=(t+s.start)*sound.fps,i=Math.floor(x);return lerp(b[i]||0,b[i+1]||0,x-i)},mean=(a,b)=>t=>{let v=0;for(let i=a;i<b;i++)v+=at(sound.bands[i],t);return v/(b-a)},low=mean(0,4),mid=mean(4,10),all=mean(0,16),w=TAU*(1.6+s.elastic*.6),c=w*(1.1-s.elastic*.85),sim=(fn,k=1)=>{let x=0,v=0;const o=new Float32Array(SN);for(let i=-SN/8|0;i<SN;i++)for(let j=0;j<steps;j++){const t=(i+j/steps)/SN*s.dur;v+=((fn(Math.max(-s.start,t))-x)*w*w*k-v*c)*dt;x+=v*dt;if(i>=0&&!j)o[i]=x}return o};
  let av=0;for(let i=0;i<200;i++)av+=low(i/200*s.dur)/200;const a=sim(low),b=sim(mid),z=sim(all);let sg=1,up=false;for(let i=0;i<SN;i++){const l=low(i/SN*s.dur);if(l>av*1.35&&!up){up=true;sg=-sg}if(l<av)up=false;const edge=smooth(0,.02,i/SN)*(1-smooth(.98,1,i/SN));S.set([(a[i]-av)*1.3*edge,(a[i]-av*.6)*Math.sin(i/SN*s.dur*TAU*.5)*1.6*edge,Math.max(0,z[i])*1.2*edge,Math.max(0,a[i])*edge],i*4)}
  for(let e=0;e<EN;e++){const p=e/(EN-1)*15,i0=Math.floor(p),fr=p-i0,o=sim(t=>lerp(at(sound.bands[i0],t),at(sound.bands[Math.min(15,i0+1)],t),fr),1.6);for(let i=0;i<SN;i++)E[(i*EN+e)*4]=o[i]*smooth(0,.02,i/SN)*(1-smooth(.98,1,i/SN))}
 }else for(let i=0;i<SN;i++){
  const p=i/SN;let v;if(s.drive==='loop'){const a=Math.sin(TAU*p*s.cycles);v=[a,a,.5-.5*Math.cos(TAU*p*s.cycles),Math.abs(a)]}
  else if(s.drive==='env'){const u=(p*s.cycles)%1,a=.42*(.4+s.holdE),up=smooth(.03,a,u);let e;if(u<a+s.holdE*.3)e=up;else{const k=(u-a-s.holdE*.3)/(1-a-s.holdE*.3);e=Math.exp(-k*bn)*Math.cos(TAU*s.bounce*k)*(1-smooth(.8,1,k))}const g=Math.floor(p*s.cycles)%2?-1:1;v=[-e,e*g,e,u<a?up*.3:Math.abs(e)]}
  else{const q=p*beats,u=q%1,g=Math.floor(q)%2?-1:1,a=wave(u,1.5,bn)*1.35*(1-smooth(.85,1,u));v=[-a,g*wave(u,1.25,bn*.8)*1.4*(1-smooth(.85,1,u)),Math.min(1,smooth(0,.12,u)*Math.exp(-Math.max(0,u-.12)*bn*.55)*1.05)*(1-smooth(.85,1,u))+.12*a,Math.exp(-u*3.2)*smooth(0,.05,u)*(1-smooth(.85,1,u))]}
  S.set(v,i*4);
  if(s.drive==='loop'||s.drive==='env')for(let e=0;e<EN;e++)E[(i*EN+e)*4]=Math.max(-.6,v[0]*.5+.4*Math.sin(e*.6+TAU*p*s.cycles*2)*Math.abs(v[2]));
  else{const q=p*beats;for(let e=0;e<EN;e++){let m=0;for(const [k,w] of [[1,1],[2,.6]]){const x=q*k,u=x%1,n=Math.floor(x)%(beats*k),b=Math.floor(e/2),amp=hash(b,n+k*31)*(k===1?(1-e/EN*.5):(.3+e/EN*.7));m+=w*amp*smooth(0,.1,u)*Math.exp(-u*2.6)*(1+.35*Math.sin(u*14)*s.elastic)*(1-smooth(.85,1,u))}E[(i*EN+e)*4]=m*1.15}}
 }
 return [S,E];
}
const tex=(w,h)=>{const t=new THREE.DataTexture(new Uint16Array(w*h*4),w,h,THREE.RGBAFormat,THREE.HalfFloatType);t.minFilter=t.magFilter=THREE.LinearFilter;t.keep=true;return t},put=(t,a)=>{for(let i=0;i<a.length;i++)t.image.data[i]=THREE.DataUtils.toHalfFloat(a[i]);t.needsUpdate=true};
runWork({no:'T-0046',slug:'ElasticArchitecture',title:'Elastic Architecture 弾む建物',types,defaults:{persp:.6,eyeY:.05,winGlow:.9,light:1.1,lightX:-.6,amb:.16,shadow:.9},colors:['#1F8BFF','#FF4FD8'],colorLabel:'ひずみの光の色（弱い→強い）',
 timeNote:'拍に合わせるときは、1本の長さにちょうど収まるように速さを微調整します。最後のコマは最初のコマにつながります。',
 sections:[
  {title:'動かし方',items:[
   C('drive','合図',DR,'beat',{cols:2,live:true}),R('bpm','テンポ',40,200,1,120,v=>v+' BPM',{live:true,rnd:[80,140],when:s=>s.drive==='beat'||(s.drive==='audio'&&!sound)}),R('start','曲の使い始め',0,300,.1,0,f.sec,{live:true,when:s=>s.drive==='audio'}),
   R('cycles','1本の中の回数',1,8,1,1,v=>v+' 回',{live:true,when:s=>s.drive==='env'||s.drive==='loop'}),R('holdE','引っ張っている時間',0,1,.02,.3,f.pct,{live:true,when:s=>s.drive==='env'}),R('bounce','戻るときの弾む回数',.5,8,.5,3,v=>v+' 回',{live:true,when:s=>s.drive==='env'}),
   R('elastic','ぷるぷる感',0,1.3,.02,.7,f.pct,{live:true,rnd:[.4,1.1]}),R('amt','全体の強さ',0,1.5,.02,1,f.pct,{live:true}),R('lag','揺れの伝わる遅れ',0,1,.02,.35,f.off(f.pct),{live:true})]},
  {title:'変形の種類（重ねられます）',items:[
   R('sway','左右に揺れる',-2,2,.05,0,f.off(f.pct),{live:true}),R('squash','つぶれて伸びる',-1.5,1.5,.05,0,f.off(f.pct),{live:true}),R('twist','ねじる',-3,3,.05,0,f.off(v=>f.deg(v*90)),{live:true}),R('twistN','ねじる節の数',1,5,1,1,f.int,{live:true,when:s=>s.twist!==0}),
   R('pull','引っ張る',-2,2,.05,0,f.off(f.pct),{live:true}),R('ripple','衝撃の波紋',0,2,.05,0,f.off(f.pct),{live:true}),R('points','引っ張る・ぶつかる場所の数',1,8,1,3,v=>v+' か所',{live:true,when:s=>s.pull!==0||s.ripple>0}),R('radius','引っ張る範囲',.1,1.5,.05,.42,v=>'壁の高さの '+f.pct(v),{live:true,when:s=>s.pull!==0}),
   R('puff','区画が膨らむ',-1.5,2,.05,0,f.off(f.pct),{live:true}),R('wave','波打つ',-2,2,.05,0,f.off(f.pct),{live:true}),R('eq','音の高さで伸びる',0,2,.05,0,f.off(f.pct),{live:true}),R('melt','溶ける',0,1.5,.05,0,f.off(f.pct),{live:true}),R('shake','階ごとに揺れる',0,2,.05,0,f.off(f.pct),{live:true})]},
  {title:'建物の形と表面',items:[
   R('thick','建物の奥行き',.02,1.2,.02,.35,v=>'壁の高さの '+f.pct(v)),R('reveal','窓の奥行き',0,.15,.005,.035,f.off(v=>f.pct(v))),C('behind','建物の後ろ',{black:'黒',room:'暗い壁',color:'光の色'},'black',{live:true}),
   R('stress','ひずみを光らせる',0,2,.05,0,f.off(f.pct),{live:true}),R('mesh','格子線',0,2,.05,0,f.off(f.pct),{live:true}),R('gridN','格子の細かさ',4,40,1,14,f.int,{live:true,when:s=>s.mesh>0})]}
 ],
 setup(a){
  const {$}=a,d=document.createElement('div');d.className='af-control';d.innerHTML='<div class="ff-grid" style="--cols:2;margin-top:0"><button type="button" id="snd-pick">音楽を読み込む</button><button type="button" id="snd-play">音を鳴らす</button></div><input id="snd-file" type="file" accept="audio/*,video/mp4" hidden><p id="snd-name" class="af-note">MP3・WAV・M4Aが使えます。書き出す動画に音は入りません。音楽ファイルは外部に送信しません。</p>';a.panel('音楽').append(d);
  const note=$('snd-name').textContent,off=a.unloadButton($('snd-name'),{keys:{drive:'beat'},value:'audio',also:['start','dur'],clear(){if(player){player.pause();URL.revokeObjectURL(player.src)}sound=player=null;sounding=false;a.sigKey='';$('snd-play').textContent='音を鳴らす';$('snd-play').setAttribute('aria-pressed','false');$('snd-name').textContent=note}});
  a.openSound=async x=>{if(a.locked())return;a.setBusy(true,'音楽を解析しています…');try{sound=await analyzeSound(x);if(player){player.pause();URL.revokeObjectURL(player.src)}player=new Audio(URL.createObjectURL(x));$('snd-name').textContent=`${sound.name}（${sound.duration.toFixed(1)}秒）`;a.sigKey='';off.remember();off.show();a.set({drive:'audio',start:0,dur:clamp(Math.round(sound.duration*2)/2,2,Math.min(60,Math.max(a.state.dur,20)))})}catch{a.toast('この音楽は読み込めませんでした')}a.setBusy(false)};
  $('snd-pick').onclick=()=>$('snd-file').click();$('snd-file').onchange=e=>{const x=e.target.files[0];e.target.value='';if(x)void a.openSound(x)};$('snd-play').onclick=()=>{if(!player){a.toast('先に音楽を読み込んでください');return}sounding=!sounding;$('snd-play').textContent=sounding?'音を止める':'音を鳴らす';$('snd-play').setAttribute('aria-pressed',String(sounding));if(!sounding)player.pause()};
  setInterval(()=>{if(player&&!player.paused&&(performance.now()-lastDraw>400||a.studio.active()))player.pause()},200);
 },
 drop(files,a){const x=files.find(q=>q.type.startsWith('audio/'));if(!x)return false;void a.openSound(x);return true},
 after(a){if(!player||!sounding||!a.playing||a.studio.active()||a.state.drive!=='audio')return;const now=performance.now(),moving=a.frame!==a.lastF;a.lastF=a.frame;if(!moving)return;lastDraw=now;const t=a.frame/30+a.state.start;if(t>=player.duration)return;if(Math.abs(player.currentTime-t)>.18)player.currentTime=t;if(player.paused)player.play().catch(()=>{})},
 build(c,s){
  const {wall,scene}=c,H=wall.h,r=c.rand,b=c.b,inside=(x,y)=>{const i=Math.round((x/c.U)+b.W/2),j=Math.round(b.H/2-y/c.U);return i>=0&&j>=0&&i<b.W&&j<b.H&&b.masks.outside[j*b.W+i]<128},[front,sides,rear,outer]=buildingGeometry(c,{depth:s.thick*H,reveal:s.reveal*H,inside});
  const sigT=tex(SN,1),eqT=tex(EN,SN);sigT.wrapS=eqT.wrapT=THREE.RepeatWrapping;const V=v=>({value:v}),cuts=(a,p,q,n)=>{let L=[p,...(a||[]).filter(v=>v>p+.1&&v<q-.1).sort((x,y)=>x-y),q];while(L.length>n){let k=1;for(let i=1;i<L.length-1;i++)if(L[i+1]-L[i-1]<L[k+1]-L[k-1])k=i;L.splice(k,1)}while(L.length<n)L.push(L.at(-1)+100);return L},U={sigT:V(sigT),eqT:V(eqT),P:V(0),amt:V(1),lag:V(0),uTwist:V(0),uSquash:V(0),uSway:V(0),uWave:V(0),uRip:V(0),uPuff:V(0),uEq:V(0),uMelt:V(0),uShake:V(0),rowY:V(cuts(c.rows,wall.y0,wall.y1,12)),colX:V(cuts(c.cols,wall.x0,wall.x1,24)),uDur:V(1),uTurnN:V(1),ripS:V(1),box:V(new THREE.Vector4(wall.cx,wall.y0,wall.w,H)),pt:V(Array.from({length:8},()=>new THREE.Vector4)),pv:V(Array.from({length:8},()=>new THREE.Vector3)),nPt:V(0),stress:V(0),mesh:V(0),gridN:V(10),k0:V(new THREE.Color),k1:V(new THREE.Color)};
  const wm=elasticMaterial(c.wallMaterial(),U),sm=elasticMaterial(new THREE.MeshStandardMaterial({color:s.wallColor,roughness:.9,side:THREE.DoubleSide}),U),dm=elasticMaterial(new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,side:THREE.DoubleSide}),U,true);wm.side=THREE.DoubleSide;
  for(const [g,m] of [[front,wm],[sides,sm],[rear,wm],[outer,wm]]){const o=new THREE.Mesh(g,m);o.frustumCulled=false;o.castShadow=o.receiveShadow=true;o.customDepthMaterial=dm;scene.add(o)}
  const bm=new THREE.MeshStandardMaterial({roughness:1}),room=new THREE.Mesh(new THREE.PlaneGeometry(c.w*3,40),bm);room.position.z=-H*Math.max(1,s.thick+.5);room.receiveShadow=true;scene.add(room);
  const spots=Array.from({length:8},(_,i)=>{const k=(i*.618+r()*.12)%1;return {x:wall.x0+wall.w*(.08+.84*k),y:wall.y0+H*(.25+.6*r()),k:r(),dx:(r()-.5)*1.1,dy:(r()-.2)*.8}});let key='',S=null;
  return {update(t){
   const k=JSON.stringify([s.drive,s.bpm,s.start,s.cycles,s.holdE,s.bounce,s.elastic,s.dur,s.seed,sound?.name]);if(k!==key){key=k;const [a,e]=signals(s);S=a;put(sigT,a);put(eqT,e)}
   U.P.value=t.p+.5/SN;U.amt.value=s.amt;U.lag.value=s.lag*1.1;U.uDur.value=s.dur;U.uTwist.value=s.twist;U.uTurnN.value=s.twistN;U.uSquash.value=s.squash;U.uSway.value=s.sway;U.uWave.value=s.wave;U.uRip.value=s.ripple;U.uPuff.value=s.puff;U.uEq.value=s.eq;U.uMelt.value=s.melt;U.uShake.value=s.shake;U.stress.value=s.stress;U.mesh.value=s.mesh;U.gridN.value=s.gridN;U.k0.value.copy(c.palette(0));U.k1.value.copy(c.ramp(1));U.nPt.value=s.pull||s.ripple?s.points:0;
   const read=(p,j)=>{const x=(((p%1)+1)%1)*SN,i=Math.floor(x);return lerp(S[i*4+j],S[(i+1)%SN*4+j],x-i)},hits=s.drive==='beat'||s.drive==='audio'?Math.max(1,Math.round(s.dur*s.bpm/60/4)):s.cycles;
   spots.forEach((q,i)=>{const off=s.pull&&s.drive==='env'?0:q.k*.12;const e=read(t.p-off*.5,2)*s.pull;U.pv.value[i].set(q.dx*e*.35,q.dy*e*.35,e*.95);const u=(((t.p*hits-i/Math.max(1,s.points)*.8)%1)+1)%1*(s.dur/hits);U.pt.value[i].set(q.x,q.y,s.radius*H,u<4?u*1.15:-1)});
   sm.color.set(s.wallColor).multiplyScalar(.85);room.visible=s.behind!=='black';if(s.behind==='room'){bm.color.set(s.wallColor).multiplyScalar(.12);bm.emissive.set(0)}else{bm.color.set(0);bm.emissive.copy(c.palette(0)).multiplyScalar(.7)}
  },dispose(){sigT.dispose();eqT.dispose()}};
 }});
