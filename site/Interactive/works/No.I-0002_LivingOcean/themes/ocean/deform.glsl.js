// 体の変形。入力 p は台紙の絵の座標（横幅＝1、左上が原点）。頭は左。
// 背骨にそって角度を足し合わせるので、体の長さは変わらず、根元から先へ遅れて動く。
export const DEFORM = `
const float PIVOT = 0.42, MID = 0.3278;
float wave(int k, float s){                 // 背骨の角度（頭→尾）
  float a = 0.0;
  if(k==1){ float t = smoothstep(0.30,0.95,s); a = (0.05+1.05*t)*0.72*sin(uPhase-5.2*s); }
  else if(k==2){ float t = smoothstep(0.34,1.0,s); a = (0.05+1.0*t)*0.62*sin(uPhase-5.6*s); }
  else if(k==4){ float t = smoothstep(0.55,1.0,s); a = 0.34*t*sin(uPhase*1.3-6.0*s); }
  else if(k==5){ a = 0.10*sin(uPhase-2.0*s)*smoothstep(0.15,0.8,abs(s-0.42)*2.0); }
  else if(k==6){ float t = smoothstep(0.55,1.0,s); a = 0.5*t*sin(uPhase-6.5*s)+0.08*sin(uPhase-3.0*s); }
  return a*uAmp;
}
float edge(float a){ return a-0.3*sin(2.0*a); }   // 真横から見た薄い姿は、すばやく通り過ぎる
vec2 swing(vec2 p, vec2 root, float ang){ float c=cos(ang), s=sin(ang); vec2 d=p-root; return root+vec2(c*d.x-s*d.y, s*d.x+c*d.y); }
// 戻り値：xyz＝位置（中心が原点、y下向き、z手前が正）、w＝面の傾き（陰影用）
vec4 deform(int k, vec2 p){
  float side = p.y < MID ? -1.0 : 1.0, v = abs(p.y-MID), z = 0.0, tilt = 0.0;
  if(k==3){                                 // クラゲ：傘が縮み、触手が遅れてついてくる
    float yy = p.y/0.6556, bell = smoothstep(0.02,0.5,yy), t = smoothstep(0.42,1.0,yy), x = p.x-0.5;
    x *= 1.0-(0.17*uPulse*bell)*(1.0-t*0.45)+0.05*(1.0-uPulse)*bell;
    float y = p.y-MID; y *= 1.0+0.07*uPulse*(1.0-t); y += -0.012*uPulse+t*0.035*sin(uPhase-2.3)-0.02*t;
    x += t*t*(0.045*sin(uPhase*0.5-4.2*yy+p.x*5.0)+0.03*sin(uTime*0.9-3.0*yy+uSeed*6.0));
    z = (0.25-x*x)*0.45*(1.0-t); tilt = x*1.5*(1.0-t)+0.3*t*sin(uPhase*0.5-4.0*yy+p.x*9.0);
    float c=cos(uYaw), s=sin(uYaw); return vec4(x*c+z*s, y, z*c-x*s, tilt+uYaw);
  }
  if(k==7){                                 // イソギンチャク：根元は動かず、先ほど大きく揺れる
    float h = clamp((0.632-p.y)/0.60,0.0,1.0), x = p.x-0.5, w = h*h, arm = smoothstep(0.38,0.8,h+abs(x)*0.5);
    float a = 0.34*sin(uPhase-2.4*h)+0.16*sin(uPhase*1.73-3.0*h+uSeed*6.0), b = sin(uPhase*1.31+x*13.0-3.5*h);
    x += w*(0.15*a)*uAmp + arm*0.022*b*uAmp; float y = p.y-MID + w*0.03*a*a + arm*0.014*cos(uPhase*1.17+x*15.0)*uAmp;
    return vec4(x, y, 0.06*b*arm, 0.5*a*w+0.35*b*arm);
  }
  if(k==5){                                 // ウミガメ：前肢で水をかき、甲羅の形は保つ
    float f = smoothstep(0.13,0.23,v)*(1.0-smoothstep(0.43,0.50,p.x)), r = smoothstep(0.10,0.20,v)*smoothstep(0.72,0.80,p.x);
    float st = sin(uPhase)*uAmp, lag = sin(uPhase-0.9*smoothstep(0.15,0.32,v))*uAmp;
    p = mix(p, swing(p, vec2(0.33,MID+side*0.13), -side*(0.42*lag+0.12)), f);
    p = mix(p, swing(p, vec2(0.75,MID+side*0.11), side*0.26*sin(uPhase+1.6)*uAmp), r);
    z = f*0.16*cos(uPhase-1.5*v*3.0)*uAmp*v*3.0; tilt = f*0.55*st;
  }
  if(k==6){                                 // エイ：翼の縁が前から後ろへ波打つ
    float w = smoothstep(0.03,0.32,v)*(1.0-smoothstep(0.62,0.72,p.x));
    float ph = uPhase-5.0*p.x-1.2*v*3.0; z = w*0.17*sin(ph)*uAmp; p.y = MID+side*v*(1.0-0.16*w*(0.5+0.5*sin(ph)*uAmp)); tilt = side*w*0.75*cos(ph)*uAmp;
  }
  if(k==4){                                 // イカ：噴射で胴が細くなり、腕がそろう
    float arm = smoothstep(0.60,0.95,p.x), mantle = smoothstep(0.05,0.3,p.x)*(1.0-smoothstep(0.5,0.62,p.x)), fin = (1.0-smoothstep(0.24,0.3,p.x))*smoothstep(0.08,0.2,v);
    float y = p.y-MID; y *= 1.0-0.13*uPulse*mantle-0.5*uPulse*arm+0.05*(1.0-uPulse)*mantle;
    y += arm*arm*0.035*sin(uPhase*1.1-7.0*p.x+y*16.0)*uAmp; z = fin*0.09*sin(uPhase*2.0-9.0*p.x); tilt = fin*0.6*cos(uPhase*2.0-9.0*p.x); p.y = MID+y;
  }
  if(k==1){ float fin = smoothstep(0.17,0.30,v)*(1.0-smoothstep(0.62,0.72,p.x)); p.x += fin*0.016*sin(uPhase*0.5+p.x*9.0); tilt = fin*0.3*sin(uPhase*0.5+p.x*12.0); }
  // 背骨の積分
  float X=0.0, Z=0.0, ds=(p.x-PIVOT)/10.0, ang=uYaw;
  for(int i=0;i<10;i++){ float s=PIVOT+ds*(float(i)+0.5); ang=edge(uYaw+uBend*(s-PIVOT)*1.6)+wave(k,s); X+=cos(ang)*ds; Z+=sin(ang)*ds; }
  X += -sin(ang)*z; Z += cos(ang)*z;
  X += cos(edge(uYaw))*(PIVOT-0.5);
  return vec4(X, p.y-MID, Z, tilt+sin(ang)*0.9);
}`;
