// SVGの図形を、線のまま（画像にせずに）読み取る。スクリプトや外部の絵が動かないよう、図形の数値だけを写して使う
const NS='http://www.w3.org/2000/svg',SHAPES={path:['d'],line:['x1','y1','x2','y2'],rect:['x','y','width','height','rx','ry'],circle:['cx','cy','r'],ellipse:['cx','cy','rx','ry'],polyline:['points'],polygon:['points']};
export async function readSvg(text){
 const doc=new DOMParser().parseFromString(text,'image/svg+xml'),root=doc.documentElement;if(root.nodeName!=='svg')throw Error('SVGではありません');
 const box=(root.getAttribute('viewBox')||'').trim().split(/[\s,]+/).map(Number),num=k=>/%/.test(root.getAttribute(k)||'')?0:parseFloat(root.getAttribute(k))||0,vb=box.length===4&&box.every(Number.isFinite)&&box[2]>0?box:[0,0,num('width')||1920,num('height')||1080];
 const host=document.createElementNS(NS,'svg');host.setAttribute('style','position:absolute;left:-9999px;top:0;width:10px;height:10px;visibility:hidden');document.body.append(host);
 const lines=[],k=Math.max(1,1920/vb[2]),W=vb[2]*k,H=vb[3]*k;let total=0;
 const matrix=e=>{let m=host.createSVGMatrix();const chain=[];for(let n=e;n&&n!==root;n=n.parentNode)if(n.getAttribute?.('transform'))chain.unshift(n.getAttribute('transform'));const g=document.createElementNS(NS,'g');for(const t of chain){g.setAttribute('transform',t);const c=g.transform.baseVal.consolidate();if(c)m=m.multiply(c.matrix)}return m};
 try{
  for(const e of root.querySelectorAll(Object.keys(SHAPES).join())){
   if(e.closest('defs,clipPath,mask,symbol,pattern,marker')||/none/.test(e.getAttribute('display')||''))continue;
   const s=document.createElementNS(NS,e.localName);for(const a of SHAPES[e.localName])if(e.hasAttribute(a))s.setAttribute(a,e.getAttribute(a));host.append(s);
   const L=s.getTotalLength?.()||0;if(!(L>0))continue;const m=matrix(e),size=Math.sqrt(Math.abs(m.a*m.d-m.b*m.c))*k||k,n=Math.min(6000,Math.max(2,Math.ceil(L*size/2)));total+=n;if(total>400000)throw Error('線が多すぎます');
   const at=v=>{const p=s.getPointAtLength(v).matrixTransform(m);return [(p.x-vb[0])*k,(p.y-vb[1])*k]};let run=[at(0)];const step=L*size/n;
   // 途中で大きく飛んだら、別の線とみなす
   for(let i=1;i<=n;i++){const q=at(L*i/n),p=run.at(-1);if(Math.hypot(q[0]-p[0],q[1]-p[1])>step*1.6+1){let lo=i-1,hi=i,a=p,z=q;for(let j=0;j<16;j++){const v=(lo+hi)/2,c=at(L*v/n);if(Math.hypot(c[0]-a[0],c[1]-a[1])<=step*(v-lo)*1.6+.05){lo=v;a=c}else{hi=v;z=c}}run.push(a);lines.push(run);run=[z]}run.push(q)}
   lines.push(run);s.remove();if(lines.length%40===39)await new Promise(r=>setTimeout(r));
  }
 }finally{host.remove()}
 const out=lines.filter(l=>l.length>1).map(l=>{const a=l[0],z=l.at(-1),closed=l.length>3&&Math.hypot(a[0]-z[0],a[1]-z[1])<1.2;let p=thin(l,.25);if(closed&&p.length>3)p=p.slice(0,-1);return {pts:p,closed:closed&&p.length>2}}).filter(l=>l.pts.length>1);
 return {width:Math.round(W),height:Math.round(H),lines:out};
}
function thin(p,eps){
 const keep=new Uint8Array(p.length);keep[0]=keep[p.length-1]=1;const st=[[0,p.length-1]];
 while(st.length){const [a,z]=st.pop();if(z-a<2)continue;const dx=p[z][0]-p[a][0],dy=p[z][1]-p[a][1],l=Math.hypot(dx,dy);let m=eps,k=-1;for(let i=a+1;i<z;i++){const d=l>.01?Math.abs((p[i][0]-p[a][0])*dy-(p[i][1]-p[a][1])*dx)/l:Math.hypot(p[i][0]-p[a][0],p[i][1]-p[a][1]);if(d>m){m=d;k=i}}if(k>0){keep[k]=1;st.push([a,k],[k,z])}}
 return p.filter((_,i)=>keep[i]);
}
