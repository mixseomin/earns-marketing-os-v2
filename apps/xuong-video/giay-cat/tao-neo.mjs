// TẠO NEO mắt / miệng / má cho đầu mọi góc từ vùng mõm đo được (do-mom.mjs) theo tỉ lệ chuẩn lấy từ Mabel (0₫).
//   node tao-neo.mjs <nhan-vat/ten> '<json chung: ten, mau, kinh>'   → ghi nhan-vat/<ten>/neo.json (giữ góc đã chỉnh tay khi có cờ tay:true)
import { createCanvas, loadImage } from '@napi-rs/canvas';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
const [thu, chungJson] = process.argv.slice(2);
const cu = existsSync(join(thu, 'neo.json')) ? JSON.parse(readFileSync(join(thu, 'neo.json'), 'utf8')) : {};
const chung = { ...cu, ...JSON.parse(chungJson ?? '{}') }; delete chung.goc;
async function mom(f) {
  const im = await loadImage(f), c = createCanvas(im.width, im.height), x = c.getContext('2d');
  x.drawImage(im, 0, 0); const d = x.getImageData(0, 0, im.width, im.height).data, b = [1e9, 1e9, -1, -1];
  for (let Y = Math.floor(im.height * 0.35); Y < im.height; Y++) for (let X = 0; X < im.width; X++) {
    const i = (Y * im.width + X) * 4;
    if (d[i + 3] > 128 && d[i] > 220 && d[i + 1] > 205 && d[i + 2] > 165 && d[i] - d[i + 2] < 70) { b[0] = Math.min(b[0], X); b[1] = Math.min(b[1], Y); b[2] = Math.max(b[2], X); b[3] = Math.max(b[3], Y); }
  }
  return { w: im.width, h: im.height, b };
}
const R = (v) => Math.round(v);
const TI = {   // tỉ lệ theo hộp mõm [x0,y0,x1,y1] (W = rộng mõm, H = cao mõm), đo trên Mabel
  truoc: (b, W, H) => ({ matT: [b[0] + .136 * W, b[1] - .27 * H], matP: [b[0] + .869 * W, b[1] - .27 * H], rMat: .119 * W, mieng: [b[0] + .5 * W, b[1] + .63 * H], rongMieng: .21 * W,
    ma: [[b[0] - .163 * W, b[1] + .145 * H, 1], [b[2] + .166 * W, b[1] + .145 * H, 1]], rMa: .136 * W }),
  34: (b, W, H) => ({ matT: [b[0] + .194 * W, b[1] - .332 * H], matP: [b[0] + 1.03 * W, b[1] - .297 * H], coMatXT: .62, rMat: .138 * W, mieng: [b[0] + .426 * W, b[1] + .68 * H], rongMieng: .2 * W,
    ma: [[b[0] + .01 * W, b[1] + .18 * H, .55], [b[0] + 1.29 * W, b[1] + .215 * H, 1]], rMa: .159 * W }),
  nghieng: (b, W, H) => ({ matP: [b[2] + .35 * W, b[1] - .2 * H], coMatXP: .7, rMat: .2 * W, mieng: [b[0] + .48 * W, b[1] + .74 * H], rongMieng: .26 * W, ma: [[b[2] + .75 * W, b[1] + .3 * H, .9]], rMa: .24 * W }),
};
const goc = {};
for (const [g, th] of [['truoc', ['dau-truoc', 'dau']], ['34', ['dau-34']], ['nghieng', ['dau-nghieng']], ['sau', ['dau-sau']]]) {
  const t = th.find((t) => existsSync(join(thu, t, 'manh-1.png'))); if (!t) continue;
  const dau = `${t}/manh-1.png`;
  if (cu.goc?.[g]?.tay) { goc[g] = cu.goc[g]; continue; }
  if (g === 'sau') { goc[g] = { dau }; continue; }
  const { b } = await mom(join(thu, dau)), W = b[2] - b[0], H = b[3] - b[1];
  const n = TI[g](b, W, H), tron = (v) => Array.isArray(v) ? v.map(tron) : typeof v === 'number' ? (Math.abs(v) < 2 ? +v.toFixed(2) : R(v)) : v;
  goc[g] = { dau, mom: b, ...Object.fromEntries(Object.entries(n).map(([k, v]) => [k, tron(v)])) };
}
writeFileSync(join(thu, 'neo.json'), JSON.stringify({ ...chung, goc }, null, 1));
console.log(thu, Object.keys(goc).join(' '));
