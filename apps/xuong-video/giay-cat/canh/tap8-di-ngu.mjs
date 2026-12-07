// TẬP 8 — "Bedtime!" (Mabel & Tup). Tệp DỮ LIỆU: lời + nhãn ở tai/mabel/tap8/loi.json; mốc / tư thế / cảm xúc / tiếng động / đồ bay do ../tap-du-lieu.mjs tự tính.
// Chạy: node canh/tap8-di-ngu.mjs [--moc=…]   · trọn tập: node lam-tap.mjs tap8-di-ngu
import { dungTuDuLieu } from '../tap-du-lieu.mjs';
const mama={ y: 690, cao: 520, mieng: 0.68, mat: 0.76, hat: 1 }, papa={ y: 696, cao: 540, mieng: 0.69, mat: 0.87, hat: 2 }, tup={ y: 712, cao: 300, mieng: 0.73, mat: 0.8, hat: 3 }, mabel={ y: 702, cao: 380, mieng: 0.67, mat: 0.75, hat: 4 };
await dungTuDuLieu({ ma: 'tap8-di-ngu', ten: 'Bedtime!', nen: 'mabel/7/nen-phong-ngu.jpg', am: 'mabel/tap8',
  CHO: { tup: { ...tup, x: 420 }, mama: { ...mama, x: 700 }, mabel: { ...mabel, x: 1000 } },
  dao: [{ ten: 'goi', o: [200, 680], co: 1.1 }] });
