// ĐỌC SỔ CHI AI CỦA CỔNG CHUNG (bảng ai_luot, DB spy trên box3) cho widget C7 "Chi AI theo nền tảng" — anh 17/12/2026.
// Mọi lượt gọi mô hình của mọi app (studio, cty, spy, máy kênh…) đi qua cổng spy /api/ai và ghi ai_luot (kể cả lượt lỗi) → đây là nguồn chi thật;
// C5 "Chi AI" chỉ đọc sổ riêng của mos2. Gộp theo (ngày giờ VN, model) trên DB rồi gom bằng hàm thuần lib/chi-ai-gom.ts.
import 'server-only';
import { cache } from 'react';
import { moSpy } from '@/lib/ke-hoach-goc';
import { gomChiAi, type DongSo, type GomChiAi } from '@/lib/chi-ai-gom';

export const docChiAiNen = cache(async (soNgay: number): Promise<{ ok: true; du: GomChiAi; luc: string } | { ok: false; loi: string }> => {
  try {
    const pg = await moSpy();
    try {
      const hom = (await pg<{ hom: string }[]>`select to_char(now() at time zone 'Asia/Ho_Chi_Minh', 'YYYY-MM-DD') hom`)[0]!.hom;
      const dong = await pg<DongSo[]>`
        select to_char(luc at time zone 'Asia/Ho_Chi_Minh', 'YYYY-MM-DD') d, model, count(*)::int n, count(loi)::int loi, coalesce(sum(chi_phi), 0)::float usd
        from ai_luot
        where luc >= ((${hom}::date - ${soNgay - 1}::int)::timestamp at time zone 'Asia/Ho_Chi_Minh')
        group by 1, 2`;
      return { ok: true, du: gomChiAi(dong.map((r) => ({ ...r, n: Number(r.n), loi: Number(r.loi), usd: Number(r.usd) })), hom, soNgay),
        luc: new Date().toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' }) };
    } finally { await pg.end(); }
  } catch (e) { return { ok: false, loi: `không đọc được sổ chi AI (ai_luot, DB spy): ${String((e as Error)?.message || e).slice(0, 200)}` }; }
});
