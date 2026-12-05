// Kênh Sản Phẩm (/home?man=sanpham, anh 04/12/2026): gom MỌI sản phẩm tự làm ra (sách, app, extension, plugin, khoá học, mô hình 3D…)
// từ cùng nguồn của tab Tài sản (docTaiSanBan: Gumroad API · sổ cái Directus · Etsy) rồi XẾP THEO LOẠI. Hàm thuần — không đọc DB.
// Không nằm ở đây: hàng dropship của shop MOS (mellowstep — loai 'mos'), nội dung/affiliate (chaturbate, stripcash) — không phải sản phẩm nhà làm ra.
import type { ShopNut, SpNut } from './kieu';

export type LoaiSp = 'sach' | 'app' | 'extension' | 'plugin' | 'course' | 'mo_hinh_3d' | 'tai_lieu_so' | 'phan_mem' | 'api' | 'saas' | 'khac';

/** Thứ tự = thứ tự thẻ trên màn. Loại chưa có sản phẩm vẫn hiện (thẻ 0) để thấy chỗ trống. */
export const LOAI_SP: { key: LoaiSp; chu: string; moTa: string }[] = [
  { key: 'sach', chu: 'Sách & printable', moTa: 'sách KDP, puzzle printable Etsy / Gumroad' },
  { key: 'app', chu: 'App', moTa: 'App Store, Microsoft Store' },
  { key: 'extension', chu: 'Extension', moTa: 'tiện ích trình duyệt (Chrome Web Store…)' },
  { key: 'plugin', chu: 'Plugin', moTa: 'plugin WordPress' },
  { key: 'course', chu: 'Khoá học', moTa: 'Udemy và khoá học khác' },
  { key: 'mo_hinh_3d', chu: 'Mô hình 3D', moTa: 'CGTrader, TurboSquid, Cults3D, RenderHub, Fab…' },
  { key: 'tai_lieu_so', chu: 'Tài liệu số', moTa: 'cheatsheet, prompt toolkit, playbook bán trên Gumroad' },
  { key: 'phan_mem', chu: 'Phần mềm trading', moTa: 'EA / chỉ báo MQL5 Market' },
  { key: 'api', chu: 'API', moTa: 'API bán trên RapidAPI' },
  { key: 'saas', chu: 'SaaS & gói thành viên', moTa: 'Astrolas, gói trả phí qua Stripe' },
  { key: 'khac', chu: 'Khác', moTa: 'nền tảng chưa xếp loại — thêm luật ở lib/tai-san/loai-sp.ts' },
];

/** Nền tảng không phải sản phẩm nhà làm ra — bỏ khỏi Kênh Sản Phẩm (vẫn ở tab Tài sản). */
const BO_NEN = new Set(['mos', 'chaturbate', 'stripcash']);
const NEN_LOAI: Record<string, LoaiSp> = {
  kdp: 'sach', etsy: 'sach', 'app-store': 'app', 'ms-store': 'app', 'google-play': 'app', 'chrome-web-store': 'extension', 'firefox-addons': 'extension',
  'wordpress.org': 'plugin', udemy: 'course', course: 'course', teachable: 'course', cgtrader: 'mo_hinh_3d', turbosquid: 'mo_hinh_3d', sketchfab: 'mo_hinh_3d', cults3d: 'mo_hinh_3d', renderhub: 'mo_hinh_3d', fab: 'mo_hinh_3d', printables: 'mo_hinh_3d', myminifactory: 'mo_hinh_3d',
  'mql5-market': 'phan_mem', rapidapi: 'api', astrolas: 'saas', stripe: 'saas', gumroad: 'tai_lieu_so',
};
/** Gumroad: cửa hàng puzzle bán sách printable, không phải tài liệu số. */
const GUMROAD_SACH = new Set(['frontporchpuzzles']);

/** Loại của một sản phẩm. null = không thuộc Kênh Sản Phẩm. Luật theo chữ (định dạng / tên) thắng luật theo nền tảng. */
export function loaiSp(nen: string, store: string, phu: string | null, ten: string): LoaiSp | null {
  if (BO_NEN.has(nen)) return null;
  const chu = `${phu ?? ''} ${ten}`.toLowerCase();
  if (/\b(chrome|browser|firefox) extension\b|\bextension\b.*\b(chrome|browser)\b/.test(chu)) return 'extension';
  if (/wordpress|\bwp[- ]plugin\b/.test(chu)) return 'plugin';
  if (/\b3d (print )?model\b|\bstl\b.*\bobj\b|print ready/.test(chu) && nen !== 'kdp') return 'mo_hinh_3d';
  if (nen === 'gumroad' && GUMROAD_SACH.has(store.toLowerCase())) return 'sach';
  return NEN_LOAI[nen] ?? 'khac';
}

export type DongSp = { loai: LoaiSp; nen: string; s: ShopNut; x: SpNut };

/** Mọi sản phẩm của các shop → dòng có loại; shop đi kèm bỏ mảng sp (drawer chỉ cần đầu shop) để không gửi trùng xuống trình duyệt. */
export function gomSanPham(shops: ShopNut[]): { dong: DongSp[]; boQua: number } {
  const dong: DongSp[] = [];
  let boQua = 0;
  for (const s of shops) {
    const i = s.khoa.indexOf(':');
    const nen = (i < 0 ? s.khoa : s.khoa.slice(0, i)).toLowerCase(), store = i < 0 ? '' : s.khoa.slice(i + 1);
    const dauShop: ShopNut = { ...s, sp: [] };
    for (const x of s.sp) {
      const loai = s.loai === 'mos' ? null : loaiSp(nen, store, x.phu, x.ten);
      if (!loai) { boQua++; continue; }
      dong.push({ loai, nen, s: dauShop, x });
    }
  }
  return { dong, boQua };
}
