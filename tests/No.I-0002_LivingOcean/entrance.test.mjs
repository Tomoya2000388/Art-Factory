// 作品の入口：注意書きと、台紙を1種類ずつ・まとめて受け取れること
import { serve, launch, check, finish, base, out, site } from './harness.mjs'; import fs from 'node:fs';
const srv = await serve(), b = await launch(), errors = [];
for (const [name, width, height] of [['pc', 1440, 900], ['phone', 390, 844], ['low', 1024, 540]]) {
  const p = await b.newPage({ viewport: { width, height } }); p.on('pageerror', (e) => errors.push(e.stack)); await p.goto(srv.url + base); await p.waitForTimeout(1500);
  const need = p.locator('.need'); check(`${name}：スマホ送信の注意書きがオレンジで見える`, await need.isVisible() && (await need.innerText()) === 'スマホ送信システムは専用コードが必要です' && (await need.evaluate((e) => getComputedStyle(e).color)) === 'rgb(255, 210, 122)');
  const at = await p.evaluate(() => [...document.querySelectorAll('.doors>*')].map((d) => { const t = d.querySelector('b').getBoundingClientRect().top, q = (s) => { const r = d.querySelector(s).getBoundingClientRect(); return [r.top - t, r.height, s === '.line' ? r.width : 0].map(Math.round).join(); }; return [q('b'), q('.use'), q('.line')].join('/'); }));
  check(`${name}：3つの見出し・説明文・ボタンの高さと長さがそろう`, new Set(at).size === 1, at.join('  ')); await p.screenshot({ path: `${out}/n-${name}.png` }); await p.click('#get'); await p.waitForTimeout(500); check(`${name}：7種類が並び、画像も出る`, await p.evaluate(() => { const i = [...document.querySelectorAll('#list img')]; return i.length === 7 && i.every((x) => x.complete && x.naturalWidth === 842); }));
  check(`${name}：横にはみ出さない`, await p.evaluate(() => { const d = document.getElementById('sheets'); return d.scrollWidth <= d.clientWidth && document.documentElement.scrollWidth <= innerWidth; })); await p.screenshot({ path: `${out}/n-${name}-sheets.png` });
  if (name === 'pc') {
    for (const a of await p.locator('#sheets a[download]').all()) { const [d] = await Promise.all([p.waitForEvent('download'), a.click()]), f = d.suggestedFilename(); check(`${f} をダウンロードできる`, fs.readFileSync(await d.path()).equals(fs.readFileSync(`${site}${base}sheets/${f}`))); }
    await p.keyboard.press('f'); check('一覧を開いている間は、キー操作が裏に効かない', await p.isVisible('#sheets')); await p.keyboard.press('Escape'); check('Escで閉じる', !(await p.isVisible('#sheets')));
  } else { await p.click('#shut'); check(`${name}：閉じられる`, !(await p.isVisible('#sheets'))); }
  await p.close();
}
check('エラーがない', !errors.length, errors[0] || ''); await b.close(); srv.close(); finish();
