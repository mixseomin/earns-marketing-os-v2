#!/usr/bin/env node
// KHO Ý TƯỞNG BỐ CỤC THUMBNAIL (anh 07/12/2026: "có nhiều kiểu bố cục làm poster, thumbnail… có thư viện git, nhúng vào Kênh Nội Dung").
// Nguồn: bộ dữ liệu cyberagent/crello (HuggingFace, giấy phép CDLA-Permissive-2.0) — ~23.000 mẫu thiết kế thật của Crello/VistaCreate,
// mỗi mẫu ghi từng phần tử: loại (ảnh / chữ / hình SVG / nền màu), toạ độ, góc xoay, cỡ chữ, canh lề. Script lấy mọi mẫu khổ 16:9
// (đúng khổ thumbnail YouTube), chuẩn hoá toạ độ về 0..1, ghi apps/xuong-video/src/lib/xuong-video/bo-cuc/crello-16x9.json + ảnh xem trước.
// Chạy lại khi muốn làm mới kho:  node apps/xuong-video/scripts/bo-cuc/lay-crello.mjs
import { writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const RA = join(dirname(fileURLToPath(import.meta.url)), '../../src/lib/xuong-video/bo-cuc'), XEM = join(RA, 'xem');
mkdirSync(XEM, { recursive: true });
const LOAI = ['svg', 'chu', 'anh', 'nen', 'mat-na'];
const DM = ['holidaysCelebration', 'foodDrinks', 'fashionStyle', 'businessFinance', 'homeStuff', 'handcraftArt', 'beauty', 'leisureEntertainment', 'natureWildlife', 'educationScience', 'technology', 'medical', 'socialActivityCharity', 'sportExtreme', 'realEstateBuilding', 'travelsVacations', 'pets', 'religions', 'citiesPlaces', 'industry', 'transportation', 'kidsParents', 'all'];
const KHO = [[1280, 720], [1920, 1080], [1600, 900], [1366, 768], [1200, 675], [2560, 1440], [640, 360], [1024, 576]];
const API = 'https://datasets-server.huggingface.co/filter?dataset=cyberagent/crello&config=default';

const mau = [];
for (const split of ['train', 'validation', 'test']) for (const [w, h] of KHO) {
  for (let off = 0; ; off += 100) {
    const u = `${API}&split=${split}&where=${encodeURIComponent(`"canvas_width"=${w} AND "canvas_height"=${h}`)}&offset=${off}&length=100`;
    const d = await (await fetch(u)).json(); if (d.error) { console.error(split, w, h, d.error); break; }
    for (const { row: r } of d.rows) {
      const n = r.length, pt = [];
      for (let i = 0; i < n; i++) pt.push({ loai: LOAI[r.type[i]], x: +(r.left[i] / w).toFixed(4), y: +(r.top[i] / h).toFixed(4), w: +(r.width[i] / w).toFixed(4), h: +(r.height[i] / h).toFixed(4),
        xoay: +r.angle[i].toFixed(1), mo: +r.opacity[i].toFixed(2), ...(r.type[i] === 1 ? { chu: r.text[i], co: +(r.font_size[i] / h).toFixed(4), canh: ['trai', 'trai', 'giua', 'phai'][r.text_align[i]] ?? 'giua', mau_chu: r.text_color[i]?.[0] ?? null } : {}),
        ...(r.type[i] !== 1 && r.type[i] !== 2 ? { mau: r.color[i]?.[0] ?? null } : {}) });
      mau.push({ id: r.id, ten: r.title, dm: DM[r.category], kw: r.keywords, phan_tu: pt });
      const anh = r.preview?.src; if (anh && !existsSync(join(XEM, `${r.id}.png`))) writeFileSync(join(XEM, `${r.id}.png`), Buffer.from(await (await fetch(anh)).arrayBuffer()));
    }
    if (off + 100 >= d.num_rows_total) break;
  }
}
writeFileSync(join(RA, 'crello-16x9.json'), JSON.stringify(mau));
console.log(`✓ ${mau.length} mẫu 16:9 → ${join(RA, 'crello-16x9.json')} · ảnh xem trước ${XEM}`);
