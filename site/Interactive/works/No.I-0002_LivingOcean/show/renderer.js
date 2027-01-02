import { placeBuilding } from '../core/building.js';
import { WarpGL } from '../core/warp-gl.js';
// 上映画面の描画（WebGL2）。テーマから背景・変形・置物を受け取り、作品を奥から順に重ねる。
const VERT = `#version 300 es
in vec2 aP; out vec2 vUv; void main(){ vUv=aP; gl_Position=vec4(aP*2.0-1.0,0.0,1.0); }`;
const HEAD = `#version 300 es
precision highp float; in vec2 vUv; out vec4 o;`;
const MID = 0.3278;
const CREATURE_V = (deform) => `#version 300 es
precision highp float;
in vec2 aP; out vec2 vUv; out float vTilt; out vec2 vAt;
uniform int uKind; uniform vec2 uPos; uniform float uSize,uYaw,uBend,uRoll,uPhase,uAmp,uPulse,uTime,uSeed,uAspect;
${deform}
void main(){
  vec4 d=deform(uKind,aP); vUv=vec2(aP.x,aP.y/0.6556); vTilt=d.w;
  float c=cos(uRoll), s=sin(uRoll); vec2 q=vec2(c*d.x-s*d.y, s*d.x+c*d.y)*(1.0/(1.0+d.z*0.55));
  vec2 w=uPos+q*uSize; vAt=w; gl_Position=vec4(w.x/uAspect*2.0-1.0, 1.0-w.y*2.0, 0.0, 1.0);
}`;
const CREATURE_F = `#version 300 es
precision highp float; in vec2 vUv; in float vTilt; in vec2 vAt; out vec4 o;
uniform sampler2D uTex; uniform vec3 uFog; uniform float uDepth,uAlpha,uLight,uTime,uGlow,uDim,uFx;
float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
void main(){
  vec4 t=texture(uTex,vUv); if(t.a<0.004) discard; vec3 c=t.rgb/t.a;
  float shade=0.90+0.10*cos(vTilt*1.3)-0.13*sin(clamp(vTilt,-1.5,1.5)); c*=shade*(1.03-0.16*vUv.y);
  if(uFx>0.3){ vec2 p=vAt*9.0; float k=1.0-abs(n(p+vec2(uTime*0.35,uTime*0.2)+1.5*n(p*0.7-uTime*0.2))*2.0-1.0); c*=1.0+uLight*(pow(k,6.0)*1.5-0.12)*(1.0-vAt.y*0.5); }
  c*=uDim; c=mix(c,uFog,clamp(uDepth*uDepth*0.36,0.0,0.36)); c+=vec3(0.5,0.9,1.0)*uGlow*0.5;
  float a=t.a*uAlpha; o=vec4(c*a,a);
}`;
const SPRITE_V = `#version 300 es
precision highp float; in vec2 aP; out vec2 vUv; uniform vec4 uBox; uniform float uSway,uTime,uSeed,uAspect;
void main(){ vUv=aP; float h=1.0-aP.y; vec2 w=vec2(uBox.x+(aP.x-0.5)*uBox.z, uBox.y-h*uBox.w);
  float a=sin(uTime*0.75+uSeed*20.0-h*2.2+uBox.x*2.5)+0.45*sin(uTime*1.33+uSeed*37.0-h*3.5); w.x+=a*uSway*h*h*uBox.w*1.6; w.y+=abs(a)*uSway*h*h*uBox.w*0.18;
  gl_Position=vec4(w.x/uAspect*2.0-1.0,1.0-w.y*2.0,0.0,1.0); }`;
const SPRITE_F = `${HEAD} uniform sampler2D uTex; uniform vec3 uFog; uniform float uDepth,uAlpha,uDim; void main(){ vec4 t=texture(uTex,vUv); vec3 c=t.rgb*uDim; float f=uDepth>0.5?(uDepth-0.5)*1.25:0.0; c=mix(c,uFog*t.a,f); c*=uDepth<0.1?0.62:1.0; o=vec4(c,t.a)*uAlpha*(1.0-smoothstep(0.94,0.995,vUv.y)); }`;
const DUST_V = `#version 300 es
precision highp float; in float aI; out float vA; out float vR; uniform float uTime,uAspect,uPx,uGlow; uniform vec2 uDrift;
float h(float n){ return fract(sin(n*127.1)*43758.5453); }
void main(){ float a=h(aI),b=h(aI+0.37),d=h(aI+0.71); float k=0.35+d*1.5; vec2 p=vec2(a*(uAspect+0.2)+uDrift.x*uTime*k+0.018*sin(uTime*0.3*k+b*40.0),b*1.1+uDrift.y*uTime*k+0.014*sin(uTime*0.24+a*50.0));
  p=vec2(mod(p.x,uAspect+0.2)-0.1,mod(p.y,1.1)-0.05); vA=(0.25+0.75*h(aI+0.9))*(uGlow>0.5?pow(0.5+0.5*sin(uTime*(0.3+d)+a*60.0),2.5):0.6+0.4*sin(uTime*0.6*k+a*60.0)); vR=d;
  gl_PointSize=max(2.0,uPx*(0.0022+0.0055*pow(d,4.0))*(1.0+uGlow*1.6)); gl_Position=vec4(p.x/uAspect*2.0-1.0,1.0-p.y*2.0,0.0,1.0); }`;
const DUST_F = `#version 300 es
precision highp float; in float vA; in float vR; out vec4 o; uniform vec3 uColor; uniform float uAlpha; void main(){ float d=length(gl_PointCoord-0.5)*2.0; float a=exp(-d*d*3.2)*smoothstep(1.0,0.7,d)*vA*uAlpha; o=vec4(uColor*a,a*0.25); }`;
const BUBBLE_V = `#version 300 es
precision highp float; in vec4 aB; out float vA; out float vK; uniform float uAspect,uPx; void main(){ vA=aB.w; vK=aB.z<0.0?1.0:0.0; gl_PointSize=max(1.5,abs(aB.z)*2.0*uPx); gl_Position=vec4(aB.x/uAspect*2.0-1.0,1.0-aB.y*2.0,0.0,1.0); }`;
const BUBBLE_F = `#version 300 es
precision highp float; in float vA; in float vK; out vec4 o; void main(){ vec2 p=gl_PointCoord*2.0-1.0; float d=length(p); if(d>1.0) discard;
  if(vK>0.5){ float a=pow(1.0-d,2.2)*vA; o=vec4(vec3(0.62,0.95,1.0)*a,0.0); return; }
  float ring=smoothstep(0.58,0.93,d)*smoothstep(1.0,0.93,d), hi=exp(-dot(p-vec2(-0.36,-0.40),p-vec2(-0.36,-0.40))*16.0)+0.35*exp(-dot(p-vec2(0.34,0.42),p-vec2(0.34,0.42))*12.0); float a=(ring*0.72+hi*0.9+0.08)*vA; o=vec4(vec3(0.86,0.98,1.0)*a,a*0.6); }`;
const SHADOW_V = `#version 300 es
in vec2 aP; out vec2 vUv; uniform vec4 uBox; uniform float uAspect; void main(){ vUv=aP*2.0-1.0; vec2 w=uBox.xy+vUv*uBox.zw; gl_Position=vec4(w.x/uAspect*2.0-1.0,1.0-w.y*2.0,0.0,1.0); }`;
const SHADOW_F = `${HEAD} uniform float uAlpha; void main(){ float d=length(vUv); o=vec4(0.0,0.02,0.06,1.0)*exp(-d*d*3.0)*smoothstep(1.0,0.6,d)*uAlpha; }`;
const COPY_F = `${HEAD} uniform sampler2D uTex,uOld; uniform float uMix; void main(){ vec3 c=texture(uTex,vUv).rgb; if(uMix<1.0) c=mix(texture(uOld,vUv).rgb,c,uMix); o=vec4(c,1.0); }`;
const FINAL_F = `${HEAD} uniform sampler2D uTex; uniform vec2 uRes; uniform float uFade,uAspect; void main(){ vec3 c=texture(uTex,vUv).rgb; vec2 p=(vUv-0.5)*vec2(min(uAspect,1.9)/1.9,1.0); c*=1.0-0.34*smoothstep(0.35,0.85,length(p)); c=mix(c,c*c*(3.0-2.0*c),0.22);
  float n=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(0.06711056,0.00583715)))); o=vec4((c+(n-0.5)/255.0)*uFade,1.0); }`;
const LOGO_F = `${HEAD} uniform sampler2D uTex; uniform vec4 uBox; uniform float uFade; void main(){ vec2 p=(vec2(vUv.x,1.0-vUv.y)-uBox.xy)/uBox.zw; if(any(lessThan(p,vec2(0.0)))||any(greaterThan(p,vec2(1.0)))) discard; o=texture(uTex,p)*uFade; }`;

const MASK_F = `${HEAD} uniform sampler2D uTex; void main(){ o=vec4(texture(uTex,vec2(vUv.x,1.0-vUv.y)).rgb,1.0); }`;

const GRID = [[14, 10], [24, 16], [36, 24], [52, 34]];     // 網目の細かさ（段階0〜3）

export class Renderer {
  constructor(canvas, theme) {
    Object.assign(this, { canvas, theme, aspect: 16 / 9, effects: 1, particles: 1, mesh: 2, works: new Map(), lost: false, background: null, old: null, blend: 1, bubbles: [] });
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.lost = true; });
    canvas.addEventListener('webglcontextrestored', () => { this.lost = false; this.works.clear(); this.init(); const b = this.background; this.background = null; if (b) this.setBackground(b, true); this.maskTex = this.building ? this.texture(this.building.mask) : null; this.onRestore?.(); });
    this.init();
  }
  init() {
    const gl = this.gl = this.canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance', preserveDrawingBuffer: false });
    if (!gl) throw new Error('webgl2');
    this.max = Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE), gl.getParameter(gl.MAX_RENDERBUFFER_SIZE), ...gl.getParameter(gl.MAX_VIEWPORT_DIMS));
    const info = gl.getExtension('WEBGL_debug_renderer_info'); this.gpu = info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
    this.aniso = gl.getExtension('EXT_texture_filter_anisotropic');
    this.programs = {
      creature: this.program(CREATURE_V(this.theme.DEFORM), CREATURE_F), sprite: this.program(SPRITE_V, SPRITE_F), dust: this.program(DUST_V, DUST_F), bubble: this.program(BUBBLE_V, BUBBLE_F),
      shadow: this.program(SHADOW_V, SHADOW_F), copy: this.program(VERT, COPY_F), final: this.program(VERT, FINAL_F), logo: this.program(VERT, LOGO_F), mask: this.program(VERT, MASK_F), scene: {},
    };
    const buffer = (data, type = gl.ARRAY_BUFFER, use = gl.STATIC_DRAW) => { const b = gl.createBuffer(); gl.bindBuffer(type, b); gl.bufferData(type, data, use); return b; };
    const array = (set) => { const v = gl.createVertexArray(); gl.bindVertexArray(v); const r = set(); gl.bindVertexArray(null); return Object.assign(v, r); };
    this.quad = array(() => { buffer(new Float32Array([0, 0, 1, 0, 0, 1, 1, 1])); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); });
    this.strip = array(() => { const d = []; for (let i = 0; i <= 10; i++) d.push(0, i / 10, 1, i / 10); buffer(new Float32Array(d)); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); return { count: 22 }; });
    this.dust = array(() => { buffer(new Float32Array(Array.from({ length: 900 }, (_, i) => (i * 0.6180339887) % 1 * 50))); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 1, gl.FLOAT, false, 0, 0); });
    this.bubbleData = new Float32Array(4 * 900);
    this.bubbleArray = array(() => { const b = buffer(this.bubbleData, gl.ARRAY_BUFFER, gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0); return { b }; });
    this.warper = new WarpGL(gl); this.still = null; if (this.warp) this.warper.set(this.warp);
    this.meshes = {}; this.array = array; this.buffer = buffer; this.targets = {}; this.sprites = {}; this.logo = null; this.size = null;
    gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  }
  program(vs, fs) {
    const gl = this.gl, p = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s); p['s' + type] = s; }
    gl.bindAttribLocation(p, 0, /in \w+ (a\w+)/.exec(vs)[1]); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(p['s' + gl.VERTEX_SHADER]) + gl.getShaderInfoLog(p['s' + gl.FRAGMENT_SHADER]) + gl.getProgramInfoLog(p));
    const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name] = [gl.getUniformLocation(p, a.name), a.type]; }
    return { p, u };
  }
  use(prog, values) {
    const gl = this.gl; gl.useProgram(prog.p); let unit = 0;
    for (const [k, v] of Object.entries(values)) {
      const u = prog.u[k]; if (!u) continue; const [l, t] = u;
      if (t === gl.FLOAT) gl.uniform1f(l, v); else if (t === gl.INT) gl.uniform1i(l, v); else if (t === gl.FLOAT_VEC2) gl.uniform2fv(l, v); else if (t === gl.FLOAT_VEC3) gl.uniform3fv(l, v); else if (t === gl.FLOAT_VEC4) gl.uniform4fv(l, v);
      else if (t === gl.SAMPLER_2D) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, v); gl.uniform1i(l, unit++); }
    }
  }
  texture(image, mip = true) {
    const gl = this.gl, t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, image);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    if (mip) { gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); if (this.aniso) gl.texParameterf(gl.TEXTURE_2D, this.aniso.TEXTURE_MAX_ANISOTROPY_EXT, 4); } else gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    return t;
  }
  target(name, w, h) {
    const gl = this.gl, old = this.targets[name]; if (old && old.w === w && old.h === h) return old;
    if (old) { gl.deleteTexture(old.t); gl.deleteFramebuffer(old.f); }
    const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, w, h);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    return this.targets[name] = { t, f, w, h };
  }
  bind(t) { const gl = this.gl; gl.bindFramebuffer(gl.FRAMEBUFFER, t ? t.f : null); gl.viewport(0, 0, t ? t.w : this.canvas.width, t ? t.h : this.canvas.height); }
  // メッシュワーピング。mesh がある時は、できあがった映像をいったん別の面に描き、網目に合わせて曲げて出す。null なら今までどおり直接描く
  setWarp(mesh) { const gl = this.gl, t = this.targets.front; this.warp = mesh; if (this.lost) return; if (mesh) this.warper.set(mesh); else if (t) { gl.deleteTexture(t.t); gl.deleteFramebuffer(t.f); delete this.targets.front; } }
  front() { this.bind(this.warp ? this.target('front', this.canvas.width, this.canvas.height) : null); }
  present() { if (!this.warp) return; this.bind(null); this.warper.draw(this.targets.front.t, { flip: true }); }
  // 出力の大きさ（canvas）と、内部で描く大きさ。どちらも縦横比は同じ
  resize(w, h, inner) {
    if (this.canvas.width !== w || this.canvas.height !== h) { this.canvas.width = w; this.canvas.height = h; }
    // 建物の形がある時は、壁を囲む四角だけに海を描く。海底は壁の下端、天井は壁の上端に合う
    this.place = this.building ? placeBuilding(this.building, w, h) : null; const box = this.place ? this.place.box.map(Math.round) : [0, 0, w, h]; this.box = [box[0], h - box[1] - box[3], Math.max(2, box[2]), Math.max(2, box[3])]; [, , w, h] = this.box;
    // inner は16:9に直した時の縦の画素数。どの比率でも、描く画素の総数をそろえる
    const k = Math.min(1, Math.sqrt(inner * inner * 16 / 9 * 1.05 / (w * h)));
    this.size = [Math.max(2, Math.round(w * k)), Math.max(2, Math.round(h * k))];
    if (Math.abs(this.aspect - w / h) > 1e-4) { this.aspect = w / h; for (const s of Object.values(this.sprites)) s.list = this.theme.scenery.layout(s.id, this.aspect); }
  }
  setBackground(id, now) {
    if (!this.theme.BACKGROUNDS[id] || id === this.background) return;
    this.old = now || !this.background ? null : this.background; this.background = id; this.blend = this.old ? 0 : 1;
    this.prepare(id); for (const k of Object.keys(this.sprites)) if (k !== id && k !== this.old) this.forget(k);
  }
  prepare(id) {
    const b = this.theme.BACKGROUNDS[id];
    this.programs.scene[id] ||= this.program(VERT, `${HEAD} uniform vec2 uRes; uniform float uAspect,uTime,uFx; ${b.frag} void main(){ o=vec4(max(scene(vec2(vUv.x*uAspect,1.0-vUv.y)),0.0),1.0); }`);
    this.sprites[id] ||= { id, tex: this.theme.scenery.images(id).map((c) => this.texture(c)), list: this.theme.scenery.layout(id, this.aspect) };
  }
  forget(id) { for (const t of this.sprites[id].tex) this.gl.deleteTexture(t); delete this.sprites[id]; }
  setBuilding(b) { const gl = this.gl; if (this.maskTex) gl.deleteTexture(this.maskTex); this.building = b; this.maskTex = b ? this.texture(b.mask) : null; }
  setWork(id, type, image) { this.dropWork(id); this.works.set(id, { type, t: this.texture(image) }); }
  dropWork(id) { const w = this.works.get(id); if (w) { this.gl.deleteTexture(w.t); this.works.delete(id); } }
  setLogo(image) { if (this.logo) this.gl.deleteTexture(this.logo.t); this.logo = image ? { t: this.texture(image), ratio: image.width / image.height } : null; }
  // 輪郭にかからないマスを省いた網目。種類と細かさごとに1つだけ作る
  grid(type) {
    const key = type + this.mesh; if (this.meshes[key]) return this.meshes[key];
    const gl = this.gl, [nx, ny] = GRID[this.mesh], t = this.theme.template(type), w = nx * 6, h = ny * 6, c = new OffscreenCanvas(w, h), g = c.getContext('2d'), H = t.art.h / t.art.w;
    g.scale(w / t.art.w, h / t.art.h); g.lineWidth = 4; g.lineJoin = 'round'; const p = new Path2D(t.outline); g.fill(p); g.stroke(p); const a = g.getImageData(0, 0, w, h).data, v = [], ix = [];
    for (let y = 0; y <= ny; y++) for (let x = 0; x <= nx; x++) v.push(x / nx, y / ny * H);
    for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) { let on = false; for (let j = 0; j < 6 && !on; j++) for (let i = 0; i < 6; i++) if (a[((y * 6 + j) * w + x * 6 + i) * 4 + 3] > 2) { on = true; break; } if (on) { const k = y * (nx + 1) + x; ix.push(k, k + 1, k + nx + 1, k + 1, k + nx + 2, k + nx + 1); } }
    return this.meshes[key] = this.array(() => { this.buffer(new Float32Array(v)); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); this.buffer(new Uint16Array(ix), gl.ELEMENT_ARRAY_BUFFER); return { count: ix.length }; });
  }
  // actors：奥→手前に並べ替えて描く。bubbles は [x, y, 半径（負なら光）, 濃さ] の並び
  render({ time, actors, bubbles, count, fade = 1, logo, dt = 0 }) {
    if (this.lost || !this.size || !this.background) return;
    const gl = this.gl, [w, h] = this.size, A = this.aspect, B = this.theme.BACKGROUNDS;
    if (this.old) { this.blend = Math.min(1, this.blend + dt / 2); if (this.blend >= 1) { this.forget(this.old); this.old = null; } }
    // 背景はやわらかい絵なので、少し小さく描いて広げる
    const k = Math.min(1, Math.sqrt(1280 * 720 * (0.55 + 0.9 * this.effects) / (w * h))), crisp = this.background === 'math' || this.old === 'math' ? Math.min(1, k * 1.5) : k, bw = Math.round(w * crisp), bh = Math.round(h * crisp);
    gl.disable(gl.BLEND); gl.bindVertexArray(this.quad);
    const paint = (name, id) => { const t = this.target(name, bw, bh); this.bind(t); this.use(this.programs.scene[id], { uRes: [bw, bh], uAspect: A, uTime: time, uFx: this.effects }); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); return t; };
    const now = paint('bg', this.background), before = this.old ? paint('old', this.old) : now;
    const main = this.target('main', w, h); this.bind(main); this.use(this.programs.copy, { uTex: now.t, uOld: before.t, uMix: this.blend }); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const mixed = (f) => { const a = f(B[this.background]), b = this.old ? f(B[this.old]) : a, m = this.blend; return Array.isArray(a) ? a.map((v, i) => b[i] + (v - b[i]) * m) : b + (a - b) * m; };
    const fog = mixed((b) => b.fog), dim = mixed((b) => b.dim), light = mixed((b) => b.light);
    const things = [];
    for (const [id, alpha] of [[this.background, this.blend], [this.old, 1 - this.blend]]) if (id) for (const s of this.sprites[id].list) things.push({ z: s.z, s, id, alpha });
    for (const a of actors) if (this.works.has(a.id)) things.push({ z: a.spot && a.state === 'settled' ? 0.3 + a.depth * 0.2 : a.spot ? 0.5 : 0.12 + a.depth * 0.8, a });
    things.sort((p, q) => q.z - p.z);
    for (const t of things) {
      if (t.s) { const s = t.s; gl.bindVertexArray(this.strip); this.use(this.programs.sprite, { uTex: this.sprites[t.id].tex[s.image], uBox: [s.x, s.y, s.h * 1.22 * s.flip, s.h * 1.22], uSway: s.sway, uTime: time, uSeed: s.seed, uAspect: A, uFog: fog, uDepth: s.z, uAlpha: t.alpha, uDim: 1 }); gl.drawArrays(gl.TRIANGLE_STRIP, 0, this.strip.count); } else {
        const a = t.a, m = this.grid(a.type);
        if (a.spot) {                       // 海底に落ちる影。近づくほど濃く、小さくなる
          const ground = this.theme.groundY(a, this.theme.unit(A)), up = ground - (a.y + a.size * 0.3); if (up < 0.3) { const q = 1 - Math.max(0, up) / 0.3; gl.bindVertexArray(this.quad); this.use(this.programs.shadow, { uBox: [a.x, ground + 0.004, a.size * (0.46 - 0.12 * q), a.size * 0.085], uAspect: A, uAlpha: 0.55 * q * q }); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
        }
        gl.bindVertexArray(m);
        this.use(this.programs.creature, { uTex: this.works.get(a.id).t, uKind: this.theme.SPECIES[a.type].code, uPos: [a.x, a.y], uSize: a.size, uYaw: a.yaw, uBend: a.bend, uRoll: a.roll, uPhase: a.phase, uAmp: a.amp, uPulse: a.pulse, uTime: time, uSeed: a.seed, uAspect: A, uFog: fog, uDepth: a.spot ? 0.1 : a.depth, uAlpha: 1, uLight: light * this.effects, uGlow: a.glow || 0, uDim: dim, uFx: this.effects });
        gl.drawElements(gl.TRIANGLES, m.count, gl.UNSIGNED_SHORT, 0);
      }
    }
    for (const [id, alpha] of [[this.background, this.blend], [this.old, 1 - this.blend]]) if (id) { const d = B[id].dust; gl.bindVertexArray(this.dust); this.use(this.programs.dust, { uTime: time, uAspect: A, uPx: h, uDrift: d.drift, uColor: d.color, uAlpha: d.alpha * alpha, uGlow: d.glow || 0 }); gl.drawArrays(gl.POINTS, 0, Math.min(900, Math.round(d.count * this.particles * Math.max(0.5, A / 1.78)))); }
    if (count) { gl.bindVertexArray(this.bubbleArray); gl.bindBuffer(gl.ARRAY_BUFFER, this.bubbleArray.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, bubbles, 0, count * 4); this.use(this.programs.bubble, { uAspect: A, uPx: h }); gl.drawArrays(gl.POINTS, 0, count); }
    this.front(); if (this.place) { gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); } gl.viewport(...this.box); gl.disable(gl.BLEND); gl.bindVertexArray(this.quad); this.use(this.programs.final, { uTex: main.t, uRes: [this.canvas.width, this.canvas.height], uFade: fade, uAspect: A }); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    if (logo?.show && this.logo) { const lw = logo.size, lh = lw * A / this.logo.ratio, mx = 0.03 / A * Math.min(1, A), my = 0.03 * Math.min(1, A); const x = logo.x === 'left' ? mx : logo.x === 'right' ? 1 - lw - mx : (1 - lw) / 2, y = logo.y === 'top' ? my : logo.y === 'bottom' ? 1 - lh - my : (1 - lh) / 2; gl.enable(gl.BLEND); this.use(this.programs.logo, { uTex: this.logo.t, uBox: [x, y, lw, lh], uFade: fade }); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
    if (this.place) { const [x, y, mw, mh] = this.place.image; gl.viewport(Math.round(x), Math.round(this.canvas.height - y - mh), Math.round(mw), Math.round(mh)); gl.enable(gl.BLEND); gl.blendFunc(gl.ZERO, gl.SRC_COLOR); this.use(this.programs.mask, { uTex: this.maskTex }); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); }
    this.present();
  }
  // 黒画面とテストパターンは、2Dで描いた1枚をそのまま出す
  black() { const gl = this.gl; if (this.lost) return; this.bind(null); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); }
  show(image) { const gl = this.gl; if (this.lost) return; if (this.still?.image !== image) { if (this.still) gl.deleteTexture(this.still.t); this.still = { image, t: this.texture(image, false) }; } const t = this.still.t; this.front(); gl.disable(gl.BLEND); gl.bindVertexArray(this.quad); this.use(this.programs.logo, { uTex: t, uBox: [0, 0, 1, 1], uFade: 1 }); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); this.present(); }
}
