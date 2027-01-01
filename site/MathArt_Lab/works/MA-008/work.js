// 九九の織物：1れつのビーズの数 × れつの数 のかたまりを、くり返して布にする
export default ({TAU,PI,clamp,mod,css,noise,blend,smooth})=>{
 // かたまりの中の (れつ j, 1れつの中の位置 i) を、分けた時の何番目のまとまりに入るか。わり切れない分は -1
 const part=(p,i,j)=>{if(p.split<2)return 0;const all=p.a*p.b,q=Math.floor(all/p.split),k=j*p.a+i;return k>=q*p.split?-1:Math.floor(k/q)};
 const kind=(p,i,j)=>p.look==='row'?j:p.look==='times'?(i+1)*(j+1)-1:Math.abs(i-(p.a-1)/2)+Math.abs(j-(p.b-1)/2)|0;
 return {
 hint:'なぞると布がゆれます。かどの丸をひっぱると、数が変わります',colors:['#5fd7d2','#f3b562','#aab4ff','#f26d8d','#4a7fae'],glow:.5,still:5,
 params:[
  {k:'a',ja:'1れつの数',min:1,max:9,v:6,unit:'こ',main:true,nice:[3,9]},
  {k:'b',ja:'れつの数',min:1,max:9,v:4,unit:'れつ',main:true,nice:[2,9]},
  {k:'turn',ja:'たてとよこを入れかえる',type:'toggle',v:false,main:true},
  {k:'rep',ja:'くり返し',min:1,max:6,v:3,main:true,nice:[2,5]},
  {k:'split',ja:'同じ数に分ける',type:'pick',opts:[[1,'分けない'],[2,'2つに'],[3,'3つに'],[4,'4つに']],v:1,main:true},
  {k:'look',ja:'色のきまり',type:'pick',opts:[['row','れつごと'],['times','かけ算の答え'],['mid','まん中から']],v:'times',main:true},
  {k:'form',ja:'糸の形',type:'pick',opts:[['weave','織り糸'],['bead','ビーズ'],['tile','タイル']],v:'weave',main:true},
  {k:'wind',ja:'風',min:0,max:1,step:.05,v:.5},
 ],
 presets:[
  {ja:'九九ぜんぶ',p:{a:9,b:9,rep:1,look:'times',form:'bead'}},
  {ja:'しま もよう',p:{a:5,b:6,rep:4,look:'row',form:'weave'},colors:['#ff5d8f','#ff9a76','#ffd98a','#c79bff','#7cc8ff']},
  {ja:'ひし形の布',p:{a:9,b:9,rep:3,look:'mid',form:'weave'},colors:['#ffd773','#e08b3a','#fff1c9','#b9572f','#8fb7c9']},
  {ja:'半分この布',p:{a:8,b:4,rep:2,split:2,look:'row',form:'bead'},colors:['#4be38a','#b7f06a','#23c4a7','#f6e58d','#5aa9ff']},
  {ja:'夜のタイル',p:{a:7,b:5,rep:3,look:'times',form:'tile'},colors:['#5b5bff','#2b7bff','#0fd4ff','#8a6bff','#b6f5ff']}],
 create(a){const waves=[];let last=0;
  const grid=()=>{const p=a.p,W=p.turn?p.b:p.a,H=p.turn?p.a:p.b,s=p.rep===1?Math.min(1.75*Math.min(a.w,1.3)/W,1.62/H):Math.max(Math.min(2*a.w/(W*p.rep),2*a.h/(H*Math.max(1,p.rep-1))),Math.sqrt(4*a.w*a.h/2300));return{W,H,s,x0:-W*s/2,y0:-H*s/2}};
  return {
  down(x,y){waves.push([x,y,a.t]);if(waves.length>6)waves.shift()},move(x,y){if(a.t-last>.14){last=a.t;this.down(x,y)}},
  handles(){const p=a.p,q=grid();return[{id:'c',x:-q.x0,y:-q.y0,move(x,y){const W=clamp(Math.round(2*x/q.s),1,9),H=clamp(Math.round(2*y/q.s),1,9);if(p.rep>1){a.set(p.turn?'b':'a',W);a.set(p.turn?'a':'b',H)}else{a.set(p.turn?'b':'a',clamp(Math.round((x-q.x0)/q.s),1,9));a.set(p.turn?'a':'b',clamp(Math.round((y-q.y0)/q.s),1,9))}}}]},
  draw(g,t){const p=a.p,{W,H,s,x0,y0}=grid(),one=p.rep===1,cx=one?0:Math.ceil((a.w+x0)/s)+1,cy=one?0:Math.ceil((a.h+y0)/s)+1,B=new Map;while(waves.length&&t-waves[0][2]>5)waves.shift();
   const amp=a.e.wind;g.globalCompositeOperation='lighter';
   for(let v=-cy;v<H+cy;v++)for(let u=-cx;u<W+cx;u++){const iu=mod(u,W),iv=mod(v,H),i=p.turn?iv:iu,j=p.turn?iu:iv,q=part(p,i,j);let x=x0+(u+.5)*s,y=y0+(v+.5)*s,b=.5+.34*Math.sin(x*1.7+y*1.1-t*.9+1.6*noise(x*1.1,y*1.1,t*.15));
    let dx=amp*.05*noise(x*1.3+9,y*1.3,t*.3),dy=amp*.05*noise(x*1.3,y*1.3+7,t*.3);for(const [X,Y,T] of waves){const d=Math.hypot(x-X,y-Y),k=(t-T)*.75-d;if(k>0&&k<.7){const f=Math.sin(k/.7*PI)*Math.exp(-(t-T)*.6);b+=f*.8;dx+=(x-X)/(d+.05)*f*.05;dy+=(y-Y)/(d+.05)*f*.05}}
    if(p.split>1)b*=q<0?.12:q===0?1.15:.75-q*.16;b=clamp(b,.04,1);const col=q<0?5:mod(kind(p,i,j),5),key=col*8+Math.min(7,Math.floor(b*8)),over=mod(u+v,2)===0;let l=B.get(key);if(!l)B.set(key,l=[]);l.push([x+dx,y+dy,over])}
   for(const [key,l] of B){const c=key>>3===5?[200,205,210]:a.k(key>>3),b=((key&7)+.8)/8;
    if(p.form==='weave'){ // 上に出る糸は長く、下へもぐる糸は短い
     g.beginPath();for(const [x,y,o] of l){const L=s*.62,w=s*.27;o?g.roundRect(x-L,y-w,2*L,2*w,w):g.roundRect(x-w,y-L,2*w,2*L,w)}g.fillStyle=css(c,.1+.42*b);g.fill();
     g.beginPath();for(const [x,y,o] of l){const L=s*.5;for(const k of[-.15,0,.15]){const m=k*s;o?(g.moveTo(x-L,y+m),g.lineTo(x+L,y+m)):(g.moveTo(x+m,y-L),g.lineTo(x+m,y+L))}}g.strokeStyle=css(blend(c,[255,255,255],.35),.12+.5*b);g.lineWidth=a.l;g.stroke()}
    else if(p.form==='bead'){const r=s*.4;g.beginPath();for(const [x,y] of l){g.moveTo(x+r,y);g.arc(x,y,r,0,TAU)}g.fillStyle=css(c,.1+.5*b);g.fill();g.strokeStyle=css(c,.3+.6*b);g.lineWidth=a.l*1.2;g.stroke();g.beginPath();for(const [x,y] of l){const z=r*.3;g.moveTo(x-r*.3+z,y-r*.35);g.arc(x-r*.3,y-r*.35,z,0,TAU)}g.fillStyle=css([255,255,255],.12+.55*b*b);g.fill()}
    else{g.beginPath();for(const [x,y] of l)g.rect(x-s*.45,y-s*.45,s*.9,s*.9);g.fillStyle=css(c,.08+.6*b);g.fill();g.beginPath();for(const [x,y] of l)g.rect(x-s*.28,y-s*.28,s*.56,s*.56);g.strokeStyle=css(blend(c,[255,255,255],.4),.5*b);g.lineWidth=a.l;g.stroke()}}},
  guide(g,label){const p=a.p,{W,H,s,x0,y0}=grid();g.fillStyle='rgba(0,0,0,.62)';g.beginPath();g.rect(-a.w,-a.h,2*a.w,2*a.h);g.rect(x0,y0,W*s,H*s);g.fill('evenodd');g.strokeStyle='#fff';g.strokeRect(x0,y0,W*s,H*s);g.lineWidth=a.g*1.2;g.strokeStyle='rgba(255,255,255,.75)';for(let j=0;j<p.b;j++){p.turn?g.strokeRect(x0+j*s+s*.06,y0+s*.06,s*.88,H*s-s*.12):g.strokeRect(x0+s*.06,y0+j*s+s*.06,W*s-s*.12,s*.88)}
   const n=String(p.a),m=String(p.b);label('w',0,y0-.07,p.turn?m:n,{size:1.4});label('h',x0-.09,0,p.turn?n:m,{size:1.4})}
 }},
 learn:{
  about:'白いわくの中を見ましょう。同じ数の{列|れつ}が、いくつかならんでいます。',
  tex(p){const all=p.a*p.b,o=[{note:`1れつに ${p.a}こずつ、${p.b}れつ分`,tex:`${p.a}\\times ${p.b}=${all}`},{note:'たてとよこを入れかえても、{答|こた}えは同じ',tex:`${p.a}\\times ${p.b}=${p.b}\\times ${p.a}`}];
   if(p.split>1){const q=Math.floor(all/p.split),r=all%p.split;o.push(r?{note:`${all}こは、${p.split}つに同じ数ずつ分けられません。${r}こ のこります（白いところ）。`}:{note:`ぜんたいの $\\dfrac{1}{${p.split}}$ は、いちばん明るい ${q}こ`,tex:`\\underbrace{${Array(p.split).fill(q).join('+')}}_{${p.split}}=${all}`})}return o},
  table:p=>({head:['れつ',...[1,2,3,4,5,6,7,8,9]],rows:[[`${p.a}のだん`,...[1,2,3,4,5,6,7,8,9].map(n=>p.a*n)]]}),
  ask:['{答|こた}えが12になる{織物|おりもの}を、いくつ作れますか。','「たてとよこを入れかえる」で、ビーズの数は{変|か}わりますか。','2つにも3つにも、ぴったり分けられる{織物|おりもの}をさがしましょう。']
 },
 check(){let ok=true;for(let x=1;x<10;x++)for(let y=1;y<10;y++)for(const k of[2,3,4]){const c=Array(k).fill(0);let r=0;for(let j=0;j<y;j++)for(let i=0;i<x;i++){const q=part({a:x,b:y,split:k},i,j);q<0?r++:c[q]++}ok&&=c.every(v=>v===c[0])&&r===x*y%k}return[['同じ数に分かれ、のこりも正しい',ok]]}
}};
