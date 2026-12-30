// 動きの式。かけら・粒のどちらも、頂点シェーダーの中で「時刻 → 位置」を直接求める。
// 前のコマに頼らないので、どこへシークしても、逆再生しても、書き出しと同じ絵になる
export const FORMS={sphere:'球',disc:'銀河（円盤）',tornado:'竜巻',torus:'輪',helix:'二重らせん',atom:'交わる輪'};
export const ENDS={stars:'建物いっぱいの星くず',dust:'ちりになって消える',burst:'はじけ飛ぶ',implode:'一点に吸い込まれる',rise:'舞い上がる',lines:'窓と輪郭に集まる'};
export const ORDERS={top:'上から',bottom:'下から',center:'中央から',edge:'外側から',left:'左から',right:'右から',random:'ばらばら'};
export const MOTION=`
uniform float uT,uH,uFloor,uGrav,uPush,uBlast,uBnc,uPile,uFloat,uSpin,uSpread,uTurns,uAcc,uDiff,uRad,uWide,uSqz,uShake,uLead,uMelt,uSmall,uBack,uL;
uniform vec4 uP,uBox;uniform int uForm,uEnd,uOrd,uNc;uniform vec2 uCs[5];uniform mat3 uTilt;
float gTi,gW,gLand,gE;vec3 gO;
float h1(float n){return fract(sin(n*91.345)*47453.5453);}
vec3 wob(vec3 p,float t){return vec3(sin(p.y*1.3+t*.9)+sin(p.z*2.1-t*.7+1.7),sin(p.z*1.1+t*.8+.6)+sin(p.x*1.9-t*.6),sin(p.x*1.2+t*.7+2.4)+sin(p.y*2.3-t*.9))*.5;}
float qease(float x){x=clamp(x,0.,1.);return x*x*x*(x*(x*6.-15.)+10.);}
vec2 centerOf(vec2 c){vec2 o=uCs[0];float d=1e9;for(int i=0;i<5;i++){if(i>=uNc)break;float q=abs(c.x-uCs[i].x);if(q<d){d=q;o=uCs[i];}}return o;}
float startOf(vec3 C,vec4 r){vec2 u=(C.xy-uBox.xy)/uBox.zw;float d=clamp(length(C.xy-gO.xy)/(.5*uBox.z/float(uNc)+uBox.w*.2),0.,1.),o=uOrd==0?.5-u.y:uOrd==1?.5+u.y:uOrd==2?d:uOrd==3?1.-d:uOrd==4?.5+u.x:uOrd==5?.5-u.x:r.y;
 return uP.x+clamp(o*.78+r.x*.22,0.,1.)*uSpread*max(uP.y-uP.x,.05)*.8;}
float angOf(float t){float s=max(0.,t-uP.y)/max(uP.w-uP.y,.05);return 6.28318*uTurns*s*mix(1.,s,uAcc);}
// 渦の中での位置
vec3 orbit(vec4 r,float t){
 float A=uBack>.5?2.*angOf(uL)-angOf(t):angOf(t),s=clamp((t-uP.z)/max(uP.w-uP.z,.05),0.,1.),R=uRad*mix(1.25,1.,qease((t-uP.y)/max(uP.z-uP.y,.05)))*mix(1.,uSqz,s*s),a=r.y*6.28318,q;vec3 p;
 if(uForm==0){float y=2.*r.x-1.,k=sqrt(max(0.,1.-y*y)),m=.5+.5*sqrt(r.z);a+=A*mix(1.,.7+.6*k,uDiff);p=vec3(cos(a)*k,y,sin(a)*k)*m;}
 else if(uForm==1){q=sqrt(mix(.03,1.,r.x));a=floor(r.y*2.)*3.14159+(fract(r.y*2.)-.5)*mix(2.2,1.25,q)-log(q)*2.1*(uTurns<0.?-1.:1.)+A*mix(1.,.8/(.45+q),uDiff*.45);p=vec3(cos(a)*q*1.35,(r.z-.5)*.2*(1.3-q),sin(a)*q*1.35);}
 else if(uForm==2){q=mix(.2,1.,pow(r.x,1.4));a+=A*mix(1.,.6/(.25+q),uDiff);p=vec3(cos(a)*q+sin(A*.35+r.x*4.)*.13,(r.x-.5)*2.3,sin(a)*q);}
 else if(uForm==3){float b=r.x*6.28318+A*2.;q=.86+.3*sqrt(r.z)*cos(b);a+=A;p=vec3(cos(a)*q*1.1,.3*sqrt(r.z)*sin(b),sin(a)*q*1.1);}
 else if(uForm==4){q=.34+.08*(r.z-.5);a=(r.y<.5?0.:3.14159)+(r.x-.5)*8.+A+(r.w-.5)*.5;p=vec3(cos(a)*q,(r.x-.5)*3.,sin(a)*q);}
 else{float k=floor(r.x*3.);q=1.+.1*(r.z-.5);a+=A*(1.+k*.18);p=vec3(cos(a)*q,.09*(r.w-.5),sin(a)*q);float g=k*2.0944+A*.12,c=cos(1.15),d=sin(1.15);p=vec3(p.x,p.y*c-p.z*d,p.y*d+p.z*c);p=vec3(p.x*cos(g)-p.y*sin(g),p.x*sin(g)+p.y*cos(g),p.z);}
 p=uTilt*p*R;p.x*=uWide;return p;}
// かけらの中心の位置。C=元の位置 r=乱数 z=大きさ
vec3 path(vec3 C,vec4 r,float z,float t){
 gO=vec3(centerOf(C.xy),0.);gTi=startOf(C,r);float a=max(0.,t-gTi),k=.9,D=(1.-exp(-k*a))/k;vec2 away=(C.xy-gO.xy)/(uH*.5);
 vec3 v=vec3((r.x-.5)*.35,(r.w-.35)*.3,(.15+.85*r.z)*uPush)*uH*.4;v.xy+=away/(.35+dot(away,away))*uBlast*uH*.5*(.4+r.z);v.z+=uBlast*uH*.25*r.y;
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
