// タブレット版・スマホ版の対応状況。作品番号ごとに書く。書いていない作品は「準備中」になり、PC用の画面で開く。
//   ok … その端末用の操作画面がある（作品のURLに ?ui=tablet / ?ui=phone を付けて開く）
//   no … 一覧に「動作しません」と出し、開けないようにする
// 例： export const phone={'0001':'ok','0061':'no'};
// No.0002は体験型で、タッチ版の画面がない。
const ok=Object.fromEntries(Array.from({length:67},(_,i)=>String(i+1).padStart(4,'0')).filter(no=>no!=='0002').map(no=>[no,'ok']));
// 実測（2026-12-30）：No.0048だけ、iPad Airで38%・iPhone 14 Proで37%。ほかは85%以上。
export const tablet={...ok,'0048':'no'};
export const phone={...ok,'0048':'no'};
