// Kênh Sản Phẩm (anh 04/12/2026: "tương tự Kênh Nội Dung… tập trung hết các loại hình sản xuất ra sản phẩm như sách, app, extension, plugin, course").
// Đọc MỘT lần (React cache) từ cùng nguồn tab Tài sản (docTaiSanBan) rồi xếp loại (lib/tai-san/loai-sp.ts); /home vẽ hai widget D8 (thẻ số) + D9 (bảng).
import { cache } from 'react';
import { docTaiSanBan } from '@/lib/tai-san/doc';
import { gomSanPham } from '@/lib/tai-san/loai-sp';
import { KenhSanPhamBang, KenhSanPhamSo } from './kenh-san-pham-view';

const doc = cache(async () => {
  const ban = await docTaiSanBan();
  return { ...gomSanPham(ban.shops), loi: ban.loi };
});

export async function KenhSanPhamSoW() { const d = await doc(); return <KenhSanPhamSo dong={d.dong} boQua={d.boQua} />; }
export async function KenhSanPhamBangW() { const d = await doc(); return <KenhSanPhamBang dong={d.dong} loi={d.loi} />; }

/** Tab cũ của trang chủ (?tab=sanpham): cả hai khối một chỗ. */
export async function KenhSanPhamTab() {
  return <div style={{ display: 'grid', gap: 14, gridTemplateColumns: 'minmax(0, 1fr)' }}><KenhSanPhamSoW /><KenhSanPhamBangW /></div>;
}
