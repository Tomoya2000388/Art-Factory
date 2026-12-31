// 建物の領域を手で直す画面。種類・奥行き・形・階・対称軸・左右の対・つながりを編集する。録画には映らない
import {TYPES,PROFILES,DEPTH,isOpening,newId,rectLoop} from './core.js?v=20261231-12';
const NS='http://www.w3.org/2000/svg',COLOR={window:'#4db7ff',door:'#7d8bff',column:'#ffb14d',wall:'#7e8790',beam:'#ff7d5c',roof:'#c77dff',ornament:'#5fe0a0'};
const TOOLS={select:'選ぶ・動かす',rect:'四角を足す',poly:'多角形を足す',floor:'階',axis:'対称軸',pair:'左右の対',link:'つながり'};
const HELP={select:'領域を押すと選べます。Shiftで複数。ドラッグで動かし、丸い点で形を直します（点をダブルクリックで消す）。',rect:'ドラッグで囲んだ所が、新しい領域になります。',poly:'角を順に押し、最初の点に戻ると閉じます（Enterでも閉じます）。',floor:'横線が階の境目です。ドラッグで動かし、ダブルクリックで消します。何もない所を押すと足せます。',axis:'縦線が対称軸です。ドラッグで動かします。',pair:'同じ動きをさせる2つを順に押すと、対になります。同じ領域を2回押すと「対なし」になります。',link:'2つを順に押すと、つながりを足します。もう一度同じ2つを押すと外します。'};
export {COLOR as TYPE_COLORS};
export function createEditor(h){
 const $=id=>document.getElementById(id),svg=$('arch'),bg=$('arch-bg'),panel=$('arch-panel');let on=false,tool='select',addType='window',sel=new Set,draft=null,hover=null,first=null,drag=null,past=[],next=[];
 const el=(n,a={},p)=>{const e=document.createElementNS(NS,n);for(const [k,v] of Object.entries(a))e.setAttribute(k,v);p?.append(e);return e},d=l=>l.map(q=>'M'+q.map(p=>p[0].toFixed(1)+' '+p[1].toFixed(1)).join('L')+'Z').join('');
 const at=e=>{const r=svg.getBoundingClientRect();return [Math.min(h.b.W,Math.max(0,(e.clientX-r.left)/r.width*h.b.W)),Math.min(h.b.H,Math.max(0,(e.clientY-r.top)/r.height*h.b.H))]};
 const src=id=>h.model.regions.find(r=>r.id===id),chosen=()=>[...sel].map(i=>h.b.byId.get(i)).filter(Boolean);
 const snap=()=>JSON.stringify(h.model);
 // 変更は必ずここを通す。元に戻せるように、変更前を覚える
 function commit(fn){const was=snap();if(fn(h.model)===false)return;if(snap()===was)return draw();past.push(was);if(past.length>40)past.shift();next=[];h.changed()}
 const swap=(a,z)=>{if(!a.length)return;z.push(snap());h.replace(JSON.parse(a.pop()));for(const i of [...sel])if(!src(i))sel.delete(i)};
 const undo=()=>{if(draft){draft.pop();if(!draft.length)draft=null;draw()}else swap(past,next)},redo=()=>swap(next,past);
 function select(ids){sel=new Set(ids);render();h.selected(chosen())}
 // ---------- 図 ----------
 function paintBg(){const {W,H}=h.b,k=Math.min(1,1920/W),g=bg.getContext('2d');bg.width=Math.round(W*k);bg.height=Math.round(H*k);g.fillStyle='#d9dbe0';g.fillRect(0,0,bg.width,bg.height);const p=h.pics;if(p.photo){g.globalAlpha=.75;g.drawImage(p.photo,0,0,bg.width,bg.height);g.globalAlpha=1}if(p.line)g.drawImage(p.line,0,0,bg.width,bg.height);else if(p.nothing)g.drawImage(p.nothing,0,0,bg.width,bg.height)}
 function draw(){
  if(!on||!h.b)return;const b=h.b,u=b.W/1000,busy=tool==='pair'||tool==='link';svg.setAttribute('viewBox',`0 0 ${b.W} ${b.H}`);svg.replaceChildren();svg.style.cursor=tool==='select'?'default':'crosshair';
  const area=el('g',{},svg);for(const r of b.regions){const s=sel.has(r.id),e=el('path',{d:d(r.loops),'fill-rule':'evenodd',fill:COLOR[r.type],'fill-opacity':r.type==='wall'?(s?.35:.04):s?.62:.34,stroke:s?'#fff':COLOR[r.type],'stroke-width':s?u*2:u*.8,'data-id':r.id},area);if(r.id==='base')e.style.pointerEvents='none';if(s&&r.type==='wall')area.append(e)}
  for(const r of h.model.regions)if(r.on===false)el('path',{d:d(r.loops),'fill-rule':'evenodd',fill:'#fff','fill-opacity':.05,stroke:'#fff','stroke-width':u,'stroke-dasharray':`${u*5} ${u*4}`,'data-id':r.id},area);
  const line=(x1,y1,x2,y2,c,w,more={})=>el('line',{x1,y1,x2,y2,stroke:c,'stroke-width':w,'pointer-events':'none',...more},svg),mid=r=>[r.cx,r.cy];
  if(tool==='pair')for(const r of b.regions){if(!r.pair)continue;const p=b.byId.get(r.pair);if(!p||p.index<r.index)continue;if(p===r){el('circle',{cx:r.cx,cy:r.cy,r:u*6,fill:'#fff','pointer-events':'none'},svg);continue}const y=Math.max(8*u,Math.min(r.y0,p.y0)-Math.abs(r.cx-p.cx)*.08);el('path',{d:`M${r.cx} ${r.cy}Q${(r.cx+p.cx)/2} ${y} ${p.cx} ${p.cy}`,fill:'none',stroke:'#fff','stroke-width':u*1.3,opacity:.75,'pointer-events':'none'},svg)}
  if(tool==='link')for(const [p,q,k] of b.links){const r=b.byId.get(p),s=b.byId.get(q);if(r.type==='wall'||s.type==='wall')continue;line(...mid(r),...mid(s),k==='next'?'#fff':'#ffd27a',u*1.2,{opacity:.8})}
  if(tool==='floor')h.model.floors.forEach((y,i)=>{line(b.wall.x0,y,b.wall.x1,y,'#ffe14d',u*2);el('line',{x1:0,y1:y,x2:b.W,y2:y,stroke:'transparent','stroke-width':u*16,'data-floor':i,style:'cursor:ns-resize'},svg)});
  if(tool==='floor')b.floors.forEach((q,i)=>{const t=el('text',{x:b.wall.x0+u*8,y:(q.y0+q.y1)/2,fill:'#ffe14d','font-size':u*20,'font-weight':800,'pointer-events':'none'},svg);t.textContent=`${i+1}階`});
  if(tool==='axis'||tool==='pair'){line(b.axis.x,0,b.axis.x,b.H,'#ff4f6d',u*2,{'stroke-dasharray':`${u*10} ${u*6}`});if(tool==='axis')el('line',{x1:b.axis.x,y1:0,x2:b.axis.x,y2:b.H,stroke:'transparent','stroke-width':u*30,'data-axis':1,style:'cursor:ew-resize'},svg)}
  if(busy&&first){const r=b.byId.get(first);if(r)el('path',{d:d(r.loops),fill:'#fff','fill-opacity':.5,'pointer-events':'none'},svg)}
  if(tool==='select')for(const r of chosen())if(r.type!=='wall'||sel.size===1){const t=el('text',{x:r.cx,y:r.cy,'text-anchor':'middle','dominant-baseline':'middle',fill:'#fff',stroke:'#000','stroke-width':u*3,'paint-order':'stroke','font-size':u*16,'font-weight':800,'pointer-events':'none'},svg);t.textContent=r.id}
  // 1つだけ選んでいるときは、角の点を出す
  if(tool==='select'&&sel.size===1){const r=src([...sel][0]);if(r&&r.loops.reduce((n,l)=>n+l.length,0)<=44)r.loops.forEach((l,i)=>l.forEach((p,j)=>{const q=l[(j+1)%l.length];if(Math.hypot(p[0]-q[0],p[1]-q[1])>u*26)el('circle',{cx:(p[0]+q[0])/2,cy:(p[1]+q[1])/2,r:u*4,fill:'#fff8',stroke:'#0008','data-add':`${i},${j}`,style:'cursor:copy'},svg);el('circle',{cx:p[0],cy:p[1],r:u*6,fill:'#ed454b',stroke:'#fff','stroke-width':u*1.5,'data-point':`${i},${j}`,style:'cursor:grab'},svg)}))}
  if(draft){const p=tool==='rect'&&hover?rectLoop(draft[0][0],draft[0][1],...hover):[...draft,...(hover&&tool==='poly'?[hover]:[])];el('path',{d:'M'+p.map(q=>q.join(' ')).join('L')+(tool==='rect'?'Z':''),fill:'#ed454b22',stroke:'#ed454b','stroke-width':u*2,'pointer-events':'none'},svg);if(tool==='poly')el('circle',{cx:draft[0][0],cy:draft[0][1],r:u*7,fill:'#ed454b','pointer-events':'none'},svg)}
  const own=el('g',{},svg);h.overlay?.(own);
 }
 // ---------- 操作 ----------
 const addRegion=loops=>{let id;commit(m=>{id=newId(m,addType);m.regions.push({id,type:addType,on:true,depth:DEPTH[addType],profile:addType==='column'?'round':'bevel',loops,data:{}})});tool='select';select([id])};
 const closePoly=()=>{const p=draft;draft=hover=null;if(p?.length>2)addRegion([p]);else draw()};
 svg.addEventListener('pointerdown',e=>{
  if(e.button||h.busy())return;const p=at(e),t=e.target.dataset,b=h.b;svg.setPointerCapture(e.pointerId);
  if(tool==='rect'){draft=[p];return}
  if(tool==='poly'){if(draft?.length>2&&Math.hypot(p[0]-draft[0][0],p[1]-draft[0][1])<b.W*.012)return closePoly();draft=[...(draft||[]),p];return draw()}
  if(tool==='floor'){drag={kind:'floor',i:t.floor===undefined?-1:+t.floor,p,moved:false};return}
  if(tool==='axis'){drag={kind:'axis',p};return}
  if(tool==='pair'||tool==='link'){
   if(!t.id)return;if(!first){first=t.id;return draw()}const a=first,z=t.id;first=null;
   if(tool==='pair')commit(m=>{const r=m.regions.find(q=>q.id===a),s=m.regions.find(q=>q.id===z);if(!r||!s)return false;for(const q of m.regions)if((q.pair===a||q.pair===z)&&q!==r&&q!==s)q.pair=null;if(r===s)r.pair=null;else{r.pair=z;s.pair=a}});
   else if(a!==z)commit(m=>{const same=l=>(l[0]===a&&l[1]===z)||(l[0]===z&&l[1]===a),has=b.byId.get(a)?.neighbors.includes(z);m.links.add=m.links.add.filter(l=>!same(l));m.links.cut=m.links.cut.filter(l=>!same(l));if(has)m.links.cut.push([a,z]);else m.links.add.push([a,z])});
   else draw();return;
  }
  if(t.point||t.add){const [i,j]=(t.point||t.add).split(',').map(Number),r=src([...sel][0]),was=snap();let k=j;if(t.add){k=j+1;r.loops[i].splice(k,0,p)}drag={kind:'point',r,i,j:k,was,moved:!!t.add};return draw()}
  if(!t.id){if(!e.shiftKey)select([]);return}
  if(e.shiftKey){const s=new Set(sel);s.has(t.id)?s.delete(t.id):s.add(t.id);return select(s)}
  if(!sel.has(t.id))select([t.id]);drag={kind:'move',p,was:snap(),from:[...sel].map(i=>[src(i),structuredClone(src(i)?.loops)]).filter(q=>q[0]),moved:false};
 });
 svg.addEventListener('pointermove',e=>{
  const p=at(e),b=h.b;if(draft){hover=p;return draw()}if(!drag)return;
  if(drag.kind==='point'){drag.r.loops[drag.i][drag.j]=p;drag.moved=true;live(drag.r)}
  if(drag.kind==='move'){const dx=p[0]-drag.p[0],dy=p[1]-drag.p[1];if(!drag.moved&&Math.hypot(dx,dy)<b.W*.004)return;drag.moved=true;for(const [r,l] of drag.from){r.loops=l.map(q=>q.map(v=>[v[0]+dx,v[1]+dy]));live(r)}}
  if(drag.kind==='floor'&&drag.i>=0){if(!drag.was)drag.was=snap();drag.moved=true;h.model.floors[drag.i]=Math.round(p[1]);draw()}
  if(drag.kind==='axis'){if(!drag.was)drag.was=snap();drag.moved=true;b.axis.x=p[0];draw()}
 });
 const live=r=>{const q=h.b.byId.get(r.id);if(q)q.loops=r.loops;draw()};
 svg.addEventListener('pointerup',e=>{
  if(tool==='rect'&&draft){const a=draft[0],c=at(e);draft=hover=null;if(Math.abs(a[0]-c[0])>h.b.W*.003&&Math.abs(a[1]-c[1])>h.b.W*.003)addRegion([rectLoop(Math.min(a[0],c[0]),Math.min(a[1],c[1]),Math.max(a[0],c[0]),Math.max(a[1],c[1])).map(q=>q.map(Math.round))]);else draw();return}
  const g=drag;drag=null;if(!g)return;const done=()=>{past.push(g.was);next=[];h.changed()};
  if((g.kind==='point'||g.kind==='move')&&g.moved)done();
  if(g.kind==='axis'&&g.moved){h.model.axis={x:Math.round(h.b.axis.x*2)/2};done()}
  if(g.kind==='floor'){if(g.i<0)commit(m=>{m.floors=[...m.floors,Math.round(g.p[1])].sort((a,b)=>a-b)});else if(g.moved){h.model.floors.sort((a,b)=>a-b);done()}}
 });
 svg.addEventListener('pointercancel',()=>{if(drag?.was&&drag.moved){h.replace(JSON.parse(drag.was))}drag=null;draft=hover=null;draw()});
 svg.addEventListener('dblclick',e=>{const t=e.target.dataset;if(t.floor!==undefined)commit(m=>{m.floors.splice(+t.floor,1)});else if(t.point){const [i,j]=t.point.split(',').map(Number);commit(m=>{const r=m.regions.find(q=>q.id===[...sel][0]);if(r.loops[i].length>3)r.loops[i].splice(j,1);else return false})}});
 // ---------- 下の操作欄 ----------
 const btn=(label,fn,root,o={})=>{const e=document.createElement('button');e.type='button';e.innerHTML=label;e.onclick=fn;if(o.on!==undefined)e.setAttribute('aria-pressed',String(o.on));if(o.off)e.disabled=true;if(o.title)e.title=o.title;root.append(e);return e};
 const pick=(label,items,value,fn,root)=>{const l=document.createElement('label'),s=document.createElement('select');l.append(label,s);for(const [v,t] of Object.entries(items)){const o=document.createElement('option');o.value=v;o.textContent=t;s.append(o)}s.value=value;s.onchange=()=>fn(s.value);root.append(l);return s};
 const each=fn=>commit(m=>{for(const r of m.regions)if(sel.has(r.id))fn(r,m)}),same=(l,k)=>l.every(r=>r[k]===l[0][k])?l[0][k]:'';
 function render(){
  draw();if(!on)return;const row=()=>{const r=document.createElement('div');r.className='aa-row';panel.append(r);return r};panel.replaceChildren();let r=row();
  for(const [k,v] of Object.entries(TOOLS))btn(v,()=>{tool=k;draft=hover=first=null;if(k!=='select')sel.clear();render();h.selected(chosen())},r,{on:tool===k});
  const s=document.createElement('span');s.className='aa-space';r.append(s);btn('元に戻す',undo,r,{off:!past.length});btn('やり直す',redo,r,{off:!next.length});btn('編集を終える',()=>show(false),r,{on:true});
  const p=document.createElement('p');p.className='af-note';p.textContent=HELP[tool];panel.append(p);r=row();
  if(tool==='rect'||tool==='poly'){pick('足す種類',TYPES,addType,v=>{addType=v},r);if(tool==='poly')btn('形を閉じる',closePoly,r)}
  if(tool==='floor')btn('窓の並びから決め直す',()=>h.redetect('floors',commit),r);
  if(tool==='axis')btn('自動で探す',()=>commit(m=>{m.axis=null}),r,{on:h.b.axis.auto});
  if(tool==='pair'||tool==='axis'){const l=document.createElement('label'),q=document.createElement('input');q.type='range';q.min=0;q.max=.2;q.step=.005;q.value=h.model.pairTolerance;l.append('対にするずれの許容',q);q.onchange=()=>commit(m=>{m.pairTolerance=+q.value});r.append(l);btn('手で決めた対を消す',()=>commit(m=>{for(const x of m.regions)delete x.pair}),r);const n=h.b.regions.filter(x=>x.pair&&x.pair!==x.id).length/2,t=document.createElement('span');t.className='af-note';t.textContent=`対 ${n}組・軸上 ${h.b.regions.filter(x=>x.pair===x.id).length}・対なし ${h.b.regions.filter(x=>!x.pair&&x.type!=='wall').length}`;r.append(t)}
  if(tool==='link')btn('手で決めたつながりを消す',()=>commit(m=>{m.links={add:[],cut:[]}}),r);
  if(tool!=='select')return;
  const l=[...sel].map(src).filter(Boolean);
  if(!l.length){for(const [k,v] of Object.entries(TYPES)){const n=h.model.regions.filter(q=>q.type===k).length;if(n)btn(`<i style="background:${COLOR[k]}"></i>${v} ${n}`,()=>select(h.model.regions.filter(q=>q.type===k).map(q=>q.id)),r,{title:`${v}をすべて選ぶ`})}h.panel?.(null);return}
  pick('種類',{...(same(l,'type')?{}:{'':'—'}),...TYPES},same(l,'type'),v=>v&&each(q=>{q.type=v}),r);
  const w=document.createElement('label'),q=document.createElement('input'),o=document.createElement('output');q.type='range';q.min=-.4;q.max=.4;q.step=.005;q.value=l[0].depth;const say=()=>{const v=+q.value;o.textContent=v?`${v>0?'手前 ':'奥 '}${Math.round(Math.abs(v)*1000)/10}%`:'壁と同じ'};say();w.append('奥行き',q,o);q.oninput=say;q.onchange=()=>each(x=>{x.depth=+q.value});r.append(w);
  pick('断面',{...(same(l,'profile')?{}:{'':'—'}),...PROFILES},same(l,'profile'),v=>v&&each(x=>{x.profile=v}),r);
  const f=l.map(x=>x.floor||0),fl=Object.fromEntries([[0,'自動'],...h.b.floors.map((_,i)=>[i+1,`${i+1}階`])]);pick('階',fl,f.every(v=>v===f[0])?f[0]:0,v=>each(x=>{if(+v)x.floor=+v;else delete x.floor}),r);
  if(l.length===1){const n=document.createElement('label'),i=document.createElement('input');i.type='text';i.maxLength=40;i.value=l[0].name||'';i.placeholder=l[0].id;n.append('名前',i);i.onchange=()=>each(x=>{if(i.value.trim())x.name=i.value.trim();else delete x.name});r.append(n)}
  r=row();btn('反対側に写す',mirror,r,{title:'対称軸の反対側に、左右を反転した同じ領域を足す'});btn('複製',()=>copy(q=>q.map(l=>l.map(v=>[v[0]+h.b.W*.012,v[1]+h.b.W*.012]))),r);btn(l.every(x=>x.on===false)?'使う':'使わない',()=>{const v=l.every(x=>x.on===false);each(x=>{x.on=v})},r);btn('同じ種類をすべて選ぶ',()=>{const t=new Set(l.map(x=>x.type));select(h.model.regions.filter(x=>t.has(x.type)).map(x=>x.id))},r);btn('同じ階をすべて選ぶ',()=>{const t=new Set(chosen().map(x=>x.floor)),k=new Set(l.map(x=>x.type));select(h.b.regions.filter(x=>x.src&&t.has(x.floor)&&k.has(x.type)).map(x=>x.id))},r);btn('消す',erase,r);
  const c=chosen();if(c.length===1){const t=document.createElement('span');t.className='af-note';t.textContent=`${c[0].id}・${c[0].floor}階・対 ${c[0].pair===c[0].id?'軸の上':c[0].pair||'なし'}・となり ${c[0].neighbors.length}`;r.append(t)}else if(c.length>1){const t=document.createElement('span');t.className='af-note';t.textContent=`${c.length}か所を選択中`;r.append(t)}
  if(h.panel){const x=document.createElement('div');x.className='aa-own';panel.append(x);h.panel(x,c);if(!x.childNodes.length)x.remove()}
 }
 const erase=()=>{const k=new Set(sel);if(!k.size)return;sel.clear();commit(m=>{m.regions=m.regions.filter(r=>!k.has(r.id));for(const r of m.regions)if(r.pair&&k.has(r.pair))delete r.pair;for(const i of ['add','cut'])m.links[i]=m.links[i].filter(l=>!k.has(l[0])&&!k.has(l[1]))});h.selected([])};
 const copy=(move,link)=>{const ids=[];commit(m=>{for(const i of sel){const r=m.regions.find(q=>q.id===i);if(!r)continue;const c=structuredClone(r);c.id=newId(m,r.type);c.loops=move(c.loops);delete c.pair;delete c.name;if(link&&(r.pair===undefined||r.pair===null)){r.pair=c.id;c.pair=r.id}m.regions.push(c);ids.push(c.id)}});select(ids)};
 const mirror=()=>{const x=h.b.axis.x;copy(l=>l.map(q=>q.map(p=>[2*x-p[0],p[1]]).reverse()),true)};
 function show(v){if(v&&(h.locked()||!h.b))return;on=v;for(const e of [svg,bg,panel])e.toggleAttribute('hidden',!v);document.body.classList.toggle('aa-editing',v);draft=hover=first=drag=null;if(!v)sel.clear();h.toggled(v);if(v){paintBg();render()}else h.selected([])}
 // 編集中のキー。trueを返したら、ほかのショートカットに渡さない
 function key(e){
  if(!on)return false;if(e.target?.matches?.('input[type=text],input:not([type]),select'))return true;const m=e.ctrlKey||e.metaKey;
  if(m&&e.code==='KeyZ'){e.preventDefault();e.shiftKey?redo():undo()}else if(m&&e.code==='KeyY'){e.preventDefault();redo()}else if(m)return true;
  else if(e.key==='Escape'){if(draft||first){draft=hover=first=null;draw()}else if(sel.size)select([]);else show(false)}else if(e.key==='Enter'&&draft)closePoly();else if(e.key==='Delete'||e.key==='Backspace'){e.preventDefault();erase()}else if(e.code==='KeyE'&&!e.repeat)show(false);
  else if(e.key.startsWith('Arrow')&&sel.size&&e.target?.type!=='range'){e.preventDefault();const n=e.shiftKey?10:1,x=(e.key==='ArrowRight')-(e.key==='ArrowLeft'),y=(e.key==='ArrowDown')-(e.key==='ArrowUp');each(r=>{r.loops=r.loops.map(l=>l.map(p=>[p[0]+x*n,p[1]+y*n]))})}
  return true;
 }
 return {show,key,select,render,refreshBg(){if(on){paintBg();render()}},reset(){past=[];next=[];sel.clear();first=draft=null;render()},get on(){return on},get selected(){return chosen()}};
}
