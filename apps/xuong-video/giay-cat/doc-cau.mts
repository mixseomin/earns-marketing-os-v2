// Đọc MỘT câu bằng giọng ElevenLabs đã có của nhân vật (qua cổng AI chung), ghi mp3 — dùng khi đổi tên nhân vật trong câu thoại.
//   NODE_OPTIONS=--conditions=react-server tsx giay-cat/doc-cau.mts <voice_id> "<câu>" <ra.mp3>
import { writeFileSync } from 'node:fs';
import { ttsElevenTrucTiep } from '../src/lib/xuong-video/giong';
const [voice, text, ra] = process.argv.slice(2);
const kq = await ttsElevenTrucTiep({ text: text!, voice_id: voice!, model_id: 'eleven_v3', language_code: 'en' });
if (!kq.ok) { console.error(kq.loi); process.exit(1); }
writeFileSync(ra!, Buffer.from(kq.data)); console.log(ra, kq.data.byteLength);
process.exit(0);
