#!/usr/bin/env node
// CỔNG GỬI TELEGRAM CHUNG có CHỐNG LẶP (anh 16/12/2026: "Sao tin tele cứ lặp đi lặp lại ?" → "Sửa gốc").
// Gốc: mỗi máy (chay-kenh, chay-so-kenh, kiem-kenh, tg-duyet, theo-doi-duyet…) tự curl thẳng api.telegram.org, không nơi nào nhớ đã báo gì,
// nên một lỗi chưa sửa được báo lại nguyên văn mỗi lượt (Astrolas thêm người: cùng 5 người + 3 tập mỗi sáng).
// Chạy TRÊN box3 (khoá ở /root/.secrets/mine-tg.env, không rời máy chủ): máy Mac gọi qua ssh, chữ tin đi stdin.
//   ssh root@167.233.241.16 node /opt/earns-marketing-os-v2/scripts/tg-gui.mjs [--html] [--topic <mã chủ đề> | --topic-tep <tệp json có .topic>] < tin.txt    → stdout JSON Telegram, hoặc {"ok":true,"bo_qua":"…"}
//   node scripts/tg-gui.mjs --tu-kiem
// LUẬT CHỐNG LẶP: dòng LỖI (mở bằng ✗ ⚠ ❌ ⛔ 🔴 🚨, trừ dòng đầu là tiêu đề) đã gửi trong 7 ngày qua thì bỏ khỏi tin; tin có dòng lỗi mà mọi dòng lỗi đều
// đã báo rồi thì KHÔNG gửi. So khớp sau khi bỏ ngày / giờ / số (lỗi giống nhau khác mốc vẫn là một lỗi). Tin không có dòng lỗi (tập mới, đề xuất, bảng tuần) gửi nguyên.
// Muốn báo lại một lỗi đã báo: --ep. Sổ đã gửi: /var/lib/tg-gui/da-gui.json (băm dòng → lúc gửi), tự bỏ mục quá 7 ngày.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const NGAY_NHO = 7, SO = process.env.TG_GUI_SO || '/var/lib/tg-gui/da-gui.json', ENV = '/root/.secrets/mine-tg.env';
const LA_LOI = /^\s*[✗⚠❌⛔🔴🚨]/u;

/** Chuẩn hoá một dòng để so: bỏ ngày (2026-12-16, 16/12), giờ (07:35), mọi con số còn lại, khoảng trắng thừa. Thuần. */
export const chuan = (l) => String(l).replace(/\d{4}-\d{2}-\d{2}(T[\d:.]+Z?)?/g, '#').replace(/\b\d{1,2}[/:]\d{1,2}([/:]\d{2,4})?\b/g, '#').replace(/\d+([.,]\d+)?/g, '#').replace(/\s+/g, ' ').trim();
const bam = (l) => createHash('sha1').update(chuan(l)).digest('hex').slice(0, 16);

/** Lọc tin theo sổ đã gửi → { gui: chữ cần gửi | null (bỏ cả tin), moi: [băm dòng lỗi mới] }. Thuần: so = { <băm>: ms }, now = ms. */
export function loc(chu, so, now, ep = false) {
  const dong = String(chu).split('\n'), dau = dong[0], than = dong.slice(1), han = now - NGAY_NHO * 86_400_000;
  // Tiêu đề là lỗi mà thân không có dòng lỗi (thân là nhật ký / lý do: '⚠ … hỏng (mã 1):\n<log>', '🔴 kênh · nền: N ngày không đăng\nLý do: …') → khoá = tiêu đề.
  const loi = than.filter((l) => LA_LOI.test(l)), dauLaLoi = LA_LOI.test(dau) && !loi.length;
  if (ep || (!loi.length && !dauLaLoi)) return { gui: chu, moi: [...loi, ...(dauLaLoi ? [dau] : [])].map(bam) };
  if (dauLaLoi) { const b = bam(dau); return so[b] > han ? { gui: null, moi: [] } : { gui: chu, moi: [b] }; }
  const giu = than.filter((l) => !LA_LOI.test(l) || !(so[bam(l)] > han));
  const moi = giu.filter((l) => LA_LOI.test(l)).map(bam);
  if (!moi.length) return { gui: null, moi: [] };
  const bo = loi.length - moi.length;
  return { gui: [dau, ...giu, ...(bo ? [`(bỏ ${bo} dòng đã báo trong ${NGAY_NHO} ngày qua)`] : [])].join('\n'), moi };
}

if (process.argv.includes('--tu-kiem')) {
  const { strict: t } = await import('node:assert'), now = Date.parse('2026-12-17T00:35:00Z');
  const hom = '⚠ Astrolas thêm người 2026-12-16:\n✗ drake (Drake): Astrotheme 200 — không đọc được giờ sinh\n✗ adele (Adele): Astrotheme 200 — không đọc được giờ sinh';
  const a = loc(hom, {}, now); t.equal(a.gui, hom, 'lần đầu gửi nguyên'); t.equal(a.moi.length, 2);
  const so = Object.fromEntries(a.moi.map((b) => [b, now - 86_400_000]));
  t.equal(loc(hom.replace('2026-12-16', '2026-12-17'), so, now).gui, null, 'hôm sau cùng lỗi, khác ngày → không gửi');
  const them = loc(hom + '\n✗ jungkook (Jungkook): Astrotheme 200 — không đọc được giờ sinh', so, now);
  t.match(them.gui, /jungkook/); t.doesNotMatch(them.gui, /drake/); t.match(them.gui, /bỏ 2 dòng/); t.equal(them.moi.length, 1, 'chỉ dòng lỗi mới');
  t.equal(loc(hom, Object.fromEntries(a.moi.map((b) => [b, now - 8 * 86_400_000])), now).gui, hom, 'quá 7 ngày → báo lại');
  t.equal(loc(hom, so, now, true).gui, hom, '--ep gửi nguyên');
  const tap = '✓ tập mới astrolas-2026-12-16: Leo Rising\n  ~1.200₫ · Studio › Máy'; t.equal(loc(tap, so, now).gui, tap, 'tin không có dòng lỗi gửi nguyên');
  const motDong = '⚠ Astrolas: hết tập trong kho máy viết — cần thêm người / mốc / chuyện', b1 = loc(motDong, {}, now);
  t.equal(b1.gui, motDong); t.equal(loc(motDong, Object.fromEntries(b1.moi.map((b) => [b, now - 3_600_000])), now).gui, null, 'tin một dòng lỗi lặp → không gửi');
  const dung = (n, d) => `🔴 Orbiball · youtube: ${n} ngày không đăng (bài cuối ${d}/12)\nLý do: chờ cặp video`, b2 = loc(dung(2, 14), {}, now);
  t.equal(b2.moi.length, 1, 'tiêu đề lỗi + thân lý do → khoá tiêu đề');
  t.equal(loc(dung(3, 14), Object.fromEntries(b2.moi.map((b) => [b, now - 86_400_000])), now).gui, null, 'cùng kênh-nền hôm sau (số ngày tăng) → không gửi');
  const nk = '⚠ Astrolas bảng playlist tuần hỏng (mã 1):\n  at x (y.mjs:3:9)\nError: ETIMEDOUT', b3 = loc(nk, {}, now);
  t.equal(loc(nk.replace('mã 1', 'mã 2'), Object.fromEntries(b3.moi.map((b) => [b, now - 3_600_000])), now).gui, null, 'tiêu đề hỏng + nhật ký → lặp không gửi');
  t.equal(chuan('lượt 07:35 16/12 mã 3'), 'lượt # # mã #');
  console.log('✓ tg-gui: chống lặp đạt'); process.exit(0);
}

let chu = ''; for await (const c of process.stdin) chu += c;
chu = chu.trimEnd(); if (!chu) { console.log('{"ok":false,"loi":"tin rỗng"}'); process.exit(1); }
const env = Object.fromEntries(readFileSync(ENV, 'utf8').split('\n').map((l) => l.match(/^\s*([A-Z_]+)=(.*)$/)).filter(Boolean).map((m) => [m[1], m[2].replace(/^["']|["']$/g, '')]));
let so = {}; try { so = JSON.parse(readFileSync(SO, 'utf8')); } catch { /* lần đầu */ }
const now = Date.now(), { gui, moi } = loc(chu, so, now, process.argv.includes('--ep'));
if (!gui) { console.log(JSON.stringify({ ok: true, bo_qua: 'mọi dòng lỗi đã báo trong 7 ngày qua' })); process.exit(0); }
const arg = (k) => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? process.argv[i + 1] : null; };
let topic = arg('topic'); if (!topic && arg('topic-tep')) try { topic = JSON.parse(readFileSync(arg('topic-tep'), 'utf8')).topic ?? null; } catch (e) { console.error(`⚠ tg-gui: không đọc được chủ đề ${arg('topic-tep')} (${e.message}) → gửi nhóm chung`); }
const than = { chat_id: env.TG_CHAT, text: gui.slice(0, 4096), link_preview_options: { is_disabled: true }, ...(topic ? { message_thread_id: Number(topic) } : {}), ...(process.argv.includes('--html') ? { parse_mode: 'HTML' } : {}) };
const r = await fetch(`https://api.telegram.org/bot${env.TG_BOT_TOKEN}/sendMessage`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(than) });
const j = await r.json().catch(() => ({ ok: false }));
if (j.ok) { const han = now - NGAY_NHO * 86_400_000; for (const k of Object.keys(so)) if (!(so[k] > han)) delete so[k]; for (const b of moi) so[b] = now;
  if (!existsSync(SO.replace(/\/[^/]+$/, ''))) mkdirSync(SO.replace(/\/[^/]+$/, ''), { recursive: true }); writeFileSync(SO, JSON.stringify(so)); }
console.log(JSON.stringify(j)); process.exit(j.ok ? 0 : 1);
