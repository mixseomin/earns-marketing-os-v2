// ĐỌC LỜI kênh bé (Mabel & Tup) bằng GIỌNG ĐÃ CHỐT của từng nhân vật (giay-cat/nhan-vat/<nv>/giong.json).
// Đầu vào: tệp JSON [{ tep, nv, loi, giong: {model, voice, ngonNgu, camXuc, theLoai} }] (giay-cat/doc-loi.mjs dựng và gửi lên box3).
//   NODE_OPTIONS=--conditions=react-server ../../node_modules/.bin/tsx scripts/doc-loi-be.mts <vao.json>  → in "tep\turl" mỗi dòng
import { readFileSync } from 'node:fs';
import { chayViecAm } from '../src/lib/xuong-video/viec-am';
import { dauVaoGiongTheoModel } from '../src/lib/xuong-video/giong';

const ds = JSON.parse(readFileSync(process.argv[2], 'utf8'));
const kq = await Promise.all(ds.map(async (d: any) => {
  const g = d.giong;
  const r = await chayViecAm({ kieu: 'am', job: 0, model: g.model, thuMuc: `thoai/be-${d.nv}`, input: await dauVaoGiongTheoModel(g.model, { text: d.loi, voice: g.voice, ngonNgu: g.ngonNgu, camXuc: g.camXuc, theLoai: g.theLoai }) });
  return `${d.tep}\t${r.ok ? r.url : 'LỖI ' + r.loi}`;
}));
console.log(kq.join('\n')); process.exit(0);
