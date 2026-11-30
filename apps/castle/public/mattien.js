import { boHoaVan, vlBong, danTuong } from './hoavan.js';
import { CHI_TIET } from './chitiet-mat.js';
// MẶT TIỀN CHI TIẾT (bước 2 "lâu đài chi tiết"): cửa sổ 3D thật thay cửa sổ vẽ trên vân — khung đá nhô ra, đầu vòm bán nguyệt, bậu, lòng cửa tối;
// Palas dùng cửa vòm BA Ô có hai cột nhỏ (như mặt sân trên, ảnh anh gửi 15/11/2026); gờ đá ngang chạy theo từng tầng. Vẽ hàng loạt (InstancedMesh + một lưới gờ).
// tra-repo-ok: anh chọn "cách 2 — tự dựng mặt tiền" sau bảng tra Google tiles / Sketchfab / CGTrader (15/11/2026); đây là mã dán keo riêng của cảnh, không có thư viện tương ứng.
// datMatTien({ THREE, mergeGeometries, tuong: [{ ten, v, yMong, y1, lo(i, x1, z1, x2, z2) → [{ s0, s1, y0, y1 }] }], biChe(x, y, z) → bool }) → [Mesh…]
// BỐ CỤC CỬA SỔ một cạnh tường (dùng chung: mattien.js đặt khung cửa 3D · ns.js khoét lỗ thật trên tường Palas ở dải có phòng — hai bên phải trùng nhau)
// → [{ y: bậu, hang, kieu: 'ba' | 'mot', nua, cao, ds: [s dọc cạnh] }]. O_MO: nửa bề ngang + cao phần thẳng của Ô MỞ được (ô giữa của cửa ba ô)
export const O_MO = { ba: [0.39, 1.91], mot: [0.575, 1.52] };
export function bocCuc({ L, yMong, y1, palas = false, neo = null }) { // neo: bậu một hàng phải nằm đúng ở đây (Palas: sàn tầng ba có phòng) — các hàng khác cách đều theo tầng
  const ra = [], tang = palas ? 5.2 : 4.4, dau = neo != null ? neo - Math.floor((neo - (yMong + 1.1)) / tang) * tang : yMong + 1.1;
  // cửa ĐOÁN chỉ là cửa sổ (bậu trên móng) — cửa vào / dãy vòm chạm đất chỉ dựng khi ảnh đo ra (sổ chi-tiet-do, cua: 'cua_vao', datChiTietDo): trước 21/11/2026 mọi tầng trệt
  // nhìn ra sân bị đoán là dãy vòm xuống tận đất, ảnh thật là cửa sổ có bậu (sân dưới, anh 21/11/2026)
  for (let y = dau, hang = 0; y + 3.6 <= y1; y += tang, hang++) {
    const kieu = palas ? 'ba' : 'mot', buoc = kieu === 'ba' ? 4.6 : 3.4, nua = kieu === 'ba' ? 1.65 : 0.95, cao = kieu === 'ba' ? 2.6 : 2.4;
    if (y + cao + 1.2 > y1) break;
    const n = Math.floor((L - 0.6) / buoc), du = (L - n * buoc) / 2 + buoc / 2, ds = [];
    for (let k = 0; k < n; k++) { const s = du + k * buoc; if (s - nua >= 0.3 && s + nua <= L - 0.3) ds.push(s); }
    ra.push({ y, hang, kieu, nua, cao, ds });
  }
  return ra;
}
// CỤM CỬA ĐO TỪ ẢNH (du-lieu/<lâu>-cua-so.json, scripts/do-cua-so.py): một cụm [s0, s1, n] của hàng { y0, y1 } (vùng kính tối dò được) → kích thước dựng
// + các ô mở (dùng chung: mattien.js dựng khung · ns.js khoét lỗ thật cho ô trong dải phòng có nội thất — hai bên phải trùng nhau)
export function oCum([s0, s1, n], hang) {
  // hang.that: hàng đo trên ẢNH THẬT nhiều góc (chay-vung doCua) — bậu / đỉnh đã đúng, không nới chiều cao
  // ảnh 3D nhoè: phần kính dò được hẹp hơn ô thật (~0,25 m so với 0,6–0,8 m) → ô tối thiểu 0,55 × 1,7 m theo cửa thật Palas, giữ tâm cụm + số ô đo được
  const k = 0.2, w = Math.max(0.55, Math.min(0.9, (s1 - s0 + 0.2 - (n - 1) * k) / n)), h = Math.min(hang.hMax ?? 9, hang.that ? hang.y1 - hang.y0 : Math.max(1.7, Math.min(3, hang.y1 - hang.y0 + 0.4))), s = (s0 + s1) / 2, y = (hang.y0 + hang.y1) / 2 - h / 2;
  const o = []; for (let i = 0; i < n; i++) { const c = s + (i - (n - 1) / 2) * (w + k); o.push({ s0: c - w / 2, s1: c + w / 2, y0: y, y1: y + h - w / 2 }); }
  return { n, w, h, k, s, y, o };
}
// BỐ TRÍ SỐ ĐO MỘT MẶT KHÔNG CHỒNG LẤN (dùng chung: mattien dựng khung · ns.js khoét lỗ — hai bên phải trùng nhau). Ảnh 3D nhoè cho hàng thấp
// 0,9–1,2 m sát nhau; oCum nới ô tối thiểu 1,7 m → hai hàng chồng nửa thân, vòm bao cửa đôi trùm lên hàng trên (anh 16/11/2026: "chi tiết đè lên nhau").
//   1) hàng xếp theo độ cao; mỗi hàng chỉ cao tới cách hàng kề 0,3 m (chia đôi khoảng hở) — còn < 1 m thì bỏ (hàng dò trùng)
//   2) trong mặt: cụm có khung (kể cả vòm bao) chạm khung cụm đã đặt thì bỏ (ưu tiên hàng đếm được nhiều ô hơn)
//   3) vòm bao lớn cho cửa đôi chỉ khi trên đỉnh ô còn ≥ 0,9 m tới hàng trên / mái hiên
// Trả [{ c, h, d, vom }] — h là hàng đã thu gọn (y0, y1), d = oCum(c, h).
// yChan: chân tường — hàng cửa đo (độ cao TUYỆT ĐỐI từ ảnh Google) nằm HẲN ngoài [chân, đỉnh] của chính bức tường thì BỎ (17/11/2026, Viereckturm: khối được
// chỉnh độ cao theo ảnh 3D sau khi đo cửa → cửa lơ lửng trên đỉnh tường / đè sang khối chồng bên trên). Hàng chỉ chạm / vắt qua đỉnh vẫn giữ (lọc chặt làm hụt 36 mặt).
// L: bề ngang tường — cụm cửa đo lố khỏi [0, L] quá 0,1 m (mặt bằng bị thu nhỏ theo ảnh 3D sau khi đo cửa, vd Viereckturm) thì BỎ, không để cửa lơ lửng ngoài góc
export function boTriDo(hang, yTran = Infinity, yChan = null, L = Infinity) {   // yChan = null: KHÔNG lọc (mặt đo tay — khung)
  const H = hang.filter((h) => yChan == null || (h.y0 < yTran - 0.5 && h.y1 > yChan + 0.5)).map((h) => ({ ...h, n: h.cum.reduce((t, c) => t + c[2], 0) })).sort((a, b) => a.y0 - b.y0);
  const khoang = H.map((h) => { const d0 = oCum([0, 1, 1], h); return [d0.y - 0.1, d0.y + d0.h + 0.15]; }); // bao đứng của hàng sau khi nới
  for (let i = 0; i + 1 < H.length; i++) { const tren = khoang[i][1], duoi = khoang[i + 1][0]; if (tren > duoi - 0.3) { const g = (tren + duoi) / 2; khoang[i][1] = g - 0.15; khoang[i + 1][0] = g + 0.15; } }
  const ra = [], dat = [];
  const thu = H.map((h, i) => ({ h, i })).sort((a, b) => b.h.n - a.h.n); // hàng nhiều ô đặt trước
  for (const { h, i } of thu) {
    const [b0, b1] = khoang[i]; if (b1 - b0 < 1.0) continue;
    const hh = { ...h, y0: b0 + 0.1, y1: b1 - 0.15, hMax: b1 - b0 - 0.25 }; // ô nằm gọn trong dải của hàng (hMax: oCum không nới quá dải)
    const tran = Math.min(yTran, i + 1 < H.length ? khoang[i + 1][0] : Infinity);
    for (const c of h.cum) {
      const d = oCum(c, hh), W = d.n * d.w + (d.n - 1) * d.k, vom = (h.that ? !!c[3]?.vom : d.n === 2) && tran - (d.y + d.h) >= 0.9, x0 = d.s - W / 2 - (vom ? 0.5 : 0.3), x1 = d.s + W / 2 + (vom ? 0.5 : 0.3), y0 = d.y - 0.15, y1 = d.y + d.h + (vom ? 0.6 : 0.15);
      if (yChan != null && (d.s - W / 2 < -0.1 || d.s + W / 2 > L + 0.1)) continue;   // chỉ khi bật lọc (số đo tự động) — mặt đo tay cố ý cho cụm vắt qua đầu cạnh, kể cả s âm
      if (dat.some((b) => x0 < b[1] - 0.1 && b[0] + 0.1 < x1 && y0 < b[3] && b[2] < y1)) continue; // chạm khung < 0,1 m vẫn giữ (hai cửa đơn sát nhau, d1 30/11: cửa thứ hai bị bỏ vì chạm 3 cm)
      dat.push([x0, x1, y0, y1]); ra.push({ c, h: hh, d, vom });
    }
  }
  return ra;
}
export function datMatTien({ THREE, mergeGeometries, tuong, biChe, nhe = false, cuaSo = {}, matAnh = {}, doSo = [], nguongDo = {} }) { // doSo: mục sổ chi-tiet-do (đo trên ≥ 2 ảnh thật) — ô ĐOÁN đè lên lỗ đo thì nhường (nhuongSo) // matAnh: mặt có ảnh dán → không dựng cửa 3D đè lên (chỉ ghi ô mở được) // cuaSo: cửa đo từ ảnh theo "<khối>#<cạnh>" — mặt có số đo dựng theo số đo // matNgoai(x, z, nx, nz) → { san: mặt tường nhìn ra sân trong?, yDat: độ cao mặt sân trước tường } // nhe: điện thoại — vòm ít cạnh hơn
  const DA = new THREE.Color('#ece6da'), TOI = new THREE.Color('#1b1f27'), LONG = new THREE.Color('#8f8a80'), _c = new THREE.Color();
  const hop = (w, h, d, x, y, z, mau) => { const g = new THREE.BoxGeometry(w, h, d).toNonIndexed(); g.translate(x, y, z); return mau_(g, mau); };
  const mau_ = (g, mau) => { const n = g.attributes.position.count, c = new Float32Array(n * 3); for (let i = 0; i < n; i++) { c[i * 3] = mau.r; c[i * 3 + 1] = mau.g; c[i * 3 + 2] = mau.b; } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.deleteAttribute('uv'); return g; };
  const vom = (r, cx, y, z, mau, day = 0.03) => { const s = new THREE.Shape(); s.moveTo(-r, 0); s.absarc(0, 0, r, Math.PI, 0, true); s.lineTo(-r, 0); const g = new THREE.ExtrudeGeometry(s, { depth: day, bevelEnabled: false, curveSegments: nhe ? 5 : 10 }).toNonIndexed(); g.translate(cx, y, z); return mau_(g, mau); };
  // khung vòm: các khối đá nhỏ xếp theo nửa vòng tròn, cạnh dài mỗi khối nằm theo tiếp tuyến (xoay am + 90°)
  const khungVom = (r, cx, y, z, rong, sau, mau, n0 = 9) => { const n = nhe ? Math.ceil(n0 / 2) : n0; const ds = []; for (let i = 0; i < n; i++) { const a0 = Math.PI * i / n, a1 = Math.PI * (i + 1) / n, am = (a0 + a1) / 2, dai = 2 * (r + rong / 2) * Math.sin((a1 - a0) / 2) + 0.02;
    const g = new THREE.BoxGeometry(dai, rong, sau).toNonIndexed(); g.rotateZ(am + Math.PI / 2); g.translate(cx + Math.cos(am) * (r + rong / 2), y + Math.sin(am) * (r + rong / 2), z); ds.push(mau_(g, mau)); } return ds; };
  // một ô cửa vòm: lòng tối phẳng sát tường, má cửa nhô 0,2 m, khung đá nhô 0,24 m, bậu
  function oCua(w, h, cx, khung = true, trong = false) { // trong: ô có lỗ thật trên tường (mở được) → bỏ tấm kính tối, nhìn xuyên vào phòng
    const r = w / 2, ds = [...(trong ? [] : [hop(w, h, 0.02, cx, h / 2, 0.012, TOI)]), vom(r, cx, h, 0.002, TOI), hop(0.06, h, 0.2, cx - r - 0.03, h / 2, 0.1, LONG), hop(0.06, h, 0.2, cx + r + 0.03, h / 2, 0.1, LONG)];
    if (khung) ds.push(hop(0.16, h, 0.24, cx - r - 0.14, h / 2, 0.12, DA), hop(0.16, h, 0.24, cx + r + 0.14, h / 2, 0.12, DA), ...khungVom(r + 0.06, cx, h, 0.12, 0.16, 0.24, DA));
    return ds;
  }
  const mot = mergeGeometries([...oCua(1.15, 2.1, 0), hop(1.75, 0.14, 0.3, 0, -0.07, 0.15, DA)]);
  const taoBa = (moGiua) => mergeGeometries([...[-0.92, 0, 0.92].flatMap((cx) => oCua(0.78, 2.3, cx, false, moGiua && cx === 0)),
    ...[-0.46, 0.46].map((cx) => { const g = new THREE.CylinderGeometry(0.07, 0.07, 2.3, nhe ? 5 : 8).toNonIndexed(); g.translate(cx, 1.15, 0.1); return mau_(g, DA); }), // hai cột nhỏ giữa ba ô
    hop(0.2, 2.3, 0.26, -1.42, 1.15, 0.13, DA), hop(0.2, 2.3, 0.26, 1.42, 1.15, 0.13, DA), ...khungVom(1.36, 0, 2.3, 0.13, 0.2, 0.26, DA, 13), hop(3.2, 0.16, 0.32, 0, -0.08, 0.16, DA)]);
  const ba = taoBa(false), baMo = taoBa(true);
  const viTri = { mot: [], ba: [], baMo: [] }, go = [], cua = [], doDa = [], doToi = [], doBong = [], dem = { do: 0 };
  // dựng MỘT chi tiết trong khung cục bộ của cạnh: x = −s (rotateY(goc) đưa trục x cục bộ về −u), y tuyệt đối, z ra ngoài mặt tường
  const ctGeo = [], soT = (v, d) => (Number.isFinite(+v) && v !== null && v !== '' ? +v : d);
  const dungChiTiet = (c, L) => { const D = CHI_TIET[c?.loai]; if (!D || D.dang === 'ngoai') return [];
    const M = new THREE.Color(/^#[0-9a-f]{6}$/i.test(c.mau || '') ? c.mau : D.mau), rong = soT(c.rong, D.rong ?? 0.4), nho = soT(c.nho, D.nho ?? 0.1), ra = [];
    const tru = (r, h, x, y, z, seg = 8) => { const g = new THREE.CylinderGeometry(r, r, h, nhe ? 5 : seg).toNonIndexed(); g.translate(x, y, z); return mau_(g, M); };
    if (D.dang === 'doc') { const y0 = soT(c.y0, null), y1 = soT(c.y1, null), s = soT(c.s, null); if (y0 == null || y1 == null || s == null || y1 - y0 < 0.2) return [];
      const h = y1 - y0, z = (D.cach ?? 0) + nho / 2;
      ra.push(D.tron ? tru(rong / 2, h, -s, (y0 + y1) / 2, z) : hop(rong, h, nho, -s, (y0 + y1) / 2, z, M));
      if (c.loai === 'ong_nuoc') for (let y = y0 + 1; y < y1; y += 2) ra.push(hop(rong + 0.08, 0.05, z + rong / 2, -s, y, (z + rong / 2) / 2, M)); // đai giữ ống
      return ra; }
    if (D.dang === 'ngang') { const s0 = Math.max(0, soT(c.s0, 0)), s1 = Math.min(L, soT(c.s1, L)), y = soT(c.y, null), cao = soT(c.cao, D.cao ?? 0.3); if (y == null || s1 - s0 < 0.2) return [];
      if (D.vomNho) { // diềm vòm nhỏ (Lombard band): nền tối trong lòng vòm + băng đá trên + mỗi nhịp một vòm nhỏ đặt trên con-xon (ảnh thật mái Palas, 30/11/2026)
        const n = Math.max(1, Math.round((s1 - s0) / soT(c.buoc, D.buoc ?? 0.6))), bb = (s1 - s0) / n, r = bb / 2 - 0.06, yc = y + cao / 2 - 0.1 - r - 0.07;
        ra.push(hop(s1 - s0, cao, 0.03, -(s0 + s1) / 2, y, 0.015, new THREE.Color('#5d564a')), hop(s1 - s0, 0.1, nho, -(s0 + s1) / 2, y + cao / 2 - 0.05, nho / 2, M));
        for (let i = 0; i < n; i++) ra.push(...khungVom(r, -(s0 + bb * (i + 0.5)), yc, nho / 2, 0.07, nho, M, nhe ? 4 : 6));
        for (let i = 0; i <= n; i++) ra.push(hop(0.12, 0.2, nho, -(s0 + bb * i), yc - 0.06, nho / 2, M));
        return ra; }
      if (D.rang) { ra.push(hop(s1 - s0, cao / 2, nho, -(s0 + s1) / 2, y - cao / 4, nho / 2, M)); for (let s = s0 + 0.3; s + 0.3 <= s1; s += 1.1) ra.push(hop(0.6, cao / 2, nho, -(s + 0.3), y + cao / 4, nho / 2, M)); }
      else ra.push(hop(s1 - s0, cao, nho, -(s0 + s1) / 2, y, nho / 2, M));
      return ra; }
    const s = soT(c.s, null), y = soT(c.y, null), cao = soT(c.cao, D.cao ?? rong); if (s == null || y == null) return [];
    if (D.dang === 'khoi') { ra.push(hop(rong, cao, nho, -s, y, nho / 2, M)); if (c.loai === 'cua_di') ra.push(hop(rong + 0.4, 0.25, 0.15, -s, y + cao / 2 + 0.12, 0.08, DA)); return ra; }
    if (D.dang === 'dan') {
      if (D.tron) { const g = new THREE.CylinderGeometry(rong / 2, rong / 2, 0.05, nhe ? 8 : 16).toNonIndexed(); g.rotateX(Math.PI / 2); g.translate(-s, y, 0.04); ra.push(mau_(g, M)); }
      else if (D.sat) { ra.push(hop(0.06, cao, 0.05, -s, y, 0.04, M), hop(rong, 0.06, 0.05, -s, y + cao * 0.2, 0.04, M), hop(rong * 0.6, 0.05, 0.05, -s, y - cao * 0.3, 0.04, M)); } // móc neo: thanh đứng + tay ngang (kiểu chữ thập / hoa sắt)
      else ra.push(hop(rong, cao, 0.05, -s, y, 0.04, M));
      return ra; }
    if (D.dang === 'vom') { const r = Math.min(rong / 2, cao * 0.6), cot = Math.max(0, cao - r);
      ra.push(hop(0.18, cot, 0.1, -s - rong / 2 + 0.09, y + cot / 2, 0.05, M), hop(0.18, cot, 0.1, -s + rong / 2 - 0.09, y + cot / 2, 0.05, M), ...khungVom(r - 0.09, -s, y + cot, 0.05, 0.18, 0.1, M, 9)); return ra; }
    if (D.dang === 'chop') { const y1 = soT(c.y1, y + 3), h = y1 - y; if (h < 0.3) return [];
      const g = new THREE.ConeGeometry(rong / 2, h * 0.6, nhe ? 6 : 8).toNonIndexed(); g.translate(-s, y + h * 0.7, rong / 2 + 0.05); ra.push(mau_(g, M), hop(rong, h * 0.4, rong, -s, y + h * 0.2, rong / 2 + 0.05, M)); return ra; }
    return []; };
  // ô cửa của KHỐI KHÁC cùng một mặt phẳng (hai đường viền OSM chồng nhau của một toà, ví dụ Viereckturm way/221599098 · way/223069515): ô mới đè khung ô đã đặt
  // thì bỏ — cùng luật với window.__ns.chongLan (khung ngoài = nửa bề ngang + viền, đỉnh + viền trên); trong một mặt boTriDo đã lo
  const VIEN0 = { ngang: 0.25, tren: 0.4 };
  const deLen = (o) => cua.some((b) => { if (b.mat === o.mat || o.nx * b.nx + o.nz * b.nz < 0.97 || Math.abs((b.x - o.x) * o.nx + (b.z - o.z) * o.nz) > 0.8) return false;
    const va = o.vien || VIEN0, vb = b.vien || VIEN0, ds = Math.abs((o.x - b.x) * -o.nz + (o.z - b.z) * o.nx);
    return ds < o.nua + va.ngang + b.nua + vb.ngang - 0.05 && o.y - 0.15 < b.y + b.cao + vb.tren - 0.05 && b.y - 0.15 < o.y + o.cao + va.tren - 0.05; });
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), mot1 = new THREE.Vector3(1, 1, 1);
  for (const t of tuong) {
    const palas = t.ten === 'Palas';
    for (let i = 0; i < t.v.length; i++) {
      const [x1, z1] = t.v[i], [x2, z2] = t.v[(i + 1) % t.v.length], L = Math.hypot(x2 - x1, z2 - z1); if (L < 2.5) continue;
      const ux = (x2 - x1) / L, uz = (z2 - z1) / L, nx = uz, nz = -ux, goc = Math.atan2(nx, nz); // pháp tuyến RA NGOÀI (đa giác ngược chiều kim nhìn từ trên)
      const lo = t.lo(i, x1, z1, x2, z2);
      q.setFromAxisAngle(Y, goc);
      // cạnh bị KHOÁ gần hết (mặt dựng riêng theo ảnh phủ lên, ns.js — kể cả cạnh của khối khác cùng mặt phẳng) → không dựng cửa nào, kể cả cửa có số đo:
      // đường số đo trước không xét khoá → hai lớp cửa đè nhau ở mặt Palas hướng sân (anh 17/11/2026)
      if (lo.some((l) => l.matRieng && l.s1 - l.s0 >= L * 0.9)) continue;   // chỉ khoá của mặt dựng riêng (matRieng) — lỗ khoét cổng cũng phủ cả cạnh từ dưới đất, không được tính (Torbau mặt tây mất hết cửa)
      const doTu = cuaSo[`${t.k?.id}#${i}`], coAnh = !!matAnh[`${t.k?.id}#${i}`];
      if (coAnh && !doTu?.hang?.length) continue; // mặt có ảnh dán thật (đã có cửa, gờ thật trong ảnh) → không dựng cửa 3D đoán đè lên
      // gờ đá ĐO TỪ ẢNH ghi thẳng trong mục cua-so.json: go: [{ y, cao?, nho?, s0?, s1? }] (bước sửa của hàng đợi vùng — donk đề xuất, chay-vung.mjs áp) — đặt cả khi mặt có ảnh dán
      for (const g of Array.isArray(doTu?.go) ? doTu.go : []) { const y = +g.y, s0 = Math.max(0, +g.s0 || 0), s1 = Math.min(L, Number.isFinite(+g.s1) && g.s1 != null ? +g.s1 : L);
        if (Number.isFinite(y) && s1 - s0 > 0.3) go.push([x1 + ux * s0, z1 + uz * s0, ux, uz, nx, nz, s1 - s0, y, +g.cao || 0.22, +g.nho || 0.2]); }
      // CHI TIẾT MẶT TIỀN theo danh mục chitiet-mat.js (ống nước, móc neo, con-xon, huy hiệu, chóp…): mục cua-so.json `chi_tiet: [{ loai, s | s0,s1, y | y0,y1, rong?, cao?, nho?, mau? }]`
      // — donk kiểm kê ảnh thật ↔ mô hình theo danh mục rồi đề xuất (chay-vung.mjs); đặt cả khi mặt có ảnh dán
      for (const c of Array.isArray(doTu?.chi_tiet) ? doTu.chi_tiet : []) for (const g of dungChiTiet(c, L)) { g.rotateY(goc); g.translate(x1, 0, z1); ctGeo.push(g); }
      if (doTu?.hang?.length) { // MẶT CÓ SỐ ĐO TỪ ẢNH: hàng / cụm / số ô đúng ảnh, ô trong dải phòng có lỗ thật thì không kính (mở được)
        // lọc ngoài tường chỉ cho số đo TỰ ĐỘNG trên ảnh Google; mặt đo tay trên ảnh rõ (khung: true) có thể cố ý cho cụm vắt qua đầu cạnh OSM ngắn (Torbau mặt tây)
        const boTri = doTu.khung ? boTriDo(doTu.hang, t.y1) : boTriDo(doTu.hang, t.y1, Number.isFinite(t.k?.yDuoi) ? t.k.yDuoi : -1e9, L);
        for (const h of new Set(boTri.map((b) => b.h))) if (!coAnh) go.push([x1, z1, ux, uz, nx, nz, L, h.y0 - 0.35]); // gờ dưới mỗi hàng còn lại (mặt có ảnh dán: gờ đã có trong ảnh)
        for (const { c, h, d, vom } of boTri) {
          {
            const coLo = d.o.map((o) => lo.some((l) => l.cuaSo && Math.abs(l.s0 - o.s0) < 0.05 && Math.abs(l.y0 - o.y0) < 0.05));
            const moi = d.o.map((o, j) => ({ x: x1 + ux * (o.s0 + o.s1) / 2, y: o.y0, z: z1 + uz * (o.s0 + o.s1) / 2, nx, nz, nua: d.w / 2, cao: o.y1 - o.y0, coLo: coLo[j], ten: t.ten, mat: `${t.k?.id}#${i}`, vien: { ngang: vom ? 0.5 : 0.3, tren: d.w / 2 + (vom ? 0.6 : 0.15) }, cum: d.s })); // vien: khung đá ngoài lòng kính (kiểm chồng lấn)
            if (moi.some(deLen)) continue;
            if (!doTu.khung && moi.some((o) => nhuongSo(o, doSo, nguongDo))) continue; // số đo TỰ ĐỘNG trên ảnh Google nhường lỗ đo trên ảnh thật; mặt đo tay (khung) giữ
            // cửa đôi: vòm đá lớn bao ngoài (ảnh 360° cánh Torbau; kiểu Roman) — chỉ khi boTriDo thấy còn chỗ phía trên
            const g = nhomCua(THREE, { n: d.n, w: d.w, h: d.h, k: d.k, cot: h.that ? (h.cot ?? 0.1) : 0.06, coCot: h.that ? (c[3]?.cot ?? d.n > 1) : true, lomLien: !!h.that, vom, nhe }); // hàng đo ảnh thật: cột mập có đầu cột (ảnh d1 30/11), cửa đơn trơn không cột
            const dat = (gg) => { gg.rotateY(goc); gg.translate(x1 + ux * d.s, d.y, z1 + uz * d.s); return gg; };
            if (!coAnh || coLo.some(Boolean)) { for (const gg of g.da) doDa.push(dat(gg)); for (const gg of g.bong) doBong.push(dat(gg)); g.toi.forEach((gg, j) => { if (!coLo[j]) doToi.push(dat(gg)); }); } // mặt có ảnh dán: ảnh đã có cửa thật — chỉ dựng khung cho cụm có ô mở được
            cua.push(...moi);
            dem.do += d.n;
          }
        }
        continue;
      }
      // mặt chưa có số đo: cửa sổ theo bố cục chung (bocCuc) — không đoán cửa vào / dãy vòm
      for (const { y, kieu, nua, cao, ds } of bocCuc({ L, yMong: t.yMong, y1: t.y1, palas, neo: palas ? t.neoHang : null })) {
        if (biChe(x1 + ux * L / 2 + nx * 0.6, y + cao / 2, z1 + uz * L / 2 + nz * 0.6)) continue; // mặt tường bị khối khác áp vào ở tầng này
        if (lo.some((o) => o.s0 <= 0 && o.s1 >= L && y - 0.6 >= o.y0 && y + cao <= o.y1)) continue; // cả mặt dành cho dựng riêng (mặt Palas hướng sân) → không cửa, không gờ
        const coCua = cua.length;   // gờ đá dưới hàng chỉ đặt khi hàng có ít nhất một cửa (tường hẹp / cửa bị khối khác che → gờ cụt lơ lửng trên mặt tháp, anh 17/11/2026)
        for (const s of ds) {
          // TỪNG CỬA: tâm cửa (0,35 m ra ngoài mặt) nằm trong khối khác ở độ cao đó → cửa của khối bị khối to hơn bọc ngoài, khung sẽ đâm xuyên tường khối kia (thanh lơ lửng dọc mép tháp, anh 16/11/2026) → bỏ
          if (biChe(x1 + ux * s + nx * 0.35, y + cao / 2, z1 + uz * s + nz * 0.35) || biChe(x1 + ux * (s - nua) + nx * 0.35, y + cao / 2, z1 + uz * (s - nua) + nz * 0.35) || biChe(x1 + ux * (s + nua) + nx * 0.35, y + cao / 2, z1 + uz * (s + nua) + nz * 0.35)) continue;
          if (lo.some((o) => !o.cuaSo && s + nua > o.s0 && s - nua < o.s1 && y + cao > o.y0 && y < o.y1)) continue; // chỗ khoét cửa / dải nội thất (lỗ của chính ô cửa sổ thì không tính)
          const [mNua, mCao] = O_MO[kieu], coLo = lo.some((o) => o.cuaSo && Math.abs((o.s0 + o.s1) / 2 - s) < 0.05 && Math.abs(o.y0 - y) < 0.05);
          const moi = { x: x1 + ux * s, y, z: z1 + uz * s, nx, nz, nua: mNua, cao: mCao, coLo, ten: t.ten, mat: `${t.k?.id}#${i}` }; // cho ns.js: đang leo sát cửa sổ có phòng phía sau thì mở cửa trèo vào
          if (deLen(moi) || nhuongSo(moi, doSo, nguongDo)) continue; // ô đoán đè lên lỗ đã đo trên ảnh thật → lỗ đo thắng (datChiTietDo dựng)
          viTri[coLo && kieu === 'ba' ? 'baMo' : kieu].push(m4.compose(new THREE.Vector3(x1 + ux * s, y, z1 + uz * s), q, mot1).clone());
          cua.push(moi);
        }
        if (cua.length > coCua) go.push([x1, z1, ux, uz, nx, nz, L, y - 0.55]);
      }
    }
  }
  const vl = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82 }), ra = [];
  // MỨC CHI TIẾT THEO KHOẢNG CÁCH (chỉ điện thoại, nhe): ở xa (toàn cảnh ~300 m) khung đá từng ô nhỏ hơn một điểm ảnh mà ăn ~100 nghìn tam giác →
  // bản XA chỉ còn tấm cửa tối + khung phẳng (2 hộp / ô); userData.lod = 'gan' | 'xa', ns.js bật / tắt theo khoảng cách camera
  const XA = { mot: [1.15, 2.4], ba: [2.65, 2.7], baMo: [2.65, 2.7] };
  for (const [ten, g] of [['mot', mot], ['ba', ba], ['baMo', baMo]]) { const ds = viTri[ten]; if (!ds.length) continue; const im = new THREE.InstancedMesh(g, vl, ds.length); ds.forEach((m, i) => im.setMatrixAt(i, m)); im.receiveShadow = true; ra.push(im);
    if (nhe) { im.userData.lod = 'gan'; const [w, h] = XA[ten], gx = mergeGeometries([hop(w + 0.4, h + 0.3, 0.12, 0, h / 2, 0.06, DA), hop(w, h, 0.02, 0, h / 2 + 0.05, 0.13, TOI)]), ix = new THREE.InstancedMesh(gx, vl, ds.length); ds.forEach((m, i) => ix.setMatrixAt(i, m)); ix.userData.lod = 'xa'; ix.visible = false; ra.push(ix); } } // chi tiết nhỏ không đổ bóng: lượt vẽ bóng tốn gấp đôi mà bóng khung cửa gần như không thấy
  if (ctGeo.length) { const m = new THREE.Mesh(mergeGeometries(ctGeo), vl); m.receiveShadow = true; ra.push(m); }
  if (go.length) { const gs = go.map(([x1, z1, ux, uz, nx, nz, L, y, cao = 0.22, nho = 0.2]) => { const g = hop(L, cao, nho, 0, 0, 0, _c.copy(DA)); g.rotateY(Math.atan2(nx, nz)); g.translate(x1 + ux * L / 2 + nx * nho / 2, y, z1 + uz * L / 2 + nz * nho / 2); return g; });
    const m = new THREE.Mesh(mergeGeometries(gs), vl); m.receiveShadow = true; ra.push(m); }
  if (doDa.length) { const m = new THREE.Mesh(mergeGeometries(doDa), new THREE.MeshStandardMaterial({ color: '#ece6da', roughness: 0.8 })); m.receiveShadow = true; if (nhe) m.userData.lod = 'gan'; ra.push(m); } // ở xa: còn tấm kính tối (doToi) + gờ, đủ đọc ra cửa
  if (doBong.length) { const m = new THREE.Mesh(mergeGeometries(doBong), vlBong(THREE)); m.renderOrder = 1; if (nhe) m.userData.lod = 'gan'; ra.push(m); } // bóng vẽ sẵn dưới vòm / bậu (bộ hoa văn)
  if (doToi.length) { const m = new THREE.Mesh(mergeGeometries(doToi), danTuong(new THREE.MeshStandardMaterial({ color: '#2a3038', roughness: 0.35, metalness: 0.2 }))); ra.push(m); }
  return { ra, cua, dem: { oDo: dem.do, cua: viTri.mot.length, cuaBa: viTri.ba.length, cuaMo: viTri.baMo.length, go: go.length, chiTiet: ctGeo.length } };
}

// CỤM CỬA kiểu Roman như ảnh sân trên: n ô vòm nhỏ đứng sát nhau, giữa các ô là cột nhỏ có đầu cột, mỗi ô một vòm đá mảnh;
// vom = true thì cả cụm nằm dưới một VÒM LỚN (vòm mù) có má tường hai bên. Toạ độ cục bộ: x dọc tường (tâm cụm x = 0), y lên (bậu y = 0), z ra ngoài.
// → { da: [hình], toi: [hình] } (không chỉ số, không uv — gộp được ngay)
export function nhomCua(THREE, { n = 3, w = 0.5, h = 2, vom = true, nhe = false, k = 0.14, cot = 0.06, vomR = null, vomDinh = null, coCot = true, lomLien = false }) { // lomLien: một lòng tối liền cả cụm sau hàng cột (cột trắng đứng trước khoảng tối như ảnh thật) // coCot: false = ô trơn không cột (cửa đơn ảnh thật d1) // k: bề ngang trụ giữa hai ô · cot: bán kính cột nhỏ · vomR / vomDinh: mép ngoài vòm lớn + đỉnh vòm trên bậu (đo từ ảnh)
  // chi tiết nổi (vòm từng ô, vòm mù xếp viên, bậu có phào) đi qua bộ hoa văn chung hoavan.js — cùng mặt cắt + bóng vẽ sẵn như mọi mặt khác
  const HV = boHoaVan(THREE, { nhe }), B = HV.xo(), W = n * w + (n - 1) * k, yV = h - w / 2;
  const sh = new THREE.Shape(); sh.moveTo(-w / 2, 0); sh.lineTo(w / 2, 0); sh.lineTo(w / 2, yV); sh.absarc(0, yV, w / 2, 0, Math.PI, false); sh.lineTo(-w / 2, 0);
  for (let i = 0; i < n; i++) {
    const cx = (i - (n - 1) / 2) * (w + k);
    HV.dat(B, 'toi', new THREE.ShapeGeometry(sh, nhe ? 4 : 8), cx, 0, 0.015);
    HV.vomCuon(B, { R: w / 2 + cot * 0.1, day: cot * 1.6, nho: 0.13, n: 1, x: cx, y: yV, ten: 'da' }); // vành đá liền có vát quanh đầu ô
  }
  if (lomLien && coCot && n > 1) HV.dat(B, 'toi', new THREE.PlaneGeometry(W, yV), 0, yV / 2, 0.01);
  const zc = lomLien ? 0.32 : 0.14; // lòng cửa sâu (ảnh thật): cột đứng hẳn ra trước khoảng tối → nhìn xiên thấy cột trắng đè lên lòng tối
  for (let i = 0; i <= (coCot ? n : -1); i++) { // cột nhỏ giữa / hai bên các ô: chân cột + thân + đầu cột
    const x = i === 0 ? -W / 2 - cot : i === n ? W / 2 + cot : -W / 2 + i * (w + k) - k / 2;
    HV.dat(B, 'da', new THREE.CylinderGeometry(cot, cot * 1.12, yV - 0.24, nhe ? 6 : 9), x, yV / 2, zc);
    HV.dat(B, 'da', new THREE.BoxGeometry(cot * 3.2, 0.16, cot * 3.2), x, yV - 0.06, zc);
    HV.dat(B, 'da', new THREE.BoxGeometry(cot * 2.8, 0.1, cot * 2.8), x, 0.05, zc);
  }
  HV.phao(B, { rong: W + 0.6, cao: 0.16, nho: 0.34, y: -0.08, ten: 'da' }); // bậu = phào ngang có bóng dưới
  if (vom) { // vòm mù lớn: viên đá xếp nêm có khe + viên khoá đỉnh, má tường từ bậu lên chân vòm (ngang đầu cột), vành gờ mảnh bên trong
    const R = vomR ? vomR - 0.27 : W / 2 + 0.28, yC = vomDinh ? Math.max(yV, vomDinh - vomR) : yV + 0.02;
    HV.vomCuon(B, { R: R - 0.03, day: 0.3, nho: 0.24, n: 11, cao: yC, y: yC, ten: 'da' });
    HV.vomCuon(B, { R: R - 0.17, day: 0.14, nho: 0.1, n: 1, y: yC, ten: 'da', bong: false });
  }
  return { da: B.da, toi: B.toi, bong: B.bong, rong: vom ? (vomR ? 2 * vomR : W + 1.1) : W + 0.4 };
}

// QUY ĐỔI tệp bố cục (điểm ảnh thô đo trên ảnh, du-lieu/<lau>-mat-*.json) → mét: x = mét sang PHẢI của ảnh tính từ trục mặt, duoi = mét DƯỚI mái (chân đầu hồi).
// Ảnh phụ (phần ảnh chính bị cắt) neo vào ảnh chính bằng một mốc chung (mocY ↔ mocYChinh, mocX ↔ mocXChinh). Không có số đo nào viết tay trong mã.
export function tiLeDung(bo, dinhKhoi, matSan) { // px/m theo chiều đứng từ hai mốc tuyệt đối: đỉnh đầu hồi ↔ dinhKhoi, mặt sân (ảnh phụ) ↔ matSan
  const P = bo.anhPhu, N = bo.neo; if (!P || !N || !(dinhKhoi > matSan)) return null;
  return ((P.mocYChinh - N.dinhY) + (P.matSan - P.mocY) / P.tiDung) / (dinhKhoi - matSan);
}
// tia = caoTheoTia(...) (ảnh chính có camera định vị): mỗi hàng điểm ảnh → cao độ TUYỆT ĐỐI trên mặt đứng, KHÔNG thước tuyến tính. Ảnh chụp ngửa (~29°) nên một
// thước cho cả mặt sai theo hàng: 31 px/m ở đầu hồi, 44 px/m ở tầng trệt (21/11/2026: thước 37,7 px/m làm đầu hồi lùn 1,7 m, đỉnh thấp hơn tường chắn thật 1,5 m).
// Ảnh phụ neo bằng hai mốc tuyệt đối: mốc chung (mocYChinh, cao độ theo tia) + mặt sân (matSan ↔ cao độ sân đo trên ảnh 3D).
export function quyDoiMat(bo, pxDung, tia = null, matSan = null) {
  const T = { ...bo.tiLe, pxDung }, X = (x) => (x - T.trucX) / T.pxNgang, tb = (a) => a.reduce((p, q) => p + q, 0) / a.length;
  const maiTuyet = tia ? tia(T.trucX, T.maiY) : null;
  const Du = tia ? (y, u = T.trucX) => maiTuyet - tia(u, y) : (y) => (y - T.maiY) / T.pxDung; // mét dưới chân đầu hồi
  const Cao = tia ? (tren, duoi, u = T.trucX) => tia(u, tren) - tia(u, duoi) : (tren, duoi) => (duoi - tren) / T.pxDung; // bề cao giữa hai hàng
  const cum = bo.cum.map((c) => { const tam = c.o.map(([a, b]) => (a + b) / 2), rong = c.o.map(([a, b]) => b - a), u = tb(tam);
    return { ten: c.ten, x: X(u), duoi: Du(c.bau, u), n: c.o.length, w: tb(rong) / T.pxNgang, buoc: c.o.length > 1 ? (tam.at(-1) - tam[0]) / (c.o.length - 1) / T.pxNgang : tb(rong) / T.pxNgang + 0.2,
      h: Cao(c.dinhO, c.bau, u), vomR: c.vom ? (c.vom[1] - c.vom[0]) / 2 / T.pxNgang : null, vomDinh: c.vom ? Cao(c.vom[2], c.bau, u) : null }; });
  const tranh = (bo.tranh || []).map((t) => { const u = (t.hop[0] + t.hop[2]) / 2; return { ten: t.ten, x: X(u), rong: (t.hop[2] - t.hop[0]) / T.pxNgang, duoi: Du(t.hop[1], u), cao: Cao(t.hop[1], t.hop[3], u) }; });
  const b = bo.banCong, ub = b && (b.trai + b.phai) / 2, banCong = b && { x: X(ub), rong: (b.phai - b.trai) / T.pxNgang, duoiLanCan: Du(b.lanCan, ub), duoiSan: Du(b.san, ub), duoiDay: Du(b.dayBan, ub), duoiConXon: Du(b.conXon, ub) };
  // gờ / bệ đá: mỗi gờ một hàng y, liền cả mặt (không doan) hoặc từng đoạn [x trái, x phải]; cao / nho = bề cao + độ nhô của phào (m, đọc trên ảnh)
  const go = (bo.go || []).map((g) => ({ ten: g.ten, duoi: Du(g.y), cao: g.cao ?? 0.2, nho: g.nho ?? 0.22, doan: g.doan ? g.doan.map(([a, c]) => ({ x: X((a + c) / 2), rong: (c - a) / T.pxNgang, duoi: Du(g.y, (a + c) / 2) })) : null }));
  // mảng tường nổi đầu hồi: hình đa giác cục bộ (x sang phải ảnh, y = −duoi) — vai, chân, các u tròn đỉnh (tâm + bán kính), độ nổi
  const oNoi = (bo.oNoi || []).map((o) => { const u = (o.tu + o.den) / 2;
    return { ten: o.ten, x0: X(o.tu), x1: X(o.den), vai: -Du(o.vai, u), chan: -Du(o.chan, u), noi: o.noi ?? 0.1,
      u: (o.u || []).map(([a, c]) => { const r = (c - a) / 2 / T.pxNgang; return { x: X((a + c) / 2), r, tam: -Du(o.dinh, (a + c) / 2) - r }; }) }; });
  const oTron = (bo.oTron || []).map((o) => ({ ten: o.ten, x: X(o.x), y: -Du(o.y, o.x), r: o.r / T.pxNgang, cua: !!o.cua }));
  let cuaDon = [], duoiSan = null, cong = null;
  const P = bo.anhPhu;
  if (P) {
    const moc = Du(P.mocYChinh, P.mocXChinh), pD = tia && matSan != null && P.matSan != null ? (P.matSan - P.mocY) / (maiTuyet - matSan - moc) : T.pxDung * P.tiDung;
    const pN = T.pxNgang * P.tiNgang, XP = (x) => X(P.mocXChinh) + (x - P.mocX) / pN, DP = (y) => moc + (y - P.mocY) / pD;
    cuaDon = P.cuaDon.map((c) => ({ x: XP((c.o[0] + c.o[1]) / 2), w: (c.o[1] - c.o[0]) / pN, duoi: DP(c.bau), h: (c.bau - c.dinh) / pD }));
    if (P.doiXung) cuaDon = [...cuaDon, ...cuaDon.map((c) => ({ ...c, x: -c.x, giaDinh: true }))];
    // cụm cửa phần dưới đo thẳng trên ảnh 3D (cumPhu, toạ độ hệ ảnh phụ, không lấy đối xứng): mỗi cụm một khung như cụm ảnh chính
    for (const c of P.cumPhu || []) { const tam = c.o.map(([a, b]) => (a + b) / 2), rong = c.o.map(([a, b]) => b - a), w = rong.reduce((p, q) => p + q, 0) / rong.length / pN;
      cum.push({ ten: c.ten, x: XP(tam.reduce((p, q) => p + q, 0) / tam.length), duoi: DP(c.bau), n: c.o.length, w, buoc: c.o.length > 1 ? (tam.at(-1) - tam[0]) / (c.o.length - 1) / pN : w + 0.2,
        h: (c.bau - c.dinhO) / pD, vomR: null, vomDinh: null, khongVom: true }); }
    if (P.matSan != null) duoiSan = DP(P.matSan);
    // cổng đầu cầu thang (góp ý #1644): độ cao theo hệ ảnh phụ kéo dài; chỗ đặt ngang lấy đầu trên cầu thang OSM (ns.js) để thang và cửa gặp nhau
    const Cg = P.cong;
    if (Cg) cong = { ten: Cg.ten, thang: Cg.thang, duoiNguong: DP(Cg.nguong), cua: (Cg.nguong - Cg.dinhCua) / pD, khung: (Cg.nguong - Cg.dinhKhung) / pD, rongCua: Cg.rongCua / pN, rongKhung: Cg.rongKhung / pN };
  }
  // tháp góc KHÔNG đổi bằng thước tuyến tính này (vật tròn treo nhô trước mặt tường, máy ngửa ~29° → sai 1–3 m): thapTheoTia bên dưới
  const gableCao = bo.neo ? Cao(bo.neo.dinhY, T.maiY) : null;
  return { cum, tranh, banCong, go, oNoi, oTron, cuaDon, duoiSan, cong, gableCao, maiTuyet, dinhTuyet: tia && gableCao != null ? maiTuyet + gableCao : null,
    pxDung: tia && gableCao ? (T.maiY - bo.neo.dinhY) / gableCao : T.pxDung };
}
// CAO ĐỘ THEO TIA trên mặt đứng: tia camera ảnh chính qua điểm ảnh (u, v) cắt mặt phẳng đứng qua hai điểm mặt bằng A, B ([x, z]) → cao độ tuyệt đối y.
// Mặt Palas hướng sân: A, B = tâm hai tháp góc (tia hàng mái cắt mặt tường OSM ra 57,57 m, mặt qua tâm tháp 57,64 m — cùng mặt).
// diemTheoTia: cùng phép cắt, trả điểm cảnh [x, y, z] (đo vị trí ngang trên mặt đứng — mép đầu hồi, chân tháp — không chỉ cao độ)
export function diemTheoTia(bo, A, B) {
  const c = bo.anh?.camera; if (!c || !A || !B) return null;
  const M = mayAnh(c, bo.anh.rong, bo.anh.cao), nx = B[1] - A[1], nz = -(B[0] - A[0]);
  return (u, v) => { const d = M.tia(u, v), t = ((A[0] - M.O[0]) * nx + (A[1] - M.O[2]) * nz) / (d[0] * nx + d[2] * nz); return [M.O[0] + d[0] * t, M.O[1] + d[1] * t, M.O[2] + d[2] * t]; };
}
export function caoTheoTia(bo, A, B) { const f = diemTheoTia(bo, A, B); return f && ((u, v) => f(u, v)[1]); }

// CAMERA ẢNH ĐÃ ĐỊNH VỊ (bo.anh.camera — khop-lg.py: LightGlue + PnP ảnh chụp ↔ ảnh 3D Google; quy ước three.js Euler YXZ, nhìn −Z, fov dọc, toạ độ cảnh)
// → chieu(P) = điểm ảnh [u, v] của điểm cảnh P trên khung W×H; tia(u, v) = hướng nhìn qua điểm ảnh. Không phụ thuộc cỡ ảnh lúc định vị (fov dọc, cùng tỉ lệ khung).
export function mayAnh(c, W, H) {
  const [cy, sy, cp, sp, cr, sr] = [Math.cos(c.yaw), Math.sin(c.yaw), Math.cos(c.pitch), Math.sin(c.pitch), Math.cos(c.roll), Math.sin(c.roll)];
  const nhan = (A, B) => A.map((h) => [0, 1, 2].map((j) => h[0] * B[0][j] + h[1] * B[1][j] + h[2] * B[2][j]));
  const R = nhan(nhan([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]], [[1, 0, 0], [0, cp, -sp], [0, sp, cp]]), [[cr, -sr, 0], [sr, cr, 0], [0, 0, 1]]);
  const f = (H / 2) / Math.tan(c.fov * Math.PI / 360), O = [c.x, c.y, c.z];
  return { O, f,
    chieu: (P) => { const d = [P[0] - O[0], P[1] - O[1], P[2] - O[2]], q = [0, 1, 2].map((j) => R[0][j] * d[0] + R[1][j] * d[1] + R[2][j] * d[2]); return [W / 2 + f * q[0] / -q[2], H / 2 - f * q[1] / -q[2]]; },
    tia: (u, v) => { const a = [(u - W / 2) / f, -(v - H / 2) / f, -1]; return R.map((h) => h[0] * a[0] + h[1] * a[1] + h[2] * a[2]); } };
}

// THÁP GÓC THEO TIA CAMERA (anh 21/11/2026 "ko chắp vá, làm thành chuẩn"): mỗi hàng điểm ảnh của thapGoc → cao độ TUYỆT ĐỐI bằng tia từ camera ảnh chính.
// Mép ngang một vòng tròn / bát giác (gờ, vành, chân nón, đỉnh / bậu cửa) thấy trên ảnh là điểm PHÍA TRƯỚC vòng (gần máy hơn trục một bán kính) → tìm cao độ h để
// điểm trục + r·(hướng về máy) chiếu đúng hàng đó; mũi nón / bầu / thánh giá / mũi con-xon nằm trên trục (r = 0), mũi nón đo riêng từng tháp trên trục của nó.
// Bề ngang [trái, phải] ở hàng đo → góc ngang α giữa hai tia → bán kính tròn D·sin(α/2) → đỉnh bát giác 2r/(1 + cos 22,5°) (nhìn chéo, giữa cạnh và góc).
// tam = { id: [x, z] } tâm thân tháp (mặt bằng OSM). Thay thước tuyến tính + hệ số phoiCanh gõ tay (#1649): thước đó chỉ đúng trên mặt tường, tháp treo nhô ra trước.
export function thapTheoTia(bo, tam) {
  const G = bo.thapGoc, c = bo.anh?.camera, Tia = G?.tia; if (!G || !c || !Tia || !tam[Tia.thap]) return null;
  const M = mayAnh(c, bo.anh.rong, bo.anh.cao), K = Math.cos(Math.PI / 8);
  const ve = ([x, z]) => { const dx = M.O[0] - x, dz = M.O[2] - z, D = Math.hypot(dx, dz); return { x, z, D, ux: dx / D, uz: dz / D }; };
  const caoTai = (A, v, r = 0) => { let a = -100, b = 300; const P = [A.x + A.ux * r, 0, A.z + A.uz * r]; // hàng ảnh tăng khi hạ thấp → chia đôi
    for (let i = 0; i < 60; i++) { P[1] = (a + b) / 2; if (M.chieu(P)[1] > v) a = P[1]; else b = P[1]; } return P[1]; };
  const gocNgang = (u1, u2, v) => { const p = M.tia(u1, v), q = M.tia(u2, v); return Math.abs(Math.atan2(p[0] * q[2] - p[2] * q[0], p[0] * q[0] + p[2] * q[2])); };
  const A = ve(tam[Tia.thap]), H = Tia.hangRong || {};
  const rTron = (k) => G.rong?.[k] && H[k] != null ? A.D * Math.sin(gocNgang(G.rong[k][0], G.rong[k][1], H[k]) / 2) : null, dinh = (rt) => rt == null ? null : 2 * rt / (1 + K);
  const rThan = dinh(rTron('than')), rVanh = dinh(rTron('vanh')), rRang = dinh(rTron('rang')), rChop = dinh(rTron('chop'));
  const truoc = (R) => R == null ? 0 : R * (1 + K) / 2, Y = (v, R) => caoTai(A, v, truoc(R)); // mép trước bát giác ≈ giữa cạnh và góc
  const mui = Tia.muiChop.filter(([id]) => tam[id]).map(([id, v]) => caoTai(ve(tam[id]), v)), chop = mui.reduce((s, y) => s + y, 0) / mui.length;
  return { ids: G.ids, chop, muiTung: Object.fromEntries(Tia.muiChop.filter(([id]) => tam[id]).map(([id], i) => [id, mui[i]])),
    bau: Tia.bau && Tia.bau.map((v) => Y(v)), thapGia: Tia.thapGia != null ? Y(Tia.thapGia) : null,
    chanChop: Y(G.chanChop, rChop), dinhRang: Y(G.dinhRang, rRang), dinhThan: Y(G.dinhThan, rVanh), frieze: G.frieze.map((v) => Y(v, rThan)),
    tang: G.tang.map((t) => ({ dinh: Y(t.dinh, rThan), bau: Y(t.bau, rThan), w: (A.D - truoc(rThan)) * gocNgang(t.o[0], t.o[1], (t.dinh + t.bau) / 2) })),
    go: G.go.map((g) => g.map((v) => Y(v, rThan))), rang: G.rang.map((v) => Y(v, rThan)), chanThan: Y(G.chanThan, rThan), mui: Y(G.mui), rThan, rVanh, rRang, rChop, xa: A.D };
}

// MẶT PALAS HƯỚNG SÂN TRÊN: hai bức tranh tường (thánh George trái, Đức Mẹ Bavaria phải — cắt từ ảnh Commons CC BY-SA 4.0, Naturliebhaberin) ở tầng trên
// sát chân đầu hồi, ban công đá giữa mặt (sàn + lan can + con-xon đỡ). Bố cục theo ảnh "Oberer Schlosshof Neuschwanstein". tuong = { x1, z1, x2, z2, y1 }
// UV THEO MÉT cho lưới đã đặt vào thế giới (vân đá dùng chung với tường: 512 px = coi m): chiếu theo trục pháp tuyến trội của từng mặt tam giác
// (mặt đứng → ngang + cao, mặt nằm → x + z) — gờ, mảng nổi, thân tháp bát giác mang đúng hàng đá như tường, không kéo giãn
export function uvMet(THREE, g, coi = 4) {
  const p = g.attributes.position, n = p.count, uv = new Float32Array(n * 2), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (let i = 0; i + 2 < n; i += 3) {
    a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1); c.fromBufferAttribute(p, i + 2); const N = b.clone().sub(a).cross(c.clone().sub(a));
    const ax = Math.abs(N.x), ay = Math.abs(N.y), az = Math.abs(N.z);
    for (let k = 0; k < 3; k++) { const x = p.getX(i + k), y = p.getY(i + k), z = p.getZ(i + k);
      const [u, v] = ay > ax && ay > az ? [x, z] : ax > az ? [z, y] : [x, y]; uv[(i + k) * 2] = u / coi; uv[(i + k) * 2 + 1] = v / coi; }
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return g;
}
// vật liệu đá có vân (vanDa = { map, bump } của tex.js, chung với tường) — không có vân thì màu trơn như cũ
const vlDa = (THREE, mau, vanDa, ro = 0.8) => new THREE.MeshStandardMaterial({ color: mau, roughness: ro, ...(vanDa ? { map: vanDa.map, bumpMap: vanDa.bump, bumpScale: 1.5 } : {}) });

// CỤM CỬA DỰNG TAY KHỚP SỔ ĐO (anh 21/11/2026 "hệ thống tự đo và điều chỉnh mô hình cho khớp ảnh"): bố cục mặt Palas đo tay trên MỘT ảnh; sổ đo = lỗ thấy trên
// ≥ 2 ảnh. Lỗ sổ đo nằm trong tầm một cụm (chồng đứng ≥ 50 %, tâm trong mép cụm ± một bước) thì cụm theo sổ: số ô, tâm, bề rộng ô, bước, bậu, cao ô — lấy từ lỗ.
// Cần ≥ 2 lỗ cho cụm nhiều ô (một lỗ chưa đủ biết nhịp). Trước: cụm tay rộng hơn thật (hai cụm biên lấn ra sau tháp góc), sổ ô cửa ghi CẢ cụm nên mọi lỗ đo
// trong đó bị loTrung bỏ — bên kiểm báo THIẾU 16 lỗ qua mọi lần đo, không gì sửa được. cums: [{ s, y, h, n, w, buoc }] · los: [{ s0, s1, y0, y1 }] (cùng trục s)
export function khopCum(cums, los) {
  // gộp lỗ cùng một ô: mỗi ảnh đo lệch nhau vài tấc và có ảnh chỉ thấy nửa trên / nửa dưới ô (mạch ngang ở song cửa) → chồng ngang ≥ 25 % bề hẹp
  // và hở đứng ≤ 0,3 m là CÙNG một ô (hai ô thật cạnh nhau luôn cách nhau cột đá, không bao giờ chồng ngang). Trước: chỉ gộp khi chồng ≥ 50 % và chồng đứng > 0
  // → nửa trên + nửa dưới một ô thành hai lỗ, cụm "tầng trệt giữa" ra 4 ô cao 1,14 m (thật ~2,1 m)
  const gop = [], chongNgang = (g, l) => Math.min(g.s1, l.s1) - Math.max(g.s0, l.s0), chongDung = (g, l) => Math.min(g.y1, l.y1) - Math.max(g.y0, l.y0);
  for (const l of [...los].sort((a, b) => a.s0 - b.s0)) { const q = gop.find((g) => chongNgang(g, l) > 0.25 * Math.min(g.s1 - g.s0, l.s1 - l.s0) && chongDung(g, l) > -0.3);
    if (q) { q.s0 = Math.min(q.s0, l.s0); q.s1 = Math.max(q.s1, l.s1); q.y0 = Math.min(q.y0, l.y0); q.y1 = Math.max(q.y1, l.y1); } else gop.push({ ...l }); }
  const cua = cums.map(() => []);
  for (const l of gop) { const sc = (l.s0 + l.s1) / 2; let best = -1, kc = Infinity;
    cums.forEach((c, i) => { const nua = ((c.n - 1) * c.buoc + c.w) / 2, dung = Math.min(l.y1, c.y + c.h) - Math.max(l.y0, c.y);
      if (dung < 0.5 * Math.min(l.y1 - l.y0, c.h) || Math.abs(sc - c.s) > nua + c.buoc) return; if (Math.abs(sc - c.s) < kc) { kc = Math.abs(sc - c.s); best = i; } });
    if (best >= 0) cua[best].push(l); }
  const trung = (a) => { const b = [...a].sort((x, y) => x - y), m = b.length >> 1; return b.length % 2 ? b[m] : (b[m - 1] + b[m]) / 2; };
  // tách lỗ rộng: dò ảnh có lúc nuốt hai ô liền (cột giữa mảnh, khuất bóng) thành một lỗ → bề rộng ô = trung vị các lỗ hẹp, lỗ rộng hơn 1,6 lần
  // chia đều theo bước (ô + cột của cụm); lỗ mảnh dưới 0,6 bề ô tay (ảnh chỉ thấy một khe) vẫn là một ô nhưng không làm thước đo bề rộng. Trước: tầng trệt trái ra 2 ô rộng 0,98 m (thật 3 ô ~0,6 m)
  const tach = (ls, c) => { const ws = ls.map((l) => l.s1 - l.s0).filter((w) => w >= 0.6 * c.w), hep = Math.min(...ws), wp = ws.length ? trung(ws.filter((w) => w <= 1.4 * hep)) : c.w, g = Math.max(0.08, c.buoc - c.w), ra = [];
    for (const l of ls) { const W = l.s1 - l.s0, k = W > 1.6 * wp ? Math.max(2, Math.round((W + g) / (wp + g))) : 1, wo = (W - (k - 1) * g) / k;
      for (let j = 0; j < k; j++) ra.push({ ...l, s0: l.s0 + j * (wo + g), s1: l.s0 + j * (wo + g) + wo, tach: k > 1 }); }
    return ra; };
  // lỗ chỉ thấy MỘT PHẦN ô (lan can ban công / mép mái che, thấp hơn 0,8 cao ô tay) không được làm ô ngắn lại: ô thật ≥ phần thấy → hợp với khung tay.
  // Trước: cửa ra ban công (tay 2,86 m) thấy phần trên 0,9 m trên ảnh → co còn 0,96 m, phần dưới thành tường
  const caoDu = (c, y, h) => h >= 0.8 * c.h ? [y, h] : ((a, b) => [a, b - a])(Math.min(y, c.y), Math.max(y + h, c.y + c.h));
  return cums.map((c, i) => { if (!cua[i].length) return { ...c, khop: 0 }; let ls = tach(cua[i], c).sort((a, b) => a.s0 - b.s0);
    // CÙNG HÀNG: lỗ của cụm phải chung một hàng ô — lỗ lệch hẳn hàng (chồng đứng < 30 % với hàng trung vị) là chi tiết khác lọt vào tầm (mép tranh, lan can)
    const ym0 = trung(ls.map((l) => l.y0)), ym1 = trung(ls.map((l) => l.y1)); ls = ls.filter((l) => Math.min(l.y1, ym1) - Math.max(l.y0, ym0) >= 0.3 * Math.min(l.y1 - l.y0, ym1 - ym0));
    // BÙ Ô KHUẤT: thấy 2+ ô nhưng ít hơn số ô tay, và tâm các ô thấy rơi đúng lưới bước = khoảng hai ô biên / (n tay − 1) (bước trong 0,6–1,6 bước tay) → ô khuất
    // ở mắt lưới còn trống được thêm (không làm thước bề rộng). Trước: cửa ban công thấy hai ô biên → dựng 2 ô cách 2,5 m, ô giữa mất
    if (ls.length >= 2 && ls.length < c.n) { const tm = ls.map((l) => (l.s0 + l.s1) / 2), b = (tm.at(-1) - tm[0]) / (c.n - 1), w0 = trung(ls.map((l) => l.s1 - l.s0)), j = tm.map((t) => (t - tm[0]) / b);
      if (b >= 0.6 * c.buoc && b <= 1.6 * c.buoc && b >= w0 + 0.08 && j.every((v) => Math.abs(v - Math.round(v)) < 0.2)) { const co = new Set(j.map(Math.round));
        for (let k = 0; k < c.n; k++) if (!co.has(k)) { const t = tm[0] + k * b; ls.push({ s0: t - w0 / 2, s1: t + w0 / 2, y0: ym0, y1: ym1, tach: true, bu: true }); }
        ls.sort((a, b2) => a.s0 - b2.s0); } }
    // cụm nhiều ô mà ảnh chỉ thấy rõ MỘT ô (ô kia khuất cột / bóng): một lỗ chưa đủ biết nhịp nhưng đủ biết CHỖ → giữ số ô + bước tay, dời cả cụm cho ô tay
    // gần nhất trùng tâm lỗ, bậu / cao / bề ô lấy từ lỗ. Trước: bỏ khớp → cụm nằm nguyên chỗ tay (cặp thấp trái lệch 0,9 m), lỗ thật bị loTrung coi là trùng → THIẾU mãi
    if (!ls.length) return { ...c, khop: 0 };
    if (c.n > 1 && ls.length < 2) { const l = ls[0], sc = (l.s0 + l.s1) / 2, o0 = c.s - (c.n - 1) * c.buoc / 2;
      const j = Math.max(0, Math.min(c.n - 1, Math.round((sc - o0) / c.buoc))), w = Math.min(1.6, Math.max(0.25, l.s1 - l.s0 >= 0.6 * c.w ? l.s1 - l.s0 : c.w));
      const [y, h] = caoDu(c, l.y0, l.y1 - l.y0); return { ...c, w, buoc: Math.max(c.buoc, w + 0.08), s: c.s + (sc - (o0 + j * c.buoc)), y, h, khop: 1, neo: true, los: ls }; }
    const caoNhat = Math.max(...ls.map((l) => l.y1 - l.y0)), du = ls.filter((l) => l.y1 - l.y0 >= 0.75 * caoNhat); // lỗ chỉ thấy một phần ô không quyết bậu / cao ô
    const tam = ls.map((l) => (l.s0 + l.s1) / 2), n = ls.length, w = Math.min(1.6, Math.max(0.25, trung(((m) => m.length ? m : ls)(ls.filter((l) => !l.tach && l.s1 - l.s0 >= 0.6 * c.w)).map((l) => l.s1 - l.s0))));
    const buoc = n > 1 ? Math.max(w + 0.08, (tam.at(-1) - tam[0]) / (n - 1)) : c.buoc, [y, h] = caoDu(c, trung(du.map((l) => l.y0)), trung(du.map((l) => l.y1 - l.y0)));
    return { ...c, n, w, buoc, s: (tam[0] + tam.at(-1)) / 2, y, h, khop: ls.filter((l) => !l.bu).length, los: ls }; });
}
export function datMatPalas({ THREE, mergeGeometries, tuong, tranh = {}, vanDa = null, vanKhoi = null, doSo = [], nguong = {} }) {
  const { x1, z1, x2, z2, y1 } = tuong, L = Math.hypot(x2 - x1, z2 - z1), ux = (x2 - x1) / L, uz = (z2 - z1) / L, nx = uz, nz = -ux;
  const mx = (x1 + x2) / 2, mz = (z1 + z2) / 2, quay = Math.atan2(nx, nz), ra = [];
  const DA = vlDa(THREE, '#f3eee4', vanDa), DA_KHOI = vlDa(THREE, '#f3eee4', vanKhoi || vanDa);
  // khối cùng vật liệu gộp thành MỘT lưới lúc cuối (diềm răng cưa đầu hồi có vài chục khối nhỏ — để riêng thì mỗi khối một lệnh vẽ); tranh giữ lưới riêng
  const gom = new Map();
  const dat = (m, s, y, ra_) => { m.position.set(mx + ux * s + nx * ra_, y, mz + uz * s + nz * ra_); m.rotation.y = quay; m.castShadow = false; m.receiveShadow = true;
    if (m.material.userData.rieng) { ra.push(m); return m; } m.updateMatrix(); const g = (m.geometry.index ? m.geometry.toNonIndexed() : m.geometry).applyMatrix4(m.matrix);
    if (m.material.map) uvMet(THREE, g); else if (g.attributes.uv) g.deleteAttribute('uv'); // đá có vân: UV theo mét trong thế giới; còn lại bỏ UV cho gộp được
    if (!gom.has(m.material)) gom.set(m.material, []); gom.get(m.material).push(g); return m; };
  const TOI = danTuong(new THREE.MeshStandardMaterial({ color: '#1b1f27', roughness: 0.6 }));
  const cuaSo = []; // ô cửa của mặt này (toạ độ thế giới) — ns.js dùng cho mở cửa trèo vào
  // lòng cửa: ảnh thật nhìn từ sân là ô SẪM sâu (kính chì trong hốc tường, cột trắng nổi trên nền tối) — kính sáng trước đây đọc như sơn phẳng
  const KINH = danTuong(new THREE.MeshStandardMaterial({ color: '#343a43', roughness: 0.22, metalness: 0.35, emissive: '#0c0f13' }));
  // vien (kiểm chồng lấn): rong đã gồm trụ hai bên nên cụm có vòm khai ngang 0 (main 280167213: viền mặc định 0,25 m báo nhầm hai cửa đôi sát nhau); cụm có vòm lớn → bề ngang c.rong đã là mép ngoài vòm, đỉnh vòm cao hơn đỉnh ô (vomDinh − h); cụm không vòm → bậu nhô 0,1 m, vòm nhỏ từng ô ~0,2 m
  const cum = (o, s, y, z = 0) => { const c = nhomCua(THREE, { k: 0.23, cot: 0.125, ...o }), coVom = o.vom !== false;
    cuaSo.push({ x: mx + ux * s, y, z: mz + uz * s, nx, nz, nua: c.rong / 2, cao: o.h, ten: 'Palas', vien: coVom && o.vomR ? { ngang: 0, tren: Math.max(0.2, (o.vomDinh ?? o.h) - o.h) } : coVom ? { ngang: 0, tren: 0.6 } : { ngang: 0.1, tren: 0.2 } }); for (const g of c.da) dat(new THREE.Mesh(g, DA), s, y, z); for (const g of c.bong) dat(new THREE.Mesh(g, BONG), s, y, z); for (const g of c.toi) dat(new THREE.Mesh(g, KINH), s, y, z); };
  // BỐ CỤC lấy TỪ TỆP ĐO ẢNH (tuong.bo = quyDoiMat(du-lieu/neuschwanstein-mat-palas-san.json)): x sang phải ảnh → s = C − x (trục x cục bộ của khung ngược ux:
  // bên trái ảnh là phía +s), duoi dưới mái → y = y1 − duoi. Mặt chạy từ tháp góc tới tháp góc = chân đầu hồi (hoi.sA → sB), tâm C.
  const C = tuong.hoi ? (tuong.hoi.sA + tuong.hoi.sB) / 2 : 0, RONG = tuong.hoi ? tuong.hoi.sB - tuong.hoi.sA : L, bo = tuong.bo;
  // GỜ / PHÀO / HOA VĂN (anh 21/11/2026 "các chi tiết như gờ, phào, hoa văn chưa thấy có"): trước là hộp 0,2 m cùng màu tường, không bóng → nhìn từ sân là mất.
  // Nay: gờ sa thạch (màu khác tường như ảnh), mặt cắt phào (mặt đứng + vát dưới), dải bóng mờ dưới mỗi gờ (máy không đổ bóng — bóng vẽ sẵn, gộp một lưới, không tốn lệnh vẽ thêm)
  const SA = vlDa(THREE, '#e0d2ae', vanDa, 0.75);
  // mọi chi tiết nổi đi qua bộ hoa văn chung (hoavan.js): giỏ da → đá tường, vien → sa thạch, toi → lòng tối, bong → bóng vẽ sẵn (gộp một lưới)
  const HV = boHoaVan(THREE), BONG = vlBong(THREE), VL_GIO = { da: DA, vien: SA, toi: TOI, bong: BONG };
  const datB = (B, s, y, z = 0, vl = VL_GIO) => { for (const [ten, ds] of Object.entries(B)) for (const g of ds) dat(new THREE.Mesh(g, vl[ten]), s, y, z); };
  // VẬT CHE (ban công): đá y như tường nhưng vật liệu riêng mang cờ che (gộp riêng một lưới, +1 lệnh vẽ) — lượt mặt nạ vật che của máy đo mặt đọc cờ này
  const DA_CHE = DA.clone(); DA_CHE.userData.che = true; const VL_CHE = { ...VL_GIO, da: DA_CHE };
  const phao = (x, rong, y, cao, nho, z0 = 0) => { const B = HV.xo(); HV.phao(B, { rong, cao, nho }); datB(B, C - x, y, z0); }; // y = tâm gờ
  // mảng nổi chứa điểm (x sang phải ảnh, yr = độ cao so với chân đầu hồi) → độ nổi (cửa, tranh, cửa tròn nằm trên mảng phải đẩy ra theo)
  const noiTai = (x, yr) => { let n = 0; for (const o of bo?.oNoi || []) if (x >= o.x0 - 0.02 && x <= o.x1 + 0.02 && yr >= o.chan && (yr <= o.vai || o.u.some((u) => Math.abs(x - u.x) <= u.r && yr <= u.tam + u.r))) n = Math.max(n, o.noi); return n; };
  if (!bo) console.warn('[mattien] thiếu tệp bố cục mặt Palas — không dựng chi tiết mặt'); else {
    for (const t of bo.tranh) {
      const tx = tranh[t.ten]; if (!tx) continue;
      const vl = new THREE.MeshStandardMaterial({ map: tx, roughness: 0.9, emissive: '#ffffff', emissiveMap: tx, emissiveIntensity: 0.18 }); vl.userData.rieng = true; vl.userData.che = true; // che: máy đo mặt (so-anh-that lượt mặt nạ vật che) biết chỗ này là tranh, mảng tối trong tranh không phải cửa thiếu · tranh tường hơi sáng hơn đá như ảnh · lưới riêng (không gộp)
      dat(new THREE.Mesh(new THREE.PlaneGeometry(t.rong, t.cao), vl), C - t.x, y1 - t.duoi - t.cao / 2, 0.03 + noiTai(t.x, -t.duoi - t.cao / 2));
    }
    // lỗ sổ đo trên mặt này → trục s của khung (tâm mặt, theo ux); cụm tay khớp theo (khopCum)
    const NG = { ...NGUONG_DO, ...nguong }, los = [];
    for (const c of doSo) if (c?.loai === 'lo' && c.cua !== 'cua_vao') for (const d of c.doan || []) { if (!loDuCo(c, d, NG) || !d.u || !d.n) continue;
      const tc = (d.t0 + d.t1) / 2, r = d.ra || 0, px = d.a0[0] + d.u[0] * tc + d.n[0] * r, pz = d.a0[1] + d.u[1] * tc + d.n[1] * r, sc = (px - mx) * ux + (pz - mz) * uz, nw = Math.min(c.w ?? (d.t1 - d.t0), d.t1 - d.t0) / 2;
      los.push({ s0: sc - nw, s1: sc + nw, y0: c.y0 ?? c.y, y1: c.y1 ?? c.y }); }
    const tay = [...bo.cum.map((c) => ({ c, s: C - c.x, y: y1 - c.duoi, h: c.h, n: c.n, w: c.w, buoc: c.buoc })), ...bo.cuaDon.map((c) => ({ c, don: true, s: C - c.x, y: y1 - c.duoi, h: c.h, n: 1, w: c.w, buoc: c.w + 0.2 }))];
    const kq = khopCum(tay, los); cuaSo.los = los.map((l) => [l.s0, l.s1, l.y0, l.y1].map((v) => +v.toFixed(2))); cuaSo.khop = kq.map((k) => ({ ten: k.c.ten, khop: k.khop, truoc: { n: k.c.n ?? 1, s: +(C - k.c.x).toFixed(2), w: k.c.w }, sau: { n: k.n, s: +k.s.toFixed(2), w: +k.w.toFixed(2), buoc: +k.buoc.toFixed(2), y: +k.y.toFixed(2), h: +k.h.toFixed(2) }, truocYH: [+k.c.duoi?.toFixed?.(2), k.c.h], lo: (k.los || []).map((l) => [l.s0, l.s1, l.y0, l.y1].map((v) => +v.toFixed(2))) }));
    for (const k of kq) { const c = k.c, xA = C - k.s; // x ảnh của tâm sau khớp (noiTai đọc theo x ảnh)
      if (k.don) { cum({ n: k.n, w: k.w, h: k.h, k: k.buoc - k.w, vom: false, cot: 0.08 }, k.s, k.y); continue; }
      const tl = k.khop ? ((k.n - 1) * k.buoc + k.w) / ((c.n - 1) * c.buoc + c.w) : 1; // vòm lớn bao cụm co giãn theo bề ngang mới; đỉnh vòm giữ khoảng hở trên đỉnh ô
      cum({ n: k.n, w: k.w, h: k.h, k: k.buoc - k.w, cot: Math.min(0.13, (k.buoc - k.w) * 0.45), vomR: c.vomR != null ? c.vomR * tl : c.vomR, vomDinh: c.vomDinh != null ? c.vomDinh + (k.h - c.h) : c.vomDinh, ...(c.khongVom ? { vom: false } : {}) }, k.s, k.y, noiTai(xA, k.y - y1 + k.h / 2)); }
    for (const d of bo.go) { // gờ liền cả mặt (tháp tới tháp) hoặc từng đoạn (bệ dưới từng cụm cửa); gờ nằm trên mảng nổi thì nhô từ mặt mảng
      if (!d.doan) phao(0, RONG, y1 - d.duoi, d.cao, d.nho); else for (const o of d.doan) phao(o.x, o.rong, y1 - o.duoi, d.cao, d.nho, noiTai(o.x, -o.duoi));
    }
    for (const o of bo.oNoi) { // mảng tường nổi xếp bậc: vai phẳng, đỉnh là các u tròn — đùn đúng hình đo trên ảnh, nổi o.noi
      const sh = new THREE.Shape(); sh.moveTo(o.x0, o.chan); sh.lineTo(o.x0, o.vai);
      for (const u of [...o.u].sort((p, q) => p.x - q.x)) { const tam = Math.max(u.tam, o.vai); sh.lineTo(u.x - u.r, o.vai); sh.lineTo(u.x - u.r, tam); sh.absarc(u.x, tam, u.r, Math.PI, 0, true); sh.lineTo(u.x + u.r, o.vai); }
      sh.lineTo(o.x1, o.vai); sh.lineTo(o.x1, o.chan); sh.lineTo(o.x0, o.chan);
      // ảnh thật (anh khoanh 21/11/2026): mảng nổi là ĐÁ KHỐI mạch sáng trên nền đầu hồi trơn, mép u tròn sắc nhờ bóng. Trước: cùng vân tường + hộp 0,1 m cạnh vuông,
      // nhìn gần thẳng mặt thì mặt bên ~1 px, bóng lệch nằm sau mảng → vô hình. Nay: vân đá khối riêng + VÁT cạnh (mặt vát bắt sáng khác mặt tường) + viền bóng ngoài mép
      const vat = Math.min(0.04, o.noi * 0.4);
      dat(new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: o.noi - vat, bevelEnabled: true, bevelThickness: vat, bevelSize: vat, bevelOffset: -vat, bevelSegments: 2, curveSegments: 8 }), DA_KHOI), C, y1, 0);
      dat(new THREE.Mesh(HV.vienBong(sh, { yBo: o.chan }), BONG), C, y1, 0.012);
    }
    for (const o of bo.oTron) { // cửa sổ tròn + lỗ tròn mù: lòng tối, vành sa thạch — đúng chỗ, đúng cỡ đo trên ảnh
      const z = noiTai(o.x, o.y), s = C - o.x, yy = y1 + o.y;
      { const B = HV.xo(); HV.vongTron(B, { r: o.r + 0.04, day: o.cua ? 0.2 : 0.1, nho: o.cua ? 0.14 : 0.08 }); datB(B, s, yy, z); }
      dat(new THREE.Mesh(new THREE.CircleGeometry(o.r, o.cua ? 18 : 12), o.cua ? KINH : TOI), s, yy, z + 0.01);
    }
    const b = bo.banCong;
    if (b) { // sàn, lan can, tay vịn, hai đầu, con-xon đỡ — theo hộp đo trên ảnh; ảnh thật: lan can là dãy Ô LÕM có khung, con-xon mặt cắt chữ S (bộ hoa văn)
      const yS = y1 - b.duoiSan, day = b.duoiDay - b.duoiSan, lc = b.duoiSan - b.duoiLanCan, cx = b.duoiConXon - b.duoiDay, s0 = C - b.x, B = HV.xo();
      dat(new THREE.Mesh(new THREE.BoxGeometry(b.rong, day, 1.2), DA_CHE), s0, yS - day / 2, 0.6);
      HV.phao(B, { rong: b.rong + 0.1, cao: day, nho: 0.08, y: yS - day / 2, z: 1.2, ten: 'da' });          // mép sàn có phào
      dat(new THREE.Mesh(new THREE.BoxGeometry(b.rong, lc, 0.14), DA_CHE), s0, yS + lc / 2, 1.13);
      HV.phao(B, { rong: b.rong + 0.18, cao: 0.12, nho: 0.3, y: yS + lc, z: 1.0, ten: 'da' });            // tay vịn = phào đỉnh lan can
      for (const k of [-1, 1]) dat(new THREE.Mesh(new THREE.BoxGeometry(0.14, lc, 1.2), DA_CHE), s0 + k * (b.rong / 2 - 0.07), yS + lc / 2, 0.6);
      const nCx = Math.max(2, Math.round(b.rong / 1.1)), buoc = b.rong / nCx;
      for (let i = 0; i < nCx; i++) { const xi = -b.rong / 2 + (i + 0.5) * buoc;
        HV.conXon(B, { rong: 0.26, cao: cx, nho: 1.0, x: xi, y: yS - day, ten: 'da' });
        HV.khungLom(B, { w: buoc - 0.12, h: lc - 0.16, vien: 0.08, nho: 0.05, x: xi, y: yS + lc / 2 - 0.02, z: 1.2, ten: 'da' }); } // ô lan can thẳng hàng con-xon
      datB(B, s0, 0, 0, VL_CHE);
    }
    const g = bo.cong;
    if (g && Number.isFinite(tuong.cong?.s)) { // CỔNG ĐẦU CẦU THANG (góp ý #1644): khung sa thạch nhô ra, lòng cửa vòm, cánh gỗ, hai cột, vòm viền, diềm răng, gờ mái
      const GO = new THREE.MeshStandardMaterial({ color: '#4a3526', roughness: 0.7 });
      const s0 = tuong.cong.s, y0 = y1 - g.duoiNguong, K = g.rongKhung, Wc = g.rongCua, yV = g.cua - Wc / 2, NHO = 0.45;
      const vien = new THREE.Shape(); vien.moveTo(-K / 2, 0); vien.lineTo(K / 2, 0); vien.lineTo(K / 2, g.khung); vien.lineTo(-K / 2, g.khung); vien.lineTo(-K / 2, 0);
      const lo = new THREE.Path(); lo.moveTo(-Wc / 2, 0); lo.lineTo(-Wc / 2, yV); lo.absarc(0, yV, Wc / 2, Math.PI, 0, true); lo.lineTo(Wc / 2, 0); lo.lineTo(-Wc / 2, 0); vien.holes.push(lo);
      dat(new THREE.Mesh(new THREE.ExtrudeGeometry(vien, { depth: NHO, bevelEnabled: false, curveSegments: 10 }), SA), s0, y0, 0);
      const canh = new THREE.Shape(); canh.moveTo(-Wc / 2, 0); canh.lineTo(Wc / 2, 0); canh.lineTo(Wc / 2, yV); canh.absarc(0, yV, Wc / 2, 0, Math.PI, false); canh.lineTo(-Wc / 2, 0);
      dat(new THREE.Mesh(new THREE.ShapeGeometry(canh, 10), GO), s0, y0, 0.06);
      for (const k of [-1, 1]) { // cột nhỏ hai bên lòng cửa: thân + đầu cột + chân cột
        dat(new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, yV - 0.3, 10), SA), s0 + k * (Wc / 2 + 0.17), y0 + 0.12 + (yV - 0.3) / 2, NHO + 0.06);
        dat(new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.2, 0.34), SA), s0 + k * (Wc / 2 + 0.17), y0 + yV - 0.08, NHO + 0.06);
        dat(new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.12, 0.32), SA), s0 + k * (Wc / 2 + 0.17), y0 + 0.06, NHO + 0.06);
      }
      { const B = HV.xo(); HV.vomCuon(B, { R: Wc / 2 + 0.07, day: 0.22, nho: 0.12, n: 9, y: yV }); HV.phao(B, { rong: K + 0.3, cao: 0.26, nho: 0.3, y: g.khung - 0.13 }); datB(B, s0, y0, NHO); } // vòm xếp viên + gờ mái phào (bộ hoa văn)
      for (let q = -K / 2 + 0.2; q <= K / 2 - 0.15; q += 0.26) dat(new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.16, 0.12), SA), s0 + q, y0 + g.khung - 0.42, NHO + 0.06);
    }
  }
  // ĐẦU HỒI — tam giác thật lấy từ hình khối đã dựng (tuong.hoi = { sD, yD: đỉnh · sA, sB: hai chân · yC: chân }, s đo dọc tường từ giữa theo ux;
  // đỉnh không nhất thiết ở giữa bức tường): gờ sa thạch viền hai mép, bệ + tượng sư tử trên đỉnh (mảng nổi, cửa tròn, lỗ tròn: tệp đo ảnh, khối bo ở trên) — như ảnh
  // chân hai mép mA / mB (đo trên ảnh: tiLe.hoiMep, ns.js) có thể khác sA / sB (tháp tới tháp = bề ngang bố cục mặt) — không có thì trùng
  const hoi = tuong.hoi || (tuong.y2 > y1 + 4 ? { sD: 0, yD: tuong.y2, sA: -L / 2, sB: L / 2, yC: y1 } : null);
  if (hoi && hoi.yD > hoi.yC + 4) {
    const { sD, yD, yC } = hoi, sA = hoi.mA ?? hoi.sA, sB = hoi.mB ?? hoi.sB, H = yD - yC;
    // thân tường chắn: tam giác đá đặc dày 0,6 m sau mặt tường — đỉnh hồi theo tia camera cao hơn nóc mái (đầu hồi kiểu tường chắn), hình khối chỉ có tam giác tới nóc
    { const sh = new THREE.Shape([new THREE.Vector2(-(sA - sD), yC - yD), new THREE.Vector2(-(sB - sD), yC - yD), new THREE.Vector2(0, 0)]);
      const g = new THREE.ExtrudeGeometry(sh, { depth: 0.6, bevelEnabled: false }); g.translate(0, 0, -0.6); dat(new THREE.Mesh(g, DA), sD, yD, 0.01); }
    // diềm bậc / cửa tròn / lỗ tròn KHÔNG còn đoán theo tỉ lệ tam giác: mảng nổi + ô tròn đo trên ảnh (bo.oNoi, bo.oTron) dựng ở trên
    // gờ viền hai mép đầu hồi: trục x cục bộ của khung chạy NGƯỢC ux → góc nghiêng tính theo −Δs. Mặt TRÊN của gờ nằm đúng trên mép tam giác (hình khối = viền đo
    // chính thức, so-anh-that.py + DOM20 21/11/2026: gờ đặt nổi trên mép làm viền đầu hồi cao hơn thật cả dải) → tâm gờ hạ nửa bề dày theo phương vuông góc mép
    for (const sE of [sA, sB]) { const ds = sD - sE, dai = Math.hypot(ds, H), g = new THREE.BoxGeometry(dai, 0.36, 0.3); g.rotateZ(Math.atan2(H, -ds)); dat(new THREE.Mesh(g, SA), (sD + sE) / 2, yC + H / 2 - 0.18 * dai / Math.abs(ds), 0.15); }
    const DONG = new THREE.MeshStandardMaterial({ color: '#6d6a58', roughness: 0.5, metalness: 0.35 });
    dat(new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.9, 0.9), DA), sD, yD + 0.15, 0.1);
    dat(new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.14, 1.1), DA), sD, yD + 0.65, 0.1);
    const su = [[new THREE.CylinderGeometry(0.26, 0.36, 0.95, 8), 0, 1.15, -0.05], [new THREE.SphereGeometry(0.36, 10, 8), 0, 1.72, 0.08], [new THREE.SphereGeometry(0.22, 10, 8), 0, 1.75, 0.34],
      [new THREE.BoxGeometry(0.16, 0.12, 0.16), 0, 1.66, 0.52], [new THREE.CylinderGeometry(0.07, 0.08, 0.6, 6), -0.15, 0.97, 0.26], [new THREE.CylinderGeometry(0.07, 0.08, 0.6, 6), 0.15, 0.97, 0.26],
      [new THREE.BoxGeometry(0.7, 0.3, 0.75), 0, 0.82, -0.12]]; // thân ngồi, bờm, đầu, mõm, hai chân trước, đùi sau — mặt quay ra sân
    for (const [g, x, yy, z] of su) { g.translate(x, yy - 0.1, z + 0.1); dat(new THREE.Mesh(g, DONG), sD, yD, 0); }
  }
  for (const [vl, ds] of gom) { const m = new THREE.Mesh(mergeGeometries(ds), vl); m.castShadow = false; m.receiveShadow = true; ra.push(m); }
  ra.cua = cuaSo; return ra;
}

// ÁNH XẠ ẢNH CHỤP CHÉO → MẶT TƯỜNG (mặt dựng riêng ngoài Palas, du-lieu/<lâu>-mat-<tên>.json): ảnh chụp chéo nên tỉ lệ đổi dọc mặt (gần to, xa nhỏ).
// NGANG: s = (a·x + b) / (c·x + 1) — ảnh của một đường thẳng qua máy ảnh lỗ kim — khớp bình phương nhỏ nhất qua các mốc [x ảnh, s],
// rồi nắn phần dư tuyến tính từng khúc giữa hai mốc kề (mọi mốc đúng hẳn: tâm vòm cổng mô hình phải nằm đúng dưới cụm cửa trên cổng).
// ĐỨNG: hai đường ngang vẽ trên ảnh (gờ chia tầng ↔ yGo, mái hiên ↔ yMai), nội suy từng khúc theo x → y tuyệt đối theo tỉ lệ trên CỘT ảnh đó.
// → { s(x), y(x, yAnh), m(x0, x1): bề ngang mét, n: số mốc }
export function banDoMat(bo, { neo, yGo, yMai }) {
  const M = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], V = [0, 0, 0];
  for (const [x, s] of neo) { const r = [x, 1, -x * s]; for (let i = 0; i < 3; i++) { V[i] += r[i] * s; for (let j = 0; j < 3; j++) M[i][j] += r[i] * r[j]; } }
  const det = (m) => m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);
  const D = det(M); if (!(Math.abs(D) > 1e-12) || neo.length < 3) return null;
  const [a, b, c] = [0, 1, 2].map((j) => det(M.map((r, i) => r.map((v, k) => (k === j ? V[i] : v)))) / D);
  const f = (x) => (a * x + b) / (c * x + 1), du = neo.map(([x, s]) => [x, s - f(x)]).sort((p, q) => p[0] - q[0]);
  const noi = (ds, x) => { if (x <= ds[0][0]) return ds[0][1]; for (let i = 0; i + 1 < ds.length; i++) if (x <= ds[i + 1][0]) return ds[i][1] + (ds[i + 1][1] - ds[i][1]) * (x - ds[i][0]) / (ds[i + 1][0] - ds[i][0]); return ds.at(-1)[1]; };
  const s = (x) => f(x) + noi(du, x), go = (x) => noi(bo.mat.go, x), mai = (x) => noi(bo.mat.maiHien, x);
  return { s, y: (x, yy) => yGo + (go(x) - yy) / (go(x) - mai(x)) * (yMai - yGo), m: (x0, x1) => Math.abs(s(x1) - s(x0)), n: neo.length };
}

// mọi x ảnh mà datMatRieng đặt phần tử (cùng danh sách loại với hàm dưới) → nơi gọi lấy khoảng s phủ HẾT phần tử, không chỉ khoảng giữa các mốc ngang (góp ý #1655: cánh bắc ngoài mốc 752 bị bỏ)
export function xMatRieng(bo) {
  const xs = [], d = (a, k = 2) => { if (Array.isArray(a)) xs.push(...a.slice(0, k)); };
  for (const c of bo.cum || []) { for (const o of c.o) d(o); d(c.vom); d(c.mui); }
  for (const o of [...(bo.oTron || []), ...(bo.dongHo ? [bo.dongHo] : [])]) xs.push(o.x - o.r, o.x + o.r);
  for (const e of [...(bo.dieMVom || []), ...(bo.khungTam || []), ...(bo.be || [])]) xs.push(e.tu, e.den);
  for (const c of bo.cuaDi || []) { d(c.o); d(c.vom); d(c.vien); }
  for (const v of bo.vomMu || []) xs.push(v.x0, v.x1);
  if (bo.loGia) { d(bo.loGia.hop); d(bo.loGia.maiRong); }
  for (const t of bo.cauThang || []) { d(t.chan, 1); d(t.dinh, 1); d(t.chieuNghi); for (const q of t.lanCan || []) d(q, 1); }
  return xs.filter(Number.isFinite);
}

// MẶT DỰNG RIÊNG THEO ẢNH CHỤP (mặt Torbau hướng sân dưới, góp ý #1641): mọi chi tiết lấy từ tệp bố cục (điểm ảnh thô) qua banDoMat — không số đo trong mã.
// viTri(s, y) → { x, z, nx, nz, mat } điểm trên MẶT TƯỜNG NGOÀI CÙNG tại s, độ cao y (null: không có tường ở đó → bỏ, ghi vào boQua);
// datTai(x, z) → mặt đất. Trục x cục bộ = sang PHẢI trên ảnh (nhìn từ ngoài), y lên, z ra ngoài. → { ra: [Mesh], cua: [...], kk: [{ mat, loai, y, x, z }], boQua: [tên] }
export function datMatRieng({ THREE, mergeGeometries, bo, bd, viTri, datTai, nhe = false }) {
  const cb = (g) => { g = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'color'].includes(k)) g.deleteAttribute(k); return g; }; // color: chỉ giỏ bóng có
  const nhom = { da: [], kinh: [], go: [], mat: [], kim: [], mai: [], lom: [], bong: [] }, cua = [], kk = [], boQua = [];
  // đặt hình cục bộ g tại điểm p của mặt tường (gốc cục bộ ở độ cao y)
  const dat = (ten, g, p, y, ra = 0) => { g = cb(g); g.rotateY(Math.atan2(p.nx, p.nz)); g.translate(p.x + p.nx * ra, y, p.z + p.nz * ra); nhom[ten].push(g); };
  const hop = (w, h, d, x, y, z) => { const g = new THREE.BoxGeometry(Math.max(0.01, w), Math.max(0.01, h), Math.max(0.01, d)); g.translate(x, y, z); return g; };
  const vong = (r, ong, x, y, z, cung = Math.PI) => { const g = new THREE.TorusGeometry(r, ong, 4, nhe ? 8 : 16, cung); g.translate(x, y, z); return g; };
  // chi tiết nổi (vòm, diềm, khung ô, bệ, con-xon) đi qua bộ hoa văn chung hoavan.js — giỏ da / vien → đá, toi → kính tối, bong → bóng vẽ sẵn
  const HV = boHoaVan(THREE, { nhe }), GIO = { da: 'da', vien: 'da', toi: 'kinh', bong: 'bong' };
  const datB = (B, p, y = 0) => { for (const [ten, ds] of Object.entries(B)) for (const g of ds) dat(GIO[ten], g, p, y); };
  const tb = (a) => a.reduce((p, q) => p + q, 0) / a.length;
  const choTuong = (ten, s, y0, y1) => { const p = viTri(s, y0 + 0.05), q = viTri(s, y1 - 0.05); if (!p || !q) { boQua.push(ten); return null; } return p; };
  // CỤM CỬA: n ô vòm nhỏ (nhomCua); vom = viền đá lớn bao ngoài (cửa đơn tầng trệt / khối cổng), mui = vòm mù riêng từng ô (ba vòm trên cổng)
  for (const c of bo.cum || []) {
    const tam = c.o.map(([a, b]) => (a + b) / 2), xc = tb(tam), s = bd.s(xc), w = tb(c.o.map(([a, b]) => bd.m(a, b))), buoc = c.o.length > 1 ? bd.m(tam[0], tam.at(-1)) / (c.o.length - 1) : w + 0.2;
    const yB = bd.y(xc, c.bau), h = bd.y(xc, c.dinhO) - yB, coVom = !!c.vom, vomR = coVom ? bd.m(c.vom[0], c.vom[1]) / 2 : null, vomDinh = coVom ? bd.y(xc, c.vom[2]) - yB : null;
    const p = choTuong(c.ten, s, yB, yB + (coVom ? vomDinh : h)); if (!p) continue;
    const g = nhomCua(THREE, { n: c.o.length, w, h, k: Math.max(0.08, buoc - w), cot: Math.min(0.1, Math.max(0.05, (buoc - w) * 0.4)), vom: coVom, vomR, vomDinh, nhe });
    for (const q of g.da) dat('da', q, p, yB); for (const q of g.toi) dat('kinh', q, p, yB); for (const q of g.bong) dat('bong', q, p, yB);
    if (c.mui) { // vòm mù từng ô: vành đá đồng tâm với ô (cùng bước ô như nhomCua) + hai má, chân vòm ngang yM; bề ngang vòm đo trên ảnh (mui)
      const R = bd.m(c.mui[0], c.mui[1]) / c.o.length / 2, yM = bd.y(xc, c.mui[2]) - yB - R, b = w + Math.max(0.08, buoc - w);
      if (yM > 0.3) { const B = HV.xo(); for (let i = 0; i < c.o.length; i++) HV.vomCuon(B, { R: R - 0.26, day: 0.26, nho: 0.26, n: 7, cao: yM, x: (i - (c.o.length - 1) / 2) * b, y: yM }); datB(B, p, yB); } }
    const rong = g.rong; cua.push({ x: p.x, y: yB, z: p.z, nx: p.nx, nz: p.nz, nua: rong / 2, cao: h, ten: c.ten, mat: p.mat, vien: coVom ? { ngang: 0, tren: Math.max(0.2, vomDinh - h) } : { ngang: 0.1, tren: 0.25 } });
    c.o.forEach(([a, b]) => { const q = viTri(bd.s((a + b) / 2), yB + h / 2) || p; kk.push({ mat: p.mat, loai: 'cua_so', y: yB + h / 2, x: q.x, z: q.z }); });
  }
  // Ô TRÒN: vành đá + đĩa đá lõm (ảnh: ô tròn đặc, không phải cửa sổ)
  for (const o of bo.oTron || []) { const s = bd.s(o.x), y = bd.y(o.x, o.y), r = bd.m(o.x - o.r, o.x + o.r) / 2, p = choTuong(o.ten, s, y - r, y + r); if (!p) continue;
    { const B = HV.xo(); HV.vongTron(B, { r, day: Math.max(0.1, r * 0.32), nho: 0.12 }); datB(B, p, y); } const d = new THREE.CircleGeometry(r * 0.85, nhe ? 10 : 18); d.translate(0, 0, 0.015); dat('mat', d, p, y); kk.push({ mat: p.mat, loai: 'o_tron', y, x: p.x, z: p.z }); }
  // DIỀM VÒM NHỎ (cung Lombard): gờ trên + n vòm nhỏ cung lên + mấu rủ giữa hai vòm
  for (const d of bo.dieMVom || []) { const xc = (d.tu + d.den) / 2, s = bd.s(xc), L = bd.m(d.tu, d.den), yT = bd.y(xc, d.y0), yD = bd.y(xc, d.y1), H = yT - yD, p = choTuong(d.ten, s, yD, yT); if (!p || !(H > 0.05)) continue;
    const B = HV.xo(); HV.dieuVom(B, { L, H, n: d.n, nho: 0.12, day: Math.min(0.12, H * 0.25), y: yT }); datB(B, p, 0); }
  // KHUNG Ô TƯỜNG (gờ nổi viền từng ô tầng trên cánh nam)
  for (const k of bo.khungTam || []) { const xc = (k.tu + k.den) / 2, s = bd.s(xc), L = bd.m(k.tu, k.den), yT = bd.y(xc, k.tren), yD = bd.y(xc, k.duoi), p = choTuong(k.ten, s, yD, yT); if (!p) continue;
    const B = HV.xo(); HV.khungLom(B, { w: L + 0.1, h: yT - yD + 0.1, vien: 0.14, nho: 0.1, y: (yT + yD) / 2 }); datB(B, p, 0); }
  // BỆ ĐÁ NHÔ
  for (const b of bo.be || []) { const xc = (b.tu + b.den) / 2, s = bd.s(xc), L = bd.m(b.tu, b.den), yT = bd.y(xc, b.tren), yD = bd.y(xc, b.duoi), p = choTuong(b.ten, s, yD, yT); if (!p) continue;
    dat('da', hop(L, yT - yD, b.nho, 0, (yT + yD) / 2, b.nho / 2), p, 0); const B = HV.xo(); HV.phao(B, { rong: L + 0.12, cao: 0.12, nho: b.nho + 0.08, y: yT - 0.06 }); datB(B, p, 0); }
  // CỬA ĐI: cánh gỗ từ mặt đất (hoặc ngưỡng nen đo trên ảnh — cửa trên chiếu nghỉ cầu thang) tới lanh tô, lunette (bán nguyệt đá chạm) trên lanh tô, viền đá vòm bao ngoài + hai má xuống đất
  for (const c of bo.cuaDi || []) { const xc = (c.o[0] + c.o[1]) / 2, s = bd.s(xc), w = bd.m(c.o[0], c.o[1]), yL = bd.y(xc, c.dinhO), rT = bd.m(c.vom[0], c.vom[1]) / 2, rV = bd.m(c.vien[0], c.vien[1]) / 2;
    const p0 = viTri(s, yL - 0.5); if (!p0) { boQua.push(c.ten); continue; } const yD = c.nen != null ? bd.y(xc, c.nen) : datTai(p0.x + p0.nx * 1.5, p0.z + p0.nz * 1.5), p = choTuong(c.ten, s, yD + 0.3, yL + rT); if (!p) continue;
    dat('go', hop(w, yL - yD, 0.06, 0, (yL + yD) / 2, -0.02), p, 0);
    const B = HV.xo(); HV.phao(B, { rong: w + 0.2, cao: 0.18, nho: 0.3, y: yL + 0.09 }); // lanh tô
    const lu = new THREE.CircleGeometry(rT, nhe ? 8 : 16, 0, Math.PI); lu.translate(0, yL + 0.18, 0.04); dat('mat', lu, p, 0);
    const Rv = Math.max(rT + 0.05, rV - 0.18); HV.vomCuon(B, { R: Rv - 0.18, day: 0.36, nho: 0.24, n: 11, cao: yL + 0.18 - yD, y: yL + 0.18 }); datB(B, p, 0); // viền vòm xếp viên + hai má xuống đất
    cua.push({ x: p.x, y: yD, z: p.z, nx: p.nx, nz: p.nz, nua: rV, cao: yL - yD, ten: c.ten, mat: p.mat, vien: { ngang: 0, tren: rT + 0.36 } });
    kk.push({ mat: p.mat, loai: 'cua_so', y: (yL + yD) / 2, x: p.x, z: p.z }); }
  // LÔ-GIA (ban công lồi có mái): sàn trên con-xon, lan can đặc, cột + ba vòm mặt trước, hai mặt bên, mái dốc một mái tựa vào tường, lòng tối phía sau
  const G = bo.loGia;
  // độ nhô từ mặt bên thấy trên ảnh: px/m đứng (dọc cột) và ngang (dọc mặt) tại cột lô-gia → cos góc nhìn = ngang / đứng; nhô = bề ngang mặt bên / (đứng · sin)
  const nhoTuAnh = (x, yy, [a, b]) => { const dung = 1 / Math.abs(bd.y(x, yy + 1) - bd.y(x, yy)), ngang = 1 / Math.abs(bd.s(x + 1) - bd.s(x)), cos = Math.min(1, ngang / dung); return (b - a) / (dung * Math.max(0.3, Math.sqrt(1 - cos * cos))); };
  if (G) { const xc = (G.hop[0] + G.hop[1]) / 2, s = bd.s(xc), W = bd.m(G.hop[0], G.hop[1]), Y = (yy) => bd.y(xc, yy), N = G.matBen ? nhoTuAnh(xc, G.bau, G.matBen) : G.nho, yS = Y(G.bau), yDay = Y(G.day), yMD = Y(G.maiDuoi), yMT = Y(G.maiTren);
    const p = choTuong(G.ten, s, Y(G.conXon[1]), yMD); if (p) { boQua.nhoLoGia = +N.toFixed(2);
      dat('da', hop(W + 0.2, yS - yDay, N + 0.15, 0, (yS + yDay) / 2, (N + 0.15) / 2), p, 0); // sàn
      const yLC = Y(G.lanCan[0]) - Y(G.lanCan[1]);
      dat('da', hop(W, Math.max(0.3, yLC), 0.18, 0, yS + Math.max(0.3, yLC) / 2, N - 0.09), p, 0); // lan can mặt trước
      for (const sx of [-1, 1]) dat('da', hop(0.18, yMD - yS, N, sx * (W / 2 - 0.09), (yMD + yS) / 2, N / 2), p, 0); // hai mặt bên
      const o = G.o.map(([a, b]) => [bd.s(a) - s, bd.s(b) - s].map((v) => -v).sort((m, n) => m - n)), yDinh = Y(G.dinhO); // ô theo trục x cục bộ (sang phải ảnh = s giảm)
      const BL = HV.xo(); for (const [a, b] of o) { const r = (b - a) / 2, yV = yDinh - r; HV.vomCuon(BL, { R: r - 0.1, day: 0.2, nho: 0.14, n: 1, x: (a + b) / 2, y: yV, z: N - 0.17 }); dat('kinh', hop(b - a, yV - yS, 0.02, (a + b) / 2, (yV + yS) / 2, 0.02), p, 0); }
      for (const xx of [o[0][0], ...o.slice(1).map((q, i) => (o[i][1] + q[0]) / 2), o.at(-1)[1]]) { const cy = new THREE.CylinderGeometry(0.1, 0.12, yDinh - yS - 0.2, nhe ? 6 : 10); cy.translate(xx, yS + (yDinh - yS - 0.2) / 2, N - 0.12); dat('da', cy, p, 0); }
      dat('da', hop(W, yMD - yDinh + 0.1, 0.22, 0, (yMD + yDinh) / 2, N - 0.11), p, 0); // dầm đá trên vòm
      const R = bd.m(G.maiRong[0], G.maiRong[1]), doc = Math.atan2(yMT - yMD, N + 0.3), dai = Math.hypot(yMT - yMD, N + 0.3), m = new THREE.BoxGeometry(R, 0.12, dai); m.rotateX(doc); m.translate(0, (yMT + yMD) / 2, (N + 0.3) / 2); dat('mai', m, p, 0);
      // tôn sóng đứng (góp ý #1655): sống chạy dọc dốc, bước = khoảng giữa các nắp đo trên ảnh, trải đều hết bề rộng mái; viền xối tối + nắp sáng ở đầu mỗi sống
      if (G.suong?.length > 1) { const buoc = bd.m(G.suong[0], G.suong.at(-1)) / (G.suong.length - 1), nS = Math.max(1, Math.floor(R / buoc)), hV = G.vienMai ? Math.max(0.05, Y(G.maiDuoi - G.vienMai) - yMD) : 0.1;
        for (let i = 0; i <= nS; i++) { const xx = -nS * buoc / 2 + i * buoc, sg = new THREE.BoxGeometry(0.05, 0.07, dai); sg.translate(xx, 0.09, 0); sg.rotateX(doc); sg.translate(0, (yMT + yMD) / 2, (N + 0.3) / 2); dat('kim', sg, p, 0);
          dat('mat', hop(0.09, Math.min(0.1, hV * 0.6), 0.05, xx, yMD + hV * 0.55, N + 0.3 + 0.06), p, 0); }
        dat('kim', hop(R, hV, 0.06, 0, yMD + hV / 2, N + 0.3 + 0.02), p, 0); }
      const nCx = G.nConXon, yCx = Y(G.conXon[1]); for (let i = 0; i < nCx; i++) HV.conXon(BL, { rong: 0.32, cao: yDay - yCx, nho: N * 0.8, x: -W / 2 + (i + 0.5) * W / nCx, y: yDay }); datB(BL, p, 0); // con-xon chữ S
      cua.push({ x: p.x, y: yS, z: p.z, nx: p.nx, nz: p.nz, nua: W / 2, cao: yDinh - yS, ten: G.ten, mat: p.mat, vien: { ngang: 0, tren: yMT - yDinh } });
      kk.push({ mat: p.mat, loai: 'ban_cong', y: yS, x: p.x, z: p.z });
      for (const [a, b] of G.o) { const q = viTri(bd.s((a + b) / 2), (yS + yDinh) / 2) || p; kk.push({ mat: p.mat, loai: 'cua_so', y: (yS + yDinh) / 2, x: q.x, z: q.z }); } } }
  // VÒM MÙ (hốc vòm lõm trên đầu hồi bậc, góp ý #1655): lòng hốc tối từ chân dốc (dayTrai → dayPhai) lên đỉnh vòm + vành đá bán nguyệt + hai má — số đo từ tệp
  for (const v of bo.vomMu || []) { const xc = (v.x0 + v.x1) / 2, s = bd.s(xc), R = bd.m(v.x0, v.x1) / 2, yT = bd.y(xc, v.dinh), yC = yT - R, yL = bd.y(v.x0, v.dayTrai), yR = bd.y(v.x1, v.dayPhai);
    if (!(R > 0.05) || !(yC > Math.max(yL, yR))) { boQua.push(v.ten); continue; } const p = choTuong(v.ten, s, Math.min(yL, yR), yT); if (!p) continue;
    const sh = new THREE.Shape(); sh.moveTo(-R, yL); sh.lineTo(R, yR); sh.lineTo(R, yC); sh.absarc(0, yC, R, 0, Math.PI, false); sh.lineTo(-R, yL);
    const g = new THREE.ShapeGeometry(sh, nhe ? 4 : 10); g.translate(0, 0, 0.02); dat('lom', g, p, 0);
    const o = Math.min(0.06, R * 0.15); { const B = HV.xo(); HV.vomCuon(B, { R: R - o, day: 2 * o, nho: 0.08, n: 1, y: yC }); datB(B, p, 0); }
    dat('da', hop(o * 2, yC - yL, o * 2, -R, (yC + yL) / 2, 0.04), p, 0); dat('da', hop(o * 2, yC - yR, o * 2, R, (yC + yR) / 2, 0.04), p, 0);
    kk.push({ mat: p.mat, loai: 'vom_mu', y: (yT + Math.min(yL, yR)) / 2, x: p.x, z: p.z }); }
  // CẦU THANG NGOÀI áp tường (mặt Kemenate sân trên): bậc đặc chạy dọc tường từ chân (chan [x, y] ảnh) lên chiếu nghỉ (dinh), khối chiếu nghỉ chieuNghi [x0, x1],
  // tường lan can ngoài đỉnh theo đường lanCan [[x, y], [x, y]] ảnh, chân tường chanTuong (y ảnh); bề sâu từ mặt cuối thấy trên ảnh (matCuoi, cùng cách mặt bên lô-gia) hoặc rong (m) — số đo từ tệp
  for (const t of bo.cauThang || []) { const xa = Math.min(t.chan[0], t.chieuNghi[0]), xb = Math.max(t.dinh[0], t.chieuNghi[1]), xc = (xa + xb) / 2, s = bd.s(xc), lx = (x) => s - bd.s(x); // trục x cục bộ sang phải ảnh = s giảm
    const yC = bd.y(t.chan[0], t.chan[1]), yN = bd.y(t.dinh[0], t.dinh[1]), yNen = (x) => bd.y(x, t.chanTuong), N = t.matCuoi ? nhoTuAnh(t.chieuNghi[1], t.dinh[1], t.matCuoi) : t.rong;
    if (!(yN > yC) || !(N > 0.3)) { boQua.push(t.ten); continue; } const p = choTuong(t.ten, s, Math.max(yNen(xc), yC - 0.3), yN); if (!p) continue; boQua.nhoCauThang = +N.toFixed(2);
    const [l0, l1] = t.lanCan || [], yLC = (x) => (l0 ? bd.y(x, l0[1] + (l1[1] - l0[1]) * (x - l0[0]) / (l1[0] - l0[0])) : null);
    const n = Math.max(3, Math.round((yN - yC) / 0.18)), x0 = lx(t.chan[0]), x1 = lx(t.dinh[0]), dx = (x1 - x0) / n;
    for (let i = 0; i < n; i++) { const xm = x0 + (i + 0.5) * dx, xA = t.chan[0] + (t.dinh[0] - t.chan[0]) * (i + 0.5) / n, yT = yC + (i + 1) * (yN - yC) / n, yB = Math.min(yNen(xA), yC) - 0.05;
      dat('da', hop(Math.abs(dx) + 0.02, yT - yB, N - 0.25, xm, (yT + yB) / 2, (N - 0.25) / 2), p, 0);
      const yL = yLC(xA); if (yL != null && yL > yT) dat('da', hop(Math.abs(dx) + 0.02, yL - yB, 0.25, xm, (yL + yB) / 2, N - 0.125), p, 0); } // tường lan can ngoài theo từng bậc
    const n0 = lx(t.chieuNghi[0]), n1 = lx(t.chieuNghi[1]), xN = (t.chieuNghi[0] + t.chieuNghi[1]) / 2, yBN = yNen(xN) - 0.05, yLN = yLC(xN);
    dat('da', hop(Math.abs(n1 - n0), yN - yBN, N, (n0 + n1) / 2, (yN + yBN) / 2, N / 2), p, 0); // khối chiếu nghỉ
    if (yLN != null && yLN > yN) dat('da', hop(Math.abs(n1 - n0), yLN - yN, 0.25, (n0 + n1) / 2, (yLN + yN) / 2, N - 0.125), p, 0);
    kk.push({ mat: p.mat, loai: 'cau_thang', y: (yC + yN) / 2, x: p.x, z: p.z }); }
  // ĐỒNG HỒ: vành đá, mặt số sáng, hai kim
  const H = bo.dongHo;
  if (H) { const s = bd.s(H.x), y = bd.y(H.x, H.y), r = bd.m(H.x - H.r, H.x + H.r) / 2, p = choTuong(H.ten, s, y - r, y + r); if (p) {
    { const B = HV.xo(); HV.vongTron(B, { r, day: Math.max(0.12, r * 0.28), nho: 0.14 }); datB(B, p, y); } const d = new THREE.CircleGeometry(r * 0.8, nhe ? 12 : 24); d.translate(0, 0, 0.05); dat('mat', d, p, y);
    dat('kim', hop(0.05, r * 0.55, 0.03, 0, r * 0.25, 0.08), p, y); dat('kim', hop(r * 0.42, 0.05, 0.03, r * 0.19, 0, 0.08), p, y); kk.push({ mat: p.mat, loai: 'dong_ho', y, x: p.x, z: p.z }); } }
  const VL = { da: new THREE.MeshStandardMaterial({ color: '#ece6da', roughness: 0.8 }), kinh: danTuong(new THREE.MeshStandardMaterial({ color: '#4d5560', roughness: 0.3, metalness: 0.2, emissive: '#22272e' })),
    go: new THREE.MeshStandardMaterial({ color: '#7a4f2c', roughness: 0.75 }), mat: new THREE.MeshStandardMaterial({ color: '#efe9dc', roughness: 0.7 }), kim: new THREE.MeshStandardMaterial({ color: '#1d2228', roughness: 0.5 }),
    mai: new THREE.MeshStandardMaterial({ color: '#4b5058', roughness: 0.6, metalness: 0.15 }), lom: danTuong(new THREE.MeshStandardMaterial({ color: '#8c7a5c', roughness: 0.9 })), bong: vlBong(THREE) };
  const ra = [];
  for (const [ten, gs] of Object.entries(nhom)) { if (!gs.length) continue; const m = new THREE.Mesh(mergeGeometries(gs), VL[ten]); m.castShadow = !nhe && ten === 'da'; m.receiveShadow = ten !== 'bong'; if (ten === 'bong') m.renderOrder = 1; ra.push(m); }
  return { ra, cua, kk, boQua };
}

// THÁP GÓC treo trên con-xon (hai tháp sa thạch hai bên mặt Palas hướng sân) — dựng HOÀN TOÀN theo số đo ảnh (tệp bố cục thapGoc, đổi ra cao độ tuyệt đối b.*):
// thân BÁT GIÁC bọc ngoài thân tròn OSM (chanThan → dinhThan); mỗi tầng cửa: MỘT cửa vòm đơn có cột nhỏ trên mỗi mặt quay ra ngoài (ngoai(x, z));
// gờ (go) + diềm răng (rang) giữa các tầng; đỉnh thân: diềm vòm nhỏ (frieze), gờ nhô, vành răng cưa nhô ra (tới dinhRang); chóp bát giác mảnh đá phiến tới chop;
// dưới chân: gờ chân rồi con-xon thu về một mũi treo (tới mui). Bán kính thân / vành / vòng răng / chân nón: b.rThan / rVanh / rRang / rChop đo trên ảnh (quyDoiMat);
// thiếu số đo thì lấy theo mặt bằng OSM như trước. → [Mesh…]
export function datThapGoc({ THREE, mergeGeometries, v, b, mau, mauMai = '#56625f', ngoai = () => true, nhe = false, vanDa = null }) {
  const cx = v.reduce((s, p) => s + p[0], 0) / v.length, cz = v.reduce((s, p) => s + p[1], 0) / v.length;
  const R = b.rThan ?? Math.max(...v.map((p) => Math.hypot(p[0] - cx, p[1] - cz))) * 1.12 + 0.04, AP = R * Math.cos(Math.PI / 8), CANH = 2 * R * Math.sin(Math.PI / 8);
  const da = [], toi = [], bong = [], cb = (g) => { g = g.index ? g.toNonIndexed() : g; if (g.attributes.uv) g.deleteAttribute('uv'); return g; };
  const HV = boHoaVan(THREE, { nhe }), them = (B, f = (g) => g) => { for (const g of [...(B.da || []), ...(B.vien || [])]) da.push(f(g)); for (const g of B.toi || []) toi.push(f(g)); for (const g of B.bong || []) bong.push(f(g)); }; // bộ hoa văn chung
  const bat = (rt, rd, h, y, kin = false) => { const g = cb(new THREE.CylinderGeometry(rt, rd, Math.max(0.02, h), 8, 1, !kin)); g.translate(cx, y, cz); return g; }; // y = tâm
  const vanh = (y0, y1, nho) => { const B = HV.xo(); HV.phaoVong(B, { r: R, cao: y1 - y0, nho, y: (y0 + y1) / 2, cx, cz }); them(B); }; // gờ: phào vòng bát giác (mặt cong + bóng dưới)
  da.push(bat(R, R, b.dinhThan - b.chanThan, (b.chanThan + b.dinhThan) / 2)); // thân
  for (const [tr, du] of b.go) vanh(du, tr, 0.3); // gờ dày nhô như ảnh
  // diềm răng: mỗi mặt 4 khối nhỏ
  const matI = (i) => { const a = (i + 0.5) * Math.PI / 4; return { ox: Math.sin(a), oz: Math.cos(a), quay: a }; };
  const datM = (g, i, x, yy, d) => { const { ox, oz, quay } = matI(i); g.translate(x, 0, 0); g.rotateY(quay); g.translate(cx + ox * (AP + d), yy, cz + oz * (AP + d)); return g; };
  for (let i = 0; i < 8; i++) for (const x of [-0.3, -0.1, 0.1, 0.3]) da.push(datM(cb(new THREE.BoxGeometry(CANH * 0.12, b.rang[0] - b.rang[1], 0.12)), i, x * CANH, (b.rang[0] + b.rang[1]) / 2, 0.05));
  // đỉnh thân: diềm vòm nhỏ (mỗi mặt 2 vòm), gờ nhô, vành răng cưa nhô ra
  const NHO = b.rVanh ? Math.max(0.1, b.rVanh - R) : 0.45;
  // đỉnh thân theo ảnh (anh khoanh 21/11/2026): gờ đỡ vành = phào ba bậc nhô dần (không phải vạt nón phẳng) · ngay dưới là diềm vòm Lombard cao hết dải frieze
  // · dưới diềm mỗi mặt một ô lõm khung đá chạy xuống sát đỉnh cửa tầng trên
  // dải đo trên ảnh (frieze) chạy từ chân vòm tới sát chân răng cưa và có thể chồng lên đỉnh thân đo riêng → gờ phào chiếm phần trên, vòm phần dưới (tỉ lệ ảnh ~ 1 : 1)
  const yDinh = Math.min(b.dinhThan, b.frieze[0]), yC = b.frieze[1] + (yDinh - b.frieze[1]) * 0.5, hX = yDinh - yC, tTren = b.tang.reduce((m, t) => (t.dinh > m.dinh ? t : m), b.tang[0]);
  { const B = HV.xo(); HV.bacVong(B, { r0: R, nho: NHO, cao: hX, y0: yC, n: 3, cx, cz }); them(B); } // gờ phào ba bậc đỡ vành (bộ hoa văn chung)
  for (let i = 0; i < 8; i++) {
    const B = HV.xo(); HV.dieuVom(B, { L: CANH * 0.96, H: yC - b.frieze[1], n: 3, nho: 0.2, day: Math.min(0.16, (yC - b.frieze[1]) * 0.3), y: yC });
    const yT = b.frieze[1] - 0.06, yD = (tTren?.dinh ?? yT) + 0.22; if (yT - yD > 0.3) HV.khungLom(B, { w: CANH * 0.8, h: yT - yD, vien: 0.14, nho: 0.1, y: (yT + yD) / 2 });
    them(B, (g) => datM(g, i, 0, 0, 0)); }
  da.push(bat(R + NHO, R + NHO, 0.25, b.dinhThan + 0.125, true)); // mặt vành = dải đá ĐỨNG chân răng cưa (phào nhô NHO trên 0,25 m thành vạt nghiêng như mái — ảnh không có)
  const hRang = b.dinhRang - b.dinhThan - 0.25, Rr = b.rRang ?? R + NHO, APr = Rr * Math.cos(Math.PI / 8), CANHr = 2 * Rr * Math.sin(Math.PI / 8);
  if (hRang > 0.1) for (let i = 0; i < 8; i++) for (const x of [-CANHr / 4, CANHr / 4]) { const { ox, oz, quay } = matI(i), g = cb(new THREE.BoxGeometry(CANHr / 3.4, hRang, 0.3)); g.rotateY(quay); g.translate(cx + ox * (APr - 0.12) + Math.cos(quay) * x, b.dinhThan + 0.25 + hRang / 2, cz + oz * (APr - 0.12) - Math.sin(quay) * x); da.push(g); }
  // tầng cửa: mỗi mặt quay ra ngoài MỘT cửa vòm đơn có cột nhỏ
  for (const t of b.tang) for (let i = 0; i < 8; i++) {
    const { ox, oz } = matI(i); if (!ngoai(cx + ox * (AP + 1.2), cz + oz * (AP + 1.2))) continue;
    const c = nhomCua(THREE, { n: 1, w: Math.min(t.w, CANH * 0.55), h: t.dinh - t.bau, vom: false, nhe, cot: 0.07 });
    them(c, (g) => datM(g, i, 0, t.bau, 0));
  }
  // con-xon: gờ chân đã có (go), dưới là khối nón bát giác thu về mũi treo
  const yX = Math.min(...b.go.flat()), cao = yX - b.mui;
  da.push(bat(R + 0.1, R * 0.35, cao * 0.75, yX - cao * 0.375, true), bat(R * 0.35, R * 0.18, cao * 0.25, b.mui + cao * 0.125, true));
  // gộp: chỉ giữ thuộc tính MỌI mảnh đều có (bộ hoa văn có mảnh mang uv / color); không gộp được thì báo, không dựng lưới rỗng
  const ra = [], gop = (ds, vl, bong = false) => { if (!ds.length) return; ds = ds.map((g) => (g.index ? g.toNonIndexed() : g)); const chung = Object.keys(ds[0].attributes).filter((k) => ds.every((g) => g.attributes[k])); for (const g of ds) for (const k of Object.keys(g.attributes)) if (!chung.includes(k)) g.deleteAttribute(k); const g = mergeGeometries(ds); if (!g) { console.warn('[ns] tháp góc: không gộp được lớp', vl.color?.getHexString?.()); return; } const m = new THREE.Mesh(g, vl); m.castShadow = bong; m.receiveShadow = true; ra.push(m); };
  { // chóp bát giác mảnh đá phiến (trùm nón OSM tối bên trong) + nụ + thánh giá
    const h = b.chop - b.chanChop, g = cb(new THREE.ConeGeometry(b.rChop ?? R * 0.95, h, 8, 1, true)); g.translate(cx, b.chanChop + h / 2, cz);
    // chóp đỉnh đo trên ảnh (thapTheoTia: bầu = hai mép quả cầu, thapGia = thanh ngang thánh giá); thiếu số đo thì giữ cỡ mặc định cũ
    const yB = b.bau ? (b.bau[0] + b.bau[1]) / 2 : b.chop + 0.1, rB = b.bau ? Math.min(0.3, Math.max(0.12, Math.abs(b.bau[1] - b.bau[0]) / 2)) : 0.16, yN = b.thapGia ?? b.chop + 0.85, dau = yN + 0.25;
    const q = cb(new THREE.SphereGeometry(rB, 8, 6)); q.translate(cx, yB, cz);
    const k = cb(new THREE.CylinderGeometry(0.03, 0.04, dau - b.chop, 5)); k.translate(cx, (b.chop + dau) / 2, cz); const ng = cb(new THREE.BoxGeometry(0.5, 0.06, 0.06)); ng.translate(cx, yN, cz);
    gop([g, q, k, ng], new THREE.MeshStandardMaterial({ color: mauMai, roughness: 0.6, metalness: 0.15, side: THREE.DoubleSide }), !nhe);
  }
  if (vanDa) for (const g of da) uvMet(THREE, g); // thân tháp mang hàng đá sa thạch như ảnh (vân chung với tường), không phải trụ kem trơn
  gop(da, vlDa(THREE, mau, vanDa)); gop(toi, danTuong(new THREE.MeshStandardMaterial({ color: '#1b1f27', roughness: 0.6 }))); gop(bong, vlBong(THREE)); // bóng vẽ sẵn dưới gờ (trước đây gom mà không gộp → mất)
  if (bong.length) { const m = new THREE.Mesh(mergeGeometries(bong), vlBong(THREE)); m.renderOrder = 1; ra.push(m); }
  return ra;
}

// CHÓP / THÁP NHỎ OSM không có (du-lieu/<lâu>-chop.json, tìm bằng máy kiểm đường viền + tia từ camera đã khớp): nón bát giác đá phiến + nụ + que chóp, gộp một lưới
export function datChop({ THREE, mergeGeometries, ds, nhe = false }) {
  const gs = [], cb = (g) => { g = g.index ? g.toNonIndexed() : g; if (g.attributes.uv) g.deleteAttribute('uv'); return g; };
  for (const c of ds) {
    const h = c.yDinh - c.yChan; if (!(h > 0.5)) continue;
    const non = cb(new THREE.ConeGeometry(c.r, h, nhe ? 6 : 8, 1, false)); non.translate(c.x, c.yChan + h / 2, c.z); gs.push(non);
    const nu = cb(new THREE.SphereGeometry(Math.max(0.08, c.r * 0.12), 6, 4)); nu.translate(c.x, c.yDinh + 0.05, c.z); gs.push(nu);
    const que = cb(new THREE.CylinderGeometry(0.02, 0.03, Math.max(0.5, h * 0.12), 4)); que.translate(c.x, c.yDinh + Math.max(0.5, h * 0.12) / 2, c.z); gs.push(que);
  }
  if (!gs.length) return [];
  const m = new THREE.Mesh(mergeGeometries(gs), new THREE.MeshStandardMaterial({ color: '#3d434c', roughness: 0.6, metalness: 0.15 })); m.castShadow = !nhe; m.receiveShadow = true;
  return [m];
}

// CHI TIẾT DỰNG THEO ĐO (du-lieu/<lâu>-chi-tiet-do.json, bước dựng của scripts/so-anh-that.mjs --dung): gờ / dãy vòm / lỗ cửa mà ảnh thật có, mô hình thiếu, xác nhận
// trên ≥ 2 ảnh. Mỗi mục mang sẵn đoạn trên cạnh tường ({ a0, u, n, t0, t1, ra }) → đặt thẳng lên mặt tường, không cần biết khối dựng ra sao. Không số đo trong mã:
// mọi kích thước lấy từ mục (y, y0–y1, nhịp p, w × h); chỉ độ nhô / bề dày viền là hằng kiến trúc chung. ds: [{ loai: go|day|lo, y, y0, y1, p, w, h, doan }] → [Mesh]
// CỬA VÀO đi qua được: bên đo (doc_mat.loai_lo) gắn cua 'cua_vao' khi lỗ chạm chân tường thấy được; bên dựng còn kiểm mặt đứng ngay ngoài cửa (0,8 m) ≤ 0,6 m dưới
// ngưỡng cửa — chân tường bị vật che trên ảnh (doc_mat tự kiểm ca 'chân bị che') hay ngưỡng cửa treo trên vách thì vẫn dựng như cửa sổ. ns.js loCanh + datChiTietDo dùng chung
export const NGUONG_DO = { lo_w: 0.2, lo_h: 0.3, doan: 0.5, cua_chan: 0.45, cua_h: 1.8, cua_w: 0.7 }; // mặc định = doc_mat.NGUONG; sổ ghi kèm 'nguong' thì sổ thắng
export function cuaDiDuoc(c, d, matDat, nguong = {}) {
  const NG = { ...NGUONG_DO, ...nguong };
  if (c?.loai !== 'lo' || c.cua !== 'cua_vao' || !d?.n || typeof matDat !== 'function' || !(c.w >= NG.cua_w) || !((c.h ?? (c.y1 - c.y0)) >= NG.cua_h)) return null; // đủ rộng + đủ cao để người bước qua (cùng ngưỡng bên đo)
  const t = (d.t0 + d.t1) / 2, r = (d.ra || 0) + 0.8, y0 = c.y0 ?? c.y, yg = matDat(d.a0[0] + d.u[0] * t + d.n[0] * r, d.a0[1] + d.u[1] * t + d.n[1] * r);
  return Number.isFinite(yg) && Number.isFinite(y0) && Math.abs(yg - y0) <= 0.6 ? yg : null;
}
// ĐOẠN d (sổ đo) NẰM TRÊN MẶT DỰNG RIÊNG m ({ x1, z1, x2, z2 }: cùng hướng, tâm đoạn cách mặt ≤ 1,2 m, trong bề dài mặt)? → khoảng lùi dọc pháp tuyến d.n
// để đưa tâm đoạn lên ĐÚNG mặt phẳng của m (cộng vào d.ra), không thì null. Dùng chung: loTrung (lỗ trên mặt dựng riêng) · ns.js đặt chi tiết đo lên mặt dựng riêng
export function cachMat(d, m, le = 0.5) { // le: dư hai đầu mặt (m)
  if (!d?.n || !d?.u || !d?.a0) return null;
  const t = (d.t0 + d.t1) / 2, r = d.ra || 0, px = d.a0[0] + d.u[0] * t + d.n[0] * r, pz = d.a0[1] + d.u[1] * t + d.n[1] * r;
  const L = Math.hypot(m.x2 - m.x1, m.z2 - m.z1), ux = (m.x2 - m.x1) / L, uz = (m.z2 - m.z1) / L, s = (px - m.x1) * ux + (pz - m.z1) * uz, cheo = (px - m.x1) * uz - (pz - m.z1) * ux;
  if (!(Math.abs(cheo) <= 1.2 && s >= -le && s <= L + le && Math.abs(d.n[0] * uz - d.n[1] * ux) > 0.9)) return null;
  return -cheo * Math.sign(d.n[0] * uz - d.n[1] * ux); // pháp tuyến (uz, −ux) của m; d.n cùng / ngược chiều → lùi theo d.n đúng bằng khoảng chéo
}
// SỔ Ô CỬA ĐÃ CÓ: lỗ trong sổ đo (c, đoạn d) trùng một ô cửa bộ dựng khác đã đặt (CUA: datMatTien, datMatRieng… { x, y: bậu, z, nx, nz, nua, cao })
// hoặc nằm trên mặt dựng riêng toàn bộ (matRieng: [{ x1, z1, x2, z2 }], vd mặt Palas hướng sân) → không dựng lại. Một nguồn sự thật cho ô cửa: trước 21/11/2026
// sổ đo đặt khung + kính thứ hai sát / đè lên cửa đã có → mặt chi chít khung chồng
// lỗ trong sổ đo ĐỦ CỠ để datChiTietDo dựng (một luật cho cả bên dựng lỗ lẫn bên nhường ô đoán)
export function loDuCo(c, d, NG = NGUONG_DO) {
  if (c?.loai !== 'lo') return false; const L = d.t1 - d.t0, w = Math.min(c.w ?? L, L), h = c.h ?? (c.y1 - c.y0);
  return L >= NG.lo_w && w >= NG.lo_w && h >= NG.lo_h;
}
// Ô ĐOÁN NHƯỜNG SỐ ĐO: ô cửa bộ dựng sắp đặt theo đoán (bocCuc / số đo tự động ảnh Google) mà đè lên một lỗ sổ đo đủ cỡ (cùng luật chồng lấn loTrung) → không đặt,
// để lỗ đo trên ảnh thật được dựng. Trước 21/11/2026 ngược lại: ô đoán vào CUA trước nên 39/73 lỗ đo bị loTrung bỏ, bên kiểm báo THIẾU mãi qua 6 lần đo
export function nhuongSo(o, doSo = [], nguong = {}) {
  const NG = { ...NGUONG_DO, ...nguong };
  return doSo.some((c) => c?.loai === 'lo' && (c.doan || []).some((d) => loDuCo(c, d, NG) && loTrung(c, d, [o])));
}
export function loTrung(c, d, daCo = [], matRieng = []) {
  if (!d?.n || !d?.u || !d?.a0) return false;
  const t = (d.t0 + d.t1) / 2, r = d.ra || 0, px = d.a0[0] + d.u[0] * t + d.n[0] * r, pz = d.a0[1] + d.u[1] * t + d.n[1] * r;
  const w = Math.min(c.w ?? (d.t1 - d.t0), d.t1 - d.t0), y0 = c.y0 ?? c.y, y1 = c.y1 ?? c.y, h = Math.max(0.01, y1 - y0);
  if (matRieng.some((m) => cachMat(d, m) != null)) return true;
  for (const b of daCo) { if (b.nx * d.n[0] + b.nz * d.n[1] < 0.9) continue; const dx = px - b.x, dz = pz - b.z;
    if (Math.abs(dx * b.nx + dz * b.nz) > 1.2) continue;
    const sd = dx * b.nz - dz * b.nx, ngang = Math.min(sd + w / 2, b.nua) - Math.max(sd - w / 2, -b.nua), dung = Math.min(y1, b.y + b.cao) - Math.max(y0, b.y); // phần chồng dọc tường · theo chiều đứng
    if (ngang > 0 && dung > 0 && (ngang * dung) / Math.min(w * h, 2 * b.nua * b.cao) >= 0.25) return true; }
  return false;
}
// KHUNG NGOÀI HAI Ô CỬA CHẠM NHAU (viền đá, vòm bao — không chỉ lòng kính): một luật cho bộ kiểm chồng lấn (ns.js __ns.chongLan) lẫn bộ dựng lỗ sổ đo.
// a, b: { x, z, nx, nz, nua, y: bậu, cao, vien?: { ngang, tren } }; khe > 0 = coi như chạm khi hai khung cách nhau dưới khe (m)
export const VIEN_MD = { ngang: 0.25, tren: 0.4 };
export function deKhung(a, b, khe = -0.05) {
  if (a.nx * b.nx + a.nz * b.nz < 0.9 || Math.abs((b.x - a.x) * a.nx + (b.z - a.z) * a.nz) > 1.2) return false; // khác mặt tường
  const ux = -a.nz, uz = a.nx, ds = Math.abs((b.x - a.x) * ux + (b.z - a.z) * uz), va = a.vien || VIEN_MD, vb = b.vien || VIEN_MD;
  return ds < a.nua + va.ngang + b.nua + vb.ngang + khe && a.y - 0.15 < b.y + b.cao + vb.tren + khe && b.y - 0.15 < a.y + a.cao + va.tren + khe;
}
// lỗ sổ đo c trên đoạn d → bản ghi ô cửa (cùng dạng sổ CUA ns.js), viền = khung đá khungLom
export function oCuaLo(c, d) {
  const L = d.t1 - d.t0, w = Math.min(c.w ?? L, L), h = c.h ?? (c.y1 - c.y0), y0 = c.y0 ?? (c.y - h / 2), v = Math.min(0.14, w * 0.15, h * 0.15), t = (d.t0 + d.t1) / 2, r = d.ra || 0;
  return { x: d.a0[0] + d.u[0] * t + d.n[0] * r, z: d.a0[1] + d.u[1] * t + d.n[1] * r, nx: d.n[0], nz: d.n[1], nua: w / 2, y: y0, cao: h, vien: { ngang: v, tren: v }, mat: c.khoi + '#' + d.canh, tu: 'so_do' };
}
// lỗ sổ đo nằm SÁT ô cửa đã có (khung cách < KHE_LO) = cùng một cửa đo lệch, không phải cửa thứ hai (anh 22/11/2026: ô kính phẳng vẽ thừa cạnh cửa vòm)
export const KHE_LO = 0.3;
export const SAU_CUA = 2.4; // lòng cửa vào sâu 2,4 m (vách + trần + sàn tối, không va chạm vách — sàn va chạm ở ns.js)

export function datChiTietDo({ THREE, mergeGeometries, ds, nhe = false, nguong = {}, matDat = null, daCo = [], matRieng = [] }) {
  const NG = { ...NGUONG_DO, ...nguong }; // ngưỡng bên đo (doc_mat.NGUONG, sổ ghi kèm) — dựng được mọi thứ bên đo báo
  const cb = (g) => { g = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'color'].includes(k)) g.deleteAttribute(k); return g; };
  const nhom = { da: [], kinh: [], lom: [], bong: [], toi: [] }, HV = boHoaVan(THREE, { nhe }), GIO = { da: 'da', vien: 'da', toi: 'kinh', bong: 'bong' };
  // điểm t trên đoạn d (nhô ra khỏi đa giác d.ra + ra) → hình cục bộ (x dọc tường, z ra ngoài) đặt tại đó
  const dat = (ten, g, d, t, y, ra = 0) => { g = cb(g); g.rotateY(Math.atan2(d.n[0], d.n[1])); const r = d.ra + ra; g.translate(d.a0[0] + d.u[0] * t + d.n[0] * r, y, d.a0[1] + d.u[1] * t + d.n[1] * r); nhom[ten].push(g); };
  const datB = (B, d, t, y) => { for (const [ten, gs] of Object.entries(B)) for (const g of gs) dat(GIO[ten], g, d, t, y); };
  const dem = { go: 0, day: 0, lo: 0, cua: 0, trung: 0, boTrung: [] }, cua = []; // cua: ô lỗ đã dựng (sổ CUA) — lỗ sau so với cả lỗ trước
  for (const c of ds) for (const d of c.doan || []) {
    const L = d.t1 - d.t0, tm = (d.t0 + d.t1) / 2; if (!(L >= (c.loai === 'lo' ? NG.lo_w : NG.doan))) continue; // lỗ: đoạn = bề rộng lỗ
    if (c.loai === 'go') { const B = HV.xo(); HV.phao(B, { rong: L, cao: 0.22, nho: 0.14 }); datB(B, d, tm, c.y); dem.go++; continue; }
    if (c.loai === 'day') {
      const H = c.y1 - c.y0, n = Math.max(1, Math.round(L / c.p)); if (!(H > 0.1)) continue;
      if (H <= 0.8) { const B = HV.xo(); HV.dieuVom(B, { L, H, n, nho: 0.1 }); datB(B, d, tm, c.y1); dem.day++; continue; } // diềm vòm nhỏ dưới gờ
      const buoc = L / n, R = Math.min(buoc * 0.36, H * 0.4), yS = c.y1 - R - 0.08; // dãy vòm mù: vòm cuốn có chân, lòng lõm tối
      for (let i = 0; i < n; i++) {
        const t = d.t0 + (i + 0.5) * buoc, B = HV.xo(); HV.vomCuon(B, { R, day: Math.min(0.14, R * 0.3), nho: 0.1, cao: yS - c.y0 }); datB(B, d, t, yS);
        const sh = new THREE.Shape(); sh.moveTo(-R, c.y0 - yS); sh.lineTo(R, c.y0 - yS); sh.lineTo(R, 0); sh.absarc(0, 0, R, 0, Math.PI, false); sh.lineTo(-R, c.y0 - yS);
        dat('lom', new THREE.ShapeGeometry(sh, nhe ? 4 : 8), d, t, yS, 0.015);
      }
      dem.day++; continue;
    }
    if (c.loai === 'lo') { // lỗ cửa: khung đá + mặt kính tối (không khoét tường — mặt kính nổi 2 cm che mặt tường)
      const w = Math.min(c.w ?? L, L), h = c.h ?? (c.y1 - c.y0), y = ((c.y0 ?? c.y) + (c.y1 ?? c.y)) / 2, v = Math.min(0.14, w * 0.15, h * 0.15); if (!loDuCo(c, d, NG)) continue;
      const oc = oCuaLo(c, d), sat = loTrung(c, d, daCo, matRieng) ? null : [...daCo, ...cua].find((b) => deKhung(oc, b, KHE_LO));
      if (sat) { dem.trung++; dem.boTrung.push({ khoi: c.khoi, canh: d.canh, y0: c.y0, y1: c.y1, boi: 'sat:' + (sat.mat || sat.ten || '?') }); continue; }
      if (loTrung(c, d, daCo, matRieng)) { dem.trung++; dem.boTrung.push({ khoi: c.khoi, canh: d.canh, y0: c.y0, y1: c.y1, boi: loTrung(c, d, [], matRieng) ? 'mat_rieng' : (daCo.find((b) => loTrung(c, d, [b]))?.mat || daCo.find((b) => loTrung(c, d, [b]))?.ten || '?') }); continue; } // ô cửa đã có bộ dựng khác đặt → không chồng khung thứ hai (boTrung: lỗ nào bị bỏ vì ai — bên kiểm đọc qua window.__ns)
      const yg = cuaDiDuoc(c, d, matDat, NG);
      if (yg != null) { // cửa vào: lỗ thật từ mặt đứng lên tới đỉnh lỗ (ns.js loCanh khoét cùng khoảng), khung đá không kính, lòng tối sâu SAU_CUA
        const y1 = c.y1 ?? (y + h / 2), H = y1 - yg, yc = (yg + y1) / 2, S = SAU_CUA, B = HV.xo(); HV.khungLom(B, { w: w + 2 * v, h: H + v, vien: v, nho: 0.1 }); datB(B, d, tm, yc + v / 2);
        const sau = new THREE.PlaneGeometry(w, H); sau.translate(0, 0, -S); dat('toi', sau, d, tm, yc);
        for (const k of [-1, 1]) { const g = new THREE.PlaneGeometry(S, H); g.rotateY(-k * Math.PI / 2); g.translate(k * w / 2, 0, -S / 2); dat('toi', g, d, tm, yc); }
        const tran = new THREE.PlaneGeometry(w, S); tran.rotateX(Math.PI / 2); tran.translate(0, H / 2, -S / 2); dat('toi', tran, d, tm, yc);
        const san = new THREE.PlaneGeometry(w, S); san.rotateX(-Math.PI / 2); san.translate(0, -H / 2 + 0.02, -S / 2); dat('toi', san, d, tm, yc);
        dem.cua++; cua.push({ ...oc, y: yg, cao: y1 - yg }); continue;
      }
      const B = HV.xo(); HV.khungLom(B, { w: w + 2 * v, h: h + 2 * v, vien: v, nho: 0.1 }); datB(B, d, tm, y);
      dat('kinh', new THREE.PlaneGeometry(w, h), d, tm, y, 0.02); dem.lo++; cua.push(oc);
    }
  }
  const VL = { da: new THREE.MeshStandardMaterial({ color: '#ece6da', roughness: 0.8 }), kinh: danTuong(new THREE.MeshStandardMaterial({ color: '#4d5560', roughness: 0.3, metalness: 0.2, emissive: '#22272e' })),
    lom: danTuong(new THREE.MeshStandardMaterial({ color: '#8c7a5c', roughness: 0.9 })), bong: vlBong(THREE), toi: new THREE.MeshStandardMaterial({ color: '#2a2622', roughness: 1, side: THREE.DoubleSide }) };
  const ra = [];
  for (const [ten, gs] of Object.entries(nhom)) { if (!gs.length) continue; const m = new THREE.Mesh(mergeGeometries(gs), VL[ten]); m.castShadow = !nhe && ten === 'da'; m.receiveShadow = ten !== 'bong'; if (ten === 'bong') m.renderOrder = 1; ra.push(m); }
  ra.dem = dem; ra.cua = cua; return ra;
}

// CỬA MÁI + CHÓP NHỎ TRÊN MÁI (du-lieu/<lâu>-mai.json, scripts/do-mai.mjs đo trên ảnh 3D): cửa mái = thân đá sáng nhô ra theo hướng mặt mái, mặt trước có cửa sổ vòm,
// đầu hồi nhọn + mái đá phiến hai dốc; chóp = nón bát giác đá phiến + que. ds: [{ x, z, y, rong, nho, loai, huong }] → [Mesh]
export function datMai({ THREE, mergeGeometries, ds, nhe = false }) {
  const da = [], phien = [], toi = [], cb = (g) => { g = g.index ? g.toNonIndexed() : g; for (const a of Object.keys(g.attributes)) if (!['position', 'normal'].includes(a)) g.deleteAttribute(a); return g; };
  for (const c of ds) {
    const q = (g, x, y, z) => { g = cb(g); g.translate(x, y, z); g.rotateY(c.huong); g.translate(c.x, c.y, c.z); return g; };
    if (c.loai === 'chop') { const h = Math.max(2, Math.min(9, c.nho)), r = Math.max(0.45, Math.min(1.4, c.rong / 2)); phien.push(q(new THREE.ConeGeometry(r, h, nhe ? 6 : 8), 0, h / 2, 0), q(new THREE.CylinderGeometry(0.02, 0.04, 0.9, 4), 0, h + 0.45, 0)); continue; }
    const w = Math.max(1.2, Math.min(2.8, c.rong * 0.8)), h = Math.max(1.6, Math.min(3.4, c.nho + 0.4)), sau = 2.2, hv = h * 0.65; // thân: rộng w, cao tường hv, đầu hồi tới h
    da.push(q(new THREE.BoxGeometry(w, hv, sau), 0, hv / 2 - 0.3, sau / 2 - 0.6));
    const tg = new THREE.Shape([new THREE.Vector2(-w / 2, 0), new THREE.Vector2(w / 2, 0), new THREE.Vector2(0, h - hv)]), dh = new THREE.ExtrudeGeometry(tg, { depth: sau, bevelEnabled: false }); da.push(q(dh, 0, hv - 0.3, -0.6));
    const L = Math.hypot(w / 2 + 0.15, h - hv); for (const k of [-1, 1]) { const g = new THREE.BoxGeometry(L, 0.12, sau + 0.3); g.rotateZ(k * Math.atan2(h - hv, w / 2 + 0.15) * -1); phien.push(q(g, k * (w / 4 + 0.04), hv - 0.3 + (h - hv) / 2 + 0.05, sau / 2 - 0.6)); }
    const cw = w * 0.45, ch = hv * 0.7, sh = new THREE.Shape(); sh.moveTo(-cw / 2, 0); sh.lineTo(cw / 2, 0); sh.lineTo(cw / 2, ch - cw / 2); sh.absarc(0, ch - cw / 2, cw / 2, 0, Math.PI, false); sh.lineTo(-cw / 2, 0);
    toi.push(q(new THREE.ShapeGeometry(sh, 6), 0, 0.05, sau - 0.59));
  }
  const ra = [], gop = (gs, vl) => { if (!gs.length) return; const m = new THREE.Mesh(mergeGeometries(gs), vl); m.castShadow = !nhe; m.receiveShadow = true; ra.push(m); };
  gop(da, new THREE.MeshStandardMaterial({ color: '#e9e3d6', roughness: 0.85 })); gop(phien, new THREE.MeshStandardMaterial({ color: '#4b5058', roughness: 0.6, metalness: 0.1 }));
  gop(toi, new THREE.MeshStandardMaterial({ color: '#7a4a2a', roughness: 0.5, side: THREE.DoubleSide }));
  return ra;
}
