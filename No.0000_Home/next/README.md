# 新しいHomeの試作

公開中のHome（`../index.html`）はそのまま。ここは背景と一覧の試作で、どこからもリンクしていない。

- `index.html`・`entrance.js`・`entrance.css`：入口。`?look=` で背景の案を切り替える（`projection`・`plaster`・`orbit`・`works`・`factory`・`room`・`matter`・`blueprint`・`beam`）。`compare.html` は9案の一覧。
- `looks/`：背景の案。1案1ファイルで、`start(canvas,…)` が `frame / resize / destroy` を返す。動きを減らす設定では静止画1枚、描けない時は `posters/` の画像になる。
- `phone/`・`tablet/`・`desktop/`：端末ごとの作品一覧（スマホは縦持ち、タブレットは横持ちが前提）。`touch/` は以前のURLからの転送だけ。
- `devices.js`：タブレット版・スマホ版で動く作品、動かない作品の一覧。`ok` にした作品は、URLに `?ui=tablet`／`?ui=phone` を付けて専用の画面で開く。`no` にした作品は「動作しません」と出て開けない。
- 3つの一覧は `gallery.js`・`gallery.css`・`catalog.js` を共有する。
- `catalog.js`：作品カタログ。公開中のHomeのカードから作った写し。作品を足したら、ここも作り直す。
- `../stills/`：共通の「洋館」（`../studio/mansion.js`、3840×1080）の形に合わせて作った各作品の静止画。設計図の背景は、同じ寸法から作った建物へ、ずらさずそのまま投影する。洋館の寸法を変えたら、全部撮り直す。新作もここに1枚要る。
- `../thumbs/`：各作品の実際の画面から撮った静止画（640×360）と短い動画。
