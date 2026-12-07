// TẬP 10 — "Rainy Day!" (Mabel & Tup). Tệp DỮ LIỆU: lời + nhãn ở tai/mabel/tap10/loi.json; mốc / tư thế / cảm xúc / tiếng động / đồ bay do ../tap-du-lieu.mjs tự tính.
// Chạy: node canh/tap10-ngay-mua.mjs [--moc=…]   · trọn tập: node lam-tap.mjs tap10-ngay-mua
import { dungTuDuLieu } from '../tap-du-lieu.mjs';
const mama={ y: 690, cao: 520, mieng: 0.68, mat: 0.76, hat: 1 }, papa={ y: 696, cao: 540, mieng: 0.69, mat: 0.87, hat: 2 }, tup={ y: 712, cao: 300, mieng: 0.73, mat: 0.8, hat: 3 }, mabel={ y: 702, cao: 380, mieng: 0.67, mat: 0.75, hat: 4 };
await dungTuDuLieu({ ma: 'tap10-ngay-mua', ten: 'Rainy Day!', nen: 'mabel/7/nen-phong-khach.jpg', am: 'mabel/tap10',
  CHO: { papa: { ...papa, x: 230 }, tup: { ...tup, x: 500 }, mabel: { ...mabel, x: 760 }, mama: { ...mama, x: 1050 } },
  dao: [{ ten: 'o', o: [380, 690], co: 0.9 }, { ten: 'ung_mua', o: [620, 700], co: 0.8 }] });
