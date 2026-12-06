// POST /api/ext/store-concept — sinh.mjs (iMac, xuong-3d/_y-tuong) đẩy ảnh Nano Banana vào nhóm 💡 Concept của store.
// Body: { store_ma, ten, anh_b64, mime?, nguon?='nano', ma, prompt?, ghi? } · ma trùng (store_ma, ma) → bỏ qua, không tải lại.
// GET  ?trang_thai=chon|dang_lam|loi|xong — liệt kê (máy iMac xem hàng).
// PATCH { nhan: true, store_ma? } — máy tu-lam.mjs nhận MỘT concept đang chờ (chon → dang_lam), trả { concept | null }.
// PATCH { id, trang_thai: 'xong'|'loi'|'chon', ket_qua } — máy báo kết quả (link chợ / câu lỗi); 'chon' = trả về hàng.
import { NextRequest, NextResponse } from 'next/server';
import { checkAuth } from '../_auth';
import { doiTrangThai, listConceptTheoTT, luuAnhR2, maConceptDaCo, nhanConcept, themConcept } from '@/lib/store/concept';
import type { NguonConcept, TrangThaiConcept } from '@/lib/store/so-store';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  const denied = await checkAuth(req); if (denied) return denied;
  const b = (await req.json().catch(() => null)) as Record<string, string> | null;
  if (!b?.store_ma || !b.ten || !b.anh_b64) return NextResponse.json({ ok: false, loi: 'thiếu store_ma / ten / anh_b64' }, { status: 400 });
  const nguon = (b.nguon ?? 'nano') as NguonConcept;
  if (!['nano', 'anh', 'url', 'spy'].includes(nguon)) return NextResponse.json({ ok: false, loi: 'nguon lạ' }, { status: 400 });
  try {
    if (b.ma && (await maConceptDaCo(b.store_ma, b.ma))) return NextResponse.json({ ok: true, moi: false, bo_qua: 'đã có' });
    const anh = await luuAnhR2(Buffer.from(b.anh_b64, 'base64'), b.mime || 'image/jpeg');
    const r = await themConcept({ store_ma: b.store_ma, ten: b.ten, anh, nguon, ma: b.ma ?? null, prompt: b.prompt ?? null, ghi: b.ghi ?? null });
    return NextResponse.json({ ok: true, ...r, anh });
  } catch (e) { return NextResponse.json({ ok: false, loi: (e as Error).message }, { status: 500 }); }
}

const TT: TrangThaiConcept[] = ['moi', 'chon', 'dang_lam', 'xong', 'loi', 'bo'];

export async function GET(req: NextRequest) {
  const denied = await checkAuth(req); if (denied) return denied;
  const tt = (new URL(req.url).searchParams.get('trang_thai') ?? 'chon') as TrangThaiConcept;
  if (!TT.includes(tt)) return NextResponse.json({ ok: false, loi: 'trang_thai lạ' }, { status: 400 });
  try { return NextResponse.json({ ok: true, ds: await listConceptTheoTT(tt) }); }
  catch (e) { return NextResponse.json({ ok: false, loi: (e as Error).message }, { status: 500 }); }
}

export async function PATCH(req: NextRequest) {
  const denied = await checkAuth(req); if (denied) return denied;
  const b = (await req.json().catch(() => null)) as { nhan?: boolean; store_ma?: string; id?: number; trang_thai?: TrangThaiConcept; ket_qua?: string } | null;
  try {
    if (b?.nhan) return NextResponse.json({ ok: true, concept: await nhanConcept(b.store_ma ?? null) });
    if (!b?.id || !b.trang_thai || !['xong', 'loi', 'chon', 'dang_lam'].includes(b.trang_thai))
      return NextResponse.json({ ok: false, loi: 'cần { nhan: true } hoặc { id, trang_thai: xong|loi|chon|dang_lam, ket_qua }' }, { status: 400 });
    await doiTrangThai(Number(b.id), b.trang_thai, (b.ket_qua ?? '').slice(0, 1000) || null);
    return NextResponse.json({ ok: true });
  } catch (e) { return NextResponse.json({ ok: false, loi: (e as Error).message }, { status: 500 }); }
}
