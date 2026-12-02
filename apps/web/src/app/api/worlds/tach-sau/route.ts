// NÚT "CHẠY TÁCH SÂU" trong ngăn kéo Thư viện worlds.on.tc (repo mixseomin/worlds, public/tach-sau.js): POST same-origin /api/tach-sau
// → nginx worlds chuyển vào đây kèm cookie SSO mos2 → chạy /opt/worlds/scripts/tach-sau.mjs <id> --sau N (một tiến trình một lượt, tự thoát khi xong).
// Tiến trình ghi sổ /opt/worlds-du-lieu/thu-vien-3d/tach-sau/<id>/tien.json sau mỗi lượt Claude; ngăn kéo đọc sổ đó trực tiếp (/du-lieu-3d/…), route này chỉ khởi động.
// Đang có lượt sống (pid trong sổ còn chạy) thì không chạy chồng. Trần tiền một lượt 5.000₫ + chỉ tuyến donk nằm trong script (--tran, chi_donk).
import { NextResponse } from 'next/server';
import { readFile, mkdir, open } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { join } from 'node:path';
import { getCurrentUser } from '@/lib/auth';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const KHO = '/opt/worlds-du-lieu/thu-vien-3d/tach-sau';
const SCRIPT = '/opt/worlds/scripts/tach-sau.mjs';

const song = (pid: unknown) => { try { return typeof pid === 'number' && pid > 0 && process.kill(pid, 0); } catch { return false; } };

export async function POST(req: Request) {
  const u = await getCurrentUser();
  if (u?.role !== 'admin') return NextResponse.json({ ok: false, loi: 'Chỉ admin mos2 được chạy tách sâu (mỗi lượt tốn tiền AI).' }, { status: 403 });
  const b = await req.json().catch(() => ({}));
  const id = String(b?.id || '');
  const sau = [2, 3, 4, 5, 6].includes(Number(b?.sau)) ? Number(b.sau) : 5;
  if (!/^[a-z0-9-]{2,80}$/.test(id)) return NextResponse.json({ ok: false, loi: 'mã mẫu không hợp lệ' }, { status: 400 });
  const so = JSON.parse(await readFile('/opt/worlds/public/thu-vien/index.json', 'utf8').catch(() => '{"muc":[]}'));
  if (!so.muc?.some((m: { id: string }) => m.id === id)) return NextResponse.json({ ok: false, loi: `không có mẫu ${id} trong thư viện` }, { status: 404 });
  const thu = join(KHO, id);
  const cu = JSON.parse(await readFile(join(thu, 'tien.json'), 'utf8').catch(() => 'null'));
  if (cu?.trang === 'dang' && song(cu.pid)) return NextResponse.json({ ok: true, dang: true, tin: 'đang có lượt chạy' });
  await mkdir(thu, { recursive: true });
  const nk = await open(join(thu, 'chay.log'), 'a');
  const p = spawn('node', [SCRIPT, id, '--sau', String(sau), '--kho', KHO], { detached: true, stdio: ['ignore', nk.fd, nk.fd], cwd: '/opt/worlds' });
  p.unref(); await nk.close();
  return NextResponse.json({ ok: true, pid: p.pid });
}
