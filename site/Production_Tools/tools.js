// 制作支援ツールの一覧。ツールを足す時は、ここに1行足し、media/id.webp（映像の最初の1コマ。1600×678）と media/id.mp4（つなぎ目のない短い映像。1280×542）を置く。それだけで、一覧・分類・背景の光の色に反映される。
//   id     管理用の番号（画面には出さない）
//   group  GROUPS のどれか1つ。上の帯の分類になる
//   tags   検索で見つかるようにする言葉（画面には出さない）
//   v      画像と映像を差し替えた時に上げる番号（なければ画像3・映像2）
//   light  背景の霧の光の色（3色、なければ白）
//   loop   映像の長さ（秒）。7.73秒でない時だけ書く
//   （低電力モードのSafariは映像の自動再生を止めるので、代わりの動く画像 media/id-anim.webp も置く。映像を差し替えたら作り直す：ffmpeg -i media/id.mp4 -vf "fps=15,scale=960:-2:flags=lanczos" -c:v libwebp_anim -quality 45 -compression_level 5 -loop 0 media/id-anim.webp）
//   play   まん中の丸いボタンで触れる3Dに切り替える。そのモジュール（start(置き場所, 背景のcanvas, 映像の再生位置) を書き出し、描けてから中身を入れ替える）
export const GROUPS=['制作','現地調査','品質管理','現地運営'];
export const TOOLS=[
 {id:'P-0001',name:'Color Palette Manager',ja:'カラーパレットマネージャー',group:'制作',tags:['配色','画像入力','PNG書き出し','作品連携'],href:'./works/No.P-0001_ColorPaletteManager/',light:['#FF4B2B','#FFC145','#B0124A'],play:'./house3d.js?v=2',text:'作品全体で使う色を決めて、チームでそろえるためのツール。建物に当てた時の見え方を確かめ、配色をPNGで保存して共有する。そのPNGは、PC版とタブレット版の全作品で読み込める。'},
 {id:'P-0002',name:'Beat Analyzer',ja:'ビートアナライザー',group:'制作',tags:['音楽解析','BPM','JSX・CSV・JSON書き出し','作品連携'],href:'./works/No.P-0002_BeatAnalyzer/',light:['#1F6BFF','#17E5C4','#7A3CFF'],play:'./beat3d.js?v=3',text:'曲を入れると、拍や小節の頭、音が鳴った瞬間の時刻を自動で探すツール。建物の光り方と確認音で確かめて直し、作品制作に連携できる。'},
 {id:'P-0003',name:'Video Inspector',ja:'ビデオインスペクター',group:'品質管理',tags:['動画検査','納品','解像度','形式','ZIP','CSV書き出し','オフライン'],href:'./works/No.P-0003_VideoInspector/',light:['#2BFF9A','#E9FFF4','#FFB020'],play:'./inspect3d.js?v=1',text:'集まった動画が、決めた形式・解像度・長さどおりかを一度に確かめるツール。フォルダやZIPをそのまま入れると、直してもらう動画と理由が一覧で分かる。動画は端末の外へ送らず、ネットなしでも使える。'},
 {id:'P-0004',loop:580/30,v:4,name:'Storyboard Creator',ja:'ストーリーボードクリエイター',group:'制作',tags:['絵コンテ','台紙','Line画像','A4','印刷','PDF書き出し','小学生','学年別漢字'],href:'./works/No.P-0004_StoryboardCreator/',light:['#FF7A4D','#FFF1DC','#8A5CFF'],play:'./board3d.js?v=2',text:'建物の画像を1枚入れるだけで、手で描くための絵コンテの台紙を作るツール。A4の紙に建物の絵と記入欄が並び、必要な枚数をPDFにして印刷できる。小学生に配る時は、習った学年までの漢字だけで見出しを作る。'},
 {id:'P-0005',v:3,name:'Mapping Calibrator',ja:'マッピングキャリブレーター',group:'現地調査',tags:['現地調整','型合わせ','歪み補正','MadMapper','Line画像','テストパターン','PNG・MP4書き出し'],href:'./works/No.P-0005_MappingCalibrator/',light:['#2F6BFF','#FF3B30','#FFD400'],play:'./calib3d.js?v=3',text:'建物の線の画像を1枚入れると、現場での型合わせに使う素材を作るツール。窓・壁・枠などを見分けて種類ごとに塗り分けた画像と映像、歪みを見つけるための縞と球の映像を、元の画像と同じ大きさで書き出し、MadMapperで使える。'},
 {id:'P-0006',v:1,name:'Exhibition Queue Manager',ja:'展覧会の整理券システム',group:'現地運営',tags:['整理券','抽選','待ち時間','QRコード','着券','受付','展示会','学園祭','スマホ','タブレット'],href:'./works/No.P-0006_ExhibitionQueueManager/',light:['#FF4F9A','#FF9A3D','#5B7BFF'],play:'./queue3d.js?v=1',text:'展示の入場を、待ち時間の表示から整理券、抽選へと、混み方に合わせて切り替えるシステム。来場者は入口のQRコードを読むだけで券を受け取り、人数だけ花が咲く。スタッフはタブレットで券を読み取る。来場者とスタッフの両方の画面を、練習モードで試せる。'}
];
