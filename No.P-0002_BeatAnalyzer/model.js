// 1曲分のデータと、拍の計算・検証（画面とは無関係の計算だけ）。
// 時刻は「曲の先頭からの秒」だけを原本にする。フレーム番号や小節は、いつもそこから計算する。
import {SENSE,ALGORITHM,LOW,CLAP,HAT} from './dsp.js?v=2';
export const FPS={'23.976':[24000,1001],'24':[24,1],'25':[25,1],'29.97':[30000,1001],'30':[30,1],'50':[50,1],'59.94':[60000,1001],'60':[60,1]};
export const EVERY={'1':'すべての拍','2':'2拍ごと',bar:'小節の頭だけ','2bar':'2小節ごと','4bar':'4小節ごと','8bar':'8小節ごと'};
export const SENSES={high:'多め',normal:'ふつう',low:'少なめ'};
// 音の種類：1つの音に2つ以上付くこともある（ドンとパンが同時に鳴るなど）
export const KINDS={all:'すべての音',low:'ドン（低い音）',clap:'パン（手拍子・スネア）',hat:'チッ（高い音）'},BIT={low:LOW,clap:CLAP,hat:HAT};
export const kindsOf=k=>Object.keys(BIT).filter(n=>k&BIT[n]);
export const BPM_MIN=30,BPM_MAX=300,MAX_MARKS=5000,MAX_ONSETS=50000,MAX_BYTES=20*1024*1024;
export const uid=()=>crypto.randomUUID?.()||Math.random().toString(36).slice(2)+Date.now().toString(36);
const round=(v,d=5)=>+v.toFixed(d);

export const newEdit=(name,a)=>({name,bpm:a.bpm,anchor:a.anchor,beats:4,sense:'normal',kind:'all',every:'1',show:{beat:true,onset:false,manual:true},marks:[],in:0,out:null,fps:'30'});
export const outOf=p=>p.edit.out??p.source.duration;

// 拍：anchor（1拍目）＋ n × 60/BPM。足し算をくり返さないので、曲の終わりでも誤差がたまらない
export function beats(p){
 const {bpm,anchor,beats:m,every}=p.edit,len=p.source.duration,out=[];if(!bpm||anchor==null)return out;
 const T=60/bpm,E=1e-9,a=Math.ceil(-anchor/T-E)+0,b=Math.ceil((len-anchor)/T-E)-1,step=every==='1'?1:every==='2'?2:m*(parseInt(every)||1);
 for(let n=a;n<=b;n++){
  if(((n%step)+step)%step||(n<0&&step>2))continue; // 1拍目より前には小節がない
  const t=Math.max(0,anchor+n*T);if(t>=len)continue;
  out.push(n<0?{type:'beat',t,n,bar:null,beat:null,down:false}:{type:'beat',t,n,bar:Math.floor(n/m)+1,beat:n%m+1,down:n%m===0});
 }
 return out;
}
export const at=(p,t)=>{const {bpm,anchor,beats:m}=p.edit;if(!bpm||anchor==null)return null;const x=(t-anchor)*bpm/60+1e-6,n=Math.floor(x);return n<0?null:{bar:Math.floor(n/m)+1,beat:n%m+1,n,f:x-n}};
export const onsets=p=>p.analysis.onsets.filter(o=>o.z>=SENSE[p.edit.sense]&&(p.edit.kind==='all'||o.k&BIT[p.edit.kind]));
const ORDER={beat:0,manual:1,onset:2};
// 使うタイミングを時刻順に。range=true なら範囲の中だけ（終わりの時刻ちょうどは含まない）
export function events(p,range=false){
 const {show,marks}=p.edit,a=p.edit.in,b=outOf(p);
 const all=[...(show.beat?beats(p):[]),...(show.manual?marks.map(k=>({type:'manual',t:k.t,id:k.id,label:k.label,down:false})):[]),...(show.onset?onsets(p).map(o=>({type:'onset',t:o.t,k:o.k,s:o.s,down:false})):[])];
 return (range?all.filter(e=>e.t>=a&&e.t<b):all).sort((x,y)=>x.t-y.t||ORDER[x.type]-ORDER[y.type]);
}
export const labelOf=e=>e.type==='manual'?e.label:e.type==='onset'?kindsOf(e.k).join('+').toUpperCase():e.down?'BAR '+e.bar:'';
export const nameOf=e=>e.type==='manual'?'印':e.type==='onset'?(e.k?kindsOf(e.k).map(n=>KINDS[n].split('（')[0]).join('＋'):'音'):e.down?'小節の頭':'拍';

export const frameOf=(t,fps)=>{const [n,d]=FPS[fps];return Math.round(t*n/d)};
export const frameTime=(f,fps)=>{const [n,d]=FPS[fps];return f*d/n};
// 整数fpsだけ 時:分:秒:フレーム で表せる
export function timecode(t,fps){const [n,d]=FPS[fps];if(d!==1)return '';const f=frameOf(t,fps),s=Math.floor(f/n),z=v=>String(v).padStart(2,'0');return `${z(Math.floor(s/3600))}:${z(Math.floor(s/60)%60)}:${z(s%60)}:${z(f%n)}`}
export const clock=(t,d=3)=>{const k=10**d,v=Math.round(t*k),m=Math.floor(v/k/60);return `${m}:${((v-m*60*k)/k).toFixed(d).padStart(d?3+d:2,'0')}`};
// 「1:02.5」「62.5」のどちらでも読む。読めなければ null
export function parseTime(s){const m=s.trim().replace(/：/g,':').match(/^(?:(\d+):)?(\d+(?:\.\d+)?)$/);return m?(+m[1]||0)*60+ +m[2]:null}

/* ---------- 編集 ---------- */
export function setBpm(p,bpm){if(!Number.isFinite(bpm)||bpm<BPM_MIN||bpm>BPM_MAX)return false;p.edit.bpm=round(bpm,4);p.edit.anchor??=0;return true}
export function moveAnchor(p,t){p.edit.anchor=round(Math.max(0,Math.min(p.source.duration-.001,t)),6)}
// 1拍目を beats 拍ずらす。曲の先頭より前に出る時は、1小節分うしろに置く
export function shiftBar(p,n){const T=60/p.edit.bpm;let a=p.edit.anchor+n*T;while(a<-1e-6)a+=p.edit.beats*T;moveAnchor(p,a)}
export const nearestBeat=(p,t)=>{const T=60/p.edit.bpm;let a=p.edit.anchor+Math.round((t-p.edit.anchor)/T)*T;return a<-1e-6?a+T:a};
export function addMark(p,t,label=''){const m={id:uid(),t:round(Math.max(0,Math.min(p.source.duration,t)),6),label};p.edit.marks.push(m);p.edit.marks.sort((a,b)=>a.t-b.t);return m}
export const nearestOnset=(p,t,within=.25)=>{let b=null;for(const o of p.analysis.onsets)if(o.z>=SENSE.normal&&Math.abs(o.t-t)<=within&&(!b||Math.abs(o.t-t)<Math.abs(b.t-t)))b=o;return b};
export const tapBpm=times=>{if(times.length<4)return null;const d=times.slice(1).map((t,i)=>t-times[i]).sort((a,b)=>a-b),m=d.length>>1;return 60/(d.length%2?d[m]:(d[m-1]+d[m])/2)};

/* ---------- ファイルと保存 ---------- */
export function toFile(p){
 const e=p.edit,[num,den]=FPS[e.fps];
 return {schemaType:'artfactory.beat-project',schemaVersion:1,id:p.id,updatedAt:p.updatedAt,name:e.name,
  source:{name:p.source.name,size:p.source.size,durationSeconds:p.source.duration,demo:!!p.source.demo},
  analysis:{sampleRate:22050,algorithmVersion:p.analysis.version||ALGORITHM,confidence:p.analysis.confidence,autoBpm:p.analysis.bpm,autoAnchorSeconds:p.analysis.anchor,
   bpmCandidates:p.analysis.candidates.map(c=>({bpm:c.bpm,anchorSeconds:c.anchor,score:c.score})),onsets:p.analysis.onsets.map(o=>({timeSeconds:round(o.t),strength:round(o.s,3),prominence:round(o.z,2),kinds:kindsOf(o.k)}))},
  edit:{bpm:e.bpm,anchorSeconds:e.anchor,beatsPerBar:e.beats,sensitivity:e.sense,soundKind:e.kind,every:e.every,manualMarkers:e.marks.map(m=>({id:m.id,timeSeconds:m.t,label:m.label}))},
  view:{inSeconds:e.in,outSeconds:e.out,fps:{num,den},filters:Object.keys(e.show).filter(k=>e.show[k])}};
}
class Bad extends Error{}
const need=(ok,what)=>{if(!ok)throw new Bad(`ファイルの内容が正しくありません（${what}）`)};
const num=(v,a,b,what)=>{need(typeof v==='number'&&Number.isFinite(v)&&v>=a&&v<=b,what);return v},maybe=(v,a,b,what)=>v==null?null:num(v,a,b,what),str=(v,max,what)=>{need(typeof v==='string'&&v.length<=max,what);return v},one=(v,o,what)=>{need(typeof v==='string'&&Object.hasOwn(o,v),what);return v},arr=(v,max,what)=>{need(Array.isArray(v)&&v.length<=max,what);return v};
export function fromFile(d){
 need(d&&typeof d==='object','形式');
 if(d.schemaType==='artfactory.beat-timing')throw new Bad('これは書き出し専用の時刻表です。続きから編集するには「この曲の全部を保存」で作ったファイルを選んでください。');
 need(d.schemaType==='artfactory.beat-project','Beat Analyzerのファイルではありません');if(d.schemaVersion!==1)throw new Bad('新しい版で作られたファイルのため、読み込めません。');
 need(d.source&&d.analysis&&d.edit&&d.view,'項目が足りません');
 const S=d.source,A=d.analysis,E=d.edit,V=d.view,len=num(S.durationSeconds,.001,36000,'曲の長さ'),bpm=maybe(E.bpm,BPM_MIN,BPM_MAX,'BPM'),anchor=maybe(E.anchorSeconds,0,len,'1拍目');
 const ids=new Set,f=V.fps||{},fps=Object.keys(FPS).find(k=>FPS[k][0]===f.num&&FPS[k][1]===f.den);need(fps,'FPS');
 const a=num(V.inSeconds,0,len,'範囲'),b=maybe(V.outSeconds,0,len+.001,'範囲');need(b==null||a<b,'範囲');
 return {id:typeof d.id==='string'&&d.id.length<80?d.id:uid(),updatedAt:typeof d.updatedAt==='string'?d.updatedAt:new Date().toISOString(),
  source:{name:str(S.name,300,'曲名'),size:num(S.size,0,1e12,'大きさ'),duration:len,demo:S.demo===true},
  analysis:{version:String(A.algorithmVersion||''),bpm:maybe(A.autoBpm,1,1000,'解析'),anchor:maybe(A.autoAnchorSeconds,0,len,'解析'),confidence:one(A.confidence,{high:1,medium:1,low:1,unavailable:1},'信頼度'),
   candidates:arr(A.bpmCandidates,20,'候補').map(c=>({bpm:num(c.bpm,1,1000,'候補'),anchor:maybe(c.anchorSeconds,0,len,'候補')??anchor??0,score:num(c.score??0,-1e6,1e6,'候補')})),
   onsets:arr(A.onsets,MAX_ONSETS,'音の数').map(o=>({t:num(o.timeSeconds,0,len+.1,'音の時刻'),s:num(o.strength,0,1e6,'音の強さ'),z:num(o.prominence??2.5,-1e9,1e9,'音の強さ'),k:Array.isArray(o.kinds)?o.kinds.reduce((s,n)=>s|(Object.hasOwn(BIT,n)?BIT[n]:0),0):o.low===true?LOW:0})).sort((x,y)=>x.t-y.t)},
  edit:{name:str(d.name,100,'名前'),bpm,anchor:bpm==null?anchor:anchor??0,beats:num(E.beatsPerBar,2,12,'拍子')|0,sense:one(E.sensitivity,SENSE,'拾う量'),kind:one(E.soundKind??(E.lowOnly===true?'low':'all'),KINDS,'音の種類'),every:one(E.every??'1',EVERY,'拍の選び方'),
   show:Object.fromEntries(['beat','onset','manual'].map(k=>[k,arr(V.filters,10,'表示').includes(k)])),
   marks:arr(E.manualMarkers,MAX_MARKS,'印の数').map(m=>{let id=str(m.id,80,'印');if(ids.has(id))id=uid();ids.add(id);return {id,t:num(m.timeSeconds,0,len,'印の時刻'),label:str(m.label,200,'印の名前')}}).sort((x,y)=>x.t-y.t),in:a,out:b,fps}};
}
export function parse(text){let d;try{d=JSON.parse(text)}catch{throw new Bad('ファイルを読み取れませんでした。')}return fromFile(d)}
// 自動保存用：音の一覧だけ短い形にする
export const pack=list=>JSON.stringify({v:1,songs:list.map(p=>{const f=toFile(p);f.analysis.onsets=p.analysis.onsets.map(o=>[round(o.t,4),round(o.s,2),round(o.z,2),o.k]);return f})});
export const unpack=text=>{const d=JSON.parse(text);need(d.v===1&&Array.isArray(d.songs),'保存データ');return d.songs.map(f=>{f.analysis.onsets=f.analysis.onsets.map(([timeSeconds,strength,prominence,k])=>({timeSeconds,strength,prominence,kinds:kindsOf(k)}));return fromFile(f)})};
