// THƯ VIỆN DÁNG NGƯỜI (tư thế) của Studio 2 (anh 03/12/2026: "điều chỉnh vị trí, động tác cho cô bé như quay đầu, đứng ngồi… chọn đầu 1 kiểu, cuối 1 kiểu thì khi play sẽ nhìn thấy").
// Mỗi dáng = góc các khớp của ma-nơ-canh có khớp (mb3d.js › nguoiKhop). Một người trong shot mang:
//   vi_tri[].dang      dáng lúc MỞ shot (thiếu = đứng)
//   vi_tri[].dang_den  dáng lúc KẾT shot (thiếu = giữ dáng mở)
//   vi_tri[].dang_tu / dang_xong  khoảng chuyển (phần của shot, mặc định 0.2 → 0.8), chuyển êm (smoothstep)
// Khớp (hệ của ma-nơ-canh: người nhìn +z, trái người = +x, y lên), góc độ [rx, ry, rz], thứ tự YXZ:
//   than / nguc rx+ = cúi người tới trước · co / dau rx+ = cúi đầu, ry+ = quay sang TRÁI người
//   vai_t / vai_p rx− = đưa tay ra TRƯỚC, rz (t +, p −) = dang tay sang ngang · khuyu rx− = gập khuỷu
//   dui_t / dui_p rx− = đưa đùi ra trước (ngồi = −90) · goi rx+ = gập gối
// Hông tự hạ cho chân / gối / mông chạm sàn → ngồi, quỳ không phải khai độ cao.
// Đoạn MOCAP thật (kho studio.on.tc, CMU) là dáng loại 'mc': khung khớp theo thời gian, nạp từ ./tu-the/mc.json (scripts/tu-the-mocap.mjs dựng).

export const KHOP = ['hong', 'than', 'nguc', 'co', 'dau', 'vai_t', 'khuyu_t', 'vai_p', 'khuyu_p', 'dui_t', 'goi_t', 'dui_p', 'goi_p'];

/** hai bên đối xứng: khai bên trái, bên phải tự lật (ry, rz đổi dấu) */
const doi = (o) => { const r = { ...o }; for (const [k, v] of Object.entries(o)) if (k.endsWith('_t')) { const p = k.slice(0, -2) + '_p'; if (!(p in o)) r[p] = [v[0], -(v[1] || 0), -(v[2] || 0)]; } return r; };

export const NHOM_DANG = [
  { key: 'dung', ten: 'Đứng' },
  { key: 'dau', ten: 'Đầu / ánh nhìn' },
  { key: 'tay', ten: 'Tay' },
  { key: 'ngoi', ten: 'Ngồi / quỳ' },
  { key: 'cam_xuc', ten: 'Cảm xúc' },
  { key: 'mc', ten: 'Chuyển động thật (mocap)' },
];

export const DANG = [
  { key: 'dung', nhom: 'dung', ten: 'Đứng thẳng', mo_ta: 'Đứng tự nhiên, tay buông hai bên.', khop: doi({ vai_t: [0, 0, 5] }) },
  { key: 'dung_nghi', nhom: 'dung', ten: 'Đứng nghỉ, dồn một chân', mo_ta: 'Dồn trọng lượng sang một chân, hông lệch nhẹ, thả lỏng.', khop: { hong: [0, 0, 4], than: [0, 0, -3], vai_t: [3, 0, 6], vai_p: [3, 0, -8], khuyu_p: [-12, 0, 0], dui_t: [0, 0, 2], dui_p: [-8, 0, -5], goi_p: [14, 0, 0] } },
  { key: 'buoc_di', nhom: 'dung', ten: 'Đang bước đi', mo_ta: 'Giữa một bước chân: chân trái trước, tay phải trước.', khop: { than: [4, 0, 0], vai_t: [18, 0, 5], vai_p: [-22, 0, -5], khuyu_p: [-20, 0, 0], dui_t: [-24, 0, 0], goi_t: [6, 0, 0], dui_p: [16, 0, 0], goi_p: [24, 0, 0] } },
  { key: 'cui_nhat', nhom: 'dung', ten: 'Cúi xuống nhặt', mo_ta: 'Gập người, khuỵu gối, tay với xuống đất.', khop: doi({ than: [55, 0, 0], nguc: [15, 0, 0], dau: [-20, 0, 0], vai_t: [-55, 0, 8], khuyu_t: [-10, 0, 0], dui_t: [-45, 0, 0], goi_t: [60, 0, 0] }) },

  { key: 'quay_trai', nhom: 'dau', ten: 'Quay đầu sang trái', mo_ta: 'Đầu và vai xoay sang trái người, mắt nhìn ngang.', khop: doi({ vai_t: [0, 0, 5], nguc: [0, 20, 0], co: [0, 25, 0], dau: [0, 50, 0] }) },
  { key: 'quay_phai', nhom: 'dau', ten: 'Quay đầu sang phải', mo_ta: 'Đầu và vai xoay sang phải người.', khop: doi({ vai_t: [0, 0, 5], nguc: [0, -20, 0], co: [0, -25, 0], dau: [0, -50, 0] }) },
  { key: 'ngoai_lai', nhom: 'dau', ten: 'Ngoái lại sau lưng', mo_ta: 'Xoay cả thân trên ngoái nhìn ra sau (qua vai trái).', khop: doi({ vai_t: [0, 0, 6], than: [0, 25, 0], nguc: [0, 30, 0], co: [0, 25, 0], dau: [0, 40, 0] }) },
  { key: 'cui_dau', nhom: 'dau', ten: 'Cúi đầu nhìn xuống', mo_ta: 'Cằm sát ngực, mắt nhìn xuống đất — buồn, ngượng, nhìn đồ trong tay.', khop: doi({ vai_t: [0, 0, 4], co: [15, 0, 0], dau: [32, 0, 0] }) },
  { key: 'ngang_len', nhom: 'dau', ten: 'Ngẩng nhìn lên', mo_ta: 'Ngửa đầu nhìn lên cao — trời, cửa sổ, người cao hơn.', khop: doi({ vai_t: [0, 0, 5], nguc: [-6, 0, 0], co: [-15, 0, 0], dau: [-32, 0, 0] }) },

  { key: 'chia_tay', nhom: 'tay', ten: 'Chìa tay mời (đưa diêm)', mo_ta: 'Tay phải đưa thẳng ra trước như mời mua, tay trái giữ đồ trước bụng.', khop: { than: [6, 0, 0], vai_p: [-72, 0, -4], khuyu_p: [-12, 0, 0], vai_t: [-28, 0, -6], khuyu_t: [-85, 0, 0], dau: [-5, 0, 0] } },
  { key: 'om_do', nhom: 'tay', ten: 'Ôm đồ trước ngực', mo_ta: 'Hai tay gập ôm hộp / bó đồ sát ngực.', khop: doi({ vai_t: [-22, 0, -8], khuyu_t: [-118, 0, 0], dau: [8, 0, 0] }) },
  { key: 'ho_tay', nhom: 'tay', ten: 'Hơ tay sưởi', mo_ta: 'Hai bàn tay đưa ra trước ngực gần nhau như hơ lửa que diêm.', khop: doi({ than: [8, 0, 0], vai_t: [-58, 0, -12], khuyu_t: [-62, 0, 0], dau: [14, 0, 0] }) },
  { key: 'vay_tay', nhom: 'tay', ten: 'Vẫy tay', mo_ta: 'Tay phải giơ cao vẫy chào / gọi.', khop: { vai_t: [0, 0, 5], vai_p: [-10, 0, -150], khuyu_p: [-35, 0, 0], dau: [0, -6, 0] } },
  { key: 'gio_hai_tay', nhom: 'tay', ten: 'Giơ hai tay với lên', mo_ta: 'Hai tay vươn lên cao, ngẩng nhìn — với tới ảo ảnh, bà nội.', khop: doi({ vai_t: [-160, 0, 12], khuyu_t: [-10, 0, 0], co: [-10, 0, 0], dau: [-25, 0, 0] }) },

  { key: 'ngoi_ghe', nhom: 'ngoi', ten: 'Ngồi ghế', mo_ta: 'Ngồi trên ghế / bậc cao ngang gối, tay đặt lên đùi.', khop: doi({ vai_t: [-22, 0, 4], khuyu_t: [-48, 0, 0], dui_t: [-88, 0, 3], goi_t: [88, 0, 0] }) },
  { key: 'ngoi_bet', nhom: 'ngoi', ten: 'Ngồi bệt dưới đất', mo_ta: 'Ngồi thẳng trên nền, chân duỗi ra trước, tay chống sau.', khop: doi({ than: [-10, 0, 0], vai_t: [48, 0, 18], khuyu_t: [-6, 0, 0], dui_t: [-84, 0, 4], goi_t: [6, 0, 0] }) },
  { key: 'ngoi_bo_goi', nhom: 'ngoi', ten: 'Ngồi bó gối co ro', mo_ta: 'Ngồi bệt nép góc tường, co gối sát ngực, hai tay ôm gối, cúi đầu — lạnh, cô đơn.', khop: doi({ than: [22, 0, 0], nguc: [12, 0, 0], co: [12, 0, 0], dau: [18, 0, 0], vai_t: [-55, 0, -6], khuyu_t: [-70, 0, 0], dui_t: [-125, 0, 6], goi_t: [140, 0, 0] }) },
  { key: 'quy', nhom: 'ngoi', ten: 'Quỳ hai gối', mo_ta: 'Quỳ thẳng lưng trên hai gối, tay buông.', khop: doi({ vai_t: [-8, 0, 5], dui_t: [-4, 0, 0], goi_t: [92, 0, 0] }) },
  { key: 'quy_mot_goi', nhom: 'ngoi', ten: 'Quỳ một gối', mo_ta: 'Gối phải chạm đất, chân trái co phía trước.', khop: { vai_t: [-20, 0, 5], khuyu_t: [-40, 0, 0], vai_p: [-5, 0, -5], dui_t: [-88, 0, 0], goi_t: [90, 0, 0], dui_p: [-6, 0, 0], goi_p: [96, 0, 0] } },

  { key: 'co_ro_lanh', nhom: 'cam_xuc', ten: 'Co ro vì lạnh', mo_ta: 'Rụt vai, khoanh tay ôm lấy người, hơi khom — rét giữa trời tuyết.', khop: doi({ than: [12, 0, 0], nguc: [6, 0, 0], co: [6, 0, 0], dau: [12, 0, 0], vai_t: [-45, 0, -30], khuyu_t: [-125, 0, 0], dui_t: [0, 0, -2], goi_t: [6, 0, 0] }) },
  { key: 'u_ru', nhom: 'cam_xuc', ten: 'Ủ rũ, vai sụp', mo_ta: 'Vai trĩu xuống, đầu cúi, tay buông thõng — thất vọng, không ai mua.', khop: doi({ than: [10, 0, 0], nguc: [10, 0, 0], co: [14, 0, 0], dau: [24, 0, 0], vai_t: [-18, 0, 3] }) },
  { key: 'khoc', nhom: 'cam_xuc', ten: 'Khóc, tay che mặt', mo_ta: 'Hai bàn tay đưa lên che mặt, đầu cúi.', khop: doi({ than: [8, 0, 0], co: [12, 0, 0], dau: [20, 0, 0], vai_t: [-62, 0, -20], khuyu_t: [-135, 0, 0] }) },
  { key: 'so_hai', nhom: 'cam_xuc', ten: 'Sợ hãi lùi lại', mo_ta: 'Ngả người ra sau, hai tay co lên trước ngực che chắn.', khop: doi({ than: [-10, 0, 0], dau: [-6, 0, 0], vai_t: [-40, 0, -10], khuyu_t: [-110, 0, 0], dui_t: [6, 0, 0], goi_t: [14, 0, 0] }) },
  { key: 'vui_mung', nhom: 'cam_xuc', ten: 'Vui mừng, dang tay', mo_ta: 'Ngẩng đầu, dang rộng hai tay — gặp lại bà, thấy bữa tiệc.', khop: doi({ than: [-6, 0, 0], co: [-8, 0, 0], dau: [-14, 0, 0], vai_t: [-30, 0, 70], khuyu_t: [-15, 0, 0] }) },
];

/** đoạn mocap thật — nạp từ ./tu-the/mc.json (scripts/tu-the-mocap.mjs): [{ key, ten, mo_ta, giay, khung: [{khớp → [rx,ry,rz]}] }] */
export const MOCAP = [];
let napMc = null;
/** nạp kho mocap (một lần, trước khi dựng) — trả về danh sách đã nạp */
export function napMocap() { if (!napMc) napMc = fetch(new URL('./tu-the/mc.json', import.meta.url)).then((r) => (r.ok ? r.json() : [])).then((ds) => { MOCAP.length = 0; for (const d of ds || []) MOCAP.push({ ...d, nhom: 'mc', loai: 'mc' }); return MOCAP; }).catch(() => MOCAP); return napMc; }

export const dangTheoKey = (k) => (k ? DANG.find((d) => d.key === k) || MOCAP.find((d) => d.key === k) || null : null);
const muot = (x) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };
const KHONG = [0, 0, 0];

/** góc khớp của MỘT dáng tại phần t (0–1) — dáng tĩnh thì như nhau; mocap thì lấy khung theo t (nội suy) */
function khopCua(d, t = 0) {
  if (!d) return {};
  if (d.loai !== 'mc') return d.khop || {};
  const n = d.khung?.length || 0; if (!n) return {};
  const f = Math.min(n - 1, Math.max(0, t * (n - 1))), i = Math.floor(f), j = Math.min(n - 1, i + 1), w = f - i;
  return tron(d.khung[i], d.khung[j], w);
}
/** pha trộn hai bộ khớp (góc độ, nội suy tuyến tính) */
export function tron(a, b, w) { const r = {}; for (const k of KHOP) { const x = a?.[k], y = b?.[k]; if (!x && !y) continue; r[k] = [0, 1, 2].map((q) => ((x || KHONG)[q] || 0) * (1 - w) + ((y || KHONG)[q] || 0) * w); } return r; }

/** khoảng chuyển dáng trong shot (phần 0–1) */
export const khoangDang = (v) => { const a = v?.dang_tu != null && Number.isFinite(+v.dang_tu) ? +v.dang_tu : 0.2, b = v?.dang_xong != null && Number.isFinite(+v.dang_xong) ? +v.dang_xong : 0.8; return b > a ? [a, b] : [0.2, 0.8]; };

/** GÓC KHỚP của người v tại thời điểm u (0 mở shot → 1 kết): dáng mở → dáng kết trong khoảng chuyển.
 *  Mocap ở dáng mở: chạy từ đầu shot tới lúc bắt đầu chuyển. Mocap ở dáng kết: chạy trong khoảng chuyển, xong thì dừng ở khung cuối.
 *  Không đổi dáng mà dáng là mocap: chạy suốt shot. macDinh = dáng khi người không khai (khối tu_the 'ngoi' → ngồi ghế). */
export function dangTai(v, u, macDinh) {
  const a = dangTheoKey(v?.dang) || dangTheoKey(macDinh) || DANG[0], b = dangTheoKey(v?.dang_den) || a, [u0, u1] = khoangDang(v);
  if (b === a) return khopCua(a, u);
  const ka = khopCua(a, a.loai === 'mc' ? Math.min(1, u / Math.max(0.01, u0)) : 0);
  if (b.loai === 'mc') { const t = Math.min(1, Math.max(0, (u - u0) / (u1 - u0))); return tron(ka, khopCua(b, t), muot((u - u0) / ((u1 - u0) * 0.12))); }
  return tron(ka, khopCua(b, 0), muot((u - u0) / (u1 - u0)));
}
/** người có đổi dáng / có mocap trong shot không (animatic cần nhiều khung) */
export const coDongDang = (v) => !!((v?.dang_den && v.dang_den !== (v.dang || 'dung')) || dangTheoKey(v?.dang)?.loai === 'mc' || dangTheoKey(v?.dang_den)?.loai === 'mc');
