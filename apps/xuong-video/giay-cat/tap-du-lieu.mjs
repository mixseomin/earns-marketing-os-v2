// TẬP TỪ DỮ LIỆU (anh 07/12/2026 "để kênh tự vận hành"): kịch bản chỉ là DỮ LIỆU, máy tự đặt mốc giờ theo độ dài giọng thật,
// tự chọn tư thế / cảm xúc / tiếng động theo NHÃN câu, tự bay đồ vật. Không còn gõ tay giây 4.3, 7.1… như tap1/tap2.
//   import { dungTuDuLieu } from '../tap-du-lieu.mjs';
//   await dungTuDuLieu({ ma, ten, nen, am, CHO, dao?: [{ ten, o: 'nv'|[x,y], co? }], sauNen? })
// Lời đọc từ tai/<am>/loi.json: [{ so, nv, loi, kieu?, cam?, dua?: { do, den }, on?, ket? }]
//   kieu  hoi | dua | tuChoi | vui | buon | ngac | chi | xinLoi   (thiếu = nói thường)
//   dua   đồ "do" bay từ tay người nói sang "den" (tên nhân vật) hoặc [x,y] (chỗ cất, vd hộp đồ chơi)
//   on    câu ôn (thẻ chữ to + 2,4s cho bé nhắc)      ket  câu chào cuối (cả nhà vẫy tay)
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { em, doan } from './dung.mjs';
import { dungTap, trong } from './khuon-tap.mjs';

const TAI = join(dirname(fileURLToPath(import.meta.url)), 'tai');
const DAU = 4.2, NGHI = 0.55, NGHI_DUA = 0.9, NGHI_ON = 2.6, THE_ON = 2.2, DUOI = 1.8, BAY = 0.6;
const CAM_KIEU = { hoi: 'vui', dua: 'vui', tuChoi: 'nghi', vui: 'cuoiLon', buon: 'buon', ngac: 'ngacNhien', chi: 'tinhNghich', xinLoi: 'buon' };

/** Xếp giờ: thuần, tự kiểm được — trả LOI cho khuôn + khoảng ôn + giây kết. */
export function xepGio(cau, dai) {
  let t = DAU, on = null, LOI = [];
  for (const c of cau) {
    if (c.on && !on) { on = [t, t + THE_ON]; t += THE_ON; }
    const a = +t.toFixed(2), b = a + dai[c.so];
    LOI.push({ ...c, a, b });
    t = b + (c.on ? NGHI_ON : c.dua ? NGHI_DUA : NGHI);
  }
  const cuoi = LOI[LOI.length - 1];
  return { LOI, on, ket: +(cuoi.b + DUOI).toFixed(2) };
}

export async function dungTuDuLieu(tap) {
  const cau = JSON.parse(readFileSync(join(TAI, tap.am, 'loi.json'), 'utf8'));
  const dai = Object.fromEntries(cau.map((c) => [c.so, JSON.parse(readFileSync(join(TAI, tap.am, `${String(c.so).padStart(2, '0')}.json`), 'utf8')).metadata.duration]));
  const { LOI, on, ket } = xepGio(cau, dai), CHO = tap.CHO, ten = Object.keys(CHO);
  const ketA = (LOI.find((l) => l.ket) ?? LOI[LOI.length - 1]).a;
  const vay = (t) => trong(t, 0.5, 3.6) || t >= ketA;
  const noi = (t) => LOI.find((l) => trong(t, l.a - 0.15, l.b + 0.25));

  // CẢM XÚC: mặc định vui; người nói theo nhãn; người nghe câu vui cười theo; cuối cười lớn
  const CAM = Object.fromEntries(ten.map((n) => [n, [[0, 'vui']]]));
  for (const l of LOI) {
    const c = l.cam ?? CAM_KIEU[l.kieu]; if (c) { CAM[l.nv].push([l.a, c]); CAM[l.nv].push([l.b + 0.6, 'vui']); }
    if (l.kieu === 'vui') for (const n of ten) if (n !== l.nv) { CAM[n].push([l.a + 0.2, 'hy']); CAM[n].push([l.b + 0.6, 'vui']); }
    if (l.kieu === 'tuChoi' || l.kieu === 'ngac') for (const n of ten) if (n !== l.nv) { CAM[n].push([l.a + 0.2, 'ngacNhien']); CAM[n].push([l.b + 0.5, 'vui']); }
  }
  for (const n of ten) { CAM[n].push([ketA, 'cuoiLon']); CAM[n].sort((a, b) => a[0] - b[0]); }

  // TIẾNG ĐỘNG theo nhãn
  const TIENG = [];
  for (const l of LOI) {
    if (l.dua) { const m = l.b - 0.1; TIENG.push([m, 'nem'], [m + BAY, 'bat']); }
    if (l.kieu === 'vui') ten.filter((n) => n !== l.nv).slice(0, 2).forEach((n, i) => TIENG.push([l.b + 0.1 + i * 0.1, `cuoi:${n}`]));
    if (/all done|good job|yay/i.test(l.loi) && !l.on) TIENG.push([l.a + 0.1, 'ting']);
  }
  ten.slice(0, 3).forEach((n, i) => TIENG.push([ketA + 0.3 + i * 0.05, `cuoi:${n}`]));
  TIENG.sort((a, b) => a[0] - b[0]);

  // TƯ THẾ: người nói theo nhãn, người nghe quay 3/4 nhún nhẹ khi có tiếng cười
  function tuThe(n, t) {
    const c = CHO[n], p = { x: c.x, y: c.y, cao: c.cao };
    if (vay(t)) return { ...p, dau: 'truoc', tay: ['thuong', 'vay'], gocTay: [0, 12 * Math.sin(t * 9 + c.x)] };
    const l = noi(t);
    if (l && l.nv === n) {
      const k = l.kieu, u = t - l.a;
      if (k === 'tuChoi') return { ...p, dau: 'truoc', tay: ['vay', 'thuong'], gocTay: [10 * Math.sin(t * 14), 0], xoayDau: 6 * Math.sin(t * 16) };
      if (k === 'vui') return { ...p, dau: 'truoc', tay: ['nam', 'nam'], nhun: 0.6 * Math.abs(Math.sin(u * 8)) };
      if (k === 'hoi' || k === 'chi' || k === 'dua') return { ...p, dau: '34', tay: ['chi', 'thuong'], gocTay: [-6 + 3 * Math.sin(t * 8), 0] };
      if (k === 'buon' || k === 'xinLoi') return { ...p, dau: '34', cui: 6 };
      if (k === 'ngac') return { ...p, dau: 'truoc', tay: ['nam', 'nam'] };
      return { ...p, dau: 'truoc', nhun: 0.25 * Math.abs(Math.sin(u * 5)) };
    }
    const vuiQuanh = l && l.kieu === 'vui';
    return { ...p, dau: '34', nhun: vuiQuanh ? 0.4 * Math.abs(Math.sin(t * 7)) : 0 };
  }

  // ĐỒ VẬT: mỗi câu "dua" = đồ trong tay người nói từ đầu câu → bay sang đích lúc hết câu → nằm ở đích tới lần đưa kế / hết phần lời
  const tay = (n) => (t, P) => ({ x: P[n].x + CHO[n].cao * 0.2, y: P[n].y - CHO[n].cao * 0.36 });
  const diem = (d) => (Array.isArray(d) ? () => ({ x: d[0], y: d[1] }) : tay(d));
  const dao = [];
  const cuoiLoi = LOI[LOI.length - 1].b;
  LOI.forEach((l, i) => {
    if (!l.dua) return;
    const A = tay(l.nv), B = diem(l.dua.den), m = l.b - 0.1, co = l.dua.co ?? 0.8;
    const sau = LOI.slice(i + 1).find((x) => x.dua?.do === l.dua.do);
    const het = sau ? sau.a : Array.isArray(l.dua.den) ? cuoiLoi : Math.min(cuoiLoi, m + BAY + 6);
    const vt = (t, P) => { const u = em(doan(t, m, m + BAY)), a = A(t, P), b = B(t, P); return { x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u - 140 * Math.sin(Math.PI * u) }; };
    dao.push({ ten: l.dua.do, a: l.a, b: m, x: (t, P) => A(t, P).x, y: (t, P) => A(t, P).y, co });
    dao.push({ ten: l.dua.do, a: m, b: m + BAY, x: (t, P) => vt(t, P).x, y: (t, P) => vt(t, P).y, goc: (t) => 360 * doan(t, m, m + BAY), co });
    if (het > m + BAY) dao.push({ ten: l.dua.do, a: m + BAY, b: het, x: (t, P) => B(t, P).x, y: (t, P) => B(t, P).y, co: Array.isArray(l.dua.den) ? co * 0.8 : co });
  });
  // đồ đặt cố định cả tập (hộp đồ chơi, kệ…): { ten, o: [x,y] } hoặc theo tay { ten, o: 'nv', a?, b? }
  for (const d of tap.dao ?? []) dao.push({ ten: d.ten, a: d.a ?? 0, b: d.b ?? ket, ...(Array.isArray(d.o) ? { x: d.o[0], y: d.o[1] } : { x: (t, P) => tay(d.o)(t, P).x, y: (t, P) => tay(d.o)(t, P).y }), co: d.co ?? 1 });

  return dungTap({ ma: tap.ma, ten: tap.ten, nen: tap.nen, am: tap.am, sauNen: tap.sauNen,
    CHO, LOI: LOI.map((l) => [l.so, l.nv, l.a, l.loi, l.on ? 'on' : undefined]), TIENG, CAM, tuThe, dao, on: on ?? [ket - 1, ket - 0.5], ket });
}
