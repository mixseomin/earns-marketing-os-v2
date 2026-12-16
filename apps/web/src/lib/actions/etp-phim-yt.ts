'use server';
// 📺 PHIM YOUTUBE CHƯA CÓ Ở ETHO (anh 13/12/2026: "tìm nguồn phim mới trên youtube … phim mới thì sẽ cần show ra etp2 trước để tao review trước").
// Máy tìm: monorepo apps/etp/phim_youtube.py (box3) ghi etp.phim_youtube — kênh phim ngắn của các phim YouTube đã vào kho Etho + kênh tìm thấy qua từ khoá,
// chỉ bản dài ≥ 25 phút, đã lọc trùng kho Etho (cùng mã video / cùng tên / Crawl movie xem trước của Etho báo đã có).
// Tệp này (etp.on.tc, anh 16/12/2026 "Show danh sách Film Youtube này sang etp.on"): CHỈ ĐỌC — chép phần đọc của etp2 src/lib/actions/etp-phim-yt.ts.
// Duyệt / bỏ / nhập lên Etho vẫn chỉ ở etp2 (luật anh 13/12/2026: "chỉ xuất hiện ở etp2 và phải được duyệt thủ công từng bước").
import { sql, type SQL } from 'drizzle-orm';
import { getDb } from '@mos2/db';
import { getCurrentUser } from '@/lib/auth';
import { quyenEtp, xemNha } from '@/lib/etp-quyen';

export type PhimYt = { id: string; ten: string; kenh: string | null; kenh_url: string | null; giay: number | null; xem: number | null; xem_dau: number | null;
  dang: string | null; tim: string; nguon: string | null; soat_etho: boolean; tt: 'moi' | 'duyet' | 'bo' | 'da_nhap' | 'loi' | 'cam'; duyet_ai: string | null; ly: string | null;
  cid: number | null; camp: number; chi: number; thu: number };
/** HIỆU SUẤT TÁCH RIÊNG (anh 13/12/2026 "cần có khả năng tách report để xem hiệu suất loại phim này"): camp nhà của các phim YouTube đã nhập, so với cả nhà, cùng kỳ */
export type HsNhom = { camp: number; chi: number; thu: number };
export type DuPhimYt = { ds: PhimYt[]; quet: string | null; so_kenh: number; trung: number; hs: { ky: number; yt: HsNhom; nha: HsNhom } };
const KY_HS = 7;   // số ngày của dòng so sánh phim YouTube ↔ cả nhà

const run = async <T,>(q: SQL) => (await getDb()!.execute(q)) as unknown as T[];
async function chuNha() { const u = await getCurrentUser(); const q = await quyenEtp(u); return q && xemNha(q) ? u : null; }

export async function docPhimYt(): Promise<DuPhimYt | { loi: string }> {
  if (!(await chuNha())) return { loi: 'chỉ chủ nhà xem được' };
  // camp / chi / thu mỗi phim đã nhập = trọn đời camp nhà của mã phim Etho đó (phim mới nhập nên trọn đời = từ lúc lên)
  const ds = await run<PhimYt>(sql`with hs as (select c.content_id, count(distinct c.camp_id)::int camp, coalesce(sum(s.chi), 0)::float8 chi, coalesce(sum(s.thu), 0)::float8 thu
        from etp.camp c left join etp.so_ngay s using (camp_id)
        where c.content_id in (select trung_etho from etp.phim_youtube where trang_thai = 'da_nhap') group by 1)
    select p.video_id id, p.ten, p.kenh, p.kenh_url, p.thoi_luong giay, p.luot_xem::float8 xem, p.xem_dau::float8 xem_dau,
      to_char(p.dang_luc at time zone 'Asia/Ho_Chi_Minh', 'YYYY-MM-DD') dang, to_char(p.tim_thay at time zone 'Asia/Ho_Chi_Minh', 'YYYY-MM-DD HH24:MI') tim,
      p.nguon, p.etho_kiem_luc is not null soat_etho, p.trang_thai tt, p.duyet_ai, p.ly,
      case when p.trang_thai = 'da_nhap' then p.trung_etho end cid, coalesce(hs.camp, 0) camp, coalesce(hs.chi, 0) chi, coalesce(hs.thu, 0) thu
    from etp.phim_youtube p left join hs on p.trang_thai = 'da_nhap' and hs.content_id = p.trung_etho
    where p.trung_etho is null or p.trang_thai = 'da_nhap' order by (p.trang_thai = 'moi') desc, p.luot_xem desc nulls last limit 5000`);   // 13/12: trần 500 làm đầu khối báo "500 chờ duyệt" khi thật có 2.059
  const [m] = await run<{ quet: string | null; so_kenh: number; trung: number; yt_camp: number; yt_chi: number; yt_thu: number; nha_camp: number; nha_chi: number; nha_thu: number }>(sql`
    with k as (select c.camp_id, c.content_id in (select trung_etho from etp.phim_youtube where trang_thai = 'da_nhap') yt, s.chi, s.thu
        from etp.camp c join etp.so_ngay s using (camp_id) where s.ngay > current_date - ${KY_HS}::int)
    select (select to_char(max(quet_luc) at time zone 'Asia/Ho_Chi_Minh', 'HH24:MI DD/MM') from etp.kenh_youtube) quet,
      (select count(*)::int from etp.kenh_youtube) so_kenh, (select count(*)::int from etp.phim_youtube where trung_etho is not null) trung,
      (select count(distinct camp_id)::int from k where yt and chi > 0) yt_camp, (select coalesce(sum(chi), 0)::float8 from k where yt) yt_chi, (select coalesce(sum(thu), 0)::float8 from k where yt) yt_thu,
      (select count(distinct camp_id)::int from k where chi > 0) nha_camp, (select coalesce(sum(chi), 0)::float8 from k) nha_chi, (select coalesce(sum(thu), 0)::float8 from k) nha_thu`);
  return { ds, quet: m?.quet ?? null, so_kenh: m?.so_kenh ?? 0, trung: m?.trung ?? 0,
    hs: { ky: KY_HS, yt: { camp: m?.yt_camp ?? 0, chi: m?.yt_chi ?? 0, thu: m?.yt_thu ?? 0 }, nha: { camp: m?.nha_camp ?? 0, chi: m?.nha_chi ?? 0, thu: m?.nha_thu ?? 0 } } };
}
