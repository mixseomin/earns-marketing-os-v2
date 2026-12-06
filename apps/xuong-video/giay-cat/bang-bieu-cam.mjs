// BẢNG BIỂU CẢM của một nhân vật: 13 cảm xúc + 9 khẩu hình trên cùng một đầu (kiểm neo + bộ mặt, 0₫).
//   node bang-bieu-cam.mjs nhan-vat/mabel ra/mabel-bieu-cam.png [truoc|34|nghieng] [cuc]
//   'cuc' = chỉ bộ CỰC ĐỘ hỷ nộ ái ố (8 ô to, 4 cột)
import { createCanvas, loadImage } from '@napi-rs/canvas';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { veDau, neoGoc, CAM_XUC, CUC_DO, MAC_DINH } from './mat.mjs';

const [thu, ra] = process.argv.slice(2);
// tham số 3 (tuỳ chọn) = góc đầu: truoc | 34 | nghieng
const neo = neoGoc(JSON.parse(readFileSync(join(thu, 'neo.json'), 'utf8')), process.argv[4] ?? 'truoc');
const dau = await loadImage(join(thu, neo.dau));
const cuc = process.argv[5] === 'cuc';
const TEN = { hy: 'HỶ · cười phá', hySao: 'HỶ · sướng rơn', no: 'NỘ · nghiến răng', noHet: 'NỘ · gào thét', ai: 'ÁI · mắt tim', aiNgat: 'ÁI · ngất ngây', o: 'Ố · ghê tởm', oLe: 'Ố · lè lưỡi khinh' };
const o = cuc ? CUC_DO.map((k) => [TEN[k], CAM_XUC[k]]) : [...Object.keys(CAM_XUC).filter((k) => !CUC_DO.includes(k)).map((k) => [k, CAM_XUC[k]]),
  ...['X', 'A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'].map((v) => [`miệng ${v}`, { ...MAC_DINH, mieng: v }])];
const COT = cuc ? 4 : 6, O = cuc ? 440 : 300, co = (cuc ? 330 : 250) / dau.width, HANG = Math.ceil(o.length / COT);
const c = createCanvas(COT * O, HANG * (O + 10)), x = c.getContext('2d');
x.fillStyle = '#f4ead8'; x.fillRect(0, 0, c.width, c.height);
o.forEach(([ten, s], i) => {
  const cx = (i % COT) * O + O / 2, cy = Math.floor(i / COT) * (O + 10);
  veDau(x, dau, neo, s, { x: cx, y: cy + (cuc ? 385 : 250), co, t: i * 0.3 });
  x.fillStyle = '#4a2a1c'; x.font = `600 ${cuc ? 26 : 20}px sans-serif`; x.textAlign = 'center'; x.fillText(ten, cx, cy + (cuc ? 428 : 285));
});
writeFileSync(ra, c.toBuffer('image/png'));
console.log(ra, o.length, 'ô');
