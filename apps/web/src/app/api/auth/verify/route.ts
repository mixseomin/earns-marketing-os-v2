// Lightweight session check for nginx `auth_request` SSO across *.on.tc subdomains.
// 204 = logged in (allow), 401 = not (nginx redirects to /login). No body.
import { getCurrentUser } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET() {
  const u = await getCurrentUser();
  if (!u) return new Response(null, { status: 401 });          // not logged in → nginx → /login
  // Reviewers (role 'viewer') are confined to the user.on.tc review portal. Full-access
  // surfaces behind auth_request (course.on.tc, …) reject them → nginx bounces to user.on.tc.
  // Khách một trang (users.chi_host, vd etp.on.tc chỉ xem) là viewer nhưng được qua cổng của ĐÚNG host đó —
  // getCurrentUser() đã trả null ở mọi host khác (nginx host khách đặt Host = $host cho lượt auth_request).
  if (u.role === 'viewer' && !u.chiHost) return new Response(null, { status: 403 });
  // x-mos2-user: mã người dùng ổn định cho app sau cổng cần biết AI đang dùng (nginx `auth_request_set $mos2_user $upstream_http_x_mos2_user`),
  // vd afterlight.on.tc tách ví / nhà theo người chơi. Không phải bí mật: chỉ nginx đọc, không tới trình duyệt.
  return new Response(null, { status: 204, headers: { 'x-mos2-user': String(u.id) } });
}
