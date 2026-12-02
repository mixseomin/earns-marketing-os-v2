// ĐIỀU KHIỂN VÒNG THỢ (người dựng + người chấm độc lập, Claude donk) từ ngăn kéo Thư viện worlds.on.tc (public/tach-sau.js, thẻ Nhật ký):
// POST same-origin /api/vong-tho → nginx worlds chuyển vào đây kèm cookie SSO mos2.
//   { id, hanh_dong: 'chay', vong 1–12, tran 100–5000 ₫, moi } → chạy /opt/worlds/mo-dun/tho/vong-donk.mjs trên box3 (nice 19, một tiến trình một lượt, tự thoát)
//   { id, hanh_dong: 'dung' } → ghi tho/dung.yeu-cau; vòng đọc ở đầu mỗi vòng + trước mỗi lượt gọi rồi dừng gọn
// Giới hạn cứng nằm cả trong script (≤ 12 vòng, ≤ 5.000₫, chững 3 vòng); route kẹp thêm một lần. Sổ: …/tach-sau/<id>/tho/vong/su-kien.json (ngăn kéo đọc).
import { NextResponse } from 'next/server';
import { readFile, mkdir, open, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { join } from 'node:path';
import { getCurrentUser } from '@/lib/auth';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const KHO = '/opt/worlds-du-lieu/thu-vien-3d/tach-sau';
const SCRIPT = '/opt/worlds/mo-dun/tho/vong-donk.mjs';
const song = (pid: unknown) => { try { return typeof pid === 'number' && pid > 0 && process.kill(pid, 0); } catch { return false; } };
const kep = (x: unknown, a: number, b: number, d: number) => { const n = Math.round(Number(x)); return Number.isFinite(n) ? Math.min(b, Math.max(a, n)) : d; };

export async function POST(req: Request) {
  const u = await getCurrentUser();
  if (u?.role !== 'admin') return NextResponse.json({ ok: false, loi: 'Chỉ admin mos2 được điều khiển vòng thợ (mỗi vòng tốn tiền AI).' }, { status: 403 });
  const b = await req.json().catch(() => ({}));
  const id = String(b?.id || '');
  if (!/^[a-z0-9-]{2,80}$/.test(id)) return NextResponse.json({ ok: false, loi: 'mã mẫu không hợp lệ' }, { status: 400 });
  const tho = join(KHO, id, 'tho');
  const sk = JSON.parse(await readFile(join(tho, 'vong', 'su-kien.json'), 'utf8').catch(() => 'null'));
  const dangChay = sk?.trang === 'dang' && song(sk.pid);
  if (b?.hanh_dong === 'dung') {
    if (!dangChay) return NextResponse.json({ ok: true, tin: 'không có vòng nào đang chạy' });
    await writeFile(join(tho, 'dung.yeu-cau'), new Date().toISOString());
    return NextResponse.json({ ok: true, tin: 'đã yêu cầu dừng — vòng dừng sau bước đang chạy' });
  }
  if (b?.hanh_dong !== 'chay') return NextResponse.json({ ok: false, loi: 'hanh_dong phải là chay hoặc dung' }, { status: 400 });
  if (dangChay) return NextResponse.json({ ok: true, dang: true, tin: 'đang có vòng chạy' });
  if (!existsSync(join(KHO, id, 'tien.json')) || !existsSync(join(KHO, id, 'cat-cay', 'cat.glb')) || !existsSync(join(KHO, id, 'cat-cay', 'luoi.npy')))
    return NextResponse.json({ ok: false, loi: 'mẫu chưa đủ dữ liệu: cần cây tách sâu (tien.json) + mô hình cắt theo cây (cat-cay/cat.glb, luoi.npy)' }, { status: 409 });
  const vong = kep(b?.vong, 1, 12, 6), tran = kep(b?.tran, 100, 5000, 2000);
  await mkdir(tho, { recursive: true });
  const nk = await open(join(tho, 'chay.log'), 'a');
  const p = spawn('nice', ['-n', '19', 'node', SCRIPT, id, '--vong', String(vong), '--tran', String(tran), ...(b?.moi ? ['--moi'] : [])], { detached: true, stdio: ['ignore', nk.fd, nk.fd], cwd: '/opt/worlds' });
  p.unref(); await nk.close();
  return NextResponse.json({ ok: true, pid: p.pid, tin: `đã chạy · ≤ ${vong} vòng · trần ${tran}₫${b?.moi ? ' · bắt đầu lại' : ''}` });
}
