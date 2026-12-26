# Art Factory

ChatGPT・Claude・Geminiで制作するジェネラティブアート、映像制作ツールの作品集です。
作品ごとに独立したフォルダを割り当て、4桁の通し番号で管理します。

**[Art Factory を開く（GitHub Pages）](https://tomoya2000388.github.io/Art-Factory/)**

| No. | 作品 | 内容 | 実行環境 |
|---|---|---|---|
| 0000 | [Home](No.0000_Home/) | 作品選択・検索 | Web |
| 0001 | [ParticleTrail](No.0001_ParticleTrail/) | 粒子が流れに乗って漂い、マウスを押すと渦を巻く | Web / Processing 4 |
| 0002 | [GazeSwirl](No.0002_GazeSwirl/) | 視線・マウスで粒子の渦を作る（試作中） | Google Chrome推奨 |

```text
Art-Factory/
├── No.0000_Home/                 # 作品選択UI
│   └── index.html
├── No.0001_ParticleTrail/
│   ├── index.html                # 独立したWeb移植版
│   └── ParticleTrail/
│       └── ParticleTrail.pde     # オリジナルProcessing版
├── No.0002_GazeSwirl/
│   └── index.html                # オリジナルWeb版
├── index.html                    # GitHub Pagesの入口（No.0000へ）
├── AGENTS.md
├── CLAUDE.md
├── GEMINI.md
└── README.md
```

## No.0001 ParticleTrail

Web版はCanvas 2Dで実行でき、マウスまたはタッチで渦を作ります。Cで色変更、Spaceでリセット、Fで全画面、ボタンで現在のフレームをPNG保存できます。Processing版の運動方程式を移植していますが、ノイズや描画処理に差があるため完全に同一の描画ではありません。

連番PNGの書き出しなど従来の機能は、`No.0001_ParticleTrail/ParticleTrail/ParticleTrail.pde` をProcessing 4で開いて実行します。Processingの仕様上、スケッチのフォルダ名とPDE名は同じにしてください。PDE単体をダウンロードした場合は `ParticleTrail` フォルダを作ってその中に配置してください。

- マウスを押す：渦を巻く
- `c`：色の切り替え
- `r`：連番PNGの書き出し開始／停止（`frames` フォルダに保存）
- スペース：最初からやり直す

## No.0002 GazeSwirl

作品ページをGoogle Chromeで開き、カメラを許可します。顔認識の読み込みにはインターネット接続が必要です。カメラ映像はブラウザ内で処理します。カメラを使わずマウスでも体験できます。

1. 「カメラで始める」を押す
2. 「位置合わせを始める」を押し、光る点を目だけで追う（約25秒）
3. 好きな場所を見つめる

- `K`：位置合わせのやり直し
- `C`：色の切り替え
- `G`：カメラと視線の表示
- `M`：マウス操作に切り替え
- `F`：全画面

視線の検出には [MediaPipe Face Landmarker](https://ai.google.dev/edge/mediapipe/solutions/vision/face_landmarker) を使います。
作品選択画面に戻るにはブラウザの「戻る」操作を使ってください。

## 作品の独立性

No.0001とNo.0002は同様の粒子・渦の考え方を使っていますが、互いのコードやアセットを読み込まず、状態も共有しません。
トップ画面は作品を同じHTMLに埋め込むのではなく、各作品ページに遷移します。複数の作品を同時に開く場合はブラウザ・GPUの負荷に注意してください。
旧フォルダ名から番号付きフォルダへ移動したため、既存の直接リンクは番号付きURLに更新してください。

## 作品を追加する

1. 次の未使用の4桁番号（現在は `No.0003_作品名`）で独立フォルダを作る。
2. Web作品はそのフォルダの `index.html` を入口にする。必要に応じてオリジナルの制作ファイルを同梱する。
3. `No.0000_Home/index.html` の作品カードとこのREADMEの一覧に登録する。
4. 相対URLと個別起動を確認する。既存作品やNo.0000を改変せずに追加できるようにする（一覧登録は例外）。

詳細は [AGENTS.md](AGENTS.md) を参照してください。
