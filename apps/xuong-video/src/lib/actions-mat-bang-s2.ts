'use server';
// MẶT BẰNG RIÊNG CỦA STUDIO 2 — đọc / tạo / sửa (anh 30/11/2026: "2D và 3D của studio2 không được phụ thuộc vào studio. Phải cho edit, tạo mới,
// chỉnh sửa đầy đủ độc lập"). Lưu ở xv_canh.mb_s2 (máy + chỗ đứng từng shot) và xv_tap.mb_s2.set (bộ set của tập). KHÔNG ghi may_3d / xv_bo_set
// của studio: shot đứng trên bộ set studio bị cổng keyframe đòi khung xám Blender (bo-set-3d.ts › chanKhungXam). may_3d / bộ set studio đã có chỉ là
// điểm khởi đầu: chưa có mb_s2 thì đọc từ đó, sửa lần đầu là chép sang. Phần thuần (khối mặc định, mặt bằng mới, khung 2D): xuong-video/mat-bang-s2.ts.
import { sql } from 'drizzle-orm';
import { getDb } from '@mos2/db';
import { getCurrentUser } from './auth';
import { dsCanh, boSetCuaTap } from './actions';
import { duocS2 } from './quyen-s2';
import { mapCanh, mapNhanVat } from './xuong-video/doc-db';
import { mapBoSet } from './xuong-video/bo-set-3d-may';
import { boSetCuaShot, vuotTruc } from './xuong-video/bo-set-3d';
import { chupTruoc } from './xuong-video/hoan-tac';
import { locNhanh } from './xuong-video/kieu';
import type { Canh, KhoiSet, NhanVat } from './xuong-video/kieu';
import { khoiS2, mbMoi, apPatch, canhBaoMb, sachSet, SET_TRONG, laNguoiNv, laDoNv, type MbS2, type SetS2, type PatchMb } from './xuong-video/mat-bang-s2';
import { sinhJson } from './xuong-video/claude';
import { ghiTienChu } from './xuong-video/doc-db';
import { z } from 'zod/v4';

type Row = Record<string, unknown>;
type Db = NonNullable<ReturnType<typeof getDb>>;
type Kq<T> = { ok: true; data: T } | { ok: false; loi: string };
const laAdmin = async () => { const me = await getCurrentUser(); return !!me && (me.role === 'admin' || duocS2(me.id)); };
const coMb = (m: unknown): m is MbS2 => !!m && typeof m === 'object' && Array.isArray((m as MbS2).dat) && Array.isArray((m as MbS2).nhin);

async function nvPhim(db: Db, phimId: number): Promise<NhanVat[]> {
  return ((await db.execute(sql`SELECT * FROM xv_nhan_vat WHERE phim_id = ${phimId} ORDER BY id`)) as unknown as Row[]).map(mapNhanVat);
}
/** shot nhánh A của tập (thứ tự phát) kèm mặt bằng Studio 2 đang hiệu lực: mb_s2, chưa có thì may_3d của studio (điểm khởi đầu) */
async function shotTap(db: Db, tapId: number): Promise<{ c: Canh; mb: MbS2 | null; rieng: boolean }[]> {
  const r = (await db.execute(sql`SELECT * FROM xv_canh WHERE tap_id = ${tapId} ORDER BY thu_tu, id`)) as unknown as Row[];
  const mb = new Map(r.map((x) => [Number(x.id), x.mb_s2]));
  return locNhanh(r.map(mapCanh), 'A').map((c) => { const m = mb.get(c.id); return coMb(m) ? { c, mb: m, rieng: true } : { c, mb: coMb(c.may_3d) ? c.may_3d : null, rieng: false }; });
}
/** bộ set Studio 2 của tập: xv_tap.mb_s2.set; chưa có thì chép bộ set studio mà nhiều shot đứng trên nhất; không có nữa thì một mặt sàn */
async function setTap(db: Db, tapId: number, phimId: number, nv?: NhanVat[]): Promise<{ set: SetS2; rieng: boolean }> {
  const t = ((await db.execute(sql`SELECT mb_s2 FROM xv_tap WHERE id = ${tapId}`)) as unknown as Row[])[0];
  const s = (t?.mb_s2 as { set?: SetS2 } | null)?.set;
  if (s && Array.isArray(s.vat)) return { set: s, rieng: true };
  const ds = (await shotTap(db, tapId)).map((x) => x.c), n = nv ?? (await nvPhim(db, phimId));
  const dem = new Map<number, number>(); for (const c of ds) { const id = boSetCuaShot(c, n); if (id) dem.set(id, (dem.get(id) ?? 0) + 1); }
  const id = [...dem.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? n.find((v) => v.loai === 'boi_canh' && v.bo_set_id)?.bo_set_id ?? null;
  if (id) { const b = ((await db.execute(sql`SELECT * FROM xv_bo_set WHERE id = ${id}`)) as unknown as Row[])[0]; if (b) return { set: { vat: JSON.parse(JSON.stringify(mapBoSet(b).du_lieu.vat ?? [])) }, rieng: false }; }
  return { set: JSON.parse(JSON.stringify(SET_TRONG)), rieng: false };
}
async function phimCuaTap(db: Db, tapId: number): Promise<number | null> {
  const r = (await db.execute(sql`SELECT phim_id FROM xv_tap WHERE id = ${tapId}`)) as unknown as Row[]; return r[0] ? Number(r[0].phim_id) : null;
}
/** cảnh báo vượt trục 180° của shot vừa sửa (so shot trước có mặt bằng) và của shot sau có mặt bằng (so shot này) */
function canhBaoTruc(ds: { c: Canh; mb: MbS2 | null }[], id: number, nv: NhanVat[]): { canh: string[]; sau: string[] } {
  const laNv = (t: string) => nv.some((x) => x.loai === 'nhan_vat' && x.ten.trim().toLowerCase() === t.trim().toLowerCase());
  const i = ds.findIndex((x) => x.c.id === id); if (i < 0) return { canh: [], sau: [] };
  const truoc = [...ds.slice(0, i)].reverse().find((x) => x.mb && !x.mb.qua_truc), sau = ds.slice(i + 1).find((x) => x.mb), me = ds[i]!.mb;
  const a = me && truoc?.mb && !me.qua_truc ? vuotTruc(truoc.mb, me, laNv) : null, b = me && sau?.mb && !sau.mb.qua_truc ? vuotTruc(me, sau.mb, laNv) : null;
  return { canh: a ? [a] : [], sau: b ? [b] : [] };
}

/** DANH SÁCH SHOT cho Studio 2: đúng dsCanh của studio, chỉ thay may_3d bằng mặt bằng Studio 2 (mb_nguon: 's2' đã sửa riêng · 'studio' đang đọc từ
 *  studio · null chưa có) — trình 2D / 3D / liền mạch của Studio 2 đọc một chỗ, không phải biết studio có dựng 3D hay không. */
export async function dsCanhS2(tapId: number): Promise<(Canh & { mb_nguon: 's2' | 'studio' | null; mb_canh_bao?: string[] })[]> {
  const db = getDb(); if (!db || !(await laAdmin())) return [];
  const ds = await dsCanh(tapId);
  const r = (await db.execute(sql`SELECT id, mb_s2 FROM xv_canh WHERE tap_id = ${tapId}`)) as unknown as Row[];
  const mb = new Map(r.map((x) => [Number(x.id), x.mb_s2]));
  return ds.map((c) => { const m = mb.get(c.id); return coMb(m) ? { ...c, may_3d: m, mb_nguon: 's2' as const, mb_canh_bao: canhBaoMb(m, Number(c.phat_s ?? c.thoi_luong_s ?? 4)) } : { ...c, may_3d: coMb(c.may_3d) ? c.may_3d : null, mb_nguon: coMb(c.may_3d) ? 'studio' as const : null }; });
}

/** BỘ SET + KHỐI cho trình mặt bằng Studio 2 (2D vẽ vết chân đồ set, 3D dựng khối): bộ set của tập, khối 3D mọi người / đồ của phim (thiếu thì mặc định) */
export async function docMbS2(tapId: number): Promise<Kq<{ dien: Record<string, unknown>; set: SetS2; setRieng: boolean; sets: Record<string, { ten: string; vat: SetS2['vat']; rieng: boolean }>; khoi: Record<string, Omit<KhoiSet, 'ten'>>; loai: Record<string, string> }>> {
  const db = getDb(); if (!db || !(await laAdmin())) return { ok: false, loi: 'không có quyền' };
  const pid = await phimCuaTap(db, tapId); if (!pid) return { ok: false, loi: 'không thấy tập' };
  const nv = await nvPhim(db, pid), s = await setTap(db, tapId, pid, nv);
  const khoi: Record<string, Omit<KhoiSet, 'ten'>> = {}, loai: Record<string, string> = {};
  nv.forEach((n, i) => { const k = khoiS2(n, i); if (k) { khoi[n.ten] = k; loai[n.ten] = n.loai; } });
  // MỖI BỐI CẢNH MỘT BỘ SET (anh 30/11/2026 "còn bối cảnh thì sao"): shot đứng trong bộ set của bối cảnh gắn ở shot; shot không gắn bối cảnh dùng bộ set chung của tập ('tap')
  const sets: Record<string, { ten: string; vat: SetS2['vat']; rieng: boolean }> = { tap: { ten: 'Bộ set chung của tập', vat: s.set.vat, rieng: s.rieng } };
  for (const b of await setBoiCanh(db, pid)) sets[`bc${b.id}`] = { ten: b.ten, vat: b.vat, rieng: b.rieng };
  const dien = ((((await db.execute(sql`SELECT mb_s2 FROM xv_tap WHERE id = ${tapId}`)) as unknown as Row[])[0]?.mb_s2 as { dien?: Record<string, unknown> } | null)?.dien) ?? {};
  return { ok: true, data: { set: s.set, setRieng: s.rieng, sets, khoi, loai, dien } };
}
/** bộ set Studio 2 của từng bối cảnh trong phim: xv_nhan_vat.mb_s2.vat; chưa có thì chép bộ set studio gắn bối cảnh đó; không có nữa thì một mặt sàn */
async function setBoiCanh(db: Db, phimId: number, chi?: number): Promise<{ id: number; ten: string; mo_ta: string; vat: SetS2['vat']; rieng: boolean }[]> {
  const r = (await db.execute(sql`SELECT v.id, v.ten, v.mo_ta, v.mb_s2, b.du_lieu FROM xv_nhan_vat v LEFT JOIN xv_bo_set b ON b.id = v.bo_set_id
    WHERE v.phim_id = ${phimId} AND v.loai = 'boi_canh' ${chi ? sql`AND v.id = ${chi}` : sql``} ORDER BY v.id`)) as unknown as Row[];
  return r.map((x) => { const m = x.mb_s2 as { vat?: SetS2['vat'] } | null, st = x.du_lieu as { vat?: SetS2['vat'] } | null;
    return { id: Number(x.id), ten: String(x.ten), mo_ta: String(x.mo_ta ?? ''), rieng: Array.isArray(m?.vat), vat: JSON.parse(JSON.stringify(Array.isArray(m?.vat) ? m!.vat : Array.isArray(st?.vat) ? st!.vat : SET_TRONG.vat)) }; });
}
/** ghi bộ set theo khoá: 'tap' = bộ set chung của tập, 'bc<id>' = bộ set của bối cảnh đó (phải thuộc phim của tập) */
async function ghiSet(db: Db, tapId: number, khoa: string, vat: SetS2['vat'], nguoi: string): Promise<{ ok: true } | { ok: false; loi: string }> {
  if (khoa === 'tap') {
    await chupTruoc(db, { bang: 'xv_tap', id: tapId, cot: ['mb_s2'], moTa: 'sửa bộ set Studio 2 của tập', nguoi });
    await db.execute(sql`UPDATE xv_tap SET mb_s2 = coalesce(mb_s2, '{}'::jsonb) || jsonb_build_object('set', ${JSON.stringify({ vat })}::jsonb), updated_at = now() WHERE id = ${tapId}`); return { ok: true };
  }
  const id = Number(/^bc(\d+)$/.exec(khoa)?.[1]), pid = await phimCuaTap(db, tapId);
  const ok = id && pid ? ((await db.execute(sql`SELECT 1 FROM xv_nhan_vat WHERE id = ${id} AND phim_id = ${pid} AND loai = 'boi_canh'`)) as unknown as Row[]).length : 0;
  if (!ok) return { ok: false, loi: 'bối cảnh không thuộc phim này' };
  await chupTruoc(db, { bang: 'xv_nhan_vat', id, cot: ['mb_s2'], moTa: 'sửa bộ set Studio 2 của bối cảnh', nguoi });
  await db.execute(sql`UPDATE xv_nhan_vat SET mb_s2 = coalesce(mb_s2, '{}'::jsonb) || jsonb_build_object('vat', ${JSON.stringify(vat)}::jsonb) WHERE id = ${id}`); return { ok: true };
}

/** TẠO MẶT BẰNG cho các shot chưa có (canhIds rỗng = mọi shot của tập chưa có): người / đồ gắn ở shot, ai đã có chỗ ở shot gần nhất thì đứng y chỗ
 *  đó, máy lùi theo cỡ cảnh. Shot đang đọc mặt bằng studio thì chép sang thành của Studio 2. Bộ set của tập chưa có thì chép / dựng sàn. 0đ. */
export async function taoMbS2(tapId: number, canhIds: number[] | null): Promise<Kq<{ so: number }>> {
  const db = getDb(), me = await getCurrentUser(); if (!db || !me || !(await laAdmin())) return { ok: false, loi: 'không có quyền' };
  const pid = await phimCuaTap(db, tapId); if (!pid) return { ok: false, loi: 'không thấy tập' };
  const nv = await nvPhim(db, pid), ds = await shotTap(db, tapId);
  const muc = new Set((canhIds ?? []).map(Number)), lam = ds.filter((x) => !x.rieng && (!muc.size || muc.has(x.c.id)));
  if (!lam.length) return { ok: true, data: { so: 0 } };
  const s = await setTap(db, tapId, pid, nv);
  if (!s.rieng) await db.execute(sql`UPDATE xv_tap SET mb_s2 = coalesce(mb_s2, '{}'::jsonb) || jsonb_build_object('set', ${JSON.stringify(s.set)}::jsonb), updated_at = now() WHERE id = ${tapId}`);
  let so = 0;
  for (const x of lam) {
    const k = ds.indexOf(x);
    const gan = (ten: string) => { const g = ds.map((y, j) => ({ y, d: j < k ? k - j - 0.5 : j - k })).filter(({ y }) => y !== x && y.mb?.vi_tri?.some((v) => v.ten === ten)).sort((a, b) => a.d - b.d)[0];
      return g ? g.y.mb!.vi_tri.find((v) => v.ten === ten)! : null; };
    const m = x.mb ? JSON.parse(JSON.stringify(x.mb)) as MbS2 : mbMoi(x.c, nv, gan);
    await chupTruoc(db, { bang: 'xv_canh', id: x.c.id, cot: ['mb_s2'], moTa: 'tạo mặt bằng Studio 2', nguoi: me.email ?? '' });
    await db.execute(sql`UPDATE xv_canh SET mb_s2 = ${JSON.stringify(m)}::jsonb, updated_at = now() WHERE id = ${x.c.id}`);
    x.mb = m; x.rieng = true; so++;
  }
  return { ok: true, data: { so } };
}

/** mặt bằng Studio 2 hiện hành của một shot (chép từ studio nếu chưa có riêng) */
async function mbCua(db: Db, canhId: number): Promise<{ c: Canh; m: MbS2 | null } | null> {
  const r = ((await db.execute(sql`SELECT * FROM xv_canh WHERE id = ${canhId}`)) as unknown as Row[])[0]; if (!r) return null;
  const c = mapCanh(r); return { c, m: coMb(r.mb_s2) ? (r.mb_s2 as MbS2) : coMb(c.may_3d) ? JSON.parse(JSON.stringify(c.may_3d)) : null };
}

/** SỬA MẶT BẰNG (kéo máy / điểm ngắm / người / hướng thân, gõ ống kính / cao / nghiêng) — ghi xv_canh.mb_s2, trả mặt bằng mới + cảnh báo vượt trục. 0đ. */
export async function luuMbS2(canhId: number, patch: PatchMb): Promise<Kq<{ may_3d: MbS2; canh: string[]; sau: string[]; gioi_han: string[] }>> {
  const db = getDb(), me = await getCurrentUser(); if (!db || !me || !(await laAdmin())) return { ok: false, loi: 'không có quyền' };
  const x = await mbCua(db, canhId); if (!x) return { ok: false, loi: 'không thấy cảnh' };
  if (!x.m) return { ok: false, loi: 'cảnh này chưa có mặt bằng — bấm "Tạo mặt bằng" ở widget Mặt bằng' };
  const p = apPatch(x.m, patch); if (!p.ok) return p;
  await chupTruoc(db, { bang: 'xv_canh', id: canhId, cot: ['mb_s2'], moTa: 'sửa mặt bằng Studio 2', nguoi: me.email ?? '' });
  await db.execute(sql`UPDATE xv_canh SET mb_s2 = ${JSON.stringify(p.m)}::jsonb, updated_at = now() WHERE id = ${canhId}`);
  const pid = await phimCuaTap(db, x.c.tap_id), nv = await nvPhim(db, pid ?? 0);
  // chỉ CẢNH BÁO chỗ lệch xa mức thường, không chặn (phim viễn tưởng)
  return { ok: true, data: { may_3d: p.m, gioi_han: canhBaoMb(p.m, Number(x.c.phat_s ?? x.c.thoi_luong_s ?? 4)), ...canhBaoTruc(await shotTap(db, x.c.tap_id), canhId, nv) } };
}

/** THÊM / BỎ một người hoặc đồ của shot: một lần ghi cho danh sách của shot (xv_canh.nhan_vat) và mặt bằng Studio 2 (mb_s2.vi_tri). Thêm: đứng
 *  y chỗ ở shot gần nhất có người / đồ đó, chưa có thì cạnh điểm ngắm. Bỏ: gỡ khỏi mặt bằng + mọi chỗ trỏ tên đó (cầm, nhìn, khung). 0đ. */
export async function nvMbS2(canhId: number, nvId: number, co: boolean): Promise<Kq<{ nhan_vat: (number | string)[]; may_3d: MbS2 | null; canh: string[]; sau: string[] }>> {
  const db = getDb(), me = await getCurrentUser(); if (!db || !me || !(await laAdmin())) return { ok: false, loi: 'không có quyền' };
  const x = await mbCua(db, canhId); if (!x) return { ok: false, loi: 'không thấy cảnh' };
  const pid = await phimCuaTap(db, x.c.tap_id) ?? 0, nv = await nvPhim(db, pid), n = nv.find((v) => v.id === Number(nvId));
  if (!n) return { ok: false, loi: 'nhân vật / đồ vật không thuộc phim này' };
  const laCua = (v: unknown) => Number(v) === n.id || v === n.ten, cu = Array.isArray(x.c.nhan_vat) ? x.c.nhan_vat : [];
  const nvMoi = co ? (cu.some(laCua) ? cu : [...cu, n.id]) : cu.filter((v) => !laCua(v));
  let m = x.m ? JSON.parse(JSON.stringify(x.m)) as MbS2 : null;
  if (m && (laNguoiNv(n) || laDoNv(n))) {
    m.vi_tri = Array.isArray(m.vi_tri) ? m.vi_tri : [];
    const coSan = m.vi_tri.some((v) => v.ten === n.ten);
    if (co && !coSan) {
      const ds = await shotTap(db, x.c.tap_id), k = ds.findIndex((y) => y.c.id === canhId);
      const gan = ds.map((y, j) => ({ y, d: j < k ? k - j - 0.5 : j - k })).filter(({ y }) => y.c.id !== canhId && y.mb?.vi_tri?.some((v) => v.ten === n.ten)).sort((a, b) => a.d - b.d)[0];
      const mau = gan ? gan.y.mb!.vi_tri.find((v) => v.ten === n.ten)! : null;
      const [nx = 0, ny = 0] = m.nhin, [dx = 0, dy = 0] = m.dat, L = Math.hypot(nx - dx, ny - dy) || 1, lech = 60 * m.vi_tri.length;
      m.vi_tri.push(mau ? { ten: n.ten, tam: [...mau.tam], huong: mau.huong ?? 0 }
        : { ten: n.ten, tam: [Math.round(nx - ((ny - dy) / L) * lech), Math.round(ny + ((nx - dx) / L) * lech), 0], huong: Math.round((Math.atan2(dx - nx, -(dy - ny)) * 180) / Math.PI + 360) % 360 });
    } else if (!co && coSan) {
      const tam = m.vi_tri.find((v) => v.ten === n.ten)!.tam;
      m.vi_tri = m.vi_tri.filter((v) => v.ten !== n.ten).map((v) => { const o = { ...v }; if (o.cam === n.ten) { delete o.cam; o.tam = [tam[0]!, tam[1]!, 0]; } if (o.doan?.some((d) => d.cha === n.ten)) { o.doan = o.doan.filter((d) => d.cha !== n.ten); if (!o.doan.length) delete o.doan; o.tam = [tam[0]!, tam[1]!, 0]; } if (o.nhin_ai === n.ten) delete o.nhin_ai; if (o.nhin_ai_den === n.ten) delete o.nhin_ai_den; return o; });
      if (Array.isArray(m.khung)) { m.khung = m.khung.filter((t) => t !== n.ten); if (!m.khung.length) delete m.khung; }
      if (m.nham === n.ten) delete m.nham; if (m.chuyen_toi === n.ten) delete m.chuyen_toi;
    }
  }
  await chupTruoc(db, { bang: 'xv_canh', id: canhId, cot: ['nhan_vat', 'mb_s2'], moTa: `${co ? 'thêm' : 'bỏ'} ${n.ten} ${co ? 'vào' : 'khỏi'} shot — danh sách + mặt bằng Studio 2`, nguoi: me.email ?? '' });
  await db.execute(sql`UPDATE xv_canh SET nhan_vat = ${JSON.stringify(nvMoi)}::jsonb, mb_s2 = ${m ? JSON.stringify(m) : null}::jsonb, updated_at = now() WHERE id = ${canhId}`);
  return { ok: true, data: { nhan_vat: nvMoi, may_3d: m, ...(m ? canhBaoTruc(await shotTap(db, x.c.tap_id), canhId, nv) : { canh: [], sau: [] }) } };
}

/** LƯU BỘ SET của tập (thêm / dời / co giãn / xoay / đổi màu / xoá đồ cố định) — ghi xv_tap.mb_s2.set. 0đ. */
export async function luuSetS2(tapId: number, vat: unknown, khoa = 'tap'): Promise<Kq<{ set: SetS2 }>> {
  const db = getDb(), me = await getCurrentUser(); if (!db || !me || !(await laAdmin())) return { ok: false, loi: 'không có quyền' };
  if (!(await phimCuaTap(db, tapId))) return { ok: false, loi: 'không thấy tập' };
  const s = sachSet(vat); if (!s.ok) return s;
  const g = await ghiSet(db, tapId, String(khoa || 'tap'), s.vat, me.email ?? ''); if (!g.ok) return g;
  return { ok: true, data: { set: { vat: s.vat } } };
}

/** MÁY DỰNG BỘ SET từ tên + mô tả bối cảnh (anh 30/11/2026: khung animatic phải thấy bối cảnh): AI rẻ trả 8–24 khối (nền, tường, nhà, đồ lớn) theo cm quanh
 *  chỗ nhân vật đứng (gốc 0,0; máy thường ở phía −y). Ghi vào bộ set của bối cảnh, sửa tiếp bằng tay trên mặt bằng. ~0,01¢ một lượt. */
export async function goiYSetS2(tapId: number, khoa: string): Promise<Kq<{ set: SetS2 }>> {
  const db = getDb(), me = await getCurrentUser(); if (!db || !me || !(await laAdmin())) return { ok: false, loi: 'không có quyền' };
  const pid = await phimCuaTap(db, tapId); if (!pid) return { ok: false, loi: 'không thấy tập' };
  const id = Number(/^bc(\d+)$/.exec(String(khoa))?.[1]), b = id ? (await setBoiCanh(db, pid, id))[0] : null;
  const t = ((await db.execute(sql`SELECT kich_ban, brief FROM xv_tap WHERE id = ${tapId}`)) as unknown as Row[])[0];
  const ten = b?.ten ?? 'bối cảnh chung của tập', mo = b?.mo_ta || String(t?.brief ?? '').slice(0, 600);
  const VAT = z.object({ ten: z.string(), co: z.array(z.number()), tam: z.array(z.number()), mau: z.string(), xoay: z.number().optional(), nen: z.boolean().optional() });
  const r = await sinhJson({ schema: z.object({ vat: z.array(VAT) }), max_tokens: 2500, ten: 'bo-set-s2',
    system: 'Bạn dựng BỘ SET xám (khối hộp) cho một bối cảnh phim để dàn cảnh. Toạ độ cm: x sang phải, y đi sâu vào cảnh (máy quay thường đứng ở y âm nhìn về y dương), z hướng lên; tam = [x, y, z] là TÂM ĐÁY khối (z = 0 là mặt đất), co = [rộng x, sâu y, cao z]. Nhân vật đứng quanh gốc (0, 0) trong vùng ±300 cm — KHÔNG đặt khối đè lên vùng x ±150, y −150..+150. Trả 8–24 khối: một mặt nền (nen: true, cao 2) phủ ~2000×2000, rồi tường / mặt tiền nhà / vỉa hè / cột đèn / đồ lớn đặc trưng của bối cảnh, phía sau và hai bên nhân vật (y dương, x hai phía) để khung máy thấy bối cảnh. Màu hex #rrggbb đúng chất liệu (tuyết trắng xám, gạch nâu đỏ, gỗ…). Tên khối tiếng Việt có dấu, ngắn.',
    user: `Bối cảnh: ${ten}\nMô tả: ${mo || '(không có — suy từ tên)'}\nĐoạn kịch bản có bối cảnh này:\n${String(t?.kich_ban ?? '').slice(0, 1500)}`,
    kiem: (d) => (d.vat.length < 4 ? 'quá ít khối' : null) });
  if (!r.ok) return r;
  await ghiTienChu(db, pid, `Máy dựng bộ set · ${ten}`, r.model, r.tokens);
  const s = sachSet(r.data.vat.map((v) => ({ ...v, hinh: 'hop' }))); if (!s.ok) return s;
  const g = await ghiSet(db, tapId, id ? `bc${id}` : 'tap', s.vat, me.email ?? ''); if (!g.ok) return g;
  return { ok: true, data: { set: { vat: s.vat } } };
}

/** HOÀN TÁC / LÀM LẠI trên mặt bằng (anh 01/12/2026 "thêm undo, redo nếu thay đổi gì trong đó"): ghi lại NGUYÊN mặt bằng Studio 2 của shot (và danh sách
 *  người / đồ / bối cảnh của shot khi lượt đó thêm bớt) về bản trang đã giữ trước / sau lượt sửa. Không đụng may_3d của studio. 0đ. */
export async function datMbS2(canhId: number, mb: unknown, nhanVat?: unknown): Promise<Kq<{ may_3d: MbS2 | null; nhan_vat: (number | string)[] }>> {
  const db = getDb(), me = await getCurrentUser(); if (!db || !me || !(await laAdmin())) return { ok: false, loi: 'không có quyền' };
  const x = await mbCua(db, canhId); if (!x) return { ok: false, loi: 'không thấy cảnh' };
  if (mb != null && !coMb(mb)) return { ok: false, loi: 'mặt bằng gửi lên hỏng (thiếu máy / điểm ngắm)' };
  const chu = mb == null ? null : JSON.stringify(mb); if (chu && chu.length > 300000) return { ok: false, loi: 'mặt bằng quá lớn' };
  const nv = nhanVat == null ? null : Array.isArray(nhanVat) && nhanVat.length <= 200 && nhanVat.every((v) => typeof v === 'number' || typeof v === 'string') ? nhanVat as (number | string)[] : undefined;
  if (nv === undefined) return { ok: false, loi: 'danh sách người / đồ gửi lên hỏng' };
  await chupTruoc(db, { bang: 'xv_canh', id: canhId, cot: nv ? ['mb_s2', 'nhan_vat'] : ['mb_s2'], moTa: 'hoàn tác / làm lại mặt bằng Studio 2', nguoi: me.email ?? '' });
  if (nv) await db.execute(sql`UPDATE xv_canh SET mb_s2 = ${chu}::jsonb, nhan_vat = ${JSON.stringify(nv)}::jsonb, updated_at = now() WHERE id = ${canhId}`);
  else await db.execute(sql`UPDATE xv_canh SET mb_s2 = ${chu}::jsonb, updated_at = now() WHERE id = ${canhId}`);
  return { ok: true, data: { may_3d: mb == null ? null : (JSON.parse(chu!) as MbS2), nhan_vat: nv ?? (Array.isArray(x.c.nhan_vat) ? x.c.nhan_vat : []) } };
}

/** GÓC NHÌN của shot (anh 01/12/2026: "view từng shot phải lưu theo phim, F5 hay mở lại không bị đổi"): ghi mb_s2.xem = { d3: { p, t } máy xem 3D, d2: { cx, cy, u } khung 2D }.
 *  Chỉ là cách nhìn, không phải nội dung shot → không chụp sổ hoàn tác. 0đ. */
export async function luuXemS2(canhId: number, xem: unknown): Promise<Kq<null>> {
  const db = getDb(); if (!db || !(await laAdmin())) return { ok: false, loi: 'không có quyền' };
  const x = (xem ?? {}) as { d3?: { p?: unknown; t?: unknown }; d2?: { cx?: unknown; cy?: unknown; u?: unknown } }, n = (v: unknown) => Number.isFinite(Number(v));
  const d3 = x.d3 && Array.isArray(x.d3.p) && Array.isArray(x.d3.t) && x.d3.p.length === 3 && x.d3.t.length === 3 && [...x.d3.p, ...x.d3.t].every(n) ? { p: x.d3.p.map(Number), t: x.d3.t.map(Number) } : null;
  const d2 = x.d2 && n(x.d2.cx) && n(x.d2.cy) && n(x.d2.u) && Number(x.d2.u) > 0 ? { cx: Number(x.d2.cx), cy: Number(x.d2.cy), u: Number(x.d2.u) } : null;
  if (!d3 && !d2) return { ok: false, loi: 'góc nhìn gửi lên hỏng' };
  await db.execute(sql`UPDATE xv_canh SET mb_s2 = jsonb_set(mb_s2, '{xem}', coalesce(mb_s2->'xem', '{}'::jsonb) || ${JSON.stringify({ ...(d3 ? { d3 } : {}), ...(d2 ? { d2 } : {}) })}::jsonb) WHERE id = ${canhId} AND mb_s2 IS NOT NULL`);
  return { ok: true, data: null };
}

/** LỆNH AI ĐIỀU KHIỂN MẶT BẰNG (anh 01/12/2026 "phần chat AI hãy hỗ trợ việc điều khiển thiết lập trong 3D này"): câu tự nhiên → danh sách thao tác trên mặt bằng
 *  của shot (máy, người, hướng, đích nhìn, đầu / cuối, chuyển động máy, thêm bớt người, bối cảnh, đồ set). Máy chủ chỉ HIỂU câu; trang áp từng thao tác qua đúng
 *  đường sửa tay (luuMbS2 / nvMbS2 / luuSetS2) nên mọi việc AI làm đều có trong sổ hoàn tác ↶. AI rẻ, ~0,01¢ một câu. */
export async function lenhMbS2(canhId: number, cau: string, luc: 'dau' | 'ket' = 'dau', lichSu: { ai: string; chu: string }[] = []): Promise<Kq<{ tra_loi: string; thao_tac: unknown[] }>> {
  const db = getDb(), me = await getCurrentUser(); if (!db || !me || !(await laAdmin())) return { ok: false, loi: 'không có quyền' };
  const hoi = String(cau ?? '').trim().slice(0, 1200); if (!hoi) return { ok: false, loi: 'chưa có câu lệnh' };
  const x = await mbCua(db, canhId); if (!x) return { ok: false, loi: 'không thấy cảnh' };
  const pid = await phimCuaTap(db, x.c.tap_id) ?? 0, nv = await nvPhim(db, pid), sets = await setBoiCanh(db, pid);
  const bcShot = (x.c.nhan_vat ?? []).map((v) => nv.find((n) => n.id === Number(v) || n.ten === String(v))).find((n) => n?.loai === 'boi_canh');
  const vat = bcShot ? sets.find((b) => b.id === bcShot.id)?.vat ?? [] : (await setTap(db, x.c.tap_id, pid, nv)).set.vat;
  const m = x.m, r2 = (n: number) => Math.round(n * 100) / 100;
  const ngCanh = { canh: { so: Math.round(Number(x.c.thu_tu)), ten: x.c.canh, hanh_dong: x.c.hanh_dong_vi || x.c.hanh_dong, co_canh: x.c.ky_thuat?.co_canh ?? '', goc: x.c.ky_thuat?.goc ?? '', bang_luc: luc },
    mat_bang: m ? { may: { dat: m.dat, nhin: m.nhin, ong_kinh: m.ong_kinh, dat_den: (m as MbS2).dat_den ?? null, nhin_den: (m as MbS2).nhin_den ?? null, chuyen_may: (m as MbS2).chuyen_may ?? '', nham: (m as { nham?: string }).nham ?? '', nham_tu: (m as { nham_tu?: number }).nham_tu ?? 0, khoa: (m as MbS2).khoa ?? [] },
      nguoi_do: (m.vi_tri ?? []).map((v) => ({ ten: v.ten, tam: v.tam, huong: v.huong ?? 0, mat_quay_ve: [r2(Math.sin(((v.huong ?? 0) * Math.PI) / 180)), r2(-Math.cos(((v.huong ?? 0) * Math.PI) / 180))], den: v.den ?? null, huong_den: v.huong_den ?? null, nhin_ai: v.nhin_ai ?? '', nhin_ai_den: v.nhin_ai_den ?? '', cam: v.cam ?? '', doan: (v as { doan?: unknown }).doan ?? [] })) } : null,
    canh_bao_bat_thuong: m ? canhBaoMb(m as MbS2, Number(x.c.phat_s ?? x.c.thoi_luong_s ?? 4)) : [], thoi_luong_s: Number(x.c.phat_s ?? x.c.thoi_luong_s ?? 4),
    boi_canh: bcShot?.ten ?? '(chung của tập)', do_set: vat.slice(0, 80).map((v) => ({ ten: v.ten, tam: 'tam' in v ? v.tam : (v as { goc?: number[] }).goc, co: 'co' in v ? v.co : null })),
    thanh_phan_cua_phim: nv.filter((n) => ['nhan_vat', 'dao_cu', 'san_pham', 'boi_canh'].includes(n.loai)).slice(0, 60).map((n) => ({ ten: n.ten, loai: n.loai })) };
  const OP = z.object({ loai: z.enum(['kieu_may', 'can_mat', 'quanh', 'qua_vai', 'hai_nguoi', 'theo_nguoi', 'dung_canh', 'quay_ve_may', 'may', 'nguoi', 'chuyen_may', 'them', 'bo', 'boi_canh', 'set_them', 'set_sua', 'set_xoa', 'gan']), ten: z.string(), ten2: z.string(), goc: z.number(), luc: z.enum(['dau', 'ket']), khoang: z.number(),
    tam: z.array(z.number()), cao: z.number(), nhin: z.array(z.number()), ong_kinh: z.number(), huong: z.number(), nhin_ai: z.string(), kieu: z.string(), co: z.array(z.number()), mau: z.string(), xoay: z.number(), u: z.number(), giu: z.boolean(), u2: z.number(), diem: z.array(z.string()), bam: z.boolean(), tt: z.string() });
  const r = await sinhJson({ schema: z.object({ tra_loi: z.string(), thao_tac: z.array(OP) }), max_tokens: 6000, ten: 'lenh-mat-bang-s2', model: 'claude-sonnet-5-5',   // haiku đọc sai không gian ("từ trên cao" ra máy 33 cm, 01/12/2026)

    system: `Bạn điều khiển MẶT BẰNG dàn cảnh của một shot phim (Studio 2). Toạ độ cm: x sang phải, y đi sâu (máy thường ở y âm nhìn về y dương), z lên; mặt đất z = 0. Hướng người (huong, độ): 0 = quay mặt về phía y âm (về phía máy thường đứng), 90 = nhìn sang phải (+x), 180 = quay lưng, 270 = nhìn sang trái. Mỗi shot có lúc ĐẦU và lúc CUỐI: máy / người có thể ở chỗ khác lúc cuối (đi, chạy, máy dolly).
Trả danh sách thao_tac, mỗi thao tác điền đủ mọi trường (không dùng thì: chuỗi rỗng, mảng rỗng, số -1; ong_kinh / cao / khoang = 0 là không đổi / mặc định):
- can_mat: MÁY NHÌN THẲNG MẶT một người (trang tự tính bằng hình học: máy đứng trước mặt người theo hướng mặt, ngang tầm đầu, điểm ngắm vào đầu) — ten = người, khoang = khoảng cách cm (đặc tả 60, cận 110, trung cận 170, trung 260), cao = độ cao máy (0 = ngang tầm mắt; muốn nhìn từ trên xuống thì cao > tầm đầu), luc. LUÔN dùng can_mat cho "thấy mặt / cận mặt / tiến tới mặt / chiếu vào mặt ai", KHÔNG tự tính toạ độ máy bằng thao tác may.
- quanh: máy QUANH một người theo góc so với MẶT người đó (trang tự tính) — ten = người, goc = độ (0 chính diện, 45 = ¾ bên phải người, -45 = ¾ bên trái, 90 / -90 ngang, 180 sau lưng), khoang = cm, cao = độ cao máy (0 = tầm mắt). Dùng cho "góc ¾", "nhìn nghiêng", "sau lưng", "góc thấp / cao quanh ai".
- qua_vai: máy SAU VAI người ten nhìn người ten2 (over-the-shoulder), trang tự tính; khoang = khoảng lùi sau vai (0 = 60 cm).
- hai_nguoi: một khung thu CẢ HAI người ten và ten2 (two-shot), máy đứng vuông góc đường nối hai người, khoang = cm (0 = tự tính đủ thu hai người), cao.
- theo_nguoi: máy ĐI THEO người ten trong shot (máy lúc cuối = máy lúc đầu + quãng người đi), cần người có chỗ kết.
- dung_canh: đặt người ten đứng cạnh ten2 (người hoặc đồ set), khoang = cm cách (0 = 70), goc = phía (90 bên phải ten2 nhìn từ máy, -90 bên trái, 0 phía trước, 180 phía sau), luc.
KHOÁ GIỮA SHOT (keyframe): mọi thao tác đặt máy (can_mat, quanh, qua_vai, hai_nguoi, may) nhận thêm u = mốc trong shot (0,1 không dùng; 0.6 = ở 60% thời lượng) → máy tới đúng chỗ đó ở mốc u, đường máy đi CONG qua các khoá; giu = true → máy DỪNG ở đó tới hết shot. Câu kiểu "máy chạy tới gần mặt X rồi dừng lại một lúc mới hết shot" = can_mat ten X, u 0.6 (dừng càng lâu u càng nhỏ, "một lúc" ≈ 0.6), giu true; "máy lượn cong sang trái rồi tới…" = may với u 0.5 đặt chỗ lệch sang bên + thao tác đích ở luc ket. Câu kiểu "xem toàn cảnh / khung cảnh trước N giây rồi mới tiến tới X" = may luc dau đặt máy toàn cảnh với nhin là điểm giữa khung cảnh (KHÔNG nhin_ai, KHÔNG nhắm người), rồi may với u = N / thoi_luong_s, tam + cao + nhin y hệt lúc đầu (máy đứng yên N giây), rồi thao tác tới X ở luc ket. Không dùng khoá thì u = -1, giu = false. may.khoa trong ngữ cảnh là các khoá đang có.
ƯU TIÊN các thao tác hình học trên (can_mat, quanh, qua_vai, hai_nguoi, theo_nguoi, dung_canh, quay_ve_may) — chỉ dùng may / nguoi với toạ độ tự tính khi không thao tác nào khớp.
- quay_ve_may: xoay người ten quay mặt về phía máy quay ở lúc luc (trang tự tính góc). Dùng khi câu bảo người quay về phía máy / nhìn vào máy.
- kieu_may: áp MỘT kiểu máy có tên trong thư viện kiểu máy — kieu = key, ten = nhân vật chính. Key: thiet_lap (toàn cảnh giới thiệu / establishing tĩnh), cau_xuong (cẩu hạ vào cảnh / crane down establishing), xoay_cham (bullet-time quét 180° quanh khoảnh khắc đỉnh), giat_vao (crash zoom lao vút vào mặt), bam_bay (bám theo người đang bay), nguoc_hung (máy sát đất ngước nhìn người hùng), pov_di (máy là mắt nhân vật đi theo đường), tu_tren_xuong (treo trên đầu nhìn thẳng xuống, xoay), qua_tien_canh (trượt ngang qua tiền cảnh), lia_nhanh (whip pan vụt sang chỗ khác), nghieng_len (ngắm từ chân lên mặt), cam_tay_run (máy cầm tay rung), drone_lui (flycam lùi lên cao), lo_dien (lướt cảnh rồi bắt lấy nhân vật / reveal pick-up follow), day_vao_mo (toàn cảnh rồi đẩy vào), theo_sau (theo sau lưng / follow), dan_truoc (lùi trước mặt / leading), truot_canh (trượt song song / trucking), vong_cung (arc), day_cham (đẩy chậm vào mặt / push-in), tinh (máy đứng yên / static), lui_ra (lùi ra hé lộ / pull-out), cau_len (cẩu lên xa dần / crane up). Câu gọi tên một kiểu (tiếng Việt hay tên ngành) hoặc tả đúng một kiểu = dùng kieu_may, KHÔNG tự ghép bằng may / khoá.
- may: đặt máy quay — tam = [x, y] chỗ máy (cao = độ cao máy cm, 0 = giữ), nhin = [x, y, z] điểm ngắm, ong_kinh mm; luc = 'dau' hoặc 'ket' (lúc cuối = máy di chuyển tới đó). nhin_ai = tên người / đồ → ĐIỂM NGẮM BÁM người đó suốt shot (người vẫn đi, máy nhìn theo; '-' = thôi bám). Câu "máy nhìn theo / bám / khoá ngắm vào X" = may với nhin_ai X, các trường khác để trống. Có u (0..1) đi kèm nhin_ai = chỉ BẮT ĐẦU bám từ mốc u (pick-up / reveal: máy trôi qua khung cảnh rồi bắt được X và theo luôn): câu "máy lướt cảnh một lúc rồi bắt lấy X và đi theo" = may luc dau toàn cảnh, may u 0.4 (máy trôi chậm sang chỗ khác, nhin vào khung cảnh), may nhin_ai X u 0.5, rồi theo_nguoi X.
- nguoi: đặt người / đồ có trên mặt bằng — ten, tam = [x, y] chỗ đứng (rỗng = giữ), huong (độ, -1 = giữ), nhin_ai = tên người / đồ / đồ set mà người đó nhìn ('' = không đổi, '-' = thôi nhìn), luc.
- chuyen_may: kieu ∈ day_vao, keo_ra, lia_trai, lia_phai, nghieng_len, nghieng_xuong, truot_trai, truot_phai, theo, vong, cau_len, cau_xuong, zoom_vao, zoom_ra, cam_tay, '' (đứng yên).
- gan: GẮN vật ten vào ten2 (người hoặc đồ) trong khoảng u → u2 của shot (0..1, u2 = 1 là tới hết shot): diem = các mã điểm trên ten2 theo thứ tự đi qua — người: hai_tay (ÔM / BƯNG / ĐƯA bằng hai tay: đồ trước ngực, hai tay tự vươn tới), tay_p, tay_t, cang_tay_p, cang_tay_t, bap_tay_p, bap_tay_t, nguc, bung, hong, co, dau, dui_p, dui_t, cang_chan_p, cang_chan_t, ban_chan_p, ban_chan_t; đồ: tren, tam, trong. Mỗi mã có thể kèm mặt sau dấu ':' (truoc, sau, trai, phai, tren, duoi — vd 'bap_tay_p:tren', 'nguc:sau' = lưng). bam = true khi vật BÒ / ĐẬU trên mặt (côn trùng, giọt nước, chiếc lá), false khi CẦM trong tay / đặt vào. tt = 'ngoai' (hiện), 'trong' (đã chui vào áo / túi / hộp — ẩn), 'lo' (thò một phần ra). Câu nhiều chặng ("con bọ bò từ tay lên vai rồi chui vào cổ áo") = nhiều thao tác gan nối nhau (u2 chặng trước = u chặng sau), chặng chui vào là gan diem ['co'] hoặc ['nguc'] với tt 'trong'. "X cầm Y" = gan ten Y, ten2 X, diem ['tay_p'], bam false. "X ôm / bưng / cầm hai tay Y" = diem ['hai_tay'], bam false. Thao tác KHÁC gan thì để u2 0, diem [], bam false, tt ''.
- them / bo: thêm vào cảnh / bỏ khỏi cảnh một thành phần CÓ trong thanh_phan_cua_phim (ten đúng như danh sách).
- boi_canh: đổi bối cảnh của shot — ten = tên bối cảnh trong thanh_phan_cua_phim ('' = chung của tập).
- set_them: thêm khối vào bộ set — ten, co = [rộng, sâu, cao], tam = [x, y, z đáy], mau #rrggbb, xoay độ. set_sua: sửa khối có tên ten (trường nào -1 / rỗng thì giữ). set_xoa: xoá khối tên ten.
Tính toạ độ từ mặt bằng hiện có. Cỡ cảnh = khoảng cách máy tới chủ thể: đặc tả ~70, cận ~120, trung ~260, toàn cảnh ≥ 500–800 cm. "Từ trên cao / nhìn xuống" = máy cao ≥ 250 cm (cao 400–600 nếu toàn cảnh từ trên cao), điểm ngắm ở chủ thể (z ~100–140) để máy chúc xuống; "từ dưới lên" = máy cao 30–60 cm. Máy đi trong shot ("từ A dần vào B") = luc 'dau' đặt máy ở A, luc 'ket' đặt máy ở B (điền tam + cao + nhin cho CẢ HAI lúc), và một thao tác chuyen_may đúng kiểu. Câu nhắc "shot N / cảnh N" là đúng shot đang đưa. MẶT người quay về hướng mat_quay_ve = (dx, dy) (vector đơn vị trên sàn): muốn THẤY MẶT / cận mặt / tiến tới mặt ai thì máy phải đứng PHÍA TRƯỚC mặt người đó: máy = chỗ người + mat_quay_ve × khoảng cách (cận ~100–130 cm), điểm ngắm = đầu người (z ≈ 150 người lớn, ≈ 110 trẻ em); không đặt máy sau gáy hay ngang vai. Nếu người đang quay lưng / quay ngang so với chỗ máy cần đứng mà câu không cấm xoay người, có thể xoay người (huong) về phía máy thay vì dời máy. canh_bao_bat_thuong = các chỗ lệch xa mức phim người thật: người dùng bảo "sửa / fix cảnh báo", "đưa về bình thường" thì trả thao tác đưa máy / người về hợp lý (máy đi ≤ 150 cm mỗi giây shot, cao 10–600 cm), giữ ý chuyển động (hướng đi) nếu có; người dùng nói phim viễn tưởng / cố ý thì để nguyên. Câu chỉ HỎI (không yêu cầu đổi) thì trả thao_tac rỗng và trả lời. tra_loi: tiếng Việt có dấu, 1–3 câu, nói đã làm gì.`,
    user: `Mặt bằng hiện tại (JSON):\n${JSON.stringify(ngCanh)}\n\n${lichSu.slice(-6).map((l) => `${l.ai === 'nguoi' ? 'Người dùng' : 'Máy'}: ${String(l.chu).slice(0, 300)}`).join('\n')}\nCâu lệnh: ${hoi}` });
  if (!r.ok) return r;
  await ghiTienChu(db, pid, `Lệnh AI mặt bằng · cảnh ${Math.round(Number(x.c.thu_tu))}`, r.model, r.tokens);
  return { ok: true, data: { tra_loi: r.data.tra_loi, thao_tac: r.data.thao_tac } };
}

/** DIỄN CẢ CẢNH (khuôn master scene — studio2 dien.js, anh 03/12/2026 "làm cho đúng"): ghi bản diễn của một cảnh (xv_tap.mb_s2.dien[khoa]) và CÙNG LÚC
 *  bản xem đã cắt ra của mọi shot trong cảnh (xv_canh.mb_s2.vi_tri) — nguồn gốc là bản diễn cảnh, bản xem của shot là bản tính lại để mọi chỗ đọc shot giữ nguyên.
 *  dien = null: bỏ bản diễn của cảnh (hoàn tác về trước lúc dựng). 0đ. */
export async function luuDienS2(tapId: number, khoa: string, dien: unknown, views: unknown): Promise<Kq<{ so: number }>> {
  const db = getDb(), me = await getCurrentUser(); if (!db || !me || !(await laAdmin())) return { ok: false, loi: 'không có quyền' };
  const k = String(khoa ?? '').slice(0, 200); if (!k) return { ok: false, loi: 'thiếu khoá cảnh' };
  const chu = dien == null ? null : JSON.stringify(dien); if (chu && (chu.length > 400000 || !Array.isArray((dien as { vi_tri?: unknown }).vi_tri))) return { ok: false, loi: 'bản diễn cảnh hỏng hoặc quá lớn' };
  const vs = (views && typeof views === 'object' ? Object.entries(views as Record<string, unknown>) : []).slice(0, 80);
  for (const [id, vt] of vs) if (!Number(id) || !Array.isArray(vt) || vt.length > 60 || (vt as { ten?: unknown; tam?: unknown }[]).some((v) => typeof v?.ten !== 'string' || !Array.isArray(v?.tam))) return { ok: false, loi: `bản xem của shot ${id} hỏng` };
  const ids = vs.map(([id]) => Number(id)), cua = ids.length ? ((await db.execute(sql`SELECT id FROM xv_canh WHERE tap_id = ${tapId} AND id IN (${sql.join(ids.map((i) => sql`${i}`), sql`, `)})`)) as unknown as Row[]).map((r) => Number(r.id)) : [];
  if (cua.length !== ids.length) return { ok: false, loi: 'có shot không thuộc tập này' };
  await chupTruoc(db, { bang: 'xv_tap', id: tapId, cot: ['mb_s2'], moTa: `diễn cả cảnh "${k}" (Studio 2)`, nguoi: me.email ?? '' });
  await db.execute(chu == null ? sql`UPDATE xv_tap SET mb_s2 = coalesce(mb_s2, '{}'::jsonb) #- ARRAY['dien', ${k}]::text[], updated_at = now() WHERE id = ${tapId}`
    : sql`UPDATE xv_tap SET mb_s2 = jsonb_set(coalesce(mb_s2, '{}'::jsonb) || jsonb_build_object('dien', coalesce(mb_s2->'dien', '{}'::jsonb)), ARRAY['dien', ${k}]::text[], ${chu}::jsonb), updated_at = now() WHERE id = ${tapId}`);
  for (const [id, vt] of vs) { await chupTruoc(db, { bang: 'xv_canh', id: Number(id), cot: ['mb_s2'], moTa: `bản xem của shot theo diễn cả cảnh "${k}"`, nguoi: me.email ?? '' });
    await db.execute(sql`UPDATE xv_canh SET mb_s2 = jsonb_set(mb_s2, '{vi_tri}', ${JSON.stringify(vt)}::jsonb), updated_at = now() WHERE id = ${Number(id)} AND mb_s2 IS NOT NULL`); }
  return { ok: true, data: { so: vs.length } };
}

/** LƯU KẾT QUẢ SOÁT của Studio 2 vào sổ chấm của shot (xv_canh.soat[khoa]) — cùng chỗ studio.on.tc lưu soát clip / máy: mọi điểm chấm của shot nằm một nơi, mở lại vẫn còn.
 *  khoa: 'khung' (soát khung hình theo chuẩn vùng an toàn — studio2 mb-chung.js › soatKhung) */
export async function luuSoatS2(canhId: number, khoa: 'khung', kq: { dat: boolean; loi: string[]; sua?: string[] }): Promise<Kq<true>> {
  const db = getDb(), me = await getCurrentUser(); if (!db || !me || !(await laAdmin())) return { ok: false, loi: 'không có quyền' };
  if (!['khung'].includes(khoa)) return { ok: false, loi: 'khoá soát không hợp lệ' };
  const v = { dat: !!kq?.dat, loi: (Array.isArray(kq?.loi) ? kq.loi : []).map(String).slice(0, 40), ...(Array.isArray(kq?.sua) && kq.sua.length ? { sua: kq.sua.map(String).slice(0, 20) } : {}), luc: new Date().toISOString() };
  await db.execute(sql`UPDATE xv_canh SET soat = jsonb_set(coalesce(soat, '{}'::jsonb), ${`{${khoa}}`}::text[], ${JSON.stringify(v)}::jsonb) WHERE id = ${canhId}`);
  return { ok: true, data: true };
}

/** SỔ ĐIỂM CỦA MỌI SHOT trong tập (anh 04/12/2026 "phải có chỗ lưu mọi điểm số chấm… mọi thứ của mỗi shot giống bên studio.on") — tính bằng ĐÚNG thư viện studio.on dùng,
 *  không chép công thức sang Studio 2: điểm Murch 6 tiêu chí (diem-murch.ts) · điểm prompt + từng lỗi trừ (xv_canh.diem_prompt) · kiểm khung ảnh · soi mặt ·
 *  soát keyframe / clip / máy chấm clip (qc-cam-xuc.ts) · cảm xúc đo được · biểu cảm còn thiếu · soi clip · soát khung (Studio 2) · trung bình Murch theo phân cảnh + cả tập. */
export async function soShotS2(tapId: number): Promise<Kq<{ tieu_chi: Record<string, { ten: string; trong_so: number }>; tap: number | null; canh: Record<string, number>; shot: Record<number, Record<string, unknown>> }>> {
  const db = getDb(); if (!db || !(await laAdmin())) return { ok: false, loi: 'không có quyền' };
  const t = ((await db.execute(sql`SELECT t.phim_id, t.phan_canh, t.khong_gian, p.loai FROM xv_tap t JOIN xv_phim p ON p.id = t.phim_id WHERE t.id = ${tapId}`)) as unknown as Row[])[0]; if (!t) return { ok: false, loi: 'không thấy tập' };
  const [ds, nv, sets] = await Promise.all([dsCanhS2(tapId), nvPhim(db, Number(t.phim_id)), boSetCuaTap(tapId)]);   // dsCanhS2: may_3d = mặt bằng Studio 2 khi có — Murch chấm trục / không gian trên đúng cảnh 3D người dùng dựng
  const { diemMurchTap, diemMurchCanh, TEN_TIEU_CHI, TRONG_SO } = await import('./xuong-video/diem-murch');
  const { soatKeyframe, soatClip, mayClip, camXucDo, thieuBieuCam } = await import('./xuong-video/qc-cam-xuc');
  let murch: Record<number, unknown> = {}, tb: { canh: Record<string, number>; tap: number | null } = { canh: {}, tap: null };
  try { const m = diemMurchTap(ds as never, nv as never, sets.ok ? sets.data : [], { phanCanh: (t.phan_canh as never) ?? [], laQc: t.loai === 'quang_cao', kg: t.khong_gian as never }); murch = m; const c = diemMurchCanh(ds as never, m); tb = { canh: c.canh, tap: c.tap }; } catch { /* thiếu dữ liệu tính Murch: để trống, các điểm đã lưu vẫn hiện */ }
  const shot: Record<number, Record<string, unknown>> = {};
  for (const c of ds as (Canh & Record<string, unknown>)[]) { const x = c as never;
    shot[c.id] = { murch: murch[c.id] ?? null, prompt: c.diem_prompt ?? null, kiem_khung: c.kiem_khung ?? null, soi_mat: c.soi_mat ?? null, soi_clip: c.soi_clip ?? null,
      soat_keyframe: soatKeyframe(x), soat_clip: soatClip(x), may_clip: mayClip(x), cam_xuc: camXucDo(x), thieu_bieu_cam: (() => { try { return thieuBieuCam(x, nv as never); } catch { return []; } })(),
      khung: (c.soat as Record<string, unknown> | null)?.khung ?? null };
  }
  return { ok: true, data: { tieu_chi: Object.fromEntries(Object.entries(TEN_TIEU_CHI).map(([k, ten]) => [k, { ten, trong_so: (TRONG_SO as Record<string, number>)[k] }])), tap: tb.tap, canh: tb.canh, shot } };
}
