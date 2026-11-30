// Luật dùng chung của mặt bằng 2D (studio2.js) và 3D (mb3d.js) — không kéo three.js theo, 2D tải tệp này một mình.
// Toạ độ dữ liệu: cm, x phải, y sâu, z lên. huong 0 = mặt nhìn −y; mặt nhìn theo (sin h, −cos h).
export const laKinh = (v) => !!v.kinh || /\bglass (wall|door|partition|panel)s?\b/i.test(v.en ?? '');
/** đồ của bộ set có mặt ở shot: đồ tuỳ chọn chỉ hiện khi shot gọi tên (may_3d.them), và thay chỗ những đồ nó ghi ở thay_cho */
export function vatHien(vat, them) { const t = new Set(them || []), bo = new Set(vat.filter((v) => v.tuy_chon && t.has(v.ten)).flatMap((v) => v.thay_cho || [])); return vat.filter((v) => (!v.tuy_chon || t.has(v.ten)) && !bo.has(v.ten)); }
/** cảm biến full-frame 36×20,25 mm; khung dọc thì cạnh dài nằm dọc */
const nuaCam = (doc) => (doc ? [18 * 9 / 16, 18] : [18, 18 * 9 / 16]);
export const fovMay = (mm, doc) => (2 * Math.atan(nuaCam(doc)[1] / mm) * 180) / Math.PI;
/** nửa góc nhìn NGANG (radian) — hình quạt trên mặt bằng 2D */
export const nuaGocNgang = (mm, doc) => Math.atan(nuaCam(doc)[0] / mm);
/** chiếu điểm p (cm) lên khung máy: trả [x, y] trong [-1, 1] (y lên) hoặc null khi nằm sau máy */
export function chieu(dat, nhin, mm, doc, p) {
  const f = chuan([nhin[0] - dat[0], nhin[1] - dat[1], nhin[2] - dat[2]]), r = chuan([f[1], -f[0], 0]), u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
  const d = [p[0] - dat[0], p[1] - dat[1], p[2] - dat[2]], z = dot(d, f); if (z < 5) return null; const [hx, hy] = nuaCam(doc);
  return [(dot(d, r) / z) * (mm / hx), (dot(d, u) / z) * (mm / hy), z];
}
/** vết chân { mau, q: đa giác mặt bằng } của từng khối trong một món đồ bộ set; bỏ người, dây, đồ treo cao hơn 2 m */
export function vetChan(v) {
  const ds = 'phan' in v ? v.phan.map((p) => [p, v.goc || [0, 0], v.xoay || 0]) : [[v, [0, 0], 0]], ra = [];
  for (const [p, g, xo] of ds) { if (p.hinh === 'nguoi' || p.hinh === 'day' || (p.tam?.[2] ?? 0) > 200) continue;
    const a = (xo * Math.PI) / 180, b = ((xo + (p.xoay ?? 0)) * Math.PI) / 180, [x, y] = [p.tam?.[0] ?? 0, p.tam?.[1] ?? 0], [w, d] = [p.co?.[0] ?? 1, p.co?.[1] ?? 1];
    const cx = g[0] + x * Math.cos(a) - y * Math.sin(a), cy = g[1] + x * Math.sin(a) + y * Math.cos(a);
    ra.push({ mau: p.mau || v.mau || '#8a8f9c', q: [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sy]) => [cx + (sx * w / 2) * Math.cos(b) - (sy * d / 2) * Math.sin(b), cy + (sx * w / 2) * Math.sin(b) + (sy * d / 2) * Math.cos(b)]) }); }
  return ra;
}
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], chuan = (a) => { const l = Math.hypot(...a) || 1; return a.map((x) => x / l); };
