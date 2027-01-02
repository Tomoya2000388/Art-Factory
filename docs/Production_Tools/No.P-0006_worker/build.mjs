// 公開用のフォルダ dist を作る。画面は site/ にあるものをそのまま写し、共通の部品の場所だけ書き換える
import {cpSync,rmSync,mkdirSync,readFileSync,writeFileSync,existsSync} from 'node:fs';import {fileURLToPath} from 'node:url';import {join,dirname} from 'node:path';
const here=dirname(fileURLToPath(import.meta.url)),site=join(here,'../../../site'),from=join(site,'Production_Tools/works/No.P-0006_ExhibitionQueueManager'),to=join(here,'dist');
rmSync(to,{recursive:true,force:true});mkdirSync(to);
for(const f of ['guest.html','staff.html','admin.html','sign.html','sign.css','sign.js','guest.css','desk.css','guest.js','words.js','flower.js','desk.js','admin.js','camera.js','scan-worker.js','link.js','engine.js','qrcode.mjs','jsqr.js','jsqr-LICENSE.txt'])cpSync(join(from,f),join(to,f));
for(const f of ['color-picker/color-picker.js','fonts/archivo.woff2','fonts/Archivo-OFL.txt','logo/horizontal.svg','logo/mark.svg','logo/favicon.svg','logo/favicon-48.png','logo/touch-icon.png','support-kit/ui.css','support-kit/ui.js']){if(!existsSync(join(site,'Shared',f)))throw Error('ない：'+f);cpSync(join(site,'Shared',f),join(to,'Shared',f))}
for(const f of ['guest.html','staff.html','admin.html','sign.html','sign.css','guest.css','desk.css','desk.js','admin.js','guest.js']){const p=join(to,f);writeFileSync(p,readFileSync(p,'utf8').replaceAll('../../../Shared/','./Shared/'))}
writeFileSync(join(to,'index.html'),'<!doctype html><meta charset="utf-8"><meta http-equiv="refresh" content="0;url=/admin"><title>Art Factory</title>');
writeFileSync(join(to,'robots.txt'),'User-agent: *\nDisallow: /\n');
writeFileSync(join(to,'_headers'),`/*
  Content-Security-Policy: default-src 'none'; script-src 'self'; worker-src 'self' blob:; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' blob: data:; connect-src 'self'; media-src 'self' blob:; frame-ancestors 'self'; frame-src 'self'; base-uri 'none'; form-action 'none'
  X-Content-Type-Options: nosniff
  Referrer-Policy: no-referrer
  X-Robots-Tag: noindex
  Permissions-Policy: camera=(self), microphone=(), geolocation=()
  Cache-Control: no-cache
`);
