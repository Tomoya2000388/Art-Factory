// 動きの式。かけら・粒のどちらも、頂点シェーダーの中で「時刻 → 位置」を直接求める。
// 前のコマに頼らないので、どこへシークしても、逆再生しても、書き出しと同じ絵になる
export const FORMS={sphere:'球',disc:'銀河（円盤）',tornado:'竜巻',torus:'輪',helix:'二重らせん',atom:'交わる輪',mobius:'メビウスの輪',flower:'花',infinity:'無限大（∞）',knot:'結び目',cube:'立方体',hourglass:'砂時計',ripple:'波打つ円盤',whirl:'うず潮',saturn:'土星',cylinder:'逆回りの筒',star:'星',heart:'ハート',jelly:'クラゲ',dragon:'竜'};
export const ENDS={stars:'建物いっぱいの星くず',dust:'ちりになって消える',burst:'はじけ飛ぶ',implode:'一点に吸い込まれる',rise:'舞い上がる',lines:'窓と輪郭に集まる',wind:'風に流される',fall:'光の滝になる',ring:'光の輪が広がる',firework:'花火になる'};
export const ORDERS={top:'上から',bottom:'下から',center:'中央から',edge:'外側から',left:'左から',right:'右から',random:'ばらばら',swirl:'うず巻き順'};
export const MOTION=`
uniform float uT,uH,uFloor,uGrav,uPush,uBlast,uBnc,uPile,uFloat,uSpin,uSpread,uTurns,uAcc,uDiff,uRad,uWide,uSqz,uShake,uLead,uMelt,uSmall,uBack,uL,uSlide;
uniform vec4 uP,uBox;uniform int uOrd,uNc;uniform vec2 uCs[5];uniform mat3 uTilt;
float gTi,gW,gLand,gE;vec3 gO;
float h1(float n){return fract(sin(n*91.345)*47453.5453);}
vec3 wob(vec3 p,float t){return vec3(sin(p.y*1.3+t*.9)+sin(p.z*2.1-t*.7+1.7),sin(p.z*1.1+t*.8+.6)+sin(p.x*1.9-t*.6),sin(p.x*1.2+t*.7+2.4)+sin(p.y*2.3-t*.9))*.5;}
float qease(float x){x=clamp(x,0.,1.);return x*x*x*(x*(x*6.-15.)+10.);}
vec2 centerOf(vec2 c){vec2 o=uCs[0];float d=1e9;for(int i=0;i<5;i++){if(i>=uNc)break;float q=abs(c.x-uCs[i].x);if(q<d){d=q;o=uCs[i];}}return o;}
float startOf(vec3 C,vec4 r){vec2 u=(C.xy-uBox.xy)/uBox.zw;float d=clamp(length(C.xy-gO.xy)/(.5*uBox.z/float(uNc)+uBox.w*.2),0.,1.),o=uOrd==0?.5-u.y:uOrd==1?.5+u.y:uOrd==2?d:uOrd==3?1.-d:uOrd==4?.5+u.x:uOrd==5?.5-u.x:uOrd==7?fract(atan(C.y-gO.y,C.x-gO.x)/6.28318+d*1.2)*.6+d*.4:r.y;
 return uP.x+clamp(o*.78+r.x*.22,0.,1.)*uSpread*max(uP.y-uP.x,.05)*.8;}
float angOf(float t){float s=max(0.,t-uP.y)/max(uP.w-uP.y,.05);return 6.28318*uTurns*s*mix(1.,s,uAcc);}
// 渦の中での位置
vec3 orbit(vec4 r,float t){
 float A=uBack>.5?2.*angOf(uL)-angOf(t):angOf(t),s=clamp((t-uP.z)/max(uP.w-uP.z,.05),0.,1.),R=uRad*mix(1.25,1.,qease((t-uP.y)/max(uP.z-uP.y,.05)))*mix(1.,uSqz,s*s),a=r.y*6.28318,q;vec3 p;

 // 形ごとに別のシェーダーにする（1つに詰め込むと、WindowsのChrome/Edgeで重くなる）
 vec3 j=vec3(r.y,r.z,r.w)-.5;float u=r.x*6.28318;
#if FORM==0
 {float y=2.*r.x-1.,k=sqrt(max(0.,1.-y*y)),m=.5+.5*sqrt(r.z);a+=A*mix(1.,.7+.6*k,uDiff);p=vec3(cos(a)*k,y,sin(a)*k)*m;}
#elif FORM==1
 q=sqrt(mix(.03,1.,r.x));a=floor(r.y*2.)*3.14159+(fract(r.y*2.)-.5)*mix(2.2,1.25,q)-log(q)*2.1*(uTurns<0.?-1.:1.)+A*mix(1.,.8/(.45+q),uDiff*.45);p=vec3(cos(a)*q*1.35,(r.z-.5)*.2*(1.3-q),sin(a)*q*1.35);
#elif FORM==2
 q=mix(.2,1.,pow(r.x,1.4));a+=A*mix(1.,.6/(.25+q),uDiff);p=vec3(cos(a)*q+sin(A*.35+r.x*4.)*.13,(r.x-.5)*2.3,sin(a)*q);
#elif FORM==3
 {float b=u+A*2.;q=.86+.3*sqrt(r.z)*cos(b);a+=A;p=vec3(cos(a)*q*1.1,.3*sqrt(r.z)*sin(b),sin(a)*q*1.1);}
#elif FORM==4
 q=.34+.08*(r.z-.5);a=(r.y<.5?0.:3.14159)+(r.x-.5)*8.+A+(r.w-.5)*.5;p=vec3(cos(a)*q,(r.x-.5)*3.,sin(a)*q);
#elif FORM==5
 {float k=floor(r.x*3.);q=1.+.1*(r.z-.5);a+=A*(1.+k*.18);p=vec3(cos(a)*q,.09*(r.w-.5),sin(a)*q);float g=k*2.0944+A*.12,c=cos(1.15),d=sin(1.15);p=vec3(p.x,p.y*c-p.z*d,p.y*d+p.z*c);p=vec3(p.x*cos(g)-p.y*sin(g),p.x*sin(g)+p.y*cos(g),p.z);}
#elif FORM==6
 {a+=A*.7;float v=(r.x-.5)*1.05,h=a*.5;q=1.+v*cos(h);p=vec3(cos(a)*q,v*sin(h),sin(a)*q)*1.1+j*.06;}
#elif FORM==7
 {float t=u+A*.4;q=.22+.95*abs(cos(t*2.5));p=vec3(cos(t)*q,sin(t)*q,.22*sin(t*5.))*1.05+j*.16;}
#elif FORM==8
 {float t=u+A*.6,d=1.+sin(t)*sin(t);p=vec3(1.75*cos(t)/d,1.9*sin(t)*cos(t)/d,.45*sin(t))+j*.24;}
#elif FORM==9
 {float t=u+A*.45,k=2.+cos(3.*t);p=vec3(k*cos(2.*t),k*sin(2.*t),1.3*sin(3.*t))*.38+j*.17;}
#elif FORM==10
 {float k=floor(r.x*6.),e=mod(k,2.)*2.-1.;vec2 v=vec2(r.y,r.z)*2.-1.;p=k<2.?vec3(e,v):k<4.?vec3(v.x,e,v.y):vec3(v,e);p*=.64;float g=A*.6,c=cos(g),d=sin(g);p=vec3(p.x*c-p.z*d,p.y,p.x*d+p.z*c);g=.6+A*.22;c=cos(g);d=sin(g);p=vec3(p.x,p.y*c-p.z*d,p.y*d+p.z*c);}
#elif FORM==11
 {float h=2.*r.x-1.;q=(.1+.85*pow(abs(h),1.2))*sqrt(mix(.45,1.,r.z));a+=A*mix(1.,.6/(.25+q),uDiff);p=vec3(cos(a)*q,h*1.08,sin(a)*q);}
#elif FORM==12
 q=sqrt(mix(.02,1.,r.x));a+=A*.6;p=vec3(cos(a)*q*1.35,.24*sin(q*10.-A*1.6)*(1.15-.5*q)+.05*j.y,sin(a)*q*1.35);
#elif FORM==13
 q=sqrt(mix(.02,1.,r.x));a+=A*mix(1.,.5/(.2+q),uDiff)-q*2.;p=vec3(cos(a)*q*1.35,.5-1.5*(1.-q)*(1.-q)+.06*j.y,sin(a)*q*1.35);
#elif FORM==14
 if(r.x<.4){float y=2.*r.x/.4-1.,k=sqrt(max(0.,1.-y*y));a+=A*.6;p=vec3(cos(a)*k,y,sin(a)*k)*.56*(.8+.2*r.z);}else{q=mix(.85,1.55,(r.x-.4)/.6);a+=A*1.1/(q*sqrt(q));p=vec3(cos(a)*q,.04*j.y,sin(a)*q);}
#elif FORM==15
 {float k=floor(r.x*3.);q=.36+.34*k;a+=A*(k==1.?-1.:1.)*(1.15-.2*k);p=vec3(cos(a)*q,(r.z-.5)*(2.3-k*.45),sin(a)*q);}
#elif FORM==16
 {float t=fract(r.x+A*.07)*5.,i=floor(t),b=i*2.51327+1.5708,e=b+2.51327;t-=i;p=vec3(mix(vec2(cos(b),sin(b)),vec2(cos(e),sin(e)),t)*1.15,.12*sin(t*3.14159))+j*.13;}
#elif FORM==17
 {float t=u+A*.4,k=sin(t);p=vec3(16.*k*k*k,13.*cos(t)-5.*cos(2.*t)-2.*cos(3.*t)-cos(4.*t)+2.5,0.)/15.*mix(.72,1.,sqrt(r.y));p.xy*=1.+.07*sin(A*2.);p.z=j.z*.4;}
#elif FORM==18
 {float w=sin(A*1.4);if(r.x<.6){float f=acos(1.-r.x/.6*.95);a+=A*.35;p=vec3(cos(a)*sin(f)*(.92+.1*w),cos(f)*(.72-.08*w)+.2,sin(a)*sin(f)*(.92+.1*w));}else{float l=(r.x-.6)/.4;a=floor(r.y*9.)*.69813+A*.35+sin(l*5.-A*1.6)*.35;q=.62*(1.-.45*l)+.07*w;p=vec3(cos(a)*q,.2-l*1.3,sin(a)*q)+j*.07;}}
#else
 {float t=A*.55-r.x*4.6;p=vec3(1.75*sin(t),.62*sin(2.*t+.6),.7*cos(t))+vec3(j.x,j.y,j.z)*mix(.44,.08,r.x)*smoothstep(0.,.05,r.x+.01);}
#endif
 p=uTilt*p*R;p.x*=uWide;return p;}
// かけらの中心の位置。C=元の位置 r=乱数 z=大きさ
vec3 path(vec3 C,vec4 r,float z,float t){
 gO=vec3(centerOf(C.xy),0.);gTi=startOf(C,r);float a=max(0.,t-gTi),k=.9,D=(1.-exp(-k*a))/k;vec2 away=(C.xy-gO.xy)/(uH*.5);
 vec3 v=vec3((r.x-.5)*.35,(r.w-.35)*.3,(.15+.85*r.z)*uPush)*uH*.4;v.xy+=away/(.35+dot(away,away))*uBlast*uH*.5*(.4+r.z);v.z+=uBlast*uH*.25*r.y;v.x+=uSlide*uH*.6*(h1(floor((C.y-uFloor)/uH*9.)+3.)<.5?-1.:1.)*(.7+.5*r.z);
 vec3 p=C;p.x+=v.x*D;p.z+=v.z*D;
 float g=max(uGrav,.001),y=C.y,vy=v.y,q=a,fy=min(C.y,uFloor+z*.32+uPile*r.w*r.w*r.w);gLand=1e3;float used=0.;
 for(int i=0;i<4;i++){float th=(vy+sqrt(max(0.,vy*vy+2.*g*(y-fy))))/g;if(q<th){y+=vy*q-.5*g*q*q;q=0.;break;}if(i==0)gLand=th;q-=th;vy=(g*th-vy)*uBnc;y=fy;if(vy<.02*uH)break;}
 p.y=y;p+=wob(C*.6+r.xyz*9.,t)*uFloat*uH*.09*(1.-exp(-a*.8));
 float pre=smoothstep(gTi-uLead,gTi,t);p+=(vec3(h1(r.x*7.+floor(t*24.)),h1(r.y*5.+floor(t*24.)),0.)-vec3(.5,.5,0.))*pre*(1.-smoothstep(0.,.25,a))*uShake*uH*.006;
 float sp=max(uP.z-uP.y,.05),tg=uP.y+r.w*.42*sp;gW=qease((t-tg)/(.58*sp));if(a<=0.)gW=0.;
 if(gW>0.){vec3 o=gO+orbit(r,t);p=mix(p,o,gW);}
 float ds=max(uP.w-uP.z,.05),td=uP.z+ds*(mix(-.1,.62,uMelt)+.28*r.z);gE=clamp((t-td)/(.42*ds+.05),0.,1.);
 return p;}
mat3 turn(vec4 r,float t){
 float a=max(0.,t-gTi),l=min(a,gLand),w=(l+max(0.,min(a,gLand*1.5)-l)*.3)*(.5+1.6*r.y)*uSpin*(uGrav<uH*.12?.45:1.);
 w+=max(0.,t-uP.y)*(.6+1.6*r.z)*uSpin*smoothstep(uP.y,uP.z,t)*1.1;
 vec3 n=normalize(vec3(r.x-.5,r.y-.5,r.z-.5)*2.+vec3(.001,.3,0.));float c=cos(w),s=sin(w);vec3 m=n*(1.-c);
 return mat3(m.x*n.x+c,m.x*n.y+s*n.z,m.x*n.z-s*n.y,m.y*n.x-s*n.z,m.y*n.y+c,m.y*n.z+s*n.x,m.z*n.x+s*n.y,m.z*n.y-s*n.x,m.z*n.z+c);}
`;
