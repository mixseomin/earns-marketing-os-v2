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

const YT = z.object({ ten: z.string(), logline: z.string().describe('1 câu: ai muốn gì, điều gì cản trở, cái gì đổi khác sau phim'), nut: z.string().describe('điều KHÔNG ai đoán trước — cú xoay / góc nhìn mới'), hinh: z.string().describe('3–5 nhịp kể bằng HÌNH, không cần lời, người xem vẫn hiểu'), cam: z.string().describe('cảm xúc đọng lại cuối phim'), truc: z.string().describe('khác các ý kia ở trục nào') });
export type YTuong = z.infer<typeof YT>;

/** 6 hướng cốt truyện khác hẳn nhau, tránh khuôn sáo */
/** SỔ Ý ĐÃ DÙNG (anh 03/12/2026 "viết tiếp 100 tập có đảm bảo chất lượng không"): lõi + nút + cơ chế của các tập trước cùng phim — viết tập mới cấm lặp lại,
 *  hội đồng trừ điểm ý giống tập cũ. Không có sổ này thì sau vài tập mọi ý quy về một khuôn (6 ý đầu tiên đã cùng một khuôn "phép màu đổi bằng hy sinh"). */
export type YDaDung = { tap: number; ten: string; logline: string; nut?: string };
const taDaDung = (ds: YDaDung[]) => ds.map((d) => `Tập ${d.tap} «${d.ten}»: ${d.logline}${d.nut ? ` | nút: ${d.nut}` : ''}`).join('\n');
export async function sinhYTuong(o: { brief: string; boiCanh: string; thoiLuongS: number; model?: string; n?: number; daDung?: YDaDung[]; khuonMoi?: string[]; so?: string }) {
  const ks = [...theLoaiCua(o.brief).flatMap((k) => KHUON_SAO[k] ?? []), ...(o.khuonMoi ?? [])];
  return sinhJson({ schema: z.object({ y: z.array(YT) }), max_tokens: 7000, ten: 'y-tuong-dau', model: o.model,
    system: `Bạn là biên kịch phim ngắn đoạt giải, ghét sự tầm thường. Đưa ra ${o.n ?? 6} hướng cốt truyện KHÁC HẲN NHAU cho một phim ${o.thoiLuongS} giây — mỗi hướng khác ở ÍT NHẤT MỘT TRỤC LỚN: ai là trung tâm (có thể không phải nhân vật chính quen thuộc), động cơ kịch (đánh đổi, hiểu lầm, đuổi bắt, bí mật, đối đầu, hài, lựa chọn đạo đức...) — KHÔNG để mọi ý cùng khuôn 'sức mạnh đổi bằng cái giá', tối đa MỘT ý dùng khuôn đánh đổi, đổi thể loại pha trộn, đổi thời điểm kể (bắt đầu từ kết), giọng phim (lặng, hài đen, ngụ ngôn...).
Phim ngắn kể bằng HÌNH: mỗi ý phải hiểu được khi tắt tiếng. Cụ thể, có hình ảnh, có xung đột thật. TUYỆT ĐỐI KHÔNG dùng các khuôn sáo sau (kể cả biến thể):\n- ${ks.join('\n- ')}${o.daDung?.length ? `\n\nCÁC TẬP TRƯỚC CỦA PHIM ĐÃ DÙNG những lõi dưới đây — KHÔNG lặp lại lõi, cơ chế sức mạnh, kiểu cái giá hay kiểu kết của chúng; tập mới phải mở một hướng chưa đi:\n${taDaDung(o.daDung)}` : ''}\nĐừng để cả ${o.n ?? 6} ý cùng một khuôn (vd cùng 'phép màu đổi bằng hy sinh'): mỗi ý một cơ chế kịch tính khác.`,
    user: `Đề bài:\n${o.brief}\n\nNhân vật / bối cảnh có sẵn của phim (dùng được, không bắt buộc hết):\n${o.boiCanh}${o.so ? `\n\n${o.so}` : ''}`,
    kiem: (d) => (d.y.length < 4 ? 'quá ít ý tưởng' : null) });
}

const VAI = [
  ['nguoi_xem_mang', 'Người lướt mạng 20 tuổi, xem tắt tiếng trên điện thoại: chỉ giữ lại thứ mà 2 giây đầu đã tò mò và hình tự kể được.'],
  ['nha_phe_binh', 'Nhà phê bình điện ảnh: ghét khuôn sáo, thưởng cho ý tưởng chưa ai làm mà vẫn đúng với chất liệu gốc.'],
  ['giao_su_ke_chuyen', 'Giáo sư dạy kể chuyện: cấu trúc, nhân quả, cái giá, nhân vật có lựa chọn chủ động không.'],
  ['nguoi_me', 'Một người mẹ xem cùng con: có chạm cảm xúc thật không, có đọng lại gì sau khi tắt không.'],
] as const;

/** hội đồng người đọc so TỪNG CẶP → Elo (K = 32, khởi điểm 1000) */
export async function dauLoai(ds: YTuong[], o: { model?: string; daDung?: YDaDung[]; khuonMoi?: string[] } = {}) {
  const cap: [number, number][] = []; for (let i = 0; i < ds.length; i++) for (let j = i + 1; j < ds.length; j++) cap.push([i, j]);
  const ta = ds.map((y, i) => `#${i} «${y.ten}» — ${y.logline} | Nút: ${y.nut} | Hình: ${y.hinh} | Đọng lại: ${y.cam}`).join('\n');
  const kq = await Promise.all(VAI.map(([ma, vai]) => sinhJson({ schema: z.object({ thang: z.array(z.object({ a: z.number(), b: z.number(), chon: z.number(), vi_sao: z.string() })) }), max_tokens: 4000, ten: `dau-loai-${ma}`, model: o.model,
    system: `Bạn là ${vai} So từng cặp ý tưởng phim ngắn, chọn ý BẠN muốn xem hơn.${o.daDung?.length ? ` Phim đã có các tập trước (dưới đây) — ý nào GIỐNG lõi / cơ chế / kiểu kết của tập cũ thì THUA, vì khán giả đã xem rồi:\n${taDaDung(o.daDung)}\n` : ''}${o.khuonMoi?.length ? ` Bộ phim đã DÙNG MÒN các mô-típ sau — ý nào dựa trên chúng (kể cả đổi chữ) thì THUA:\n- ${o.khuonMoi.join('\n- ')}\n` : ''} Trả đúng ${cap.length} cặp theo danh sách, "chon" là số # thắng, "vi_sao" một câu.`,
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
export async function bienTapDoiKhang(o: { kichBan: string; brief: string; model?: string; khuonMoi?: string[] }) {
  const ks = [...theLoaiCua(o.brief).flatMap((k) => KHUON_SAO[k] ?? []), ...(o.khuonMoi ?? [])];
  return sinhJson({ schema: z.object({ cat: z.array(z.object({ doan: z.string(), vi_sao: z.string() })), kich_ban: z.string() }), max_tokens: 12000, ten: 'bien-tap-doi-khang', model: o.model,
    system: `Bạn là biên tập viên khó tính nhất xưởng phim. Đọc kịch bản phim ngắn, liệt kê mọi nhịp DỄ ĐOÁN, KHUÔN SÁO, THỪA, hoặc nhân vật NÓI THẲNG cảm xúc thay vì diễn bằng hình. Rồi viết lại kịch bản: thay đúng các chỗ đó bằng hành động cụ thể, bất ngờ mà hợp lý; GIỮ NGUYÊN khuôn dạng, độ dài, nhân vật và ý tưởng chính. Soi kỹ các khuôn sáo: ${ks.join('; ')}.`,
    user: o.kichBan });
}

/** SỔ CỦA TẬP (khuôn autonovel gen_canon + foreshadowing ledger + slop-forensics): đọc kịch bản vừa viết → sự thật đã chốt, chi tiết gài (mở / đã trả), mô-típ đã dùng.
 *  Lưu ở xv_tap.cham_kich_ban.tuyen.so; tập sau đọc gộp của mọi tập trước. */
export const SoTapSchema = z.object({ su_that: z.array(z.string()).describe('sự thật đã chốt sau tập này: ai còn / mất gì, biết gì, đồ vật ở đâu, quan hệ — mỗi dòng một sự thật ngắn'),
  gai_mo: z.array(z.string()).describe('chi tiết GÀI SẴN chưa trả lời (bí ẩn, lời hứa, vật lạ) — tập sau có thể trả'), gai_tra: z.array(z.string()).describe('chi tiết gài của tập TRƯỚC mà tập này đã trả (chép đúng câu cũ)'),
  mo_tip: z.array(z.string()).describe('3–6 mô-típ / cơ chế kể chuyện tập này dùng, viết khái quát (vd "phép màu đổi bằng mất ký ức", "kết bằng cử chỉ được truyền lại")') });
export type SoTap = z.infer<typeof SoTapSchema>;
export async function ghiSoTap(o: { kichBan: string; soCu?: string; model?: string }) {
  return sinhJson({ schema: SoTapSchema, max_tokens: 2500, ten: 'so-tap', model: o.model,
    system: 'Bạn là thư ký kịch bản (script supervisor) của một bộ phim nhiều tập. Đọc kịch bản tập mới, ghi sổ ngắn gọn bằng tiếng Việt.',
    user: `${o.soCu ? `Sổ các tập trước (để biết chi tiết gài nào đã có):\n${o.soCu}\n\n` : ''}Kịch bản tập mới:\n${o.kichBan}` });
}
/** gộp sổ các tập trước → khối chữ đưa cho người viết + khuôn sáo tự lớn (mô-típ lặp ≥ 3 tập) */
export function gopSo(ds: { tap: number; so: SoTap | null }[]): { chu: string; khuonMoi: string[] } {
  const co = ds.filter((d) => d.so), daTra = new Set(co.flatMap((d) => d.so!.gai_tra.map((x) => x.trim().toLowerCase())));
  const suThat = co.flatMap((d) => d.so!.su_that.map((x) => `(tập ${d.tap}) ${x}`)).slice(-60);
  const gai = co.flatMap((d) => d.so!.gai_mo.filter((x) => !daTra.has(x.trim().toLowerCase())).map((x) => `(tập ${d.tap}) ${x}`)).slice(-15);
  const dem = new Map<string, number>(); for (const d of co) for (const m of new Set(d.so!.mo_tip.map((x) => x.trim().toLowerCase()))) dem.set(m, (dem.get(m) ?? 0) + 1);
  const khuonMoi = [...dem.entries()].filter(([, n]) => n >= 3).map(([m, n]) => `${m} (bộ phim đã dùng ${n} lần)`);
  const chu = !co.length ? '' : `SỔ SỰ THẬT CỦA BỘ PHIM — tập mới KHÔNG được nói ngược:\n- ${suThat.join('\n- ')}${gai.length ? `\n\nCHI TIẾT ĐÃ GÀI CHƯA TRẢ — nên trả hoặc đẩy tiếp ít nhất một:\n- ${gai.join('\n- ')}` : ''}`;
  return { chu, khuonMoi };
}
/** RÀ CẢ BỘ (autonovel review.py: nhà phê bình + giáo sư văn): đọc tóm tắt + sổ mọi tập → tập nào nhạt, tập nào lặp, chỗ nào mâu thuẫn. Chỉ BÁO, không tự viết lại tập cũ. */
export async function raCaBo(o: { ds: { tap: number; ten: string; tom: string }[]; model?: string }) {
  return sinhJson({ schema: z.object({ tap_yeu: z.array(z.object({ tap: z.number(), vi_sao: z.string(), sua: z.string() })), lap: z.array(z.string()), mau_thuan: z.array(z.string()), nhan_xet: z.string() }), max_tokens: 4000, ten: 'ra-ca-bo', model: o.model,
    system: 'Bạn đóng HAI vai: nhà phê bình điện ảnh khó tính và giáo sư dạy viết truyện. Đọc toàn bộ các tập của một bộ phim ngắn nhiều tập, chỉ ra: tập nào nhạt / dễ đoán (kèm cách sửa), mô-típ lặp lại giữa các tập, chỗ mâu thuẫn giữa các tập. Thẳng thắn, cụ thể theo số tập.',
    user: o.ds.map((d) => `TẬP ${d.tap} «${d.ten}»: ${d.tom}`).join('\n\n') });
}

/** GOM MÔ-TÍP THEO NGHĨA (khuôn sáo tự lớn): mô-típ ghi tự do mỗi tập một kiểu chữ ("mượn bóng", "mất bóng", "vệt bóng") — đếm khớp nguyên văn không bao giờ đủ 3
 *  (tập 3–5 phim 8660 cùng mô-típ bóng + "phép đổi bằng giá" mà máy không bắt). Một lượt rẻ gom theo NGHĨA, đếm số TẬP mỗi cụm; ≥ 3 tập (hoặc ≥ nửa số tập khi ít tập) → cấm. */
export async function gomMoTip(ds: { tap: number; mo_tip: string[] }[], o: { model?: string } = {}) {
  const co = ds.filter((d) => d.mo_tip.length); if (co.length < 2) return { ok: true as const, khuon: [] as string[], cum: [] as { ten: string; tap: number[] }[] };
  const r = await sinhJson({ schema: z.object({ cum: z.array(z.object({ ten: z.string().describe('tên khái quát của mô-típ / cơ chế, vd "phép màu đổi bằng mất đi một phần cơ thể / bóng"'), tap: z.array(z.number()) })) }), max_tokens: 2500, ten: 'gom-mo-tip', model: o.model ?? 'claude-sonnet-5-5',
    system: 'Gom các mô-típ kể chuyện của nhiều tập phim thành cụm theo NGHĨA (cùng cơ chế / cùng hình ảnh trung tâm / cùng kiểu cái giá / cùng kiểu kết là một cụm, dù chữ khác). Mỗi cụm liệt kê các số tập có mô-típ đó. Bỏ cụm chỉ có 1 tập.',
    user: co.map((d) => `Tập ${d.tap}: ${d.mo_tip.join(' | ')}`).join('\n') });
  if (!r.ok) return r;
  const nguong = Math.max(2, Math.min(3, Math.ceil(co.length / 2)));
  const cum = r.data.cum.map((c) => ({ ten: c.ten, tap: [...new Set(c.tap)] })).filter((c) => c.tap.length >= 2);
  return { ok: true as const, cum, khuon: cum.filter((c) => c.tap.length >= nguong).map((c) => `${c.ten} (bộ phim đã dùng ở tập ${c.tap.join(', ')})`), model: r.model, tokens: r.tokens };
}
