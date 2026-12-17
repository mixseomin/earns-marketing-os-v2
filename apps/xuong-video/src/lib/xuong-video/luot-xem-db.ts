// Ghi lượt xem các nền vào xv_may_video (luot_xem_nen theo nền, luot_xem = tổng) — một chỗ cho --luot-xem, --sinh-game, --sinh-kho. Đọc lại video cũ hơn 12 giờ.
import { sql } from 'drizzle-orm';
import { KHOA_DO_DUOC, luotXemCacNen, tokenFacebook } from './luot-xem';

/** Ngày đăng sớm nhất của video (nền nào đăng trước) — để xét "sau ≥ 7 ngày". */
export const NGAY_DANG_SQL = `least((da_dang->'youtube'->>'ngay')::date, (da_dang->'facebook'->>'ngay')::date, (da_dang->'instagram'->>'ngay')::date)`;

/** cuHonPhut: chỉ đọc lại video có số cũ hơn chừng này (mặc định 12 giờ — đo theo dạng, nhiều máy). Kênh nội dung đo MỖI GIỜ (--so-kenh) truyền 50 phút
 *  (02/11/2026: video vừa đăng đo lúc 1 lượt xem rồi giữ số đó 12 giờ trong khi YouTube đã 512). */
export async function docLaiLuotXem(db: { execute: (q: ReturnType<typeof sql>) => Promise<unknown> }, mayId: number | null, cuHonPhut = 720): Promise<{ doc: number; tong: number }> {
  // Mọi khoá đo được (luot-xem.ts nenDoDuoc: YouTube, Facebook + Page phụ facebook:<tk>, X mọi dạng). Video xuất hơn 14 ngày đọc lại tối đa mỗi ngày một lần —
  // số gần như đứng yên, và X đọc qua bản công khai fxtwitter thì không gõ cửa hàng trăm lần mỗi giờ (17/12/2026).
  const ds = (await db.execute(sql`SELECT id, da_dang FROM xv_may_video WHERE EXISTS (SELECT 1 FROM jsonb_object_keys(coalesce(da_dang, '{}'::jsonb)) k
      WHERE split_part(k, ':', 1) IN ${KHOA_DO_DUOC}) AND (${mayId}::int IS NULL OR may_id = ${mayId}::int)
    AND (luot_xem_luc IS NULL OR luot_xem_luc < now() - make_interval(mins => CASE WHEN xuat_luc < now() - interval '14 days' THEN greatest(${cuHonPhut}::int, 1440) ELSE ${cuHonPhut}::int END))`)) as unknown as { id: number; da_dang: Record<string, { url?: string | null }> }[];
  const tk = await tokenFacebook(); let doc = 0;
  for (const v of ds) {
    const nen = await luotXemCacNen(v.da_dang, tk); if (!Object.keys(nen).length) continue;
    const tong = Object.values(nen).reduce((a, b) => a + b, 0);
    await db.execute(sql`UPDATE xv_may_video SET luot_xem = ${tong}, luot_xem_nen = ${JSON.stringify(nen)}::jsonb, luot_xem_luc = now() WHERE id = ${v.id}`); doc++;
  }
  return { doc, tong: ds.length };
}
