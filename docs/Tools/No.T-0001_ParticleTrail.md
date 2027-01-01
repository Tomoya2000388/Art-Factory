# No.T-0001 ParticleTrail

[作品を開く](https://tomoya2000388.github.io/Art-Factory/Tools/works/No.T-0001_ParticleTrail/)・[ファイル](../../site/Tools/works/No.T-0001_ParticleTrail/)

Web版はCanvas 2Dで実行でき、「ポイント」を置いた場所に渦ができます。ポイントはAfter Effectsの位置と同じ座標（左上が0, 0）で、数値でもプレビューのドラッグでも動かせます。「渦の強さ」は100%が標準、0%で渦なし、マイナスで逆回りです。Cで色プリセット切替、Rでリセット、Fで全画面、Spaceで再生・停止、ボタンでPNG保存できます。粒子数（10〜2,000、初期値50）・速度・線の太さ・尾の長さ・ポイント・渦の強さ・渦の大きさ・配色（複数HEX）・背景にキーフレームを打てます。画面を押して遊ぶ操作はなくしました（粒子の渦で遊ぶ作品はNo.I-0001 GazeSwirl）。以前の版で保存した設定も読めますが、画面をなぞって記録した渦は引き継ぎません。元のWeb版はlegacy.htmlに残しています。Processing版の運動方程式を移植していますが、ノイズや描画処理に差があるため完全に同一の描画ではありません。多数の粒子を描画できるよう軌跡を年齢別にまとめて描画します（実時間の性能は端末依存）。Safariなどで録画機能が非対応の場合も、プレビューとPNG保存は利用できます。

連番PNGの書き出しなど従来の機能は、`site/Tools/works/No.T-0001_ParticleTrail/ParticleTrail/ParticleTrail.pde` をProcessing 4で開いて実行します。Processingの仕様上、スケッチのフォルダ名とPDE名は同じにしてください。PDE単体をダウンロードした場合は `ParticleTrail` フォルダを作ってその中に配置してください。

Processing版の操作：

- マウスを押す：渦を巻く
- `c`：色の切り替え
- `r`：連番PNGの書き出し開始／停止（`frames` フォルダに保存）
- スペース：最初からやり直す

## ファイル構成

```text
No.T-0001_ParticleTrail/
├── index.html                # 画面の入口
├── legacy.html               # 従来のWeb版（画面からのリンクなし）
└── ParticleTrail/
    └── ParticleTrail.pde     # オリジナルProcessing版
```
