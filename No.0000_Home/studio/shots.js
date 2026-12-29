/* 「現れて、見せて、消える」をくり返す作品用。1回ごとの始まりのフレームを求める。
   長さや間隔（ids）にキーがあっても、途中の回が伸び縮みせず、次に始まる回から変わる。
   const shots=createShots({ids:['life','gap'],length:values=>1回のフレーム数,repeat:values=>くり返すか,kf:()=>suite.kf});
   shots.start(f) … fを含む回の始まり / shots.latch(values,f) … idsを、その回の始まりの値にそろえる */
export function createShots({ids,length,repeat=()=>true,kf}){
 let doc=null,starts=[0];
 const at=(k,f)=>k.values(f),len=v=>Math.max(1,Math.round(length(v)));
 function start(f){
  const k=kf();if(!k||f<=0)return 0;if(doc!==k.doc){doc=k.doc;starts=[0]}
  if(!repeat(at(k,0)))return 0;
  if(!ids.some(i=>k.isAnimated(i))){const n=len(at(k,0));return Math.floor(f/n)*n}
  while(starts.at(-1)<=f)starts.push(starts.at(-1)+len(at(k,starts.at(-1))));
  let a=0,b=starts.length-1;while(b-a>1){const m=a+b>>1;starts[m]<=f?a=m:b=m}return starts[a];
 }
 function latch(v,f){const k=kf(),a=start(f);if(k)for(const i of ids)if(k.isAnimated(i))v[i]=k.value(i,a);return a}
 return {start,latch};
}
