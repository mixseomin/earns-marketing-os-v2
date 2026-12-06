// Đọc lại lời một tập bằng giọng đã chốt của nhân vật (nhan-vat/<nv>/giong.json), rồi chạy Rhubarb khẩu hình.
//   node doc-loi.mjs tai/mabel/tap1   (thư mục có loi.json: [{so, nv, loi}])
// Sinh tiếng chạy trên box3 qua be.mjs › chayBe; tải mp3 về <thư mục>/NN.mp3 → NN.wav → NN.json (Rhubarb).
import { readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chayBe } from './be.mjs';

const GOC = dirname(fileURLToPath(import.meta.url)), THU = join(GOC, process.argv[2]);
const RHUBARB = '/Users/htuan/cong-cu/Rhubarb-Lip-Sync-1.14.0-macOS/rhubarb';
const loi = JSON.parse(readFileSync(join(THU, 'loi.json'), 'utf8'));
const vao = loi.map((l) => ({ tep: String(l.so).padStart(2, '0'), nv: l.nv, loi: l.loi, giong: JSON.parse(readFileSync(join(GOC, 'nhan-vat', l.nv, 'giong.json'), 'utf8')) }));
const url = chayBe(vao);
await Promise.all(vao.map(async (v) => {
  const p = join(THU, v.tep);
  writeFileSync(`${p}.mp3`, Buffer.from(await (await fetch(url[v.tep])).arrayBuffer()));
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', `${p}.mp3`, '-ac', '1', '-ar', '44100', `${p}.wav`]);
  writeFileSync(`${p}.txt`, v.loi.replace(/…/g, '...'));
  execFileSync(RHUBARB, ['-q', '-f', 'json', '--extendedShapes', 'GHX', '-d', `${p}.txt`, `${p}.wav`, '-o', `${p}.json`]);
}));
writeFileSync(join(THU, 'loi.json'), JSON.stringify(loi.map((l) => ({ ...l, giong: vao.find((v) => v.nv === l.nv).giong.ten, url: url[String(l.so).padStart(2, '0')] })), null, 1));
console.log(vao.map((v) => `${v.tep} ${v.nv} ${JSON.parse(readFileSync(join(THU, `${v.tep}.json`), 'utf8')).metadata.duration.toFixed(2)}s`).join('\n'));
