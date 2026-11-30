#!/usr/bin/env node
// MÁY CHẠY HÀNG ĐỢI VÙNG (30/11/2026) — lấy MỘT vùng trong castle.vung (chia-vung.mjs đã chia), cho AI ngoài (cổng AI chung, packages/cong-ai) so ẢNH THẬT với MÔ HÌNH
// ở đúng khung vùng đó, ghi kết quả + tiền thật về DB, chụp tờ báo cáo. Chạy tay, một lượt một vùng (không phải tiến trình nền).
//   node apps/castle/scripts/chay-vung.mjs [--id 'way/223110819#7'] [--model sonnet|haiku|opus] [--xem]
//   Bóc tách công trình CHỈ do donk làm (anh chốt 30/11/2026): --model phải là donk:*, cổng trả tuyến khác thì lượt bị coi là hỏng, không ghi kết quả.
//   --xem: dựng ảnh cắt + tờ báo cáo, KHÔNG gọi AI, không ghi DB (0₫).
// Một lượt = CHẤM rồi SỬA TỰ ĐỘNG (anh 30/11/2026: "cả việc fix cũng phải làm luôn"): donk chấm 0–100 + lỗi → chưa đạt thì donk đề xuất MỤC MỚI cho mặt đó trong
//   neuschwanstein-cua-so.json (hàng / cụm cửa, gờ đá go[], màu tường mau) dựa trên lưới mét vẽ lên ảnh thật → máy kiểm số (trong mặt, không chồng) → dựng lại
//   TRONG BỘ NHỚ (moTrang tamTep, chưa ghi tệp) → donk SO CẶP bản mới với bản tốt nhất (hai lượt đảo A/B, phải thắng cả hai); lặp tối đa --vong (mặc định 5) tới khi đạt (≥ 85, không lỗi nặng). Bản điểm cao nhất (hơn bản gốc)
//   được GHI vào public/du-lieu/neuschwanstein-cua-so.json (đẩy lên như mọi sửa khác). Mái (loai 'mai') hiện chỉ chấm, chưa có bước sửa.
//   --khong-sua: chỉ chấm như cũ. Trần tiền mỗi lượt 5.000₫ (luật chi < 5.000₫ tự chạy) — chạm trần thì dừng vòng.
// Hết tiền / hết quota (402 · 429 · quota · credit) → vùng sang 'tam_dung', máy dừng; nạp thêm rồi chạy lại lệnh này: vùng tam_dung được lấy TRƯỚC, không làm lại vùng đã xong.
// Tờ báo cáo: apps/castle/.bao-vung/<id>/bao-cao.png (ảnh thật | mô hình, viền vùng đỏ, bảng lỗi).
// tra-repo-ok: keo nội bộ — gọi hàm có sẵn của trang (__ns.moSo) + cổng AI nhà + hàng đợi /mp/vung.
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { GOC, LAU, moTrang, du } from './chung.mjs';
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
//    luoi: thêm bản có LƯỚI MÉT (s dọc cạnh từ đầu A, y tuyệt đối) trên ảnh thật + khung từng cụm cửa hiện có (h<hàng>c<cụm>) trên mô hình — cho bước sửa đọc số
const KHONG_SUA = process.argv.includes('--khong-sua'), SO_VONG = Math.max(0, +(thamSo('--vong') ?? 5)), TRAN_VND = 5000;
const KHOA = vung.id, TEP_CS = du('cua-so'), CS = JSON.parse(readFileSync(TEP_CS, 'utf8')), tamTep = { [`${LAU}-cua-so.json`]: CS };
const MUC_GOC = CS[KHOA] ? JSON.parse(JSON.stringify(CS[KHOA])) : null;
const { pg, dong } = await moTrang({ khung: { width: 1920, height: 1440 }, tamTep });
async function choTrang() { await pg.waitForFunction(() => window.__ns?.moSo, null, { timeout: 120e3 }); await pg.waitForTimeout(6000); }
await choTrang();
async function chup(muc) {
  const CAT = [];
  for (const a of anhKhop.slice(0, 2)) {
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
      const ra = (im, phu) => { const W = im.naturalWidth, H = im.naturalHeight, sw = (x1 - x0) * W, sh = (y1 - y0) * H, s = Math.min(1, 1024 / Math.max(sw, sh));
        const c = document.createElement('canvas'); c.width = Math.round(sw * s); c.height = Math.round(sh * s); const g = c.getContext('2d'); g.drawImage(im, x0 * W, y0 * H, sw, sh, 0, 0, c.width, c.height);
        const X = ([u, v]) => [((u - x0) / (x1 - x0)) * c.width, ((v - y0) / (y1 - y0)) * c.height];
        const duong = (ds, dong) => { g.beginPath(); ds.forEach((p, j) => { const [a, b] = X(p); j ? g.lineTo(a, b) : g.moveTo(a, b); }); if (dong) g.closePath(); g.stroke(); };
        if (phu === 'luoi' && luoi) { g.font = 'bold 13px system-ui'; g.lineWidth = 1;
          for (const l of luoi.s) { g.strokeStyle = l.t % 10 === 0 ? 'rgba(0,255,255,.95)' : 'rgba(0,255,255,.45)'; duong(l.p); const [a, b] = X(l.p[0]); g.fillStyle = '#0ff'; g.fillText('s' + l.t, a - 8, b + 14); }
          for (const l of luoi.y) { g.strokeStyle = l.t % 10 === 0 ? 'rgba(255,0,255,.95)' : 'rgba(255,0,255,.45)'; duong(l.p); const [a, b] = X(l.p[0]); g.fillStyle = '#f0f'; g.fillText('y' + l.t, a - 34, b + 4); } }
        if (phu === 'hop' && hop) { g.font = 'bold 12px system-ui'; g.lineWidth = 2; g.strokeStyle = '#ffd400'; g.fillStyle = '#ffd400';
          for (const h of hop) { duong(h.p, true); const [a, b] = X(h.p[3]); g.fillText(h.t, a, b - 3); } }
        g.strokeStyle = '#ff2a2a'; g.lineWidth = 3; duong(poly, true);
        return c.toDataURL('image/jpeg', 0.85).split(',')[1]; };
      return { that: ra(that), moHinh: ra(mh), thatLuoi: luoi ? ra(that, 'luoi') : null, moHinhHop: hop ? ra(mh, 'hop') : null, khung: [x0, y0, x1, y1].map((t) => +t.toFixed(3)) };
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

// 3b. SỬA: donk viết lại mục cua-so.json của mặt này
const Lm = vung.hinh.L, Y0 = vung.hinh.y0, Y1 = vung.hinh.y1;
const SCHEMA_SUA = { type: 'object', additionalProperties: false, required: ['ly_do', 'hang', 'go'], properties: {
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
  return { loi, muc: { hang, go, ...(mau ? { mau } : {}) } };
}
async function deXuat(CAT, kq, muc, loiTruoc) {
  const ht = { hang: muc?.hang || [], go: muc?.go || [], ...(muc?.mau ? { mau: muc.mau } : {}) };
  const noiDung = [{ type: 'text', text: `JSON HIỆN TẠI của mặt ${vung.id}:\n${JSON.stringify(ht)}\n\nLỖI vừa chấm (${kq.diem}/100):\n${kq.loi.map((l) => `- [${l.muc}] ${l.loai}: ${l.mo_ta} → ${l.de_xuat}`).join('\n')}` +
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
Chỉ xét phần trong viền đỏ. Mô hình nào khớp ảnh thật HƠN về: số hàng cửa sổ, cao độ từng hàng, số cụm mỗi hàng, số ô mỗi cụm, vị trí ngang của cụm, gờ đá ngang. Bỏ qua màu, ánh sáng, cây che, độ mờ.
Trả lời gan_hon = 'A' hoặc 'B', chỉ 'ngang' khi thật sự không phân biệt được; ly_do ngắn, tiếng Việt có dấu, nêu điểm quyết định.`;
async function soCap(catCu, catMoi) {
  const mot = async (A, B) => { const nd = [];
    for (let j = 0; j < Math.min(A.length, B.length); j++) nd.push({ type: 'text', text: `Góc ${j + 1} — ẢNH THẬT:` }, { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: A[j].that } },
      { type: 'text', text: `Góc ${j + 1} — MÔ HÌNH A:` }, { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: A[j].moHinh } },
      { type: 'text', text: `Góc ${j + 1} — MÔ HÌNH B:` }, { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: B[j].moHinh } });
    return goi('so_cap', { system: SYSTEM_SO, messages: [{ role: 'user', content: nd }], schema: SCHEMA_SO, max_tokens: 800 }); };
  const [l1, l2] = await Promise.all([mot(catCu, catMoi), mot(catMoi, catCu)]); // l1: mới = B · l2: mới = A
  return { moiThang: l1.gan_hon === 'B' && l2.gan_hon === 'A', ngang: l1.gan_hon === 'ngang' && l2.gan_hon === 'ngang', ly_do: `A=cũ: ${l1.gan_hon} (${l1.ly_do}) · A=mới: ${l2.gan_hon} (${l2.ly_do})` };
}

// 4. vòng chấm → sửa → dựng lại → chấm
const dat = (kq) => kq.diem >= 85 && !kq.loi.some((l) => l.muc === 'nang');
const VONG = []; let tot = null, loiCuoi = null;
try {
  let CAT = await chup(MUC_GOC);
  if (!CAT.length) { await dong(); traLai({ trang_thai: 'can_nguoi', ghi_chu: 'không dựng được khung ảnh (ảnh không còn trong neuschwanstein-anh.json)' }); process.exit(1); }
  if (XEM) VONG.push({ vong: 0, CAT, kq: null, muc: MUC_GOC });
  else {
    let kq = await cham(CAT); VONG.push({ vong: 0, CAT, kq, muc: MUC_GOC }); tot = VONG[0];
    console.log(`  vòng 0 (bản gốc): ${kq.diem}/100 · ${kq.loi.length} lỗi`);
    const suaDuoc = !KHONG_SUA && vung.loai === 'mat';
    if (!suaDuoc && !KHONG_SUA) console.log('  (mái: chưa có bước sửa tự động — chỉ chấm)');
    for (let v = 1; suaDuoc && v <= SO_VONG && !dat(tot.kq); v++) {
      if (tongUsd * VND_USD > TRAN_VND) { console.log(`  dừng vòng: đã chi ${Math.round(tongUsd * VND_USD)}₫ ≥ trần ${TRAN_VND}₫`); break; }
      const nen = tot; let moi = null, loiTruoc = null;
      for (let thu = 0; thu < 2 && !moi; thu++) { const d = await deXuat(nen.CAT, nen.kq, nen.muc, loiTruoc); const k = kiemSua(d);
        if (k.loi.length) { loiTruoc = k.loi.slice(0, 8).join('; '); console.log(`  vòng ${v}: đề xuất bị từ chối — ${loiTruoc}`); } else moi = { ...(MUC_GOC || {}), ...k.muc, ly_do_ai: d.ly_do }; }
      if (!moi) { loiCuoi = `đề xuất sửa sai ràng buộc 2 lần: ${loiTruoc}`; break; }
      delete moi.bo_sung; if (!moi.mau && MUC_GOC?.mau) moi.mau = MUC_GOC.mau;
      CS[KHOA] = moi; await pg.reload(); await choTrang();
      CAT = await chup(moi); kq = await cham(CAT);
      VONG.push({ vong: v, CAT, kq, muc: moi, ly_do: moi.ly_do_ai });
      console.log(`  vòng ${v}: ${kq.diem}/100 · ${kq.loi.length} lỗi · ${moi.ly_do_ai?.slice(0, 140)}`);
      const sc = await soCap(nen.CAT, CAT); VONG.at(-1).so_cap = sc;
      console.log(`    so cặp với vòng ${nen.vong}: ${sc.moiThang ? 'MỚI THẮNG → giữ' : 'không thắng → bỏ'} · ${sc.ly_do.slice(0, 200)}`);
      if (sc.moiThang) tot = VONG.at(-1);
      else if (sc.ngang) { console.log('  dừng vòng: bản sửa không khác bản tốt nhất (donk hết ý sửa)'); break; }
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
if (tot && tot.vong > 0) {
  const ghi = JSON.parse(readFileSync(TEP_CS, 'utf8')); const m = { ...tot.muc }; delete m.ly_do_ai;
  m.nguon_sua = `chay-vung.mjs ${new Date().toISOString().slice(0, 10)} · ${tot.kq.diem}/100 (gốc ${VONG[0].kq.diem}) · ${MODEL}: ${String(tot.ly_do || '').slice(0, 300)}`;
  ghi[KHOA] = m; writeFileSync(TEP_CS, JSON.stringify(ghi, null, 1) + '\n'); daGhi = true;
}
const kqTot = tot?.kq, nangTot = kqTot ? kqTot.loi.filter((l) => l.muc === 'nang').length : 0;
if (!XEM && kqTot) {
  const xong = dat(kqTot) && vung.buoc ? { ten: vung.buoc, ...{ boi: MAY, ly_do: `AI chấm ${kqTot.diem}/100, không lỗi nặng${tot.vong ? ` (sau ${tot.vong} vòng sửa)` : ''}` } } : undefined;
  const dungMai = !dat(kqTot) && VONG.length > 1 && !KHONG_SUA;
  traLai({ trang_thai: dat(kqTot) ? (vung.buoc === 'chi_tiet' ? 'dat' : 'cho') : dungMai && VONG.length - 1 >= SO_VONG ? 'can_nguoi' : 'cho', ...(xong ? { xong_buoc: xong } : {}),
    diem: { ai: kqTot.diem, ai_goc: VONG[0].kq.diem, loi_nang: nangTot, loi: kqTot.loi.length, vong_sua: VONG.length - 1 },
    ghi_chu: `AI ${VONG[0].kq.diem}→${kqTot.diem}/100 sau ${VONG.length - 1} vòng sửa${daGhi ? ' (đã ghi cua-so.json, chờ đẩy)' : ''}: ${kqTot.tom_tat}${loiCuoi ? ' · dừng: ' + loiCuoi : ''}`.slice(0, 600) });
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
${VONG.map((V) => { const c = V.CAT[0]; return `<div style="border-top:2px solid #333;padding-top:8px;margin-top:8px"><div style="font-size:18px;margin-bottom:6px"><b>${V.vong ? 'Vòng sửa ' + V.vong : 'Bản gốc'}</b>${V.kq ? ` — <b style="color:${mauDiem(V.kq.diem)}">${V.kq.diem}/100</b> ${esc(V.kq.tom_tat)}` : ''}${V.ly_do ? `<div style="color:#9fd;font-size:14px">donk sửa: ${esc(V.ly_do)}</div>` : ''}${V.so_cap ? `<div style="font-size:14px;color:${V.so_cap.moiThang ? '#3ee07a' : '#ff9a2e'}">so cặp: ${V.so_cap.moiThang ? 'thắng bản trước → giữ' : 'không thắng → bỏ'} · ${esc(V.so_cap.ly_do)}</div>` : ''}</div>
<div style="display:flex;gap:10px"><figure style="margin:0;flex:1"><img style="width:100%" src="data:image/jpeg;base64,${V.vong ? c.that : (c.thatLuoi || c.that)}"><figcaption style="opacity:.7">ảnh thật · ${esc(c.tep)}${!V.vong && c.thatLuoi ? ' · lưới mét gửi donk' : ''}</figcaption></figure>
<figure style="margin:0;flex:1"><img style="width:100%" src="data:image/jpeg;base64,${c.moHinhHop || c.moHinh}"><figcaption style="opacity:.7">mô hình cùng camera · khung vàng = cụm cửa trong dữ liệu</figcaption></figure></div>
${V.kq ? `<table style="border-collapse:collapse;width:100%;margin-top:6px">${V.kq.loi.map((l) => `<tr style="border-top:1px solid #333"><td style="padding:5px;color:${MAU[l.muc]};white-space:nowrap">■ ${esc(l.muc)}</td><td style="padding:5px;white-space:nowrap">${esc(l.loai)}</td><td style="padding:5px">${esc(l.mo_ta)}</td><td style="padding:5px;color:#9fd">${esc(l.de_xuat)}</td></tr>`).join('')}</table>` : ''}</div>`; }).join('')}
</body>`;
writeFileSync(join(thuMuc, 'bao-cao.html'), html);
if (kqTot) writeFileSync(join(thuMuc, 'kq.json'), JSON.stringify({ vung: vung.id, model: MODEL, chi_usd: tongUsd, goc: VONG[0].kq, vong: VONG.slice(1).map((V) => ({ vong: V.vong, kq: V.kq, muc: V.muc })), tot: tot.vong, da_ghi: daGhi, luot: LUOT.map(({ kq, ...l }) => l) }, null, 2));
await pg.goto('about:blank'); await pg.setViewportSize({ width: 1536, height: 900 }); await pg.setContent(html); await pg.waitForTimeout(300);
await pg.screenshot({ path: join(thuMuc, 'bao-cao.png'), fullPage: true });
await dong();
console.log(kqTot ? `✓ ${VONG[0].kq.diem} → ${kqTot.diem}/100 sau ${VONG.length - 1} vòng sửa${dat(kqTot) ? ' · ĐẠT' : ''}${daGhi ? ` · đã ghi ${TEP_CS}` : ''} · ${LUOT.length} lượt AI · $${tongUsd.toFixed(4)} ≈ ${vnd}₫` : '✓ đã dựng cặp ảnh (chưa gọi AI)');
console.log(`  báo cáo: ${join(thuMuc, 'bao-cao.png')}`);
