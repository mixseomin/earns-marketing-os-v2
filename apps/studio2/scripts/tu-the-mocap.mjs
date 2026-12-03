// tra-repo-ok: dán keo nội bộ — đọc BVH CMU của kho mocap studio.on.tc rồi đổi sang góc khớp ma-nơ-canh Studio 2 (không có thư viện retarget nào hợp hệ khớp riêng này)
// DỰNG KHO MOCAP CHO STUDIO 2 (anh 03/12/2026 "làm cả hai bước": thư viện dáng + chuyển động thật).
// Nguồn: kho BVH của studio.on.tc — apps/xuong-video/scripts/bo-set/mocap/*.bvh (CMU), bảng đoạn + giây ở apps/xuong-video/scripts/bo-set/mesh/mocap.py › MOCAP,
// tên đọc ở apps/xuong-video/src/lib/xuong-video/mocap-kho.ts › MOCAP_KHO. Ra: apps/studio2/public/tu-the/mc.json — [{ key, ten, mo_ta, giay, vung, khung: [{khớp: quaternion [x,y,z,w]}] }].
// Cách đổi (retarget theo HƯỚNG xương, không chép góc Euler — tư thế nghỉ CMU là chữ T, ma-nơ-canh buông tay):
//   1. FK từng khung → toạ độ thế giới của mọi khớp. 2. Khung hông: trái = đùi trái − đùi phải, lên = trục Y; khung ngực: trái = vai trái − vai phải, lên = hông → cổ.
//   3. Mỗi đoạn tay / chân: hướng xương trong khung cha → quaternion từ (0,−1,0) (buông) tới hướng đó. 4. Bỏ hướng quay của khung đầu (người đứng đâu quay đâu do mặt bằng lo).
// Chạy: node apps/studio2/scripts/tu-the-mocap.mjs   (thêm mã vào mocap.py / mocap-kho.ts rồi chạy lại)
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const GOC = join(dirname(fileURLToPath(import.meta.url)), '../../..');
const { Vector3, Quaternion, Matrix4 } = await import(join(GOC, 'apps/studio2/public/lib/three-0.169.0/three.module.min.js'));

const FPS = 12;
// bảng đoạn: 'ten': ('ma', bd, 'vung', kt?, dau?, cuoi?)
const py = readFileSync(join(GOC, 'apps/xuong-video/scripts/bo-set/mesh/mocap.py'), 'utf8'), MOCAP = {};
for (const m of py.slice(py.indexOf('MOCAP = {'), py.indexOf('\n}', py.indexOf('MOCAP = {'))).matchAll(/'(\w+)':\s*\('([\d_]+)',\s*([\d.]+),\s*'(\w+)'(?:,\s*([\d.]+))?/g)) MOCAP[m[1]] = { ma: m[2], bd: +m[3], vung: m[4], kt: m[5] ? +m[5] : null };
const ts = readFileSync(join(GOC, 'apps/xuong-video/src/lib/xuong-video/mocap-kho.ts'), 'utf8'), TEN = {};
for (const m of ts.matchAll(/mc_(\w+):\s*\{\s*vi:\s*'([^']+)'/g)) TEN[m[1]] = m[2];

function docBvh(tep) {
  const s = readFileSync(tep, 'utf8'), [dau, than] = s.split(/MOTION/), khop = [], st = []; let cur = null;
  for (const dong of dau.split('\n').map((x) => x.trim()).filter(Boolean)) {
    const w = dong.split(/\s+/);
    if (w[0] === 'ROOT' || w[0] === 'JOINT') { cur = { ten: w[1], cha: st.at(-1) ?? null, off: null, kenh: [] }; khop.push(cur); }
    else if (w[0] === 'End') { cur = { ten: `${khop.at(-1).ten}_end`, cha: st.at(-1), off: null, kenh: [], cuoi: true }; khop.push(cur); }
    else if (w[0] === '{') st.push(khop.indexOf(cur));
    else if (w[0] === '}') { st.pop(); cur = khop[st.at(-1)] ?? null; }
    else if (w[0] === 'OFFSET') cur.off = new Vector3(+w[1], +w[2], +w[3]);
    else if (w[0] === 'CHANNELS') cur.kenh = w.slice(2, 2 + +w[1]);
  }
  const ds = than.trim().split('\n'), dt = +ds[1].split(':')[1], khung = ds.slice(2).map((l) => l.trim().split(/\s+/).map(Number));
  return { khop, dt, khung };
}
/** FK: toạ độ thế giới của mọi khớp ở một khung */
function fk(b, so) {
  const M = [], P = {}; let i = 0;
  for (const [j, k] of b.khop.entries()) {
    const m = new Matrix4().makeTranslation(k.off.x, k.off.y, k.off.z);
    for (const c of k.kenh) { const v = so[i++]; if (c === 'Xposition') m.multiply(new Matrix4().makeTranslation(v, 0, 0)); else if (c === 'Yposition') m.multiply(new Matrix4().makeTranslation(0, v, 0)); else if (c === 'Zposition') m.multiply(new Matrix4().makeTranslation(0, 0, v));
      else if (c === 'Xrotation') m.multiply(new Matrix4().makeRotationX((v * Math.PI) / 180)); else if (c === 'Yrotation') m.multiply(new Matrix4().makeRotationY((v * Math.PI) / 180)); else if (c === 'Zrotation') m.multiply(new Matrix4().makeRotationZ((v * Math.PI) / 180)); }
    M[j] = k.cha == null ? m : M[k.cha].clone().multiply(m); P[k.ten] = new Vector3().setFromMatrixPosition(M[j]);
  }
  return P;
}
/** quaternion của khung (trái = x, lên ≈ y, trước = z = trái × lên) */
function khungQ(trai, len) { const x = trai.clone().normalize(), z = new Vector3().crossVectors(x, len).normalize(), y = new Vector3().crossVectors(z, x).normalize(); return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(x, y, z)); }
// lưu QUATERNION [x,y,z,w] (3 số lẻ): góc Euler nhảy ±180° làm nội suy giữa hai khung lật tay
const XUONG = new Vector3(0, -1, 0), deg = (q) => { if (q.w < 0) q.set(-q.x, -q.y, -q.z, -q.w); return [q.x, q.y, q.z, q.w].map((r) => Math.round(r * 1000) / 1000); };
const q1 = (dirW, chaQ) => new Quaternion().setFromUnitVectors(XUONG, dirW.clone().applyQuaternion(chaQ.clone().invert()).normalize());
const TREN = ['than', 'nguc', 'co', 'dau', 'vai_t', 'khuyu_t', 'vai_p', 'khuyu_p'];

function doiKhung(P, yaw0) {
  const Y = new Vector3(0, 1, 0), bo = new Quaternion().setFromAxisAngle(Y, -yaw0), p = (t) => P[t].clone().applyQuaternion(bo), d = (a, b) => p(b).sub(p(a));
  const qHong = khungQ(d('RightUpLeg', 'LeftUpLeg'), Y), qNguc = khungQ(d('RightArm', 'LeftArm'), d('Hips', 'Neck'));
  const qDauW = khungQ(d('RightArm', 'LeftArm'), d('Neck1', 'Head_end').lengthSq() > 0.01 ? d('Neck1', 'Head_end') : d('Neck', 'Head'));
  const r = {}, qThanNguc = qHong.clone().invert().multiply(qNguc), qThan = new Quaternion().slerp(qThanNguc, 0.5), qN = qThan.clone().invert().multiply(qThanNguc);
  const qNguc2 = qHong.clone().multiply(qThan).multiply(qN), qCoDau = qNguc2.clone().invert().multiply(qDauW), qCo = new Quaternion().slerp(qCoDau, 0.4), qD = qCo.clone().invert().multiply(qCoDau);
  r.hong = deg(qHong); r.than = deg(qThan); r.nguc = deg(qN); r.co = deg(qCo); r.dau = deg(qD);
  for (const [b, L, R] of [['t', 'Left', 'L'], ['p', 'Right', 'R']]) {
    const qVai = q1(d(`${L}Arm`, `${L}ForeArm`), qNguc2), qVaiW = qNguc2.clone().multiply(qVai), qKh = q1(d(`${L}ForeArm`, `${L}Hand`), qVaiW);
    const qDui = q1(d(`${L}UpLeg`, `${L}Leg`), qHong), qDuiW = qHong.clone().multiply(qDui), qGoi = q1(d(`${L}Leg`, `${L}Foot`), qDuiW);
    r[`vai_${b}`] = deg(qVai); r[`khuyu_${b}`] = deg(qKh); r[`dui_${b}`] = deg(qDui); r[`goi_${b}`] = deg(qGoi);
  }
  return r;
}
const yawCua = (P) => { const x = P.LeftUpLeg.clone().sub(P.RightUpLeg); x.y = 0; const z = new Vector3().crossVectors(x.normalize(), new Vector3(0, 1, 0)); return Math.atan2(z.x, z.z); };

const ra = [];
for (const [ten, m] of Object.entries(MOCAP)) {
  if (!TEN[ten]) continue;
  const b = docBvh(join(GOC, `apps/xuong-video/scripts/bo-set/mocap/${m.ma}.bvh`)), T = (b.khung.length - 1) * b.dt;
  const bd = Math.max(b.dt, m.bd), kt = Math.min(T, m.kt ?? bd + 4), buoc = Math.round(1 / FPS / b.dt), i0 = Math.round(bd / b.dt), i1 = Math.round(kt / b.dt);
  const khung = [];
  // bỏ hướng quay của diễn viên MỖI khung (đi vòng, quay đầu lại…): hướng người do mặt bằng (huong / đường đi) lo
  for (let i = i0; i <= i1; i += buoc) { const P = fk(b, b.khung[i]), k = doiKhung(P, yawCua(P)); if (m.vung === 'tren') for (const x of Object.keys(k)) if (!TREN.includes(x)) delete k[x]; if (m.vung === 'tren') delete k.hong; khung.push(k); }
  ra.push({ key: `mc_${ten}`, ten: TEN[ten][0].toUpperCase() + TEN[ten].slice(1), mo_ta: `Chuyển động thật (CMU ${m.ma}, ${(kt - bd).toFixed(1)} s${m.vung === 'tren' ? ', thân trên' : ''}) — chạy theo thời lượng shot.`, giay: +(kt - bd).toFixed(2), vung: m.vung, khung });
}
const tep = join(GOC, 'apps/studio2/public/tu-the/mc.json'); mkdirSync(dirname(tep), { recursive: true }); writeFileSync(tep, JSON.stringify(ra));
console.log(`${ra.length} đoạn mocap → ${tep} (${Math.round(JSON.stringify(ra).length / 1024)} KB)`);
