// TẬP TỪ DỮ LIỆU (anh 07/12/2026 "để kênh tự vận hành"): kịch bản chỉ là DỮ LIỆU, máy tự đặt mốc giờ theo độ dài giọng thật,
// tự chọn tư thế / cảm xúc / tiếng động theo NHÃN câu, tự bay đồ vật. Không còn gõ tay giây 4.3, 7.1… như tap1/tap2.
//   import { dungTuDuLieu } from '../tap-du-lieu.mjs';
//   await dungTuDuLieu({ ma, ten, nen, am, CHO, dao?: [{ ten, o: 'nv'|[x,y], co? }], sauNen? })
// Lời đọc từ tai/<am>/loi.json: [{ so, nv, loi, kieu?, cam?, dua?: { do, den }, on?, ket? }]
//   kieu  hoi | dua | tuChoi | vui | buon | ngac | chi | xinLoi   (thiếu = nói thường)
//   dua   đồ "do" bay từ tay người nói sang "den" (tên nhân vật) hoặc [x,y] (chỗ cất, vd hộp đồ chơi)
//   on    câu ôn (thẻ chữ to + 2,4s cho bé nhắc)      ket  câu chào cuối (cả nhà vẫy tay)
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { em, doan, W, H } from './dung.mjs';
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
  ten.forEach((n, i) => TIENG.push([ketA + 0.3 + i * 0.05, `cuoi:${n}`]));
  TIENG.sort((a, b) => a[0] - b[0]);

  // ĐI LẠI (anh 07/12/2026 "hành động sinh động hơn như đưa đồ, đi lại"): câu "dua" → người đưa ĐI BỘ tới sát người nhận / chỗ cất,
  // trao tận tay rồi đi về chỗ. Vị trí mỗi nhân vật là chuỗi mốc [giây, x]; giữa hai mốc khác x = đang đi (thân nghiêng, bước chân).
  const TRAO = 0.45, TOC = 380;   // giây trao tay · px/giây đi bộ
  const nha = Object.fromEntries(ten.map((n) => [n, CHO[n].x])), MOC = Object.fromEntries(ten.map((n) => [n, [[0, nha[n]]]]));
  const xMoc = (n, t) => { const m = MOC[n]; let i = 0; while (i + 1 < m.length && m[i + 1][0] <= t) i++;
    if (i + 1 >= m.length || m[i][0] > t) return m[i][1]; const [t0, x0] = m[i], [t1, x1] = m[i + 1]; return x0 + (x1 - x0) * em(doan(t, t0, t1)); };
  const datMoc = (n, ts, ds) => { const x0 = xMoc(n, ts); MOC[n] = MOC[n].filter(([t]) => t < ts); MOC[n].push([ts, x0]); for (const d of ds) MOC[n].push(d); };
  const keo = (dx) => Math.min(1.8, Math.max(0.5, Math.abs(dx) / TOC));
  const DI = new Map();   // câu dua → { tg: giây trao, gan: khoảng cách lúc trao }
  for (const l of LOI) {
    if (!l.dua) continue;
    const n = l.nv, m = l.b - 0.1, dich = Array.isArray(l.dua.den) ? l.dua.den[0] : nha[l.dua.den];
    const x0 = xMoc(n, l.a), ben = Math.sign(dich - x0) || 1, gan = CHO[n].cao * (Array.isArray(l.dua.den) ? 0.3 : 0.55);
    const x1 = Math.abs(dich - x0) > gan + 40 ? dich - ben * gan : x0, di = keo(x1 - x0), ts = Math.max(l.a - 0.4, m - 0.15 - di - 0.6);
    if (x1 !== x0) datMoc(n, ts, [[ts + di, x1], [m + TRAO + 0.15, x1], [m + TRAO + 0.15 + keo(nha[n] - x1), nha[n]]]);
    DI.set(l, { tg: m, gan: Math.abs(dich - x1) });
  }
  const dangDi = (n, t) => { const m = MOC[n]; for (let i = 0; i + 1 < m.length; i++) if (t >= m[i][0] && t < m[i + 1][0] && m[i][1] !== m[i + 1][1]) return Math.sign(m[i + 1][1] - m[i][1]); return 0; };
  // HƯỚNG NHÌN: đầu 3/4, thân nghiêng, tay chỉ đều vẽ quay TRÁI → lat khi người cần nhìn nằm bên phải.
  // nghe → nhìn người đang nói · nói → nhìn người được nói tới (đích câu đưa, không thì người gần nhất) · im → nhìn giữa cả nhà
  function nhin(n, t, l) {
    const x = xMoc(n, t), khac = ten.filter((k) => k !== n);
    if (l && l.nv !== n) return xMoc(l.nv, t);
    if (l?.dua) return Array.isArray(l.dua.den) ? l.dua.den[0] : xMoc(l.dua.den, t);
    if (l) return xMoc(khac.sort((a, b) => Math.abs(xMoc(a, t) - x) - Math.abs(xMoc(b, t) - x))[0], t);
    return khac.reduce((s, k) => s + xMoc(k, t), 0) / khac.length;
  }

  // TƯ THẾ: người nói theo nhãn, người nghe quay 3/4 VỀ PHÍA người nói, nhún nhẹ khi có tiếng cười
  function tuThe(n, t) {
    const c = CHO[n], x = xMoc(n, t), p = { x, y: c.y, cao: c.cao };
    const di = dangDi(n, t); if (di) return { ...p, than: 'nghieng', lat: di > 0, buoc: t * 1.8, huong: di };
    if (vay(t)) return { ...p, dau: 'truoc', tay: ['thuong', 'vay'], gocTay: [0, 12 * Math.sin(t * 9 + c.x)] };
    const l = noi(t), lat = nhin(n, t, l) > x, huong = lat ? 1 : -1;
    // người nhận đưa tay ra đón lúc đồ tới
    const don = LOI.find((d) => d.dua && d.dua.den === n && trong(t, d.b - 0.5, d.b + TRAO + 0.2));
    if (don) return { ...p, dau: '34', lat: xMoc(don.nv, t) > x, huong: xMoc(don.nv, t) > x ? 1 : -1, tay: ['chi', 'thuong'], gocTay: [-14, 0] };
    if (l && l.nv === n) {
      const k = l.kieu, u = t - l.a;
      if (k === 'tuChoi') return { ...p, lat, huong, dau: 'truoc', tay: ['vay', 'thuong'], gocTay: [10 * Math.sin(t * 14), 0], xoayDau: 6 * Math.sin(t * 16) };
      if (k === 'vui') return { ...p, lat, huong, dau: 'truoc', tay: ['nam', 'nam'], nhun: 0.6 * Math.abs(Math.sin(u * 8)) };
      if (k === 'hoi' || k === 'chi' || k === 'dua') return { ...p, lat, huong, dau: '34', tay: ['chi', 'thuong'], gocTay: [-6 + 3 * Math.sin(t * 8), 0] };
      if (k === 'buon' || k === 'xinLoi') return { ...p, lat, huong, dau: '34', cui: 6 };
      if (k === 'ngac') return { ...p, lat, huong, dau: 'truoc', tay: ['nam', 'nam'] };
      return { ...p, lat, huong, dau: 'truoc', nhun: 0.25 * Math.abs(Math.sin(u * 5)) };
    }
    const vuiQuanh = l && l.kieu === 'vui';
    return { ...p, lat, huong, dau: '34', nhun: vuiQuanh ? 0.4 * Math.abs(Math.sin(t * 7)) : 0 };
  }

  // ĐỒ VẬT: mỗi câu "dua" = đồ trong tay (phía đang nhìn) của người nói → người nói đi tới gần → TRAO tay sang đích lúc hết câu
  // (đứng sát: nhấc nhẹ, không xoay; còn xa mới ném vòng) → nằm ở đích tới lần đưa kế / hết phần lời
  const tay = (n) => (t, P) => ({ x: P[n].x + (P[n].huong ?? 1) * CHO[n].cao * 0.24, y: P[n].y - CHO[n].cao * 0.36 });
  const diem = (d) => (Array.isArray(d) ? () => ({ x: d[0], y: d[1] }) : tay(d));
  const dao = [];
  const cuoiLoi = LOI[LOI.length - 1].b;
  LOI.forEach((l, i) => {
    if (!l.dua) return;
    const A = tay(l.nv), B = diem(l.dua.den), m = l.b - 0.1, co = l.dua.co ?? 0.8, g = DI.get(l)?.gan ?? 999, nem = g > 320, bay = nem ? BAY : TRAO;
    const sau = LOI.slice(i + 1).find((x) => x.dua?.do === l.dua.do);
    const het = sau ? sau.a : Array.isArray(l.dua.den) ? cuoiLoi : Math.min(cuoiLoi, m + bay + 6);
    const vom = nem ? 140 : Math.min(60, 20 + g * 0.15);
    const vt = (t, P) => { const u = em(doan(t, m, m + bay)), a = A(t, P), b = B(t, P); return { x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u - vom * Math.sin(Math.PI * u) }; };
    dao.push({ ten: l.dua.do, a: l.a, b: m, x: (t, P) => A(t, P).x, y: (t, P) => A(t, P).y, co });
    dao.push({ ten: l.dua.do, a: m, b: m + bay, x: (t, P) => vt(t, P).x, y: (t, P) => vt(t, P).y, goc: (t) => (nem ? 360 : 0) * doan(t, m, m + bay), co });
    if (het > m + bay) dao.push({ ten: l.dua.do, a: m + bay, b: het, x: (t, P) => B(t, P).x, y: (t, P) => B(t, P).y, co: Array.isArray(l.dua.den) ? co * 0.8 : co });
  });
  // MÁY QUAY theo LUẬT THƯ VIỆN Studio (src/lib/xuong-video/luat-dung.ts — trước đây tập giấy cắt chỉ một khung rộng đứng yên cả tập):
  //   dan_khong_gian      mở tập / phần ôn / câu ôn / chào cuối = khung RỘNG cả nhà (thẻ chữ to không đè đầu)
  //   ngu_phap_shot_cam_xuc  câu thường = cận RIÊNG người nói, chừa khoảng trống phía họ đang nhìn (lead room)
  //   cham_tam_voi + blocking_dien_chong  câu đưa đồ = khung HAI NGƯỜI phủ cả đường đi + người nhận
  //   khung_dong (luật 30°)  hai khung liền nhau cùng người, cùng cỡ → giữ nguyên, không cắt nhảy; khung đổi cỡ ≥ 1,25 lần
  const CO_MAX = 1.7, CO_DON = 1.25;
  const chan = (v, a, b) => Math.min(b, Math.max(a, v));
  const khungO = (x0, x1, yTren, yDuoi, co) => { const s = chan(co, 1, CO_MAX), hw = W / (2 * s), hh = H / (2 * s);
    return { cx: chan((x0 + x1) / 2, hw, W - hw), cy: chan((yTren + yDuoi) / 2, hh, H - hh), s }; };
  const RONG = { cx: W / 2, cy: H / 2, s: 1 };
  const xs = (n, a, b) => { const v = []; for (let t = a; t <= b; t += 0.1) v.push(xMoc(n, t)); return v; };
  const SHOT = [];   // [giây bắt đầu, khung, luật]
  for (const l of LOI) {
    const a = l.a - 0.15;
    if (l.on || l.ket || (on && trong(l.a, on[0], on[1] + 0.1))) { SHOT.push([a, RONG, 'dan_khong_gian']); continue; }
    if (l.dua) {
      const ai = [l.nv, ...(Array.isArray(l.dua.den) ? [] : [l.dua.den])], d = DI.get(l), b = d.tg + TRAO + 0.3;
      const X = ai.flatMap((n) => xs(n, a, b)).concat(Array.isArray(l.dua.den) ? [l.dua.den[0]] : []), cao = Math.max(...ai.map((n) => CHO[n].cao));
      const x0 = Math.min(...X) - cao * 0.45, x1 = Math.max(...X) + cao * 0.45, y1 = Math.max(...ai.map((n) => CHO[n].y)) + 12;
      SHOT.push([Math.min(a, d.tg - 2.2), khungO(x0, x1, y1 - cao * 1.12, y1, Math.min(W / (x1 - x0), H / (cao * 1.18))), 'cham_tam_voi']); continue;
    }
    const n = l.nv, c = CHO[n], x = xMoc(n, l.a), huong = nhin(n, l.a, l) > x ? 1 : -1, co = Math.max(CO_DON, H / (c.cao * 1.3));
    const r = W / (2 * chan(co, 1, CO_MAX));
    SHOT.push([a, khungO(x - r + huong * r * 0.28, x + r + huong * r * 0.28, c.y - c.cao * 1.12, c.y + 10, co), 'ngu_phap_shot_cam_xuc']);
  }
  if (on) SHOT.push([on[0] - 0.15, RONG, 'dan_khong_gian']);
  SHOT.push([ketA - 0.15, RONG, 'dan_khong_gian']);
  SHOT.sort((u, v) => u[0] - v[0]);
  // luật 30°: khung kế gần như trùng khung trước (cùng tâm ±6 %, cỡ lệch < 1,25 lần) → bỏ, giữ nguyên khung đang chạy
  const KHUNG = [[0, RONG, 'dan_khong_gian']];
  for (const k of SHOT) { const [, p] = KHUNG[KHUNG.length - 1], q = k[1];
    if (Math.abs(p.cx - q.cx) < W * 0.06 && Math.abs(p.cy - q.cy) < H * 0.06 && Math.max(p.s, q.s) / Math.min(p.s, q.s) < 1.25) continue;
    KHUNG.push(k); }
  // trong mỗi khung máy đẩy rất chậm (+3 %) cho hình không đứng chết (khung_dong); cắt cứng giữa hai khung như phim hoạt hình chuẩn
  const may = (t) => { let i = 0; while (i + 1 < KHUNG.length && KHUNG[i + 1][0] <= t) i++;
    const [t0, k] = KHUNG[i], t1 = KHUNG[i + 1]?.[0] ?? t0 + 6, s = k.s * (1 + 0.03 * doan(t, t0, Math.max(t1, t0 + 0.5)));
    const hw = W / (2 * s), hh = H / (2 * s); return { cx: chan(k.cx, hw, W - hw), cy: chan(k.cy, hh, H - hh), s }; };
  writeFileSync(join(dirname(fileURLToPath(import.meta.url)), 'ra', `${tap.ma}-khung-may.json`), JSON.stringify(KHUNG.map(([t, k, luat]) => ({ t: +t.toFixed(2), s: +k.s.toFixed(2), cx: Math.round(k.cx), luat }))));

  // KHUNG BÌA GỢI Ý: lúc đang trao đồ / cười (có hành động, mặt nhìn nhau), chọn theo băm mã tập → mỗi tập một khoảnh khắc khác
  // (bìa cũ luôn lấy giây 14 = đoạn mở, cả nhà đứng nghe nhìn một phía). lam-tap.mjs đọc ra/<ma>-bia-goi-y.txt khi không có --bia-giay.
  const ung = LOI.filter((l) => !l.on && !l.ket && (l.dua || l.kieu === 'vui' || l.kieu === 'hoi'));
  // chỉ lấy khoảnh khắc máy đang ở cảnh RỘNG (s ≤ 1.25): khung cận s 1.7 rồi bia-tap cắt thêm một lần = mất đầu (tap14/16/20 bị Phòng Nội dung trả 07/12/2026)
  const tBia = (l) => +(l.dua ? l.b - 0.35 : (l.a + l.b) / 2).toFixed(2), rong = ung.filter((l) => may(tBia(l)).s <= 1.25);
  const chon = rong.length ? rong : [...ung].sort((a, b) => may(tBia(a)).s - may(tBia(b)).s).slice(0, 1);
  if (chon.length) { const bam = [...tap.ma].reduce((s, ch) => (s * 31 + ch.charCodeAt(0)) >>> 0, 7), l = chon[bam % chon.length];
    writeFileSync(join(dirname(fileURLToPath(import.meta.url)), 'ra', `${tap.ma}-bia-goi-y.txt`), String(tBia(l))); }
  // đồ đặt cố định cả tập (hộp đồ chơi, kệ…): { ten, o: [x,y] } hoặc theo tay { ten, o: 'nv', a?, b? }
  for (const d of tap.dao ?? []) dao.push({ ten: d.ten, a: d.a ?? 0, b: d.b ?? ket, ...(Array.isArray(d.o) ? { x: d.o[0], y: d.o[1] } : { x: (t, P) => tay(d.o)(t, P).x, y: (t, P) => tay(d.o)(t, P).y }), co: d.co ?? 1 });

  return dungTap({ ma: tap.ma, ten: tap.ten, nen: tap.nen, am: tap.am, sauNen: tap.sauNen,
    CHO, LOI: LOI.map((l) => [l.so, l.nv, l.a, l.loi, l.on ? 'on' : undefined]), TIENG, CAM, tuThe, dao, may, on: on ?? [ket - 1, ket - 0.5], ket });
}
