import {runWork,R,C,N,f} from './base/kit.js?v=20261231-10';
import {TONES,sky,stairs,tribar,columns,cubes} from './scenes.js?v=20261231-10';
import {gravity,vanish,city,droste,shards,lattice} from './rooms.js?v=20261231-10';
const SCENES={stairs,tribar,columns,cubes,gravity,vanish,city,droste,shards,lattice},ISO=['stairs','tribar','columns','cubes'],WALLED=['gravity','vanish','droste','shards'];
const T=(name,note,look,thumb=.2)=>({name,note,look,thumb});
const types={
 stairs:T('無限階段','どこまで上っても元の場所に戻る、ペンローズの階段です。',{count:4,people:4,tone:'dusk'}),
 tribar:T('不可能な三角','ありえない組み方の三角形を、光が回り続けます。',{count:4,people:2,tone:'moon',disc:0,stars:1}),
 columns:T('ねじれた列柱','手前に立つ柱が、上では奥の梁につながっています。',{count:5,people:3,tone:'stone',floors:2,reveal:0,disc:0}),
 cubes:T('反転する立方体','出っ張りにもくぼみにも見える立方体が、波打ちます。',{count:4,tone:'sea',dur:8}),
 gravity:T('重力の違う部屋','窓の奥の部屋ごとに、床の向きが違います。',{people:1,tone:'dusk',cut:'bays',persp:.5}),
 vanish:T('ばらばらの消失点','窓の1つずつが、別々の方向へ伸びて動きます。',{tone:'moon',cut:'windows',persp:.5}),
 city:T('巻き上がる街','街が頭の上まで巻き上がり、逆さの建物が降りてきます。',{tone:'moon',persp:.4,eyeY:0,dur:12,disc:0}),
 droste:T('建物の中の建物','扉の中に同じ建物があり、その中にも同じ建物があります。',{cut:'bays',dur:8,laps:1}),
 shards:T('破片の集合','決まった視点からだけ建物に見える、宙に浮いた破片です。',{reveal:32,count:6,depth:.8,dur:12,persp:.6},.72),
 lattice:T('無限の梁','縦横に組まれた梁の空間を、どこまでも進みます。',{tone:'dusk',persp:.4,eyeY:0,disc:0})
};
const is=(...a)=>s=>a.includes(s.id);
runWork({no:'T-0020',rates:{laps:'rate'},slug:'ImpossibleArchitecture',title:'Impossible Architecture 不可能建築',typeTitle:'だまし絵',types,defaults:{eyeY:-.1,glow:.7,winGlow:.9,persp:.7},colors:['#FFE2A8','#FF9A3C'],
 timeNote:'最後のコマは、最初のコマにつながります。',keep:[],
 sections:[
  {title:'だまし絵の設定',items:[
   C('tone','色の組み合わせ',Object.fromEntries(Object.entries(TONES).map(([k,v])=>[k,v[0]])),'dusk',{live:true,when:s=>!['droste','shards'].includes(s.id),rnd:true}),
   R('count','数・細かさ',1,8,1,4,f.int,{when:s=>!['city','droste','lattice','vanish','gravity'].includes(s.id)||(['vanish','gravity'].includes(s.id)&&s.cut==='grid')}),
   R('size','大きさ',.4,1.6,.02,1,f.pct,{when:is('stairs','tribar')}),
   R('floors','階の数',1,4,1,2,f.int,{when:is('columns')}),C('normal','柱のつながり方',{0:'ありえない',1:'ふつう'},0,{num:true,cols:2,when:is('columns')}),
   C('cut','使う場所',{bays:'区画',windows:'窓',grid:'等間隔'},'bays',{when:is('gravity','vanish','droste')}),
   C('gravity','部屋の床の向き',{mixed:'ばらばら',up:'そろえる'},'mixed',{cols:2,when:is('gravity')}),
   C('cubeMove','波の形',{wave:'横に流れる',ring:'中央から広がる',random:'ばらばら'},'wave',{live:true,when:is('cubes'),rnd:true}),R('cubeStep','動く段数',1,4,1,1,f.int,{live:true,when:is('cubes')}),
   R('nest','中の建物の大きさ',.15,.6,.01,.3,f.pct,{when:is('droste')}),R('spin','1段ごとの傾き',-45,45,1,0,f.off(f.deg),{live:true,when:is('droste')}),
   R('depth','奥行き',.3,2,.05,1,f.pct,{when:is('gravity','vanish','droste','shards','lattice')}),
   R('vpMove','消失点の動き',0,2,.02,1,f.off(f.pct),{live:true,when:is('vanish','lattice')})]},
  {title:'動き',items:[
   R('laps','1本の間に回る回数',1,6,1,1,f.int,{live:true}),C('down','進む向き',{0:'標準',1:'逆'},0,{num:true,cols:2,live:true,when:is('stairs','city','droste','lattice')}),
   R('reveal','種明かし（別の角度から見せる）',0,90,1,0,f.off(f.deg),{live:true,when:is('stairs','tribar','columns','shards'),note:'0より大きくすると、途中で向きが変わり、錯視の仕組みが見えます。終わりには元に戻ります。'}),
   R('people','歩く人の数',0,8,1,3,f.off(f.int),{when:is('stairs','columns','gravity','tribar'),note:'「不可能な三角」では、光の数になります。'})]},
  {title:'光の演出',items:[R('lineGlow','走る光',0,3,.05,.8,f.off(f.pct),{live:true}),R('disc','背景の月',0,1,.02,.6,f.off(f.pct),{live:true,when:s=>ISO.includes(s.id)&&s.id!=='cubes'}),R('stars','背景の星',0,1,.02,.3,f.off(f.pct),{live:true,when:s=>ISO.includes(s.id)&&s.id!=='cubes'})]}
 ],
 build(c,s){
  const back=WALLED.includes(s.id)?null:sky(c,s),o=SCENES[s.id](c,s);
  return {camera:o.camera,update(t){back?.(t);for(const m of o.mat)m.userData.sync(t);o.update(t);if(o.pp){o.pp.paint();o.pp.done()}}};
 }});
