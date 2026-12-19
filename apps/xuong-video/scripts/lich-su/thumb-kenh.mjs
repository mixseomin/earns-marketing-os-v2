#!/usr/bin/env node
// BÌA CHUẨN KÊNH CÓ SỔ MÁY VIẾT (anh 07/11/2026: "Thumb phải chuẩn hoá để dùng"): tập → bìa 1080×1920 (tập khung 'ngang' = video dài → 1280×720) theo MỘT khuôn (brand/<kênh>/thumb.html), không dùng bìa YouTube tự sinh. 0đ, không AI, iMac.
// Chữ lấy từ dữ liệu tập (thẻ mở đầu), chủ thể: tranh / ảnh người của tập → ảnh Wikipedia chính người đó (anh-wiki.mjs) → nhân vật → lá số. nap-tap.mjs gọi rồi đưa vào de.thumb; Ngọc chấm bìa (xet-thumb.mts).
//   node thumb-kenh.mjs --tap <tập.json> --ra <bìa.jpg>
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { layAnhWiki } from './anh-wiki.mjs';
import { layChromium } from './cong-cu/trinh-duyet.mjs';

const DIR = dirname(fileURLToPath(import.meta.url)), SHOT = join(DIR, '../shot-code'), doc = (p) => JSON.parse(readFileSync(join(DIR, p), 'utf8')), arg = (k) => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? process.argv[i + 1] : null; };
const hoa = (s) => s[0].toUpperCase() + s.slice(1);
const soTu = (x) => String(x ?? '').split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
/** chuẩn bìa của Phòng Nội dung: chữ to + chữ phụ ≤ 5 từ — tên dài cắt ở dấu phẩy, thừa thì bỏ chữ phụ. Thuần. */
export function gonChu({ lon, nho, ...r }) {
  const l = soTu(lon) > 5 ? String(lon).split(',')[0].trim() : lon;
  return { ...r, lon: l, nho: soTu(l) + soTu(nho) > 5 ? '' : nho };
}
/** chữ bìa từ dữ liệu tập. Thuần. */
export const chuBia = (tap) => gonChu(chuTho(tap));
function chuTho(tap) {
  const y = tap.y_tuong, the = tap.cau[0].the ?? {}, m = (re, s) => re.exec(s ?? '');
  if (tap.bia?.lon) return { lon: tap.bia.lon, nho: tap.bia.nho ?? '' };   // tập khai sẵn chữ bìa (bài giảng viet-giang.mjs, 18/12/2026)
  if (/^ask-/.test(y)) { const a = m(/^(.+), (\d{4}): age (\d+)/, tap.cau.find((q) => /: age \d+/.test(q.chu))?.chu); return { lon: a?.[1] ?? the.duoi, nho: a ? `${a[2]} · age ${a[3]}` : '' }; }
  if (/^ryc-/.test(y)) { const t = m(/^ryc-([a-z]+)-/, y)[1]; return { lon: { asc: 'Your AC', mc: 'Your MC' }[t] ?? `Your ${hoa(t)}`, nho: 'explained' }; }
  // Sky Calendar: tên chuyện đã nằm trong tiêu đề, bìa lặp lại là Ngọc chặn → năm + loại sự kiện (thẻ ngày của tập)
  if (/^sc-/.test(y)) return { lon: the.lon, nho: tap.cau.find((q) => q.the?.dong?.length)?.the.dong[0] ?? 'sky history' };
  if (/^sx-/.test(y)) return { lon: the.duoi, nho: 'compatibility', ky: the.lon };   // không có người / nhân vật: hai ký hiệu cung lớn
  if (/^(my|tt)-/.test(y)) return { lon: String(the.lon).replace(/[\u2600-\u26FF\u2B00-\u2BFF\uFE0E]\s*/g, '').trim(), nho: 'the myth behind it' };
  return { lon: String(the.lon ?? tap.tieu_de).replace(/[☀-⛿︎]\s*/g, '').trim() || the.lon, nho: the.duoi ?? '' };
}
/** thiên thể chính của tập This Week theo mã tập (tw-<loại>-<hành tinh>-…; trăng mới / trăng tròn = Moon). Thuần. */
const WIKI_HT = { sun: 'Sun', moon: 'Moon', mercury: 'Mercury (planet)', venus: 'Venus', mars: 'Mars', jupiter: 'Jupiter', saturn: 'Saturn', uranus: 'Uranus', neptune: 'Neptune', pluto: 'Pluto' };
export const thienThe = (y) => { const ma = /-trang-/.test(`-${y.slice(3)}`) ? 'moon' : Object.keys(WIKI_HT).find((k) => new RegExp(`-${k}-`).test(y)); return ma ? { ma, wiki: WIKI_HT[ma] } : null; };
/** ảnh Wikipedia của một người trong sổ (la-so/nguoi.json) — đệm la-so/anh-nguoi.json › cc-<slug>; không có → null */
async function anhNguoi(slug) {
  const f = join(DIR, 'la-so/anh-nguoi.json'), kho = existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : {}, n = doc('la-so/nguoi.json').nguoi.find((x) => x.slug === slug);
  if (!n) return null;
  if (!kho[`cc-${slug}`]?.length) { kho[`cc-${slug}`] = await layAnhWiki([n.wiki ?? n.ten], { ma: `cc-${slug}`, toiDa: 3 }); writeFileSync(f, JSON.stringify(kho, null, 1) + '\n'); }
  return kho[`cc-${slug}`][0] ?? null;
}
/** chủ thể bìa: { anh (đường tuyệt đối), vua (true = đặt gọn, không tràn), tac (một ảnh hoặc mảng khi ghép) } */
async function chuThe(tap) {
  const tu = (p) => resolve(SHOT, p), y = tap.y_tuong, tranh = tap.cau.map((q) => q.nhin?.tranh).find(Boolean);
  if (tap.bia?.anh) return { anh: tu(tap.bia.anh), vua: true };   // khung cắt từ chính video (nap-tap.mjs › tap.bia.khung)
  if (tranh && !/^(ask|crd|crc|crk)-/.test(y)) { const a = existsSync(join(DIR, 'troi-xua/_anh.json')) ? (doc('troi-xua/_anh.json')[y] ?? [])[0] : null; return { anh: tu(tranh), tac: a }; }
  const ai = tap.cau.flatMap((q) => q.vai ?? [])[0]?.ai; if (ai && tap.nv?.[ai]) return { anh: resolve(SHOT, tap.nv[ai], 'goc.png'), vua: true };
  // This Week: ảnh thật của thiên thể chính trong sự kiện (Wikipedia, phần lớn ảnh NASA công cộng) — nền trời tối trơn bị Ngọc chặn "không có chủ thể rõ" (19/12/2026)
  const tt = /^tw-/.test(y) && thienThe(y);
  if (tt) { const f = join(DIR, 'la-so/anh-nguoi.json'), kho = existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : {}, ma = `ht-${tt.ma}`;
    if (!kho[ma]?.length) { kho[ma] = await layAnhWiki([tt.wiki], { ma, toiDa: 1 }); writeFileSync(f, JSON.stringify(kho, null, 1) + '\n'); }
    const a = kho[ma][0]; if (a) return { anh: join(DIR, a.tep), tac: a }; }
  // Chart vs Chart: hai ảnh thật của hai người ghép đôi (19/12/2026: bìa lá số đôi bị Ngọc chặn "không có chủ thể rõ + rối" ×4, tập bị bỏ)
  const cap = /^cvc-(.+)--(.+)$/.exec(y);
  if (cap) { const ds = [await anhNguoi(cap[1]), await anhNguoi(cap[2])];
    if (ds.every(Boolean)) { const ra = join(tmpdir(), `${y}-cap.jpg`);
      execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', join(DIR, ds[0].tep), '-i', join(DIR, ds[1].tep), '-filter_complex', '[0]scale=640:720:force_original_aspect_ratio=increase,crop=640:720[a];[1]scale=640:720:force_original_aspect_ratio=increase,crop=640:720[b];[a][b]hstack', '-q:v', '3', ra]);
      return { anh: ra, tac: ds }; } }
  const slug = /^ask-(.+)-\d{4}$/.exec(y)?.[1] ?? /^crd-(.+)$/.exec(y)?.[1] ?? /^cr[ck]-(.+)-\d+$/.exec(y)?.[1];   // Full Chart Reading + Short cắt từ nó: ảnh thật của chính người đó (09/11/2026)
  if (slug) { const a = await anhNguoi(slug); if (a) return { anh: join(DIR, a.tep), tac: a }; }
  if (tranh) return { anh: tu(tranh) };
  if (tap.la_so && !tap.chi_vong) return { anh: tu(tap.la_so), vua: true };
  return {};
}
export async function dungBia(tap, ra) {
  const ngang = tap.khung === 'ngang', c = chuBia(tap), t = await chuThe(tap), tr = await layChromium().launch(), p = await tr.newPage({ viewport: ngang ? { width: 1280, height: 720 } : { width: 1080, height: 1920 } });   // video dài 16:9 → bìa 1280×720 (cùng khuôn)
  try {
    await p.goto(pathToFileURL(join(DIR, `brand/${tap.kenh}/thumb.html`)).href); await p.waitForFunction(() => window.__xong);
    const u = (x) => pathToFileURL(x).href;
    await p.evaluate(window_ve, { nen: u(resolve(SHOT, tap.nen)), anh: t.anh ? u(t.anh) : null, vua: !!t.vua, lon: c.lon, nho: c.nho, ky: c.ky ?? null, chip: tap.playlist.ten, mau: tap.playlist.mau, ngang });
    await p.screenshot({ path: ra, type: 'jpeg', quality: 86 });
  } finally { await tr.close(); }
  return { chu: `${c.lon}${c.nho ? ` · ${c.nho}` : ''}`, tac: t.tac ?? null };
}
const window_ve = (d) => window.__ve(d);
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1] && process.argv.includes('--tu-kiem')) {   // chỉ khi chạy chính tệp này: nap-tap.mjs import tệp này
  const { strict: a } = await import('node:assert');
  a.deepEqual(gonChu({ lon: 'A B', nho: 'c d e f' }), { lon: 'A B', nho: '' }, 'quá 5 từ bỏ chữ phụ'); a.deepEqual(gonChu({ lon: 'A B', nho: 'c d e' }), { lon: 'A B', nho: 'c d e' });
  a.equal(gonChu({ lon: 'Hsi and Ho, the Drunk Astronomers', nho: '' }).lon, 'Hsi and Ho', 'tên dài cắt ở dấu phẩy'); a.equal(soTu('Brad × Angelina'), 2, 'dấu × không tính là từ');
  a.equal(thienThe('tw-di-thuan-saturn-aries-2026-12-10-taurus')?.ma, 'saturn'); a.equal(thienThe('tw-trang-moi-scorpio-2026-11-09-leo')?.ma, 'moon'); a.equal(thienThe('tw-vao-cung-sun-capricorn-2026-12-21-cancer')?.wiki, 'Sun'); a.equal(thienThe('tw-x-y'), null);
  a.equal(chuBia({ y_tuong: 'sc-x', tieu_de: 't', cau: [{ chu: 'h', the: { lon: '1833', duoi: 'Ten Chuyen' } }, { chu: 'd', the: { dong: ['Meteor'] } }] }).lon, '1833', 'Sky Calendar không lặp tên trong tiêu đề');
  console.log('thumb-kenh: tự kiểm đạt'); process.exit(0);
}
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const tep = arg('tap'), ra = arg('ra'); if (!tep || !ra) { console.error('dùng: --tap <tập.json> --ra <bìa.jpg>'); process.exit(2); }
  console.log(JSON.stringify(await dungBia(JSON.parse(readFileSync(resolve(tep), 'utf8')), resolve(ra))));
}
