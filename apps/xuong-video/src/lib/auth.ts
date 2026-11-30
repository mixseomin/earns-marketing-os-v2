// Phiên dùng chung .on.tc: cookie `mos2-session` do mos2.on.tc cấp (domain .on.tc) → app này chỉ KIỂM trong auth_sessions của cùng DB,
// không có cửa đăng nhập riêng (luật: tool nội bộ không có login riêng). Chưa có phiên → đẩy sang mos2.on.tc/login?next=<url này>.
// Đọc MỌI giá trị mos2-session trong header (trình duyệt có thể giữ 2 cookie cũ/mới) — cùng cách xử lý như apps/web/src/lib/auth.ts.
import 'server-only';
import { headers } from 'next/headers';
import { sql } from 'drizzle-orm';
import { getDb } from '@mos2/db';
import { AsyncLocalStorage } from 'node:async_hooks';

export type AuthUser = { id: number; email: string; displayName: string; role: 'admin' | 'operator' | 'viewer' };

/** Người chạy VIỆC NỀN (viec-nen.ts): việc chạy tiếp sau khi studio khởi động lại không có request / cookie → chạy dưới tên người đã bấm. */
const NGUOI_CHAY = new AsyncLocalStorage<AuthUser>();
export async function chayDuoiTen<T>(u: AuthUser, fn: () => Promise<T>): Promise<T> { return NGUOI_CHAY.run(u, fn); }
export async function nguoiTheoId(id: number): Promise<AuthUser | null> {
  const db = getDb(); if (!db) return null;
  const r = ((await db.execute(sql`SELECT u.id, u.email, u.name, m.display_name, m.role FROM users u
    LEFT JOIN members m ON m.user_id = u.id AND m.project_id IS NULL WHERE u.id = ${id} LIMIT 1`)) as unknown as Array<Record<string, unknown>>)[0];
  return r ? { id: Number(r.id), email: String(r.email), displayName: String(r.display_name ?? r.name ?? ''), role: String(r.role ?? 'viewer') as AuthUser['role'] } : null;
}

export async function getCurrentUser(): Promise<AuthUser | null> {
  const chay = NGUOI_CHAY.getStore(); if (chay) return chay;
  const raw = (await headers()).get('cookie') || '';
  const tokens = Array.from(raw.matchAll(/(?:^|;\s*)mos2-session=([^;]+)/g)).map((m) => (m[1] ?? '').trim()).filter(Boolean);
  if (!tokens.length) return null;
  const db = getDb();
  if (!db) return null;
  for (const token of tokens) {
    const rows = (await db.execute(sql`
      SELECT s.user_id, u.email, u.name, m.display_name, m.role
      FROM auth_sessions s JOIN users u ON u.id = s.user_id
      LEFT JOIN members m ON m.user_id = s.user_id AND m.project_id IS NULL
      WHERE s.session_token = ${token} AND s.revoked_at IS NULL AND s.expires_at > NOW() LIMIT 1`)) as unknown as Array<Record<string, unknown>>;
    const r = rows[0];
    if (!r) continue;
    return { id: Number(r.user_id), email: String(r.email), displayName: String(r.display_name ?? r.name ?? ''), role: String(r.role ?? 'viewer') as AuthUser['role'] };
  }
  return null;
}

export const BASE_URL = (process.env.STUDIO_BASE_URL || 'https://studio.on.tc').replace(/\/$/, '');
export const loginUrl = (next = '/') => `https://mos2.on.tc/login?next=${encodeURIComponent(BASE_URL + next)}`;
