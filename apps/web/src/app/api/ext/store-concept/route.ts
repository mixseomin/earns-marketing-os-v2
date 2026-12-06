// POST /api/ext/store-concept — sinh.mjs (iMac, xuong-3d/_y-tuong) đẩy ảnh Nano Banana vào nhóm 💡 Concept của store.
// Body: { store_ma, ten, anh_b64, mime?, nguon?='nano', ma, prompt?, ghi? } · ma trùng (store_ma, ma) → bỏ qua, không tải lại.
import { NextRequest, NextResponse } from 'next/server';
import { checkAuth } from '../_auth';
import { luuAnhR2, maConceptDaCo, themConcept } from '@/lib/store/concept';
import type { NguonConcept } from '@/lib/store/so-store';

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
