// BỘ MẶT GIẤY CẮT (kênh bé Mabel & Tup, 07/12/2026) — dựng MỘT lần, dùng cho mọi nhân vật, mọi tập.
// Cách các hãng hoạt hình cắt giấy / Toon Boom / Moho làm: đầu là một mảnh TRƠN (AI vẽ, không mắt / mày / miệng), còn mắt, mày, miệng, má, nước mắt
// là các bộ phận RỜI do code vẽ theo THAM SỐ — nên biểu cảm không bị giới hạn ở vài ảnh có sẵn, pha trộn được giữa hai cảm xúc, chớp mắt / liếc / khẩu hình
// tự động. Mỗi nhân vật chỉ cần một tệp NEO (toạ độ mắt, miệng, má trên ảnh đầu) + màu.
//
//   import { veDau, CAM_XUC, tron, tuDong, khauHinh } from './mat.mjs'
//   veDau(ctx, anhDau, NEO, trangThai, { x, y, co, xoay, lat })     // vẽ đầu + mặt trong cùng một hệ toạ độ (xoay / lật / co đi theo)
//   trangThai = { ...CAM_XUC.vui, mieng: 'C', ...tuDong(t) }         // hoặc tron(CAM_XUC.vui, CAM_XUC.ngacNhien, 0.4)
//
// THAM SỐ (mọi số đều trộn được):
//   mo        độ mở mắt 0 (nhắm) … 1 (mở) … 1.25 (trợn)
//   cuoiMat   0 … 1: mắt cong lên kiểu cười híp (^ ^)
//   mi        mí trên nghiêng: + giận (đầu trong cụp) · − buồn (đầu ngoài cụp)
//   nhinX/Y   hướng nhìn −1 … 1 · dongTu: cỡ con ngươi (0.8 nhỏ – sợ, 1.2 to – thích)
//   mayCao    lông mày −1 (hạ) … 1 (nhướng) · mayGoc: + giận (chụm xuống giữa) / − lo (dựng lên giữa) · mayCong
//   mieng     khẩu hình Rhubarb: A M/B/P khép · B răng khép (S/T/K) · C mở vừa · D mở to · E tròn vừa · F chu môi (U/W) · G F/V · H L (lưỡi) · X nghỉ
//   cuoi      khoé miệng −1 (mếu) … 1 (cười) · rongMieng: hệ số rộng
//   nhay      > 0.5: nháy mắt phải (người xem) — tinh nghịch
//   ma        má hồng 0…1 (> 1: thêm vạch đỏ mặt kiểu anime) · nuocMat 0…1 · moHoi 0…1 · lapLanh 0…1 (đốm sáng mắt to)
// CỰC ĐỘ (hỷ nộ ái ố — kỹ thuật phóng đại của hoạt hình):
//   mieng thêm  R nghiến răng · L lè lưỡi · Z miệng méo gợn sóng   ·  moTo: hệ số mở miệng (1.5 = gào)  ·  lechMieng −1…1: méo xệch một bên
//   matTim 0/1 mắt trái tim (đập) · matSao 0/1 đốm sáng hình sao · trangMat 0/1 mắt trắng con ngươi bé (điên / sốc)
//   matLech −1…1: nheo một mắt (+ mắt phải người xem) · mayLech −1…1: nhướng một bên mày
//   do 0…1 mặt đỏ bừng từ đỉnh đầu · u 0…1 u ám (tím từ trán + vạch dọc) · gan 0…1 gân nổi 💢 · hoi 0…1 khói bốc từ tai
//   timBay 0…1 tim bay lên · lapLoe 0…1 sao lấp lánh quanh đầu · nhanMui 0…1 nếp nhăn sống mũi · rung 0…1 đầu rung · nay −1…1 bẹp/giãn đầu
import { createCanvas } from '@napi-rs/canvas';

const lerp = (a, b, u) => a + (b - a) * u;

export const MAC_DINH = { mo: 1, cuoiMat: 0, mi: 0, nhinX: 0, nhinY: 0, dongTu: 1, mayCao: 0, mayGoc: 0, mayCong: 0.3,
  mieng: 'X', cuoi: 0.35, rongMieng: 1, ma: 0.6, nhay: 0, nuocMat: 0, moHoi: 0, lapLanh: 0.5,
  moTo: 1, lechMieng: 0, matTim: 0, matSao: 0, trangMat: 0, matLech: 0, mayLech: 0, do: 0, u: 0, gan: 0, hoi: 0, timBay: 0, lapLoe: 0, nhanMui: 0, rung: 0, nay: 0 };

/** 10 cảm xúc chuẩn — tên tiếng Việt không dấu làm khoá, dùng chung mọi nhân vật */
export const CAM_XUC = {
  binhThuong: { ...MAC_DINH },
  vui:        { ...MAC_DINH, cuoi: 0.8, mayCao: 0.25, ma: 0.8, mieng: 'X' },
  cuoiLon:    { ...MAC_DINH, cuoiMat: 1, cuoi: 1, mayCao: 0.5, ma: 1, mieng: 'D' },
  buon:       { ...MAC_DINH, mo: 0.8, mi: -0.7, nhinY: 0.5, mayCao: 0.1, mayGoc: -0.9, cuoi: -0.8, ma: 0.3, mieng: 'X' },
  khoc:       { ...MAC_DINH, mo: 0.55, mi: -0.8, mayGoc: -1, mayCao: 0.2, cuoi: -1, ma: 0.9, nuocMat: 1, mieng: 'C' },
  gian:       { ...MAC_DINH, mo: 0.85, mi: 0.8, dongTu: 0.9, mayCao: -0.6, mayGoc: 1, cuoi: -0.6, ma: 0.9, mieng: 'B' },
  ngacNhien:  { ...MAC_DINH, mo: 1.25, dongTu: 0.8, mayCao: 1, mayCong: 0.7, cuoi: 0, mieng: 'E', lapLanh: 0.8 },
  so:         { ...MAC_DINH, mo: 1.2, dongTu: 0.7, nhinX: -0.4, mayCao: 0.8, mayGoc: -0.8, cuoi: -0.5, moHoi: 1, mieng: 'B' },
  nghi:       { ...MAC_DINH, mo: 0.9, nhinX: 0.6, nhinY: -0.7, mayCao: 0.2, mayGoc: 0.35, cuoi: 0.05, rongMieng: 0.7, mieng: 'X' },
  ngai:       { ...MAC_DINH, mo: 0.85, nhinX: -0.6, nhinY: 0.5, mayGoc: -0.4, cuoi: 0.4, rongMieng: 0.7, ma: 1, mieng: 'A' },
  tinhNghich: { ...MAC_DINH, nhay: 1, mi: 0.25, nhinX: 0.5, mayCao: 0.3, mayGoc: 0.3, cuoi: 0.9, ma: 0.8, mieng: 'X' },
  buonNgu:    { ...MAC_DINH, mo: 0.35, mi: -0.2, nhinY: 0.3, mayCao: -0.2, cuoi: 0.1, mieng: 'E', ma: 0.4 },
  thich:      { ...MAC_DINH, dongTu: 1.25, lapLanh: 1, cuoi: 0.9, mayCao: 0.6, ma: 1, mieng: 'C' },
  // ── CỰC ĐỘ: hỷ nộ ái ố, mỗi cái hai biến thể ──
  hy:     { ...MAC_DINH, cuoiMat: 1, cuoi: 1, mayCao: 0.9, mayCong: 0.8, ma: 1.4, mieng: 'D', rongMieng: 1.3, moTo: 1.35, lapLoe: 1, nay: 0.5 },          // cười phá
  hySao:  { ...MAC_DINH, dongTu: 1.3, matSao: 1, lapLanh: 1, cuoi: 1, mayCao: 1, mayCong: 0.7, ma: 1.2, mieng: 'D', rongMieng: 1.2, moTo: 1.2, lapLoe: 1 },   // sướng rơn mắt sao
  no:     { ...MAC_DINH, mo: 0.95, mi: 1, dongTu: 0.6, mayCao: -0.9, mayGoc: 1.5, mayCong: 0, cuoi: -0.9, mieng: 'R', rongMieng: 1.25, ma: 0, do: 1, gan: 1, hoi: 1, rung: 0.5 },   // nghiến răng, khói
  noHet:  { ...MAC_DINH, trangMat: 1, mo: 1.15, mi: 0.9, mayCao: -0.5, mayGoc: 1.6, mayCong: 0, cuoi: -0.8, mieng: 'D', rongMieng: 1.45, moTo: 1.9, ma: 0, do: 1, gan: 1, hoi: 0.6, rung: 1 },  // gào thét
  ai:     { ...MAC_DINH, matTim: 1, cuoi: 1, mayCao: 0.6, ma: 1.5, mieng: 'C', rongMieng: 0.9, timBay: 1 },                                     // mắt tim
  aiNgat: { ...MAC_DINH, cuoiMat: 1, mayCao: 0.5, mayGoc: -0.6, cuoi: 0.9, ma: 1.6, mieng: 'X', rongMieng: 0.7, timBay: 1, lapLoe: 0.5 },           // ngất ngây
  o:      { ...MAC_DINH, mo: 0.75, matLech: 0.7, mi: 0.5, dongTu: 0.7, nhinX: -0.6, mayGoc: 0.6, mayLech: 0.9, cuoi: -0.8, mieng: 'Z', rongMieng: 1.15, lechMieng: -0.6, ma: 0, u: 1, nhanMui: 1, moHoi: 0.7 },  // ghê tởm
  oLe:    { ...MAC_DINH, mo: 0.6, mi: 0.7, nhinX: 0.7, matLech: -0.6, mayGoc: 0.5, mayLech: -0.8, cuoi: -0.2, mieng: 'L', lechMieng: 0.4, ma: 0, u: 0.6, nhanMui: 0.7 },  // lè lưỡi khinh
};
export const CUC_DO = ['hy', 'hySao', 'no', 'noHet', 'ai', 'aiNgat', 'o', 'oLe'];

/** Trộn hai trạng thái (số: nội suy; khẩu hình: lấy theo nửa gần hơn) — chuyển cảm xúc mượt trong ~0.2s */
export function tron(a, b, u) {
  const r = {};
  for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
    const x = a[k] ?? MAC_DINH[k], y = b[k] ?? MAC_DINH[k];
    r[k] = typeof x === 'number' && typeof y === 'number' ? lerp(x, y, u) : (u < 0.5 ? x : y);
  }
  return r;
}

/** Dòng thời gian cảm xúc: [[giây, 'vui'], [3.2, 'ngacNhien'], …] → trạng thái tại t, chuyển mượt trong `chuyen` giây */
export function camXucTai(ds, t, chuyen = 0.22) {
  let i = 0; while (i + 1 < ds.length && ds[i + 1][0] <= t) i++;
  const hien = CAM_XUC[ds[i][1]] ?? ds[i][1];
  if (i === 0) return { ...hien };
  const truoc = CAM_XUC[ds[i - 1][1]] ?? ds[i - 1][1], u = Math.min(1, (t - ds[i][0]) / chuyen);
  return tron(truoc, hien, u * u * (3 - 2 * u));
}

// số ngẫu nhiên tất định theo hạt giống (cùng cảnh dựng lại ra y hệt)
const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

/** Chuyển động sống tự động: chớp mắt (2,2–5s một lần, 0,14s), liếc nhỏ (mắt đảo nhẹ mỗi 1,5–3s), thở. Nhân vào trạng thái:
 *  { ...trangThai, mo: trangThai.mo * s.chop, nhinX: trangThai.nhinX + s.liecX, … } — dùng apDung(trangThai, tuDong(t, hat)) */
export function tuDong(t, hat = 1) {
  let chop = 1, m = 0, k = 0;
  while (m < t + 1) { const g = 2.2 + 2.8 * hash(hat * 97 + k++); const a = m + g; if (t >= a && t < a + 0.14) { const u = (t - a) / 0.14; chop = Math.abs(1 - 2 * u) ** 0.7; } m = a; }
  let liecX = 0, liecY = 0, l = 0; k = 0;
  while (l < t) { const g = 1.5 + 1.5 * hash(hat * 53 + k); if (l + g > t) { liecX = (hash(hat * 11 + k) - 0.5) * 0.35; liecY = (hash(hat * 17 + k) - 0.5) * 0.2; } l += g; k++; }
  return { chop, liecX, liecY, tho: Math.sin(t * 2 * Math.PI / 3.2) };
}
export const apDung = (s, d) => ({ ...s, mo: s.mo * d.chop, nhinX: s.nhinX + d.liecX, nhinY: s.nhinY + d.liecY });

/** Khẩu hình theo thời gian: cues Rhubarb [{start, end, value}] (rhubarb -f json) hoặc đường độ to [{t, v 0..1}] (khi chưa có Rhubarb) */
export function khauHinh(cues, t) {
  if (!cues?.length) return null;
  if ('value' in cues[0]) { const c = cues.find((c) => t >= c.start && t < c.end); return c ? c.value : 'X'; }
  // độ to → khẩu hình: im = X, nhỏ = B, vừa = C, to = D; thêm E/F luân phiên theo âm tiết để miệng không lặp một kiểu
  let i = 0; while (i + 1 < cues.length && cues[i + 1].t <= t) i++;
  const v = cues[i]?.v ?? 0, nhip = Math.floor(t * 7);
  if (v < 0.08) return 'X'; if (v < 0.22) return nhip % 3 === 0 ? 'A' : 'B';
  if (v < 0.5) return ['C', 'E', 'C', 'B', 'F'][nhip % 5]; return ['D', 'C', 'D', 'E'][nhip % 4];
}

// vân giấy: một ô nhiễu dùng chung, phủ mờ lên mỗi bộ phận để mặt khớp chất liệu giấy của đầu AI vẽ
let VAN = null;
function vanGiay(ctx) {
  if (VAN) return VAN;
  const c = createCanvas(96, 96), x = c.getContext('2d'), d = x.createImageData(96, 96);
  for (let i = 0; i < d.data.length; i += 4) { const v = 128 + (hash(i * 0.37) - 0.5) * 120; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; }
  x.putImageData(d, 0, 0); VAN = ctx.createPattern(c, 'repeat'); return VAN;
}
/** tô một hình như mảnh giấy dán: bóng mềm phía dưới-phải, màu phẳng, vân giấy mờ */
function giay(ctx, ve, mau, { bong = 0.35, van = 0.07 } = {}) {
  ctx.save();
  ctx.shadowColor = `rgba(40,25,10,${bong})`; ctx.shadowBlur = 2.5; ctx.shadowOffsetX = 1.2; ctx.shadowOffsetY = 1.6;
  ctx.fillStyle = mau; ctx.beginPath(); ve(ctx); ctx.fill();
  ctx.shadowColor = 'transparent';
  if (van) { ctx.globalAlpha = van; ctx.globalCompositeOperation = 'overlay'; ctx.fillStyle = vanGiay(ctx); ctx.beginPath(); ve(ctx); ctx.fill(); }
  ctx.restore();
}

/** MẮT: dáng chấm tròn kiểu sách tranh (không lòng trắng) — mở/nhắm co theo chiều dọc, cười híp thành vòng cung, mí nghiêng cắt đỉnh, đốm sáng */
function veMat(ctx, cx, cy, r, s, phai, mau) {
  const huong = phai ? 1 : -1;                       // mắt phải người xem = +1
  const cuoi = s.cuoiMat ?? 0, mo = Math.max(0, s.mo);
  const rx = r * (s.dongTu ?? 1) * (s.coMatX ?? 1), ry = r * 1.12 * (s.dongTu ?? 1);
  const dx = (s.nhinX ?? 0) * r * 0.45, dy = (s.nhinY ?? 0) * r * 0.35;
  if ((s.matTim ?? 0) > 0.5) {   // mắt trái tim, đập theo nhịp
    const k = r * 1.65 * (1 + 0.1 * Math.sin((s.t ?? 0) * 14)) * (s.coMatX ?? 1) ** 0.5;
    giay(ctx, (c) => tim(c, cx + dx * 0.4, cy, k), '#e03a4f', { bong: 0.4 });
    ctx.save(); ctx.fillStyle = 'rgba(255,250,245,0.9)'; ctx.beginPath(); ctx.ellipse(cx + dx * 0.4 - k * 0.42, cy - k * 0.25, k * 0.17, k * 0.12, -0.6, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    return;
  }
  // nhắm hẳn hoặc cười híp: vẽ nét cong dày (∪ nhắm, ∩ cười)
  if (mo < 0.12 || cuoi > 0.6) {
    const cong = cuoi > 0.6 ? -1 : 1, w = rx * 1.15, d = r * 0.55 * cong;
    ctx.save(); ctx.strokeStyle = mau; ctx.lineWidth = r * 0.42; ctx.lineCap = 'round';
    ctx.shadowColor = 'rgba(40,25,10,0.3)'; ctx.shadowBlur = 2; ctx.shadowOffsetX = 1; ctx.shadowOffsetY = 1.4;
    ctx.beginPath(); ctx.moveTo(cx - w, cy); ctx.quadraticCurveTo(cx, cy + d * 1.6, cx + w, cy); ctx.stroke(); ctx.restore();
    return;
  }
  const h = ry * Math.min(mo, 1.25) * (1 - cuoi * 0.6);
  ctx.save();
  // mí trên nghiêng: cắt bằng nửa mặt phẳng — giận: đầu TRONG (gần mũi) thấp; buồn: đầu NGOÀI thấp
  const mi = s.mi ?? 0;
  if (Math.abs(mi) > 0.02 || cuoi > 0.05) {
    ctx.beginPath();
    const yTrong = cy - h + Math.max(0, mi) * h * 0.9, yNgoai = cy - h + Math.max(0, -mi) * h * 0.9;
    const xTrong = cx - huong * rx * 1.6, xNgoai = cx + huong * rx * 1.6;
    ctx.moveTo(xTrong, yTrong); ctx.lineTo(xNgoai, yNgoai); ctx.lineTo(xNgoai, cy + h * 3); ctx.lineTo(xTrong, cy + h * 3); ctx.closePath();
    if (cuoi > 0.05) { ctx.rect(cx - rx * 2, cy - h * 3, rx * 4, h * 3 + h * (1 - cuoi * 0.7)); }   // cười: má đẩy đáy mắt lên
    ctx.clip(cuoi > 0.05 ? 'evenodd' : 'nonzero');
  }
  const trang = (s.trangMat ?? 0) > 0.5;
  if (trang) {   // mắt trắng + con ngươi bé tí: điên / sốc
    giay(ctx, (c) => c.ellipse(cx, cy, rx * 1.3, h * 1.15, 0, 0, Math.PI * 2), '#fffaf0', { bong: 0.35 });
    ctx.strokeStyle = mau; ctx.lineWidth = r * 0.16; ctx.beginPath(); ctx.ellipse(cx, cy, rx * 1.3, h * 1.15, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = mau; ctx.beginPath(); ctx.arc(cx + dx * 0.6, cy + dy * 0.6, r * 0.28, 0, Math.PI * 2); ctx.fill();
  } else giay(ctx, (c) => c.ellipse(cx + dx, cy + dy, rx, h, 0, 0, Math.PI * 2), mau);
  ctx.restore();
  if (trang) return;
  if ((s.matSao ?? 0) > 0.5 && h > r * 0.45) {   // đốm sáng hình sao bốn cánh
    const k = r * 0.62 * (1 + 0.12 * Math.sin((s.t ?? 0) * 9));
    ctx.save(); ctx.fillStyle = 'rgba(255,253,240,0.97)'; ctx.beginPath(); sao(ctx, cx + dx * 0.5 - rx * 0.12, cy + dy * 0.5 - h * 0.12, k); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + dx * 0.5 + rx * 0.38, cy + dy * 0.5 + h * 0.42, r * 0.12, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    return;
  }
  // đốm sáng (giữ nguyên chỗ khi liếc → mắt trông ướt, sống)
  const ls = s.lapLanh ?? 0.5;
  if (h > r * 0.45 && ls > 0.05) {
    ctx.save(); ctx.fillStyle = 'rgba(255,253,245,0.95)';
    ctx.beginPath(); ctx.arc(cx + dx * 0.6 - rx * 0.32, cy + dy * 0.6 - h * 0.38, r * (0.18 + 0.14 * ls), 0, Math.PI * 2); ctx.fill();
    if (ls > 0.7) { ctx.beginPath(); ctx.arc(cx + dx * 0.6 + rx * 0.3, cy + dy * 0.6 + h * 0.3, r * 0.1 * ls, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
  }
}

/** LÔNG MÀY: dải giấy cong hình thấu kính */
function veMay(ctx, cx, cy, r, s, phai, mau) {
  const huong = phai ? 1 : -1, w = r * 1.25 * (s.coMatX ?? 1), day = r * 0.34;
  const y = cy - r * (1.85 + 0.75 * (s.mayCao ?? 0) + 0.7 * (s.mayLech ?? 0) * (phai ? 1 : -1)), goc = (s.mayGoc ?? 0) * 0.42;   // + giận: đầu trong hạ
  const xT = cx - huong * w, xN = cx + huong * w, yT = y + goc * r * 1.6, yN = y - goc * r * 0.6;
  const cong = -(s.mayCong ?? 0.3) * r * 0.9;
  giay(ctx, (c) => {
    c.moveTo(xT, yT); c.quadraticCurveTo(cx, y + cong - day * 0.5, xN, yN);
    c.quadraticCurveTo(cx, y + cong + day * 0.9, xT, yT);
  }, mau, { bong: 0.25 });
}

/** MIỆNG theo khẩu hình + độ cười. (mx, my) = giữa miệng ngay dưới mũi; w = nửa rộng */
function veMieng(ctx, mx, my, w, s, m) {
  const v = s.mieng ?? 'X', cuoi = s.cuoi ?? 0, rong = w * (s.rongMieng ?? 1);
  const k = { A: [0.85, 0], B: [0.95, 0.22], C: [0.85, 0.5], D: [0.95, 0.95], E: [0.62, 0.55], F: [0.38, 0.42], G: [0.8, 0.26], H: [0.8, 0.62], X: [0.8, 0] }[v] ?? [0.8, 0];
  const nw = rong * k[0] * (1 + 0.12 * Math.max(0, cuoi)), mo = rong * k[1] * 0.95 * (s.moTo ?? 1), nang = -cuoi * rong * 0.42;   // khoé miệng nâng khi cười
  ctx.save();
  if (s.lechMieng) { ctx.translate(mx, my); ctx.rotate(s.lechMieng * 0.3); ctx.translate(-mx, -my); }   // méo xệch
  if (v === 'R') {   // NGHIẾN RĂNG: hàm răng kín, khoé trễ xuống, vạch răng
    const n2 = rong * 1.3, hh = rong * 0.5, nr = Math.max(0, nang);
    const hinh = (c) => { c.moveTo(mx - n2, my + nr); c.quadraticCurveTo(mx, my - hh - nr * 0.2, mx + n2, my + nr); c.quadraticCurveTo(mx, my + hh * 1.5 - nr * 0.6, mx - n2, my + nr); };
    giay(ctx, hinh, m.rang, { bong: 0.35, van: 0.03 });
    ctx.save(); ctx.beginPath(); hinh(ctx); ctx.clip(); ctx.strokeStyle = m.vien; ctx.lineWidth = Math.max(1.5, w * 0.06);
    ctx.beginPath(); ctx.moveTo(mx - n2, my + nr * 0.6 + hh * 0.15); ctx.quadraticCurveTo(mx, my + hh * 0.1, mx + n2, my + nr * 0.6 + hh * 0.15); ctx.stroke();
    for (let i = -3; i <= 3; i++) { const xx = mx + i * n2 * 0.27; ctx.beginPath(); ctx.moveTo(xx, my - hh * 1.2); ctx.lineTo(xx, my + hh * 1.6); ctx.stroke(); }
    ctx.restore(); ctx.strokeStyle = m.vien; ctx.lineWidth = Math.max(2, w * 0.1); ctx.beginPath(); hinh(ctx); ctx.stroke();
    ctx.restore(); return;
  }
  if (v === 'Z') {   // MIỆNG MÉO GỢN SÓNG: ghê, khó chịu
    ctx.strokeStyle = m.vien; ctx.lineWidth = Math.max(2, w * 0.12); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.shadowColor = 'rgba(40,25,10,0.25)'; ctx.shadowBlur = 1.5; ctx.shadowOffsetY = 1; ctx.beginPath();
    for (let i = 0; i <= 24; i++) { const u = i / 24, xx = mx - nw + 2 * nw * u, yy = my + Math.sin(u * Math.PI * 4) * rong * 0.16 + nang * (1 - 4 * (u - 0.5) ** 2) * -1 + nang; i ? ctx.lineTo(xx, yy) : ctx.moveTo(xx, yy); }
    ctx.stroke(); ctx.restore(); return;
  }
  if (v === 'L') {   // LÈ LƯỠI: lưỡi thè xuống lệch một bên, miệng là nét khép
    const lx = mx + nw * 0.2, ly = my + rong * 0.15, lr = rong * 0.5;
    const luoi = (c) => { c.moveTo(lx - lr, ly - lr * 0.2); c.lineTo(lx - lr, ly + lr * 0.5); c.quadraticCurveTo(lx - lr, ly + lr * 1.6, lx, ly + lr * 1.6); c.quadraticCurveTo(lx + lr, ly + lr * 1.6, lx + lr, ly + lr * 0.5); c.lineTo(lx + lr, ly - lr * 0.2); c.closePath(); };
    giay(ctx, luoi, m.luoi, { bong: 0.35, van: 0.04 });
    ctx.strokeStyle = m.vien; ctx.lineWidth = Math.max(1.5, w * 0.07); ctx.beginPath(); luoi(ctx); ctx.stroke();
    ctx.strokeStyle = 'rgba(150,50,60,0.6)'; ctx.beginPath(); ctx.moveTo(lx, ly + lr * 0.2); ctx.lineTo(lx, ly + lr * 1.1); ctx.stroke();
    ctx.strokeStyle = m.vien; ctx.lineWidth = Math.max(2, w * 0.13); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(mx - nw, my + nang); ctx.quadraticCurveTo(mx, my - nang * 0.9, mx + nw, my + nang); ctx.stroke();
    ctx.restore(); return;
  }
  if (mo < 0.5) {   // khép: một nét cong (cười ∪ / mếu ∩), hai khoé có chấm nhỏ cho rõ dáng
    ctx.strokeStyle = m.vien; ctx.lineWidth = Math.max(2, w * 0.13); ctx.lineCap = 'round';
    ctx.shadowColor = 'rgba(40,25,10,0.25)'; ctx.shadowBlur = 1.5; ctx.shadowOffsetY = 1;
    ctx.beginPath(); ctx.moveTo(mx - nw, my + nang); ctx.quadraticCurveTo(mx, my - nang * 0.9 + (v === 'A' ? 1 : 0), mx + nw, my + nang); ctx.stroke();
    ctx.restore(); return;
  }
  const tron = v === 'E' || v === 'F';
  const hinh = (c) => {
    if (tron) { c.ellipse(mx, my + mo * 0.45, nw, mo * 0.75, 0, 0, Math.PI * 2); return; }
    c.moveTo(mx - nw, my + nang);
    c.quadraticCurveTo(mx, my - nang * 0.35 - mo * 0.1, mx + nw, my + nang);           // môi trên
    c.bezierCurveTo(mx + nw * 0.8, my + mo * 1.2 - nang * 0.3, mx - nw * 0.8, my + mo * 1.2 - nang * 0.3, mx - nw, my + nang);   // môi dưới
  };
  giay(ctx, hinh, m.trong, { bong: 0.3, van: 0.04 });
  ctx.save(); ctx.beginPath(); hinh(ctx); ctx.clip();
  // lưỡi (dưới) — H: lưỡi nâng chạm răng trên
  ctx.fillStyle = m.luoi; ctx.beginPath();
  if (v === 'H') ctx.ellipse(mx, my + mo * 0.25, nw * 0.5, mo * 0.45, 0, 0, Math.PI * 2);
  else ctx.ellipse(mx, my + mo * 1.15, nw * 0.62, mo * 0.5, 0, 0, Math.PI * 2);
  ctx.fill();
  // răng trên: B (răng khép, gần như kín) / G (răng chạm môi dưới) / C, D thấy viền răng
  if (v === 'B' || v === 'G' || v === 'C' || v === 'D') {
    ctx.fillStyle = m.rang; const hr = v === 'B' ? mo * 0.75 : v === 'G' ? mo * 0.6 : mo * 0.28;
    ctx.fillRect(mx - nw, my - mo, nw * 2, mo + hr - Math.max(0, -nang) * 0.2);
    if (v === 'B') { ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.fillRect(mx - nw, my + hr - mo * 0.02, nw * 2, Math.max(1, mo * 0.06)); }
  }
  ctx.restore();
  // viền môi mảnh cho rõ trên nền kem
  ctx.strokeStyle = m.vien; ctx.lineWidth = Math.max(1.5, w * 0.07); ctx.beginPath(); hinh(ctx); ctx.stroke();
  ctx.restore();
}

function veMa(ctx, x, y, r, a, mau) {
  if (a <= 0.01) return;
  ctx.save(); ctx.globalAlpha = Math.min(1, a) * 0.85;
  const g = ctx.createRadialGradient(x, y, r * 0.2, x, y, r);
  g.addColorStop(0, mau); g.addColorStop(0.75, mau); g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x, y, r * 1.15, r * 0.8, 0, 0, Math.PI * 2); ctx.fill();
  if (a > 1.05) {   // đỏ mặt cực: ba vạch chéo
    ctx.globalAlpha = Math.min(1, (a - 1) * 2); ctx.strokeStyle = '#d9566a'; ctx.lineWidth = r * 0.12; ctx.lineCap = 'round';
    for (const d of [-0.5, 0, 0.5]) { ctx.beginPath(); ctx.moveTo(x + d * r - r * 0.2, y + r * 0.3); ctx.lineTo(x + d * r + r * 0.2, y - r * 0.3); ctx.stroke(); }
  }
  ctx.restore();
}

// ── hình dùng chung cho hiệu ứng cực độ ──
function tim(c, x, y, r) { c.moveTo(x, y + r * 0.9); c.bezierCurveTo(x - r * 1.5, y - r * 0.05, x - r * 0.75, y - r * 1.15, x, y - r * 0.45); c.bezierCurveTo(x + r * 0.75, y - r * 1.15, x + r * 1.5, y - r * 0.05, x, y + r * 0.9); }
function sao(c, x, y, r) { c.moveTo(x, y - r); c.quadraticCurveTo(x + r * 0.12, y - r * 0.12, x + r, y); c.quadraticCurveTo(x + r * 0.12, y + r * 0.12, x, y + r); c.quadraticCurveTo(x - r * 0.12, y + r * 0.12, x - r, y); c.quadraticCurveTo(x - r * 0.12, y - r * 0.12, x, y - r); }

/** Phủ màu LÊN ĐẦU (chỉ trong viền mảnh đầu): đỏ bừng từ đỉnh (do), u ám tím + vạch dọc (u) */
const PHU = new Map();
function phuDau(ctx, anh, s, yMat) {
  const d = s.do ?? 0, u = s.u ?? 0; if (d < 0.02 && u < 0.02) return;
  const w = anh.width, h = anh.height, khoa = `${w}x${h}`;
  const c = PHU.get(khoa) ?? createCanvas(w, h); PHU.set(khoa, c);
  const x = c.getContext('2d'); x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, w, h); x.drawImage(anh, 0, 0);
  x.globalCompositeOperation = 'source-atop';
  if (d > 0.02) { const g = x.createLinearGradient(0, 0, 0, yMat * 1.35); g.addColorStop(0, `rgba(225,45,35,${0.62 * d})`); g.addColorStop(1, 'rgba(225,45,35,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); }
  if (u > 0.02) {
    const g = x.createLinearGradient(0, 0, 0, yMat * 1.05); g.addColorStop(0, `rgba(80,60,140,${0.6 * u})`); g.addColorStop(1, 'rgba(80,60,140,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.strokeStyle = `rgba(45,30,80,${0.55 * u})`; x.lineWidth = w * 0.009; x.lineCap = 'round';
    for (let i = 0; i < 7; i++) { const xx = w * (0.3 + i * 0.067), y0 = yMat * (0.3 + 0.08 * hash(i * 3)), dai = yMat * (0.28 + 0.2 * hash(i * 7)); x.beginPath(); x.moveTo(xx, y0); x.lineTo(xx, y0 + dai); x.stroke(); }
  }
  ctx.drawImage(c, 0, 0);
}

/** Gân nổi 💢: bốn ngoặc cong đỏ, phập phồng */
function veGan(ctx, x, y, r, a, t) {
  if (a <= 0.02) return;
  const k = r * (1 + 0.15 * Math.sin(t * 16));
  ctx.save(); ctx.translate(x, y); ctx.globalAlpha = Math.min(1, a); ctx.strokeStyle = '#d42f3a'; ctx.lineWidth = k * 0.3; ctx.lineCap = 'round';
  ctx.shadowColor = 'rgba(40,25,10,0.3)'; ctx.shadowBlur = 2; ctx.shadowOffsetY = 1.5;
  for (let q = 0; q < 4; q++) { ctx.save(); ctx.rotate(q * Math.PI / 2); ctx.beginPath(); ctx.moveTo(k * 0.22, -k); ctx.quadraticCurveTo(k * 0.22, -k * 0.22, k, -k * 0.22); ctx.stroke(); ctx.restore(); }
  ctx.restore();
}
/** Khói bốc từ hai tai: cụm mây giấy trắng phình lên rồi tan */
function veHoi(ctx, w, h, a, t) {
  if (a <= 0.02) return;
  for (const [x0, huong] of [[w * 0.14, -1], [w * 0.86, 1]]) for (let k = 0; k < 3; k++) {
    const u = (t * 0.9 + k / 3) % 1, x = x0 + huong * u * w * 0.12, y = h * 0.1 - u * h * 0.35, r = w * (0.035 + 0.06 * u);
    giay(ctx, (c) => { c.arc(x, y, r, 0, Math.PI * 2); c.moveTo(x + r * 1.4, y + r * 0.3); c.arc(x + r * 0.8, y + r * 0.3, r * 0.65, 0, Math.PI * 2); c.moveTo(x - r * 0.2, y + r * 0.5); c.arc(x - r * 0.8, y + r * 0.4, r * 0.6, 0, Math.PI * 2); },
      `rgba(255,255,255,${0.92 * a * (1 - u * 0.85)})`, { bong: 0.15, van: 0.05 });
  }
}
/** Tim bay lên hai bên đầu */
function veTimBay(ctx, w, h, a, t) {
  if (a <= 0.02) return;
  for (let k = 0; k < 4; k++) {
    const u = (t * 0.45 + k / 4) % 1, ben = k % 2 ? 1 : -1, x = w * 0.5 + ben * w * (0.5 + 0.08 * Math.sin(u * 7 + k)), y = h * 0.55 - u * h * 0.75, r = w * (0.035 + 0.035 * u);
    giay(ctx, (c) => tim(c, x, y, r), `rgba(232,70,95,${a * Math.min(1, (1 - u) * 1.6)})`, { bong: 0.25, van: 0 });
  }
}
/** Sao lấp lánh quanh đầu */
function veLapLoe(ctx, w, h, a, t) {
  if (a <= 0.02) return;
  for (const [fx, fy, f, p] of [[-0.04, 0.3, 1, 0], [1.03, 0.22, 0.8, 1.3], [0.93, -0.04, 0.6, 2.1], [0.06, 0.02, 0.7, 3.4], [1.06, 0.55, 0.55, 4.4]]) {
    const k = w * 0.045 * f * (0.6 + 0.4 * Math.abs(Math.sin(t * 5 + p)));
    ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = '#ffd84a'; ctx.shadowColor = 'rgba(40,25,10,0.3)'; ctx.shadowBlur = 2; ctx.shadowOffsetY = 1.5;
    ctx.beginPath(); sao(ctx, w * fx, h * fy, k); ctx.fill(); ctx.restore();
  }
}
/** Nếp nhăn sống mũi (ghê / giận) */
function veNhanMui(ctx, x, y, r, a, mau) {
  if (a <= 0.02) return;
  ctx.save(); ctx.globalAlpha = Math.min(1, a) * 0.8; ctx.strokeStyle = mau; ctx.lineWidth = r * 0.12; ctx.lineCap = 'round';
  for (const d of [-1, 0, 1]) { ctx.beginPath(); ctx.moveTo(x + d * r * 0.4 - r * 0.25, y + d * d * r * 0.08); ctx.quadraticCurveTo(x + d * r * 0.4, y - r * 0.12, x + d * r * 0.4 + r * 0.25, y + d * d * r * 0.08); ctx.stroke(); }
  ctx.restore();
}

function veNuocMat(ctx, x, y, r, a, t) {
  if (a <= 0.01) return;
  const roi = ((t ?? 0) * 0.9) % 1;
  for (const [dx, pha] of [[0, 0], [r * 0.15, 0.5]]) {
    const u = (roi + pha) % 1, yy = y + u * r * 3.2;
    giay(ctx, (c) => { c.moveTo(x + dx, yy - r * 0.55); c.quadraticCurveTo(x + dx + r * 0.42, yy + r * 0.1, x + dx, yy + r * 0.38); c.quadraticCurveTo(x + dx - r * 0.42, yy + r * 0.1, x + dx, yy - r * 0.55); },
      `rgba(120,190,240,${0.9 * a * (1 - u * 0.6)})`, { bong: 0.15, van: 0 });
  }
}
function veMoHoi(ctx, x, y, r, a) {
  if (a <= 0.01) return;
  giay(ctx, (c) => { c.moveTo(x, y - r); c.quadraticCurveTo(x + r * 0.7, y + r * 0.2, x, y + r * 0.6); c.quadraticCurveTo(x - r * 0.7, y + r * 0.2, x, y - r); }, `rgba(150,205,245,${0.95 * a})`, { bong: 0.2, van: 0 });
  ctx.save(); ctx.fillStyle = `rgba(255,255,255,${0.8 * a})`; ctx.beginPath(); ctx.arc(x - r * 0.15, y, r * 0.15, 0, Math.PI * 2); ctx.fill(); ctx.restore();
}

/** KÍNH vẽ bằng mã (Papa): neo.kinh = { mau, co } — vòng tròn quanh mỗi mắt + cầu mũi; góc nghiêng thêm gọng ra tai */
function veKinh(ctx, neo, k) {
  const r = neo.rMat * (k.co ?? 1.75), lw = neo.rMat * 0.26;
  ctx.save(); ctx.strokeStyle = k.mau ?? '#1e1410'; ctx.lineWidth = lw; ctx.lineCap = 'round';
  ctx.shadowColor = 'rgba(30,18,10,0.3)'; ctx.shadowBlur = 3; ctx.shadowOffsetY = 2;
  const o = [[neo.matT, neo.coMatXT ?? 1], [neo.matP, neo.coMatXP ?? 1]].filter(([p]) => p);
  for (const [p, cx] of o) { ctx.beginPath(); ctx.ellipse(p[0], p[1], r * cx, r, 0, 0, Math.PI * 2); ctx.stroke(); }
  ctx.beginPath();
  if (o.length === 2) { const [[a, ca], [b, cb]] = o; ctx.moveTo(a[0] + r * ca, a[1]); ctx.quadraticCurveTo((a[0] + b[0]) / 2, Math.min(a[1], b[1]) - r * 0.3, b[0] - r * cb, b[1]); }
  else { const [[p, cx]] = o; ctx.moveTo(p[0] + r * cx, p[1]); ctx.lineTo(p[0] + r * cx + r * 2.2, p[1] - r * 0.15); }   // nghiêng: gọng ra sau tai
  ctx.stroke(); ctx.restore();
}

/**
 * Vẽ ĐẦU + MẶT. neo = tệp neo của nhân vật (toạ độ theo PIXEL của ảnh đầu):
 *   { matT: [x,y], matP: [x,y], rMat, mieng: [x,y], rongMieng, ma: [[x,y],[x,y]], rMa, mau: { mat, may, trong, luoi, rang, vien, ma }, coMatXT?, coMatXP? }
 * GÓC ĐẦU (thay hình kiểu Toon Boom): tệp neo của nhân vật có { goc: { truoc, '34', nghieng, sau } } — chọn bằng neoGoc(bo, 'truoc'); '34' / 'nghieng'
 *   vẽ quay về TRÁI người xem, lật (lat: true) để quay phải. Góc 3/4: coMatXT bóp mắt xa; nghiêng: chỉ matP; sau: chỉ dau.
 * (x, y) = điểm neo của đầu trên khung (mặc định giữa cổ: neoDau [0.5, 0.95]); xoay quanh điểm đó.
 */
/** Chọn neo theo góc đầu ('truoc' | '34' | 'nghieng' | 'sau'); thiếu góc thì lùi về chính diện */
export const neoGoc = (bo, goc = 'truoc') => bo.goc ? { mau: bo.mau, kinh: bo.kinh, ...(bo.goc[goc] ?? bo.goc.truoc) } : bo;

export function veDau(ctx, anh, neo, s, { x, y, co = 1, xoay = 0, lat = false, neoDau = [0.5, 0.95], t = 0, bong = true }) {
  const w = anh.width, h = anh.height;
  ctx.save();
  const rung = s.rung ?? 0, nay = s.nay ?? 0;   // rung: lắc giật theo khung (~30 lần/giây) · nay: bẹp/giãn quanh cổ
  const jx = rung ? (hash(Math.floor(t * 30) * 3.1) - 0.5) * 14 * rung : 0, jy = rung ? (hash(Math.floor(t * 30) * 5.7) - 0.5) * 8 * rung : 0;
  ctx.translate(x + jx, y + jy); ctx.rotate((xoay * Math.PI) / 180); ctx.scale((lat ? -1 : 1) * co * (1 - nay * 0.07), co * (1 + nay * 0.07));
  ctx.translate(-neoDau[0] * w, -neoDau[1] * h);
  if (bong) { ctx.save(); ctx.shadowColor = 'rgba(40,25,10,0.28)'; ctx.shadowBlur = 6 / co; ctx.shadowOffsetX = 3 / co; ctx.shadowOffsetY = 4 / co; ctx.drawImage(anh, 0, 0); ctx.restore(); }
  else ctx.drawImage(anh, 0, 0);
  const m = { mat: '#3b2418', may: '#5a3a26', trong: '#7a2b2b', luoi: '#e98a8a', rang: '#fffaf0', vien: '#4a2a1c', ma: '#f2a0a0', ...neo.mau };
  const yMat = (neo.matP ?? [0, h * 0.42])[1];
  phuDau(ctx, anh, s, yMat);   // đỏ bừng / u ám (cả góc sau gáy)
  veHoi(ctx, w, h, s.hoi ?? 0, t); veTimBay(ctx, w, h, s.timBay ?? 0, t); veLapLoe(ctx, w, h, s.lapLoe ?? 0, t);
  if (!neo.matP) { ctx.restore(); return; }   // góc sau gáy: không có mặt
  for (const v of neo.ma ?? []) veMa(ctx, v[0], v[1], neo.rMa * (v[2] ?? 1), s.ma ?? 0, m.ma);   // [x, y, cỡ]: má xa ở góc 3/4 nhỏ hơn
  // mắt / mày trái (người xem) và phải; khi lật ngang, hướng nhìn đã lật theo hệ toạ độ. Góc nghiêng chỉ có matP (một mắt).
  for (const [p, phai, cx] of [[neo.matT, false, neo.coMatXT], [neo.matP, true, neo.coMatXP]]) {
    if (!p) continue;
    const lech = s.matLech ?? 0, nheo = 1 - 0.65 * Math.max(0, phai ? lech : -lech);   // nheo một mắt
    const ss = { ...s, t, coMatX: cx ?? 1, mo: (s.mo ?? 1) * nheo, ...(phai && (s.nhay ?? 0) > 0.5 ? { cuoiMat: 1 } : {}) };   // nháy mắt: mắt phải (người xem) híp
    veMay(ctx, p[0], p[1], neo.rMat, ss, phai, m.may);
    veMat(ctx, p[0], p[1], neo.rMat, ss, phai, m.mat);
  }
  if (neo.kinh) veKinh(ctx, neo, neo.kinh);
  const giuaMat = neo.matT ? (neo.matT[0] + neo.matP[0]) / 2 : neo.matP[0];
  veNhanMui(ctx, lerp(giuaMat, neo.mieng[0], 0.5), neo.matP[1] + (neo.mieng[1] - neo.matP[1]) * 0.33, neo.rMat, s.nhanMui ?? 0, m.vien);
  veMieng(ctx, neo.mieng[0], neo.mieng[1], neo.rongMieng, s, m);
  veGan(ctx, neo.matP[0] + neo.rMat * 2.6, neo.matP[1] - neo.rMat * 3.4, neo.rMat * 0.75, s.gan ?? 0, t);
  if (neo.matT) veNuocMat(ctx, neo.matT[0], neo.matT[1] + neo.rMat * 1.3, neo.rMat * 0.55, s.nuocMat ?? 0, t);
  veNuocMat(ctx, neo.matP[0], neo.matP[1] + neo.rMat * 1.3, neo.rMat * 0.55, s.nuocMat ?? 0, t + 0.37);
  veMoHoi(ctx, neo.matP[0] + neo.rMat * 3.2, neo.matP[1] - neo.rMat * 2.4, neo.rMat * 0.7, s.moHoi ?? 0);
  ctx.restore();
}
