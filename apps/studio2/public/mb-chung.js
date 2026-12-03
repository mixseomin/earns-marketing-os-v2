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
/** ĐƯỜNG CONG QUA CÁC KHOÁ (anh 01/12/2026, kiểu keyframe Blender): ds = [[u, [x, y, z]], …] sắp theo u (0 mở shot → 1 kết).
 *  Nội suy Hermite với tiếp tuyến Catmull-Rom theo u → đường đi cong mượt qua mọi khoá; hai khoá liền nhau trùng chỗ = ĐỨNG YÊN (tiếp tuyến 0, không trôi lố).
 *  Hai điểm thì là đường thẳng như cũ. */
export function duongTai(ds, u) {
  const n = ds.length; if (!n) return null; if (n === 1 || u <= ds[0][0]) return [...ds[0][1]]; if (u >= ds[n - 1][0]) return [...ds[n - 1][1]];
  let i = 1; while (i < n - 1 && u > ds[i][0]) i++;
  const [u0, p0, noi] = ds[i - 1], [u1, p1] = ds[i], h = u1 - u0 || 1e-6, t = (u - u0) / h, t2 = t * t, t3 = t2 * t;
  // cách đi của đoạn (Interpolation kiểu Blender): dung = đứng yên ở điểm đầu đoạn; thang = đi thẳng đều
  if (noi === 'dung') return [...p0];
  if (noi === 'nhay') { const q = [0, 1, 2].map((k) => (p0[k] ?? 0) + ((p1[k] ?? 0) - (p0[k] ?? 0)) * t); q[2] += 4 * dinhNhay(p0, p1) * t * (1 - t); return q; } if (noi === 'thang') return [0, 1, 2].map((k) => (p0[k] ?? 0) + ((p1[k] ?? 0) - (p0[k] ?? 0)) * t);
  const trung = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], (a[2] ?? 0) - (b[2] ?? 0)) < 1;
  const tiep = (j) => { const a = ds[Math.max(0, j - 1)], b = ds[Math.min(n - 1, j + 1)]; if (j > 0 && trung(ds[j - 1][1], ds[j][1])) return [0, 0, 0]; if (j < n - 1 && trung(ds[j + 1][1], ds[j][1])) return [0, 0, 0];
    const du = b[0] - a[0] || 1e-6; return [0, 1, 2].map((k) => ((b[1][k] ?? 0) - (a[1][k] ?? 0)) / du); };
  const m0 = tiep(i - 1), m1 = tiep(i), h00 = 2 * t3 - 3 * t2 + 1, h10 = t3 - 2 * t2 + t, h01 = -2 * t3 + 3 * t2, h11 = t3 - t2;
  return [0, 1, 2].map((k) => h00 * (p0[k] ?? 0) + h10 * h * m0[k] + h01 * (p1[k] ?? 0) + h11 * h * m1[k]);
}
/** các khoá máy của một shot (may_3d thô): chỗ máy / điểm ngắm ở 0, các khoá giữa, 1 */
export function khoaDs(may, loai) { const a = loai === 'nhin' ? may.nhin : may.dat, b = loai === 'nhin' ? may.nhin_den || may.nhin : may.dat_den || may.dat;
  const giua = (may.khoa || []).filter((k) => k.u > 0 && k.u < 1).map((k) => [k.u, loai === 'nhin' ? k.nhin || null : k.dat, k.noi || 'cong']);
  // khoá không ghi điểm ngắm: ngắm theo đường nối hai khoá ngắm hai bên. Mỗi điểm mang cách đi của đoạn SAU nó (may.noi = đoạn từ đầu shot)
  const co = [[0, a, may.noi || 'cong'], ...giua.filter((x) => x[1]), [1, b]]; return [[0, a, may.noi || 'cong'], ...giua.map(([u, p, n]) => [u, p || duongTai(co, u), n]), [1, b]]; }
/** máy tại mốc u. may.nham = tên người / đồ → ĐIỂM NGẮM BÁM vào đó suốt shot (như Track To của Blender): x, y theo chỗ người đó ở mốc u, độ cao ngắm vẫn theo khoá */
export function mayTai(may, u) { const dat = duongTai(khoaDs(may, 'dat'), u), nhin = duongTai(khoaDs(may, 'nhin'), u), v = may.nham && (may.vi_tri || []).find((x) => x.ten === may.nham && Array.isArray(x.tam));
  // nham_tu = mốc bắt đầu bám (pick-up): trước mốc ngắm theo khoá, sau mốc chuyển êm sang người trong 0,12 thời lượng rồi bám hẳn
  if (v) { const p = choTai(v, u), tu = +may.nham_tu || 0, x = tu > 0 ? Math.min(1, Math.max(0, (u - tu) / 0.12)) : 1, w = x * x * (3 - 2 * x);
    nhin[0] += (p[0] - nhin[0]) * w; nhin[1] += (p[1] - nhin[1]) * w; }
  // người được ngắm tự đi theo dáng (diTuDang): máy đi kèm cùng quãng (tracking) — khung hình giữ như đã đặt, cảnh sau trôi qua, máy không đâm vào người
  const n0 = duongTai(khoaDs(may, 'nhin'), 0), ta = (may.vi_tri || []).filter((x) => diTuDang(x)).map((x) => [x, x.ten === may.nham ? -1 : Math.hypot(x.tam[0] - n0[0], x.tam[1] - n0[1])]).filter((x) => x[1] < 80).sort((a, b) => a[1] - b[1])[0]?.[0];
  if (ta) { const p = choTai(ta, u), dx = p[0] - ta.tam[0], dy = p[1] - ta.tam[1]; dat[0] += dx; dat[1] += dy; if (!v) { nhin[0] += dx; nhin[1] += dy; } }
  return { dat, nhin }; }
/** DÁNG ĐI MÀ KHÔNG CÓ CHỖ KẾT (góp ý #2032 "dáng đi nhưng không đi thì cảnh sau không thật"): người mang dáng đi tới (vòng bước / mocap đi) mà chưa đặt
 *  chỗ kết hay điểm giữa thì tự đi thẳng theo hướng mặt — quãng QUANG_DI cm (đúng 2 vòng bước của tu-the.js › soVong) trong lúc đang đi:
 *  đi cả shot = 0→1; đi rồi dừng = 0 → giữa khoảng chuyển; đứng rồi đi = giữa khoảng chuyển → 1. "Đi đi lại" (đi quanh) giữ tại chỗ. */
const DI_TOI = /^(buoc_di|mc_sai_buoc|mc_di_(bo|cham|thuong|buon|rau_ru|voi|tu_tin|gian))$/, QUANG_DI = 220;
export function diTuDang(v) {
  if (!v || !Array.isArray(v.tam) || Array.isArray(v.den) || v.nhip?.length) return null;
  const d0 = DI_TOI.test(v.dang || ''), d1 = DI_TOI.test(v.dang_den ?? v.dang ?? ''); if (!d0 && !d1) return null;
  const a = Number.isFinite(+v.dang_tu) && v.dang_tu != null ? +v.dang_tu : 0.2, b = Number.isFinite(+v.dang_xong) && v.dang_xong != null ? +v.dang_xong : 0.8, g = b > a ? (a + b) / 2 : 0.5;
  const cua = d0 && d1 ? [0, 1] : d0 ? [0, g] : [g, 1], h = ((v.huong ?? 0) * Math.PI) / 180, L = QUANG_DI * (cua[1] - cua[0]);
  return { cua, den: [v.tam[0] + Math.sin(h) * L, v.tam[1] - Math.cos(h) * L, v.tam[2] ?? 0] }; }
/** chỗ của người / đồ ở mốc u: chỗ mở → điểm giữa (nhip.u) → chỗ kết, cong qua các điểm */
export function choTai(v, u) { const z = v.tam[2] ?? 0, p3 = (p) => [p[0], p[1], p[2] ?? z];
  const tu = diTuDang(v); if (tu) { const [a, b] = tu.cua, k = Math.min(1, Math.max(0, (u - a) / Math.max(1e-6, b - a))); return [0, 1, 2].map((i) => (v.tam[i] ?? 0) + ((tu.den[i] ?? 0) - (v.tam[i] ?? 0)) * k); }
  return duongTai([[0, p3(v.tam), v.noi || 'cong'], ...(v.nhip || []).filter((q) => Array.isArray(q.p)).map((q) => [+q.u || 0, p3(q.p), q.noi || 'cong']).sort((a, b) => a[0] - b[0]), [1, p3(Array.isArray(v.den) ? v.den : v.tam)]], u); }
/** n điểm dọc đường (vẽ đường cong trên 2D / 3D) */
export const mauDuong = (ds, n = 40) => (ds.length < 3 && !ds.some((x) => x[2] === 'dung') ? ds.map((x) => x[1]) : [...Array(n + 1)].map((_, j) => duongTai(ds, j / n)));
/** hướng mặt (độ) của người / đồ ở mốc u: đầu → các khoá có ghi hướng (nhip.h) → cuối, xoay theo đường ngắn nhất; đoạn "Đứng" giữ nguyên hướng */
/** HƯỚNG THEO ĐƯỜNG ĐI (anh 03/12/2026 "cô bé vừa đi lại vừa xoay người — chỉ xoay đầu thôi"): người / đồ đang di chuyển thì thân quay theo chiều đi
 *  (ngành: Follow Path / orient to motion path). Đoạn đứng lại giữ hướng của chỗ đi gần nhất. Không đi đâu → null (dùng hướng tay đặt). v.huong_tu_do = true thì bỏ luật này (đi lùi, đi ngang). */
export function huongDuong(v, u) { if (v.huong_tu_do || (!Array.isArray(v.den) && !v.nhip?.length && !diTuDang(v))) return null;
  const goc = (a, b) => { const p = choTai(v, Math.max(0, Math.min(1, a))), q = choTai(v, Math.max(0, Math.min(1, b))), dx = q[0] - p[0], dy = q[1] - p[1]; return Math.hypot(dx, dy) > 0.3 ? ((Math.atan2(dx, -dy) * 180) / Math.PI + 360) % 360 : null; };
  // đang đi: theo chiều đi; vừa dừng: giữ hướng của bước cuối (lùi tìm); chưa đi bao giờ: chỉ nhìn tới một chút (sắp đi thì quay sẵn), xa hơn thì giữ hướng tay đặt
  for (let k = 0; k <= 100; k++) { const g = goc(u - 0.01 - k * 0.01, u + 0.01 - k * 0.01); if (g != null) return g; if (u - k * 0.01 < 0) break; }
  return goc(u, u + 0.03);
}
/** ĐƯỜNG NHẢY (phim thần thoại / viễn tưởng): đoạn có cách đi 'nhay' bay vòng cung parabol, đỉnh cao ~ 35% quãng ngang (tối thiểu 30 cm) */
export const dinhNhay = (p0, p1) => Math.max(30, 0.35 * Math.hypot((p1[0] ?? 0) - (p0[0] ?? 0), (p1[1] ?? 0) - (p0[1] ?? 0)));
export function huongTai(v, u) { const hd = huongDuong(v, u); if (hd != null) return hd; const h0 = v.huong ?? 0, h1 = v.huong_den ?? h0, giua = (v.nhip || []).filter((q) => Number.isFinite(+q.u)).sort((a, b) => a.u - b.u);
  const ds = [[0, h0, v.noi || 'cong'], ...giua.map((q) => [+q.u, q.h, q.noi || 'cong']), [1, h1]];
  // khoá không ghi hướng: lấy theo đường nối hai mốc có hướng hai bên
  const co = ds.filter((x) => x[1] != null && Number.isFinite(+x[1])), noiSuy = (uu) => { let i = 1; while (i < co.length - 1 && uu > co[i][0]) i++; const [a0, g0] = co[i - 1], [a1, g1] = co[i], t = a1 > a0 ? Math.min(1, Math.max(0, (uu - a0) / (a1 - a0))) : 1; return g0 + ((((g1 - g0) % 360) + 540) % 360 - 180) * t; };
  const dd = ds.map(([uu, g, n]) => [uu, g != null && Number.isFinite(+g) ? +g : noiSuy(uu), n]);
  let i = 1; while (i < dd.length - 1 && u > dd[i][0]) i++; const [a0, g0, n0] = dd[i - 1], [a1, g1] = dd[i]; if (n0 === 'dung') return g0;
  const t = a1 > a0 ? Math.min(1, Math.max(0, (u - a0) / (a1 - a0))) : 1; return g0 + ((((g1 - g0) % 360) + 540) % 360 - 180) * t; }

/** BAY (vi_tri.bay): thân chúi / ngửa theo đường bay + nghiêng khi rẽ — trả { chui, nghieng } độ. Không bay → 0. */
export function tuTheBay(v, u) { if (!v.bay) return { chui: 0, nghieng: 0 }; const a = choTai(v, Math.max(0, u - 0.01)), b = choTai(v, Math.min(1, u + 0.01)), ngang = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const chui = ngang + Math.abs((b[2] ?? 0) - (a[2] ?? 0)) < 0.2 ? 0 : (Math.atan2((b[2] ?? 0) - (a[2] ?? 0), ngang) * 180) / Math.PI;
  const h0 = huongTai(v, Math.max(0, u - 0.02)), h1 = huongTai(v, Math.min(1, u + 0.02)), re = ((((h1 - h0) % 360) + 540) % 360) - 180;
  return { chui: Math.max(-80, Math.min(80, chui)), nghieng: Math.max(-45, Math.min(45, re * 1.5)) }; }
