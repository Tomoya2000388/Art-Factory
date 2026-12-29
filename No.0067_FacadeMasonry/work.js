import {runWork,R,C,K,N,f,THREE,TAU,EASE,clamp,lerp,smooth} from '../No.0000_Home/studio/architecture/kit.js?v=20261229-1';
import {createStones,MATS} from './stones.js';
import {createBack,maskTexture} from './back.js';
const T=(name,group,note,look,thumb=.5)=>({name,group,note,look,thumb}),A='積まれる・育つ',B='波が伝わる',D='材質が変わる',G='幾何学模様';
const types={
 build:T('積み上がる石',A,'下の段から順に石が降りてきて、窓を避けながら壁になります。',{rule:'ashlar',enter:'drop',flow:'from',order:'bottom',stagger:3},.55),
 grow:T('窓から育つ石',A,'窓の縁から石が生まれ、壁全体へ増えていきます。',{rule:'ring',enter:'grow',flow:'from',order:'window',stagger:3,edgeMove:.8,behind:'black'},.42),
 gather:T('舞い集まる石',A,'散らばった石が飛んできて、元の壁に組み上がります。',{rule:'course',enter:'fly',flow:'from',order:'random',stagger:1.6,rings:1,behind:'light'},.4),
 collapse:T('崩れて積み直る',A,'石がばらばらと崩れ落ち、もう一度積み上がります。',{rule:'ashlar',enter:'fall',flow:'both',order:'top',stagger:2,behind:'light'},.27),
 push:T('壁から押し出る',A,'奥から石が1つずつ押し出されて、壁ができます。',{rule:'rubble',rings:1,ringH:.7,enter:'push',flow:'from',order:'center',stagger:2.5,matA:'dark',colA:'#5B626E',behind:'light'},.45),
 heave:T('石のうねり',B,'石の並びが、窓を中心に波のように盛り上がります。',{rule:'ring',wave:.55,tilt:.6,source:'window',waves:2,shape:'swell'},.3),
 breath:T('呼吸する壁',B,'乱石の壁が、ゆっくり息をするようにふくらみます。',{rule:'rubble',rings:1,ringH:.7,wave:.7,tilt:.35,source:'noise',waves:1,cycles:1,joint:.14,behind:'light',backPow:1.6},.25),
 domino:T('傾きの連鎖',B,'石が次々に傾いて、光と影の筋が壁を走ります。',{rule:'course',wave:.18,tilt:1.6,source:'x',waves:2,shape:'pulse',lightX:-.9,amb:.12},.3),
 spin:T('回る石',B,'石が1つずつその場で回り、回転が外へ広がります。',{rule:'hex',rings:0,spin:.5,wave:.35,source:'center',shape:'pulse',waves:1,tilt:.1,matA:'steel',colA:'#AEB8C4',env:1.1},.35),
 gild:T('金に変わる',D,'石灰岩が、窓から金へ変わっていきます。',{rule:'course',rings:3,change:'pass',matB:'gold',colB:'#E9B44C',order:'window',stagger:2.5,edgeMove:.6,env:1.2},.45),
 flip:T('裏返るれんが',D,'れんがが裏返り、違う材質の壁が現れます。',{rule:'course',change:'flip',matA:'brick',colA:'#A9492F',matB:'marble',colB:'#ECEAE6',order:'left',stagger:2.5},.27),
 lava:T('溶岩の脈',D,'石のひびに熱が走り、溶岩の壁になります。',{rule:'rubble',rings:0,change:'pass',matA:'dark',colA:'#4A4640',matB:'lava',colB:'#241815',order:'bottom',stagger:2,joint:.16,behind:'light',backPow:1.4,colors:['#FFC24D','#FF4A12'],edgeMove:.8},.5),
 fan:T('扇の青海波',G,'窓の輪郭から、うろこ形の石が重なるように広がります。',{rule:'scale',wave:.4,tilt:.5,source:'window',waves:3,size:.05,matA:'glass',colA:'#2C7FB8',env:1},.3),
 chevron:T('ぎざぎざの紋様',G,'窓を囲む山形の石が、外へ外へと脈打ちます。',{rule:'zigzag',wave:.5,source:'window',waves:3,shape:'pulse',matA:'marble',colA:'#ECEAE6',edgeRest:.35,behind:'light'},.3),
 mandala:T('曼荼羅の石組み',G,'1点を中心に石が円く並び、輪ごとに回りながら組み上がります。',{rule:'mandala',enter:'orbit',flow:'from',order:'point',stagger:2,rings:1,behind:'light'},.42),
 herring:T('矢筈の編み目',G,'斜めに組んだ石が、互い違いに起き上がります。',{rule:'herring',rings:1,ringH:.6,wave:.6,tilt:.9,source:'diag',waves:2,matA:'wood',colA:'#8A5A34'},.3),
 diamond:T('菱の宝石',G,'菱形の石が裏返りながら、光る石に変わります。',{rule:'diamond',rings:0,size:.07,change:'flip',matA:'dark',colA:'#2C2F36',matB:'light',colB:'#9FB6C8',order:'center',stagger:2.5,bevel:.16},.3)
};
const RULE={course:'段積み',ashlar:'切石（長さ不揃い）',ring:'窓に沿う輪',rubble:'乱石',hex:'六角',herring:'矢筈',diamond:'菱',mandala:'同心円',zigzag:'山形',scale:'うろこ'},NAMES=Object.fromEntries(Object.entries(MATS).map(([k,v])=>[k,v[0]]));
const L={live:true},has=(k,z=0)=>({live:true,when:s=>s[k]!==z}),adapt=s=>!['ring','zigzag','scale'].includes(s.rule);
runWork({no:'0067',slug:'FacadeMasonry',title:'Facade Masonry Engine 石積みエンジン',typeTitle:'石の動き',types,media:{A:'石に貼る映像',B:'石の後ろの映像'},hide:['wall','wallColor'],
 defaults:{persp:.75,eyeY:.05,lightX:-.6,lightY:.75,amb:.22,winGlow:.9,glow:.8,env:.6},colors:['#FFE2A8','#FF9A3C'],
 timeNote:'波は、最後のコマが最初のコマにつながる速さに自動でそろえます。',
 sections:[
  {title:'石の割り付け',items:[
   C('rule','並べ方',RULE,'course',{cols:2,rnd:true}),R('size','石の高さ',.025,.2,.0025,.055,v=>'壁の高さの '+(v*100).toFixed(1)+'%',{rnd:[.04,.08]}),C('fit','窓の間が狭いとき',{1:'石を小さくする',0:'大きさを変えない'},1,{cols:2,num:true}),R('ratio','石の長さ',.8,5,.1,2.1,v=>'高さの '+v.toFixed(1)+' 倍'),
   R('rings','窓を囲む石の列',0,6,1,2,v=>v?v+' 列':'なし',{when:adapt,note:'窓やアーチの形に沿って並ぶ石です。アーチの上は、放射状の迫石になります。'}),R('ringH','囲む石の厚み',.4,2.5,.05,1,f.pct),C('corner','角の回し方',{square:'四角く',round:'丸く'},'square',{cols:2,when:adapt}),
   C('drums','柱の石',{true:'輪切りに積む',false:'壁と同じ'},'true',{cols:2}),R('px','円の中心の左右',0,1,.01,.5,f.pct,{when:s=>s.rule==='mandala'}),R('py','円の中心の高さ',0,1,.01,0,f.pct,{when:s=>s.rule==='mandala'}),
   R('joint','継ぎ目の幅',0,.4,.01,.07,f.off(v=>'石の '+f.pct(v))),R('bevel','角の面取り',0,.3,.01,.08,f.off(v=>'石の '+f.pct(v))),R('deep','石の奥行き',.01,.4,.01,.09,v=>'壁の高さの '+f.pct(v)),R('minStone','小さな破片をまとめる',.02,.6,.02,.2,f.pct)]},
  {title:'現れ方',items:[
   C('enter','動き',{none:'なし',grow:'その場で育つ',drop:'上から降りる',push:'奥から出る',fly:'飛んでくる',fall:'崩れ落ちる',orbit:'回って集まる'},'none',L),C('flow','始まりと終わり',{from:'組み上がる',to:'ばらける',both:'ばらけて、戻る'},'from',{cols:3,...has('enter','none')}),
   R('hold','完成して止まる時間',0,.7,.01,.2,f.off(f.pct),{live:true,when:s=>s.enter!=='none'||s.change!=='none'}),C('order','順番',{bottom:'下から',top:'上から',window:'窓から',left:'左から',center:'中央から',point:'円の中心から',random:'ばらばら'},'bottom',{live:true,when:s=>s.enter!=='none'||s.change!=='none'}),R('stagger','順番のずれ',0,6,.1,2,f.off(f.n1),{live:true,when:s=>s.enter!=='none'||s.change!=='none'}),
   C('ease','動き方',{out:'すっと止まる',soft:'なめらか',back:'行き過ぎて戻る',bounce:'弾む'},'out',{cols:4,...has('enter','none')}),R('chaos','散らばる幅',0,2,.05,1,f.pct,has('enter','none'))]},
  {title:'波',items:[
   R('wave','盛り上がり',0,2,.05,0,f.off(f.pct),L),R('tilt','傾き',0,2,.05,0,f.off(f.pct),L),R('spin','その場の回転',-1,1,.05,0,f.off(v=>f.deg(v*360)),L),C('source','波の出どころ',{window:'窓',center:'中央',x:'左から右',y:'下から上',diag:'斜め',noise:'まだら'},'window',L),
   C('shape','波の形',{swell:'うねり',pulse:'走る帯'},'swell',{cols:2,...L}),R('waves','波の数',1,8,1,2,f.int,L),R('cycles','1本の中で進む回数',1,12,1,3,v=>v+' 回',L),C('beat','速さ',{off:'回数で決める',on:'テンポに合わせる'},'off',{cols:2,...L}),R('bpm','テンポ',40,200,1,100,v=>v+' BPM',{live:true,when:s=>s.beat==='on'&&s.timeBy!=='bpm'})]},
  {title:'材質',items:[
   C('matA','材質',NAMES,'stone',L),K('colA','色','#CFC3AE'),C('change','変化',{none:'変えない',pass:'変わって、戻る',once:'変わったまま',flip:'裏返って変わる'},'none',{cols:2,...L}),C('matB','変化した後の材質',NAMES,'gold',has('change','none')),K('colB','変化した後の色','#E9B44C',{when:s=>s.change!=='none'}),
   R('edgeMove','動いている石の光',0,3,.05,.3,f.off(f.pct),L),R('edgeRest','面取りの光',0,2,.05,0,f.off(f.pct),L)]},
  {title:'石の後ろ',items:[C('behind','後ろに見えるもの',{black:'黒',light:'光',frame:'光る骨組み',media:'読み込んだ映像'},'black',{cols:4,...L}),R('backPow','後ろの明るさ',0,3,.05,1,f.off(f.pct),has('behind','black')),R('glassZ','窓の奥行き',0,.3,.01,.05,f.off(f.pct),L)]}
 ],
 live:['colA','colB'],
 setup(a){
  // 材質を選んだら、その材質らしい色にする
  for(const [m,k] of [['matA','colA'],['matB','colB']])a.$('c-'+m).addEventListener('click',e=>{const v=e.target.closest('button')?.dataset.value;if(v&&a.state[m]===v)a.apply({...a.state,[k]:MATS[v][1].c})});
 },
 build(c,s){
  const {wall:w}=c,O=createStones(c,{...s,drums:s.drums==='true'}),{stones,U}=O,H=w.h,Wd=w.w,half=Math.hypot(Wd,H)/2;
  // 窓。壁の絵から窓の部分だけを抜き、奥に置く
  const gm=c.wallMaterial(),mask=maskTexture(c),glass=new THREE.Mesh(c.sheet(-c.w/2,-5,c.w/2,5),gm);gm.onBeforeCompile=o=>{o.uniforms.mask={value:mask};o.vertexShader='varying vec2 vM;\n'+o.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\nvM=uv;');o.fragmentShader='uniform sampler2D mask;varying vec2 vM;\n'+o.fragmentShader.replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\nif(texture2D(mask,vec2(vM.x,1.-vM.y)).g<.02)discard;')};gm.customProgramCacheKey=()=>'stoneGlass';glass.receiveShadow=true;c.scene.add(glass);
  const back=createBack(c,c.rows||[],c.cols||[]);back.mesh.position.z=-s.deep*H-.02;
  const nz=(x,y)=>(Math.sin(x*1.7+s.seed)+Math.sin(y*2.3+x*.6+s.seed*.7)+Math.sin((x-y)*1.1+3))/6+.5;
  const ordOf=(q,o)=>{const u=(q.X-w.x0)/Wd,v=(q.Y-w.y0)/H;return clamp(o==='bottom'?v*.94+q.r[1]*.06:o==='top'?1-v*.94-q.r[1]*.06:o==='window'?q.far*.94+q.r[1]*.06:o==='left'?u*.96+q.r[1]*.04:o==='center'?Math.hypot(q.X-w.cx,q.Y-w.cy)/half:o==='point'?Math.hypot(q.X-lerp(w.x0,w.x1,s.px),q.Y-lerp(w.y0,w.y1,s.py))/Math.hypot(Wd*Math.max(s.px,1-s.px),H*Math.max(s.py,1-s.py)):q.r[1])};
  const srcOf=(q,o)=>o==='window'?q.far*1.2:o==='center'?Math.hypot(q.X-w.cx,q.Y-w.cy)/half:o==='x'?(q.X-w.x0)/Wd:o==='y'?(q.Y-w.y0)/H:o==='diag'?((q.X-w.x0)+(q.Y-w.y0))/(Wd+H):nz(q.X,q.Y);
  let key='';const wm=[...c.regions].filter(r=>r.on!==false&&(r.type==='window'||r.type==='door'));
  const nearWin=q=>{let b=null,d=1e9;for(const r of wm){const e=Math.hypot(q.X-clamp(q.X,r.x0,r.x1),q.Y-clamp(q.Y,r.y0,r.y1));if(e<d){d=e;b=r}}return b?[clamp(q.X,b.x0,b.x1),clamp(q.Y,b.y0,b.y1)]:[w.cx,w.cy]};
  // t: 0=ばらばら 1=完成
  const span=(p,o)=>{const h=s.hold;if(o==='both'||o==='pass'||o==='flip'){const m=(1-h)/2;return p<h/2?0:p<h/2+m*.96?(p-h/2)/(m*.96):p<h/2+m*1.04+0?1:1-clamp((p-h/2-m*1.04)/(m*.96-h/2+h/2))}return clamp(p/(1-h))};
  return {update(t,now){s=now||s;
   const k2=[s.order,s.source,s.px,s.py].join();if(k2!==key){key=k2;for(const q of stones){q.o=ordOf(q,s.order);q.s=srcOf(q,s.source);const n=s.source==='window'?nearWin(q):s.source==='center'?[w.cx,w.cy]:null,dx=n?q.X-n[0]:s.source==='y'?0:1,dy=n?q.Y-n[1]:s.source==='x'?0:1,l=Math.hypot(dx,dy)||1;q.dx=s.source==='noise'?Math.cos(q.r[2]*TAU):dx/l;q.dy=s.source==='noise'?Math.sin(q.r[2]*TAU):dy/l}}
   const cyc=s.beat==='on'?Math.max(1,Math.round(t.dur*(s.timeBy==='bpm'?s.tbpm:s.bpm)/60)):s.cycles,En=s.enter!=='none',Ch=s.change!=='none',q0=En?s.flow==='both'?1-span(t.p,'both'):s.flow==='to'?1-span(t.p,''):span(t.p,''):1,m0=Ch?span(t.p,s.change):0,S=O.size,e0=EASE[s.ease],amp=s.wave*S*1.5,local=(q,o)=>clamp(q*(1+s.stagger)-o*s.stagger);
   for(const q of stones){
    let x=q.X,y=q.Y,z=0,rx=0,ry=0,rz=0,sc=1,glow=0,mix=0;
    if(s.wave||s.tilt||s.spin){const a=(q.s*s.waves-t.p*cyc)*TAU,ph=((q.s*s.waves-t.p*cyc)%1+1)%1,pul=Math.exp(-((ph-.5)**2)*42),v=s.shape==='pulse'?pul:.5+.5*Math.sin(a),dv=s.shape==='pulse'?-(ph-.5)*13*pul:Math.cos(a);z+=v*amp;ry-=q.dx*dv*s.tilt*.5;rx+=q.dy*dv*s.tilt*.5;if(s.spin){const u=smooth(.25,.75,ph);rz+=(s.shape==='pulse'?u*TAU*Math.sign(s.spin)*Math.max(1,Math.round(Math.abs(s.spin)*2))*.5*2:Math.sin(a)*s.spin*Math.PI);if(s.shape==='pulse')z+=0}glow+=(s.shape==='pulse'?pul:v*v*.5)*s.edgeMove}
    if(Ch){const r=local(m0,q.o);if(s.change==='flip'){const a=r*Math.PI,over=a>Math.PI/2;mix=over?1:0;ry+=over?a-Math.PI:a;z+=Math.sin(a)*q.size*.65}else mix=smooth(.25,.75,r);glow+=4*r*(1-r)*s.edgeMove*1.5}
    if(En){const r=local(q0,q.o),i=1-r;
     if(i>0){glow+=4*r*i*s.edgeMove;const a=q.r[2]*TAU,ch=s.chaos;
      if(s.enter==='grow'){sc=Math.max(0,e0(r));z-=i*S*.4}
      else if(s.enter==='push'){z-=(1-e0(r))*(s.deep*H+S*2)*1.2}
      else if(s.enter==='drop'){const k=1-e0(r);y+=k*H*.7;z+=k*S*(1.5+2*ch)+Math.sin(r*Math.PI)*S*.6;rz+=k*(q.r[3]-.5)*ch;rx+=k*(q.r[4]-.5)*ch;sc=smooth(0,.12,r)}
      else if(s.enter==='fly'){const k=1-e0(r);x+=Math.cos(a)*k*H*(.4+q.r[3])*ch;y+=Math.sin(a)*k*H*(.3+.7*q.r[4])*ch;z+=k*H*(.25+q.r[3]*.9)*ch;rx+=k*(q.r[2]-.5)*9*ch;ry+=k*(q.r[3]-.5)*9*ch;rz+=k*(q.r[4]-.5)*6*ch;sc=smooth(0,.25,r)}
      else if(s.enter==='fall'){y-=i*i*H*1.6;z+=Math.sin(Math.min(1,i*1.6)*Math.PI/2)*S*(1+4*q.r[3]*ch);x+=(q.r[2]-.5)*i*S*4*ch;rx+=i*i*(1+q.r[3]*4)*ch;rz+=i*(q.r[4]-.5)*3*ch}
      else if(s.enter==='orbit'){const k=1-e0(r),cx=lerp(w.x0,w.x1,s.px),cy=lerp(w.y0,w.y1,s.py),an=k*2.4*(q.o*8%2<1?1:-1)*ch,d=1+k*.5,ax=x-cx,ay=y-cy;x=cx+(ax*Math.cos(an)-ay*Math.sin(an))*d;y=cy+(ax*Math.sin(an)+ay*Math.cos(an))*d;rz+=an;z+=k*S*4;sc=smooth(0,.3,r)}
      if(r<=0&&s.enter!=='push')sc=0}}
    O.put(q,x,y,z,rx,ry,rz,sc,glow,mix)}
   O.flush();const film=c.clipTexture('A');if(film){c.fitClip(film,'A');U.film.value=film;U.rep.value.set(film.repeat.x,film.repeat.y,film.offset.x,film.offset.y)}
   O.look('a',s.matA,s.colA);O.look('b',s.matB,s.colB);U.edge.value=s.edgeRest;U.sec.value=t.p*Math.max(1,Math.round(t.dur*1.6/TAU))*TAU/1.6;U.lc.value.copy(c.pal[0]);U.ld.value.copy(c.pal[c.palN.value-1]);
   glass.position.z=-Math.max(.01,s.glassZ*H);const b=back.U;b.mode.value={black:0,light:1,frame:2,media:3}[s.behind];b.k0.value.copy(c.pal[0]);b.k1.value.copy(c.pal[c.palN.value-1]);b.pow.value=s.behind==='black'?0:s.backPow*(s.behind==='light'?.9:1);
   if(s.behind==='media'){const m=c.clipTexture('B');if(m){c.fitClip(m,'B');b.map.value=m;b.rep.value.set(m.repeat.x,m.repeat.y,m.offset.x,m.offset.y)}else b.mode.value=0}
  },dispose(){O.dispose()}};
 }
});
