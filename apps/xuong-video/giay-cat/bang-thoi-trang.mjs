// BẢNG THỜI TRANG cả nhà (kiểm bộ đồ ráp vào con rối, 0₫): mỗi hàng một nhân vật — áo gốc rồi từng bộ do-<bộ>/, thêm ô vẫy chào mặc đồ để kiểm tay.
//   node bang-thoi-trang.mjs ra/bang-thoi-trang.png mabel tup mama papa
import { createCanvas } from '@napi-rs/canvas';
import { writeFileSync } from 'node:fs';
import { napNV, veNV } from './con-roi.mjs';
import { CAM_XUC } from './mat.mjs';
const [ra, ...ds] = process.argv.slice(2);
const TEN = { ngu: 'đồ ngủ', mua: 'áo mưa + ủng', boi: 'đồ bơi', dong: 'áo đông' };
const COT = [['áo gốc', {}], ...Object.keys(TEN).map((d) => [TEN[d], { do: d }]), ['vẫy · đồ bơi', { do: 'boi', dau: '34', tay: ['thuong', 'vay'], s: CAM_XUC.cuoiLon }], ['tay lên mặt · áo mưa', { do: 'mua', tay: ['danh', 'thuong'], s: CAM_XUC.ngacNhien }]];
const O = 250, HANG = 560, c = createCanvas(COT.length * O, ds.length * HANG), x = c.getContext('2d');
x.fillStyle = '#f4ead8'; x.fillRect(0, 0, c.width, c.height);
for (const [j, ten] of ds.entries()) {
  const nv = await napNV(ten);
  for (const [i, [nhan, p]] of COT.entries()) {
    if (p.do && !nv.do[p.do]) console.error(ten, 'thiếu bộ', p.do);
    veNV(x, nv, { x: i * O + O / 2, y: j * HANG + 520, cao: nv.k.cao * 0.85, t: i * 0.5, dau: 'truoc', s: CAM_XUC.vui, ...p });
    x.fillStyle = '#4a2a1c'; x.font = '600 17px sans-serif'; x.textAlign = 'center'; x.fillText(`${nv.bo.ten} · ${nhan}`, i * O + O / 2, j * HANG + 548);
  }
}
writeFileSync(ra, c.toBuffer('image/png')); console.log(ra);
