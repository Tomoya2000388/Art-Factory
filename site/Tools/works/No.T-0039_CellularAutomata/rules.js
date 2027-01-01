// 規則・図形・見本の一覧と、規則や図形の文字列（B/S表記・RLE）の読み取り。
export const VARS=['c','n','m','a','b','x','y','t'];
export const RULES={
 life:['ライフゲーム','B3/S23'],high:['HighLife','B36/S23'],day:['昼と夜','B3678/S34678'],maze:['迷路','B3/S12345'],coral:['珊瑚','B3/S45678'],seeds:['種','B2/S'],brain:['ブライアンの脳','B2/S/3'],star:['スターウォーズ','B2/S345/4'],
 bomb:['爆弾魔','B345/S345/24'],anneal:['焼きなまし','B4678/S35678'],copy:['自己複製','B1357/S1357'],stay:['死なない','B3/S012345678'],ink:['アメーバ','B35678/S5678'],spin:['らせん','B34/S12/6']
};
// 「B3/S23」「B2/S345/4」の形を、数のビット列に直す。最後の数は状態の数（省くと2）
export function parseRule(text){
 const m=/^\s*B([0-8]*)\s*\/\s*S([0-8]*)\s*(?:\/\s*[GC]?(\d{1,2}))?\s*$/i.exec(text);
 if(!m)throw Error('「B3/S23」や「B2/S345/4」の形で書いてください（0〜8の数）。');
 const bits=s=>[...s].reduce((a,c)=>a|1<<+c,0),states=m[3]?+m[3]:2;if(states<2||states>40)throw Error('状態の数は2〜40です。');
 return {b:bits(m[1]),s:bits(m[2]),states};
}
export const PATTERNS={
 glider:['グライダー','bob$2bo$3o!'],ship:['宇宙船','bo2bo$o4b$o3bo$4o!'],gun:['グライダー銃','24bo$22bobo$12b2o6b2o12b2o$11bo3bo4b2o12b2o$2o8bo5bo3b2o$2o8bo3bob2o4bobo$10bo5bo7bo$11bo3bo$12b2o!'],
 pulsar:['パルサー','2b3o3b3o2$o4bobo4bo$o4bobo4bo$o4bobo4bo$2b3o3b3o2$2b3o3b3o$o4bobo4bo$o4bobo4bo$o4bobo4bo2$2b3o3b3o!'],penta:['ペンタデカスロン','10o!'],rpent:['Rペントミノ','b2o$2o$bo!'],acorn:['どんぐり','bo$3bo$2o2b3o!'],line:['無限に伸びる線','8ob5o3b3o6b7ob5o!'],block:['一粒','o!']
};
// RLE（ライフゲームの図形の標準的な書き方）を読む。pA〜yOのような多状態の記号にも対応
export function parseRLE(text){
 const size=/x\s*=\s*(\d+)\s*,\s*y\s*=\s*(\d+)/i.exec(text),body=String(text).replace(/^#.*$/gm,'').replace(/x\s*=\s*\d+\s*,\s*y\s*=\s*\d+(\s*,\s*rule\s*=\s*[^\s$]+)?/i,'').replace(/\s+/g,''),cells=[];let x=0,y=0,n='',w=0,plane=0;
 if(!body)throw Error('図形が空です。');
 for(const ch of body){
  if(ch==='!')break;if(/\d/.test(ch)){n+=ch;if(n.length>5)throw Error('数が大きすぎます。');continue}
  const k=+(n||1);
  if(/[p-y]/.test(ch)&&ch!=='x'){plane=ch.charCodeAt(0)-111;continue}
  n='';if(ch==='$'){y+=k;x=0}else if(ch==='b'||ch==='.')x+=k;else if(ch==='o'||/[A-X]/.test(ch)){const s=ch==='o'?1:ch.charCodeAt(0)-64+plane*24;for(let i=0;i<k&&cells.length<150000;i++)cells.push([x++,y,s]);w=Math.max(w,x)}else throw Error(`「${ch}」は使えない文字です。`);
  plane=0;if(x>4000||y>4000)throw Error('図形が大きすぎます。');
 }
 if(!cells.length)throw Error('生きたセルがありません。');
 // 大きさが書いてあれば、余白も含めて元の位置に戻す
 return {cells,w:Math.max(w,size?+size[1]:0),h:Math.max(cells[cells.length-1][1]+1,size?+size[2]:0)};
}
export function writeRLE(get,w,h){
 let out='',gap=0;const run=(k,c)=>k?(k>1?k:'')+c:'';
 for(let y=0;y<h;y++){let line='',last='',k=0;for(let x=0;x<w;x++){const s=get(x,y),c=s<=0?'b':s===1?'o':(s>24?String.fromCharCode(111+Math.floor((s-1)/24)):'')+String.fromCharCode(65+(s-1)%24);if(c===last)k++;else{line+=run(k,last);last=c;k=1}}if(last!=='b')line+=run(k,last);if(line){out+=(out||y?run(gap,'$'):'')+line;gap=0}gap++}
 return `x=${w},y=${h} ${out}!`;
}
// 進む生き物「Orbium」（Bert Wang-Chak Chan のLeniaの代表的な形）
const O='0 0 0 0 0 0 10 14 10 0 0 3 3 0 0 30 0 0 0 0|0 0 0 0 0 8 24 30 30 18 14 15 16 15 9 20 0 0 0 0|0 0 0 0 0 15 34 44 46 38 18 14 11 13 19 18 45 0 0 0|0 0 0 0 6 13 39 50 50 37 6 0 0 0 2 16 68 0 0 0|0 0 0 11 17 17 33 40 38 28 14 0 0 0 0 0 18 42 0 0|0 0 9 18 13 6 8 26 32 32 27 0 0 0 0 0 0 82 0 0|27 0 16 12 0 0 0 25 38 44 45 34 0 0 0 0 0 22 17 0|0 7 20 2 0 0 0 31 48 57 60 57 0 0 0 0 0 0 49 0|0 59 19 0 0 0 0 20 57 69 76 76 49 0 0 0 0 0 36 0|0 58 19 0 0 0 0 0 67 83 90 92 87 12 0 0 0 0 22 7|0 0 46 0 0 0 0 0 70 93 100 100 100 61 0 0 0 0 18 11|0 0 82 0 0 0 0 0 47 100 100 98 100 96 27 0 0 0 19 10|0 0 46 0 0 0 0 0 25 100 100 84 92 97 54 14 4 10 21 5|0 0 0 40 0 0 0 0 9 80 100 82 80 85 63 31 18 19 20 1|0 0 0 36 10 0 0 0 5 54 86 79 74 72 60 39 28 24 13 0|0 0 0 1 30 7 0 0 8 36 64 70 64 60 51 39 29 19 4 0|0 0 0 0 10 24 14 10 15 29 45 53 52 46 40 31 21 8 0 0|0 0 0 0 0 8 21 21 22 29 36 39 37 33 26 18 9 0 0 0|0 0 0 0 0 0 3 13 19 22 24 24 23 18 13 5 0 0 0 0|0 0 0 0 0 0 0 0 2 6 8 9 7 5 1 0 0 0 0 0';
export const ORBIUM=O.split('|').map(r=>r.split(' ').map(v=>v/100));
const bs=(rule,o={})=>({model:'life',rule,...o}),len=(mu,sigma,o={})=>({model:'lenia',mu,sigma,res:'270',rate:30,style:'relief',colorBy:'value',...o});
export const LOOKS={
 life:['ライフゲーム',bs('B3/S23',{res:'90',init:'random',density:.3,rate:12,trail:.8,trailLen:14,colorBy:'age',cell:'round',colors:['#0B3C6F','#2FA8E0','#E8FBFF']})],
 gun:['グライダー銃',bs('B3/S23',{res:'135',init:'pattern',pattern:'gun',copies:7,turn:true,rate:20,cell:'circle',trail:.7,trailLen:20,rescue:'none',colors:['#7A1206','#FF5A1F','#FFE9A8']})],
 orbium:['泳ぐ生き物（Lenia）',len(.15,.015,{init:'orbium',copies:24,rescue:'none',style:'glow',trail:0,colorBy:'value',colors:['#020910','#0A7D78','#52F2A0','#E9FFF6'],bloom:.9})],
 worms:['うごめく群れ（Lenia）',len(.15,.018,{rings:'edge',radius:12,init:'patches',style:'relief',colors:['#07040E','#3C1D7A','#A66BFF','#F6E8FF']})],
 evolve:['進化する模様（Lenia）',len(.15,.022,{rings:'one',radius:9,init:'patches',evo:.8,style:'metal',colorBy:'tribe',colors:['#FF3B5C','#FFB13B','#5BE36B','#3BC4FF','#8A5BFF','#FF5BD6']})],
 brain:['またたく回路',bs('B2/S/3',{res:'135',init:'random',density:.12,rate:20,trail:.9,trailLen:8,cell:'square',gap:.12,colorBy:'state',colors:['#5B1AFF','#FF2E9A','#6CF6FF']})],
 cyclic:['めぐる色の渦',{model:'cyclic',states:12,threshold:1,warm:6,radius:1,hood:'neumann',res:'270',rate:24,init:'random',style:'cells',cell:'square',gap:0,colorBy:'state',trail:0,bloom:.2,colors:['#0A0703','#6B4312','#E0A63A','#FFF3CC','#E0A63A','#6B4312']}],
 tribes:['色の陣取り合戦',{model:'rps',copies:70,states:5,threshold:3,res:'180',rate:30,init:'tribes',style:'cells',cell:'square',gap:0,trail:0,colorBy:'state',bloom:.15,colors:['#050A18','#17408B','#E8E4D8','#E0452F','#E0A63A']}],
 large:['大きな近所の虫',{model:'ltl',radius:5,bLo:.28,bHi:.38,sLo:.28,sHi:.48,res:'270',rate:20,init:'random',density:.5,style:'glow',trail:.5,trailLen:12,colorBy:'age',colors:['#0A7D78','#52F2A0','#C78BFF']}],
 tower:['時間が積もる塔',bs('B3/S23',{res:'54',init:'symmetric',density:.35,rate:8,style:'tower',layers:48,colorBy:'time',colors:['#0E5E6F','#FF7A6B','#FFE6D5'],cam:{yaw:.7,pitch:.35,dist:3.1},autoCam:'turn',camSec:50,bloom:.4})],
 city:['脈打つ街（立体）',bs('B3/S23',{res:'54',init:'random',density:.33,rate:6,style:'blocks',height:.22,trail:.6,trailLen:6,colorBy:'age',colors:['#5B1AFF','#FF2E9A','#FFB13B'],cam:{yaw:.5,pitch:.8,dist:3},fov:38})],
 rule30:['一行の規則 30番',{model:'line',lineRule:30,rescue:'none',res:'180',rate:30,init:'pattern',pattern:'block',style:'cells',cell:'square',gap:.1,trail:0,colorBy:'time',colors:['#FFFFFF','#2FA8E0','#0B3C6F']}],
 word:['文字の中だけで生きる',bs('B3/S23',{res:'135',split:'inside',splitShape:'LIFE',rule2:'B/S',init:'random',density:.45,rate:15,trail:.9,trailLen:10,rescue:'sow',colorBy:'age',cell:'circle',colors:['#FF2E9A','#FFB13B','#FFFFFF']})]
};
