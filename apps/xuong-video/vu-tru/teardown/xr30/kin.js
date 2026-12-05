// SCORPION XR-30: số liệu và mô hình lái. Kịch bản (film.js) chỉ đặt vài kênh theo thời gian: tốc độ đích (km/h), tăng tốc
// overdrive, ngắm bệ tên lửa, khiên, tách rời, bàn xoay. Mọi thứ khác (góc quay bánh, quãng đường, công suất, mô-men mỗi bánh,
// pin, nhiên liệu, tầm đi, hành trình giảm xóc từng bánh, chúi / nghiêng thân) là hàm của các kênh đó, nên hình và bảng số
// không bao giờ lệch nhau. Không có three.js trong tệp này.

export const SPEC = {
  lengthM: 8.2,
  widthM: 3.6,
  heightM: 3.2,
  massKg: 18700,
  crew: 1,
  powerKW: 1280,
  vmaxKmh: 145,
  rangeKm: 1100,
  wheelR: 0.98, // bán kính lốp tính tới đỉnh gai (m)
  battKWh: 210,
  fuelL: 900,
  crr: 0.016, // hệ số cản lăn trên địa hình
  cdA: 6.4, // m², cản gió
  eff: 0.88,
  idleKW: 38,
};
// vị trí trục bánh (m, dọc thân): trước, giữa, sau; hai trục sau sát nhau
export const AXLES = [2.6, -0.76, -2.76];
export const TRACK = 1.48; // nửa vệt bánh (tâm lốp tới trục giữa xe)
export const WHEELS = [];
for (const z of [1, -1]) for (const x of AXLES) WHEELS.push({x, z: z * TRACK});
export const WHEEL_NAMES = ['FR', 'MR', 'RR', 'FL', 'ML', 'RL'];

const smoother = (x) => {
  const u = Math.min(1, Math.max(0, x));
  return u * u * u * (u * (u * 6 - 15) + 10);
};
export const ss = (a, b, t) => smoother((t - a) / (b - a));

/** Bảng tích phân của f(t) từ 0, tra nội suy. */
export function integral(f, T1, dt = 1 / 480) {
  const n = Math.ceil(T1 / dt) + 2;
  const A = new Float64Array(n + 1);
  for (let i = 1; i <= n; i++) A[i] = A[i - 1] + f((i - 0.5) * dt) * dt;
  return (t) => {
    const u = Math.min(n - 1e-6, Math.max(0, t / dt));
    const i = Math.floor(u);
    return A[i] + (A[i + 1] - A[i]) * (u - i);
  };
}

// mặt đường giả lập: tổng vài sóng theo quãng đường, mỗi bánh lệch pha theo vị trí của nó → mấp mô thật dưới từng bánh
const road = (s, z) => 0.022 * Math.sin(s * 1.9 + z * 2.1) + 0.014 * Math.sin(s * 4.3 + 1.7 + z) + 0.008 * Math.sin(s * 9.1 + z * 3.3);

/**
 * ch = {kmh(t), od(t), aim(t), shield(t), explode(t) (hàm), turn(t), fireAt}
 * Trả về state(t).
 */
export function makeModel(ch, duration) {
  const v = (t) => Math.max(0, ch.kmh(t)) / 3.6; // m/s
  const dist = integral(v, duration + 2);
  const spin = integral((t) => v(t) / SPEC.wheelR, duration + 2);
  const acc = (t) => (v(t + 1 / 120) - v(t - 1 / 120)) * 60;
  const powerKW = (t) => {
    const vv = v(t);
    const roll = SPEC.crr * SPEC.massKg * 9.81 * vv;
    const aero = 0.5 * 1.18 * SPEC.cdA * vv * vv * vv;
    const inert = SPEC.massKg * Math.max(0, acc(t)) * vv;
    const need = (roll + aero + inert) / SPEC.eff / 1000;
    return Math.min(SPEC.powerKW, SPEC.idleKW + need) + 0.0 * ch.od(t);
  };
  // 60% điện lấy từ pin, 40% từ máy phát diesel; overdrive dồn cả hai
  const battUsed = integral((t) => powerKW(t) * (0.6 + 0.3 * ch.od(t)), duration + 2); // kJ
  const fuelUsed = integral((t) => powerKW(t) * (0.4 - 0.1 * ch.od(t)), duration + 2); // kJ
  return (t) => {
    const vv = v(t);
    const kmh = vv * 3.6;
    const a = acc(t);
    const pw = powerKW(t);
    const d = dist(t);
    const omega = vv / SPEC.wheelR;
    const torque = omega > 0.5 ? (pw * 1000) / omega / 6 : (SPEC.idleKW * 0) + 0; // N·m mỗi bánh
    const soc = 86 - battUsed(t) / 3600 / SPEC.battKWh * 100;
    const fuel = 92 - (fuelUsed(t) / 3600 / 0.38 / 10.0 / SPEC.fuelL) * 100; // 38% hiệu suất diesel, 10 kWh/lít
    const range = SPEC.rangeKm * (0.55 * fuel / 100 + 0.45 * soc / 100) * 1.03;
    const ex = ch.explode;
    const e0 = ex(t);
    // chúi theo gia tốc (đầu ngóc khi tăng tốc), nghiêng theo mặt đường
    const pitch = Math.max(-2.5, Math.min(2.5, a * 0.32)) * (1 - e0) + 0.25 * Math.sin(d * 0.9) * Math.min(1, kmh / 40);
    const roll = (0.35 * Math.sin(d * 0.63 + 1) + 0.18 * Math.sin(d * 1.7)) * Math.min(1, kmh / 30) * (1 - e0);
    const bumpK = Math.min(1, kmh / 25) * (1 - e0);
    const bump = WHEELS.map((w) => road(d + w.x, w.z) * bumpK);
    const heave = bump.reduce((p, b) => p + b, 0) / 6 * 0.6;
    const travelMM = WHEELS.map((w, i) => {
      // hành trình nén so với tĩnh: mặt đường đẩy bánh lên + thân chúi / nghiêng đè xuống
      const body = heave + w.x * Math.sin((pitch * Math.PI) / 180) - w.z * Math.sin((roll * Math.PI) / 180);
      return (bump[i] - body + 0.0) * 1000;
    });
    const tempC = 64 + 18 * (pw / SPEC.powerKW) + 6 * ch.od(t);
    return {
      t,
      kmh,
      v: vv,
      acc: a,
      dist: d,
      spin: spin(t),
      powerKW: pw,
      loadPct: (pw / SPEC.powerKW) * 100,
      torque,
      soc,
      fuel,
      range,
      tempC,
      battV: 768 - (86 - soc) * 1.6 - pw * 0.012,
      pitch,
      roll,
      heave,
      bump,
      travelMM,
      gLoad: 1 + Math.abs(a) / 9.81 * 0.5,
      od: ch.od(t),
      aim: ch.aim(t),
      shield: ch.shield(t),
      fireAt: ch.fireAt,
      explode: ex,
      turn: ch.turn(t),
    };
  };
}
