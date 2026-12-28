// 流体のタイプ・配色と、すべての設定の初期値
export const DEFAULTS={
 solver:'liquid',skin:'water',quality:'normal',block:'windows',sides:'walls',top:'open',floor:'open',length:10,pre:2,
 inlet:'top',inCount:1,inWidth:1,inPos:.5,inFill:.8,amount:.7,speed:.45,spread:.35,stop:60,pulse:'steady',bpm:120,order:'ltr',stagger:0,points:[],outs:[],start:'empty',level:.4,tap:'none',
 gravity:1,gravDir:0,rock:0,rockSec:4,wind:0,rate:1,visc:0,turb:0,eddy:.4,curl:.4,fade:.15,drag:.1,
 colorBy:'amount',colors:['#0A3A86','#1E7AD8','#8FDCFF'],foamColor:'#FFFFFF',back:'#000000',blockColor:'#000000',backdrop:'color',backLight:.6,
 blob:1,shine:.8,foam:.8,deep:.9,dense:1.4,ripple:.6,heat:1,glow:.4,dots:'off',dotCount:.5,dotLight:1,dotTail:.35,dotLife:3
};
const T=(name,look,note,thumb)=>({name,look,note,thumb});
export const STYLES={
 falls:T('滝',{},'屋根から落ちる水が窓の上で割れ、しぶきを上げながら柱の間を流れ落ちます。'),
 fill:T('水が満ちる',{floor:'closed',block:'windows',inCount:3,inWidth:.7,inFill:.22,amount:1,speed:.9,pre:0,length:15,foam:.7,colorBy:'amount',colors:['#06245C','#1566C8','#7FD8FF']},'注ぎ込まれた水が足もとに溜まり、建物の中を満たしていきます。'),
 sill:T('窓からあふれる水',{inlet:'windows',inFill:.7,amount:.7,speed:.25,stagger:4,order:'ttb',pre:0,length:12,colors:['#0A4A7A','#38B6D8','#D8FAFF']},'窓の下から順番に水があふれ、下の窓に当たって分かれます。'),
 tanks:T('窓が水槽になる',{block:'inside',inlet:'windows',floor:'closed',inFill:.25,amount:.9,speed:.7,stagger:3,stop:7,pre:0,length:12,order:'center',foam:.5,colors:['#0B2E6E','#1C9BD8','#9FF3FF'],rock:7,rockSec:2.4},'窓の1つずつに水が注がれ、水面が揺れます。'),
 dam:T('決壊',{start:'left',level:.28,inlet:'none',floor:'closed',pre:0,length:9,foam:1,colors:['#08305E','#2A86C8','#D6F3FF']},'左にせき止めた水が一気に崩れ、窓と柱にぶつかりながら広がります。'),
 slosh:T('揺れる水面',{start:'pool',level:.42,inlet:'none',floor:'closed',pre:1,length:12,rock:16,rockSec:3.6,foam:.6,colors:['#041C4A','#0F6FC0','#7FE7FF']},'建物が船のように揺れ、溜まった水が左右に打ち寄せます。'),
 lava:T('溶岩',{skin:'lava',visc:.1,inCount:5,inWidth:.96,inFill:.5,amount:1,speed:.16,gravity:.28,pre:3,length:15,floor:'closed',colorBy:'age',colors:['#FFC24A','#FF6A12','#C81E04','#4A0602'],heat:3.2,foam:0,glow:.7,spread:.2},'粘り気のある溶岩が、冷えて黒い殻を作りながら壁を垂れていきます。'),
 paint:T('カラーペイント',{skin:'paint',visc:.045,inCount:9,inWidth:1,inFill:.75,amount:1,speed:.22,gravity:.35,pre:1.5,length:12,colorBy:'source',colors:['#FF3B6B','#FFC22E','#22D3A6','#2F7BFF','#A24BFF'],foam:0,shine:.9,heat:0,glow:.15},'とろりとした絵の具が色ごとに垂れ、窓を避けて混ざり合います。'),
 neon:T('光る液体',{skin:'paint',inlet:'windows',inFill:.5,amount:.5,speed:.3,visc:.012,gravity:.6,stagger:3,order:'random',pre:0,length:12,colorBy:'speed',colors:['#5A1BFF','#FF2BD6','#38F6FF'],foam:0,shine:1.1,heat:1,glow:1.4},'窓から流れ出した光る液体が、速さで色を変えながら落ちます。'),
 smoke:T('煙が立ちのぼる',{solver:'gas',skin:'smoke',inlet:'bottom',inCount:4,inWidth:.9,inFill:.35,amount:.6,speed:.35,gravDir:180,gravity:.55,turb:.35,eddy:.45,curl:.5,fade:.18,pre:3,length:12,colorBy:'amount',colors:['#4A5568','#E8EEF6'],dense:1.3,deep:1,glow:.1},'地面から上がった煙が、窓を避けて渦を巻きます。'),
 ink:T('水中のインク',{solver:'gas',skin:'smoke',inlet:'top',inCount:6,inWidth:.94,inFill:.4,amount:.7,speed:.3,gravity:.32,turb:.25,eddy:.6,curl:.75,fade:.03,drag:.25,pre:1,length:12,colorBy:'source',colors:['#FF3D7F','#FFB52E','#28D7C0','#3B6BFF','#B04BFF'],dense:2.2,deep:.7,glow:.15},'色の違うインクが水に沈み、渦を作りながら混ざります。'),
 sumi:T('墨流し',{solver:'gas',skin:'smoke',inlet:'top',inCount:5,inWidth:.9,inFill:.14,amount:.9,speed:.4,gravity:.28,turb:.3,eddy:.8,curl:.9,fade:.01,drag:.2,pre:0,length:14,colorBy:'amount',colors:['#5B6470','#0A0C10'],back:'#F4F1EA',blockColor:'#DAD5CA',dense:1.5,deep:.25,glow:0},'白い壁に墨が落ちて、にじむように広がります。'),
 fire:T('炎',{solver:'gas',skin:'fire',inlet:'windows',inFill:.8,amount:.45,speed:.45,gravDir:180,gravity:1.5,turb:.8,eddy:.25,curl:.7,fade:1.05,pre:1.5,length:10,colors:['#FFF0B0','#FFB42E','#FF4E0C','#7A1004'],glow:.7},'窓の上から炎が噴き出し、上の窓を避けて燃え上がります。'),
 mist:T('ドライアイス',{solver:'gas',skin:'smoke',inlet:'windows',inFill:.9,amount:.45,speed:.1,gravity:.35,turb:.18,eddy:.7,curl:.25,fade:.12,floor:'closed',stagger:2,order:'center',pre:1,length:14,colorBy:'amount',colors:['#2B4A7A','#CFE6FF'],dense:1.1,deep:1,glow:.2},'窓からこぼれた冷たい霧が壁を伝い、足もとに溜まります。'),
 stream:T('光の流線',{solver:'gas',skin:'glow',inlet:'left',inWidth:1,inFill:1,amount:.05,speed:.55,gravity:0,wind:.7,sides:'through',turb:.25,eddy:.5,curl:.3,fade:.5,pre:3,length:10,colorBy:'speed',colors:['#1F6BFF','#38F6FF','#FFFFFF'],dots:'on',dotCount:.6,dotLight:.9,dotTail:.45,dense:.25,glow:.7},'光の粒が風に乗って横へ流れ、窓のまわりで曲がります。'),
 aurora:T('窓を巡る光',{solver:'gas',skin:'glow',inlet:'windows',inFill:1,amount:.35,speed:.3,gravDir:180,gravity:.2,turb:1,eddy:.75,curl:.8,fade:.45,pre:3,length:12,colorBy:'source',colors:['#38FFB0','#2FA8FF','#A04BFF','#FF4BC8'],dots:'on',dotCount:.35,dotLight:.6,dotTail:.6,dense:.8,glow:1},'窓からあふれた光が、壁の上を漂いながら混ざります。')
};
export const THEMES=[
 ['水',{colors:['#0A3A86','#1E7AD8','#8FDCFF'],foamColor:'#FFFFFF'}],['南の海',{colors:['#044A6B','#12B5B0','#D6FFE8'],foamColor:'#FFFFFF'}],
 ['溶岩',{colors:['#FFF0A0','#FF8A1E','#D21F04','#4A0602'],foamColor:'#FFE9B0'}],['金',{colors:['#6B3E05','#E2A21F','#FFF3B0'],foamColor:'#FFF9DC'}],
 ['ネオン',{colors:['#5A1BFF','#FF2BD6','#38F6FF'],foamColor:'#FFFFFF'}],['5色',{colors:['#FF3B6B','#FFC22E','#22D3A6','#2F7BFF','#A24BFF'],foamColor:'#FFFFFF'}],
 ['桜',{colors:['#B0345E','#FF8FB8','#FFE9F1'],foamColor:'#FFFFFF'}],['白',{colors:['#7C8794','#FFFFFF'],foamColor:'#FFFFFF'}]
];
