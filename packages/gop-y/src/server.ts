// HÒM GÓP Ý DÙNG CHUNG — phần máy chủ. Gom từ apps/xuong-video/src/lib/gop-y.ts (10/10/2026) để mọi app con dùng MỘT bản:
// card = human_tasks platform_key 'backlink', source_platform 'feedback', project = `duAn` → mos2.on.tc/p/<duAn>/plays;
// luồng trao đổi trong prep_payload.trao_doi, trạng thái prep_payload.site_status[duAn].
// Mỗi app chỉ giữ một tệp 'use server' mỏng: lấy người đăng nhập + R2 của app rồi gọi các hàm ở đây.
// Claude nhặt bằng `GOPY_PROJECT=<duAn> scripts/gop-y.sh`.
import 'server-only';
import { randomUUID } from 'node:crypto';
import { sql } from 'drizzle-orm';
import { getDb } from '@mos2/db';
import fs from 'node:fs';
import path from 'node:path';
import { choKySu, choToi, conTrongTran, nhanTreo, luotDangChay, viecTuNhatKy, KY_SU_HOM, DEM_RONG, type DemGopY } from './dem';

export type Nguoi = { email: string; displayName?: string | null; role: string };
export type TinTraoDoi = { nguoi: string; noiDung: string; xuLy: string | null; luc: string; anh: string[]; trang?: string; nguCanh?: string };
export type GopYCuaToi = {
  id: number; loai: string; noiDung: string; trang: string; trangThai: string; luc: string; capNhat: string; soTin: number;
  tinCuoi: { nguoi: string; noiDung: string; luc: string; xuLy: string | null } | null;
  /** card đang chờ CHÍNH người xem (kỹ sư hỏi chưa ai đáp / kẹt) — số đỏ trên nút 💬 (CHUAN.md) */
  choYKien?: boolean;
};
export type Kq = { ok: boolean; error?: string };
export type { DemGopY } from './dem';
export { demTuDs, choKySu, TRAN_DANG_LAM_MS } from './dem';
/** Luật riêng của app (vd mos2: team ETP gửi được, lọc card theo nguồn etp, admin thấy card máy tạo, trạng thái qua setBacklinkSite). */
export type TuyChon = {
  /** app đã tự xét quyền gửi (thay luật mặc định admin-only) */
  choPhepGui?: boolean;
  /** chỉ lấy card có source_url khớp / không khớp mẫu regex Postgres */
  locNguon?: { mau: string; khop: boolean };
  /** kỹ sư phụ trách khác KY_SU_HOM của hòm (vd castle.on.tc nằm trong hòm mos2 nhưng do 'thang' xử) */
  kySu?: string;
  /** admin thấy thêm card có người gửi là máy (vd 'may-quet', 'claude') */
  nguoiMay?: string[];
  /** HÒM RIÊNG TỪNG NGƯỜI GỬI (MBT: 3 ADMIN + Dev cùng gửi, anh 10/12/2026 "ko xem của người khác"):
   *  'cua-toi' = nút sáng / chấm đỏ / dải đầu hòm chỉ đếm card do CHÍNH người xem gửi, lượt kỹ sư không gắn card của họ thì không tính;
   *  'ca-hom'  = người được thấy cả hòm (app chỉ định): tab Của tôi liệt kê card của MỌI người gửi (vẫn trong locNguon), đếm cả hòm như thường. */
  rieng?: 'cua-toi' | 'ca-hom';
  /** ghi trạng thái theo đường của app (thay datTrangThai/henHomNay mặc định) */
  datTrangThai?: (id: number, hom: string, st: string, url: string) => Promise<unknown>;
  henHomNay?: (id: number, hom: string) => Promise<unknown>;
};
const dsHom = (duAn: string | string[]) => (Array.isArray(duAn) ? duAn : [duAn]);
const trongHom = (duAn: string | string[]) => sql`project_id IN (${sql.join(dsHom(duAn).map((h) => sql`${h}`), sql`, `)})`;
/** Ngoài admin, chỉ đọc / trả lời card chính mình gửi. */
const cuaMinh = (me: Nguoi) => (me.role === 'admin' ? sql`` : sql`AND lower(prep_payload->'trao_doi'->0->>'nguoi') = lower(${me.email})`);
async function ghiTT(o: TuyChon | undefined, duAn: string, id: number, st: string, url = ''): Promise<unknown> { return o?.datTrangThai ? o.datTrangThai(id, duAn, st, url) : datTrangThai(duAn, id, st, url); }
async function hen(o: TuyChon | undefined, duAn: string, id: number) { if (o?.henHomNay) await o.henHomNay(id, duAn); else await henHomNay(duAn, id); }

export type R2 = { r2Enabled: () => boolean; uploadToR2: (key: string, buf: Buffer, type: string) => Promise<string | null> };

const homNayVN = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date());

/** Ảnh đính kèm (data URL đã thu nhỏ ở trình duyệt) → R2 thư mục `thuMuc`, trả URL công khai. */
export async function taiAnh(me: Nguoi | null, dataUrl: string, thuMuc: string, r2: R2): Promise<{ ok: boolean; url?: string; error?: string }> {
  if (!me) return { ok: false, error: 'chưa đăng nhập' };
  const m = (dataUrl || '').match(/^data:(image\/\w+);base64,(.+)$/s);
  if (!m) return { ok: false, error: 'không phải ảnh base64' };
  const buf = Buffer.from(m[2]!, 'base64');
  if (buf.length > 8_000_000) return { ok: false, error: 'ảnh quá lớn (>8MB)' };
  if (!r2.r2Enabled()) return { ok: false, error: 'storage chưa cấu hình' };
  const url = await r2.uploadToR2(`${thuMuc}/${randomUUID()}.${m[1]!.split('/')[1]}`, buf, m[1]!);
  return url ? { ok: true, url } : { ok: false, error: 'upload thất bại' };
}

async function datTrangThai(duAn: string, id: number, st: string, url = '') {
  const db = getDb()!;
  await db.execute(sql`UPDATE human_tasks SET prep_payload = COALESCE(prep_payload, '{}'::jsonb)
      || jsonb_build_object('site_status', COALESCE(prep_payload->'site_status', '{}'::jsonb) || jsonb_build_object(${duAn}::text, to_jsonb(${st}::text)))
      || jsonb_build_object('site_url', COALESCE(prep_payload->'site_url', '{}'::jsonb) || jsonb_build_object(${duAn}::text, to_jsonb(${url}::text))),
      status = CASE WHEN ${st} IN ('completed','verified') THEN 'completed' ELSE 'pending' END,
      completed_at = CASE WHEN ${st} IN ('completed','verified') THEN now() ELSE NULL END, updated_at = now()
    WHERE id = ${id} AND platform_key = 'backlink'`);
}
async function henHomNay(duAn: string, id: number) {
  const db = getDb()!;
  await db.execute(sql`UPDATE human_tasks SET prep_payload = COALESCE(prep_payload, '{}'::jsonb)
      || jsonb_build_object('site_scheduled_at', COALESCE(prep_payload->'site_scheduled_at', '{}'::jsonb) || jsonb_build_object(${duAn}::text, to_jsonb(${homNayVN()}::text))),
      updated_at = now() WHERE id = ${id} AND platform_key = 'backlink'`);
}

/** Gửi góp ý → card pending trên plays `duAn`, hẹn hôm nay. Admin-only như hòm mos2. */
export async function guiGopY(duAn: string, me: Nguoi | null, input: { loai: string; noiDung: string; trang: string; anhUrls: string[]; nguCanh?: string }, o?: TuyChon): Promise<Kq & { id?: number }> {
  if (!me || (me.role !== 'admin' && !o?.choPhepGui)) return { ok: false, error: 'không có quyền' };
  const db = getDb();
  if (!db) return { ok: false, error: 'no db' };
  const noiDung = input.noiDung.trim();
  if (!noiDung) return { ok: false, error: 'Chưa gõ mô tả.' };
  const trang = String(input.trang || '').slice(0, 1000);
  const nguCanh = String(input.nguCanh || '').slice(0, 3000);
  const anh = (Array.isArray(input.anhUrls) ? input.anhUrls : []).filter((u) => /^https?:\/\//.test(u)).slice(0, 6);
  const dongDau = (noiDung.split('\n')[0] ?? '').trim().slice(0, 60);
  const title = input.loai === 'cau_hoi' ? `Hỏi: ${dongDau}` : dongDau;
  const draft = [noiDung, trang ? `[Trang báo lỗi ↗](${trang})` : '', nguCanh ? `Ngữ cảnh: ${nguCanh}` : '', ...anh.map((u) => `![ảnh](${u})`)].filter(Boolean).join('\n\n').slice(0, 20_000);
  const goc: TinTraoDoi = { nguoi: me.email, noiDung: noiDung.slice(0, 4000), xuLy: null, luc: new Date().toISOString(), anh, trang: trang || undefined, nguCanh: nguCanh || undefined };
  const pp = { source_url: trang, source_platform: 'feedback', draft, loai: input.loai === 'cau_hoi' ? 'cau_hoi' : 'loi', trao_doi: [goc] };
  const r = (await db.execute(sql`
    INSERT INTO human_tasks (tenant_id, project_id, title, instructions, prep_payload, platform_key, status, publish_url)
    VALUES ('self', ${duAn}, ${title}, ${`${noiDung}\n\nTrang báo: ${trang}${nguCanh ? `\nNgữ cảnh: ${nguCanh}` : ''}`.slice(0, 6000)}, ${JSON.stringify(pp)}::jsonb, 'backlink', 'pending', '')
    RETURNING id`)) as unknown as Array<{ id: number }>;
  const id = Number(r[0]?.id);
  if (!Number.isFinite(id)) return { ok: false, error: 'insert hỏng' };
  await ghiTT(o, duAn, id, 'pending');
  await hen(o, duAn, id);
  return { ok: true, id };
}

/** Góp ý CỦA TÔI: card còn mở + card đóng trong 7 ngày. */
export async function dsGopYCuaToi(duAn: string, me: Nguoi | null, o?: TuyChon): Promise<GopYCuaToi[]> {
  const db = getDb();
  if (!me || !db) return [];
  const r = await db.execute(sql`
    SELECT id, created_at, updated_at,
           COALESCE(prep_payload->'site_status'->>${duAn}, status) AS tt,
           COALESCE(prep_payload->>'loai', CASE WHEN title LIKE 'Hỏi: %' THEN 'cau_hoi' ELSE 'loi' END) AS loai,
           COALESCE(prep_payload->>'source_url', '') AS trang,
           COALESCE(prep_payload->'trao_doi', '[]'::jsonb) AS td
    FROM human_tasks
    WHERE project_id = ${duAn} AND prep_payload->>'source_platform' = 'feedback'
      AND (${o?.rieng === 'ca-hom' ? sql`true` : sql`false`} OR lower(prep_payload->'trao_doi'->0->>'nguoi') = lower(${me.email})
           ${me.role === 'admin' && o?.nguoiMay?.length ? sql`OR lower(prep_payload->'trao_doi'->0->>'nguoi') IN (${sql.join(o.nguoiMay.map((n) => sql`${n}`), sql`, `)})` : sql``})
      ${o?.locNguon ? sql`AND (COALESCE(prep_payload->>'source_url', '') ~ ${o.locNguon.mau}) = ${o.locNguon.khop}` : sql``}
      AND (COALESCE(prep_payload->'site_status'->>${duAn}, status) IN ('pending','claimed','submitted','review','broken') OR updated_at >= now() - interval '7 days')
    ORDER BY updated_at DESC NULLS LAST, id DESC LIMIT 200`);
  type Row = { id: number; created_at: string | Date; updated_at: string | Date | null; tt: string; loai: string; trang: string; td: unknown };
  const laToi = laNguoi(me);
  return (r as unknown as Row[]).map((x) => {
    const td = (Array.isArray(x.td) ? x.td : []) as TinTraoDoi[];
    const goc = td[0]; const cuoi = td.length > 1 ? td[td.length - 1]! : null;
    const trangThai = String(x.tt || 'pending');
    const tinCuoi = cuoi ? { nguoi: cuoi.nguoi, noiDung: cuoi.noiDung, luc: cuoi.luc, xuLy: cuoi.xuLy } : null;
    return {
      id: Number(x.id), loai: String(x.loai || 'loi'), noiDung: String(goc?.noiDung ?? ''), trang: String(x.trang || goc?.trang || ''),
      trangThai, luc: new Date(x.created_at).toISOString(), capNhat: new Date(x.updated_at ?? x.created_at).toISOString(),
      soTin: Math.max(0, td.length - 1), tinCuoi, choYKien: choToi(trangThai, tinCuoi, laToi),
    };
  });
}

/** Tin trong luồng có phải của người này: tin gốc ghi email, tin trả lời ghi displayName || email (guiTraoDoi). */
const laNguoi = (me: Nguoi) => {
  const ten = new Set([me.email, me.displayName].filter(Boolean).map((s) => String(s).trim().toLowerCase()));
  return (nguoi: string) => ten.has(String(nguoi ?? '').trim().toLowerCase());
};

/** Kỹ sư CLI phụ trách hòm đang chạy một lượt? Đọc dòng cuối nhật ký nhịp <CTY_DATA_DIR>/nhip/<người>.json (bộ điều phối iMac đẩy về box3). */
function kySuDangChay(duAn: string, o?: TuyChon): string | null {
  const nguoi = o?.kySu || KY_SU_HOM[duAn]; return nguoi ? nhipDangChay(nguoi) : null;
}
/** Tên + bật/tắt của kỹ sư từ SỔ KỸ SƯ: <CTY_APP_DIR>/cong-ty/nhan-su/<id>/SOUL.md dòng "ten:" + <CTY_DATA_DIR>/nhip-chinh.json[id].bat (chấm xanh cột Tự làm). */
export function kySuPhuTrach(nguoi: string | undefined | null): { ten: string; tat: boolean } | null {
  if (!nguoi || !/^[a-z0-9-]+$/.test(nguoi)) return null;
  let ten = '';
  try { ten = fs.readFileSync(path.join(process.env.CTY_APP_DIR || '/opt/cty', 'cong-ty', 'nhan-su', nguoi, 'SOUL.md'), 'utf8').match(/^ten:\s*(.+?)\s*$/m)?.[1] ?? ''; } catch { /* máy không có sổ */ }
  if (!ten) return null;
  let tat = false;
  try { tat = JSON.parse(fs.readFileSync(path.join(process.env.CTY_DATA_DIR || '/var/lib/cty', 'nhip-chinh.json'), 'utf8'))?.[nguoi]?.bat === false; } catch { /* không có tệp → coi là bật */ }
  return { ten, tat };
}
/** Card broken đang chờ kỹ sư (thẻ "chờ kỹ sư …") mà một người trong đó đang chạy lượt, HOẶC còn giữ việc của card này trong hàng giao
 *  (goc = id card, chưa xong — giữa hai lượt không chớp đỏ) → tên người đó, không thì null. Người bị tắt nhịp thì không tính. */
export function nguoiDangLamCard(tinAiCuoi: string | null | undefined, cardId?: number): string | null {
  for (const n of choKySu(tinAiCuoi)) {
    if (!/^[a-z0-9-]+$/.test(n)) continue;
    const ps = kySuPhuTrach(n);
    if (nhipDangChay(n) || (cardId != null && !ps?.tat && docHangGiao(n).viec.some((v) => v.trang_thai !== 'xong' && Number(v.goc) === Number(cardId)))) return ps?.ten || n;
  }
  return null;
}
function nhipDangChay(nguoi: string): string | null {
  const thu = path.join(process.env.CTY_DATA_DIR || '/var/lib/cty', 'nhip');
  try {
    const dong = fs.readFileSync(path.join(thu, `${nguoi}.jsonl`), 'utf8').trim().split('\n').slice(-200)
      .map((s) => { try { return JSON.parse(s) as { luc?: string; ket?: string }; } catch { return {}; } });
    return viecTuNhatKy(dong);
  } catch { /* chưa có .jsonl → dòng cuối .json */ }
  try { return luotDangChay(JSON.parse(fs.readFileSync(path.join(thu, `${nguoi}.json`), 'utf8'))); }
  catch { return null; }   // máy không có nhật ký (dev / app khác máy) → chỉ dựa vào card claimed
}

/** Một việc giao thẳng cho kỹ sư (tệp ~/may-ky-su/<người>/giao/*.json trên iMac, máy đẩy về box3 mỗi lượt — apps/cty/may/gop-y-ky-su.mjs dayHangGiao). */
export type ViecGiao = { tep: string; /** id card góp ý gốc của việc chuyển */ goc?: number | null; tieu_de?: string; noi_dung?: string; luc?: string; trang_thai: 'cho' | 'dang' | 'xong'; ket?: string; xong_luc?: string; bao?: string };
export type HangGiao = { nguoi: string; /** tên hiện (app điền, vd "Khôi") */ ten?: string; luc: string | null; viec: ViecGiao[] };
/** Hàng việc giao của một kỹ sư: <CTY_DATA_DIR>/giao/<người>.json. Việc CHỜ cũ nhất = việc đang làm khi nhật ký nhịp báo "việc giao: <tiêu đề>"
 *  (bộ chạy lấy tệp cũ nhất trước). Thiếu tệp → hàng rỗng (luc null), không ném. */
export function docHangGiao(nguoi: string, dangChay: string | null = null): HangGiao {
  const tep = path.join(process.env.CTY_DATA_DIR || '/var/lib/cty', 'giao', `${nguoi}.json`);
  let j: { luc?: string; viec?: ViecGiao[] } = {};
  try { j = JSON.parse(fs.readFileSync(tep, 'utf8')); } catch { return { nguoi, luc: null, viec: [] }; }
  const viec = (Array.isArray(j.viec) ? j.viec : []).map((v) => ({ ...v, trang_thai: v.trang_thai === 'xong' ? 'xong' : 'cho' }) as ViecGiao);
  const dau = viec.find((v) => v.trang_thai === 'cho');
  if (dau && dangChay && /^việc giao/.test(dangChay)) dau.trang_thai = 'dang';
  return { nguoi, luc: j.luc ?? null, viec };
}
/** Hòm 💬 tab Của tôi: việc anh giao cho kỹ sư phụ trách hòm `duAn` (KY_SU_HOM). Chỉ admin — nội dung là lệnh của anh. */
export async function hangGiao(duAn: string, me: Nguoi | null): Promise<HangGiao | null> {
  const nguoi = KY_SU_HOM[duAn];
  if (!me || me.role !== 'admin' || !nguoi) return null;
  return docHangGiao(nguoi, kySuDangChay(duAn));
}
/** Như hangGiao nhưng theo mã người (ngăn nhân sự /nhan-su/<id>, trang đã tự xét admin). */
export function hangGiaoNguoi(nguoi: string): HangGiao { return docHangGiao(nguoi, nhipDangChay(nguoi)); }

/** SỐ CHO NÚT 💬 (CHUAN.md): working = card claimed của hòm (mọi người gửi, còn trong trần phiên) + lượt kỹ sư CLI đang chạy;
 *  o.rieng = 'cua-toi' → mọi số (working, ket, treo) chỉ đếm card do CHÍNH người xem gửi;
 *  ket = card kẹt của hòm (broken + claimed quá trần) → chấm đỏ góc nút;
 *  can_y_kien = card CỦA CHÍNH người xem đang chờ họ. Nút nạp 60 giây một lần khi tab đang hiện. */
export async function demGopY(duAn: string, me: Nguoi | null, o?: TuyChon): Promise<DemGopY> {
  const db = getDb();
  if (!me || !db) return DEM_RONG;
  const r = await db.execute(sql`SELECT id, title, updated_at, COALESCE(prep_payload->'site_status'->>${duAn}, status) AS tt,
      (SELECT t->>'noiDung' FROM jsonb_array_elements(COALESCE(prep_payload->'trao_doi', '[]'::jsonb)) WITH ORDINALITY e(t, i) WHERE t->>'nguoi' = 'claude' ORDER BY i DESC LIMIT 1) AS ai_cuoi
    FROM human_tasks
    WHERE project_id = ${duAn} AND prep_payload->>'source_platform' = 'feedback'
      AND COALESCE(prep_payload->'site_status'->>${duAn}, status) IN ('claimed', 'broken')
      ${o?.locNguon ? sql`AND (COALESCE(prep_payload->>'source_url', '') ~ ${o.locNguon.mau}) = ${o.locNguon.khop}` : sql``}
      ${o?.rieng === 'cua-toi' ? sql`AND lower(prep_payload->'trao_doi'->0->>'nguoi') = lower(${me.email})` : sql``}
    ORDER BY updated_at DESC LIMIT 50`);
  const tatCa = (r as unknown as Array<{ id: number; title: string; updated_at: string | Date; tt: string; ai_cuoi: string | null }>).map((x) => ({ ...x, cn: new Date(x.updated_at).toISOString() }));
  const hang = tatCa.filter((x) => x.tt === 'claimed');
  // broken đã CHUYỂN cho kỹ sư đang chạy lượt = đang làm, không phải kẹt
  const hongDs = tatCa.filter((x) => x.tt === 'broken').map((x) => ({ x, ai: nguoiDangLamCard(x.ai_cuoi, Number(x.id)) }));
  const hong = hongDs.filter((h) => !h.ai).map(({ x }) => `#${x.id} ${String(x.title ?? '').slice(0, 60)}`);
  const lam = [...hang.filter((x) => conTrongTran(x.cn)).map((x) => `#${x.id} ${String(x.title ?? '').slice(0, 60)}`),
    ...hongDs.filter((h) => h.ai).map(({ x, ai }) => `#${x.id} ${String(x.title ?? '').slice(0, 60)} · ${ai} đang làm`)];
  const treo = hang.filter((x) => !conTrongTran(x.cn)).map((x) => nhanTreo(x.id, String(x.title ?? ''), x.cn));
  // hòm riêng từng người: lượt kỹ sư không gắn card (việc giao, card của người khác) không phải việc của người xem → không cộng
  const luot = o?.rieng === 'cua-toi' ? null : kySuDangChay(duAn, o);
  // lượt kỹ sư thường là chính card claimed → chỉ cộng thêm khi không có card, hoặc là việc giao thẳng (ngoài hòm)
  const dangLam = luot && (!lam.length || /^việc giao/.test(luot)) ? [...lam, luot] : lam;
  const cho = (await dsGopYCuaToi(duAn, me, o)).filter((b) => b.choYKien);
  return { working: dangLam.length, dangLam, can_y_kien: cho.length, choYKien: cho.map((b) => b.id), kySu: kySuPhuTrach(o?.kySu || KY_SU_HOM[duAn]), treo, ket: hong.length + treo.length, ketDs: [...hong, ...treo] };
}

export async function docTraoDoi(duAn: string | string[], me: Nguoi | null, taskId: number): Promise<TinTraoDoi[]> {
  const db = getDb();
  if (!me || !db) return [];
  const r = await db.execute(sql`SELECT prep_payload->'trao_doi' AS td FROM human_tasks
    WHERE id = ${taskId} AND ${trongHom(duAn)} AND prep_payload->>'source_platform' = 'feedback' ${cuaMinh(me)} LIMIT 1`);
  const td = (r as unknown as Array<{ td: unknown }>)[0]?.td;
  return Array.isArray(td) ? (td as TinTraoDoi[]) : [];
}

/** Trả lời trong luồng: rework → card về Chờ xử (hẹn lại hôm nay) · duyet → Xong (admin hoặc người gửi card) · còn lại chỉ thêm tin. */
export async function guiTraoDoi(duAn: string | string[], me: Nguoi | null, input: { taskId: number; noiDung: string; anhUrls: string[]; xuLy: string }, o?: TuyChon): Promise<Kq> {
  const db = getDb();
  if (!me || !db) return { ok: false, error: 'chưa đăng nhập' };
  const xuLy = input.xuLy === 'rework' || input.xuLy === 'duyet' ? input.xuLy : null;
  // Đọc xong là duyệt được, không bắt gõ chữ (#1234); trả lời / làm lại vẫn phải có nội dung.
  const noiDung = input.noiDung.trim() || (xuLy === 'duyet' ? 'Đã duyệt.' : '');
  if (!noiDung) return { ok: false, error: xuLy === 'rework' ? 'Ghi chỗ chưa đạt để làm lại.' : 'Chưa gõ nội dung.' };
  // Duyệt xong: admin, hoặc CHÍNH NGƯỜI GỬI card (anh 28/11/2026 "người gửi họ phải tự duyệt được") — người khác không chạm được card
  // của người ta vì câu UPDATE dưới lọc cuaMinh (ngoài admin chỉ khớp card mình gửi), nên không cần chặn theo vai trò ở đây.
  const tin: TinTraoDoi = { nguoi: me.displayName || me.email, noiDung: noiDung.slice(0, 4000), xuLy, luc: new Date().toISOString(),
    anh: (Array.isArray(input.anhUrls) ? input.anhUrls : []).filter((u) => /^https?:\/\//.test(u)).slice(0, 6) };
  const up = await db.execute(sql`UPDATE human_tasks SET prep_payload = jsonb_set(COALESCE(prep_payload, '{}'::jsonb), '{trao_doi}',
        COALESCE(prep_payload->'trao_doi', '[]'::jsonb) || ${JSON.stringify(tin)}::jsonb, true), updated_at = now()
    WHERE id = ${input.taskId} AND ${trongHom(duAn)} AND prep_payload->>'source_platform' = 'feedback' ${cuaMinh(me)} RETURNING id, project_id`);
  const hom = (up as unknown as Array<{ project_id: string }>)[0]?.project_id;
  if (!hom) return { ok: false, error: 'Không phải card góp ý của hòm này.' };
  if (xuLy === 'rework') { await ghiTT(o, hom, input.taskId, 'pending'); await hen(o, hom, input.taskId); }
  if (xuLy === 'duyet') {
    const r2 = (await ghiTT(o, hom, input.taskId, 'completed', `https://mos2.on.tc/plays?proj=${hom}&task=${input.taskId}`)) as Kq | undefined;
    if (r2 && r2.ok === false) return { ok: false, error: r2.error || 'không đóng được card' };
  }
  return { ok: true };
}
