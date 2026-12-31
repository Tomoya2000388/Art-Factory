// 台紙の設計図。単位はすべて mm。画面の見本・印刷・PDFは、どれもこの同じ設計図から描くので、食い違わない。
//   sheet(設定, 文字の幅を測る関数, 画像の縦横比) → {w, h, pages, per, page(i)}
//   page(i) は描く物の並び：{t:'text',x,y,s,v,b,a,g} {t:'line',x,y,x2,y2,k,g} {t:'rect',x,y,w,h,k,g} {t:'img',x,y,w,h}
//     s=文字の大きさ b=太字 a=そろえ（start/end） k=線の太さ g=濃さ（0が黒、255が白）
import {words,school} from './words.js?v=1';
export const LAYOUTS={
 w1:{name:'横・1コマ',note:'大きく描く',w:297,h:210,per:1},
 w2:{name:'横・2コマ',note:'標準',w:297,h:210,per:2},
 w4:{name:'横・4コマ',note:'全体を見わたす',w:297,h:210,per:4},
 t4:{name:'縦・4コマ',note:'上から順に',w:210,h:297,per:4}
};
export const MAX_CUTS=100,MAX_START=9999,M=10; // M は余白
export const pagesOf=(cuts,layout)=>Math.ceil(cuts/LAYOUTS[layout].per);
export const numberOf=(s,i)=>s.num?String(s.start+i).padStart(3,'0'):'';
// 長い文字は小さくし、それでも入らなければ2行にする。戻り値：{size, lines}（入らなければ null。その時は page(i).over が付き、保存と印刷を止める）
export function fit(text,w,h,measure,max=3.8){
 for(let z=max;z>=2.6;z-=.2)if(measure(text,z)<=w)return {size:z,lines:[text]};
 for(let z=Math.min(2.6,h/2.15);z>=1.7;z-=.1){let cut=0;const all=[...text];while(cut<all.length&&measure(all.slice(0,cut+1).join(''),z)<=w)cut++;const rest=all.slice(cut).join('');if(measure(rest,z)<=w)return {size:z,lines:[all.slice(0,cut).join(''),rest]}}
 return null;
}
export function sheet(s,measure,ratio=0){
 const L=LAYOUTS[s.layout],tall=L.h>L.w,W=L.w-M*2,H=L.h-M*2,kid=school(s.grade),T=words(s.grade,tall),pages=pagesOf(s.cuts,s.layout),z=kid?3.8:3.1,step=kid?8.2:7.5;
 function page(n){
  const out=[],text=(x,y,size,v,o={})=>v&&out.push({t:'text',x,y,s:size,v,b:false,a:'start',g:0,...o}),line=(x,y,x2,y2,k=.2,g=90)=>out.push({t:'line',x,y,x2,y2,k,g}),rect=(x,y,w,h,k=.2,g=110)=>out.push({t:'rect',x,y,w,h,k,g});
  // 見出しと、書き込む下線。値があれば下線の上に印字する
  const blank=(x,y,w,label,value='',h=6,size=z)=>{text(x,y-1.1,size,label);const a=x+measure(label,size)+1.4,room=x+w-a;line(a,y,x+w,y);
   if(value){let f=fit(value,room-1,h,measure,Math.min(4,h*.72));if(!f){out.over=true;f={size:1.7,lines:['文字が長すぎて入りません']}}f.lines.forEach((v,i)=>text(a+.5,y-1-(f.lines.length-1-i)*f.size*1.08,f.size,v))}};
  const lined=(x,y,w,h,label)=>{rect(x,y,w,h);text(x+1.6,y+z+.9,z,label);const top=y+z+1.6,k=Math.max(1,Math.floor((y+h-top)/step)),d=(y+h-top)/k;for(let i=1;i<k;i++)line(x+1.6,top+d*i,x+w-1.6,top+d*i,.15,175)};
  const cutNo=(x,y,w,i)=>{const v=numberOf(s,i),q=5;text(x,y-1.2,q,T.cut,{b:true});const a=x+measure(T.cut,q,true)+2;v?text(a,y-1.2,q,v,{b:true}):line(a,y,x+w,y)};
  const picture=(x,y,w,h)=>{rect(x,y,w,h,.45,30);if(!ratio)return;const p=1.5,k=Math.min((w-p*2)/ratio,h-p*2),iw=k*ratio;out.push({t:'img',x:x+(w-iw)/2,y:y+(h-k)/2,w:iw,h:k})};
  const times=(x,y,w,keys)=>{const g=4,k=(w-g*(keys.length-1))/keys.length;keys.forEach((q,i)=>blank(x+(k+g)*i,y,k,T[q]))};
  // 上の案件情報
  const head=tall?16:13,tw=measure(T.title,6,true)+(tall?7:9),x0=M+tw,room=W-tw-19,f=s.info,rows=tall?[[['project',1]],[['work',1]]]:[[['project',.5],['work',.5]]],last=kid?[['person',.42],['group',.25],['date',.33]]:[['person',.55],['date',.45]];rows.push(last);
  text(M,M+7,6,T.title,{b:true});text(M+W,M+5,3.8,`${n+1} / ${pages}`,{a:'end'});
  const rh=head/rows.length;rows.forEach((r,i)=>{let x=x0;for(const [k,part] of r){const w=room*part;blank(x,M+rh*(i+1)-.6,w-4,T[k],k==='group'?'':f[k],rh);x+=w}});
  // コマ
  const top=M+head+4,body=H-head-4,gap=tall?3:4,cols=s.layout==='w4'?2:1,lines=L.per/cols,cw=(W-gap*(cols-1))/cols,ch=(body-gap*(lines-1))/lines;
  for(let q=0;q<L.per;q++){
   const i=n*L.per+q;if(i>=s.cuts)break;const x=M+(q%cols)*(cw+gap),y=top+Math.floor(q/cols)*(ch+gap);
   if(!s.memo){cutNo(x,y+6,26,i);picture(x,y+7.5,cw,ch-7.5);continue}
   if(s.layout==='w1'||s.layout==='w4'){
    const big=s.layout==='w1',st=8,ph=big?120:49,my=y+st+ph+2,mh=ch-st-ph-2,g=big?3:1.5,nw=big?40:27;
    cutNo(x,y+6.2,nw-3,i);times(x+nw+(big?cw-nw-150:0),y+6.2,big?150:cw-nw,['in','out','len']);picture(x,y+st,cw,ph);
    const p=[.42,.27,.31],m=cw-g*2;let mx=x;['act','sound','memo'].forEach((k,j)=>{lined(mx,my,m*p[j],mh,T[k]);mx+=m*p[j]+g});
   }else{
    const pw=tall?120:171,rx=x+pw+4,rw=cw-pw-4;picture(x,y,pw,ch);
    cutNo(rx,y+5.6,24,i);times(rx+(tall?30:rw/2+2),y+5.6,tall?rw-30:rw/2-2,['len']);times(rx,y+14,rw,['in','out']);
    const by=y+16.5,bh=ch-16.5,keys=tall?[['act',.53],['both',.47]]:[['act',.44],['sound',.25],['memo',.31]],g=1.5;let yy=by;for(const [k,p] of keys){const h=(bh-g*(keys.length-1))*p;lined(rx,yy,rw,h,T[k]);yy+=h+g}
   }
  }
  return out;
 }
 return {w:L.w,h:L.h,pages,per:L.per,page};
}
