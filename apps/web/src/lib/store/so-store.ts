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
/** Kênh social chính thức của store — chỉ ghi kênh CÓ THẬT (đã lập, đã kiểm link). */
export type KenhSocial = { nen: string; ten: string; url: string; tk?: number };
/** `shop`: khoá shop trong sổ bán (docTaiSanBan `khoa`, vd 'gumroad:codecrate', 'kdp:htuan82') — một thương hiệu bán trên nhiều nền thì ghi mảng. */
export type Store = { ma: string; ten: string; nen: string; shop: string | string[]; url: string; tk?: number; logo?: string; khau_hieu?: string; social?: KenhSocial[]; nhom: NhomStore[] };
/** Sản phẩm đọc từ trang công khai của store (trang-cong-khai.ts) — khai ở đây để hàm vẽ thuần, test được. */
export type SpTrang = { url: string; ten: string; mo_ta?: string; gia?: number; tien?: string; anh?: string };

type Tho = Omit<Store, 'ma'>;
export const STORES: Store[] = Object.entries(SO as unknown as Record<string, Tho | string>)
  .filter((e): e is [string, Tho] => !e[0].startsWith('_') && typeof e[1] === 'object')
  .map(([ma, s]) => ({ ma, ...s }));

const goc = (u: string | null | undefined) => (u ?? '').replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/\/+$/, '').toLowerCase();

/** Sản phẩm của store trong dữ liệu bán: shop khớp khoá `shop`, HOẶC link sản phẩm nằm dưới url store
 *  (store con Gumroad dùng chung token tài khoản mẹ → khoá shop là handle mẹ, chỉ link mới chỉ đúng store). */
export function spCuaStore(st: Pick<Store, 'shop' | 'url'>, dong: DongSp[]): DongSp[] {
  const g = goc(st.url), khoa = new Set([st.shop].flat());
  return dong.filter((d) => khoa.has(d.s.khoa) || (!!g && goc(d.x.url).startsWith(g + '/')));
}

/** SỔ LÀ NGUỒN DUY NHẤT (anh 05/12/2026: "tập hợp mọi kênh sản phẩm đang có về đây! Đây sẽ là source of truth"):
 *  shop nào có sản phẩm trong dữ liệu bán mà chưa store nào trong sổ nhận → trả về để widget kêu to "chưa vào sổ". */
export function shopChuaVaoSo(stores: Pick<Store, 'shop' | 'url'>[], dong: DongSp[]): { khoa: string; ten: string; sp: number }[] {
  const nhan = new Set(stores.flatMap((st) => spCuaStore(st, dong)));
  const ra = new Map<string, { khoa: string; ten: string; sp: number }>();
  for (const d of dong) if (!nhan.has(d)) { const o = ra.get(d.s.khoa) ?? { khoa: d.s.khoa, ten: d.s.ten, sp: 0 }; o.sp++; ra.set(d.s.khoa, o); }
  return [...ra.values()];
}

const sach = (u: string | null | undefined) => goc(u).split(/[?#]/)[0]!;

/** Nhóm của một store để vẽ: 🛒 Sản phẩm (sổ bán + trang công khai, khử trùng theo link; luôn có) → 📣 Kênh social (luôn có)
 *  → nhóm sổ tay. Nhóm rỗng vẫn hiện một dòng nói rõ "chưa có" để không ai tưởng widget quên. */
export function nhomStore(st: Store, dong: DongSp[], trang: SpTrang[] = []): NhomStore[] {
  const sp = spCuaStore(st, dong);
  const daCo = new Set(sp.map((d) => sach(d.x.url)));
  const tuSo: MucStore[] = sp.map((d) => ({ ten: d.x.ten, anh: d.x.anh ?? undefined, link: d.x.url ?? undefined,
    phu: [d.x.trangThai === 'dang_ban' ? 'đang bán' : d.x.trangThai, d.x.gia != null ? `$${d.x.gia}` : null, d.x.don != null ? `${d.x.don} đơn` : null].filter(Boolean).join(' · ') }));
  const tuTrang: MucStore[] = trang.filter((t) => !daCo.has(sach(t.url))).map((t) => ({ ten: t.ten, anh: t.anh, link: t.url,
    phu: ['đang bán', t.gia != null ? `${t.tien && t.tien !== 'USD' ? t.tien + ' ' : '$'}${t.gia}` : null, t.mo_ta].filter(Boolean).join(' · ') }));
  const hang = [...tuSo, ...tuTrang];
  const sanPham: NhomStore = { ma: 'san-pham', ten: '🛒 Sản phẩm', mo_ta: `đọc từ ${st.nen} (sổ bán + trang công khai), không ghi tay`,
    muc: hang.length ? hang : [{ ten: 'Chưa có sản phẩm nào đang bán', chu: `Trang ${st.url} chưa liệt kê sản phẩm.` }] };
  const ks = st.social ?? [];
  const social: NhomStore = { ma: 'social', ten: '📣 Kênh social', mo_ta: 'kênh chính thức của store',
    muc: ks.length ? ks.map((k) => ({ ten: `${k.nen} · ${k.ten}`, link: k.url, chu: k.url, phu: k.tk ? `vault #${k.tk}` : undefined }))
      : [{ ten: 'Chưa có kênh social chính thức', chu: 'Store chưa có trang Pinterest / Instagram / TikTok / YouTube / Facebook nào. Lập kênh xong thì ghi vào "social" của store trong apps/web/src/lib/store/so-store.json.' }] };
  return [sanPham, social, ...st.nhom];
}
