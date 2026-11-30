// LỚP 🧭 KIỂM — ĐÁNH GIÁ TỪ TỔNG THỂ XUỐNG CHI TIẾT (anh 16/11/2026: "tạo khung từ tổng thể rồi drilldown về các chi tiết… để ai cũng biết đang làm đúng / sai ở đâu").
// Ba tầng, mỗi tầng tô màu theo KẾT QUẢ MÁY (không phải ý con):
//   1) KHỐI   — khung mô hình (màu theo trạng thái độ cao) + KHUNG THẬT nét lam: đỉnh đo trên bản đồ độ cao ảnh 3D (khoi-tu-dsm.mjs). Hai đường lệch nhau = sai cao thấp, đọc số m.
//   2) MẶT    — mỗi mặt tường ngoài: xanh = kiểm kê khớp ảnh · đỏ = kiểm kê ra lỗi · vàng = có số đo từ ảnh, chưa kiểm kê · cam = dựng theo luật chung, chưa đo (kiem-ke.mjs → <lâu>-kiem-ke-kq.json)
//   3) CHI TIẾT — từng ô cửa (khung đúng ô) + cửa mái / răng cưa / huy hiệu… (hộp nhỏ): xanh = vị trí đo từ ảnh · cam = luật chung · đỏ = loại bị kiểm kê báo sai trên mặt đó
// Bấm một chỗ trên lâu đài (khi lớp đang bật) → bảng: khối nào, đỉnh mô hình / đỉnh thật / lệch, mặt nào, kiểm kê nói gì, chi tiết trên mặt.
// Lớp ẢNH THẬT 3D bật thì khung vẫn vẽ trên ảnh thật → thấy ngay khung mô hình lệch ảnh ở đâu (đó chính là chỗ sai cần sửa).
// tra-repo-ok: lớp phủ đường kẻ three.js nhỏ của cảnh, dữ liệu từ các công cụ đo trong repo.
// TẦNG 4 — HÀNG ĐỢI VÙNG (30/11/2026): mỗi mặt tường "khối#cạnh" + mỗi mái "khối#mai" là một vùng trong bảng castle.vung (scripts/chia-vung.mjs chia, kèm ảnh thấy vùng đó;
//   scripts/chay-vung.mjs cho AI ngoài làm từng vùng, từng bước). Lớp này đọc /mp/vung mỗi 10 s và tô MÀU THEO TRẠNG THÁI: xám đậm thiếu ảnh · trắng chưa làm · lam đang chuẩn bị ·
//   vàng chờ máy · tím đang chạy · cam tạm dừng (hết quota — mua thêm rồi chạy tiếp, không làm lại) · xanh đạt · đỏ cần người.
import { moSlide } from './slideanh.js';
// TẦNG 5 — ẢNH THẬT CỦA MẶT (30/11/2026): bảng bấm mặt liệt kê mọi ảnh thấy mặt đó (cột anh của các vùng castle.vung: mặt, các dải, mái khối), dải ảnh nhỏ → bấm mở slide (slideanh.js).
export function ganDanhGia({ THREE, scene, camera, dom, nut, dsKhoi, CUA, KIEM_KE, CUA_SO, TT, KQ, trongDa, datThat, diemTaiAnh, lau = 'neuschwanstein' }) {
  const MAU = { doi: '#ffd400', do_tay: '#3ee07a', khop: '#ffffff', chua_do: '#ff4a3a', ngoai: '#888888', that: '#39b6ff', mat_khop: '#3ee07a', mat_sai: '#ff3b30', mat_so: '#ffd400', mat_luat: '#ff9a2e', ct_do: '#3ee07a', ct_luat: '#ff9a2e', ct_sai: '#ff3b30' };
  const TEN = { doi: 'cách 3 đổi theo bản đồ', do_tay: 'đã đo tay bằng tia', khop: 'đo khớp sẵn', chua_do: 'chưa đo được', ngoai: 'ngoài lâu đài' };
  const goc = new THREE.Group(); goc.visible = false; scene.add(goc);
  const tang = { khoi: new THREE.Group(), mat: new THREE.Group(), ct: new THREE.Group(), hd: new THREE.Group(), chon: new THREE.Group() }; for (const g of Object.values(tang)) goc.add(g);
  const tt = (id) => (typeof TT[id] === 'string' ? { tt: TT[id] } : TT[id] || null);
  const gan = (k) => Math.hypot(...k.v.reduce((s, p) => [s[0] + p[0] / k.v.length, s[1] + p[1] / k.v.length], [0, 0])) < 110;
  const dsK = dsKhoi.filter((k) => k.yTren != null && !(k.vo && k.coPart) && gan(k));
  const net = (pos, mau, sau = true, mo = 0.9) => { if (!pos.length) return null; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    const l = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: mau, depthTest: sau, transparent: true, opacity: mo })); l.renderOrder = 998; return l; };
  const chuNhat = (arr, A, B, C, D) => arr.push(...A, ...B, ...B, ...C, ...C, ...D, ...D, ...A);
  const day = (k) => Math.max(k.yDuoi ?? k.day, Math.min(...k.v.map(([x, z]) => datThat(x, z))) - 0.3);
  // ---- tầng 1: KHỐI (khung mô hình + khung thật)
  const posK = {}, posThat = [];
  // Khung khối = ĐÚNG hình đã dựng: thân tới chân mái (_y1) + mép mái lấy từ tam giác mái thật (k._mai). Trước 22/11/2026 vẽ hộp thẳng từ chân lên MŨI chóp →
  // tháp tròn mái nón trông như ống cao vượt cả tháp, lệch hẳn ảnh thật (anh chụp "Lệch thế này ?"). Đỉnh thật (xanh) của khối mái nhọn = dấu cộng ở mũi, không vòng nổi.
  const mepMai = (m) => { const D = new Map(), k3 = (i) => `${Math.round(m[i] * 50)},${Math.round(m[i + 1] * 50)},${Math.round(m[i + 2] * 50)}`, ra = [];
    for (let i = 0; i < m.length; i += 9) { const u = [m[i + 3] - m[i], m[i + 4] - m[i + 1], m[i + 5] - m[i + 2]], w = [m[i + 6] - m[i], m[i + 7] - m[i + 1], m[i + 8] - m[i + 2]];
      const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], L = Math.hypot(...n) || 1;
      for (const [a, b] of [[i, i + 3], [i + 3, i + 6], [i + 6, i]]) { const ka = k3(a), kb = k3(b), key = ka < kb ? ka + '|' + kb : kb + '|' + ka; let e = D.get(key); if (!e) D.set(key, (e = { p: [m[a], m[a + 1], m[a + 2], m[b], m[b + 1], m[b + 2]], n: [] })); e.n.push(n.map((x) => x / L)); } }
    for (const e of D.values()) if (e.n.length !== 2 || e.n[0][0] * e.n[1][0] + e.n[0][1] * e.n[1][1] + e.n[0][2] * e.n[1][2] < 0.985) ra.push(...e.p); // cạnh viền hoặc gãy > 10°
    return ra; };
  for (const k of dsK) { const t = tt(k.id)?.tt || 'khop', p = (posK[t] ??= []), y0 = day(k), mai = k._mai?.length ? k._mai : null, y1 = mai ? (k._y1 ?? k.yTren) : k.yTren;
    for (let i = 0; i < k.v.length; i++) { const [ax, az] = k.v[i], [bx, bz] = k.v[(i + 1) % k.v.length]; p.push(ax, y1, az, bx, y1, bz, ax, y0, az, bx, y0, bz, ax, y0, az, ax, y1, az); }
    if (mai) p.push(...mepMai(mai));
    const d = tt(k.id); if (d?.dinh == null || d.chong) continue;
    let mui = null; if (mai) for (let i = 1; i < mai.length; i += 3) if (!mui || mai[i] > mui[1]) mui = [mai[i - 1], mai[i], mai[i + 1]];
    if (mui && mui[1] - y1 > 1.5) { const r = 1.2; posThat.push(mui[0] - r, d.dinh, mui[2], mui[0] + r, d.dinh, mui[2], mui[0], d.dinh, mui[2] - r, mui[0], d.dinh, mui[2] + r, mui[0], mui[1], mui[2], mui[0], d.dinh, mui[2]); } // dấu cộng ở đỉnh thật + vạch nối mũi mô hình
    else for (let i = 0; i < k.v.length; i++) { const [ax, az] = k.v[i], [bx, bz] = k.v[(i + 1) % k.v.length]; posThat.push(ax, d.dinh, az, bx, d.dinh, bz); } }
  for (const [t, p] of Object.entries(posK)) { const l = net(p, MAU[t]); if (l) tang.khoi.add(l); }
  { const l = net(posThat, MAU.that, true, 1); if (l) tang.khoi.add(l); }
  // ---- tầng 2: MẶT tường ngoài
  const MAT = [];
  for (const k of dsK) for (let i = 0; i < k.v.length; i++) {
    const [ax, az] = k.v[i], [bx, bz] = k.v[(i + 1) % k.v.length], L = Math.hypot(bx - ax, bz - az); if (L < 2.5) continue;
    const nx = (bz - az) / L, nz = -(bx - ax) / L, mx = (ax + bx) / 2, mz = (az + bz) / 2, y1 = k._y1 ?? k.yTren, y0 = Math.max(k.yDuoi ?? k.day, Math.min(datThat(ax, az), datThat(bx, bz)) - 0.3);
    if (dsKhoi.some((q) => q !== k && !(q.vo && q.coPart) && (q.yTren ?? 0) > (y0 + y1) / 2 && (q.yDuoi ?? -1e9) < (y0 + y1) / 2 && trongDa(mx + nx * 1.0, mz + nz * 1.0, q.v))) continue;
    const id = `${k.id}#${i}`, kq = KQ?.[id] || KQ?.[`${k.id}#*`], so = CUA_SO?.[id];
    const loai = kq ? (kq.loi?.length ? 'mat_sai' : 'mat_khop') : so && (so.hang?.length || so.khung || so.hang_khung) ? 'mat_so' : 'mat_luat';
    MAT.push({ id, k, i, a: [ax, az], b: [bx, bz], n: [nx, nz], y0, y1, loai, kq, so }); }
  const posM = {};
  for (const m of MAT) { const o = 0.18, A = [m.a[0] + m.n[0] * o, m.a[1] + m.n[1] * o], B = [m.b[0] + m.n[0] * o, m.b[1] + m.n[1] * o];
    chuNhat(posM[m.loai] ??= [], [A[0], m.y0, A[1]], [B[0], m.y0, B[1]], [B[0], m.y1, B[1]], [A[0], m.y1, A[1]]); }
  for (const [t, p] of Object.entries(posM)) { const l = net(p, MAU[t]); if (l) tang.mat.add(l); }
  // ---- tầng 3: CHI TIẾT (dựng lần đầu bật — CUA có phần nạp nền)
  let daCT = false; const demCT = { do: 0, luat: 0, sai: 0 };
  function dungCT() {
    daCT = true; for (const c of [...tang.ct.children]) tang.ct.remove(c); demCT.do = demCT.luat = demCT.sai = 0; const p = { ct_do: [], ct_luat: [], ct_sai: [] };
    const saiTai = (mat, loai) => (KQ?.[mat]?.loai_sai || []).includes(loai);
    for (const c of CUA) { const loai = saiTai(c.mat, 'cua_so') ? 'ct_sai' : c.mat && CUA_SO?.[c.mat]?.hang?.length ? 'ct_do' : 'ct_luat', ux = -c.nz, uz = c.nx, o = 0.2, x = c.x + c.nx * o, z = c.z + c.nz * o;
      chuNhat(p[loai], [x - ux * c.nua, c.y, z - uz * c.nua], [x + ux * c.nua, c.y, z + uz * c.nua], [x + ux * c.nua, c.y + c.cao, z + uz * c.nua], [x - ux * c.nua, c.y + c.cao, z - uz * c.nua]); demCT[loai.slice(3)]++; }
    for (const e of KIEM_KE) { if (e.loai === 'cua_so' || e.x == null) continue; const loai = saiTai(e.mat, e.loai) ? 'ct_sai' : 'ct_do', r = { rang_cua: 0.45, vom_nho: 0.3, neo: 0.4, o_vuong: 0.4, o_tron: 0.35, da_goc: 0.35, go_ngang: 0.25 }[e.loai] ?? 0.9;
      chuNhat(p[loai], [e.x - r, e.y - r, e.z], [e.x + r, e.y - r, e.z], [e.x + r, e.y + r, e.z], [e.x - r, e.y + r, e.z]); chuNhat(p[loai], [e.x, e.y - r, e.z - r], [e.x, e.y - r, e.z + r], [e.x, e.y + r, e.z + r], [e.x, e.y + r, e.z - r]); demCT[loai.slice(3)]++; }
    for (const [t, q] of Object.entries(p)) { const l = net(q, MAU[t]); if (l) tang.ct.add(l); }
  }
  // ---- tầng 4: HÀNG ĐỢI VÙNG (đọc castle.vung qua /mp/vung)
  const HD = { thieu_anh: ['#555555', 'thiếu ảnh'], chua: ['#cccccc', 'chưa làm'], chuan_bi: ['#3a7bff', 'đang chuẩn bị'], cho: ['#ffd400', 'chờ máy'], dang: ['#b36bff', 'đang chạy'],
    tam_dung: ['#ff9a2e', 'tạm dừng (hết quota)'], dat: ['#3ee07a', 'đạt'], can_nguoi: ['#ff3b30', 'cần người'] };
  const VUNG = new Map(); let hdLoi = null, hdLuc = 0, hdHen = null;
  // TRỰC TIẾP (anh 30/11/2026 "nhìn được thời gian thực vùng đang sửa và tiến độ"): chay-vung gửi từng dòng qua /mp/vung lam:'tien' → vùng 'dang' có v.tien
  //   { bat_dau, tom: { buoc, goi, diem0, vong, diem_vong, diem }, dong: [{luc, s}] }. Vùng đang chạy nhấp nháy + nhãn nổi ngay trên vùng; có vùng đang chạy thì đọc lại mỗi 3 s.
  const BUOC_TEN = { danh_gia: 'chấm điểm', kiem_ke: 'kiểm kê', dinh_vi: 'định vị chi tiết', do_cua: 'đo cửa', dem_o: 'đếm ô', sua: 'donk sửa', so_cap: 'so cặp cũ/mới' };
  const escH = (x) => String(x ?? '').replace(/[<>&]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' })[c]);
  const giayChay = (ms) => { const g = Math.max(0, Math.round(ms / 1000)); return g < 60 ? `${g}s` : `${Math.floor(g / 60)}m${String(g % 60).padStart(2, '0')}s`; };
  const diemTxt = (m) => (m.diem0 != null ? `điểm gốc <b>${m.diem0}</b>${m.vong ? ` → vòng ${m.vong}: <b>${m.diem_vong}</b>` : ''}${m.diem != null && m.diem !== m.diem0 ? ` · giữ <b>${m.diem}</b>` : ''}` : '');
  const DANG = []; let matDang = null, rafChay = false;
  const lopNhan = document.createElement('div'); lopNhan.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:5;overflow:hidden'; document.body.append(lopNhan);
  function noiNhan(v) { const t = v.tien, m = t?.tom || {}, cuoi = (t?.dong || []).slice(-2);
    return `<div style="font-weight:600">▶ ${escH(v.id)}</div>` +
      (t ? `<div>${m.buoc ? `đang: <b>${escH(BUOC_TEN[m.buoc] || m.buoc)}</b> · ` : ''}${m.goi || 0} lượt gọi AI · chạy ${giayChay(Date.now() - t.bat_dau)}</div>` + (diemTxt(m) ? `<div>${diemTxt(m)}</div>` : '') +
        cuoi.map((d) => `<div style="opacity:.75;font-size:11px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${escH(d.s)}</div>`).join('')
        : `<div style="opacity:.75">đang chạy — chưa nhận tiến độ</div>`); }
  const _v = new THREE.Vector3();
  function chayNhan() { if (!goc.visible || !hien.hd || !DANG.length) { rafChay = false; lopNhan.style.display = 'none'; return; }
    lopNhan.style.display = 'block'; const r = dom.getBoundingClientRect(); if (matDang) matDang.opacity = 0.35 + 0.5 * (0.5 + 0.5 * Math.sin(performance.now() / 250));
    for (const x of DANG) { _v.set(x.tam[0], x.tam[1], x.tam[2]).project(camera); const an = _v.z > 1 || Math.abs(_v.x) > 1.05 || Math.abs(_v.y) > 1.05;
      x.el.style.display = an ? 'none' : 'block'; if (!an) x.el.style.transform = `translate(${r.left + (_v.x + 1) / 2 * r.width}px,${r.top + (1 - _v.y) / 2 * r.height}px) translate(-50%,-115%)`; }
    requestAnimationFrame(chayNhan); }
  const batNhan = () => { if (!rafChay && DANG.length) { rafChay = true; requestAnimationFrame(chayNhan); } };
  function dungNhan() { DANG.length = 0; lopNhan.replaceChildren();
    for (const v of VUNG.values()) { if (v.trang_thai !== 'dang') continue; const h = v.hinh || {}; let tam = null;
      if (h.a && h.b) { const y0 = v.loai === 'dai' ? h.d0 : h.y0, y1 = v.loai === 'dai' ? h.d1 : h.y1; tam = [(h.a[0] + h.b[0]) / 2 + (h.n?.[0] || 0) * 0.5, (y0 + y1) / 2, (h.a[1] + h.b[1]) / 2 + (h.n?.[1] || 0) * 0.5]; }
      else if (h.v?.length) tam = [h.v.reduce((s, p) => s + p[0], 0) / h.v.length, (h.y1 ?? h.y0) + 1, h.v.reduce((s, p) => s + p[1], 0) / h.v.length];
      if (!tam || tam.some((x) => !Number.isFinite(x))) continue; const el = document.createElement('div');
      el.style.cssText = 'position:absolute;left:0;top:0;max-width:340px;padding:6px 9px;border-radius:8px;background:rgba(30,10,50,.9);border:2px solid #b36bff;color:#fff;font:12px/1.4 system-ui;box-shadow:0 2px 10px rgba(0,0,0,.45)';
      el.innerHTML = noiNhan(v); lopNhan.append(el); DANG.push({ v, tam, el }); }
    batNhan(); }
  function veHd() {
    for (const c of [...tang.hd.children]) { tang.hd.remove(c); c.geometry?.dispose(); c.material?.dispose?.(); } matDang = null;
    const vien = {}, mat = {}, coDai = new Set([...VUNG.values()].map((v) => v.hinh?.cha).filter(Boolean)); // mặt đã chia dải (chia-dai.mjs) → chỉ vẽ các dải, không phủ cả mặt
    for (const v of VUNG.values()) { const h = v.hinh || {}, L = (vien[v.trang_thai] ??= []), F = (mat[v.trang_thai] ??= []);
      if ((v.loai === 'mat' || v.loai === 'dai') && h.a && h.b && h.n && !coDai.has(v.id)) { const o = 0.25, A = [h.a[0] + h.n[0] * o, h.a[1] + h.n[1] * o], B = [h.b[0] + h.n[0] * o, h.b[1] + h.n[1] * o];
        const ya = v.loai === 'dai' ? h.d0 : h.y0, yb = v.loai === 'dai' ? h.d1 : h.y1, P = [[A[0], ya, A[1]], [B[0], ya, B[1]], [B[0], yb, B[1]], [A[0], yb, A[1]]]; chuNhat(L, ...P); F.push(...P[0], ...P[1], ...P[2], ...P[0], ...P[2], ...P[3]); }
      else if (v.loai === 'mai' && h.v?.length >= 3) { const y = h.y0 + 0.3, n = h.v.length;
        for (let i = 0; i < n; i++) { const a = h.v[i], b = h.v[(i + 1) % n]; L.push(a[0], y, a[1], b[0], y, b[1]); }
        if (h.y1 > y + 0.5) { const cx = h.v.reduce((s, p) => s + p[0], 0) / n, cz = h.v.reduce((s, p) => s + p[1], 0) / n; L.push(cx, y, cz, cx, h.y1, cz); }
        try { for (const [i, j, k] of THREE.ShapeUtils.triangulateShape(h.v.map(([x, z]) => new THREE.Vector2(x, z)), [])) F.push(h.v[i][0], y, h.v[i][1], h.v[j][0], y, h.v[j][1], h.v[k][0], y, h.v[k][1]); } catch {} } }
    for (const [t, p] of Object.entries(vien)) { const l = net(p, HD[t]?.[0] || '#fff', true, 1); if (l) tang.hd.add(l); }
    for (const [t, p] of Object.entries(mat)) { if (!p.length) continue; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
      const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: HD[t]?.[0] || '#fff', transparent: true, opacity: t === 'dang' ? 0.75 : 0.55, side: THREE.DoubleSide, depthWrite: false })); m.renderOrder = 997; tang.hd.add(m); if (t === 'dang') matDang = m.material; }
    dungNhan();
  }
  async function napHd() {
    clearTimeout(hdHen); if (!goc.visible || !hien.hd) return;
    try { const r = await fetch(`/mp/vung?lau=${encodeURIComponent(lau)}`, { cache: 'no-store', credentials: 'same-origin' }); if (!r.ok) throw new Error('HTTP ' + r.status);
      const j = await r.json(); VUNG.clear(); for (const v of j.vung || []) VUNG.set(v.id, v); hdLoi = null; hdLuc = Date.now(); veHd(); }
    catch (e) { hdLoi = e.message; }
    veBang(); hdHen = setTimeout(napHd, [...VUNG.values()].some((v) => v.trang_thai === 'dang') ? 3000 : 10000);
  }
  // ---- bảng điều khiển + bảng chọn
  const bang = document.createElement('div');
  bang.style.cssText = 'position:fixed;top:12px;left:50%;transform:translateX(-50%);z-index:6;display:none;padding:8px 12px;border-radius:10px;background:var(--o);border:1px solid #39b6ff;color:var(--chu);font:13px system-ui;max-width:calc(100vw - 32px);text-align:center';
  const chon = document.createElement('div');
  chon.style.cssText = 'position:fixed;left:16px;top:70px;z-index:6;display:none;width:min(360px,calc(100vw - 32px));max-height:60vh;overflow:auto;padding:10px 12px;border-radius:10px;background:var(--o);border:1px solid var(--vien);color:var(--chu);font:13px system-ui';
  document.body.append(bang, chon);
  const hien = { khoi: true, mat: true, ct: false, hd: false };
  const sw = (k, ten) => `<label style="margin:0 6px;cursor:pointer"><input type="checkbox" data-t="${k}" ${hien[k] ? 'checked' : ''}> ${ten}</label>`;
  const dem = (o) => Object.entries(o).filter(([, n]) => n).map(([t, n]) => `<span style="color:${MAU[t]}">■</span> ${n}`).join(' ');
  const demK = {}; for (const k of dsK) { const t = tt(k.id)?.tt || 'khop'; demK[t] = (demK[t] || 0) + 1; }
  const demM = {}; for (const m of MAT) demM[m.loai] = (demM[m.loai] || 0) + 1;
  function veBang() {
    bang.innerHTML = `<b>🧭 Kiểm từ tổng thể → chi tiết</b> — bấm vào lâu đài để xem chỗ đó đúng / sai gì<br>` + sw('khoi', 'Khối') + sw('mat', 'Mặt tường') + sw('ct', 'Chi tiết') + sw('hd', 'Hàng đợi vùng') +
      `<div style="font-size:12px;margin-top:4px;color:var(--mo)">Khối: ${dem(demK)} · <span style="color:${MAU.that}">━</span> đỉnh thật (ảnh 3D)` +
      ` &nbsp;|&nbsp; Mặt: <span style="color:${MAU.mat_khop}">■</span> khớp ảnh ${demM.mat_khop || 0} · <span style="color:${MAU.mat_sai}">■</span> sai ${demM.mat_sai || 0} · <span style="color:${MAU.mat_so}">■</span> có số đo, chưa kiểm ${demM.mat_so || 0} · <span style="color:${MAU.mat_luat}">■</span> chưa đo ${demM.mat_luat || 0}` +
      (daCT ? ` &nbsp;|&nbsp; Chi tiết: <span style="color:${MAU.ct_do}">■</span> đo từ ảnh ${demCT.do} · <span style="color:${MAU.ct_luat}">■</span> luật chung ${demCT.luat} · <span style="color:${MAU.ct_sai}">■</span> sai ${demCT.sai}` : '') + '</div>' +
      (hien.hd ? `<div style="font-size:12px;margin-top:4px">${hdLoi ? `<span style="color:${MAU.mat_sai}">Hàng đợi: chưa nối được (${hdLoi})</span>` : !hdLuc ? 'Hàng đợi: đang tải…'
        : !VUNG.size ? 'Hàng đợi: chưa chia vùng nào (chạy scripts/chia-vung.mjs)' : (() => { const d = {}; let chi = 0; for (const v of VUNG.values()) { d[v.trang_thai] = (d[v.trang_thai] || 0) + 1; chi += +v.chi_usd || 0; }
          return `Hàng đợi ${VUNG.size} vùng: ` + Object.keys(HD).filter((t) => d[t]).map((t) => `<span style="color:${HD[t][0]}">■</span> ${HD[t][1]} ${d[t]}`).join(' · ') + ` · đã chi $${chi.toFixed(3)}` + tienDo(); })()}</div>` : '');
    bang.querySelectorAll('input[data-t]').forEach((c) => { c.onchange = () => { hien[c.dataset.t] = c.checked; if (c.dataset.t === 'ct' && c.checked && !daCT) dungCT();
      if (c.dataset.t === 'hd') { if (c.checked) { hien.mat = false; hien.khoi = false; napHd(); } else clearTimeout(hdHen); } apHien(); veBang(); }; });
  }
  // tiến độ trên bảng đầu: dòng "đang chạy" (bước + điểm + giây) + mỗi mặt đã chia dải một hàng ô (dải dưới → trên, màu theo trạng thái, ô viền trắng = đang chạy)
  function tienDo() { const cha = new Map(); for (const v of VUNG.values()) if (v.loai === 'dai' && v.hinh?.cha) { if (!cha.has(v.hinh.cha)) cha.set(v.hinh.cha, []); cha.get(v.hinh.cha).push(v); }
    const dang = [...VUNG.values()].filter((v) => v.trang_thai === 'dang').map((v) => { const m = v.tien?.tom || {};
      return `<div style="margin-top:4px;color:#d9b8ff">▶ đang chạy <b>${escH(v.id)}</b>${m.buoc ? ` — ${escH(BUOC_TEN[m.buoc] || m.buoc)}` : ''}${diemTxt(m) ? ` · ${diemTxt(m)}` : ''}${v.tien ? ` · ${m.goi || 0} lượt AI · ${giayChay(Date.now() - v.tien.bat_dau)}` : ''}</div>`; });
    const hang = [...cha].map(([mat, ds]) => { ds.sort((a, b) => (a.hinh.d0 ?? 0) - (b.hinh.d0 ?? 0)); const dat = ds.filter((v) => v.trang_thai === 'dat').length, lam = ds.filter((v) => v.so_luot > 0).length;
      return `<div style="display:flex;gap:6px;align-items:center;justify-content:center;flex-wrap:wrap;margin-top:3px"><span>${escH(mat)}</span><span style="display:inline-flex;gap:2px">` +
        ds.map((v, i) => `<span title="dải ${i + 1}: ${escH(v.id)} · ${escH(HD[v.trang_thai]?.[1] || v.trang_thai)} · ${v.so_luot || 0} lượt AI" style="width:16px;height:12px;border-radius:2px;background:${HD[v.trang_thai]?.[0] || '#fff'};${v.trang_thai === 'dang' ? 'outline:2px solid #fff;' : v.so_luot ? '' : 'opacity:.4;'}"></span>`).join('') +
        `</span><span style="color:var(--mo)">${lam}/${ds.length} dải đã chạy · ${dat} đạt</span></div>`; });
    return dang.join('') + hang.join(''); }
  const apHien = () => { tang.khoi.visible = hien.khoi; tang.mat.visible = hien.mat; tang.ct.visible = hien.ct; tang.hd.visible = hien.hd; };
  function batTat(b) { goc.visible = b; bang.style.display = b ? 'block' : 'none'; if (!b) chon.style.display = 'none'; nut?.classList.toggle('chinh', b); if (b) { veBang(); apHien(); if (hien.hd) napHd(); } else clearTimeout(hdHen); try { localStorage.setItem('ns-kiem', b ? '1' : '0'); } catch {} }
  // bấm chọn: nhấp (không kéo) lên khung vẽ khi lớp đang bật
  let xuong = null;
  dom.addEventListener('pointerdown', (e) => { xuong = goc.visible ? [e.clientX, e.clientY] : null; });
  dom.addEventListener('pointerup', (e) => {
    if (!xuong || Math.hypot(e.clientX - xuong[0], e.clientY - xuong[1]) > 4) return; const r = dom.getBoundingClientRect(), t = diemTaiAnh((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height); if (!t?.mat) return;
    // trúng VỎ nhà có khối con (Torbau…): đổi sang khối con chứa độ cao điểm trúng, cạnh gần nhất — đánh giá theo khối con (vỏ không có trạng thái)
    const v0 = dsKhoi.find((q) => q.id === t.mat.split('#')[0]);
    if (v0?.vo && v0.coPart && t.diem) { const [x, y, z] = t.diem; let tot = null;
      for (const q of dsKhoi) { if (!q.la || q.yTren == null || y < (q.yDuoi ?? -1e9) - 1 || y > q.yTren + 1) continue;
        q.v.forEach((p, i) => { const r = q.v[(i + 1) % q.v.length], dx = r[0] - p[0], dz = r[1] - p[1], s = Math.max(0, Math.min(1, ((x - p[0]) * dx + (z - p[1]) * dz) / (dx * dx + dz * dz || 1))), dd = Math.hypot(x - p[0] - dx * s, z - p[1] - dz * s); if (!tot || dd < tot.dd) tot = { mat: `${q.id}#${i}`, dd }; }); }
      if (tot && tot.dd < 2) t.mat = tot.mat; }
    const [kid] = t.mat.split('#'), k = dsKhoi.find((q) => q.id === kid), d = tt(kid), m = MAT.find((q) => q.id === t.mat), kq = m?.kq || KQ?.[t.mat];
    const ctTren = KIEM_KE.filter((x) => x.mat === t.mat).reduce((o, x) => ((o[x.loai] = (o[x.loai] || 0) + 1), o), {});
    for (const c of [...tang.chon.children]) tang.chon.remove(c);
    if (m) { const p = [], o = 0.3, A = [m.a[0] + m.n[0] * o, m.a[1] + m.n[1] * o], B = [m.b[0] + m.n[0] * o, m.b[1] + m.n[1] * o]; for (const dd of [0, 0.15, 0.3]) chuNhat(p, [A[0], m.y0 - dd, A[1]], [B[0], m.y0 - dd, B[1]], [B[0], m.y1 + dd, B[1]], [A[0], m.y1 + dd, A[1]]); const l = net(p, '#ff00ff', false, 1); if (l) tang.chon.add(l); }
    const lech = d?.dinh != null && !d.chong ? +(k.yTren - d.dinh).toFixed(1) : null;
    chon.innerHTML = `<div style="display:flex;justify-content:space-between"><b>${k?.tags?.name || kid}</b><button style="background:none;border:none;color:var(--mo);cursor:pointer">✕</button></div>` +
      `<div><b>1 · Khối</b> ${kid} — <span style="color:${MAU[d?.tt] || '#fff'}">${TEN[d?.tt] || 'chưa có trạng thái'}</span><br>đỉnh mô hình ${k?.yTren?.toFixed(1)} m · ${d?.dinh != null ? (d.chong ? `đỉnh thật đo lẫn khối chồng trên (${d.dinh} m)` : `đỉnh thật ${d.dinh} m → <b style="color:${Math.abs(lech) > 1.5 ? MAU.mat_sai : MAU.mat_khop}">${lech > 0 ? 'cao hơn' : 'thấp hơn'} ${Math.abs(lech)} m</b>`) : 'chưa đo được đỉnh thật'}</div>` +
      `<div style="margin-top:6px"><b>2 · Mặt tường</b> ${t.mat} — ${m ? `<span style="color:${MAU[m.loai]}">${{ mat_khop: 'kiểm kê khớp ảnh', mat_sai: 'kiểm kê ra lỗi', mat_so: 'có số đo từ ảnh, chưa kiểm kê', mat_luat: 'dựng theo luật chung, CHƯA ĐO' }[m.loai]}</span>` : 'mặt khuất / trong nhà'}` +
      (kq ? `<br>${kq.ten ? `kiểm kê "${kq.ten}"` : ''}${kq.anh ? ` · ảnh: ${kq.anh}` : ''} · ${kq.khop} mục khớp${kq.loi?.length ? `<br><span style="color:${MAU.mat_sai}">✗ ${kq.loi.join('<br>✗ ')}</span>` : ''}` : '') + '</div>' +
      `<div style="margin-top:6px"><b>3 · Chi tiết trên mặt</b> ${Object.entries(ctTren).map(([a, n]) => `${a} ${n}`).join(' · ') || 'chưa có chi tiết ghi sổ'}</div>` + oHd(VUNG.get(t.mat), VUNG.get(`${kid}#mai`)) + `<div style="margin-top:6px" class="dg-anh"><b>5 · Ảnh thật của mặt</b> đang tải…</div>`;
    chon.style.display = 'block'; veAnhMat(t.mat, kid, k?.tags?.name || kid); chon.querySelector('button').onclick = () => { chon.style.display = 'none'; for (const c of [...tang.chon.children]) tang.chon.remove(c); };
  });
  // ---- tầng 5: ảnh thật của mặt — gom cột anh của mọi vùng thuộc mặt (mặt, dải "<mặt>/dN", mái khối), trùng tệp thì gộp; ảnh chụp thật trước, ảnh nắn từ 3D Google sau
  const NGUON = { anh_khop: [0, 'ảnh thật, camera khớp viền'], anh_uoc: [1, 'ảnh thật, camera ước'], kiem_ke: [2, 'ảnh kiểm kê'], google_nan: [3, 'ảnh 3D Google nắn thẳng mặt (không phải ảnh chụp)'] };
  let META = null, vungMot = null;
  const napMeta = () => (META ??= Promise.all([`${lau}-anh`, `${lau}-anh-web`].map((f) => fetch(`./du-lieu/${f}.json`, { cache: 'no-cache' }).then((r) => (r.ok ? r.json() : [])).catch(() => [])))
    .then((ds) => { const m = new Map(); for (const d of ds) for (const a of Array.isArray(d) ? d : Object.values(d)) if (a?.tep) m.set(a.tep, a); return m; }));
  // hàng đợi chưa nạp (lớp Hàng đợi tắt) → đọc /mp/vung một lần, không bật vòng 10 s
  const napVung = async () => { if (hdLuc) return VUNG; return (vungMot ??= fetch(`/mp/vung?lau=${encodeURIComponent(lau)}`, { cache: 'no-store', credentials: 'same-origin' })
    .then((r) => (r.ok ? r.json() : { vung: [] })).then((j) => new Map((j.vung || []).map((v) => [v.id, v]))).catch(() => new Map())); };
  async function veAnhMat(mat, kid, ten) {
    const [vg, meta] = await Promise.all([napVung(), napMeta()]), o = chon.querySelector('.dg-anh'); if (!o) return;
    const gom = new Map();
    for (const v of vg.values()) { if (!(v.id === mat || v.id.startsWith(mat + '/') || v.id === `${kid}#mai`)) continue;
      const noi = v.id === mat ? 'cả mặt' : v.id.endsWith('#mai') ? 'mái' : v.id.slice(mat.length + 1);
      for (const a of v.anh || []) { if (!a?.tep) continue; const g = gom.get(a.tep) || { ...a, noi: [] }; if (!g.noi.includes(noi)) g.noi.push(noi); gom.set(a.tep, g); } }
    const ds = [...gom.values()].sort((a, b) => (NGUON[a.nguon]?.[0] ?? 9) - (NGUON[b.nguon]?.[0] ?? 9)).map((a) => { const m = meta.get(a.tep) || {}, src = `./du-lieu/${a.tep}`;
      const chu = `<b>${escH(NGUON[a.nguon]?.[1] || a.nguon || 'ảnh')}</b> · thấy: ${a.noi.map(escH).join(', ')}${a.lech_px != null ? ` · viền lệch ${a.lech_px} px` : ''}` +
        `<br>${m.trang ? `<a href="${escH(m.trang)}" target="_blank" rel="noopener noreferrer">${escH(m.tieuDe || m.id || a.tep)}</a>` : escH(a.tep)}${m.tacGia ? ` · ${escH(m.tacGia)}` : ''}${m.giayPhep ? ` · ${escH(m.giayPhep)}` : ''}${m.luc ? ` · ${escH(m.luc)}` : ''}`;
      return { src, chu, that: a.nguon !== 'google_nan' }; });
    const that = ds.filter((a) => a.that).length;
    if (!ds.length) { o.innerHTML = `<b>5 · Ảnh thật của mặt</b> chưa có ảnh nào thấy mặt này (mặt chưa thành vùng hoặc thiếu ảnh) — dùng 📷 Ảnh thật quanh đây để tìm thêm`; return; }
    o.innerHTML = `<b>5 · Ảnh thật của mặt</b> ${that} ảnh chụp${ds.length > that ? ` + ${ds.length - that} ảnh 3D nắn` : ''} — bấm ảnh để xem dạng slide` +
      `<div style="display:flex;gap:4px;overflow-x:auto;margin-top:4px;padding-bottom:3px">${ds.map((a, i) => `<img data-i="${i}" loading="lazy" src="${escH(a.src)}" alt="" style="height:54px;aspect-ratio:4/3;object-fit:cover;border-radius:5px;cursor:pointer;flex:none;border:2px solid ${a.that ? '#3ee07a' : '#888'}">`).join('')}</div>`;
    o.querySelectorAll('img[data-i]').forEach((im) => { im.onclick = () => moSlide({ tieuDe: `📷 Ảnh thật của mặt ${mat} — ${ten}`, ds, dang: +im.dataset.i }); });
  }
  function oHd(...ds) { if (!hien.hd) return ''; ds = ds.filter(Boolean); if (!ds.length) return `<div style="margin-top:6px"><b>4 · Hàng đợi</b> mặt này chưa thành vùng (quá ngắn / khuất / chưa chia)</div>`;
    const esc = (x) => String(x).replace(/[<>&]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' })[c]);
    return ds.map((v) => `<div style="margin-top:6px"><b>4 · Hàng đợi</b> ${v.id} — <b style="color:${HD[v.trang_thai]?.[0]}">${HD[v.trang_thai]?.[1] || v.trang_thai}</b>${v.buoc ? ` · bước ${esc(v.buoc)}` : ''}` +
      `<br>đã xong: ${Object.keys(v.buoc_xong || {}).map(esc).join(', ') || 'chưa bước nào'} · ${(v.anh || []).length} ảnh thấy vùng · ${v.so_luot} lượt AI · $${(+v.chi_usd || 0).toFixed(4)}` +
      (v.ghi_chu ? `<br><span style="color:var(--mo)">${esc(v.ghi_chu)}</span>` : '') +
      (v.tien ? `<div style="margin-top:4px;padding:4px 6px;border-left:3px solid #b36bff;font-size:12px">▶ trực tiếp: ${diemTxt(v.tien.tom || {}) || 'chưa có điểm'} · ${(v.tien.tom || {}).goi || 0} lượt AI · chạy ${giayChay(Date.now() - v.tien.bat_dau)}` +
        (v.tien.dong || []).map((d) => `<br><span style="color:var(--mo)">${esc(d.s)}</span>`).join('') + '</div>' : '') + '</div>').join(''); }
  if (nut) nut.onclick = (e) => { e.stopPropagation(); batTat(!goc.visible); };
  let nho = '0'; try { nho = localStorage.getItem('ns-kiem') || '0'; } catch {}
  if (new URLSearchParams(location.search).get('hd') === '1') { nho = '1'; hien.hd = true; hien.mat = false; hien.khoi = false; } // ?hd=1 = mở thẳng lớp hàng đợi vùng trực tiếp
  return { batTat, dangBat: () => goc.visible, nho: nho === '1', MAT, dsK };
}
