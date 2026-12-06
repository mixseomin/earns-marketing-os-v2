// 💡 CONCEPT của Store (anh 06/12/2026: "group mới trong Kênh là Concept để lưu các mẫu sinh từ nano… nút thêm thủ công từ ảnh, url, spy").
// Bảng store_concept (migration 0521). Một đường ghi cho cả ba lối vào: action trên mos2 (ảnh/URL/spy) + /api/ext/store-concept (sinh.mjs trên iMac).
import 'server-only';
import { randomUUID } from 'node:crypto';
import { getDb } from '@mos2/db';
import { sql } from 'drizzle-orm';
import { r2Enabled, uploadToR2 } from '@/lib/r2';
import type { Concept, NguonConcept, TrangThaiConcept } from './so-store';

const TRAN_ANH = 8_000_000;
function db() { const d = getDb(); if (!d) throw new Error('chưa nối cơ sở dữ liệu'); return d; }
type Hang = Record<string, unknown>;

export async function listConcept(): Promise<Concept[]> {
  try {
    const r = await db().execute(sql`SELECT id, store_ma, ten, anh, nguon, nguon_url, ma, prompt, ghi, trang_thai, to_char(tao_luc AT TIME ZONE 'Asia/Ho_Chi_Minh', 'DD/MM/YYYY') AS ngay,
      ket_qua, to_char(doi_luc AT TIME ZONE 'Asia/Ho_Chi_Minh', 'HH24:MI DD/MM') AS doi_luc
      FROM store_concept ORDER BY tao_luc DESC, id DESC`);
    return [...r] as unknown as Concept[];
  } catch (e) {
    // bảng chưa có (deploy chưa chạy migration 0521) → nhóm hiện "chưa có", không sập widget; lỗi khác vẫn kêu ở log
    if (!/store_concept/.test(String(e))) console.error('listConcept', e);
    return [];
  }
}

/** Kéo ảnh từ link ngoài về (fbcdn, trang bán…) — chỉ nhận image/*, tối đa 8MB. */
export async function taiAnhTuUrl(url: string): Promise<{ buf: Buffer; mime: string }> {
  if (!/^https?:\/\//i.test(url)) throw new Error('link ảnh phải bắt đầu bằng http(s)://');
  const r = await fetch(url, { signal: AbortSignal.timeout(20_000), headers: { 'user-agent': 'Mozilla/5.0' } });
  if (!r.ok) throw new Error(`tải ảnh lỗi HTTP ${r.status}`);
  const mime = (r.headers.get('content-type') ?? '').split(';')[0]!.trim();
  if (!mime.startsWith('image/')) throw new Error(`link không phải ảnh (${mime || 'không rõ loại'}) — dán link trực tiếp tới tệp ảnh`);
  const buf = Buffer.from(await r.arrayBuffer());
  if (buf.length > TRAN_ANH) throw new Error('ảnh quá lớn (>8MB)');
  return { buf, mime };
}

export async function luuAnhR2(buf: Buffer, mime: string): Promise<string> {
  if (!r2Enabled()) throw new Error('kho ảnh R2 chưa cấu hình');
  if (buf.length > TRAN_ANH) throw new Error('ảnh quá lớn (>8MB)');
  const duoi = (mime.split('/')[1] ?? 'jpg').replace('jpeg', 'jpg').replace(/[^a-z0-9]/g, '') || 'jpg';
  const url = await uploadToR2(`store-concept/${randomUUID()}.${duoi}`, buf, mime);
  if (!url) throw new Error('tải ảnh lên R2 thất bại');
  return url;
}

export type ThemConcept = { store_ma: string; ten: string; anh: string; nguon: NguonConcept; nguon_url?: string | null; ma?: string | null; prompt?: string | null; ghi?: string | null };

/** Ghi một concept. Trùng mã (store_ma, ma) → giữ bản cũ, trả id cũ (chạy lại sinh.mjs không đẻ bản trùng). */
export async function themConcept(c: ThemConcept): Promise<{ id: number; moi: boolean }> {
  const ten = c.ten.trim().slice(0, 200) || 'Concept';
  const r = await db().execute(sql`INSERT INTO store_concept (store_ma, ten, anh, nguon, nguon_url, ma, prompt, ghi)
    VALUES (${c.store_ma}, ${ten}, ${c.anh}, ${c.nguon}, ${c.nguon_url ?? null}, ${c.ma ?? null}, ${c.prompt ?? null}, ${c.ghi ?? null})
    ON CONFLICT (store_ma, ma) WHERE ma IS NOT NULL DO NOTHING RETURNING id`);
  const id = (r[0] as Hang | undefined)?.id as number | undefined;
  if (id) return { id, moi: true };
  const cu = await db().execute(sql`SELECT id FROM store_concept WHERE store_ma = ${c.store_ma} AND ma = ${c.ma ?? ''}`);
  return { id: Number((cu[0] as Hang).id), moi: false };
}

export async function maConceptDaCo(store_ma: string, ma: string): Promise<boolean> {
  const r = await db().execute(sql`SELECT 1 FROM store_concept WHERE store_ma = ${store_ma} AND ma = ${ma}`);
  return r.length > 0;
}

/** Đổi trạng thái (+ câu kết quả của máy). Anh bấm lại Chọn làm sau lỗi thì xoá câu lỗi cũ. */
export async function doiTrangThai(id: number, tt: TrangThaiConcept, ket_qua?: string | null): Promise<void> {
  await db().execute(sql`UPDATE store_concept SET trang_thai = ${tt}, doi_luc = now(),
    ket_qua = ${ket_qua === undefined ? (tt === 'chon' || tt === 'moi' ? null : sql`ket_qua`) : (ket_qua ?? null)} WHERE id = ${id}`);
}

/** Máy iMac nhận MỘT concept đang chờ (chon → dang_lam), cũ nhất trước; hai máy cùng hỏi không nhận trùng (SKIP LOCKED). */
export async function nhanConcept(store_ma?: string | null): Promise<Concept | null> {
  const r = await db().execute(sql`UPDATE store_concept SET trang_thai = 'dang_lam', doi_luc = now(), ket_qua = NULL
    WHERE id = (SELECT id FROM store_concept WHERE trang_thai = 'chon' ${store_ma ? sql`AND store_ma = ${store_ma}` : sql``}
      ORDER BY doi_luc NULLS FIRST, id LIMIT 1 FOR UPDATE SKIP LOCKED)
    RETURNING id, store_ma, ten, anh, nguon, nguon_url, ma, prompt, ghi, trang_thai`);
  return (r[0] as unknown as Concept | undefined) ?? null;
}

export async function listConceptTheoTT(tt: TrangThaiConcept): Promise<Concept[]> {
  const r = await db().execute(sql`SELECT id, store_ma, ten, anh, nguon, ma, prompt, trang_thai, ket_qua, doi_luc FROM store_concept WHERE trang_thai = ${tt} ORDER BY id`);
  return [...r] as unknown as Concept[];
}
