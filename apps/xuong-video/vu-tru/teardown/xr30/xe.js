// SCORPION XR-30: hình khối tới từng con ốc. Đơn vị 1 = 1 m, mũi xe hướng +x, trái/phải theo ±z, mặt đất y = 0.
// Mỗi cụm tháo được là một "part": nhóm ngoài đặt ở tâm cụm (để xoay quanh chính nó khi tách), nhóm trong lùi về gốc nên
// mọi mảnh bên trong viết bằng toạ độ thân xe. Ốc / bulông / đinh tán gom thành InstancedMesh theo cụm, bay cùng cụm khi tách.
import * as THREE from 'three';
import {AXLES, TRACK, WHEELS, SPEC} from './kin.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const D2R = Math.PI / 180;
const R0 = SPEC.wheelR;

export function makeMats() {
  const phys = (o) => new THREE.MeshPhysicalMaterial(o);
  return {
    white: phys({color: '#f1f0ec', roughness: 0.38, metalness: 0.05, clearcoat: 0.6, clearcoatRoughness: 0.3}),
    grey: phys({color: '#b9bcbf', roughness: 0.45, metalness: 0.25, clearcoat: 0.3}),
    plate: phys({color: '#8c9096', roughness: 0.5, metalness: 0.55}),
    red: phys({color: '#d22b24', roughness: 0.36, metalness: 0.1, clearcoat: 0.6}),
    dark: new THREE.MeshStandardMaterial({color: '#2a2c30', roughness: 0.55, metalness: 0.45}),
    black: new THREE.MeshStandardMaterial({color: '#16171a', roughness: 0.7, metalness: 0.2}),
    rubber: new THREE.MeshStandardMaterial({color: '#1e1f22', roughness: 0.92, metalness: 0}),
    steel: new THREE.MeshStandardMaterial({color: '#a9aeb4', roughness: 0.28, metalness: 0.92}),
    chrome: new THREE.MeshStandardMaterial({color: '#dfe3e8', roughness: 0.12, metalness: 1}),
    bolt: new THREE.MeshStandardMaterial({color: '#5d6168', roughness: 0.35, metalness: 0.85}),
    boltW: new THREE.MeshStandardMaterial({color: '#c8cacd', roughness: 0.3, metalness: 0.8}),
    glass: phys({color: '#0d1014', roughness: 0.06, metalness: 0.2, clearcoat: 1, side: THREE.DoubleSide}),
    amber: new THREE.MeshStandardMaterial({color: '#ffb24a', emissive: '#ff8a10', emissiveIntensity: 1.2, roughness: 0.3}),
    led: new THREE.MeshStandardMaterial({color: '#ffffff', emissive: '#fff4dc', emissiveIntensity: 0.4, roughness: 0.2}),
    tail: new THREE.MeshStandardMaterial({color: '#ff3a2a', emissive: '#ff1a0a', emissiveIntensity: 0.9, roughness: 0.3}),
    glow: new THREE.MeshStandardMaterial({color: '#ff4a30', emissive: '#ff2a10', emissiveIntensity: 0, roughness: 0.4}),
    cell: phys({color: '#3a3d44', roughness: 0.4, metalness: 0.5, clearcoat: 0.4}),
    copper: new THREE.MeshStandardMaterial({color: '#c4743c', roughness: 0.3, metalness: 0.95}),
    flame: new THREE.MeshBasicMaterial({color: '#ffd27a', transparent: true, opacity: 0.95, depthWrite: false, blending: THREE.AdditiveBlending}),
    shield: new THREE.MeshBasicMaterial({color: '#ff5a3c', transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending}),
    shieldWire: new THREE.MeshBasicMaterial({color: '#ff6a48', wireframe: true, transparent: true, opacity: 0, depthWrite: false}),
    blur: new THREE.MeshBasicMaterial({color: '#2a2b2e', transparent: true, opacity: 0, depthWrite: false}),
  };
}

// ------------------------------------------------------------ dụng cụ dựng hình
const mesh = (geo, mat, p = [0, 0, 0], shadow = true) => {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(...p);
  m.castShadow = shadow;
  m.receiveShadow = shadow;
  return m;
};
const box = (x0, x1, y0, y1, z0, z1, mat) => mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), mat, [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2]);
/** khối lăng trụ: biên dạng (x,y) đùn theo z từ z0 tới z1, cạnh vát b mà vẫn giữ đúng mép ngoài */
function prism(shape, z0, z1, mat, b = 0.04) {
  const s = Array.isArray(shape) ? new THREE.Shape(shape.map(([x, y]) => new THREE.Vector2(x, y))) : shape;
  const depth = Math.max(0.001, z1 - z0 - 2 * b);
  const geo = new THREE.ExtrudeGeometry(s, {depth, bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 1, curveSegments: 28});
  geo.translate(0, 0, z0 + (b > 0 ? b : 0));
  return mesh(geo, mat);
}
/** ống trụ quanh trục y (đặt sẵn), xoay theo trục khi cần */
const cyl = (r, h, mat, seg = 24, rt) => new THREE.Mesh(new THREE.CylinderGeometry(rt ?? r, r, h, seg), mat);
const along = (m, axis) => {
  if (axis === 'x') m.rotation.z = Math.PI / 2;
  if (axis === 'z') m.rotation.x = Math.PI / 2;
  m.castShadow = m.receiveShadow = true;
  return m;
};
const cylAt = (r, h, mat, p, axis = 'y', seg = 24) => {
  const m = along(cyl(r, h, mat, seg), axis);
  m.position.set(...p);
  return m;
};
/** tấm phẳng từ 4 đỉnh 3D */
function quad(a, b, c, d, mat) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...d], 3));
  g.computeVertexNormals();
  return mesh(g, mat, [0, 0, 0], false);
}
/** đa giác phẳng trong mặt z = z (mặt bên) */
function sidePoly(pts, z, mat) {
  const m = mesh(new THREE.ShapeGeometry(new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)))), mat, [0, 0, z], false);
  return m;
}
const outset = (pts, d) => {
  const cx = pts.reduce((p, q) => p + q[0], 0) / pts.length;
  const cy = pts.reduce((p, q) => p + q[1], 0) / pts.length;
  return pts.map(([x, y]) => {
    const l = Math.hypot(x - cx, y - cy);
    return [x + ((x - cx) / l) * d, y + ((y - cy) / l) * d];
  });
};
function canvasTex(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
const decalMat = (map) => new THREE.MeshStandardMaterial({map, transparent: true, roughness: 0.42, metalness: 0.05, polygonOffset: true, polygonOffsetFactor: -3, depthWrite: false});
/** lò xo xoắn dọc trục y từ 0 tới 1 (kéo giãn theo y = nén / duỗi lò xo thật) */
function helixGeo(R, wire, turns) {
  const pts = [];
  const N = turns * 28;
  for (let i = 0; i <= N; i++) {
    const a = (i / 28) * Math.PI * 2;
    pts.push(V(Math.cos(a) * R, i / N, Math.sin(a) * R));
  }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), N * 2, wire, 8, false);
}
const cable = (pts, r, mat) => {
  const m = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => V(...p))), 64, r, 8, false), mat);
  return m;
};

// ốc: đầu lục giác + long đen, xếp theo pháp tuyến bề mặt. Gom mỗi cụm một InstancedMesh.
const HEX = new THREE.CylinderGeometry(0.022, 0.022, 0.016, 6);
const WASHER = new THREE.CylinderGeometry(0.03, 0.03, 0.005, 14);
const RIVET = new THREE.SphereGeometry(0.012, 8, 6, 0, Math.PI * 2, 0, Math.PI / 2);
const LUG = new THREE.CylinderGeometry(0.03, 0.03, 0.04, 6);
const UP = V(0, 1, 0);

// ------------------------------------------------------------ dựng xe
export function buildXe(M) {
  const root = new THREE.Group();
  const parts = [];
  const anchors = {};
  const bolts = new Map(); // nhóm → {hex:[], rivet:[], lug:[], mat}
  let boltCount = 0;

  const part = (name, c, dir, dist, delay, spin = [0, 0, 0]) => {
    const g = new THREE.Group();
    g.position.copy(c);
    root.add(g);
    const inner = new THREE.Group();
    inner.position.copy(c).negate();
    g.add(inner);
    const p = {name, g, inner, base: c.clone(), dir: dir.clone().normalize(), dist, delay, spin: V(...spin), shift: V(0, 0, 0)};
    parts.push(p);
    return p;
  };
  const anchor = (key, parent, x, y, z) => {
    const o = new THREE.Object3D();
    o.position.set(x, y, z);
    parent.add(o);
    anchors[key] = o;
  };
  const B = (g, kind = 'hex', mat = M.bolt) => {
    const k = `${g.uuid}|${kind}|${mat.uuid}`;
    if (!bolts.has(k)) bolts.set(k, {g, kind, mat, list: []});
    return bolts.get(k).list;
  };
  /** một ốc tại p, pháp tuyến n */
  const bolt = (g, p, n, kind = 'hex', mat = M.bolt) => B(g, kind, mat).push([...p, ...n]);
  /** hàng ốc từ a tới b, bước step */
  const boltRow = (g, a, b, n, step, kind = 'hex', mat = M.bolt) => {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const k = Math.max(1, Math.round(L / step));
    for (let i = 0; i <= k; i++) bolt(g, [a[0] + ((b[0] - a[0]) * i) / k, a[1] + ((b[1] - a[1]) * i) / k, a[2] + ((b[2] - a[2]) * i) / k], n, kind, mat);
  };
  /** vòng ốc trên mặt có pháp tuyến n quanh tâm c */
  const boltRing = (g, c, n, r, count, kind = 'hex', mat = M.bolt, a0 = 0) => {
    const nn = V(...n).normalize();
    const u = Math.abs(nn.y) > 0.9 ? V(1, 0, 0) : V(0, 1, 0);
    const e1 = u.clone().cross(nn).normalize();
    const e2 = nn.clone().cross(e1);
    for (let i = 0; i < count; i++) {
      const a = a0 + (i / count) * Math.PI * 2;
      const p = V(...c).addScaledVector(e1, Math.cos(a) * r).addScaledVector(e2, Math.sin(a) * r);
      bolt(g, [p.x, p.y, p.z], n, kind, mat);
    }
  };
  const flushBolts = () => {
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const n = V(0, 0, 0);
    const p = V(0, 0, 0);
    const one = V(1, 1, 1);
    for (const {g, kind, mat, list} of bolts.values()) {
      const geos = kind === 'hex' ? [[HEX, 0.012, mat], [WASHER, 0.003, M.steel]] : kind === 'lug' ? [[LUG, 0.02, mat]] : [[RIVET, 0, mat]];
      for (const [geo, lift, mm] of geos) {
        const im = new THREE.InstancedMesh(geo, mm, list.length);
        list.forEach((b, i) => {
          n.set(b[3], b[4], b[5]).normalize();
          q.setFromUnitVectors(UP, n);
          p.set(b[0], b[1], b[2]).addScaledVector(n, lift);
          m.compose(p, q, one);
          im.setMatrixAt(i, m);
        });
        im.castShadow = false;
        g.add(im);
      }
      boltCount += list.length;
    }
  };

  // ============================================================ THÂN DƯỚI (khung chịu lực, đứng yên khi tách)
  const hull = part('hull', V(0, 1.3, 0), V(0, -1, 0), 0, 0);
  const H = hull.inner;
  const WALL = [[-3.9, 0.88], [3.45, 0.88], [3.6, 1.0], [3.6, 1.8], [-4.0, 1.8], [-4.0, 1.05]];
  for (const zs of [1, -1]) {
    H.add(prism(WALL, zs > 0 ? 0.87 : -0.95, zs > 0 ? 0.95 : -0.87, M.grey, 0.015));
    // gân dọc + hàng đinh tán dọc vách
    H.add(box(-3.8, 3.4, 1.26, 1.3, zs * 0.95, zs * 0.98, M.plate));
    boltRow(H, [-3.75, 0.95, zs * 0.95], [3.35, 0.95, zs * 0.95], [0, 0, zs], 0.22, 'rivet');
    boltRow(H, [-3.85, 1.72, zs * 0.95], [3.45, 1.72, zs * 0.95], [0, 0, zs], 0.22, 'rivet');
    boltRow(H, [-3.75, 1.28, zs * 0.98], [3.35, 1.28, zs * 0.98], [0, 0, zs], 0.36);
    // giá treo càng dưới (lủng lẳng dưới sàn) + giá giảm xóc trên vách
    for (const x of AXLES) {
      for (const dx of [-0.3, 0.3]) {
        H.add(box(x + dx - 0.06, x + dx + 0.06, 0.56, 0.88, zs * 0.5, zs * 0.72, M.dark));
        bolt(H, [x + dx + 0.07, 0.62, zs * 0.6], [1, 0, 0]);
        H.add(box(x + dx * 0.93 - 0.05, x + dx * 0.93 + 0.05, 1.08, 1.22, zs * 0.95, zs * 1.0, M.dark));
        bolt(H, [x + dx * 0.93 + 0.055, 1.14, zs * 0.975], [1, 0, 0]);
      }
      H.add(box(x - 0.45, x - 0.25, 1.62, 1.8, zs * 0.95, zs * 1.12, M.dark));
      bolt(H, [x - 0.35, 1.71, zs * 1.12], [0, 0, zs]);
      bolt(H, [x - 0.35, 1.66, zs * 0.951], [0, 0, zs], 'hex');
    }
  }
  // sàn + tấm chắn gầm có gân
  H.add(box(-3.9, 3.5, 0.88, 0.96, -0.95, 0.95, M.dark));
  H.add(box(-3.6, 3.3, 0.82, 0.88, -0.6, 0.6, M.plate));
  for (let i = 0; i < 9; i++) H.add(box(-3.4 + i * 0.8, -3.32 + i * 0.8, 0.79, 0.82, -0.58, 0.58, M.plate));
  boltRow(H, [-3.55, 0.82, 0.58], [3.25, 0.82, 0.58], [0, -1, 0], 0.4);
  boltRow(H, [-3.55, 0.82, -0.58], [3.25, 0.82, -0.58], [0, -1, 0], 0.4);
  H.add(box(3.52, 3.6, 0.96, 1.8, -0.95, 0.95, M.grey));
  H.add(box(-4.0, -3.92, 1.05, 1.8, -0.95, 0.95, M.grey));

  // ============================================================ CỤM ĐỘNG LỰC (pin + máy phát + biến tần), nằm trong lòng thân
  const power = part('power', V(-1.2, 1.3, 0), V(0, 1, 0), 0.75, 0.5);
  const P = power.inner;
  for (let r = 0; r < 2; r++) {
    for (let k = 0; k < 6; k++) {
      const x0 = -3.65 + k * 0.6;
      const z0 = r ? 0.04 : -0.8;
      P.add(box(x0, x0 + 0.54, 0.98, 1.5, z0, z0 + 0.76, M.cell));
      P.add(box(x0 + 0.06, x0 + 0.48, 1.5, 1.52, z0 + 0.06, z0 + 0.7, M.dark));
      // hai cực đỏ + nắp vít bốn góc mỗi mô-đun
      P.add(cylAt(0.03, 0.05, M.red, [x0 + 0.14, 1.545, z0 + 0.38]));
      P.add(cylAt(0.03, 0.05, M.dark, [x0 + 0.4, 1.545, z0 + 0.38]));
      for (const [a, b] of [[0.05, 0.05], [0.49, 0.05], [0.05, 0.71], [0.49, 0.71]]) bolt(P, [x0 + a, 1.5, z0 + b], [0, 1, 0]);
    }
    // thanh cái đồng nối các mô-đun
    P.add(box(-3.55, -0.25, 1.53, 1.56, (r ? 0.04 : -0.8) + 0.36, (r ? 0.04 : -0.8) + 0.4, M.copper));
  }
  // máy phát diesel: thân trụ có cánh tản nhiệt + nắp hai đầu bắt ốc
  const gen = cylAt(0.32, 1.2, M.dark, [0.95, 1.3, 0], 'x', 32);
  P.add(gen);
  for (let i = 0; i < 11; i++) P.add(cylAt(0.345, 0.025, M.plate, [0.42 + i * 0.105, 1.3, 0], 'x', 32));
  for (const x of [0.33, 1.57]) {
    P.add(cylAt(0.3, 0.05, M.steel, [x, 1.3, 0], 'x', 32));
    boltRing(P, [x + (x > 1 ? 0.026 : -0.026), 1.3, 0], [x > 1 ? 1 : -1, 0, 0], 0.24, 10);
  }
  // biến tần + két làm mát phía trước
  P.add(box(1.8, 2.5, 1.0, 1.55, -0.7, 0.7, M.cell));
  for (let i = 0; i < 9; i++) P.add(box(1.85 + i * 0.075, 1.88 + i * 0.075, 1.55, 1.62, -0.6, 0.6, M.plate));
  boltRow(P, [1.82, 1.555, 0.68], [2.48, 1.555, 0.68], [0, 1, 0], 0.16);
  boltRow(P, [1.82, 1.555, -0.68], [2.48, 1.555, -0.68], [0, 1, 0], 0.16);
  P.add(box(2.7, 3.45, 1.0, 1.7, -0.8, 0.8, M.dark));
  for (let i = 0; i < 16; i++) P.add(box(3.46, 3.48, 1.04, 1.66, -0.76 + i * 0.1, -0.74 + i * 0.1, M.steel));
  // cáp cao áp cam / đỏ chạy tới từng bánh
  for (const zs of [1, -1]) {
    P.add(cable([[-0.2, 1.52, zs * 0.42], [0.3, 1.6, zs * 0.55], [1.0, 1.62, zs * 0.62], [1.8, 1.58, zs * 0.75]], 0.028, M.red));
    for (const x of AXLES) P.add(cable([[x * 0.6 - 0.6, 1.08, zs * 0.5], [x, 1.02, zs * 0.78], [x + 0.05, 0.98, zs * 0.9]], 0.022, M.red));
  }
  anchor('power', P, -1.6, 1.52, 0.4);

  // ============================================================ MŨI XE: nắp, lưới tản nhiệt, biển SCORPION, đèn hổ phách, cản
  const nose = part('nose', V(3.85, 1.4, 0), V(1, 0.1, 0), 1.7, 0.2);
  const N = nose.inner;
  N.add(prism([[3.45, 0.92], [3.95, 1.02], [4.1, 1.28], [4.1, 1.72], [3.78, 1.98], [3.45, 1.98]], -1.12, 1.12, M.white, 0.05));
  // khe hút gió trên nắp vát
  for (let i = 0; i < 6; i++) {
    const k = 0.15 + i * 0.12;
    const x = 4.1 - (4.1 - 3.78) * k;
    const y = 1.72 + (1.98 - 1.72) * k;
    N.add(quad([x, y + 0.004, -0.6], [x, y + 0.004, 0.6], [x - 0.04, y + 0.036, 0.6], [x - 0.04, y + 0.036, -0.6], M.black));
  }
  // lưới: tấm tối + 7 thanh ngang + khung bắt ốc
  N.add(box(4.095, 4.12, 1.32, 1.68, -0.78, 0.78, M.black));
  for (let i = 0; i < 7; i++) N.add(box(4.11, 4.14, 1.34 + i * 0.05, 1.36 + i * 0.05, -0.74, 0.74, M.plate));
  boltRow(N, [4.12, 1.31, -0.76], [4.12, 1.31, 0.76], [1, 0, 0], 0.19);
  boltRow(N, [4.12, 1.69, -0.76], [4.12, 1.69, 0.76], [1, 0, 0], 0.19);
  // biển SCORPION
  const scorp = canvasTex(1024, 160, (g, w, h) => {
    g.fillStyle = '#1b1c1f';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#d22b24';
    g.lineWidth = 10;
    g.strokeRect(8, 8, w - 16, h - 16);
    g.fillStyle = '#f3f2ee';
    g.font = '900 104px "Arial Black", Arial, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('S C O R P I O N', w / 2, h / 2 + 4);
  });
  const plate = mesh(new THREE.PlaneGeometry(0.98, 0.15), decalMat(scorp), [4.145, 1.5, 0], false);
  plate.rotation.y = Math.PI / 2;
  N.add(plate);
  N.add(box(4.12, 4.14, 1.415, 1.585, -0.52, 0.52, M.dark));
  for (const z of [-0.5, 0.5]) for (const y of [1.43, 1.57]) bolt(N, [4.142, y, z], [1, 0, 0], 'hex', M.boltW);
  // cụm đèn hổ phách: hai đèn mỗi bên, viền tối, 4 ốc mỗi viền
  for (const zs of [1, -1]) {
    for (const [z, y] of [[0.88, 1.6], [0.88, 1.4], [1.0, 1.5]]) {
      N.add(box(4.1, 4.14, y - 0.07, y + 0.07, zs * z - 0.06, zs * z + 0.06, M.black));
      N.add(box(4.13, 4.155, y - 0.05, y + 0.05, zs * z - 0.045, zs * z + 0.045, M.amber));
      for (const [dy, dz] of [[-0.06, -0.05], [0.06, 0.05]]) bolt(N, [4.142, y + dy, zs * z + dz], [1, 0, 0]);
    }
  }
  // đèn pha LED dải trên mép nắp
  for (const zs of [1, -1]) {
    N.add(box(3.86, 4.02, 1.8, 1.86, zs * 0.62, zs * 1.02, M.black));
    for (let i = 0; i < 4; i++) N.add(box(3.98, 4.03, 1.81, 1.85, zs * (0.66 + i * 0.09), zs * (0.66 + i * 0.09) + zs * 0.06, M.led));
  }
  // cản trước + móc kéo đỏ + tấm trượt
  N.add(prism([[4.05, 0.98], [4.3, 1.02], [4.3, 1.24], [4.05, 1.28]], -1.3, 1.3, M.plate, 0.03));
  for (const zs of [1, -1]) {
    const hook = mesh(new THREE.TorusGeometry(0.08, 0.026, 10, 24, Math.PI * 1.2), M.red, [4.36, 1.1, zs * 0.9]);
    hook.rotation.set(0, Math.PI / 2, -Math.PI * 0.6);
    N.add(hook);
    N.add(box(4.28, 4.34, 1.04, 1.18, zs * 0.9 - 0.06, zs * 0.9 + 0.06, M.dark));
    bolt(N, [4.342, 1.07, zs * 0.86], [1, 0, 0]);
    bolt(N, [4.342, 1.15, zs * 0.94], [1, 0, 0]);
  }
  boltRow(N, [4.301, 1.13, -1.2], [4.301, 1.13, 1.2], [1, 0, 0], 0.3);
  // tời phía trước
  N.add(cylAt(0.07, 0.5, M.dark, [4.18, 1.1, 0], 'z'));
  N.add(cylAt(0.075, 0.36, M.steel, [4.18, 1.1, 0], 'z'));
  anchor('grille', N, 4.14, 1.5, 0.3);

  // ============================================================ ĐUÔI XE
  const rear = part('rear', V(-4.05, 1.4, 0), V(-1, 0.05, 0), 1.3, 0.25);
  const RR = rear.inner;
  RR.add(prism([[-4.18, 1.0], [-3.98, 1.0], [-3.98, 1.82], [-4.12, 1.82], [-4.18, 1.7]], -1.12, 1.12, M.grey, 0.03));
  for (const zs of [1, -1]) {
    RR.add(box(-4.2, -4.17, 1.52, 1.72, zs * 0.78, zs * 1.02, M.black));
    RR.add(box(-4.215, -4.19, 1.55, 1.69, zs * 0.8, zs * 1.0, M.tail));
    boltRing(RR, [-4.2, 1.62, zs * 0.9], [-1, 0, 0], 0.13, 4, 'hex', M.bolt, Math.PI / 4);
  }
  RR.add(box(-4.35, -4.17, 1.04, 1.18, -0.16, 0.16, M.dark));
  RR.add(mesh(new THREE.TorusGeometry(0.07, 0.022, 8, 20), M.red, [-4.4, 1.11, 0]));
  boltRow(RR, [-4.181, 1.06, -1.0], [-4.181, 1.06, 1.0], [-1, 0, 0], 0.25);
  boltRow(RR, [-4.181, 1.4, -1.0], [-4.181, 1.4, 1.0], [-1, 0, 0], 0.25);
  // ống xả máy phát (đỏ lên khi overdrive)
  for (const zs of [1, -1]) {
    RR.add(cylAt(0.06, 0.25, M.dark, [-4.08, 1.86, zs * 0.55]));
    const g = cylAt(0.045, 0.02, M.glow, [-4.08, 1.99, zs * 0.55]);
    RR.add(g);
  }

  // ============================================================ SÀN NẮP (deck) + giá đỡ bệ phóng
  const deck = part('deck', V(-0.3, 1.9, 0), V(0, 1, 0), 1.7, 0.15);
  const DK = deck.inner;
  DK.add(prism([[-4.05, 1.8], [3.48, 1.8], [3.48, 1.96], [-3.85, 1.96], [-4.05, 1.86]], -1.12, 1.12, M.white, 0.03));
  // rãnh chia tấm + ốc viền mỗi tấm
  for (const x of [-2.75, -1.35, 0.45]) DK.add(box(x - 0.012, x + 0.012, 1.96, 1.965, -1.08, 1.08, M.dark));
  for (const [x0, x1] of [[-3.8, -2.8], [-2.7, -1.4], [-1.3, 0.4]]) {
    boltRow(DK, [x0, 1.962, 1.04], [x1, 1.962, 1.04], [0, 1, 0], 0.2);
    boltRow(DK, [x0, 1.962, -1.04], [x1, 1.962, -1.04], [0, 1, 0], 0.2);
  }
  // nắp kiểm tra + lưới tản nhiệt máy phát
  DK.add(box(-1.15, 0.25, 1.96, 1.975, -0.55, 0.55, M.grey));
  for (let i = 0; i < 10; i++) DK.add(box(-1.05 + i * 0.13, -0.98 + i * 0.13, 1.975, 1.99, -0.45, 0.45, M.black));
  boltRing(DK, [-0.45, 1.975, 0], [0, 1, 0], 0.62, 12);
  // tay vịn đỏ hai bên
  for (const zs of [1, -1]) {
    DK.add(cable([[-3.6, 1.97, zs * 0.95], [-3.55, 2.12, zs * 0.95], [-3.0, 2.12, zs * 0.95], [-2.95, 1.97, zs * 0.95]], 0.018, M.red));
  }

  // ============================================================ GIÁP HAI BÊN (vè + mô-đun giáp), mỗi bên một cụm
  const fenderShape = () => {
    const s = new THREE.Shape();
    s.moveTo(-4.0, 1.5);
    s.lineTo(-4.0, 2.0);
    s.lineTo(-3.72, 2.18);
    s.lineTo(3.5, 2.18);
    s.lineTo(3.86, 1.95);
    s.lineTo(3.86, 1.5);
    const r = 0.95;
    const dy = 1.5 - R0;
    const dx = Math.sqrt(r * r - dy * dy);
    const a0 = Math.atan2(dy, dx);
    for (const x of AXLES) {
      s.lineTo(x + dx, 1.5);
      s.absarc(x, R0, r, a0, Math.PI - a0, false);
    }
    s.lineTo(-4.0, 1.5);
    return s;
  };
  const N30 = canvasTex(512, 256, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.save();
    g.translate(w / 2, h / 2);
    g.transform(1, 0, -0.18, 1, 0, 0);
    g.font = '900 236px "Arial Black", Arial, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.lineWidth = 14;
    g.strokeStyle = '#1b1c1f';
    g.strokeText('30', 0, 10);
    g.fillStyle = '#d22b24';
    g.fillText('30', 0, 10);
    g.restore();
  });
  const N30mat = decalMat(N30);
  for (const zs of [1, -1]) {
    const arm = part(zs > 0 ? 'armorR' : 'armorL', V(0, 1.85, zs * 1.45), V(0, 0.12, zs), 1.8, 0.1);
    const A = arm.inner;
    A.add(prism(fenderShape(), zs > 0 ? 1.12 : -1.78, zs > 0 ? 1.78 : -1.12, M.white, 0.05));
    const zo = zs * 1.781;
    // sọc đỏ trên mép giáp + dải xám dưới
    A.add(box(-3.6, 3.35, 2.08, 2.13, zs > 0 ? 1.776 : -1.79, zs > 0 ? 1.79 : -1.776, M.red));
    // các mô-đun giáp bắt ốc lên vè: tấm xám nổi, 6–8 ốc mỗi tấm
    const mods = [[-3.85, -2.1], [-0.3, 2.0], [3.25, 3.78]];
    for (const [x0, x1] of mods) {
      const zz = zs > 0 ? [1.78, 1.81] : [-1.81, -1.78];
      A.add(box(x0, x1, 1.56, 2.02, zz[0], zz[1], x0 > 3 ? M.grey : M.white));
      boltRow(A, [x0 + 0.06, 1.6, zs * 1.81], [x1 - 0.06, 1.6, zs * 1.81], [0, 0, zs], 0.28);
      boltRow(A, [x0 + 0.06, 1.98, zs * 1.81], [x1 - 0.06, 1.98, zs * 1.81], [0, 0, zs], 0.28);
    }
    // "30" cỡ lớn trên mô-đun giữa
    const d30 = mesh(new THREE.PlaneGeometry(1.5, 0.75), N30mat, [0.85, 1.79, zs * 1.815], false);
    if (zs < 0) d30.rotation.y = Math.PI;
    A.add(d30);
    // viền cao su vòm bánh + đinh tán quanh vòm
    for (const x of AXLES) {
      const arch = mesh(new THREE.TorusGeometry(0.95, 0.035, 8, 40, Math.PI - 2 * Math.atan2(0.76, 0.57)), M.rubber, [x, R0, zs * 1.76]);
      arch.rotation.z = Math.atan2(0.76, 0.57);
      A.add(arch);
      for (let i = 0; i < 9; i++) {
        const a = Math.atan2(0.76, 0.57) + ((Math.PI - 2 * Math.atan2(0.76, 0.57)) * (i + 0.5)) / 9;
        bolt(A, [x + Math.cos(a) * 1.02, R0 + Math.sin(a) * 1.02, zo], [0, 0, zs], 'rivet');
      }
    }
    // bậc lên xuống + giá ống phóng EMP bên hông
    A.add(box(2.05, 2.65, 1.5, 1.54, zs > 0 ? 1.6 : -1.9, zs > 0 ? 1.9 : -1.6, M.plate));
    A.add(cable([[-3.6, 2.2, zs * 1.6], [-1.5, 2.22, zs * 1.62], [0.4, 2.2, zs * 1.6]], 0.02, M.red));
    if (zs > 0) anchor('armor', A, 0.85, 1.6, 1.82);
  }

  // ============================================================ CABIN (khối gãy mặt, kính, đèn mái, ăng-ten, ống phóng EMP)
  const cabin = part('cabin', V(1.9, 2.45, 0), V(0.05, 1, 0), 2.7, 0.05);
  const CB = cabin.inner;
  const CAB = [[0.5, 1.96], [3.25, 1.96], [3.32, 2.22], [2.55, 2.95], [0.75, 2.98], [0.5, 2.62]];
  CB.add(prism(CAB, -1.0, 1.0, M.white, 0.1));
  // kính chắn gió: khung tối + kính, hai cần gạt
  const ws = (k, z) => {
    const x = 3.32 + (2.55 - 3.32) * k;
    const y = 2.22 + (2.95 - 2.22) * k;
    return [x + 0.004, y + 0.004, z];
  };
  CB.add(quad(ws(0.06, -0.86), ws(0.06, 0.86), ws(0.94, 0.86), ws(0.94, -0.86), M.dark));
  const wsg = (k, z) => {
    const p = ws(k, z);
    return [p[0] + 0.005, p[1] + 0.005, z];
  };
  CB.add(quad(wsg(0.11, -0.8), wsg(0.11, 0.8), wsg(0.9, 0.8), wsg(0.9, -0.8), M.glass));
  CB.add(box(2.6, 2.66, 2.55, 2.58, -0.02, 0.02, M.dark));
  for (const z of [-0.35, 0.35]) {
    const wp = ws(0.12, z);
    const wiper = mesh(new THREE.BoxGeometry(0.012, 0.012, 0.62), M.black, [wp[0] + 0.012, wp[1] + 0.01, z + 0.05]);
    wiper.rotation.y = 0.35;
    CB.add(wiper);
  }
  for (let i = 0; i <= 8; i++) bolt(CB, ws(0.03, -0.86 + i * 0.215), [0.69, 0.72, 0], 'rivet');
  for (let i = 0; i <= 8; i++) bolt(CB, ws(0.97, -0.86 + i * 0.215), [0.69, 0.72, 0], 'rivet');
  // cửa sổ bên: khung tối + kính + đinh tán khung
  const WIN = [
    [[2.95, 2.33], [2.45, 2.82], [1.62, 2.84], [1.62, 2.3]],
    [[1.48, 2.3], [1.48, 2.84], [0.86, 2.85], [0.74, 2.42]],
  ];
  for (const zs of [1, -1]) {
    for (const w of WIN) {
      CB.add(sidePoly(outset(w, 0.05), zs * 1.002, M.dark));
      CB.add(sidePoly(w, zs * 1.006, M.glass));
      const o = outset(w, 0.035);
      for (let i = 0; i < o.length; i++) {
        const a = o[i];
        const b = o[(i + 1) % o.length];
        const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
        const k = Math.max(1, Math.round(L / 0.16));
        for (let j = 0; j < k; j++) bolt(CB, [a[0] + ((b[0] - a[0]) * j) / k, a[1] + ((b[1] - a[1]) * j) / k, zs * 1.004], [0, 0, zs], 'rivet');
      }
    }
    // khe cửa + bản lề + tay nắm đỏ
    CB.add(box(1.53, 1.56, 2.02, 2.92, zs > 0 ? 1.0 : -1.006, zs > 0 ? 1.006 : -1.0, M.dark));
    CB.add(box(2.98, 3.01, 2.02, 2.3, zs > 0 ? 1.0 : -1.006, zs > 0 ? 1.006 : -1.0, M.dark));
    for (const y of [2.15, 2.7]) CB.add(cylAt(0.025, 0.1, M.steel, [3.0, y, zs * 1.01]));
    CB.add(box(2.1, 2.34, 2.18, 2.22, zs > 0 ? 1.0 : -1.03, zs > 0 ? 1.03 : -1.0, M.red));
    // gương chiếu hậu
    CB.add(box(3.05, 3.12, 2.35, 2.38, zs * 1.0, zs * 1.25, M.dark));
    CB.add(box(3.02, 3.1, 2.3, 2.52, zs * 1.22, zs * 1.36, M.white));
    // ống phóng lựu EMP: cụm 4 ống trên vai cabin
    const emp = new THREE.Group();
    emp.position.set(0.85, 3.0, zs * 0.78);
    emp.rotation.set(zs * 0.35, 0, 0.55);
    for (let i = 0; i < 4; i++) {
      const t = cylAt(0.055, 0.34, M.dark, [0, 0.17, (i - 1.5) * 0.12], 'y', 16);
      emp.add(t);
      const cap = mesh(new THREE.TorusGeometry(0.05, 0.012, 8, 18), M.red, [0, 0.345, (i - 1.5) * 0.12]);
      cap.rotation.x = Math.PI / 2;
      emp.add(cap);
    }
    emp.add(mesh(new THREE.BoxGeometry(0.2, 0.06, 0.56), M.plate, [0, 0, 0]));
    CB.add(emp);
    for (const dz of [-0.24, 0.24]) bolt(CB, [0.85, 2.99, zs * 0.78 + dz], [0, 1, 0]);
  }
  // "30" trên mái
  const r30 = mesh(new THREE.PlaneGeometry(1.5, 0.75), N30mat, [1.65, 2.985, 0], false);
  r30.rotation.x = -Math.PI / 2;
  CB.add(r30);
  boltRow(CB, [0.8, 2.982, 0.88], [2.45, 2.957, 0.88], [0, 1, 0], 0.2, 'rivet');
  boltRow(CB, [0.8, 2.982, -0.88], [2.45, 2.957, -0.88], [0, 1, 0], 0.2, 'rivet');
  // dàn đèn mái: thanh tối, 8 LED, hai đèn hổ phách hai đầu, 2 chân bắt ốc
  CB.add(box(2.3, 2.46, 2.98, 3.13, -0.86, 0.86, M.black));
  for (let i = 0; i < 8; i++) CB.add(box(2.455, 2.47, 3.0, 3.11, -0.78 + i * 0.2, -0.64 + i * 0.2, M.led));
  for (const zs of [1, -1]) {
    CB.add(box(2.31, 2.47, 3.0, 3.11, zs * 0.86, zs * 0.95, M.amber));
    CB.add(box(2.28, 2.48, 2.955, 2.985, zs * 0.55 - 0.06, zs * 0.55 + 0.06, M.plate));
    bolt(CB, [2.31, 2.985, zs * 0.55], [0, 1, 0]);
    bolt(CB, [2.45, 2.985, zs * 0.55], [0, 1, 0]);
  }
  // ăng-ten: đế + cần + bi đầu
  for (const [x, z, h] of [[0.9, 0.55, 1.05], [0.95, -0.6, 0.8]]) {
    CB.add(cylAt(0.05, 0.06, M.dark, [x, 3.01, z]));
    const rod = cylAt(0.008, h, M.black, [x - 0.06, 3.01 + h / 2, z], 'y', 8);
    rod.rotation.z = 0.12;
    CB.add(rod);
    CB.add(mesh(new THREE.SphereGeometry(0.018, 10, 8), M.red, [x - 0.06 - Math.sin(0.12) * h * 0.5 - 0.06, 3.01 + h * 0.995, z]));
    boltRing(CB, [x, 3.04, z], [0, 1, 0], 0.035, 4);
  }
  // cáp đỏ: dàn đèn → mái → ăng-ten; mái → bệ phóng
  CB.add(cable([[2.3, 3.0, 0.3], [1.8, 3.0, 0.42], [1.1, 3.0, 0.5], [0.92, 3.02, 0.55]], 0.016, M.red));
  CB.add(cable([[0.6, 2.9, -0.3], [0.3, 2.5, -0.35], [0.1, 2.08, -0.4], [-0.9, 2.0, -0.45], [-1.6, 2.06, -0.4]], 0.022, M.red));
  // ghế + vô-lăng thấy qua kính
  CB.add(box(1.6, 2.0, 2.05, 2.25, -0.3, 0.3, M.dark));
  CB.add(box(1.55, 1.65, 2.25, 2.75, -0.3, 0.3, M.dark));
  const wheelS = mesh(new THREE.TorusGeometry(0.16, 0.02, 8, 24), M.black, [2.4, 2.45, 0]);
  wheelS.rotation.y = Math.PI / 2;
  wheelS.rotation.x = 0.5;
  CB.add(wheelS);
  anchor('cabin', CB, 1.2, 2.6, 1.0);
  anchor('lightbar', CB, 2.46, 3.1, 0.6);

  // ============================================================ BỆ TÊN LỬA 12 ỐNG (bệ xoay bắt ốc, càng, hộp phóng, railgun đồng trục)
  const pod = part('pod', V(-2.35, 2.5, 0), V(-0.35, 1, 0), 3.3, 0);
  const PD = pod.inner;
  PD.add(cylAt(0.66, 0.1, M.plate, [-2.35, 2.01, 0], 'y', 40));
  PD.add(cylAt(0.6, 0.05, M.dark, [-2.35, 2.085, 0], 'y', 40));
  boltRing(PD, [-2.35, 2.06, 0], [0, 1, 0], 0.62, 20);
  boltRing(PD, [-2.35, 2.11, 0], [0, 1, 0], 0.5, 14);
  const yaw = new THREE.Group();
  yaw.position.set(-2.35, 2.11, 0);
  PD.add(yaw);
  yaw.add(cylAt(0.4, 0.18, M.white, [0, 0.09, 0], 'y', 32));
  const yawRing = mesh(new THREE.TorusGeometry(0.4, 0.02, 8, 40), M.red, [0, 0.18, 0]);
  yawRing.rotation.x = Math.PI / 2; // xoay vòng, không xoay cả bệ (add() trả về nhóm cha)
  yaw.add(yawRing);
  const YB = [];
  for (const zs of [1, -1]) {
    yaw.add(prism([[-0.35, 0.12], [0.35, 0.12], [0.22, 0.74], [-0.22, 0.74]], zs > 0 ? 0.66 : -0.74, zs > 0 ? 0.74 : -0.66, M.grey, 0.015));
    yaw.add(cylAt(0.11, 0.12, M.dark, [0, 0.6, zs * 0.74], 'z'));
    YB.push([0, 0.6, zs * 0.8, 0, 0, zs]);
    for (const [x, y] of [[-0.24, 0.2], [0.24, 0.2], [-0.14, 0.64], [0.14, 0.64]]) YB.push([x, y, zs * 0.745, 0, 0, zs]);
  }
  for (const b of YB) bolt(yaw, b.slice(0, 3), b.slice(3));
  const pitch = new THREE.Group();
  pitch.position.set(0, 0.6, 0);
  yaw.add(pitch);
  // hộp phóng: tấm trên / dưới / hai bên / sau, mặt trước để hở thấy 12 miệng ống đỏ
  const PL = 0.85;
  const PH = 0.42;
  const PW = 0.62;
  pitch.add(box(-PL, PL, PH - 0.05, PH, -PW, PW, M.white));
  pitch.add(box(-PL, PL, -PH, -PH + 0.05, -PW, PW, M.white));
  for (const zs of [1, -1]) {
    pitch.add(box(-PL, PL, -PH, PH, zs > 0 ? PW - 0.05 : -PW, zs > 0 ? PW : -PW + 0.05, M.white));
    pitch.add(box(-PL + 0.1, PL - 0.1, -0.05, 0.05, zs > 0 ? PW : -PW - 0.012, zs > 0 ? PW + 0.012 : -PW, M.red));
    boltRow(pitch, [-PL + 0.06, PH - 0.06, zs * PW], [PL - 0.06, PH - 0.06, zs * PW], [0, 0, zs], 0.17);
    boltRow(pitch, [-PL + 0.06, -PH + 0.06, zs * PW], [PL - 0.06, -PH + 0.06, zs * PW], [0, 0, zs], 0.17);
  }
  pitch.add(box(-PL - 0.04, -PL, -PH, PH, -PW, PW, M.grey));
  boltRow(pitch, [-0.8, PH, PW - 0.06], [0.8, PH, PW - 0.06], [0, 1, 0], 0.2);
  boltRow(pitch, [-0.8, PH, -PW + 0.06], [0.8, PH, -PW + 0.06], [0, 1, 0], 0.2);
  const TUBES = [];
  for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) TUBES.push([0.23 * (1 - r) + 0.0, -0.405 + c * 0.27]);
  for (const [y, z] of TUBES) {
    pitch.add(cylAt(0.105, PL * 2 - 0.02, M.dark, [0.01, y, z], 'x', 20));
    const lip = mesh(new THREE.TorusGeometry(0.1, 0.02, 8, 24), M.red, [PL + 0.005, y, z]);
    lip.rotation.y = Math.PI / 2;
    pitch.add(lip);
    const mouth = cylAt(0.085, 0.01, M.red, [PL - 0.06, y, z], 'x', 20);
    pitch.add(mouth);
  }
  // nẹp trước giữa các ống + ốc nẹp
  for (const y of [0.115, -0.115]) pitch.add(box(PL - 0.02, PL + 0.01, y - 0.012, y + 0.012, -PW + 0.05, PW - 0.05, M.plate));
  for (const y of [0.115, -0.115]) boltRow(pitch, [PL + 0.012, y, -0.5], [PL + 0.012, y, 0.5], [1, 0, 0], 0.27);
  // railgun đồng trục bên phải: nòng đôi ray + cuộn tụ điện
  const rg = new THREE.Group();
  rg.position.set(0, 0.05, PW + 0.26);
  for (const dy of [-0.045, 0.045]) rg.add(box(-0.6, 1.35, dy - 0.018, dy + 0.018, -0.03, 0.03, M.steel));
  rg.add(box(-0.7, 0.1, -0.1, 0.1, -0.1, 0.1, M.dark));
  for (let i = 0; i < 5; i++) rg.add(cylAt(0.11, 0.04, M.red, [-0.6 + i * 0.16, 0, 0], 'x', 20));
  rg.add(box(1.3, 1.38, -0.08, 0.08, -0.06, 0.06, M.dark));
  for (const x of [-0.55, -0.05]) bolt(rg, [x, 0.1, 0], [0, 1, 0]);
  pitch.add(rg);
  pitch.add(box(-0.4, 0.2, -0.06, 0.06, PW, PW + 0.2, M.dark));
  // cáp cấp điện bệ phóng
  PD.add(cable([[-1.6, 2.06, -0.4], [-1.9, 2.12, -0.45], [-2.1, 2.2, -0.42]], 0.022, M.red));
  // tên lửa: 12 thân trắng, mũi đỏ, đuôi lửa; ngồi sẵn trong ống
  const RK_BODY = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.07, 0.07, 0.9, 14).rotateZ(-Math.PI / 2), M.white, 12);
  const RK_NOSE = new THREE.InstancedMesh(new THREE.ConeGeometry(0.07, 0.2, 14).rotateZ(-Math.PI / 2).translate(0.55, 0, 0), M.red, 12);
  const RK_FIN = new THREE.InstancedMesh(new THREE.BoxGeometry(0.16, 0.2, 0.012).translate(-0.38, 0, 0), M.red, 12);
  const RK_FLAME = new THREE.InstancedMesh(new THREE.ConeGeometry(0.06, 0.7, 12).rotateZ(Math.PI / 2).translate(-0.8, 0, 0), M.flame, 12);
  for (const im of [RK_BODY, RK_NOSE, RK_FIN, RK_FLAME]) {
    im.castShadow = im !== RK_FLAME;
    im.frustumCulled = false;
    pitch.add(im);
  }
  anchor('pod', pitch, PL, PH, 0);

  // ============================================================ BÁNH (6) + GIẢM XÓC (6)
  // bánh dựng hướng ra ngoài theo +z cục bộ; bánh bên trái quay nhóm 180° quanh y
  const tireProf = [[0.46, -0.3], [0.6, -0.312], [0.67, -0.3], [0.7, -0.26], [0.705, 0], [0.7, 0.26], [0.67, 0.3], [0.6, 0.312], [0.46, 0.3]].map(([r, y]) => new THREE.Vector2(r, y));
  const TIRE = new THREE.LatheGeometry(tireProf, 56).rotateX(Math.PI / 2);
  const LUGG = new THREE.CylinderGeometry(0.064, 0.064, 0.05, 6);
  const SIDELUG = new THREE.BoxGeometry(0.05, 0.1, 0.03);
  const RIM = new THREE.LatheGeometry([[0.44, -0.28], [0.46, -0.27], [0.46, 0.25], [0.44, 0.27]].map(([r, y]) => new THREE.Vector2(r, y)), 48).rotateX(Math.PI / 2);
  const DISC = new THREE.LatheGeometry([[0.0, 0.285], [0.13, 0.285], [0.16, 0.26], [0.36, 0.25], [0.41, 0.27], [0.455, 0.27], [0.455, 0.2]].map(([r, y]) => new THREE.Vector2(r, y)), 48).rotateX(Math.PI / 2);
  const emblem = canvasTex(256, 256, (g, w) => {
    g.fillStyle = '#d22b24';
    g.beginPath();
    for (let i = 0; i < 6; i++) g.lineTo(w / 2 + Math.cos((i / 6) * Math.PI * 2) * 120, w / 2 + Math.sin((i / 6) * Math.PI * 2) * 120);
    g.fill();
    g.strokeStyle = '#f3f2ee';
    g.lineWidth = 10;
    g.beginPath();
    g.arc(w / 2, w / 2, 78, 0, Math.PI * 2);
    g.stroke();
    g.fillStyle = '#f3f2ee';
    g.font = '900 70px "Arial Black", Arial, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('XR', w / 2, w / 2 + 4);
  });
  const emblemMat = decalMat(emblem);
  const wheels = [];
  WHEELS.forEach((w, i) => {
    const zs = Math.sign(w.z);
    const wp = part(`w${i}`, V(w.x, R0, w.z), V(w.x * 0.06, 0.05, zs), 3.2, 0.3 + (i % 3) * 0.04, [0, 0, 0]);
    const outer = new THREE.Group();
    outer.position.set(w.x, R0, w.z);
    if (zs < 0) outer.rotation.y = Math.PI;
    wp.inner.add(outer);
    const travel = new THREE.Group();
    outer.add(travel);
    const spin = new THREE.Group();
    travel.add(spin);
    spin.add(mesh(TIRE, M.rubber));
    // gai lục giác: 3 hàng so le, 28 gai mỗi hàng, cộng gai vai hai bên hông
    const lugs = new THREE.InstancedMesh(LUGG, M.rubber, 84);
    const side = new THREE.InstancedMesh(SIDELUG, M.rubber, 56);
    const m4 = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const one = V(1, 1, 1);
    let n = 0;
    for (let r = 0; r < 3; r++) {
      for (let k = 0; k < 28; k++) {
        const a = ((k + (r % 2) * 0.5) / 28) * Math.PI * 2;
        const dir = V(Math.cos(a), Math.sin(a), 0);
        q.setFromUnitVectors(UP, dir);
        m4.compose(V(Math.cos(a) * 0.722, Math.sin(a) * 0.722, (r - 1) * 0.185), q, one);
        lugs.setMatrixAt(n++, m4);
      }
    }
    n = 0;
    for (const sz of [1, -1]) {
      for (let k = 0; k < 28; k++) {
        const a = ((k + 0.25) / 28) * Math.PI * 2;
        q.setFromAxisAngle(V(0, 0, 1), a - Math.PI / 2);
        m4.compose(V(Math.cos(a) * 0.645, Math.sin(a) * 0.645, sz * 0.312), q, one);
        side.setMatrixAt(n++, m4);
      }
    }
    lugs.castShadow = side.castShadow = true;
    spin.add(lugs, side);
    spin.add(mesh(RIM, M.steel));
    spin.add(mesh(DISC, M.white));
    // hốc trên đĩa (6), vòng ốc khoá vành (20), đai ốc bánh (10), logo đỏ giữa, nắp trục
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      const pocket = mesh(new THREE.BoxGeometry(0.13, 0.07, 0.01), M.dark, [Math.cos(a) * 0.3, Math.sin(a) * 0.3, 0.258], false);
      pocket.rotation.z = a + Math.PI / 2;
      spin.add(pocket);
    }
    boltRing(spin, [0, 0, 0.272], [0, 0, 1], 0.43, 20, 'hex', M.boltW);
    boltRing(spin, [0, 0, 0.286], [0, 0, 1], 0.195, 10, 'lug', M.bolt);
    const em = mesh(new THREE.CircleGeometry(0.12, 32), emblemMat, [0, 0, 0.3], false);
    spin.add(em);
    spin.add(mesh(new THREE.TorusGeometry(0.13, 0.012, 8, 32), M.steel, [0, 0, 0.29], false));
    // mờ chuyển động trên mặt gai khi chạy nhanh
    const blur = mesh(new THREE.RingGeometry(0.6, 0.76, 48), M.blur, [0, 0, 0.32], false);
    travel.add(blur);
    // mô-tơ trong moay-ơ + kẹp phanh đỏ (không quay)
    travel.add(cylAt(0.3, 0.26, M.dark, [0, 0, -0.14], 'z', 32));
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * Math.PI * 2;
      travel.add(box(Math.cos(a) * 0.3 - 0.015, Math.cos(a) * 0.3 + 0.015, Math.sin(a) * 0.3 - 0.015, Math.sin(a) * 0.3 + 0.015, -0.26, -0.02, M.plate));
    }
    const cal = box(-0.08, 0.08, 0.28, 0.4, -0.26, -0.12, M.red);
    travel.add(cal);
    bolt(travel, [-0.05, 0.4, -0.19], [0, 1, 0]);
    bolt(travel, [0.05, 0.4, -0.19], [0, 1, 0]);
    if (i === 0) anchor('wheel', spin, 0, 0, 0.3);
    wheels.push({wp, travel, spin, blur, zs});
  });

  // giảm xóc: càng A trên + dưới, khớp quay, cụm coil-over đỏ. Mọi thanh nối đặt lại theo hành trình bánh mỗi khung.
  const UNIT = new THREE.CylinderGeometry(1, 1, 1, 14);
  const SPRING = helixGeo(0.085, 0.017, 7);
  const link = (m, a, b) => {
    const d = V(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const L = d.length();
    m.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
    m.quaternion.setFromUnitVectors(UP, d.normalize());
    m.scale.y = L;
  };
  const rod = (r, mat) => {
    const m = new THREE.Mesh(UNIT, mat);
    m.scale.set(r, 1, r);
    m.castShadow = true;
    return m;
  };
  const susp = WHEELS.map((w, i) => {
    const zs = Math.sign(w.z);
    const sp = part(`s${i}`, V(w.x, 1.0, zs * 1.0), V(0, 0.08, zs), 2.0, 0.36 + (i % 3) * 0.04);
    const G = sp.inner;
    const o = {
      armL: [rod(0.032, M.dark), rod(0.032, M.dark)],
      armU: [rod(0.026, M.dark), rod(0.026, M.dark)],
      knuckle: rod(0.05, M.plate),
      stub: rod(0.06, M.steel),
      body: rod(0.055, M.dark),
      shaft: rod(0.024, M.chrome),
      spring: new THREE.Mesh(SPRING, M.red),
      capT: rod(0.075, M.plate),
      capB: rod(0.07, M.plate),
      reservoir: rod(0.035, M.red),
    };
    o.spring.castShadow = true;
    for (const v of Object.values(o)) (Array.isArray(v) ? v : [v]).forEach((m) => G.add(m));
    // chốt bulông xuyên khớp: đầu ốc hai phía mỗi khớp quay
    for (const dx of [-0.3, 0.3]) {
      bolt(G, [w.x + dx, 0.62, zs * 0.73], [0, 0, zs]);
      bolt(G, [w.x + dx * 0.93, 1.14, zs * 1.0], [0, 0, zs]);
    }
    if (i === 1) anchor('susp', G, w.x - 0.18, 1.3, zs * 1.06);
    return {w, zs, o, G};
  });
  const poseSusp = (i, tr) => {
    const {w, zs, o} = susp[i];
    const x = w.x;
    const kz = zs * 1.14;
    const lb = [x, 0.5 + tr, kz];
    const ub = [x, 1.0 + tr, kz];
    link(o.armL[0], [x - 0.3, 0.62, zs * 0.72], lb);
    link(o.armL[1], [x + 0.3, 0.62, zs * 0.72], lb);
    link(o.armU[0], [x - 0.28, 1.14, zs * 1.0], ub);
    link(o.armU[1], [x + 0.28, 1.14, zs * 1.0], ub);
    link(o.knuckle, lb, ub);
    link(o.stub, [x, R0 + tr, kz], [x, R0 + tr, zs * 1.26]);
    // coil-over: mắt dưới trên càng dưới, mắt trên ở giá vách; lò xo co giãn đúng hành trình
    const a = [x + 0.06, 0.56 + tr, zs * 1.06];
    const b = [x - 0.35, 1.7, zs * 1.06];
    const at = (k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
    link(o.capB, at(0), at(0.06));
    link(o.body, at(0.04), at(0.55));
    link(o.shaft, at(0.5), at(0.97));
    link(o.capT, at(0.93), at(1));
    link(o.spring, at(0.12), at(0.9));
    link(o.reservoir, [a[0] + 0.0, a[1] + 0.18, zs * 0.99], [a[0] - 0.08, a[1] + 0.42, zs * 0.99]);
  };

  // ============================================================ KHIÊN (vòm xung) — không tách theo xe
  const dome = new THREE.Group();
  const shellG = new THREE.SphereGeometry(1, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2);
  dome.add(new THREE.Mesh(shellG, M.shield));
  dome.add(new THREE.Mesh(new THREE.IcosahedronGeometry(1.002, 3), M.shieldWire));
  const ripple = new THREE.Mesh(new THREE.RingGeometry(0.97, 1, 96), M.shield.clone());
  ripple.rotation.x = -Math.PI / 2;
  ripple.position.y = 0.01;
  dome.add(ripple);
  dome.visible = false;
  root.add(dome);

  // ============================================================ ỐC BAY khi tách (mảnh vụn không thuộc cụm nào)
  const rnd = ((s) => () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  })(3030);
  const DEB = 180;
  const debS = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.02, 0.02, 0.09, 6), M.bolt, DEB);
  const debN = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.03, 0.03, 0.025, 6), M.steel, DEB);
  const deb = [];
  for (let i = 0; i < DEB; i++) {
    const p0 = V(-3.8 + rnd() * 7.6, 1.0 + rnd() * 1.9, (rnd() - 0.5) * 3.2);
    const d = V(rnd() - 0.5, 0.3 + rnd() * 0.8, p0.z * 0.6 + (rnd() - 0.5) * 0.4).normalize();
    deb.push({p0, d, dist: 1.2 + rnd() * 2.6, delay: 0.1 + rnd() * 0.5, ax: V(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize(), sp: 3 + rnd() * 9});
  }
  debS.frustumCulled = debN.frustumCulled = false;
  root.add(debS, debN);

  flushBolts();

  // ------------------------------------------------------------ đặt dáng theo state
  const eul = new THREE.Euler();
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const tmp = V(0, 0, 0);
  const zero = V(0, 0, 0);
  const one = V(1, 1, 1);
  const FIRE_GAP = 0.13;
  function pose(s) {
    const t = s.t;
    for (const p of parts) {
      const e = s.explode(t - p.delay);
      p.g.position.copy(p.base).add(p.shift).addScaledVector(p.dir, p.dist * e);
      eul.set(p.spin.x * e, p.spin.y * e, p.spin.z * e);
      p.g.quaternion.setFromEuler(eul);
    }
    // bánh: hành trình + quay; mờ gai khi nhanh
    wheels.forEach((w, i) => {
      const tr = Math.max(-0.2, Math.min(0.2, (s.travelMM[i] ?? 0) / 1000));
      w.travel.position.y = tr;
      w.spin.rotation.z = w.zs > 0 ? -s.spinShown : s.spinShown;
      poseSusp(i, tr);
    });
    M.blur.opacity = Math.min(0.55, Math.max(0, (s.kmh - 25) / 140));
    // bệ phóng: xoay sang mạn phải + ngóc lên khi ngắm
    yaw.rotation.y = -0.55 * s.aim;
    pitch.rotation.z = 0.52 * s.aim;
    // tên lửa: mỗi ống phóng cách nhau 0,13 s, tăng tốc dọc trục ống, bay xa rồi biến; nạp lại sau 3,4 s
    TUBES.forEach(([y, z], i) => {
      const tau = t - (s.fireAt + i * FIRE_GAP);
      let dx = 0;
      let show = true;
      let fl = 0;
      if (tau > 0 && tau < 3.4) {
        dx = 6 * tau + 0.5 * 70 * tau * tau;
        fl = 1;
        show = dx < 60;
      }
      const sc = show ? 1 : 0;
      tmp.set(PL - 0.55 + dx, y, z);
      q.identity();
      m4.compose(tmp, q, show ? one : zero);
      RK_BODY.setMatrixAt(i, m4);
      RK_NOSE.setMatrixAt(i, m4);
      RK_FIN.setMatrixAt(i, m4);
      m4.compose(tmp, q, fl && show ? V(1, 1, 1).multiplyScalar(0.8 + 0.4 * Math.sin(t * 70 + i)) : zero);
      RK_FLAME.setMatrixAt(i, m4);
      void sc;
    });
    for (const im of [RK_BODY, RK_NOSE, RK_FIN, RK_FLAME]) im.instanceMatrix.needsUpdate = true;
    // khiên
    const sh = s.shield;
    dome.visible = sh > 0.01;
    if (dome.visible) {
      const R = 6.4 * (0.25 + 0.75 * Math.min(1, sh * 1.15));
      dome.scale.set(R, R * 0.62, R);
      const pulse = 0.5 + 0.5 * Math.sin(t * 9);
      M.shield.opacity = 0.08 * sh + 0.03 * pulse * sh;
      M.shieldWire.opacity = 0.32 * sh;
      const rk = (t * 0.8) % 1;
      ripple.scale.set(0.3 + rk * 0.9, 0.3 + rk * 0.9, 1);
      ripple.material.opacity = (1 - rk) * 0.5 * sh;
    }
    // đèn: mái + hổ phách + phát sáng overdrive
    M.led.emissiveIntensity = 0.3 + 2.4 * s.lights;
    M.amber.emissiveIntensity = 0.5 + 1.2 * s.lights * (0.75 + 0.25 * Math.sin(t * 6));
    M.glow.emissiveIntensity = 3 * s.od;
    M.tail.emissiveIntensity = 0.6 + 1.2 * s.lights;
    // ốc bay
    deb.forEach((d, i) => {
      const e = s.explode(t - d.delay);
      if (e < 0.01) m4.compose(d.p0, q.identity(), zero);
      else {
        tmp.copy(d.p0).addScaledVector(d.d, d.dist * e);
        q.setFromAxisAngle(d.ax, d.sp * e);
        m4.compose(tmp, q, one);
      }
      debS.setMatrixAt(i, m4);
      debN.setMatrixAt(i, m4);
    });
    debS.instanceMatrix.needsUpdate = debN.instanceMatrix.needsUpdate = true;
  }
  return {root, parts, anchors, pose, boltCount, STAND_Y: 0};
}
