'use server';
// 💡 Concept của Store — ba lối thêm tay trên mos2 (ảnh tải lên / dán URL / chọn từ spy) + đổi trạng thái Chọn / Bỏ. Chỉ admin.
import { getCurrentUser } from '@/lib/auth';
import { doiTrangThai, luuAnhR2, taiAnhTuUrl, themConcept } from '@/lib/store/concept';
import type { TrangThaiConcept } from '@/lib/store/so-store';

type KQ = { ok: true; so: number } | { ok: false; loi: string };
const SPY = process.env.SPY_URL || 'http://127.0.0.1:3850';

async function laAdmin() { const me = await getCurrentUser(); return me?.role === 'admin'; }
const tenSach = (t: string, mac: string) => (t.trim() || mac).slice(0, 120);

/** Ảnh đã tải lên R2 qua ImageAttach (mỗi ảnh một concept). */
export async function themConceptAnh(store: string, urls: string[], ten: string): Promise<KQ> {
  if (!(await laAdmin())) return { ok: false, loi: 'chỉ admin được thêm concept' };
  if (!urls.length) return { ok: false, loi: 'chưa có ảnh nào' };
  try {
    for (const [i, u] of urls.entries()) await themConcept({ store_ma: store, ten: tenSach(urls.length > 1 && ten ? `${ten} ${i + 1}` : ten, 'Concept (ảnh tải lên)'), anh: u, nguon: 'anh' });
    return { ok: true, so: urls.length };
  } catch (e) { return { ok: false, loi: (e as Error).message }; }
}

/** Link ảnh ngoài: kéo về R2 (link gốc giữ ở nguon_url). */
export async function themConceptUrl(store: string, url: string, ten: string): Promise<KQ> {
  if (!(await laAdmin())) return { ok: false, loi: 'chỉ admin được thêm concept' };
  try {
    const { buf, mime } = await taiAnhTuUrl(url.trim());
    const anh = await luuAnhR2(buf, mime);
    await themConcept({ store_ma: store, ten: tenSach(ten, 'Concept (từ URL)'), anh, nguon: 'url', nguon_url: url.trim() });
    return { ok: true, so: 1 };
  } catch (e) { return { ok: false, loi: (e as Error).message }; }
}

export type KetQuaSpy = { library_id: string; page_ten: string; anh: string; noi_dung: string };

/** link fbcdn mang hạn ở tham số oe (giờ unix, hệ 16) — quá hạn thì ảnh trả 403, hiện thành khung vỡ */
const conHan = (u: string) => { const m = /[?&]oe=([0-9a-f]+)/i.exec(u); return !m || parseInt(m[1]!, 16) * 1000 > Date.now() + 10 * 60_000; };

/** Tìm QC trong spy (Meta Ad Library đã cào) theo từ khoá — chỉ QC có ảnh CÒN HẠN (kho ảnh bền của spy chỉ giữ QC Ethopex). */
export async function timSpy(q: string): Promise<{ ok: true; ds: KetQuaSpy[] } | { ok: false; loi: string }> {
  if (!(await laAdmin())) return { ok: false, loi: 'chỉ admin' };
  if (!q.trim()) return { ok: true, ds: [] };
  try {
    const r = await fetch(`${SPY}/api/meta?q=${encodeURIComponent(q.trim())}&limit=200`, { signal: AbortSignal.timeout(20_000) });
    if (!r.ok) return { ok: false, loi: `spy trả HTTP ${r.status}` };
    const j = (await r.json()) as { rows?: Array<Record<string, unknown>> };
    const ds = (j.rows ?? []).filter((x) => typeof x.anh === 'string' && x.anh && conHan(x.anh)).slice(0, 36).map((x) => ({
      library_id: String(x.library_id ?? ''), page_ten: String(x.page_ten ?? ''), anh: String(x.anh), noi_dung: String(x.noi_dung ?? '').slice(0, 200) }));
    return { ok: true, ds };
  } catch (e) { return { ok: false, loi: `không gọi được spy: ${(e as Error).message}` }; }
}

/** Một QC spy → concept: ảnh fbcdn hết hạn nên chép về R2 ngay; link Ad Library giữ ở nguon_url. */
export async function themConceptSpy(store: string, x: KetQuaSpy, ten: string): Promise<KQ> {
  if (!(await laAdmin())) return { ok: false, loi: 'chỉ admin được thêm concept' };
  try {
    const { buf, mime } = await taiAnhTuUrl(x.anh);
    const anh = await luuAnhR2(buf, mime);
    await themConcept({ store_ma: store, ten: tenSach(ten, x.page_ten ? `Spy: ${x.page_ten}` : 'Concept từ spy'), anh, nguon: 'spy',
      nguon_url: x.library_id ? `https://www.facebook.com/ads/library/?id=${x.library_id}` : null, ma: x.library_id ? `spy/${x.library_id}` : null, ghi: x.noi_dung || null });
    return { ok: true, so: 1 };
  } catch (e) { return { ok: false, loi: (e as Error).message }; }
}

export async function doiTrangThaiConcept(id: number, tt: TrangThaiConcept): Promise<KQ> {
  if (!(await laAdmin())) return { ok: false, loi: 'chỉ admin' };
  if (!['moi', 'chon', 'bo'].includes(tt)) return { ok: false, loi: 'trạng thái lạ' };
  try { await doiTrangThai(id, tt); return { ok: true, so: 1 }; } catch (e) { return { ok: false, loi: (e as Error).message }; }
}
