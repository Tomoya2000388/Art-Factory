# No.T-0002 KoiGenerator

[作品を開く](https://tomoya2000388.github.io/Art-Factory/Tools/works/No.T-0002_KoiGenerator/)・[ファイル](../../site/Tools/works/No.T-0002_KoiGenerator/)

Three.jsで泳ぐ錦鯉を描く、プロジェクションマッピング向けの映像素材ジェネレーターです。鯉の匹数・配色・泳ぎ・カメラなどにキーフレームを打てます。

- `Space`：再生／停止、`F`：全画面
- `N`：ランダム生成、`C`：配色の切り替え、`R`：初期値に戻す
- 背景は黒・グリーン・ブルーのほかHEXで指定できます。グリーンとブルーでは、発光のにじみと水紋を自動で消します。
- シードは匹数・配色・カメラなどの構成と、泳ぐ軌道を再現します。同じ設定なら、何度書き出しても同じ映像になります。
- **書き出し**：1コマずつ計算して書き出すので、処理が遅いPCでも動きが滑らかです。
- お気に入りはブラウザ内（localStorage）に保存し、オリジナル版と共有します。

[オリジナル版（legacy.html）](https://tomoya2000388.github.io/Art-Factory/Tools/works/No.T-0002_KoiGenerator/legacy.html) は、3840×2160で書き出せる共通UI適用前の版です。インターネット接続が必要です。

## ファイル構成

```text
No.T-0002_KoiGenerator/
├── index.html                # 画面の入口
├── koi.js                    # 鯉の造形・遊泳・描画エンジン
├── legacy.html               # 4K対応のオリジナル版
└── vendor/                   # Three.js r128（MIT）
```
