// VÒNG CHẤM / SỬA B2 (anh 06/12/2026: "donk chấm độc lập giữa 2 ảnh nhiều vòng… donk khác sửa theo ý donk 1, mày ở giữa điều chỉnh").
//   Một vòng = dựng B2 (b2/dung.py) → ghép tờ phối cảnh + bản dựng (ghep.py) → MÁY CHẤM (donk Opus, chỉ nhìn ảnh, không thấy số)
//   → MÁY SỬA (donk GPT, thấy lời chấm + bảng tham số + mốc px từ chieu.py, KHÔNG thấy ảnh) → người giữa (bộ này + Claude) kẹp khoảng / bước,
//   ghi b2/tham-so.json → dựng lại → ảnh sau. Nhật ký mỗi vòng: b2/vong/vong-<N>.json (lời chấm, đề xuất, đã áp, bị kẹp, tiền).
// Chạy (iMac, repo gốc):  node apps/xuong-video/vu-tru/teardown/xr30/tong-the/b2/vong/vong.mjs <N> [--vung <vùng>] [--nhac "<lời người giữa>"] [--chi-cham]
//   --vung   : chỉ chấm/sửa một cụm (mui | cabin | than | banh | be-phong | toan-xe, mặc định toan-xe)
//   --nhac   : lời người giữa gửi cả hai máy (vd chỉnh cách đọc ảnh vòng trước)
//   --chi-cham : chỉ chấm, không sửa (vòng nghiệm thu)
// tra-repo-ok: điều phối nội bộ qua cổng AI chung, không thư viện ngoài.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { goiAi } from '../../../../../../../../packages/cong-ai/index.mjs';

const V = dirname(fileURLToPath(import.meta.url)), B2 = dirname(V);
const BLENDER = '/Applications/Blender.app/Contents/MacOS/Blender';
const arg = process.argv.slice(2), N = Number(arg[0]);
const co = (k) => { const i = arg.indexOf(k); return i >= 0 ? arg[i + 1] : null; };
const VUNG = co('--vung') || 'toan-xe', NHAC = co('--nhac') || '', CHI_CHAM = arg.includes('--chi-cham');
// VAI (anh 06/12/2026): Claude CHỈ phân việc — chọn vùng, viết lời giao (--nhac), chọn model hợp độ khó; KHÔNG tự sửa tham số / tự làm thay hai máy.
//   Việc khó → đổi model qua cổng AI: --may-cham <model> (mặc định donk Opus) · --may-sua <model> (mặc định donk GPT).
const MAY_CHAM = co('--may-cham') || 'claude-opus-5-5', MAY_SUA = co('--may-sua') || 'gpt-5.4';
if (!N) throw new Error('thiếu số vòng');
const TS = join(B2, 'tham-so.json'), BUOC_MAX = 0.25, SO_DOI_MAX = 6;   // mỗi vòng: bước ≤ 25% khoảng, ≤ 6 tham số
// KHOÁ: máy ảnh khớp trên bánh (khop_pc) → bánh là mốc chuẩn, không cho máy sửa đụng (vòng 2 máy chấm đọc bánh "to 58 px" từ nét moay-ơ → máy sửa thu Ø).
const KHOA = new Set(['D_BANH', 'VET', 'TRUC1', 'TRUC2', 'TRUC3']);

const dung = (ten) => {
  execFileSync(BLENDER, ['-b', '-P', join(B2, 'dung.py')], { stdio: 'ignore' });
  execFileSync('python3', [join(V, 'ghep.py'), join(V, ten)], { stdio: 'ignore' });
  return { chong: join(V, `${ten}-chong.png`), cap: join(V, `${ten}-cap.png`) };
};
const anh = (p) => ({ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: readFileSync(p.replace(/\.png$/, '.jpg')).toString('base64') } });   // jpg: png 2 ảnh vượt trần gói của donk (413)
const bang = () => JSON.parse(execFileSync('python3', [join(V, 'chieu.py')]).toString());

const VUNG_MO = { 'toan-xe': 'cả xe', mui: 'mũi + bánh 1', cabin: 'cabin kính + đèn nóc', than: 'thân hông + đuôi', banh: '6 bánh', 'be-phong': 'hai bệ phóng tên lửa' };
const LOI_CHAM = `Bạn là thợ kiểm hình khối 3D. Ảnh 1: tờ thiết kế xe XR-30 (vẽ phối cảnh, để rõ) và vẽ đè lên là các CẠNH của bản dựng KHỐI THÔ cùng máy ảnh: nét XANH LƠ = cạnh khối bên trong, nét XANH ĐẬM dày = đường bao ngoài bản dựng.
Ảnh 2: tờ (trên) và bản dựng (dưới) tách riêng, cùng lưới px (số trên lưới = px của ảnh 1090×572).
Bản dựng là khối thô (chưa có chi tiết, lốp chưa có gai, chưa tấm/bu lông/decal) — KHÔNG chấm chi tiết, chỉ chấm VỊ TRÍ / CỠ / ĐỘ DỐC của các khối lớn so với tờ:
(6 bánh là mốc chuẩn để khớp máy ảnh — đã khớp, KHÔNG chấm bánh.) Các khối: mũi, cabin kính, đai kính (mép dưới kính), nóc cabin, đèn nóc + giá đèn, thân hông nửa trước / nửa sau, gầm, đuôi, hai bệ phóng tên lửa (một gần, một xa phía sau).
Lưu ý: mặt mũi trên tờ vẽ hơi phóng to theo kiểu minh hoạ — lệch nhỏ ở mặt mũi ít quan trọng hơn thân / cabin / bệ phóng.
Vùng cần chấm lần này: ${VUNG_MO[VUNG]}.
Với mỗi chỗ lệch: nói vùng, mô tả, hướng lệch (bản dựng cao/thấp/dài/ngắn/trước/sau hơn tờ) và ƯỚC LỆCH BẰNG PX đọc theo lưới, kèm toạ độ px của nét trên TỜ và nét trên BẢN DỰNG.
TRƯỚC khi kết luận hướng: đọc toạ độ px của nét trên tờ (ảnh 2 trên) và nét tương ứng trên bản dựng (ảnh 2 dưới — trừ 578 px để ra toạ độ cùng hệ), rồi so: y NHỎ hơn = CAO hơn trên ảnh. Hướng phải khớp với hai toạ độ bạn ghi.
Chỉ nêu lệch thật sự thấy được (≥ 6 px). Xếp theo độ nặng. Tối đa 8 chỗ. Cho điểm khớp tổng 0–10.`;
const SCHEMA_CHAM = { type: 'object', required: ['diem_khop', 'loi'], properties: {
  diem_khop: { type: 'number' },
  loi: { type: 'array', items: { type: 'object', required: ['vung', 'mo_ta', 'huong', 'lech_px', 'muc_do'], properties: {
    vung: { type: 'string' }, mo_ta: { type: 'string' }, huong: { type: 'string' }, lech_px: { type: 'number' },
    px_to: { type: 'array', items: { type: 'number' } }, px_dung: { type: 'array', items: { type: 'number' } }, muc_do: { type: 'integer' } } } } } };

const loiSua = (b) => `Bạn chỉnh tham số một mô hình khối thô xe 6 bánh XR-30 cho khớp tờ thiết kế. Bạn KHÔNG thấy ảnh — chỉ có lời của thợ kiểm (đọc ảnh) và bảng số dưới đây.
HỆ TOẠ ĐỘ (m): x 0 ở mũi → ~9 ở đuôi · y + sang phải xe · z lên từ mặt đất. Máy ảnh đứng trước-trái, hơi cao: mũi bên trái ảnh, đuôi bên phải; px y tăng là XUỐNG.
Bảng "px_moi_met": tăng 1 m theo trục đó thì điểm trên ảnh dịch [dx, dy] px — dùng để đổi lệch px của thợ kiểm ra mét (vd bản dựng cao hơn tờ 20 px ở giữa xe → hạ z ~ 20/145,6 ≈ 0,14 m).
Bảng "moc_px": vị trí trên ảnh của các mốc với tham số HIỆN TẠI — đối chiếu với toạ độ px thợ kiểm đọc trên tờ.
Tham số (giá trị hiện tại, khoảng cho phép, nghĩa):
${JSON.stringify(b.tham_so)}
moc_px: ${JSON.stringify(b.moc_px)}
px_moi_met: ${JSON.stringify(b.px_moi_met)}
Hàm: đai kính z = DAI0 + DAI_DOC·x (nửa trước, tới X_SAU) · nóc cabin z = NOC0 + NOC_DOC·x · cabin x CABIN_X0 → CABIN_X1 · thân sau gầm Z0S vai Z1S · bánh tâm z = D_BANH/2.
Bánh (D_BANH, VET, TRUC1–3) là mốc chuẩn máy ảnh — KHÔNG đổi, lỗi về bánh ghi vào bo_qua. Chọn TỐI ĐA ${SO_DOI_MAX} tham số sửa đúng các lỗi nặng nhất; mỗi đổi kèm lỗi nó sửa và phép tính px→m. Không đổi tham số không liên quan lỗi nào. Nếu lời kiểm mâu thuẫn với moc_px (vd mốc đã nằm đúng chỗ tờ), bỏ lỗi đó và ghi vào bo_qua.`;
const SCHEMA_SUA = { type: 'object', required: ['doi', 'bo_qua'], properties: {
  doi: { type: 'array', items: { type: 'object', required: ['k', 'gia_tri', 'ly_do'], properties: { k: { type: 'string' }, gia_tri: { type: 'number' }, ly_do: { type: 'string' } } } },
  bo_qua: { type: 'array', items: { type: 'string' } } } };

const chi = [];
const goi = async (o) => { const r = await goiAi({ chi_donk: true, ...o }); chi.push({ viec: o.viec, model: r.model, usd: r.chi_usd, vao: r.vao, ra: r.ra }); return r.kq; };

const truoc = dung(`v${N}-truoc`);
const cham = await goi({ viec: 'xr30-vong-cham', model: MAY_CHAM, max_tokens: 3000, schema: SCHEMA_CHAM,
  system: LOI_CHAM + (NHAC ? `\nLời người giữa: ${NHAC}` : ''),
  messages: [{ role: 'user', content: [anh(truoc.chong), anh(truoc.cap), { type: 'text', text: 'Chấm theo hướng dẫn, trả JSON.' }] }] });
console.log(`vòng ${N} · điểm khớp ${cham.diem_khop}/10`); for (const l of cham.loi) console.log(`  [${l.muc_do}] ${l.vung}: ${l.mo_ta} — ${l.huong} ~${l.lech_px}px`);

let sua = null, ap = {}, kep = [], diem_sau = null, ket_qua = null;
if (!CHI_CHAM) {
  const b = bang();
  sua = await goi({ viec: 'xr30-vong-sua', model: MAY_SUA, max_tokens: 3000, schema: SCHEMA_SUA,
    system: loiSua(b) + (NHAC ? `\nLời người giữa: ${NHAC}` : ''),
    messages: [{ role: 'user', content: `Lời thợ kiểm (vùng ${VUNG_MO[VUNG]}):\n${JSON.stringify(cham.loi)}\nTrả JSON các tham số cần đổi.` }] });
  const cu = existsSync(TS) ? JSON.parse(readFileSync(TS, 'utf8')) : {};
  for (const d of (sua.doi || []).slice(0, SO_DOI_MAX)) {
    const t = b.tham_so[d.k]; if (!t) { kep.push(`${d.k}: không có tham số này`); continue; }
    if (KHOA.has(d.k)) { kep.push(`${d.k}: khoá (bánh = mốc máy ảnh), bỏ`); continue; }
    const buoc = (t.cao - t.thap) * BUOC_MAX; let g = Math.max(t.thap, Math.min(t.cao, d.gia_tri));
    g = Math.max(t.gia_tri - buoc, Math.min(t.gia_tri + buoc, g));
    if (Math.abs(g - d.gia_tri) > 1e-6) kep.push(`${d.k}: đề xuất ${d.gia_tri} → kẹp ${+g.toFixed(4)}`);
    ap[d.k] = { tu: t.gia_tri, thanh: +g.toFixed(4), ly_do: d.ly_do }; cu[d.k] = +g.toFixed(4);
  }
  writeFileSync(TS, JSON.stringify(cu, null, 1));
  for (const [k, a] of Object.entries(ap)) console.log(`  sửa ${k}: ${a.tu} → ${a.thanh} · ${a.ly_do}`);
  for (const s of sua.bo_qua || []) console.log(`  bỏ qua: ${s}`);
  for (const s of kep) console.log(`  kẹp: ${s}`);
  const sau = dung(`v${N}-sau`);
  // ĐIỂM BẢN SAU: chấm cả xe 2 lần lấy trung bình (một lần nhiễu ±0,5). Giữ bản tốt nhất (tham-so-tot.json); tụt > 0,3 so với tốt nhất → quay về tốt nhất.
  const LOI_DIEM = LOI_CHAM.replace(`Vùng cần chấm lần này: ${VUNG_MO[VUNG]}.`, 'Vùng cần chấm lần này: cả xe.');
  const d = [];
  for (let i = 0; i < 2; i++) d.push((await goi({ viec: 'xr30-vong-diem', model: MAY_CHAM, max_tokens: 3000, schema: SCHEMA_CHAM, system: LOI_DIEM,
    messages: [{ role: 'user', content: [anh(sau.chong), anh(sau.cap), { type: 'text', text: 'Chấm theo hướng dẫn, trả JSON.' }] }] })).diem_khop);
  diem_sau = +(d.reduce((a, b) => a + b, 0) / d.length).toFixed(2);
  const TOT = join(B2, 'tham-so-tot.json'), tot = existsSync(TOT) ? JSON.parse(readFileSync(TOT, 'utf8')) : { diem: -1, tham_so: {} };
  if (diem_sau > tot.diem) { writeFileSync(TOT, JSON.stringify({ diem: diem_sau, vong: N, tham_so: cu }, null, 1)); ket_qua = `TỐT NHẤT MỚI ${diem_sau} (cũ ${tot.diem})`; }
  else if (diem_sau < tot.diem - 0.3) { writeFileSync(TS, JSON.stringify(tot.tham_so, null, 1)); ket_qua = `tụt ${diem_sau} < ${tot.diem} → quay về bản vòng ${tot.vong}`; }
  else ket_qua = `giữ ${diem_sau} (tốt nhất ${tot.diem} vòng ${tot.vong})`;
  console.log(`điểm sau: ${d.join(' / ')} → ${ket_qua}`);
}
const usd = chi.reduce((a, c) => a + (c.usd || 0), 0);
writeFileSync(join(V, `vong-${N}.json`), JSON.stringify({ vong: N, vung: VUNG, nhac: NHAC, may_cham: MAY_CHAM, may_sua: MAY_SUA, cham, sua, da_ap: ap, kep, diem_sau, ket_qua, chi, chi_usd: usd,
  chi_vnd: Math.round(usd * 26500), anh: { truoc, sau: CHI_CHAM ? null : { chong: join(V, `v${N}-sau-chong.png`), cap: join(V, `v${N}-sau-cap.png`) } } }, null, 1));
console.log(`tiền vòng ${N}: $${usd.toFixed(5)} ≈ ${Math.round(usd * 26500)}₫ · nhật ký b2/vong/vong-${N}.json`);
