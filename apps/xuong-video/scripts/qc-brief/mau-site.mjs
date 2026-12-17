#!/usr/bin/env node
// tra-repo-ok: dán keo nội bộ — chụp trang = Playwright của courseforge-demo như qc-brief/chup-site.mjs, quay = qc-brief/dung.mjs, nạp = qc-brief/nap.mjs, lối box3 = lich-su/box3.mjs
// SINH TẬP TỰ ĐỘNG cho 3 mẫu "dựng từ trang thật" của máy anglebrief (anh 17/12/2026: "Random 4 loại" — lam-tap.mjs bốc ngẫu nhiên mẫu mỗi tập, mẫu nào khác
// ad-breakdown thì gọi tệp này). Không giọng; chữ AI duy nhất là tiêu đề (~100₫) — số + hook trên màn đọc từ anglebrief.net lúc chạy, toạ độ đo từ DOM (không gõ tay như bản thử 19/11).
//   node scripts/qc-brief/mau-site.mjs <site-showreel|poster-trailer|ui-promo> [--ngach <slug>] [--xem] [--khong-nap]
//     --xem: chụp + in tập, không dựng · --khong-nap: dựng mp4, không nạp máy đăng
// Mỗi tập một NGÁCH (guide/report) chưa dùng cho mẫu đó (slug qc-brief-<mẫu>-<ngách> trong xv_may_video); hết ngách thì quay vòng.
// Nền = ảnh Pexels của chính guide đó (nguồn: spy-on-tc ban/bai/anh/NGUON.txt) — luật "nền lớn = ảnh thật" + Phòng Nội dung đòi nen_url Pexels.
// TIÊU ĐỀ = câu móc QC thật (luật Phòng Nội dung 8, anh 31/10/2026): bốc một câu chưa dùng trong kho hook của máy (may-dung --kho-hook: QC chạy lâu nhóm #4668),
// AI (Sonnet qua cổng nhà, ~100₫) viết tiêu đề bám câu đó cho đúng ngách + nội dung tập, máy soát bằng chính bộ luật hook-qc.mjs của Phòng Nội dung (giữ ≥ 35% chữ,
// không số, không cùng khung với 80 tên gần nhất của máy) — sai thì đưa lỗi cho AI viết lại (3 lượt). Ghi tap.hook → nap.mjs → dang.hook.
// Chạy trên iMac (box cấm trình duyệt).
import { createRequire } from 'node:module';
import { spawnSync, execFileSync } from 'node:child_process';
import { writeFileSync, mkdirSync, existsSync, readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { sqlBox } from '../lich-su/box3.mjs';
import { MAY, GOC, MAU_SITE } from './chung.mjs';
import { khoHook } from '../lich-su/hook-kenh.mjs';
import { loiHook, khuonTrung, sachHook, CHU_VIET } from '../../src/lib/xuong-video/hook-qc.mjs';
import { goiAi, MO_HINH } from '../../../../packages/cong-ai/index.mjs';

const DIR = dirname(fileURLToPath(import.meta.url)), KHO = `${process.env.HOME}/.cache/qc-brief`, SITE = 'https://anglebrief.net';
const NGUON_ANH = `${process.env.HOME}/Me/GitHub/spy-on-tc/ban/bai/anh/NGUON.txt`;
const mau = process.argv[2], arg = (k) => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? process.argv[i + 1] : null; }, co = (k) => process.argv.includes(`--${k}`);
if (!MAU_SITE.includes(mau)) { console.error(`dùng: mau-site.mjs <${MAU_SITE.join('|')}> [--ngach <slug>] [--xem] [--khong-nap]`); process.exit(2); }
const q1 = (x) => `'${String(x).replace(/'/g, "''")}'`, DPR = 2.5;
const homNay = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
const bo = (s) => String(s ?? '').replace(/<[^>]+>/g, ' ').replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
const lay = async (u) => { const r = await fetch(u); if (!r.ok) throw new Error(`${u} → HTTP ${r.status}`); return r.text(); };
const tron = (a) => a[Math.floor(Math.random() * a.length)], xao = (a) => a.map((v) => [Math.random(), v]).sort((p, q) => p[0] - q[0]).map((p) => p[1]);
const chuNho = (s) => s.split(' ').map((w) => /[A-Z]{2,}|\d/.test(w) ? w : w.toLowerCase()).join(' ');

// ---------- 1. ngách: guide có ảnh Pexels (+ có report với ui-promo), chưa dùng cho mẫu này ----------
if (!existsSync(NGUON_ANH)) throw new Error(`thiếu ${NGUON_ANH} (nguồn Pexels của ảnh guide) — kéo repo spy-on-tc về iMac`);
const PEXELS = Object.fromEntries(readFileSync(NGUON_ANH, 'utf8').split('\n').map((l) => l.trim().split(/\s+/)).filter((p) => p.length === 2).map(([k, u]) => [k, /(\d+)\/?$/.exec(u)?.[1]]));
const sm = await lay(`${SITE}/sitemap.xml`), locs = [...sm.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].replace(SITE, ''));
const reports = new Set(locs.filter((l) => l.startsWith('/r/')).map((l) => l.slice(3)));
const guides = locs.filter((l) => /^\/guides\/[a-z0-9-]+-ad-hooks$/.test(l)).map((l) => l.slice(8, -9)).filter((n) => PEXELS[`${n}-ad-hooks-1`] && (mau !== 'ui-promo' || reports.has(n)));
if (!guides.length) throw new Error('sitemap anglebrief.net không có guide nào khớp nguồn ảnh Pexels');
const daDung = new Set(sqlBox(`SELECT coalesce(string_agg(v.slug, ','), '') FROM xv_may_video v JOIN xv_may m ON m.id = v.may_id WHERE m.ma = ${q1(MAY)} AND v.slug LIKE ${q1(`qc-brief-${mau}-%`)};`).split(',').filter(Boolean));
const ngach = arg('ngach') ?? (tron(guides.filter((n) => !daDung.has(`qc-brief-${mau}-${n}`))) || tron(guides));
if (!guides.includes(ngach)) throw new Error(`ngách ${ngach} không có guide + ảnh Pexels${mau === 'ui-promo' ? ' + report' : ''}`);
// --ngach chỉ định = làm lại đúng tập đó (nạp cùng slug là cập nhật đè); máy tự chọn mà ngách đã dùng hết thì thêm ngày cho slug mới
const id = !arg('ngach') && daDung.has(`qc-brief-${mau}-${ngach}`) ? `qc-brief-${mau}-${ngach}-${homNay}` : `qc-brief-${mau}-${ngach}`;

// ---------- 2. số liệu trang chủ (đọc lúc chạy — không chép số cũ) ----------
const home = bo(await lay(`${SITE}/`));
const soConv = /Built from ([\d,]+) buyer conversations across (\d+) niches/.exec(home), gia = /From \$(\d+)/.exec(home)?.[1], hoan = /(\d+)-day refund/.exec(home)?.[1];
if (!soConv || !gia || !hoan) throw new Error('trang chủ anglebrief.net đổi chữ: không đọc được "Built from N buyer conversations across N niches" / "From $N" / "N-day refund"');
const SO = { conv: Number(soConv[1].replace(/,/g, '')), ngach: Number(soConv[2]), gia, hoan };

// guide qua HTML (không cần trình duyệt): tên ngách + hook ngắn nhất
const docGuide = async (n) => { const h = await lay(`${SITE}/guides/${n}-ad-hooks`);
  const ten = bo(/<h1[^>]*>([\s\S]*?)<\/h1>/.exec(h)?.[1]).split(/ Ad Guide| Ad Hooks/)[0].trim();
  const hooks = [...h.matchAll(/<div class="hook">[\s\S]*?<p>([\s\S]*?)<\/p>/g)].map((m) => bo(m[1]));
  if (!ten || !hooks.length) throw new Error(`guide ${n}: không đọc được h1 / .hook`); return { n, ten, hooks }; };
const taiAnh = (n) => { const f = `site/${n}-ad-hooks-1.jpg`; mkdirSync(join(KHO, 'site'), { recursive: true });
  if (!existsSync(join(KHO, f))) execFileSync('curl', ['-sfL', '--max-time', '60', '-o', join(KHO, f), `${SITE}/guides/anh/${n}-ad-hooks-1.jpg`]);
  return f; };
const pexelsTrang = (n) => `https://www.pexels.com/photo/${PEXELS[`${n}-ad-hooks-1`]}/`;
const G = await docGuide(ngach), TEN = G.ten, ten = chuNho(TEN);

// ---------- 3. chụp + đo toạ độ (Playwright, khổ điện thoại 430 css × 2,5) ----------
let trinh = null;
const moTrang = async () => { if (trinh) return trinh.p; const { chromium } = createRequire(import.meta.url)(`${process.env.HOME}/Me/Earns/courseforge-demo/node_modules/playwright`);
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 430, height: 932 }, deviceScaleFactor: DPR }); trinh = { b, p }; return p; };
const den = async (u) => { const p = await moTrang(); await p.goto(u, { waitUntil: 'networkidle' }); await p.waitForTimeout(800); return p; };
// chụp lát [y, y+h) css của trang → KHO/site/<tên>.png; trả cao ảnh (px ảnh)
const chup = async (p, ten_, y, h) => { const H = await p.evaluate(() => document.documentElement.scrollHeight); y = Math.max(0, Math.round(y)); h = Math.min(Math.round(h), H - y);
  const f = `site/${id}-${ten_}.png`; await p.screenshot({ path: join(KHO, f), fullPage: true, clip: { x: 0, y, width: 430, height: h } }); return { f, y, cao: Math.round(h * DPR) }; };
const hop = (p, sel) => p.evaluate((s) => [...document.querySelectorAll(s)].map((e) => { const b = e.getBoundingClientRect(); return { x: b.left, y: b.top + scrollY, w: b.width, h: b.height, chu: e.innerText }; }), sel);
const KHUNG_DT = 1910, KHUNG_UI = 1925;   // chiều cao (px ảnh) lọt khung điện thoại showreel.html (PH/sc) / khung trang ui.html (h/SC)
const kepCuon = (v, cao, khung) => Math.round(Math.max(0, Math.min(v, cao - khung)));

let tap;
const nenAnh = taiAnh(ngach), chung = { id, may: MAY, mau, ngon_ngu: 'en', giong: false, goc: GOC, ngach, tai_san: { nen: [nenAnh], nen_nguon: [pexelsTrang(ngach)] } };
try {
  if (mau === 'site-showreel') {
    const p = await den(`${SITE}/guides/${ngach}-ad-hooks`);
    // số guide: "N buyer conversations and N competitor ads" (vài guide viết "conversions", vài guide không có số QC) — đọc đúng cái trang có, không bịa phần thiếu
    const txt = await p.evaluate(() => document.body.innerText), soCv = /([\d,]+) buyer conver(?:sations|sions)/.exec(txt), soQc = /([\d,]+) competitor ads/.exec(txt);
    if (!soCv) throw new Error(`guide ${ngach}: không thấy "N buyer conversations"`);
    const so = [null, soCv[1], soQc?.[1] ?? null];
    const hooks = await hop(p, '.hook'), [hk] = await hop(p, '#hooks'), [who] = await hop(p, '#who'), [doubts] = await hop(p, '#doubts');
    const nBuyer = who && doubts ? (await hop(p, 'h3')).filter((e) => e.y > who.y && e.y < doubts.y).length : 0;
    if (hooks.length < 3 || !hk) throw new Error(`guide ${ngach}: ${hooks.length} hook / không có #hooks`);
    const tren = await chup(p, 'tren', 0, 2400), top = hk.y - 30, cuoi = hooks.at(-1);
    const hk3 = await chup(p, 'hook', top, Math.min(2400, cuoi.y + cuoi.h + 60 - top));
    const p2 = await den(`${SITE}/`), homeA = await chup(p2, 'home', 0, 1600);
    const o = hooks.slice(0, 3).map((e) => [Math.round((e.y - hk3.y) * DPR), Math.round(e.h * DPR)]), cu = o.map(([y]) => kepCuon(y - 550, hk3.cao, KHUNG_DT));
    const conv = Number(so[1].replace(/,/g, '')), qc = so[2];
    tap = { ...chung, trang: 'showreel.html', nguon: `${SITE}/guides/${ngach}-ad-hooks + ${SITE}/ (chụp + đo DOM ${homNay})`,
      su_that: `Shows AngleBrief's free ${TEN} ad guide inside a phone: ${so[1]} real buyer conversations read${qc ? ` plus ${qc} competitor ads` : ''}, ${hooks.length} hooks to test${nBuyer ? `, ${nBuyer} buyer types` : ''}, the doubts to answer. The guide is free.`,
      mo_ta: `We read ${so[1]} buyer conversations${qc ? ` and ${qc} competitor ads` : ''} in the ${ten} niche to see who buys, what makes them hesitate and which hooks are worth testing. The full ${ten} guide with ${hooks.length} hooks is free on AngleBrief.`,
      tai_san: { ...chung.tai_san, anh: { tren: tren.f, hook: hk3.f, home: homeA.f } },
      cau: [
        { chu: 'open', giay: 3.2, canh: { loai: 'mo', anh: 'tren', chu: `Running ${TEN} ads?`, cuon: [0, 260] } },
        { chu: 'number', giay: 3.4, canh: { loai: 'so', anh: 'tren', so: conv, sau: 'real buyer conversations, read', ...(qc ? { phu: `+ ${qc} competitor ads` } : {}), cuon: [260, kepCuon(1500, tren.cao, KHUNG_DT)] } },
        { chu: 'hooks', giay: 3.0, canh: { loai: 'chu', anh: 'hook', chu: 'Then we write the hooks that stop the scroll.', cuon: [0, kepCuon(300, hk3.cao, KHUNG_DT)] } },
        ...o.map((v, i) => ({ chu: `hook ${i + 1}`, giay: 3.6, canh: { loai: 'hook', anh: 'hook', cuon: [cu[i]], o: v, so_thu: `HOOK ${i + 1} / ${hooks.length}` } })),
        { chu: 'chips', giay: 3.2, canh: { loai: 'chip', anh: 'hook', cuon: [cu[2], kepCuon(cu[2] + 1450, hk3.cao, KHUNG_DT)], ds: [`${hooks.length} hooks to test`, ...(nBuyer ? [`${nBuyer} buyer types`] : []), 'The doubts to answer', 'Free guide'] } },
        { chu: 'end', giay: 4.2, canh: { loai: 'ket', anh: 'home', chu: 'Your niche is probably already here.', url: 'anglebrief.net/guides', phu: `${SO.ngach} niches · reports from $${SO.gia} · one-time`, cuon: [0, 120] } },
      ] };
  } else if (mau === 'poster-trailer') {
    const khac = xao(guides.filter((n) => n !== ngach)).slice(0, 3), ds = [G, ...(await Promise.all(khac.map(docGuide)))];
    const ngan = (g) => g.hooks.filter((h) => h.length <= 97).sort((a, b) => a.length - b.length)[0] ?? g.hooks[0];
    const anh = Object.fromEntries(ds.map((g) => [g.n, taiAnh(g.n)]));
    const tenDs = ds.slice(1).map((g) => chuNho(g.ten));
    tap = { ...chung, trang: 'trailer.html', nhac: 'manh', nguon: `Số + giá: ${SITE}/ (đọc ${homNay}). Ảnh + hook: guide ${ds.map((g) => g.n).join(', ')} (nguyên văn).`,
      su_that: `Poster-style trailer for AngleBrief: buyer research across ${SO.ngach} niches (${ds.map((g) => g.ten).join(', ')} and more), real buyer conversations read, hooks quoted from real guides, reports $${SO.gia} one-time, ${SO.hoan}-day refund. Main niche of this video: ${TEN}.`,
      mo_ta: `AngleBrief reads real buyer conversations across ${SO.ngach} niches, from ${ten} to ${tenDs.slice(0, -1).join(', ')} and ${tenDs.at(-1)}, and turns them into hooks you can test. Reports from $${SO.gia}, one-time, with a ${SO.hoan}-day refund.`,
      tai_san: { ...chung.tai_san, anh },
      cau: [
        { chu: 'slam', giay: 3.051, canh: { loai: 'dap', chu: ['STOP', 'GUESSING', 'WHAT', 'MAKES', 'BUYERS', 'CLICK.'], bang: 'REAL BUYER RESEARCH' } },
        { chu: '01', giay: 4.068, canh: { loai: 'buoc', so: '01', chu: 'PICK|YOUR NICHE', anh: ds.map((g) => g.n), nhan: ds.map((g) => g.ten.toUpperCase()), bang: `${SO.ngach} NICHES RESEARCHED` } },
        { chu: '02', giay: 4.068, canh: { loai: 'so', so: SO.conv, sau: 'buyer conversations, read', bang: 'WHO BUYS · WHY THEY HESITATE · WHAT TRIGGERS THE PURCHASE', bang2: 'RANKED BY HOW OFTEN BUYERS RAISE THEM', tieu: ['02', 'READ IT ALL'] } },
        { chu: '03', giay: 4.068, canh: { loai: 'buoc', nen: 'muc', so: '03', chu: 'RUN HOOKS|THAT LAND', cau: ds.slice(0, 3).map((g) => { const h = ngan(g); return /^[“"]/.test(h) ? h : `“${h}”`; }), bang: 'HOOKS QUOTED FROM REAL GUIDES' } },
        { chu: 'price', giay: 3.559, canh: { loai: 'gia', gia: `$${SO.gia}`, the: ['ONE-TIME', 'INSTANT ACCESS', `${SO.hoan}-DAY REFUND`], bang: 'NO SUBSCRIPTION' } },
        { chu: 'end', giay: 4.068, canh: { loai: 'ket', chu: 'AngleBrief', url: 'anglebrief.net', phu: `Free guides · ${SO.ngach} niches`, bang: 'STOP GUESSING' } },
      ] };
  } else {
    const p = await den(`${SITE}/`), nutHome = (await hop(p, 'a.btn[href="/reports"]')).find((e) => e.y > 150 && e.y + e.h < 900 && e.w > 0);   // y > 150 css: bỏ nút trên thanh đầu trang
    if (!nutHome) throw new Error('trang chủ: không thấy nút a.btn[href="/reports"] trong màn đầu');
    const homeA = await chup(p, 'home', 0, 1600);
    const p2 = await den(`${SITE}/reports`), the = (await hop(p2, `a[href="/r/${ngach}"]`)).filter((e) => e.w > 0).sort((a, b) => b.w * b.h - a.w * a.h)[0];
    if (!the) throw new Error(`/reports: không thấy thẻ a[href="/r/${ngach}"]`);
    const rTop = Math.max(0, the.y - 4500), rep = await chup(p2, 'reports', rTop, the.y + the.h + 900 - rTop);
    const theY = Math.round((the.y - rTop) * DPR);
    const p3 = await den(`${SITE}/r/${ngach}`), nut = (await hop(p3, 'a,button')).find((e) => /^Get the report/.test(e.chu.trim()) && e.w > 0);
    if (!nut) throw new Error(`/r/${ngach}: không thấy nút "Get the report"`);
    const repA = await chup(p3, 'report', 0, Math.max(1100, nut.y + nut.h + 500)), nutY = Math.round(nut.y * DPR);
    const px = (e, y) => [Math.round(e.x * DPR), y ?? Math.round(e.y * DPR), Math.round(e.w * DPR), Math.round(e.h * DPR)];
    const vien = `Running ${TEN} ads?|See what makes buyers click.`;
    tap = { ...chung, trang: 'ui.html', nguon: `Ảnh chụp + toạ độ đo DOM ${homNay}: ${SITE}/ (nút Browse reports), /reports (thẻ ${ngach}), /r/${ngach} (nút ${nut.chu.trim()}).`,
      su_that: `Screen walkthrough of anglebrief.net: homepage, the reports list, the ${TEN} buyer report (who buys, why they hesitate, hooks to test), then the Get the report button ($${SO.gia} one-time, ${SO.hoan}-day refund).`,
      mo_ta: `Pick your niche, open the report and see the buyer types, doubts and hooks behind the ${ten} market. Built from real buyer conversations, $${SO.gia} one-time with a ${SO.hoan}-day refund.`,
      tai_san: { ...chung.tai_san, anh: { home: homeA.f, reports: rep.f, report: repA.f } },
      cau: [
        { chu: 'open', giay: 2.0, canh: { loai: 'vien', chu: vien } },
        { chu: 'home', giay: 3.0, canh: { loai: 'trang', anh: 'home', cuon: [0, 0], bam: px(nutHome), bam_luc: 2.2 } },
        { chu: 'reports', giay: 4.4, canh: { loai: 'trang', anh: 'reports', cuon: [0, kepCuon(theY - 675, rep.cao, KHUNG_UI)], bam: px(the, theY), bam_luc: 3.7 } },
        { chu: 'report', giay: 3.2, canh: { loai: 'trang', anh: 'report', cuon: [0, kepCuon(nutY - 1100, repA.cao, KHUNG_UI)], bam: px(nut, nutY), bam_luc: 2.4 } },
        { chu: 'buy', giay: 2.6, canh: { loai: 'nut', chu: nut.chu.trim().split('\n')[0], sau: '✓ Instant access', bam_luc: 0.9 } },
        { chu: 'end', giay: 3.0, canh: { loai: 'ket', chu: 'AngleBrief', url: 'anglebrief.net' } },
        { chu: 'loop', giay: 0.9, canh: { loai: 'vien', chu: vien } },
      ] };
  }
} finally { if (trinh) await trinh.b.close(); }

// ---------- 3b. câu móc QC thật + tiêu đề AI ----------
const K = khoHook(MAY), khoa = (s) => sachHook(s).replace(/\p{Extended_Pictographic}/gu, '').replace(/\s+/g, ' ').trim();
const hookVideo = sqlBox(`SELECT coalesce(string_agg(v.dang->'hook'->>'qc', ',' ORDER BY v.id DESC), '') FROM xv_may_video v JOIN xv_may m ON m.id = v.may_id WHERE m.ma = ${q1(MAY)} AND v.slug <> ${q1(id)};`).split(',').filter(Boolean);
const daHook = new Set([...(K.da_dung ?? []).map(String), ...hookVideo]);
// KHO CẠN (17/12/2026: 24 câu đã dùng hết → máy lấy lại đúng câu của tập liền trước, hai tiêu đề cùng 5 chữ đầu): dùng lại thì bỏ câu của 10 video gần nhất,
// xếp câu ít lần dùng nhất lên trước
const ganDay = new Set(hookVideo.slice(0, 10)), soLan = (h) => hookVideo.filter((x) => x === String(h.id)).length;
const LA_TINH = (s) => !/[\u0370-\u03FF\u0400-\u052F\u0590-\u06FF\u0900-\u0DFF\u0E00-\u0E7F\u3040-\u30FF\u3400-\u9FFF\uAC00-\uD7AF]/.test(s);
const ungHook = [...(K.qc_goc ?? []), ...(K.nhom ?? [])].map((h) => ({ ...h, goc: khoa(h.chu) })).filter((h) => h.goc.length >= 15 && h.goc.length <= 110 && !/\d/.test(h.goc) && LA_TINH(h.goc));
const moiHook = ungHook.filter((h) => !daHook.has(String(h.id)));
if (!ungHook.length) throw new Error(`kho hook ${MAY} rỗng (may-dung --kho-hook)`);
const tenGan = sqlBox(`SELECT coalesce(json_agg(t), '[]') FROM (SELECT v.dang->>'title' AS t FROM xv_may_video v JOIN xv_may m ON m.id = v.may_id WHERE m.ma = ${q1(MAY)} AND v.slug <> ${q1(id)} AND v.dang->>'title' IS NOT NULL ORDER BY v.id DESC LIMIT 80) x;`);
const khac = JSON.parse(tenGan || '[]').filter(Boolean);
const loiTen = (ten_, h) => { const l = [...loiHook([ten_], h.goc)];
  if (ten_.length < 25 || ten_.length > 100) l.push(`length ${ten_.length}, must be 25-100 characters`);
  if (/\d/.test(ten_)) l.push('no digits at all'); if (/[—–]/.test(ten_)) l.push('no em dash or en dash'); if (CHU_VIET.test(ten_)) l.push('English only');
  if (!/[?!]/.test(ten_)) l.push('needs a "?" or "!"'); if (!new RegExp(TEN.split(/\s+/)[0], 'i').test(ten_)) l.push(`must name the niche "${TEN}"`);
  const k = khuonTrung(ten_, khac); if (k) l.push(`same skeleton as an existing channel title ("${k}"), write a structurally different title`);
  const dau4 = (x) => String(x).toLowerCase().replace(/[^\p{L}\p{N}\s]+/gu, ' ').trim().split(/\s+/).slice(0, 4).join(' ');
  const cungDau = khac.find((x) => dau4(x) === dau4(ten_)); if (cungDau) l.push(`opens with the same four words as an existing title ("${cungDau}"), start differently`);
  return l; };
const dungLai = () => { const c = ungHook.filter((h) => !ganDay.has(String(h.id))); return (c.length ? c : ungHook).sort((a, b) => soLan(a) - soLan(b) || (b.ngay ?? 0) - (a.ngay ?? 0)); };
if (!moiHook.length) console.log(`  ⚠ kho hook ${MAY} đã dùng hết ${ungHook.length} câu — dùng lại câu ít dùng nhất, chừa 10 video gần nhất (làm đầy kho: may-dung --kho-hook)`);
const hooks5 = xao((moiHook.length ? moiHook.sort((a, b) => (b.ngay ?? 0) - (a.ngay ?? 0)) : dungLai()).slice(0, 8)).slice(0, 5);
const SYS = `You write ONE title for a short vertical video posted by AngleBrief (buyer research reports for advertisers) on Facebook.
Build the title on ONE hook from the HOOK LIST (opening lines of real long-running ads): keep its core phrase intact (same words, same order) and at least 40% of its words, then tie it to this video's niche. It must read as natural English.
The title must make a media buyer stop scrolling: open a curiosity gap, a concrete buyer pain, or a tense situation they recognise (a question they can't answer yet, a mistake they may be making). Never a bland pitch or product label such as "X insight can sharpen your creative" or "Try our free guide".
Hard rules: 25-100 characters. Include "?" or "!". No digits. No dashes, no emoji, no hashtags. Name the niche. Never claim results, numbers or facts not in VIDEO FACTS. Structurally different from every RECENT TITLE (different opening and sentence shape, never 5+ words in a row from one).
Return JSON {"chon": <hook index>, "title": "<title>"}.`;
const tinAi = `VIDEO FACTS\n${tap.su_that}\n\nHOOK LIST\n${hooks5.map((h, i) => `${i}. "${h.goc}"`).join('\n')}\n\nRECENT TITLES\n${khac.slice(0, 40).map((x) => `- ${x}`).join('\n')}`;
let viet = null, loiCuoi = '', chi = 0, mo = null;
for (let lan = 0; lan < 3 && !viet; lan++) {
  const r = await goiAi({ viec: `anglebrief-tieu-de-${mau}`, model: MO_HINH.sonnet, system: SYS, noi_dung: loiCuoi ? `${tinAi}\n\nYour previous title failed: ${loiCuoi}. Fix it.` : tinAi, max_tokens: 400,
    schema: { type: 'object', required: ['chon', 'title'], properties: { chon: { type: 'integer' }, title: { type: 'string' } } } }, { lan: 2 });
  chi += Number(r.chi_usd) || 0; mo = r.model;
  const kq = typeof r.kq === 'string' ? JSON.parse(r.kq.slice(r.kq.indexOf('{'), r.kq.lastIndexOf('}') + 1)) : r.kq, h = hooks5[kq?.chon], ten_ = String(kq?.title ?? '').trim();
  if (!h) { loiCuoi = 'bad hook index'; continue; }
  const l = loiTen(ten_, h); if (l.length) { loiCuoi = `"${ten_}": ${l.join('; ')}`; continue; }
  viet = { title: ten_, h };
}
if (!viet) { console.log(`⚠ ${MAY} [${mau}]: AI viết tiêu đề hỏng 3 lần — ${loiCuoi}`); process.exit(1); }
tap.tieu_de = viet.title; tap.hook = { qc: String(viet.h.id), goc: viet.h.goc, ngay: viet.h.ngay, page: viet.h.page };
tap.may_viet = { model: mo, luc: new Date().toISOString(), chi_usd: chi };
if (/[—–]/.test(JSON.stringify([tap.tieu_de, tap.mo_ta]))) throw new Error('chữ đăng có gạch dài (luật chữ public)');
if (co('xem')) { console.log(JSON.stringify(tap, null, 1)); process.exit(0); }

// ---------- 4. dựng + nạp ----------
const tep = join(DIR, 'tap', `${id}.json`); mkdirSync(dirname(tep), { recursive: true }); writeFileSync(tep, JSON.stringify(tap, null, 1) + '\n');
const chay = (f, args) => { const r = spawnSync(process.execPath, [join(DIR, f), ...args], { encoding: 'utf8', maxBuffer: 64 << 20 }); if (r.status) { console.log(`⚠ ${MAY}: ${f} hỏng — ${(r.stderr || r.stdout).trim().split('\n').slice(-3).join(' | ')}`); process.exit(1); } return r.stdout.trim().split('\n'); };
const d = chay('dung.mjs', [tep]);
if (co('khong-nap')) { console.log(`✓ dựng ${id} (chưa nạp): ${d.at(-1)}`); process.exit(0); }
const n = chay('nap.mjs', [tep, tap.mo_ta]);
console.log(`✓ tập mới ${MAY} [${mau}]: "${tap.tieu_de}" · ngách ${ngach} · hook ${/^(yt|kenh):/.test(tap.hook.qc) ? `${tap.hook.page} ${Number(tap.hook.ngay).toLocaleString('vi-VN')} lượt xem` : `QC ${tap.hook.page} chạy ${tap.hook.ngay} ngày`} · chữ $${chi.toFixed(4)} · ${n.at(-1)}`);
