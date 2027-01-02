// 判定（engine.js）の結果を、つながっている画面へ知らせる。本番と練習モードで同じものを使う
//   links() は、つながっている相手の一覧 [{role:'guest'|'device'|'admin', id, send(オブジェクト)}]
export class Hub{
 constructor(engine,links,{later=f=>f()}={}){this.e=engine;this.links=links;this.later=later;this.seen=this.sight()}
 sight(){return this.e.ev?JSON.stringify(this.e.pub()):''}
 // 端末の役割は、毎回サーバー側の記録から決める
 who(l){if(l.role!=='device')return l.role==='admin'?{role:'admin',id:'admin',name:'PC'}:{role:'guest',id:l.id};const d=this.e.devices.find(d=>d.id===l.id);return{role:d?.role||'device',id:l.id,name:d?.name||'',known:d}}
 run(l,op,args){const r=this.e.handle(this.who(l),op,args);this.push();return r}
 tick(){this.e.tick();this.push()}
 push(){
  const e=this.e,f=e.effects,now=e.now;if(!e.ev)return;const s=this.sight(),all=s!==this.seen;this.seen=s;
  if(all||f.sessions.size||f.devices||f.claim)for(const l of this.links()){
   if(l.role==='guest'){const t=f.sessions.has(l.id);if(all||t)l.send({t:'state',now,pub:e.pub(),...(t?{ticket:e.mine(e.held(l))}:{})})}
   else if(f.devices&&l.role==='device')l.send({t:'device',now,device:l.id===f.revoked?null:(d=>d?e.dev(d):undefined)(e.devices.find(d=>d.id===l.id))});
   if(f.claim&&l.role!=='guest')l.send({t:'claims',now});
  }
  if(all||f.desk||f.devices||f.all)this.later(()=>this.desks());
  f.sessions=new Set;f.devices=f.desk=f.all=false;f.claim=f.revoked=undefined;
 }
 desks(){if(!this.e.ev)return;const cut={};for(const l of this.links()){if(l.role==='guest')continue;const w=this.who(l);if(w.role==='device')continue;const d=w.role==='staff'?this.e.desk(w):{...(cut[w.role]||=this.e.desk(w)),me:w.name};l.send({t:'desk',now:this.e.now,desk:d})}}
 // 時刻を進めた時など、全員へ今の状態を送り直す
 all(){for(const l of this.links())this.hello(l)}
 // つながった時に最初に渡すもの
 hello(l){const e=this.e,w=this.who(l),now=e.now;if(!e.ev)return;if(l.role==='guest')l.send({t:'state',now,pub:e.pub(),ticket:e.mine(e.held(l))});else if(w.role==='device')l.send({t:'device',now,device:w.known?e.dev(w.known):null});else l.send({t:'desk',now,desk:e.desk(w)})}
}
