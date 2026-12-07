// TẬP 15 — "One Crunchy Bite!" (Mabel & Tup). MÁY SOẠN (sinh-tap.mjs, chủ đề an-rau): lời + nhãn ở tai/mabel/tap15/loi.json; mốc / tư thế / cảm xúc / tiếng động / đồ bay do ../tap-du-lieu.mjs tự tính.
// Chạy: node canh/tap15-an-rau.mjs [--moc=…]   · trọn tập: node lam-tap.mjs tap15-an-rau
import { dungTuDuLieu } from '../tap-du-lieu.mjs';
const mama={ y: 690, cao: 520, mieng: 0.68, mat: 0.76, hat: 1 }, papa={ y: 696, cao: 540, mieng: 0.69, mat: 0.87, hat: 2 }, tup={ y: 712, cao: 300, mieng: 0.73, mat: 0.8, hat: 3 }, mabel={ y: 702, cao: 380, mieng: 0.67, mat: 0.75, hat: 4 };
await dungTuDuLieu({ ma: 'tap15-an-rau', ten: 'One Crunchy Bite!', nen: 'mabel/6/nen-bep.jpg', am: 'mabel/tap15',
  CHO: { mabel: { ...mabel, x: 300 }, tup: { ...tup, x: 640 }, papa: { ...papa, x: 980 } },
  dao: [] });
