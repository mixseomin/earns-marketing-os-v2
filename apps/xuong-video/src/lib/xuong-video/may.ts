// MÁY → VIDEO (anh 17/10/2026, duyệt bố cục "Tự động · Theo template · Làm tự do"). Một MÁY = mẫu dựng + nguồn đề + luật chọn + nơi đăng;
// mỗi VIDEO là một dòng nhẹ của xv_may_video (đề, video, 3 khung, sổ đăng từng nền) — không phim / tập / shot riêng, nên lên số lớn được.
// Cửa vào cho máy ngoài studio: scripts/may-dung.mts (puzzle-books qua ssh: nạp đề, xuất, đọc danh sách đăng, ghi sổ đăng, ghi số nguồn).
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { sql } from 'drizzle-orm';
import type { getDb } from '@mos2/db';
import { catAnhTuVideo, dungVideo, timVideoNenDong } from './may-dung';
import { BO_DUNG, truyVanAnhMau, type DeMay } from './mau-dung';
import { xoayMau } from './xoay-mau';
import { loiDoc, type DeGiaiThich } from './may-dung-giai-thich';
import { idPexels, idPexelsVideo, laAnhTinh, timAnhNen } from './anh-nen';
import { amTheoTruy, chonAm, type LoaiAm } from './am-nen';
import { MAU_MAY_DUNG, type MauMayDung } from './may-dung-mau';
import { loiPhim } from './phim-tai';

type Db = NonNullable<ReturnType<typeof getDb>>;
type Row = Record<string, unknown>;

/** Cấu hình kênh cho máy đăng bằng br (puzzle-books scripts/dang-br.mjs): profile br + id vault, và chỗ nhận diện kênh trên nền. */
export type KenhBr = { profile: string; acct: string; page_id?: string; ten?: string; handle?: string; kenh_id?: string; api?: boolean; graph_id?: string };
export type NenDang = { nen: string; ten: string; tk: string; gio: string; tran: number; kem: string; may: string; br?: KenhBr };
export type DaDang = { url: string; ngay: string; luc?: string; binhLuan?: boolean };
export type May = {
  id: number; ma: string; ten: string; du_an: string; muc_dich: string; mau: MauMayDung; chay: boolean;
  nguon: { mo_ta?: string; dung?: number; tong?: number }; luat: string[]; dang: NenDang[];
  so: { video: number; cho_dang: number; luu_tru: number };
};
export type VideoMay = {
  id: number; slug: string; chu_de: string; de: DeMay; dang: { title?: string; /** tên playlist trên kênh, máy đăng chọn lúc đăng YouTube */ playlist_ten?: string; description?: string; link?: string; book?: string; words?: string[]; /** mã dạng bài trong kho mos2 dang-bai.json (máy đăng khớp ô kế hoạch) */ dang_bai?: string; /** góc spy nguồn idea (luật 25/10/2026) */ goc?: { sp: number; id: number; loai: string; ten: string }; nhom?: string; loai?: string };
  /** mẫu dựng riêng (NULL = mẫu của máy) */ mau: MauMayDung | null; video_url: string | null; khung: string[]; /** ảnh tĩnh cho bài ảnh (nền x_anh) */ anh: string[]; giay: number | null; xuat_luc: string | null; da_dang: Record<string, DaDang>; luu_tru: boolean; created_at: string;
};
/** nen_url: ảnh nền của video (mẫu có nền ảnh thật — luật 'nền lớn = ảnh thật'); đổi ảnh = dựng lại như đổi đề.
 *  KHÔNG gửi trường này (undefined) = giữ nguyên ảnh nền đang có — máy cũ (Front Porch) nạp đề không kèm ảnh, không được xoá ảnh của nó. */
/** mau: mẫu dựng riêng của video (bước 3 Dạng × Góc × Sản phẩm, 26/10/2026 — một máy nhiều dạng); bỏ trống = mẫu của máy. Đổi mẫu = đổi đề (dựng lại). */
export type DeNapMay = { slug: string; chu_de: string; de: DeMay; dang: VideoMay['dang']; nen_url?: string | null; mau?: MauMayDung | null };
/** Một bước máy đã làm (xv_may_nhat_ky): chon_de · trang_tang · dung · dang · bo_qua · loi. */
export type NhatKy = { id: number; luc: string; buoc: string; ok: boolean; slug: string | null; nen: string | null; noi_dung: string; url: string | null };
/** Lượt đăng gần nhất của một nền — tệp báo lượt dang-short.mjs ghi cho cty.on.tc (/var/lib/cty/may/video-<nền>.json, cùng box). */
export type LuotDang = { nen: string; luc: string; ok: boolean; slug?: string; url?: string; loi?: string; kho?: number; ke?: string | null };
const BAO_CTY = '/var/lib/cty/may';

const COT_MAY = sql`m.id, m.ma, m.ten, m.du_an, m.muc_dich, m.mau, m.chay, m.nguon, m.luat, m.dang,
  (SELECT count(*)::int FROM xv_may_video v WHERE v.may_id = m.id AND NOT v.luu_tru) AS so_video,
  (SELECT count(*)::int FROM xv_may_video v WHERE v.may_id = m.id AND NOT v.luu_tru AND v.video_url IS NOT NULL
     AND EXISTS (SELECT 1 FROM jsonb_array_elements(m.dang) d WHERE NOT (v.da_dang ? (d->>'nen')))) AS so_cho,
  (SELECT count(*)::int FROM xv_may_video v WHERE v.may_id = m.id AND v.luu_tru) AS so_luu`;
const mapMay = (r: Row): May => ({
  id: Number(r.id), ma: String(r.ma), ten: String(r.ten), du_an: String(r.du_an), muc_dich: String(r.muc_dich ?? ''), mau: r.mau as MauMayDung, chay: !!r.chay,
  nguon: (r.nguon ?? {}) as May['nguon'], luat: (r.luat ?? []) as string[], dang: (r.dang ?? []) as NenDang[],
  so: { video: Number(r.so_video ?? 0), cho_dang: Number(r.so_cho ?? 0), luu_tru: Number(r.so_luu ?? 0) },
});
const mapVideo = (r: Row): VideoMay => ({
  id: Number(r.id), slug: String(r.slug), chu_de: String(r.chu_de ?? ''), de: r.de as DeMay, dang: (r.dang ?? {}) as VideoMay['dang'], mau: (r.mau as MauMayDung | null) ?? null,
  video_url: (r.video_url as string | null) ?? null, khung: (r.khung ?? []) as string[], anh: (r.anh ?? []) as string[], giay: r.giay == null ? null : Number(r.giay),
  xuat_luc: r.xuat_luc == null ? null : String(r.xuat_luc), da_dang: (r.da_dang ?? {}) as Record<string, DaDang>, luu_tru: !!r.luu_tru, created_at: String(r.created_at),
});

export async function dsMay(db: Db): Promise<May[]> {
  return ((await db.execute(sql`SELECT ${COT_MAY} FROM xv_may m ORDER BY m.muc_dich, m.id`)) as unknown as Row[]).map(mapMay);
}
export async function mayTheoMa(db: Db, ma: string): Promise<May | null> {
  const r = ((await db.execute(sql`SELECT ${COT_MAY} FROM xv_may m WHERE m.ma = ${ma}`)) as unknown as Row[])[0];
  return r ? mapMay(r) : null;
}
/** Một máy + video mới nhất trước: mặc định chỉ video đang dùng (`luuTru` = cả lưu trữ), `gioiHan` dòng. */
export async function chiTietMay(db: Db, id: number, o: { luuTru?: boolean; gioiHan?: number } = {}): Promise<{ may: May; video: VideoMay[]; nhat_ky: NhatKy[]; luot: LuotDang[] } | null> {
  const r = ((await db.execute(sql`SELECT ${COT_MAY} FROM xv_may m WHERE m.id = ${id}`)) as unknown as Row[])[0];
  if (!r) return null;
  const v = (await db.execute(sql`SELECT * FROM xv_may_video WHERE may_id = ${id} AND (${!!o.luuTru} OR NOT luu_tru) ORDER BY luu_tru, id DESC LIMIT ${o.gioiHan ?? 15}`)) as unknown as Row[];
  const nk = (await db.execute(sql`SELECT id, luc, buoc, ok, slug, nen, noi_dung, url FROM xv_may_nhat_ky WHERE may_id = ${id} ORDER BY luc DESC, id DESC LIMIT 12`)) as unknown as Row[];
  const may = mapMay(r);
  const luot = (await Promise.all(may.dang.map(async (d) => { try { return { nen: d.nen, ...JSON.parse(await readFile(`${BAO_CTY}/video-${d.nen}.json`, 'utf8')) } as LuotDang; } catch { return null; } }))).filter((x): x is LuotDang => !!x);
  return { may, video: v.map(mapVideo), luot,
    nhat_ky: nk.map((x) => ({ id: Number(x.id), luc: String(x.luc), buoc: String(x.buoc), ok: !!x.ok, slug: (x.slug as string | null) ?? null, nen: (x.nen as string | null) ?? null, noi_dung: String(x.noi_dung ?? ''), url: (x.url as string | null) ?? null })) };
}
/** Ghi một bước máy vừa làm vào nhật ký (máy ngoài gọi qua may-dung.mts --nhat-ky). */
export async function ghiNhatKy(db: Db, ma: string, x: { buoc: string; ok?: boolean; slug?: string; nen?: string; noi_dung?: string; url?: string }): Promise<void> {
  await db.execute(sql`INSERT INTO xv_may_nhat_ky (may_id, buoc, ok, slug, nen, noi_dung, url) SELECT id, ${x.buoc}, ${x.ok ?? true}, ${x.slug ?? null}, ${x.nen ?? null}, ${x.noi_dung ?? ''}, ${x.url ?? null} FROM xv_may WHERE ma = ${ma}`);
}

/** JSON không phụ thuộc thứ tự khoá — jsonb của Postgres tự xếp lại khoá, so JSON.stringify thô thì mọi lần nạp đều thành "đề đổi" và xoá bản xuất
 *  (đo 18/10/2026: chỉ đổi tiêu đề mà 30 video Hotel mất bản xuất). */
export const jsonChuan = (x: unknown): string => JSON.stringify(x, (_k, v) => (v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, (v as Record<string, unknown>)[k]])) : v));
/** Chữ đăng (title / description) không mang gạch ngang dài — Phòng Nội dung chặn "N gạch ngang dài" (cham-dang); thay bằng "-" ở cổng nạp chung của MỌI máy
 *  thay vì bắt từng máy viết lại (05/11/2026, YNT Agincourt bị SỬA LẠI chỉ vì một dấu "—" trong mô tả). */
export const boGachDai = <T,>(dang: T): T => {
  if (!dang || typeof dang !== 'object') return dang;
  const o = { ...(dang as Record<string, unknown>) };
  for (const k of ['title', 'description']) if (typeof o[k] === 'string') o[k] = (o[k] as string).replace(/[ \t]*[—–][ \t]*/g, ' - ');
  return o as T;
};
/** NỀN BÌNH LUẬN theo ĐÍCH (04/12/2026): dang.nen_bl của bài bình luận phải khớp trang đích (dang.video) — bản làm lại tay của Khang (…-lam-lai-N, 29–30/11) ghi
 *  'fb_binh_luan' cho 16 bình luận nhắm video YouTube → máy đăng mở mã bình luận Facebook trên trang YouTube, composer rỗng, hỏng mãi. Cổng nạp chung suy nền từ URL đích,
 *  đè giá trị lệch; đích lạ thì giữ nguyên. Thuần. */
export const nenBlTheoDich = <T,>(dang: T): T => {
  const o = dang as Record<string, unknown> | null;
  if (!o || typeof o !== 'object' || o.dang_bai !== 'binh-luan' || typeof o.video !== 'string') return dang;
  const h = (() => { try { return new URL(o.video as string).hostname.replace(/^(www|m|mobile)\./, ''); } catch { return ''; } })();
  const nen = /^(youtube\.com|youtu\.be)$/.test(h) ? 'yt_binh_luan' : /^(facebook\.com|fb\.com)$/.test(h) ? 'fb_binh_luan' : /^(x\.com|twitter\.com)$/.test(h) ? 'x_binh_luan' : null;
  return nen && o.nen_bl !== nen ? ({ ...o, nen_bl: nen } as T) : dang;
};
/** Nạp đề (khoá = slug trong máy): chưa có → thêm; đề đổi → ghi đề mới, bỏ video cũ (xuất lại); chỉ chữ đăng đổi → cập nhật chữ. */
export async function napVideo(db: Db, ma: string, ds: DeNapMay[]): Promise<{ moi: number; doi: number; giu: number }> {
  const m = await mayTheoMa(db, ma); if (!m) throw new Error(`không có máy "${ma}"`);
  let moi = 0, doi = 0, giu = 0;
  for (const x of ds) {
    x.dang = nenBlTheoDich(boGachDai(x.dang));
    // slug trùng bài ĐÃ CẤT (luu_tru) = đề mới, không phải nạp lại bài đó: đổi slug (-2, -3…) và ghi vào x.slug để người gọi tìm đúng dòng. Trước đây ghi đè/giữ dòng cũ đã cất
    // → lượt --lam-lai-sua dựng lại bài cũ rồi cất mất bài mới (militarycalc canh-dong-42972-most-veterans-don, 10/11/2026).
    for (let i = 2, goc = x.slug; ; i++) {
      const cat = ((await db.execute(sql`SELECT coalesce(luu_tru, false) AS c FROM xv_may_video WHERE may_id = ${m.id} AND slug = ${x.slug}`)) as unknown as { c: boolean }[])[0];
      if (!cat?.c) break;
      x.slug = `${goc}-${i}`;
    }
    const cu = ((await db.execute(sql`SELECT id, de, dang, chu_de, nen_url, mau FROM xv_may_video WHERE may_id = ${m.id} AND slug = ${x.slug}`)) as unknown as Row[])[0];
    const coNen = x.nen_url !== undefined, nen = coNen ? x.nen_url ?? null : ((cu?.nen_url as string | null | undefined) ?? null);
    if (x.mau && !MAU_MAY_DUNG[x.mau]) throw new Error(`${x.slug}: mẫu lạ ${x.mau}`);
    // mẫu mặc định của MÁY chỉ cần hợp lệ khi đề không mang mẫu riêng (31/10/2026: Giỗ Chạp mẫu cũ 'van-khan-ngoai' không còn trong sổ — chặn oan mọi đề theo góc)
    // bài ẢNH sinh AI (dang.loai='anh' + anh_ai, vd ảnh đời thường Mia nền fb_anh) dựng ở sx-may.mjs › anh_doi_thuong, không qua mẫu video → không đòi mẫu
    // (19/11/2026: máy mia-calloway mẫu 'doi-thuong-phim-ngan' không có trong sổ → mọi lần nạp ảnh đời thường bị chặn, kho fb_anh cạn).
    const dg = (x.dang ?? {}) as { loai?: string; anh_ai?: boolean; phim?: unknown }, laAnhAi = dg.loai === 'anh' && !!dg.anh_ai && !(x.de as { canh?: unknown } | undefined)?.canh;
    if (!laAnhAi && !x.mau && !cu?.mau && !MAU_MAY_DUNG[m.mau]) throw new Error(`${x.slug}: máy ${ma} mẫu mặc định lạ (${m.mau}) và đề không mang mẫu riêng`);
    // Đề mang phim: chặn từ cổng nạp nếu link phim không phải nguồn tai-tap.py tải được — nếu không, đề vào kho rồi mới chết ở lượt dựng (mia-calloway 29/11, phim 219774 flickreels, 2 lượt tải rồi vẫn "không lấy được tập nào").
    if (dg.phim != null && dg.phim !== '') {
      const rp = ((await db.execute(sql`SELECT coalesce(url, '') AS url FROM etp.thu_vien_phim WHERE content_id = ${Number(dg.phim)} LIMIT 1`)) as unknown as { url?: string }[])[0];
      const loi = loiPhim(dg.phim, rp?.url ?? '');
      if (loi) throw new Error(`${x.slug}: ${loi}`);
    }
    const mau = x.mau !== undefined ? x.mau ?? null : ((cu?.mau as MauMayDung | null | undefined) ?? null);   // không gửi = giữ mẫu đang có
    if (!cu) {
      await db.execute(sql`INSERT INTO xv_may_video (may_id, slug, chu_de, de, dang, nen_url, mau) VALUES (${m.id}, ${x.slug}, ${x.chu_de}, ${JSON.stringify(x.de)}::jsonb, ${JSON.stringify(x.dang)}::jsonb, ${nen}, ${mau})`);
      moi++; continue;
    }
    const deDoi = jsonChuan(cu.de) !== jsonChuan(x.de) || (coNen && (cu.nen_url ?? null) !== nen) || ((cu.mau ?? null) !== mau), chuDoi = jsonChuan(cu.dang) !== jsonChuan(x.dang) || cu.chu_de !== x.chu_de;
    if (!deDoi && !chuDoi) { giu++; continue; }
    if (deDoi) await db.execute(sql`UPDATE xv_may_video SET de = ${JSON.stringify(x.de)}::jsonb, dang = ${JSON.stringify(x.dang)}::jsonb, chu_de = ${x.chu_de}, nen_url = ${nen}, mau = ${mau}, video_url = NULL, khung = '[]'::jsonb, anh = '[]'::jsonb, xuat_luc = NULL, updated_at = now() WHERE id = ${Number(cu.id)}`);
    else await db.execute(sql`UPDATE xv_may_video SET dang = ${JSON.stringify(x.dang)}::jsonb, chu_de = ${x.chu_de}, updated_at = now() WHERE id = ${Number(cu.id)}`);
    doi++;
  }
  return { moi, doi, giu };
}

/** Lần chấm trước có chặn cứng hoặc cảnh báo chắc về ẢNH (logo, watermark lạ, ảnh lệch chủ đề) không. Thuần.
 *  `nen_bo` = máy đã bỏ ảnh bị chấm lần này rồi → false. Không có cờ này thì mỗi lần xuất (kể cả ganHinhCode gọi lại sau khi iMac dựng xong lớp hình)
 *  lại bỏ ảnh vừa chọn → md5Hinh không bao giờ khớp → video kẹt "chờ lớp hình" mãi (front-porch #2087–2091, 05/12/2026). Lượt chấm mới ghi đè cham nên cờ tự hết. */
export const hinhBiChan = (cham: unknown) => {
  const c = cham as { chan_cung?: unknown; canh_bao?: unknown; nen_bo?: unknown } | null;
  if (c?.nen_bo) return false;
  return [...(c?.chan_cung as unknown[] ?? []), ...(c?.canh_bao as unknown[] ?? [])].some((x) => /^(hình:|hình lệch chủ đề tiêu đề)/.test(String(x)));
};
/** Bỏ ảnh nền bị lần chấm trước chặn: ghi `nen_bo` vào cham để lần xuất sau (cùng lượt chấm) không bỏ tiếp ảnh mới. */
async function boAnhBiChan(db: Db, videoId: number, r: Row): Promise<void> {
  if (!r.nen_url) return;
  if (!hinhBiChan(r.cham)) {
    // Ảnh đang gắn đã có trong sổ chặn (bị chặn ở video KHÁC, hoặc chọn trước khi có sổ) → bỏ luôn, không chờ Phòng Nội dung chặn lại lần nữa.
    const id = idPexels(String(r.nen_url)) ?? idPexelsVideo(String(r.nen_url));
    const den = ((await db.execute(sql`SELECT url FROM xv_nen_bi_chan`)) as unknown as { url: string }[]).some((x) => x.url === r.nen_url || (id != null && (idPexels(x.url) ?? idPexelsVideo(x.url)) === id));
    if (den) r.nen_url = null;
    return;
  }
  const c = r.cham as { chan_cung?: unknown[]; canh_bao?: unknown[] } | null, lyDo = [...(c?.chan_cung ?? []), ...(c?.canh_bao ?? [])].map(String).filter((x) => /^(hình:|hình lệch chủ đề tiêu đề)/.test(x)).join(' · ');
  await db.execute(sql`UPDATE xv_may_video SET cham = coalesce(cham, '{}'::jsonb) || jsonb_build_object('nen_bo', ${String(r.nen_url)}::text) WHERE id = ${videoId}`);
  await db.execute(sql`INSERT INTO xv_nen_bi_chan (url, ly_do, video_id) VALUES (${String(r.nen_url)}, ${lyDo}, ${videoId}) ON CONFLICT (url) DO NOTHING`);
  r.nen_url = null;
}
/** Ảnh / video nền máy KHÔNG được chọn: đang dùng trong máy (nen_url, kèm nen_them khi `them`) + mọi ảnh từng bị Phòng Nội dung chặn ở BẤT KỲ video nào (xv_nen_bi_chan).
 *  Trước đây chỉ tính ảnh đang dùng: ảnh logo bị bỏ ở #2088 rời nen_url là thành "trống" → #2086 nhặt lại đúng ảnh đó (front-porch 05/12/2026). */
async function nenKhongLay(db: Db, mayId: number, idFn: (u: string | null | undefined) => number | null = idPexels, them = false): Promise<Set<number>> {
  const ds = ((await db.execute(sql`SELECT nen_url AS u FROM xv_may_video WHERE may_id = ${mayId} AND nen_url IS NOT NULL
    UNION ALL SELECT unnest(nen_them) FROM xv_may_video WHERE ${them} AND may_id = ${mayId}
    UNION ALL SELECT url FROM xv_nen_bi_chan`)) as unknown as { u: string | null }[]);
  return new Set(ds.map((x) => idFn(x.u)).filter((x): x is number => x != null));
}
/** Dựng video của một dòng (0đ) → video_url + 3 khung. */
export async function xuatVideo(db: Db, videoId: number): Promise<{ ok: true; url: string } | { ok: false; loi: string; cho?: true }> {
  const r = ((await db.execute(sql`SELECT v.slug, v.de, v.nen_url, coalesce(v.nen_them, '{}') AS nen_them, v.chu_de, v.may_id, coalesce(v.mau, m.mau) AS mau, v.hinh_code, v.cham FROM xv_may_video v JOIN xv_may m ON m.id = v.may_id WHERE v.id = ${videoId}`)) as unknown as Row[])[0];
  if (!r) return { ok: false, loi: `không có video #${videoId}` };
  // BÌNH CHỌN (bước 4 Dạng × Góc × Sản phẩm, 27/10/2026): X poll không có media — không ảnh, không video; "xuất" = chốt bản (xuat_luc) để Phòng Nội dung chấm chữ + lựa chọn
  if ((r.de as { loai?: string } | null)?.loai === 'binh-chon') {
    await db.execute(sql`UPDATE xv_may_video SET video_url = NULL, khung = '[]'::jsonb, anh = '[]'::jsonb, giay = NULL, xuat_luc = now(), updated_at = now() WHERE id = ${videoId}`);
    return { ok: true, url: `poll:${String(r.slug)}` };
  }
  // VIDEO NGOÀI (kênh lịch sử bản đồ, 02/11/2026): video + khung đã nằm trên R2 (lam-tap.mjs → tap-day.mts) — "xuất" = chốt đúng bản đó, không dựng lại
  if ((r.de as { loai?: string } | null)?.loai === 'video-ngoai') {
    const d = r.de as { video_url: string; giay: number; khung: string[]; thumb?: { url?: string } };
    // ẢNH TĨNH = bìa đã qua Ngọc (de.thumb.url) — để nền ảnh (Pinterest…) của máy đăng ghim được bìa trỏ về link bài (anh 16/11/2026 mở rộng nền Astrolas)
    await db.execute(sql`UPDATE xv_may_video SET video_url = ${d.video_url}, khung = ${JSON.stringify(d.khung ?? [])}::jsonb, anh = ${JSON.stringify(d.thumb?.url ? [d.thumb.url] : [])}::jsonb, giay = ${d.giay}, xuat_luc = now(), updated_at = now() WHERE id = ${videoId}`);
    return { ok: true, url: d.video_url };
  }
  // BÀI VIẾT (Quora / Substack / Medium…, 28/10/2026): chữ dài, không dựng ffmpeg — "xuất" = chốt bản để Phòng Nội dung (kiem-bai) chấm đúng bản; ảnh bìa = nen_url nạp sẵn
  if ((r.de as { loai?: string } | null)?.loai === 'bai-viet') {
    const truyBai = (r.de as { truy?: string }).truy;   // chưa nạp ảnh bìa → ảnh thật Pexels theo de.truy, không trùng trong máy (như video)
    // VIẾT LẠI giữ cùng dòng (sinh-bai --lai) nên ảnh bìa cũ ở lại — 19/11/2026 quora-40712 viết lại vẫn SỬA LẠI "hình: logo Apple trên laptop" vì cùng ảnh.
    // Lần chấm trước chặn ảnh ("hình: …") → bỏ ảnh đó, chọn ảnh khác (daDung có cả ảnh cũ nên không lấy lại).
    if (truyBai) await boAnhBiChan(db, videoId, r);
    if (!r.nen_url && truyBai) {
      const daDung = await nenKhongLay(db, Number(r.may_id));
      try { r.nen_url = await timAnhNen(truyBai, daDung); } catch (e) { return { ok: false, loi: `ảnh bìa: ${(e as Error).message}` }; }
      await db.execute(sql`UPDATE xv_may_video SET nen_url = ${r.nen_url as string}, updated_at = now() WHERE id = ${videoId}`);
    }
    await db.execute(sql`UPDATE xv_may_video SET video_url = NULL, khung = '[]'::jsonb, anh = ${JSON.stringify(r.nen_url ? [r.nen_url] : [])}::jsonb, giay = NULL, xuat_luc = now(), updated_at = now() WHERE id = ${videoId}`);
    return { ok: true, url: `bai:${String(r.slug)}` };
  }
  // 29/11/2026 militarycalc so-sanh-43006: đề mới vẫn dựng lại ảnh cũ dính logo Deezer + LG vì không rơi vào nhánh bài viết ở trên.
  // Áp dụng cho MỌI dạng video / link / so sánh: lần chấm trước chặn ảnh → bỏ ảnh đó, lấy ảnh thật khác theo từ khoá của đề mới.
  await boAnhBiChan(db, videoId, r);
  // BÀI LINK luôn là ẢNH TĨNH (bài FB / X đăng một ảnh): máy mẫu nền video (canh-dong) trước đây gán luôn video Pexels .mp4 cho bài link →
  // cham-dang không tính là hàng (chỉ đếm jpg/png/webp/gif) → fb_link / x_link "hết bài" mãi dù đã DUYỆT (04/12/2026). Nền video cũ của bài link bị bỏ, lấy ảnh lại.
  const baiLink = (r.de as { loai?: string } | null)?.loai === 'bai-link';
  if (baiLink && r.nen_url && !laAnhTinh(String(r.nen_url))) r.nen_url = null;
  const nenVideo = !baiLink && !!BO_DUNG[r.mau as MauMayDung]?.nenVideo;   // mẫu nền video (canh-dong): tìm VIDEO Pexels, so trùng theo id video
  // chưa có ảnh nền → tự lấy ảnh thật Pexels theo chủ đề, không trùng trong máy (luật anh 18/10/2026: mọi bài đăng có ảnh minh hoạ thật; anh-nen.ts)
  if (!r.nen_url) {
    const daDung = await nenKhongLay(db, Number(r.may_id), nenVideo ? idPexelsVideo : idPexels);
    // de.truy: dòng tự khai từ khoá ảnh (bài link — mỗi bài một ảnh riêng, anh 21/10/2026 "bài phải đa dạng không thành spam"); không có thì theo mẫu
    const truy = (r.de as { truy?: string } | null)?.truy ?? truyVanAnhMau(r.mau as MauMayDung, r.de as DeMay, String(r.chu_de ?? ''));
    try { if (nenVideo) { const v = await timVideoNenDong(truy, daDung); r.nen_url = v.url; console.log(`nền video ${r.slug}: Pexels #${v.id}, lệch khung ${v.dong.toFixed(2)} (thử ${v.thu})`); } else r.nen_url = await timAnhNen(truy, daDung); }
    catch (e) { return { ok: false, loi: `ảnh nền: ${(e as Error).message}` }; }
    await db.execute(sql`UPDATE xv_may_video SET nen_url = ${r.nen_url as string}, updated_at = now() WHERE id = ${videoId}`);
  }
  // ẢNH NỀN THÊM cho mẫu nhiều cảnh (top-n): mỗi mục một ảnh thật riêng theo từ khoá của mục, không trùng ảnh trong máy lẫn trong video; ghi nen_them để dựng lại không đổi
  const truyThem = BO_DUNG[r.mau as MauMayDung]?.truyVanThem?.(r.de as DeMay) ?? [];
  let nenThem = (r.nen_them as string[] | null) ?? [];
  if (truyThem.length && nenThem.length < truyThem.length) {
    const daDung = await nenKhongLay(db, Number(r.may_id), idPexels, true); { const id = idPexels(r.nen_url as string); if (id != null) daDung.add(id); }
    for (let i = nenThem.length; i < truyThem.length; i++) {
      try { const u = await timAnhNen(truyThem[i]!, daDung); nenThem = [...nenThem, u]; const id = idPexels(u); if (id != null) daDung.add(id); }
      catch (e) { return { ok: false, loi: `ảnh nền mục #${i + 2}: ${(e as Error).message}` }; }
    }
    await db.execute(sql`UPDATE xv_may_video SET nen_them = ${sql.raw(`ARRAY[${nenThem.map((u) => `'${u.replace(/'/g, "''")}'`).join(',')}]::text[]`)}, updated_at = now() WHERE id = ${videoId}`);
  }
  // BÀI LINK (S03 bước 4, anh chọn 21/10/2026): dòng không có video — bài FB / X dẫn về trang đích, ảnh = ảnh thật nen_url (cũng là ảnh của trang đích).
  // "Xuất" = chốt bản (xuat_luc) để Phòng Nội dung chấm đúng bản, anh = [nen_url]; không dựng ffmpeg.
  if (baiLink) {
    await db.execute(sql`UPDATE xv_may_video SET video_url = NULL, khung = '[]'::jsonb, anh = ${JSON.stringify([r.nen_url])}::jsonb, giay = NULL, xuat_luc = now(), updated_at = now() WHERE id = ${videoId}`);
    return { ok: true, url: String(r.nen_url) };
  }
  // LỜI DẪN GIỌNG AI (mẫu khai `giong` — giai-thich, bước 6, 30/10/2026): sinh MỘT lần (giong-heygen.ts), ghi vào đề để dựng lại không tốn lại; tiếng của video = tệp giọng
  if (BO_DUNG[r.mau as MauMayDung]?.giong) {
    const deG = r.de as DeGiaiThich;
    if (!deG.giong_url) {
      const { sinhGiongLoiDan } = await import('./giong-heygen');
      const g = await sinhGiongLoiDan(loiDoc(deG), String(r.slug)); if (!g.ok) return { ok: false, loi: `giọng lời dẫn: ${g.loi}` };
      r.de = { ...deG, giong_url: g.url, giong_giay: g.giay, giong_vnd: g.vnd };
      await db.execute(sql`UPDATE xv_may_video SET de = ${JSON.stringify(r.de)}::jsonb, updated_at = now() WHERE id = ${videoId}`);
      console.log(`giọng ${r.slug}: ${g.giay}s, ${g.vnd}₫`);
    }
    // MỖI CÂU MỘT CLIP VIDEOEXPRESS (anh 31/10/2026 "sao ko dùng videoexpress… nhìn nhàm chán"): mỗi cảnh một ẢNH THẬT Pexels làm khung đầu (lấy ở đây,
    // không trùng trong máy) → worker iMac scripts/vx-may.mts gửi VideoExpress (0₫), tải clip về R2, ghi canh[i].vx rồi gọi --xuat lại. Chưa đủ clip
    // thì KHÔNG dựng bản nhàm: đánh dấu cho_vx và báo chờ.
    const deV = r.de as DeGiaiThich;
    if (deV.canh?.length) {
      if (deV.canh.some((c) => !c.anh)) {
        const daDung = await nenKhongLay(db, Number(r.may_id));
        const canh = [...deV.canh];
        for (const [i, c] of canh.entries()) { if (c.anh) continue; try { const u = await timAnhNen(c.truy, daDung); canh[i] = { ...c, anh: u }; const id = idPexels(u); if (id != null) daDung.add(id); } catch (e) { return { ok: false, loi: `ảnh khung đầu cảnh #${i + 1}: ${(e as Error).message}` }; } }
        r.de = { ...deV, canh };
      }
      const de2 = r.de as DeGiaiThich, thieu = de2.canh!.filter((c) => !c.vx).length;
      if (thieu) {
        r.de = { ...de2, cho_vx: true };
        await db.execute(sql`UPDATE xv_may_video SET de = ${JSON.stringify(r.de)}::jsonb, updated_at = now() WHERE id = ${videoId}`);
        return { ok: false, loi: `chờ clip VideoExpress ${thieu}/${de2.canh!.length} cảnh (vx-may.mts trên iMac)` };
      }
      if ((de2 as { cho_vx?: boolean }).cho_vx) { r.de = { ...de2, cho_vx: false }; await db.execute(sql`UPDATE xv_may_video SET de = ${JSON.stringify(r.de)}::jsonb, updated_at = now() WHERE id = ${videoId}`); }
      nenThem = de2.canh!.map((c) => c.vx!);
    }
  }
  // SHOT CODE (anh 01/11/2026): lớp hình của mẫu do iMac dựng (scripts/shot-code/may.mts). Chưa có bản đúng đề + ảnh nền + phiên trang → đánh dấu chờ,
  // KHÔNG dựng bản ASS thay (video cũ giữ nguyên tới khi bản mới về). iMac gắn xong (--gan-code) thì gọi lại hàm này.
  const sc0 = BO_DUNG[r.mau as MauMayDung]?.shotCode, sc = sc0 && (!sc0.chi || sc0.chi(r.de as never)) ? sc0 : undefined;
  let hinhUrl: string | null = null;
  if (sc) {
    // ĐA DẠNG MẪU (anh 05/12/2026: "cấm chỉ dùng 1 mẫu xuyên suốt"): video chưa gắn cảnh → lấy cảnh ít dùng nhất trong các video gần đây của cùng máy, ghi vào đề.
    const gan = (r.de as { canh_kenh?: string } | null)?.canh_kenh;
    if (sc.dsCanh?.length && !(gan && sc.dsCanh.includes(gan))) {
      const truoc = await db.execute(sql`SELECT v.de->>'canh_kenh' AS c FROM xv_may_video v JOIN xv_may m ON m.id = v.may_id WHERE v.may_id = ${r.may_id} AND v.id <> ${videoId} AND coalesce(v.mau, m.mau) = ${r.mau} AND v.de->>'canh_kenh' IS NOT NULL ORDER BY v.updated_at DESC, v.id DESC LIMIT 60`);
      r.de = { ...(r.de as object), canh_kenh: xoayMau(sc.dsCanh, (truoc as unknown as { c: string }[]).map((x) => x.c)) };
      await db.execute(sql`UPDATE xv_may_video SET de = ${JSON.stringify(r.de)}::jsonb, updated_at = now() WHERE id = ${videoId}`);
    }
    const hc = r.hinh_code as HinhCode | null, md5 = md5Hinh(r.de, r.nen_url as string | null);
    if (!hc?.url || hc.phien !== sc.phien || hc.de_md5 !== md5) {
      await db.execute(sql`UPDATE xv_may_video SET hinh_code = ${JSON.stringify({ cho: true, phien: sc.phien, de_md5: md5 })}::jsonb, updated_at = now() WHERE id = ${videoId}`);
      // cho: true = đã XẾP HÀNG cho iMac, không phải hỏng — bên gọi đếm là xong (sinh-game đếm ⚠ thành 0/N, Tài sản báo lỗi sx oan 05/12/2026)
      return { ok: false, cho: true, loi: 'chờ iMac dựng lớp hình shot code (scripts/shot-code/may.mts)' };
    }
    hinhUrl = hc.url;
  }
  // tiếng nền thu thật cho mẫu nền video (am-nen.ts): loại theo đề hoặc từ khoá, bản theo băm slug
  const deC = r.de as { truy?: string; am?: LoaiAm } | null, amUrl = BO_DUNG[r.mau as MauMayDung]?.giong ? ((r.de as DeGiaiThich).giong_url ?? null) : nenVideo || BO_DUNG[r.mau as MauMayDung]?.amThat ? chonAm(deC?.am ?? amTheoTruy(deC?.truy ?? String(r.chu_de ?? '')), String(r.slug))?.url ?? null : null;
  const v = await dungVideo({ mau: r.mau as MauMayDung, de: r.de as DeMay, nenUrl: (r.nen_url as string | null) ?? null, nenThemUrl: nenThem, amUrl, hinhUrl, slug: String(r.slug) });
  if (!v.ok) return v;
  // mẫu chỉ ảnh (chiAnh): bản xuất là `anh`, video_url NULL — máy đăng chỉ lên nền ảnh (fb_anh / x_anh), Phòng Nội dung chấm theo anh (như bài link)
  await db.execute(sql`UPDATE xv_may_video SET video_url = ${v.chiAnh ? null : v.url}, khung = ${JSON.stringify(v.khung)}::jsonb, anh = ${JSON.stringify(v.anh)}::jsonb, giay = ${v.chiAnh ? null : v.giay}, xuat_luc = now(), updated_at = now() WHERE id = ${videoId}`);
  return { ok: true, url: v.url };
}

/** Lớp hình shot code của một video: đang chờ iMac ({ cho }) hoặc đã gắn ({ url }); phien + de_md5 để biết còn khớp đề / trang không. */
export type HinhCode = { cho?: boolean; url?: string; phien: string; de_md5: string };
/** Dấu của thứ lớp hình phụ thuộc: đề + ảnh nền (đổi một trong hai là dựng lại). */
export const md5Hinh = (de: unknown, nen: string | null) => createHash('md5').update(`${jsonChuan(de)}|${nen ?? ''}`).digest('hex');
/** Hàng chờ iMac: video có hinh_code.cho, kèm mọi thứ worker cần để dựng (mẫu, đề, ảnh nền). */
export async function choHinhCode(db: Db, so = 10): Promise<{ id: number; slug: string; mau: MauMayDung; de: DeMay; nen_url: string | null; phien: string }[]> {
  return ((await db.execute(sql`SELECT v.id, v.slug, coalesce(v.mau, m.mau) AS mau, v.de, v.nen_url, v.hinh_code->>'phien' AS phien FROM xv_may_video v JOIN xv_may m ON m.id = v.may_id
    WHERE v.hinh_code->>'cho' = 'true' AND NOT coalesce(v.luu_tru, false) ORDER BY v.id LIMIT ${so}`)) as unknown as { id: number; slug: string; mau: MauMayDung; de: DeMay; nen_url: string | null; phien: string }[]);
}
/** Gắn lớp hình iMac vừa dựng (đã lên R2) rồi xuất lại ngay. Chỉ nhận khi dòng vẫn đang chờ đúng phiên (đề đổi giữa chừng → bỏ, lượt sau dựng lại). */
export async function ganHinhCode(db: Db, videoId: number, url: string, phien: string): Promise<{ ok: true; url: string } | { ok: false; loi: string }> {
  const n = (await db.execute(sql`UPDATE xv_may_video SET hinh_code = jsonb_build_object('url', ${url}::text, 'phien', hinh_code->>'phien', 'de_md5', hinh_code->>'de_md5'), updated_at = now()
    WHERE id = ${videoId} AND hinh_code->>'cho' = 'true' AND hinh_code->>'phien' = ${phien} RETURNING id`)) as unknown as Row[];
  if (!n.length) return { ok: false, loi: `video #${videoId} không còn chờ lớp hình phiên ${phien}` };
  return xuatVideo(db, videoId);
}

/** Bù ảnh tĩnh cho video đã dựng mà chưa có (mẫu mới khai `anh`) — không dựng lại video. */
export async function bucAnh(db: Db, videoId: number): Promise<{ ok: true; so: number } | { ok: false; loi: string }> {
  const r = ((await db.execute(sql`SELECT v.slug, v.de, v.video_url, coalesce(v.mau, m.mau) AS mau, v.hinh_code->>'url' AS hinh FROM xv_may_video v JOIN xv_may m ON m.id = v.may_id WHERE v.id = ${videoId}`)) as unknown as Row[])[0];
  if (!r?.video_url) return { ok: false, loi: `video #${videoId} chưa dựng` };
  const k = await catAnhTuVideo({ mau: r.mau as MauMayDung, de: r.de as DeMay, videoUrl: String(r.video_url), slug: String(r.slug), code: !!r.hinh });
  if (!k.ok) return k;
  await db.execute(sql`UPDATE xv_may_video SET anh = ${JSON.stringify(k.anh)}::jsonb, updated_at = now() WHERE id = ${videoId}`);
  return { ok: true, so: k.anh.length };
}

/** Danh sách cho bên đăng / bên đọc số: { slug: { id, file_url, xuat_luc, da_dang, ...chữ đăng } }. Mặc định bỏ video lưu trữ. */
export async function dsVideoDang(db: Db, ma: string, caLuuTru = false): Promise<Record<string, Row>> {
  const m = await mayTheoMa(db, ma); if (!m) throw new Error(`không có máy "${ma}"`);
  // duyet: Phòng Nội dung đã DUYỆT đúng bản xuất + đúng chữ đăng này (cham.xuat = xuat_luc, cham.dang = md5(dang) — xuất lại / sửa chữ là phải chấm lại; apps/cty/worker/cham-dang.mjs). Máy đăng chỉ lấy video duyet.
  const rows = (await db.execute(sql`SELECT *, (cham->>'ket' = 'DUYET' AND cham->>'xuat' = xuat_luc::text AND cham->>'dang' = md5(dang::text)) AS duyet FROM xv_may_video WHERE may_id = ${m.id} AND (${caLuuTru} OR NOT luu_tru) ORDER BY id`)) as unknown as Row[];
  // REMIX YOUTUBE (16/11/2026): Short cắt từ video dài (dang.remix = { tu_dai, tu, den }) mang mã YouTube của video dài khi nó đã lên — máy đăng chỉ đưa Short này
  // lên YouTube qua Clips & Shorts khi có mã (nhip-an-toan › hopNen); nền khác đăng tệp như thường
  const maYT = new Map(rows.map((r) => [r.slug as string, String(((r.da_dang as Record<string, { url?: string }> | null)?.youtube?.url) ?? '').match(/(?:shorts\/|v=|youtu\.be\/)([\w-]{11})/)?.[1] ?? null]));
  const remixCua = (d: { remix?: { tu_dai?: string } }) => (d.remix?.tu_dai ? { remix: { ...d.remix, id: maYT.get(d.remix.tu_dai) ?? null } } : {});
  return Object.fromEntries(rows.map((r) => { const v = mapVideo(r); return [v.slug, { id: v.id, dang_bai: v.dang.dang_bai ?? null, file_url: v.video_url, giay: v.giay, kho_drive: (r.de as { kho_drive?: string } | null)?.kho_drive ?? null, anh: v.anh, playlist_ten: v.dang.playlist_ten ?? null, thumb: (r.de as { thumb?: { url?: string } } | null)?.thumb?.url ?? null, xuat_luc: v.xuat_luc, da_dang: v.da_dang, luu_tru: v.luu_tru, duyet: !!r.duyet, cham: r.cham ?? null, ...v.dang, kieu: 'an', mau: m.mau, ...remixCua(v.dang as { remix?: { tu_dai?: string } }) }]; }));
}
/** Sổ đăng: ghi (hoặc gộp thêm trường, vd binhLuan) lượt đăng của một video lên một nền. Slug lạ → false. */
export async function ghiDang(db: Db, ma: string, slug: string, nen: string, x: Partial<DaDang>): Promise<boolean> {
  const r = (await db.execute(sql`UPDATE xv_may_video v SET da_dang = jsonb_set(v.da_dang, ${`{${nen}}`}::text[], coalesce(v.da_dang->${nen}, '{}'::jsonb) || ${JSON.stringify(x)}::jsonb), updated_at = now()
    FROM xv_may m WHERE m.id = v.may_id AND m.ma = ${ma} AND v.slug = ${slug} RETURNING v.id`)) as unknown as Row[];
  return r.length > 0;
}
/** Số của nguồn đề (máy nguồn tự đếm rồi ghi: đã dùng / tổng). */
export async function ghiNguon(db: Db, ma: string, nguon: May['nguon']): Promise<void> {
  await db.execute(sql`UPDATE xv_may SET nguon = nguon || ${JSON.stringify(nguon)}::jsonb, updated_at = now() WHERE ma = ${ma}`);
}
