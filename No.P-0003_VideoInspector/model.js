// 規格・判定・理由の文・CSV。画面にもブラウザにも頼らない計算だけを置く
export const DEFAULTS={ext:['mp4'],format:['MP4'],size:{mode:'eq',w:1920,h:1080},sec:{min:null,max:null},fps:[],cfr:false,codec:[],audio:'any',mb:null};
export const FORMATS=['MP4','MOV','AVI','WMV','MKV','WebM'],CODECS=['H.264','H.265','ProRes','DNxHD','VP9','AV1'];
// 中身の形式ごとに、付いていてよい拡張子（先頭が代表）
export const EXTS={MP4:['mp4','m4v'],MOV:['mov','qt'],'MP4/MOV':['mp4','mov','m4v','qt'],AVI:['avi'],WMV:['wmv','asf'],MKV:['mkv'],WebM:['webm'],'3GP':['3gp','3g2'],'MPEG-TS':['ts','mts','m2ts','m2t'],'MPEG-PS':['mpg','mpeg','vob'],MXF:['mxf'],FLV:['flv']};
export const extOf=name=>{const b=name.split('/').pop(),i=b.lastIndexOf('.');return i>=0&&i<b.length-1?b.slice(i+1).replace(/[A-Z]/g,c=>c.toLowerCase()):''};

/* ---------- MediaInfo の結果 → 使う値だけ ---------- */
const num=v=>{const n=Number(v);return v==null||v===''||!Number.isFinite(n)?null:n};
const CODEC={AVC:'H.264',HEVC:'H.265',ProRes:'ProRes','VC-3':'DNxHD','MPEG-4 Visual':'MPEG-4',VP8:'VP8',VP9:'VP9',AV1:'AV1'};
function formatOf(g){
 const f=g?.Format||'';
 if(f==='MPEG-4'||f==='QuickTime'){const id=(g.CodecID||'').trim();if(id==='qt'||(f==='QuickTime'))return 'MOV';if(/^3g/i.test(id))return '3GP';return id||g.Format_Profile?'MP4':'MP4/MOV'}
 return {Matroska:'MKV',WebM:'WebM',AVI:'AVI','Windows Media':'WMV','MPEG-TS':'MPEG-TS',BDAV:'MPEG-TS','MPEG-PS':'MPEG-PS',MXF:'MXF','Flash Video':'FLV'}[f]||f||null;
}
export function toMeta(result){
 const t=result?.media?.track||[],g=t.find(x=>x['@type']==='General'),of=k=>t.filter(x=>x['@type']===k),v=of('Video').filter(x=>x.Format!=='GIF'),a=of('Audio'),format=g?.Format==='GIF'?'GIF':formatOf(g);
 const cut=[g,...v].some(x=>(x?.IsTruncated??x?.extra?.IsTruncated)==='Yes'),m={kind:'video',format,truncated:cut,tracks:v.length,codec:null,codedW:null,codedH:null,rotation:null,w:null,h:null,par:null,sec:null,fps:null,vfr:null,audio:a.length>0};
 if(!v.length){m.kind=!cut&&(a.length||of('Image').length||format==='GIF')?'other':format&&EXTS[format]?'broken':'none';m.what=of('Image').length||format==='GIF'?'画像':a.length?'音だけのファイル':null;return m}
 const x=v[0];m.codec=CODEC[x.Format]||x.Format||null;m.codedW=num(x.Width);m.codedH=num(x.Height);m.par=num(x.PixelAspectRatio);m.fps=num(x.FrameRate);m.sec=num(x.Duration)??num(g?.Duration);
 m.vfr=x.FrameRate_Mode==='VFR'?true:x.FrameRate_Mode==='CFR'||format==='AVI'&&m.fps?false:null;
 const r=x.Rotation==null?0:num(x.Rotation);m.rotation=r==null?null:((r%360)+360)%360;
 if(m.codedW&&m.codedH&&m.rotation!=null&&m.rotation%90===0){const side=m.rotation%180!==0;m.w=side?m.codedH:m.codedW;m.h=side?m.codedW:m.codedH}
 return m;
}
// 動画として読めなかったファイルの先頭を見て、明らかに別の種類なら名前を返す
export function sniff(b){
 const s=String.fromCharCode(...b.subarray(0,16)),is=(...x)=>x.some(k=>s.startsWith(k));
 if(is('PK\x03\x04','PK\x05\x06'))return 'ZIPやOfficeのファイル';if(is('%PDF'))return 'PDF';if(is('\xD0\xCF\x11\xE0'))return '古いOfficeのファイル';if(is('8BPS'))return 'Photoshopのファイル';
 if(is('Rar!','7z\xBC\xAF','\x1F\x8B'))return '圧縮ファイル';if(is('MZ'))return 'Windowsのプログラム';if(is('\xFF\xD8\xFF','\x89PNG','GIF8','BM','II*\0','MM\0*')||s.slice(8,12)==='WEBP'||/^ftyp(hei|mif|avif|msf)/.test(s.slice(4,12)))return '画像';if(is('ID3','OggS','fLaC'))return '音のファイル';if(is('RIFX'))return 'After Effectsのプロジェクト';
 if(b.length){let n=0;for(const c of b)if(c<9||(c>13&&c<32&&c!==27))n++;if(!n)try{new TextDecoder('utf-8',{fatal:true}).decode(b,{stream:true});return '文字のファイル'}catch{}}
 return null;
}

/* ---------- 判定 ---------- */
const px=(w,h)=>`${w}×${h}`,exts=a=>a.length?a.map(e=>'.'+e).join('・'):'';
export const secText=s=>s==null?'—':s<60?`${+s.toFixed(2)}秒`:`${Math.floor(s/60)}分${String(+(s%60).toFixed(1)).padStart(2,'0')}秒`;
export const sizeText=b=>b==null?'—':b<1024?b+' B':b<1048576?(b/1024).toFixed(0)+' KB':b<1073741824?(b/1048576).toFixed(1)+' MB':(b/1073741824).toFixed(2)+' GB';
const mbOf=b=>b/1048576;
// 読み取れなかった理由（規格に合わないのとは別。必ず「判定不能」になる）
export const TROUBLE={
 EMPTY_FILE:['中身が空（0バイト）です','書き出しに失敗したか、コピーが途中で止まっています。もう一度書き出して、送り直してください。'],
 TRUNCATED:['ファイルが途中で切れています','アップロードやコピーが途中で止まった可能性があります。もう一度送り直してください。'],
 METADATA_UNKNOWN:['動画の情報を読み取れません','壊れているか、対応していない形式です。書き出し直してください。'],
 TIMEOUT:['時間内に読み終わりませんでした','もう一度検査してください。続く時は、このファイルだけ直接入れてください。'],
 IO_LIMIT:['情報を探すのに読む量が多すぎます','手元で開いて確かめるか、MP4で書き出し直してください。'],
 READ_ERROR:['ファイルを開けません','検査中に移動・変更されたか、開く許可がありません。もう一度入れ直してください。'],
 ENGINE_ERROR:['検査の途中で止まりました','もう一度検査してください。'],
 ZIP_CRC_ERROR:['ZIPの中で壊れています','ZIPを作り直すか、解凍したファイルを入れてください。'],
 ZIP_LIMIT:['ZIPの中で大きすぎて、安全に広げられません','解凍したフォルダを入れてください。'],
 ZIP_ENCRYPTED:['ZIPにパスワードがかかっています','解凍したフォルダを入れてください。'],
 ZIP_METHOD:['対応していない圧縮方法のZIPです','解凍したフォルダを入れてください。'],
 ZIP_NESTED:['ZIPの中にZIPが入っています','中のZIPを取り出して、別に入れてください。'],
 ZIP_UNSAFE:['ZIPの中の書き方が安全ではありません','ZIPの出どころを確かめ、解凍したフォルダを入れてください。'],
 ZIP_BROKEN:['ZIPの中の情報が食い違っています','ZIPを作り直すか、解凍したフォルダを入れてください。']
};
export function sizeRule(s){return s.mode==='any'?'':`${px(s.w,s.h)}${{eq:' ぴったり',max:' 以下',min:' 以上'}[s.mode]}`}
export function secRule(s){return s.min==null&&s.max==null?'':s.min!=null&&s.max!=null?s.min===s.max?`${s.min}秒ちょうど`:`${s.min}〜${s.max}秒`:s.min!=null?`${s.min}秒以上`:`${s.max}秒以内`}
export function ruleText(r){return [r.ext.length&&'拡張子 '+exts(r.ext),r.format.length&&'形式 '+r.format.join('・'),r.size.mode!=='any'&&sizeRule(r.size),secRule(r.sec),r.fps.length&&r.fps.join('・')+'fps',r.cfr&&'fps一定',r.codec.length&&r.codec.join('・'),r.audio!=='any'&&(r.audio==='yes'?'音声あり':'音声なし'),r.mb!=null&&r.mb+'MB以下'].filter(Boolean).join(' / ')||'決まりなし'}
// 1件を規格と見比べる。返り値 {status:'wait'|'ok'|'ng'|'unknown', checks:[{key,label,want,got,ok:true|false|null,code,text}], notes:[…]}
export function judge(it,r){
 if(!it.meta&&!it.trouble)return {status:'wait',checks:[],reasons:[]};
 const m=it.meta,checks=[],ext=it.ext,add=(key,label,want,got,ok,code='',text='')=>checks.push({key,label,want,got,ok,code:ok===true?'':ok===null?code||'METADATA_UNKNOWN':code,text:ok===true?'':text||(ok===null?`${label}を読み取れません`:'')});
 const extraTrouble=m?.truncated?'TRUNCATED':m?.kind==='none'||m?.kind==='broken'?'METADATA_UNKNOWN':null,trouble=it.trouble||extraTrouble;
 if(r.ext.length)add('ext','拡張子',exts(r.ext),ext?'.'+ext:'なし',r.ext.includes(ext),'EXT_NOT_ALLOWED',ext?`拡張子が .${ext} です（決まりは ${exts(r.ext)}）`:`拡張子がありません（決まりは ${exts(r.ext)}）`);
 if(m?.kind==='other')add('video','中身','動画',m.what||'動画以外',false,'NON_VIDEO',`動画ではありません（${m.what||'動画以外'}）`);
 else if(m&&m.kind==='video'){
  const f=m.format;
  if(r.format.length)add('format','中身の形式',r.format.join('・'),f||'不明',f==null?null:f==='MP4/MOV'?(r.format.includes('MP4')&&r.format.includes('MOV')?true:r.format.includes('MP4')||r.format.includes('MOV')?null:false):r.format.includes(f)||(f==='WebM'&&r.format.includes('MKV')),f==='MP4/MOV'?'FORMAT_UNCLEAR':'CONTAINER_NOT_ALLOWED',f==='MP4/MOV'?'MP4かMOVか、はっきりしません':`中身の形式が ${f} です（決まりは ${r.format.join('・')}）`);
  if((r.ext.length||r.format.length)&&f&&EXTS[f]&&!EXTS[f].includes(ext))add('match','拡張子と中身',`.${EXTS[f][0]}`,ext?'.'+ext:'なし',false,'CONTAINER_MISMATCH',`中身は ${f} なのに、拡張子が ${ext?'.'+ext:'ありません'}${ext?' です':''}`);
  if(r.size.mode!=='any'){
   const {mode,w,h}=r.size,want=sizeRule(r.size),got=m.w?px(m.w,m.h):m.codedW?px(m.codedW,m.codedH):'不明';
   if(m.tracks>1)add('size','解像度',want,got,null,'MULTI_VIDEO',`映像が${m.tracks}本入っています。どちらを使うか確かめてください`);
   else if(!m.w)add('size','解像度',want,got,null,m.codedW?'ROTATION_UNCLEAR':'METADATA_UNKNOWN',m.codedW?'向き（回転）がはっきりしません':'');
   else if(m.par!=null&&Math.abs(m.par-1)>.005)add('size','解像度',want,got,null,'PIXEL_ASPECT',`画素が正方形ではないため（比率 ${m.par}）、再生した時の形が ${got} と変わります`);
   else{const bad=(v,k)=>mode==='eq'?v!==k:mode==='max'?v>k:v<k,bw=bad(m.w,w),bh=bad(m.h,h),say=(n,v,k)=>`${n}が ${v}px です（決まりは ${k}px${{eq:'',max:'以下',min:'以上'}[mode]}）`,turned=m.w===h&&m.h===w&&w!==h;
    if(!bw&&!bh)add('size','解像度',want,got,true);
    else if(turned)add('size','解像度',want,got,false,'ORIENTATION',`${m.h>m.w?'縦':'横'}向きになっています（${got}。決まりは ${px(w,h)}）`);
    else{if(bw)add('size','解像度',want,got,false,m.w>w?'WIDTH_EXCEEDS':'WIDTH_SHORT',say('幅',m.w,w));if(bh)add(bw?'height':'size','解像度',want,got,false,m.h>h?'HEIGHT_EXCEEDS':'HEIGHT_SHORT',say('高さ',m.h,h))}}
  }
  const s=secRule(r.sec);if(s){const v=m.sec,EPS=.05;add('sec','長さ',s,secText(v),v==null?null:!(r.sec.min!=null&&v<r.sec.min-EPS)&&!(r.sec.max!=null&&v>r.sec.max+EPS),v==null?'':r.sec.max!=null&&v>r.sec.max+EPS?'DURATION_LONG':'DURATION_SHORT',v==null?'':`長さが ${secText(v)} です（決まりは ${s}）`)}
  if(r.fps.length)add('fps','フレームレート',r.fps.join('・')+' fps',m.fps==null?'不明':`${m.fps} fps`,m.fps==null?null:r.fps.some(x=>Math.abs(x-m.fps)<.006),'FPS_NOT_ALLOWED',m.fps==null?'':`フレームレートが ${m.fps}fps です（決まりは ${r.fps.join('・')}fps）`);
  if(r.cfr)add('cfr','fpsの種類','一定',m.vfr==null?'不明':m.vfr?'変わる':'一定',m.vfr==null?null:!m.vfr,'VFR',m.vfr?'フレームレートが途中で変わる動画です（編集ソフトでずれることがあります）':'');
  if(r.codec.length)add('codec','コーデック',r.codec.join('・'),m.codec||'不明',m.codec==null?null:r.codec.includes(m.codec),'CODEC_NOT_ALLOWED',m.codec?`コーデックが ${m.codec} です（決まりは ${r.codec.join('・')}）`:'');
  if(r.audio!=='any')add('audio','音声',r.audio==='yes'?'あり':'なし',m.audio?'あり':'なし',m.audio===(r.audio==='yes'),m.audio?'AUDIO_EXISTS':'AUDIO_MISSING',m.audio?'音声が入っています（決まりは音声なし）':'音声が入っていません');
 }
 if(r.mb!=null&&it.size!=null)add('mb','ファイルの大きさ',r.mb+' MB以下',sizeText(it.size),mbOf(it.size)<=r.mb,'FILE_TOO_LARGE',`ファイルが ${sizeText(it.size)} です（決まりは ${r.mb}MB以下）`);
 if(trouble)checks.unshift({key:'read',label:'読み取り',want:'できる',got:'できない',ok:null,code:trouble,text:TROUBLE[trouble]?.[0]||trouble});
 const bad=checks.filter(c=>c.ok===false),dim=checks.filter(c=>c.ok===null);
 return {status:bad.length?'ng':dim.length?'unknown':'ok',checks,reasons:[...bad,...dim]};
}
export const STATUS={ok:'合格',ng:'規格外',unknown:'判定不能',wait:'未検査'};
export const CODES={EXT_NOT_ALLOWED:'拡張子が違う',CONTAINER_NOT_ALLOWED:'中身の形式が違う',CONTAINER_MISMATCH:'拡張子と中身が合わない',FORMAT_UNCLEAR:'形式がはっきりしない',NON_VIDEO:'動画ではない',ORIENTATION:'縦横が逆',WIDTH_EXCEEDS:'幅が大きい',WIDTH_SHORT:'幅が小さい',HEIGHT_EXCEEDS:'高さが大きい',HEIGHT_SHORT:'高さが小さい',MULTI_VIDEO:'映像が複数',ROTATION_UNCLEAR:'向きが不明',PIXEL_ASPECT:'画素が正方形でない',DURATION_LONG:'長い',DURATION_SHORT:'短い',FPS_NOT_ALLOWED:'fpsが違う',VFR:'fpsが途中で変わる',CODEC_NOT_ALLOWED:'コーデックが違う',AUDIO_EXISTS:'音声がある',AUDIO_MISSING:'音声がない',FILE_TOO_LARGE:'容量が大きい',EMPTY_FILE:'中身が空',TRUNCATED:'途中で切れている',METADATA_UNKNOWN:'読み取れない',TIMEOUT:'時間切れ',IO_LIMIT:'読む量が多すぎる',READ_ERROR:'開けない',ENGINE_ERROR:'検査が止まった',ZIP_CRC_ERROR:'ZIPの中で壊れている',ZIP_LIMIT:'ZIPの中で大きすぎる',ZIP_ENCRYPTED:'ZIPにパスワード',ZIP_METHOD:'ZIPの圧縮方法',ZIP_NESTED:'ZIPの中のZIP',ZIP_UNSAFE:'ZIPの書き方が危険',ZIP_BROKEN:'ZIPの情報が食い違う'};
// 出した人に送る文
export function message(it,j,r){
 const fix=j.reasons.map(c=>TROUBLE[c.code]?TROUBLE[c.code][1]:null).filter(Boolean);
 return [`「${it.name}」を確認しました。`,'次の点を直して、もう一度送ってください。','',...j.reasons.map(c=>'・'+c.text),...new Set(fix),'',`動画の決まり：${ruleText(r)}`].join('\n');
}

/* ---------- 規格の読み込み（保存した値は信用せずに確かめる） ---------- */
export function cleanRules(d){
 const o=structuredClone(DEFAULTS);if(!d||typeof d!=='object')return o;const list=(v,ok)=>Array.isArray(v)?[...new Set(v.filter(ok))].slice(0,20):null,pos=(v,max)=>typeof v==='number'&&v>0&&v<=max?v:null;
 o.ext=list(d.ext,x=>typeof x==='string'&&/^[^\s./\\,]{1,12}$/.test(x))??o.ext;o.format=list(d.format,x=>FORMATS.includes(x))??o.format;o.codec=list(d.codec,x=>CODECS.includes(x))??[];o.fps=list(d.fps,x=>pos(x,1000))??[];
 if(d.size&&['any','eq','max','min'].includes(d.size.mode))o.size={mode:d.size.mode,w:Math.round(pos(d.size.w,65536)||1920),h:Math.round(pos(d.size.h,65536)||1080)};
 o.sec={min:pos(d.sec?.min,86400),max:pos(d.sec?.max,86400)};o.cfr=d.cfr===true;o.audio=['any','yes','no'].includes(d.audio)?d.audio:'any';o.mb=pos(d.mb,1e6);return o;
}

/* ---------- CSV ---------- */
// 表計算ソフトが式として動かさないように、式の始まりの文字には ' を付ける
export const cell=v=>{let s=v==null?'':String(v);if(typeof v!=='number'&&/^[\s\u0000-\u001f]*[=+\-@＝＋－＠\t\r]/.test(s))s="'"+s;return /[",\r\n]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s};
export function toCSV(rows,r,version,{anon=false}={}){ // rows：[{item,judged,sourceLabel}]
 const head=['番号','判定','理由','理由コード',...(anon?[]:['ファイル名','フォルダの中の場所']),'入れ方','入力元','拡張子','中身の形式','幅','高さ','記録された幅','記録された高さ','回転','長さ（秒）','fps','fpsの種類','コーデック','音声','ファイルの大きさ（バイト）','規格','規格の版'];
 const body=rows.map(({item:i,judged:j,source:s})=>{const m=i.meta?.kind==='video'?i.meta:{};return [i.no,STATUS[j.status],j.reasons.map(c=>c.text).join(' ／ '),j.reasons.map(c=>c.code).join(' '),...(anon?[]:[i.name,i.path]),{file:'ファイル',folder:'フォルダ',zip:'ZIP'}[s.kind],anon?'入力元'+s.no:s.name,i.ext,i.meta?.format,m.w,m.h,m.codedW,m.codedH,m.rotation,m.sec,m.fps,m.vfr==null?'':m.vfr?'変わる':'一定',m.codec,m.kind?m.audio?'あり':'なし':'',i.size,ruleText(r),version]});
 return '\uFEFF'+[head,...body].map(l=>l.map(cell).join(',')).join('\r\n')+'\r\n';
}
