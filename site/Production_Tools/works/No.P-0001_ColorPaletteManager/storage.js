// ブラウザ内への保存。localStorageに触るのはこのファイルだけ。
import {wrap,parse} from './model.js?v=7';
const KEY='artfactory:p0001:state:v1';
let known=null; // このタブが最後に読み書きした中身。違っていたら別のタブが書いている
// 戻り値：{palettes} / {broken:元の文字列} / {unavailable:true}
export function load(){
 let raw;try{raw=localStorage.getItem(KEY)}catch{return {palettes:[],unavailable:true}}
 known=raw;if(raw===null)return {palettes:[]};
 try{return {palettes:parse(raw)}}catch{return {palettes:[],broken:raw}}
}
// 'saved' / 'conflict' / 'failed'
export function save(palettes,force=false){
 try{
  if(!force&&localStorage.getItem(KEY)!==known)return 'conflict';
  const text=JSON.stringify(wrap(palettes));localStorage.setItem(KEY,text);known=text;return 'saved';
 }catch{return 'failed'}
}
export const onOtherTab=f=>addEventListener('storage',e=>{if((e.key===KEY||e.key===null)&&localStorage.getItem(KEY)!==known)f()});
