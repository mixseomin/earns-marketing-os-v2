// DANH MỤC CHI TIẾT MẶT TIỀN (30/11/2026) — dùng chung: chay-vung.mjs (donk kiểm kê ảnh thật ↔ mô hình theo đúng danh mục này, đề xuất chi_tiet[]) ·
// mattien.js (dựng từng loại từ mục cua-so.json `chi_tiet`). Thuật ngữ theo từ vựng kiến trúc mặt đứng (façade elements: Ching "A Visual Dictionary of
// Architecture" — wall / opening / ornament / roof edge / services) để donk không bỏ sót loại nào: thứ gì nhìn thấy trên mặt tường phải rơi vào một khoá dưới đây.
// dang = cách dựng: 'doc' trụ đứng (s, y0→y1, rong) · 'ngang' dải ngang (s0→s1, y, cao) · 'khoi' khối nhô (s, y tâm, rong × cao, nho) · 'dan' tấm mỏng sát tường
//   (s, y tâm, rong × cao) · 'vom' vòm mù (s, y chân, rong, cao) · 'chop' chóp nhọn nhô ra khỏi mặt (s, y chân → y1, rong) · 'ngoai' không thuộc mặt này (vật phía trước).
// tra-repo-ok: bảng dữ liệu thuần, không có mã.
export const CHI_TIET = {
  // — tường + bề mặt
  chan_tuong: { ten: 'chân tường / bệ đá (plinth)', dang: 'ngang', mau: '#cfc6b4', cao: 0.6, nho: 0.15 },
  da_goc: { ten: 'đá góc (quoin)', dang: 'doc', mau: '#d9cfba', rong: 0.6, nho: 0.06 },
  tru_ap: { ten: 'trụ áp / lesene (pilaster, lesene)', dang: 'doc', mau: '#e4dccb', rong: 0.5, nho: 0.12 },
  cot: { ten: 'cột (column)', dang: 'doc', mau: '#e4dccb', rong: 0.35, nho: 0.35, tron: true },
  dai_trang_tri: { ten: 'dải trang trí ngang (frieze, string course trang trí)', dang: 'ngang', mau: '#ddd3bf', cao: 0.35, nho: 0.08 },
  diem_vom_nho: { ten: 'diềm vòm nhỏ dưới mái (Lombard band / corbel table)', dang: 'ngang', mau: '#ddd3bf', cao: 0.5, nho: 0.18, vomNho: true, buoc: 0.6 },
  diem_rang: { ten: 'diềm răng (dentil)', dang: 'ngang', mau: '#ddd3bf', cao: 0.18, nho: 0.12 },
  phao_mai: { ten: 'phào mái / gờ đỉnh tường (cornice)', dang: 'ngang', mau: '#d6ccb7', cao: 0.6, nho: 0.4 },
  // — lỗ mở (ngoài hàng cửa sổ đã có trong `hang`)
  cua_di: { ten: 'cửa đi (door, portal)', dang: 'khoi', mau: '#3a2e24', rong: 1.4, cao: 2.6, nho: 0.05 },
  cua_tron: { ten: 'cửa sổ tròn / hoa hồng (oculus, rose window)', dang: 'dan', mau: '#262b33', rong: 0.9, cao: 0.9, tron: true },
  lo_chau_mai: { ten: 'lỗ châu mai / khe hẹp (loophole, arrow slit)', dang: 'dan', mau: '#1d2128', rong: 0.15, cao: 0.9 },
  lo_thong_gio: { ten: 'lỗ thông gió (vent)', dang: 'dan', mau: '#2a2e35', rong: 0.3, cao: 0.3 },
  vom_mu: { ten: 'vòm mù (blind arch)', dang: 'vom', mau: '#d5cbb6', rong: 1.6, cao: 2.2 },
  // — khối nhô
  con_xon: { ten: 'con-xon / đá đỡ (corbel, console)', dang: 'khoi', mau: '#d9cfba', rong: 0.3, cao: 0.45, nho: 0.35 },
  ban_cong: { ten: 'ban công (balcony)', dang: 'khoi', mau: '#d9cfba', rong: 3, cao: 1.1, nho: 1.0 },
  lan_can: { ten: 'lan can / tường chắn mái (balustrade, parapet)', dang: 'ngang', mau: '#ddd3bf', cao: 1.0, nho: 0.25 },
  rang_cua: { ten: 'răng cưa tường thành (battlement, crenellation)', dang: 'ngang', mau: '#ddd3bf', cao: 0.9, nho: 0.4, rang: true },
  cua_so_loi: { ten: 'cửa sổ lồi (oriel, bay window)', dang: 'khoi', mau: '#e4dccb', rong: 2.4, cao: 3.5, nho: 1.2 },
  tham_nuoc: { ten: 'máng xối đầu thú (gargoyle)', dang: 'khoi', mau: '#9a9384', rong: 0.25, cao: 0.25, nho: 0.8 },
  ong_khoi: { ten: 'ống khói áp tường (chimney breast)', dang: 'doc', mau: '#cfc6b4', rong: 0.9, nho: 0.6 },
  chop_nhon: { ten: 'chóp nhọn / tháp nhỏ trên mặt (pinnacle, spire)', dang: 'chop', mau: '#cfc6b4', rong: 0.6 },
  // — trang trí phẳng
  huy_hieu: { ten: 'huy hiệu / phù hiệu (coat of arms, crest)', dang: 'dan', mau: '#b8a678', rong: 0.8, cao: 1.0 },
  tuong_dieu_khac: { ten: 'tượng / hốc tượng (statue, niche)', dang: 'khoi', mau: '#cfc6b4', rong: 0.7, cao: 1.6, nho: 0.4 },
  phu_dieu: { ten: 'phù điêu (relief)', dang: 'dan', mau: '#d0c6b0', rong: 1.2, cao: 0.8 },
  tranh_tuong: { ten: 'tranh tường (mural, fresco)', dang: 'dan', mau: '#8a7a5c', rong: 2.5, cao: 3.5 },
  bien_khac: { ten: 'bia / biển khắc (plaque, inscription)', dang: 'dan', mau: '#a39a86', rong: 0.8, cao: 0.5 },
  dong_ho: { ten: 'đồng hồ / mặt trời (clock, sundial)', dang: 'dan', mau: '#c9b98e', rong: 1.0, cao: 1.0, tron: true },
  // — kim loại + kỹ thuật (hay bị bỏ nhất)
  ong_nuoc: { ten: 'ống thoát nước đứng (downpipe)', dang: 'doc', mau: '#4a4d50', rong: 0.12, nho: 0.12, tron: true, cach: 0.08 },
  dau_ong: { ten: 'phễu thu đầu ống (rainwater head)', dang: 'khoi', mau: '#4a4d50', rong: 0.35, cao: 0.4, nho: 0.3 },
  mang_xoi: { ten: 'máng xối mép mái (gutter)', dang: 'ngang', mau: '#55595c', cao: 0.18, nho: 0.2 },
  neo_tuong: { ten: 'móc neo tường bằng sắt (wall anchor / tie plate)', dang: 'dan', mau: '#2b2b2b', rong: 0.45, cao: 0.7, sat: true },
  thanh_sat: { ten: 'song sắt / lưới cửa (grille)', dang: 'dan', mau: '#2b2b2b', rong: 1.0, cao: 1.5 },
  den_tuong: { ten: 'đèn tường (wall lantern)', dang: 'khoi', mau: '#2b2b2b', rong: 0.3, cao: 0.5, nho: 0.4 },
  cot_co: { ten: 'cột cờ (flagpole)', dang: 'doc', mau: '#5a5a5a', rong: 0.08, nho: 0.6, tron: true, cach: 0.5 },
  thu_loi: { ten: 'dây / cột thu lôi (lightning conductor)', dang: 'doc', mau: '#5f4a32', rong: 0.04, nho: 0.04, tron: true, cach: 0.05 },
  // — không thuộc mặt này
  vat_truoc: { ten: 'vật đứng TRƯỚC mặt tường (khối khác, chóp, cây, cột…) — không dựng trên mặt này', dang: 'ngoai' },
};
export const LOAI_CT = Object.keys(CHI_TIET);
export const LOAI_DUNG = LOAI_CT.filter((k) => CHI_TIET[k].dang !== 'ngoai');
// mô tả danh mục cho câu lệnh donk
export const moTaDanhMuc = () => LOAI_CT.map((k) => `${k} = ${CHI_TIET[k].ten}`).join('\n');
