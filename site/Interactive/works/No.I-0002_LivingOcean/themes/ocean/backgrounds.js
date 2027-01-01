// 動く背景4種。水と光と砂はシェーダー、サンゴや海藻はここで描いた絵を揺らして置く。
// 海面・水平線・境界の線は描かない。座標は画面の高さ＝1、q.y は下向き。
const NOISE = `
float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float a=0.5, s=0.0; for(int i=0;i<5;i++){ s+=a*noise(p); p=mat2(1.6,1.2,-1.2,1.6)*p; a*=0.5; } return s; }
float caustic(vec2 p, float t){ float s=0.0; mat2 m=mat2(0.8,0.6,-0.6,0.8); for(int i=0;i<3;i++){ p=m*p*1.25+vec2(1.7,9.2); vec2 w=vec2(noise(p+t*0.35),noise(p+7.0-t*0.3)); float n=noise(p*1.1+w*1.6+t*0.12); s+=1.0-abs(n*2.0-1.0); } return pow(s/3.0,7.0)*4.2; }
// 上から差す光の束。上端をぼかして、水面の形は見せない
float rays(vec2 q, float t, float tilt){ float a=(q.x-uAspect*0.5)/(q.y+1.15)+tilt; float r=noise(vec2(a*7.0+t*0.05,t*0.07))*0.6+noise(vec2(a*17.0-t*0.06,t*0.1+4.0))*0.4; return smoothstep(0.42,0.95,r)*exp(-q.y*1.35); }
`;
const REEF = `
vec3 scene(vec2 q){
  float t=uTime; vec2 c=vec2(q.x-uAspect*0.5,q.y);
  vec3 col=mix(vec3(0.20,0.78,0.86),vec3(0.03,0.44,0.72),smoothstep(-0.1,0.55,q.y+0.10*fbm(vec2(c.x*0.9+t*0.01,q.y*1.3))));
  col=mix(col,vec3(0.02,0.26,0.52),smoothstep(0.42,0.88,q.y));
  col+=vec3(0.16,0.25,0.20)*exp(-dot(c*vec2(0.85,1.25),c*vec2(0.85,1.25))*2.2);
  col+=vec3(0.50,0.72,0.62)*rays(q,t,0.15)*0.55*uFx;
  // 遠くの礁。3枚の影を、ちがう速さで少しだけずらす
  for(int i=0;i<3;i++){ float k=float(i), d=0.5+k*0.5; float x=q.x*(1.5+k*0.7)+k*13.7+sin(t*0.03+k)*0.03*d;
    float h=0.60+k*0.085-0.17*fbm(vec2(x,k*3.1))-0.035*noise(vec2(x*9.0,k))-0.014*noise(vec2(x*31.0,k+5.0));
    float m=smoothstep(h-0.006,h+0.012,q.y); vec3 far=mix(vec3(0.05,0.47,0.70),vec3(0.05,0.30,0.50),k*0.5); far+=vec3(0.03,0.10,0.09)*(fbm(vec2(x*7.0,q.y*9.0+k))-0.4); far+=vec3(0.10,0.16,0.13)*caustic(vec2(x*3.0,q.y*6.0),t)*0.10*uFx; col=mix(col,far,m*(0.55+0.15*k)); }
  // 砂地。奥ほど細かく、光の網が渡っていく
  float sand=0.80+0.018*sin(q.x*2.1+1.0)+0.012*noise(vec2(q.x*5.0,2.0)); float g=smoothstep(sand-0.012,sand+0.03,q.y);
  float z=1.0/(0.10+max(q.y-sand,0.0)*1.7); vec2 f=vec2((q.x-uAspect*0.5)*z*0.55,z*1.6);
  vec3 s=mix(vec3(0.36,0.62,0.66),vec3(0.86,0.80,0.62),smoothstep(0.0,0.19,q.y-sand)); s*=0.80+0.16*fbm(f*3.0)+0.07*sin(f.y*9.0+4.0*fbm(f*1.5));
  s+=vec3(0.75,0.85,0.66)*caustic(f*vec2(1.5,1.1),t)*(0.08+0.14*uFx); return mix(col,s,g);
}`;
const OPEN = `
vec3 scene(vec2 q){
  float t=uTime; vec2 c=vec2(q.x-uAspect*0.58,q.y+0.12);
  float n=fbm(vec2(q.x*0.8-t*0.012,q.y*1.1+t*0.006));
  vec3 col=mix(vec3(0.06,0.50,0.84),vec3(0.015,0.17,0.48),smoothstep(0.0,0.72,q.y+0.22*(n-0.5)));
  col=mix(col,vec3(0.008,0.06,0.22),smoothstep(0.50,1.04,q.y));
  col+=vec3(0.30,0.62,0.78)*exp(-dot(c,c)*3.0)*0.62; col+=vec3(0.35,0.70,0.88)*rays(q,t*0.8,-0.25)*0.62*uFx;
  col+=vec3(0.02,0.09,0.14)*(fbm(vec2(q.x*1.6-t*0.03+n,q.y*2.6-t*0.01))-0.45)*1.5;
  float sand=0.865+0.026*sin(q.x*1.4+0.7)+0.014*sin(q.x*3.3+2.0), g=smoothstep(sand-0.025,sand+0.06,q.y);
  float z=1.0/(0.12+max(q.y-sand,0.0)*1.9); vec2 f=vec2((q.x-uAspect*0.5)*z*0.5,z*1.5);
  vec3 s=mix(vec3(0.02,0.16,0.38),vec3(0.16,0.42,0.60),smoothstep(0.0,0.13,q.y-sand)); s*=0.86+0.22*fbm(f*2.4)+0.07*sin(f.y*8.0+3.0*noise(f*1.7)); s+=vec3(0.25,0.50,0.60)*caustic(f*1.2,t*0.8)*0.20;
  return mix(col,s,g);
}`;
const DEEP = `
float cliff(float x, float k){ return 0.5*fbm(vec2(x*1.3+k*9.0,k))+0.12*noise(vec2(x*8.0,k*3.0)); }
vec3 scene(vec2 q){
  float t=uTime; vec2 c=vec2(q.x-uAspect*0.5,q.y-0.42);
  vec3 col=mix(vec3(0.016,0.13,0.25),vec3(0.005,0.026,0.075),smoothstep(0.05,0.95,length(c*vec2(0.62/max(uAspect*0.6,0.6),1.0))*1.5));
  col+=vec3(0.02,0.14,0.20)*fbm(vec2(q.x*1.2+t*0.012,q.y*1.6-t*0.008))*0.6;
  // 遠くで明滅する光
  for(int i=0;i<2;i++){ float k=float(i); vec2 p=q*(5.0+k*4.0)+vec2(t*0.02*(k+1.0),k*7.0), id=floor(p), f=fract(p)-0.5; float h=hash(id+k*17.0); vec2 o=(vec2(hash(id+3.1),hash(id+8.7))-0.5)*0.6; float b=pow(0.5+0.5*sin(t*(0.35+h*0.9)+h*40.0),5.0); float d=length(f-o); vec3 hue=mix(vec3(0.15,0.75,0.95),mix(vec3(0.35,0.95,0.65),vec3(0.55,0.40,1.0),hash(id+5.5)),step(0.4,h)); col+=hue*b*step(0.62,h)*(0.0016/(d*d+0.0022))*(0.42-0.12*k)*smoothstep(0.5,0.2,d); }
  // 暗い岩棚。左右から張り出す
  for(int i=0;i<3;i++){ float k=float(i), e=uAspect*(0.26-0.055*k), w=cliff(q.y*2.0+k*3.0,k+1.0)*0.5*min(1.0,uAspect); float side=min(q.x,uAspect-q.x)+(q.x>uAspect*0.5?0.03:0.0);
    float m=smoothstep(0.018,-0.012,side-e*0.55-w+0.17+0.10*(0.7-q.y)); float lay=fbm(vec2(q.x*3.0+k,q.y*13.0+2.0*noise(q*3.0))); vec3 r=mix(vec3(0.012,0.085,0.15),vec3(0.005,0.026,0.052),k*0.5); r+=vec3(0.02,0.10,0.13)*smoothstep(0.55,0.8,lay)*(1.0-0.3*k); col=mix(col,r,m*0.92); }
  float sand=0.855+0.03*fbm(vec2(q.x*2.2,4.0)), g=smoothstep(sand-0.014,sand+0.03,q.y); vec2 f=vec2(q.x*4.0,(q.y-sand)*26.0);
  vec3 s=mix(vec3(0.016,0.085,0.13),vec3(0.035,0.14,0.19),smoothstep(0.0,0.12,q.y-sand))*(0.62+0.7*fbm(f)); s+=vec3(0.05,0.35,0.42)*pow(noise(vec2(q.x*3.0-t*0.10,q.y*6.0+t*0.03)),4.0)*0.5*uFx;
  return mix(col,s,g);
}`;
const MATH = `
vec3 scene(vec2 q){
  float t=uTime; float x=q.x-uAspect*0.5; vec3 col=mix(vec3(0.05,0.10,0.34),vec3(0.015,0.02,0.11),smoothstep(0.0,0.9,q.y));
  col+=vec3(0.06,0.10,0.30)*exp(-(x*x*0.8+(q.y-0.35)*(q.y-0.35)*4.0)*1.6); float px=1.0/uRes.y;
  // 位相を少しずつずらした周期関数の曲線群
  for(int g=0;g<3;g++){ float k=float(g), a=0.5+0.5*sin(t*0.06+k*2.1); float yy=q.y-0.20-k*0.19;
    float w=0.085*sin(x*(2.1+k*0.6)+t*(0.16+0.05*k)+k*1.7)+0.045*sin(x*(4.7-k)-t*0.21+k); float amp=0.11*(0.35+0.65*pow(abs(sin(x*(0.95+0.2*k)-t*0.07+k*1.3)),1.3))+0.006;
    float u=(yy-w)/amp; float n=13.0, band=u*n; float id=floor(band+0.5), d=abs(band-id)*amp/n; float in_=step(abs(id),n);
    float line=smoothstep(px*1.7,px*0.3,d)+0.28*exp(-d*260.0); vec3 hue=mix(mix(vec3(0.15,0.85,1.0),vec3(0.55,0.42,1.0),0.5+0.5*id/n),vec3(1.0,0.42,0.72),0.5*a*(0.5+0.5*sin(x*1.3+k*2.0))); col+=hue*line*in_*(0.40-0.07*k)*(1.0-0.55*abs(id)/n); }
  // 幾何模様の海底。重なる輪が、波の式で順に光る
  float s0=0.80, g=smoothstep(s0-0.01,s0+0.05,q.y); float z=1.0/(0.13+max(q.y-s0,0.0)*1.75); vec2 f=vec2(x*z*1.5,z*2.1);
  float best=0.0; vec2 cell=vec2(1.0,0.5); for(int j=2;j>=-1;j--){ float row=floor(f.y/cell.y)+float(j); vec2 o=vec2(mod(row,2.0)*0.5,0.0); float cx=floor(f.x-o.x+0.5)+o.x; vec2 d=vec2(f.x-cx,f.y-row*cell.y); float r=length(d); if(r<0.56){ float ring=abs(fract(r*7.0)-0.5); float e=z*px*9.0; best=smoothstep(0.16+e,0.10,ring)*(0.45+0.55*sin(cx*0.9+row*0.7-t*0.7)); } }
  vec3 fl=mix(vec3(0.03,0.05,0.22),vec3(0.05,0.14,0.38),smoothstep(0.0,0.2,q.y-s0))+mix(vec3(0.20,0.55,0.95),vec3(0.75,0.45,1.0),0.5+0.5*sin(f.x*0.4+t*0.1))*max(best,0.0)*0.55*smoothstep(0.0,0.05,q.y-s0);
  return mix(col,fl,g);
}`;

// fog：奥の生き物にかかる水の色、light：光の網の強さ、dust：漂う粒の色と量
export const BACKGROUNDS = {
  reef: { en: 'Coral Reef', ja: 'サンゴ礁', frag: NOISE + REEF, fog: [0.07, 0.48, 0.70], light: 0.34, dim: 1, dust: { color: [0.85, 1, 0.95], alpha: 0.34, count: 260, drift: [0.008, -0.004] }, swatch: ['#35c6d8', '#0a6fb0', '#e0c99c'] },
  open: { en: 'Open Ocean', ja: '大海原', frag: NOISE + OPEN, fog: [0.03, 0.27, 0.60], light: 0.26, dim: 0.98, dust: { color: [0.75, 0.93, 1], alpha: 0.5, count: 520, drift: [0.03, 0.002] }, swatch: ['#1389d8', '#07398a', '#030f38'] },
  deep: { en: 'Deep Ocean', ja: '深海', frag: NOISE + DEEP, fog: [0.02, 0.15, 0.25], light: 0.05, dim: 0.94, dust: { color: [0.35, 0.95, 1], alpha: 0.95, count: 420, drift: [0.004, -0.007], glow: 1 }, swatch: ['#04202f', '#020a16', '#3fe0ea'] },
  math: { en: 'Mathematical Ocean', ja: '数学の海', frag: NOISE + MATH, fog: [0.07, 0.11, 0.38], light: 0.12, dim: 0.96, dust: { color: [0.75, 0.8, 1], alpha: 0.5, count: 240, drift: [0.006, -0.005] }, swatch: ['#1a2a78', '#5b6cff', '#ff6fb8'] },
};

// ---------- サンゴ・海藻・岩の絵（1枚 S×S、根元は下端の中央） ----------
export const S = 640;
function random(seed) { let s = seed * 2654435761 >>> 0 || 1; return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return (s >>> 0) / 4294967296; }; }
const shade = (hex, k) => { const n = parseInt(hex.slice(1), 16), f = (v) => Math.max(0, Math.min(255, k > 0 ? v + (255 - v) * k : v * (1 + k))) | 0; return `rgb(${f(n >> 16)},${f(n >> 8 & 255)},${f(n & 255)})`; };
// 同じ線を「影→色→光」の3回、少しずつずらして重ねて丸みを出す
function stroke3(g, lines, color) {
  for (const [dx, w, c] of [[0, 1.16, shade(color, -0.45)], [-0.05, 0.92, color], [-0.17, 0.42, shade(color, 0.32)], [-0.24, 0.14, shade(color, 0.66)]]) {
    g.strokeStyle = c; g.lineCap = g.lineJoin = 'round';
    for (const l of lines) { g.lineWidth = Math.max(1, l.w * w); g.beginPath(); l.p.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x + l.w * dx, y + l.w * dx * 0.5)); g.stroke(); }
  }
}
const PAINT = {
  branch(g, r, c) {
    const lines = [], tips = [];
    const grow = (x, y, a, len, w, n) => { const p = [[x, y]]; for (let i = 0; i < 4; i++) { a += (r() - 0.5) * 0.24; x += Math.cos(a) * len / 4; y += Math.sin(a) * len / 4; p.push([x, y]); } lines.push({ p, w }); if (n) for (let i = 0, m = r() < 0.3 ? 3 : 2; i < m; i++) grow(x, y, a + (i - (m - 1) / 2) * (0.62 + r() * 0.3) - (a + Math.PI / 2) * 0.25, len * (0.72 + r() * 0.14), w * 0.76, n - 1); else tips.push([x, y, w]); };
    for (let i = 0; i < 4; i++) grow(S / 2 + (i - 1.5) * 42, S - 6, -Math.PI / 2 + (i - 1.5) * 0.3, 135 + r() * 30, 40, 3);
    lines.sort((a, b) => b.w - a.w); stroke3(g, lines, c); for (const [x, y, w] of tips) { g.fillStyle = shade(c, 0.72); g.beginPath(); g.arc(x - 1, y - 2, w * 0.42, 0, 7); g.fill(); }
  },
  fan(g, r, c) {
    const lines = []; const grow = (x, y, a, len, w, n) => { const p = [[x, y]]; for (let i = 0; i < 3; i++) { a += (r() - 0.5) * 0.2; x += Math.cos(a) * len / 3; y += Math.sin(a) * len / 3; p.push([x, y]); } lines.push({ p, w }); if (n) for (const d of [-1, 1]) grow(x, y, a + d * (0.2 + r() * 0.22), len * (0.82 + r() * 0.1), Math.max(3.2, w * 0.7), n - 1); };
    for (let i = 0; i < 3; i++) grow(S / 2 + (i - 1) * 10, S - 4, -Math.PI / 2 + (i - 1) * 0.5, 104, 19, 6); stroke3(g, lines, c);
  },
  tube(g, r, c) {
    const n = 7, list = Array.from({ length: n }, (_, i) => ({ x: S / 2 + (i - 3) * 62 + (r() - 0.5) * 30, h: 190 + r() * 300 - Math.abs(i - 3) * 34, w: 36 + r() * 20, l: (i - 3) * 9 })).sort((a, b) => b.h - a.h);
    for (const t of list) { const x1 = t.x + t.l, y1 = S - t.h, q = g.createLinearGradient(t.x - t.w, 0, t.x + t.w, 0); q.addColorStop(0, shade(c, 0.45)); q.addColorStop(0.4, c); q.addColorStop(1, shade(c, -0.55)); g.fillStyle = q; g.beginPath(); g.moveTo(t.x - t.w * 0.7, S + 8); g.bezierCurveTo(t.x - t.w, S - t.h * 0.4, x1 - t.w * 0.8, S - t.h * 0.7, x1 - t.w, y1); g.lineTo(x1 + t.w, y1); g.bezierCurveTo(x1 + t.w * 0.8, S - t.h * 0.7, t.x + t.w, S - t.h * 0.4, t.x + t.w * 0.7, S + 8); g.fill();
      g.fillStyle = shade(c, 0.5); g.beginPath(); g.ellipse(x1, y1, t.w, t.w * 0.36, 0, 0, 7); g.fill(); g.fillStyle = shade(c, -0.72); g.beginPath(); g.ellipse(x1, y1 + 2, t.w * 0.72, t.w * 0.23, 0, 0, 7); g.fill();
      g.fillStyle = shade(c, 0.55); g.globalAlpha = 0.5; for (let i = 0; i < 22; i++) { g.beginPath(); g.arc(t.x + t.l * 0.5 + (r() - 0.6) * t.w * 1.2, S - r() * t.h * 0.88, 2 + r() * 2.5, 0, 7); g.fill(); } g.globalAlpha = 1; }
  },
  brain(g, r, c) {
    const R = 270, cy = S + 40; g.save(); g.beginPath(); for (let i = 0; i <= 40; i++) { const a = Math.PI + i / 40 * Math.PI, k = R * (1 + 0.035 * Math.sin(a * 7 + r()) ); g.lineTo(S / 2 + Math.cos(a) * k * 1.08, cy + Math.sin(a) * k); } g.closePath(); const q = g.createRadialGradient(S / 2 - 80, cy - R * 0.85, 20, S / 2, cy - 60, R * 1.15); q.addColorStop(0, shade(c, 0.5)); q.addColorStop(0.45, c); q.addColorStop(1, shade(c, -0.6)); g.fillStyle = q; g.fill(); g.clip();
    const ph = r() * 9; for (const [o, w, col] of [[3, 9, shade(c, -0.5)], [-3, 4.5, shade(c, 0.5)]]) { g.strokeStyle = col; g.lineWidth = w; g.globalAlpha = 0.75; for (let k = -16; k < 17; k++) { g.beginPath(); for (let i = 0; i <= 90; i++) { const v = i / 90 * Math.PI, u = k * 0.17 + 0.085 * Math.sin(v * 17 + k * 1.9 + ph) + 0.04 * Math.sin(v * 31 + k * 4); const sx = Math.sin(Math.max(-1.5, Math.min(1.5, u))) * R * 1.08, sy = cy - Math.cos(Math.max(-1.5, Math.min(1.5, u))) * R * Math.sin(v) * 1; g.lineTo(S / 2 + sx * (0.35 + 0.65 * Math.sin(v)) + Math.cos(v) * R * 0.5, sy + o); } g.stroke(); } } g.restore();
  },
  table(g, r, c) {
    for (let k = 0; k < 3; k++) { const y = S - 130 - k * 118 + r() * 20, w = 250 - k * 48 + r() * 24, x = S / 2 + (k % 2 ? 46 : -34) * (k ? 1 : 0); stroke3(g, [{ p: [[S / 2 + (k % 2 ? 14 : -10), S + 4], [x * 0.5 + S / 4, y + 70], [x, y + 6]], w: 44 - k * 7 }], shade2(c, -0.3));
      const q = g.createLinearGradient(0, y - 26, 0, y + 46); q.addColorStop(0, shade(c, 0.4)); q.addColorStop(0.35, c); q.addColorStop(1, shade(c, -0.62)); g.fillStyle = q; g.beginPath(); for (let i = 0; i <= 60; i++) { const a = i / 60 * Math.PI * 2; g.lineTo(x + Math.cos(a) * w * (1 + 0.04 * Math.sin(a * 9 + k)), y + Math.sin(a) * (Math.sin(a) > 0 ? 40 : 24)); } g.fill();
      for (let i = 0; i < 90; i++) { const a = r() * 7, d = Math.sqrt(r()); g.fillStyle = shade(c, 0.35 + r() * 0.4); g.beginPath(); g.arc(x + Math.cos(a) * w * 0.94 * d, y - 6 + Math.sin(a) * 17 * d, 3 + r() * 4, 0, 7); g.fill(); } }
  },
  bubble(g, r, c) { const list = Array.from({ length: 46 }, () => { const a = Math.PI + r() * Math.PI, d = Math.sqrt(r()) * 225; return [S / 2 + Math.cos(a) * d * 1.1, S - 30 + Math.sin(a) * d * 1.15, 34 + r() * 30]; }).sort((a, b) => a[1] - b[1]); for (const [x, y, w] of list) { const q = g.createRadialGradient(x - w * 0.35, y - w * 0.45, w * 0.08, x, y, w); q.addColorStop(0, shade(c, 0.78)); q.addColorStop(0.45, c); q.addColorStop(1, shade(c, -0.5)); g.fillStyle = q; g.beginPath(); g.arc(x, y, w, 0, 7); g.fill(); } },
  weed(g, r, c) { for (let k = 0; k < 9; k++) { const x0 = S / 2 + (k - 4) * 27 + (r() - 0.5) * 14, h = S * (0.5 + r() * 0.44), ph = r() * 6, w = 13 + r() * 9, L = [], R = []; for (let i = 0; i <= 26; i++) { const t = i / 26, x = x0 + (k - 4) * 15 * t + Math.sin(t * 7 + ph) * 15 * t, hw = w * Math.sin(Math.min(1, t * 1.02 + 0.14) * Math.PI) ** 0.6 * (1 + 0.16 * Math.sin(t * 34)); L.push([x - hw, S - t * h]); R.unshift([x + hw, S - t * h]); } const q = g.createLinearGradient(0, S, 0, S - h); q.addColorStop(0, shade(c, -0.6)); q.addColorStop(0.6, c); q.addColorStop(1, shade(c, 0.4)); g.fillStyle = q; g.beginPath(); for (const p of [...L, ...R]) g.lineTo(...p); g.fill(); g.strokeStyle = shade(c, 0.35); g.globalAlpha = 0.5; g.lineWidth = 2.5; g.beginPath(); L.forEach((p, i) => g.lineTo((p[0] + R[R.length - 1 - i][0]) / 2, p[1])); g.stroke(); g.globalAlpha = 1; } },
  grass(g, r, c) { for (let k = 0; k < 34; k++) { const x0 = S / 2 + (r() - 0.5) * 330, h = 120 + r() * 300, l = (r() - 0.5) * 120; g.strokeStyle = shade(c, r() * 0.7 - 0.4); g.lineWidth = 7 + r() * 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(x0, S + 4); g.quadraticCurveTo(x0 + l * 0.1, S - h * 0.6, x0 + l, S - h); g.stroke(); } },
  rock(g, r, c) {
    const pts = [], n = 15; for (let i = 0; i <= n; i++) { const a = Math.PI + i / n * Math.PI; pts.push([S / 2 + Math.cos(a) * 300 * (0.93 + r() * 0.1), S + 20 + Math.sin(a) * (250 + r() * 130)]); }
    g.save(); g.beginPath(); g.moveTo(0, S + 20); pts.forEach((p, i) => { const q = pts[i + 1] || p; g.quadraticCurveTo(p[0], p[1], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2); }); g.lineTo(S, S + 20); g.closePath(); const q = g.createLinearGradient(0, S - 360, 60, S); q.addColorStop(0, shade(c, 0.35)); q.addColorStop(0.4, c); q.addColorStop(1, shade(c, -0.7)); g.fillStyle = q; g.fill(); g.clip();
    for (let i = 0; i < 240; i++) { g.globalAlpha = 0.09 + r() * 0.13; g.fillStyle = r() < 0.5 ? '#000' : shade(c, 0.6); g.beginPath(); g.ellipse(r() * S, S - r() * 380, 8 + r() * 44, 5 + r() * 16, r() * 0.8 - 0.4, 0, 7); g.fill(); } g.globalAlpha = 1; g.restore();
  },
  // 深海：光る管虫
  glow(g, r, c) { g.shadowColor = c; for (let k = 0; k < 11; k++) { const x0 = S / 2 + (k - 5) * 30 + (r() - 0.5) * 16, h = 150 + r() * 330, x1 = x0 + (k - 5) * 13 + (r() - 0.5) * 40; g.shadowBlur = 0; g.lineCap = 'round'; g.strokeStyle = shade(c, -0.84); g.lineWidth = 15; g.beginPath(); g.moveTo(x0, S + 4); g.quadraticCurveTo(x0, S - h * 0.6, x1, S - h); g.stroke(); g.strokeStyle = shade(c, -0.55); g.lineWidth = 4; g.stroke(); g.shadowBlur = 34; g.fillStyle = shade(c, 0.35); for (let i = 0; i < 9; i++) { const a = -Math.PI * (0.06 + i / 9 * 0.98); g.beginPath(); g.ellipse(x1 + Math.cos(a) * 15, S - h + Math.sin(a) * 17, 14, 4.2, a, 0, 7); g.fill(); } } },
  // 数学：黄金角の円盤、正多角形の入れ子、分岐図形
  phyllo(g, r, c) { stroke3(g, [{ p: [[S / 2, S + 4], [S / 2 + 8, S - 250]], w: 14 }], c); const cx = S / 2 + 8, cy = S - 375; for (let i = 430; i > 0; i--) { const a = i * 2.399963, d = 9.9 * Math.sqrt(i); g.fillStyle = `hsl(${200 + i * 0.3 + r() * 6} 95% ${78 - i * 0.07}%)`; g.globalAlpha = 0.95; g.beginPath(); g.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d, 1.8 + 3.8 * (i / 430), 0, 7); g.fill(); } g.globalAlpha = 1; },
  nest(g, r, c) { const n = 5 + (r() * 3 | 0), cx = S / 2, cy = S - 300; stroke3(g, [{ p: [[cx, S + 4], [cx, cy + 190]], w: 10 }], c); g.lineWidth = 4.5; g.lineJoin = 'round'; for (let k = 0; k < 20; k++) { const R = 250 * 0.89 ** k, a0 = k * 0.13; g.strokeStyle = `hsl(${270 + k * 6} 95% ${62 + k}%)`; g.beginPath(); for (let i = 0; i <= n; i++) { const a = a0 + i / n * Math.PI * 2 - Math.PI / 2; g.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R); } g.stroke(); } },
  tree(g, r, c) { const go = (x, y, a, l, n) => { const x1 = x + Math.cos(a) * l, y1 = y + Math.sin(a) * l; g.strokeStyle = `hsl(${185 + n * 17} 95% ${78 - n * 3}%)`; g.lineWidth = 1.5 + n * 1.15; g.beginPath(); g.moveTo(x, y); g.lineTo(x1, y1); g.stroke(); if (n) { go(x1, y1, a - 0.47, l * 0.76, n - 1); go(x1, y1, a + 0.47, l * 0.76, n - 1); } }; g.lineCap = 'round'; go(S / 2, S + 4, -Math.PI / 2, 155, 8); },
};
const shade2 = (hex, k) => { const n = parseInt(hex.slice(1), 16), f = (v) => Math.max(0, v * (1 + k)) | 0; return '#' + [n >> 16, n >> 8 & 255, n & 255].map((v) => f(v).toString(16).padStart(2, '0')).join(''); };

const SETS = {
  reef: [['rock', '#4d6f86', 1], ['rock', '#5f6a86', 2], ['branch', '#ff6f61', 3], ['branch', '#ffb13d', 4], ['branch', '#c86bd6', 5], ['fan', '#e8487f', 6], ['fan', '#8f5bd8', 7], ['tube', '#f6a821', 8], ['tube', '#b45cd0', 9], ['brain', '#58b886', 10], ['brain', '#d8a34a', 11], ['table', '#37a9a0', 12], ['bubble', '#f58fb0', 13], ['weed', '#3aa35c', 14], ['weed', '#8fae2f', 15], ['grass', '#4dbb7c', 16]],
  open: [['rock', '#1f4c77', 1], ['rock', '#234a80', 2], ['weed', '#1f7a86', 3], ['grass', '#2a8c96', 4], ['fan', '#4a63b8', 5]],
  deep: [['rock', '#0c2733', 1], ['rock', '#0b1f30', 2], ['glow', '#3fe6ef', 3], ['glow', '#8f7bff', 4], ['glow', '#54f0a8', 5]],
  math: [['phyllo', '#7c8cff', 1], ['nest', '#8a6cff', 2], ['tree', '#5fd0ff', 3], ['nest', '#8a6cff', 7]],
};
// 置く物の一覧。x・y・h は画面の高さ＝1、z は手前0〜奥1。sway は先端の揺れ
function layout(id, aspect) {
  const r = random(id.length * 77 + 5), out = [], set = SETS[id], pick = (...k) => { const c = set.map((s, i) => k.includes(s[0]) ? i : -1).filter((i) => i >= 0); return c[r() * c.length | 0]; };
  const SW = { weed: 0.10, grass: 0.09, fan: 0.035, branch: 0.008, glow: 0.05, tree: 0.03, phyllo: 0.035, nest: 0.02 }, add = (image, x, y, h, z) => out.push({ image, x, y, h, z, sway: SW[set[image][0]] || 0, flip: r() < 0.5 ? -1 : 1, seed: r() });
  const row = (gap, fn) => { for (let x = -0.08; x < aspect + 0.08; x += gap * (0.72 + r() * 0.56)) fn(x); };
  const edge = (x) => Math.pow(Math.min(1, Math.abs(x - aspect / 2) / (aspect / 2)), 1.6);
  if (id === 'reef') {
    row(0.17, (x) => add(pick('rock', 'brain', 'table', 'branch', 'fan'), x, 0.835, 0.10 + 0.13 * edge(x) + r() * 0.05, 0.96));
    row(0.13, (x) => add(pick('branch', 'fan', 'tube', 'weed', 'bubble', 'table'), x, 0.868, 0.08 + 0.16 * edge(x) * (0.5 + r()), 0.78));
    row(0.16, (x) => { if (edge(x) > 0.16 || r() < 0.3) add(pick('branch', 'tube', 'brain', 'bubble', 'grass', 'weed'), x, 0.915, 0.07 + 0.25 * edge(x) * (0.55 + r() * 0.6), 0.55); });
    for (const s of [0, 1]) { const at = (d) => s ? aspect - d : d, u = Math.min(1, aspect / 1.5); add(pick('rock'), at(0.01), 1.05, 0.24 * u, 0.06); add(pick('weed'), at(0.05 * u), 1.03, 0.38 * u, 0.05); add(pick('branch'), at(0), 1.02, 0.28 * u, 0.04); add(pick('tube'), at(0.15 * u), 1.05, 0.13 * u, 0.03); add(pick('bubble', 'brain'), at(0.25 * u), 1.055, 0.10 * u, 0.02); }
  } else if (id === 'open') {
    row(0.5, (x) => add(pick('rock'), x, 0.905, 0.05 + r() * 0.07, 0.93)); row(0.34, (x) => { if (edge(x) > 0.25) add(pick('grass', 'weed', 'fan'), x, 0.92, 0.07 + 0.1 * r(), 0.72); });
    for (const s of [0, 1]) { const at = (d) => s ? aspect - d : d, u = Math.min(1, aspect / 1.5); add(pick('rock'), at(0.02), 1.05, 0.2 * u, 0.06); add(pick('weed'), at(0.05 * u), 1.03, 0.26 * u, 0.05); }
  } else if (id === 'deep') {
    row(0.24, (x) => add(pick('rock'), x, 0.895, 0.08 + 0.1 * edge(x), 0.9)); row(0.24, (x) => { if (edge(x) > 0.08 || r() < 0.4) add(pick('glow'), x, 0.90, 0.07 + 0.10 * r(), 0.7); });
    for (const s of [0, 1]) { const at = (d) => s ? aspect - d : d, u = Math.min(1, aspect / 1.5); add(pick('rock'), at(0.02), 1.06, 0.26 * u, 0.06); add(pick('glow'), at(0.08 * u), 1.03, 0.22 * u, 0.05); add(pick('glow'), at(0.01), 1.02, 0.32 * u, 0.04); }
  } else {
    row(0.26, (x) => { if (edge(x) > 0.1 || r() < 0.35) add(pick('tree', 'nest', 'phyllo'), x, 0.875, 0.09 + 0.10 * edge(x) * (0.6 + r() * 0.5), 0.8); });
    for (const s of [0, 1]) { const at = (d) => s ? aspect - d : d, u = Math.min(1, aspect / 1.5); add(pick('tree'), at(0.01), 1.02, 0.34 * u, 0.06); add(pick('phyllo'), at(0.12 * u), 1.03, 0.2 * u, 0.05); add(pick('nest'), at(0), 1.05, 0.2 * u, 0.04); }
  }
  return out.sort((a, b) => b.z - a.z);
}
function paint([kind, color, seed]) {
  const c = new OffscreenCanvas(S, S), g = c.getContext('2d'), r = random(seed * 31 + 7);
  g.translate(S * 0.09, S * 0.18); g.scale(0.82, 0.82); PAINT[kind](g, r, color); g.setTransform(1, 0, 0, 1, 0, 0);
  if (!['glow', 'phyllo', 'nest', 'tree'].includes(kind)) { const q = g.createLinearGradient(0, S * 0.1, 0, S); q.addColorStop(0, 'rgba(210,255,250,.20)'); q.addColorStop(0.5, 'rgba(20,80,120,0)'); q.addColorStop(1, 'rgba(4,30,70,.55)'); g.globalCompositeOperation = 'source-atop'; g.fillStyle = q; g.fillRect(0, 0, S, S); }
  return c;
}
export const scenery = { S, images: (id) => SETS[id].map(paint), layout };
