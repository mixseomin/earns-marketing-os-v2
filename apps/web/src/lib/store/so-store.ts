// SỔ STORE (anh 04/12/2026: "Cần 1 widget là Store mà mỗi store đc tổ chức giống mỗi Kênh Nội dung… nhiều group (paginate) chi tiết như triết lý,
// mô tả, các nhóm về Mẫu sx, templates" + "các mẫu logo, phân tích… đều phải lưu vào Store trên Kênh Sản Phẩm").
// Dữ liệu tay ở so-store.json; ảnh ở apps/web/public/store/<mã>/. Nhóm "🛒 Sản phẩm đang có" máy gom từ dữ liệu bán (DongSp) — không chép tay.
import SO from './so-store.json';
import SX from './so-store-sx.json';
import type { DongSp } from '@/lib/tai-san/loai-sp';

export type MucStore = {
  ten: string; phu?: string;
  /** đoạn chữ (triết lý, khuôn…) */ chu?: string;
  /** ảnh / svg của mình → mở trong MediaViewer */ anh?: string;
  /** nền đặt sau ảnh trong suốt (logo bản gốc) */ nen?: string;
  /** bảng màu: [tên, hex] */ mau?: [string, string][];
  /** link ngoài (trang bán…) */ link?: string;
  /** số liệu theo cột của khối (góp ý #2083): mỗi khối có bảng số riêng, tên cột = khoá; null = chưa đo */ so?: Record<string, string | number | null>;
  /** mục 💡 Concept: id dòng store_concept + trạng thái (nút Chọn / Bỏ) */ concept?: { id: number; trang_thai: TrangThaiConcept; ket_qua?: string | null };
};
export type NhomStore = { ma: string; ten: string; mo_ta?: string; muc: MucStore[] };
/** Kênh social chính thức của store — chỉ ghi kênh CÓ THẬT (đã lập, đã kiểm link). */
export type KenhSocial = { nen: string; ten: string; url: string; tk?: number };
/** `shop`: khoá shop trong sổ bán (docTaiSanBan `khoa`, vd 'gumroad:codecrate', 'kdp:htuan82') — một thương hiệu bán trên nhiều nền thì ghi mảng. */
/** Trạng thái do sổ khai (không suy từ số sản phẩm): dang_ban · dang_dung (đang dựng, chưa có gì bán) · dong (chủ động đóng) · bi_khoa (nền tảng khoá). */
export type TrangThaiStore = 'dang_ban' | 'dang_dung' | 'dong' | 'bi_khoa';
/** thuong_hieu = MỘT thương hiệu (logo + nhận diện riêng) · tai_khoan = tài khoản nền tảng chứa nhiều thương hiệu (App Store, KDP…) — không có logo riêng. */
export type LoaiStore = 'thuong_hieu' | 'tai_khoan';
export type Store = { ma: string; ten: string; loai: LoaiStore; trang_thai: TrangThaiStore; nen: string; shop: string | string[]; url: string; tk?: number;
  logo?: string; khau_hieu: string; social?: KenhSocial[]; nhom: NhomStore[] };

/** KHUÔN STORE (anh 05/12/2026: "Chuẩn hoá các tiêu chuẩn về store rồi áp dụng cho những store lệch chuẩn cho đồng bộ"). Mọi store trong sổ
 *  theo đúng thứ tự nhóm này, đúng mã + tên; nhóm `buoc` = bắt buộc (true, hoặc chỉ với một loại store); `muc` = tên mục bắt buộc trong nhóm. */
export const KHUON_NHOM: { ma: string; ten: string; buoc: boolean | LoaiStore; muc?: string[]; vi_sao: string }[] = [
  { ma: 'triet-ly', ten: '🧭 Triết lý', buoc: true, vi_sao: 'luật mọi sản phẩm của store phải theo' },
  { ma: 'mo-ta', ten: '📝 Mô tả store', buoc: true, muc: ['Store bán gì', 'Nền tảng'], vi_sao: 'bán gì, cho ai, chạy trên tài khoản nào' },
  { ma: 'quy-trinh', ten: '🛠 Quy trình', buoc: true, muc: ['Sản xuất', 'Đăng bán'],
    vi_sao: 'sản phẩm làm ra bằng gì (repo / lệnh / máy), lên chợ bằng đường nào và ai bấm — dây chuyền máy gom ở khối 🏭 đối chiếu với đây' },
  { ma: 'noi-dang', ten: '🌐 Nơi đăng', buoc: true, vi_sao: 'mọi nơi store đang / sẽ bán, mỗi nơi một link + trạng thái' },
  { ma: 'nhan-dien', ten: '🎨 Nhận diện', buoc: 'thuong_hieu', vi_sao: 'logo + bảng màu của thương hiệu' },
  { ma: 'phan-tich', ten: '🔍 Phân tích', buoc: false, vi_sao: 'bảng so sánh, thử nghiệm' },
  { ma: 'mau-sx', ten: '💍 Mẫu sản xuất', buoc: false, vi_sao: 'ảnh mẫu sản phẩm thật' },
  { ma: 'khuon', ten: '📐 Khuôn', buoc: false, vi_sao: 'khuôn listing / gói giao khách' },
];
const TRANG_THAI: TrangThaiStore[] = ['dang_ban', 'dang_dung', 'dong', 'bi_khoa'];
export const NHAN_TRANG_THAI: Record<TrangThaiStore, string> = { dang_ban: 'đang bán', dang_dung: 'đang dựng', dong: 'đã đóng', bi_khoa: 'bị khoá' };

/** Store lệch khuôn ở đâu. `sai` = sổ ghi sai khuôn (sửa được ngay trong so-store.json; test chặn) · `thieu` = khuôn đòi một tài sản CHƯA TỒN TẠI
 *  (logo / bộ nhận diện của thương hiệu chưa ai thiết kế) — không được lấp bằng ảnh tạm, widget kêu tới khi có thật. */
export function lechChuan(st: Store): { sai: string[]; thieu: string[] } {
  const sai: string[] = [], thieu: string[] = [];
  if (!st.ten || !st.nen || !st.url || ![st.shop].flat().length) sai.push('thiếu ten / nen / url / shop');
  if (!st.khau_hieu) sai.push('thiếu khẩu hiệu');
  if (st.loai !== 'thuong_hieu' && st.loai !== 'tai_khoan') sai.push(`loai "${st.loai}" không thuộc thuong_hieu / tai_khoan`);
  if (!TRANG_THAI.includes(st.trang_thai)) sai.push(`trang_thai "${st.trang_thai}" không hợp lệ`);
  if (st.loai === 'thuong_hieu' && !st.logo) thieu.push('logo');
  const thuTu = KHUON_NHOM.map((k) => k.ma);
  let truoc = -1;
  for (const n of st.nhom) {
    const k = KHUON_NHOM.find((x) => x.ma === n.ma);
    if (!k) { sai.push(`nhóm lạ "${n.ma}" — thêm vào KHUON_NHOM trước`); continue; }
    if (n.ten !== k.ten) sai.push(`nhóm ${n.ma} phải tên "${k.ten}"`);
    const i = thuTu.indexOf(n.ma);
    if (i <= truoc) sai.push(`nhóm ${n.ma} sai thứ tự khuôn`);
    truoc = i;
    for (const m of k.muc ?? []) if (!n.muc.some((x) => x.ten === m)) sai.push(`${n.ma} thiếu mục "${m}"`);
  }
  for (const k of KHUON_NHOM) if ((k.buoc === true || k.buoc === st.loai) && !st.nhom.some((n) => n.ma === k.ma && n.muc.length))
    (k.ma === 'nhan-dien' ? thieu : sai).push(k.ma === 'nhan-dien' ? 'bộ nhận diện' : `thiếu nhóm ${k.ten}`);
  return { sai, thieu };
}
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

/** 💡 CONCEPT (anh 06/12/2026) — bảng store_concept, đọc/ghi ở lib/store/concept.ts. */
export type NguonConcept = 'nano' | 'anh' | 'url' | 'spy';
/** moi → (anh bấm Chọn làm) chon = xếp hàng → máy iMac nhận: dang_lam → xong (đã SX + đăng chợ) | loi (ket_qua = câu lỗi); bo = anh bỏ. */
export type TrangThaiConcept = 'moi' | 'chon' | 'dang_lam' | 'xong' | 'loi' | 'bo';
export type Concept = { id: number; store_ma: string; ten: string; anh: string; nguon: NguonConcept; nguon_url: string | null; ma: string | null; prompt: string | null; ghi: string | null; trang_thai: TrangThaiConcept; ngay: string; ket_qua: string | null; doi_luc: string | null };
export const NHAN_NGUON: Record<NguonConcept, string> = { nano: 'Nano Banana', anh: 'ảnh tải lên', url: 'từ URL', spy: 'từ spy' };
export const NHAN_TT: Record<TrangThaiConcept, string> = { moi: 'mới', chon: '⏳ chờ máy làm', dang_lam: '⚙ máy đang làm', xong: '✓ đã làm + đăng', loi: '✗ máy làm lỗi', bo: '✕ bỏ' };

const HANG_TT: Record<TrangThaiConcept, number> = { dang_lam: 0, loi: 1, chon: 2, moi: 3, xong: 4, bo: 5 };
/** Nhóm 💡 Concept: máy đang làm / lỗi / chờ lên đầu, xong + bỏ xuống cuối; trong cùng trạng thái giữ thứ tự mới → cũ. */
export function nhomConcept(ds: Concept[]): NhomStore {
  const hang = (t: TrangThaiConcept) => HANG_TT[t] ?? 3;
  const xep = [...ds].sort((a, b) => hang(a.trang_thai) - hang(b.trang_thai));
  return { ma: 'concept', ten: '💡 Concept', mo_ta: 'ảnh ý tưởng mẫu mới: Nano Banana (sinh.mjs) hoặc thêm tay (ảnh / URL / spy). Bấm ✓ Chọn làm → máy iMac tự sản xuất + đăng lên các chợ (một mẫu / lượt, lượt 30 phút)',
    muc: xep.length ? xep.map((c) => ({ ten: c.ten, anh: c.anh, link: c.nguon_url ?? undefined, concept: { id: c.id, trang_thai: c.trang_thai, ket_qua: c.ket_qua },
      phu: [c.trang_thai === 'loi' ? null : c.ket_qua, c.ghi].filter(Boolean).join(' · '), chu: c.prompt ?? undefined,
      so: { 'Trạng thái': NHAN_TT[c.trang_thai] + (c.doi_luc && c.trang_thai !== 'moi' ? ` ${c.doi_luc}` : ''), 'Nguồn': NHAN_NGUON[c.nguon], 'Ngày': c.ngay ?? null } }))
      : [{ ten: 'Chưa có concept nào', chu: 'Bấm "+ Thêm" trên dòng 💡 Concept (tải ảnh / dán URL / chọn từ spy), hoặc sinh bằng Nano Banana: cd /Users/htuan/Me/earns/xuong-3d/_y-tuong && node sinh.mjs (iMac).' }] };
}

const sach = (u: string | null | undefined) => goc(u).split(/[?#]/)[0]!;

/** Các chặng của một sản phẩm trong sổ bán (trangThai), theo thứ tự đi tới lúc bán. Chặng lạ giữ nguyên chữ, xếp cuối. */
export const CHANG_SX: [string, string][] = [['du_kien', 'dự kiến'], ['dang_lam', 'đang làm'], ['san_sang', 'sẵn sàng'], ['cho_duyet', 'chờ duyệt'],
  ['dang_ban', 'đang bán'], ['ngung', 'ngừng']];
const nhanChang = (t: string) => CHANG_SX.find((c) => c[0] === t)?.[1] ?? t;
const thuChang = (t: string) => { const i = CHANG_SX.findIndex((c) => c[0] === t); return i < 0 ? CHANG_SX.length : i; };
/** Đếm sản phẩm theo chặng (bỏ chặng 0), để widget ghi "14 sẵn sàng · 8 đang làm". */
export function demChang(sp: DongSp[]): [string, number][] {
  const m = new Map<string, number>();
  for (const d of sp) m.set(d.x.trangThai, (m.get(d.x.trangThai) ?? 0) + 1);
  return [...m.entries()].sort((a, b) => thuChang(a[0]) - thuChang(b[0])).map(([t, n]) => [nhanChang(t), n]);
}
const DANG_SX = new Set(['du_kien', 'dang_lam', 'san_sang', 'cho_duyet']);
/** Sản phẩm chưa tới tay người mua (dự kiến → chờ duyệt): cột "Đang sx" + khối 🏭. */
export const laDangSx = (d: DongSp) => DANG_SX.has(d.x.trangThai);

/** NHẬT KÝ SẢN XUẤT (anh 05/12/2026: "chuẩn hoá quy trình sản xuất để cho ra sản phẩm mới. Mọi thứ đều phải làm và log vào Kênh") — so-store-sx.json,
 *  MÁY GHI bằng iMac /Users/htuan/Me/earns/xuong-3d/kenh.mjs (bước có máy kiểm thì chưa đạt không ghi được). _quy_trinh = khuôn bước chung;
 *  mỗi store có sổ SX thì hiện khối 📒 Nhật ký SX ngay sau 📣 Kênh social: mục đầu là khuôn, sau đó mỗi mẫu một dòng tới bước nào. */
export type BuocSx = { ma: string; ten: string; chu: string; xong_khi: string };
export type GhiBuoc = { ngay: string; luc?: string; ghi: string; link?: string; chi_vnd?: number };
export type LoiSx = { luc: string; buoc: string; nguon: string; ly_do: string; chi_vnd?: number };
export type MauSx = { ma: string; ten: string; loai?: string; thu_muc?: string; anh?: string; bat_dau?: string; buoc: Record<string, GhiBuoc>; loi?: LoiSx[] };
/** Chỉ số SX do kenh.mjs TÍNH và ghi vào sổ mỗi lần ghi (một chỗ tính) — ở đây chỉ đọc ra. gio_lich = giờ đồng hồ, gồm cả lúc chờ. */
export type ChiSoSx = { cap_nhat: string; so_mau: number; da_dang: number; tb_gio_lich_mo_toi_dang: number | null;
  tb_gio_lich_moi_buoc: Record<string, number | null>; tong_chi_vnd: number; tb_chi_vnd_moi_mau: number | null;
  tong_loi: number; tb_loi_moi_mau: number | null; loi_theo_buoc: Record<string, number>; chua_do: string[] };
const SXT = SX as unknown as { _quy_trinh: BuocSx[] } & Record<string, unknown>;
export const QUY_TRINH: BuocSx[] = SXT._quy_trinh;
/** null = store chưa có sổ SX (không hiện khối) · [] = có sổ nhưng chưa mẫu nào. */
export const mauSx = (ma: string): MauSx[] | null => ((SXT[ma] as { mau?: MauSx[] } | undefined)?.mau ?? null);
export const chiSoSx = (ma: string): ChiSoSx | null => ((SXT[ma] as { _chi_so?: ChiSoSx } | undefined)?._chi_so ?? null);
const vnd = (n: number) => `${n.toLocaleString('vi-VN')}₫`;
/** Mục 📊 Chỉ số SX: giờ / mẫu, chi phí, lỗi — chữ đọc thẳng từ _chi_so. */
export function mucChiSo(cs: ChiSoSx, qt: BuocSx[] = QUY_TRINH): MucStore {
  const ten = Object.fromEntries(qt.map((b) => [b.ma, b.ten]));
  const gio = cs.tb_gio_lich_mo_toi_dang;
  return { ten: '📊 Chỉ số SX',
    phu: [gio != null ? `TB ${gio} giờ / mẫu` : 'chưa mẫu nào đo xong', `chi TB ${cs.tb_chi_vnd_moi_mau != null ? vnd(cs.tb_chi_vnd_moi_mau) : '—'} / mẫu`, `${cs.tong_loi} lỗi`].join(' · '),
    chu: [`Mẫu: ${cs.so_mau} (đã đăng, có đồng hồ: ${cs.da_dang})`,
      `Giờ lịch trung bình từ mở mẫu tới đăng: ${gio ?? 'chưa có'}${gio != null ? ' giờ' : ''} (giờ đồng hồ, gồm cả lúc chờ máy / chờ duyệt)`,
      `Giờ lịch trung bình mỗi bước: ${qt.filter((b) => cs.tb_gio_lich_moi_buoc[b.ma] != null).map((b) => `${b.ten} ${cs.tb_gio_lich_moi_buoc[b.ma]}`).join(' · ') || 'chưa có'}`,
      `Chi phí: tổng ${vnd(cs.tong_chi_vnd)} · trung bình ${cs.tb_chi_vnd_moi_mau != null ? vnd(cs.tb_chi_vnd_moi_mau) : '—'} / mẫu (Blender trên iMac 0₫; phí chợ / AI trả tiền khai bằng --chi)`,
      `Lỗi phát sinh: ${cs.tong_loi} · trung bình ${cs.tb_loi_moi_mau ?? '—'} / mẫu · theo bước: ${Object.entries(cs.loi_theo_buoc).map(([k, n]) => `${ten[k] ?? k} ${n}`).join(' · ') || 'chưa có'}`,
      ...(cs.chua_do.length ? [`Chưa đo (mở trước khi có đồng hồ, không vào trung bình): ${cs.chua_do.join(', ')}`] : []),
      `Máy tính lúc ${new Date(cs.cap_nhat).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })} (GMT+7) — kenh.mjs thong-ke`].join('\n') };
}

export function nhomSx(ma: string, qt: BuocSx[] = QUY_TRINH, ds: MauSx[] | null = mauSx(ma), cs: ChiSoSx | null = chiSoSx(ma)): NhomStore[] {
  if (!ds) return [];
  const khuon: MucStore = { ten: `Khuôn ${qt.length} bước`, phu: qt.map((b) => b.ten).join(' → '),
    chu: qt.map((b, i) => `${i + 1}. ${b.ten}: ${b.chu}\n   Xong khi: ${b.xong_khi}.`).join('\n')
      + '\nGhi bước: node /Users/htuan/Me/earns/xuong-3d/kenh.mjs xong <mã mẫu> <bước> "<kết quả>" (iMac), rồi kenh.mjs day để lên Kênh.' };
  const mau: MucStore[] = ds.map((m) => {
    const xong = qt.filter((b) => m.buoc[b.ma]).length, ke = qt.find((b) => !m.buoc[b.ma]);
    return { ten: m.ten, anh: m.anh, link: Object.values(m.buoc).map((g) => g.link).filter(Boolean).pop(),
      so: { 'Loại': m.loai ?? null, 'Bước': `${xong}/${qt.length}`, 'Bước kế': ke ? ke.ten : 'đủ bước', 'Lỗi': m.loi?.length ?? 0 },
      chu: qt.map((b, i) => { const g = m.buoc[b.ma]; return g ? `✅ ${i + 1}. ${b.ten} (${g.ngay}): ${g.ghi}` : `⏳ ${i + 1}. ${b.ten}: chưa làm`; }).join('\n')
        + (m.loi?.length ? `\nLỗi:\n${m.loi.map((l) => `  ✗ ${l.buoc} (${l.nguon}): ${l.ly_do}`).join('\n')}` : '')
        + (m.thu_muc ? `\nThư mục (iMac): ${m.thu_muc}` : '') };
  });
  return [{ ma: 'nhat-ky-sx', ten: '📒 Nhật ký SX', mo_ta: ds.length ? `${ds.length} mẫu · mỗi mẫu đi ${qt.length} bước, máy ghi bằng xuong-3d/kenh.mjs` : 'chưa mẫu nào',
    muc: [khuon, ...(cs ? [mucChiSo(cs, qt)] : []), ...(ds.length ? mau : [{ ten: 'Chưa có mẫu nào trong sổ sản xuất', chu: 'Mở mẫu mới: node /Users/htuan/Me/earns/xuong-3d/kenh.mjs moi <mã> "<Tên>" --thu-muc <thư mục> --store <mã store>' }])] }];
}

/** Nhóm của một store để vẽ: 🛒 Sản phẩm (CHỈ món đang bán: sổ bán + trang công khai, khử trùng theo link; luôn có)
 *  → 🏭 Dây chuyền (món chưa bán / đã ngừng, theo chặng; luôn có) → 💡 Concept (ảnh ý tưởng mẫu mới; luôn có) → 📣 Kênh social (luôn có) → 📒 Nhật ký SX (khi store có sổ SX) → nhóm sổ tay theo KHUON_NHOM.
 *  Nhóm rỗng vẫn hiện một dòng nói rõ "chưa có" để không ai tưởng widget quên. */
export function nhomStore(st: Store, dong: DongSp[], trang: SpTrang[] = [], concept: Concept[] = []): NhomStore[] {
  const tat = spCuaStore(st, dong), sp = tat.filter((d) => d.x.trangThai === 'dang_ban');
  const daCo = new Set(tat.map((d) => sach(d.x.url)));
  const dongMuc = (d: DongSp): MucStore => ({ ten: d.x.ten, anh: d.x.anh ?? undefined, link: d.x.url ?? undefined,
    so: { 'Trạng thái': nhanChang(d.x.trangThai), 'Giá': d.x.gia != null ? `$${d.x.gia}` : null, 'Đơn': d.x.don ?? null } });
  const tuTrang: MucStore[] = trang.filter((t) => !daCo.has(sach(t.url))).map((t) => ({ ten: t.ten, anh: t.anh, link: t.url, phu: t.mo_ta || undefined,
    so: { 'Trạng thái': 'đang bán', 'Giá': t.gia != null ? `${t.tien && t.tien !== 'USD' ? t.tien + ' ' : '$'}${t.gia}` : null, 'Đơn': null } }));
  const hang = [...sp.map(dongMuc), ...tuTrang];
  const sanPham: NhomStore = { ma: 'san-pham', ten: '🛒 Sản phẩm', mo_ta: `món đang bán, đọc từ ${st.nen} (sổ bán + trang công khai), không ghi tay`,
    muc: hang.length ? hang : [{ ten: 'Chưa có sản phẩm nào đang bán', chu: `Trang ${st.url} chưa liệt kê sản phẩm.` }] };
  const chua = tat.filter((d) => d.x.trangThai !== 'dang_ban').sort((a, b) => thuChang(a.x.trangThai) - thuChang(b.x.trangThai));
  const dayChuyen: NhomStore = { ma: 'day-chuyen', ten: '🏭 Dây chuyền',
    mo_ta: chua.length ? demChang(chua).map(([t, n]) => `${n} ${t}`).join(' · ') : 'món chưa bán, theo chặng — đọc từ sổ bán',
    muc: chua.length ? chua.map(dongMuc) : [{ ten: 'Chưa có món nào đang sản xuất', chu: 'Sổ bán không có món nào ở chặng dự kiến / đang làm / sẵn sàng / chờ duyệt / ngừng của store này.' }] };
  const ks = st.social ?? [];
  const social: NhomStore = { ma: 'social', ten: '📣 Kênh social', mo_ta: 'kênh chính thức của store',
    muc: ks.length ? ks.map((k) => ({ ten: `${k.nen} · ${k.ten}`, link: k.url, chu: k.url, phu: k.tk ? `vault #${k.tk}` : undefined }))
      : [{ ten: 'Chưa có kênh social chính thức', chu: 'Store chưa có trang Pinterest / Instagram / TikTok / YouTube / Facebook nào. Lập kênh xong thì ghi vào "social" của store trong apps/web/src/lib/store/so-store.json.' }] };
  return [sanPham, dayChuyen, nhomConcept(concept.filter((c) => c.store_ma === st.ma)), social, ...nhomSx(st.ma), ...st.nhom].map(soNhomTay);
}

/** góp ý #2083 (anh 07/12: "phải làm ở cả mọi nơi"): MỌI khối đều có bảng số riêng. Khối máy gom đã tự ghi `so`; khối sổ tay (so-store.json)
 *  và mục lẻ chưa có `so` thì máy rút cột từ chính dữ liệu mục — không bắt ai chép số tay. */
const chuDem = (s?: string) => (s ? s.trim().split(/\s+/).filter(Boolean).length : null);
const dang = (m: MucStore) => (m.mau?.length ? 'bảng màu' : m.anh ? ((m.anh.split('?')[0] ?? '').split('.').pop() ?? '').toUpperCase() || 'ảnh' : m.chu ? 'chữ' : null);
const tachPhu = (phu?: string) => {
  const o: Record<string, string | null> = { 'Trạng thái': null, 'Ngày': null, 'Giá': null, 'Tài khoản': null }; const con: string[] = [];
  for (const p of (phu ?? '').split(' · ').map((x) => x.trim()).filter(Boolean)) {
    const ngay = p.match(/\b\d{1,2}\/\d{1,2}\b/);
    if (/^([$€£]\s?\d|\d[\d.,]*\s?[$€£])/.test(p)) o['Giá'] = p;
    else if (/\b(tk|vault)\b.*#\d+/.test(p)) o['Tài khoản'] = p;
    else if (!o['Trạng thái'] && con.length === 0) { o['Trạng thái'] = ngay ? p.replace(ngay[0], '').trim() : p; if (ngay) o['Ngày'] = ngay[0]; }
    else con.push(p);
  }
  return { so: o, phu: con.join(' · ') || undefined };
};
export function soMucTay(ma: string, m: MucStore): MucStore {
  if (m.so) return m;
  if (ma === 'noi-dang') { const t = tachPhu(m.phu); return { ...m, phu: t.phu, so: t.so }; }
  if (ma === 'social') { const [nen] = m.ten.split(' · '); return { ...m, phu: undefined, so: { 'Nền': nen ?? null, 'Tài khoản': m.phu ?? null } }; }
  if (ma === 'quy-trinh') return { ...m, phu: undefined, so: { 'Ai làm': m.phu ?? null, 'Số chữ': chuDem(m.chu) } };
  if (ma === 'nhan-dien') return { ...m, so: { 'Dạng': dang(m), 'Số màu': m.mau?.length ?? null, 'Nền riêng': m.nen ?? null } };
  if (ma === 'mau-sx') return { ...m, so: { 'Dạng': dang(m), 'Link bán': m.link ? 'có' : null, 'Số chữ': chuDem(m.chu) } };
  return { ...m, so: { 'Dạng': dang(m), 'Số chữ': chuDem(m.chu) } };
}
/** khối máy gom đã có cột thì giữ nguyên (mục lẻ để trống ô), không trộn thêm cột rút */
const soNhomTay = (n: NhomStore): NhomStore => (n.muc.some((m) => m.so) ? n : { ...n, muc: n.muc.map((m) => soMucTay(n.ma, m)) });
