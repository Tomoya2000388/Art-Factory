import {createLab,fmt} from '../No.0000_Home/studio/lab/lab.js?v=20261229-6';
import {SYSTEMS,VARS} from './systems.js?v=20261229-6';
import {createEngine} from './engine.js?v=20261229-6';
const sys=(k,o)=>({system:k,...Object.fromEntries('abcdef'.split('').map((n,i)=>[n,SYSTEMS[k].p[i]])),...o}),custom=s=>s.system==='custom';
const LOOKS={
 butterfly:['蝶の羽（Lorenz）',sys('lorenz',{count:700,length:220,colors:['#17408B','#6CF6FF','#FFF4F6','#FF7A6B']})],
 chaos:['わずかな差が広がる',sys('lorenz',{count:1200,length:120,start:'near',spread:.4,colorBy:'index',flow:5,alpha:.12,head:1,cam:{yaw:.9,pitch:.15,dist:3},colors:['#FF3B5C','#FFB13B','#5BE36B','#3BC4FF','#8A5BFF']})],
 sphere:['ひもの球（Aizawa）',sys('aizawa',{count:600,length:260,flow:3,alpha:.14,colors:['#5B1AFF','#FF2E9A','#6CF6FF']})],
 lattice:['迷路の立方体（Thomas）',sys('thomas',{count:1600,length:140,flow:3,colorBy:'speed',cam:{yaw:.7,pitch:.5,dist:2.9},colors:['#0A7D78','#52F2A0','#C78BFF']})],
 petal:['三枚の花（Halvorsen）',sys('halvorsen',{count:900,length:180,cam:{yaw:.78,pitch:-.2,dist:3.2},colors:['#7A1206','#FF5A1F','#FFE9A8']})],
 smoke:['粒子の雲（Dadras）',sys('dadras',{view:'dots',count:160000,width:1.3,alpha:.55,start:'on',colors:['#0B3C6F','#2FA8E0','#E8FBFF']})],
 wings:['四つ羽のリボン',sys('fourwing',{view:'ribbon',count:26,length:1100,detail:1,width:2.6,taper:.6,flow:3,colorBy:'index',cam:{yaw:.5,pitch:.35,dist:3},colors:['#0E5E6F','#FF7A6B','#FFE6D5']})],
 gold:['金の帯（Rössler）',sys('rossler',{view:'ribbon',count:18,length:1200,detail:1,width:3,flow:3,colorBy:'height',cam:{yaw:.4,pitch:.8,dist:2.9},colors:['#6B4312','#E0A63A','#FFF3CC']})],
 pulse:['光が走る（Chen）',sys('chen',{count:500,length:200,pulse:1.2,bloom:1,colors:['#07020F','#5B1AFF','#6CF6FF']})],
 breathe:['係数がゆれる',sys('aizawa',{count:900,length:160,alpha:.13,flow:4,mods:[{k:'d',to:7,shape:'back',sec:16},{k:'e',to:.02,shape:'back',sec:11}],colors:['#8C2F54','#FF9EBB','#FFF4F6']})]
};
export const lab=createLab({
 no:'0038',name:'Strange Attractor',file:'StrangeAttractor',
 defaults:{look:'butterfly',...sys('lorenz',{}),fx:SYSTEMS.lorenz.f[0],fy:SYSTEMS.lorenz.f[1],fz:SYSTEMS.lorenz.f[2],cx:0,cy:0,cz:24.6,scl:.045,vmaxC:200,dt:.0035,view:'line',count:700,length:220,detail:3,flow:4,start:'on',draw:false,spread:.5,width:1.3,taper:.5,alpha:.2,fade:1,head:0,pulse:0,colorBy:'speed',vref:1,fog:.5,autoCam:'turn',camSec:36,colors:['#17408B','#6CF6FF','#FFF4F6','#FF7A6B'],bloom:.5,cam:{yaw:.3,pitch:.12,dist:2.9},fov:42},
 looks:LOOKS,jitter:['length','width','colorBy'],
 sections:[
  {title:'方程式',items:[
   {k:'system',label:'力学系',cols:3,reset:true,opts:Object.fromEntries(Object.entries(SYSTEMS).map(([k,v])=>[k,v.label])),pick:(k,l)=>{if(k!=='custom')l.set(sys(k,{}))}},
   {note:s=>{const f=custom(s)?[s.fx,s.fy,s.fz]:SYSTEMS[s.system].f;return `x' = ${f[0]}　／　y' = ${f[1]}　／　z' = ${f[2]}`}},
   {buttons:[['今の式を編集する',l=>{const s=l.state,S=SYSTEMS[s.system];l.set({system:'custom',fx:S.f[0],fy:S.f[1],fz:S.f[2],cx:S.c[0],cy:S.c[1],cz:S.c[2],scl:S.s,dt:S.dt,vmaxC:S.v});l.restart()}]],show:s=>!custom(s)},
   {k:'fx',text:true,vars:VARS,label:"x' =",show:custom,reset:true},{k:'fy',text:true,vars:VARS,label:"y' =",show:custom,reset:true},{k:'fz',text:true,vars:VARS,label:"z' =",show:custom,reset:true},
   {note:'使える変数：x y z t a〜f。関数：sin cos exp log sqrt abs tanh min max pow など。式はプログラムとしては実行しません。',show:custom},
   {k:'dt',label:'計算の刻み',min:.0005,max:.08,step:.0005,fmt:fmt.f4,show:custom},{k:'scl',label:'縮尺',min:.005,max:1.5,step:.005,fmt:fmt.f3,show:custom,reset:true},{k:'vmaxC',label:'色の基準にする速さ',min:.5,max:400,step:.5,show:custom},{k:'cx',label:'中心 x',min:-40,max:40,step:.5,show:custom,reset:true},{k:'cy',label:'中心 y',min:-40,max:40,step:.5,show:custom,reset:true},{k:'cz',label:'中心 z',min:-40,max:60,step:.5,show:custom,reset:true},
   ...'abcdef'.split('').map((n,i)=>({k:n,label:`係数 ${n}`,min:-10,max:40,step:.005,fmt:fmt.f3,show:s=>custom(s)||SYSTEMS[s.system].f.some(t=>new RegExp(`(^|[^a-z])${n}([^a-z]|$)`).test(t))})),
   {buttons:[['係数を元に戻す',l=>{l.set(Object.fromEntries('abcdef'.split('').map((n,i)=>[n,SYSTEMS[l.state.system].p[i]])))}]]},{note:'係数は「自動変化・音楽連動」で、時間や曲に合わせて動かせます。'}]},
  {title:'軌跡',items:[
   {k:'view',label:'表し方',cols:3,reset:true,opts:{line:'光の線',ribbon:'立体の帯',dots:'粒子'},pick:(v,l)=>l.set({line:{count:700,length:220,width:1.3,alpha:.2},ribbon:{count:24,length:1000,width:2.6,detail:1},dots:{count:160000,width:1.3,alpha:.4}}[v])},
   {k:'count',label:'本数・粒の数',min:1,max:300000,step:1,fmt:fmt.int,fixed:true,show:s=>s.view==='dots',reset:true},{custom:countSlider,show:s=>s.view!=='dots'},
   {k:'length',label:'軌跡の長さ',min:10,max:2000,step:10,fmt:v=>v+' 点',fixed:true,reset:true,show:s=>s.view!=='dots'},{note:'本数が多いほど、使える長さは短くなります。',show:s=>s.view!=='dots'},{k:'detail',label:'線のなめらかさ（小さいほど細かい）',min:1,max:10,step:1,show:s=>s.view!=='dots'},{k:'flow',label:'進む速さ',min:.25,max:16,step:.25,fmt:fmt.x},
   {k:'start',label:'出発点',cols:3,reset:true,opts:{on:'アトラクターの上',near:'ほぼ同じ1点',cloud:'広く散らす'}},{k:'spread',label:'出発点のずれ',min:.001,max:3,step:.001,fmt:fmt.f3,show:s=>s.start==='near',reset:true},{k:'draw',toggle:true,label:'何もない所から描き始める',reset:true,show:s=>s.start==='on'&&s.view!=='dots'}]},
  {title:'見え方',items:[{k:'width',label:'太さ・粒の大きさ',min:.2,max:12,step:.1,fmt:fmt.f1},{k:'taper',label:'先細り',min:0,max:1,step:.05,fmt:fmt.off(fmt.pct),show:s=>s.view!=='dots'},{k:'alpha',label:'濃さ',min:.01,max:1,step:.01,fmt:fmt.pct,show:s=>s.view!=='ribbon'},{k:'fade',label:'尾の消え方',min:0,max:4,step:.1,fmt:fmt.f1,show:s=>s.view==='line'},{k:'pulse',label:'線を走る光',min:0,max:4,step:.05,fmt:fmt.off(fmt.x),show:s=>s.view!=='dots'},{k:'head',label:'先頭の光',min:0,max:5,step:.1,fmt:fmt.off(fmt.x),show:s=>s.view!=='dots'},{k:'colorBy',label:'色の付け方',cols:4,opts:{speed:'速さ',height:'高さ',index:'1本ずつ',age:'新しさ'}},{k:'vref',label:'色が変わる速さの基準',min:.2,max:4,step:.05,fmt:fmt.x,show:s=>s.colorBy==='speed'},{k:'fog',label:'遠くを暗くする',min:0,max:3,step:.05,fmt:fmt.off(fmt.f2)}]}
 ],
 engine:createEngine
});
// 線と帯の本数は、粒の数とけたが違うので専用のスライダーにする
function countSlider(box,l){const i=document.createElement('input'),b=document.createElement('label'),o=document.createElement('output');Object.assign(i,{type:'range',min:1,max:6000,step:1});b.append('本数',o);box.append(b,i);i.setAttribute('aria-label','本数');i.oninput=()=>{l.set({count:+i.value});l.restart()};l.onRefresh(()=>{i.value=l.state.count;o.textContent=l.state.count.toLocaleString()+' 本'})}
window.lab=lab;
