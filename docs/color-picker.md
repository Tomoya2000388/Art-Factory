# 共通の色選び（`site/Shared/color-picker/`）

全作品（T・I・P・MA）で、ブラウザやOSの標準のカラーパネルの代わりに使う。見た目と操作は No.P-0001 Color Palette Manager の色の欄と同じ（四角＝鮮やかさと明るさ、帯＝色相、カラーコード、RGB）。よく使う色と、最近使った色もある。

## 理由（2027-01-01に利用者が決めた）
MacのSafariで、標準のパネルの「カラーパネルを表示…」から色を変えると画面が固まった。標準のパネルはブラウザごとに違い、こちらでは直せないので、開かせないことにした。

## 使い方
ページの `<head>` に1行足すだけでよい。ほかの `<script>` より前に置く（作品のショートカットより先にキーを受け取るため）。

```html
<script src="../../../Shared/color-picker/color-picker.js?v=1"></script>
```

- 色の欄は、これまでどおり `<input type="color">` で書く。押すと自動で共通の色選びが開く。あとから作った欄でも効く。
- 動かしている間は `input`（1コマに1回まで）、離した時に `change` が届く。見た目は `input` で変え、保存や取り消しの区切りは `change` で付ける。
- 題は、その欄の `aria-label`（無ければ `<label>` の文字）。変えるたびに画面を作り直す作品では、欄に `id` か、ほかと違う `aria-label` を付ける。
- スクリプトから開く時は `afColorPicker.open(欄)`、閉じる時は `afColorPicker.close()`。
- 幅600px以下のタッチ画面では、下から出る形になる。
- 通信はしない。最近使った色だけを、そのブラウザの localStorage `artfactory:color-picker:recent:v1` に残す。

## 直した時
- 全ページの `color-picker.js?v=` を同じ数にそろえて上げる。
- `node tests/color-picker/check.mjs pc`（ほかに `tablet`、`phone`）で、全作品の色の欄を本当に押して確かめる。`node tests/color-picker/check.mjs pc 1/4` のように分けて同時に動かせる。

## 使っていないもの
No.P-0001 は、画面の右に同じ形の欄を直接持っているので、この部品は読み込まない。
