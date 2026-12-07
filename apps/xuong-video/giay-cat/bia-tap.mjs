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
// chạy lại tập đã có bìa → giữ mẫu cũ nếu còn hợp luật (bìa đổi tối thiểu), mẫu bị loại thì chọn mẫu mới.
// Ứng viên xếp theo thứ tự đó; lấy ứng viên ĐẦU TIÊN mà vùng cắt không để chữ đè mặt / cắt dở đầu (catBia điểm < 300) — mẫu có ô tiêu đề
// nằm giữa ô ảnh thì 4 nhân vật dàn ngang kiểu gì cũng bị đè (tap16 07/12/2026), nên chọn mẫu phải nhìn khung phim chứ không chỉ băm slug.
const ungVien = arg('mau-id') ? MAU_BIA.filter((b) => b.id === arg('mau-id'))
  : (() => { const chua = MAU_BIA.filter((b) => !daDung.has(b.id) && b.id !== so[slug]?.mau_id).sort((a, b) => bam(slug + a.id) - bam(slug + b.id)), khacPhia = (b) => !truoc || phia(b) !== phia(truoc);
    // ưu tiên mẫu khác phía tập trước; hết thì mẫu chưa dùng cùng phía (bộ lọc phía từng chỉ chừa 3 mẫu, cả 3 đè mặt — tap16)
    return [...MAU_BIA.filter((b) => b.id === so[slug]?.mau_id), ...chua.filter(khacPhia), ...chua.filter((b) => !khacPhia(b))]; })();
if (!ungVien.length) { console.error(`✗ không có mẫu hợp (kho ${MAU_BIA.length} mẫu dùng được / ${KHO.length})`); process.exit(1); }
const cat = (arg('cat') ?? '160,140,960,520').split(',').map(Number);

// khung phim có phụ đề ở dải trên cùng (≈ 14% cao) — bìa luôn cắt bỏ dải đó, đầu nhân vật bắt đầu từ ~20%
const DAI_CHU = /-bia-/.test(khung) ? 0 : 0.15; // khung sạch (khuon-tap --bia=) thì không cần cắt
const W = 1280, H = 720, c = createCanvas(W, H), x = c.getContext('2d'), anh = await loadImage(khung), sx = anh.width / W;
const hop = (p) => ({ X: p.x * W, Y: p.y * H, R: p.w * W, C: p.h * H });
const xoay = (p, ve) => { const { X, Y, R, C } = hop(p); x.save(); x.translate(X + R / 2, Y + C / 2); x.rotate((p.xoay ?? 0) * Math.PI / 180); ve(-R / 2, -C / 2, R, C); x.restore(); };
const tepDau = khung.replace(/\.png$/, '.json'), dau = existsSync(tepDau) ? JSON.parse(readFileSync(tepDau, 'utf8')) : null;
// xếp chữ: cỡ to nhất vừa khối r×h, ≤ dongMax dòng — dùng chung cho vẽ (chuKhoi) và chấm mẫu (catBia: chữ bé = phạt)
function vuaChu(s, r, h, coMax, dongMax = 3) {
  const rong = r * 0.96, cao = h * 1.15, tu = s.split(' '); let best = null;
  for (let co = coMax; co >= 28 && !best; co -= 3) { x.font = `${co}px F7`; const dong = []; let d = '';
    for (const t of tu) { const thu = d ? `${d} ${t}` : t; if (x.measureText(thu).width <= rong || !d) d = thu; else { dong.push(d); d = t; } } dong.push(d);
    if (dong.length <= dongMax && dong.every((l) => x.measureText(l).width <= rong) && dong.length * co * 1.05 <= cao) best = { co, dong }; }
  if (!best) { let co = coMax; x.font = `${co}px F7`; while (co > 14 && x.measureText(s).width > rong) { co -= 2; x.font = `${co}px F7`; } best = { co, dong: [s] }; }
  return best;
}
function catBia(B) {
  const { X, Y, R, C } = hop(B.anh), vx = Math.max(0, X), vy = Math.max(0, Y), r = Math.min(W, X + R) - vx, h = Math.min(H, Y + C) - vy, a = vx, b = vy;
  const [cx, cy, cw, ch] = cat, k = Math.max(r / cw, h / ch); let w = r / k, hh = h / k;
  let y0 = Math.min(Math.max(H * DAI_CHU, cy - (hh - ch) * 0.2), H - hh), sxo = Math.min(Math.max(0, cx + (cw - w) / 2), W - w);
  // có hộp đầu nhân vật (khuon-tap --bia= ghi ra/<ma>-bia-<giây>.json) → dò vùng cắt: đủ mọi cái đầu trong ảnh, KHÔNG đầu nào nằm dưới
  // khối tiêu đề / dòng phụ / ô ảnh phụ (chữ đè mặt tap14/16/20 07/12/2026); hoà điểm thì cắt chặt hơn, gần giữa hơn
  let diem = 0;
  if (dau?.length) {
    const tranh = [B.tieu, B.phu, ...B.anhPhu].filter(Boolean).map(hop), sau = (q) => tranh.reduce((s, t) => s + Math.max(0, Math.min(q.x1, t.X + t.R) - Math.max(q.x0, t.X)) * Math.max(0, Math.min(q.y1, t.Y + t.C) - Math.max(q.y0, t.Y)), 0);
    let tot = null;
    for (let f = 0.7; f <= 1.6; f += 0.05) { const ww = Math.min(W, (r / k) * f), hx = ww * h / r; if (hx > H + 0.5) break;
      const top = Math.min(...dau.map((d) => d.y0)), yy = Math.min(Math.max(H * DAI_CHU, top - hx * 0.06), H - hx);
      for (let xx = 0; xx <= W - ww + 0.5; xx += 8) {
        const ve = (d) => ({ x0: a + (d.x0 - xx) * r / ww, x1: a + (d.x1 - xx) * r / ww, y0: b + (d.y0 - yy) * h / hx, y1: b + (d.y1 - yy) * h / hx });
        // phạt: mặt bị chữ đè (nặng) · đầu bị mép cắt dở (nặng) · nhân vật ra HẲN ngoài bìa (nhẹ — 4 nhân vật dàn ngang thì bìa chỉ cần 2–3 mặt rõ) · < 2 mặt rõ (rất nặng)
        let diem = f * 40 + Math.abs(xx + ww / 2 - W / 2) * 0.02, ro = 0;
        for (const d of dau) { const q = ve(d), dt = (q.x1 - q.x0) * (q.y1 - q.y0), trong = Math.max(0, Math.min(q.x1, a + r, W) - Math.max(q.x0, a, 0)) * Math.max(0, Math.min(q.y1, b + h, H) - Math.max(q.y0, b, 0)) / dt;
          const de = trong > 0 ? sau(q) / dt : 0;
          diem += trong <= 0 ? 150 : (1 - trong) * 1000 + de * 900; if (trong > 0.97 && de < 0.03) ro++; }
        if (ro < Math.min(2, dau.length)) diem += 3000;
        if (!tot || diem < tot.diem) tot = { diem, xx, yy, ww, hx }; } }
    if (tot) { ({ xx: sxo, yy: y0, ww: w, hx: hh } = tot); diem = tot.diem; }
  }
  // chữ tiêu đề xếp ra bé (< 95px trên khung 1280) → đọc không ra trên điện thoại (tap14 lần đổi mẫu đầu 07/12/2026)
  { const t = hop(B.tieu); diem += Math.max(0, 95 - vuaChu(chu, t.R, t.C, 150).co) * 30; }
  return { diem, X, Y, R, C, a, b, r, h, sxo, y0, w, hh };
}
let B, CB;
for (const u of ungVien.slice(0, 40)) { const k = catBia(u); if (process.env.DEBUG_BIA) console.error(u.id, k.diem.toFixed(0), JSON.stringify(hop(u.tieu))); if (!CB || k.diem < CB.diem) { B = u; CB = k; } if (k.diem < 300) break; }
if (CB.diem >= 300) console.error(`⚠ bìa: không mẫu nào tránh hẳn được chữ đè mặt (điểm ${CB.diem.toFixed(0)}) — lấy mẫu ít đè nhất`);
const mauI = so[slug]?.mau ?? ((cu.at(-1)?.mau ?? -1) + 1) % MAU.length, M = MAU[mauI];

// 1. nền → màu thương hiệu (giữ vị trí / độ mờ của mẫu)
x.fillStyle = M.nen; x.fillRect(0, 0, W, H);
B.nen.forEach((p, i) => xoay(p, (a, b, r, h) => { x.globalAlpha = p.mo ?? 1; x.fillStyle = p.loai === 'nen' ? M.nen : [M.nhan, M.vien, M.chu][i % 3];
  x.beginPath(); x.roundRect(a, b, r, h, Math.min(r, h) * (p.loai === 'nen' ? 0 : 0.12)); x.fill(); x.globalAlpha = 1; }));
// 2. ô ảnh ← khung phim, cắt phủ kín ô theo vùng --cat (căn trên để không mất mặt)
// ô ảnh mẫu Crello hay TRÀN ra ngoài khung (tap16: y −56%, rộng 148%) → cắt theo cả ô thì đầu nhân vật rơi ra ngoài bìa (tap14/16/20 07/12/2026).
// Khung phim chỉ vẽ vào PHẦN Ô NHÌN THẤY (giao với khung bìa); ô ảnh chính đã bị lọc xoay ≤ 3° nên bỏ qua xoay ở đây.
{ const { X, Y, R, C, a, b, r, h, sxo, y0, w, hh } = CB;
  x.save(); x.beginPath(); x.roundRect(X, Y, R, C, Math.min(R, C) * 0.04); x.clip();
  const y1 = Math.max(y0, H * DAI_CHU);
  x.drawImage(anh, sxo * sx, y1 * sx, w * sx, Math.min(hh, H - y1) * sx, a, b, r, h); x.restore(); }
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
  const { co, dong } = vuaChu(s, r, h, coMax, dongMax), canh = p.canh === 'trai' ? 'left' : p.canh === 'phai' ? 'right' : 'center';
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
console.log(`✓ ${ra} · mẫu Crello ${B.id} "${B.ten}" (ảnh ${phia(B)}) · màu ${mauI} · điểm đè mặt ${CB.diem.toFixed(0)} · kho ${MAU_BIA.length} mẫu dùng được · xem mẫu gốc: ${join(G, '../src/lib/xuong-video/bo-cuc/xem', B.id + '.png')}`);
