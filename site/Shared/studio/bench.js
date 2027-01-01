// ベンチマーク（../benchmark/）から開かれた作品で、再生の速さを測る。touch-boot.js が ?bench の時だけ読む。PC・タブレット・スマホ共通。
const FPS=30,sleep=ms=>new Promise(r=>setTimeout(r,ms)),B=window.__bench,d=document;
const bar=d.createElement('div'),text=d.createElement('span'),stop=d.createElement('button');
bar.style.cssText='position:fixed;z-index:2147483647;left:50%;bottom:calc(16px + env(safe-area-inset-bottom));transform:translateX(-50%);display:flex;align-items:center;gap:16px;padding:6px 6px 6px 18px;background:#050608;color:#f5f4f0;border:1px solid rgba(245,244,240,.5);font:15px/1.4 system-ui,-apple-system,"Hiragino Sans","Yu Gothic UI",sans-serif;white-space:nowrap';
stop.style.cssText='min-height:44px;padding:0 18px;border:1px solid rgba(245,244,240,.5);border-radius:0;background:none;color:inherit;font:inherit;font-weight:700;cursor:pointer';
stop.type='button';stop.textContent='中断';stop.onclick=()=>B.quit();bar.append(text,stop);d.documentElement.append(bar); // タッチ版は body の直下を隠すので、その外に置く
const say=t=>{text.textContent=`${B.index+1} / ${B.total}　${t}`};say('準備中');
async function run(){
 while(!(window.__studio?.kf&&window.__studio.transport)||d.documentElement.classList.contains('tc-wait'))await sleep(100);
 const S=window.__studio,{kf,transport}=S,failed=()=>S.failed||['v2-error','error'].some(id=>{const e=d.getElementById(id);return e&&!e.hidden});
 // No.T-0003だけは restart を持たない（PC版の時）
 const restart=()=>{if(S.restart)return S.restart();transport.stop();void transport.seek(kf.range[0]).then(ok=>{if(ok)void transport.play()})};
 try{await navigator.wakeLock?.request('screen')}catch{}
 await sleep(1500);
 for(let again=0;;again++){
  while(d.hidden)await sleep(300);
  if(failed())return B.finish({fail:'draw'});
  say('測定中');restart();
  for(let i=0;i<100&&!(transport.playing&&!transport.busy&&transport.frame>1);i++)await sleep(100);
  await sleep(800);
  // 先頭へ戻る時の計算し直しは数えず、進んだコマ数だけを実時間と比べる
  let f=transport.frame,t=performance.now(),frames=0,ms=0,hid=false;const parts=[];
  for(let i=0;i<50;i++){await sleep(100);const g=transport.frame,n=performance.now();if(d.hidden)hid=true;if(g>=f){frames+=g-f;ms+=n-t;if(ms-(parts.at(-1)?.ms||0)>1000)parts.push({ms,frames})}f=g;t=n}
  if(hid&&again<5)continue;
  if(failed())return B.finish({fail:'draw'});
  if(!ms||!frames)return B.finish({fail:'stuck'});
  const pct=x=>Math.min(100,Math.round(x*100)),avg=pct(frames/(ms/1000*FPS)),low=pct(Math.min(...parts.map((p,i)=>(p.frames-(parts[i-1]?.frames||0))/((p.ms-(parts[i-1]?.ms||0))/1000*FPS)),avg/100));
  return B.finish({avg,low});
 }
}
void run();
