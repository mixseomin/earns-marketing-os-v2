// MẶT BẰNG RIÊNG CỦA STUDIO 2 — phần thuần (anh 30/11/2026: "2D và 3D của studio2 không được phụ thuộc vào studio. Phải cho edit, tạo mới,
// chỉnh sửa đầy đủ độc lập"). Dữ liệu cùng khuôn may_3d / bộ set của studio để trình 2D (studio2.js) và 3D (mb3d.js) dùng lại nguyên, nhưng LƯU
// RIÊNG (xv_canh.mb_s2, xv_tap.mb_s2): shot đứng trên bộ set studio bị cổng keyframe đòi khung xám Blender (bo-set-3d.ts › chanKhungXam), nên Studio 2
// không ghi vào may_3d / xv_bo_set. Ở đây: khối mặc định của người / đồ, mặt bằng mới cho shot chưa có, kiểm patch, và khung 2D (animatic) chiếu từ mặt bằng.
// Tự kiểm: mat-bang-s2.test.mts
import type { May3d, KhoiSet, VatSet } from './kieu';
import type { VeNguoi, VeShot } from './so-do-shot';

/** mặt bằng Studio 2 = khuôn may_3d + phần riêng: máy lúc KẾT shot (dat_den / nhin_den), kiểu chuyển động máy, nét vẽ tự do trên mặt bằng */
export type NetVe = { d: number[][]; mau?: string };
/** KHOÁ MÁY giữa shot (anh 01/12/2026, kiểu keyframe Blender): ở mốc u (0 < u < 1) máy đứng tại dat, ngắm nhin — đường máy đi CONG qua mọi khoá */
/** noi = cách máy đi TỪ điểm này tới điểm kế (như Interpolation của keyframe Blender): cong (Bézier, mặc định) · thang (Linear) · dung (Constant — đứng yên tới điểm kế) */
export type NoiMay = 'cong' | 'thang' | 'dung';
export type KhoaMay = { u: number; dat: number[]; nhin?: number[]; noi?: NoiMay };
const NOI = new Set(['cong', 'thang', 'dung']);
export type MbS2 = May3d & { dat_den?: number[]; nhin_den?: number[]; chuyen_may?: string; ve?: NetVe[]; khoa?: KhoaMay[]; noi?: NoiMay };
export type SetS2 = { vat: VatSet[] };
type Nv = { id: number; ten: string; loai: string; khoi_3d?: KhoiSet | Omit<KhoiSet, 'ten'> | null };

const MAU_AO = ['#c8553d', '#3d7ec8', '#5aa469', '#b08a2e', '#8a5ac8', '#c85a9a'];
export const laNguoiNv = (n: Pick<Nv, 'loai'>) => n.loai === 'nhan_vat';
export const laDoNv = (n: Pick<Nv, 'loai'>) => n.loai === 'dao_cu' || n.loai === 'san_pham';

/** khối 3D của một anchor: khối studio đã khai thì dùng; chưa có thì ma-nơ-canh 170 cm (người) / hộp 30 cm (đồ) — để mặt bằng nào cũng dựng được */
export function khoiS2(n: Nv, i: number): Omit<KhoiSet, 'ten'> | null {
  if (n.khoi_3d) return n.khoi_3d as Omit<KhoiSet, 'ten'>;
  if (laNguoiNv(n)) return { hinh: 'nguoi', co: [44, 26, 170], mau: '#c99a74', ao: MAU_AO[i % MAU_AO.length] } as Omit<KhoiSet, 'ten'>;
  if (laDoNv(n)) return { hinh: 'hop', co: [30, 30, 30], mau: MAU_AO[(i + 3) % MAU_AO.length] } as Omit<KhoiSet, 'ten'>;
  return null;
}

/** khoảng máy (cm) theo cỡ cảnh khai ở thẻ shot */
export function khoangMay(co: string | undefined): number {
  const c = String(co ?? '').toLowerCase();
  if (/ecu|insert|dac_ta/.test(c)) return 70;
  if (/^mcu$|trung_can/.test(c)) return 170;
  if (/^cu$|^can$/.test(c)) return 120;
  if (/^ms$|^two$|^ots$|trung/.test(c)) return 260;
  if (/ws|ls|els|toan|rong|est/.test(c)) return 560;
  return 300;
}
const caoMay = (goc: string | undefined) => { const g = String(goc ?? '').toLowerCase(); return /thap|low/.test(g) ? 70 : /cao|high|top|tren/.test(g) ? 280 : 150; };

/** MẶT BẰNG MỚI cho một shot chưa có: người / đồ gắn ở shot; ai đã có chỗ ở shot gần nhất (mb) thì đứng y chỗ đó; chưa có thì người đứng thành hàng
 *  trước máy (hai người quay vào nhau ¾ về máy), đồ đặt trước người đầu. Máy lùi theo cỡ cảnh, cao theo góc máy, ngắm giữa nhóm. */
export function mbMoi(c: { nhan_vat?: unknown[] | null; ky_thuat?: { co_canh?: string; goc?: string } | null }, nv: Nv[], gan: (ten: string) => MbS2['vi_tri'][number] | null): MbS2 {
  const cua = (c.nhan_vat ?? []).map((x) => nv.find((n) => n.id === Number(x) || n.ten === x)).filter((n): n is Nv => !!n);
  const nguoi = [...new Set(cua.filter(laNguoiNv))], dO = [...new Set(cua.filter(laDoNv))];
  const vi: MbS2['vi_tri'] = [];
  const moi = nguoi.filter((n) => !gan(n.ten)), buoc = 90;
  nguoi.forEach((n) => {
    const g = gan(n.ten); if (g) { vi.push({ ten: n.ten, tam: [...g.tam.slice(0, 2), 0], huong: g.huong ?? 0 }); return; }
    const k = moi.indexOf(n), x = Math.round((k - (moi.length - 1) / 2) * buoc);
    const huong = moi.length === 2 ? (k === 0 ? 60 : 300) : 0;
    vi.push({ ten: n.ten, tam: [x, 0, 0], huong });
  });
  dO.forEach((n, k) => { const g = gan(n.ten); if (g) { vi.push({ ten: n.ten, tam: [...g.tam.slice(0, 3)], huong: g.huong ?? 0 }); return; }
    const p = vi[0]?.tam ?? [0, 0, 0]; vi.push({ ten: n.ten, tam: [Math.round((p[0] ?? 0) + 40 + k * 30), Math.round((p[1] ?? 0) - 40), 0], huong: 0 }); });
  const ng = vi.filter((v) => nguoi.some((n) => n.ten === v.ten)), ds = ng.length ? ng : vi;
  const cx = ds.length ? Math.round(ds.reduce((a, v) => a + (v.tam[0] ?? 0), 0) / ds.length) : 0, cy = ds.length ? Math.round(ds.reduce((a, v) => a + (v.tam[1] ?? 0), 0) / ds.length) : 0;
  const L = khoangMay(c.ky_thuat?.co_canh), z = caoMay(c.ky_thuat?.goc), zn = ng.length ? 140 : 90;
  return { dat: [cx, cy - L, z], nhin: [cx, cy, zn], ong_kinh: 35, vi_tri: vi, khoa_nhin: true } as MbS2;
}

const so = (a: unknown, n: number): number[] | null => Array.isArray(a) && a.length >= n && a.slice(0, n).every((x) => Number.isFinite(Number(x))) ? a.slice(0, n).map((x) => Math.round(Number(x))) : null;
/** một lần sửa: null = bỏ trường đó (người đứng yên, máy đứng yên, thôi nhìn ai…) */
export type PatchMb = { dat?: number[]; nhin?: number[]; ong_kinh?: number; khoa?: KhoaMay[] | null; noi?: NoiMay | null; dat_den?: number[] | null; nhin_den?: number[] | null; chuyen_may?: string | null; nham?: string | null; nham_tu?: number | null; ve?: NetVe[];
  vi_tri?: { ten: string; tam?: number[]; huong?: number; den?: number[] | null; huong_den?: number | null; nhin_ai?: string | null; nhin_ai_den?: string | null; nhip?: { u: number; p: number[]; noi?: NoiMay; h?: number }[] | null; cam?: string | null; doan?: DoanGan[] | null; noi?: NoiMay | null; dang?: string | null; dang_den?: string | null; dang_tu?: number | null; dang_xong?: number | null }[] };
/** GẮN CHA–CON THEO THỜI GIAN (studio2 gan.js): trong [tu, den] vật đi theo cha qua các điểm diem (mã điểm k + mặt), bam = bò trên mặt, tt = ngoài / trong / lộ */
export type DoanGan = { cha: string; diem: { k: string; mat?: string }[]; tu: number; den: number; bam?: boolean; tt?: 'ngoai' | 'trong' | 'lo' };
const MAT_GAN = new Set(['truoc', 'sau', 'trai', 'phai', 'tren', 'duoi']);
/** kiểm danh sách đoạn gắn — trả lỗi bằng chữ */
export function kiemDoan(ds: unknown, ten0: string, coTen: (t: string) => boolean): { ok: true; ds: DoanGan[] } | { ok: false; loi: string } {
  if (!Array.isArray(ds) || ds.length > 20) return { ok: false, loi: 'đoạn gắn tối đa 20 đoạn' };
  const out: DoanGan[] = [];
  for (const d of ds as Record<string, unknown>[]) {
    const cha = String(d?.cha ?? '').trim().slice(0, 80); if (!cha) return { ok: false, loi: 'đoạn gắn thiếu cha' }; if (cha === ten0) return { ok: false, loi: `${ten0} không tự gắn vào chính mình` };
    if (!coTen(cha)) return { ok: false, loi: `không có "${cha}" trên mặt bằng để gắn vào` };
    const tu = Number(d.tu ?? 0), den = Number(d.den ?? 1); if (!(tu >= 0 && den <= 1 && den > tu)) return { ok: false, loi: 'đoạn gắn cần 0 ≤ từ < đến ≤ 1' };
    const diem = (Array.isArray(d.diem) ? d.diem : []).slice(0, 30).map((x: { k?: unknown; mat?: unknown }) => ({ k: String(x?.k ?? ''), ...(MAT_GAN.has(String(x?.mat)) ? { mat: String(x.mat) } : {}) }));
    if (!diem.length || diem.some((x) => !/^[a-z_]{1,30}$/.test(x.k))) return { ok: false, loi: 'đoạn gắn cần ít nhất một điểm có mã hợp lệ' };
    const tt = ['trong', 'lo'].includes(String(d.tt)) ? (String(d.tt) as 'trong' | 'lo') : undefined;
    out.push({ cha, diem, tu: Math.round(tu * 1000) / 1000, den: Math.round(den * 1000) / 1000, ...(d.bam ? { bam: true } : {}), ...(tt ? { tt } : {}) }); }
  out.sort((a, b) => a.tu - b.tu); for (let i = 1; i < out.length; i++) if (out[i]!.tu < out[i - 1]!.den - 1e-6) return { ok: false, loi: 'hai đoạn gắn chồng thời gian nhau' };
  return { ok: true, ds: out };
}
const goc = (x: unknown) => ((Math.round(Number(x)) % 360) + 360) % 360;
const ten = (x: unknown) => String(x ?? '').trim().slice(0, 80);
/** áp một lần kéo / gõ số lên mặt bằng (trả lỗi bằng chữ khi patch hỏng) — cùng luật luuMay3dS2 */
export function apPatch(m0: MbS2, p: PatchMb): { ok: true; m: MbS2 } | { ok: false; loi: string } {
  const m: MbS2 = JSON.parse(JSON.stringify(m0));
  const dat = p.dat && so(p.dat, 2), nhin = p.nhin && so(p.nhin, 2);
  if (dat) m.dat = [dat[0]!, dat[1]!, so(p.dat, 3)?.[2] ?? m.dat[2] ?? 150];
  if (nhin) m.nhin = [nhin[0]!, nhin[1]!, so(p.nhin, 3)?.[2] ?? m.nhin[2] ?? 150];
  if (dat || nhin) m.khoa_nhin = true;
  if (p.ong_kinh != null) { const mm = Math.round(Number(p.ong_kinh)); if (!(mm >= 8 && mm <= 300)) return { ok: false, loi: `ống kính ${p.ong_kinh}mm ngoài khoảng 8–300` }; m.ong_kinh = mm; }
  // máy lúc KẾT shot (máy di chuyển trong shot); null = máy đứng yên
  for (const k of ['dat_den', 'nhin_den'] as const) { if (p[k] === null) delete m[k]; else if (p[k]) { const a = so(p[k], 2); if (!a) return { ok: false, loi: `${k} phải là toạ độ` }; m[k] = [a[0]!, a[1]!, so(p[k], 3)?.[2] ?? (k === 'dat_den' ? m.dat[2] : m.nhin[2]) ?? 150]; } }
  // khoá máy giữa shot: thay cả danh sách (null / rỗng = bỏ hết, máy đi thẳng đầu → cuối)
  if (p.khoa === null) delete m.khoa; else if (p.khoa) { if (!Array.isArray(p.khoa) || p.khoa.length > 30) return { ok: false, loi: 'khoá máy tối đa 30 khoá' };
    const ds: KhoaMay[] = [];
    for (const k of p.khoa) { const u = Number(k?.u), d = so(k?.dat, 2); if (!(u > 0 && u < 1) || !d) return { ok: false, loi: 'khoá máy cần u trong (0, 1) và chỗ đặt máy' };
      const n = k.nhin ? so(k.nhin, 2) : null; ds.push({ u: Math.round(u * 1000) / 1000, dat: [d[0]!, d[1]!, so(k.dat, 3)?.[2] ?? m.dat[2] ?? 150], ...(n ? { nhin: [n[0]!, n[1]!, so(k.nhin, 3)?.[2] ?? m.nhin[2] ?? 150] } : {}), ...(k.noi && k.noi !== 'cong' && NOI.has(k.noi) ? { noi: k.noi } : {}) }); }
    ds.sort((a, b) => a.u - b.u); if (ds.length) m.khoa = ds; else delete m.khoa; }
  // đoạn đầu shot → khoá đầu tiên (hoặc cuối shot): cách máy đi
  if (p.noi !== undefined) { if (p.noi && p.noi !== 'cong' && NOI.has(p.noi)) m.noi = p.noi; else delete m.noi; }
  if (p.chuyen_may !== undefined) { if (p.chuyen_may) m.chuyen_may = ten(p.chuyen_may); else delete m.chuyen_may; }
  if (p.nham_tu !== undefined) { const t = Number(p.nham_tu); if (p.nham_tu != null && t > 0 && t < 1) (m as { nham_tu?: number }).nham_tu = Math.round(t * 1000) / 1000; else delete (m as { nham_tu?: number }).nham_tu; }
  if (p.nham !== undefined) { if (p.nham) m.nham = ten(p.nham); else { delete m.nham; delete (m as { nham_tu?: number }).nham_tu; } }
  // đặt điểm ngắm bằng toạ độ (đầu / cuối / khoá) mà không nói bám ai = thôi bám, không thì khoá bám cũ đè mất điểm ngắm mới
  else if (p.nhin || p.nhin_den || (p.khoa ?? []).some((k) => k?.nhin)) delete m.nham;
  if (p.ve) { if (!Array.isArray(p.ve) || p.ve.length > 60) return { ok: false, loi: 'nét vẽ tối đa 60 nét' };
    m.ve = p.ve.map((n) => ({ d: (Array.isArray(n?.d) ? n.d : []).slice(0, 500).map((q) => so(q, 2)).filter((q): q is number[] => !!q), ...(/^#[0-9a-f]{6}$/i.test(String(n?.mau ?? '')) ? { mau: String(n.mau) } : {}) })).filter((n) => n.d.length >= 2);
    if (!m.ve.length) delete m.ve; }
  for (const q of p.vi_tri ?? []) {
    const v = m.vi_tri.find((x) => x.ten === q.ten); if (!v) return { ok: false, loi: `không có "${q.ten}" trên mặt bằng của cảnh` };
    const t = q.tam && so(q.tam, 2); if (t) v.tam = [t[0]!, t[1]!, so(q.tam, 3)?.[2] ?? v.tam[2] ?? 0];
    if (q.huong != null && Number.isFinite(Number(q.huong))) v.huong = goc(q.huong);
    // chỗ + hướng lúc KẾT shot, đường đi giữa (nhip), đích nhìn lúc mở / kết, người cầm — null = bỏ
    if (q.den === null) delete v.den; else if (q.den) { const d = so(q.den, 2); if (!d) return { ok: false, loi: `chỗ kết của ${q.ten} phải là toạ độ` }; v.den = [d[0]!, d[1]!, so(q.den, 3)?.[2] ?? v.tam[2] ?? 0]; }
    if (q.huong_den === null) delete v.huong_den; else if (q.huong_den != null && Number.isFinite(Number(q.huong_den))) v.huong_den = goc(q.huong_den);
    for (const k of ['nhin_ai', 'nhin_ai_den', 'cam'] as const) { if (q[k] === null || q[k] === '') delete v[k]; else if (q[k]) { if (ten(q[k]) === v.ten) return { ok: false, loi: `${v.ten} không ${k === 'cam' ? 'tự cầm' : 'tự nhìn'} chính mình` }; v[k] = ten(q[k]); } }
    if (q.nhip === null) delete v.nhip; else if (q.nhip) { if (!Array.isArray(q.nhip) || q.nhip.length > 20) return { ok: false, loi: 'đường đi tối đa 20 điểm giữa' };
      const ds = q.nhip.map((x) => ({ u: Math.max(0, Math.min(1, Number(x?.u))), p: so(x?.p, 2), noi: x?.noi, h: x?.h })).filter((x): x is { u: number; p: number[]; noi: NoiMay | undefined; h: number | undefined } => !!x.p && Number.isFinite(x.u)).sort((a, b) => a.u - b.u);
      if (ds.length) v.nhip = ds.map((x) => ({ u: Math.round(x.u * 1000) / 1000, p: [x.p[0]!, x.p[1]!, v.tam[2] ?? 0], ...(x.noi && x.noi !== 'cong' && NOI.has(x.noi) ? { noi: x.noi } : {}), ...(x.h != null && Number.isFinite(Number(x.h)) ? { h: goc(x.h) } : {}) })); else delete v.nhip; }
    { const vg = v as typeof v & { doan?: DoanGan[] }; if (q.doan === null || (Array.isArray(q.doan) && !q.doan.length)) delete vg.doan; else if (q.doan) { const r = kiemDoan(q.doan, v.ten, (t) => m.vi_tri.some((x) => x.ten === t)); if (!r.ok) return r; vg.doan = r.ds; delete v.cam; } }
    // DÁNG (studio2 tu-the.js): dáng mở / kết = mã thư viện, khoảng chuyển = phần của shot (0–1) — null / '' = bỏ
    { const vd = v as typeof v & { dang?: string; dang_den?: string; dang_tu?: number; dang_xong?: number };
      for (const k of ['dang', 'dang_den'] as const) { if (q[k] === null || q[k] === '') delete vd[k]; else if (q[k] != null) { const x = String(q[k]).trim(); if (!/^[a-z0-9_]{1,40}$/.test(x)) return { ok: false, loi: `mã dáng "${x}" không hợp lệ` }; vd[k] = x; } }
      for (const k of ['dang_tu', 'dang_xong'] as const) { if (q[k] === null) delete vd[k]; else if (q[k] != null) { const x = Number(q[k]); if (!Number.isFinite(x) || x < 0 || x > 1) return { ok: false, loi: 'khoảng chuyển dáng phải trong 0–1' }; vd[k] = Math.round(x * 1000) / 1000; } }
      if (vd.dang_tu != null && vd.dang_xong != null && vd.dang_xong <= vd.dang_tu) return { ok: false, loi: 'dáng phải chuyển xong SAU lúc bắt đầu chuyển' }; }
    // người / đồ: cách đi từ chỗ mở shot tới điểm kế (như máy)
    if (q.noi !== undefined) { const vn = v as typeof v & { noi?: NoiMay }; if (q.noi && q.noi !== 'cong' && NOI.has(q.noi)) vn.noi = q.noi; else delete vn.noi; }
  }
  return { ok: true, m };
}

/** CẢNH BÁO BẤT THƯỜNG của mặt bằng (anh 01/12/2026: "không giới hạn mà chỉ cảnh báo — phim viễn tưởng thì không có giới hạn nào"): KHÔNG sửa dữ liệu,
 *  chỉ báo chỗ lệch xa mức thường của phim người thật, để người làm tự quyết hoặc nhờ Lệnh AI sửa. Mức thường: máy cao 10–600 cm; trong shot dài tg giây
 *  máy đi ≤ 150 cm/giây (≥ 150, ≤ 1200 cm), điểm ngắm dời ≤ 400 cm/giây; người / đồ đi ≤ 300 cm/giây; điểm ngắm cách máy ≤ 3000 cm. */
export function canhBaoMb(m: MbS2, tg: number): string[] {
  const out: string[] = [], t = Math.max(1, Number(tg) || 4), r = Math.round;
  const z = (p: number[] | undefined, a: number, b: number, ten: string) => { if (p && p.length > 2 && (p[2]! < a || p[2]! > b)) out.push(`${ten} cao ${r(p[2]!)} cm (thường ${a}–${b})`); };
  const xa = (goc: number[] | undefined, p: number[] | undefined, toiDa: number, ten: string, chieu = 3) => { if (!goc || !p) return; const L = Math.hypot(...[0, 1, 2].slice(0, chieu).map((i) => (p[i] ?? 0) - (goc[i] ?? 0)));
    if (L > toiDa) out.push(`${ten} đi ${r(L)} cm trong ${t} giây (thường ≤ ${r(toiDa)})`); };
  z(m.dat, 10, 600, 'Máy lúc đầu'); z(m.dat_den, 10, 600, 'Máy lúc cuối');
  const dd = [m.dat, ...(m.khoa ?? []).map((k) => k.dat), m.dat_den ?? (m.khoa?.length ? m.dat : undefined)].filter((p): p is number[] => !!p);
  if (dd.length > 2) { const L = dd.slice(1).reduce((a, p, i) => a + Math.hypot(...[0, 1, 2].map((j) => (p[j] ?? 0) - (dd[i]![j] ?? 0))), 0), toi = Math.max(150, Math.min(1200, 150 * t));
    if (L > toi) out.push(`Máy đi ${r(L)} cm trong ${t} giây (thường ≤ ${r(toi)})`); } else xa(m.dat, m.dat_den, Math.max(150, Math.min(1200, 150 * t)), 'Máy');
  for (const k of m.khoa ?? []) z(k.dat, 10, 600, `Máy ở khoá ${r(k.u * 100)}%`);
  xa(m.nhin, m.nhin_den, Math.max(300, Math.min(2000, 400 * t)), 'Điểm ngắm');
  if (Math.hypot(...[0, 1, 2].map((i) => (m.nhin[i] ?? 0) - (m.dat[i] ?? 0))) > 3000) out.push('Điểm ngắm cách máy hơn 30 m');
  for (const v of m.vi_tri ?? []) if (v.den) xa(v.tam, v.den, Math.max(100, 300 * t), v.ten, 2);
  // máy đang ngắm thẳng vào một người mà đứng sau gáy / quá ngang → khung không thấy mặt (anh 01/12/2026 "đoạn cuối không thấy mặt cô bé")
  const lung = (dat: number[] | undefined, nhin: number[] | undefined, ket: boolean) => { if (!dat || !nhin) return;
    for (const v of m.vi_tri ?? []) { if (v.cam) continue; const p = ket && v.den ? v.den : v.tam; if (Math.hypot((p[0] ?? 0) - (nhin[0] ?? 0), (p[1] ?? 0) - (nhin[1] ?? 0)) > 60) continue;
      const h = (((ket ? v.huong_den ?? v.huong : v.huong) ?? 0) * Math.PI) / 180, fx = Math.sin(h), fy = -Math.cos(h), tx = dat[0]! - (p[0] ?? 0), ty = dat[1]! - (p[1] ?? 0), L = Math.hypot(tx, ty) || 1;
      const goc = (Math.acos(Math.max(-1, Math.min(1, (fx * tx + fy * ty) / L))) * 180) / Math.PI;
      if (goc > 75) out.push(`Máy lúc ${ket ? 'cuối' : 'đầu'} nhìn ${v.ten} ${goc > 100 ? 'từ phía sau' : 'gần như nghiêng'} (lệch ${Math.round(goc)}° khỏi mặt) — không thấy rõ mặt`); } };
  lung(m.dat, m.nhin, false); if (m.dat_den || m.nhin_den) lung(m.dat_den ?? m.dat, m.nhin_den ?? m.nhin, true);
  return out;
}

const HINH_SET = new Set(['hop', 'coc', 'cau', 'trung', 'vom', 'non']);
/** kiểm + làm sạch danh sách đồ bộ set gửi từ trình duyệt (đồ đơn khối; đồ nhiều phần chép từ set studio giữ nguyên) */
export function sachSet(vat: unknown): { ok: true; vat: VatSet[] } | { ok: false; loi: string } {
  if (!Array.isArray(vat)) return { ok: false, loi: 'bộ set phải là danh sách đồ' };
  if (vat.length > 600) return { ok: false, loi: `bộ set quá nhiều đồ (${vat.length} > 600)` };
  const out: VatSet[] = [];
  for (const [i, v0] of vat.entries()) {
    const v = (v0 ?? {}) as Record<string, unknown>, ten = String(v.ten ?? '').trim().slice(0, 80);
    if (!ten) return { ok: false, loi: `đồ thứ ${i + 1} chưa có tên` };
    if ('phan' in v) { if (!Array.isArray(v.phan) || !so(v.goc, 2)) return { ok: false, loi: `"${ten}": đồ nhiều phần thiếu goc / phan` }; out.push({ ...(v as object), ten } as VatSet); continue; }
    const co = so(v.co, 3), tam = so(v.tam, 3);
    if (!co || co.some((x) => x <= 0 || x > 20000)) return { ok: false, loi: `"${ten}": cỡ phải là 3 số dương (rộng, sâu, cao — cm)` };
    if (!tam) return { ok: false, loi: `"${ten}": chỗ đặt phải là 3 số (x, y, z — cm)` };
    const hinh = HINH_SET.has(String(v.hinh)) ? String(v.hinh) : 'hop', mau = /^#[0-9a-f]{6}$/i.test(String(v.mau ?? '')) ? String(v.mau) : '#8a8f9c';
    const xoay = Number.isFinite(Number(v.xoay)) ? ((Math.round(Number(v.xoay)) % 360) + 360) % 360 : 0;
    out.push({ ...(v as object), ten, hinh, co, tam, mau, ...(xoay ? { xoay } : { xoay: undefined }), ...(v.nen ? { nen: true } : {}) } as VatSet);
  }
  return { ok: true, vat: JSON.parse(JSON.stringify(out)) };
}

/** sàn mặc định của một tập chưa có bộ set nào — để mặt bằng 3D có mặt đất */
export const SET_TRONG: SetS2 = { vat: [{ ten: 'Sàn', hinh: 'hop', co: [1600, 1600, 2], tam: [0, 300, -2], mau: '#9a948a', nen: true } as VatSet] };

/** chiếu điểm p lên khung máy: [x, y] trong [-1, 1] hoặc null khi sau máy (cùng mb-chung.js › chieu) */
export function chieuMb(dat: number[], nhin: number[], mm: number, doc: boolean, p: number[]): [number, number, number] | null {
  const chuan = (a: number[]) => { const l = Math.hypot(...a) || 1; return a.map((x) => x / l); }, dot = (a: number[], b: number[]) => a[0]! * b[0]! + a[1]! * b[1]! + a[2]! * b[2]!;
  const f = chuan([nhin[0]! - dat[0]!, nhin[1]! - dat[1]!, (nhin[2] ?? 150) - (dat[2] ?? 150)]), r = chuan([f[1]!, -f[0]!, 0]);
  const u = [r[1]! * f[2]! - r[2]! * f[1]!, r[2]! * f[0]! - r[0]! * f[2]!, r[0]! * f[1]! - r[1]! * f[0]!];
  const d = [p[0]! - dat[0]!, p[1]! - dat[1]!, p[2]! - (dat[2] ?? 150)], z = dot(d, f); if (z < 5) return null;
  const [hx, hy] = doc ? [18 * 9 / 16, 18] : [18, 18 * 9 / 16];
  return [(dot(d, r) / z) * (mm / hx), (dot(d, u) / z) * (mm / hy), z];
}

/** KHUNG 2D (animatic) chiếu từ mặt bằng Studio 2: người nào lọt khung máy thì đứng đúng chỗ ngang trên màn, quay mặt / quay lưng theo hướng thân so
 *  với máy, xa trước gần sau. Sửa mặt bằng là khung 2D đổi theo — không cần sổ không gian hay Blender của studio. */
export function veShotTuMb(c: { thu_tu?: number; ky_thuat?: { co_canh?: string; goc?: string } | null; bieu_cam?: unknown; nhan_vat?: unknown[] | null },
  m: MbS2, nv: Nv[], o: { luc?: 'dau' | 'ket'; doc: boolean }): VeShot {
  const luc = o.luc ?? 'dau', bc = (Array.isArray(c.bieu_cam) ? c.bieu_cam : []) as { nv: string; dau: string; cuoi: string }[];
  const tatCa = nv.filter(laNguoiNv).map((x) => x.ten);
  const ds: (VeNguoi & { z: number })[] = [];
  for (const v of m.vi_tri ?? []) {
    const n = nv.find((x) => x.ten === v.ten); if (!n || !laNguoiNv(n)) continue;
    const ket = luc === 'ket', dat = (ket && m.dat_den) || m.dat, nhin = (ket && m.nhin_den) || m.nhin, cho = (ket && v.den) || v.tam;
    const cao = (n.khoi_3d as KhoiSet | null | undefined)?.co?.[2] ?? 170, q = chieuMb(dat, nhin, m.ong_kinh || 35, o.doc, [cho[0] ?? 0, cho[1] ?? 0, (cho[2] ?? 0) + cao * 0.85]);
    if (!q || Math.abs(q[0]) > 1.15) continue;
    // góc giữa hướng thân và hướng về máy: 0 = nhìn thẳng máy, ±180 = quay lưng
    const h = (((luc === 'ket' ? v.huong_den ?? v.huong : v.huong) ?? 0) * Math.PI) / 180, fx = Math.sin(h), fy = -Math.cos(h);
    const tx = dat[0]! - (cho[0] ?? 0), ty = dat[1]! - (cho[1] ?? 0), goc = (Math.atan2(fx * ty - fy * tx, fx * tx + fy * ty) * 180) / Math.PI;
    const b = bc.find((x) => x.nv === n.ten);
    ds.push({ ten: n.ten, x: Math.max(0.06, Math.min(0.94, (q[0] + 1) / 2)), lung: Math.abs(goc) > 110, quay: Math.round(Math.max(-60, Math.min(60, -goc * 0.6))),
      nhin_huong: Math.abs(goc) < 20 ? 0 : goc > 0 ? -1 : 1, nhin_vao: (luc === 'ket' ? v.nhin_ai_den ?? v.nhin_ai : v.nhin_ai) ?? null,
      mat: b ? (luc === 'ket' ? [b.cuoi, b.cuoi] : [b.dau, b.cuoi]) : undefined, ao: MAU_AO[Math.max(0, tatCa.indexOf(n.ten)) % MAU_AO.length]!, z: q[2] });
  }
  ds.sort((a, b) => b.z - a.z);
  const khai = (c.nhan_vat ?? []).map((x) => nv.find((n) => n.id === Number(x) || n.ten === x)).filter((n): n is Nv => !!n && laDoNv(n)).map((n) => n.ten);
  return { so: c.thu_tu, co: String(c.ky_thuat?.co_canh ?? (ds.length ? 'ms' : 'ws')), goc: c.ky_thuat?.goc, nguoi: ds.map(({ z: _z, ...r }) => r), khai, luc };
}
