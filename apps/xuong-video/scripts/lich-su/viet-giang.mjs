#!/usr/bin/env node
// tra-repo-ok: dán keo nội bộ — bảng chủ đề + bài site (la-so/bai) → tệp tập cho shot-code/giang-troi.html có sẵn; cùng khuôn viet-sky.mjs.
// MÁY VIẾT BÀI GIẢNG DÀI 16:9 Astrolas — "How the Sky Works" + "The Geometry of Your Chart" (G5, anh 18/12/2026 "Máy hoá nốt 5 khuôn"; trước đó bài giảng soạn tay).
// 0đ, không AI: mỗi bài là MỘT dòng trong BAI_GIANG dưới đây — cảnh (quy_dao chu kỳ thật của hành tinh / thien_cau vĩ độ thật / banh lá số site) + câu trích
// NGUYÊN VĂN bài blog của site (la-so/bai/<bài>.json). Máy: kiểm từng câu trích có thật trong bài (site đổi chữ → ✗, không lặng lẽ in câu cũ), tự tách mảnh chữ,
// tính giờ mỗi cảnh theo số từ (đủ thời gian đọc + 2 giây), ghép phần đăng (mô tả + link bài + công cụ). Thêm bài = thêm một dòng.
//   node viet-giang.mjs --ds                      mọi mã bài
//   node viet-giang.mjs --y hsw-venus-retro [--xem] [--ra <tệp>]   ghi tệp tập (mặc định shot-code/tap-astrolas/<mã>.json) · --xem chỉ in
//   node viet-giang.mjs --tu-kiem                 mọi bài: câu trích có trong bài site, giờ đọc đủ, khuôn tệp đúng
// Lịch: chay-so-kenh.mjs › tu_chay.giang (so-kenh.json) — tuần một bài, viết → long-tieng.mjs (trang lấy từ tap.trang = giang-troi.html) → nạp máy đăng.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chiaCau } from './chu-man.mjs';
import { docSo, kiemTap } from './kiem-so-kenh.mjs';
import { chonHook } from './hook-kenh.mjs';

const DIR = dirname(fileURLToPath(import.meta.url)), doc = (p) => JSON.parse(readFileSync(join(DIR, p), 'utf8'));
const arg = (k) => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? process.argv[i + 1] : null; }, co = (k) => process.argv.includes(`--${k}`);

/** hành tinh: chu kỳ quỹ đạo (ngày) + bán trục lớn (AU) — số thiên văn chuẩn; cảnh quy_dao dựng đúng tỉ lệ, giữa cảnh = giữa kỳ đi lùi */
const HT = { mercury: { ten: 'Mercury', chu_ky: 87.969, a: 0.387 }, venus: { ten: 'Venus', chu_ky: 224.701, a: 0.723 }, mars: { ten: 'Mars', chu_ky: 686.98, a: 1.524 } };
const CHUNG = { kenh: 'astrolas', nen: '../lich-su/brand/astrolas/anh/nen/start-here.jpg', logo: '../lich-su/brand/astrolas/logo/wordmark.png',
  playlist_ma: 'start-here', playlist: { ten: 'Start Here', mau: '#F4D971', ic: '★' } };
/** đề tài hook theo mẫu: câu QC spy khớp chữ này được chọn trước (hook-kenh.mjs › chonHook uu) */
// bài về một hành tinh không mở bằng câu nói tên hành tinh khác (Venus mở bằng "Mercury retrograde happens…", 19/12/2026)
const HOOK_UU = { 'how-the-sky-works': (b) => new RegExp(`^(?!.*\\b(${Object.keys(HT).filter((h) => !b.y.includes(h)).join('|')})\\b).*\\b(retrograde|planets?|sky)\\b`, 'i'),
  geometry: () => /\b(born|birth|chart|sun sign|rising)\b/i };
const CONG_CU = { today: ["Today's sky", 'Where the planets are right now.'], birth: ['Birth chart', 'A full picture of who you are.'], transit: ['Transits', 'What the sky is doing to your chart.'] };

/** BẢNG BÀI GIẢNG. cau[]: { trich: câu NGUYÊN VĂN có trong bài | chu: câu khung (không ngoặc kép), canh, nhan }. ket: câu kết + nhãn. Câu trích tự gắn ngoặc kép. */
/** bia: chữ to trên bìa (≤ 5 từ, KHÔNG lặp tiêu đề — Ngọc chặn bìa lặp tiêu đề / không chủ thể, 18/12/2026); chủ thể bìa = khung cắt nửa trái (sơ đồ) giữa video, nap-tap.mjs cắt */
export const BAI_GIANG = [
  { y: 'hsw-mercury-retro', bia: 'Is it really backwards?', mau: 'how-the-sky-works', bai: 'mercury-retrograde-what-actually-happens', cong_cu: 'today', mo_ta: 'What Mercury retrograde actually is.',
    cau: [
      { trich: 'About three times a year it laps us', canh: { quy_dao: { hanh_tinh: HT.mercury, ngay_moi_giay: 14, nhin: 'tren' } }, nhan: 'Mercury retrograde' },
      { trich: "It isn't moving backwards; the view from Earth makes it look that way", canh: { quy_dao: { hanh_tinh: HT.mercury, ngay_moi_giay: 14, nhin: 'xien' } }, nhan: 'Mercury' },
      { chu: 'Watch the yellow line: Mercury against the zodiac.', canh: { quy_dao: { hanh_tinh: HT.mercury, ngay_moi_giay: 10, nhin: 'xien', vet: true } }, nhan: 'Mercury against the zodiac' },
      { trich: 'during the overtake it appears to reverse direction against the background stars for roughly three weeks.', canh: { quy_dao: { hanh_tinh: HT.mercury, ngay_moi_giay: 6, nhin: 'xien', vet: true } }, nhan: 'Mercury retrograde' },
      { trich: 'Each lasts about 21 to 24 days.', canh: { quy_dao: { hanh_tinh: HT.mercury, ngay_moi_giay: 6, nhin: 'tren', vet: true } }, nhan: '≈ 3 weeks, 3 times a year' },
    ], ket: { chu: 'See the next retrograde dates free at astrolas.com.', nhan: 'astrolas.com · Transit', canh: { quy_dao: { hanh_tinh: HT.mercury, ngay_moi_giay: 10, nhin: 'tren', vet: true } } } },
  { y: 'hsw-venus-retro', bia: 'Once every 19 months', mau: 'how-the-sky-works', bai: 'venus-retrograde-and-mars-retrograde', cong_cu: 'today', mo_ta: 'Why Venus goes retrograde, and how rarely.',
    cau: [
      { trich: 'No planet ever reverses in its orbit.', canh: { quy_dao: { hanh_tinh: HT.venus, ngay_moi_giay: 16, nhin: 'tren' } }, nhan: 'Venus retrograde' },
      { trich: "Venus is inside Earth's orbit and moves faster than we do.", canh: { quy_dao: { hanh_tinh: HT.venus, ngay_moi_giay: 14, nhin: 'xien' } }, nhan: 'Venus · 225-day orbit' },
      { chu: 'Watch the yellow line: Venus against the zodiac.', canh: { quy_dao: { hanh_tinh: HT.venus, ngay_moi_giay: 8, nhin: 'xien', vet: true } }, nhan: 'Venus against the zodiac' },
      { trich: 'Mid-retrograde, Venus is conjunct the Sun (the inferior conjunction)', canh: { quy_dao: { hanh_tinh: HT.venus, ngay_moi_giay: 4, nhin: 'xien', vet: true } }, nhan: 'Inferior conjunction' },
      { trich: 'Duration: roughly 40 to 43 days of actual backward motion.', canh: { quy_dao: { hanh_tinh: HT.venus, ngay_moi_giay: 6, nhin: 'tren', vet: true } }, nhan: 'About once every 19 months' },
    ], ket: { chu: 'See where Venus is today, free at astrolas.com.', nhan: 'astrolas.com · Today', canh: { quy_dao: { hanh_tinh: HT.venus, ngay_moi_giay: 10, nhin: 'tren', vet: true } } } },
  { y: 'hsw-mars-retro', bia: 'Mars moving backwards?', mau: 'how-the-sky-works', bai: 'venus-retrograde-and-mars-retrograde', cong_cu: 'today', mo_ta: 'Why Mars goes retrograde every 26 months.',
    cau: [
      { trich: "Mars is outside Earth's orbit.", canh: { quy_dao: { hanh_tinh: HT.mars, ngay_moi_giay: 24, nhin: 'tren' } }, nhan: 'Mars retrograde' },
      { trich: 'Earth moves faster, so roughly every two years we catch up with Mars and overtake it on the inside track.', canh: { quy_dao: { hanh_tinh: HT.mars, ngay_moi_giay: 20, nhin: 'xien' } }, nhan: 'Earth overtakes Mars' },
      { chu: 'Watch the yellow line: Mars against the zodiac.', canh: { quy_dao: { hanh_tinh: HT.mars, ngay_moi_giay: 10, nhin: 'xien', vet: true } }, nhan: 'Mars against the zodiac' },
      { trich: 'Mid-retrograde, Earth sits between the Sun and Mars: Mars is opposite the Sun, closest to us, and at its brightest.', canh: { quy_dao: { hanh_tinh: HT.mars, ngay_moi_giay: 5, nhin: 'xien', vet: true } }, nhan: 'Opposition' },
      { trich: 'Frequency: about every 26 months.', canh: { quy_dao: { hanh_tinh: HT.mars, ngay_moi_giay: 8, nhin: 'tren', vet: true } }, nhan: '≈ 2–2½ months backward' },
    ], ket: { chu: 'See where Mars is today, free at astrolas.com.', nhan: 'astrolas.com · Today', canh: { quy_dao: { hanh_tinh: HT.mars, ngay_moi_giay: 12, nhin: 'tren', vet: true } } } },
  { y: 'geo-ascendant', bia: 'Two hours per sign', mau: 'geometry', bai: 'rising-sign-explained', cong_cu: 'birth', la_so: '../lich-su/la-so/steve-jobs.svg', mo_ta: 'Why your Ascendant depends on your birth time.',
    cau: [
      { chu: 'Stand anywhere on Earth. The flat disc is your horizon.', canh: { thien_cau: { vi_do: 37.8, gio_moi_giay: 0.6, nhin: 'xien', lst0: 40 } }, nhan: 'San Francisco · 37.8° N' },
      { trich: 'The Earth turns once in 24 hours, so all 12 signs pass over the eastern horizon in a day.', canh: { thien_cau: { vi_do: 37.8, gio_moi_giay: 0.9, nhin: 'xien' } }, nhan: 'The zodiac' },
      { trich: 'At the moment you were born, one of the 12 zodiac signs was coming up over the eastern horizon.', canh: { thien_cau: { vi_do: 37.8, gio_moi_giay: 0.8, nhin: 'dong' } }, nhan: 'Rising sign' },
      { trich: "if your birth time is off by an hour, there's a fair chance your rising sign is wrong.", canh: { thien_cau: { vi_do: 37.8, gio_moi_giay: 2, nhin: 'dong' } }, nhan: '≈ 2 hours per sign' },
      { trich: 'The Ascendant is the start of the 1st house.', canh: { banh: 1 }, nhan: 'Steve Jobs · Virgo rising' },
    ], ket: { chu: 'See your own Ascendant free at astrolas.com.', nhan: 'astrolas.com · Birth Chart', canh: { banh: 1 } } },
  { y: 'geo-latitude', bia: 'One hour vs three', mau: 'geometry', bai: 'rising-sign-explained', cong_cu: 'birth', mo_ta: 'Why some signs rise faster than others.',
    cau: [
      { trich: 'That works out to roughly two hours per sign.', canh: { thien_cau: { vi_do: 37.8, gio_moi_giay: 1, nhin: 'xien', lst0: 0 } }, nhan: 'San Francisco · 37.8° N' },
      { trich: 'Some signs rise faster (Aries, Pisces at mid-northern latitudes take about an hour), some slower (Virgo, Libra can take nearly three).', canh: { thien_cau: { vi_do: 37.8, gio_moi_giay: 1.5, nhin: 'dong', lst0: 0 } }, nhan: 'Aries · Pisces · Virgo · Libra' },
      { chu: 'Further north, the difference grows.', canh: { thien_cau: { vi_do: 59.3, gio_moi_giay: 1.5, nhin: 'dong', lst0: 0 } }, nhan: 'Stockholm · 59.3° N' },
      { trich: 'But two hours is the working average.', canh: { thien_cau: { vi_do: 37.8, gio_moi_giay: 1, nhin: 'xien' } }, nhan: '24 hours ÷ 12 signs' },
    ], ket: { chu: 'Check your exact Ascendant free at astrolas.com.', nhan: 'astrolas.com · Birth Chart', canh: { thien_cau: { vi_do: 37.8, gio_moi_giay: 0.8, nhin: 'dong' } } } },
];

/** mọi đoạn chữ của một bài site (mở đầu + các mục) */
const doanBai = (bai) => { const d = doc(`la-so/bai/${bai}.json`); return { url: d.url, ds: [...(d.mo ?? []), ...(d.muc ?? []).flatMap((m) => m.doan ?? [])] }; };
/** chữ trích có thật trong bài (đúng từng ký tự, kể cả hoa thường) — trả đoạn chứa nó, không có → null. Thuần. */
export const timTrich = (ds, trich) => ds.find((p) => p.includes(trich)) ?? null;
/** tách câu dài thành mảnh ≤ 58 ký tự — dùng chung chu-man.mjs › chiaCau (cắt ở dấu câu, rồi ở chỗ ngắt từ; mảnh sau của câu trích nối bằng "…“"). Thuần. */
export function tachManh(chu, trich) {
  const manh = chiaCau(trich ? `“${chu}”` : chu, 58);
  return manh.length < 2 ? null : manh;
}
/** giây cho một cảnh: đọc ~2,6 từ / giây + 2 giây nghỉ, trong [6, 13] (luật chữ đứng đủ thời gian đọc). Thuần. */
export const giayCanh = (chu) => Math.min(13, Math.max(6, Math.round((chu.split(/\s+/).length / 2.6 + 2) * 10) / 10));

/** tiêu đề: hook QC + đề bài khi vừa 100 ký tự, dài hơn thì chỉ đề bài (nap-tap gonTieuDe cắt về hook trơn = mất đề bài). Thuần. */
export const tieuDeGiang = (hook, moTa) => { const de = moTa.replace(/\.$/, ''), ca = `${hook.replace(/\s*$/, '')} ${de}`; return ca.length <= 100 ? ca : de; };
export function vietBai(b) {
  const { url, ds } = doanBai(b.bai), loi = [];
  // HOOK + GÓC (Phòng Nội dung trả geo-latitude 19/12/2026: "chưa gắn góc · hook không lấy từ QC spy") — cùng bộ chọn chung mọi máy viết kênh (hook-kenh.mjs):
  // dòng đầu QC spy góc Start Here là câu mở video + đầu tiêu đề; câu có chữ retrograde chỉ cho bài về đi lùi
  const { hook, chuHook, goc } = chonHook('astrolas', CHUNG.playlist_ma, b.y, { retro: /retro/.test(b.y), uu: HOOK_UU[b.mau]?.(b) });
  let t = 0; const cau = [];
  for (const c of [{ chu: chuHook, canh: b.cau[0].canh }, ...b.cau, { ...b.ket, ket: true }]) {
    if (c.trich && !timTrich(ds, c.trich)) loi.push(`câu trích không còn trong bài ${b.bai}: "${c.trich.slice(0, 80)}"`);
    const chu = c.trich ? `“${c.trich[0].toUpperCase()}${c.trich.slice(1)}”` : c.chu, g = giayCanh(chu), manh = tachManh(c.trich ? `${c.trich[0].toUpperCase()}${c.trich.slice(1)}` : chu, !!c.trich);
    // khung: true — câu tự viết + nhãn cảnh (tên hành tinh, nơi, số thiên văn) là chữ dẫn, không mang nghĩa chiêm tinh; câu trích “…” kiemNguon đối nguyên văn bài site
    const tu = Math.round(t * 10) / 10; cau.push({ tu, den: Math.round((tu + g) * 10) / 10, canh: structuredClone(c.canh), chu, nhan: c.nhan, khung: true, ...(manh ? { manh } : {}) }); t = cau.at(-1).den;
  }
  const [ten, mo] = CONG_CU[b.cong_cu] ?? ['Astrolas', ''], link = `https://astrolas.com/${b.cong_cu}`;
  const tap = { khung: 'ngang', bia: { lon: b.bia, khung: { ti_le: 0.5, cat: [0, 0, 0.5, 1] } }, _ghi: `Tập bài giảng dài 16:9 do lich-su/viet-giang.mjs viết (${b.y}) — chữ trích nguyên văn ${url}`, ...CHUNG, trang: 'giang-troi.html', mau: b.mau, y_tuong: b.y, tieu_de: tieuDeGiang(chuHook, b.mo_ta), goc, hook: { qc: hook.id, goc: hook.chu }, ...(b.la_so ? { la_so: b.la_so } : {}),
    DAI: Math.round(t * 10) / 10, cau, nguon_bai: [b.bai],
    dang: { cong_cu: b.cong_cu, link, mo_ta: `${b.mo_ta} Read the full guide: ${url}\n\n${ten}: ${mo}\n${link}` } };
  return { tap, loi };
}

if (process.argv[1]?.endsWith('viet-giang.mjs')) {
  if (co('ds')) { for (const b of BAI_GIANG) console.log(`${b.y.padEnd(20)} ${b.mau.padEnd(18)} ${b.bai}`); process.exit(0); }
  if (co('tu-kiem')) {
    let hong = 0;
    for (const b of BAI_GIANG) { const { tap, loi } = vietBai(b); for (const l of loi) { hong++; console.log(`✗ ${b.y}: ${l}`); }
      for (const l of kiemTap(tap, docSo().astrolas, 'astrolas')) { hong++; console.log(`✗ ${b.y} (sổ kênh): ${l}`); }
      if (!b.bia || b.bia.split(/\s+/).length > 5 || tap.tieu_de.toLowerCase().includes(b.bia.toLowerCase())) { hong++; console.log(`✗ ${b.y}: chữ bìa thiếu / quá 5 từ / lặp tiêu đề`); }
      if (tap.cau.some((c) => c.den - c.tu < 5.95)) { hong++; console.log(`✗ ${b.y}: có cảnh dưới 6 giây`); }
      if (tap.cau.some((c) => c.canh?.banh) && !tap.la_so) { hong++; console.log(`✗ ${b.y}: cảnh banh mà không có la_so`); } }
    if (tieuDeGiang('Hook here.', 'Topic.') !== 'Hook here. Topic' || tieuDeGiang('x'.repeat(95), 'Topic.') !== 'Topic') { hong++; console.log('✗ tieuDeGiang'); }
    const ds = ['a, b'], phaThu = timTrich(['No planet ever reverses in its orbit.'], 'No planet ever reverses') && !timTrich(['x'], 'No planet');
    if (!phaThu || !ds) { hong++; console.log('✗ phá thử timTrich'); }
    console.log(hong ? `✗ viet-giang: ${hong} lỗi` : `✓ viet-giang: ${BAI_GIANG.length} bài, mọi câu trích có thật trong bài site · phá thử câu lạ bị bắt`); process.exit(hong ? 1 : 0);
  }
  const b = BAI_GIANG.find((x) => x.y === arg('y')); if (!b) { console.error(`✗ không có bài ${arg('y')} — node viet-giang.mjs --ds`); process.exit(2); }
  const { tap, loi } = vietBai(b); if (loi.length) { for (const l of loi) console.error(`✗ ${l}`); process.exit(1); }
  if (co('xem')) { console.log(JSON.stringify(tap, null, 1)); process.exit(0); }
  // cùng kho tập với các mẫu khác — chay-so-kenh.mjs › lam đọc từ đây
  const ra = arg('ra') ?? join(DIR, '..', 'shot-code', `tap-${tap.kenh}`, `${b.y}.json`); mkdirSync(dirname(ra), { recursive: true }); writeFileSync(ra, JSON.stringify(tap, null, 1));
  console.log(`✓ ${b.y}: ${tap.cau.length} cảnh, ${tap.DAI}s → ${ra}`);
}
