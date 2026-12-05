#!/usr/bin/env node
// tra-repo-ok: dán keo nội bộ — yt-dlp đọc video + bình luận top, một lệnh gọi cổng AI nhà (spy /api/ai), ghi xv_seeding_bl.
// SINH BÌNH LUẬN SEEDING (anh 28/11/2026): kênh của máy vào bình luận dưới video top của kênh mục tiêu (xv_seeding_kenh) để người xem bấm sang kênh mình.
// Mỗi bình luận viết riêng cho đúng video: AI đọc tiêu đề + mô tả + 15 bình luận top đang có, viết một câu như người xem thật (nhắc chi tiết của video,
// không link, không mời xem kênh, không khen chung chung). Ghi trang_thai='nhap' → chưa đăng gì; Phòng Nội dung chấm trước khi máy đăng.
//   node sinh-bl.mjs --may <máy> [--so 1] [--kenh <channel id>] [--xem]
//   node sinh-bl.mjs --may <máy> --tl-kenh 3 [--xem]   <- trả lời bình luận top của người xem trên video kênh target
//   node sinh-bl.mjs --may <máy> --tra-loi [--xem]   <- viết trả lời cho các dòng can_viet do do-bl.mjs xếp (người xem trả lời bình luận của máy)
//   node sinh-bl.mjs --may <máy> --nen x|facebook [--bu 3] [--so N] [--xem]   <- bình luận dưới bài MỚI của người khác trên X / Facebook (tìm theo từ khoá seeding.json)
import { execFile } from 'node:child_process';
import { cauHinh, sql, kenhNha, brNen } from './cau-hinh.mjs';
import { readFileSync, existsSync } from 'node:fs';
import { homedir } from 'node:os';

const a = process.argv.slice(2), co = (k) => a.includes(k), gt = (k, m) => { const i = a.indexOf(k); return i >= 0 ? a[i + 1] : m; };
const MAY = gt('--may'), KENH = gt('--kenh'), XEM = co('--xem'), NEN = gt('--nen', 'youtube');
if (!MAY) { console.error('✗ thiếu --may'); process.exit(1); }
let SO = Number(gt('--so', 1));
const MODEL = 'claude-haiku-5-5';
// chủ đề / vai người viết / chữ cấm của máy: apps/xuong-video/seeding.json (cau-hinh.mjs)
const CH = cauHinh(MAY), CHU_DE = CH.chu_de, FAN = CH.nguoi_xem || 'viewer';
/** chữ bình luận có link / mời kênh / nhắc tên thương hiệu nhà */
const moiKenh = (t) => /https?:|www\.|\.com|subscribe|my channel|check out/i.test(t) || !!CH.cam?.test(t);

const docKhoa = (t) => { try { return readFileSync(t, 'utf8').match(/^CONG_AI_KEY=(.*)$/m)?.[1]?.replace(/["']/g, '').trim() || null; } catch { return null; } };
const KHOA = process.env.CONG_AI_KEY || docKhoa('/root/.secrets/spy.env') || docKhoa(`${homedir()}/.secrets/cong-ai.env`);
const URL_CONG = process.env.CONG_AI_URL || (existsSync('/root/.secrets/spy.env') ? 'http://127.0.0.1:3850/api/ai' : 'https://spy.on.tc/api/ai');

// 0. TRẢ LỜI người xem (anh 28/11/2026 "tương tác thật"): đọc bình luận gốc của máy + câu họ trả lời → một câu đáp như người thật, rồi về nhap.
if (co('--tra-loi')) {
  const ds = JSON.parse(sql(`SELECT coalesce(json_agg(x),'[]') FROM (SELECT r.id, r.video_ten, r.goc_chu, r.goc_tac_gia, g.chu goc_cua_may
    FROM xv_seeding_bl r JOIN xv_seeding_bl g ON g.may=r.may AND g.nen=r.nen AND g.video_id=r.video_id AND g.tra_loi_cho IS NULL
    WHERE r.may='${MAY.replace(/'/g, '')}' AND r.nen='youtube' AND r.trang_thai='can_viet' ORDER BY r.id LIMIT 10) x`));
  if (!ds.length) { console.log('· không có trả lời nào cần viết'); process.exit(0); }
  let tong = 0; const ghi = [];
  for (const r of ds) {
    const system = `You reply ONCE, as the same genuine ${FAN} who wrote the original comment, to someone who answered you under a YouTube video. Your channel is about ${CHU_DE} but never mention it, never link, never ask anyone to subscribe or visit a channel.
Rules: English, 1 short sentence (max 150 characters), answer what THEY said (agree, push back playfully, or ask a follow-up), friendly and natural, max 1 emoji, no hashtags. If their reply is hostile or spam, return chu "" (skip).
Facts: never invent scores, minutes or results not stated below.
Return JSON {"chu": "<reply or empty>", "ly": "<why, Vietnamese, short>"}`;
    const user = `Video title: ${r.video_ten}\nYour original comment: ${r.goc_cua_may}\nTheir reply (${r.goc_tac_gia}): ${r.goc_chu}`;
    try {
      const res = await fetch(URL_CONG, { method: 'POST', headers: { authorization: `Bearer ${KHOA}`, 'content-type': 'application/json' },
        body: JSON.stringify({ viec: `${MAY}-seeding-tl`, model: MODEL, max_tokens: 200, system, messages: [{ role: 'user', content: user }],
          schema: { type: 'object', additionalProperties: false, required: ['chu', 'ly'], properties: { chu: { type: 'string' }, ly: { type: 'string' } } } }) });
      const j = await res.json().catch(() => ({})); if (!res.ok) throw new Error(`cổng AI ${res.status}: ${JSON.stringify(j).slice(0, 200)}`);
      tong += Number(j.chi_usd) || 0;
      const kq = typeof j.kq === 'string' ? JSON.parse(j.kq) : j.kq, chu = String(kq?.chu ?? '').trim();
      const hong = chu && ((chu.match(/\d+(?::\d+)?/g) ?? []).some((n) => !user.includes(n)) || moiKenh(chu) || chu.length > 200);
      console.log(`\n↩ #${r.id} ${r.goc_tac_gia}: ${r.goc_chu.replace(/\s+/g, ' ').slice(0, 120)}\n  💬 ${chu || '(bỏ qua)'}${hong ? ' ✗ hỏng, bỏ' : ''} · ${kq?.ly ?? ''}`);
      ghi.push({ id: r.id, chu: hong ? '' : chu });
    } catch (e) { console.log(`⚠ #${r.id}: ${e.message.slice(0, 200)}`); }
  }
  console.log(`\nchi AI: $${tong.toFixed(5)} ≈ ${Math.round(tong * 3250)}₫`);
  if (XEM || !ghi.length) process.exit(0);
  console.log(sql(`UPDATE xv_seeding_bl b SET chu=x.chu, trang_thai=CASE WHEN x.chu='' THEN 'bo' ELSE 'nhap' END FROM jsonb_to_recordset(:'j'::jsonb) AS x(id int, chu text)
    WHERE b.id=x.id RETURNING b.id || ' → ' || b.trang_thai`, JSON.stringify(ghi)));
  process.exit(0);
}

// --bu N: bù hàng chờ — chỉ viết thêm cho đủ N bình luận gốc chưa đăng (nhap). dang-lien-tuc gọi mỗi 6 giờ; trần đăng 3/ngày nên N=3 là đủ một ngày.
// Chỉ đếm nháp CÒN DÙNG ĐƯỢC (05/12/2026): nháp đã lên nền (da_dang có khoá <nền>_binh_luan, kể cả lượt đăng hỏng) hoặc Phòng Nội dung đã loại
// (cham.ket khác DUYET) không còn là hàng chờ — trước đây đếm cả chúng nên máy báo "hàng chờ đủ" mãi trong khi nền không còn bài đăng được.
const NEN_KHOA = { youtube: 'yt_binh_luan', facebook: 'fb_binh_luan', x: 'x_binh_luan' }[NEN] ?? 'yt_binh_luan';
if (gt('--bu')) { SO = Math.max(0, Number(gt('--bu')) - Number(sql(`SELECT count(*) FROM xv_seeding_bl b WHERE b.may='${MAY.replace(/'/g, '')}' AND b.nen='${NEN.replace(/'/g, '')}' AND b.trang_thai='nhap' AND b.tra_loi_cho IS NULL
    AND NOT EXISTS (SELECT 1 FROM xv_may_video v WHERE v.dang->>'seeding_id'=b.id::text AND (v.da_dang ? '${NEN_KHOA}' OR coalesce(v.cham->>'ket','DUYET')<>'DUYET'))`)));
  if (!SO) { console.log('· hàng chờ bình luận đủ'); process.exit(0); } }

// TRẢ LỜI NGƯỜI XEM TRÊN KÊNH TARGET (anh 28/11/2026: "tương tác với người trả lời trên kênh target", không phải chờ người vào trả lời mình):
// --tl-kenh N = bù cho đủ N trả lời nháp. Mỗi video đúng chủ đề (seeding.json) của kênh target (chưa có trả lời nào của máy) → đọc 15 bình luận top → AI chọn MỘT bình luận
// người xem đáng đáp nhất và viết câu trả lời → dòng nhap có tra_loi_cho = id bình luận đó (nap-bai nạp, Phòng Nội dung chấm, máy đăng trả lời đúng luồng).
const ytTop = (url) => new Promise((ok, loi) => execFile('yt-dlp', ['-J', '--no-warnings', '--skip-download', '--write-comments',
  '--extractor-args', 'youtube:max_comments=15,15,0,0;comment_sort=top', url], { maxBuffer: 64 << 20, timeout: 180_000 }, (e, o) => (e ? loi(e) : ok(JSON.parse(o)))));
// CHỌN VIDEO MỚI, ÍT BÌNH LUẬN (anh 28/11/2026: "phải chọn bài mới và đang có ít bình luận thì bài của mình mới lên cao"):
// video_top trong sổ là video nhiều view nhất = video cũ hàng nghìn bình luận, câu của máy chìm. Nay đọc thẳng 10 video mới nhất của kênh,
// chỉ giữ video đăng trong TUOI_MAX ngày và có ≤ BL_MAX bình luận, xếp ít bình luận trước.
const TUOI_MAX = CH.tuoi_max ?? 7, BL_MAX = CH.bl_max ?? 150;
const ytJ = (args) => new Promise((ok, loi) => execFile('yt-dlp', ['-J', '--no-warnings', '--skip-download', ...args], { maxBuffer: 64 << 20, timeout: 180_000 }, (e, o) => (e ? loi(e) : ok(JSON.parse(o)))));
async function videoMoi(kenhId, boQua = new Set()) {
  const ds = await ytJ(['--flat-playlist', '--playlist-end', '10', `https://www.youtube.com/channel/${kenhId}/videos`]).catch(() => ({ entries: [] }));
  const han = Date.now() - TUOI_MAX * 864e5, ra = [];
  for (const e of ds.entries ?? []) {
    // Kênh đích đã được chọn vì đúng chủ đề → tiêu đề không khớp từ khoá vẫn lấy được (xếp SAU video khớp); chỉ bỏ hẳn tiêu đề dính 'bo'.
    // 05/12/2026: lọc cứng theo 'hop' làm YNT (37 kênh lịch sử) báo 'không còn video nào' vì tiêu đề kiểu "Lost Secrets of…" không chứa histor|king|war.
    if (!e?.id || boQua.has(e.id) || (CH.bo && new RegExp(CH.bo, 'i').test(e.title ?? ''))) continue;
    const i = await ytJ([`https://www.youtube.com/watch?v=${e.id}`]).catch(() => null);
    if (!i?.upload_date) continue;
    const ngay = Date.parse(`${i.upload_date.slice(0, 4)}-${i.upload_date.slice(4, 6)}-${i.upload_date.slice(6, 8)}`), bl = Number(i.comment_count ?? 0);
    if (ngay < han) break;   // danh sách xếp mới → cũ: quá hạn là dừng
    if (bl <= BL_MAX) ra.push({ vid: e.id, vten: i.title, xem: i.view_count, bl, ngay: i.upload_date, khop: CH.khop(i.title ?? '') });
  }
  return ra.sort((x, y) => (y.khop - x.khop) || (x.bl - y.bl));
}
// Chữ cào từ Facebook mở bằng ~30 dòng "Facebook" (khung trang) + "Tên · Follow ·" và đuôi toàn số like (03/12/2026: video_ten = 140 ký tự đầu → hai bài khác nhau cùng tiêu đề
// "Comment: Facebook Facebook …" → Phòng Nội dung chặn "tiêu đề trùng" và bài kẹt SỬA LẠI nhiều ngày). Làm sạch TRƯỚC khi lấy tiêu đề / đưa cho AI.
const chuSachFb = (t) => String(t ?? '').replace(/\s+/g, ' ')
  .replace(/(?:\bFacebook\b\s*){2,}/g, ' ').replace(/\s·\s(?:Follow|Following)\b/gi, ' ·').replace(/…?\s*See more\s*$/i, '')
  .replace(/(?:\s+\d+(?:[.,]\d+)?[KM]?){2,}\s*$/i, '')
  .replace(/\s*·\s*(?:·\s*)*/g, ' · ').replace(/^[\s·]+|[\s·]+$/g, '').replace(/\s+/g, ' ').trim();
const khoaTen = (t) => String(t ?? '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim().slice(0, 60);

const daCo = (sqlDk) => new Set(sql(`SELECT video_id FROM xv_seeding_bl WHERE may='${MAY.replace(/'/g, '')}' AND nen='${NEN.replace(/'/g, '')}' ${sqlDk}`).split('\n').filter(Boolean));

// BÌNH LUẬN DƯỚI BÀI X / FACEBOOK (anh 29/11/2026 "chuẩn hoá việc seeding này rồi áp dụng cho các nền đăng khác"): không có sổ kênh mục tiêu như YouTube —
// tìm thẳng bài MỚI theo từ khoá (seeding.json `tim_<nền>`, thiếu thì `tim`) bằng chính tài khoản đăng của máy (timBai trong lõi đăng, chỉ đọc), giữ bài đúng chủ đề,
// ≤ TUOI_MAX ngày, ít trả lời, không phải của nhà → AI viết một câu như người đọc thật → dòng nhap (nen, url, goc_chu = chữ bài để kiểm số).
if (NEN !== 'youtube') {
  if (!['x', 'facebook'].includes(NEN)) { console.error(`✗ --nen ${NEN}: chỉ youtube | x | facebook`); process.exit(1); }
  if (!SO) process.exit(0);
  const k = brNen(MAY, NEN);
  if (!k?.profile) { console.error(`✗ ${MAY} chưa có tài khoản ${NEN} có br.profile trong xv_may.dang`); process.exit(1); }
  const { timBai } = await import('/Users/htuan/puzzle-books/scripts/dang-br.mjs');
  const tu = [...(CH[`tim_${NEN}`] ?? CH.tim)].sort(() => Math.random() - 0.5).slice(0, 3);
  const nha = kenhNha(), bo = daCo(''), han = Date.now() - TUOI_MAX * 864e5;
  const laNha = (a) => { const s = String(a ?? '').toLowerCase().replace(/^@/, ''); return nha.handle.has(s) || nha.handle.has('@' + s) || nha.ten.has(s); };
  // tiêu đề bài bình luận = đầu chữ bài gốc: cùng một chữ (bài đăng lại dưới id khác) → cùng tiêu đề → bị chặn "trùng" → bỏ ngay từ đầu
  const tenCo = new Set(sql(`SELECT video_ten FROM xv_seeding_bl WHERE may='${MAY.replace(/'/g, '')}'`).split('\n').map(khoaTen).filter(Boolean));
  const bai = (await timBai(NEN, k, tu, { toiDa: 40 }))
    .map((b) => ({ ...b, chu: chuSachFb(b.chu) }))
    .filter((b) => b.chu.length >= 40 && !bo.has(b.id) && !laNha(b.tac_gia) && CH.khop(b.chu) && !moiKenh(b.tac_gia)
      && !tenCo.has(khoaTen(b.chu)) && tenCo.add(khoaTen(b.chu))
      && (!b.luc || Date.parse(b.luc) >= han) && (b.tl == null || b.tl <= BL_MAX))
    .sort((x, y) => (x.tl ?? 0) - (y.tl ?? 0) || (Date.parse(y.luc ?? 0) || 0) - (Date.parse(x.luc ?? 0) || 0));
  console.log(`· ${bai.length} bài ${NEN} hợp (đúng chủ đề, ≤${TUOI_MAX} ngày, ≤${BL_MAX} trả lời, chưa bình luận) · từ khoá: ${tu.join(' | ')}`);
  const NOI = { x: 'X (Twitter) reply', facebook: 'Facebook comment' }[NEN], TRAN = NEN === 'x' ? 200 : 220;
  let tong = 0; const ghi = [];
  for (const b of bai) {
    if (ghi.length >= SO) break;
    const system = `You write ONE ${NOI} as a genuine ${FAN} responding to the post below. You run a related page (${CHU_DE}) but must NOT mention it, link anything, or ask anyone to follow/visit — your profile name next to the reply does that work.
Rules: English, 1–2 short sentences, max ${TRAN} characters. React to something SPECIFIC in the post (a claim, a tip, a story detail): add a useful point from experience, a friendly question, or a light debate point that invites replies. No generic praise, max 1 emoji, no hashtags, no @mentions.
Facts: use ONLY facts stated in the post. Never invent numbers, prices, dates or results. If the post is spam, an ad, a giveaway, hostile, or off-topic for a ${FAN}, return chu "" (skip).
Return JSON {"chu": "<reply or empty>", "ly": "<what it hooks onto, Vietnamese, short>"}`;
    const user = `Post by ${b.tac_gia}:\n${String(b.chu).slice(0, 1500)}`;
    try {
      const res = await fetch(URL_CONG, { method: 'POST', headers: { authorization: `Bearer ${KHOA}`, 'content-type': 'application/json' },
        body: JSON.stringify({ viec: `${MAY}-seeding-${NEN}`, model: MODEL, max_tokens: 250, system, messages: [{ role: 'user', content: user }],
          schema: { type: 'object', additionalProperties: false, required: ['chu', 'ly'], properties: { chu: { type: 'string' }, ly: { type: 'string' } } } }) });
      const j = await res.json().catch(() => ({})); if (!res.ok) throw new Error(`cổng AI ${res.status}: ${JSON.stringify(j).slice(0, 200)}`);
      tong += Number(j.chi_usd) || 0;
      const kq = typeof j.kq === 'string' ? JSON.parse(j.kq) : j.kq, chu = String(kq?.chu ?? '').trim();
      const hong = chu && (chu.length < 15 || chu.length > TRAN + 20 || moiKenh(chu) || /[@#]\w/.test(chu) || (chu.match(/\d+(?:[.,:]\d+)?/g) ?? []).some((n) => !user.includes(n)));
      console.log(`\n▶ ${b.tac_gia} · ${b.url} · ${b.tl ?? '?'} trả lời · ${b.luc ?? ''}\n  📝 ${String(b.chu).replace(/\s+/g, ' ').slice(0, 140)}\n  💬 ${chu || '(bỏ qua)'}${hong ? ' ✗ hỏng, bỏ' : ''} · ${kq?.ly ?? ''}`);
      if (chu && !hong) ghi.push({ may: MAY, nen: NEN, url: b.url, kenh_id: String(b.tac_gia ?? ''), video_id: b.id, video_ten: String(b.chu).replace(/\s+/g, ' ').slice(0, 140), chu, goc_chu: String(b.chu).slice(0, 1500), goc_tac_gia: String(b.tac_gia ?? '') });
    } catch (e) { console.log(`⚠ ${b.url}: ${e.message.slice(0, 200)}`); }
  }
  console.log(`\nchi AI: $${tong.toFixed(5)} ≈ ${Math.round(tong * 3250)}₫`);
  if (XEM || !ghi.length) process.exit(0);
  console.log(sql(`INSERT INTO xv_seeding_bl (may,nen,url,kenh_id,video_id,video_ten,chu,trang_thai,goc_chu,goc_tac_gia)
    SELECT may,nen,url,kenh_id,video_id,video_ten,chu,'nhap',goc_chu,goc_tac_gia FROM jsonb_to_recordset(:'j'::jsonb)
      AS x(may text,nen text,url text,kenh_id text,video_id text,video_ten text,chu text,goc_chu text,goc_tac_gia text)
    ON CONFLICT DO NOTHING RETURNING '+ bình luận ${NEN} nháp #' || id`, JSON.stringify(ghi)));
  process.exit(0);
}

if (gt('--tl-kenh')) {
  const M = MAY.replace(/'/g, ''), can = Math.max(0, Number(gt('--tl-kenh')) - Number(sql(`SELECT count(*) FROM xv_seeding_bl WHERE may='${M}' AND nen='youtube' AND trang_thai='nhap' AND tra_loi_cho IS NOT NULL`)));
  if (!can) { console.log('· hàng chờ trả lời kênh target đủ'); process.exit(0); }
  const NHA = kenhNha().handle;
  const vs = [], bo = daCo('AND tra_loi_cho IS NOT NULL');
  for (const k of JSON.parse(sql(`SELECT coalesce(json_agg(x),'[]') FROM (SELECT kenh_id, ten FROM xv_seeding_kenh WHERE may='${M}' AND bat ORDER BY nguoi_dk DESC NULLS LAST) x`))) {
    if (vs.length >= can * 2) break;
    for (const v of await videoMoi(k.kenh_id, bo)) vs.push({ kenh_id: k.kenh_id, ten: k.ten, vid: v.vid });
  }
  console.log(`· ${vs.length} video mới (≤${TUOI_MAX} ngày, ≤${BL_MAX} bình luận)`);
  let tong = 0; const ghi = [];
  for (const v of vs) {
    if (ghi.length >= can) break;
    try {
      const info = await ytTop(`https://www.youtube.com/watch?v=${v.vid}`);
      const bl = (info.comments ?? []).filter((c) => (!c.parent || c.parent === 'root') && !c.author_is_uploader && !NHA.has(String(c.author ?? '').toLowerCase()) && String(c.text ?? '').length >= 15).slice(0, 15);
      if (!bl.length) { console.log(`· ${v.vid}: không có bình luận người xem`); continue; }
      const system = `You are a genuine ${FAN} replying to ONE other viewer's comment under a YouTube video. You run a related channel (${CHU_DE}) but never mention it, never link, never ask anyone to subscribe or visit a channel.
Pick the comment that best invites a friendly reply (an opinion, a prediction, a question, a debate point; skip spam, hate, or comments with nothing to answer). Write 1 short sentence (max 150 characters) that answers THAT person directly: agree and add a point, playfully disagree, or ask a follow-up. English, natural, max 1 emoji, no hashtags.
Facts: never invent scores, minutes or results not stated in the title or comments. Return JSON {"so": <index of the chosen comment>, "chu": "<reply>", "ly": "<why, Vietnamese, short>"}; if none is worth replying, return so -1.`;
      const user = `Video title: ${info.title}\nComments:\n${bl.map((c, i) => `[${i}] (${c.like_count ?? 0} likes) ${c.author}: ${String(c.text).replace(/\s+/g, ' ').slice(0, 250)}`).join('\n')}`;
      const res = await fetch(URL_CONG, { method: 'POST', headers: { authorization: `Bearer ${KHOA}`, 'content-type': 'application/json' },
        body: JSON.stringify({ viec: `${MAY}-seeding-tlk`, model: MODEL, max_tokens: 250, system, messages: [{ role: 'user', content: user }],
          schema: { type: 'object', additionalProperties: false, required: ['so', 'chu', 'ly'], properties: { so: { type: 'integer' }, chu: { type: 'string' }, ly: { type: 'string' } } } }) });
      const j = await res.json().catch(() => ({})); if (!res.ok) throw new Error(`cổng AI ${res.status}: ${JSON.stringify(j).slice(0, 200)}`);
      tong += Number(j.chi_usd) || 0;
      const kq = typeof j.kq === 'string' ? JSON.parse(j.kq) : j.kq, c = bl[kq?.so], chu = String(kq?.chu ?? '').trim();
      const hong = !c || chu.length < 5 || chu.length > 200 || moiKenh(chu) || (chu.match(/\d+\s*[-:]\s*\d+|\d+/g) ?? []).some((n) => !user.includes(n.replace(/\s+/g, '')));   // tỉ số "4-1" kiểm nguyên cụm, không tách từng chữ số
      console.log(`\n▶ ${v.ten} · "${info.title}" · https://youtu.be/${v.vid}\n  ↩ ${c?.author}: ${String(c?.text ?? '').replace(/\s+/g, ' ').slice(0, 140)}\n  💬 ${chu || '(bỏ qua)'}${hong ? ' ✗ bỏ' : ''} · ${kq?.ly ?? ''}`);
      if (!hong) ghi.push({ may: MAY, kenh_id: v.kenh_id, video_id: v.vid, video_ten: info.title, chu, tra_loi_cho: c.id, goc_chu: String(c.text).slice(0, 1000), goc_tac_gia: c.author ?? '' });
    } catch (e) { console.log(`⚠ ${v.vid}: ${e.message.slice(0, 200)}`); }
  }
  console.log(`\nchi AI: $${tong.toFixed(5)} ≈ ${Math.round(tong * 3250)}₫`);
  if (XEM || !ghi.length) process.exit(0);
  console.log(sql(`INSERT INTO xv_seeding_bl (may,kenh_id,video_id,video_ten,chu,trang_thai,tra_loi_cho,goc_chu,goc_tac_gia)
    SELECT may,kenh_id,video_id,video_ten,chu,'nhap',tra_loi_cho,goc_chu,goc_tac_gia FROM jsonb_to_recordset(:'j'::jsonb)
      AS x(may text,kenh_id text,video_id text,video_ten text,chu text,tra_loi_cho text,goc_chu text,goc_tac_gia text)
    ON CONFLICT DO NOTHING RETURNING '+ trả lời nháp #' || id`, JSON.stringify(ghi)));
  process.exit(0);
}

// 1. chọn video: XOAY VÒNG kênh đích (hoặc --kenh) — kênh chưa có bình luận nào của máy trước, rồi kênh có bình luận LÂU nhất; kênh vừa có bình luận
// trong NGHI_KENH ngày thì nghỉ. Mỗi kênh lấy video MỚI ít bình luận nhất mà máy CHƯA bình luận (boBl).
// 05/12/2026: luật cũ "mỗi kênh đích chỉ một bình luận suốt đời" làm hết kênh sau vài vòng → 'không còn video nào để bình luận', Tài sản ⚪ hết bài.
const NGHI_KENH = CH.nghi_kenh ?? 3;
const ds = [], boBl = daCo('');
for (const k of JSON.parse(sql(`SELECT coalesce(json_agg(x),'[]') FROM (SELECT * FROM (SELECT k.kenh_id, k.ten, k.nguoi_dk,
    (SELECT max(b.created_at) FROM xv_seeding_bl b WHERE b.may=k.may AND b.nen='youtube' AND b.kenh_id=k.kenh_id AND b.tra_loi_cho IS NULL) AS cuoi FROM xv_seeding_kenh k
  WHERE k.may='${MAY.replace(/'/g, '')}' AND k.bat ${KENH ? `AND k.kenh_id='${KENH.replace(/'/g, '')}'` : ''}) y
  ${KENH ? '' : `WHERE y.cuoi IS NULL OR y.cuoi < now() - interval '${Number(NGHI_KENH)} days'`}
  ORDER BY y.cuoi ASC NULLS FIRST, y.nguoi_dk DESC NULLS LAST) x`))) {
  if (ds.length >= SO) break;
  const v = (await videoMoi(k.kenh_id, boBl))[0];
  if (v) { ds.push({ ...k, ...v }); console.log(`· ${k.ten}: ${v.vten} · ${v.ngay} · ${v.bl} bình luận`); }
}
if (!ds.length) { console.log('· không còn video nào để bình luận'); process.exit(0); }

const yt = (url) => new Promise((ok, loi) => execFile('yt-dlp', ['-J', '--no-warnings', '--skip-download', '--write-comments',
  '--extractor-args', 'youtube:max_comments=15,15,0,0;comment_sort=top', url], { maxBuffer: 64 << 20, timeout: 180_000 }, (e, o) => (e ? loi(e) : ok(JSON.parse(o)))));

async function viet(v, info, sua = []) {
  const bl = (info.comments ?? []).filter((c) => !c.parent || c.parent === 'root').slice(0, 15).map((c) => `- (${c.like_count ?? 0} likes) ${String(c.text).replace(/\s+/g, ' ').slice(0, 200)}`).join('\n');
  const system = `You write ONE YouTube comment as a genuine ${FAN} who watches this kind of video. The commenter runs a related channel (${CHU_DE}) but must NOT mention it, link anything, or ask anyone to subscribe/check out a channel — the channel name and avatar next to the comment do that work.
Rules: English, 1–2 short sentences, max 180 characters. Refer to something SPECIFIC in this video (a detail, a moment, a claim, the format) using the title, description and existing comments. Sound like a real viewer: a reaction, a prediction, a playful question or a friendly debate point that invites replies. No generic praise ("great video", "nice content"), no emojis spam (max 1), no hashtags, no "first", no copying an existing comment.
Facts: use ONLY facts stated in the title, description or comments below. Never invent timestamps, scores, minutes or results; do not claim the comments say something they do not.
Return JSON {"chu": "<comment>", "ly": "<what specific detail it hooks onto, Vietnamese, short>"}`;
  const user = (sua.length ? `Your previous attempt was rejected: ${sua.join('; ')}. Write a new one that fixes it.\n\n` : '') + `Channel: ${v.ten}\nVideo title: ${info.title}\nViews: ${info.view_count}\nDescription:\n${String(info.description ?? '').slice(0, 1200)}\n\nTop comments now:\n${bl || '(none)'}`;
  const r = await fetch(URL_CONG, { method: 'POST', headers: { authorization: `Bearer ${KHOA}`, 'content-type': 'application/json' },
    body: JSON.stringify({ viec: `${MAY}-seeding-bl`, model: MODEL, max_tokens: 300, system, messages: [{ role: 'user', content: user }],
      schema: { type: 'object', additionalProperties: false, required: ['chu', 'ly'], properties: { chu: { type: 'string' }, ly: { type: 'string' } } } }) });
  const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(`cổng AI ${r.status}: ${JSON.stringify(j).slice(0, 300)}`);
  const nguon = user;
  const kq = typeof j.kq === 'string' ? JSON.parse(j.kq) : j.kq;
  const chu = String(kq?.chu ?? '').trim();
  const loi = [chu.length < 15 && 'quá ngắn', chu.length > 220 && 'quá dài', moiKenh(chu) && 'có link / mời kênh / nhắc tên kênh', (chu.match(/\d+(?::\d+)?/g) ?? []).some((n) => !nguon.includes(n)) && 'bịa số'].filter(Boolean);
  if (loi.length) throw Object.assign(new Error(`bình luận hỏng (${loi.join(', ')}): ${chu}`), { sua: loi.map((x) => ({ 'quá dài': 'too long — max 180 characters, one or two short sentences', 'quá ngắn': 'too short', 'có link / mời kênh / nhắc tên kênh': 'contains a link, a channel invite or our brand name', 'bịa số': 'contains a number/timestamp that is not in the source — remove it' }[x])), chi: Number(j.chi_usd) || 0 });
  return { chu, ly: kq.ly, chi: Number(j.chi_usd) || 0, model: j.model || MODEL, bl: (info.comments ?? []).length };
}

let tong = 0; const ghi = [];
for (const v of ds) {
  try {
    const info = await yt(`https://www.youtube.com/watch?v=${v.vid}`);
    let k; for (let l = 0, sua = []; ; l++) { try { k = await viet(v, info, sua); break; } catch (e) { if (l >= 2 || !e.sua) throw e; sua = e.sua; tong += e.chi; } } tong += k.chi;
    console.log(`\n▶ ${v.ten} (${v.nguoi_dk ?? '?'} sub) · "${info.title}" · ${info.view_count} view · https://youtu.be/${v.vid}\n  💬 ${k.chu}\n  ↳ ${k.ly} · đọc ${k.bl} bình luận · ${k.model} $${k.chi.toFixed(5)}`);
    ghi.push({ may: MAY, kenh_id: v.kenh_id, video_id: v.vid, video_ten: info.title, chu: k.chu });
  } catch (e) { console.log(`⚠ ${v.ten} ${v.vid}: ${e.message.slice(0, 300)}`); }
}
console.log(`\nchi AI: $${tong.toFixed(5)} ≈ ${Math.round(tong * 3250)}₫`);
if (XEM || !ghi.length) process.exit(0);
console.log(sql(`INSERT INTO xv_seeding_bl (may,kenh_id,video_id,video_ten,chu,trang_thai)
  SELECT may,kenh_id,video_id,video_ten,chu,'nhap' FROM jsonb_to_recordset(:'j'::jsonb) AS x(may text,kenh_id text,video_id text,video_ten text,chu text)
  ON CONFLICT DO NOTHING`, JSON.stringify(ghi)) || `✓ ${ghi.length} bình luận nháp → xv_seeding_bl (trang_thai nhap)`);
