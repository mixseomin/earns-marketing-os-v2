#!/usr/bin/env node
// CHỤP trang mẫu thành khung PNG (iMac, Playwright của courseforge-demo). Trang phải có window.ve(t) và đặt window.san=1 khi nạp xong ảnh.
//   node chup.mjs <trang.html> <thư-mục-ra> key            → 12 khung soát (TS=1,2,… để chọn mốc)
//   node chup.mjs <trang.html> <thư-mục-ra> video <giây>   → 24 khung/giây, rồi: ffmpeg -framerate 24 -i <ra>/f%04d.png -c:v libx264 -pix_fmt yuv420p -crf 20 ra.mp4
import { chromium } from '/Users/htuan/Me/Earns/courseforge-demo/node_modules/playwright/index.mjs';
import { resolve } from 'node:path';
const [,, html, out, mode = 'key', dai = '26'] = process.argv;
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
await p.goto('file://' + resolve(html) + '?t=0'); await p.waitForFunction(() => window.san, null, { timeout: 120000 });
const ts = mode === 'video' ? Array.from({ length: Math.round(+dai * 24) }, (_, i) => i / 24) : (process.env.TS || '1,3,5,7,9,11,13,15,17,19,21,23').split(',').map(Number);
let i = 0; for (const t of ts) { await p.evaluate((t) => ve(t), t); await p.waitForFunction(() => [...document.images].every((x) => x.complete));
  await p.locator('#k').screenshot({ path: `${out}/f${String(i++).padStart(4, '0')}.png` }); if (i % 96 === 0) console.log('khung', i); }
await b.close(); console.log('xong', i);
