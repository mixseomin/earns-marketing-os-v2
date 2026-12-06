// DEMO Mabel & Tup — phòng tắm, 11,5 giây, có thoại (con rối giấy + mặt vẽ bằng mã + khẩu hình theo tiếng).
//   0–0.6    Mabel đứng cạnh bồn rửa, nhìn sang trái (Papa ngoài khung)
//   0.6–2.9  "No, Papa! That's a hairbrush!" — quay 3/4 sang trái, chỉ tay, cười lớn
//   3.4–6.9  "Up and down. Up and down." — nhìn người xem, tay đưa lên miệng đánh răng lên xuống
//   7.4–9.2  "Spit it out." — quay sang bồn rửa, cúi, tinh nghịch
//   9.4–11.5 ngạc nhiên → cười lớn, vẫy chào
// Chạy: node canh/mabel-phong-tam.mjs [--moc=0.3,1.5,4,8,10.8]   (có --moc chỉ xuất ảnh mốc)
import { createCanvas, loadImage } from '@napi-rs/canvas';
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { W, H, xuat, bongDat, doan, em, lerp } from '../dung.mjs';
import { napNV, veNV } from '../con-roi.mjs';
import { camXucTai, tuDong, apDung, khauHinh } from '../mat.mjs';

const GOC = join(dirname(fileURLToPath(import.meta.url)), '..');
const TAI = join(GOC, 'tai/mabel'), RA = join(GOC, 'ra');
mkdirSync(RA, { recursive: true });
const GIAY = 11.5;

// NỀN: ảnh 1376×768 → phủ khung 1280×720; vá dấu lấp lánh góc phải dưới bằng mảnh tường + chân tường ngay bên phải nó
const goc = await loadImage(join(TAI, '3/nen-phong-tam.jpg'));
const nen = createCanvas(goc.width, goc.height), nx = nen.getContext('2d');
nx.drawImage(goc, 0, 0);
nx.drawImage(goc, 1264, 606, 36, 66, 1230, 606, 36, 66);
const CO_NEN = H / goc.height, LECH_NEN = (W - goc.width * CO_NEN) / 2;

const mabel = await napNV('mabel');
// khẩu hình: Rhubarb (âm vị thật, ~/cong-cu/Rhubarb-Lip-Sync-1.14.0-macOS/rhubarb -f json --extendedShapes GHX -d loi.txt) nếu có, không thì theo độ to
const RH = join(TAI, 'am/rhubarb.json');
const cues = existsSync(RH) ? JSON.parse(readFileSync(RH, 'utf8')).mouthCues : JSON.parse(readFileSync(join(TAI, 'am/do-to.json'), 'utf8'));
const THOAI = [[0.6, 2.95, 'No, Papa! That’s a hairbrush!'], [3.4, 6.9, 'Up and down. Up and down.'], [7.4, 9.2, 'Spit it out.']];
const CAM = [[0, 'nghi'], [0.6, 'cuoiLon'], [2.2, 'hy'], [3.1, 'vui'], [7.2, 'tinhNghich'], [9.4, 'ngacNhien'], [10.2, 'cuoiLon']];

function tuThe(t) {
  const X = 800, Y = 690, CAO = 460;
  if (t < 0.6) return { x: X, y: Y, cao: CAO, dau: '34', xoayDau: -4 };
  if (t < 3.0) return { x: X, y: Y, cao: CAO, dau: '34', tay: ['chi', 'thuong'], gocTay: [-6 + 4 * Math.sin(t * 9) * doan(t, 0.6, 0.9), 0], nhun: 0.4 * Math.max(0, Math.sin((t - 2.2) * 9)) * doan(t, 2.2, 2.3) };
  if (t < 7.1) {   // đánh răng: tay lên miệng, lắc lên xuống theo nhịp câu
    const danh = doan(t, 3.25, 3.45) * (1 - doan(t, 6.85, 7.05));
    return { x: X, y: Y, cao: CAO, dau: 'truoc', tay: danh > 0.5 ? ['danh', 'thuong'] : ['thuong', 'thuong'], gocTay: [danh > 0.5 ? 9 * Math.sin(t * Math.PI * 2 * 2.4) : 0, 0], xoayDau: 2 * Math.sin(t * Math.PI * 2 * 2.4) * danh };
  }
  if (t < 9.35) return { x: X + 30 * em(doan(t, 7.1, 7.35)), y: Y, cao: CAO, lat: true, dau: '34', cui: 7 * em(doan(t, 7.4, 7.7)) - 7 * em(doan(t, 8.9, 9.3)), nhun: 0.5 * Math.sin(Math.PI * doan(t, 7.1, 7.35)) };
  const vay = doan(t, 10.1, 10.3);
  return { x: X + 30, y: Y, cao: CAO, dau: 'truoc', tay: vay > 0.5 ? ['thuong', 'vay'] : ['thuong', 'thuong'], gocTay: [0, vay > 0.5 ? 12 * Math.sin(t * 13) : 0], nhun: 0.8 * Math.sin(Math.PI * doan(t, 9.4, 9.65)) };
}

function phuDe(ctx, t) {
  const d = THOAI.find(([a, b]) => t >= a - 0.1 && t < b + 0.25);
  if (!d) return;
  const mo = Math.min(doan(t, d[0] - 0.1, d[0] + 0.05), 1 - doan(t, d[1] + 0.05, d[1] + 0.25));
  ctx.save(); ctx.globalAlpha = mo;
  ctx.font = 'bold 44px Helvetica, Arial, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round'; ctx.lineWidth = 10; ctx.strokeStyle = '#5a3418'; ctx.strokeText(d[2], W / 2, 70);
  ctx.fillStyle = '#fff8ec'; ctx.fillText(d[2], W / 2, 70);
  ctx.restore();
}

function ve(ctx, t) {
  const zoom = lerp(1, 1.06, em(t / GIAY)), tx = 760, ty = 420;   // máy quay đẩy nhẹ vào Mabel
  ctx.save(); ctx.translate(tx, ty); ctx.scale(zoom, zoom); ctx.translate(-tx, -ty);
  ctx.drawImage(nen, LECH_NEN, 0, goc.width * CO_NEN, H);
  const p = tuThe(t);
  bongDat(ctx, p.x, p.y + 4, 130, 0.25);
  const s = apDung(camXucTai(CAM, t), tuDong(t, 3));
  const m = khauHinh(cues, t);
  if (m && m !== 'X') s.mieng = m;   // đang nói: khẩu hình theo tiếng; im: giữ miệng của cảm xúc
  veNV(ctx, mabel, { ...p, s, t });
  ctx.restore();
  phuDe(ctx, t);
}

const moc = process.argv.find((a) => a.startsWith('--moc='));
if (moc) {
  const c = createCanvas(W, H), x = c.getContext('2d');
  for (const g of moc.slice(6).split(',').map(Number)) { x.clearRect(0, 0, W, H); ve(x, g); writeFileSync(join(RA, `mabel-moc-${g}.png`), c.toBuffer('image/png')); }
  console.log('mốc xong');
} else {
  const cam = join(RA, 'mabel-phong-tam.cam.mp4'), ra = join(RA, 'mabel-phong-tam.mp4');
  await xuat(ve, GIAY, cam);
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', cam, '-i', join(TAI, 'am/thoai.wav'), '-c:v', 'copy', '-c:a', 'aac', '-b:a', '160k', '-shortest', ra]);
  console.log(ra);
}
