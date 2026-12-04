// SỔ STORE (anh 04/12/2026: "Cần 1 widget là Store mà mỗi store đc tổ chức giống mỗi Kênh Nội dung… nhiều group (paginate) chi tiết như triết lý,
// mô tả, các nhóm về Mẫu sx, templates" + "các mẫu logo, phân tích… đều phải lưu vào Store trên Kênh Sản Phẩm").
// Dữ liệu tay ở so-store.json; ảnh ở apps/web/public/store/<mã>/. Nhóm "🛒 Sản phẩm đang có" máy gom từ dữ liệu bán (DongSp) — không chép tay.
import SO from './so-store.json';
import type { DongSp } from '@/lib/tai-san/loai-sp';

export type MucStore = {
  ten: string; phu?: string;
  /** đoạn chữ (triết lý, khuôn…) */ chu?: string;
  /** ảnh / svg của mình → mở trong MediaViewer */ anh?: string;
  /** nền đặt sau ảnh trong suốt (logo bản gốc) */ nen?: string;
  /** bảng màu: [tên, hex] */ mau?: [string, string][];
  /** link ngoài (trang bán…) */ link?: string;
};
export type NhomStore = { ma: string; ten: string; mo_ta?: string; muc: MucStore[] };
export type Store = { ma: string; ten: string; nen: string; shop: string; url: string; tk?: number; logo: string; khau_hieu?: string; nhom: NhomStore[] };

type Tho = Omit<Store, 'ma'>;
export const STORES: Store[] = Object.entries(SO as unknown as Record<string, Tho | string>)
  .filter((e): e is [string, Tho] => !e[0].startsWith('_') && typeof e[1] === 'object')
  .map(([ma, s]) => ({ ma, ...s }));

const goc = (u: string | null | undefined) => (u ?? '').replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/\/+$/, '').toLowerCase();

/** Sản phẩm của store trong dữ liệu bán: shop khớp khoá `shop`, HOẶC link sản phẩm nằm dưới url store
 *  (store con Gumroad dùng chung token tài khoản mẹ → khoá shop là handle mẹ, chỉ link mới chỉ đúng store). */
export function spCuaStore(st: Pick<Store, 'shop' | 'url'>, dong: DongSp[]): DongSp[] {
  const g = goc(st.url);
  return dong.filter((d) => d.s.khoa === st.shop || (!!g && goc(d.x.url).startsWith(g + '/')));
}

/** Nhóm của một store để vẽ: nhóm sản phẩm sống (đứng đầu, chỉ khi có) + nhóm sổ tay. */
export function nhomStore(st: Store, dong: DongSp[]): NhomStore[] {
  const sp = spCuaStore(st, dong);
  const song: NhomStore[] = sp.length ? [{ ma: 'san-pham', ten: '🛒 Sản phẩm đang có', mo_ta: 'đọc từ nền tảng bán, không ghi tay',
    muc: sp.map((d) => ({ ten: d.x.ten, anh: d.x.anh ?? undefined, link: d.x.url ?? undefined,
      phu: [d.x.trangThai === 'dang_ban' ? 'đang bán' : d.x.trangThai, d.x.gia != null ? `$${d.x.gia}` : null, d.x.don != null ? `${d.x.don} đơn` : null].filter(Boolean).join(' · ') })) }] : [];
  return [...song, ...st.nhom];
}
