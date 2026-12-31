// タブレット版・スマホ版の対応状況。管理用の番号（catalog.js の id）ごとに書く。書いていない作品は「準備中」になり、PC用の画面で開く。
//   ok … その端末用の操作画面がある（作品のURLに ?ui=tablet / ?ui=phone を付けて開く）
//   warn … 専用の画面はあるが、再生が重い。一覧に「動作しない可能性があります」と出し、警告画面をはさんで開く
//   no … 一覧に「動作しません」と出し、開けないようにする（今は該当なし）
// 例： export const phone={'T-0001':'ok','T-0060':'warn'};
// warn の目安：実機の測定（benchmark/）で平均が90%を下回った作品。
// ベンチマークを回した端末では、測った作品の表記はその結果が優先される（benchmark/store.js）。
// インタラクティブ作品（No.I-）は別の一覧に並び、タッチ版の画面はない。
const ok=Object.fromEntries(Array.from({length:67},(_,i)=>['T-'+String(i+1).padStart(4,'0'),'ok']));
// 実測（2026-12-30、振り直した後の番号）：No.T-0047はiPad Airで38%・iPhone 14 Proで37%、No.T-0022はiPhone 14 Proで85%。ほかは95%以上。
export const tablet={...ok,'T-0047':'warn'};
export const phone={...ok,'T-0022':'warn','T-0047':'warn'};
