import {runWork,R,C,K,N,f,THREE,TAU,EASE,clamp,lerp,smooth,rng} from './base/kit.js';
import {sequence,hinge,tree,box,at,CRANE} from './folds.js';
const M4=THREE.Matrix4,PI=Math.PI;
const T=(name,note,look,thumb=.32)=>({name,note,look,thumb});
const types={
 half:T('半分折り','建物全体を、半分ずつ何度も折り重ねます。',{steps:5}),
 blintz:T('封筒折り','四隅を中央へ折り、両側を閉じて封筒のように包みます。',{}),
 screen:T('屏風だたみ','端から順に、1枚ずつ折り重ねていきます。',{steps:6}),
 plane:T('紙飛行機','建物が紙飛行機に折られて、飛んでいきます。',{flow:'fold',dur:10,hold:.06},.6),
 crane:T('折り鶴','壁が正方形に分かれ、折り鶴になって飛び立ちます。',{flow:'fold',dur:10,hold:.04,cols:12,order:'ltr',stagger:.55,tint:1,colors:['#F4E9D8','#E8B64A','#D8443C','#3C6FB0']},.42),
 pinwheel:T('風車','正方形の切り紙が風車に折られ、回ります。',{cols:11,stagger:.5,order:'center',angle:150,tint:1,colors:['#E8574A','#F2B441','#3E9FB8','#F4E9D8']},.5),
 petal:T('花びら開き','窓ごとの壁が4枚の花びらになって開きます。',{order:'center',stagger:.5,angle:125,behind:'shoji'},.4),
 unfold:T('区画の展開','1区画に畳まれた建物が、隣へ隣へと開いていきます。',{flow:'open',stagger:.8,dur:8,behind:'black'},.5),
 bellows:T('蛇腹','縦の折り目が山と谷に起き上がり、光と影の縞になります。',{cols:22,angle:112,behind:'black',lightX:-1,amb:.12},.5),
 ripple:T('折り目の波','蛇腹の折れ具合が、波になって壁を走ります。',{cols:44,angle:130,flow:'loop',behind:'black',lightX:-1,amb:.12},.3),
 miura:T('ミウラ折り','人工衛星のパネルにも使われる、平行四辺形の折り方です。',{cols:22,angle:70,behind:'black',lightX:-.9,amb:.12},.5),
 free:T('自由折り','画面に折り目を引いて、好きな形に折ります。',{},.5)
};
const CELLS=['crane','pinwheel'],FOLDS=['half','blintz','screen','plane','free'],PLEAT=['bellows','ripple','miura'];
let api=null,drawing=false,drag=null;const lines=[]; // 自由折りの折り目［x1,y1,x2,y2,反対側か,向こうへか］（画面に対する割合）
const defaultLines=[[.36,1,.2,0,0,0],[.64,1,.8,0,1,0],[0,.62,1,.62,1,0]];
const freeLines=()=>lines.length?lines:defaultLines;

runWork({no:'0020',slug:'FacadeOrigami',title:'Facade Origami 建物折り紙',typeTitle:'折り方',types,media:{A:'壁に貼る映像',B:'折ると見える面'},
 defaults:{lightX:-.8,lightY:.7,amb:.2,persp:.7,glow:.7,winGlow:.7},colors:['#FFE2A8','#FF9A3C'],
 timeNote:'「折って、戻す」では、最後のコマが最初のコマにつながります。',
 sections:[
  {title:'折り目を引く',when:s=>s.id==='free',items:[N('「折り目を引く」を押して画面をドラッグすると、折った紙の上に次の折り目を足せます。小さい側が折れます。')]},
  {title:'折り方の設定',items:[
   C('flow','始まりと終わり',{both:'折って、戻す',fold:'折り畳む',open:'開いて建物になる',loop:'動き続ける'},'both',{cols:2,live:true}),
   R('hold','止まっている時間',0,.6,.01,.2,f.off(f.pct),{live:true,when:s=>s.flow!=='loop'}),
   R('steps','折る回数',1,8,1,5,v=>v+' 回',{when:s=>['half','screen'].includes(s.id),rnd:[3,6]}),
   R('cols','横の分割数',4,60,1,20,f.int,{when:s=>CELLS.includes(s.id)||PLEAT.includes(s.id)}),
   R('angle','折る角度',10,175,1,120,f.deg,{live:true,when:s=>['petal','pinwheel',...PLEAT].includes(s.id)}),
   R('waves','波の数',1,6,1,2,f.int,{live:true,when:s=>s.id==='ripple'}),
   C('keep','畳んだときの大きさ',{fill:'壁いっぱいに保つ',shrink:'本物のように縮む'},'fill',{cols:2,live:true,when:s=>PLEAT.includes(s.id)}),
   C('order','動く順番',{ltr:'左から',rtl:'右から',center:'中央から',up:'下から',random:'ばらばら',all:'一斉に'},'ltr',{when:s=>[...CELLS,'petal'].includes(s.id),rnd:true}),
   R('stagger','順番のずれ',0,.95,.01,.5,f.off(f.pct),{live:true,when:s=>[...CELLS,'petal','unfold'].includes(s.id)}),
   C('ease','折る動き',{soft:'なめらか',inout:'きびきび',back:'はずむ',linear:'一定'},'inout',{cols:4,live:true}),
   R('spin','風車の回る速さ',0,6,1,2,f.off(v=>v+' 回転'),{live:true,when:s=>s.id==='pinwheel'}),
   R('flap','羽ばたきの速さ',0,4,.1,1.6,f.off(v=>'毎秒 '+v.toFixed(1)+' 回'),{live:true,when:s=>s.id==='crane'})]},
  {title:'紙の質感',items:[
   K('paper','裏の色','#F4E9D8'),
   R('tint','折ると色紙に変わる',0,1,.02,0,f.off(f.pct),{live:true,when:s=>CELLS.includes(s.id),note:'光の色の配色が、鶴や風車の紙の色になります。'}),
   C('pattern','裏の模様',{none:'無地',wave:'青海波',hemp:'麻の葉',check:'市松',media:'読み込んだ映像'},'none',{cols:3}),
   C('behind','紙の向こう側',{black:'黒',color:'光のグラデーション',shoji:'障子の灯り',wall:'もう1枚の壁',media:'読み込んだ映像'},'color',{cols:2}),
   R('crease','折り目の光',0,3,.05,.8,f.off(f.pct),{live:true}),R('creaseW','折り目の太さ',.02,.3,.01,.05,f.pct,{live:true})]}
 ],
 saveFav(v){if(v.id==='free')v.lines=lines.map(l=>l.slice())},
 loadFav(v){if(v.id==='free'&&Array.isArray(v.lines)){lines.splice(0,lines.length,...v.lines.filter(l=>Array.isArray(l)&&l.length===6&&l.every(Number.isFinite)).slice(0,10));api?.rebuildScene()}},
 build(c,s){
  const {wall,scene}=c,W=wall.w,H=wall.h,sheet=box(wall.x0,wall.y0,wall.x1,wall.y1),U=(x,y)=>[lerp(wall.x0,wall.x1,x),lerp(wall.y0,wall.y1,y)],eps=.012,cx=wall.cx,cy=wall.cy;let pose,maxFaces=0,wants=true;
  const F=(p,q,side,step,angle=PI,up=1)=>({p,q,side,step,angle,up});
  const seqs={
   half:()=>{let [a,b,d,e]=[0,1,0,1];return Array.from({length:s.steps},(_,k)=>{const wide=(b-a)*W>(e-d)*H,m=wide?(a+b)/2:(d+e)/2;let o;if(wide){o=k%4<2?F(U(m,0),U(m,1),1,k):F(U(m,0),U(m,1),-1,k);if(k%4<2)a=m;else b=m}else{o=k%4<2?F(U(0,m),U(1,m),1,k):F(U(0,m),U(1,m),-1,k);if(k%4<2)e=m;else d=m}return o})},
   blintz:()=>{const h=H/2/W,q=.25;return [F(U(h,1),U(0,.5),-1,0),F(U(h,0),U(0,.5),1,0),F(U(1-h,1),U(1,.5),1,0),F(U(1-h,0),U(1,.5),-1,0),F(U(q,0),U(q,1),1,1),F(U(1-q,0),U(1-q,1),-1,1),F(U(0,.68),U(1,.68),1,2),F(U(0,.32),U(1,.32),-1,2)]},
   screen:()=>Array.from({length:s.steps},(_,k)=>{const n=s.steps+1,x=(k+1)/n;return F(U(x,0),U(x,1),1,k)}),
   plane:()=>{const X=wall.x1,h=H/2,k=H*.13,m=cx,t=Math.tan(PI/8);return [F([m,wall.y0],[m,wall.y1],1,0),F([X,cy],[X-h,cy+h],-1,1),F([X,cy],[X-h,cy-h],1,1),F([X,cy],[X-h/t,cy+h],-1,2),F([X,cy],[X-h/t,cy-h],1,2),F([m,cy+k],[X,cy+k],1,3,1.35),F([m,cy-k],[X,cy-k],-1,3,1.35),F([m,cy],[X,cy],1,3,1.35,-1),F([m,cy],[X,cy],-1,3,1.35,-1)]},
   free:()=>freeLines().map((l,k)=>{const p=[(l[0]-.5)*c.w,(.5-l[1])*10],q=[(l[2]-.5)*c.w,(.5-l[3])*10];const f0=v=>(q[0]-p[0])*(v[1]-p[1])-(q[1]-p[1])*(v[0]-p[0]),big=f0([cx,cy])>0?-1:1;return F(p,q,l[4]?-big:big,k,PI,l[5]?-1:1)})
  };
  // 畳み具合 0〜1。止まっている時間を両端に取る
  const amount=(t,flow)=>{const h=s.hold;if(flow==='both'){const p=t.p,m=(1-h)/2;return p<h/2?0:p<h/2+m*.95?(p-h/2)/(m*.95):p<h/2+m*.95+h/2+m*.1?1:Math.max(0,1-(p-h/2-m*1.05-h/2)/(m*.95))}const q=clamp((t.p-h*.3)/(1-h));return flow==='open'?1-q:q};
  const ease=()=>EASE[s.ease],tmp=new M4,rand=rng(s.seed);
  const late=(x,y)=>({ltr:x,rtl:1-x,center:Math.hypot((x-.5)*2*W/Math.hypot(W,H),(y-.5)*2*H/Math.hypot(W,H)),up:y,random:rand(),all:0}[s.order]);
  const local=(q,l)=>ease()(clamp((q*(1+s.stagger*3)-l*s.stagger*3)));
  if(FOLDS.includes(s.id)){
   const S=sequence(sheet,seqs[s.id]()),isPlane=s.id==='plane';
   pose=t=>{let q=amount(t,s.flow==='loop'?'both':s.flow);if(drawing&&!c.thumb&&s.id==='free')q=1;
    if(!isPlane)return S.pose(q,ease(),eps);
    // 折り終えたら、手前へ浮かんで右へ飛び去る
    const fold=clamp(q/.5),fly=clamp((q-.5)/.5),g=new M4,a=EASE.soft(clamp(fly/.45)),e=fly**4,ox=(cx+wall.x1)/2,k=lerp(1,.62,a);
    g.makeTranslation(ox-W*.28*a+e*W*1.3,cy+Math.sin(fly*PI*1.6)*H*.16+e*H*.35,a*4.5+e*8).multiply(tmp.makeRotationZ(.1*a+Math.sin(fly*PI*2)*.16)).multiply(new M4().makeRotationX(-1.05*a+Math.sin(fly*PI*2.4)*.35)).multiply(new M4().makeRotationY(-.35*a)).multiply(new M4().makeScale(k,k,k)).multiply(new M4().makeTranslation(-ox,-cy,0));return S.pose(fold,ease(),eps,fly>0?g:null)};
  }else if(s.id==='unfold'){
   const T=tree(c.bays,cx,cy),byI=new Map(T.map((n,k)=>[n.i,k])),D=Math.max(1,...T.map(n=>n.depth));
   pose=t=>{const q=1-amount(t,s.flow==='loop'?'both':s.flow),out=[],M=[];T.forEach((n,k)=>{const b=c.bays[n.i],m=new M4;if(n.parent>=0){const st=(k/T.length)*s.stagger,p=ease()(clamp((q-st)/(1-s.stagger+.12)));hinge(n.h[0],n.h[1],n.h[2]*PI*(1-p)*(n.depth%2?1:-1),m);m.premultiply(M[byI.get(n.parent)]);m.premultiply(tmp.makeTranslation(0,0,(1-p)*eps*1.5*(n.depth%2?1:-1)*k))}M[k]=m;out.push({poly:box(b.x0,b.y0,b.x1,b.y1),m})});return out};
  }else if(s.id==='petal'){
   const P=c.bays.map(b=>({b,l:late((b.cx-wall.x0)/W,(b.cy-wall.y0)/H)}));
   pose=t=>{const q=amount(t,s.flow==='loop'?'both':s.flow),out=[];for(const {b,l} of P){const p=local(q,l),a=s.angle*PI/180*p,r=Math.min(b.w,b.h)/2,L=[b.x0+r,b.cy],Q=[b.x1-r,b.cy],tl=[b.x0,b.y1],tr=[b.x1,b.y1],bl=[b.x0,b.y0],br=[b.x1,b.y0],tall=b.h>b.w;
     const LL=tall?[b.cx,b.y0+r]:L,QQ=tall?[b.cx,b.y1-r]:Q;
     const list=tall?[[[tl,tr,QQ],tl,tr,1],[[bl,br,LL],bl,br,-1],[[bl,tl,QQ,LL],bl,tl,1],[[br,tr,QQ,LL],br,tr,-1]]:[[[tl,tr,Q,L],tl,tr,1],[[bl,br,Q,L],bl,br,-1],[[bl,tl,L],bl,tl,1],[[br,tr,Q],br,tr,-1]];
     for(const [poly,h0,h1,d] of list)out.push({poly,m:hinge(h0,h1,(h0[0]===h1[0]?-d:d)*a)})}return out};
  }else if(CELLS.includes(s.id)){
   const n=s.cols,z=W/n,rows=Math.ceil(H/z-.05),y0=cy-rows*z/2,cells=[];for(let j=0;j<rows;j++)for(let i=0;i<n;i++)cells.push({x:wall.x0+(i+.5)*z,y:y0+(j+.5)*z,l:late((i+.5)/n,(j+.5)/rows),r:rand(),r2:rand(),r3:rand(),flip:(i+j)%2});
   const h=z/2;
   if(s.id==='pinwheel'){
    const C4=[[1,1],[-1,1],[-1,-1],[1,-1]];
    pose=t=>{const q=amount(t,s.flow==='loop'?'both':s.flow),out=[];for(const k of cells){const p=local(q,k.l),a=s.angle*PI/180*p,sp=(k.flip?1:-1)*EASE.soft(clamp((p-.5)*2))*t.p*s.spin*TAU,G=new M4().makeTranslation(k.x,k.y,p*h*.5).multiply(tmp.makeRotationZ(s.flow==='both'||s.flow==='loop'?sp:sp)).multiply(new M4().makeTranslation(-k.x,-k.y,0)),P=(x,y)=>[k.x+x*h*(1-.04*p),k.y+y*h*(1-.04*p)];
     for(let i=0;i<4;i++){const A=C4[i],B=C4[(i+3)%4],H1=[A[0]/2,A[1]/2],M=[(A[0]+B[0])/2,(A[1]+B[1])/2],flap=[P(...H1),P(...A),P(...M)];out.push({poly:[P(0,0),P(...H1),P(...M),P(...B)],m:G,mix:p,tint:k.r},{poly:flap,m:G.clone().multiply(hinge(flap[0],flap[2],a)),mix:p,tint:k.r})}}return out};
   }else{
    pose=t=>{const q=amount(t,s.flow==='loop'?'both':s.flow),out=[];for(const k of cells){
      const g=clamp(q*(1+s.stagger*1.4)-k.l*s.stagger*1.4),p=clamp(g/.5),fly=clamp((g-.42)/.58),e1=ease()(clamp(p*2)),e2=ease()(clamp(p*2-.6)),e3=ease()(clamp(p*2-1)),V=CRANE.flat.map((v,i)=>{const b=CRANE.bird[i],w=[5,6,7,8].includes(i)?e1:[1,2,9,10,11,12].includes(i)?e2:i===0?e1:e3,x=[lerp(v[0],b[0],w),lerp(v[1],b[1],w),b[2]*w+Math.sin(w*PI)*.35];if(i===3||i===4){const fl=Math.sin(t.sec*s.flap*TAU+k.r*TAU)*.75*e3*(s.flap>0?1:0);x[2]+=fl;x[0]*=1-.12*Math.abs(fl)}return x});
      const f2=fly*fly,sz=lerp(1,.8+k.r3*.5,EASE.soft(clamp(p)))*h,dir=k.r<.5?-1:1,turn=EASE.soft(clamp(p*1.3-.3)),G=new M4().makeTranslation(k.x+f2*W*.3*dir*(.4+k.r2)+Math.sin(fly*6+k.r*9)*fly*z*.4,k.y+fly*H*.12+f2*H*(1+k.r3*.6),EASE.soft(clamp(p))*h*1.2+fly*(2+k.r2*5)).multiply(tmp.makeRotationZ(-dir*(.35+.5*fly)*turn)).multiply(new M4().makeRotationX((-.95+.15*k.r2)*turn)).multiply(new M4().makeRotationY(dir*.45*turn));
      for(const r of CRANE.tris)out.push({poly:r.map(i=>[k.x+CRANE.flat[i][0]*h,k.y+CRANE.flat[i][1]*h]),pts:r.map(i=>at(G,[V[i][0]*sz,V[i][1]*sz],V[i][2]*sz)),mix:e1,tint:k.r3})}return out};
   }
  }else{ // 山折り・谷折りが並ぶ形。壁の外まで作り、はみ出しは建物の形で切る
   const n=s.cols,b=W/n,miura=s.id==='miura',I=n*3+2,g=PI*.36,sx=miura?b/Math.sin(g)*Math.sin(g):b,rows=miura?Math.max(3,Math.round(H/b/1.1)):1,a=H/rows;
   pose=t=>{const out=[],th=s.angle*PI/180*.5*1.0,wave=s.id==='ripple',q=s.flow==='loop'&&!wave?ease()((1-Math.cos(t.p*TAU))/2):wave?(s.flow==='loop'?1:ease()(amount(t,s.flow))):ease()(amount(t,s.flow==='loop'?'both':s.flow));
    if(!miura){const X=[0],Z=[0],A=[];for(let i=0;i<I;i++){const k=wave?q*(.08+.92*((1+Math.sin((i/n*s.waves-t.p*Math.max(1,s.waves))*TAU))/2)**1.5):q,r=(wave?th*1.15:th)*k*(i%2?-1:1);A.push(r);X.push(X[i]+b*Math.cos(r));Z.push(Z[i]+b*Math.sin(r))}
     // 波は折れ具合が場所で違うため、山と谷の高さがずれないよう、2枚1組でそろえる
     if(wave)for(let i=0;i<I;i+=2){const r=Math.abs(A[i]);X[i+1]=X[i]+b*Math.cos(r);X[i+2]=X[i+1]+b*Math.cos(r);Z[i+1]=b*Math.sin(r);Z[i+2]=0}
     const mid=I/2|0,k=s.keep==='fill'?(I*b)/(X[I]-X[0]):1,x0=X[mid];for(let i=0;i<I;i++){const u=i=>cx+(i-mid)*b,x=i=>cx+(X[i]-x0)*k;out.push({poly:box(u(i),wall.y0,u(i+1),wall.y1),pts:[[x(i),wall.y0,Z[i]],[x(i+1),wall.y0,Z[i+1]],[x(i+1),wall.y1,Z[i+1]],[x(i),wall.y1,Z[i]]]})}return out}
    const h=th*1.9*q,B=b/Math.sin(g),ct=Math.cos(h),tg=Math.tan(g),den=Math.sqrt(1+ct*ct*tg*tg),Hh=a*Math.sin(h)*Math.sin(g),S=B*ct*tg/den,L=a*Math.sqrt(1-(Math.sin(h)*Math.sin(g))**2),Vv=B/den,V0=B*Math.cos(g),kx=s.keep==='fill'?b/S:1,ky=s.keep==='fill'?a/L:1,J=rows+4,n2=n+Math.ceil(n*(s.keep==='fill'?0:0))+4;
    const fl=(i,j)=>[cx+(i-n2/2)*b,cy+(j-J/2)*a+((i&1)?V0:0)-V0/2],pt=(i,j)=>[cx+(i-n2/2)*S*kx,cy+(j-J/2)*L*ky+((i&1)?Vv:0)*ky-Vv*ky/2,(j&1)?Hh:0];
    for(let i=0;i<n2;i++)for(let j=0;j<J;j++){const r=[[i,j],[i+1,j],[i+1,j+1],[i,j+1]];out.push({poly:r.map(v=>fl(...v)),pts:r.map(v=>pt(...v))})}return out};
  }
  // ---------- 紙の面と折り目の光 ----------
  const first=pose({p:.5,sec:0},s),tri=first.reduce((n,o)=>n+o.poly.length-2,0),edges=first.reduce((n,o)=>n+o.poly.length,0),geo=new THREE.BufferGeometry(),pos=new Float32Array(tri*9),nor=new Float32Array(tri*9),uv=new Float32Array(tri*6),tin=new Float32Array(tri*12);
  geo.setAttribute('position',new THREE.BufferAttribute(pos,3));geo.setAttribute('normal',new THREE.BufferAttribute(nor,3));geo.setAttribute('uv',new THREE.BufferAttribute(uv,2));
  geo.setAttribute('aTint',new THREE.BufferAttribute(tin,4));
  const fm=c.wallMaterial({side:THREE.FrontSide,shadowSide:THREE.DoubleSide});fm.onBeforeCompile=q=>{q.vertexShader='attribute vec4 aTint;varying vec4 vTint;\n'+q.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\nvTint=aTint;');q.fragmentShader='varying vec4 vTint;\n'+q.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\ndiffuseColor.rgb=mix(diffuseColor.rgb,vTint.rgb,vTint.a);').replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance*=1.-vTint.a;')};
  const front=new THREE.Mesh(geo,fm),backTex=s.pattern==='media'?c.clipTexture('B'):s.pattern==='none'?null:pattern(s.pattern);if(s.pattern==='media'&&backTex)c.fitClip(backTex,'B');if(backTex&&s.pattern!=='media')backTex.repeat.set(c.w*.6,6);
  const back=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({map:backTex,roughness:.85,side:THREE.BackSide,shadowSide:THREE.DoubleSide}));for(const m of [front,back]){m.castShadow=m.receiveShadow=true;m.frustumCulled=false;scene.add(m)}
  const ep=new Float32Array(edges*18),eg=new THREE.BufferGeometry();eg.setAttribute('position',new THREE.BufferAttribute(ep,3));const glow=new THREE.Mesh(eg,new THREE.MeshBasicMaterial({side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4}));glow.frustumCulled=false;scene.add(glow);
  // 紙の向こう側
  const far=new THREE.Mesh(c.sheet(-c.w/2,-5,c.w/2,5),new THREE.MeshLambertMaterial({color:'#000000'}));far.position.z=-.18;far.receiveShadow=true;scene.add(far);let paint='';
  if(s.behind==='wall'){far.material.dispose();far.material=c.wallMaterial()}
  if(s.behind==='media'){const t=c.clipTexture('B');if(t){c.fitClip(t,'B');far.material.color.set('#fff');far.material.map=t}}
  // 色を変えたときだけ描き直す
  const repaint=()=>{if(!['color','shoji'].includes(s.behind)||paint===s.colors.join())return;paint=s.colors.join();const m=far.material;m.map?.dispose();m.map=m.emissiveMap=backdrop(s.behind,s.colors,c);m.color.set(s.behind==='shoji'?'#666':'#ccc');m.emissive.set('#fff').multiplyScalar(s.behind==='shoji'?.85:.1);m.needsUpdate=true};
  return {update(t){
   repaint();const P=pose(t),w=s.creaseW*.5;let o=0,u=0,e=0,k4=0;
   for(const f0 of P){const q=f0.pts||f0.poly.map(v=>at(f0.m,v)),n=q.length,a=q[0];
    let nx=0,ny=0,nz=0;for(let i=1;i<n-1;i++){const b=q[i],d=q[i+1];nx+=(b[1]-a[1])*(d[2]-a[2])-(b[2]-a[2])*(d[1]-a[1]);ny+=(b[2]-a[2])*(d[0]-a[0])-(b[0]-a[0])*(d[2]-a[2]);nz+=(b[0]-a[0])*(d[1]-a[1])-(b[1]-a[1])*(d[0]-a[0])}
    let A=0;for(let i=0;i<n;i++){const x=f0.poly[i],y=f0.poly[(i+1)%n];A+=x[0]*y[1]-y[0]*x[1]}const flip=A<0,l=(Math.hypot(nx,ny,nz)||1)*(flip?-1:1);nx/=l;ny/=l;nz/=l;
    for(let i=1;i<n-1;i++)for(const j of flip?[0,i+1,i]:[0,i,i+1]){pos[o]=q[j][0];pos[o+1]=q[j][1];pos[o+2]=q[j][2];nor[o]=nx;nor[o+1]=ny;nor[o+2]=nz;o+=3;uv[u++]=f0.poly[j][0]/c.w+.5;uv[u++]=f0.poly[j][1]/10+.5}
    const tc=f0.mix?c.pal[Math.floor(f0.tint*c.palN.value)%c.palN.value]:null,ta=f0.mix?f0.mix*s.tint:0;for(let i=0;i<(n-2)*3;i++){tin[k4++]=tc?tc.r:0;tin[k4++]=tc?tc.g:0;tin[k4++]=tc?tc.b:0;tin[k4++]=ta}
    const m=[0,1,2].map(k=>q.reduce((v,p)=>v+p[k],0)/n);for(let i=0;i<n;i++){const x=q[i],y=q[(i+1)%n],k=v=>{const r=Math.min(.5,w/(Math.hypot(m[0]-v[0],m[1]-v[1],m[2]-v[2])||1));return [0,1,2].map(j=>v[j]+(m[j]-v[j])*r)},x2=k(x),y2=k(y);for(const v of [x,y,x2,x2,y,y2]){ep[e++]=v[0];ep[e++]=v[1];ep[e++]=v[2]}}
   }
   for(const k of ['position','normal','uv','aTint'])geo.attributes[k].needsUpdate=true;eg.attributes.position.needsUpdate=true;
   const active=s.flow==='loop'||drawing?1:smooth(0,.03,amount(t,s.flow));glow.visible=s.crease>0&&active>0;glow.material.color.copy(c.palette(t.p)).multiplyScalar(s.crease*1.6*active);back.material.color.set(backTex&&s.pattern==='media'?'#ffffff':s.paper).multiplyScalar(.86);
  }};
 },
 setup(a){
  api=a;const root=[...document.querySelectorAll('.af-section')].find(e=>e.querySelector('h2').textContent==='折り目を引く'),d=document.createElement('div');d.className='af-control';d.innerHTML='<div class="ff-grid" style="--cols:2;margin-top:0"><button id="draw" type="button" aria-pressed="false">折り目を引く</button><button id="undo" type="button">1つ消す</button><button id="swap" type="button">最後の折り目：反対側を折る</button><button id="under" type="button">最後の折り目：向こう側へ折る</button></div><p id="fold-count" class="af-note"></p>';root.append(d);
  const g=a.guide,own=()=>{if(!lines.length)lines.push(...defaultLines.map(l=>l.slice()))},done=()=>{a.rebuildScene();show()},show=()=>{a.$('fold-count').textContent=lines.length?`折り目 ${lines.length} 本`:'見本の折り目を使っています。引き始めると、新しい紙になります。';a.$('draw').setAttribute('aria-pressed',String(drawing));g.classList.toggle('on',drawing);if(!drawing)g.replaceChildren()};
  a.$('draw').onclick=()=>{if(a.locked())return;drawing=!drawing;show();a.refresh()};a.$('undo').onclick=()=>{if(a.locked())return;own();lines.pop();if(!lines.length)a.toast('折り目がなくなったので、見本に戻りました');done()};
  a.$('swap').onclick=()=>{if(a.locked())return;own();const l=lines.at(-1);l[4]=l[4]?0:1;done()};a.$('under').onclick=()=>{if(a.locked())return;own();const l=lines.at(-1);l[5]=l[5]?0:1;done()};
  g.addEventListener('pointerdown',e=>{if(a.locked())return;drag=a.toPixel(e);g.setPointerCapture(e.pointerId)});
  g.addEventListener('pointermove',e=>{if(!drag)return;const q=a.toPixel(e),k=20,x=q[0]-drag[0],y=q[1]-drag[1];g.innerHTML=`<line x1="${drag[0]-x*k}" y1="${drag[1]-y*k}" x2="${q[0]+x*k}" y2="${q[1]+y*k}" stroke="#ffffff" stroke-width="${a.b.H/250}" stroke-dasharray="${a.b.H/50}"/>`});
  g.addEventListener('pointerup',e=>{if(!drag)return;const q=a.toPixel(e),p=drag;drag=null;g.replaceChildren();if(Math.hypot(q[0]-p[0],q[1]-p[1])<a.b.H*.03)return;if(lines.length>=10){a.toast('折り目は10本までです');return}lines.push([p[0]/a.b.W,p[1]/a.b.H,q[0]/a.b.W,q[1]/a.b.H,0,0]);done()});
  show();
 },
 refresh(a){if(a.state.id!=='free'&&drawing){drawing=false;a.guide.classList.remove('on');a.$('draw')?.setAttribute('aria-pressed','false')}}
});
// 裏に刷る和柄（白地に淡い線）
function pattern(kind){
 const c=document.createElement('canvas'),n=256;c.width=c.height=n;const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,n,n);g.strokeStyle='rgba(120,40,30,.55)';g.lineWidth=5;
 if(kind==='check'){g.fillStyle='rgba(150,40,30,.6)';g.fillRect(0,0,n/2,n/2);g.fillRect(n/2,n/2,n/2,n/2)}
 if(kind==='wave')for(let y=3;y>=-1;y--)for(let x=-1;x<4;x++){const X=x*n/2+(y%2?n/4:0),Y=n-y*n/4;for(const r of [1,.72,.44,.18]){g.beginPath();g.arc(X,Y,r*n/4,PI,TAU);if(r===1){g.fillStyle='#fff';g.fill()}g.stroke()}}
 if(kind==='hemp'){const s=n/2;for(let i=-1;i<3;i++)for(let j=-1;j<3;j++){const x=i*s+(j%2?s/2:0),y=j*s;for(let k=0;k<6;k++){const a=k*PI/3,b=a+PI/3,p=[x+Math.cos(a)*s*.58,y+Math.sin(a)*s*.5],q=[x+Math.cos(b)*s*.58,y+Math.sin(b)*s*.5],m=[(p[0]+q[0]+x)/3,(p[1]+q[1]+y)/3];g.beginPath();g.moveTo(...p);g.lineTo(...m);g.lineTo(...q);g.moveTo(...m);g.lineTo(x,y);g.stroke()}}}
 const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t;
}
// 紙の向こう側に置く絵。障子は、壁の高さに合わせて桟を組む
function backdrop(kind,colors,{w,wall}){
 const c=document.createElement('canvas'),H=512,W=c.width=Math.round(H*w/10);c.height=H;const g=c.getContext('2d'),k=H/10,x0=(wall.x0+w/2)*k,y0=(5-wall.y1)*k,ww=wall.w*k,hh=wall.h*k,a=colors[0],b=colors.at(-1);
 if(kind==='color'){g.fillStyle='#0b0d14';g.fillRect(0,0,W,H);const r=g.createRadialGradient(x0+ww/2,y0+hh*1.05,0,x0+ww/2,y0+hh*1.05,ww*.62);r.addColorStop(0,b+'aa');r.addColorStop(.45,b+'44');r.addColorStop(1,b+'00');g.fillStyle=r;g.fillRect(0,0,W,H);const t=g.createLinearGradient(0,y0,0,y0+hh);t.addColorStop(0,a+'33');t.addColorStop(.6,a+'00');g.fillStyle=t;g.fillRect(0,0,W,H)}
 else{const r=g.createLinearGradient(0,y0,0,y0+hh);r.addColorStop(0,a);r.addColorStop(1,b);g.fillStyle=r;g.fillRect(0,0,W,H);const n=Math.max(2,Math.round(ww/(hh*.62))),p=ww/n;for(let i=0;i<n;i++){const X=x0+(i+.5)*p,l=g.createRadialGradient(X,y0+hh*.5,0,X,y0+hh*.5,hh*.75);l.addColorStop(0,'rgba(255,255,255,.35)');l.addColorStop(1,'rgba(40,14,0,.55)');g.fillStyle=l;g.fillRect(x0+i*p,0,p,H)}
  g.fillStyle='#1c1109';for(let i=0;i<=n;i++)g.fillRect(x0+i*p-H*.014,0,H*.028,H);for(let i=0;i<n;i++)for(let j=1;j<4;j++)g.fillRect(x0+(i+j/4)*p-H*.004,0,H*.008,H);for(let j=0;j<=6;j++){const q=j===0||j===6?.02:.008;g.fillRect(0,y0+hh*j/6-H*q/2,W,H*q)}}
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;
}
