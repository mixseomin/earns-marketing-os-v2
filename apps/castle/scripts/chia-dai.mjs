#!/usr/bin/env node
// CHIA MẶT TƯỜNG THÀNH DẢI NGANG (anh 30/11/2026: "phải chia -> vùng nhỏ hơn rồi làm từng cái một thì mới chuẩn").
// Một mặt (vùng loai 'mat' trong castle.vung) → các vùng con loai 'dai', id '<mặt>/d1…dN' (d1 = dải trên cùng), mỗi dải cao ~--cao m (mặc định 5),
//   hinh = hình mặt cha + { cha, d0, d1 }, ảnh = ảnh của mặt cha. chay-vung.mjs nhận ra dải (hinh.cha) → cắt ảnh, lưới, ràng buộc, lời dặn donk chỉ trong dải;
//   bản sửa gộp vào mục của mặt cha trong neuschwanstein-cua-so.json. Mặt cha sang 'can_nguoi' (ghi chú "đã chia dải") để hàng đợi không chạy cả mặt nữa.
//   Chia lại được: máy chủ giữ tiến độ dải đã chạy (so_luot > 0). Dải hiện trên castle.on.tc lớp Kiểm › hàng đợi (danhgia.js veHd).
//   node apps/castle/scripts/chia-dai.mjs --id 'way/223110819#7' [--cao 5] [--xem]
// tra-repo-ok: chia hàng đợi nội bộ theo hình vùng đã có, không thư viện nào chứa.
import { spawnSync } from 'node:child_process';
import { LAU } from './chung.mjs';
const ts = (k) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
const ID = ts('--id'), CAO = +(ts('--cao') ?? 5), XEM = process.argv.includes('--xem');
if (!ID) { console.error('cần --id <mặt>'); process.exit(2); }
const HD = 'http://127.0.0.1:3891/mp/vung';
const goi = (o) => { const r = spawnSync('ssh', ['root@167.233.241.16', o ? `curl -s -X POST -H 'Content-Type: application/json' --data-binary @- ${HD}` : `curl -s '${HD}?lau=${LAU}'`], { input: o ? JSON.stringify({ lau: LAU, ...o }) : undefined, encoding: 'utf8', maxBuffer: 64e6 });
  const j = JSON.parse(r.stdout || '{}'); if (j.ok === false || j.loi) throw new Error(j.loi || r.stdout); return j; };
const cha = (goi().vung || []).find((v) => v.id === ID);
if (!cha) { console.error(`✗ không có vùng ${ID}`); process.exit(1); }
if (cha.loai !== 'mat' || cha.hinh?.y0 == null) { console.error(`✗ ${ID} không phải mặt tường (loai ${cha.loai})`); process.exit(1); }
const { y0, y1 } = cha.hinh, n = Math.max(1, Math.round((y1 - y0) / CAO)), b = (y1 - y0) / n, r2 = (x) => +x.toFixed(2);
const vung = Array.from({ length: n }, (_, i) => { const d1 = r2(y1 - i * b), d0 = i === n - 1 ? y0 : r2(y1 - (i + 1) * b);
  return { id: `${ID}/d${i + 1}`, loai: 'dai', khoi: cha.khoi, ten: `dải ${i + 1}/${n} · y ${d0}–${d1}`, thu_tu: cha.thu_tu, hinh: { ...cha.hinh, cha: ID, d0, d1 }, anh: cha.anh,
    trang_thai: cha.anh?.some((a) => a.nguon === 'anh_khop') ? 'cho' : 'chuan_bi', buoc: 'chi_tiet', buoc_xong: { khung: true, bo_cuc: true }, diem: {}, ghi_chu: `dải của mặt ${ID}` }; });
for (const v of vung) console.log(`${v.id}  ${v.ten}  ${v.trang_thai}`);
if (XEM) process.exit(0);
const kq = goi({ lam: 'chia', vung });
goi({ lam: 'ghi', id: ID, trang_thai: 'can_nguoi', ghi_chu: `đã chia ${n} dải (${ID}/d1…d${n}) — máy làm từng dải, mặt cả không chạy nữa` });
console.log(`■ ghi ${n} dải · mặt cha → can_nguoi · ${JSON.stringify(kq).slice(0, 200)}`);
