// クリップの決まりごとと、領域ごとの明るさ・色の計算。時間はすべて拍で数える
import {orderKeys,rnd} from './building.js?v=20261231-10';
export const PATTERNS={chase:'流れる',bounce:'往復する',wave:'うねる',flash:'一斉に光る',build:'順番に点く',drain:'順番に消える',inout:'点いて消える',stack:'積み上がる',check:'市松',random:'ランダム',twinkle:'きらめく',ripple:'波紋',eq:'周波数',hold:'点けたまま'};
export const TARGETS={windows:'窓',piers:'柱',walls:'窓の上下の壁',bays:'窓のまわり',floors:'階',cols:'縦の列',tiles:'タイル',lines:'Lineの線',whole:'壁全体'};
export const FILLS={flat:'面',up:'下から満ちる',side:'横から満ちる',iris:'中から開く',outline:'ふち',blinds:'ブラインド',room:'部屋の明かり',pixels:'細かい粒',fade:'グラデーション',noise:'ゆらぎ',media:'写真・動画（全体）',each:'写真・動画（1つずつ）'};
export const PARTS={all:'すべて',top:'上半分',bottom:'下半分',left:'左',center:'中央',right:'右',ends:'両端',odd:'奇数番',even:'偶数番'};
export const RATES={'0.25':'1/4拍','0.5':'1/2拍','1.0':'1拍','2.0':'2拍','4.0':'4拍','8.0':'8拍','16.0':'16拍',clip:'クリップの長さ'};
export const REACTS={none:'なし',low:'低音',mid:'中音',high:'高音',all:'全体'};
export const BLENDS={add:'重ねる',cover:'上に塗る',cut:'下を消す'},COLOR_BY={order:'順番',cycle:'くり返しごと',random:'ばらばら',height:'高さ',amount:'明るさ'};
export const CLIP={t:0,d:8,row:0,kind:'chase',target:'windows',part:'all',order:'ltr',rate:'4.0',spread:1,attack:.05,release:.45,density:.5,fill:'flat',detail:.35,colorBy:'order',colors:['#FFC46B','#FF6A3D'],level:1,blend:'add',react:'none',fadeIn:0,fadeOut:0,ox:.5,oy:.5};
export const ROWS=5;
const clamp=v=>Math.min(1,Math.max(0,v)),fract=v=>v-Math.floor(v);

// 領域の順番（0〜1）。使わない領域は -1
export function keysOf(clip,set,b,seed,custom){
 const it=set.items,n=it.length,{x0,y0}=b.wall,origin=[x0+clip.ox*b.w,y0+clip.oy*b.h];let k;
 if(clip.order==='custom'){const list=custom?.[clip.target]||[];k=new Array(n).fill(-1);list.forEach((id,i)=>{if(id<n)k[id]=list.length>1?i/(list.length-1):0})}
 else k=orderKeys(it,clip.kind==='ripple'?'center':clip.order,b.wall,seed,['center','edges','spiral'].includes(clip.order)||clip.kind==='ripple'?origin:null);
 if(clip.part!=='all')it.forEach((r,i)=>{const u=(r.cx-x0)/b.w,v=(r.cy-y0)/b.h,ok={top:v<.5,bottom:v>=.5,left:u<1/3,center:u>=1/3&&u<=2/3,right:u>2/3,ends:u<1/3||u>2/3,odd:i%2===0,even:i%2===1}[clip.part];if(!ok)k[i]=-1});
 const used=k.map((v,i)=>[v,i]).filter(a=>a[0]>=0).sort((a,c)=>a[0]-c[0]),rank=new Array(n).fill(-1);
 // 絞り込んだあとの並びで、もう一度0〜1に広げる
 if(used.length){const lo=used[0][0],hi=used.at(-1)[0];used.forEach(([v,i],q)=>{rank[i]=q;k[i]=hi-lo>1e-6?(v-lo)/(hi-lo):0})}
 return {k,rank,count:used.length,parity:orderKeys(it,'check',b.wall)};
}
// beat拍目の、それぞれの領域の値を out に書く：[赤,緑,青,量] [乱数,順番,拍の中の位置,強さ]
export function evaluate(clip,set,keys,beat,seed,cols,sound,out){
 const tau=beat-clip.t,cyc=clip.rate==='clip'?clip.d:Number(clip.rate),u=tau/cyc,n=Math.floor(u+1e-6),f=clamp(u-n),at=clip.attack,rel=clip.release,S=clip.spread;
 const env=p=>p<0?0:p<at?p/at:rel<.02?(p<at+.03?1:0):Math.pow(Math.max(0,1-(p-at)/rel),1.5),soft=Math.max(.02,at),build=p=>k=>clamp((p*(1+soft)-k)/soft);
 let level=clip.level;if(clip.fadeIn)level*=clamp(tau/clip.fadeIn);if(clip.fadeOut)level*=clamp((clip.d-tau)/clip.fadeOut);if(clip.react!=='none')level*=sound.level(clip.react,beat);
 let done=0,run=0;if(clip.kind==='stack'){const N=keys.count,T=N*(N+1)/2;let x=f*T;while(done<N&&x>=N-done){x-=N-done;done++}run=N-1-Math.floor(x)}
 const C=cols.length,mix=t=>{const p=clamp(t)*(C-1),i=Math.min(Math.floor(p),Math.max(0,C-2)),g=p-i,a=cols[i],c=cols[Math.min(i+1,C-1)];return [0,1,2].map(q=>a[q]+(c[q]-a[q])*g)};
 let any=false;
 set.items.forEach((r,i)=>{
  const k=keys.k[i],o=i*4,z=i*4+set.items.length*4;if(k<0){out[o+3]=0;return}
  const h=rnd(i+1,seed),v=set.v[i];let a=1;
  switch(clip.kind){
   case 'chase':{const p=u-k*S;a=p<0?0:env(fract(p));break}
   case 'bounce':{const p=1-Math.abs(fract(u)*2-1);a=Math.pow(Math.max(0,1-Math.abs(p-k)/(rel*.6+.04)),1.2);break}
   case 'wave':a=Math.pow(.5-.5*Math.cos((u-k*S)*Math.PI*2),1+(1-rel)*2);break;
   case 'flash':a=env(f);break;
   case 'build':a=build(f)(k);break;case 'drain':a=1-build(f)(k);break;case 'inout':a=f<.5?build(f*2)(k):1-build(f*2-1)(k);break;
   case 'stack':a=keys.rank[i]<done?1:keys.rank[i]===run?1:0;break;
   case 'check':a=(Math.round(keys.parity[i])+n)%2?0:env(f);break;
   case 'random':a=rnd(i*131+n*7+3,seed)<clip.density?env(f):0;break;
   case 'twinkle':a=h<clip.density?env(fract(u*(.6+.8*rnd(i+9,seed+5))+rnd(i+4,seed+8))):0;break;
   case 'ripple':{a=0;const m=Math.max(1,Math.round(S)),w=Math.max(.06,rel*.6);for(let q=0;q<m;q++){const x=fract(u-q/m)*(1+w)-k;if(u-q/m>=0&&x>0&&x<w)a=Math.max(a,Math.min(1,x/(at*w+.01))*(1-x/w)*(1-k*.45))}break}
   case 'eq':a=clamp((sound.band((r.cx-set.x0)/set.w,beat)-v)*6+.5);break;
  }
  const t=clip.colorBy==='order'?(clip.kind==='eq'?v:k):clip.colorBy==='cycle'?(C>1?((n%C)+C)%C/(C-1):0):clip.colorBy==='random'?rnd(i+n*17+1,seed+2):clip.colorBy==='height'?v:a,c=mix(t);
  out[o]=c[0];out[o+1]=c[1];out[o+2]=c[2];out[o+3]=a;out[z]=h;out[z+1]=k;out[z+2]=f;out[z+3]=level;if(a*level>.002)any=true;
 });
 return any;
}
export const duration=s=>s.beats*60/s.bpm;
