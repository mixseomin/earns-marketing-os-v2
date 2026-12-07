// TẬP 9 — "Can I Help?" (Mabel & Tup). Tệp DỮ LIỆU: lời + nhãn ở tai/mabel/tap9/loi.json; mốc / tư thế / cảm xúc / tiếng động / đồ bay do ../tap-du-lieu.mjs tự tính.
// Chạy: node canh/tap9-giup-me.mjs [--moc=…]   · trọn tập: node lam-tap.mjs tap9-giup-me
import { dungTuDuLieu } from '../tap-du-lieu.mjs';
const mama={ y: 690, cao: 520, mieng: 0.68, mat: 0.76, hat: 1 }, tup={ y: 712, cao: 300, mieng: 0.73, mat: 0.8, hat: 3 }, mabel={ y: 702, cao: 380, mieng: 0.67, mat: 0.75, hat: 4 };
await dungTuDuLieu({ ma: 'tap9-giup-me', ten: 'Can I Help?', nen: 'mabel/6/nen-bep.jpg', am: 'mabel/tap9',
  CHO: { mabel: { ...mabel, x: 280 }, mama: { ...mama, x: 640 }, tup: { ...tup, x: 1000 } },
  dao: [{ ten: 'noi', o: [900, 365], co: 0.75 }, { ten: 'tao', o: [1130, 600], co: 0.7 }] });
