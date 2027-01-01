# No.T-0060 Architectural Gravity 建物の重力

[作品を開く](https://tomoya2000388.github.io/Art-Factory/Tools/works/No.T-0060_ArchitecturalGravity/)・[ファイル](../../site/Tools/works/No.T-0060_ArchitecturalGravity/)

建物の形をそのまま障害物にする、物理演算の制作ツールです。

- **演出**：窓台で弾むボール、ピンボール、建物ドミノ、振り子、ピタゴラ装置、吸い込み、重力の反転、屋根をすべる玉、風車など13種類。
- **当たり方**：窓・柱・ひさしごとに「窓台で受ける」「かたまり」「はね返す」「吸い込む」「当たらない」を選べ、領域編集で1つずつ変えられます。
- **発生点**：上、窓、左右、全体のほか、画面を押して最大20か所に置けます。
- **再現性**：1/120秒の固定刻みで計算して毎コマを記録するので、同じ設定とシードなら、再生でも書き出しでも同じ動きになります。
- **制約**：計算は壁に沿った2次元で、見た目だけが立体です。自分の3Dモデルの当たり判定は、モデルを囲む箱になります。物理演算の性質上、普通の再生はループしません（「行って戻る」ならつながります）。
- 物理エンジンは [Planck.js](https://github.com/piqnt/planck.js)（MIT）です。

Black・Line・Nothingの読み込み、領域の編集、キーフレーム、BPM、出力サイズ、MP4・静止画・透過PNG連番・白黒マットは、建物エンジン共通です（`site/Shared/studio/architecture/`）。素材は外部に送信しません。奥行きは画像からは分からないため、仮の値を手で直せます。

## ファイル構成

```text
No.T-0060_ArchitecturalGravity/
├── index.html
├── work.js                   # 演出の一覧・設定・仕掛け・描画
├── sim.js                    # 固定刻みの剛体計算と記録
├── models.js                 # GLB・FBX・OBJの読み込み
└── vendor/                   # Planck.js（MIT）
```
