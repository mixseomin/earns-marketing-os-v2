#!/usr/bin/env node
// MÁY CHẠY HÀNG ĐỢI VÙNG (30/11/2026) — lấy MỘT vùng trong castle.vung (chia-vung.mjs đã chia), cho AI ngoài (cổng AI chung, packages/cong-ai) so ẢNH THẬT với MÔ HÌNH
// ở đúng khung vùng đó, ghi kết quả + tiền thật về DB, chụp tờ báo cáo. Chạy tay, một lượt một vùng (không phải tiến trình nền).
//   node apps/castle/scripts/chay-vung.mjs [--id 'way/223110819#7'] [--model sonnet|haiku|opus] [--xem]
//   Bóc tách công trình CHỈ do donk làm (anh chốt 30/11/2026): --model phải là donk:*, cổng trả tuyến khác thì lượt bị coi là hỏng, không ghi kết quả.
//   --xem: dựng ảnh cắt + tờ báo cáo, KHÔNG gọi AI, không ghi DB (0₫).
// Một lượt = bước "danh_gia" của vùng: AI chấm điểm 0–100 + liệt kê lỗi (khung / cửa sổ / mái / chi tiết) kèm đề xuất sửa có số đo. Bước SỬA hình tự động chưa có:
//   vùng đạt (≥ 85, không lỗi nặng) → đánh dấu xong bước hiện tại; còn lỗi → trả về 'cho' kèm danh sách lỗi để lượt sửa sau đọc.
// Hết tiền / hết quota (402 · 429 · quota · credit) → vùng sang 'tam_dung', máy dừng; nạp thêm rồi chạy lại lệnh này: vùng tam_dung được lấy TRƯỚC, không làm lại vùng đã xong.
// Tờ báo cáo: apps/castle/.bao-vung/<id>/bao-cao.png (ảnh thật | mô hình, viền vùng đỏ, bảng lỗi).
// tra-repo-ok: keo nội bộ — gọi hàm có sẵn của trang (__ns.moSo) + cổng AI nhà + hàng đợi /mp/vung.
import { mkdirSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { GOC, LAU, moTrang } from './chung.mjs';
import { goiAi } from '../../../packages/cong-ai/index.mjs';
const thamSo = (k) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
const XEM = process.argv.includes('--xem'), ID = thamSo('--id'), MODEL = thamSo('--model') || 'donk:claude-sonnet-5', MAY = `chay-vung@${process.env.HOST || 'imac'}`;
if (!MODEL.startsWith('donk:')) { console.error('✗ bóc tách công trình chỉ dùng donk (--model donk:…)'); process.exit(2); }
const VND_USD = 26500;
const hangDoi = (o) => { const r = spawnSync('ssh', ['root@167.233.241.16', "curl -s -X POST -H 'Content-Type: application/json' --data-binary @- http://127.0.0.1:3891/mp/vung"], { input: JSON.stringify({ lau: LAU, ...o }), encoding: 'utf8', maxBuffer: 64e6 });
  try { const j = JSON.parse(r.stdout); if (j.ok === false || j.loi) throw new Error(j.loi || 'ok=false'); return j; } catch (e) { throw new Error(`hàng đợi /mp/vung ${o.lam}: ${r.stdout || r.stderr || e.message}`); } };
const docVung = () => { const r = spawnSync('ssh', ['root@167.233.241.16', `curl -s 'http://127.0.0.1:3891/mp/vung?lau=${LAU}'`], { encoding: 'utf8', maxBuffer: 64e6 }); return JSON.parse(r.stdout).vung || []; };

// 1. lấy vùng (--xem: chỉ đọc, không giữ chỗ)
let vung;
if (XEM) { const ds = docVung(); vung = ID ? ds.find((v) => v.id === ID) : ds.find((v) => v.trang_thai === 'cho'); }
else vung = hangDoi({ lam: 'lay', may: MAY, ...(ID ? { id: ID } : {}) }).vung;
if (!vung) { console.log(ID ? `✗ không lấy được vùng ${ID} (không có / đang có máy khác giữ / không ở trạng thái chờ)` : '■ hết vùng chờ máy'); process.exit(0); }
const anhKhop = (vung.anh || []).filter((a) => a.nguon === 'anh_khop');
console.log(`■ vùng ${vung.id} (${vung.loai}${vung.ten ? ' · ' + vung.ten : ''}) · bước ${vung.buoc} · ${anhKhop.length} ảnh khớp camera`);
const traLai = (o) => { if (!XEM) hangDoi({ lam: 'ghi', id: vung.id, ...o }); };
if (!anhKhop.length) { traLai({ trang_thai: 'chuan_bi', ghi_chu: 'không còn ảnh khớp camera — khớp camera ảnh thật rồi chia lại' }); console.log('✗ không có ảnh khớp camera'); process.exit(0); }

// 2. dựng mô hình đúng camera ảnh, cắt cùng khung vùng trên ảnh thật + mô hình (tối đa 2 ảnh tốt nhất)
const { pg, dong } = await moTrang({ khung: { width: 1920, height: 1440 } });
await pg.waitForFunction(() => window.__ns?.moSo, null, { timeout: 120e3 }); await pg.waitForTimeout(6000);
const CAT = [];
for (const a of anhKhop.slice(0, 2)) {
  const k = await pg.evaluate(({ tep, h, loai }) => {
    const n = window.__ns, i = n.ANH.findIndex((x) => x.tep === tep); if (i < 0) return null; n.moSo(i);
    for (const id of ['so', 'dau', 'nguon', 'bd', 'nut']) { const e = document.getElementById(id); if (e) e.style.visibility = 'hidden'; }
    document.getElementById('so-anh').style.opacity = 0; n.camera.updateMatrixWorld(true);
    const r = n.renderer.domElement.getBoundingClientRect();
    const P = loai === 'mat' ? [[h.a[0], h.y0, h.a[1]], [h.b[0], h.y0, h.b[1]], [h.b[0], h.y1, h.b[1]], [h.a[0], h.y1, h.a[1]]] : h.v.map(([x, z]) => [x, h.y0, z]).concat(h.y1 > h.y0 + 0.5 ? [[h.v.reduce((s, p) => s + p[0], 0) / h.v.length, h.y1, h.v.reduce((s, p) => s + p[1], 0) / h.v.length]] : []);
    const v = n.camera.position.clone(), poly = P.map(([x, y, z]) => { v.set(x, y, z).project(n.camera); return [(v.x + 1) / 2, (1 - v.y) / 2]; });
    return { clip: { x: r.left, y: r.top, width: r.width, height: r.height }, poly, i };
  }, { tep: a.tep, h: vung.hinh, loai: vung.loai });
  if (!k) continue;
  await pg.waitForTimeout(2500);
  const moHinh = (await pg.screenshot({ clip: k.clip, type: 'png' })).toString('base64');
  const cat = await pg.evaluate(async ({ tep, poly, moHinh }) => {
    const nap = (src) => new Promise((ok, loi) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => loi(new Error('không tải được ' + src)); im.src = src; });
    const [that, mh] = await Promise.all([nap('./du-lieu/' + tep), nap('data:image/png;base64,' + moHinh)]);
    let x0 = Math.min(...poly.map((p) => p[0])), x1 = Math.max(...poly.map((p) => p[0])), y0 = Math.min(...poly.map((p) => p[1])), y1 = Math.max(...poly.map((p) => p[1]));
    const dx = (x1 - x0) * 0.18 + 0.02, dy = (y1 - y0) * 0.18 + 0.02; x0 = Math.max(0, x0 - dx); x1 = Math.min(1, x1 + dx); y0 = Math.max(0, y0 - dy); y1 = Math.min(1, y1 + dy);
    const ra = (im) => { const W = im.naturalWidth, H = im.naturalHeight, sw = (x1 - x0) * W, sh = (y1 - y0) * H, s = Math.min(1, 1024 / Math.max(sw, sh));
      const c = document.createElement('canvas'); c.width = Math.round(sw * s); c.height = Math.round(sh * s); const g = c.getContext('2d'); g.drawImage(im, x0 * W, y0 * H, sw, sh, 0, 0, c.width, c.height);
      g.strokeStyle = '#ff2a2a'; g.lineWidth = 3; g.beginPath(); poly.forEach(([u, v], j) => { const X = ((u - x0) / (x1 - x0)) * c.width, Y = ((v - y0) / (y1 - y0)) * c.height; j ? g.lineTo(X, Y) : g.moveTo(X, Y); }); g.closePath(); g.stroke();
      return c.toDataURL('image/jpeg', 0.85).split(',')[1]; };
    return { that: ra(that), moHinh: ra(mh), khung: [x0, y0, x1, y1].map((t) => +t.toFixed(3)) };
  }, { tep: a.tep, poly: k.poly, moHinh });
  CAT.push({ tep: a.tep, phu: a.phu, px: a.px, ...cat });
}
if (!CAT.length) { await dong(); traLai({ trang_thai: 'can_nguoi', ghi_chu: 'không dựng được khung ảnh (ảnh không còn trong neuschwanstein-anh.json)' }); process.exit(1); }

// 3. gọi AI (cổng chung)
const SCHEMA = { type: 'object', additionalProperties: false, required: ['diem', 'tom_tat', 'loi'], properties: {
  diem: { type: 'integer', minimum: 0, maximum: 100 }, tom_tat: { type: 'string' },
  so_cua_that: { type: 'integer' }, so_cua_mo_hinh: { type: 'integer' },
  loi: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['loai', 'muc', 'mo_ta', 'de_xuat'], properties: {
    loai: { type: 'string', enum: ['khung', 'chieu_cao', 'be_rong', 'cua_so', 'mai', 'chi_tiet', 'vat_lieu', 'khac'] }, muc: { type: 'string', enum: ['nang', 'vua', 'nhe'] },
    mo_ta: { type: 'string' }, vi_tri: { type: 'string' }, de_xuat: { type: 'string' } } } } } };
const SYSTEM = `Bạn là kỹ sư dựng mô hình 3D lâu đài Neuschwanstein theo ảnh thật. Mỗi cặp ảnh: bên trái là ẢNH THẬT, bên phải là MÔ HÌNH dựng ở đúng cùng camera, cùng khung cắt. Viền đỏ = vùng đang xét (${vung.loai === 'mat' ? 'một mặt tường' : 'một mái'}).
Chỉ xét phần trong viền đỏ. So mô hình với ảnh thật: khung khối (cao, rộng, đường mái), số và vị trí hàng cửa sổ, hình mái, chi tiết đá (gờ, diềm, ban công), màu vật liệu.
Bỏ qua: cây che, người, ánh sáng, trời, độ mờ của ảnh. Ước số đo bằng mét khi được (mặt này rộng ${vung.hinh.L ?? '?'} m, cao ${vung.hinh.y0 != null ? (vung.hinh.y1 - vung.hinh.y0).toFixed(1) : '?'} m trong mô hình).
diem: 100 = mô hình trùng ảnh thật, 85 = chỉ lệch chi tiết nhỏ, 60 = sai bố cục cửa / mái, < 40 = sai khung. Trả lời TIẾNG VIỆT CÓ DẤU, ngắn, cụ thể; mỗi lỗi một đề xuất sửa có số đo.`;
const noiDung = [{ type: 'text', text: `Vùng ${vung.id}${vung.ten ? ' (' + vung.ten + ')' : ''}. ${CAT.length} cặp ảnh.` }];
for (const [j, c] of CAT.entries()) noiDung.push({ type: 'text', text: `Cặp ${j + 1} — ẢNH THẬT (${c.tep}):` }, { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: c.that } },
  { type: 'text', text: `Cặp ${j + 1} — MÔ HÌNH:` }, { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: c.moHinh } });
let kq = null, ai = null, loiAi = null;
if (!XEM) {
  const bd = Date.now();
  try { ai = await goiAi({ viec: 'castle-vung', model: MODEL, system: SYSTEM, messages: [{ role: 'user', content: noiDung }], schema: SCHEMA, max_tokens: 2000 }, { lan: 2 }); if (!String(ai.model || '').startsWith('donk:')) throw new Error(`cổng AI trả tuyến ${ai.model}, không phải donk — bóc tách công trình chỉ dùng donk`); kq = typeof ai.kq === 'string' ? JSON.parse(ai.kq.slice(ai.kq.indexOf('{'), ai.kq.lastIndexOf('}') + 1)) : ai.kq; }
  catch (e) { loiAi = e.message; }
  const het = /402|429|quota|credit|insufficient|hết tiền|het tien|balance/i.test(loiAi || '');
  const luot = { buoc: 'danh_gia', model: ai?.model || MODEL, vao: ai?.vao || 0, ra: ai?.ra || 0, chi_usd: ai?.chi_usd || 0, ms: Date.now() - bd, ok: !!kq, loi: loiAi, kq };
  if (!kq) { traLai({ trang_thai: het ? 'tam_dung' : 'cho', ghi_chu: (het ? 'tạm dừng — hết quota / tiền cổng AI: ' : 'lượt AI hỏng: ') + String(loiAi).slice(0, 300), luot, chi_usd: luot.chi_usd });
    await dong(); console.log(`✗ ${het ? 'HẾT QUOTA → tam_dung' : 'AI hỏng'}: ${loiAi}`); process.exit(1); }
  const nang = kq.loi.filter((l) => l.muc === 'nang').length, dat = kq.diem >= 85 && !nang;
  const xong = dat && vung.buoc ? { [vung.buoc]: { luc: new Date().toISOString(), boi: MAY, ly_do: `AI chấm ${kq.diem}/100, không lỗi nặng` } } : undefined;
  traLai({ trang_thai: dat && vung.buoc === 'chi_tiet' ? 'dat' : 'cho', ...(xong ? { xong_buoc: xong } : {}), diem: { ai: kq.diem, loi_nang: nang, loi: kq.loi.length },
    ghi_chu: `AI ${kq.diem}/100: ${kq.tom_tat}`.slice(0, 600), luot, chi_usd: luot.chi_usd });
}

// 4. tờ báo cáo
const thuMuc = join(GOC, '.bao-vung', vung.id.replace(/[^a-z0-9]+/gi, '_')); mkdirSync(thuMuc, { recursive: true });
const esc = (s) => String(s ?? '').replace(/[<>&]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' })[c]);
const MAU = { nang: '#ff3b30', vua: '#ff9a2e', nhe: '#ffd400' };
const vnd = ai ? Math.round((ai.chi_usd || 0) * VND_USD) : 0;
const html = `<!doctype html><meta charset="utf-8"><body style="margin:0;background:#14161b;color:#e8e8e8;font:15px system-ui;padding:18px;width:1500px">
<div style="font-size:22px;font-weight:700">Hàng đợi vùng · ${esc(vung.id)} ${vung.ten ? '· ' + esc(vung.ten) : ''}</div>
<div style="opacity:.8;margin:4px 0 12px">${vung.loai === 'mat' ? 'mặt tường' : 'mái'} · bước ${esc(vung.buoc)} · ${anhKhop.length} ảnh khớp camera · ${new Date().toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })} (GMT+7)
${ai ? ` · mô hình AI <b>${esc(ai.model)}</b> · ${ai.vao} token vào / ${ai.ra} ra · <b>$${(+ai.chi_usd || 0).toFixed(4)} ≈ ${vnd.toLocaleString('vi-VN')}₫</b>` : XEM ? ' · <b>chạy thử --xem, chưa gọi AI</b>' : ''}</div>
${CAT.map((c) => `<div style="display:flex;gap:10px;margin-bottom:10px"><figure style="margin:0;flex:1"><img style="width:100%" src="data:image/jpeg;base64,${c.that}"><figcaption style="opacity:.7">ảnh thật · ${esc(c.tep)}</figcaption></figure>
<figure style="margin:0;flex:1"><img style="width:100%" src="data:image/jpeg;base64,${c.moHinh}"><figcaption style="opacity:.7">mô hình, cùng camera · viền đỏ = vùng</figcaption></figure></div>`).join('')}
${kq ? `<div style="font-size:20px;margin:8px 0"><b style="color:${kq.diem >= 85 ? '#3ee07a' : kq.diem >= 60 ? '#ffd400' : '#ff3b30'}">${kq.diem}/100</b> — ${esc(kq.tom_tat)}</div>
${kq.so_cua_that != null ? `<div>cửa sổ: ảnh thật ${kq.so_cua_that} · mô hình ${kq.so_cua_mo_hinh ?? '?'}</div>` : ''}
<table style="border-collapse:collapse;width:100%;margin-top:8px">${kq.loi.map((l) => `<tr style="border-top:1px solid #333"><td style="padding:6px;color:${MAU[l.muc]};white-space:nowrap">■ ${esc(l.muc)}</td><td style="padding:6px;white-space:nowrap">${esc(l.loai)}</td><td style="padding:6px">${esc(l.mo_ta)}${l.vi_tri ? ` <i style="opacity:.7">(${esc(l.vi_tri)})</i>` : ''}</td><td style="padding:6px;color:#9fd">${esc(l.de_xuat)}</td></tr>`).join('')}</table>` : ''}
</body>`;
writeFileSync(join(thuMuc, 'bao-cao.html'), html);
if (kq) writeFileSync(join(thuMuc, 'kq.json'), JSON.stringify({ vung: vung.id, model: ai.model, vao: ai.vao, ra: ai.ra, chi_usd: ai.chi_usd, kq }, null, 2));
await pg.goto("about:blank"); await pg.setViewportSize({ width: 1536, height: 900 }); await pg.setContent(html); await pg.waitForTimeout(300);
await pg.screenshot({ path: join(thuMuc, 'bao-cao.png'), fullPage: true });
await dong();
console.log(kq ? `✓ ${kq.diem}/100 · ${kq.loi.length} lỗi · ${ai.model} · $${(+ai.chi_usd || 0).toFixed(4)} ≈ ${vnd}₫` : '✓ đã dựng cặp ảnh (chưa gọi AI)');
console.log(`  báo cáo: ${join(thuMuc, 'bao-cao.png')}`);
