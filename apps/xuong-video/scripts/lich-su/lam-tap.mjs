#!/usr/bin/env node
// MÁY LÀM TẬP KÊNH LỊCH SỬ — MỘT LỆNH TỪ CHỦ ĐỀ TỚI VIDEO (02/11/2026, S08 bước 3). Chạy trên iMac:
//   node scripts/lich-su/lam-tap.mjs --id alaska-a --nn en --chu-de "Why is Alaska part of the United States?" [--nguon "Alaska Purchase|Russian America"]
//     [--viet-lai] [--chi-viet] [--khung 1,20,40]
// 1. VIẾT (box3 viet-tap.mts, Claude qua ckey ~vài nghìn đồng): kịch bản dạng A + ý cảnh + tài sản còn thiếu, từ Wikipedia đúng ngôn ngữ.
// 2. KIỂM (0đ, máy): số câu / số từ, chữ dấu vết AI, mọi sự thật trích nguyên văn có trong nguồn, chữ gọi dáng / dấu / tranh có trong câu, đích bản đồ có
//    thật (nước / thành phố Natural Earth), đồ đúng thời, cờ mới có tệp Commons thật. Sai → gửi lỗi về máy viết sửa (tối đa 3 lượt), vẫn sai thì DỪNG.
// 3. KHO (chỉ món còn thiếu, dùng lại mãi): cờ tải Commons; nhân vật vẽ gốc + 9 dáng (box3 kho-sinh.mts ~1.100₫) → nền trong (nen-trong.swift) → R2 +
//    Studio phim #1186 (kho-day.mts) → kho.json. Tranh cảnh: box3 tranh-sinh.mts (~110₫) + tách lớp trước (tach-lop.swift) cho chiều sâu.
// 5. STUDIO: tap-day.mts (box3) → phim Studio của kênh + một tập (video R2, kịch bản).
// 4. DỰNG: dung-tap.mjs (giọng box3 ~2.500₫ một lần, bản đồ, hiệu ứng, tiếng động) → <id>.mp4 + <id>-xem.mp4 (540p gửi xem — dưới 30 MB kể cả tập 3 phút lá cải) ở /Users/htuan/.cache/lich-su/<id>/.
import { execFileSync, spawnSync, spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync, mkdirSync, readdirSync, copyFileSync, rmSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { KHO, geo, TP, chuan, boDau, dichCua } from './dia-ly.mjs';
import { phang, khopNguon, suaTrich } from './trich-nguon.mjs';
import { loiHook } from '../../src/lib/xuong-video/hook-qc.mjs';
import { BOX, box, len, ve, q, sqlBox, boxA, chay, lenA, veA, sshA, sshS, songSong, dauDangLam } from './box3.mjs';
import { hoSoTap, playlistCuaTap, timPlaylist, tieuDeDang } from './playlist.mjs';
import { nenH264 } from '../../src/lib/xuong-video/nen-video.mjs';
import { nhapCty } from '../../src/lib/xuong-video/cty.mjs';
import { taiWiki } from './wiki-goi.mjs';
import { giayKhung } from './khung-soat.mjs';

const arg = (k, md) => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? process.argv[i + 1] : md; };
const co = (k) => process.argv.includes(`--${k}`);
const DIR = dirname(fileURLToPath(import.meta.url));
const id = arg('id');
if (!id) { console.error('node lam-tap.mjs --id <id> --nn en|es --chu-de "…"'); process.exit(2); }
const tepTap = join(DIR, 'tap', `${id}.json`), RA = join(KHO, id), tepKho = join(DIR, 'kho.json');
// KÊNH (kenh.json): --kenh khi viết mới; tập đã có thì theo tap.kenh — khuôn kiểm (số câu / từ / câu cuối / tỉ lệ câu đùa không nguồn) đi theo kênh
// ngôn ngữ: --nn khi viết mới; tập đã có thì theo tap.ngon_ngu (kiểm tập ES không bị đòi câu móc tiếng Anh)
const chuDe = arg('chu-de') ?? (existsSync(tepTap) ? JSON.parse(readFileSync(tepTap, 'utf8')).chu_de : null);   // tập đã có: chủ đề lấy từ tệp tập
// bộ bài nguồn: --nguon khi viết mới; tập đã có thì GIỮ đúng bộ bài cũ (tap.nguon là URL wiki) — sửa / viết lại mà để máy tự tìm theo chủ đề là
// đổi nguồn ngầm, mọi trích dẫn cũ thành "không có trong nguồn" (dính 02/11/2026: alaska-parody --sua-canh lấy nhầm Anchorage + Alaska)
// đọc LẠI mỗi lần dùng (03/11/2026: tính một lần lúc khởi động khi tập chưa có → lượt sửa không có --nguon, bộ viết tự tìm bằng câu chủ đề → 'không có nguồn nào')
const nguonTuaF = () => (arg('nguon') ?? (existsSync(tepTap) ? (JSON.parse(readFileSync(tepTap, 'utf8')).nguon || []).map((u) => decodeURIComponent(u.split('/wiki/')[1] || '').replace(/_/g, ' ')).filter(Boolean).join('|') : '')) || null;
const nn = arg('nn') ?? (existsSync(tepTap) ? JSON.parse(readFileSync(tepTap, 'utf8')).ngon_ngu : null) ?? 'en';
// --kenh nhận KHOÁ kenh.json (parody) hoặc MÃ MÁY của kênh (yesterdays-news-tonight — demo-mau.sh / sổ kênh gọi theo mã máy): mã máy → khoá có .may trùng
// (18/12/2026: demo-mau.sh yesterdays-news-tonight → "không có kênh" ở cả 3 lần thử, demo Royal Gossip / Weather Desk không chạy được bước nào)
const KJ = JSON.parse(readFileSync(join(DIR, 'kenh.json'), 'utf8'));
const kenhVao = arg('kenh') ?? (existsSync(tepTap) ? JSON.parse(readFileSync(tepTap, 'utf8')).kenh : null) ?? 'saga';
const kenhId = KJ[kenhVao] ? kenhVao : Object.keys(KJ).find((k) => KJ[k]?.may === kenhVao) ?? kenhVao;
const KENH0 = KJ[kenhId];
if (!KENH0) { console.error(`✗ không có kênh "${kenhId}" trong kenh.json`); process.exit(2); }
// PLAYLIST (G1 tầng playlist chung, playlist.mjs): --playlist khi viết mới; tập đã có thì theo tap.playlist. Hồ sơ kênh đè khoá của playlist (theme, khuôn…);
// tiêu đề đăng gắn tiền tố playlist lúc nạp máy đăng (tiêu đề trong tệp tập giữ nguyên để luật hook kiểm đúng chữ).
// MỌI TẬP = MỘT PLAYLIST (series) × MỘT MẪU (khuôn video) — anh 05/11/2026: "các phim đã / chờ đăng đều phải thuộc 1 mẫu", rồi "mẫu là format, playlist là series
// chứa nhiều mẫu". Playlist: --playlist › tệp tập › playlist có lịch đầu tiên (loạt gốc). Mẫu: --mau › tệp tập › mẫu ĐÃ DUYỆT đầu tiên mà playlist dùng.
const SO_KENH = (() => { try { return JSON.parse(readFileSync(join(DIR, 'so-kenh.json'), 'utf8'))[KENH0.may ?? ''] ?? null; } catch { return null; } })();
const tapCu = existsSync(tepTap) ? JSON.parse(readFileSync(tepTap, 'utf8')) : null;
const plMa = playlistCuaTap(KENH0, arg('playlist') ?? tapCu?.playlist ?? (KENH0.playlist ?? []).find((p) => (p.lich_tap ?? []).length)?.ma ?? null);
const mauMa = arg('mau') ?? tapCu?.mau ?? (() => { const dung = (KENH0.playlist ?? []).find((p) => p.ma === plMa)?.mau;
  return (SO_KENH?.mau ?? []).find((m) => !m.cho_duyet && (!dung || dung.includes(m.ma)))?.ma ?? null; })();
let PL, KENH;
try { PL = timPlaylist(KENH0, plMa); KENH = hoSoTap(KENH0, { playlist: plMa, mau: mauMa }); } catch (e) { console.error(`✗ ${e.message}`); process.exit(2); }
const mauArg = mauMa ? ` --mau ${q(mauMa)}` : '';
mkdirSync(RA, { recursive: true });
const docKho = () => JSON.parse(readFileSync(tepKho, 'utf8'));

// ---------- 2. KIỂM ----------
const ISO = new Set(geo.features.map((f) => f.properties.ADM0_A3));
const kiemDich = (d) => { if (Array.isArray(d)) return null; if (typeof d !== 'string') return `đích không đọc được ${JSON.stringify(d)}`;
  if (d.startsWith('@')) return TP.has(chuan(d.slice(1))) ? null : `không có thành phố "${d.slice(1)}" trong Natural Earth — dùng toạ độ "lon,lat"`;
  if (/^-?\d/.test(d)) { const [a, b] = d.split(',').map(Number); return Number.isFinite(a) && Number.isFinite(b) && Math.abs(a) <= 180 && Math.abs(b) <= 90 ? null : `toạ độ sai "${d}"`; }
  const [iso, vg] = d.split('@'); if (!ISO.has(iso)) return `mã nước "${iso}" không có trong Natural Earth`;
  if (vg && ![2, 4].includes(vg.split(',').map(Number).filter(Number.isFinite).length)) return `"${d}" sai cú pháp — viết "ISO@lon0,lat0,lon1,lat1" (khung) hoặc "ISO@lon,lat" (điểm)`;
  try { dichCua(d); } catch { return `"${d}": nước ${iso} không có mảnh đất nào trong khung ${vg} — chọn khung có đất của đúng nước đó hôm nay (chủ thời xưa ghi ở to.chu)`; } return null; };
// gọi mạng có thử lại (Wikimedia hay cắt kết nối giữa chừng: EPIPE / 429)
const tai = (url, lan = 7) => taiWiki(url, { lan });   // một cửa: wiki-goi.mjs (429 chờ Retry-After)
const commons = async (ten) => { const r = await (await tai(`https://commons.wikimedia.org/w/api.php?${new URLSearchParams({ action: 'query', titles: ten, prop: 'imageinfo', iiprop: 'url', iiurlwidth: '640', format: 'json', formatversion: '2' })}`)).json();
  const p = r.query?.pages?.[0]; return p && !p.missing && p.imageinfo?.[0] ? { thumb: p.imageinfo[0].thumburl, trang: p.imageinfo[0].descriptionurl } : null; };
// tệp Commons đoán sai tên → máy tìm tệp có thật gần nhất để máy viết chọn (không tự chọn: cờ sai thời còn tệ hơn không có cờ)
const timCommons = async (ten) => { const goc = ten.replace(/^File:|\.(svg|png)$/gi, ''), ds = new Set();
  for (const tim of [goc.replace(/[()_–-]/g, ' '), goc.split('(')[0].trim(), `intitle:"${goc.split('(')[0].trim()}"`]) {
    const r = await (await tai(`https://commons.wikimedia.org/w/api.php?${new URLSearchParams({ action: 'query', list: 'search', srnamespace: '6', srlimit: '20', srsearch: tim, format: 'json', formatversion: '2' })}`)).json();
    for (const x of r.query?.search ?? []) if (/^File:Flag/i.test(x.title) && /\.svg$/i.test(x.title)) ds.add(x.title); }
  return [...ds].slice(0, 14); };
// MÁY TỰ SỬA món chắc chắn sửa được (không bắt máy viết đoán lại tên tệp — 4 lượt liền vẫn đoán sai): cờ có tên tệp Commons không tồn tại → lấy tệp
// có thật trong kết quả tìm mà năm ghi trên tên chạm khoảng năm của cờ; không có tệp nào đúng thời → bỏ cờ đó khỏi mọi cảnh (thà không cờ còn hơn cờ sai thời)
const SO_NN = { en: 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty thirty forty fifty sixty seventy eighty ninety hundred thousand million billion half dozen point and',
  es: 'cero uno una dos tres cuatro cinco seis siete ocho nueve diez once doce trece catorce quince dieciseis diecisiete dieciocho diecinueve veinte veintiuno veintidos veintitres veinticuatro veinticinco veintiseis veintisiete veintiocho veintinueve treinta cuarenta cincuenta sesenta setenta ochenta noventa cien ciento doscientos trescientos cuatrocientos quinientos seiscientos setecientos ochocientos novecientos mil millon millones y punto' };
// THẬP NIÊN đọc thành chữ ("fifteen sixties" = thập niên 1560; hai năm nối "and" → tách từng phần, mỗi phần phải khớp số trong su_that): từ thập niên thuộc cùng cụm số (04/11/2026: cụm bị tách thành "fifteen" + "sixteen" rời → báo thiếu su_that oan)
const THAP_NIEN = 'tens twenties thirties forties fifties sixties seventies eighties nineties hundreds';
const SO = new Set(`${SO_NN[nn] ?? SO_NN.en}${nn === 'en' || !SO_NN[nn] ? ` ${THAP_NIEN}` : ''}`.split(' '));
// GIÁ TRỊ của một cụm số tiếng Anh đọc thành chữ: "fifteen ninety" → 1590, "fifteen sixties" → 1560, "three hundred" → 300, "two thousand and one" → 2001; không đọc được → null
const GIA_SO = Object.fromEntries('zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' ').map((w, i) => [w, i])
  .concat('twenty thirty forty fifty sixty seventy eighty ninety'.split(' ').map((w, i) => [w, 20 + 10 * i]))
  .concat('twenties thirties forties fifties sixties seventies eighties nineties'.split(' ').map((w, i) => [w, 20 + 10 * i]), [['tens', 10], ['hundreds', 0]]));
const giaCum = (q) => { const w = q.flatMap((x) => x.split('-')).filter((x) => x !== 'and'); if (!w.length || w.some((x) => !(x in GIA_SO) && !/^(hundred|thousand|million|billion)$/.test(x))) return null;
  // kiểu NĂM: hai nửa không có hundred/thousand ("fifteen ninety", "sixteen twenties", "eighteen sixty seven"); "forty five" là 45, không phải năm
  if (!w.some((x) => /^(hundred|thousand|million|billion)$/.test(x)) && w.length >= 2 && GIA_SO[w[0]] >= 10 && !(GIA_SO[w[0]] >= 20 && w.length === 2 && GIA_SO[w[1]] < 10)) { const sau = w.slice(1).reduce((t, x) => t + GIA_SO[x], 0); if (sau < 100) return GIA_SO[w[0]] * 100 + sau; }
  let tong = 0, nay = 0; for (const x of w) { if (x === 'hundred') nay = (nay || 1) * 100; else if (x === 'thousand' || x === 'million' || x === 'billion') { tong += (nay || 1) * { thousand: 1e3, million: 1e6, billion: 1e9 }[x]; nay = 0; } else nay += GIA_SO[x]; }
  return tong + nay; };
// CHỮ GỌI LỆCH CÂU + CẢNH TRƠN LIỀN (05/12/2026, anh: "lỗi của YNT phải fix triệt để"): 52/80 lỗi kiểm của YNT là hai loại này — chữ gọi dáng / dấu / tranh / năm
// không nằm trong câu (máy viết gõ "stopped" cho câu "stops"), và hai câu liền chỉ có bản đồ trơn. Cả hai là sổ sách của cảnh, không phải chuyện → máy tự sửa
// (0đ, tất định) thay vì trả máy viết rồi đốt lượt viết lại. Thuần, có test: lam-tap-tu-sua.test.mjs.
const TU_RONG = new Set(('a an the of to in on at by for and or but nor so yet is was were be been being are am it its this that these those with from as into onto than then not no '
  + 'his her hers their theirs they them he she him we us you your i me my our who whom which what when where while had has have did do does just only also very '
  + 'el la los las un una de del y o en con por para que se su sus es fue era').split(' '));
const sach = (w) => String(w).replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '');
/** từ nội dung của câu (bỏ dấu câu hai đầu, bỏ hư từ), theo thứ tự trong câu */
export const tuNoi = (chu) => String(chu).split(/\s+/).map(sach).filter((w) => chuan(w) && !TU_RONG.has(chuan(w)));
const coCumTrong = (cau, w) => { const cw = String(cau).split(/\s+/).map(chuan).filter(Boolean), q = String(w).split(/\s+/).map(chuan).filter(Boolean);
  return q.length > 0 && cw.some((_, i) => q.every((x, j) => cw[i + j] === x)); };
/** chữ thay cho chữ gọi lệch: cùng gốc (4 ký tự đầu) › vị trí (đầu / cuối cho tranh) › từ dài nhất; không có từ nội dung → null */
const thayChu = (w, cau, vt) => { const ds = tuNoi(cau); if (!ds.length) return null;
  for (const goc of String(w).split(/\s+/).map(chuan).filter((x) => x.length >= 4)) { const g = ds.find((x) => chuan(x).slice(0, 4) === goc.slice(0, 4)); if (g) return g; }
  if (vt === 'dau') return ds[0]; if (vt === 'cuoi') return ds.at(-1); return [...ds].sort((a, b) => b.length - a.length)[0]; };
export function suaChuGoi(tap) { const ghi = [];
  tap.cau.forEach((c, k) => { const cv = c.canh, K = `câu ${k + 1}`;
    const doi = (o, khoa, vt) => { if (!o || o[khoa] == null || coCumTrong(c.chu, o[khoa])) return true; const m = thayChu(o[khoa], c.chu, vt); if (!m) return false;
      ghi.push(`${K}: chữ gọi "${o[khoa]}" → "${m}"`); o[khoa] = m; return true; };
    for (const n of cv.nguoi || []) n.dang = (n.dang || []).filter((d) => doi(d, 'chu'));
    if (cv.dau) cv.dau = cv.dau.filter((d) => doi(d, 'chu'));
    if (cv.tranh) { doi(cv.tranh, 'tu_chu', 'dau'); doi(cv.tranh, 'den_chu', 'cuoi');
      const ws = String(c.chu).split(/\s+/).map(chuan), vi = (x) => ws.indexOf(String(x).split(/\s+/).map(chuan)[0]);
      if (vi(cv.tranh.tu_chu) > vi(cv.tranh.den_chu)) [cv.tranh.tu_chu, cv.tranh.den_chu] = [cv.tranh.den_chu, cv.tranh.tu_chu]; }
    if (cv.nam_sau && !doi(cv.nam_sau, 'chu')) { cv.nam_sau = null; ghi.push(`${K}: bỏ nam_sau (câu không có từ nào để gọi)`); } });
  return ghi; }
// NĂM TRÊN MÀN BÁM CÂU ĐANG KỂ (05/12/2026, YNT 20261205-2): câu 18 nói "By June nineteen sixteen" mà badge vẫn 1917, máy viết lại gắn 1916 vào câu 19
// (câu đùa không nguồn) → badge chậm một câu rồi nhảy 1917 → 1916 → 1917. Máy tự sửa, 0₫, không trả máy viết:
// (1) câu ĐÙA (không su_that) mà đổi năm (nam / nam_sau) → bỏ, giữ năm đang chạy (năm nay luôn hợp lệ: cảnh "hôm nay")
// (2) câu NÓI ra đúng một năm (số 4 chữ số / "nineteen sixteen", 1000 → năm nay) có trong su_that của nó, khác năm đang chạy → đổi năm ngay ở chữ đó
//     (đầu câu → nam, giữa câu → nam_sau). Thử trên 45 tập: luật "su_that câu phải có năm" bắt oan ~60 chỗ (câu kể tiếp một mốc mà su_that không chép năm)
const namSo = (s) => (String(s).match(/\b\d{3,4}(?=s?\b)/g) || []).map(Number);
export function suaNam(tap) { const ghi = [], NAY = new Date().getFullYear(); let chay = null;
  const coSuThat = tap.cau.filter((c) => (c.su_that || []).length).length * 2 >= tap.cau.length;   // tập kiểu cũ không ghi su_that → không đủ căn cứ, chỉ làm (2)
  tap.cau.forEach((c, k) => { const cv = c.canh || {}, K = `câu ${k + 1}`; if (Array.isArray(cv.nam_sau)) return;
    const namCau = new Set((c.su_that || []).filter((x) => x && typeof x === 'object').flatMap((x) => namSo(`${x.gia_tri} ${x.trich}`))), coNguon = (n) => n === NAY || namCau.has(Math.abs(n)), dua = coSuThat && !(c.su_that || []).length;
    if (dua && cv.nam != null && chay != null && cv.nam !== chay && !coNguon(cv.nam)) { ghi.push(`${K}: câu đùa không nguồn không đổi năm: bỏ ${cv.nam}, giữ ${chay}`); cv.nam = chay; }   // GHI năm đang chạy, không để null: ban-do.html coi null = ẩn ô năm → badge tắt giữa chừng (YNT 20261205-2 câu 19)
    const dau = cv.nam ?? chay;
    if (dua && cv.nam_sau && !coNguon(cv.nam_sau.nam)) { ghi.push(`${K}: câu đùa không nguồn không đổi năm: bỏ nam_sau ${cv.nam_sau.nam}`); cv.nam_sau = null; }
    const ws = String(c.chu).split(/\s+/), noi = [];
    for (let i = 0; i < ws.length; i++) { const w = chuan(ws[i]); if (/^\d{3,4}s?$/.test(w)) { noi.push({ nam: parseInt(w, 10), i }); continue; }
      if (!(w in GIA_SO)) continue; let j = i; while (j < ws.length && (SO.has(chuan(ws[j])) || chuan(ws[j]) === 'and')) j++; const v = giaCum(ws.slice(i, j).map(chuan)); if (v != null) noi.push({ nam: v, i }); i = j - 1; }
    const nhan = noi.filter((x) => x.nam >= 1000 && x.nam <= NAY && namCau.has(x.nam)), loai = new Set(nhan.map((x) => x.nam));
    if (loai.size === 1 && !cv.nam_sau) { const { nam: Y, i } = nhan[0];
      if (Y !== dau) { if (i <= 2 || dau == null) { ghi.push(`${K}: năm ${dau ?? '—'} → ${Y} (câu nói "${sach(ws[i])}")`); cv.nam = Y; }
        else { cv.nam_sau = { chu: sach(ws[i]), nam: Y }; ghi.push(`${K}: đổi năm ${dau} → ${Y} ở chữ "${sach(ws[i])}"`); } } }
    chay = cv.nam_sau?.nam ?? cv.nam ?? chay; });
  return ghi; }
const SONG = ['nguoi', 'xe', 'ten', 'co', 'dau', 'ke'];
// thẻ kết (ket) là chữ kết + lời mời trên màn → không phải bản đồ trơn. Trước máy CHẤM đếm thẻ kết là trơn còn máy SỬA không được đụng nó → hai máy lệch
// luật, câu áp chót + thẻ kết thành "2 câu trơn" mà chỉ còn đúng một câu sửa được (YNT 20261204 câu 30–31, 05/12/2026). Máy chấm + máy sửa cùng dùng hàm này.
export const laSong = (c) => SONG.some((f) => (c.canh[f] || []).length) || !!c.canh.tranh || !!c.canh.ket;
/** cảnh trơn quá luật kênh (canh_song: tỉ lệ + số câu trơn liền) → thêm chuyển động: nhân vật gần nhất ĐÚNG THỜI đổi dáng ở một từ của câu, không có thì mũi tên
 *  từ chỗ camera câu trước tới chỗ camera câu này. Câu cuối (thẻ kết) và câu 1 (hook) không đụng. */
export function suaCanhSong(tap, tsAll, luat = KENH?.canh_song, dangDs = docKho().dang_chuan) { const ghi = []; if (!luat) return ghi;
  const ds = tap.cau, n = ds.length, dang = dangDs.filter((d) => d !== 'goc'), namC = []; let nm = null; for (const c of ds) { nm = c.canh.nam ?? nm; namC.push(c.canh.nam_sau?.nam ?? nm); }
  const thu = (k) => { const c = ds[k], ws = tuNoi(c.chu); if (!ws.length) return null;
    for (const d of [-1, 1, -2, 2, -3, 3, -4, 4, -5, 5]) for (const ng of ds[k + d]?.canh.nguoi || []) { const t = tsAll[ng.anh];
      if (!t || namC[k] == null || namC[k] < t.tu || namC[k] > t.den) continue;
      c.canh.nguoi = [{ anh: ng.anh, ten: ng.ten, dang: [{ chu: [...ws].sort((a, b) => b.length - a.length)[0], dang: dang[k % dang.length] }] }]; return `nhân vật ${ng.anh}`; }
    // mũi tên: tới chỗ camera câu này, từ chỗ GẦN NHẤT phía trước KHÁC chỗ đó (camera / gốc mũi tên của 5 câu trước). Trước chỉ lấy camera câu
    // liền trước → hai câu cùng nhìn GBR là bó tay, lỗi "bản đồ trơn" rơi sang máy viết vá mãi không xong (YNT 20261204 câu 30, 8 lượt rồi dừng 05/12/2026).
    const b = (c.canh.nhin || []).find((x) => typeof x === 'string' && !kiemDich(x)); if (!b) return null;
    for (let d = 1; d <= 5; d++) { const p = ds[k - d]?.canh; if (!p) break;
      const a = [...(p.ten || []).flatMap((t) => [t.tu, t.den]), ...(p.nhin || [])].find((x) => typeof x === 'string' && x !== b && !kiemDich(x));
      if (a) { c.canh.ten = [{ tu: a, den: b }]; return `mũi tên ${a} → ${b}`; } }
    return null; };
  const hong = new Set();
  for (let vong = 0; vong < n; vong++) { const song = ds.map(laSong);
    // ứng viên: câu giữa của chuỗi trơn quá dài, rồi (nếu tỉ lệ còn thiếu) câu trơn xa cảnh sống nhất
    let chon = null, lien = [];
    for (let k = 0; k <= n; k++) { if (k < n && !song[k]) { lien.push(k); continue; }
      if (lien.length > luat.tron_lien_toi_da) { const tot = lien.filter((x) => x > 0 && x < n - 1 && !hong.has(x)); chon = tot[Math.floor(tot.length / 2)] ?? null; if (chon != null) break; } lien = []; }
    if (chon == null && song.filter(Boolean).length / n < luat.ti_le) { const xa = (k) => Math.min(...song.map((v, j) => (v ? Math.abs(j - k) : n)));
      chon = ds.map((_, k) => k).filter((k) => !song[k] && k > 0 && k < n - 1 && !hong.has(k)).sort((p, q2) => xa(q2) - xa(p))[0] ?? null; }
    if (chon == null) break;
    const ra = thu(chon); if (ra) ghi.push(`câu ${chon + 1}: cảnh trơn → ${ra}`); else hong.add(chon); }
  return ghi; }
// LỖI MẠNG KHÔNG ĐỐT LƯỢT (05/12/2026): "fetch failed" / 5xx / 429 của cổng AI làm lượt viết hỏng → vòng viết cũ tính luôn là một lượt (và một lần viết lại cả bản),
// 20261205-2 chết vì thế. Nay lỗi mạng chờ 1/2/4/8 phút rồi gọi lại đúng lệnh đó; lỗi khác (402 hết hạn mức, kiểm) ném ra như cũ.
const LOI_MANG = /fetch failed|ECONNRESET|ETIMEDOUT|ENOTFOUND|EAI_AGAIN|socket hang up|overloaded|Connection closed|HTTP 5\d\d|\b(429|529)\b/i;
async function boxMang(lenh) { for (const cho of [1, 2, 4, 8, 0]) { try { return box(lenh); } catch (e) {
  const m = `${e.stderr || ''} ${e.message || ''}`; if (!cho || !LOI_MANG.test(m) || /insufficient_quota|\b402\b/.test(m)) throw e;
  console.log(`⚠ lỗi mạng cổng AI (${(m.match(LOI_MANG) || [''])[0]}) — chờ ${cho} phút rồi gọi lại, không tính lượt`); await new Promise((r) => setTimeout(r, cho * 60000)); } } }
const NHAT = /^(biggest|largest|longest|oldest|smallest|first|only|richest|deadliest|tallest|highest|mayor|primero|primera|unico|unica)$/;
async function tuSua(tap) { const kho = docKho().tai_san, ghi = [...suaNam(tap)];
  // MÃ VAI / NGƯỜI KHÔNG GẮN NĂM (kho dùng lại mọi tập): máy viết hay đặt "russian_soldier_1867" → bỏ đuôi năm ở mã + mọi chỗ gọi; cờ thì giữ năm (cờ đổi theo thời)
  for (const t of tap.tai_san_moi || []) { const moi = t.loai === 'co' ? t.id : t.id.replace(/_1[0-9]{3}$|_20[0-9]{2}$/, ''); if (moi === t.id) continue;
    const cu = t.id; t.id = moi; ghi.push(`mã ${cu} → ${moi}`);
    for (const c of tap.cau) { for (const m of [...(c.canh.nguoi || []), ...(c.canh.xe || [])]) if (m.anh === cu) m.anh = moi; if (c.canh.tranh?.ref) c.canh.tranh.ref = c.canh.tranh.ref.map((r) => (r === cu ? moi : r)); } }
  for (const t of [...(tap.tai_san_moi || [])]) { if (kho[t.id] || t.loai !== 'co' || !t.commons || (await commons(t.commons))) continue;
    const hop = (await timCommons(t.commons)).find((x) => { const n = (x.match(/\b1[0-9]{3}\b|\b20[0-9]{2}\b/g) || []).map(Number); if (!n.length) return false; const a = Math.min(...n), b = n.length > 1 ? Math.max(...n) : a; return a <= t.den && b >= t.tu; });
    if (hop) { ghi.push(`cờ ${t.id}: "${t.commons}" → "${hop}"`); t.commons = hop; continue; }
    tap.tai_san_moi = tap.tai_san_moi.filter((x) => x !== t); for (const c of tap.cau) c.canh.co = (c.canh.co || []).filter((m) => m.anh !== t.id); ghi.push(`cờ ${t.id}: không có tệp Commons đúng thời → bỏ khỏi tập`); }
  // cờ lệch thời ở một cảnh → gỡ cờ khỏi cảnh đó (cờ chỉ là phụ hoạ; người / xe lệch thời thì vẫn trả máy viết vì nó là chuyện)
  const tsAll = { ...docKho().tai_san, ...Object.fromEntries((tap.tai_san_moi || []).map((t) => [t.id, t])) }; let nam = null;
  // CẢNH HÔM NAY chưa khai năm (thừa năm cảnh trước) mà dùng món thời nay (den ≥ 2000) và lời đọc nói "now / today…" → máy tự ghi nam = năm nay
  // (05/11/2026: "visitor chỉ đúng 2000–2100" ở câu "Now visitors tour the field" thừa năm 1415 — lỗi bookkeeping, không phải lỗi chuyện)
  const NAY = new Date().getFullYear(), homNay = /\b(now|today|nowadays|these days|to this day|still|hoy|ahora|todavía|hoy en día|actualmente)\b/i;
  tap.cau.forEach((c, k) => { nam = c.canh.nam ?? nam; if (c.canh.nam != null || nam == null || !homNay.test(c.chu)) return;
    const mon = [...(c.canh.nguoi || []), ...(c.canh.xe || []), ...(c.canh.co || [])].map((m) => tsAll[m.anh]).filter(Boolean);
    if (mon.length && mon.every((t) => t.den >= 2000) && mon.some((t) => nam < t.tu)) { c.canh.nam = NAY; nam = NAY; ghi.push(`câu ${k + 1}: cảnh hôm nay → năm ${NAY}`); } });
  nam = null;
  tap.cau.forEach((c, k) => { nam = c.canh.nam ?? nam; const ns = [nam, c.canh.nam_sau?.nam ?? nam].filter((v) => v != null);
    c.canh.co = (c.canh.co || []).filter((m) => { const t = tsAll[m.anh]; const ok = !t || !ns.length || ns.some((v) => v >= t.tu && v <= t.den); if (!ok) ghi.push(`câu ${k + 1}: gỡ cờ ${m.anh} (${t.tu}–${t.den}) khỏi năm ${ns.join('→')}`); return ok; }); });
  // THÀNH PHỐ KHÔNG CÓ TRONG NATURAL EARTH ("@Hue", "@Otranto" — 03/11/2026 lặp 2 tập, máy viết sửa mãi không xong): máy tự đổi thành toạ độ "lon,lat" lấy từ
  // Wikipedia (prop=coordinates); không tìm được thì để nguyên cho máy viết sửa như cũ
  const toaDo = new Map(), doi = async (v) => { if (typeof v !== 'string' || !v.startsWith('@') || TP.has(chuan(v.slice(1)))) return v;
    // tìm "<tên> city" (tên trơn hay trúng trang nghĩa khác — "Hue" = màu sắc), lấy kết quả đầu có toạ độ, kể cả toạ độ phụ (Otranto không có toạ độ chính)
    const ten = v.slice(1); if (!toaDo.has(ten)) { let ra = null; try { const r = await (await tai(`https://en.wikipedia.org/w/api.php?${new URLSearchParams({ action: 'query', generator: 'search', gsrsearch: `${ten} city`, gsrlimit: '3', prop: 'coordinates', coprimary: 'all', format: 'json', formatversion: '2' })}`)).json();
      const c = (r.query?.pages ?? []).sort((a1, b1) => (a1.index ?? 9) - (b1.index ?? 9)).map((pg) => pg.coordinates?.[0]).find(Boolean); if (c) ra = `${Math.round(c.lon * 100) / 100},${Math.round(c.lat * 100) / 100}`; } catch { /* để máy viết sửa */ } toaDo.set(ten, ra); }
    const ra = toaDo.get(ten); if (ra) ghi.push(`thành phố ${ten} → toạ độ ${ra}`); return ra ?? v; };
  const duyet = async (o) => { if (Array.isArray(o)) { for (let i = 0; i < o.length; i++) o[i] = typeof o[i] === 'object' && o[i] ? (await duyet(o[i]), o[i]) : await doi(o[i]); return; }
    for (const [k, v] of Object.entries(o)) { if (v && typeof v === 'object') await duyet(v); else o[k] = await doi(v); } };
  for (const c of tap.cau) await duyet(c.canh);
  ghi.push(...suaChuGoi(tap), ...suaCanhSong(tap, tsAll), ...(existsSync(join(RA, 'nguon.txt')) ? suaTrich(tap, readFileSync(join(RA, 'nguon.txt'), 'utf8')) : []));
  if (ghi.length) { writeFileSync(tepTap, JSON.stringify(tap, null, 1) + '\n'); console.log(`máy tự sửa: ${[...new Set(ghi)].join(' · ')}`); } return tap; }
// TRẦN TỪ HIỆU LỰC = nhỏ hơn giữa trần khuôn (KENH.tu) và trần suy từ THỜI LƯỢNG kênh. Giọng dài hơn mức nén được vào toi_da_giay thì video vượt trần và
// CHẾT ở bước dựng SAU KHI đã tốn tiền giọng + kho + tranh (12/11/2026, tập Zimmermann: ≤405 từ qua kiểm nhưng giọng gốc 211,6s, nén 1,18× + rút đuôi vẫn
// 180,5s > 179s → exit 5). Gốc: trần TỪ của kênh (405) không khớp trần GIÂY (179). Chặn ngay ở kiểm (0đ) bằng cách hạ trần từ cho khớp số giây nén được:
// giây gốc tối đa = (toi_da_giay − đuôi kết tối thiểu 1,2s) × tốc độ đọc tối đa 1,18× (hai hằng này khoá cứng trong dung-tap.mjs); quy giây → ký tự theo
// ky_tu_giay (mặc định 12,3 — chừa biên so với ~12,75 đo được, phòng giọng đọc chậm hơn), rồi ký tự → từ theo tỉ lệ ký tự/từ của chính bản này. Lỗi "bỏ
// ít nhất N từ" đi đúng đường rút gọn --chi-rut sẵn có. Kênh không có toi_da_giay (saga) → trả nguyên trần khuôn, không đổi gì.
const tranTuHieu = (tap) => { const [t0, t1] = KENH.tu[nn] ?? KENH.tu.en; if (!KENH.toi_da_giay) return t1;
  const ds = tap.cau, tu = ds.map((c) => c.chu).join(' ').split(/\s+/).length, kyTu = ds.map((c) => c.chu.trim()).join(' ').length; if (!tu || !kyTu) return t1;
  const kyTuToiDa = (KENH.toi_da_giay - 1.2) * 1.18 * (KENH.ky_tu_giay ?? 12.3);
  return kyTu > kyTuToiDa ? Math.min(t1, Math.max(t0, Math.floor((tu * kyTuToiDa) / kyTu))) : t1; };
async function kiem(tap, nguonChu) {
  const loi = [], kho = docKho().tai_san, moi = Object.fromEntries((tap.tai_san_moi || []).map((t) => [t.id, t])), nguonP = phang(nguonChu);
  const ds = tap.cau, tu = ds.map((c) => c.chu).join(' ').split(/\s+/).length, [t0, t1c] = KENH.tu[nn] ?? KENH.tu.en, coMoc = !!KENH.cau_cuoi;
  const t1 = tranTuHieu(tap), tranGio = t1 < t1c;   // trần TỪ hiệu lực: nhỏ hơn giữa trần khuôn và trần suy từ thời lượng (xem tranTuHieu)
  if (ds.length < KENH.cau[0] || ds.length > KENH.cau[1]) loi.push(`có ${ds.length} câu — khuôn kênh ${kenhId} là ${KENH.cau_noi} câu`);
  // DÀI QUÁ KHUÔN: nói rõ phải bỏ bao nhiêu từ + câu nào dài nhất (04/11/2026: chỉ báo tổng số từ thì máy viết rút 514 → 501 qua 2 lượt, không bao giờ tới 440)
  const dai = ds.map((c, k) => ({ k: k + 1, n: c.chu.split(/\s+/).length })).sort((a, b) => b.n - a.n).slice(0, 6).map((x) => `câu ${x.k} (${x.n} từ)`).join(', ');
  if (tu > t1) loi.push(`tổng ${tu} từ — ${tranGio ? `vượt TRẦN THỜI LƯỢNG kênh ${kenhId} (${KENH.toi_da_giay}s): giọng sẽ dài quá mức nén được vào trần` : `khuôn kênh ${kenhId} ${KENH.tu_noi[nn] ?? KENH.tu_noi.en} từ`}: PHẢI BỎ ÍT NHẤT ${tu - t1 + 10} từ (đích ~${t1 - 10}). Rút các câu dài nhất: ${dai}; bỏ hẳn một câu chuyển ý nếu cần — đừng chỉ đổi vài chữ`);
  else if (tu < t0) loi.push(`tổng ${tu} từ — khuôn kênh ${kenhId} ${KENH.tu_noi[nn] ?? KENH.tu_noi.en} từ: thêm ít nhất ${t0 - tu} từ`);
  // kênh có câu đùa (parody): câu không su_that được phép tới tỉ lệ khong_nguon_toi_da — vẫn cấm con số / so sánh nhất không nguồn trong câu đùa
  const khongNguon = ds.slice(0, coMoc ? -1 : undefined).filter((c) => !(c.su_that || []).length).length, choPhep = Math.floor(ds.length * (KENH.khong_nguon_toi_da || 0));
  // MỘT LẦN CHẤM = ĐỦ MỌI LỖI, VÁ ĐƯỢC TRONG MỘT LƯỢT (anh 05/12/2026): lỗi tỉ lệ báo chung cho cả bản thì máy vá câu (--chi-sua) không nhận → phải viết lại
  // cả bản, sửa chỗ này đẻ lỗi chỗ khác. Nay chỉ đích danh đúng số câu cần sửa (câu có số / tên riêng trước — đó là câu kể sự việc), mỗi câu một lỗi cục bộ.
  if (khongNguon > choPhep) { const coSuViec = (c) => /\d/.test(c.chu) || c.chu.split(/\s+/).slice(1).some((w) => /^[A-ZÁÉÍÓÚÑ]/.test(w));
    ds.map((c, k) => ({ c, k })).slice(0, coMoc ? -1 : undefined).filter(({ c, k }) => k > 0 && !(c.su_that || []).length)   // câu 1 thiếu su_that đã có lỗi hook riêng
      .sort((a, b) => coSuViec(b.c) - coSuViec(a.c)).slice(0, khongNguon - choPhep)
      .forEach(({ k }) => loi.push(`câu ${k + 1}: không có su_that — kênh ${kenhId} chỉ cho ${choPhep} câu không nguồn${choPhep ? ' (câu đùa)' : ''}; thêm su_that trích NGUYÊN VĂN nguồn, hoặc viết lại câu thành sự việc có trong nguồn`)); }
  let nam = null; const namNguon = new Set(([...ds.flatMap((c) => (c.su_that || []).map((x) => `${x.gia_tri} ${x.trich}`)), nguonChu].join(' ').match(/\b\d{3,4}(?=s?\b)/g) || []).map(Number)).add(new Date().getFullYear());   // ô năm phải là năm CÓ trong nguồn; năm nay luôn hợp lệ (cảnh "hôm nay" — 05/11/2026 bắt oan 4 lần) ·  ("1620s" tính là 1620 — 04/11/2026 báo oan)
  const nhanVat = new Set(ds.flatMap((c) => (c.canh.nguoi || []).map((n) => n.anh)));
  // thiếu nhân vật → chỉ đích danh câu có tên người mà cảnh chưa đặt ai (vá câu được, khai tai_san_moi); không có câu nào như vậy mới báo chung cả bản
  const thieuNV = ds.map((c, k) => ({ c, k })).filter(({ c, k }) => k > 0 && k < ds.length - 1 && !(c.canh.nguoi || []).length && c.chu.split(/\s+/).slice(1).some((w) => /^[A-ZÁÉÍÓÚÑ][a-zà-ÿ]/.test(w))).slice(0, Math.max(0, 2 - nhanVat.size));
  if (nhanVat.size < 2 && thieuNV.length >= 2 - nhanVat.size) thieuNV.forEach(({ k }) => loi.push(`câu ${k + 1}: cả tập chỉ có ${nhanVat.size} nhân vật (cần ≥ 2) — đặt người có tên trong câu này vào cảnh (canh.nguoi, đổi dáng ở một chữ của câu; chưa có trong KHO thì khai tai_san_moi)`));
  else if (nhanVat.size < 2) loi.push(`cả tập chỉ có ${nhanVat.size} nhân vật — cần ≥ 2 (người có tên đang hành động phải đứng trong cảnh)`);
  ds.forEach((c, k) => { const K = `câu ${k + 1}`, cv = c.canh, ws = new Set(c.chu.split(/\s+/).map(chuan));
    if (k === 0 && !(c.su_that || []).length) loi.push(`${K}: hook không có su_that — hook phải là sự thật có nguồn`);
    // năm TRƯỚC CÔNG NGUYÊN ghi số âm (-1472) — nguồn viết "1472 BC" → so theo trị tuyệt đối
    for (const n of [cv.nam, cv.nam_sau?.nam]) if (n != null && !namNguon.has(Math.abs(n))) loi.push(`${K}: ô năm ${n} không có trong nguồn — ghi năm có nguồn hoặc null`);
    for (const cm of KENH.cam_cum || []) if (` ${phang(c.chu).replace(/[^a-z' ]/g, ' ')} `.includes(` ${cm} `)) loi.push(`${K}: cụm hài kiểu AI "${cm}" — bỏ, để cú lật tự đứng (luật viết hài của kênh)`);
    if (/[—–→…]|\.\.\./.test(c.chu)) loi.push(`${K}: còn dấu vết AI (— – → …) trong "${c.chu}"`);
    for (const s of c.su_that || []) { if (!khopNguon(s.trich, nguonP)) loi.push(`${K}: sự thật "${s.gia_tri}" — đoạn trích không có NGUYÊN VĂN trong nguồn: "${s.trich.slice(0, 120)}"`); }
    // MỌI con số / so sánh nhất trong câu phải có su_that riêng (giá trị nhắc đúng nó) — hook "biggest island … three thousand miles" từng lọt vì chỉ có 1 su_that cho cả câu
    if (k < ds.length - 1 || !coMoc) { const gt = (c.su_that || []).map((x) => phang(`${x.gia_tri}`)).join(' | ');
      const cum = []; let cur = []; for (const w of c.chu.split(/\s+/)) { const x = chuan(w).replace(/-/g, ' '); if (x && x.split(' ').every((y) => SO.has(y)) && !(cur.length === 0 && /^(one|a|un|una|uno)$/.test(x))) cur.push(chuan(w)); else { if (cur.length) cum.push(cur); cur = []; } } if (cur.length) cum.push(cur);
      // đếm nhỏ ("two cities") không phải số liệu tranh cãi → bỏ qua; số lớn, năm, tiền thì mỗi số một dòng su_that
      const soDong = (c.su_that || []).filter((x) => /\d/.test(x.gia_tri)).length; let thieu = 0;
      const soSt = new Set(((c.su_that || []).map((x) => `${x.gia_tri} ${x.trich}`).join(' ').replace(/(\d),(?=\d{3})/g, '$1').match(/\d+(?:\.\d+)?/g) || []).map(Number));
      for (const q of cum) { const nhoi = q.filter((y) => !/^(and|y|point|punto|a)$/.test(y)); if (nhoi.length === 1 && /^(two|three|four|five|six|seven|eight|nine|ten|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez)$/.test(nhoi[0])) continue; if (!nhoi.length || nhoi.some((y) => gt.includes(y.split('-')[0]))) continue; const phan = q.join(' ').split(/\s+and\s+/).map((x) => giaCum(x.split(' '))); if (phan.every((v) => v != null && soSt.has(v)) || (() => { const gv = giaCum(q); return gv != null && soSt.has(gv); })()) continue; if (++thieu > soDong) loi.push(`${K}: con số "${q.join(' ')}" chưa có su_that riêng (mỗi con số một dòng, gia_tri ghi số)`); }
      const tr = (c.su_that || []).map((x) => phang(`${x.gia_tri} ${x.trich}`)).join(' | ');
      const cw = c.chu.split(/\s+/).map(chuan); for (const [i, w] of cw.entries()) if (NHAT.test(w) && !(/^(first|primero|primera)$/.test(w) && (/^(of|de)$/.test(cw[i + 1] || '') || /^(january|february|march|april|may|june|july|august|september|october|november|december)$/.test(cw[i - 1] || ''))) && !tr.includes(w)) loi.push(`${K}: so sánh nhất "${w}" chưa có su_that riêng chứng minh`); }
    const theoChu = [...(cv.nguoi || []).flatMap((n) => (n.dang || []).map((d) => d.chu)), ...(cv.dau || []).map((d) => d.chu), ...(cv.tranh ? [cv.tranh.tu_chu, cv.tranh.den_chu] : []), ...(cv.nam_sau ? [cv.nam_sau.chu] : [])];
    const cauW = c.chu.split(/\s+/).map(chuan).filter(Boolean), coCum = (w) => { const q = String(w).split(/\s+/).map(chuan).filter(Boolean); return q.length > 0 && cauW.some((_, i) => q.every((x, j) => cauW[i + j] === x)); };
    for (const w of theoChu) if (!coCum(w)) loi.push(`${K}: chữ "${w}" (gọi dáng / dấu / tranh / năm) không có trong câu "${c.chu}"`);
    for (const n of cv.nguoi || []) for (const d of n.dang || []) if (!docKho().dang_chuan.includes(d.dang)) loi.push(`${K}: dáng "${d.dang}" không có trong danh mục`);
    const dichs = [...(cv.nhin || []), ...(cv.to || []).map((t) => t.noi ?? t), ...(cv.nhan || []).map((n) => n.o), ...(cv.vong || []), ...(cv.nhay || []), ...(cv.ten || []).flatMap((m) => [m.tu, m.den]), ...(cv.ke || []).flatMap((m) => [m.tu, m.den]), ...(cv.xe || []).flatMap((m) => [m.tu, m.den]), ...(cv.co || []).map((m) => m.o)];
    for (const d of dichs) { const e = kiemDich(d); if (e) loi.push(`${K}: ${e}`); }
    if (!(cv.nhin || []).length && !cv.tam) loi.push(`${K}: thiếu nhin (camera không biết nhìn đâu)`);
    nam = cv.nam ?? nam; const namCuoi = cv.nam_sau?.nam ?? nam;
    if ([...(cv.nguoi || []), ...(cv.xe || []), ...(cv.co || [])].length && cv.nam == null && namCuoi == null) loi.push(`${K}: có cờ / nhân vật / phương tiện mà cảnh chưa có nam — khai năm sự việc để máy kiểm đúng thời`);
    for (const [m, loai] of [...(cv.nguoi || []).map((m) => [m, 'nhan_vat']), ...(cv.xe || []).map((m) => [m, 'phuong_tien']), ...(cv.co || []).map((m) => [m, 'co'])]) {
      const ts = kho[m.anh] ?? moi[m.anh]; if (!ts) { loi.push(`${K}: "${m.anh}" không có trong KHO và không khai trong tai_san_moi`); continue; }
      if (ts.loai !== loai) loi.push(`${K}: "${m.anh}" là ${ts.loai}, không dùng được làm ${loai}`);
      const hop = [nam, namCuoi].filter((v) => v != null).some((v) => v >= ts.tu && v <= ts.den); if ((nam != null || namCuoi != null) && !hop) loi.push(`${K} (năm ${nam}${namCuoi !== nam ? `→${namCuoi}` : ''}): "${m.anh}" chỉ đúng ${ts.tu}–${ts.den} — ở câu này thay bằng ${loai === 'co' ? 'cờ ĐÚNG năm đó (khai tai_san_moi một cờ mới với tệp Commons của thời đó)' : 'món đúng thời (khai tai_san_moi mới)'} hoặc bỏ ${loai === 'co' ? 'cờ' : 'món'} khỏi câu`); }
    for (const r of cv.tranh?.ref || []) if (!kho[r] && !moi[r]) loi.push(`${K}: tranh tham chiếu "${r}" không có`); });
  // CẢNH SỐNG (kênh dài): câu nào chỉ có bản đồ trơn (không người / tranh / xe / mũi tên / cờ / dấu / đường kẻ) — tỉ lệ cảnh sống + không quá N câu trơn liền nhau
  if (KENH.canh_song) { const song = ds.map(laSong);
    // tỉ lệ thiếu → chỉ đích danh đủ số câu trơn cần thêm chuyển động (câu xa cảnh sống nhất trước), mỗi câu một lỗi cục bộ — không báo chung cả bản
    const can = Math.ceil(KENH.canh_song.ti_le * ds.length) - song.filter(Boolean).length;
    if (can > 0) { const xa = (k) => Math.min(...song.map((v, j) => (v ? Math.abs(j - k) : ds.length)));
      ds.map((_, k) => k).filter((k) => !song[k] && k > 0).sort((p, q2) => xa(q2) - xa(p)).slice(0, can)
        .forEach((k) => loi.push(`câu ${k + 1}: chỉ có bản đồ trơn — thêm chuyển động (nhân vật đổi dáng / mũi tên / cờ / dấu); kênh ${kenhId} cần ≥ ${Math.round(KENH.canh_song.ti_le * 100)}% câu có chuyển động ngoài camera`)); }
    let lien = 0; song.forEach((v, k) => { lien = v ? 0 : lien + 1; if (lien === KENH.canh_song.tron_lien_toi_da + 1) loi.push(`câu ${k + 1 - KENH.canh_song.tron_lien_toi_da}–${k + 1}: ${lien} câu liền chỉ có bản đồ trơn — thêm chuyển động vào ít nhất một câu`); }); }
  // HOOK + MÔ TẢ (kênh có máy đăng): tiêu đề qua đúng luật hook của Phòng Nội dung (hook-qc.mjs — giữ ≥ 35% chữ QC gốc, không thêm số); mô tả đăng có thật
  if (KENH.may) { if (!tap.hook?.goc) loi.push('tập chưa gắn hook QC spy (tap.hook) — máy đăng sẽ bị Phòng Nội dung chặn');
    else loi.push(...loiHook([tap.tieu_de], tap.hook.goc).map((x) => `tiêu đề: ${x}`));
    // TIÊU ĐỀ NÓI ĐÚNG CHUYỆN (05/11/2026: tập Agincourt mượn hook "Before the largest cavalry charge in history…" — đó là Vienna 1683; Ngọc chặn thumbnail "lệch tiêu đề"):
    // so sánh nhất trong tiêu đề (largest, only…) phải có một sự thật của tập chứng minh, không thì sửa tiêu đề (lỗi cục bộ → --chi-sua viết lại tiêu đề)
    { const stTap = phang(tap.cau.flatMap((c) => (c.su_that || []).map((x) => `${x.gia_tri} ${x.trich}`)).join(' | '));
      for (const w of String(tap.tieu_de || '').split(/\s+/).map(chuan)) if (NHAT.test(w) && !/^(first|primero|primera)$/.test(w) && !stTap.includes(w)) loi.push(`tiêu đề: so sánh nhất "${w}" không có sự thật nào trong tập chứng minh — sửa tiêu đề cho đúng chuyện của tập (giữ khung hook)`); }
    if (!tap.goc?.id) loi.push('tập chưa gắn góc spy (tap.goc)');
    if (!tap.mo_ta_dang || tap.mo_ta_dang.length < 80) loi.push('mô tả đăng (mo_ta_dang) thiếu hoặc dưới 80 ký tự');
    // LUẬT PHÒNG NỘI DUNG (cty worker/cham-dang.mjs › doBaiDang) chấm ngay ở đây, cùng một lượt với lỗi câu: trước chỉ phòng chấm SAU khi đã dựng
    // → lỗi tiêu đề / mô tả lộ ra từng đợt ở các bước sau (gắn hook, nạp máy đăng), mỗi đợt một lượt sửa. Cùng hàm của phòng, không chép luật.
    const { tuMayTrong } = await nhapCty('worker/cham-dang.mjs'), { CHU_VIET, khuonTrung } = await import('../../src/lib/xuong-video/hook-qc.mjs');
    const td = String(tap.tieu_de || ''), mt = String(tap.mo_ta_dang || '');
    for (const [ten, chu] of [['tiêu đề: ', td], ['mô tả đăng: ', mt]]) {
      const tm = tuMayTrong(chu.toLowerCase()); if (tm.length) loi.push(`${ten}từ máy (Phòng Nội dung chặn): ${tm.join(', ')} — viết lại không dùng cụm đó`);
      if (nn !== 'vi' && CHU_VIET.test(chu)) loi.push(`${ten}có chữ tiếng Việt — viết bằng ngôn ngữ của tập`);
      const g = (chu.match(/[—–]/g) || []).length; if (g) loi.push(`${ten}${g} gạch ngang dài (— –) — Phòng Nội dung chặn, dùng dấu phẩy / hai chấm`); }
    if (td && td.length < 25) loi.push(`tiêu đề: quá ngắn (${td.length} ký tự, cần ≥ 25)`);
    // cùng khung với tiêu đề đã có của máy (phòng chặn "tên theo form") — danh sách tên khác lấy từ goc-hook.json bước gắn hook / chọn đề đã tải về
    try { const khac = JSON.parse(readFileSync(join(RA, 'goc-hook.json'), 'utf8')).tieu_de_khac ?? [];
      const k = td && khuonTrung(td, khac.filter((x) => x !== td)); if (k) loi.push(`tiêu đề: cùng khung với tiêu đề đã có "${k}" — đổi cách nói, giữ khung hook QC`); } catch { /* chưa có goc-hook.json — phòng chấm sau */ } }
  for (const [k, c] of ds.entries()) if (c.canh.tranh?.commons && !c.canh.tranh.anh && !(await commons(c.canh.tranh.commons))) loi.push(`câu ${k + 1}: tranh Commons "${c.canh.tranh.commons}" không tồn tại — tên tệp có thật hoặc null (AI vẽ)`);
  if (!ds[0]?.canh?.mo || !ds[0]?.canh?.chu_to) loi.push('câu 1: thiếu hook (mo + chu_to)');
  if (!ds.at(-1)?.canh?.ket) loi.push('câu cuối: thiếu thẻ kết ket');
  const cuoi = coMoc ? (KENH.cau_cuoi[nn] ?? KENH.cau_cuoi.en) : null;
  if (cuoi && !phang(ds.at(-1)?.chu || '').includes(phang(cuoi).replace(/[.!]$/, '').split(' ').slice(-2).join(' '))) loi.push(`câu cuối: phải kết bằng câu móc "${cuoi}"`);
  for (const t of tap.tai_san_moi || []) { if (kho[t.id]) continue;
    if (t.loai === 'co') { if (!t.commons) loi.push(`cờ mới "${t.id}" thiếu tên tệp Commons`); else if (!(await commons(t.commons))) { const g = await timCommons(t.commons); loi.push(`cờ mới "${t.id}": tệp Commons "${t.commons}" không tồn tại${g.length ? ` — tệp CÓ THẬT gần nhất (chọn cái đúng thời, hoặc bỏ cờ): ${g.map((x) => `"${x}"`).join(', ')}` : ' — bỏ cờ này'}`); } }
    else if (!t.mo_ta_en?.trim()) loi.push(`tài sản mới "${t.id}" thiếu mo_ta_en`);
    if (t.loai === 'nhan_vat' && !t.que) loi.push(`nhân vật mới "${t.id}" thiếu que (phe / quê) — máy cần để đặt người về đúng phía bản đồ`);
    if (t.que) { const e = kiemDich(t.que); if (e) loi.push(`tài sản mới "${t.id}": quê ${e}`); } }
  return [...new Set(loi)];   // một lỗi một dòng: cùng câu báo 3 lần (mỗi lần thành phố xuất hiện) chỉ làm dài đầu vào máy vá
}

// TIẾN ĐỘ TRỰC TIẾP (anh 02/11/2026: "nhìn được realtime quá trình sx ở Tài sản"): mỗi bước ghi dấu của tập vào xv_may.nguon.dang_lam_ds[<tập>] (box3.mjs › dauDangLam)
// → mos2 › tab Kênh nội dung hiện "▶ Đang sản xuất" (tự làm mới 15 giây). Xong thì gỡ; hỏng thì giữ lại kèm loi để bảng hiện đỏ (chay-kenh gỡ ở lượt sau).
const BUOC = ['gắn hook', 'viết kịch bản', 'kho + ảnh thật', 'Ngọc soi hình', 'dựng (giọng + hình)', 'đẩy Studio', 'thumbnail', 'nạp máy đăng'];
let buocNay = null;
const sqlQ = (x) => `'${String(x).replace(/'/g, "''")}'`;
const ghiDangLam = (patch) => { if (!KENH.may) return; try { dauDangLam(KENH.may, id, patch); } catch { /* tiến độ là phụ, không làm hỏng lượt */ } };
// tên tập cho bảng (anh 03/11/2026: "phải hiện tên tập đang làm"): tiêu đề, chưa có thì chủ đề — đọc lại tệp tập mỗi bước (bước viết mới sinh ra tên)
const tenTap = () => { try { const t = JSON.parse(readFileSync(tepTap, 'utf8')); return t.tieu_de || t.chu_de || null; } catch { return null; } };
const buoc = (ten) => { buocNay = ten; ghiDangLam({ id, ten: tenTap(), buoc: ten, so: BUOC.indexOf(ten) + 1, tong: BUOC.length, buoc_luc: new Date().toISOString(), loi: null, chi_tiet: null }); };
/** chi tiết TRONG bước (anh 03/11/2026: "suốt từ nãy vẫn ở đây" — bước viết 5–15 phút không nhích gì trên bảng): lượt viết k/4, số lỗi kiểm, ảnh k/n… */
const chiTiet = (chu) => ghiDangLam({ ten: tenTap(), chi_tiet: chu, chi_tiet_luc: new Date().toISOString() });
process.on('exit', (ma) => { if (!KENH.may || !buocNay) return;
  try { dauDangLam(KENH.may, id, ma ? { loi: `hỏng ở bước ${buocNay} (mã ${ma})` } : null, { chiKhiCo: true }); } catch { /* bỏ qua */ } });

// ---------- 0. GẮN HOOK cho tập đã có (--gan-hook): kênh có máy đăng mà tập chưa có góc / hook spy → máy viết chọn hook + tiêu đề + mô tả đăng, lời đọc giữ nguyên ----------
if (co('gan-hook') && KENH.may && existsSync(tepTap)) {
  buoc('gắn hook');
  const t0 = JSON.parse(readFileSync(tepTap, 'utf8'));
  // hook cũ chỉ giữ khi chữ đăng qua được luật phòng chấm (từ máy / tiếng Việt) — 02/11/2026 Alaska giữ "Unlock the…" + mô tả tiếng Việt rồi bị SỬA LẠI lần hai
  const { tuMayTrong } = await nhapCty('worker/cham-dang.mjs'), chuCu = `${t0.tieu_de ?? ''}\n${t0.mo_ta_dang ?? ''}`;
  const hongCu = tuMayTrong(chuCu).length || (t0.ngon_ngu ?? 'en') !== 'vi' && /[ăâđêôơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]/i.test(chuCu)
    || (t0.hook?.goc && loiHook([t0.tieu_de ?? ''], t0.hook.goc).length)   // tiêu đề sửa quá xa hook gốc (cùng luật phòng chấm)
    || co('doi-hook');   // Phòng Nội dung vừa chặn chính hook này (chay-kenh: SỬA LẠI chỉ vì hook) → bỏ hook cũ, chọn hook khác trong kho (hook đang nằm ở bài chờ không được chọn lại)
  if (t0.hook?.goc && !hongCu) console.log(`tập đã có hook "${t0.hook.goc}" — bỏ qua gắn hook`);
  else { const tmp = `/tmp/gan-hook-${id}`; sshS([`mkdir -p ${tmp}`]);
    const f = join(RA, 'goc-hook.json'); writeFileSync(f, box(`scripts/may-dung.mts --may ${KENH.may} --goc-hook`).split('\n').pop()); len(f, `${tmp}/goc-hook.json`); len(tepTap, `${tmp}/tap.json`);
    console.log(box(`scripts/lich-su/viet-tap.mts ${tmp}/gan.json --id ${id} --nn ${nn} --kenh ${kenhId}${mauArg} --chi-hook --goc-hook ${tmp}/goc-hook.json --cu ${tmp}/tap.json`).split('\n').pop());
    ve(`${tmp}/gan.json`, join(RA, 'gan-hook.json')); sshS([`rm -rf ${tmp}`]);
    Object.assign(t0, JSON.parse(readFileSync(join(RA, 'gan-hook.json'), 'utf8'))); writeFileSync(tepTap, JSON.stringify(t0, null, 1) + '\n'); }
}

// ---------- 1. VIẾT ----------
// --sua-canh: giọng đã đọc — máy viết chỉ sửa cảnh; lời đọc + sự thật khoá cứng (máy chép đè lại bản cũ sau mỗi lượt), không tốn tiền giọng lại
const suaCanh = co('sua-canh') && existsSync(tepTap), loiCu = suaCanh ? JSON.parse(readFileSync(tepTap, 'utf8')).cau.map((c) => ({ chu: c.chu, su_that: c.su_that })) : null;
const khoaLoi = () => { if (!loiCu) return; const t = JSON.parse(readFileSync(tepTap, 'utf8'));
  if (t.cau.length !== loiCu.length) { console.log(`⚠ máy viết đổi số câu ${loiCu.length} → ${t.cau.length} — bỏ bản này`); return false; }
  t.cau.forEach((c, i) => Object.assign(c, loiCu[i])); writeFileSync(tepTap, JSON.stringify(t, null, 1) + '\n'); return true; };
const sua = (co('sua') || suaCanh) && existsSync(tepTap) && existsSync(join(RA, 'nguon.txt'));   // --sua: không viết lại từ đầu, đưa lỗi của bản đang có cho máy viết sửa
if (!existsSync(tepTap) || co('viet-lai') || sua) {
  buoc('viết kịch bản');
  const tmp = `/tmp/lich-su-${id}`; sshS([`mkdir -p ${tmp}`]); len(tepKho, `${tmp}/kho.json`);
  // GÓC + HOOK SPY: kênh có máy Studio (kenh.json may) mà chưa có chủ đề → lấy góc dùng ít nhất + hook QC của máy, máy viết tự chọn chuyện hợp góc
  let ghArg = '';
  // kênh có máy đăng mà tập chưa có hook spy (bản rỗng / hỏng giữa chừng) → chọn LẠI đề + góc + hook theo góc, không giữ chủ đề cũ
  // (02/11/2026: --viet-lai giữ chủ đề cũ, không có hook → 4 lượt viết đều bị kiểm chặn "chưa gắn hook")
  const boDeCu = KENH.may && !arg('chu-de') && !(existsSync(tepTap) && JSON.parse(readFileSync(tepTap, 'utf8')).hook?.goc);
  if ((!chuDe || boDeCu) && KENH.may) { const f = join(RA, 'goc-hook.json'); writeFileSync(f, box(`scripts/may-dung.mts --may ${KENH.may} --goc-hook`).split('\n').pop()); len(f, `${tmp}/goc-hook.json`); ghArg = ` --goc-hook ${tmp}/goc-hook.json`;
    // ĐÃ LÀM của máy chỉ có tập đã nạp; tập làm dở / đã BỎ (3 lần kẹt) nằm ở tệp tập cục bộ → thêm vào danh sách tránh, kẻo máy chọn lại đúng đề vừa kẹt (05/11/2026)
    const g = JSON.parse(readFileSync(f, 'utf8')), cucBo_ = readdirSync(join(DIR, 'tap')).filter((x) => x.endsWith('.json')).map((x) => { try { return JSON.parse(readFileSync(join(DIR, 'tap', x), 'utf8')); } catch { return null; } })
      .filter((t) => t && (t.kenh ?? 'saga') === kenhId && t.chu_de).map((t) => `${t.chu_de}${t.tu_dong?.bo ? ' (đã thử, kẹt — tránh hẳn)' : ''}`);
    g.da_lam = [...new Set([...(g.da_lam ?? []), ...cucBo_])]; writeFileSync(f, JSON.stringify(g)); len(f, `${tmp}/goc-hook.json`);
    console.log(`góc spy #${g.goc.id} ${g.goc.ten} · ${g.hooks.length} hook QC · tránh ${g.da_lam.length} đề đã làm / đã thử`); }
  if (!chuDe && !ghArg) { console.error('chưa có tập — cần --chu-de (hoặc kênh có máy Studio để chọn đề theo góc)'); process.exit(2); }
  let loi = sua ? await kiem(await tuSua(JSON.parse(readFileSync(tepTap, 'utf8'))), readFileSync(join(RA, 'nguon.txt'), 'utf8')) : [];
  // VÒNG VIẾT (05/11/2026, anh: "sao sx không tự động hoàn toàn được"): viết lại CẢ BẢN kèm danh sách lỗi sửa lỗi cũ rồi đẻ lỗi mới ở câu khác → 4 lượt không khép.
  // Nay: lỗi còn lại toàn CỤC BỘ (câu N / tài sản mới / tiêu đề / mô tả) → viet-tap --chi-sua chỉ vá đúng các câu đó, phần còn lại khoá cứng, lỗi chỉ giảm;
  // chỉ lỗi toàn bản (số câu, tỉ lệ không nguồn, < 2 nhân vật, chưa gắn hook) mới viết lại cả bản (tối đa 4 lần). Tổng tối đa 8 lượt.
  const cucBo = (x) => /^câu (\d+|cuối)/.test(x) || /^(cờ mới|tài sản mới|nhân vật mới) "/.test(x) || /^tiêu đề: /.test(x) || /^mô tả đăng/.test(x);
  const TONG_LUOT = 8; let vietCa = 0;
  for (let lan = 1; lan <= TONG_LUOT && !(sua && !loi.length && lan === 1); lan++) {
    chiTiet(`lượt viết ${lan}/${TONG_LUOT}${loi.length ? ` · lượt trước ${loi.length} lỗi kiểm` : ''} · đang gọi máy viết`);
    // DÀI QUÁ KHUÔN → rút gọn riêng các câu dài (viet-tap --chi-rut), không bắt máy viết chép lại cả bản (nó trả y nguyên); rồi kiểm lại, còn lỗi khác mới viết lại
    if (loi.some((x) => /PHẢI BỎ ÍT NHẤT/.test(x))) {
      const dich = tranTuHieu(JSON.parse(readFileSync(tepTap, 'utf8'))) - 10; len(tepTap, `${tmp}/tap.json`);   // đích rút = trần từ hiệu lực (khớp trần giây), không chỉ trần khuôn
      try { console.log(await boxMang(`scripts/lich-su/viet-tap.mts ${tmp}/rut.json --id ${id} --nn ${nn} --kenh ${kenhId}${mauArg} --cu ${tmp}/tap.json --chi-rut ${dich}`)); ve(`${tmp}/rut.json`, tepTap); }
      catch (e) { console.log(`⚠ rút gọn chưa đạt đích: ${String(e.stderr || e.message).trim().split('\n').slice(-2).join(' · ').slice(0, 300)}`);
        // viet-tap.mts ghi rut.json (bản đã rút một phần, luôn NGẮN HƠN bản cũ) rồi mới thoát mã 1 — giữ bản ngắn hơn đó làm nền cho lượt viết lại, đừng vứt về bản 695 từ
        try { ve(`${tmp}/rut.json`, tepTap); console.log('  → giữ bản đã rút một phần để lượt viết lại cắt tiếp từ nền ngắn hơn'); } catch { /* chưa kịp ghi bản rút — giữ bản cũ */ } }
      loi = await kiem(await tuSua(JSON.parse(readFileSync(tepTap, 'utf8'))), readFileSync(join(RA, 'nguon.txt'), 'utf8'));
      console.log(loi.length ? `✗ sau rút gọn: ${loi.length} lỗi\n  ${loi.join('\n  ')}` : '✓ sau rút gọn: kiểm sạch');
      if (!loi.length) break;
      // MỘT LƯỢT SỬA HẾT (anh 05/12/2026: "sao ko review 1 lượt mọi lỗi rồi sửa 1 lượt luôn"): lỗi còn lại toàn cục bộ → vá câu NGAY trong lượt này,
      // không đốt thêm một lượt chỉ để tới nhánh vá. Còn lỗi toàn bản → lượt kế (KHÔNG viết lại cả bản: 05/12 401 từ + 1 lỗi câu → viết lại → 289 từ + 2 lỗi mới)
      if (!loi.every(cucBo)) continue;
    }
    // HỤT ĐỘ DÀI → chèn câu mới (viet-tap --chi-them), không bắt viết lại cả bản (YNT 05/12/2026: 3 lượt viết lại đều ra 24 câu / ~251 từ, khuôn 28–36 / 340–400)
    if (loi.some((x) => /thêm ít nhất \d+ từ/.test(x)) || (existsSync(tepTap) && JSON.parse(readFileSync(tepTap, 'utf8')).cau.length < KENH.cau[0])) {   // lượt 1 máy viết hỏng chưa ghi tệp tập → không đọc (ENOENT làm chết cả tập 20261205 hai lần)
      const [t0, t1c] = KENH.tu[nn] ?? KENH.tu.en, tran = Math.min(t1c, tranTuHieu(JSON.parse(readFileSync(tepTap, 'utf8'))) - 10), dich = Math.min(t0 + 15, tran - 5); len(tepTap, `${tmp}/tap.json`);   // đích + trần theo trần GIÂY, không chỉ khuôn từ
      try { console.log(await boxMang(`scripts/lich-su/viet-tap.mts ${tmp}/themc.json --id ${id} --nn ${nn} --kenh ${kenhId}${mauArg}${plMa ? ` --playlist ${q(plMa)}` : ''} --kho ${tmp}/kho.json --cu ${tmp}/tap.json ${nguonTuaF() ? ` --nguon ${q(nguonTuaF())}` : ''} --chi-them ${dich} --tran ${tran}`)); ve(`${tmp}/themc.json`, tepTap); }
      catch (e) { console.log(`⚠ thêm câu chưa đạt đích: ${String(e.stderr || e.message).trim().split('\n').slice(-2).join(' · ').slice(0, 300)}`);
        try { ve(`${tmp}/themc.json`, tepTap); console.log('  → giữ bản đã thêm một phần (luôn dài hơn bản cũ)'); } catch { /* chưa kịp ghi — giữ bản cũ */ } }
      loi = await kiem(await tuSua(JSON.parse(readFileSync(tepTap, 'utf8'))), readFileSync(join(RA, 'nguon.txt'), 'utf8'));
      console.log(loi.length ? `✗ sau thêm câu: ${loi.length} lỗi\n  ${loi.join('\n  ')}` : '✓ sau thêm câu: kiểm sạch');
      if (!loi.length) break;
      // MỘT LƯỢT SỬA HẾT (anh 05/12/2026: "sao ko review 1 lượt mọi lỗi rồi sửa 1 lượt luôn"): lỗi còn lại toàn cục bộ → vá câu NGAY trong lượt này,
      // không đốt thêm một lượt chỉ để tới nhánh vá. Còn lỗi toàn bản → lượt kế (KHÔNG viết lại cả bản: 05/12 401 từ + 1 lỗi câu → viết lại → 289 từ + 2 lỗi mới)
      if (!loi.every(cucBo)) continue;
    }
    const them = loi.length ? ` --loi ${tmp}/loi.txt --cu ${tmp}/tap.json` : '';
    if (loi.length) { writeFileSync(join(RA, 'loi.txt'), loi.map((x) => `- ${x}`).join('\n')); len(join(RA, 'loi.txt'), `${tmp}/loi.txt`); len(tepTap, `${tmp}/tap.json`); }
    // CHỈ VÁ CÂU LỖI: mọi lỗi còn lại đều cục bộ → máy viết chỉ nhận các câu đó (viet-tap --chi-sua); vá hỏng thì rơi xuống viết lại cả bản
    if (loi.length && loi.every(cucBo)) {
      let vaXong = false;
      try { console.log(await boxMang(`scripts/lich-su/viet-tap.mts ${tmp}/sua.json --id ${id} --nn ${nn} --kenh ${kenhId}${mauArg}${plMa ? ` --playlist ${q(plMa)}` : ''} --kho ${tmp}/kho.json --cu ${tmp}/tap.json ${nguonTuaF() ? ` --nguon ${q(nguonTuaF())}` : ''} --chi-sua ${tmp}/loi.txt`)); ve(`${tmp}/sua.json`, tepTap); vaXong = true; }
      catch (e) { console.log(`✗ lượt ${lan} vá câu lỗi hỏng — ${String(e.stderr || e.message).trim().split('\n').slice(-2).join(' · ').slice(0, 300)} → viết lại cả bản`); }
      if (vaXong) { loi = await kiem(await tuSua(JSON.parse(readFileSync(tepTap, 'utf8'))), readFileSync(join(RA, 'nguon.txt'), 'utf8'));
        console.log(loi.length ? `✗ lượt ${lan} (vá câu): còn ${loi.length} lỗi\n  ${loi.join('\n  ')}` : `✓ lượt ${lan} (vá câu): kiểm sạch`);
        chiTiet(loi.length ? `lượt viết ${lan}/${TONG_LUOT} · vá câu lỗi · còn ${loi.length} lỗi` : `lượt viết ${lan}/${TONG_LUOT} · kiểm sạch`);
        if (!loi.length) break; continue; }
    }
    if (++vietCa > 4) { console.log('✗ đã viết lại cả bản 4 lần — dừng'); break; }
    try { console.log(await boxMang(`scripts/lich-su/viet-tap.mts ${tmp}/tap.json${chuDe && !boDeCu ? ` --chu-de ${q(chuDe)}` : ''}${ghArg} --nn ${nn} --id ${id} --kenh ${kenhId}${mauArg}${plMa ? ` --playlist ${q(plMa)}` : ''}${suaCanh ? ' --chi-canh' : ''} --kho ${tmp}/kho.json${nguonTuaF() ? ` --nguon ${q(nguonTuaF())}` : ''}${them}`)); }
    catch (e) { console.log(`✗ lượt viết ${lan}: máy viết hỏng — ${String(e.stderr || e.message).trim().split('\n').slice(-3).join(' · ').slice(0, 400)}`); if (!existsSync(tepTap)) continue; loi = loi.length ? loi : ['(lượt trước hỏng, viết lại)']; continue; }
    const truoc = suaCanh ? readFileSync(tepTap, 'utf8') : null;
    ve(`${tmp}/tap.json`, tepTap); ve(`${tmp}/tap.json.nguon.txt`, join(RA, 'nguon.txt'));
    if (suaCanh && khoaLoi() === false) writeFileSync(tepTap, truoc);
    loi = await kiem(await tuSua(JSON.parse(readFileSync(tepTap, 'utf8'))), readFileSync(join(RA, 'nguon.txt'), 'utf8'));
    console.log(loi.length ? `✗ lượt viết ${lan}: ${loi.length} lỗi\n  ${loi.join('\n  ')}` : `✓ lượt viết ${lan}: kiểm sạch`);
    chiTiet(loi.length ? `lượt viết ${lan}/${TONG_LUOT} · ${loi.length} lỗi kiểm sự thật — ${loi.every(cucBo) ? 'vá câu lỗi' : 'viết lại'}` : `lượt viết ${lan}/${TONG_LUOT} · kiểm sạch`);
    if (!loi.length) break;
  }
  sshS([`rm -rf ${tmp}`]);
  // Cổng AI chết cả vòng (fetch failed mọi lượt) → KHÔNG có bản nào được ghi: loi vẫn [] nên guard loi.length bỏ sót,
  // trước đây rơi xuống bước KHO và crash ENOENT ở readFileSync(tepTap) (26/11/2026). Chặn cả lớp: không có tệp tập thì dừng sạch mã 4.
  if (!existsSync(tepTap)) { console.error(`✗ máy viết ${TONG_LUOT} lượt không ra được bản nào (cổng AI lỗi mạng?) — dừng, không tốn tiền giọng / ảnh`); process.exit(4); }
  if (loi.length) { console.error(`✗ máy viết ${TONG_LUOT} lượt vẫn lỗi — dừng, không tốn tiền giọng / ảnh`); process.exit(4); }
} else { const loi = existsSync(join(RA, 'nguon.txt')) ? await kiem(await tuSua(JSON.parse(readFileSync(tepTap, 'utf8'))), readFileSync(join(RA, 'nguon.txt'), 'utf8')) : [];
  // --chi-day chỉ đẩy lại bản đã dựng lên Studio (không viết, không tốn tiền) → lỗi kiểm chỉ cảnh báo; máy đăng vẫn do Phòng Nội dung chặn
  if (loi.length) { console.error(`${co('chi-day') ? '⚠' : '✗'} tập có lỗi:\n  ${loi.join('\n  ')}`); if (!co('chi-day')) process.exit(4); } }
if (co('chi-viet')) process.exit(0);

// ---------- 3. KHO + TRANH ----------
buoc('kho + ảnh thật');
const tap = JSON.parse(readFileSync(tepTap, 'utf8'));
if (plMa) tap.playlist = plMa;   // ghi lại cùng tệp tập ở cuối bước 3
// MẪU + Ý TƯỞNG của tập theo SỔ KÊNH (so-kenh.json khoá = mã máy); --demo = tập làm DEMO cho anh duyệt (không lên máy đăng)
// ý tưởng: khớp chủ đề trong hàng chờ của playlist; không có thì mẫu vô hạn (tu_sinh — đề máy chọn theo góc spy) lấy mã ý tưởng = mã tập
{ const so = SO_KENH, m = (so?.mau ?? []).find((x) => x.ma === mauMa); if (mauMa && (arg('mau') || !tap.mau)) tap.mau = mauMa;   // --mau đổi mẫu tập đã có (vd áp Full Story 2.0 cho tập chờ đăng)
  if (co('demo')) tap.demo = true;
  if (m && !tap.y_tuong) { const h = (so.hang_cho ?? []).find((x) => (x.playlist ?? x.mau) === plMa && x.chu_de && tap.chu_de && x.chu_de.toLowerCase() === tap.chu_de.toLowerCase());
    tap.y_tuong = h?.ma ?? (m.tu_sinh && new RegExp(m.tu_sinh).test(id) ? id : null); } }
let tien = 0;
const dungToi = new Set(tap.cau.flatMap((c) => [...(c.canh.nguoi || []), ...(c.canh.xe || []), ...(c.canh.co || [])].map((m) => m.anh).concat(c.canh.tranh?.ref || [])));
// SONG SONG (03/11/2026, anh: "chạy song song"): mỗi món kho độc lập (vẽ ckey → tách nền → đẩy Studio) — 3 món cùng lúc; ghi kho.json đọc-sửa-ghi liền một nhịp (không await giữa) nên không giẫm nhau
await songSong((tap.tai_san_moi || []).filter((t) => !docKho().tai_san[t.id] && dungToi.has(t.id)), 3, async (t) => {   // món khai mà không cảnh nào dùng (cờ máy đã gỡ) → không tốn tiền sinh
  const tam = join(KHO, 'kho', t.id), png = join(tam, 'png'); mkdirSync(png, { recursive: true });
  let nguonGhi = t.loai === 'co' ? null : `AI vẽ (ckey Nano Banana 2) + tách nền Vision, ${new Date().toLocaleDateString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })}`;
  if (t.loai === 'co') { const c = await commons(t.commons); writeFileSync(join(png, 'goc.png'), Buffer.from(await (await tai(c.thumb)).arrayBuffer())); nguonGhi = c.trang; }
  else {
    const dang = t.loai === 'nhan_vat' ? docKho().dang_chuan.join(',') : 'goc', bt = `/tmp/kho-${t.id}`;
    const out = await boxA(`scripts/lich-su/kho-sinh.mts ${bt} ${q(`mota:${t.loai}:${t.mo_ta_en}`)} ${dang}`); console.log(out); tien += Number(out.match(/~(\d+)₫/)?.[1] ?? 0);
    await veA(`${bt}/.`, tam); await sshA(`rm -rf ${bt}`);
    const tachNen = async (f, o) => {
      try { return (await chay('swift', [join(DIR, 'nen-trong.swift'), f, o])).trim(); }
      catch (e) {
        // box3 không có Vision/Swift của macOS: bỏ nền trắng bằng ffmpeg, giữ được PNG alpha để dựng tiếp.
        execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', f, '-vf', 'format=rgba,colorkey=white:0.08:0.0', o]);
        return `✓ ${o} (ffmpeg)`;
      }
    };
    await Promise.all(readdirSync(tam).filter((x) => x.endsWith('.jpg')).map(async (f) => console.log(await tachNen(join(tam, f), join(png, f.replace(/\.jpg$/, '.png'))))));
  }
  const bt = `/tmp/kho-day-${t.id}`; await sshA(`rm -rf ${bt} && mkdir -p ${bt}`); await lenA(readdirSync(png).map((f) => join(png, f)), `${bt}/`);
  const kq = JSON.parse((await boxA(`scripts/lich-su/kho-day.mts ${bt} ${t.id} ${t.loai} ${q(t.ten)} ${q(t.mo_ta_en || t.ten)} ${t.tu} ${t.den}`)).split('\n').pop()); await sshA(`rm -rf ${bt}`);
  const k = docKho(); k.tai_san[t.id] = { loai: t.loai, ten: t.ten, tu: t.tu, den: t.den, ghi: t.mo_ta_en || '', nguon: nguonGhi, studio_thanh_phan: kq.thanh_phan, dang: kq.dang, ...(t.que ? { que: t.que } : {}), tap_dau: id };
  writeFileSync(tepKho, JSON.stringify(k, null, 1) + '\n'); console.log(`✓ kho + ${t.id} (${t.loai}) · Studio thành phần #${kq.thanh_phan}`);
});
const khoNay = docKho().tai_san;
// ẢNH LỊCH SỬ THẬT BẮT BUỘC cho kênh có máy đăng (Phòng Nội dung chặn bài không ảnh thật — 02/11/2026 tập Hatshepsut SỬA LẠI vì cả 3 tranh là AI vẽ dù
// prompt dặn ưu tiên Commons): tranh chưa có tệp Commons → máy tự tìm theo tên nhân vật trong tranh rồi theo cụm danh từ riêng nhiều chữ của mô tả
// ("Deir el-Bahari"), chỉ nhận ảnh chụp / tranh (jpg / png, bỏ bản đồ / sơ đồ / logo). Tìm một lần mỗi tranh (tim_that) — không thấy thì giữ tranh AI.
// ĐÚNG THỜI (02/11/2026, Alaska: tìm "russian soldier" cho cảnh 1867 ra ảnh xe quân sự Iveco hiện đại): tìm kèm năm cảnh trước, rồi đọc ngày gốc của ảnh
// (extmetadata DateTimeOriginal / DateTime, thiếu thì năm trong tên tệp) — ảnh muộn hơn năm cảnh quá 20 năm là ảnh thời khác, bỏ.
// ngày gốc của ảnh (DateTimeOriginal) THẮNG năm trong tên tệp (Alaska: "William Seward (1867) and COVID-19…" là ảnh chụp tòa Capitol năm 2020)
const namAnh = (ten, md) => { const y = (t) => [...String(t ?? '').matchAll(/\b(1[0-9]{3}|20[0-9]{2})\b/g)].map((m) => Number(m[1]));
  // CHỈ DateTimeOriginal (năm của ảnh); DateTime là lúc tệp được tải lên Commons (2014, 2019…) — tính vào là ảnh nào cũng thành ảnh mới
  const g = y(md?.DateTimeOriginal?.value); if (g.length) return Math.min(...g); const t = y(ten); return t.length ? Math.min(...t) : null; };
// NGỌC XÉT TỪNG ẢNH (kênh tự động bước 2): ứng viên qua lọc tên + năm còn phải được Ngọc nhìn và xác nhận đúng người / vật / nơi / thời của cảnh
// (box3 xet-anh.mts → cham-dang › xetAnhCanh, sổ đệm theo ảnh + cảnh). Tối đa 3 ứng viên mỗi tranh; Ngọc không trả lời = không dùng ảnh đó.
// lượt xét còn lại tính RIÊNG mỗi tranh (dem.con) — các tranh tìm song song, không dùng chung một biến đếm
const ngocDuyetAnh = async (ten, moTa, nam, dem = { con: 1 }) => { if (dem.con-- <= 0) return false; const c = await commons(ten); if (!c?.thumb) return false;
  try { const o = JSON.parse((await boxA(`scripts/lich-su/xet-anh.mts ${q(c.thumb)} ${q(ten)} ${q(moTa ?? '')} ${nam ?? '-'}`)).split('\n').pop());
    if (o.dung !== true) console.log(`  · Ngọc loại ảnh ${ten}: ${o.ly_do}`); return o.dung === true; } catch { return false; } };
const timAnhThat = async (cum, nam = null, moTa = null) => { const dem = { con: 3 }; for (const q1 of nam > 0 ? cum.flatMap((q) => [`${q} ${nam}`, q]) : cum) {
    const r = await (await tai(`https://commons.wikimedia.org/w/api.php?${new URLSearchParams({ action: 'query', list: 'search', srnamespace: '6', srlimit: '10', srsearch: `${q1} filetype:bitmap`, format: 'json', formatversion: '2' })}`)).json();
    // ĐÚNG CHỦ THỂ (02/11/2026, Alaska: "Seward" ra thẻ bóng chày cầu thủ Ed Seward, "russian soldier 1867" ra tranh huy hiệu Romania): tên tệp phải chứa MỌI từ
    // chính của cụm tìm (≥ 3 chữ, bỏ năm / từ nối) — máy tìm của Commons trả cả kết quả chỉ khớp một từ
    const tuChinh = boDau(q1).toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length >= 3 && !/^\d+$/.test(w) && !['the', 'and', 'of', 'del', 'des', 'von'].includes(w));
    const ds = (r.query?.search ?? []).map((x) => x.title).filter((x) => /\.(jpe?g|png)$/i.test(x) && !/\b(map|karte|carte|mapa|diagram|logo|flag|coat of arms|chart)\b/i.test(x)
      && tuChinh.every((w) => boDau(x).toLowerCase().includes(w.replace(/s$/, ''))));
    if (!ds.length) continue;
    let hop = ds;
    if (nam > 0) { const ii = await (await tai(`https://commons.wikimedia.org/w/api.php?${new URLSearchParams({ action: 'query', titles: ds.join('|'), prop: 'imageinfo', iiprop: 'extmetadata', format: 'json', formatversion: '2' })}`)).json();
      const md = new Map((ii.query?.pages ?? []).map((p) => [p.title, p.imageinfo?.[0]?.extmetadata]));
      hop = ds.filter((x) => { const y = namAnh(x, md.get(x)); return y == null || y <= nam + 20; }); }
    for (const t of hop) { if (dem.con <= 0) return null; if (await ngocDuyetAnh(t, moTa, nam, dem)) return t; } } return null; };
const cumTranh = (tr) => [...new Set([...(tr.ref || []).map((r) => r.replace(/_/g, ' ')), ...((tr.mo_ta || '').match(/\b[A-Z][a-z]+(?:[ -](?:el|al|de|of|the|[A-Z][a-z]+))+/g) || [])])].slice(0, 5);
// SONG SONG: năm cảnh tính trước theo thứ tự câu, rồi 4 tranh tìm / xét cùng lúc
if (KENH.may) { let n0 = null; const viec = tap.cau.map((c) => { n0 = c.canh.nam ?? n0; return { c, namCanh: n0 }; }).filter((x) => x.c.canh.tranh);
  await songSong(viec, 4, async ({ c, namCanh }) => { const tr = c.canh.tranh;
  // MỌI ảnh Commons đang dùng (máy viết chọn, hoặc bộ tìm chọn trước khi có bước này) qua Ngọc một lần (tr.ngoc_ok = tệp đã duyệt); Ngọc loại → bỏ, bộ tìm dưới tìm ảnh khác
  if (tr.commons && tr.ngoc_ok !== tr.commons) {
    if (await ngocDuyetAnh(tr.commons, tr.mo_ta, namCanh)) tr.ngoc_ok = tr.commons; else { delete tr.commons; delete tr.commons_url; delete tr.anh; tr.tim_that = false; tr.tim_nam = namCanh; } }
  // ảnh máy TỰ TÌM trước khi có luật đúng thời (tim_that, chưa ghi tim_nam) → tìm lại theo năm; ảnh do máy viết chọn (không tim_that) giữ nguyên
  if (tr.tim_that && tr.commons && tr.tim_nam !== namCanh) { delete tr.commons; delete tr.commons_url; tr.tim_that = false; }
  if (tr.commons || tr.tim_that) return; tr.tim_that = true; tr.tim_nam = namCanh;
  const t = await timAnhThat(cumTranh(tr), namCanh, tr.mo_ta); if (t) { console.log(`✓ ảnh thật cho tranh "${(tr.mo_ta || '').slice(0, 50)}…": ${t} (Ngọc duyệt)`); tr.commons = t; tr.ngoc_ok = t; delete tr.anh; delete tr.lop; delete tr.lop_hop_tep; } }); }
// đã có ảnh chỉ khi TỆP còn thật (tệp ghi trong tập mà đã mất / hỏng thì tải lại — không tin dòng ghi)
// TỆP GẮN ĐÚNG ẢNH (02/11/2026, Alaska: đổi ảnh Commons mà tệp tên cố định "<tập>-<cảnh>-c.jpg" còn nằm đó → máy không tải ảnh mới, video + thumbnail vẫn
// là ảnh sai): tên tệp Commons mang dấu của chính tệp Commons; tệp ghi trong tập không khớp ảnh đang chọn (hoặc là tệp Commons mà tranh không còn Commons) thì bỏ.
const dauCommons = (t) => createHash('md5').update(String(t)).digest('hex').slice(0, 8);
await songSong([...tap.cau.entries()].filter(([, c]) => c.canh.tranh), 3, async ([k, c]) => { const tr = c.canh.tranh;
  if (tr.anh && /-c(-[0-9a-f]{8})?\.jpg$/.test(tr.anh) && (!tr.commons || !tr.anh.endsWith(`-c-${dauCommons(tr.commons)}.jpg`))) { delete tr.anh; delete tr.lop; delete tr.lop_hop_tep; }
  if (tr.anh && existsSync(join(KHO, tr.anh))) return;
  const ten = `tranh/${id}-${k + 1}${tr.commons ? `-c-${dauCommons(tr.commons)}` : ''}`, f = join(KHO, `${ten}.jpg`); mkdirSync(join(KHO, 'tranh'), { recursive: true });
  // ẢNH LỊCH SỬ THẬT trước (Wikimedia Commons, public domain — luật ảnh thật của Phòng Nội dung); không có tệp thì AI vẽ theo mo_ta
  // ẢNH TẢI VỀ PHẢI LÀ ẢNH THẬT (02/11/2026: xin bản 1600px của ảnh gốc nhỏ hơn → Commons trả trang HTML lỗi, máy dựng chết "cannot be decoded"):
  // thử 1600px rồi bản thu nhỏ API trả; nhận khi content-type là image; không bản nào được thì bỏ tệp Commons, tranh quay về AI vẽ
  if (!existsSync(f) && tr.commons) { const c = await commons(tr.commons);
    for (const u of c ? [c.thumb.replace(/\/\d+px-/, '/1600px-'), c.thumb] : []) { const r = await tai(u);
      if (r.ok && /^image\//.test(r.headers.get('content-type') || '')) { writeFileSync(f, Buffer.from(await r.arrayBuffer())); tr.commons_url = c.thumb; tr.commons_trang = c.trang; console.log(`✓ tranh ${k + 1}: Commons ${tr.commons}`); break; } }
    if (!existsSync(f)) { console.log(`⚠ tranh ${k + 1}: tải Commons ${tr.commons} không ra ảnh — AI vẽ`); delete tr.commons; } }
  if (!existsSync(f)) { const ref = (tr.ref || []).map((r) => khoNay[r]?.dang?.goc).filter(Boolean), bt = `/tmp/${id}-tranh-${k + 1}.jpg`;
    // tranh là PHỤ HOẠ: cổng ảnh hỏng / hết giờ thì thử lại một lần, vẫn hỏng thì bỏ tranh khỏi cảnh (bản đồ + nhân vật vẫn kể được) — không sập cả tập
    // (02/11/2026: tập Hatshepsut đã viết xong, sinh xong 4 nhân vật, chết ở TimeoutError của một tranh)
    for (let lan = 1; lan <= 2 && !existsSync(f); lan++) {
      try { const out = await boxA(`scripts/lich-su/tranh-sinh.mts ${bt} ${q(tr.mo_ta)} ${ref.map(q).join(' ')}`); console.log(out); tien += Number(out.match(/~(\d+)₫/)?.[1] ?? 0);
        await veA(bt, f); await sshA(`rm -f ${bt}`); }
      catch (e) { console.log(`⚠ tranh ${k + 1} lượt ${lan} hỏng: ${String(e.stderr || e.message).trim().split('\n').pop().slice(0, 160)}`); } }
    if (!existsSync(f)) { console.log(`⚠ bỏ tranh câu ${k + 1} (cổng ảnh không trả) — cảnh giữ bản đồ + nhân vật`); delete c.canh.tranh; return; } }
  const lopDir = join(KHO, `${ten}-lop`); await chay('swift', [join(DIR, '../shot-code/tach-lop.swift'), f, lopDir]).catch(() => {});
  const lop = existsSync(join(lopDir, 'lop.json')) ? JSON.parse(readFileSync(join(lopDir, 'lop.json'), 'utf8')) : [];
  tr.anh = `${ten}.jpg`; tr.lia ??= k % 2 ? 20 : -24;
  if (lop[0]) { copyFileSync(join(lopDir, 'lop-0.png'), join(KHO, `${ten}-lop.png`)); writeFileSync(join(KHO, `${ten}-lop.json`), JSON.stringify(lop[0])); tr.lop = `${ten}-lop.png`; tr.lop_hop_tep = `${ten}-lop.json`; } });
writeFileSync(tepTap, JSON.stringify(tap, null, 1) + '\n');
// ẢNH BÌA THẬT — LƯỚI CUỐI (03/11/2026, tập Constantinople: không tranh nào có ảnh Commons qua được lọc tên + năm + Ngọc → thumbnail hỏng, Phòng Nội dung chặn):
// lấy ẢNH CHÍNH của bài Wikipedia nguồn (pageimages — luôn là ảnh / tranh thật của chính chuyện), Ngọc xét với chủ đề tập, tải về → tap.anh_bia
// (nền thumbnail + ảnh thật của bài đăng). Đã có thì dùng lại.
// 03/11/2026 (Constantinople): ảnh chính của bài là ẢNH GHÉP 6 tranh → Ngọc chặn thumbnail "rối". Giờ xét MỌI ảnh của các bài nguồn (ảnh chính trước), bỏ ảnh ghép /
// bản đồ / cờ / logo / biểu tượng, Ngọc xét lần lượt (tối đa 6 lượt), giữ tối đa 3 ảnh đạt → tap.anh_bia (ảnh đầu) + tap.anh_bia_ds (thumb.mjs thử lần lượt).
// 04/11/2026 (tập săn phù thuỷ): tập có ĐÚNG MỘT tranh Commons (vua James VI) → thumbnail chỉ có một ứng viên, Ngọc chặn "lệch chuyện" là hết đường.
// Giờ tìm ảnh bìa khi tập có dưới 3 ảnh thật — thumb.mjs luôn có vài ảnh để thử.
const soAnhThat = tap.cau.filter((c) => c.canh.tranh?.commons && c.canh.tranh?.anh).length;
if (KENH.may && soAnhThat < 3 && !(tap.anh_bia_ds?.length && tap.anh_bia_ds.every((x) => existsSync(join(KHO, x.anh))))) {
  const BO = /collage|montage|mixcollage|\bmix\b|map|karte|carte|mapa|projection|territor|extent|expansion|borders|flag|coat.of.arms|logo|icon|symbol|seal|signature|locator|diagram|chart|\.svg$/i, ds = [], tim = [];
  for (const u of tap.nguon ?? []) {
    const tua = decodeURIComponent(u.split('/wiki/')[1] || '').replace(/_/g, ' '), lang = (u.match(/\/\/(\w+)\.wikipedia/) || [])[1] || 'en'; if (!tua) continue;
    const r = await (await tai(`https://${lang}.wikipedia.org/w/api.php?${new URLSearchParams({ action: 'query', prop: 'pageimages|images', piprop: 'name', imlimit: '40', titles: tua, redirects: '1', format: 'json', formatversion: '2' })}`)).json();
    const pg = r.query?.pages?.[0]; if (!pg) continue;
    for (const ten of [pg.pageimage ? `File:${pg.pageimage.replace(/_/g, ' ')}` : null, ...(pg.images ?? []).map((x) => x.title)])
      if (ten && /\.(jpe?g|png)$/i.test(ten) && !BO.test(ten) && !tim.some((x) => x.ten === ten)) tim.push({ ten, tua });
  }
  // XẾP THEO ĐỘ GẦN CHUYỆN (Wikipedia trả ảnh theo vần A–Z → Ngọc xét Arabia 1914, Karl XII… trước): tên tệp trùng chữ với chủ đề + tiêu đề + tên bài lên trước, ảnh chính bài +1
  const tuChuyen = new Set(boDau(`${tap.chu_de ?? ''} ${tap.tieu_de ?? ''} ${(tap.nguon ?? []).map((u) => decodeURIComponent(u.split('/wiki/')[1] || '')).join(' ')}`).toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length >= 4 && !['with', 'from', 'after', 'that', 'this', 'what', 'when', 'were', 'their', 'empire', 'years', 'history'].includes(w)));
  const diem = (x, i) => boDau(x.ten).toLowerCase().split(/[^a-z0-9]+/).filter((w) => tuChuyen.has(w)).length + (i === 0 ? 1 : 0);
  tim.splice(0, tim.length, ...tim.map((x, i) => ({ ...x, d: diem(x, i) })).sort((a1, b1) => b1.d - a1.d));
  const moTaBia = (tua) => `THUMBNAIL background for a history video. STORY: ${tap.chu_de ?? ''} (Wikipedia: ${tua}). Fine: a period painting, engraving or old photo${KENH.anh_hien_dai ? ' — OR a modern photo of the place itself as it looks today (this series is about places whose odd history is still visible now)' : ''} of a main person, place, army, ship or event of this story WITH ONE CLEAR SUBJECT that is still recognisable when shrunk to 160 px (a portrait is ideal). Not fine: ${KENH.anh_hien_dai ? '' : 'a modern photo, '}a map, an unrelated person, a collage of several pictures, a faded crowd scene, a document.`;
  // CHÂN DUNG NHÂN VẬT CHÍNH LÊN ĐẦU (03/11/2026: ảnh bài nguồn toàn ảnh ghép / cảnh đông người → thumbnail không có chủ thể): ảnh chính bài Wikipedia của từng
  // nhân vật có tên trong tập (kho nhân vật › ten) — gần như luôn là chân dung, một chủ thể rõ
  // tra theo MÃ kho (tiếng Anh: mehmed_ii → "Mehmed II") — tên kho là tiếng Việt; bỏ vai chung (lính, đám đông, thành viên…)
  const tenAnh = (ma) => ma.split('_').map((w) => (/^(i|ii|iii|iv|v|vi|vii|viii|ix|x|xi|xii)$/.test(w) ? w.toUpperCase() : w[0].toUpperCase() + w.slice(1))).join(' ');
  const nguoi = [...new Set(tap.cau.flatMap((c) => (c.canh.nguoi ?? []).map((n) => n.anh)).filter((ma) => khoNay[ma]?.loai === 'nhan_vat' && !/soldier|member|guard|crowd|people|army|citizen|worker|sailor|_tactical|peasant|merchant/.test(ma)))].slice(0, 4);
  for (const ma of nguoi.reverse()) {
    const r = await (await tai(`https://en.wikipedia.org/w/api.php?${new URLSearchParams({ action: 'query', generator: 'search', gsrsearch: tenAnh(ma), gsrlimit: '1', prop: 'pageimages', piprop: 'name', format: 'json', formatversion: '2' })}`)).json();
    const pg = r.query?.pages?.[0], pi = pg?.pageimage; if (pi && /\.(jpe?g|png)$/i.test(pi) && !BO.test(pi)) tim.unshift({ ten: `File:${pi.replace(/_/g, ' ')}`, tua: pg.title, d: 99 });
  }
  const daXet = new Set();   // chân dung nhân vật + ảnh chính bài có thể là CÙNG một tệp (03/11/2026: "Ba trieu cuoi voi" vào ảnh bìa 2 lần)
  const xetDs = tim.filter((x) => !daXet.has(x.ten) && daXet.add(x.ten)).slice(0, 10);
  // SONG SONG: Ngọc xét từng loạt 3 ảnh cùng lúc, giữ thứ tự độ gần chuyện; đủ 3 ảnh đạt thì thôi
  for (let i = 0; i < xetDs.length && ds.length < 3; i += 3) {
    const dat = await Promise.all(xetDs.slice(i, i + 3).map(async (x) => ((await ngocDuyetAnh(x.ten, moTaBia(x.tua), null)) ? x : null)));
    for (const x of dat) { if (!x || ds.length >= 3) continue; const { ten: tep, tua } = x;
      const c = await commons(tep); if (!c?.thumb) continue;
      const f = join(KHO, 'tranh', `${id}-bia-${dauCommons(tep)}.jpg`);
      if (!existsSync(f)) for (const uu of [c.thumb.replace(/\/\d+px-/, '/1600px-'), c.thumb]) { const rr = await tai(uu); if (rr.ok && /^image\//.test(rr.headers.get('content-type') || '')) { writeFileSync(f, Buffer.from(await rr.arrayBuffer())); break; } }
      if (!existsSync(f)) continue;
      ds.push({ commons: tep, commons_url: c.thumb, commons_trang: c.trang, anh: `tranh/${id}-bia-${dauCommons(tep)}.jpg`, tu: tua });
      console.log(`✓ ảnh bìa thật ${ds.length}: ${tep} (bài "${tua}", Ngọc duyệt)`); }
  }
  if (ds.length) { tap.anh_bia = ds[0]; tap.anh_bia_ds = ds; }
}
if (KENH.may && !tap.cau.some((c) => c.canh.tranh?.commons) && !tap.anh_bia) console.log('⚠ tập không có ảnh lịch sử thật nào — Phòng Nội dung sẽ chặn (nen_url trống)');
writeFileSync(tepTap, JSON.stringify(tap, null, 1) + '\n');
if (tien) console.log(`tiền kho + tranh lượt này ~${tien}₫`);

// ---------- 4. DỰNG ----------
// 4a. NGỌC SOI HÌNH TRƯỚC (02/11/2026): 8 khung giữa cảnh (vài giây) → xet-truoc.mts (box3, đúng hàm xetHinhAi của Phòng Nội dung). Chặn chắc chắn thì dừng ở đây
// — trước đây phải dựng xong cả tập (~11 phút) Ngọc mới thấy chữ bị hình đè (Alaska: thợ mỏ đè "Skagway"). --bo-soat-truoc: bỏ bước này.
// SONG SONG (03/11/2026, anh: "tối ưu thời gian, chạy song song"): việc con chạy nền, dòng in mang nhãn; trần giờ giết cả nhóm tiến trình (trình dựng / ffmpeg con của nó)
const chayNen = (nhan, args, tran) => { const con = spawn(process.execPath, args, { detached: true, stdio: ['ignore', 'pipe', 'pipe'] });
  for (const [s1, out] of [[con.stdout, process.stdout], [con.stderr, process.stderr]]) { let du = ''; s1.on('data', (b) => { du += b; const ds = du.split('\n'); du = ds.pop(); for (const l of ds) out.write(`[${nhan}] ${l}\n`); }); }
  const giet = () => { try { process.kill(-con.pid, 'SIGKILL'); } catch { /* đã thoát */ } };
  const t = setTimeout(() => { console.error(`✗ [${nhan}] quá ${tran / 60_000} phút — dừng`); giet(); }, tran);
  process.on('exit', giet);
  return { giet, xong: new Promise((ok) => con.on('close', (ma, sig) => { clearTimeout(t); ok(ma ?? (sig ? 1 : 0)); })) }; };
// 4-. THUMBNAIL CHẠY NỀN từ đây: chỉ cần kịch bản + ảnh bìa (xong ở bước 3), không cần video → làm cùng lúc với soi + dựng (~5–8 phút gối vào thời gian dựng)
rmSync(join(RA, 'thumb-kq.json'), { force: true });
const nenThumb = KENH.may && !arg('khung') ? chayNen('thumb', [join(DIR, 'thumb.mjs'), '--id', id, '--rieng'], 15 * 60_000) : null;
// 4a. NGỌC SOI HÌNH TRƯỚC (02/11/2026): 8 khung giữa cảnh (vài giây) → xet-truoc.mts (box3, đúng hàm xetHinhAi của Phòng Nội dung). Chặn chắc chắn thì dừng
// — trước đây phải dựng xong cả tập (~11 phút) Ngọc mới thấy chữ bị hình đè (Alaska: thợ mỏ đè "Skagway"). --bo-soat-truoc: bỏ bước này.
// Ngọc xét (~1–2 phút) chạy CÙNG LÚC với dựng: chặn thì huỷ bản đang dựng, qua thì bản dựng đã đi được một đoạn.
let soi = null;
if (!co('chi-day') && !arg('khung') && !co('bo-soat-truoc')) {
  buoc('Ngọc soi hình');
  const dir = join(RA, 'soat-truoc'); rmSync(dir, { recursive: true, force: true });
  const r = spawnSync(process.execPath, [join(DIR, 'dung-tap.mjs'), tepTap, '--soat', dir], { stdio: 'inherit', timeout: 10 * 60_000 }); if (r.status) process.exit(r.status);
  const ds = readdirSync(dir).filter((f) => /^k-\d+\.jpg$/.test(f)).sort((a, b) => parseInt(a.slice(2)) - parseInt(b.slice(2)));
  const den = `/var/tmp/xet-truoc-${id}`; sshS([`rm -rf ${den} && mkdir -p ${den}`]); for (const f of ds) len(join(dir, f), `${den}/${f}`);
  soi = { dir, so: ds.length, p: boxA(`scripts/lich-su/xet-truoc.mts ${q(id)} ${q(tap.tieu_de)} ${ds.map((f) => `${den}/${f}`).join(' ')}`) };
}
// --chi-day: video đã dựng, chỉ đẩy lại Studio (không quay lại 5.900 khung)
const nenDung = co('chi-day') && existsSync(join(RA, `${id}.mp4`)) ? null
  : chayNen('dựng', [join(DIR, 'dung-tap.mjs'), tepTap, ...(arg('khung') ? ['--khung', arg('khung'), '--khung-ra', join(RA, 'khung.jpg')] : [])], 45 * 60_000);   // dựng + giọng: trần 45 phút (treo thì lượt hỏng có mã, việc nền tự làm lại)
if (soi) {
  const kq = JSON.parse((await soi.p).split('\n').pop());
  for (const c of kq.canh) console.log(`⚠ Ngọc (trước dựng): ${c}`);
  // HÌNH NHẠY CẢM (19/12/2026, YNT 11/12: ảnh Reichstag có chữ thập ngoặc → 5 lần đổi hook vô ích): ảnh đã duyệt theo lời xét cũ → xoá dấu duyệt mọi tranh Commons,
  // lượt làm lại xét lại từng ảnh bằng lời xét mới (xetAnhCanh v3 loại biểu tượng thù ghét / máu me / khoả thân) và tự tìm ảnh khác
  if (kq.chan.some((c) => /nhạy cảm/.test(c))) { let n = 0; for (const c of tap.cau) if (c.canh.tranh?.ngoc_ok) { delete c.canh.tranh.ngoc_ok; n++; } writeFileSync(tepTap, JSON.stringify(tap, null, 1) + '\n'); console.error(`↻ hình nhạy cảm: bỏ dấu duyệt ${n} ảnh — lượt sau Ngọc xét lại từng ảnh`); }
  if (kq.chan.length) { nenDung?.giet(); nenThumb?.giet(); console.error(`✗ Ngọc chặn hình trước khi dựng:\n  ${kq.chan.join('\n  ')}\n  khung: ${soi.dir}`); process.exit(4); }
  console.log(`✓ Ngọc soi ${soi.so} khung trước dựng: qua`);
}
buoc('dựng (giọng + hình)');
const maDung = nenDung ? await nenDung.xong : 0;
if (maDung) { nenThumb?.giet(); process.exit(maDung); }
// --den-thumb: chạy thử phần song song (soi + dựng + thumbnail) rồi dừng — không đẩy Studio, không nạp máy đăng
if (co('den-thumb')) { const ma = nenThumb ? await nenThumb.xong : 0; console.log(`✓ thử song song xong · thumbnail mã ${ma} · ${join(RA, 'thumb-kq.json')}`); process.exit(ma); }
if (arg('khung')) process.exit(0);
const mp4 = join(RA, `${id}.mp4`), xem = join(RA, `${id}-xem.mp4`);
if (!co('chi-day')) execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', mp4, '-vf', 'scale=540:-2', ...nenH264({ crf: 30, preset: 'veryfast' }), '-c:a', 'aac', '-b:a', '96k', '-movflags', '+faststart', xem]);
console.log(`✓ ${mp4}\n✓ ${xem}`);
buoc('đẩy Studio');
// 5. STUDIO: mỗi kênh một phim, tập này thành một tập trong phim đó — anh quản / duyệt trong studio.on.tc. Gửi BẢN PHÁT HÀNH nén (1080p H.264 crf 23 trần 6 Mbps — lớp chấm in lá cải khó nén,
// bản gốc máy quay ~350 MB/3 phút) qua /var/tmp (đĩa; /tmp box3 là ổ RAM 512 MB) — hỏng ở bất kỳ khâu nào chỉ báo, không làm mất video đã dựng
{ const ban = join(RA, `${id}-ban.mp4`), bt = `/var/tmp/tap-day-${id}`; let kq = null, giay = 0;
  try { execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', mp4, ...nenH264({ crf: 23, preset: 'medium', maxrate: '6M', bufsize: '12M' }), '-c:a', 'copy', '-movflags', '+faststart', ban]);
    sshS([`mkdir -p ${bt}`]); len(tepTap, `${bt}/tap.json`); len(ban, `${bt}/tap.mp4`);
    // 3 khung (12 % · 50 % · 85 %) cho Studio + Phòng Nội dung chấm hình
    giay = Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', mp4], { encoding: 'utf8' }));
    const khung = [0.12, 0.5, 0.85].map((x, i) => { const f = join(RA, `khung-${i}.jpg`); execFileSync('ffmpeg', ['-v', 'error', '-y', '-ss', String(giay * x), '-i', mp4, '-frames:v', '1', '-vf', 'scale=540:-2', '-q:v', '4', f]); len(f, `${bt}/khung-${i}.jpg`); return `${bt}/khung-${i}.jpg`; });
    // STORYBOARD: keyframe giữa mỗi cảnh (cau.json của máy dựng: bd / kt từng câu) + kho.json → tap-day ghi cảnh + thành phần vào phim Studio của kênh
    const cauJ = JSON.parse(readFileSync(join(RA, 'cau.json'), 'utf8')), canhDs = cauJ.canh.map((c, k) => { const f = join(RA, `canh-${k + 1}.jpg`);
      execFileSync('ffmpeg', ['-v', 'error', '-y', '-ss', String(giayKhung(c)), '-i', mp4, '-frames:v', '1', '-vf', 'scale=540:-2', '-q:v', '4', f]); return { k, bd: c.bd, kt: c.kt, f }; });
    execFileSync('scp', ['-q', ...canhDs.map((x) => x.f), tepKho, `${BOX}:${bt}/`]);
    writeFileSync(join(RA, 'canh.json'), JSON.stringify(canhDs.map((x) => ({ k: x.k, bd: x.bd, kt: x.kt, anh: `${bt}/canh-${x.k + 1}.jpg` })))); len(join(RA, 'canh.json'), `${bt}/canh.json`);
    kq = JSON.parse(box(`scripts/lich-su/tap-day.mts ${bt}/tap.json ${bt}/tap.mp4 ${khung.join(' ')} --canh ${bt}/canh.json --kho ${bt}/kho.json`).split('\n').pop()); console.log(`✓ Studio phim #${kq.phim} · tập #${kq.tap} · ${kq.canh} cảnh storyboard · ${kq.thanh_phan} thành phần · https://studio.on.tc/?m=phim&mId=${kq.phim} · ${kq.url}`); }
  catch (e) { console.log(`⚠ đẩy Studio hỏng: ${String(e.stderr || e.message).trim().split('\n').slice(-2).join(' · ')}`); }
  buoc('thumbnail');
  // 5b. THUMBNAIL (anh 02/11/2026: "thumb rất rất quan trọng, không dùng thumb YouTube tự sinh"): thumb.mjs viết chữ + dựng + Ngọc chấm; chặn thì dừng, không nạp máy đăng
  // thumbnail đã chạy nền từ trước bước dựng — đợi nó xong, gộp kết quả vào tệp tập (đọc lại tệp: dung-tap có thể đã tự sửa tệp trong lúc dựng)
  if (nenThumb) { const ma = await nenThumb.xong, tk = join(RA, 'thumb-kq.json'); if (existsSync(tk)) { const th = JSON.parse(readFileSync(tk, 'utf8')).thumb, t1 = JSON.parse(readFileSync(tepTap, 'utf8'));
      t1.thumb = th; writeFileSync(tepTap, JSON.stringify(t1, null, 1) + '\n'); tap.thumb = th; }
    if (ma) process.exit(ma); }
  buoc('nạp máy đăng');
  // DEMO (--demo): link R2 ghi demo_url cho sổ kênh (so-kenh.json › playlist[].vi_du) rồi NẠP MÁY ĐĂNG như tập thật (anh 05/11/2026: "demo thực ra là video thực luôn để đăng lên luôn")
  if ((tap.demo || co('demo')) && kq?.url) { const t1 = JSON.parse(readFileSync(tepTap, 'utf8')); t1.demo_url = kq.url; writeFileSync(tepTap, JSON.stringify(t1, null, 1) + '\n'); console.log(`✓ DEMO ${tap.playlist ?? ''} · ${kq.url} · nạp máy đăng`); }
  if (SO_KENH) { const { kiemTap } = await import('./kiem-so-kenh.mjs'), t2 = JSON.parse(readFileSync(tepTap, 'utf8')), loiSo = kiemTap({ ...t2, ...tap, playlist_ma: plMa }, SO_KENH, KENH.may);
    if (loiSo.length) { console.error(`✗ tập sai sổ kênh — không nạp máy đăng:\n  ${loiSo.join('\n  ')}`); process.exit(6); } }
  // 6. MÁY ĐĂNG: kênh có máy Studio → tập thành một video của máy (mẫu video-ngoai: URL R2 + 3 khung), Phòng Nội dung chấm rồi máy đăng chung tự đăng theo nhịp
  if (KENH.may && kq) try {
    const anhThat = [...tap.cau.map((c) => c.canh.tranh?.commons_url), tap.anh_bia?.commons_url].filter(Boolean);
    // gạch ngang dài trong chữ đăng: cổng nạp chung may.ts › napVideo tự thay (mọi máy)
    const moTa = `${tap.mo_ta_dang}${anhThat.length ? '\n\nImages: Wikimedia Commons (public domain). Maps: Natural Earth.' : ''}`;
    const nap = [{ slug: id, chu_de: tap.chu_de, mau: 'video-ngoai', nen_url: anhThat[0] ?? null,
      de: { loai: 'video-ngoai', video_url: kq.url, giay: Math.round(giay * 100) / 100, khung: kq.khung ?? [], soat: kq.soat ?? [], tom_tat: tap.chu_de, thumb: tap.thumb?.url ? { url: tap.thumb.url, chu: tap.thumb.chu, nguon: tap.thumb.commons ?? null } : null },
      dang: { title: tieuDeDang(tap.tieu_de, PL), description: moTa, link: null, loai: 'thuong', goc: tap.goc, hook: tap.hook, playlist: tap.playlist ?? null, playlist_ten: PL?.ten ?? null,   // máy đăng chọn playlist YouTube theo TÊN (08/11/2026: thiếu khoá này → chưa tập YNT nào vào playlist)
        // mẫu + ý tưởng trong sổ kênh (so-kenh.json) — mos2 Kênh nội dung đếm số tập theo mẫu, đổi trạng thái ý tưởng (kênh chưa có sổ: null)
        mau: tap.mau ?? null, y_tuong: tap.y_tuong ?? null } }];
    writeFileSync(join(RA, 'nap.json'), JSON.stringify(nap)); len(join(RA, 'nap.json'), `${bt}/nap.json`);
    console.log(box(`scripts/may-dung.mts --may ${KENH.may} --nap < ${bt}/nap.json`)); console.log(box(`scripts/may-dung.mts --may ${KENH.may} --xuat ${id}`).split('\n').slice(-2).join(' · '));
    console.log(`✓ nạp máy ${KENH.may} · https://studio.on.tc (Máy › ${KENH.may}) · Phòng Nội dung chấm ở lượt kế`);
  } catch (e) { console.log(`⚠ nạp máy đăng hỏng: ${String(e.stderr || e.message).trim().split('\n').slice(-2).join(' · ')}`); }
  try { sshS([`rm -rf ${bt}`]); } catch {} }
