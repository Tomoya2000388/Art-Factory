import {runWork,R,C,K,N,f,THREE,TAU,EASE,clamp,lerp,smooth,rng} from '../No.0000_Home/studio/architecture/kit.js?v=20261231-13';
import {buildStructure,pose,towersOf,REST} from './structure.js?v=20261231-13';
import {createParts,createBack} from './render.js?v=20261231-13';
const T=(name,group,note,look,thumb=.5)=>({name,group,note,look,thumb}),A='階を組みかえる',B='窓と柱を並べかえる',D='建物を分ける・ねじる',E='別の建築になる';
const types={
 slide:T('階層スライド',A,'階が左右へ互い違いにずれます。上下の階は必ず重なりを残します。',{slide:.55,line:.8,behind:'frame'}),
 ring:T('回り続ける階',A,'階が帯のように回り、端から出た壁が反対側から現れます。',{ring:1,flow:'to',hold:0,ease:'soft',stagger:.35,dur:12},.3),
 drawer:T('引き出し',A,'階が引き出しのように、手前へ出て戻ります。',{pull:.8,order:'up',stagger:.7},.42),
 roll:T('階の回転',A,'階が横向きの軸で1回転します。',{roll:1,flow:'to',order:'down',stagger:.8,hold:.1,behind:'frame'},.42),
 restack:T('積み直し',A,'上下の階が入れ替わり、違う順番に積み直されます。',{restack:'cycle',stagger:.2,hold:.3,line:.8,behind:'frame'},.3),
 press:T('畳まれて建ち上がる',A,'階が地面まで畳まれ、下から建ち上がります。',{rise:1,riseMode:'flat',flow:'from',order:'up',stagger:.8,ease:'back',hold:.2,behind:'black'},.42),
 space:T('窓の間隔',B,'壁が伸び縮みして、窓が中央や端へ寄ります。',{spread:'center',stagger:.4,line:0}),
 count:T('窓が増える',B,'壁のすき間から新しい窓が現れ、等間隔の格子になります。',{count:1,extra:5,order:'center',line:0}),
 fewer:T('窓が減る',B,'窓が細く閉じて消え、少ない窓の建物になります。',{count:-.6,spread:'even',order:'random',line:0}),
 pier:T('窓と壁の入れ替え',B,'窓と、その隣の壁や柱が、すれ違って場所を換えます。',{swap:'pier',order:'ltr',stagger:.5,line:.7},.27),
 shuffle:T('区画の並べかえ',B,'窓のある区画が、スライドパズルのように並びを変えます。',{swap:'random',stagger:.35,line:.8},.27),
 split:T('左右に分かれる',D,'建物が真ん中から割れ、壁を縮めながら左右へ分かれます。',{gap:.4,towers:2,stagger:.35,behind:'light'}),
 towers:T('複数の棟になる',D,'1つの建物が、高さの違う何本もの塔に分かれます。',{gap:.45,towers:4,towerRise:.7,towerPull:.5,stagger:.4,behind:'light'}),
 twist:T('全体のねじれ',D,'棟ごとに、上の階ほど大きくねじれます。',{twist:.5,towers:3,gap:.3,stagger:.2,order:'up',behind:'frame'},.32),
 turn:T('棟の回転',D,'分かれた棟が柱のように1回転して、元の建物に戻ります。',{twist:1,twistMode:'all',towers:5,flow:'to',order:'ltr',stagger:.7,hold:.1},.4),
 grid:T('格子の超高層',E,'窓が増えて等間隔に並び、階の高さもそろった格子の建築になります。',{count:1,extra:8,spread:'even',narrow:0,rise:.25,riseMode:'top',pull:.15,line:.6}),
 step:T('段々のピラミッド',E,'上の階ほど細くなり、窓の間隔が詰まります。',{narrow:.7,narrowMode:'step',pull:.35,pullMode:'stair',behind:'light',stagger:.5}),
 invert:T('逆さの塔',E,'下の階ほど細くなり、上が大きく張り出します。',{narrow:.65,narrowMode:'inv',pull:.5,pullMode:'stair',behind:'light',stagger:.5}),
 decon:T('脱構築',E,'階が傾きを受け継ぎながら折れ曲がる、不安定な建築です。',{lean:.7,leanMode:'alt',slide:.2,slideMode:'random',narrow:.25,narrowMode:'random',towers:2,gap:.12,towerRise:.3,pull:.4,pullMode:'random',behind:'frame'}),
 journey:T('建築の旅',E,'いくつもの建築へ続けて変わり、最後に元の建物へ戻ります。',{shape:'steps',k2:'towers',k3:'grid',k4:'decon',dur:20,hold:.4,extra:6,towers:4,towerRise:0,narrow:.6,pull:.3,pullMode:'stair',behind:'light',stagger:.35},.42)
};
// 続けて変わる形
const NEXT={none:'なし',slide:'階のずれ',towers:'複数の棟',grid:'格子',steps:'段々',invert:'逆さの塔',center:'窓が中央へ',decon:'脱構築',twist:'ねじれ',mirror:'左右反転',flat:'畳まれる'};
const FORM={slide:{slide:.6},towers:{gap:.45,towerRise:.7,towerPull:.5},grid:{count:1,spread:'even'},steps:{narrow:.7,pull:.35,pullMode:'stair'},invert:{narrow:.65,narrowMode:'inv',pull:.5,pullMode:'stair'},center:{spread:'center'},decon:{lean:.7,leanMode:'alt',slide:.2,slideMode:'random',narrow:.25,narrowMode:'random',towerRise:.3,gap:.12,pull:.4,pullMode:'random'},twist:{twist:.5,gap:.3},mirror:{swap:'mirror'},flat:{rise:1,riseMode:'flat'}};
const L={live:true},on=k=>({live:true,when:s=>s[k]!==0&&s[k]!=='none'}),MODE={alt:'互い違い',wave:'波',stair:'階段状',random:'ばらばら',all:'すべて同じ'};
runWork({no:'T-0063',slug:'FacadeReconfiguration',title:'Facade Reconfiguration 建物の再構成',typeTitle:'組みかえ方',types,media:{A:'壁に貼る映像',B:'建物の後ろの映像'},
 defaults:{persp:.75,eyeY:.05,lightX:-.55,lightY:.7,amb:.2,winGlow:.9,glow:.8},colors:['#8FF6FF','#1F8BFF'],
 timeNote:'「変わって、戻る」では、最後のコマが最初のコマにつながります。',
 sections:[
  {title:'進み方',items:[
   C('flow','始まりと終わり',{both:'変わって、戻る',to:'元の建物 → 変形',from:'変形 → 元の建物'},'both',{cols:3,...L}),
   R('hold','止まっている時間',0,.8,.01,.25,f.off(f.pct),L),
   C('order','動く順番',{up:'下の階から',down:'上の階から',ltr:'左から',center:'中央から',random:'ばらばら',all:'一斉に'},'up',{...L,rnd:true}),
   R('stagger','順番のずれ',0,2,.05,.5,f.off(f.pct),{...L,rnd:[.2,1]}),
   C('ease','動き',{inout:'きびきび',soft:'なめらか',back:'行き過ぎて戻る',bounce:'弾む',linear:'一定'},'inout',{...L,rnd:['inout','soft','back']}),
   C('beat','テンポで刻む',{off:'刻まない',on:'拍ごとに進む'},'off',{cols:2,...L}),R('bpm','テンポ',40,200,1,120,v=>v+' BPM',{live:true,when:s=>s.beat==='on'&&s.timeBy!=='bpm'}),
   C('k2','続けて変わる形（2つ目）',NEXT,'none',L),C('k3','続けて変わる形（3つ目）',NEXT,'none',{live:true,when:s=>s.k2!=='none'}),C('k4','続けて変わる形（4つ目）',NEXT,'none',{live:true,when:s=>s.k2!=='none'&&s.k3!=='none'})]},
  {title:'つながりの条件',items:[
   R('bond','上下の階の重なり',0,1,.02,.45,v=>v?f.pct(v)+' 以上残す':'離れてもよい',{...L,note:'大きいほど、上の階が下の階に支えられた形を保ちます。'}),
   R('minGap','窓どうしの壁の幅',0,.6,.02,.16,v=>'壁の '+f.pct(v)+' 以上',L),N('建物の編集画面の「つながり」で窓どうしを結ぶと、並べかえても離れません。つながりを切った所は、棟の切れ目になりやすくなります。')]},
  {title:'階の組みかえ',items:[
   R('slide','階のずれ',-1.5,1.5,.05,0,f.off(f.pct),L),R('ring','端から回り込む',-3,3,1,0,f.off(v=>v+' 周'),L),C('slideMode','ずれ方',MODE,'alt',{live:true,when:s=>s.slide!==0||s.ring!==0}),
   R('pull','前へ出る',-1,2,.05,0,f.off(f.pct),L),C('pullMode','出方',MODE,'alt',{live:true,when:s=>s.pull!==0||s.roll!==0}),
   R('roll','横軸の回転',-2,2,.25,0,f.off(v=>f.deg(v*360)),L),
   R('rise','階の高さの差',0,1,.02,0,f.off(f.pct),L),C('riseMode','高さの配分',{top:'上ほど高い',bottom:'下ほど高い',alt:'互い違い',random:'ばらばら',flat:'地面に畳む'},'top',on('rise')),
   C('restack','積む順番',{none:'そのまま',cycle:'1階ずつ繰り上げ',pairs:'隣どうし交換',flip:'上下逆',random:'ばらばら'},'none',L)]},
  {title:'窓と柱の並べかえ',items:[
   C('spread','窓の間隔',{rest:'元のまま',even:'等間隔',center:'中央に集まる',sides:'両端に寄る',pairs:'2つずつ',left:'左に寄る',right:'右に寄る',random:'ばらばら'},'rest',L),
   C('swap','入れ替え',{none:'なし',pier:'窓と隣の壁・柱',neighbor:'隣の区画',mirror:'左右反転',random:'ばらばら'},'none',L),
   R('count','窓の数',-1,1,.1,0,v=>v>0?'増やす':v<0?f.pct(-v)+' 減らす':'元のまま',L),R('extra','増える窓（1つの階で）',1,16,1,4,v=>'+'+v,{when:s=>s.count>0||[s.k2,s.k3,s.k4].includes('grid')})]},
  {title:'棟に分ける・別の形にする',items:[
   R('towers','棟の数',1,8,1,1,v=>v+' 棟'),R('gap','棟の間隔',0,1,.02,0,f.off(f.pct),{live:true,when:s=>s.towers>1}),R('towerRise','棟の高さの差',-1,1,.05,0,f.off(f.pct),{live:true,when:s=>s.towers>1}),R('towerPull','棟の前後の差',-1,1.5,.05,0,f.off(f.pct),{live:true,when:s=>s.towers>1}),
   R('twist','縦軸の回転',-2,2,.05,0,f.off(v=>f.deg(v*360)),L),C('twistMode','ねじれ方',{stack:'上ほど大きく',alt:'階で互い違い',all:'棟ごとに回る'},'stack',{cols:3,...on('twist')}),
   R('narrow','階の幅の差',0,.9,.02,0,f.off(f.pct),L),C('narrowMode','幅の配分',{step:'上ほど細い',inv:'下ほど細い',glass:'真ん中が太い',barrel:'真ん中が細い',zig:'互い違い',random:'ばらばら'},'step',on('narrow')),
   R('lean','階の傾き',-1.5,1.5,.05,0,f.off(f.pct),L),C('leanMode','傾き方',{wave:'波',alt:'互い違い',top:'上ほど傾く',random:'ばらばら'},'wave',{cols:4,...on('lean')})]},
  {title:'建物の厚みと光',items:[
   R('thick','建物の奥行き',.05,1.5,.05,.4,v=>'壁の高さの '+f.pct(v)),R('reveal','窓の奥行き',0,3,.05,1,f.off(f.pct)),R('relief','柱の出っ張り',0,3,.05,1,f.off(f.pct)),K('sideCol','切り口の色','#6B6258'),
   C('behind','建物の後ろ',{black:'黒',light:'光',frame:'光る骨組み',media:'読み込んだ映像'},'light',{cols:4,...L}),R('backPow','後ろの明るさ',0,3,.05,1,f.off(f.pct),{live:true,when:s=>s.behind!=='black'}),
   R('line','動いている所の光の線',0,3,.05,.4,f.off(f.pct),L),R('lineRest','止まっている所の光の線',0,1,.02,0,f.off(f.pct),L),R('lineW','線の太さ',.01,.12,.005,.03,v=>Math.round(v*1000/10)+'',L),R('tint','動いている階を染める',0,1,.02,0,f.off(f.pct),L)]}
 ],
 build(c,s){
  const {wall:w}=c,depth=s.thick*w.h,S=buildStructure(c,{depth,reveal:s.reveal,relief:s.relief,extra:s.count>0||[s.k2,s.k3,s.k4].includes('grid')?s.extra:0}),N=s.towers,tower=towersOf(S,N),parts=createParts(c,S,s.sideCol),n=S.storeys.length;
  const back=createBack(c,[...S.storeys.map(v=>v.y0),w.y1],(S.storeys.find(v=>v.bays.length>1)||S.storeys[0]).bays.flatMap(b=>[b.x0,b.x1]).filter((v,i,a)=>a.indexOf(v)===i));back.mesh.position.z=-depth*1.15-w.h*.15;
  const rest=pose(S,REST,{N,tower,seed:1,hold:0,minGap:0}),R0=rng(s.seed+3),rnd=S.segs.map(()=>R0());
  // 元の建物は、計算を通さず読み込んだ位置そのものを使う
  for(const st of S.storeys)for(let t=0;t<N;t++){const g=st.segs.filter(v=>tower[st.i](clamp(v.bay,0,st.bays.length-1))===t);if(!g.length)continue;const x0=g[0].x0,x1=g.at(-1).x0+g.at(-1).w0,X=(x0+x1)/2;Object.assign(rest.blocks[st.i*N+t],{X,Y:st.cy,Z:-depth/2,rx:0,ry:0,rz:0,sy:1,ring:0,k:st.i});for(const v of g){rest.seg[v.id].x=v.x0-X;rest.seg[v.id].w=v.w0}}
  let key='',keys=[];
  const plan=()=>{const o={N,tower,seed:s.seed,hold:s.bond,minGap:s.minGap},base=Object.fromEntries(Object.keys(REST).map(k=>[k,s[k]])),list=[pose(S,base,o),...[s.k2,s.k3,s.k4].reduce((a,k)=>a.stop||k==='none'?Object.assign(a,{stop:true}):(a.push(k),a),[]).map(k=>pose(S,{...REST,...FORM[k]},o))];return s.flow==='to'?[rest,...list]:s.flow==='from'?[...list,rest]:[rest,...list,rest]};
  // 1本の中の、どの形からどの形へ、どこまで進んだか
  const clock=p=>{const m=keys.length-1,h=s.hold,slots=keys.length-(s.flow==='both'?1:0),hw=h/slots,tr=(1-h)/m;let x=p;const h0=s.flow==='both'?hw/2:hw;if(x<=h0)return [0,0];x-=h0;for(let j=0;j<m;j++){if(x<tr)return [j,x/tr];x-=tr;if(j===m-1)break;if(x<hw)return [j,1];x-=hw}return [m-1,1]};
  const blend=(a,b,q)=>({X:lerp(a.X,b.X,q),Y:lerp(a.Y,b.Y,q),Z:lerp(a.Z,b.Z,q),rx:lerp(a.rx,b.rx,q),ry:lerp(a.ry,b.ry,q),rz:lerp(a.rz,b.rz,q),sy:lerp(a.sy,b.sy,q),ring:lerp(a.ring,b.ring,q)});
  return {structure:S,update(t,now){s=now||s;
   const k=JSON.stringify([...Object.keys(REST),'k2','k3','k4','flow','bond','minGap','seed'].map(v=>s[v]));if(k!==key){key=k;keys=plan()}
   let [j,q]=clock(t.p);const P=keys[j],Q=keys[j+1],moving=q>0&&q<1;
   if(s.beat==='on'&&moving){const m=Math.max(1,Math.round((1-s.hold)/(keys.length-1)*t.dur*(s.timeBy==='bpm'?s.tbpm:s.bpm)/60)),x=q*m,i=Math.floor(x);q=(i+EASE.inout(clamp((x-i)*1.8)))/m}
   const e=EASE[s.ease],cache=[];let ring=false;
   // 階ごと動くときだけ外形で切る。窓だけが動くときは壁を外形の外まで伸ばし、輪郭を保つ
   const moved=B=>['X','Y','Z','rx','ry','rz','sy','ring'].some(k=>B.some((b,i)=>b&&Math.abs(b[k]-rest.blocks[i][k])>1e-3)),cut=moved(P.blocks)||moved(Q.blocks);
   for(const v of S.segs){
    const st=S.storeys[v.st],bt=v.st*N+tower[v.st](clamp(v.bay,0,st.bays.length-1)),a=P.blocks[bt],b=Q.blocks[bt];if(!a||!b)continue;
    let B=cache[bt];if(!B){const y=n>1?v.st/(n-1):0,x=clamp((rest.blocks[bt].X-w.x0)/w.w),o=s.order,late=(o==='up'?y:o==='down'?1-y:o==='ltr'?x:o==='center'?Math.abs(x-.5)*2:o==='random'?rnd[bt%rnd.length]:0)*(N>1||o==='up'||o==='down'||o==='random'?1:0),raw=clamp(q*(1+s.stagger)-late*s.stagger);
     const z=e(raw);B=cache[bt]={...blend(a,b,z),raw,z,go:4*raw*(1-raw)};
     // 場所を換える階や、回る階は、手前へ出てぶつかりを避ける
     const h=st.h;if(a.k!==b.k)B.Z+=Math.sin(Math.PI*clamp(raw))*(b.k<a.k?1.15:.02)*depth*(1+.12*Math.abs(a.k-b.k)*(b.k<a.k?1:0));
     if(b.rx!==a.rx)B.Z+=Math.abs(Math.sin(B.rx))*Math.hypot(h,depth)*.55;
     B.shift=0;if(B.ring){B.shift=((B.ring%w.w)+w.w)%w.w;if(B.shift>w.w-1e-4||B.shift<1e-4)B.shift=0;else ring=true}}
    const g=P.seg[v.id],d=Q.seg[v.id];if(!g||!d){continue}
    // 横の順番で動かすときは、区画ごとにも時間をずらす
    let zq=B.z,raw=B.raw;if(N===1&&(s.order==='ltr'||s.order==='center'||s.order==='random')&&q>0&&q<1){const bay=st.bays[clamp(v.bay,0,st.bays.length-1)],x=clamp((bay.cx-w.x0)/w.w);if(s.swap!=='none'&&s.order!=='random'){raw=clamp(q*(1+s.stagger)-(s.order==='ltr'?x:Math.abs(x-.5)*2)*s.stagger);zq=e(raw)}}
    const x=lerp(g.x,d.x,zq),wd=Math.max(0,lerp(g.w,d.w,zq)),cross=g.o!==d.o?Math.sin(Math.PI*clamp(raw))*(d.o>g.o?1:-.0)*(depth*.55+Math.max(0,...(v.cell?.parts||[]).map(r=>(r.depth||0)*w.h*s.relief)))*(1+.06*(v.bay%5)):0;
    const glow=Math.max(s.lineRest/Math.max(s.line,.01),4*raw*(1-raw)),le=v.part==='eL'||g.o!==d.o,re=v.part==='eR'||g.o!==d.o,tb=N>1;
    const S0=st.bays,t0=tower[v.st],lb=tb&&(v.part==='L')&&v.bay>0&&t0(v.bay)!==t0(v.bay-1),rb=tb&&(v.part==='R')&&v.bay<S0.length-1&&t0(v.bay)!==t0(v.bay+1);
    parts.put(0,v,B,x,wd,cross,glow,le||lb,re||rb,B.shift,cut);if(B.shift||ring)parts.put(1,v,B,x,B.shift?wd:0,cross,glow,le,re,B.shift-w.w,cut);
   }
   if(ring)for(const v of S.segs){const B=cache[v.st*N+tower[v.st](clamp(v.bay,0,S.storeys[v.st].bays.length-1))];if(B&&!B.shift)parts.put(1,v,B,0,0,0,0,0,0,0)}
   parts.flush(ring);const U=parts.U;U.line.value=Math.max(s.line,s.lineRest>0?.01:0);U.lineW.value=s.lineW;U.tint.value=s.tint;U.lc.value.copy(c.palette(t.p));U.side.value.set(s.sideCol);
   const b=back.U;b.mode.value={black:0,light:1,frame:2,media:3}[s.behind];b.k0.value.copy(c.pal[0]);b.k1.value.copy(c.pal[c.palN.value-1]);b.pow.value=s.behind==='black'?0:s.backPow*(s.behind==='light'?.55:1);
   if(s.behind==='media'){const m=c.clipTexture('B');if(m){c.fitClip(m,'B');b.map.value=m;b.rep.value.set(m.repeat.x,m.repeat.y,m.offset.x,m.offset.y)}else b.mode.value=0}
  },dispose(){parts.dispose()}};
 }
});
