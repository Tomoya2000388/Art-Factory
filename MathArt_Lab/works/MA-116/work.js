// 極小曲面のヴェール：ワイエルシュトラスの表現公式で作る極小曲面を、随伴変形（長さを変えない変形）で動かす
export default ({THREE,space,TAU,PI,clamp,num,css,rad,mod})=>{
 // 曲面の式（z=x+iy の実部。θ は随伴変形の角度）。頂点シェーダーと同じ式を、点検と補助線にも使う
 const pow=(x,y,n)=>{const r=Math.hypot(x,y)**n,q=Math.atan2(y,x)*n;return[r*Math.cos(q),r*Math.sin(q)]},re=(w,c,s)=>w[0]*c-w[1]*s;
 const pos={cat:(u,v,th)=>{const c=Math.cos(th),s=Math.sin(th);return[c*Math.cosh(v)*Math.cos(u)+s*Math.sinh(v)*Math.sin(u),c*v+s*u,c*Math.cosh(v)*Math.sin(u)-s*Math.sinh(v)*Math.cos(u)]},
  enn:(u,v,th,n)=>{const x=v*Math.cos(u),y=v*Math.sin(u),c=Math.cos(th),s=Math.sin(th),a=pow(x,y,2*n+1).map(q=>q/(2*n+1)),b=pow(x,y,n+1).map(q=>2*q/(n+1));return[re([x-a[0],y-a[1]],c,s),re(b,c,s),re([-(y+a[1]),x+a[0]],c,s)]}};
 const GLSL={cat:`vec3 S(vec2 q){float u=q.x*w.x,v=q.y*w.y,c=cos(th),s=sin(th);float ch=cosh(v),sh=sinh(v);return vec3(c*ch*cos(u)+s*sh*sin(u),c*v+s*u,c*ch*sin(u)-s*sh*cos(u));}`,
  enn:`vec2 pw(float r,float a,float n){return pow(r,n)*vec2(cos(a*n),sin(a*n));}float re(vec2 z){return z.x*cos(th)-z.y*sin(th);}
  vec3 S(vec2 q){float a=q.x*3.14159265,r=max((q.y*.5+.5)*w.y,1e-4);vec2 z=r*vec2(cos(a),sin(a)),m=pw(r,a,2.*nn+1.)/(2.*nn+1.),b=2.*pw(r,a,nn+1.)/(nn+1.);return vec3(re(z-m),re(b),re(vec2(-(z.y+m.y),z.x+m.x)));}`};
 return {
 hint:'横になぞると、面がほどけて別の面になります',colors:['#3aa0ff','#2de2c5','#ffd28a','#ff6fb5','#8a6bff'],glow:.7,still:4,
 params:[
  {k:'kind',ja:'曲面の仲間',type:'pick',opts:[['cat','カテノイドとヘリコイド'],['enn','エネパー曲面']],v:'cat',main:true},
  {k:'th',ja:'変形の角度',tex:'\\theta',unit:'°',min:0,max:360,v:22,main:true},
  {k:'auto',ja:'ひとりでに変形する速さ',min:-1,max:1,step:.05,v:.25,main:true,nice:[-.5,.5]},
  {k:'turns',ja:'らせんの巻き数',min:1,max:4,step:.5,v:1,main:true,nice:[1,2.5],if:p=>p.kind==='cat'},
  {k:'tall',ja:'面の高さ',min:.4,max:2.2,step:.05,v:1.3,main:true,nice:[.9,1.8],if:p=>p.kind==='cat'},
  {k:'n',ja:'花びらのもと',tex:'n',min:1,max:6,v:2,main:true,nice:[1,5],if:p=>p.kind==='enn'},
  {k:'r',ja:'面の広がり',min:.5,max:1.6,step:.02,v:1.15,main:true,nice:[1,1.3],if:p=>p.kind==='enn'},
  {k:'gu',ja:'たての糸',min:0,max:80,step:2,v:36,nice:[16,60]},
  {k:'gv',ja:'よこの糸',min:0,max:40,v:16,nice:[6,26]},
  {k:'veil',ja:'膜の光',min:0,max:1,step:.05,v:.55,main:true},
  {k:'layers',ja:'重ねるヴェール',min:1,max:5,v:2,main:true,nice:[1,4]},
 ],
 presets:[
  {ja:'カテノイド',p:{kind:'cat',th:0,auto:0,turns:1,tall:1.5,layers:1},colors:['#ffd773','#ffb347','#fff1c9','#ff9a76','#ff5d8f']},
  {ja:'らせん階段（ヘリコイド）',p:{kind:'cat',th:90,auto:0,turns:3,tall:1.5,layers:1,gu:60,gv:22},colors:['#0fd4ff','#2b7bff','#2be0a8','#b6f5ff','#5b5bff']},
  {ja:'エネパーの花',p:{kind:'enn',n:3,r:1.2,th:20,layers:1},colors:['#ff5d8f','#ff9a76','#ffd98a','#c79bff','#7cc8ff']},
  {ja:'六枚の羽',p:{kind:'enn',n:6,r:1.1,layers:3,veil:.35},colors:['#b48cff','#7f8cff','#ff8fd8','#e6d4ff','#66e0ff']},
  {ja:'四重のヴェール',p:{kind:'cat',th:10,turns:1,tall:1.2,layers:5,veil:.3,gv:8}}],
 create(a){let sp=null,ms={},G=null,ph=0,from=null,tm=0;
  const mat=k=>{if(ms[k])return ms[k];const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,depthTest:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:{th:{value:0},w:{value:new THREE.Vector2},nn:{value:1},sc:{value:1},grid:{value:new THREE.Vector4},C:{value:Array.from({length:5},()=>new THREE.Vector3)},t:{value:0},dim:{value:1}},
   vertexShader:`uniform float th,nn,sc;uniform vec2 w;varying vec2 q;varying vec3 N,V;varying float H;${GLSL[k]}
    void main(){q=position.xy;vec3 p=S(q),a=S(q+vec2(.002,0.))-S(q-vec2(.002,0.)),b=S(q+vec2(0.,.002))-S(q-vec2(0.,.002));vec3 n=cross(a,b);N=normalMatrix*(length(n)>1e-9?normalize(n):vec3(0.,1.,0.));vec4 e=modelViewMatrix*vec4(p*sc,1.);V=-e.xyz;H=p.y*sc;gl_Position=projectionMatrix*e;}`,
   fragmentShader:`precision highp float;varying vec2 q;varying vec3 N,V;varying float H;uniform vec4 grid;uniform vec3 C[5];uniform float t,dim,th;
    vec3 ramp(float x){x=fract(x)*5.;vec3 c=vec3(0.);for(int i=0;i<5;i++){float d=abs(x-float(i));c+=C[i]*max(0.,1.-min(d,5.-d));}return c;}
    float ln(float x,float n){if(n<.5)return 0.;x*=n;float d=fwidth(x);return(1.-smoothstep(.4,1.5,min(fract(x),1.-fract(x))/max(d,1e-5)))*clamp(.7/d-.2,0.,1.);}
    void main(){vec3 n=normalize(N),v=normalize(V);float f=1.-abs(dot(n,v)),e=pow(f,2.4);vec2 p=q*.5+.5;vec3 c=ramp(p.y*.42+.12*sin(p.x*6.2832)+H*.18+grid.w);
     float s=.5+.5*sin(p.y*9.-t*1.2+p.x*6.2832);float l=max(ln(p.x,grid.x),ln(p.y,grid.y));float ed=exp(-min(p.y,1.-p.y)*70.);
     vec3 o=c*grid.z*(.05+.5*e+.05*s)+mix(c,vec3(1.),.15)*l*(.12+.34*s*(.4+.6*f))+mix(c,vec3(1.),.45)*ed*.6;gl_FragColor=vec4(o*dim,1.);}`});ms[k]=m;return m};
  const fit=()=>{if(a.p.kind==='enn')return 1.35/(a.e.r+a.e.r**(2*a.p.n+1)/(2*a.p.n+1));const c=Math.abs(Math.cos(TH())),q=Math.abs(Math.sin(TH())),T=a.e.tall,R=c*Math.cosh(T)+q*Math.sinh(T),H=c*T+q*PI*a.e.turns;return 1.12/Math.max(R,H*.4)};
  const TH=()=>rad(a.e.th)+ph;
  return{
  step(dt){tm+=dt;if(!from)ph=ph+dt*a.p.auto*.35;sp?.step(a.real||dt);if(sp&&!from)sp.turn(-dt*.16)},
  down(x,y,id){if(!from){from={id,x,y}}sp?.down(x,y,id)},move(x,y,id){if(from?.id===id){const d=x-from.x;a.set('th',mod(a.p.th+d*90,360));a.e.th=a.p.th;from.x=x}sp?.move(from?.id===id?0:x,y,id)},up(x,y,id){if(from?.id===id)from=null;sp?.up(id)},wheel:d=>sp?.wheel(d),
  draw(g,t){if(!sp){sp=space(a,{fov:38,distance:4.1,yaw:.6,pitch:.42,min:2,max:9});G=new THREE.PlaneGeometry(2,2,a.small?180:260,a.small?40:60)}
   const k=a.p.kind,M=Math.round(a.e.layers);while(sp.scene.children.length)sp.scene.remove(sp.scene.children[0]);a._m||=[];for(let i=0;i<M;i++){const b=mat(k),m=(a._m[i]?.k===k?a._m[i]:(a._m[i]={k,o:null})),mt=m.mt||=(i?b.clone():b);m.o||=new THREE.Mesh(G,mt);m.o.frustumCulled=false;const U=mt.uniforms;U.th.value=TH()+i*.5;U.w.value.set(k==='cat'?PI*a.e.turns:1,k==='cat'?a.e.tall:a.e.r);U.nn.value=a.p.n;U.sc.value=fit()*(1-.12*i);U.grid.value.set(Math.round(a.e.gu),Math.round(a.e.gv),a.e.veil,i*.2);U.t.value=t;U.dim.value=1/Math.pow(M,.6);for(let j=0;j<5;j++){const c=a.k(j);U.C.value[j].set((c[0]/255)**1.6,(c[1]/255)**1.6,(c[2]/255)**1.6)}sp.scene.add(m.o)}sp.render(g)},
  facts:()=>({th:mod(TH(),TAU)}),
  guide(g,label){if(!sp)return;const k=a.p.kind,s=fit(),th=TH(),P=(u,v)=>{const p=k==='cat'?pos.cat(u,v,th):pos.enn(u,v,th,a.p.n);return sp.at(p[0]*s,p[1]*s,p[2]*s)},o=k==='cat'?[.6,a.p.tall*.45]:[.6,a.p.r*.7];
   for(const [d,c,n] of[[0,'#ffd27a','\\boldsymbol x_u'],[1,'#ffffff','\\boldsymbol x_v']]){g.strokeStyle=c;g.lineWidth=2.4*a.g;g.beginPath();let q;for(let i=0;i<=20;i++){q=P(o[0]+(d?0:i*.03),o[1]+(d?i*.025:0));i?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1])}g.stroke();label(n,q[0]+.04,q[1]-.04,n,{color:c})}},
  dispose(){sp?.scene.clear();G?.dispose();for(const m of a._m||[])m.mt.dispose();for(const k in ms)ms[k].dispose();sp?.dispose()}
 }},
 learn:{live:true,
  about:'針金のわくに張ったせっけんの膜のように、面積がそれ以上小さくならない形を保つ面です。カテノイド（輪を2つ結ぶ管）とヘリコイド（らせん階段）は、途中で1か所も伸び縮みせずに、たがいに変形できます。',
  tex(p,f){const th=f.th??rad(p.th),c=num(Math.cos(th)),s=num(Math.sin(th)),d=num(th*180/PI,0);return p.kind==='cat'?[{note:'今の面（カテノイドとヘリコイドの混ぜ合わせ）',tex:`X_\\theta=\\cos\\theta\\,X_{\\text{cat}}+\\sin\\theta\\,X_{\\text{hel}},\\quad\\theta\\fallingdotseq ${d}^\\circ`},{note:'2つの面',tex:'X_{\\text{cat}}=\\begin{pmatrix}\\cosh v\\cos u\\\\v\\\\\\cosh v\\sin u\\end{pmatrix},\\ X_{\\text{hel}}=\\begin{pmatrix}\\sinh v\\sin u\\\\u\\\\-\\sinh v\\cos u\\end{pmatrix}'},{note:'第一基本形式は θ によらない（だから伸び縮みしない）',tex:'ds^2=\\cosh^2 v\\,(du^2+dv^2)'},{note:'曲率',tex:'H=\\dfrac{\\kappa_1+\\kappa_2}{2}=0,\\quad K=-\\dfrac{1}{\\cosh^4 v}'}]
   :[{note:'ワイエルシュトラスの表現公式',tex:'X=\\operatorname{Re}\\,e^{i\\theta}\\!\\int\\Bigl(1-g^2,\\ i(1+g^2),\\ 2g\\Bigr)dz'},{note:'えらんだ関数',tex:`g(z)=z^{${p.n}},\\quad |z|\\le ${num(p.r)},\\quad\\theta\\fallingdotseq ${d}^\\circ`},{note:'第一基本形式（θ によらない）',tex:`ds^2=(1+|z|^{${2*p.n}})^2|dz|^2`},{note:'曲率',tex:`H=0,\\quad K=-\\dfrac{${4*p.n*p.n===4?4:4*p.n*p.n}|z|^{${2*p.n-2}}}{(1+|z|^{${2*p.n}})^4}`},{note:'対称の数',tex:`${p.n+1}\\ \\text{回の回転対称（上下の入れかえをふくめると }${2*p.n+2}\\text{ 回）}`}]},
  ask:['カテノイドからヘリコイドへ変わる間、面の上にかいた小さな三角形の辺の長さはどうなりますか。','平均曲率 $H=0$ なのに平らでない面では、ガウス曲率の符号はどうなりますか。$\\kappa_1=-\\kappa_2$ から考えてください。','エネパー曲面の広がりを大きくすると、面が自分と交わります。せっけんの膜でも同じことが起こるでしょうか。'],
 },
 check(){const H=1e-3,D=(f,u,v)=>{const s=(a,b)=>f(u+a*H,v+b*H),z=(p,q,k)=>p.map((x,i)=>(x-q[i])/k),dot=(p,q)=>p.reduce((m,x,i)=>m+x*q[i],0);const xu=z(s(1,0),s(-1,0),2*H),xv=z(s(0,1),s(0,-1),2*H),c=s(0,0),xx=s(1,0).map((x,i)=>(x+s(-1,0)[i]-2*c[i])/H**2),yy=s(0,1).map((x,i)=>(x+s(0,-1)[i]-2*c[i])/H**2),xy=s(1,1).map((x,i)=>(x-s(1,-1)[i]-s(-1,1)[i]+s(-1,-1)[i])/(4*H**2)),n0=[xu[1]*xv[2]-xu[2]*xv[1],xu[2]*xv[0]-xu[0]*xv[2],xu[0]*xv[1]-xu[1]*xv[0]],r=Math.hypot(...n0),n=n0.map(x=>x/r),E=dot(xu,xu),F=dot(xu,xv),G=dot(xv,xv),L=dot(xx,n),M=dot(xy,n),N=dot(yy,n);return{E,F,G,H:(E*N-2*F*M+G*L)/(2*(E*G-F*F)),K:(L*N-M*M)/(E*G-F*F)}};
  const T=[0,.7,1.57,2.9],c=T.map(t=>D((u,v)=>pos.cat(u,v,t),.8,.6)),e=T.map(t=>D((u,v)=>pos.enn(u,v,t,2),.8,.6));return[['平均曲率は0',[...c,...e].every(x=>Math.abs(x.H)<1e-4)],['変形しても第一基本形式が同じ',[c,e].every(L=>L.every(x=>Math.abs(x.E-L[0].E)<1e-5&&Math.abs(x.F-L[0].F)<1e-5&&Math.abs(x.G-L[0].G)<1e-5))],['カテノイドの計量と曲率',Math.abs(c[0].E-Math.cosh(.6)**2)<1e-5&&Math.abs(c[0].K+Math.cosh(.6)**-4)<1e-4],['エネパーの曲率',Math.abs(e[0].K+16*.36/(1+.6**4)**4)<1e-3]]}
}};
