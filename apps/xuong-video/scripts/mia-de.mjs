#!/usr/bin/env node
// MÁY SINH ĐỀ MIA CALLOWAY (persona Page người thật xem phim ngắn) — anh 04/12/2026 "tập trung các máy riêng về 1 mối hết":
// trước đây Mia đi "đường riêng" (kieu-sx.json › _kho.duong_rieng): đề Reel / ảnh đời thường do người viết tay vào mau/may/mia-*.json rồi nạp,
// nên khi không ai viết thì kho cạn và Tài sản › Kênh nội dung báo "Hết bài". Giờ sx-may.mjs (lượt --het) gọi máy này đúng số thiếu Phòng Nội dung đếm.
//
//   node scripts/mia-de.mjs --nen facebook:2,fb_anh:1 [--xem]
//
// facebook = Reel cắt cảnh 9s FREE (kieu_sx reel_canh9_free) từ PHIM THẬT chưa dùng trong etp.thu_vien_phim (en, reelshort / netshort, chính sách safe|medium).
// fb_anh   = ảnh đời thường sinh AI (kieu_sx anh_doi_thuong, sx-bai.mjs › lamAnhDoiThuong dựng).
// Chữ: MỘT cổng AI nhà (spy /api/ai, Haiku), học giọng từ các đề Mia đã đăng (mau/may/mia-*.json), qua đúng thước persona của Phòng Nội dung
// (cty cham-dang.mjs › loiChuPersona) — hỏng thì viết lại một lần, vẫn hỏng thì bỏ đề đó. Nạp: may-dung.mts --may mia-calloway --nap (box3).
// Sau đó sx-may.mjs dựng tệp (Reel / ảnh) rồi Phòng Nội dung chấm như mọi bài. In dòng tổng cho sx-may đọc: "sinh kho mia-calloway: x/y đề, Z₫".
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { nhapCty } from '../src/lib/xuong-video/cty.mjs';
const { loiChuPersona } = await nhapCty('worker/cham-dang.mjs');

const MA = 'mia-calloway', BOX = 'root@167.233.241.16', D = path.dirname(new URL(import.meta.url).pathname);
const ag = process.argv.slice(2), lay = (k) => { const i = ag.indexOf(k); return i >= 0 ? ag[i + 1] ?? null : null; };
const VND_USD = 3250;

const docKhoa = (t) => { try { return readFileSync(t, 'utf8').match(/^CONG_AI_KEY=(.*)$/m)?.[1]?.replace(/["']/g, '').trim() || null; } catch { return null; } };
const KHOA = process.env.CONG_AI_KEY || docKhoa('/root/.secrets/spy.env') || docKhoa(`${homedir()}/.secrets/cong-ai.env`);
const URL_CONG = process.env.CONG_AI_URL || (existsSync('/root/.secrets/spy.env') ? 'http://127.0.0.1:3850/api/ai' : 'https://spy.on.tc/api/ai');

let soGoi = 0;
function psql(sql) {
  const ten = `mia-de-${process.pid}-${++soGoi}.sql`, t = `/tmp/${ten}`;
  writeFileSync(t, sql); execFileSync('scp', ['-q', t, `${BOX}:${t}`], { timeout: 120_000 });
  return execFileSync('ssh', [BOX, `cd /opt/earns-marketing-os-v2 && set -a; . ./.env.production; set +a; psql "$DATABASE_URL" -qtAf ${t}; rm -f ${t}`], { encoding: 'utf8', timeout: 120_000 }).trim();
}
const ngayVN = (them = 0) => new Date(Date.now() + 7 * 3600e3 + them * 864e5).toISOString().slice(0, 10);
const ddmm = (n) => n.slice(8, 10) + n.slice(5, 7);

/** "facebook:2,fb_anh:1" → { facebook: 2, fb_anh: 1 } (nền có hậu tố trang — facebook:597 — gộp về nền gốc). Thuần. */
export function docNen(s) {
  const ra = {};
  for (const p of String(s ?? '').split(',').map((x) => x.trim()).filter(Boolean)) {
    const m = /^([a-z_]+)(?::\d+)?:(\d+)$/.exec(p); if (!m) continue;
    ra[m[1]] = Math.max(ra[m[1]] ?? 0, Number(m[2]));
  }
  return ra;
}

async function goiAi(viec, system, content, schema, max_tokens = 1500) {
  if (!KHOA) throw new Error('thiếu CONG_AI_KEY (~/.secrets/cong-ai.env)');
  const r = await fetch(URL_CONG, { method: 'POST', headers: { authorization: `Bearer ${KHOA}`, 'content-type': 'application/json' },
    body: JSON.stringify({ viec, model: 'claude-haiku-5-5', max_tokens, system, messages: [{ role: 'user', content }], schema }) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || j.kq == null) throw new Error(`cổng AI ${r.status}: ${JSON.stringify(j).slice(0, 200)}`);
  return { kq: typeof j.kq === 'string' ? JSON.parse(j.kq) : j.kq, vnd: Math.round((Number(j.chi_usd) || 0) * VND_USD) };
}

const mau = (f) => { try { return JSON.parse(readFileSync(path.join(D, '..', 'mau', 'may', f), 'utf8')); } catch { return []; } };
const GIONG = `You write Facebook posts as Mia Calloway, a real woman in her late 20s who binge-watches short drama series on her phone.
Voice: all lowercase, casual, first person, 1-3 short sentences, like a friend texting. No hashtags, no emojis, no links, no ad phrases
(never: watch now, click here, link in bio, don't miss, check it out, swipe up, limited time, free now, sign up, join now, best ever, must watch, you need to, trust me).
Title + description together must stay under 260 characters. Never repeat the title at the start of the description.`;

const loiDe = (d) => loiChuPersona(d.title, d.description);

async function vietLai(viec, system, content, schema, kiem) {
  let tien = 0, kq = null, loi = [];
  for (let lan = 0; lan < 2; lan++) {
    const r = await goiAi(viec, system, lan ? `${content}\n\nYour previous answer broke these rules, fix them: ${loi.join('; ')}` : content, schema); tien += r.vnd;
    kq = r.kq; loi = kiem(kq); if (!loi.length) break;
  }
  return { kq, loi, tien };
}

/** Phim thật chưa Mia dùng: en, reelshort / netshort (tai-tap.py tải được), chính sách an toàn. */
function phimMoi(n) {
  const ra = psql(`SELECT coalesce(json_agg(x), '[]') FROM (
    SELECT p.content_id AS id, p.ten FROM etp.thu_vien_phim p
    WHERE p.locale = 'en' AND p.chinh_sach IN ('safe','medium') AND coalesce(p.ten,'') <> ''
      AND (p.url LIKE 'https://netshort.com/%' OR p.url LIKE 'https://www.netshort.com/%' OR p.url LIKE 'https://www.reelshort.com/%')
      AND p.content_id::text NOT IN (SELECT v.dang->>'phim' FROM xv_may_video v JOIN xv_may m ON m.id = v.may_id WHERE m.ma = '${MA}' AND v.dang->>'phim' IS NOT NULL)
    ORDER BY random() LIMIT ${Number(n)}) x;`);
  return JSON.parse(ra || '[]');
}
/** Chủ đề đời thường Mia đã dùng gần đây — đưa AI để không lặp. */
function chuDeCu() {
  return JSON.parse(psql(`SELECT coalesce(json_agg(c), '[]') FROM (SELECT v.chu_de AS c FROM xv_may_video v JOIN xv_may m ON m.id = v.may_id
    WHERE m.ma = '${MA}' AND v.dang->>'dang_bai' = 'fb_anh' ORDER BY v.id DESC LIMIT 40) x;`) || '[]');
}

async function deReel(n, ngay) {
  const ds = phimMoi(n); if (!ds.length) return { de: [], tien: 0, loi: ['hết phim en reelshort/netshort an toàn chưa dùng'] };
  const vd = mau('mia-reel-1911.json').slice(0, 4).map((x) => ({ phim: x.chu_de.replace(/^Reel phim ngắn · /, ''), y: x.dang.y, title: x.dang.title, description: x.dang.description }));
  const schema = { type: 'object', additionalProperties: false, required: ['bai'], properties: { bai: { type: 'array', items: { type: 'object', additionalProperties: false,
    required: ['id', 'y', 'title', 'description'], properties: { id: { type: 'integer' }, y: { type: 'string' }, title: { type: 'string' }, description: { type: 'string' } } } } } };
  const de = [], loi = []; let tien = 0;
  const content = `Write one Reel post per short drama below. Each Reel is a 9-second clip of the series; the full series is free (link goes in the first comment).
Guess the story only from the title — stay vague on details you cannot know, focus on the feeling of the premise.
"y": one short Vietnamese line saying what the hook is (internal note). "title": under 50 chars. "description": 1-3 sentences, end with a soft mention that it is free in the comments.
Examples of her past posts:\n${JSON.stringify(vd, null, 1)}\n\nSeries (id, title):\n${ds.map((p) => `${p.id}: ${p.ten}`).join('\n')}`;
  const r = await vietLai('mia-de-reel', GIONG, content, schema, (kq) => (kq.bai ?? []).flatMap((b) => loiDe(b).map((l) => `${b.id}: ${l}`)));
  tien += r.tien;
  for (const p of ds) {
    const b = (r.kq?.bai ?? []).find((x) => Number(x.id) === Number(p.id)); if (!b) { loi.push(`phim ${p.id}: AI không viết`); continue; }
    const l = loiDe(b); if (l.length) { loi.push(`phim ${p.id}: ${l.join(', ')}`); continue; }
    de.push({ slug: `mia-${ddmm(ngay)}-reel-${p.id}`, chu_de: `Reel phim ngắn · ${p.ten}`, de: {}, dang: { y: b.y, loai: 'anh', phim: Number(p.id), title: b.title, anh_ai: true,
      gio_tu: '20:00', dang_tu: ngay, dang_den: ngayVN(6), persona: true, dang_bai: 'facebook', kieu_sx: 'reel_canh9_free',
      binh_luan: 'the whole series is free here', description: b.description } });
  }
  return { de, tien, loi };
}

async function deDoiThuong(n, ngay) {
  const vd = mau('mia-doi-thuong-1911.json').slice(0, 4).map((x) => ({ chu_de: x.chu_de.replace(/^Đời thường · /, ''), y: x.dang.y, title: x.dang.title, prompt: x.dang.prompt, description: x.dang.description }));
  const schema = { type: 'object', additionalProperties: false, required: ['bai'], properties: { bai: { type: 'array', items: { type: 'object', additionalProperties: false,
    required: ['chu_de', 'y', 'title', 'prompt', 'description'], properties: { chu_de: { type: 'string' }, y: { type: 'string' }, title: { type: 'string' }, prompt: { type: 'string' }, description: { type: 'string' } } } } } };
  const content = `Write ${n} everyday-life photo posts for her page: small moments of her day that tie back to her short-drama habit (no specific series name).
"chu_de": short Vietnamese topic. "y": one short Vietnamese line (internal note). "title": under 40 chars.
"prompt": English image prompt — one concrete scene, no people or faces visible, natural phone photo, real light.
"description": 1-3 sentences.
Do NOT reuse these recent topics: ${JSON.stringify(chuDeCu())}
Examples of her past posts:\n${JSON.stringify(vd, null, 1)}`;
  const r = await vietLai('mia-de-doi-thuong', GIONG, content, schema, (kq) => (kq.bai ?? []).flatMap((b, i) => loiDe(b).map((l) => `#${i + 1}: ${l}`)));
  const de = [], loi = [];
  for (const b of (r.kq?.bai ?? []).slice(0, n)) {
    const l = loiDe(b); if (l.length || !b.prompt) { loi.push(`${b.chu_de}: ${l.join(', ') || 'thiếu prompt'}`); continue; }
    const h = createHash('sha1').update(b.chu_de + b.description).digest('hex').slice(0, 6);
    de.push({ slug: `mia-${ddmm(ngay)}-doi-thuong-${h}`, chu_de: `Đời thường · ${b.chu_de}`, de: {}, dang: { y: b.y, loai: 'anh', phim: null, title: b.title, anh_ai: true,
      gio_tu: '08:00', prompt: b.prompt, dang_tu: ngay, dang_den: ngayVN(6), persona: true, dang_bai: 'fb_anh', description: b.description } });
  }
  return { de, tien: r.tien, loi };
}

async function main() {
  if (ag.includes('--tu-kiem')) {
    const a = (await import('node:assert')).strict;
    a.deepEqual(docNen('facebook:2,fb_anh:1'), { facebook: 2, fb_anh: 1 });
    a.deepEqual(docNen('facebook:597:3,facebook:1'), { facebook: 3 }, 'nền có hậu tố trang gộp về nền gốc, lấy số lớn');
    a.deepEqual(docNen(''), {}); a.deepEqual(docNen('rac'), {});
    a.ok(loiDe({ title: 'x', description: 'watch now, limited time' }).length, 'thước persona của Phòng Nội dung phải chặn chữ hô hào');
    console.log('mia-de: 5/5 ok'); return;
  }
  const can = docNen(lay('--nen')), xin = (can.facebook ?? 0) + (can.fb_anh ?? 0), ngay = ngayVN();
  if (!xin) { console.error('dùng: --nen facebook:N,fb_anh:M [--xem]'); process.exit(2); }
  let tien = 0; const de = [], loi = [];
  if (can.facebook) { const r = await deReel(can.facebook, ngay); de.push(...r.de); loi.push(...r.loi); tien += r.tien; }
  if (can.fb_anh) { const r = await deDoiThuong(can.fb_anh, ngay); de.push(...r.de); loi.push(...r.loi); tien += r.tien; }
  for (const l of loi) console.log(`✗ ${l}`);
  for (const d of de) console.log(`${ag.includes('--xem') ? '·' : '✓'} ${d.slug} [${d.dang.dang_bai}] ${d.dang.title} — ${d.dang.description}`);
  if (de.length && !ag.includes('--xem')) {
    const t = `/tmp/mia-de-${process.pid}.json`; writeFileSync(t, JSON.stringify(de));
    execFileSync('scp', ['-q', t, `${BOX}:${t}`], { timeout: 120_000 });
    const ra = execFileSync('ssh', [BOX, `cd /opt/earns-marketing-os-v2 && set -a; . ./.env.production; set +a; cd apps/xuong-video && NODE_OPTIONS=--conditions=react-server ../../node_modules/.bin/tsx scripts/may-dung.mts --may ${MA} --nap < ${t}; rm -f ${t}`], { encoding: 'utf8', timeout: 300_000 });
    console.log(`nạp: ${ra.trim().split('\n').pop().slice(0, 300)}`);
  }
  console.log(`sinh kho ${MA}: ${ag.includes('--xem') ? 0 : de.length}/${xin} đề, ${tien}₫`);
}
main().catch((e) => { console.error(`mia-de: ${e.message}`); process.exit(1); });
