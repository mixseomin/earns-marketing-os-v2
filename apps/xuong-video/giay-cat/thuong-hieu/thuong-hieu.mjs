// NHẬN DIỆN KÊNH Mabel & Tup — MỘT chỗ cho font, màu, logo chữ, nhạc chủ đề. Mọi tập + ảnh bìa gọi từ đây (khai báo: thuong-hieu.json).
//   import { FONT, MAU, chu, veLogo, tronNhac } from '../thuong-hieu/thuong-hieu.mjs';
import { GlobalFonts } from '@napi-rs/canvas';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const GOC = dirname(fileURLToPath(import.meta.url));
export const TH = JSON.parse(readFileSync(join(GOC, 'thuong-hieu.json'), 'utf8'));
for (const f of TH.font.tep) GlobalFonts.registerFromPath(join(GOC, f), TH.font.ten);
export const FONT = TH.font.ten, MAU = TH.mau;
export const font = (co, dam = 700) => `${dam} ${co}px "${FONT}"`;

/** Chữ viền dày kiểu sticker (phụ đề, tiêu đề). */
// Chữ trên video KHÔNG có dấu ở cuối (quy định Phòng Nội dung, anh nhắc 07/12/2026): bỏ . ! ? … , ; : cuối dòng — kể cả trước ngoặc kép đóng.
// Mọi chữ trên hình của kênh đi qua chu() nên luật nằm ở đây, cảnh không phải tự nhớ.
export const boDauCuoi = (s) => s.replace(/[.!?…,;:。！？]+(["”’']?)\s*$/u, '$1').trimEnd();
export function chu(ctx, s, x, y, co, { mau = MAU.kem, vien = MAU.nau, mo = 1, day = 10, dam = 700 } = {}) {
  ctx.save(); ctx.globalAlpha = mo; ctx.font = font(co, dam); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round'; ctx.lineWidth = day; ctx.strokeStyle = vien; s = boDauCuoi(s); ctx.strokeText(s, x, y); ctx.fillStyle = mau; ctx.fillText(s, x, y); ctx.restore();
}

/** LOGO CHỮ "Mabel & Tup": Mabel hồng, & mật ong, Tup xanh; mỗi chữ cái nảy lệch nhẹ như cắt giấy; nay = 0..1 nhún theo nhạc. */
export function veLogo(ctx, cx, cy, co, { mo = 1, nay = 0, t = 0 } = {}) {
  const phan = [['Mabel', MAU.hong_mabel], [' & ', MAU.mat_ong], ['Tup', MAU.xanh_tup]];
  ctx.save(); ctx.globalAlpha = mo; ctx.font = font(co); ctx.textBaseline = 'middle';
  const chuCai = phan.flatMap(([s, m]) => [...s].map((c) => [c, m]));
  const rong = chuCai.map(([c]) => ctx.measureText(c).width), tong = rong.reduce((a, b) => a + b, 0);
  let x = cx - tong / 2;
  chuCai.forEach(([c, m], i) => {
    const xoay = (i % 2 ? 1 : -1) * 0.06, dy = Math.sin(t * 6 + i * 0.9) * co * 0.05 * nay;
    ctx.save(); ctx.translate(x + rong[i] / 2, cy + dy); ctx.rotate(xoay);
    ctx.lineJoin = 'round'; ctx.textAlign = 'center';
    ctx.lineWidth = co * 0.22; ctx.strokeStyle = MAU.kem; ctx.strokeText(c, 0, 0);      // viền giấy trắng
    ctx.shadowColor = 'rgba(60,35,15,0.35)'; ctx.shadowBlur = co * 0.06; ctx.shadowOffsetY = co * 0.05;
    ctx.lineWidth = co * 0.1; ctx.strokeStyle = MAU.nau; ctx.strokeText(c, 0, 0);
    ctx.shadowColor = 'transparent'; ctx.fillStyle = m; ctx.fillText(c, 0, 0);
    ctx.restore(); x += rong[i];
  });
  ctx.restore();
}

/** Trộn nhạc chủ đề với rãnh thoại: to ở các đoạn `to` [[a,b],...], nền nhỏ ở giữa, lướt 0,8 giây giữa hai mức.
 *  OUTRO thương hiệu (anh 07/12/2026): `ket` giây cuối phát lại ĐÚNG câu mở đầu của nhạc chủ đề (cùng câu intro) ở mức to,
 *  nhạc nền tắt dần ngay trước đó → tập nào cũng mở và khép bằng cùng một câu nhạc. ket = 0 thì bỏ. */
export function tronNhac(thoai, giay, ra, { to = [], nen = 0.1, muc = 0.75, nhac = TH.nhac.chu_de, ket = TH.nhac.outro_giay ?? 3.2 } = {}) {
  const L = 0.8, len = to.length ? to.map(([a, b]) => `min(1,max(0,min((t-${a - L})/${L},(${b + L}-t)/${L})))`).reduce((s, x) => `max(${s},${x})`) : '0';
  const hetNen = ket ? giay - ket : giay;
  const loc = [`[0]atrim=0:${giay},asetpts=N/SR/TB,volume='${nen}+(${muc}-${nen})*${len}':eval=frame,afade=t=out:st=${hetNen - 1.2}:d=1.2[m]`];
  const vao = ['[m]', '[1]'];
  if (ket) { loc.push(`[2]atrim=0:${ket},asetpts=N/SR/TB,volume=${muc},afade=t=in:d=0.05,afade=t=out:st=${ket - 0.9}:d=0.9,adelay=${Math.round(hetNen * 1000)}:all=1[k]`); vao.push('[k]'); }
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-stream_loop', '-1', '-i', join(GOC, nhac), '-i', thoai, ...(ket ? ['-i', join(GOC, nhac)] : []), '-filter_complex',
    `${loc.join(';')};${vao.join('')}amix=inputs=${vao.length}:normalize=0:duration=longest,atrim=0:${giay}[o]`,
    '-map', '[o]', '-ac', '2', '-ar', '48000', ra]);
}
