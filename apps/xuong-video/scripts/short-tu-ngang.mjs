#!/usr/bin/env node
// REMIX VIDEO NGANG ĐÃ CÓ TRÊN YOUTUBE THÀNH SHORT — bước chung cho MỌI kênh nội dung (anh 11/12/2026: "đây là quy trình remix từ video ngang của Youtube có sẵn
// để tận dụng tính năng link sang", "chuẩn hoá quy trình này cho các kênh nội dung còn lại chạy tự động"). KHÔNG dựng, KHÔNG tải lên video mới nào:
//   1. video ngang (cham.kich rộng > cao) đã lên YouTube mà chưa đủ Short (sổ kieu-sx.json › _short_ngang). Remix là DẠNG BÀI RIÊNG (anh 11/12/2026): video đã có bản dọc
//      dựng sẵn (<slug>-reel) vẫn làm remix — bản dọc không có link sang video gốc, remix thì có
//   2. phụ đề YouTube có mốc giờ từng từ (yt-dlp) → câu đánh số → cổng AI chọn đoạn 15–50 giây + viết tiêu đề / mô tả; máy kiểm + soát đúng sai, sai thì viết lại.
//      Không góc, không hook QC (Phòng Nội dung chấm remix bằng cham-dang › doRemix). Video không có lời (Orbiball): đăng quá 2 ngày vẫn không có phụ đề → cắt theo mốc giờ, AI chỉ viết chữ
//   3. ghi LỆNH REMIX: một dòng máy đăng với dang.remix = { tu_dai, tu, den, chi_yt: true } trỏ về video gốc (video_url / khung hình = của chính video gốc)
//      → máy đăng (puzzle-books dang-br › moRemixYT) bấm Clips & Shorts trong YouTube Studio: YouTube tự cắt và tự gắn link sang video gốc. chi_yt = không lên nền khác.
//   node scripts/short-tu-ngang.mjs --het | --may <mã> [--slug <video ngang>] [--xem (chỉ in, không ghi)] [--so N] [--lam-lai <mã Short chưa đăng>] [--cham] | --tu-kiem
// tra-repo-ok: dán keo nội bộ — yt-dlp, cổng AI nhà, may-dung --nap/--xuat có sẵn.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { BOX, box, sqlBox } from './lich-su/box3.mjs';
import { CHU_VIET } from '../src/lib/xuong-video/hook-qc.mjs';

const DIR = dirname(fileURLToPath(import.meta.url)), SO = JSON.parse(readFileSync(join(DIR, '../kieu-sx.json'), 'utf8'))._short_ngang;
const CACHE = join(homedir(), '.cache/short-tu-ngang'), GIAY = [15, 50];
const arg = (k) => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? process.argv[i + 1] : null; }, co = (k) => process.argv.includes(`--${k}`);
const q = (v) => `'${String(v).replace(/'/g, "''")}'`;

/** Số Short một video ngang được cắt. Thuần. */
export const soShort = (giay, so = SO) => Math.min(so.toi_da, Math.max(1, Math.floor(giay / so.giay_moi_short)));
/** Phụ đề json3 của YouTube → câu [{ tu, den, chu }]: ngắt ở dấu kết câu, đổi người nói (>>) hoặc lặng > 0,9 giây; câu quá dài ngắt ở 8 giây. Thuần. */
export function docCau(json3) {
  const tu = (json3.events ?? []).filter((e) => e.segs).flatMap((e) => e.segs.map((s) => ({ t: (e.tStartMs + (s.tOffsetMs ?? 0)) / 1000, het: (e.tStartMs + (e.dDurationMs ?? 0)) / 1000, chu: s.utf8 }))).filter((x) => x.chu.trim());
  const ds = []; let c = null;
  tu.forEach((x, i) => {
    if (c && (/^\s*>>/.test(x.chu) || x.t - c.cuoi > 0.9 + c.daiCuoi || x.t - c.tu > 8)) { ds.push(c); c = null; }
    c ??= { tu: x.t, chu: '', cuoi: x.t, daiCuoi: 0 };
    // độ dài đọc của từ cuối: ước theo số chữ (phụ đề tự động không ghi giây hết từ)
    c.chu += x.chu; c.cuoi = x.t; c.daiCuoi = Math.min(1, 0.22 + x.chu.trim().length * 0.06);
    if (/[.?!]["”’]?\s*$/.test(x.chu) || i === tu.length - 1) { ds.push(c); c = null; }
  });
  return ds.map((x, i) => ({ tu: +x.tu.toFixed(2), den: +Math.min(x.cuoi + x.daiCuoi + 0.25, ds[i + 1]?.tu ?? Infinity).toFixed(2), chu: x.chu.replace(/>>/g, '').replace(/\s+/g, ' ').trim() })).filter((x) => x.chu);
}
/** Lỗi của đoạn + chữ AI trả về. [] = dùng được. Thuần. */
export function loiDoan(k, cau, { daCat = [], tieuDeKhac = [] } = {}) {
  const a = cau[k.cau_dau], b = cau[k.cau_cuoi], loi = []; if (!a || !b || k.cau_cuoi < k.cau_dau) return [`đoạn câu ${k.cau_dau}–${k.cau_cuoi} không có`];
  const dai = b.den - a.tu; if (dai < GIAY[0] || dai > GIAY[1]) loi.push(`the segment lasts ${dai.toFixed(0)} seconds, must be ${GIAY[0]}-${GIAY[1]}`);
  if (daCat.some(([u, v]) => a.tu < v && b.den > u)) loi.push('the segment overlaps an earlier Short');
  return [...loi, ...loiChu(k, tieuDeKhac)];
}
/** Chữ của remix: cùng mức với cổng chấm (cham-dang › doRemix) — đủ dài, không trùng y hệt. Thuần. */
export const loiChu = (k, tieuDeKhac = []) => { const t = String(k.tieu_de ?? '').trim(), loi = [];
  if (t.length < 15 || t.length > 90) loi.push(`title is ${t.length} characters, must be 15-90`);
  if (String(k.mo_ta ?? '').trim().length < 20) loi.push('mo_ta is missing');
  if (/\b(metadata|vertical|short video|shorts?|clip|segment)\b/i.test(t)) loi.push('the title must be about the story itself, never about the video format (no "short", "vertical", "clip", "metadata")');
  if (CHU_VIET.test(`${t} ${k.mo_ta}`)) loi.push('write in English only');
  if (tieuDeKhac.some((x) => x.toLowerCase() === t.toLowerCase())) loi.push(`title already used: "${t}"`);
  return loi; };
/** Dọn thứ máy tự sửa được, không bắt AI viết lại: gạch ngang dài, hashtag, link. Thuần. */
export const donChu = (x) => String(x ?? '').replace(/\s*[—–]\s*/g, ' - ').replace(/https?:\S+/g, '').replace(/(^|\s)#\w+/g, '').replace(/\s+/g, ' ').trim();
/** Đoạn cắt cho video KHÔNG CÓ LỜI: cửa sổ 35 giây rải trong khúc 45–90% của video (né mở đầu và kết quả cuối), không lấn đoạn đã cắt. null = hết chỗ. Thuần. */
export const doanKhongLoi = (giay, daCat = [], dai = 35) => { for (const p of [0.55, 0.7, 0.45, 0.3]) { const tu = Math.round(giay * p), den = tu + dai; if (den <= giay * 0.95 && !daCat.some(([u, v]) => tu < v && den > u)) return { tu, den }; } return null; };

if (co('tu-kiem')) {
  const { strict: t } = await import('node:assert');
  t.equal(soShort(57, { toi_da: 3, giay_moi_short: 240 }), 1); t.equal(soShort(1089, { toi_da: 3, giay_moi_short: 240 }), 3); t.equal(soShort(535, { toi_da: 3, giay_moi_short: 240 }), 2);
  const J = { events: [{ tStartMs: 1000, dDurationMs: 3000, segs: [{ utf8: '>> Time' }, { utf8: ' to', tOffsetMs: 300 }, { utf8: ' brush.', tOffsetMs: 600 }] }, { tStartMs: 1900, segs: [{ utf8: '\n' }] }, { tStartMs: 2000, dDurationMs: 2000, segs: [{ utf8: 'No' }, { utf8: ' way', tOffsetMs: 200 }] }, { tStartMs: 9000, dDurationMs: 900, segs: [{ utf8: 'All done!' }] }] };
  const C = docCau(J); t.deepEqual(C.map((x) => x.chu), ['Time to brush.', 'No way', 'All done!']); t.ok(C[0].den <= C[1].tu, 'câu không lấn câu sau');
  const cau = Array.from({ length: 10 }, (_, i) => ({ tu: i * 10, den: i * 10 + 9, chu: `c${i}` })), K = { cau_dau: 1, cau_cuoi: 3, tieu_de: 'Why does Papa brush with a hairbrush?', mo_ta: 'Papa picks up the wrong brush.' };
  t.deepEqual(loiDoan(K, cau), []); t.ok(loiDoan(K, cau, { daCat: [[35, 60]] })[0].includes('overlaps')); t.ok(loiDoan({ ...K, cau_cuoi: 8 }, cau)[0].includes('seconds'));
  t.ok(loiDoan(K, cau, { tieuDeKhac: [K.tieu_de] }).length, 'trùng y hệt phải chặn'); t.ok(loiDoan({ ...K, cau_cuoi: 99 }, cau).length);
  t.equal(donChu('Tup — says no #shorts https://x.y/z now'), 'Tup - says no now');
  t.deepEqual(doanKhongLoi(240), { tu: 132, den: 167 }); t.deepEqual(doanKhongLoi(240, [[132, 167]]), { tu: 168, den: 203 }); t.equal(doanKhongLoi(30), null);
  t.deepEqual(loiChu({ tieu_de: 'Marble match: second half', mo_ta: 'The second half of the match.' }), []); t.equal(loiChu({ tieu_de: 'x', mo_ta: '' }).length, 2); t.equal(loiChu({ tieu_de: 'Vertical Short metadata for Everton', mo_ta: 'The second half of the match.' }).length, 1);
  console.log('short-tu-ngang: tự kiểm đạt'); process.exit(0);
}
if (!co('het') && !arg('may')) { console.error('dùng: --het | --may <mã> [--slug <video ngang>] [--xem] [--so N] [--cham] | --tu-kiem'); process.exit(2); }

/** Video ngang đã lên YouTube + Short đã có, mọi máy đang chạy có nền YouTube. */
function docSoNgang() {
  const may = arg('may');
  return JSON.parse(sqlBox(`SELECT coalesce(json_agg(x), '[]') FROM (SELECT m.ma, v.slug, v.giay::float AS giay, v.video_url, v.nen_url, v.de, v.dang, v.da_dang->'youtube'->>'url' AS yt, v.da_dang->'youtube'->>'luc' AS yt_luc, coalesce(v.luot_xem, 0) AS xem,
      (SELECT coalesce(json_agg(json_build_object('slug', s.slug, 'tu', (s.dang->'remix'->>'tu')::float, 'den', (s.dang->'remix'->>'den')::float, 'lan', coalesce((s.dang->'remix'->>'lan')::int, 0),
        'title', s.dang->>'title', 'chan', s.cham->'chan_cung', 'sua', s.cham->>'ket' = 'SUA_LAI' AND s.da_dang = '{}'::jsonb AND NOT coalesce(s.luu_tru, false) AND s.dang->>'mau' = 'short-tu-ngang') ORDER BY s.id), '[]') FROM xv_may_video s WHERE s.may_id = m.id AND s.dang->'remix'->>'tu_dai' = v.slug) AS da_cat,
      (SELECT count(*)::int FROM xv_may_video s WHERE s.may_id = m.id AND s.dang->'remix' IS NOT NULL AND NOT coalesce(s.luu_tru, false) AND NOT (s.da_dang ? 'youtube')) AS cho,
      (SELECT coalesce(json_agg(t.t), '[]') FROM (SELECT s.dang->>'title' AS t FROM xv_may_video s WHERE s.may_id = m.id AND NOT coalesce(s.luu_tru, false) AND s.dang->>'title' IS NOT NULL ORDER BY s.id DESC LIMIT 80) t) AS tieu_de_khac
    FROM xv_may_video v JOIN xv_may m ON m.id = v.may_id
    WHERE m.chay ${may ? `AND m.ma = ${q(may)}` : ''} AND NOT coalesce(v.luu_tru, false) AND v.video_url IS NOT NULL AND v.da_dang->'youtube'->>'url' IS NOT NULL AND NOT (v.da_dang->'youtube' ? 'thay_bang')
      AND ((v.cham->'kich'->>'rong')::int > (v.cham->'kich'->>'cao')::int OR (v.cham->'kich'->>'rong' IS NULL AND v.giay > 180 AND v.slug ~ '-dai-'))
      AND (v.giay > 180 OR EXISTS (SELECT 1 FROM jsonb_array_elements(m.dang) d WHERE (d->>'phim_nha')::boolean)) AND v.dang->'remix' IS NULL
    ORDER BY v.id DESC) x;`));
}
const maYT = (u) => String(u).match(/(?:shorts\/|v=|youtu\.be\/)([\w-]{11})/)?.[1] ?? null;
function phuDe(id) {
  mkdirSync(CACHE, { recursive: true }); const tim = () => readdirSync(CACHE).filter((f) => f.startsWith(`${id}.en`) && f.endsWith('.json3')).sort().pop();
  if (!tim()) execFileSync('yt-dlp', ['-q', '--no-warnings', '--skip-download', '--write-subs', '--write-auto-subs', '--sub-langs', 'en.*', '--sub-format', 'json3', '-o', join(CACHE, id), `https://www.youtube.com/watch?v=${id}`], { timeout: 180_000, stdio: ['ignore', 'pipe', 'pipe'] });
  const f = tim(); if (!f) return null; return docCau(JSON.parse(readFileSync(join(CACHE, f), 'utf8')));
}
const docKhoa = (t) => { try { return readFileSync(t, 'utf8').match(/^CONG_AI_KEY=(.*)$/m)?.[1]?.replace(/["']/g, '').trim() || null; } catch { return null; } };
const SCHEMA = { type: 'object', required: ['cau_dau', 'cau_cuoi', 'tieu_de', 'mo_ta'], properties: { cau_dau: { type: 'integer' }, cau_cuoi: { type: 'integer' }, tieu_de: { type: 'string' }, mo_ta: { type: 'string' } } };
const SCHEMA_CHU = { type: 'object', required: ['tieu_de', 'mo_ta'], properties: { tieu_de: { type: 'string' }, mo_ta: { type: 'string' } } };
const SCHEMA_SOAT = { type: 'object', required: ['sai'], properties: { sai: { type: 'array', items: { type: 'string' } } } };
/** KỊCH BẢN GỐC có tên người nói (kênh hoạt hình nhà — giay-cat/tai/mabel/tapN/loi.json ở repo chính iMac): phụ đề YouTube không ghi ai nói. Không có thì null. */
function kichBan(v) {
  const m = /^tap(\d+)-/.exec(v.slug), f = m && v.ma === 'momo-pip' && join(homedir(), 'Me/GitHub/earns-marketing-os-v2/apps/xuong-video/giay-cat/tai/mabel', `tap${m[1]}`, 'loi.json');
  return f && existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')).map((c) => `${c.nv}: ${c.loi}${c.dua ? ` (hands over: ${c.dua.do})` : ''}`).join('\n') : null;
}
const nguonChu = (v, cau) => `Video: ${v.dang.title}\n${String(v.dang.description ?? '').replace(/https?:\/\/\S+/g, '').slice(0, 900)}\n${kichBan(v) ? `Original script with speakers:\n${kichBan(v)}\n` : ''}Auto captions of the segment (no speaker names, words may be misheard):\n${cau.map((c) => c.chu).join('\n')}`;
class CongChet extends Error {}   // cổng AI không trả lời → dừng cả lượt (mọi video sau cũng hỏng), lượt Máy SX kế tự làm lại
async function hoiAI(chu, boTuyen, schema = SCHEMA) {
  // cổng chập chờn (đang lên bản mới → trả trang HTML / 5xx, 11/12/2026 hỏng cả lượt 8 video): chờ 10 / 30 / 60 giây rồi gọi lại
  for (let lan = 0; ; lan++) {
    let j, ma = 0; try { const r = await fetch(process.env.CONG_AI_URL || 'https://spy.on.tc/api/ai', { method: 'POST', headers: { authorization: `Bearer ${process.env.CONG_AI_KEY || docKhoa(`${homedir()}/.secrets/cong-ai.env`)}`, 'content-type': 'application/json' },
      body: JSON.stringify({ viec: 'xuong-video:short-tu-ngang', model: 'claude-sonnet-5-5', max_tokens: 1200, chi_re: true, schema, bo_tuyen: boTuyen, noi_dung: [{ type: 'text', text: chu }] }) }); ma = r.status; j = JSON.parse(await r.text()); } catch (e) { if (lan >= 3) throw new CongChet(`cổng AI không trả JSON sau 4 lần gọi (HTTP ${ma || 'không nối được'}): ${e.message.slice(0, 80)}`); await new Promise((o) => setTimeout(o, [10, 30, 60][lan] * 1000)); continue; }
    if (j.loi || !j.kq) { if (lan < 2) { await new Promise((o) => setTimeout(o, 5000)); continue; } throw new Error(`cổng AI: ${j.loi ?? ma}`); } return j; }   // thiếu khuôn / mọi tuyến hỏng: gọi lại 2 lần (11/12/2026 #2816 kẹt vì một câu trả lời thiếu trường)
}
/** Chọn đoạn + viết chữ: tối đa 4 lượt, mỗi lượt sai thì đưa lại lỗi. */
async function chonDoan(v, cau) {
  const de = `Pick ONE segment of a horizontal YouTube video to republish as a vertical Short that makes people want to watch the full video.
Full video title: ${v.dang.title}
Full video description: ${String(v.dang.description ?? '').replace(/https?:\/\/\S+/g, '').slice(0, 900)}
${kichBan(v) ? `Original script with speakers (the truth about who says and does what):\n${kichBan(v)}\n` : ''}Transcript (auto captions, no speaker names, names may be misheard; never copy a misheard name, use the names from the title and description). Format: [line] start-end seconds: text
${cau.map((c, i) => `[${i}] ${c.tu.toFixed(1)}-${c.den.toFixed(1)}: ${c.chu}`).join('\n')}

Rules:
- cau_dau / cau_cuoi = first and last line number. The segment must last ${GIAY[0]}-${GIAY[1]} seconds${v.giay < 120 ? ', ideally 20-30' : ', ideally 30-45'}.
- It starts on a line that grabs attention by itself (a problem, a question, a surprising fact) and ends on a complete sentence. Skip the intro jingle, title card, "let's say it together" review and goodbye.
- Prefer stopping BEFORE the final outcome, so the viewer wants the full video.${v.da_cat.length ? `\n- Already used, do not overlap: ${v.da_cat.map((x) => `${x.tu}-${x.den}s`).join(', ')}.` : ''}
- Never guess who does something: name a person as the doer only when the script, title or description makes it certain, otherwise describe the event without naming them.
- tieu_de: title of 30-80 characters about what happens in THIS segment. Accurate, plain words, different from the full video title. No hashtags, no long dashes.
- mo_ta: 1-2 sentences about the segment, then "Watch the full video on our channel." No links.`;
  let ghi = v.chan?.length ? `\n\nAn earlier version was rejected by the reviewer for: ${v.chan.join('; ')}. Avoid these problems.` : '', bo = [], usd = 0, loi = [];
  for (let i = 0; i < 4; i++) {
    const r = await hoiAI(de + ghi, bo); usd += r.chi_usd ?? 0; const k = { ...r.kq, tieu_de: donChu(r.kq.tieu_de), mo_ta: donChu(r.kq.mo_ta) };
    loi = loiDoan(k, cau, { daCat: v.da_cat.map((x) => [x.tu, x.den]), tieuDeKhac: v.tieu_de_khac });
    // SOÁT ĐÚNG SAI (11/12/2026 tập 1 Mabel: Papa cầm nhầm lược mà tiêu đề ghi Tup — phụ đề tự động không có tên người nói): lượt hỏi riêng, chỉ đọc đoạn đã chọn
    if (!loi.length) { const s = await hoiAI(`Fact-check ONLY the new title and new description of a short segment. Everything under SOURCE is background, never report problems in it.
SOURCE
${nguonChu(v, cau.slice(Math.max(0, k.cau_dau - 6), k.cau_cuoi + 1))}
END OF SOURCE
New title: ${k.tieu_de}\nNew description: ${k.mo_ta}
List every statement in the new title or new description that is wrong or names the wrong person / thing for what happens in the segment ("No, Papa! That's a hairbrush" means PAPA had the wrong brush). Style is not your concern; "full video" phrases are fine. If everything is supported return an empty list.`, [], SCHEMA_SOAT);
      usd += s.chi_usd ?? 0; loi = (s.kq.sai ?? []).map((x) => `factually wrong: ${x}`); }
    if (!loi.length) return { ...k, vnd: Math.round(usd * 26000) };
    ghi = `\n\nYour previous answer was ${JSON.stringify(k)}. Fix these problems: ${loi.join('; ')}.`; if (i === 1 && r.model) bo = [r.model];
  }
  throw new Error(`không chọn được đoạn sau 4 lượt: ${loi.join(' · ')}`);
}

/** Video không có lời: đoạn theo mốc giờ, AI chỉ viết tiêu đề + mô tả. */
async function vietKhongLoi(v) {
  const d = doanKhongLoi(v.giay, v.da_cat.map((x) => [x.tu, x.den])); if (!d) throw new Error('hết đoạn để cắt'); let ghi = '', usd = 0, loi = [];
  for (let i = 0; i < 3; i++) {
    const r = await hoiAI(`Write the title and description of a vertical Short cut from seconds ${d.tu}-${d.den} of this ${Math.round(v.giay)} second YouTube video (no speech in it).
Full video title: ${v.dang.title}
Full video description: ${String(v.dang.description ?? '').replace(/https?:\/\/\S+/g, '').slice(0, 900)}
- Write in English.
- tieu_de: 30-80 characters, plain words that make a viewer curious about this match / story (it is shown to viewers, so never mention the video format), different from the full video title. Use only facts stated above. Never reveal or hint at the final score or winner, and do not claim what exactly happens in these seconds. No hashtags.
- mo_ta: 1-2 sentences, then "Watch the full video on our channel." No links.${ghi}`, [], SCHEMA_CHU); usd += r.chi_usd ?? 0;
    const k = { tieu_de: donChu(r.kq.tieu_de), mo_ta: donChu(r.kq.mo_ta) }; loi = loiChu(k, v.tieu_de_khac); if (!loi.length) return { ...k, ...d, vnd: Math.round(usd * 26000) };
    ghi = `\nYour previous title was "${k.tieu_de}". Fix: ${loi.join('; ')}.`; }
  throw new Error(`không viết được chữ: ${loi.join(' · ')}`);
}

async function lamMot(v) {
  const id = maYT(v.yt), cau = phuDe(id), coLoi = cau?.length >= 4;
  if (!coLoi && Date.now() - Date.parse(v.yt_luc ?? 0) < 48 * 3600e3) throw new Error('YouTube chưa có phụ đề tiếng Anh cho video này (thường có sau vài giờ) — lượt sau thử lại');
  const k = coLoi ? await chonDoan(v, cau) : await vietKhongLoi(v), tu = coLoi ? Math.max(0, +(cau[k.cau_dau].tu - 0.1).toFixed(2)) : k.tu, den = coLoi ? cau[k.cau_cuoi].den : k.den, dai = +(den - tu).toFixed(2);
  const slug = v.lam_lai?.slug ?? `${v.slug}-short${v.da_cat.length + 1}`;
  console.log(`▶ ${v.ma} · ${slug} · giây ${tu}–${den} (${dai} giây) · ${k.vnd}₫\n  "${k.tieu_de}"\n  ${coLoi ? cau.slice(k.cau_dau, k.cau_cuoi + 1).map((c) => c.chu).join(' ') : '(video không có lời — cắt theo mốc giờ)'}`);
  if (co('xem')) return { slug, vnd: k.vnd, tieu_de: k.tieu_de };
  const D = v.dang, link = D.link ?? null, bt = `/var/tmp/remix-${slug}.json`;
  // ghi công ảnh / nguồn của video gốc đi theo Short (cùng hình); bỏ khối mốc chương — giờ của bản dài vô nghĩa ở Short
  const ghiCong = String(D.description ?? '').split('\n').filter((d) => /wikimedia|^(sources|images|cover image|maps|photo)\b/i.test(d)).join('\n');
  const nap = [{ slug, chu_de: k.tieu_de, mau: 'video-ngoai', nen_url: v.nen_url ?? null,
    de: { loai: 'video-ngoai', video_url: v.video_url, giay: dai, khung: v.de.khung ?? [], soat: v.de.soat ?? [], tom_tat: k.tieu_de, thumb: null /* bìa Short remix: YouTube lấy từ đoạn cắt */ },
    dang: { title: k.tieu_de, description: [k.mo_ta, link, ghiCong].filter(Boolean).join('\n\n'), link, ...(D.loai ? { loai: D.loai } : {}),
      playlist: D.playlist ?? null, playlist_ten: D.playlist_ten ?? null, mau: 'short-tu-ngang', y_tuong: slug, remix: { tu_dai: v.slug, tu, den, chi_yt: true, ...(v.lam_lai ? { lan: v.lam_lai.lan + 1 } : {}) } } }];
  execFileSync('ssh', [BOX, `cat > ${bt}`], { input: JSON.stringify(nap) });
  console.log(`  ${box(`scripts/may-dung.mts --may ${v.ma} --nap < ${bt}`).split('\n').pop()}\n  ${box(`scripts/may-dung.mts --may ${v.ma} --xuat ${slug}; rm -f ${bt}`).split('\n').pop()}`);
  console.log(`✓ remix ${slug} ← ${v.yt}`); return { slug, vnd: k.vnd, tieu_de: k.tieu_de };
}

const ds = docSoNgang(), tranSo = Number(arg('so') ?? Infinity); let tong = 0, hong = 0, vnd = 0, chet = false;
for (const ma of [...new Set(ds.map((v) => v.ma))]) {
  if (SO.ngoai[ma]) { console.log(`· ${ma}: tắt bước này — ${SO.ngoai[ma]}`); continue; }
  const cua = ds.filter((v) => v.ma === ma && (!arg('slug') || v.slug === arg('slug'))), thieu = cua.filter((v) => v.da_cat.length < soShort(v.giay));
  // LÀM LẠI: Short bị Phòng Nội dung trả SỬA LẠI → cắt + viết lại đúng mã cũ, đưa lý do cho máy viết; tối đa 2 lần (--lam-lai <mã Short>: ép một Short chưa đăng)
  for (const v of cua) for (const x of v.da_cat) { if (chet || !(arg('lam-lai') ? x.slug === arg('lam-lai') : x.sua && x.lan < 2)) continue;
    try { const r = await lamMot({ ...v, da_cat: v.da_cat.filter((y) => y !== x), lam_lai: x, chan: x.chan, tieu_de_khac: v.tieu_de_khac.filter((t) => t !== x.title)}); tong++; vnd += r.vnd; for (const y of cua) y.tieu_de_khac.push(r.tieu_de); } catch (e) { hong++; chet ||= e instanceof CongChet; console.log(`✗ short ${ma} · làm lại ${x.slug}: ${String(e.stderr || e.message).trim().split('\n').slice(-2).join(' · ').slice(0, 400)}`); } }
  if (arg('lam-lai')) continue;
  let cho = cua[0]?.cho ?? 0; const can = Math.min(tranSo, arg('slug') ? Infinity : SO.tran_cho - cho);
  if (!thieu.length || can <= 0) { if (cua.length) console.log(`· ${ma}: ${cua.length} video ngang đã đăng, ${thieu.length} còn thiếu Short, ${cho} Short đang chờ đăng (trần ${SO.tran_cho}) — không làm thêm`); continue; }
  // video chưa có Short nào trước, rồi video nhiều người xem; một lượt mỗi video một Short. Hỏng (chưa có phụ đề…) thì sang video kế, tối đa 3 lần hỏng một máy
  let lam = 0, hongMay = 0; for (const v of thieu.sort((a, b) => a.da_cat.length - b.da_cat.length || b.xem - a.xem)) {
    if (chet || lam >= can || hongMay >= 3) break;
    try { const r = await lamMot(v); lam++; tong++; vnd += r.vnd; for (const x of cua) x.tieu_de_khac.push(r.tieu_de); } catch (e) { hong++; hongMay++; chet ||= e instanceof CongChet; console.log(`✗ short ${v.ma} · ${v.slug}: ${String(e.stderr || e.message).trim().split('\n').slice(-2).join(' · ').slice(0, 400)}`); }
  }
}
if (co('cham') && tong && !co('xem')) console.log(execFileSync('ssh', [BOX, 'cd /opt/cty && set -a; . /opt/earns-marketing-os-v2/.env.production; set +a; CTY_DATA_DIR=/var/lib/cty node worker/cham-dang.mjs --chay 2>&1 | tail -1'], { encoding: 'utf8', timeout: 900_000 }).trim());
console.log(`short từ video ngang: ${tong} làm được, ${hong} hỏng, ${vnd}₫`);
process.exit(hong && !tong ? 1 : 0);
