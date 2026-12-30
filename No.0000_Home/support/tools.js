// 制作支援ツールの一覧。ツールを足す時は、ここに1行足し、images/id.webp（1600×678）を置く。それだけで、一覧・分類・大画面・背景の光の色に反映される。
//   id     管理用の番号（画面には「No.0001」のように出す）
//   group  GROUPS のどれか1つ。使っている分類が2つ以上になると、絞り込みのボタンが出る
//   state  試作版などの短い表示（なければ書かない）
//   light  背景の霧の光の色（3色、なければ白）
//   play   大画面を触れる仕掛けにする時だけ、そのモジュール（start(置き場所, 背景のcanvas) が片付ける関数を返す）。なければ、画像の上をなぞった所だけが照らされる
export const GROUPS=['制作','現地調査','品質管理'];
export const TOOLS=[
 {id:'P-0001',name:'Color Palette Manager',ja:'カラーパレットマネージャー',group:'制作',href:'../../No.P-0001_ColorPaletteManager/',light:['#FF4B2B','#FFC145','#B0124A'],play:'./building.js?v=1',text:'作品全体で使う色を決めて、チームでそろえるためのツール。建物に当てた時の見え方を確かめ、配色をPNGで保存して共有する。そのPNGは、PC版とタブレット版の全作品で読み込める。'},
 {id:'P-0002',name:'Beat Analyzer',ja:'ビートアナライザー',group:'制作',state:'試作版',href:'../../No.P-0002_BeatAnalyzer/',light:['#1F6BFF','#17E5C4','#7A3CFF'],text:'曲を入れると、拍や小節の頭、音が鳴った瞬間の時刻を自動で探すツール。建物の光り方と確認音で確かめて直し、After Effectsのマーカーや時刻の表として書き出す。'}
];
