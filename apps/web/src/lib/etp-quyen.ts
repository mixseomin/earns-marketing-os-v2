// PHÂN QUYỀN etp.on.tc (anh 31/10/2026: "David và Sơn là admin sẽ xem đc full như hiện tại. Sau này sẽ có tk của Kiên sẽ chỉ xem phần của Kiên,
// ko được xem các phần khác để tăng sự sáng tạo và tìm tòi ra ngách mới"; Sơn "được edit camp của Sơn"). MỘT chỗ gác cho trang /etp và mọi action etp —
// trước đây mỗi nơi tự viết `role !== 'admin' && chiHost !== 'etp.on.tc'`. Sổ: etp.quyen (migration 0380).
import { sql } from 'drizzle-orm';
import { getDb } from '@mos2/db';
import type { AuthUser } from '@/lib/auth';
import type { DuLieuEtp } from '@/lib/etp-doc';

/** chu = admin mos2 (xem + làm hết) · admin = xem hết, sửa camp trong tài khoản của nguoiId · nguoi = chỉ phần của nguoiId, không sửa */
export type QuyenEtp = { vai: 'chu' | 'admin' | 'nguoi'; nguoiId: number | null };

export async function quyenEtp(me: AuthUser | null): Promise<QuyenEtp | null> {
  if (!me) return null;
  if (me.role === 'admin') return { vai: 'chu', nguoiId: null };
  const r = ((await getDb()!.execute(sql`select vai, nguoi_id from etp.quyen where user_id = ${me.id}`)) as unknown as { vai: string; nguoi_id: number | null }[])[0];
  if (!r || (r.vai !== 'admin' && r.vai !== 'nguoi')) return null;
  return { vai: r.vai, nguoiId: r.nguoi_id == null ? null : Number(r.nguoi_id) };
}

/** ?ng= người được xem: vai nguoi bị khoá về chính mình, gõ tay số khác cũng không đổi được */
export const ngCua = (q: QuyenEtp, ng?: string) => (q.vai === 'nguoi' ? String(q.nguoiId) : ng);
/** được tải phần nặng / chữ chấm (dữ liệu nhà) không */
export const xemNha = (q: QuyenEtp) => q.vai !== 'nguoi';
/** camp này có được sửa không: chỉ admin etp có nguoiId, camp nằm trong tài khoản QC của người đó (kiểm lại lần nữa ở cổng Ethopex) */
export const suaNguoi = (q: QuyenEtp) => (q.vai === 'admin' ? q.nguoiId : null);

/** phiên Ethopex riêng của người (sua-ngoai.py ket cất) còn hạn tới đâu — null = chưa kết nối / đã hết hạn. Chỉ đọc NGÀY, không bao giờ đọc chuỗi phiên. */
export async function hetPhienEthopex(nguoiId: number | null): Promise<string | null> {
  if (nguoiId == null) return null;
  const r = ((await getDb()!.execute(sql`select gia_tri->${String(nguoiId)}->>'het' het from xv_khoa_ngoai where ten = 'ethopex_nguoi'`)) as unknown as { het: string | null }[])[0];
  return r?.het && new Date(r.het).getTime() > Date.now() + 60_000 ? r.het : null;
}

// CHẾ ĐỘ LUẬT MÁY của một người (etp.che_do_luat, migration 0387; anh 31/10/2026). Không có dòng = 'bao'.
export type CheDoLuat = { cheDo: 'bao' | 'tu_dong'; tg: boolean; duoc: { bao: boolean; tuDong: boolean } };
/** ai được đặt chế độ cho người nguoiId: chủ (admin mos2) · admin etp của chính người đó · vai người cho chính mình (chỉ 'bao').
 *  'tu_dong' chỉ cho người có vai admin trong etp.quyen (anh chốt: "chỉ áp dụng cho tk của Sơn") — người khác chỉ được 'bao'. */
export async function quyenCheDo(q: QuyenEtp, nguoiId: number): Promise<CheDoLuat['duoc']> {
  const cua = q.vai === 'chu' || q.nguoiId === nguoiId;
  if (!cua) return { bao: false, tuDong: false };
  const adm = ((await getDb()!.execute(sql`select 1 from etp.quyen where vai = 'admin' and nguoi_id = ${nguoiId} limit 1`)) as unknown as unknown[]).length > 0;
  // công tắc tu_dong_ngoai_nha (migration 0409, anh 02/11/2026 "ko làm gì tự động ngoài tk Nhà"): tắt thì không ai được chọn Tự động
  const batNgoai = ((await getDb()!.execute(sql`select 1 from etp.cau_hinh where khoa = 'tu_dong_ngoai_nha' and gia_tri = 'true'::jsonb`)) as unknown as unknown[]).length > 0;
  return { bao: true, tuDong: adm && q.vai !== 'nguoi' && batNgoai };
}
export async function docCheDo(q: QuyenEtp, nguoiId: number | null): Promise<CheDoLuat | null> {
  if (nguoiId == null) return null;
  const r = ((await getDb()!.execute(sql`select che_do, tg_chat is not null tg from etp.che_do_luat where nguoi_id = ${nguoiId}`)) as unknown as { che_do: string; tg: boolean }[])[0];
  return { cheDo: r?.che_do === 'tu_dong' ? 'tu_dong' : 'bao', tg: !!r?.tg, duoc: await quyenCheDo(q, nguoiId) };
}

// DỮ LIỆU CHO VAI nguoi — danh sách CHO PHÉP, không phải danh sách cấm: trường nào không ghi ở GIU thì về rỗng theo RONG.
// Thêm trường mới vào DuLieuEtp mà quên ở đây → tsc báo thiếu khoá trong RONG → buộc quyết định, mặc định là KHÔNG lộ.
const GIU = ['nhe', 'luc', 'nay', 'ngay', 'camps', 'creatives', 'phims', 'soNgay', 'demNgay', 'theLoai', 'xetLuat', 'xetLuc', 'lsBac'] as const;
type Giu = (typeof GIU)[number];
const RONG: Omit<DuLieuEtp, Giu | 'nguoi' | 'cauHinh'> = {
  thuVien: [], nhatKy: [], canhBao: [], dongBo: null, boTk: {}, pheu: [], diemCham: {}, soLuat: [], thayThe: [], moRong: [], ket: [], dongChay: [], taiNguyen: [], mayTho: [],
  hangDoi: { cho: 0, dang: 0, xong: 0, loi: 0 }, bao: [], daLam: [], roas: [], roasChay: [], baoHoa: [], nbLoi: [], quet: {}, tieuChi: [], cham: {}, dangSx: [], chamHang: {},
  lichGio: [], khungSo: [], lichTat: [], khungGio: [], khungNay: '', chamTat: { bat: false, camp: [], mienLuc: null }, phot: [],
};
/** cấu hình luật được thấy: chỉ thứ cột Luật / đề xuất bậc cần để vẽ (thang bậc) — anh 31/10/2026 cho Kiên xem đề xuất bậc của máy */
const CAU_HINH_NGUOI = new Set(['thang_bo', 'thang_muc']);

export function catChoNguoi(d: DuLieuEtp, nguoiId: number): DuLieuEtp {
  if (d.nguoi.dang !== nguoiId || !d.nguoi.ngoai) throw new Error(`etp: dữ liệu đang của người #${d.nguoi.dang}, không phải #${nguoiId}`);
  const giu = Object.fromEntries(GIU.map((k) => [k, d[k]])) as Pick<DuLieuEtp, Giu>;
  const ban = d.nguoi.ds.find((x) => x.id === nguoiId);
  // số theo camp (xét luật · sổ bậc · số ngày) chỉ giữ camp của chính người này — rà 17/12/2026: máy luật chế độ xem người ghi lẫn
  // 49 camp NHÀ vào etp.xet_luat_ngoai của Sơn, trang đưa nguyên ra. Cắt theo d.camps (camp_ngoai của người đó) ở đây là chốt cuối, nguồn ghi sai cũng không lộ.
  const cua = new Set(giu.camps.map((c) => c.camp_id));
  const chiCua = <V,>(o: Record<number, V>) => Object.fromEntries(Object.entries(o).filter(([k]) => cua.has(Number(k)))) as Record<number, V>;
  return { ...RONG, ...giu,
    xetLuat: chiCua(giu.xetLuat), lsBac: chiCua(giu.lsBac), soNgay: giu.soNgay.filter((x) => cua.has(x.c)),
    // phim người khác đang nhận: giữ trạng thái (để biết phim đã có người giữ) nhưng bỏ TÊN + bước — tên người giữ phim nhà lộ phim nhà đang test
    phims: giu.phims.map((p) => (p.nhan && p.nhan.nguoi !== (ban?.ten ?? null) ? { ...p, nhan: { ...p.nhan, nguoi: null, buoc: null, ghi: null } } : p)),
    nguoi: { ds: ban ? [ban] : [], dang: nguoiId, nha: null, ngoai: true },
    cauHinh: d.cauHinh.filter((k) => CAU_HINH_NGUOI.has(k.khoa)),
    moRong: d.moRong.map((m) => ({ ...m, k: 0, san: 0, can_sx: 0 })),   // team thấy độ hấp thụ thị trường của phim (cùng tối ưu, anh 04/11/2026), không thấy plan mở rộng của Nhà
    demNgay: Object.fromEntries(Object.entries(d.demNgay).map(([k, v]) => [k, { ...v, tat: 0 }])) };   // tat = camp máy nhà tắt (nhật ký nhà)
}

// TÊN NGƯỜI GẮN VỚI CÁCH CHẠY (anh 18/12/2026, xem vai Sơn thấy "RLU · ★ ROAS tăng bậc kiểu Lựu"): máy luật / nhật ký ghi tên luật kèm cách chạy của ai
// ("bậc Kiên", "kiểu Lựu", "mẫu Kiên") — chiến lược nhà học từ ai. Bản gửi cho mọi vai không phải chủ bỏ phần tên ở MỌI chuỗi (duyệt cả cây). Cùng bản etp2 lib/etp-quyen-cat.ts.
const RE_CACH = /\s*(bậc của|bậc|kiểu|mẫu|cách chạy|theo cách)\s+(?:Kiên|Lựu|Dol|Sơn|David)(?![\p{L}\d])/giu;
export const boTenCach = (s: string) => s.replace(RE_CACH, (_m, kw: string) => (/^bậc/i.test(kw) ? ' bậc' : ''));
export function boTenCay<T>(v: T): T {
  if (typeof v === 'string') return boTenCach(v) as T;
  if (Array.isArray(v)) return v.map(boTenCay) as T;
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, boTenCay(x)])) as T;
  return v;
}
