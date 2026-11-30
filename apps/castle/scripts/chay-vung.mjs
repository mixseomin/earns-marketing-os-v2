#!/usr/bin/env node
// MÁY CHẠY HÀNG ĐỢI VÙNG (30/11/2026) — lấy MỘT vùng trong castle.vung (chia-vung.mjs đã chia), cho AI ngoài (cổng AI chung, packages/cong-ai) so ẢNH THẬT với MÔ HÌNH
// ở đúng khung vùng đó, ghi kết quả + tiền thật về DB, chụp tờ báo cáo. Chạy tay, một lượt một vùng (không phải tiến trình nền).
//   node apps/castle/scripts/chay-vung.mjs [--id 'way/223110819#7'] [--model donk:claude-opus-5-5 (mặc định; 30/11 đo: Opus 42→66 · 43₫, Sonnet 5 đứng 46–48 · 21₫)] [--xem]
//   Bóc tách công trình CHỈ do donk làm (anh chốt 30/11/2026): --model phải là donk:*, cổng trả tuyến khác thì lượt bị coi là hỏng, không ghi kết quả.
//   --het [--tran 5000]: chạy hết hàng đợi, vùng nối vùng (xem khối --het bên dưới).
//   --xem: dựng ảnh cắt + tờ báo cáo, KHÔNG gọi AI, không ghi DB (0₫).
// Một lượt = CHẤM rồi SỬA TỰ ĐỘNG (anh 30/11/2026: "cả việc fix cũng phải làm luôn"): donk chấm 0–100 + lỗi → chưa đạt thì donk đề xuất MỤC MỚI cho mặt đó trong
//   neuschwanstein-cua-so.json (hàng / cụm cửa, gờ đá go[], màu tường mau) dựa trên lưới mét vẽ lên ảnh thật → máy kiểm số (trong mặt, không chồng) → dựng lại
//   TRONG BỘ NHỚ (moTrang tamTep, chưa ghi tệp) → donk SO CẶP bản mới với bản tốt nhất (hai lượt đảo A/B, phải thắng cả hai); lặp tối đa --vong (mặc định 5) tới khi đạt (≥ 85, không lỗi nặng). Bản điểm cao nhất (hơn bản gốc)
//   được GHI vào public/du-lieu/neuschwanstein-cua-so.json (đẩy lên như mọi sửa khác). Mái (loai 'mai') hiện chỉ chấm, chưa có bước sửa.
//   --khong-sua: chỉ chấm như cũ. Trần tiền mỗi lượt 5.000₫ (luật chi < 5.000₫ tự chạy) — chạm trần thì dừng vòng.
// Hết tiền / hết quota (402 · 429 · quota · credit) → vùng sang 'tam_dung', máy dừng; nạp thêm rồi chạy lại lệnh này: vùng tam_dung được lấy TRƯỚC, không làm lại vùng đã xong.
// Tờ báo cáo: apps/castle/.bao-vung/<id>/bao-cao.png (ảnh thật | mô hình, viền vùng đỏ, bảng lỗi).
// KIỂM KÊ CHI TIẾT (30/11/2026): trước mỗi lượt sửa, donk liệt kê theo DANH MỤC public/chitiet-mat.js (ống nước, móc neo, con-xon, huy hiệu, chóp…) cái gì có trên ảnh thật
//   và trên mô hình → máy trừ ra danh sách THIẾU bắt buộc đưa vào lượt sửa (chi_tiet[]); vật đứng TRƯỚC mặt (vat_truoc) → hai ảnh khớp camera, tia giao nhau → chóp thêm vào neuschwanstein-chop.json.
// tra-repo-ok: keo nội bộ — gọi hàm có sẵn của trang (__ns.moSo) + cổng AI nhà + hàng đợi /mp/vung.
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { GOC, LAU, moTrang, du } from './chung.mjs';
import { goiAi } from '../../../packages/cong-ai/index.mjs';
import { CHI_TIET, LOAI_CT, LOAI_DUNG, moTaDanhMuc } from '../public/chitiet-mat.js';
const thamSo = (k) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
const XEM = process.argv.includes('--xem'), ID = thamSo('--id'), MODEL = thamSo('--model') || 'donk:claude-opus-5-5', MAY = `chay-vung@${process.env.HOST || 'imac'}`;
if (!MODEL.startsWith('donk:')) { console.error('✗ bóc tách công trình chỉ dùng donk (--model donk:…)'); process.exit(2); }
const VND_USD = 26500;
// --het (anh 30/11/2026 "làm hệ thống để sử dụng đc con donk"): chạy HẾT hàng đợi, mỗi vùng một tiến trình con (chính lệnh này, không --het) nối tiếp nhau.
//   Dừng khi: hết vùng chờ · cổng hết quota (vùng đó sang tam_dung) · 3 vùng hỏng liền · cộng dồn chi ≥ --tran (mặc định 5.000₫ — luật chi < 5.000₫ tự chạy).
//   Lệnh chạy tay một lần, không phải tiến trình nền; ngắt giữa chừng thì vùng đang giữ tự về 'cho' khi hết hạn giữ của hàng đợi.
if (process.argv.includes('--het')) {
  const con = process.argv.slice(2).filter((a, i, A) => a !== '--het' && a !== '--tran' && A[i - 1] !== '--tran' && a !== '--id' && A[i - 1] !== '--id');
  const tran = +(thamSo('--tran') ?? 5000); let tong = 0, so = 0, hongLien = 0; const bd = Date.now();
  for (;;) {
    if (tong >= tran) { console.log(`■ dừng: đã chi ${tong}₫ ≥ trần ${tran}₫`); break; }
    const r = spawnSync(process.execPath, [process.argv[1], ...con], { encoding: 'utf8', maxBuffer: 256e6, stdio: ['ignore', 'pipe', 'inherit'] });
    const ra = r.stdout || ''; process.stdout.write(ra);
    if (/■ hết vùng chờ máy/.test(ra)) break;
    so++; const vnd = +(ra.match(/≈ ([\d.]+)₫/)?.[1]?.replace(/\./g, '') || 0); tong += vnd;
    if (/HẾT QUOTA/.test(ra)) { console.log('■ dừng: cổng AI hết quota / tiền — nạp rồi chạy lại, vùng tam_dung được lấy trước'); break; }
    hongLien = r.status === 0 ? 0 : hongLien + 1; if (hongLien >= 3) { console.log('■ dừng: 3 vùng hỏng liền — xem lỗi ở trên'); break; }
    console.log(`── xong ${so} vùng · cộng dồn ${tong}₫ · ${Math.round((Date.now() - bd) / 60e3)} phút\n`);
  }
  console.log(`■ --het: ${so} vùng · ${tong}₫ · ${Math.round((Date.now() - bd) / 60e3)} phút`); process.exit(0);
}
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
//    luoi: thêm bản có LƯỚI MÉT (s dọc cạnh từ đầu A, y tuyệt đối) trên ảnh thật + khung từng cụm cửa hiện có (h<hàng>c<cụm>) trên mô hình — cho bước sửa đọc số
const KHONG_SUA = process.argv.includes('--khong-sua'), SO_VONG = Math.max(0, +(thamSo('--vong') ?? 5)), TRAN_VND = 5000;
const KHOA = vung.id, TEP_CS = du('cua-so'), CS = JSON.parse(readFileSync(TEP_CS, 'utf8')), tamTep = { [`${LAU}-cua-so.json`]: CS };
const MUC_GOC = CS[KHOA] ? JSON.parse(JSON.stringify(CS[KHOA])) : null;
const { pg, dong } = await moTrang({ khung: { width: 1920, height: 1440 }, tamTep });
async function choTrang() { await pg.waitForFunction(() => window.__ns?.moSo, null, { timeout: 120e3 }); await pg.waitForTimeout(6000); }
await choTrang();
async function chup(muc) {
  const CAT = [];
  for (const a of anhKhop.slice(0, 4)) { // mọi ảnh khớp camera thấy mặt (trần 4 cho tiền AI) — trước cắt còn 2 (anh 30/11/2026: "phải so với nhiều ảnh")
    const k = await pg.evaluate(({ tep, h, loai, muc }) => {
      const n = window.__ns, i = n.ANH.findIndex((x) => x.tep === tep); if (i < 0) return null; n.moSo(i);
      for (const id of ['so', 'dau', 'nguon', 'bd', 'nut']) { const e = document.getElementById(id); if (e) e.style.visibility = 'hidden'; }
      document.getElementById('so-anh').style.opacity = 0; n.camera.updateMatrixWorld(true);
      const r = n.renderer.domElement.getBoundingClientRect(), v = n.camera.position.clone();
      const chieu = ([x, y, z]) => { v.set(x, y, z).project(n.camera); return [(v.x + 1) / 2, (1 - v.y) / 2]; };
      const P = loai === 'mat' ? [[h.a[0], h.y0, h.a[1]], [h.b[0], h.y0, h.b[1]], [h.b[0], h.y1, h.b[1]], [h.a[0], h.y1, h.a[1]]] : h.v.map(([x, z]) => [x, h.y0, z]).concat(h.y1 > h.y0 + 0.5 ? [[h.v.reduce((s, p) => s + p[0], 0) / h.v.length, h.y1, h.v.reduce((s, p) => s + p[1], 0) / h.v.length]] : []);
      let luoi = null, hop = null;
      if (loai === 'mat') { const L = Math.hypot(h.b[0] - h.a[0], h.b[1] - h.a[1]), ux = (h.b[0] - h.a[0]) / L, uz = (h.b[1] - h.a[1]) / L, o = 0.3;
        const W = (s, y) => chieu([h.a[0] + ux * s + h.n[0] * o, y, h.a[1] + uz * s + h.n[1] * o]);
        luoi = { s: [], y: [] };
        for (let s = 0; s <= L + 1e-6; s += 2) luoi.s.push({ t: Math.round(s), p: [W(s, h.y0), W(s, h.y1)] });
        for (let y = Math.ceil(h.y0 / 2) * 2; y <= h.y1; y += 2) luoi.y.push({ t: y, p: [W(0, y), W(L, y)] });
        hop = (muc?.hang || []).flatMap((hg, ih) => hg.cum.map(([s0, s1], ic) => ({ t: `h${ih + 1}c${ic + 1}`, p: [W(s0, hg.y0), W(s1, hg.y0), W(s1, hg.y1), W(s0, hg.y1)] }))); }
      return { clip: { x: r.left, y: r.top, width: r.width, height: r.height }, poly: P.map(chieu), luoi, hop, i };
    }, { tep: a.tep, h: vung.hinh, loai: vung.loai, muc });
    if (!k) continue;
    await pg.waitForTimeout(2500);
    const moHinh = (await pg.screenshot({ clip: k.clip, type: 'png' })).toString('base64');
    const cat = await pg.evaluate(async ({ tep, poly, luoi, hop, moHinh }) => {
      const nap = (src) => new Promise((ok, loi) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => loi(new Error('không tải được ' + src)); im.src = src; });
      const [that, mh] = await Promise.all([nap('./du-lieu/' + tep), nap('data:image/png;base64,' + moHinh)]);
      let x0 = Math.min(...poly.map((p) => p[0])), x1 = Math.max(...poly.map((p) => p[0])), y0 = Math.min(...poly.map((p) => p[1])), y1 = Math.max(...poly.map((p) => p[1]));
      const dx = (x1 - x0) * 0.18 + 0.02, dy = (y1 - y0) * 0.18 + 0.02; x0 = Math.max(0, x0 - dx); x1 = Math.min(1, x1 + dx); y0 = Math.max(0, y0 - dy); y1 = Math.min(1, y1 + dy);
      const thuoc = (g, w, h) => { g.font = 'bold 12px system-ui'; g.lineWidth = 1; // thước u,v 0–1 (gốc trên-trái): donk chỉ điểm theo thước này, máy tự đo ra mét
        for (let t = 1; t < 10; t++) { g.strokeStyle = t === 5 ? 'rgba(255,255,0,.8)' : 'rgba(255,255,0,.35)'; g.beginPath(); g.moveTo(t * w / 10, 0); g.lineTo(t * w / 10, h); g.moveTo(0, t * h / 10); g.lineTo(w, t * h / 10); g.stroke();
          g.fillStyle = '#ff0'; g.fillText('u' + (t / 10).toFixed(1), t * w / 10 + 2, 12); g.fillText('v' + (t / 10).toFixed(1), 2, t * h / 10 - 2); } };
      const ra = (im, phu) => { const W = im.naturalWidth, H = im.naturalHeight, sw = (x1 - x0) * W, sh = (y1 - y0) * H, s = Math.min(1, 1600 / Math.max(sw, sh));
        const c = document.createElement('canvas'); c.width = Math.round(sw * s); c.height = Math.round(sh * s); const g = c.getContext('2d'); g.drawImage(im, x0 * W, y0 * H, sw, sh, 0, 0, c.width, c.height);
        const X = ([u, v]) => [((u - x0) / (x1 - x0)) * c.width, ((v - y0) / (y1 - y0)) * c.height];
        const duong = (ds, dong) => { g.beginPath(); ds.forEach((p, j) => { const [a, b] = X(p); j ? g.lineTo(a, b) : g.moveTo(a, b); }); if (dong) g.closePath(); g.stroke(); };
        if (phu === 'luoi' && luoi) { g.font = 'bold 13px system-ui'; g.lineWidth = 1;
          for (const l of luoi.s) { g.strokeStyle = l.t % 10 === 0 ? 'rgba(0,255,255,.95)' : 'rgba(0,255,255,.45)'; duong(l.p); const [a, b] = X(l.p[0]); g.fillStyle = '#0ff'; g.fillText('s' + l.t, a - 8, b + 14); }
          for (const l of luoi.y) { g.strokeStyle = l.t % 10 === 0 ? 'rgba(255,0,255,.95)' : 'rgba(255,0,255,.45)'; duong(l.p); const [a, b] = X(l.p[0]); g.fillStyle = '#f0f'; g.fillText('y' + l.t, a - 34, b + 4); } }
        if (phu === 'hop' && hop) { g.font = 'bold 12px system-ui'; g.lineWidth = 2; g.strokeStyle = '#ffd400'; g.fillStyle = '#ffd400';
          for (const h of hop) { duong(h.p, true); const [a, b] = X(h.p[3]); g.fillText(h.t, a, b - 3); } }
        if (phu === 'thuoc') thuoc(g, c.width, c.height);
        g.strokeStyle = '#ff2a2a'; g.lineWidth = 3; duong(poly, true);
        return c.toDataURL('image/jpeg', 0.85).split(',')[1]; };
      return { that: ra(that), moHinh: ra(mh), thatLuoi: luoi ? ra(that, 'luoi') : null, thatThuoc: ra(that, 'thuoc'), moHinhHop: hop ? ra(mh, 'hop') : null, khung: [x0, y0, x1, y1].map((t) => +t.toFixed(3)) };
    }, { tep: a.tep, poly: k.poly, luoi: k.luoi, hop: k.hop, moHinh });
    CAT.push({ tep: a.tep, phu: a.phu, px: a.px, ...cat });
  }
  return CAT;
}

// 3. gọi AI (cổng chung, chỉ donk)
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
let tongUsd = 0;
const LUOT = [];
async function goi(buoc, o) {
  const bd = Date.now(); let ai = null, kq = null, loi = null;
  try { ai = await goiAi({ viec: 'castle-vung', model: MODEL, ...o }, { lan: 2 }); if (!String(ai.model || '').startsWith('donk:')) throw new Error(`cổng AI trả tuyến ${ai.model}, không phải donk — bóc tách công trình chỉ dùng donk`);
    kq = typeof ai.kq === 'string' ? JSON.parse(ai.kq.slice(ai.kq.indexOf('{'), ai.kq.lastIndexOf('}') + 1)) : ai.kq; }
  catch (e) { loi = e.message; }
  tongUsd += ai?.chi_usd || 0;
  const luot = { buoc, model: ai?.model || MODEL, vao: ai?.vao || 0, ra: ai?.ra || 0, chi_usd: ai?.chi_usd || 0, ms: Date.now() - bd, ok: !!kq, loi, kq };
  LUOT.push(luot); if (!XEM) traLai({ luot, chi_usd: luot.chi_usd });
  if (!kq) { const het = /402|429|quota|credit|insufficient|hết tiền|het tien|balance/i.test(loi || ''); const e = new Error(loi); e.het = het; throw e; }
  return kq;
}
const anhCap = (CAT, khoa) => CAT.flatMap((c, j) => [{ type: 'text', text: `Cặp ${j + 1} — ẢNH THẬT (${c.tep}):` }, { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: c[khoa[0]] } },
  { type: 'text', text: `Cặp ${j + 1} — MÔ HÌNH:` }, { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: c[khoa[1]] } }]);
const cham = (CAT) => goi('danh_gia', { system: SYSTEM, messages: [{ role: 'user', content: [{ type: 'text', text: `Vùng ${vung.id}${vung.ten ? ' (' + vung.ten + ')' : ''}. ${CAT.length} cặp ảnh.` }, ...anhCap(CAT, ['that', 'moHinh'])] }], schema: SCHEMA, max_tokens: 2000 });

// 3a2. KIỂM KÊ theo danh mục: donk đếm từng loại chi tiết trên ảnh thật và trên mô hình → máy trừ ra THIẾU (thứ có trên ảnh mà mô hình chưa có)
const SCHEMA_KK = { type: 'object', additionalProperties: false, required: ['that', 'mo_hinh'], properties: {
  that: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['loai', 'so'], properties: { loai: { type: 'string', enum: LOAI_CT }, so: { type: 'integer' }, vi_tri: { type: 'string' } } } },
  mo_hinh: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['loai', 'so'], properties: { loai: { type: 'string', enum: LOAI_CT }, so: { type: 'integer' } } } },
  vat_truoc: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['mo_ta', 'loai', 'anh'], properties: { mo_ta: { type: 'string' }, loai: { type: 'string', enum: ['chop_nhon', 'khac'] },
    anh: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['cap', 'chan', 'ngon'], properties: { cap: { type: 'integer' }, chan: { type: 'array', items: { type: 'number' }, minItems: 2, maxItems: 2 }, ngon: { type: 'array', items: { type: 'number' }, minItems: 2, maxItems: 2 } } } } } } } } };
const SYSTEM_KK = `Bạn là kỹ sư kiến trúc kiểm kê CHI TIẾT MẶT ĐỨNG lâu đài Neuschwanstein. Mỗi cặp: ẢNH THẬT và MÔ HÌNH cùng camera, cùng khung cắt; viền đỏ = mặt tường ${vung.id}.
Đi lần lượt TỪNG KHOÁ trong danh mục dưới đây (đừng bỏ khoá nào), đếm số cái nhìn thấy trong viền đỏ trên ẢNH THẬT (that) và trên MÔ HÌNH (mo_hinh). Không đếm cửa sổ thường (đã xét riêng).
Đặc biệt soi kỹ thứ nhỏ hay bị bỏ: ống thoát nước đứng, móc neo sắt trên tường, trang trí nhỏ giữa các cửa, con-xon, gờ dưới mái, chóp nhọn.
that[].vi_tri: vị trí ngắn (vd "giữa cửa tầng 2 và 3, sát mép phải").
vat_truoc: vật đứng TRƯỚC mặt tường, không gắn vào nó (chóp/tháp nhỏ của khối khác, cột…): mỗi vật cho toạ độ CHÂN và NGỌN trên TỪNG ảnh thật thấy nó, dạng [u, v] = phần của bề rộng / bề cao ảnh cắt (0–1, gốc trên-trái), cap = số cặp (1, 2…). loai = 'chop_nhon' nếu là chóp nhọn.
Chỉ ghi loại có ít nhất một cái ở that hoặc mo_hinh. Danh mục:
${moTaDanhMuc()}`;
const kiemKe = async (CAT) => { const d = await goi('kiem_ke', { system: SYSTEM_KK, messages: [{ role: 'user', content: [{ type: 'text', text: `Mặt ${vung.id}. ${CAT.length} cặp ảnh.` }, ...anhCap(CAT, ['that', 'moHinh'])] }], schema: SCHEMA_KK, max_tokens: 3000 });
  const so = (ds) => Object.fromEntries((ds || []).filter((x) => CHI_TIET[x.loai]).map((x) => [x.loai, Math.max(0, x.so | 0)]));
  const T = so(d.that), M = so(d.mo_hinh), viTri = Object.fromEntries((d.that || []).map((x) => [x.loai, x.vi_tri || '']));
  const thieu = Object.keys(T).filter((k) => k !== 'vat_truoc' && T[k] > (M[k] || 0)).map((k) => ({ loai: k, ten: CHI_TIET[k].ten, that: T[k], mo_hinh: M[k] || 0, vi_tri: viTri[k] }));
  const thua = Object.keys(M).filter((k) => k !== 'vat_truoc' && M[k] > (T[k] || 0)).map((k) => ({ loai: k, ten: CHI_TIET[k].ten, that: T[k] || 0, mo_hinh: M[k] }));
  return { that: T, mo_hinh: M, thieu, thua, vat_truoc: d.vat_truoc || [], soThieu: thieu.reduce((s, x) => s + x.that - x.mo_hinh, 0) }; };

// vật trước mặt: tia từ camera ảnh qua điểm [u,v] của ảnh cắt (khung = phần ảnh đã cắt) → điểm gần nhất của hai tia (hai ảnh) = toạ độ cảnh
async function tia(tep, khung, [u, v]) { return pg.evaluate(({ tep, U, V }) => { const n = window.__ns, i = n.ANH.findIndex((x) => x.tep === tep); if (i < 0) return null; n.moSo(i); n.camera.updateMatrixWorld(true);
  const o = n.camera.position.clone(), p = o.clone().set(U * 2 - 1, 1 - 2 * V, 0.5).unproject(n.camera).sub(o).normalize(); return { o: o.toArray(), d: p.toArray() }; },
  { tep, U: khung[0] + u * (khung[2] - khung[0]), V: khung[1] + v * (khung[3] - khung[1]) }); }
function giaoTia(a, b) { const w = a.o.map((x, i) => x - b.o[i]), dot = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2];
  const A = dot(a.d, a.d), B = dot(a.d, b.d), C = dot(b.d, b.d), D = dot(a.d, w), E = dot(b.d, w), den = A * C - B * B; if (Math.abs(den) < 1e-6) return null;
  const t = (B * E - C * D) / den, s = (A * E - B * D) / den, P = a.o.map((x, i) => x + a.d[i] * t), Q = b.o.map((x, i) => x + b.d[i] * s);
  return t > 0 && s > 0 ? { p: P.map((x, i) => (x + Q[i]) / 2), lech: Math.hypot(...P.map((x, i) => x - Q[i])) } : null; }
async function dungVatTruoc(CAT, ds) { const ra = [];
  for (const vt of ds) { const thay = (vt.anh || []).filter((a) => CAT[a.cap - 1]);
    if (thay.length < 2) { ra.push({ ...vt, ket: 'chỉ thấy trên 1 ảnh — chưa định vị được' }); continue; }
    const [a, b] = thay, ca = CAT[a.cap - 1], cb = CAT[b.cap - 1];
    const ch = giaoTia(await tia(ca.tep, ca.khung, a.chan), await tia(cb.tep, cb.khung, b.chan)), ng = giaoTia(await tia(ca.tep, ca.khung, a.ngon), await tia(cb.tep, cb.khung, b.ngon));
    if (!ch || !ng || ch.lech > 3 || ng.lech > 3 || ng.p[1] - ch.p[1] < 0.5) { ra.push({ ...vt, ket: `hai tia không gặp nhau (lệch ${ch?.lech?.toFixed(1) ?? '?'} / ${ng?.lech?.toFixed(1) ?? '?'} m)` }); continue; }
    ra.push({ ...vt, ket: 'đã định vị', chop: { x: +((ch.p[0] + ng.p[0]) / 2).toFixed(2), z: +((ch.p[2] + ng.p[2]) / 2).toFixed(2), yChan: +ch.p[1].toFixed(2), yDinh: +ng.p[1].toFixed(2), r: +Math.max(0.4, Math.min(2, (ng.p[1] - ch.p[1]) / 6)).toFixed(2), lech: +Math.max(ch.lech, ng.lech).toFixed(2) } }); }
  return ra; }

// 3a3. ĐỊNH VỊ chi tiết THIẾU bằng nhiều ảnh: donk chỉ ĐIỂM [u,v] trên từng ảnh thấy nó (đọc thước vàng), MÁY đo ra mét —
//      ảnh khớp camera: tia camera ∩ mặt phẳng tường; ảnh mặt nắn phẳng (Google 3D): s = u·L, y = yTren − v·(yTren − y0).
//      Lấy số giữa các ảnh; các ảnh lệch nhau > 2 m thì bỏ chi tiết đó (30/11: donk đọc lưới mét lật trái–phải, lệch vài mét).
const NAN = (vung.anh || []).find((a) => a.nguon === 'google_nan' && a.tep);
async function napNan() { if (!NAN) return null; const ma = MAT_ANH_DS[vung.id]; if (!ma) return null;
  const jpg = await pg.evaluate(async (tep) => { const im = new Image(); im.src = './du-lieu/' + tep; await im.decode(); const s = Math.min(1, 1400 / Math.max(im.naturalWidth, im.naturalHeight));
    const c = document.createElement('canvas'); c.width = Math.round(im.naturalWidth * s); c.height = Math.round(im.naturalHeight * s); const g = c.getContext('2d'); g.drawImage(im, 0, 0, c.width, c.height);
    g.font = 'bold 12px system-ui'; g.lineWidth = 1; const w = c.width, h = c.height;
    for (let t = 1; t < 10; t++) { g.strokeStyle = t === 5 ? 'rgba(255,255,0,.8)' : 'rgba(255,255,0,.35)'; g.beginPath(); g.moveTo(t * w / 10, 0); g.lineTo(t * w / 10, h); g.moveTo(0, t * h / 10); g.lineTo(w, t * h / 10); g.stroke();
      g.fillStyle = '#ff0'; g.fillText('u' + (t / 10).toFixed(1), t * w / 10 + 2, 12); g.fillText('v' + (t / 10).toFixed(1), 2, t * h / 10 - 2); }
    return c.toDataURL('image/jpeg', 0.85).split(',')[1]; }, NAN.tep).catch(() => null);
  return jpg ? { jpg, L: ma.L, y0: ma.y0, yTren: ma.yTren } : null; }
const MAT_ANH_DS = JSON.parse(readFileSync(du('mat-anh'), 'utf8'));
const DIEM_DANG = { doc: 'hai điểm: [CHÂN (đáy), NGỌN (đỉnh)]', ngang: 'hai điểm: [ĐẦU TRÁI, ĐẦU PHẢI] trên đường giữa dải', khoi: 'hai điểm: [GÓC TRÊN-TRÁI, GÓC DƯỚI-PHẢI] của vật', dan: 'hai điểm: [GÓC TRÊN-TRÁI, GÓC DƯỚI-PHẢI]', vom: 'hai điểm: [GÓC TRÊN-TRÁI, GÓC DƯỚI-PHẢI] (dưới = chân vòm)', chop: 'hai điểm: [CHÂN giữa, MŨI]' };
const SCHEMA_DV = { type: 'object', additionalProperties: false, required: ['muc'], properties: { muc: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['loai', 'mo_ta', 'anh'], properties: {
  loai: { type: 'string', enum: LOAI_DUNG }, mo_ta: { type: 'string' },
  anh: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['so', 'diem'], properties: { so: { type: 'integer' }, diem: { type: 'array', minItems: 2, maxItems: 2, items: { type: 'array', items: { type: 'number' }, minItems: 2, maxItems: 2 } } } } } } } } } };
async function tiaTuong(tep, khung, uv) { const r = await tia(tep, khung, uv); if (!r) return null; const { a, n } = vung.hinh, ux = (vung.hinh.b[0] - a[0]) / Lm, uz = (vung.hinh.b[1] - a[1]) / Lm;
  const den = r.d[0] * n[0] + r.d[2] * n[1]; if (Math.abs(den) < 1e-4) return null; const t = ((a[0] - r.o[0]) * n[0] + (a[1] - r.o[2]) * n[1]) / den; if (t <= 0) return null;
  const P = r.o.map((x, i) => x + r.d[i] * t); return [(P[0] - a[0]) * ux + (P[2] - a[1]) * uz, P[1]]; }
const giua = (xs) => { const a = [...xs].sort((p, q) => p - q), m = a.length >> 1; return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2; };
async function dinhVi(CAT, thieu, nan) { if (!thieu?.length) return { muc: [], ghi: [] };
  const anh = CAT.map((c, j) => ({ so: j + 1, ten: `ảnh chụp ${c.tep}`, data: c.thatThuoc, cat: c })); if (nan) anh.push({ so: anh.length + 1, ten: 'ảnh mặt tường NẮN PHẲNG (nhìn thẳng, Google 3D, hơi nhoè)', data: nan.jpg, nan });
  const sys = `Bạn là kỹ sư kiến trúc. Mặt tường ${vung.id} của lâu đài Neuschwanstein được chụp ở ${anh.length} ảnh (viền đỏ = mặt tường trên ảnh chụp; ảnh nắn phẳng = cả ảnh là mặt tường đó). Mỗi ảnh có THƯỚC VÀNG u (ngang, 0 trái → 1 phải) và v (dọc, 0 trên → 1 dưới).
Máy gửi danh sách chi tiết mô hình đang THIẾU. Với MỖI cái (đủ số lượng: thiếu 4 móc neo thì 4 mục), tìm nó trên MỌI ảnh nhìn thấy nó (cả ảnh chụp lẫn ảnh nắn phẳng) và cho điểm [u, v] đọc theo thước — càng nhiều ảnh càng tốt. MỖI CÁI một mục riêng; trong một mục, mỗi ảnh chỉ một lần.
Điểm theo dạng: ${Object.entries(DIEM_DANG).map(([k, v]) => `${k} → ${v}`).join(' · ')}. Dạng từng khoá: ${[...new Set(thieu.map((t) => t.loai))].map((k) => `${k}=${CHI_TIET[k]?.dang}`).join(', ')}.
Chỉ ghi vật thật sự thấy; không thấy rõ thì bỏ. mo_ta ngắn tiếng Việt có dấu.`;
  const nd = [{ type: 'text', text: `THIẾU:\n${thieu.map((t) => `- ${t.loai} (${t.ten}): ${t.that - t.mo_hinh} cái${t.vi_tri ? ' · ' + t.vi_tri : ''}`).join('\n')}` }];
  for (const a of anh) nd.push({ type: 'text', text: `Ảnh số ${a.so} — ${a.ten}:` }, { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: a.data } });
  const d = await goi('dinh_vi', { system: sys, messages: [{ role: 'user', content: nd }], schema: SCHEMA_DV, max_tokens: 3000 });
  const muc = [], ghi = [], gop = new Map();
  for (const m of d.muc || []) { const D = CHI_TIET[m.loai]; if (!D || D.dang === 'ngoai') continue; const do_ = [];
    for (const x of m.anh || []) { const A = anh.find((a) => a.so === x.so); if (!A) continue; const sy = [];
      for (const uv of x.diem) { if (!uv.every((t) => t >= 0 && t <= 1)) { sy.length = 0; break; }
        sy.push(A.nan ? [uv[0] * Lm, // ảnh nắn: s0 ở MÉP TRÁI (30/11 đối chiếu ống nước + móc neo + chóp với ảnh thật: (1 − u) lật ngược, lệch 8 m)
           A.nan.yTren - uv[1] * (A.nan.yTren - A.nan.y0)] : await tiaTuong(A.cat.tep, A.cat.khung, uv)); }
      if (sy.length === 2 && sy.every(Boolean)) do_.push({ so: x.so, p: sy }); }
    if (!do_.length) { ghi.push(`${m.loai} (${m.mo_ta}): không đo được`); continue; }
    const tinh = ({ p: [[s1, y1], [s2, y2]] }) => D.dang === 'doc' ? { s: (s1 + s2) / 2, y0: Math.min(y1, y2), y1: Math.max(y1, y2) }
      : D.dang === 'ngang' ? { s0: Math.min(s1, s2), s1: Math.max(s1, s2), y: (y1 + y2) / 2 }
      : D.dang === 'chop' ? { s: s1, y: y1, y1: y2 }
      : D.dang === 'vom' ? { s: (s1 + s2) / 2, y: Math.min(y1, y2), rong: Math.abs(s1 - s2), cao: Math.abs(y1 - y2) }
      : { s: (s1 + s2) / 2, y: (y1 + y2) / 2, rong: Math.abs(s1 - s2), cao: Math.abs(y1 - y2) };
    for (const q of do_) (gop.get(m.loai) || gop.set(m.loai, []).get(m.loai)).push({ so: q.so, t: tinh(q), mo_ta: m.mo_ta }); }
  // 30/11 (lần 7–8): donk gom điểm thất thường — khi gộp 2 cái vào một mục, khi tách mỗi ảnh một mục (Opus) → máy KHÔNG tin cách gom của donk:
  //   gộp MỌI điểm cùng loại trên mọi mục + mọi ảnh, phân cụm theo vị trí mét (≤ 2 m), cụm phải có ≥ 2 ảnh KHÁC NHAU mới nhận (một ảnh = không kiểm chéo được → bỏ,
  //   trừ khi cả lượt chỉ có một ảnh). Mỗi ảnh góp tối đa một điểm vào một cụm (điểm gần tâm nhất).
  const viTri = (t) => Object.keys(t).filter((k) => !['rong', 'cao'].includes(k)), cach = (a, b) => Math.max(...viTri(a).map((k) => Math.abs(a[k] - b[k])));
  const vao = (s) => s >= -0.5 && s <= Lm + 0.5, trongMat = (t) => (t.s === undefined || vao(t.s)) && (t.s0 === undefined || (vao(t.s0) && vao(t.s1)));
  for (const [loai, ds0] of gop) { let con = ds0.filter((q) => { if (trongMat(q.t)) return true; ghi.push(`${loai} ảnh ${q.so} {${viTri(q.t).map((k) => q.t[k].toFixed(1)).join('/')}}: ngoài mặt → bỏ`); return false; }); let n = 0;
    while (con.length) { let tot = null;
      for (const q of con) { const cum = [q]; for (const r of con.filter((r) => r !== q && r.so !== q.so && cach(q.t, r.t) <= 2).sort((x, y) => cach(q.t, x.t) - cach(q.t, y.t))) if (!cum.some((c) => c.so === r.so)) cum.push(r);
        if (!tot || cum.length > tot.length) tot = cum; }
      con = con.filter((q) => !tot.includes(q)); const ds = tot.map((q) => q.t), o = { loai }; let lech = 0;
      for (const k of Object.keys(ds[0])) { const v = ds.map((q) => q[k]).filter((x) => x !== undefined); o[k] = +giua(v).toFixed(2); if (!['rong', 'cao'].includes(k)) lech = Math.max(lech, Math.max(...v) - Math.min(...v)); }
      for (const k of ['rong', 'cao']) if (o[k] !== undefined && o[k] < 0.05) delete o[k];
      const nhan = `${loai} (${tot[0].mo_ta}) trên ${tot.length} ảnh [${tot.map((q) => q.so).join(',')}] {${tot.map((q) => `${q.so}:${viTri(q.t).map((k) => q.t[k].toFixed(1)).join('/')}`).join(' ')}}`;
      if (tot.length < 2 && anh.length > 1) ghi.push(`${nhan}: chỉ 1 ảnh, không kiểm chéo được → bỏ`);
      else { o.do = `${tot.length} ảnh, lệch ${lech.toFixed(1)} m`; muc.push(o); n++; ghi.push(`${nhan}: NHẬN ${JSON.stringify(o)}`); } } }
  return { muc, ghi }; }

// 3b. SỬA: donk viết lại mục cua-so.json của mặt này
const Lm = vung.hinh.L, Y0 = vung.hinh.y0, Y1 = vung.hinh.y1;
const KHOA_DANG = { doc: ['s', 'y0', 'y1', 'rong', 'nho'], ngang: ['s0', 's1', 'y', 'cao', 'nho'], khoi: ['s', 'y', 'rong', 'cao', 'nho'], dan: ['s', 'y', 'rong', 'cao'], vom: ['s', 'y', 'rong', 'cao'], chop: ['s', 'y', 'y1', 'rong'] };
const SCHEMA_SUA = { type: 'object', additionalProperties: false, required: ['ly_do', 'hang', 'go', 'chi_tiet'], properties: {
  chi_tiet: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['loai'], properties: { loai: { type: 'string', enum: LOAI_DUNG },
    s: { type: 'number' }, s0: { type: 'number' }, s1: { type: 'number' }, y: { type: 'number' }, y0: { type: 'number' }, y1: { type: 'number' }, rong: { type: 'number' }, cao: { type: 'number' }, nho: { type: 'number' }, mau: { type: 'string' } } } },
  ly_do: { type: 'string' },
  hang: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['y0', 'y1', 'cum'], properties: {
    y0: { type: 'number' }, y1: { type: 'number' }, cum: { type: 'array', items: { type: 'array', items: { type: 'number' }, minItems: 3, maxItems: 3 } } } } },
  go: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['y'], properties: { y: { type: 'number' }, cao: { type: 'number' }, nho: { type: 'number' }, s0: { type: 'number' }, s1: { type: 'number' } } } },
  mau: { type: 'object', additionalProperties: false, required: ['duoi', 'tren', 'y'], properties: { duoi: { type: 'string' }, tren: { type: 'string' }, y: { type: 'number' } } } } };
const SYSTEM_SUA = `Bạn là kỹ sư dựng mô hình 3D lâu đài Neuschwanstein theo ảnh thật. Nhiệm vụ: VIẾT LẠI số đo mặt tường ${vung.id} để mô hình khớp ảnh thật.
Hệ toạ độ mặt: s = mét dọc chân tường tính từ đầu A (nhãn s0) tới đầu B (s${Math.round(Lm)}), mặt rộng ${Lm} m; y = độ cao tuyệt đối (mét), mặt chạy từ y${Y0} tới y${Y1}.
Ảnh "ẢNH THẬT CÓ LƯỚI" vẽ sẵn lưới: đường dọc xanh lơ = s (nhãn s0, s2, s4…), đường ngang hồng = y (nhãn y30, y32…). ĐỌC SỐ TRỰC TIẾP trên lưới này, không đoán.
Ảnh "MÔ HÌNH CÓ KHUNG" vẽ khung vàng mỗi cụm cửa đang có, nhãn h<hàng>c<cụm> trùng thứ tự trong JSON hiện tại.
Trả về JSON:
- hang: mọi hàng cửa sổ thấy trên ảnh thật (trên → dưới hay dưới → trên đều được). Mỗi hàng: y0 = bậu cửa, y1 = đỉnh vòm cửa (mét tuyệt đối); cum = [[s0, s1, số_ô]] — một cụm là các ô cửa liền nhau chung khung (cửa đôi = 2 ô, ba ô = 3, cửa đơn = 1); s0/s1 là mép trái/phải cả cụm.
  Đếm ĐÚNG số cụm và số ô từng cụm trên ảnh thật. Phần bị cây che: giữ như hiện tại nếu không thấy rõ.
- go: gờ đá ngang nổi (diềm, gờ tầng) thấy trên ảnh thật: y (mét), cao (bề cao gờ, mặc định 0.22), nho (độ nhô, mặc định 0.2), s0/s1 nếu gờ không chạy hết mặt. Diềm dưới mái thường cao 0.4–0.8.
- mau (không bắt buộc): màu tường hex nếu mô hình lệch màu rõ — duoi = màu phần dưới y, tren = màu phần trên y (một màu thì duoi = tren).
- chi_tiet: MỌI chi tiết mặt đứng khác thấy trên ảnh thật, theo danh mục khoá dưới đây (BẮT BUỘC có đủ các mục trong danh sách THIẾU máy gửi kèm). Mỗi khoá có cách ghi toạ độ:
  dạng doc (trụ đứng: ong_nuoc, tru_ap, da_goc, cot, ong_khoi, cot_co, thu_loi): s, y0, y1 · dạng ngang (dải: chan_tuong, dai_trang_tri, diem_vom_nho, diem_rang, phao_mai, lan_can, rang_cua, mang_xoi): s0, s1, y (tâm), cao
  dạng khối / tấm (còn lại): s, y (TÂM), rong, cao · vom_mu: s (tâm), y (chân), rong, cao · chop_nhon: s, y (chân), y1 (mũi), rong. rong/cao/nho/mau không ghi thì máy dùng mặc định của khoá.
  Danh mục (khoá = tên):
${moTaDanhMuc().split('\n').filter((l) => !l.startsWith('vat_truoc')).map((l) => '    ' + l).join('\n')}
- ly_do: tóm tắt đã đổi gì so với bản hiện tại, tiếng Việt có dấu.
Ràng buộc: 0 ≤ s0 < s1 ≤ ${Lm}; ${Y0} ≤ y0 < y1 ≤ ${Y1}; mỗi ô rộng 0.3–2 m; cửa cao 0.8–5 m; các hàng không chồng lên nhau.`;
function kiemSua(d) {
  const loi = [];
  if (!Array.isArray(d.hang) || !d.hang.length) loi.push('không có hàng cửa nào');
  const hang = (d.hang || []).map((h) => ({ y0: +(+h.y0).toFixed(2), y1: +(+h.y1).toFixed(2), cum: (h.cum || []).map(([a, b, n]) => [+(+a).toFixed(2), +(+b).toFixed(2), Math.round(n)]) })).sort((a, b) => b.y0 - a.y0);
  for (const [i, h] of hang.entries()) {
    if (!(h.y0 >= Y0 - 0.5 && h.y1 <= Y1 + 0.5 && h.y1 > h.y0)) loi.push(`hàng ${i + 1}: y ${h.y0}–${h.y1} ngoài mặt ${Y0}–${Y1}`);
    if (h.y1 - h.y0 < 0.8 || h.y1 - h.y0 > 5) loi.push(`hàng ${i + 1}: cao ${(h.y1 - h.y0).toFixed(2)} m`);
    if (i && h.y1 > hang[i - 1].y0 + 0.05) loi.push(`hàng ${i + 1} chồng hàng ${i}`);
    if (!h.cum.length) loi.push(`hàng ${i + 1} không có cụm`);
    const cs = [...h.cum].sort((a, b) => a[0] - b[0]);
    for (const [j, [a, b, n]] of cs.entries()) {
      if (!(a >= -0.3 && b <= Lm + 0.6 && b > a)) loi.push(`hàng ${i + 1} cụm ${j + 1}: s ${a}–${b} ngoài 0–${Lm}`);
      if (!(n >= 1 && n <= 8)) loi.push(`hàng ${i + 1} cụm ${j + 1}: ${n} ô`);
      const w = (b - a) / n; if (w < 0.2 || w > 2.2) loi.push(`hàng ${i + 1} cụm ${j + 1}: ô rộng ${w.toFixed(2)} m`);
      if (j && a < cs[j - 1][1] - 0.05) loi.push(`hàng ${i + 1}: cụm ${j} chồng cụm ${j + 1}`);
    }
    h.cum = cs;
  }
  const go = (d.go || []).filter((g) => Number.isFinite(+g.y)).slice(0, 14).map((g) => { const o = { y: +(+g.y).toFixed(2) }; for (const k of ['cao', 'nho', 's0', 's1']) if (Number.isFinite(+g[k]) && g[k] != null) o[k] = +(+g[k]).toFixed(2); return o; });
  for (const g of go) if (g.y < Y0 - 0.5 || g.y > Y1 + 1) loi.push(`gờ y ${g.y} ngoài mặt`);
  for (const g of go) { g.cao = Math.min(1.2, Math.max(0.1, g.cao ?? 0.22)); g.nho = Math.min(0.6, Math.max(0.08, g.nho ?? 0.2)); }
  const hex = /^#[0-9a-f]{6}$/i, mau = d.mau && hex.test(d.mau.duoi) && hex.test(d.mau.tren) && Number.isFinite(+d.mau.y) ? { duoi: d.mau.duoi, tren: d.mau.tren, y: +(+d.mau.y).toFixed(2) } : null;
  const r2 = (v) => (Number.isFinite(+v) && v !== null && v !== '' ? +(+v).toFixed(2) : undefined), chi_tiet = [], boMuc = [];
  for (const [i, c] of (Array.isArray(d.chi_tiet) ? d.chi_tiet : []).slice(0, 80).entries()) { const D = CHI_TIET[c.loai]; if (!D || D.dang === 'ngoai') { loi.push(`chi tiết ${i + 1}: loại ${c.loai} không dựng được`); continue; }
    // mỗi dạng chỉ nhận đúng khoá của nó (doc: dài = y0→y1, không có 'cao'; ngang: dài = s0→s1, không có 'rong') — khoá thừa bỏ đi, không làm hỏng mục
    const o = { loai: c.loai }; for (const k of KHOA_DANG[D.dang]) { const v = r2(c[k]); if (v !== undefined && !(['rong', 'cao', 'nho'].includes(k) && v <= 0)) o[k] = v; } if (hex.test(c.mau || '')) o.mau = c.mau; // ≤ 0 = 'dùng mặc định của khoá'
    const loiMuc = []; { const loi = loiMuc;
    const trongS = (s) => s >= -0.5 && s <= Lm + 0.5, trongY = (y) => y >= Y0 - 1 && y <= Y1 + 6, ten = `chi tiết ${i + 1} (${c.loai})`;
    if (D.dang === 'doc') { if (!(trongS(o.s) && trongY(o.y0) && trongY(o.y1) && o.y1 - o.y0 >= 0.2)) loi.push(`${ten}: cần s trong 0–${Lm}, y0 < y1 trong mặt`); }
    else if (D.dang === 'ngang') { if (!(trongY(o.y) && (o.s0 ?? 0) < (o.s1 ?? Lm) && trongS(o.s0 ?? 0) && trongS(o.s1 ?? Lm))) loi.push(`${ten}: cần y trong mặt, 0 ≤ s0 < s1 ≤ ${Lm}`); }
    else if (!(trongS(o.s) && trongY(o.y))) loi.push(`${ten}: cần s trong 0–${Lm}, y trong ${Y0}–${Y1}`);
    if (D.dang === 'chop' && !(o.y1 > o.y)) loi.push(`${ten}: chóp cần y1 (mũi) > y (chân)`);
    for (const [k, tran] of [['rong', 12], ['cao', 12], ['nho', 2.5]]) if (o[k] !== undefined && !(o[k] > 0 && o[k] <= tran)) loi.push(`${ten}: ${k} ${o[k]} m`); }
    // mục sai chỉ bỏ MỤC ĐÓ (kiểm kê vòng sau vẫn thấy thiếu → donk được hỏi lại), không chặn cả đề xuất
    if (loiMuc.length) boMuc.push(...loiMuc); else chi_tiet.push(o); }
  if (boMuc.length) console.log(`    bỏ ${boMuc.length} chi tiết sai số: ${boMuc.slice(0, 6).join('; ')}`);
  return { loi, muc: { hang, go, chi_tiet, ...(mau ? { mau } : {}) } };
}
async function deXuat(CAT, kq, muc, loiTruoc, kk) {
  const ht = { hang: muc?.hang || [], go: muc?.go || [], chi_tiet: muc?.chi_tiet || [], ...(muc?.mau ? { mau: muc.mau } : {}) };
  const noiDung = [{ type: 'text', text: `JSON HIỆN TẠI của mặt ${vung.id}:\n${JSON.stringify(ht)}\n\nLỖI vừa chấm (${kq.diem}/100):\n${kq.loi.map((l) => `- [${l.muc}] ${l.loai}: ${l.mo_ta} → ${l.de_xuat}`).join('\n')}` +
    (kk?.thieu?.length ? `\n\nTHIẾU (kiểm kê theo danh mục: ảnh thật có, mô hình chưa có — PHẢI thêm vào chi_tiet):\n${kk.thieu.map((t) => `- ${t.loai} (${t.ten}): ảnh thật ${t.that}, mô hình ${t.mo_hinh}${t.vi_tri ? ' · ' + t.vi_tri : ''}`).join('\n')}` : '') +
    (kk?.thua?.length ? `\n\nTHỪA (mô hình có, ảnh thật không): ${kk.thua.map((t) => `${t.loai} ${t.mo_hinh}>${t.that}`).join(', ')}` : '') +
    (loiTruoc ? `\n\nBản đề xuất trước bị máy TỪ CHỐI vì: ${loiTruoc}. Sửa lại cho đúng ràng buộc.` : '') }];
  for (const [j, c] of CAT.entries()) noiDung.push({ type: 'text', text: `Cặp ${j + 1} — ẢNH THẬT CÓ LƯỚI (${c.tep}):` }, { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: c.thatLuoi } },
    { type: 'text', text: `Cặp ${j + 1} — ẢNH THẬT (không lưới, để nhìn rõ cửa):` }, { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: c.that } },
    { type: 'text', text: `Cặp ${j + 1} — MÔ HÌNH CÓ KHUNG:` }, { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: c.moHinhHop } });
  return goi('sua', { system: SYSTEM_SUA, messages: [{ role: 'user', content: noiDung }], schema: SCHEMA_SUA, max_tokens: 4000 });
}

// 3c. SO CẶP: điểm tuyệt đối nhiễu ±10 giữa hai lần chấm (lượt đầu 30/11: gốc 54, bản đủ 5 hàng cửa đôi/ba 52) → chọn bản bằng phép so cặp bản cũ ↔ bản mới
//     trên cùng ảnh thật, hai lượt đảo thứ tự A/B (khử thiên vị vị trí); bản mới phải thắng CẢ HAI lượt mới được giữ.
const SCHEMA_SO = { type: 'object', additionalProperties: false, required: ['gan_hon', 'ly_do'], properties: { gan_hon: { type: 'string', enum: ['A', 'B', 'ngang'] }, ly_do: { type: 'string' } } };
const SYSTEM_SO = `Bạn là kỹ sư dựng mô hình 3D lâu đài Neuschwanstein theo ảnh thật. Cho ẢNH THẬT và hai MÔ HÌNH A, B dựng ở cùng camera, cùng khung cắt; viền đỏ = mặt tường đang xét.
Chỉ xét phần trong viền đỏ. Mô hình nào khớp ảnh thật HƠN về: số hàng cửa sổ, cao độ từng hàng, số cụm mỗi hàng, số ô mỗi cụm, vị trí ngang của cụm, gờ đá ngang, và chi tiết nhỏ (ống nước, móc neo sắt, con-xon, trang trí, chóp). Bỏ qua màu, ánh sáng, cây che, độ mờ.
Trả lời gan_hon = 'A' hoặc 'B', chỉ 'ngang' khi thật sự không phân biệt được; ly_do ngắn, tiếng Việt có dấu, nêu điểm quyết định.`;
async function soCap(catCu, catMoi) {
  const mot = async (A, B) => { const nd = [];
    for (let j = 0; j < Math.min(A.length, B.length); j++) nd.push({ type: 'text', text: `Góc ${j + 1} — ẢNH THẬT:` }, { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: A[j].that } },
      { type: 'text', text: `Góc ${j + 1} — MÔ HÌNH A:` }, { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: A[j].moHinh } },
      { type: 'text', text: `Góc ${j + 1} — MÔ HÌNH B:` }, { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: B[j].moHinh } });
    return goi('so_cap', { system: SYSTEM_SO, messages: [{ role: 'user', content: nd }], schema: SCHEMA_SO, max_tokens: 800 }); };
  const [l1, l2] = await Promise.all([mot(catCu, catMoi), mot(catMoi, catCu)]); // l1: mới = B · l2: mới = A
  return { moiThang: l1.gan_hon === 'B' && l2.gan_hon === 'A', cuThang: l1.gan_hon === 'A' && l2.gan_hon === 'B', ngang: l1.gan_hon === 'ngang' && l2.gan_hon === 'ngang', ly_do: `A=cũ: ${l1.gan_hon} (${l1.ly_do}) · A=mới: ${l2.gan_hon} (${l2.ly_do})` };
}

// 4. vòng chấm → sửa → dựng lại → chấm
const dat = (kq) => kq.diem >= 85 && !kq.loi.some((l) => l.muc === 'nang');
const VONG = []; let tot = null, loiCuoi = null, VAT_TRUOC = [], DO_MAY = { muc: [], ghi: [] };
try {
  let CAT = await chup(MUC_GOC);
  if (!CAT.length) { await dong(); traLai({ trang_thai: 'can_nguoi', ghi_chu: 'không dựng được khung ảnh (ảnh không còn trong neuschwanstein-anh.json)' }); process.exit(1); }
  if (XEM) VONG.push({ vong: 0, CAT, kq: null, muc: MUC_GOC });
  else {
    let kq = await cham(CAT); VONG.push({ vong: 0, CAT, kq, muc: MUC_GOC }); tot = VONG[0];
    console.log(`  vòng 0 (bản gốc): ${kq.diem}/100 · ${kq.loi.length} lỗi`);
    if (vung.loai === 'mat') { VONG[0].kk = await kiemKe(CAT); console.log(`  kiểm kê: thiếu ${VONG[0].kk.thieu.map((t) => `${t.loai} ${t.mo_hinh}/${t.that}`).join(', ') || 'không'} · vật trước mặt ${VONG[0].kk.vat_truoc.length}`);
      DO_MAY = await dinhVi(CAT, VONG[0].kk.thieu, await napNan()); console.log(`  định vị nhiều ảnh: ${DO_MAY.muc.length} chi tiết máy đo`); for (const g of DO_MAY.ghi) console.log(`    ${g}`);
      if (VONG[0].kk.vat_truoc.length) { VAT_TRUOC = await dungVatTruoc(CAT, VONG[0].kk.vat_truoc); for (const v of VAT_TRUOC) console.log(`    vật trước: ${v.mo_ta} · ${v.ket}`); } }
    const suaDuoc = !KHONG_SUA && vung.loai === 'mat';
    if (!suaDuoc && !KHONG_SUA) console.log('  (mái: chưa có bước sửa tự động — chỉ chấm)');
    for (let v = 1; suaDuoc && v <= SO_VONG && !dat(tot.kq); v++) {
      if (tongUsd * VND_USD > TRAN_VND) { console.log(`  dừng vòng: đã chi ${Math.round(tongUsd * VND_USD)}₫ ≥ trần ${TRAN_VND}₫`); break; }
      const nen = tot; let moi = null, loiTruoc = null;
      for (let thu = 0; thu < 2 && !moi; thu++) { const d = await deXuat(nen.CAT, nen.kq, nen.muc, loiTruoc, nen.kk); const k = kiemSua(d);
        if (k.loi.length) { loiTruoc = k.loi.slice(0, 8).join('; '); console.log(`  vòng ${v}: đề xuất bị từ chối — ${loiTruoc}`); } else { // chi tiết máy đã đo trên nhiều ảnh thay chỗ số donk đọc lưới cho cùng loại
          const loaiDo = new Set(DO_MAY.muc.map((c) => c.loai)); if (loaiDo.size) k.muc.chi_tiet = [...k.muc.chi_tiet.filter((c) => !loaiDo.has(c.loai)), ...DO_MAY.muc];
          moi = { ...(MUC_GOC || {}), ...k.muc, ly_do_ai: d.ly_do }; } }
      if (!moi) { loiCuoi = `đề xuất sửa sai ràng buộc 2 lần: ${loiTruoc}`; break; }
      delete moi.bo_sung; if (!moi.mau && MUC_GOC?.mau) moi.mau = MUC_GOC.mau;
      CS[KHOA] = moi; await pg.reload(); await choTrang();
      CAT = await chup(moi); kq = await cham(CAT);
      VONG.push({ vong: v, CAT, kq, muc: moi, ly_do: moi.ly_do_ai });
      console.log(`  vòng ${v}: ${kq.diem}/100 · ${kq.loi.length} lỗi · ${moi.ly_do_ai?.slice(0, 140)}`);
      const sc = await soCap(nen.CAT, CAT); VONG.at(-1).so_cap = sc;
      const kk = await kiemKe(CAT); VONG.at(-1).kk = kk;
      // giữ bản mới khi: thắng so cặp cả hai lượt, HOẶC lấp bớt chỗ thiếu của kiểm kê mà bản cũ không thắng cả hai lượt VÀ điểm không tụt (30/11: vòng tụt 45→35 vẫn được giữ) (chi tiết nhỏ khó thắng so cặp toàn cảnh)
      const lapThieu = nen.kk && kk.soThieu < nen.kk.soThieu && !sc.cuThang && kq.diem >= nen.kq.diem, giu = sc.moiThang || lapThieu;
      console.log(`    so cặp với vòng ${nen.vong}: ${sc.moiThang ? 'MỚI THẮNG' : sc.cuThang ? 'cũ thắng' : 'hoà/lệch'} · thiếu ${nen.kk?.soThieu ?? '?'} → ${kk.soThieu} → ${giu ? 'giữ' : 'bỏ'} · ${sc.ly_do.slice(0, 160)}`);
      VONG.at(-1).giu = giu; if (giu) tot = VONG.at(-1);
      else if (sc.ngang && !(nen.kk && kk.soThieu < nen.kk.soThieu)) { console.log('  dừng vòng: bản sửa không khác bản tốt nhất (donk hết ý sửa)'); break; }
    }
  }
} catch (e) {
  loiCuoi = e.message;
  if (!VONG.length || !VONG[0].kq) { traLai({ trang_thai: e.het ? 'tam_dung' : 'cho', ghi_chu: (e.het ? 'tạm dừng — hết quota / tiền cổng AI: ' : 'lượt AI hỏng: ') + String(e.message).slice(0, 300) });
    await dong(); console.log(`✗ ${e.het ? 'HẾT QUOTA → tam_dung' : 'AI hỏng'}: ${e.message}`); process.exit(1); }
  console.log(`  ✗ dừng giữa vòng: ${e.message}`);
}
// ghi bản tốt nhất (hơn bản gốc) vào tệp thật
let daGhi = false;
if (tot && tot.vong > 0 && tot.kq.diem >= VONG[0].kq.diem) {
  const ghi = JSON.parse(readFileSync(TEP_CS, 'utf8')); const m = { ...tot.muc }; delete m.ly_do_ai;
  m.nguon_sua = `chay-vung.mjs ${new Date().toISOString().slice(0, 10)} · ${tot.kq.diem}/100 (gốc ${VONG[0].kq.diem}) · ${MODEL}: ${String(tot.ly_do || '').slice(0, 300)}`;
  ghi[KHOA] = m; writeFileSync(TEP_CS, JSON.stringify(ghi, null, 1) + '\n'); daGhi = true;
}
// vật trước mặt đã định vị (hai tia gặp nhau) + là chóp → thêm vào neuschwanstein-chop.json (bỏ nếu đã có chóp trong 2 m)
const chopMoi = [];
if (!XEM) { const TEP_CHOP = du('chop'), CJ = JSON.parse(readFileSync(TEP_CHOP, 'utf8'));
  for (const v of VAT_TRUOC) if (v.chop && v.loai === 'chop_nhon') { if (CJ.chop.some((c) => Math.hypot(c.x - v.chop.x, c.z - v.chop.z) < 2)) { v.ket += ' · đã có chóp ở đó'; continue; }
    const { lech, ...c } = v.chop; CJ.chop.push({ ...c, anh: [], nguon: `chay-vung ${vung.id} ${new Date().toISOString().slice(0, 10)} · ${MODEL} · tia lệch ${lech} m: ${v.mo_ta}`.slice(0, 200) }); chopMoi.push(c); v.ket += ' · đã thêm vào chop.json'; }
  if (chopMoi.length) writeFileSync(TEP_CHOP, JSON.stringify(CJ, null, 1) + '\n'); }
const kqTot = tot?.kq, nangTot = kqTot ? kqTot.loi.filter((l) => l.muc === 'nang').length : 0;
if (!XEM && kqTot) {
  const xong = dat(kqTot) && vung.buoc ? { ten: vung.buoc, ...{ boi: MAY, ly_do: `AI chấm ${kqTot.diem}/100, không lỗi nặng${tot.vong ? ` (sau ${tot.vong} vòng sửa)` : ''}` } } : undefined;
  const dungMai = !dat(kqTot) && VONG.length > 1 && !KHONG_SUA;
  traLai({ trang_thai: dat(kqTot) ? (vung.buoc === 'chi_tiet' ? 'dat' : 'cho') : dungMai && VONG.length - 1 >= SO_VONG ? 'can_nguoi' : 'cho', ...(xong ? { xong_buoc: xong } : {}),
    diem: { ai: kqTot.diem, ai_goc: VONG[0].kq.diem, loi_nang: nangTot, loi: kqTot.loi.length, vong_sua: VONG.length - 1 },
    ghi_chu: `AI ${VONG[0].kq.diem}→${kqTot.diem}/100 sau ${VONG.length - 1} vòng sửa${daGhi ? ' (đã ghi cua-so.json, chờ đẩy)' : ''}${tot?.kk ? ` · thiếu chi tiết ${VONG[0].kk?.soThieu ?? '?'}→${tot.kk.soThieu}` : ''}${chopMoi.length ? ` · +${chopMoi.length} chóp` : ''}: ${kqTot.tom_tat}${loiCuoi ? ' · dừng: ' + loiCuoi : ''}`.slice(0, 600) });
}

// 5. tờ báo cáo: mỗi vòng một hàng (ảnh thật | mô hình cặp 1) + điểm + lỗi
const thuMuc = join(GOC, '.bao-vung', vung.id.replace(/[^a-z0-9]+/gi, '_')); mkdirSync(thuMuc, { recursive: true });
const esc = (s) => String(s ?? '').replace(/[<>&]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' })[c]);
const MAU = { nang: '#ff3b30', vua: '#ff9a2e', nhe: '#ffd400' };
const vnd = Math.round(tongUsd * VND_USD), mauDiem = (d) => (d >= 85 ? '#3ee07a' : d >= 60 ? '#ffd400' : '#ff3b30');
const html = `<!doctype html><meta charset="utf-8"><body style="margin:0;background:#14161b;color:#e8e8e8;font:15px system-ui;padding:18px;width:1500px">
<div style="font-size:22px;font-weight:700">Hàng đợi vùng · ${esc(vung.id)} ${vung.ten ? '· ' + esc(vung.ten) : ''}</div>
<div style="opacity:.85;margin:4px 0 12px">${vung.loai === 'mat' ? 'mặt tường' : 'mái'} · bước ${esc(vung.buoc)} · ${new Date().toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })} (GMT+7) · ${esc(MODEL)} · ${LUOT.length} lượt AI · ${LUOT.reduce((s, l) => s + l.vao, 0)} token vào / ${LUOT.reduce((s, l) => s + l.ra, 0)} ra · <b>$${tongUsd.toFixed(4)} ≈ ${vnd.toLocaleString('vi-VN')}₫</b>
${kqTot ? ` · <b style="color:${mauDiem(kqTot.diem)}">${VONG[0].kq.diem} → ${kqTot.diem}/100</b>${dat(kqTot) ? ' ĐẠT' : ''}${daGhi ? ' · đã ghi cua-so.json (vòng ' + tot.vong + ')' : ''}` : XEM ? ' · <b>chạy thử --xem, chưa gọi AI</b>' : ''}${loiCuoi ? ` · <span style="color:#ff9a2e">dừng: ${esc(loiCuoi)}</span>` : ''}</div>
${VONG.map((V) => { const c = V.CAT[0]; return `<div style="border-top:2px solid #333;padding-top:8px;margin-top:8px"><div style="font-size:18px;margin-bottom:6px"><b>${V.vong ? 'Vòng sửa ' + V.vong : 'Bản gốc'}</b>${V.kq ? ` — <b style="color:${mauDiem(V.kq.diem)}">${V.kq.diem}/100</b> ${esc(V.kq.tom_tat)}` : ''}${V.ly_do ? `<div style="color:#9fd;font-size:14px">donk sửa: ${esc(V.ly_do)}</div>` : ''}${V.so_cap ? `<div style="font-size:14px;color:${V.giu ? '#3ee07a' : '#ff9a2e'}">so cặp: ${V.so_cap.moiThang ? 'thắng bản trước' : V.so_cap.cuThang ? 'bản trước thắng' : 'hoà'} → ${V.giu ? 'giữ' : 'bỏ'} · ${esc(V.so_cap.ly_do)}</div>` : ''}${V.kk ? `<div style="font-size:14px;margin-top:4px">kiểm kê chi tiết (ảnh thật / mô hình): ${[...new Set([...Object.keys(V.kk.that), ...Object.keys(V.kk.mo_hinh)])].map((k) => { const t = V.kk.that[k] || 0, m = V.kk.mo_hinh[k] || 0; return `<span style="color:${t > m ? '#ff3b30' : t < m ? '#ff9a2e' : '#3ee07a'};margin-right:10px">${esc(CHI_TIET[k]?.ten.split(' (')[0] || k)} ${t}/${m}</span>`; }).join('')} · <b>thiếu ${V.kk.soThieu}</b></div>` : ''}</div>
<div style="display:flex;gap:10px"><figure style="margin:0;flex:1"><img style="width:100%" src="data:image/jpeg;base64,${V.vong ? c.that : (c.thatLuoi || c.that)}"><figcaption style="opacity:.7">ảnh thật · ${esc(c.tep)}${!V.vong && c.thatLuoi ? ' · lưới mét gửi donk' : ''}</figcaption></figure>
<figure style="margin:0;flex:1"><img style="width:100%" src="data:image/jpeg;base64,${c.moHinhHop || c.moHinh}"><figcaption style="opacity:.7">mô hình cùng camera · khung vàng = cụm cửa trong dữ liệu</figcaption></figure></div>
${V.kq ? `<table style="border-collapse:collapse;width:100%;margin-top:6px">${V.kq.loi.map((l) => `<tr style="border-top:1px solid #333"><td style="padding:5px;color:${MAU[l.muc]};white-space:nowrap">■ ${esc(l.muc)}</td><td style="padding:5px;white-space:nowrap">${esc(l.loai)}</td><td style="padding:5px">${esc(l.mo_ta)}</td><td style="padding:5px;color:#9fd">${esc(l.de_xuat)}</td></tr>`).join('')}</table>` : ''}</div>`; }).join('')}
${VAT_TRUOC.length ? `<div style="border-top:2px solid #333;margin-top:8px;padding-top:6px"><b>Vật đứng trước mặt tường</b>${VAT_TRUOC.map((v) => `<div>■ ${esc(v.mo_ta)} (${esc(v.loai)}) — ${esc(v.ket)}${v.chop ? ` · x ${v.chop.x} z ${v.chop.z} y ${v.chop.yChan}→${v.chop.yDinh}` : ''}</div>`).join('')}</div>` : ''}
</body>`;
writeFileSync(join(thuMuc, 'bao-cao.html'), html);
if (kqTot) writeFileSync(join(thuMuc, 'kq.json'), JSON.stringify({ vung: vung.id, model: MODEL, chi_usd: tongUsd, goc: VONG[0].kq, vong: VONG.slice(1).map((V) => ({ vong: V.vong, kq: V.kq, muc: V.muc })), tot: tot.vong, da_ghi: daGhi, luot: LUOT.map(({ kq, ...l }) => l) }, null, 2));
await pg.goto('about:blank'); await pg.setViewportSize({ width: 1536, height: 900 }); await pg.setContent(html); await pg.waitForTimeout(300);
await pg.screenshot({ path: join(thuMuc, 'bao-cao.png'), fullPage: true });
await dong();
console.log(kqTot ? `✓ ${VONG[0].kq.diem} → ${kqTot.diem}/100 sau ${VONG.length - 1} vòng sửa${dat(kqTot) ? ' · ĐẠT' : ''}${daGhi ? ` · đã ghi ${TEP_CS}` : ''} · ${LUOT.length} lượt AI · $${tongUsd.toFixed(4)} ≈ ${vnd}₫` : '✓ đã dựng cặp ảnh (chưa gọi AI)');
console.log(`  báo cáo: ${join(thuMuc, 'bao-cao.png')}`);
