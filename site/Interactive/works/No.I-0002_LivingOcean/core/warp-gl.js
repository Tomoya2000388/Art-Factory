// メッシュワーピングの描画（WebGL2）。1枚の絵を、網目に合わせて曲げて描く。上映と、管理画面の見本が使う。
import { triangles } from './warp.js';
const V = `#version 300 es
precision highp float; in vec4 aP; out vec2 vUv; uniform vec4 uView; void main(){ vUv=aP.zw; vec2 p=aP.xy*uView.xy+uView.zw; gl_Position=vec4(p.x*2.0-1.0,1.0-p.y*2.0,0.0,1.0); }`;
// 外枠のぎざぎざを消すため、縁の1画素だけをぼかす
const F = `#version 300 es
precision highp float; in vec2 vUv; out vec4 o; uniform sampler2D uTex; uniform float uFlip;
void main(){ vec2 d=min(vUv,1.0-vUv)/max(fwidth(vUv),vec2(1e-6)); vec2 p=clamp(vUv,0.0,1.0); if(uFlip>0.5) p.y=1.0-p.y; o=vec4(texture(uTex,p).rgb*clamp(min(d.x,d.y)+0.5,0.0,1.0),1.0); }`;
export class WarpGL {
  constructor(gl) {
    this.gl = gl; const p = this.p = gl.createProgram(), made = [];
    for (const [type, src] of [[gl.VERTEX_SHADER, V], [gl.FRAGMENT_SHADER, F]]) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s); made.push(s); }
    gl.bindAttribLocation(p, 0, 'aP'); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(made.map((s) => gl.getShaderInfoLog(s)).join());
    this.at = Object.fromEntries(['uView', 'uTex', 'uFlip'].map((n) => [n, gl.getUniformLocation(p, n)]));
    this.a = gl.createVertexArray(); this.b = gl.createBuffer(); this.i = gl.createBuffer(); gl.bindVertexArray(this.a); gl.bindBuffer(gl.ARRAY_BUFFER, this.b); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.i); gl.bindVertexArray(null);
  }
  set(mesh, fine) {
    const gl = this.gl, { points, index } = triangles(mesh, fine); gl.bindVertexArray(this.a); gl.bindBuffer(gl.ARRAY_BUFFER, this.b); gl.bufferData(gl.ARRAY_BUFFER, points, gl.DYNAMIC_DRAW); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, index, gl.DYNAMIC_DRAW); gl.bindVertexArray(null); this.count = index.length;
  }
  // 今の描き先へ描く。flip：下から並んだ絵（WebGLで描いた絵）、view：[横の倍率, 縦の倍率, 横のずれ, 縦のずれ]
  draw(texture, { flip = false, view = [1, 1, 0, 0] } = {}) {
    const gl = this.gl; gl.disable(gl.BLEND); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); gl.useProgram(this.p); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, texture); gl.uniform1i(this.at.uTex, 0); gl.uniform1f(this.at.uFlip, flip ? 1 : 0); gl.uniform4fv(this.at.uView, view);
    gl.bindVertexArray(this.a); gl.drawElements(gl.TRIANGLES, this.count, gl.UNSIGNED_INT, 0); gl.bindVertexArray(null);
  }
}
