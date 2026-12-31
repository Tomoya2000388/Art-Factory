# Home

- `index.html`・`entrance.js`・`entrance.css`：入口。上の段がスマートフォン／タブレット／PC、下の段が「制作支援ツール」「MathArt Lab」（`../MathArt_Lab/`）「インタラクティブ作品」。どれも同じ大きさにそろえる。下の段に入口（`class="low"`）を1つ足すと4つ並びになる。端末の判定はおすすめを示すだけで、どれも選べる。
- `looks/blueprint.js`：入口の背景。設計図から洋館が建ち上がり、全作品を順に投影する。動きを減らす設定では静止画1枚、描けない時は `posters/` の画像になる。図面は黒（`index.html` の `body` の `data-tone="black"`、画像は `posters/blueprint-black*.webp`）。この指定を外すと、以前の青い図面になる。
- `phone/`・`tablet/`・`desktop/`：端末ごとの作品選択画面。中身は同じ `select.js`・`select.css`・`flow.js` で、端末は `body` の `data-device` で決まる。「すべて」から始まり、カテゴリーごとの画面は左に大きな映像、右に説明（最初に見せる作品は `select.js` の `FACE`）、下に作品のタイル。見えている作品だけ `clips/` の動画を再生する。背景の粒は不透明度30％で、スクロール中は止める。制作画面の「作品一覧へ戻る」はここへ戻るので、URLを変えない。
- `interactive/`：インタラクティブ作品（`I-`）の選択画面。中身は上と同じで、`body` の `data-kind="interactive"` で作品を分ける。
- `catalog.js`：`id` は管理用の番号（`T-` 制作ツール、`I-` インタラクティブ）、`no` は画面に出す番号。画像・動画のファイル名、`devices.js` は `id` を使う。作品カタログ。作品の名前・説明・カテゴリー・タグ・リンクの唯一の管理元。`name`（英語名）と `ja`（日本語名）は両方必ず書く。良い和訳がなければカタカナにする（例：Phyllotaxis＝フィロタキシス）。作品を足す時はここに1行足し、読み込む側（`select.js`・`looks/blueprint.js`・`benchmark/benchmark.js`）の `catalog.js?v=` を3か所そろえて上げる。
- `devices.js`：タブレット版・スマホ版で動く作品、動かない作品の一覧。`ok` は `?ui=tablet`／`?ui=phone` を付けて専用の画面で開く。`warn` は「動作しない可能性があります」と出て、警告画面をはさんで専用の画面を開く。`no` は「動作しません」と出て開けない（今は該当なし）。書いていない作品はPC用の画面で開く。
- `benchmark/`：入口の右上のアイコン（`icon.svg`、制作者の絵から角丸の枠だけ外したもの。枠は `entrance.css` でほかのボタンとそろえる。描き直さない）から開く。この端末で作品がどれくらい動くかを測る画面。`?ui=phone`／`tablet`／`desktop` で画面の種類を選ぶ。結果は端末のブラウザの中（localStorage）に種類ごとに保存し、`select.js` の `mark()` が一覧の表記と確認画面に使う。測った作品は `devices.js` の `warn` より結果を優先する。区分は `store.js`：90%以上＝表記なし、80%以上＝「動作が重い場合があります」（表記だけ）、70%以上＝「動作しない場合があります」、70%未満と測定中に落ちた作品＝「アプリが落ちる場合があります」（どちらも確認画面つき）。作品側の測定は `studio/bench.js`、起動は `studio/touch-boot.js`（直したら `M` を上げ、全作品の `touch-boot.js?v=` も上げる）。重い作品を足したら `benchmark.js` の `HEAVY` にも足す。
- `thumbs/id.webp`：作品の実際の画面から撮った静止画（640×360）。
- `clips/id.mp4`：作品の動きの見本（640×360、音なし、約5秒）。ない作品は静止画のままになる。
- `stills/id.webp`：共通の「洋館」（`studio/mansion.js`、3840×1080）の形に合わせて作った静止画。入口の建物へ、ずらさずそのまま投影する。ない作品は入口では飛ばす。洋館の寸法を変えたら全部撮り直す。
- `logo/`：ロゴ。`horizontal.svg`（横長）と `mark.svg`（マークだけ、スマホの作品選択画面用）は制作者が作った元データなので描き直さない。`favicon.svg`・`favicon-48.png`・`touch-icon.png` は、明るいタブでも見えるようにマークへ暗い下地を敷き、線を太くしたタブ・ホーム画面用。制作画面では `studio/suite.js` が左上のロゴとタブのアイコンを入れる。
- `studio/`：制作ツールの共通部品。
- `support/`：「制作支援ツール」（`P-`）の画面。1つのツールが1段で、映像と説明が左右交互に並ぶ。ツールを足す時は `tools.js` に1行足し、`media/id.webp`（1600×678）と `media/id.mp4`（つなぎ目のない短い映像）を置く（書き方は `tools.js` の先頭）。`rows.js` と `rows.css` が画面、`dust.js` は背景に漂うホコリ、`building.js` は No.P-0001 の触れる洋館。`inspect3d.js` は No.P-0003 の触れる3D。`calib3d.js` は No.P-0005 の触れる3D（色分けの絵は `media/P-0005-areas.webp`）。`kit/` は制作支援ツールの標準UI（各ツールが読み込む）。`#P-0001` を付けたURLでそのツールの段まで進む。背景は `looks/beam.js`（霧の中の光、入口9案の案9）で、見えているツールの色に染まり、説明の後ろに少し透ける。動かす仕組みは入口と同じ `entrance.js`（`body` の `data-look` で選ぶ）。 「触ってみる」は `house3d.js`（配色が広がる洋館。3Dを描けない時は `building.js`）と `beat3d.js`（押した所から波が広がる。音は出さない）で、紹介映像と同じ絵をその場で描く。
- `next/`・`trial/`・`support-trial/`・`support/next/`：試作の時のURLからの転送だけ。
