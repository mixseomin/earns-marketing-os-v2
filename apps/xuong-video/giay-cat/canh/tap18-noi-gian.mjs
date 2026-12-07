// TẬP 18 — "Try Again, Tup!" (Mabel & Tup). MÁY SOẠN (sinh-tap.mjs, chủ đề noi-gian): lời + nhãn ở tai/mabel/tap18/loi.json; mốc / tư thế / cảm xúc / tiếng động / đồ bay do ../tap-du-lieu.mjs tự tính.
// Chạy: node canh/tap18-noi-gian.mjs [--moc=…]   · trọn tập: node lam-tap.mjs tap18-noi-gian
import { dungTuDuLieu } from '../tap-du-lieu.mjs';
const mama={ y: 690, cao: 520, mieng: 0.68, mat: 0.76, hat: 1 }, papa={ y: 696, cao: 540, mieng: 0.69, mat: 0.87, hat: 2 }, tup={ y: 712, cao: 300, mieng: 0.73, mat: 0.8, hat: 3 }, mabel={ y: 702, cao: 380, mieng: 0.67, mat: 0.75, hat: 4 };
await dungTuDuLieu({ ma: 'tap18-noi-gian', ten: 'Try Again, Tup!', nen: 'mabel/7/nen-phong-khach.jpg', am: 'mabel/tap18',
  CHO: { papa: { ...papa, x: 300 }, tup: { ...tup, x: 640 }, mabel: { ...mabel, x: 980 } },
  dao: [] });
