// tra-repo-ok: học cách làm của NousResearch/autonovel (luật chống khuôn sáo, hội đồng người đọc, đấu Elo, biên tập đối kháng) + google-deepmind/dramatron (viết theo tầng logline → nhịp), viết lại cho kịch bản phim ngắn của studio
/** Ý TƯỞNG ĐẤU LOẠI trước khi viết kịch bản (anh 03/12/2026: "cốt truyện nhảm nhí quá — có git nổi tiếng hỗ trợ AI viết truyện bớt sàm"):
 *  1. sinhYTuong: 6 hướng cốt truyện KHÁC HẲN nhau (khác trục: ai là trung tâm, sức mạnh / biến cố trả giá gì, giọng phim), cấm danh sách khuôn sáo của thể loại.
 *  2. dauLoai: hội đồng 4 vai người đọc, mỗi vai so TỪNG CẶP → điểm Elo; thắng = ý ít dễ đoán nhất mà vẫn chạm cảm xúc, kể được bằng hình (xem không tiếng).
 *  3. Ý thắng thành phần "Ý TƯỞNG ĐÃ CHỌN" của brief → vietVaCham viết + tự chấm như cũ.
 *  4. bienTapDoiKhang: tìm nhịp dễ đoán / khuôn sáo / thừa trong bản viết → viết lại đúng chỗ đó. */
import { z } from 'zod/v4';
import { sinhJson } from './claude';

type Tk = { in: number; out: number; vnd?: number };
const cong = (ds: (Tk | undefined)[]): Tk => ds.reduce<Tk>((a, t) => ({ in: a.in + (t?.in ?? 0), out: a.out + (t?.out ?? 0), ...(a.vnd != null || t?.vnd != null ? { vnd: (a.vnd ?? 0) + (t?.vnd ?? 0) } : {}) }), { in: 0, out: 0 });

/** KHUÔN SÁO theo thể loại (như slop-forensics: thứ mô hình hay lặp) — cấm khi sinh ý, soi lại khi biên tập */
export const KHUON_SAO: Record<string, string[]> = {
  chung: ['nhân vật chính "nhận ra bài học" bằng lời ở cuối', 'giấc mơ / ảo ảnh hoá ra là thật (hoặc là mơ) để giải quyết mọi thứ', 'người thân đã mất hiện về nói câu an ủi', 'kết bằng cảnh bình minh / ánh sáng tràn ngập tượng trưng hy vọng', 'kẻ xấu bỗng hối hận không lý do', 'giải quyết bằng phép màu không phải trả giá', 'nhân vật nói thẳng cảm xúc của mình ("tôi buồn", "con sưởi được họ rồi")'],
  sieu_anh_hung: ['sức mạnh thức tỉnh đúng lúc tuyệt vọng nhất', 'bay vút lên trời rồi lượn qua thành phố', 'phóng chiêu / phóng lửa / tia sáng từ tay', 'đáp đất một gối (superhero landing)', 'đứng trên mái nhà / tháp nhìn xuống thành phố', 'cứu đám đông vô danh rồi được tung hô', 'trang phục / áo choàng bay trong gió'],
  tinh_cam: ['gặp lại tình cờ dưới mưa', 'chạy đuổi theo ở sân bay / nhà ga', 'hiểu lầm được giải bằng một lá thư', 'nụ hôn kết phim'],
  kinh_di: ['ma hiện trong gương', 'đèn chập chờn rồi tắt', 'hoá ra nhân vật đã chết từ đầu', 'búp bê / trẻ con hát đồng dao'],
  hai: ['trượt vỏ chuối', 'nhầm người do giống nhau', 'kết bằng mọi người cùng cười'],
};
export function theLoaiCua(chu: string): string[] { const t = chu.toLowerCase(), r = ['chung'];
  if (/siêu anh hùng|super ?hero|sức mạnh|phép|bay/.test(t)) r.push('sieu_anh_hung'); if (/tình|yêu|romance/.test(t)) r.push('tinh_cam'); if (/kinh dị|ma |horror|rùng rợn/.test(t)) r.push('kinh_di'); if (/hài|comedy|vui nhộn/.test(t)) r.push('hai');
  return r; }

const YT = z.object({ ten: z.string(), logline: z.string().describe('1 câu: ai muốn gì, cản trở gì, cái giá'), nut: z.string().describe('điều KHÔNG ai đoán trước — cú xoay / góc nhìn mới'), hinh: z.string().describe('3–5 nhịp kể bằng HÌNH, không cần lời, người xem vẫn hiểu'), cam: z.string().describe('cảm xúc đọng lại cuối phim'), truc: z.string().describe('khác các ý kia ở trục nào') });
export type YTuong = z.infer<typeof YT>;

/** 6 hướng cốt truyện khác hẳn nhau, tránh khuôn sáo */
/** SỔ Ý ĐÃ DÙNG (anh 03/12/2026 "viết tiếp 100 tập có đảm bảo chất lượng không"): lõi + nút + cơ chế của các tập trước cùng phim — viết tập mới cấm lặp lại,
 *  hội đồng trừ điểm ý giống tập cũ. Không có sổ này thì sau vài tập mọi ý quy về một khuôn (6 ý đầu tiên đã cùng một khuôn "phép màu đổi bằng hy sinh"). */
export type YDaDung = { tap: number; ten: string; logline: string; nut?: string };
const taDaDung = (ds: YDaDung[]) => ds.map((d) => `Tập ${d.tap} «${d.ten}»: ${d.logline}${d.nut ? ` | nút: ${d.nut}` : ''}`).join('\n');
export async function sinhYTuong(o: { brief: string; boiCanh: string; thoiLuongS: number; model?: string; n?: number; daDung?: YDaDung[] }) {
  const ks = theLoaiCua(o.brief).flatMap((k) => KHUON_SAO[k] ?? []);
  return sinhJson({ schema: z.object({ y: z.array(YT) }), max_tokens: 7000, ten: 'y-tuong-dau', model: o.model,
    system: `Bạn là biên kịch phim ngắn đoạt giải, ghét sự tầm thường. Đưa ra ${o.n ?? 6} hướng cốt truyện KHÁC HẲN NHAU cho một phim ${o.thoiLuongS} giây — mỗi hướng khác ở ÍT NHẤT MỘT TRỤC LỚN: ai là trung tâm (có thể không phải nhân vật chính quen thuộc), biến cố / sức mạnh phải TRẢ GIÁ gì, đổi thể loại pha trộn, đổi thời điểm kể (bắt đầu từ kết), giọng phim (lặng, hài đen, ngụ ngôn...).
Phim ngắn kể bằng HÌNH: mỗi ý phải hiểu được khi tắt tiếng. Cụ thể, có hình ảnh, có cái giá thật. TUYỆT ĐỐI KHÔNG dùng các khuôn sáo sau (kể cả biến thể):\n- ${ks.join('\n- ')}${o.daDung?.length ? `\n\nCÁC TẬP TRƯỚC CỦA PHIM ĐÃ DÙNG những lõi dưới đây — KHÔNG lặp lại lõi, cơ chế sức mạnh, kiểu cái giá hay kiểu kết của chúng; tập mới phải mở một hướng chưa đi:\n${taDaDung(o.daDung)}` : ''}\nĐừng để cả ${o.n ?? 6} ý cùng một khuôn (vd cùng 'phép màu đổi bằng hy sinh'): mỗi ý một cơ chế kịch tính khác.`,
    user: `Đề bài:\n${o.brief}\n\nNhân vật / bối cảnh có sẵn của phim (dùng được, không bắt buộc hết):\n${o.boiCanh}`,
    kiem: (d) => (d.y.length < 4 ? 'quá ít ý tưởng' : null) });
}

const VAI = [
  ['nguoi_xem_mang', 'Người lướt mạng 20 tuổi, xem tắt tiếng trên điện thoại: chỉ giữ lại thứ mà 2 giây đầu đã tò mò và hình tự kể được.'],
  ['nha_phe_binh', 'Nhà phê bình điện ảnh: ghét khuôn sáo, thưởng cho ý tưởng chưa ai làm mà vẫn đúng với chất liệu gốc.'],
  ['giao_su_ke_chuyen', 'Giáo sư dạy kể chuyện: cấu trúc, nhân quả, cái giá, nhân vật có lựa chọn chủ động không.'],
  ['nguoi_me', 'Một người mẹ xem cùng con: có chạm cảm xúc thật không, có đọng lại gì sau khi tắt không.'],
] as const;

/** hội đồng người đọc so TỪNG CẶP → Elo (K = 32, khởi điểm 1000) */
export async function dauLoai(ds: YTuong[], o: { model?: string; daDung?: YDaDung[] } = {}) {
  const cap: [number, number][] = []; for (let i = 0; i < ds.length; i++) for (let j = i + 1; j < ds.length; j++) cap.push([i, j]);
  const ta = ds.map((y, i) => `#${i} «${y.ten}» — ${y.logline} | Nút: ${y.nut} | Hình: ${y.hinh} | Đọng lại: ${y.cam}`).join('\n');
  const kq = await Promise.all(VAI.map(([ma, vai]) => sinhJson({ schema: z.object({ thang: z.array(z.object({ a: z.number(), b: z.number(), chon: z.number(), vi_sao: z.string() })) }), max_tokens: 4000, ten: `dau-loai-${ma}`, model: o.model,
    system: `Bạn là ${vai} So từng cặp ý tưởng phim ngắn, chọn ý BẠN muốn xem hơn.${o.daDung?.length ? ` Phim đã có các tập trước (dưới đây) — ý nào GIỐNG lõi / cơ chế / kiểu kết của tập cũ thì THUA, vì khán giả đã xem rồi:\n${taDaDung(o.daDung)}\n` : ''} Trả đúng ${cap.length} cặp theo danh sách, "chon" là số # thắng, "vi_sao" một câu.`,
    user: `Các ý tưởng:\n${ta}\n\nCác cặp: ${cap.map(([a, b]) => `(${a}, ${b})`).join(' ')}` })));
  const elo = ds.map(() => 1000), tk: (Tk | undefined)[] = [], ly: string[] = [];
  for (const [k, r] of kq.entries()) { if (!r.ok) continue; tk.push(r.tokens as Tk);
    for (const t of r.data.thang) { const [a, b] = [t.a, t.b]; if (!(a in elo) || !(b in elo) || (t.chon !== a && t.chon !== b)) continue;
      const ea = 1 / (1 + 10 ** ((elo[b]! - elo[a]!) / 400)), sa = t.chon === a ? 1 : 0; elo[a] = elo[a]! + 32 * (sa - ea); elo[b] = elo[b]! + 32 * ((1 - sa) - (1 - ea));
      if (ly.length < 12) ly.push(`${VAI[k]![0]}: #${t.chon} thắng (${t.vi_sao})`); } }
  const xep = ds.map((y, i) => ({ i, y, elo: Math.round(elo[i]!) })).sort((p, q) => q.elo - p.elo);
  return { xep, ly, tokens: cong(tk), soVai: kq.filter((r) => r.ok).length };
}

/** biên tập đối kháng: tìm nhịp dễ đoán / khuôn sáo / thừa → viết lại đúng chỗ đó, giữ khuôn dạng kịch bản */
export async function bienTapDoiKhang(o: { kichBan: string; brief: string; model?: string }) {
  const ks = theLoaiCua(o.brief).flatMap((k) => KHUON_SAO[k] ?? []);
  return sinhJson({ schema: z.object({ cat: z.array(z.object({ doan: z.string(), vi_sao: z.string() })), kich_ban: z.string() }), max_tokens: 12000, ten: 'bien-tap-doi-khang', model: o.model,
    system: `Bạn là biên tập viên khó tính nhất xưởng phim. Đọc kịch bản phim ngắn, liệt kê mọi nhịp DỄ ĐOÁN, KHUÔN SÁO, THỪA, hoặc nhân vật NÓI THẲNG cảm xúc thay vì diễn bằng hình. Rồi viết lại kịch bản: thay đúng các chỗ đó bằng hành động cụ thể, bất ngờ mà hợp lý; GIỮ NGUYÊN khuôn dạng, độ dài, nhân vật và ý tưởng chính. Soi kỹ các khuôn sáo: ${ks.join('; ')}.`,
    user: o.kichBan });
}
