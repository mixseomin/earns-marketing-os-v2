// BẢNG TƯ THẾ cả nhà (kiểm khung con rối, 0₫): node bang-tu-the.mjs ra/bang-tu-the.png mabel tup mama papa
import { createCanvas } from '@napi-rs/canvas';
import { writeFileSync } from 'node:fs';
import { napNV, veNV } from './con-roi.mjs';
import { CAM_XUC } from './mat.mjs';
const [ra, ...ds] = process.argv.slice(2);
const COT = [
  ['đứng', { dau: 'truoc', s: CAM_XUC.vui }],
  ['vẫy chào', { dau: '34', tay: ['thuong', 'vay'], s: CAM_XUC.cuoiLon }],
  ['chỉ', { dau: '34', tay: ['thuong', 'chi'], s: CAM_XUC.tinhNghich }],
  ['nắm tay', { dau: 'truoc', tay: ['thuong', 'nam'], s: CAM_XUC.hy }],
  ['tay lên mặt', { dau: 'truoc', tay: ['danh', 'thuong'], s: CAM_XUC.ngacNhien }],
  ['khoanh tay', { dau: '34', tay: ['khoanh'], s: CAM_XUC.gian, lat: true }],
  ['ngồi', { dau: 'truoc', ngoi: true, s: CAM_XUC.vui }],
  ['đi (nghiêng)', { than: 'nghieng', buoc: 0.2, s: CAM_XUC.vui }],
  ['quay lưng', { dau: 'sau', s: {} }],
];
const O = 230, HANG = 560, c = createCanvas(COT.length * O, ds.length * HANG), x = c.getContext('2d');
x.fillStyle = '#f4ead8'; x.fillRect(0, 0, c.width, c.height);
for (const [j, ten] of ds.entries()) {
  const nv = await napNV(ten);
  for (const [i, [nhan, p]] of COT.entries()) {
    try { veNV(x, nv, { x: i * O + O / 2, y: j * HANG + 520, cao: nv.k.cao * 0.85, t: i * 0.5, ...p }); } catch (e) { console.error(ten, nhan, e.message); }
    x.fillStyle = '#4a2a1c'; x.font = '600 17px sans-serif'; x.textAlign = 'center'; x.fillText(`${nv.bo.ten} · ${nhan}`, i * O + O / 2, j * HANG + 548);
  }
}
writeFileSync(ra, c.toBuffer('image/png')); console.log(ra);
