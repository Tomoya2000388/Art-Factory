// 画面と操作。解析は dsp.js（別の場所で計算）、拍の計算は model.js、音は audio.js、波形は wave.js。
import {h,fill,btn,icon,svg,X_MARK,toast,banner,dialog,whenReleased,typing,shortcuts,narrow,storage,fileName,deliver} from '../../../Shared/support-kit/ui.js?v=2';
import * as M from './model.js?v=2';
import * as X from './exports.js?v=2';
import {decode,toMono,context,Player} from './audio.js?v=2';
import {refine} from './dsp.js?v=2';
import {demoSong,DEMO} from './demo.js?v=2';
import {makeWave} from './wave.js?v=3';
import * as L from './library.js?v=2';
import {drawStage} from './house.js?v=5';
const $=id=>document.getElementById(id),player=new Player;
// スマホなどの縦の画面では、右側の「速さ・位置・使う拍」も下の切り替えに入る
const phone=narrow(on=>{if(!on&&!['house','table'].includes(tab))tab='house';$('list').classList.remove('open');render()});

/* ---------- 状態 ---------- */
let songs=[],cur=null,sel=null,tab='house',blocked=false,audios=new Map,loop=null,job=null,taps=[],ev=[],ons=[];
const p=()=>songs.find(s=>s.id===cur)||null,live=()=>audios.get(cur)||null,dur=()=>p()?.source.duration||0;
const pool=new Map;let undo=[],redo=[],last=''; // 履歴には編集した値だけを入れる。解析結果は pool に置いたまま
const snap=()=>JSON.stringify({cur,list:songs.map(s=>[s.id,s.updatedAt,s.edit])});
function restore(text){
 const d=JSON.parse(text),was=cur;last=text;songs=d.list.map(([id,updatedAt,edit])=>Object.assign(pool.get(id),{updatedAt,edit}));cur=d.cur;if(was!==cur)enter();
 if(!p()?.edit.marks.some(m=>m.id===sel))sel=null;queue();render();if(was!==cur){wave.all();recall()}
}
function commit(){if(p())p().updatedAt=new Date().toISOString();undo.push(last);if(undo.length>100)undo.shift();redo=[];last=snap();queue();render()}
const doUndo=()=>{if(undo.length){redo.push(last);restore(undo.pop())}},doRedo=()=>{if(redo.length){undo.push(last);restore(redo.pop())}};

/* ---------- 保存 ---------- */
const store=storage('artfactory:p0002:state:v1');let timer=0;
const state=t=>{$('state').textContent=t;$('state').className=t==='未保存'?'warn':''};
function queue(){if(blocked){state('未保存');return}state('保存中');clearTimeout(timer);timer=setTimeout(flush,300)}
function flush(force){
 clearTimeout(timer);timer=0;const r=store.save(M.pack(songs),force===true);
 if(r==='saved'){blocked=false;state('保存済み');$('banner').hidden=true}else if(r==='conflict')conflict();else{state('未保存');banner('このブラウザに保存できませんでした。ファイルに残してください。',['この曲をファイルに保存',saveFile],['もう一度保存する',()=>flush()])}
}
function conflict(){blocked=true;clearTimeout(timer);timer=0;state('未保存');banner('別のタブで変更されました。どちらを残しますか？',['別のタブの内容を読み込む',()=>location.reload()],['この画面の内容で保存する',()=>flush(true)],['この曲をファイルに保存',saveFile])}
const send=(text,name,type)=>deliver(new Blob([text],{type}),name);
const saveFile=()=>{if(p())return send(JSON.stringify(M.toFile(p()),null,1),fileName(p().edit.name+'_BeatAnalyzer','json'),'application/json')};

/* ---------- 曲を読み込む ---------- */
let jobId=0,worker=null;
const cancel=()=>{jobId++;worker?.terminate();worker=null;job=null;cover()};
function step(text,progress=null){job={text,progress};cover()}
function run(pcm,id){return new Promise((ok,no)=>{
 worker?.terminate();const w=worker=new Worker(new URL('./analysis.worker.js?v=2',import.meta.url),{type:'module'});let shape;const end=()=>{w.terminate();if(worker===w)worker=null};
 w.onmessage=({data:m})=>{if(m.jobId!==jobId){end();return}if(m.type==='wave')shape=m.wave;else if(m.type==='progress')step('拍を探しています',m.progress);else{end();m.type==='result'?ok({shape,result:m.result}):no(new Error('解析できませんでした。'))}};
 w.onerror=e=>{e.preventDefault?.();end();no(new Error('解析を始められませんでした。ページを開き直してください。'))};w.postMessage({jobId:id,pcm},[pcm.buffer]);
})}
// 曲を切り替えた時の片付け。音は曲ごとに残してあるので、戻ってもすぐ続きから使える
function enter(){cancel();player.set(live()?.buffer||null);loop=null;player.setLoop(null);sel=null;taps=[]}
// 開いた音は、合計がこの大きさを超えるまで置いておく（超えたら古いものから。曲のファイルは残っているので、選べばまた開く）
const ROOM=(matchMedia('(pointer:coarse)').matches?150:700)*1024*1024;
function keepAudio(id,a){audios.delete(id);audios.set(id,{...a,id});let sum=0;for(const [k,v] of [...audios].reverse()){sum+=v.buffer.length*v.buffer.numberOfChannels*4;if(sum>ROOM&&k!==id)audios.delete(k)}}
// 今の曲の音がまだなければ、残してあるファイルから開く
async function recall(){const q=p();if(!q||live()||job)return;if(q.source.demo){void open(null,q);return}const f=await L.get(q.id);if(f&&cur===q.id&&!live()&&!job)void open(f,q)}
async function open(file,known=null){ // file がなければ見本の曲。known＝残してあったファイルを開き直す時の、その曲
 cancel();const id=++jobId,ok=()=>id===jobId;player.pause();if(!known)closeList(false);
 try{
  context(); // 押した時の操作の中で用意しておく（iPhoneで音を出すため）
  step(file?'曲を読み込んでいます':'見本の曲を用意しています');render();
  const buffer=file?await decode(file):await demoSong();if(!ok())return;step('拍を探しています',0);const pcm=await toMono(buffer);if(!ok())return;
  const {shape,result}=await run(pcm,id);if(!ok())return;
  let top=0;for(const v of shape.hi)if(v>top)top=v;for(const v of shape.lo)if(-v>top)top=-v;shape.gain=Math.min(20,1/(top||1));
  const src={name:file?file.name:DEMO.name,size:file?file.size:0,duration:buffer.duration,demo:!file},{pulse,lift,debug,...analysis}=result;shape.lift=lift;
  const old=known||songs.find(s=>s.source.demo===src.demo&&s.source.name===src.name&&s.source.size===src.size&&Math.abs(s.source.duration-src.duration)<.05),had=p(),moved=!!old&&cur!==old.id;job=null;
  let q=old;if(old)old.analysis=analysis;else{q={id:M.uid(),updatedAt:new Date().toISOString(),source:src,analysis,edit:M.newEdit((file?file.name.replace(/\.[^.]+$/,''):DEMO.name).slice(0,100)||'名前なし',analysis)};pool.set(q.id,q);songs.unshift(q)}
  keepAudio(q.id,{buffer,wave:shape,pulse});cur=q.id;enter();
  if(old){if(moved)last=snap();queue();if(!known)toast(moved?'前回の続きから始めます':'曲をつなぎました')}
  else{if(had&&!had.source.demo&&file&&!audios.has(had.id))toast('別の曲なので、新しく追加しました');commit()}
  render();wave.all();
  if(file&&!known)L.put(q.id,file).catch(()=>toast('曲をブラウザに残せませんでした。次に開く時は、曲を選び直してください'));
 }catch(e){if(!ok())return;job=null;cover();render();dialog('曲を開けませんでした',h('p',{},e.message||'もう一度試してください。'),songs.length>0&&h('p',{className:'soft'},'今ある曲の設定は変わっていません。'))}
}
const chooser=(accept,f)=>()=>{const i=h('input',{type:'file',accept,onchange:()=>i.files[0]&&f(i.files[0])});i.click()};
const chooseSong=chooser('audio/*,.mp3,.wav,.m4a,.aac,.ogg,.flac',f=>open(f)),chooseFile=chooser('.json,application/json',f=>openFile(f));
async function openFile(f){
 try{
  if(f.size>M.MAX_BYTES)throw new Error('ファイルが大きすぎます（20MBまで）。');const q=M.parse(await f.text());cancel();player.pause();
  if(songs.some(s=>s.id===q.id)||pool.has(q.id))q.id=M.uid();pool.set(q.id,q);songs.unshift(q);cur=q.id;enter();closeList(false);commit();wave.all();toast('読み込みました');
 }catch(e){dialog('読み込めませんでした',h('p',{},e.message),h('p',{className:'soft'},'今ある曲の設定は変わっていません。'))}
}
const take=f=>/\.json$/i.test(f.name)||f.type==='application/json'?openFile(f):open(f);
const reload=()=>p()?.source.demo?open(null):chooseSong();

/* ---------- 操作 ---------- */
const seek=t=>{player.at=Math.max(0,Math.min(dur(),t));if(live())player.seek(t);wave.show(head());tick()};
const head=()=>p()?Math.min(dur(),player.time):0;
function toggle(){if(!p())return;if(!live()){reload();return}player.playing?player.pause():player.play();setTimeout(playing)}
player.onend=()=>render();player.clicks=(a,b)=>ev.filter(e=>e.t>=a&&e.t<b);
function jump(dir){const t=head(),e=dir>0?ev.find(e=>e.t>t+.02):ev.findLast(e=>e.t<t-(player.playing?.35:.02));seek(e?e.t:dir>0?dur():0)}
function pick(id,go=true){sel=id;const m=p().edit.marks.find(m=>m.id===id);if(m&&go)seek(m.t);render();if(m&&!phone())$('m-label')?.focus()}
function mark(){if(!p())return;if(p().edit.marks.length>=M.MAX_MARKS){toast('印が多すぎます');return}const on=player.playing,m=M.addMark(p(),head());p().edit.show.manual=true;if(!on)sel=m.id;commit();if(on)toast(`印を打ちました（${M.clock(m.t,2)}）`);else if(!phone())$('m-label')?.focus()}
function removeMark(){const e=p()?.edit;if(!e?.marks.some(m=>m.id===sel))return false;e.marks=e.marks.filter(m=>m.id!==sel);sel=null;commit();toast('印を消しました（元に戻すで戻せます）');return true}
function tap(){
 if(!p())return;const now=player.playing?player.time:performance.now()/1000,on=player.playing;if(taps.length&&(now-taps.at(-1)>2||now<=taps.at(-1)||taps.on!==on))taps=[];taps.on=on;taps.push(now);if(taps.length>32)taps.shift();tapText();
}
function tapText(){const b=M.tapBpm(taps),o=$('tapped');if(!o)return;fill(o,!taps.length?h('span',{className:'soft'},'曲を流しながら、拍に合わせて4回以上押します（Tキーでも）'):b?h('div',{className:'row'},h('b',{},`${b.toFixed(1)} BPM`),btn('この速さにする',()=>useTap(b),{disabled:b<M.BPM_MIN||b>M.BPM_MAX})):h('span',{className:'soft'},`あと${4-taps.length}回`))}
function useTap(b){const t=taps.at(-1),on=taps.on;taps=[];if(!align(b)){M.setBpm(p(),+b.toFixed(2));if(on)M.moveAnchor(p(),t%(60/b))}commit();toast(`${+p().edit.bpm.toFixed(3)} BPM にしました`)}
// くり返し：今いる小節から4小節（速さが分からない曲は8秒）。端は拍に合わせて動く
function toggleLoop(){
 const q=p(),e=q.edit,t=head();if(loop)loop=null;else{const T=e.bpm?60/e.bpm:0,c=M.at(q,t);let a=T&&e.anchor!=null?e.anchor+(c?(c.bar-1)*e.beats*T:0):t,b=a+(T?4*e.beats*T:8);a=Math.max(0,a);b=Math.min(dur(),b);if(b-a<.2)a=Math.max(0,b-(T?e.beats*T:4));loop={a,b}}
 player.setLoop(loop);info();wave.draw();
}
const toBeat=t=>p().edit.bpm?M.nearestBeat(p(),t):t;
// だいたいの速さから、曲の音にぴったり合う速さと位置を探す
function align(b){const a=live(),q=p();if(!a?.pulse||!q.analysis.onsets.length)return false;const r=refine(q.analysis.onsets,a.pulse,b);if(!Number.isFinite(r.bpm)||Math.abs(r.bpm/b-1)>.05||!M.setBpm(q,r.bpm))return false;M.moveAnchor(q,r.anchor);return true}

/* ---------- 描画 ---------- */
let held=false;
const wave=makeWave($('wave'),$('over'),()=>({p:p(),wave:live()?.wave,dur:dur(),ev,ons,sel,loop,time:head()}),{
 scrubStart(t){if(sel){sel=null;render()}held=player.playing;player.pause();this.scrub(t)},scrub(t){player.at=t;player.scrub(t);tick()},scrubEnd(){if(held)player.play();held=false},
 dragLoop(part,l,d){const q=toBeat((part==='b'?l.b:l.a)+d),L=l.b-l.a;let {a,b}=l;if(part==='a')a=Math.min(q,b-.1);else if(part==='b')b=Math.max(q,a+.1);else{a=Math.max(0,Math.min(dur()-L,q));b=a+L}loop={a:Math.max(0,a),b:Math.min(dur(),b)};wave.draw()},dropLoop(){player.setLoop(loop)},
 pick:m=>pick(m.id),
 dragMark(m,t){m.t=+t.toFixed(6);sel=m.id;ev=p()?M.events(p()):[];wave.redraw()},dropMark(){p().edit.marks.sort((a,b)=>a.t-b.t);commit()}
});
const render=whenReleased(()=>{
 const q=p();ev=q?M.events(q):[];ons=q?M.onsets(q):[];
 document.body.classList.toggle('none',!q&&!job);$('empty').hidden=!!q||!!job;if(document.activeElement!==$('name'))$('name').value=q?.edit.name||'';$('name').disabled=!q;
 $('b-undo').disabled=!undo.length;$('b-redo').disabled=!redo.length;$('b-export').disabled=!q;$('b-title').firstChild.textContent=q?.edit.name||'曲を選ぶ';
 document.body.dataset.tab=tab;document.body.classList.toggle('marking',!!q&&!!sel);$('shade').hidden=!$('list').classList.contains('open');
 list();empty();cover();info();tabs();view();edit();wave.redraw();
});
function empty(){if($('empty').hidden)return;fill($('empty'),h('h2',{},'曲を入れると、拍の時刻が分かります'),h('p',{className:'soft'},'MP3かWAVを、ここにドロップするか選んでください。曲の速さと拍を自動で探して、映像を切り替えるタイミングの一覧を作ります。'),h('div',{className:'row'},btn('曲を選ぶ',chooseSong,{className:'btn solid'}),btn('見本の曲で試す',()=>open(null))),h('p',{className:'soft'},'曲はこの端末のブラウザの中だけに置き、外部には送りません。'))}
function cover(){
 const c=$('cover'),q=p();c.className='';c.hidden=!job&&(!q||!!live());if(c.hidden)return;
 if(job)fill(c,h('b',{},job.text),h('div',{className:'meter'+(job.progress==null?' wait':'')},h('i',{style:job.progress==null?{}:{width:job.progress*100+'%'}})),btn('やめる',()=>{cancel();render()}));
 else{c.className='slim';fill(c,h('span',{},q.source.demo?'見本の曲は、もう一度用意すると再生できます':`「${q.source.name}」を選ぶと、再生と波形が使えます`),btn(q.source.demo?'用意する':'曲を選ぶ',reload))}
}
const closeList=(draw=true)=>{$('list').classList.remove('open');if(draw)render()};
function list(){
 fill($('list'),btn('曲を選ぶ',chooseSong),
  ...songs.map(s=>h('div',{className:'song'+(s.id===cur?' on':'')},
   h('button',{type:'button',className:'open','aria-current':s.id===cur?'true':null,onclick:()=>{if(s.id!==cur){cur=s.id;enter();last=snap();wave.all()}closeList();recall()}},h('b',{},s.edit.name||'名前なし'),h('small',{},`${s.edit.bpm?+s.edit.bpm.toFixed(2)+' BPM　':''}${M.clock(s.source.duration,0)}`)),
   icon(X_MARK,`「${s.edit.name}」を一覧から消す`,()=>{songs=songs.filter(x=>x!==s);const here=s.id===cur;if(here){cur=songs[0]?.id||null;enter()}undo.push(last);redo=[];last=snap();queue();render();if(here){wave.all();recall()}toast(`「${s.edit.name}」を消しました（元に戻すで戻せます）`)},{className:'btn icon del'}))),
  h('div',{className:'foot'},h('button',{type:'button',className:'text',onclick:()=>open(null)},'見本の曲を開く'),h('button',{type:'button',className:'text',onclick:chooseFile},'保存したファイルを開く')));
}
const PLAY='M8 5v14l11-7z',PAUSE='M7 5h3v14H7zM14 5h3v14h-3z',PREV='M7 5v14M18 6l-8 6 8 6z',NEXT='M17 5v14M6 6l8 6-8 6z';
let clockAt=null,countAt=null,playBtn=null;
function info(){
 const q=p();if(!q){fill($('info'));return}
 clockAt=h('span',{className:'now'});countAt=h('span',{className:'count'});playBtn=icon(PLAY,'再生（Space）',toggle,{className:'btn icon solid',disabled:!!job},true);
 const play=h('div',{className:'row play'},icon(PREV,'前のタイミングへ',()=>jump(-1)),playBtn,icon(NEXT,'次のタイミングへ',()=>jump(1))),
  time=h('div',{className:'when'},clockAt,h('span',{className:'soft'},'/ '+M.clock(dur(),0))),
  acts=[btn('確認音',()=>{player.click=!player.click;info()},{'aria-pressed':String(player.click),title:'使うタイミングで「ピッ」と鳴らして、耳で確かめます'}),
   btn('くり返し',toggleLoop,{'aria-pressed':String(!!loop),title:'波形の上の水色の帯を、くり返し再生します。帯の端やまん中をドラッグすると範囲が変わります'}),
   btn('印を打つ',mark,{title:'今の位置に、自分の印を付けます（M）'})],
  zoom=[icon('M5 12h14','縮小',()=>wave.zoom(1.6)),icon('M5 12h14M12 5v14','拡大',()=>wave.zoom(1/1.6)),btn('全体',()=>wave.all())];
 if(phone())fill($('info'),play,time,countAt,h('div',{className:'join'},acts,zoom));
 else fill($('info'),play,time,countAt,h('div',{className:'join'},acts),
  h('label',{className:'vol'},h('span',{},'音量'),h('input',{type:'range','aria-label':'音量',min:0,max:1,step:.01,value:player.volume,oninput:e=>player.setVolume(+e.target.value)})),
  h('div',{className:'join right'},zoom));
 playing();
}
let shown=null;
function playing(){if(!playBtn)return;if(shown!==playBtn||playBtn.on!==player.playing){shown=playBtn;playBtn.on=player.playing;fill(playBtn,svg(player.playing?PAUSE:PLAY,true));const t=player.playing?'止める（Space）':'再生（Space）';playBtn.title=t;playBtn.setAttribute('aria-label',t)}tick()}
function tick(){ // 再生位置で変わる所だけを描く
 const q=p();if(!q||!clockAt)return;const t=head(),c=M.at(q,t);clockAt.textContent=M.clock(t,2);fill(countAt,h('b',{},c?c.bar:'–'),h('span',{className:'soft'},'小節'),h('b',{},c?c.beat:'–'),h('span',{className:'soft'},'拍目'));
 if(player.playing)wave.follow();wave.draw();if(tab==='house'){const c=$('house');if(c)drawStage(c,ev,t)}else rowNow(t);
}
function frame(){requestAnimationFrame(frame);if(playBtn&&playBtn.on!==player.playing)playing();else if(player.playing)tick()}
const names=()=>phone()?{house:'見る',speed:'速さ',place:'位置',use:'使う拍',table:'一覧'}:{house:'建物で見る',table:'時刻の一覧'};
function tabs(){$('tabs').replaceChildren(...(p()?Object.entries(names()):[]).map(([k,t])=>h('button',{type:'button',role:'tab','aria-selected':String(tab===k),onclick:()=>{tab=k;if(phone())sel=null;render()}},t)))}
function view(){
 const q=p(),box=$('view');if(!q){fill(box);return}if(tab==='table')return table();if(tab!=='house'){fill(box);return}
 fill(box,h('div',{className:'legend'},h('span',{},h('i',{className:'bar'}),'小節の頭'),h('span',{},h('i'),'拍'),h('span',{},h('i',{className:'dot'}),'ドン'),h('span',{},h('i',{className:'box'}),'パン'),h('span',{},h('i',{className:'tick'}),'チッ'),h('span',{},h('i',{className:'tri'}),'自分の印'),h('span',{},h('i',{className:'low'}),'低い音の大きさ')),
  h('canvas',{id:'house',role:'img','aria-label':'タイミングに合わせて光る見本の建物'}),
  h('p',{className:'soft'},'再生すると、選んだタイミングで建物が光ります。小節の頭＝全部の窓、拍＝窓が外から内へ、ドン＝屋根、パン＝柱、チッ＝壁の帯、自分の印＝建物全体。ドン・パン・チッは「音が鳴った瞬間」に印を入れると光ります。'));drawStage($('house'),ev,head());
}
/* 一覧：見えている行だけを作る */
const ROW=matchMedia('(pointer:coarse)').matches?44:36;let rows=[],scroller=null,nowRow=-1,keep=0;
function table(){
 const q=p();rows=M.events(q,true);nowRow=-1;if(scroller?.isConnected)keep=scroller.scrollTop;
 const pad=h('div',{style:{height:rows.length*ROW+'px'}});scroller=h('div',{className:'scroll',onscroll:paintRows},pad);
 fill($('view'),h('div',{className:'row'},h('b',{},`${rows.length}個`),h('span',{className:'soft'},'行を押すと、その時刻へ移動します。'),h('label',{className:'row',style:{marginLeft:'auto'}},'フレーム',fpsSelect())),
  h('div',{className:'table'},h('div',{className:'tr th'},h('span',{},'時刻'),h('span',{},'フレーム'),h('span',{className:'tc'},'タイムコード'),h('span',{},'小節・拍'),h('span',{},'種類'),h('span',{},'名前')),scroller));scroller.scrollTop=keep;paintRows();rowNow(head());
}
const fpsSelect=()=>h('select',{'aria-label':'フレームレート',style:{width:'112px'},onchange:e=>{p().edit.fps=e.target.value;commit()}},Object.keys(M.FPS).map(k=>h('option',{value:k,selected:k===p().edit.fps},k+' fps')));
function paintRows(){
 const s=scroller,q=p();if(!s||!q)return;const a=Math.max(0,Math.floor(s.scrollTop/ROW)-4),b=Math.min(rows.length,a+Math.ceil((s.clientHeight||400)/ROW)+9),f=q.edit.fps;
 [...s.querySelectorAll('.tr')].forEach(e=>e.remove());
 for(let i=a;i<b;i++){const e=rows[i];s.append(h('button',{type:'button',className:'tr'+(e.down?' down':'')+(i===nowRow?' now-row':''),'aria-current':e.id&&e.id===sel?'true':null,style:{top:i*ROW+'px'},onclick:()=>{if(e.id)pick(e.id);else{if(sel){sel=null;render()}seek(e.t)}}},
  h('span',{},M.clock(e.t)),h('span',{},M.frameOf(e.t,f)),h('span',{className:'tc'},M.timecode(e.t,f)||'–'),h('span',{},e.bar?`${e.bar}・${e.beat}`:''),h('span',{},M.nameOf(e)),h('span',{},e.type==='manual'?e.label:'')))}
}
function rowNow(t){if(tab!=='table'||!scroller)return;let i=0,j=rows.length;while(i<j){const m=(i+j)>>1;rows[m].t<=t+.0005?i=m+1:j=m}i--;if(i===nowRow)return;nowRow=i;if(player.playing&&i>=0){const y=i*ROW,s=scroller;if(y<s.scrollTop||y>s.scrollTop+s.clientHeight-ROW*2)s.scrollTop=y-ROW*2}paintRows()}

/* ---------- 右側 ---------- */
const SURE={high:['自信：高い','全体を通して拍がそろっています。再生して確かめてください。'],medium:['自信：ふつう','だいたい合っていそうです。確認音を鳴らして、耳で確かめてください。'],low:['自信：低い','拍がはっきりしないか、途中で速さが変わる曲かもしれません。1つの速さでは、途中からずれることがあります。'],unavailable:['拍は見つかりませんでした','曲を流しながらタップするか、BPMを入れてください。']};
function timeField(id,label,value,set,extra){const i=h('input',{id,value:M.clock(value),inputMode:'decimal','aria-label':label,autocomplete:'off',onkeydown:e=>{if(e.key==='Enter')i.blur()},onchange:()=>{const v=M.parseTime(i.value);if(v==null||v>dur()+.001){toast('時刻は 1:02.5 の形で、曲の長さの中で入れてください');i.value=M.clock(value);return}set(v)}});return h('div',{className:'time'},label,i,extra)}
function edit(){
 const q=p(),box=$('edit'),keepId=document.activeElement?.closest?.('#edit')&&document.activeElement.id;
 if(!q){fill(box,h('h2',{},'拍の調整'),h('p',{className:'soft'},'曲を入れると、ここで速さや拍の位置を直せます。'));return}
 const e=q.edit,m=e.marks.find(m=>m.id===sel),close=icon(X_MARK,'閉じる',()=>{sel=null;render()});
 if(m)fill(box,h('div',{className:'head'},h('h2',{},'自分の印'),close),
  h('label',{className:'stack'},'名前',h('input',{id:'m-label',value:m.label,maxLength:200,placeholder:'例：ここで崩れる',autocomplete:'off',onkeydown:e=>{if(e.key==='Enter')e.target.blur()},onchange:x=>{m.label=x.target.value.trim();commit()}})),
  timeField('m-time','時刻',m.t,v=>{m.t=+v.toFixed(6);e.marks.sort((a,b)=>a.t-b.t);commit()}),
  h('div',{className:'two'},...[[-1,'− 1フレーム'],[1,'＋ 1フレーム']].map(([d,t])=>btn(t,()=>{m.t=+Math.max(0,Math.min(dur()-.001,M.frameTime(M.frameOf(m.t,e.fps)+d,e.fps))).toFixed(6);e.marks.sort((a,b)=>a.t-b.t);commit();seek(m.t)}))),
  btn('近くの音に合わせる',()=>{const o=M.nearestOnset(q,m.t);if(!o){toast('近くに、はっきりした音がありません');return}m.t=+o.t.toFixed(6);e.marks.sort((a,b)=>a.t-b.t);commit();seek(m.t)}),
  e.bpm&&btn('近くの拍に合わせる',()=>{m.t=+Math.min(dur()-.001,M.nearestBeat(q,m.t)).toFixed(6);e.marks.sort((a,b)=>a.t-b.t);commit();seek(m.t)}),
  h('hr'),btn('消す',removeMark,{title:'Delete・BackSpaceキーでも消せます'}),h('p',{className:'soft'},'波形の三角をドラッグしても動かせます。'));
 else{
  const bpm=h('input',{id:'f-bpm',value:e.bpm?+e.bpm.toFixed(3):'',placeholder:'–',inputMode:'decimal','aria-label':'BPM',autocomplete:'off',onkeydown:x=>{if(x.key==='Enter')bpm.blur()},onchange:()=>{const v=+bpm.value;if(!bpm.value.trim()||!M.setBpm(q,v)){toast(`BPMは${M.BPM_MIN}〜${M.BPM_MAX}で入れてください`);bpm.value=e.bpm??'';return}commit()}});
  const by=k=>btn(k===2?'×2':'÷2',()=>{M.setBpm(q,e.bpm*k);commit()},{disabled:!e.bpm||e.bpm*k>M.BPM_MAX||e.bpm*k<M.BPM_MIN}),[sure,why]=SURE[q.analysis.confidence];
  const opts=(o,v,set,label,off)=>h('select',{'aria-label':label,disabled:off,onchange:x=>{set(x.target.value);commit()}},Object.entries(o).map(([k,t])=>h('option',{value:k,selected:k===v},t))),on=(k,t)=>h('label',{className:'check'},h('input',{id:'s-'+k,type:'checkbox',checked:e.show[k],onchange:x=>{e.show[k]=x.target.checked;commit()}}),t);
  const others=q.analysis.candidates.filter(c=>!e.bpm||Math.abs(c.bpm/e.bpm-1)>.005);
  const now=f=>btn('今の位置',f);
  const small=phone(),speed=[h('h2',{},'速さ（BPM）'),
   h('div',{className:'bpm'},bpm,by(.5),by(2)),
   h('p',{className:q.analysis.confidence==='high'||q.analysis.confidence==='medium'?'soft':'warn',style:{fontSize:'13px'}},h('b',{},sure),h('br'),h('span',{style:{fontWeight:400}},why)),
   others.length>0&&h('div',{className:'row'},h('span',{className:'soft'},'ほかの候補'),others.map(c=>btn(String(+c.bpm.toFixed(2)),()=>{const r=e.bpm?c.bpm/e.bpm:0;M.setBpm(q,c.bpm);if(Math.abs(r-2)>.03&&Math.abs(r-.5)>.01)M.moveAnchor(q,c.anchor);commit()}))),
   btn('曲に合わせてタップ',()=>{},{className:'btn tap wide',onpointerdown:x=>{if(!x.button)tap()},onkeydown:x=>{if(x.key==='Enter'&&!x.repeat){x.preventDefault();tap()}}}),h('div',{id:'tapped'})],
  place=[h('h2',{},'拍の位置'),
   h('div',{className:'two'},btn('◀ 少し早く',()=>{M.moveAnchor(q,e.anchor-.01<0?e.anchor-.01+60/e.bpm*e.beats:e.anchor-.01);commit()},{disabled:!e.bpm,title:'0.01秒ずつ'}),btn('少し遅く ▶',()=>{M.moveAnchor(q,e.anchor+.01);commit()},{disabled:!e.bpm,title:'0.01秒ずつ'}),
    btn('今の位置を拍に',()=>{M.moveAnchor(q,head());commit();toast('ここを1拍目にして、拍を並べ直しました')},{disabled:!e.bpm,title:'再生位置ちょうどを1拍目にします'}),btn('音に合わせ直す',()=>{if(align(e.bpm)){commit();toast(`${+e.bpm.toFixed(3)} BPM に合わせました`)}else toast(live()?'近い速さの拍が見つかりませんでした':'先に曲を選んでください')},{disabled:!e.bpm,title:'今のBPMの近くで、曲に一番合う速さと位置を探します'})),
   h('div',{className:'opt'},h('span',{},'1小節の拍数'),h('select',{'aria-label':'1小節の拍数',onchange:x=>{e.beats=+x.target.value;commit()}},Array.from({length:11},(_,i)=>h('option',{value:i+2,selected:i+2===e.beats},`${i+2}拍`)))),
   h('span',{},'小節の頭（1拍目）'),h('div',{className:'two'},btn('◀ 1拍前へ',()=>{M.shiftBar(q,-1);commit()},{disabled:!e.bpm}),btn('1拍後ろへ ▶',()=>{M.shiftBar(q,1);commit()},{disabled:!e.bpm})),
   btn('今の拍を1拍目にする',()=>{M.moveAnchor(q,M.nearestBeat(q,head()));commit()},{disabled:!e.bpm}),h('p',{className:'soft',style:{fontSize:'13px'}},'1拍目は自動では聞き分けられないので、仮の位置です。')],
  use=[h('h2',{},'使うタイミング'),
   h('div',{className:'opt'},on('beat','拍'),opts(M.EVERY,e.every,v=>{e.every=v},'拍の選び方',!e.show.beat)),
   h('div',{className:'opt'},on('onset','音が鳴った瞬間'),opts(M.SENSES,e.sense,v=>{e.sense=v},'音を拾う量')),
   h('div',{className:'opt kind'},h('span',{className:'soft'},'音の種類'),opts(M.KINDS,e.kind,v=>{e.kind=v},'音の種類',!e.show.onset)),
   on('manual',`自分の印（${e.marks.length}個）`),
   h('hr'),h('h2',{},'使う範囲'),
   timeField('r-in','始まり',e.in,v=>range(v,null),now(()=>range(head(),null))),timeField('r-out','終わり',M.outOf(q),v=>range(null,v),now(()=>range(null,head()))),
   (e.in>0||e.out!=null)&&btn('曲の全体に戻す',()=>{e.in=0;e.out=null;commit()})];
  fill(box,small?{speed,place,use}[tab]||[]:[...speed,h('hr'),...place,h('hr'),...use]);tapText();
 }
 if(edit.at!==tab+sel){edit.at=tab+sel;box.scrollTop=0}if(keepId&&$(keepId))$(keepId).focus({preventScroll:true});
}
function range(a,b){const e=p().edit,i=a??e.in,o=b??M.outOf(p());if(i>=o-.001){toast('始まりは、終わりより前にしてください');render();return}e.in=+i.toFixed(6);e.out=o>=dur()-.001?null:+o.toFixed(6);commit()}

/* ---------- 書き出し ---------- */
function exporter(){
 const q=p();if(!q)return;const e=q.edit,again=()=>{commit();exporter()},n=M.events(q,true),count=t=>n.filter(x=>x.type===t).length,sum=[['beat',e.every==='1'?'拍':M.EVERY[e.every]+'の拍'],['onset','音が鳴った瞬間'+(e.kind==='all'?'':'：'+M.KINDS[e.kind])],['manual','自分の印']],base=e.name||'BeatAnalyzer',none=!n.length;
 const file=(t,d,label,f,solid)=>h('div',{className:'file'},h('b',{},t),btn(label,f,{disabled:none,className:'btn'+(solid?' solid':'')}),h('p',{className:'soft',style:{gridColumn:'1/-1'}},d));
 dialog('書き出し',
  h('div',{className:'kinds'},sum.map(([k,t])=>h('label',{className:'check'},h('input',{type:'checkbox',checked:e.show[k],onchange:x=>{e.show[k]=x.target.checked;again()}}),t,h('span',{className:'soft'},e.show[k]?`${count(k)}個`:''))),
   h('div',{className:'opt'},h('span',{},'拍の選び方'),h('select',{'aria-label':'拍の選び方',onchange:x=>{e.every=x.target.value;again()}},Object.entries(M.EVERY).map(([k,t])=>h('option',{value:k,selected:k===e.every},t)))),
   h('div',{className:'opt'},h('span',{},'フレームレート'),h('select',{'aria-label':'フレームレート',onchange:x=>{e.fps=x.target.value;again()}},Object.keys(M.FPS).map(k=>h('option',{value:k,selected:k===e.fps},k+' fps'))))),
  h('p',{},h('b',{},`合計 ${n.length}個`),e.in>0||e.out!=null?`　${M.clock(e.in,2)}〜${M.clock(M.outOf(q),2)}（時刻は曲の先頭から）`:''),
  e.show.beat&&(q.analysis.confidence==='low'||q.analysis.confidence==='unavailable')&&h('p',{className:'warn'},'拍の自信が低い曲です。確認音で確かめてから使ってください。'),h('hr'),
  file('After Effectsのマーカー（お試し）','実行すると、時刻どおりにマーカーが並びます。本物のAfter Effectsではまだ確かめていないので、コピーしたプロジェクトで試してください。','JSXを保存',()=>send(X.jsx(q),fileName(base+'_AfterEffects','jsx'),'text/plain'),true),
  h('ol',{className:'steps'},h('li',{},'曲のレイヤーを1つ選ぶ（選ばなければコンポジションに付きます）'),h('li',{},'ファイル → スクリプト → スクリプトファイルを実行 で、保存したJSXを選ぶ')),
  file('表（CSV）','Excelやスプレッドシートで開ける時刻表。チームでの共有に。','CSVを保存',()=>send(X.csv(q),fileName(base+'_timing','csv'),'text/csv')),
  file('プログラム用（JSON）','TouchDesignerなど、ほかのソフトで読み込むための時刻表。','JSONを保存',()=>send(X.timing(q),fileName(base+'_timing','json'),'application/json')),h('hr'),
  ...workPicker(q),
  h('div',{className:'file'},h('b',{},'この曲の全部を保存'),btn('保存',saveFile),h('p',{className:'soft',style:{gridColumn:'1/-1'}},'続きから編集するためのファイル。別のパソコンでは「保存したファイルを開く」で読み込みます。曲そのものは入りません。')));
}

// 制作ツールを開くと、「拍でキーフレーム」にこの曲が選ばれている（studio/saved-beats.js）
let work='works/No.T-0003_Plexus/';
function workPicker(q){
 const box=h('div',{className:'file'},h('b',{},'制作ツールで使う'),btn('開く',()=>{if(timer)flush();window.open(`../../../Tools/${work}?beats=${encodeURIComponent(q.id)}${matchMedia('(pointer:coarse)').matches?'&ui=tablet':''}`,'_blank','noopener')},{disabled:!q.edit.bpm&&!q.analysis.onsets.length}),h('p',{className:'soft',style:{gridColumn:'1/-1'}},'音やテンポに連動できる作品だけが並びます。選んだ作品の「拍でキーフレーム」で、設定を曲に合わせて動かせます。'));
 import('../../../Shared/studio/beat-works.js?v=1').then(({beatWorks})=>{
  const groups=new Map;for(const w of beatWorks){const to=w.links.find(l=>l.main).href;if(!groups.has(w.category))groups.set(w.category,[]);groups.get(w.category).push([to,`${w.no} ${w.name} ${w.ja}`])}
  box.append(h('select',{'aria-label':'作品',style:{gridColumn:'1/-1'},onchange:e=>{work=e.target.value}},[...groups].map(([label,l])=>h('optgroup',{label},l.map(([to,t])=>h('option',{value:to,selected:to===work},t))))));
 }).catch(()=>{});
 return matchMedia('(pointer:coarse) and (max-width:600px)').matches?[]:[box,h('hr')];
}

/* ---------- 画面全体の操作 ---------- */
$('b-title').onclick=$('b-list').onclick=()=>{$('list').classList.add('open');render()};new ResizeObserver(()=>{const c=$('house');if(c)drawStage(c,ev,head())}).observe($('view'));$('shade').onclick=()=>closeList();$('b-undo').onclick=doUndo;$('b-redo').onclick=doRedo;$('b-export').onclick=exporter;
$('name').onchange=()=>{const v=$('name').value.trim();if(v&&v!==p().edit.name){p().edit.name=v;commit()}$('name').value=p().edit.name};$('name').onkeydown=e=>{if(e.key==='Enter')$('name').blur()};
shortcuts({undo:()=>{doUndo();if(document.activeElement===$('name'))$('name').value=p()?.edit.name||''},redo:()=>{doRedo();if(document.activeElement===$('name'))$('name').value=p()?.edit.name||''},busy:()=>render.isDown(),remove:e=>{if(!sel||render.isDown())return false;if(!e.repeat)removeMark();return true},
 other(e){
  if(e.key==='Escape'){if($('list').classList.contains('open'))closeList();else if(!typing()&&sel){sel=null;render()}return}
  if(typing()||e.altKey||!p()||document.activeElement?.matches('select'))return;const k=e.key.toLowerCase();
  if(e.key===' '){e.preventDefault();if(!e.repeat)toggle()}else if((e.key==='ArrowLeft'||e.key==='ArrowRight')&&!document.activeElement?.matches('input')){e.preventDefault();seek(head()+(e.key==='ArrowLeft'?-1:1)*(e.shiftKey?1:.1));player.scrub(head())}
  else if(e.repeat)return;else if(k==='m'){e.preventDefault();mark()}else if(k==='t'){e.preventDefault();tap()}
 }});
// 印を打った直後は名前の欄に入っている。まだ何も書いていなければ、Delete・BackSpace で印を消す
$('edit').addEventListener('input',e=>{if(e.target.id==='m-label')e.target.dataset.typed=1});
$('edit').addEventListener('keydown',e=>{const f=e.target;if(f.id==='m-label'&&!f.value&&!f.dataset.typed&&!e.repeat&&!e.isComposing&&(e.key==='Delete'||e.key==='Backspace')){e.preventDefault();e.stopPropagation();f.blur();removeMark()}});
addEventListener('keyup',e=>{if(e.key===' '&&!typing()&&!$('dlg').open&&p())e.preventDefault()});
addEventListener('dragover',e=>{if([...e.dataTransfer.types].includes('Files')){e.preventDefault();document.body.classList.add('over')}});
addEventListener('dragleave',e=>{if(!e.relatedTarget)document.body.classList.remove('over')});
addEventListener('drop',e=>{document.body.classList.remove('over');if(e.dataTransfer.files.length){e.preventDefault();if($('dlg').open)$('dlg').close();take(e.dataTransfer.files[0]);if(e.dataTransfer.files.length>1)toast('1曲ずつ読み込みます。最初の1つを開きました')}});
addEventListener('pagehide',()=>{if(timer)flush()});
store.onOtherTab(()=>{if(timer||undo.length)conflict();else location.reload()});

const got=store.load();let broken=null;
if(got.text)try{songs=M.unpack(got.text)}catch{broken=got.text}
for(const s of songs)pool.set(s.id,s);cur=[...songs].sort((a,b)=>a.updatedAt<b.updatedAt?1:-1)[0]?.id||null;last=snap();render();wave.all();state(songs.length?'保存済み':'');requestAnimationFrame(frame);
if(!broken&&!got.unavailable){void L.tidy(new Set(songs.map(s=>s.id)));if(!p()?.source.demo)void recall()}
if(got.unavailable)banner('このブラウザは保存を許可していません。作った内容はファイルに保存してください。');
if(broken){blocked=true;state('未保存');banner('保存されていたデータを読めませんでした。',['元のデータをファイルに残す',()=>send(broken,'BeatAnalyzer_元のデータ.json','application/json')],['新しく始める',()=>flush(true)])}
if(new URLSearchParams(location.search).has('test'))window.__beat={player,wave,get p(){return p()},get ev(){return ev},open,seek,get audio(){return live()},get loop(){return loop},audios};
