// KÊNH SẢN PHẨM — phần TÍNH (thuần, client import được; tự kiểm: tsx kenh-sp-tinh.test.mts). Đọc DB ở kenh-sp.ts.
import { pkCua } from '../ho-nen';
// Kênh nội dung coi là SẢN PHẨM (xv_may.la_san_pham — anh 02/11/2026, kênh Yesterday's News Tonight): số đo hằng ngày ở kenh_so_ngay
// (kenh youtube, san_pham 'may:<mã>', hien = lượt xem cộng dồn, so_muc = video đã đăng, chi_tiet.nguoi_dk) do may-dung.mts --so-kenh ghi.
// 7 ngày = bản ghi mới nhất − bản ghi gần nhất có ngày ≤ hôm nay − 7; chưa có mốc đó = null ("–", chưa đo ≠ 0).

export type SoNgayKenh = { ngay: string; xem: number; daDang: number; nguoiDk: number | null };
export type VideoKenh = { slug: string; ten: string; /** ngày làm xong (bản xuất, không có thì ngày nạp) */ ngayLam: string | null; trangThai: 'chua_xuat' | 'cho_cham' | 'duyet' | 'sua_lai' | 'da_dang' | 'da_thay'; ngayDang: string | null; url: string | null; xem: number | null; giay: number | null;
  /** BẢN XUẤT trên R2 (xv_may_video.video_url) — ngăn video phát thẳng tệp này khi tập chưa lên YouTube (DUYỆT chờ đăng vẫn xem được) */ tep?: string | null;
  /** mã playlist của tập (xv_may_video.dang.playlist — lam-tap ghi lúc nạp; G1) — null = tập cũ chưa chia playlist */ playlist?: string | null;
  /** SỬA LẠI đang ở giai đoạn nào (góp ý #1584) — chỉ có khi trangThai = 'sua_lai' (suaLaiGiaiDoan) */ suaLai?: SuaLai | null;
  /** khổ video (khoVideo) — dọc 9:16 / ngang 16:9, hiện thành icon khung ở dòng bài (góp ý #1937) */ kho?: 'doc' | 'ngang'; /** Short cắt từ video ngang (dang.remix.tu_dai): tên video gốc */ catTu?: string | null;
  /** mẫu + ý tưởng trong sổ kênh (xv_may_video.dang.mau / y_tuong — lam-tap ghi lúc nạp) — null = kênh chưa có sổ / tập cũ */ mau?: string | null; yTuong?: string | null
  /** kênh social: các nơi đăng bài này đã lên (xv_may_video.da_dang, bỏ bài hẹn giờ chưa tới) */ nen?: string[];
  /** kênh social: DẠNG BÀI (mẫu nội dung) của bài — dang.dang_bai / de.kieu, bài cũ không ghi = so.dang_mac_dinh của kênh */ dangBai?: string | null };
export type KenhSp = {
  ma: string; ten: string; chay: boolean; kenhUrl: string | null;
  tap: number; choDang: number; daDang: number; daDangNen?: Record<string, number>;
  /** nguoiDk = TỔNG người theo dõi mọi nền đọc được (YouTube + Page Facebook + X) · theoDoi = từng nền (may-dung --so-kenh, 17/12/2026) */
  theoDoi?: Record<string, number> | null;
  xem: number | null; xem7: number | null; nguoiDk: number | null; nguoiDk7: number | null; ngaySo: string | null; dangCuoi: string | null; dangNen?: Record<string, string>; nenChinh?: string | null;
  /** sức khoẻ kênh — cột Tình trạng (tinhTrangKenh) */
  tinhTrang?: TinhTrang;
  /** phim Studio quản lý kênh (xv_phim.kinh_thanh.may = mã máy) · ảnh đại diện kênh (trang YouTube, may-dung --so-kenh) */
  phimId: number | null; anh: string | null;
  /** video của kênh (cây dưới dòng kênh): trạng thái theo chặng — chưa xuất → chờ chấm → DUYỆT / SỬA LẠI (Phòng Nội dung) → đã đăng */
  videos: VideoKenh[];
  /** KẾ HOẠCH kênh (anh 02/11/2026: "show plan cụ thể — lịch đăng bài, bài đã sx, đang sx"): lịch làm tập (kenh.json lich_tap + gio_tap), tập đang làm
   *  (xv_may.nguon.dang_lam_ds — mỗi tập một dấu, nhiều tập chạy song song được; chay-kenh / lam-tap ghi qua box3.mjs › dauDangLam), lịch đăng dự kiến của máy đăng (xv_lich_du_kien) */
  ke: { lichTap: string | null; tapKe: string[]; dangLam: DangLam[]; lichDang: { ngay: string; gio: string | null; nen: string; tieuDe: string; /** tập máy sẽ đăng (xv_lich_du_kien.slug) — cột Đăng của dòng video chờ đăng hiện mờ ngày này */ slug?: string | null }[];
    /** giờ VN sớm nhất máy đăng được đăng bài của kênh (xv_may.dang[].gio_tu) */ gioDang: string | null;
    /** tập đang dở chưa nạp máy đăng (xv_may.nguon.tap_cho — chay-kenh.mjs ghi mỗi lượt) */ tapCho?: TapCho[] };
  /** PLAYLIST THẬT của kênh (kenh.json › playlist — máy làm tập chạy theo đây; G1 tầng playlist chung): lịch + số từng playlist. [] = kênh chưa chia playlist */
  playlist?: PlaylistKenh[];
  /** SỔ KÊNH (apps/xuong-video/scripts/lich-su/so-kenh.json theo mã máy — anh 04/11/2026 "cần có nơi tổ chức để sau này lên video mới ko bị chệch hướng"):
   *  định vị + luật + mẫu đã duyệt + hàng chờ ý tưởng + playlist kế hoạch + lộ trình G0…Gn; null = kênh chưa khai sổ */
  so?: SoKenh | null;
  /** ý tưởng tự sinh 60 ngày tới từ nguồn của sổ (so.nguon_y_tuong — vd lịch trời) — hiện trong 💡 Hàng chờ */
  yTuongTuSinh?: YTuong[];
  /** sổ người nổi tiếng của kênh (so.nguoi_tep) — khối 👤 */
  nguoi?: { ds: NguoiLaSo[]; dungNha: string[] } | null;
  /** social trỏ về kênh (bài short dẫn link kênh) — tab Tài sản gắn theo khung ?ky= */
  social?: import('./social-tro-ve-tinh').TroVe | null;
  /** KÊNH SOCIAL (máy không phải la_san_pham, có mục loai 'social' trong so-kenh.json): nơi đăng + trang đích của máy */
  nen?: NenKenh[]; siteDich?: string | null;
  /** 🌱 SEEDING (anh 28/11/2026): kênh mục tiêu + bình luận máy đã đặt dưới video top của họ; subMoi = người đăng ký tăng từ ngày bình luận đầu */
  seeding?: { kenh: SeedKenh[]; subMoi: number | null } | null;
  /** tiền từng nguồn trong KY_TIEN ngày (khoá = nguon_tien[].ma; null = nguồn chưa có máy đọc số) + tổng (null = không nguồn nào đo được) — trang tính từ sổ doanh thu */
  tien?: { tong: number | null; nguon: Record<string, { usd: number; don: number } | null> } | null;
  /** tên + nhóm của dạng bài (kho scripts/ke-hoach-goc/dang-bai.json, server tra sẵn) — khối 🧩 Mẫu nội dung */ dangTen?: Record<string, { ten: string; nhom: string }>;
};

/** tập đang dở chưa nạp máy đăng (xv_may.nguon.tap_cho) */
export type TapCho = { id: string; chu_de: string | null; cau: number; lan: number; loi: string | null; tho: string | null; /** 3 lần kẹt → máy bỏ, lượt kế làm đề khác (05/11/2026) */ bo?: boolean };
/** một tập đang trong lò (xv_may.nguon.dang_lam_ds[<tập>] — chay-kenh ghi lúc bắt đầu, lam-tap ghi từng bước; hỏng thì giữ kèm loi) */
/** DEMO MẪU (demo-mau.sh → lam-tap --demo, mã <máy>-demo-<playlist>): không lên kênh, KHÔNG tính vào lịch / đang sản xuất của kênh (anh 05/11/2026) — khối riêng 🧪 */
export const laDemo = (d: { id: string }) => /-demo-/.test(d.id);
export type DangLam = { id: string; luc: string; buoc?: string; so?: number; tong?: number; buoc_luc?: string; loi?: string | null; chi_tiet?: string | null; /** tên tập (tiêu đề / chủ đề) */ ten?: string | null };

const lui = (ymd: string, n: number) => new Date(Date.parse(`${ymd}T00:00:00Z`) - n * 86_400_000).toISOString().slice(0, 10);

/** Số mới nhất + chênh 7 ngày từ các bản ghi ngày của một kênh. */
export function tinhSoKenh(ds: SoNgayKenh[], hom: string): Pick<KenhSp, 'xem' | 'xem7' | 'nguoiDk' | 'nguoiDk7' | 'ngaySo'> {
  const xep = [...ds].sort((a, b) => b.ngay.localeCompare(a.ngay)), moi = xep[0];
  if (!moi) return { xem: null, xem7: null, nguoiDk: null, nguoiDk7: null, ngaySo: null };
  const cu = xep.find((d) => d.ngay <= lui(hom, 7));
  return {
    xem: moi.xem, xem7: cu ? moi.xem - cu.xem : null,
    nguoiDk: moi.nguoiDk, nguoiDk7: cu && cu.nguoiDk != null && moi.nguoiDk != null ? moi.nguoiDk - cu.nguoiDk : null,
    ngaySo: moi.ngay,
  };
}

/** Chặng của một video kênh — đã đăng thắng mọi thứ; chưa có bản xuất = chưa xuất; có bản xuất mà Phòng Nội dung chưa chấm = chờ chấm. */
/** Khổ video theo slug (góp ý #1937). Đo 28/11/2026: máy shorts xuất 1080×1920; kênh làm CẶP (trận bóng orbiball) thì bản `<slug>-reel` là dọc,
 *  bản gốc có anh em `-reel` là ngang 16:9. Thuần. */
/** kich = kích thước THẬT của tệp (cham.kich — Phòng Nội dung đo bằng ffprobe) thắng mọi suy đoán: 11/12/2026 cả kênh Mabel & Tup 1280×720 hiện icon dọc
 *  vì không có bản `-reel`. Chưa đo (chưa chấm) mới đoán theo tên. */
export const khoVideo = (slug: string, cacSlug: string[], kich?: { rong?: number | null; cao?: number | null } | null): 'doc' | 'ngang' =>
  kich?.rong && kich?.cao ? (kich.rong > kich.cao ? 'ngang' : 'doc') : slug.endsWith('-reel') ? 'doc' : cacSlug.includes(`${slug}-reel`) ? 'ngang' : 'doc';
/** da_thay = bản đã đăng rồi bị ẩn (Private) và thay bằng bản khác (da_dang.<nền>.thay_bang) — không còn tính là đã đăng. */
export const changVideo = (v: { daDang: boolean; xuat: boolean; cham: string | null; thay?: boolean }): VideoKenh['trangThai'] =>
  v.daDang ? 'da_dang' : v.thay ? 'da_thay' : !v.xuat ? 'chua_xuat' : v.cham === 'DUYET' ? 'duyet' : v.cham === 'SUA_LAI' ? 'sua_lai' : 'cho_cham';

/** GIAI ĐOẠN của tập SỬA LẠI (góp ý #1584 "Sửa đang ở giai đoạn nào?") — theo đúng luật máy kênh apps/xuong-video/scripts/lich-su/chay-kenh.mjs:
 *  tập demo (-demo-) không lên kênh → không máy nào sửa · chỉ bị chặn vì hook → lượt làm tập kế tự đổi hook (tối đa 5 lần) · lỗi khác → lượt kế làm lại tập (3 lần kẹt thì bỏ, làm đề khác). Thuần. */
export type SuaLai = { ngan: string; chiTiet: string };
export function suaLaiGiaiDoan(slug: string, chan: string[] | null, luc: string | null): SuaLai {
  const ly = (chan ?? []).map(String), khi = luc ? new Date(luc).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' }) : null;
  const [ngan, buoc] = /-demo-/.test(slug) ? ['demo · không sửa', 'tập DEMO mẫu, không lên kênh — không máy nào sửa, đứng yên']
    : ly.length && ly.every((x) => /hook|gạch ngang dài/i.test(x)) ? ['chờ máy đổi hook', 'lượt làm tập kế của máy kênh tự đổi hook + tiêu đề rồi nạp lại chờ chấm (tối đa 5 lần)']
    : ['chờ máy làm lại', 'lượt làm tập kế của máy kênh làm lại tập rồi nạp chờ chấm (3 lần vẫn kẹt thì bỏ, làm đề khác)'];
  return { ngan, chiTiet: [`Phòng Nội dung chấm SỬA LẠI${khi ? ` lúc ${khi}` : ''}`, ...(ly.length ? [`lý do: ${ly.join(' · ')}`] : []), `giai đoạn: ${buoc}`].join('\n') };
}

const THU = ['', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy', 'Chủ nhật'];
/** Lịch làm tập: thứ (1 = Thứ Hai … 7 = Chủ nhật) + giờ VN → chữ lịch + n lượt kế từ hôm nay (YYYY-MM-DD), hôm nay còn giờ thì tính. Thuần. */
export function lichSanXuat(thu: number[], gio: string | null, hom: string, gioNay: string, n = 3): { chu: string | null; ke: string[] } {
  if (!thu.length) return { chu: null, ke: [] };
  const ke: string[] = [];
  for (let i = 0; ke.length < n && i < 21; i++) { const d = new Date(Date.parse(`${hom}T00:00:00Z`) + i * 86_400_000), t = d.getUTCDay() || 7, ymd = d.toISOString().slice(0, 10);
    if (thu.includes(t) && !(i === 0 && gio && gioNay >= gio)) ke.push(`${ymd} ${gio ?? ''}`.trim()); }
  return { chu: `${thu.map((t) => THU[t]).join(' · ')}${gio ? ` · ${gio}` : ''}`, ke };
}

/** LỊCH KẾ HOẠCH của kênh (anh 02/11/2026: "show calendar + số video, hover ra chi tiết"): mỗi ngày gộp theo loại → một ô số + danh sách chi tiết. Thuần. */
export type OLich = { ngay: string; loai: 'sx' | 'lam' | 'hen' | 'dang'; so: number; chiTiet: string[] };
export function lichKenh(k: Pick<KenhSp, 'videos' | 'ke'>): OLich[] {
  const m = new Map<string, OLich>(), them = (ngay: string | null | undefined, loai: OLich['loai'], chu: string) => { if (!ngay) return; const key = `${ngay}|${loai}`;
    const o = m.get(key) ?? { ngay, loai, so: 0, chiTiet: [] }; o.so++; o.chiTiet.push(chu); m.set(key, o); };
  for (const t of k.ke.tapKe) them(t.slice(0, 10), 'sx', `lượt làm tập tự động ${t.slice(11)}`);
  for (const d of k.ke.dangLam) if (!laDemo(d)) them(d.luc.slice(0, 10), 'sx', `đang làm ${d.id}`);
  for (const v of k.videos) { them(v.ngayLam, 'lam', v.ten); if (v.trangThai === 'da_dang') them(v.ngayDang, 'dang', v.ten); }
  for (const l of k.ke.lichDang) them(l.ngay, 'hen', `${l.gio ?? ''} ${l.nen} · ${l.tieuDe}`.trim());
  return [...m.values()].sort((a, b) => a.ngay.localeCompare(b.ngay));
}

/** CÂY KẾ HOẠCH của kênh (anh 02/11/2026: "nhìn được realtime quá trình sx, lên lịch ở đây"): khối ▶ Đang sản xuất (tập trong lò, bước k/n, từ giờ nào)
 *  + khối 🗓 Lịch (lượt làm tập kế). Thuần — component chỉ vẽ. Giờ hiện theo giờ VN. */
export type DongKe = { id: string; nhom?: boolean; chu: string; phu?: string; mau?: string;
  /** ICON ĐẦU DÒNG tách khỏi chữ (góp ý #2062 "bố cục lại cho đỡ bừa"): vẽ trong ô rộng cố định để tên mọi dòng cùng một mép trái */ ic?: string;
  /** PHẢN HỒI (góp ý #2063 "nếu chờ thì phải có chỗ để tao tương tác"): dòng đang chờ anh → nút 💬 mở hòm góp ý kèm ngữ cảnh này */ phanHoi?: string;
  /** MỌI LINK RA NGĂN (anh 04/11/2026 "mọi link đều phải ra drawer"): nút trên dòng mở ngăn loại / mã — không có url mở tab ngoài */ ngan?: { loai: 'mau' | 'mo_dau' | 'nguoi' | 'playlist'; id: string }; nganChu?: string;
  /** ĐỒNG HỒ của tập đang sản xuất (anh 05/11/2026: "đồng hồ nằm ở dòng của video đang sx"): bước so / tong, hỏng thì đỏ */ dongHo?: { so: number; tong: number; loi: boolean };
  /** ô số thẳng cột (bảng thống kê mẫu) + tên cột ở dòng nhóm; oTen = tên cột cho tooltip dòng mục (thiếu = COT_MAU) */ o?: (number | null)[]; oTieuDe?: string[]; oTen?: string[];
  /** khoá nền tảng (platform_key) → icon nền đầu dòng (khối 📡 Nền đăng) */ icon?: string;
  /** trang kênh thật trên nền (góp ý #1938): icon + tên dòng thành link mở tab mới */ ra?: string;
  /** TƯƠNG TÁC (anh 29/11/2026 "bấm vào các con số thì show tiếp bên dưới ds 5 tương tác link gần nhất có phân trang"): bấm ô số → bung danh sách này ngay dưới dòng, 5 / trang */ tt?: TuongTac[];
  /** XEM TRƯỚC (góp ý #1596 "mẫu thì cần có preview"): slug một bài mẫu của dòng → nút ▶ mở ngăn video */ xemTruoc?: string };
const gioVn = (iso: string) => new Date(iso).toLocaleTimeString('en-GB', { timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', minute: '2-digit' });
const thuNgay = (ymd: string) => `${THU[new Date(`${ymd}T00:00:00Z`).getUTCDay() || 7]} ${ymd.slice(8, 10)}/${ymd.slice(5, 7)}`;
/** góp ý #1993: tập đứng > 3 giờ là tiến trình đã chết (bước dài nhất ~15 phút) → ghi thẳng "đã chết" + thời gian đọc được (ngày/giờ) thay vì "14187 phút" */
const lauBao = (p: number) => p >= 1440 ? `${Math.floor(p / 1440)} ngày ${Math.floor((p % 1440) / 60)} giờ` : `${Math.floor(p / 60)} giờ ${p % 60} phút`;
export function cayKeHoach(k: Pick<KenhSp, 'videos' | 'ke'>, bayGio = Date.now()): DongKe[] {
  const ra: DongKe[] = [], ds = k.ke.dangLam.filter((d) => !laDemo(d)), demo = k.ke.dangLam.filter(laDemo);
  // ▶ Đang sản xuất: một dòng / tập (đồng hồ bước ở đầu dòng, tên tập là chữ chính, bước + phút + chi tiết + mã ở phần phụ) — N tập song song là N dòng
  // một bước đứng > 30 phút (bước dài nhất ~10–15 phút) = nghi treo → đỏ ngay, không đợi trần giờ của lam-tap
  const dong = (d: DangLam): DongKe => {
    const phut = Math.max(0, Math.round((bayGio - Date.parse(d.buoc_luc ?? d.luc)) / 60_000)), dung = !d.loi && phut > 30;
    return { id: `sx/${d.id}`, chu: d.ten ?? d.id, mau: d.loi || dung ? 'var(--bad)' : 'var(--warn)', dongHo: { so: d.so ?? 0, tong: d.tong ?? 8, loi: !!d.loi || dung },
      phu: [d.loi ? `✗ ${d.loi}` : d.buoc ? `bước ${d.so}/${d.tong} · ${d.buoc} · ${phut > 180 && !d.loi ? `☠ ĐÃ CHẾT · đứng ${lauBao(phut)} · chưa ai sửa (máy chưa tự dọn tập chết)` : dung ? `⚠ đứng ${phut} phút` : `${phut} phút`}` : 'đang khởi động', d.chi_tiet, d.id].filter(Boolean).join(' · ') };
  }, dongSx = ds.map(dong);
  // tập đang dở (chưa nạp máy đăng, không phải tập đang chạy): hiện để không "biến mất" giữa hai lượt
  const cho = (k.ke.tapCho ?? []).filter((t) => !laDemo(t) && !k.ke.dangLam.some((d) => d.id === t.id));   // tập demo dở không phải tập của lịch
  if (ds.length || cho.length) {
    const som = ds.reduce<string | null>((m, d) => (!m || d.luc < m ? d.luc : m), null);
    ra.push({ id: 'sx', nhom: true, chu: `▶ Đang sản xuất${ds.length > 1 ? ` (${ds.length})` : ''}`,
      phu: som ? `${ds.length} tập · sớm nhất bắt đầu ${gioVn(som)} · ${Math.max(0, Math.round((bayGio - Date.parse(som)) / 60_000))} phút` : 'không có tập nào đang chạy · việc nền chạy lại mỗi giờ' }, ...dongSx);
    for (const t of cho) ra.push(t.bo ? { id: `cho/${t.id}`, chu: `✖ ${t.chu_de ?? t.id}`, mau: 'var(--fg-4)', phu: `bỏ sau 3 lần tự làm lại kẹt · máy tự làm đề khác ở lượt lịch kế · ${t.id}` }
      : { id: `cho/${t.id}`, chu: `⏸ ${t.chu_de ?? t.id}`, mau: t.lan >= 3 ? 'var(--bad)' : 'var(--fg-2)',
      phu: [t.lan ? `đã tự làm lại ${t.lan}/3` : 'chờ lượt giờ sau', t.tho ? '🔧 đã giao Mạnh sửa' : null, t.loi ? `lỗi: ${t.loi}` : null, t.id].filter(Boolean).join(' · ') }); }
  if (demo.length) ra.push({ id: 'demo', nhom: true, chu: `🧪 Demo mẫu đang làm (${demo.length})`, phu: 'video demo cho anh duyệt mẫu mới — không lên kênh, không tính vào lịch' }, ...demo.map((d) => ({ ...dong(d), id: `demo/${d.id}` })));
  const lich: DongKe[] = [];
  // video đã làm (chờ chấm / DUYỆT / sửa lại) chỉ hiện ở khối 🎬 Đã làm, không lặp ở đây (card #1536); ngày hẹn đăng xem ở lịch nhỏ
  for (const t of k.ke.tapKe) lich.push({ id: `l/sx/${t}`, chu: '🛠 làm tập mới', phu: `${thuNgay(t.slice(0, 10))} ${t.slice(11)}`.trim() });
  if (lich.length) ra.push({ id: 'lich', nhom: true, chu: '🗓 Lịch', phu: k.ke.lichTap ? `làm tập ${k.ke.lichTap} · đăng từ ${k.ke.gioDang ?? '19:00'} giờ VN` : undefined }, ...lich);
  return ra;
}

/** LỘ TRÌNH KÊNH (so-kenh.json › giai_doan, chung mọi kênh studio): các giai đoạn G0…Gn, mỗi giai đoạn một trạng thái. Giai đoạn đang đứng = cái đầu tiên chưa xong. */
export type TrangThaiGd = 'cho_anh' | 'dang' | 'chua' | 'xong';
export type GiaiDoan = { ma: string; ten: string; viec: string; anh: string; trang_thai: TrangThaiGd };
/** PLAYLIST theo kế hoạch (so-kenh.json › playlist; G1 chuyển sang kenh.json khi máy làm tập theo playlist). */
export type TrangThaiPl = 'de_xuat' | 'chot' | 'mo' | 'sau' | 'tam_dung';
export type PlaylistKh = { ma: string; ten: string; tien_to?: string; noi_dung?: string; ho_hinh?: string; ngay?: string; trang_dich?: string; mo_dau?: boolean; trang_thai: TrangThaiPl; khi?: string;
  /** PLAYLIST = SERIES dùng nhiều MẪU (khuôn video) — anh 05/11/2026 */ mau?: string[]; goc_spy?: { id: number; loai: string; ten: string }[]; mo_ta?: string; /** video ví dụ của series theo từng mẫu */ vi_du?: { mau: string; url: string }[];
  /** TẬP KẾ HOẠCH của playlist (anh 07/12/2026 "các tập chuẩn bị, plan… phải show hết vào đây"): mỗi tập một dòng con dưới playlist */ tap?: TapKh[] };
export type TapKh = { so: number; ten: string; trang_thai: string; canh?: string; ai?: string; url?: string };
/** MẪU đã duyệt (so-kenh.json › mau): mỗi tập kênh phải thuộc một mẫu (máy gác lich-su/kiem-so-kenh.mjs). */
export type MauKenh = { ma: string; ten: string; loai: 'short' | 'dai'; /** MẪU LÀ GÌ — cấu trúc + ví dụ cụ thể (anh 05/11/2026) */ mo_ta?: string; /** góc nhu cầu spy mẫu này phục vụ (goc.id của nhóm spy của máy) */ goc_spy?: { id: number; loai: string; ten: string }[]; /** khổ video — thiếu thì Short 9:16, dài 16:9 (kênh YNT dài cũng dọc 9:16) */ khung?: '9:16' | '16:9'; playlist?: string; nhip?: string; kho?: string; trang?: string; sinh?: string; demo?: string; tu_sinh?: string; /** mẫu mới chưa duyệt: chỉ làm demo, máy gác chặn tập thật */ cho_duyet?: boolean };
/** KHỔ VIDEO của mẫu — MỘT nơi tính (nhãn dòng mẫu, nhãn ngăn mẫu, khung phát demo cùng đọc): mau.khung, thiếu thì Short 9:16 / dài 16:9 (YNT dài vẫn dọc 9:16 — 05/11/2026 khung phát vẽ ngang theo loai) */
export const khungMau = (m: Pick<MauKenh, 'loai' | 'khung'>): '9:16' | '16:9' => m.khung ?? (m.loai === 'dai' ? '16:9' : '9:16');
/** TRANG HTML DỰNG SẴN của mẫu (góp ý #1997) → đường phát trong mos2 (/api/kenh/trang-mau/…), null = mẫu không dựng bằng trang.
 *  mau.trang là tệp .html thì dùng thẳng; không có thì suy từ lệnh máy sinh như lam.mjs: vat-ly/lam.mjs --luat tran → tran.html, còn lại vat-ly.html. */
export function trangMau(m: Pick<MauKenh, 'trang' | 'sinh'>): string | null {
  const t = m.trang?.trim();
  if (t && /^[\w./-]+\.html$/.test(t)) return `/api/kenh/trang-mau/${t.replace(/^.*vat-ly\//, '')}`;
  if (m.sinh?.includes('vat-ly/lam.mjs')) return `/api/kenh/trang-mau/${/--luat\s+tran\b/.test(m.sinh) ? 'tran.html' : 'vat-ly.html'}`;
  return null;
}
/** Ý TƯỞNG trong hàng chờ (so-kenh.json › hang_cho); trạng thái trong sổ bị tập thật đè (tập slug = mã ý tưởng: đã làm / đã đăng). */
export type TrangThaiY = 'chua' | 'san_sang' | 'demo' | 'da_lam' | 'da_dang';
export type YTuong = { ma: string; mau: string; chu_de: string; ngay?: string; trang_thai: TrangThaiY; /** ý tưởng máy tự sinh (so-kenh.json › nguon_y_tuong) — giờ UTC của sự kiện */ tu_sinh?: string; utc?: string };
export type SoKenh = { /** 'social' = máy social đã chuyển sang kiểu trình bày kênh (mos2 › tab Kênh nội dung) */ loai?: 'social';
  /** kênh social: dạng bài gốc của máy (mã trong dang-bai.json) — bài cũ không ghi dạng tính vào đây */ dang_mac_dinh?: string;
  /** NGUỒN TIỀN của kênh (anh 14/11/2026 "để có cột tiền phải thêm mục nguồn tiền"): mỗi nơi trả tiền một dòng — khối 💰 Nguồn tiền + cột Tiền 30 ngày */ nguon_tien?: NguonTien[]; ten?: string; plan?: string; muc_tieu?: string; cap_nhat?: string; playlist?: PlaylistKh[]; giai_doan: GiaiDoan[];
  dinh_vi?: { cho_ai?: string; dich?: string; cau_ket?: string; ngon_ngu?: string }; luat?: string[];
  /** LINK THAM KHẢO của kênh (anh 06/12/2026 "lưu vào kênh nội dung với link tham khảo cũng ở đó"): kênh mẫu, tham chiếu thị trường — mỗi link một dòng bấm được trong 📘 Sổ kênh */ tham_khao?: { ten: string; url: string }[]; mau?: MauKenh[]; hang_cho?: YTuong[]; mo_dau?: string;
  nguon_y_tuong?: { mau: string; tep: string; ngay_toi?: number; ghi?: string }[]; /** sổ người nổi tiếng (giờ sinh + hạng Rodden), đường dưới lich-su/ */ nguoi_tep?: string };
/** NGƯỜI NỔI TIẾNG trong sổ người (la-so/nguoi.json): giờ sinh + hạng Rodden; cung Mọc / nhà chỉ cho hạng trong rodden_dung_nha. */
export type NguoiLaSo = { slug: string; ten: string; sinh: { ngay: number; thang: number; nam: number; gio: number; phut: number; noi: string }; rodden: string; nguon?: string; ghi?: string; khong_dung?: string };
const GD: Record<TrangThaiGd, { ic: string; chu: string; mau: string }> = {
  xong: { ic: '✅', chu: 'xong', mau: 'var(--ok)' }, dang: { ic: '▶', chu: 'đang làm', mau: 'var(--warn)' },
  cho_anh: { ic: '⏸', chu: 'chờ anh', mau: 'var(--accent)' }, chua: { ic: '○', chu: 'chưa tới', mau: 'var(--fg-4)' },
};
/** Tóm một dòng cho dòng kênh: "🧭 G0 Chốt · chờ anh chốt" / "🧭 xong lộ trình". Thuần. */
export function tomLoTrinh(lt: SoKenh): { xong: number; tong: number; hienTai: GiaiDoan | null; chu: string; mau: string } {
  const ds = lt.giai_doan ?? [], xong = ds.filter((g) => g.trang_thai === 'xong').length, h = ds.find((g) => g.trang_thai !== 'xong') ?? null;
  if (!h) return { xong, tong: ds.length, hienTai: null, chu: '🧭 xong lộ trình', mau: 'var(--ok)' };
  const t = GD[h.trang_thai] ?? GD.chua;
  return { xong, tong: ds.length, hienTai: h, chu: `🧭 ${h.ma} ${h.ten} · ${h.trang_thai === 'cho_anh' ? (h.anh && h.anh !== 'không' ? `chờ anh ${h.anh}` : 'chờ anh') : t.chu}`, mau: t.mau };
}
/** Khối 🧭 Lộ trình trong cây kênh: dòng nhóm (x/n xong · đang ở đâu) + mỗi giai đoạn một dòng (trạng thái · việc · anh làm gì). Thuần. */
export function cayLoTrinh(lt: SoKenh): DongKe[] {
  const t = tomLoTrinh(lt), ngay = lt.cap_nhat ? ` · cập nhật ${lt.cap_nhat.slice(8, 10)}/${lt.cap_nhat.slice(5, 7)}` : '';
  return [{ id: 'lt', nhom: true, chu: `🧭 Lộ trình (${t.xong}/${t.tong} xong)`, phu: `${t.hienTai ? `đang ở ${t.hienTai.ma}` : 'đã tự vận hành'}${ngay}${lt.muc_tieu ? ` · đích: ${lt.muc_tieu}` : ''}` },
    ...(lt.giai_doan ?? []).map((g): DongKe => { const s = GD[g.trang_thai] ?? GD.chua;
      return { id: `lt/${g.ma}`, ic: s.ic, chu: `${g.ma} ${g.ten} · ${s.chu}`, mau: s.mau,
        phanHoi: g.trang_thai === 'cho_anh' ? `Lộ trình ${g.ma} ${g.ten} đang chờ anh${g.anh && g.anh !== 'không' ? ` (${g.anh})` : ''} — việc: ${g.viec}` : undefined, phu:`${g.viec}${g.anh && g.anh !== 'không' ? ` · anh: ${g.anh}` : ''}` }; })];
}

const PL: Record<TrangThaiPl, { ic: string; chu: string; mau: string }> = {
  mo: { ic: '▶', chu: 'đang mở', mau: 'var(--ok)' }, chot: { ic: '✔', chu: 'đã chốt', mau: 'var(--accent)' }, de_xuat: { ic: '📝', chu: 'đề xuất', mau: 'var(--accent)' },
  sau: { ic: '○', chu: 'mở sau', mau: 'var(--fg-4)' }, tam_dung: { ic: '⏸', chu: 'tạm dừng', mau: 'var(--warn)' },
};
/** Khối 📂 Playlist trong cây kênh: playlist theo kế hoạch, playlist mở đầu đứng trước. Thuần. */
export function cayPlaylist(lt: SoKenh): DongKe[] {
  const ds = [...(lt.playlist ?? [])].sort((a, b) => Number(!!b.mo_dau) - Number(!!a.mo_dau));
  if (!ds.length) return [];
  const tenMau = new Map((lt.mau ?? []).map((m) => [m.ma, m.ten]));
  const mo = ds.filter((p) => p.trang_thai === 'mo').length, dau = ds.filter((p) => p.mo_dau).length;
  return [{ id: 'pl', nhom: true, chu: `📂 Playlist (${ds.length})`, phu: `${mo} đang mở · ${dau} mở đầu${ds.some((p) => p.trang_thai === 'de_xuat') ? ' · đề xuất chờ G0 chốt' : ds.some((p) => p.trang_thai === 'chot') ? ' · đã chốt, mở trên YouTube ở G7' : ''}` },
    ...ds.map((p): DongKe => { const s = PL[p.trang_thai] ?? PL.sau;
      return { id: `pl/${p.ma}`, chu: `${s.ic} ${p.ten} · ${s.chu}${p.mo_dau ? ' · mở đầu' : p.khi ? ` · ${p.khi}` : ''}`, mau: s.mau,
        // playlist = SERIES theo góc truyền thông (spy) dùng nhiều mẫu — ghi mẫu + góc ngay trên dòng
        phu: [p.mo_ta ?? p.noi_dung, p.mau?.length && `mẫu: ${p.mau.map((x) => tenMau.get(x) ?? x).join(' + ')}`, p.goc_spy?.length && `góc spy: ${p.goc_spy.map((g) => g.ten).join(' · ')}`,
          p.ho_hinh && `hình ${p.ho_hinh}`, p.ngay && p.ngay !== '—' && `ngày ${p.ngay}`, p.trang_dich && `→ ${p.trang_dich}`, p.tien_to && `tiêu đề "${p.tien_to}"`].filter(Boolean).join(' · ') }; })
      .flatMap((d, i) => [d, ...(ds[i]?.tap ?? []).map((t): DongKe => ({ id: `${d.id}/t${t.so}`, chu: `\u2003↳ Tập ${t.so} · ${t.ten}`, ...(t.url ? { ra: t.url } : {}),
        mau: t.url ? 'var(--ok)' : 'var(--fg-2)', phu: [t.trang_thai, t.canh, t.ai].filter(Boolean).join(' · ') }))])];
}
/** Khối 📘 SỔ KÊNH: cho ai · đích · câu kết · từng luật. Thuần. */
export function caySoKenh(so: SoKenh): DongKe[] {
  const d = so.dinh_vi ?? {}, luat = so.luat ?? [], tk = so.tham_khao ?? [];
  if (!d.cho_ai && !luat.length && !tk.length) return [];
  return [{ id: 'so', nhom: true, chu: '📘 Sổ kênh', phu: `định vị + ${luat.length} luật${tk.length ? ` + ${tk.length} link tham khảo` : ''} · mọi tập phải theo` },
    ...[d.cho_ai && ['cho', `Cho ai: ${d.cho_ai}`], d.dich && ['dich', `Đích: ${d.dich}`], d.cau_ket && ['ket', `Câu kết bắt buộc: "${d.cau_ket}"`]].filter((x): x is string[] => !!x)
      .map(([id, chu]): DongKe => ({ id: `so/${id}`, chu: chu! })),
    ...luat.map((l, i): DongKe => ({ id: `so/l${i}`, chu: `Luật ${i + 1}: ${l}`, mau: 'var(--fg-2)' })),
    ...tk.map((t, i): DongKe => ({ id: `so/tk${i}`, chu: `🔗 Tham khảo: ${t.ten}`, ra: t.url }))];
}
/** SỐ THEO MẪU (anh 04/11/2026 "các mẫu này hãy có bảng thống kê số bài, video đã sx, đang plan"): ý tưởng (hàng chờ + tự sinh) theo trạng thái + tập thật
 *  (tập khai mau, hoặc khai y_tuong / slug trùng một ý tưởng của mẫu) đã làm / đã đăng / lượt xem. Thuần. */
export type SoMau = { keHoach: number; sanSang: number; demo: number; daLam: number; daDang: number; xem: number | null; videos: VideoKenh[]; yTuong: (YTuong & { tt: TrangThaiY })[] };
export function thongKeMau(so: SoKenh, videos: VideoKenh[], tuSinh: YTuong[] = []): Map<string, SoMau> {
  const ra = new Map<string, SoMau>((so.mau ?? []).map((m) => [m.ma, { keHoach: 0, sanSang: 0, demo: 0, daLam: 0, daDang: 0, xem: null, videos: [], yTuong: [] }]));
  const yt = [...(so.hang_cho ?? []), ...tuSinh], mauY = new Map(yt.map((y) => [y.ma, y.mau]));
  for (const y of yt) { const o = ra.get(y.mau); if (!o) continue; const tt = trangThaiY(y, videos); o.yTuong.push({ ...y, tt });
    if (tt === 'chua') o.keHoach++; else if (tt === 'san_sang') o.sanSang++; else if (tt === 'demo') o.demo++; }
  for (const v of videos) { const ma = v.mau ?? mauY.get(v.yTuong ?? '') ?? mauY.get(v.slug); const o = ma ? ra.get(ma) : null; if (!o) continue;
    o.videos.push(v); if (v.trangThai === 'da_dang') o.daDang++; else o.daLam++; if (v.xem != null) o.xem = (o.xem ?? 0) + v.xem; }
  return ra;
}
/** Bài & video của một mẫu cho bảng trong ngăn: tập thật + ý tưởng chưa thành tập, MỚI NHẤT trên cùng (ngày đăng → ngày làm → ngày sự kiện). Thuần. */
export type DongMau = { loai: 'video'; v: VideoKenh; ngay: string | null } | { loai: 'y'; y: YTuong & { tt: TrangThaiY }; ngay: string | null };
export function dongMau(s: SoMau): DongMau[] {
  const daCo = new Set(s.videos.flatMap((v) => [v.slug, v.yTuong ?? '']));
  return [...s.videos.map((v): DongMau => ({ loai: 'video', v, ngay: v.ngayDang ?? v.ngayLam ?? null })),
    ...s.yTuong.filter((y) => !daCo.has(y.ma)).map((y): DongMau => ({ loai: 'y', y, ngay: y.utc ?? y.ngay ?? null }))]
    .sort((a, b) => (b.ngay ?? '').localeCompare(a.ngay ?? ''));
}
/** Khối 🧩 MẪU ĐÃ DUYỆT: một dòng một mẫu (Short / dài · playlist · nhịp · kho ý tưởng) + link ▶ xem demo. Thuần. */
export const COT_MAU = ['Kế hoạch', 'Sẵn sàng', 'Demo', 'Đã làm', 'Đã đăng', 'Lượt xem'];
const oMau = (s?: SoMau): (number | null)[] => (s ? [s.keHoach, s.sanSang, s.demo, s.daLam, s.daDang, s.xem] : [0, 0, 0, 0, 0, null]);
export function cayMau(so: SoKenh, tk: Map<string, SoMau> = new Map()): DongKe[] {
  const ds = so.mau ?? []; if (!ds.length) return [];
  const pl = new Map((so.playlist ?? []).map((p) => [p.ma, p.ten])), n = (l: string) => ds.filter((m) => m.loai === l).length;
  const tong = COT_MAU.map((_, i) => { const xs = ds.map((m) => oMau(tk.get(m.ma))[i]); return xs.every((x) => x == null) ? null : xs.reduce<number>((a, x) => a + (x ?? 0), 0); });
  // CHỜ DUYỆT chỉ khi CÓ DEMO để xem (anh 05/11/2026: "chờ tao duyệt mà không có demo thì duyệt cái gì") — mẫu mới chưa có demo là "đang làm demo", việc của máy
  const cho = ds.filter((m) => m.cho_duyet && m.demo).length, lamDemo = ds.filter((m) => m.cho_duyet && !m.demo).length;
  return [{ id: 'mau', nhom: true, chu: `🧩 Mẫu (${ds.length - cho - lamDemo} đã duyệt${cho ? ` · ${cho} chờ duyệt` : ''}${lamDemo ? ` · ${lamDemo} đang làm demo` : ''})`, phu: `${n('short')} Short · ${n('dai')} dài · tập ngoài các mẫu đã duyệt không lên kênh · bấm tên mẫu: demo + danh sách bài, video`,
      ngan: so.mo_dau ? { loai: 'mo_dau', id: '' } : undefined, nganChu: so.mo_dau ? '▶ đoạn mở đầu' : undefined, o: tong, oTieuDe: COT_MAU },
    ...[...ds].sort((a, b) => Number(!!a.cho_duyet) - Number(!!b.cho_duyet)).map((m): DongKe => ({ id: `mau/${m.ma}`, ic: m.loai === 'dai' ? '🎞' : '📱', chu: `${m.ten}${m.cho_duyet ? (m.demo ? ' · ⏳ chờ anh duyệt' : ' · 🛠 máy đang làm demo') : ''}`,
      mau: m.cho_duyet ? (m.demo ? 'var(--warn)' : 'var(--fg-3)') : undefined, ngan: { loai: 'mau', id: m.ma }, nganChu: m.demo ? '▶ xem' : 'mở', o: oMau(tk.get(m.ma)),
      phu: [m.goc_spy?.length && `góc spy: ${m.goc_spy.map((g) => g.ten).join(' · ')}`, `${m.loai === 'dai' ? 'dài' : 'Short'} ${khungMau(m)}`, m.playlist ? `playlist ${pl.get(m.playlist) ?? m.playlist}` : (() => { const d = (so.playlist ?? []).filter((p) => p.mau?.includes(m.ma)); return d.length ? `dùng trong ${d.length} playlist: ${d.map((p) => p.ten).join(' · ')}` : null; })(), m.nhip, m.kho && `kho ${m.kho}`, m.tu_sinh && 'máy tự sinh ý tưởng'].filter(Boolean).join(' · ') }))];
}
export const YT: Record<TrangThaiY, { ic: string; chu: string; mau: string; thu: number }> = {
  san_sang: { ic: '⏳', chu: 'sẵn sàng', mau: 'var(--warn)', thu: 0 }, chua: { ic: '○', chu: 'chưa làm', mau: 'var(--fg-2)', thu: 1 }, demo: { ic: '🎬', chu: 'đã có demo', mau: 'var(--accent)', thu: 2 },
  da_lam: { ic: '✔', chu: 'đã làm', mau: 'var(--ok)', thu: 3 }, da_dang: { ic: '✅', chu: 'đã đăng', mau: 'var(--ok)', thu: 4 },
};
/** Trạng thái thật của ý tưởng: tập kênh có slug = mã ý tưởng thì đè trạng thái trong sổ (đã đăng > đã làm). Thuần. */
export function trangThaiY(y: YTuong, videos: Pick<VideoKenh, 'slug' | 'trangThai' | 'yTuong'>[]): TrangThaiY {
  const v = videos.filter((x) => x.slug === y.ma || x.yTuong === y.ma);
  return v.some((x) => x.trangThai === 'da_dang') ? 'da_dang' : v.length ? 'da_lam' : y.trang_thai;
}
/** Ý TƯỞNG TỰ SINH từ một nguồn (vd lịch trời): sự kiện trong [hom, hom + ngay_toi] ngày, bỏ mã đã có trong hàng chờ tay. Thuần. */
export function yTuongTuSinh(so: SoKenh, nguon: Record<string, { ma: string; chu: string; utc?: string }[]>, hom: string): YTuong[] {
  const co = new Set((so.hang_cho ?? []).map((y) => y.ma)), ra: YTuong[] = [], t0 = Date.parse(`${hom}T00:00:00Z`);
  for (const n of so.nguon_y_tuong ?? []) for (const s of nguon[n.tep] ?? []) {
    // ý tưởng không gắn ngày (kho máy viết Astrolas: y-tuong/<kênh>-<mẫu>.json) luôn hiện; có ngày thì trong khoảng ngay_toi
    const t = s.utc ? Date.parse(s.utc) : null; if (co.has(s.ma) || (t != null && (t < t0 || t > t0 + (n.ngay_toi ?? 60) * 86400e3))) continue;
    ra.push({ ma: s.ma, mau: n.mau, chu_de: s.chu, ...(s.utc ? { ngay: s.utc.slice(0, 10), utc: s.utc } : {}), trang_thai: 'chua', tu_sinh: n.tep }); }
  return ra;
}
const gioVnUtc = (iso: string) => { const d = new Date(Date.parse(iso) + 7 * 3600e3); return `${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')} ${String(d.getUTCDate()).padStart(2, '0')}/${String(d.getUTCMonth() + 1).padStart(2, '0')}/${d.getUTCFullYear()} giờ VN`; };
/** Khối 👤 LÁ SỐ NGƯỜI NỔI TIẾNG: AA dùng đủ (cung Mọc, nhà, Profection) lên trước; A / B / DD ghi rõ không dùng nhà; bị đánh dấu thì đỏ + lý do. Thuần. */
export function cayNguoi(ds: NguoiLaSo[], dungNha: string[]): DongKe[] {
  if (!ds.length) return [];
  const hang = (n: NguoiLaSo) => (n.khong_dung ? 2 : dungNha.includes(n.rodden) ? 0 : 1), xep = [...ds].sort((a, b) => hang(a) - hang(b) || a.ten.localeCompare(b.ten));
  const dung = ds.filter((n) => hang(n) === 0).length, p2 = (x: number) => String(x).padStart(2, '0');
  return [{ id: 'ng', nhom: true, chu: `👤 Lá số người nổi tiếng (${ds.length})`, phu: `${dung} dùng được cung Mọc / nhà (hạng ${dungNha.join('/')}) · giờ sinh đọc trên Astrotheme (bản Astro-Databank) · không dùng giờ của trang /c/` },
    ...xep.map((n): DongKe => { const h = hang(n), s = n.sinh;
      return { id: `ng/${n.slug}`, ic: ['✅', '⚠', '✗'][h], chu: `${n.rodden} · ${n.ten}`, mau: ['var(--ok)', 'var(--warn)', 'var(--bad)'][h], ngan: { loai: 'nguoi', id: n.slug }, nganChu: 'chi tiết',
        phu: [`${p2(s.ngay)}/${p2(s.thang)}/${s.nam} ${p2(s.gio)}:${p2(s.phut)} · ${s.noi}`, h === 2 ? `không dùng: ${n.khong_dung}` : h === 1 ? 'không dùng cung Mọc / nhà' : 'dùng đủ', n.ghi].filter(Boolean).join(' · ') }; })];
}
/** Khối 💡 HÀNG CHỜ Ý TƯỞNG: sẵn sàng → chưa làm (theo ngày) → đã có demo → đã làm → đã đăng. Thuần. */
export function cayHangCho(so: SoKenh, videos: Pick<VideoKenh, 'slug' | 'trangThai'>[], tuSinh: YTuong[] = []): DongKe[] {
  const ds = [...(so.hang_cho ?? []), ...tuSinh].map((y) => ({ y, t: trangThaiY(y, videos) })); if (!ds.length) return [];
  const mau = new Map((so.mau ?? []).map((m) => [m.ma, m.ten])), dem = (t: TrangThaiY) => ds.filter((x) => x.t === t).length;
  ds.sort((a, b) => YT[a.t].thu - YT[b.t].thu || (a.y.ngay ?? '9').localeCompare(b.y.ngay ?? '9'));
  const nTu = tuSinh.length;
  return [{ id: 'hc', nhom: true, chu: `💡 Hàng chờ ý tưởng (${ds.length})`, phu: `${dem('san_sang')} sẵn sàng · ${dem('chua')} chưa làm${nTu ? ` (${nTu} tự sinh)` : ''} · ${dem('demo')} có demo · ${dem('da_dang')} đã đăng · máy lấy chủ đề kế từ đây` },
    ...ds.map(({ y, t }): DongKe => ({ id: `hc/${y.ma}`, chu: `${YT[t].ic} ${y.chu_de}`, mau: YT[t].mau,
      phu: [mau.get(y.mau) ?? y.mau, y.utc ? gioVnUtc(y.utc) : y.ngay && `${y.ngay.slice(8, 10)}/${y.ngay.slice(5, 7)}/${y.ngay.slice(0, 4)}`, YT[t].chu,
        y.tu_sinh && `tự sinh · ${y.tu_sinh === 'lich-troi.json' ? 'lịch trời' : y.tu_sinh}`].filter(Boolean).join(' · ') }))];
}
/** ĐÓNG / MỞ từng khối trong cây (anh 02/11/2026 "các phần bên trong đều phải cho đóng mở tuỳ ý"): dòng nhóm luôn giữ, con của nhóm đang gập thì bỏ.
 *  khoaNhom(r) = khoá nhóm nếu r là dòng nhóm, null nếu là dòng con (thuộc nhóm đứng trước gần nhất). Thuần. */
export function locGap<T>(rows: T[], khoaNhom: (r: T) => string | null, gap: ReadonlySet<string>): T[] {
  let dangGap = false;
  return rows.filter((r) => { const k = khoaNhom(r); if (k != null) { dangGap = gap.has(k); return true; } return !dangGap; });
}

/** PHÂN TRANG TỪNG KHỐI trong cây (anh 10/11/2026: "Hàng chờ ý tưởng (408) … phải có phân trang chứ ko đc show full"): khối có hơn `co` dòng con
 *  chỉ hiện trang đang chọn (trang(k), đếm từ 0, tự kẹp vào khoảng) + một dòng thanh trang `taoTrang` ngay sau trang đó. Chạy SAU locGap (khối gập thì không có con). Thuần. */
export function phanTrangNhom<T>(rows: T[], khoaNhom: (r: T) => string | null, trang: (k: string) => number, co: number,
  taoTrang: (k: string, trang: number, soTrang: number, tong: number) => T): T[] {
  const ra: T[] = []; let k: string | null = null, con: T[] = [];
  const xa = () => { if (k == null) { ra.push(...con); return; } const tong = con.length, soTrang = Math.max(1, Math.ceil(tong / co));
    if (soTrang <= 1) { ra.push(...con); return; }
    const t = Math.min(Math.max(0, trang(k)), soTrang - 1); ra.push(taoTrang(k, t, soTrang, tong), ...con.slice(t * co, t * co + co)); };   // thanh trang ngay dưới dòng khối (góp ý #1569: để cuối trang thì nằm ngoài màn, nhìn như hiện hết)
  for (const r of rows) { const kn = khoaNhom(r); if (kn != null) { xa(); ra.push(r); k = kn; con = []; } else con.push(r); }
  xa(); return ra;
}

/** PLAYLIST THẬT (kenh.json › playlist — cùng luật với apps/xuong-video/scripts/lich-su/playlist.mjs): lịch làm tập + số tập / đã đăng / lượt xem từng playlist. */
export type PlaylistHs = { ma: string; ten: string; tien_to?: string; lich_tap?: number[]; gio_tap?: string; trang_dich?: string; yt?: Record<string, string> };
export type HoSoKenhLich = { lich_tap?: number[]; gio_tap?: string; playlist?: PlaylistHs[] };
export type PlaylistKenh = { ma: string; ten: string; tienTo: string | null; lich: string | null; trangDich: string | null; coYt: boolean; tap: number; daDang: number; xem: number | null };
/** Lịch làm tập của kênh: có playlist thì từng playlist một lịch (giờ riêng hoặc giờ kênh), lượt kế gộp lại theo thời gian; không thì lịch kênh như cũ. Thuần. */
export function lichKenhHs(h: HoSoKenhLich | undefined, hom: string, gioNay: string, n = 3): { chu: string | null; ke: string[]; theo: Record<string, string | null> } {
  const pls = h?.playlist ?? [];
  if (!pls.length) { const l = lichSanXuat(h?.lich_tap ?? [], h?.gio_tap ?? null, hom, gioNay, n); return { ...l, theo: {} }; }
  const ls = pls.map((p) => ({ p, l: lichSanXuat(p.lich_tap ?? [], p.gio_tap ?? h?.gio_tap ?? null, hom, gioNay, n) }));
  return { chu: ls.filter((x) => x.l.chu).map((x) => (pls.length > 1 ? `${x.p.ten}: ${x.l.chu}` : x.l.chu)).join(' | ') || null,
    ke: ls.flatMap((x) => x.l.ke).sort().slice(0, n), theo: Object.fromEntries(ls.map((x) => [x.p.ma, x.l.chu])) };
}
/** Số từng playlist từ video của kênh; tập chưa gắn playlist (tập trước G1) gom vào dòng "chưa gắn playlist" khi có. Thuần. */
export function soTheoPlaylist(pls: PlaylistHs[], theo: Record<string, string | null>, videos: Pick<VideoKenh, 'playlist' | 'trangThai' | 'xem'>[]): PlaylistKenh[] {
  if (!pls.length) return [];
  const dem = (vs: typeof videos) => ({ tap: vs.length, daDang: vs.filter((v) => v.trangThai === 'da_dang').length,
    xem: vs.some((v) => v.xem != null) ? vs.reduce((t, v) => t + (v.xem ?? 0), 0) : null });
  const ma = new Set(pls.map((p) => p.ma)), le = videos.filter((v) => !v.playlist || !ma.has(v.playlist));
  return [...pls.map((p) => ({ ma: p.ma, ten: p.ten, tienTo: p.tien_to?.trim() || null, lich: theo[p.ma] ?? null, trangDich: p.trang_dich ?? null,
      coYt: !!Object.values(p.yt ?? {}).some(Boolean), ...dem(videos.filter((v) => v.playlist === p.ma)) })),
    ...(le.length ? [{ ma: '', ten: 'chưa gắn playlist', tienTo: null, lich: null, trangDich: null, coYt: false, ...dem(le) }] : [])];
}
/** Khối 📂 Playlist từ playlist THẬT (kenh.json). Thuần. */
/** so = sổ kênh: playlist là SERIES (so.playlist[].mau / goc_spy / mo_ta) — dòng series ghi mẫu nó dùng + góc spy nó phục vụ */
export function cayPlaylistThat(ds: PlaylistKenh[], so?: SoKenh | null): DongKe[] {
  if (!ds.length) return [];
  const tenMau = new Map((so?.mau ?? []).map((m) => [m.ma, m.ten])), kh = new Map((so?.playlist ?? []).map((p) => [p.ma, p]));
  const soDem = (n: number | null) => (n == null ? '–' : n.toLocaleString('vi-VN'));
  return [{ id: 'pl', nhom: true, chu: `📂 Playlist (${ds.filter((p) => p.ma).length})`, phu: 'lịch làm tập theo playlist · trần đăng 1 bài/ngày tính chung cả kênh' },
    ...ds.map((p): DongKe => ({ id: `pl/${p.ma || '_'}`, chu: p.ma ? `▶ ${p.ten}` : `· ${p.ten}`, mau: p.ma ? undefined : 'var(--fg-3)',
      ...(p.ma && kh.get(p.ma) ? { ngan: { loai: 'playlist' as const, id: p.ma }, nganChu: kh.get(p.ma)!.vi_du?.length ? `▶ ${kh.get(p.ma)!.vi_du!.length} ví dụ` : 'mở' } : {}),
      phu: [kh.get(p.ma)?.trang_thai === 'de_xuat' && 'đề xuất · chờ anh duyệt', kh.get(p.ma)?.mau?.length && `mẫu: ${kh.get(p.ma)!.mau!.map((x) => tenMau.get(x) ?? x).join(' + ')}`, kh.get(p.ma)?.goc_spy?.length && `góc spy: ${kh.get(p.ma)!.goc_spy!.map((g) => g.ten).join(' · ')}`,
        p.lich && `làm tập ${p.lich}`, `${p.tap} tập · ${p.daDang} đã đăng · ${soDem(p.xem)} xem`, p.tienTo && `tiêu đề "${p.tienTo}: …"`, p.trangDich && `→ ${p.trangDich}`,
        p.ma && (p.coYt ? 'có playlist YouTube' : 'chưa có playlist YouTube (G7)')].filter(Boolean).join(' · ') }))];
}

/** NỀN ĐĂNG của một kênh social (anh 14/11/2026: chuyển kênh social sang kiểu trình bày Kênh nội dung) — một máy đổ ra nhiều nền / tài khoản:
 *  mỗi nơi đăng (xv_may.dang[]) một dòng: số bài đã lên, bài hẹn giờ chưa tới, lần cuối, lượt xem cộng dồn (luot_xem_nen; null = nền chưa có máy đọc số). */
export type NenKenh = { nen: string; ten: string; tk: string; kem: string | null; bai: number; hen: number; cuoi: string | null; xem: number | null; /** bài lên trong 7 ngày gần nhất (tính cả hôm nay) */ bai7?: number; /** nền trong sổ chung mà kênh chưa gắn tài khoản */ chua?: boolean; /** trang kênh công khai trên nền */ url?: string; /** email quản lý tài khoản nền (góp ý #1951); null = có tài khoản mà kho chưa ghi email */ email?: string | null;
  /** TÀI KHOẢN BỊ NỀN CẤM / HẠN CHẾ (anh 04/12/2026 "lưu vào đây để rút kinh nghiệm"): kho platform_accounts.status banned|limited|blocked + cảnh báo khoá gần nhất (platform_alerts) — hiện ngay trên dòng nền */ cam?: TkCam | null };
export type TkCam = { tt: string; ngay: string | null; lyDo: string | null };
/** sổ nền chung (apps/xuong-video/nen-dang.json › nen): mã nền → tên + loại bài — để khối Nền đăng hiện ĐỦ mọi nền, nền kênh chưa gắn hiện mờ "chưa gắn". */
export type NenSo = { ma: string; ten: string; loai: string };
const LOAI_BAI: Record<string, string> = { video: 'video', anh: 'ảnh', link: 'link', poll: 'bình chọn', bai: 'bài viết' };
/** Thuần — gộp nơi đăng của máy với đã-đăng từng video. `so` (sổ nền) có thì nối thêm mỗi nền CHƯA GẮN một dòng (anh 16/11/2026 "show full Nền đăng") —
 *  nền của máy dạng 'facebook:632' tính là đã gắn 'facebook'. dd = xv_may_video.da_dang (nền → { ngay, hen? }), lx = luot_xem_nen. Bài ngày > hôm nay = hẹn. */
/** LINK TRANG KÊNH trên nền (góp ý #1938 "bấm được thì phải cho bấm mở ra xem chính nó"): từ br của nơi đăng (kenh_id / page_id / graph_id / handle) → URL công khai. Thuần; không suy được → undefined. */
export function urlNen(nen: string, br: Record<string, unknown> | null | undefined): string | undefined {
  if (!br) return undefined;
  const s = (k: string) => (typeof br[k] === 'string' && (br[k] as string).trim() ? (br[k] as string).trim() : ''), h = s('handle').replace(/^@/, ''), g = nen.split(':')[0]!;
  if (g === 'youtube') return s('kenh_id') ? `https://www.youtube.com/channel/${s('kenh_id')}` : h ? `https://www.youtube.com/@${h}` : undefined;
  if (g === 'facebook' || g.startsWith('fb_')) { const id = s('page_id') || s('graph_id'); return id ? `https://www.facebook.com/${id}` : undefined; }
  if (!h) return undefined;
  if (g === 'x' || g.startsWith('x_')) return `https://x.com/${h}`;
  if (g === 'instagram' || g.startsWith('ig_')) return `https://www.instagram.com/${h}`;
  if (g === 'tiktok') return `https://www.tiktok.com/@${h}`;
  if (g === 'substack') return `https://${h}.substack.com`;
  if (g === 'medium') return `https://medium.com/@${h}`;
  if (g === 'pinterest') return `https://www.pinterest.com/${h}`;
  return undefined;
}
export function tomNenDang(dang: { nen: string; ten?: string; tk?: string; kem?: string; email?: string | null; cam?: TkCam | null; br?: Record<string, unknown> }[], vids: { dd: Record<string, unknown> | null; lx: Record<string, unknown> | null }[], hom: string, so: NenSo[] = []): NenKenh[] {
  const gan = new Set(dang.map((n) => n.nen.split(':')[0]));
  const chua = so.filter((x) => !gan.has(x.ma)).map((x): NenKenh => ({ nen: x.ma, ten: x.ten, tk: '', kem: `chưa gắn tài khoản · ${LOAI_BAI[x.loai] ?? x.loai}`, bai: 0, hen: 0, cuoi: null, xem: null, bai7: 0, chua: true }));
  return [...dang.map((n) => {
    let bai = 0, hen = 0, bai7 = 0, cuoi: string | null = null, xem: number | null = null;
    const moc7 = new Date(Date.parse(`${hom}T00:00:00Z`) - 6 * 86400e3).toISOString().slice(0, 10);
    for (const v of vids) {
      const o = v.dd?.[n.nen] as { ngay?: string } | undefined; if (!o || typeof o !== 'object') continue;
      const ngay = o.ngay?.slice(0, 10) ?? null;
      if (ngay && ngay > hom) { hen++; continue; }
      bai++; if (ngay && ngay >= moc7) bai7++; if (ngay && (!cuoi || ngay > cuoi)) cuoi = ngay;
      const x = Number(v.lx?.[n.nen]); if (v.lx?.[n.nen] != null && Number.isFinite(x)) xem = (xem ?? 0) + x;
    }
    return { nen: n.nen, ten: n.ten || n.nen, tk: n.tk ?? '', kem: n.kem ?? null, bai, hen, cuoi, xem, bai7, url: urlNen(n.nen, n.br), email: n.email === undefined ? (n.br?.acct != null ? null : undefined) : n.email, ...(n.cam ? { cam: n.cam } : {}) };
  }).sort((a, b) => b.bai - a.bai), ...chua];
}
/** Khối 📡 Nền đăng trong cây kênh social: dòng nhóm (tổng bài, số nền có số đo) + mỗi nơi đăng một dòng. Thuần. */
/** SỐ LIỆU THEO NỀN (góp ý #1621 "show thêm số liệu theo Nền đăng"): mỗi nền một hàng số thẳng cột như khối Mẫu */
/** nhãn trạng thái tài khoản bị nền chặn (platform_accounts.status) */
const TT_CAM: Record<string, string> = { banned: 'bị cấm', blocked: 'bị chặn', limited: 'bị hạn chế' };
export const COT_NEN = ['Hẹn giờ', 'Đã đăng', 'Bài 7 ngày', 'Lượt xem', 'Xem / bài'];
const oNen = (ns: NenKenh[]): (number | null)[] => { const bai = ns.reduce((t, n) => t + n.bai, 0), coXem = ns.filter((n) => n.xem != null),
  xem = coXem.length ? coXem.reduce((t, n) => t + (n.xem ?? 0), 0) : null, baiDo = coXem.reduce((t, n) => t + n.bai, 0);
  return [ns.reduce((t, n) => t + n.hen, 0), bai, ns.reduce((t, n) => t + (n.bai7 ?? 0), 0), xem, xem != null && baiDo ? Math.round(xem / baiDo) : null]; };
export function cayNenDang(ds: NenKenh[]): DongKe[] {
  if (!ds.length) return [];
  const ngay = (d: string | null) => (d ? `${d.slice(8, 10)}/${d.slice(5, 7)}` : 'chưa đăng'), gan = ds.filter((n) => !n.chua), coSo = gan.filter((n) => n.xem != null).length;
  return [{ id: 'nen', nhom: true, chu: `📡 Nền đăng (${gan.length}/${ds.length})`, phu: `${gan.length}/${ds.length} nền đã gắn · ${ds.reduce((t, n) => t + n.bai, 0)} bài đã lên · ${coSo}/${gan.length} nền có số lượt xem · "–" = chưa đo`, o: oNen(gan), oTieuDe: COT_NEN },
    ...ds.map((n): DongKe => ({ id: `nen/${n.nen}`, icon: pkCua(n.nen), ...(n.url ? { ra: n.url } : {}),chu: `${n.ten}${n.tk && n.tk !== n.ten ? ` · ${n.tk}` : ''}`, mau: n.bai ? undefined : 'var(--fg-3)', o: oNen([n]), oTen: COT_NEN,
      ...(n.cam ? { mau: 'var(--danger, #e5484d)' } : {}),
      phu: n.chua ? n.kem ?? 'chưa gắn tài khoản' : [n.cam ? `⛔ ${TT_CAM[n.cam.tt] ?? n.cam.tt}${n.cam.ngay ? ` ${ngay(n.cam.ngay)}` : ''}${n.cam.lyDo ? `: ${n.cam.lyDo}` : ''}` : '', n.email ? `✉ ${n.email}` : '✉ chưa ghi email', `${n.bai} bài`, n.hen ? `${n.hen} hẹn giờ` : '', `lần cuối ${ngay(n.cuoi)}`, `xem ${n.xem == null ? '–' : n.xem.toLocaleString('vi-VN')}`, n.kem ?? ''].filter(Boolean).join(' · '),
      ...(n.chua ? { o: [null, null, null, null, null] } : {}) }))];
}

/** 🧩 MẪU NỘI DUNG của kênh social (anh 14/11/2026 "Thiếu mẫu nội dung !!"): mỗi DẠNG BÀI máy đã làm một dòng — đã làm · đã đăng · số nền đã lên · lượt xem
 *  (cộng mọi nền; null = chưa đo). Dạng lấy từ kho dang-bai.json (Social › Góc › Dạng bài); bài không có dạng = "chưa ghi dạng". Thuần. */
/** bài đại diện để xem trước một dạng: chỉ bài có tệp/link xem được, nhiều lượt xem nhất rồi mới nhất. Thuần. */
export function mauXem(vs: VideoKenh[]): string | undefined {
  const co = vs.filter((v) => v.tep || v.url); if (!co.length) return undefined;
  return [...co].sort((a, b) => (b.xem ?? -1) - (a.xem ?? -1) || (b.ngayLam ?? '').localeCompare(a.ngayLam ?? ''))[0]!.slug;
}
export const COT_MAU_SOCIAL = ['Đã làm', 'Đã đăng', 'Nền', 'Lượt xem'];
export function cayMauSocial(videos: VideoKenh[], ten: Record<string, { ten: string; nhom: string }> = {}): DongKe[] {
  if (!videos.length) return [];
  const nhom = new Map<string, VideoKenh[]>(); for (const v of videos) { const k = v.dangBai ?? ''; nhom.set(k, [...(nhom.get(k) ?? []), v]); }
  const o = (ds: VideoKenh[]): (number | null)[] => { const xem = ds.filter((v) => v.xem != null);
    return [ds.length, ds.filter((v) => v.trangThai === 'da_dang').length, new Set(ds.flatMap((v) => v.nen ?? [])).size, xem.length ? xem.reduce((a, v) => a + (v.xem ?? 0), 0) : null]; };
  const NHOM: Record<string, string> = { video: '📱', anh: '🖼', 'tuong-tac': '💬', link: '🔗' };
  const ds = [...nhom].sort((a, b) => b[1].length - a[1].length);
  return [{ id: 'mau', nhom: true, chu: `🧩 Mẫu nội dung (${ds.filter(([k]) => k).length} dạng bài)`, phu: 'dạng bài máy đã làm · kho dạng: Social › Góc › Dạng bài', o: o(videos), oTieuDe: COT_MAU_SOCIAL },
    ...ds.map(([k, vs]): DongKe => ({ id: `mau/${k || '_'}`, ic: NHOM[ten[k]?.nhom ?? ''] ?? '📄', chu: k ? (ten[k]?.ten ?? k) : 'chưa ghi dạng', mau: k ? undefined : 'var(--fg-3)',
      phu: k ? (ten[k] ? k : `${k} · chưa có trong kho dạng bài`) : 'bài cũ không ghi dang_bai', o: o(vs), oTen: COT_MAU_SOCIAL, xemTruoc: mauXem(vs) }))];
}

/** NGUỒN TIỀN: nơi trả tiền cho kênh (đã dò link đối tác thật trên site đích). mang = sổ doanh thu đọc được nguồn này
 *  (cj / awin: hoa hồng network theo site nhà · adsense: theo tên miền) — null = chưa có máy đọc số (tiền hiện "–", khác 0). */
export type NguonTien = { ma: string; ten: string; mang: 'cj' | 'awin' | 'adsense' | null; merchant?: string; site: string; link?: string; ghi?: string };
export const KY_TIEN = 30;
/** Thuần — cộng tiền từng nguồn từ dòng sổ doanh thu (lib/revenue/by-day RevenueDayRow): affiliate khớp network + site nhà (+ tên merchant nếu khai),
 *  adsense khớp tên miền. Nguồn mang null → null. */
export function tinhTienKenh(nguon: NguonTien[], rows: { source: string; group?: string; channel: string; site?: string; amount: number }[]): { tong: number | null; nguon: Record<string, { usd: number; don: number } | null> } {
  const ra: Record<string, { usd: number; don: number } | null> = {};
  for (const n of nguon) {
    if (!n.mang) { ra[n.ma] = null; continue; }
    const m = n.merchant?.toLowerCase();
    const ds = rows.filter((r) => (n.mang === 'adsense' ? r.source === 'adsense' && r.channel === n.site
      : r.source === 'affiliate' && r.group === n.mang && r.site === n.site && (!m || r.channel.toLowerCase().includes(m))));
    ra[n.ma] = { usd: ds.reduce((t, r) => t + r.amount, 0), don: ds.length };
  }
  const co = Object.values(ra).filter((x): x is { usd: number; don: number } => !!x);
  return { tong: co.length ? co.reduce((t, x) => t + x.usd, 0) : null, nguon: ra };
}
/** Khối 💰 Nguồn tiền trong cây kênh: dòng nhóm (tổng KY_TIEN ngày) + mỗi nguồn một dòng (merchant · network · tiền · số đơn / "chưa có máy đọc số"). Thuần. */
export function cayNguonTien(nguon: NguonTien[] | undefined, tien: KenhSp['tien']): DongKe[] {
  if (!nguon?.length) return [];
  const usd = (x: number) => `$${x.toFixed(2)}`, MANG: Record<string, string> = { cj: 'CJ', awin: 'Awin', adsense: 'AdSense' };
  return [{ id: 'tien', nhom: true, chu: `💰 Nguồn tiền (${nguon.length})`, phu: `${KY_TIEN} ngày: ${tien?.tong == null ? '– (chưa nguồn nào có máy đọc số)' : usd(tien.tong)} · số từ sổ doanh thu (CJ · Awin · AdSense)` },
    ...nguon.map((n): DongKe => { const t = tien?.nguon[n.ma];
      return { id: `tien/${n.ma}`, ...((u) => (u ? { ra: u } : {}))([n.link, n.site].find((x) => /^https?:\/\//.test(x ?? ''))), chu: `${n.ten}${n.mang ? ` · ${MANG[n.mang]}` : ''}`, mau: n.mang ? undefined : 'var(--fg-3)',
        phu: [n.mang ? (t ? `${usd(t.usd)} · ${t.don} đơn / ${KY_TIEN} ngày` : '–') : 'chưa có máy đọc số', n.link ? `link đối tác: ${n.link}` : '', n.ghi ?? ''].filter(Boolean).join(' · ') }; })];
}

/** 🌱 SEEDING — một kênh mục tiêu + số bình luận của kênh nhà dưới video của họ (bảng xv_seeding_kenh / xv_seeding_bl) */
export type SeedKenh = { kenhId: string; ten: string; handle: string | null; nguoiDk: number | null; chuDe: string | null; video: number;
  dat: number; hien: number; doHien: number; like24: number | null; like72: number | null; traLoi: number | null; nhap: number; tt?: TuongTac[] };
/** một tương tác seeding: bình luận gốc / trả lời người xem của kênh nhà dưới video kênh mục tiêu, mới nhất trước */
export type TuongTac = { link: string | null; chu: string; ngay: string | null; trangThai: string; traLoi: boolean; like: number | null; o?: (number | null)[] };
export const COT_SEED = ['BL đã đặt', 'Còn hiện', 'Bị ẩn', 'Like 24h', 'Like 72h', 'Trả lời'];
const tong = (xs: (number | null)[]) => (xs.some((x) => x != null) ? xs.reduce<number>((a, x) => a + (x ?? 0), 0) : null);
const oSeed = (ds: SeedKenh[]): (number | null)[] => { const dat = ds.reduce((a, k) => a + k.dat, 0), doH = ds.reduce((a, k) => a + k.doHien, 0);
  const hien = ds.reduce((a, k) => a + k.hien, 0);
  return [dat, doH ? hien : null, doH ? doH - hien : null, tong(ds.map((k) => k.like24)), tong(ds.map((k) => k.like72)), tong(ds.map((k) => k.traLoi))]; };
/** điểm kênh mục tiêu = (like 72h + 3 × trả lời) / bình luận còn hiện — dùng chọn "kênh mục tiêu tốt nhất". Thuần. */
export const diemSeed = (k: SeedKenh) => (k.hien ? ((k.like72 ?? k.like24 ?? 0) + 3 * (k.traLoi ?? 0)) / k.hien : -1);
export function caySeeding(s: KenhSp['seeding']): DongKe[] {
  if (!s || !s.kenh.length) return [];
  const ds = [...s.kenh].sort((a, b) => diemSeed(b) - diemSeed(a) || (b.nguoiDk ?? 0) - (a.nguoiDk ?? 0)), dat = ds.reduce((a, k) => a + k.dat, 0);
  const tot = ds.find((k) => k.dat && diemSeed(k) > 0), nhap = ds.reduce((a, k) => a + k.nhap, 0);
  const so = (n: number | null) => (n == null ? '–' : n >= 1e6 ? `${(n / 1e6).toFixed(1)}M` : n >= 1e3 ? `${Math.round(n / 1e3)}k` : String(n));
  return [{ id: 'seed', nhom: true, chu: `🌱 Seeding (${ds.length} kênh mục tiêu)`, o: oSeed(ds), oTieuDe: COT_SEED,
    phu: [`sub mới ${s.subMoi ?? '–'}`, `sub / 100 BL ${dat && s.subMoi != null ? ((100 * s.subMoi) / dat).toFixed(1) : '–'}`, `tốt nhất: ${tot ? tot.ten : 'chưa đủ số'}`, nhap ? `${nhap} BL chờ Phòng Nội dung` : ''].filter(Boolean).join(' · ') },
    ...ds.map((k): DongKe => ({ id: `seed/${k.kenhId}`, icon: 'youtube', ra: k.handle ? `https://www.youtube.com/@${k.handle.replace(/^@/, '')}` : `https://www.youtube.com/channel/${k.kenhId}`, chu: `${k.ten}${k.handle ? ` · ${k.handle}` : ''}`, o: oSeed([k]), oTen: COT_SEED, tt: k.tt?.length ? k.tt : undefined, mau: k.dat ? undefined : 'var(--fg-3)',
      phu: [`${so(k.nguoiDk)} sub`, k.chuDe ?? '', `${k.video} video top`, k.dat ? '' : 'chưa bình luận', k.nhap ? `${k.nhap} chờ duyệt` : ''].filter(Boolean).join(' · ') }))];
}

/** Nền bình luận / seeding: đăng ở kênh NGƯỜI KHÁC, không nói gì về kênh mình còn ra bài hay không. */
const NEN_BINH_LUAN = /_binh_luan$|^seeding/;
/** ĐĂNG CUỐI của kênh (anh 02/12/2026: "luôn là ngày đăng cuối cùng để còn biết kênh còn sống") = ngày đăng gần nhất trên NỀN CHÍNH của kênh
 *  (YouTube nếu kênh có YouTube; kênh không YouTube = ngày cuối mọi nền không phải bình luận — mia-calloway khai fb_anh trước nhưng đăng facebook). Lấy max mọi nền thì YNT chết YouTube từ 27/11 vẫn hiện 01/12
 *  (Facebook hẹn giờ đăng lại tập cũ); lấy ngày bài lên lần đầu thì esimfares đăng YouTube hằng ngày lại hiện 26/11 (bài lên X trước). Thuần.
 *  dangNen = ngày cuối từng nền (gộp facebook:<page> về facebook) — ô gợi ý của cột. */
export function dangCuoiKenh(dang: { nen: string }[], bs: { dd: Record<string, unknown> | null }[], hom: string): { dangCuoi: string | null; dangNen: Record<string, string>; nenChinh: string | null; blCuoi: Record<string, string> } {
  const dangNen: Record<string, string> = {}, blCuoi: Record<string, string> = {};
  for (const v of bs) for (const [k, o] of Object.entries(v.dd ?? {})) {
    const n = k.split(':')[0]!, ng = o && typeof o === 'object' ? String((o as { ngay?: string }).ngay ?? '').slice(0, 10) : '';
    if (ng && ng <= hom && !NEN_BINH_LUAN.test(n) && ng > (dangNen[n] ?? '')) dangNen[n] = ng;
    // giờ bình luận ĐÃ LÊN THẬT cuối của từng nền bình luận (có url, không phải nháp đóng 'bo') — tinhTrangKenh dùng để biết nền vừa xả hàng chờ
    const b = o as { luc?: string; url?: string | null; link?: string | null; bo?: boolean } | null;
    if (NEN_BINH_LUAN.test(n) && b && typeof b === 'object' && !b.bo && (b.url || b.link)) { const luc = String(b.luc ?? ng); if (luc && luc > (blCuoi[n] ?? '')) blCuoi[n] = luc; }
  }
  const ds = dang.map((x) => x.nen.split(':')[0]!).filter((n) => !NEN_BINH_LUAN.test(n));
  if (ds.includes('youtube')) return { dangCuoi: dangNen.youtube ?? null, dangNen, nenChinh: 'youtube', blCuoi };
  return { dangCuoi: Object.values(dangNen).sort().at(-1) ?? null, dangNen, nenChinh: null, blCuoi };
}

/** BÀI CÙNG PAGE của máy khác (05/12/2026: saidly + sidecue chung Page Facebook #678, Page lên bài mỗi ngày nhưng sidecue nhường ngày cho saidly 01–05/12
 *  → Tình trạng sidecue báo 🔴 "5 ngày không đăng" sai). Nền khai theo tài khoản ('facebook:678') là MỘT kênh thật: bài máy khác lên đó cũng là kênh này có đăng.
 *  Trả các dd chỉ giữ khoá nền tài khoản mà máy `ma` khai — chỉ dùng cho ngày đăng cuối, không cộng vào số bài của máy. */
export function baiCungTrang(dang: { nen: string }[], ma: string, vids: { ma: string; dd: Record<string, unknown> | null }[]): { dd: Record<string, unknown> }[] {
  const tk = new Set(dang.map((x) => x.nen).filter((n) => n.includes(':')));
  if (!tk.size) return [];
  return vids.filter((v) => v.ma !== ma && v.dd).map((v) => ({ dd: Object.fromEntries(Object.entries(v.dd!).filter(([k]) => tk.has(k))) })).filter((v) => Object.keys(v.dd).length);
}

/** Mốc giờ → ms: ISO ('…Z'), Postgres bd::text ('2026-12-05 04:51:34.939+00') hay chỉ ngày; không có múi = UTC. */
const msGio = (t: string) => { const s = t.trim().replace(' ', 'T'); if (!s.includes('T')) return Date.parse(`${s.slice(0, 10)}T00:00:00Z`);
  const z = s.replace(/([+-]\d\d)$/, '$1:00'); return Date.parse(/(Z|[+-]\d\d:\d\d)$/.test(z) ? z : `${z}Z`); };
/** Một lượt máy đăng (may_dang_so) trong 24 giờ: các kết cục thật (dang / hong / het) + kết luận kho của lượt dừng nhịp (kho = còn bài, kho_het = hết thật — từ buoc.kho). */
export type LuotDang = { nen: string; ket: string; loi: string | null; bd: string };
/** TÌNH TRẠNG KÊNH (anh 02/12/2026: "nhìn vào man=kenh thì biết kênh nào đang sx, đang chết không sx, hoặc đăng gặp vấn đề"):
 *  sx = có tập đang dựng · chet = nền chính không ra bài > 3 ngày · loi = lượt gần nhất của nền hỏng · het = lượt gần nhất của nền báo hết bài · ok = không có gì ở trên.
 *  Mỗi nền xét LƯỢT GẦN NHẤT của nó: hỏng rồi đăng được thì đã ổn. Thuần — tự kiểm kenh-sp-dang-cuoi.test.mts. */
export type TinhTrang = { t: ('sx' | 'chet' | 'loi' | 'loisx' | 'het' | 'ok' | 'dung')[]; chu: string[]; ly: string[] };
/** Lượt Máy SX 24 giờ qua (bảng may_sx_luot, sx-may.mjs ghi): `phut` = số phút kể từ lúc mở lượt (dòng 'dang' quá 40 phút = lượt bị ngắt). */
/** `cat` = bài của lượt đã bị máy CẤT KHO (luu_tru — vd lỗi vĩnh viễn: trang phim đã gỡ) → lỗi đã được xử, máy không dựng lại bài đó nữa. */
export type LuotSx = { kieu: string; trang_thai: string; loi: string | null; luc: string; phut: number; cat?: boolean };
export function tinhTrangKenh(x: { dangLam: DangLam[]; dangCuoi: string | null; nenChinh?: string | null; hom: string; luot: LuotDang[]; sx?: LuotSx[]; blCuoi?: Record<string, string>; chay?: boolean }): TinhTrang {
  const t: TinhTrang['t'] = [], chu: string[] = [], ly: string[] = [];
  // MÁY ĐÃ TẮT (xv_may.chay = false — vd Giỗ Chạp tiếng Việt, anh dừng 07/12/2026): không đăng là đúng lệnh, không phải kênh chết → ⏸, không đỏ (19/12/2026)
  if (x.chay === false) return { t: ['dung'], chu: ['⏸ đã dừng'], ly: [`máy đã tắt (chay = false)${x.dangCuoi ? ` · bài cuối ${x.dangCuoi}` : ''}`] };
  if (x.dangLam.length) { t.push('sx'); chu.push(`⚙ đang sx ${x.dangLam.length}`); ly.push(...x.dangLam.map((d) => `đang sx: ${d.ten ?? d.id}${d.buoc ? ` · ${d.buoc}` : ''}${d.loi ? ` · lỗi: ${d.loi}` : ''}`)); }
  const ngay = x.dangCuoi ? Math.round((Date.parse(`${x.hom}T00:00:00Z`) - Date.parse(`${x.dangCuoi}T00:00:00Z`)) / 86_400_000) : null;
  if (ngay == null || ngay > 3) { t.push('chet'); chu.push(ngay == null ? '🔴 chưa đăng bài nào' : `🔴 ${ngay} ngày không đăng`); ly.push(`bài cuối trên ${x.nenChinh ?? 'mọi nền'}: ${x.dangCuoi ?? 'chưa có'}`); }
  const cuoi = new Map<string, LuotDang>(), kho = new Map<string, LuotDang>();
  for (const l of x.luot) { const n = l.nen.split(':')[0]!, m = l.ket === 'kho' || l.ket === 'kho_het' ? kho : cuoi, c = m.get(n); if (!c || l.bd > c.bd) m.set(n, { ...l, nen: n }); }
  // Lượt dừng ở nhịp không tới bước chọn nên dòng 'het' cũ đứng 24 giờ (04/12/2026: 20 kênh "hết bài" giả). Máy đăng ghi kết luận kho ở mọi lượt dừng nhịp
  // (buoc.kho) → kết luận kho MỚI HƠN dòng het thắng: còn bài = bỏ cờ hết; hết thật = giữ cờ, lý do mới. Chỉ đè 'het' — lỗi đăng (hong) giữ nguyên tới lượt đăng được.
  for (const [n, l] of cuoi) { const k = kho.get(n); if (l.ket === 'het' && k && k.bd > l.bd) cuoi.set(n, k.ket === 'kho' ? { ...l, ket: 'kho' } : { ...l, loi: k.loi, bd: k.bd }); }
  // NỀN BÌNH LUẬN XẢ HẾT HÀNG CHỜ (05/12/2026, anh "cần hiện Ổn tất cả"): seeding sinh vài bình luận mỗi 2 giờ rồi máy đăng đăng tới khi hết → lượt cuối LUÔN là 'het'
  // dù nền vừa đăng xong. Nền bình luận đã đăng trong 24 giờ + lượt het không còn bài nào bị loại (không có "bị loại") = hàng chờ xả đúng nhịp, không phải hết bài.
  // Còn bài bị loại (cổng hỏng theo bài, lệch mùa…) hoặc 24 giờ chưa đăng được bình luận nào thì vẫn báo.
  // "Đã đăng" đọc từ HAI sổ: lượt 'dang' của máy đăng, HOẶC bình luận đã lên thật trong sổ video (da_dang có url) trong 24 giờ trước dòng het —
  // 05/12/2026: bình luận 11:00 đăng thật (sổ video có link + giờ) mà may_dang_so không có dòng 'dang' nào → luật xả không nhận, kênh hiện ⚪ hết bài giả.
  const daDang = new Set(x.luot.filter((l) => l.ket === 'dang').map((l) => l.nen.split(':')[0]!));
  const blGan = (n: string, bd: string) => { const b = x.blCuoi?.[n]; return !!b && msGio(b) >= msGio(bd) - 86_400_000; };
  for (const [n, l] of cuoi) if (l.ket === 'het' && NEN_BINH_LUAN.test(n) && (daDang.has(n) || blGan(n, l.bd)) && !/bị loại/.test(l.loi ?? '')) cuoi.set(n, { ...l, ket: 'xa' });
  // MỘT CÂU BỊ NỀN NUỐT (05/12/2026, anh "cần hiện Ổn tất cả"): bấm gửi xong mà YouTube không giữ câu (tải lại + yt-dlp đọc đủ bình luận không thấy), hoặc bình luận
  // đích đã bị xoá — máy đã xử đúng: đóng nháp, KHÔNG gửi lại, sinh câu khác (dang-may › xacNhanLaiYTBinhLuan). Một câu lẻ = không phải lỗi máy.
  // Dấu hiệu KÊNH bị lọc = 2 câu liền bị nuốt, không có câu nào lên xen giữa → vẫn 🟠. (Không đo "24 giờ có lên câu nào": kênh hàng chờ thưa — YNT, ratesbyroom —
  // cả ngày chỉ có một câu, câu đó bị nuốt là đỏ oan.)
  const NEN_NUOT = /không thấy bình luận|đã bị xoá khỏi video|YouTube không giữ/;
  const nuotLien = (n: string) => { let k = 0; for (const l of [...x.luot].filter((v) => v.nen.split(':')[0] === n && (v.ket === 'dang' || v.ket === 'hong')).sort((p, q) => (p.bd < q.bd ? 1 : -1))) {
    if (l.ket === 'hong' && NEN_NUOT.test(l.loi ?? '')) k++; else break; } return k; };
  for (const [n, l] of cuoi) if (l.ket === 'hong' && NEN_BINH_LUAN.test(n) && NEN_NUOT.test(l.loi ?? '') && nuotLien(n) < 2) cuoi.set(n, { ...l, ket: 'xa' });
  const loi = [...cuoi.values()].filter((l) => l.ket === 'hong'), het = [...cuoi.values()].filter((l) => l.ket === 'het');
  if (loi.length) { t.push('loi'); chu.push(`🟠 lỗi đăng ${loi.map((l) => l.nen).join(', ')}`); ly.push(...loi.map((l) => `lỗi ${l.nen}: ${l.loi ?? '?'}`)); }
  // HỆ SẢN XUẤT (anh 04/12/2026 "lỗi mà giờ vẫn ko tự sửa"): lượt Máy SX CUỐI của từng kiểu hỏng / mất dấu → kênh báo lỗi sx ngay trên dòng, không phải mở tab Máy SX
  const sxCuoi = new Map<string, LuotSx>();
  // Lượt hỏng mà bài đã bị cất kho = lỗi ĐÃ XỬ (sx-may cất bài lỗi vĩnh viễn, kho lấp bài mới) → không treo 🟠 thêm 24 giờ
  // (mia 19/12/2026: phim 76783 ReelShort 404, bài đã cất 10:30 mà bảng vẫn "lỗi sx reel_canh9_free" tới hết ngày).
  for (const l of x.sx ?? []) { if (l.cat && l.trang_thai === 'hong') continue; const c = sxCuoi.get(l.kieu); if (!c || l.luc > c.luc) sxCuoi.set(l.kieu, l); }
  const sxHong = [...sxCuoi.values()].filter((l) => l.trang_thai === 'hong' || (l.trang_thai === 'dang' && l.phut > 40));
  if (sxHong.length) { t.push('loisx'); chu.push(`🟠 lỗi sx ${sxHong.map((l) => l.kieu).join(', ')}`); ly.push(...sxHong.map((l) => `lỗi sx ${l.kieu}: ${l.trang_thai === 'dang' ? `mất dấu (mở ${l.phut} phút chưa xong)` : l.loi ?? '?'}`)); }
  if (het.length) { t.push('het'); chu.push(`⚪ hết bài ${het.map((l) => l.nen).join(', ')}`); ly.push(...het.map((l) => `hết bài ${l.nen}: ${l.loi ?? 'máy đăng không còn bài chờ'}`)); }
  if (!t.length) { t.push('ok'); chu.push('🟢 ổn'); ly.push(`bài cuối ${x.dangCuoi}`); }
  return { t, chu, ly };
}
