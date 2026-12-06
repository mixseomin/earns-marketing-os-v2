// SINH TIẾNG kênh bé (Mabel & Tup) trên box3 (khoá AI ở đó). Đầu vào: tệp JSON, mỗi mục một trong hai dạng:
//   { tep, nv, loi, giong: {model, voice, ngonNgu, camXuc, theLoai} }   → câu nói / tiếng cười bằng GIỌNG ĐÃ CHỐT của nhân vật (nhan-vat/<nv>/giong.json)
//   { tep, sfx: '<mô tả tiếng Anh>', giay }                              → tiếng hành động (ElevenLabs SFX v2, ~0,2¢/giây)
// giay-cat/be.mjs › chayBe dựng tệp, gửi lên, chạy, trả { tep: url }.
//   NODE_OPTIONS=--conditions=react-server ../../node_modules/.bin/tsx scripts/doc-loi-be.mts <vao.json>  → in "tep\turl" mỗi dòng
import { readFileSync } from 'node:fs';
import { chayViecAm } from '../src/lib/xuong-video/viec-am';
import { dauVaoGiongTheoModel } from '../src/lib/xuong-video/giong';

const SFX = 'fal-ai/elevenlabs/sound-effects/v2';
const ds = JSON.parse(readFileSync(process.argv[2], 'utf8'));
const kq = await Promise.all(ds.map(async (d: any) => {
  const r = d.sfx
    ? await chayViecAm({ kieu: 'am', job: 0, model: SFX, thuMuc: 'thoai/be-tieng', input: { text: d.sfx, duration_seconds: d.giay, prompt_influence: 0.7 } })
    : await chayViecAm({ kieu: 'am', job: 0, model: d.giong.model, thuMuc: `thoai/be-${d.nv}`, input: await dauVaoGiongTheoModel(d.giong.model, { text: d.loi, voice: d.giong.voice, ngonNgu: d.giong.ngonNgu, camXuc: d.giong.camXuc, theLoai: d.giong.theLoai }) });
  return `${d.tep}\t${r.ok ? r.url : 'LỖI ' + r.loi}`;
}));
console.log(kq.join('\n')); process.exit(0);
