// 入れた曲を、このブラウザの中（IndexedDB）に残す。次に開いた時も、曲を選び直さずに続きから使うため。外部には送らない。
const open=()=>new Promise((ok,no)=>{const r=indexedDB.open('artfactory-p0002',1);r.onupgradeneeded=()=>r.result.createObjectStore('songs');r.onsuccess=()=>ok(r.result);r.onerror=r.onblocked=()=>no(r.error)});
const run=async(mode,f)=>{const db=await open();try{return await new Promise((ok,no)=>{const t=db.transaction('songs',mode),r=f(t.objectStore('songs'));t.oncomplete=()=>ok(r?.result);t.onerror=t.onabort=()=>no(t.error)})}finally{db.close()}};
export const put=async(id,file)=>{const data=await file.arrayBuffer();return run('readwrite',s=>s.put({data,name:file.name,type:file.type,at:Date.now()},id))};
export const get=async id=>{try{const r=await run('readonly',s=>s.get(id));return r?new File([r.data],r.name,{type:r.type}):null}catch{return null}};
// 一覧から消した曲を片付ける。元に戻せるように、消してすぐではなく、次に開いた時（入れて1日以上たったもの）に消す
export const tidy=async keep=>{try{await run('readwrite',s=>{const c=s.openCursor();c.onsuccess=()=>{const k=c.result;if(!k)return;if(!keep.has(k.key)&&Date.now()-k.value.at>864e5)k.delete();k.continue()}})}catch{}};
