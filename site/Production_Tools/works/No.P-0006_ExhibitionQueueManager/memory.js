// ブラウザの中だけの保存場所（練習モードと試験用）
export function memory(saved){
 const rows=new Map(saved?.rows||[]),log=saved?.log||[],store={
  load:()=>[...rows].map(([k,v])=>[k,JSON.parse(v)]),
  commit(changes,audit){for(const [k,v] of changes)rows.set(k,JSON.stringify(v));log.push(...audit)},
  log:({ticket,limit})=>(ticket?log.filter(a=>a.target===ticket):log).slice(-limit).reverse(),
  save:()=>({rows:[...rows],log})};return store;
}
