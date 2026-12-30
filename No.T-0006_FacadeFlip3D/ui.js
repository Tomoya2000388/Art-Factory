// 2つの版で共通の画面。data-mode が web か ae かで、載せる項目だけを変える
export function markup(ae){
 const other=ae?['./','WEB完結版へ']:['./ae.html','Ae合成用版へ'];
 return `<div class="af-workspace">
<main class="af-left">
<header class="af-bar"><a class="af-home" href="../No.0000_Home/">← ART FACTORY</a><div class="af-title">FacadeFlip 3D <small>No.0006</small></div><span class="ff-mode">${ae?'Ae合成用版':'WEB完結版'}</span><a class="af-link" href="${other[0]}">${other[1]}</a><div class="af-output"></div><div id="af-codec" class="af-codec">MP4 · 確認中</div></header>
<div id="af-stage" class="af-stage"><div id="af-preview" class="af-preview"><canvas id="canvas" width="1920" height="1080" aria-label="3Dトランジションのプレビュー"></canvas>
<div id="hits" class="ff-hits" hidden></div>
<div id="busy" role="status" hidden>建物を読み取っています…</div>
<div id="toast" class="af-hint" role="status"></div><div id="error" class="af-overlay" hidden><h2>描画を開始できませんでした</h2><p id="error-text"></p></div></div></div>
</main>
<aside id="af-console" class="af-console" aria-label="制作コンソール">
<section class="af-rec"><div class="af-rec-heading">RECORDING CONSOLE <span id="af-state" class="af-badge" role="status">CHECKING</span></div><div class="af-clock"><div><small>ELAPSED TIME (SEC)</small><output id="af-time" class="af-time">00.00</output></div><div class="af-spec"><span>1920 × 1080</span><span>30 FPS / MP4</span></div></div><button id="af-record" class="af-record" type="button" disabled>● 録画開始 (SPACE)</button><p class="af-note">最初のコマから終わりまでを1コマずつ書き出し、自動で保存します。</p><p id="af-status" class="af-status" role="status"></p></section>
<div class="af-settings">
${ae?`<details class="af-control ff-help"><summary>Aeでの使い方</summary>
<h3>1. ブラウザで書き出す（パソコンのChrome）</h3>
<ol><li>下のボタンから、Black・Line・Nothingをまとめて読み込みます。</li><li>トランジションを選びます。最初は軽い「キューブ回転」がおすすめです。</li><li>「Ae用セットを書き出す（ZIP）」を押します。終わるまで、このタブを表示したままにします。</li><li>ZIPをすべて展開します。中のファイルは同じフォルダに置いたままにします。</li></ol>
<h3>2. Aeで組み立てる</h3>
<ol><li>切り替え前（A）と切り替え後（B）の映像を、先にプロジェクトへ読み込みます。</li><li>「ファイル＞スクリプト＞スクリプトファイルを実行」で、<b>FacadeFlip_build.jsx</b> を選びます。</li><li>AとBの映像を選び、「作成」を押します。</li><li>影・光・外枠マスクまで重なった「FacadeFlip_完成」コンポができます。</li></ol>
<h3>3. 本編で使う</h3>
<ul><li>「FacadeFlip_完成」を、本編のコンポのタイムラインに置きます。</li><li>Aは映像の先頭から使われます。途中から使うときは、「A_切り替え前」の中でレイヤーを前にずらします。</li><li>映像を替えるときは、「A_切り替え前」「B_切り替え後」の中身を入れ替えます。</li><li>長さや動きは、ここで変えて書き出し直します。Aeでキーフレームを直すと、影と光がずれます。</li></ul>
</details>`:''}

<section class="af-section"><h2 class="af-section-title">建物の画像（3枚）</h2>
<div class="af-control"><div class="ff-grid" style="--cols:1;margin-top:0"><button id="pick-all" type="button">Black・Line・Nothingをまとめて読み込む</button></div><input id="files" type="file" accept="image/*" multiple hidden>
<div id="slots" class="ff-slots"></div>
<p id="found" class="af-note"></p>
<p class="af-note">Black＝窓の位置で分割、Line＝窓枠と光の線、Nothing＝書き出す形。ドラッグ＆ドロップでも読み込めます。画像も映像も外部に送信されません。</p>
<div class="ff-grid" style="--cols:1"><button id="sample" type="button">見本の建物に戻す</button></div></div>
</section>

<section class="af-section"><h2 class="af-section-title">${ae?'プレビュー用の映像（書き出しには入りません）':'切り替える映像'}</h2>
<div class="af-control"><div id="clips" class="ff-clips"></div><input id="clip-file" type="file" accept="video/*,image/*" hidden>
<p class="af-note">${ae?'入れなくても作れます。本番の映像はAfter Effectsの中で差し替えます。':'H.264のMP4か、PNG・JPEGの静止画が使えます。ProResなどのMOVは、MP4に変換してから読み込んでください。'}</p></div>
<div id="clip-ranges"></div>
<div class="af-control"><div class="af-row">映像を敷く範囲</div><div id="fits" class="ff-grid" style="--cols:2"></div></div>
<div class="af-control"><div class="af-row">Bの再生を始める時</div><div id="bstarts" class="ff-grid" style="--cols:2"></div></div>
</section>

<section class="af-section"><h2 class="af-section-title">3Dトランジション（39種類）</h2>
<div class="af-control"><div class="af-row"><span id="now"></span><span class="af-key">1–9・V</span></div><p id="note" class="af-note"></p><div class="ff-grid" style="--cols:2"><button id="random" type="button">おまかせ <span class="af-key">N</span></button><button id="tour" type="button" aria-pressed="false">全種類を順に見る</button></div>
<div class="ff-seed"><label for="seed">シード（割れ方・ばらつき方）</label><input id="seed" type="text" inputmode="numeric" maxlength="6" autocomplete="off"><button id="reseed" type="button">変える <span class="af-key">S</span></button></div></div>
<div id="kinds"></div>
</section>

<section class="af-section"><h2 class="af-section-title">再生・時間</h2>
<div class="af-control"><label for="frame">再生位置<output id="frame-value"></output></label><input id="frame" type="range" min="0" max="60" step="1" value="0"></div>
<div class="af-control af-buttons"><button id="restart" type="button">最初から <span class="af-key">T</span></button><button id="pause" type="button"></button></div>
<div id="time-ranges"></div>
</section>

${ae?`<section class="af-section"><h2 class="af-section-title">After Effectsへ書き出す</h2>
<div class="af-control"><div class="ff-grid" style="--cols:1;margin-top:0"><button id="package" class="ff-main" type="button">Ae用セットを書き出す（ZIP）</button><button id="script" type="button">スクリプト（.jsx）だけ保存</button></div>
<p id="layers" class="af-note"></p>
<p class="af-note">Aeでの手順は、いちばん上の「Aeでの使い方」にあります。</p></div>
<div class="af-control"><div class="af-row">素材を1本ずつ録画 <span class="af-key">M</span></div><div id="outputs" class="ff-grid"></div><p class="af-note" id="output-note"></p></div>
</section>`:''}

<section class="af-section"><h2 class="af-section-title">順番・回り方</h2>
<div class="af-control"><div class="af-row">分け方</div><div id="divs" class="ff-grid"></div><p id="div-note" class="af-note"></p></div>
<div class="af-control"><div class="af-row">動く順番</div><div id="orders" class="ff-grid" style="--cols:5"></div></div>
<div class="af-control"><div class="af-row">回す向き</div><div id="axes" class="ff-grid"></div><div id="revs" class="ff-grid" style="--cols:2"></div></div>
<div class="af-control"><div class="af-row">動きの緩急</div><div id="eases" class="ff-grid"></div></div>
<div id="move-ranges"></div>
</section>

<section class="af-section" id="break-section"><h2 class="af-section-title">破壊の設定</h2>
<div class="af-control"><div class="af-row">衝撃点 <output id="hit-count"></output></div><div class="ff-grid" style="--cols:2"><button id="hit-edit" type="button" aria-pressed="false">画面を押して置く <span class="af-key">I</span></button><button id="hit-clear" type="button">おまかせに戻す</button></div><p class="af-note">置いた順に衝撃が起きます。点はドラッグで動かし、ダブルクリックで消せます。録画には映りません。</p></div>
<div id="physics">
<div class="af-control"><div class="af-row">壊れ方</div><div id="modes" class="ff-grid" style="--cols:1"></div></div>
<div class="af-control"><div class="af-row">破片の形</div><div id="frags" class="ff-grid" style="--cols:2"></div></div>
<div class="af-control"><div class="af-row">破片どうしの衝突</div><div id="collides" class="ff-grid" style="--cols:2"></div></div>
<div id="break-ranges"></div>
</div>
</section>

<section class="af-section"><h2 class="af-section-title">立体感・視点</h2>
<div id="space-ranges"></div>
<div class="af-control"><div class="af-row">光の当て方</div><p class="af-note">左上から照らします。止まっているときは、元の映像の色のままです。</p></div>
<div id="shade-ranges"></div>
<div id="side" class="af-control"></div>
</section>

<section class="af-section"><h2 class="af-section-title">光の線</h2>
<div class="af-control"><div class="af-row">配色 <span class="af-key">C</span></div><div id="themes" class="ff-grid" style="--cols:4"></div></div>
<div id="colors" class="af-control"></div>
<div id="glow-ranges"></div>
</section>

<section class="af-section"><h2 class="af-section-title">仕上げ</h2>
<div class="af-control"><div class="af-row">窓の部分（Black）</div><div id="windows" class="ff-grid" style="--cols:2"></div></div>
<div class="af-control"><div class="af-row">モーションブラー</div><div id="blurs" class="ff-grid"></div><p class="af-note">書き出すときだけ掛かります。プレビューは軽くするため省きます。</p></div>
<div class="af-control af-buttons"><button id="reset" type="button">初期値に戻す <span class="af-key">R</span></button></div>
</section>

<section class="af-section"><h2 class="af-section-title">お気に入り <output id="fav-count"></output></h2>
<div class="af-control"><div class="ff-grid" style="--cols:1;margin-top:0"><button id="save-fav" type="button">今の動きを保存</button></div><div id="favs" class="ff-favs"></div></div></section>

<section class="af-section"><h2 class="af-section-title">表示・書き出し</h2><div class="af-control af-buttons"><button type="button" id="af-full">全画面 <span class="af-key">F</span></button><button type="button" id="af-png">PNG保存</button></div></section>
</div></aside></div>`;
}
