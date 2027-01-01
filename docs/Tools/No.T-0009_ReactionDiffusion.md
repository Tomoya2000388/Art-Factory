# No.T-0009 Reaction Diffusion

[作品を開く](https://tomoya2000388.github.io/Art-Factory/Tools/works/No.T-0009_ReactionDiffusion/)・[ファイル](../../site/Tools/works/No.T-0009_ReactionDiffusion/)

反応拡散方程式を実際に解いて、模様が育つ映像を作ります。画面と書き出しは `site/Shared/studio/lab/` の共通部品を使います。

- **モデル**：Gray-Scott、FitzHugh-Nagumo（らせん波）、Brusselator、Schnakenberg（チューリング模様）、自分で書いた式。式は専用の読み取り器で解釈し、JavaScriptとしては実行しません。
- **種**：中央、散らす、同心円、文字・画像、窓のふちなど。画面をなぞって足すこともできます（Shiftか右ボタンで消す）。
- **場所による違い**：左右・中心・画像の明暗で反応の条件を変え、1枚の中に違う模様を同居させられます。
- **端**：反対側とつなぐ（周期境界）か、壁で止める（零流束境界）。建物の黒い所を障害物にもできます。
- **質感**：平面、浮き彫り、光の線、液体金属、3Dの立体。

## ファイル構成

```text
No.T-0009_ReactionDiffusion/
├── index.html・app.js        # 画面と設定項目
├── models.js                # 反応のモデルと見本
└── engine.js                # 計算と描画（WebGL2）
```
