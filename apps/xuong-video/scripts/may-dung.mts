// MÁY → VIDEO từ dòng lệnh (src/lib/xuong-video/may.ts) — cửa cho máy ngoài studio (puzzle-books trên iMac / MacBook đi qua ssh). Mọi lệnh 0đ.
//   cd /opt/earns-marketing-os-v2 && set -a; . ./.env.production; set +a; cd apps/xuong-video && \
//     NODE_OPTIONS=--conditions=react-server ../../node_modules/.bin/tsx scripts/may-dung.mts [--may <mã máy>] <lệnh>
//   (--may mặc định front-porch-only-one)
//   --nap                          đọc JSON đề từ stdin ([{slug, chu_de, de, dang}]) → video của máy (đề đổi thì video cũ bỏ, xuất lại)
//   --ds [--ca-luu-tru]            in JSON { slug: { id, file_url, xuat_luc, da_dang, title, description, link, book, … } } — bên đăng / bên đọc số
//   --xuat <slug|all-chua|all> [--mau <mẫu>] [--song-song N]   dựng video (MP4 + 3 khung) cho một slug, mọi video đang dùng chưa có video, hoặc dựng lại TẤT CẢ (đổi mẫu)
//                                  — --mau chỉ lấy video của một mẫu (vd dựng lại màn kết Only ONE: --xuat all --mau do-chu-mot-dung); song song N lượt (mặc định 3; máy dựng Cloudflare chịu được 6)
//   --cho-code [--so N]            in JSON video đang chờ iMac dựng lớp hình SHOT CODE (mẫu khai shotCode) — worker scripts/shot-code/may.mts đọc
//   --gan-code <id> <phiên> <tệp>  nạp lớp hình iMac vừa dựng (tệp trên box3) lên R2 → xuất lại video đó (ghép tiếng + khung + ảnh)
//   --anh <slug|all-chua>          cắt ảnh tĩnh (mẫu có khai `anh`, vd scam → 2 ảnh cho nền x_anh) từ video ĐÃ dựng, không dựng lại
//   --ghi-dang <slug> <nền>        stdin JSON { url, ngay, luc?, binhLuan? } → sổ đăng của video (gộp vào lượt đã có)
//   --nap-nguon <tệp.json>         nạp cả tệp nguồn đề của mẫu (vd mau/may/scam-or-real.json) qua tuNguon của mẫu (mau-dung.ts)
//   --nguon                        stdin JSON { dung, tong, mo_ta? } → số của nguồn đề
//   --ghi-du-kien                  stdin JSON { may, ds: [{ ngay, gio, may, nen, slug, title }] } → lịch dự kiến 7 ngày (tab Social › Lịch đăng)
//   --nhat-ky                      stdin JSON { buoc, ok?, slug?, nen?, noi_dung?, url? } → một dòng nhật ký máy (màn máy hiện)
//   --sinh-de <YYYY-MM-DD> [--va-xuat] [--toi-da N] [--nen a,b]   ô kế hoạch ngày đó chưa có bài đúng góc + dạng → sinh đề bằng chữ AI (may-de.ts) → nạp (→ dựng); TỐN TIỀN vài chục đồng / đề
//   --trang-thai                   stdin JSON { may_mac, giay, ghi?, ds: [{ ma, nen, quyet, ly_do, slug?, url? }], luot?: [@@luot…] } → trạng thái máy đăng + sổ lượt 7 bước (mos2 tab Máy Đăng)
//   --lenh-dang                    lệnh chờ của tab Máy Đăng (thử lại…) → JSON, đánh dấu đã nhận
//   --may-info                     in JSON máy (ma, ten, chay, dang[] gồm cấu hình kênh br) — máy đăng đọc nơi đăng từ đây
//   --may-chay                     in JSON [mã máy] đang bật (chay) — dang-may.mjs chạy lần lượt
//   --goc-hook --may <mã> [--goc <id>]  in JSON { goc, hooks[], da_lam[] } cho tập kế của máy video ngoài (kênh lịch sử lam-tap.mjs) — cùng kho góc + hook với --sinh-kho
//   --kho-hook --may <mã>              in JSON cả kho hook { gocs, nhom, qc_goc, da_dung } — máy viết tự chia hook cho từng tập (lich-su/hook-kenh.mjs)
//   --so-kenh [--may <mã>] [--social]  SỐ KÊNH SẢN PHẨM (xv_may.la_san_pham): lượt xem từng video (YouTube, Facebook, X) + người theo dõi mọi nền → kenh_so_ngay 'may:<mã>' (mos2 › tab Kênh nội dung), 0₫;
//                                   --social = kênh social đã chuyển (so-kenh.json loai social) → kenh 'social', lượt xem cộng mọi nền
//   --luot-xem                     ĐO THEO DẠNG: đọc lại lượt xem YouTube + Facebook mọi video đã đăng (cũ hơn 12 giờ) → bảng trung bình máy × dạng, 0₫
//   --sinh-game <N>                dạng game Only ONE: tiêu đề theo KHUNG video thắng của kênh (≥ 500 lượt sau 7 ngày, đọc lại lượt xem YouTube trước) + góc spy dùng ít nhất → nạp + dựng, 0₫
//   --sinh-kho <N>                 lấp kho VIDEO cho máy: N đề theo góc spy chưa dùng, dạng ra MP4 xoay vòng → nạp + dựng (TỐN TIỀN chữ AI — lô lớn duyệt qua Telegram)
//   --viet-bai-dai                   stdin { goc, slug [, tieu_de_cu, anh_da_dung] } → JSON bài Substack HTML + ảnh ngang Pexels — puzzle-books sinh-bai.mjs --nen substack gọi
//   --tu-khoa | --viet-bai           stdin { goc [, cau_hoi, slug] } → JSON câu tìm Quora / câu trả lời (chữ AI rẻ ~1¢; nạp vẫn qua nap-bai.mjs) — puzzle-books sinh-bai.mjs gọi
//   --lam-lai-sua [--toi-da N]     bài social SỬA LẠI chỉ vì lỗi đề (hook / tiêu đề trùng / chưa gắn góc) → đề mới cùng góc + dạng, dựng, cất bài cũ; tối đa 3 lần một chuỗi (chữ AI vài chục đồng / đề)
//   --ke-hoach <YYYY-MM-DD>        in JSON ô KẾ HOẠCH GÓC của máy ngày đó [{ ho, nen, format, dang, goc, dich }] (ke_hoach_goc — mos2 tự sinh hằng tuần); máy đăng ưu tiên bài đúng góc + dùng link đích
import { getDb } from '@mos2/db';
import { sql } from 'drizzle-orm';
import { readFileSync } from 'node:fs';
import { bucAnh, dsMay, dsVideoDang, ghiDang, ghiNguon, ghiNhatKy, mayTheoMa, napVideo, xuatVideo } from '../src/lib/xuong-video/may';
import { BO_DUNG } from '../src/lib/xuong-video/mau-dung';
import { CHU_VIET, giuMotMoiKhung, tachTieuDe, tieuDeGame, vietBinhLuan, xepItTruoc } from '../src/lib/xuong-video/may-de';
import { sachHook, cauHook, TRAN_HOOK } from '../src/lib/xuong-video/hook-qc.mjs';
import { ctyTep, nhapCty } from '../src/lib/xuong-video/cty.mjs';
import { sqlDauDangLam } from './lich-su/box3.mjs';
/** Mọi góc spy của máy chỉ là thị trường VN (một luật, ba chỗ dùng: chọn ngôn ngữ hook, chặn --sinh-kho, chặn --lam-lai-sua — anh 07/12/2026 dừng tiếng Việt mọi nền). */
const chiVN = (tt: string[]) => tt.length > 0 && tt.every((t) => /^VN/i.test(t));

const TRAN_XET = 900;   // trần số QC được đưa qua Ngọc một lượt sinh (xét từng lô 100, đã xét đọc sổ không tốn)
const a = process.argv.slice(2), lay = (k: string) => { const i = a.indexOf(k); return i >= 0 ? a[i + 1] ?? '' : null; };
const db = getDb(); if (!db) { console.error('thiếu DATABASE_URL'); process.exit(1); }
const ma = lay('--may') ?? 'front-porch-only-one';
const docStdin = async () => { let raw = ''; for await (const c of process.stdin) raw += c; return JSON.parse(raw); };
/** Sản phẩm của máy cho chữ AI (sinh đề video + viết bài): tên, ngách, site, link đích, nhãn, mô tả — MỘT chỗ dựng cho cả hai lệnh. */
async function spCua(ma: string) {
  const r = (await db.execute(sql`SELECT ma, ten, coalesce(ngach, '{}') AS ngach, site_dich, muc_dich, phong_cach FROM xv_may WHERE ma = ${ma}`)) as unknown as { ten: string; ngach: string[]; site_dich: string | null; muc_dich: string; phong_cach: string | null }[];
  const LINK_MAY: Record<string, { link: string; nhan: string; book?: string }> = { 'front-porch-only-one': { link: 'https://pickjot.com/printables/large-print-word-search/', nhan: 'Front Porch Puzzles', book: 'nostalgia' },
    'ratesbyroom-scam-or-real': { link: 'https://ratesbyroom.com/hotel-scam-check/', nhan: 'ratesbyroom.com' }, 'esimfares-before-you-land': { link: 'https://esimfares.com/', nhan: 'esimfares.com' }, 'militarycalc': { link: 'https://militarycalc.com/', nhan: 'MilitaryCalc' }, 'govcalcs': { link: 'https://govcalcs.com/', nhan: 'GovCalcs' }, 'giochap-van-khan': { link: 'https://giochap.com/van-khan', nhan: 'Giỗ Chạp' } };
  // tên máy là nhãn NỘI BỘ tiếng Việt "<dạng> · <thương hiệu>" — chữ đó vào bài thì kiemDe chặn cả lượt (ExamWeight 0/6 đề, 31/10/2026):
  // tên thương hiệu = đoạn sau "·" không dấu tiếng Việt, không có thì tên miền đích
  const nhanTen = (r[0]?.ten ?? '').split('·').map((x) => x.trim()).reverse().find((x) => x && !CHU_VIET.test(x)) ?? r[0]?.site_dich ?? ma;
  // máy KHÔNG có trang đích (Page cộng đồng chó mèo / thể thao, 18/12/2026): link rỗng = bài tương tác, không link — trước đây dựng ra "https:///" vào chữ đăng
  const lm = LINK_MAY[ma] ?? { link: r[0]?.site_dich ? `https://${r[0].site_dich}/` : '', nhan: nhanTen };
  const sp = { ma, ten: r[0]!.ten, ngach: r[0]!.ngach, site: r[0]!.site_dich, link: lm.link, nhan: lm.nhan, mo_ta: r[0]!.muc_dich, ...(lm.book ? { book: lm.book } : {}), ...(r[0]!.phong_cach ? { phong_cach: r[0]!.phong_cach } : {}) };
  return sp;
}

/** Video YouTube nhiều lượt xem theo các cụm tìm (yt-dlp trên box3, không cần khoá API). Đệm 3 ngày theo khoá nhóm. Trả [{ id, title, views }] ≥ 300.000 lượt (ngách hẹp hạ 100.000 / 50.000), nhiều trước. */
async function hookYoutube(khoa: string, cum: string[], vi = false): Promise<{ id: string; title: string; views: number }[]> {
  // khoá đệm gồm cả CỤM TÌM: đổi cụm của nhóm (goc_sp.cum) thì lượt sau tìm lại ngay, không đọc đệm 3 ngày của cụm cũ (militarycalc 15/11/2026)
  const fs = await import('node:fs'), { execFileSync } = await import('node:child_process'), { createHash } = await import('node:crypto'), dir = `${process.env.HOME}/.cache/hook-yt-4`,
    tep = `${dir}/${khoa}${vi ? '-vi' : ''}-${createHash('sha1').update(cum.slice(0, 8).join('|')).digest('hex').slice(0, 8)}.json`;
  try { const c = JSON.parse(fs.readFileSync(tep, 'utf8')); if (Date.now() - c.luc < 3 * 86_400_000 && c.ds?.length) return c.ds; } catch { /* chưa có đệm */ }
  const ra = new Map<string, { id: string; title: string; views: number }>();
  // tìm cả biến thể câu hỏi của cụm ("why … ") — tiêu đề nhiều lượt xem nhất thường là NHÃN chủ đề ("WW1 - Oversimplified"), Ngọc loại 39/40 vì nhạt (02/11/2026)
  // THỊ TRƯỜNG VN (Giỗ Chạp 18/11/2026): yt-dlp mặc định trả tiêu đề YouTube TỰ DỊCH sang tiếng Anh → hookTu (vi) loại hết, kho còn 2 câu, --sinh-kho 2/7.
  // Máy VN: xin tiêu đề gốc (lang=vi), biến thể câu hỏi tiếng Việt, nhận hình dạng hook tiếng Việt.
  for (const q of cum.slice(0, 8).flatMap((c) => vi ? [c, `vì sao ${c}`, `kiêng kỵ ${c}`] : [c, `why ${c}`])) {
    try {
      const j = JSON.parse(execFileSync('yt-dlp', ['--no-update', '--flat-playlist', '-J', ...(vi ? ['--extractor-args', 'youtube:lang=vi'] : []), `ytsearch40:${q}`], { encoding: 'utf8', timeout: 90_000, maxBuffer: 32 << 20 }));
      for (const e of j.entries ?? []) if (e.id && e.title && Number(e.view_count) >= 50_000) ra.set(e.id, { id: e.id, title: e.title, views: Number(e.view_count) });
    } catch (e) { console.error(`· hook YouTube "${q}": ${String((e as Error).message).split('\n')[0].slice(0, 120)}`); }
  }
  // chỉ giữ tiêu đề có HÌNH DẠNG HOOK (câu hỏi / mở bằng why-how-what-the day… / so sánh nhất / con số gây tò mò), bỏ nhãn chủ đề + tên series ("|", "(Part n)", #thẻ)
  const hinhHook = (t: string) => !/\s[|]\s|\(part \d|#\w|oversimplified/i.test(t) && (/\?$/.test(t.trim()) || /^(why|how|what|when|where|who|the (day|man|woman|time|year|night)|this|imagine|nobody|no one|you|they)\b/i.test(t.trim())
    || /\b(worst|strangest|weirdest|craziest|deadliest|dumbest|most|never|only|secret|forgotten|real reason)\b/i.test(t)
    || (vi && (/\?/.test(t) || /(vì sao|tại sao|có nên|có được|đừng|cấm|kiêng|sai lầm|bí mật|ít ai biết|nhiều người|ai cũng|cần biết|nhất định)/i.test(t))));
  // NGÁCH HẸP (anh duyệt 10/11/2026, militarycalc: mức 300.000 chỉ ra 1 câu): mức chuẩn 300.000; dưới 5 câu đạt thì hạ dần 100.000 → 50.000, nhiều lượt xem vẫn đứng trước
  const hinh = [...ra.values()].filter((v) => hinhHook(v.title)).sort((a, b) => b.views - a.views);
  // trả HẾT câu ≥ 50.000 (đã xếp lượt xem giảm dần), không dừng ở mức đầu đủ 5 câu: militarycalc 12/11/2026 mức 300.000 ra đúng 5 câu, Ngọc loại cả 5 → kho cạn,
  // bài top-n-42942 kẹt "hết hook QC chưa dùng". Bên gọi cắt 40 câu đầu, câu nhiều lượt xem vẫn được xét trước.
  const ds = hinh;
  if (ds.length) { fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(tep, JSON.stringify({ luc: Date.now(), ds })); }
  return ds;
}

/** KHO GÓC + HOOK của một máy (dùng chung --sinh-kho và --goc-hook, 02/11/2026): góc spy của nhóm máy (goc_sp), hook = dòng đầu QC chạy lâu nhất khớp
 *  nhóm (+ hook_sp lân cận) đã qua Ngọc lọc, video thắng của kênh đứng đầu, hook đã nằm trong bài đang chờ thì bỏ. Không có hook nào → dừng (bài hook tự nghĩ bị chặn). */
async function khoGocHook(ma: string, mayId: number, sp: Awaited<ReturnType<typeof spCua>>) {
  const m = { id: mayId };
  const dongMay = ((await db.execute(sql`SELECT goc_sp, hook_sp FROM xv_may WHERE ma = ${ma}`)) as unknown as { goc_sp: number[] | null; hook_sp: number[] | null }[])[0];
  const nhom = (dongMay?.goc_sp ?? []).map(Number), nhomHook = [...new Set([...nhom, ...(dongMay?.hook_sp ?? []).map(Number)])];   // hook_sp: nhóm lân cận CHỈ để mượn hook (migration 0382)
  if (!nhom.length) { console.error(`máy ${ma} chưa gắn nhóm góc spy (goc_sp)`); process.exit(1); }
  const fs = await import('node:fs'), url = process.env.SPY_DATABASE_URL ?? fs.readFileSync('/root/.secrets/spy.env', 'utf8').split('\n').find((l) => l.startsWith('DATABASE_URL='))?.slice(13);
  const spy = (await import('postgres')).default(url!, { max: 1, prepare: false });
  const gocs = (await spy`select sp_id as sp, id, loai, ten, coalesce(qc_ids, '{}') as qc_ids from goc where sp_id = any(${nhom}) order by id`) as unknown as { sp: number; id: number; loai: string; ten: string; qc_ids: string[] }[];
  // GÓC ĐÃ CẤT (anh 10/11/2026, militarycalc #42929 "quảng cáo che phím bấm" lạc khỏi lương / quyền lợi quân đội): xv_may.nguon.goc_cat (mảng id góc) — không sinh / làm lại vào góc đó nữa
  const gocCat = new Set((((await db.execute(sql`SELECT nguon->'goc_cat' AS goc_cat FROM xv_may WHERE ma = ${ma}`)) as unknown as { goc_cat: number[] | null }[])[0]?.goc_cat ?? []).map(Number));
  gocs.splice(0, gocs.length, ...gocs.filter((g) => !gocCat.has(Number(g.id))));
  // NHÓM CHƯA CÓ GÓC = KÊU TO (04/12/2026, govcalcs: kênh dựng 02/12 gắn goc_sp #11310 có 1.119 nguồn nhưng chưa từng qua bước GOM → 0 góc,
  // --sinh-kho in "0/2 đề, 0₫" không một lý do, sx-may lấp hai ngày không ra bài). Góc sinh bằng spy: POST /api/goc/sinh {sp, xac_nhan} (màn spy.on.tc/goc, nút Sinh góc).
  if (!gocs.length) { await spy.end(); console.error(`máy ${ma}: nhóm góc spy #${nhom.join(', #')} chưa có góc nào (đã cào nguồn nhưng chưa sinh góc) — sinh góc trên spy.on.tc/goc?sp=${nhom[0]} (POST /api/goc/sinh {sp:${nhom[0]}, xac_nhan:true}) rồi chạy lại`); process.exit(1); }
  // NGÔN NGỮ THEO THỊ TRƯỜNG của nhóm góc (31/10/2026, Giỗ Chạp): nhóm thị trường VN → đề + chữ đăng tiếng Việt; dạng cần giọng tiếng Anh (heygen Vincent) / câu nói ngoại ngữ thì bỏ
  const tt = ((await spy`select thi_truong from goc_sp where id = any(${nhom})`) as unknown as { thi_truong: string[] | null }[]).flatMap((x) => x.thi_truong ?? []);
  // HOOK GỐC TỪ QC THẬT (anh 31/10/2026, "rule quan trọng"): dòng đầu của QC chạy LÂU NHẤT khớp nhóm góc (biểu thức liên quan của spy, \b → \y cho Postgres),
  // đúng ngôn ngữ thị trường, 20–140 ký tự, bỏ trùng chữ. Góc có QC gắn sẵn (goc.qc_ids) thì QC của góc đứng trước. AI chọn một, sửa nhẹ (may-de.ts › kiemDe).
  const vi = chiVN(tt);
  // QC phải NÓI VỀ ngách ngay phần đầu (280 ký tự đầu khớp biểu thức liên quan) — khớp ở cuối thân QC = QC chủ đề khác (#875 xe đưa đón du thuyền lọt vào máy khách sạn)
  type HookDong = { id: string; chu: string; ngay: number; page: string };
  // thị trường KHÔNG phải VN → hook phải là tiếng Anh: trước chỉ loại chữ có dấu Việt nên QC tiếng Ý/Tây Ban Nha/Pháp/Đức lọt kho,
  // AI dịch sang Anh thì "sửa quá xa hook QC gốc (giữ 0% chữ)" → bài kẹt mãi (saidly 10/11/2026: "Trascrive con accuratezza conversazioni reali…")
  const ngoaiAnh = (s: string) => /[àèìòùáíóúñçãõâêîôûäöüßœ¿¡]/i.test(s)
    || (s.toLowerCase().match(/\b(con|che|di|il|della|per|non|una|uno|les|des|une|est|avec|pour|der|die|und|das|mit|ist|für|los|las|el|para|del|com|você|não|het|een|och|e|y|et)(?![\w-])/g) ?? []).length >= 2;
  const hookTu = (rows: { library_id: string; dong: string; ngay: number; page_ten: string | null }[]) => { const thay = new Set<string>(), ra: HookDong[] = [];
    // hook KHÔNG THỂ ĐẠT kiemDe thì không vào kho (13/11/2026, esimfares so-sanh-19218: hook ByteSim 131 ký tự mang tên Page → giữ bản gốc thì dài > 110 + dính tên nhà QC, 3 lượt đều trượt):
    // trần 110 = trần câu móc của kiemDe (may-de.ts), và chữ hook chứa cả cụm tên Page (≥ 5 ký tự) thì bỏ.
    // Dòng đầu dài hơn trần → lấy CÂU ĐẦU của nó (cauHook, 14/11/2026: saidly bỏ hết QC mở bằng câu hỏi nối tiếp cùng dòng, kho còn 3 câu, --sinh-kho 0/4 đề)
    for (const r of rows) { const chu = cauHook(r.dong), k = chu.toLowerCase(), ten = String(r.page_ten ?? '').trim().toLowerCase(); if (chu.length < 20 || chu.length > TRAN_HOOK || (ten.length >= 5 && k.includes(ten)) || thay.has(k) || /[ăâđêôơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]/i.test(chu) !== vi || (!vi && ngoaiAnh(chu))) continue; thay.add(k); ra.push({ id: String(r.library_id), chu, ngay: Number(r.ngay) || 0, page: String(r.page_ten ?? '') }); }
    return ra; };
  // NHÓM CỦA MÁY TRƯỚC, NHÓM LÂN CẬN (hook_sp) SAU (12/11/2026, examweight): trước gộp chung rồi lấy 100 QC chạy lâu nhất → nhóm lân cận rộng
  // ("Luyện thi chứng chỉ nghề nói chung": PMP, bất động sản, Kinh Thánh…) chiếm hết 100 chỗ, QC đúng ngách (Prepia TEAS, Paramedic Gems NREMT) không vào kho,
  // Ngọc loại 84/86 vì khác ngách → kho còn 2 câu, máy quay lại cùng câu, bài kẹt "khác ngách / nhạt / tiêu đề trùng" lặp 3 lần trong 24 giờ.
  const qcKhop = (ids: number[]) => ids.length ? spy`select library_id, split_part(noi_dung, E'\n', 1) as dong, (coalesce(lan_cuoi, now())::date - bat_dau::date) as ngay, page_ten from qc_meta
    where bat_dau is not null and left(noi_dung, 280) ~* any(select replace(lien_quan, '\\b', '\\y') from goc_sp where id = any(${ids}) and lien_quan is not null)
    order by (coalesce(lan_cuoi, now()) - bat_dau) desc, bien_the desc nulls last limit 2000` : [];
  // TRẦN 400 CŨNG LÀ TRẦN SAI (29/11/2026, ratesbyroom-scam-or-real #40792/#40759): nhóm lân cận khớp 709 QC nhưng trần 400 cắt mất 309,
  // và vòng xét dưới cũng chỉ đi tới 400 → các QC "cảnh báo lừa đảo" mới chạy 6–18 ngày (xếp cuối vì sắp theo số ngày) không bao giờ được xét;
  // kho giữ 0/206, máy chết "hết hook QC dùng được cho đề này". Giờ kho ứng viên rộng, ngân sách AI nằm ở vòng xét (TRAN_XET lô 100).
  // KHÔNG cắt 100 ở đây (18/11/2026, ratesbyroom-scam-or-real): nhóm máy 179 "đặt phòng" có 149 QC chiếm hết 100 chỗ, Ngọc loại 85/86 vì lệch ngách lừa đảo,
  // 316 QC nhóm lân cận 2449 (lừa đảo đặt phòng — đúng ngách) không bao giờ được xét → kho 1 câu. Ngọc xét từng lô 100 tới khi giữ đủ (xem khối Ngọc lọc dưới).
  const hookNhom = hookTu([...(await qcKhop(nhom)), ...(await qcKhop(nhomHook.filter((id) => !nhom.includes(id))))] as never);
  // VIDEO THẮNG của chính máy (anh duyệt 31/10/2026: hook đã chứng minh = QC spy chạy lâu HOẶC video kênh ≥ 500 lượt sau 7 ngày) → đứng ĐẦU kho hook
  const { THANG_LUOT_XEM, THANG_SAU_NGAY } = await import('../src/lib/xuong-video/luot-xem');
  const { docLaiLuotXem, NGAY_DANG_SQL } = await import('../src/lib/xuong-video/luot-xem-db'); await docLaiLuotXem(db, Number(m.id));
  const thangKenh: HookDong[] = ((await db.execute(sql`SELECT id, dang->>'title' AS title, luot_xem FROM xv_may_video WHERE may_id = ${m.id} AND luot_xem >= ${THANG_LUOT_XEM}
    AND ${sql.raw(NGAY_DANG_SQL)} <= current_date - ${THANG_SAU_NGAY}::int ORDER BY luot_xem DESC LIMIT 10`)) as unknown as { id: number; title: string; luot_xem: number }[])
    .map((v) => ({ id: `kenh:${v.id}`, chu: sachHook(v.title.replace(/\s*#\w+/g, '')), ngay: v.luot_xem, page: `video thắng của kênh (${v.luot_xem} lượt xem)` }));
  const qcGoc = [...new Set(gocs.flatMap((g) => g.qc_ids ?? []))];
  const hookCuaQc = new Map(hookTu(qcGoc.length ? (await spy`select library_id, split_part(noi_dung, E'\n', 1) as dong, (coalesce(lan_cuoi, now())::date - bat_dau::date) as ngay, page_ten from qc_meta where library_id = any(${qcGoc})`) as never : []).map((h) => [h.id, h]));
  /** 6 hook cho một góc: QC của góc trước, rồi QC chạy lâu của nhóm (xoay theo thứ tự để các bài không cùng một hook). */
  // hook QC spy dùng NGUYÊN VĂN → hook nằm trong bất kỳ bài chưa cất nào (kể cả bài bị chặn) không đưa lại — trả về kho chỉ khi bài đó được cất
  // (31/10: trả hook của bài SỬA LẠI về kho → bài mới trùng tiêu đề bài cũ, vòng lặp phí). Hook video thắng của kênh (kenh:) thì dùng nhiều lần, mỗi lần đổi chủ thể.
  // hook dùng NGUYÊN VĂN → một hook chỉ một bài đang chờ đăng của máy (31/10/2026: 5 bài Front Porch cùng một câu → Phòng Nội dung chặn trùng tiêu đề)
  const dongHook = (await db.execute(sql`SELECT v.dang->'hook'->>'qc' AS qc, v.dang->'hook'->>'goc' AS chu, coalesce(v.da_dang, '{}'::jsonb) <> '{}'::jsonb AS dang FROM xv_may_video v WHERE v.may_id = ${m.id} AND NOT coalesce(v.luu_tru, false) AND v.dang->'hook'->>'qc' IS NOT NULL AND v.dang->'hook'->>'qc' NOT LIKE 'kenh:%'`)) as unknown as { qc: string; chu: string | null; dang: boolean }[];
  // ĐÃ DÙNG = theo mã QC VÀ theo CHỮ (05/12/2026, YNT 20261205): nhiều QC khác mã chạy cùng một câu ("Only 15% of people know these 20th Century history facts." —
  // QC 1786913419283493 cho tập Magellan, QC 1676187574221274 cho tập Sorge) → lọc theo mã cho lọt, hai tập cùng khung, Phòng Nội dung chặn "tiêu đề cùng khung".
  // Hook mang chữ đã dùng được gộp về mã đã dùng ngay tại đây — mọi chỗ đọc hookDaDung / hookCho / hookDaDangLai tự theo.
  const chuHook = (s: string | null | undefined) => String(s ?? '').toLowerCase().replace(/[^a-z0-9à-ỹ ]/gi, '').replace(/\s+/g, ' ').trim();
  const maTheoChu = new Map<string, { qc: string; dang: boolean }>(); for (const x of dongHook) if (chuHook(x.chu)) maTheoChu.set(chuHook(x.chu), x);
  const hookDaDung = new Set(dongHook.map((x) => x.qc));
  // HOOK ĐÃ BỊ PHÒNG NỘI DUNG CHẶN vì lệch ngách / hứa điều thương hiệu không có (kể cả bài đã cất) → cấm hẳn cho máy, theo mã QC VÀ theo chữ.
  // Trước chỉ loại hook của bài chưa cất: bài bị cất là hook về kho → ratesbyroom dùng "Booking a hotel in Osaka? Check prices first." 3 lần, bị chặn cả 3 (12/11/2026).
  const biChan = (await db.execute(sql`SELECT v.dang->'hook'->>'qc' AS qc, v.dang->'hook'->>'goc' AS goc FROM xv_may_video v WHERE v.may_id = ${m.id} AND v.dang->'hook'->>'qc' IS NOT NULL
    AND (v.cham::text ~ '(mượn từ QC khác ngách|hứa điều thương hiệu không có|hook nhạt|hook yếu|câu hook bị cắt|câu cụt|hook bị cắt)'
      -- lần xét lúc dựng (xetHookNhuCham) chấm TIÊU ĐỀ ĐÃ SỬA chứ không phải câu gốc: kết luận đó nằm ở cham.canh_bao, không có chữ 'hook'
      -- → trước đây câu "khác ngách" chỉ bị nhớ trong MỘT đề, đề sau chọn lại đúng hook (ratesbyroom-scam-or-real 29/11/2026 #40800/#40801)
      OR (v.cham->'canh_bao')::text ~ 'khác ngách')
    UNION SELECT qc, chu AS goc FROM xv_hook_cam WHERE may_id = ${m.id}`)) as unknown as { qc: string; goc: string | null }[];   // + hook Ngọc chặn lúc sinh đề (đề không được lưu) — xetHookNhuCham ghi
  const chuChan = new Set(biChan.map((x) => sachHook(x.goc ?? '').toLowerCase().replace(/[^a-z0-9à-ỹ ]/gi, '').trim()).filter(Boolean));
  const hookBiChan = (h: HookDong) => biChan.some((x) => x.qc === h.id) || chuChan.has(h.chu.toLowerCase().replace(/[^a-z0-9à-ỹ ]/gi, '').trim());
  hookNhom.splice(0, hookNhom.length, ...hookNhom.filter((h) => h.id.startsWith('kenh:') || !hookBiChan(h)));
  for (const [k, h] of [...hookCuaQc]) if (hookBiChan(h)) hookCuaQc.delete(k);
  if (biChan.length) console.log(`· loại ${biChan.length} hook Phòng Nội dung đã chặn lệch ngách / hứa sai`);
  // hook CHỈ nằm ở bài ĐÃ ĐĂNG (không ở bài đang chờ) → dùng lại khi kho cạn (anh duyệt 10/11/2026: militarycalc kẹt vì 8 hook nằm ở bài đã đăng). Đổi chủ thể + tiêu đề:
  // sinhDe nhận daDung (tiêu đề mọi bài chưa cất, gồm bài đã đăng), Phòng Nội dung vẫn chặn tiêu đề trùng. Một hook vẫn chỉ một bài ĐANG CHỜ.
  // QC gắn góc CÒN DÙNG ĐƯỢC (chưa bài đang chờ nào giữ). Hai cửa dự phòng (YouTube, dùng lại hook bài đã đăng) mở theo số này — trước cộng hookCuaQc.size
  // (gồm cả QC đã có bài chờ) nên khi mọi QC gắn góc đều đã dùng thì số vẫn ≥ 3, không cửa nào mở: govcalcs 04/12/2026 kẹt "hết hook QC chưa dùng".
  for (const h of [...hookNhom, ...hookCuaQc.values()]) { const x = maTheoChu.get(chuHook(h.chu)); if (x && !hookDaDung.has(h.id)) { hookDaDung.add(h.id); dongHook.push({ qc: h.id, chu: h.chu, dang: x.dang }); } }
  const cuaQcChuaDung = () => [...hookCuaQc.keys()].filter((k) => !hookDaDung.has(k)).length;
  const hookCho = new Set(dongHook.filter((x) => !x.dang).map((x) => x.qc)), hookDaDangLai = new Set(dongHook.filter((x) => x.dang).map((x) => x.qc));
  // bo = hook đã bị chặn trong lượt: lọc ở MỌI tầng bên trong, KHÔNG lọc ở ngoài (15/12/2026, ratesbyroom-scam-or-real: còn 2 hook chưa dùng, cả hai bị chặn
  // trong lượt → bên gọi lọc ra rỗng, báo "hết hook" và dừng trong khi tầng "dùng lại hook bài đã đăng" còn 16 câu Ngọc đã giữ — tầng dưới chỉ mở khi tầng trên rỗng).
  const hooksCho = (g: { qc_ids: string[] }, i: number, bo: ReadonlySet<string> = new Set()): HookDong[] => { const rieng = (g.qc_ids ?? []).map((id) => hookCuaQc.get(String(id))).filter((x): x is HookDong => !!x && !hookDaDung.has(x.id) && !bo.has(x.id)).slice(0, 3);
    const con = hookNhom.filter((h) => !hookDaDung.has(h.id) && !bo.has(h.id));
    const chung = con.length ? Array.from({ length: Math.min(6, con.length) }, (_, k) => con[(i * 3 + k) % con.length]!) : [];
    const ra = [...rieng, ...chung.filter((h, k, ds) => !rieng.some((r) => r.id === h.id) && ds.findIndex((x) => x.id === h.id) === k)].slice(0, 6);
    if (ra.length) return ra;
    // KHO CẠN → hook (đã qua Ngọc lọc) của bài đã đăng mà không bài đang chờ nào giữ
    const lai = [...(g.qc_ids ?? []).map((id) => hookCuaQc.get(String(id))).filter((x): x is HookDong => !!x), ...hookNhom].filter((h, k, ds) => hookDaDangLai.has(h.id) && !hookCho.has(h.id) && !bo.has(h.id) && ds.findIndex((x) => x.id === h.id) === k);
    // Khi toàn bộ hook đã dùng nhưng chưa có bài chờ giữ hook, cho phép tái sử dụng hook an toàn đã đăng.
    // Các hook bị Phòng Nội dung chặn đã bị loại khỏi hookNhom / hookCuaQc ở phía trên.
    if (!lai.length) {
      const daDungAnToan = [...(g.qc_ids ?? []).map((id) => hookCuaQc.get(String(id))).filter((x): x is HookDong => !!x), ...hookNhom]
        .filter((h, k, ds) => hookDaDung.has(h.id) && !hookCho.has(h.id) && !hookBiChan(h) && !bo.has(h.id) && ds.findIndex((x) => x.id === h.id) === k);
      return Array.from({ length: Math.min(6, daDungAnToan.length) }, (_, k) => daDungAnToan[(i * 3 + k) % daDungAnToan.length]!).filter((h, k, ds) => ds.findIndex((x) => x.id === h.id) === k);
    }
    return Array.from({ length: Math.min(6, lai.length) }, (_, k) => lai[(i * 3 + k) % lai.length]!).filter((h, k, ds) => ds.findIndex((x) => x.id === h.id) === k); };
  // cụm tìm của nhóm (nguồn hook YouTube dưới — chỉ dùng khi kho QC Meta SAU khi Ngọc lọc còn mỏng)
  // cụm của NHÓM MÁY trước, nhóm lân cận (hook_sp) sau — trước lấy theo thứ tự id nên 6 lượt tìm đầu có thể rơi vào nhóm lân cận rộng
  // (militarycalc 15/11/2026: cụm VA vay / trợ cấp của 2442 chen chỗ, Ngọc loại 14/14 vì khác ngách lương quân nhân)
  const cumRows = (await spy`select id, cum from goc_sp where id = any(${nhomHook})`) as unknown as { id: number; cum: string[] | null }[];
  const cumNhom = [...new Set([...cumRows.filter((x) => nhom.includes(Number(x.id))), ...cumRows.filter((x) => !nhom.includes(Number(x.id)))].flatMap((x) => x.cum ?? []))];
  await spy.end();
  // NGỌC LỌC KHO HOOK TRƯỚC KHI SINH (31/10/2026): cùng phép xét của Phòng Nội dung (cham-dang.mjs › xetHookAi — lệch ngách / hứa điều thương hiệu không có),
  // hook bị chặn thì không đưa cho AI viết — sinh ra là bài SỬA LẠI, đốt tiền. Xét 100 hook nhóm chạy lâu nhất (câu đã xét đọc sổ xet-hook.json, không tốn lại) + QC gắn góc; vài đồng một hook.
  {
    const { xetHookAi, tuMayTrong } = await nhapCty('worker/cham-dang.mjs');
    // hook dùng gần nguyên văn → hook mang cụm từ máy phòng chấm cấm thì bài chắc chắn bị chặn: loại bằng máy trước, không tốn lượt Ngọc
    const suThat = await import('node:fs').then((f) => { try { return f.readFileSync(new URL(`../su-that/${ma}.md`, import.meta.url), 'utf8'); } catch { return null; } });
    // + hook mang CON SỐ tệp sự thật không có (vd "in 2026", "20+ tabs") → Phòng Nội dung chặn chắc (cham-dang luật 8 › soNgoaiSuThat), mà sửa bỏ số thì "sửa quá xa hook gốc":
    // loại bằng cùng hàm trước khi đưa AI (10/11/2026: ratesbyroom 4 bài làm lại vẫn SỬA LẠI vì hook YouTube "Where to Book a Hotel in 2026")
    const { soNgoaiSuThat } = await import('../src/lib/xuong-video/hook-qc.mjs');
    const hong = (chu: string) => tuMayTrong(chu).length > 0 || soNgoaiSuThat([chu], suThat).length > 0;
    const hongYt = (ds: HookDong[]) => ds.filter((h) => !hong(h.chu));
    for (const ds of [hookNhom]) ds.splice(0, ds.length, ...hongYt(ds));
    for (const [k, h] of [...hookCuaQc]) if (hong(h.chu)) hookCuaQc.delete(k);
    thangKenh.splice(0, thangKenh.length, ...giuMotMoiKhung(hongYt(thangKenh)));
    const muc = ((await db.execute(sql`SELECT muc_dich FROM xv_may WHERE ma = ${ma}`)) as unknown as { muc_dich: string | null }[])[0]?.muc_dich ?? null;
    const xet = async (ds: HookDong[]) => { const loi = await xetHookAi(ds.map((h) => ({ qc: h.id, ma, nhan: sp.nhan, muc_dich: muc, su_that: suThat, goc: h.chu, dong: [h.chu], luot_xem: h.ngay }))); return ds.filter((_, k) => !loi[k]); };
    // lô 100 một: giữ < 12 câu thì xét tiếp lô sau (tới TRAN_XET câu) — câu đã xét đọc sổ, không tốn lại
    const truoc = Math.min(hookNhom.length, TRAN_XET) + hookCuaQc.size, nhomDat: HookDong[] = [];
    for (let o = 0; o < Math.min(hookNhom.length, TRAN_XET) && (o === 0 || nhomDat.length < 12); o += 100) nhomDat.push(...await xet(hookNhom.slice(o, o + 100)));
    const qcDat = new Set((await xet([...hookCuaQc.values()])).map((h) => h.id));
    hookNhom.splice(0, hookNhom.length, ...nhomDat); for (const k of [...hookCuaQc.keys()]) if (!qcDat.has(k)) hookCuaQc.delete(k);
    console.log(`· Ngọc lọc kho hook: giữ ${hookNhom.length + hookCuaQc.size}/${truoc}`);
    // NGUỒN HOOK THỨ HAI — YOUTUBE NHIỀU LƯỢT XEM (anh duyệt 02/11/2026: Alaska kẹt cả buổi chờ lượt cào Meta tới nhóm lịch sử): SAU khi Ngọc lọc mà kho QC Meta
    // còn < 3 câu chưa dùng → tìm YouTube theo cụm của nhóm spy (goc_sp.cum), lấy tiêu đề video ≥ 300.000 lượt xem (lượt xem = bằng chứng giữ người, đúng nền đăng).
    // Đệm 3 ngày / nhóm (~/.cache/hook-yt/<nhóm>.json). Ngọc lọc y như hook QC; một hook vẫn chỉ một bài; QC Meta luôn đứng trước.
    if (hookNhom.filter((h) => !hookDaDung.has(h.id)).length + cuaQcChuaDung() < 3) {
      const yt = hookTu((await hookYoutube(nhomHook.join('-'), cumNhom, vi)).map((v) => ({ library_id: `yt:${v.id}`, dong: v.title, ngay: v.views, page_ten: 'YouTube' })))
        .filter((h) => !hookDaDung.has(h.id) && !hookBiChan(h) && !hookNhom.some((x) => x.chu.toLowerCase() === h.chu.toLowerCase())).slice(0, 40);
      const ytDat = await xet(hongYt(yt)); hookNhom.push(...ytDat);
      // ĐẨY CỤM CỦA NHÓM LÊN ĐẦU HÀNG CÀO META (spy-on-tc scripts/cao.sh › tu_ke): lượt cào đang chạy chen các cụm này ngay, lượt sau có hook QC thật
      try { const fs = await import('node:fs'), f = '/opt/spy/tep/uu-tien-tu.txt', co = new Set((fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : '').split('\n').map((l) => l.split('\t')[0]));
        const moi = cumNhom.filter((c) => c && !co.has(c)); if (moi.length) { fs.appendFileSync(f, moi.map((c) => `${c}\tUS\n`).join('')); console.log(`· đẩy ${moi.length} cụm nhóm ${nhomHook.join(', ')} lên đầu hàng cào Meta`); } }
      catch (e) { console.error(`· không ghi được sổ ưu tiên cào: ${(e as Error).message}`); }
      console.log(`· kho QC Meta mỏng → hook YouTube nhiều lượt xem: Ngọc giữ ${ytDat.length}/${yt.length} (nhóm ${nhomHook.join(', ')})`);
    }
  }
  // KHO CẠN THẬT (militarycalc 18/11/2026: Ngọc giữ 0/87 QC nhóm + 0/12 YouTube, sinh kho chết mã 1) → luật "dùng lại hook bài ĐÃ ĐĂNG" (anh duyệt 10/11) phải có
  // nguồn: trước đây hooksCho chỉ lấy lại từ hookNhom/hookCuaQc — chính cái kho đã cạn — nên không bao giờ chạy. Nạp hook từ dang.hook của bài đã đăng (không bài đang chờ
  // nào giữ), xét lại qua Ngọc (đọc sổ xet-hook.json, không tốn) rồi đưa vào kho; sinhDe vẫn nhận daDung nên tiêu đề phải mới.
  // ĐIỀU KIỆN ĐẾM PHẢI BỎ hook "kenh:" (29/11/2026, ratesbyroom-scam-or-real #40792): hook kênh KHÔNG nằm trong hookDaDung (dùng lại nhiều lần được) nên
  // `!hookNhom.some(h => !hookDaDung.has(h.id))` LUÔN sai khi kho còn dù chỉ một hook kênh → nhánh nạp lại hook bài đã đăng KHÔNG BAO GIỜ chạy, máy chỉ còn
  // đúng 1 hook kênh "Scam or real? …". Dạng bài khác scam-or-real thì hook đó bị cấm khung (camKhung, may-de.ts) → "hết hook QC dùng được cho đề này"
  // dù sổ còn 17 hook chỉ nằm ở bài đã đăng. Đếm hook QC THẬT chưa dùng, ngưỡng < 3 như nhánh YouTube ở trên.
  const qcChuaDung = () => hookNhom.filter((h) => !h.id.startsWith('kenh:') && !hookDaDung.has(h.id)).length;
  if (qcChuaDung() + cuaQcChuaDung() < 3) {
    // Lịch sử bài đã đăng gồm cả bài lưu trữ: lưu trữ không đồng nghĩa hook sai. Hook bị Phòng Nội dung chặn vẫn bị loại bởi hookBiChan bên dưới.
    const daDang = (await db.execute(sql`SELECT DISTINCT ON (v.dang->'hook'->>'qc') v.dang->'hook'->>'qc' AS qc, v.dang->'hook'->>'goc' AS goc, coalesce((v.dang->'hook'->>'ngay')::int, 0) AS ngay, v.dang->'hook'->>'page' AS page,
        bool_or(v.cham->>'ket' = 'DUYET') OVER (PARTITION BY v.dang->'hook'->>'qc') AS duyet
      FROM xv_may_video v WHERE v.may_id = ${m.id} AND coalesce(v.da_dang, '{}'::jsonb) <> '{}'::jsonb AND v.dang->'hook'->>'qc' IS NOT NULL
      AND v.dang->'hook'->>'qc' NOT LIKE 'kenh:%' AND v.dang->'hook'->>'goc' IS NOT NULL`)) as unknown as { qc: string; goc: string; ngay: number; page: string | null; duyet: boolean }[];
    const lai = daDang.filter((x) => !hookCho.has(x.qc) && !hookNhom.some((h) => h.id === x.qc))
      .map((x) => ({ id: x.qc, chu: sachHook(x.goc), ngay: Number(x.ngay) || 0, page: String(x.page ?? ''), duyet: !!x.duyet })).filter((h) => h.chu.length >= 20 && !hookBiChan(h));
    // HOOK ĐÃ ĐƯỢC PHÒNG NỘI DUNG DUYỆT TRONG BÀI THẬT VÀ ĐÃ LÊN KÊNH = đã có bằng chứng, không chấm lại câu trơn (19/12/2026, ratesbyroom: chấm lại câu hook
    // tách khỏi tiêu đề → Ngọc giữ 1/21, máy "hết hook" và nền Facebook hết bài). Chỉ câu chưa có bài DUYỆT mới qua Ngọc như cũ. hookBiChan ở trên vẫn loại câu bị chặn.
    const tin = lai.filter((h) => h.duyet); hookNhom.push(...tin);
    const canXet = lai.filter((h) => !h.duyet);
    if (tin.length) console.log(`· kho cạn → dùng lại ${tin.length} hook của bài đã DUYỆT và đã đăng (không chấm lại)`);
    lai.splice(0, lai.length, ...canXet);
    if (lai.length) {
      const { xetHookAi } = await nhapCty('worker/cham-dang.mjs');
      const suThat = await import('node:fs').then((f) => { try { return f.readFileSync(new URL(`../su-that/${ma}.md`, import.meta.url), 'utf8'); } catch { return null; } });
      const muc = ((await db.execute(sql`SELECT muc_dich FROM xv_may WHERE ma = ${ma}`)) as unknown as { muc_dich: string | null }[])[0]?.muc_dich ?? null;
      const loi = await xetHookAi(lai.map((h) => ({ qc: h.id, ma, nhan: sp.nhan, muc_dich: muc, su_that: suThat, goc: h.chu, dong: [h.chu], luot_xem: h.ngay })));
      const dat = lai.filter((_, k) => !loi[k]); hookNhom.push(...dat);
      console.log(`· kho cạn → dùng lại hook bài đã đăng: Ngọc giữ ${dat.length}/${lai.length}`);
    }
  }
  hookNhom.unshift(...thangKenh);   // video thắng của kênh: đã chứng minh trên đúng tệp người xem của máy, không qua kho spy
  console.log(`· hook QC gốc: ${hookNhom.length} hook nhóm (chạy lâu nhất ${hookNhom[0]?.ngay ?? 0} ngày), ${hookCuaQc.size} QC gắn góc, ${hookDaDung.size} đã dùng ở bài đang chờ`);
  // KHÔNG có hook QC thì DỪNG: bài hook tự viết bị Phòng Nội dung chặn (cham-dang luật 8) — sinh ra là đốt tiền (31/10: Sidecue / MilitaryCalc / Giỗ Chạp 17 bài SỬA LẠI)
  if (!hookNhom.length && !hookCuaQc.size) { console.error(`✗ máy ${ma}: nhóm spy ${nhomHook.join(', ')} (góc + hook_sp) chưa có QC nào khớp làm hook — cần cào QC cho nhóm (hoặc gắn nhóm lân cận) trước khi sinh`); process.exit(1); }
  return { tt, gocs, hookNhom, hookCuaQc, hookDaDung, hookCho, hooksCho };
}

/** XÉT HOOK CỦA ĐỀ VỪA VIẾT ĐÚNG NHƯ PHÒNG NỘI DUNG (cham-dang.mjs › chamMoi: cùng nhãn xv_may.ten, mục đích, tệp sự thật, dòng = dongHookBai(tiêu đề, đề)) → cùng khoá sổ
 *  xet-hook.json, nên lúc chấm đọc lại đúng kết luận này thay vì hỏi Ngọc lần nữa rồi lật (ratesbyroom 12/11/2026). Bài viết (loai 'bai') / không hook thì không xét. Vài đồng một đề. */
/** KHO DẠNG GAME "Only ONE says ___" của một máy (dùng chung --sinh-game và --nap đề game từ puzzle-books): video thắng của kênh làm hook,
 *  góc spy (goc_sp) xếp dùng ít → nhiều, và tieuDeMoi (tieuDeGame trên 80 tiêu đề gần nhất, tên vừa sinh vào đầu danh sách để cùng lượt không trùng). */
async function khoGame(mayId: number, ma: string) {
  const m = { id: mayId };
  const { THANG_LUOT_XEM, THANG_SAU_NGAY } = await import('../src/lib/xuong-video/luot-xem');
  const { NGAY_DANG_SQL } = await import('../src/lib/xuong-video/luot-xem-db');
  const thang = (await db.execute(sql`SELECT id, dang->>'title' AS title, luot_xem FROM xv_may_video WHERE may_id = ${m.id} AND de ? 'dich' AND luot_xem >= ${THANG_LUOT_XEM}
    AND ${sql.raw(NGAY_DANG_SQL)} <= current_date - ${THANG_SAU_NGAY}::int AND dang->>'title' ~ ${'^Only ONE says [A-Z]+\\.'} ORDER BY luot_xem DESC`)) as unknown as { id: number; title: string; luot_xem: number }[];
  const nhom = (((await db.execute(sql`SELECT goc_sp FROM xv_may WHERE ma = ${ma}`)) as unknown as { goc_sp: number[] | null }[])[0]?.goc_sp ?? []).map(Number);
  const fs = await import('node:fs'), url = process.env.SPY_DATABASE_URL ?? fs.readFileSync('/root/.secrets/spy.env', 'utf8').split('\n').find((l) => l.startsWith('DATABASE_URL='))?.slice(13);
  const spy = (await import('postgres')).default(url!, { max: 1, prepare: false });
  const gocs = (await spy`select sp_id as sp, id, loai, ten from goc where sp_id = any(${nhom}) order by id`) as unknown as { sp: number; id: number; loai: string; ten: string }[]; await spy.end();
  const daCo = (await db.execute(sql`SELECT dang->'goc'->>'id' AS goc FROM xv_may_video WHERE may_id = ${m.id} AND NOT coalesce(luu_tru, false)`)) as unknown as { goc: string | null }[];
  // TIÊU ĐỀ CŨ của máy, MỚI→CŨ như phòng chấm soát khung (cham-dang soatKhuonDaDuyet: id desc limit 80). Dạng game chỉ đổi TỪ trên một khung
  // "Only ONE says ___" → kênh nào chạy dạng này vài chục bài là khung bão hoà, phòng chấm chặn cả loạt (front-porch 28/11/2026: 38 tên cùng khung,
  // 1 bài kẹt SỬA LẠI quá 1 giờ). Khung đã dùng → đổi câu mở bằng mã (tachTieuDe), vẫn giữ ≥35% chữ hook.
  const tenCu = ((await db.execute(sql`SELECT dang->>'title' AS t FROM xv_may_video WHERE may_id = ${m.id} AND NOT coalesce(luu_tru, false) AND dang->>'title' IS NOT NULL ORDER BY id DESC LIMIT 80`)) as unknown as { t: string }[]).map((x) => x.t);
  // từ của ĐỀ, không bao giờ từ của khung cũ (may-de.ts › tieuDeGame); tên vừa sinh vào đầu tenCu ngay → các bài CÙNG LƯỢT không trùng câu mở
  // (front-porch #2087–2091 05/12/2026: 5 bài một lượt cùng "Most people guess wrong on this one." → Phòng Nội dung chặn "cùng khung" cả 5)
  const tieuDeMoi = (dich: string, khung: string) => { const t = tieuDeGame(dich, khung, tenCu); tenCu.unshift(t); return t; };
  const dem = new Map<number, number>(); for (const x of daCo) if (x.goc) dem.set(Number(x.goc), (dem.get(Number(x.goc)) ?? 0) + 1);
  const thuTu = [...gocs].sort((g1, g2) => (dem.get(g1.id) ?? 0) - (dem.get(g2.id) ?? 0));
  return { thang, thuTu, tieuDeMoi, THANG_LUOT_XEM, THANG_SAU_NGAY };
}
async function xetHookNhuCham(ma: string) {
  const { xetHookAi } = await nhapCty('worker/cham-dang.mjs');
  const { dongHookBai } = await import('../src/lib/xuong-video/hook-qc.mjs');
  const r = ((await db.execute(sql`SELECT ten, muc_dich FROM xv_may WHERE ma = ${ma}`)) as unknown as { ten: string; muc_dich: string | null }[])[0];
  const suThat = await import('node:fs').then((f) => { try { return f.readFileSync(new URL(`../su-that/${ma}.md`, import.meta.url), 'utf8'); } catch { return null; } });
  return async (de: { dang: object; de: unknown }): Promise<string | null> => {
    const d = de.dang as { title?: string; loai?: string; hook?: { qc?: string; goc?: string; ngay?: number; luot_xem?: number } }, h = d.hook;
    if (!h?.qc || d.loai === 'bai') return null;
    const [loi] = await xetHookAi([{ qc: h.qc, ma, nhan: r?.ten, muc_dich: r?.muc_dich ?? null, su_that: suThat, goc: h.goc, luot_xem: h.luot_xem ?? (String(h.qc).startsWith('kenh:') ? h.ngay : undefined), dong: dongHookBai(d.title, de.de) }]);
    // câu hook tự nó sai (hứa điều thương hiệu không có / khác ngách) → nhớ hẳn cho máy, lượt sau khoGocHook loại ngay (bảng xv_hook_cam).
    // "nhạt" không ghi: thường là do bản viết lại, máy đề còn thử chép gần nguyên câu.
    if (loi && /hứa điều thương hiệu không có|khác ngách/.test(String(loi)))
      await db.execute(sql`INSERT INTO xv_hook_cam (may_id, qc, chu, ly_do) SELECT id, ${String(h.qc)}, ${h.goc ?? null}, ${String(loi).slice(0, 300)} FROM xv_may WHERE ma = ${ma} ON CONFLICT DO NOTHING`).catch((e) => console.error(`⚠ không ghi được hook cấm ${h.qc}: ${e.message}`));
    return (loi as string | null | undefined) ?? null;
  };
}

if (a.includes('--nap')) {
  const ds = await docStdin();
  if (!Array.isArray(ds) || !ds.length) { console.error('stdin phải là mảng đề'); process.exit(1); }
  // CẶP NGANG + REEL (anh 28/11/2026 "luôn đăng 2 loại cùng lúc"): bản dọc '<slug>-reel' tự mang dang.cap = '<slug>' → máy đăng lên hai bản cùng lượt (puzzle-books nhip-an-toan › capCua)
  for (const d of ds as { slug?: string; dang?: { cap?: string } }[]) if (d?.slug?.endsWith('-reel') && d.dang && !d.dang.cap) d.dang.cap = d.slug.slice(0, -5);
  // ĐỀ GAME "Only ONE says X" từ puzzle-books (phim-moi / de-short kieu 'an') tới đây KHÔNG có góc spy, hook, và tiêu đề là khuôn cứng
  // "Only ONE says X. Can you spot it in 7 seconds?" → Phòng Nội dung chặn chắc chắn cả ba (front-porch #2299 christmas-eve-supper-word-search-an,
  // 05/12/2026). Gắn như --sinh-game ngay lúc nạp: góc spy dùng ít nhất + hook video thắng của kênh + tiêu đề tieuDeGame. Không có video thắng / góc thì để nguyên.
  // nhận biết: mẫu do-chu-mot-dung (deNap của puzzle-books) hoặc dang.kieu 'an'; đề có từ đích; chưa có góc.
  const game = (ds as { mau?: string; de?: { dich?: string }; dang?: Record<string, unknown> }[]).filter((d) => d?.dang && d.de?.dich && !d.dang.goc && (d.mau === 'do-chu-mot-dung' || d.dang.kieu === 'an'));
  if (game.length) {
    const m = await mayTheoMa(db, ma), kg = m ? await khoGame(Number(m.id), ma) : null;
    if (kg?.thang.length && kg.thuTu.length) for (const [k, d] of game.entries()) {
      const h = kg.thang[k % kg.thang.length]!, g = kg.thuTu[k % kg.thuTu.length]!;
      Object.assign(d.dang!, { title: kg.tieuDeMoi(String(d.de!.dich), h.title), dang_bai: 'only-one', goc: { sp: g.sp, id: g.id, loai: g.loai, ten: g.ten },
        hook: { qc: `kenh:${h.id}`, goc: h.title, page: 'video thắng của kênh', ngay: 0, nguon: 'kenh', luot_xem: h.luot_xem } });
    }
    else console.error(`⚠ ${ma}: ${game.length} đề game chưa gắn được góc / hook (video thắng ${kg?.thang.length ?? 0}, góc ${kg?.thuTu.length ?? 0}) — Phòng Nội dung sẽ chặn`);
  }
  console.log(JSON.stringify(await napVideo(db, ma, ds)));
} else if (lay('--nap-nguon') != null) {
  const m = await mayTheoMa(db, ma); if (!m) { console.error(`không có máy ${ma}`); process.exit(1); }
  const tu = BO_DUNG[m.mau]?.tuNguon; if (!tu) { console.error(`mẫu ${m.mau} chưa có tuNguon`); process.exit(1); }
  const ds = (JSON.parse(readFileSync(lay('--nap-nguon')!, 'utf8')) as never[]).map((x) => tu(x));
  const kq = await napVideo(db, ma, ds as never); await ghiNguon(db, ma, { dung: 0, tong: ds.length });
  console.log(JSON.stringify(kq));
} else if (lay('--ke-hoach') != null) {
  const ngay = lay('--ke-hoach')!; if (!/^\d{4}-\d{2}-\d{2}$/.test(ngay)) { console.error('--ke-hoach cần ngày YYYY-MM-DD'); process.exit(1); }
  process.stdout.write(JSON.stringify(await db.execute(sql`SELECT ho, nen, format, dang, can_dung, goc, dich FROM ke_hoach_goc WHERE may = ${ma} AND ngay = ${ngay}::date`)));
} else if (a.includes('--ds')) {
  process.stdout.write(JSON.stringify(await dsVideoDang(db, ma, a.includes('--ca-luu-tru'))));
} else if (lay('--gan-vx') != null) {
  // GẮN CLIP VIDEOEXPRESS vào cảnh (31/10/2026): worker iMac scripts/vx-may.mts tải clip về rồi scp lên box3 → đây nạp R2 + ghi de.canh[i].vx.
  //   --gan-vx <video_id> <cảnh i> <tệp mp4 trên box3>
  const [idV, iC, tep] = [Number(lay('--gan-vx')), Number(a[a.indexOf('--gan-vx') + 2]), a[a.indexOf('--gan-vx') + 3]];
  if (!(idV > 0) || !(iC >= 0) || !tep) { console.error('dùng: --gan-vx <video_id> <cảnh i> <tệp mp4>'); process.exit(2); }
  const { uploadToR2 } = await import('../src/lib/r2'), fs = await import('node:fs');
  const url = await uploadToR2(`xuong-video/may/vx-${idV}-${iC}-${Date.now().toString(36)}.mp4`, fs.readFileSync(tep), 'video/mp4');
  if (!url) { console.error('không đẩy được clip lên R2'); process.exit(1); }
  await db.execute(sql`UPDATE xv_may_video SET de = jsonb_set(de, ${`{canh,${iC},vx}`}::text[], to_jsonb(${url}::text)), updated_at = now() WHERE id = ${idV} AND jsonb_array_length(de->'canh') > ${iC}`);
  console.log(`✓ cảnh ${iC} của video #${idV} → ${url}`);
} else if (a.includes('--cho-code')) {
  // HÀNG CHỜ SHOT CODE (01/11/2026): in JSON video đang chờ iMac dựng lớp hình — kèm dữ liệu trang (cau) + tên trang theo sổ mẫu. Worker: scripts/shot-code/may.mts
  const { choHinhCode } = await import('../src/lib/xuong-video/may');
  const ds = await choHinhCode(db, Number(lay('--so') ?? 10));
  console.log(JSON.stringify(ds.map((x) => { const sc = BO_DUNG[x.mau]?.shotCode; return sc ? { id: x.id, slug: x.slug, mau: x.mau, phien: x.phien, nen_url: x.nen_url, trang: sc.trang, cau: sc.cau(x.de) } : null; }).filter(Boolean)));
} else if (lay('--gan-code') != null) {
  // GẮN LỚP HÌNH SHOT CODE: iMac scp MP4 lên box3 → đây nạp R2 + ghi hinh_code.url rồi xuất lại video (ghép tiếng, khung, ảnh). Xoá tệp tạm sau khi nạp.
  //   --gan-code <video_id> <phiên> <tệp mp4 trên box3>
  const i = a.indexOf('--gan-code'), [idV, phien, tep] = [Number(a[i + 1]), a[i + 2], a[i + 3]];
  if (!(idV > 0) || !phien || !tep) { console.error('dùng: --gan-code <video_id> <phiên> <tệp mp4>'); process.exit(2); }
  const { uploadToR2 } = await import('../src/lib/r2'), fs = await import('node:fs'), { ganHinhCode } = await import('../src/lib/xuong-video/may');
  const url = await uploadToR2(`xuong-video/may/code-${idV}-${Date.now().toString(36)}.mp4`, fs.readFileSync(tep), 'video/mp4');
  fs.rmSync(tep, { force: true });
  if (!url) { console.error('không đẩy được lớp hình lên R2'); process.exit(1); }
  const r = await ganHinhCode(db, idV, url, phien);
  console.log(r.ok ? `✓ #${idV} → ${r.url}` : `✗ #${idV}: ${r.loi}`); if (!r.ok) process.exit(1);
} else if (lay('--xuat') != null) {
  const muc = lay('--xuat')!, mauLoc = lay('--mau'), mMay = await mayTheoMa(db, ma);
  const ds = Object.entries(await dsVideoDang(db, ma)).filter(([slug, x]) => (muc === 'all' ? true : muc === 'all-chua' ? !x.file_url && !(x.loai === 'link' && x.xuat_luc) : slug === muc)).filter(([, x]) => !mauLoc || ((x as { mau?: string | null }).mau ?? mMay?.mau) === mauLoc);   // bài link không có video: đã chốt bản (xuat_luc) là xong
  if (!ds.length) { console.error(muc === 'all-chua' ? 'không còn video nào chưa dựng' : `không có video "${muc}" (đang dùng) trong máy ${ma}`); process.exit(muc === 'all-chua' ? 0 : 1); }
  let hong = 0, i = 0;
  const SONG_SONG = Math.min(8, Math.max(1, Number(lay('--song-song') ?? 3))), lam = async () => { while (i < ds.length) {
    const [slug, x] = ds[i++]!, t = Date.now(), r = await xuatVideo(db, Number(x.id));
    console.log(r.ok ? `✓ ${slug} ${((Date.now() - t) / 1000).toFixed(1)}s` : `✗ ${slug}: ${r.loi}`); if (!r.ok) hong++;
  } };
  await Promise.all(Array.from({ length: Math.min(SONG_SONG, ds.length) }, lam));
  if (hong) process.exit(1);
} else if (lay('--anh') != null) {
  const muc = lay('--anh')!, ds = Object.entries(await dsVideoDang(db, ma)).filter(([slug, x]) => x.file_url && (muc === 'all-chua' ? !(x.anh as string[] | undefined)?.length : slug === muc));
  let hong = 0;
  for (const [slug, x] of ds) { const r = await bucAnh(db, Number(x.id)); console.log(r.ok ? `✓ ${slug} ${r.so} ảnh` : `✗ ${slug}: ${r.loi}`); if (!r.ok) hong++; }
  if (!ds.length) console.error('không có video nào cần cắt ảnh');
  if (hong) process.exit(1);
} else if (lay('--ghi-dang') != null) {
  const i = a.indexOf('--ghi-dang'), slug = a[i + 1], nen = a[i + 2];
  if (!slug || !nen) { console.error('dùng: --ghi-dang <slug> <nền> < x.json'); process.exit(2); }
  if (!(await ghiDang(db, ma, slug, nen, await docStdin()))) { console.error(`không có video "${slug}" trong máy ${ma}`); process.exit(1); }
  console.log(`✓ sổ đăng ${slug} · ${nen}`);
} else if (a.includes('--nhat-ky')) {
  await ghiNhatKy(db, ma, await docStdin()); console.log('✓ nhật ký');
} else if (lay('--sinh-kho') != null) {
  // LẤP KHO VIDEO cho máy (anh 29/10/2026: Page cũ #625 hết bài DUYỆT để hẹn — --sinh-de chỉ sinh theo ô kế hoạch tuần, Page cũ không có ô): N đề VIDEO
  // (dạng ra MP4 — Reel lên Page được), góc spy CHƯA DÙNG của máy trước, dạng xoay vòng; nạp + dựng; Phòng Nội dung chấm như mọi bài. TỐN TIỀN (chữ AI ckey,
  // sinhJson tự gác ngưỡng) — chạy lô lớn qua nút ✅ Duyệt trên Telegram (worker/duyet-chi.mjs) hoặc DUYET_SINH_1_LAN=1 ngay sau khi anh duyệt.
  // máy lấp kho bằng lệnh riêng ở iMac (kieu-sx.json › _kho.rieng.<máy>.chay 'imac': kênh lịch sử làm tập đầy đủ + thumbnail, Mia đề Reel phim thật / ảnh đời thường)
  // không lấp bằng đề short — 19/11/2026 --sinh-kho cho kênh lịch sử ra 2 bài top-n / so-sanh link trống, Phòng Nội dung chặn cứng. Từ chối, in đúng lệnh (sx-may.mjs gọi nó).
  { const K = JSON.parse((await import('node:fs')).readFileSync(new URL('../kieu-sx.json', import.meta.url), 'utf8'))._kho ?? {};
    if (K.rieng?.[ma]?.chay === 'imac') { console.error(`✗ máy ${ma} lấp kho bằng lệnh riêng ở iMac — KHÔNG --sinh-kho. Chạy: node scripts/sx-may.mjs --may ${ma} (gọi ${[K.rieng[ma].lenh].flat().join(' ')})`); process.exit(1); } }
  const N = Math.max(1, Math.min(40, Number(lay('--sinh-kho')) || 10)), m = await mayTheoMa(db, ma); if (!m) { console.error(`không có máy ${ma}`); process.exit(1); }
  const { sinhDe } = await import('../src/lib/xuong-video/may-de');
  const sp = await spCua(ma), dl = (sp.ngach ?? []).includes('du-lich');
  // giai-thich-giong: lời dẫn giọng AI heygen (bước 6, 30/10/2026) — mỗi video thêm ~$0,002–0,004 tiền giọng, cộng vào tổng lượt. --dang <mã>: chỉ sinh đúng một dạng (thử mẫu mới)
  // giai-thich-giong RA KHỎI vòng xoay tự lấp kho (19/12/2026): video của dạng này chờ worker VideoExpress iMac (vx-may.mts) làm clip từng cảnh, worker đó không chạy
  // (anh không duyệt tiến trình nền 16/11) → 14 ngày 13 đề, 0 video, mỗi đề chiếm một suất Máy SX trong khi nền vẫn "hết bài". Còn gọi được bằng --dang giai-thich-giong.
  const DANG_TAT_CA = ['lam-tuong', 'dung-sai', 'top-n', 'so-sanh', 'spot-the-fake', 'cau-do-meo', 'vat-lac-loai', 'canh-dong', ...(dl ? ['cau-noi-theo-nuoc'] : [])];
  // --dang bai-link: lấp kho BÀI LINK (nền fb_link / x_link) — không video, chỉ chữ + một ảnh Pexels; sx-may.mjs gọi khi kho link của máy cạn (18/11/2026)
  const coLink = ((m.dang ?? []) as { nen?: string }[]).some((d) => /^(fb|facebook|x)_link/.test(String(d.nen ?? '')));
  const coPoll = ((m.dang ?? []) as { nen?: string }[]).some((d) => /^x_poll/.test(String(d.nen ?? '')));   // --dang binh-chon: lấp kho nền x_poll (18/11/2026)
  // VÒNG XOAY PHẢI NHỚ QUA CÁC LƯỢT (anh 15/12/2026 "cần thêm video đa dạng"): trước đây i = 0 mỗi lượt, mà Máy SX mỗi lượt chỉ lấp 1–3 bài → lượt nào cũng
  // rơi vào dạng đầu danh sách: 30 ngày ra 130 lam-tuong + 52 dung-sai, các dạng khác 2–11 bài. Giờ xếp dạng theo số bài MÁY NÀY đã có 30 ngày qua, ít trước.
  const demDang = new Map(((await db.execute(sql`SELECT v.dang->>'dang_bai' AS d, count(*)::int AS n FROM xv_may_video v
    WHERE v.may_id = ${m.id} AND v.xuat_luc > now() - interval '30 days' GROUP BY 1`)) as unknown as { d: string | null; n: number }[]).map((x) => [x.d ?? '', x.n]));
  const DANG_VIDEO = lay('--dang') ? [...DANG_TAT_CA, 'giai-thich-giong', ...(coLink ? ['bai-link'] : []), ...(coPoll ? ['binh-chon'] : [])].filter((d) => d === lay('--dang')) : xepItTruoc(DANG_TAT_CA, demDang);
  if (!DANG_VIDEO.length) { console.error(`--dang ${lay('--dang')} không phải dạng video (${DANG_TAT_CA.join(', ')})`); process.exit(1); }
  const { tt, gocs, hooksCho, hookDaDung, hookCho } = await khoGocHook(ma, Number(m.id), sp), xetHook = await xetHookNhuCham(ma);
  // DỪNG BÀI TIẾNG VIỆT MỌI NỀN (anh 07/12/2026): máy có góc chỉ thị trường VN không sinh bài nữa — đổi góc sang người Việt ở nước ngoài (tiếng Anh) rồi chạy lại.
  if (chiVN(tt)) { console.error(`✗ máy ${ma}: mọi góc spy là thị trường VN — bài tiếng Việt đã dừng ở mọi nền (anh 07/12/2026). Gắn góc tiếng Anh (US/CA/AU/UK) trước khi --sinh-kho.`); process.exit(1); }
  const daCo = (await db.execute(sql`SELECT v.dang->'goc'->>'id' AS goc, v.dang->>'title' AS title FROM xv_may_video v WHERE v.may_id = ${m.id} AND NOT coalesce(v.luu_tru, false) ORDER BY v.id DESC`)) as unknown as { goc: string | null; title: string | null }[];
  const dem = new Map<number, number>(); for (const x of daCo) if (x.goc) dem.set(Number(x.goc), (dem.get(Number(x.goc)) ?? 0) + 1);
  const thuTu = [...gocs].sort((g1, g2) => (dem.get(g1.id) ?? 0) - (dem.get(g2.id) ?? 0));   // góc chưa dùng trước, rồi góc dùng ít
  const daDung = daCo.map((x) => x.title ?? '').filter(Boolean);   // mới → cũ, 80 tên đầu đúng thứ tự phòng chấm soát khung
  let vnd = 0, n = 0, i = 0, hongLien = 0; const ra: string[] = [];
  // HOOK BỊ PHÒNG NỘI DUNG CHẶN TRONG LƯỢT → cấm cho MỌI đề sau của lượt. Trước đây mỗi đề tự bỏ hook của mình, đề kế lại chọn
  // đúng câu vừa bị chặn (ratesbyroom-scam-or-real 29/11/2026 #40800 so-sanh + #40801 spot-the-fake: cùng hook Prague chết cả hai đề,
  // đốt 2×3 lượt gọi). Hook còn hợp ngách thì đề kế vẫn có kho dùng, không mất gì.
  const hookChan = new Set<string>();
  // MỘT ĐỀ HỎNG KHÔNG ĐƯỢC LÀ 0 BÀI (05/12/2026, ratesbyroom + examweight --sinh-kho 0/1: góc duy nhất thử đúng MỘT dạng, Ngọc chặn hook 3 lượt là bỏ cả lượt):
  // góc hỏng ở dạng này → thử tiếp dạng KẾ trong vòng xoay (tối đa 3 dạng / góc — khác khuôn đề = khác cách viết tiêu đề), hết góc mà chưa đủ N thì đi thêm vòng góc
  // (tối đa 3 vòng; daDung chặn tiêu đề trùng). "hỏng liền" đếm theo GÓC đã thử đủ dạng; vẫn dừng ngay khi chạm trần tiền.
  const thuDang = Math.min(3, DANG_VIDEO.length);
  // ĐANG SẢN XUẤT SỐNG (so-kenh G3 kênh social, 18/12/2026): mỗi đề một dấu xv_may.nguon.dang_lam_ds[kho-<pid>-<n>] như máy làm tập (box3.mjs › dauDangLam) →
  // mos2 › Kênh nội dung hiện bài đang trong lò (viết đề → dựng video); xong / hỏng thì gỡ. Dấu kho- mồ côi > 2 giờ (lượt chết giữa chừng) gỡ ở đầu lượt.
  const dau = async (id: string, patch: Record<string, unknown> | null) => { try { await db.execute(sql.raw(sqlDauDangLam(ma, id, patch ? { ...patch, buoc_luc: new Date().toISOString() } : null))); } catch (e) { console.error(`⚠ dấu đang sản xuất: ${String((e as Error).message).split('\n')[0]}`); } };
  await db.execute(sql`UPDATE xv_may SET nguon = jsonb_set(nguon, '{dang_lam_ds}', coalesce((SELECT jsonb_object_agg(key, value) FROM jsonb_each(nguon->'dang_lam_ds')
    WHERE key NOT LIKE 'kho-%' OR (value->>'luc')::timestamptz > now() - interval '2 hours'), '{}'::jsonb)) WHERE ma = ${ma} AND jsonb_typeof(nguon->'dang_lam_ds') = 'object'`).catch(() => undefined);
  vongGoc: for (let vong = 0; vong < 3 && n < N; vong++) for (const g of thuTu) {
    if (n >= N) break vongGoc;
    let kq: Awaited<ReturnType<typeof sinhDe>> | null = null, d = ''; const loiG: string[] = [];
    const idDau = `kho-${process.pid}-${n + 1}`; await dau(idDau, { ten: `góc #${g.id}`, buoc: 'viết đề', so: n + 1, tong: N });
    for (let t = 0; t < thuDang; t++) {
      const hk = hooksCho(g, n, hookChan); if (!hk.length) { await dau(idDau, null); ra.push(`· hết hook QC chưa dùng (${hookDaDung.size} hook đều đã có bài chờ đăng) — dừng lượt`); break vongGoc; }
      d = DANG_VIDEO[i++ % DANG_VIDEO.length]!;
      kq = await sinhDe({ sp, goc: g, dang_bai: d, daDung, hooks: hk, xetHook, bo: [...hookChan], dich: lay('--dich') || null, ve: lay('--ve') || null }); vnd += kq.vnd;   // --dich <link> --ve "<tiêu đề + sapo>": bài về đúng một trang đích (lich-su/chia-se-blog.mjs)
      if (kq.ok) break; for (const id of kq.bo ?? []) hookChan.add(id); loiG.push(`${d}: ${kq.loi}`); if (/TỐN TIỀN/.test(kq.loi)) break;
    }
    // 2 góc hỏng liền (mỗi góc đã thử đủ dạng = 6 đề) = lỗi hệ thống, không phải đề xấu → dừng, không đốt tiền tiếp (31/10/2026: 5/6 hỏng cùng một lỗi, 449₫)
    if (!kq || !kq.ok) { await dau(idDau, null); ra.push(`✗ #${g.id} ${loiG.join(' | ')}`); hongLien++; if (loiG.some((l) => /TỐN TIỀN/.test(l)) || hongLien >= 2) { if (hongLien >= 2) ra.push('· 2 góc hỏng liền (mỗi góc đã thử nhiều dạng) — dừng lượt'); break vongGoc; } continue; }
    hongLien = 0; await dau(idDau, { ten: kq.de.dang.title ?? kq.de.slug, buoc: 'dựng video' });
    await napVideo(db, ma, [kq.de]); daDung.push(kq.de.dang.title ?? ''); const hq = (kq.de.dang as { hook?: { qc?: string } }).hook?.qc; if (hq) { hookDaDung.add(hq); hookCho.add(hq); }
    const v = ((await db.execute(sql`SELECT id FROM xv_may_video WHERE may_id = ${m.id} AND slug = ${kq.de.slug}`)) as unknown as { id: number }[])[0];
    const x = v ? await xuatVideo(db, Number(v.id)) : { ok: false as const, loi: 'không thấy dòng vừa nạp' };
    if (v) { const gv = Number(((await db.execute(sql`SELECT de->>'giong_vnd' AS g FROM xv_may_video WHERE id = ${v.id}`)) as unknown as { g: string | null }[])[0]?.g ?? 0); if (gv) { vnd += gv; kq.vnd += gv; } }   // tiền giọng lời dẫn (giong-heygen.ts) vào tổng lượt
    await dau(idDau, null);
    ra.push(`${x.ok ? '✓' : '⚠'} #${g.id} ${d} → ${kq.de.slug} (${Math.round(kq.vnd)}₫)${x.ok ? '' : ` · dựng ✗ ${x.loi}`}`); n++;
  }
  console.log(ra.join('\n')); console.log(`sinh kho ${ma}: ${n}/${N} đề, ${Math.round(vnd)}₫`);
} else if (a.includes('--lam-lai-sua')) {
  // TỰ LÀM LẠI BÀI SOCIAL BỊ SỬA LẠI (anh 10/11/2026: 9 bài Scam or Real? kẹt SỬA LẠI từ 01/11, không máy nào làm lại — máy kênh có vòng này, bài social thì không).
  // Bài chưa đăng nền nào, chưa cất, Phòng Nội dung chặn CHỈ vì lỗi đề sửa được bằng đề mới (hook khác ngách / hứa sai / nhạt / sửa xa QC gốc, tiêu đề trùng, chưa gắn góc)
  // → sinh đề mới CÙNG góc + CÙNG dạng với hook khác (kho đã qua Ngọc lọc; hook của bài cũ vẫn tính "đã dùng" nên không quay lại) → nạp + dựng → cất bài cũ (luu_tru, không xoá,
  // dang.thay_bang = slug mới). Mỗi chuỗi tối đa 3 lần (dang.lam_lai), quá thì in ✗ để báo người. Chữ AI ckey vài chục đồng / đề (sinhJson tự gác ngưỡng tiền).
  //   --lam-lai-sua [--toi-da N]   (mặc định 5 bài / lượt) — Phòng Nội dung (cty cham-dang.mjs › nhipChamDang) gọi sau mỗi lượt chấm
  const N = Math.max(1, Math.min(20, Number(lay('--toi-da')) || 5)), m = await mayTheoMa(db, ma); if (!m) { console.error(`không có máy ${ma}`); process.exit(1); }
  // MỘT LƯỢT MỖI MÁY + TRẦN GIỜ (30/11/2026, etp2 "chết toi"): Khang gọi lệnh này qua ssh; ssh hết giờ bị cắt nhưng tiến trình trên box3 sống tiếp (không tty → không SIGHUP)
  // → 5 lượt mồ côi chạy 6–19 giờ, esimfares 4 bản chồng nhau, CPU box3 0% rỗi, mọi app trên box chậm / 503. Khoá tệp theo máy (pid chết = khoá cũ, chiếm lại)
  // + quá HAN_NHAN thì không nhận bài mới, quá HAN_CUNG thì tự thoát dù đang kẹt ở đâu.
  const { openSync, writeSync, closeSync, unlinkSync } = await import('node:fs');
  const khoaTep = `/tmp/may-dung-lam-lai-${ma.replace(/[^a-z0-9-]/gi, '_')}.khoa`;
  const chiemKhoa = (): boolean => { try { const fd = openSync(khoaTep, 'wx'); writeSync(fd, String(process.pid)); closeSync(fd); return true; } catch { return false; } };
  if (!chiemKhoa()) {
    const pid = Number(readFileSync(khoaTep, 'utf8')) || 0; let song = false; try { if (pid) { process.kill(pid, 0); song = true; } } catch { /* pid đã chết */ }
    if (song) { console.log(`làm lại ${ma}: đang có lượt khác chạy (pid ${pid}) — bỏ lượt này`); process.exit(0); }
    try { unlinkSync(khoaTep); } catch { /* lượt khác vừa xoá */ }
    if (!chiemKhoa()) { console.log(`làm lại ${ma}: lượt khác vừa chiếm khoá — bỏ lượt này`); process.exit(0); }
  }
  process.on('exit', () => { try { if (Number(readFileSync(khoaTep, 'utf8')) === process.pid) unlinkSync(khoaTep); } catch { /* đã xoá */ } });
  const HAN_NHAN = Date.now() + 40 * 60_000;
  setTimeout(() => { console.error(`✗ làm lại ${ma}: quá 50 phút — tự thoát (trần giờ, tránh mồ côi ăn CPU box3)`); process.exit(124); }, 50 * 60_000).unref();
  // "dính đuôi nhãn của QC gốc" (hook-qc.mjs › loiHook) cũng là lỗi hook nhưng câu không có chữ "hook" → bài saidly kẹt mãi (10/11/2026)
  // "hình: chữ … đè / undefined" do MẪU dựng (đã sửa ở mau-dung.ts) — đề mới dựng lại bằng mẫu hiện hành xử luôn; vẫn hỏng thì sau 3 lần in ✗ cho người (saidly #1008, 11/11/2026)
  // "tiêu đề cùng khung" (cham-dang 6b, 28/11/2026) là lỗi ĐỀ như "tiêu đề trùng" nhưng câu chặn không có chữ "trùng" → 15 bài 5 máy (militarycalc 8, front-porch 3,
  // ratesbyroom 3, astrolas 1, examweight 1) nằm kẹt quá 1 giờ vì vòng tự làm lại KHÔNG nhận bài (examweight lam-tuong-60913). Thêm vào đây.
  const SUA_DUOC = /hook|câu móc|tiêu đề trùng|tiêu đề cùng khung|chưa gắn góc|sửa quá xa|đuôi nhãn|^hình:|^hình lệch chủ đề tiêu đề|đã \d+\/\d+ lượt chấm chưa DUYỆT/;
  // Bình luận ngắn chỉ viết lại khi lỗi nằm ở chính chữ bình luận; bài dài / Quora hết lượt chấm cũng được viết lại vì đó vẫn là lỗi ở chữ bài.
  const LOI_KIEM_BAI = /^Phòng Nội dung \(kiem-bai\) chưa DUYỆT bản này: (?:SUA_LAI|KHONG_DUYET|không nộp được: bai:\/\/.*đã \d+\/\d+ lượt chấm chưa DUYỆT)$/;
  // Gốc 08/12/2026 (x-2126908163551338775, esimfares-before-you-land): bản chấm chỉ trả câu chung "Phòng Nội dung (kiem-bai) chưa DUYỆT bản này: KHONG_DUYET"
  // mà thước chấm lại chấm theo bài dài (đòi bối cảnh video YouTube cho một bình luận trên bài X) → nhánh bình luận chỉ nhận đúng một câu lỗi tiếng Việt
  // nên bài KHÔNG BAO GIỜ được nhận để viết lại. Thước nay chấm theo nền (chuan-binh-luan.md); câu chung của phòng chấm cũng là lỗi làm lại được,
  // vì đó là tín hiệu duy nhất phòng chấm trả cho bài ngắn — lỗi còn lại phải nằm ở CHÍNH CHỮ bình luận, không phải thiếu ảnh / FAQ / bối cảnh video.
  const LOI_CHU_BL = /^chữ đăng có tiếng Việt\b|^từ máy:|^(?:tiêu đề trùng|hook nhạt|hook hứa điều thương hiệu không có|hook mượn từ QC khác ngách|câu móc|sửa quá xa)|^Phòng Nội dung \(kiem-bai\) chưa DUYỆT bản này: (?:SUA_LAI|KHONG_DUYET)$/;
  // GAME "Only ONE says X" (front-porch, 05/12/2026): đề do --sinh-game dựng từ DANH SÁCH TỪ, không phải sinhDe AI. Lỗi tiêu đề cùng khung / trùng
  // chỉ cần đặt lại tiêu đề bằng tieuDeGame (giữ từ, đổi khung); lỗi "hình:" thì xuatVideo tự bỏ nền bị chặn (nen_bo) + xếp lại lớp hình cho iMac.
  // Trước đây nhánh này rơi vào đường sinhDe → bài game kẹt SUA_LAI mãi (2087–2091).
  // "hook hứa điều thương hiệu không có" trên bài game = câu tự nhận ("Most people guess wrong…", 2085/2086) — khung tieuDeGame không hứa gì nên đặt lại tiêu đề là xử.
  // "sửa quá xa hook QC gốc": tiêu đề game giữ < 35% chữ hook (front-porch #2304 05/12/2026, tieuDeGame cũ đo trên khung đã thay từ) — đặt lại tiêu đề là xử.
  const GAME_SUA = /cùng khung|tiêu đề trùng|hứa điều thương hiệu không có|sửa quá xa hook|^hình:|^hình lệch chủ đề tiêu đề/;
  const gameIds = new Set<number>();
  {
    const { tieuDeGame } = await import('../src/lib/xuong-video/may-de');
    const ga = ((await db.execute(sql`SELECT v.id, v.slug, v.de->>'dich' AS dich, v.dang, v.cham->'chan_cung' AS chan FROM xv_may_video v WHERE v.may_id = ${m.id} AND NOT coalesce(v.luu_tru, false)
      AND v.cham->>'ket' = 'SUA_LAI' AND coalesce(v.da_dang, '{}'::jsonb) = '{}'::jsonb AND v.dang->>'dang_bai' = 'only-one'
      -- chỉ bài Phòng Nội dung đã chấm ĐÚNG bản hiện tại (dang + xuat_luc) và không chờ iMac dựng hình: chạy lại khi bản sửa chưa được chấm thì
      -- cộng lam_lai oan (05/12/2026: 2087–2091 lên 2/3 sau hai lượt liền, bài chưa kịp chấm)
      AND v.cham->>'dang' = md5(v.dang::text) AND v.cham->>'xuat' = v.xuat_luc::text AND coalesce(v.hinh_code->>'cho', 'false') <> 'true' ORDER BY v.id`)) as unknown as { id: number; slug: string; dich: string | null; dang: Record<string, unknown>; chan: string[] | null }[])
      .filter((v) => (v.chan ?? []).length > 0 && (v.chan ?? []).every((c) => GAME_SUA.test(c)));
    if (ga.length) {
      const tenMay = ((await db.execute(sql`SELECT id, dang->>'title' AS t FROM xv_may_video WHERE may_id = ${m.id} AND NOT coalesce(luu_tru, false) AND dang->>'title' IS NOT NULL ORDER BY id DESC`)) as unknown as { id: number; t: string }[]);
      for (const v of ga) {
        gameIds.add(Number(v.id));
        const lan = Number((v.dang as { lam_lai?: number }).lam_lai ?? 0), cu = String(v.dang.title ?? '');
        // Cho phép cứu bài chạm trần nếu lỗi vẫn là tiêu đề; bộ sinh loại trừ toàn bộ tiêu đề cũ.
        const loiTieuDe = (v.chan ?? []).some((c) => /cùng khung|tiêu đề trùng|hứa điều thương hiệu không có|sửa quá xa hook/i.test(c));
        const loiHinh = (v.chan ?? []).some((c) => /^hình:|^hình lệch chủ đề tiêu đề/i.test(c));
        if (lan >= 3 && !loiTieuDe && !loiHinh) { console.log(`✗ ${v.slug}: đã làm lại 3 lần vẫn SỬA LẠI — cần người xem (${(v.chan ?? []).join(' · ').slice(0, 160)})`); continue; }
        if (!v.dich) { console.log(`✗ ${v.slug}: đề game thiếu từ đích`); continue; }
        const khung = String(v.dang.title ?? (v.dang as { hook?: { goc?: string } }).hook?.goc ?? '');
        const tenCu = tenMay.filter((x) => Number(x.id) !== Number(v.id)).map((x) => x.t);
        const moi = loiTieuDe ? tieuDeGame(v.dich, khung, [cu, ...tenCu]) : cu;
        if (loiTieuDe && (!moi || moi === cu)) { console.log(`✗ ${v.slug}: không tìm được tiêu đề mới khác khung`); continue; }
        const o = tenMay.find((x) => Number(x.id) === Number(v.id)); if (o) o.t = moi;
        await db.execute(sql`UPDATE xv_may_video SET dang = dang || ${JSON.stringify({ title: moi, lam_lai: lan + 1 })}::jsonb, updated_at = now() WHERE id = ${v.id}`);
        const x = await xuatVideo(db, Number(v.id));
        console.log(`${x.ok || x.cho ? '✓' : '✗'} ${v.slug}: ${cu === moi ? 'giữ tiêu đề' : `"${cu}" → "${moi}"`} · ${x.ok ? 'export lại' : x.loi.slice(0, 120)}`);
      }
    }
  }
  const ds0 = ((await db.execute(sql`SELECT v.id, v.slug, v.mau, v.dang, v.cham->'chan_cung' AS chan, v.cham->'canh_bao' AS canh FROM xv_may_video v WHERE v.may_id = ${m.id} AND NOT coalesce(v.luu_tru, false)
    AND v.cham->>'ket' = 'SUA_LAI' AND coalesce(v.da_dang, '{}'::jsonb) = '{}'::jsonb ORDER BY v.id`)) as unknown as { id: number; slug: string; mau: string | null; dang: Record<string, unknown> | null; chan: string[] | null; canh: string[] | null }[])
    .filter((v) => {
      const binhLuan = v.dang?.loai === 'bai' && (v.dang?.dang_bai === 'binh-luan' || v.dang?.nen_bl);
      const loi = [...(v.chan ?? []), ...(v.canh ?? [])].filter((c) => binhLuan || !LOI_KIEM_BAI.test(c));
      return binhLuan ? loi.length > 0 && loi.every((c) => LOI_CHU_BL.test(c)) : loi.length > 0 && loi.every((c) => SUA_DUOC.test(c));
    });
  // Chỉ xét các bài đã tồn tại khi bắt đầu lượt. Bài thay thế mới tạo có thể lập tức bị chấm lại,
  // nhưng không được quay vào cùng vòng làm lại lần nữa; lượt chấm kế tiếp sẽ quyết định bước sau.
  const idsLucDau = new Set(ds0.map((v) => Number(v.id)).filter((id) => !gameIds.has(id)));
  // Bài dài / câu trả lời đi đường puzzle-books, không có mẫu social để sinh lại ở đây.
  const { MAU_CUA_DANG, LAP_LINK } = await import('../src/lib/xuong-video/may-de');
  // DẠNG suy từ slug khi bài cũ THIẾU dang.dang_bai (bài nạp từ lô cũ / đề rút gọn): lọc chỉ đọc dang_bai thì bài đó bị bỏ IM LẶNG —
  // "làm lại 0/N" mà không nói vì sao (militarycalc top-n-43011-3-ways-veterans, 28/11/2026: bài kẹt cùng khung tên, máy không bao giờ nhận).
  // Cùng cách suy với đoạn dưới (dangCu) để hai chỗ không lệch nhau.
  const dangCua = (v: { slug: string; mau: string | null; dang: Record<string, unknown> | null }) => String(v.dang?.dang_bai ?? '')
    || (v.dang?.loai === 'bai' && v.dang?.nen_bl ? 'binh-luan' : '')
    || Object.keys(MAU_CUA_DANG).find((k) => v.slug.startsWith(`${k}-`)) || (v.mau && v.mau in MAU_CUA_DANG ? v.mau : '');
  const ds = ds0.filter((v) => idsLucDau.has(Number(v.id)) && (() => { const dang = dangCua(v); return dang === 'binh-luan' || dang === LAP_LINK || Boolean(MAU_CUA_DANG[dang]); })());
  const ds0Con = ds0.filter((v) => !gameIds.has(Number(v.id)));
  if (!ds.length) { console.log(`làm lại ${ma}: không có bài SỬA LẠI sửa được bằng đề mới${ds0Con.length ? ` — ${ds0Con.length} bài là dạng dài / trả lời, đi đường puzzle-books: ${ds0Con.map((v) => `${v.slug} (${String(v.dang?.dang_bai ?? v.mau ?? '?')})`).join(', ')}` : ''}`); process.exit(0); }
  const { sinhDe } = await import('../src/lib/xuong-video/may-de');
  const sp = await spCua(ma), { tt, gocs, hooksCho, hookDaDung, hookCho } = await khoGocHook(ma, Number(m.id), sp), xetHook = await xetHookNhuCham(ma);
  if (chiVN(tt)) { console.error(`✗ máy ${ma}: thị trường VN — bài tiếng Việt đã dừng ở mọi nền (anh 07/12/2026), không làm lại bằng tiếng Việt.`); process.exit(1); }
  const daDung = ((await db.execute(sql`SELECT dang->>'title' AS t FROM xv_may_video WHERE may_id = ${m.id} ORDER BY id DESC`)) as unknown as { t: string | null }[]).map((x) => x.t ?? '').filter(Boolean);
  let vnd = 0, n = 0; const ra: string[] = []; const hookChan = new Set<string>();
  for (const v of ds) {
    if (n >= N) break;
    if (Date.now() > HAN_NHAN) { ra.push(`· quá 40 phút — dừng nhận bài, lượt sau làm tiếp (${ds.length - n} bài còn chờ)`); break; }
    const lan = Number((v.dang as { lam_lai?: number } | null)?.lam_lai ?? 0);
    if (lan >= 3) { ra.push(`✗ ${v.slug}: đã làm lại 3 lần vẫn SỬA LẠI — cần người xem (${(v.chan ?? []).join(' · ').slice(0, 160)})`); continue; }
    const gocId = Number((v.dang as { goc?: { id?: number } } | null)?.goc?.id ?? 0);
    const g = gocs.find((x) => x.id === gocId) ?? gocs[0]; if (!g) { ra.push(`✗ ${v.slug}: nhóm spy không còn góc`); continue; }
    const hk = hooksCho(g, n, hookChan); if (!hk.length) { ra.push(`· hết hook QC chưa dùng — dừng lượt (${ds.length - n} bài còn chờ; kho ${hookDaDung.size} hook đều đã có bài chờ — gắn thêm nhóm hook_sp để mở nguồn)`); break; }
    // dang_bai = DẠNG (lam-tuong, vat-lac-loai…), KHÔNG phải MẪU (lat-dap-an, lac-loai…): v.mau là mẫu dựng nên sinhDe báo "chưa có mẫu sinh đề" (10/11/2026, 10/11 bài esimfares kẹt).
    const { MAU_CUA_DANG } = await import('../src/lib/xuong-video/may-de');
    const dangCu = dangCua(v) || 'so-sanh';
    if (dangCu === 'binh-luan') {
      const dangGoc = (v.dang ?? {}) as Record<string, unknown>;
      const bai = String(dangGoc.description ?? '');
      const seedingId = Number(dangGoc.seeding_id ?? 0);
      const nguonRow = seedingId
        ? ((await db.execute(sql`SELECT goc_chu FROM xv_seeding_bl WHERE id = ${seedingId}`)) as unknown as { goc_chu: string | null }[])[0]
        : undefined;
      const baiGoc = String(nguonRow?.goc_chu ?? dangGoc.post_text ?? dangGoc.noi_dung ?? dangGoc.video_ten ?? dangGoc.title ?? '');
      if (!baiGoc.trim()) { ra.push(`✗ ${v.slug}: không có nội dung bài Facebook gốc`); continue; }
      const kq = await vietBinhLuan({ sp, bai: baiGoc, baiCu: bai, gopY: (v.chan ?? []).join('; ') });
      vnd += kq.vnd;
      if (!kq.ok) { ra.push(`✗ ${v.slug}: ${kq.loi}`); if (/TỐN TIỀN/.test(kq.loi)) break; continue; }
      const slug = `${v.slug}-lam-lai-${lan + 1}`;
      const { tieuDeBinhLuan } = await import('../src/lib/xuong-video/may-de');
      const { khuonTrung } = await import('../src/lib/xuong-video/hook-qc.mjs');
      const title = tieuDeBinhLuan(kq.chu, daDung);
      if (!title || khuonTrung(title, daDung.slice(0, 80))) { ra.push(`✗ ${v.slug}: tiêu đề vẫn trùng hoặc cùng khuôn với bài đã dùng — giữ bài cũ`); continue; }
      const dangMoi = { ...dangGoc, description: kq.chu, title, dang_bai: 'binh-luan', loai: 'bai', nen_bl: dangGoc.nen_bl ?? 'fb_binh_luan', lam_lai: lan + 1, lam_lai_tu: v.slug };
      // napVideo có thể ĐỔI slug (trùng bài đã cất → -2, -3…, ghi lại vào chính phần tử mảng — may.ts:111-115):
      // tra cứu theo slug gốc sẽ không thấy dòng vừa nạp → không đóng dấu xuat_luc → bài nằm ngoài tầm chấm mãi (esimfares 2558, 08/12/2026).
      const deNap = [{ slug, chu_de: title.slice(0, 200), de: { loai: 'bai-viet' } as never, dang: dangMoi }];
      const nap = await napVideo(db, ma, deNap);
      const slugThuc = deNap[0].slug;
      daDung.push(title);
      const moiRow = ((await db.execute(sql`SELECT id, slug FROM xv_may_video WHERE may_id = ${m.id} AND slug = ${slugThuc}`)) as unknown as { id: number; slug: string }[])[0];
      if (!moiRow || nap.moi + nap.doi + nap.giu < 1) { ra.push(`✗ ${v.slug}: không thấy dòng bình luận mới`); continue; }
      await db.execute(sql`UPDATE xv_may_video SET video_url = NULL, khung = '[]'::jsonb, anh = '[]'::jsonb, giay = NULL, xuat_luc = now(), updated_at = now() WHERE id = ${Number(moiRow.id)}`);
      await db.execute(sql`UPDATE xv_may_video SET luu_tru = true, dang = coalesce(dang, '{}'::jsonb) || jsonb_build_object('thay_bang', ${slug}::text), updated_at = now() WHERE id = ${v.id}`);
      ra.push(`✓ ${v.slug} → ${moiRow.slug} (lần ${lan + 1}, ${Math.round(kq.vnd)}₫) · chờ Phòng Nội dung chấm`); n++; continue;
    }
    const kq = await sinhDe({ sp, goc: g, dang_bai: dangCu, daDung, hooks: hk, xetHook, bo: [...hookChan] }); vnd += kq.vnd;
    if (!kq.ok) { ra.push(`✗ ${v.slug}: ${kq.loi}`); for (const id of kq.bo ?? []) hookChan.add(id); if (/TỐN TIỀN/.test(kq.loi)) break; continue; }
    (kq.de.dang as Record<string, unknown>).lam_lai = lan + 1;
    await napVideo(db, ma, [kq.de]); daDung.push(kq.de.dang.title ?? ''); const hq = (kq.de.dang as { hook?: { qc?: string } }).hook?.qc; if (hq) { hookDaDung.add(hq); hookCho.add(hq); }
    const moi = ((await db.execute(sql`SELECT id FROM xv_may_video WHERE may_id = ${m.id} AND slug = ${kq.de.slug}`)) as unknown as { id: number }[])[0];
    const x = moi ? await xuatVideo(db, Number(moi.id)) : { ok: false as const, loi: 'không thấy dòng vừa nạp' };
    if (!x.ok) { ra.push(`⚠ ${v.slug} → ${kq.de.slug}: dựng ✗ ${x.loi} — giữ bài cũ`); continue; }
    // đề mới ra TRÙNG slug bài cũ (slug = dạng + góc + đầu tiêu đề) → napVideo đã ghi đè chính dòng đó thành bài mới: KHÔNG cất (10/11/2026: Khang làm lại militarycalc, bài mới bị cất nhầm)
    if (Number(moi?.id) !== Number(v.id)) await db.execute(sql`UPDATE xv_may_video SET luu_tru = true, dang = coalesce(dang, '{}'::jsonb) || jsonb_build_object('thay_bang', ${kq.de.slug}::text), updated_at = now() WHERE id = ${v.id}`);
    ra.push(`✓ ${v.slug} → ${kq.de.slug} (lần ${lan + 1}, ${Math.round(kq.vnd)}₫) · hook: ${hk[0]?.page ?? ''}`); n++;
  }
  console.log(ra.join('\n')); console.log(`làm lại ${ma}: ${n}/${ds.length} bài, ${Math.round(vnd)}₫`);
} else if (a.includes('--kho-hook')) {
  // CẢ KHO HOOK của máy (06/11/2026, kênh Astrolas: máy viết gọi --goc-hook một lần rồi dùng lại 6 câu cho mọi tập → 3/4 tập mở bằng cùng một câu):
  // in JSON { gocs[{ id, ten, qc_ids }], nhom[] (QC chạy lâu nhất, đã qua Ngọc lọc), qc_goc[] (QC gắn góc), da_dung[] (hook đã nằm trong bài đang chờ) } —
  // bộ chọn hook ở máy viết (lich-su/hook-kenh.mjs) chia hook cho từng tập, mỗi câu một tập. 0₫ (Ngọc lọc dùng sổ xét sẵn, câu mới vài đồng).
  const m = await mayTheoMa(db, ma); if (!m) { console.error(`không có máy ${ma}`); process.exit(1); }
  const sp = await spCua(ma), { gocs, hookNhom, hookCuaQc, hookDaDung } = await khoGocHook(ma, Number(m.id), sp);
  console.log(JSON.stringify({ gocs: gocs.map((g) => ({ id: g.id, ten: g.ten, loai: g.loai, qc_ids: (g.qc_ids ?? []).map(String) })), nhom: hookNhom, qc_goc: [...hookCuaQc.values()], da_dung: [...hookDaDung] }));
} else if (a.includes('--goc-hook')) {
  // GÓC + HOOK CHO MỘT TẬP của máy làm video ngoài (kênh lịch sử — lam-tap.mjs gọi, 02/11/2026): góc dùng ít nhất của nhóm spy máy + tối đa 6 hook QC chưa dùng
  // + chủ đề các tập đã làm (máy viết tránh lặp). In JSON; không có góc / hook → mã 1 (cùng luật --sinh-kho). 0₫ (Ngọc lọc dùng sổ xét sẵn, câu mới vài đồng).
  const m = await mayTheoMa(db, ma); if (!m) { console.error(`không có máy ${ma}`); process.exit(1); }
  const sp = await spCua(ma), { gocs, hooksCho } = await khoGocHook(ma, Number(m.id), sp);
  const daCo = (await db.execute(sql`SELECT v.dang->'goc'->>'id' AS goc, v.chu_de FROM xv_may_video v WHERE v.may_id = ${m.id} AND NOT coalesce(v.luu_tru, false)`)) as unknown as { goc: string | null; chu_de: string | null }[];
  const dem = new Map<number, number>(); for (const x of daCo) if (x.goc) dem.set(Number(x.goc), (dem.get(Number(x.goc)) ?? 0) + 1);
  // --goc <id>: tập thuộc playlist đã gắn góc (sổ kênh › playlist.goc_spy — Astrolas This Week = góc Thời điểm) → lấy đúng góc đó; không thì góc dùng ít nhất
  const gocChi = a.includes('--goc') ? Number(a[a.indexOf('--goc') + 1]) : null;
  const g = gocChi ? gocs.find((x) => x.id === gocChi) : [...gocs].sort((g1, g2) => (dem.get(g1.id) ?? 0) - (dem.get(g2.id) ?? 0))[0];
  if (!g) { console.error(`✗ máy ${ma}: nhóm spy chưa có góc nào`); process.exit(1); }
  const hooks = hooksCho(g, daCo.length); if (!hooks.length) { console.error(`✗ máy ${ma}: hết hook QC chưa dùng`); process.exit(1); }
  // KẾT QUẢ CÁC TẬP ĐÃ ĐĂNG (kênh tự động bước 5, 02/11/2026): lượt xem / ngày từ lúc đăng — máy viết chọn chuyện cùng kiểu tập thắng, tránh kiểu tập thua
  const { NGAY_DANG_SQL } = await import('../src/lib/xuong-video/luot-xem-db');
  const ketQua = ((await db.execute(sql`SELECT v.chu_de, v.dang->>'title' AS tieu_de, v.luot_xem AS xem, ${sql.raw(NGAY_DANG_SQL)} AS ngay FROM xv_may_video v
    WHERE v.may_id = ${m.id} AND v.luot_xem IS NOT NULL AND ${sql.raw(NGAY_DANG_SQL)} IS NOT NULL`)) as unknown as { chu_de: string; tieu_de: string; xem: number; ngay: string }[])
    .map((x) => ({ ...x, tuoi: Math.max(1, Math.round((Date.now() - Date.parse(`${String(x.ngay).slice(0, 10)}T12:00:00+07:00`)) / 86_400_000)) }))
    .map((x) => ({ chu_de: x.chu_de, tieu_de: x.tieu_de, xem: Number(x.xem), moi_ngay: Math.round(Number(x.xem) / x.tuoi), tuoi: x.tuoi })).sort((a1, b1) => b1.moi_ngay - a1.moi_ngay);
  // TIÊU ĐỀ KHÁC của máy (05/12/2026, YNT 20261205 bị chặn "cùng khung" hai lần): đúng tập Phòng Nội dung so (cham-dang: 80 tên gần nhất, chưa cất) →
  // máy viết kiểm khuonTrung NGAY lúc gắn hook, không đợi phòng chấm mới biết
  const tieuDeKhac = ((await db.execute(sql`SELECT v.dang->>'title' AS t FROM xv_may_video v WHERE v.may_id = ${m.id} AND NOT coalesce(v.luu_tru, false) AND v.dang->>'title' IS NOT NULL ORDER BY v.id DESC LIMIT 80`)) as unknown as { t: string }[]).map((x) => x.t);
  console.log(JSON.stringify({ goc: { sp: g.sp, id: g.id, loai: g.loai, ten: g.ten }, hooks, da_lam: daCo.map((x) => x.chu_de).filter(Boolean), ket_qua: ketQua, tieu_de_khac: tieuDeKhac }));
} else if (a.includes('--so-kenh')) {
  // SỐ KÊNH SẢN PHẨM (02/11/2026 — mos2 › tab Kênh nội dung): máy la_san_pham → đọc lại lượt xem từng video đã đăng + người đăng ký kênh YouTube
  // → kenh_so_ngay (kenh youtube, san_pham 'may:<mã>', hien = tổng lượt xem cộng dồn, so_muc = số video đã đăng, chi_tiet = { videos, nguoi_dk = tổng người theo dõi, theo_doi = { nền: số }, kenh_url, ten }).
  // mos2 tính 7 ngày từ các bản ghi ngày (như video short). Không đọc được → để trống, không ghi 0 giả. 0₫.
  const { docLaiLuotXem } = await import('../src/lib/xuong-video/luot-xem-db'), { trangKenhYoutube, nguoiTheoDoiFacebook, nguoiTheoDoiX, nguoiTheoDoiPinterest } = await import('../src/lib/xuong-video/luot-xem');
  const hom = new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Ho_Chi_Minh' });
  // KÊNH SOCIAL ĐÃ CHUYỂN (so-kenh.json loai 'social', anh 14/11/2026 "các chỉ số chưa hiện lên đầy đủ, thiếu icon kênh"): --social đo các máy đó — kenh 'social',
  // hien = lượt xem cộng MỌI nền (luot_xem_nen), so_muc = số bài đã lên ít nhất một nền, nguoi_dk + ảnh = trang YouTube của máy (nếu máy có nền youtube)
  const SOCIAL = a.includes('--social'), maSocial = Object.entries(JSON.parse(readFileSync(new URL('./lich-su/so-kenh.json', import.meta.url), 'utf8')) as Record<string, { loai?: string }>).filter(([, k]) => k?.loai === 'social').map(([x]) => x);
  if (SOCIAL && !maSocial.length) { console.log('chưa có kênh social nào trong so-kenh.json'); process.exit(0); }
  const ds = (await db.execute(sql`SELECT id, ma, ten, dang FROM xv_may WHERE ${SOCIAL ? sql`ma IN ${maSocial}` : sql`la_san_pham`} ${lay('--may') ? sql`AND ma = ${ma}` : sql``}`)) as unknown as { id: number; ma: string; ten: string; dang: { nen: string; graph_id?: string; br?: { kenh_id?: string; handle?: string; graph_id?: string } }[] }[];
  for (const m of ds) {
    await docLaiLuotXem(db, Number(m.id), 50);   // kênh nội dung đo mỗi giờ (việc nền chạy-kênh) — đọc lại số cũ hơn 50 phút
    const yt = (m.dang ?? []).find((x) => x.nen === 'youtube')?.br, trang = yt?.kenh_id ? await trangKenhYoutube(yt.kenh_id) : { nguoiDk: null, anh: null };
    // NGƯỜI THEO DÕI MỌI NỀN (S08 #6, 17/12/2026): YouTube (trang kênh) + mỗi Page Facebook của máy (graph_id) + mỗi tài khoản X máy thật sự đã đăng (lấy từ link bài, khỏi khai tay).
    // theo_doi = { nền: số } (nền đọc hỏng thì vắng mặt); nguoi_dk = tổng các nền đọc được — cột "Theo dõi" của tab Kênh nội dung. Instagram / TikTok / Pinterest chưa đọc được từ box3.
    const theoDoi: Record<string, number> = {}, cong = (nen: string, n: number | null) => { if (n != null) theoDoi[nen] = (theoDoi[nen] ?? 0) + n; };
    cong('youtube', trang.nguoiDk);
    for (const p of new Set((m.dang ?? []).filter((x) => x.nen === 'pinterest' && x.br?.handle).map((x) => x.br!.handle!.replace(/^@/, '')))) cong('pinterest', await nguoiTheoDoiPinterest(p));
    // Page Facebook CỦA KÊNH: nền 'facebook'. Nền 'facebook:<tk>' thường là Page phụ MƯỢN để đăng (một Page 40 nghìn người theo dõi đứng ở nhiều máy → cộng trùng, đo 18/12/2026)
    // → chỉ tính khi máy không có Page riêng (sidecue / saidly đăng lên Page của chính nó qua facebook:678)
    const coPageRieng = (m.dang ?? []).some((x) => x.nen === 'facebook');
    for (const g of new Set((m.dang ?? []).map((x) => (x.nen === 'facebook' || (!coPageRieng && x.nen.startsWith('facebook:')) ? x.br?.graph_id ?? x.graph_id : undefined)).filter((g): g is string => !!g))) cong('facebook', await nguoiTheoDoiFacebook(g));
    // mỗi tài khoản X một bài mới nhất (id bài X tăng dần theo thời gian) → số theo dõi của tác giả
    const tkX = ((await db.execute(sql`SELECT DISTINCT ON (tk) tk, url FROM (SELECT lower(substring(x.value->>'url' from '(?:x|twitter)\.com/([A-Za-z0-9_]+)/status/')) AS tk, x.value->>'url' AS url,
        substring(x.value->>'url' from '/status/([0-9]+)')::numeric AS so FROM xv_may_video v, jsonb_each(coalesce(v.da_dang, '{}'::jsonb)) x
      WHERE v.may_id = ${m.id} AND split_part(x.key, ':', 1) IN ('x', 'x_anh', 'x_poll', 'x_link') AND jsonb_typeof(x.value) = 'object') b WHERE tk IS NOT NULL ORDER BY tk, so DESC`)) as unknown as { tk: string; url: string }[]);
    for (const t of tkX) cong('x', await nguoiTheoDoiX(t.url));
    const sub = Object.keys(theoDoi).length ? Object.values(theoDoi).reduce((a, b) => a + b, 0) : null;
    const vs = (SOCIAL
      ? await db.execute(sql`SELECT slug, dang->>'title' AS tieu_de, coalesce(da_dang->'youtube'->>'url', (SELECT x.value->>'url' FROM jsonb_each(da_dang) x WHERE jsonb_typeof(x.value) = 'object' LIMIT 1)) AS url,
          (SELECT min(x.value->>'ngay') FROM jsonb_each(da_dang) x WHERE jsonb_typeof(x.value) = 'object') AS ngay,
          (SELECT sum((x.value)::text::numeric) FROM jsonb_each(coalesce(luot_xem_nen, '{}'::jsonb)) x WHERE jsonb_typeof(x.value) = 'number')::text AS xem
        FROM xv_may_video WHERE may_id = ${m.id} AND NOT coalesce(luu_tru, false) AND coalesce(da_dang, '{}'::jsonb) <> '{}'::jsonb`)
      : await db.execute(sql`SELECT slug, dang->>'title' AS tieu_de, da_dang->'youtube'->>'url' AS url, da_dang->'youtube'->>'ngay' AS ngay, luot_xem_nen->>'youtube' AS xem
      FROM xv_may_video WHERE may_id = ${m.id} AND da_dang ? 'youtube'`)) as unknown as { slug: string; tieu_de: string | null; url: string | null; ngay: string | null; xem: string | null }[];
    const videos = vs.filter((v) => v.xem != null).map((v) => ({ slug: v.slug, url: v.url ?? undefined, tieuDe: (v.tieu_de ?? v.slug).replace(/\s*#shorts\s*/i, ''), ngayDang: v.ngay ?? undefined, xem: Number(v.xem) }));
    const ten = m.ten.split('·').pop()!.trim(), chiTiet = { videos, nguoi_dk: sub, theo_doi: theoDoi, anh: trang.anh, kenh_url: yt?.handle ? `https://www.youtube.com/${yt.handle}` : null, ten, ma: m.ma };
    await db.execute(sql`INSERT INTO kenh_so_ngay (kenh, san_pham, ngay, hien, tuong_tac, click, so_muc, chi_tiet, nguon, cap_nhat)
      VALUES (${SOCIAL ? 'social' : 'youtube'}, ${`may:${m.ma}`}, ${hom}, ${videos.reduce((t, v) => t + v.xem, 0)}, 0, 0, ${vs.length}, ${JSON.stringify(chiTiet)}::jsonb, 'may-dung --so-kenh', now())
      ON CONFLICT (kenh, san_pham, ngay) DO UPDATE SET hien = EXCLUDED.hien, so_muc = EXCLUDED.so_muc, chi_tiet = EXCLUDED.chi_tiet, nguon = EXCLUDED.nguon, cap_nhat = now()`);
    console.log(`${m.ma}: ${vs.length} video đã đăng · ${videos.reduce((t, v) => t + v.xem, 0)} lượt xem · ${sub ?? '?'} người theo dõi (${Object.entries(theoDoi).map(([k, n]) => `${k} ${n}`).join(', ') || 'chưa nền nào đọc được'})`);
  }
} else if (a.includes('--luot-xem')) {
  // ĐO THEO DẠNG (bước 7): đọc lại lượt xem YouTube mọi video đã đăng của MỌI máy (cũ hơn 12 giờ) rồi in trung bình theo máy × dạng — 0₫
  const { docLaiLuotXem } = await import('../src/lib/xuong-video/luot-xem-db');
  const { doc, tong: ds } = await docLaiLuotXem(db, null);
  const bang = (await db.execute(sql`SELECT m.ma, coalesce(v.dang->>'dang_bai', v.mau, m.mau) AS dang, count(*)::int AS n, round(avg(v.luot_xem))::int AS tb, max(v.luot_xem) AS cao
    FROM xv_may_video v JOIN xv_may m ON m.id = v.may_id WHERE v.luot_xem IS NOT NULL GROUP BY 1, 2 ORDER BY 1, tb DESC`)) as unknown as { ma: string; dang: string; n: number; tb: number; cao: number }[];
  console.log(`· đọc ${doc}/${ds} video`); for (const r of bang) console.log(`${r.ma.padEnd(28)} ${String(r.dang).padEnd(22)} ${String(r.n).padStart(3)} video  tb ${String(r.tb).padStart(6)}  cao ${r.cao}`);
} else if (lay('--sinh-game') != null) {
  // DẠNG GAME "Only ONE says ___" (anh duyệt 31/10/2026: hook lấy từ VIDEO THẮNG của chính kênh, cạnh QC spy) — 0₫, không gọi AI:
  //   1. đọc lại lượt xem YouTube các video đã đăng của máy (luot-xem.ts) → video thắng = ≥ 500 lượt sau ≥ 7 ngày
  //   2. từ chưa từng đăng (đề đố chữ đã dựng sẵn trong kho lưu trữ) + góc spy dùng ít nhất của máy → đề mới, tiêu đề = KHUNG video thắng chỉ đổi từ
  //   3. nạp + dựng; Phòng Nội dung chấm như mọi bài (hook bám gốc, Ngọc xét nhạt / lệch ngách)
  const N = Math.max(1, Math.min(30, Number(lay('--sinh-game')) || 6)), m = await mayTheoMa(db, ma); if (!m) { console.error(`không có máy ${ma}`); process.exit(1); }
  const { THANG_LUOT_XEM, THANG_SAU_NGAY } = await import('../src/lib/xuong-video/luot-xem');
  const { docLaiLuotXem, NGAY_DANG_SQL } = await import('../src/lib/xuong-video/luot-xem-db');
  const { doc, tong } = await docLaiLuotXem(db, Number(m.id)); const daDang = { length: tong };
  const { thang, thuTu, tieuDeMoi } = await khoGame(Number(m.id), ma);
  console.log(`· đọc lượt xem ${doc}/${daDang.length} video; video thắng: ${thang.length}${thang[0] ? ` (cao nhất ${thang[0].luot_xem} lượt — "${thang[0].title.slice(0, 60)}")` : ''}`);
  if (!thang.length) { console.error(`✗ máy ${ma}: chưa có video thắng (≥ ${THANG_LUOT_XEM} lượt sau ${THANG_SAU_NGAY} ngày) làm hook — dừng`); process.exit(1); }
  // từ trộn ngẫu nhiên (lấy theo ABC thì một lượt toàn ACROBAT, ACTIVITY, AIRPORT… — đơn điệu)
  const tu = (await db.execute(sql`SELECT de, dang FROM (SELECT DISTINCT ON (v.de->>'dich') v.de, v.dang FROM xv_may_video v WHERE v.may_id = ${m.id} AND v.de ? 'dich' AND v.da_dang = '{}'::jsonb
    AND v.de->>'dich' NOT IN (SELECT w.de->>'dich' FROM xv_may_video w WHERE w.may_id = ${m.id} AND w.de ? 'dich' AND w.da_dang <> '{}'::jsonb)
    ORDER BY v.de->>'dich', v.id) x ORDER BY random() LIMIT ${N}`)) as unknown as { de: { dich: string; o: string[]; cho: number; goi: string; mau: unknown }; dang: { description?: string; link?: string; book?: string } }[];
  if (!thuTu.length) { console.error(`máy ${ma} chưa có góc spy (goc_sp)`); process.exit(1); }
  const ra: string[] = [];
  for (const [k, x] of tu.entries()) {
    const h = thang[k % thang.length]!, g = thuTu[k % thuTu.length]!, dich = x.de.dich;
    const title = tieuDeMoi(dich, h.title);   // khung video thắng chỉ đổi từ; khung đã bão hoà thì đổi câu mở (tachTieuDe)
    const description = (x.dang.description ?? '').replace(/^35 of these are misspelled by one letter\. Only one says [A-Z]+\./, `35 of these are misspelled by one letter. Only one says ${dich}.`);
    const slug = `game-${g.id}-${dich.toLowerCase()}`;
    await napVideo(db, ma, [{ slug, chu_de: x.de.goi, de: { dich, o: x.de.o, cho: x.de.cho, goi: x.de.goi, mau: x.de.mau }, dang: { title, description, link: x.dang.link, book: x.dang.book, words: [dich], nhom: 'Góc spy', dang_bai: 'only-one',
      goc: { sp: g.sp, id: g.id, loai: g.loai, ten: g.ten }, hook: { qc: `kenh:${h.id}`, goc: h.title, page: 'video thắng của kênh', ngay: 0, nguon: 'kenh', luot_xem: h.luot_xem } } } as never]);
    const v = ((await db.execute(sql`SELECT id FROM xv_may_video WHERE may_id = ${m.id} AND slug = ${slug}`)) as unknown as { id: number }[])[0];
    const kq = v ? await xuatVideo(db, Number(v.id)) : { ok: false as const, loi: 'không thấy dòng vừa nạp' };
    ra.push(`${kq.ok || ('cho' in kq && kq.cho) ? '✓' : '⚠'} ${slug} ← khung #${h.id} (${h.luot_xem} lượt)${kq.ok ? '' : ` · ${'cho' in kq && kq.cho ? 'chờ iMac dựng hình' : `dựng ✗ ${kq.loi}`}`}`);
  }
  // PAGE NGÁCH RIÊNG (nền có `uu_tien`, vd Page xe 580 / 589 / 591): từ sách đố chữ không đúng ngách → Page đó ghi "Hết video" mỗi 10 phút (94 lượt / tuần, 15/11/2026).
  // Giữ mỗi Page ngách ≥ 2 video chủ đề chưa lên Page nào trong nhóm: từ đúng ngách + ô sai sinh bằng mã (game-chu-de.mjs), 0₫, slug mang tên chủ đề để khớp uu_tien.
  const { CHU_DE, deGame } = await import('../src/lib/xuong-video/game-chu-de.mjs');
  const pageNgach = ((m as unknown as { dang?: { nen: string; uu_tien?: string }[] }).dang ?? []).filter((d) => d.uu_tien);
  for (const [cd, C] of Object.entries(CHU_DE)) {
    const pg = pageNgach.filter((d) => new RegExp(d.uu_tien!).test(`x-${cd}-x`)); if (!pg.length) continue;
    const nenPg = pg.map((d) => d.nen);
    const con = ((await db.execute(sql`SELECT count(*)::int AS n FROM xv_may_video WHERE may_id = ${m.id} AND NOT coalesce(luu_tru, false) AND slug ~ ${`-${cd}-`}
      AND NOT (coalesce(da_dang, '{}'::jsonb) ?| ${`{${nenPg.map((x) => `"${x.replace(/["\\]/g, '')}"`).join(',')}}`}::text[])`)) as unknown as { n: number }[])[0]?.n ?? 0;
    const can = Math.max(0, 2 * pg.length - con); if (!can) { console.log(`· chủ đề ${cd}: còn ${con} video cho ${nenPg.join(', ')} — đủ`); continue; }
    const daCoTu = new Set(((await db.execute(sql`SELECT DISTINCT de->>'dich' AS d FROM xv_may_video WHERE may_id = ${m.id} AND de ? 'dich'`)) as unknown as { d: string }[]).map((x) => x.d));
    const mauCu = ((await db.execute(sql`SELECT de->'mau' AS mau FROM xv_may_video WHERE may_id = ${m.id} AND slug ~ ${`^${cd}-`} AND de ? 'mau' LIMIT 1`)) as unknown as { mau: unknown }[])[0]?.mau ?? C.mau;
    const tuMoi = C.tu.filter((w) => !daCoTu.has(w)).sort(() => Math.random() - 0.5).slice(0, can);
    if (!tuMoi.length) console.error(`⚠ chủ đề ${cd}: hết từ chưa dùng (${C.tu.length} từ trong game-chu-de.mjs) — thêm từ`);
    for (const [k, dich] of tuMoi.entries()) {
      const h = thang[k % thang.length]!, g = thuTu[k % thuTu.length]!, d = deGame(dich);
      const slug = `game-${g.id}-${cd}-${dich.toLowerCase()}`;
      await napVideo(db, ma, [{ slug, chu_de: C.goi, de: { ...d, goi: C.goi, mau: mauCu }, dang: { title: tieuDeMoi(dich, h.title),
        description: `35 of these are misspelled by one letter. Only one says ${dich}.\n${C.mo_ta}`, link: C.link, book: 'nostalgia', words: [dich], nhom: 'Góc spy', dang_bai: 'only-one', chu_de_page: cd,
        goc: { sp: g.sp, id: g.id, loai: g.loai, ten: g.ten }, hook: { qc: `kenh:${h.id}`, goc: h.title, page: 'video thắng của kênh', ngay: 0, nguon: 'kenh', luot_xem: h.luot_xem } } } as never]);
      const v = ((await db.execute(sql`SELECT id FROM xv_may_video WHERE may_id = ${m.id} AND slug = ${slug}`)) as unknown as { id: number }[])[0];
      const kq = v ? await xuatVideo(db, Number(v.id)) : { ok: false as const, loi: 'không thấy dòng vừa nạp' };
      ra.push(`${kq.ok || ('cho' in kq && kq.cho) ? '✓' : '⚠'} ${slug} (chủ đề ${cd} cho ${nenPg.join(', ')})${kq.ok ? '' : ` · ${'cho' in kq && kq.cho ? 'chờ iMac dựng hình' : `dựng ✗ ${kq.loi}`}`}`);
    }
  }
  console.log(ra.join('\n')); console.log(`sinh game ${ma}: ${ra.filter((x) => x.startsWith('✓')).length}/${N} video, 0₫`);
} else if (a.includes('--viet-bai-dai')) {
  // BÀI SUBSTACK / MEDIUM (19/11/2026): stdin { goc, slug, tieu_de_cu?, anh_da_dung? } → JSON { ok, html, truy, anh, vnd, model }. Chữ AI rẻ + ảnh ngang Pexels thật.
  // Máy gọi: puzzle-books sinh-bai.mjs --nen substack. Không nạp ở đây (nạp chỉ qua nap-bai.mjs).
  const { vietBaiDai, htmlBaiDai } = await import('../src/lib/xuong-video/may-de');
  const { timAnhNgang } = await import('../src/lib/xuong-video/anh-nen'), { execFileSync } = await import('node:child_process');
  const x = await docStdin(), sp = await spCua(ma);
  const utm = `utm_source=substack&utm_medium=article&utm_campaign=${encodeURIComponent(x.slug ?? 'substack')}`, link = `${sp.link}${sp.link.includes('?') ? '&' : '?'}${utm}`;
  const suThat = await import('node:fs').then((f) => { try { return f.readFileSync(new URL(`../su-that/${ma}.md`, import.meta.url), 'utf8'); } catch { return null; } });
  const r = await vietBaiDai({ sp, goc: x.goc, link, utm, suThat, tieuDeCu: x.tieu_de_cu ?? [] });
  if (!r.ok) { console.log(JSON.stringify(r)); }
  else {
    // 3 ảnh ngang thật khác nhau (chuẩn ≤ 300 chữ mỗi khối hình) + 1 video YouTube nhúng (chuẩn SEO chặn cứng) — thiếu ảnh / video thì không nạp
    const daDung = new Set<number>((x.anh_da_dung ?? []).map(Number)), anh: string[] = [], loi: string[] = [];
    for (const q of r.truy) { try { const u = await timAnhNgang(q, daDung); anh.push(u); const id = u.match(/photos\/(\d+)\//)?.[1]; if (id) daDung.add(Number(id)); } catch (e) { loi.push(String((e as Error).message)); } }
    let video: string | null = null;
    try {
      const j = JSON.parse(execFileSync('yt-dlp', ['--no-update', '--flat-playlist', '-J', `ytsearch8:${r.video}`], { encoding: 'utf8', timeout: 90_000, maxBuffer: 32 << 20 }));
      video = ((j.entries ?? []) as { id?: string; duration?: number }[]).find((e) => e.id && (e.duration ?? 0) >= 60 && (e.duration ?? 0) <= 1500)?.id ?? null;
      if (!video) loi.push(`YouTube không có video 1-25 phút cho "${r.video}"`);
    } catch (e) { loi.push(`yt-dlp: ${String((e as Error).message).slice(0, 200)}`); }
    console.log(JSON.stringify(anh.length >= 3 && video ? { ok: true, html: htmlBaiDai(r, r.link, anh, video), tieu_de: r.tieu_de, truy: r.truy[0], anh: anh[0], video, vnd: r.vnd, model: r.model } : { ok: false, loi: `ảnh / video: ${loi.join('; ')}`, vnd: r.vnd }));
  }
} else if (a.includes('--tu-khoa') || a.includes('--viet-bai')) {
  // BÀI VIẾT bằng chữ AI rẻ (followup #1470): stdin { goc: { sp, id, loai, ten } [, cau_hoi, link] } → JSON. Một bài ~1¢ trở xuống (Haiku qua ckey) — dưới ngưỡng tự chạy;
  // máy gọi: puzzle-books scripts/sinh-bai.mjs (tìm câu hỏi Quora thật bằng br → --viet-bai → nap-bai.mjs). Không nạp ở đây: nạp chỉ một đường (nap-bai.mjs).
  const { tuKhoaQuora, vietBai } = await import('../src/lib/xuong-video/may-de');
  const x = await docStdin(), sp = await spCua(ma);   // tiền: sinhJson (claude.ts) tự gác theo giá thật mỗi lượt — không gác thêm ở đây (gác hai lần = cộng dồn sai, chặn oan 28/10)
  // tệp SỰ THẬT đã kiểm của máy (apps/xuong-video/su-that/<máy>.md) — có thì mô hình chỉ dùng số liệu trong đó + chọn trang đích trong danh sách của nó;
  // --tu-khoa cũng đọc để câu tìm nhắm câu hỏi mà một trang thật của site trả lời được (19/11/2026: link cuối bài lạc đề)
  const suThat = await import('node:fs').then((f) => { try { return f.readFileSync(new URL(`../su-that/${ma}.md`, import.meta.url), 'utf8'); } catch { return null; } });
  if (a.includes('--tu-khoa')) { console.log(JSON.stringify(await tuKhoaQuora({ sp, goc: x.goc, suThat }))); }
  else {
    if (!x.cau_hoi) { console.error('--viet-bai cần cau_hoi'); process.exit(1); }
    // link đích dựng MỘT chỗ ở đây: trang đích của máy (spCua) + UTM theo slug bài — người gọi không tự ghép
    const utm = `utm_source=quora&utm_medium=answer&utm_campaign=${encodeURIComponent(x.slug ?? 'quora')}`, link = x.link ?? `${sp.link}${sp.link.includes('?') ? '&' : '?'}${utm}`;
    // VIẾT LẠI (sinh-bai --lai, 18/11/2026): mang góp ý lần chấm trước của Phòng Nội dung (kiem-bai da-kiem/*.json theo url bai://<máy>/<slug>) vào mô hình.
    // Gốc: trước đây viết lại mù → SỬA LẠI đúng lý do cũ (ratesbyroom-scam-or-real: 4/5 bài Quora SỬA LẠI vì né câu hỏi / link lạc đề / thiếu ví dụ).
    const gopY = x.slug ? await import('node:fs').then((f) => { try {
      const dir = `${process.env.CTY_DATA_DIR || '/var/lib/cty'}/vp-noi-dung/da-kiem`, url = `bai://${ma}/${x.slug}`;
      // GỘP MỌI LẦN CHẤM của bài (19/11/2026, quora-40712 Trivago lắc 4 vòng SỬA LẠI): chỉ mang góp ý lần GẦN NHẤT thì bản viết lại sửa lỗi mới nhưng
      // đánh rơi cái lần trước đã đòi (checklist tự kiểm, danh tính người trả lời, link hợp ngữ cảnh) → lỗi cũ quay lại. Gộp mọi lần, bỏ trùng, kèm cả góp ý giọng;
      // lần mới nhất là DUYỆT thì không cần viết lại theo góp ý.
      const ds = f.readdirSync(dir).filter((n) => n.endsWith('.json')).sort().reverse(), y: string[] = [];
      for (const n of ds) { const s = f.readFileSync(`${dir}/${n}`, 'utf8'); if (!s.includes(url)) continue; const d = JSON.parse(s); if (d.url !== url) continue;
        const kq = d.kq ?? {}; if (kq.ket_luan === 'DUYET') { if (!y.length) return null; continue; }
        y.push(...(kq.thieu ?? []).map((t: string) => `missing: ${t}`), ...(kq.thua ?? []).map((t: string) => `remove: ${t}`), ...(kq.giong ?? []).map((t: string) => `tone: ${t}`)); }
      return [...new Set(y)].slice(0, 16).join(' | ') || null; } catch { return null; } }) : null;
    console.log(JSON.stringify(await vietBai({ sp, goc: x.goc, cauHoi: x.cau_hoi, link, utm, suThat, gopY })));
  }
} else if (lay('--sinh-de') != null) {
  // MÁY SINH ĐỀ THEO GÓC (bước 3, 27/10/2026): ô kế hoạch của máy ngày đó chưa có bài DUYỆT đúng góc + dạng → sinh đề bằng chữ AI rẻ (may-de.ts) → nạp (→ --va-xuat dựng luôn; không dùng chữ --xuat vì nhánh --xuat <slug> đứng trước trong chuỗi lệnh).
  // TỐN TIỀN (vài chục đồng / đề qua ckey): chạy bằng script cần DUYET_SINH_1_LAN=1 khi quá ngưỡng tự chạy (chot-tien.ts); --toi-da N giới hạn số đề một lượt.
  const ngay = lay('--sinh-de')!; if (!/^\d{4}-\d{2}-\d{2}$/.test(ngay)) { console.error('--sinh-de cần ngày YYYY-MM-DD'); process.exit(1); }
  const { sinhDe, MAU_CUA_DANG, MAU_SINH } = await import('../src/lib/xuong-video/may-de');
  const toiDa = Number(lay('--toi-da') ?? 50), m = await mayTheoMa(db, ma); if (!m) { console.error(`không có máy ${ma}`); process.exit(1); }
  const sp = await spCua(ma);
  // KẾ HOẠCH TUẦN PHẢI CÓ TRƯỚC KHI ĐỌC Ô (19/12/2026): bộ lập kế hoạch chỉ chạy khi có người mở trang Lịch → không ai mở thì tuần sau trống, Máy SX "+0 bài" không lý do.
  // Gọi đúng hàm trang Lịch gọi (tuần này + tuần sau, có rồi thì chỉ một câu đếm).
  try { await (await import('../../web/src/lib/ke-hoach-goc')).damBaoKeHoach(ngay); } catch (e) { console.error(`⚠ không bảo đảm được kế hoạch tuần ${ngay}: ${String((e as Error).message).split('\n')[0]}`); }
  const o = (await db.execute(sql`SELECT k.nen, k.dang, k.goc, k.dich FROM ke_hoach_goc k WHERE k.may = ${ma} AND k.ngay = ${ngay}::date AND k.dang IS NOT NULL`)) as unknown as { nen: string; dang: string; goc: { sp: number; id: number; loai: string; ten: string }; dich: string | null }[];
  // --nen a,b: chỉ ô của các nền đang THIẾU bài (sx-may.mjs gọi theo số thiếu của Phòng Nội dung — nền còn đủ thì không sinh dư, anh 19/11/2026)
  { const chi = lay('--nen')?.split(',').filter(Boolean); if (chi?.length) o.splice(0, o.length, ...o.filter((x) => chi.includes(x.nen))); }
  const daCo = (await db.execute(sql`SELECT v.dang->'goc'->>'id' AS goc, v.dang->>'dang_bai' AS dang, v.dang->>'title' AS title, v.da_dang AS dd, v.cham->>'ket' AS ket FROM xv_may_video v WHERE v.may_id = ${m.id} AND NOT coalesce(v.luu_tru, false)`)) as unknown as { goc: string | null; dang: string | null; title: string | null; dd: Record<string, unknown> | null; ket: string | null }[];
  const daDung = daCo.map((x) => x.title ?? '').filter(Boolean);
  const hookChanDe = new Set<string>(); let vnd = 0, n = 0, kho: (Awaited<ReturnType<typeof khoGocHook>> & { xetHook: Awaited<ReturnType<typeof xetHookNhuCham>> }) | null = null; const ra: string[] = [];
  if (!o.length) console.log(`· ${ma} ${ngay}: không có ô kế hoạch nào${lay('--nen') ? ` cho nền ${lay('--nen')}` : ''} — không có gì để sinh`);
  for (const oKe of o) {
    if (n >= toiDa) break;
    const mau = MAU_CUA_DANG[oKe.dang]; if (!mau || !MAU_SINH.has(mau)) { ra.push(`· ${oKe.nen} ${oKe.dang}: dạng chưa có mẫu sinh đề — máy đăng dùng bài kho`); continue; }
    // bài cùng góc + dạng chỉ lấp ô khi nó CÒN dùng được cho nền của ô: chưa lên nền đó (kể cả facebook:<page>) và không bị SỬA LẠI (anh 02/12/2026: anglebrief
    // ô Reels 01–04/12 coi bài top-n #153874 đã lên facebook 28/11 là "đã có bài" → không sinh, máy đăng báo hết video 4 ngày liền — cùng lớp lỗi YNT đếm bình luận là tập)
    const conDung = (x: (typeof daCo)[number]) => x.ket !== 'SUA_LAI' && !Object.keys(x.dd ?? {}).some((k) => k.split(':')[0] === oKe.nen);
    if (daCo.some((x) => Number(x.goc) === Number(oKe.goc?.id) && x.dang === oKe.dang && conDung(x))) { ra.push(`· ${oKe.nen} ${oKe.dang} #${oKe.goc.id}: đã có bài đúng góc + dạng`); continue; }
    // tiền: sinhJson (claude.ts) gác từng lượt mô hình theo giá thật, cộng dồn cả lượt chạy — quá ngưỡng tự chạy thì cần DUYET_SINH_1_LAN=1 (trước 28/10 gác thêm 0,4¢ ở đây = tính hai lần)
    // HOOK QC như --sinh-kho / --lam-lai-sua (12/11/2026, sidecue: nhánh này gọi sinhDe KHÔNG kho hook → 4 bài một buổi "thiếu dang.hook", SỬA LẠI chắc chắn)
    if (!kho) kho = { ...(await khoGocHook(ma, Number(m.id), sp)), xetHook: await xetHookNhuCham(ma) };
    const hk = kho.hooksCho(kho.gocs.find((x) => x.id === Number(oKe.goc?.id)) ?? oKe.goc, n, hookChanDe); if (!hk.length) { ra.push(`· hết hook QC chưa dùng — dừng lượt`); break; }
    const kq = await sinhDe({ sp, goc: oKe.goc, dang_bai: oKe.dang, dich: oKe.dich, daDung, hooks: hk, xetHook: kho.xetHook, bo: [...hookChanDe] });
    vnd += kq.vnd; n++;
    if (!kq.ok) { for (const id of kq.bo ?? []) hookChanDe.add(id); ra.push(`✗ ${oKe.nen} ${oKe.dang} #${oKe.goc.id}: ${kq.loi}`); continue; }
    await napVideo(db, ma, [kq.de]); daDung.push(kq.de.dang.title ?? ''); daCo.push({ goc: String(oKe.goc.id), dang: oKe.dang, title: kq.de.dang.title ?? null });
    { const hq = (kq.de.dang as { hook?: { qc?: string } }).hook?.qc; if (hq) { kho.hookDaDung.add(hq); kho.hookCho.add(hq); } }
    let xuat = '';
    if (a.includes('--va-xuat')) { const v = ((await db.execute(sql`SELECT id FROM xv_may_video WHERE may_id = ${m.id} AND slug = ${kq.de.slug}`)) as unknown as { id: number }[])[0]; const x = v ? await xuatVideo(db, Number(v.id)) : { ok: false as const, loi: 'không thấy dòng vừa nạp' }; xuat = x.ok ? ` · dựng ✓ ${x.url}` : ` · dựng ✗ ${x.loi}`; }
    ra.push(`✓ ${oKe.nen} ${oKe.dang} #${oKe.goc.id} → ${kq.de.slug} (${kq.model}, ${Math.round(kq.vnd)}₫) "${kq.de.dang.title}"${xuat}`);
  }
  console.log(ra.join('\n')); console.log(`sinh đề ${ma} ${ngay}: ${n} lượt mô hình, ${Math.round(vnd)}₫`);
} else if (a.includes('--trang-thai')) {
  // lượt 10 phút của máy đăng liên tục ghi về (dang-lien-tuc.mjs): stdin { may_mac, giay, ghi?, ds: [{ ma, nen, quyet, ly_do, slug?, url? }] } → may_dang_trang_thai (ghi đè) + may_dang_luot
  const t = (await docStdin()) as { may_mac: string; giay: number; ghi?: string; ds: { ma: string; nen: string; quyet: string; ly_do?: string; slug?: string | null; url?: string | null }[] };
  for (const x of t.ds ?? []) await db.execute(sql`INSERT INTO may_dang_trang_thai (ma, nen, luc, may_mac, quyet, ly_do, slug, url) VALUES (${x.ma}, ${x.nen}, now(), ${t.may_mac ?? ''}, ${x.quyet}, ${x.ly_do ?? ''}, ${x.slug ?? null}, ${x.url ?? null})
    ON CONFLICT (ma, nen) DO UPDATE SET luc = now(), may_mac = EXCLUDED.may_mac, quyet = EXCLUDED.quyet, ly_do = EXCLUDED.ly_do, slug = EXCLUDED.slug, url = EXCLUDED.url`);
  // SỔ LƯỢT 7 BƯỚC (tab Máy Đăng mos2, bảng may_dang_so — puzzle-books luot-dang.mjs in dòng @@luot): lượt dừng / bỏ / kho cạn cùng lý do liền
  // nhau trong một ngày (giờ VN) gộp vào dòng trước (lan + 1) — lượt 10 phút không đẻ 144 dòng "hết bài" mỗi ngày. Nhóm lỗi: hàm SQL may_dang_ma_ly.
  type Luot = { ma: string; nen: string; may_mac?: string; bd: string; kt: string; giay?: number; ket: string; buoc_dung?: string | null; loi?: string | null; slug?: string | null; url?: string | null; acct?: string | null; profile?: string | null; duong?: string | null; buoc?: unknown };
  let soLuot = 0; const giao: { x: Luot; id: number }[] = [];
  for (const x of ((t as unknown as { luot?: Luot[] }).luot ?? [])) {
    if (!x?.ma || !x?.nen || !x?.ket || !x?.bd) continue;
    try {
    const b = JSON.stringify(x.buoc ?? {}), loi = x.loi ?? null, bdung = x.buoc_dung ?? null;
    const gop = ['dung', 'bo', 'het'].includes(x.ket) ? (await db.execute(sql`WITH cuoi AS (SELECT id, ket, buoc_dung, ma_ly, loi, bd FROM may_dang_so WHERE ma = ${x.ma} AND nen = ${x.nen} ORDER BY bd DESC LIMIT 1)
      UPDATE may_dang_so s SET lan = s.lan + 1, kt = ${x.kt}::timestamptz, giay = ${x.giay ?? null}, loi = ${loi}, buoc = ${b}::jsonb, may_mac = ${t.may_mac ?? ''}
      FROM cuoi WHERE s.id = cuoi.id AND cuoi.ket = ${x.ket} AND cuoi.buoc_dung IS NOT DISTINCT FROM ${bdung}::text AND cuoi.ma_ly IS NOT DISTINCT FROM may_dang_ma_ly(${loi}::text)
        AND (cuoi.ma_ly IS DISTINCT FROM 'khac' OR cuoi.loi IS NOT DISTINCT FROM ${loi}::text)
        AND (cuoi.bd AT TIME ZONE 'Asia/Ho_Chi_Minh')::date = (${x.bd}::timestamptz AT TIME ZONE 'Asia/Ho_Chi_Minh')::date RETURNING s.id`)) as unknown as unknown[] : [];
    if (!gop.length) { const [moi] = (await db.execute(sql`INSERT INTO may_dang_so (ma, nen, du_an, may_mac, bd, kt, giay, ket, buoc_dung, ma_ly, loi, slug, url, acct, profile, duong, buoc)
      VALUES (${x.ma}, ${x.nen}, coalesce((SELECT du_an FROM xv_may WHERE ma = ${x.ma}), ''), ${x.may_mac ?? t.may_mac ?? ''}, ${x.bd}::timestamptz, ${x.kt}::timestamptz, ${x.giay ?? null}, ${x.ket}, ${bdung},
        may_dang_ma_ly(${loi}::text), ${loi}, ${x.slug ?? null}, ${x.url ?? null}, ${x.acct ?? null}, ${x.profile ?? null}, ${x.duong ?? null}, ${b}::jsonb) RETURNING id`)) as unknown as { id: number }[];
      if (moi) giao.push({ x, id: moi.id }); }
    soLuot++;
    } catch (e) { console.error(`⚠ lượt ${x.ma} ${x.nen} không vào sổ Máy Đăng: ${String((e as Error).message).split('\n')[0]}`); }   // một lượt hỏng không làm hỏng cả gói trạng thái
  }
  // TỰ XỬ KHI PHÁT SINH (anh 09/11/2026 "có vấn đề thì xử lý nó khi phát sinh tự động đi"): MỘT chỗ giao việc cho thợ máy Mạnh (iMac, apps/cty/may/tho-may.mjs) —
  // mọi lượt HỎNG vào sổ (dang-may, dang-short Front Porch, hỏng ở bước kênh, cả lỗi sau đăng như gắn playlist / bìa / bình luận) thành việc ngay vòng này, kèm khâu kẹt,
  // lời máy nói, các kênh cùng khâu hỏng 3 ngày qua (sửa một lần ở gốc) và cách cho máy đăng lại. Trước đây chỉ dang-may giao (Front Porch, lỗi bước kênh, lỗi sau đăng rơi mất).
  // Không giao: Graph đòi xác minh trong app điện thoại (chỉ người cầm máy gỡ được). Khoá đang chờ / đang làm thì hàng không xếp đôi.
  for (const { x, id } of giao) {
    try {
      const B = (x.buoc ?? {}) as Record<string, { t: string; ly?: string; con?: { ten: string; t: string }[] }>;
      const sau = x.buoc_dung === 'sau' || (x.ket !== 'hong' && B.sau?.t === 'loi');   // hỏng ở / sau bước Sau đăng = bài đã lên, chỉ việc sau đăng hỏng
      if (x.ket !== 'hong' && !sau) continue;
      const k = sau ? 'sau' : (x.buoc_dung ?? ''), o = B[k], con = o?.con ?? [], cuoi = con.length && con[con.length - 1]!.t !== 'ok' ? con[con.length - 1]!.ten : null;
      const loi = sau ? o?.ly ?? '' : x.loi ?? o?.ly ?? '';
      const [ml] = (await db.execute(sql`SELECT may_dang_ma_ly(${loi}::text) AS ma_ly`)) as unknown as { ma_ly: string }[];
      if (ml?.ma_ly === 'graph-xac-minh') continue;
      const cung = (await db.execute(sql`SELECT ma || ' ' || nen || ' ×' || count(*) AS d FROM may_dang_so WHERE id <> ${id} AND bd > now() - interval '3 days'
        AND ket = 'hong' AND buoc_dung IS NOT DISTINCT FROM ${x.buoc_dung ?? null}::text AND ma_ly = ${ml?.ma_ly ?? 'khac'} GROUP BY ma, nen ORDER BY count(*) DESC LIMIT 8`)) as unknown as { d: string }[];
      const fp = x.ma === 'front-porch-only-one', tenB: Record<string, string> = { kenh: 'Kênh sẵn sàng', nhip: 'Nhịp an toàn', chon: 'Chọn bài', chuan_bi: 'Chuẩn bị', dang: 'Đăng', xac_nhan: 'Xác nhận', sau: 'Sau đăng' };
      const chu = [
        `Máy đăng ${x.ma} ${x.nen} ${sau ? 'đã đăng nhưng hỏng việc sau đăng' : 'hỏng'} ở bước ${tenB[k] ?? k}${cuoi ? ` › khâu "${cuoi}"` : ''} — lượt #${id} sổ Máy Đăng (${new Date(Date.parse(x.bd) + 7 * 36e5).toISOString().slice(11, 16)} giờ VN).`,
        `Lỗi: ${String(loi).slice(0, 900)}`,
        con.length ? `Các khâu: ${con.map((c, i) => `${i + 1}.${c.ten}${c.t === 'ok' ? ' ✓' : ' ✗'}`).join(' · ')}` : '',
        cung.length ? `Cùng bước + nhóm lỗi này 3 ngày qua còn hỏng ở: ${cung.map((c) => c.d).join(', ')} — sửa MỘT lần ở gốc (hàm đăng của nền trong /Users/htuan/puzzle-books/scripts/dang-br.mjs), không vá riêng từng kênh.` : '',
        sau ? `Bài đã lên (${x.url ?? 'không có link'}) — chỉ làm lại việc sau đăng, KHÔNG đăng lại bài.`
          : `Sửa gốc xong cho máy đăng lại ngay: node scripts/so-hong.mjs --xoa ${x.ma}|${x.nen} (iMac, repo puzzle-books) — vòng 10 phút kế tự đăng${fp ? ' (dang-short.mjs, Front Porch)' : ` (hoặc chạy ngay: node /Users/htuan/puzzle-books/scripts/dang-may.mjs ${x.nen} --may ${x.ma})`}.`,
        `Xem lượt: https://mos2.on.tc/?tab=maydang&m=luot-dang&mId=${id}`,
      ].filter(Boolean).join('\n');
      const khoa = `dang:${sau ? 'sau' : 'lo'}|${x.ma}|${x.nen}`;
      const { execFileSync } = await import('node:child_process'), path = await import('node:path');
      const n = execFileSync(process.execPath, [ctyTep('worker/tho-may-viec.mjs'), '--them', khoa], { input: chu, encoding: 'utf8', timeout: 20_000,
        env: { ...process.env, CTY_DATA_DIR: process.env.CTY_DATA_DIR || '/var/lib/cty' } }).trim().split('\n').pop();
      console.log(`· ${khoa}: ${n === '1' ? 'giao thợ máy Mạnh' : 'đã có việc cùng khoá đang chờ / đang làm'}`);
    } catch (e) { console.error(`⚠ không giao được thợ máy cho lượt #${id}: ${String((e as Error).message).split('\n')[0]}`); }
  }
  const dem = (q: string) => (t.ds ?? []).filter((x) => x.quyet === q).length;
  await db.execute(sql`INSERT INTO may_dang_luot (may_mac, giay, so_dang, so_hong, so_bo, ghi) VALUES (${t.may_mac ?? ''}, ${Math.round(t.giay ?? 0)}, ${dem('dang')}, ${dem('hong')}, ${dem('bo') + dem('dung')}, ${t.ghi ?? ''})`);
  console.log(`✓ trạng thái ${(t.ds ?? []).length} kênh · ${soLuot} lượt vào sổ Máy Đăng`);
} else if (a.includes('--lenh-dang')) {
  // LỆNH TAB MÁY ĐĂNG cho máy ở iMac (dang-lien-tuc.mjs gọi đầu mỗi vòng): trả lệnh chờ (≤ 1 ngày) và đánh dấu đã nhận trong cùng câu lệnh — máy áp ngay vòng đó
  const r = await db.execute(sql`UPDATE may_dang_lenh SET xong_luc = now(), ket = 'máy đã nhận' WHERE xong_luc IS NULL AND luc > now() - interval '1 day' RETURNING id, loai, ma, nen`);
  console.log(JSON.stringify(r));
} else if (a.includes('--may-info')) {
  const m = await mayTheoMa(db, ma); if (!m) { console.error(`không có máy ${ma}`); process.exit(1); }
  process.stdout.write(JSON.stringify(m));
} else if (a.includes('--may-chay')) {
  process.stdout.write(JSON.stringify((await dsMay(db)).filter((m) => m.chay).map((m) => m.ma)));
} else if (a.includes('--ghi-du-kien')) {   // lịch dự kiến 7 ngày do dang-may tính (nhip-an-toan.mjs › duKienTuan) — stdin { may, ds: [...] }
  const x = await docStdin(); if (!Array.isArray(x?.ds)) { console.error('stdin phải là { may, ds: [] }'); process.exit(2); }
  await db.execute(sql`INSERT INTO xv_lich_du_kien (id, luc, may, ds) VALUES (1, now(), ${String(x.may ?? '')}, ${JSON.stringify(x.ds)}::jsonb)
    ON CONFLICT (id) DO UPDATE SET luc = now(), may = EXCLUDED.may, ds = EXCLUDED.ds`);
  console.log(`✓ lịch dự kiến ${x.ds.length} lượt`);
} else if (a.includes('--nguon')) {
  await ghiNguon(db, ma, await docStdin()); console.log('✓ nguồn');
} else { console.error('dùng: may-dung.mts [--may mã] --nap < de.json | --ds [--ca-luu-tru] | --xuat <slug|all-chua> | --anh <slug|all-chua> | --ghi-dang <slug> <nền> < x.json | --nguon < n.json | --nhat-ky < x.json | --may-info | --may-chay'); process.exit(2); }
// chờ stdout xả hết rồi mới thoát: stdout là ống (ssh) thì ghi bất đồng bộ — exit ngay cắt mất phần sau ~64 KB (21/10/2026: --ds máy Hotel 65 KB → JSON cụt)
await new Promise<void>((xong) => process.stdout.write('', () => xong()));
process.exit(0);
