#!/usr/bin/env node
// Seeding kênh (anh 28/11/2026): dò KÊNH MỤC TIÊU cùng chủ đề cho một máy → xv_seeding_kenh (box3) — khối 🌱 Seeding ở mos2 › Kênh Nội dung.
// Mỗi kênh: tên, handle, số sub, 6 video top (nhiều view nhất) + 6 video mới nhất (bình luận sớm dưới video mới lên top dễ hơn).
//   node muc-tieu.mjs --may <máy trong seeding.json> [--xem] [--toi 30]
// Chủ đề + từ khoá tìm lấy từ apps/xuong-video/seeding.json theo máy (cau-hinh.mjs); thêm máy = thêm một mục ở đó.
import { execFile } from 'node:child_process';
import { cauHinh, sql, kenhNha } from './cau-hinh.mjs';
const a = process.argv.slice(2), co = (k) => a.includes(k), gt = (k, m) => { const i = a.indexOf(k); return i >= 0 ? a[i + 1] : m; };
const MAY = gt('--may'), TOI = Number(gt('--toi', 30)), bo = cauHinh(MAY), NHA = kenhNha().id;
const song = async (ds, f, n = 4) => { const ra = []; let i = 0; await Promise.all(Array.from({ length: n }, async () => { while (i < ds.length) { const j = i++; try { ra[j] = await f(ds[j]); } catch (e) { console.log(`⚠ ${ds[j]?.id ?? ds[j]}: ${e.message.slice(0, 120)}`); } } })); return ra; };
const run = (args) => new Promise((ok, loi) => { execFile('yt-dlp', ['--flat-playlist', '-J', '--no-warnings', ...args], { maxBuffer: 128 << 20, timeout: 180_000 }, (e, o) => (e ? loi(e) : ok(JSON.parse(o)))); });

// 1. tìm: gom kênh từ kết quả tìm, chỉ giữ video khớp chủ đề của máy (hop + loc trong seeding.json); bỏ mọi kênh của nhà
const kq = (await song(bo.tim, (q) => run([`ytsearch25:${q}`]))).flatMap((d) => d?.entries ?? []);
const kenh = new Map();
for (const e of kq) { if (!e.channel_id || NHA.has(e.channel_id) || !bo.khop(e.title)) continue;
  const k = kenh.get(e.channel_id) ?? { id: e.channel_id, ten: e.channel, view: 0, so: 0, tieu: [] }; k.view = Math.max(k.view, e.view_count ?? 0); k.so++; k.tieu.push(e.title); kenh.set(e.channel_id, k); }
const ung = [...kenh.values()].sort((x, y) => y.view - x.view).slice(0, TOI * 2);
console.log(`tìm ${bo.tim.length} từ khoá → ${kenh.size} kênh khớp chủ đề, xét ${ung.length}`);

// 2. từng kênh: sub + video top + mới nhất
const ct = await song(ung, async (k) => {
  const top = await run([`https://www.youtube.com/channel/${k.id}/videos`, '--extractor-args', 'youtubetab:approximate_date', '--playlist-items', '1:40']);
  const ds = (top.entries ?? []).filter((v) => v.id), sap = [...ds].sort((x, y) => (y.view_count ?? 0) - (x.view_count ?? 0));
  const v = (x) => ({ id: x.id, ten: x.title, xem: x.view_count ?? null, ngay: x.timestamp ? new Date(x.timestamp * 1000).toISOString().slice(0, 10) : null });
  // kênh ĐÚNG CHỦ ĐỀ chứ không phải kênh to tình cờ có một video khớp (TED, Smosh…): tỉ lệ video khớp trong 40 video mới nhất ≥ ty_le (mặc định 30%)
  const tyLe = ds.length ? ds.filter((x) => bo.khop(x.title ?? '')).length / ds.length : 0;
  return { ...k, tyLe, handle: top.uploader_id?.startsWith('@') ? top.uploader_id : null, ten: top.channel ?? k.ten, sub: top.channel_follower_count ?? null,
    moi: ds[0]?.id ?? null, video: [...new Map([...sap.slice(0, 6), ...ds.slice(0, 6)].map((x) => [x.id, v(x)])).values()] };
});
// NGÔN NGỮ KÊNH (29/11/2026, ca astrolas chọn trúng kênh tử vi Urdu viết tiêu đề chữ Latin → bình luận tiếng Anh lạc chỗ): đọc trường language YouTube ghi cho video
// mới nhất; khai tiếng ngoài seeding.json ngon_ngu (mặc định ["en"]) → bỏ kênh. Video không khai ngôn ngữ (null) thì giữ — đa số kênh nhỏ không khai.
const NN = bo.ngon_ngu ?? ['en'];
const ngonNgu = (vid) => new Promise((ok) => execFile('yt-dlp', ['-J', '--skip-download', '--no-warnings', `https://www.youtube.com/watch?v=${vid}`], { maxBuffer: 64 << 20, timeout: 90_000 }, (e, o) => { try { ok(e ? null : JSON.parse(o).language ?? null); } catch { ok(null); } }));
const lechTieng = (l) => !!l && !NN.some((n) => l.toLowerCase().startsWith(n));
const TY = bo.ty_le ?? 0.3, dat = ct.filter((k) => k && k.video.length && !NHA.has(k.id) && k.tyLe >= TY).sort((x, y) => (y.sub ?? 0) - (x.sub ?? 0)).slice(0, TOI * 2);
await song(dat, async (k) => { k.tieng = await ngonNgu(k.moi ?? k.video[0].id); });
const lech = dat.filter((k) => lechTieng(k.tieng)), ra = dat.filter((k) => !lechTieng(k.tieng)).slice(0, TOI);
for (const k of lech) console.log(`✗ bỏ ${k.ten} ${k.handle ?? ''}: video khai tiếng "${k.tieng}" (máy nhận ${NN.join('/')})`);
for (const k of ra) console.log(`${String(k.sub ?? '–').padStart(8)}  ${k.ten} ${k.handle ?? ''} · ${bo.chuDe(k.tieu.join(' '))} · ${Math.round(k.tyLe * 100)}% video đúng chủ đề · top ${k.video[0]?.xem ?? '–'} view`);
console.log(`→ ${ra.length} kênh đạt ≥${Math.round(TY * 100)}% video đúng chủ đề (bỏ ${ct.filter(Boolean).length - ra.length} kênh lệch)`);
if (co('--xem')) process.exit(0);

// 3. ghi box3 (upsert, KHÔNG xoá kênh cũ — kênh rớt khỏi lượt tìm vẫn giữ số bình luận)
const json = JSON.stringify(ra.map((k) => ({ may: MAY, kenh_id: k.id, ten: k.ten, handle: k.handle, nguoi_dk: k.sub, chu_de: bo.chuDe(k.tieu.join(' ')), video_top: k.video })));
const q = `INSERT INTO xv_seeding_kenh (may, kenh_id, ten, handle, nguoi_dk, chu_de, video_top, do_luc) SELECT x.may, x.kenh_id, x.ten, x.handle, x.nguoi_dk, x.chu_de, x.video_top, now() FROM jsonb_to_recordset(:'j'::jsonb) AS x(may text, kenh_id text, ten text, handle text, nguoi_dk int, chu_de text, video_top jsonb) ON CONFLICT (may, kenh_id) DO UPDATE SET ten = EXCLUDED.ten, handle = EXCLUDED.handle, nguoi_dk = EXCLUDED.nguoi_dk, chu_de = EXCLUDED.chu_de, video_top = EXCLUDED.video_top, do_luc = now()`;
const out = sql(q, json);
console.log(`✓ ${ra.length} kênh mục tiêu → xv_seeding_kenh (${out.trim()})`);
// soát lại kênh ĐÃ có trong sổ (lượt cũ chưa có bộ lọc ngôn ngữ): kênh lệch tiếng → bat=false (tắt, không xoá — giữ số bình luận cũ)
const cu = JSON.parse(sql(`SELECT coalesce(json_agg(json_build_object('id', kenh_id, 'ten', ten, 'v', video_top->0->>'id')), '[]') FROM xv_seeding_kenh WHERE may='${MAY.replace(/'/g, '')}' AND bat`) || '[]')
  .filter((k) => k.v && !ra.some((r) => r.id === k.id));
await song(cu, async (k) => { k.tieng = await ngonNgu(k.v); });
const tat = [...cu.filter((k) => lechTieng(k.tieng)), ...lech].map((k) => k.id);
if (tat.length) { sql(`UPDATE xv_seeding_kenh SET bat = false WHERE may='${MAY.replace(/'/g, '')}' AND kenh_id = ANY(SELECT jsonb_array_elements_text(:'j'::jsonb))`, JSON.stringify(tat));
  for (const k of cu.filter((k) => lechTieng(k.tieng))) console.log(`✗ tắt kênh cũ ${k.ten}: tiếng "${k.tieng}"`); }
console.log(`soát ngôn ngữ: ${cu.length} kênh cũ · tắt ${tat.length} kênh lệch tiếng`);
