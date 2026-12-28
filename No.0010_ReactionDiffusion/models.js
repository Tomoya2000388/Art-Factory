// 反応拡散のモデル。f・gは反応の式で、画面の「式を編集」にもそのまま出る。
// lo・hiは濃度を絵にするときの範囲、dtは1回の計算で進める時間。
export const VARS=['u','v','a','b','x','y','t'];
export const MODELS={
 gs:{label:'Gray-Scott',f:'-u*v^2+a*(1-u)',g:'u*v^2-(a+b)*v',lo:.06,hi:.36,show:'v',rest:[1,0],seed:[.5,.5],dt:1},
 fhn:{label:'FitzHugh-Nagumo',f:'u-u^3-v',g:'a*(u-b*v)',lo:-.75,hi:.75,show:'u',rest:null,seed:[1,0],dt:.3},
 bru:{label:'Brusselator',f:'a-(b+1)*u+u^2*v',g:'b*u-u^2*v',lo:1.2,hi:5,show:'u',rest:'bru',seed:[3,1],dt:.6},
 sch:{label:'Schnakenberg',f:'a-u+u^2*v',g:'b-u^2*v',lo:.35,hi:2.4,show:'u',rest:'sch',seed:[2,.5],dt:.7},
 custom:{label:'式を自分で書く',dt:.5,seed:[1,1]}
};
const gs=(feed,kill,o={})=>({model:'gs',a:feed,b:kill,du:1,dv:.5,rate:1,...o});
export const LOOKS={
 coral:['珊瑚の成長',gs(.0545,.062,{init:'spots',iters:24,style:'relief',colors:['#071018','#0E5E6F','#FF7A6B','#FFE6D5']})],
 mitosis:['細胞分裂',gs(.0367,.0635,{init:'spots',seedCount:14,seedSize:2.2,style:'metal',iters:26,colors:['#020910','#0A7D78','#52F2A0','#C78BFF']})],
 maze:['迷路',gs(.029,.057,{init:'spots',style:'neon',colors:['#07020F','#5B1AFF','#FF2E9A','#6CF6FF']})],
 finger:['指紋',gs(.037,.06,{init:'ring',style:'relief',aniso:.45,colors:['#050A18','#17408B','#E8E4D8','#E0452F']})],
 lava:['溶岩の裂け目',gs(.039,.058,{init:'noise',style:'relief',front:1.2,bloom:1,colors:['#0A0202','#7A1206','#FF5A1F','#FFE9A8']})],
 chaos:['沸き立つ波',gs(.022,.051,{init:'spots',style:'flat',iters:10,colors:['#02060F','#0B3C6F','#2FA8E0','#E8FBFF']})],
 spiral:['らせん波（BZ反応）',{model:'fhn',a:.03,b:.25,du:1,dv:0,rate:.7,init:'broken',style:'neon',iters:14,front:.8,colors:['#0A0202','#7A1206','#FF5A1F','#FFE9A8']}],
 turing:['チューリング模様（豹）',{model:'sch',a:.1,b:.9,du:.025,dv:1,rate:.005,init:'noise',style:'relief',iters:40,colors:['#0A0703','#6B4312','#E0A63A','#FFF3CC']}],
 stripe:['チューリング模様（縞）',{model:'bru',a:3,b:5.6,du:.12,dv:1,rate:.0025,init:'noise',style:'flat',iters:40,colors:['#07040E','#3C1D7A','#A66BFF','#F6E8FF']}],
 solid:['立体の珊瑚礁',gs(.0545,.062,{init:'spots',style:'solid',height:.35,cam:{yaw:.35,pitch:.75,dist:2.6},fov:42,autoCam:'turn',camSec:60,colors:['#0B2A3A','#0E8E9F','#FF7A6B','#FFF0E0']})],
 windows:['文字からあふれる',gs(.0545,.062,{init:'shape',seedShape:'ART',style:'metal',colors:['#02060F','#0B3C6F','#2FA8E0','#E8FBFF']})],
 drift:['移り変わる模様',gs(.03,.057,{init:'spots',style:'relief',vary:'center',varyAmt:.5,colors:['#030A06','#0F5132','#6FCF7A','#F2FFD9'],mods:[{k:'b',to:.0635,shape:'back',sec:24}]})]
};
