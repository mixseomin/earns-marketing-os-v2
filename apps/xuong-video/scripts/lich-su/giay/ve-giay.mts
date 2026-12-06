// VẼ TÀI SẢN CẢNH GHÉP GIẤY (mẫu video dài, 06/11/2026). Chạy trên box3 (khoá cổng ảnh ở .env.production), ckey Nano Banana 2 ~110₫/ảnh, song song 6, thử lại 3 lần:
//   NODE_OPTIONS=--conditions=react-server tsx scripts/lich-su/giay/ve-giay.mts <yeu-cau.json> <thư-mục-ra>
//   yeu-cau.json = [{ ten, prompt, ti_le: '16:9'|'3:2'|'2:3', tham_chieu?: string[] }] → <ra>/<ten>.jpg; in tiền thật dòng cuối
//   tham_chieu (tuỳ chọn, 07/12/2026 kênh bé): URL ảnh hoặc đường dẫn tệp trên máy — tệp được đẩy lên R2 một lần (xuong-video/tham-chieu/) rồi dùng URL,
//   để mọi mảnh vẽ khớp tờ thiết kế nhân vật. Không có trường này = như cũ.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { createHash } from 'node:crypto';
import { uploadToR2 } from '../../../src/lib/r2';
import { chuoiAnh } from '../../../src/lib/xuong-video/cong-ai';
import { sinhAnhMotCong } from '../../../src/lib/xuong-video/cong-ai-anh';

const [tep, ra] = process.argv.slice(2);
if (!tep || !ra) { console.error('tsx ve-giay.mts <yeu-cau.json> <ra>'); process.exit(2); }
mkdirSync(ra, { recursive: true });
const ds = JSON.parse(readFileSync(tep, 'utf8')) as { ten: string; prompt: string; ti_le: string; tham_chieu?: string[] }[], c = chuoiAnh('nano-banana-2')[0]!;
const daDay = new Map<string, Promise<string>>();
const thamChieu = (ds2: string[] = []) => Promise.all(ds2.map((t) => {
  if (/^https?:\/\//.test(t)) return Promise.resolve(t);
  if (!daDay.has(t)) daDay.set(t, (async () => { const b = readFileSync(t), k = `xuong-video/tham-chieu/${createHash('sha1').update(b).digest('hex').slice(0, 12)}-${basename(t)}`;
    const u = await uploadToR2(k, b, t.endsWith('.png') ? 'image/png' : 'image/jpeg'); if (!u) throw new Error(`không đẩy được ${t} lên R2`); return u; })());
  return daDay.get(t)!;
}));
let tong = 0, hong = 0, i = 0;
await Promise.all(Array.from({ length: 6 }, async () => { while (i < ds.length) { const v = ds[i++];
  const tc = await thamChieu(v.tham_chieu);
  let r = await sinhAnhMotCong(c.cong, c.model, { prompt: v.prompt, thamChieuUrl: tc, tiLe: v.ti_le });
  for (let lan = 2; !r.anh && lan <= 3; lan++) { await new Promise((o) => setTimeout(o, 4000 * lan)); r = await sinhAnhMotCong(c.cong, c.model, { prompt: v.prompt, thamChieuUrl: tc, tiLe: v.ti_le }); }
  if (!r.anh) { hong++; console.log(`✗ ${v.ten}: ${r.loi}`); continue; }
  writeFileSync(join(ra, `${v.ten}.jpg`), r.anh.data); tong += r.nguon.vnd || 0; console.log(`✓ ${v.ten}`); } }));
console.log(`${ds.length - hong}/${ds.length} ảnh ~${Math.round(tong)}₫`);
if (hong) process.exit(1);
