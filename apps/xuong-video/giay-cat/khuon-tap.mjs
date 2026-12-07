// KHUÔN TẬP kênh Mabel & Tup (chuẩn: docs/kenh-tieng-anh-be.md › CHUẨN SẢN XUẤT). Mỗi tập chỉ là MỘT tệp kịch bản trong canh/:
//   import { dungTap } from '../khuon-tap.mjs';
//   await dungTap({ ma, ten, nen, am, CHO, LOI, TIENG, CAM, tuThe, doVat, on, ket, vayDau, vayCuoi, sauNen });
// Khuôn lo phần chung: nền phủ khung · nạp nhân vật + khẩu hình · thứ tự vẽ · tựa / phụ đề / thẻ ôn "Your turn" / logo chào ·
// tiếng (lời + tiếng động + nhạc chủ đề + outro tự kết) · soát đoạn câm · xuất mp4 / ảnh mốc (--moc=).
// KIỂM THIẾU trước khi dựng: nhân vật chưa có trong nhan-vat/, nền chưa có, câu chưa đọc giọng → in danh sách thiếu và dừng (không dựng bản lỗi).
//   ma      'tap1' (tên tệp ra)            ten   tựa hiện ở đầu ('Brush Your Teeth')
//   nen     đường dẫn ảnh nền trong tai/   am    thư mục giọng của tập trong tai/ (NN.mp3 + NN.json Rhubarb, sinh bằng doc-loi.mjs)
//   CHO     { nv: { x, y, cao, mieng, mat, hat } } — thứ tự khai = thứ tự vẽ (sau trước, gần sau)
//   LOI     [[so, nv, giây, chữ, 'on'?], …] — 'on' = câu ôn (thẻ chữ to + 2 giây cho bé nói)
//   TIENG   [[giây, tiếng, giây kết?], …] — kho tieng-dong.mjs; 'cuoi:<nv>' = tiếng cười của vai
//   CAM     { nv: [[giây, cảm xúc], …] }   tuThe(n, t, h) → tư thế veNV   doVat(ctx, t, P, h) → đồ vật vẽ bằng mã
//   on      [a, b] khoảng thẻ "Let's say it together!"     ket   giây hết phần lời (outro + logo chào bắt đầu từ đây)
//   h       = { CHO, trong, lac, mieng(n, p, ben), giay } truyền vào tuThe / doVat
import { createCanvas, loadImage } from '@napi-rs/canvas';
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { W, H, xuat, bongDat, doan } from './dung.mjs';
import { napNV, veNV } from './con-roi.mjs';
import { camXucTai, tuDong, apDung, khauHinh } from './mat.mjs';
import { chu, veLogo, tronNhac, outroGiay, font, MAU } from './thuong-hieu/thuong-hieu.mjs';
import { dungKho, tronLop, soatCam } from './tieng-dong.mjs';

const GOC = dirname(fileURLToPath(import.meta.url)), TAI = join(GOC, 'tai'), RA = join(GOC, 'ra');
export const trong = (t, a, b) => t >= a && t < b;
export const lac = (t, f = 2.4) => Math.sin(t * Math.PI * 2 * f);

/** thứ tập cần mà kho chưa có — rỗng = dựng được */
export function kiemThieu(tap) {
  const thieu = [];
  for (const n of Object.keys(tap.CHO)) if (!existsSync(join(GOC, 'nhan-vat', n, 'neo.json'))) thieu.push(`nhân vật: ${n} (nhan-vat/${n}/ chưa dựng)`);
  for (const n of Object.keys(tap.CHO)) if (!existsSync(join(GOC, 'nhan-vat', n, 'giong.json'))) thieu.push(`giọng: ${n} (nhan-vat/${n}/giong.json chưa chốt)`);
  if (!existsSync(join(TAI, tap.nen))) thieu.push(`bối cảnh: ${tap.nen}`);
  for (const [so, nv, , loi] of tap.LOI) {
    const tep = String(so).padStart(2, '0');
    if (!existsSync(join(TAI, tap.am, `${tep}.json`))) thieu.push(`giọng câu ${tep} (${nv}): "${loi}" — chạy doc-loi.mjs ${join('tai', tap.am)}`);
  }
  return [...new Set(thieu)];
}

export async function dungTap(tap) {
  const thieu = kiemThieu(tap);
  if (thieu.length) { console.error(`${tap.ma}: THIẾU, chưa dựng được:\n- ` + thieu.join('\n- ')); process.exit(2); }
  mkdirSync(RA, { recursive: true });
  const AM = join(TAI, tap.am), KET = tap.ket, GIAY = KET + outroGiay();
  const { CHO, CAM, TIENG } = tap;

  // NỀN phủ khung (giữ tỉ lệ, canh giữa); sauNen(nx, goc) để vá vết trên ảnh gốc
  const goc = await loadImage(join(TAI, tap.nen));
  const nen = createCanvas(goc.width, goc.height), nx = nen.getContext('2d');
  nx.drawImage(goc, 0, 0); tap.sauNen?.(nx, goc);
  const CO_NEN = H / goc.height, LECH_NEN = (W - goc.width * CO_NEN) / 2;

  const NV = Object.fromEntries(await Promise.all(Object.keys(CHO).map(async (n) => [n, await napNV(n)])));
  const LOI = tap.LOI.map(([so, nv, a, chuL, on]) => {
    const tep = String(so).padStart(2, '0'), rh = JSON.parse(readFileSync(join(AM, `${tep}.json`), 'utf8'));
    return { tep, nv, a, b: a + rh.metadata.duration, chu: chuL, on: !!on, cues: rh.mouthCues.map((c) => ({ ...c, start: c.start + a, end: c.end + a })) };
  });
  const CUES = Object.fromEntries(Object.keys(CHO).map((n) => [n, LOI.filter((l) => l.nv === n).flatMap((l) => l.cues)]));
  const mieng = (n, p, ben = -1) => ({ x: p.x + ben * CHO[n].cao * 0.1, y: p.y - (p.nhun ?? 0) * 14 - CHO[n].cao * CHO[n].mieng });
  // KHO ĐẠO CỤ (do-vat/kho.json, dựng bằng do-vat/dung-kho.mjs): vẽ theo TÊN — veDoVat(ctx, ten, x, y, goc°, co) đặt điểm cầm tại (x,y);
  // tap.dao = [{ ten, a, b, x, y, goc?, co? }] (x/y/goc là số hoặc hàm (t, P, h)) — máy viết tập chỉ ghi dữ liệu, không vẽ mã
  const KHO = JSON.parse(readFileSync(join(GOC, 'do-vat', 'kho.json'), 'utf8'));
  const canTen = new Set([...(tap.dao ?? []).map((d) => d.ten), ...(tap.doVatDung ?? [])]);
  for (const ten of canTen) if (!KHO[ten]) throw new Error(`đạo cụ "${ten}" chưa có trong do-vat/kho.json`);
  const ANH_DV = Object.fromEntries(await Promise.all([...canTen].map(async (ten) => [ten, await loadImage(join(GOC, 'do-vat', KHO[ten].tep))])));
  function veDoVat(ctx, ten, x, y, goc = 0, co = 1) {
    const k = KHO[ten], a = ANH_DV[ten]; if (!a) throw new Error(`đạo cụ "${ten}" chưa nạp (khai trong tap.dao hoặc tap.doVatDung)`);
    const s = (k.cao * co) / a.height, w = a.width * s, hh = a.height * s;
    ctx.save(); ctx.translate(x, y); ctx.rotate((goc * Math.PI) / 180);
    ctx.shadowColor = 'rgba(40,25,10,0.3)'; ctx.shadowBlur = 8; ctx.shadowOffsetY = 4;
    ctx.drawImage(a, -w * k.cam[0], -hh * k.cam[1], w, hh); ctx.restore();
  }
  const h = { CHO, trong, lac, mieng, giay: GIAY, LOI, veDoVat };
  const gt = (v, t, P) => (typeof v === 'function' ? v(t, P, h) : v);

  function the(ctx, x, y, w, hh, mo) {
    ctx.save(); ctx.globalAlpha = mo; ctx.shadowColor = 'rgba(40,25,10,0.35)'; ctx.shadowBlur = 10; ctx.shadowOffsetY = 5;
    ctx.fillStyle = '#fff6e6'; ctx.strokeStyle = '#e2a54a'; ctx.lineWidth = 6; ctx.beginPath(); ctx.roundRect(x - w / 2, y - hh / 2, w, hh, 28); ctx.fill(); ctx.stroke(); ctx.restore();
  }
  function lopChu(ctx, t) {
    if (t < 4.0) {   // tựa
      const mo = Math.min(doan(t, 0.2, 0.7), 1 - doan(t, 3.5, 3.75)), nay = 1 + 0.06 * Math.sin(Math.PI * doan(t, 0.2, 0.8));
      ctx.save(); ctx.translate(W / 2, 84); ctx.scale(nay, nay); the(ctx, 0, 0, 620, 150, mo);
      veLogo(ctx, 0, -30, 50, { mo, nay: 1, t });
      chu(ctx, tap.ten, 0, 34, 54, { mau: '#e2603c', vien: '#fff6e6', mo, day: 6 }); ctx.restore();
      return;
    }
    const L = KET + 0.1;
    if (t > L) {   // logo chào cuối, nhảy theo nhạc chủ đề
      const mo = doan(t, L, L + 0.5), nay = 1 + 0.08 * Math.sin(Math.PI * doan(t, L, L + 0.5));
      ctx.save(); ctx.translate(W / 2, 92); ctx.scale(nay, nay); the(ctx, 0, 0, 560, 130, mo); veLogo(ctx, 0, 0, 70, { mo, nay: 1, t }); ctx.restore();
      return;
    }
    const [oa, ob] = tap.on;
    if (trong(t, oa, ob)) {   // vào phần ôn
      const mo = Math.min(doan(t, oa, oa + 0.4), 1 - doan(t, ob - 0.4, ob));
      the(ctx, W / 2, 120, 760, 120, mo); chu(ctx, 'Let’s say it together!', W / 2, 120, 62, { mau: '#e2603c', vien: '#fff6e6', mo, day: 6 });
      return;
    }
    const l = LOI.find((x) => x.on && trong(t, x.a - 0.2, x.b + 2.4));
    if (l) {   // thẻ chữ to + "Your turn!" với 2 chấm đếm ngược
      const mo = Math.min(doan(t, l.a - 0.2, l.a), 1 - doan(t, l.b + 2.1, l.b + 2.4)), nay = 1 + 0.05 * Math.sin(Math.PI * doan(t, l.a, l.a + 0.35));
      ctx.save(); ctx.translate(W / 2, 130); ctx.scale(nay, nay); the(ctx, 0, 0, 760, 200, mo);
      chu(ctx, l.chu, 0, -32, 80, { mau: '#3b6fb6', vien: '#fff6e6', mo, day: 6 }); ctx.restore();
      if (t > l.b + 0.1) {
        const u = doan(t, l.b + 0.1, l.b + 2.1), nhip = 1 + 0.08 * Math.sin(t * 9);
        chu(ctx, 'Your turn!', W / 2, 172, 40 * nhip, { mau: '#e2603c', vien: '#fff6e6', mo, day: 5 });   // nằm TRONG thẻ: không đè đầu nhân vật (tập 9 bị trả vì đè đầu Mama)
        for (let i = 0; i < 2; i++) { ctx.save(); ctx.globalAlpha = mo * (u < (i + 1) / 2 ? 1 : 0.25); ctx.fillStyle = '#e2603c'; ctx.beginPath(); ctx.arc(W / 2 - 18 + i * 36, 210, 9, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
      }
      return;
    }
    const d = LOI.find((x) => !x.on && trong(t, x.a - 0.1, x.b + 0.3));
    // phụ đề nằm trên dải nâu mờ: nền tường sáng (bếp, phòng tắm) làm chữ kem viền nâu chìm (Phòng Nội dung 07/12/2026)
    if (d) { const mo = Math.min(doan(t, d.a - 0.1, d.a + 0.05), 1 - doan(t, d.b + 0.1, d.b + 0.3));
      ctx.save(); ctx.font = font(44); const r = ctx.measureText(d.chu).width + 64; ctx.globalAlpha = mo * 0.78; ctx.fillStyle = MAU.nau;
      ctx.beginPath(); ctx.roundRect(W / 2 - r / 2, 62 - 36, r, 72, 36); ctx.fill(); ctx.restore();
      chu(ctx, d.chu, W / 2, 62, 44, { mo }); }
  }

  let sach = false, viTri = {};
  function ve(ctx, t) {
    // MÁY QUAY (tap.may(t) → { cx, cy, s }): khung theo luật thư viện Studio, chữ / thẻ vẽ ngoài khung máy
    // khung bìa (--bia=) luôn cảnh RỘNG: bia-tap.mjs tự cắt một lần; áp thêm máy quay = cắt hai lần, mất đầu người lớn (tap16/20 07/12/2026)
    const M = sach ? null : tap.may?.(t); ctx.save();
    if (M && M.s > 1.001) { ctx.translate(W / 2, H / 2); ctx.scale(M.s, M.s); ctx.translate(-M.cx, -M.cy); }
    ctx.drawImage(nen, LECH_NEN, 0, goc.width * CO_NEN, H);
    const P = (viTri = {});
    for (const n of Object.keys(CHO)) {
      const p = (P[n] = tap.tuThe(n, t, h)), c = CHO[n];
      bongDat(ctx, p.x, p.y + 4, c.cao * 0.27, 0.22);
      const s = apDung(camXucTai(CAM[n], t), tuDong(t, c.hat));
      const m = khauHinh(CUES[n], t);
      if (m && m !== 'X') s.mieng = m;
      veNV(ctx, NV[n], { ...p, s, t: t + c.hat });
    }
    for (const d of tap.dao ?? []) if (trong(t, d.a, d.b)) veDoVat(ctx, d.ten, gt(d.x, t, P), gt(d.y, t, P), gt(d.goc ?? 0, t, P), gt(d.co ?? 1, t, P));
    tap.doVat?.(ctx, t, P, h);
    ctx.restore();
    if (!sach) lopChu(ctx, t);
    const ra = doan(t, GIAY - 0.7, GIAY); if (ra > 0) { ctx.fillStyle = `rgba(0,0,0,${ra})`; ctx.fillRect(0, 0, W, H); }
  }

  // --moc=  ảnh mốc để soát (có chữ) · --bia=  khung SẠCH không phụ đề / thẻ chữ, nguyên liệu cho bia-tap.mjs (ra/<ma>-bia-<giây>.png)
  const moc = process.argv.find((a) => a.startsWith('--moc=') || a.startsWith('--bia='));
  if (moc) {
    const c = createCanvas(W, H), x = c.getContext('2d'), loai = moc.slice(2, 5); sach = loai === 'bia';
    for (const g of moc.slice(6).split(',').map(Number)) { x.clearRect(0, 0, W, H); ve(x, g); writeFileSync(join(RA, `${tap.ma}-${loai}-${g}.png`), c.toBuffer('image/png'));
      // bìa: hộp ĐẦU từng nhân vật (px khung 1280×720) → bia-tap.mjs đặt nhóm nhân vật tránh khối chữ, không cắt mất đầu
      if (sach) writeFileSync(join(RA, `${tap.ma}-bia-${g}.json`), JSON.stringify(Object.entries(viTri).map(([n, p]) => { const k = CHO[n].cao; return { n, x0: p.x - k * 0.3, x1: p.x + k * 0.3, y0: p.y - k * 1.02, y1: p.y - k * 0.55 }; }))); }
    console.log('mốc xong');
    return;
  }
  // tiếng: lời + tiếng động, rồi nhạc chủ đề. Đoạn cười câm → dừng, không xuất bản thiếu tiếng.
  const doanCam = soatCam(CAM, LOI, TIENG);
  if (doanCam.length) { console.error('ĐOẠN CÂM:\n' + doanCam.join('\n')); process.exit(1); }
  const moi = await dungKho(TIENG); if (moi) console.log(`sinh ${moi} tiếng mới vào kho`);
  const am = join(RA, `${tap.ma}-thoai.wav`);
  tronLop({ loi: LOI.map((l) => ({ tep: join(AM, `${l.tep}.mp3`), a: l.a })), tieng: TIENG, giay: GIAY, ra: am });
  const tron = join(RA, `${tap.ma}-am.wav`);
  tronNhac(am, GIAY, tron, { to: [[0, 3.4]] });   // mở = câu đầu bài chủ đề, nền không lời dưới thoại, outro = câu cuối bài
  const cam = join(RA, `${tap.ma}.cam.mp4`), ra = join(RA, `${tap.ma}.mp4`);
  // KHOẢNG CHUYỂN (chữ đang hiện / tắt dần): nap-tap né khi cắt khung soát — Phòng Nội dung từng trả tập 9 vì khung rơi đúng lúc thẻ ôn mờ dần
  const [oa2, ob2] = tap.on, L2 = KET + 0.1;
  const chuyen = [[0.2, 0.7], [3.5, 3.75], [oa2, oa2 + 0.4], [ob2 - 0.4, ob2], [L2, L2 + 0.5],
    ...LOI.filter((x) => x.on).flatMap((x) => [[x.a - 0.2, x.a + 0.35], [x.b, x.b + 0.3], [x.b + 2.1, x.b + 2.4]])];
  writeFileSync(join(RA, `${tap.ma}-chuyen.json`), JSON.stringify(chuyen.map(([u, v]) => [+(u - 0.15).toFixed(2), +(v + 0.15).toFixed(2)])));
  await xuat(ve, GIAY, cam);
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', cam, '-i', tron, '-c:v', 'copy', '-c:a', 'aac', '-b:a', '160k', '-shortest', ra]);
  console.log(ra);
}
