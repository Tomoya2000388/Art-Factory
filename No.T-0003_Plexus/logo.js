// 背景透過PNGを読み、不透明な部分に均等に散らした点と、その場所の色を返す
const SIZE=512;
export async function readLogo(file,max){
 if(file.type!=='image/png')throw Error('PNG画像を選んでください。');
 let bitmap;
 try{bitmap=await createImageBitmap(file)}catch{throw Error('画像を読み込めませんでした。')}
 const scale=Math.min(1,SIZE/Math.max(bitmap.width,bitmap.height)),w=Math.max(1,Math.round(bitmap.width*scale)),h=Math.max(1,Math.round(bitmap.height*scale));
 const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
 const g=canvas.getContext('2d',{willReadFrequently:true});g.imageSmoothingQuality='high';g.drawImage(bitmap,0,0,w,h);bitmap.close();
 const px=g.getImageData(0,0,w,h).data,solid=[];
 let left=w,right=0,top=h,bottom=0;
 for(let i=0;i<w*h;i++)if(px[i*4+3]>=128){solid.push(i);const x=i%w,y=(i-x)/w;left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y)}
 if(solid.length===w*h)throw Error('背景が透過されていません。背景透過のPNGを選んでください。');
 if(solid.length<30)throw Error('不透明な部分が見つかりませんでした。');
 // 既にある点から最も遠い候補を順に選ぶ。先頭から何個使っても、全体に均等に散らばる
 let seed=1;const random=()=>(seed=seed*48271%2147483647)/2147483647;
 const xs=new Float32Array(max),ys=new Float32Array(max),points=new Float32Array(max*2),colors=new Float32Array(max*3);
 const bw=right-left+1,bh=bottom-top+1,unit=Math.max(bw/16,bh/8.5); // 画面内で 16×8.5 に収める
 for(let n=0;n<max;n++){
  let best=-1,id=0,bx=0,by=0;
  for(let c=0;c<14;c++){
   const i=solid[Math.floor(random()*solid.length)],x=i%w+random(),y=Math.floor(i/w)+random();
   let d=Infinity;
   for(let k=0;k<n&&d>best;k++){const dx=xs[k]-x,dy=ys[k]-y,q=dx*dx+dy*dy;if(q<d)d=q}
   if(d>best){best=d;id=i;bx=x;by=y}
  }
  xs[n]=bx;ys[n]=by;
  points[n*2]=(bx-left-bw/2)/unit;points[n*2+1]=-(by-top-bh/2)/unit;
  for(let c=0;c<3;c++)colors[n*3+c]=px[id*4+c]/255;
 }
 return {points,colors,area:solid.length/unit/unit};
}
