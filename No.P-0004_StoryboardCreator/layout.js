// 台紙の設計図。A4の縦、単位はすべて mm。画面の見本・印刷・PDFは、どれもこの同じ設計図から描くので、食い違わない。
//   sheet(設定, 文字の幅を測る関数, 画像の縦横比, 画像のまわりが黒いか) → {w, h, pages, per, page(i)}
//   page(i) は描く物の並び：{t:'text',x,y,s,v,b,a,g} {t:'line',x,y,x2,y2,k,g,d} {t:'rect',x,y,w,h,k,g} {t:'fill',x,y,w,h,g} {t:'img',x,y,w,h}
//     s=文字の大きさ b=太字 a=そろえ（start/middle/end） k=線の太さ g=濃さ（0が黒、255が白） d=点線の間隔
import {words} from './words.js?v=2';
// 列：[見出しの名前, 幅, 点線で区切るか]。pic が絵の列、no が番号の入る列。fields は上に印字できる文字
export const LAYOUTS={
 scene:{name:'シーン',note:'番号・画面・内容・備考',per:5,cols:[['no',19],['pic',82],['act',73],['note',20]],fields:['title','person','work'],box:'wish',boxH:25},
 cut:{name:'カット',note:'SEと秒数の欄つき',per:5,cols:[['cut',13],['pic',89],['act',42],['se',33,true],['sec',17]],fields:['title','part','staff']},
 time:{name:'時間',note:'曲に合わせて作る',per:4,cols:[['time',24],['pic',78],['how',92]],fields:['title','song','name'],box:'memo',boxH:23}
};
export const MAX_PAGES=100,MAX_START=9999,M=8,W=210,H=297; // M は余白
const numbered=k=>k!=='time';
export const numberOf=(s,i)=>s.num&&numbered(s.layout)?String(s.start+i):'';
// 長い文字は小さくし、それでも入らなければ2行にする。戻り値：{size, lines}（入らなければ null。その時は page(i).over が付き、保存と印刷を止める）
export function fit(text,w,h,measure,max=3.8,bold=false){
 for(let z=max;z>=2.6;z-=.2)if(measure(text,z,bold)<=w)return {size:z,lines:[text]};
 for(let z=Math.min(2.6,h/2.15);z>=1.7;z-=.1){let cut=0;const all=[...text];while(cut<all.length&&measure(all.slice(0,cut+1).join(''),z,bold)<=w)cut++;const rest=all.slice(cut).join('');if(measure(rest,z,bold)<=w)return {size:z,lines:[all.slice(0,cut).join(''),rest]}}
 return null;
}
export function sheet(s,measure,ratio=0,dark=false){
 const L=LAYOUTS[s.layout],T=words(s.grade),pages=s.pages,R=W-M,K=.35;
 function page(n){
  const out=[],f=s.info,text=(x,y,size,v,o={})=>v&&out.push({t:'text',x,y,s:size,v,b:true,a:'start',g:0,...o}),line=(x,y,x2,y2,d=0,k=K)=>out.push({t:'line',x,y,x2,y2,k,g:0,d}),rect=(x,y,w,h)=>out.push({t:'rect',x,y,w,h,k:K,g:0});
  const put=(x,y,w,h,v,max=4,o={})=>{if(!v)return;let q=fit(v,w,h,measure,Math.min(max,h*.8),!!o.b);if(!q){out.over=true;q={size:1.7,lines:['文字が長すぎて入りません']}}q.lines.forEach((t,i)=>text(x,y-(q.lines.length-1-i)*q.size*1.12,q.size,t,{b:false,...o}))};
  // 見出しの後ろに、入れてあれば値を印字する。空なら手で書く
  const entry=(x,y,w,label,v,z=3.7,h=7)=>{text(x,y,z,label);const a=x+measure(label,z,true)+1.5;put(a,y,x+w-a-1,h,v)};
  const mark=s.num?`${n+1}`:'';
  put(W/2,M+6.5,R-M,7,f.title||T.title,6,{a:'middle',b:true});
  // 題の下の、名前などの行。top は表の上の端
  let top;
  if(s.layout==='scene'){
   const y=23.5;let x=M+8;line(M,y,M+98,y);line(M+108,y,R,y);
   for(const p of T.group){text(x,y-1.4,3.7,p);x+=measure(p,3.7,true)+9}x-=5;
   entry(x,y-1.4,M+98-x,T.person,f.person);entry(M+109,y-1.4,R-M-109,T.work,f.work);top=y+1.5;
  }else if(s.layout==='cut'){
   const y=23.5;entry(M+1,y-1.4,13,'No.',mark);entry(M+15,y-1.4,86,'Part：',f.part);entry(M+104,y-1.4,R-M-104,T.staff,f.staff);top=y;
  }else{
   const y=30,x=M+102;rect(M,17,102,13);text(M+1.3,17+4.6,3.7,T.song);put(M+3,y-1.6,97,7,f.song);line(x,y,R,y);
   const tail=T.sheets,tw=measure(tail,3.7,true);text(R-1,y-1.6,3.7,tail+'）',{a:'end'});const a=R-1-tw-3.7-10;text(a-3.7,y-1.6,3.7,'（');text(a+5,y-1.6,3.9,mark,{a:'middle',b:false});
   entry(x+1.5,y-1.6,a-3.7-x-2,T.name,f.name);top=y+2;
  }
  // 表
  const foot=L.box&&s.memo?L.boxH+2.2:s.layout==='scene'?8:0,end=H-M-foot,hh=5.6,y0=top+hh,rh=(end-y0)/L.per,xs=[];let x=M;
  for(const [k,w] of L.cols){xs.push(x);x+=w}
  L.cols.forEach(([k,w],i)=>{const v=T[k==='pic'&&s.layout==='time'?'draw':k],q=fit(v,w-1.6,hh,measure,3.7,true)||{size:2,lines:[v]};q.lines.forEach((t,j)=>text(xs[i]+w/2,y0-1.5-(q.lines.length-1-j)*q.size*1.1+(q.lines.length>1?.6:0),q.size,t,{a:'middle'}))});
  for(let q=0;q<L.per;q++){
   const y=y0+rh*q,i=n*L.per+q,at=L.cols.findIndex(c=>c[0]==='pic'),px=xs[at],pw=L.cols[at][1],v=numberOf(s,i);
   if(v)text(M+L.cols[0][1]/2,y+8,5,v,{a:'middle'});
   if(ratio){const e=.5;if(dark)out.push({t:'fill',x:px,y:y+e,w:pw,h:rh-e*2,g:0});const p=dark?0:.8,k=Math.min((pw-p*2)/ratio,rh-(p||e)*2),iw=k*ratio;out.push({t:'img',x:px+(pw-iw)/2,y:y+(rh-k)/2,w:iw,h:k})}
  }
  L.cols.forEach(([,w,dash],i)=>{if(i)line(xs[i],top,xs[i],end,dash?2.4:0)});line(M,y0,R,y0);
  for(let q=1;q<L.per;q++)line(M,y0+rh*q,R,y0+rh*q);rect(M,top,R-M,end-top);
  // 下の欄と、何枚目か
  const wide=s.layout==='scene'?R-M-measure(T.sheets,3.7,true)-32:R-M;if(L.box&&s.memo){const y=H-M-L.boxH;rect(M,y,wide,L.boxH);text(M+1.3,y+4.4,3.3,T[L.box])}
  if(s.layout==='scene'){const y=H-M-1.5,tw=measure(T.sheets,3.7,true),a=R-tw-1,b=a-2-10;text(R,y,3.7,T.sheets,{a:'end'});line(b,y+.6,b+10,y+.6);line(b-4,y+.8,b-.6,y-3.4);line(b-15,y+.6,b-5,y+.6);if(mark){text(b-10,y-.4,3.9,mark,{a:'middle',b:false});text(b+5,y-.4,3.9,`${pages}`,{a:'middle',b:false})}}
  return out;
 }
 return {w:W,h:H,pages,per:L.per,page};
}
