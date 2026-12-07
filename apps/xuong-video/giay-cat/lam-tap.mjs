#!/usr/bin/env node
// LÀM TRỌN MỘT TẬP Mabel & Tup bằng MỘT lệnh (anh 07/12/2026 "để kênh tự vận hành"): render → khung bìa → bìa Crello → nạp máy đăng → Phòng Nội dung chấm → đăng.
//   node lam-tap.mjs <ma tệp canh> --tieu-de "…" --mo-ta "…" --chu-bia "…" [--bia-giay 14] [--so N] [--khong-dang]
// Điều kiện: tai/mabel/<tapN>/loi.json đã có giọng (doc-loi.mjs), playlist.json › tap có dòng của tập. Tiêu đề phải KHÁC chữ bìa (Phòng Nội dung chặn).
import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const DIR = dirname(fileURLToPath(import.meta.url)), ma = process.argv[2];
const arg = (k, d) => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? process.argv[i + 1] : d; };
const chay = (cmd, a, cwd = DIR, env = process.env) => execFileSync(cmd, a, { cwd, env, stdio: ['ignore', 'pipe', 'inherit'] }).toString();
if (!ma || !arg('tieu-de') || !arg('chu-bia')) { console.error('dùng: node lam-tap.mjs <ma> --tieu-de "…" --mo-ta "…" --chu-bia "…"'); process.exit(2); }
if (arg('tieu-de').toLowerCase().startsWith(arg('chu-bia').toLowerCase().replace(/!$/, ''))) { console.error('✗ tiêu đề lặp chữ bìa — Phòng Nội dung sẽ trả SỬA LẠI'); process.exit(2); }
const so = arg('so', (ma.match(/tap(\d+)/) ?? [])[1]), goiY = () => { try { return readFileSync(`${DIR}/ra/${ma}-bia-goi-y.txt`, 'utf8').trim(); } catch { return '14'; } };
console.log(`▶ render ${ma}`); chay('node', [`canh/${ma}.mjs`]);
const giay = arg('bia-giay') ?? goiY();   // khung bìa: lúc trao đồ / cười do tap-du-lieu gợi ý theo từng tập
chay('node', [`canh/${ma}.mjs`, `--bia=${giay}`]);
const khung = `ra/${readdirSync(`${DIR}/ra`).find((f) => f.startsWith(`${ma}-bia-${giay}`) && /\.(png|jpe?g)$/.test(f))}`, bia = `ra/${ma}-bia-crello.jpg`;  // khung: chỉ lấy ảnh — cạnh nó có tệp .json cùng tên đứng trước theo bảng chữ
console.log(chay('node', ['bia-tap.mjs', khung, arg('chu-bia'), bia, '--slug', ma, '--phu', `Episode ${so}`]).trim().split('\n').pop());
console.log(chay('node', ['nap-tap.mjs', '--video', `ra/${ma}.mp4`, '--slug', ma, '--tieu-de', arg('tieu-de'), '--mo-ta', arg('mo-ta', ''), '--bia-anh', bia, '--may', 'momo-pip']).trim().split('\n').pop());
const cham = chay('ssh', ['root@167.233.241.16', `cd /opt/cty; set -a; . /opt/earns-marketing-os-v2/.env.production; set +a; timeout 600 node worker/cham-dang.mjs --chay 2>&1 | tail -1; psql "$DATABASE_URL" -tAc "select cham->>'ket', cham->'chan_cung' from xv_may_video where slug='${ma}'"`]);
console.log(cham.trim()); if (!/DUYET/.test(cham)) { console.error('✗ chưa DUYỆT — sửa theo chan_cung rồi chạy lại'); process.exit(1); }
if (process.argv.includes('--khong-dang')) process.exit(0);
const out = chay('node', ['scripts/dang-may.mjs', 'youtube', '--may', 'momo-pip'], `${process.env.HOME}/puzzle-books`, { ...process.env, ANH_LENH: '1' });
const l = out.split('\n').find((x) => x.startsWith('@@luot')); const r = l ? JSON.parse(l.slice(7)) : {};
console.log(r.url ? `✓ đã đăng ${r.slug} → ${r.url}` : `✗ máy đăng: ${r.loi ?? out.slice(-300)}`);
