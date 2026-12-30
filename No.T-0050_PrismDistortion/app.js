import {createTool,fmt} from './kit.js?v=20261231-11';
import {createEngine} from './engine.js?v=20261231-11';
const F=(...a)=>s=>a.includes(s.form),X=(...a)=>s=>!a.includes(s.form),SH=F('shatter');
const seek=(v,t)=>new Promise(r=>{if(Math.abs(v.currentTime-t)<.004&&v.readyState>=2)return r();const done=()=>{clearTimeout(k);v.removeEventListener('seeked',done);r()},k=setTimeout(done,4000);v.addEventListener('seeked',done);v.currentTime=t});
createTool({
 no:'T-0050',name:'Prism Distortion',file:'PrismDistortion',engine:createEngine,rates:{srcSpd:'rate',turn:'rate',wob:'rate',vSpeed:'rate'},shape:true,building:true,sec:10,pulse:'屈折の反応',dropSlot:'src',
 unload:{src(api,set){if(api.video){api.video.pause();URL.revokeObjectURL(api.video.src);api.video=null}if(api.state.src==='media')set({src:'flow'})}},
 loaders:{src:async(file,api,set)=>{
  const url=URL.createObjectURL(file);if(api.video){api.video.pause();URL.revokeObjectURL(api.video.src);api.video=null}
  if(file.type.startsWith('video')||/\.(mp4|mov|webm|m4v)$/i.test(file.name)){const v=document.createElement('video');v.muted=true;v.playsInline=true;v.preload='auto';v.src=url;await new Promise((r,j)=>{v.onloadeddata=r;v.onerror=()=>j(Object.assign(Error(),{jp:'この動画は、このブラウザで再生できない形式です。MP4（H.264）でお試しください。'}));setTimeout(()=>j(Object.assign(Error(),{jp:'動画の読み込みに時間がかかりすぎました。'})),20000)});api.video=v}
  else{const im=new Image();im.src=url;try{await im.decode()}catch{throw Object.assign(Error(),{jp:'この画像を開けませんでした。'})}const k=Math.min(1,4096/Math.max(im.naturalWidth,im.naturalHeight)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(im.naturalWidth*k));c.height=Math.max(1,Math.round(im.naturalHeight*k));c.getContext('2d').drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(url);api.images.src=c}
  set({src:'media'})}},
 prepare:async(frame,api,s)=>{const v=api.video;if(v&&s.src==='media')await seek(v,Math.min(Math.max(0,v.duration-.05),((frame/30*s.vSpeed)%(v.duration||1))+.001))},
 defaults:{form:'facet',src:'flow',fit:'cover',vSpeed:1,zoom:1,pan:0,dens:3,srcSpd:1,scale:1,tilt:1,round:.15,turn:1,wob:0,angle:0,edge:1,double:.6,orbit:1,ior:1.5,disp:.8,spec:14,depth:.55,frost:0,refl:1,tint:'#CFEFFF',tintK:.25,lineK:.35,amtAnim:'stay',behind:true,wallTo:'window',
  points:[[960,540]],count:180,focus:.7,crackType:'radial',glassT:.03,stick:'image',play:'once',at:.25,crackT:.5,slow:1,fly:'fall',burst:1,grav:1,spinK:1.6,toward:1,delay:.8,
  shapeSrc:'text',text:'PRISM',colors:['#FF3D7F','#FFB02E','#2EE6C8','#3C5BFF'],glow:.25},
 looks:{
  facet:['多面ガラス',{}],
  beam:['虹に分かれる光',{src:'beam',form:'facet',disp:1.7,spec:24,depth:.9,scale:.7,dens:2,tilt:.8,lineK:.25,tintK:0,glow:.5},['#FFFFFF','#FF5A5A','#5A7BFF']],
  rib:['リブガラス',{form:'rib',scale:1.6,round:1,wob:1,depth:.5,disp:.6,double:0,lineK:.15}],
  shatter:['割れて落ちる',{form:'shatter',glow:0,sec:5,at:.25,count:220,disp:.6,double:0}],
  burst:['手前へ砕け散る',{form:'shatter',sec:5,fly:'burst',at:.2,burst:1.4,toward:2.2,grav:.4,count:260,crackT:.3,src:'bars',colors:['#F5F7FF','#111318','#FF3A5C']},['#F5F7FF','#FF3A5C']],
  build:['破片が集まって文字に',{form:'shatter',src:'text',play:'build',fly:'burst',at:.3,sec:6,crackT:0,burst:1.6,toward:1.5,grav:0,count:320,crackType:'even',focus:.2,spinK:2.4,behind:false}],
  hex:['六角プリズム',{form:'hex',scale:1.1,round:0,depth:.6,disp:1,double:0,amtAnim:'sweep'}],
  gem:['宝石ごし',{form:'gem',turn:1,scale:1.05,depth:.9,disp:1.4,spec:18,round:0,src:'flow',dens:2,sec:12,behind:false}],
  ball:['水晶玉',{form:'ball',points:[[620,560],[1340,480]],round:1,depth:.3,disp:.8,tilt:.8,src:'bars',dens:3}],
  text:['ガラスの文字',{form:'shape',round:1,edge:.9,depth:.5,disp:1.2,tilt:1.2,src:'flow'}],
  wall:['建物の窓がプリズムに',{form:'wall',wallTo:'window',round:0,edge:2.4,depth:.8,disp:1.6,clip:'inside',tilt:1,src:'flow',behind:true},null,true],
  mosaic:['角ガラスのモザイク',{form:'grid',scale:1.5,round:.6,depth:.45,disp:.7,double:0,amtAnim:'inout'}]
 },
 colors:[{t:'palette',k:'colors',l:'見本の映像の色',max:6,show:s=>s.src!=='media'&&s.src!=='beam'},{t:'color',k:'tint',l:'ガラスの色'},{t:'range',k:'tintK',l:'ガラスの色の濃さ',min:0,max:1,step:.05,f:fmt.or0(fmt.pct)}],
 themes:[['ネオン',{colors:['#FF3D7F','#FFB02E','#2EE6C8','#3C5BFF']}],['夕焼け',{colors:['#FF5A36','#FFC24A','#8A2BFF']}],['海',{colors:['#0A2E6E','#12A5C9','#E6FBFF']}],['森',{colors:['#0F5C3A','#A4E05A','#FFF7C2']}],['桃と紫',{colors:['#FF9DBB','#7B5CFF','#FFE3EC']}],['白黒',{colors:['#F5F7FF','#111318']}],['金',{colors:['#5A3305','#FFC64A','#FFF6D8']}]],
 groups:[
  {title:'ガラスを通して見る映像',items:[
   {t:'files',slots:[['src','画像・動画を選ぶ']],accept:'image/*,video/*'},
   {t:'choice',k:'src',l:'映像',o:{media:'画像・動画',flow:'流れる色',bars:'しま',grid:'格子',beam:'光の線',text:'文字・ロゴ'},cols:3},
   {t:'choice',k:'fit',l:'画像の合わせ方',o:{cover:'画面いっぱい',contain:'全体を入れる',stretch:'引きのばす'},show:s=>s.src==='media'},{t:'range',k:'vSpeed',l:'動画の速さ',min:.1,max:3,step:.05,f:fmt.x,show:s=>s.src==='media'},{t:'range',k:'pan',l:'画像をゆらす',min:0,max:3,step:.05,f:fmt.or0(fmt.f2),show:s=>s.src==='media'},
   {t:'text',k:'text',l:'文字（／で改行）',shape:1,show:s=>s.src==='text'||s.form==='shape'},{t:'files',slots:[['logo','ロゴ・シルエット画像']],show:s=>s.src==='text'||s.form==='shape'},
   {t:'range',k:'dens',l:'模様の細かさ',min:.5,max:12,step:.5,f:fmt.f1,show:s=>s.src!=='media'},{t:'range',k:'srcSpd',l:'映像の動き（1周あたり）',min:0,max:6,step:1,f:fmt.or0(v=>v+' 回','止まる'),show:s=>s.src!=='media'},{t:'range',k:'zoom',l:'映像の拡大',min:.3,max:3,step:.02,f:fmt.x}]},
  {title:'ガラスの形',items:[
   {t:'choice',k:'form',l:'形',o:{facet:'多面',rib:'リブ',grid:'角',hex:'六角',gem:'宝石',ball:'水晶玉',wave:'ゆがみ',shape:'文字・ロゴ',wall:'建物',shatter:'割れる'},cols:4,pick:v=>v==='wall'?{clip:'inside'}:{}},
   {t:'choice',k:'wallTo',l:'ガラスにする所',o:{window:'窓',wall:'壁'},cols:2,show:F('wall')},
   {t:'points',k:'points',l:'玉の位置・割れる点',max:12,show:F('ball','shatter')},{t:'range',k:'orbit',l:'玉の動く幅',min:0,max:3,step:.05,f:fmt.or0(fmt.f2),show:F('ball')},
   {t:'range',k:'scale',l:'細かさ',min:.2,max:5,step:.05,f:fmt.x,show:X('shape','wall','shatter')},{t:'range',k:'tilt',l:'面の傾き',min:0,max:3,step:.02,f:fmt.f2},{t:'range',k:'round',l:'面の丸み',min:0,max:1,step:.02,f:fmt.pct,show:X('shatter','wave','gem')},{t:'range',k:'angle',l:'角度',min:-90,max:90,step:1,f:fmt.deg,show:F('facet','rib','grid','hex','gem','wave')},{t:'range',k:'edge',l:'縁の面取り',min:0,max:4,step:.05,f:fmt.f2,show:F('shape','wall','shatter')},
   {t:'range',k:'turn',l:'面の回転（1周あたり）',min:-4,max:4,step:1,f:fmt.or0(v=>v+' 回'),show:F('facet','gem')},{t:'range',k:'wob',l:'ガラスの移動（1周あたり）',min:-6,max:6,step:1,f:fmt.or0(String,'止まる'),show:F('facet','rib','grid','hex','wave')},{t:'range',k:'double',l:'2枚目のガラス',min:0,max:1.5,step:.05,f:fmt.or0(fmt.pct),show:F('facet','rib','grid','hex','wave')},
   {t:'choice',k:'amtAnim',l:'屈折の出方',o:{stay:'ずっと',inout:'出て消える',breathe:'息をする',sweep:'横切る'},cols:4,show:X('shatter')},
   {t:'toggle',k:'behind',l:'ガラスのない所にも映像を出す',show:F('gem','ball','shape','wall','shatter')}]},
  {title:'割れ方',items:[
   {t:'choice',k:'stick',l:'割れるもの',o:{image:'映像ごと割れる',glass:'映像の手前のガラス'},cols:2,show:SH},{t:'choice',k:'play',l:'流れ',o:{once:'割れる',build:'組み上がる',loop:'割れて戻る'},show:SH},{t:'choice',k:'fly',l:'破片の動き',o:{fall:'落ちる',burst:'飛び散る',float:'ただよう'},show:SH},{t:'choice',k:'crackType',l:'割れ目',o:{radial:'放射',even:'まんべんなく',blocks:'四角',long:'たて長'},cols:4,show:SH},
   {t:'range',k:'count',l:'破片の数',min:10,max:900,step:10,f:String,show:SH},{t:'range',k:'focus',l:'割れる点への集まり',min:0,max:1,step:.05,f:fmt.pct,show:SH},{t:'range',k:'at',l:'割れる時',min:0,max:.95,step:.01,f:fmt.pct,show:SH},{t:'range',k:'crackT',l:'ひびが走る時間',min:0,max:4,step:.05,f:fmt.or0(v=>v.toFixed(2)+' 秒'),show:SH},{t:'range',k:'slow',l:'時間の速さ',min:.05,max:3,step:.05,f:fmt.x,show:SH},{t:'range',k:'delay',l:'広がりの遅れ',min:0,max:4,step:.05,f:fmt.f2,show:SH},
   {t:'range',k:'burst',l:'飛ぶ勢い',min:0,max:5,step:.05,f:fmt.f2,show:SH},{t:'range',k:'toward',l:'手前へ飛ぶ強さ',min:-3,max:4,step:.05,f:fmt.f2,show:SH},{t:'range',k:'grav',l:'重力',min:-1,max:4,step:.05,f:fmt.f2,show:SH},{t:'range',k:'spinK',l:'破片の回転',min:0,max:8,step:.1,f:fmt.f1,show:SH},{t:'range',k:'glassT',l:'ガラスの厚み',min:.004,max:.2,step:.002,f:fmt.f3,show:SH},{t:'note',x:'「ガラスの形」で「割れる」を選ぶと、設定が出ます。',show:X('shatter')}]},
  {title:'屈折と光',items:[
   {t:'range',k:'depth',l:'屈折の大きさ',min:0,max:3,step:.02,f:fmt.f2},{t:'range',k:'ior',l:'屈折率',min:1,max:2.6,step:.01,f:fmt.f2},{t:'range',k:'disp',l:'虹のにじみ（分光・色収差）',min:0,max:4,step:.05,f:fmt.or0(fmt.f2)},{t:'range',k:'spec',l:'分ける色の数（重さ）',min:3,max:24,step:1,f:String,fix:1,show:s=>s.disp>0},{t:'range',k:'frost',l:'すりガラス',min:0,max:2,step:.02,f:fmt.or0(fmt.pct)},
   {t:'range',k:'refl',l:'表面の映りこみ',min:0,max:3,step:.05,f:fmt.or0(fmt.f2)},{t:'range',k:'lineK',l:'縁・ひびの光',min:0,max:3,step:.05,f:fmt.or0(fmt.f2)}]}]
});
