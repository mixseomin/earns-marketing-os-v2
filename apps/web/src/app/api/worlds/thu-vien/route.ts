// TẢI LÊN THƯ VIỆN THAM KHẢO CHUNG của worlds.on.tc (repo mixseomin/worlds, tab #thu-vien) — cùng khuôn /api/worlds/concept:
// trang gọi same-origin /api/thu-vien → nginx worlds chuyển vào đây (/api/worlds/thu-vien) kèm cookie SSO mos2. Card #giao-20261203T1334-chuyen-uxvu.
// Danh sách tĩnh public/thu-vien/index.json nằm trong repo (deploy worlds ghi đè) → mục tải lên lưu ở kho dữ liệu riêng:
//   /opt/worlds-du-lieu/thu-vien-chung/so.json            { muc: [{ id, ten, mo_ta, lien_ket[], nhan[], tep: [{ ten, loai, kieu, co }], them, nguoi }] }
//   /opt/worlds-du-lieu/thu-vien-chung/<id>/<tệp>          ảnh / video gốc
// POST multipart/form-data: tep (lặp nhiều lần — ảnh jpeg/png/webp/gif/avif, video mp4/webm/mov), ten, mo_ta, lien_ket (lặp hoặc mỗi dòng một link), nhan (phẩy).
// GET            → { ok, muc } (mới nhất trước), mỗi tệp có url = /api/thu-vien?tep=<id>/<tên>
// GET ?tep=<id>/<tên> → trả chính tệp (hỗ trợ Range để video tua được).
// Không gọi mô hình AI, không xoá / sửa mục cũ — chỉ thêm mục mới.
import { NextResponse } from 'next/server';
import { readFile, writeFile, mkdir, rename, stat, open } from 'node:fs/promises';
import { join } from 'node:path';
import { getCurrentUser } from '@/lib/auth';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const KHO = '/opt/worlds-du-lieu/thu-vien-chung';
const SO = join(KHO, 'so.json');
const KIEU: Record<string, { duoi: string; loai: 'anh' | 'video' }> = {
  'image/jpeg': { duoi: 'jpg', loai: 'anh' }, 'image/png': { duoi: 'png', loai: 'anh' }, 'image/webp': { duoi: 'webp', loai: 'anh' },
  'image/gif': { duoi: 'gif', loai: 'anh' }, 'image/avif': { duoi: 'avif', loai: 'anh' },
  'video/mp4': { duoi: 'mp4', loai: 'video' }, 'video/webm': { duoi: 'webm', loai: 'video' }, 'video/quicktime': { duoi: 'mov', loai: 'video' },
};
const KIEU_DUOI: Record<string, string> = Object.fromEntries(Object.entries(KIEU).map(([k, v]) => [v.duoi, k]));
const TRAN_ANH = 20 * 1024 * 1024;
const TRAN_VIDEO = 300 * 1024 * 1024;
const TRAN_SO_TEP = 30;

type Tep = { ten: string; loai: 'anh' | 'video'; kieu: string; co: number };
type Muc = { id: string; ten: string; mo_ta: string; lien_ket: string[]; nhan: string[]; tep: Tep[]; them: string; nguoi: string };

const loi = (s: string, status = 400) => NextResponse.json({ ok: false, loi: s }, { status });
const slug = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 50);
const docSo = async (): Promise<{ muc: Muc[] }> => { try { const j = JSON.parse(await readFile(SO, 'utf8')); return { muc: Array.isArray(j?.muc) ? j.muc : [] }; } catch { return { muc: [] }; } };
const urlTep = (id: string, ten: string) => `/api/thu-vien?tep=${encodeURIComponent(`${id}/${ten}`)}`;
const raNgoai = (m: Muc) => ({ ...m, tep: m.tep.map((t) => ({ ...t, url: urlTep(m.id, t.ten) })) });

function lienKet(ds: string[]): string[] | string {
  const ra: string[] = [];
  for (const s of ds.flatMap((x) => x.split(/\r?\n/)).map((x) => x.trim()).filter(Boolean)) {
    let u: URL; try { u = new URL(s); } catch { return `liên kết không hợp lệ: ${s.slice(0, 120)}`; }
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return `liên kết phải là http/https: ${s.slice(0, 120)}`;
    if (!ra.includes(u.href)) ra.push(u.href);
  }
  return ra.slice(0, 30);
}

// Một lần ghi sổ một lúc (hai lượt tải song song không đè nhau trong cùng tiến trình).
let hang: Promise<unknown> = Promise.resolve();
const giuLuot = <T>(f: () => Promise<T>) => { const p = hang.then(f, f); hang = p.catch(() => null); return p; };

export async function GET(req: Request) {
  if (!(await getCurrentUser())) return loi('Chưa đăng nhập mos2.', 401);
  const q = new URL(req.url).searchParams.get('tep');
  if (!q) { const { muc } = await docSo(); return NextResponse.json({ ok: true, muc: muc.slice().reverse().map(raNgoai) }); }
  const m = /^([a-z0-9-]{3,80})\/([a-z0-9-]{1,80}\.([a-z0-9]{2,5}))$/.exec(q);
  if (!m) return loi('tep không hợp lệ (dạng <id>/<tên tệp>).');
  const kieu = KIEU_DUOI[m[3] ?? ''];
  if (!kieu) return loi('đuôi tệp không hỗ trợ.');
  const duong = join(KHO, m[1]!, m[2]!);
  const st = await stat(duong).catch(() => null);
  if (!st?.isFile()) return loi('không có tệp.', 404);
  const r = /^bytes=(\d*)-(\d*)$/.exec(req.headers.get('range') || '');
  let dau = 0, cuoi = st.size - 1;
  if (r) { if (r[1]) dau = Number(r[1]); if (r[2]) cuoi = Math.min(Number(r[2]), st.size - 1); if (!r[1] && r[2]) { dau = Math.max(0, st.size - Number(r[2])); cuoi = st.size - 1; } }
  if (dau > cuoi || dau >= st.size) return new NextResponse(null, { status: 416, headers: { 'Content-Range': `bytes */${st.size}` } });
  const fh = await open(duong, 'r');
  const buf = Buffer.alloc(cuoi - dau + 1);
  await fh.read(buf, 0, buf.length, dau).finally(() => fh.close());
  const h: Record<string, string> = { 'Content-Type': kieu, 'Content-Length': String(buf.length), 'Accept-Ranges': 'bytes', 'Cache-Control': 'private, max-age=86400', 'X-Robots-Tag': 'noindex, nofollow' };
  if (r) h['Content-Range'] = `bytes ${dau}-${cuoi}/${st.size}`;
  return new NextResponse(new Uint8Array(buf), { status: r ? 206 : 200, headers: h });
}

export async function POST(req: Request) {
  const u = await getCurrentUser();
  if (!u) return loi('Chưa đăng nhập mos2.', 401);
  const fd = await req.formData().catch(() => null);
  if (!fd) return loi('Phải gửi multipart/form-data (tep, ten, mo_ta, lien_ket, nhan).');
  const tep = fd.getAll('tep').filter((x): x is File => typeof x === 'object' && x !== null && 'arrayBuffer' in x && (x as File).size > 0);
  const ten = String(fd.get('ten') || '').trim().slice(0, 200);
  const mo_ta = String(fd.get('mo_ta') || '').trim().slice(0, 5000);
  const lk = lienKet(fd.getAll('lien_ket').map(String));
  if (typeof lk === 'string') return loi(lk);
  const nhan = [...new Set(fd.getAll('nhan').map(String).flatMap((x) => x.split(',')).map((x) => x.trim()).filter(Boolean))].slice(0, 30);
  if (!tep.length && !lk.length) return loi('Cần ít nhất một ảnh / video hoặc một liên kết tham khảo.');
  if (tep.length > TRAN_SO_TEP) return loi(`Tối đa ${TRAN_SO_TEP} tệp mỗi lần.`);
  for (const f of tep) {
    const k = KIEU[f.type];
    if (!k) return loi(`Tệp "${f.name}" kiểu ${f.type || 'không rõ'} không hỗ trợ — chỉ ảnh jpeg/png/webp/gif/avif và video mp4/webm/mov.`);
    const tran = k.loai === 'video' ? TRAN_VIDEO : TRAN_ANH;
    if (f.size > tran) return loi(`Tệp "${f.name}" quá ${tran / 1024 / 1024} MB.`);
  }
  const ngay = new Date();
  const goc = slug(ten || tep[0]?.name.replace(/\.[^.]+$/, '') || 'tham-khao') || 'tham-khao';
  return giuLuot(async () => {
    const so = await docSo();
    let id = `${goc}-${ngay.toISOString().slice(0, 10).replace(/-/g, '')}`;
    for (let i = 2; so.muc.some((m) => m.id === id); i++) id = `${goc}-${ngay.toISOString().slice(0, 10).replace(/-/g, '')}-${i}`;
    const thu = join(KHO, id);
    await mkdir(thu, { recursive: true });
    const ds: Tep[] = [];
    for (const [i, f] of tep.entries()) {
      const k = KIEU[f.type]!;
      const tenTep = `${String(i + 1).padStart(2, '0')}-${slug(f.name.replace(/\.[^.]+$/, '')) || k.loai}.${k.duoi}`;
      await writeFile(join(thu, tenTep), Buffer.from(await f.arrayBuffer()));
      ds.push({ ten: tenTep, loai: k.loai, kieu: f.type, co: f.size });
    }
    const muc: Muc = { id, ten: ten || goc, mo_ta, lien_ket: lk, nhan, tep: ds, them: ngay.toISOString(), nguoi: u.email || String(u.id) };
    so.muc.push(muc);
    const tam = `${SO}.${process.pid}.tam`;
    await writeFile(tam, JSON.stringify({ _ghi_chu: 'Thư viện tham khảo chung worlds.on.tc — mục tải lên qua /api/thu-vien (mos2). Mỗi mục: id, ten, mo_ta, lien_ket, nhan, tep (trong <id>/), them, nguoi.', muc: so.muc }, null, 2));
    await rename(tam, SO);
    return NextResponse.json({ ok: true, muc: raNgoai(muc) });
  });
}
