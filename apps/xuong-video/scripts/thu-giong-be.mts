// THỬ GIỌNG kênh bé tiếng Anh (Mabel & Tup): mỗi ứng viên giọng Anh BẢN XỨ đọc một câu thật của vai, in URL để nghe so.
// Lý do có tệp này (07/12/2026): tập 1 lấy giọng từ tập studio 8890 — cả 4 giọng là giọng nam NGƯỜI VIỆT (giong.ts › GIONG_ELEVEN_THU_VIEN),
// đọc tiếng Anh nghe ra giọng Việt. Kênh dạy tiếng Anh cho bé thì giọng phải là người bản xứ.
//   cd apps/xuong-video && NODE_OPTIONS=--conditions=react-server ../../node_modules/.bin/tsx scripts/thu-giong-be.mts
import { chayViecAm } from '../src/lib/xuong-video/viec-am';
import { dauVaoGiongTheoModel } from '../src/lib/xuong-video/giong';

const MM = 'fal-ai/minimax/speech-2.8-hd', EL = 'elevenlabs:eleven_v3';
const THU: { vai: string; loi: string; giong: [string, string][] }[] = [
  { vai: 'mabel', loi: "No, Papa! That's a hairbrush! Up and down.", giong: [[MM, 'English_PlayfulGirl'], [MM, 'English_LovelyGirl'], [MM, 'English_WhimsicalGirl'], [MM, 'English_radiant_girl']] },
  { vai: 'tup', loi: 'No brush! Up... and down! All clean!', giong: [[MM, 'English_Strong-WilledBoy'], [MM, 'English_Kind-heartedGirl'], [MM, 'English_PlayfulGirl']] },
  { vai: 'mama', loi: 'Tup! Time to brush! All clean! Good job!', giong: [[MM, 'English_Upbeat_Woman'], [MM, 'English_CalmWoman'], [EL, 'EXAVITQu4vr4xnSDxMaL']] },
  { vai: 'papa', loi: 'Time to brush! Like this? Up and down!', giong: [[MM, 'English_FriendlyPerson'], [MM, 'English_Gentle-voiced_man'], [EL, 'JBFqnCBsd6RMkjVDRZzb']] },
];
const kq = await Promise.all(THU.flatMap((t) => t.giong.map(async ([model, voice]) => {
  const r = await chayViecAm({ kieu: 'am', job: 0, model, thuMuc: `thoai/thu-be-${t.vai}`, input: await dauVaoGiongTheoModel(model, { text: t.loi, voice, ngonNgu: 'en', camXuc: 3, theLoai: 'hoat_hinh' }) });
  return `${t.vai}\t${voice}\t${r.ok ? r.url : 'LỖI ' + r.loi}`;
})));
console.log(kq.join('\n')); process.exit(0);
