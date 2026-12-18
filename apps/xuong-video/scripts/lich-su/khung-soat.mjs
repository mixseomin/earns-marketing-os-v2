// GIÂY CHỤP KHUNG SOÁT của một cảnh bản đồ (ban-do.html) — MỘT chỗ cho Ngọc soi trước dựng (dung-tap --soat) và storyboard nộp chấm (lam-tap).
// Cảnh có chữ to đầu tập (c.chu_to): chữ hiện 0–0,8 giây, đứng tới 3,2 giây rồi mờ hẳn lúc 3,6 giây (ban-do.html › chu_to). Chụp GIỮA cảnh mà cảnh dài > 6,4 giây
// là chụp đúng lúc chữ đang mờ → Ngọc chặn "chữ mờ, lẫn vào nền" một hình người xem không bao giờ thấy (Weather Desk 18/12/2026, cả 3 lần thử).
// → cảnh có chu_to chụp ở giây 1,6 của cảnh (chữ đã đủ, chưa mờ); cảnh khác vẫn giữa cảnh. Thuần.
export const CHU_TO_DU = 1.6;
export const giayKhung = (s) => { const bd = Number(s.bd), kt = Number(s.kt), giua = (bd + kt) / 2; return (s.c ?? s)?.chu_to ? Math.min(giua, bd + CHU_TO_DU) : giua; };

if (process.argv[1]?.endsWith('khung-soat.mjs') && process.argv.includes('--tu-kiem')) {
  const a = (dk, t) => { if (!dk) { console.error(`✗ ${t}`); process.exit(1); } };
  a(giayKhung({ bd: 0, kt: 7, c: { chu_to: 'X' } }) === 1.6, 'cảnh chu_to dài 7 giây chụp ở 1,6 (không ở 3,5 lúc chữ đang mờ)');
  a(giayKhung({ bd: 10, kt: 12, c: { chu_to: 'X' } }) === 11, 'cảnh chu_to ngắn hơn 3,2 giây: giữa cảnh');
  a(giayKhung({ bd: 4, kt: 10, c: {} }) === 7, 'cảnh thường: giữa cảnh');
  a(giayKhung({ bd: 0, kt: 7, chu_to: 'X' }) === 1.6, 'nhận cả cảnh phẳng (cau.json)');
  console.log('✓ khung-soat: 4 ca đạt');
}
