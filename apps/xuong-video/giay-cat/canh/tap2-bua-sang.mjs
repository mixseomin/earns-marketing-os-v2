// TẬP 2 — "Breakfast Time" (kênh Mabel & Tup). Kịch bản trên KHUÔN TẬP (../khuon-tap.mjs): tệp này chỉ khai lời, chỗ đứng, tư thế, cảm xúc, tiếng động, đồ vật.
// Giọng: tai/mabel/tap2/NN.mp3 + NN.json (doc-loi.mjs). Nền bếp giấy cắt: tai/mabel/6/nen-bep.jpg (nhan-vat/mabel/6-nen.json, scripts/anh-le.mts).
// Truyện: Tup đòi kem buổi sáng → Papa cũng đòi → Mama đổi sang sữa, Tup "No, thank you" với kem → Papa mất kem → Mabel xin táo, Tup tự xin ngũ cốc.
//   0–4 tựa · 4–35.5 cảnh · 36–56.3 ôn · Tup chào · 57→ logo + outro
// Chạy: node canh/tap2-bua-sang.mjs [--moc=6,10,14,19,25,31,34,40]
import { doan, em } from '../dung.mjs';
import { dungTap, trong, lac } from '../khuon-tap.mjs';

const CHO = {
  mama: { x: 215, y: 702, cao: 500, mieng: 0.68, mat: 0.76, hat: 1 },
  papa: { x: 470, y: 702, cao: 540, mieng: 0.69, mat: 0.87, hat: 2 },
  tup: { x: 715, y: 702, cao: 300, mieng: 0.73, mat: 0.8, hat: 3 },
  mabel: { x: 960, y: 702, cao: 380, mieng: 0.67, mat: 0.75, hat: 4 },
};

const LOI = [
  [1, 'mama', 4.3, 'Good morning, Tup! What do you want?'], [2, 'tup', 7.1, 'Ice cream!'],
  [3, 'papa', 8.8, 'Ice cream! Can I have ice cream too?'], [4, 'mabel', 11.9, 'No, Papa! Not for breakfast!'],
  [5, 'mama', 16.2, 'Milk?'], [6, 'tup', 17.7, 'Yes, please!'],
  [7, 'mama', 20.3, 'Ice cream?'], [8, 'tup', 21.7, 'No, thank you!'],
  [9, 'papa', 24.4, 'Oh no… my ice cream!'],
  [10, 'mabel', 27.9, 'Can I have an apple?'], [11, 'mama', 29.6, 'Here you are.'],
  [12, 'tup', 31.4, 'Can I have cereal?'], [13, 'mama', 33.3, 'Yes! Good job, Tup!'],
  [14, 'mama', 38.2, 'What do you want?', 'on'], [15, 'tup', 41.5, 'Can I have cereal?', 'on'],
  [16, 'mabel', 45.2, 'Yes, please.', 'on'], [17, 'papa', 49.6, 'No, thank you.', 'on'],
  [18, 'tup', 53.4, 'Yum yum! Bye-bye, see you!'],
];
const VAY_DAU = (t) => trong(t, 0.5, 3.6), VAY_CUOI = (t) => t >= 55.0;

const TIENG = [
  [7.1, 'cuoi:mabel'], [10.0, 'nem'], [10.5, 'bat'],          // Papa lôi kem trong tủ ra
  [14.0, 'cuoi:mama'], [19.2, 'nem'], [19.8, 'bat'],          // cốc sữa sang Tup
  [23.4, 'nem'], [24.0, 'bat'],                                // Mama lấy kem khỏi tay Papa
  [26.6, 'cuoi:tup'], [26.8, 'cuoi:mabel'], [27.0, 'cuoi:mama'],
  [30.3, 'nem'], [30.9, 'bat'],                                // táo sang Mabel
  [33.0, 'nem'], [33.6, 'bat'], [33.8, 'cuoi:tup'], [34.4, 'ting'],                // bát ngũ cốc sang Tup
  [55.4, 'cuoi:mabel'], [55.45, 'cuoi:papa'], [55.5, 'cuoi:mama'],
];

const CAM = {
  mama: [[0, 'vui'], [4.3, 'vui'], [7.2, 'ngacNhien'], [8.2, 'nghi'], [13.8, 'cuoiLon'], [15.4, 'vui'], [20.3, 'tinhNghich'], [23.4, 'vui'], [26.8, 'hy'], [28.0, 'vui'], [33.3, 'cuoiLon'], [35.5, 'vui'], [55.0, 'cuoiLon']],
  papa: [[0, 'vui'], [8.7, 'thich'], [11.4, 'tinhNghich'], [12.4, 'ngacNhien'], [14.0, 'vui'], [21.7, 'ngacNhien'], [23.5, 'buon'], [27.4, 'vui'], [49.6, 'tinhNghich'], [51.4, 'vui'], [55.0, 'cuoiLon']],
  tup: [[0, 'vui'], [6.7, 'thich'], [8.3, 'hy'], [11.8, 'nghi'], [15.6, 'vui'], [17.6, 'thich'], [19.9, 'vui'], [20.4, 'tinhNghich'], [21.6, 'cuoiLon'], [23.5, 'vui'], [26.6, 'hy'], [28.0, 'vui'], [31.3, 'thich'], [33.7, 'cuoiLon'], [35.5, 'vui'], [41.5, 'thich'], [43.0, 'vui'], [53.4, 'cuoiLon']],
  mabel: [[0, 'vui'], [7.0, 'hy'], [8.8, 'ngacNhien'], [11.8, 'tinhNghich'], [15.5, 'vui'], [26.8, 'hy'], [27.8, 'vui'], [31.0, 'thich'], [31.6, 'vui'], [45.2, 'cuoiLon'], [46.4, 'vui'], [55.0, 'cuoiLon']],
};

function tuThe(n, t) {
  const c = CHO[n], p = { x: c.x, y: c.y, cao: c.cao };
  const vay = VAY_DAU(t) || VAY_CUOI(t), cuoi = trong(t, 26.6, 28.0) ? 0.6 * Math.abs(Math.sin((t - 26.6) * 7)) : 0;
  if (n === 'mama') {
    if (vay) return { ...p, dau: 'truoc', tay: ['thuong', 'vay'], gocTay: [0, 12 * Math.sin(t * 9)] };
    if (trong(t, 4.2, 6.7) || trong(t, 38.1, 39.4)) return { ...p, lat: true, dau: '34', tay: ['chi', 'thuong'], gocTay: [-5 + 3 * Math.sin(t * 8), 0] };
    if (trong(t, 13.8, 15.4)) return { ...p, lat: true, dau: '34', nhun: 0.5 * Math.abs(Math.sin((t - 13.8) * 7)) };
    if (trong(t, 33.3, 35.4)) return { ...p, dau: 'truoc', tay: ['thuong', 'nam'], nhun: 0.3 * Math.abs(Math.sin(t * 6)) };
    return { ...p, lat: true, dau: '34', nhun: cuoi };
  }
  if (n === 'papa') {
    if (vay) return { ...p, dau: 'truoc', tay: ['vay', 'thuong'], gocTay: [12 * Math.sin(t * 9 + 1), 0] };
    if (trong(t, 8.7, 11.4)) return { ...p, dau: 'truoc', nhun: 0.4 * Math.abs(Math.sin((t - 8.7) * 6)) };       // ôm kem, nhún vui
    if (trong(t, 24.3, 27.4)) return { ...p, dau: '34', lat: true, cui: 6 };                                         // mất kem, cúi buồn
    if (trong(t, 49.5, 51.3)) return { ...p, dau: 'truoc', tay: ['vay', 'thuong'], gocTay: [10 * Math.sin(t * 14), 0], xoayDau: 6 * Math.sin(t * 16) };   // lắc tay "No, thank you"
    return { ...p, lat: true, dau: '34', nhun: cuoi };
  }
  if (n === 'tup') {
    if (vay) return { ...p, dau: 'truoc', tay: ['thuong', 'vay'], gocTay: [0, 14 * Math.sin(t * 11)], nhun: 0.3 * Math.abs(Math.sin(t * 5)) };
    if (trong(t, 7.0, 8.3)) return { ...p, dau: 'truoc', tay: ['nam', 'nam'], nhun: 0.6 * Math.abs(Math.sin((t - 7) * 8)) };
    if (trong(t, 21.6, 23.4)) return { ...p, dau: 'truoc', tay: ['khoanh', 'khoanh'], xoayDau: 9 * Math.sin(t * 22) * (1 - doan(t, 23.0, 23.4)) };
    if (trong(t, 31.3, 32.9) || trong(t, 41.4, 43.0)) return { ...p, dau: '34', lat: true, tay: ['chi', 'thuong'], gocTay: [-8, 0] };
    if (trong(t, 33.6, 35.4)) return { ...p, dau: 'truoc', nhun: 0.6 * Math.abs(Math.sin((t - 33.6) * 8)) };
    return { ...p, dau: trong(t, 4.2, 7.0) || trong(t, 16, 21.6) || trong(t, 29.0, 31.3) ? '34' : 'truoc', lat: trong(t, 4.2, 7.0) || trong(t, 16, 21.6), nhun: cuoi };
  }
  if (vay) return { ...p, dau: 'truoc', tay: ['thuong', 'vay'], gocTay: [0, 12 * Math.sin(t * 10)], nhun: 0.3 * Math.abs(Math.sin(t * 5)) };
  if (trong(t, 11.8, 15.4)) return { ...p, dau: '34', tay: ['chi', 'thuong'], gocTay: [-6 + 4 * Math.sin(t * 9) * doan(t, 11.8, 12.1), 0] };
  if (trong(t, 45.1, 46.6)) return { ...p, dau: 'truoc', tay: ['thuong', 'nam'], nhun: 0.3 * Math.abs(Math.sin(t * 6)) };
  return { ...p, dau: '34', nhun: cuoi };
}

// ĐỒ VẬT (kho do-vat theo tên): x / y / goc nhận số hoặc hàm (t, P)
const tay = (n, ben = 1) => (t, P) => ({ x: P[n].x + ben * CHO[n].cao * 0.2, y: P[n].y - CHO[n].cao * 0.36 });
const bay = (tu, den, a, b, cao = 110) => {   // vòng cung từ tay người này sang tay người kia trong [a, b]
  const vt = (t, P) => { const u = em(doan(t, a, b)), A = tu(t, P), B = den(t, P); return { x: A.x + (B.x - A.x) * u, y: A.y + (B.y - A.y) * u - cao * Math.sin(Math.PI * u) }; };
  return { x: (t, P) => vt(t, P).x, y: (t, P) => vt(t, P).y };
};
const cam = (f) => ({ x: (t, P) => f(t, P).x, y: (t, P) => f(t, P).y });
const TU_LANH = () => ({ x: 1190, y: 420 });
const dao = [
  // kem: từ tủ lạnh sang tay Papa (10.0–10.5), Papa ôm tới 23.4, Mama lấy cất lại tủ (23.4–24.4)
  { ten: 'kem', a: 10.0, b: 10.5, ...bay(TU_LANH, tay('papa'), 10.0, 10.5, 160), goc: (t) => 360 * doan(t, 10.0, 10.5) },
  { ten: 'kem', a: 10.5, b: 23.4, ...cam(tay('papa')), goc: (t) => 6 * lac(t, 1.2) },
  { ten: 'kem', a: 23.4, b: 24.4, ...bay(tay('papa'), TU_LANH, 23.4, 24.4, 140), co: (t) => 1 - 0.5 * doan(t, 24.0, 24.4) },
  // sữa: Mama cầm khi hỏi, bay sang Tup khi "Yes, please", Tup cầm tới khi hết cảnh
  { ten: 'coc_sua', a: 16.0, b: 19.2, ...cam(tay('mama')) },
  { ten: 'coc_sua', a: 19.2, b: 19.8, ...bay(tay('mama'), tay('tup', -1), 19.2, 19.8) },
  { ten: 'coc_sua', a: 19.8, b: 33.0, ...cam(tay('tup', -1)), co: 0.8 },
  // táo: Mama đưa Mabel khi "Here you are"
  { ten: 'tao', a: 29.6, b: 30.3, ...cam(tay('mama')), co: 0.7 },
  { ten: 'tao', a: 30.3, b: 30.9, ...bay(tay('mama'), tay('mabel'), 30.3, 30.9, 150), co: 0.7 },
  { ten: 'tao', a: 30.9, b: 36.0, ...cam(tay('mabel')), co: 0.7 },
  // ngũ cốc: bát bay sang Tup, kèm thìa
  { ten: 'bat_ngu_coc', a: 33.0, b: 33.6, ...bay(tay('mama'), tay('tup', -1), 33.0, 33.6, 140), co: 0.85 },
  { ten: 'bat_ngu_coc', a: 33.6, b: 36.0, ...cam(tay('tup', -1)), co: 0.85 },
  { ten: 'thia', a: 33.6, b: 36.0, x: (t, P) => P.tup.x - CHO.tup.cao * 0.2 + 10, y: (t, P) => P.tup.y - CHO.tup.cao * 0.36 - 40, goc: 20, co: 0.7 },
  // phần ôn: đồ gợi câu
  { ten: 'bat_ngu_coc', a: 41.4, b: 44.5, ...cam(tay('tup', -1)), co: 0.85 },
  { ten: 'coc_sua', a: 45.1, b: 48.0, ...cam(tay('mabel')), co: 0.85 },
  { ten: 'kem', a: 49.5, b: 52.0, x: (t, P) => P.papa.x - CHO.papa.cao * 0.22, y: (t, P) => P.papa.y - CHO.papa.cao * 0.4 },
];

await dungTap({
  ma: 'tap2-bua-sang', ten: 'Breakfast Time!', nen: 'mabel/6/nen-bep.jpg', am: 'mabel/tap2',
  sauNen: (nx, goc) => nx.drawImage(goc, 1225, 560, 44, 56, 1225, 612, 44, 56),   // vá dấu lấp lánh trên cửa tủ lạnh (lấy mảng cửa ngay trên)
  CHO, LOI, TIENG, CAM, tuThe, dao, on: [36.0, 38.2], ket: 57.0,
});
