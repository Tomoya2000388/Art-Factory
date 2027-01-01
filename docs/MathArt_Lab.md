# MathArt Lab

作品と土台のファイルは `site/MathArt_Lab/` にあり、この説明の中の場所は、特に書いていなければそこから見たもの。点検用のプログラムは `tests/MathArt_Lab/`。

数学を、遊べるアートに。小学校1年から高校の数学Cまでの100作品（`MA-0001`〜`MA-0100`）と、大学数学の作品（`MA-0101`〜）の一覧と作品です。元の企画は制作者のPDF「MathArt Lab 100作品企画集」で、内容は `catalog.js` にそのまま入っています。

- 一覧：`index.html`（`gallery.js`・`gallery.css`）。入口（`site/Home/`）の「MathArt Lab」から開く。カードと紹介に出る式は、`columns.js` の5行目（その作品を代表する短い式。必ず書く）。上の大きな作品には、まなびの補助線（`guide`）を重ねる。できあがった作品だけが並ぶ。作品を押すと、先に作品紹介（`?about=番号`）が出て、「作品を開く」で作品へ進む。
- 数学のコラム：文は全作品分を `columns.js` にまとめている（書き方はファイルの先頭）。作品の画面の丸い「！」と、一覧の作品紹介に同じ文が出る（組み立ては `kit/column.js`）。新しい作品には必ず書く。
- 作品の画面：`play.html?w=MA-0084`。全作品で共通。作品ごとのHTMLは作らない。
- 作品：`works/No.MA-0084_名前/work.js` と `thumb.webp` だけ。**1作品＝1フォルダで完結させる。**

| 場所 | 役目 | 変えてよい人 |
|---|---|---|
| `works/番号/` | 作品 | その作品の担当だけ |
| `ready.js` | 公開の印（番号ごとに1行） | 自分の番号の行だけ。空行は残す（同時に変えてもぶつからない） |
| `catalog.js` | 名前・学年・内容（PDFのとおり） | 変えない |
| `university.js`・`columns-university.js` | 大学数学（`MA-0101`〜）の一覧とコラム | 大学数学の担当だけ |
| `kit/`・`play.html`・`index.html`・`gallery.*`・`tests/MathArt_Lab/` | 共通の土台 | 土台の担当だけ。足りない機能は作品の中で作るか、土台の担当へ頼む |
| `vendor/katex/` | 数式の表示（KaTeX 0.19.6、MIT、同梱） | 変えない |

## 作品を足す手順

1. `git pull` して、`catalog.js` で自分の番号の `see`（見え方）・`play`（遊び方）・`find`（発見）を読む。3つとも作品に入れる。
2. `works/No.MA-xxxx_名前/work.js` を書く。`works/No.MA-0084_名前/`（2D）、`No.MA-0063_…/`（つまめる点・影）、`No.MA-0033_…/`（描いた線）、`No.MA-0055_…/`（3D）が見本。
3. `node tests/MathArt_Lab/shot.mjs MA-xxxx --fast` で `thumb.webp` と見本の一覧（`/tmp/mathart/MA-xxxx-looks.jpg`）を作り、**目で見て**、美しくなるまで直す。
4. `node tests/MathArt_Lab/shot.mjs MA-xxxx` でPC・タブレット・スマホ・まなびの画面を確かめる。番号はいくつも並べられる。
5. `node tests/MathArt_Lab/check.mjs MA-xxxx` が（6のコラムも書いた上で） `✓` になるまで直す。
6. `columns.js` にコラムを書く（使っている数学、数学の話、画面のどこを見るか）。小学校の作品で習っていない漢字にふりがながないと、`check.mjs` が知らせる。
7. `ready.js` の自分の行を `1` にして、`git pull --rebase` してから main へ push。直した時は数字を1つ上げる（公開中のページは、反映まで最大10分ほど古い内容が残る）。

### コラムの濃い数学

`columns.js`・`columns-university.js` は、5行目までのあとに「見出し｜文｜数式」の行を2〜4行足す（`｜` は全角、数式は `$` なし、なくてもよい）。見出しは「定義」「定理」「公式」「証明」「例」「発展」から選ぶ。小学校は「きまり」「なぜ？」と、学年をこえる「おとなの数学」。

```
#101 見出し
線形代数、固有値
数学の話（2〜3文）
画面のどこを見るか（2〜3文）
Av=\lambda v
定義｜$Av=\lambda v$ を満たす $v\neq0$ を固有ベクトルという。｜
定理｜実対称行列は、直交行列で対角化できる。｜P^{\top}AP=\operatorname{diag}(\lambda_1,\dots,\lambda_n)
証明｜…
```

大学数学の一覧は `university.js` に1作品1行（`stage:'u'`、`key` は `uLin` などの分野、`grade` は「大学 線形代数」のように書く。値の一覧はファイルの先頭）。`ready.js` は MA-0101〜120 の行がもうある。数を1にすると、選択画面に「大学数学」の区分と分野のボタンが自動で出る。

## 作品の決まり

- **アートが主役。** 開いた瞬間に、何も触らなくても美しく動いていること。初期画面に数式や説明を出さない。クイズや、ただのグラフにしない。
- **数学が絵を作る。** 数を変えたら形・動き・色が変わる。飾りの粒などを足す時は、数える対象と見まちがえないようにする。
- **画面の中を直接さわれる。** なぞる・押す・つまむのどれかを必ず入れ、構造が変わるようにする。
- 表示する数値と絵を一致させる。飾りの動きで式とずれるなら、式の側に時刻などを書く。
- 色だけに頼らず、形・線・文字でも分かるようにする。急な点滅は入れない。
- 1つの作品の中で状態を完結させる（`create` の外に変わる変数を置かない）。見本の小さな絵や「並べてくらべる」で、同じ作品が同時にいくつも動く。
- `import` は書かず、道具は `K` から受け取る。`Math.random`・`Date.now`・`eval` は使わない。
- 数式は必ずLaTeX。`learn.tex` の `tex`、文中の `$...$`、選択肢（`opts`）の中の `$...$`、`guide` の `label()` はすべてKaTeXで組まれる。
- 小学校の作品は、その学年で習う言葉と漢字を使い、習っていない漢字には `{漢字|かんじ}` でふりがなを付ける。先取りの内容は `learn.more`（発展）に分ける。
- 洋館などの建物の絵を描き足さない（見本の建物は全作品で同じ形にする決まりのため）。建築が題材の作品は抽象的な柱・線・面で表す。

## work.js の書き方

```js
export default ({TAU,num,css,glow})=>({           // K から使う道具だけ取り出す
 hint:'横になぞると…',                             // 最初の一操作。短く1つだけ
 colors:['#2de2c5','#8a6bff','#ff6fb5'],           // 見せ場の色（個数は自由。5つ前後）
 glow:.6, still:6,                                 // 光のにじみ 0〜1.5／一覧の絵にする時刻（秒）
 params:[
  {k:'n',ja:'項数',tex:'n',min:5,max:800,step:1,v:420,unit:'こ',main:true,nice:[160,640]},
  {k:'form',ja:'形',type:'pick',opts:[['a','花'],['b','糸']],v:'a',main:true},
  {k:'on',ja:'線を見せる',type:'toggle',v:true},
  {k:'pts',ja:'点',type:'data',v:[[0,0]],clean:v=>正しければ整えた値、だめなら undefined},
  {k:'wipe',ja:'消す',type:'action',main:true,run:a=>a.set('pts',[],true)},
 ],
 fix(p){},                                         // 設定どうしの制限（例：取る数 ≤ 全体の数）
 presets:[{ja:'ひまわり',p:{n:700},colors:[…],glow:.8}], // 見本。3つ以上。書かない設定は初期値になる
 create(a){return{                                 // 1つの画面ぶんの作品
  step(dt,t){}, draw(g,t){},                       // 動きを進める／描く（毎コマ、まっさらな所へ全部描く）
  down(x,y,id){}, move(x,y,id){}, up(x,y,id){}, hover(x,y){}, wheel(d){},
  handles(){return[{id,x,y,move(x,y){}}]},         // つまめる点。丸は土台が描く
  guide(g,label){label('A',x,y,'\\sqrt{2}')},      // まなびの補助線と文字。画像・動画には写らない
  facts(){return{}}, replay(){}, changed(){}, resize(){}, dispose(){}
 }},
 learn:{ about:'…', tex:(p,facts)=>[{note:'一般項',tex:'a_n=…'}], table:p=>({head:[],rows:[]}), ask:['…'], more:p=>[…], live:true },
 check:()=>[['面積の和が等しい',true]]             // 数学の点検。式と描画に使う関数そのものを確かめる
})
```

- **座標**：中心が (0,0)、画面の短い辺の半分が 1、右が x の正、**下が y の正**。画面の端は `±a.w`, `±a.h`。縦長のスマホでは `a.w` が 1、横長のPCでは `a.w` が 1.5〜1.9 ほど。どちらでも余白だらけにならないようにする。長さをピクセルで持たない（書き出しの大きさでも同じ絵にするため）。
- **`a`**：`a.p` 今の設定（そのままの値）／`a.e` なめらかに追いつく値（range だけ。整数でないと困る所は `a.p`）／`a.k(i)` i番目の色／`a.c(t)` 色の輪の 0〜1／`a.line(t)` 最初の色→最後の色／`a.l` 細い線の太さ／`a.g`（guide の中）画面の1ピクセル／`a.random('名前')` 種つきの乱数／`a.set(k,v)` 画面の中の操作で値を変える／`a.text(g,文字,x,y,大きさ,色)`／`a.small` 小さな絵の時 true（軽くする）／`a.real` 速さの設定をかける前の経過秒。
- **`K`**：`kit/base.js` にある関数全部（数の書き方 `num`・`coef`・`signed`・`frac`、色 `css`・`blend`、光の粒 `glow(色)(g,x,y,半径,明るさ)`、`noise`、`gcd` など）。
- `main:true` はアートの画面、`learn:true` はまなびの画面にも出る。ラボには全部出る。`if:p=>…` で出す条件、`nice:[a,b]` で「おまかせ」の範囲、`fixed:true` で「おまかせ」の対象外。
- **光らせ方**：`g.globalCompositeOperation='lighter'` で重ねる。重なりが多いと真っ白に飛ぶので、数に応じて薄くする。光のにじみは土台が付ける。
- **Safariで使えないもの**：`g.filter`。線の端が重なって濃い点になる時は `g.lineCap='butt'`。
- **3D**：`catalog.js` で `dim:'3D'` の作品には `THREE` と `space` も渡る。`sp=space(a,{fov,distance,yaw,pitch})` で場面を作り、`draw` の最後に `sp.render(g)`、`step` で `sp.step(a.real||dt)`、指の操作は `sp.down/move/up` へ渡す（回転・拡大）。`sp.at(x,y,z)` は3Dの点の画面上の位置。WebGLの画面は全作品で1つを使い回すので、自分で `WebGLRenderer` を作らない。`dispose(){sp?.dispose()}` を忘れない。

## 土台を変える時

`kit/`・`gallery.*`・`columns.js` を変えたら、`node tests/MathArt_Lab/bump.mjs` で全部の `?v=` を1つ上げる。`tests/MathArt_Lab/check.mjs`（番号なし＝公開中の全部）と、2D・3Dを1つずつ `tests/MathArt_Lab/shot.mjs` で確かめる。

共通の機能：見本・おまかせ・元に戻す（Ctrl/⌘+Z）・色・アート／まなび／ラボの切り替え・並べてくらべる・状態のURL・画像（透明も可）・動画（MP4、WebCodecsのあるブラウザ）・作品だけの表示（F）・一時停止（Space）・おまかせ（R）。「動きを減らす」設定の端末ではゆっくり動く。

## 確かめたこと・まだのこと

Linux の Chrome（GPUなし、PC・タブレット・スマホの大きさ）だけで確認。Safari、実機の iPhone・iPad での速さと書き出しは未確認。
