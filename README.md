# Art Factory

ChatGPT・Claude・Geminiで制作する、ジェネラティブアートと映像制作ツールの作品集です。

**[Art Factory を開く](https://tomoya2000388.github.io/Art-Factory/)**

| 種類 | 番号 | 作品数 | 一覧と説明 | ファイル |
|---|---|---|---|---|
| 制作ツール | T-0001〜 | 67 | [docs/Tools](docs/Tools/README.md) | [site/Tools](site/Tools/) |
| インタラクティブ作品 | I-0001〜 | 2 | [docs/Interactive](docs/Interactive/README.md) | [site/Interactive](site/Interactive/) |
| 制作支援ツール | P-0001〜 | 5 | [docs/Production_Tools](docs/Production_Tools/README.md) | [site/Production_Tools](site/Production_Tools/) |
| MathArt Lab（数学のアート） | MA-0001〜 | 120 | [docs/MathArt_Lab.md](docs/MathArt_Lab.md) | [site/MathArt_Lab](site/MathArt_Lab/) |

`T-`・`I-`・`P-`・`MA-` は管理用の文字で、作品の画面には `No.0001` のように出します。

## フォルダ構成

```text
Art-Factory/
├── site/                  公開するもの（この中だけがWebサイトになる）
│   ├── Home/              入口とベンチマーク
│   ├── Shared/            共通部品：studio（制作画面）・gallery（作品一覧）・entrance（背景）・support-kit・logo・fonts
│   ├── Tools/             制作ツール：一覧画面・catalog.js・media/（見本の画像と動画）・works/（作品）
│   ├── Interactive/       インタラクティブ作品：中は Tools と同じ形
│   ├── Production_Tools/  制作支援ツール：中は Tools と同じ形
│   ├── MathArt_Lab/       数学のアート作品
│   ├── index.html         入口へ送るだけ
│   └── 404.html           以前のURLを今の場所へ送る
├── docs/                  作品ごとの説明と、開発のための資料
├── tests/                 点検用のプログラム
├── .github/workflows/     公開の手順（mainに入ると自動で公開）
├── AGENTS.md              AI用の共通ルール
└── README.md
```

新しい種類の作品を始める時は、`site/` にフォルダを1つ作り、入口にボタンを1つ足します。中は `Tools/` と同じ形にします。

## 資料

- [AGENTS.md](AGENTS.md)：共通の開発ルールと、作品を追加する手順
- [docs/Home.md](docs/Home.md)：入口と作品一覧のしくみ
- [docs/studio.md](docs/studio.md)：制作ツールの共通画面
- [docs/categories.md](docs/categories.md)：作品のカテゴリーとタグ
- [docs/publishing.md](docs/publishing.md)：公開のしかたと、Cloudflareへ移す時のこと
