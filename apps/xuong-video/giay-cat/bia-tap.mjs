// BÌA TẬP kênh Mabel & Tup: khung phim + chữ TO (Fredoka 700, viền nâu) đọc được ở cỡ điện thoại + logo góc.
//   node bia-tap.mjs <khung.png> "<dòng chữ>" <ra.jpg>
import { createCanvas, loadImage, GlobalFonts } from '@napi-rs/canvas';
import { writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const G = dirname(fileURLToPath(import.meta.url)), [khung, chu, ra] = process.argv.slice(2);
GlobalFonts.registerFromPath(join(G, 'thuong-hieu/font/fredoka-700.ttf'), 'F7');
const c = createCanvas(1280, 720), x = c.getContext('2d');
x.drawImage(await loadImage(khung), 0, 0, 1280, 720);
const g = x.createLinearGradient(0, 0, 0, 260); g.addColorStop(0, 'rgba(255,248,236,0.98)'); g.addColorStop(0.42, 'rgba(255,248,236,0.95)'); g.addColorStop(1, 'rgba(255,248,236,0)'); x.fillStyle = g; x.fillRect(0, 0, 1280, 260);
let co = 150; x.font = `${co}px F7`; while (x.measureText(chu).width > 1080) { co -= 6; x.font = `${co}px F7`; }
x.textAlign = 'center'; x.textBaseline = 'top'; x.lineJoin = 'round';
x.lineWidth = co * 0.16; x.strokeStyle = '#5a3418'; x.strokeText(chu, 640, 56); x.fillStyle = '#f2a93b'; x.fillText(chu, 640, 56);
const logo = await loadImage(join(G, 'thuong-hieu/logo.png')), w = 260, h = w * logo.height / logo.width; x.drawImage(logo, 1280 - w - 24, 720 - h - 20, w, h);
writeFileSync(ra, c.toBuffer('image/jpeg', 92)); console.log(`✓ ${ra} (chữ ${co}px)`);
