// TẬP 11 — "Wash Your Hands!" (Mabel & Tup). MÁY SOẠN (sinh-tap.mjs, chủ đề rua-tay): lời + nhãn ở tai/mabel/tap11/loi.json; mốc / tư thế / cảm xúc / tiếng động / đồ bay do ../tap-du-lieu.mjs tự tính.
// Chạy: node canh/tap11-rua-tay.mjs [--moc=…]   · trọn tập: node lam-tap.mjs tap11-rua-tay
import { dungTuDuLieu } from '../tap-du-lieu.mjs';
const mama={ y: 690, cao: 520, mieng: 0.68, mat: 0.76, hat: 1 }, papa={ y: 696, cao: 540, mieng: 0.69, mat: 0.87, hat: 2 }, tup={ y: 712, cao: 300, mieng: 0.73, mat: 0.8, hat: 3 }, mabel={ y: 702, cao: 380, mieng: 0.67, mat: 0.75, hat: 4 };
await dungTuDuLieu({ ma: 'tap11-rua-tay', ten: 'Wash Your Hands!', nen: 'mabel/3/nen-phong-tam.jpg', am: 'mabel/tap11',
  CHO: { mama: { ...mama, x: 300 }, mabel: { ...mabel, x: 640 }, tup: { ...tup, x: 980 } },
  dao: [] });
