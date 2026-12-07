// TẬP 7 — "Bath Time!" (Mabel & Tup). Tệp DỮ LIỆU: lời + nhãn ở tai/mabel/tap7/loi.json; mốc / tư thế / cảm xúc / tiếng động / đồ bay do ../tap-du-lieu.mjs tự tính.
// Chạy: node canh/tap7-tam.mjs [--moc=…]   · trọn tập: node lam-tap.mjs tap7-tam
import { dungTuDuLieu } from '../tap-du-lieu.mjs';
const mama={ y: 690, cao: 520, mieng: 0.68, mat: 0.76, hat: 1 }, papa={ y: 696, cao: 540, mieng: 0.69, mat: 0.87, hat: 2 }, tup={ y: 712, cao: 300, mieng: 0.73, mat: 0.8, hat: 3 }, mabel={ y: 702, cao: 380, mieng: 0.67, mat: 0.75, hat: 4 };
await dungTuDuLieu({ ma: 'tap7-tam', ten: 'Bath Time!', nen: 'mabel/3/nen-phong-tam.jpg', am: 'mabel/tap7',
  CHO: { papa: { ...papa, x: 380 }, tup: { ...tup, x: 760 } },
  dao: [{ ten: 'bot_xa_phong', o: [980, 600], co: 1 }] });
