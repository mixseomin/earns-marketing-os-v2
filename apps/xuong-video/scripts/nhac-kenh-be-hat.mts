// NHẠC CHỦ ĐỀ CÓ LỜI kênh bé Mabel & Tup (anh "làm thử xem" 07/12/2026): ElevenLabs Music, 60¢/phút làm tròn lên phút (~19.500₫ một bản).
// Cùng chất bản ukulele đang dùng (thuong-hieu/nhac/a-ukulele.mp3) để thay được nhau; lời ngắn, lặp tên kênh, bé hát theo được.
//   NODE_OPTIONS=--conditions=react-server ../../node_modules/.bin/tsx scripts/nhac-kenh-be-hat.mts   → in url
import { chayViecAm } from '../src/lib/xuong-video/viec-am';
const LOI = `[Verse]
Mabel and Tup, Mabel and Tup
Wake up, wake up, it's time to play
[Chorus]
Say it with me, one, two, three
Mabel and Tup and you and me`;
const prompt = `Cheerful preschool kids TV show theme song, 110 bpm, major key, ukulele, glockenspiel, hand claps, light kick drum. Sung by a bright friendly young female singer with a small group of happy children joining on the chorus, clear English diction, simple catchy melody a toddler can sing along to, clean ending on the last word. Lyrics:\n${LOI}`;
const r = await chayViecAm({ kieu: 'am', job: 0, model: 'fal-ai/elevenlabs/music', thuMuc: 'nhac/kenh-be', input: { prompt, music_length_ms: 20000, force_instrumental: false } });
console.log(r.ok ? r.url : 'LỖI ' + r.loi); process.exit(r.ok ? 0 : 1);
