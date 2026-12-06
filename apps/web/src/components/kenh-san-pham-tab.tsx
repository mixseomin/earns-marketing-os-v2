// Kênh Sản Phẩm (anh 04/12/2026: "tương tự Kênh Nội Dung… tập trung hết các loại hình sản xuất ra sản phẩm như sách, app, extension, plugin, course").
// Đọc MỘT lần (React cache) từ cùng nguồn tab Tài sản (docTaiSanBan) rồi xếp loại (lib/tai-san/loai-sp.ts); /home vẽ hai widget D8 (thẻ số) + D9 (bảng).
import { cache } from 'react';
import { docTaiSanBan } from '@/lib/tai-san/doc';
import { gomSanPham } from '@/lib/tai-san/loai-sp';
import { KenhSanPhamBang, KenhSanPhamSo } from './kenh-san-pham-view';
import { KenhSanPhamStore } from './kenh-san-pham-store';
import { STORES } from '@/lib/store/so-store';
import { spCongKhai } from '@/lib/store/trang-cong-khai';
import { listConcept } from '@/lib/store/concept';

const doc = cache(async () => {
  const ban = await docTaiSanBan();
  return { ...gomSanPham(ban.shops), loi: ban.loi };
});

export async function KenhSanPhamSoW() { const d = await doc(); return <KenhSanPhamSo dong={d.dong} boQua={d.boQua} />; }
export async function KenhSanPhamBangW() { const d = await doc(); return <KenhSanPhamBang dong={d.dong} loi={d.loi} />; }
/** D10 Store: sổ store (lib/store/so-store.json) + sản phẩm sống của từng store lấy từ cùng nguồn bán. */
export async function KenhSanPhamStoreW() { const [d, trang, concept] = await Promise.all([doc(), spCongKhai(STORES), listConcept()]); return <KenhSanPhamStore stores={STORES} dong={d.dong} trang={trang} concept={concept} />; }

/** Tab của trang chủ (?tab=sanpham): thẻ số → Store → bảng, cùng thứ tự với màn ?man=sanpham. */
export async function KenhSanPhamTab() {
  return <div style={{ display: 'grid', gap: 14, gridTemplateColumns: 'minmax(0, 1fr)' }}><KenhSanPhamSoW /><KenhSanPhamStoreW /><KenhSanPhamBangW /></div>;
}
