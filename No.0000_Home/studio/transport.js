// Art Factory Studio V2：再生・シーク。前のコマの結果を使う動きも、どの順番でシークしても必ず同じ絵になるようにする。
// 作品側はsimに次の関数を渡す。
//  begin(values)          0フレーム目の状態を作る
//  advance(values,frame)  1フレーム（1/30秒）進める
//  show(values,frame)     時間を進めずに、今の設定で描く
//  save() / load(state)   途中の状態の保存と復元（戻るシークを速くする）。saveが無い作品は、戻るたびに0フレーム目から計算する
// stateless:true の作品は、どのフレームもすぐ描ける（begin・advanceは使わない）。simIdsは一覧か、一覧を返す関数
export function createTransport({kf,sim,simIds=[],stateless=false,onFrame=()=>{},onBusy=()=>{},onPlay=()=>{},onError=e=>{throw e},fence=null,tune=()=>{}}){
 const SLICE=14,MAX_POINTS=120;
 // 値をドラッグしている間は、前の絵をGPUが描き終えるまで次を送らない。描画がたまると、つまみや数字まで遅れて動くため
 // fence() は「描き終えたか」を調べる関数を返す。tune(ミリ秒) は、ドラッグ中に描く直前に、前の絵にかかった時間を渡して呼ぶ
 let pending=null,sent=0,cost=0,gapUntil=0,heavy=0,touched=0;
 const drawing=()=>{if(!pending)return false;const t=performance.now()-sent;if(!pending()&&t<500)return true;pending=null;cost=t;gapUntil=performance.now()+Math.min(100,t*.5);return false};
 const watch=()=>{if(drawing())setTimeout(watch,4)}; // 手が止まっていても、かかった時間を正しく測る
 const REST=28; // 値を動かしている間、続けて描き直す間隔（ミリ秒）。映像は30fpsなので、それ以上は描かない
 let drawn=0,later=0,near=false;
 let frame=0,at=-1,playing=false,loop=true,gap=30,points=new Map(),job=0,busy=false,settle=0,t0=0,f0=0,stale=false,waiting=false;
 const values=f=>kf.values(f);
 const range=()=>kf.range;
 function setBusy(v,progress=0){if(v||busy){busy=v;onBusy(v,progress)}}
 function keep(){
  if(stateless||!sim.save||stale||at===0||points.has(at)||!(at%gap===0||at===range()[0]))return;
  points.set(at,sim.save());
  if(points.size>MAX_POINTS){gap*=2;for(const f of points.keys())if(f%gap&&f!==range()[0])points.delete(f)}
 }
 // targetに一番近い途中状態から始める
 function prepare(target){
  if(stateless){at=target;return}
  let best=-1;for(const f of points.keys())if(f<=target&&f>best)best=f;
  if(at>=0&&at<=target&&at>=best)return;
  near=false;
  if(best>=0){sim.load(points.get(best),values(best));at=best}else{sim.begin(values(0));at=0}
 }
 function step(){near=false;at++;if(!stateless)sim.advance(values(at),at);keep()}
 function draw(){
  clearTimeout(later);later=0;const held=kf.gesture&&fence;if(held){tune(cost);cost=0}
  drawn=performance.now();sim.show(values(frame),frame);
  if(held){sent=performance.now();heavy=sent-drawn;pending=fence();setTimeout(watch,0)}
  drawn=Math.max(drawn,performance.now()-4);onFrame(frame);
 }
 // 続けて届く変更（ドラッグなど）では、間隔を空けて描く。1回だけの変更はすぐ描き、最後の値も必ず描く
 function drawSoon(){
  const wait=drawn+REST-performance.now();
  if(wait<=0&&!later&&!kf.gesture){draw();return}
  onFrame(frame);touched=performance.now();
  // ドラッグ中は、つまみと数字を先に画面へ出してから描く。形の作り直しなどで重い時は、手が少し止まるのを待つ
  const run=()=>{later=0;if(playing||busy||!(at===frame||near))return;if(kf.gesture&&(drawing()||performance.now()<gapUntil||heavy>50&&performance.now()-touched<90&&performance.now()-drawn<600)){later=setTimeout(run,4);return}try{draw()}catch(e){onError(e)}};
  if(!later)later=setTimeout(run,Math.max(kf.gesture?8:0,wait));
 }
 // 戻り値：着いたらtrue、途中で別の操作に置き換わったらfalse
 function seek(target,{limit=true}={}){
  target=Math.max(0,Math.round(target));if(limit)target=Math.min(kf.duration-1,target);
  clearTimeout(settle);settle=0;clearTimeout(later);later=0;const id=++job;frame=target;
  if(stale){stale=false;at=-1}
  onFrame(frame);
  return new Promise(resolve=>{
   let from;
   const run=()=>{
    if(id!==job)return resolve(false);
    try{
     prepare(target);from??=at;
     const end=performance.now()+SLICE;
     while(at<target&&performance.now()<end)step();
     if(at<target){setBusy(true,(at-from)/(target-from));setTimeout(run,0);return}
     setBusy(false);draw();resolve(true);
    }catch(e){setBusy(false);onError(e);resolve(false)}
   };
   run();
  });
 }
 function anchor(){t0=performance.now();f0=frame}
 async function play(){
  if(playing||kf.locked)return;
  const [a,b]=range();playing=true;waiting=true;
  await seek(frame>=a&&frame<b-1?frame:a);
  waiting=false;anchor();if(playing){onPlay(true,frame);requestAnimationFrame(tick)}
 }
 function stop(){
  if(!playing)return;
  playing=false;onPlay(false,frame);void seek(frame);
 }
 async function wrap(){
  waiting=true;await seek(range()[0]);waiting=false;anchor();
  if(playing){onPlay(true,frame);requestAnimationFrame(tick)}
 }
 function tick(){
  if(!playing||waiting)return;
  try{
   const now=performance.now(),want=f0+Math.floor((now-t0)*kf.fps/1000),end=range()[1];
   if(at!==frame){void wrap();return}
   if(kf.gesture&&drawing()){requestAnimationFrame(tick);return}
   let moved=false;
   while(frame<want&&frame<end-1&&performance.now()-now<24){step();frame=at;moved=true}
   if(moved)draw();
   if(want>frame&&frame>=end-1){if(loop){void wrap();return}playing=false;onPlay(false,frame);if(stale)void seek(frame);return}
   // 計算が追いつかない時は、コマを飛ばさずゆっくり再生する
   if(want-frame>3)anchor();
  }catch(e){playing=false;onError(e);return}
  requestAnimationFrame(tick);
 }
 // 設定が変わった時。過去にさかのぼって影響する変更だけ計算し直す
 kf.on((doc,before)=>{
  if(frame>=doc.durationFrames){invalidate(-1);void seek(doc.durationFrames-1);return}
  const first=stateless?Infinity:kf.firstChange(before,doc,typeof simIds==='function'?simIds():simIds);
  if(first<Infinity)invalidate(first);
  else if(!waiting&&!busy&&!playing&&(at===frame||near))drawSoon();
 });
 // firstまでのコマは、今の計算結果をそのまま使える
 function invalidate(first){
  for(const f of points.keys())if(f>first)points.delete(f);
  if(at<=first&&at===frame&&!busy){if(!playing)drawSoon();return}
  // 再生中は今の状態のまま続け、止めた時・先頭に戻った時に正しい状態へそろえる
  if(playing&&!waiting){stale=true;return}
  // 操作中はその場の近い絵を先に見せ、手が止まったら0フレーム目から正しく計算する
  job++;setBusy(false);
  if(at===frame)near=true; // 計算済みの状態がまだ残っている間は、値を動かしながら見られる
  if(at>=0||near)try{drawSoon()}catch(e){onError(e);return}
  at=-1;clearTimeout(settle);settle=setTimeout(()=>{settle=0;void seek(frame)},120);
 }
 return {
  get frame(){return frame},get playing(){return playing},get busy(){return busy||!!settle},
  get loop(){return loop},set loop(v){loop=v},
  seek,play,stop,toggle:()=>playing?stop():void play(),redraw:()=>{if(!busy&&at===frame)draw()},
  reload(){points.clear();at=-1;return seek(frame)},
  // 書き出し用。1コマ先へ、必ず計算し終えてから戻る。limitなしで尺の外も計算できる
  goto:f=>f===at+1&&f>0&&!stale&&!settle?(step(),frame=f,draw(),Promise.resolve(true)):seek(f,{limit:false})
 };
}
