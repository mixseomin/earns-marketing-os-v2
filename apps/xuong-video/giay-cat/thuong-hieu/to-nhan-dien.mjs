// Xuất tờ nhận diện kênh (logo + font + màu) và logo PNG nền trong: node thuong-hieu/to-nhan-dien.mjs
import { createCanvas } from '@napi-rs/canvas';
import { writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { MAU, FONT, chu, veLogo, font } from './thuong-hieu.mjs';
const GOC = dirname(fileURLToPath(import.meta.url));
const lg = createCanvas(1600, 400); veLogo(lg.getContext('2d'), 800, 200, 210); writeFileSync(join(GOC, 'logo.png'), lg.toBuffer('image/png'));
const c = createCanvas(1600, 1000), x = c.getContext('2d');
x.fillStyle = MAU.kem; x.fillRect(0, 0, 1600, 1000);
veLogo(x, 800, 170, 150);
x.fillStyle = MAU.nau; x.textAlign = 'left'; x.textBaseline = 'alphabetic';
x.font = font(30, 600); x.fillText(`Font: ${FONT} — SIL Open Font License`, 100, 360);
[[700, 64, 'Brush Your Teeth!  Up and down.'], [600, 48, 'Spit it out. All clean! Good job!'], [500, 36, 'ABCDEFGHIJKLMNOPQRSTUVWXYZ  abcdefghijklmnopqrstuvwxyz  0123456789']].forEach(([d, co, s], i) => { x.font = font(co, d); x.fillText(s, 100, 440 + i * 80); });
chu(x, 'Your turn!', 1300, 520, 60, { mau: '#ffd75e' });
Object.entries(MAU).forEach(([ten, m], i) => { const X = 100 + i * 235; x.fillStyle = m; x.beginPath(); x.roundRect(X, 720, 200, 150, 24); x.fill(); x.strokeStyle = MAU.nau; x.lineWidth = 3; x.stroke(); x.fillStyle = MAU.nau; x.font = font(26, 600); x.fillText(ten, X + 8, 905); x.font = font(22, 500); x.fillText(m, X + 8, 935); });
writeFileSync(join(GOC, 'to-nhan-dien.png'), c.toBuffer('image/png')); console.log('ok');
