# No.T-0038 Vector Field Flow

[作品を開く](https://tomoya2000388.github.io/Art-Factory/Tools/works/No.T-0038_VectorFieldFlow/)・[ファイル](../../site/Tools/works/No.T-0038_VectorFieldFlow/)

流れの場に粒を浮かべ、進んだ跡を線や帯として描きます。

- **場の混ぜ合わせ**：数式、カールノイズ、画像の明暗、吸い込み・湧き出し・渦の点を、それぞれの強さで足し合わせます。式は専用の読み取り器で解釈し、JavaScriptとしては実行しません。
- **画像や文字**：明暗の縁に沿わせる、明るい方へ向かわせる、明るさを向きに変える、の3通りです。
- **表し方**：流線、残像、点、立体のリボン。2次元と3次元を切り替えられます。
- **マウス**：2次元では、画面を押している間だけ渦や吸い込みが加わります。

## ファイル構成

```text
No.T-0038_VectorFieldFlow/
├── index.html・app.js        # 画面・見本・設定項目
└── engine.js                # 流れの場・粒の計算・描画（WebGL2）
```
