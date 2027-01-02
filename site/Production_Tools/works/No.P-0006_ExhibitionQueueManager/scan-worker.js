// QRコードの読み取り（jsQR）。画面が止まらないように、別の場所で動かす
importScripts('./jsqr.js');
onmessage=({data:{id,pixels,w,h}})=>{const r=jsQR(new Uint8ClampedArray(pixels),w,h,{inversionAttempts:'dontInvert'});postMessage({id,text:r?.data||null})};
