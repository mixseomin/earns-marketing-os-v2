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
import { laKinh, vatHien, fovMay, khoaDs, mayTai, choTai, mauDuong, huongTai } from './mb-chung.js?v=__BAN__';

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
function nguoiThree(H, da, ao, mo, ngoi = false) {
  const L = Object.fromEntries(Object.entries(TL).map(([k, v]) => [k, v * H])), g = new THREE.Group();
  const k = (x, y, z0, w, d, c, mau) => g.add(khoi({ hinh: 'cau', co: [w, d, c], tam: [x, y, z0], mau }, [0, 0], 0, mo));
  const e = (x, z0, rx, ry, dai, mau, y = 0) => k(x, y, z0, rx * 2, ry * 2, dai, mau);
  const zH = ngoi ? L.chan + L.cang : L.chan + L.cang + L.dui;
  for (const s of [-1, 1]) { const x = s * L.hong_rong * 0.55;
    if (ngoi) { k(x, -L.dui - 0.02 * H, L.chan * 0.2, 0.052 * H, 0.08 * H, L.chan * 1.1, ao); k(x, -L.dui, L.chan, 0.068 * H, 0.068 * H, L.cang, ao); k(x, -L.dui / 2, zH - 0.045 * H, 0.09 * H, L.dui, 0.09 * H, ao); }
    else { e(x, L.chan * 0.2, 0.026 * H, 0.04 * H, L.chan * 1.1, ao, -0.02 * H); e(x, L.chan, 0.034 * H, 0.034 * H, L.cang, ao); e(x, L.chan + L.cang, 0.045 * H, 0.045 * H, L.dui, ao); }
    const xv = s * L.vai, zv = zH + L.bung + L.nguc * 0.88; e(xv * 1.02, zv - L.tay_tren, 0.03 * H, 0.03 * H, L.tay_tren, ao);
    if (ngoi) { k(xv * 1.04, -L.tay_duoi / 2, zv - L.tay_tren - 0.024 * H, 0.048 * H, L.tay_duoi, 0.048 * H, da); k(xv * 1.05, -L.tay_duoi - L.ban_tay / 2, zv - L.tay_tren - 0.018 * H, 0.036 * H, L.ban_tay, 0.02 * H, da); }
    else { e(xv * 1.04, zv - L.tay_tren - L.tay_duoi, 0.024 * H, 0.024 * H, L.tay_duoi, da); e(xv * 1.05, zv - L.tay_tren - L.tay_duoi - L.ban_tay, 0.018 * H, 0.01 * H, L.ban_tay, da); } }
  e(0, zH - L.hong * 0.6, L.hong_rong * 1.05, 0.1 * H, L.hong, ao); e(0, zH, 0.085 * H, 0.06 * H, L.bung, ao); e(0, zH + L.bung, 0.11 * H, 0.068 * H, L.nguc, ao);
  e(0, zH + L.bung + L.nguc, 0.03 * H, 0.03 * H, L.co, da); e(0, zH + L.bung + L.nguc + L.co, 0.046 * H, 0.056 * H, L.dau, da);
  e(0, zH + L.bung + L.nguc + L.co + L.dau * 0.38, 0.008 * H, 0.012 * H, 0.02 * H, da, -0.05 * H);
  // NÉT MẶT (anh 01/12/2026 "đoạn cuối không thấy mặt cô bé"): hai mắt + miệng sẫm ở mặt trước đầu (−y) — nhìn khung biết ngay đang thấy mặt hay gáy
  { const zd = zH + L.bung + L.nguc + L.co, cm = '#2a1f1a'; for (const s0 of [-1, 1]) k(s0 * 0.019 * H, -0.05 * H, zd + L.dau * 0.52, 0.014 * H, 0.008 * H, 0.012 * H, cm);
    k(0, -0.052 * H, zd + L.dau * 0.24, 0.022 * H, 0.006 * H, 0.006 * H, '#7a3b34'); }
  return g;
}

function khoi(p, goc = [0, 0], xoay = 0, mo = 1) {
  if (p.hinh === 'nguoi') { const a0 = (xoay * Math.PI) / 180, [x0, y0, z0] = [p.tam?.[0] ?? 0, p.tam?.[1] ?? 0, p.tam?.[2] ?? 0], n = nguoiThree(p.co?.[2] ?? 170, p.mau, p.ao ?? p.mau, mo, p.tu_the === 'ngoi');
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

function nhanVat(k, vt, mo = 1) {
  const [w, d, h] = k.co || [45, 45, 170], trong = new THREE.Group();
  trong.add(khoi({ hinh: k.hinh, co: [w, d, h], mau: k.mau, sang: k.sang, dinh: k.dinh, tam: [0, 0, 0], ...(k.ao ? { ao: k.ao } : {}) }, [0, 0], 0, mo));
  const phan = [...(k.phan ?? [])];
  if (k.mat) { const e = Math.max(0.3, 0.26 * Math.min(w, h)), ex = 0.22 * w, [ey, ez] = [-d / 2 + e * 0.15, h * 0.62 - e / 2];
    for (const sx of [-1, 1]) { phan.push({ hinh: 'cau', co: [e, e, e], mau: '#ffffff', tam: [sx * ex, ey, ez] }); phan.push({ hinh: 'cau', co: [e * 0.5, e * 0.5, e * 0.5], mau: '#111111', tam: [sx * ex, ey - e * 0.38, ez + e * 0.25] }); } }
  for (const p of phan) trong.add(khoi(p, [0, 0], 0, mo));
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
  // o.ket: đang xem lúc CUỐI shot (nút Đầu / Cuối dùng chung với 2D) — máy, điểm ngắm, người đứng ở chỗ kết; kéo là đặt chỗ kết (dat_den, nhin_den, den, huong_den)
  let ket = !!o.ket;
  el.innerHTML = '<div class="m3-khung"><canvas class="m3-ve"></canvas><div class="m3-goc" title="Khung máy quay của shot"><span>Máy quay · ' + (o.may.ong_kinh || 35) + ' mm · ' + (ket ? 'cuối' : 'đầu') + ' shot</span></div>'
    + '<div class="m3-nut"><button type="button" class="bt" data-m3="di" aria-pressed="true">Di chuyển</button><button type="button" class="bt" data-m3="xoay" aria-pressed="false">Xoay</button><button type="button" class="bt" data-m3="nhin" aria-pressed="false">Nhìn qua máy</button>'
    // ĐƯỜNG MÁY theo mẫu ngành (góp ý #2004): chọn kiểu chuyển máy — máy tự tính chỗ kết; kéo hai đầu ống vàng để chỉnh lại
    + (o.mauCd?.length ? '<label class="m3-duong" title="Kiểu chuyển máy quay trong shot theo cách gọi của ngành phim. Chọn xong có thể kéo máy vàng (đầu) và máy mờ (cuối) để chỉnh đường">Đường máy <select data-m3cd>'
      + o.mauCd.map(([k, t]) => `<option value="${k}"${(o.cm || '') === k ? ' selected' : ''}>${t}</option>`).join('') + '</select></label>' : '') + '</div>'
    + '<div class="m3-goi nho">Bấm người / đồ set / máy quay / điểm ngắm để chọn, kéo mũi tên để dời. Ống vàng là đường máy: kéo máy vàng hoặc máy mờ để sửa. Máy đỏ là chỗ máy tại kim timeline. Thả tay là lưu.</div></div>';
  const cv = el.querySelector('.m3-ve'), goc = el.querySelector('.m3-goc');
  const r = new THREE.WebGLRenderer({ canvas: cv, antialias: true }); r.setPixelRatio(Math.min(2, devicePixelRatio || 1)); r.setScissorTest(true);
  const canh = new THREE.Scene(); canh.background = new THREE.Color('#3a3b44');
  canh.add(new THREE.HemisphereLight('#ffffff', '#5a4a3a', 1.6)); const den = new THREE.DirectionalLight('#ffffff', 1.4); den.position.set(60, 120, 80); canh.add(den);
  const may = o.may, them = may.them || [], hien = o.set ? new Set(vatHien(o.set.du_lieu?.vat || [], them).map((v) => v.ten)) : null;
  const keoDuoc = [];
  // đồ bộ set: đồ không phải mặt nền kéo được (o.suaSet) — thả tay trả độ dời cho trang lưu vào bộ set của tập
  (o.set?.du_lieu?.vat || []).forEach((v, k) => { if (!hien.has(v.ten)) return; const mo = laKinh(v) ? 0.25 : 1, g = new THREE.Group();
    if ('phan' in v) for (const p of v.phan) g.add(khoi(p, v.goc, v.xoay ?? 0, mo)); else g.add(khoi(v, undefined, 0, mo)); if (v.nen) g.userData.nen = true;
    if (o.suaSet && !v.nen) { g.userData.keo = `set:${k}`; keoDuoc.push(g); } canh.add(g); });
  if (!o.set) { const san = new THREE.GridHelper(2000, 20, '#6b6d7a', '#4a4c58'); canh.add(san); }
  const khoiCua = (t) => { const k = o.khoi?.[t] ?? Object.entries(o.khoi || {}).find(([x]) => x.toLowerCase() === String(t).toLowerCase())?.[1]; return k?.co ? k : KHOI_MAC; };
  // người: khối chính ở lúc đang xem + bóng mờ ở đầu kia (người có đi) — đổi Đầu / Cuối chỉ dời hai khối này, không dựng lại cảnh (không nháy)
  const nvG = [], bamLuc = [];   // bamLuc: bóng mờ đầu kia — bấm là sang lúc đó (cb.luc)
  const choLuc = (v, k) => { const c = k && Array.isArray(v.den) ? v.den : v.tam; return [V([c[0], c[1], c[2] ?? v.tam[2] ?? 0]), (((k ? v.huong_den ?? v.huong : v.huong) ?? 0) * Math.PI) / 180]; };
  may.vi_tri.forEach((v, i) => { if (!Array.isArray(v.tam)) return;
    const g = nhanVat(khoiCua(v.ten), v); g.userData.keo = `nv:${i}`; canh.add(g); keoDuoc.push(g);
    const b = Array.isArray(v.den) ? nhanVat(khoiCua(v.ten), v, 0.3) : null; if (b) { b.userData.doiLuc = true; canh.add(b); bamLuc.push(b); } nvG.push({ g, b, i }); });
  const datNguoi = () => { for (const x of nvG) { const v = may.vi_tri[x.i], [p, h] = choLuc(v, ket); x.g.position.copy(p); x.g.rotation.y = h; if (x.b) { const [p2, h2] = choLuc(v, !ket); x.b.position.copy(p2); x.b.rotation.y = h2; } } };
  datNguoi();
  // đường đi trong shot (chỗ mở → điểm giữa → chỗ kết), đường máy di chuyển, nét vẽ tự do — vẽ sát sàn để thấy cả bố cục đầu / cuối
  const duongG = (pts, mau) => canh.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts.map((p) => V([p[0], p[1], 3]))), new THREE.LineBasicMaterial({ color: mau })));
  for (const v of may.vi_tri) if (Array.isArray(v.tam) && (v.den || v.nhip?.length)) duongG(v.nhip?.length ? [...Array(41)].map((_, j) => choTai(v, j / 40)) : [v.tam, v.den || v.tam], '#f2a23a');
  for (const n of may.ve || []) if (Array.isArray(n?.d) && n.d.length > 1) duongG(n.d, n.mau || '#e0457b');
  // máy quay + điểm ngắm
  const camShot = new THREE.PerspectiveCamera(fovMay(+may.ong_kinh || 35, o.doc), o.doc ? 9 / 16 : 16 / 9, 1, 50000);
  const mayG = new THREE.Group(); mayG.userData.keo = 'may';
  mayG.add(new THREE.Mesh(new THREE.BoxGeometry(22, 16, 30), chat('#f2c770'))); const ong = new THREE.Mesh(new THREE.CylinderGeometry(6, 8, 14, 20), chat('#141a33')); ong.rotation.x = Math.PI / 2; ong.position.z = 22; mayG.add(ong);
  canh.add(mayG); keoDuoc.push(mayG);
  const nhinG = new THREE.Mesh(new THREE.SphereGeometry(14, 20, 12), chat('#f2c770', 2)); nhinG.userData.keo = 'nhin'; canh.add(nhinG); keoDuoc.push(nhinG);
  let mayB = null;
  const datMay = () => { mayG.position.copy(V(ket ? may.dat_den || may.dat : may.dat)); nhinG.position.copy(V(may.nham ? mayTai(may, ket ? 1 : 0).nhin : ket ? may.nhin_den || may.nhin : may.nhin));
    if (mayB) { mayB.position.copy(V(ket ? may.dat : may.dat_den)); mayB.lookAt(V(ket ? may.nhin : may.nhin_den || may.nhin)); } };
  // máy di chuyển trong shot: bóng mờ của máy ở đầu kia — KÉO ĐƯỢC ngay (góp ý #2004: sửa đường máy không phải đổi Đầu / Cuối)
  if (Array.isArray(may.dat_den)) { mayB = new THREE.Mesh(new THREE.BoxGeometry(22, 16, 30), chat('#f2c770', 0, 0.45)); mayB.userData.keo = 'mayKia'; canh.add(mayB); keoDuoc.push(mayB); }
  // KHOÁ MÁY giữa shot (anh 01/12/2026, kiểu keyframe Blender): hộp vàng nhỏ ở từng khoá, kéo được — đường máy cong qua mọi khoá
  // điểm khoá: hình thoi nhỏ như keyframe Blender
  const khoaG = (may.khoa || []).map((k, j) => { const g = new THREE.Mesh(new THREE.OctahedronGeometry(7), chat('#f2c770', 1.2)); g.userData.keo = `kh:${j}`; g.position.copy(V(k.dat)); canh.add(g); keoDuoc.push(g); return g; });
  datMay();
  // ĐƯỜNG MÁY (góp ý #2004): ống vàng từ chỗ máy mở shot tới chỗ kết, mũi tên giữa đường chỉ chiều đi; điểm ngắm đổi trong shot (lia / ngửa) có nét đứt riêng
  const duongMat = chat('#f2c770', 1.2), duongM = new THREE.Mesh(new THREE.BufferGeometry(), duongMat), muiM = new THREE.Mesh(new THREE.ConeGeometry(5, 14, 12), duongMat);
  const nhinDuong = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineDashedMaterial({ color: '#f2c770', dashSize: 10, gapSize: 8 })); canh.add(duongM, muiM, nhinDuong);
  const haiDau = () => [ket ? mayB?.position ?? V(may.dat) : mayG.position, ket ? mayG.position : mayB?.position ?? (Array.isArray(may.dat_den) ? V(may.dat_den) : mayG.position)];
  const haiNhin = () => [ket ? V(may.nhin) : nhinG.position, ket ? nhinG.position : Array.isArray(may.nhin_den) ? V(may.nhin_den) : nhinG.position];
  // máy thô đang sống (kể cả lúc đang kéo): đầu / cuối / khoá lấy từ chính các khối trên cảnh
  // người / đồ ĐANG SỐNG: đầu mút đang xem (đầu hoặc cuối) lấy đúng chỗ + hướng khối trên cảnh — đang kéo thì ô khung máy, điểm ngắm bám theo ngay
  const vtDang = () => may.vi_tri.map((v, i) => { const x = nvG.find((q) => q.i === i); if (!x) return v; const p = raV(x.g.position), h = Math.round((x.g.rotation.y * 180) / Math.PI);
    return ket ? { ...v, den: p, huong_den: h } : { ...v, tam: p, huong: h }; });
  const mayDang = () => { const [a, b] = haiDau(), [na, nb] = haiNhin(); return { nham: may.nham, vi_tri: vtDang(), noi: may.noi, dat: raV(a), dat_den: raV(b), nhin: raV(na), nhin_den: raV(nb), khoa: (may.khoa || []).map((k, j) => ({ ...k, dat: khoaG[j] ? raV(khoaG[j].position) : k.dat })) }; };
  const veDuong = () => { const m = mayDang(), pts = mauDuong(khoaDs(m, 'dat'), 60).map((p) => V(p)), co = pts.some((p) => p.distanceTo(pts[0]) > 1); duongM.visible = muiM.visible = co;
    if (co) { duongM.geometry.dispose(); duongM.geometry = new THREE.TubeGeometry(pts.length > 2 ? new THREE.CatmullRomCurve3(pts) : new THREE.LineCurve3(pts[0].clone(), pts[1].clone()), Math.max(1, pts.length * 2), 1.8, 6, false);
      const a = V(mayTai(m, 0.45).dat), b = V(mayTai(m, 0.55).dat), d = b.clone().sub(a); if (d.lengthSq() > 0.01) { muiM.position.copy(a).lerp(b, 0.5); muiM.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); } else muiM.visible = false; }
    const [na, nb] = haiNhin(); nhinDuong.visible = na.distanceTo(nb) > 1; if (nhinDuong.visible) { nhinDuong.geometry.setFromPoints([na, nb]); nhinDuong.computeLineDistances(); } };
  // MÁY TẠI KIM (góp ý #2005): máy đỏ đứng đúng chỗ của máy quay ở thời điểm kim timeline đang chỉ, nhìn đúng hướng lúc đó
  const kimG = new THREE.Group(); kimG.add(new THREE.Mesh(new THREE.BoxGeometry(22, 16, 30), chat('#e5484d', 0.8))); const ongK = ong.clone(); ongK.material = chat('#7a1d20'); kimG.add(ongK); kimG.visible = false; canh.add(kimG);
  const kimNhan = document.createElement('div'); kimNhan.className = 'm3-kim'; kimNhan.hidden = true; el.querySelector('.m3-khung').appendChild(kimNhan);
  let kimU = null, kimGio = '';
  const datKim = () => { if (kimU == null) { kimG.visible = false; return; } const t = mayTai(mayDang(), kimU); kimG.position.copy(V(t.dat)); kimG.lookAt(V(t.nhin)); kimG.visible = true; };
  const tia = new THREE.Line(new THREE.BufferGeometry().setFromPoints([mayG.position, nhinG.position]), new THREE.LineDashedMaterial({ color: '#f2c770', dashSize: 12, gapSize: 8 })); canh.add(tia);
  const camHelper = new THREE.CameraHelper(camShot); canh.add(camHelper); const camKim = new THREE.PerspectiveCamera(camShot.fov, camShot.aspect, 1, 50000);
  const dongMay = () => { mayG.lookAt(nhinG.position); camShot.position.copy(mayG.position); camShot.lookAt(nhinG.position); camShot.updateMatrixWorld(); camHelper.update(); tia.geometry.setFromPoints([mayG.position, nhinG.position]); tia.computeLineDistances();
    if (mayB) mayB.lookAt(haiNhin()[ket ? 0 : 1]); veDuong(); datKim(); };
  dongMay();
  // máy xem tự do: đứng chéo sau máy quay, cao hơn
  const datG = V(may.dat), nhinGoc = V(may.nhin), camTd = new THREE.PerspectiveCamera(50, 1, 1, 50000), huong = datG.clone().sub(nhinGoc);
  // góc mặc định theo máy lúc ĐẦU shot — đổi Đầu / Cuối không đổi góc nhìn
  huong.y = 0; if (huong.lengthSq() < 1) huong.set(0, 0, 1);
  huong.normalize().multiplyScalar(Math.max(500, datG.distanceTo(nhinGoc) * 1.8)); camTd.position.copy(nhinGoc).add(huong).add(new THREE.Vector3(0, 380, 0));
  // MÁY XEM: camera-controls (yomotsu, MIT) thay OrbitControls — chuột trái xoay, chuột phải dời khung, lăn phóng về phía con trỏ, có trôi mượt; F đưa khung tới đối tượng (fitToBox)
  const ql = new CameraControls(camTd, cv); ql.dollyToCursor = true; ql.minDistance = 20; ql.maxDistance = 20000; ql.smoothTime = 0.12; ql.draggingSmoothTime = 0.08;
  // GIỮ GÓC NHÌN (anh 01/12/2026: đổi Đầu / Cuối không được đổi góc nhìn mặt bằng): trang truyền lại chỗ đứng + tâm xoay lần trước (o.xem), xoay / phóng xong thì báo lại (cb.xem)
  if (Array.isArray(o.xem?.p) && Array.isArray(o.xem?.t)) ql.setLookAt(...o.xem.p, ...o.xem.t, false); else ql.setLookAt(camTd.position.x, camTd.position.y, camTd.position.z, nhinGoc.x, nhinGoc.y, nhinGoc.z, false);
  ql.update(0); const tamQl = () => ql.getTarget(new THREE.Vector3());
  const baoXem = (nguoi) => cb.xem?.({ p: camTd.position.toArray().map(Math.round), t: tamQl().toArray().map(Math.round) }, nguoi); if (!o.xem) baoXem(false);
  // chỉ lưu góc nhìn khi NGƯỜI xoay / dời / phóng (không lưu lúc máy tự trôi theo lệnh F), lưu một lần khi khung dừng hẳn
  let nguoiXoay = false; ql.addEventListener('controlstart', () => { nguoiXoay = true; }); ql.addEventListener('wake', () => {}); ql.addEventListener('rest', () => { if (nguoiXoay) { nguoiXoay = false; baoXem(true); } });
  // vẽ lại theo nhịp khung hình chỉ khi máy xem đang chuyển động (trôi mượt sau khi thả chuột) — đứng yên thì không tốn gì
  const dongHo = new THREE.Clock(); let conSong = true; (function vong() { if (!conSong) return; if (ql.update(dongHo.getDelta())) ve(); requestAnimationFrame(vong); })();
  // trục kéo X / Y / Z (TransformControls)
  const tc = new TransformControls(camTd, cv); tc.setSize(0.9); canh.add(tc.getHelper());
  // TAY CẦM KHÁC MÀU ĐƯỜNG MÁY (anh 01/12/2026 góp ý #2011): three.js tô trục đang rê / kéo (mũi tên + thân + tâm) bằng vàng 0xffff00, trùng màu vàng của đường máy / máy / điểm ngắm → tay cầm lẫn vào đường đi. Đổi màu sáng của tay cầm sang xanh lơ, mọi lúc (rê, kéo, chế độ xoay)
  const MAU_TAY = 0x22d3ee, tcG = tc._gizmo, tcCapNhat = tcG.updateMatrixWorld.bind(tcG);
  tcG.updateMatrixWorld = (f) => { tcCapNhat(f); tcG.traverse((h) => { if (h.material?.color?.getHex() === 0xffff00) h.material.color.setHex(MAU_TAY); }); };
  let cheDo = 'di', quaMay = false, chon = null, truoc = null;
  // ĐANG CHỌN thấy rõ (anh 01/12/2026 "không thấy cái gì thể hiện là đang chọn"): khung vàng bao đối tượng + mũi tên kéo gắn vào nó — chọn ở 3D, ở 2D hay ở cột chi tiết đều vậy
  const vien = new THREE.BoxHelper(new THREE.Object3D(), 0xf2c770); vien.visible = false; canh.add(vien);
  const chonVat = (g) => { chon = g || null; if (chon) { tc.attach(chon); vien.setFromObject(chon); vien.visible = true; } else { tc.detach(); vien.visible = false; } datCheDo(); };
  // chế độ Xoay: người xoay quanh trục đứng; MÁY QUAY xoay mọi trục = đổi hướng nhìn (điểm ngắm chạy theo, giữ khoảng cách)
  const laMay = () => chon?.userData.keo === 'may';
  const datCheDo = () => { const nv = chon && chon.userData.keo.startsWith('nv:'); tc.setMode(cheDo === 'xoay' && (nv || laMay()) ? 'rotate' : 'translate'); tc.showX = tc.showZ = !(cheDo === 'xoay' && nv); tc.showY = true;
    el.querySelectorAll('[data-m3]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.m3 === cheDo || (b.dataset.m3 === 'nhin' && quaMay)))); };
  tc.addEventListener('dragging-changed', (e) => { ql.enabled = !e.value; if (e.value) { truoc = chon && raV(chon.position).join() + '|' + Math.round(chon.rotation.y * 1e3); return; }
    if (!chon || truoc === raV(chon.position).join() + '|' + Math.round(chon.rotation.y * 1e3)) return; cb.doi(vaPatch(chon)); });
  const nhinTheoMay = () => { const d = mayG.position.distanceTo(nhinG.position) || 300; nhinG.position.copy(mayG.position).add(new THREE.Vector3(0, 0, 1).applyQuaternion(mayG.quaternion).multiplyScalar(d)); };
  tc.addEventListener('objectChange', () => khiDoi());
  function khiDoi() { if (chon && chon.userData.keo.startsWith('nv:')) { chon.rotation.x = chon.rotation.z = 0; if (chon.position.y < 0) chon.position.y = 0; }
    if (laMay() && tc.mode === 'rotate') nhinTheoMay(); if (vien.visible && chon) vien.setFromObject(chon);
    // điểm ngắm đang BÁM người này (may.nham): kéo người thì điểm ngắm đi theo NGAY lúc kéo → khung máy dịch theo trực tiếp, không đợi thả tay
    if (chon?.userData.keo?.startsWith('nv:') && may.nham && may.vi_tri[+chon.userData.keo.slice(3)]?.ten === may.nham) { nhinG.position.x = chon.position.x; nhinG.position.z = chon.position.z; }
    dongMay(); ve(); }
  const vaPatch = (g) => { const k = g.userData.keo;
    if (k === 'may' && tc.mode === 'rotate') return ket ? { nhin_den: raV(nhinG.position) } : { nhin: raV(nhinG.position) };
    if (k === 'may') return ket ? { dat_den: raV(g.position) } : { dat: raV(g.position) }; if (k === 'mayKia') return ket ? { dat: raV(g.position) } : { dat_den: raV(g.position) }; if (k.startsWith('kh:')) return { khoa: mayDang().khoa }; if (k === 'nhin') return { ...(ket ? { nhin_den: raV(g.position) } : { nhin: raV(g.position) }), ...(may.nham ? { nham: null } : {}) };   // tự đặt điểm ngắm = thôi bám người if (k.startsWith('set:')) return { set: +k.slice(4), doi: raV(g.position) };
    const v = may.vi_tri[+k.slice(3)]; let h = Math.round((g.rotation.y * 180) / Math.PI) % 360; if (h < 0) h += 360;
    return { vi_tri: [ket ? { ten: v.ten, den: raV(g.position), huong_den: h } : { ten: v.ten, tam: raV(g.position), huong: h }] }; };
  const bat = new THREE.Raycaster(), chuot = new THREE.Vector2(); let xuong = null;
  // BẤM CHỌN (anh 01/12/2026 "bấm vào mà không thấy chọn"): chọn NGAY lúc nhấn chuột như Blender; tia bấm bỏ qua vật đang ẩn (tường cắt lớp);
  // trúng nhiều thứ chồng nhau thì ưu tiên người / máy / điểm ngắm, rồi bóng mờ, cuối cùng mới tới đồ bộ set; nhả chuột tại chỗ trên nền trống = bỏ chọn
  let xuongTrung = null, keoTay = null, chonCuoi = null;   // keoTay: đang bấm giữ trên chính người / đồ / máy để dời trên mặt sàn (như kéo trên 2D)
  const hienThat = (o) => { for (let x = o; x; x = x.parent) if (x.visible === false) return false; return true; };
  const datTia = (e) => { const b = cv.getBoundingClientRect(); chuot.set(((e.clientX - b.left) / b.width) * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1); bat.setFromCamera(chuot, camTd); };
  const vatDuoiChuot = (e) => { datTia(e);
    const goc = (o) => { let g = o; while (g && !g.userData.keo && !g.userData.doiLuc) g = g.parent; return g; }, dangMay = /^(may|mayKia|nhin|kh:)/.test(String(chon?.userData.keo || '')),
      // đang chọn máy: điểm ngắm / khoá / máy được ưu tiên hơn người (cầm được quả cầu ngắm kể cả khi nó nằm trên đầu người); chưa chọn máy: người trước hết
      hang = (g) => { const k = String(g.userData.keo); if (dangMay && /^(may|mayKia|nhin|kh:)/.test(k)) return -1; return k.startsWith('nv:') ? 0 : g.userData.doiLuc ? 2 : k.startsWith('set:') ? 3 : 1; };   // người trước hết, rồi máy / khoá / điểm ngắm, bóng mờ, đồ set
    const trung = bat.intersectObjects([...keoDuoc, ...bamLuc], true).filter((h) => hienThat(h.object)).map((h) => goc(h.object)).filter(Boolean).sort((x, y) => hang(x) - hang(y))[0];
    if (trung) return trung;
    // bấm hụt sát bên (ma-nơ-canh mảnh, máy / khoá nhỏ): lấy người / máy / khoá gần con trỏ nhất trong 24 px trên màn hình
    let gan = null, dMin = 12; const b2 = cv.getBoundingClientRect();
    for (const g of keoDuoc) { const k = String(g.userData.keo); if (k.startsWith('set:') || !hienThat(g)) continue;
      const hop = new THREE.Box3().setFromObject(g); if (hop.isEmpty()) continue; const c = hop.getCenter(new THREE.Vector3()), h = hop.max.y - hop.min.y;
      for (const y of [hop.min.y + h * 0.15, c.y, hop.max.y - h * 0.1]) { const q = new THREE.Vector3(c.x, y, c.z).project(camTd); if (q.z > 1) continue;
        const d = Math.hypot(b2.left + ((q.x + 1) / 2) * b2.width - e.clientX, b2.top + ((1 - q.y) / 2) * b2.height - e.clientY); const diem = dangMay && /^(may|mayKia|nhin|kh:)/.test(k) ? d - 20 : k.startsWith('nv:') ? d - 14 : d > 12 ? Infinity : d;   // người được ưu tiên 14 px; máy / khoá / điểm ngắm chỉ bắt khi trỏ sát (≤ 12 px)
        if (diem < dMin) { dMin = diem; gan = g; } } }
    return gan; };
  // nghe ở pha BẮT (chạy trước OrbitControls / TransformControls): trúng đối tượng thì giữ luôn cú nhấn — bộ xoay góc nhìn không nhận nên không kẹt xoay sau khi nhả
  cv.addEventListener('pointerdown', (e) => { if (modal) { e.preventDefault(); e.stopImmediatePropagation(); ketModal(e.button === 0); return; }   // đang G / R: trái = chốt, phải = huỷ
    xuong = [e.clientX, e.clientY]; xuongTrung = null; if (e.button !== 0 || quaMay || tc.dragging) return;
    // ĐÚNG THỨ DƯỚI CON TRỎ được chọn trước (như Blender): mũi tên kéo chỉ giành cú nhấn khi dưới con trỏ không có gì khác, hoặc chính là đối tượng đang chọn
    const g = vatDuoiChuot(e); xuongTrung = g; chonCuoi = g?.userData.keo || g?.userData.doiLuc && 'bong' || null; if (tc.object && tc.axis && (!g || g === chon)) { ql.enabled = false; return; }   // nhấn trúng mũi tên: tắt máy xem trước khi nó kịp xoay
    if (g && !g.userData.doiLuc && g !== chon) { chonVat(g); cb.chon?.(g.userData.keo); ve(); }
    if (g && !g.userData.doiLuc) e.stopImmediatePropagation();
    // BẤM GIỮ trên người / đồ / máy rồi kéo = dời trên mặt sàn ngang chỗ nó đứng (mũi tên vẫn dùng để dời đúng một trục / lên xuống)
    if (g && !g.userData.doiLuc && cheDo === 'di') { const mp = new THREE.Plane(new THREE.Vector3(0, 1, 0), -g.position.y), t = new THREE.Vector3();
      if (bat.ray.intersectPlane(mp, t)) { keoTay = { g, mp, lech: g.position.clone().sub(t), truoc: raV(g.position).join() }; try { cv.setPointerCapture(e.pointerId); } catch { /* không giữ được con trỏ: vẫn kéo trong khung */ } } } }, true);
  cv.addEventListener('pointermove', (e) => { if (!keoTay) return; datTia(e); const t = new THREE.Vector3(); if (!bat.ray.intersectPlane(keoTay.mp, t)) return;
    keoTay.g.position.set(t.x + keoTay.lech.x, keoTay.g.position.y, t.z + keoTay.lech.z); khiDoi(); });
  cv.addEventListener('pointerup', (e) => { if (!modal && !quaMay) ql.enabled = true;
    if (keoTay) { const k = keoTay; keoTay = null; if (raV(k.g.position).join() !== k.truoc) { cb.doi(vaPatch(k.g)); return; } }
    if (!xuong || Math.hypot(e.clientX - xuong[0], e.clientY - xuong[1]) > 10 || tc.dragging || quaMay) return; const g = xuongTrung; xuongTrung = null;
    if (g?.userData.doiLuc) { cb.luc?.(); return; }   // bấm máy / người mờ của đầu kia: sang lúc đó
    if (g || !chon) return; chonVat(null); cb.chon?.(null); ve(); });
  el.querySelector('.m3-nut').addEventListener('click', (e) => { const b = e.target.closest('[data-m3]'); if (!b) return;
    if (b.dataset.m3 === 'nhin') { quaMay = !quaMay; el.querySelector('.m3-duong')?.toggleAttribute('hidden', quaMay); tc.enabled = !quaMay; tc.getHelper().visible = !quaMay; ql.enabled = !quaMay; } else cheDo = b.dataset.m3; datCheDo(); ve(); });
  function ve() {
    const W = el.clientWidth || 300, H = Math.max(160, el.clientHeight || 300); if (cv.width !== Math.round(W * r.getPixelRatio()) || cv.height !== Math.round(H * r.getPixelRatio())) r.setSize(W, H, false);
    camHelper.visible = !quaMay; vien.visible = !!chon && !quaMay; mayG.visible = !quaMay; nhinG.visible = !quaMay; tia.visible = !quaMay; datKim(); if (quaMay) kimG.visible = false;
    const lopDuong = [duongM, muiM, nhinDuong].map((x) => x.visible); if (quaMay) duongM.visible = muiM.visible = nhinDuong.visible = false;
    if (quaMay) { const ws = Math.min(W, H * camShot.aspect), hs = ws / camShot.aspect; r.setViewport(0, 0, W, H); r.setScissor(0, 0, W, H); r.setClearColor('#111'); r.clear();
      r.setViewport((W - ws) / 2, (H - hs) / 2, ws, hs); r.setScissor((W - ws) / 2, (H - hs) / 2, ws, hs); catLop(canh, camShot); r.render(canh, camShot); goc.hidden = true; [duongM, muiM, nhinDuong].forEach((x, j) => { x.visible = lopDuong[j]; }); kimNhan.hidden = true; return; }
    camTd.aspect = W / H; camTd.updateProjectionMatrix(); r.setViewport(0, 0, W, H); r.setScissor(0, 0, W, H); catLop(canh, camTd); r.render(canh, camTd);
    // ô nhỏ: khung máy quay của shot ở góc phải trên
    const hs = Math.round(Math.min(H * 0.42, (W * 0.38) / camShot.aspect)), ws = Math.round(hs * camShot.aspect); goc.hidden = false; goc.style.width = `${ws}px`; goc.style.height = `${hs}px`;
    // nhãn máy đỏ: chiếu chỗ máy tại kim lên màn để ghi giờ ngay cạnh
    kimNhan.hidden = !kimG.visible; if (kimG.visible) { const p = kimG.position.clone().add(new THREE.Vector3(0, 26, 0)).project(camTd); kimNhan.hidden = p.z > 1; kimNhan.style.left = `${Math.round(((p.x + 1) / 2) * W)}px`; kimNhan.style.top = `${Math.round(((1 - p.y) / 2) * H)}px`; kimNhan.textContent = `Máy lúc ${kimGio}`; }
    const kimV = kimG.visible; kimG.visible = duongM.visible = muiM.visible = nhinDuong.visible = false;
    camHelper.visible = mayG.visible = nhinG.visible = tia.visible = false; const vv = vien.visible; vien.visible = false; const tcv = tc.getHelper().visible; tc.getHelper().visible = false;
    // kim đang hiện (máy đỏ) → ô nhỏ nhìn ĐÚNG từ máy đỏ, người đứng đúng chỗ lúc kim — cùng cách tính với khung xem trước bên trái (chupShot)
    let camO = camShot; const traNv = [];
    if (kimV && kimU != null) { const t = mayTai(mayDang(), kimU); camKim.fov = camShot.fov; camKim.aspect = camShot.aspect; camKim.updateProjectionMatrix(); camKim.position.copy(V(t.dat)); camKim.lookAt(V(t.nhin)); camKim.updateMatrixWorld(); camO = camKim;
      const song = vtDang(); for (const x of nvG) { const v = song[x.i]; traNv.push([x, x.g.position.clone(), x.g.rotation.y, x.b?.visible]); const c = choTai(v, kimU); x.g.position.copy(V([c[0], c[1], c[2] ?? v.tam[2] ?? 0])); x.g.rotation.y = (huongTai(v, kimU) * Math.PI) / 180; if (x.b) x.b.visible = false; } }
    const nhanGoc = kimV && kimU != null ? `Máy lúc ${kimGio} · ${may.ong_kinh || 35} mm` : `Máy quay · ${may.ong_kinh || 35} mm · ${ket ? 'cuối' : 'đầu'} shot`, sg = goc.querySelector('span'); if (sg && sg.textContent !== nhanGoc) sg.textContent = nhanGoc;
    r.setViewport(W - ws - 8, H - hs - 8, ws, hs); r.setScissor(W - ws - 8, H - hs - 8, ws, hs); catLop(canh, camO); r.render(canh, camO);
    for (const [x, p, h, bv] of traNv) { x.g.position.copy(p); x.g.rotation.y = h; if (x.b) x.b.visible = bv; }
    camHelper.visible = mayG.visible = nhinG.visible = tia.visible = true; vien.visible = vv; tc.getHelper().visible = tcv; kimG.visible = kimV; [duongM, muiM, nhinDuong].forEach((x, j) => { x.visible = lopDuong[j]; });
  }
  el.querySelector('[data-m3cd]')?.addEventListener('change', (e) => cb.mau?.(e.target.value));
  // PHÍM KIỂU BLENDER khi trỏ chuột trong khung: G dời theo chuột (X / Y / Z khoá trục ngang / sâu / cao), R xoay hướng, chuột trái chốt, Esc / chuột phải huỷ, F đưa khung nhìn tới đối tượng đang chọn
  let modal = null, troVao = false, chuotXY = [0, 0];
  const goiM = document.createElement('div'); goiM.className = 'm3-modal'; goiM.hidden = true; el.querySelector('.m3-khung').appendChild(goiM);
  const hienGoi = () => { if (!modal) { goiM.hidden = true; return; } goiM.hidden = false; goiM.textContent = modal.loai === 'G' ? `Dời${modal.truc ? ` theo trục ${modal.truc.toUpperCase()}` : ' trên mặt sàn'} · X / Y / Z khoá trục · bấm trái chốt · Esc huỷ` : 'Xoay hướng theo chuột · bấm trái chốt · Esc huỷ'; };
  cv.addEventListener('pointerenter', () => { troVao = true; }); cv.addEventListener('pointerleave', () => { troVao = false; });
  cv.addEventListener('pointermove', (e) => { chuotXY = [e.clientX, e.clientY]; if (modal) chayModal(e); });
  cv.addEventListener('contextmenu', (e) => { if (modal) e.preventDefault(); });
  function batModal(loai) { if (!chon || quaMay) return; const g = chon, k = g.userData.keo; if (loai === 'R' && !(k.startsWith('nv:') || k === 'may')) return;
    datTia({ clientX: chuotXY[0], clientY: chuotXY[1] }); const mp = new THREE.Plane(new THREE.Vector3(0, 1, 0), -g.position.y), a0 = new THREE.Vector3(); if (!bat.ray.intersectPlane(mp, a0)) a0.copy(g.position);
    modal = { loai, g, p0: g.position.clone(), r0: g.rotation.y, n0: nhinG.position.clone(), mp, a0, x0: chuotXY[0], y0: chuotXY[1], truc: null }; tc.enabled = false; ql.enabled = false; hienGoi(); }
  function chayModal(e) { const m = modal, g = m.g;
    if (m.loai === 'G') { if (m.truc === 'z') { const cm = camTd.position.distanceTo(g.position) * 0.0025; g.position.set(m.p0.x, Math.max(0, m.p0.y + (m.y0 - e.clientY) * cm), m.p0.z); }
      else { datTia(e); const t = new THREE.Vector3(); if (!bat.ray.intersectPlane(m.mp, t)) return; const d = t.sub(m.a0); if (m.truc === 'x') d.z = 0; if (m.truc === 'y') d.x = 0; g.position.set(m.p0.x + d.x, m.p0.y, m.p0.z + d.z); } }
    else { const goc = -(e.clientX - m.x0) * 0.012; if (g === mayG) { nhinG.position.copy(m.n0).sub(mayG.position).applyAxisAngle(new THREE.Vector3(0, 1, 0), goc).add(mayG.position); } else g.rotation.y = m.r0 + goc; }
    khiDoi(); }
  function ketModal(ok) { const m = modal; if (!m) return; modal = null; tc.enabled = true; ql.enabled = true; hienGoi();
    if (!ok) { m.g.position.copy(m.p0); m.g.rotation.y = m.r0; nhinG.position.copy(m.n0); khiDoi(); return; }
    const pt = m.loai === 'R' && m.g === mayG ? { ...(ket ? { nhin_den: raV(nhinG.position) } : { nhin: raV(nhinG.position) }), ...(may.nham ? { nham: null } : {}) } : vaPatch(m.g);
    if (raV(m.g.position).join() !== raV(m.p0).join() || m.g.rotation.y !== m.r0 || !nhinG.position.equals(m.n0)) cb.doi(pt); }
  const phim = (e) => { if (!(troVao || modal) || e.metaKey || e.ctrlKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName || '')) return; const k = e.key.toLowerCase();
    if (modal) { if (k === 'escape') { ketModal(false); } else if (k === 'enter') { ketModal(true); } else if (modal.loai === 'G' && 'xyz'.includes(k) && k.length === 1) { modal.truc = modal.truc === k ? null : k; modal.p0 && chayModal({ clientX: chuotXY[0], clientY: chuotXY[1] }); hienGoi(); } else return; e.preventDefault(); e.stopPropagation(); return; }
    if (k === 'g' || k === 'r') { if (!chon) return; e.preventDefault(); e.stopPropagation(); batModal(k.toUpperCase()); return; }
    if (k === 'f' && chon) { e.preventDefault(); e.stopPropagation(); ql.fitToBox(chon, true, { paddingTop: 60, paddingBottom: 60, paddingLeft: 60, paddingRight: 60 }).then(() => baoXem(true)); } };
  document.addEventListener('keydown', phim, true);
  const ro = new ResizeObserver(() => ve()); ro.observe(el); ve();
  // khung cảnh giữ nguyên, chỉ đổi chỗ người / máy: dạng mặt bằng (ai có mặt, ai có đường đi, máy có chạy) khác thì trả false để trang dựng lại
  const dang = (m) => JSON.stringify([(m.vi_tri || []).map((v) => [v.ten, !!v.den, v.nhip || null, v.den || null, v.tam]), !!m.dat_den, m.dat_den || null, m.dat, m.ve || null, (m.khoa || []).length]);
  const datNhan = () => { const s0 = goc.querySelector('span'); if (s0) s0.textContent = `Máy quay · ${may.ong_kinh || 35} mm · ${ket ? 'cuối' : 'đầu'} shot`; };
  return { huy() { document.removeEventListener('keydown', phim, true); ro.disconnect(); tc.detach(); tc.dispose(); conSong = false; ql.dispose(); canh.traverse((x) => { if (x.geometry) x.geometry.dispose(); }); r.dispose(); el.innerHTML = ''; }, ve,
    // máy chủ vừa lưu lượt kéo trong chính khung này: nhận số mới (khối đã đứng đúng chỗ) — không thì đổi Đầu / Cuối đặt máy về chỗ cũ
    nhan(m2) { may.nham = m2.nham; may.dat = m2.dat; may.nhin = m2.nhin; may.dat_den = m2.dat_den; may.nhin_den = m2.nhin_den; may.ong_kinh = m2.ong_kinh; may.vi_tri = m2.vi_tri; may.khoa = m2.khoa; },
    // kim timeline: u = mốc trong shot (0 mở, 1 kết), null = kim ở shot khác → giấu máy đỏ; gio = chữ giờ ghi cạnh
    kim(u, gio) { const u2 = u == null || !isFinite(u) ? null : Math.min(1, Math.max(0, u)); if (u2 === kimU && gio === kimGio) return; kimU = u2; kimGio = gio || ''; ve(); },
    doiLuc(k) { if (ket === !!k) return; ket = !!k; const giu = chon; chonVat(null); datNguoi(); datMay(); dongMay(); datNhan(); if (giu) chonVat(giu); ve(); },
    capNhat(m2) { const truoc = dang(may), sau = dang(m2); const cuDang = JSON.parse(truoc), moiDang = JSON.parse(sau);
      // chỉ hướng / ống / điểm ngắm / chỗ đứng (không có đường đi) đổi → cập nhật tại chỗ; còn lại dựng lại
      if (JSON.stringify(cuDang[0].map((x) => [x[0], x[1], x[2], x[3]])) !== JSON.stringify(moiDang[0].map((x) => [x[0], x[1], x[2], x[3]])) || cuDang[1] !== moiDang[1] || JSON.stringify(cuDang[2]) !== JSON.stringify(moiDang[2]) || JSON.stringify(cuDang[4]) !== JSON.stringify(moiDang[4]) || cuDang[5] !== moiDang[5] || (cuDang[1] && JSON.stringify(cuDang[3]) !== JSON.stringify(moiDang[3]))
        || cuDang[0].some((x, j) => (x[1] || x[2]) && JSON.stringify(x[4]) !== JSON.stringify(moiDang[0][j]?.[4]))) return false;   // người có đường đi mà dời chỗ đầu: vẽ lại đường
      may.nham = m2.nham; may.dat = m2.dat; may.nhin = m2.nhin; may.nhin_den = m2.nhin_den; may.ong_kinh = m2.ong_kinh; may.vi_tri = m2.vi_tri; may.khoa = m2.khoa; (may.khoa || []).forEach((k, j) => khoaG[j]?.position.copy(V(k.dat)));
      camShot.fov = fovMay(+may.ong_kinh || 35, o.doc); camShot.updateProjectionMatrix(); const giu = chon; chonVat(null); datNguoi(); datMay(); dongMay(); datNhan(); if (giu) chonVat(giu); ve(); return true; },
    // trang chọn từ ngoài (2D, cột chi tiết): key = 'nv:i' | 'may' | 'nhin' | 'kh:j' | 'set:i' | null — không báo ngược cb.chon
    chon(key) { const g = key ? keoDuoc.find((x) => x.userData.keo === key) || null : null; if (g === chon) return; chonVat(g); ve(); },
    // soát nhanh (trang / kiểm thử): đang chọn gì, trục kéo có gắn + hiện không
    // toạ độ màn hình (px, theo trang) của một đối tượng — để kiểm thử bấm chuột thật đúng chỗ
    chieu(p) { const b = cv.getBoundingClientRect(), q = V(p).project(camTd); return q.z > 1 ? null : [Math.round(b.left + ((q.x + 1) / 2) * b.width), Math.round(b.top + ((1 - q.y) / 2) * b.height)]; },
    manHinh(key) { const g = keoDuoc.find((x) => x.userData.keo === key); if (!g) return null; const b = cv.getBoundingClientRect(), p = new THREE.Box3().setFromObject(g).getCenter(new THREE.Vector3()).project(camTd); return p.z > 1 ? null : [Math.round(b.left + ((p.x + 1) / 2) * b.width), Math.round(b.top + ((1 - p.y) / 2) * b.height)]; },
    trangThai() { const h = tc.getHelper(); return { chon: chon?.userData.keo || null, gan: !!tc.object, hien: h.visible, bat: tc.enabled, che: tc.mode, co: tc.size, mayXem: camTd.position.toArray().map(Math.round), xemBat: ql.enabled, chonCuoi, modal: modal?.loai || null, truc: tc.axis, keo: tc.dragging, x: tc.showX, y: tc.showY, z: tc.showZ, quaMay }; } };
}

/** KHUNG ANIMATIC của một shot chụp từ CHÍNH cảnh 3D của mặt bằng (anh 30/11/2026: ô nhỏ trên mặt bằng và Khung xem là một — phải thấy bối cảnh):
 *  bộ set của bối cảnh + người / đồ đứng ở chỗ đầu (luc 'dau') hoặc chỗ kết ('ket') + máy quay đúng ống kính, chỗ đặt, điểm ngắm lúc đó.
 *  o = { set, khoi, may (may_3d thô), doc, luc, W, H, nhan }. Trả data URL JPEG. Một bộ vẽ dùng chung cho mọi lần chụp. */
let BV = null;
const lerp = (a, b, t) => a + (b - a) * t, gocTai = (a, b, t) => a + ((((b - a) % 360) + 540) % 360 - 180) * t;
/** shot có chuyển động (người đi / xoay, máy di chuyển) → animatic cần nhiều khung */
export const coDong = (may) => !!(may?.dat_den || may?.nhin_den || may?.khoa?.length || (may?.vi_tri || []).some((v) => v.den || v.nhip?.length || (v.huong_den != null && v.huong_den !== v.huong)));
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
    nguoiDau.set(v.ten, [cho[0], cho[1], cho[2] ?? 0]); if (v.cam) continue; canh.add(nhanVat(khoiCua(v.ten), { ...v, tam: [cho[0], cho[1], cho[2] ?? 0], huong: h })); }
  // đồ đang trong tay ai: đặt ở tầm tay người cầm
  for (const v of may.vi_tri || []) { if (!v.cam || !nguoiDau.has(v.cam)) continue; const p = nguoiDau.get(v.cam), k = khoiCua(v.cam), c = k.co?.[2] ?? 170;
    canh.add(nhanVat(khoiCua(v.ten), { ...v, tam: [p[0] + 18, p[1] - 15, (p[2] || 0) + c * 0.5], huong: 0 })); }
  const { dat, nhin } = mayTai(may, u);
  const cam = new THREE.PerspectiveCamera(fovMay(+may.ong_kinh || 35, o.doc), W / H, 1, 50000); cam.position.copy(V([dat[0], dat[1], dat[2] ?? 150])); cam.lookAt(V([nhin[0], nhin[1], nhin[2] ?? 150])); cam.updateMatrixWorld();
  catLop(canh, cam); BV.r.render(canh, cam);
  // nhãn: số shot, bối cảnh, đầu / cuối — vẽ đè lên ảnh
  const c2 = document.createElement('canvas'); c2.width = W; c2.height = H; const g2 = c2.getContext('2d'); g2.drawImage(BV.cv, 0, 0);
  // o.khongNhan: người dùng tắt "Dải nhãn shot" trong menu Hiện của Khung xem (góp ý #2002)
  if (!o.khongNhan) { g2.fillStyle = 'rgba(17,17,17,.62)'; g2.fillRect(0, 0, W, 22); g2.fillStyle = '#f2c770'; g2.font = '600 12px system-ui, sans-serif'; g2.textBaseline = 'middle';
  g2.fillText(u <= 0 ? 'ĐẦU shot' : u >= 1 ? 'CUỐI shot' : `${Math.round(u * 100)}% shot`, 6, 11); const t = String(o.nhan || ''); if (t) { g2.textAlign = 'right'; g2.fillText(t.length > 40 ? `${t.slice(0, 39)}…` : t, W - 6, 11); } }
  canh.traverse((x) => { if (x.geometry) x.geometry.dispose(); });
  return c2.toDataURL('image/jpeg', 0.78);
}
