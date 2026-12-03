// Mặt bằng 3D của MỘT shot trên studio2: dựng bộ set + người + máy quay bằng three.js, kéo bằng TransformControls.
// Luật dựng chép từ apps/xuong-video/src/lib/xuong-video/bo-set-three.ts (cùng dung-set.py của Blender) — sửa luật bên đó thì sửa cả đây.
// Toạ độ dữ liệu: cm, x phải, y sâu, z lên → three (x, z, −y). huong 0 = mặt nhìn −y dữ liệu.
import * as THREE from './lib/three-0.169.0/three.module.min.js';
import CameraControls from './lib/camera-controls-3.1.2/camera-controls.module.js';
CameraControls.install({ THREE });
import { TransformControls } from './lib/three-0.169.0/TransformControls.js';

export const V = (p) => new THREE.Vector3(p[0] ?? 0, p[2] ?? 0, -(p[1] ?? 0));
const raV = (v) => [Math.round(v.x), Math.round(-v.z), Math.round(v.y)];
export { laKinh, vatHien, fovMay } from './mb-chung.js?v=__BAN__';
import { laKinh, vatHien, fovMay, khoaDs, mayTai, choTai, mauDuong, huongTai, diTuDang, tuTheBay } from './mb-chung.js?v=__BAN__';
import { dangTai, coDongDang } from './tu-the.js?v=__BAN__';
import { apGan } from './gan.js?v=__BAN__';

const vl = new Map();
function chat(mau, sang = 0, mo = 1) { const k = `${mau}|${sang}|${mo}`; if (!vl.has(k)) vl.set(k, new THREE.MeshStandardMaterial({ color: mau, roughness: 0.6, emissive: sang ? mau : '#000000', emissiveIntensity: sang ? Math.min(1, sang / 3) : 0, transparent: mo < 1, opacity: mo, depthWrite: mo >= 1 })); return vl.get(k); }

const khoKhan = new Map();
function khanHinh(wd, NT = 56, NV = 26) {
  const khoa = Math.round(wd * 100); const co = khoKhan.get(khoa); if (co) return co.clone();
  const p = [], ix = [];
  for (let j = 0; j <= NV; j++) { const t = j / NV, f = t < 0.32 ? Math.sqrt(Math.max(0, 1 - (1 - t / 0.32) ** 2)) * 0.56 : 0.56 + 0.44 * ((t - 0.32) / 0.68) ** 1.5, k = wd + (1 - wd) * t;
    for (let i = 0; i < NT; i++) { const g = (2 * Math.PI * i) / NT; let z = 1 - t; if (t > 0.62) { const q = ((t - 0.62) / 0.38) ** 2; z -= q * (0.13 * Math.abs(Math.cos(2 * g)) ** 4 + 0.025 * Math.sin(11 * g)); } p.push(0.5 * f * Math.cos(g), Math.max(0, z) - 0.5, -0.5 * f * k * Math.sin(g)); } }
  for (let j = 0; j < NV; j++) for (let i = 0; i < NT; i++) { const a = j * NT + i, b = j * NT + ((i + 1) % NT); ix.push(a, b + NT, b, a, a + NT, b + NT); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); khoKhan.set(khoa, g); return g.clone();
}

const TL = { chan: 0.039, cang: 0.246, dui: 0.245, hong: 0.1, bung: 0.1, nguc: 0.13, co: 0.052, dau: 0.13, vai: 0.129, tay_tren: 0.186, tay_duoi: 0.146, ban_tay: 0.108, hong_rong: 0.095 };
/** MA-NƠ-CANH CÓ KHỚP (anh 03/12/2026: quay đầu, đứng ngồi theo thư viện dáng tu-the.js): cùng tỉ lệ TL như trước, mỗi khớp là một Group
 *  (hong → than → nguc → co → dau; nguc → vai → khuyu; hong → dui → goi). Dáng đặt bằng datDang(g, khop) — hông tự hạ cho chân / gối / mông chạm sàn. */
export function nguoiKhop(H, da, ao, mo) {
  const L = Object.fromEntries(Object.entries(TL).map(([k, v]) => [k, v * H])), g = new THREE.Group(), J = {}, moc = [], tay = {};
  const nhom = (cha, ten, x, y, z) => { const o = new THREE.Group(); o.position.copy(V([x, y, z])); o.rotation.order = 'YXZ'; cha.add(o); if (ten) J[ten] = o; return o; };
  const k = (cha, x, y, z0, w, d, c, mau) => cha.add(khoi({ hinh: 'cau', co: [w, d, c], tam: [x, y, z0], mau }, [0, 0], 0, mo));
  const e = (cha, x, z0, rx, ry, dai, mau, y = 0) => k(cha, x, y, z0, rx * 2, ry * 2, dai, mau);
  const zH = L.chan + L.cang + L.dui, hong = nhom(g, 'hong', 0, 0, zH);
  e(hong, 0, -L.hong * 0.6, L.hong_rong * 1.05, 0.1 * H, L.hong, ao); moc.push(nhom(hong, null, 0, 0, -L.hong * 0.6));
  const than = nhom(hong, 'than', 0, 0, 0); e(than, 0, 0, 0.085 * H, 0.06 * H, L.bung, ao);
  const nguc = nhom(than, 'nguc', 0, 0, L.bung); e(nguc, 0, 0, 0.11 * H, 0.068 * H, L.nguc, ao);
  const co = nhom(nguc, 'co', 0, 0, L.nguc); e(co, 0, 0, 0.03 * H, 0.03 * H, L.co, da);
  const dau = nhom(co, 'dau', 0, 0, L.co); e(dau, 0, 0, 0.046 * H, 0.056 * H, L.dau, da); e(dau, 0, L.dau * 0.38, 0.008 * H, 0.012 * H, 0.02 * H, da, -0.05 * H);
  // NÉT MẶT (anh 01/12/2026 "đoạn cuối không thấy mặt cô bé"): hai mắt + miệng sẫm ở mặt trước đầu (−y) — nhìn khung biết ngay đang thấy mặt hay gáy
  { const cm = '#2a1f1a'; for (const s0 of [-1, 1]) k(dau, s0 * 0.019 * H, -0.05 * H, L.dau * 0.52, 0.014 * H, 0.008 * H, 0.012 * H, cm); k(dau, 0, -0.052 * H, L.dau * 0.24, 0.022 * H, 0.006 * H, 0.006 * H, '#7a3b34'); }
  for (const [s, b] of [[1, 't'], [-1, 'p']]) { // trái người = +x (người nhìn −y dữ liệu)
    const xv = s * L.vai * 1.03, vai = nhom(nguc, `vai_${b}`, xv, 0, L.nguc * 0.88); e(vai, 0, -L.tay_tren, 0.03 * H, 0.03 * H, L.tay_tren, ao);
    const kh = nhom(vai, `khuyu_${b}`, 0, 0, -L.tay_tren); e(kh, 0, -L.tay_duoi, 0.024 * H, 0.024 * H, L.tay_duoi, da); e(kh, 0, -L.tay_duoi - L.ban_tay, 0.018 * H, 0.01 * H, L.ban_tay, da);
    tay[b] = nhom(kh, null, 0, 0, -L.tay_duoi - L.ban_tay * 0.5); // lòng bàn tay: chỗ đặt đồ đang cầm (vi_tri[].cam)
    const xd = s * L.hong_rong * 0.55, dui = nhom(hong, `dui_${b}`, xd, 0, 0); e(dui, 0, -L.dui, 0.045 * H, 0.045 * H, L.dui, ao);
    const goi = nhom(dui, `goi_${b}`, 0, 0, -L.dui); e(goi, 0, -L.cang, 0.034 * H, 0.034 * H, L.cang, ao); e(goi, 0, -L.cang - L.chan * 0.8, 0.026 * H, 0.04 * H, L.chan * 1.1, ao, -0.02 * H);
    moc.push(goi, nhom(goi, null, 0, -0.06 * H, -L.cang - L.chan), nhom(goi, null, 0, 0.02 * H, -L.cang - L.chan)); }
  g.userData.rig = { J, moc, zH, tay }; return g;
}
const D2R = Math.PI / 180, _v = new THREE.Vector3(), _m = new THREE.Matrix4();
/** đặt dáng (khớp → quaternion [x,y,z,w] từ tu-the.js › dangTai, hoặc góc độ [rx,ry,rz]) cho ma-nơ-canh có khớp g — rồi hạ hông cho điểm thấp nhất chạm sàn */
export function datDang(g, khop) { const rig = g?.userData?.rig; if (!rig) return;
  for (const [ten, o] of Object.entries(rig.J)) { const a = khop?.[ten]; if (a?.length === 4) o.quaternion.set(a[0], a[1], a[2], a[3]); else o.rotation.set((a?.[0] || 0) * D2R, (a?.[1] || 0) * D2R, (a?.[2] || 0) * D2R); }
  const h = rig.J.hong; h.position.y = rig.zH; g.updateMatrixWorld(true); _m.copy(g.matrixWorld).invert();
  let thap = Infinity; for (const m of rig.moc) { m.getWorldPosition(_v).applyMatrix4(_m); thap = Math.min(thap, _v.y); }
  h.position.y = rig.zH - thap; g.updateMatrixWorld(true); }
/** tìm ma-nơ-canh có khớp bên trong một nhóm (nhanVat) */
const rigTrong = (g) => { let r = null; g.traverse((x) => { if (!r && x.userData?.rig) r = x; }); return r; };
export function datDangNv(g, khop) { const r = rigTrong(g); if (r) datDang(r, khop); }
/** QUAY ĐẦU THEO NHÌN AI (vi_tri.nhin_ai lúc đầu → nhin_ai_den lúc cuối): thân giữ hướng (theo đường đi), chỉ cổ + đầu quay về phía người / đồ đó, tối đa ±80°.
 *  ds = [{ v, g }] mọi người / đồ của cảnh ở mốc u (g đã đặt chỗ + dáng). */
function quayDau(ds, u) { const theo = new Map(ds.map((x) => [x.v.ten, x.g])), r = (d) => (((d % 360) + 540) % 360) - 180;
  for (const { v, g } of ds) { const R = rigTrong(g)?.userData.rig; if (!R || (!v.nhin_ai && !v.nhin_ai_den)) continue;
    const lech = (ten) => { const t = ten && theo.get(ten); if (!t || t === g) return null; const a = t.getWorldPosition(new THREE.Vector3()), b = g.getWorldPosition(new THREE.Vector3());
      return Math.max(-80, Math.min(80, r((Math.atan2(a.x - b.x, a.z - b.z) * 180) / Math.PI - (g.rotation.y * 180) / Math.PI))); };
    const a = lech(v.nhin_ai), b = lech(v.nhin_ai_den), s0 = u * u * (3 - 2 * u), d = a != null && b != null ? a + (b - a) * s0 : a != null ? a * (v.nhin_ai_den ? 1 - s0 : 1) : (b ?? 0) * s0;
    if (Math.abs(d) < 0.5) continue; const Y = new THREE.Vector3(0, 1, 0);
    R.J.co?.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(Y, (0.4 * d * Math.PI) / 180)); R.J.dau?.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(Y, (0.6 * d * Math.PI) / 180)); } }
/** BAY (vi_tri.bay — phim thần thoại / viễn tưởng): thân chúi theo đường bay (+20° rướn tới như đang lướt), nghiêng vào khúc rẽ */
function datBay(g, v, u) { if (!v?.bay) return; const t = tuTheBay(v, u); g.rotation.order = 'YXZ'; g.rotation.x = ((20 - t.chui) * Math.PI) / 180; g.rotation.z = (-t.nghieng * Math.PI) / 180; }
/** khung soạn: vật đang 'trong' (chui vào áo / túi) vẽ MỜ để người soạn vẫn thấy chỗ; ảnh xuất thì ẩn hẳn (gan.js) */
const vlMo = new Map();
function moTrong(g, tt) { g.traverse((x) => { if (!x.isMesh) return; const goc = x.userData.vlGoc || x.material; x.userData.vlGoc = goc;
  if (tt !== 'trong') { x.material = goc; return; } if (!vlMo.has(goc.uuid)) { const c = goc.clone(); c.transparent = true; c.opacity = 0.28; c.depthWrite = false; vlMo.set(goc.uuid, c); } x.material = vlMo.get(goc.uuid); }); }

function khoi(p, goc = [0, 0], xoay = 0, mo = 1) {
  if (p.hinh === 'nguoi') { const a0 = (xoay * Math.PI) / 180, [x0, y0, z0] = [p.tam?.[0] ?? 0, p.tam?.[1] ?? 0, p.tam?.[2] ?? 0], n = nguoiKhop(p.co?.[2] ?? 170, p.mau, p.ao ?? p.mau, mo); datDang(n, dangTai(p, 0, p.tu_the === 'ngoi' ? 'ngoi_ghe' : null));
    n.position.copy(V([goc[0] + x0 * Math.cos(a0) - y0 * Math.sin(a0), goc[1] + x0 * Math.sin(a0) + y0 * Math.cos(a0), z0])); n.rotation.y = ((xoay + (p.xoay ?? 0)) * Math.PI) / 180; return n; }
  const m = chat(p.mau || '#888888', p.sang ?? 0, mo);
  if (p.hinh === 'day') { const d = (p.diem ?? []).map(V); if (d.length < 2) return new THREE.Group(); let duong;
    if (p.bac === 1) { duong = new THREE.CurvePath(); for (let i = 1; i < d.length; i++) duong.add(new THREE.LineCurve3(d[i - 1], d[i])); } else duong = new THREE.CatmullRomCurve3(d);
    return new THREE.Mesh(new THREE.TubeGeometry(duong, Math.max(16, d.length * 12), p.ban_kinh ?? 0.3, 8, false), m); }
  const [x, y, z] = [p.tam?.[0] ?? 0, p.tam?.[1] ?? 0, p.tam?.[2] ?? 0], [w, dd, c] = [p.co?.[0] ?? 1, p.co?.[1] ?? 1, p.co?.[2] ?? 1], a = (xoay * Math.PI) / 180;
  const gx = goc[0] + x * Math.cos(a) - y * Math.sin(a), gy = goc[1] + x * Math.sin(a) + y * Math.cos(a);
  let g, cy = z + c / 2, sy = c;
  if (p.hinh === 'hop') g = new THREE.BoxGeometry(1, 1, 1);
  else if (p.hinh === 'vom') { g = new THREE.SphereGeometry(0.5, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2); cy = z; sy = c * 2; }
  else if (p.hinh === 'khan') g = khanHinh(w / (dd || 1));
  else if (p.hinh === 'non' || p.hinh === 'coc') g = new THREE.CylinderGeometry(0.5 * (p.dinh ?? 0.4), 0.5, 1, 40);
  else if (p.hinh === 'vong') { const r = c / w / 2; g = new THREE.TorusGeometry(0.5 - r, r, 12, 48).rotateX(Math.PI / 2); sy = w; }
  else g = new THREE.SphereGeometry(0.5, 32, 16);
  const o = new THREE.Mesh(g, m); o.position.copy(V([gx, gy, cy])); o.scale.set(w, sy, dd); o.rotation.order = 'YXZ'; o.rotation.y = ((xoay + (p.xoay ?? 0)) * Math.PI) / 180; o.rotation.x = ((p.nghieng ?? 0) * Math.PI) / 180; return o;
}

function nhanVat(k, vt, mo = 1, u = 0) {
  const [w, d, h] = k.co || [45, 45, 170], trong = new THREE.Group();
  trong.add(khoi({ hinh: k.hinh, co: [w, d, h], mau: k.mau, sang: k.sang, dinh: k.dinh, tam: [0, 0, 0], ...(k.ao ? { ao: k.ao } : {}) }, [0, 0], 0, mo));
  const phan = [...(k.phan ?? [])];
  if (k.mat) { const e = Math.max(0.3, 0.26 * Math.min(w, h)), ex = 0.22 * w, [ey, ez] = [-d / 2 + e * 0.15, h * 0.62 - e / 2];
    for (const sx of [-1, 1]) { phan.push({ hinh: 'cau', co: [e, e, e], mau: '#ffffff', tam: [sx * ex, ey, ez] }); phan.push({ hinh: 'cau', co: [e * 0.5, e * 0.5, e * 0.5], mau: '#111111', tam: [sx * ex, ey - e * 0.38, ez + e * 0.25] }); } }
  for (const p of phan) trong.add(khoi(p, [0, 0], 0, mo));
  if (k.hinh === 'nguoi') datDangNv(trong, dangTai(vt, u, k.tu_the === 'ngoi' ? 'ngoi_ghe' : null));
  if (vt.nam) { trong.rotation.x = -Math.PI / 2; trong.position.set(0, d / 2, h / 2); }
  const g = new THREE.Group(); g.add(trong); g.position.copy(V([vt.tam[0], vt.tam[1], vt.tam[2] ?? 0])); g.rotation.y = ((vt.huong ?? 0) * Math.PI) / 180; return g;
}

/** Cắt lớp: tấm nền mỏng (≤ 12 cm) nằm giữa máy xem và lòng phòng thì ẩn; sàn không bao giờ ẩn khi máy ở trên nó. */
function catLop(canh, may) {
  const nen = canh.children.filter((o) => o.userData.nen);
  if (!canh.userData.tamPhong) { const h = new THREE.Box3(); for (const o of nen) { o.userData.hop = new THREE.Box3().setFromObject(o); h.union(o.userData.hop); } canh.userData.tamPhong = h.isEmpty() ? new THREE.Vector3() : h.getCenter(new THREE.Vector3()); }
  const tam = canh.userData.tamPhong;
  for (const o of nen) for (const t of o.children.length > 1 ? o.children : [o]) {
    const h = t === o ? o.userData.hop : new THREE.Box3().setFromObject(t), s = h.getSize(new THREE.Vector3()), ax = s.x <= s.y && s.x <= s.z ? 'x' : s.y <= s.z ? 'y' : 'z';
    if (s[ax] > 12) { t.visible = true; continue; }
    const p = may.position[ax]; if (ax === 'y' && (h.min.y + h.max.y) / 2 <= 50 && p > h.max.y) { t.visible = true; continue; }
    t.visible = (h.min[ax] + h.max[ax]) / 2 >= tam[ax] ? p < h.min[ax] : p > h.max[ax];
  }
}

const KHOI_MAC = { hinh: 'nguoi', co: [45, 30, 170], mau: '#c9a27e' };

/** Mở trình sửa 3D trong `el`. o = { set (BoSet|null), khoi {ten→khoi_3d}, may (may_3d thô của studio), doc (khung dọc?), ten }.
 *  cb.doi(patch) gọi khi THẢ tay (patch cùng dạng luuMay3dS2). Trả { huy(), cheDo(m) }. */
export function moMb3d(el, o, cb) {
  // MỘT MÁY, MỘT THỜI ĐIỂM (anh 01/12/2026, như Blender): máy quay, điểm ngắm, người / đồ đều đứng đúng chỗ của thời điểm kim timeline (u: 0 mở shot → 1 kết).
  // Kéo ở đâu thì sửa đúng mốc đó: đầu shot → chỗ mở, cuối shot → chỗ kết, giữa shot → khoá tại kim (thứ chưa chuyển động thì dời cả shot).
  // Đường máy là ống mảnh, các khoá (đầu / giữa / cuối) là hình thoi vàng kéo được.
  let u = Math.min(1, Math.max(0, o.u ?? (o.ket ? 1 : 0))), uGio = '';
  const may = JSON.parse(JSON.stringify(o.may)); if (!Array.isArray(may.vi_tri)) may.vi_tri = [];
  el.innerHTML = '<div class="m3-khung"><canvas class="m3-ve"></canvas><div class="m3-goc" title="Khung máy quay tại kim timeline"><span></span></div>'
    + '<div class="m3-nut"><button type="button" class="bt" data-m3="di" aria-pressed="true">Di chuyển</button><button type="button" class="bt" data-m3="xoay" aria-pressed="false">Xoay</button><button type="button" class="bt" data-m3="nhin" aria-pressed="false">Nhìn qua máy</button>'
    + (o.mauCd?.length ? '<label class="m3-duong" title="Kiểu chuyển máy quay trong shot theo cách gọi của ngành phim">Đường máy <select data-m3cd>'
      + o.mauCd.map(([k, t]) => `<option value="${k}"${(o.cm || '') === k ? ' selected' : ''}>${t}</option>`).join('') + '</select></label>' : '') + '</div>'
    + '<div class="m3-goi nho">Máy, điểm ngắm, người đứng đúng chỗ lúc kim timeline. Bấm để chọn, kéo (hoặc G) để dời, R xoay, F tới đối tượng. Ở đầu / cuối shot là sửa đầu / cuối; giữa shot là đặt khoá. Hình thoi vàng là khoá của đường máy.</div></div>';
  const cv = el.querySelector('.m3-ve'), goc = el.querySelector('.m3-goc');
  const r = new THREE.WebGLRenderer({ canvas: cv, antialias: true }); r.setPixelRatio(Math.min(2, devicePixelRatio || 1)); r.setScissorTest(true);
  const canh = new THREE.Scene(); canh.background = new THREE.Color('#3a3b44');
  canh.add(new THREE.HemisphereLight('#ffffff', '#5a4a3a', 1.6)); const den = new THREE.DirectionalLight('#ffffff', 1.4); den.position.set(60, 120, 80); canh.add(den);
  const them = may.them || [], hien = o.set ? new Set(vatHien(o.set.du_lieu?.vat || [], them).map((v) => v.ten)) : null;
  const keoDuoc = [];
  // đồ bộ set: đồ không phải mặt nền kéo được (o.suaSet) — thả tay trả độ dời cho trang lưu vào bộ set
  (o.set?.du_lieu?.vat || []).forEach((v, k) => { if (!hien.has(v.ten)) return; const mo = laKinh(v) ? 0.25 : 1, g = new THREE.Group();
    if ('phan' in v) for (const p of v.phan) g.add(khoi(p, v.goc, v.xoay ?? 0, mo)); else g.add(khoi(v, undefined, 0, mo)); if (v.nen) g.userData.nen = true;
    if (o.suaSet && !v.nen) { g.userData.keo = `set:${k}`; keoDuoc.push(g); } canh.add(g); });
  if (!o.set) canh.add(new THREE.GridHelper(2000, 20, '#6b6d7a', '#4a4c58'));
  const khoiCua = (t) => { const k = o.khoi?.[t] ?? Object.entries(o.khoi || {}).find(([x]) => x.toLowerCase() === String(t).toLowerCase())?.[1]; return k?.co ? k : KHOI_MAC; };
  // máy quay (một cái), điểm ngắm, khung nhìn của máy
  const camShot = new THREE.PerspectiveCamera(fovMay(+may.ong_kinh || 35, o.doc), o.doc ? 9 / 16 : 16 / 9, 1, 50000);
  const mayG = new THREE.Group(); mayG.userData.keo = 'may';
  mayG.add(new THREE.Mesh(new THREE.BoxGeometry(22, 16, 30), chat('#f2c770'))); const ong = new THREE.Mesh(new THREE.CylinderGeometry(6, 8, 14, 20), chat('#141a33')); ong.rotation.x = Math.PI / 2; ong.position.z = 22; mayG.add(ong);
  canh.add(mayG); keoDuoc.push(mayG);
  const nhinG = new THREE.Mesh(new THREE.SphereGeometry(12, 20, 12), chat('#f2c770', 2)); nhinG.userData.keo = 'nhin'; canh.add(nhinG); keoDuoc.push(nhinG);
  const tia = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineDashedMaterial({ color: '#f2c770', dashSize: 12, gapSize: 8 })); canh.add(tia);
  const camHelper = new THREE.CameraHelper(camShot); canh.add(camHelper);
  // đường máy (ống mảnh + mũi tên chiều đi), đường điểm ngắm (nét đứt)
  const duongMat = chat('#f2c770', 1.2), duongM = new THREE.Mesh(new THREE.BufferGeometry(), duongMat), muiM = new THREE.Mesh(new THREE.ConeGeometry(5, 14, 12), duongMat);
  const nhinDuong = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineDashedMaterial({ color: '#f2c770', dashSize: 10, gapSize: 8 })); canh.add(duongM, muiM, nhinDuong);
  // PHẦN ĐỘNG (dựng lại khi danh sách người / khoá đổi, không dựng lại cả cảnh): người, đường đi của người, hình thoi khoá máy
  let nvG = [], diemG = [], duongNv = [];
  const bo = (x) => { canh.remove(x); x.traverse?.((q) => q.geometry?.dispose()); const j = keoDuoc.indexOf(x); if (j >= 0) keoDuoc.splice(j, 1); };
  function dungDong() { const giu = chon?.userData.keo; for (const x of nvG) bo(x.g); for (const g of diemG) bo(g); for (const l of duongNv) bo(l); nvG = []; diemG = []; duongNv = [];
    may.vi_tri.forEach((v, i) => { if (!Array.isArray(v.tam)) return; const g = nhanVat(khoiCua(v.ten), v); g.userData.keo = `nv:${i}`; canh.add(g); keoDuoc.push(g); nvG.push({ g, i });
      if (v.den || v.nhip?.length || diTuDang(v)) { const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints([...Array(41)].map((_, j) => { const p = choTai(v, j / 40); return V([p[0], p[1], 3]); })), new THREE.LineBasicMaterial({ color: '#f2a23a' })); canh.add(l); duongNv.push(l); } });
    for (const n of may.ve || []) if (Array.isArray(n?.d) && n.d.length > 1) { const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(n.d.map((p) => V([p[0], p[1], 3]))), new THREE.LineBasicMaterial({ color: n.mau || '#e0457b' })); canh.add(l); duongNv.push(l); }
    // hình thoi: đầu shot, từng khoá giữa, cuối shot (chỉ khi máy có chuyển động)
    const thoi = (keo) => { const g = new THREE.Mesh(new THREE.OctahedronGeometry(7), chat('#f2c770', 1.2)); g.userData.keo = keo; canh.add(g); keoDuoc.push(g); diemG.push(g); };
    if (mayDong(may)) { thoi('kd:0'); (may.khoa || []).forEach((_, j) => thoi(`kh:${j}`)); thoi('kd:1'); }
    if (giu) { const g = keoDuoc.find((x) => x.userData.keo === giu); chonVat(g || null); } }
  const mayDong = (m) => !!(m.dat_den || m.nhin_den || m.khoa?.length);
  // áp một bản sửa lên bản thô (cùng luật apPatch máy chủ) — để xem trước NGAY lúc kéo đúng như sẽ lưu
  function apTho(m0, p) { const m = JSON.parse(JSON.stringify(m0));
    for (const k of ['dat', 'nhin', 'dat_den', 'nhin_den', 'khoa', 'nham', 'nham_tu', 'noi', 'ong_kinh']) if (k in p) { if (p[k] == null || p[k] === '') delete m[k]; else m[k] = p[k]; }
    for (const q of p.vi_tri || []) { const v = m.vi_tri.find((x) => x.ten === q.ten); if (!v) continue;
      for (const k of ['tam', 'huong', 'den', 'huong_den', 'nhip', 'noi', 'cam', 'doan', 'bay', 'huong_tu_do', 'dang', 'dang_den', 'dang_tu', 'dang_xong']) if (k in q) { if (q[k] == null) delete v[k]; else v[k] = q[k]; } }
    return m; }
  const uChot = () => (u < 0.02 ? 0 : u > 0.98 ? 1 : Math.round(u * 1000) / 1000);
  const tron = (a) => a.map((x) => Math.round(x));
  // ĐẶT MỌI THỨ đúng chỗ lúc kim theo bản thô m (đang kéo thì m = bản xem trước)
  function datTatCa(m) { const uu = uChot();
    for (const x of nvG) { const v = m.vi_tri[x.i]; if (!v) continue; const c = choTai(v, uu); x.g.position.copy(V([c[0], c[1], c[2] ?? v.tam[2] ?? 0])); x.g.rotation.set(0, (huongTai(v, uu) * Math.PI) / 180, 0); datBay(x.g, v, uu); datDangNv(x.g, dangTai(v, uu, khoiCua(v.ten).tu_the === 'ngoi' ? 'ngoi_ghe' : null)); }
    apGan(nvG.filter((x) => m.vi_tri[x.i]).map((x) => ({ v: m.vi_tri[x.i], g: x.g })), uu, (t) => khoiCua(t).co ?? [10, 10, 10], moTrong);
    quayDau(nvG.filter((x) => m.vi_tri[x.i]).map((x) => ({ v: m.vi_tri[x.i], g: x.g })), uu);
    const t = mayTai(m, uu); mayG.position.copy(V(t.dat)); nhinG.position.copy(V(t.nhin)); mayG.lookAt(nhinG.position);
    camShot.position.copy(mayG.position); camShot.lookAt(nhinG.position); camShot.updateMatrixWorld(); camHelper.update(); tia.geometry.setFromPoints([mayG.position, nhinG.position]); tia.computeLineDistances();
    for (const g of diemG) { const k = g.userData.keo, p = k === 'kd:0' ? m.dat : k === 'kd:1' ? m.dat_den || m.dat : m.khoa?.[+k.slice(3)]?.dat; if (p) g.position.copy(V(p)); }
    const pts = mauDuong(khoaDs(m, 'dat'), 60).map((p) => V(p)), co = pts.some((p) => p.distanceTo(pts[0]) > 1); duongM.visible = muiM.visible = co;
    if (co) { duongM.geometry.dispose(); duongM.geometry = new THREE.TubeGeometry(pts.length > 2 ? new THREE.CatmullRomCurve3(pts) : new THREE.LineCurve3(pts[0].clone(), pts[1].clone()), Math.max(1, pts.length * 2), 1.8, 6, false);
      const a = V(mayTai(m, 0.45).dat), b = V(mayTai(m, 0.55).dat), d = b.clone().sub(a); if (d.lengthSq() > 0.01) { muiM.position.copy(a).lerp(b, 0.5); muiM.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); } else muiM.visible = false; }
    const nn = [...Array(41)].map((_, j) => V(mayTai(m, j / 40).nhin)); nhinDuong.visible = nn.some((p) => p.distanceTo(nn[0]) > 1); if (nhinDuong.visible) { nhinDuong.geometry.setFromPoints(nn); nhinDuong.computeLineDistances(); }
    if (vien.visible && chon) vien.setFromObject(chon); }
  // BẢN SỬA của một đối tượng theo chỗ nó đang đứng trên cảnh, ở mốc kim
  const khoaTai = (sua) => { const uu = uChot(), t = mayTai(may, uu), ks = (may.khoa || []).map((k) => ({ ...k })), i = ks.findIndex((k) => Math.abs(k.u - uu) < 0.02);
    if (i >= 0) Object.assign(ks[i], sua, ks[i].nhin || sua.nhin ? {} : { nhin: tron(t.nhin) }); else ks.push({ u: uu, dat: tron(t.dat), nhin: tron(t.nhin), ...sua }); return ks.sort((a, b) => a.u - b.u); };
  function vaPatch(g) { const k = g.userData.keo, uu = uChot(), p = raV(g.position);
    if (k.startsWith('set:')) return { set: +k.slice(4), doi: p };
    if (k === 'kd:0') return { dat: p }; if (k === 'kd:1') return { dat_den: p }; if (k.startsWith('kh:')) return { khoa: (may.khoa || []).map((q, j) => (j === +k.slice(3) ? { ...q, dat: p } : q)) };
    const datDong = !!(may.dat_den || may.khoa?.length), nhinDong = !!(may.nhin_den || may.khoa?.some((q) => q.nhin));
    if (k === 'may' && !(cheDo === 'xoay' || modal?.loai === 'R')) { if (uu === 0 || !datDong && uu < 1) return { dat: p }; if (uu === 1) return { dat_den: p }; return { khoa: khoaTai({ dat: p }) }; }
    if (k === 'may' || k === 'nhin') { const n = raV(nhinG.position), bo = may.nham ? { nham: null } : {};
      if (uu === 0 || !nhinDong && uu < 1) return { nhin: n, ...bo }; if (uu === 1) return { nhin_den: n, ...bo }; return { khoa: khoaTai({ nhin: n }), ...bo }; }
    const v = may.vi_tri[+k.slice(3)]; let h = Math.round((g.rotation.y * 180) / Math.PI) % 360; if (h < 0) h += 360; const xy = [p[0], p[1]];
    if (uu === 0 || !(v.den || v.nhip?.length) && uu < 1) return { vi_tri: [{ ten: v.ten, tam: p, huong: h }] };
    if (uu === 1) return { vi_tri: [{ ten: v.ten, den: p, huong_den: h }] };
    const ds = (v.nhip || []).map((q) => ({ ...q })), i = ds.findIndex((q) => Math.abs(q.u - uu) < 0.02);
    if (i >= 0) Object.assign(ds[i], { p: xy, h }); else ds.push({ u: uu, p: xy, h }); ds.sort((a, b) => a.u - b.u);
    return { vi_tri: [{ ten: v.ten, nhip: ds, ...(v.den ? {} : { den: [v.tam[0], v.tam[1]] }) }] }; }
  // máy xem tự do: đứng chéo sau máy quay, cao hơn
  const t0 = mayTai(may, uChot()), datG = V(t0.dat), nhinGoc = V(t0.nhin), camTd = new THREE.PerspectiveCamera(50, 1, 1, 50000), huong = datG.clone().sub(nhinGoc);
  huong.y = 0; if (huong.lengthSq() < 1) huong.set(0, 0, 1);
  huong.normalize().multiplyScalar(Math.max(500, datG.distanceTo(nhinGoc) * 1.8)); camTd.position.copy(nhinGoc).add(huong).add(new THREE.Vector3(0, 380, 0));
  // MÁY XEM: camera-controls (yomotsu, MIT) — chuột trái xoay, chuột phải dời khung, lăn phóng về phía con trỏ, trôi mượt
  const ql = new CameraControls(camTd, cv); ql.dollyToCursor = true; ql.minDistance = 20; ql.maxDistance = 20000; ql.smoothTime = 0.12; ql.draggingSmoothTime = 0.08;
  // GIỮ GÓC NHÌN: trang truyền lại chỗ đứng + tâm xoay lần trước (o.xem), người xoay / phóng xong thì báo lại (cb.xem)
  if (Array.isArray(o.xem?.p) && Array.isArray(o.xem?.t)) ql.setLookAt(...o.xem.p, ...o.xem.t, false); else ql.setLookAt(camTd.position.x, camTd.position.y, camTd.position.z, nhinGoc.x, nhinGoc.y, nhinGoc.z, false);
  ql.update(0); const tamQl = () => ql.getTarget(new THREE.Vector3());
  const baoXem = (nguoi) => cb.xem?.({ p: camTd.position.toArray().map(Math.round), t: tamQl().toArray().map(Math.round) }, nguoi); if (!o.xem) baoXem(false);
  let nguoiXoay = false; ql.addEventListener('controlstart', () => { nguoiXoay = true; }); ql.addEventListener('rest', () => { if (nguoiXoay) { nguoiXoay = false; baoXem(true); } });
  const dongHo = new THREE.Clock(); let conSong = true; (function vong() { if (!conSong) return; if (ql.update(dongHo.getDelta())) ve(); requestAnimationFrame(vong); })();
  // trục kéo X / Y / Z (TransformControls); tay cầm sáng màu xanh lơ cho khỏi lẫn với đường máy vàng (góp ý #2011)
  const tc = new TransformControls(camTd, cv); tc.setSize(0.9); canh.add(tc.getHelper());
  const MAU_TAY = 0x22d3ee, tcG = tc._gizmo, tcCapNhat = tcG.updateMatrixWorld.bind(tcG);
  tcG.updateMatrixWorld = (f) => { tcCapNhat(f); tcG.traverse((h) => { if (h.material?.color?.getHex() === 0xffff00) h.material.color.setHex(MAU_TAY); }); };
  let cheDo = 'di', quaMay = false, chon = null, truoc = null, modal = null;
  // ĐANG CHỌN thấy rõ: khung vàng bao đối tượng + mũi tên kéo gắn vào nó
  const vien = new THREE.BoxHelper(new THREE.Object3D(), 0xf2c770); vien.visible = false; canh.add(vien);
  const chonVat = (g) => { chon = g || null; if (chon) { tc.attach(chon); vien.setFromObject(chon); vien.visible = true; } else { tc.detach(); vien.visible = false; } datCheDo(); };
  const laMay = () => chon?.userData.keo === 'may';
  const datCheDo = () => { const nv = chon && chon.userData.keo.startsWith('nv:'); tc.setMode(cheDo === 'xoay' && (nv || laMay()) ? 'rotate' : 'translate'); tc.showX = tc.showZ = !(cheDo === 'xoay' && nv); tc.showY = true;
    el.querySelectorAll('[data-m3]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.m3 === cheDo || (b.dataset.m3 === 'nhin' && quaMay)))); };
  const dauVet = () => chon && `${raV(chon.position).join()}|${Math.round(chon.rotation.y * 1e3)}|${raV(nhinG.position).join()}`;
  tc.addEventListener('dragging-changed', (e) => { ql.enabled = !e.value; if (e.value) { truoc = dauVet(); return; } if (chon && truoc !== dauVet()) cb.doi(vaPatch(chon)); });
  const nhinTheoMay = () => { const d = mayG.position.distanceTo(nhinG.position) || 300; nhinG.position.copy(mayG.position).add(new THREE.Vector3(0, 0, 1).applyQuaternion(mayG.quaternion).multiplyScalar(d)); };
  tc.addEventListener('objectChange', () => khiDoi());
  // đang kéo / xoay: dựng bản xem trước từ chính chỗ đối tượng đang đứng → mọi thứ phụ thuộc (điểm ngắm bám người, khung máy, đường máy) chạy theo ngay
  function khiDoi() { if (chon && chon.userData.keo.startsWith('nv:')) { chon.rotation.x = chon.rotation.z = 0; if (chon.position.y < 0) chon.position.y = 0; }
    if (laMay() && tc.mode === 'rotate') nhinTheoMay();
    if (chon && !chon.userData.keo.startsWith('set:')) datTatCa(apTho(may, vaPatch(chon))); else if (vien.visible && chon) vien.setFromObject(chon);
    ve(); }
  const bat = new THREE.Raycaster(), chuot = new THREE.Vector2(); let xuong = null, xuongTrung = null, keoTay = null, chonCuoi = null;
  const hienThat = (q) => { for (let x = q; x; x = x.parent) if (x.visible === false) return false; return true; };
  const datTia = (e) => { const b = cv.getBoundingClientRect(); chuot.set(((e.clientX - b.left) / b.width) * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1); bat.setFromCamera(chuot, camTd); };
  const laTayMay = (k) => /^(may|nhin|kh:|kd:)/.test(k);
  // THỨ DƯỚI CON TRỎ: tia bấm bỏ vật đang ẩn; người trước hết (đang chọn máy thì máy / điểm ngắm / khoá trước); hụt sát bên thì lấy cái gần nhất trên màn hình
  const vatDuoiChuot = (e) => { datTia(e); const dangMay = laTayMay(String(chon?.userData.keo || ''));
    const goc0 = (q) => { let g = q; while (g && !g.userData.keo) g = g.parent; return g; }, hang = (g) => { const k = String(g.userData.keo); if (dangMay && laTayMay(k)) return -1; return k.startsWith('nv:') ? 0 : k.startsWith('set:') ? 3 : 1; };
    const trung = bat.intersectObjects(keoDuoc, true).filter((h) => hienThat(h.object)).map((h) => goc0(h.object)).filter(Boolean).sort((x, y) => hang(x) - hang(y))[0]; if (trung) return trung;
    let gan = null, dMin = 12; const b2 = cv.getBoundingClientRect();
    for (const g of keoDuoc) { const k = String(g.userData.keo); if (k.startsWith('set:') || !hienThat(g)) continue; const hop = new THREE.Box3().setFromObject(g); if (hop.isEmpty()) continue;
      const c = hop.getCenter(new THREE.Vector3()), h = hop.max.y - hop.min.y;
      for (const y of [hop.min.y + h * 0.15, c.y, hop.max.y - h * 0.1]) { const q = new THREE.Vector3(c.x, y, c.z).project(camTd); if (q.z > 1) continue;
        const d = Math.hypot(b2.left + ((q.x + 1) / 2) * b2.width - e.clientX, b2.top + ((1 - q.y) / 2) * b2.height - e.clientY);
        const diem = dangMay && laTayMay(k) ? d - 20 : k.startsWith('nv:') ? d - 14 : d > 12 ? Infinity : d; if (diem < dMin) { dMin = diem; gan = g; } } }
    return gan; };
  // pha BẮT (trước camera-controls / TransformControls): trúng đối tượng thì giữ cú nhấn — máy xem không xoay; nhấn đúng mũi tên của đối tượng đang chọn thì để mũi tên kéo
  cv.addEventListener('pointerdown', (e) => { if (modal) { e.preventDefault(); e.stopImmediatePropagation(); ketModal(e.button === 0); return; }
    xuong = [e.clientX, e.clientY]; xuongTrung = null; if (e.button !== 0 || quaMay || tc.dragging) return;
    const g = vatDuoiChuot(e); xuongTrung = g; chonCuoi = g?.userData.keo || null; if (tc.object && tc.axis && (!g || g === chon)) { ql.enabled = false; return; }
    if (g && g !== chon) { chonVat(g); cb.chon?.(g.userData.keo); ve(); }
    if (!g) return; e.stopImmediatePropagation();
    // bấm giữ rồi kéo = dời trên mặt phẳng ngang chỗ nó đứng
    if (cheDo === 'di') { const mp = new THREE.Plane(new THREE.Vector3(0, 1, 0), -g.position.y), t = new THREE.Vector3();
      if (bat.ray.intersectPlane(mp, t)) { keoTay = { g, mp, lech: g.position.clone().sub(t), truoc: dauVet() }; try { cv.setPointerCapture(e.pointerId); } catch { /* vẫn kéo trong khung */ } } } }, true);
  cv.addEventListener('pointermove', (e) => { if (!keoTay) return; datTia(e); const t = new THREE.Vector3(); if (!bat.ray.intersectPlane(keoTay.mp, t)) return;
    keoTay.g.position.set(t.x + keoTay.lech.x, keoTay.g.position.y, t.z + keoTay.lech.z); khiDoi(); });
  cv.addEventListener('pointerup', (e) => { if (!modal && !quaMay) ql.enabled = true;
    if (keoTay) { const k = keoTay; keoTay = null; if (dauVet() !== k.truoc) { cb.doi(vaPatch(k.g)); return; } }
    if (!xuong || Math.hypot(e.clientX - xuong[0], e.clientY - xuong[1]) > 10 || tc.dragging || quaMay) return; const g = xuongTrung; xuongTrung = null;
    if (g || !chon) return; chonVat(null); cb.chon?.(null); ve(); });
  el.querySelector('.m3-nut').addEventListener('click', (e) => { const b = e.target.closest('[data-m3]'); if (!b) return;
    if (b.dataset.m3 === 'nhin') { quaMay = !quaMay; el.querySelector('.m3-duong')?.toggleAttribute('hidden', quaMay); tc.enabled = !quaMay; tc.getHelper().visible = !quaMay; ql.enabled = !quaMay; } else cheDo = b.dataset.m3; datCheDo(); ve(); });
  el.querySelector('[data-m3cd]')?.addEventListener('change', (e) => cb.mau?.(e.target.value));
  const phu = () => [camHelper, mayG, nhinG, tia, duongM, muiM, nhinDuong, vien, tc.getHelper(), ...diemG];
  function ve() {
    const W = el.clientWidth || 300, H = Math.max(160, el.clientHeight || 300); if (cv.width !== Math.round(W * r.getPixelRatio()) || cv.height !== Math.round(H * r.getPixelRatio())) r.setSize(W, H, false);
    const nhan = `Máy ${u <= 0.02 ? 'đầu shot' : u >= 0.98 ? 'cuối shot' : `lúc ${uGio || `${Math.round(u * 100)}%`}`} · ${may.ong_kinh || 35} mm`, sg = goc.querySelector('span'); if (sg && sg.textContent !== nhan) sg.textContent = nhan;
    const daHien = phu().map((x) => x.visible);
    if (quaMay) { phu().forEach((x) => { x.visible = false; }); const ws = Math.min(W, H * camShot.aspect), hs = ws / camShot.aspect; r.setViewport(0, 0, W, H); r.setScissor(0, 0, W, H); r.setClearColor('#111'); r.clear();
      r.setViewport((W - ws) / 2, (H - hs) / 2, ws, hs); r.setScissor((W - ws) / 2, (H - hs) / 2, ws, hs); catLop(canh, camShot); r.render(canh, camShot); goc.hidden = true; phu().forEach((x, j) => { x.visible = daHien[j]; }); return; }
    camTd.aspect = W / H; camTd.updateProjectionMatrix(); r.setViewport(0, 0, W, H); r.setScissor(0, 0, W, H); catLop(canh, camTd); r.render(canh, camTd);
    // ô nhỏ góc phải: đúng khung máy quay lúc kim (cùng cảnh, giấu đồ phụ)
    const hs = Math.round(Math.min(H * 0.42, (W * 0.38) / camShot.aspect)), ws = Math.round(hs * camShot.aspect); goc.hidden = false; goc.style.width = `${ws}px`; goc.style.height = `${hs}px`;
    phu().forEach((x) => { x.visible = false; }); r.setViewport(W - ws - 8, H - hs - 8, ws, hs); r.setScissor(W - ws - 8, H - hs - 8, ws, hs); catLop(canh, camShot); r.render(canh, camShot); phu().forEach((x, j) => { x.visible = daHien[j]; }); }
  // PHÍM KIỂU BLENDER khi trỏ chuột trong khung: G dời (X / Y / Z khoá trục), R xoay, chuột trái / Enter chốt, Esc / chuột phải huỷ, F tới đối tượng
  let troVao = false, chuotXY = [0, 0];
  const goiM = document.createElement('div'); goiM.className = 'm3-modal'; goiM.hidden = true; el.querySelector('.m3-khung').appendChild(goiM);
  const hienGoi = () => { if (!modal) { goiM.hidden = true; return; } goiM.hidden = false; goiM.textContent = modal.loai === 'G' ? `Dời${modal.truc ? ` theo trục ${modal.truc.toUpperCase()}` : ' trên mặt sàn'} · X / Y / Z khoá trục · bấm trái chốt · Esc huỷ` : 'Xoay hướng theo chuột · bấm trái chốt · Esc huỷ'; };
  cv.addEventListener('pointerenter', () => { troVao = true; }); cv.addEventListener('pointerleave', () => { troVao = false; });
  cv.addEventListener('pointermove', (e) => { chuotXY = [e.clientX, e.clientY]; if (modal) chayModal(e); });
  cv.addEventListener('contextmenu', (e) => { if (modal) e.preventDefault(); });
  function batModal(loai) { if (!chon || quaMay) return; const g = chon, k = g.userData.keo; if (loai === 'R' && !(k.startsWith('nv:') || k === 'may')) return;
    datTia({ clientX: chuotXY[0], clientY: chuotXY[1] }); const mp = new THREE.Plane(new THREE.Vector3(0, 1, 0), -g.position.y), a0 = new THREE.Vector3(); if (!bat.ray.intersectPlane(mp, a0)) a0.copy(g.position);
    modal = { loai, g, p0: g.position.clone(), r0: g.rotation.y, n0: nhinG.position.clone(), mp, a0, x0: chuotXY[0], y0: chuotXY[1], truc: null, vet: dauVet() }; tc.enabled = false; ql.enabled = false; hienGoi(); }
  function chayModal(e) { const m = modal, g = m.g;
    if (m.loai === 'G') { if (m.truc === 'z') { const cm = camTd.position.distanceTo(g.position) * 0.0025; g.position.set(m.p0.x, Math.max(0, m.p0.y + (m.y0 - e.clientY) * cm), m.p0.z); }
      else { datTia(e); const t = new THREE.Vector3(); if (!bat.ray.intersectPlane(m.mp, t)) return; const d = t.sub(m.a0); if (m.truc === 'x') d.z = 0; if (m.truc === 'y') d.x = 0; g.position.set(m.p0.x + d.x, m.p0.y, m.p0.z + d.z); } }
    else { const gocR = -(e.clientX - m.x0) * 0.012; if (g === mayG) nhinG.position.copy(m.n0).sub(mayG.position).applyAxisAngle(new THREE.Vector3(0, 1, 0), gocR).add(mayG.position); else g.rotation.y = m.r0 + gocR; }
    khiDoi(); }
  function ketModal(ok) { const m = modal; if (!m) return; const pt = ok ? vaPatch(m.g) : null; modal = null; tc.enabled = true; ql.enabled = true; hienGoi();
    if (!ok) { datTatCa(may); ve(); return; } if (dauVet() !== m.vet) cb.doi(pt); }
  const phim = (e) => { if (!(troVao || modal) || e.metaKey || e.ctrlKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName || '')) return; const k = e.key.toLowerCase();
    if (modal) { if (k === 'escape') ketModal(false); else if (k === 'enter') ketModal(true); else if (modal.loai === 'G' && k.length === 1 && 'xyz'.includes(k)) { modal.truc = modal.truc === k ? null : k; chayModal({ clientX: chuotXY[0], clientY: chuotXY[1] }); hienGoi(); } else return; e.preventDefault(); e.stopPropagation(); return; }
    if (k === 'g' || k === 'r') { if (!chon) return; e.preventDefault(); e.stopPropagation(); batModal(k.toUpperCase()); return; }
    if (k === 'f' && chon) { e.preventDefault(); e.stopPropagation(); ql.fitToBox(chon, true, { paddingTop: 60, paddingBottom: 60, paddingLeft: 60, paddingRight: 60 }).then(() => baoXem(true)); } };
  document.addEventListener('keydown', phim, true);
  dungDong(); datTatCa(may);
  const ro = new ResizeObserver(() => ve()); ro.observe(el); ve();
  // nhận bản thô mới (vừa lưu / trang sửa): người / khoá đổi số lượng thì dựng lại phần động, không dựng lại cả cảnh (không nháy)
  const dangDong = (m) => JSON.stringify([(m.vi_tri || []).map((v) => [v.ten, !!(v.den || v.nhip?.length), v.nhip?.length || 0]), mayDong(m), (m.khoa || []).length, m.ve || null]);
  function nhanMoi(m2) { const doiDang = dangDong(may) !== dangDong(m2); for (const k of Object.keys(may)) delete may[k]; Object.assign(may, JSON.parse(JSON.stringify(m2))); if (!Array.isArray(may.vi_tri)) may.vi_tri = [];
    camShot.fov = fovMay(+may.ong_kinh || 35, o.doc); camShot.updateProjectionMatrix(); if (doiDang) dungDong(); datTatCa(may); ve(); return true; }
  return { huy() { document.removeEventListener('keydown', phim, true); ro.disconnect(); tc.detach(); tc.dispose(); conSong = false; ql.dispose(); canh.traverse((x) => { if (x.geometry) x.geometry.dispose(); }); r.dispose(); el.innerHTML = ''; }, ve,
    nhan: nhanMoi, capNhat: nhanMoi,
    // kim timeline: u = mốc trong shot (0 mở, 1 kết) — mọi thứ đứng lại đúng chỗ lúc đó (chạy phim thì cả cảnh chạy theo)
    kim(u2, gio) { if (u2 == null || !isFinite(u2) || modal || keoTay || tc.dragging) return; const v = Math.min(1, Math.max(0, u2)); if (v === u && gio === uGio) return; u = v; uGio = gio || ''; datTatCa(may); ve(); },
    // nút Đầu / Cuối của trang: kim đã được đưa về đầu / cuối shot — chỉ cần đứng đúng mốc
    doiLuc(k) { const v = k ? 1 : 0; if (Math.abs(u - v) < 0.02) return; u = v; datTatCa(may); ve(); },
    // trang chọn từ ngoài (2D, cột chi tiết): key = 'nv:i' | 'may' | 'nhin' | 'kh:j' | 'kd:0' | 'kd:1' | 'set:i' | null
    chon(key) { const g = key ? keoDuoc.find((x) => x.userData.keo === key) || null : null; if (g === chon) return; chonVat(g); ve(); },
    chieu(p) { const b = cv.getBoundingClientRect(), q = V(p).project(camTd); return q.z > 1 ? null : [Math.round(b.left + ((q.x + 1) / 2) * b.width), Math.round(b.top + ((1 - q.y) / 2) * b.height)]; },
    manHinh(key) { const g = keoDuoc.find((x) => x.userData.keo === key); if (!g) return null; const b = cv.getBoundingClientRect(), p = new THREE.Box3().setFromObject(g).getCenter(new THREE.Vector3()).project(camTd); return p.z > 1 ? null : [Math.round(b.left + ((p.x + 1) / 2) * b.width), Math.round(b.top + ((1 - p.y) / 2) * b.height)]; },
    trangThai() { const h = tc.getHelper(); return { u, chon: chon?.userData.keo || null, gan: !!tc.object, hien: h.visible, che: tc.mode, mayXem: camTd.position.toArray().map(Math.round), xemBat: ql.enabled, chonCuoi, modal: modal?.loai || null, truc: tc.axis, keo: tc.dragging, may3: raV(mayG.position), nhin3: raV(nhinG.position), quaMay }; } };
}

/** KHUNG ANIMATIC của một shot chụp từ CHÍNH cảnh 3D của mặt bằng (anh 30/11/2026: ô nhỏ trên mặt bằng và Khung xem là một — phải thấy bối cảnh):
 *  bộ set của bối cảnh + người / đồ đứng ở chỗ đầu (luc 'dau') hoặc chỗ kết ('ket') + máy quay đúng ống kính, chỗ đặt, điểm ngắm lúc đó.
 *  o = { set, khoi, may (may_3d thô), doc, luc, W, H, nhan }. Trả data URL JPEG. Một bộ vẽ dùng chung cho mọi lần chụp. */
let BV = null;
const lerp = (a, b, t) => a + (b - a) * t, gocTai = (a, b, t) => a + ((((b - a) % 360) + 540) % 360 - 180) * t;
/** shot có chuyển động (người đi / xoay, máy di chuyển) → animatic cần nhiều khung */
export const coDong = (may) => !!(may?.dat_den || may?.nhin_den || may?.khoa?.length || (may?.vi_tri || []).some((v) => v.den || v.nhip?.length || (v.huong_den != null && v.huong_den !== v.huong) || coDongDang(v)));
/** màu nhân vật trong pass: rực, cách xa nhau, không trùng xám độ sâu */
export const MAU_PASS = ['#ff2bd6', '#ffd400', '#00e5ff', '#ff6a00', '#7cff00', '#8a5bff', '#ff0040', '#00ff9c'];
export function chupShot(o) {
  const W = o.W || (o.doc ? 360 : 640), H = o.H || (o.doc ? 640 : 360), u = o.u ?? (o.luc === 'ket' ? 1 : 0), may = o.may;
  if (!BV) { const cv = document.createElement('canvas'); BV = { cv, r: new THREE.WebGLRenderer({ canvas: cv, antialias: true, preserveDrawingBuffer: true }) }; }
  BV.r.setPixelRatio(1); BV.r.setSize(W, H, false);
  const canh = new THREE.Scene(); canh.background = new THREE.Color('#aab4c0'); canh.fog = new THREE.Fog('#aab4c0', 3000, 9000);
  canh.add(new THREE.HemisphereLight('#ffffff', '#5a4a3a', 1.7)); const den = new THREE.DirectionalLight('#ffffff', 1.3); den.position.set(80, 160, 60); canh.add(den);
  const them = may.them || [], hien = o.set ? new Set(vatHien(o.set.du_lieu?.vat || [], them).map((v) => v.ten)) : null;
  for (const v of o.set?.du_lieu?.vat || []) { if (!hien.has(v.ten)) continue; const g = new THREE.Group(), mo = laKinh(v) ? 0.25 : 1;
    if ('phan' in v) for (const p of v.phan) g.add(khoi(p, v.goc, v.xoay ?? 0, mo)); else g.add(khoi(v, undefined, 0, mo)); canh.add(g); }
  if (!o.set?.du_lieu?.vat?.length) canh.add(new THREE.GridHelper(4000, 40, '#7a7d8a', '#8d909c'));
  const khoiCua = (t) => { const k = o.khoi?.[t] ?? Object.entries(o.khoi || {}).find(([x]) => x.toLowerCase() === String(t).toLowerCase())?.[1]; return k?.co ? k : KHOI_MAC; };
  const nguoiDau = new Map();
  for (const v of may.vi_tri || []) { if (!Array.isArray(v.tam)) continue; const cho = choTai(v, u), h = huongTai(v, u);
    const g = nhanVat(khoiCua(v.ten), { ...v, tam: [cho[0], cho[1], cho[2] ?? 0], huong: h }, 1, u); datBay(g, v, u); nguoiDau.set(v.ten, g); canh.add(g); }
  // đồ đang trong tay ai: vào lòng bàn tay người cầm
  apGan((may.vi_tri || []).filter((v) => nguoiDau.has(v.ten)).map((v) => ({ v, g: nguoiDau.get(v.ten) })), u, (t) => khoiCua(t).co ?? [10, 10, 10], (g, tt) => { g.visible = tt !== 'trong'; });
  quayDau((may.vi_tri || []).filter((v) => nguoiDau.has(v.ten)).map((v) => ({ v, g: nguoiDau.get(v.ten) })), u);
  const { dat, nhin } = mayTai(may, u);
  const cam = new THREE.PerspectiveCamera(fovMay(+may.ong_kinh || 35, o.doc), W / H, 1, 50000); cam.position.copy(V([dat[0], dat[1], dat[2] ?? 150])); cam.lookAt(V([nhin[0], nhin[1], nhin[2] ?? 150])); cam.updateMatrixWorld();
  catLop(canh, cam);
  // PASS ĐIỀU KHIỂN (khuôn previs → video AI, anh 04/12/2026): bối cảnh = độ sâu xám (gần sáng, xa tối), mỗi nhân vật / đồ một màu phẳng riêng, nền đen, không nhãn.
  // Ảnh này là "bản vẽ chỗ đứng + đường máy" để model video-sang-video giữ đúng bố cục, chỉ vẽ da ảnh thật lên.
  if (o.pass) { canh.background = new THREE.Color('#000'); canh.fog = null; cam.near = 10; cam.far = o.xa || 4000; cam.updateProjectionMatrix();
    const sau = new THREE.ShaderMaterial({ uniforms: { xa: { value: cam.far } }, vertexShader: 'varying float z; void main(){ vec4 p = modelViewMatrix * vec4(position, 1.0); z = -p.z; gl_Position = projectionMatrix * p; }',
      fragmentShader: 'uniform float xa; varying float z; void main(){ float d = 1.0 - clamp(z / xa, 0.0, 1.0); gl_FragColor = vec4(vec3(0.08 + 0.87 * d), 1.0); }' });
    // độ sâu TUYẾN TÍNH (MeshDepthMaterial nén phi tuyến → cả bối cảnh ra đen)
    canh.traverse((x) => { if (x.isMesh) x.material = sau; if (x.isLine || x.isLineSegments) x.visible = false; });
    let i = 0; for (const [ten, g] of nguoiDau) { const m = new THREE.MeshBasicMaterial({ color: MAU_PASS[(o.mauPass?.[ten] ?? i++) % MAU_PASS.length] }); g.traverse((x) => { if (x.isMesh) x.material = m; }); }
    BV.r.render(canh, cam); const url = BV.cv.toDataURL('image/png'); canh.traverse((x) => { if (x.geometry) x.geometry.dispose(); }); return url; }
  BV.r.render(canh, cam);
  // nhãn: số shot, bối cảnh, đầu / cuối — vẽ đè lên ảnh
  const c2 = document.createElement('canvas'); c2.width = W; c2.height = H; const g2 = c2.getContext('2d'); g2.drawImage(BV.cv, 0, 0);
  // o.khongNhan: người dùng tắt "Dải nhãn shot" trong menu Hiện của Khung xem (góp ý #2002)
  if (!o.khongNhan) { g2.fillStyle = 'rgba(17,17,17,.62)'; g2.fillRect(0, 0, W, 22); g2.fillStyle = '#f2c770'; g2.font = '600 12px system-ui, sans-serif'; g2.textBaseline = 'middle';
  g2.fillText(u <= 0 ? 'ĐẦU shot' : u >= 1 ? 'CUỐI shot' : `${Math.round(u * 100)}% shot`, 6, 11); const t = String(o.nhan || ''); if (t) { g2.textAlign = 'right'; g2.fillText(t.length > 40 ? `${t.slice(0, 39)}…` : t, W - 6, 11); } }
  canh.traverse((x) => { if (x.geometry) x.geometry.dispose(); });
  return c2.toDataURL('image/jpeg', 0.78);
}

/** KHUNG XEM DÁNG (thư viện dáng của studio2): một ma-nơ-canh trên nền tối, góc 3/4 trước. Trả { ve(khop), anh(khop) → dataURL, huy() }. */
export function xemDang(cv, o = {}) {
  const r = new THREE.WebGLRenderer({ canvas: cv, antialias: true, preserveDrawingBuffer: true }); r.setPixelRatio(1); r.setSize(cv.width, cv.height, false);
  const canh = new THREE.Scene(); canh.background = new THREE.Color(o.nen || '#23252d'); canh.add(new THREE.HemisphereLight('#ffffff', '#5a4a3a', 1.7));
  const den = new THREE.DirectionalLight('#ffffff', 1.3); den.position.set(80, 160, 120); canh.add(den);
  const san = new THREE.Mesh(new THREE.CircleGeometry(70, 40), chat('#3a3d48')); san.rotation.x = -Math.PI / 2; canh.add(san);
  const H = o.cao || 130, n = nguoiKhop(H, o.da || '#d8b08c', o.ao || '#a8473c', 1); canh.add(n);
  const cam = new THREE.PerspectiveCamera(30, cv.width / cv.height, 1, 5000); cam.position.set(H * 0.95, H * 0.75, H * 1.7); cam.lookAt(0, H * 0.45, 0);
  const ve = (khop) => { datDang(n, khop); r.render(canh, cam); }; r.render(canh, cam); // vẽ nháp một lần: lần chụp đầu của ngữ cảnh mới hay ra ảnh trống
  return { ve, anh: (khop) => { ve(khop); return cv.toDataURL('image/jpeg', 0.8); }, huy: () => { canh.traverse((x) => x.geometry?.dispose()); r.dispose(); r.forceContextLoss(); } };
}
