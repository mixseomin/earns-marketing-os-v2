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

/** ĐIỂM CẮT của bài chủ đề, ĐO từ chính tệp (anh 07/12/2026: "đang có nhạc tự nhiên cắt cụt"):
 *  bài có lời mà cắt ở giây cố định là đứt giữa chữ. Chỉ cắt ở CHỖ NGẮT CÂU (khung 50 ms lặng ≤ −25 dB) và dùng đoạn KẾT THẬT của bài.
 *  → { moHet: chỗ ngắt gần nhất sau giây `sau` (hết câu mở đầu), ketTu: chỗ ngắt mở câu cuối, het: bài tắt hẳn }. */
const _cat = {};
export function catNhac(tep = TH.nhac.chu_de, sau = 3.4) {
  const k = `${tep}@${sau}`; if (_cat[k]) return _cat[k];
  const raw = execFileSync('ffmpeg', ['-v', 'error', '-i', join(GOC, tep), '-ac', '1', '-ar', '8000', '-f', 's16le', '-'], { maxBuffer: 1 << 26 });
  const a = new Int16Array(raw.buffer, raw.byteOffset, raw.length >> 1), N = 400, db = [];
  for (let i = 0; i + N <= a.length; i += N) { let q = 0; for (let j = i; j < i + N; j++) q += a[j] * a[j]; db.push(10 * Math.log10(q / N / 32768 ** 2 + 1e-12)); }
  const g = (i) => i * 0.05, lanCuoi = db.findLastIndex((x) => x > -40), het = Math.min(g(db.length), g(lanCuoi) + 1.5);
  const ngat = db.map((x, i) => i).filter((i) => db[i] <= -25 && db[i] <= (db[i - 1] ?? 0) && db[i] <= (db[i + 1] ?? 0)).map(g);
  const moHet = ngat.find((x) => x >= sau - 0.6) ?? sau;
  const ketTu = [...ngat].reverse().find((x) => x <= g(lanCuoi) - 2.5) ?? Math.max(0, het - 4);
  return (_cat[k] = { moHet, ketTu, het });
}
/** Hết bài thì LẶNG một nhịp dưới logo rồi mới tối hình (anh 07/12/2026: "hết bài phải dừng 1 chút chứ"). */
export const NGHI_CUOI = TH.nhac.nghi_cuoi ?? 1.5;
/** Giây outro = câu cuối bài tới khi tắt hẳn + nhịp lặng — tập đặt GIAY = lúc logo chào + outroGiay(). */
export const outroGiay = () => { const c = catNhac(); return +(c.het - c.ketTu + NGHI_CUOI).toFixed(2); };

/** Trộn nhạc với rãnh thoại. Bài chủ đề (có lời) chỉ phát NGUYÊN CÂU: mở đầu 0 → hết câu đầu (catNhac), outro = câu cuối tới khi bài tự kết.
 *  Giữa tập là nhạc nền KHÔNG LỜI (TH.nhac.nen) để tiếng hát không chồng lời thoại; `to` [[a,b],...] nâng nền ở đoạn khác nếu cần. */
export function tronNhac(thoai, giay, ra, { to = [], nen = 0.18, muc = 0.75, nhac = TH.nhac.chu_de, nenNhac = TH.nhac.nen ?? nhac } = {}) {
  const c = catNhac(nhac, to[0]?.[1] ?? 3.4), ket = c.het - c.ketTu, batKet = giay - NGHI_CUOI - ket, L = 0.8;
  const len = to.slice(1).length ? to.slice(1).map(([a, b]) => `min(1,max(0,min((t-${a - L})/${L},(${b + L}-t)/${L})))`).reduce((s, x) => `max(${s},${x})`) : '0';
  // nền không lời vào CHỒNG đuôi câu đầu (0,6 s) — không để lỗ lặng giữa câu hát và thoại (anh 07/12: "không bị hẫng hụt")
  const vaoNen = Math.max(0, c.moHet - 0.6), bed = batKet - vaoNen;
  // nền lặp LIỀN: chỉ lặp đoạn đều của bản không lời (TH.nhac.nen_vong, bỏ đoạn thưa + đuôi kết lặng), nối các vòng bằng acrossfade 0,4 s — không lỗ ở mối nối
  const [v0, v1] = TH.nhac.nen_vong ?? [0, 0], dv = v1 - v0, X = 0.4, soVong = v1 > v0 ? Math.ceil((bed + 0.5) / (dv - X)) + 1 : 0;
  const vong = soVong ? [`[1]atrim=${v0}:${v1},asetpts=N/SR/TB,asplit=${soVong}${Array.from({ length: soVong }, (_, i) => `[v${i}]`).join('')}`,
    ...Array.from({ length: soVong - 1 }, (_, i) => `${i ? `[c${i - 1}]` : '[v0]'}[v${i + 1}]acrossfade=d=${X}${i === soVong - 2 ? '[nv]' : `[c${i}]`}`)] : [];
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', join(GOC, nhac), ...(soVong ? [] : ['-stream_loop', '-1']), '-i', join(GOC, nenNhac), '-i', thoai, '-i', join(GOC, nhac), '-filter_complex', [
    `[0]atrim=0:${c.moHet},asetpts=N/SR/TB,volume=${muc},afade=t=out:st=${c.moHet - 0.15}:d=0.15[mo]`, ...vong,
    `${soVong ? '[nv]' : '[1]'}atrim=0:${bed + 0.5},asetpts=N/SR/TB,volume='${nen}+(${muc}-${nen})*max(${len},max(0,1-t/2.2)*0.6)':eval=frame,afade=t=in:d=0.6,afade=t=out:st=${bed - 0.5}:d=1,adelay=${Math.round(vaoNen * 1000)}:all=1[n]`,
    `[3]atrim=${c.ketTu}:${c.het},asetpts=N/SR/TB,volume=${muc},adelay=${Math.round(batKet * 1000)}:all=1[k]`,
    `[mo][n][2][k]amix=inputs=4:normalize=0:duration=longest,atrim=0:${giay}[o]`].join(';'),
    '-map', '[o]', '-ac', '2', '-ar', '48000', ra]);
}
