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
//   được GHI vào public/du-lieu/neuschwanstein-cua-so.json (đẩy lên như mọi sửa khác). Mái (loai 'mai'): donk đề xuất hình / nóc / cao mái / màu → mục khối trong neuschwanstein-sua.json, cùng vòng chấm + so cặp.
//   --khong-sua: chỉ chấm như cũ. Trần tiền mỗi lượt 5.000₫ (luật chi < 5.000₫ tự chạy) — chạm trần thì dừng vòng.
// Hết tiền / hết quota (402 · 429 · quota · credit) → vùng sang 'tam_dung', máy dừng; nạp thêm rồi chạy lại lệnh này: vùng tam_dung được lấy TRƯỚC, không làm lại vùng đã xong.
// Tờ báo cáo: apps/castle/.bao-vung/<id>/bao-cao.png (ảnh thật | mô hình, viền vùng đỏ, bảng lỗi).
// KIỂM KÊ CHI TIẾT (30/11/2026): trước mỗi lượt sửa, donk liệt kê theo DANH MỤC public/chitiet-mat.js (ống nước, móc neo, con-xon, huy hiệu, chóp…) cái gì có trên ảnh thật
//   và trên mô hình → máy trừ ra danh sách THIẾU bắt buộc đưa vào lượt sửa (chi_tiet[]); vật đứng TRƯỚC mặt (vat_truoc) → hai ảnh khớp camera, tia giao nhau → chóp thêm vào neuschwanstein-chop.json.
// tra-repo-ok: keo nội bộ — gọi hàm có sẵn của trang (__ns.moSo) + cổng AI nhà + hàng đợi /mp/vung.
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { spawn, spawnSync } from 'node:child_process';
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
  const tran = +(thamSo('--tran') ?? 5000); let tong = 0, so = 0, hongLien = 0, idTruoc = null; const bd = Date.now();
  for (;;) {
    if (tong >= tran) { console.log(`■ dừng: đã chi ${tong}₫ ≥ trần ${tran}₫`); break; }
    const r = spawnSync(process.execPath, [process.argv[1], ...con], { encoding: 'utf8', maxBuffer: 256e6, stdio: ['ignore', 'pipe', 'inherit'] });
    const ra = r.stdout || ''; process.stdout.write(ra);
    if (/■ hết vùng chờ máy/.test(ra)) break;
    // một vùng quay lại ngay lượt sau MÀ lượt này không ghi gì = trạng thái không tiến (quay lại có ghi = đang tiến, 30/11 way/1573692065#2 18→29→35) (30/11/2026: vùng mái chưa có bước sửa bị lấy lại 44 lần) → dừng, không đốt tiền vòng lặp
    const idNay = ra.match(/^■ vùng (\S+)/m)?.[1]; if (idNay && idNay === idTruoc && !/đã ghi/.test(ra)) { console.log(`■ dừng: vùng ${idNay} quay lại liền hai lượt — trạng thái không tiến, xem ghi_chu vùng`); break; } idTruoc = idNay;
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
// TIẾN ĐỘ TRỰC TIẾP (anh 30/11/2026: "nhìn được thời gian thực vùng đang sửa và tiến độ"): mỗi dòng in ra → POST /mp/vung lam:'tien' (bộ nhớ castle-kenh, không DB)
// → lớp 🧭 Hàng đợi vùng vẽ nhãn ngay trên vùng đang chạy. Gửi nền, không chặn lượt chạy; đang gửi thì gộp, chỉ gửi bản mới nhất.
if (!XEM) { const NHAT = [], bd = Date.now(), log0 = console.log.bind(console), TOM = { goi: 0 }; let dangGui = false, con = false;
  const gui = () => { if (dangGui) { con = true; return; } dangGui = true;
    const p = spawn('ssh', ['root@167.233.241.16', "curl -s -X POST -H 'Content-Type: application/json' --data-binary @- http://127.0.0.1:3891/mp/vung"], { stdio: ['pipe', 'ignore', 'ignore'] });
    p.on('error', () => {}); p.on('close', () => { dangGui = false; if (con) { con = false; gui(); } });
    p.stdin.on('error', () => {}); p.stdin.end(JSON.stringify({ lau: LAU, lam: 'tien', id: vung.id, may: MAY, bat_dau: bd, tom: TOM, dong: NHAT.slice(-10) })); };
  console.log = (...a) => { log0(...a); const s = a.join(' ').trim(); if (!s) return; NHAT.push({ luc: Date.now(), s: s.slice(0, 240) });
    let m = s.match(/^· gọi ([a-z_]+)/); if (m) { TOM.buoc = m[1]; TOM.goi++; }
    if ((m = s.match(/^vòng 0 \(bản gốc\): (\d+)\/100/))) TOM.diem0 = TOM.diem = +m[1];
    else if ((m = s.match(/^vòng (\d+)[^:]*: (\d+)\/100/))) { TOM.vong = +m[1]; TOM.diem_vong = +m[2]; }
    if ((m = s.match(/^so cặp với vòng \d+: .*→ giữ/)) && TOM.diem_vong != null) TOM.diem = Math.max(TOM.diem ?? 0, TOM.diem_vong);
    if ((m = s.match(/^✓ (\d+) → (\d+)\/100/))) { TOM.diem = +m[2]; TOM.xong = true; } else if (/^✗/.test(s)) TOM.hong = s.slice(0, 160);
    gui(); }; }
if (!anhKhop.length) { traLai({ trang_thai: 'chuan_bi', ghi_chu: 'không còn ảnh khớp camera — khớp camera ảnh thật rồi chia lại' }); console.log('✗ không có ảnh khớp camera'); process.exit(0); }


// 2. dựng mô hình đúng camera ảnh, cắt cùng khung vùng trên ảnh thật + mô hình (tối đa 2 ảnh tốt nhất)
//    luoi: thêm bản có LƯỚI MÉT (s dọc cạnh từ đầu A, y tuyệt đối) trên ảnh thật + khung từng cụm cửa hiện có (h<hàng>c<cụm>) trên mô hình — cho bước sửa đọc số
const KHONG_SUA = process.argv.includes('--khong-sua'), SO_VONG = Math.max(0, +(thamSo('--vong') ?? 5)), TRAN_VND = 5000;
// CHẾ ĐỘ DẢI (anh 30/11/2026: "phải chia -> vùng nhỏ hơn rồi làm từng cái một thì mới chuẩn"): vùng loai 'dai' (chia-dai.mjs) = một dải ngang y d0–d1 của mặt cha hinh.cha.
//   Máy coi dải như một mặt tường cắt đúng dải: ảnh cắt, lưới mét, ràng buộc, lời dặn donk chỉ trong dải; bản sửa GỘP vào mục của mặt cha (phần ngoài dải giữ nguyên).
//   Một món thuộc dải theo TÂM y (hàng: giữa y0–y1; gờ: y; chi tiết: y hoặc giữa y0–y1); dải trên cùng nhận cả phần trên đỉnh mặt (phào, chóp), dải dưới cùng nhận phần dưới chân.
const DAI = vung.hinh?.cha ? { cha: vung.hinh.cha, d0: +vung.hinh.d0, d1: +vung.hinh.d1, y0: +vung.hinh.y0, y1: +vung.hinh.y1 } : null;
if (DAI) { vung.loai = 'mat'; vung.hinh = { ...vung.hinh, y0: DAI.d0, y1: DAI.d1 }; }
const tamY = (o) => (o.y != null ? +o.y : (+o.y0 + +o.y1) / 2);
const trongDai = (y, nn = 0) => !DAI || ((DAI.d0 <= DAI.y0 + 1e-6 || y >= DAI.d0 - nn) && (DAI.d1 >= DAI.y1 - 1e-6 || y < DAI.d1 + nn));
const vatBien = (n) => !!DAI && +n.y1 > DAI.d0 + 0.05 && +n.y0 < DAI.d1 - 0.05;  // hàng có thân lấn vào dải (dù tâm ở dải bên)
const LOI_DAI = DAI ? `\nVÙNG NÀY LÀ MỘT DẢI NGANG y ${DAI.d0}–${DAI.d1} của mặt ${DAI.cha} (mặt cả cao y ${DAI.y0}–${DAI.y1}); khung đỏ = đúng dải đó. CHỈ xét trong dải: hàng cửa, gờ, chi tiết có tâm nằm trong dải. Phần ngoài dải làm ở lượt khác — không chấm, không sửa, không trả.` : '';
const KHOA = DAI ? DAI.cha : vung.id, TEP_CS = du('cua-so'), CS = JSON.parse(readFileSync(TEP_CS, 'utf8')), tamTep = { [`${LAU}-cua-so.json`]: CS };
const MUC_GOC = CS[KHOA] ? JSON.parse(JSON.stringify(CS[KHOA])) : null;
// MÁI: sửa bằng mục khối trong <lâu>-sua.json (roof:shape / roof:height / y_tren / roof:colour / mai_lod2) — ns.js đọc tệp này dựng mái (30/11/2026: anh "sao ko sửa hết cái cần sửa")
const TEP_SUA = du('sua'), SUA_J = JSON.parse(readFileSync(TEP_SUA, 'utf8')), KHOI_MAI = vung.loai === 'mai' ? (vung.khoi || vung.id.replace(/#mai$/, '')) : null;
if (KHOI_MAI) tamTep[`${LAU}-sua.json`] = SUA_J;
const MAI_GOC = KHOI_MAI && SUA_J[KHOI_MAI] ? structuredClone(SUA_J[KHOI_MAI]) : null;
// nóc đã đo bằng DOM20 chính thức (sua-theo-dom20.mjs) thì KHOÁ — số đo thật thắng mắt AI; đỉnh tham chiếu = y_tren trong tệp sửa (vung.hinh có thể cũ: 30/11 way/221599086 hinh 59,86 trong khi DOM20 31,68)
const NOC_KHOA = MAI_GOC?.ly_do_dom20 && MAI_GOC.y_tren != null ? +MAI_GOC.y_tren : null, DINH_HT = MAI_GOC?.y_tren != null ? +MAI_GOC.y_tren : +vung.hinh.y1;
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
      // ĐÈN SO: ảnh thật chụp mặt có nắng, đèn cố định của trang có thể chiếu sau lưng mặt → mô hình tối xám dù màu đúng, donk đòi đổi màu mãi (vòng 3–10 ngày 30/11).
      // Đặt mặt trời phía trước mặt tường, lệch về phía máy ảnh, cao 40° → so hình / màu trong cùng điều kiện sáng.
      if (loai === 'mat' && h.n) { const den = []; n.scene.traverse((o) => { if (o.isDirectionalLight && o.castShadow) den.push(o); });
        const cx = (h.a[0] + h.b[0]) / 2, cz = (h.a[1] + h.b[1]) / 2; let dx = n.camera.position.x - cx, dz = n.camera.position.z - cz; const dl = Math.hypot(dx, dz) || 1;
        let lx = h.n[0] * 0.65 + dx / dl * 0.35, lz = h.n[1] * 0.65 + dz / dl * 0.35; const ll = Math.hypot(lx, lz) || 1;
        for (const d of den) { d.target.position.set(cx, (h.y0 + h.y1) / 2, cz); d.target.updateMatrixWorld(); d.position.set(cx + lx / ll * 300, (h.y0 + h.y1) / 2 + 250, cz + lz / ll * 300); d.updateMatrixWorld(); if (d.shadow?.camera) d.shadow.needsUpdate = true; } }
      // mái cũng vậy (30/11: mái đứng ngược đèn → trung vị 12,22,38 dù màu #4b5058 hay #000000 — màu không tác dụng): mặt trời phía máy ảnh, cao ~55°
      if (loai === 'mai' && h.v) { const den = []; n.scene.traverse((o) => { if (o.isDirectionalLight && o.castShadow) den.push(o); });
        const cx = h.v.reduce((t, p) => t + p[0], 0) / h.v.length, cz = h.v.reduce((t, p) => t + p[1], 0) / h.v.length, cy = (h.y0 + h.y1) / 2; let dx = n.camera.position.x - cx, dz = n.camera.position.z - cz; const dl = Math.hypot(dx, dz) || 1;
        for (const d of den) { d.target.position.set(cx, cy, cz); d.target.updateMatrixWorld(); d.position.set(cx + dx / dl * 250, cy + 350, cz + dz / dl * 250); d.updateMatrixWorld(); if (d.shadow?.camera) d.shadow.needsUpdate = true; } }
      const r = n.renderer.domElement.getBoundingClientRect(), v = n.camera.position.clone();
      const chieu = ([x, y, z]) => { v.set(x, y, z).project(n.camera); return [(v.x + 1) / 2, (1 - v.y) / 2]; };
      const P = loai === 'mat' ? [[h.a[0], h.y0, h.a[1]], [h.b[0], h.y0, h.b[1]], [h.b[0], h.y1, h.b[1]], [h.a[0], h.y1, h.a[1]]] : h.v.map(([x, z]) => [x, h.y0, z]).concat(h.y1 > h.y0 + 0.5 ? [[h.v.reduce((s, p) => s + p[0], 0) / h.v.length, h.y1, h.v.reduce((s, p) => s + p[1], 0) / h.v.length]] : []);
      let luoi = null, hop = null, nan = null;
      if (loai === 'mat') { const L = Math.hypot(h.b[0] - h.a[0], h.b[1] - h.a[1]), ux = (h.b[0] - h.a[0]) / L, uz = (h.b[1] - h.a[1]) / L, o = 0.3;
        const W = (s, y) => chieu([h.a[0] + ux * s + h.n[0] * o, y, h.a[1] + uz * s + h.n[1] * o]);
        luoi = { s: [], y: [] };
        for (let s = 0; s <= L + 1e-6; s += 2) luoi.s.push({ t: Math.round(s), p: [W(s, h.y0), W(s, h.y1)] });
        for (let y = Math.ceil(h.y0 / 2) * 2; y <= h.y1; y += 2) luoi.y.push({ t: y, p: [W(0, y), W(L, y)] });
        hop = (muc?.hang || []).flatMap((hg, ih) => hg.cum.map(([s0, s1], ic) => ({ t: `h${ih + 1}c${ic + 1}`, p: [W(s0, hg.y0), W(s1, hg.y0), W(s1, hg.y1), W(s0, hg.y1)] })));
        // khung NẮN PHẲNG: mặt tường là mặt phẳng → ảnh chụp ↔ mặt đứng là một phép chiếu xạ (homography) đúng tuyệt đối; nới 1 m hai bên, 1 m dưới, 5 m trên (mái, chóp)
        const ym = (h.y0 + h.y1) / 2, lat = W(L, ym)[0] < W(0, ym)[0], sT = lat ? L + 1 : -1, sP = lat ? -1 : L + 1, yt = h.y1 + (h.cha ? 1.5 : 5), yb = h.y0 - (h.cha ? 1.5 : 1);
        const sau = [[sT, yt], [sP, yt], [sP, yb], [sT, yb]].some(([s, y]) => { v.set(h.a[0] + ux * s + h.n[0] * o, y, h.a[1] + uz * s + h.n[1] * o).project(n.camera); return v.z > 1; });
        nan = sau ? null : { sT, sP, yt, yb, L, y0: h.y0, y1: h.y1, q: [W(sT, yt), W(sP, yt), W(sP, yb), W(sT, yb)] }; }
      return { clip: { x: r.left, y: r.top, width: r.width, height: r.height }, poly: P.map(chieu), luoi, hop, nan, i };
    }, { tep: a.tep, h: vung.hinh, loai: vung.loai, muc });
    if (!k) continue;
    await pg.waitForTimeout(2500);
    const moHinh = (await pg.screenshot({ clip: k.clip, type: 'png' })).toString('base64');
    const hopSy = (muc?.hang || []).flatMap((hg, ih) => hg.cum.map(([s0, s1], ic) => ({ t: `h${ih + 1}c${ic + 1}`, s0, s1, y0: hg.y0, y1: hg.y1 })));
    const cat = await pg.evaluate(async ({ tep, poly, luoi, hop, moHinh, nan, hopSy }) => {
      const nap = (src) => new Promise((ok, loi) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => loi(new Error('không tải được ' + src)); im.src = src; });
      const [that, mh] = await Promise.all([nap('./du-lieu/' + tep), nap('data:image/png;base64,' + moHinh)]);
      let x0 = Math.min(...poly.map((p) => p[0])), x1 = Math.max(...poly.map((p) => p[0])), y0 = Math.min(...poly.map((p) => p[1])), y1 = Math.max(...poly.map((p) => p[1]));
      const dx = (x1 - x0) * 0.18 + 0.02, dy = (y1 - y0) * 0.18 + 0.02; x0 = Math.max(0, x0 - dx); x1 = Math.min(1, x1 + dx); y0 = Math.max(0, y0 - dy); y1 = Math.min(1, y1 + dy);
      const thuoc = (g, w, h) => { g.font = 'bold 12px system-ui'; g.lineWidth = 1; // thước u,v 0–1 (gốc trên-trái): donk chỉ điểm theo thước này, máy tự đo ra mét
        for (let t = 1; t < 10; t++) { g.strokeStyle = t === 5 ? 'rgba(255,255,0,.8)' : 'rgba(255,255,0,.35)'; g.beginPath(); g.moveTo(t * w / 10, 0); g.lineTo(t * w / 10, h); g.moveTo(0, t * h / 10); g.lineTo(w, t * h / 10); g.stroke();
          g.fillStyle = '#ff0'; g.fillText('u' + (t / 10).toFixed(1), t * w / 10 + 2, 12); g.fillText('v' + (t / 10).toFixed(1), 2, t * h / 10 - 2); } };
      const ra = (im, phu) => { const W = im.naturalWidth, H = im.naturalHeight, sw = (x1 - x0) * W, sh = (y1 - y0) * H, s = Math.min(1, 1100 / Math.max(sw, sh));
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
        return c.toDataURL('image/jpeg', 0.8).split(',')[1]; };
      // NẮN PHẲNG: hình vuông đơn vị (khung mặt đứng) → 4 góc trên ảnh (toạ độ 0–1), giải hệ 8 ẩn
      let nanRa = {};
      if (nan) { const Q = nan.q, A = [], b = [];
        [[0, 0], [1, 0], [1, 1], [0, 1]].forEach(([x, y], k) => { const [X, Y] = Q[k]; A.push([x, y, 1, 0, 0, 0, -x * X, -y * X]); b.push(X); A.push([0, 0, 0, x, y, 1, -x * Y, -y * Y]); b.push(Y); });
        for (let i = 0; i < 8; i++) { let p = i; for (let r = i + 1; r < 8; r++) if (Math.abs(A[r][i]) > Math.abs(A[p][i])) p = r; [A[i], A[p]] = [A[p], A[i]]; [b[i], b[p]] = [b[p], b[i]];
          for (let r = 0; r < 8; r++) if (r !== i) { const f = A[r][i] / A[i][i]; for (let c = i; c < 8; c++) A[r][c] -= f * A[i][c]; b[r] -= f * b[i]; } }
        const H = b.map((t, i) => t / A[i][i]), Hm = (u, v) => { const w = H[6] * u + H[7] * v + 1; return [(H[0] * u + H[1] * v + H[2]) / w, (H[3] * u + H[4] * v + H[5]) / w]; };
        const sR = Math.abs(nan.sP - nan.sT), yR = nan.yt - nan.yb, kk = 1200 / Math.max(sR, yR), w = Math.round(sR * kk), hh = Math.round(yR * kk);
        const nen = (im) => { const W = im.naturalWidth, H2 = im.naturalHeight, sc = document.createElement('canvas'); sc.width = W; sc.height = H2; const sg = sc.getContext('2d'); sg.drawImage(im, 0, 0);
          const src = sg.getImageData(0, 0, W, H2).data, c = document.createElement('canvas'); c.width = w; c.height = hh; const g = c.getContext('2d'), out = g.createImageData(w, hh), d = out.data;
          for (let j = 0; j < hh; j++) for (let i = 0; i < w; i++) { const [px, py] = Hm((i + 0.5) / w, (j + 0.5) / hh), x = px * W - 0.5, y = py * H2 - 0.5, o = (j * w + i) * 4;
            if (!(x >= 0 && y >= 0 && x < W - 1 && y < H2 - 1)) { d[o] = d[o + 1] = d[o + 2] = 40; d[o + 3] = 255; continue; }
            const x0 = x | 0, y0 = y | 0, fx = x - x0, fy = y - y0, q = (y0 * W + x0) * 4, r2 = q + W * 4;
            for (let ch = 0; ch < 3; ch++) d[o + ch] = (src[q + ch] * (1 - fx) + src[q + 4 + ch] * fx) * (1 - fy) + (src[r2 + ch] * (1 - fx) + src[r2 + 4 + ch] * fx) * fy; d[o + 3] = 255; }
          g.putImageData(out, 0, 0); return c; };
        const X = (s) => ((s - nan.sT) / (nan.sP - nan.sT)) * w, Y = (y) => ((nan.yt - y) / (nan.yt - nan.yb)) * hh;
        const ve = (base, phu) => { const c = document.createElement('canvas'); c.width = w; c.height = hh; const g = c.getContext('2d'); g.drawImage(base, 0, 0);
          if (phu === 'luoi') { g.lineWidth = 1; g.font = 'bold 13px system-ui';
            for (let s = Math.ceil(Math.min(nan.sT, nan.sP)); s <= Math.max(nan.sT, nan.sP); s++) { const n5 = s % 5 === 0; g.strokeStyle = n5 ? 'rgba(0,255,255,.95)' : 'rgba(0,255,255,.35)'; g.beginPath(); g.moveTo(X(s), 0); g.lineTo(X(s), hh); g.stroke();
              if (n5) { g.fillStyle = '#0ff'; g.fillText('s' + s, X(s) + 2, 14); g.fillText('s' + s, X(s) + 2, hh - 4); } }
            for (let y = Math.ceil(nan.yb); y <= nan.yt; y++) { const n5 = y % 5 === 0; g.strokeStyle = n5 ? 'rgba(255,0,255,.95)' : 'rgba(255,0,255,.35)'; g.beginPath(); g.moveTo(0, Y(y)); g.lineTo(w, Y(y)); g.stroke();
              if (n5) { g.fillStyle = '#f0f'; g.fillText('y' + y, 2, Y(y) - 3); g.fillText('y' + y, w - 36, Y(y) - 3); } } }
          if (phu === 'thuoc') { g.font = 'bold 12px system-ui'; g.lineWidth = 1;
            for (let t = 1; t < 20; t++) { const lon = t % 2 === 0; g.strokeStyle = t === 10 ? 'rgba(255,255,0,.85)' : lon ? 'rgba(255,255,0,.45)' : 'rgba(255,255,0,.2)'; g.beginPath(); g.moveTo(t * w / 20, 0); g.lineTo(t * w / 20, hh); g.moveTo(0, t * hh / 20); g.lineTo(w, t * hh / 20); g.stroke();
              if (lon) { g.fillStyle = '#ff0'; g.fillText('u' + (t / 20).toFixed(1), t * w / 20 + 2, 12); g.fillText('v' + (t / 20).toFixed(1), 2, t * hh / 20 - 2); } } }
          if (phu === 'hop') { g.font = 'bold 12px system-ui'; g.lineWidth = 2; g.strokeStyle = '#ffd400'; g.fillStyle = '#ffd400';
            for (const b of hopSy) { const xa = Math.min(X(b.s0), X(b.s1)), xb = Math.max(X(b.s0), X(b.s1)); g.strokeRect(xa, Y(b.y1), xb - xa, Y(b.y0) - Y(b.y1)); g.fillText(b.t, xa, Y(b.y1) - 3); } }
          g.strokeStyle = '#ff2a2a'; g.lineWidth = 3; const xa = Math.min(X(0), X(nan.L)), xb = Math.max(X(0), X(nan.L)); g.strokeRect(xa, Y(nan.y1), xb - xa, Y(nan.y0) - Y(nan.y1));
          return c.toDataURL('image/jpeg', 0.8).split(',')[1]; };
        const bt = nen(that), bm = nen(mh);
        nanRa = { thatNan: ve(bt), thatNanLuoi: ve(bt, 'luoi'), thatNanThuoc: ve(bt, 'thuoc'), moNan: ve(bm), moNanHop: ve(bm, 'hop'), nanK: { sT: nan.sT, sP: nan.sP, yt: nan.yt, yb: nan.yb } }; }
      // MÀU ĐO THẲNG (anh 30/11/2026: "mục tiêu là sửa cho giống ảnh"): trung vị RGB các điểm ảnh trong viền đỏ, ảnh thật ↔ mô hình — máy chỉnh màu theo số này, không theo lời AI
      const trung = (im) => { const W = 320, H = Math.round(W * im.naturalHeight / im.naturalWidth), c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); g.drawImage(im, 0, 0, W, H);
        const d = g.getImageData(0, 0, W, H).data, P = poly.map(([u, v]) => [u * W, v * H]), r = [], gg = [], bb = [];
        const trong = (x, y) => { let o = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, yi] = P[i], [xj, yj] = P[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) o = !o; } return o; };
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (trong(x + 0.5, y + 0.5)) { const o = (y * W + x) * 4; r.push(d[o]); gg.push(d[o + 1]); bb.push(d[o + 2]); }
        const md = (a) => { a.sort((p, q) => p - q); return a.length ? a[a.length >> 1] : null; }; return r.length > 30 ? [md(r), md(gg), md(bb)] : null; };
      return { mauThat: trung(that), mauMo: trung(mh), that: ra(that), moHinh: ra(mh), thatLuoi: luoi ? ra(that, 'luoi') : null, thatThuoc: ra(that, 'thuoc'), moHinhHop: hop ? ra(mh, 'hop') : null, khung: [x0, y0, x1, y1].map((t) => +t.toFixed(3)), ...nanRa };
    }, { tep: a.tep, poly: k.poly, luoi: k.luoi, hop: k.hop, moHinh, nan: k.nan, hopSy });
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
diem: 100 = mô hình trùng ảnh thật, 85 = chỉ lệch chi tiết nhỏ, 60 = sai bố cục cửa / mái, < 40 = sai khung. Trả lời TIẾNG VIỆT CÓ DẤU, ngắn, cụ thể; mỗi lỗi một đề xuất sửa có số đo.${LOI_DAI}`;
let tongUsd = 0;
const LUOT = [];
// donk từ chối gói > ~1 MB (413; đo 30/11: 0,78 MB qua, 1,11 MB hỏng) → mọi lần gọi tự nén ảnh (PIL) tới khi gói ≤ TRAN_GOI
const TRAN_GOI = 0.9e6;
const NEN_PY = 'import sys,io,base64\nfrom PIL import Image\ns,q=float(sys.argv[1]),int(sys.argv[2])\nim=Image.open(io.BytesIO(base64.b64decode(sys.stdin.buffer.read()))).convert("RGB")\nim=im.resize((max(1,int(im.width*s)),max(1,int(im.height*s))),Image.LANCZOS)\nb=io.BytesIO();im.save(b,"JPEG",quality=q)\nsys.stdout.write(base64.b64encode(b.getvalue()).decode())';
const nenAnh = (b64, s, q) => { const r = spawnSync('python3', ['-I', '-c', NEN_PY, String(s), String(q)], { input: b64, maxBuffer: 64e6 }); if (r.status !== 0) throw new Error('nén ảnh hỏng: ' + String(r.stderr).slice(0, 200)); return String(r.stdout); };
function vuaGoi(o) {
  const khoi = []; const duyet = (x) => { if (Array.isArray(x)) x.forEach(duyet); else if (x && typeof x === 'object') { if (x.type === 'image' && x.source?.data) khoi.push(x.source); else Object.values(x).forEach(duyet); } };
  duyet(o); let co = JSON.stringify(o).length, lan = 0;
  while (co > TRAN_GOI && khoi.length && lan < 6) { const s = Math.max(0.5, Math.sqrt(TRAN_GOI / co) * 0.95); for (const k of khoi) k.data = nenAnh(k.data, s, 72); co = JSON.stringify(o).length; lan++; }
  if (co > TRAN_GOI) throw new Error(`gói ${(co / 1e6).toFixed(2)} MB vẫn vượt trần donk sau nén`);
  return { mb: co / 1e6, soAnh: khoi.length, lan };
}
async function goi(buoc, o) {
  const bd = Date.now(); let ai = null, kq = null, loi = null;
  o = structuredClone(o); const vg = vuaGoi(o); console.log(`    · gọi ${buoc}: ${vg.mb.toFixed(2)} MB, ${vg.soAnh} ảnh${vg.lan ? ` (đã nén ${vg.lan} lượt)` : ''}`);
  try { ai = await goiAi({ viec: 'castle-vung', model: MODEL, chi_donk: true, ...o }, { lan: 2 }); if (!String(ai.model || '').startsWith('donk:')) throw new Error(`cổng AI trả tuyến ${ai.model}, không phải donk — bóc tách công trình chỉ dùng donk`);
    kq = typeof ai.kq === 'string' ? JSON.parse(ai.kq.slice(ai.kq.indexOf('{'), ai.kq.lastIndexOf('}') + 1)) : ai.kq; }
  catch (e) { loi = e.message; }
  tongUsd += ai?.chi_usd || 0;
  const luot = { buoc, model: ai?.model || MODEL, vao: ai?.vao || 0, ra: ai?.ra || 0, chi_usd: ai?.chi_usd || 0, ms: Date.now() - bd, ok: !!kq, loi, kq };
  LUOT.push(luot); if (!XEM) traLai({ luot, chi_usd: luot.chi_usd });
  if (!kq) { const het = /402|429|quota|credit|insufficient|hết tiền|het tien|balance/i.test(loi || ''); const e = new Error(loi); e.het = het; throw e; }
  return kq;
}
const IMG = (data) => ({ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data } });
const anhCap = (CAT, khoa) => CAT.flatMap((c, j) => [{ type: 'text', text: `Cặp ${j + 1} — ẢNH THẬT (${c.tep}):` }, IMG(c[khoa[0]]), { type: 'text', text: `Cặp ${j + 1} — MÔ HÌNH:` }, IMG(c[khoa[1]]),
  ...(c.thatNan ? [{ type: 'text', text: `Cặp ${j + 1} NẮN PHẲNG (máy nắn ảnh trên về nhìn thẳng mặt tường; viền đỏ = mép mặt) — ẢNH THẬT:` }, IMG(c.thatNan), { type: 'text', text: `Cặp ${j + 1} NẮN PHẲNG — MÔ HÌNH:` }, IMG(c.moNan)] : [])]);
// chấm HAI lần song song, lấy trung bình (30/11/2026: cùng một bản gốc d1 donk chấm 68 rồi 45 — một lần chấm là nhiễu); lỗi lấy từ lần chấm thấp hơn (giữ phía khắt)
const cham = async (CAT) => { const [a, b] = await Promise.all([cham1(CAT), cham1(CAT)]); const thap = a.diem <= b.diem ? a : b;
  return { ...thap, diem: Math.round((a.diem + b.diem) / 2), diem_hai: [a.diem, b.diem] }; };
const cham1 = (CAT) => goi('danh_gia', { system: SYSTEM, messages: [{ role: 'user', content: [{ type: 'text', text: `Vùng ${vung.id}${vung.ten ? ' (' + vung.ten + ')' : ''}. ${CAT.length} cặp ảnh.` }, ...anhCap(CAT, ['that', 'moHinh'])] }], schema: SCHEMA, max_tokens: 2000 });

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
Ảnh NẮN PHẲNG là chính ảnh chụp đã nắn về nhìn thẳng — dùng để đếm cho chắc, nhưng KHÔNG cộng hai lần (đếm theo vật, không theo ảnh).
vat_truoc: vật đứng TRƯỚC mặt tường, không gắn vào nó (chóp/tháp nhỏ của khối khác, cột…): mỗi vật cho toạ độ CHÂN và NGỌN trên TỪNG ảnh thật CHỤP (không phải ảnh nắn) thấy nó, dạng [u, v] = phần của bề rộng / bề cao ảnh cắt (0–1, gốc trên-trái), cap = số cặp (1, 2…). loai = 'chop_nhon' nếu là chóp nhọn.
Chỉ ghi loại có ít nhất một cái ở that hoặc mo_hinh. Danh mục:
${moTaDanhMuc()}${LOI_DAI}`;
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
async function napNan() { if (!NAN) return null; const ma = MAT_ANH_DS[KHOA]; if (!ma) return null;
  const jpg = await pg.evaluate(async (tep) => { const im = new Image(); im.src = './du-lieu/' + tep; await im.decode(); const s = Math.min(1, 1400 / Math.max(im.naturalWidth, im.naturalHeight));
    const c = document.createElement('canvas'); c.width = Math.round(im.naturalWidth * s); c.height = Math.round(im.naturalHeight * s); const g = c.getContext('2d'); g.drawImage(im, 0, 0, c.width, c.height);
    g.font = 'bold 12px system-ui'; g.lineWidth = 1; const w = c.width, h = c.height;
    for (let t = 1; t < 10; t++) { g.strokeStyle = t === 5 ? 'rgba(255,255,0,.8)' : 'rgba(255,255,0,.35)'; g.beginPath(); g.moveTo(t * w / 10, 0); g.lineTo(t * w / 10, h); g.moveTo(0, t * h / 10); g.lineTo(w, t * h / 10); g.stroke();
      g.fillStyle = '#ff0'; g.fillText('u' + (t / 10).toFixed(1), t * w / 10 + 2, 12); g.fillText('v' + (t / 10).toFixed(1), 2, t * h / 10 - 2); }
    return c.toDataURL('image/jpeg', 0.8).split(',')[1]; }, NAN.tep).catch(() => null);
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
const dsAnhDo = (CAT, nan) => { const anh = CAT.map((c, j) => c.thatNanThuoc ? { so: j + 1, ten: `ảnh chụp ${c.tep} đã NẮN PHẲNG về nhìn thẳng mặt tường (viền đỏ = mép mặt; vật nhô xa mặt tường hơi méo)`, data: c.thatNanThuoc, nanK: c.nanK }
    : { so: j + 1, ten: `ảnh chụp ${c.tep}`, data: c.thatThuoc, cat: c }); if (nan) anh.push({ so: anh.length + 1, ten: 'ảnh mặt tường NẮN PHẲNG (nhìn thẳng, Google 3D, hơi nhoè)', data: nan.jpg, nan }); return anh; };
// điểm [u, v] đọc trên thước vàng của một ảnh → [s, y] mét trên mặt tường (dùng chung cho định vị chi tiết + đo cửa)
const DICH = {}; // dịch s (m) từng ảnh, đo ở bước căn ảnh của đo cửa — định vị chi tiết dùng lại
const uvMet = async (A, uv) => { const r = await uvMet0(A, uv); if (r && DICH[A.so]) r[0] += DICH[A.so]; return r; };
const uvMet0 = async (A, uv) => A.nanK ? [A.nanK.sT + uv[0] * (A.nanK.sP - A.nanK.sT), A.nanK.yt - uv[1] * (A.nanK.yt - A.nanK.yb)] : A.nan ? [uv[0] * Lm, // ảnh nắn: s0 ở MÉP TRÁI (30/11 đối chiếu ống nước + móc neo + chóp với ảnh thật: (1 − u) lật ngược, lệch 8 m)
  A.nan.yTren - uv[1] * (A.nan.yTren - A.nan.y0)] : await tiaTuong(A.cat.tep, A.cat.khung, uv);
// ĐO CỬA (dải, 30/11/2026): donk tự viết số hàng cửa thì mỗi vòng một bố cục (3–3–2–3 → 2–2–2–3 → 3–2–2–2), không hội tụ. Cách đã chạy đúng cho chi tiết (lệch 0,2–0,5 m giữa ảnh):
//   donk KHOANH từng cụm cửa trên từng ảnh (góc trên-trái = đỉnh vòm, góc dưới-phải = bậu) + đếm ô → máy quy mét, ghép cụm giữa các ảnh theo tâm s (≤ 1,2 m),
//   cụm phải thấy trên ≥ 2 ảnh, số ô lấy theo đa số; hàng = trung vị bậu / đỉnh. Hàng đo được thay hẳn hàng donk viết trong lượt sửa.
const SCHEMA_DC = { type: 'object', additionalProperties: false, required: ['anh'], properties: { anh: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['so', 'cum'], properties: { so: { type: 'integer' },
  cum: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['tren_trai', 'duoi_phai', 'so_o', 'vom_bao', 'co_cot'], properties: { tren_trai: { type: 'array', items: { type: 'number' }, minItems: 2, maxItems: 2 }, duoi_phai: { type: 'array', items: { type: 'number' }, minItems: 2, maxItems: 2 }, so_o: { type: 'integer' }, vom_bao: { type: 'boolean' }, co_cot: { type: 'boolean' } } } } } } } } };
const SCHEMA_DO1 = { type: 'object', additionalProperties: false, required: ['so_o', 'co_cot', 'vom_bao'], properties: { so_o: { type: 'integer' }, co_cot: { type: 'boolean' }, vom_bao: { type: 'boolean' } } };
const SCHEMA_DO = { type: 'object', additionalProperties: false, required: ['cum'], properties: { cum: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['so', 'so_o', 'co_cot', 'vom_bao'], properties: { so: { type: 'integer' }, so_o: { type: 'integer' }, co_cot: { type: 'boolean' }, vom_bao: { type: 'boolean' } } } } } };
// cắt khung [u0,v0,u1,v1] (thước 0–1) + lề, phóng tới ~640 px ngang — ảnh cho donk đếm ô từng cụm
const CAT_PY = 'import sys,io,base64,json\nfrom PIL import Image\nu0,v0,u1,v1=json.loads(sys.argv[1])\nim=Image.open(io.BytesIO(base64.b64decode(sys.stdin.buffer.read()))).convert("RGB")\nW,H=im.size\nw,h=abs(u1-u0),abs(v1-v0)\na,b=min(u0,u1)-w*0.35,min(v0,v1)-h*0.6\nc,d=max(u0,u1)+w*0.35,max(v0,v1)+h*0.3\nbox=(max(0,int(a*W)),max(0,int(b*H)),min(W,int(c*W)+1),min(H,int(d*H)+1))\nim=im.crop(box)\nk=640/max(1,im.width)\nim=im.resize((640,max(1,int(im.height*k))),Image.LANCZOS)\nbb=io.BytesIO();im.save(bb,"JPEG",quality=88)\nsys.stdout.write(base64.b64encode(bb.getvalue()).decode())';
const catAnh = (b64, uv) => { const r = spawnSync('python3', ['-I', '-c', CAT_PY, JSON.stringify(uv)], { input: b64, maxBuffer: 64e6 }); return r.status === 0 ? String(r.stdout) : null; };
async function doCua(CAT, nan) { if (!DAI) return { hang: [], ghi: [] };
  const anh = dsAnhDo(CAT, nan);
  const sys = `Bạn là kỹ sư kiến trúc đo mặt tường ${DAI.cha} lâu đài Neuschwanstein, CHỈ trong dải ngang y ${DAI.d0}–${DAI.d1} m (dải khung đỏ trên ảnh chụp). Mỗi ảnh có THƯỚC VÀNG u (ngang, 0 trái → 1 phải) và v (dọc, 0 trên → 1 dưới).
Trên MỖI ảnh, khoanh MỌI cụm cửa sổ có thân nằm trong dải: một CỤM = các ô kính đứng sát nhau chung một khung / ngăn bởi cột nhỏ; hai ô cách nhau một mảng tường = hai cụm. Cho tren_trai = [u, v] góc trên-trái (đỉnh vòm cao nhất), duoi_phai = [u, v] góc dưới-phải (mặt bậu), so_o = số LỖ KÍNH TỐI trong cụm — đếm khoảng tối, KHÔNG đếm cột / trụ trắng (cửa đôi có ba cột: hai bên + giữa vẫn là 2 ô; ba ô có bốn cột là 3). vom_bao = có một vòm mù đá lớn bao trùm cả cụm phía trên (đường cong tối / gờ cong rộng hơn cụm). co_cot = ngang chân vòm mỗi ô có THANH ĐẦU CỘT: khối đá nằm ngang nhô rộng hơn trụ (dáng chữ T) cắt ngang khoảng tối; false nếu đỉnh tròn của ô liền trơn vào tường, không có thanh ngang nào (trụ tường phẳng giữa hai ô KHÔNG tính là cột).
Toạ độ khung: tren_trai là đỉnh ô kính cao nhất (KHÔNG lấy đỉnh vòm bao), duoi_phai là mặt bậu.
Không khoanh cửa của khối / tháp khác ngoài mặt tường. Không thấy rõ thì bỏ ảnh đó.`;
  const nd = [{ type: 'text', text: `Khoanh các cụm cửa trong dải y ${DAI.d0}–${DAI.d1} trên ${anh.length} ảnh.` }];
  for (const a of anh) nd.push({ type: 'text', text: `Ảnh số ${a.so} — ${a.ten}:` }, { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: a.data } });
  const d = await goi('do_cua', { system: sys, messages: [{ role: 'user', content: nd }], schema: SCHEMA_DC, max_tokens: 3000 });
  const diem = [], ghi = [];
  for (const x of d.anh || []) { const A = anh.find((a) => a.so === x.so); if (!A) continue;
    for (const c of x.cum || []) { if (![...c.tren_trai, ...c.duoi_phai].every((t) => t >= 0 && t <= 1) || !(c.so_o >= 1 && c.so_o <= 8)) continue;
      const p = await uvMet(A, c.tren_trai), q = await uvMet(A, c.duoi_phai); if (!p || !q) continue;
      const s0 = Math.min(p[0], q[0]), s1 = Math.max(p[0], q[0]), y0 = Math.min(p[1], q[1]), y1 = Math.max(p[1], q[1]);
      if (s1 < -0.5 || s0 > Lm + 0.5 || !trongDai((y0 + y1) / 2, 0.5)) { ghi.push(`ảnh ${x.so} cụm s ${s0.toFixed(1)}–${s1.toFixed(1)} y ${y0.toFixed(1)}–${y1.toFixed(1)}: ngoài mặt / dải → bỏ`); continue; }
      diem.push({ so: x.so, s0, s1, y0, y1, n: c.so_o, vom: !!c.vom_bao, cot: !!c.co_cot, uv: [...c.tren_trai, ...c.duoi_phai], data: A.data }); } }
  const tam = (q) => (q.s0 + q.s1) / 2, cum = [];
  // CĂN ẢNH (30/11: ảnh 1 thấy 2–3–3 ô ở s 5,2/10,9/15,7, ảnh 2 thấy đúng dãy đó ở 3,7/9,2/14,1 — trượt đều 1,5 m do nắn ảnh): gốc = ảnh nhiều cụm nhất,
  // mỗi ảnh khác dò dịch ±2,5 m cho nhiều cụm cùng số ô trùng nhau nhất (≥ 2 cụm khớp mới dịch), rồi mới ghép
  const theoAnh = new Map(); for (const q of diem) { if (!theoAnh.has(q.so)) theoAnh.set(q.so, []); theoAnh.get(q.so).push(q); }
  const goc = [...theoAnh].sort((a, b) => b[1].length - a[1].length || a[0] - b[0])[0];
  const kiem = new Set(goc && theoAnh.size > 1 ? [goc[0]] : []); // ảnh đã kiểm chéo (gốc + ảnh khớp ≥ 2 cụm): cụm chỉ ảnh đó thấy (ảnh kia bị che / ngoài khung) vẫn nhận
  if (goc) for (const [so, ds] of theoAnh) { if (so === goc[0]) continue; let tot = { d: 0, k: -1 };
    for (let d = -2.5; d <= 2.501; d += 0.1) { const k = ds.reduce((t, q) => { const r = goc[1].find((r) => Math.abs(tam(r) - tam(q) - d) <= 0.6); return t + (!r ? 0 : r.n === q.n ? 1 : 0.4); }, 0);
      if (k > tot.k + 1e-9 || (Math.abs(k - tot.k) < 1e-9 && Math.abs(d) < Math.abs(tot.d))) tot = { d, k }; }
    if (tot.k >= 2) kiem.add(so); if (tot.k >= 2 && Math.abs(tot.d) > 0.05) { DICH[so] = +tot.d.toFixed(2); for (const q of ds) { q.s0 += tot.d; q.s1 += tot.d; } ghi.push(`ảnh ${so} dịch ${tot.d > 0 ? '+' : ''}${tot.d.toFixed(1)} m theo ảnh ${goc[0]} (${tot.k.toFixed(1)} cụm khớp)`); }
    else ghi.push(`ảnh ${so}: không dịch (${tot.k.toFixed(1)} cụm khớp ở ${tot.d.toFixed(1)} m)`); }
  let con = [...diem];
  while (con.length) { let tot = null;
    for (const q of con) { const g = [q]; for (const r of con.filter((r) => r !== q && r.so !== q.so && Math.abs(tam(r) - tam(q)) <= 0.8).sort((a, b) => Math.abs(tam(a) - tam(q)) - Math.abs(tam(b) - tam(q)))) if (!g.some((c) => c.so === r.so)) g.push(r);
      if (!tot || g.length > tot.length) tot = g; }
    con = con.filter((q) => !tot.includes(q));
    const dem = new Map(); for (const q of tot) dem.set(q.n, (dem.get(q.n) || 0) + 1); const n = [...dem].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0][0]; // hoà phiếu → số ô NHỎ hơn: ảnh xa hay đếm cột nhỏ hai bên thành thêm ô (d1 30/11: cửa 2 ô đếm thành 3)
    const daSo = (k) => tot.filter((q) => q[k]).length * 2 >= tot.length; // vòm bao / cột: đa số ảnh (hoà → có: chi tiết nhỏ hay bị ảnh xa bỏ sót)
    const o = { s0: +giua(tot.map((q) => q.s0)).toFixed(2), s1: +giua(tot.map((q) => q.s1)).toFixed(2), y0: giua(tot.map((q) => q.y0)), y1: giua(tot.map((q) => q.y1)), n, so: tot.length, vom: daSo('vom'), cot: daSo('cot'), tv: tot };
    const nhan = `cụm s ${o.s0}–${o.s1} · ${n} ô${o.vom ? ' · vòm bao' : ''}${o.cot ? ' · cột' : ''} · ảnh [${tot.map((q) => `${q.so}:${tam(q).toFixed(1)}/${q.n}ô`).join(' ')}]`;
    if (tot.length < 2 && anh.length > 1 && !(kiem.size > 1 && kiem.has(tot[0].so))) ghi.push(`${nhan}: chỉ 1 ảnh → bỏ`); else { cum.push(o); ghi.push(`${nhan}: NHẬN${tot.length < 2 ? ' (1 ảnh, ảnh đó đã khớp chéo)' : ''}`); } }
  if (!cum.length) return { hang: [], ghi };
  // cụm 1 ảnh DÍNH / CHỒNG cụm nhiều ảnh (khe < 0,3 m) = cùng cụm đó thấy lệch trên ảnh xiên → bỏ, không cộng ô (d2 30/11: ảnh 3 thấy cụm s 2,3–3,9 sát cụm 2 ảnh s 3,9–6,1 → bị cộng thành 4 ô rồi nuốt mất cụm thật)
  for (const a of [...cum]) if (a.so < 2 && cum.some((b) => b !== a && b.so >= 2 && a.s0 < b.s1 + 0.3 && b.s0 < a.s1 + 0.3)) { ghi.push(`cụm s ${a.s0}–${a.s1} (1 ảnh) dính cụm nhiều ảnh → cùng cụm thấy lệch, bỏ`); cum.splice(cum.indexOf(a), 1); }
  // ĐẾM LẠI trên ảnh CẮT sát cụm, MỌI ảnh thấy cụm đó: nhìn cả mặt donk có lượt đếm cửa đôi ba cột thành 3 ô ở cả 3 ảnh, có lượt đúng (d2 30/11) — một lượt cắt cũng lệch.
  // Phiếu = mỗi ảnh nhìn cả mặt + mỗi ảnh cắt; đa số thắng, hoà → số ô NHỎ hơn / cờ 'có'
  try { const thu = join(GOC, '.bao-vung', vung.id.replace(/[^a-z0-9]+/gi, '_')); mkdirSync(thu, { recursive: true });
    const cat = []; cum.forEach((o, ci) => { for (const q of o.tv) { const data = catAnh(q.data, q.uv); if (data) cat.push({ o, ci, so: q.so, data }); } });
    for (const [i, x] of cat.entries()) writeFileSync(join(thu, `cat-${x.ci + 1}-anh${x.so}.jpg`), Buffer.from(x.data, 'base64'));
    // MỖI ảnh cắt MỘT lượt gọi (song song): gửi chung 8 ảnh thì donk gán nhầm số thứ tự (d2 30/11: 7 câu trả lời dồn vào ảnh 2)
    if (cat.length) { const SYS_DO = 'Ảnh cắt là MỘT cụm cửa sổ (ở giữa ảnh) trên mặt tường đá; đường kẻ vàng / đỏ là lưới đo, bỏ qua. so_o = số LỖ KÍNH TỐI (khoảng tối giữa các cột) — KHÔNG đếm cột / trụ trắng: cửa đôi có ba cột (hai bên + giữa) là 2 ô; ba ô có bốn cột là 3. Bỏ qua cửa của cụm khác lấn vào mép ảnh. co_cot = ngang chân vòm mỗi ô có THANH ĐẦU CỘT: khối đá nằm ngang nhô rộng hơn trụ (dáng chữ T) cắt ngang khoảng tối; false nếu đỉnh tròn của ô liền trơn vào tường, không có thanh ngang nào (trụ tường phẳng giữa hai ô KHÔNG tính là cột). vom_bao = một vòm mù lớn ôm trùm cả cụm phía trên.';
      const tl = await Promise.all(cat.map((x) => goi('dem_o', { system: SYS_DO, messages: [{ role: 'user', content: [{ type: 'text', text: 'Đếm cụm cửa ở giữa ảnh.' }, { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: x.data } }] }], schema: SCHEMA_DO1, max_tokens: 300 }).catch(() => null)));
      const r = { cum: tl.map((k, i) => (k ? { ...k, so: i + 1 } : null)).filter(Boolean) };
      const phieu = new Map(cum.map((o) => [o, o.tv.map((q) => ({ n: q.n, cot: q.cot, vom: q.vom, nguon: `${q.so}` }))]));
      for (const k of r.cum || []) { const x = cat[k.so - 1]; if (x && k.so_o >= 1 && k.so_o <= 8) phieu.get(x.o).push({ n: k.so_o, cot: !!k.co_cot, vom: !!k.vom_bao, nguon: `cắt${x.so}` }); }
      for (const [o, ps] of phieu) {
        // ảnh cắt (độ phân giải cao) quyết trước; hoà → phiếu cả mặt; vẫn hoà → số ô LỚN (ảnh bị khối khác che chỉ làm THIẾU ô — d2 30/11 cụm trái ảnh 2 thấy 2/3), cờ = đa số mọi phiếu (ảnh cắt xa hay mất đầu cột), hoà → ảnh cắt, vẫn hoà → không
        const pc = ps.filter((p) => p.nguon.startsWith('cắt')), pm = ps.filter((p) => !p.nguon.startsWith('cắt'));
        const dau = (arr) => { const m = new Map(); for (const p of arr) m.set(p.n, (m.get(p.n) || 0) + 1); const x = [...m].sort((a, b) => b[1] - a[1]); return x.length && (x.length === 1 || x[0][1] > x[1][1]) ? x[0][0] : null; };
        const n = dau(pc) ?? dau(pm) ?? Math.max(...ps.map((p) => p.n));
        const co1 = (arr, k) => { const c = arr.filter((p) => p[k]).length; return !arr.length || c * 2 === arr.length ? null : c * 2 > arr.length; };
        const co = (k, hoa) => co1(ps, k) ?? co1(pc, k) ?? hoa, cot = co('cot', false), vom = co('vom', true); // vòm mù: hoà → có (mặt Palas mọi cụm đều có vòm mù; ảnh xa hay mất nét cong mờ)
        ghi.push(`phiếu cụm s ${o.s0}–${o.s1}: ${ps.map((p) => `${p.nguon}:${p.n}${p.cot ? 'c' : ''}${p.vom ? 'v' : ''}`).join(' ')} → ${n} ô${cot ? ' · cột' : ''}${vom ? ' · vòm bao' : ''}${n !== o.n ? ` (cả mặt ${o.n})` : ''}`);
        o.n = n; o.cot = cot; o.vom = vom; } } }
  catch (e) { ghi.push(`đếm lại trên ảnh cắt hỏng (${String(e.message).slice(0, 80)}) → giữ số đếm cả mặt`); }
  const y0 = +giua(cum.map((c) => c.y0)).toFixed(2), y1 = +giua(cum.map((c) => c.y1)).toFixed(2), cs = cum.sort((a, b) => a.s0 - b.s0);
  // hai khung CHỒNG nhau (khe âm > 0,2 m) = CÙNG một cụm thấy lệch trên hai ảnh (d2 30/11: cụm 2 ô ở s 9,0 ảnh 2–3 và s 10,8 ảnh 1 bị cộng thành 6 ô) → giữ bản nhiều ảnh hơn, KHÔNG cộng ô;
  // khe 0–0,5 m (hoặc chạm nhẹ) = trụ giữa MỘT cụm bị tách đôi → cộng ô
  for (let j = cs.length - 1; j > 0; j--) { const khe = cs[j].s0 - cs[j - 1].s1, A = cs[j - 1], B = cs[j];
    if (khe < -0.2) { const giu = B.so > A.so || (B.so === A.so && B.n < A.n) ? B : A; ghi.push(`trùng cụm s ${A.s0}–${A.s1} (${A.n} ô, ${A.so} ảnh) + ${B.s0}–${B.s1} (${B.n} ô, ${B.so} ảnh): khung chồng ${(-khe).toFixed(2)} m = một cụm thấy lệch giữa ảnh → giữ ${giu.s0}–${giu.s1} · ${giu.n} ô`); cs[j - 1] = giu; cs.splice(j, 1); continue; }
    if (khe < 0.5) { ghi.push(`gộp cụm s ${A.s0}–${A.s1} + ${B.s0}–${B.s1} (khe ${khe.toFixed(2)} m < 0,5 m = trụ giữa một cụm) → ${A.n + B.n} ô`);
      A.s1 = Math.max(A.s1, B.s1); A.n += B.n; A.vom = A.vom || B.vom; A.cot = A.cot || B.cot; cs.splice(j, 1); } }
  for (let j = 1; j < cs.length; j++) if (cs[j].s0 < cs[j - 1].s1) { const m = +((cs[j].s0 + cs[j - 1].s1) / 2).toFixed(2); cs[j - 1].s1 = m - 0.05; cs[j].s0 = m + 0.05; }
  return { hang: [{ y0, y1, that: true, cum: cs.map((c) => [c.s0, c.s1, c.n, { vom: c.vom, cot: c.cot }]) }], ghi }; } // phần tử 4 của cụm: vòm mù bao + cột nhỏ (mattien boTriDo / datMatTien đọc)
async function dinhVi(CAT, thieu, nan) { if (!thieu?.length) return { muc: [], ghi: [] };
  // 30/11 lần 9: điểm trên ảnh chụp xiên lệch nhau 3–8 m giữa các ảnh → dùng ảnh chụp ĐÃ NẮN PHẲNG theo camera khớp (cùng khung mét với ảnh Google nắn)
  const anh = dsAnhDo(CAT, nan);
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
        sy.push(await uvMet(A, uv)); }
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
Ảnh "NẮN PHẲNG" = ảnh chụp thật máy đã nắn về NHÌN THẲNG mặt tường theo camera đã khớp: khoảng cách trên ảnh tỉ lệ đúng với mét. Lưới mét: đường dọc xanh lơ = s mỗi 1 m (đậm + nhãn mỗi 5 m: s0, s5, s10… — s có thể tăng từ phải sang trái, đọc ĐÚNG NHÃN), đường ngang hồng = y mỗi 1 m (nhãn mỗi 5 m). Viền đỏ = mép mặt tường. ĐỌC SỐ TRỰC TIẾP trên lưới, đếm vạch 1 m, không đoán. Vật nhô xa khỏi mặt tường (chóp, mái) trên ảnh nắn bị méo — bỏ qua.
Ảnh "MÔ HÌNH NẮN PHẲNG CÓ KHUNG" vẽ khung vàng mỗi cụm cửa đang có (cùng khung mét), nhãn h<hàng>c<cụm> trùng thứ tự trong JSON hiện tại — so trực tiếp với ảnh thật nắn để thấy lệch bao nhiêu mét.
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
Ràng buộc: 0 ≤ s0 < s1 ≤ ${Lm}; ${Y0} ≤ y0 < y1 ≤ ${Y1}; mỗi ô rộng 0.3–2 m; cửa cao 0.8–5 m; các hàng không chồng lên nhau.${LOI_DAI}${DAI ? ` Hàng cửa: tâm (y0+y1)/2 phải trong ${DAI.d0}–${DAI.d1}, mép được lấn ra ngoài dải; dải không có hàng cửa nào thì trả hang: [].` : ''}`;
function kiemSua(d) {
  const loi = [];
  if (!Array.isArray(d.hang) || (!d.hang.length && !DAI)) loi.push('không có hàng cửa nào');
  let hang = (d.hang || []).map((h) => ({ y0: +(+h.y0).toFixed(2), y1: +(+h.y1).toFixed(2), cum: (h.cum || []).map(([a, b, n, f]) => [+(+a).toFixed(2), +(+b).toFixed(2), Math.round(n), ...(f && typeof f === 'object' ? [{ vom: !!f.vom, cot: !!f.cot }] : [])]) })).sort((a, b) => b.y0 - a.y0);
  // dải: donk hay tách mỗi cụm thành một "hàng" riêng cùng độ cao → các hàng chồng nhau. Hàng chồng nhau trong một dải = MỘT hàng thật: gộp cụm, lấy y trung bình
  if (DAI) { const gop = []; for (const h of hang) { const t = gop.find((g) => h.y0 < g.y1 - 0.05 && h.y1 > g.y0 + 0.05); if (!t) { gop.push({ ...h, n: 1 }); continue; }
      t.y0 = +((t.y0 * t.n + h.y0) / (t.n + 1)).toFixed(2); t.y1 = +((t.y1 * t.n + h.y1) / (t.n + 1)).toFixed(2); t.cum.push(...h.cum); t.n++; }
    hang = gop.map(({ n, ...h }) => h).sort((a, b) => b.y0 - a.y0); }
  for (const [i, h] of hang.entries()) {
    if (!(DAI ? trongDai((h.y0 + h.y1) / 2) && h.y0 >= DAI.y0 - 0.5 && h.y1 <= DAI.y1 + 0.5 && h.y1 > h.y0 : h.y0 >= Y0 - 0.5 && h.y1 <= Y1 + 0.5 && h.y1 > h.y0)) loi.push(DAI ? `hàng ${i + 1}: y ${h.y0}–${h.y1} có tâm ngoài dải ${Y0}–${Y1}` : `hàng ${i + 1}: y ${h.y0}–${h.y1} ngoài mặt ${Y0}–${Y1}`);
    // hàng cũ VẮT qua mép dải (tâm ngoài dải, thân lấn vào dải) mà chồng hàng mới = cùng một hàng thật đặt lệch → dải này nhận nó, khi gộp bỏ bản cũ (vatBien); chồng hàng ngoài dải KHÔNG vắt mép mới là lỗi
    if (DAI) for (const n of (MUC_GOC?.hang || []).filter((x) => !trongDai(tamY(x)) && !vatBien(x))) if (h.y0 < n.y1 - 0.05 && h.y1 > n.y0 + 0.05) loi.push(`hàng ${i + 1} (y ${h.y0}–${h.y1}) chồng hàng ngoài dải y ${n.y0}–${n.y1}`);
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
  for (const g of go) if (DAI ? !trongDai(g.y, 0.3) : g.y < Y0 - 0.5 || g.y > Y1 + 1) loi.push(`gờ y ${g.y} ngoài ${DAI ? 'dải' : 'mặt'}`);
  for (const g of go) { g.cao = Math.min(1.2, Math.max(0.1, g.cao ?? 0.22)); g.nho = Math.min(0.6, Math.max(0.08, g.nho ?? 0.2)); }
  const hex = /^#[0-9a-f]{6}$/i, mau = d.mau && hex.test(d.mau.duoi) && hex.test(d.mau.tren) && Number.isFinite(+d.mau.y) ? { duoi: d.mau.duoi, tren: d.mau.tren, y: +(+d.mau.y).toFixed(2) } : null;
  const r2 = (v) => (Number.isFinite(+v) && v !== null && v !== '' ? +(+v).toFixed(2) : undefined), chi_tiet = [], boMuc = [];
  for (const [i, c] of (Array.isArray(d.chi_tiet) ? d.chi_tiet : []).slice(0, 80).entries()) { const D = CHI_TIET[c.loai]; if (!D || D.dang === 'ngoai') { loi.push(`chi tiết ${i + 1}: loại ${c.loai} không dựng được`); continue; }
    // mỗi dạng chỉ nhận đúng khoá của nó (doc: dài = y0→y1, không có 'cao'; ngang: dài = s0→s1, không có 'rong') — khoá thừa bỏ đi, không làm hỏng mục
    const o = { loai: c.loai }; for (const k of KHOA_DANG[D.dang]) { const v = r2(c[k]); if (v !== undefined && !(['rong', 'cao', 'nho'].includes(k) && v <= 0)) o[k] = v; } if (hex.test(c.mau || '')) o.mau = c.mau; // ≤ 0 = 'dùng mặc định của khoá'
    // lưới trên ảnh đánh s từ phải sang trái, donk hay trả s0 > s1 / y0 > y1 — thứ tự đầu mút không mang nghĩa, xếp lại thay vì loại mục
    if (o.s0 !== undefined && o.s1 !== undefined && o.s0 > o.s1) [o.s0, o.s1] = [o.s1, o.s0]; if (D.dang === 'doc' && o.y0 !== undefined && o.y1 !== undefined && o.y0 > o.y1) [o.y0, o.y1] = [o.y1, o.y0];
    const loiMuc = []; { const loi = loiMuc;
    const trongS = (s) => s >= -0.5 && s <= Lm + 0.5, trongY = DAI ? (y) => y >= DAI.y0 - 1 && y <= DAI.y1 + 6 : (y) => y >= Y0 - 1 && y <= Y1 + 6, ten = `chi tiết ${i + 1} (${c.loai})`;
    if (D.dang === 'doc') { if (!(trongS(o.s) && trongY(o.y0) && trongY(o.y1) && o.y1 - o.y0 >= 0.2)) loi.push(`${ten}: cần s trong 0–${Lm}, y0 < y1 trong mặt (nhận s ${o.s} y ${o.y0}–${o.y1})`); }
    else if (D.dang === 'ngang') { if (!(trongY(o.y) && (o.s0 ?? 0) < (o.s1 ?? Lm) && trongS(o.s0 ?? 0) && trongS(o.s1 ?? Lm))) loi.push(`${ten}: cần y trong mặt, 0 ≤ s0 < s1 ≤ ${Lm} (nhận y ${o.y} s ${o.s0}–${o.s1})`); }
    else if (!(trongS(o.s) && trongY(o.y))) loi.push(`${ten}: cần s trong 0–${Lm}, y trong ${Y0}–${Y1}`);
    if (DAI && !trongDai(tamY(o), 0.5)) loi.push(`${ten}: tâm y ${tamY(o).toFixed(1)} ngoài dải ${Y0}–${Y1}`);
    if (D.dang === 'chop' && !(o.y1 > o.y)) loi.push(`${ten}: chóp cần y1 (mũi) > y (chân)`);
    for (const [k, tran] of [['rong', 12], ['cao', 12], ['nho', 2.5]]) if (o[k] !== undefined && !(o[k] > 0 && o[k] <= tran)) loi.push(`${ten}: ${k} ${o[k]} m`); }
    // mục sai chỉ bỏ MỤC ĐÓ (kiểm kê vòng sau vẫn thấy thiếu → donk được hỏi lại), không chặn cả đề xuất
    if (loiMuc.length) boMuc.push(...loiMuc); else chi_tiet.push(o); }
  if (boMuc.length) console.log(`    bỏ ${boMuc.length} chi tiết sai số: ${boMuc.slice(0, 6).join('; ')}`);
  return { loi, muc: { hang, go, chi_tiet, ...(mau ? { mau } : {}) } };
}
async function deXuat(CAT, kq, muc, loiTruoc, kk) {
  const ht = { hang: (muc?.hang || []).filter((x) => trongDai(tamY(x))), go: (muc?.go || []).filter((x) => trongDai(x.y)), chi_tiet: (muc?.chi_tiet || []).filter((x) => trongDai(tamY(x))), ...(muc?.mau ? { mau: muc.mau } : {}) };
  const noiDung = [{ type: 'text', text: `JSON HIỆN TẠI của mặt ${vung.id}:\n${JSON.stringify(ht)}\n\nLỖI vừa chấm (${kq.diem}/100):\n${kq.loi.map((l) => `- [${l.muc}] ${l.loai}: ${l.mo_ta} → ${l.de_xuat}`).join('\n')}` +
    (kk?.thieu?.length ? `\n\nTHIẾU (kiểm kê theo danh mục: ảnh thật có, mô hình chưa có — PHẢI thêm vào chi_tiet):\n${kk.thieu.map((t) => `- ${t.loai} (${t.ten}): ảnh thật ${t.that}, mô hình ${t.mo_hinh}${t.vi_tri ? ' · ' + t.vi_tri : ''}`).join('\n')}` : '') +
    (kk?.thua?.length ? `\n\nTHỪA (mô hình có, ảnh thật không): ${kk.thua.map((t) => `${t.loai} ${t.mo_hinh}>${t.that}`).join(', ')}` : '') +
    (loiTruoc ? `\n\nBản đề xuất trước bị máy TỪ CHỐI vì: ${loiTruoc}. Sửa lại cho đúng ràng buộc.` : '') }];
  for (const [j, c] of CAT.entries()) if (c.thatNanLuoi) noiDung.push({ type: 'text', text: `Cặp ${j + 1} — ẢNH THẬT NẮN PHẲNG CÓ LƯỚI MÉT (${c.tep}):` }, IMG(c.thatNanLuoi), { type: 'text', text: `Cặp ${j + 1} — ẢNH THẬT NẮN PHẲNG (không lưới):` }, IMG(c.thatNan),
    { type: 'text', text: `Cặp ${j + 1} — MÔ HÌNH NẮN PHẲNG CÓ KHUNG:` }, IMG(c.moNanHop)); else noiDung.push({ type: 'text', text: `Cặp ${j + 1} — ẢNH THẬT CÓ LƯỚI (${c.tep}):` }, { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: c.thatLuoi } },
    { type: 'text', text: `Cặp ${j + 1} — ẢNH THẬT (không lưới, để nhìn rõ cửa):` }, { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: c.that } },
    { type: 'text', text: `Cặp ${j + 1} — MÔ HÌNH CÓ KHUNG:` }, { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: c.moHinhHop } });
  return goi('sua', { system: SYSTEM_SUA, messages: [{ role: 'user', content: noiDung }], schema: SCHEMA_SUA, max_tokens: 4000 });
}

// 3c. SO CẶP: điểm tuyệt đối nhiễu ±10 giữa hai lần chấm (lượt đầu 30/11: gốc 54, bản đủ 5 hàng cửa đôi/ba 52) → chọn bản bằng phép so cặp bản cũ ↔ bản mới
//     trên cùng ảnh thật, hai lượt đảo thứ tự A/B (khử thiên vị vị trí); bản mới phải thắng CẢ HAI lượt mới được giữ.
const SCHEMA_SO = { type: 'object', additionalProperties: false, required: ['gan_hon', 'ly_do'], properties: { gan_hon: { type: 'string', enum: ['A', 'B', 'ngang'] }, ly_do: { type: 'string' } } };
const SYSTEM_SO = `Bạn là kỹ sư dựng mô hình 3D lâu đài Neuschwanstein theo ảnh thật. Cho ẢNH THẬT và hai MÔ HÌNH A, B dựng ở cùng camera, cùng khung cắt; viền đỏ = mặt tường đang xét.
Chỉ xét phần trong viền đỏ. Mô hình nào khớp ảnh thật HƠN về: số hàng cửa sổ, cao độ từng hàng, số cụm mỗi hàng, số ô mỗi cụm, vị trí ngang của cụm, gờ đá ngang, và chi tiết nhỏ (ống nước, móc neo sắt, con-xon, trang trí, chóp). Bỏ qua màu, ánh sáng, cây che, độ mờ.
Trả lời gan_hon = 'A' hoặc 'B', chỉ 'ngang' khi thật sự không phân biệt được; ly_do ngắn, tiếng Việt có dấu, nêu điểm quyết định.${LOI_DAI}`;
async function soCap(catCu, catMoi) {
  const mot = async (A, B) => { const nd = [];
    for (let j = 0; j < Math.min(A.length, B.length); j++) nd.push({ type: 'text', text: `Góc ${j + 1} — ẢNH THẬT:` }, { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: A[j].that } },
      { type: 'text', text: `Góc ${j + 1} — MÔ HÌNH A:` }, { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: A[j].moHinh } },
      { type: 'text', text: `Góc ${j + 1} — MÔ HÌNH B:` }, { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: B[j].moHinh } },
      ...(A[j].thatNan && B[j].moNan ? [{ type: 'text', text: `Góc ${j + 1} NẮN PHẲNG (nhìn thẳng mặt tường) — ẢNH THẬT:` }, IMG(A[j].thatNan), { type: 'text', text: `Góc ${j + 1} NẮN PHẲNG — MÔ HÌNH A:` }, IMG(A[j].moNan), { type: 'text', text: `Góc ${j + 1} NẮN PHẲNG — MÔ HÌNH B:` }, IMG(B[j].moNan)] : []));
    return goi('so_cap', { system: SYSTEM_SO, messages: [{ role: 'user', content: nd }], schema: SCHEMA_SO, max_tokens: 800 }); };
  const [l1, l2] = await Promise.all([mot(catCu, catMoi), mot(catMoi, catCu)]); // l1: mới = B · l2: mới = A
  return { moiThang: l1.gan_hon === 'B' && l2.gan_hon === 'A', cuThang: l1.gan_hon === 'A' && l2.gan_hon === 'B', ngang: l1.gan_hon === 'ngang' && l2.gan_hon === 'ngang', ly_do: `A=cũ: ${l1.gan_hon} (${l1.ly_do}) · A=mới: ${l2.gan_hon} (${l2.ly_do})` };
}

// 3c'. KHỚP MÀU MÁI BẰNG ĐO ($0): màu donk đoán ra ảnh đen (way/221599086 30/11: #4b5058 → mái gần đen, ảnh thật đá phiến xám sáng).
// ns.js: màu hiển thị ≈ (0,45·màu + 0,55)·vân·đèn → chỉnh màu theo tỉ số trung vị ảnh thật / mô hình trong viền đỏ, lặp tới khi lệch < 6 %.
const hex2 = (h) => { const x = parseInt(String(h || '#3a4150').replace('#', ''), 16); return [(x >> 16) & 255, (x >> 8) & 255, x & 255].map((t) => t / 255); };
const ra2 = (c) => '#' + c.map((t) => Math.round(Math.max(0, Math.min(1, t)) * 255).toString(16).padStart(2, '0')).join('');
async function khopMau(m) {
  // điểm ảnh MÁI của khối = chỗ đổi màu khi dựng mái trắng ↔ đen (khung đỏ còn chứa tường / tháp khác → trung vị cả khung đo nhầm tường, 30/11)
  const dung = async (mau) => { m['roof:colour'] = mau; SUA_J[KHOI_MAI] = m; await pg.reload(); await choTrang(); return chup(MUC_GOC); };
  const cu = m['roof:colour'], T = await dung('#ffffff'), D = await dung('#000000');
  const kq = await pg.evaluate(async (bo) => {
    const nap = (b) => new Promise((ok) => { const im = new Image(); im.onload = () => { const c = document.createElement('canvas'); c.width = 240; c.height = Math.round(240 * im.naturalHeight / im.naturalWidth); const g = c.getContext('2d'); g.drawImage(im, 0, 0, c.width, c.height); ok(g.getImageData(0, 0, c.width, c.height).data); }; im.src = 'data:image/jpeg;base64,' + b; });
    const md = (a) => { a.sort((p, q) => p - q); return a[a.length >> 1]; }, ra = [];
    for (const { t, d, r } of bo) { const [W, B, R] = await Promise.all([nap(t), nap(d), nap(r)]), c = [[], [], []], th = [[], [], []];
      for (let o = 0; o < W.length; o += 4) { const dl = W[o] - B[o] + W[o + 1] - B[o + 1] + W[o + 2] - B[o + 2]; if (dl < 60) continue; if (Math.max(R[o], R[o + 1], R[o + 2]) - Math.min(R[o], R[o + 1], R[o + 2]) > 28) continue; // ảnh thật có màu rõ (cây xanh, cờ, trời) = vật che, đá phiến / ngói xám thì gần không màu
        for (let k = 0; k < 3; k++) { c[k].push(Math.max(0, Math.min(1, (R[o + k] - B[o + k]) / Math.max(1, W[o + k] - B[o + k])))); th[k].push(R[o + k]); } }
      ra.push(c[0].length > 150 ? { n: c[0].length, c: c.map(md), that: th.map(md) } : { n: c[0].length }); }
    return ra; }, T.map((x, i) => ({ t: x.moHinh, d: D[i]?.moHinh, r: x.that })).filter((x) => x.d));
  const tot = kq.filter((x) => x.c).sort((a, b) => b.n - a.n);
  console.log(`    đo màu mái: ${kq.map((x) => x.c ? `${x.n} điểm mái, ảnh thật ${x.that}` : `${x.n} điểm (bỏ)`).join(' · ')}`);
  if (!tot.length) { console.log('    không thấy điểm ảnh mái của khối trên ảnh nào → giữ màu'); return dung(cu); }
  const c = [0, 1, 2].map((k) => { let s = 0, n = 0; for (const x of tot) { s += x.c[k] * x.n; n += x.n; } return s / n; }); // gộp các ảnh theo số điểm mái
  const moi = '#' + c.map((t) => Math.round(t * 255).toString(16).padStart(2, '0')).join('');
  console.log(`    màu mái ${cu || '(mặc định)'} → ${moi} (đo trên ảnh thật)`);
  return dung(moi);
}

// 3d. SỬA MÁI: donk đọc ảnh thật ↔ mô hình, trả số đo mái của khối; máy ghi vào mục khối trong sua.json (bộ nhớ) rồi dựng lại
const HINH_MAI = ['flat', 'gabled', 'hipped', 'pyramidal', 'cone', 'dome', 'skillion', 'gambrel', 'mansard'];
const SCHEMA_MAI = { type: 'object', additionalProperties: false, required: ['roof_shape', 'roof_height', 'y_tren', 'roof_colour', 'bo_lod2', 'ly_do'], properties: {
  roof_shape: { type: 'string', enum: HINH_MAI }, roof_height: { type: 'number' }, y_tren: { type: 'number' }, roof_colour: { type: 'string' }, bo_lod2: { type: 'boolean' }, ly_do: { type: 'string' } } };
const SYSTEM_MAI = `Bạn là kỹ sư dựng mô hình 3D lâu đài Neuschwanstein theo ảnh thật. Mỗi cặp: ẢNH THẬT và MÔ HÌNH cùng camera; viền đỏ = MỘT MÁI (mái của một khối nhà).
Mái trong mô hình dựng từ: roof_shape (${HINH_MAI.join(', ')}), y_tren = độ cao tuyệt đối của ĐỈNH mái/nóc (mét, toạ độ cảnh), roof_height = chiều cao phần mái từ chân mái (đỉnh tường) tới đỉnh,
roof_colour = màu mái hex (#rrggbb, đá phiến xám xanh ~#4b5058, đồng xanh ~#5f8f7a), bo_lod2 = true khi mặt mái đo sẵn (LoD2) sai hình so với ảnh và cần dựng lại theo roof_shape.
Đọc kỹ ảnh thật: hình mái (dốc hai mái / bốn mái / chóp nón / chóp tháp / vòm…), cao độ nóc và chân mái so với các khối quanh, màu. Sửa đúng các lỗi vừa chấm; giữ số nào đã đúng.
Mỗi số phải có lý do nhìn thấy trên ảnh; ly_do ngắn, tiếng Việt có dấu.`;
async function deXuatMai(CAT, kq, tagsHt, loiTruoc) {
  const nd = [{ type: 'text', text: `Khối ${KHOI_MAI}${vung.ten ? ' (' + vung.ten + ')' : ''}. Mô hình hiện tại: đỉnh y ${DINH_HT}${NOC_KHOA != null ? ' (ĐO BẰNG DOM20 CHÍNH THỨC — giữ nguyên y_tren này, chỉ sửa hình mái / cao mái / màu)' : ''}, diện tích mặt bằng ${vung.hinh.dien_tich ?? '?'} m². Số đang ghi trong tệp sửa: ${JSON.stringify(tagsHt || {})}.
LỖI vừa chấm (${kq.diem}/100):\n${kq.loi.map((l) => `- [${l.muc}] ${l.loai}: ${l.mo_ta} → ${l.de_xuat}`).join('\n')}${loiTruoc ? `\n\nĐề xuất trước bị TỪ CHỐI: ${loiTruoc}` : ''}` }];
  for (const [j, c] of CAT.entries()) nd.push({ type: 'text', text: `Cặp ${j + 1} — ẢNH THẬT (${c.tep}):` }, IMG(c.that), { type: 'text', text: `Cặp ${j + 1} — MÔ HÌNH CÓ KHUNG:` }, IMG(c.moHinhHop || c.moHinh));
  return goi('sua_mai', { system: SYSTEM_MAI, messages: [{ role: 'user', content: nd }], schema: SCHEMA_MAI, max_tokens: 1500 });
}
function kiemMai(d) { const loi = [], y1 = DINH_HT; if (NOC_KHOA != null) d.y_tren = NOC_KHOA;
  if (!(d.roof_height >= 0 && d.roof_height <= 40)) loi.push(`roof_height ${d.roof_height} ngoài 0–40 m`);
  if (!(Number.isFinite(d.y_tren) && Math.abs(d.y_tren - y1) <= 25)) loi.push(`y_tren ${d.y_tren} lệch quá 25 m so với đỉnh hiện tại ${y1}`);
  if (d.roof_colour && !/^#[0-9a-f]{6}$/i.test(d.roof_colour)) loi.push(`màu ${d.roof_colour} không phải #rrggbb`);
  return loi; }

// 4. vòng chấm → sửa → dựng lại → chấm
const dat = (kq) => kq.diem >= 85 && !kq.loi.some((l) => l.muc === 'nang');
const VONG = []; let tot = null, loiCuoi = null, VAT_TRUOC = [], DO_MAY = { muc: [], ghi: [] }, DO_CUA = { hang: [], ghi: [] };
try {
  let CAT = await chup(MUC_GOC);
  if (!CAT.length) { await dong(); traLai({ trang_thai: 'can_nguoi', ghi_chu: 'không dựng được khung ảnh (ảnh không còn trong neuschwanstein-anh.json)' }); process.exit(1); }
  if (XEM) VONG.push({ vong: 0, CAT, kq: null, muc: MUC_GOC });
  else {
    let kq = await cham(CAT); VONG.push({ vong: 0, CAT, kq, muc: MUC_GOC }); tot = VONG[0];
    console.log(`  vòng 0 (bản gốc): ${kq.diem}/100 (hai lần chấm ${kq.diem_hai?.join(" · ")}) · ${kq.loi.length} lỗi`);
    if (vung.loai === 'mat') { VONG[0].kk = await kiemKe(CAT); console.log(`  kiểm kê: thiếu ${VONG[0].kk.thieu.map((t) => `${t.loai} ${t.mo_hinh}/${t.that}`).join(', ') || 'không'} · vật trước mặt ${VONG[0].kk.vat_truoc.length}`);
      if (DAI) { DO_CUA = await doCua(CAT, await napNan()); console.log(`  đo cửa nhiều ảnh: ${DO_CUA.hang.length ? DO_CUA.hang.map((h) => `hàng y ${h.y0}–${h.y1} · ${h.cum.map((c) => c[2]).join('–')} ô`).join('; ') : 'không đo được hàng nào (giữ hàng donk viết)'}`); for (const g of DO_CUA.ghi) console.log(`    ${g}`); }
      DO_MAY = await dinhVi(CAT, VONG[0].kk.thieu, await napNan()); console.log(`  định vị nhiều ảnh: ${DO_MAY.muc.length} chi tiết máy đo`); for (const g of DO_MAY.ghi) console.log(`    ${g}`);
      if (VONG[0].kk.vat_truoc.length) { VAT_TRUOC = await dungVatTruoc(CAT, VONG[0].kk.vat_truoc); for (const v of VAT_TRUOC) console.log(`    vật trước: ${v.mo_ta} · ${v.ket}`); } }
    const suaDuoc = !KHONG_SUA && vung.loai === 'mat';
    // vòng đo: hàng cửa máy đo trên nhiều ảnh + phiếu ảnh cắt ghi THẲNG (không qua donk viết lại, không qua so cặp) — đo đúng thì phải sửa được (30/11/2026)
    let v0 = 1;
    if (suaDuoc && DO_CUA.hang.length) {
      const moi = structuredClone(MUC_GOC || {}), cu = (moi.hang || []).filter((n) => !trongDai(tamY(n)) && !DO_CUA.hang.some((h) => h.y0 < n.y1 - 0.05 && h.y1 > n.y0 + 0.05));
      moi.hang = [...cu, ...structuredClone(DO_CUA.hang)].sort((x, y) => y.y0 - x.y0); delete moi.ly_do_ai;
      CS[KHOA] = moi; await pg.reload(); await choTrang(); CAT = await chup(moi); kq = await cham(CAT);
      const ly = `hàng cửa máy đo: ${DO_CUA.hang.map((h) => `y ${h.y0}–${h.y1} · ${h.cum.map((c) => c[2] + (c[3]?.cot ? 'c' : '') + (c[3]?.vom ? 'v' : '')).join('–')}`).join('; ')}`;
      VONG.push({ vong: 1, CAT, kq, muc: moi, ly_do: ly, doMay: true, kk: await kiemKe(CAT) }); tot = VONG.at(-1); v0 = 2;
      console.log(`  vòng 1 (ghi số máy đo): ${kq.diem}/100 (${kq.diem_hai?.join(' · ')}) · ${ly}`); }
    for (let v = v0; suaDuoc && v <= SO_VONG && !dat(tot.kq); v++) {
      if (tongUsd * VND_USD > TRAN_VND) { console.log(`  dừng vòng: đã chi ${Math.round(tongUsd * VND_USD)}₫ ≥ trần ${TRAN_VND}₫`); break; }
      const nen = tot; let moi = null, loiTruoc = null;
      for (let thu = 0; thu < 2 && !moi; thu++) { const d = await deXuat(nen.CAT, nen.kq, nen.muc, loiTruoc, nen.kk); if (DO_CUA.hang.length) d.hang = structuredClone(DO_CUA.hang); const k = kiemSua(d); // hàng cửa máy đã đo trên nhiều ảnh thay hàng donk viết
        if (k.loi.length) { loiTruoc = k.loi.slice(0, 8).join('; '); console.log(`  vòng ${v}: đề xuất bị từ chối — ${loiTruoc}`); } else { // chi tiết máy đã đo trên nhiều ảnh thay chỗ số donk đọc lưới cho cùng loại
          const doDai = DO_MAY.muc.filter((c) => trongDai(tamY(c), 0.5)), loaiDo = new Set(doDai.map((c) => c.loai)); if (loaiDo.size) k.muc.chi_tiet = [...k.muc.chi_tiet.filter((c) => !loaiDo.has(c.loai)), ...doDai];
          if (DAI) { const ngoai = (k2, f) => (MUC_GOC?.[k2] || []).filter((x) => !trongDai(f(x)));  // dải: giữ phần mặt cha ngoài dải, thay phần trong dải
            k.muc.hang = [...ngoai('hang', tamY).filter((n) => !(vatBien(n) && k.muc.hang.some((h) => h.y0 < n.y1 - 0.05 && h.y1 > n.y0 + 0.05))), ...k.muc.hang].sort((a, b) => b.y0 - a.y0); k.muc.go = [...ngoai('go', (x) => x.y), ...k.muc.go]; k.muc.chi_tiet = [...ngoai('chi_tiet', tamY), ...k.muc.chi_tiet]; }
          moi = { ...(MUC_GOC || {}), ...k.muc, ly_do_ai: d.ly_do }; } }
      if (!moi) { loiCuoi = `đề xuất sửa sai ràng buộc 2 lần: ${loiTruoc}`; break; }
      delete moi.bo_sung; if (!moi.mau && MUC_GOC?.mau) moi.mau = MUC_GOC.mau;
      CS[KHOA] = moi; await pg.reload(); await choTrang();
      CAT = await chup(moi); kq = await cham(CAT);
      VONG.push({ vong: v, CAT, kq, muc: moi, ly_do: moi.ly_do_ai });
      console.log(`  vòng ${v}: ${kq.diem}/100 (${kq.diem_hai?.join(" · ")}) · ${kq.loi.length} lỗi · ${moi.ly_do_ai?.slice(0, 140)}`);
      const sc = await soCap(nen.CAT, CAT); VONG.at(-1).so_cap = sc;
      const kk = await kiemKe(CAT); VONG.at(-1).kk = kk;
      // giữ bản mới khi: thắng so cặp cả hai lượt, HOẶC lấp bớt chỗ thiếu của kiểm kê mà bản cũ không thắng cả hai lượt VÀ điểm không tụt (30/11: vòng tụt 45→35 vẫn được giữ) (chi tiết nhỏ khó thắng so cặp toàn cảnh)
      const lapThieu = nen.kk && kk.soThieu < nen.kk.soThieu && !sc.cuThang && kq.diem >= nen.kq.diem, giu = sc.moiThang || lapThieu;
      console.log(`    so cặp với vòng ${nen.vong}: ${sc.moiThang ? 'MỚI THẮNG' : sc.cuThang ? 'cũ thắng' : 'hoà/lệch'} · thiếu ${nen.kk?.soThieu ?? '?'} → ${kk.soThieu} → ${giu ? 'giữ' : 'bỏ'} · ${sc.ly_do.slice(0, 160)}`);
      VONG.at(-1).giu = giu; if (giu) tot = VONG.at(-1);
      else if (sc.ngang && !(nen.kk && kk.soThieu < nen.kk.soThieu)) { console.log('  dừng vòng: bản sửa không khác bản tốt nhất (donk hết ý sửa)'); break; }
    }
    // vòng sửa MÁI
    for (let v = 1; vung.loai === 'mai' && !KHONG_SUA && v <= SO_VONG && !dat(tot.kq); v++) {
      if (tongUsd * VND_USD > TRAN_VND) { console.log(`  dừng vòng: đã chi ${Math.round(tongUsd * VND_USD)}₫ ≥ trần ${TRAN_VND}₫`); break; }
      const nen = tot; let d = null, loiTruoc = null;
      for (let thu = 0; thu < 2 && !d; thu++) { const x = await deXuatMai(nen.CAT, nen.kq, nen.mai ?? MAI_GOC, loiTruoc); const l = kiemMai(x); if (l.length) { loiTruoc = l.join('; '); console.log(`  vòng ${v}: đề xuất mái bị từ chối — ${loiTruoc}`); } else d = x; }
      if (!d) { loiCuoi = `đề xuất mái sai ràng buộc 2 lần: ${loiTruoc}`; break; }
      const m = { ...(MAI_GOC || {}), 'roof:shape': d.roof_shape, 'roof:height': +d.roof_height.toFixed(2), y_tren: +d.y_tren.toFixed(2), ...(d.roof_colour ? { 'roof:colour': d.roof_colour } : {}), ...(d.bo_lod2 ? { mai_lod2: 'khong' } : {}) };
      delete m.ly_do_mai_dom20; SUA_J[KHOI_MAI] = m; await pg.reload(); await choTrang();
      CAT = await khopMau(m); kq = await cham(CAT);
      VONG.push({ vong: v, CAT, kq, muc: MUC_GOC, mai: m, ly_do: d.ly_do });
      console.log(`  vòng ${v} (mái ${d.roof_shape} · nóc ${m.y_tren} · cao mái ${m['roof:height']}${d.bo_lod2 ? ' · bỏ LoD2' : ''}): ${kq.diem}/100 (${kq.diem_hai?.join(' · ')}) · ${d.ly_do.slice(0, 140)}`);
      const sc = await soCap(nen.CAT, CAT); VONG.at(-1).so_cap = sc; const giu = sc.moiThang; // điểm tuyệt đối nhiễu ±10 (30/11: cùng một bộ số chấm 24 rồi 34) → mái chỉ giữ khi thắng so cặp cả hai lượt
      console.log(`    so cặp với vòng ${nen.vong}: ${sc.moiThang ? 'MỚI THẮNG' : sc.cuThang ? 'cũ thắng' : 'hoà/lệch'} → ${giu ? 'giữ' : 'bỏ'} · ${sc.ly_do.slice(0, 160)}`);
      VONG.at(-1).giu = giu; if (giu) tot = VONG.at(-1); else { if (MAI_GOC) SUA_J[KHOI_MAI] = structuredClone(nen.mai ?? MAI_GOC); else if (nen.mai) SUA_J[KHOI_MAI] = structuredClone(nen.mai); else delete SUA_J[KHOI_MAI]; }
      if (!giu && sc.ngang) { console.log('  dừng vòng: bản sửa mái không khác bản tốt nhất'); break; }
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
// điểm tụt thì KHÔNG ghi, kể cả lượt 'ghi số máy đo' (30/11/2026 d1: hàng máy đo 3–3–1–1 ghi thẳng dù 65→57, ảnh thật 3–3–2–3)
if (tot && tot.vong > 0 && tot.kq.diem >= VONG[0].kq.diem) {
  const ghi = JSON.parse(readFileSync(TEP_CS, 'utf8')); const m = { ...tot.muc }; delete m.ly_do_ai;
  m.nguon_sua = `chay-vung.mjs ${new Date().toISOString().slice(0, 10)} · ${tot.kq.diem}/100 (gốc ${VONG[0].kq.diem}) · ${MODEL}: ${String(tot.ly_do || '').slice(0, 300)}`;
  if (tot.mai) { const gs = JSON.parse(readFileSync(TEP_SUA, 'utf8')); gs[KHOI_MAI] = { ...tot.mai, ly_do_mai_may: m.nguon_sua }; writeFileSync(TEP_SUA, JSON.stringify(gs, null, 1) + '\n'); daGhi = true; }
  else { ghi[KHOA] = m; writeFileSync(TEP_CS, JSON.stringify(ghi, null, 1) + '\n'); daGhi = true; }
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
  // máy không có bước sửa cho loại vùng này (mái) → chưa đạt thì sang can_nguoi; để 'cho' là --het lấy lại mãi cùng một vùng
  const khongSuaDuoc = false; // mái đã có vòng sửa (sua.json) từ 30/11/2026
  traLai({ trang_thai: dat(kqTot) ? (vung.buoc === 'chi_tiet' ? 'dat' : 'cho') : khongSuaDuoc || (dungMai && VONG.length - 1 >= SO_VONG) ? 'can_nguoi' : 'cho', ...(xong ? { xong_buoc: xong } : {}),
    diem: { ai: kqTot.diem, ai_goc: VONG[0].kq.diem, loi_nang: nangTot, loi: kqTot.loi.length, vong_sua: VONG.length - 1 },
    ghi_chu: `${khongSuaDuoc ? 'mái chưa có bước sửa máy — cần người · ' : ''}AI ${VONG[0].kq.diem}→${kqTot.diem}/100 sau ${VONG.length - 1} vòng sửa${daGhi ? ` (đã ghi ${tot?.mai ? 'sua.json' : 'cua-so.json'}, chờ đẩy)` : ''}${tot?.kk ? ` · thiếu chi tiết ${VONG[0].kk?.soThieu ?? '?'}→${tot.kk.soThieu}` : ''}${chopMoi.length ? ` · +${chopMoi.length} chóp` : ''}: ${kqTot.tom_tat}${loiCuoi ? ' · dừng: ' + loiCuoi : ''}`.slice(0, 600) });
}

// 5. tờ báo cáo: mỗi vòng một hàng (ảnh thật | mô hình cặp 1) + điểm + lỗi
const thuMuc = join(GOC, '.bao-vung', vung.id.replace(/[^a-z0-9]+/gi, '_')); mkdirSync(thuMuc, { recursive: true });
// ảnh nắn phẳng của bản tốt nhất (hoặc bản gốc khi --xem) → tệp, để người soát
for (const [j, c] of ((tot || VONG[0])?.CAT || []).entries()) for (const k of ['thatNan', 'thatNanLuoi', 'thatNanThuoc', 'moNan', 'moNanHop']) if (c[k]) writeFileSync(join(thuMuc, `nan-${j + 1}-${k}.jpg`), Buffer.from(c[k], 'base64'));
const esc = (s) => String(s ?? '').replace(/[<>&]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' })[c]);
const MAU = { nang: '#ff3b30', vua: '#ff9a2e', nhe: '#ffd400' };
const vnd = Math.round(tongUsd * VND_USD), mauDiem = (d) => (d >= 85 ? '#3ee07a' : d >= 60 ? '#ffd400' : '#ff3b30');
const html = `<!doctype html><meta charset="utf-8"><body style="margin:0;background:#14161b;color:#e8e8e8;font:15px system-ui;padding:18px;width:1500px">
<div style="font-size:22px;font-weight:700">Hàng đợi vùng · ${esc(vung.id)} ${vung.ten ? '· ' + esc(vung.ten) : ''}</div>
<div style="opacity:.85;margin:4px 0 12px">${vung.loai === 'mat' ? 'mặt tường' : 'mái'} · bước ${esc(vung.buoc)} · ${new Date().toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })} (GMT+7) · ${esc(MODEL)} · ${LUOT.length} lượt AI · ${LUOT.reduce((s, l) => s + l.vao, 0)} token vào / ${LUOT.reduce((s, l) => s + l.ra, 0)} ra · <b>$${tongUsd.toFixed(4)} ≈ ${vnd.toLocaleString('vi-VN')}₫</b>
${kqTot ? ` · <b style="color:${mauDiem(kqTot.diem)}">${VONG[0].kq.diem} → ${kqTot.diem}/100</b>${dat(kqTot) ? ' ĐẠT' : ''}${daGhi ? ' · đã ghi ' + (tot.mai ? 'sua.json' : 'cua-so.json') + ' (vòng ' + tot.vong + ')' : ''}` : XEM ? ' · <b>chạy thử --xem, chưa gọi AI</b>' : ''}${loiCuoi ? ` · <span style="color:#ff9a2e">dừng: ${esc(loiCuoi)}</span>` : ''}</div>
${VONG.map((V) => { const c = V.CAT[0]; return `<div style="border-top:2px solid #333;padding-top:8px;margin-top:8px"><div style="font-size:18px;margin-bottom:6px"><b>${V.vong ? 'Vòng sửa ' + V.vong : 'Bản gốc'}</b>${V.kq ? ` — <b style="color:${mauDiem(V.kq.diem)}">${V.kq.diem}/100</b> ${esc(V.kq.tom_tat)}` : ''}${V.ly_do ? `<div style="color:#9fd;font-size:14px">donk sửa: ${esc(V.ly_do)}</div>` : ''}${V.so_cap ? `<div style="font-size:14px;color:${V.giu ? '#3ee07a' : '#ff9a2e'}">so cặp: ${V.so_cap.moiThang ? 'thắng bản trước' : V.so_cap.cuThang ? 'bản trước thắng' : 'hoà'} → ${V.giu ? 'giữ' : 'bỏ'} · ${esc(V.so_cap.ly_do)}</div>` : ''}${V.kk ? `<div style="font-size:14px;margin-top:4px">kiểm kê chi tiết (ảnh thật / mô hình): ${[...new Set([...Object.keys(V.kk.that), ...Object.keys(V.kk.mo_hinh)])].map((k) => { const t = V.kk.that[k] || 0, m = V.kk.mo_hinh[k] || 0; return `<span style="color:${t > m ? '#ff3b30' : t < m ? '#ff9a2e' : '#3ee07a'};margin-right:10px">${esc(CHI_TIET[k]?.ten.split(' (')[0] || k)} ${t}/${m}</span>`; }).join('')} · <b>thiếu ${V.kk.soThieu}</b></div>` : ''}</div>
<div style="display:flex;gap:10px"><figure style="margin:0;flex:1"><img style="width:100%" src="data:image/jpeg;base64,${V.vong ? c.that : (c.thatLuoi || c.that)}"><figcaption style="opacity:.7">ảnh thật · ${esc(c.tep)}${!V.vong && c.thatLuoi ? ' · lưới mét gửi donk' : ''}</figcaption></figure>
<figure style="margin:0;flex:1"><img style="width:100%" src="data:image/jpeg;base64,${c.moHinhHop || c.moHinh}"><figcaption style="opacity:.7">mô hình cùng camera · khung vàng = cụm cửa trong dữ liệu</figcaption></figure></div>
${V.kq ? `<table style="border-collapse:collapse;width:100%;margin-top:6px">${V.kq.loi.map((l) => `<tr style="border-top:1px solid #333"><td style="padding:5px;color:${MAU[l.muc]};white-space:nowrap">■ ${esc(l.muc)}</td><td style="padding:5px;white-space:nowrap">${esc(l.loai)}</td><td style="padding:5px">${esc(l.mo_ta)}</td><td style="padding:5px;color:#9fd">${esc(l.de_xuat)}</td></tr>`).join('')}</table>` : ''}</div>`; }).join('')}
${VAT_TRUOC.length ? `<div style="border-top:2px solid #333;margin-top:8px;padding-top:6px"><b>Vật đứng trước mặt tường</b>${VAT_TRUOC.map((v) => `<div>■ ${esc(v.mo_ta)} (${esc(v.loai)}) — ${esc(v.ket)}${v.chop ? ` · x ${v.chop.x} z ${v.chop.z} y ${v.chop.yChan}→${v.chop.yDinh}` : ''}</div>`).join('')}</div>` : ''}
</body>`;
writeFileSync(join(thuMuc, 'bao-cao.html'), html);
if (kqTot) writeFileSync(join(thuMuc, 'kq.json'), JSON.stringify({ vung: vung.id, model: MODEL, chi_usd: tongUsd, goc: VONG[0].kq, vong: VONG.slice(1).map((V) => ({ vong: V.vong, kq: V.kq, muc: V.muc })), tot: tot.vong, da_ghi: daGhi, luot: LUOT.map(({ kq, ...l }) => l) }, null, 2));
await pg.goto('about:blank'); await pg.setViewportSize({ width: 1536, height: 900 }); await pg.setContent(html); await pg.waitForTimeout(300);
{ const cao = await pg.evaluate(() => document.body.scrollHeight), KHUC = 8000, so = Math.ceil(cao / KHUC); await pg.setViewportSize({ width: 1536, height: Math.min(cao, KHUC) });
  for (let j = 0; j < so; j++) await pg.screenshot({ path: join(thuMuc, so > 1 ? `bao-cao-${j + 1}.png` : 'bao-cao.png'), clip: { x: 0, y: j * KHUC, width: 1536, height: Math.min(KHUC, cao - j * KHUC) }, fullPage: true });
  if (so > 1) console.log(`  báo cáo ${so} khúc: bao-cao-1..${so}.png`); }
await dong();
console.log(kqTot ? `✓ ${VONG[0].kq.diem} → ${kqTot.diem}/100 sau ${VONG.length - 1} vòng sửa${dat(kqTot) ? ' · ĐẠT' : ''}${daGhi ? ` · đã ghi ${tot?.mai ? TEP_SUA : TEP_CS}` : ''} · ${LUOT.length} lượt AI · $${tongUsd.toFixed(4)} ≈ ${vnd}₫` : '✓ đã dựng cặp ảnh (chưa gọi AI)');
console.log(`  báo cáo: ${join(thuMuc, 'bao-cao.png')}`);
