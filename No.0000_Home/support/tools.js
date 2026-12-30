// 制作支援ツールの一覧。ツールを足す時は、ここに1行足し、media/id.webp（1600×678）と media/id.mp4（同じ構図で、つなぎ目のない短い映像。1280×542）を置く。それだけで、一覧・分類・背景の光の色に反映される。
//   id     管理用の番号（画面には「No.0001」のように出す）
//   group  GROUPS のどれか1つ。使っている分類が2つ以上になると、絞り込みのボタンが出る
//   light  背景の霧の光の色（3色、なければ白）
//   play   まん中の丸いボタンで触れる仕掛けに切り替える時だけ、そのモジュール（start(置き場所, 背景のcanvas) を書き出す）
//   sound  映像に音が入っている時は true。まん中の丸いボタンで音が出る
export const GROUPS=['制作','現地調査','品質管理'];
export const TOOLS=[
 {id:'P-0001',name:'Color Palette Manager',ja:'カラーパレットマネージャー',group:'制作',href:'../../No.P-0001_ColorPaletteManager/',light:['#FF4B2B','#FFC145','#B0124A'],play:'./building.js?v=1',text:'作品全体で使う色を決めて、チームでそろえるためのツール。建物に当てた時の見え方を確かめ、配色をPNGで保存して共有する。そのPNGは、PC版とタブレット版の全作品で読み込める。'},
 {id:'P-0002',name:'Beat Analyzer',ja:'ビートアナライザー',group:'制作',href:'../../No.P-0002_BeatAnalyzer/',light:['#1F6BFF','#17E5C4','#7A3CFF'],sound:true,text:'曲を入れると、拍や小節の頭、音が鳴った瞬間の時刻を自動で探すツール。建物の光り方と確認音で確かめて直し、After Effectsのマーカーや時刻の表として書き出す。'}
];
