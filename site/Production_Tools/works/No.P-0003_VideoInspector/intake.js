// 入れられたものを、検査するファイルの列にする。中身は読まない（ZIPは一覧だけ読む）
import {extOf} from './model.js?v=1';
import {directory,isZip,LIMIT} from './zip.js?v=1';
const junk=p=>/(^|\/)__MACOSX(\/|$)/.test(p)?'Macが作る管理用ファイル':/(^|\/)(\.DS_Store|\._[^/]*)$/.test(p)?'Macが作る管理用ファイル':/(^|\/)(Thumbs\.db|desktop\.ini)$/i.test(p)?'Windowsが作る管理用ファイル':null;
let seq=0,src=0;
export const makeItem=(source,file,path,entry=null)=>{const name=path.split('/').pop()||path;return {id:++seq,no:seq,source,file,entry,name,path,ext:extOf(name),size:entry?entry.size:file.size,meta:null,trouble:entry?.trouble||null,state:entry?.trouble?'done':'wait'}};
export const resetNumbers=()=>{seq=0;src=0};
// 画面にドロップされたもの。フォルダの中も最後まで読む（1回に100件までしか返らないので、空になるまでくり返す）
export async function dropped(dt){
 const roots=[...dt.items].filter(i=>i.kind==='file').map(i=>i.webkitGetAsEntry?.()||i.getAsFile()).filter(Boolean),loose=[],folders=[];
 const file=e=>new Promise((ok,no)=>e.file(ok,no));
 async function walk(e,path,out){if(e.isFile){try{out.push([await file(e),path+e.name])}catch{out.push([null,path+e.name])}return}const rd=e.createReader();for(;;){const l=await new Promise((ok,no)=>rd.readEntries(ok,no));if(!l.length)break;for(const x of l)await walk(x,path+e.name+'/',out)}}
 for(const e of roots){if(e instanceof File)loose.push([e,e.name]);else if(e.isDirectory){const out=[];let bad=false;try{await walk(e,'',out)}catch{bad=true}folders.push({name:e.name,list:out,bad})}else await walk(e,'',loose)}
 return {loose,folders};
}
export const picked=files=>[...files].map(f=>[f,f.webkitRelativePath||f.name]);
// list：[[File, 場所]…]。返り値 {sources, items}。ZIPは1つを1つの入力元にする
export async function take(kind,name,list,say=()=>{}){
 list=[...list].sort((a,b)=>a[1].localeCompare(b[1],'ja',{numeric:true}));const sources=[],items=[],make=(k,n)=>{const s={id:++src,no:src,kind:k,name:n,skipped:[],error:''};sources.push(s);return s};let s=null;
 for(const [f,path] of list){
  if(f&&/\.zip$/i.test(path)&&await isZip(f).catch(()=>false)){
   say(`${f.name} の一覧を読んでいます`);const z=make('zip',f.name);
   try{
    const all=await directory(f),got=[];for(const e of all){if(e.dir)continue;const j=junk(e.name);j?z.skipped.push([e.name,j]):got.push(e)}
    if(got.length>LIMIT.files)throw new Error(`ZIPの中のファイルが${got.length}件あります。${LIMIT.files}件までに分けるか、解凍したフォルダを入れてください`);
    for(const e of got.sort((a,b)=>a.name.localeCompare(b.name,'ja',{numeric:true})))items.push(makeItem(z.id,f,e.name,e));
   }catch(e){z.skipped=[];z.error=(e.message||'ZIPを開けません')+(/フォルダ/.test(e.message)?'':'。解凍したフォルダを入れてください')}
   continue;
  }
  s??=make(kind,name);const j=junk(path);if(j){s.skipped.push([path,j]);continue}
  const it=makeItem(s.id,f||new File([],path),path);if(!f){it.trouble='READ_ERROR';it.state='done'}items.push(it);
 }
 return {sources,items};
}
