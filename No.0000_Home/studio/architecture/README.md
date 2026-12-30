# 建物コア（Architecture Core）

建物を1回登録すれば、建物を使う全エンジン（No.T-0057〜）でそのまま使える共通の土台。画面・キーフレーム・再生・書き出しもまとめて面倒を見る。既存の作品（No.T-0056まで）は使っておらず、影響を受けない。

| ファイル | 中身 |
| --- | --- |
| `kit.js` | 制作画面（Studio V2）。`runWork(spec)` に設定の一覧と場面の作り方を渡すだけで動く |
| `core.js` | Black・Line・Nothingの読み取り、領域・階・対称軸・左右の対・つながりの計算、JSONの検査 |
| `editor.js` | 領域を手で直す画面 |
| `store.js` | ブラウザ内（IndexedDB）への登録。外部には送信しない |
| `samples.js` | 見本3つ：洋館（アーチ・左右対称）、ビル、塔のある家（左右非対称） |
| `render.js`・`wall.js` | にじみ・モーションブラー・切り抜き、壁の絵柄 |
| `vendor/` | Three.js r170とGLTF・FBX・OBJの読み込み（MIT）。作品ごとにコピーしない |

## 使い方
```html
<link rel="stylesheet" href="../No.0000_Home/studio/studio.css?v=20261228-3">
<link rel="stylesheet" href="../No.0000_Home/studio/timeline.css?v=20261231-11">
<link rel="stylesheet" href="../No.0000_Home/studio/architecture/style.css?v=20261231-11">
```
```js
import {runWork,R,C,K,N,f,THREE} from '../No.0000_Home/studio/architecture/kit.js?v=20261231-11';
runWork({no,slug,title,types,sections,defaults,colors,media,outputs,
 build(c,s){ /* c.sceneに物を足す */ return {update(t,s){…},dispose(){…},draw(rt,camera){…}}}});
```
- 座標：画面の高さが10。x右・y上・z手前。`z=0` の面は、視点を動かしても必ず元の画素に重なる。
- `update(t,s)`：`t.p`（1本の中の0〜1）、`t.sec`、`t.frame`、`t.beat`、`t.dur`。**`build` の `s` ではなく、`update` に渡される `s` を読む**（キーフレームで変化した値が入る）。
- 作り直しのいらない設定には `{live:true}` を付ける。付けていない設定にもキーは打てるが、値が変わるたびに `build` をやり直すのでプレビューが重くなる（画面にその注意が出る）。
- モジュールの版（`?v=`）は全エンジンでそろえる。違う版が混ざるとThree.jsやファイルが二重に読まれる。

## 建物の形（buildの c）
- `c.regions`：`{id,type,name,depth,profile,floor,pair,neighbors,data,x0,y0,x1,y1,w,h,cx,cy,area,loops,px,index,visible}`。`type` は window・door・column・wall・beam・roof・ornament。`depth` は壁の高さに対する割合で、プラスが手前。`loops` は塗り重ねた後に見えている形（穴を含む・evenodd）。`px` は画像の画素（y下）。
- 壁→屋根→梁→柱→装飾→窓・入口の順に塗るので、建物の1画素は必ず1つの領域に入る。
- `c.region(id)`、`c.floors`（1階から順）、`c.axis`（対称軸）、`c.links`、`c.outline`。画素の番号は `c.b.label`（領域の `index+1`、0は外）、境目までの距離は `c.b.distance`。
- 従来の `c.wall`・`c.windows`・`c.bays`・`c.shapes()`・`c.wallMaterial()`・`c.sheet()` なども同じ。

## 領域ごとの作品の値
`api.setRegionData(ids,{自分のキー:{…}})` で保存し、`region.data` で読む。建物データに一緒に保存される。
`spec` に `onSelect(regions,api)`、`regionPanel(el,regions,api)`、`overlay(svgGroup,api)` を渡すと、編集画面に自分の設定や目印を足せる。

## 保存形式
`{format:"artfactory-building",version:1,name,width,height,outline,axis,floors,links,pairTolerance,regions,pictures}`。座標は元の画像の画素。項目を増やすときは読めない値を既定値にし、意味を変えるときだけ `version` を上げて `readModel` に変換を足す。

## 限界
- 画像だけでは部材の意味も本当の奥行きも分からない。最初の値は推定なので、手で直す前提。
- 柱と梁は、Lineに長い2本線がある場合に見つける。線がなければ、窓の列の間を柱とみなす。
- 動作確認：`?building=palace|tower|house` で見本を指定できる。`window.artwork.still(0〜1)` で1コマを描く。

## relief.js（高さの地図の陰影）
`createRelief(c,{thumb})` は、領域ごとの高さから1枚の凹凸を作り、視差・複数の光の影・すみの陰・窓明かり・縞模様を1回の描画で求めます。`regions[]` の `h`（高さ）、`color`、`emit` などを毎コマ変え、`draw(rt,{lights,eye,amb,…})` を呼びます。使い方の例は No.T-0061。高さの地図なので、隠れた面や突き抜ける穴は扱いません。
