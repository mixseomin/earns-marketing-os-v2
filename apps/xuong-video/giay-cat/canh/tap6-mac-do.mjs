// TẬP 6 — "Getting Dressed!" (Mabel & Tup). Tệp DỮ LIỆU: lời + nhãn ở tai/mabel/tap6/loi.json; mốc / tư thế / cảm xúc / tiếng động / đồ bay do ../tap-du-lieu.mjs tự tính.
// Chạy: node canh/tap6-mac-do.mjs [--moc=…]   · trọn tập: node lam-tap.mjs tap6-mac-do
import { dungTuDuLieu } from '../tap-du-lieu.mjs';
const mama={ y: 690, cao: 520, mieng: 0.68, mat: 0.76, hat: 1 }, papa={ y: 696, cao: 540, mieng: 0.69, mat: 0.87, hat: 2 }, tup={ y: 712, cao: 300, mieng: 0.73, mat: 0.8, hat: 3 }, mabel={ y: 702, cao: 380, mieng: 0.67, mat: 0.75, hat: 4 };
await dungTuDuLieu({ ma: 'tap6-mac-do', ten: 'Getting Dressed!', nen: 'mabel/7/nen-phong-ngu.jpg', am: 'mabel/tap6',
  CHO: { mabel: { ...mabel, x: 260 }, papa: { ...papa, x: 560 }, tup: { ...tup, x: 860 } },
  dao: [{ ten: 'quan', o: [1080, 690], co: 0.9 }] });
