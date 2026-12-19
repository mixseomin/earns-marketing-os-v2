// Tự kiểm dangCuoiKenh (cột Đăng tab Kênh nội dung, anh 02/12/2026): node_modules/.bin/tsx apps/web/src/lib/tai-san/kenh-sp-dang-cuoi.test.mts
import assert from 'node:assert';
import { baiCungTrang, dangCuoiKenh, tinhTrangKenh } from './kenh-sp-tinh';
const H = '2026-12-02';
// YNT: YouTube dừng 27/11, Facebook hẹn giờ đăng lại tập cũ 01/12, bình luận 29/11 → 27/11
const ynt = dangCuoiKenh([{ nen: 'youtube' }, { nen: 'facebook:597' }, { nen: 'yt_binh_luan' }],
  [{ dd: { youtube: { ngay: '2026-11-27' }, 'facebook:597': { ngay: '2026-12-01' } } }, { dd: { yt_binh_luan: { ngay: '2026-11-29' } } }], H);
assert.equal(ynt.dangCuoi, '2026-11-27'); assert.equal(ynt.dangNen.facebook, '2026-12-01'); assert.ok(!('yt_binh_luan' in ynt.dangNen));
// esimfares: bài lên X 26/11 rồi YouTube 02/12 → 02/12 (bản "ngày bài lên lần đầu" ra 26/11)
assert.equal(dangCuoiKenh([{ nen: 'youtube' }, { nen: 'x' }], [{ dd: { x: { ngay: '2026-11-26' }, youtube: { ngay: '2026-12-02' } } }], H).dangCuoi, '2026-12-02');
// mia: không YouTube, khai fb_anh trước nhưng đăng facebook → ngày cuối mọi nền
assert.equal(dangCuoiKenh([{ nen: 'fb_anh' }, { nen: 'facebook' }], [{ dd: { fb_anh: { ngay: '2026-11-10' }, facebook: { ngay: '2026-11-30' } } }], H).dangCuoi, '2026-11-30');
// hẹn giờ ngày sau hôm nay không tính; rỗng → null
assert.equal(dangCuoiKenh([{ nen: 'facebook:678' }], [{ dd: { 'facebook:678': { ngay: '2026-12-06' } } }], H).dangCuoi, null);
assert.equal(dangCuoiKenh([], [], H).dangCuoi, null);
// tinhTrangKenh: YNT chết 5 ngày + đang sx; nền hỏng rồi đăng được = không lỗi; nền hết bài
const tt = tinhTrangKenh({ dangLam: [{ id: 'ynt-1', luc: '2026-12-02T12:00:00Z' }], dangCuoi: '2026-11-27', nenChinh: 'youtube', hom: H,
  luot: [{ nen: 'yt_binh_luan', ket: 'hong', loi: 'x', bd: '2026-12-02 01:00' }, { nen: 'yt_binh_luan', ket: 'dang', loi: null, bd: '2026-12-02 02:00' }, { nen: 'facebook:597', ket: 'het', loi: null, bd: '2026-12-02 03:00' }] });
assert.deepEqual(tt.t, ['sx', 'chet', 'het']);
assert.deepEqual(tinhTrangKenh({ dangLam: [], dangCuoi: H, hom: H, luot: [{ nen: 'pinterest', ket: 'hong', loi: 'kẹt', bd: '1' }] }).t, ['loi']);
assert.deepEqual(tinhTrangKenh({ dangLam: [], dangCuoi: H, hom: H, luot: [] }).t, ['ok']);
// máy đã tắt: ⏸ đã dừng, không 🔴 dù 12 ngày không đăng (Giỗ Chạp 19/12/2026); máy bật mà 12 ngày không đăng vẫn 🔴
assert.deepEqual(tinhTrangKenh({ dangLam: [], dangCuoi: '2026-12-07', hom: '2026-12-19', luot: [], chay: false }).t, ['dung']);
assert.deepEqual(tinhTrangKenh({ dangLam: [], dangCuoi: '2026-12-07', hom: '2026-12-19', luot: [], chay: true }).t, ['chet']);
// lượt Máy SX: kiểu cuối hỏng → loisx; hỏng rồi xong = không lỗi; 'dang' quá 40 phút = mất dấu; 'dang' mới = chưa tính
const sx = (kieu: string, trang_thai: string, luc: string, phut = 5) => ({ kieu, trang_thai, loi: trang_thai === 'hong' ? 'cổng AI hỏng' : null, luc, phut });
const t2 = tinhTrangKenh({ dangLam: [], dangCuoi: H, hom: H, luot: [], sx: [sx('sinh_kho', 'hong', '2026-12-04 01:00'), sx('sinh_kho', 'xong', '2026-12-04 02:00'), sx('sinh_de', 'hong', '2026-12-04 03:00')] });
assert.deepEqual([t2.t, t2.chu], [['loisx'], ['🟠 lỗi sx sinh_de']]);
// lượt hỏng của bài đã cất kho (lỗi vĩnh viễn đã xử) → không còn lỗi sx
assert.deepEqual(tinhTrangKenh({ dangLam: [], dangCuoi: H, hom: H, luot: [], sx: [{ ...sx('reel_canh9_free', 'hong', '2026-12-04 03:00'), cat: true }] }).t, ['ok']);
assert.deepEqual(tinhTrangKenh({ dangLam: [], dangCuoi: H, hom: H, luot: [], sx: [{ ...sx('reel_canh9_free', 'hong', '2026-12-04 03:00'), cat: false }] }).t, ['loisx']);
assert.deepEqual(tinhTrangKenh({ dangLam: [], dangCuoi: H, hom: H, luot: [], sx: [sx('sinh_kho', 'dang', '2026-12-04 01:00', 90)] }).ly, ['lỗi sx sinh_kho: mất dấu (mở 90 phút chưa xong)']);
assert.deepEqual(tinhTrangKenh({ dangLam: [], dangCuoi: H, hom: H, luot: [], sx: [sx('sinh_kho', 'dang', '2026-12-04 01:00', 10)] }).t, ['ok']);
// kết luận kho của lượt dừng nhịp MỚI HƠN dòng het: còn bài = bỏ cờ hết; hết thật = giữ, lý do mới; kho cũ hơn het = không đè; không đè lỗi đăng
const het = { nen: 'facebook', ket: 'het', loi: 'Hết video', bd: '2026-12-04 02:00' };
assert.deepEqual(tinhTrangKenh({ dangLam: [], dangCuoi: H, hom: H, luot: [het, { nen: 'facebook', ket: 'kho', loi: 'còn bài', bd: '2026-12-04 05:00' }] }).t, ['ok']);
const kh = tinhTrangKenh({ dangLam: [], dangCuoi: H, hom: H, luot: [het, { nen: 'facebook', ket: 'kho_het', loi: 'Hết bài đăng được', bd: '2026-12-04 05:00' }] });
assert.deepEqual(kh.t, ['het']); assert.match(kh.ly[0]!, /Hết bài đăng được/);
assert.deepEqual(tinhTrangKenh({ dangLam: [], dangCuoi: H, hom: H, luot: [het, { nen: 'facebook', ket: 'kho', loi: 'còn bài', bd: '2026-12-04 01:00' }] }).t, ['het']);
assert.deepEqual(tinhTrangKenh({ dangLam: [], dangCuoi: H, hom: H, luot: [{ nen: 'pinterest', ket: 'hong', loi: 'kẹt', bd: '1' }, { nen: 'pinterest', ket: 'kho', loi: 'còn bài', bd: '2' }] }).t, ['loi']);
console.log('dangCuoiKenh + tinhTrangKenh: 16/16 đạt');

// nền bình luận: đăng rồi xả hết hàng chờ = ổn; còn bài bị loại = vẫn hết bài; chưa đăng được trong 24 giờ = vẫn hết bài; nền chính không áp
const blDang = { nen: 'yt_binh_luan', ket: 'dang', loi: null, bd: '2026-12-05 03:00' };
assert.deepEqual(tinhTrangKenh({ dangLam: [], dangCuoi: H, hom: H, luot: [blDang, { nen: 'yt_binh_luan', ket: 'het', loi: 'Hết bài đăng được — YouTube bình luận', bd: '2026-12-05 03:05' }] }).t, ['ok']);
assert.deepEqual(tinhTrangKenh({ dangLam: [], dangCuoi: H, hom: H, luot: [blDang, { nen: 'yt_binh_luan', ket: 'het', loi: 'Hết bài đăng được (bài còn lại bị loại: 2 bị cổng hỏng theo bài)', bd: '2026-12-05 03:05' }] }).t, ['het']);
assert.deepEqual(tinhTrangKenh({ dangLam: [], dangCuoi: H, hom: H, luot: [{ nen: 'fb_binh_luan', ket: 'het', loi: 'Hết bài đăng được', bd: '2026-12-05 03:05' }] }).t, ['het']);
assert.deepEqual(tinhTrangKenh({ dangLam: [], dangCuoi: H, hom: H, luot: [{ nen: 'youtube', ket: 'dang', loi: null, bd: '1' }, { nen: 'youtube', ket: 'het', loi: 'Hết bài đăng được', bd: '2' }] }).t, ['het']);
// một câu bị YouTube nuốt / đích đã xoá = ổn (kể cả kênh thưa không có câu nào lên trong 24 giờ); 2 câu liền bị nuốt = kênh bị lọc, vẫn lỗi;
// câu lên xen giữa thì đếm lại; lỗi khác của nền bình luận vẫn lỗi; nền chính không áp
const nuot = { nen: 'yt_binh_luan', ket: 'hong', loi: 'tải lại trang không thấy bình luận', bd: '2026-12-05 03:05' };
assert.deepEqual(tinhTrangKenh({ dangLam: [], dangCuoi: H, hom: H, luot: [blDang, nuot] }).t, ['ok']);
assert.deepEqual(tinhTrangKenh({ dangLam: [], dangCuoi: H, hom: H, luot: [blDang, { ...nuot, loi: 'bình luận đích Ugz đã bị xoá khỏi video — bỏ nháp trả lời này' }] }).t, ['ok']);
assert.deepEqual(tinhTrangKenh({ dangLam: [], dangCuoi: H, hom: H, luot: [nuot] }).t, ['ok']);
assert.deepEqual(tinhTrangKenh({ dangLam: [], dangCuoi: H, hom: H, luot: [{ ...nuot, bd: '2026-12-05 02:00' }, nuot] }).t, ['loi']);
assert.deepEqual(tinhTrangKenh({ dangLam: [], dangCuoi: H, hom: H, luot: [{ ...nuot, bd: '2026-12-05 02:00' }, { ...blDang, bd: '2026-12-05 02:30' }, nuot] }).t, ['ok']);
assert.deepEqual(tinhTrangKenh({ dangLam: [], dangCuoi: H, hom: H, luot: [blDang, { ...nuot, loi: 'chưa đăng nhập YouTube' }] }).t, ['loi']);
assert.deepEqual(tinhTrangKenh({ dangLam: [], dangCuoi: H, hom: H, luot: [{ nen: 'youtube', ket: 'dang', loi: null, bd: '1' }, { nen: 'youtube', ket: 'hong', loi: 'tải lại trang không thấy bình luận', bd: '2' }] }).t, ['loi']);
console.log('kenh-sp-dang-cuoi: bình luận xả hàng chờ ok');

// bình luận đăng thật ghi ở sổ video (da_dang có url) mà may_dang_so không có dòng 'dang' (05/12/2026 ratesbyroom / front-porch): vẫn là xả hàng chờ
const bl = dangCuoiKenh([{ nen: 'youtube' }, { nen: 'fb_binh_luan' }], [{ dd: { fb_binh_luan: { luc: '2026-12-05T04:27:48.871Z', url: 'https://facebook.com/x', ngay: '2026-12-05' } } },
  { dd: { yt_binh_luan: { luc: '2026-12-05T04:30:00.000Z', url: null, bo: true, ngay: '2026-12-05' } } }], '2026-12-05');
assert.deepEqual(bl.blCuoi, { fb_binh_luan: '2026-12-05T04:27:48.871Z' }); // nháp đóng 'bo' không tính
const hetFb = { nen: 'fb_binh_luan', ket: 'het', loi: 'Hết bài đăng được', bd: '2026-12-05 04:51:34.939+00' };
assert.deepEqual(tinhTrangKenh({ dangLam: [], dangCuoi: '2026-12-05', hom: '2026-12-05', luot: [hetFb], blCuoi: bl.blCuoi }).t, ['ok']);
// bình luận cuối cũ hơn 24 giờ trước dòng het → vẫn hết bài
assert.deepEqual(tinhTrangKenh({ dangLam: [], dangCuoi: '2026-12-05', hom: '2026-12-05', luot: [hetFb], blCuoi: { fb_binh_luan: '2026-12-04T03:00:00Z' } }).t, ['het']);
// có bài bị loại → vẫn báo dù vừa đăng
assert.deepEqual(tinhTrangKenh({ dangLam: [], dangCuoi: '2026-12-05', hom: '2026-12-05', luot: [{ ...hetFb, loi: 'Hết bài đăng được (bài còn lại bị loại: 1)' }], blCuoi: bl.blCuoi }).t, ['het']);
console.log('kenh-sp-dang-cuoi: bình luận đọc sổ video ok');

// Page chung tài khoản (05/12/2026 saidly + sidecue chung #678): sidecue nhường 01–05/12 cho saidly → ngày cuối của kênh là 05/12, không phải 30/11
const vidsTrang = [{ ma: 'sidecue', dd: { 'facebook:678': { ngay: '2026-11-30' } } }, { ma: 'saidly', dd: { 'facebook:678': { ngay: '2026-12-05' }, youtube: { ngay: '2026-12-05' } } },
  { ma: 'khac', dd: { 'facebook:999': { ngay: '2026-12-05' } } }];
const chung = baiCungTrang([{ nen: 'facebook:678' }], 'sidecue', vidsTrang);
assert.deepEqual(chung, [{ dd: { 'facebook:678': { ngay: '2026-12-05' } } }]);   // chỉ khoá nền tài khoản của máy, bỏ youtube saidly + Page khác
assert.equal(dangCuoiKenh([{ nen: 'facebook:678' }], [{ dd: vidsTrang[0]!.dd }, ...chung], '2026-12-05').dangCuoi, '2026-12-05');
assert.deepEqual(baiCungTrang([{ nen: 'facebook' }], 'sidecue', vidsTrang), []);   // nền không theo tài khoản → không gộp
console.log('kenh-sp-dang-cuoi: Page chung tài khoản ok');
