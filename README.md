# Art Factory

粒子を使ったビジュアル作品の置き場です。1作品につき1フォルダにまとめています。

| 作品 | 内容 | 動かすもの |
|---|---|---|
| [ParticleTrail](ParticleTrail/) | 粒子が流れに乗って漂い、マウスを押すと渦を巻く | Processing 4 |
| [GazeSwirl](GazeSwirl/) | カメラで視線を読み取り、見つめた場所に渦ができる（試作中） | Google Chrome |

## ParticleTrail

`ParticleTrail/ParticleTrail.pde` を Processing で開いて実行します。フォルダ名とファイル名は同じにしておく必要があります。

- マウスを押す：渦を巻く
- `c`：色の切り替え
- `r`：連番PNGの書き出し開始／停止（`frames` フォルダに保存）
- スペース：最初からやり直す

## GazeSwirl

`GazeSwirl/index.html` を Google Chrome で開き、カメラを許可します。顔認識の読み込みにインターネット接続が必要です。カメラの映像はブラウザの中だけで処理し、送信しません。

1. 「カメラで始める」を押す
2. 「位置合わせを始める」を押し、光る点を目だけで追う（約25秒）
3. 好きな場所を見つめる

- `K`：位置合わせのやり直し
- `C`：色の切り替え
- `G`：カメラと視線の表示
- `M`：マウス操作に切り替え
- `F`：全画面

視線の検出には [MediaPipe Face Landmarker](https://ai.google.dev/edge/mediapipe/solutions/vision/face_landmarker) を使っています。

## 調整

どちらの作品も、コードの上のほうに粒子の数、渦の大きさ、線が消えるまでの時間などの設定をまとめています。
