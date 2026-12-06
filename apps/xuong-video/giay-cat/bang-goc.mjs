// BẢNG GÓC MẶT cả nhà: mỗi hàng một nhân vật · cột = chính diện / 3/4 / nghiêng / sau gáy / 3/4 lật phải, mỗi ô một cảm xúc (kiểm neo, 0₫)
//   node bang-goc.mjs ra/bang-goc.png mabel tup mama papa
import { createCanvas, loadImage } from '@napi-rs/canvas';
import { readFileSync, writeFileSync } from 'node:fs';
import { veDau, neoGoc, CAM_XUC } from './mat.mjs';
const [ra, ...nv] = process.argv.slice(2);
const COT = [['truoc', 'vui', 'chính diện · vui'], ['34', 'hy', '3/4 · HỶ'], ['nghieng', 'ngacNhien', 'nghiêng · ngạc nhiên'], ['sau', 'vui', 'sau gáy'], ['34', 'no', '3/4 lật · NỘ', true], ['nghieng', 'ai', 'nghiêng lật · ÁI', true]];
const O = 330, c = createCanvas(COT.length * O, nv.length * (O + 20)), x = c.getContext('2d');
x.fillStyle = '#f4ead8'; x.fillRect(0, 0, c.width, c.height);
for (const [j, ten] of nv.entries()) {
  const bo = JSON.parse(readFileSync(`nhan-vat/${ten}/neo.json`, 'utf8'));
  for (const [i, [g, cx, nhan, lat]] of COT.entries()) {
    const neo = neoGoc(bo, g), anh = await loadImage(`nhan-vat/${ten}/${neo.dau}`);
    const co = 250 / Math.max(anh.width, anh.height) * (ten === 'tup' ? 0.85 : ten === 'mabel' ? 0.92 : 1);
    veDau(x, anh, neo, { ...CAM_XUC[cx] }, { x: i * O + O / 2, y: j * (O + 20) + 290, co, lat, t: 0.4 * i });
    x.fillStyle = '#4a2a1c'; x.font = '600 18px sans-serif'; x.textAlign = 'center'; x.fillText(`${bo.ten ?? ten} · ${nhan}`, i * O + O / 2, j * (O + 20) + 330);
  }
}
writeFileSync(ra, c.toBuffer('image/png')); console.log(ra);
