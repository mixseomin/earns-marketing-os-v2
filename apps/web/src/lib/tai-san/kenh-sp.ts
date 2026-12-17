// KÊNH SẢN PHẨM — đọc DB (server). Máy studio có xv_may.la_san_pham (migration 0402) + số ngày ở kenh_so_ngay 'may:<mã>' → tinhSoKenh.
// TẬP KÊNH = video máy làm tập nạp (de.loai 'video-ngoai', lam-tap.mjs); video Dạng × Góc của cùng máy (vd astrolas → FB Eyes On Stars) KHÔNG tính vào kênh.
import { getDb } from '@mos2/db';
import { sql } from 'drizzle-orm';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { DANG_BAI } from '@/lib/dang-bai';
import type { CoHoi, KhoDangKenh } from '../../../../xuong-video/src/lib/xuong-video/prompt-opus';
import { changVideo, khoVideo, suaLaiGiaiDoan,lichKenhHs, yTuongTuSinh, soTheoPlaylist, tinhSoKenh, tomNenDang, dangCuoiKenh, baiCungTrang, tinhTrangKenh, type LuotDang, type LuotSx, type NenSo, type TkCam, type DangLam, type HoSoKenhLich, type KenhSp, type NguoiLaSo, type SoKenh, type SoNgayKenh, type TapCho } from './kenh-sp-tinh';

/** Đọc một tệp JSON trong apps/xuong-video (đường tương đối từ gốc app) — cwd của web có thể là gốc repo hoặc apps/web. */
function docTepXv<T>(tep: string): T | null {
  for (const goc of [process.cwd(), join(process.cwd(), '..'), join(process.cwd(), '../..')]) {
    try { return JSON.parse(readFileSync(join(goc, 'apps/xuong-video', tep), 'utf8')) as T; } catch { /* thử gốc khác */ }
  }
  console.warn(`kenh-sp: không đọc được apps/xuong-video/${tep}`);
  return null;
}
/** Đọc một tệp JSON của máy làm tập (apps/xuong-video/scripts/lich-su/<tệp>). */
const docTepLichSu = <T,>(tep: string): T | null => docTepXv<T>(`scripts/lich-su/${tep}`);

/** Ý TƯỞNG KÊNH (widget D7 màn /home?man=kenh): sổ cơ hội kênh của studio (scripts/du-lieu/thu-vien/dang-kenh.json › co_hoi — MỘT nguồn với trang thư viện studio)
 *  + trung vị lượt xem đã đo của dạng (ds[].cum) + tên kênh đang có (so-kenh.json). null = không đọc được tệp (widget kêu lỗi). */
/** Dạng video đo nhu cầu (dang-kenh.json › ds) gọn cho ngăn chi tiết ý tưởng: mô tả + từng cụm tìm (trung vị, 5 video top). */
export type DangDo = { ten: string; moTa: string; cum: { q: string; trungVi: number | null; top: { xem: number | null; kenh: string | null; giay: number | null; ten: string; url: string }[] }[] };
export function docYTuongKenh(): { ds: (CoHoi & { trungVi: number | null; dangDo: DangDo | null })[]; luc: string | null; tenKenh: Record<string, string> } | null {
  const kho = docTepXv<KhoDangKenh & { dat_luc?: string }>('scripts/du-lieu/thu-vien/dang-kenh.json');
  if (!kho?.co_hoi) return null;
  const tv = new Map(kho.ds.map((d) => [d.id, Math.max(0, ...(d.cum ?? []).map((c) => c.trung_vi ?? 0)) || null]));
  const dd = new Map(kho.ds.map((d): [string, DangDo] => [d.id, { ten: d.ten, moTa: d.mo_ta,
    cum: (d.cum ?? []).map((c) => ({ q: c.q, trungVi: c.trung_vi ?? null, top: (c.top ?? []).slice(0, 5) })) }]));
  const tenKenh = Object.fromEntries(Object.entries(soKenh()).map(([ma, k]) => [ma, (k as { ten?: string }).ten ?? ma]));
  return { ds: kho.co_hoi.map((c) => ({ ...c, trungVi: c.dang ? tv.get(c.dang) ?? null : null, dangDo: c.dang ? dd.get(c.dang) ?? null : null })),
    luc: kho.dat_luc ?? kho.co_hoi_luc ?? null, tenKenh };
}
/** Hồ sơ kênh của máy làm tập (kenh.json — MỘT nguồn với việc nền chay-kenh.mjs): lich_tap + gio_tap + playlist theo mã máy. */
function hoSoKenh(): Record<string, HoSoKenhLich> {
  const k = docTepLichSu<Record<string, HoSoKenhLich & { may?: string }>>('kenh.json') ?? {};
  return Object.fromEntries(Object.values(k).filter((x) => x && typeof x === 'object' && x.may).map((x) => [x.may!, x]));
}
/** SỔ NỀN chung (apps/xuong-video/nen-dang.json) — mọi nền máy đăng làm được, để khối 📡 Nền đăng hiện đủ (nền chưa gắn mờ). */
function docSoNen(): NenSo[] {
  for (const goc of [process.cwd(), join(process.cwd(), '..'), join(process.cwd(), '../..')]) {
    try { const d = JSON.parse(readFileSync(join(goc, 'apps/xuong-video/nen-dang.json'), 'utf8')) as { nen: Record<string, { ten?: string; loai?: string; co?: boolean }> };
      return Object.entries(d.nen).filter(([, v]) => v.co !== false).map(([ma, v]) => ({ ma, ten: v.ten ?? ma, loai: v.loai ?? '' })); } catch { /* thử gốc khác */ }
  }
  console.warn('kenh-sp: không đọc được apps/xuong-video/nen-dang.json'); return [];
}
/** Sổ kênh theo mã máy (so-kenh.json — chung mọi kênh studio; Studio + máy gác lich-su/kiem-so-kenh.mjs đọc cùng tệp). */
function soKenh(): Record<string, SoKenh> {
  const k = docTepLichSu<Record<string, SoKenh | string>>('so-kenh.json') ?? {};
  // Mọi mục kênh (khoá không '_') đều hiện — thiếu giai_doan thì lộ trình rỗng chứ không giấu cả kênh (govcalcs biến khỏi tab 02→04/12/2026); máy gác kiem-so-kenh.mjs bắt thiếu giai_doan trước khi lên bản.
  return Object.fromEntries(Object.entries(k).filter((e): e is [string, SoKenh] => !e[0].startsWith('_') && !!e[1] && typeof e[1] === 'object')
    .map(([ma, x]) => [ma, Array.isArray(x.giai_doan) ? x : { ...x, giai_doan: [] }]));
}

/** Tệp nguồn ý tưởng tự sinh mà các sổ khai (vd lich-troi.json — lich-su/lich-troi.mjs sinh): { tệp: su_kien[] }. */
function docNguonYTuong(so: Record<string, SoKenh>): Record<string, { ma: string; chu: string; utc?: string }[]> {
  const tep = [...new Set(Object.values(so).flatMap((k) => (k.nguon_y_tuong ?? []).map((n) => n.tep)))];
  return Object.fromEntries(tep.map((t) => [t, docTepLichSu<{ su_kien?: { ma: string; chu: string; utc?: string }[] }>(t)?.su_kien ?? []]));
}

/** loai 'sp' = kênh sản phẩm (xv_may.la_san_pham, tập 'video-ngoai', đếm theo YouTube) — tab Kênh nội dung;
 *  loai 'social' = máy social ĐÃ CHUYỂN (có mục loai 'social' trong so-kenh.json — lộ trình _chuyen_social): mọi bài của máy, đã đăng = lên ít nhất một nền — tab Kênh nội dung, cùng bảng với kênh sản phẩm. */
type DaLen = { ngay?: string; url?: string; thay_bang?: string };
/** tên + nhóm của mọi dạng bài trong kho (scripts/ke-hoach-goc/dang-bai.json) — khối 🧩 Mẫu nội dung của kênh social */
const DANG_TEN: Record<string, { ten: string; nhom: string }> = Object.fromEntries(DANG_BAI.map((d) => [d.ma, { ten: d.ten, nhom: d.nhom }]));
/** Thuần — một bài của máy social: các nền đã lên (bỏ bài hẹn giờ ngày > hôm nay), ngày lên SỚM nhất, link (YouTube trước), lượt xem cộng mọi nền. */
const baiSocial = <T extends { dd: Record<string, unknown> | null; lx: Record<string, unknown> | null }>(v: T, hom: string) => {
  const len = Object.entries(v.dd ?? {}).filter((e): e is [string, DaLen] => !!e[1] && typeof e[1] === 'object' && !(e[1] as DaLen).thay_bang && (String((e[1] as DaLen).ngay ?? '').slice(0, 10) || hom) <= hom);
  const ngay = len.map(([, o]) => o.ngay?.slice(0, 10)).filter((x): x is string => !!x).sort()[0] ?? null;
  const xem = Object.values(v.lx ?? {}).map(Number).filter(Number.isFinite);
  // nền đã ẩn bản này và thay bằng bản khác (da_dang.<nền>.thay_bang) — không tính đã lên; link trỏ sang bản thay
  const thay = Object.values(v.dd ?? {}).map((o) => (o as DaLen | null)?.thay_bang).find((x): x is string => !!x) ?? null;
  return { ...v, nen: len.map(([n]) => n), da_dang: len.length > 0, thay, ngay, url: len.length ? ((v.dd?.youtube as DaLen | undefined)?.thay_bang ? null : (v.dd?.youtube as DaLen | undefined)?.url) ?? len.find(([, o]) => o.url)?.[1].url ?? null : thay, xem: xem.length ? xem.reduce((a, b) => a + b, 0) : null };
};

export async function docKenhSp(hom: string, loai: 'sp' | 'social' = 'sp'): Promise<KenhSp[]> {
  const d = getDb(); if (!d) return [];
  const SO_NEN = docSoNen();
  const lt = soKenh(), maSocial = Object.entries(lt).filter(([, k]) => k.loai === 'social').map(([ma]) => ma);
  if (loai === 'social' && !maSocial.length) return [];
  const chon = loai === 'sp' ? sql`m.la_san_pham` : sql`NOT coalesce(m.la_san_pham, false) AND m.ma IN ${maSocial}`, loaiVid = loai === 'sp' ? sql`v.de->>'loai' = 'video-ngoai'` : sql`true`;
  const may = (await d.execute(sql`SELECT m.id, m.ma, m.ten, m.chay, m.dang, m.site_dich, m.nguon->'dang_lam' AS dang_lam, m.nguon->'dang_lam_ds' AS dang_lam_ds, m.nguon->'tap_cho' AS tap_cho,
      count(v.id) FILTER (WHERE NOT coalesce(v.luu_tru, false))::int AS tap,
      count(v.id) FILTER (WHERE NOT coalesce(v.luu_tru, false) AND v.video_url IS NOT NULL AND NOT (v.da_dang ? 'youtube'))::int AS cho_dang,
      count(v.id) FILTER (WHERE v.da_dang ? 'youtube' AND NOT (v.da_dang->'youtube' ? 'thay_bang'))::int AS da_dang,
      max(v.da_dang->'youtube'->>'ngay') AS dang_cuoi
    FROM xv_may m LEFT JOIN xv_may_video v ON v.may_id = m.id AND ${loaiVid} WHERE ${chon} GROUP BY m.id ORDER BY m.id`)) as unknown as
    { ma: string; ten: string; site_dich: string | null; chay: boolean; dang_lam: DangLam | null; dang_lam_ds: Record<string, DangLam> | null; tap_cho: TapCho[] | null; dang: { nen: string; ten?: string; tk?: string; kem?: string; gio_tu?: string; br?: { handle?: string; graph_id?: string; [k: string]: unknown } }[]; tap: number; cho_dang: number; da_dang: number; dang_cuoi: string | null }[];
  if (!may.length) return [];
  const so = (await d.execute(sql`SELECT san_pham, ngay::text AS ngay, hien, so_muc, chi_tiet->>'nguoi_dk' AS nguoi_dk, chi_tiet->'theo_doi' AS theo_doi, chi_tiet->'theo_doi_an' AS theo_doi_an FROM kenh_so_ngay
    WHERE kenh = ${loai === 'social' ? 'social' : 'youtube'} AND san_pham IN ${may.map((m) => `may:${m.ma}`)} AND ngay >= current_date - 30`)) as unknown as
    { san_pham: string; ngay: string; hien: number; so_muc: number; nguoi_dk: string | null; theo_doi: Record<string, number> | null; theo_doi_an: string[] | null }[];
  const anh = (await d.execute(sql`SELECT DISTINCT ON (san_pham) san_pham, chi_tiet->>'anh' AS anh FROM kenh_so_ngay WHERE kenh = ${loai === 'social' ? 'social' : 'youtube'} AND san_pham IN ${may.map((m) => `may:${m.ma}`)}
    AND chi_tiet->>'anh' IS NOT NULL ORDER BY san_pham, ngay DESC`)) as unknown as { san_pham: string; anh: string }[];
  const phim = (await d.execute(sql`SELECT id, kinh_thanh->>'may' AS may FROM xv_phim WHERE kinh_thanh->>'may' IN ${may.map((m) => m.ma)} ORDER BY id`)) as unknown as { id: number; may: string }[];
  const vids = (await d.execute(sql`SELECT m.ma, v.slug, coalesce(v.dang->>'title', v.chu_de, v.slug) AS ten, v.xuat_luc IS NOT NULL AS xuat, v.cham->>'ket' AS cham, v.cham->'chan_cung' AS chan, v.cham->>'luc' AS cham_luc, v.giay, (coalesce(v.xuat_luc, v.created_at) AT TIME ZONE 'Asia/Ho_Chi_Minh')::date::text AS ngay_lam,
      (v.da_dang ? 'youtube' AND NOT (v.da_dang->'youtube' ? 'thay_bang')) AS da_dang, v.dang->>'playlist' AS playlist, v.dang->>'mau' AS mau, v.dang->>'y_tuong' AS y_tuong, v.da_dang->'youtube'->>'ngay' AS ngay, v.da_dang->'youtube'->>'url' AS url, (v.luot_xem_nen->>'youtube')::int AS xem, v.video_url AS tep, v.da_dang AS dd, v.luot_xem_nen AS lx,
      coalesce(v.dang->>'dang_bai', v.de->>'kieu') AS dang_bai, v.de->>'loai' AS de_loai, v.cham->'kich' AS kich, v.dang->'remix'->>'tu_dai' AS cat_tu
    FROM xv_may_video v JOIN xv_may m ON m.id = v.may_id WHERE ${chon} AND ${loaiVid} AND NOT coalesce(v.luu_tru, false) ORDER BY v.created_at DESC`)) as unknown as
    { ma: string; slug: string; ten: string; xuat: boolean; cham: string | null; chan: string[] | null; cham_luc: string | null; giay: string | null; ngay_lam: string | null; da_dang: boolean; playlist: string | null; mau: string | null; y_tuong: string | null; ngay: string | null; url: string | null; xem: number | null; tep: string | null; dd: Record<string, unknown> | null; lx: Record<string, unknown> | null; dang_bai: string | null; de_loai: string | null; kich: { rong?: number; cao?: number } | null; cat_tu: string | null }[];
  const seedK = (await d.execute(sql`SELECT k.may, k.kenh_id, k.ten, k.handle, k.nguoi_dk, k.chu_de, jsonb_array_length(k.video_top) AS video,
      count(b.id) FILTER (WHERE b.trang_thai = 'da_dang')::int AS dat, count(b.id) FILTER (WHERE b.con_hien)::int AS hien, count(b.id) FILTER (WHERE b.con_hien IS NOT NULL)::int AS do_hien,
      sum(b.like_24h)::int AS l24, sum(b.like_72h)::int AS l72, sum(b.tra_loi)::int AS tl, count(b.id) FILTER (WHERE b.trang_thai IN ('nhap', 'cho_cham'))::int AS nhap, min(b.dang_luc)::date::text AS dau
    FROM xv_seeding_kenh k LEFT JOIN xv_seeding_bl b ON b.may = k.may AND b.kenh_id = k.kenh_id WHERE k.bat AND k.may IN ${may.map((m) => m.ma)} GROUP BY k.id`)) as unknown as
    { may: string; kenh_id: string; ten: string; handle: string | null; nguoi_dk: number | null; chu_de: string | null; video: number; dat: number; hien: number; do_hien: number; l24: number | null; l72: number | null; tl: number | null; nhap: number; dau: string | null }[];
  // tương tác từng kênh mục tiêu (bấm ô số trên dòng seeding): mọi bình luận / trả lời đã qua bước nháp, mới nhất trước — link &lc= dựng từ video + bl_id
  const seedBl = seedK.length ? (await d.execute(sql`SELECT may, kenh_id, video_id, bl_id, chu, trang_thai, tra_loi_cho IS NOT NULL AS tl, coalesce(like_nay, like_72h, like_24h) AS lk,
      con_hien, like_24h AS l24, like_72h AS l72, tra_loi AS so_tl, coalesce(dang_luc, created_at)::text AS luc FROM xv_seeding_bl WHERE may IN ${may.map((m) => m.ma)} AND trang_thai NOT IN ('bo') ORDER BY coalesce(dang_luc, created_at) DESC`)) as unknown as
    { may: string; kenh_id: string; video_id: string; bl_id: string | null; chu: string; trang_thai: string; tl: boolean; lk: number | null; luc: string | null; con_hien: boolean | null; l24: number | null; l72: number | null; so_tl: number | null }[] : [];
  const lich = ((await d.execute(sql`SELECT ds FROM xv_lich_du_kien`)) as unknown as { ds: { may: string; ngay: string; gio?: string; nen: string; title?: string; slug?: string | null }[] }[]).flatMap((r) => r.ds ?? []);
  // góp ý #1951: EMAIL quản lý từng nền — acct của nơi đăng → platform_accounts.email; Page không có email thì lấy tài khoản đại diện / liên kết đầu tiên có email
  const accts = [...new Set(may.flatMap((m) => (m.dang ?? []).map((x) => Number(x.br?.acct)).filter((n) => Number.isInteger(n) && n > 0)))];
  const mailRows = accts.length ? (await d.execute(sql`SELECT p.id, coalesce(nullif(p.email, ''), nullif(r.email, ''),
      (SELECT nullif(l.email, '') FROM platform_accounts l WHERE jsonb_typeof(p.linked_accounts) = 'array' AND p.linked_accounts @> to_jsonb(l.id) AND coalesce(l.email, '') <> '' ORDER BY l.id LIMIT 1)) AS email,
      CASE WHEN p.status IN ('banned', 'blocked', 'limited') THEN p.status END AS tt,
      (SELECT a.luc::text FROM platform_alerts a WHERE a.account_id = p.id AND a.loai IN ('khoa', 'han_che') ORDER BY a.luc DESC LIMIT 1) AS cam_luc,
      (SELECT left(a.noi_dung, 160) FROM platform_alerts a WHERE a.account_id = p.id AND a.loai IN ('khoa', 'han_che') ORDER BY a.luc DESC LIMIT 1) AS cam_ly_do
    FROM platform_accounts p LEFT JOIN platform_accounts r ON r.id = p.represents_account_id WHERE p.id IN ${accts}`)) as unknown as { id: number; email: string | null; tt: string | null; cam_luc: string | null; cam_ly_do: string | null }[] : [];
  const mailAcct = new Map(mailRows.map((r) => [String(r.id), r.email])), camAcct = new Map(mailRows.map((r) => [String(r.id), r]));
  for (const m of may) for (const x of m.dang ?? []) { const a = x.br?.acct; if (a != null) (x as { email?: string | null }).email = mailAcct.get(String(a)) ?? null;
    const r = camAcct.get(String(a)); if (r?.tt) (x as { cam?: TkCam }).cam = { tt: r.tt, ngay: r.cam_luc?.slice(0, 10) ?? null, lyDo: r.cam_ly_do?.split('\n')[0] ?? null }; }
  // lượt máy đăng 24 giờ qua (kết cục thật) — cột Tình trạng: nền nào đang hỏng / hết bài
  const luot = (await d.execute(sql`SELECT ma, nen, CASE WHEN ket IN ('dang', 'hong', 'het') THEN ket WHEN buoc->'kho'->>'t' = 'loi' THEN 'kho_het' ELSE 'kho' END AS ket,
       left(CASE WHEN ket IN ('dang', 'hong', 'het') THEN loi ELSE buoc->'kho'->>'ly' END, 300) AS loi, bd::text AS bd
     FROM may_dang_so WHERE bd > now() - interval '24 hours' AND (ket IN ('dang', 'hong', 'het') OR buoc ? 'kho')
    AND ma IN ${may.map((m) => m.ma)}`)) as unknown as (LuotDang & { ma: string })[];
  // lượt Máy SX 24 giờ qua (sx-may.mjs tự tạo bảng → chưa có bảng thì coi như không có lượt)
  const luotSx = (await d.execute(sql`SELECT may, coalesce(kieu, '?') AS kieu, coalesce(trang_thai, CASE WHEN ok THEN 'xong' ELSE 'hong' END) AS trang_thai, left(loi, 300) AS loi,
      luc::text AS luc, (extract(epoch FROM now() - luc) / 60)::int AS phut FROM may_sx_luot WHERE luc > now() - interval '24 hours' AND may IN ${may.map((m) => m.ma)}`)
    .catch((e: unknown) => { if (/may_sx_luot.*does not exist/.test(String(e))) return []; throw e; })) as unknown as (LuotSx & { may: string })[];
  const hs = hoSoKenh(), nguonY = docNguonYTuong(lt), gioNay = new Date().toLocaleTimeString('en-GB', { timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', minute: '2-digit' });
  return may.map((m) => {
    const ds: SoNgayKenh[] = so.filter((r) => r.san_pham === `may:${m.ma}`).map((r) => ({ ngay: r.ngay.slice(0, 10), xem: Number(r.hien), daDang: Number(r.so_muc), nguoiDk: r.nguoi_dk == null ? null : Number(r.nguoi_dk) }));
    const handle = (m.dang ?? []).find((x) => x.nen === 'youtube')?.br?.handle, l = lichKenhHs(hs[m.ma], hom, gioNay);
    const cua = vids.filter((v) => v.ma === m.ma).map((v) => (loai === 'social' ? baiSocial(v, hom) : { ...v, nen: undefined as string[] | undefined, nenSp: baiSocial(v, hom).nen }));   // góp ý #1625: kênh sản phẩm cũng mang nền đã lên (YouTube + Facebook…) cho icon dòng bài
    const videos = cua.map((v) => ({ slug: v.slug, ten: v.ten.replace(/\s*#shorts\s*/i, ''), ngayLam: v.ngay_lam, trangThai: changVideo({ daDang: v.da_dang, xuat: v.xuat, cham: v.cham, thay: !!baiSocial(v, hom).thay }),
      ngayDang: v.ngay?.slice(0, 10) ?? null, url: baiSocial(v, hom).thay ?? v.url, tep: v.tep, xem: v.xem, giay: v.giay == null ? null : Number(v.giay), kho: v.cat_tu ? 'doc' as const : khoVideo(v.slug, cua.map((x) => x.slug), v.kich), catTu: v.cat_tu ? cua.find((x) => x.slug === v.cat_tu)?.ten ?? v.cat_tu : null,
      // tập không ghi playlist (làm trước G1) của kênh chỉ MỘT playlist → playlist đó (cùng luật playlist.mjs › playlistCuaTap)
      mau: v.mau, yTuong: v.y_tuong, suaLai: v.cham === 'SUA_LAI' && !v.da_dang && v.xuat ? suaLaiGiaiDoan(v.slug, v.chan, v.cham_luc) : null,
      playlist: v.playlist ?? (hs[m.ma]?.playlist?.length === 1 ? hs[m.ma]!.playlist![0]!.ma : null), ...(v.nen ? { nen: v.nen, dangBai: v.dang_bai ?? (v.de_loai && DANG_TEN[v.de_loai] ? v.de_loai : null) ?? lt[m.ma]?.dang_mac_dinh ?? null } : 'nenSp' in v && v.nenSp.length ? { nen: v.nenSp, dangBai: null as string | null } : {}) }));
    // ĐÃ ĐĂNG MỌI NỀN cho MỌI kênh (anh 28/11/2026 "cần có số log là đã đăng ở mọi nơi"): đếm bài đã lên ít nhất một nền + số bài theo từng nền
    const bs = vids.filter((v) => v.ma === m.ma).map((v) => baiSocial(v, hom)), daDangNen: Record<string, number> = {};
    for (const b of bs) for (const n of b.nen) daDangNen[n] = (daDangNen[n] ?? 0) + 1;
    const bsTrang = [...bs, ...baiCungTrang(m.dang ?? [], m.ma, vids)];   // ngày đăng cuối tính trên cả Page chung tài khoản
    const moiNen = { choDang: bs.filter((v) => v.tep && !v.da_dang).length, daDang: bs.filter((v) => v.da_dang).length, daDangNen,
      ...dangCuoiKenh(m.dang ?? [], bsTrang, hom) };
    // kênh social: chờ đăng / đã đăng / đăng cuối tính trên MỌI nền (cột SQL ở trên chỉ đếm YouTube — đúng cho kênh sản phẩm)
    const xa = loai === 'social' ? { ten: lt[m.ma]?.ten ?? m.ten, choDang: cua.filter((v) => v.tep && !v.da_dang).length, daDang: cua.filter((v) => v.da_dang).length,
      ...dangCuoiKenh(m.dang ?? [], bsTrang, hom), siteDich: m.site_dich,
      // ẢNH KÊNH: trang YouTube (máy đo); kênh không có YouTube (militarycalc) → ảnh Page Facebook đầu tiên của máy (Graph /<id>/picture công khai, không cần token)
      ...(anh.find((a) => a.san_pham === `may:${m.ma}`) ? {} : (() => { const g = (m.dang ?? []).find((x) => /^(facebook|fb_)/.test(x.nen) && x.br?.graph_id)?.br?.graph_id;
        return g ? { anh: `https://graph.facebook.com/${g}/picture?type=normal` } : {}; })()),
      // chưa có bản đo ngày nào (máy đo chạy mỗi giờ: chay-kenh › --so-kenh --social) → lượt xem cộng từ từng bài, 7 ngày để trống
      ...(ds.length ? {} : { xem: cua.some((v) => v.xem != null) ? cua.reduce((t, v) => t + (v.xem ?? 0), 0) : null }),
      dangTen: Object.fromEntries([...new Set(videos.map((v) => v.dangBai).filter((x): x is string => !!x && !!DANG_TEN[x]))].map((x) => [x, DANG_TEN[x]!])) } : null;
    return { ma: m.ma, ten: m.ten.split('·').pop()!.trim(), chay: m.chay, kenhUrl: handle ? `https://www.youtube.com/${handle}` : null,
      // người theo dõi từng nền của ngày đo mới nhất (may-dung --so-kenh, S08 #6) — rê chuột cột Theo dõi
      theoDoi: so.filter((r) => r.san_pham === `may:${m.ma}` && r.theo_doi && Object.keys(r.theo_doi).length).sort((a, b) => b.ngay.localeCompare(a.ngay))[0]?.theo_doi ?? null,
      theoDoiAn: so.filter((r) => r.san_pham === `may:${m.ma}`).sort((a, b) => b.ngay.localeCompare(a.ngay))[0]?.theo_doi_an ?? [],
      tap: m.tap, ...moiNen, ...tinhSoKenh(ds, hom),
      phimId: phim.find((p) => p.may === m.ma)?.id ?? null, so: lt[m.ma] ?? null, nguoi: (() => { const t = lt[m.ma]?.nguoi_tep; const x = t ? docTepLichSu<{ nguoi: NguoiLaSo[]; rodden_dung_nha?: string[] }>(t) : null; return x ? { ds: x.nguoi, dungNha: x.rodden_dung_nha ?? ['AA'] } : null; })(), yTuongTuSinh: lt[m.ma] ? yTuongTuSinh(lt[m.ma]!, nguonY, hom) : [], anh: anh.find((a) => a.san_pham === `may:${m.ma}`)?.anh ?? null,
      playlist: soTheoPlaylist(hs[m.ma]?.playlist ?? [], l.theo, videos),
      // ke.dangLam: nguon.dang_lam (một dấu / máy) = dạng cũ trước 05/11/2026, đọc tới khi lượt cuối viết dạng cũ xong; dang_lam_ds = mỗi tập một dấu
      ke: (() => {
        return { lichTap: l.chu, tapKe: l.ke, dangLam: [...(m.dang_lam?.id ? [m.dang_lam] : []), ...Object.values(m.dang_lam_ds ?? {})].sort((a, b) => a.luc.localeCompare(b.luc)), tapCho: m.tap_cho ?? [], gioDang: (m.dang ?? []).find((x) => x.nen === 'youtube')?.gio_tu ?? null,
          lichDang: lich.filter((x) => x.may === m.ma && x.ngay >= hom).sort((a, b) => `${a.ngay}${a.gio ?? ''}`.localeCompare(`${b.ngay}${b.gio ?? ''}`))
            // góp ý #1583: trước cắt 10 dòng đầu → tập chờ đăng có lịch xa hơn (eSIM 50 lịch YouTube) mất ngày mờ; giữ 10 dòng đầu + mọi dòng khớp tập chờ đăng
            .filter((x, i) => i < 10 || (!!x.slug && cua.some((v) => v.slug === x.slug && !v.da_dang)))
            .map((x) => ({ ngay: x.ngay, gio: x.gio ?? null, nen: x.nen, tieuDe: x.title ?? '', slug: x.slug ?? null })) }; })(),
      // 📡 Nền đăng cho MỌI kênh (anh 16/11/2026: trước chỉ kênh social có khối này): nền máy đã gắn + mọi nền khác trong sổ nền, hiện mờ "chưa gắn"
      seeding: (() => { const r = seedK.filter((x) => x.may === m.ma); if (!r.length) return null;
        const dau = r.map((x) => x.dau).filter((x): x is string => !!x).sort()[0], truoc = dau ? ds.filter((x) => x.ngay < dau && x.nguoiDk != null).at(-1) : undefined, nay = ds.filter((x) => x.nguoiDk != null).at(-1);
        return { subMoi: truoc && nay ? nay.nguoiDk! - truoc.nguoiDk! : null, kenh: r.map((x) => ({ kenhId: x.kenh_id, ten: x.ten, handle: x.handle, nguoiDk: x.nguoi_dk, chuDe: x.chu_de, video: Number(x.video),
          dat: x.dat, hien: x.hien, doHien: x.do_hien, like24: x.l24, like72: x.l72, traLoi: x.tl, nhap: x.nhap,
          tt: seedBl.filter((b) => b.may === m.ma && b.kenh_id === x.kenh_id).map((b) => ({ link: b.bl_id ? `https://www.youtube.com/watch?v=${b.video_id}&lc=${b.bl_id}` : null, chu: b.chu, ngay: b.luc, trangThai: b.trang_thai, traLoi: b.tl, like: b.lk,
            // góp ý #1990: số của TỪNG tương tác theo đúng cột dòng kênh (cùng luật SQL seedK) → mở ra cộng lại khớp dòng cha
            o: [b.trang_thai === 'da_dang' ? 1 : 0, b.con_hien == null ? null : b.con_hien ? 1 : 0, b.con_hien == null ? null : b.con_hien ? 0 : 1, b.l24, b.l72, b.so_tl] })) })) }; })(),
      videos, nen: tomNenDang(m.dang ?? [], cua, hom, SO_NEN), ...xa,
      tinhTrang: tinhTrangKenh({ dangLam: [...(m.dang_lam?.id ? [m.dang_lam] : []), ...Object.values(m.dang_lam_ds ?? {})], dangCuoi: moiNen.dangCuoi, nenChinh: moiNen.nenChinh, blCuoi: moiNen.blCuoi, hom,
        luot: luot.filter((l) => l.ma === m.ma), sx: luotSx.filter((l) => l.may === m.ma) }) };
  });
}
