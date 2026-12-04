// hinhBiChan: bài viết lại cùng dòng (sinh-bai --lai) phải đổi ảnh bìa khi lần chấm trước chặn ảnh (19/11/2026 quora-40712 logo Apple)
import assert from 'node:assert';
import { hinhBiChan } from './may';
assert.ok(hinhBiChan({ chan_cung: ['Phòng Nội dung (kiem-bai) chưa DUYỆT bản này: SUA_LAI', 'hình: logo / watermark lạ trên hình (Ngọc: Frame 1 thấy rõ logo Apple trên laptop.)'] }));
assert.ok(!hinhBiChan({ chan_cung: ['Phòng Nội dung (kiem-bai) chưa DUYỆT bản này: SUA_LAI'] }), 'chặn chữ không đổi ảnh');
assert.ok(!hinhBiChan(null) && !hinhBiChan({}) && !hinhBiChan({ chan_cung: [] }));
// đã bỏ ảnh cho lượt chấm này (nen_bo) → không bỏ tiếp ảnh mới mỗi lần xuất lại (front-porch #2087 kẹt chờ lớp hình 05/12/2026)
const c = { canh_bao: ['hình lệch chủ đề tiêu đề (Ngọc: …)'] };
assert.ok(hinhBiChan(c) && !hinhBiChan({ ...c, nen_bo: 'https://images.pexels.com/photos/1/a.jpeg' }), 'nen_bo chặn bỏ ảnh lần hai');
console.log('hinhBiChan: 4/4');
process.exit(0);
