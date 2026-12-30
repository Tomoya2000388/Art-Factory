// 前の映像の最後の1コマ（PNGなど）を読み込み、その絵のまま崩し始められるようにする
import {current} from '../No.0000_Home/studio/architecture/store.js?v=20261231-6';
const BUILDING=/black|line|nothing|compare/i;
const onSample=()=>{const q=new URLSearchParams(location.search).get('building'),c=current();return !!q||!c||c.startsWith('sample:')};
// 透明な所がある絵なら、透明な所を建物の外とみなした Nothing を作る（なければ null）
function shapeOf(p){
 const c=document.createElement('canvas');c.width=p.width;c.height=p.height;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(p,0,0);
 const m=g.getImageData(0,0,c.width,c.height),d=m.data;let n=0;for(let i=3;i<d.length;i+=4){if(d[i]<128)n++;d[i-3]=d[i-2]=d[i-1]=0;d[i]=255-d[i]}
 const r=n/(d.length/4);if(r<.01||r>.95)return null;g.putImageData(m,0,0);return new Promise(res=>c.toBlob(res,'image/png'));
}
export function setupFrame(a){
 let made=false; // この作品で、絵の形から建物を作った後か
 const settle=async()=>{for(let i=0;i<200&&!a.suite.studio;i++)await new Promise(r=>setTimeout(r,50))};
 async function load(file){
  if(!file||a.locked())return;await settle();
  if(file.type.startsWith('video/')){await a.loadClip('A',file);return}
  let p;try{p=await a.readImage(file)}catch{a.toast('この画像は読み込めませんでした');return}
  const sample=onSample()&&!made,shape=sample?await shapeOf(p):null,b=a.b,same=b&&Math.abs(p.width/p.height-b.W/b.H)<.02;
  await a.loadClip('A',file);if(!a.state||a.state.wall!=='media')return;
  if(shape){made=true;const name=file.name.replace(/\.\w+$/,'').slice(0,40);await a.loadPictures([new File([shape],`${name}_Nothing.png`,{type:'image/png'})],'nothing');a.toast('絵の透明な所から、建物の形を読み取りました')}
  else if(sample)a.toast('見本の建物の形で切り抜いています。左の「建物」で、同じ建物のNothingも読み込んでください');
  else if(!same)a.toast('読み込んだ絵と建物の画像で、縦横比が違います。同じ大きさで書き出したものを使ってください');
  else a.toast('この絵のまま始まり、崩れていきます');
 }
 const h=a.h,pick=h('input',{type:'file',accept:'image/*,video/*',hidden:true,onchange(e){const x=e.target.files[0];e.target.value='';void load(x)}});
 const off=h('button',{type:'button',id:'frame-off',hidden:true,style:'width:100%;margin-top:4px',text:'この絵を外す',onclick:()=>a.removeClip('A')});
 a.refreshFrame=()=>{const c=a.ctx?.clips.A;if(c)off.hidden=!(c.image||c.video)};
 const el=a.panel('前の映像の最後の1コマから崩す',h('button',{type:'button',id:'frame-open',style:'width:100%',text:'PNGを読み込む…',onclick:()=>{if(!a.locked())pick.click()}}),off,pick,
  h('p',{class:'v2-help',text:'前の映像の最後の1コマを、その色のまま表示して、そこから崩します。同じ建物のNothingで書き出した絵を使ってください。ここへドラッグ＆ドロップしても読み込めます。素材は外部に送信されません。'}));
 const first=[...el.parentNode.children].find(e=>e.querySelector('h3')?.textContent==='建物');if(first&&first!==el)first.before(el);
 // Black・Line・Nothingという名前のない絵を1枚だけ落としたら、前の映像の1コマとして読む
 a.dropFrame=files=>{const x=files.filter(f=>f.type.startsWith('image/'));if(files.length!==1||x.length!==1||BUILDING.test(x[0].name))return false;void load(x[0]);return true};
 a.loadFrame=load;
}
