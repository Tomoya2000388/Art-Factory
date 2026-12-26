# Art Factory

ChatGPT・Claude・Geminiで制作するジェネラティブアート、映像制作ツールの作品集です。
作品ごとに独立したフォルダを割り当て、4桁の通し番号で管理します。

**[Art Factory を開く（GitHub Pages）](https://tomoya2000388.github.io/Art-Factory/)**

| No. | 作品 | 内容 | 実行環境 |
|---|---|---|---|
| 0000 | [Home](No.0000_Home/) | 作品選択・共通制作UI | Web |
| 0001 | [ParticleTrail](No.0001_ParticleTrail/) | 粒子が流れに乗って漂い、マウスを押すと渦を巻く | Web / Processing 4（制作ツール型） |
| 0002 | [GazeSwirl](No.0002_GazeSwirl/) | 視線・マウスで粒子の渦を作る（試作中） | Google Chrome推奨（体験型 / 録画版） |

```text
Art-Factory/
├── No.0000_Home/                 # 作品選択UI
│   ├── index.html
│   └── studio/                  # 共通UI・録画・テンプレート
├── No.0001_ParticleTrail/
│   ├── index.html                # 共通UIを適用したWeb版
│   ├── legacy.html               # 従来のWeb版
│   └── ParticleTrail/
│       └── ParticleTrail.pde     # オリジナルProcessing版
├── No.0002_GazeSwirl/
│   ├── index.html                # オリジナルの全画面体験版
│   ├── studio.html               # 任意で利用できる制作コンソール版
│   └── legacy.html               # 旧URL互換（オリジナル版と同一）
├── index.html                    # GitHub Pagesの入口（No.0000へ）
├── AGENTS.md
├── CLAUDE.md
├── GEMINI.md
└── README.md
```

## 共通制作UI

No.0000の [studio/](No.0000_Home/studio/) に、左の作品プレビュー・右の設定コンソール・固定録画パネルを共通化しました。制作ツール型Web作品の標準出力は1920×1080、30fps、H.264 MP4（対応ブラウザのみ）。Spaceで録画開始／停止、Fで全画面。共通カラー設定はHEX直接入力・カラーピッカー・1〜6色の配色編集（追加・削除・順序変更）に対応。作品のCanvasだけを録画するためUI・カーソルは映りません。

**体験型（Interactive）** の作品は固定サイドバーや録画コンソールを設けず、作品独自の全画面UIを使用します。明示的に共通UI不要と指示された場合も適用しません。

[共通UIテンプレート](https://tomoya2000388.github.io/Art-Factory/No.0000_Home/studio/template.html)・[実装仕様](No.0000_Home/studio/README.md)

## No.0001 ParticleTrail

Web版はCanvas 2Dで実行でき、マウスまたはタッチで渦を作ります。Cで色プリセット切替、Rでリセット、Fで全画面、Spaceで録画、ボタンでPNG保存できます。右のコンソールで粒子数（10〜2,000、初期値50）・速度・渦の大きさ・配色（複数HEX）・背景を変えられます。元のWeb版はlegacy.htmlに残しています。Processing版の運動方程式を移植していますが、ノイズや描画処理に差があるため完全に同一の描画ではありません。多数の粒子を描画できるよう軌跡を年齢別にまとめて描画します（実時間の性能は端末依存）。Safariなどで録画機能が非対応の場合も、プレビューとPNG保存は利用できます。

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
選択画面から用途に合わせて2種類の版を開けます。

- [インタラクティブ版を開く（index.html）](https://tomoya2000388.github.io/Art-Factory/No.0002_GazeSwirl/)：オリジナルの全画面体験版。常設サイドバーおよび共通録画コンソールはありません。全画面でないときは、左上の「← ART FACTORY」からホームへ戻れます。
- [録画版を開く（studio.html）](https://tomoya2000388.github.io/Art-Factory/No.0002_GazeSwirl/studio.html)：No.0000の共通制作UIを利用する独立した録画版。1920×1080・30fps・H.264 MP4対応ブラウザ向け。

2つのHTMLは別々に管理し、一方の作品固有のコード変更をもう一方へ自動反映しません。

## 作品の独立性

No.0001とNo.0002は同様の粒子・渦の考え方を使っていますが、相互のコードやアセットを読み込まず、状態も共有しません。制作ツール型のみNo.0000の共通UI・録画モジュールを読み込みます。GazeSwirlの標準体験版は共通モジュールを読み込みません。
トップ画面は作品を同じHTMLに埋め込むのではなく、各作品ページに遷移します。複数の作品を同時に開く場合はブラウザ・GPUの負荷に注意してください。
旧フォルダ名から番号付きフォルダへ移動したため、既存の直接リンクは番号付きURLに更新してください。

## 作品を追加する

1. 次の未使用の4桁番号（現在は `No.0003_作品名`）で独立フォルダを作る。
2. Web作品はそのフォルダの `index.html` を入口にし、制作ツール型ならNo.0000の共通UIを適用し、体験型なら独立した作品UIを使用する。必要に応じてオリジナルの制作ファイルを同梱する。
3. `No.0000_Home/index.html` の作品カードとこのREADMEの一覧に登録する。
4. 相対URLと個別起動を確認する。既存作品やNo.0000を改変せずに追加できるようにする（一覧登録は例外）。

詳細は [AGENTS.md](AGENTS.md) を参照してください。
