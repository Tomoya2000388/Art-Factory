# No.P-0001 Color Palette Manager カラーパレットマネージャー（試作版）

制作中の配色を作り、コードのコピー・PNG・JSONでほかのソフトへ渡す制作支援ツール。画面はこのツール独自で、Studioの共通UIは使わない。

## 今できること
- 色の追加（コード入力、まとめて貼り付け、画像、ほかのパレット、対応ブラウザでは画面から拾う）、編集、並べ替え、用途、控えの色
- パレットの名前とメモ、色ごとの名前とメモ（配色表PNGにも入る）
- 見本の建物「洋館」と、面・線・点での見え方
- 色数の上限、黒を数えるか、禁止色の警告
- 画像からの色の取り出し、線形グラデーション
- PNG（配色表／色だけ）、JSONの保存と読み込み、自動保存、元に戻す
- 作品の中で保存したパレットを選んで、色をまとめて変える（今はNo.T-0004 Shockwaveだけ。部品は `No.0000_Home/studio/saved-palettes.js`）

## まだないもの（仕様書 V1 との差）
- プロジェクト化、章・シーン、章ごとの比較
- PDF（印刷）、検索とタグ、Homeの「制作支援ツール」への登録

## ファイル
`colors.js` 色の変換 ／ `model.js` データと計算・検証 ／ `storage.js` 保存 ／ `extract.js` 画像 ／ `preview.js` 見え方 ／ `exports.js` PNGとファイル ／ `app.js` 画面

JS・CSSを変えたら、`?v=` の番号を全ファイルでそろえて上げる。

## 決まり
- 保存先はブラウザ内（localStorage `artfactory:p0001:state:v1`）。端末間の同期はない。データの形は `model.js` の `validate` が正。
- 色数は「配色＋グラデーションの指定色」を同じHEXは1色として数える。控えと、途中の混ざった色は数えない。
- 洋館の形は `No.0000_Home/studio/mansion.js` から読み込む。

テスト：`node --test No.P-0001_ColorPaletteManager/tests/model.test.mjs`
