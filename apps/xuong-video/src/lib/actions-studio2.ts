'use server';
// ĐƯỜNG ĐỌC RIÊNG CHO STUDIO 2 (studio2.on.tc, apps/studio2) — anh 19/11/2026: studio.on.tc làm backend cho từng video trên studio2, người dùng
// "kiểm soát sâu hơn các bước sinh video cũng như debug". Chỉ ĐỌC, đi đường đọc song song (doc-ham.ts); studio2 gọi qua POST /api/xv/doc.
// Nhật ký = sổ xv_job của các shot trong một tập: lượt nào, model nào, xong / lỗi, tiền, và CÂU LỆNH NGUYÊN VĂN đã gửi cho model.
import { sql } from 'drizzle-orm';
import { getDb } from '@mos2/db';
import { getCurrentUser } from './auth';
import { suaPhim, goiYAIKinhThanh, thuNguoiXemTap, suaTheoNguoiXem, vietKichBanTap, goiYAIBoAnchor } from './actions';
import { thieuMau } from './xuong-video/quy-trinh';
import { tachCanhTapDb } from './xuong-video/tach-canh-tap';
import { chayViecNen, docViecNenDb, dangKyChayTiep } from './viec-nen';
import { suaMucQt } from './xuong-video/sua-quy-trinh';
import { docPhim, dsCanh, taoPhim, taoTap, xoaAnhGoc, luuNhanVat, sinhAnhMau, sinhGiong, sinhVideoCanh, sinhNhac, sinhAmThanh, suaCanh, suaTap, chonKeyframe, chonPhienBan, chonGiong } from './actions';
import { giongCua } from './xuong-video/giong';
import { MODEL_GIONG_MAC_DINH } from './xuong-video/sinh-giong';
import { z } from 'zod/v4';
import { sinhKeyframeCanh, lyChanKeyframe, chuanBiKeyframe } from './xuong-video/sinh-anh';
import { boiCanhCanh, mapCanh, mapNhanVat, mapTap, ghiTienChu } from './xuong-video/doc-db';
import { boSetCuaShot, shotSoTruc, loiNoiMay, loiMachTap, canhBaoMachTap } from './xuong-video/bo-set-3d';
import { mapBoSet } from './xuong-video/bo-set-3d-may';
import { chupTruoc } from './xuong-video/hoan-tac';
import type { May3d, Canh } from './xuong-video/kieu';
import { promptVideoCanh } from './xuong-video/sinh-video';
import { laDungLop, cauDoMang } from './xuong-video/dung-lop';
import { dichChuoi, sinhJson } from './xuong-video/claude';
import type { KinhThanh } from './xuong-video/kieu';
import { duocS2, quyenCua, phimChiaSeCho, type QuyenS2 } from './quyen-s2';
import { chepPhim } from './xuong-video/template-db';
import { GOI_THE_LOAI, goiTheoKey } from './xuong-video/goi-the-loai';
import { CAU_TRUC, khoaKhung } from './xuong-video/dien-anh';
import { hieuUngKG, HIEU_UNG_KHAN_GIA } from './xuong-video/khan-gia';
import { nguonShot } from './xuong-video/nguon-shot';
import { luatDung } from './xuong-video/luat-dung';
import type { LoaiPhim, LoaiNhanVat } from './xuong-video/kieu';
import { quyTrinh, phimQt, type MucQt } from './xuong-video/quy-trinh';
import { docKinhThanh, locNhanh, moTaVi } from './xuong-video/kieu';
import { svgSoDoShot, veShotTuCanh } from './xuong-video/so-do-shot';
import { veShotTuMb, khoiS2 } from './xuong-video/mat-bang-s2';
import { kgCua } from './xuong-video/khong-gian';
import { dongThoai } from './xuong-video/am-thanh';
import { MAU_PHIM } from './xuong-video/mau';
import { HUONG_DAN_S2, CHO_MAN_S2, type ChoManS2 } from './huong-dan-s2';

export type LuotSinh = { id: number; canh_id: number; loai: string; dich: string; provider: string; model: string; trang_thai: string; loi: string; cents: number;
  luc: string; xong_luc: string; output_url: string | null; nhan: string; nguon: unknown;
  /** chỉ có ở nhatKyCanh: câu lệnh / lời đọc đã gửi + các tham số còn lại của lượt (bỏ khoá, cắt chuỗi quá dài) */ cau_lenh?: string; chi_tiet?: Record<string, unknown> };
type Row = Record<string, unknown>;
const gio = (x: unknown) => { const d = x instanceof Date ? x : new Date(String(x ?? '')); return Number.isNaN(d.getTime()) ? '' : d.toISOString(); };
const dong = (r: Row): LuotSinh => ({ id: Number(r.id), canh_id: Number(r.canh_id), loai: String(r.loai ?? ''), dich: String(r.dich ?? ''), provider: String(r.provider ?? ''), model: String(r.model ?? ''),
  trang_thai: String(r.trang_thai ?? ''), loi: String(r.loi ?? ''), cents: Number(r.chi_phi_cents ?? 0), luc: gio(r.created_at), xong_luc: gio(r.updated_at),
  output_url: r.output_url ? String(r.output_url) : null, nhan: String(r.nhan ?? ''), nguon: r.nguon ?? null });
/** Tham số của một lượt cho người gỡ lỗi đọc: bỏ mọi khoá trông như bí mật, chuỗi dài cắt còn 600 ký tự (ảnh base64, khung điều khiển…). */
function gonChiTiet(q: unknown): Record<string, unknown> {
  const ra: Record<string, unknown> = {};
  if (!q || typeof q !== 'object') return ra;
  for (const [k, v] of Object.entries(q as Row)) {
    if (/khoa|key|token|secret|mat_khau|password/i.test(k) || k === 'prompt' || k === 'text') continue;
    if (typeof v === 'string') ra[k] = v.length > 600 ? `${v.slice(0, 600)}… (${v.length} ký tự)` : v;
    else if (typeof v === 'number' || typeof v === 'boolean') ra[k] = v;
    else if (Array.isArray(v)) ra[k] = v.slice(0, 12).map((x) => (typeof x === 'string' ? (x.length > 300 ? `${x.slice(0, 300)}…` : x) : typeof x === 'number' ? x : '…'));
  }
  return ra;
}
/** quản trị, hoặc người dùng thường đang ở trong một lượt Studio 2 đã qua kiểm quyền (quyen-s2.ts) */
const laAdmin = async () => { const me = await getCurrentUser(); return !!me && (me.role === 'admin' || duocS2(me.id)); };
const laQuanTri = async () => (await getCurrentUser())?.role === 'admin';

/** Mọi lượt sinh (ảnh / video / âm) của các shot trong một tập, mới nhất trước — bản gọn, không kèm câu lệnh (đèn từng bước + danh sách lượt). */
export async function nhatKyTap(tapId: number): Promise<LuotSinh[]> {
  const db = getDb();
  if (!db || !(await laAdmin())) return [];
  try {
    const r = await db.execute(sql`SELECT j.id, j.canh_id, j.loai, j.request->>'dich' AS dich, j.provider, j.model, j.trang_thai, j.loi, j.chi_phi_cents, j.created_at, j.updated_at, j.output_url, j.nhan, j.nguon
      FROM xv_job j JOIN xv_canh c ON c.id = j.canh_id WHERE c.tap_id = ${Number(tapId)} AND j.loai <> 'viec_nen' ORDER BY j.id DESC LIMIT 4000`);
    return (r as unknown as Row[]).map(dong);
  } catch { return []; }
}

/** Các lượt sinh của MỘT shot kèm câu lệnh nguyên văn + tham số (mở khi người dùng bấm vào một lượt). */
export async function nhatKyCanh(canhId: number): Promise<LuotSinh[]> {
  const db = getDb();
  if (!db || !(await laAdmin())) return [];
  try {
    const r = await db.execute(sql`SELECT j.id, j.canh_id, j.loai, j.request->>'dich' AS dich, j.provider, j.model, j.trang_thai, j.loi, j.chi_phi_cents, j.created_at, j.updated_at, j.output_url, j.nhan, j.nguon, j.request
      FROM xv_job j WHERE j.canh_id = ${Number(canhId)} AND j.loai <> 'viec_nen' ORDER BY j.id DESC LIMIT 300`);
    return (r as unknown as Row[]).map((x) => { const q = (x.request && typeof x.request === 'object' ? x.request : {}) as Row;
      return { ...dong(x), cau_lenh: String(q.prompt ?? q.text ?? ''), chi_tiet: gonChiTiet(q) }; });
  } catch { return []; }
}

/** 🎬 Quy trình của một tập — ĐÚNG hàm quyTrinh mà thanh Quy trình trên studio dùng (tap.tsx), tính ở máy chủ cho Studio 2: từng mục đạt / thiếu gì /
 *  gác cổng nào / làm thế nào. Tập chưa có cảnh → danh sách rỗng (studio2 dẫn bước đầu: brief → viết kịch bản → tách cảnh). */
export async function quyTrinhTap(phimId: number, tapId: number): Promise<MucQt[] | null> {
  if (!(await laAdmin())) return null;
  const [pd, canh] = await Promise.all([docPhim(Number(phimId)), dsCanh(Number(tapId))]);
  const tap = pd?.tap.find((t) => t.id === Number(tapId));
  if (!pd || !tap) return null;
  if (!canh.length) return [];
  try { return quyTrinh({ tap, phim: phimQt(pd.phim.loai, docKinhThanh(pd.phim.kinh_thanh)), canh: locNhanh(canh, null), canhA: locNhanh(canh, 'A'), nhanVat: pd.nhanVat }); }
  catch (e) { console.error('[studio2 quy trình]', e); return null; }
}

/** hai đường sửa cần hàm có cookie người dùng (nhạc nền, phong cách hình) — dùng chung cho nút sửa một mục và vòng tự sửa */
const hamSuaQt = (pid: number, tid: number) => ({
  goiNhac: async () => { const r = await sinhNhac(tid); return r.ok ? { ok: true as const, bao: 'Đã gửi lượt sinh nhạc nền cho tập' } : r; },
  goiPhongCach: async () => {
    const g = await goiYAIKinhThanh(pid);
    if (!g.ok) return g;
    const pd = await docPhim(pid);
    if (!pd) return { ok: false as const, loi: 'không thấy phim' };
    const kt = docKinhThanh(pd.phim.kinh_thanh);
    const r = await suaPhim(pid, { kinh_thanh: { ...kt, phong_cach: g.data.phong_cach } as KinhThanh });
    return r.ok ? { ok: true as const, bao: `Đã chốt phong cách hình: ${g.data.phong_cach.slice(0, 120)}` } : r;
  },
  /** logline (mục 1 Kinh thánh) — chấm kịch bản đòi mà máy viết lại shot không bao giờ điền (anh 30/11/2026: "Logline: chưa có logline" đứng đỏ sau khi máy báo xong).
   *  Series có động cơ → ghi logline của đúng tập; phim lẻ → logline phim. Chủ đề còn trống thì điền luôn; không đụng thể loại (đổi bộ chấm). */
  goiLogline: async () => {
    // Logline TÓM TỪ chính kịch bản đang có (anh 30/11/2026): logline là "ý tác giả" mà bài thử người xem so khớp — để AI nghĩ chuyện mới
    // (goiYAIKinhThanh) thì nó bịa tình tiết không có trong cảnh → người xem "lệch ý" → máy viết lại hàng loạt shot, phá Phân cảnh / Shot list.
    const pd0 = await docPhim(pid);
    const tap0 = pd0?.tap.find((t) => t.id === tid);
    if (!pd0 || !tap0) return { ok: false as const, loi: 'không thấy tập' };
    const canh = locNhanh(await dsCanh(tid), 'A');
    const dien = canh.map((c, i) => `${i + 1}. ${[c.canh, moTaVi(c) || c.hanh_dong].filter(Boolean).join(' — ').slice(0, 260)}${c.loi_thoai?.trim() ? ` · lời: ${c.loi_thoai.slice(0, 140)}` : ''}${c.chu_man?.trim() ? ` · chữ màn: ${c.chu_man.slice(0, 80)}` : ''}`).join('\n').slice(0, 9000);
    const nguon = [tap0.brief && `Brief: ${tap0.brief}`, tap0.tom_tat && `Tóm tắt: ${tap0.tom_tat}`, !dien && tap0.kich_ban && `Kịch bản:\n${tap0.kich_ban.slice(0, 9000)}`, dien && `Các shot theo thứ tự:\n${dien}`].filter(Boolean).join('\n\n');
    if (!nguon.trim()) return { ok: false as const, loi: 'tập chưa có brief / kịch bản để tóm logline' };
    const r = await sinhJson({ schema: z.object({ logline: z.string() }), max_tokens: 400, ten: 'logline-tom-s2',
      system: 'Bạn tóm logline cho một tập phim. Logline = MỘT câu tiếng Việt có dấu (25–220 ký tự): ai (nhân vật chính) muốn gì, vướng gì, và chuyện kết thế nào — CHỈ dùng đúng những gì có trong các shot / kịch bản được đưa. CẤM thêm nhân vật, tình tiết, kết cục không có trong đó.',
      user: nguon, kiem: (d) => (d.logline.trim().length < 25 ? 'logline quá ngắn' : null) });
    if (!r.ok) return r;
    const db0 = getDb();
    if (db0) await ghiTienChu(db0, pid, `Tóm logline từ kịch bản · tập ${tap0.so}`, r.model, r.tokens);
    const ll = r.data.logline.trim();
    const pd = await docPhim(pid);
    if (!pd) return { ok: false as const, loi: 'không thấy phim' };
    const kt = docKinhThanh(pd.phim.kinh_thanh);
    const so = pd.tap.find((t) => t.id === tid)?.so;
    const series = kt.series?.dong_co && kt.series.tap.some((t) => t.so === so)
      ? { ...kt.series, tap: kt.series.tap.map((t) => (t.so === so ? { ...t, logline: ll } : t)) } : null;
    const moi = { ...kt, ...(series ? { series } : { logline: ll }) } as KinhThanh;
    const kq = await suaPhim(pid, { kinh_thanh: moi });
    return kq.ok ? { ok: true as const, bao: `Đã tóm logline từ kịch bản: ${ll.slice(0, 140)}` } : kq;
  },
});

/** 🛠 Máy sửa MỘT mục Quy trình chưa đạt (anh 30/11/2026: mọi cảnh báo phải có giải pháp AI đi kèm) — chọn đúng hàm sửa theo khoá mục (sua-quy-trinh.ts). */
export async function suaQtS2(phimId: number, tapId: number, key: string): Promise<{ ok: true; bao: string; qt: MucQt[] | null } | { ok: false; loi: string }> {
  const db = getDb(), me = await getCurrentUser();
  if (!db || !me || !(await laAdmin())) return { ok: false, loi: 'không có quyền' };
  const pid = Number(phimId), tid = Number(tapId);
  const qt = await quyTrinhTap(pid, tid);
  const m = qt?.find((x) => x.key === key);
  if (!m) return { ok: false, loi: `không thấy mục "${key}" trong quy trình tập này` };
  try {
    const kq = await suaMucQt(db, tid, me.email ?? '', m, hamSuaQt(pid, tid));
    return kq.ok ? { ...kq, qt: await quyTrinhTap(pid, tid) } : kq;
  } catch (e) { console.error('[studio2 máy sửa quy trình]', e); return { ok: false, loi: `lỗi máy chủ: ${e instanceof Error ? e.message : String(e)}` }; }
}

/** Mục để cho bước sinh của nó (ảnh, giọng, nhạc, clip: tốn tiền media, người dùng bấm có giá) — vòng tự sửa không đụng. */
const KHONG_TU_SUA = new Set(['keyframe', 'giong', 'mau_doi_tuong', 'mau_boi_canh', 'nhac', 'clip', 'xuat']);
/** thứ tự sửa: nền trước (ý tưởng, phong cách, kịch bản), người xem sau kịch bản, kỹ thuật cắt dựng cuối */
const THU_TU_SUA = ['brief', 'phong_cach', 'truyen', 'tham_khao', 'kich_ban', 'phan_canh', 'nguoi_xem', 'shot_list', 'sfx', 'chuyen_canh', 'tieng', 'logo'];
const thuSua = (k: string) => { const i = THU_TU_SUA.indexOf(k); return i < 0 ? 99 : i; };
const VIEC_TU_SUA = 'tu_sua_qt';

/** 🤖 Máy tự GẮN mẫu nhân vật / bối cảnh vào cảnh (anh 30/11/2026: "sao phải bấm lắm thế") — một lượt AI chữ rẻ: đọc các shot còn thiếu mẫu
 *  (thieuMau — cùng luật với cổng Quy trình) + danh sách mẫu của phim, trả tên mẫu cho từng shot, máy cộng vào xv_canh.nhan_vat (không gỡ mẫu đã gắn). */
async function ganMauTuDongDb(db: NonNullable<ReturnType<typeof getDb>>, pid: number, tid: number): Promise<{ ok: true; so: number } | { ok: false; loi: string }> {
  const nv = ((await db.execute(sql`SELECT id, ten, loai, mo_ta FROM xv_nhan_vat WHERE phim_id = ${pid} AND loai IN ('nhan_vat', 'boi_canh', 'san_pham', 'dao_cu')`)) as unknown as Row[])
    .map((r) => ({ id: Number(r.id), ten: String(r.ten ?? ''), loai: String(r.loai ?? '') as LoaiNhanVat, mo_ta: String(r.mo_ta ?? '') }));
  if (!nv.length) return { ok: true, so: 0 };
  const canh = ((await db.execute(sql`SELECT id, thu_tu, prompt_anh, hanh_dong, prompt_video, dan_dung, ky_thuat, nhan_vat FROM xv_canh WHERE tap_id = ${tid} ORDER BY thu_tu`)) as unknown as Row[])
    .map((r) => ({ id: Number(r.id), thu_tu: Number(r.thu_tu), prompt_anh: String(r.prompt_anh ?? ''), hanh_dong: String(r.hanh_dong ?? ''), prompt_video: String(r.prompt_video ?? ''), dan_dung: r.dan_dung, ky_thuat: (r.ky_thuat ?? {}) as Canh['ky_thuat'], nhan_vat: Array.isArray(r.nhan_vat) ? (r.nhan_vat as unknown[]).map(Number) : [] }));
  const thieu = canh.filter((c) => thieuMau(c as never, nv).some((x) => !x.startsWith('mô tả')));
  if (!thieu.length) return { ok: true, so: 0 };
  const KHUON = z.object({ gan: z.array(z.object({ shot: z.number(), mau: z.array(z.string()) })) });
  const r = await sinhJson({ schema: KHUON, max_tokens: 1500, ten: 'gan-mau-s2',
    system: 'Bạn là trợ lý đạo diễn. Với mỗi shot, chọn các MẪU (nhân vật / sản phẩm / bối cảnh) CÓ MẶT TRONG KHUNG HÌNH của shot đó, chỉ chọn tên có trong danh sách mẫu, chép đúng tên. Mỗi shot chọn đúng MỘT bối cảnh (nơi chốn) khớp nhất. Shot có người thì chọn nhân vật đang hiện trong hình. Không chọn người chỉ được nhắc mà không có mặt. Trả JSON {"gan":[{"shot":số thứ tự,"mau":[tên…]}]}.',
    user: `MẪU CỦA PHIM:\n${nv.map((v) => `- ${v.ten} (${v.loai === 'boi_canh' ? 'bối cảnh' : v.loai === 'nhan_vat' ? 'nhân vật' : 'đồ vật'}): ${v.mo_ta.slice(0, 160)}`).join('\n')}\n\nSHOT:\n${thieu.map((c) => `#${c.thu_tu}: ${c.prompt_anh.slice(0, 500)} | hành động: ${c.hanh_dong.slice(0, 300)}`).join('\n')}` });
  if (!r.ok) return { ok: false, loi: r.loi };
  const theoTen = new Map(nv.map((v) => [v.ten.trim().toLowerCase(), v]));
  let so = 0;
  for (const g of r.data.gan) {
    const c = thieu.find((x) => x.thu_tu === g.shot);
    if (!c) continue;
    const moi = g.mau.map((t) => theoTen.get(t.trim().toLowerCase())).filter((v): v is (typeof nv)[number] => !!v);
    const coBoiCanh = nv.some((v) => v.loai === 'boi_canh' && c.nhan_vat.includes(v.id));
    const them = moi.filter((v, i) => !c.nhan_vat.includes(v.id) && !(v.loai === 'boi_canh' && (coBoiCanh || moi.findIndex((x) => x.loai === 'boi_canh') !== i))).map((v) => v.id);
    if (!them.length) continue;
    await db.execute(sql`UPDATE xv_canh SET nhan_vat = ${JSON.stringify([...c.nhan_vat, ...them])}::jsonb, updated_at = now() WHERE id = ${c.id}`);
    so++;
  }
  return { ok: true, so };
}

/** 🤖 MÁY TỰ SỬA nội dung nó vừa sinh (anh 30/11/2026: "nội dung mày sinh ra mà lỗi thì phải tự mà sửa") — chạy nền ngay sau viết kịch bản / tách cảnh:
 *  tối đa 3 vòng, mỗi vòng tính lại Quy trình, mọi mục chữ chưa đạt đi qua đúng hàm sửa của nó (suaMucQt), mục người xem thì máy thử người xem rồi sửa theo.
 *  Mục ảnh / giọng / nhạc / clip để nguyên cho bước sinh có giá. Bước cuối ghi bản tóm tắt vào dòng việc nền (docViecNen › buoc). */
export async function tuSuaTapS2(phimId: number, tapId: number): Promise<{ ok: true; viec: number } | { ok: false; loi: string }> {
  const db = getDb(), me = await getCurrentUser();
  if (!db || !me || !(await laAdmin())) return { ok: false, loi: 'không có quyền' };
  const pid = Number(phimId), tid = Number(tapId);
  const cu = await docViecNenDb(db, { tapId: tid, viec: VIEC_TU_SUA });
  if (cu?.trang_thai === 'chay') return { ok: true, viec: cu.id };
  const viec = await chayViecNen(db, { phimId: pid, tapId: tid, viec: VIEC_TU_SUA, nhan: 'Máy tự làm phần chữ của tập' }, async (buoc) => {
    const daLam: string[] = [], hong = new Map<string, string>(), lanSua = new Map<string, number>();
    // anh 30/11/2026: "sau khi nhập tên phim thì phải nhìn thấy mọi phần của phim, không bấm từng nút như công nhân" → phần chữ chạy liền một mạch:
    // có ý tưởng mà chưa có kịch bản → máy viết; có kịch bản mà chưa có cảnh → máy tách; rồi vòng tự sửa bên dưới. Phần chữ rẻ (vài trăm đồng / tập).
    const t0 = ((await db.execute(sql`SELECT t.brief, t.kich_ban, t.thoi_luong_s, (SELECT count(*) FROM xv_canh c WHERE c.tap_id = t.id)::int AS so_canh FROM xv_tap t WHERE t.id = ${tid}`)) as unknown as Row[])[0];
    if (!t0) return { ok: false, loi: 'không thấy tập' };
    const giay = Number(t0.thoi_luong_s) || 45;
    if (!String(t0.kich_ban ?? '').trim()) {
      if (!String(t0.brief ?? '').trim()) return { ok: false, loi: 'tập chưa có ý tưởng: gõ video nói về gì rồi máy làm tiếp' };
      await buoc('Đang viết kịch bản…');
      const v = await vietKichBanTap(tid, String(t0.brief), giay, undefined, true);   // máy tự làm: đấu ý tưởng + sổ sự thật + chống lặp giữa các tập
      if (!v.ok) return { ok: false, loi: `viết kịch bản: ${v.loi}` };
      daLam.push('Viết kịch bản');
    }
    if (!Number(t0.so_canh) || daLam.length) {
      await buoc('Đang tách kịch bản thành cảnh…');
      let c = await tachCanhTapDb(db, tid, 0, me.email ?? '', giay);
      if (!c.ok) { await buoc('Tách cảnh hỏng một lần, máy tách lại…'); c = await tachCanhTapDb(db, tid, 0, me.email ?? '', giay); }   // lỗi mô hình lẻ (JSON sai khuôn, 0 shot) thường hết ở lượt hai
      if (!c.ok) return { ok: false, loi: `tách cảnh: ${c.loi}` };
      daLam.push(`Tách ${c.data} cảnh`);
    }
    // Mẫu nhân vật / bối cảnh: chưa có thì máy đề xuất (chữ, rẻ), rồi tự gắn vào cảnh — ảnh mẫu (tốn tiền) để cho bước sinh có báo giá
    const soMau = Number(((await db.execute(sql`SELECT count(*)::int AS n FROM xv_nhan_vat WHERE phim_id = ${pid} AND loai IN ('nhan_vat', 'boi_canh')`)) as unknown as Row[])[0]?.n ?? 0);
    if (!soMau) {
      await buoc('Đang đề xuất nhân vật, bối cảnh…');
      const a = await goiYAIBoAnchor(pid);
      if (a.ok) daLam.push(`Đề xuất ${a.data} nhân vật / bối cảnh`); else hong.set('mau_doi_tuong', a.loi);
    }
    for (let lan = 1; lan <= 2; lan++) {
      await buoc('Đang gắn nhân vật, bối cảnh vào từng cảnh…');
      const g = await ganMauTuDongDb(db, pid, tid);
      if (!g.ok) { hong.set('mau_boi_canh', g.loi); continue; }
      if (!g.so) break;
      daLam.push(`Gắn mẫu vào ${g.so} cảnh`);
    }
    let daVa = false, soVietLai = 0;
    // viết lại kịch bản theo người xem: góp ý lần thử cuối → viết lại → tách cảnh lại → gắn mẫu lại
    const vietLaiTheoNguoiXem = async (id: number, s: number): Promise<{ ok: true; so: number } | { ok: false; loi: string }> => {
      const r = ((await db.execute(sql`SELECT brief, thu_nguoi_xem FROM xv_tap WHERE id = ${id}`)) as unknown as Row[])[0];
      const nx = (r?.thu_nguoi_xem ?? {}) as { diem?: number; ke_lai?: string; lech?: string; cho_kho?: { van_de?: string }[] };
      // KHÔNG đưa lời người xem kể lại cốt bản cũ: nó neo bản mới vào đúng tình tiết bịa cũ (8659). Chỉ đưa loại lỗi, và nói rõ tên/tình tiết trong đó là của bản cũ.
      const gopY = [`BẢN TRƯỚC NGƯỜI XEM THỬ CHỈ HIỂU ${nx.diem ?? '?'}/10 — bản đó HỎNG, không phải khung để giữ. Viết lại từ BRIEF, không dựa cốt / nhân vật / bối cảnh của bản trước.`,
        (nx.cho_kho ?? []).length ? `Kiểu lỗi người xem vấp ở bản trước (tên nhân vật / tình tiết nhắc trong đây là của BẢN CŨ, không bắt buộc giữ — chỉ tránh lặp lại KIỂU lỗi):\n${(nx.cho_kho ?? []).map((c) => `- ${c.van_de ?? ''}`).join('\n')}` : '',
        `Viết lại CẢ kịch bản từ đầu, gọn hơn, đúng ngân sách ${s} giây, khắc phục đúng các chỗ vấp trên — không vá thêm chi tiết vào bản cũ. Vấp vì shot quá dày / đổi ý đột ngột = truyện quá nhiều tình tiết cho ${s} giây: BỎ bớt nhân vật phụ và tình tiết phụ, đừng nhồi thêm thoại.`].filter(Boolean).join('\n');
      const v = await vietKichBanTap(id, String(r?.brief ?? ''), s, gopY);
      if (!v.ok) return { ok: false, loi: `viết lại kịch bản: ${v.loi}` };
      await buoc('Đang tách kịch bản mới thành cảnh…');
      let c = await tachCanhTapDb(db, id, 0, me.email ?? '', s);
      if (!c.ok) c = await tachCanhTapDb(db, id, 0, me.email ?? '', s);
      if (!c.ok) return { ok: false, loi: `tách cảnh bản viết lại: ${c.loi}` };
      for (let k = 0; k < 2; k++) { const g = await ganMauTuDongDb(db, pid, id); if (!g.ok || !g.so) break; }
      // logline = "ý tác giả" người xem so khớp; để logline của bản cũ thì bản mới bị chấm "lệch ý" dù kể rõ (tập 8672 viết lại lần 1: 5/10 vì so với logline cũ)
      await buoc('Đang tóm lại logline theo kịch bản mới…');
      const ll = await hamSuaQt(pid, id).goiLogline();
      if (!ll.ok) return { ok: false, loi: `tóm logline bản viết lại: ${ll.loi}` };
      return { ok: true, so: c.data };
    };
    for (let vong = 1; vong <= 6; vong++) {
      const qt = await quyTrinhTap(pid, tid);
      if (!qt) return { ok: false, loi: 'studio không tính được quy trình của tập' };
      const can = qt.filter((m) => !m.ok && !KHONG_TU_SUA.has(m.key) && (lanSua.get(m.key) ?? 0) < 3)
        .sort((a, b) => thuSua(a.key) - thuSua(b.key));
      if (!can.length) break;
      for (const m0 of can) {
        const m = (await quyTrinhTap(pid, tid))?.find((x) => x.key === m0.key);   // mục trước vừa sửa có thể đã kéo mục này đạt / đổi chỗ thiếu
        if (!m || m.ok) continue;
        lanSua.set(m.key, (lanSua.get(m.key) ?? 0) + 1);
        await buoc(`Vòng ${vong}/6 · đang sửa: ${m.ten}`);
        try {
          if (m.key === 'nguoi_xem') {
            // chưa thử / kịch bản đã đổi sau lần thử → máy thử lại; thử xong còn chỗ vấp → sửa theo người xem
            const t = await thuNguoiXemTap(tid);
            if (!t.ok) { hong.set(m.key, t.loi); continue; }
            if (t.data.dat) { hong.delete(m.key); daLam.push(`Người xem: máy thử lại, đạt (${t.data.diem}/10)`); continue; }
            // vá từng shot chỉ hợp khi gần đạt; điểm thấp = truyện hỏng ở gốc (quá nhiều chuyện cho thời lượng, chưa gài, kết hở) —
            // vá thêm shot làm tập dài thêm và không hội tụ (tập 8672: 3 vòng vá đứng 4–5/10, 45 giây cho tập 30 giây) → viết lại kịch bản theo góp ý
            let dat = false;
            if (t.data.diem >= 7 && !daVa) {
              daVa = true;
              const s = await suaTheoNguoiXem(tid);
              if (!s.ok) { hong.set(m.key, s.loi); continue; }
              daLam.push(`Người xem: sửa ${s.data.sua} shot, thêm ${s.data.them}`);
              const t2 = await thuNguoiXemTap(tid);   // thử lại NGAY trên bản vừa sửa
              if (!t2.ok) { hong.set(m.key, t2.loi); continue; }
              dat = t2.data.dat;
              if (dat) { hong.delete(m.key); daLam.push(`Người xem sau khi sửa: đạt (${t2.data.diem}/10)`); }
            }
            if (!dat && soVietLai < 2) {
              soVietLai++;
              await buoc(`Người xem chưa hiểu (${t.data.diem}/10) — máy viết lại kịch bản theo góp ý (lần ${soVietLai}/2)…`);
              const v = await vietLaiTheoNguoiXem(tid, giay);
              if (!v.ok) { hong.set(m.key, v.loi); continue; }
              daLam.push(`Viết lại kịch bản theo người xem (${t.data.diem}/10), tách ${v.so} cảnh`);
              lanSua.clear(); lanSua.set('nguoi_xem', 1); daVa = false;   // kịch bản mới → mọi mục chữ được sửa lại từ đầu
              const t3 = await thuNguoiXemTap(tid);
              if (!t3.ok) hong.set(m.key, t3.loi); else if (t3.data.dat) { hong.delete(m.key); daLam.push(`Người xem bản viết lại: đạt (${t3.data.diem}/10)`); }
              else hong.set(m.key, `bản viết lại người xem chấm ${t3.data.diem}/10`);
            }
          } else {
            const r = await suaMucQt(db, tid, me.email ?? '', m, hamSuaQt(pid, tid));
            if (!r.ok) { hong.set(m.key, r.loi); continue; }
            daLam.push(`${m.ten}: ${r.bao}`);
            // báo thật: hàm sửa trả ok chưa chắc mục đã xanh — tính lại, còn đỏ thì ghi đúng chỗ còn thiếu (vòng sau thử tiếp)
            const sau = (await quyTrinhTap(pid, tid))?.find((x) => x.key === m.key);
            if (sau && !sau.ok) hong.set(m.key, `sửa xong vẫn chưa đạt: ${sau.thieu[0] ?? sau.ten}`); else hong.delete(m.key);
          }
        } catch (e) { hong.set(m.key, e instanceof Error ? e.message : String(e)); }
      }
    }
    // sửa phân cảnh / shot ở cuối vòng làm lần thử người xem cũ lỗi thời → thử lại một lượt trên bản cuối (chữ, rẻ)
    const nxCuoi = (await quyTrinhTap(pid, tid))?.find((x) => x.key === 'nguoi_xem');
    if (nxCuoi && !nxCuoi.ok) {
      await buoc('Đang cho người xem thử bản cuối…');
      try { const t = await thuNguoiXemTap(tid); if (!t.ok) hong.set('nguoi_xem', t.loi); else if (t.data.dat) { hong.delete('nguoi_xem'); daLam.push(`Người xem thử bản cuối: đạt (${t.data.diem}/10)`); } }
      catch (e) { hong.set('nguoi_xem', e instanceof Error ? e.message : String(e)); }
    }
    const cuoi = (await quyTrinhTap(pid, tid)) ?? [];
    const conChu = cuoi.filter((m) => !m.ok && !KHONG_TU_SUA.has(m.key));
    const conMedia = cuoi.filter((m) => !m.ok && KHONG_TU_SUA.has(m.key)).map((m) => m.ten);
    const tom = [`Máy tự sửa xong: ${daLam.length} lượt sửa, ${cuoi.filter((m) => m.ok).length}/${cuoi.length} mục đạt.`,
      conChu.length ? `Còn ${conChu.length} mục máy chưa tự sửa được: ${conChu.map((m) => `${m.ten}${hong.get(m.key) ? ` (${hong.get(m.key)!.slice(0, 140)})` : ''}`).join('; ')}.` : '',
      conMedia.length ? `Bước kế là sinh: ${conMedia.join(', ')}.` : ''].filter(Boolean).join(' ');
    await buoc(tom);
    console.log(`[tự sửa tập ${tid}]`, tom, daLam);
    return { ok: true };
  });
  return { ok: true, viec };
}
dangKyChayTiep(VIEC_TU_SUA, tuSuaTapS2);   // deploy giữa chừng → studio tự chạy tiếp khi khởi động (instrumentation.ts), không cần ai mở trang

/** Các mẫu phim dựng sẵn (mau.ts) cho hộp "Tạo video mới" của Studio 2: tạo từ mẫu = taoPhimMau(key). */
export async function dsMauPhim(): Promise<{ key: string; nhan: string; loai: string; ten: string; mo_ta: string; so_tap: number }[]> {
  if (!(await laAdmin())) return [];
  return MAU_PHIM.map((m) => ({ key: m.key, nhan: m.nhan, loai: m.loai, ten: m.ten, mo_ta: m.mo_ta, so_tap: m.tap.length }));
}

// ── Studio 2 · nhịp 5 + 6 (anh 20/11/2026 "làm đến nhịp 6"): ai đang dùng, phim của ai, tạo phim theo gói thể loại / template, cấp quyền cho đội ──────────

/** Người đang đăng nhập + quyền Studio 2 của họ (quản trị: đủ quyền). */
export async function toiS2(): Promise<{ id: number; ten: string; role: string; quyen: QuyenS2; chi_xem: number[] } | null> {
  const me = await getCurrentUser();
  if (!me) return null;
  const qt = me.role === 'admin';   // chi_xem: phim người khác chia sẻ để XEM cho người này (xv_s2_chia_se) — trang khoá sửa, chỉ cho "Nhân bản để sửa"
  return { id: me.id, ten: me.displayName || me.email, role: me.role, quyen: qt ? { dung: true, sinh: true } : await quyenCua(me.id), chi_xem: qt ? [] : await phimChiaSeCho(me.id) };
}

/** CREDITS (anh 20/11/2026): 1 credit = 0,1 cent tiền thật. Mọi người hiện KHÔNG GIỚI HẠN; credit đã dùng = tổng chi_phi_cents × 10 của việc xv_job mà các lượt
 *  bước tốn tiền của người đó sinh ra (sổ xv_s2_luot, khoảng job_tu..job_den, cùng phim). Việc chạy nền tính tiền sau thì số tự lên khi việc xong. */
const CREDIT_SQL = (dk: ReturnType<typeof sql>) => sql`SELECT l.user_id, max(l.email) AS email, count(*)::int AS luot,
    coalesce(sum((SELECT sum(j.chi_phi_cents) FROM xv_job j WHERE j.id > l.job_tu AND j.id <= l.job_den
      AND coalesce(j.phim_id, (SELECT t.phim_id FROM xv_canh c JOIN xv_tap t ON t.id = c.tap_id WHERE c.id = j.canh_id)) IS NOT DISTINCT FROM l.phim_id)), 0)::float AS cents,
    max(l.created_at) AS luc
  FROM xv_s2_luot l WHERE l.tien AND l.ok AND l.job_tu IS NOT NULL AND ${dk} GROUP BY l.user_id`;
export type CreditS2 = { khong_gioi_han: true; da_dung: number; luot: number };
export async function creditS2(): Promise<CreditS2 | null> {
  const me = await getCurrentUser(), db = getDb();
  if (!me || !db) return null;
  const r = (await db.execute(CREDIT_SQL(sql`l.user_id = ${me.id}`))) as unknown as Record<string, unknown>[];
  return { khong_gioi_han: true, da_dung: Math.ceil(Number(r[0]?.cents ?? 0) * 10), luot: Number(r[0]?.luot ?? 0) };
}
/** quản trị: credit đã dùng của từng người (kèm tiền thật) */
export async function soCreditS2(): Promise<{ user_id: number; email: string; luot: number; credit: number; cents: number; luc: string }[]> {
  const me = await getCurrentUser(), db = getDb();
  if (!me || me.role !== 'admin' || !db) return [];
  const r = (await db.execute(CREDIT_SQL(sql`true`))) as unknown as Record<string, unknown>[];
  return r.map((x) => ({ user_id: Number(x.user_id), email: String(x.email ?? ''), luot: Number(x.luot), cents: Number(x.cents), credit: Math.ceil(Number(x.cents) * 10), luc: x.luc ? new Date(String(x.luc)).toISOString() : '' })).sort((a, b) => b.credit - a.credit);
}

/** LỆNH AI (anh 20/11/2026): một ô chat cho đối tượng đang chọn. Máy đọc dữ liệu đối tượng, mô hình rẻ (cổng /api/ai) trả DANH SÁCH VIỆC theo khuôn;
 *  việc sửa chữ (không tốn tiền) chạy luôn và trả giá trị cũ để hoàn tác; việc sinh lại (tốn credit) chỉ trả thành ĐỀ XUẤT, người dùng bấm xác nhận
 *  mới gọi sinhLaiCanhS2 / sinhAmS2 qua đường ghi có kiểm quyền. Mã cảnh / tập luôn lấy từ ngữ cảnh máy chủ đã kiểm, không bao giờ lấy từ mô hình. */
export type DoiTuongAi = { loai: 'canh' | 'giong' | 'td' | 'nhac' | 'tap' | 'mau'; canhId?: number | null; mauId?: number | null };
export type ViecAi = { loai: string; truong?: string; cu?: unknown; moi?: unknown; hien?: string; canhId?: number; tapId?: number; nhanVatId?: number; mauId?: number; ten?: string; loai_tp?: string; yeu_cau?: string; nhan: string };
const TRUONG_CANH: Record<string, 'so' | 'chu'> = { hanh_dong_vi: 'chu', goc_may: 'chu', chu_man: 'chu', thoi_luong_s: 'so', cam_xuc: 'so', am_thanh: 'chu' };
const TRUONG_TAP = new Set(['ten', 'tom_tat', 'nhac_mo_ta']);
const VIEC_THEO_LOAI: Record<DoiTuongAi['loai'], string[]> = {
  canh: ['sua_canh', 'gan_nhan_vat', 'them_thanh_phan', 'bo_thanh_phan', 've_mau', 'tao_nhan_vat', 'sinh_lai_anh', 'sinh_lai_clip'], giong: ['sua_thoai', 'sinh_lai_giong'], td: ['sua_canh', 'sinh_td'], nhac: ['sua_tap', 'sinh_nhac'], tap: ['sua_tap', 'sinh_nhac'], mau: ['sua_mau', 've_mau'] };
const TEN_TRUONG: Record<string, string> = { hanh_dong_vi: 'mô tả hành động', goc_may: 'góc máy', chu_man: 'chữ trên màn', thoi_luong_s: 'thời lượng (giây)', cam_xuc: 'cảm xúc 1–10',
  am_thanh: 'tiếng động', ten: 'tên tập', tom_tat: 'tóm tắt', nhac_mo_ta: 'mô tả nhạc nền' };
const LOAI_CAU = ['lenh', 'hoi_dung', 'kien_thuc', 'bao_loi'] as const;
export type LoaiCauAi = (typeof LOAI_CAU)[number];
const TEN_LOAI: Record<string, string> = { boi_canh: 'bối cảnh', dao_cu: 'đạo cụ', cau_kien: 'chi tiết', san_pham: 'sản phẩm', phong_cach: 'phong cách' };
export async function lenhAiS2(phimId: number, tapId: number, doiTuong: DoiTuongAi, cau: string, lichSu: { ai: 'nguoi' | 'may'; chu: string }[] = []):
  Promise<{ ok: true; tra_loi: string; da_lam: ViecAi[]; de_xuat: ViecAi[]; model: string; loai_cau: LoaiCauAi; ngoai_hd: boolean; chi_cho: ChoManS2 | null; chi_canh: number | null } | { ok: false; loi: string }> {
  const db = getDb(), me = await getCurrentUser(); if (!db || !me) return { ok: false, loi: 'không có quyền' };
  const pid = Number(phimId), tid = Number(tapId), loai = (VIEC_THEO_LOAI[doiTuong?.loai] ? doiTuong.loai : 'tap') as DoiTuongAi['loai'], hoi = String(cau ?? '').trim().slice(0, 1500);
  if (!hoi) return { ok: false, loi: 'chưa có câu lệnh' };
  const tap = ((await db.execute(sql`SELECT id, ten, tom_tat, brief, nhac_mo_ta, thoi_luong_s FROM xv_tap WHERE id = ${tid} AND phim_id = ${pid}`)) as unknown as Row[])[0];
  if (!tap) return { ok: false, loi: 'tập không thuộc phim này' };
  let cn: Row | null = null;
  if (loai !== 'tap' && loai !== 'nhac' && loai !== 'mau') {
    cn = ((await db.execute(sql`SELECT id, thu_tu, canh, goc_may, hanh_dong_vi, hanh_dong, thoai, loi_thoai, chu_man, am_thanh, thoi_luong_s, cam_xuc, nhan_vat, (keyframe_url IS NOT NULL) AS co_anh,
      (coalesce(video_cuoi_url, video_url) IS NOT NULL) AS co_clip FROM xv_canh WHERE id = ${Number(doiTuong.canhId)} AND tap_id = ${tid}`)) as unknown as Row[])[0] ?? null;
    if (!cn) return { ok: false, loi: 'cảnh không thuộc tập này' };
  }
  // đối tượng là MẪU của phim (nhân vật / đồ vật / sản phẩm / bối cảnh): sửa tên, mô tả, vẽ lại ảnh mẫu
  let mau: Row | null = null;
  if (loai === 'mau') {
    mau = ((await db.execute(sql`SELECT id, ten, loai, coalesce(mo_ta, '') AS mo_ta, jsonb_array_length(coalesce(anh_ref, '[]'::jsonb)) > 0 AS co_anh,
      (SELECT count(*) FROM xv_canh c2 JOIN xv_tap t2 ON t2.id = c2.tap_id WHERE t2.phim_id = ${pid} AND c2.nhan_vat @> to_jsonb(v.id))::int AS so_canh FROM xv_nhan_vat v WHERE id = ${Number(doiTuong.mauId)} AND phim_id = ${pid}`)) as unknown as Row[])[0] ?? null;
    if (!mau) return { ok: false, loi: 'mẫu không thuộc phim này' };
  }
  const nvIds = cn && Array.isArray(cn.nhan_vat) ? (cn.nhan_vat as unknown[]).map(Number).filter(Number.isFinite) : [];
  const nguoi = nvIds.length ? ((await db.execute(sql`SELECT id, ten, loai, left(coalesce(mo_ta, ''), 200) AS mo_ta FROM xv_nhan_vat WHERE id = ANY(${`{${nvIds.join(',')}}`}::int[])`)) as unknown as Row[]) : [];
  // dàn người của phim: AI chọn người có sẵn để gắn vào cảnh trước khi tính tới vẽ lại / tạo mới
  const dan = cn ? ((await db.execute(sql`SELECT id, ten, loai, left(coalesce(mo_ta, ''), 240) AS mo_ta, jsonb_array_length(coalesce(anh_ref, '[]'::jsonb)) > 0 AS co_anh,
    (SELECT count(*) FROM xv_canh c2 JOIN xv_tap t2 ON t2.id = c2.tap_id WHERE t2.phim_id = ${pid} AND c2.nhan_vat @> to_jsonb(v.id))::int AS so_canh FROM xv_nhan_vat v WHERE phim_id = ${pid} ORDER BY (loai = 'nhan_vat') DESC, id LIMIT 60`)) as unknown as Row[]) : [];
  const thoai = cn && Array.isArray(cn.thoai) ? (cn.thoai as { nhan_vat?: string; loi?: string; dien_xuat?: string }[]) : [];
  const ngCanh = mau ? { tap: { ten: tap.ten }, mau: { id: Number(mau.id), ten: mau.ten, loai: mau.loai, mo_ta: mau.mo_ta, co_anh_mau: mau.co_anh, so_canh_dung: Number(mau.so_canh) } }
    : loai === 'tap' || loai === 'nhac'
    ? { tap: { ten: tap.ten, tom_tat: tap.tom_tat, y_tuong: String(tap.brief ?? '').slice(0, 1500), nhac_mo_ta: tap.nhac_mo_ta, thoi_luong_s: tap.thoi_luong_s } }
    : { tap: { ten: tap.ten, tom_tat: tap.tom_tat }, canh: { so: Math.round(Number(cn!.thu_tu)), ten: String(cn!.canh ?? '').replace(/^\s*cảnh\s*\d+\s*[·:.-]?\s*/i, ''), goc_may: cn!.goc_may, hanh_dong_vi: cn!.hanh_dong_vi || cn!.hanh_dong, chu_man: cn!.chu_man,
        am_thanh: cn!.am_thanh, thoi_luong_s: cn!.thoi_luong_s, cam_xuc: cn!.cam_xuc, thanh_phan_trong_canh: nguoi.map((v) => ({ id: Number(v.id), ten: v.ten, loai: v.loai, mo_ta: v.mo_ta })), thu_vien_thanh_phan_cua_phim: dan.map((v) => ({ id: Number(v.id), ten: v.ten, loai: v.loai, mo_ta: v.mo_ta, co_anh_mau: v.co_anh, so_canh_dung: Number(v.so_canh) })), co_anh: cn!.co_anh, co_clip: cn!.co_clip,
        thoai: thoai.length ? thoai.map((t, i) => ({ dong: i, nguoi_noi: t.nhan_vat, loi: t.loi, dien_xuat: t.dien_xuat })) : [{ dong: 0, loi: cn!.loi_thoai }] } };
  const duoc = VIEC_THEO_LOAI[loai];
  const VIEC = z.object({ loai: z.enum(['sua_canh', 'sua_thoai', 'sua_tap', 'sua_mau', 'gan_nhan_vat', 'them_thanh_phan', 'bo_thanh_phan', 've_mau', 'tao_nhan_vat', 'sinh_lai_anh', 'sinh_lai_clip', 'sinh_lai_giong', 'sinh_td', 'sinh_nhac']),
    truong: z.enum(['', ...Object.keys(TRUONG_CANH), ...TRUONG_TAP, 'mo_ta'] as [string, ...string[]]), gia_tri: z.string(), dong: z.number(), yeu_cau: z.string(), nhan_vat_ids: z.array(z.number()), loai_tp: z.enum(['nhan_vat', 'dao_cu', 'san_pham', 'boi_canh']) });
  const KHUON = z.object({ loai_cau: z.enum(LOAI_CAU), ngoai_hd: z.boolean(), tra_loi: z.string(), hanh_dong: z.array(VIEC),
    chi_cho: z.enum(['', ...CHO_MAN_S2.map((c) => c[0])] as [string, ...string[]]), chi_canh: z.number() });
  // CÂU HỎI (anh 24/11/2026): hỏi cách dùng Studio 2 → trả lời từ sổ hướng dẫn; hỏi kiến thức làm video → trả lời theo cẩm nang gói của phim đang mở
  const pRow = ((await db.execute(sql`SELECT kinh_thanh->>'goi' AS goi FROM xv_phim WHERE id = ${pid}`)) as unknown as Row[])[0];
  const goi = pRow?.goi ? camNangGoi(String(pRow.goi)) : null;
  const system = `Bạn là trợ lý dựng video trong Studio 2. Người dùng đang chọn MỘT đối tượng (${loai === 'canh' ? 'một cảnh / keyframe' : loai === 'giong' ? 'lời đọc của một cảnh' : loai === 'td' ? 'tiếng động của một cảnh' : loai === 'nhac' ? 'nhạc nền của tập' : loai === 'mau' ? 'một MẪU của phim (nhân vật / đồ vật / sản phẩm / bối cảnh), ảnh mẫu dùng chung cho mọi cảnh có nó' : 'cả tập'}).
Đọc câu lệnh, trả JSON: tra_loi = một hai câu tiếng Việt có dấu, không xưng "tôi" (viết kiểu "Đã đổi …" / "Đề xuất …"), nói đã làm gì (hoặc hỏi lại nếu lệnh không rõ); hanh_dong = các việc cần làm, CHỈ dùng các loại: ${duoc.join(', ')}.
- sua_canh: truong là MỘT trong: ${Object.keys(TRUONG_CANH).map((k) => `${k} = ${TEN_TRUONG[k]}`).join('; ')}. Chọn đúng trường người dùng nói tới ("chữ trên màn" = chu_man, KHÔNG phải hanh_dong_vi). gia_tri = giá trị mới đầy đủ (số thì ghi số). ${loai === 'td' ? 'Ở đây chỉ dùng truong am_thanh.' : ''}
- sua_thoai: dong = số dòng thoại, gia_tri = câu mới đầy đủ (giữ ngôn ngữ gốc của câu).
- sua_tap: truong ∈ {ten, tom_tat, nhac_mo_ta}, gia_tri = giá trị mới.
- Đổi NGƯỜI trong cảnh (giới tính, tuổi, dân tộc, thay người khác): người trong hình theo ẢNH MẪU của nhân vật gắn vào cảnh, câu thêm không đổi được người. Tự xử theo thứ tự, rồi LUÔN kèm sinh_lai_anh cho cảnh:
  Trước hết liệt kê đặc điểm người dùng đòi (vd: nữ). Một nhân vật chỉ HỢP khi mo_ta của nó GHI RÕ đúng các đặc điểm đó; mo_ta không nói, nói chung chung hay "không nhấn mạnh giới tính" = KHÔNG hợp.
  1. Trong thu_vien_thanh_phan_cua_phim (loai nhan_vat) có người HỢP → gan_nhan_vat, nhan_vat_ids = id các NGƯỜI sẽ có trong cảnh (thay hết người cũ; thành phần không phải người giữ nguyên).
  2. Người đang gắn ở cảnh sai ngoại hình VÀ (so_canh_dung ≤ 1 HOẶC người dùng nói sửa nhân vật đó cho cả phim) → ve_mau, nhan_vat_ids = [id người đó], yeu_cau = ngoại hình mới (tiếng Việt, cụ thể: giới tính, tuổi, tóc, trang phục có màu). tra_loi nhắc mọi cảnh dùng nhân vật này sẽ theo ảnh mẫu mới.
  3. Còn lại (kể cả khi người gần đúng đang dùng ở nhiều cảnh khác) → tao_nhan_vat, loai_tp = nhan_vat, gia_tri = tên ngắn 1–3 chữ (vd "Lan", "Cô gái"), yeu_cau = mô tả ngoại hình đầy đủ suy từ cảnh + lệnh (tiếng Việt). Nhân vật mới tự gắn vào cảnh thay người cũ.
- THÊM / BỚT một ĐỐI TƯỢNG (đồ vật, sản phẩm, bối cảnh) trong ảnh — luôn kèm sinh_lai_anh, yeu_cau nói rõ thêm / bỏ cái gì, đặt ở đâu:
  · Bớt thứ đang có trong thanh_phan_trong_canh → bo_thanh_phan, nhan_vat_ids = [id] (ảnh mẫu của nó thôi được gửi cho model).
  · Thêm thứ có trong thu_vien_thanh_phan_cua_phim → them_thanh_phan, nhan_vat_ids = [id].
  · Thêm thứ chưa có: xuất hiện lại ở cảnh khác hoặc phải giống hệt (sản phẩm, đạo cụ chính) → tao_nhan_vat với loai_tp = dao_cu / san_pham / boi_canh; vật phụ chỉ trong cảnh này → chỉ sinh_lai_anh.
  · Người dùng nói rõ "đạo cụ hoá / thành đạo cụ / thành sản phẩm / thành bối cảnh / thêm vào thư viện" một vật (đang có trong ảnh hoặc mới) → LUÔN tao_nhan_vat với loai_tp tương ứng (mặc định dao_cu), gia_tri = tên ngắn, yeu_cau = mô tả vật giống hệt trong ảnh hiện tại; thứ tự này đè luật "vật phụ" ở trên; vật đã nằm trong ảnh thì KHÔNG kèm sinh_lai_anh. Vật đã có trong thanh_phan_trong_canh → không làm gì, tra_loi nói đã có, không cần tạo. Vật có trong thu_vien_thanh_phan_cua_phim → them_thanh_phan thay vì tạo trùng.
  · Bớt thứ model tự vẽ (không nằm trong thanh_phan_trong_canh) → chỉ sinh_lai_anh, yeu_cau = "bỏ <vật>".
  Bước 2 và 3 tốn credit (vẽ một ảnh mẫu); tra_loi nói rõ chạy thẻ nhân vật trước, ảnh mẫu xong rồi mới chạy thẻ sinh lại keyframe.
${loai === 'mau' ? `- sua_mau: truong là ten (tên mẫu, ngắn) hoặc mo_ta (mô tả hình dáng mà máy vẽ ảnh mẫu theo); gia_tri = giá trị mới ĐẦY ĐỦ. Sửa mo_ta thì viết lại cả mô tả cho cụ thể: hình dáng, màu, chữ / logo in trên đó (ghi nguyên văn), chất liệu.
- ve_mau: vẽ lại ảnh mẫu (tốn credit), yeu_cau = ý ngắn cho lượt vẽ (tiếng Việt). Người dùng muốn ẢNH mẫu khác đi → LUÔN sua_mau mo_ta trước (mô tả mới) rồi ve_mau. Chỉ đổi tên thì không cần vẽ lại.
` : ''}- sinh_lai_anh / sinh_lai_clip / sinh_lai_giong / sinh_td / sinh_nhac: tốn credit, chỉ đề xuất khi người dùng muốn hình / clip / giọng / âm thanh khác đi; yeu_cau = mô tả ngắn cái cần khác (tiếng Việt).
Gọi cảnh bằng "cảnh <so>" (so trong NGỮ CẢNH), không lấy số trong tên cảnh. Trường không dùng để chuỗi rỗng, dong = 0, nhan_vat_ids = []. Không bịa dữ liệu ngoài ngữ cảnh.

PHÂN LOẠI CÂU (loai_cau) — làm TRƯỚC mọi thứ:
- lenh: người dùng muốn đổi đối tượng đang chọn (sửa chữ, gắn người, sinh lại…). Xử như trên.
- hoi_dung: hỏi CÁCH DÙNG Studio 2 (nút nào, ở đâu, tốn credit không, sao không bấm được). Trả lời CHỈ từ HƯỚNG DẪN STUDIO 2 bên dưới: chỉ đúng tên nút + chỗ nằm, 1–4 câu. HƯỚNG DẪN không nói tới → ngoai_hd = true, tra_loi nói thẳng sổ hướng dẫn chưa có, mời bấm "Hỏi đội"; KHÔNG đoán tên nút / chức năng. hanh_dong = [].
- kien_thuc: hỏi kiến thức làm video (móc câu, nhịp, góc máy, độ dài, khung truyện, cách viết lời…). Trả lời ngắn (2–5 câu), áp vào ĐÚNG phim / tập / cảnh đang mở và CẨM NANG GÓI nếu có (nêu bước / luật của gói). Người dùng muốn áp luôn thì chỉ đưa việc sinh_* làm đề xuất; KHÔNG dùng sua_* — muốn sửa thì người dùng gõ lệnh. Câu ngoài làm video → ngoai_hd = true, nói không thuộc phạm vi.
- bao_loi: người dùng báo lỗi / máy chạy sai / nút hỏng / kết quả lạ. KHÔNG tự sửa, hanh_dong = []; tra_loi tóm lỗi một câu, nếu HƯỚNG DẪN có cách xử thì chỉ cách đó, rồi mời bấm "Gửi thành góp ý" để đội xử. ngoai_hd = true.
ngoai_hd = false trừ các trường hợp ghi ở trên.
chi_cho: câu hoi_dung hỏi một nút / chỗ cụ thể (hoặc bao_loi về một nút) → điền khoá của CHỖ đó, màn sẽ tự mở tới và tô sáng; tra_loi khi đó nói "Đã mở tới …" + chỗ nằm; màn đã tự chuyển bản, mở widget / tab và chọn sẵn cảnh, nên KHÔNG bảo người dùng tự chọn cảnh hay tự mở tab. Không có chỗ khớp hoặc câu khác → chuỗi rỗng. chi_canh = số cảnh người dùng nhắc tới (vd "cảnh 3" → 3), không nhắc → 0.
CHỖ: ${CHO_MAN_S2.map(([k, t]) => `${k} = ${t}`).join('; ')}

HƯỚNG DẪN STUDIO 2:
${HUONG_DAN_S2}
${goi ? `\nCẨM NANG GÓI CỦA PHIM NÀY (${goi.ten}):\n${JSON.stringify({ mo_ta: goi.mo_ta, ti_le: goi.ti_le, do_dai_s: goi.do_dai_s, khung: goi.khung, luat: goi.luat })}` : ''}`;
  const user = `NGỮ CẢNH:\n${JSON.stringify(ngCanh)}\n\n${lichSu.slice(-6).map((m) => `${m.ai === 'nguoi' ? 'Người dùng' : 'Bạn'}: ${String(m.chu).slice(0, 400)}`).join('\n')}\nNgười dùng: ${hoi}`;
  const r = await sinhJson({ schema: KHUON, system, user, max_tokens: 6000, ten: 'lenh-ai-s2' });   // 1500 bị cắt giữa chừng khi lệnh nhiều việc (01/12/2026)
  if (!r.ok) return { ok: false, loi: `máy AI chưa trả lời được: ${r.loi}` };
  const da_lam: ViecAi[] = [], de_xuat: ViecAi[] = [], vaCanh: Record<string, unknown> = {}, vaTap: Record<string, unknown> = {}; let thoaiMoi: typeof thoai | null = null;
  const ghiChu: string[] = [];   // câu báo thay lời model khi máy chặn tạo trùng
  const vaMau: Record<string, string> = {};
  const loaiCau: LoaiCauAi = r.data.loai_cau, ngoaiHd = !!r.data.ngoai_hd || loaiCau === 'bao_loi';
  // câu hỏi / báo lỗi KHÔNG sửa gì: hỏi cách dùng + báo lỗi bỏ hết việc; kiến thức chỉ giữ thẻ sinh lại (người dùng xác nhận mới tốn credit)
  const viec = loaiCau === 'lenh' ? r.data.hanh_dong : loaiCau === 'kien_thuc' ? r.data.hanh_dong.filter((v) => v.loai.startsWith('sinh_')) : [];
  for (const v of viec.slice(0, 8)) {
    if (!duoc.includes(v.loai)) continue;
    if (v.loai === 'sua_canh' && cn && TRUONG_CANH[v.truong] && (loai !== 'td' || v.truong === 'am_thanh')) {
      const moi = TRUONG_CANH[v.truong] === 'so' ? Number(v.gia_tri) : v.gia_tri; if (TRUONG_CANH[v.truong] === 'so' && !Number.isFinite(moi)) continue;
      vaCanh[v.truong] = moi; da_lam.push({ loai: 'sua_canh', truong: v.truong, cu: cn[v.truong] ?? '', moi, canhId: Number(cn.id), nhan: `Sửa ${TEN_TRUONG[v.truong]} cảnh ${Math.round(Number(cn.thu_tu))}` });
    } else if (v.loai === 'sua_thoai' && cn && v.gia_tri.trim()) {
      if (thoai.length) { const i = Math.max(0, Math.min(thoai.length - 1, Math.round(v.dong))); thoaiMoi ??= thoai.map((t) => ({ ...t })); thoaiMoi[i].loi = v.gia_tri.trim(); }
      else { vaCanh.loi_thoai = v.gia_tri.trim(); }
    } else if (v.loai === 'sua_tap' && TRUONG_TAP.has(v.truong)) {
      vaTap[v.truong] = v.gia_tri; da_lam.push({ loai: 'sua_tap', truong: v.truong, cu: tap[v.truong] ?? '', moi: v.gia_tri, tapId: tid, nhan: `Sửa ${TEN_TRUONG[v.truong]} của tập` });
    } else if (v.loai === 'gan_nhan_vat' && cn) {
      const hop = new Map(dan.map((x) => [Number(x.id), String(x.ten)])), moiNg = [...new Set(v.nhan_vat_ids.map(Number))].filter((x) => hop.has(x)); if (!moiNg.length) continue;
      const laNg = new Set(nguoi.filter((x) => x.loai === 'nhan_vat').map((x) => Number(x.id))), moi = [...nvIds.filter((x) => !laNg.has(x)), ...moiNg];
      vaCanh.nhan_vat = moi; da_lam.push({ loai: 'sua_canh', truong: 'nhan_vat', cu: nvIds, moi, hien: moiNg.map((x) => hop.get(x)).join(', '), canhId: Number(cn.id), nhan: `Gắn nhân vật vào cảnh ${Math.round(Number(cn.thu_tu))}` });
    } else if ((v.loai === 'them_thanh_phan' || v.loai === 'bo_thanh_phan') && cn) {
      const ten = new Map(dan.map((x) => [Number(x.id), String(x.ten)])), cu = (vaCanh.nhan_vat as number[] | undefined) ?? nvIds, ids = [...new Set(v.nhan_vat_ids.map(Number))];
      const moi = v.loai === 'them_thanh_phan' ? [...cu, ...ids.filter((x) => ten.has(x) && !cu.includes(x))] : cu.filter((x) => !ids.includes(x)); if (moi.length === cu.length) continue;
      const doi = v.loai === 'them_thanh_phan' ? moi.filter((x) => !cu.includes(x)) : cu.filter((x) => !moi.includes(x));
      vaCanh.nhan_vat = moi; da_lam.push({ loai: 'sua_canh', truong: 'nhan_vat', cu: nvIds, moi, hien: doi.map((x) => ten.get(x) ?? `#${x}`).join(', '), canhId: Number(cn.id), nhan: `${v.loai === 'them_thanh_phan' ? 'Thêm vào' : 'Bỏ khỏi'} cảnh ${Math.round(Number(cn.thu_tu))}` });
    } else if (v.loai === 'sua_mau' && mau && (v.truong === 'ten' || v.truong === 'mo_ta') && v.gia_tri.trim()) {
      const moi = v.gia_tri.trim().slice(0, v.truong === 'ten' ? 60 : 1200); if (moi === String(mau[v.truong] ?? '')) continue;
      vaMau[v.truong] = moi; da_lam.push({ loai: 'sua_mau', truong: v.truong, cu: mau[v.truong] ?? '', moi, mauId: Number(mau.id), nhan: `Sửa ${v.truong === 'ten' ? 'tên' : 'mô tả'} mẫu ${String(mau.ten)}` });
    } else if (v.loai === 've_mau' && mau) {
      if (de_xuat.some((x) => x.loai === 've_mau')) continue;
      de_xuat.push({ loai: 've_mau', nhanVatId: Number(mau.id), mauId: Number(mau.id), tapId: tid, yeu_cau: v.yeu_cau.slice(0, 600), nhan: `Vẽ lại ảnh mẫu ${String(mau.ten)}` });
    } else if (v.loai === 've_mau' && cn) {
      const x = dan.find((d) => Number(d.id) === Number(v.nhan_vat_ids[0])); if (!x) continue;
      de_xuat.push({ loai: 've_mau', nhanVatId: Number(x.id), canhId: Number(cn.id), tapId: tid, yeu_cau: v.yeu_cau.slice(0, 600), nhan: `Vẽ lại ảnh mẫu ${String(x.ten)}` });
    } else if (v.loai === 'tao_nhan_vat' && cn && v.yeu_cau.trim()) {
      const ten = v.gia_tri.trim().split(/[,;.]/)[0].split(/\s+/).slice(0, 4).join(' ').slice(0, 30) || 'Nhân vật mới';   // tên ngắn: model hay nhét cả mô tả vào tên
      // đã có thành phần cùng loại, cùng tên trong thư viện phim → không tạo trùng: đã gắn cảnh thì báo không cần, chưa gắn thì gắn bản có sẵn
      const chuan = (x: unknown) => String(x ?? '').toLowerCase().normalize('NFC').replace(/\s+/g, ' ').trim(), cuTen = chuan(ten);
      const trung = dan.find((d) => d.loai === v.loai_tp && cuTen && (chuan(d.ten) === cuTen || chuan(d.ten).includes(cuTen) || cuTen.includes(chuan(d.ten))));
      if (trung) { const tid0 = Number(trung.id), cu = (vaCanh.nhan_vat as number[] | undefined) ?? nvIds;
        if (cu.includes(tid0)) { ghiChu.push(`${String(trung.ten)} đã là ${TEN_LOAI[v.loai_tp] ?? 'thành phần'} của phim và đã gắn vào cảnh này, không cần tạo lại.`); continue; }
        vaCanh.nhan_vat = [...cu, tid0]; da_lam.push({ loai: 'sua_canh', truong: 'nhan_vat', cu: nvIds, moi: vaCanh.nhan_vat, hien: String(trung.ten), canhId: Number(cn.id), nhan: `Thêm vào cảnh ${Math.round(Number(cn.thu_tu))}` });
        ghiChu.push(`${String(trung.ten)} đã có trong thư viện phim nên gắn bản có sẵn vào cảnh, không tạo mới.`); continue; }
      de_xuat.push({ loai: 'tao_nhan_vat', ten, loai_tp: v.loai_tp, canhId: Number(cn.id), tapId: tid, yeu_cau: v.yeu_cau.slice(0, 600), nhan: `Tạo ${v.loai_tp === 'nhan_vat' ? 'nhân vật' : TEN_LOAI[v.loai_tp]?.toLowerCase() ?? 'thành phần'} ${ten} cho cảnh ${Math.round(Number(cn.thu_tu))}` });
    } else if (v.loai.startsWith('sinh_')) {
      const nhan = { sinh_lai_anh: 'Sinh lại keyframe', sinh_lai_clip: 'Sinh lại clip', sinh_lai_giong: 'Đọc lại lời', sinh_td: 'Sinh lại tiếng động', sinh_nhac: 'Sinh lại nhạc nền' }[v.loai as 'sinh_td'];
      de_xuat.push({ loai: v.loai, canhId: cn ? Number(cn.id) : undefined, tapId: tid, yeu_cau: v.yeu_cau.slice(0, 600), nhan: cn ? `${nhan} cảnh ${Math.round(Number(cn.thu_tu))}` : nhan });
    }
  }
  // đổi người của cảnh mà chưa có thẻ vẽ lại keyframe → máy tự thêm (ảnh cảnh chỉ đổi người khi vẽ lại; không để model quên)
  // tạo đạo cụ / sản phẩm / bối cảnh từ ảnh đang có thì ảnh cảnh không đổi gì → không kèm vẽ lại
  if (cn && (de_xuat.some((x) => x.loai === 've_mau' || (x.loai === 'tao_nhan_vat' && x.loai_tp === 'nhan_vat')) || ('nhan_vat' in vaCanh && !ghiChu.length)) && !de_xuat.some((x) => x.loai === 'sinh_lai_anh'))
    de_xuat.push({ loai: 'sinh_lai_anh', canhId: Number(cn.id), tapId: tid, yeu_cau: '', nhan: `Sinh lại keyframe cảnh ${Math.round(Number(cn.thu_tu))}` });
  // mô tả mẫu đổi = ảnh mẫu cũ hết đúng → luôn có thẻ vẽ lại, vẽ theo mô tả mới (ý riêng bỏ trống để không đè mô tả)
  if (mau && vaMau.mo_ta) { const ve = de_xuat.filter((x) => x.loai === 've_mau'); if (ve.length) ve.forEach((x) => { x.yeu_cau = ''; });
    else de_xuat.push({ loai: 've_mau', nhanVatId: Number(mau.id), mauId: Number(mau.id), tapId: tid, yeu_cau: '', nhan: `Vẽ lại ảnh mẫu ${String(mau.ten)}` }); }
  if (mau && Object.keys(vaMau).length) { const k = await luuMauS2(pid, { id: Number(mau.id), ...vaMau }); if (!k.ok) return { ok: false, loi: `không sửa được mẫu: ${k.loi}` }; }
  if (thoaiMoi) { vaCanh.thoai = thoaiMoi; da_lam.push({ loai: 'sua_canh', truong: 'thoai', cu: thoai, moi: thoaiMoi, canhId: Number(cn!.id), nhan: `Sửa lời đọc cảnh ${Math.round(Number(cn!.thu_tu))}` }); }
  else if ('loi_thoai' in vaCanh) da_lam.push({ loai: 'sua_canh', truong: 'loi_thoai', cu: cn!.loi_thoai ?? '', moi: vaCanh.loi_thoai, canhId: Number(cn!.id), nhan: `Sửa lời đọc cảnh ${Math.round(Number(cn!.thu_tu))}` });
  if (cn && Object.keys(vaCanh).length) { const k = await suaCanh(Number(cn.id), vaCanh as Parameters<typeof suaCanh>[1]); if (k && (k as { ok?: boolean }).ok === false) return { ok: false, loi: `không sửa được cảnh: ${(k as { loi?: string }).loi}` }; }
  if (Object.keys(vaTap).length) { const k = await suaTap(tid, vaTap as Parameters<typeof suaTap>[1]); if (k && (k as { ok?: boolean }).ok === false) return { ok: false, loi: `không sửa được tập: ${(k as { loi?: string }).loi}` }; }
  return { ok: true, tra_loi: ghiChu.length ? ghiChu.join(' ') : r.data.tra_loi, da_lam, de_xuat, model: r.model, loai_cau: loaiCau, ngoai_hd: ngoaiHd,
    chi_cho: loaiCau !== 'lenh' && r.data.chi_cho ? (r.data.chi_cho as ChoManS2) : null, chi_canh: Number(r.data.chi_canh) > 0 ? Math.round(Number(r.data.chi_canh)) : null };
}

/** LỊCH SỬ LỆNH AI theo tập, trên máy chủ (anh 21/11/2026: mở ở máy khác phải thấy hết). Mỗi tin có id + u (số lần sửa);
 *  ghi = trộn theo id, bản u lớn hơn thắng, nên hai máy cùng ghi không đè mất tin của nhau. */
type TinAi = { id: string; ts?: number; u?: number } & Record<string, unknown>;
export async function docAiS2(tapId: number): Promise<{ ls: TinAi[] }> {
  const db = getDb(), me = await getCurrentUser(); if (!db || !me) return { ls: [] };
  const r = ((await db.execute(sql`SELECT ls FROM xv_s2_ai WHERE tap_id = ${Number(tapId)}`)) as unknown as Row[])[0];
  return { ls: Array.isArray(r?.ls) ? (r!.ls as TinAi[]) : [] };
}
export async function luuAiS2(tapId: number, ls: TinAi[]): Promise<{ ok: true; data: TinAi[] } | { ok: false; loi: string }> {
  const db = getDb(), me = await getCurrentUser(); if (!db || !me) return { ok: false, loi: 'không có quyền' };
  const tid = Number(tapId), map = new Map<string, TinAi>();
  for (const m of (await docAiS2(tid)).ls) if (m?.id) map.set(String(m.id), m);
  for (const m of Array.isArray(ls) ? ls.slice(0, 400) : []) { if (!m || typeof m !== 'object' || !m.id) continue; const k = String(m.id).slice(0, 40), c = map.get(k);
    if (!c || Number(m.u ?? 0) >= Number(c.u ?? 0)) map.set(k, { ...m, id: k }); }
  const gop = [...map.values()].sort((a, b) => Number(a.ts ?? 0) - Number(b.ts ?? 0));   // giữ HẾT: lịch sử không tự xoá tin cũ
  await db.execute(sql`INSERT INTO xv_s2_ai (tap_id, ls, user_id, updated_at) VALUES (${tid}, ${JSON.stringify(gop)}::jsonb, ${me.id}, now())
    ON CONFLICT (tap_id) DO UPDATE SET ls = excluded.ls, user_id = excluded.user_id, updated_at = now()`);
  return { ok: true, data: gop };
}
export type PhimS2 = { id: number; ten: string; loai: string; updated_at: string; anh: string | null; cua_toi: boolean; chi_xem: boolean; chu: string; tap_tom: { id: number; so: number; ten: string; so_canh: number }[] };
/** Danh sách phim cho menu của Studio 2 — một câu SQL nhẹ (thay cho dsNhomTuDo tải cả ~7.800 phim rồi lọc). Quản trị: chưa gõ → phim không phải creative
 *  quảng cáo hàng loạt + phim do người trong đội tạo; gõ tên → tìm mọi loại. Người dùng thường (và quản trị khi chiCuaToi): chỉ phim chính họ tạo.
 *  Bỏ template, bản lưu trữ, máy dựng. */
export async function dsPhimS2(tim: string, chiCuaToi = false): Promise<{ ds: PhimS2[]; tong: number }> {
  const db = getDb(), me = await getCurrentUser();
  if (!db || !me || !(await laAdmin())) return { ds: [], tong: 0 };
  const t = String(tim ?? '').trim(), mau = `%${t.replace(/[%_\\]/g, (c) => `\\${c}`)}%`, quanTri = me.role === 'admin' && !chiCuaToi;   // chiCuaToi: quản trị bật "xem như người mới" trên Studio 2 → chỉ phim chính họ tạo, như một người trong đội
  const loc = quanTri ? (t ? sql`p.ten ILIKE ${mau}` : sql`(p.loai <> 'quang_cao' OR p.owner_user_id IS NOT NULL)`) : (() => { const cua = me.role === 'admin' ? sql`p.owner_user_id = ${me.id}`
      : sql`(p.owner_user_id = ${me.id} OR EXISTS (SELECT 1 FROM xv_s2_chia_se s WHERE s.phim_id = p.id AND s.user_id = ${me.id}))`;   // + phim được chia sẻ để xem
    return t ? sql`${cua} AND p.ten ILIKE ${mau}` : cua; })();
  try {
    const r = (await db.execute(sql`SELECT p.id, p.ten, p.loai, p.updated_at, p.owner_user_id, count(*) OVER () AS tong,
        coalesce(p.poster_url, (SELECT c.keyframe_url FROM xv_canh c JOIN xv_tap t ON t.id = c.tap_id WHERE t.phim_id = p.id AND c.keyframe_url IS NOT NULL ORDER BY c.updated_at DESC, c.id DESC LIMIT 1)) AS anh,
        (SELECT coalesce(m.display_name, u.name, '') FROM users u LEFT JOIN members m ON m.user_id = u.id AND m.project_id IS NULL WHERE u.id = p.owner_user_id LIMIT 1) AS chu,
        (SELECT coalesce(json_agg(json_build_object('id', t.id, 'so', t.so, 'ten', t.ten, 'so_canh', (SELECT count(*) FROM xv_canh c WHERE c.tap_id = t.id)) ORDER BY t.so), '[]'::json) FROM xv_tap t WHERE t.phim_id = p.id) AS tap_tom
      FROM xv_phim p WHERE p.loai <> 'may_dung' AND jsonb_typeof(p.kinh_thanh->'template') IS DISTINCT FROM 'object' AND coalesce((p.kinh_thanh->>'luu_tru')::boolean, false) = false AND ${loc}
      ORDER BY p.updated_at DESC LIMIT 30`)) as unknown as Row[];
    return { tong: Number(r[0]?.tong ?? 0), ds: r.map((x) => ({ id: Number(x.id), ten: String(x.ten ?? ''), loai: String(x.loai ?? ''), updated_at: gio(x.updated_at), anh: x.anh ? String(x.anh) : null,
      cua_toi: Number(x.owner_user_id) === me.id, chi_xem: me.role !== 'admin' && Number(x.owner_user_id) !== me.id, chu: String(x.chu ?? ''), tap_tom: (Array.isArray(x.tap_tom) ? x.tap_tom : []).map((y: Row) => ({ id: Number(y.id), so: Number(y.so), ten: String(y.ten ?? ''), so_canh: Number(y.so_canh) })) })) };
  } catch (e) { console.error('[studio2 ds phim]', e); return { ds: [], tong: 0 }; }
}

/** NHÂN BẢN ĐỂ SỬA (anh 24/11/2026): phim được chia sẻ chỉ xem → người xem chép NGUYÊN thành phim của mình (kịch bản, cảnh, ảnh, clip, lời, bản xuất,
 *  kết quả soi) rồi sửa thoải mái; phim gốc không đổi. Quyền: chayS2 cho gọi khi phim là của người bấm hoặc được chia sẻ cho họ. 0đ.
 *  Trả phim + tập mới (tập cùng số với tapId đang mở, không có thì tập đầu). */
export async function nhanBanPhimS2(phimId: number, tapId?: number): Promise<{ ok: true; data: { phim: number; tap: number | null } } | { ok: false; loi: string }> {
  const db = getDb(), me = await getCurrentUser();
  if (!db || !me || !(await laAdmin())) return { ok: false, loi: 'không có quyền' };
  const pid = Number(phimId);
  const g = ((await db.execute(sql`SELECT ten FROM xv_phim WHERE id = ${pid}`)) as unknown as Row[])[0];
  if (!g) return { ok: false, loi: `không thấy phim #${pid}` };
  try {
    const kq = await chepPhim(db, pid, { ten: `${String(g.ten ?? '')} · bản của ${me.displayName || me.email}`.slice(0, 200), gt: {}, laTemplate: false, nhanBan: { boi: me.id } });
    if (!kq) return { ok: false, loi: `không đọc được phim #${pid}` };
    const moi = kq.phimId;
    const so = tapId ? ((await db.execute(sql`SELECT so FROM xv_tap WHERE id = ${Number(tapId)} AND phim_id = ${pid}`)) as unknown as Row[])[0]?.so : null;
    const t = ((await db.execute(sql`SELECT id FROM xv_tap WHERE phim_id = ${moi} ORDER BY (so = ${so == null ? -1 : Number(so)}) DESC, so, id LIMIT 1`)) as unknown as Row[])[0];
    return { ok: true, data: { phim: moi, tap: t ? Number(t.id) : null } };
  } catch (e) { console.error('[studio2 nhân bản]', e); return { ok: false, loi: `nhân bản không được: ${e instanceof Error ? e.message : String(e)}` }; }
}

/** 37 gói thể loại của studio (goi-the-loai.ts) cho hộp tạo video: tên, nhóm, mô tả, khung hình, độ dài. */
export async function dsGoiTheLoai(): Promise<{ key: string; ten: string; nhom: string; mo_ta: string; loai: string; ti_le: string; do_dai_s: [number, number] }[]> {
  if (!(await laAdmin())) return [];
  return GOI_THE_LOAI.map((g) => ({ key: g.key, ten: g.ten, nhom: g.nhom, mo_ta: g.mo_ta, loai: g.loai, ti_le: g.ti_le, do_dai_s: g.do_dai_s }));
}

/** Các template đang dùng được (phim đánh dấu template, chưa lưu trữ): tên, mô tả, số shot của tập 1, ảnh đại diện. Ô cần điền: docTemplate(id). */
export async function dsTemplateS2(): Promise<{ id: number; ten: string; mo_ta: string; so_shot: number; anh: string | null }[]> {
  const db = getDb();
  if (!db || !(await laAdmin())) return [];
  try {
    const r = (await db.execute(sql`SELECT p.id, p.ten, coalesce(nullif(p.kinh_thanh->'template'->>'mo_ta', ''), p.mo_ta, '') AS mo_ta,
        (SELECT count(*) FROM xv_canh c JOIN xv_tap t ON t.id = c.tap_id WHERE t.phim_id = p.id) AS so_shot,
        coalesce(p.poster_url, (SELECT c.keyframe_url FROM xv_canh c JOIN xv_tap t ON t.id = c.tap_id WHERE t.phim_id = p.id AND c.keyframe_url IS NOT NULL ORDER BY c.thu_tu LIMIT 1)) AS anh
      FROM xv_phim p WHERE jsonb_typeof(p.kinh_thanh->'template') = 'object' AND coalesce((p.kinh_thanh->>'luu_tru')::boolean, false) = false ORDER BY p.ten`)) as unknown as Row[];
    return r.map((x) => ({ id: Number(x.id), ten: String(x.ten ?? ''), mo_ta: String(x.mo_ta ?? '').slice(0, 300), so_shot: Number(x.so_shot), anh: x.anh ? String(x.anh) : null }));
  } catch (e) { console.error('[studio2 ds template]', e); return []; }
}

/** Tạo phim cho Studio 2 trong một lượt: phim (loại theo gói thể loại nếu chọn gói) + gắn gói vào kinh thánh (gói · thể loại · khung hình — đúng ba khoá
 *  form Kinh thánh của studio đặt khi chọn gói) + tập 1 + ý tưởng + chủ phim = người bấm. 0đ. */
export async function taoPhimS2(d: { ten?: string; loai?: string; goi?: string; brief?: string; giay?: number }): Promise<{ ok: true; data: { phim: number; tap: number } } | { ok: false; loi: string }> {
  const db = getDb(), me = await getCurrentUser();
  if (!db || !me || !(await laAdmin())) return { ok: false, loi: 'không có quyền' };
  const g = goiTheoKey(d.goi), loai = (g?.loai ?? d.loai ?? 'short') as LoaiPhim;
  if (!['short', 'phim', 'quang_cao'].includes(loai)) return { ok: false, loi: 'loại video này tạo ở studio' };
  const r = await taoPhim(String(d.ten ?? ''), loai);
  if (!r.ok) return r;
  const id = r.data;
  // Quảng cáo: Studio 2 không có "mục 0 sản phẩm" như studio — ý tưởng người tạo gõ (tên quán, món, giá, ưu đãi) CHÍNH là mô tả sản phẩm,
  // nên ghi vào kinh_thanh.qc.diem_noi_bat; không có thì gác thieuQc chặn bước viết kịch bản bằng câu "khai ở mục 0" mà người mới không tìm thấy.
  // Studio 2 không có mục 0 khai sản phẩm → brief của QC làm điểm nổi bật (đủ qua cổng thieuQc). KHÔNG lấy tên phim làm qc.ten:
  // tên phim là một câu dài, kiem-qc đòi chữ màn shot cuối chứa đúng qc.ten → xuất bị chặn vĩnh viễn (phim 8180, 23/11/2026).
  const yQc = loai === 'quang_cao' && String(d.brief ?? '').trim() ? { qc: { diem_noi_bat: String(d.brief).trim() } } : {};
  await db.execute(sql`UPDATE xv_phim SET owner_user_id = ${me.id}, kinh_thanh = coalesce(kinh_thanh, '{}'::jsonb) || ${JSON.stringify({ ...(g ? { goi: g.key, the_loai: g.the_loai, ti_le: g.ti_le } : {}), ...yQc })}::jsonb WHERE id = ${id}`);
  let tap = Number(((await db.execute(sql`SELECT id FROM xv_tap WHERE phim_id = ${id} ORDER BY so LIMIT 1`)) as unknown as Row[])[0]?.id ?? 0);
  if (!tap) { const t = await taoTap(id, 'Tập 1'); if (!t.ok) return t; tap = t.data; }
  if (String(d.brief ?? '').trim()) await db.execute(sql`UPDATE xv_tap SET brief = ${String(d.brief).trim()}, updated_at = now() WHERE id = ${tap}`);
  const giay = Math.round(Number(d.giay));   // độ dài người tạo chọn trong hộp tạo: lưu vào tập để Quy trình / viết kịch bản đọc đúng, không về 45s mặc định
  if (giay >= 10 && giay <= 600) await db.execute(sql`UPDATE xv_tap SET thoi_luong_s = ${giay}, updated_at = now() WHERE id = ${tap}`);
  return { ok: true, data: { phim: id, tap } };
}

/** Đội (chỉ quản trị): mọi thành viên mos2 kèm quyền Studio 2 và số phim họ đang giữ. */
export async function dsDoiS2(): Promise<{ user_id: number; ten: string; role: string; dung: boolean; sinh: boolean; so_phim: number }[]> {
  const db = getDb();
  if (!db || !(await laQuanTri())) return [];
  const r = (await db.execute(sql`SELECT m.user_id, coalesce(m.display_name, u.name, u.email) AS ten, m.role, coalesce(q.dung, false) AS dung, coalesce(q.sinh, false) AS sinh,
      (SELECT count(*) FROM xv_phim p WHERE p.owner_user_id = m.user_id) AS so_phim
    FROM members m JOIN users u ON u.id = m.user_id LEFT JOIN xv_s2_quyen q ON q.user_id = m.user_id WHERE m.project_id IS NULL ORDER BY (m.role = 'admin') DESC, m.role, m.user_id`)) as unknown as Row[];
  return r.map((x) => ({ user_id: Number(x.user_id), ten: String(x.ten ?? ''), role: String(x.role ?? ''), dung: !!x.dung, sinh: !!x.sinh, so_phim: Number(x.so_phim) }));
}

/** Cấp / thu quyền Studio 2 cho một thành viên (chỉ quản trị): dung = được dùng Studio 2 trên phim của mình · sinh = được bấm bước tốn tiền. Thu `dung` thì thu luôn `sinh`. */
export async function datQuyenS2(userId: number, dung: boolean, sinh: boolean): Promise<{ ok: true; data: undefined } | { ok: false; loi: string }> {
  const db = getDb(), me = await getCurrentUser();
  if (!db || !me || me.role !== 'admin') return { ok: false, loi: 'chỉ quản trị cấp được quyền' };
  const d = !!dung, s = d && !!sinh;
  await db.execute(sql`INSERT INTO xv_s2_quyen (user_id, dung, sinh, boi) VALUES (${Number(userId)}, ${d}, ${s}, ${me.id})
    ON CONFLICT (user_id) DO UPDATE SET dung = ${d}, sinh = ${s}, boi = ${me.id}, updated_at = now()`);
  return { ok: true, data: undefined };
}

/** CẨM NANG theo từng loại video (Studio 2 › widget Cẩm nang — anh 20/11/2026: "cần 1 widget hay checklist về quy trình sx từng loại film, video như tài liệu tham khảo").
 *  Đọc thẳng thư viện của studio, không chép tay: gói thể loại (goi-the-loai.ts) + khung beat của gói (dien-anh.ts › CAU_TRUC) + cung cảm xúc người xem (khan-gia.ts)
 *  + luật dựng nhấn (luat-dung.ts). Thư viện đổi thì cẩm nang đổi theo. Chỉ đọc, ai dùng được Studio 2 cũng xem được. */
export async function camNangS2(): Promise<{ key: string; ten: string; ic: string; nhom: string; mo_ta: string; loai: string; ti_le: string; do_dai_s: [number, number]; tham_chieu: string;
  khung: { ten: string; beats: { ten: string; mo_ta: string }[] } | null; khan_gia: string[]; luat: { ten: string; luat: string }[] }[]> {
  return GOI_THE_LOAI.map(motGoi);
}
/** một gói thể loại đọc cho người (widget Cẩm nang) và cho Lệnh AI (câu hỏi kiến thức của phim đang mở) — một bản duy nhất */
function motGoi(g: (typeof GOI_THE_LOAI)[number]) { const k = CAU_TRUC[khoaKhung(g.loai, g.the_loai, g.khung)];
  return { key: g.key, ten: g.ten, ic: g.ic, nhom: g.nhom, mo_ta: g.mo_ta, loai: g.loai, ti_le: g.ti_le, do_dai_s: g.do_dai_s, tham_chieu: g.tham_chieu,
    khung: k ? { ten: k.ten, beats: k.beats.map((b) => ({ ten: b.ten, mo_ta: b.mo_ta })) } : null, khan_gia: g.khan_gia.map((y) => hieuUngKG(y)?.ten ?? y),
    luat: g.luat.map((l) => { const x = luatDung(l); return { ten: x?.ten ?? l, luat: x?.luat ?? '' }; }) }; }
function camNangGoi(key: string) { const g = goiTheoKey(key); return g ? motGoi(g) : null; }

/** VẼ LẠI ẢNH MẪU của một anchor (Studio 2 › nút "Vẽ lại ảnh mẫu" — anh 20/11/2026 "Đổi ảnh… phải có các nút sinh thủ công cho người dùng"): ảnh mẫu cũ vào
 *  thùng rác của studio (xoaAnhGoc, khôi phục được ở studio) rồi sinh MỘT ảnh gốc mới từ mô tả — không lấy ảnh cũ làm danh tính. TỐN TIỀN: một lượt model ảnh. */
export async function veLaiAnhMauS2(phimId: number, nhanVatId: number, yeuCau = ''): Promise<{ ok: true; data: number } | { ok: false; loi: string }> {
  const db = getDb(); if (!db) return { ok: false, loi: 'no db' };
  const r = ((await db.execute(sql`SELECT anh_ref FROM xv_nhan_vat WHERE id = ${Number(nhanVatId)} AND phim_id = ${Number(phimId)}`)) as unknown as Row[])[0];
  if (!r) return { ok: false, loi: 'mẫu này không thuộc phim' };
  // yêu cầu riêng cho mẫu = thêm vào MÔ TẢ của mẫu (mô tả là danh tính của mẫu: ảnh mẫu này và mọi cảnh về sau đều theo)
  const yc = String(yeuCau ?? '').trim().slice(0, 600);
  if (yc) await db.execute(sql`UPDATE xv_nhan_vat SET mo_ta = rtrim(coalesce(mo_ta, '')) || ${` ${yc}`}, updated_at = now() WHERE id = ${Number(nhanVatId)}`);
  for (const url of (Array.isArray(r.anh_ref) ? r.anh_ref : []) as string[]) { const x = await xoaAnhGoc(Number(nhanVatId), url); if (!x.ok) return { ok: false, loi: x.loi }; }
  const k = await sinhAnhMau(Number(nhanVatId), 1);
  return k.ok ? { ok: true, data: k.data } : { ok: false, loi: k.loi };
}

/** THÊM / SỬA MẪU của phim từ khung "Nhân vật, bối cảnh" (góp ý #1745: "ko xem đc chi tiết… ko thêm đc mới… phải cho khả năng điều khiển"):
 *  id có → sửa tên + mô tả (giữ ảnh, giọng, quan hệ); id trống → thêm mẫu mới chưa có ảnh. KHÔNG tốn tiền — vẽ ảnh mẫu là nút riêng (veLaiAnhMauS2). */
/** MỘT đường ghi mẫu (form mẫu, Lệnh AI sua_mau, hoàn tác). Sửa (có id) = chỉ đổi trường được gửi; mô tả rỗng hợp lệ khi sửa vì hoàn tác
 *  trả mẫu về đúng bản cũ (23 mẫu chưa có mô tả) — form mẫu tự đòi mô tả. Tạo mới thì bắt buộc tên + mô tả. */
export async function luuMauS2(phimId: number, d: { id?: number; ten?: string; mo_ta?: string; loai?: string }): Promise<{ ok: true; data: number } | { ok: false; loi: string }> {
  const db = getDb(); if (!db) return { ok: false, loi: 'no db' };
  const coTen = typeof d?.ten === 'string', coMt = typeof d?.mo_ta === 'string';
  const ten = String(d?.ten ?? '').trim().slice(0, 60), mt = String(d?.mo_ta ?? '').trim().slice(0, 1200);
  if (coTen && !ten) return { ok: false, loi: 'thiếu tên' };
  if (d.id) {
    if (!coTen && !coMt) return { ok: false, loi: 'không có trường nào để lưu' };
    const r = (await db.execute(sql`UPDATE xv_nhan_vat SET ten = CASE WHEN ${coTen} THEN ${ten} ELSE ten END, mo_ta = CASE WHEN ${coMt} THEN ${mt} ELSE mo_ta END, updated_at = now() WHERE id = ${Number(d.id)} AND phim_id = ${Number(phimId)} RETURNING id`)) as unknown as Row[];
    return r[0] ? { ok: true, data: Number(d.id) } : { ok: false, loi: 'mẫu này không thuộc phim' };
  }
  if (!ten) return { ok: false, loi: 'thiếu tên' }; if (!mt) return { ok: false, loi: 'thiếu mô tả: máy vẽ ảnh mẫu theo mô tả này' };
  const lo = (['nhan_vat', 'dao_cu', 'san_pham', 'boi_canh'].includes(String(d.loai)) ? d.loai : 'nhan_vat') as Parameters<typeof luuNhanVat>[0]['loai'];
  const k = await luuNhanVat({ phim_id: Number(phimId), loai: lo, ten, mo_ta: mt, anh_ref: [], giong: '' });
  return k.ok ? { ok: true, data: k.data } : { ok: false, loi: k.loi };
}

/** TẠO NHÂN VẬT MỚI cho một cảnh (thẻ "Tạo nhân vật" của Lệnh AI — anh 21/11/2026): lưu nhân vật theo mô tả, gắn vào cảnh thay các NGƯỜI đang gắn
 *  (thành phần khác giữ), rồi vẽ một ảnh mẫu. TỐN TIỀN: một lượt model ảnh. Ảnh mẫu xong thì sinh lại keyframe cảnh đó. */
export async function taoNhanVatS2(canhId: number, ten: string, moTa: string, loaiTp = 'nhan_vat'): Promise<{ ok: true; data: number } | { ok: false; loi: string }> {
  const db = getDb(); if (!db) return { ok: false, loi: 'no db' };
  const c = ((await db.execute(sql`SELECT c.id, c.nhan_vat, t.phim_id FROM xv_canh c JOIN xv_tap t ON t.id = c.tap_id WHERE c.id = ${Number(canhId)}`)) as unknown as Row[])[0];
  if (!c) return { ok: false, loi: 'không thấy cảnh' };
  const mt = String(moTa ?? '').trim().slice(0, 1200), tn = String(ten ?? '').trim().slice(0, 60) || 'Nhân vật mới'; if (!mt) return { ok: false, loi: 'thiếu mô tả nhân vật' };
  const lo = (['nhan_vat', 'dao_cu', 'san_pham', 'boi_canh'].includes(loaiTp) ? loaiTp : 'nhan_vat') as Parameters<typeof luuNhanVat>[0]['loai'];
  const k = await luuNhanVat({ phim_id: Number(c.phim_id), loai: lo, ten: tn, mo_ta: mt, anh_ref: [], giong: '' }); if (!k.ok) return { ok: false, loi: k.loi };
  const cu = (Array.isArray(c.nhan_vat) ? c.nhan_vat as unknown[] : []).map(Number).filter(Number.isFinite);
  const ng = cu.length && lo === 'nhan_vat' ? new Set(((await db.execute(sql`SELECT id FROM xv_nhan_vat WHERE loai = 'nhan_vat' AND id = ANY(${`{${cu.join(',')}}`}::int[])`)) as unknown as Row[]).map((x) => Number(x.id))) : new Set<number>();
  const g = await suaCanh(Number(c.id), { nhan_vat: [...cu.filter((x) => !ng.has(x)), k.data] }); if (g && (g as { ok?: boolean }).ok === false) return { ok: false, loi: (g as { loi?: string }).loi ?? 'không gắn được vào cảnh' };
  const a = await sinhAnhMau(k.data, 1); return a.ok ? { ok: true, data: k.data } : { ok: false, loi: a.loi };
}

/** SINH LẠI một thứ của CẢNH kèm YÊU CẦU RIÊNG (Studio 2 — anh 20/11/2026: "ảnh, clip, voice luôn có kèm 1 nút để sinh lại; bấm vào thì hiện 1 input để thêm
 *  yêu cầu riêng (optional); không có thì sinh lại theo cấu trúc chung"). Yêu cầu của người làm (tiếng nào cũng được) được dịch sang tiếng Anh cho câu lệnh ảnh / clip.
 *   anh   → nối vào CHÍNH câu lệnh nguồn của lượt vẽ này (sinh-anh.ts › sinhKeyframeCanh, khối siết) — không sửa thẻ cảnh; ảnh mới là ứng viên
 *   giong → ghi vào chỉ dẫn diễn xuất của từng dòng lời của cảnh rồi đọc lại cảnh đó
 *   clip  → ghi thêm vào hành động của cảnh (câu lệnh clip dựng từ đó) rồi dựng lại / xếp hàng lại
 *  TỐN TIỀN như bước gốc (+ một lượt dịch nhỏ khi có yêu cầu cho ảnh / clip). */
export async function sinhLaiCanhS2(canhId: number, loai: 'anh' | 'giong' | 'clip', yeuCau = ''): Promise<{ ok: true; data: unknown } | { ok: false; loi: string }> {
  const db = getDb(), me = await getCurrentUser(); if (!db || !me) return { ok: false, loi: 'không có quyền' };
  const id = Number(canhId), yc = String(yeuCau ?? '').trim().slice(0, 600);
  const c = ((await db.execute(sql`SELECT c.tap_id, p.kinh_thanh FROM xv_canh c JOIN xv_tap t ON t.id = c.tap_id JOIN xv_phim p ON p.id = t.phim_id WHERE c.id = ${id}`)) as unknown as Row[])[0];
  if (!c) return { ok: false, loi: 'không thấy cảnh' };
  let en = '';
  if (yc && loai !== 'giong') { const d = await dichChuoi({ kinhThanh: (c.kinh_thanh ?? {}) as KinhThanh, sang: 'en', ds: [yc], thuatNgu: [] }); if (!d.ok) return { ok: false, loi: `không dịch được yêu cầu: ${d.loi}` }; en = String(d.data[0] ?? '').trim(); }
  if (loai === 'anh') return sinhKeyframeCanh(db, id, 1, undefined, undefined, false, en ? `EXTRA REQUEST FOR THIS FRAME (must be followed; where it conflicts with the description above — e.g. removing or adding an object — this request wins; everything else stays as described): ${en}` : '');
  if (loai === 'giong') {
    if (yc) await db.execute(sql`UPDATE xv_canh SET thoai = (SELECT coalesce(jsonb_agg(CASE WHEN coalesce(x->>'loi', '') <> '' THEN x || jsonb_build_object('dien_xuat', ${yc}::text) ELSE x END), '[]'::jsonb) FROM jsonb_array_elements(coalesce(thoai, '[]'::jsonb)) x), updated_at = now() WHERE id = ${id}`);
    return sinhGiong(Number(c.tap_id), [id]);
  }
  if (en) await db.execute(sql`UPDATE xv_canh SET hanh_dong = rtrim(coalesce(hanh_dong, '')) || ${` Extra direction: ${en}`}, prompt_video = rtrim(coalesce(prompt_video, '')) || ${` Extra direction: ${en}`}, updated_at = now() WHERE id = ${id}`);
  return sinhVideoCanh(id);
}

/** ÂM THANH SINH MỚI / SINH LẠI ngay trên timeline Studio 2 (anh 20/11/2026: "các phần âm thanh phải cho nút để sinh mới, sinh lại, modify với prompt thêm… ngay tại vị trí của chúng trên timeline").
 *  loai 'nhac' = nhạc nền cả tập (một bản cho cả tập, yêu cầu riêng nối vào mô tả nhạc); 'td' = tiếng động của MỘT cảnh (mô tả âm thanh của cảnh + yêu cầu riêng).
 *  Yêu cầu tiếng Việt dịch sang tiếng Anh trước (model âm thanh đọc tiếng Anh). Bọc riêng vì studio2 gửi JSON: undefined thành null, mà sinhNhac coi null khác "cả tập". */
export async function sinhAmS2(tapId: number, loai: 'nhac' | 'td', canhId: number | null = null, yeuCau = ''): Promise<{ ok: true; data: unknown } | { ok: false; loi: string }> {
  const db = getDb(), me = await getCurrentUser(); if (!db || !me) return { ok: false, loi: 'không có quyền' };
  const tap = Number(tapId), yc = String(yeuCau ?? '').trim().slice(0, 600);
  const t = ((await db.execute(sql`SELECT p.kinh_thanh FROM xv_tap t JOIN xv_phim p ON p.id = t.phim_id WHERE t.id = ${tap}`)) as unknown as Row[])[0];
  if (!t) return { ok: false, loi: 'không thấy tập' };
  let en = '';
  if (yc) { const d = await dichChuoi({ kinhThanh: (t.kinh_thanh ?? {}) as KinhThanh, sang: 'en', ds: [yc], thuatNgu: [] }); if (!d.ok) return { ok: false, loi: `không dịch được yêu cầu: ${d.loi}` }; en = String(d.data[0] ?? '').trim(); }
  if (loai === 'nhac') return sinhNhac(tap, 'cassetteai/music-generator', undefined, en);
  if (loai !== 'td') return { ok: false, loi: 'loại âm thanh không hợp lệ' };
  const c = ((await db.execute(sql`SELECT id, am_thanh FROM xv_canh WHERE id = ${Number(canhId)} AND tap_id = ${tap}`)) as unknown as Row[])[0];
  if (!c) return { ok: false, loi: 'cảnh không thuộc tập này' };
  return sinhAmThanh(tap, [Number(c.id)], 'sonilo/v1.1/text-to-sound-effects', en ? { moTa: [String(c.am_thanh ?? '').trim(), en].filter(Boolean).join('. ') } : {});
}

export type LenhXem = { duong: string; model: string; chan: string[]; nguoi: { ten: string; mo_ta: string }[]; thanh_phan: { ten: string; loai: string }[]; tham_chieu: { url: string; nhan: string }[]; them: string; buoc: { ten: string; prompt: string }[] };
/** XEM LỆNH SẼ GỬI của thẻ đề xuất (Studio 2 › Lệnh AI, chỉ quản trị — anh 21/11/2026: "khi là Admin sẽ xem được các thành phần gửi đi"). 0đ, không sinh, không dịch:
 *  dựng câu lệnh bằng CHÍNH hàm lúc sinh thật (chuanBiKeyframe / promptVideoCanh) nên thấy đúng cái model nhận; ý riêng hiện tiếng Việt kèm chỗ nó được nối vào. */
export async function xemLenhS2(canhId: number, loai: string, yeuCau = ''): Promise<LenhXem | null> {
  const db = getDb(); if (!db || !(await laQuanTri())) return null;
  const id = Number(canhId), yc = String(yeuCau ?? '').trim().slice(0, 600);
  const bc = await boiCanhCanh(db, id); if (!bc) return null;
  const trong = bc.nhanVat.filter((v) => bc.canh.nhan_vat.includes(v.id));
  const nguoi = trong.filter((v) => v.loai === 'nhan_vat').map((v) => ({ ten: v.ten, mo_ta: String(v.mo_ta ?? '').slice(0, 160) }));
  const them = !yc ? '' : loai === 'sinh_lai_giong' ? `Ghi vào chỉ dẫn diễn xuất của từng dòng lời: "${yc}"` : loai === 'sinh_lai_clip' ? `Dịch sang tiếng Anh, nối cuối hành động: "Extra direction: <${yc}>"` : loai === 'sinh_lai_anh' ? `Dịch sang tiếng Anh, nối cuối câu lệnh: "EXTRA REQUEST FOR THIS FRAME (must be followed, everything else stays as described): <${yc}>"` : `Dịch sang tiếng Anh, nối vào mô tả: "${yc}"`;
  const thanh_phan = trong.filter((v) => v.loai !== 'nhan_vat').map((v) => ({ ten: v.ten, loai: TEN_LOAI[v.loai] ?? v.loai }));
  const goc = { duong: '', model: '', chan: [] as string[], nguoi, thanh_phan, tham_chieu: [] as { url: string; nhan: string }[], them, buoc: [] as { ten: string; prompt: string }[] };
  if (loai === 'sinh_lai_anh') {
    const g = await lyChanKeyframe(db, id, false); if (g?.chan.length) goc.chan = g.chan;
    goc.model = String(bc.kt.mo_hinh_anh || '');
    if (laDungLop(bc.kt)) return { ...goc, duong: 'Dựng lớp: tấm nền chung + lớp từng người (câu lệnh dựng riêng mỗi lớp)' };
    const k = chuanBiKeyframe(bc), dm = cauDoMang(trong);
    goc.tham_chieu = k.vai;
    const cuoi = (p: string) => [p, dm].filter(Boolean).join(' ');
    if (k.haiBuoc?.lop) return { ...goc, duong: 'Ghép từng người (cả khung một lượt, rồi sửa mặt từng người)', buoc: [{ ten: 'Cả khung', prompt: cuoi(k.prompt) }] };
    if (k.haiBuoc) return { ...goc, duong: 'Hai bước: độ sâu 3D, rồi giữ nhân dạng theo ảnh mẫu', buoc: [{ ten: 'Bước 1 · độ sâu', prompt: k.haiBuoc.prompt1 }, { ten: 'Bước 2 · nhân dạng', prompt: cuoi(k.haiBuoc.prompt2) }] };
    return { ...goc, duong: 'Một bước', buoc: [{ ten: 'Câu lệnh', prompt: cuoi(k.prompt) }] };
  }
  if (loai === 'sinh_lai_clip') return { ...goc, duong: 'Clip từ keyframe đang chọn', tham_chieu: bc.canh.keyframe_url ? [{ url: bc.canh.keyframe_url, nhan: 'Khung đầu (keyframe đang chọn)' }] : [], buoc: [{ ten: 'Câu lệnh clip', prompt: promptVideoCanh(bc) }] };
  if (loai === 'sinh_lai_giong') return { ...goc, duong: 'Đọc lại lời của cảnh', buoc: [{ ten: 'Lời đọc', prompt: ((bc.canh.thoai ?? []) as { nhan_vat?: string; loi?: string; dien_xuat?: string }[]).filter((t) => t.loi).map((t) => `${t.nhan_vat ?? ''}: ${t.loi}${t.dien_xuat ? ` (${t.dien_xuat})` : ''}`).join('\n') || '(cảnh không có lời)' }] };
  if (loai === 'sinh_td') return { ...goc, duong: 'Tiếng động của cảnh', buoc: [{ ten: 'Mô tả âm thanh', prompt: String(bc.canh.am_thanh ?? '') || '(trống)' }] };
  return goc;
}

export type ViecHangDoi = { id: number; canh_id: number | null; nhan_vat_id: number | null; loai: string; nhan: string; doi_tuong: string; provider: string; model: string; trang_thai: string; loi: string; cents: number; luc: string; xong_luc: string };
/** HÀNG ĐỢI SINH của cả phim (Studio 2 › widget Hàng đợi — anh 20/11/2026: "cần chỗ quản lý các queue sinh ảnh, video, voice… để xem lỗi, thành công cũng như chi phí"):
 *  300 việc mới nhất trong sổ xv_job của phim (ảnh cảnh, ảnh mẫu, giọng, nhạc, clip, chữ, xuất) + tổng theo trạng thái và tổng tiền của cả phim. Chỉ đọc. */
export async function hangDoiS2(phimId: number): Promise<{ viec: ViecHangDoi[]; tong: { cho: number; chay: number; loi: number; xong: number; cents: number } }> {
  const db = getDb(), id = Number(phimId), rong = { viec: [], tong: { cho: 0, chay: 0, loi: 0, xong: 0, cents: 0 } };
  if (!db || !id) return rong;
  const dk = sql`(j.phim_id = ${id} OR j.canh_id IN (SELECT c.id FROM xv_canh c JOIN xv_tap t ON t.id = c.tap_id WHERE t.phim_id = ${id}) OR j.nhan_vat_id IN (SELECT v.id FROM xv_nhan_vat v WHERE v.phim_id = ${id})) AND j.loai <> 'viec_nen'`;
  const r = (await db.execute(sql`SELECT j.id, j.canh_id, j.nhan_vat_id, j.loai, j.nhan, j.provider, j.model, j.trang_thai, j.loi, j.chi_phi_cents, j.created_at, j.updated_at, c.thu_tu, v.ten AS mau_ten
    FROM xv_job j LEFT JOIN xv_canh c ON c.id = j.canh_id LEFT JOIN xv_nhan_vat v ON v.id = j.nhan_vat_id WHERE ${dk} ORDER BY j.id DESC LIMIT 300`)) as unknown as Row[];
  const t = ((await db.execute(sql`SELECT count(*) FILTER (WHERE j.trang_thai IN ('cho', 'hang', 'hang_h3')) AS cho, count(*) FILTER (WHERE j.trang_thai = 'chay') AS chay, count(*) FILTER (WHERE j.trang_thai = 'loi') AS loi,
    count(*) FILTER (WHERE j.trang_thai = 'xong') AS xong, coalesce(sum(j.chi_phi_cents), 0) AS cents FROM xv_job j WHERE ${dk}`)) as unknown as Row[])[0] ?? {};
  return { viec: r.map((x) => ({ id: Number(x.id), canh_id: x.canh_id == null ? null : Number(x.canh_id), nhan_vat_id: x.nhan_vat_id == null ? null : Number(x.nhan_vat_id), loai: String(x.loai ?? ''), nhan: String(x.nhan ?? ''), doi_tuong: x.thu_tu != null ? `Cảnh ${Math.round(Number(x.thu_tu))}` : x.mau_ten ? `Mẫu ${String(x.mau_ten)}` : '',
      provider: String(x.provider ?? ''), model: String(x.model ?? ''), trang_thai: String(x.trang_thai ?? ''), loi: String(x.loi ?? ''), cents: Number(x.chi_phi_cents ?? 0), luc: gio(x.created_at), xong_luc: gio(x.updated_at) })),
    tong: { cho: Number(t.cho ?? 0), chay: Number(t.chay ?? 0), loi: Number(t.loi ?? 0), xong: Number(t.xong ?? 0), cents: Number(t.cents ?? 0) } };
}

export type ThanhPhanLenh = {
  /** thành phần CÓ ảnh đi kèm câu lệnh (đúng danh sách ảnh tham chiếu lúc sinh thật) */ anh: { url: string; nhan: string }[];
  /** thành phần của shot: trong khung (có ảnh gửi) / ngoài khung (không có ảnh nhưng vẫn chi phối câu lệnh) */ mon: { ten: string; loai: string; trong: boolean; mo_ta: string }[];
  /** thứ VÔ HÌNH: không nằm trong khung nhưng ảnh hưởng tới ảnh / clip ra */ vo_hinh: { ten: string; chu: string; url?: string | null }[];
  /** đã đổi sau lần vẽ / sinh clip đang dùng (sơ đồ nguồn của studio.on.tc) */ doi: string[];
  prompt_anh: string; prompt_video: string;
};
/** THÀNH PHẦN CÂU LỆNH GỬI AI của một shot (Studio 2 › Nhật ký › Ảnh / Clip — góp ý #2003, anh 01/12/2026: "add thêm các thành phần sẽ thực sự
 *  gửi… nếu trên mặt bằng thêm bớt thì điều chỉnh theo… show thêm các thứ vô hình như tình huống"). Dùng lại đúng đường studio.on.tc: chuanBiKeyframe /
 *  promptVideoCanh / nguonShot (sơ đồ nguồn shot) — đọc dữ liệu hiện tại mỗi lần, nên thêm bớt trên mặt bằng là danh sách đổi theo. 0đ, chỉ đọc. */
export async function thanhPhanLenhS2(canhId: number): Promise<ThanhPhanLenh | null> {
  const db = getDb(); if (!db) return null;
  const id = Number(canhId), bc = await boiCanhCanh(db, id); if (!bc) return null;
  const c = bc.canh as Canh & { hanh_dong_vi?: string };
  const k = chuanBiKeyframe(bc), pv = promptVideoCanh(bc), dm = cauDoMang(bc.nhanVat.filter((v) => c.nhan_vat.includes(v.id)));
  const coAnh = (ten: string) => k.vai.some((a) => a.nhan.includes(ten));
  const mon = bc.nhanVat.map((v) => ({ ten: v.ten, loai: v.loai === 'nhan_vat' ? 'nhân vật' : TEN_LOAI[v.loai] ?? v.loai, trong: true, mo_ta: `${coAnh(v.ten) ? 'gửi kèm ảnh mẫu' : 'chỉ gửi bằng chữ, chưa có ảnh mẫu'} · ${String(v.mo_ta ?? '').slice(0, 200)}` }));
  const ngoai = bc.nvPhim.filter((v) => v.loai === 'nhan_vat' && !bc.nhanVat.some((x) => x.id === v.id) && new RegExp(`\\b${v.ten.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(`${c.hanh_dong} ${c.prompt_anh}`));
  for (const v of ngoai) mon.push({ ten: v.ten, loai: 'nhân vật', trong: false, mo_ta: 'được nhắc trong tình huống nhưng không gắn vào shot' });
  const dd = (c.dan_dung ?? {}) as Record<string, unknown>, kt = bc.kt, kg = bc.khanGia ?? [];
  const chu = (x: unknown) => (typeof x === 'string' ? x.trim() : '');
  const vo: ThanhPhanLenh['vo_hinh'] = [];
  const them = (ten: string, gt: string, url?: string | null) => { if (gt || url) vo.push({ ten, chu: gt, url: url ?? null }); };
  them('Tình huống', chu(c.hanh_dong_vi) || chu(c.hanh_dong));
  them('Phong cách phim', chu(kt.phong_cach));
  them('Góc máy', chu(c.goc_may));
  them('Hướng dàn dựng', [chu(dd.huong), chu(dd.bo_cuc)].filter(Boolean).join(' · '));
  them('Cảm xúc người xem', kg.map((m) => HIEU_UNG_KHAN_GIA.find((h) => h.key === m)?.ten ?? m).join(', '));
  them('Đồ luôn mang theo', dm);
  if (bc.truoc) them(`Shot liền trước (#${bc.truoc.thu_tu})`, 'nối mạch từ shot trước', bc.truoc.keyframe_ket || bc.truoc.keyframe_url);
  if (bc.master) them(`Shot mở cảnh (#${bc.master.thu_tu})`, 'giữ bố trí bối cảnh', bc.master.keyframe_url);
  if (bc.anhSet) them(`Ảnh chuẩn bối cảnh (#${bc.anhSet.thu_tu}, tập ${bc.anhSet.tap_so})`, 'giữ màu, chất liệu phòng', bc.anhSet.url);
  const g = await lyChanKeyframe(db, id, false).catch(() => null); if (g?.chan.length) them('Máy đang chặn', g.chan.join(' · '));
  const ns = await nguonShot(db, id).catch(() => null);
  const doi = [...(ns?.keyframe?.doi ?? []).map((x) => `Ảnh: ${x}`), ...(ns?.video?.doi ?? []).map((x) => `Clip: ${x}`)];
  if (ns?.keyframe?.cauLenh) doi.push('Ảnh: câu lệnh giờ khác câu lệnh lúc vẽ ảnh đang dùng');
  if (ns?.video?.cauLenh) doi.push('Clip: câu lệnh giờ khác câu lệnh lúc sinh clip đang dùng');
  return { anh: k.vai, mon, vo_hinh: vo, doi, prompt_anh: [k.prompt, dm].filter(Boolean).join(' '), prompt_video: pv };
}

/** CHẾ ĐỘ CHO PHÉP VIDEO TRẢ PHÍ của một tập (anh 20/11/2026: "B9 bật chế độ cho phép chạy trả phí") — chỉ quản trị thật. Bật = ghi ky_thuat.tra_phi cho mọi shot
 *  của tập (cổng sinh-video.ts › videoTraPhi): shot đi được đường trả phí (H3 / Seedance / model của phim) mà không phải thử VideoExpress trước. Tắt = gỡ cờ.
 *  0đ: tiền chỉ phát sinh khi lô dựng chạy. Ghi thẳng SQL vì suaCanh lọc ky_thuat qua lamSachKyThuat (bỏ mọi khoá ngoài thư viện, kể cả tra_phi). */
export async function moTraPhiS2(tapId: number, bat = true): Promise<{ ok: true; data: number } | { ok: false; loi: string }> {
  const db = getDb(), me = await getCurrentUser();
  if (!db || !me || me.role !== 'admin') return { ok: false, loi: 'chỉ quản trị mở được video trả phí' };
  const id = Number(tapId);
  const r = (bat
    ? await db.execute(sql`UPDATE xv_canh SET ky_thuat = coalesce(ky_thuat, '{}'::jsonb) || '{"tra_phi": true}'::jsonb, updated_at = now() WHERE tap_id = ${id} AND NOT coalesce(ky_thuat, '{}'::jsonb) ? 'tra_phi' RETURNING id`)
    : await db.execute(sql`UPDATE xv_canh SET ky_thuat = ky_thuat - 'tra_phi', updated_at = now() WHERE tap_id = ${id} AND coalesce(ky_thuat, '{}'::jsonb) ? 'tra_phi' RETURNING id`)) as unknown as Row[];
  return { ok: true, data: r.length };
}

// ── Studio 2 · CƠ SỞ PHÂN TÍCH TỪ ASTROLAS (anh 20/11/2026: nhóm làm video chia sẻ chiêm tinh theo GÓC NHÌN CÁ NHÂN, "sử dụng astrolas làm cơ sở
//    phân tích" — KHÔNG dùng hệ thống Kênh nội dung của Astrolas) ──────────────────────────────────────────────────────────────────────────────────
// Người làm video nêu câu hỏi + (nếu có) ngày giờ nơi sinh của người / cặp họ muốn nói tới → hỏi cầu nối mos2 của site (astrolas.com /api/v1/qa/answer,
// đúng cầu mà mos2 đang dùng cho seeding): site dựng lá số bằng máy tính lá số của nó rồi trả bản phân tích có căn cứ. Bản đó lưu theo tập (xv_s2_co_so),
// Studio 2 ghép vào đề bài của máy viết kịch bản: nhận định chiêm tinh lấy từ đây, còn quan điểm + giọng kể là của người làm video.
export type NguoiSinh = { ten?: string; ngay?: string; gio?: string; noi?: string };
export type CoSoS2 = { tap_id: number; cau_hoi: string; nguoi: NguoiSinh[]; phan_tich: string; nguon: { title: string; url: string }[];
  la_so: { ten: string; mat_troi: string; mat_trang: string; moc: string; dung_duoc: boolean }[]; usd: number; luc: string };
const coSoTu = (x: Row): CoSoS2 => ({ tap_id: Number(x.tap_id), cau_hoi: String(x.cau_hoi ?? ''), nguoi: (Array.isArray(x.nguoi) ? x.nguoi : []) as NguoiSinh[], phan_tich: String(x.phan_tich ?? ''),
  nguon: (Array.isArray(x.nguon) ? x.nguon : []) as CoSoS2['nguon'], la_so: (Array.isArray(x.la_so) ? x.la_so : []) as CoSoS2['la_so'], usd: Number(x.usd ?? 0), luc: gio(x.updated_at) });

/** Bản phân tích Astrolas đang gắn với một tập (chưa hỏi lần nào → null). */
export async function docCoSoS2(tapId: number): Promise<CoSoS2 | null> {
  const db = getDb();
  if (!db || !(await laAdmin())) return null;
  const r = (await db.execute(sql`SELECT * FROM xv_s2_co_so WHERE tap_id = ${Number(tapId)}`)) as unknown as Row[];
  return r[0] ? coSoTu(r[0]) : null;
}

/** Hỏi Astrolas cho một tập: câu hỏi + tối đa 3 người (tên, ngày sinh YYYY-MM-DD, giờ HH:MM, nơi sinh). TỐN TIỀN phía site (mô hình nhỏ, mức "standard":
 *  lá số gốc + các thế góc chiếu) — site trả kèm số tiền ước, ghi vào bảng. Hỏi lại thì bản mới thay bản cũ của tập. */
export async function phanTichAstrolasS2(tapId: number, d: { cauHoi?: string; nguoi?: NguoiSinh[]; ngonNgu?: string }): Promise<{ ok: true; data: CoSoS2 } | { ok: false; loi: string }> {
  const db = getDb(), me = await getCurrentUser();
  if (!db || !me || !(await laAdmin())) return { ok: false, loi: 'không có quyền' };
  const goc = (process.env.ASTROLAS_API_URL || '').replace(/\/+$/, ''), khoa = process.env.ASTROLAS_QA_KEY || '';
  if (!goc || !khoa) return { ok: false, loi: 'máy chủ chưa cấu hình cầu nối Astrolas (ASTROLAS_API_URL + ASTROLAS_QA_KEY)' };
  const cauHoi = String(d.cauHoi ?? '').trim();
  if (cauHoi.length < 8) return { ok: false, loi: 'câu hỏi quá ngắn: nêu rõ bạn muốn Astrolas phân tích điều gì' };
  const nguoi: NguoiSinh[] = [];
  for (const n of (Array.isArray(d.nguoi) ? d.nguoi : []).slice(0, 3)) {
    const ten = String(n?.ten ?? '').trim().slice(0, 120), ngay = String(n?.ngay ?? '').trim(), gioSinh = String(n?.gio ?? '').trim(), noi = String(n?.noi ?? '').trim().slice(0, 200);
    if (!ten && !ngay) continue;
    if (ngay && !/^\d{4}-\d{2}-\d{2}$/.test(ngay)) return { ok: false, loi: `ngày sinh "${ngay}" phải theo dạng năm-tháng-ngày, ví dụ 1990-07-23` };
    if (gioSinh && !/^\d{2}:\d{2}$/.test(gioSinh)) return { ok: false, loi: `giờ sinh "${gioSinh}" phải theo dạng giờ:phút, ví dụ 08:30` };
    nguoi.push({ ...(ten ? { ten } : {}), ...(ngay ? { ngay } : {}), ...(gioSinh ? { gio: gioSinh } : {}), ...(noi ? { noi } : {}) });
  }
  const nn = ['vi', 'en', 'es', 'fr', 'de', 'pt', 'it', 'zh', 'ja', 'ko', 'ru'].includes(String(d.ngonNgu)) ? String(d.ngonNgu) : 'vi';
  const than = { question_title: cauHoi.slice(0, 500),
    question_body: `${cauHoi}\n\n[Purpose: a video creator needs a grounded ASTROLOGICAL ANALYSIS to base a personal-viewpoint video on. For every claim, name the real chart factor behind it (planet, sign, house, aspect, with degrees when available). No social-media small talk, no greeting, no sign-off. Write in language: ${nn}.]`,
    question_lang: nn, platform: 'other', tone_target: 'expert', target_words: 380, depth: 'standard', request_id: `studio2-tap-${Number(tapId)}-${Date.now()}`,
    ...(nguoi.length ? { entities: nguoi.map((n) => ({ ...(n.ten ? { name: n.ten } : {}), ...(n.ngay ? { dob: n.ngay } : {}), ...(n.gio ? { birth_time: n.gio } : {}), ...(n.noi ? { birth_place: n.noi } : {}) })) } : {}) };
  type Tra = { ok?: boolean; answer_md?: string; error?: string; code?: string; details?: unknown; cost_estimate_usd?: number; sources?: { title?: string; url?: string }[];
    entities_used?: { name?: string; sun_sign?: string | null; moon_sign?: string | null; rising?: string | null; resolved?: boolean }[] };
  let tra: Tra | null = null, loiGoi = '';
  for (let lan = 0; lan < 2 && !tra; lan++) {   // site đứng sau Cloudflare: 52x thoáng qua thì thử lại một lần
    try {
      const r = await fetch(`${goc}/api/v1/qa/answer`, { method: 'POST', headers: { authorization: `Bearer ${khoa}`, 'content-type': 'application/json', accept: 'application/json' }, body: JSON.stringify(than), signal: AbortSignal.timeout(95_000) });
      const j = (await r.json().catch(() => null)) as Tra | null;
      if (r.status >= 500 && r.status !== 500) { loiGoi = `Astrolas trả ${r.status}`; continue; }
      if (!j) { loiGoi = `Astrolas trả ${r.status} không đọc được`; continue; }
      tra = j; if (!r.ok && !j.error) tra.error = `Astrolas trả ${r.status}${j.details ? `: ${JSON.stringify(j.details).slice(0, 200)}` : ''}`;
    } catch (e) { loiGoi = e instanceof Error && e.name === 'TimeoutError' ? 'Astrolas nghĩ quá 95 giây chưa trả lời' : `không gọi được Astrolas: ${e instanceof Error ? e.message : String(e)}`; }
  }
  if (!tra) return { ok: false, loi: loiGoi || 'không gọi được Astrolas' };
  const vanBan = String(tra.answer_md ?? '').replace(/<details>[\s\S]*?<\/details>/gi, '').replace(/<\/?(?:details|summary)>/gi, '').replace(/\s*\[conf:\s*[\d.]+\]/gi, '').trim();
  if (tra.ok === false || !vanBan) return { ok: false, loi: /\b429\b|rate.?limit/i.test(String(tra.error)) ? 'Astrolas đang giới hạn số lượt hỏi, thử lại sau ít phút' : `Astrolas không trả được bản phân tích: ${String(tra.error || tra.code || 'trả rỗng').slice(0, 240)}` };
  const nguon = (tra.sources ?? []).filter((x) => x?.url).slice(0, 8).map((x) => ({ title: String(x.title ?? x.url), url: String(x.url) }));
  const laSo = (tra.entities_used ?? []).map((x) => ({ ten: String(x.name ?? ''), mat_troi: String(x.sun_sign ?? ''), mat_trang: String(x.moon_sign ?? ''), moc: String(x.rising ?? ''), dung_duoc: x.resolved !== false }));
  const r = (await db.execute(sql`INSERT INTO xv_s2_co_so (tap_id, user_id, cau_hoi, nguoi, phan_tich, nguon, la_so, usd)
    VALUES (${Number(tapId)}, ${me.id}, ${cauHoi}, ${JSON.stringify(nguoi)}::jsonb, ${vanBan}, ${JSON.stringify(nguon)}::jsonb, ${JSON.stringify(laSo)}::jsonb, ${Number(tra.cost_estimate_usd ?? 0)})
    ON CONFLICT (tap_id) DO UPDATE SET user_id = EXCLUDED.user_id, cau_hoi = EXCLUDED.cau_hoi, nguoi = EXCLUDED.nguoi, phan_tich = EXCLUDED.phan_tich, nguon = EXCLUDED.nguon, la_so = EXCLUDED.la_so,
      usd = xv_s2_co_so.usd + EXCLUDED.usd, updated_at = now() RETURNING *`)) as unknown as Row[];
  return { ok: true, data: coSoTu(r[0]!) };
}

// BẢN ĐÃ SINH (anh 21/11/2026: "các ảnh, video, voice… đã sinh nhiều lần thì vẫn cho chọn thay đổi") — đọc mọi bản cũ của một shot / tập và chọn lại, 0đ.
export type BanDaSinh = { anh: { ds: string[]; dung: string }; video: { ds: { url: string; ban: string; luc: string; model: string; kf: string }[]; nhap: string; cuoi: string; lech: '' | 'chua_co' | 'anh_khac' }; giong: { dong: number; loi: string; dung: string; ds: { url: string; luc: string }[] }[] };
export async function banDaSinhS2(canhId: number): Promise<BanDaSinh | null> {
  const db = getDb(), id = Number(canhId); if (!db || !id) return null;
  const c = ((await db.execute(sql`SELECT keyframe_url, keyframe_uv, video_url, video_cuoi_url, video_phien_ban, thoai FROM xv_canh WHERE id = ${id}`)) as unknown as Row[])[0]; if (!c) return null;
  const uv = ((c.keyframe_uv ?? []) as string[]).filter(Boolean), kf = String(c.keyframe_url ?? '');
  const pb = ((c.video_phien_ban ?? []) as Row[]).filter((v) => v.url).map((v) => ({ url: String(v.url), ban: String(v.ban ?? 'nhap'), luc: String(v.luc ?? ''), model: String(v.model ?? '') }));
  // clip nào dựng từ ảnh nào: lượt video ghi nguyên ảnh đầu vào trong request → khớp theo URL ảnh của shot (anh 21/11/2026: đổi ảnh thì clip đi theo)
  const anhDs = kf && !uv.includes(kf) ? [...uv, kf] : uv;
  const jv = pb.length ? (await db.execute(sql`SELECT output_url, request::text AS rq FROM xv_job WHERE canh_id = ${id} AND loai IN ('video', 'nang_cap') AND coalesce(output_url, '') <> ''`)) as unknown as Row[] : [];
  const pbK = pb.map((v) => { const rq = String(jv.find((j) => j.output_url === v.url)?.rq ?? ''); return { ...v, kf: anhDs.find((a) => rq.includes(a)) ?? '' }; });
  const vDung = pbK.find((v) => v.url === String(c.video_cuoi_url || c.video_url || ''));
  const coVid = !!(c.video_cuoi_url || c.video_url), lech: '' | 'chua_co' | 'anh_khac' = !kf ? '' : !coVid ? 'chua_co' : vDung?.kf && vDung.kf !== kf ? 'anh_khac' : '';
  const th = (Array.isArray(c.thoai) ? c.thoai : []) as Row[];
  const jb = (await db.execute(sql`SELECT (request->>'dong')::int AS dong, output_url, created_at FROM xv_job WHERE canh_id = ${id} AND loai = 'am' AND request->>'dich' = 'thoai' AND trang_thai = 'xong' AND coalesce(output_url, '') <> '' ORDER BY id DESC`)) as unknown as Row[];
  const giong = th.map((t, i) => { const dung = String(t.url ?? ''), ds = jb.filter((j) => Number(j.dong ?? 0) === i).map((j) => ({ url: String(j.output_url), luc: String(j.created_at ?? '') }));
    if (dung && !ds.some((x) => x.url === dung)) ds.unshift({ url: dung, luc: '' }); return { dong: i, loi: String(t.loi ?? t.gon ?? ''), dung, ds }; });
  return { anh: { ds: anhDs, dung: kf }, video: { ds: pbK, nhap: String(c.video_url ?? ''), cuoi: String(c.video_cuoi_url ?? ''), lech }, giong };
}
export async function banNhacS2(tapId: number): Promise<{ dung: string; ds: { url: string; luc: string }[] } | null> {
  const db = getDb(), id = Number(tapId); if (!db || !id) return null;
  const t = ((await db.execute(sql`SELECT nhac_url FROM xv_tap WHERE id = ${id}`)) as unknown as Row[])[0]; if (!t) return null;
  const dung = String(t.nhac_url ?? '');
  const ds = ((await db.execute(sql`SELECT output_url, created_at FROM xv_job WHERE loai = 'am' AND request->>'dich' = 'nhac' AND trang_thai = 'xong' AND output_url LIKE ${`%/nhac/${id}-%`} ORDER BY id DESC LIMIT 40`)) as unknown as Row[]).map((j) => ({ url: String(j.output_url), luc: String(j.created_at ?? '') }));
  if (dung && !ds.some((x) => x.url === dung)) ds.unshift({ url: dung, luc: '' });
  return { dung, ds };
}

/** MẶT BẰNG TƯƠNG TÁC (anh 30/11/2026 "bố cục từng shot, kéo thả nhân vật, hướng nhìn, hướng camera — 2D và 3D"): Studio 2 kéo máy / điểm ngắm / người /
 *  hướng thân trên mặt bằng 2D hoặc khung 3D, thả tay là lưu đúng phần đổi vào xv_canh.may_3d (giữ nguyên mọi trường khác của vị trí). Kéo máy hay điểm
 *  ngắm = người đã chọn khung → khoa_nhin (Blender không ngắm lại). Trả lỗi nối máy (trục 180°, quay lưng, máy trong người) của shot này với shot trước
 *  và của shot sau với shot này, để trang cảnh báo ngay. 0đ. */
export async function luuMay3dS2(canhId: number, patch: { dat?: number[]; nhin?: number[]; ong_kinh?: number; vi_tri?: { ten: string; tam?: number[]; huong?: number }[] }): Promise<{ ok: true; data: { canh: string[]; sau: string[]; may_3d: May3d } } | { ok: false; loi: string }> {
  const db = getDb(); const me = await getCurrentUser();
  if (!db || !me || !(await laAdmin())) return { ok: false, loi: 'không có quyền' };
  const so = (a: unknown, n: number) => Array.isArray(a) && a.length >= n && a.slice(0, n).every((x) => Number.isFinite(Number(x))) ? a.slice(0, n).map((x) => Math.round(Number(x))) : null;
  const r = (await db.execute(sql`SELECT * FROM xv_canh WHERE id = ${canhId}`)) as unknown as Row[];
  if (!r[0]) return { ok: false, loi: 'không thấy cảnh' };
  const c = mapCanh(r[0]);
  if (!c.may_3d) return { ok: false, loi: 'cảnh này chưa có khung 3D (chưa đặt máy) — dựng khung 3D ở studio trước' };
  const m: May3d = JSON.parse(JSON.stringify(c.may_3d));
  const dat = patch.dat && so(patch.dat, 2), nhin = patch.nhin && so(patch.nhin, 2);
  if (dat) m.dat = [dat[0]!, dat[1]!, so(patch.dat, 3)?.[2] ?? m.dat[2] ?? 150];
  if (nhin) m.nhin = [nhin[0]!, nhin[1]!, so(patch.nhin, 3)?.[2] ?? m.nhin[2] ?? 150];
  if (dat || nhin) { m.khoa_nhin = true; delete (m as { tu_dong?: unknown }).tu_dong; }
  if (patch.ong_kinh != null) { const mm = Math.round(Number(patch.ong_kinh)); if (!(mm >= 8 && mm <= 300)) return { ok: false, loi: `ống kính ${patch.ong_kinh}mm ngoài khoảng 8–300` }; m.ong_kinh = mm; }
  for (const p of patch.vi_tri ?? []) {
    const v = m.vi_tri.find((x) => x.ten === p.ten);
    if (!v) return { ok: false, loi: `không có "${p.ten}" trong khung 3D của cảnh` };
    const t = p.tam && so(p.tam, 2); if (t) v.tam = [t[0]!, t[1]!, so(p.tam, 3)?.[2] ?? v.tam[2] ?? 0];
    if (p.huong != null && Number.isFinite(Number(p.huong))) v.huong = ((Math.round(Number(p.huong)) % 360) + 360) % 360;
  }
  await chupTruoc(db, { bang: 'xv_canh', id: canhId, cot: ['may_3d'], moTa: 'sửa mặt bằng / khung 3D (Studio 2)', nguoi: me.email });
  await db.execute(sql`UPDATE xv_canh SET may_3d = ${JSON.stringify(m)}::jsonb, updated_at = now() WHERE id = ${canhId}`);
  return { ok: true, data: { ...(await loiMayQuanh(db, c.tap_id, canhId, { may_3d: m })), may_3d: m } };
}
/** LIỀN MẠCH CẢ TẬP cho Studio 2 (anh 30/11/2026 "sự liền mạch giữa các shot … làm đi"): CHÍNH hai hàm studio.on.tc dùng ở Lưới / cổng keyframe —
 *  loiMachTap (đỏ: đứt chỗ đứng, chuỗi chú ý, trục, hướng đi…) + canhBaoMachTap (vàng: 30°, eye trace, khoảng nhìn…) — không luật riêng.
 *  Kèm soTruc (shot so trục 180° của từng shot, bỏ qua shot cố ý vượt trục), danh sách tên nhân vật (đầu trục) và cỡ cảnh (luật trao đồ cần cận tay). 0đ. */
/** BẢN 2D + ANIMATIC 0₫ (anh 30/11/2026: "chưa sinh keyframe vẫn phải tạo được bản 2D và animatic để nhìn rõ từng khung hình diễn ra thế nào"):
 *  mỗi shot hai khung vẽ máy — ĐẦU và CUỐI shot — từ sổ không gian (có) hoặc từ người gắn vào shot (chưa có), kèm tên, bối cảnh, hành động, lời.
 *  Studio 2 đặt hai khung này vào chỗ ảnh khi shot chưa có keyframe → lưới + trình phát (animatic) chạy ngay. Không gọi AI. */
export async function bang2dTapS2(tapId: number): Promise<{ ok: true; data: Record<number, { dau: string; ket: string }> } | { ok: false; loi: string }> {
  const db = getDb();
  if (!db || !(await laAdmin())) return { ok: false, loi: 'không có quyền' };
  const tr = (await db.execute(sql`SELECT * FROM xv_tap WHERE id = ${tapId}`)) as unknown as Row[];
  if (!tr[0]) return { ok: false, loi: 'không thấy tập' };
  const tap = mapTap(tr[0]);
  const pr = (await db.execute(sql`SELECT kinh_thanh->>'ti_le' AS ti_le FROM xv_phim WHERE id = ${tap.phim_id}`)) as unknown as Row[];
  const ngang = String(pr[0]?.ti_le ?? '9:16') === '16:9', W = ngang ? 640 : 360, H = ngang ? 360 : 640;
  const nv = ((await db.execute(sql`SELECT * FROM xv_nhan_vat WHERE phim_id = ${tap.phim_id} ORDER BY id`)) as unknown as Row[]).map(mapNhanVat);
  const hang = (await db.execute(sql`SELECT * FROM xv_canh WHERE tap_id = ${tapId} ORDER BY thu_tu, id`)) as unknown as Row[];
  const mbS2 = new Map(hang.filter((x) => x.mb_s2 && Array.isArray((x.mb_s2 as May3d).dat)).map((x) => [Number(x.id), x.mb_s2 as May3d]));
  const ds = locNhanh(hang.map(mapCanh), 'A');
  const out: Record<number, { dau: string; ket: string }> = {};
  ds.forEach((c, i) => {
    const bc = (c.nhan_vat ?? []).map((id) => nv.find((x) => x.id === id)).find((x) => x?.loai === 'boi_canh')?.ten ?? c.canh ?? '';
    const loi = dongThoai(c, nv).map((d) => (d.nhan_vat ? `${d.nhan_vat}: ` : '') + d.loi).join(' / ');
    // shot có mặt bằng Studio 2 → khung 2D chiếu từ chính mặt bằng đó (kéo người / máy là khung đổi theo); chưa có → sổ không gian / người gắn như cũ
    const mb = mbS2.get(c.id);
    const ve = (luc: 'dau' | 'ket') => { const s = mb ? veShotTuMb(c, mb, nv.map((x, k) => ({ ...x, khoi_3d: khoiS2(x, k) })), { luc, doc: !ngang }) : veShotTuCanh(c, kgCua(tap.khong_gian, c), nv, { luc, sau: ds[i + 1] ?? null, tuGan: true });
      return s ? svgSoDoShot({ ...s, bang: true, boi_canh: bc, dien: moTaVi(c) || c.hanh_dong || '', thoai: luc === 'dau' ? loi : '' }, { W, H }) : ''; };
    out[c.id] = { dau: ve('dau'), ket: ve('ket') };
  });
  return { ok: true, data: out };
}

export async function machTapS2(tapId: number): Promise<{ ok: true; data: { loi: Record<number, string[]>; canhBao: Record<number, string[]>; soTruc: Record<number, number | null>; nhanVat: string[]; co: Record<number, string> } } | { ok: false; loi: string }> {
  const db = getDb();
  if (!db || !(await laAdmin())) return { ok: false, loi: 'không có quyền' };
  const tr = (await db.execute(sql`SELECT * FROM xv_tap WHERE id = ${tapId}`)) as unknown as Row[];
  if (!tr[0]) return { ok: false, loi: 'không thấy tập' };
  const tap = mapTap(tr[0]);
  const nv = ((await db.execute(sql`SELECT * FROM xv_nhan_vat WHERE phim_id = ${tap.phim_id} ORDER BY id`)) as unknown as Row[]).map(mapNhanVat);
  const hang = (await db.execute(sql`SELECT * FROM xv_canh WHERE tap_id = ${tapId} ORDER BY thu_tu, id`)) as unknown as Row[];
  const ds = locNhanh(hang.map(mapCanh), 'A');
  // trục 180° vẽ trên mặt bằng Studio 2: so theo mặt bằng Studio 2 (mb_s2, chưa có thì may_3d studio); shot Studio 2 coi như cùng một bộ set của tập
  const mbS2 = new Map(hang.filter((x) => x.mb_s2 && Array.isArray((x.mb_s2 as May3d).dat)).map((x) => [Number(x.id), x.mb_s2 as May3d]));
  const dsMb = ds.map((c) => (mbS2.has(c.id) ? { ...c, may_3d: mbS2.get(c.id)! } : c));
  const ids = [...new Set(ds.map((c) => boSetCuaShot(c, nv)).filter((x): x is number => !!x))];
  const sets = ids.length ? ((await db.execute(sql`SELECT * FROM xv_bo_set WHERE id IN (${sql.join(ids.map((i) => sql`${i}`), sql`, `)})`)) as unknown as Row[]).map(mapBoSet) : [];
  const ten = nv.filter((x) => x.loai === 'nhan_vat').map((x) => x.ten), laNv = (t: string) => ten.includes(t);
  const soTruc: Record<number, number | null> = {}, co: Record<number, string> = {};
  dsMb.forEach((c, i) => { const tr = c.may_3d && !c.may_3d.qua_truc ? shotSoTruc(dsMb, i) : null; soTruc[c.id] = tr?.may_3d && (mbS2.has(c.id) || boSetCuaShot(tr, nv) === boSetCuaShot(c, nv)) ? tr.id : null; co[c.id] = c.ky_thuat?.co_canh ?? ''; });   // cùng điều kiện loiNoiMay: cùng set, shot không khai cố ý vượt trục
  return { ok: true, data: { loi: loiMachTap(ds, nv, sets, tap.phan_canh, tap.khong_gian), canhBao: canhBaoMachTap(ds, laNv, tap.phan_canh, tap.khong_gian), soTruc, nhanVat: ten, co } };
}
/** cảnh báo nối máy (trục 180°, hướng nhìn) của shot vừa sửa + shot 3D kế sau nó, đọc theo bản mới chưa kịp đọc lại */
async function loiMayQuanh(db: NonNullable<ReturnType<typeof getDb>>, tapId: number, canhId: number, moi: Partial<Canh>): Promise<{ canh: string[]; sau: string[] }> {
  const t = (await db.execute(sql`SELECT phim_id FROM xv_tap WHERE id = ${tapId}`)) as unknown as Row[];
  const nv = ((await db.execute(sql`SELECT * FROM xv_nhan_vat WHERE phim_id = ${Number(t[0]?.phim_id ?? 0)} ORDER BY id`)) as unknown as Row[]).map(mapNhanVat);
  const ds = locNhanh(((await db.execute(sql`SELECT * FROM xv_canh WHERE tap_id = ${tapId} ORDER BY thu_tu, id`)) as unknown as Row[]).map(mapCanh), 'A');
  const i = ds.findIndex((x) => x.id === canhId); if (i >= 0) ds[i] = { ...ds[i]!, ...moi };
  const loiCua = (j: number) => { const x = ds[j]; if (!x?.may_3d) return []; const sid = boSetCuaShot(x, nv); return sid ? loiNoiMay(x, nv, { id: sid }, shotSoTruc(ds, j)) : []; };
  const sau = i >= 0 ? ds.findIndex((x, j) => j > i && x.may_3d) : -1;
  return { canh: i >= 0 ? loiCua(i) : [], sau: sau >= 0 && !ds[sau]!.may_3d?.qua_truc && shotSoTruc(ds, sau)?.id === canhId ? loiCua(sau) : [] };
}

/** THÊM / BỎ một nhân vật hoặc đồ vật khỏi shot — MỘT lần ghi cho cả danh sách của shot (xv_canh.nhan_vat) lẫn mặt bằng (may_3d.vi_tri), để hai nơi không bao giờ lệch.
 *  Thêm: chép chỗ đứng + trang phục + chỗ ở từ shot gần nhất có người / vật đó (ưu tiên shot trước), bỏ phần chỉ riêng shot kia (nhịp, động tác, chỗ kết);
 *  chưa shot nào có thì đặt cạnh điểm ngắm của máy. Bỏ: gỡ khỏi vi_tri, gỡ luôn mọi chỗ trỏ tên đó (khung, nham, cầm, nhìn). Bối cảnh / phong cách chỉ ghi danh sách. */
export async function nvShotS2(canhId: number, nvId: number, co: boolean): Promise<{ ok: true; data: { nhan_vat: (number | string)[]; may_3d: May3d | null; canh: string[]; sau: string[] } } | { ok: false; loi: string }> {
  const db = getDb(); const me = await getCurrentUser();
  if (!db || !me || !(await laAdmin())) return { ok: false, loi: 'không có quyền' };
  const r = (await db.execute(sql`SELECT * FROM xv_canh WHERE id = ${canhId}`)) as unknown as Row[];
  if (!r[0]) return { ok: false, loi: 'không thấy cảnh' };
  const c = mapCanh(r[0]);
  const t = (await db.execute(sql`SELECT phim_id FROM xv_tap WHERE id = ${c.tap_id}`)) as unknown as Row[];
  const nr = (await db.execute(sql`SELECT * FROM xv_nhan_vat WHERE id = ${Number(nvId)} AND phim_id = ${Number(t[0]?.phim_id ?? 0)}`)) as unknown as Row[];
  if (!nr[0]) return { ok: false, loi: 'nhân vật / đồ vật không thuộc phim này' };
  const n = mapNhanVat(nr[0]), laCua = (x: unknown) => Number(x) === n.id || x === n.ten;
  const cu = Array.isArray(c.nhan_vat) ? c.nhan_vat : [], nvMoi = co ? (cu.some(laCua) ? cu : [...cu, n.id]) : cu.filter((x) => !laCua(x));
  let m: May3d | null = c.may_3d ? JSON.parse(JSON.stringify(c.may_3d)) : null;
  if (m && (n.loai === 'nhan_vat' || n.loai === 'dao_cu')) {
    m.vi_tri = Array.isArray(m.vi_tri) ? m.vi_tri : [];
    const coSan = m.vi_tri.some((v) => v.ten === n.ten);
    if (co && !coSan) {
      const ds = locNhanh(((await db.execute(sql`SELECT * FROM xv_canh WHERE tap_id = ${c.tap_id} ORDER BY thu_tu, id`)) as unknown as Row[]).map(mapCanh), 'A');
      const k = ds.findIndex((x) => x.id === canhId), gan = ds.map((x, j) => ({ x, d: j < k ? k - j - 0.5 : j - k })).filter(({ x }) => x.id !== canhId && x.may_3d?.vi_tri?.some((v) => v.ten === n.ten)).sort((a, b) => a.d - b.d)[0];
      const mau = gan ? gan.x.may_3d!.vi_tri.find((v) => v.ten === n.ten)! : null;
      // giữ thứ bám người / vật suốt cảnh (chỗ đứng, hướng, trang phục, chỗ ở); bỏ thứ chỉ riêng shot kia (nhịp, động tác, tay, chỗ / trạng thái lúc kết, rời set)
      const giu = Object.fromEntries(Object.entries(mau ?? {}).filter(([k]) => !/_den$/.test(k) && !['nhip', 'dien', 'den', 'het', 'tay'].includes(k))) as May3d['vi_tri'][number];
      const cam = giu.cam && m.vi_tri.some((v) => v.ten === giu.cam) ? giu.cam : undefined;
      const [nx = 0, ny = 0] = m.nhin, [dx = 0, dy = 0] = m.dat, L = Math.hypot(nx - dx, ny - dy) || 1, lech = 60 * m.vi_tri.length;
      m.vi_tri.push(mau ? { ...giu, ten: n.ten, ...(cam ? { cam } : { cam: undefined }) } : { ten: n.ten, tam: [Math.round(nx - ((ny - dy) / L) * lech), Math.round(ny + ((nx - dx) / L) * lech), 0], huong: Math.round((Math.atan2(dx - nx, -(dy - ny)) * 180) / Math.PI + 360) % 360 });
      m.vi_tri = JSON.parse(JSON.stringify(m.vi_tri));
    } else if (!co && coSan) {
      const tam = m.vi_tri.find((v) => v.ten === n.ten)!.tam;
      m.vi_tri = m.vi_tri.filter((v) => v.ten !== n.ten).map((v) => { const o = { ...v }; if (o.cam === n.ten) { delete o.cam; o.tam = [tam[0]!, tam[1]!, 0]; } if (o.nhin_ai === n.ten) delete o.nhin_ai; if (o.nhin_ai_den === n.ten) delete o.nhin_ai_den; return o; });
      if (Array.isArray(m.khung)) { m.khung = m.khung.filter((x) => x !== n.ten); if (!m.khung.length) delete m.khung; }
      if (m.nham === n.ten) delete m.nham; if (m.chuyen_toi === n.ten) delete m.chuyen_toi;
    }
  }
  const doiM = JSON.stringify(m) !== JSON.stringify(c.may_3d ?? null), doiN = JSON.stringify(nvMoi) !== JSON.stringify(cu);
  if (!doiM && !doiN) return { ok: true, data: { nhan_vat: cu, may_3d: c.may_3d ?? null, canh: [], sau: [] } };
  await chupTruoc(db, { bang: 'xv_canh', id: canhId, cot: ['nhan_vat', 'may_3d'], moTa: `${co ? 'thêm' : 'bỏ'} ${n.ten} ${co ? 'vào' : 'khỏi'} shot — danh sách + mặt bằng (Studio 2)`, nguoi: me.email });
  await db.execute(sql`UPDATE xv_canh SET nhan_vat = ${JSON.stringify(nvMoi)}::jsonb, may_3d = ${m ? JSON.stringify(m) : null}::jsonb, updated_at = now() WHERE id = ${canhId}`);
  const loi = m ? await loiMayQuanh(db, c.tap_id, canhId, { may_3d: m, nhan_vat: nvMoi }) : { canh: [], sau: [] };
  return { ok: true, data: { nhan_vat: nvMoi, may_3d: m, ...loi } };
}

/** chọn lại một bản đã sinh của shot — chỉ nhận URL thuộc đúng shot đó (không cho trỏ sang tệp lạ) */
export async function chonBanS2(canhId: number, loai: 'anh' | 'video' | 'giong', url: string, dong = 0): Promise<{ ok: true; data: undefined } | { ok: false; loi: string }> {
  const db = getDb(), id = Number(canhId), u = String(url ?? ''); if (!db || !id || !u) return { ok: false, loi: 'thiếu cảnh / bản' };
  const b = await banDaSinhS2(id); if (!b) return { ok: false, loi: 'không thấy cảnh' };
  // ảnh / clip đi qua đúng hàm gốc của studio (chụp sổ hoàn tác, bóc tách ảnh, chép mốc đoạn) — không chép lại câu UPDATE ở đây
  if (loai === 'anh') { if (!b.anh.ds.includes(u)) return { ok: false, loi: 'ảnh không thuộc shot này' };
    const k = await chonKeyframe(id, u); if (!k.ok) return k;
    // ảnh này đã có clip → đổi clip theo luôn (bản mới nhất dựng từ ảnh đó); chưa có thì giữ clip, trang báo lệch
    const v = [...b.video.ds].reverse().find((x) => x.kf === u); return v ? chonPhienBan(id, v.url, v.ban === 'cuoi' ? 'cuoi' : 'nhap') : k; }
  if (loai === 'video') { const v = b.video.ds.find((x) => x.url === u); if (!v) return { ok: false, loi: 'clip không thuộc shot này' };
    return chonPhienBan(id, u, v.ban === 'cuoi' ? 'cuoi' : 'nhap'); }
  const d = b.giong[Number(dong)]; if (!d || !d.ds.some((x) => x.url === u)) return { ok: false, loi: 'giọng không thuộc dòng thoại này' };
  await db.execute(sql`UPDATE xv_canh SET thoai = jsonb_set(thoai, ${`{${Number(dong)},url}`}::text[], ${JSON.stringify(u)}::jsonb), updated_at = now() WHERE id = ${id}`);
  return { ok: true, data: undefined };
}
export async function chonNhacS2(tapId: number, url: string): Promise<{ ok: true; data: undefined } | { ok: false; loi: string }> {
  const db = getDb(), id = Number(tapId), u = String(url ?? ''); const b = await banNhacS2(id); if (!db || !b) return { ok: false, loi: 'không thấy tập' };
  if (!b.ds.some((x) => x.url === u)) return { ok: false, loi: 'nhạc không thuộc tập này' };
  await db.execute(sql`UPDATE xv_tap SET nhac_url = ${u}, updated_at = now() WHERE id = ${id}`); return { ok: true, data: undefined };
}

/** GIỌNG CỦA MỘT NHÂN VẬT (Studio 2 › Chi tiết nhân vật — góp ý #1782 "Chi tiết Nhân vật ko thấy có voice"): giọng cố định đang gắn (model + giọng + bản nghe mẫu)
 *  và danh sách giọng của model đó để chọn. Chưa gắn = máy tự chọn một giọng riêng (khác các nhân vật khác) ở lượt đọc lời đầu tiên rồi lưu lại. Chỉ đọc, 0đ. */
export async function giongNvS2(phimId: number, nhanVatId: number): Promise<{ model: string; voice: string; mau: string; ds: { id: string; ten: string }[] } | null> {
  const db = getDb(); if (!db) return null;
  const r = ((await db.execute(sql`SELECT giong_model, giong_id, giong_mau_url FROM xv_nhan_vat WHERE id = ${Number(nhanVatId)} AND phim_id = ${Number(phimId)}`)) as unknown as Row[])[0];
  if (!r) return null;
  const model = String(r.giong_model || '') || MODEL_GIONG_MAC_DINH();
  return { model, voice: String(r.giong_id || ''), mau: String(r.giong_mau_url || ''), ds: await giongCua(model).catch(() => []) };
}
/** Chọn giọng cố định cho nhân vật từ Studio 2 (0đ, không sinh gì): mọi lời nhân vật này nói ở các lượt đọc sau dùng giọng này, cả bộ phim. */
export async function chonGiongS2(phimId: number, nhanVatId: number, voice: string): Promise<{ ok: true; data: undefined } | { ok: false; loi: string }> {
  const g = await giongNvS2(phimId, nhanVatId); if (!g) return { ok: false, loi: 'nhân vật không thuộc phim này' };
  const v = String(voice ?? ''); if (!v) return { ok: false, loi: 'chọn một giọng' };
  const k = await chonGiong(Number(nhanVatId), g.model, v); return k.ok ? { ok: true, data: undefined } : { ok: false, loi: k.loi || 'không lưu được giọng' };
}

/** VIẾT NHIỀU TẬP LIỀN (anh 03/12/2026 "viết tiếp 100 tập… tự động"): việc nền — tạo lần lượt `soTap` tập mới cuối phim, mỗi tập viết bằng đường đấu ý
 *  (y-tuong-dau.ts: sổ sự thật + chi tiết gài + chống lặp + khuôn sáo tự lớn + rà cả bộ mỗi 10 tập). Tập sau chỉ bắt đầu khi tập trước ghi xong sổ.
 *  Tối đa 20 tập một lượt (mỗi tập ~6–7 phút, ~25₫ theo cổng donk). Tập hỏng thì dừng, báo tập nào. */
/** SỬA TAY sổ sự thật của một tập (cham_kich_ban.tuyen.so): tập sau đọc sổ này khi viết — người dùng gỡ sự thật sai / thêm chi tiết gài */
export async function suaSoTapS2(tapId: number, so: { su_that?: string[]; gai_mo?: string[]; gai_tra?: string[]; mo_tip?: string[] }): Promise<{ ok: true } | { ok: false; loi: string }> {
  const db = getDb(), me = await getCurrentUser(); if (!db || !me) return { ok: false, loi: 'không có quyền' };
  const ds = (x: unknown) => (Array.isArray(x) ? x : []).map((v) => String(v ?? '').trim()).filter(Boolean).slice(0, 60);
  const sach = { su_that: ds(so?.su_that), gai_mo: ds(so?.gai_mo), gai_tra: ds(so?.gai_tra), mo_tip: ds(so?.mo_tip) };
  await db.execute(sql`UPDATE xv_tap SET cham_kich_ban = jsonb_set(coalesce(cham_kich_ban, '{}'::jsonb) || jsonb_build_object('tuyen', coalesce(cham_kich_ban->'tuyen', '{}'::jsonb)), '{tuyen,so}', ${JSON.stringify(sach)}::jsonb), updated_at = now() WHERE id = ${tapId}`);
  return { ok: true };
}
export async function vietNhieuTapS2(phimId: number, soTap: number, brief: string, giay = 35): Promise<{ ok: true; viec: number } | { ok: false; loi: string }> {
  const db = getDb(), me = await getCurrentUser(); if (!db || !me) return { ok: false, loi: 'không có quyền' };
  const n = Math.max(1, Math.min(20, Math.round(Number(soTap) || 0))); if (!String(brief ?? '').trim()) return { ok: false, loi: 'thiếu ý tưởng chung của bộ phim' };
  const p = ((await db.execute(sql`SELECT ten FROM xv_phim WHERE id = ${phimId}`)) as unknown as { ten: string }[])[0]; if (!p) return { ok: false, loi: 'không thấy phim' };
  const viec = await chayViecNen(db, { phimId, tapId: null, viec: 'viet_nhieu_tap', nhan: `Viết ${n} tập liền` }, async (buoc) => {
    for (let i = 1; i <= n; i++) {
      await buoc(`Tập ${i}/${n}: tạo tập…`);
      const t = await taoTap(phimId, `${p.ten} — tập mới`); if (!t.ok) return { ok: false, loi: `tạo tập ${i}: ${t.loi}` };
      const so = ((await db.execute(sql`SELECT so FROM xv_tap WHERE id = ${t.data}`)) as unknown as { so: number }[])[0]?.so;
      await db.execute(sql`UPDATE xv_tap SET ten = ${`${p.ten} — tập ${so}`}, brief = ${brief}, thoi_luong_s = ${giay} WHERE id = ${t.data}`);
      await buoc(`Tập ${i}/${n} (tập ${so}): đấu ý tưởng + viết…`);
      const v = await vietKichBanTap(t.data, brief, giay, undefined, true); if (!v.ok) return { ok: false, loi: `viết tập ${so}: ${v.loi}` };
      const ten = ((await db.execute(sql`SELECT cham_kich_ban->'tuyen'->'y'->(coalesce((cham_kich_ban->'tuyen'->>'chon')::int, 0))->>'ten' AS t FROM xv_tap WHERE id = ${t.data}`)) as unknown as { t: string | null }[])[0]?.t;
      if (ten) await db.execute(sql`UPDATE xv_tap SET ten = ${`${p.ten} — tập ${so}: ${ten}`} WHERE id = ${t.data}`);
    }
    return { ok: true };
  });
  return { ok: true, viec };
}
