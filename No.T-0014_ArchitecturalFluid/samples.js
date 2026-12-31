// 見本の建物。洋館は全作品共通（No.0000_Home/studio/mansion.js）。ビルは、ここで Black・Line・Nothing と壁に貼る絵を描く
import {mansion,pictures} from '../No.0000_Home/studio/mansion.js?v=20261231-14';
// ビル：1920×1080。同じ大きさの窓が並ぶ
function tower(){
 const W=1920,H=1080,windows=[];for(let r=0;r<6;r++)for(let c=0;c<10;c++)windows.push({x:282+c*138,y:118+r*136,w:104,h:88,n:2});
 windows.push({x:282,y:942,w:380,h:98,n:5},{x:1248,y:942,w:380,h:98,n:5},{x:810,y:930,w:290,h:110,n:4});
 return pictures(W,H,{outline:[[240,1040],[240,70],[1680,70],[1680,1040]],windows,lines:g=>{g.beginPath();for(let r=0;r<=6;r++){const y=100+r*136-8;g.moveTo(240,y);g.lineTo(1680,y)}g.stroke()},bands:()=>{},tone:['#aab4bd','#77828c']});
}
export const SAMPLES={palace:['洋館（3840×1080）',mansion],tower:['ビル（1920×1080）',tower]};
