#!/usr/bin/env node
// CHIA VÙNG → HÀNG ĐỢI DB (30/11/2026, anh: "chia công trình thành các vùng, mặt với các ảnh có sẵn kèm theo từng vùng cụ thể. Cho vào hàng đợi (db)…
//   nếu hết token hay hết quota thì mua thêm lại chạy tiếp ko phải làm lại… mỗi vùng sau khi chia phải nhìn thấy trên castle.on").
// Vùng = một mặt tường ngoài "khối#cạnh" (đúng danh sách MAT của lớp 🧭 Kiểm, danhgia.js — mặt ≥ 2,5 m, không bị khối khác áp) + một mái "khối#mai" mỗi khối.
// Mỗi vùng kèm ẢNH THẤY NÓ, đo ngay trong trang dựng (không đoán): ảnh so có camera đã khớp (khop-camera.mjs) → chiếu đúng khung ảnh; ảnh có GPS mà chưa khớp camera →
//   camera ƯỚC (đứng ở điểm GPS, nhìn tâm lâu đài, ống kính 50°, ghi uoc: true); mỗi mặt lấy 3 điểm mẫu: quay mặt về camera + nằm trong khung + tia không bị mô hình che
//   → phu (phần mẫu thấy) + px (bề rộng mặt trên ảnh). Cộng ảnh nắn thẳng mặt tường từ ảnh 3D Google (<lâu>-mat-anh.json) và mục kiểm kê (<lâu>-kiem-ke.json) của mặt đó.
// Trạng thái đầu: có ảnh thật đã khớp camera → 'cho' (máy chạy được ngay) · chỉ có ảnh ước / ảnh Google → 'chuan_bi' · không ảnh nào → 'thieu_anh'.
// Bước đã xong sẵn lúc chia: khung (khối không nằm trong vùng lệch DOM20 > 1,5 m của ban-do-lech.json và đỉnh đã đo) · bo_cuc (kiểm kê mặt đó khớp, không lỗi).
// Chia lại bao nhiêu lần cũng được: máy chủ (castle-kenh /mp/vung lam=chia) KHÔNG đè tiến độ vùng đã chạy (so_luot > 0) — chỉ cập nhật hình + ảnh.
//   node apps/castle/scripts/chia-vung.mjs [--lau neuschwanstein] [--xem]        (--xem: chỉ in bảng, không ghi DB)
//   [--lech <ban-do-lech.json>]  mặc định apps/castle/du-lieu-goc/bayern/ban-do-lech.json (ban-do-lech.py ghi; thiếu thì bước khung để máy chạy làm)
// tra-repo-ok: chia việc theo dữ liệu riêng của cảnh (danh sách mặt danhgia.js, camera ảnh so), không thư viện nào chứa.
import { readFileSync, existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { GOC, LAU, du, moTrang } from './chung.mjs';
const XEM = process.argv.includes('--xem');
const iL = process.argv.indexOf('--lech'), TEP_LECH = iL > 0 ? process.argv[iL + 1] : [join(GOC, 'du-lieu-goc/bayern/ban-do-lech.json'), '/Users/htuan/may-ky-su/claude-khung-chuan/apps/castle/du-lieu-goc/bayern/ban-do-lech.json'].find(existsSync) || join(GOC, 'du-lieu-goc/bayern/ban-do-lech.json');
const docJ = (f, mac) => (existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : mac);
const MAT_ANH = docJ(du('mat-anh'), {}), KK = docJ(du('kiem-ke'), { mat: [] }), LECH = docJ(TEP_LECH, null);
if (!LECH) console.error(`(không có ${TEP_LECH} — bước "khung" để máy chạy đo, không đánh dấu xong sẵn)`);
const khoiLech = new Map(); for (const v of LECH?.vung || []) if (Math.abs(v.lech_max) > 1.5) for (const k of v.khoi || []) khoiLech.set(k.id, Math.max(khoiLech.get(k.id) || 0, Math.abs(v.lech_max)));

const { pg, dong } = await moTrang();
await pg.waitForFunction(() => window.__ns?.danhGia?.MAT, null, { timeout: 120e3 });
const DO = await pg.evaluate(async () => {
  const N = window.__ns, { MAT, dsK } = N.danhGia; let THREE = null; try { THREE = await import('three'); } catch {}
  const TT = await fetch('./du-lieu/' + (new URLSearchParams(location.search).get('lau') || 'neuschwanstein') + '-cach3-trang-thai.json').then((r) => (r.ok ? r.json() : {})).catch(() => ({}));
  // vật che: lưới thường (không instanced: cây / người) gần lâu đài, đang hiện
  const che = []; if (THREE) N.scene.traverse((o) => { if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || o.material?.transparent) return; for (let p = o; p; p = p.parent) if (!p.visible) return;
    o.geometry.computeBoundingSphere?.(); const c = o.geometry.boundingSphere?.center.clone().applyMatrix4(o.matrixWorld); if (c && Math.hypot(c.x, c.z) < 170) che.push(o); });
  const ray = THREE ? new THREE.Raycaster() : null;
  const camDs = []; N.ANH.forEach((a, i) => { if (a.lat == null) return; const [x0, z0] = N.raCanh(a.lat, a.lng), c = a.camera, cm = N.camera.clone();
    if (c) { cm.position.set(x0 + (c.dx || 0), c.y, z0 + (c.dz || 0)); cm.fov = c.fov; cm.rotation.set(c.pitch, c.yaw, c.roll || 0, 'YXZ'); }
    else { cm.position.set(x0, N.caoDat(x0, z0) + 1.7, z0); cm.fov = 50; cm.lookAt(0, 25, 0); }
    cm.aspect = (a.rong || 4) / (a.cao || 3); cm.updateProjectionMatrix(); cm.updateMatrixWorld(true);
    const lech = /lệch[^0-9]*(\d+(?:[.,]\d+)?)\s*px/.exec(c?.ghi_chu || ''); camDs.push({ i, a, cm, uoc: !c, lech: lech ? +lech[1].replace(',', '.') : null }); });
  const thay = (cm, P, n) => { // P: [[x,y,z]…] mẫu; n: pháp tuyến ngang (mặt) hoặc null (mái)
    let ok = 0; const xs = [];
    for (const [x, y, z] of P) { const dx = x - cm.position.x, dy = y - cm.position.y, dz = z - cm.position.z, d = Math.hypot(dx, dy, dz);
      if (n && dx * n[0] + dz * n[1] > -0.05 * d) continue; // mặt quay lưng
      const v = cm.position.clone().set(x, y, z).project(cm); if (v.z > 1 || Math.abs(v.x) > 1 || Math.abs(v.y) > 1) continue; xs.push(v.x);
      if (ray && che.length) { ray.set(cm.position, cm.position.clone().set(dx / d, dy / d, dz / d)); ray.far = d - 1.2; if (ray.intersectObjects(che, false).length) continue; }
      ok++; }
    return { phu: ok / P.length, px: xs.length > 1 ? (Math.max(...xs) - Math.min(...xs)) / 2 : 0 }; };
  const ra = [];
  for (const m of MAT) { const P = [0.15, 0.5, 0.85].map((t) => [m.a[0] + (m.b[0] - m.a[0]) * t + m.n[0] * 0.3, m.y0 + (m.y1 - m.y0) * (t === 0.5 ? 0.5 : 0.35 + t * 0.3), m.a[1] + (m.b[1] - m.a[1]) * t + m.n[1] * 0.3]);
    const anh = []; for (const c of camDs) { const t = thay(c.cm, P, m.n); if (t.phu > 0) anh.push({ tep: c.a.tep, nguon: c.uoc ? 'anh_uoc' : 'anh_khop', phu: +t.phu.toFixed(2), px: Math.round(t.px * (c.a.rong || 1000)), lech_px: c.lech }); }
    ra.push({ id: m.id, loai: 'mat', khoi: m.k.id, ten: m.k.tags?.name || null, hinh: { a: m.a, b: m.b, n: m.n, y0: +m.y0.toFixed(2), y1: +m.y1.toFixed(2), L: +Math.hypot(m.b[0] - m.a[0], m.b[1] - m.a[1]).toFixed(2) }, anh, tt: TT[m.k.id], kq: m.kq ? { ten: m.kq.ten, khop: m.kq.khop, loi: m.kq.loi || [] } : null }); }
  for (const k of dsK) { const y0 = k._y1 ?? k.yTren; let y1 = k.yTren; if (k._mai?.length) for (let i = 1; i < k._mai.length; i += 3) y1 = Math.max(y1, k._mai[i]);
    const n = k.v.length, cx = k.v.reduce((s, p) => s + p[0], 0) / n, cz = k.v.reduce((s, p) => s + p[1], 0) / n, P = [[cx, y1, cz], ...k.v.slice(0, 4).map(([x, z]) => [cx + (x - cx) * 0.7, y0 + 0.3, cz + (z - cz) * 0.7])];
    const anh = []; for (const c of camDs) { const t = thay(c.cm, P, null); if (t.phu > 0) anh.push({ tep: c.a.tep, nguon: c.uoc ? 'anh_uoc' : 'anh_khop', phu: +t.phu.toFixed(2), px: Math.round(t.px * (c.a.rong || 1000)), lech_px: c.lech }); }
    let dt = 0; for (let i = 0; i < n; i++) { const [ax, az] = k.v[i], [bx, bz] = k.v[(i + 1) % n]; dt += ax * bz - bx * az; }
    ra.push({ id: `${k.id}#mai`, loai: 'mai', khoi: k.id, ten: k.tags?.name || null, hinh: { v: k.v.map(([x, z]) => [+x.toFixed(2), +z.toFixed(2)]), y0: +y0.toFixed(2), y1: +y1.toFixed(2), dien_tich: +Math.abs(dt / 2).toFixed(1) }, anh, tt: TT[k.id] }); }
  return { ra, soAnh: camDs.length, uoc: camDs.filter((c) => c.uoc).length, che: che.length, coThree: !!THREE };
});
await dong();

const BUOC = ['khung', 'bo_cuc', 'chi_tiet'];
const vung = DO.ra.map((v) => {
  const anh = [...v.anh.filter((a) => a.px >= 40).sort((a, b) => (a.nguon === 'anh_khop' ? 0 : 1) - (b.nguon === 'anh_khop' ? 0 : 1) || b.phu * b.px - a.phu * a.px)];
  if (MAT_ANH[v.id]?.tep) anh.push({ tep: MAT_ANH[v.id].tep, nguon: 'google_nan', y0: MAT_ANH[v.id].y0, yTren: MAT_ANH[v.id].yTren });
  for (const m of KK.mat || []) if ((m.nhom || []).some((g) => (g.endsWith('#*') ? v.id.startsWith(g.slice(0, -1)) : g === v.id))) anh.push({ nguon: 'kiem_ke', ten: m.ten, mo_ta: m.anh });
  const that = anh.filter((a) => a.nguon === 'anh_khop' && a.phu >= 0.34).length;
  const xong = {}, luc = new Date().toISOString();
  const tt = typeof v.tt === 'string' ? v.tt : v.tt?.tt;
  if (LECH && !khoiLech.has(v.khoi) && tt !== 'chua_do') xong.khung = { luc, boi: 'chia-vung', ly_do: 'không nằm trong vùng lệch DOM20 > 1,5 m, đỉnh đã đo' };
  const kq = v.kq; if (v.loai === 'mat' && kq && !kq.loi?.length && kq.khop > 0) xong.bo_cuc = { luc, boi: 'chia-vung', ly_do: `kiểm kê "${kq.ten || ''}" khớp ${kq.khop} mục` };
  const buoc = BUOC.find((b) => !xong[b]) || null;
  const trang_thai = !buoc ? 'dat' : !anh.length ? 'thieu_anh' : that ? 'cho' : 'chuan_bi';
  const ghi_chu = trang_thai === 'thieu_anh' ? 'chưa ảnh nào thấy vùng này — thêm ảnh rồi chia lại' : trang_thai === 'chuan_bi' ? 'chỉ có ảnh ước camera / ảnh Google — cần khớp camera ảnh thật (khop-camera.mjs) trước khi máy chạy'
    : khoiLech.has(v.khoi) ? `khối lệch DOM20 tới ${khoiLech.get(v.khoi).toFixed(1)} m` : null;
  const S = v.loai === 'mat' ? v.hinh.L * (v.hinh.y1 - v.hinh.y0) : v.hinh.dien_tich;
  return { id: v.id, loai: v.loai, khoi: v.khoi, ten: v.ten, hinh: v.hinh, anh, trang_thai, buoc, buoc_xong: xong, diem: { dien_tich: +S.toFixed(1), anh_that: that }, ghi_chu, _uu: that * 1000 + S };
});
vung.sort((a, b) => b._uu - a._uu).forEach((v, i) => { v.thu_tu = i + 1; delete v._uu; });

const dem = {}; for (const v of vung) dem[v.trang_thai] = (dem[v.trang_thai] || 0) + 1;
console.log(`■ ${LAU}: ${vung.length} vùng (${vung.filter((v) => v.loai === 'mat').length} mặt + ${vung.filter((v) => v.loai === 'mai').length} mái) · ${DO.soAnh} ảnh có GPS (${DO.uoc} camera ước) · che ${DO.che} lưới${DO.coThree ? '' : ' (KHÔNG có three → không kiểm che)'}`);
console.log('  trạng thái:', Object.entries(dem).map(([t, n]) => `${t} ${n}`).join(' · '));
{ const db = {}; for (const v of vung) db[v.buoc || 'xong'] = (db[v.buoc || 'xong'] || 0) + 1; console.log('  bước kế:', Object.entries(db).map(([t, n]) => `${t} ${n}`).join(' · ')); }
for (const v of vung.slice(0, 15)) console.log(`  ${String(v.thu_tu).padStart(3)} ${v.id.padEnd(22)} ${v.trang_thai.padEnd(9)} bước ${String(v.buoc).padEnd(8)} ${v.diem.anh_that} ảnh khớp · ${v.anh.length} nguồn · ${v.diem.dien_tich} m²  ${v.ten || ''}`);
if (XEM) process.exit(0);
const r = spawnSync('ssh', ['root@167.233.241.16', "curl -s -X POST -H 'Content-Type: application/json' --data-binary @- http://127.0.0.1:3891/mp/vung"], { input: JSON.stringify({ lam: 'chia', lau: LAU, vung }), encoding: 'utf8', maxBuffer: 64e6 });
let kq = null; try { kq = JSON.parse(r.stdout); } catch {}
if (!kq?.ok) { console.error('✗ ghi DB hỏng:', r.stdout || r.stderr); process.exit(1); }
console.log(`✓ đã ghi ${kq.ghi} vùng vào castle.vung${kq.ngoai_lan_chia ? ` · ${kq.ngoai_lan_chia} vùng cũ không còn trong lần chia này (giữ nguyên, không xoá)` : ''} — xem: castle.on.tc/neuschwanstein.html › 🧭 Kiểm › Hàng đợi vùng`);
