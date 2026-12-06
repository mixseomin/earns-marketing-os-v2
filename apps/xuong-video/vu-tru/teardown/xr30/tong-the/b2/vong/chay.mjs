// CHẠY NHIỀU VÒNG (anh 06/12/2026: "làm nhiều vòng đến khi ra mẫu hợp ảnh nhất có thể"). Claude chỉ phân việc: xoay vùng, giao lời; hai máy donk chấm + sửa.
// Dừng khi DUNG vòng liền không có bản tốt nhất mới, hoặc hết số vòng. Cuối: áp bản tốt nhất (tham-so-tot.json) vào tham-so.json.
// Chạy: node b2/vong/chay.mjs <vòng đầu> <vòng cuối> [--dung 4]
// tra-repo-ok: điều phối nội bộ.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const V = dirname(fileURLToPath(import.meta.url)), B2 = dirname(V);
const [a, b] = process.argv.slice(2, 4).map(Number), iD = process.argv.indexOf('--dung'), DUNG = iD > 0 ? +process.argv[iD + 1] : 4;
const VUNG = ['toan-xe', 'cabin', 'mui', 'than', 'be-phong'];
const NHAC = {
  'toan-xe': 'Chấm cả xe; ưu tiên khối lớn lệch nhiều nhất.',
  cabin: 'CHỈ cụm cabin: kính, đai kính, nóc cabin, giá đèn nóc — mép trước/sau và độ cao.',
  mui: 'CHỈ cụm mũi: mặt mũi, mép trên/dưới mũi, cản trước, chỗ mũi nối cabin.',
  than: 'CHỈ thân hông trước/sau, gầm, vai hông sau, đuôi.',
  'be-phong': 'CHỈ hai bệ phóng: vị trí trước/sau, độ cao, cỡ ống, đế bệ.' };
let khong_hon = 0;
for (let n = a; n <= b; n++) {
  const v = VUNG[(n - a) % VUNG.length];
  try { execFileSync('node', [join(V, 'vong.mjs'), String(n), '--vung', v, '--nhac', NHAC[v]], { stdio: 'inherit' }); }
  catch (e) { console.log(`vòng ${n} hỏng: ${e.message.split('\n')[0]} — đi tiếp`); khong_hon++; continue; }
  const r = JSON.parse(readFileSync(join(V, `vong-${n}.json`), 'utf8'));
  khong_hon = String(r.ket_qua || '').startsWith('TỐT NHẤT') ? 0 : khong_hon + 1;
  if (khong_hon >= DUNG) { console.log(`${DUNG} vòng liền không hơn → dừng ở vòng ${n}`); break; }
}
const tot = JSON.parse(readFileSync(join(B2, 'tham-so-tot.json'), 'utf8'));
writeFileSync(join(B2, 'tham-so.json'), JSON.stringify(tot.tham_so, null, 1));
console.log(`BẢN TỐT NHẤT: vòng ${tot.vong} · điểm ${tot.diem} · ${JSON.stringify(tot.tham_so)}`);
