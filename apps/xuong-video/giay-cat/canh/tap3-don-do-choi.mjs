// TẬP 3 — "Tidy Up Toys" (Mabel & Tup, playlist Mealtime & Manners). Tệp DỮ LIỆU: lời + nhãn ở tai/mabel/tap3/loi.json,
// mốc giờ / tư thế / cảm xúc / tiếng động / đồ bay do ../tap-du-lieu.mjs tự tính từ độ dài giọng. Nền phòng khách tai/mabel/7/nen-phong-khach.jpg.
// Đội hình khác tập 1–2: Mama đứng sau bên trái, Tup ngồi giữa giữa đống đồ chơi, Mabel bên phải cạnh hộp đồ chơi.
// Chạy: node canh/tap3-don-do-choi.mjs [--moc=6,12,20,30]
import { dungTuDuLieu } from '../tap-du-lieu.mjs';

await dungTuDuLieu({
  ma: 'tap3-don-do-choi', ten: 'Tidy Up Toys!', nen: 'mabel/7/nen-phong-khach.jpg', am: 'mabel/tap3',
  CHO: {
    mama: { x: 250, y: 690, cao: 520, mieng: 0.68, mat: 0.76, hat: 1 },
    tup: { x: 560, y: 712, cao: 300, mieng: 0.73, mat: 0.8, hat: 3 },
    mabel: { x: 880, y: 702, cao: 380, mieng: 0.67, mat: 0.75, hat: 4 },
  },
  dao: [{ ten: 'hop_do_choi', o: [1075, 668], co: 1.3 }, { ten: 'ca_voi_bong', o: [420, 700], co: 0.7, b: 30 }],
});
