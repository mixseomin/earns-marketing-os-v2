#!/usr/bin/env node
// CHIA SẺ BÀI BLOG ASTROLAS LÊN SOCIAL (anh 15/12/2026: "lên lịch share bài đó lên social platforms" → phương án bài link): mỗi bài blog đã viết dày
// (≥ 1.900 chữ, blog:thicken) và ĐÃ LÊN TRANG THẬT sinh MỘT bài link Facebook (nền fb_link của máy astrolas, Page Eyes On Stars) trỏ đúng bài đó.
// Không viết đường đăng mới: bài sinh qua may-dung.mts --sinh-kho 1 --dang bai-link --dich <link bài> --ve "<tiêu đề + sapo>" (góc spy + hook QC + ảnh Pexels,
// chữ AI rẻ vài chục đồng / bài) → Phòng Nội dung chấm → máy đăng tự đăng theo trần nền (kênh mới 1 bài / ngày). Mỗi bài blog chỉ chia sẻ MỘT lần
// (đã có dòng máy astrolas mang link bài thì bỏ). Bài chưa tới giờ hẹn lên trang (trang còn bản cũ, đếm chữ dưới ngưỡng) thì chưa chia sẻ.
//   node lich-su/chia-se-blog.mjs [--so 1] [--bai <slug>] [--xem] [--ep]   --xem: in bài sẽ chia sẻ, không sinh (0₫) · --ep (chỉ kèm --bai): bỏ bước chờ bản mới lên trang
//   node lich-su/chia-se-blog.mjs --tu-kiem
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const KHO = '/Users/htuan/Me/GitHub/Astrolas.com/resources/json/blog-fixtures/posts/en', SITE = 'https://astrolas.com/en/blog', NGUONG = 1900;
const arg = (k, md) => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? process.argv[i + 1] : md; };

/** đếm chữ như blog:thicken (thẻ [[…]] tính một chữ). Thuần. */
export const demChu = (md) => String(md ?? '').replace(/\[\[[^\]]*\]\]/g, ' x ').replace(/<[^>]+>/g, ' ').split(/\s+/).filter((w) => /[A-Za-z]/.test(w)).length;
/** chữ thân bài từ HTML trang (bỏ script / style / thẻ) — để biết bản viết dày đã lên trang chưa. Thuần. */
export const chuTrang = (html) => String(html).replace(/<(script|style|nav|header|footer)[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/&[a-z#0-9]+;/gi, ' ');
/** link bài kèm UTM của lượt chia sẻ. Thuần. */
export const linkBai = (slug) => `${SITE}/${slug}?utm_source=facebook&utm_medium=social&utm_campaign=blog-share`;
/** tóm tắt đưa cho máy viết: tiêu đề + sapo của chính bài (chữ site, không thêm ý). Thuần. */
export const tomTat = (b) => `${String(b.title ?? '').trim()}. ${String(b.excerpt ?? b.meta_description ?? '').trim()}`.replace(/\s+/g, ' ').replace(/["'`$\\]/g, '').slice(0, 600);
/** bài viết dày trong kho fixture: [{ slug, title, excerpt, chu }] — bàn giải thích trước, đều tay giữa các bàn. */
export function baiDay(kho = KHO) {
  const ra = [];
  for (const ban of readdirSync(kho)) { const d = join(kho, ban); let ds = []; try { ds = readdirSync(d); } catch { continue; }
    for (const f of ds.filter((x) => x.endsWith('.json'))) { const b = JSON.parse(readFileSync(join(d, f), 'utf8')); if (b.status !== 'published') continue;
      const chu = demChu(b.body_md); if (chu >= NGUONG) ra.push({ slug: b.slug, title: b.title, excerpt: b.excerpt, meta_description: b.meta_description, chu, ban }); } }
  return ra.sort((a, b) => a.slug.localeCompare(b.slug));
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  if (process.argv.includes('--tu-kiem')) {
    const { strict: t } = await import('node:assert');
    t.equal(demChu('One [[entity:planet:venus]] two three'), 4); t.equal(demChu('<p>a b</p> 12 c'), 3);
    t.ok(!chuTrang('<script>var x = "nope"</script><p>Hello there</p>').includes('nope'));
    t.equal(linkBai('sun-in-aries'), 'https://astrolas.com/en/blog/sun-in-aries?utm_source=facebook&utm_medium=social&utm_campaign=blog-share');
    t.equal(tomTat({ title: 'T "x"', excerpt: "It's `a` $b" }), 'T x. Its a b');
    console.log('chia-se-blog: tự kiểm đạt'); process.exit(0);
  }
  if (!existsSync(KHO)) { console.error(`✗ không thấy kho bài ${KHO} (iMac) — chia-se-blog chạy trên máy có repo Astrolas.com`); process.exit(1); }
  const { sqlBox, box, q } = await import('./box3.mjs');
  const xem = process.argv.includes('--xem'), ep = process.argv.includes('--ep') && !!arg('bai'), so = Math.max(1, Number(arg('so', 1)));
  // bài đã chia sẻ = đã có dòng máy astrolas mang link bài (kể cả bài bị trả / lưu trữ: không sinh lại vô hạn cho một bài hỏng)
  const da = new Set(sqlBox(`SELECT coalesce(string_agg(DISTINCT substring(v.dang->>'link' from '/en/blog/([a-z0-9-]+)'), ','), '') FROM xv_may_video v JOIN xv_may m ON m.id = v.may_id WHERE m.ma = 'astrolas' AND v.dang->>'loai' = 'link' AND v.dang->>'link' LIKE '%/en/blog/%';`).split(',').filter(Boolean));
  const ung = baiDay().filter((b) => !da.has(b.slug) && (!arg('bai') || b.slug === arg('bai')));
  if (!ung.length) { console.log('· hết bài viết dày chưa chia sẻ'); process.exit(0); }
  let n = 0, chuaLen = 0; const batDau = Date.now();
  for (const b of ung) {
    if (n >= so) break;
    // bài lên trang theo thứ tự hẹn giờ của blog:thicken (không theo tên) → dò hết kho tới khi đủ bài, chặn bằng trần thời gian 6 phút chứ không bằng số bài liền
    if (Date.now() - batDau > 6 * 60_000) { console.log(`· dò ${chuaLen} bài chưa lên trang bản mới trong 6 phút — dừng lượt này`); break; }
    let chu = ep ? NGUONG : 0; if (!ep) try { chu = demChu(chuTrang(await (await fetch(`${SITE}/${b.slug}`, { signal: AbortSignal.timeout(20_000) })).text())); } catch (e) { console.log(`⚠ ${b.slug}: không đọc được trang (${String(e.message).slice(0, 80)})`); chuaLen++; continue; }
    if (chu < NGUONG) { chuaLen++; continue; }   // trang còn bản cũ: chưa tới giờ hẹn của blog:thicken drip
    if (xem) { console.log(`→ ${b.slug} · trang ${chu} chữ · ${linkBai(b.slug)}\n  ${tomTat(b)}`); n++; continue; }
    try {
      const ra = box(`scripts/may-dung.mts --may astrolas --sinh-kho 1 --dang bai-link --dich ${q(linkBai(b.slug))} --ve ${q(tomTat(b))}`);
      console.log(`✓ ${b.slug}:\n${ra.split('\n').slice(-6).join('\n')}`); n++;
    } catch (e) { console.log(`✗ ${b.slug}: ${String(e.stderr || e.message).trim().split('\n').slice(-3).join(' | ')}`); process.exitCode = 1; break; }
  }
  console.log(`chia-se-blog: ${xem ? 'sẽ chia sẻ' : 'đã sinh'} ${n} bài · còn ${ung.length - n} bài viết dày chưa chia sẻ`);
}
