# Art Factory 共通制作UI（No.0000）

## 目的
Geminiで作成した鯉の制作画面を参考に、全Web作品の制作画面を同一の操作体系にする。鯉そのものの実装は含まない。作品固有のシミュレーション、カメラ、アセットは各作品フォルダに置く。

- `studio.css`：左の作品プレビュー、右の独立スクロール式コンソール、固定録画パネル、設定カード、共通配色。
- `studio.js`：録画、MP4ダウンロード、PNG、全画面、スライダー、キーボード操作。
- `mp4.js`：H.264 AVCの単一映像トラックを固定30fpsのMP4に格納するローカル実装。
- `template.html`：動くサンプルつき共通UIのひな型（作品番号には数えない）。

## 新しい作品に適用する
1. `template.html` のマークアップを次の作品番号の `index.html` にコピーする。
2. CSSを `../No.0000_Home/studio/studio.css`、モジュールを `../No.0000_Home/studio/studio.js` から読み込む。ホームへのリンクは `../No.0000_Home/`。
3. 作品名・No.を変更し、プレビュー内のcanvasを作品のエンジン（Canvas 2D、three.jsなど）にする。実際のdrawing bufferを1920×1080に固定する。表示サイズはCSSで変え、canvasの物理解像度は変えない。three.jsの場合もrenderer.setPixelRatio(1)とrenderer.setSize(1920,1080,false)を使い、canvasを直接録画する。WebGLの消去対策として、録画時に作品を再描画できるように createStudio の beforeFrame を使用するか、rendererに preserveDrawingBuffer: true を設定する。
4. 固有の設定項目を `.af-settings` に配置し、`.af-section`、`.af-control`、`.af-section-title` を利用する。ガイド、カメラプレビュー、設定UIはcanvas外のDOMに置く。
5. `createStudio({ canvas, filename, canRecord, beforeFrame })` で共通処理を初期化する。準備中・校正中に録画不可の場合はcanRecordを渡し、状態変更時に戻り値のrefresh()を呼ぶ。beforeFrameは必要に応じて現在のシーンを再描画する関数（シミュレーション時間を進めない）を渡す。
6. `bindRange(id, onChange, format)` でスライダーと値を連携する（`id-value` のoutput要素）。作品固有のキーは `isShortcut(event)` で編集欄との競合を防ぐ。SpaceとFは共通機能に予約する。
7. 各作品のentryに遷移し、描画・設定・録画・全画面・ホームへの復帰を確認してNo.0000の一覧とREADMEを更新する。

## 録画仕様
- 解像度：1920×1080、H.264 / MP4、固定30fps、音声なし。UI・カーソル・DOMに置いたガイドはキャプチャされない。
- Spaceで開始・停止。右のタイマーは映像フレーム数に基づき小数第2位まで表示。停止後はMP4保存。
- WebCodecsとH.264エンコーダの利用可否を起動時に検出。非対応ブラウザでは録画ボタンを無効にする。WebMをMP4という拡張子で保存するフォールバックは行わない。
- 出力タイムスタンプは固定30fps。処理が遅れた際は最新フレームで補完する場合がある。過度な負荷・ページ非表示・約256MiBまたは10分に達した際は、それまでの録画を保存して停止する。実時間に対する滑らかさはGPU・CPU性能に依存。
- 3D作品ではレンダラーがcanvasを消去する設定やWebGLの描画タイミングに注意し、黒いフレームが混入しないことを確認する。
- ブラウザ内で完結し、カメラや動画のアップロードは行わない。
- 各作品は独立したページ。共通ファイルはUIと録画機能だけを提供、シミュレーションの状態・カメラは共有しない。

## 検証方法
対応ブラウザで `template.html` を開き、数秒録画して保存されたMP4を再生し、1920×1080、30fps、映像のみであることを確認する。作品ごとの操作も同様に確認する。
