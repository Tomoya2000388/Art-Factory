# 公開のしかた

## 今：GitHub Pages
- `site/` の中身が、そのまま https://tomoya2000388.github.io/Art-Factory/ になる（URLに `site` は入らない）。
- mainに入ると `.github/workflows/pages.yml` が自動で公開する。リポジトリの設定は Settings → Pages → Source を「GitHub Actions」にしておく。
- 公開できる大きさは1GBまで（[GitHubの説明](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits)）。2027-01-01の時点で約98MB。

## 場所の書き方
- 参照はすべて相対パスで書く。`/` から始まる書き方は、GitHub Pages（`/Art-Factory/` の下）とCloudflare（一番上）で場所が変わるので使わない。
- URLを変えたら、古いURLからの転送を `site/404.html` に足す。

## 将来：Cloudflareへ移す時
- 公開フォルダに `site` を指定する。ビルドは要らない。
- 無料プランは2万ファイル、1ファイル25MiBまで（[Cloudflareの説明](https://developers.cloudflare.com/workers/platform/limits/)）。2027-01-01の時点で約1,250ファイル、最大約4MB。
- `404.html` の転送はそのまま動く。Cloudflareの `_redirects` に書き直すこともできる。
- URLのドメインが変わると、ブラウザに保存した配色・曲・設定・お気に入りは新しいURLから見えない。移す前に、まとめて書き出して読み込む機能を用意する。
