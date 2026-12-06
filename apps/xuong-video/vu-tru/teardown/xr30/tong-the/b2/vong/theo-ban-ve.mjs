// XR-30 THEO BẢN VẼ — bộ điều phối nhiều agent (anh 06/12/2026: "thiết kế phải theo bản vẽ", Claude chỉ điều phối).
//   doc  : máy đọc (repo xr30-bang) lập bảng kích thước từng bộ phận từ thông số + TOP + REAR (phối cảnh cuối).
//   (pha sau: máy đo xác định so từng dòng; máy dựng theo hệ thống sửa khoi.py tới khi mọi dòng trong dung sai.)
// Chạy: node theo-ban-ve.mjs doc   (model của từng agent đọc từ hồ sơ cty /Users/htuan/Me/GitHub/cty/cong-ty/nhan-su/<id>/SOUL.md)
// tra-repo-ok: bộ điều phối nội bộ.
import path from 'node:path';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { T, KY, PY, BLENDER, log, git, docJ, ghiJ, chayAgent, tienDaTieu, VND_USD } from './agent-chung.mjs';
import { baoCty } from '/Users/htuan/Me/GitHub/cty/may/cong-agent.mjs';

const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const PHA = process.argv[2] ?? 'doc';
const SO_F = path.join(T, `theo-ban-ve-${PHA}-${new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 16).replace(/[-:T]/g, '')}.json`);
const SO = { bat_dau: new Date().toISOString(), pha: PHA, phien: [] };
const luu = () => ghiJ(SO_F, SO);
const DO_HOP = ['dx', 'dy', 'dz', 'x0', 'x1', 'y0', 'y1', 'z0', 'z1', 'cx', 'cy', 'cz'];

const LOI_DOC = {
  doc: 'Lượt 1: đọc CLAUDE.md và skill bang-xr30, rồi lập ra/bang.json + ra/xung-dot.md cho xe XR-30 theo bản vẽ (thông số → TOP/REAR → phối cảnh cuối). Tái dùng số B1 trong ke-thua/, chỉ đo thêm phần còn thiếu. Viết script tự kiểm nhất quán trong cong-cu/ và chạy nó. Commit. Dòng cuối: KET <số dòng> dòng · <số xung đột> xung đột.',
  // Lượt 2 — người điều phối soát ra-bang 8806c90: lỗi NGHĨA của phép đo + thiếu phủ.
  'doc-2': 'Lượt 2: bảng ra/bang.json (commit 8806c90) có hai lớp lỗi, sửa cả hai rồi commit. '
    + '(A) Phép đo trên HỘP GỘP: dòng gộp khối hai bên trái/phải mà đo kích thước MỘT chiếc là sai nghĩa — banh-rong (dy 0,7 trên banh-1t+1p+2t ra cả vệt ~3,3 m), be-phong-rong (dy 0,56 trên bp-hop-t+p ra ~2 m), banh-vet (dy trên hộp gộp là mép ngoài–mép ngoài, không phải tâm–tâm 2,65), giam-xoc-cao, banh-duong-kinh, ang-ten-cao. Kích thước một chiếc thì liệt kê MỘT khối (hoặc tách mỗi bên một dòng); vệt tâm–tâm thì đo cy của banh-1p trừ cy của banh-1t → ghi hai dòng cy ±1,325. Thêm vào cong-cu/kiem-bang.py luật bắt lớp lỗi này (dòng nhiều khối mà do là dx/dy/dz của một chiếc, hoặc khối hai bên t/p gộp mà đo dy) và chứng minh nó đỏ trên bảng cũ. '
    + '(B) Thiếu phủ: bảng chỉ có kích thước, gần như không có VỊ TRÍ. Mỗi bộ phận chính (thân lõi, hông loe, nóc, cabin, mũi, đuôi, cửa đuôi, gầm, bệ phóng hai bên, giá đèn, ăng-ten, giảm chấn) cần đủ để đặt được nó: x0 hoặc x1 (dọc), z0 hoặc z1 (cao), cy nếu lệch tâm — từ TOP/REAR theo thước từng trục, thiếu mới lấy phối cảnh. Cao cabin, cao nóc, cao mũi, cao đuôi đều đang thiếu. Mọi bộ phận trong ke-thua/cay-worlds.json phải có ít nhất một dòng hoặc ghi lý do bỏ trong ra/xung-dot.md. '
    + 'Dòng cuối: KET <số dòng> dòng · <số xung đột> xung đột · kiểm gộp: đỏ trên bảng cũ <có/không>.',
  // Lượt 3 — soát bảng 87 dòng (chưa commit): mâu thuẫn trong bảng mà kiem-bang không bắt.
  'doc-3': 'Lượt 3 (ngắn): bảng ra/bang.json hiện có 87 dòng, CHƯA commit. Ba việc rồi commit: '
    + '(A) Mâu thuẫn nội bộ: giam-xoc-cao dz 1,26 nhưng giam-xoc-z1 − giam-xoc-z0 = 1,83 − 0,96 = 0,87. Đo lại từ REAR theo thước trục z, giữ một bộ số nhất quán. '
    + '(B) Thêm vào cong-cu/kiem-bang.py luật nhất quán cùng khối: có đủ x0,x1 thì dx = x1−x0 và cx = (x0+x1)/2 (sai lệch ≤ tổng dung sai), tương tự y, z; dòng nguồn rear không được đo trục x, dòng nguồn top không được đo trục z. Chạy, chứng minh nó đỏ trên bảng hiện tại (ca giam-xoc), rồi sửa bảng cho xanh. Sửa luôn nguồn của giam-xoc-x0/x1 (rear không cho x). '
    + '(C) git add -A rồi git commit. Dòng cuối: KET <số dòng> dòng · kiểm nhất quán: đỏ trước sửa <số dòng đỏ> · xanh sau sửa <có/không>.',
  // Lượt 4 — anh 06/12/2026 "nhìn chiều rộng đã sai ngay mà vẫn hoàn hảo": bảng lấy rộng 3,6 / cao 3,2 của tờ thông số + thước riêng từng trục → hình vẽ bị ép về bảng, sai rộng không lộ.
  'doc-4': 'Lượt 4: luật nguồn ĐÃ ĐỔI, đọc lại CLAUDE.md mục 1–2 trước. Hình vẽ thắng; chỉ dài tổng 8,2 m lấy từ tờ thông số; MỘT px/m mỗi hình (TOP 51,71 cả hai trục, REAR neo rộng tổng = rộng tổng TOP). '
    + 'Việc: (A) đo lại trên TOP rộng tổng (mép ngoài bánh trái–phải) bằng px/51,71; đo REAR rộng tổng px và cao tổng px, px/m REAR = px rộng REAR / rộng tổng TOP. (B) Tính lại MỌI dòng ra/bang.json có trục y (từ TOP hoặc REAR) và trục z (từ REAR) theo thước mới — số đang theo thước riêng trục cũ đều sai. Dòng trục x giữ nguyên (thước dọc không đổi). '
    + '(C) Thêm vào cong-cu/kiem-bang.py luật: tỉ lệ rộng tổng / dài tổng của bảng phải bằng tỉ lệ px của TOP (310/424) sai ≤ 3%, và cao tổng / rộng tổng bằng tỉ lệ px REAR (242/485) sai ≤ 3%; chứng minh luật ĐỎ trên bảng cũ (rộng 3,6) rồi XANH sau sửa. (D) Ghi mâu thuẫn tờ thông số 3,6 / 3,2 vào ra/xung-dot.md. (E) git add -A, commit một dòng. '
    + 'Dòng cuối: KET <số dòng> dòng · rộng tổng <m> · cao tổng <m> · luật tỉ lệ: đỏ trên bảng cũ <có/không> · xanh sau sửa <có/không>.',
  // Lượt 5 — dựng lượt 3 đứng yên ở top 76 / rear 75 dù bảng ĐẠT 83/87: kiem_bang.py (điều phối) đỏ 48 dòng — giá trị ≠ px / thước ghi ngay bên cạnh
  // (than-loi-rong 172 px / 51,71 = 3,33 m mà ghi 1,20; banh-duong-kinh 125 / 80,9 = 1,55 mà ghi 1,92), dòng bánh không có số px, 33 dòng kế thừa / phối cảnh.
  'doc-5': 'Lượt 5: bảng ra/bang.json KHÔNG theo hình vẽ. Điều phối kiểm bằng python3 -I /Users/htuan/Me/GitHub/earns-marketing-os-v2/apps/xuong-video/vu-tru/teardown/xr30/tong-the/b2/vong/kiem_bang.py ra/bang.json <thước> '
    + '(thước = /Users/htuan/may-ky-su/xr30-do/vao/bong/thuoc-top-rear.json: TOP 51,71 px/m khung [9,5,319,429], REAR 80,9 px/m khung [4,0,489,242]) → đỏ 48 dòng. Chạy nó trước để thấy danh sách. '
    + 'Luật của cổng: dòng nguồn top/rear ghi cach_do đúng dạng "TOP <N> px / 51,71 px/m" hoặc "REAR <N> px / 80,9 px/m", N đo TRÊN ẢNH bằng script (không ước), từ gốc tọa độ của bảng (x từ mũi xe = mép trên khung TOP; z từ mặt đất = đáy khung REAR; y từ trục giữa), và |gia_tri| = N / px/m. '
    + 'Việc: (A) đo lại TỪ ẢNH mọi dòng đỏ: ảnh /Users/htuan/may-ky-su/xr30-do/vao/bong/top.png và rear.png; viết script cong-cu/do-px.py in số px cho từng phép đo (cột/hàng mép) để soát lại được. (B) Dòng nguồn ke-thua / phoi-canh mà bộ phận NHÌN THẤY trên TOP (trục x, y) hoặc REAR (trục y, z) → đo lại từ hình, đổi nguồn top/rear; chỉ giữ phối cảnh cho phần không thấy ở hai hình. Đặc biệt bánh: đường kính (REAR cao lốp), bề rộng một lốp (TOP), tâm từng trục (TOP), tâm trái/phải y (TOP) — ba cặp bánh nhìn rõ trên TOP. '
    + '(C) Chạy lại kiem_bang.py tới khi "dat": true, chạy cả cong-cu/kiem-bang.py của mình. (D) git add -A, commit một dòng. '
    + 'Dòng cuối: KET <số dòng> dòng · kiem_bang <dat true/false> · nguồn top <n> rear <n> phối cảnh <n> · đường kính bánh <m> · rộng lốp <m> · tâm bánh y ±<m>.',
  // Lượt 6 — kiem_bang xanh nhưng số px tự khai sai chỗ (tâm bánh 68,5 px = ±1,32 m, hình ±2,2 m; cửa đuôi z1 3,09 > cao xe 2,99) → Trường dựng theo, rear tụt 74,6 → 67,7.
  // chieu_bang.py chiếu chính các khối của bảng lên hai hình: bảng hiện tại chỉ trùng top 65,3 / rear 62,0.
  'doc-6': 'Lượt 6: bảng đã qua kiem_bang nhưng CHIẾU RA KHÔNG TRÙNG HÌNH VẼ. Cổng mới của điều phối: python3 -I /Users/htuan/Me/GitHub/earns-marketing-os-v2/apps/xuong-video/vu-tru/teardown/xr30/tong-the/b2/vong/chieu_bang.py ra/bang.json /Users/htuan/may-ky-su/xr30-do/vao/bong/thuoc-top-rear.json /Users/htuan/may-ky-su/xr30-do/ra/bong/mask-ve-top.png /Users/htuan/may-ky-su/xr30-do/ra/bong/mask-ve-rear.png ra/chieu-bang.jpg '
    + '— nó dựng hộp từng khối từ chính các dòng bảng (luật suy trục ghi đầu tệp), chiếu xuống TOP và REAR, so IoU với mặt nạ bản vẽ; ảnh ra/chieu-bang.jpg: đen = trùng, xanh nhạt = chỉ hình vẽ có (bảng thiếu), đỏ = chỉ bảng có (bảng thừa). Hiện: top 65,3% rear 62,0% — bánh của bảng nằm lọt trong thân (tâm ±1,32 m) trong khi hình vẽ bánh ở cột ngoài; nhiều khối thiếu trục y. '
    + 'Đọc ảnh đó trước (Read) rồi làm: (A) đo lại từ mặt nạ bằng script (cong-cu/do-px.py), không ước: tâm bánh trái/phải y và bề rộng lốp trên TOP (ba cặp), đường kính lốp + tâm y lốp trên REAR; mọi z1 không vượt cao xe. '
    + '(B) Khối nào trên bảng còn thiếu trục (thieu_truc trong kết quả) thì bổ sung trục đó đo từ hình; vùng xanh nhạt lớn mà chưa có khối nào (hông xe, vè bánh, mũi/đuôi bo) thì THÊM khối + dòng mới (id mới, nguồn top/rear, cach_do "TOP <N> px / 51,71 px/m"). '
    + '(C) Lặp tới khi chieu_bang.py trả "dat": true (top ≥ 95 VÀ rear ≥ 95 VÀ không khối nào > 15% ngoài hình) VÀ kiem_bang.py (cùng thư mục) "dat": true. (D) git add -A, commit một dòng. '
    + 'Dòng cuối: KET <số dòng> dòng · chieu top <n>% rear <n>% · kiem_bang <true/false> · tâm bánh y ±<m> · rộng lốp <m> · số khối <n>.',
};
function chieuBang(bang, anh) {
  const D = `${KY}/xr30-do`, a = ['-I', path.join(T, 'chieu_bang.py'), bang, `${D}/vao/bong/thuoc-top-rear.json`, `${D}/ra/bong/mask-ve-top.png`, `${D}/ra/bong/mask-ve-rear.png`, anh];
  try { return JSON.parse(execFileSync(PY, a, { encoding: 'utf8' })); } catch (e) { return JSON.parse(e.stdout); }
}
if (LOI_DOC[PHA]) {
  const R = `${KY}/xr30-bang`;
  const kq = await chayAgent(SO, 'uyen', R, LOI_DOC[PHA], { phutToiDa: 40 });
  SO.ket = kq; luu();
  const b = docJ(`${R}/ra/bang.json`);
  if (!b?.hang?.length) { log('✗ không có ra/bang.json hợp lệ'); process.exit(1); }
  const thieu = b.hang.filter((h) => !DO_HOP.includes(h.do) || typeof h.gia_tri !== 'number' || !Array.isArray(h.khoi));
  const nguon = b.hang.reduce((m, h) => ((m[h.nguon] = (m[h.nguon] ?? 0) + 1), m), {});
  SO.bang = { so_hang: b.hang.length, sai_mau: thieu.map((h) => h.id), nguon, commit: git(R, 'log', '--oneline', '-1') };
  log(`bảng: ${b.hang.length} dòng · sai mẫu ${thieu.length} · nguồn ${JSON.stringify(nguon)} · ${SO.bang.commit}`);
  try { SO.kiem_bang = JSON.parse(execFileSync(PY, ['-I', path.join(T, 'kiem_bang.py'), `${R}/ra/bang.json`, `${KY}/xr30-do/vao/bong/thuoc-top-rear.json`], { encoding: 'utf8' })); }
  catch (e) { SO.kiem_bang = JSON.parse(e.stdout); }
  luu(); log(`điều phối kiểm bảng theo hình: ${SO.kiem_bang.dat ? 'ĐẠT' : `ĐỎ ${SO.kiem_bang.so_loi} dòng`} · ngoài hình ${SO.kiem_bang.ngoai_hinh}`);
  SO.chieu_bang = chieuBang(`${R}/ra/bang.json`, path.join(T, `chieu-bang-${PHA}.jpg`));
  luu(); log(`điều phối chiếu bảng lên hình: top ${SO.chieu_bang.top}% · rear ${SO.chieu_bang.rear}% → ${SO.chieu_bang.dat ? 'ĐẠT' : 'ĐỎ'} · ảnh ${path.join(T, `chieu-bang-${PHA}.jpg`)}`);
}
if (PHA === 'do') {
  // Máy đo (repo xr30-do): viết bộ đo xác định bảng ↔ khoi.json + tự kiểm biết báo sai. Người điều phối phá thử lại sau.
  const R = `${KY}/xr30-do`;
  const kq = await chayAgent(SO, 'nhan', R,
    'Đọc CLAUDE.md rồi làm đủ 4 mục phần "Phải ra": cong-cu/do_bang.py, cong-cu/tu_kiem.py (chạy và mọi ca ĐẠT), ra/do-mau.json, so-tay.md, commit. Dòng cuối: KET do-mau DAT <n>/<N> · tu_kiem <số ca đạt>/<số ca>.', { phutToiDa: 25 });
  SO.ket = kq; SO.commit = git(R, 'log', '--oneline', '-1'); log(SO.commit);
}
if (PHA === 'do-bong') {
  // Máy đo (repo xr30-do) viết thêm bộ so DÁNG bản vẽ ↔ bản dựng cho ảnh cổng (anh 06/12/2026: "mày phải để agent sửa" — điều phối không tự viết bộ đo).
  const R = `${KY}/xr30-do`;
  const kq = await chayAgent(SO, 'nhan', R,
    'Việc mới: viết cong-cu/do_bong.py — so DÁNG xe trên bản vẽ với bản dựng, từng hình chiếu top và rear. Đầu vào trong vao/bong/: top.png, rear.png (bản vẽ), dung-top.png, dung-rear.png (ảnh Blender của bản dựng, nền xám phẳng), thuoc-top-rear.json (top_px / rear_px = khung [x0,y0,x1,y1] của xe trên bản vẽ, kèm px/m), khoi.json (hộp từng khối của bản dựng, mét: x mũi→đuôi, y+ bên phải, z lên). '
    + 'Yêu cầu: (1) bóng bản vẽ: chỉ trong khung top_px / rear_px, bỏ nền giấy, khung kẻ, thước, chữ, mặt đất / đá ở hình rear — chỉ giữ thân xe; (2) bóng bản dựng: điểm khác nền xám; (3) đưa hai bóng về CÙNG thang mét (bản vẽ theo px/m trong thước; bản dựng theo hộp cả xe trong khoi.json) và canh tâm, KHÔNG kéo giãn mỗi bóng cho vừa khung riêng (to sai thì phải lộ ra); (4) in và ghi JSON: IoU % mỗi hình chiếu + lệch dài/rộng/cao (m) + ảnh khác biệt <ra>/bong-<view>.png (xanh = chỉ bản vẽ có, đỏ = chỉ bản dựng có, xám = trùng). '
    + 'Lệnh: python3 cong-cu/do_bong.py --ve-top vao/bong/top.png --ve-rear vao/bong/rear.png --dung-top vao/bong/dung-top.png --dung-rear vao/bong/dung-rear.png --thuoc vao/bong/thuoc-top-rear.json --khoi vao/bong/khoi.json --ra <thư mục>. '
    + 'Thêm ca vào cong-cu/tu_kiem.py: bóng giống hệt → 100; dời 20% → thấp hẳn; phóng 1,3 lần → thấp hẳn; chạy và mọi ca ĐẠT. Chạy thật trên vao/bong ra ra/bong/, tự xem ảnh khác biệt thu nhỏ xem bóng bản vẽ có sạch không (không dính đất / thước). Ghi so-tay.md. Commit message MỘT dòng. '
    + 'Dòng cuối: KET top IoU <n>% · rear IoU <n>% · tu_kiem <đạt>/<tổng>.', { phutToiDa: 25 });
  SO.ket = kq; SO.commit = git(R, 'log', '--oneline', '-1'); log(SO.commit);
}
if (PHA === 'do-bong-2') {
  // Anh 06/12/2026 "95% trùng mới đc": cổng dáng là IoU ≥95% — bóng bản vẽ phải SẠCH thì con số mới có nghĩa.
  const R = `${KY}/xr30-do`;
  const kq = await chayAgent(SO, 'nhan', R,
    'Sửa cong-cu/do_bong.py (đang chạy được, commit trước đó của mày). Lỗi: bóng bản vẽ REAR bị tô kín khoảng trống giữa hai bánh dưới gầm xe (vùng giấy trắng bị bánh + dải đất đá bao quanh nên flood từ mép không vào được, rồi bị lấp thành "xe"). Hệ quả: rear IoU thấp giả, cổng 95% không bao giờ đạt dù xe đúng. '
    + 'Yêu cầu: (1) bỏ hẳn dải mặt đất / đá / bóng đổ ở đáy hình rear (và mọi vùng giấy trắng kín không phải thân xe) — giấy trắng là nền dù bị bao kín; chỉ lấp lỗ nhỏ do nét vẽ; (2) soát luôn bóng TOP cùng kiểu lỗi; (3) ghi ảnh bóng bản vẽ đã tách <ra>/mask-ve-top.png và <ra>/mask-ve-rear.png để người khác soát bằng mắt, thu nhỏ rồi tự xem; (4) thêm ca vào cong-cu/tu_kiem.py: hình có vùng trắng kín giữa hai khối đặc → vùng đó KHÔNG thuộc bóng; (5) chạy lại trên vao/bong ra ra/bong/ với --nen-top 206,212,218 --nen-rear 206,212,218 (màu nền thật của ảnh Blender). Ghi so-tay.md, commit message MỘT dòng. '
    + 'Dòng cuối: KET top IoU <n>% · rear IoU <n>% · tu_kiem <đạt>/<tổng>.', { phutToiDa: 25 });
  SO.ket = kq; SO.commit = git(R, 'log', '--oneline', '-1'); log(SO.commit);
}
if (PHA === 'do-bong-3') {
  // do-bong-2 làm mặt nạ bản vẽ THỦNG: vệt sáng trắng trong thân xe bị tính là nền → trần IoU top 91,2% < cổng 95%, Trường không bao giờ qua (đo 06/12/2026 14:55).
  const R = `${KY}/xr30-do`;
  const kq = await chayAgent(SO, 'nhan', R,
    'Sửa cong-cu/do_bong.py, phần mặt nạ BẢN VẼ (cả top lẫn rear). Lỗi hiện tại: phân loại theo màu từng điểm nên mọi vệt sáng / mảng trắng BÊN TRONG thân xe (mặt kính, mép tấm, đèn, vùng tô sáng) bị tính là nền → mask-ve-top.png thủng lỗ chỗ; một bản dựng đặc hoàn hảo cũng chỉ đạt IoU 91,2% ở top. '
    + 'Cách đúng: (1) tách điểm xe như hiện tại, bỏ dải đất cuối như hiện tại; (2) LẤP mọi lỗ kín (vùng nền không nối ra mép ảnh) có diện tích < 3% diện tích hộp xe; lỗ lớn hơn thì giữ là nền (khoảng gầm giữa bánh ở rear nối ra mép dưới sau khi bỏ dải đất nên vẫn là nền); (3) đóng khe nét vẽ 1–2 điểm trước khi lấp để vệt sáng chạm mép thân cũng được lấp. '
    + 'Kiểm: chạy python3 cong-cu/do_bong.py như so-tay.md ra ra/bong/; chạy python3 /Users/htuan/Me/GitHub/earns-marketing-os-v2/apps/xuong-video/vu-tru/teardown/xr30/tong-the/b2/vong/tran_thuoc.py ra/bong → trần top và rear đều ≥ 99; thu nhỏ mask-ve-top.png / mask-ve-rear.png rồi xem: thân xe đặc, khoảng gầm giữa bánh rear vẫn trắng, không dính thước / chữ. Thêm ca tu_kiem: hình có lỗ nhỏ trong thân → được lấp; hình có vùng trắng lớn nối mép dưới → không lấp. Cập nhật so-tay.md. Commit message MỘT dòng. '
    + 'Dòng cuối: KET tran top <n>% · tran rear <n>% · tu_kiem <đạt>/<tổng>.', { phutToiDa: 25 });
  SO.ket = kq; SO.commit = git(R, 'log', '--oneline', '-1'); log(SO.commit);
}
if (PHA === 'mat-na-2') {
  // Soát mat-na-so.jpg sau mat-na-1 (06/12/2026 16:40): rear lấp cả dải đất giữa hai bánh (đá xám dính vào lốp nên cùng thành phần) — ~8% diện tích sai,
  // xe dựng đúng cũng không qua 95%. tran_thuoc.py thêm chốt KHE GẦM: cột giữa rear, 12 px đáy khung phải là nền.
  const R = `${KY}/xr30-do`;
  const kq = await chayAgent(SO, 'nhan', R,
    'Sửa cong-cu/do_bong.py hàm drawing_mask, CHỈ phần rear (top đang đúng, đừng đổi kết quả top). Lỗi: bản vẽ rear có khe trắng dưới gầm (khoảng hàng 200–225 của ảnh gốc, giữa hai bánh) và DƯỚI khe là dải đất đá xám tới đáy ảnh; dải đất chạm lốp nên đang bị tính là thân xe. '
    + 'Cách: theo từng CỘT, nếu cột có một đoạn nền (khe gầm) nằm trong 1/3 dưới của khung xe thì mọi điểm phía DƯỚI đoạn nền đó trong cột ấy là đất → nền. Cột bánh không có khe nên giữ nguyên đáy lốp. Sau đó giữ thành phần liên thông lớn nhất như cũ. '
    + 'Kiểm: chạy do_bong.py như so-tay.md ra ra/bong/; chạy python3 -I /Users/htuan/Me/GitHub/earns-marketing-os-v2/apps/xuong-video/vu-tru/teardown/xr30/tong-the/b2/vong/tran_thuoc.py ra/bong vao/bong/thuoc-top-rear.json → phải "khe_gam": true, "khung_dat": true, trần top và rear ≥ 95; mask-ve-top.png phải giống hệt trước khi sửa (so từng điểm). Ghép lại ra/bong/mat-na-so.jpg rồi Read: dưới gầm rear giữa hai bánh là trắng tới đáy, đáy hai lốp còn. '
    + 'tu_kiem.py thêm ca: hình có khe nền dưới gầm và dải đất dưới khe → dải đất thành nền, cột bánh giữ đáy. Chạy tu_kiem. Cập nhật so-tay.md, git add -A, git commit -m một dòng. Lệnh nào bị từ chối thì ghi nguyên văn vào dòng cuối. '
    + 'Dòng cuối: KET khe_gam <true/false> · khung top <px> rear <px> · tran top <n>% rear <n>% · top đổi <số điểm> · tu_kiem <đạt>/<tổng> · commit <mã>.', { phutToiDa: 20 });
  SO.ket = kq; SO.commit = git(R, 'log', '--oneline', '-1'); log(SO.commit);
  SO.kiem = execFileSync(PY, ['-I', path.join(T, 'tran_thuoc.py'), `${R}/ra/bong`, `${R}/vao/bong/thuoc-top-rear.json`], { encoding: 'utf8' }).trim(); log(`điều phối đo lại mặt nạ: ${SO.kiem}`);
}
if (PHA === 'mat-na-1') {
  // Gốc lượt dựng 2 không tiến (06/12/2026 16:12): drawing_mask cắt dải 1/18 đáy ở CẢ top lẫn rear → top mất đuôi 23 px (0,45 m), rear mất đáy bánh 13 px;
  // bảng (dài 8,2) và mặt nạ (7,75) kéo Trường về hai phía. tran_thuoc.py giờ có chốt KHUNG: mặt nạ phải phủ đúng khung xe ±3 px.
  const R = `${KY}/xr30-do`;
  const kq = await chayAgent(SO, 'nhan', R,
    'Sửa cong-cu/do_bong.py hàm drawing_mask, các bước nhỏ, kiểm sau mỗi bước. '
    + '(1) BỎ đoạn xoá dải đáy h//18 (strip_y). Thay bằng: sau khi đóng khe + lấp lỗ, chỉ GIỮ thành phần liên thông lớn nhất của mặt nạ (thân xe; ăng-ten, bệ phóng nối vào thân nên vẫn còn); mọi đốm rời (đá, đất, chữ) bỏ. Áp như nhau cho top và rear. '
    + '(2) Chạy do_bong.py như so-tay.md ra ra/bong/, rồi chạy python3 -I /Users/htuan/Me/GitHub/earns-marketing-os-v2/apps/xuong-video/vu-tru/teardown/xr30/tong-the/b2/vong/tran_thuoc.py ra/bong vao/bong/thuoc-top-rear.json → phải có "khung_dat": true (top lệch 0 px dài thay vì −23; rear 0 thay vì −13) và trần top, rear ≥ 95. '
    + '(3) Ghép một ảnh ra/bong/mat-na-so.jpg: bản vẽ top | mặt nạ top | bản vẽ rear | mặt nạ rear, cạnh dài ≤ 1400 px; thu nhỏ rồi Read để tự xem: đuôi top (chữ 30) còn trong mặt nạ, đáy bánh rear còn, đá dưới đất không dính. '
    + '(4) tu_kiem.py thêm ca: hình xe chạm đáy khung (không có dải đất) → mặt nạ giữ nguyên đáy; hình có đốm rời dưới đáy → đốm bị bỏ. Chạy tu_kiem. '
    + '(5) Cập nhật so-tay.md, git add -A, git commit -m một dòng. Lệnh nào bị từ chối thì ghi nguyên văn vào dòng cuối rồi đi tiếp. '
    + 'Dòng cuối: KET khung top <px> rear <px> · tran top <n>% rear <n>% · tu_kiem <đạt>/<tổng> · commit <mã>.', { phutToiDa: 20 });
  SO.ket = kq; SO.commit = git(R, 'log', '--oneline', '-1'); log(SO.commit);
  SO.kiem = execFileSync(PY, ['-I', path.join(T, 'tran_thuoc.py'), `${R}/ra/bong`, `${R}/vao/bong/thuoc-top-rear.json`], { encoding: 'utf8' }).trim(); log(`điều phối đo lại mặt nạ: ${SO.kiem}`);
}
if (PHA === 'thuoc-1b') {
  // thuoc-1 (15:07) dừng giữa chừng: thuoc-top-rear.json thành hai khối JSON dính nhau, do_bong.py vẫn gọi khoá thước riêng trục.
  const R = `${KY}/xr30-do`;
  const kq = await chayAgent(SO, 'nhan', R,
    'Lượt trước dừng giữa chừng; làm tiếp cho xong, các bước nhỏ, kiểm sau mỗi bước. '
    + '(1) Ghi ĐÈ toàn bộ vao/bong/thuoc-top-rear.json (dùng Write cả tệp, không sửa từng đoạn) đúng nội dung: {"top_px":[9,5,319,429],"rear_px":[4,0,489,242],"top_px_m":51.71,"rear_px_m":80.9,"ve_m":{"dai":8.2,"rong":5.995,"cao":2.991},"ghi_chu":"một px/m mỗi hình cho cả hai trục; TOP neo dài 8,2 m (424 px); REAR neo rộng = rộng TOP 5,995 m (485 px); khớp bảng xr30-bang 19244ff"}. Kiểm bằng python3 -c json.load. '
    + '(2) do_bong.py dòng gọi compare cho top và rear: truyền ruler["top_px_m"] cho cả hai trục của top, ruler["rear_px_m"] cho cả hai trục của rear. grep để chắc không còn chỗ nào đọc top_px_m_rong / top_px_m_dai / rear_px_m_rong / rear_px_m_cao. '
    + '(3) Chạy do_bong.py như so-tay.md ra ra/bong/: lệch rộng top phải khoảng −2,4 m (bản dựng hiện rộng 3,6 m, hình 5,995 m). '
    + '(4) Mặt nạ thủng: đóng khe 1–2 điểm, rồi lấp mọi lỗ kín (không nối ra mép ảnh) nhỏ hơn 3% diện tích hộp xe; khoảng gầm rear nối mép dưới vẫn là nền. Chạy python3 /Users/htuan/Me/GitHub/earns-marketing-os-v2/apps/xuong-video/vu-tru/teardown/xr30/tong-the/b2/vong/tran_thuoc.py ra/bong → top và rear ≥ 99. '
    + '(5) tu_kiem.py thêm ca: mặt nạ dựng = mặt nạ vẽ kéo rộng 20% theo ngang → IoU < 90 và le_rong_m > 0; mặt nạ dựng = mặt nạ vẽ → IoU ≥ 99; lỗ nhỏ trong thân được lấp; vùng trắng lớn nối mép dưới không lấp. Chạy tu_kiem. '
    + '(6) Cập nhật so-tay.md, rồi git add -A và git commit -m một dòng. Lệnh nào bị từ chối thì ghi nguyên văn lệnh vào dòng cuối rồi đi tiếp bước sau. '
    + 'Dòng cuối: KET lệch rộng top <m> · rear <m> · IoU top <n>% rear <n>% · tran top <n>% rear <n>% · tu_kiem <đạt>/<tổng> · commit <mã hoặc lệnh bị từ chối>.', { phutToiDa: 30 });
  SO.ket = kq; SO.commit = git(R, 'log', '--oneline', '-1'); log(SO.commit);
}
if (PHA === 'thuoc-1') {
  // Gốc lỗi anh chửi 06/12/2026: compare() quy đổi bản vẽ bằng px/m RIÊNG từng trục (top 51,71 dọc · 86,11 ngang) → hình vẽ bị kéo về đúng hộp của bảng, le_rong_m luôn ≈ 0, bản dựng hẹp 40% vẫn "hoàn hảo".
  const R = `${KY}/xr30-do`;
  const kq = await chayAgent(SO, 'nhan', R,
    'Sửa cong-cu/do_bong.py (và vao/bong/thuoc-top-rear.json) — hai việc, rồi commit. '
    + '(A) THƯỚC MỘT TRỤC: hiện compare() đổi bản vẽ ra mét bằng px/m riêng từng trục (top_px_m_dai 51,71 khác top_px_m_rong 86,11; rear 134,72 khác 75,62) → hình vẽ bị ép về đúng kích thước bảng nên lệch rộng luôn ≈ 0 dù bản dựng hẹp hơn hình 40%. Đổi: mỗi hình MỘT px/m cho cả hai trục. TOP: px/m = chiều dài px của xe trong top_px / 8,2 m (≈ 51,71). REAR: px/m = chiều rộng px của xe trong rear_px / (rộng tổng TOP tính bằng m vừa đo). Ghi vào thuoc-top-rear.json khoá top_px_m, rear_px_m và ve_m = {dai, rong, cao} đo từ hình; XOÁ các khoá thước riêng trục để không ai dùng lại. Bản dựng vẫn đổi ra mét theo hộp thật của khoi.json như hiện tại (đó là kích thước thật của bản dựng). '
    + 'do-bong.json thêm cho mỗi hình ve_m và dung_m (rộng/dài hoặc rộng/cao, mét) cạnh le_rong_m để người xem thấy hình rộng bao nhiêu, dựng rộng bao nhiêu. '
    + '(B) MẶT NẠ THỦNG: phân loại theo màu từng điểm làm vệt sáng / mảng trắng trong thân xe bị tính là nền → mask-ve-top.png thủng, một bản dựng đặc hoàn hảo cũng chỉ đạt 91,2% ở top. Sửa: đóng khe nét 1–2 điểm, rồi lấp mọi lỗ kín (vùng nền không nối ra mép ảnh) nhỏ hơn 3% diện tích hộp xe; lỗ lớn hơn giữ là nền (khoảng gầm giữa bánh rear nối mép dưới sau khi bỏ dải đất nên vẫn là nền). '
    + 'Kiểm: (1) chạy do_bong.py như so-tay.md ra ra/bong/: lệch rộng top phải ÂM lớn (bản dựng hiện rộng 3,6 m, hình ~6 m) — nếu vẫn ≈ 0 là chưa sửa; (2) chạy python3 /Users/htuan/Me/GitHub/earns-marketing-os-v2/apps/xuong-video/vu-tru/teardown/xr30/tong-the/b2/vong/tran_thuoc.py ra/bong → trần top và rear đều ≥ 99; (3) tu_kiem thêm ca: mặt nạ dựng là mặt nạ vẽ kéo rộng 20% theo trục ngang → IoU phải tụt dưới 90 và le_rong_m dương; mặt nạ đúng bằng mặt nạ vẽ → IoU ≥ 99; lỗ nhỏ trong thân → được lấp; vùng trắng lớn nối mép dưới → không lấp. Chứng minh ca kéo rộng 20% ĐẠT trên mã mới và TRƯỢT trên mã cũ (thước riêng trục). Cập nhật so-tay.md. git add -A, commit một dòng. '
    + 'Dòng cuối: KET hình top rộng <m> dài <m> · rear rộng <m> cao <m> · lệch rộng top hiện tại <m> · tran top <n>% rear <n>% · tu_kiem <đạt>/<tổng> · ca rộng 20%: mã cũ <đạt/trượt> mã mới <đạt/trượt>.', { phutToiDa: 30 });
  SO.ket = kq; SO.commit = git(R, 'log', '--oneline', '-1'); log(SO.commit);
}
if (PHA === 'dung') {
  // Máy dựng (repo xr30-dung): sửa khoi.py tới khi mọi dòng bảng trong dung sai. Bảng + bộ đo chép vào và KHOÁ ghi;
  // điều phối đo lại bằng BẢN GỐC của bộ đo (repo xr30-do) sau mỗi lượt — không tin con số agent tự báo.
  const R = `${KY}/xr30-dung`, BANG = `${KY}/xr30-bang/ra/bang.json`, DO = `${KY}/xr30-do/cong-cu/do_bang.py`;
  // Tầng 0 — BẢNG THEO HÌNH: bảng có giá trị ≠ px / thước thì dựng khớp bảng vẫn lệch hình (lượt 3 đứng yên 76/75 vì thế).
  try { SO.kiem_bang = JSON.parse(execFileSync(PY, ['-I', path.join(T, 'kiem_bang.py'), BANG, `${KY}/xr30-do/vao/bong/thuoc-top-rear.json`], { encoding: 'utf8' })); }
  catch (e) { SO.kiem_bang = JSON.parse(e.stdout); }
  if (!SO.kiem_bang.dat) { SO.ket_thuc = 'bang_lech_hinh'; luu(); log(`⛔ BẢNG KHÔNG THEO HÌNH VẼ (${SO.kiem_bang.so_loi} dòng giá trị ≠ px / thước) — không chạy Trường; chạy pha doc-5`); process.exit(2); }
  // Tầng 0b — BẢNG CHIẾU RA PHẢI TRÙNG HÌNH: px tự khai đúng phép chia vẫn có thể đo sai chỗ (lượt 4 tụt rear 74,6 → 67,7 vì thế).
  SO.chieu_bang = chieuBang(BANG, path.join(T, 'chieu-bang-dung.jpg'));
  if (!SO.chieu_bang.dat) { SO.ket_thuc = 'bang_chieu_lech_hinh'; luu(); log(`⛔ BẢNG CHIẾU RA KHÔNG TRÙNG HÌNH (top ${SO.chieu_bang.top}% · rear ${SO.chieu_bang.rear}%, cần ≥ ${SO.chieu_bang.nguong}) — không chạy Trường; chạy pha doc-6 · ảnh ${path.join(T, 'chieu-bang-dung.jpg')}`); process.exit(2); }
  fs.copyFileSync(BANG, `${R}/vao/bang.json`); fs.copyFileSync(DO, `${R}/cong-cu/do_bang.py`);
  // Cổng DÁNG (anh 06/12/2026 "95% trùng mới đc"): bộ so bóng của máy đo, chép vào + khoá ghi như bộ đo bảng.
  const DO_BONG = `${KY}/xr30-do/cong-cu/do_bong.py`, VB = `${KY}/xr30-do/vao/bong`, NGUONG = Number(arg('--nguong', 95));
  fs.mkdirSync(`${R}/vao/bong`, { recursive: true }); fs.copyFileSync(DO_BONG, `${R}/cong-cu/do_bong.py`);
  for (const f of ['top.png', 'rear.png', 'thuoc-top-rear.json']) fs.copyFileSync(`${VB}/${f}`, `${R}/vao/bong/${f}`);
  const doBong = (nhan) => {
    const ra = `/tmp/xr30-bong-${nhan}`; fs.mkdirSync(ra, { recursive: true });
    execFileSync(PY, ['-I', DO_BONG, '--ve-top', `${VB}/top.png`, '--ve-rear', `${VB}/rear.png`, '--dung-top', `${R}/xem-top.png`, '--dung-rear', `${R}/xem-rear.png`,
      '--thuoc', `${VB}/thuoc-top-rear.json`, '--khoi', `${R}/khoi.json`, '--nen-top', '206,212,218', '--nen-rear', '206,212,218', '--ra', ra], { encoding: 'utf8' });
    const d = docJ(`${ra}/do-bong.json`); const b = { top: d.top.iou_pct, rear: d.rear.iou_pct, json: `${ra}/do-bong.json` };
    log(`dáng ${nhan}: top IoU ${b.top}% · rear IoU ${b.rear}% (cổng ${NGUONG}%)`); return b;
  };
  const doLai = (nhan) => {
    execFileSync(PY, ['khoi.py'], { cwd: R, encoding: 'utf8' });
    const ra = `/tmp/xr30-do-${nhan}.json`;
    execFileSync(PY, [DO, '--bang', BANG, '--khoi', `${R}/khoi.json`, '--ra', ra], { encoding: 'utf8' });
    const d = docJ(ra); log(`đo ${nhan}: ĐẠT ${d.dat}/${d.tong} · trượt ${d.truot.length} · thiếu khối ${d.thieu_khoi.length}`);
    return { dat: d.dat, tong: d.tong, truot: d.truot, thieu_khoi: d.thieu_khoi };
  };
  // CỔNG (anh 06/12/2026: "xem từng bước có ổn không trước khi mở rộng"): mặc định MỘT lượt rồi dừng;
  // sau lượt: dựng Blender, ghép ảnh bản vẽ ↔ bản dựng + số dòng đạt, ghi nhật ký worlds, chờ anh gật mới chạy tiếp.
  const cong = (nhan) => {
    execFileSync(BLENDER, ['-b', '-P', 'dung.py'], { cwd: R, encoding: 'utf8', stdio: 'pipe' });
    const bong = doBong(nhan);
    const anh = path.join(T, `cong-dung-${nhan}.jpg`);
    execFileSync(PY, [path.join(T, 'cong_anh.py'), R, `/tmp/xr30-do-${nhan}.json`, anh, '/tmp/xr30-do-truoc.json', bong.json], { encoding: 'utf8' });
    log(`CỔNG ${nhan}: ${anh}`); return { anh, bong };
  };
  SO.truoc = doLai('truoc'); { const c = cong('truoc'); SO.anh_truoc = c.anh; SO.truoc.bong = c.bong; } luu();
  // Tầng 1 — TRẦN THƯỚC: bản dựng đặc tốt nhất cũng chỉ trùng tới mức này; trần < cổng thì không cho dựng, sửa thước trước.
  SO.tran = JSON.parse(execFileSync(PY, ['-I', path.join(T, 'tran_thuoc.py'), path.dirname(SO.truoc.bong.json), `${VB}/thuoc-top-rear.json`], { encoding: 'utf8' })); luu();
  log(`trần thước: top ${SO.tran.top}% · rear ${SO.tran.rear}% (cổng ${NGUONG}%)`);
  const diemMin = (b) => Math.min(b.top, b.rear);
  if (!SO.tran.khung_dat) { SO.ket_thuc = 'khung_mat_na'; log(`⛔ MẶT NẠ BẢN VẼ SAI (khung px rộng/dài: top ${SO.tran.khung.top} · rear ${SO.tran.khung.rear} · khe gầm ${SO.tran.khe_gam}) — không chạy Trường; sửa mặt nạ (pha mat-na-N)`);
    baoCty('truong', `◆ XR-30 Scorpion 3D: ⛔ mặt nạ bản vẽ cụt (top ${SO.tran.khung.top} px) — chờ sửa mặt nạ`); }
  else if (SO.tran.top < NGUONG || SO.tran.rear < NGUONG) { SO.ket_thuc = 'tran_thuoc'; log(`⛔ THƯỚC KHÔNG CHO ĐẠT ${NGUONG}% — không chạy Trường; sửa mặt nạ bản vẽ trước (pha do-bong-3)`);
    baoCty('truong', `◆ XR-30 Scorpion 3D: ⛔ thước trần top ${SO.tran.top}% · rear ${SO.tran.rear}% < ${NGUONG}% — chờ sửa thước`); }
  const LUOT = Number(arg('--luot', 1));
  for (let n = 1; n <= LUOT && !SO.ket_thuc; n++) {
    const truocLuot = SO.sau ?? SO.truoc;
    const kq = await chayAgent(SO, 'truong', R,
      `Lượt ${n}: đọc CLAUDE.md, làm đúng "Mỗi lượt". Hiện bảng ${(SO.sau ?? SO.truoc).dat}/${SO.truoc.tong} dòng đạt · dáng top IoU ${(SO.sau ?? SO.truoc).bong.top}% · rear IoU ${(SO.sau ?? SO.truoc).bong.rear}%. `
      + `CỔNG (anh chốt): top IoU ≥ ${NGUONG}% VÀ rear IoU ≥ ${NGUONG}% VÀ bảng ${SO.truoc.tong}/${SO.truoc.tong}. Đo dáng: chạy Blender rồi python3 -I cong-cu/do_bong.py --ve-top vao/bong/top.png --ve-rear vao/bong/rear.png --dung-top xem-top.png --dung-rear xem-rear.png --thuoc vao/bong/thuoc-top-rear.json --khoi khoi.json --nen-top 206,212,218 --nen-rear 206,212,218 --ra thu/bong `
      + `→ thu/bong/bong-top.png, bong-rear.png (xanh = bản vẽ có mà xe chưa có → thêm / nới khối; đỏ = xe thừa → bớt / thu). Thu nhỏ hai ảnh khác biệt rồi xem, sửa HÌNH khối (bo góc, vát, loe hông, giảm chấn, bệ phóng…) cho bóng khớp, giữ bảng không trượt. Lặp đo–sửa tới khi qua cổng: ĐO DÁNG LẠI SAU MỖI ĐỢT SỬA (chậm nhất 5 phút một lần, ghi đè thu/bong/do-bong.json) — máy điều phối chỉ thấy tiến qua tệp đó, 15 phút không có số đo mới tốt hơn là phiên bị dừng. Commit sau mỗi đợt tiến (git add -A rồi git commit), không đợi cuối lượt. Dòng cuối: KET DAT <n>/<N> · top <n>% · rear <n>%.`,
      { phutToiDa: 40, theoDoi: { tep: `${R}/thu/bong/do-bong.json`, phutKhongTien: 15, diem: (j) => ({ d: Math.min(j.top.iou_pct, j.rear.iou_pct), chu: `top ${j.top.iou_pct}% · rear ${j.rear.iou_pct}%` }) }, cam: 'vao/:cong-cu/do_bang.py:cong-cu/do_bong.py:camera-pc.json:de/', themQuyen: [`Bash(${BLENDER}:*)`] });
    SO.sau = doLai(`sau-${n}`); SO.sau.commit = git(R, 'log', '--oneline', '-1'); SO.sau.agent_bao = kq.ket.split('\n').pop(); { const c = cong(`sau-${n}`); SO.sau.anh = c.anh; SO.sau.bong = c.bong; } luu();
    // Tầng 2 — TIẾN SAU MỖI LƯỢT (điều phối đo lại bằng bộ đo gốc): điểm = min(top, rear); tăng < 1 điểm hoặc trong lượt đứng yên 15 phút → dừng vòng.
    const tien = Math.round((diemMin(SO.sau.bong) - diemMin(truocLuot.bong)) * 10) / 10;
    const dongTien = `lượt ${n}: top ${truocLuot.bong.top}→${SO.sau.bong.top}% · rear ${truocLuot.bong.rear}→${SO.sau.bong.rear}% · bảng ${SO.sau.dat}/${SO.sau.tong} · tiến ${tien >= 0 ? '+' : ''}${tien} điểm`;
    (SO.tien_trien ??= []).push(dongTien); luu(); log(`📈 ${dongTien}`); baoCty('truong', `◆ XR-30 Scorpion 3D: 📈 ${dongTien}`);
    if (SO.sau.dat === SO.sau.tong && SO.sau.bong.top >= NGUONG && SO.sau.bong.rear >= NGUONG) { log(`✓ QUA CỔNG ${NGUONG}% ở lượt ${n}`); break; }
    if (kq.khong_tien || tien < 1) { SO.ket_thuc = 'khong_tien'; log(`⛔ KHÔNG TIẾN (${kq.khong_tien ? 'đứng yên 15 phút trong lượt' : `chỉ ${tien} điểm`}) — dừng vòng, cần giải pháp khác`);
      baoCty('truong', `◆ XR-30 Scorpion 3D: ⛔ không tiến ở lượt ${n} (${tien} điểm) — dừng, cần giải pháp khác`); break; }
  }
}
SO.tien = { usd: tienDaTieu(SO), vnd: Math.round(tienDaTieu(SO) * VND_USD) }; luu();
log(`tiền: $${SO.tien.usd} ≈ ${SO.tien.vnd}₫ · sổ ${SO_F}`);
// Nhật ký worlds (worlds.on.tc #thu-vien/xe-scorpion-xr30-v2) — mỗi pha một dòng, rồi DỪNG chờ anh duyệt.
const tom = PHA === 'dung' ? `${SO.ket_thuc ? `⛔ ${SO.ket_thuc} · ` : ''}dựng theo bản vẽ: ĐẠT ${SO.truoc.dat}/${SO.truoc.tong} → ${SO.sau?.dat ?? '?'}/${SO.truoc.tong} · dáng top ${SO.truoc.bong?.top}→${SO.sau?.bong?.top ?? '?'}% rear ${SO.truoc.bong?.rear}→${SO.sau?.bong?.rear ?? '?'}%`
  : PHA.startsWith('do') || PHA.startsWith('thuoc') || PHA.startsWith('mat-na') ? `máy đo ${PHA === 'do' ? 'bảng' : 'dáng'}: ${String(SO.ket?.ket ?? '').split('\n').pop()}` : `bảng kích thước: ${SO.bang?.so_hang ?? '?'} dòng`;
try { execFileSync('python3', [path.join(T, '..', '..', 'tien_do.py'), 'ghi', `Theo bản vẽ · ${PHA} — ${tom} · ${SO.tien.vnd}₫ — chờ anh duyệt`], { encoding: 'utf8' }); }
catch (e) { log('✗ ghi sổ worlds: ' + String(e.message).slice(0, 200)); }
log('■ DỪNG ở cổng — chờ anh duyệt rồi mới chạy pha / lượt kế.');
