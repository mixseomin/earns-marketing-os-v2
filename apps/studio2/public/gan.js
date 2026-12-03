// tra-repo-ok: dán keo nội bộ trên three.js (Object3D.localToWorld / worldToLocal) — ngành gọi là Child Of + Shrinkwrap + Follow Path; không có thư viện ghép sẵn cho dòng thời gian riêng của Studio 2
/** GẮN CHA–CON THEO THỜI GIAN (anh 03/12/2026: "Cầm bởi… mở rộng cho mọi đối tượng — con bọ chạy khắp người rồi chui vào trong").
 *  vi_tri[].doan = [{ cha, diem: [{ k, mat? }], tu, den, bam?, tt? }] — trong khoảng [tu, den] của shot vật đi theo CHA:
 *    · cha  : tên người / đồ trên mặt bằng.
 *    · diem : các điểm trên cha theo thứ tự đi qua (một điểm = đứng yên ở đó, như hộp diêm trong tay). k = mã điểm (DIEM_NGUOI / DIEM_DO),
 *             mat = mặt của đoạn thân đó (truoc / sau / trai / phai / tren / duoi; mặc định truoc). Toạ độ tính trong HỆ của khớp, nên người đi / vẫy / ngồi thì đường vẫn dính.
 *    · bam  : true = BÁM MẶT (bò trên da, không xuyên người, bụng hướng vào người); false = ở TÂM đoạn thân (đồ cầm trong lòng bàn tay).
 *    · tt   : 'ngoai' (hiện) · 'trong' (đã chui vào áo / túi / hộp — ảnh xuất ẩn, khung soạn vẽ mờ) · 'lo' (lún nửa người vào, đầu thò ra).
 *  Ngoài mọi đoạn: vật đi theo đường sàn của chính nó (tam / den / nhip) như cũ. Trường cũ cam = "X" đọc thành một đoạn [0, 1] ở bàn tay phải X. */
import * as THREE from './lib/three-0.169.0/three.module.min.js';

/** điểm trên NGƯỜI: khớp (rig.J), thứ tự khối trong khớp (0 = đoạn thân, 1 = bàn tay / bàn chân), tên đọc */
export const DIEM_NGUOI = {
  tay_p: ['khuyu_p', 1, 'Bàn tay phải'], tay_t: ['khuyu_t', 1, 'Bàn tay trái'],
  cang_tay_p: ['khuyu_p', 0, 'Cẳng tay phải'], cang_tay_t: ['khuyu_t', 0, 'Cẳng tay trái'],
  bap_tay_p: ['vai_p', 0, 'Bắp tay phải'], bap_tay_t: ['vai_t', 0, 'Bắp tay trái'],
  nguc: ['nguc', 0, 'Ngực'], bung: ['than', 0, 'Bụng'], hong: ['hong', 0, 'Hông'], co: ['co', 0, 'Cổ'], dau: ['dau', 0, 'Đầu'],
  dui_p: ['dui_p', 0, 'Đùi phải'], dui_t: ['dui_t', 0, 'Đùi trái'], cang_chan_p: ['goi_p', 0, 'Cẳng chân phải'], cang_chan_t: ['goi_t', 0, 'Cẳng chân trái'],
  ban_chan_p: ['goi_p', 1, 'Bàn chân phải'], ban_chan_t: ['goi_t', 1, 'Bàn chân trái'],
};
/** điểm trên ĐỒ (không có khớp): theo hộp bao */
export const DIEM_DO = { tren: 'Mặt trên', tam: 'Giữa', trong: 'Bên trong' };
export const MAT = { truoc: [0, 0, 1], sau: [0, 0, -1], trai: [1, 0, 0], phai: [-1, 0, 0], tren: [0, 1, 0], duoi: [0, -1, 0] };
export const TEN_MAT = { truoc: 'mặt trước', sau: 'mặt sau', trai: 'bên trái', phai: 'bên phải', tren: 'phía trên', duoi: 'phía dưới' };
export const TT = { ngoai: 'Ở ngoài', trong: 'Chui vào trong (ẩn)', lo: 'Lộ một phần' };

/** các đoạn gắn của một vi_tri (đọc cả trường cũ cam) */
export function doanCua(v) {
  if (Array.isArray(v?.doan) && v.doan.length) return v.doan.filter((d) => d?.cha && Array.isArray(d.diem) && d.diem.length).map((d) => ({ tu: 0, den: 1, ...d }));
  return v?.cam ? [{ cha: v.cam, diem: [{ k: 'tay_p' }], tu: 0, den: 1, bam: false, tt: 'ngoai' }] : [];
}
/** đoạn đang chạy ở mốc u (đoạn sau thắng khi chạm mép) */
export const doanTai = (v, u) => { const ds = doanCua(v); let r = null; for (const d of ds) if (u >= d.tu - 1e-6 && u <= d.den + 1e-6) r = d; return r; };

const rigCua = (g) => { let r = null; g?.traverse((x) => { if (!r && x.userData?.rig) r = x; }); return r; };
const khoiCua = (j, i) => j.children.filter((x) => x.isMesh)[i] ?? j.children.find((x) => x.isMesh);
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _q = new THREE.Quaternion();

/** một điểm (k, mat) trên cha g ở dáng hiện tại → { p: toạ độ thế giới, n: pháp tuyến thế giới } */
function diemThe(g, dm, bam) {
  g.updateMatrixWorld(true); const rig = rigCua(g), d = new THREE.Vector3(...(MAT[dm.mat] || MAT.truoc));
  if (rig) { const [jt, i] = DIEM_NGUOI[dm.k] || DIEM_NGUOI.tay_p, j = rig.userData.rig.J[jt], m = j && khoiCua(j, i); if (!m) return null;
    const c = m.position.clone(), a = m.scale.clone().multiplyScalar(0.5);
    if (!bam) return { p: j.localToWorld(c), n: new THREE.Vector3(0, 1, 0) };
    const t = 1 / Math.hypot(d.x / a.x, d.y / a.y, d.z / a.z), p = c.clone().addScaledVector(d, t);
    const n = new THREE.Vector3(d.x / (a.x * a.x), d.y / (a.y * a.y), d.z / (a.z * a.z)).normalize().applyQuaternion(j.getWorldQuaternion(_q));
    return { p: j.localToWorld(p), n }; }
  const h = new THREE.Box3().setFromObject(g); if (h.isEmpty()) return { p: g.getWorldPosition(new THREE.Vector3()), n: new THREE.Vector3(0, 1, 0) };
  const c = h.getCenter(new THREE.Vector3());
  return dm.k === 'tren' ? { p: new THREE.Vector3(c.x, h.max.y, c.z), n: new THREE.Vector3(0, 1, 0) } : { p: dm.k === 'trong' ? c : c, n: new THREE.Vector3(0, 1, 0) };
}
/** đẩy điểm p ra khỏi thân người g (mọi khối bầu dục), trả pháp tuyến ở chỗ đó — đường nội suy giữa hai điểm không xuyên qua người */
function epMat(g, p) { const rig = rigCua(g); if (!rig) return null; let best = null;
  rig.traverse((m) => { if (!m.isMesh || m.geometry?.type !== 'SphereGeometry') return; const q = m.worldToLocal(_a.copy(p)), r = q.length() / 0.5; if (!best || r < best.r) best = { m, r, q: q.clone() }; });
  if (!best) return null; const { m, q } = best; if (q.lengthSq() < 1e-9) q.set(0, 0, 0.5);
  const s = q.clone().setLength(0.5), pW = m.localToWorld(s.clone()), cW = m.getWorldPosition(_b);
  return { p: best.r < 1 ? pW : p.clone(), n: pW.clone().sub(cW).normalize() }; }

/** đặt nhóm vật gv theo đoạn d ở mốc u. cao = chiều cao vật (cm). Trả 'ngoai' | 'trong' | 'lo' */
function datTheoDoan(gv, gCha, d, u, cao) {
  const n = d.diem.length, s = d.den > d.tu ? Math.min(1, Math.max(0, (u - d.tu) / (d.den - d.tu))) : 0, k = Math.min(n - 1, Math.floor(s * (n - 1))), f = n > 1 ? s * (n - 1) - k : 0;
  const A = diemThe(gCha, d.diem[k], d.bam), B = n > 1 ? diemThe(gCha, d.diem[Math.min(n - 1, k + 1)], d.bam) : A; if (!A || !B) return null;
  let p = A.p.clone().lerp(B.p, f), nn = A.n.clone().lerp(B.n, f).normalize();
  if (d.bam) { const e = epMat(gCha, p); if (e) { p = e.p; nn = e.n; } }
  const tt = d.tt || 'ngoai';
  if (d.bam) { // đứng trên da: trục lên của vật = pháp tuyến, mũi quay theo chiều bò
    const di = B.p.clone().sub(A.p); di.addScaledVector(nn, -di.dot(nn)); const y = nn, z = di.lengthSq() > 1e-6 ? di.normalize() : new THREE.Vector3(0, 0, 1).addScaledVector(nn, -nn.z).normalize(), x = new THREE.Vector3().crossVectors(y, z).normalize();
    gv.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, new THREE.Vector3().crossVectors(x, y)));
    gv.position.copy(p).addScaledVector(nn, tt === 'lo' ? -0.55 * cao : 0); }
  else { gCha.updateMatrixWorld(true); gv.quaternion.copy(gCha.getWorldQuaternion(_q)); gv.position.copy(p); gv.position.y -= cao / 2; }
  return tt;
}

/** ÁP MỌI ĐOẠN GẮN của một cảnh ở mốc u. ds = [{ v (vi_tri thô), g (nhóm three) }]; cao(ten) = chiều cao vật; an(g, tt) = cách hiện trạng thái trong / lộ.
 *  Cha được đặt TRƯỚC con (gắn lồng: que diêm trong hộp, hộp trong tay), vòng lặp A↔B thì bỏ qua đoạn khép vòng. Trả số vật đang gắn. */
export function apGan(ds, u, cao = () => 10, an = () => {}) {
  const theo = new Map(ds.map((x) => [x.v.ten, x])), xong = new Set(), dang = new Set(); let so = 0;
  const lam = (x) => { if (xong.has(x.v.ten)) return; if (dang.has(x.v.ten)) return; dang.add(x.v.ten);
    const d = doanTai(x.v, u), cha = d && theo.get(d.cha);
    if (d && cha && cha !== x) { lam(cha); if (!dang.has(cha.v.ten) || xong.has(cha.v.ten)) { const tt = datTheoDoan(x.g, cha.g, d, u, cao(x.v.ten)); if (tt) { so++; an(x.g, tt); } } }
    else an(x.g, 'ngoai');
    dang.delete(x.v.ten); xong.add(x.v.ten); };
  for (const x of ds) lam(x);
  return so;
}
/** tên đọc của một đoạn (bảng cột chi tiết, nhật ký Lệnh AI) */
export const docDoan = (d) => `${d.cha}: ${d.diem.map((x) => (DIEM_NGUOI[x.k]?.[2] || DIEM_DO[x.k] || x.k) + (d.bam && x.mat && x.mat !== 'truoc' ? ` (${TEN_MAT[x.mat]})` : '')).join(' → ')}${d.tt && d.tt !== 'ngoai' ? ` · ${TT[d.tt]}` : ''} · ${Math.round(d.tu * 100)}–${Math.round(d.den * 100)}%`;
