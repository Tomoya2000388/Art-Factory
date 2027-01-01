# No.T-0037 Strange Attractor

[作品を開く](https://tomoya2000388.github.io/Art-Factory/Tools/works/No.T-0037_StrangeAttractor/)・[ファイル](../../site/Tools/works/No.T-0037_StrangeAttractor/)

連立常微分方程式を4次のルンゲ・クッタ法で解き、その軌跡を描きます。

- **方程式**：Lorenz、Rössler、Aizawa、Thomas、Halvorsen、Dadras、四つ羽、Chen、自分で書いた式。式は専用の読み取り器で解釈し、JavaScriptとしては実行しません。
- **係数の時間変化**：係数a〜fを「自動変化・音楽連動」で、時間・拍・曲に合わせて動かせます。
- **表し方**：光の線、立体の帯、粒子。線を走る光、先頭の光、色の付け方（速さ・高さ・1本ずつ・新しさ）も選べます。
- **出発点**：アトラクターの上、ほぼ同じ1点、広く散らす。ほぼ同じ1点から始めると、わずかな差が広がるカオスの性質が見えます。

## ファイル構成

```text
No.T-0037_StrangeAttractor/
├── index.html・app.js        # 画面・見本・設定項目
├── systems.js               # 方程式と係数の一覧
└── engine.js                # 数値積分と描画（WebGL2）
```
