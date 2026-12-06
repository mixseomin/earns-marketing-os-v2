// VẼ DÁNG HÀNH ĐỘNG cho kênh tin bóng đá đất sét (06/12/2026): sửa từ ảnh gốc của vai qua cổng ảnh rẻ nhất (ckey nano-banana-2 ~111₫/ảnh), song song 6.
// Chạy trên box3: cd /opt/earns-marketing-os-v2/apps/xuong-video && set -a && . ../../.env.production && set +a && NODE_OPTIONS=--conditions=react-server ../../node_modules/.bin/tsx scripts/tin-bong-da/ve-dang.mts viec.json
// viec.json = { goc: { bruno: '<url|đường dẫn>' }, dang: [['bruno','sut_rau','<mô tả dáng tiếng Anh>'], …], ra?: '/tmp/tbd-dang' }. THU=1: chỉ vẽ ảnh đầu để đo giá.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { chuoiAnh } from '../../src/lib/xuong-video/cong-ai';
import { sinhAnhMotCong } from '../../src/lib/xuong-video/cong-ai-anh';
import { uploadToR2 } from '../../src/lib/r2';
// GOC = ảnh gốc từng vai (URL R2 trong tai-san.json hoặc đường dẫn trên box)
const VIEC = JSON.parse(readFileSync(process.argv[2], 'utf8')) as { goc: Record<string, string>; dang: [string, string, string][]; ra?: string };
const GOC = VIEC.goc;
const DS = VIEC.dang;
const ra = VIEC.ra ?? '/tmp/tbd-dang'; mkdirSync(ra, { recursive: true });
const c = chuoiAnh('nano-banana-2')[0]!; console.log('cổng', c.cong, c.model);
const url: Record<string, string> = {};
for (const k of new Set(DS.map((d) => d[0]))) url[k] = (await uploadToR2(`xuong-video/lich-su/tam/${Date.now()}-mu-${k}.jpg`, (/^https?:/.test(GOC[k]) ? Buffer.from(await (await fetch(GOC[k])).arrayBuffer()) : readFileSync(GOC[k])), 'image/jpeg'))!;
const ds = process.env.THU ? DS.slice(0, 1) : DS.filter(([k, d]) => !existsSync(`${ra}/${k}-${d}.jpg`));
let tong = 0, i = 0;
await Promise.all(Array.from({ length: 6 }, async () => { while (i < ds.length) { const [k, d, mo] = ds[i++];
  const o = { prompt: `Edit Image 1: keep EXACTLY the same claymation character — same face, hair, outfit, plasticine material with fingerprints, glass-bead eyes, proportions and warm soft lighting. Change only the pose and expression: ${mo}. Whole body visible, centered, plain pure white background, no ground shadow, no text, letters or logos.`, thamChieuUrl: [url[k]], tiLe: '2:3' as const };
  let r = await sinhAnhMotCong(c.cong, c.model, o); for (let l = 2; !r.anh && l <= 3; l++) { await new Promise((x) => setTimeout(x, 4000 * l)); r = await sinhAnhMotCong(c.cong, c.model, o); }
  if (!r.anh) { console.log(`✗ ${k}-${d}: ${r.loi}`); continue; } writeFileSync(`${ra}/${k}-${d}.jpg`, r.anh.data); tong += r.nguon.vnd || 0; console.log(`✓ ${k}-${d} ${Math.round(r.nguon.vnd || 0)}₫`); } }));
console.log(`tiền thật ~${Math.round(tong)}₫`);
