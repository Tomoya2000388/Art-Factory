// 建物の登録。ブラウザの中（IndexedDB）だけに保存し、同じサイトの全エンジンで使い回す。外部には送信しない
const DB='af-architecture',BOX='buildings',NOW='af-architecture-current';
const open=()=>new Promise((res,rej)=>{const q=indexedDB.open(DB,1);q.onupgradeneeded=()=>q.result.createObjectStore(BOX,{keyPath:'id'});q.onsuccess=()=>res(q.result);q.onerror=()=>rej(q.error)});
const run=async(mode,f)=>{const db=await open();try{return await new Promise((res,rej)=>{const t=db.transaction(BOX,mode),q=f(t.objectStore(BOX));t.oncomplete=()=>res(q?.result);t.onerror=t.onabort=()=>rej(t.error)})}finally{db.close()}};
export const list=async()=>(await run('readonly',s=>s.getAll())).sort((a,b)=>b.at-a.at);
export const get=id=>run('readonly',s=>s.get(id));
export const put=item=>run('readwrite',s=>s.put({...item,at:Date.now()}));
export const remove=id=>run('readwrite',s=>s.delete(id));
// 最後に使った建物（見本なら sample:名前、登録した建物ならそのid）
export const current=()=>{try{return localStorage.getItem(NOW)||''}catch{return ''}};
export const setCurrent=v=>{try{localStorage.setItem(NOW,v)}catch{}};
