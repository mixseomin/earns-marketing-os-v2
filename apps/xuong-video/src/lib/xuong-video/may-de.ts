// MÁY SINH ĐỀ THEO GÓC (bước 3 Dạng × Góc × Sản phẩm, 27/10/2026): ô kế hoạch tuần = sản phẩm × góc spy × dạng → một ĐỀ cho mẫu dựng tương ứng + chữ đăng,
// viết bằng chữ AI rẻ (claude.ts › sinhJson: Haiku qua ckey, vài chục đồng một đề). Trước đây đề do tác tử viết tay từng đợt 20 góc — nút cổ chai khi lên mọi sản phẩm.
// Phần THUẦN (khuôn, kiểm, slug, ghép mẫu) tách riêng để tự kiểm; phần gọi mô hình chỉ ở sinhDe. Đề ra vẫn qua Phòng Nội dung chấm (cham-dang.mjs) như mọi bài.
//   node_modules/.bin/tsx apps/xuong-video/src/lib/xuong-video/may-de.test.mts
import { z } from 'zod/v4';
import type { MauMayDung } from './may-dung-mau';
import type { DeNapMay } from './may';
import { giaChuCents } from './kieu';
import { loiHook, giuHook, dongHookBai, bangChungHook, khuonTrung, CHU_VIET, chuManHinh, sachHook, tuNoiDung, cauHook } from './hook-qc.mjs';

/** Dạng trong kho (scripts/ke-hoach-goc/dang-bai.json) → mẫu studio dựng được. Dạng chưa có mẫu → null (ô để máy đăng dùng bài kho như cũ). */
export const MAU_CUA_DANG: Record<string, MauMayDung | null> = {
  'canh-dong': 'canh-dong', 'giai-thich-giong': 'giai-thich', 'the-chu-tren-anh': 'bai-anh', 'ai-con-nho': 'bai-anh', 'doan-nam-gia': 'bai-anh', 'hai-lua-chon': 'bai-anh',
  'top-n': 'top-n', 'lam-tuong': 'lat-dap-an', 'dung-sai': 'lat-dap-an', 'cau-do-meo': 'lat-dap-an', 'so-sanh': 'so-sanh', 'cau-noi-theo-nuoc': 'cau-noi', 'spot-the-fake': 'cai-nao-gia', 'vat-lac-loai': 'lac-loai', 'binh-chon': 'binh-chon', 'carousel': 'carousel', 'tin-lua-tuan': 'scam-or-real', 'n-buoc': 'before-you-land', 'do-chu': 'do-chu-mot-dung', 'cau-hoi-thi': 'cau-hoi-thi',
};
/** Mẫu máy sinh đề đã viết được prompt (mẫu cũ có đề phức tạp — scam / land / đố chữ — vẫn đi đường cũ). */
export const MAU_SINH = new Set<MauMayDung>(['canh-dong', 'giai-thich', 'bai-anh', 'top-n', 'lat-dap-an', 'so-sanh', 'cau-noi', 'cai-nao-gia', 'lac-loai', 'binh-chon', 'carousel']);
/** Xếp dạng theo số bài đã có (ít trước), giữ thứ tự gốc khi bằng nhau — vòng xoay --sinh-kho nhớ qua các lượt thay vì luôn bắt đầu ở dạng đầu (15/12/2026). */
/** Mỗi KHUNG câu chỉ giữ một hook (câu đứng trước = mạnh hơn). esimfares 15/12/2026: 6/8 hook "video thắng của kênh" là cùng một câu
 *  "Landing in <nước>? Do this before your plane touches down" → chiếm hết 6 ô hook của mỗi đề, tiêu đề nào cũng cùng khung, Phòng Nội dung chặn mọi dạng bài. Thuần. */
export const giuMotMoiKhung = <T extends { chu: string }>(ds: T[]): T[] => ds.reduce<T[]>((ra, h) => {
  const co = ra.map((x) => x.chu); return co.some((c) => c.trim().toLowerCase() === h.chu.trim().toLowerCase()) || khuonTrung(h.chu, co) ? ra : [...ra, h]; }, []);
export const xepItTruoc = (ds: string[], dem: Map<string, number>) => ds.map((d, i) => ({ d, i, n: dem.get(d) ?? 0 })).sort((a, b) => a.n - b.n || a.i - b.i).map((x) => x.d);
export const KIEU_ANH: Record<string, string> = { 'the-chu-tren-anh': 'the-chu-tren-anh', 'ai-con-nho': 'ai-con-nho', 'doan-nam-gia': 'doan-nam-gia', 'hai-lua-chon': 'hai-lua-chon' };

export interface SanPhamDe { ma: string; ten: string; ngach: string[]; site: string | null; link: string; nhan: string; mo_ta: string; book?: string;
  /** ngôn ngữ thị trường theo nhóm góc spy của máy (goc_sp.thi_truong: VN:vi → 'vi'); mặc định 'en' (US) — 31/10/2026, Giỗ Chạp viết tiếng Việt */ ngon_ngu?: 'en' | 'vi';
  /** phong cách hình + giọng của ngách (xv_may.phong_cach, 31/10/2026 "hình ảnh đơn điệu, ko giống với ngách") */ phong_cach?: string }
export interface GocDe { sp: number; id: number; loai: string; ten: string; mo_ta?: string | null }

const TU_MAY = ['delve', 'leverage', 'utilize', 'crucial', 'vital', 'comprehensive', 'robust', 'streamline', 'moreover', 'furthermore', 'seamless', 'elevate', 'unlock', 'game-changer', 'in today\'s', 'dive into', 'tapestry', 'realm', 'testament'];
/** Từ máy theo luật kiemDe (khớp nguyên từ) — may-dung lọc kho hook bằng hàm này cùng tuMayTrong của phòng chấm: phòng chấm chỉ cấm "unlock the" nên hook mang
 *  "unlock" lọt kho, AI chép theo rồi kiemDe chặn cả 3 lượt (militarycalc lam-tuong-42929, 10/11/2026). */
export const tuMayDe = (chu: string) => { const t = chu.toLowerCase(); return TU_MAY.filter((w) => new RegExp(`(^|[^a-z])${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}($|[^a-z])`).test(t)); };
const LOAI_VI: Record<string, string> = { ai_phan_doi: 'objection / doubt the audience has', ai_chan_dung: 'who the audience is (portrait)', ai_tinh_huong: 'a concrete situation they are in', ai_noi_dau: 'a pain they feel', ai_cach_giai: 'how they try to solve it', ai_tieu_chi: 'what they compare / choose by', ai_mong_muon: 'what they wish for', ai_cu_hich: 'the nudge that makes them act' };

export const DeCanhSchema = z.object({
  truy: z.string().describe('Pexels VIDEO search query, English, 2-4 words, a real place or object that fits the angle (e.g. "rain wooden porch", "kyoto station morning")'),
  moc: z.string().describe('One hook line shown small on the video, 40-70 characters, speaks to the angle, a question or a concrete situation, no brand name'),
  am: z.enum(['mua', 'song', 'gio', 'rung', 'dem', 'pho', 'lua', 'im']).describe('ambient sound: mua=rain song=waves gio=wind rung=forest/birds dem=night pho=street lua=fire im=silent'),
  dai: z.number().int().min(8).max(15).describe('seconds of scene, 8-15'),
  ket: z.array(z.string()).max(2).describe('0-2 closing lines: brand line and site, each under 40 characters'),
});
export const DeAnhSchema = z.object({
  truy: z.string().describe('Pexels PHOTO search query, English, 2-4 words, real scene or object fitting the angle'),
  chu: z.string().describe('Main text on the image, 30-90 characters: the hook (the-chu-tren-anh), a memory question (ai-con-nho), a guess question (doan-nam-gia) or the dilemma (hai-lua-chon)'),
  phu: z.string().describe('small sub line under the main text, under 40 characters, or empty'),
  lua: z.array(z.string()).max(2).describe('hai-lua-chon only: exactly 2 options, each under 60 characters; otherwise empty'),
  dap_an: z.string().describe('doan-nam-gia only: the answer, under 20 characters, factual; otherwise empty'),
});
export const DeTopSchema = z.object({
  tieu_de: z.string().describe('List title with the number N in it, 30-70 characters, e.g. "3 things to do before your plane lands in Japan"'),
  moc: z.string().describe('one short line under the title, under 50 characters, or empty'),
  muc: z.array(z.object({ ten: z.string().describe('item name, under 45 characters'), chu: z.string().describe('one concrete detail, under 60 characters, or empty'), truy: z.string().describe('Pexels PHOTO query for THIS item, English, 2-4 words, a real scene/object') })).min(3).max(5).describe('3-5 items ordered from N down to 1 (the last item is #1, the strongest)'),
  ket: z.array(z.string()).max(2).describe('0-2 closing lines: brand and site, each under 40 characters'),
  am: z.enum(['mua', 'song', 'gio', 'rung', 'dem', 'pho', 'lua', 'im']).describe('ambient sound fitting the list'),
});
export const DeLatSchema = z.object({
  tieu_de: z.string().describe('dung-sai only: short opening title with the number of statements, e.g. "3 hotel booking facts. True or false?"; empty for lam-tuong'),
  cau: z.array(z.object({ khang_dinh: z.string().describe('lam-tuong/dung-sai: a bold statement people commonly believe, under 70 characters, no question mark; cau-do-meo: the riddle question, under 70 characters'), dung: z.boolean().describe('true if the statement is actually true'), ly_do: z.string().describe('lam-tuong/dung-sai: one concrete reason, under 90 characters; cau-do-meo: the answer, under 40 characters'), truy: z.string().describe('Pexels PHOTO query for THIS statement, English, 2-4 words, a real scene/object') })).min(1).max(3).describe('lam-tuong: exactly 1 statement (a myth, dung=false, or a surprising fact); dung-sai: exactly 3 statements, mixed true/false; cau-do-meo: exactly 1 riddle, dung=true'),
  ket: z.array(z.string()).max(2).describe('0-2 closing lines: brand and site, each under 40 characters'),
  am: z.enum(['mua', 'song', 'gio', 'rung', 'dem', 'pho', 'lua', 'im']).describe('ambient sound fitting the scenes'),
});
export const DeSoSanhSchema = z.object({
  tieu_de: z.string().describe('"X vs Y" title, under 45 characters, naming both sides'),
  trai: z.object({ ten: z.string().describe('side X name, under 20 characters'), dong: z.array(z.string()).min(2).max(4).describe('2-4 short concrete points for X, each under 45 characters, same order/topic as side Y'), truy: z.string().describe('Pexels PHOTO query for side X, English, 2-4 words, a real scene (people, objects, place) — never a phone / laptop / app screen or any UI, stock shots of screens carry third-party logos') }),
  phai: z.object({ ten: z.string().describe('side Y name, under 20 characters'), dong: z.array(z.string()).min(2).max(4).describe('2-4 points for Y, SAME COUNT as X, each answering the matching X point, under 45 characters'), truy: z.string().describe('Pexels PHOTO query for side Y, English, 2-4 words, a real scene different from X — never a phone / laptop / app screen or UI') }),
  ket_luan: z.string().describe('one-line takeaway, under 50 characters, or empty'),
  ket: z.array(z.string()).max(2).describe('0-2 closing lines: brand and site, each under 40 characters'),
  am: z.enum(['mua', 'song', 'gio', 'rung', 'dem', 'pho', 'lua', 'im']).describe('ambient sound fitting the scenes'),
});
export const DeCauNoiSchema = z.object({
  tinh_huong: z.string().describe('the situation in English, under 30 characters, e.g. "At hotel check-in", "Ordering at a ramen shop"'),
  ngon_ngu: z.string().describe('target language name in English, e.g. "Japanese"'),
  cau: z.array(z.object({ ban_ngu: z.string().describe('the phrase in the native script, natural and polite, under 20 characters'), doc: z.string().describe('romanized pronunciation, under 40 characters'), nghia: z.string().describe('English meaning, under 40 characters') })).min(3).max(5).describe('3-5 phrases a traveler actually says in this situation, in the order they would be used'),
  truy: z.string().describe('Pexels PHOTO query for the situation scene, English, 2-4 words, in the right country'),
  ket: z.array(z.string()).max(2).describe('0-2 closing lines: brand and site, each under 40 characters'),
  am: z.enum(['mua', 'song', 'gio', 'rung', 'dem', 'pho', 'lua', 'im']).describe('ambient sound fitting the scene'),
});
const MauGiaSchema = z.object({ gui: z.string().describe('card header: sender / shop / page title, a MADE-UP name, under 55 characters'), dong: z.array(z.object({ t: z.string().describe('one line of the sample, under 60 characters'), co: z.number().int().min(0).max(3).describe('on the FAKE card: red-flag number 1-3 matching ly_do; 0 = no flag; on the real card always 0') })).min(3).max(5) });
export const DeGiaSchema = z.object({
  tieu_de: z.string().describe('"Two <things>. One is fake." style title, under 55 characters'),
  loai: z.string().describe('what the two samples are: "Email", "Text message", "Listing", "Review", "Checkout page"…, under 16 characters'),
  a: MauGiaSchema, b: MauGiaSchema,
  gia: z.enum(['a', 'b']).describe('which card is the fake'),
  ly_do: z.array(z.string()).min(1).max(3).describe('1-3 red flags, numbered to match co on the fake card, each under 50 characters, concrete'),
  truy: z.string().describe('Pexels PHOTO query for a real background scene of the situation, English, 2-4 words'),
  ket: z.array(z.string()).max(2).describe('0-2 closing lines: brand and site, each under 40 characters'),
  am: z.enum(['mua', 'song', 'gio', 'rung', 'dem', 'pho', 'lua', 'im']).describe('ambient sound fitting the scene'),
});
export const DeLacLoaiSchema = z.object({
  giong: z.string().describe('the repeated tile: a letter, digit or short word, 1-5 characters, uppercase'),
  khac: z.string().describe('the odd tile: same length and visually close to giong (O/Q, 6/9, CALM/CLAM), 1-5 characters, uppercase, must differ'),
  hang: z.number().int().min(3).max(5), cot: z.number().int().min(3).max(5),
  vi_tri: z.number().int().min(0).max(24).describe('index of the odd tile, row-major, 0 to hang*cot-1; pick a position away from the corners'),
  moc: z.string().describe('one hook line tied to the angle, under 50 characters'),
  truy: z.string().describe('Pexels PHOTO query for a calm real scene of the audience, English, 2-4 words'),
  ket: z.array(z.string()).max(2).describe('0-2 closing lines: brand and site, each under 40 characters'),
  am: z.enum(['mua', 'song', 'gio', 'rung', 'dem', 'pho', 'lua', 'im']),
});
/** Lồng tiếng giải thích (bước 6, 30/10/2026): lời dẫn đọc bằng giọng AI (heygen turbo) — chữ = đúng lời đọc, nên viết như NÓI. */
export const DeGiaiThichSchema = z.object({
  truy: z.string().describe('Pexels VIDEO query for a real moving scene that fits the explanation, English, 2-4 words'),
  moc: z.string().describe('THE HOOK, 12-60 characters: speaks straight to the viewer with a curiosity gap, contrast, number or "you vs them" (e.g. "Check his birth moon against yours"); shown huge mid-screen AND read aloud as the first sentence'),
  loi: z.array(z.string()).min(4).max(7).describe('4-7 SHORT spoken sentences (each under 95 characters, 150-480 in total): sentence 1 is EXACTLY the hook (moc); then build the open loop from the angle, deliver the payoff / key fact near the end, finish with one concrete next step; natural to read aloud, no lists, no URLs, no symbols'),
  ket: z.string().describe('closing call to action on screen after the voice, under 60 characters, no link: ONE concrete thing the viewer does now, said to "you" (e.g. "Save this before the next full moon", "Check your Venus sign tonight"), never a flat label like "Compare your astrology tools"'),
  canh: z.array(z.object({
    truy: z.string().describe('Pexels PHOTO query for a real photo that SHOWS what this sentence says, English, 2-5 concrete visible words (objects, people, place) — no abstract or ambiguous words like "records", "chart", "solution"'),
    prompt: z.string().describe('camera + motion direction for a 5-second realistic vertical clip animated from that photo, English, under 200 characters, e.g. "slow push-in on hands turning the pages, soft window light"; no text, no captions, no logos'),
  })).describe('EXACTLY one scene per sentence in loi, same order'),
});
export const DePollSchema = z.object({
  cau_hoi: z.string().describe('the poll question as the post text, under 200 characters, ends with a question mark, no link'),
  lua: z.array(z.string()).min(2).max(4).describe('2-4 answer options, each under 25 characters, distinct, no emoji, the audience picks ONE'),
  ngay: z.number().int().min(1).max(3).describe('poll length in days, 1 unless the question needs longer'),
});
export const DeCarouselSchema = z.object({
  moc: z.string().describe('page 1 hook, under 60 characters, makes people swipe'),
  truy: z.string().describe('Pexels PHOTO query for page 1, English, 2-4 words'),
  trang: z.array(z.object({ tieu_de: z.string().describe('one idea per page, under 50 characters'), chu: z.string().describe('one concrete detail, under 80 characters, or empty'), truy: z.string().describe('Pexels PHOTO query for THIS page, English, 2-4 words, a different scene') })).min(3).max(5),
  ket: z.string().describe('last page takeaway / save prompt, under 50 characters, no link'),
});
/** BÀI LINK (nền fb_link / x_link, 18/11/2026): không video — chữ đăng + MỘT ảnh thật Pexels riêng của bài, thẻ xem trước trỏ về trang đích.
 *  Trước đây bài link nạp tay từ tệp mau/may/bai-link-hotel.json (hook tự viết) → bị cất cả lô 31/10 vì "thiếu dang.hook", không máy nào làm lại → fb_link cạn kho. */
export const DeLinkSchema = z.object({
  truy: z.string().describe('Pexels PHOTO query for the one image of the post, English, 2-4 words, a real scene from the angle (hands holding a coffee mug, hotel lobby, traveler at check-in…) — never a phone / laptop / app screen or UI: stock shots of screens carry third-party logos the Content Room blocks'),
});
export const LAP_LINK = 'bai-link';
export const ChuDangSchema = z.object({
  title: z.string().describe('Post hook, 40-100 characters, English, contains a question mark or a number, speaks to the angle, does NOT start with the brand name, unique'),
  description: z.string().describe('Post text, 150-400 characters, English, plain human voice: concrete, one useful thing, no hype, no hashtags, no em dashes; end with a natural invitation to the destination page (the link is appended by the machine)'),
});

/** HOOK GỐC TỪ QC THẬT (anh 31/10/2026, "rule quan trọng": "Hook cần lấy từ qc trên spy.on.tc rất chất lượng và ko nhạt"; "AI có thể tham khảo hook đó
 *  và sửa ko quá nhiều bản gốc nếu cần"): dòng đầu của quảng cáo chạy LÂU NHẤT trong nhóm góc (spy qc_meta) — máy sinh đề đưa vào prompt, AI chọn một, sửa nhẹ. */
export interface HookQc { id: string; chu: string; ngay: number; page: string }
// đo giữ bản gốc + luật dòng hook: MỘT bộ chung với Phòng Nội dung (hook-qc.mjs)
export { giuHook, GIU_HOOK_TOI_THIEU } from './hook-qc.mjs';

/** Chữ có dấu tiếng Việt (ă â đ ê ô ơ ư + các thanh) — chữ đăng tiếng Anh không bao giờ có. */
export { CHU_VIET };   // một regex cho máy sinh + Phòng Nội dung (hook-qc.mjs)
/** Kiểm đề + chữ đăng theo đúng luật Phòng Nội dung (cham-dang.mjs) trước khi nạp — sai thì trả lỗi để sinh lại. Thuần. */
/** Hook AI đã chọn theo mã — khớp dễ dãi: mô hình hay bỏ tiền tố / ngoặc ("kenh:931" → "931", "[1998…]"). 31/10/2026: 5/6 đề eSIMfares hỏng "chưa chọn hook" vì thế, 449₫ phí. Thuần. */
export const timHook = (ds: HookQc[] | undefined, ma: string | undefined): HookQc | null => {
  const so = (v: string) => String(v ?? '').replace(/^\D+/, '').replace(/\D+$/, '');
  return ds?.find((k) => k.id === ma) ?? ds?.find((k) => !!ma && so(k.id) !== '' && so(k.id) === so(ma)) ?? null;
};
/** Tiêu đề GHÉP từ hook QC và tiêu đề mô hình viết, tách ở dấu câu đầu (? ! .): [vế đầu hook + vế sau tiêu đề, vế đầu tiêu đề + vế sau hook].
 *  Dùng khi nguyên câu hook đã là tiêu đề bài cũ, không chép lại được (esimfares 19/11/2026). Một trong hai không tách được → []. Thuần. */
export const ghepHook = (title: string, hook: string): string[] => {
  const tach = (v: string) => /^(.+?[?!.])\s+(\S.*)$/u.exec(v.trim()); const t = tach(title), h = tach(hook);
  return t && h ? [`${h[1]} ${t[2]}`, `${t[1]} ${h[2]}`] : [];
};
/** Ghép tiêu đề MỚI từ hook đã là tiêu đề bài cũ + chữ mô hình vừa viết, giữ đủ ≥35% chữ hook (Phòng Nội dung chấm).
 *  Hook MỘT câu thì ghepHook trả [] — lấy đoạn đầu hook dài dần + vế đầu câu mô hình. Trả null khi không có bản hợp lệ (thuần, không gọi mô hình). */
/** TIÊU ĐỀ CỤT GIỮA CỤM (esimfares 08/12/2026, bài lam-tuong-19254): mô hình chép nửa câu hook làm đuôi tiêu đề
 *  ("The part nobody mentions: Do this before your plane touches" — hook còn chữ "down") nên lọt cổng 25–110 ký tự + ≥35% chữ hook,
 *  vào thẳng bài rồi Phòng Nội dung chấm "hook nhạt"; vòng làm lại cũng ra đúng câu cụt đó. Chặn hai kiểu cụt:
 *  (1) đuôi là hư từ ("…before your", "…the"); (2) đuôi khớp một đoạn GIỮA câu hook mà hook còn chữ phía sau.
 *  Đuôi chạm đúng chữ cuối của hook, hoặc hư từ mà chính hook cũng kết bằng nó, thì KHÔNG tính là cụt. */
const TU_LUNG = new Set('a an the to of in on at and or for but with by from as is are was were be been your their our its his her this that these those it you we they what how why if when so than about into over under per not no my me us them him'.split(' '));
export const catLung = (tieuDe: string, hook: string): boolean => {
  const tu = (v: string) => v.toLowerCase().replace(/[^\p{L}\p{N}\s]+/gu, ' ').split(/\s+/).filter(Boolean);
  const td = tu(tieuDe), hk = tu(hook);
  if (td.length < 3 || hk.length < 4) return false;
  const cuoiTd = td[td.length - 1]!, cuoiHk = hk[hk.length - 1]!;
  if (TU_LUNG.has(cuoiTd) && cuoiTd !== cuoiHk) return true;
  for (let k = Math.min(6, td.length); k >= 3; k--) {
    const duoi = td.slice(-k).join(' ');
    for (let i = 0; i + k < hk.length; i++) if (hk.slice(i, i + k).join(' ') === duoi) return true;
  }
  return false;
};
export function ghepTieuDe(hook: string, chuMoHinh: string[], daDung: string[]): string | null {
  const chuan = (v: string) => v.toLowerCase().replace(/#\w+/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim(), co = new Set(daDung.map(chuan));
  const dat = (t: string) => t.length >= 25 && t.length <= 110 && !co.has(chuan(t)) && !loiHook([t], hook).length && !CHU_VIET.test(t) && !/[—–]/.test(t) && !khuonTrung(t, daDung) && !catLung(t, hook);
  const ve = chuMoHinh.map((v) => String(v ?? '').replace(/\s+/g, ' ').trim()).filter((v) => v.length >= 12);
  const tu = hook.split(/\s+/).filter(Boolean), ung: string[] = [];
  // 1. hai vế: vế đầu hook + vế sau mô hình (và ngược lại) — đường đã chạy được cho hook nhiều vế (esimfares 19/11/2026)
  for (const v of ve) ung.push(...ghepHook(v, hook), ...ghepHook(hook, v));
  // 2. tiêu đề mô hình viết GẦN GIỐNG hook (chỉ đổi vài chữ) → giữ nguyên đoạn đầu hook, lấy phần đuôi tiêu đề mô hình.
  //    astrolas 27/11/2026: hook "This powerful blueprint holds the hidden secrets to your Divine Destiny." → mô hình viết "This quiet blueprint holds the reading
  //    astrologers actually miss" (giữ 29%); thay 4 chữ đầu bằng chữ hook → "This powerful blueprint holds the reading astrologers actually miss" (giữ 43%).
  for (const v of ve) { const t = v.split(/\s+/).filter(Boolean);
    for (let k = 2; k <= Math.min(6, tu.length - 1, t.length - 2); k++) ung.push(`${tu.slice(0, k).join(' ')} ${t.slice(k).join(' ')}`); }
  // 3. cuối: nguyên câu hook + vế mô hình thành câu thứ hai (giữ 100% chữ hook), chỉ dùng khi còn chỗ dưới 110 ký tự
  for (const v of ve) { const m = (/^(.+?[.?!])(?:\s|$)/u.exec(v)?.[1] ?? v).replace(/[.?!]+$/, '').trim(); if (m) ung.push(`${hook} ${m[0]!.toUpperCase()}${m.slice(1)}`); }
  return ung.find(dat) ?? null;
}
/** TIÊU ĐỀ KHÁC KHUÔN, viết bằng mã (không gọi mô hình): khi hook QC gốc mang khuôn mà cả kênh đã dùng hàng chục lần
 *  ("Only ONE says ___. Can you spot it in 7 seconds?" — front-porch 28/11/2026: 38 tiêu đề cùng khuôn), mô hình rẻ chỉ đổi từ
 *  trên khuôn → lượt nào cũng cùng khung, bài kẹt sửa lại. Ở đây ĐỔI CÂU MỞ + GIỮ NGUYÊN phần lời hứa của hook
 *  → vẫn giữ đủ ≥35% chữ hook (luật Phòng Nội dung), nhưng câu không còn đọc như bài cũ đổi 2 chữ. Thuần. */
export function tachTieuDe(hook: string, daDung: string[]): string | null {
  const sach = sachHook(hook); if (tuNoiDung(sach).length < 3) return null;
  const chuan = (v: string) => v.toLowerCase().replace(/#\w+/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim(), co = new Set(daDung.map(chuan));
  const cau = sach.split(/(?<=[.?!…])\s+/u).filter(Boolean), duoi = cau.slice(1).join(' ');
  // CÂU MỞ phải đọc được với MỌI NGÁCH. Bản cũ chỉ có câu kiểu đố vui ("Which one did you get right?") — ghép vào bài quyền lợi / tài chính
  // thì thành câu rời rạc, Phòng Nội dung chấm "hook nhạt (câu ghép … rời rạc)" và bài làm lại vẫn kẹt (militarycalc so-sanh-43006, 28/11/2026).
  // Hai bộ: nội dung ĐỐ (hook có spot / find / guess / which / timer…) dùng câu đố vui; còn lại dùng câu nối trung tính,
  // đứng trước mệnh đề nào cũng đọc được ("Most people get this wrong: How Should You Factor In a Pension…").
  const doVui = /\b(spot|find|guess|which|timer|seconds?)\b/i.test(sach);
  const moCo = doVui
    ? ['Which one did you get right? ', 'Can you tell which one it is? ', 'How fast can you spot it? ', 'Most people guess wrong on this one. ',
      'One of these is not like the others. ', 'Only 1 in 10 gets this right. ', 'Look closely before you answer. ', 'Think you can find it before the timer? ']
    : ['Most people get this wrong: ', 'Here is the part most people miss: ', 'Nobody explains this part: ', 'The part nobody mentions: ',
      'Here is what nobody tells you: ', 'This is the part that catches people out: '];
  // CÂU MỞ của bản dựng bằng mã cũng phải CHƯA BỊ DÙNG: danh sách trên là câu cứng, máy dùng vài lần là chính nó thành "cùng khung" —
  // ratesbyroom-scam-or-real 29/11/2026 #40800/#40801: 20+ tiêu đề mở "Most people get this wrong:" (do chính bản dựng này sinh) → Phòng Nội dung
  // chặn cả câu mở lẫn hook, máy bỏ hook rồi 3 lượt chết. Bỏ câu mở mà máy đã dùng ≥ 3 lần; hết câu mở chưa dùng thì trả null
  // (thà không dựng bằng mã, để mô hình viết lại theo lời nhắc sửa).
  const dauBa = (v: string) => chuan(v).split(' ').slice(0, 3).join(' ');
  const demMo = new Map<string, number>();
  for (const t of daDung) { const k = dauBa(t); if (k.split(' ').filter(Boolean).length >= 3) demMo.set(k, (demMo.get(k) ?? 0) + 1); }
  const moCau = moCo.filter((m) => (demMo.get(dauBa(m)) ?? 0) < 3);
  if (!moCau.length) return null;
  // CỘT CHỮ không được cắt giữa từ: hook dài hơn trần 110 thì bản cũ cắt theo KÝ TỰ → "Most people get this wrong: How Should You Factor a Pension Into Your"
  // (rơi giữa cột chữ, tiêu đề đọc cụt; so-sanh-43006 lượt sau 28/11/2026). Ở đây cắt ở RANH GIỚI TỪ, dừng trước từ mang dấu ngăn (— – , ; :) để không
  // dính gạch dài / vế lửng; bản dài nhất đứng trước, `dat` vẫn kiểm trần 110 và giữ ≥35% chữ hook nên cắt quá tay thì tự bị loại.
  // … và không được DỪNG ở từ nối (to, of, the, and…): "Veterans, you deserve to" đọc cụt giữa câu, Phòng Nội dung chấm "hook nhạt (câu cụt)"
  // dù đúng trần ký tự và đủ 35% chữ (so-sanh-43006 lượt sau, 28/11/2026).
  const TU_CUT = new Set('a an the to of in on at and or for but with by from as is are was were be been your their our its his her this that these those it you we they what how why if when so than about into over under per not no my me us them him'.split(' '));
  const cot = duoi || sach, banCot: string[] = []; let cs = '';
  for (const w of cot.split(/\s+/).filter(Boolean)) { cs = cs ? `${cs} ${w}` : w; if (!/[—–,;:]$/.test(w) && !TU_CUT.has(w.toLowerCase())) banCot.push(cs); }
  const ung = [...moCau.map((m) => `${m}${sach}`)];
  for (const m of moCau) for (const c of banCot.slice().reverse()) ung.push(`${m}${c}`);
  if (duoi) ung.push(...moCau.map((m) => `${m}${duoi}`));
  // CÂU MÓC KHÔNG CÓ CÂU HỎI (28/11/2026 militarycalc so-sanh-43006): hook QC gốc không mang ? ! hay con số, câu mở trung tính lại kết bằng dấu hai chấm
  // → tiêu đề chỉ có ':' , Phòng Nội dung chấm "câu móc không có câu hỏi / con số / tình huống". Thêm '?' ở cuối (không chèn con số bịa — luật hook).
  // Chỉ thêm '?' khi toàn bộ câu gốc KHÔNG có dấu hỏi / chấm than / chấm (đang đứng giữa cột chữ thì không vá đuôi).
  const coDauCau = /[.?!…]/.test(sach);
  const themHoi = (t: string) => `${t.replace(/[.\s]+$/, '')}?`;
  const ung2 = coDauCau ? ung : ung.flatMap((t) => /[?!]|\d/.test(t) ? [t] : [themHoi(t), t]);
  const dat = (t: string) => t.length >= 25 && t.length <= 110 && !co.has(chuan(t)) && !loiHook([t], sach).length
    && !CHU_VIET.test(t) && !/[—–]/.test(t) && !khuonTrung(t, daDung) && !catLung(t, sach);
  return ung2.find(dat) ?? null;
}
/** TIÊU ĐỀ VIDEO ĐỐ CHỮ "Only ONE says ___" từ khung video thắng của kênh: thay TỪ của khung bằng từ của đề; khung đã bão hoà thì đổi câu mở
 *  (tachTieuDe) trên tiêu đề ĐÃ THAY TỪ. Bản cũ đưa khung gốc vào tachTieuDe → tiêu đề mang từ của video cũ ("Only ONE says CARDBOARD" trên đề
 *  DASHBOARD — front-porch #2087–2091, 05/12/2026, Ngọc chấm "hình lệch chủ đề tiêu đề" và video kẹt). Chốt: tiêu đề KHÔNG BAO GIỜ còn từ cũ của khung. Thuần. */
export function tieuDeGame(dich: string, khung: string, tenCu: string[]): string {
  const t = khung.replace(/^Only ONE says [A-Z]+\./, `Only ONE says ${dich}.`);
  // Từ của game thay đổi nhưng khung mở/đuôi của kênh vẫn lặp; bỏ hẳn khung cơ sở khi đã có tiêu đề cũ tương tự.
  if (tenCu.some((x) => khuonTrung(t, [x]))) {
    const khongKhung = [
      `Find ${dich} hiding among these lookalikes.`,
      `Which tile spells ${dich} the right way?`,
      `Can you pick the correctly spelled ${dich}?`,
      `One tile spells ${dich}. The others don't.`,
      `Take a closer look: find ${dich} in this puzzle.`,
      `Spot the right spelling of ${dich} before time runs out.`,
      `How quickly can you find ${dich}?`,
      `A quick spelling test: find ${dich}.`,
    ].map((x) => `${x}${/#shorts\\s*$/i.test(khung) ? ' #shorts' : ''}`);
    const thay = khongKhung.find((x) => !khuonTrung(x, tenCu) && !loiHook([x], khung).length);
    if (thay) return thay;
  }
  if (!khuonTrung(t, tenCu) && !loiHook([t], khung).length) return t;
  // KHUNG ĐÃ BÃO HOÀ → GHÉP CÂU MỞ × CÂU KẾT (05/12/2026 front-porch #2087–2091: tachTieuDe chỉ đổi câu mở, đuôi "Can you spot it in 7 seconds? #shorts"
  // giữ nguyên → 2085/2086 "Most people guess wrong…" chung đuôi, tachTieuDe trả null, cả 5 bài về khung cũ, Phòng Nội dung chặn "cùng khung").
  // 8 × 8 tổ hợp, hai tổ hợp khác nhau ít nhất một vế → không chung đoạn ≥5 chữ / Jaccard < 0,6 (test). Mỗi vế giữ chữ hook (one/says/spot/seconds…)
  // để qua luật ≥35% chữ hook; chỉ dùng số 7 có sẵn trong hook. Thứ tự xoay theo từ của đề → các bài khác nhau thử tổ hợp khác nhau trước. Thuần.
  const duoi = /#shorts\s*$/i.test(khung) ? ' #shorts' : '';
  const mo = [`Only ONE says ${dich}.`, `Just one of these says ${dich}.`, `${dich} is spelled right only once.`, `One word here really says ${dich}.`,
    `Somewhere in this grid, one says ${dich}.`, `Every word looks like ${dich}, but only one is.`, `There is only one true ${dich} in here.`, `Hidden in the noise: one real ${dich}.`];
  const ket = ['Can you spot it in 7 seconds?', 'Spot it before the timer ends?', 'How fast can you find it?', 'Can your eyes catch it in time?',
    'Spot it in 7 seconds or less?', 'Ready to find it in time?', 'Can you see it before time runs out?', 'Sharp eyes? Spot it now.'];
  let h = 0; for (const c of dich) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const ung: string[] = [];
  for (let i = 0; i < mo.length * ket.length; i++) { const k = (h + i) % (mo.length * ket.length); ung.push(`${mo[Math.floor(k / ket.length)]} ${ket[k % ket.length]}${duoi}`); }
  // đo trên HOOK GỐC (khung nguyên chữ, từ cũ vẫn là từ cũ) — đúng thước Phòng Nội dung (cham-dang soát loiHook với dang.hook.goc nguyên văn).
  // Trước đây đo trên khung đã thay từ cũ → từ đích: thêm một chữ trùng giả → tổ hợp 25% vẫn "đạt" ở đây, phòng chấm chặn "sửa quá xa hook"
  // (front-porch #2304 game-37240-cupcakes, hook "Only ONE says CARDBOARD…", 05/12/2026).
  const dat = (x: string) => !loiHook([x], khung).length;
  const sach = ung.filter(dat);
  const tot = sach.find((x) => !khuonTrung(x, tenCu)); if (tot) return tot;
  const xa = (x: string) => { const k = khuonTrung(x, tenCu); return k ? tenCu.indexOf(k) : Infinity; };
  if (sach.length) return sach.reduce((a, b) => xa(b) > xa(a) ? b : a);
  // Tổ hợp câu mở × câu kết cũng bão hoà: tách tiêu đề thành một câu mô tả mới, giữ từ đích và căn cứ trong hook.
  // Không được trả lại `t` (khung cũ đã bị chấm cùng khung) vì sẽ làm bài kẹt tới đủ 3 lượt.
  // Khi kho câu mở/kết đã cạn, tạo cách diễn đạt theo từ đích và chỉ số bài để không lặp cả lịch sử dài.
  // Đây vẫn là câu hỏi/tuyên bố về đúng câu đố, đồng thời giữ tên đáp án để qua cổng liên quan nội dung.
  const mauDuPhong = [
    `Can you find ${dich} in this spelling puzzle?`,
    `Look closely: which tile spells ${dich}?`,
    `One tile is spelled ${dich}. Can you spot it?`,
    `Your challenge: find ${dich} among the lookalikes.`,
    `Test your eyes: pick out ${dich} from the grid.`,
    `Which word in the grid is really ${dich}?`,
    `Take the ${dich} spelling test. Can you pass?`,
    `Scan the grid and find the correctly spelled ${dich}.`,
  ];
  for (let i = 0; i < mauDuPhong.length; i++) {
    const x = `${mauDuPhong[(h + i) % mauDuPhong.length]}${duoi}`;
    if (!khuonTrung(x, tenCu) && !loiHook([x], khung).length) return x;
  }
  // Kho dự phòng cũ cũng bão hoà thì hoán vị thêm các cách nói tự nhiên; chỉ dùng khi đã loại toàn bộ tên đã đăng/chờ.
  const moMoi = [`Find ${dich} hiding in the grid.`, `Which spelling of ${dich} is correct?`, `Can you spot the real ${dich}?`,
    `Pick out ${dich} from the lookalikes.`, `The grid hides one correct ${dich}.`, `Look for the correctly spelled ${dich}.`,
    `Only one tile spells ${dich} correctly.`, `Where is ${dich} hiding?`];
  const ketMoi = ['Beat the timer and find it.', 'Can you catch it before time runs out?', 'Take a close look and decide.',
    'Find it before the clock runs out.', 'Which one would you choose?', 'See if your eyes catch the difference.',
    'Give the puzzle a quick scan.', 'Can you pick it out?'];
  const moDon = moMoi.flatMap((x) => ketMoi.map((y) => `${x} ${y}${duoi}`));
  // Fallback khi mọi biến thể bão hòa: vẫn phải giữ kiểm hook, không trả tiêu đề ngoài căn cứ.
  for (const x of moDon) if (!khuonTrung(x, tenCu) && !loiHook([x], khung).length) return x;
  return null;
}
/** Mã hook THẬT của tiêu đề: mô hình hay viết tiêu đề bám hook này mà khai mã hook khác (esimfares 10/11/2026: 4/4 đề làm lại trượt "sửa quá xa"
 *  so với cùng một hook "Landing in Italy…" dù chữ là hook khác). Hook đã khai mà tiêu đề trượt → lấy hook trong kho tiêu đề bám đạt (giữ nhiều chữ nhất). Thuần. */
export const maHookKhop = (ds: HookQc[] | undefined, ma: string | undefined, title: string): string | undefined => {
  const h = timHook(ds, ma); if (!ds?.length || (h && !loiHook([title], h.chu).length)) return ma;
  const dat = ds.filter((k) => !loiHook([title], k.chu).length).sort((a, b) => giuHook(title, b.chu) - giuHook(title, a.chu));
  return dat[0]?.id ?? ma;
};
/** TỪ KHOÁ ẢNH xin MÀN HÌNH / THIẾT BỊ → ảnh kho trả về giao diện app có logo bên thứ ba. 28/11/2026 militarycalc so-sanh-43006: "service member phone app"
 *  ra ảnh điện thoại có logo Deezer + LG, Phòng Nội dung chặn cứng "hình: logo / watermark lạ". Mọi mẫu: tả cảnh thật (người, đồ vật, nơi chốn). */
const MAN_HINH = /\b(screens?|smartphones?|tablets?|laptops?|apps?|ui|dashboards?|websites?|webpages?|screenshots?|interface)\b/i;
export function loiTruyHinh(de: unknown): string[] {
  const loi: string[] = [];
  const soi = (v: unknown, k: string): void => { if (typeof v === 'string') { if (k === 'truy' && MAN_HINH.test(v)) loi.push(`từ khoá ảnh xin màn hình / thiết bị ("${v}") — ảnh kho hay dính logo bên thứ ba; tả cảnh thật không có màn hình`); } else if (Array.isArray(v)) v.forEach((x) => soi(x, k)); else if (v && typeof v === 'object') for (const [kk, vv] of Object.entries(v)) soi(vv, kk); };
  soi(de, ''); return [...new Set(loi)];
}
/** BỎ TỪ MÀN HÌNH / THIẾT BỊ khỏi MỌI chuỗi `truy` (từ khoá ảnh): mô hình rẻ tả đúng cảnh nhưng viết "hotel booking confirmation screen laptop"
 *  → loiTruyHinh chặn, cả 3 lượt chết "từ khoá ảnh xin màn hình" (ratesbyroom-scam-or-real #40799 top-n, 29/11/2026) trong khi ý cảnh đã đúng.
 *  Bỏ từ đó là còn "hotel booking confirmation" — vẫn là cảnh thật, không xin ảnh giao diện. Bỏ xong rỗng thì để nguyên cho kiemDe bắt. Thuần. */
const BO_THIET_BI = /\b(screens?|smartphones?|tablets?|laptops?|apps?|dashboards?|websites?|webpages?|screenshots?|interface|ui)\b/gi;
export function boTuThietBi<T>(v: T): T {
  if (typeof v === 'string') return v as T;
  if (Array.isArray(v)) return v.map(boTuThietBi) as T;
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => {
    if (k === 'truy' && typeof x === 'string' && MAN_HINH.test(x)) {
      const s = x.replace(BO_THIET_BI, ' ').replace(/\s+/g, ' ').trim();
      return [k, s.split(' ').filter(Boolean).length >= 2 ? s : x];
    }
    return [k, boTuThietBi(x)];
  })) as T;
  return v;
}
export function kiemDe(x: { mau: MauMayDung; dang_bai: string; de: Record<string, unknown>; title: string; description: string; nhan: string; ngon_ngu?: 'en' | 'vi'; hooks?: HookQc[]; hook_qc?: string }): string[] {
  const loi: string[] = [], chu = `${x.title}\n${x.description}`, thuong = chu.toLowerCase();
  if (x.title.length < 25) loi.push(`câu móc quá ngắn (${x.title.length})`); if (x.title.length > 110) loi.push(`câu móc dài ${x.title.length}`);
  // hook QC đã được thị trường chứng minh → không ép thêm '?' / con số (31/10: AI chêm '?' vào cuối hook nguyên văn, #899 "…everyone has?")
  if (!x.hooks?.length && !/[?!]|\d/.test(x.title)) loi.push('câu móc không có câu hỏi / con số');
  if (x.nhan && x.title.toLowerCase().startsWith(x.nhan.toLowerCase())) loi.push('câu móc mở bằng tên thương hiệu');
  if (/[—–]/.test(chu)) loi.push('gạch ngang dài');
  // hook phải lấy từ QC thật (khi máy có hook gốc): đã chọn một QC, câu móc giữ đủ bản gốc, không mang tên thương hiệu của nhà quảng cáo đó
  if (x.hooks?.length) {
    const h = timHook(x.hooks, x.hook_qc);
    if (!h) loi.push('chưa chọn hook QC gốc (hook_qc phải là một mã trong danh sách hook đã cho)');
    else {
      loi.push(...loiHook(dongHookBai(x.title, x.de), h.chu));   // MỌI dòng hook (tiêu đề + câu trên màn), không còn "một dòng giống là qua"
      const ten = h.page.trim().toLowerCase(); if (ten.length >= 5 && chu.toLowerCase().includes(ten)) loi.push(`câu móc mang tên nhà quảng cáo gốc (${h.page})`);   // cả cụm tên Page — từ lẻ ("Your" của "Your Astrology Reading") chặn oan
    }
  }
  // chữ đăng + chữ trên video phải tiếng Anh (thị trường US): góc spy là ghi chú tiếng Việt, mô hình rẻ hay viết theo — 29/10/2026 đề Sidecue dung-sai-40165 ra tiếng Việt
  // mà vẫn DUYỆT. Trừ mẫu câu nói (bản ngữ có thể là tiếng Việt).
  if (x.ngon_ngu !== 'vi' && x.mau !== 'cau-noi' && CHU_VIET.test(`${chu}\n${chuManHinh(x.de)}`)) loi.push('có chữ tiếng Việt — viết toàn bộ bằng tiếng Anh (góc chỉ là ghi chú tiếng Việt, hãy dịch ý)');
  const tm = TU_MAY.filter((w) => thuong.includes(w)); if (tm.length) loi.push(`từ máy: ${tm.join(', ')}`);
  if (x.description.length < 80) loi.push(`chữ đăng quá mỏng: chu.description chỉ ${x.description.length} ký tự, cần ít nhất 80 (thêm 1-2 câu cụ thể nối hook với góc${x.mau === 'binh-chon' ? ', viết dưới câu hỏi bình chọn' : ''})`);   // lời cũ không nói trường nào / dài bao nhiêu → mô hình sửa mù 3 lượt (militarycalc binh-chon 18/11/2026)
  if ((chu.match(/(^|\s)#\w+/g) || []).length > 3) loi.push('quá 3 hashtag');
  const de = x.de as { truy?: string; moc?: string; chu?: string; lua?: string[]; dap_an?: string };
  if (x.mau !== 'top-n' && x.mau !== 'lat-dap-an' && x.mau !== 'so-sanh' && x.mau !== 'cau-noi' && x.mau !== 'cai-nao-gia' && x.mau !== 'lac-loai' && x.mau !== 'binh-chon' && x.mau !== 'carousel' && (!de.truy || de.truy.split(/\s+/).length > 6)) loi.push('từ khoá cảnh thiếu hoặc dài');
  if (x.mau === 'canh-dong' && (!de.moc || de.moc.length < 20 || de.moc.length > 90)) loi.push('câu móc trên video 20–90 ký tự');
  if (x.mau === 'giai-thich') { const t = x.de as { moc?: string; loi?: string[]; ket?: string }; const n = t.loi?.length ?? 0, dai = (t.loi ?? []).join(' ').length;
    const chuan = (v?: string) => (v ?? '').toLowerCase().replace(/[^a-z0-9à-ỹ ]/gi, '').replace(/\s+/g, ' ').trim();
    if (!t.moc || t.moc.length < 12 || t.moc.length > 60) loi.push('hook trên video 12–60 ký tự'); if (n < 4 || n > 7) loi.push('lời dẫn cần 4–7 câu'); if (dai < 150 || dai > 480) loi.push(`lời dẫn ${dai} ký tự (cần 150–480)`);
    if (chuan(t.loi?.[0]) !== chuan(t.moc)) loi.push('câu đọc đầu tiên phải đúng là câu hook (giọng đọc hook ngay giây đầu)'); if ((t.loi ?? []).some((c) => c.length > 95)) loi.push('có câu dài quá 95 ký tự — cắt ngắn để cảnh đổi nhanh');
    if ((t.loi ?? []).some((c) => /https?:|www\.|[#@<>{}\[\]]/.test(c))) loi.push('lời dẫn có link / ký hiệu giọng không đọc được'); if ((t.ket?.length ?? 0) > 60) loi.push('dòng kết quá 60 ký tự');
    const canh = (x.de as { canh?: { truy?: string; prompt?: string }[] }).canh ?? [];
    if (canh.length !== n) loi.push(`cần đúng một cảnh cho mỗi câu (${canh.length} cảnh / ${n} câu)`);
    if (canh.some((c) => !c.truy?.trim() || !c.prompt?.trim())) loi.push('cảnh thiếu từ khoá ảnh hoặc prompt chuyển động');
    const da = canh.find((c) => /\b(records?|charts?|solutions?|concepts?|ideas?|success)\b/i.test(c.truy ?? '')); if (da) loi.push(`từ khoá cảnh đa nghĩa / trừu tượng: "${da.truy}" — tả vật nhìn thấy được`); }
  if (x.mau === 'carousel') { const t = x.de as { trang?: { tieu_de?: string; truy?: string }[]; moc?: string }; const n = t.trang?.length ?? 0; if (n < 3 || n > 5) loi.push('carousel cần 3–5 trang ý'); if (t.trang?.some((p) => !p.tieu_de || !p.truy)) loi.push('mỗi trang cần ý + từ khoá ảnh'); if (!t.moc) loi.push('carousel thiếu câu móc trang 1'); }
  if (x.mau === 'binh-chon') { const t = x.de as { cau_hoi?: string; lua?: string[] }; if (!t.cau_hoi?.trim().endsWith('?')) loi.push('câu hỏi bình chọn phải kết bằng dấu hỏi'); if ((t.cau_hoi?.length ?? 0) > 200) loi.push('câu hỏi quá 200 ký tự'); const lua = t.lua ?? []; if (lua.length < 2 || lua.length > 4) loi.push('bình chọn cần 2–4 lựa chọn'); if (lua.some((l) => l.length > 25)) loi.push('lựa chọn quá 25 ký tự (giới hạn X)'); if (new Set(lua.map((l) => l.trim().toLowerCase())).size !== lua.length) loi.push('lựa chọn trùng nhau'); }
  if (x.mau === 'lac-loai') { const t = x.de as { giong?: string; khac?: string; hang?: number; cot?: number; vi_tri?: number }; if (!t.giong || !t.khac || t.giong === t.khac) loi.push('ô thường và ô khác phải khác nhau'); if ((t.giong?.length ?? 0) > 5 || (t.khac?.length ?? 0) > 5) loi.push('ô chữ tối đa 5 ký tự'); if ((t.vi_tri ?? 0) >= (t.hang ?? 3) * (t.cot ?? 3)) loi.push('vị trí ô khác ngoài lưới'); }
  if (x.mau === 'cai-nao-gia') { const t = x.de as { gia?: 'a' | 'b'; a?: { dong?: { co?: number }[] }; b?: { dong?: { co?: number }[] }; ly_do?: string[] }; const giaThe = t.gia === 'a' ? t.a : t.b, thatThe = t.gia === 'a' ? t.b : t.a; const co = new Set((giaThe?.dong ?? []).map((d) => d.co ?? 0).filter((c) => c > 0)); if (!co.size) loi.push('thẻ giả chưa đánh số dấu hiệu nào'); if ([...co].some((c) => c > (t.ly_do?.length ?? 0))) loi.push('số dấu hiệu vượt số lý do'); if ((thatThe?.dong ?? []).some((d) => (d.co ?? 0) > 0)) loi.push('thẻ thật không được có dấu hiệu'); }
  if (x.mau === 'cau-noi') { const t = x.de as { ngon_ngu?: string; cau?: { ban_ngu?: string; doc?: string; nghia?: string }[] }; const n = t.cau?.length ?? 0; if (n < 3 || n > 5) loi.push('câu nói cần 3–5 câu'); if (t.cau?.some((c) => !c.ban_ngu || !c.doc || !c.nghia)) loi.push('mỗi câu cần bản ngữ + cách đọc + nghĩa'); if (t.cau?.some((c) => /^[\x00-\x7F]*$/.test(c.ban_ngu ?? '') && !/^(spanish|french|german|italian|portuguese|indonesian|turkish|dutch)$/i.test(t.ngon_ngu ?? ''))) loi.push('bản ngữ chưa phải chữ của ngôn ngữ đó'); if (/^(vietnamese|english)$/i.test(t.ngon_ngu ?? '')) loi.push('ngôn ngữ phải là tiếng điểm đến, không phải tiếng Việt / Anh (khán giả nói tiếng Anh; 27/10 đề ratesbyroom ra tiếng Việt vì tên góc tiếng Việt)'); }
  if (x.mau === 'so-sanh') { const t = x.de as { trai?: { dong?: string[]; truy?: string }; phai?: { dong?: string[]; truy?: string } }; const a = t.trai?.dong?.length ?? 0, b = t.phai?.dong?.length ?? 0; if (a < 2 || a !== b) loi.push('so sánh cần 2–4 cặp dòng, hai bên bằng nhau'); if (!t.trai?.truy || !t.phai?.truy || t.trai.truy === t.phai.truy) loi.push('hai bên cần hai từ khoá ảnh khác nhau'); }
  if (x.mau === 'so-sanh' && (x.de as { tieu_de?: string }).tieu_de === undefined) loi.push('so sánh thiếu tiêu đề');
  loi.push(...loiTruyHinh(x.de));
  if (x.mau === 'lat-dap-an') { const t = x.de as { cau?: { khang_dinh?: string; ly_do?: string; truy?: string }[] }; const n = t.cau?.length ?? 0; if (x.dang_bai === 'dung-sai' ? n !== 3 : n !== 1) loi.push(x.dang_bai === 'dung-sai' ? 'đúng/sai cần đúng 3 câu' : `${x.dang_bai} cần đúng 1 câu`); if (t.cau?.some((c) => !c.khang_dinh || !c.ly_do || !c.truy)) loi.push('mỗi câu cần khẳng định + lý do + từ khoá ảnh'); if (t.cau?.some((c) => (c.khang_dinh?.length ?? 0) > 80)) loi.push('khẳng định quá 80 ký tự (khung 4 dòng)'); if (t.cau?.some((c) => (c.ly_do?.length ?? 0) > 100)) loi.push('lý do quá 100 ký tự'); }
  if (x.mau === 'top-n') { const t = x.de as { tieu_de?: string; muc?: { ten?: string; truy?: string }[] }; if (!t.tieu_de || !/\d/.test(t.tieu_de)) loi.push('tiêu đề top cần con số'); if (!t.muc || t.muc.length < 3 || t.muc.length > 5 || t.muc.some((m) => !m.ten || !m.truy)) loi.push('top cần 3–5 mục, mỗi mục có tên + từ khoá ảnh'); }
  if (x.mau === 'bai-anh') {
    if (!de.chu || de.chu.length < 20 || de.chu.length > 110) loi.push('chữ trên ảnh 20–110 ký tự');
    if (x.dang_bai === 'hai-lua-chon' && (de.lua?.length !== 2 || de.lua.some((v) => !v || v.length > 70))) loi.push('hai lựa chọn cần đúng 2 vế ≤ 70 ký tự');
    if (x.dang_bai === 'doan-nam-gia' && (!de.dap_an || de.dap_an.length > 24)) loi.push(`đoán cần đáp án ≤ 24 ký tự — dap_an ${de.dap_an ? `is ${de.dap_an.length} characters` : 'is empty'}: give ONLY the number / year / price itself (e.g. "$15 a day", "1987", "3 in 10"), max 20 characters, no sentence`);
  }
  return loi;
}
/** Cắt lựa chọn bình chọn quá 25 ký tự về ≤ 25, giữ nguyên ý: bỏ từ cuối thừa. Thuần — militarycalc 28/11/2026: 2/2 đề chết
 *  "lựa chọn quá 25 ký tự (giới hạn X)" sau 3 lượt dù prompt đã nói "under 25 characters" — mô hình rẻ vẫn viết dài, lỗi cắt được như gạch ngang dài. */
export const catLuaBinhChon = (de: Record<string, unknown>): void => {
  const lua = de.lua;
  if (!Array.isArray(lua)) return;
  de.lua = lua.map((l) => {
    if (typeof l !== 'string' || l.length <= 25) return l;
    let s = l.trim().slice(0, 25);
    if (!s.slice(0, -1).includes(' ') && s.length === 25) return s; // một từ dài: cứ cắt
    const cuoi = s.lastIndexOf(' ');
    s = cuoi > 8 ? s.slice(0, cuoi) : s; // giữ từ nguyên vẹn khi còn đuôi đáng kể
    return s.replace(/[\s,;:.\-–—]+$/, '');
  });
};

/** Thay gạch ngang dài (— –) trong mọi chuỗi của một giá trị JSON: giữa hai chữ số "2–4" → "2-4", còn lại → ", ". Thuần. */
export const boGachDai = <T,>(v: T): T => {
  if (typeof v === 'string') return v.replace(/(\d)\s*[—–]\s*(\d)/g, '$1-$2').replace(/\s*[—–]+\s*/g, ', ').replace(/^, |, $/g, '').replace(/,\s*([,.?!])/g, '$1') as T;
  if (Array.isArray(v)) return v.map(boGachDai) as T;
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, boGachDai(x)])) as T;
  return v;
};
export const slugDe =(dang: string, gocId: number, chu: string) => `${dang}-${gocId}-${chu.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').split('-').slice(0, 3).join('-')}`.slice(0, 60);

/** Máy KHÔNG có trang đích (Page cộng đồng: chó mèo, thể thao — 18/12/2026): bài tương tác thuần. Câu này ĐÈ các mô tả trường "invitation to the destination page" /
 *  "closing lines: brand and site" của khuôn JSON — không có site thì mô hình hay bịa tên miền. Bài ra mang dang.loai 'thuong' (rapDe) → Phòng Nội dung không đòi link. */
export const KHONG_DICH = 'There is NO website and NO destination page: this is a community Facebook Page. Never mention a website, a domain, a link, an app or a product to buy. Wherever a field asks for an invitation to the destination page, end instead with one short question that invites a comment, and closing lines (ket) invite a comment, a share with a friend or a follow, never a visit.';
/** Prompt hệ thống: luật chữ chung (giọng người thật, Phòng Nội dung) + mô tả sản phẩm + góc + dạng. */
export function vanHeThong(sp: SanPhamDe, dang_bai: string): string {
  return [`You write short social posts for "${sp.nhan}" (${sp.mo_ta}). ${sp.link ? `Destination page: ${sp.link}.` : KHONG_DICH} ${sp.ngon_ngu === 'vi' ? 'Audience market: Vietnam, Vietnamese.' : 'Audience market: US, English.'}`,
    ...(sp.ngon_ngu === 'vi' ? ['LANGUAGE: write every text field (hook, post text, on-screen lines) in natural Vietnamese with full diacritics, even where a field description says English. Only Pexels search queries stay in English.'] : []),
    'Rules (hard): plain human voice, concrete and specific, one useful thing per post; no hype, no superlatives, no hashtags, no em dashes (— or –), never these words: ' + TU_MAY.join(', ') + '.',
    'The hook must come from the ANGLE given (a real thing the audience says or faces), be a question or carry a number, and must not open with the brand name. Do not invent statistics, prices or testimonials.',
    // CHUẨN THU HÚT + GIỮ CHÂN cho MỌI dạng (anh 31/10/2026: "bài viết, post, video… đều phải có tính liên quan, có khả năng thu hút, giữ chân người dùng")
    'Stop the scroll in the first 2 seconds: speak straight to the viewer ("you", "your"), open a curiosity gap, a surprising contrast, a number or a "you vs them" comparison — never a soft intro like "Some people…" or "Do you want…". Keep them watching: short sentences, the payoff comes at the end, every line earns its place, end with one concrete next step.',
    ...(sp.phong_cach ? [`Visual style and tone of this brand (EVERY photo / video search query and every scene must fit it): ${sp.phong_cach}`] : []),
    `Post format: ${dang_bai}. Fill the schema exactly; empty strings / arrays where a field does not apply.`].join('\n');
}
/** CÂU MỞ ĐẦU LẶP của chính máy mà KHÔNG hook nào trong kho mở bằng nó (ratesbyroom-scam-or-real 29/11/2026: 36/128 tiêu đề mở "Scam or real?",
 *  12 câu nằm ngay trong lời nhắc "TITLES OF EARLIER POSTS" → mô hình rẻ học khung đó từ danh sách cấm, viết tiếp ở mọi dạng bài, Phòng Nội dung
 *  chặn "cùng khung" 3 lượt liền, lấp kho 0/10). Hook trong kho mở bằng cụm đó thì cụm đó là khung hợp lệ — không dặn. Thuần. */
export function moDauLaps(daDung: string[], hooks: HookQc[] = [], toiThieu = 5, toiDa = 3): { tu: string; so: number }[] {
  const chuan = (v: string) => v.toLowerCase().replace(/#\w+/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  const dau = (v: string) => chuan(v).split(' ').slice(0, 3).join(' ');
  const dem = new Map<string, { goc: string; so: number }>();
  for (const t of daDung) { const k = dau(t); if (k.split(' ').filter(Boolean).length < 3) continue;
    const c = dem.get(k) ?? { goc: String(t).trim().split(/\s+/).slice(0, 3).join(' '), so: 0 }; c.so++; dem.set(k, c); }
  const hookMo = new Set(hooks.map((h) => dau(h.chu)));
  // MỌI câu mở lặp, không chỉ câu đứng đầu (29/11/2026, ratesbyroom-scam-or-real #40800/#40801): dặn mỗi "Scam or real?" thì mô hình chuyển sang câu mở
  // quen thứ hai của máy ("Most people get this wrong." — 20+ tiêu đề) rồi ghép nó vào hook khác ngách, Phòng Nội dung chặn "cùng khung + khác ngách" tiếp.
  return [...dem.entries()].filter(([k, c]) => c.so >= toiThieu && !hookMo.has(k)).sort((a, b) => b[1].so - a[1].so).slice(0, toiDa).map(([, c]) => ({ tu: c.goc, so: c.so }));
}
export function moDauLap(daDung: string[], hooks: HookQc[] = [], toiThieu = 5): { tu: string; so: number } | null {
  return moDauLaps(daDung, hooks, toiThieu, 1)[0] ?? null;
}
export function vanNguoiDung(goc: GocDe, dang_bai: string, daDung: string[], ngonNgu: 'en' | 'vi' = 'en', hooks: HookQc[] = [], khung: Set<string> = new Set()): string {
  // Hook mà NGUYÊN CÂU đã là tiêu đề một bài có sẵn của máy → đánh dấu NGAY TRÊN DÒNG hook đó. Đoạn dưới dặn "dùng WORD FOR WORD" và dòng "Hooks already used"
  // là hai lời mời chép; mô hình rẻ chép y câu cũ rồi bị chặn "tiêu đề trùng" suốt 4 lượt (astrolas 27/11/2026: 0/2 đề, hai lượt đốt 117₫). Dấu nằm cùng dòng
  // hook thì lượt nào cũng thấy, không phụ thuộc nhánh KHOÁ — và đúng cho mọi máy, không riêng hook "kenh:".
  const td = (v: string) => v.toLowerCase().replace(/#\w+/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim(), daTieuDe = new Set(daDung.map(td));
  return [`ANGLE (${LOAI_VI[goc.loai] ?? goc.loai}): "${goc.ten}"${goc.mo_ta ? ` — ${goc.mo_ta}` : ''}.`,
    ngonNgu !== 'vi' && CHU_VIET.test(`${goc.ten} ${goc.mo_ta ?? ''}`) ? 'The angle above is an internal note in Vietnamese: translate its meaning and write EVERYTHING in English.' : '',
    `Format "${dang_bai}": ${MO_TA_DANG[dang_bai] ?? ''}`,
    hooks.length ? `PROVEN AD HOOKS (first lines of real ads that kept running for months — they work):\n${hooks.map((h) => `- [${h.id}] (${bangChungHook(h)}) "${h.chu}"${daTieuDe.has(td(h.chu)) ? ' [ALREADY USED as this machine\'s post title — keep this frame but CHANGE THE SUBJECT, never copy this sentence as the title]' : ''}${khung.has(h.id) ? ' [SAME FRAME AS AN EARLIER POST — this OVERRIDES the "word for word" rule below: still put this id in hook_qc, still keep its promise and its key words (at least 35% of its content words must appear in the title), but the SENTENCE SHAPE must differ — open with a question, a situation or a number, change who/what it is about, so it never reads as the earlier title with 2 words swapped]' : ''}`).join('\n')}\nHooks with an id starting "kenh:" are OUR OWN best videos: keep their frame word for word but change the specific subject (country, word, item, number) to this post's angle, never repeat the same title. Any hook marked ALREADY USED follows the same rule even without a "kenh:" id. For the rest, pick the ONE that best fits the angle and use it WORD FOR WORD as the hook (post title AND the on-screen line "moc" if the format has one — both are checked against the hook, a self-written moc is rejected; leave moc empty when the format allows it) — it has been proven for months, your rewrite has not. Edit ONLY when needed: remove a brand / app / advertiser name, flip his/her to fit the angle, or drop a claim our product cannot keep; then change the fewest words and keep its rhythm and its promise (never bolt the product or the angle onto it — the body of the post connects the hook to the angle). Put its id in hook_qc.` : '',
    // CÂU MỞ LẶP của chính máy (ratesbyroom-scam-or-real 29/11/2026: 36/128 tiêu đề mở "Scam or real?", 12 tên cũ nằm ngay trong lời nhắc
    // "TITLES OF EARLIER POSTS" → mô hình rẻ chép tiếp khung đó ở MỌI dạng bài, Phòng Nội dung chặn "cùng khung" 3 lượt liền, lấp kho 0/10).
    // Khung mở đầu lặp ≥5 lần mà KHÔNG hook nào trong kho mở bằng nó thì dặn thẳng: đừng mở bằng cụm đó.
    (() => { const ds = moDauLaps(daDung, hooks); if (ds.length) return ds.map((md) => `SENTENCE SHAPE: ${md.so} earlier posts of this machine start "${md.tu} …". Do NOT start the title the same way — open with a question, a situation or a number instead (the hook's promise and keywords still come first, the frame may differ).`).join('\n');
      return hooks.some((h) => !daTieuDe.has(td(h.chu))) && daDung.some((t) => /^Only ONE says [A-Z]+\./.test(t)) ? 'SENTENCE SHAPE: earlier posts of this machine all start "Only ONE says ___". Do NOT start the title the same way — open with a question, a situation or a number instead (the hook\'s promise and keywords still come first, the frame may differ).' : ''; })(),
    daDung.length ? `TITLES OF EARLIER POSTS (forbidden, do NOT copy or reuse any of these sentences as your title): ${daDung.slice(0, 12).map((t) => `"${t}"`).join('; ')}` : '',
    daDung.length ? `TITLE FRAME DIVERSITY: These are prior titles from the same channel. Do not reuse their rhetorical template, not just their exact words. In particular, avoid repeating openers like "What ... DON'T Want You to Know" or "Scam or real?"; make this title structurally distinct while staying faithful to the angle and chosen proven hook.\n${daDung.slice(0, 40).map((t) => `- "${t}"`).join('\n')}` : '',
    'Return the JSON now.'].filter(Boolean).join('\n');
}
const MO_TA_DANG: Record<string, string> = {
  'canh-dong': 'a calm 8-15s real scene video with ambient sound; one small hook line at the bottom that fits a quiet real scene (a feeling, a question, a situation from the angle) — never an on-screen task or puzzle instruction, nothing that is not in the footage; optional 1-2 closing lines (brand + site).',
  'giai-thich-giong': 'a 15-30s voice-over short in today\'s retention style: the first sentence IS the hook (shown huge mid-screen and read aloud in the first 2 seconds — straight to the viewer, curiosity gap / contrast / number / you vs them); then short punchy sentences that open a loop and pay it off near the end, one concrete next step; every sentence gets its own scene that SHOWS it in the brand visual style (never generic offices or paperwork); facts only from the product description.',
  'the-chu-tren-anh': 'one hook sentence placed on a real photo; the sentence IS the content.',
  'ai-con-nho': 'a nostalgic object/scene photo + one memory question the audience will answer in comments; the memory must connect to the angle (same need, same habit, earlier era); sub line = era/detail.',
  'doan-nam-gia': 'a guess question (year, price, count) on a photo; second image reveals the answer — the answer must be a real fact.',
  'hai-lua-chon': 'a dilemma from the angle + exactly two options A/B the audience picks between; the text invites them to choose.',
  'lam-tuong': 'ONE statement people in this angle commonly believe, then the flip: MYTH (false) or FACT (true) with one concrete reason; pick the belief that is most common in the angle.',
  'cau-do-meo': 'ONE classic-style riddle tied to the angle (object, place or habit of this audience), answer is a single everyday thing; no trick that needs a picture.',
  'dung-sai': 'THREE short statements about the angle, a mix of true and false, each flipped TRUE/FALSE with one concrete reason; the viewer keeps score.',
  'carousel': 'a swipeable list: page 1 hook, 3-5 pages each ONE concrete idea from the angle, last page a save-worthy takeaway; each page its own real photo.',
  'binh-chon': 'one poll question the audience of this angle actually argues about, 2-4 short options with no obviously right answer; the question stands alone as the post.',
  'vat-lac-loai': 'a grid of identical short tiles with one near-identical odd tile (letter, digit or 3-5 letter word); the hook ties the eye test to the angle.',
  'spot-the-fake': 'two samples of the same kind (email, text, listing, review, checkout page) side by side, one genuine and one scam built from the angle; the fake has 1-3 numbered red flags; made-up names only, no real brands.',
  'cau-noi-theo-nuoc': 'the audience is English-speaking travelers; pick the DESTINATION language implied by the angle (Japanese, Spanish, French, Italian, Thai, Korean, Portuguese, German, Indonesian…) — never Vietnamese or English (the angle text being in Vietnamese is an internal label, not the destination); one real situation from the angle in that country, 3-5 phrases a traveler says there (native script + romanization + meaning), polite register, in the order used.',
  'so-sanh': 'two sides of the angle set against each other (old vs new, A vs B, two places on one budget), 2-4 matched points each, one takeaway; both sides real and fair, no made-up numbers.',
  'top-n': 'a countdown list (3-5 items) answering the angle; each item is a real, specific thing with its own real-scene photo; #1 is the strongest; no made-up numbers.',
  'bai-link': 'a Facebook / X link post: the title is the hook, the post text gives ONE concrete thing to check or do from the angle, then invites the reader to the destination page (the link preview card shows under the post); one real photo.',
};

/** Ráp dòng nạp máy từ JSON mô hình trả. Thuần. */
export function rapDe(o: { sp: SanPhamDe; goc: GocDe; dang_bai: string; mau: MauMayDung; de: z.infer<typeof DeCanhSchema> | z.infer<typeof DeAnhSchema> | z.infer<typeof DeTopSchema> | z.infer<typeof DeLatSchema> | z.infer<typeof DeSoSanhSchema> | z.infer<typeof DeCauNoiSchema> | z.infer<typeof DeGiaSchema> | z.infer<typeof DeLacLoaiSchema> | z.infer<typeof DePollSchema> | z.infer<typeof DeCarouselSchema> | z.infer<typeof DeGiaiThichSchema>; chu: z.infer<typeof ChuDangSchema>; dich?: string | null; hook?: HookQc | null }): DeNapMay & { mau: MauMayDung } {
  const link = o.dich ?? o.sp.link, mota = !link || o.chu.description.includes(link) ? o.chu.description : `${o.chu.description.trim()} ${link}`;
  const laLink = (o.mau as string) === LAP_LINK;
  const de: Record<string, unknown> = laLink ? { loai: 'bai-link', link, truy: (o.de as unknown as z.infer<typeof DeLinkSchema>).truy }
    : o.mau === 'bai-anh'
    ? (() => { const d = o.de as z.infer<typeof DeAnhSchema>; return { kieu: KIEU_ANH[o.dang_bai] ?? 'the-chu-tren-anh', truy: d.truy, chu: d.chu, ...(d.phu ? { phu: d.phu } : {}), ...(o.dang_bai === 'hai-lua-chon' ? { lua: d.lua } : {}), ...(o.dang_bai === 'doan-nam-gia' && d.dap_an ? { dap_an: d.dap_an } : {}), nhan: o.sp.nhan }; })()
    : o.mau === 'giai-thich' ? (() => { const d = o.de as z.infer<typeof DeGiaiThichSchema>; return { truy: d.truy, moc: d.moc, loi: d.loi, ...(d.ket ? { ket: d.ket } : {}), canh: d.canh.map((c) => ({ truy: c.truy, prompt: c.prompt })) }; })()
    : o.mau === 'carousel' ? (() => { const d = o.de as z.infer<typeof DeCarouselSchema>; return { moc: d.moc, truy: d.truy, trang: d.trang.map((p) => ({ tieu_de: p.tieu_de, ...(p.chu ? { chu: p.chu } : {}), truy: p.truy })), ket: d.ket, nhan: o.sp.nhan }; })()
    : o.mau === 'binh-chon' ? (() => { const d = o.de as z.infer<typeof DePollSchema>; return { loai: 'binh-chon', cau_hoi: d.cau_hoi, lua: d.lua, ngay: d.ngay }; })()
    : o.mau === 'lac-loai' ? (() => { const d = o.de as z.infer<typeof DeLacLoaiSchema>; return { giong: d.giong, khac: d.khac, hang: d.hang, cot: d.cot, vi_tri: d.vi_tri, moc: d.moc, truy: d.truy, ...(d.ket?.length ? { ket: d.ket } : {}), am: d.am, nhan: o.sp.nhan }; })()
    : o.mau === 'cai-nao-gia' ? (() => { const d = o.de as z.infer<typeof DeGiaSchema>; const the = (m: z.infer<typeof MauGiaSchema>) => ({ gui: m.gui, dong: m.dong.map((x) => (x.co ? { t: x.t, co: x.co } : { t: x.t })) }); return { tieu_de: d.tieu_de, loai: d.loai, a: the(d.a), b: the(d.b), gia: d.gia, ly_do: d.ly_do, truy: d.truy, ...(d.ket?.length ? { ket: d.ket } : {}), am: d.am, nhan: o.sp.nhan }; })()
    : o.mau === 'cau-noi' ? (() => { const d = o.de as z.infer<typeof DeCauNoiSchema>; return { tinh_huong: d.tinh_huong, ngon_ngu: d.ngon_ngu, cau: d.cau, truy: d.truy, ...(d.ket?.length ? { ket: d.ket } : {}), am: d.am, nhan: o.sp.nhan }; })()
    : o.mau === 'so-sanh' ? (() => { const d = o.de as z.infer<typeof DeSoSanhSchema>; return { tieu_de: d.tieu_de, trai: d.trai, phai: d.phai, ...(d.ket_luan ? { ket_luan: d.ket_luan } : {}), ...(d.ket?.length ? { ket: d.ket } : {}), am: d.am, nhan: o.sp.nhan }; })()
    : o.mau === 'lat-dap-an' ? (() => { const d = o.de as z.infer<typeof DeLatSchema>; return { kieu: o.dang_bai, cau: d.cau.map((c) => ({ khang_dinh: c.khang_dinh, dung: c.dung, ly_do: c.ly_do, truy: c.truy })), ...(o.dang_bai === 'dung-sai' && d.tieu_de ? { tieu_de: d.tieu_de } : {}), ...(d.ket?.length ? { ket: d.ket } : {}), am: d.am, nhan: o.sp.nhan }; })()
    : o.mau === 'top-n' ? (() => { const d = o.de as z.infer<typeof DeTopSchema>; return { tieu_de: d.tieu_de, muc: d.muc.map((m) => ({ ten: m.ten, ...(m.chu ? { chu: m.chu } : {}), truy: m.truy })), ...(d.moc ? { moc: d.moc } : {}), ...(d.ket?.length ? { ket: d.ket } : {}), am: d.am, nhan: o.sp.nhan }; })()
    : (() => { const d = o.de as z.infer<typeof DeCanhSchema>; return { truy: d.truy, moc: d.moc, am: d.am, dai: d.dai, ...(d.ket?.length ? { ket: d.ket } : {}) }; })();
  // câu móc trên màn (moc) mô hình hay TỰ VIẾT (lạc loại / top-n: "Can you spot Q before Japan?") dù đã dặn giữ hook QC → Phòng Nội dung chặn "sửa quá xa hook QC gốc"
  // dù tiêu đề đạt (esimfares 10/11/2026: 4/7 bài hỏng cả 2 lượt). Gác bằng máy: moc lệch hook gốc thì thay bằng chính tiêu đề (dòng hook đã chọn). giai-thich giữ: moc phải = lời đọc đầu.
  if (o.hook && o.mau !== 'giai-thich' && typeof de.moc === 'string' && de.moc.trim() && loiHook([de.moc], o.hook.chu).length && !loiHook([o.chu.title], o.hook.chu).length) de.moc = o.chu.title;
  if (laLink) {   // bài link: không mẫu dựng (xuatVideo đi nhánh de.loai 'bai-link'), mau để trống — napVideo không nhận mẫu lạ
    const mota2 = o.chu.description.includes(link) ? o.chu.description : `${o.chu.description.trim()}\n\n${link}`;
    return { slug: slugDe('link', o.goc.id, o.chu.title), chu_de: o.goc.ten, de: de as never,
      dang: { loai: 'link', title: o.chu.title, description: mota2, link, nhom: 'Góc spy', dang_bai: o.dang_bai, goc: { sp: o.goc.sp, id: o.goc.id, loai: o.goc.loai, ten: o.goc.ten }, ...(o.hook ? { hook: { qc: o.hook.id, goc: o.hook.chu, page: o.hook.page, ngay: o.hook.ngay } } : {}) } as DeNapMay['dang'] } as unknown as DeNapMay & { mau: MauMayDung };
  }
  const title = o.hook && loiHook([o.chu.title], o.hook.chu).some((l) => l.includes('thêm con số')) ? o.hook.chu : o.chu.title;
  return { slug: slugDe(o.dang_bai, o.goc.id, (de.tieu_de as string | undefined) ?? (de.tinh_huong as string | undefined) ?? (de.cau_hoi as string | undefined) ?? ((de.cau as { khang_dinh: string }[] | undefined)?.[0]?.khang_dinh) ?? (de.moc as string | undefined) ?? (de.chu as string | undefined) ?? o.goc.ten), chu_de: o.goc.ten, mau: o.mau, de: de as never,
    // không trang đích → bài thường (dang.loai 'thuong', không khoá link): Phòng Nội dung cty cham-dang.mjs chặn link trong chữ thay vì đòi link
    dang: { title, description: mota, ...(link ? { link } : {}), nhom: 'Góc spy', ...(o.mau === 'binh-chon' ? { loai: 'poll', lua: (o.de as z.infer<typeof DePollSchema>).lua, ngay: (o.de as z.infer<typeof DePollSchema>).ngay } : !link ? { loai: 'thuong' } : {}), dang_bai: o.dang_bai, goc: { sp: o.goc.sp, id: o.goc.id, loai: o.goc.loai, ten: o.goc.ten }, ...(o.hook ? { hook: { qc: o.hook.id, goc: o.hook.chu, page: o.hook.page, ngay: o.hook.ngay } } : {}), ...(o.sp.book ? { book: o.sp.book } : {}) } as DeNapMay['dang'] };
}

/** Kết quả sinh đề: thành công có dòng nạp + tiền; thất bại có lý do + danh sách hook đã loại trong lượt (may-dung.mts cấm cho đề sau). */
export type KetSinhDe = { ok: true; de: DeNapMay & { mau: MauMayDung }; vnd: number; model: string; tokens: { in: number; out: number; vnd?: number } }
  | { ok: false; loi: string; vnd: number; bo?: string[] };

export interface ThamSinhDe { sp: SanPhamDe; goc: GocDe; dang_bai: string; dich?: string | null; daDung?: string[]; hooks?: HookQc[];
  /** BÀI CỦA TRANG ĐÍCH (15/12/2026, share bài blog Astrolas lên fb_link): tiêu đề + sapo của đúng bài mà `dich` trỏ tới. Có thì bài đăng phải nói về
   *  đúng bài đó và chỉ nói điều tóm tắt này nói; không có thì như cũ (bài theo góc, link về trang đích chung). */
  ve?: string | null;
  /** XÉT HOOK ĐÚNG NHƯ PHÒNG CHẤM trên đề vừa viết (tiêu đề + câu trên màn), trước khi trả đề đi dựng — trả lý do chặn hoặc null. Xem may-dung.mts › xetHookNhuCham. */
  xetHook?: (de: DeNapMay & { mau: MauMayDung }) => Promise<string | null>;
  /** hook đã bị Phòng Nội dung chặn ở một đề khác trong cùng lượt — không đưa vào kho lần này (xem may-dung.mts). */
  bo?: string[] }

/** Sinh một đề (gọi mô hình, tối đa 2 lượt nếu lượt đầu sai luật). Trả dòng nạp + tiền. */
export async function sinhDe(o: ThamSinhDe): Promise<KetSinhDe> {
  const mau = o.dang_bai === LAP_LINK ? (LAP_LINK as MauMayDung) : MAU_CUA_DANG[o.dang_bai]; if (!mau || (o.dang_bai !== LAP_LINK && !MAU_SINH.has(mau))) return { ok: false, loi: `dạng ${o.dang_bai} chưa có mẫu sinh đề`, vnd: 0 };
  // không kho hook QC = bài chắc chắn SỬA LẠI (cham-dang luật 8 "thiếu dang.hook") → từ chối trước khi tốn tiền (sidecue 12/11/2026)
  if (!o.hooks?.length) return { ok: false, loi: 'không có hook QC spy nào đưa vào — bài hook tự viết bị Phòng Nội dung chặn', vnd: 0 };
  const { sinhJson } = await import('./claude');
  const schema = z.object({ de: o.dang_bai === LAP_LINK ? DeLinkSchema : mau === 'giai-thich' ? DeGiaiThichSchema : mau === 'bai-anh' ? DeAnhSchema : mau === 'top-n' ? DeTopSchema : mau === 'lat-dap-an' ? DeLatSchema : mau === 'so-sanh' ? DeSoSanhSchema : mau === 'cau-noi' ? DeCauNoiSchema : mau === 'cai-nao-gia' ? DeGiaSchema : mau === 'lac-loai' ? DeLacLoaiSchema : mau === 'binh-chon' ? DePollSchema : mau === 'carousel' ? DeCarouselSchema : DeCanhSchema, chu: ChuDangSchema, hook_qc: z.string().optional().describe('id of the proven ad hook you adapted (empty if none were given)') });
  // hook_qc TUỲ CHỌN: mô hình rẻ hay bỏ sót trường này → cổng AI coi "thiếu khuôn .hook_qc", mọi tuyến hỏng, lấp kho 0/6 (examweight 18/11/2026).
  // Thiếu mã thì maHookKhop tự suy hook theo tiêu đề, lượt sau khoá hook gần nhất — kiemDe vẫn chặn khi không khớp hook nào.
  // tiền: ckey báo VNĐ thật (tokens.vnd); không báo (Anthropic trực tiếp, hoặc ckey thiếu x_ckey.cost — 27/10 nhật ký ghi 0₫) thì ƯỚC theo token × bảng giá (26.000₫/$)
  let vnd = 0, loiCu: string[] = [], hookCu: HookQc | null = null, khoaTruoc = false, epNguyen = false; const tk = { in: 0, out: 0 }, boHook = new Set<string>(o.bo ?? []), daEpNguyen = new Set<string>();
  // hook đã thành nguyên văn tiêu đề một bài có sẵn của máy → không đưa vào kho lượt này (examweight 12/11/2026: kho 2 hook, mô hình chép "EMT exams humbling everyone."
  // = tiêu đề đã có, 3 lượt đều "tiêu đề trùng", 3/5 bài kẹt). Bỏ hết thì vẫn giữ kho cũ để không mất hook.
  const tdChuan = (v: string) => v.toLowerCase().replace(/#\w+/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim(), daCo = new Set((o.daDung ?? []).map(tdChuan));
  // KHUNG LỪA ĐẢO KHÔNG MƯỢN CHO BÀI KHÔNG PHẢI TIN LỪA (ratesbyroom-scam-or-real 29/11/2026: hook kenh:59 là nguyên câu tiêu đề video thắng của kênh,
  // "Scam or real? This WhatsApp message says …" — khung của DẠNG tin lừa. Máy đưa nó cho bài bình chọn và bài link, tiêu đề nào cũng chép khung đó:
  // 28/80 tiêu đề gần nhất mở bằng "Scam or real" → Phòng Nội dung chặn "cùng khung", làm lại 3 lượt vẫn kẹt. Dạng khác scam-or-real thì bỏ hook mang khung lừa
  // trước khi đưa mô hình, để nó buộc phải bám hook của đúng dạng bài.
  const camKhung = new Set<string>();
  if (mau !== 'scam-or-real') for (const h of o.hooks ?? []) if (/\bscam\s+or\s+real\b/i.test(h.chu)) camKhung.add(h.id);
  const hookTrung = (o.hooks ?? []).filter((h) => daCo.has(tdChuan(h.chu)));
  if (hookTrung.length < (o.hooks ?? []).length) for (const h of hookTrung) boHook.add(h.id);
  // còn hook KHÁC dùng được thì mới bỏ hook mang khung lừa; kho chỉ có nó thì vẫn để (sinhDe tự dặn đổi câu mở) — không để máy chết "hết hook" vì luật mới
  if ((o.hooks ?? []).some((h) => !camKhung.has(h.id) && !tuMayDe(h.chu).length)) for (const id of camKhung) boHook.add(id);
  // KHÔNG bỏ khỏi kho: hook "kenh:" chính là khung đã thắng của máy, bỏ đi thì mô hình không còn hook nào để chọn (front-porch 28/11/2026 lượt 2: khai mã
  // không có trong danh sách → "chưa chọn hook QC gốc"). Chỉ ĐÁNH DẤU trên dòng hook để prompt dặn đổi cấu trúc câu.
  const tenGan = (o.daDung ?? []).slice(0, 80);
  const khungId = new Set((o.hooks ?? []).filter((h) => !boHook.has(h.id) && khuonTrung(h.chu, tenGan)).map((h) => h.id));
  // CÒN HOOK KHÁC KHUNG thì bỏ hook mà chính câu của nó đã cùng khung với tên gần đây (15/12/2026, esimfares: dặn "đổi cấu trúc câu" không đủ — luật giữ ≥35% chữ hook
  // kéo tiêu đề về đúng khung cũ, 3 lượt đều "cùng khung" ở mọi dạng bài). Kho chỉ toàn hook cùng khung thì vẫn để như cũ (đánh dấu + dặn đổi câu).
  if ((o.hooks ?? []).some((h) => !boHook.has(h.id) && !khungId.has(h.id) && !tuMayDe(h.chu).length)) { for (const id of khungId) boHook.add(id); khungId.clear(); }
  for (let lan = 0; lan < 4; lan++) {
    // đã KHOÁ vào một hook mà vẫn trượt "sửa quá xa" → hook đó không hợp góc (ratesbyroom 12/11/2026: "Is PayLater Travel a scam?" khoá vẫn giữ 33%,
    // top-n-40712 kẹt) → bỏ hook đó, lượt sau mở lại phần kho còn lại (trượt nữa thì khoá hook kế), không khoá mãi một câu không bám được.
    // KHÔNG bỏ khóa sau MỘT lượt "sửa quá xa / chưa chọn hook": mã đã có bản dựng riêng (tachTieuDe) thì giữ hook đó, lượt sau ép dùng bản dựng.
    // Bản cũ bỏ hook ngay → mô hình chọn hook khác, lại sửa xa, 4 lượt cạn mà không đưa nổi một tiêu đề bám hook (militarycalc so-sanh-43006, 28/11/2026).
    // cuuKhoa = bản dựng bằng mã (tachTieuDe) hoặc nguyên câu hook đã cắt về câu móc hợp trần (cauHook) — luôn nằm trong 25–110 ký tự.
    // epLan = lượt TRƯỚC bị chấm "hook nhạt" → lượt này đang ÉP dùng gần NGUYÊN câu hook gốc (hook đã qua Ngọc lúc lọc kho).
    // Lượt ÉP không được để bản dựng bằng mã (tachTieuDe: "Most people get this wrong: …" + cột chữ cắt dần) đè lên câu hook:
    // bản cắt lửng giữa câu bị chấm "hook nhạt (câu bị cắt lửng…)" lần 2 → máy tưởng hook hỏng, bỏ hook → "hết hook QC dùng được"
    // dù kho còn hook hợp lệ (ratesbyroom-scam-or-real #40792, 29/11/2026: 1 đề chết vì vòng nhạt → cắt lửng → nhạt → bỏ hook).
    const epLan = epNguyen;
    const tachKhoa = hookCu ? tachTieuDe(hookCu.chu, o.daDung ?? []) : null;
    // Lượt ÉP chép NGUYÊN câu hook; chỉ hook dài quá trần 110 ký tự mới dùng bản cắt (nếu không tiêu đề vượt trần, kiemDe đòi viết lại).
    const cuuKhoa = epLan ? (hookCu && hookCu.chu.length > 110 ? tachKhoa ?? (cauHook(hookCu.chu) || null) : null)
      : (tachKhoa ?? (hookCu ? cauHook(hookCu.chu) || null : null));
    if (khoaTruoc && hookCu && loiCu.some((l) => /sửa quá xa|chưa chọn hook/.test(l)) && !cuuKhoa) { boHook.add(hookCu.id); hookCu = null; loiCu = loiCu.filter((l) => !/sửa quá xa|chưa chọn hook/.test(l)); }
    // trượt "sửa quá xa": mô hình rẻ cầm cả kho thì không bám (esimfares 10/11/2026: hook kênh "Landing in Italy? Do this before your plane touches down"
    // → viết "Set this up before takeoff", giữ 17%, 2/3 bài kẹt cả 2 lượt) → lượt sau khoá vào ĐÚNG hook đã chọn + đưa nguyên câu làm khuôn, thêm một lượt.
    // TIÊU ĐỀ TRÙNG với chính câu hook (hook "kenh:" = tiêu đề video thắng của kênh, LUÔN trùng) cũng phải KHOÁ vào hook đó như "sửa quá xa":
    // trước đây trượt trùng chỉ dặn lại câu cũ 4 lượt, mô hình chép y nguyên câu hook → lấp kho 0/2 (astrolas 27/11/2026). Khoá rồi thì lượt sau
    // vào nhánh "hook ĐÃ là tiêu đề" bên dưới: giữ khung + nhịp, ĐỔI chủ thể, không được chép.
    // hook đang khoá mang khung lừa mà bài KHÔNG phải tin lừa → thôi khoá vào nó (lượt này chọn hook đúng dạng), nhưng KHÔNG bỏ khỏi kho:
    // kho chỉ có nó thì vẫn phải dùng (luật 393-394), bỏ đi là chết "hết hook" (ratesbyroom-scam-or-real #40792, 29/11/2026).
    if (hookCu && camKhung.has(hookCu.id)) { hookCu = null; khoaTruoc = false; epNguyen = false; }
    const xa: boolean = !!hookCu && (epNguyen || loiCu.some((l) => /sửa quá xa|chưa chọn hook/.test(l))
      || (loiCu.some((l) => /tiêu đề trùng|cùng khung/.test(l)) && (daCo.has(tdChuan(hookCu.chu)) || khoaTruoc))), khoConLai = (o.hooks ?? []).filter((h) => !tuMayDe(h.chu).length && !boHook.has(h.id)),
      // Khi mọi hook còn lại đã từng là tiêu đề, không được bỏ kho rồi kết luận 0 đề: dùng lại một hook đó làm khuôn đổi vài từ.
      // Lượt khóa + ghepHook ở dưới sẽ giữ đủ chữ hook và tạo tiêu đề mới, thay vì để mô hình sửa xa rồi bị mắc lại.
      // hook đang khoá mà mang khung lừa (dạng bài không phải tin lừa) → không khoá vào nó nữa; kho cạn thì bỏ hook, để lần sau nhận hook đúng dạng.
      // Lượt ÉP mà hook khoá mang khung lừa thì QUAY VỀ kho còn lại, không để [] → "hết hook QC dùng được" oan (ratesbyroom-scam-or-real
      // #40792 dung-sai / #40759 lam-tuong, 29/11/2026: kho chỉ còn 1 hook kênh mang khung scam-or-real, lượt ép chết vì danh sách rỗng dù còn hook khác).
      hooksLuot: HookQc[] = xa ? (hookCu && !camKhung.has(hookCu.id) ? [hookCu as HookQc] : khoConLai.filter((h) => !camKhung.has(h.id)))
        : (khoConLai.length ? khoConLai : hookTrung.filter((h) => !tuMayDe(h.chu).length && !camKhung.has(h.id)));
    khoaTruoc = xa; epNguyen = false;
    // kho lọc hết trong lượt (hook trùng tiêu đề / mang từ máy / đã bị chặn) → kiemDe bỏ qua luật hook, rapDe không gắn hook, bài ra "thiếu dang.hook"
    // (sidecue 12/11/2026: spot-the-fake-40162-…-emails làm lại vẫn SỬA LẠI) → dừng, không dựng bài chắc chắn bị chặn
    if (!hooksLuot.length) return { ok: false, loi: `hết hook QC dùng được cho đề này${loiCu.length ? ` (lần trước: ${loiCu.join('; ')})` : ''}`, vnd, bo: [...boHook] };
    const r = await sinhJson({ schema, system: vanHeThong(o.sp, o.dang_bai), user: vanNguoiDung(o.goc, o.dang_bai, o.daDung ?? [], o.sp.ngon_ngu ?? 'en', hooksLuot, khungId) + (o.ve ? `\nDESTINATION ARTICLE: the link under this post opens exactly this article, so the post must be about this article's topic and may state only what this summary states (no extra claims, numbers or names). Speak to a general reader curious about this article's topic; take only the hook sentence from the angle and do NOT name or address the angle's persona or audience in the post text: ${o.ve}` : '') + (loiCu.length ? `\nPrevious attempt was rejected: ${loiCu.join('; ')}. Fix these.${xa ? (daCo.has(tdChuan((hookCu as HookQc).chu))
        // LƯỢT KHOÁ vào hook mà NGUYÊN CÂU hook đã là tiêu đề một bài có sẵn (hook "kenh:" = video thắng của chính kênh, bao giờ cũng là tiêu đề bài cũ) → KHÔNG
        // được dặn "chép nguyên câu": mô hình chép y nguyên, Phòng Nội dung chặn "tiêu đề trùng" cả 3 lượt, lấp kho 0/2 (astrolas 27/11/2026,
        // "This powerful blueprint holds the hidden secrets…"). Dặn giữ khung + nhịp nhưng ĐỔI chủ thể để ra tiêu đề mới — đúng luật trùng tiêu đề bên dưới.
        ? ` The hook "${(hookCu as HookQc).chu}" is ALREADY the published title of one of this machine's posts, so the title must NOT be that sentence. Keep the hook's frame, rhythm and promise, but swap the specific subject (the person, the object of the promise, the number or the time window) so the new title reads as a different post. hook_qc must be "${(hookCu as HookQc).id}".`
        : ` The title AND any on-screen hook line must be this exact sentence: "${(hookCu as HookQc).chu}". Copy it, swapping at most 2-3 words (the country, item or number) to fit the angle; keep every other word and the punctuation. hook_qc must be "${(hookCu as HookQc).id}".`) : ''}` : '')
      // kho chỉ còn hook mà NGUYÊN CÂU đã là tiêu đề một bài có sẵn (militarycalc 17/11/2026: Ngọc giữ 1/87, "Your orders came through. Now the clock starts." đã dùng
      // → mọi đề chép nguyên câu, lấp kho 0/6) → nói thẳng câu đó đã dùng, bắt đổi 2-3 từ; dặn "copy it" mà không nói điều này thì mô hình chép y nguyên.
      + (hooksLuot.some((h) => daCo.has(tdChuan(h.chu))) ? `\nThese hook sentences are ALREADY the exact title of an earlier post, so the title must NOT equal them: ${hooksLuot.filter((h) => daCo.has(tdChuan(h.chu))).map((h) => `"${h.chu}"`).join(', ')}. Keep the hook's structure but swap 2-3 words (the role, the number, the moment, the place) so the title is new.` : ''), ten: 'de_bai' });
    if (!r.ok) return { ok: false, loi: r.loi, vnd, bo: [...boHook] };

    // gạch ngang dài là lỗi CHỮ thuần, máy tự thay được (militarycalc 18/11/2026: --sinh-kho binh-chon 2/3 đề chết "đề sai luật sau 3 lượt: gạch ngang dài"
    // dù prompt đã cấm — mô hình rẻ vẫn viết, mỗi lượt sửa lại đốt một lượt gọi) → thay trên MỌI chuỗi của đề trước khi kiemDe, không xin mô hình viết lại.
    r.data = boGachDai(r.data);
    // TỪ KHOÁ ẢNH XIN MÀN HÌNH / THIẾT BỊ là lỗi CHỮ, sửa bằng mã trước kiemDe (29/11/2026 ratesbyroom-scam-or-real #40799 top-n: cả 3 lượt chết
    // "từ khoá ảnh xin màn hình / thiết bị (\"hotel booking confirmation screen laptop\")" — mô hình rẻ tả đúng cảnh nhưng viết thành thiết bị, đốt cả lượt gọi).
    r.data = boTuThietBi(r.data);
    if (mau === 'binh-chon') catLuaBinhChon(r.data.de as Record<string, unknown>); // lựa chọn quá 25 ký tự là lỗi cắt được — không đốt lượt gọi (28/11/2026)
    vnd += r.tokens.vnd ?? giaChuCents(r.model, r.tokens.in, r.tokens.out) * 260; tk.in += r.tokens.in; tk.out += r.tokens.out;
    // lượt KHOÁ = kho chỉ còn đúng một hook: mô hình rẻ vẫn khai trống / sai mã, hoặc tự viết tiêu đề (militarycalc 12/11/2026 top-n-42942: kho 3 hook,
    // cả 4 lượt "chưa chọn hook QC gốc") → máy tự gắn mã hook đã khoá; tiêu đề lệch hook thì dùng NGUYÊN VĂN câu hook (trừ khi trùng tiêu đề đã có).
    if (xa && hookCu) {
      const hc = hookCu;
      if (loiHook([r.data.chu.title], hc.chu).length && !daCo.has(tdChuan(hc.chu))) {
        // epLan = lượt ÉP vì lần trước bị chấm "hook nhạt": phải dùng NGUYÊN câu hook (đã qua Ngọc lọc kho).
        // Trước đây lượt ÉP vẫn bị bản cắt bằng mã (tachTieuDe) đè lên: câu ghép "Most people get this wrong: …" cắt ở cột chữ
        // bị chấm lại "hook nhạt (câu bị cắt lửng giữa chừng)" → máy bỏ hook → "hết hook QC dùng được" dù kho còn hook hợp lệ
        // (ratesbyroom-scam-or-real #40792, 29/11/2026). Lượt ÉP giờ chép nguyên câu hook, chỉ hook quá trần 110 mới dùng bản cắt.
        // Trước khi chép nguyên câu hook: bản dựng bằng mã (đổi câu mở, giữ nguyên phần lời hứa) vừa giữ ≥35% chữ hook vừa KHÔNG cùng khung với tên cũ —
        // chép nguyên câu thì rơi vào "tiêu đề cùng khung" của chính khuôn hook đó (militarycalc so-sanh-43006: hook "How Should You Factor In a Pension…" trùng khuôn 5 từ liền với tên cũ).
        r.data.chu.title = (cuuKhoa && !daCo.has(tdChuan(cuuKhoa))) ? cuuKhoa : hc.chu;
      }
      // MÁY GHÉP TIÊU ĐỀ khi hook (đã là tiêu đề một bài cũ nên không chép được) bị mô hình viết lệch — chạy cho CẢ hai lỗi: "sửa quá xa" (giữ <35% chữ hook)
      // và "tiêu đề trùng" (chép đúng câu cũ). Câu hook nhiều vế → ghép vế (ghepHook, esimfares 19/11/2026); hook MỘT câu (không có vế sau) → ghepHook trả rỗng,
      // nên lấy đoạn đầu hook dài DẦN + vế đầu câu MÔ TẢ (hoặc tiêu đề) mô hình vừa viết, dừng ở bản ĐẦU TIÊN giữ ≥35% chữ hook, 25–110 ký tự, chưa từng dùng.
      // astrolas 27/11/2026: hook "This powerful blueprint holds the hidden secrets to your Divine Destiny." là tiêu đề bài 967, mô hình viết lại giữ 29% → 0/2 đề.
      const ghepMoi = (): string | null => ghepTieuDe(hc.chu, [r.data.chu.title, String(r.data.chu.description ?? '')], o.daDung ?? []);
      if (daCo.has(tdChuan(r.data.chu.title))) {
        const g = ghepMoi(); if (g) r.data.chu.title = g;
        else { loiCu.push(`tiêu đề trùng một bài có sẵn của máy và ghép hook không ra bản mới: "${r.data.chu.title}"`); continue; }
      } else if (loiHook([r.data.chu.title], hc.chu).length) { const g = ghepMoi(); if (g) r.data.chu.title = g; }
      // mã hook phải có trong kho lượt này: mô hình rẻ hay trả rỗng / viết tên hook thay vì mã → gán mã đã khoá.
      // Không gán thì kiemDe báo "chưa chọn hook QC gốc" và lượt sau BỎ hook này (astrolas 27/11/2026: ghép được tiêu đề vẫn 0/2 đề vì lỗi này).
      // Gán SAU khi ghép: ghepHook tách tiêu đề ở dấu câu đầu, mã hook đứng trước không ảnh hưởng — nhưng giữ thứ tự cũ để lỗi cũ không đổi nghĩa.
      if (!timHook(hooksLuot, r.data.hook_qc)) r.data.hook_qc = hc.id;
    }
    let maHook = maHookKhop(hooksLuot, r.data.hook_qc, r.data.chu.title); hookCu = timHook(hooksLuot, maHook) ?? hookCu;
    // mô hình không khai mã hook nào trong kho (bỏ trống / tự viết hook) → lượt sau KHOÁ vào hook gần tiêu đề nhất, đưa nguyên câu làm khuôn
    // (militarycalc 12/11/2026: kho còn 1 hook, 3 lượt đều "chưa chọn hook QC gốc", bài lam-tuong-42929 kẹt SỬA LẠI)
    if (!hookCu && hooksLuot.length) hookCu = [...hooksLuot].sort((a, b) => giuHook(r.data.chu.title, b.chu) - giuHook(r.data.chu.title, a.chu))[0]!;
    // Khi mô hình trả mã rỗng/sai và tiêu đề không khớp đủ để maHookKhop suy ra, hookCu vẫn được chọn gần nhất.
    // Đồng bộ mã với hookCu để kiemDe và rapDe không nhận mã ngoài danh sách (lam-tuong 163451, 14/12/2026).
    if (!timHook(hooksLuot, maHook) && hookCu) maHook = hookCu.id;
    // TIÊU ĐỀ MÔ HÌNH VIẾT LỆCH HOOK / RƠI VÀO KHUÔN CŨ / QUÁ NGẮN QUÁ TRẦN → dựng lại bằng mã TRƯỚC khi ráp bài, để dang.hook và dang.title cùng trỏ MỘT hook.
    // Bản dựng giữ NGUYÊN câu hook làm phần lời hứa (≥35% chữ hook) và chỉ đổi câu mở → không "sửa quá xa", không cùng khuôn với tên cũ.
    // Phải chạy SAU khi biết hook thật của lượt (maHookKhop + suy theo tiêu đề): bản cũ chạy trước, khoá vào hook của LƯỢT TRƯỚC — lượt này mô hình đổi hook khác
    // thì bản dựng cũ vô hiệu, tiêu đề lệch hook mới rồi kẹt cả chuỗi (militarycalc so-sanh-43006, 28/11/2026: 4 lượt, "Every month you reuse an old pay result…"
    // giữ 22% chữ so với hook "More is more. 💰 Every month a claim goes unfiled…").
    if (hookCu) {
      const khoaCuoi = epLan ? null : tachTieuDe(hookCu.chu, o.daDung ?? []) ?? (cauHook(hookCu.chu) || null);
      const lechCuoi = r.data.chu.title.length > 110 || r.data.chu.title.length < 25 || loiHook([r.data.chu.title], hookCu.chu).length > 0 || !!khuonTrung(r.data.chu.title, (o.daDung ?? []).slice(0, 80)) || catLung(r.data.chu.title, hookCu.chu);
      if (khoaCuoi && lechCuoi && !daCo.has(tdChuan(khoaCuoi))) {
        r.data.chu.title = khoaCuoi; r.data.hook_qc = hookCu.id;
        // Hook khoá từ lượt TRƯỚC có thể không còn trong kho lượt này (kho đổi theo boHook) → kiemDe báo "chưa chọn hook QC gốc" dù tiêu đề bám đúng hook.
        // Đưa lại hook đó vào danh sách của lượt để tiêu đề và mã hook cùng một nguồn (militarycalc so-sanh-43006 lượt sau bản vá đầu, 28/11/2026).
        if (!timHook(hooksLuot, hookCu.id)) hooksLuot.push(hookCu);
        maHook = hookCu.id;
      }
    }
    const de = rapDe({ sp: o.sp, goc: o.goc, dang_bai: o.dang_bai, mau, de: r.data.de, chu: r.data.chu, dich: o.dich, hook: timHook(hooksLuot, maHook) });
    // lượt KHOÁ ở trên gán tiêu đề / moc = NGUYÊN câu hook QC, mà câu QC gốc hay có gạch dài (lượt sau 0be6a7dd7 vẫn 2/6 đề chết "gạch ngang dài") → thay lần nữa trên bài đã ráp
    de.dang.title = boGachDai(de.dang.title); de.dang.description = boGachDai(de.dang.description); de.de = boGachDai(de.de);
    if (mau === 'binh-chon') catLuaBinhChon(de.de as unknown as Record<string, unknown>); // đề đã ráp lại phải cắt lần nữa (hook ghép có thể thêm chữ)
    loiCu = kiemDe({ mau, dang_bai: o.dang_bai, de: de.de as unknown as Record<string, unknown>, title: de.dang.title ?? '', description: de.dang.description ?? '', nhan: o.sp.nhan, ngon_ngu: o.sp.ngon_ngu, hooks: hooksLuot, hook_qc: maHook });
    // tiêu đề trùng bài có sẵn của máy = Phòng Nội dung chặn chống spam → sinh lại ngay ở đây (31/10/2026: hook video thắng chép nguyên văn trùng chính video đó)
    const chuanTd = (v: string) => v.toLowerCase().replace(/#\w+/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
    if ((o.daDung ?? []).some((t) => chuanTd(t) === chuanTd(de.dang.title ?? ''))) { loiCu.push(`tiêu đề trùng một bài có sẵn của máy: "${de.dang.title}" — KHÔNG dùng lại câu này, kể cả khi chép từ hook; viết tiêu đề khác hẳn (đổi con số, đối tượng, tình huống) mà vẫn giữ ý hook`);
      // trùng tiêu đề mà còn hook khác trong kho → bỏ hook vừa dùng, mở kho phần còn lại (militarycalc 17/11/2026 dung-sai-42960: mô hình bám một hook đã từng thành
      // tiêu đề "Your orders came through. Now the clock st…", 4 lượt đều viết lại đúng câu cũ → lượt lấp kho 0/6). Hết hook khác thì giữ, chỉ dặn đổi câu.
      const hd = timHook(hooksLuot, maHook) ?? hookCu;
      if (hd && camKhung.has(hd.id)) { boHook.add(hd.id); hookCu = null; khoaTruoc = false; }
      // hook kế cũng NGUYÊN CÂU là tiêu đề cũ thì đổi sang nó cũng chỉ trùng lại (astrolas 27/11/2026: 0/2 đề) → giữ hook hiện tại để lượt sau KHOÁ + dặn đổi chủ thể,
      // thay vì xả hết 4 lượt đi thử lần lượt các câu đã dùng. Chỉ bỏ hook hiện tại khi còn hook KHÁC chưa từng là tiêu đề.
      if (hd && (o.hooks ?? []).some((h) => h.id !== hd.id && !boHook.has(h.id) && !tuMayDe(h.chu).length && !daCo.has(tdChuan(h.chu)))) { boHook.add(hd.id); hookCu = null; khoaTruoc = false; }
    }
    // CÙNG KHUNG TÊN (Phòng Nội dung cham-dang 6b / soatKhuonDaDuyet, 28/11/2026): Jaccard ≥ 0.6 hoặc chung ≥ 5 từ liền với 80 tên trước. Trước đây máy sinh
    // chỉ kiểm TRÙNG Y HỆT → đề "Ever had that night before the NREMT where your brain just... freezes?" lọt qua, bị chặn rồi kẹt vì vòng --lam-lai-sua cũng không nhận
    // (examweight 28/11/2026, 15 bài cùng lỗi). Chặn ngay trước khi dựng, bắt viết lại tiêu đề KHÁC KHUÔN, không đốt tiền dựng một bài chắc SỬA LẠI.
    // 80 tên GẦN NHẤT như phòng chấm (cham-dang.mjs soatKhuonDaDuyet: id < v.id desc limit 80) → daDung xếp mới→cũ.
    const khungCu = khuonTrung(de.dang.title ?? '', (o.daDung ?? []).slice(0, 80));
    if (khungCu) {
      // Mô hình rẻ không đổi được cấu trúc câu khi hook + 38 tiêu đề cũ cùng một khuôn → viết bằng CODE, không đốt thêm lượt AI.
      const hd = timHook(hooksLuot, maHook) ?? hookCu;
      const tdMoi = hd && !camKhung.has(hd.id) ? tachTieuDe(hd.chu, o.daDung ?? []) : null;
      if (tdMoi) {
        de.dang.title = tdMoi;
        loiCu = kiemDe({ mau, dang_bai: o.dang_bai, de: de.de as unknown as Record<string, unknown>, title: de.dang.title, description: de.dang.description ?? '', nhan: o.sp.nhan, ngon_ngu: o.sp.ngon_ngu, hooks: hooksLuot, hook_qc: hd!.id });
        if (!loiCu.length) return { ok: true, de, vnd, model: r.model, tokens: { ...tk, vnd } };
      }
      loiCu.push(`tiêu đề cùng khung với một bài cũ của máy: "${khungCu}" — KHÔNG chỉ đổi vài chữ, hãy đổi tình huống / đối tượng / câu cú cho khác hẳn mà vẫn bám hook QC`);
      // KHÔNG bỏ hook chỉ vì TIÊU ĐỀ sai khung: hook vẫn hợp góc, cái sai là câu mô hình viết (ratesbyroom-scam-or-real 29/11/2026: 3 lượt
      // liền mỗi lượt bỏ một hook vì tiêu đề cùng khung → kho 4 hook bị bỏ sạch → "hết hook QC dùng được", lấp kho 0/10 dù kho còn hook tốt).
      // Chỉ bỏ khi chính câu hook là thứ gây trùng (nguyên câu đã là tiêu đề cũ) hoặc hook mang khung lừa của dạng bài khác.
      if (hd && camKhung.has(hd.id)) { boHook.add(hd.id); hookCu = null; khoaTruoc = false; }
      else if (hd && daCo.has(tdChuan(hd.chu))) { boHook.add(hd.id); hookCu = null; khoaTruoc = false; }
      else if (hd) { hookCu = hd; khoaTruoc = true; }   // khoá lại đúng hook để lượt sau chép gần nguyên câu, đổi câu mở
      continue;
    }
    // HOOK XÉT NHƯ LÚC CHẤM (12/11/2026, ratesbyroom "Booking a hotel in Osaka? Check prices first." lọc kho qua, bài sửa thành "…for two? Check prices first." bị chặn
    // "khác ngách + hứa sai" — lỗi đã báo sửa 2 lần vẫn quay lại): lọc kho xét CÂU GỐC, phòng chấm xét TIÊU ĐỀ ĐÃ SỬA → hai khoá sổ, Ngọc xét lại từ đầu, kết luận lật.
    // Xét ngay đề vừa viết bằng đúng đầu vào của phòng chấm (sổ xet-hook.json dùng chung → lúc chấm đọc lại đúng kết luận này): bị chặn thì bỏ hook đó, viết lại với hook khác,
    // không dựng một bài chắc chắn SỬA LẠI.
    if (!loiCu.length && o.xetHook) {
      const chan = await o.xetHook(de);
      // "nhạt" mà hook GỐC đã qua Ngọc lúc lọc kho = mô hình viết lại thành câu hướng dẫn chung chung, không phải hook xấu (saidly 13/11/2026: kho 4 hook,
      // mỗi đề cấm cả 4 vì tiêu đề viết lại "nhạt" → --sinh-kho 0/5) → lần đầu KHOÁ vào chính hook đó, chép gần nguyên câu; nguyên câu vẫn nhạt mới bỏ hook.
      const hn: HookQc | null = timHook(hooksLuot, maHook) ?? hookCu;
      if (chan && hn && /nhạt/.test(chan) && !daEpNguyen.has(hn.id)) { daEpNguyen.add(hn.id); hookCu = hn; epNguyen = true; khoaTruoc = false;
        loiCu = [`Phòng Nội dung chấm tiêu đề vừa viết là hook nhạt: ${chan} — tiêu đề phải gần NGUYÊN VĂN câu hook QC gốc đã chọn`]; continue; }
      if (chan) { const h = hn; if (h) boHook.add(h.id); hookCu = null; khoaTruoc = false;
        loiCu = [`Phòng Nội dung chặn hook vừa dùng: ${chan} — KHÔNG dùng hook đó; chọn hook KHÁC trong danh sách, hợp đúng việc thương hiệu làm, không hứa điều thương hiệu không có`]; continue; }
    }
    if (!loiCu.length) return { ok: true, de, vnd, model: r.model, tokens: { ...tk, vnd } };
  }
  return { ok: false, loi: `đề sai luật sau 3 lượt: ${loiCu.join('; ')}`, vnd, bo: [...boHook] };
}

export const BinhLuanSchema = z.object({
  chu: z.string().describe('Facebook comment, English, 1-2 short sentences, 40-200 characters (hard limit: never over 200), reacting to one specific fact or detail in the post'),
  ly: z.string().describe('the specific post detail this comment responds to, short Vietnamese note'),
});
/** Tiêu đề bình luận: không trả tiêu đề đã biết là trùng; nếu mọi câu trùng thì báo hết phương án. */
export function tieuDeBinhLuan(chu: string, daDung: string[]): string | null {
  const chuan = (x: string) => x.replace(/^\s*comment\s*:\s*/i, '').toLowerCase().replace(/#\w+/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  const daDungChuan = daDung.map(chuan);
  const hopLe = (t: string) => {
    const k = chuan(t);
    const giongMo = daDungChuan.some((cu) => {
      const tu = k.split(/\s+/).filter((x) => x.length > 1), cuTu = cu.split(/\s+/).filter((x) => x.length > 1);
      return tu.length >= 5 && cuTu.length >= 5 && tu.slice(0, 5).join(' ') === cuTu.slice(0, 5).join(' ');
    });
    return !daDungChuan.some((cu) => cu === k) && !giongMo;
  };
  const noiDung = chu.replace(/^\s*comment\s*:\s*/i, '').trim();
  // Không dùng nội dung nguồn làm tiêu đề dự phòng: câu mở đầu nguồn thường bị nhiều bình luận nhắc lại,
  // khiến tiêu đề trùng dù phần bình luận và góc phản hồi khác nhau. Nếu mọi câu đều trùng thì để máy sinh lại.
  const cau = noiDung.split(/(?<=[.!?])\s+/u).map((x) => x.replace(/\s+/g, ' ').trim()).filter(Boolean);
  for (const c of cau) {
    const ung = `Comment: ${c}`.slice(0, 110).trim();
    if (hopLe(ung)) return ung;
  }
  // Lời bình đôi khi chỉ có một câu dài: quét các câu con theo dấu phẩy để tránh giữ nguyên khuôn câu mở.
  for (const c of noiDung.split(/[,;:]/u).map((x) => x.replace(/\s+/g, ' ').trim()).filter((x) => x.length >= 20)) {
    const ung = `Comment: ${c}`.slice(0, 110).trim();
    if (hopLe(ung)) return ung;
  }
  return null;
}
export function coCamBinhLuan(chu: string): boolean {
  const s = chu.normalize('NFKC');
  return /(?:https?:\/\/|www\.)\S+/i.test(s)
    || /(?:^|\s)#[\p{L}\p{N}_]+/u.test(s)
    || /(?:^|\s)@[\p{L}\p{N}_.]+/u.test(s)
    || /\b(?:subscribe|follow)\s+(?:me|my|our|us|here)\b|\bvisit\s+(?:my|our)\s+(?:page|profile|website|channel|link)\b|\bmy channel\b/i.test(s);
}
/** Viết lại bình luận xã hội text-only. Không phải mẫu video: giữ đúng bài gốc, không link / hashtag / mention / quảng cáo. */
export async function vietBinhLuan(o: { sp: SanPhamDe; bai: string; baiCu: string; gopY?: string | null }): Promise<{ ok: true; chu: string; vnd: number; model: string } | { ok: false; loi: string; vnd: number }> {
  const { sinhJson } = await import('./claude');
  const system = `You write ONE Facebook comment as a genuine reader of a post about ${o.sp.mo_ta}. Write in English, 1-2 short sentences, 40-200 characters.

Sentence 1 must do BOTH: (a) name ONE concrete thing from the post — the actual place, carrier, price, phone setting or moment, so a reader knows exactly which post you are on — and (b) show your own reaction to it in first person (surprise, a memory, relief, doubt, a firm opinion). Not a summary of the post, not neutral paraphrasing.

Sentence 2 must END inside the character limit with a real question that another traveler could answer from their own trip, or a short opinion someone would want to argue with. The question or the opinion is REQUIRED on every comment — a comment that just states a point and stops is rejected.

Use only facts stated in the post. Do not invent numbers, prices, dates or results. Never leave a placeholder like [0] or NAME in the text. Short clear sentences joined by periods or commas only: no hyphens or dashes used to join clauses, no links, hashtags, @mentions, calls to follow or visit, generic praise, ads, or emojis beyond one. Return JSON {"chu":"...","ly":"..."}.`;
  const r = await sinhJson({ schema: BinhLuanSchema, ten: 'viet_binh_luan', max_tokens: 250, system,
    user: `Post text:\n${o.bai.slice(0, 1800)}\n\nRejected comment (write a different angle, do not copy it):\n${o.baiCu.slice(0, 400)}${o.gopY ? `\n\nEditor feedback to fix: ${o.gopY}` : ''}` });
  if (!r.ok) return { ok: false, loi: r.loi, vnd: 0 };
  const chu = boGachDai(r.data.chu.trim()).replace(/\s+-+\s+/g, ', '); // gạch nối ASCII " - " cũng nối mệnh đề: đổi thành phẩy TRƯỚC khi kiểm, đừng đốt lượt gọi đã trả tiền vì một cái gạch
  const loi = [
    ...(CHU_VIET.test(chu) ? ['comment contains Vietnamese — write entirely in English'] : []),
    ...(chu.length < 40 || chu.length > 200 ? [`độ dài bình luận ${chu.length} (cần 40-200)`] : []),
    ...(coCamBinhLuan(chu) ? ['bình luận có link, hashtag, mention hoặc lời mời'] : []),
    ...(/[—–]|\s-\s/.test(chu) ? ['có gạch nối hoặc gạch ngang dài giữa câu'] : []),
    ...(/\[\d+\]|\{\d+\}/.test(chu) ? ['còn placeholder trong bình luận'] : []),
    ...(chu === o.baiCu.trim() ? ['bình luận mới trùng bản cũ'] : []),
  ];
  const vnd = r.tokens.vnd ?? giaChuCents(r.model, r.tokens.in, r.tokens.out) * 260;
  return loi.length ? { ok: false, loi: loi.join('; '), vnd } : { ok: true, chu, vnd, model: r.model };
}

// ── BÀI VIẾT (Quora trả lời…, followup #1470 — anh 28/10/2026 "không tốn token gọi mày"): cùng đường chữ AI rẻ (sinhJson, ckey Haiku) như đề video.
// Máy chỉ VIẾT chữ; tìm câu hỏi thật (br, iMac) + nạp (nap-bai.mjs dungDong → studio --nap) + chấm (Phòng Nội dung kiem-bai) + đăng (dang-may) là các khâu sẵn có.
export const TuKhoaSchema = z.object({ tu_khoa: z.array(z.string().describe('a short English Quora search query (3-7 words) a real person in this angle would type')).min(2).max(3) });
export const VietBaiSchema = z.object({
  tra_loi: z.string().describe('The Quora answer, English, 1100-2200 characters and never over 2400 characters, plain human voice. Open with the direct answer in one sentence, then 3-5 short paragraphs or a short numbered list with concrete specifics, one round-number worked example if numbers matter, and a 3-4 item "quick self-check" list. Near the end, optionally include the token {LINK} exactly once only when one of the listed site pages directly answers or usefully extends this specific question; omit it when no page fits. The machine replaces the token with the destination URL. No em dashes, no hashtags, no headings, no made-up statistics.'),
  trang: z.string().describe('the ONE site page URL from the list given that directly fits this answer, copied exactly; empty string when no page is a useful destination'),
  truy: z.string().describe('3-6 English words for a real stock photo that fits the answer (Pexels search), no brand names'),
});
/** Kiểm câu trả lời trước khi nạp (đúng các chặn cứng của Phòng Nội dung + link đích). Thuần. */
export function kiemBaiViet(chu: string, link?: string): string[] {
  const loi: string[] = [], t = chu.toLowerCase();
  if (chu.length < 1100 || chu.length > 2400) loi.push(`độ dài ${chu.length} ký tự (cần 1100-2400)`);
  if (link && !chu.includes(link)) loi.push('thiếu link đích đúng như đưa (kèm UTM)');
  if (/[—–]/.test(chu)) loi.push('có gạch ngang dài');
  const tm = TU_MAY.filter((w) => new RegExp(`(^|[^a-z])${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}($|[^a-z])`).test(t)); if (tm.length) loi.push(`từ máy: ${tm.join(', ')}`);
  if (/(^|\s)#\w+/.test(chu)) loi.push('có hashtag');
  if (CHU_VIET.test(chu)) loi.push('có chữ tiếng Việt — viết toàn bộ bằng tiếng Anh');
  return loi;
}
const giaVnd = (r: { model: string; tokens: { in: number; out: number; vnd?: number } }) => r.tokens.vnd ?? giaChuCents(r.model, r.tokens.in, r.tokens.out) * 260;
/** 2-3 câu tìm Quora cho một góc (một lượt mô hình). */
// 19/11/2026 (ratesbyroom-scam-or-real: 3/3 bài Quora SỬA LẠI "link gượng ép, lạc đề"): góc spy rộng (đổi điểm thẻ, giá OTA, phí ẩn) → câu tìm chung chung
// → câu hỏi Quora không trang nào của site trả lời được → link cuối bài luôn lạc đề. Câu tìm giờ nhắm câu hỏi mà MỘT trang thật của site (tệp sự thật › Site pages) giúp được.
export async function tuKhoaQuora(o: { sp: SanPhamDe; goc: GocDe; suThat?: string | null }): Promise<{ ok: true; tu_khoa: string[]; vnd: number } | { ok: false; loi: string; vnd: number }> {
  const { sinhJson } = await import('./claude');
  const trang = dongTrangSuThat(o.suThat ?? null);
  const r = await sinhJson({ schema: TuKhoaSchema, ten: 'tu_khoa', max_tokens: 300, system: `You help "${sp_ten(o.sp)}" find real Quora questions its US audience asks.`,
    user: `ANGLE (${LOAI_VI[o.goc.loai] ?? o.goc.loai}): "${o.goc.ten}" (internal label, may be Vietnamese). Topic of the product: ${o.sp.mo_ta}.${trang.length ? `\nThe answer will link to one of these site pages, so each query must find a question where one page below directly helps the asker (the angle seen through that page's topic, not the angle in general):\n${trang.join('\n')}` : ''}\nGive 2-3 English search queries.` });
  // bỏ dấu nháy: puzzle-books sinh-bai.mjs nhét câu tìm vào chuỗi JS 'location.assign(…)' — "won't" làm vỡ lệnh br eval, cả lượt dừng (19/11/2026)
  return r.ok ? { ok: true, tu_khoa: r.data.tu_khoa.map(boNhayTuKhoa), vnd: giaVnd(r) } : { ok: false, loi: r.loi, vnd: 0 };
}
const sp_ten = (sp: SanPhamDe) => sp.nhan || sp.ten;
/** Viết câu trả lời Quora cho câu hỏi thật + góc; sai luật thì viết lại một lần. */
/** Trang đích các trang của site khai trong tệp sự thật (dòng "- https://… — …" dưới "## Site pages"). Thuần. */
/** Câu tìm Quora không dấu nháy / ngoặc kép (won't → wont). Thuần. */
export const boNhayTuKhoa = (q: string) => q.replace(/['’‘"“”`\\]/g, '').replace(/\s+/g, ' ').trim();
/** Các dòng trang đích kèm mô tả ("https://… — …") dưới "## Site pages" của tệp sự thật. Thuần. */
export const dongTrangSuThat = (suThat: string | null) => (suThat?.split(/^## Site pages/m)[1] ?? '').split('\n').filter((l) => /^- https?:\/\//.test(l)).map((l) => l.slice(2).trim());
export const trangSuThat = (suThat: string | null) => (suThat?.split(/^## Site pages/m)[1] ?? '').split('\n').map((l) => l.match(/^- (https?:\/\/\S+)/)?.[1]).filter((x): x is string => !!x);
/** Gắn UTM của bài vào một trang (giữ query sẵn có). Thuần. */
export const ganUtm = (trang: string, utm: string) => `${trang}${trang.includes('?') ? '&' : '?'}${utm}`;
/** Viết câu trả lời Quora. suThat = tệp sự thật đã kiểm của máy (apps/xuong-video/su-that/<máy>.md): mô hình CHỈ dùng số liệu / quy định trong đó, thiếu thì chỉ cách tra — mô hình rẻ viết số liệu sai (28/10: trần Legacy '75% sau 30 năm'). */
export async function vietBai(o: { sp: SanPhamDe; goc: GocDe; cauHoi: string; link: string; utm?: string; suThat?: string | null; gopY?: string | null }): Promise<{ ok: true; tra_loi: string; truy: string; link: string; vnd: number; model: string } | { ok: false; loi: string; vnd: number }> {
  const { sinhJson } = await import('./claude');
  const system = [
    // 18/11/2026: Phòng Nội dung trả SỬA LẠI vì né câu hỏi ("name some places" mà không gọi tên), link lạc đề, thiếu ví dụ cụ thể → luật cứng cho mọi máy
    'Answer the EXACT thing asked: if it asks to name places/tools/options, name 2-4 real, well-known ones; if it asks how something works, explain the mechanism plainly. Never dodge the core question.',
    'Never say you are an AI or that you lack personal experience, points, trips or cases (no "I don\'t have personal..."); write the example as a typical case ("A common case: ...").',
    'Include one concrete worked example or real-life scenario. If and only if one listed site page directly answers or usefully extends THIS question, add a natural closing sentence explaining what the reader can check there; otherwise end with a useful takeaway and do not mention a site or link. Vary the closing wording and sentence structure from answer to answer. Never force a link when the page is only loosely related.',`You answer Quora questions as an experienced, helpful person who also runs "${sp_ten(o.sp)}" (${o.sp.mo_ta}). Audience: US, English.`,
    'Rules (hard): answer the question first and fully, be concrete and accurate, never invent statistics, prices, laws or testimonials; if a number depends on the reader, explain how to work it out with a round-number example labelled as an example.',
    'Cover every major variant that changes the answer (old vs new system, with vs without dependents, by state or country…) — leaving one out makes readers calculate wrong. State deadlines and conditions exactly; if unsure of an exact rule, say what to check and where instead of guessing.',
    'Plain human voice, no hype, no em dashes (— or –), no hashtags, no headings, never these words: ' + TU_MAY.join(', ') + '.',
    'Do not use {LINK} unless a listed site page directly answers or usefully extends this exact question. If a page fits, use the token exactly once near the end and make the surrounding sentence specific to this question; if no page fits, omit the token entirely. Do not write any URL yourself.',
    ...(o.suThat ? ['VERIFIED FACTS (use ONLY these for rules, rates, numbers and deadlines; if the question needs something not listed, tell the reader where to check it officially instead of stating it):', o.suThat] : [])].join('\n');
  const trangs = trangSuThat(o.suThat ?? null);
  let vnd = 0, loiCu: string[] = [];
  for (let lan = 0; lan < 2; lan++) {
    const r = await sinhJson({ schema: VietBaiSchema, ten: 'viet_bai', max_tokens: 1100, system,   // ~2.200 ký tự ≈ 600 token + JSON; trần token là giá ước của cổng tiền
      user: `Quora question: "${o.cauHoi}"\nAngle to lean on (internal label, may be Vietnamese): "${o.goc.ten}".${trangs.length ? `\nSite pages to choose from for "trang": ${trangs.join(' | ')}` : ''}${o.gopY ? `\nAn editor rejected the previous version of this answer. Fix every point: ${o.gopY}` : ''}${loiCu.length ? `\nPrevious attempt was rejected: ${loiCu.join('; ')}. Fix these.` : ''}\nReturn the JSON now.` });
    if (!r.ok) return { ok: false, loi: r.loi, vnd };
    vnd += giaVnd(r);
    const coLink = r.data.tra_loi.split('{LINK}').length === 2 && trangs.includes(r.data.trang);
    const link = coLink && o.utm ? ganUtm(r.data.trang, o.utm) : coLink ? r.data.trang : '';
    const chu = link ? r.data.tra_loi.trim().replace('{LINK}', link) : r.data.tra_loi.trim().replaceAll('{LINK}', '');
    loiCu = [...kiemBaiViet(chu, link), ...(r.data.tra_loi.includes('{LINK}') && !coLink ? ['token {LINK} chỉ được dùng đúng một lần khi trang đích thực sự hợp câu hỏi'] : []), ...(r.data.tra_loi.split('{LINK}').length > 2 ? ['token {LINK} phải có tối đa một lần'] : [])];
    if (!loiCu.length) return { ok: true, tra_loi: chu, truy: r.data.truy, link, vnd, model: r.model };
  }
  return { ok: false, loi: `câu trả lời sai luật sau 2 lượt: ${loiCu.join('; ')}`, vnd };
}

// ── BÀI SUBSTACK (19/11/2026, kho social:kho|militarycalc|substack): máy có nền substack trong xv_may.dang nhưng sinh-bai.mjs chỉ viết Quora → kho Substack
// luôn 0 bài. Cùng đường chữ AI rẻ + tệp sự thật; máy dựng HTML (h1 · em phụ đề · ảnh thật · h2 + đoạn) để nap-bai.mjs nạp như mọi bài .html.
// Khuôn theo chuẩn Phòng Nội dung (kiem-bai mayDo + skill copywriting/bai-giu-nguoi-doc): 7/7 bài đầu KHÔNG DUYỆT vì thiếu cảnh mở, video nhúng, FAQ,
// >300 chữ mỗi khối hình, ví dụ là chữ trơn, thiếu phần "nếu đã lỡ" → mô hình trả từng khối riêng, máy xếp khối + chèn 3 ảnh / 1 video / khung ví dụ.
export const VietBaiDaiSchema = z.object({
  tieu_de: z.string().describe('article headline, English, 45-90 characters, specific, a real question or promise the reader cares about, no clickbait'),
  phu_de: z.string().describe('one-sentence subtitle, 80-160 characters'),
  canh: z.string().describe('opening SCENE, 3-5 sentences written to the reader as "you" (second person, never she/he): where you are, what notice or number you just saw, how you feel. Starts with "Imagine" or a time of day. No definitions, no personal names'),
  hua: z.string().describe('one sentence right after the scene promising what the reader will be able to do after reading, and in how many minutes'),
  // 19/11/2026 (astrolas 6-7/10 SỬA LẠI cả lô: "chỉ 1 khung ví dụ, các mục toàn chữ giải thích"): mỗi mục một khung nhìn thấy được, máy dựng thành blockquote.mock
  muc: z.array(z.object({ h2: z.string().describe('section heading written as an informative sentence, not a label like "Common mistakes"'), doan: z.array(z.string()).min(2).max(4).describe('short paragraphs, plain text, no markdown; mix one short punchy sentence into longer ones'),
    khung: z.array(z.string()).max(4).optional().describe('2-4 short lines shown in a framed box under this section: the exact words a reader sees (a line of a pay statement, a notice, a text message, a reading, a before/after row), one of them in quotes; concrete, never abstract') })).min(3).max(4)
    .describe('body sections in order: the direct answer; how it works; why sensible people still get pulled in or get it wrong (the psychology: wanting control when anxious, confirmation bias…); common mistakes where EVERY mistake gets its own one-line concrete mini example'),
  // 19/11/2026: checklist viết trong đoạn bị dính thành một dòng → Phòng Nội dung SỬA LẠI; tách trường riêng, máy dựng danh sách ô tick
  checklist: z.array(z.string().describe('one short action the reader can tick, starts with a verb')).min(4).max(6),
  vi_du: z.object({ tieu_de: z.string().describe('label marked as a sample, by role never by a personal name, like "Sample case: an E-6 with 20 years"'), dong: z.array(z.string()).min(3).max(6).describe('lines of ONE concrete worked case with real specific values of this topic, each line short like a statement row ("High-3 average: $5,000", "Sun: Taurus, 10th house"), no abstract steps; one line is a quoted sentence the person actually read or said, in quotes') }),
  neu_da_lo: z.object({ h2: z.string().describe('heading starting with "If you already" (e.g. "If you already signed your retirement paperwork")'), doan: z.array(z.string()).min(1).max(4).describe('2-4 short paragraphs, each ONE concrete step in time order (first today, then this week, then before the deadline), calm tone') }),
  // 19/11/2026: câu hỏi có/không làm mô hình rẻ mở "Yes." rồi giải thích ngược lại (militarycalc dai-42971, astrolas dai-41253) → chỉ hỏi How/What/When…, máy chặn câu có/không
  faq: z.array(z.object({ hoi: z.string().describe('a question people search, phrased with How / What / When / Which / Where / Why, never a yes/no question'), dap: z.string().describe('2-3 sentences, the first sentence is the direct answer, the rest adds a condition or where to check') })).min(3).max(4),
  dan_cta: z.string().optional().describe('one sentence placed right before the mid-article button: why trying the tool on your own numbers settles the worry just described'),
  ket: z.string().describe('closing paragraph, 2-3 short sentences, no repetition, contains the token {LINK} exactly once, saying why that page helps this reader, and plainly disclosing that you run that site (and that it is free if it is)'),
  trang: z.string().describe('the ONE site page URL from the list given that best fits, copied exactly; empty string if no list was given'),
  truy: z.array(z.string().describe('3-6 English words for a real landscape stock photo (Pexels search), no brand names')).length(3).describe('three DIFFERENT photo searches for three images placed through the article'),
  video: z.string().describe('a YouTube search query (4-8 words) for a short explainer video on this exact topic, e.g. "military retirement pay high-3 explained"'),
});
export type BaiDai = z.infer<typeof VietBaiDaiSchema>;
const thoatHtml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
/** HTML bài Substack: cảnh mở · lời hứa · ảnh 1 · mục 1-2 · khung ví dụ (class mock) · video · mục còn lại · ảnh 2 · "nếu đã lỡ" · ảnh 3 · FAQ · kết + nút CTA.
 *  {LINK} thành thẻ a + chữ link thuần (nap-bai lấy link đích từ chữ). Thuần. */
export function htmlBaiDai(d: Pick<BaiDai, 'tieu_de' | 'phu_de' | 'canh' | 'hua' | 'muc' | 'vi_du' | 'neu_da_lo' | 'faq' | 'ket' | 'checklist' | 'dan_cta'>, link: string, anh: string[], video: string | null): string {
  const ds = d.checklist?.length ? `<h2 id="quick-checklist">Your quick checklist</h2><div class="mock checklist" role="group" aria-label="Interactive checklist"><ul>${d.checklist.map((x, i) => `<li><label><input type="checkbox" id="check-${i + 1}"> ${thoatHtml(x.trim())}</label></li>`).join('')}</ul></div>` : '';
  const L = thoatHtml(link), t = (x: string) => thoatHtml(x.trim()).split('{LINK}').join(`<a href="${L}">${L}</a>`), p = (x: string) => `<p>${t(x)}</p>`;
  const img = (i: number) => anh[i] ? `<p><img src="${thoatHtml(anh[i]!)}" alt="${thoatHtml(d.tieu_de.trim())} (${i + 1})"></p>` : '';
  const khung = (k?: string[]) => (k?.filter((x) => x.trim()).length ?? 0) >= 2 ? `<blockquote class="mock">${k!.filter((x) => x.trim()).map(p).join('')}</blockquote>` : '';
  const muc = (m: { h2: string; doan: string[]; khung?: string[] }, id?: number) => `<h2${id ? ` id="section-${id}"` : ''}>${thoatHtml(m.h2.trim())}</h2>${m.doan.map(p).join('')}${khung(m.khung)}`;
  const mucLuc = `<nav class="table-of-contents" aria-label="Table of contents"><strong>In this guide</strong><ol>${d.muc.map((m, i) => `<li><a href="#section-${i + 1}">${thoatHtml(m.h2.trim())}</a></li>`).join('')}<li><a href="#quick-checklist">Quick checklist</a></li></ol></nav>`;
  // dòng ví dụ trùng nhãn / trùng nhau bị bỏ (19/11/2026: "Sample case: an E-7…" in hai lần liên tiếp, Phòng Nội dung trừ điểm)
  const chuan = (x: string) => x.trim().toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim(), thay = new Set([chuan(d.vi_du.tieu_de)]);
  const dongVd = d.vi_du.dong.filter((x) => { const k = chuan(x); if (!k || thay.has(k)) return false; thay.add(k); return true; });
  const vd = `<blockquote class="mock"><p><strong>${thoatHtml(d.vi_du.tieu_de.trim())}</strong></p>${dongVd.map(p).join('')}</blockquote>`;
  const vid = video ? `<p><iframe src="https://www.youtube.com/embed/${thoatHtml(video)}" title="${thoatHtml(d.tieu_de.trim())} video" width="560" height="315" allowfullscreen></iframe></p><p>Video: <a href="https://www.youtube.com/watch?v=${thoatHtml(video)}">https://www.youtube.com/watch?v=${thoatHtml(video)}</a></p>` : '';
  return `<article><h1>${thoatHtml(d.tieu_de.trim())}</h1><p><em>${thoatHtml(d.phu_de.trim())}</em></p>\n${p(d.canh)}${p(d.hua)}${mucLuc}${img(0)}\n`
    + d.muc.slice(0, 2).map((m, i) => muc(m, i + 1)).join('\n') + `\n${vd}\n${vid}\n${d.dan_cta?.trim() ? p(d.dan_cta) : ''}<p><a class="cta" href="${L}">Try it free on your own case</a></p>\n` + d.muc.slice(2).map((m, i) => muc(m, i + 3)).join('\n') + `\n${ds}\n${img(1)}\n${muc(d.neu_da_lo)}\n${img(2)}\n`
    + `<h2>Questions people ask</h2>${d.faq.map((f) => `<h3>${thoatHtml(f.hoi.trim())}</h3>${p(f.dap)}`).join('')}\n${p(d.ket)}<p><a class="cta" href="${L}">Open the free tool</a></p></article>`;
}
/** Mọi chữ của bài (để kiểm luật / độ dài). Thuần. */
export const chuBaiDai = (d: Pick<BaiDai, 'tieu_de' | 'phu_de' | 'canh' | 'hua' | 'muc' | 'vi_du' | 'neu_da_lo' | 'faq' | 'ket' | 'checklist' | 'dan_cta'>) =>
  [d.tieu_de, d.phu_de, d.canh, d.hua, ...d.muc.flatMap((m) => [m.h2, ...m.doan, ...(m.khung ?? [])]), ...(d.checklist ?? []), ...(d.dan_cta ? [d.dan_cta] : []), d.vi_du.tieu_de, ...d.vi_du.dong, d.neu_da_lo.h2, ...d.neu_da_lo.doan, ...d.faq.flatMap((f) => [f.hoi, f.dap]), d.ket].join('\n\n');
/** Câu hỏi FAQ dạng có/không (Does / Is / Can …) — trả về các câu vi phạm. Thuần. */
export const faqCoKhong = (faq: { hoi: string; dap?: string }[]) => faq.filter((f) => /^(does|do|is|are|can|could|will|would|should|shall|has|have|was|were|did|am|may|must)\b/i.test(f.hoi.trim())
  || /^(yes|no)\b/i.test(String(f.dap ?? '').trim())).map((f) => f.hoi.trim());
/** Kiểm bài Substack (chặn cứng như kiemBaiViet, độ dài bài dài). Thuần. */
export function kiemBaiDai(chu: string, link: string): string[] {
  const loi = kiemBaiViet(chu, link).filter((x) => !x.startsWith('độ dài'));
  if (/\$\s*_{2,}|_{4,}/.test(chu)) loi.push('ví dụ còn ô trống / số tiền chưa điền');
  if (chu.length < 3500 || chu.length > 12000) loi.push(`độ dài ${chu.length} ký tự (cần 3500-12000)`);
  return loi;
}
/** Viết một bài Substack cho một góc; sai luật thì viết lại một lần. Ảnh (Pexels) + video (YouTube) do người gọi tìm theo truy / video. */
export async function vietBaiDai(o: { sp: SanPhamDe; goc: GocDe; link: string; utm?: string; suThat?: string | null; tieuDeCu?: string[] }): Promise<({ ok: true; link: string; vnd: number; model: string } & BaiDai) | { ok: false; loi: string; vnd: number }> {
  const { sinhJson } = await import('./claude');
  const system = [`You write Substack articles as an experienced, helpful person who also runs "${sp_ten(o.sp)}" (${o.sp.mo_ta}). Audience: US, English.`,
    'Rules (hard): answer the reader\'s real question first and fully, concrete and accurate, never invent statistics, prices, laws or testimonials; numbers that depend on the reader get a round-number example labelled as an example.',
    'Cover every variant that changes the answer. State deadlines and conditions exactly; if unsure of a rule, say what to check and where.',
    'Plain human voice, no hype, no em dashes (— or –), no hashtags, no markdown, never these words: ' + TU_MAY.join(', ') + '.',
    'Put the token {LINK} exactly once, only in "ket", in a sentence that says why that page helps this reader (do not write any URL yourself).',
    'Readers arrive from social media on a phone: open with a concrete scene (not a definition), keep paragraphs to 2-4 sentences, make the example visible as short pay-statement-like lines, include a section for readers who already made the decision or mistake, and FAQ answers that each add something new.',
    'The opening must not repeat the same promise or outcome in two consecutive sentences. Write one clear promise after the scene, then move directly into the answer.',
    'The title and opening hook must make the reader stop: the title must contain a direct question with a question mark, an exclamation mark, or a concrete number, and the opening scene must be a specific situation the reader can recognize. Do not open with a generic definition or broad claim.',
    'Every body section shows, not only tells: give it a "khung" box with the exact lines the reader would see (statement rows, a notice, a message), so no section is only explanation.',
    'Every FAQ question must start with How, What, When, or Which, and every FAQ answer must add information without starting with Yes or No. Do not use Does, Is, Can, Could, Will, Would, Should, Has, Have, Was, Were, Did, Am, May, or Must as the first word of a question.',
    // 19/11/2026 (astrolas substack, Phòng Nội dung 6/10 SỬA LẠI): ví dụ là các bước trừu tượng, thân bài kể giá gói / tính năng → luật chung mọi máy
    'Never use personal first names (no "Maya", "John"): people are "you" or a role ("a graduate student"); the example is labelled as a sample case.',
    'The worked example must be ONE specific case with concrete values a reader can see (actual numbers, names of signs/ranks/items, dates), never abstract steps like "date: entered". Never leave blanks, placeholder underscores, or empty dollar amounts such as "$____", "______", or "$___" in any example or body text.',
    'Every checklist must be a visibly styled, interactive block with checkboxes, not a plain text list. Include a concrete sample message or statement line in the worked example, not only labels.',
    'Body sections teach, they do not sell: never mention prices, plan names, paid tiers or the product\'s feature list or claims ("X says its calculations…") in the body; the product appears only in "ket".',
    ...(o.suThat ? ['VERIFIED FACTS (use ONLY these for rules, rates, numbers and deadlines; anything not listed: tell the reader where to check officially):', o.suThat] : [])].join('\n');
  const trangs = trangSuThat(o.suThat ?? null);
  let vnd = 0, loiCu: string[] = [];
  for (let lan = 0; lan < 2; lan++) {
    const r = await sinhJson({ schema: VietBaiDaiSchema, ten: 'viet_bai_dai', max_tokens: 4600, system,
      user: `Angle to write about (internal label, may be Vietnamese): "${o.goc.ten}" (${LOAI_VI[o.goc.loai] ?? o.goc.loai}). Topic of the product: ${o.sp.mo_ta}.${o.tieuDeCu?.length ? `\nHeadlines already published (write a DIFFERENT one): ${o.tieuDeCu.slice(0, 20).join(' | ')}` : ''}${trangs.length ? `\nSite pages to choose from for "trang": ${trangs.join(' | ')}` : ''}${loiCu.length ? `\nPrevious attempt was rejected: ${loiCu.join('; ')}. Fix these.` : ''}\nTotal article 7500-10500 characters (at least 1,200 words). The opening scene stays a scene: no thesis or "the important question is" sentence. Return the JSON now.` });
    if (!r.ok) return { ok: false, loi: r.loi, vnd };
    vnd += giaVnd(r);
    const link = trangs.includes(r.data.trang) && o.utm ? ganUtm(r.data.trang, o.utm) : o.link;
    const tho = chuBaiDai(r.data);
    const chu = tho.split('{LINK}').join(link);
    loiCu = [...kiemBaiDai(chu, link), ...(tho.split('{LINK}').length !== 2 ? ['token {LINK} phải có đúng một lần'] : []),
      ...(r.data.muc.filter((m) => (m.khung?.filter((x) => x.trim()).length ?? 0) >= 2).length < 2 ? ['at least 2 body sections need "khung": 2-4 concrete lines the reader sees'] : []),
      ...faqCoKhong(r.data.faq).map((q) => {
      const f = r.data.faq.find((x) => x.hoi.trim() === q);
      const badQuestion = /^(does|do|is|are|can|could|will|would|should|shall|has|have|was|were|did|am|may|must)\b/i.test(q);
      return `FAQ "${q}": ${badQuestion ? 'the question must start with How / What / When / Which' : 'the answer must not start with Yes or No'}`;
    })];
    if (!loiCu.length) return { ok: true, ...r.data, link, vnd, model: r.model };
  }
  return { ok: false, loi: `bài Substack sai luật sau 2 lượt: ${loiCu.join('; ')}`, vnd };
}
