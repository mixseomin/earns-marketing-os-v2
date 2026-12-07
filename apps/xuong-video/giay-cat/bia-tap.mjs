// BÌA TẬP kênh Mabel & Tup — BỐ CỤC LẤY TỪ KHO MẪU THẬT, không tự nghĩ (anh 07/12/2026: "thumb sẽ bị giống nhau hàng loạt… có nhiều kiểu bố cục
// làm poster, thumbnail… có thư viện git"). Kho = Crello 16:9 (cyberagent/crello, CDLA-Permissive-2.0; lấy bằng scripts/bo-cuc/lay-crello.mjs →
// src/lib/xuong-video/bo-cuc/crello-16x9.json). Mỗi mẫu: ô ảnh lớn nhất ← khung phim (cắt theo --cat), khối chữ to nhất ← tiêu đề, khối chữ thứ hai ←
// --phu, mảng nền/hình ← màu thương hiệu xoay vòng. Sổ so-bia.json ghi mẫu + màu theo slug; không --mau-id thì máy chọn mẫu chưa dùng, khác hẳn tập trước.
//   node bia-tap.mjs <khung.png> "<dòng chữ>" <ra.jpg> --slug <slug> [--phu "Episode 3"] [--mau-id <id Crello>] [--cat x,y,w,h]
//   --cat = vùng nhân vật + đồ vật chính trên khung 1280×720 (mặc định giữa khung).
import { createCanvas, loadImage, GlobalFonts } from '@napi-rs/canvas';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
const G = dirname(fileURLToPath(import.meta.url)), [khung, chu, ra] = process.argv.slice(2);
const arg = (k) => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? process.argv[i + 1] : null; };
const slug = arg('slug'); if (!khung || !chu || !ra || !slug) { console.error('dùng: <khung> "<chữ>" <ra.jpg> --slug <slug> [--phu …] [--mau-id …] [--cat x,y,w,h]'); process.exit(2); }
GlobalFonts.registerFromPath(join(G, 'thuong-hieu/font/fredoka-700.ttf'), 'F7');

// bảng màu thương hiệu xoay vòng: chữ · viền chữ · nền · nhấn
const MAU = [{ chu: '#f2a93b', vien: '#5a3418', nen: '#fff8ec', nhan: '#e2603c' }, { chu: '#ffffff', vien: '#2f5f9e', nen: '#ffd75e', nhan: '#2f5f9e' },
  { chu: '#ffe14d', vien: '#b3361b', nen: '#e2603c', nhan: '#ffe14d' }, { chu: '#ffffff', vien: '#3d7a3a', nen: '#9fd3a0', nhan: '#3d7a3a' }];

// KHO MẪU: chỉ giữ mẫu dùng được cho bìa — có ô ảnh ≥ 18% khung và khối chữ ≥ 3% khung
const KHO = JSON.parse(readFileSync(join(G, '../src/lib/xuong-video/bo-cuc/crello-16x9.json'), 'utf8'));
const dt = (p) => p.w * p.h;
function rutMau(m) {
  const anh = m.phan_tu.filter((p) => (p.loai === 'anh' || p.loai === 'mat-na') && dt(p) >= 0.18).sort((a, b) => dt(b) - dt(a))[0];
  const chuS = m.phan_tu.filter((p) => p.loai === 'chu' && p.chu?.trim() && dt(p) >= 0.012).sort((a, b) => b.co * dt(b) - a.co * dt(a));
  if (!anh || !chuS.length || dt(chuS[0]) < 0.03) return null;
  if (Math.abs(anh.xoay ?? 0) > 3) return null; // ô ảnh chính xoay (180° = phim lộn ngược, tap6 07/12/2026)
  const anhPhu = m.phan_tu.filter((p) => (p.loai === 'anh' || p.loai === 'mat-na') && p !== anh && dt(p) >= 0.03).slice(0, 3);
  // hình SVG của mẫu (icon, mảng màu) KHÔNG vẽ: tái dựng thành chữ nhật màu đặc chỉ ra khối xanh/lục trơn che nửa bìa + ô vuông vô nghĩa
  // (tap4, tap9 — anh "Fix ngay" 07/12/2026). 
  // ô ảnh chính phải GẦN KÍN KHUNG (≥ 90% rộng × 85% cao trong khung): ô hẹp/cao thì cắt phóng vào thân, mất đầu nhân vật (tap8, tap9) và để dải nền trơn cạnh ảnh
  const rongA = Math.min(1, anh.x + anh.w) - Math.max(0, anh.x), caoA = Math.min(1, anh.y + anh.h) - Math.max(0, anh.y);
  if (rongA < 0.9 || caoA < 0.85) return null;
  const giao = (a, b) => Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
  const phu = chuS.slice(1).find((p) => giao(p, chuS[0]) === 0) ?? null;
  return { id: m.id, ten: m.ten, anh, anhPhu, tieu: chuS[0], phu, nen: m.phan_tu.filter((p) => p.loai === 'nen') };
}
const MAU_BIA = KHO.map(rutMau).filter(Boolean);
const SO = join(G, 'so-bia.json'), so = existsSync(SO) ? JSON.parse(readFileSync(SO, 'utf8')) : {};
const cu = Object.entries(so).filter(([s]) => s !== slug).map(([, v]) => v), daDung = new Set(cu.map((v) => v.mau_id));
// chọn: mẫu chưa dùng, xếp theo băm slug (ổn định khi chạy lại cùng tập); tránh mẫu có ô ảnh cùng phía với tập trước
const phia = (b) => (b.anh.x + b.anh.w / 2 < 0.4 ? 'trai' : b.anh.x + b.anh.w / 2 > 0.6 ? 'phai' : 'giua');
const bam = (s) => createHash('md5').update(s).digest().readUInt32BE(0);
const truoc = MAU_BIA.find((b) => b.id === cu.at(-1)?.mau_id);
// chạy lại tập đã có bìa → giữ mẫu cũ nếu còn hợp luật (bìa đổi tối thiểu), mẫu bị loại thì chọn mẫu mới
const B = arg('mau-id') ? MAU_BIA.find((b) => b.id === arg('mau-id'))
  : MAU_BIA.find((b) => b.id === so[slug]?.mau_id) ?? MAU_BIA.filter((b) => !daDung.has(b.id) && (!truoc || phia(b) !== phia(truoc))).sort((a, b) => bam(slug + a.id) - bam(slug + b.id))[0];
if (!B) { console.error(`✗ không có mẫu hợp (kho ${MAU_BIA.length} mẫu dùng được / ${KHO.length})`); process.exit(1); }
const mauI = so[slug]?.mau ?? ((cu.at(-1)?.mau ?? -1) + 1) % MAU.length, M = MAU[mauI];
const cat = (arg('cat') ?? '160,140,960,520').split(',').map(Number);

// khung phim có phụ đề ở dải trên cùng (≈ 14% cao) — bìa luôn cắt bỏ dải đó, đầu nhân vật bắt đầu từ ~20%
const DAI_CHU = /-bia-/.test(khung) ? 0 : 0.15; // khung sạch (khuon-tap --bia=) thì không cần cắt
const W = 1280, H = 720, c = createCanvas(W, H), x = c.getContext('2d'), anh = await loadImage(khung), sx = anh.width / W;
const hop = (p) => ({ X: p.x * W, Y: p.y * H, R: p.w * W, C: p.h * H });
const xoay = (p, ve) => { const { X, Y, R, C } = hop(p); x.save(); x.translate(X + R / 2, Y + C / 2); x.rotate((p.xoay ?? 0) * Math.PI / 180); ve(-R / 2, -C / 2, R, C); x.restore(); };

// 1. nền → màu thương hiệu (giữ vị trí / độ mờ của mẫu)
x.fillStyle = M.nen; x.fillRect(0, 0, W, H);
B.nen.forEach((p, i) => xoay(p, (a, b, r, h) => { x.globalAlpha = p.mo ?? 1; x.fillStyle = p.loai === 'nen' ? M.nen : [M.nhan, M.vien, M.chu][i % 3];
  x.beginPath(); x.roundRect(a, b, r, h, Math.min(r, h) * (p.loai === 'nen' ? 0 : 0.12)); x.fill(); x.globalAlpha = 1; }));
// 2. ô ảnh ← khung phim, cắt phủ kín ô theo vùng --cat (căn trên để không mất mặt)
xoay(B.anh, (a, b, r, h) => { const [cx, cy, cw, ch] = cat, k = Math.max(r / cw, h / ch), w = r / k, hh = h / k;
  x.save(); x.beginPath(); x.roundRect(a, b, r, h, Math.min(r, h) * 0.04); x.clip();
  const y0 = Math.min(Math.max(H * DAI_CHU, cy - (hh - ch) * 0.2), H - hh), y1 = Math.max(y0, H * DAI_CHU);
  x.drawImage(anh, Math.min(Math.max(0, cx + (cw - w) / 2), W - w) * sx, y1 * sx, w * sx, Math.min(hh, H - y1) * sx, a, b, r, h); x.restore(); });
// 2b. ô ảnh phụ ← khung khác của cùng tập (ra/<slug>-bia-*.png từ khuon-tap --bia=, thiếu thì -moc-), không có thì cắt vùng khác của khung chính
const { readdirSync } = await import('node:fs');
const khac = readdirSync(dirname(khung)).filter((f) => f.startsWith(`${slug}-${DAI_CHU ? 'moc' : 'bia'}-`) && f.endsWith('.png') && join(dirname(khung), f) !== khung).sort();
for (const [i, p] of B.anhPhu.entries()) {
  const f = khac[Math.floor((i + 1) * khac.length / (B.anhPhu.length + 1))];
  const a2 = f ? await loadImage(join(dirname(khung), f)) : anh; // thiếu khung khác → cắt vùng khác của khung chính, cấm tô mảng màu đặc (che kín bìa tap6)
  xoay(p, (a, b, r, h) => { x.save(); x.beginPath(); x.roundRect(a, b, r, h, Math.min(r, h) * 0.06); x.clip();
    if (a2) { const y0 = a2.height * DAI_CHU, sw = a2.width, sh = a2.height - y0, k = Math.max(r / sw, h / sh), cw2 = r / k, ch2 = h / k;
      x.drawImage(a2, f ? (sw - cw2) / 2 : Math.max(0, Math.min(sw - cw2, sw * [0.2, 0.75, 0.5][i % 3] - cw2 / 2)), y0, cw2, ch2, a, b, r, h); }
    x.restore(); x.lineWidth = 6; x.strokeStyle = M.nen; x.beginPath(); x.roundRect(a, b, r, h, Math.min(r, h) * 0.06); x.stroke(); });
}
// 3. chữ: to nhất vừa khối của mẫu, tự xuống dòng ≤ 3 dòng, viền dày màu thương hiệu
function chuKhoi(s, p, coMax, dongMax = 3) { xoay(p, (a, b, r, h) => {
  const rong = r * 0.96, cao = h * 1.15, tu = s.split(' '); let best = null;
  for (let co = coMax; co >= 28 && !best; co -= 3) { x.font = `${co}px F7`; const dong = []; let d = '';
    for (const t of tu) { const thu = d ? `${d} ${t}` : t; if (x.measureText(thu).width <= rong || !d) d = thu; else { dong.push(d); d = t; } } dong.push(d);
    if (dong.length <= dongMax && dong.every((l) => x.measureText(l).width <= rong) && dong.length * co * 1.05 <= cao) best = { co, dong }; }
  if (!best) { let co = coMax; x.font = `${co}px F7`; while (co > 14 && x.measureText(s).width > rong) { co -= 2; x.font = `${co}px F7`; } best = { co, dong: [s] }; }
  const { co, dong } = best, canh = p.canh === 'trai' ? 'left' : p.canh === 'phai' ? 'right' : 'center';
  const tx = canh === 'left' ? a : canh === 'right' ? a + r : a + r / 2;
  // tấm nền đỡ chữ khi khối chữ nằm đè lên ảnh (mẫu gốc dựa vào ảnh tối, khung phim của mình sáng)
  x.font = `${co}px F7`; const rongThat = Math.max(...dong.map((l) => x.measureText(l).width)), caoThat = dong.length * co * 1.05, pad = co * 0.3;
  const px = canh === 'left' ? a : canh === 'right' ? a + r - rongThat : a + (r - rongThat) / 2;
  x.globalAlpha = 0.92; x.fillStyle = M.nen; x.beginPath(); x.roundRect(px - pad, b + h / 2 - caoThat / 2 - pad * 0.6, rongThat + pad * 2, caoThat + pad * 1.2, co * 0.35); x.fill(); x.globalAlpha = 1;
  x.textAlign = canh; x.textBaseline = 'middle'; x.lineJoin = 'round';
  dong.forEach((l, i) => { const y = b + h / 2 + (i - (dong.length - 1) / 2) * co * 1.05; x.lineWidth = co * 0.18; x.strokeStyle = M.vien; x.strokeText(l, tx, y); x.fillStyle = M.chu; x.fillText(l, tx, y); });
}); }
chuKhoi(chu, B.tieu, 150);
if (arg('phu') && B.phu) chuKhoi(arg('phu'), B.phu, 64, 1);
// 4. logo góc dưới, phía không đè tiêu đề
const logo = await loadImage(join(G, 'thuong-hieu/logo.png')), lw = 220, lh = lw * logo.height / logo.width, tieuPhai = B.tieu.x + B.tieu.w / 2 > 0.5;
x.drawImage(logo, tieuPhai ? 24 : W - lw - 24, H - lh - 20, lw, lh);
writeFileSync(ra, c.toBuffer('image/jpeg', 92));
so[slug] = { mau_id: B.id, mau: mauI, chu }; writeFileSync(SO, JSON.stringify(so, null, 1));
console.log(`✓ ${ra} · mẫu Crello ${B.id} "${B.ten}" (ảnh ${phia(B)}) · màu ${mauI} · kho ${MAU_BIA.length} mẫu dùng được · xem mẫu gốc: ${join(G, '../src/lib/xuong-video/bo-cuc/xem', B.id + '.png')}`);
