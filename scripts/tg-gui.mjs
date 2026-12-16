#!/usr/bin/env node
// CỔNG GỬI TELEGRAM CHUNG có CHỐNG LẶP (anh 16/12/2026: "Sao tin tele cứ lặp đi lặp lại ?" → "Sửa gốc").
// Gốc: mỗi máy (chay-kenh, chay-so-kenh, kiem-kenh, tg-duyet, theo-doi-duyet…) tự curl thẳng api.telegram.org, không nơi nào nhớ đã báo gì,
// nên một lỗi chưa sửa được báo lại nguyên văn mỗi lượt (Astrolas thêm người: cùng 5 người + 3 tập mỗi sáng).
// Chạy TRÊN box3 (khoá ở /root/.secrets/mine-tg.env, không rời máy chủ): máy Mac gọi qua ssh, chữ tin đi stdin.
//   ssh root@167.233.241.16 node /opt/earns-marketing-os-v2/scripts/tg-gui.mjs [--html] [--topic <mã chủ đề> | --topic-tep <tệp json có .topic>] < tin.txt    → stdout JSON Telegram, hoặc {"ok":true,"bo_qua":"…"}
//   node scripts/tg-gui.mjs --tu-kiem
// LUẬT CHỐNG LẶP: MỘT bản duy nhất ở repo cty worker/chong-lap.mjs (box3 /opt/cty/worker/chong-lap.mjs), dùng chung với cổng cty tg-phong.mjs — trước đây chép hai bản đã lệch
// (bản này không nhận dòng lỗi bọc thẻ HTML). Đổi luật thì sửa tệp đó. deploy.sh (scripts/check-tg-cong.mjs) dừng khi box3 thiếu tệp. Muốn báo lại một lỗi đã báo: --ep.
// Sổ đã gửi: /var/lib/tg-gui/da-gui.json (khoá dòng → lúc gửi), tự bỏ mục quá 7 ngày.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';

export const CHONG_LAP = process.env.CHONG_LAP_TEP || '/opt/cty/worker/chong-lap.mjs';
const SO = process.env.TG_GUI_SO || '/var/lib/tg-gui/da-gui.json', ENV = '/root/.secrets/mine-tg.env';
let L = null, loiNap = null; try { L = await import(CHONG_LAP); } catch (e) { loiNap = e.message; }

if (process.argv.includes('--tu-kiem')) {
  const { strict: t } = await import('node:assert');
  t.ok(L, `nạp được luật chống lặp ${CHONG_LAP}: ${loiNap}`);
  const now = Date.now(), tin = '⚠ Astrolas bảng playlist tuần hỏng (mã 1):\n  at x (y.mjs:3:9)', a = L.locLap(tin, {}, now);
  t.equal(a.gui, tin); t.equal(L.locLap(tin.replace('mã 1', 'mã 2'), L.ghiSo({}, a.moi, now - 60_000), now).gui, null, 'cổng mos2 dùng đúng luật chung');
  console.log(`✓ tg-gui: chống lặp đạt (luật ${CHONG_LAP})`); process.exit(0);
}

let chu = ''; for await (const c of process.stdin) chu += c;
chu = chu.trimEnd(); if (!chu) { console.log('{"ok":false,"loi":"tin rỗng"}'); process.exit(1); }
const env = Object.fromEntries(readFileSync(ENV, 'utf8').split('\n').map((l) => l.match(/^\s*([A-Z_]+)=(.*)$/)).filter(Boolean).map((m) => [m[1], m[2].replace(/^["']|["']$/g, '')]));
let so = {}; try { so = JSON.parse(readFileSync(SO, 'utf8')); } catch { /* lần đầu */ }
const now = Date.now();
// luật chung không nạp được → VẪN gửi (tin lỗi không được mất) nhưng kêu to ngay trong tin
const { gui, moi } = L ? L.locLap(chu, so, now, '', process.argv.includes('--ep')) : { gui: `⚠ cổng Telegram: không nạp được luật chống lặp ${CHONG_LAP} (${loiNap}) — tin dưới gửi không lọc\n${chu}`, moi: [] };
if (!gui) { console.log(JSON.stringify({ ok: true, bo_qua: `mọi dòng lỗi đã báo trong ${L.LAP_NGAY} ngày qua` })); process.exit(0); }
const arg = (k) => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? process.argv[i + 1] : null; };
let topic = arg('topic'); if (!topic && arg('topic-tep')) try { topic = JSON.parse(readFileSync(arg('topic-tep'), 'utf8')).topic ?? null; } catch (e) { console.error(`⚠ tg-gui: không đọc được chủ đề ${arg('topic-tep')} (${e.message}) → gửi nhóm chung`); }
const than = { chat_id: env.TG_CHAT, text: gui.slice(0, 4096), link_preview_options: { is_disabled: true }, ...(topic ? { message_thread_id: Number(topic) } : {}), ...(process.argv.includes('--html') ? { parse_mode: 'HTML' } : {}) };
const r = await fetch(`https://api.telegram.org/bot${env.TG_BOT_TOKEN}/sendMessage`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(than) });
const j = await r.json().catch(() => ({ ok: false }));
if (j.ok && moi.length) { const d = SO.replace(/\/[^/]+$/, ''); if (!existsSync(d)) mkdirSync(d, { recursive: true }); writeFileSync(SO, JSON.stringify(L.ghiSo(so, moi, now))); }
console.log(JSON.stringify(j)); process.exit(j.ok ? 0 : 1);
