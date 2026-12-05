// HÀNG ĐỢI MÁY SINH KỂ CHUYỆN (anh 29/10/2026 "sinh cho hợp lý về tài nguyên và hiệu quả") — 0đ, chỉ đọc kho. In JSON các phim nên sinh bản kể chuyện kế tiếp, điểm cao trước.
// Nguồn phim = danh sách cầu app gốc (xv_khoa_ngoai ethopex_200_phim) + mọi phim có camp nhà (etp.phim) — cần link trang phim để máy viết kịch bản từ tóm tắt thật.
// ĐIỂM (một chỗ, đổi ở đây) — anh 29/10/2026 "sx loại video KT cho các phim chưa có nhưng đang lên camp live triệt để": hai bậc đầu đứng trên mọi bậc cũ:
//   phim có camp ĐANG CHẠY mà CHƯA có creative kể chuyện nào             → 2000 + lãi
//   (phim đã có creative kể chuyện dùng được → hạ về bậc cũ, không chen trước phim chưa có)
//   phim đang LÃI 14 ngày trên camp nhà       → 1000 + lãi   (đã có khách, thêm góc kể chuyện $0 để mở rộng)
//   phim CHƯA có camp nhà (cầu app gốc cao)    → 500 − thứ hạng trong danh sách cầu
//   phim đang lỗ                               → 100 + lãi (âm) — xếp cuối, vẫn có thể cứu bằng góc mới
// LOẠI KHỎI HÀNG: đã có bản thư viện CHƯA chạy / đang sinh (không chất đống bản chưa ai dùng) · bản kể chuyện của phim đã THUA ≥ 2 mà chưa thắng lần nào
//   · poster bị loại ở quy trình phim mới (gợi dục / máu — ethopex_phim_moi_tt poster_loai) · đã sinh trong 3 ngày qua cho phim đó.
//   cd /opt/earns-marketing-os-v2 && set -a; . ./.env.production; set +a; cd apps/xuong-video && \
//     NODE_OPTIONS=--conditions=react-server ../../node_modules/.bin/tsx scripts/ethopex/hang-ke-chuyen.mts [--so=10]
import { sql } from 'drizzle-orm';
import { getDb } from '@mos2/db';

const so = Number(process.argv.find((a) => a.startsWith('--so='))?.slice(5) ?? 10);
const db = getDb()!;
const q = async <T,>(s: ReturnType<typeof sql>) => (await db.execute(s)) as unknown as T[];
const dsCau = ((await q<{ gia_tri: { id: string; ten: string; url: string; nguon: string; locale: string }[] }>(sql`SELECT gia_tri FROM xv_khoa_ngoai WHERE ten = 'ethopex_200_phim'`))[0]?.gia_tri ?? []);
// + MỌI phim đang có camp nhà có link trang phim (etp.phim) — danh sách cầu chỉ là phim mới, thiếu phim đang lãi nhất (Number One, Nobody lần chạy đầu 29/10)
const dsNha = await q<{ id: string; ten: string; url: string; nguon: string; locale: string }>(sql`SELECT p.content_id::text id, p.ten, p.url, p.nguon, p.locale FROM etp.phim p
  WHERE coalesce(p.url, '') <> '' AND EXISTS (SELECT 1 FROM etp.camp c WHERE c.content_id = p.content_id)`);
// PHIM NHẬN TỰ ĐỘNG (anh 02/11/2026 "nhận phim thì nếu là Tự động thì hệ thống sẽ phải tự lên camp luôn"): phim người ở chế độ Tự động đang giữ, đã soát 18+,
// chờ máy sinh (view etp.phim_nhan_td buoc cho_sinh / loi_sinh) → BẬC 4000, đứng trên mọi bậc; link / tên lấy từ thư viện phim (etp.thu_vien_phim)
const dsNhan = await q<{ id: string; ten: string; url: string; nguon: string; locale: string }>(sql`SELECT t.content_id::text id, coalesce(v.ten, '') ten, coalesce(v.url, '') url,
    split_part(split_part(coalesce(v.url, ''), '//', 2), '/', 1) nguon, coalesce(v.locale, 'en') locale
  FROM etp.phim_nhan_td t LEFT JOIN etp.thu_vien_phim v USING (content_id) WHERE t.tu_dong AND t.buoc IN ('cho_sinh', 'loi_sinh')`).catch(() => []);
// DÒNG PHIM KT (anh 03/11/2026, etp.on.tc tab Dòng phim — chọn loại nội dung KT): dòng đang ở bước Tải + chấm → BẬC 5000, trên mọi bậc, không cần camp nhà trước
const dsDong = await q<{ id: string; ten: string; url: string; nguon: string; locale: string; tu: string }>(sql`SELECT d.content_id::text id, coalesce(v.ten, d.ten, '') ten, coalesce(v.url, '') url,
    split_part(split_part(coalesce(v.url, ''), '//', 2), '/', 1) nguon, coalesce(v.locale, 'en') locale,
    to_char(b.bat_dau at time zone 'Asia/Ho_Chi_Minh', 'YYYY-MM-DD HH24:MI') tu
  FROM etp.dong_phim d JOIN etp.dong_buoc b ON b.dong_id = d.id AND b.buoc = 'creative' AND b.trang_thai = 'dang' LEFT JOIN etp.thu_vien_phim v USING (content_id)
  WHERE d.trang_thai = 'chay' AND d.loai = 'KT' AND d.creative_id IS NULL`)   // dòng đã có creative (✅ duyệt tay rồi FIX) → không sinh lại (07/11/2026).catch(() => []);
const dong = new Set(dsDong.map((p) => p.id));
const dongTu = new Map(dsDong.map((p) => [p.id, p.tu]));   // lúc bước creative của dòng bắt đầu (giờ VN, cùng dạng gio() của máy sinh) — máy sinh bỏ qua mục sổ bỏ cũ hơn mốc này
dsNhan.unshift(...dsDong.filter((p) => !dsNhan.some((x) => x.id === p.id)));
const nhan = new Set(dsNhan.map((p) => p.id));
const daCo = new Set([...dsNhan, ...dsCau].map((p) => p.id));
// PHIM MỚI CẮT $0 TRƯỚC (anh 03/11/2026: "dừng lại … Từ giờ ưu tiên cắt từ phim trước cho rẻ $0"): máy sinh KT (tốn tiền AI) KHÔNG làm cho phim chưa có camp nhà
// (danh sách cầu + phim Nhà nhận) — phim mới đi dây chuyền cắt cảnh phim (phim-moi.py). KT chỉ còn cho phim đã có camp (đang chạy / đang lãi; camp thay thế bỏ 09/11/2026).
const ds = [...dsNhan, ...dsCau.filter((p) => !nhan.has(p.id)), ...dsNha.filter((p) => !daCo.has(p.id))];
const tt = ((await q<{ gia_tri: Record<string, { tt: string }> }>(sql`SELECT gia_tri FROM xv_khoa_ngoai WHERE ten = 'ethopex_phim_moi_tt'`))[0]?.gia_tri ?? {});
const so14 = new Map((await q<{ content_id: number; chi: number; thu: number }>(sql`SELECT c.content_id, coalesce(sum(n.chi), 0)::float chi, coalesce(sum(n.thu), 0)::float thu
  FROM etp.camp c JOIN etp.so_ngay n USING (camp_id) WHERE n.ngay >= current_date - 14 AND c.content_id IS NOT NULL GROUP BY 1`)).map((r) => [Number(r.content_id), r]));
// bản kể chuyện của phim: thắng / thua theo cùng định nghĩa tab Thư viện (chi 14 ngày ≥ $5, ROI ≥ 0 / < 0)
const kc = new Map((await q<{ content_id: number; thang: number; thua: number }>(sql`WITH s AS (SELECT etp.creative_cua(c.creative_id, c.ten) cr, sum(n.chi) chi, sum(n.thu) thu
    FROM etp.camp c JOIN etp.so_ngay n USING (camp_id) WHERE n.ngay >= current_date - 14 GROUP BY 1)
  SELECT cr.content_id, count(*) FILTER (WHERE s.chi >= 5 AND s.thu >= s.chi)::int thang, count(*) FILTER (WHERE s.chi >= 5 AND s.thu < s.chi)::int thua
  FROM etp.creative cr JOIN s ON s.cr = cr.creative_id WHERE cr.dang = 'kể chuyện' GROUP BY 1`)).map((r) => [Number(r.content_id), r]));
// 'loi_may' = máy sinh hỏng vì lỗi MÁY (br / mạng), không phải phim hỏng → không chặn 3 ngày (29/10/2026: br chưa gắn profile làm bỏ oan 2 phim)
// dòng phim KT (anh chọn chạy): dòng 'loai' (máy bỏ sau 3 lần hỏng) KHÔNG chặn 3 ngày — chỉ chặn khi đang có bản sinh / sẵn sàng (04/11/2026 dòng #5 chờ mù 4 giờ)
// chỉ bản KỂ CHUYỆN đang chờ mới chặn dòng KT — 28/11/2026 dòng 7122 (166743) + 7127 (88231) đứng 9 giờ vì thư viện còn bản ảnh tĩnh / ảnh động 'san_sang' của cùng phim
const choDong = new Set((await q<{ content_id: number }>(sql`SELECT DISTINCT content_id FROM etp.thu_vien WHERE trang_thai IN ('dang_sinh', 'san_sang') AND creative_id IS NULL AND dang = 'kể chuyện'`)).map((r) => Number(r.content_id)));
const cho = new Set((await q<{ content_id: number }>(sql`SELECT DISTINCT content_id FROM etp.thu_vien WHERE (trang_thai IN ('dang_sinh', 'san_sang') AND creative_id IS NULL) OR (tao > now() - interval '3 days' AND trang_thai <> 'loi_may')`)).map((r) => Number(r.content_id)));
// CỔNG 18+ CỦA PHIM (kiem-phim-18.py — nhan-ban chặn lên camp theo đúng sổ này): phim trong danh sách cấm / soát hình không đạt / chưa từng soát mà chưa có camp
// thì KHÔNG sinh KT (29/10/2026: máy sinh làm KT cho phim 164995 đã cấm "mặt dính máu" → creative #61967 chấm sạch mà không lên được camp, phí cả lượt)
const cam18 = ((await q<{ gia_tri: Record<string, { ly_do?: string }> }>(sql`SELECT gia_tri FROM xv_khoa_ngoai WHERE ten = 'ethopex_phim_cam'`))[0]?.gia_tri ?? {});
const soat18 = ((await q<{ gia_tri: Record<string, { ok?: boolean; ghi?: string }> }>(sql`SELECT gia_tri FROM xv_khoa_ngoai WHERE ten = 'ethopex_soat_18'`))[0]?.gia_tri ?? {});
const coCamp = new Set((await q<{ content_id: number }>(sql`SELECT DISTINCT content_id FROM etp.camp WHERE content_id IS NOT NULL`)).map((r) => Number(r.content_id)));
const chan18 = (id: number) => cam18[id] ? `cấm 18+ (${cam18[id].ly_do ?? '?'})` : soat18[id] && !soat18[id].ok ? `soát hình 18+ không đạt (${soat18[id].ghi ?? '?'})` : !soat18[id] && !coCamp.has(id) ? 'chưa soát hình 18+' : null;
// CHỈ PHIM ÂU-MỸ (anh 29/10 + 28/11/2026 "Sao lại chọn phim châu Á ? Cấm hoàn toàn cơ mà ?"): etp.phim.nhom_goc phải là 'au_my' — chưa chấm cũng chặn (01:37 27/11 máy KT dựng phim 166081 nhóm trung vì hàng đợi không lọc)
const nhomGoc = new Map((await q<{ content_id: number; nhom_goc: string }>(sql`SELECT content_id, coalesce(nhom_goc, '') nhom_goc FROM etp.phim`)).map((r) => [Number(r.content_id), r.nhom_goc]));
const live = new Set((await q<{ content_id: number }>(sql`SELECT DISTINCT content_id FROM etp.camp WHERE trang_thai = 'ACTIVE' AND content_id IS NOT NULL`)).map((r) => Number(r.content_id)));
const coKt = new Set((await q<{ content_id: number }>(sql`SELECT DISTINCT content_id FROM etp.creative WHERE dang = 'kể chuyện' AND tu_choi IS NULL AND content_id IS NOT NULL`)).map((r) => Number(r.content_id)));
const hang = ds.map((p, i) => {
  const id = Number(p.id), s = so14.get(id), k = kc.get(id), lai = s ? s.thu - s.chi : 0;
  const bo = chan18(id) ?? (!['au_my', 'da_mau'].includes(nhomGoc.get(id) ?? '') ? `phim ngoài Âu-Mỹ (nhóm gốc '${nhomGoc.get(id) || 'chưa chấm'}')` : (dong.has(p.id) ? choDong.has(id) : cho.has(id)) ? 'đã có bản chờ chạy / vừa sinh' : tt[p.id]?.tt === 'poster_loai' ? 'poster bị loại (soát phim mới)' : k && k.thua >= 2 && !k.thang ? `kể chuyện đã thua ${k.thua} lần, chưa thắng` : !p.url ? 'thiếu link trang phim' : /\.(jpe?g|png|webp|gif)(@|\?|$)/i.test(p.url) ? 'link phim là tệp ảnh, không phải trang phim (không có tập để đọc)' : null);
  const diem = dong.has(p.id) ? 5000 : nhan.has(p.id) ? 4000 : !coKt.has(id) && live.has(id) ? 2000 + lai : !s ? 500 - Math.min(i, 399) : lai > 0 ? 1000 + lai : 100 + lai;
  return { content_id: id, ten: p.ten, url: p.url, nguon: p.nguon, lang: p.locale?.startsWith('es') ? 'es' : 'en', nhom_goc: nhomGoc.get(id) ?? '', dong_tu: dongTu.get(p.id) ?? null, diem: Math.round(diem * 100) / 100, lai14: Math.round(lai * 100) / 100, chi14: Math.round((s?.chi ?? 0) * 100) / 100, kc: k ?? null, bo };
}).filter((x) => !x.bo && (coCamp.has(x.content_id) || dong.has(String(x.content_id)))).sort((a, b) => b.diem - a.diem).slice(0, so);   // phim chưa có camp nhà → cắt $0, không sinh KT (anh 03/11/2026)
console.log(JSON.stringify(hang));
process.exit(0);
