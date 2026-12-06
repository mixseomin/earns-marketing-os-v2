// NHẠC CHỦ ĐỀ kênh bé Mabel & Tup: sinh vài bản nhạc không lời (CassetteAI, ~2¢/phút) để chọn làm nhạc nhận diện kênh.
//   NODE_OPTIONS=--conditions=react-server ../../node_modules/.bin/tsx scripts/nhac-kenh-be.mts   → in "ten\turl"
import { chayViecAm } from '../src/lib/xuong-video/viec-am';
const CHUNG = 'cheerful preschool kids TV show theme song, instrumental, no vocals, bright and cute, 110 bpm, major key, catchy simple melody that repeats, clear ending';
const BAN = [
  ['a-ukulele', `${CHUNG}, ukulele, glockenspiel, hand claps, whistling, light kick drum`],
  ['b-xylophone', `${CHUNG}, xylophone, pizzicato strings, toy piano, bouncy bass, shaker`],
  ['c-bang', `${CHUNG}, marching band feel, kazoo, tuba bass, snare, bells, playful`],
];
const kq = await Promise.all(BAN.map(async ([ten, prompt]) => {
  const r = await chayViecAm({ kieu: 'am', job: 0, model: 'cassetteai/music-generator', thuMuc: 'nhac/kenh-be', input: { prompt, duration: 20 } });
  return `${ten}\t${r.ok ? r.url : 'LỖI ' + r.loi}`;
}));
console.log(kq.join('\n')); process.exit(0);
