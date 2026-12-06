// KÊNH YOUTUBE "MOMO & PIP" — hoạt hình 2D dạy tiếng Anh tình huống gia đình cho bé 3–10 tuổi (kế hoạch: docs/kenh-tieng-anh-be.md).
// Dựng phim + 4 nhân vật + 5 bối cảnh + tập 1 "Brush Your Teeth" (kịch bản 1 phút). Chạy lại an toàn: phim / anchor / tập tìm theo tên.
// Mặc định 0đ (chỉ ghi DB). --anh: sinh ảnh gốc cho anchor chưa có ảnh (Nano Banana ~$0.034/ảnh) — TỐN TIỀN.
//   cd apps/xuong-video && set -a && . ../../.env.production && set +a && \
//     DUYET_SINH_1_LAN=1 NODE_OPTIONS=--conditions=react-server ../../node_modules/.bin/tsx scripts/dung-kenh-be.mts [--anh]
import { getDb } from '@mos2/db';
import { sql } from 'drizzle-orm';
import type { Row } from '../src/lib/xuong-video/doc-db';
import { sinhAnhGoc } from '../src/lib/xuong-video/sinh-anh';
import type { KinhThanh } from '../src/lib/xuong-video/kieu';

const TEN_PHIM = 'Momo & Pip — English at Home';
const KT: KinhThanh = {
  phong_cach: 'Soft flat 2D children\'s cartoon, thick rounded outlines, warm pastel colours, simple shapes, gentle cel shading, cosy storybook home. Anthropomorphic red panda family.',
  chat_lieu: 've_2d',
  ti_le: '16:9',
  ngon_ngu: 'en',
  logline: 'A red panda family turns everyday home moments into short, repeatable English lessons for kids aged 3 to 10.',
  chu_de: 'Small daily routines are easier and more fun when we do them together.',
};

const NHAN_VAT = [
  { loai: 'nhan_vat', ten: 'Momo', giong: 'girl, 6 years old, clear, slow, curious',
    mo_ta: 'Momo, a 6-year-old anthropomorphic red panda girl. Bright orange fur, cream-white face markings, big round dark eyes, ringed orange-and-brown striped tail. Wears a mustard-yellow scarf and a light blue t-shirt. Curious, always asks "Why?". About 60% of Mama\'s height.' },
  { loai: 'nhan_vat', ten: 'Pip', giong: 'boy, 3 years old, cheerful, short phrases',
    mo_ta: 'Pip, a 3-year-old anthropomorphic red panda boy. Pale orange fur, cream-white face markings, round chubby cheeks, short ringed tail. Wears green dungarees and always hugs a small blue plush whale. Copies his big sister, speaks in 2–3 word phrases. About 40% of Mama\'s height.' },
  { loai: 'nhan_vat', ten: 'Mama', giong: 'woman, warm, gentle',
    mo_ta: 'Mama, an adult anthropomorphic red panda mother. Deep orange fur, cream-white face markings, gentle eyes, long ringed tail. Wears a leaf-green apron over a cream dress. Calm, teaches by asking questions.' },
  { loai: 'nhan_vat', ten: 'Papa', giong: 'man, warm, playful, low',
    mo_ta: 'Papa, an adult anthropomorphic red panda father, slightly taller than Mama. Rusty orange fur, cream-white face markings, round black glasses, long ringed tail. Wears a red-and-cream striped knitted sweater. Playful, pretends to get things wrong so the kids correct him.' },
  { loai: 'boi_canh', ten: 'Bathroom', giong: '',
    mo_ta: 'Small cosy family bathroom: pastel mint tiles, round mirror above a low white sink, a wooden step stool for kids, four toothbrushes of different colours in a cup, a yellow towel on a hook, soft morning light from a small window.' },
  { loai: 'boi_canh', ten: 'Kitchen', giong: '',
    mo_ta: 'Warm wooden family kitchen: round wooden table with four chairs (two with booster cushions), cream cupboards, a green kettle, a window with plants, morning sunlight.' },
  { loai: 'boi_canh', ten: 'Kids Bedroom', giong: '',
    mo_ta: 'Shared kids bedroom: two small beds with orange and blue blankets, a toy box, a bookshelf with picture books, star night-light, round rug, window with curtains.' },
  { loai: 'boi_canh', ten: 'Living Room', giong: '',
    mo_ta: 'Cosy living room: soft green sofa, round rug, low coffee table, basket of toys, big window, framed family drawings on the wall.' },
  { loai: 'boi_canh', ten: 'Backyard', giong: '',
    mo_ta: 'Small grassy backyard behind a wooden house: a tree with a rope swing, a vegetable patch, a low wooden fence, blue sky with soft clouds.' },
] as const;

const TAP1 = { ten: 'Brush Your Teeth', kich_ban: `EPISODE 1 — BRUSH YOUR TEETH (1 minute pilot). Language: simple English, max 6 words per line, key phrases repeated.
KEY PHRASES: "Time to brush!" · "Up and down." · "Spit it out." · "All clean!"

SCENE 1 — Bathroom, morning.
Mama stands at the bathroom door. Pip runs past hugging his plush whale.
MAMA: Pip! Time to brush!
PIP: No brush! (hides behind the towel)

SCENE 2 — Bathroom.
Papa walks in, picks up a hairbrush and pretends to brush his teeth with it.
PAPA: Time to brush! Like this?
MOMO (laughing, on the step stool): No, Papa! That's a hairbrush!
PIP peeks out from behind the towel and giggles.

SCENE 3 — Bathroom.
Momo hands Pip his small blue toothbrush. They stand on the step stool side by side in front of the mirror.
MOMO: Up and down. Up and down.
PIP: Up… and down!
PAPA (brushing with a real toothbrush now): Up and down!

SCENE 4 — Bathroom.
Momo leans over the sink.
MOMO: Spit it out.
PIP (big spit, splash on Papa's glasses): Spit it out!
PAPA wipes his glasses, everyone laughs.

SCENE 5 — Bathroom.
Pip shows a huge smile to the mirror.
PIP: All clean!
MAMA: All clean! Good job!

REVIEW — plain pastel background, each key phrase appears big on screen, the speaking character says it, 2-second pause for kids to repeat:
"Time to brush!" · "Up and down." · "Spit it out." · "All clean!"
PIP: Bye-bye, see you!` };

const db = getDb()!;
const q = async (s: ReturnType<typeof sql>) => (await db.execute(s)) as unknown as Row[];

let phimId = Number((await q(sql`SELECT id FROM xv_phim WHERE ten = ${TEN_PHIM} LIMIT 1`))[0]?.id ?? 0);
if (!phimId) phimId = Number((await q(sql`INSERT INTO xv_phim (project, ten, loai, kinh_thanh) VALUES ('studio', ${TEN_PHIM}, 'phim', ${JSON.stringify(KT)}::jsonb) RETURNING id`))[0]!.id);
else await q(sql`UPDATE xv_phim SET kinh_thanh = kinh_thanh || ${JSON.stringify(KT)}::jsonb WHERE id = ${phimId}`);
console.log('phim', phimId);

const ids: Record<string, { id: number; anh: number }> = {};
for (const n of NHAN_VAT) {
  let v = (await q(sql`SELECT id, anh_ref FROM xv_nhan_vat WHERE phim_id = ${phimId} AND loai = ${n.loai} AND ten = ${n.ten} LIMIT 1`))[0];
  if (!v) v = (await q(sql`INSERT INTO xv_nhan_vat (phim_id, loai, ten, mo_ta, giong) VALUES (${phimId}, ${n.loai}, ${n.ten}, ${n.mo_ta}, ${n.giong}) RETURNING id, anh_ref`))[0]!;
  else await q(sql`UPDATE xv_nhan_vat SET mo_ta = ${n.mo_ta}, giong = ${n.giong}, updated_at = now() WHERE id = ${v.id}`);
  ids[n.ten] = { id: Number(v.id), anh: ((v.anh_ref as string[]) ?? []).length };
  console.log(n.loai, n.ten, ids[n.ten]);
}

let tap = (await q(sql`SELECT id FROM xv_tap WHERE phim_id = ${phimId} AND so = 1 LIMIT 1`))[0];
if (!tap) tap = (await q(sql`INSERT INTO xv_tap (phim_id, so, ten, kich_ban) VALUES (${phimId}, 1, ${TAP1.ten}, ${TAP1.kich_ban}) RETURNING id`))[0]!;
else await q(sql`UPDATE xv_tap SET ten = ${TAP1.ten}, kich_ban = ${TAP1.kich_ban} WHERE id = ${tap.id}`);
console.log('tap', tap.id);

if (process.argv.includes('--anh')) {
  for (const [ten, v] of Object.entries(ids)) {
    if (v.anh) { console.log('đã có ảnh, bỏ qua', ten); continue; }
    const kq = await sinhAnhGoc(db, v.id, 1);
    console.log('ảnh gốc', ten, kq.ok ? `job ${kq.data}` : `LỖI ${kq.loi}`);
  }
}
process.exit(0);
