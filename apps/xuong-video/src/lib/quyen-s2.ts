// QUYỀN STUDIO 2 CHO NGƯỜI KHÔNG PHẢI QUẢN TRỊ (anh 20/11/2026: "đội muốn dùng s2 để làm video mới" → "làm đến nhịp 6"). Mọi server action của studio
// tự hỏi admin() — giữ nguyên cho studio.on.tc. Hai route của Studio 2 (/api/xv/doc, /api/xv/ghi) đi qua chayS2 ở đây: người dùng thường CHỈ chạy được
// hàm có trong LUAT, trên phim CỦA MÌNH (xv_phim.owner_user_id), khi quản trị đã cấp quyền ở bảng xv_s2_quyen (dung = được dùng, sinh = được bấm bước
// tốn tiền). Qua cửa thì hàm chạy trong ngữ cảnh AsyncLocalStorage; admin() của actions.ts hỏi duocS2() để nhận người đó cho đúng lượt này.
// Chưa cấp quyền = không vào được gì (mặc định đóng). Mỗi lượt GHI ghi một dòng vào sổ xv_s2_luot: ai bấm, bước nào, phim nào, được hay bị từ chối.
import 'server-only';
import { AsyncLocalStorage } from 'node:async_hooks';
import { sql } from 'drizzle-orm';
import { getDb } from '@mos2/db';
import { getCurrentUser } from './auth';

const ALS = new AsyncLocalStorage<{ userId: number }>();
/** đang ở trong một lượt Studio 2 đã qua kiểm quyền của đúng người này */
export const duocS2 = (userId: number): boolean => ALS.getStore()?.userId === userId;

type Doi = 'phim' | 'tap' | 'canh' | 'job' | 'viec' | 'khong';
/** hàm người dùng thường được gọi qua Studio 2: đối số đầu trỏ vào thứ gì (để dò ra phim) · tien = bước tốn tiền (cần quyền `sinh`) */
const LUAT: Record<string, { doi: Doi; tien?: boolean }> = {
  // đọc
  toiS2: { doi: 'khong' }, creditS2: { doi: 'khong' }, camNangS2: { doi: 'khong' }, dsPhimS2: { doi: 'khong' }, dsGoiTheLoai: { doi: 'khong' }, dsTemplateS2: { doi: 'khong' }, dsMauPhim: { doi: 'khong' }, docTemplate: { doi: 'khong' },
  docPhim: { doi: 'phim' }, quyTrinhTap: { doi: 'phim' }, dsCanh: { doi: 'tap' }, uocTien: { doi: 'tap' }, uocAm: { doi: 'tap' }, nhatKyTap: { doi: 'tap' }, nhatKyCanh: { doi: 'canh' }, docCoSoS2: { doi: 'tap' }, hangDoiS2: { doi: 'phim' }, xemLenhS2: { doi: 'canh' }, thanhPhanLenhS2: { doi: 'canh' }, docAiS2: { doi: 'tap' },
  docViecNen: { doi: 'viec' }, trangThaiXuat: { doi: 'job' },
  // công cụ thiết kế (actions-thiet-ke.ts)
  dsThietKe: { doi: 'khong' }, docThietKe: { doi: 'khong' }, dsMauCrS2: { doi: 'khong' }, anhMauCrS2: { doi: 'khong' }, dsPhimThuS2: { doi: 'khong' }, anhPhimS2: { doi: 'khong' }, luuThietKe: { doi: 'khong' }, luuTruThietKe: { doi: 'khong' }, dsThuMucTK: { doi: 'khong' }, taoThuMucTK: { doi: 'khong' }, chuyenThuMucTK: { doi: 'khong' }, doiThuMucTK: { doi: 'khong' },
  // ghi không tốn tiền
  taoPhimS2: { doi: 'khong' }, taoPhimTuTemplate: { doi: 'khong' }, taoTap: { doi: 'phim' }, suaPhim: { doi: 'phim' }, suaTap: { doi: 'tap' }, suaCanh: { doi: 'canh' }, xepCanh: { doi: 'tap' }, themCanh: { doi: 'tap' },
  duyetNguoiXemTayAction: { doi: 'tap' }, luuKhuonChuoi: { doi: 'tap' }, chonKeyframe: { doi: 'canh' }, chonBanS2: { doi: 'canh' }, chonNhacS2: { doi: 'tap' }, giongNvS2: { doi: 'phim' }, chonGiongS2: { doi: 'phim' }, banDaSinhS2: { doi: 'canh' }, banNhacS2: { doi: 'tap' }, duyetKhungTayAction: { doi: 'canh' }, boQuaSoiClipAction: { doi: 'canh' }, duyetCanh: { doi: 'canh' }, duyetAnimatic: { doi: 'tap' }, xuatTap: { doi: 'tap' }, moTraPhiS2: { doi: 'tap' }, luuAiS2: { doi: 'tap' }, luuMauS2: { doi: 'phim' },
  // ghi tốn tiền
  taoPhimMau: { doi: 'khong', tien: true }, phanTichAstrolasS2: { doi: 'tap', tien: true }, vietKichBanTap: { doi: 'tap', tien: true }, vietNhieuTapS2: { doi: 'phim', tien: true }, suaSoTapS2: { doi: 'tap', tien: false }, tachCanhTap: { doi: 'tap', tien: true }, batDauNguoiXem: { doi: 'tap', tien: true }, kiemKhungTapAction: { doi: 'tap', tien: true }, suaTheoNguoiXem: { doi: 'tap', tien: true },
  goiYAIKinhThanh: { doi: 'phim', tien: true }, goiYAIBoAnchor: { doi: 'phim', tien: true }, sinhAnhThieuAction: { doi: 'phim', tien: true }, veLaiAnhMauS2: { doi: 'phim', tien: true }, taoNhanVatS2: { doi: 'canh', tien: true }, sinhKeyframe: { doi: 'canh', tien: true }, sinhLaiCanhS2: { doi: 'canh', tien: true },
  nhanBanPhimS2: { doi: 'phim' },
  luuMay3dS2: { doi: 'canh' }, nvShotS2: { doi: 'canh' }, dsCanhS2: { doi: 'tap' }, soShotS2: { doi: 'tap' }, docMbS2: { doi: 'tap' }, taoMbS2: { doi: 'tap' }, luuMbS2: { doi: 'canh' }, luuSoatS2: { doi: 'canh' }, luuDienS2: { doi: 'tap' }, nvMbS2: { doi: 'canh' }, luuSetS2: { doi: 'tap' }, goiYSetS2: { doi: 'tap', tien: true }, datMbS2: { doi: 'canh' }, luuXemS2: { doi: 'canh' }, lenhMbS2: { doi: 'canh', tien: true }, boSet3dTap: { doi: 'tap' }, machTapS2: { doi: 'tap' }, bang2dTapS2: { doi: 'tap' },
  sinhGiong: { doi: 'tap', tien: true }, sinhVideoCanh: { doi: 'canh', tien: true }, sinhNhac: { doi: 'tap', tien: true }, sinhAmS2: { doi: 'tap', tien: true }, lenhAiS2: { doi: 'phim', tien: true }, suaQtS2: { doi: 'phim', tien: true }, tuSuaTapS2: { doi: 'phim', tien: true },
};
/** CHIA SẺ CHỈ XEM (anh 24/11/2026: "chia sẻ video cho tk doanhoe, không cho quyền edit, nhưng có thể clone để edit thoải mái"): phim có dòng
 *  xv_s2_chia_se cho người này thì người đó chạy được các hàm ĐỌC dưới đây + nhanBanPhimS2 (chép thành phim của mình); mọi hàm ghi khác bị từ chối. */
const XEM = new Set(['soShotS2', 'docPhim', 'quyTrinhTap', 'dsCanh', 'uocTien', 'uocAm', 'nhatKyTap', 'nhatKyCanh', 'docCoSoS2', 'hangDoiS2', 'xemLenhS2', 'thanhPhanLenhS2', 'docAiS2', 'docViecNen', 'trangThaiXuat', 'giongNvS2', 'banDaSinhS2', 'banNhacS2', 'nhanBanPhimS2', 'boSet3dTap', 'machTapS2', 'bang2dTapS2', 'dsCanhS2', 'docMbS2']);
/** id các phim người khác chia sẻ để xem cho userId (không gồm phim của chính người đó) */
export async function phimChiaSeCho(userId: number): Promise<number[]> {
  const db = getDb();
  if (!db) return [];
  const r = (await db.execute(sql`SELECT s.phim_id AS p FROM xv_s2_chia_se s JOIN xv_phim p ON p.id = s.phim_id WHERE s.user_id = ${userId} AND p.owner_user_id IS DISTINCT FROM ${userId}`).catch(() => [])) as unknown as Row[];
  return r.map((x) => Number(x.p)).filter((v) => v > 0);
}
/** hàm vừa tạo ra một phim → phim đó thuộc về người bấm */
const TAO_PHIM = new Set(['taoPhim', 'taoPhimMau', 'taoPhimTuTemplate']);
type Row = Record<string, unknown>;
type Db = NonNullable<ReturnType<typeof getDb>>;

export type QuyenS2 = { dung: boolean; sinh: boolean };
export async function quyenCua(userId: number): Promise<QuyenS2> {
  const db = getDb();
  if (!db) return { dung: false, sinh: false };
  const r = (await db.execute(sql`SELECT dung, sinh FROM xv_s2_quyen WHERE user_id = ${userId}`)) as unknown as Row[];
  return { dung: !!r[0]?.dung, sinh: !!r[0]?.sinh };
}
const soNguyen = (x: unknown): number | null => { const v = Number(x); return Number.isInteger(v) && v > 0 ? v : null; };
/** dò phim mà lượt gọi này đụng tới, theo đối số đầu */
async function phimCua(db: Db, doi: Doi, a0: unknown): Promise<number | null> {
  if (doi === 'viec') { const o = (a0 && typeof a0 === 'object' ? a0 : {}) as Row; return o.tapId != null ? phimCua(db, 'tap', o.tapId) : phimCua(db, 'job', o.id); }
  const id = soNguyen(a0);
  if (!id) return null;
  if (doi === 'phim') return id;
  const r = (doi === 'tap' ? await db.execute(sql`SELECT phim_id AS p FROM xv_tap WHERE id = ${id}`)
    : doi === 'canh' ? await db.execute(sql`SELECT t.phim_id AS p FROM xv_canh c JOIN xv_tap t ON t.id = c.tap_id WHERE c.id = ${id}`)
    : await db.execute(sql`SELECT coalesce(j.phim_id, (SELECT t.phim_id FROM xv_canh c JOIN xv_tap t ON t.id = c.tap_id WHERE c.id = j.canh_id)) AS p FROM xv_job j WHERE j.id = ${id}`)) as unknown as Row[];
  return soNguyen(r[0]?.p);
}
const idPhimTu = (kq: unknown): number | null => { const d = (kq && typeof kq === 'object' ? (kq as Row).data : null); return soNguyen(d) ?? soNguyen((d && typeof d === 'object' ? (d as Row).phimId ?? (d as Row).phim : null)); };

/** Chạy một hàm của route Studio 2 dưới đúng quyền của người đang đăng nhập. Bị từ chối → ném lỗi có câu nói rõ vì sao (route trả câu đó cho trang). */
export async function chayS2<T>(loai: 'doc' | 'ghi', ham: string, args: unknown[], f: () => Promise<T>): Promise<T> {
  const me = await getCurrentUser(), db = getDb(), t0 = Date.now(), luat = LUAT[ham];
  const maxJob = async (): Promise<number | null> => { if (!db || !luat?.tien) return null; const r = (await db.execute(sql`SELECT coalesce(max(id), 0) AS m FROM xv_job`).catch(() => [])) as unknown as Row[]; return r[0] ? Number(r[0].m) : null; };
  const jobTu = loai === 'ghi' ? await maxJob() : null;   // credit: việc xv_job sinh ra trong lượt này nằm trong (jobTu, jobDen]
  const so = async (phimId: number | null, ok: boolean, loi: string) => { if (loai !== 'ghi' || !db || !me) return;
    const jobDen = jobTu == null ? null : await maxJob();
    await db.execute(sql`INSERT INTO xv_s2_luot (user_id, email, ham, phim_id, ok, loi, ms, tien, job_tu, job_den) VALUES (${me.id}, ${me.email}, ${ham}, ${phimId}, ${ok}, ${loi.slice(0, 500)}, ${Date.now() - t0}, ${!!luat?.tien}, ${jobTu}, ${jobDen})`).catch((e) => console.error('[studio2 sổ lượt]', e)); };
  const chay = async (phimId: number | null, trongS2: boolean): Promise<T> => {
    try { const kq = await (trongS2 && me ? ALS.run({ userId: me.id }, f) : f());
      const tuChoi = kq && typeof kq === 'object' && (kq as Row).ok === false ? String((kq as Row).loi ?? '') : '';
      const moi = !tuChoi && TAO_PHIM.has(ham) ? idPhimTu(kq) : null;
      if (moi && db && me) await db.execute(sql`UPDATE xv_phim SET owner_user_id = ${me.id} WHERE id = ${moi} AND owner_user_id IS NULL`);
      await so(phimId ?? moi ?? idPhimTu(kq), !tuChoi, tuChoi); return kq; }
    catch (e) { await so(phimId, false, e instanceof Error ? e.message : String(e)); throw e; }
  };
  if (!me || !db || me.role === 'admin') return chay(db && luat ? await phimCua(db, luat.doi, args[0]).catch(() => null) : null, false);
  if (!luat) return f();   // hàm ngoài luật: để nguyên như trước (tự hỏi admin() → người thường nhận rỗng / "không có quyền")
  const tuChoi = async (cau: string, phimId: number | null = null): Promise<never> => { await so(phimId, false, cau); throw new Error(cau); };
  const q = await quyenCua(me.id);
  if (ham === 'toiS2') return chay(null, true);
  if (!q.dung) return tuChoi('tài khoản này chưa được cấp quyền dùng Studio 2 — nhờ quản trị cấp ở mục Đội');
  if (luat.tien && !q.sinh) return tuChoi('bước này tốn tiền; tài khoản chưa được cấp quyền bấm bước tốn tiền — nhờ quản trị cấp ở mục Đội');
  if (luat.doi === 'khong') return chay(null, true);
  const phimId = await phimCua(db, luat.doi, args[0]);
  if (!phimId) return tuChoi('không dò được phim của lượt này');
  const chu = (await db.execute(sql`SELECT 1 AS co FROM xv_phim WHERE id = ${phimId} AND owner_user_id = ${me.id}`)) as unknown as Row[];
  if (!chu[0]) {
    if (!(await phimChiaSeCho(me.id)).includes(phimId)) return tuChoi(`phim #${phimId} không phải phim của bạn`, phimId);
    if (!XEM.has(ham)) return tuChoi(`phim #${phimId} được chia sẻ để xem — muốn sửa thì bấm "Nhân bản để sửa" trên thanh trên để có bản của bạn`, phimId);
  }
  return chay(phimId, true);
}
