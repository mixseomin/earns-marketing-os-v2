// ĐO MÕM: tìm vùng mõm kem + mũi nâu đậm trên ảnh đầu (để đặt neo mắt/miệng tự động, 0₫).
//   node do-mom.mjs <anh-dau.png> ... → in JSON {w,h,mom:[x0,y0,x1,y1],mui:[x0,y0,x1,y1]}
import { createCanvas, loadImage } from '@napi-rs/canvas';
for (const f of process.argv.slice(2)) {
  const im = await loadImage(f), c = createCanvas(im.width, im.height), x = c.getContext('2d');
  x.drawImage(im, 0, 0); const d = x.getImageData(0, 0, im.width, im.height).data;
  const hop = () => [1e9, 1e9, -1, -1], them = (b, X, Y) => { b[0] = Math.min(b[0], X); b[1] = Math.min(b[1], Y); b[2] = Math.max(b[2], X); b[3] = Math.max(b[3], Y); };
  const mom = hop(), mui = hop(), dau = hop();
  for (let Y = 0; Y < im.height; Y++) for (let X = 0; X < im.width; X++) {
    const i = (Y * im.width + X) * 4, [r, g, b, a] = [d[i], d[i + 1], d[i + 2], d[i + 3]];
    if (a < 128) continue; them(dau, X, Y);
    if (Y > im.height * 0.35 && r > 220 && g > 205 && b > 165 && r - b < 70) them(mom, X, Y);
  }
  for (let Y = mom[1]; Y <= mom[3]; Y++) for (let X = Math.max(0, mom[0] - 60); X <= Math.min(im.width - 1, mom[2]); X++) {
    const i = (Y * im.width + X) * 4; if (d[i + 3] > 128 && d[i] + d[i + 1] + d[i + 2] < 260 && Y < mom[1] + (mom[3] - mom[1]) * 0.6) them(mui, X, Y);
  }
  console.log(JSON.stringify({ f, w: im.width, h: im.height, dau, mom, mui }));
}
