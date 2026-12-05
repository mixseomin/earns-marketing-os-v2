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
    under: phys({color: '#5d6166', roughness: 0.55, metalness: 0.4, clearcoat: 0.1}),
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

  // ============================================================ THÂN GÃY MẶT: một biên dạng 8 cạnh dựng theo các trạm dọc x
  // biên dạng nửa phải (yn 0→1 từ đáy lên nóc, zn bề rộng tương đối). Đoạn i nối điểm i → i+1:
  // 0 đáy · 1 vát dưới · 2 vách dưới (lùi vào cho bánh và giảm xóc) · 3 gờ vai (nhô ra) · 4 vách trên · 5 vát nóc (kính) · 6 nóc
  const PROF = [[0, 0], [0, 0.52], [0.089, 0.68], [0.426, 0.76], [0.515, 1.46], [0.713, 1.42], [0.97, 0.7], [1, 0]];
  // trạm: [x, nửa rộng W, đáy yb, nóc yt]; hai đầu thu nhỏ thành mặt bát giác
  const ST = [[-4.12, 0.86, 1.08, 2.62], [-3.9, 0.96, 1.02, 2.86], [-3.55, 1.0, 1.0, 2.98], [-2.9, 1.0, 1.0, 3.02], [2.3, 1.0, 1.0, 3.02], [3.2, 1.0, 1.0, 2.72], [3.85, 0.96, 1.0, 2.45], [4.12, 0.86, 1.04, 2.32]];
  const stAt = (x) => {
    let i = 0;
    while (i < ST.length - 2 && x > ST[i + 1][0]) i++;
    const a = ST[i];
    const b = ST[i + 1];
    const k = Math.min(1, Math.max(0, (x - a[0]) / (b[0] - a[0])));
    return [a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k, a[3] + (b[3] - a[3]) * k];
  };
  const P3 = (x, i, sd, inf = 0) => {
    const [W, yb, yt] = stAt(x);
    const [yn, zn] = PROF[i];
    return [x, yb - inf + yn * (yt - yb + 2 * inf), sd * zn * (W + inf)];
  };
  /** điểm trên mặt đoạn i, phần k từ mép dưới lên mép trên */
  const surf = (x, i, k, sd, inf = 0) => {
    const a = P3(x, i, sd, inf);
    const b = P3(x, i + 1, sd, inf);
    return [x, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
  };
  /** pháp tuyến ngoài của đoạn i (phần thân giữa, không tính độ thu hai đầu) */
  const nrm = (i, sd) => {
    const dy = (PROF[i + 1][0] - PROF[i][0]) * 2.02;
    const dz = (PROF[i + 1][1] - PROF[i][1]) * 1.0;
    const l = Math.hypot(dy, dz);
    return [0, -dz / l, (sd * dy) / l];
  };
  const roofY = (x, z) => {
    const [W, yb, yt] = stAt(x);
    const ye = yb + 0.95 * (yt - yb);
    const ze = 0.72 * W;
    return Math.abs(z) <= ze ? yt - ((yt - ye) * Math.abs(z)) / ze : ye;
  };
  /** tam giác, tự lật cho mặt quay theo hướng n */
  const triPush = (pos, a, b, c, n) => {
    const ux = b[0] - a[0];
    const uy = b[1] - a[1];
    const uz = b[2] - a[2];
    const vx = c[0] - a[0];
    const vy = c[1] - a[1];
    const vz = c[2] - a[2];
    const d = (uy * vz - uz * vy) * n[0] + (uz * vx - ux * vz) * n[1] + (ux * vy - uy * vx) * n[2];
    if (d >= 0) pos.push(...a, ...b, ...c);
    else pos.push(...a, ...c, ...b);
  };
  const geoOf = (pos) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.computeVertexNormals();
    return g;
  };
  const ALL = [0, 1, 2, 3, 4, 5, 6];
  /** vỏ thân từ x0 tới x1, chỉ các đoạn segs, các bên sides; inf = nổi lên khỏi vỏ gốc */
  function loft(x0, x1, segs, sides, mat, inf = 0) {
    const xs = [x0, ...ST.map((s) => s[0]).filter((x) => x > x0 + 1e-6 && x < x1 - 1e-6), x1];
    const pos = [];
    for (let j = 0; j < xs.length - 1; j++) {
      for (const i of segs) {
        for (const sd of sides) {
          const a = P3(xs[j], i, sd, inf);
          const b = P3(xs[j + 1], i, sd, inf);
          const c = P3(xs[j + 1], i + 1, sd, inf);
          const d = P3(xs[j], i + 1, sd, inf);
          const n = nrm(i, sd);
          triPush(pos, a, b, c, n);
          triPush(pos, a, c, d, n);
        }
      }
    }
    return mesh(geoOf(pos), mat);
  }
  /** mặt bát giác bịt đầu tại x (sx = hướng nhìn ra), sc < 1 = tấm lõm nhỏ hơn */
  function cap(x, sx, mat, sc = 1) {
    const [, yb, yt] = stAt(x);
    const yc = (yb + yt) / 2;
    const ring = [];
    for (let i = 0; i < PROF.length; i++) ring.push(P3(x, i, 1));
    for (let i = PROF.length - 2; i > 0; i--) ring.push(P3(x, i, -1));
    const pts = ring.map((p) => [x, yc + (p[1] - yc) * sc, p[2] * sc]);
    const pos = [];
    for (let i = 0; i < pts.length; i++) triPush(pos, [x, yc, 0], pts[i], pts[(i + 1) % pts.length], [sx, 0, 0]);
    return mesh(geoOf(pos), mat);
  }
  const fquad = (a, b, c, d, n, mat) => {
    const pos = [];
    triPush(pos, a, b, c, n);
    triPush(pos, a, c, d, n);
    return mesh(geoOf(pos), mat, [0, 0, 0], false);
  };
  const rowOn = (G, i, k, sd, xa, xb, step, kind = 'rivet', mat = M.bolt, inf = 0) => boltRow(G, surf(xa, i, k, sd, inf), surf(xb, i, k, sd, inf), nrm(i, sd), step, kind, mat);
  const seam = (G, x, segs, sides) => G.add(loft(x - 0.01, x + 0.01, segs, sides, M.dark, 0.005));
  const decalOn = (G, mat, w, h, x, i, k, sd, inf = 0.012) => {
    const p = surf(x, i, k, sd, inf);
    const n = nrm(i, sd);
    const m = mesh(new THREE.PlaneGeometry(w, h), mat, p, false);
    m.lookAt(p[0] + n[0], p[1] + n[1], p[2] + n[2]);
    G.add(m);
    return m;
  };
  /** cửa kính hình thang trên đoạn i: mép dưới xa0..xa1, mép trên xb0..xb1; khung tối + kính + đinh tán viền */
  const win = (G, i, sd, xa0, xa1, xb0, xb1, k0 = 0.14, k1 = 0.86) => {
    const n = nrm(i, sd);
    const e = 0.045;
    G.add(fquad(surf(xa0 - e, i, k0 - 0.06, sd, 0.006), surf(xa1 + e, i, k0 - 0.06, sd, 0.006), surf(xb1 + e, i, k1 + 0.06, sd, 0.006), surf(xb0 - e, i, k1 + 0.06, sd, 0.006), n, M.dark));
    G.add(fquad(surf(xa0, i, k0, sd, 0.012), surf(xa1, i, k0, sd, 0.012), surf(xb1, i, k1, sd, 0.012), surf(xb0, i, k1, sd, 0.012), n, M.glass));
    boltRow(G, surf(xa0 - 0.02, i, k0 - 0.035, sd, 0.008), surf(xa1 + 0.02, i, k0 - 0.035, sd, 0.008), n, 0.13, 'rivet');
    boltRow(G, surf(xb0 - 0.02, i, k1 + 0.035, sd, 0.008), surf(xb1 + 0.02, i, k1 + 0.035, sd, 0.008), n, 0.13, 'rivet');
  };
  /** cửa nóc vuông: khung xám + kính + ốc viền (nhìn từ trên thấy dãy ô tối giữa nóc) */
  const hatch = (G, x0, x1, hw) => {
    const yr = roofY((x0 + x1) / 2, 0);
    G.add(box(x0, x1, yr - 0.05, yr + 0.015, -hw, hw, M.grey));
    G.add(box(x0 + 0.07, x1 - 0.07, yr + 0.015, yr + 0.025, -hw + 0.07, hw - 0.07, M.glass));
    for (const z of [-hw + 0.035, hw - 0.035]) boltRow(G, [x0 + 0.035, yr + 0.015, z], [x1 - 0.035, yr + 0.015, z], [0, 1, 0], 0.12);
    for (const x of [x0 + 0.035, x1 - 0.035]) boltRow(G, [x, yr + 0.015, -hw + 0.15], [x, yr + 0.015, hw - 0.15], [0, 1, 0], 0.12);
  };
  const ant = (G, x, z, h, tilt = 0.08) => {
    const y = roofY(x, z);
    G.add(cylAt(0.045, 0.07, M.dark, [x, y + 0.02, z]));
    const rod = cylAt(0.009, h, M.black, [x - (Math.sin(tilt) * h) / 2, y + 0.05 + h / 2, z], 'y', 8);
    rod.rotation.z = tilt;
    G.add(rod);
    G.add(mesh(new THREE.SphereGeometry(0.02, 10, 8), M.red, [x - Math.sin(tilt) * h, y + 0.05 + h * Math.cos(tilt), z]));
    boltRing(G, [x, y + 0.055, z], [0, 1, 0], 0.032, 4);
  };
  // giảm xóc mỗi trục nghiêng về khe trống giữa hai bánh: trục trước ngả ra sau, trục giữa ngả ra trước, trục sau ngả ra sau
  const CD = [-1, 1, -1];

  // ---------------------------------------------------------------- hình in (decal)
  const N30 = canvasTex(512, 256, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.save();
    g.translate(w / 2, h / 2);
    g.transform(1, 0, -0.16, 1, 0, 0);
    g.font = '900 236px "Arial Black", Arial, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.lineWidth = 12;
    g.strokeStyle = '#1b1c1f';
    g.strokeText('30', 0, 10);
    g.fillStyle = '#d22b24';
    g.fillText('30', 0, 10);
    g.restore();
  });
  const N30mat = decalMat(N30);
  const scriptMat = decalMat(
    canvasTex(1024, 192, (g, w, h) => {
      g.clearRect(0, 0, w, h);
      g.save();
      g.translate(w / 2, h / 2);
      g.transform(1, 0, -0.28, 1, 0, 0);
      g.font = '800 128px "Arial Black", Arial, sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillStyle = '#1b1c1f';
      g.fillText('SCORPION', 0, 6);
      g.fillRect(-430, 70, 860, 8);
      g.restore();
    }),
  );
  const mat23 = decalMat(
    canvasTex(256, 160, (g, w, h) => {
      g.fillStyle = '#d22b24';
      g.fillRect(6, 6, w - 12, h - 12);
      g.strokeStyle = '#1b1c1f';
      g.lineWidth = 8;
      g.strokeRect(6, 6, w - 12, h - 12);
      g.fillStyle = '#f3f2ee';
      g.font = '900 96px "Arial Black", Arial, sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText('2-3', w / 2, h / 2 + 4);
    }),
  );

  // ============================================================ THÂN DƯỚI (khung chịu lực, đứng yên khi tách)
  const hull = part('hull', V(0, 1.3, 0), V(0, -1, 0), 0, 0);
  const H = hull.inner;
  H.add(loft(-3.55, 3.55, [0, 1, 2], [1, -1], M.under)); // thân dưới chìm trong bóng như ảnh gốc: cơ khí + lò xo đỏ nổi lên
  for (const x of [-2.95, -1.76, 0.22, 1.62]) seam(H, x, [1, 2], [1, -1]);
  for (const sd of [1, -1]) {
    rowOn(H, 2, 0.07, sd, -3.5, 3.5, 0.2);
    rowOn(H, 2, 0.93, sd, -3.5, 3.5, 0.2);
    rowOn(H, 1, 0.5, sd, -3.5, 3.5, 0.34, 'hex');
    // gân dọc giữa vách dưới + ốc
    const pm = surf(0, 2, 0.5, sd);
    H.add(box(-3.4, 3.4, pm[1] - 0.03, pm[1] + 0.03, sd * (Math.abs(pm[2]) - 0.01), sd * (Math.abs(pm[2]) + 0.025), M.plate));
    boltRow(H, [-3.35, pm[1], sd * (Math.abs(pm[2]) + 0.026)], [3.35, pm[1], sd * (Math.abs(pm[2]) + 0.026)], [0, 0, sd], 0.34);
    // chữ ký SCORPION ở khe giữa bánh trước và bánh giữa
    decalOn(H, scriptMat, 1.15, 0.22, 0.92, 2, 0.42, sd, 0.03);
    // giá càng dưới (dưới sàn) + giá càng trên (mép vát)
    for (const x of AXLES) {
      for (const dx of [-0.32, 0.32]) {
        H.add(box(x + dx - 0.05, x + dx + 0.05, 0.56, 0.97, sd * 0.42, sd * 0.58, M.dark));
        bolt(H, [x + dx + 0.055, 0.64, sd * 0.5], [1, 0, 0]);
        H.add(box(x + dx * 0.94 - 0.045, x + dx * 0.94 + 0.045, 0.94, 1.08, sd * 0.66, sd * 0.78, M.dark));
        bolt(H, [x + dx * 0.94 + 0.05, 1.0, sd * 0.72], [1, 0, 0]);
      }
    }
  }
  // tấm chắn gầm có gân
  H.add(box(-3.4, 3.4, 0.9, 0.95, -0.44, 0.44, M.plate));
  for (let i = 0; i < 9; i++) H.add(box(-3.3 + i * 0.8, -3.22 + i * 0.8, 0.87, 0.9, -0.42, 0.42, M.plate));
  boltRow(H, [-3.35, 0.9, 0.41], [3.35, 0.9, 0.41], [0, -1, 0], 0.4);
  boltRow(H, [-3.35, 0.9, -0.41], [3.35, 0.9, -0.41], [0, -1, 0], 0.4);

  // ============================================================ CỤM ĐỘNG LỰC (pin + máy phát + biến tần), nằm trong lòng thân
  const power = part('power', V(-1.2, 1.3, 0), V(0, 1, 0), 0.75, 0.5);
  const P = power.inner;
  for (let r = 0; r < 2; r++) {
    const z0 = r ? 0.04 : -0.7;
    for (let k = 0; k < 6; k++) {
      const x0 = -3.65 + k * 0.6;
      P.add(box(x0, x0 + 0.54, 1.0, 1.48, z0, z0 + 0.66, M.cell));
      P.add(box(x0 + 0.06, x0 + 0.48, 1.48, 1.5, z0 + 0.06, z0 + 0.6, M.dark));
      // hai cực đỏ / đen + 4 ốc nắp mỗi mô-đun
      P.add(cylAt(0.03, 0.05, M.red, [x0 + 0.14, 1.525, z0 + 0.33]));
      P.add(cylAt(0.03, 0.05, M.dark, [x0 + 0.4, 1.525, z0 + 0.33]));
      for (const [a, b] of [[0.05, 0.05], [0.49, 0.05], [0.05, 0.61], [0.49, 0.61]]) bolt(P, [x0 + a, 1.48, z0 + b], [0, 1, 0]);
    }
    // thanh cái đồng nối các mô-đun
    P.add(box(-3.55, -0.25, 1.5, 1.53, z0 + 0.31, z0 + 0.35, M.copper));
  }
  // máy phát diesel: thân trụ có cánh tản nhiệt + nắp hai đầu bắt ốc
  P.add(cylAt(0.32, 1.2, M.dark, [0.95, 1.3, 0], 'x', 32));
  for (let i = 0; i < 11; i++) P.add(cylAt(0.345, 0.025, M.plate, [0.42 + i * 0.105, 1.3, 0], 'x', 32));
  for (const x of [0.33, 1.57]) {
    P.add(cylAt(0.3, 0.05, M.steel, [x, 1.3, 0], 'x', 32));
    boltRing(P, [x + (x > 1 ? 0.026 : -0.026), 1.3, 0], [x > 1 ? 1 : -1, 0, 0], 0.24, 10);
  }
  // biến tần + két làm mát phía trước
  P.add(box(1.8, 2.5, 1.0, 1.55, -0.62, 0.62, M.cell));
  for (let i = 0; i < 9; i++) P.add(box(1.85 + i * 0.075, 1.88 + i * 0.075, 1.55, 1.62, -0.55, 0.55, M.plate));
  boltRow(P, [1.82, 1.555, 0.6], [2.48, 1.555, 0.6], [0, 1, 0], 0.16);
  boltRow(P, [1.82, 1.555, -0.6], [2.48, 1.555, -0.6], [0, 1, 0], 0.16);
  P.add(box(2.7, 3.45, 1.0, 1.7, -0.7, 0.7, M.dark));
  for (let i = 0; i < 14; i++) P.add(box(3.46, 3.48, 1.04, 1.66, -0.66 + i * 0.1, -0.64 + i * 0.1, M.steel));
  // cáp cao áp đỏ chạy tới mô-tơ từng bánh
  for (const zs of [1, -1]) {
    P.add(cable([[-0.2, 1.5, zs * 0.42], [0.3, 1.58, zs * 0.52], [1.0, 1.6, zs * 0.58], [1.8, 1.58, zs * 0.66]], 0.028, M.red));
    for (const x of AXLES) P.add(cable([[x * 0.6 - 0.6, 1.06, zs * 0.4], [x, 0.98, zs * 0.75], [x + 0.05, 0.98, zs * 1.12]], 0.022, M.red));
  }
  anchor('power', P, -1.6, 1.5, 0.4);

  // ============================================================ MŨI XE: mặt bát giác, lưới, biển SCORPION, 2×2 đèn hổ phách mỗi bên, cản
  const nose = part('nose', V(3.85, 1.7, 0), V(1, 0.1, 0), 1.7, 0.2);
  const N = nose.inner;
  N.add(loft(3.55, 4.12, ALL, [1, -1], M.white));
  N.add(cap(4.12, 1, M.white));
  N.add(cap(4.124, 1, M.plate, 0.86));
  for (const sd of [1, -1]) {
    rowOn(N, 4, 0.08, sd, 3.6, 4.05, 0.15);
    rowOn(N, 2, 0.1, sd, 3.6, 4.05, 0.15);
    decalOn(N, mat23, 0.24, 0.15, 3.82, 4, 0.45, sd, 0.02);
  }
  // kính chắn gió trên dốc nóc trước
  {
    const n6 = [0.55, 1, 0];
    N.add(fquad(P3(3.6, 6, 1, 0.006), P3(3.95, 6, 1, 0.006), P3(3.95, 6, -1, 0.006), P3(3.6, 6, -1, 0.006), n6, M.dark));
    N.add(fquad(surf(3.63, 6, 0.08, 1, 0.014), surf(3.92, 6, 0.08, 1, 0.014), surf(3.92, 6, 0.08, -1, 0.014), surf(3.63, 6, 0.08, -1, 0.014), n6, M.glass));
    for (const sd of [1, -1]) win(N, 5, sd, 3.62, 3.92, 3.62, 3.92, 0.18, 0.86);
  }
  // khối mặt bát giác nhô 0,3 m khỏi đầu thân (ảnh gốc: mặt mũi là một hộp xám dày, viền tối, ốc quanh viền)
  const FX = 4.43;
  {
    const [, yb, yt] = stAt(4.12);
    const yc = (yb + yt) / 2;
    const ring = [];
    for (let i = 0; i < PROF.length; i++) ring.push(P3(4.12, i, 1));
    for (let i = PROF.length - 2; i > 0; i--) ring.push(P3(4.12, i, -1));
    const R = (x, k) => ring.map((p) => [x, yc + (p[1] - yc) * k, p[2] * k]);
    const frustum = (x0, x1, k0, k1, mat) => {
      const A = R(x0, k0);
      const B = R(x1, k1);
      const pos = [];
      for (let i = 0; i < A.length; i++) {
        const j = (i + 1) % A.length;
        const n = [0.2, (A[i][1] + A[j][1]) / 2 - yc, (A[i][2] + A[j][2]) / 2];
        triPush(pos, A[i], B[i], B[j], n);
        triPush(pos, A[i], B[j], A[j], n);
      }
      return mesh(geoOf(pos), mat);
    };
    N.add(frustum(4.1, FX - 0.03, 0.97, 0.93, M.grey));
    N.add(frustum(FX - 0.03, FX, 0.93, 0.92, M.dark));
    N.add(cap(FX, 1, M.plate, 0.92));
    // ốc quanh viền mặt + đường ghép giữa khối
    R(FX - 0.015, 0.935).forEach((p, i, arr) => {
      const q = arr[(i + 1) % arr.length];
      for (let k = 0; k < 3; k++) {
        const u = (k + 0.5) / 3;
        const y = p[1] + (q[1] - p[1]) * u;
        const z = p[2] + (q[2] - p[2]) * u;
        bolt(N, [FX + 0.002, yc + (y - yc) * 0.95, z * 0.95], [1, 0, 0], 'hex', M.bolt);
      }
    });
    N.add(frustum(4.26, 4.28, 0.955, 0.952, M.dark));
    for (const sd of [1, -1]) for (const y of [1.3, 1.68, 2.05]) bolt(N, [4.19, y, sd * 0.7], [0, 0, sd], 'hex', M.bolt);
  }
  // lưới: tấm đen + lưới thanh dọc / ngang + khung tối bắt ốc
  N.add(box(FX, FX + 0.02, 1.15, 1.66, -0.34, 0.34, M.black));
  for (let i = 0; i < 11; i++) N.add(box(FX + 0.02, FX + 0.035, 1.17, 1.64, -0.32 + i * 0.064 - 0.008, -0.32 + i * 0.064 + 0.008, M.plate));
  for (let i = 0; i < 7; i++) N.add(box(FX + 0.02, FX + 0.035, 1.2 + i * 0.072 - 0.008, 1.2 + i * 0.072 + 0.008, -0.32, 0.32, M.plate));
  for (const [y0, y1, z0, z1] of [[1.11, 1.15, -0.38, 0.38], [1.66, 1.7, -0.38, 0.38], [1.11, 1.7, -0.38, -0.34], [1.11, 1.7, 0.34, 0.38]]) N.add(box(FX, FX + 0.05, y0, y1, z0, z1, M.dark));
  boltRow(N, [FX + 0.05, 1.13, -0.34], [FX + 0.05, 1.13, 0.34], [1, 0, 0], 0.085);
  boltRow(N, [FX + 0.05, 1.68, -0.34], [FX + 0.05, 1.68, 0.34], [1, 0, 0], 0.085);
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
  N.add(box(FX, FX + 0.03, 1.79, 1.97, -0.42, 0.42, M.dark));
  const plate = mesh(new THREE.PlaneGeometry(0.78, 0.13), decalMat(scorp), [FX + 0.033, 1.88, 0], false);
  plate.rotation.y = Math.PI / 2;
  N.add(plate);
  for (const z of [-0.4, 0.4]) for (const y of [1.81, 1.95]) bolt(N, [FX + 0.03, y, z], [1, 0, 0], 'hex', M.boltW);
  // 2×2 đèn hổ phách mỗi bên lưới, vỏ đen 2 ốc
  for (const sd of [1, -1]) {
    for (const z of [0.47, 0.63]) {
      for (const y of [1.3, 1.48]) {
        N.add(box(FX, FX + 0.045, y - 0.078, y + 0.078, sd * z - 0.075, sd * z + 0.075, M.black));
        N.add(box(FX + 0.04, FX + 0.06, y - 0.058, y + 0.058, sd * z - 0.056, sd * z + 0.056, M.amber));
        bolt(N, [FX + 0.045, y + 0.065, sd * z - 0.062], [1, 0, 0]);
        bolt(N, [FX + 0.045, y - 0.065, sd * z + 0.062], [1, 0, 0]);
      }
    }
    // dải LED trên mặt
    N.add(box(FX, FX + 0.03, 2.06, 2.12, sd * 0.18, sd * 0.56, M.black));
    for (let i = 0; i < 4; i++) N.add(box(FX + 0.02, FX + 0.04, 2.07, 2.11, sd * (0.2 + i * 0.09), sd * (0.26 + i * 0.09), M.led));
    // tấm chắn chéo hai góc mặt
    N.add(box(FX, FX + 0.025, 1.7, 1.76, sd * 0.36, sd * 0.68, M.dark));
  }
  // cản trước + móc kéo đỏ + tời
  N.add(prism([[4.1, 0.96], [4.72, 1.0], [4.72, 1.24], [4.1, 1.3]], -1.0, 1.0, M.plate, 0.03));
  boltRow(N, [4.721, 1.07, -0.9], [4.721, 1.07, 0.9], [1, 0, 0], 0.15);
  boltRow(N, [4.721, 1.17, -0.9], [4.721, 1.17, 0.9], [1, 0, 0], 0.15);
  for (const sd of [1, -1]) {
    const hook = mesh(new THREE.TorusGeometry(0.08, 0.026, 10, 24, Math.PI * 1.2), M.red, [4.78, 1.1, sd * 0.72]);
    hook.rotation.set(0, Math.PI / 2, -Math.PI * 0.6);
    N.add(hook);
    N.add(box(4.7, 4.76, 1.04, 1.18, sd * 0.72 - 0.06, sd * 0.72 + 0.06, M.dark));
    bolt(N, [4.762, 1.07, sd * 0.68], [1, 0, 0]);
    bolt(N, [4.762, 1.15, sd * 0.76], [1, 0, 0]);
  }
  N.add(cylAt(0.07, 0.5, M.dark, [4.6, 1.1, 0], 'z'));
  N.add(cylAt(0.075, 0.36, M.steel, [4.6, 1.1, 0], 'z'));
  anchor('grille', N, FX + 0.04, 1.42, 0.2);

  // ============================================================ ĐUÔI XE: mặt bát giác, biển XR-30, đèn hậu, móc kéo, ống xả
  const rear = part('rear', V(-3.85, 1.7, 0), V(-1, 0.05, 0), 1.3, 0.25);
  const RR = rear.inner;
  RR.add(loft(-4.12, -3.55, ALL, [1, -1], M.white));
  RR.add(cap(-4.12, -1, M.white));
  RR.add(cap(-4.124, -1, M.plate, 0.86));
  const BX = -4.13;
  for (const sd of [1, -1]) {
    rowOn(RR, 4, 0.08, sd, -4.05, -3.6, 0.15);
    // đèn hậu đỏ: vỏ đen + hai khối đèn, 4 ốc
    RR.add(box(BX - 0.04, BX, 1.82, 1.98, sd * 0.4, sd * 0.74, M.black));
    for (const [z0, z1] of [[0.43, 0.55], [0.59, 0.71]]) RR.add(box(BX - 0.055, BX - 0.035, 1.85, 1.95, sd * z0, sd * z1, M.tail));
    boltRing(RR, [BX - 0.04, 1.9, sd * 0.57], [-1, 0, 0], 0.15, 4, 'hex', M.bolt, Math.PI / 4);
    RR.add(box(BX - 0.03, BX, 1.5, 1.6, sd * 0.5, sd * 0.62, M.tail));
    // ống xả máy phát (đỏ rực khi overdrive)
    RR.add(cylAt(0.06, 0.32, M.dark, [-3.95, 2.92, sd * 0.42]));
    RR.add(cylAt(0.045, 0.02, M.glow, [-3.95, 3.09, sd * 0.42]));
  }
  // khoang kỹ thuật tối giữa đuôi + lá tản nhiệt
  RR.add(box(BX - 0.02, BX, 1.66, 2.2, -0.34, 0.34, M.dark));
  for (let i = 0; i < 7; i++) RR.add(box(BX - 0.04, BX - 0.02, 1.7 + i * 0.07, 1.73 + i * 0.07, -0.3, 0.3, M.plate));
  const xrPlate = mesh(
    new THREE.PlaneGeometry(0.56, 0.15),
    decalMat(
      canvasTex(512, 136, (g, w, h) => {
        g.fillStyle = '#f3f2ee';
        g.fillRect(0, 0, w, h);
        g.strokeStyle = '#1b1c1f';
        g.lineWidth = 10;
        g.strokeRect(6, 6, w - 12, h - 12);
        g.fillStyle = '#1b1c1f';
        g.font = '900 92px "Arial Black", Arial, sans-serif';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText('XR-30', w / 2, h / 2 + 4);
      }),
    ),
    [BX - 0.032, 1.42, 0],
    false,
  );
  xrPlate.rotation.y = -Math.PI / 2;
  RR.add(box(BX - 0.03, BX, 1.33, 1.51, -0.32, 0.32, M.dark));
  RR.add(xrPlate);
  for (const z of [-0.3, 0.3]) bolt(RR, [BX - 0.03, 1.42, z], [-1, 0, 0], 'hex', M.boltW);
  boltRow(RR, [BX, 1.2, -0.62], [BX, 1.2, 0.62], [-1, 0, 0], 0.2);
  boltRow(RR, [BX, 2.3, -0.5], [BX, 2.3, 0.5], [-1, 0, 0], 0.2);
  // cản sau + móc kéo
  RR.add(prism([[-4.38, 1.0], [-4.1, 1.0], [-4.1, 1.26], [-4.38, 1.2]], -0.95, 0.95, M.plate, 0.03));
  RR.add(box(-4.48, -4.36, 1.04, 1.16, -0.14, 0.14, M.dark));
  RR.add(mesh(new THREE.TorusGeometry(0.07, 0.022, 8, 20), M.red, [-4.53, 1.1, 0]));
  boltRow(RR, [-4.381, 1.1, -0.85], [-4.381, 1.1, 0.85], [-1, 0, 0], 0.28);

  // ============================================================ NÓC SAU (deck): vát nóc + nóc phía sau cabin, cửa kính, ăng-ten
  const deck = part('deck', V(-1.7, 2.8, 0), V(0, 1, 0), 1.7, 0.15);
  const DK = deck.inner;
  DK.add(loft(-3.55, 0.2, [5, 6], [1, -1], M.white));
  for (const x of [-1.5, -3.0]) seam(DK, x, [5, 6], [1, -1]);
  for (const sd of [1, -1]) {
    win(DK, 5, sd, -1.3, -0.05, -1.15, -0.2);
    win(DK, 5, sd, -2.85, -1.7, -2.7, -1.85);
    rowOn(DK, 5, 0.03, sd, -3.5, 0.15, 0.17);
    rowOn(DK, 6, 0.05, sd, -3.5, 0.15, 0.17);
  }
  hatch(DK, -1.25, -0.65, 0.3);
  // "30" sau nóc (nhìn từ trên)
  const t30 = mesh(new THREE.PlaneGeometry(0.62, 0.34), N30mat, [-3.22, roofY(-3.22, 0) + 0.006, 0], false);
  t30.up.set(1, 0, 0);
  t30.lookAt(-3.22, 5, 0);
  DK.add(t30);
  ant(DK, -3.35, 0.55, 1.45);
  ant(DK, -3.12, 0.66, 1.1);
  ant(DK, -3.45, -0.48, 0.95);
  ant(DK, -1.6, 0.62, 0.75);

  // ============================================================ GIÁP HAI BÊN: gờ vai + vách trên, số 30 đỏ, cáp đỏ, hộp nối cáp
  for (const sd of [1, -1]) {
    const arm = part(sd > 0 ? 'armorR' : 'armorL', V(0, 2.15, sd * 1.0), V(0, 0.12, sd), 1.8, 0.1);
    const A = arm.inner;
    A.add(loft(-3.55, 3.55, [3, 4], [sd], M.white));
    // ảnh gốc: vách trên chia ô tấm dày, mỗi đường ghép một hàng ốc dọc; chừa ô số 30
    const SEAMS = [3.05, 2.65, 2.1, 1.55, 1.0, 0.45, -0.2, -1.85, -2.2, -2.6];
    for (const x of SEAMS) {
      seam(A, x, [3, 4], [sd]);
      boltRow(A, surf(x + 0.045, 4, 0.08, sd, 0.006), surf(x + 0.045, 4, 0.92, sd, 0.006), nrm(4, sd), 0.11, 'rivet', M.bolt);
    }
    // đường ghép ngang giữa vách trên (đoạn thân thẳng) + ô tấm nổi nhẹ xen kẽ
    A.add(fquad(surf(-2.85, 4, 0.49, sd, 0.006), surf(2.25, 4, 0.49, sd, 0.006), surf(2.25, 4, 0.51, sd, 0.006), surf(-2.85, 4, 0.51, sd, 0.006), nrm(4, sd), M.dark));
    for (const [x0, x1] of [[1.6, 2.05], [0.5, 0.95]]) {
      const n4 = nrm(4, sd);
      A.add(fquad(surf(x0, 4, 0.56, sd, 0.012), surf(x1, 4, 0.56, sd, 0.012), surf(x1, 4, 0.9, sd, 0.012), surf(x0, 4, 0.9, sd, 0.012), n4, M.grey));
      rowOn(A, 4, 0.58, sd, x0 + 0.04, x1 - 0.04, 0.1, 'hex', M.bolt, 0.012);
      rowOn(A, 4, 0.88, sd, x0 + 0.04, x1 - 0.04, 0.1, 'hex', M.bolt, 0.012);
    }
    // mô-đun giáp xám nổi hai đầu, ốc viền
    for (const [x0, x1] of [[2.75, 3.45], [-3.45, -2.95]]) {
      A.add(loft(x0, x1, [4], [sd], M.grey, 0.016));
      rowOn(A, 4, 0.12, sd, x0 + 0.05, x1 - 0.05, 0.13, 'hex', M.bolt, 0.016);
      rowOn(A, 4, 0.88, sd, x0 + 0.05, x1 - 0.05, 0.13, 'hex', M.bolt, 0.016);
    }
    rowOn(A, 4, 0.04, sd, -3.5, 3.5, 0.18);
    rowOn(A, 4, 0.96, sd, -3.5, 3.5, 0.18);
    rowOn(A, 3, 0.5, sd, -3.5, 3.5, 0.3, 'hex');
    // số 30 đỏ cỡ lớn
    decalOn(A, N30mat, 1.3, 0.62, -1.05, 4, 0.5, sd, 0.016);
    // cáp đỏ võng theo vách trên, có kẹp, chạy về hộp nối phía sau
    for (const [off, r] of [[0, 0.022], [0.07, 0.016]]) {
      const pts = [[3.45, 0.3], [2.6, 0.6], [1.6, 0.28], [0.45, 0.66], [-0.3, 0.3], [-1.9, 0.68], [-2.62, 0.45]].map(([x, k]) => surf(x, 4, k + off, sd, 0.045));
      A.add(cable(pts, r, M.red));
    }
    for (const [x, k] of [[2.6, 0.62], [0.45, 0.68], [-1.9, 0.7]]) {
      const p = surf(x, 4, k, sd, 0.03);
      A.add(box(x - 0.05, x + 0.05, p[1] - 0.05, p[1] + 0.07, p[2] - 0.03, p[2] + 0.03, M.dark));
      bolt(A, [x, p[1] + 0.06, p[2] + sd * 0.03], [0, 0, sd]);
    }
    {
      const p = surf(-2.78, 4, 0.5, sd, 0.05);
      A.add(box(-2.98, -2.58, p[1] - 0.17, p[1] + 0.17, p[2] - 0.05, p[2] + 0.05, M.dark));
      for (let j = 0; j < 4; j++) A.add(cylAt(0.032, 0.06, M.red, [-2.62 + 0.001, p[1] - 0.11 + j * 0.075, p[2]], 'x', 12));
      boltRing(A, [-2.78, p[1], p[2] + sd * 0.05], [0, 0, sd], 0.2, 6);
    }
    // giá trên của giảm xóc dưới gờ vai
    AXLES.forEach((x, j) => {
      const xt = x + CD[j] * 0.75;
      A.add(box(xt - 0.08, xt + 0.08, 1.88, 2.02, sd * 0.88, sd * 1.06, M.dark));
      bolt(A, [xt + 0.085, 1.78, sd * 0.99], [1, 0, 0]);
      bolt(A, [xt - 0.085, 1.78, sd * 0.99], [-1, 0, 0]);
    });
    if (sd > 0) anchor('armor', A, -1.05, 2.2, 1.1);
  }

  // ============================================================ CABIN: vát nóc + nóc trước, dãy cửa kính, giàn đèn hổ phách, ăng-ten
  const cabin = part('cabin', V(1.9, 2.8, 0), V(0.05, 1, 0), 2.7, 0.05);
  const CB = cabin.inner;
  CB.add(loft(0.2, 3.55, [5, 6], [1, -1], M.white));
  seam(CB, 1.98, [5, 6], [1, -1]);
  for (const sd of [1, -1]) {
    win(CB, 5, sd, 2.15, 3.38, 2.3, 3.2);
    win(CB, 5, sd, 0.4, 1.85, 0.55, 1.7);
    rowOn(CB, 5, 0.03, sd, 0.25, 3.5, 0.17);
    rowOn(CB, 6, 0.05, sd, 0.25, 3.5, 0.17);
    // ống phóng lựu EMP: cụm 3 ống trên vai nóc
    const emp = new THREE.Group();
    emp.position.set(0.32, roofY(0.32, 0.62) + 0.03, sd * 0.62);
    emp.rotation.set(sd * 0.45, 0, 0.55);
    for (let i = 0; i < 3; i++) {
      emp.add(cylAt(0.05, 0.3, M.dark, [0, 0.15, (i - 1) * 0.11], 'y', 16));
      const capR = mesh(new THREE.TorusGeometry(0.045, 0.011, 8, 18), M.red, [0, 0.305, (i - 1) * 0.11]);
      capR.rotation.x = Math.PI / 2;
      emp.add(capR);
    }
    emp.add(mesh(new THREE.BoxGeometry(0.18, 0.05, 0.42), M.plate, [0, 0, 0]));
    CB.add(emp);
  }
  hatch(CB, 1.0, 1.6, 0.3);
  // giàn đèn bậc thang (ảnh gốc): hàng đèn nhỏ sát mép kính trước, rồi hai giá cao dần về sau, mỗi giá 5 đèn vuông to
  const lamp = (G, x, y, z, s) => {
    G.add(box(x - s * 0.55, x + s * 0.45, y - s / 2, y + s / 2, z - s / 2, z + s / 2, M.black));
    G.add(box(x + s * 0.44, x + s * 0.5, y - s * 0.38, y + s * 0.38, z - s * 0.38, z + s * 0.38, M.amber));
    G.add(box(x + s * 0.5, x + s * 0.53, y - s * 0.42, y + s * 0.42, z - s * 0.42, z - s * 0.36, M.dark));
    bolt(G, [x - s * 0.05, y + s / 2, z], [0, 1, 0]);
  };
  {
    const x = 2.62;
    const y0 = roofY(x, 0);
    CB.add(box(x - 0.12, x + 0.06, y0 - 0.02, y0 + 0.04, -0.66, 0.66, M.dark));
    for (let c = 0; c < 8; c++) lamp(CB, x, y0 + 0.1, -0.56 + c * 0.16, 0.12);
    boltRow(CB, [x - 0.1, y0 + 0.04, -0.62], [x - 0.1, y0 + 0.04, 0.62], [0, 1, 0], 0.16);
  }
  const rack = (x, h, n, sz, wz) => {
    const y0 = roofY(x, 0);
    const yb = y0 + h;
    for (const sd of [1, -1]) {
      // chân giá: tấm nghiêng + ốc chân
      CB.add(box(x - 0.08, x + 0.04, y0, yb, sd * wz - 0.035, sd * wz + 0.035, M.dark));
      CB.add(box(x - 0.14, x + 0.1, y0, y0 + 0.03, sd * wz - 0.07, sd * wz + 0.07, M.plate));
      bolt(CB, [x - 0.1, y0 + 0.03, sd * wz], [0, 1, 0]);
      bolt(CB, [x + 0.06, y0 + 0.03, sd * wz], [0, 1, 0]);
    }
    CB.add(box(x - 0.1, x + 0.06, yb, yb + 0.05, -wz - 0.06, wz + 0.06, M.black));
    for (let c = 0; c < n; c++) lamp(CB, x, yb + 0.05 + sz / 2, -((n - 1) / 2) * (sz + 0.05) + c * (sz + 0.05), sz);
    boltRow(CB, [x - 0.08, yb + 0.05, -wz], [x - 0.08, yb + 0.05, wz], [0, 1, 0], 0.14);
  };
  rack(2.2, 0.08, 5, 0.16, 0.5);
  rack(1.7, 0.2, 5, 0.18, 0.55);
  CB.add(box(2.56, 2.59, roofY(2.58, 0) + 0.02, roofY(2.58, 0) + 0.05, -0.5, 0.5, M.led));
  ant(CB, 2.0, 0.62, 1.35, 0.05);
  ant(CB, 1.9, -0.62, 1.1, 0.05);
  ant(CB, 0.55, -0.6, 0.8);
  // cáp đỏ: giàn đèn → nóc → ăng-ten; nóc → bệ phóng
  CB.add(cable([[2.2, 3.05, 0.32], [1.8, 3.04, 0.42], [1.5, 3.04, 0.55]], 0.016, M.red));
  CB.add(cable([[0.85, 3.04, -0.3], [0.5, 3.04, -0.36], [0.22, 3.04, -0.38]], 0.02, M.red));
  anchor('cabin', CB, 1.15, 2.66, 0.95);
  anchor('lightbar', CB, 1.75, 3.4, 0.45);

  // ============================================================ BỆ TÊN LỬA: trống xoay 9 ống trên nóc sau (bệ xoay, càng chữ U, trống, mặt bát giác)
  const YB0 = 3.0;
  const pod = part('pod', V(-2.1, 3.4, 0), V(-0.35, 1, 0), 3.3, 0);
  const PD = pod.inner;
  PD.add(cylAt(0.62, 0.08, M.plate, [-2.1, YB0 + 0.02, 0], 'y', 40));
  PD.add(cylAt(0.56, 0.05, M.dark, [-2.1, YB0 + 0.085, 0], 'y', 40));
  boltRing(PD, [-2.1, YB0 + 0.06, 0], [0, 1, 0], 0.59, 20);
  boltRing(PD, [-2.1, YB0 + 0.11, 0], [0, 1, 0], 0.47, 14);
  const yaw = new THREE.Group();
  yaw.position.set(-2.1, YB0 + 0.11, 0);
  PD.add(yaw);
  yaw.add(cylAt(0.44, 0.12, M.white, [0, 0.06, 0], 'y', 32));
  const yawRing = mesh(new THREE.TorusGeometry(0.44, 0.02, 8, 40), M.red, [0, 0.12, 0]);
  yawRing.rotation.x = Math.PI / 2; // xoay vòng, không xoay cả bệ (add() trả về nhóm cha)
  yaw.add(yawRing);
  const PW = 0.54;
  const YB = [];
  for (const zs of [1, -1]) {
    yaw.add(prism([[-0.5, 0.1], [0.5, 0.1], [0.26, 0.58], [-0.26, 0.58]], zs > 0 ? PW + 0.02 : -(PW + 0.1), zs > 0 ? PW + 0.1 : -(PW + 0.02), M.grey, 0.015));
    yaw.add(cylAt(0.12, 0.12, M.dark, [0, 0.5, zs * (PW + 0.1)], 'z'));
    YB.push([0, 0.5, zs * (PW + 0.16), 0, 0, zs]);
    for (const [x, y] of [[-0.4, 0.18], [0.4, 0.18], [-0.2, 0.5], [0.2, 0.5], [0, 0.3]]) YB.push([x, y, zs * (PW + 0.1), 0, 0, zs]);
  }
  for (const b of YB) bolt(yaw, b.slice(0, 3), b.slice(3));
  const pitch = new THREE.Group();
  pitch.position.set(0, 0.5, 0);
  yaw.add(pitch);
  const PL = 0.92; // mặt trước trống (tên lửa ra theo +x)
  const PH = 0.5; // bán kính trống
  const PB = -1.28; // đáy sau trống: trống dài ~2,2 m nằm ngang như ảnh gốc
  pitch.add(cylAt(PH, PL - PB, M.white, [(PL + PB) / 2, 0, 0], 'x', 48));
  // gân dọc trắng ngà giữa các đai (trống trong ảnh có rãnh dọc)
  for (let k = 0; k < 12; k++) {
    const a = (k / 12) * Math.PI * 2;
    const g = box(PB + 0.1, PL - 0.1, -0.012, 0.012, PH - 0.004, PH + 0.012, M.plate);
    const gg = new THREE.Group();
    gg.rotation.x = a;
    gg.add(g);
    pitch.add(gg);
  }
  // đai xám bắt ốc quanh trống
  for (const x of [-1.12, -0.78, -0.44, -0.1, 0.24, 0.58]) {
    pitch.add(cylAt(PH + 0.03, 0.09, M.grey, [x, 0, 0], 'x', 48));
    for (let k = 0; k < 20; k++) {
      const a = (k / 20) * Math.PI * 2;
      bolt(pitch, [x, Math.cos(a) * (PH + 0.03), Math.sin(a) * (PH + 0.03)], [0, Math.cos(a), Math.sin(a)]);
    }
  }
  // sọc đỏ dọc trống + nắp sau tối có cánh
  pitch.add(box(PB + 0.05, PL - 0.08, PH - 0.01, PH + 0.02, -0.05, 0.05, M.red));
  pitch.add(cylAt(PH + 0.02, 0.1, M.grey, [PB - 0.05, 0, 0], 'x', 48));
  pitch.add(cylAt(0.38, 0.22, M.grey, [PB - 0.2, 0, 0], 'x', 32));
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2;
    const f = box(PB - 0.32, PB - 0.06, -0.015, 0.015, 0.36, 0.46, M.plate);
    const fg = new THREE.Group();
    fg.rotation.x = a;
    fg.add(f);
    pitch.add(fg);
  }
  boltRing(pitch, [PB - 0.31, 0, 0], [-1, 0, 0], 0.3, 12);
  boltRing(pitch, [PB - 0.1, 0, 0], [-1, 0, 0], PH - 0.04, 20);
  // mặt trước bát giác: viền đỏ + tấm trắng + 9 miệng ống đỏ
  const face = cylAt(0.58, 0.08, M.red, [PL - 0.03, 0, 0], 'x', 8);
  face.rotation.x = Math.PI / 8;
  pitch.add(face);
  const face2 = cylAt(0.5, 0.05, M.white, [PL + 0.01, 0, 0], 'x', 8);
  face2.rotation.x = Math.PI / 8;
  pitch.add(face2);
  const TUBES = [];
  // 9 ống như ảnh gốc: 1 giữa + 8 vòng ngoài
  TUBES.push([0, 0]);
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2;
    TUBES.push([Math.sin(a) * 0.31, Math.cos(a) * 0.31]);
  }
  for (const [y, z] of TUBES) {
    pitch.add(cylAt(0.09, 0.08, M.black, [PL + 0.04, y, z], 'x', 20));
    const lip = mesh(new THREE.TorusGeometry(0.085, 0.02, 8, 24), M.red, [PL + 0.08, y, z]);
    lip.rotation.y = Math.PI / 2;
    pitch.add(lip);
    pitch.add(cylAt(0.064, 0.01, M.red, [PL + 0.01, y, z], 'x', 20));
  }
  for (let k = 0; k < 8; k++) {
    const a = Math.PI / 8 + (k / 8) * Math.PI * 2;
    bolt(pitch, [PL + 0.036, Math.sin(a) * 0.47, Math.cos(a) * 0.47], [1, 0, 0], 'hex', M.boltW);
  }
  // railgun đồng trục trên vai phải trống: nòng đôi ray + cuộn tụ điện
  const rg = new THREE.Group();
  rg.position.set(-0.2, 0.36, PW - 0.02);
  for (const dy of [-0.04, 0.04]) rg.add(box(-0.5, 1.25, dy - 0.016, dy + 0.016, -0.028, 0.028, M.steel));
  rg.add(box(-0.6, 0.1, -0.09, 0.09, -0.09, 0.09, M.dark));
  for (let i = 0; i < 5; i++) rg.add(cylAt(0.1, 0.035, M.red, [-0.52 + i * 0.14, 0, 0], 'x', 20));
  rg.add(box(1.2, 1.28, -0.07, 0.07, -0.05, 0.05, M.dark));
  for (const x of [-0.45, -0.05]) bolt(rg, [x, 0.09, 0], [0, 1, 0]);
  pitch.add(rg);
  pitch.add(box(-0.6, 0.0, 0.24, 0.34, 0.3, PW - 0.02, M.dark));
  // cáp cấp điện bệ phóng
  PD.add(cable([[-1.55, YB0 + 0.02, -0.32], [-1.85, YB0 + 0.08, -0.42], [-2.1, YB0 + 0.16, -0.4]], 0.022, M.red));
  // tên lửa: 9 thân trắng, mũi đỏ ló khỏi miệng ống, đuôi lửa
  const RK_BODY = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.07, 0.07, 0.9, 14).rotateZ(-Math.PI / 2), M.white, 9);
  const RK_NOSE = new THREE.InstancedMesh(new THREE.ConeGeometry(0.06, 0.2, 14).rotateZ(-Math.PI / 2).translate(0.55, 0, 0), M.red, 9);
  const RK_FIN = new THREE.InstancedMesh(new THREE.BoxGeometry(0.16, 0.18, 0.012).translate(-0.38, 0, 0), M.red, 9);
  const RK_FLAME = new THREE.InstancedMesh(new THREE.ConeGeometry(0.055, 0.7, 12).rotateZ(Math.PI / 2).translate(-0.8, 0, 0), M.flame, 9);
  for (const im of [RK_BODY, RK_NOSE, RK_FIN, RK_FLAME]) {
    im.castShadow = im !== RK_FLAME;
    im.frustumCulled = false;
    pitch.add(im);
  }
  anchor('pod', pitch, PL + 0.06, 0.2, 0);

  // ============================================================ BÁNH (6): lốp bóng, gai đá tròn, mâm vòm trắng, huy hiệu đỏ
  // bánh dựng hướng ra ngoài theo +z cục bộ; bánh bên trái quay nhóm 180° quanh y
  const V2 = (pts) => pts.map(([r, y]) => new THREE.Vector2(r, y));
  const TIRE = new THREE.LatheGeometry(V2([[0.55, -0.42], [0.66, -0.47], [0.77, -0.48], [0.845, -0.45], [0.885, -0.36], [0.9, -0.19], [0.905, 0], [0.9, 0.19], [0.885, 0.36], [0.845, 0.45], [0.77, 0.48], [0.66, 0.47], [0.55, 0.42]]), 64).rotateX(Math.PI / 2);
  const RIM = new THREE.LatheGeometry(V2([[0.53, -0.36], [0.55, -0.35], [0.55, 0.35], [0.53, 0.36]]), 48).rotateX(Math.PI / 2);
  // mâm vòm: biên dạng từ trong ra ngoài (u quanh vòng, v theo điểm biên dạng → tô hình in lên đúng vòng bán kính)
  const HUBP = [[0.31, 0.6], [0.32, 0.625], [0.42, 0.62], [0.58, 0.6], [0.7, 0.565], [0.79, 0.51], [0.8, 0.46]];
  const HUB = new THREE.LatheGeometry(V2(HUBP), 72).rotateX(Math.PI / 2);
  const vOfR = (r) => {
    for (let j = 0; j < 5; j++) {
      const [a, b] = [HUBP[j][0], HUBP[j + 1][0]];
      if (r >= a && r <= b) return (j + (r - a) / (b - a)) / (HUBP.length - 1);
    }
    return r < 0.32 ? 0 : 5 / 6;
  };
  const hubTex = canvasTex(2048, 512, (g, w, h) => {
    const Y = (r) => vOfR(r) * h;
    g.fillStyle = '#efeee9';
    g.fillRect(0, 0, w, h);
    // đường ghép tấm: vòng + nan
    g.fillStyle = '#5b5e64';
    for (const [r, t] of [[0.43, 3], [0.585, 4], [0.695, 4]]) g.fillRect(0, Y(r) - t / 2, w, t);
    for (let k = 0; k < 6; k++) g.fillRect(((k + 0.04) / 6) * w - 2, Y(0.43), 4, Y(0.695) - Y(0.43));
    // cụm ô đỏ kiểu ký hiệu
    g.fillStyle = '#d22b24';
    const glyph = (u0, r0, r1, cols, mask) => {
      const y0 = Y(r0);
      const y1 = Y(r1);
      const ch = (y1 - y0) / 3;
      const cw = ch * 0.62;
      for (let c = 0; c < cols; c++) for (let rr = 0; rr < 3; rr++) if (mask[(c * 3 + rr) % mask.length]) g.fillRect(u0 * w + c * cw * 1.25, y0 + rr * ch + 2, cw, ch - 4);
    };
    glyph(0.3, 0.45, 0.565, 7, [1, 1, 0, 1, 0, 1, 0, 1, 1, 1, 1, 0, 0, 1, 1]);
    glyph(0.63, 0.6, 0.685, 4, [1, 0, 1, 1, 1, 0, 0, 1]);
    glyph(0.88, 0.45, 0.565, 3, [1, 1, 1, 0, 1, 0]);
    // XR-30 đỏ chạy theo vành
    g.save();
    g.translate(0.075 * w, (Y(0.6) + Y(0.69)) / 2);
    g.scale(1.6, 1);
    g.transform(1, 0, -0.2, 1, 0, 0);
    g.font = `900 ${Math.round((Y(0.69) - Y(0.6)) * 0.95)}px "Arial Black", Arial, sans-serif`;
    g.textBaseline = 'middle';
    g.fillText('XR-30', 0, 2);
    g.restore();
  });
  hubTex.flipY = false;
  // lathe chạy u ngược chiều kim đồng hồ khi nhìn từ ngoài → lật u cho chữ XR-30 đọc xuôi
  hubTex.wrapS = THREE.RepeatWrapping;
  hubTex.repeat.x = -1;
  const hubMat = new THREE.MeshPhysicalMaterial({map: hubTex, roughness: 0.38, metalness: 0.05, clearcoat: 0.6, clearcoatRoughness: 0.3, side: THREE.DoubleSide});
  // lốp xám than, gai đá khối cạnh phẳng (ảnh gốc: khối đá to xám, không phải bọt đen)
  const tireMat = new THREE.MeshStandardMaterial({color: '#5a5c61', roughness: 0.95, metalness: 0, flatShading: true});
  const lugMat = new THREE.MeshStandardMaterial({color: '#6b6e73', roughness: 0.9, metalness: 0, flatShading: true});
  const emblem = canvasTex(512, 512, (g, w) => {
    const c = w / 2;
    g.fillStyle = '#1d1e21';
    g.beginPath();
    g.arc(c, c, c - 2, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = '#d22b24';
    g.lineWidth = 14;
    g.beginPath();
    g.arc(c, c, c - 22, 0, Math.PI * 2);
    g.stroke();
    // hoa kim cương đỏ: 8 cánh dài + 8 cánh ngắn xen + lõi
    const dia = (a, r0, r1, wd) => {
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      const m = (r0 + r1) / 2;
      g.beginPath();
      g.moveTo(c + ca * r0, c + sa * r0);
      g.lineTo(c + ca * m - sa * wd, c + sa * m + ca * wd);
      g.lineTo(c + ca * r1, c + sa * r1);
      g.lineTo(c + ca * m + sa * wd, c + sa * m - ca * wd);
      g.closePath();
      g.fill();
    };
    g.fillStyle = '#e0312a';
    for (let k = 0; k < 8; k++) dia((k / 8) * Math.PI * 2, 70, 200, 42);
    for (let k = 0; k < 8; k++) dia(((k + 0.5) / 8) * Math.PI * 2, 120, 190, 22);
    g.fillStyle = '#1d1e21';
    g.beginPath();
    g.arc(c, c, 56, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#e0312a';
    for (let k = 0; k < 4; k++) dia((k / 4) * Math.PI * 2 + Math.PI / 4, 8, 50, 16);
  });
  const emblemMat = decalMat(emblem);
  // khối gai = lăng trụ lục giác vát đỉnh, trục theo pháp tuyến lốp (giống khối đá lát trong ảnh gốc)
  const LUG_G = new THREE.CylinderGeometry(0.82, 1, 1, 6);
  const lugMats = (() => {
    const lr = ((s) => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646)(4242);
    const out = [];
    const m4 = new THREE.Matrix4();
    const q1 = new THREE.Quaternion();
    const q2 = new THREE.Quaternion();
    const s = V(1, 1, 1);
    const put = (pos, n, sx, sy, sz) => {
      q1.setFromUnitVectors(UP, n);
      q2.setFromAxisAngle(UP, (lr() - 0.5) * 0.7);
      q1.multiply(q2);
      const j = 0.85 + 0.3 * lr();
      s.set(sx * j, sy * (0.9 + 0.2 * lr()), sz * (0.85 + 0.3 * lr()));
      out.push(m4.compose(pos, q1, s).clone());
    };
    // mặt gai: 3 hàng so le × 15 khối đá to
    [-0.32, 0, 0.32].forEach((zc, r) => {
      for (let k = 0; k < 15; k++) {
        const a = ((k + (r % 2) * 0.5 + (lr() - 0.5) * 0.1) / 15) * Math.PI * 2;
        const n = V(Math.cos(a), Math.sin(a), 0);
        put(V(n.x * 0.92, n.y * 0.92, zc + (lr() - 0.5) * 0.02), n, 0.19, 0.09, 0.15);
      }
    });
    // vai lốp hai bên: khối đá nghiêng ôm hông lốp
    for (const sz of [1, -1]) {
      for (let k = 0; k < 15; k++) {
        const a = ((k + 0.25) / 15) * Math.PI * 2;
        put(V(Math.cos(a) * 0.85, Math.sin(a) * 0.85, sz * 0.44), V(Math.cos(a), Math.sin(a), sz * 0.9).normalize(), 0.16, 0.08, 0.13);
        const b = ((k + 0.75) / 15) * Math.PI * 2;
        put(V(Math.cos(b) * 0.86, Math.sin(b) * 0.86, sz * 0.47), V(Math.cos(b) * 0.6, Math.sin(b) * 0.6, sz).normalize(), 0.11, 0.05, 0.09);
      }
    }
    return out;
  })();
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
    spin.add(mesh(TIRE, tireMat));
    const lugs = new THREE.InstancedMesh(LUG_G, lugMat, lugMats.length);
    lugMats.forEach((m, k) => lugs.setMatrixAt(k, m));
    lugs.castShadow = lugs.receiveShadow = true;
    spin.add(lugs);
    spin.add(mesh(RIM, M.steel));
    spin.add(mesh(HUB, hubMat));
    // lõi tối + huy hiệu hoa đỏ + vòng đỏ, ốc vòng ngoài / vòng trong mâm
    spin.add(mesh(new THREE.CircleGeometry(0.315, 40), M.black, [0, 0, 0.604], false));
    spin.add(mesh(new THREE.CircleGeometry(0.3, 48), emblemMat, [0, 0, 0.608], false));
    spin.add(mesh(new THREE.TorusGeometry(0.315, 0.014, 8, 48), M.red, [0, 0, 0.612], false));
    boltRing(spin, [0, 0, 0.578], [0, 0, 1], 0.66, 18, 'hex', M.boltW);
    boltRing(spin, [0, 0, 0.622], [0, 0, 1], 0.37, 12, 'hex', M.bolt);
    // mờ chuyển động trên vai gai khi chạy nhanh
    travel.add(mesh(new THREE.RingGeometry(0.8, 1.0, 64), M.blur, [0, 0, 0.5], false));
    const blur = travel.children[travel.children.length - 1];
    // mô-tơ trong moay-ơ + kẹp phanh đỏ (không quay)
    travel.add(cylAt(0.44, 0.3, M.dark, [0, 0, -0.2], 'z', 32));
    for (let k = 0; k < 14; k++) {
      const a = (k / 14) * Math.PI * 2;
      travel.add(box(Math.cos(a) * 0.44 - 0.015, Math.cos(a) * 0.44 + 0.015, Math.sin(a) * 0.44 - 0.015, Math.sin(a) * 0.44 + 0.015, -0.34, -0.06, M.plate));
    }
    travel.add(box(-0.1, 0.1, 0.4, 0.52, -0.38, -0.22, M.red));
    bolt(travel, [-0.06, 0.52, -0.3], [0, 1, 0]);
    bolt(travel, [0.06, 0.52, -0.3], [0, 1, 0]);
    if (i === 0) anchor('wheel', spin, 0, 0, 0.62);
    wheels.push({wp, travel, spin, blur, zs});
  });

  // giảm xóc: càng A trên + dưới, khớp quay, coil-over đỏ nghiêng vào khe giữa bánh. Thanh nối đặt lại theo hành trình mỗi khung.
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
    const sp = part(`s${i}`, V(w.x, 1.0, zs * 0.9), V(0, 0.08, zs), 2.0, 0.36 + (i % 3) * 0.04);
    const G = sp.inner;
    const o = {
      armL: [rod(0.034, M.dark), rod(0.034, M.dark)],
      armU: [rod(0.028, M.dark), rod(0.028, M.dark)],
      knuckle: rod(0.05, M.plate),
      stub: rod(0.07, M.steel),
      body: rod(0.06, M.dark),
      shaft: rod(0.026, M.chrome),
      spring: new THREE.Mesh(SPRING, M.red),
      capT: rod(0.08, M.plate),
      capB: rod(0.075, M.plate),
      reservoir: rod(0.038, M.red),
    };
    o.spring.castShadow = true;
    for (const v of Object.values(o)) (Array.isArray(v) ? v : [v]).forEach((m) => G.add(m));
    // chốt bulông xuyên khớp: đầu ốc mỗi khớp quay
    for (const dx of [-0.32, 0.32]) {
      bolt(G, [w.x + dx, 0.64, zs * 0.59], [0, 0, zs]);
      bolt(G, [w.x + dx * 0.94, 1.0, zs * 0.79], [0, 0, zs]);
    }
    if (i === 1) anchor('susp', G, w.x + CD[1] * 0.45, 1.25, zs * 1.0);
    return {w, zs, cd: CD[i % 3], o, G};
  });
  const poseSusp = (i, tr) => {
    const {w, zs, cd, o} = susp[i];
    const x = w.x;
    const kz = zs * 1.03;
    const lb = [x, 0.5 + tr, kz];
    const ub = [x, 1.22 + tr, kz];
    link(o.armL[0], [x - 0.32, 0.64, zs * 0.5], lb);
    link(o.armL[1], [x + 0.32, 0.64, zs * 0.5], lb);
    link(o.armU[0], [x - 0.3, 1.0, zs * 0.72], ub);
    link(o.armU[1], [x + 0.3, 1.0, zs * 0.72], ub);
    link(o.knuckle, lb, ub);
    link(o.stub, [x, R0 + tr, kz], [x, R0 + tr, zs * 1.2]);
    // coil-over: mắt dưới trên càng dưới, mắt trên ở giá dưới gờ vai; lò xo co giãn đúng hành trình
    const a = [x + cd * 0.22, 0.58 + tr, zs * 0.99];
    const b = [x + cd * 0.75, 1.95, zs * 0.99];
    const at = (k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
    link(o.capB, at(0), at(0.06));
    link(o.body, at(0.04), at(0.55));
    link(o.shaft, at(0.5), at(0.97));
    link(o.capT, at(0.93), at(1));
    link(o.spring, at(0.12), at(0.9));
    const ra = at(0.2);
    const rb = at(0.5);
    link(o.reservoir, [ra[0] - cd * 0.1, ra[1], zs * 0.9], [rb[0] - cd * 0.1, rb[1], zs * 0.9]);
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
    M.blur.opacity = Math.min(0.5, Math.max(0, (s.kmh - 70) / 160));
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
      const R = 7.5 * (0.25 + 0.75 * Math.min(1, sh * 1.15));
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
