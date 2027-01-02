// 管理画面。保存はすべてここで行い、上映ウィンドウへ知らせる。
import { Store, newProject } from '../core/store.js';
import { Bus } from '../core/bus.js';
import { exportProject, importProject } from '../core/backup.js';
import { PRESETS } from '../core/quality.js';
import { readBuilding, placeBuilding } from '../core/building.js';
import * as theme from '../themes/ocean/theme.js';
import { Remote, parseCode, newRoom, phoneUrl } from '../core/remote.js';
import { Desk, newDesk, deskUrl, deviceNo } from '../core/desk.js';
import qrcode from '../vendor/qrcode/qrcode.mjs';
import { Importer } from './importer.js';
import { openEditor } from './editor.js';
import { flat } from '../core/warp.js';
import { WarpPage } from './warp.js';
import { offlineZip } from './offline.js';
import { h, $, ask, say, saveFile, pickFiles, size } from './dom.js';

const TABS = [['works', '作品'], ['phone', 'スマホ受付'], ['tablet', 'タブレット用管理画面'], ['show', '上映'], ['look', '見た目'], ['warp', 'メッシュワーピング'], ['sound', '音'], ['sheets', '台紙'], ['events', 'イベント']];
const STAGE = { queue: '登場待ち', falling: '入水中', swim: '遊泳中', seek: '海底へ移動中', settled: '海底に定着', leaving: '退場中', kept: '保管中' };
export const ERRORS = {
  'no-marker': '台紙の目印が見つかりません。台紙全体が写っているか確かめてください', 'missing-corner': '四隅の目印が足りません。四隅の位置を確かめてください', 'bad-corners': '四隅の並びが正しくありません', 'unknown-type': '知らない種類の台紙です。種類を選んでください', 'unknown-version': '知らない版の台紙です。版を選んでください', mixed: '種類のちがう目印が混ざっています', 'two-sheets': '2枚以上の台紙が写っています。1枚ずつ撮ってください', bent: '紙が大きく曲がっています。平らにして撮り直すときれいになります',
  'pdf-broken': 'PDFが壊れていて開けません。書き出し直してください', 'pdf-password': 'パスワード付きのPDFは開けません。パスワードを外してください', 'page-broken': 'このページを読めませんでした', 'image-broken': '画像が壊れているか、このブラウザで開けない形式です。JPEGかPDFに変えてください', format: 'この形式は開けません。JPEGかPDFに変えてください', unknown: 'うまく変換できませんでした',
  'building-image': 'この画像は開けません。PNGかJPEGにしてください', 'building-none': '映す壁が見つかりません。壁が白、映さない所が黒の画像にしてください', 'building-full': '映さない所が見つかりません。映さない所を黒くした画像にしてください',
  'zip-broken': 'ZIPが壊れています', 'zip-name': 'ZIPの中に使えない名前のファイルがあります', 'zip-big': 'ZIPの中身が大きすぎます', 'zip-many': 'ZIPの中のファイルが多すぎます', 'no-manifest': 'Living OceanのZIPではないか、中身が壊れています', newer: '新しい版で作られたZIPです。Living Oceanを最新にしてください', 'asset-missing': 'ZIPの中の画像か音が足りません', artwork: 'ZIPの中の作品の情報が正しくありません',
};
const bus = new Bus('manager', hear), store = new Store((kind, body) => bus.send('show', kind, body));
const S = { project: null, artworks: [], session: null, status: null, heard: 0, tab: 'works', desk: null, picked: new Set(), kind: '', state: '', events: [], dirty: false, space: null };
const urls = new Map();                        // 素材の id → 表示用URL
let win = null, saving = 0;

// ---------- 保存 ----------
async function act(job, retry = true) {
  saving++; paintSaved();
  try { const out = await job(); S.dirty = false; if (out?.project?.id === S.project?.id) { S.project = out.project; S.session = out.session; } return out; } catch (e) {
    console.error(e); S.dirty = true;
    banner(e?.name === 'QuotaExceededError' ? '端末の空きが足りず、保存できませんでした。' : '保存できませんでした。今の変更はまだ残っていません。', [retry && ['もう一度保存', () => { banner(); act(job).then(refresh); }], ['ZIPで控えを取る', backup]]); return null;
  } finally { saving--; paintSaved(); }
}
function paintSaved() { $('saved').textContent = S.dirty ? '未保存の変更があります' : saving ? '保存中…' : 'すべて保存済み'; $('saved').className = S.dirty ? 'warn' : ''; }
async function refresh() {
  const d = await store.load(S.project.id); if (!d.project) return; Object.assign(S, d); $('event-name').textContent = S.project.name; document.title = `管理画面｜${S.project.name}`;
  const used = new Set(S.artworks.flatMap((a) => [...Object.values(a.assets || {}), ...Object.values(a.draft?.assets || {})])); if (S.project.logo.asset) used.add(S.project.logo.asset); wall();
  for (const [k, u] of urls) if (!used.has(k)) { URL.revokeObjectURL(u); urls.delete(k); } for (const id of S.picked) if (!S.artworks.some((a) => a.id === id)) S.picked.delete(id);
  paint(); desk.push(true);
}
function picture(id, alt = '') { const img = h('img', { alt, loading: 'lazy', decoding: 'async' }); if (urls.has(id)) img.src = urls.get(id); else if (id) store.asset(id).then((b) => { if (!b) return; if (!urls.has(id)) urls.set(id, URL.createObjectURL(b)); img.src = urls.get(id); }); return img; }
const set = async (patch) => { Object.assign(S.project, patch); await act(() => store.settings(S.project.id, patch)); paint(); desk.push(true); };
// 黒画面などは、保存を待たずにまず上映へ伝える
const mode = (patch) => { bus.send('show', 'urgent', { projectId: S.project.id, patch }); return set(patch); };

// ---------- 上映ウィンドウとの連絡 ----------
const connected = () => S.status && Date.now() - S.heard < 4500;
let lastSave = 0, lastKey = '', lastSync = 0;
function hear(m) {
  if (m.kind === 'audition-failed') return say('この音は再生できませんでした');
  if (m.kind === 'bye') { if (m.session && m.projectId === S.project?.id) store.saveSession(m.projectId, m.session).catch(() => {}); S.status = null; paintNow(); desk.push(true); if (S.tab === 'show') paint(); return; }
  if (m.kind !== 'status' || !S.project) return;
  const fresh = !connected(); S.status = m; S.heard = Date.now();
  if (m.projectId !== S.project.id) { if (Date.now() - lastSync > 2500) { lastSync = Date.now(); bus.send('show', 'switch', { projectId: S.project.id }); } return; }
  if (m.applied < S.project.revision && Date.now() - lastSync > 2500) { lastSync = Date.now(); bus.send('show', 'resync', { projectId: S.project.id }); }
  const key = m.session.cursor + JSON.stringify(m.states), now = Date.now();
  if (key !== lastKey || now - lastSave > 5000) { const moved = key !== lastKey; lastKey = key; lastSave = now; store.saveSession(S.project.id, m.session).then((o) => { if (o.project.id === S.project.id) S.session = o.session; if (moved && S.tab === 'works') paintStates(); }).catch(() => { S.dirty = true; paintSaved(); }); }
  paintNow(); desk.push(); if (S.tab === 'show') paintMeter(); if (S.tab === 'sound' && fresh) paint();
}
setInterval(() => { paintNow(); }, 1000);
function openShow() {
  const o = S.project.output, k = Math.min(1, screen.availWidth * 0.9 * devicePixelRatio / o.w, screen.availHeight * 0.85 * devicePixelRatio / o.h), w = Math.round(o.w * k / devicePixelRatio), hh = Math.round(o.h * k / devicePixelRatio);
  // 同じ名前の窓があれば、読み込み直さずにそれを使う
  win = window.open('', 'living-ocean-show', `popup,width=${w},height=${hh}`);
  if (!win) return banner('上映ウィンドウを開けませんでした。アドレスバーの右端にある「ポップアップがブロックされました」から、このページを許可して、もう一度押してください。', [['閉じる', () => banner()]]);
  try { if (!/show\.html/.test(win.location.href)) win.location.href = new URL('show.html', location.href).href; } catch { win.location.href = new URL('show.html', location.href).href; } win.focus(); banner();
}
// 上映ウィンドウを閉じる。続きは保存され、次に開いた時はそこから始まる
async function endShow() {
  if (!await ask({ title: '上映を終了しますか？', text: '上映ウィンドウを閉じます。作品は残り、次に開くと続きから始まります。', ok: '上映を終了' })) return; await closeShow();
}
async function closeShow() {
  bus.send('show', 'close', {}); const until = Date.now() + 2500; while (S.status && Date.now() < until) await new Promise((r) => setTimeout(r, 100));
  if (S.status) { try { win?.close(); } catch { /* 下で案内する */ } await new Promise((r) => setTimeout(r, 1200)); }
  if (connected()) banner('上映ウィンドウを閉じられませんでした。上映ウィンドウを選んで、Windowsは Ctrl+W、Macは Command+W で閉じてください。', [['閉じる', () => banner()]]); else { win = null; say('上映を終了しました'); }
}
function paintNow() {
  const on = connected(), s = S.status, p = S.project; if (!p) return; const box = $('now').parentElement; $('open-show').textContent = on ? '上映ウィンドウを前に出す' : '上映ウィンドウを開く'; $('end-show').hidden = !on;
  box.classList.toggle('alert', !on && !!s || on && (s.hidden || s.lost));
  if (!on) { $('now').textContent = s ? '上映ウィンドウから応答がありません' : '上映ウィンドウは開いていません'; $('now-more').textContent = s ? '隠れているか、閉じています。開き直すと続きから始まります' : `登録 ${count('approved')}点・登場待ち ${S.session?.queue.length || 0}点`; } else {
    $('now').textContent = s.lost ? '映像を準備し直しています' : s.hidden ? '上映ウィンドウが隠れています' : { play: '上映中', pause: '一時停止中', test: 'テストパターン表示中', black: '黒画面' }[s.mode] + (s.sound.allowed ? '' : '（音はまだ出ません）');
    $('now-more').textContent = `${s.counts.works}点が登場中・待ち ${s.queue.length}点・${s.fps || '–'} fps${s.sound.allowed ? '' : '・上映ウィンドウを1回クリックすると音が出ます'}`;
  }
  for (const b of $('modes').children) b.setAttribute('aria-pressed', b.dataset.mute !== undefined ? p.mute : p.mode === b.dataset.mode);
}
const count = (st) => S.artworks.filter((a) => a.status === st).length;
const stateOf = (a) => connected() && S.status.projectId === S.project.id && S.status.states[a.id] || (S.session.queue.some((q) => q.id === a.id) ? 'queue' : !connected() ? (S.session.live.find((l) => l.id === a.id)?.state || 'kept') : 'kept');

// ---------- 画面 ----------
function banner(text, buttons = []) { const b = $('banner'); b.hidden = !text; b.replaceChildren(...(text ? [h('span', {}, text), ...buttons.filter(Boolean).map(([t, f]) => h('button', { onclick: f }, t))] : [])); }
function tabs() { const wait = S.artworks.filter((a) => a.status === 'review' || a.status === 'fix' || a.status === 'failed' || a.draft).length; $('tabs').replaceChildren(...TABS.map(([k, t]) => h('button', { type: 'button', role: 'tab', 'aria-selected': S.tab === k, onclick: () => { S.tab = k; $('main').scrollTop = 0; if (k === 'events') loadEvents(); paint(); } }, t, k === 'works' && wait ? h('i', { title: '確認が必要な作品' }, String(wait)) : null, k === 'tablet' && waiting().length ? h('i', { title: '許可を待っている端末' }, String(waiting().length)) : null))); }
function paint() { if (!S.project) return; if (S.tab !== 'warp') warpPage.leave(); tabs(); if (S.tab === 'warp' && warpPage.el?.isConnected) { warpPage.page(); return paintNow(); } const top = $('main').scrollTop, active = document.activeElement?.dataset?.keep; $('main').replaceChildren(...PAGES[S.tab]().filter(Boolean)); $('main').scrollTop = top; if (active) $('main').querySelector(`[data-keep="${active}"]`)?.focus(); paintNow(); }
const speciesName = (t) => t ? theme.SPECIES[t].ja : '種類不明', number = (a) => String(a.number).padStart(3, '0');

const PAGES = {
  works() {
    const wait = S.artworks.filter((a) => a.status !== 'approved' || a.draft), ready = wait.filter((a) => a.status === 'review' || a.draft), chosen = ready.filter((a) => S.picked.has(a.id)), done = S.artworks.filter((a) => a.status === 'approved');
    return [
      h('section', {}, h('div', { class: 'drop' }, h('b', {}, '描いた作品を読み込む'), h('span', {}, '写真、スキャン、Goodnotesで書き出したPDFを、ここに置いてください（JPEG・PNG・PDF、まとめて可）'), h('button', { class: 'white', onclick: () => pickFiles('image/*,.pdf,application/pdf', true).then(take) }, 'ファイルを選ぶ')),
        h('div', { class: 'row', style: 'margin-top:12px' }, h('label', { class: 'check' }, h('input', { type: 'checkbox', id: 'auto-approve', checked: !!S.project.autoApprove, onchange: (e) => set({ autoApprove: e.target.checked }) }), h('b', {}, '自動で承認する')), h('span', { class: 'soft' }, S.project.autoApprove ? '読み取れた作品は、確認なしでそのまま海に入ります。読み取りに問題がある作品は、ここに残ります' : 'オンにすると、これから読み込む作品が確認なしで海に入ります'))),
      wait.length ? h('section', {}, h('div', { class: 'head' }, h('h2', {}, '承認待ち'), h('span', { class: 'count' }, `${wait.length}点`), h('span', { class: 'grow' }),
        ready.length ? h('button', { onclick: () => { const all = chosen.length === ready.length; for (const a of ready) all ? S.picked.delete(a.id) : S.picked.add(a.id); paint(); } }, chosen.length === ready.length ? '選択をやめる' : '確認待ちをすべて選ぶ') : null,
        h('button', { class: 'white', disabled: !chosen.length, onclick: () => approve(chosen.map((a) => a.id)) }, `選んだ${chosen.length || ''}点を承認`)),
        h('div', { class: 'cards' }, ...wait.map(card))) : null,
      h('section', {}, h('div', { class: 'head' }, h('h2', {}, '登録した作品'), h('span', { class: 'count', id: 'shown-count' }), h('span', { class: 'grow' }),
        h('select', { 'aria-label': '種類で絞り込む', onchange: (e) => { S.kind = e.target.value; paint(); } }, h('option', { value: '' }, 'すべての種類'), ...theme.ORDER.map((t) => h('option', { value: t, selected: S.kind === t }, speciesName(t)))),
        h('select', { 'aria-label': '状態で絞り込む', onchange: (e) => { S.state = e.target.value; paint(); } }, h('option', { value: '' }, 'すべての状態'), h('option', { value: 'live', selected: S.state === 'live' }, '登場中'), h('option', { value: 'queue', selected: S.state === 'queue' }, '登場待ち'), h('option', { value: 'kept', selected: S.state === 'kept' }, '保管中')),
        h('button', { disabled: !done.some((a) => stateOf(a) === 'kept'), onclick: async () => { const r = await act(() => store.again(S.project.id, done.filter((a) => stateOf(a) === 'kept' && (!S.kind || a.type === S.kind)).map((a) => a.id))); if (r) say(`${r.value.length}点を待ち列に並べました`); refresh(); } }, '保管中をすべて再登場')),
        done.length ? h('div', { class: 'list', id: 'list' }, ...done.filter(passes).map(item)) : h('p', { class: 'soft' }, '承認した作品がここに並び、登録順に海へ入ります。'))];
  },
  phone() {
    const p = S.project, r = p.remote || {}, code = S.code && parseCode(S.code), st = { off: '受け付けていません', connecting: 'つないでいます…', on: '受付中', lost: '中継所につながりません。つなぎ直しています…', replaced: '別の管理画面が受け付けています' }[remote.state];
    const connect = h('section', {}, h('h2', {}, '中継所'), h('p', { class: 'soft' }, 'スマホから送った写真は、中継所を通ってこのパソコンに届きます。中継所に写真は残りません。接続コードは、ほかの人に見せないでください。'), h('div', { class: 'row' }, h('button', { onclick: setCode }, code ? '接続コードを変える' : '接続コードを入れる'), code ? h('span', { class: 'soft' }, new URL(code.origin).host) : null));
    if (!code) return [h('section', {}, h('h2', {}, 'スマホ受付'), h('p', {}, '参加者がQRコードを読み、台紙を撮って、そのまま海へ送れます。インターネットが必要です。初めに、中継所の接続コードを入れてください。')), connect];
    const url = r.room && phoneUrl(S.code, r.room);
    return [h('section', {}, h('div', { class: 'head' }, h('h2', {}, 'スマホ受付'), h('span', { class: `tag${r.on && remote.state !== 'on' ? ' warn' : ''}`, id: 'phone-state' }, st)), h('div', { class: 'cols' }, h('div', {},
      h('div', { class: 'field' }, h('span', {}, '受付'), h('div', { class: 'seg' }, h('button', { 'aria-pressed': !r.on, onclick: () => phone({ on: false }) }, '止める'), h('button', { id: 'phone-on', 'aria-pressed': !!r.on, onclick: () => phone({ on: true, room: r.room || newRoom() }) }, '受け付ける'))),
      h('div', { class: 'field' }, h('span', {}, '届いた作品'), h('div', {}, p.autoApprove ? '自動で承認し、そのまま海に入ります' : '「作品」の承認待ちに並びます')),
      h('div', { class: 'field' }, h('span', {}, '自動承認'), h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: !!p.autoApprove, onchange: (e) => set({ autoApprove: e.target.checked }) }), '自動で承認する')),
      p.autoApprove ? h('p', { class: 'warn', style: 'margin-top:12px' }, 'QRコードを知っている人の絵は、確認なしで映ります。台紙の目印がない写真は断りますが、描かれた内容までは確かめられません。') : null,
      h('p', { class: 'soft', style: 'margin-top:12px' }, '目印を読めない写真は保存せず、送った人に撮り直しをお願いします。')),
      url ? h('div', {}, darkQr(Object.assign(qr(url, 280), { id: 'qr' })), h('div', { class: 'row', style: 'margin-top:14px' }, h('button', { onclick: () => bigQr(url) }, '大きく表示'), h('button', { onclick: () => qr(url, 1480).toBlob((b) => saveFile(b, 'LivingOcean_QR.png')) }, '画像を保存'), h('button', { onclick: async () => { if (await ask({ title: 'QRコードを作り直しますか？', text: '今のQRコードは使えなくなります。印刷して貼っている時は、貼り替えてください。', ok: '作り直す' })) phone({ on: !!r.on, room: newRoom() }); } }, '作り直す'))) : null)), connect];
  },
  tablet: () => deskPanel(),
  show() {
    const p = S.project, o = p.output, max = S.status?.max || 16384;
    const field = (name, ...c) => h('div', { class: 'field' }, h('span', {}, name), h('div', { class: 'row' }, ...c));
    const pick = (kind, w, hh) => set({ output: { kind, w, h: hh } });
    return [h('div', { class: 'cols' }, h('section', {}, h('h2', {}, '出力'), h('p', { class: 'soft' }, 'プロジェクターやMadMapperに渡す映像の大きさです。作品の形は、比率を変えても伸びません。'),
      field('比率', h('div', { class: 'seg' }, ...Object.keys(SIZES).map((k) => h('button', { 'aria-pressed': o.kind === k, onclick: () => pick(k, ...SIZES[k][0]) }, k)), h('button', { 'aria-pressed': o.kind === 'free', onclick: () => pick('free', o.w, o.h) }, '自由'))),
      SIZES[o.kind] ? field('大きさ', h('select', { 'aria-label': '大きさ', onchange: (e) => pick(o.kind, ...e.target.value.split('x').map(Number)) }, ...SIZES[o.kind].map(([w, hh]) => h('option', { value: `${w}x${hh}`, selected: o.w === w, disabled: w > max || hh > max }, `${w} × ${hh}`)))) :
        field('大きさ', h('input', { type: 'number', id: 'ow', value: o.w, min: 64, max, 'aria-label': '幅' }), '×', h('input', { type: 'number', id: 'oh', value: o.h, min: 64, max, 'aria-label': '高さ' }), h('button', { onclick: () => { const w = +$('ow').value, hh = +$('oh').value, bad = sizeError(w, hh, max); if (bad) say(bad); else pick('free', w, hh); } }, '反映')),
      h('h2', { style: 'margin-top:36px' }, '画質と数'),
      field('画質', h('div', { class: 'seg' }, ...Object.entries(PRESETS).map(([k, q]) => h('button', { 'aria-pressed': p.quality === k, onclick: () => set({ quality: k, cap: q.cap }) }, q.ja)))),
      field('同時に出る数', h('input', { type: 'number', value: p.cap, min: 1, max: 80, 'data-keep': 'cap', 'aria-label': '同時に出る数', onchange: (e) => { const v = Math.round(+e.target.value); if (v >= 1 && v <= 80) set({ cap: v }); else { say('1から80の間で入れてください'); e.target.value = p.cap; } } }), h('span', { class: 'soft' }, '体まで')),
      field('生き物の大きさ', h('input', { type: 'range', min: 30, max: 150, step: 5, value: Math.round((p.size || 1) * 100), id: 'size', style: 'width:min(260px,50vw)', 'data-keep': 'size', 'aria-label': '生き物の大きさ', oninput: (e) => { e.target.nextElementSibling.textContent = `${e.target.value}％`; }, onchange: (e) => set({ size: e.target.value / 100 }) }), h('span', {}, `${Math.round((p.size || 1) * 100)}％`), p.size && p.size !== 1 ? h('button', { onclick: () => set({ size: 1 }) }, '100％に戻す') : null),
      field('負荷の自動調整', h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: p.auto, onchange: (e) => set({ auto: e.target.checked }) }), '重い時に、少しずつ軽くする')),
      field('見本の生き物', h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: p.samples, onchange: (e) => set({ samples: e.target.checked }) }), '作品が集まるまで、見本を泳がせる'))),
    h('section', {}, h('h2', {}, '今の様子'), h('dl', { id: 'meter' }), h('h3', { style: 'margin-top:32px' }, '会場での手順'), h('ol', {},
      h('li', {}, '「上映ウィンドウを開く」を押し、開いた画面を投影する画面へ動かします。'), h('li', {}, 'お客さんに見せる前に、上映ウィンドウを1回クリックします。これで音が出るようになります。'), h('li', {}, 'プロジェクターへ直接出す時は、上映ウィンドウでFキーを押すかダブルクリックすると、全画面になります。'), h('li', {}, 'MadMapperを使う時は、6.2以降の「Window Grabber」で上映ウィンドウを選びます。「テスト」で円がまん丸に見えるか、四隅が欠けていないかを確かめ、壁への合わせ込みはMadMapper側で行います。'), h('li', {}, 'MadMapperを使わない時は、「メッシュワーピング」で壁の形に合わせられます（プロジェクター1台の時）。'), h('li', {}, '上映ウィンドウは、最小化したり、ほかの画面で完全に隠したりしないでください。映像が止まります。'))))];
  },
  look() {
    const p = S.project, l = p.logo, seg = (k, opts) => h('div', { class: 'seg' }, ...opts.map(([v, t]) => h('button', { 'aria-pressed': l[k] === v, onclick: () => set({ logo: { ...l, [k]: v } }) }, t)));
    return [h('section', {}, h('h2', {}, '背景'), h('p', { class: 'soft' }, '切り替えても、泳いでいる作品と待ち列はそのままです。'), h('div', { class: 'bgs' }, ...Object.entries(theme.BACKGROUNDS).map(([k, b]) => h('button', { 'aria-pressed': p.background === k, onclick: () => set({ background: k }) }, h('img', { src: `media/bg-${k}.webp`, alt: '' }), h('span', {}, b.ja, h('small', {}, b.en)))))),
      building(),
      h('section', {}, h('h2', {}, 'ロゴ'), h('p', { class: 'soft' }, '主催者やイベントのロゴを、映像に重ねて出せます。背景が透明なPNGかSVGがきれいです。'), h('div', { class: 'cols' }, h('div', {},
        h('div', { class: 'field' }, h('span', {}, '画像'), h('div', { class: 'row' }, l.asset ? h('span', { style: 'display:grid;place-items:center;width:150px;height:64px;padding:6px;background:#07406e' }, Object.assign(picture(l.asset), { style: 'max-width:100%;max-height:52px' })) : null, h('button', { onclick: setLogo }, l.asset ? '差し替える' : '画像を選ぶ'), l.asset ? h('button', { onclick: async () => { await act(() => store.setFile(p.id, 'logo', null, null)); refresh(); } }, '外す') : null)),
        h('div', { class: 'field' }, h('span', {}, '表示'), h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: l.show, onchange: (e) => set({ logo: { ...l, show: e.target.checked } }) }), 'ロゴを出す')),
        h('div', { class: 'field' }, h('span', {}, '位置'), h('div', { class: 'row' }, seg('x', [['left', '左'], ['center', '中央'], ['right', '右']]), seg('y', [['top', '上'], ['center', '中央'], ['bottom', '下']]))),
        h('div', { class: 'field' }, h('span', {}, '大きさ'), h('input', { type: 'range', min: 3, max: 60, value: Math.round(l.size * 100), 'aria-label': 'ロゴの大きさ', 'data-keep': 'logo', onchange: (e) => set({ logo: { ...l, size: e.target.value / 100 } }) })))))];
  },
  warp: () => [warpPage.page()],
  sound() {
    const p = S.project, NAMES = { bgm: ['BGM', 'くり返し流れます。曲を替えると、なめらかに切り替わります。'], ambient: ['環境音', 'BGMとは別にくり返し流れます。背景を替えても止まりません。'], splash: ['登場の音', '作品が海に入るたびに、1回鳴ります。'] }, e = S.status?.sound?.errors || {};
    return [h('section', {}, h('h2', {}, '音'), h('p', {}, 'はじめは無音です。MP3・WAV・M4Aを登録すると流れます。', h('b', {}, '会場で流すために必要な権利があるか、登録する前に確かめてください。')), h('p', { class: 'soft' }, connected() ? '試聴の音は、上映ウィンドウ（会場のスピーカー）から出ます。お客さんがいる時は気をつけてください。' : '上映ウィンドウが開いていないので、試聴の音はこの画面から出ます。')),
      h('div', { class: 'cols' }, ...Object.entries(NAMES).map(([k, [name, text]]) => { const s = p.sound[k], put = (x) => set({ sound: { ...p.sound, [k]: { ...s, ...x } } }); return h('section', {}, h('h3', {}, name), h('p', { class: 'soft' }, text), e[k] ? h('p', { class: 'warn' }, '上映ウィンドウで再生できませんでした。別の形式で登録し直してください。') : null,
        h('div', { class: 'field' }, h('span', {}, '音源'), h('div', { class: 'row' }, h('span', {}, s.asset ? s.name || '登録済み' : 'なし'))), h('div', { class: 'field' }, h('span', {}, '音量'), h('input', { type: 'range', min: 0, max: 100, value: Math.round(s.volume * 100), 'data-keep': 'v' + k, 'aria-label': `${name}の音量`, onchange: (ev) => put({ volume: ev.target.value / 100 }) })), h('div', { class: 'field' }, h('span', {}, '消音'), h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: s.mute, onchange: (ev) => put({ mute: ev.target.checked }) }), 'この音だけ消す')),
        h('div', { class: 'row', style: 'margin-top:14px' }, h('button', { onclick: () => setSound(k, name) }, s.asset ? '差し替える' : '音源を選ぶ'), s.asset ? h('button', { onclick: () => audition(s, false) }, '試聴') : null, s.asset && k !== 'splash' ? h('button', { onclick: () => audition(s, true) }, 'つなぎ目を試聴') : null, s.asset ? h('button', { onclick: () => audition(null) }, '止める') : null, s.asset ? h('button', { onclick: async () => { await act(() => store.setFile(p.id, 'sound', k, null)); refresh(); } }, '外す') : null)); }))];
  },
  sheets() {
    const url = (t) => `sheets/LivingOcean_${t}.pdf`, buttons = (t) => h('div', { class: 'row' }, h('button', { onclick: () => print(url(t)) }, '印刷'), h('button', { onclick: () => h('a', { href: url(t), download: `LivingOcean_${t}.pdf` }).click() }, 'PDFをダウンロード'));
    return [h('section', {}, h('div', { class: 'head' }, h('h2', {}, '台紙'), h('span', { class: 'count' }, 'A4横・7種類'), h('span', { class: 'grow' }), h('span', {}, '全7種をまとめて'), buttons('all')), h('p', {}, '印刷する時は、拡大・縮小を「100％」か「実際のサイズ」にしてください。四隅の黒い目印が欠けたり、上から塗られたりすると、自動で読み取れません。'), h('p', { class: 'soft' }, 'Goodnotesで描く時は、PDFのまま読み込み、描いたページを注釈ごとPDFで書き出してください。'), h('div', { class: 'sheets', style: 'margin-top:22px' }, ...theme.ORDER.map((t) => h('div', {}, h('img', { src: `sheets/${t}.webp`, alt: `${speciesName(t)}の台紙`, width: 842, height: 595 }), h('h3', {}, speciesName(t), h('span', {}, `LO-${t.toUpperCase()} v${theme.LATEST}`)), buttons(t)))))];
  },
  events() {
    const sp = S.space; return [h('section', {}, h('div', { class: 'head' }, h('h2', {}, 'イベント'), h('span', { class: 'grow' }), h('button', { onclick: restore }, 'ZIPから読み込む'), h('button', { class: 'white', onclick: async () => { const n = await ask({ title: '新しいイベント', input: '', label: 'イベントの名前', ok: '作る' }); if (n) { const p = await act(() => store.create(n, S.project)); if (p) await change(p.id); } } }, '新しいイベント')), h('p', { class: 'soft' }, '作品・音・設定は、イベントごとに分けて保存されます。切り替えると、前のイベントの映像と音は止まります。'),
      h('ul', { class: 'events' }, ...S.events.map((e) => h('li', {}, h('b', {}, e.name), h('span', { class: 'soft' }, `作品 ${e.works}点・${new Date(e.updatedAt).toLocaleString('ja-JP', { dateStyle: 'medium', timeStyle: 'short' })}`), h('span', { class: 'grow' }), e.id === S.project.id ? h('span', { class: 'tag' }, '使用中') : h('button', { onclick: () => change(e.id) }, '切り替える'), h('button', { onclick: async () => { const n = await ask({ title: '名前を変える', input: e.name, label: 'イベントの名前', ok: '変える' }); if (n) { await act(() => store.settings(e.id, { name: n })); await refresh(); loadEvents(); } } }, '名前'), h('button', { onclick: () => backup(e.id) }, 'ZIPで保存'), h('button', { onclick: () => erase(e) }, '全消去'))))),
      h('section', {}, h('h2', {}, '保存場所'), h('p', {}, '作品はこの端末の、このブラウザの中だけに保存されます。インターネットへは送りません（「スマホ受付」を使う時だけ、参加者の写真が中継所を通って届きます）。別の端末で使う時や会場へ移る前に、「ZIPで保存」で控えを取ってください。'), sp ? h('p', { class: 'soft' }, `使用中 ${size(sp.usage)}・使える量の目安 ${size(sp.quota)}${sp.kept ? '・自動で消されない設定です' : '・空きが少なくなると、ブラウザが自動で消すことがあります'}`) : null),
      h('section', {}, h('h2', {}, 'インターネットのない会場で使う'), h('p', {}, '必要なものをすべて入れたオフライン版を、先にダウンロードしておきます。中の「はじめに読んでください」に起動の手順があります。オフライン版とこのページは保存場所が別なので、作品はZIPで移してください。'), h('button', { onclick: (ev) => offline(ev.target) }, 'オフライン版をダウンロード'))];
  },
};
const SIZES = { '16:9': [[1920, 1080], [1280, 720], [2560, 1440], [3840, 2160]], '4:3': [[1600, 1200], [1024, 768], [1400, 1050], [2880, 2160]], '21:9': [[2560, 1080], [3440, 1440], [5040, 2160]], '32:9': [[3840, 1080], [5120, 1440], [7680, 2160]], '9:16': [[1080, 1920], [720, 1280], [2160, 3840]] };
export function sizeError(w, hh, max = 16384) { if (!Number.isInteger(w) || !Number.isInteger(hh) || w < 64 || hh < 64) return '幅と高さは、64以上の整数で入れてください'; if (w > max || hh > max) return `この端末では、1辺${max}画素までです`; if (w * hh > 7680 * 2160) return '画素が多すぎます。合計1,658万画素（7680×2160）までにしてください'; if (w / hh > 12 || hh / w > 12) return '細長すぎます。縦横の比は12倍までにしてください'; return ''; }

function card(a) {
  const d = a.draft, asset = (d || a).assets, ok = a.status === 'review' || d, problems = d ? [] : a.status === 'failed' ? [a.error?.code || 'unknown'] : a.place?.problems || [];
  const state = d ? '差し替えの確認待ち' : { waiting: '待機', converting: '変換中', fix: '要修正', failed: '読めません', review: '確認待ち' }[importer.now === a.id ? 'converting' : a.status], edit = () => editor(a);
  return h('article', { class: `card${S.picked.has(a.id) ? ' on' : ''}${problems.length ? ' bad' : ''}` }, h('button', { class: 'pair', type: 'button', disabled: !asset?.source, onclick: edit, 'aria-label': '大きく見て直す' }, h('span', {}, asset?.source ? picture(asset.source, '原稿') : h('em', {}, state)), h('span', {}, asset?.thumb ? picture(asset.thumb, '切り抜き') : h('em', {}, problems.length ? '切り抜けません' : '…'))),
    h('div', { class: 'body' }, h('div', { class: 'top' }, ok ? h('input', { type: 'checkbox', checked: S.picked.has(a.id), 'aria-label': `${number(a)}を選ぶ`, onchange: (e) => { e.target.checked ? S.picked.add(a.id) : S.picked.delete(a.id); paint(); } }) : null, h('b', {}, `${number(a)} ${a.type ? speciesName((d || a).type) : ''}`), h('span', { title: a.label }, a.label || ''), h('span', { class: 'grow' }), h('i', { class: `tag${problems.length ? ' warn' : ''}`, style: 'font-style:normal' }, state)),
      ...problems.map((p) => h('p', { class: 'warn' }, ERRORS[p] || ERRORS.unknown)),
      h('div', { class: 'row' }, ok ? h('button', { class: 'small', onclick: () => approve([a.id]) }, '承認') : null, asset?.source ? h('button', { class: 'small', onclick: edit }, '修正') : null, a.status === 'failed' ? h('button', { class: 'small', onclick: async () => { await act(() => store.change(S.project.id, 'retry', [a.id], async ({ t }) => { const x = await t.artworks.get(a.id); x.status = 'waiting'; x.error = null; await t.artworks.put(x); }, { quiet: true })); await refresh(); importer.run(); } }, '再試行') : null, a.status === 'waiting' ? null : h('button', { class: 'small', onclick: async () => { if (d) { await act(() => store.discardDraft(S.project.id, a.id)); return refresh(); } remove([a]); } }, d ? '差し替えをやめる' : '削除'))));
}
const passes = (a) => (!S.kind || a.type === S.kind) && (!S.state || (S.state === 'live' ? !['queue', 'kept'].includes(stateOf(a)) : stateOf(a) === S.state));
function item(a) { return h('div', { class: 'item', 'data-id': a.id }, h('button', { class: 'pic', type: 'button', title: '大きく見て直す', onclick: () => editor(a) }, picture(a.assets.thumb, speciesName(a.type))), h('div', { class: 't' }, h('b', {}, number(a)), h('span', {}, speciesName(a.type))), h('div', { class: 's' }), h('div', { class: 'row' }, h('button', { class: 'small', 'data-again': '', onclick: async () => { if (stateOf(a) !== 'kept') { await act(() => store.exit(S.project.id, [a.id])); return refresh(); } const r = await act(() => store.again(S.project.id, [a.id])); if (r && !r.value.length) say('すでに登場しているか、待ち列に並んでいます'); await refresh(); } }, '再登場'), h('button', { class: 'small', onclick: () => remove([a]) }, '削除'))); }
// 状態の文字だけを書き換える（1秒ごとに全部は作り直さない）
function paintStates() { const box = $('list'); if (S.state && box) { const now = S.artworks.filter((a) => a.status === 'approved' && passes(a)).map((a) => a.id).join(); if (now !== [...box.children].map((e) => e.dataset.id).join()) return paint(); } const by = new Map(S.artworks.map((a) => [a.id, a])); let n = 0; for (const el of box?.children || []) { const s = stateOf(by.get(el.dataset.id)), t = el.querySelector('.s'); t.textContent = S.status?.failed?.includes(el.dataset.id) ? '画像を読めず表示できません' : STAGE[s]; t.classList.toggle('live', !['queue', 'kept'].includes(s)); const go = el.querySelector('[data-again]'), name = s === 'kept' ? '再登場' : '退場'; if (go.textContent !== name) go.textContent = name; go.disabled = s === 'leaving'; n++; } const c = $('shown-count'); if (c) c.textContent = `${n}点`; }
{ const old = PAGES.works; PAGES.works = () => { queueMicrotask(paintStates); return old(); }; const show = PAGES.show; PAGES.show = () => { queueMicrotask(paintMeter); return show(); }; }
function paintMeter() { $('meter')?.replaceChildren(...meterRows().flatMap(([a, b]) => [h('dt', {}, a), h('dd', {}, b)])); }
function meterRows() {
  const s = S.status, on = connected(), rows = on ? [['なめらかさ', `${s.fps || '–'} fps（目標 30）`], ['登場中', `${s.counts.works}点${s.counts.samples ? `＋見本 ${s.counts.samples}` : ''}（上限 ${s.cap}）`], ['登場待ち', `${s.queue.length}点`], ['内部で描く大きさ', s.inner?.join(' × ')], ['出力の大きさ', s.output.join(' × ')], ['画面に出ている大きさ', `${s.shown.join(' × ')}${s.shown[0] < s.output[0] - 2 ? '（縮小表示）' : ''}`], ['画質の段階', `${PRESETS[s.quality].ja}${s.level ? `から${s.level}段下げています` : '（そのまま）'}`], ['音', s.sound.allowed ? '出せます' : 'まだ出せません（上映ウィンドウをクリック）'], ['全画面', s.full ? 'はい' : 'いいえ'], ['描画装置', s.gpu]] : [['上映ウィンドウ', s ? '応答がありません' : '開いていません']];
  const log = on && s.log?.length ? [['画質を変えた記録', s.log.slice(-4).map((l) => `${new Date(l.at).toLocaleTimeString('ja-JP')} ${l.fps}fps→${l.level}段`).join('、')]] : []; return [...rows, ...log].map(([a, b]) => [a, String(b ?? '–')]);
}

// ---------- 操作 ----------
const approve = async (ids) => { const r = await act(() => store.approve(S.project.id, ids)); for (const id of ids) S.picked.delete(id); if (r) say(`${r.value.length}点を承認しました`); await refresh(); };
async function remove(list) { if (!await ask({ title: `${number(list[0])} ${speciesName(list[0].type)}を削除しますか？`, text: '原稿と切り抜きも消えます。元には戻せません。上映中なら、画面からも消えます。', ok: '削除する' })) return; await act(() => store.remove(S.project.id, list.map((a) => a.id))); refresh(); }
const importer = new Importer({ store, project: () => S.project, changed: refresh, guard: act, errors: ERRORS, say, ready: async (id, work) => { if (S.project.id !== id || !S.project.autoApprove) return null; const r = await act(() => store.approve(id, [work])); return r?.value.length ? { status: 'approved', number: S.artworks.find((a) => a.id === work)?.number } : null; } });
async function take(files) { if (files.length) { S.tab = 'works'; await importer.add(files); } }
function editor(a) { openEditor({ art: a, theme, store, errors: ERRORS, redo: (x) => importer.ask('redo', x), save: async (result, tone, yes) => { const r = await act(() => store.redone(S.project.id, a.id, result, tone)); if (r && yes) await approve([a.id]); else await refresh(); return !!r; } }); }
// スマホ受付
const remote = new Remote({ changed: () => { if (S.tab === 'phone') paint(); paintNow(); desk.push(true); }, receive: (blob) => receive(blob, 'スマホから') });
async function receive(blob, from) {
  const { id, work } = await importer.one(blob, from); if (!work) return { code: 'saved' }; if (work.status === 'approved' || work.status === 'review') return { code: work.status, number: work.number };
  // 読めない写真は残さない。送った人に撮り直してもらう
  const why = work.status === 'failed' ? 'format' : work.place?.problems?.includes('two-sheets') ? 'two' : work.place?.problems?.every((p) => p === 'bent') ? 'bent' : 'sheet'; await act(() => store.remove(S.project.id, [id])); refresh(); return { code: why };
}
const syncRemote = () => { const r = S.project?.remote; if (!r?.on || !r.room || !S.code) { if (remote.state !== 'off') remote.stop(); return; } if (remote.to?.room !== r.room || remote.code !== S.code || remote.state === 'off') { remote.code = S.code; remote.start(S.code, r.room); } };
async function phone(x) { await set({ remote: { on: false, room: null, ...S.project.remote, ...x } }); syncRemote(); paint(); }
async function setCode() { const v = await ask({ title: '中継所の接続コード', text: '「https://」から始まる接続コードを、そのまま貼り付けてください。', input: '', max: 300, label: '接続コード', ok: '保存する' }); if (!v) return; if (!parseCode(v)) return void await ask({ title: '接続コードが正しくありません', text: '途中で切れていないか確かめて、もう一度貼り付けてください。', ok: '閉じる', only: true }); await act(() => store.note('relay', v)); S.code = v; syncRemote(); syncDesk(); paint(); }
function qr(text, size) { const q = qrcode(0, 'M'); q.addData(text); q.make(); const n = q.getModuleCount() + 8, k = Math.max(1, Math.floor(size / n)), c = h('canvas', { role: 'img', 'aria-label': 'スマホで読むQRコード', style: 'display:block;max-width:100%' }); c.width = c.height = n * k; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#000'; for (let y = 0; y < n - 8; y++) for (let x = 0; x < n - 8; x++) if (q.isDark(y, x)) g.fillRect((x + 4) * k, (y + 4) * k, k, k); return c; }
// 画面では黒地に白で見せる（絵は白地のまま作り、見た目だけを逆にする。保存する画像は、印刷に向く白地）
const darkQr = (c, style = '') => h('div', { class: 'qr', style }, c), flip = (box) => h('button', { onclick: (e) => { e.stopPropagation(); e.target.textContent = box.classList.toggle('light') ? '黒地に戻す' : '読めない時は、白地にする'; } }, '読めない時は、白地にする');
function bigQr(url) {
  const box = darkQr(qr(url, 1000)), d = h('dialog', { id: 'big-qr', 'aria-label': 'QRコードを大きく表示', onclick: () => d.close(), onclose: () => d.remove() }, h('b', {}, 'スマホで絵を海へ送ろう'), box, h('div', { class: 'row' }, flip(box), h('button', { onclick: () => d.close() }, '閉じる')));
  document.body.append(d); d.showModal();
}
// タブレット用管理画面：許可した端末から、権限に合う操作だけを受け付ける。接続コードと、イベントの保存・切り替え・消去、出力の大きさは渡さない
const LEVEL = { wait: '許可待ち', no: '却下', staff: '管理用', high: '高度権限' }, KIND = { ipad: 'iPad', iphone: 'iPhone', tablet: 'Androidタブレット', android: 'Androidスマホ', windows: 'Windows', mac: 'Mac' };
const levelOf = (dev) => dev && S.desk?.devices?.[dev]?.level || 'wait', deviceName = (dev) => S.desk?.devices?.[dev]?.name || KIND[desk.conns.find((c) => c.dev === dev)?.kind] || '端末';
const waiting = () => desk.conns.filter((c) => c.dev && levelOf(c.dev) === 'wait');
// 一覧：許可待ち → 接続中 → 切断中
const devices = () => [...waiting().map((c) => c.dev), ...Object.keys(S.desk?.devices || {}).sort((a, b) => desk.online(b) - desk.online(a))].map((dev) => ({ dev, no: deviceNo(dev), name: deviceName(dev), level: levelOf(dev), on: desk.online(dev) }));
async function setDevice(dev, level, name) {
  if (!S.desk || !/^[0-9a-f]{64}$/.test(dev) || !(level === null || LEVEL[level] && level !== 'wait')) return false; const all = { ...S.desk.devices }; if (level === null) delete all[dev]; else all[dev] = { name: name || deviceName(dev), level };
  S.desk = { ...S.desk, devices: all }; desk.relevel(dev); paint(); paintAsks(); return !!await act(() => store.note('desk', S.desk).then(() => ({})));
}
function paintAsks() { const b = $('asks'), list = S.project ? waiting() : []; b.hidden = !list.length; b.replaceChildren(...list.map((c) => h('div', {}, h('span', {}, `${deviceName(c.dev)}（番号 ${deviceNo(c.dev)}）が、管理画面の使用許可を待っています`), h('button', { onclick: () => setDevice(c.dev, 'staff') }, '許可する'), h('button', { onclick: () => setDevice(c.dev, 'no') }, '却下する')))); }
const warpPage = new WarpPage({ project: () => S.project, save: set, tell: (body) => bus.send('show', 'warp', body), store, act, refresh: () => refresh(), walls: () => S.project.building?.show !== false && walls.b });
const isBool = (v) => typeof v === 'boolean', within = (v, a, b) => Number.isFinite(v) && v >= a && v <= b, pickKeys = (v, rules) => v && typeof v === 'object' && Object.keys(v).length && Object.entries(v).every(([k, x]) => Object.hasOwn(rules, k) && rules[k](x));
const FILES = ['building', 'logo', 'bgm', 'ambient', 'splash'], SOUNDS = ['bgm', 'ambient', 'splash'];
// 高度権限の端末が変えられる設定。値を確かめ、保存する形に直す。だめなら null
const SETTINGS = {
  autoApprove: (v) => isBool(v) ? { autoApprove: v } : null, auto: (v) => isBool(v) ? { auto: v } : null, samples: (v) => isBool(v) ? { samples: v } : null, mute: (v) => isBool(v) ? { mute: v } : null,
  quality: (v) => Object.hasOwn(PRESETS, v) ? { quality: v, cap: PRESETS[v].cap } : null, cap: (v) => Number.isInteger(v) && within(v, 1, 80) ? { cap: v } : null, size: (v) => within(v, 0.3, 1.5) ? { size: v } : null,
  mode: (v) => ['play', 'pause', 'test', 'black'].includes(v) ? { mode: v } : null, background: (v) => Object.hasOwn(theme.BACKGROUNDS, v) ? { background: v } : null,
  logo: (v) => pickKeys(v, { show: isBool, x: (x) => ['left', 'center', 'right'].includes(x), y: (x) => ['top', 'center', 'bottom'].includes(x), size: (x) => within(x, 0.03, 0.6) }) ? { logo: { ...S.project.logo, ...v } } : null,
  building: (v) => S.project.building?.asset && pickKeys(v, { show: isBool, invert: isBool }) ? { building: { ...S.project.building, ...v } } : null,
  ...Object.fromEntries(SOUNDS.map((k) => [k, (v) => pickKeys(v, { volume: (x) => within(x, 0, 1), mute: isBool }) ? { sound: { ...S.project.sound, [k]: { ...S.project.sound[k], ...v } } } : null])),
};
const HIGH = {
  set: async ({ key, value }) => { const patch = typeof key === 'string' && Object.hasOwn(SETTINGS, key) ? SETTINGS[key](value) : null; if (!patch) return false; await (key === 'mode' || key === 'mute' ? mode(patch) : set(patch)); if (key === 'building') wall(); return !S.dirty; },
  end: async () => { if (!connected()) return false; await closeShow(); return !connected(); },
  phone: async ({ value }) => { const r = S.project.remote || {}; if (!S.code || !['on', 'off', 'remake'].includes(value)) return false; await phone(value === 'remake' ? { on: !!r.on, room: newRoom() } : { on: value === 'on', room: r.room || newRoom() }); return !S.dirty; },
  clear: async ({ key }) => { if (!FILES.includes(key)) return false; const r = await act(() => store.setFile(S.project.id, SOUNDS.includes(key) ? 'sound' : key, SOUNDS.includes(key) ? key : null, null)); await refresh(); return !!r; },
  listen: async ({ key, value }) => { if (value === 'stop') { await audition(null); return true; } const s = SOUNDS.includes(key) && S.project.sound[key]; if (!s?.asset || !connected() || !S.status.sound.allowed) return false; await audition(s, value === 'seam'); return true; },
  warp: ({ value }) => warpPage.fromTablet(value),
  // 自分の権限は変えられない（まちがえて締め出されないように）
  device: async ({ key, value }, me) => key !== me && ['no', 'staff', 'high'].includes(value) && devices().some((d) => d.dev === key) ? setDevice(key, value) : false,
};
const desk = new Desk({
  level: levelOf,
  receive: async (blob, { kind, name }) => {
    if (!kind) return receive(blob, 'タブレットから'); if (!FILES.includes(kind)) return { code: 'denied' }; let n = ''; try { n = decodeURIComponent(name).replace(/[\\/]/g, '_').slice(0, 120); } catch { /* 名前なしで続ける */ } const f = new File([blob], n || kind, { type: blob.type });
    if (kind === 'logo') return { code: /^image\/(png|jpeg|webp|svg\+xml)$/.test(f.type) && await putLogo(f) ? 'ok' : 'image' };
    if (kind === 'building') { const code = await putBuilding(f); return { code: code || 'ok' }; }
    try { await new OfflineAudioContext(2, 48000, 48000).decodeAudioData(await f.arrayBuffer()); } catch { return { code: 'sound' }; } return { code: await putSound(kind, f) ? 'ok' : 'error' };
  },
  changed: () => { if (!S.project) return; paintAsks(); tabs(); if (S.tab === 'tablet') paint(); desk.push(true); },
  meter: () => meterRows(),
  snapshot: (level) => {
    const p = S.project; if (!p) return null;
    const base = { event: p.name, phone: { on: !!p.remote?.on, room: p.remote?.room || null, state: remote.state }, auto: !!p.autoApprove, mode: p.mode, show: !!connected(),
      works: S.artworks.map((a) => { const d = a.draft, x = d || a, ok = a.status === 'review' || !!d, live = a.status === 'approved' && !d, s = live ? stateOf(a) : ''; return { id: a.id, n: number(a), name: speciesName(x.type), ok, live, s: live ? STAGE[s] : d ? '差し替えの確認待ち' : { waiting: '読み取り中', converting: '読み取り中', fix: '要修正', failed: '読めません', review: '確認待ち' }[a.status], out: live && s === 'kept', gone: s === 'leaving', busy: a.status === 'waiting' || a.status === 'converting', img: x.assets?.thumb || x.assets?.source || null, big: x.assets?.texture || x.assets?.source || null }; }) };
    if (level !== 'high') return base; const l = p.logo, b = p.building;
    const wp = warpPage.warp; return { ...base, devices: devices(), set: { warp: { on: !!wp.on, lock: !!wp.lock, mesh: wp.mesh || flat(), out: [p.output.w, p.output.h], line: !!p.guide?.asset }, mute: !!p.mute, quality: p.quality, qualities: Object.entries(PRESETS).map(([k, q]) => [k, q.ja]), cap: p.cap, size: p.size || 1, auto: !!p.auto, samples: !!p.samples, background: p.background, backgrounds: Object.entries(theme.BACKGROUNDS).map(([k, x]) => [k, x.ja]),
      logo: { asset: l.asset, name: l.name, show: !!l.show, x: l.x, y: l.y, size: l.size }, building: { asset: b?.asset || null, name: b?.name, show: !!b?.show, invert: !!b?.invert, error: b?.asset ? walls.error : '' }, sound: Object.fromEntries(SOUNDS.map((k) => { const s = p.sound[k]; return [k, { asset: !!s.asset, name: s.name, volume: s.volume, mute: !!s.mute }]; })), ears: !!connected() && !!S.status.sound.allowed } };
  },
  image: async (id, big, level) => {
    let b = null; const p = S.project, [kind, key] = id.split(':');
    if (S.artworks.some((a) => [a, a.draft].some((x) => x?.assets && Object.values(x.assets).includes(id)))) b = await store.asset(id);
    else if (kind === 'qr' && p.remote?.room === key && S.code) b = await new Promise((r) => qr(phoneUrl(S.code, key), 1000).toBlob(r));
    else if (level !== 'high') return null;
    else if (kind === 'bg' && Object.hasOwn(theme.BACKGROUNDS, key)) b = await (await fetch(`media/bg-${key}.webp`)).blob();
    else if (id && [p.logo.asset, p.building?.asset].includes(id)) b = await store.asset(id);
    if (!b) return null; const i = new Image(), u = URL.createObjectURL(b); i.src = u; try { await i.decode(); } finally { URL.revokeObjectURL(u); }
    const iw = i.naturalWidth || 600, ih = i.naturalHeight || 400, k = Math.min(1, (big ? 1400 : 360) / Math.max(iw, ih)), c = new OffscreenCanvas(Math.max(1, Math.round(iw * k)), Math.max(1, Math.round(ih * k))), g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(i, 0, 0, c.width, c.height);
    const v = new Uint8Array(await (await c.convertToBlob(kind === 'qr' ? { type: 'image/png' } : { type: 'image/webp', quality: 0.8 })).arrayBuffer()); let s = ''; for (let n = 0; n < v.length; n += 8192) s += String.fromCharCode(...v.subarray(n, n + 8192)); return { type: kind === 'qr' ? 'image/png' : 'image/webp', data: btoa(s) };
  },
  command: async (m, level, dev) => {
    const { cmd, id } = m; if (!S.project) return { ok: false };
    if (Object.hasOwn(HIGH, cmd)) { const r = level === 'high' && await HIGH[cmd](m, dev); return typeof r === 'object' && r ? r : { ok: !!r }; }
    const a = S.artworks.find((x) => x.id === id), job = { approve: () => store.approve(S.project.id, [id]), exit: () => store.exit(S.project.id, [id]), again: () => store.again(S.project.id, [id]), remove: () => store.remove(S.project.id, [id]) }[cmd];
    if (!a || !Object.hasOwn(DONE, cmd) || (cmd === 'remove' && ['waiting', 'converting'].includes(a.status))) return { ok: false }; const r = await act(job); await refresh(); if (r) say(`${deviceName(dev)}（${deviceNo(dev)}）が、${number(a)}を${DONE[cmd]}`); return { ok: !!r };
  },
});
const DONE = { approve: '承認しました', exit: '退場させました', again: '再登場させました', remove: '削除しました' };
const deskState = () => ({ off: '使っていません', connecting: 'つないでいます…', on: desk.count ? `${desk.count}台つながっています` : '待っています', lost: '中継所につながりません。つなぎ直しています…', replaced: '別の管理画面が使っています' }[desk.state]);
const syncDesk = () => { const d = S.desk; if (!d?.on || !S.code) { if (desk.state !== 'off') desk.stop(); return; } if (desk.to?.room !== d.room || desk.code !== S.code || desk.state === 'off') { desk.code = S.code; desk.start(S.code, d); } };
async function setDesk(d) { const r = await act(() => store.note('desk', d).then(() => ({}))); if (!r) return; S.desk = d; syncDesk(); paint(); }
function deskPanel() {
  const d = S.desk, code = S.code && parseCode(S.code), head = h('div', { class: 'head' }, h('h2', {}, 'タブレット用管理画面'), code ? h('span', { class: `tag${desk.state === 'lost' || desk.state === 'replaced' ? ' warn' : ''}`, id: 'desk-state' }, deskState()) : null);
  const text = h('p', {}, 'iPadやAndroidのタブレットを、管理画面として使えます。スマホでも使えます。'); if (!code) return [h('section', {}, head, text, h('p', {}, '初めに、中継所の接続コードを入れてください。スマホ受付と同じものです。'), h('button', { class: 'white', onclick: setCode }, '接続コードを入れる'))];
  const main = h('section', {}, head, text, h('p', { class: 'soft' }, 'このパソコンの管理画面は、開いたままにしてください。閉じたりスリープしたりすると、タブレットから操作できません。'),
    h('div', { class: 'field' }, h('span', {}, 'タブレット'), h('div', { class: 'seg' }, h('button', { 'aria-pressed': !d?.on, onclick: () => d?.on && setDesk({ ...d, on: false }) }, '使わない'), h('button', { id: 'desk-on', 'aria-pressed': !!d?.on, onclick: () => !d?.on && setDesk(d ? { ...d, on: true } : newDesk()) }, '使う'))),
    d?.on ? h('div', { class: 'row', style: 'margin-top:18px' }, h('button', { class: 'white', id: 'desk-qr', onclick: () => staffQr(deskUrl(S.code, d)) }, 'つなぐQRコードを出す'), h('button', { onclick: async () => { if (await ask({ title: 'タブレットのQRコードを作り直しますか？', text: '今つながっているタブレットは切れ、前のQRコードは使えなくなります。端末の許可も、全部やり直しになります。', ok: '作り直す' })) setDesk(newDesk()); } }, '作り直す')) : null,
    d?.on ? h('p', { class: 'soft', style: 'margin-top:12px' }, 'QRコードを読んだ端末は、ここで許可するまで何も見られません。参加者用のQRコードは「スマホ受付」にあります。') : null);
  if (!d?.on) return [main]; const list = devices(), b = (t, f, white) => h('button', { class: `small${white ? ' white' : ''}`, onclick: f }, t);
  const grant = async (x) => { if (await ask({ title: `${x.name}（${x.no}）に高度権限を付与しますか？`, text: '上映の停止と再開、見た目・音・スマホ受付の変更、ほかの端末の許可と却下ができるようになります。現場の責任者の端末だけに付けてください。', ok: '高度権限を付与' })) setDevice(x.dev, 'high'); };
  const rename = async (x) => { const n = await ask({ title: '端末の名前を変える', input: x.name, max: 30, label: '端末の名前', ok: '変える' }); if (n) setDevice(x.dev, x.level, n); };
  return [main, h('section', {}, h('div', { class: 'head' }, h('h2', {}, '端末'), h('span', { class: 'count' }, `${list.length}台`)), list.length ? h('ul', { class: 'events devices' }, ...list.map((x) => h('li', { 'data-dev': x.dev }, h('b', {}, x.name, h('i', {}, `番号 ${x.no}`)), h('span', { class: `tag${x.level === 'wait' ? ' warn' : ''}` }, LEVEL[x.level]), h('span', { class: 'soft' }, x.level === 'no' ? '使えません' : x.on ? '接続中' : '切断中'), h('span', { class: 'grow' }),
    ...(x.level === 'wait' ? [b('許可する', () => setDevice(x.dev, 'staff'), true), b('却下する', () => setDevice(x.dev, 'no'))] : x.level === 'no' ? [b('許可する', () => setDevice(x.dev, 'staff')), b('一覧から消す', () => setDevice(x.dev, null))] : [x.level === 'high' ? b('高度権限を外す', () => setDevice(x.dev, 'staff')) : b('高度権限を付与', () => grant(x)), b('名前', () => rename(x)), b('使用を止める', () => setDevice(x.dev, 'no'))])))) : h('p', { class: 'soft' }, 'まだ1台もつながっていません。QRコードを読んだ端末が、ここに並びます。')),
    h('section', {}, h('h2', {}, 'できること'), h('div', { class: 'cols' }, h('div', {}, h('h3', {}, '管理用'), h('p', { class: 'soft' }, '作品の承認・退場・再登場・削除、台紙の撮影、参加者用QRコードの表示、今の様子の確認。')), h('div', {}, h('h3', {}, '高度権限'), h('p', { class: 'soft' }, '管理用の全部と、上映の停止・再開・終了、画質と数、見た目、音、スマホ受付、ほかの端末の許可・却下・高度権限。出力の大きさとイベントの保存は、このパソコンだけでできます。'))))];
}
function staffQr(url) {
  const box = darkQr(Object.assign(qr(url, 360), { id: 'desk-code' }), 'margin:18px auto 0'), d = h('dialog', { id: 'staff-qr', onclose: () => d.remove() }, h('h3', {}, 'スタッフのタブレットで読んでください'), box, h('p', { class: 'warn', style: 'margin-top:14px' }, 'お客さんには見せないでください。読んだ端末は、パソコンで許可すると使えます。'),
    h('div', { class: 'row end' }, flip(box), h('button', { onclick: async () => { try { await navigator.clipboard.writeText(url); say('リンクをコピーしました'); d.close(); } catch { say('コピーできませんでした'); } } }, 'リンクをコピー'), h('button', { class: 'white', onclick: () => d.close() }, '閉じる'))); document.body.append(d); d.showModal();
}
// 建物の形：壁だけに映し、壁の上端を天井、下端を海底にする
let walls = { key: '', b: null, error: '' };
const wallKey = () => { const b = S.project.building; return b?.asset ? `${b.asset}${b.invert}` : ''; };
async function wall() { const key = wallKey(); if (walls.key === key) return; walls = { key, b: null, error: '' }; if (!key) return; const mine = walls; try { mine.b = await readBuilding(await store.asset(S.project.building.asset), S.project.building); } catch (e) { mine.error = ERRORS[e.code] || ERRORS['building-image']; } if (walls === mine && ['look', 'warp'].includes(S.tab)) paint(); }
function building() {
  const p = S.project, b = p.building || { show: true, invert: false }, put = (x) => set({ building: { ...b, ...x } }).then(wall), o = p.output, view = h('canvas', { style: 'display:block;width:min(100%,560px);background:#000', role: 'img', 'aria-label': '建物の形に合わせた海の見本' });
  if (b.asset && walls.b) { const w = view.width = 1120, hh = view.height = Math.round(1120 * o.h / o.w), at = placeBuilding(walls.b, w, hh), img = new Image(); img.src = `media/bg-${p.background}.webp`; img.decode().then(() => { const g = view.getContext('2d'), [x, y, bw, bh] = at.box, k = Math.max(bw / img.width, bh / img.height); g.fillStyle = '#000'; g.fillRect(0, 0, w, hh); g.save(); g.beginPath(); g.rect(x, y, bw, bh); g.clip(); g.drawImage(img, x + (bw - img.width * k) / 2, y + bh - img.height * k, img.width * k, img.height * k); g.restore(); g.globalCompositeOperation = 'multiply'; g.drawImage(walls.b.mask, ...at.image); g.globalCompositeOperation = 'source-over'; }).catch(() => {}); }
  const off = walls.b && Math.abs(walls.b.aspect / (o.w / o.h) - 1) > 0.01;
  return h('section', {}, h('h2', {}, '建物の形'), h('p', { class: 'soft' }, '体育館の壁などの形に合わせます。壁が白、映さない所が黒の画像を選ぶと、壁だけに海が映ります。生き物は天井から入り、黒い所は壁や床としてよけて泳ぎます。画像がなければ、画面いっぱいに映ります。'), h('div', { class: 'cols' }, h('div', {},
    h('div', { class: 'field' }, h('span', {}, '画像'), h('div', { class: 'row' }, h('button', { onclick: setBuilding }, b.asset ? '差し替える' : '形の画像を選ぶ'), b.asset ? h('button', { onclick: async () => { await act(() => store.setFile(p.id, 'building', null, null)); refresh(); } }, '外す') : null, b.asset ? h('span', { class: 'soft' }, b.name) : null)),
    b.asset ? h('div', { class: 'field' }, h('span', {}, '使う'), h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: b.show, onchange: (e) => put({ show: e.target.checked }) }), '建物の形に合わせる')) : null,
    b.asset ? h('div', { class: 'field' }, h('span', {}, '白と黒'), h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: b.invert, onchange: (e) => put({ invert: e.target.checked }) }), '黒い所に映す（逆にする）')) : null,
    walls.error && b.asset ? h('p', { class: 'warn', style: 'margin-top:12px' }, walls.error) : null, off ? h('p', { class: 'warn', style: 'margin-top:12px' }, '画像と出力の縦横比がちがうので、まわりに余白ができます。「上映」の比率を画像に合わせてください。') : null), b.asset && walls.b ? h('div', {}, view) : null));
}
async function setBuilding() {
  const [f] = await pickFiles('image/png,image/jpeg,image/webp', false), bad = f && await putBuilding(f); if (bad) await ask({ title: 'この画像は使えません', text: `${ERRORS[bad] || ERRORS['building-image']}。${S.project.building?.asset ? '今までの形はそのままです。' : ''}`, ok: '閉じる', only: true });
}
// 使えない画像なら、理由の印を返す
async function putBuilding(f) { try { await readBuilding(f, { invert: !!S.project.building?.invert }); } catch (e) { return ERRORS[e.code] ? e.code : 'building-image'; } const r = await act(() => store.setFile(S.project.id, 'building', null, f)); await refresh(); return r ? '' : 'error'; }
async function setLogo() { const [f] = await pickFiles('image/png,image/jpeg,image/webp,image/svg+xml', false); if (f && !await putLogo(f)) say('この画像は開けません。PNGかSVGにしてください'); }
async function putLogo(f) { try { const u = URL.createObjectURL(f), i = new Image(); i.src = u; await i.decode(); URL.revokeObjectURL(u); } catch { return false; } const r = await act(() => store.setFile(S.project.id, 'logo', null, f)); await refresh(); return !!r; }
const SOUND_TYPE = { mp3: 'audio/mpeg', wav: 'audio/wav', m4a: 'audio/mp4' };
async function setSound(k, name) {
  const [f] = await pickFiles('.mp3,.wav,.m4a,audio/mpeg,audio/wav,audio/mp4', false); if (!f) return;
  // 先に読めるか試す。だめなら、今の音はそのまま
  let b; try { b = await new OfflineAudioContext(2, 48000, 48000).decodeAudioData(await f.arrayBuffer()); } catch { await ask({ title: 'この音は使えません', text: 'このブラウザで読めない形式か、壊れています。MP3・WAV・M4Aのどれかで書き出し直して、もう一度選んでください。今までの音はそのままです。', ok: '閉じる', only: true }); return; }
  if (!await ask({ title: `${name}に登録しますか？`, text: `「${f.name}」（${Math.floor(b.duration / 60)}分${Math.round(b.duration % 60)}秒）。この音を会場で流すために必要な権利を確かめましたか？${b.duration > 900 ? ' 15分を超える音は、動作が重くなることがあります。' : ''}`, ok: '確かめたので登録する' })) return;
  await putSound(k, f);
}
async function putSound(k, f) { const file = new File([f], f.name, { type: /^audio\//.test(f.type) ? f.type : SOUND_TYPE[f.name.split('.').pop().toLowerCase()] || 'audio/mpeg' }), r = await act(() => store.setFile(S.project.id, 'sound', k, file)); await refresh(); return !!r; }
let local = null;
async function audition(s, seam) {
  if (local) { try { local.src.stop(); } catch { /* もう止まっている */ } local.ctx.close(); local = null; } if (connected() && S.status.sound.allowed) return bus.send('show', 'audition', s ? { blob: await store.asset(s.asset), seam, volume: s.volume } : { stop: true }); if (!s) return;
  const ctx = new AudioContext(), b = await ctx.decodeAudioData(await (await store.asset(s.asset)).arrayBuffer()), src = ctx.createBufferSource(), g = ctx.createGain(); g.gain.value = s.volume ** 1.6; src.buffer = b; src.connect(g); g.connect(ctx.destination); if (seam) { src.loop = true; src.start(0, Math.max(0, b.duration - 3)); src.stop(ctx.currentTime + Math.min(6, b.duration + 3)); } else { src.start(); src.stop(ctx.currentTime + 12); } local = { ctx, src };
}
function print(url) { $('printer')?.remove(); const f = h('iframe', { id: 'printer', src: url, style: 'position:fixed;width:1px;height:1px;right:0;bottom:0;border:0;opacity:0' }); f.onload = () => setTimeout(() => { try { f.contentWindow.focus(); f.contentWindow.print(); } catch { window.open(url); } }, 300); document.body.append(f); }
async function loadEvents() { S.events = await store.projects(); const e = await navigator.storage?.estimate?.().catch(() => null); S.space = e && { ...e, kept: await navigator.storage.persisted?.() }; if (S.tab === 'events') paint(); }
async function change(id) { if (S.status?.session && S.status.projectId === S.project.id && connected()) await store.saveSession(S.project.id, S.status.session).catch(() => {}); importer.stop(); S.project = await store.activate(id); S.picked.clear(); S.kind = S.state = ''; lastKey = ''; await refresh(); syncRemote(); loadEvents(); importer.run(); }
async function backup(id = S.project.id) { if (typeof id !== 'string') id = S.project.id; say('ZIPを作っています…', 0); try { const r = await exportProject(id, (p) => say(`ZIPを作っています… ${Math.round(p * 100)}%`, 0)); const d = new Date(), z = (n) => String(n).padStart(2, '0'); saveFile(r.blob, `LivingOcean_${r.name.replace(/[\\/:*?"<>|]/g, '_')}_${d.getFullYear()}${z(d.getMonth() + 1)}${z(d.getDate())}.zip`); say(`ZIPを保存しました（${size(r.blob.size)}）${r.skipped ? `。変換前の${r.skipped}点は入っていません` : ''}`); } catch (e) { console.error(e); say('ZIPを作れませんでした'); } }
async function restore() { const [f] = await pickFiles('.zip,application/zip', false); if (!f) return; say('ZIPを確かめています…', 0); try { const r = await importProject(f, theme); say(`「${r.project.name}」を読み込みました（${r.works}点）`); await change(r.project.id); } catch (e) { say(''); await ask({ title: '読み込めませんでした', text: `${ERRORS[e.code] || '保存できませんでした。端末の空きを確かめてください'}。今のデータは変わっていません。`, ok: '閉じる', only: true }); } }
async function erase(e) {
  const d = await store.load(e.id), n = d.artworks.length; if (await ask({ title: `「${e.name}」をすべて消しますか？`, text: `作品 ${n}点と、その原稿・音・ロゴ・設定を消します。元には戻せません。続けるには、イベントの名前を入れてください。`, input: '', label: 'イベントの名前', ok: 'すべて消す', match: e.name }) === null) return;
  const mine = e.id === S.project.id; if (mine) { importer.stop(); remote.stop(); } await act(() => store.erase(e.id)); if (mine) { S.project = await store.start(today); await store.activate(S.project.id); lastKey = ''; await refresh(); } say(`「${e.name}」を消しました`); loadEvents();
}
async function offline(b) { b.disabled = true; try { saveFile(await offlineZip((p) => { b.textContent = `準備しています… ${Math.round(p * 100)}%`; }), 'LivingOcean_オフライン版.zip'); say('オフライン版をダウンロードしました'); } catch (e) { console.error(e); say('ダウンロードできませんでした。通信を確かめて、もう一度押してください'); } b.disabled = false; b.textContent = 'オフライン版をダウンロード'; }
const today = () => `${new Date().toLocaleDateString('ja-JP', { year: 'numeric', month: 'long', day: 'numeric' })}のイベント`;

// ---------- はじめに ----------
$('open-show').onclick = openShow; $('end-show').onclick = endShow; $('event').onclick = () => { S.tab = 'events'; loadEvents(); paint(); };
for (const [k, t] of [['play', '通常上映'], ['pause', '一時停止'], ['test', 'テスト'], ['black', '黒画面']]) $('modes').append(h('button', { type: 'button', 'data-mode': k, ...(k === 'black' ? { 'data-black': '' } : {}), onclick: () => mode({ mode: k }) }, t));
$('modes').append(h('button', { type: 'button', 'data-mute': '', onclick: () => mode({ mute: !S.project.mute }) }, '消音'));
for (const e of ['dragenter', 'dragover']) addEventListener(e, (ev) => { if ([...ev.dataTransfer.types].includes('Files')) { ev.preventDefault(); document.body.classList.add('over'); } });
addEventListener('dragleave', (e) => { if (!e.relatedTarget) document.body.classList.remove('over'); }); addEventListener('drop', (e) => { e.preventDefault(); document.body.classList.remove('over'); if (!document.querySelector('dialog[open]')) take([...e.dataTransfer.files]); });
addEventListener('beforeunload', (e) => { if (saving || S.dirty) e.preventDefault(); });
async function main(steal) {
  // 2つのタブで同時に書き換えないようにする
  if (navigator.locks) { const ok = await new Promise((r) => navigator.locks.request('living-ocean-manager', steal ? { steal: true } : { ifAvailable: true }, (l) => { r(!!l); return l ? new Promise(() => {}) : undefined; }).catch(() => { $('main').replaceChildren(h('h2', {}, '別のタブに切り替わりました'), h('p', {}, 'このタブは閉じてください。')); S.project = null; $('tabs').replaceChildren(); importer.stop(); remote.stop(); desk.stop(); })); if (!ok) { $('main').replaceChildren(h('h2', {}, '管理画面は、別のタブで開いています'), h('p', {}, '保存が食い違わないよう、管理画面は1つだけ使えます。'), h('button', { class: 'white', onclick: () => main(true) }, 'このタブで使う')); return; } }
  try { S.project = await store.start(today); } catch (e) { console.error(e); $('main').replaceChildren(h('h2', {}, '保存場所を使えません'), h('p', {}, 'シークレットウィンドウでは使えないことがあります。ふつうのウィンドウのGoogle Chromeで開いてください。')); return; }
  navigator.storage?.persist?.().catch(() => {}); await refresh(); paintSaved(); bus.send('show', 'hello'); S.code = await store.note('relay').catch(() => ''); S.desk = await store.note('desk').catch(() => null); syncRemote(); syncDesk(); importer.run();
}
main();
export { S, store, importer, remote, desk, newProject };
