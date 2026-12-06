// KHUNG XƯƠNG con rối giấy của cả nhà (anh 07/12/2026 "kiểu tư thế khác nhau"): ghi nhan-vat/<ten>/khung.json — mỗi mảnh: tệp, điểm xoay trên mảnh (neo, tỉ lệ 0..1)
// và chỗ gắn trên thân (o, pixel của mảnh thân). Tư thế thay mảnh (manh-thay) gắn vào vai / giữa ngực. Sửa số ở đây rồi chạy lại: node tao-khung.mjs
import { writeFileSync } from 'node:fs';
const K = {
  mabel: {
    tyThay: 0.92,
    truoc: { minh: 'than/manh-3.png', dau: { o: [138, 14], rong: 330 },
      chan: [{ f: 'than/manh-2.png', neo: [0.5, 0.06], o: [100, 236] }, { f: 'than/manh-4.png', neo: [0.5, 0.06], o: [176, 236] }],
      tay: [{ f: 'than/manh-1.png', neo: [0.66, 0.07], o: [66, 34] }, { f: 'than/manh-5.png', neo: [0.36, 0.07], o: [210, 34] }],
      duoi: { f: 'than/manh-6.png', o: [138, 220] } },
    nghieng: { minh: 'than-nghieng/manh-2.png', dau: { o: [128, 16], rong: 300 },
      chan: [{ f: 'than-nghieng/manh-1.png', neo: [0.5, 0.06], o: [118, 262] }, { f: 'than-nghieng/manh-3.png', neo: [0.5, 0.06], o: [138, 262] }],
      tay: [{ f: 'than-nghieng/manh-4.png', neo: [0.5, 0.07], o: [140, 40] }], duoi: { f: 'than-nghieng/manh-5.png', o: [236, 228] } },
    thay: { danh: { f: 'manh-thay/manh-2.png', ben: 0, neo: [0.22, 0.16] }, nam: { f: 'manh-thay/manh-3.png', ben: 1, neo: [0.12, 0.16] },
      chi: { f: 'manh-thay/manh-4.png', ben: 1, neo: [0.07, 0.38] }, khoanh: { f: 'manh-thay/manh-5.png', ca: true, neo: [0.5, 0.42], o: [138, 120] },
      vay: { f: 'manh-thay/manh-6.png', ben: 1, neo: [0.16, 0.84] }, ngoi: { f: 'manh-thay/manh-1.png', neo: [0.5, 0.08], o: [138, 150] } },
    cao: 380 },
  tup: {
    tyThay: 0.88,
    truoc: { minh: 'than-truoc/manh-3.png', dau: { o: [157, 22], rong: 390 },
      chan: [{ f: 'than-truoc/manh-1.png', neo: [0.5, 0.1], o: [100, 300] }, { f: 'than-truoc/manh-6.png', neo: [0.5, 0.1], o: [214, 300] }],
      tay: [{ f: 'than-truoc/manh-2.png', neo: [0.72, 0.1], o: [56, 60] }, { f: 'than-truoc/manh-5.png', neo: [0.28, 0.1], o: [258, 60] }],
      duoi: { f: 'than-truoc/manh-4.png', o: [157, 280] } },
    nghieng: { minh: 'than-nghieng/manh-3.png', dau: { o: [140, 26], rong: 380 },
      chan: [{ f: 'than-nghieng/manh-2.png', neo: [0.5, 0.08], o: [130, 330] }, { f: 'than-nghieng/manh-5.png', neo: [0.5, 0.08], o: [160, 330] }],
      tay: [{ f: 'than-nghieng/manh-4.png', neo: [0.75, 0.08], o: [150, 70] }], duoi: { f: 'than-nghieng/manh-6.png', o: [270, 300] } },
    thay: { danh: { f: 'manh-thay/manh-2.png', ben: 0, neo: [0.2, 0.12] }, nam: { f: 'manh-thay/manh-3.png', ben: 1, neo: [0.1, 0.25] },
      chi: { f: 'manh-thay/manh-4.png', ben: 1, neo: [0.06, 0.45] }, khoanh: { f: 'manh-thay/manh-5.png', ca: true, neo: [0.5, 0.45], o: [157, 150] },
      vay: { f: 'manh-thay/manh-6.png', ben: 1, neo: [0.2, 0.86] }, ngoi: { f: 'manh-thay/manh-1.png', neo: [0.5, 0.1], o: [157, 200] } },
    cao: 300 },
  mama: {
    tyThay: 0.72,
    truoc: { minh: 'than-truoc/manh-4.png', dau: { o: [170, 14], rong: 345 },
      chan: [{ f: 'than-truoc/manh-2.png', neo: [0.5, 0.06], o: [128, 292] }, { f: 'than-truoc/manh-5.png', neo: [0.5, 0.06], o: [212, 292] }],
      tay: [{ f: 'than-truoc/manh-3.png', neo: [0.62, 0.06], o: [52, 34] }, { f: 'than-truoc/manh-6.png', neo: [0.38, 0.06], o: [288, 34] }],
      duoi: { f: 'than-truoc/manh-7.png', o: [170, 270] } },
    nghieng: { minh: 'than-nghieng/manh-1.png', dau: { o: [170, 16], rong: 330 },
      chan: [{ f: 'than-nghieng/manh-3.png', neo: [0.5, 0.06], o: [160, 430] }, { f: 'than-nghieng/manh-5.png', neo: [0.5, 0.06], o: [200, 430] }],
      tay: [{ f: 'than-nghieng/manh-2.png', neo: [0.5, 0.06], o: [180, 50] }], duoi: { f: 'than-nghieng/manh-6.png', o: [330, 380] } },
    thay: { vay: { f: 'manh-thay/manh-2.png', ben: 1, neo: [0.1, 0.86] }, nam: { f: 'manh-thay/manh-3.png', ben: 1, neo: [0.1, 0.18] },
      danh: { f: 'manh-thay/manh-4.png', ben: 0, neo: [0.22, 0.85] }, chi: { f: 'manh-thay/manh-5.png', ben: 1, neo: [0.06, 0.4] },
      khoanh: { f: 'manh-thay/manh-6.png', ca: true, neo: [0.5, 0.35], o: [170, 120] }, ngoi: { f: 'manh-thay/manh-1.png', neo: [0.5, 0.05], o: [170, 140] } },
    cao: 500 },
  papa: {
    tyThay: 0.78,
    truoc: { minh: 'than-truoc/manh-5.png', dau: { o: [134, 14], rong: 320 },
      chan: [{ f: 'than-truoc/manh-4.png', neo: [0.5, 0.15], o: [82, 396] }, { f: 'than-truoc/manh-6.png', neo: [0.5, 0.15], o: [186, 396] }],
      tay: [{ f: 'than-truoc/manh-2.png', neo: [0.66, 0.06], o: [34, 40] }, { f: 'than-truoc/manh-8.png', neo: [0.34, 0.06], o: [234, 40] }],
      duoi: { f: 'than-truoc/manh-7.png', o: [134, 250] } },
    nghieng: { minh: 'than-nghieng/manh-1.png', dau: { o: [150, 16], rong: 330 },
      chan: [{ f: 'than-nghieng/manh-3.png', neo: [0.5, 0.06], o: [140, 300] }, { f: 'than-nghieng/manh-4.png', neo: [0.5, 0.06], o: [170, 300] }],
      tay: [{ f: 'than-nghieng/manh-2.png', neo: [0.5, 0.05], o: [160, 50] }], duoi: { f: 'than-nghieng/manh-5.png', o: [290, 280] } },
    thay: { danh: { f: 'manh-thay/manh-3.png', ben: 0, neo: [0.2, 0.15] }, nam: { f: 'manh-thay/manh-4.png', ben: 1, neo: [0.1, 0.2] },
      chi: { f: 'manh-thay/manh-5.png', ben: 1, neo: [0.05, 0.45] }, khoanh: { f: 'manh-thay/manh-6.png', ca: true, neo: [0.5, 0.4], o: [134, 130] },
      vay: { f: 'manh-thay/manh-7.png', ben: 1, neo: [0.18, 0.85] }, ngoi: { f: 'manh-thay/manh-1.png', neo: [0.5, 0.05], o: [134, 250] } },
    cao: 540 },
};
for (const [t, k] of Object.entries(K)) writeFileSync(`nhan-vat/${t}/khung.json`, JSON.stringify(k, null, 1));
console.log('khung:', Object.keys(K).join(' '));
