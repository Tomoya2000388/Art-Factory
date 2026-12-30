// 領域ごとの押し出し量。時刻pは1周を0〜1で表し、どの動きも p=0 と p=1 で同じ形になる（継ぎ目なくくり返せる）
import {rnd} from './building.js?v=20261231-11';
const TAU=Math.PI*2,clamp=v=>Math.min(1,Math.max(0,v)),smooth=v=>{v=clamp(v);return v*v*(3-2*v)},fract=v=>v-Math.floor(v);
const soft=(v,k)=>k>0?Math.sign(v)*Math.pow(Math.abs(v),1-k*.75):v; // 角ばらせる（止まっている時間を長くする）
export const MOTIONS={
 wave:'波が通る',pulse:'順に飛び出す',build:'せり上がって戻る',breathe:'ばらばらに呼吸',check:'交互に出入り',stairs:'階段状の奥行き',beat:'拍で打ち出す',jump:'拍で並びが変わる',ripple:'波紋',still:'止める'
};
// k=順番(0〜1)、i=番号。返り値は-1〜1
export function amount(S,k,i,p){
 const n=S.repeat,lag=S.stagger;
 switch(S.motion){
  case 'wave':return soft(Math.sin(TAU*(n*p-k*lag*2)),S.hard);
  case 'pulse':{const u=fract(n*p-k*lag*.8),w=.62-S.hard*.2;return u<w?smooth(u/(w*.35))*(1-smooth((u-w*.55)/(w*.45))):0}
  case 'build':{const a=.32,x=p*n%1,s=(1-lag*.75);const up=smooth((x/a-k*(1-s))/s),down=smooth(((x-.62)/a-k*(1-s))/s);return up*(1-down)}
  case 'breathe':{const a=rnd(i+1,S.seed),c=1+Math.floor(rnd(i+501,S.seed)*2);return soft(.72*Math.sin(TAU*(n*c*p+a))+.28*Math.sin(TAU*(n*(c+1)*p+a*3.7)),S.hard*.6)}
  case 'check':return soft(Math.sin(TAU*n*p),S.hard)*(k>.5?-1:1);
  case 'stairs':{const steps=6,v=fract(k*lag+n*p),t=v*2,u=t<1?t:2-t,q=u*steps,f=Math.floor(q);return (f+smooth((q-f-.5*S.hard)/(1-.5*S.hard)))/steps*2-1}
  case 'beat':{const c=Math.max(1,Math.round(n*4)),x=p*c,j=Math.floor(x)%c,u=x-Math.floor(x),hit=rnd(i*31+j*7+3,S.seed)<.3+.5*(1-lag);return hit?smooth(u/.08)*Math.pow(1-u,1.5+S.hard*3):0}
  case 'jump':{const c=Math.max(2,Math.round(n*4)),x=p*c,j=Math.floor(x)%c,u=x-Math.floor(x),a=rnd(i*31+j*7+3,S.seed)*2-1,b=rnd(i*31+(j+1)%c*7+3,S.seed)*2-1,s=smooth((u-k*lag*.45)/(.5-S.hard*.32));return a+(b-a)*s}
  case 'ripple':{const c=Math.max(1,n),x=fract(p*c),d=x*(1.6+lag)-k*(.6+lag);return d>0?Math.sin(d*TAU*1.6)*Math.exp(-d*(3.2-S.hard*1.5))*smooth(d*9)*smooth((1-x)*6)*1.5:0}
  default:return 1;
 }
}
