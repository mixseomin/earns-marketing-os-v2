// TẬP 1 — "Brush Your Teeth" (kênh tiếng Anh cho bé, gia đình gấu Mabel · Tup · Mama · Papa), con rối giấy + mặt vẽ bằng mã.
// Kịch bản: scripts/dung-kenh-be.mts (TAP1, Momo → Mabel, Pip → Tup). Giọng: giọng Anh bản xứ đã chốt ở nhan-vat/<nv>/giong.json, đọc bằng doc-loi.mjs vào tai/mabel/tap1/NN.mp3,
// câu 1 đọc lại thành "Tup! Time to brush!" (doc-cau.mts). Khẩu hình: Rhubarb từng câu (NN.json).
//   0–4      mở đầu: tựa + cả nhà vẫy
//   4–32     năm cảnh: gọi đánh răng · Papa đánh bằng lược · "Up and down" · "Spit it out" (Tup phun trúng kính Papa) · "All clean!"
//   32–49    ôn: "Let's say it together!" — mỗi câu chữ to + 2 giây cho bé nói theo
//   49–53.5  Tup "All clean! Bye-bye, see you!", cả nhà vẫy
// Chạy: node canh/tap1-danh-rang.mjs [--moc=5,9,15,25,36]   (có --moc chỉ xuất ảnh mốc)
import { createCanvas, loadImage } from '@napi-rs/canvas';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { W, H, xuat, bongDat, doan, em } from '../dung.mjs';
import { napNV, veNV } from '../con-roi.mjs';
import { camXucTai, tuDong, apDung, khauHinh } from '../mat.mjs';
import { chu, veLogo, tronNhac, outroGiay } from '../thuong-hieu/thuong-hieu.mjs';
import { dungKho, tronLop, soatCam } from '../tieng-dong.mjs';

const GOC = join(dirname(fileURLToPath(import.meta.url)), '..');
const TAI = join(GOC, 'tai/mabel'), AM = join(TAI, 'tap1'), RA = join(GOC, 'ra');
mkdirSync(RA, { recursive: true });
const GIAY = 51.3 + outroGiay();   // 51.3 → hết: outro = câu cuối bài chủ đề tới khi tự kết, dưới logo chào

// NỀN phòng tắm 1376×768 → phủ 1280×720; vá dấu lấp lánh góc phải dưới
const goc = await loadImage(join(TAI, '3/nen-phong-tam.jpg'));
const nen = createCanvas(goc.width, goc.height), nx = nen.getContext('2d');
nx.drawImage(goc, 0, 0); nx.drawImage(goc, 1264, 606, 36, 66, 1230, 606, 36, 66);
const CO_NEN = H / goc.height, LECH_NEN = (W - goc.width * CO_NEN) / 2;

const NV = Object.fromEntries(await Promise.all(['mabel', 'tup', 'mama', 'papa'].map(async (n) => [n, await napNV(n)])));
// vị trí: chân (x, y mặt đất), chiều cao, tỉ lệ miệng / mắt tính từ chân (đo trên bảng tư thế)
const CHO = {
  mama: { x: 215, y: 702, cao: 500, mieng: 0.68, mat: 0.76, hat: 1 },
  papa: { x: 470, y: 702, cao: 540, mieng: 0.69, mat: 0.87, hat: 2 },
  tup: { x: 715, y: 702, cao: 300, mieng: 0.73, mat: 0.8, hat: 3 },
  mabel: { x: 962, y: 544, cao: 380, mieng: 0.67, mat: 0.75, hat: 4 },   // đứng trên bậc kê cạnh bồn rửa
};

// LỜI: [số tệp, nhân vật, giây bắt đầu, chữ phụ đề]; 'on' = câu của phần ôn (chữ to giữa màn, sau câu chừa 2 giây)
const LOI = [
  [1, 'mama', 4.3, 'Tup! Time to brush!'], [2, 'tup', 6.7, 'No brush!'],
  [3, 'papa', 8.1, 'Time to brush! Like this?'], [5, 'mabel', 10.4, 'No, Papa! That’s a hairbrush!'],
  [6, 'mabel', 14.4, 'Up and down. Up and down.'], [7, 'tup', 18.2, 'Up… and down!'], [8, 'papa', 20.1, 'Up and down!'],
  [9, 'mabel', 22.1, 'Spit it out.'], [10, 'tup', 24.2, 'Spit it out!'], [11, 'mabel', 27.4, 'Try gently.'],
  [12, 'tup', 29.2, 'All clean!'], [13, 'mama', 30.5, 'All clean! Good job!'],
  [14, 'mama', 34.4, 'Time to brush!', 'on'], [15, 'mabel', 37.9, 'Up and down.', 'on'], [16, 'papa', 42.1, 'Spit it out.', 'on'],
  [12, 'tup', 45.4, 'All clean!', 'on'], [17, 'tup', 48.8, 'All clean! Bye-bye, see you!'],
].map(([so, nv, a, chu, on]) => {
  const tep = String(so).padStart(2, '0'), rh = JSON.parse(readFileSync(join(AM, `${tep}.json`), 'utf8'));
  return { tep, nv, a, b: a + rh.metadata.duration, chu, on: !!on, cues: rh.mouthCues.map((c) => ({ ...c, start: c.start + a, end: c.end + a })) };
});
const CUES = Object.fromEntries(Object.keys(CHO).map((n) => [n, LOI.filter((l) => l.nv === n).flatMap((l) => l.cues)]));
const trong = (t, a, b) => t >= a && t < b;
const noi = (n, t) => LOI.find((l) => l.nv === n && trong(t, l.a, l.b));
const VAY_DAU = (t) => trong(t, 0.5, 3.6), VAY_CUOI = (t) => t >= 50.2;
const lac = (t, f = 2.4) => Math.sin(t * Math.PI * 2 * f);

// TIẾNG ĐỘNG: [giây, tiếng, giây kết nếu lặp] — tiếng ở kho chung (tieng-dong.mjs), cười = giọng của chính nhân vật.
// Khớp đồ vật ở doVat(): lược 7.9–10.2 · ném bàn chải 13.0 → Tup bắt 13.7 · chải răng · phun 24.6 trúng kính 24.85 · cả nhà cười 25.5–27.
const TIENG = [
  [7.9, 'chai_toc', 10.2],
  [12.9, 'cuoi:papa'], [13.1, 'cuoi:mama'], [13.0, 'nem'], [13.65, 'bat'],
  [14.4, 'chai', 18.1], [18.2, 'chai', 19.9], [20.1, 'chai', 21.8],
  [24.6, 'phun'], [24.85, 'toe'],
  [25.5, 'cuoi:tup'], [25.65, 'cuoi:mabel'], [25.85, 'cuoi:mama'], [26.1, 'cuoi:papa'],
  [30.3, 'ting'], [37.9, 'chai', 39.8],
  [51.3, 'cuoi:mabel'], [51.35, 'cuoi:papa'], [51.4, 'cuoi:mama'],
];

// CẢM XÚC theo thời gian (mỗi nhân vật)
const CAM = {
  mama: [[0, 'vui'], [4.3, 'vui'], [6.7, 'nghi'], [8.6, 'tinhNghich'], [12.2, 'cuoiLon'], [13.6, 'vui'], [24.9, 'ngacNhien'], [25.6, 'hy'], [27.2, 'vui'], [30.1, 'hy'], [32.2, 'vui'], [50.2, 'cuoiLon']],
  papa: [[0, 'vui'], [7.8, 'tinhNghich'], [10.6, 'ngacNhien'], [12.0, 'cuoiLon'], [13.6, 'vui'], [24.85, 'ngacNhien'], [25.6, 'hy'], [27.2, 'vui'], [42.1, 'tinhNghich'], [43.2, 'vui'], [50.2, 'cuoiLon']],
  tup: [[0, 'vui'], [4.4, 'nghi'], [6.5, 'gian'], [7.6, 'nghi'], [12.3, 'hy'], [13.5, 'thich'], [14.2, 'vui'], [18.2, 'vui'], [19.2, 'cuoiLon'], [20.2, 'vui'], [23.8, 'tinhNghich'], [25.4, 'hy'], [27.2, 'vui'], [28.9, 'hySao'], [30.0, 'cuoiLon'], [32.2, 'vui'], [45.4, 'cuoiLon'], [46.5, 'vui'], [48.8, 'cuoiLon']],
  mabel: [[0, 'vui'], [7.8, 'nghi'], [10.3, 'cuoiLon'], [11.9, 'hy'], [13.0, 'vui'], [22.0, 'tinhNghich'], [24.8, 'ngacNhien'], [25.5, 'hy'], [27.2, 'vui'], [32.2, 'vui'], [50.2, 'cuoiLon']],
};

// TƯ THẾ
function tuThe(n, t) {
  const c = CHO[n], p = { x: c.x, y: c.y, cao: c.cao };
  const vay = VAY_DAU(t) || VAY_CUOI(t), cuoi = trong(t, 25.5, 27.0) ? 0.6 * Math.abs(Math.sin((t - 25.5) * 7)) : 0;
  if (n === 'mama') {
    if (vay) return { ...p, dau: 'truoc', tay: ['thuong', 'vay'], gocTay: [0, 12 * Math.sin(t * 9)] };
    if (trong(t, 4.2, 6.5)) return { ...p, lat: true, dau: '34', tay: ['chi', 'thuong'], gocTay: [-5 + 3 * Math.sin(t * 8), 0] };
    if (trong(t, 30.0, 32.0) || trong(t, 34.3, 35.6)) return { ...p, dau: 'truoc', tay: ['thuong', 'nam'], nhun: 0.3 * Math.abs(Math.sin(t * 6)) };
    return { ...p, lat: true, dau: '34', nhun: cuoi };
  }
  if (n === 'papa') {
    if (vay) return { ...p, dau: 'truoc', tay: ['vay', 'thuong'], gocTay: [12 * Math.sin(t * 9 + 1), 0] };
    if (trong(t, 7.7, 10.2) || trong(t, 20.0, 21.8)) return { ...p, dau: 'truoc', tay: ['danh', 'thuong'], gocTay: [8 * lac(t), 0], xoayDau: 2 * lac(t) };
    if (trong(t, 42.0, 43.2)) return { ...p, lat: true, dau: '34', tay: ['chi', 'thuong'], gocTay: [20, 0] };
    if (trong(t, 24.85, 25.6)) return { ...p, dau: 'truoc', nhun: 0.5 * Math.sin(Math.PI * doan(t, 24.85, 25.2)) };
    return { ...p, lat: true, dau: '34', nhun: cuoi };
  }
  if (n === 'tup') {
    if (vay) return { ...p, dau: 'truoc', tay: ['thuong', 'vay'], gocTay: [0, 14 * Math.sin(t * 11)], nhun: 0.3 * Math.abs(Math.sin(t * 5)) };
    if (trong(t, 6.5, 7.7)) return { ...p, dau: 'truoc', tay: ['khoanh', 'khoanh'], xoayDau: 9 * Math.sin(t * 22) * (1 - doan(t, 7.3, 7.7)) };
    if (trong(t, 12.3, 13.4)) return { ...p, dau: '34', lat: true, nhun: 0.5 * Math.abs(Math.sin((t - 12.3) * 9)) };
    if (trong(t, 18.1, 19.9)) return { ...p, dau: 'truoc', tay: ['danh', 'thuong'], gocTay: [9 * lac(t, 2.8), 0], xoayDau: 2 * lac(t, 2.8) };
    if (trong(t, 23.8, 24.6)) return { ...p, dau: '34', lat: false, cui: -4 * doan(t, 23.8, 24.3), nhun: 0 };   // lấy hơi
    if (trong(t, 24.6, 25.1)) return { ...p, dau: '34', lat: false, cui: 6 * Math.sin(Math.PI * doan(t, 24.6, 25.1)) };
    if (trong(t, 28.8, 30.0) || trong(t, 45.3, 46.6)) return { ...p, dau: 'truoc', tay: ['nam', 'nam'], nhun: 0.6 * Math.abs(Math.sin((t - 28.8) * 8)) };
    if (trong(t, 48.7, 50.2)) return { ...p, dau: 'truoc', tay: ['thuong', 'vay'], gocTay: [0, 14 * Math.sin(t * 11)] };
    return { ...p, dau: trong(t, 13.4, 24.0) || trong(t, 27.2, 33) ? '34' : 'truoc', lat: trong(t, 13.4, 18.1), nhun: cuoi };
  }
  // mabel
  if (vay) return { ...p, dau: 'truoc', tay: ['thuong', 'vay'], gocTay: [0, 12 * Math.sin(t * 10)], nhun: 0.3 * Math.abs(Math.sin(t * 5)) };
  if (trong(t, 10.3, 13.7)) return { ...p, dau: '34', tay: ['chi', 'thuong'], gocTay: [-6 + 4 * Math.sin(t * 9) * doan(t, 10.3, 10.6), 0], nhun: trong(t, 11.9, 12.6) ? 0.4 * Math.abs(Math.sin(t * 9)) : 0 };
  if (trong(t, 14.3, 18.1) || trong(t, 37.8, 39.8)) return { ...p, dau: 'truoc', tay: ['danh', 'thuong'], gocTay: [9 * lac(t), 0], xoayDau: 2 * lac(t) };
  if (trong(t, 22.0, 24.0)) return { ...p, x: c.x + 20 * em(doan(t, 22, 22.3)), lat: true, dau: '34', cui: 7 * em(doan(t, 22.2, 22.5)) - 7 * em(doan(t, 23.5, 23.9)) };
  return { ...p, dau: '34', nhun: cuoi };
}

// ĐỒ VẬT vẽ bằng mã (giấy cắt: viền đậm + bóng nhẹ)
function giay(ctx, fn) { ctx.save(); ctx.shadowColor = 'rgba(40,25,10,0.3)'; ctx.shadowBlur = 4; ctx.shadowOffsetX = 2; ctx.shadowOffsetY = 3; fn(); ctx.restore(); }
function banChai(ctx, x, y, goc, mau, co = 1) {   // đầu lông ở (x, y), cán chéo xuống
  giay(ctx, () => {
    ctx.translate(x, y); ctx.rotate((goc * Math.PI) / 180); ctx.scale(co, co);
    ctx.fillStyle = mau; ctx.strokeStyle = 'rgba(60,40,20,0.55)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(-6, 4, 12, 78, 6); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-8, -14, 16, 20, 4); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#cfe6f2'; ctx.lineWidth = 1.5; for (let i = -9; i < 6; i += 5) { ctx.beginPath(); ctx.moveTo(-6, i); ctx.lineTo(6, i); ctx.stroke(); }
  });
}
function luoc(ctx, x, y, goc, co = 1) {   // lược chải tóc: đầu bầu dục nâu có chấm lông đen
  giay(ctx, () => {
    ctx.translate(x, y); ctx.rotate((goc * Math.PI) / 180); ctx.scale(co, co);
    ctx.fillStyle = '#9a5a2e'; ctx.strokeStyle = 'rgba(50,30,15,0.6)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(-7, 18, 14, 80, 6); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(0, -6, 26, 34, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#3a2416'; for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) if (i * i / 5 + j * j / 5 < 1.2) { ctx.beginPath(); ctx.arc(i * 8, -6 + j * 10, 2.6, 0, Math.PI * 2); ctx.fill(); }
  });
}
const mieng = (n, p, ben = -1) => ({ x: p.x + ben * CHO[n].cao * 0.1, y: p.y - (p.nhun ?? 0) * 14 - CHO[n].cao * CHO[n].mieng });
function giot(ctx, x, y, r, mo = 1) {
  ctx.save(); ctx.globalAlpha = mo; ctx.fillStyle = '#7cc4ef'; ctx.strokeStyle = '#3f8fc4'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.beginPath(); ctx.arc(x - r * 0.35, y - r * 0.35, r * 0.3, 0, Math.PI * 2); ctx.fill(); ctx.restore();
}

function doVat(ctx, t, P) {
  // Papa đánh răng bằng LƯỢC (cảnh 2), bằng bàn chải xanh lá (cảnh 3)
  const bob = (n, f = 2.4) => CHO[n].cao * 0.035 * lac(t, f);
  if (trong(t, 7.9, 10.2)) { const m = mieng('papa', P.papa); luoc(ctx, m.x - 6, m.y + bob('papa'), -35, 0.9); }
  if (trong(t, 20.1, 21.8)) { const m = mieng('papa', P.papa); banChai(ctx, m.x, m.y + bob('papa'), -40, '#5fb36a', 1.1); }
  // Mabel: bàn chải hồng
  if (trong(t, 14.4, 18.1) || trong(t, 37.9, 39.8)) { const m = mieng('mabel', P.mabel); banChai(ctx, m.x, m.y + bob('mabel'), -40, '#f08aa6', 0.95); }
  // Mabel đưa bàn chải xanh dương cho Tup (bay vòng cung), Tup đánh
  if (trong(t, 13.0, 13.7)) {
    const u = em(doan(t, 13.0, 13.7)), a = { x: 860, y: 420 }, b = { x: 760, y: 560 };
    banChai(ctx, a.x + (b.x - a.x) * u, a.y + (b.y - a.y) * u - 90 * Math.sin(Math.PI * u), -40 + 360 * u, '#5b8fd6', 0.8);
  }
  if (trong(t, 13.7, 18.1) || trong(t, 19.9, 23.8)) banChai(ctx, P.tup.x + 58, P.tup.y - 105, 170, '#5b8fd6', 0.8);   // cầm ở tay
  if (trong(t, 18.2, 19.9)) { const m = mieng('tup', P.tup); banChai(ctx, m.x, m.y + bob('tup', 2.8), -40, '#5b8fd6', 0.8); }
  // Tup phun: giọt nước bay vòng cung trúng kính Papa, rồi đọng trên kính
  const tu = mieng('tup', P.tup, -0.4), den = { x: CHO.papa.x + 8, y: CHO.papa.y - CHO.papa.cao * CHO.papa.mat };
  if (trong(t, 24.6, 25.0)) for (let i = 0; i < 7; i++) {
    const u = doan(t, 24.6 + i * 0.025, 24.9 + i * 0.025), r = 9 - i * 0.8;
    if (u > 0 && u < 1) giot(ctx, tu.x + (den.x - tu.x) * u + Math.sin(i * 3) * 14, tu.y + (den.y - tu.y) * u - 120 * Math.sin(Math.PI * u) + Math.cos(i * 5) * 10, r);
  }
  if (trong(t, 24.9, 27.2)) for (let i = 0; i < 6; i++) {
    const roi = 22 * doan(t, 25.0 + i * 0.12, 27.0);
    giot(ctx, den.x + [-48, -30, -12, 18, 36, 52][i], den.y + [-6, 8, -2, 4, -8, 10][i] + roi, 5 + (i % 3), 1 - doan(t, 26.6, 27.2));
  }
  if (trong(t, 24.85, 25.3)) {   // tia bắn "splash"
    ctx.save(); ctx.strokeStyle = '#3f8fc4'; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.globalAlpha = 1 - doan(t, 25.0, 25.3);
    for (let i = 0; i < 8; i++) { const g = (i / 8) * Math.PI * 2, r0 = 30 + 40 * doan(t, 24.85, 25.3); ctx.beginPath(); ctx.moveTo(den.x + Math.cos(g) * r0, den.y + Math.sin(g) * r0); ctx.lineTo(den.x + Math.cos(g) * (r0 + 16), den.y + Math.sin(g) * (r0 + 16)); ctx.stroke(); }
    ctx.restore();
  }
}

// CHỮ: phụ đề trên cùng (cảnh), thẻ chữ to (ôn), tựa
function the(ctx, x, y, w, h, mo) {
  ctx.save(); ctx.globalAlpha = mo; ctx.shadowColor = 'rgba(40,25,10,0.35)'; ctx.shadowBlur = 10; ctx.shadowOffsetY = 5;
  ctx.fillStyle = '#fff6e6'; ctx.strokeStyle = '#e2a54a'; ctx.lineWidth = 6; ctx.beginPath(); ctx.roundRect(x - w / 2, y - h / 2, w, h, 28); ctx.fill(); ctx.stroke(); ctx.restore();
}
function lopChu(ctx, t) {
  if (t < 4.0) {   // tựa
    const mo = Math.min(doan(t, 0.2, 0.7), 1 - doan(t, 3.4, 4.0)), nay = 1 + 0.06 * Math.sin(Math.PI * doan(t, 0.2, 0.8));
    ctx.save(); ctx.translate(W / 2, 84); ctx.scale(nay, nay); the(ctx, 0, 0, 620, 150, mo);
    veLogo(ctx, 0, -30, 50, { mo, nay: 1, t });
    chu(ctx, 'Brush Your Teeth!', 0, 34, 54, { mau: '#e2603c', vien: '#fff6e6', mo, day: 6 }); ctx.restore();
    return;
  }
  if (t > 51.4) {   // logo chào cuối, nhảy theo nhạc chủ đề
    const mo = doan(t, 51.4, 51.9), nay = 1 + 0.08 * Math.sin(Math.PI * doan(t, 51.4, 51.9));
    ctx.save(); ctx.translate(W / 2, 92); ctx.scale(nay, nay); the(ctx, 0, 0, 560, 130, mo); veLogo(ctx, 0, 0, 70, { mo, nay: 1, t }); ctx.restore();
    return;
  }
  if (trong(t, 32.2, 34.4)) {   // vào phần ôn
    const mo = Math.min(doan(t, 32.2, 32.6), 1 - doan(t, 34.0, 34.4));
    the(ctx, W / 2, 120, 760, 120, mo); chu(ctx, 'Let’s say it together!', W / 2, 120, 62, { mau: '#e2603c', vien: '#fff6e6', mo, day: 6 });
    return;
  }
  const l = LOI.find((x) => x.on && trong(t, x.a - 0.2, x.b + 2.4));
  if (l) {   // thẻ chữ to + "Your turn!" với 2 chấm đếm ngược
    const mo = Math.min(doan(t, l.a - 0.2, l.a), 1 - doan(t, l.b + 2.1, l.b + 2.4)), nay = 1 + 0.05 * Math.sin(Math.PI * doan(t, l.a, l.a + 0.35));
    ctx.save(); ctx.translate(W / 2, 115); ctx.scale(nay, nay); the(ctx, 0, 0, 700, 140, mo);
    chu(ctx, l.chu, 0, 0, 80, { mau: '#3b6fb6', vien: '#fff6e6', mo, day: 6 }); ctx.restore();
    if (t > l.b + 0.1) {
      const u = doan(t, l.b + 0.1, l.b + 2.1), nhip = 1 + 0.08 * Math.sin(t * 9);
      chu(ctx, 'Your turn!', W / 2, 232, 44 * nhip, { mau: '#ffd75e', mo });
      for (let i = 0; i < 2; i++) { ctx.save(); ctx.globalAlpha = mo * (u < (i + 1) / 2 ? 1 : 0.25); ctx.fillStyle = '#e2603c'; ctx.beginPath(); ctx.arc(W / 2 - 18 + i * 36, 278, 10, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
    }
    return;
  }
  const d = LOI.find((x) => !x.on && trong(t, x.a - 0.1, x.b + 0.3));
  if (!d) return;
  chu(ctx, d.chu, W / 2, 62, 44, { mo: Math.min(doan(t, d.a - 0.1, d.a + 0.05), 1 - doan(t, d.b + 0.1, d.b + 0.3)) });
}

const THU_TU = ['mama', 'papa', 'tup', 'mabel'];
function ve(ctx, t) {
  ctx.drawImage(nen, LECH_NEN, 0, goc.width * CO_NEN, H);
  const P = {};
  for (const n of THU_TU) {
    const p = (P[n] = tuThe(n, t)), c = CHO[n];
    bongDat(ctx, p.x, p.y + 4, c.cao * 0.27, 0.22);
    const s = apDung(camXucTai(CAM[n], t), tuDong(t, c.hat));
    const m = khauHinh(CUES[n], t);
    if (m && m !== 'X') s.mieng = m;
    veNV(ctx, NV[n], { ...p, s, t: t + c.hat });
  }
  doVat(ctx, t, P);
  lopChu(ctx, t);
  const ra = doan(t, GIAY - 0.7, GIAY); if (ra > 0) { ctx.fillStyle = `rgba(0,0,0,${ra})`; ctx.fillRect(0, 0, W, H); }
}

const moc = process.argv.find((a) => a.startsWith('--moc='));
if (moc) {
  const c = createCanvas(W, H), x = c.getContext('2d');
  for (const g of moc.slice(6).split(',').map(Number)) { x.clearRect(0, 0, W, H); ve(x, g); writeFileSync(join(RA, `tap1-moc-${g}.png`), c.toBuffer('image/png')); }
  console.log('mốc xong');
} else {
  // tiếng: lời (mỗi câu đúng giây bắt đầu) + tiếng động, rồi nhạc chủ đề. Đoạn cười câm → dừng, không xuất bản thiếu tiếng.
  const doanCam = soatCam(CAM, LOI, TIENG);
  if (doanCam.length) { console.error('ĐOẠN CÂM:\n' + doanCam.join('\n')); process.exit(1); }
  const moi = await dungKho(TIENG); if (moi) console.log(`sinh ${moi} tiếng mới vào kho`);
  const am = join(RA, 'tap1-thoai.wav');
  tronLop({ loi: LOI.map((l) => ({ tep: join(AM, `${l.tep}.mp3`), a: l.a })), tieng: TIENG, giay: GIAY, ra: am });
  const tron = join(RA, 'tap1-am.wav');
  tronNhac(am, GIAY, tron, { to: [[0, 3.4]] });   // mở = câu đầu bài chủ đề, nền không lời dưới thoại, outro = câu cuối bài
  const cam = join(RA, 'tap1-danh-rang.cam.mp4'), ra = join(RA, 'tap1-danh-rang.mp4');
  await xuat(ve, GIAY, cam);
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', cam, '-i', tron, '-c:v', 'copy', '-c:a', 'aac', '-b:a', '160k', '-shortest', ra]);
  console.log(ra);
}
