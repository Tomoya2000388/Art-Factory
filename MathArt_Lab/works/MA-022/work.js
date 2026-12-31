// 折りたたむ建築：直方体の展開図をちょうつがいで折り上げ、壁いっぱいにならべる。向かい合う（平行な）面は同じ色
export default ({THREE,space,TAU,PI,clamp,mix,ease,css,blend,mod})=>{
 const M4=()=>new THREE.Matrix4;
 // 6つの面の [行列, 幅, 高さ, 色の組]。f=0 で平ら（展開図）、1 で箱
 const faces=(w,h,d,f,net)=>{const q=f*PI/2,T=(x,y,z)=>M4().makeTranslation(x,y,z),X=v=>M4().makeRotationX(v),Y=v=>M4().makeRotationY(v),mul=(...m)=>m.reduce((s,v)=>s.multiply(v),M4());
  const R=mul(T(w/2,0,0),Y(-q)),L=mul(T(-w/2,0,0),Y(q)),U=mul(T(0,h/2,0),X(q)),D=mul(T(0,-h/2,0),X(-q));
  const lid=net==='up'?mul(U.clone(),T(0,d,0),X(q),T(0,h/2,0)):net==='down'?mul(D.clone(),T(0,-d,0),X(-q),T(0,-h/2,0)):net==='right'?mul(R.clone(),T(d,0,0),Y(-q),T(w/2,0,0)):mul(L.clone(),T(-d,0,0),Y(q),T(-w/2,0,0));
  return[[T(0,0,0),w,h,0],[mul(R,T(d/2,0,0)),d,h,1],[mul(L,T(-d/2,0,0)),d,h,1],[mul(U,T(0,d/2,0)),w,d,2],[mul(D,T(0,-d/2,0)),w,d,2],[lid,w,h,0]]};
 const area=p=>2*(p.w*p.h+p.w*p.d+p.h*p.d);
 return {
 hint:'なぞると向きが変わります。押した所の箱が開きます',colors:['#ff9a62','#4fc3ff','#b27bff','#ffe0a8'],glow:.6,still:5.2,
 params:[
  {k:'w',ja:'はば',min:1,max:8,v:3,unit:'cm',main:true,nice:[2,6]},
  {k:'h',ja:'高さ',min:1,max:8,v:4,unit:'cm',main:true,nice:[2,7]},
  {k:'d',ja:'おくゆき',min:1,max:8,v:3,unit:'cm',main:true,nice:[2,7]},
  {k:'auto',ja:'波のように折る',type:'toggle',v:true,main:true},
  {k:'fold',ja:'折る',min:0,max:100,v:100,unit:'%',main:true,if:p=>!p.auto},
  {k:'one',ja:'1つだけ見る',type:'toggle',v:false,main:true,learn:true,fixed:true},
  {k:'net',ja:'開き方',type:'pick',opts:[['up','上へ'],['down','下へ'],['right','右へ'],['left','左へ']],v:'up',main:true},
  {k:'rows',ja:'たてにならべる数',min:2,max:8,v:4,nice:[3,6],if:p=>!p.one},
  {k:'gap',ja:'すきま',min:0,max:1,step:.05,v:.12,if:p=>!p.one},
  {k:'glass',ja:'面の明るさ',min:.1,max:1,step:.05,v:.55},
 ],
 presets:[
  {ja:'光の立方体',p:{w:4,h:4,d:4,rows:5,gap:.3},colors:['#ff5d8f','#7cc8ff','#c79bff','#ffd98a']},
  {ja:'細い柱の壁',p:{w:1,h:6,d:3,rows:3,gap:.4,net:'right'},colors:['#ffd773','#ff8a3c','#8fb7c9','#fff1c9']},
  {ja:'開いた色紙',p:{w:4,h:3,d:2,auto:false,fold:35,rows:4,gap:.6},colors:['#2be0a8','#2b7bff','#ffe08a','#b6f5ff']},
  {ja:'大きな箱ひとつ',p:{w:5,h:4,d:3,one:true},colors:['#ff7a5c','#3fd0ff','#b48cff','#ffffff']},
  {ja:'うすい板の町',p:{w:5,h:2,d:6,rows:6,gap:.15,net:'down'},colors:['#4be38a','#5aa9ff','#f6e58d','#b7f06a']}],
 create(a){let sp,mesh,texr,max=0;const taps=[];let press=null;
  const init=()=>{sp=space(a,{fov:34,distance:4.6,yaw:-.5,pitch:.28,limit:1.2,min:2,max:9});const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d'),G=x.createLinearGradient(0,0,128,128);G.addColorStop(0,'rgb(150,150,150)');G.addColorStop(.5,'rgb(70,70,70)');G.addColorStop(1,'rgb(110,110,110)');x.fillStyle=G;x.fillRect(0,0,128,128);x.strokeStyle='rgba(255,255,255,.28)';x.lineWidth=1.5;for(let i=1;i<4;i++){x.strokeRect(i*14,i*14,128-i*28,128-i*28)}x.strokeStyle='#fff';x.lineWidth=5;x.strokeRect(1,1,126,126);texr=new THREE.CanvasTexture(c);texr.colorSpace=THREE.SRGBColorSpace;texr.anisotropy=4;
   mesh=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({map:texr,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide}),6*200);mesh.frustumCulled=false;mesh.setColorAt(0,new THREE.Color(1,1,1));sp.scene.add(mesh)};
  const plan=()=>{const p=a.p,{w,h,d}=a.e;if(p.one){const k=2/Math.max((w+2*d)*.75,(h+2*d)*.75,4);return{k,cols:1,rows:1,sx:0,sy:0}}const k=2.5/(p.rows*(h+a.e.gap*3)),sx=(w+a.e.gap*3)*k,sy=(h+a.e.gap*3)*k,cols=clamp(Math.ceil(6*Math.max(1,a.w/a.h)/sx)|1,3,Math.floor(200/p.rows));return{k,cols,rows:p.rows,sx,sy}};
  const foldAt=(x,y,t)=>{const p=a.p;let f=p.auto?ease(clamp(.5+.8*Math.sin(t*.55-Math.hypot(x+.6,y-.3)*1.5+.5*Math.sin(x*1.7)))):a.e.fold/100;for(const [X,Y,T] of taps){const s=t-T,q=Math.hypot(x-X,y-Y);f*=1-Math.exp(-q*q*4)*Math.sin(clamp(s/3)*PI)}return clamp(f)};
  return {
  down(x,y,i){sp?.down(x,y,i);press=[x,y]},move(x,y,i){sp?.move(x,y,i);if(press&&Math.hypot(x-press[0],y-press[1])>.06)press=null},
  up(x,y,i){sp?.up(i);if(press){const f=a.w>a.h?1.4:1.4*a.h/a.w*.7;taps.push([x*f,-y*f,a.t]);if(taps.length>5)taps.shift()}press=null},wheel:d=>sp?.wheel(d),
  step(dt){sp?.step(a.real||dt)},
  draw(g,t){if(!sp)init();while(taps.length&&t-taps[0][2]>3)taps.shift();const p=a.p,{k,cols,rows,sx,sy}=plan(),{w,h,d}=a.e,S=M4(),B=M4(),col=new THREE.Color;let n=0;
   const cast=[1,.8,1.05];
   for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){const x=(c-(cols-1)/2)*sx,y=(r-(rows-1)/2)*sy,f=foldAt(x,y,t);B.makeScale(k,k,k).setPosition(x,y,p.one?-d*k/2*f:-.35);faces(w,h,d,f,p.net).forEach(([m,u,v,q],j)=>{S.makeScale(u,v,1);mesh.setMatrixAt(n,B.clone().multiply(m).multiply(S));const b=a.e.glass*(p.one?1.5:1)*cast[q]*(.45+.4*Math.sin(t*.8+x*2+y*1.4+q)*.6+(j===5?.35:0)),C=blend(a.k((q+(p.one?0:mod(r*2+c,5)>>1))%3),a.k(3),.12*j/5);col.setRGB(C[0]/255*b,C[1]/255*b,C[2]/255*b,THREE.SRGBColorSpace);mesh.setColorAt(n,col);n++})}
   mesh.count=n;mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true;sp.render(g)},
  guide(g,label){if(!sp||!a.p.one)return;const p=a.p,{k}=plan(),f=foldAt(0,0,a.t),F=faces(a.e.w,a.e.h,a.e.d,f,p.net),z=-a.e.d*k/2*f,L=['\\text{あ}','\\text{い}','\\text{う}','\\text{え}','\\text{お}','\\text{か}'];F.forEach(([m],i)=>{const v=new THREE.Vector3(0,0,0).applyMatrix4(m),[x,y]=sp.at(v.x*k,v.y*k,v.z*k+z);label('f'+i,x,y,L[i],{size:1.1})})},
  dispose(){texr?.dispose();mesh?.dispose();sp?.dispose()}
 }},
 learn:{
  about:'「1つだけ見る」にすると、{面|めん}の{記号|きごう}が見えます。同じ色の{面|めん}は、{箱|はこ}にした時に{平行|へいこう}です。',
  tex:p=>[{note:'{面|めん}「あ」の{面積|めんせき}（はば×高さ）',tex:`${p.w}\\times ${p.h}=${p.w*p.h}\\ (\\mathrm{cm^2})`},{note:'開いた図ぜんぶの{面積|めんせき}（同じ{面|めん}が2つずつ）',tex:`(${p.w*p.h}+${p.d*p.h}+${p.w*p.d})\\times 2=${area(p)}\\ (\\mathrm{cm^2})`},{note:p.w===p.h&&p.h===p.d?'{面|めん}がぜんぶ正方形なので、{立方体|りっぽうたい}':'{面|めん}が長方形なので、{直方体|ちょくほうたい}'}],
  table:p=>({head:['{面|めん}','形','{平行|へいこう}な{面|めん}'],rows:[['あ・か',`${p.w}cm × ${p.h}cm`,'あ と か'],['い・う',`${p.d}cm × ${p.h}cm`,'い と う'],['え・お',`${p.w}cm × ${p.d}cm`,'え と お']]}),
  ask:['{面|めん}「あ」に{垂直|すいちょく}な{面|めん}は、いくつありますか。','{箱|はこ}を{立方体|りっぽうたい}にするには、3つの長さをどうしますか。','開き方を{変|か}えると、{面積|めんせき}の合計は{変|か}わりますか。']
 },
 check(){const w=3,h=4,d=5,N=m=>new THREE.Vector3(0,0,1).transformDirection(m),C=m=>new THREE.Vector3().applyMatrix4(m);let shut=true,flat=true,ar=true;for(const net of['up','down','right','left']){const F=faces(w,h,d,1,net),lid=C(F[5][0]);shut&&=Math.abs(lid.x)<1e-9&&Math.abs(lid.y)<1e-9&&Math.abs(lid.z-d)<1e-9;for(const [i,j] of[[0,5],[1,2],[3,4]])shut&&=Math.abs(Math.abs(N(F[i][0]).dot(N(F[j][0])))-1)<1e-9;shut&&=Math.abs(N(F[0][0]).dot(N(F[1][0])))<1e-9;flat&&=faces(w,h,d,0,net).every(q=>Math.abs(C(q[0]).z)<1e-9);ar&&=F.reduce((s,q)=>s+q[1]*q[2],0)===area({w,h,d})}return[['折ると箱がとじ、同じ色の面が平行',shut],['開くと平ら',flat],['面積の合計',ar]]}
}};
