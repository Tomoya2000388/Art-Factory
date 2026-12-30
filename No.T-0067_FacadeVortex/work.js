import {runWork,R,C,K,N,f,THREE,TAU,clamp,lerp,smooth} from '../No.0000_Home/studio/architecture/kit.js?v=20261231-11';
import {CUTS} from './fracture.js?v=5';
import {FORMS,ENDS,ORDERS} from './motion.js?v=5';
import {uniforms,createShards,createPoints,createCore,createStreaks,createLines,createBehind,linesOf} from './render.js?v=6';
const T=(name,group,note,look,thumb=.55)=>({name,group,note,look,thumb}),A='渦の形で選ぶ',B='崩れ方で選ぶ',D='最後で選ぶ';
const WHITE=['#FFFFFF','#CFE6F2','#6F93A8'];
const types={
 signal:T('崩壊と球の渦',A,'壁が鋭い破片に割れて落ち、中央で球になって回り、星くずになって消えます。基本の形です。',{vline:.55,after:.4,grav:.2,float:.6}),
 galaxy:T('銀河になる',A,'破片が巨大な円盤になって回り、細かい光の腕を引きながら散ります。',{form:'disc',tilt:62,turns:2.4,wide:1.5,radius:.5,lag:.8,end:'dust',scat:.35,colors:['#FFF4DC','#9FB8FF','#5B4BFF'],count:90000,melt:.3},.66),
 tornado:T('竜巻に巻かれる',A,'がれきが竜巻に吸い上げられ、上へ舞い上がって消えます。',{form:'tornado',tilt:6,turns:4,radius:.42,end:'rise',order:'bottom',lag:1.1,spin:1.4,squeeze:.8,colors:['#FFFFFF','#D9CDBB','#8D7F70'],tint:.35}),
 ring:T('光の輪',A,'破片がドーナツ形の輪になって、ねじれながら回ります。',{form:'torus',tilt:58,turns:2.2,radius:.46,wide:1.25,end:'burst',colors:['#E9FFFB','#4DE8E0','#1F6BFF']}),
 helix:T('二重らせん',A,'破片が2本のらせんに並び、命の設計図のように回ります。',{form:'helix',tilt:0,lean:74,radius:.62,turns:2,squeeze:.85,wide:1.35,end:'lines',colors:['#FFFFFF','#7FF0C8','#2E8BFF'],after:.8}),
 atom:T('交わる輪',A,'傾きの違う3つの輪が、原子のように中心を回ります。',{form:'atom',tilt:12,turns:2.6,radius:.44,small:.6,core:1.4,end:'burst',colors:['#FFF7D8','#FFC24D','#FF6A2A']}),
 triple:T('3つの渦',A,'横長の建物のために、左・中央・右の3か所で同時に渦を巻きます。',{centers:3,form:'sphere',radius:.33,order:'random',turns:2.6,vline:.3}),
 mobius:T('メビウスの輪',A,'表と裏がつながった、ねじれた帯の上を破片が流れます。',{form:'mobius',tilt:38,lean:-10,radius:.48,wide:1.3,turns:2.4,small:.62,end:'dust',colors:['#FFFFFF','#B8A4FF','#5C4DFF'],after:.3}),
 flower:T('大きな花',A,'破片が5枚の花びらの輪郭をなぞりながら回ります。',{form:'flower',tilt:0,lean:0,radius:.47,turns:2,small:.55,end:'dust',colors:['#FFF3F8','#FF9CC4','#C93D86'],core:1}),
 infinity:T('無限大の流れ',A,'破片が∞の形に、止まることなく流れ続けます。',{form:'infinity',tilt:0,lean:0,radius:.56,wide:1.35,turns:3,small:.6,core:.3,end:'wind',colors:['#FFFFFF','#7FE9FF','#2D6BFF']}),
 knot:T('結び目',A,'1本の帯が立体に結ばれた形を、破片がたどります。',{form:'knot',tilt:10,lean:0,radius:.44,turns:2.4,small:.55,end:'burst',colors:['#F4FFE9','#9BE86A','#1F9E72']}),
 cube:T('回る立方体',A,'破片が大きな箱の面に並び、向きを変えながら回ります。',{form:'cube',tilt:8,lean:-8,radius:.62,turns:1.8,small:.8,cut:'block',size:.07,rough:.2,end:'burst',colors:['#FFFFFF','#A8C4D8','#4E6E8C'],core:1.2}),
 ripple:T('波打つ円盤',A,'円盤の上を、中心から外へ波が伝わっていきます。',{form:'ripple',tilt:52,lean:0,radius:.5,wide:1.5,turns:1.8,small:.62,end:'ring',colors:['#F0FFFF','#6FD6E8','#1C6FB0']}),
 whirl:T('うず潮',A,'海のうずのように、破片が外から中心の底へ落ち込みます。',{form:'whirl',tilt:44,lean:0,radius:.5,wide:1.4,turns:2.6,small:.62,diff:1,end:'implode',core:.5,colors:['#F2FFFF','#5CC8E6','#0F4E9C']}),
 saturn:T('土星',A,'中央の球のまわりを、薄い輪が回ります。',{form:'saturn',tilt:22,lean:-16,radius:.46,wide:1.2,turns:2.8,small:.58,end:'stars',colors:['#FFF8E6','#E8C68A','#9A7346']}),
 cylinder:T('逆回りの筒',A,'3重の筒が、互いに逆向きに回ります。',{form:'cylinder',tilt:14,lean:0,radius:.46,wide:1.35,turns:2,small:.7,end:'rise',vline:.35}),
 star:T('大きな星',A,'破片が五芒星の線の上を走ります。',{form:'star',tilt:0,lean:0,radius:.46,turns:3,small:.52,end:'stars',colors:['#FFFDF0','#FFE27A','#FF9E2C'],core:.5}),
 heart:T('ハート',A,'破片がハートになって、鼓動しながら流れます。',{form:'heart',tilt:0,lean:0,prec:.4,radius:.44,turns:2.4,small:.6,end:'burst',core:.5,colors:['#FFF0F2','#FF7C93','#E02850']}),
 jelly:T('クラゲ',A,'傘が開いたり閉じたりしながら、触手がゆれます。',{form:'jelly',tilt:6,lean:-10,radius:.46,cy:.12,turns:2,small:.6,squeeze:.85,end:'rise',colors:['#FFFFFF','#9FD8FF','#A06BFF'],core:.9}),
 dragon:T('竜が舞う',A,'破片が長い体になり、建物の前をうねりながら飛び回ります。',{form:'dragon',tilt:8,lean:0,radius:.56,wide:1.5,turns:3.4,acc:.35,small:.75,squeeze:.9,core:0,coreKind:'none',end:'wind',lag:1.4,colors:['#FFFBE8','#FFCB5C','#E0651E']}),
 rubble:T('がれきの山から',B,'重い塊が崩れ落ちて下に積もり、そこから一気に吸い上げられます。',{cut:'crack',size:.1,thick:1,grav:1.5,pile:.32,bounceK:.25,push:.35,tFall:3.4,tGather:2,order:'top',form:'sphere',end:'dust',tint:.5,dust:1.4,crumb:4000,vline:0,after:0},.3),
 zero:T('無重力でほどける',B,'重さがなくなり、壁が静かにほどけて漂ってから、中央へ集まります。',{grav:.0,float:1,push:.55,shake:.3,order:'random',tFall:3.4,spin:.6,form:'sphere',turns:1.4,acc:.3,after:0,vline:0,crackK:.15},.36),
 impact:T('衝撃で砕ける',B,'中央からひびが光りながら広がり、手前へ吹き飛んだ破片が引き戻されます。',{cut:'impact',size:.06,order:'center',blast:1.1,push:1.3,grav:.35,crackK:1.6,tHold:1.1,shake:1.5,form:'disc',tilt:75,end:'burst',colors:['#FFF6E0','#FFB04D','#FF4A1A']},.27),
 blocks:T('石がほどける',B,'石のブロックが上から順に外れ、輪になって中央を回ります。',{cut:'block',size:.075,thick:.9,rough:.1,order:'top',grav:.55,form:'torus',tilt:30,small:.85,turns:1.8,end:'dust',tint:.6,crackK:.1,vline:0}),
 glass:T('ガラスの建物',B,'鏡のような三角形に割れ、光を反射しながら回ります。',{cut:'tri',size:.075,thick:.09,rough:.1,skin:'glass',wallColor:'#A9C6DA',env:2,grav:.4,form:'sphere',turns:1.8,crumb:800,colors:['#FFFFFF','#8FE8FF','#B08CFF'],end:'stars'}),
 bars:T('縦の板になる',B,'縦長の板に分かれて浮き上がり、竜巻のように並んで回ります。',{cut:'bar',size:.07,thick:.35,rough:.05,grav:.0,float:.5,push:.8,order:'left',form:'tornado',tilt:4,turns:1.6,spin:.35,vline:.9,end:'rise'}),
 hex:T('六角形のタイル',B,'金属の六角形が、中央から外へめくれるように外れます。',{cut:'hex',size:.085,thick:.25,rough:.05,skin:'metal',env:1.6,wallColor:'#B9C4CC',order:'center',spread:1,grav:.0,float:.4,push:1.4,spin:.7,form:'torus',tilt:55,small:.8,end:'ring',crumb:600,colors:['#FFFFFF','#8FE0FF','#3A7BFF'],vline:0},.3),
 layer:T('横の層がずれる',B,'壁が横長の層に分かれ、右と左へ互い違いにずれていきます。',{cut:'layer',size:.075,thick:.6,rough:.15,slide:1.1,grav:.0,float:.15,push:.25,spin:.25,shake:0,order:'random',spread:.5,crackK:.1,form:'cylinder',tilt:12,lean:0,hline:.8,end:'wind'},.24),
 windows:T('窓が外れる',B,'窓が1枚ずつ、割れずにそのまま外れて飛び出します。',{cut:'window',size:.11,thick:.3,rough:.25,order:'random',spread:1,grav:.0,float:.6,push:1.5,spin:.5,small:.8,winGlow:1.1,form:'sphere',radius:.5,turns:1.8,end:'lines',after:.5,crackK:0,colors:['#FFF6E0','#FFC46B','#D97A2C']},.3),
 unwind:T('うず巻き順にはがれる',B,'中央から始まるうず巻きの順に、破片がめくれて飛びます。',{cut:'spiral',size:.07,order:'swirl',spread:1,grav:.0,float:.7,push:1.1,blast:.35,form:'disc',tilt:68,wide:1.4,radius:.5,turns:2.4,end:'dust',scat:.5,crackK:.6,colors:['#FFFFFF','#BFA8FF','#5C38D8']},.27),
 hole:T('ブラックホール',D,'光る輪をまとった黒い穴に、建物がすべて吸い込まれます。',{coreKind:'hole',form:'disc',tilt:68,turns:3.6,diff:1,radius:.56,wide:1.35,squeeze:.45,order:'edge',grav:.15,float:.5,end:'implode',core:1.6,lag:1.2,scat:.4,colors:['#FFF1D0','#FF9A3C','#C2331A'],vline:0,after:0},.68),
 nova:T('超新星',D,'極限まで縮んだ渦が、まぶしい光とともに一気にはじけます。',{form:'sphere',squeeze:.22,turns:4,acc:1,core:2,end:'burst',endK:1.5,melt:.75,tEnd:2.6,colors:['#FFFFFF','#8FC8FF','#7A5CFF']},.8),
 ember:T('燃え尽きる',D,'破片のふちが赤く焼け、火の粉になって舞い上がります。',{edgeK:2.2,core:.9,form:'tornado',tilt:8,radius:.45,turns:2.2,end:'rise',melt:.2,twinkle:.7,crackK:1.2,inColor:'#3B2A24',colors:['#FFE9B0','#FF7A1A','#C21A0A'],vline:0,after:0},.62),
 window:T('窓に還る',D,'渦から出た粒が、建物の窓と輪郭に集まって、光の線を描いて消えます。',{end:'lines',after:1,tEnd:4,count:110000,colors:['#FFFFFF','#9FE6FF','#2F7BFF']},.92),
 birth:T('渦から生まれる建物',D,'逆の流れ。光の粒が渦を巻き、破片になり、建物に組み上がります。',{flow:'rev',end:'stars',dur:12},.45),
 loop:T('消えて、また戻る',D,'崩れて粒になって消え、同じ場所にもう一度組み上がります。くり返し再生できます。',{flow:'both',dur:18,end:'dust',tHold:.8},.33),
 fireworks:T('花火になる',D,'渦が消えると、建物のあちこちで花火が順に開きます。',{end:'firework',tEnd:4.6,tSwirl:2.8,count:110000,psize:.9,power:1.3,melt:.35,colors:['#FFFFFF','#FFC861','#FF4E7A'],after:0,vline:0},.86),
 breeze:T('風に流される',D,'粒になった建物が、風に吹かれて横へ流れ去ります。',{end:'wind',tEnd:3.6,count:110000,form:'disc',tilt:64,radius:.5,wide:1.5,scat:.6,tint:.55,melt:.4,colors:['#FFFFFF','#E6D3B3','#A88A66']},.82),
 falls:T('光の滝',D,'砂時計の形で回った後、粒が滝のように流れ落ちて、床に広がります。',{form:'hourglass',tilt:8,lean:0,radius:.48,wide:1.6,turns:2.2,small:.62,end:'fall',tEnd:3.8,count:110000,colors:['#FFFFFF','#8FE4FF','#2A74E8'],core:.5,vline:.3},.82),
 shock:T('光の輪が広がる',D,'縮んだ渦から、3本の光の輪が建物の端まで広がります。',{end:'ring',squeeze:.3,turns:3.4,acc:1,core:1.6,tEnd:3.2,count:100000,melt:.6,colors:['#FFFFFF','#7FF3FF','#2F6BFF']},.8)
};
// 一覧の見本は、撮っておいた画像を使う（40種類を描くと、開いた直後に重くなるため）。並びは types の順、横8×縦5
const atlas=new THREE.TextureLoader().load(new URL('./looks.webp?v=1',import.meta.url).href,()=>api?.queueThumbs());atlas.colorSpace=THREE.SRGBColorSpace;atlas.keep=true;atlas.generateMipmaps=false;atlas.minFilter=THREE.LinearFilter;let api=null;
function still(c,s){
 const i=Math.max(0,Object.keys(types).indexOf(s.id)),{wall}=c,k=Math.min(1,wall.w/wall.h/(480/144)),g=new THREE.PlaneGeometry(wall.w,wall.h).translate(wall.cx,wall.cy,0),u=g.attributes.uv;
 for(let n=0;n<u.count;n++)u.setXY(n,(i%8+.5+(u.getX(n)-.5)*k*.99)/8,1-(Math.floor(i/8)+.5+(.5-u.getY(n))*.99)/5);
 const o=new THREE.Mesh(g,new THREE.MeshBasicMaterial({map:atlas}));o.visible=!!atlas.image;c.scene.add(o);return {update(){grade.e=0}};
}
// 読み込んだ1コマから始めるときは、崩れ始めるまで、仕上げ（にじみ・明るさ・彩度）を掛けずに元の色で出す。e=1で掛けない
const grade={e:0};
function hookGrade(r){
 if(r.vortex)return;r.vortex=true;const draw=r.render;
 r.render=(scene,cam)=>{const u=scene.children[0]?.material?.uniforms;if(grade.e>0&&u?.winCut&&u.expo){u.glow.value*=1-grade.e;u.expo.value=lerp(u.expo.value,1,grade.e);u.sat.value=lerp(u.sat.value,1,grade.e)}draw.call(r,scene,cam)};
}
const each=v=>v===0?'なし':v.toFixed(1),L={live:true};

runWork({no:'T-0067',slug:'FacadeVortex',title:'Facade Vortex 建物の崩壊と渦',types,typeTitle:'演出',colors:WHITE,colorLabel:'粒と光の色',media:{A:'壁に貼る映像',B:'後ろに見せる映像'},
 defaults:{persp:.75,eyeY:-.1,light:1.15,lightX:-.55,lightY:.7,amb:.08,shadow:.9,env:.45,winGlow:.3,glow:.75,dur:12,wallColor:'#E2DED6'},
 sections:[
  {title:'壁に貼った絵',when:s=>s.wall==='media',items:[
   C('still','始まりの見え方',{flat:'元の絵のまま',lit:'光を当てる'},'flat',{cols:2,note:'「元の絵のまま」では、崩れ始めるまで読み込んだ絵と同じ色で出るので、前の映像の最後の1コマからつなげられます。',...L}),
   R('keep','崩れた後も絵の色を保つ',0,1,.02,.45,f.off(f.pct,'光と影だけ'),{when:s=>s.still==='flat',...L}),
   C('dark','絵の真っ黒な所',{skip:'崩さない',keep:'壁として崩す'},'skip',{cols:2,note:'「崩さない」では、何も映っていない黒い所からは、かけらも粒も出しません。'}),
   R('dye','粒にも絵の色を使う',0,1,.02,.6,f.off(f.pct),L)]},
  {title:'流れと時間',items:[
   C('flow','流れ',{fwd:'崩れて消える',rev:'生まれて建つ',both:'消えて戻る'},'fwd',{cols:3,...L}),
   C('startBy','崩れ始める時刻',{ratio:'割合で決める',sec:'秒で決める'},'ratio',{cols:2,...L}),
   R('startAt','崩れ始めるまで',0,60,.01,2,v=>v.toFixed(2)+' 秒（'+Math.round(v*30)+'コマ）',{when:s=>s.startBy==='sec',note:'この時刻に、最初のかけらが動きます。残りの時間を②〜⑤で分けます。「生まれて建つ」では、建ち終わってから最後までの長さになります。',...L}),
   R('omen','ひびと震えの長さ',0,5,.05,.9,v=>v===0?'なし':'崩れる '+v.toFixed(2)+' 秒前から',L),
   N('場面の長さの割合です。合計が「1本の長さ」に収まるように配分します。'),
   R('tHold','① 元の建物',0,6,.1,.7,each,{when:s=>s.startBy!=='sec',...L}),R('tFall','② 崩れる',.3,8,.1,2.4,each,L),R('tGather','③ 中央に集まる',.3,8,.1,2.2,each,L),R('tSwirl','④ 渦を巻く',.3,10,.1,3.6,each,L),R('tEnd','⑤ 消える',.3,8,.1,2.6,each,L)]},
  {title:'渦',items:[
   C('form','渦の形',FORMS,'sphere',{cols:3,rnd:true,...L}),R('radius','大きさ',.1,1.2,.01,.46,v=>'壁の高さの '+f.pct(v),{rnd:[.34,.55],...L}),R('wide','横への広がり',.5,4,.05,1,f.x,L),C('fit','建物の幅に合わせる',{on:'はみ出さない',off:'そのまま'},'on',{cols:2,note:'「はみ出さない」では、幅のせまい建物で渦を自動で縮めます。',...L}),
   R('turns','回る回数',-10,10,.1,2.4,v=>(v<0?'逆に ':'')+Math.abs(v).toFixed(1)+' 回',{rnd:[1.5,4],...L}),R('acc','だんだん速く',0,1,.02,.7,f.off(f.pct),L),R('diff','内側ほど速く',0,1,.02,.6,f.off(f.pct),L),R('squeeze','最後に縮む大きさ',.05,1.5,.01,.62,f.pct,L),
   R('tilt','軸の傾き（前後）',-90,90,1,14,f.deg,{note:'90°で真上から見た形になります。',...L}),R('lean','軸の傾き（左右）',-90,90,1,-14,f.deg,L),R('prec','軸のゆれ',0,1,.02,.25,f.off(f.pct),L),
   R('cx','中心の左右',-1,1,.01,0,f.side,L),R('cy','中心の高さ',-1,1,.01,.02,f.tall,L),C('centers','渦の数',{1:'1つ',2:'2つ',3:'3つ',4:'4つ',5:'5つ'},1,{num:true,cols:3,...L})]},
  {title:'崩れ方',items:[
   C('cut','割れ方',CUTS,'shard',{cols:3,rnd:true}),R('size','かけらの大きさ',.025,.3,.005,.085,v=>'壁の高さの '+(v*100).toFixed(1)+'%',{rnd:[.05,.12]}),R('vary','大きさのばらつき',0,1,.02,.9,f.off(f.pct)),
   C('order','崩れる順番',ORDERS,'top',{cols:3,rnd:true,...L}),R('spread','順番のずれ',0,1,.02,.8,f.off(f.pct,'一度に'),L),
   R('grav','落ちる重さ',0,3,.05,.3,f.off(f.pct,'無重力'),L),R('push','手前に飛び出す',0,3,.05,.6,f.off(f.pct),L),R('blast','吹き飛ぶ勢い',0,3,.05,.15,f.off(f.pct),L),R('slide','横へずれる',0,3,.05,0,f.off(f.pct),L),R('bounceK','床でのはね返り',0,.8,.02,.35,f.off(f.pct),L),R('pile','下に積もる高さ',0,.6,.01,.16,v=>v===0?'なし':'壁の高さの '+f.pct(v),L),R('float','ただよい',0,2,.05,.3,f.off(f.pct),L),R('spin','かけらの回転',0,3,.05,1,f.off(f.pct),L)]},
  {title:'かけらの見た目',items:[
   C('skin','質感',{wall:'壁の絵柄のまま',glass:'ガラス・鏡',metal:'金属'},'wall',{cols:3}),R('thick','厚み',.03,2,.01,.55,f.pct),R('rough','割れ口のごつごつ',0,1,.02,.7,f.off(f.pct)),K('inColor','割れ口の色','#8E8A84',L),
   R('small','渦の中での大きさ',.1,1.5,.02,.72,f.pct,L),R('crumb','小石の数',0,8000,100,2200,v=>v+' 個'),R('crackK','ひびの光',0,3,.05,.25,f.off(f.pct),L),R('shake','崩れる前の震え',0,3,.05,.8,f.off(f.pct),L)]},
  {title:'粒になって消える',items:[
   C('end','消え方',ENDS,'stars',{cols:2,rnd:true,...L}),R('endK','はじける強さ',.1,3,.05,1,f.pct,{when:s=>s.end==='burst',...L}),R('melt','粒に変わる時期',0,1,.02,.45,v=>v<.34?'早め':v>.66?'遅め':'中ごろ',L),R('edgeK','溶けるふちの光',0,3,.05,1,f.off(f.pct),L),
   R('count','粒の数',0,200000,1000,70000,v=>v.toLocaleString()+' 個',{note:'多いほど細かく見えますが、重くなります。'}),R('psize','粒の大きさ',.2,4,.05,.8,f.pct,L),R('power','粒の明るさ',0,4,.05,1,f.pct,L),R('scat','粒の広がり',0,3,.05,1,f.off(f.pct),L),R('lag','尾を引く長さ',0,3,.05,1,f.off(f.pct),L),R('twinkle','またたき',0,1,.02,.4,f.off(f.pct),L),R('tint','壁の色を残す',0,1,.02,.12,f.off(f.pct),L),R('dust','崩れる時の土ぼこり',0,3,.05,.8,f.off(f.pct),L)]},
  {title:'光の演出',items:[
   C('coreKind','渦の中心',{glow:'光',hole:'黒い穴',none:'なし'},'glow',{cols:3,...L}),R('core','中心の光の強さ',0,4,.05,.8,f.off(f.pct),L),R('after','窓と輪郭の光',0,3,.05,0,f.off(f.pct),{note:'建物が崩れた後に、窓の形が光の線で残ります。',...L}),R('vline','縦に走る光',0,2,.05,0,f.off(f.pct),L),R('hline','横に走る光',0,2,.05,0,f.off(f.pct),L),
   C('behind','壁の後ろ',{black:'黒',media:'映像B'},'black',{cols:2,note:'「映像B」にすると、崩れた所から次の映像が見えます。',...L})]}
 ],
 setup(a){api=a;if(atlas.image)a.queueThumbs()},
 build(c,s){
  hookGrade(c.renderer);
  if(c.thumb)return still(c,s);
  const U=uniforms(),{wall,scene}=c,H=wall.h,sh=createShards(c,s,U),lines=linesOf(c),pt=createPoints(c,s,U,sh,lines),core=createCore(c,U),st=createStreaks(c,U),ln=createLines(c,U,lines),be=createBehind(c),E=new THREE.Euler,M4=new THREE.Matrix4,keys=o=>Object.keys(o);
  U.uH.value=H;U.uFloor.value=wall.y0;U.uBox.value.set(wall.cx,wall.cy,wall.w,wall.h);st.u.sd.value=s.seed%97;
  return {
   update(t,s){
    const dur=t.total/30,W=[s.tHold,s.tFall,s.tGather,s.tSwirl,s.tEnd],rest=W[1]+W[2]+W[3]+W[4],back=s.flow==='rev'||s.flow==='both'&&t.p>=.5,x=s.flow==='fwd'?t.p*t.total/Math.max(1,t.total-1):s.flow==='rev'?1-t.p*t.total/Math.max(1,t.total-1):t.p<.5?t.p*2:2-t.p*2,len=s.flow==='both'?dur/2:dur,p0=s.startBy==='sec'?Math.min(s.startAt*(s.flow==='both'?1:t.total/Math.max(1,t.total-1)),len*.9):len*W[0]/(W[0]+rest),k=(len-p0)/rest,P=[p0,p0+W[1]*k,p0+(W[1]+W[2])*k,len-W[4]*k],now=clamp(x)*len;
    U.uP.value.set(...P);U.uL.value=len;U.uT.value=now;U.uBack.value=back?1:0;const v={uGrav:s.grav*H*.8,uPush:s.push,uBlast:s.blast,uBnc:s.bounceK,uPile:s.pile*H,uFloat:s.float,uSpin:s.spin,uSpread:s.spread,uTurns:s.turns,uAcc:s.acc,uDiff:s.diff,uRad:s.radius*H,uWide:s.wide,uSqz:s.squeeze,uShake:s.shake,uLead:Math.max(.001,Math.min(s.omen,P[0]*.8+.02)),uMelt:s.melt,uSmall:s.small,uSlide:s.slide,uOrd:keys(ORDERS).indexOf(s.order),uCrack:s.crackK,uEdge:s.edgeK,uVH:t.rt.height,uPs:s.psize,uPw:s.power,uTint:s.wall==='media'&&c.wallTex?.media?Math.max(s.tint,s.dye):s.tint,uTwk:s.twinkle,uLag:s.lag,uScat:s.scat,uDust:s.dust,uFade:s.endK};for(const i in v)U[i].value=v[i];
    const FI=Math.max(0,keys(FORMS).indexOf(s.form)),EI=Math.max(0,keys(ENDS).indexOf(s.end));for(const m of [...sh.mats,pt.m])if(m.defines.FORM!==FI||m.defines.END!==undefined&&m.defines.END!==EI){m.defines.FORM=FI;if(m===pt.m)m.defines.END=EI;m.needsUpdate=true}
    const n=clamp(Math.round(s.centers),1,5);U.uNc.value=n;if(s.fit==='on'){const half=({disc:1.4,infinity:1.95,dragon:1.95,ripple:1.4,whirl:1.4,saturn:1.6,torus:1.35,helix:1.55,flower:1.25,star:1.2,heart:1.15,mobius:1.65})[s.form]||1.05,k=wall.w/2/n/(U.uRad.value*half*s.wide);if(k<1){const w=Math.max(Math.min(1,s.wide),s.wide*k);U.uWide.value=w;U.uRad.value*=s.wide*k/w}}for(let i=0;i<5;i++)U.uCs.value[i].set(wall.cx+(n>1?((i+.5)/n-.5)*wall.w:0)+s.cx*wall.w/2/n,wall.cy+s.cy*H/2);
    const g=Math.PI/180,q=s.prec*.35;E.set(s.tilt*g+Math.sin(now*.7)*q,0,s.lean*g+Math.cos(now*.55)*q,'ZXY');U.uTilt.value.setFromMatrix4(M4.makeRotationFromEuler(E));
    U.uIn.value.set(s.inColor);U.uC0.value.copy(c.ramp(0));U.uC1.value.copy(c.ramp(.5));U.uC2.value.copy(c.ramp(1));const map=sh.mat.map;if(map){map.updateMatrix();U.uMap.value=map;U.uMx.value.copy(map.matrix)}U.uWall.value.copy(sh.mat.color);
    const flat=s.wall==='media'&&s.still!=='lit'&&!!c.wallTex?.media,start=P[0]-U.uLead.value,early=now<start||flat&&now<.02;U.uFlat.value=flat?1:0;U.uKeep.value=s.keep;U.uVoid.value=flat&&s.dark==='skip'?1:0;U.uInv.value=grade.e=flat?1-smooth(Math.max(.02,start),P[0]+(P[1]-P[0])*.35+.05,now):0;sh.whole.visible=early&&!flat;sh.full.visible=early&&flat;sh.mesh.visible=!early&&now<P[3]+(P[3]-P[2])*.4+.1;pt.o.visible=!early;
    // 中心の光：集まるほど強く、消える瞬間にいちばん光る
    const end=clamp((now-P[3])/(len-P[3])),rise=smooth(P[1],P[2],now),flash={burst:3.2,implode:1.6,ring:2.6}[s.end]||.6,env=rise*(.35+.65*smooth(P[2],P[3],now))*(1-smooth(.0,s.end==='implode'?1:.55,end))+flash*Math.exp(-(((now-P[3]-(s.end==='implode'?(len-P[3])*.62:.06))/.22)**2)),kc=s.coreKind==='none'?0:s.core*env;U.uCore.value=kc;
    core.forEach((o,i)=>{o.o.visible=i<n&&kc>.002;if(!o.o.visible)return;const p=U.uCs.value[i],hole=s.coreKind==='hole'?smooth(P[1],P[2],now)*(1-smooth(.75,1,end)):0,z=U.uRad.value*(hole?1.5:1.9)*(1+.6*Math.min(1.5,Math.max(0,kc-1)));o.o.position.set(p.x,p.y,0);o.o.scale.set(z,z,1);o.u.k.value=kc;o.u.hole.value=hole>0?1:0;o.o.renderOrder=hole>0?5:3;o.u.r.value=.17*hole+.0001});
    const mid=smooth(P[0],lerp(P[0],P[1],.5),now)*(1-smooth(.1,.7,end));st.u.v.value=s.vline*mid;st.u.h.value=s.hline*Math.max(mid*.6,smooth(Math.max(P[0]*.2,P[0]-1.2),P[0],now)*(1-smooth(P[1],P[2],now)));st.o.visible=st.u.v.value+st.u.h.value>.001;
    ln.u.k.value=s.after*(.25*smooth(P[1],P[2],now)+.75*smooth(P[2],lerp(P[3],len,.4),now))*(1-smooth(.8,1,end))*.8;ln.o.visible=ln.u.k.value>.001;
    const tb=s.behind==='media'?c.clipTexture('B'):null;be.o.visible=!!tb&&!early;if(tb)c.fitClip(tb,'B');if(tb&&be.m.map!==tb){be.m.map=tb;be.m.needsUpdate=true}
   },
   dispose(){sh.dispose()}
  }}
});
