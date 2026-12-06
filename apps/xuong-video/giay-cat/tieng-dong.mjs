// TIẾNG ĐỘNG kênh bé (Mabel & Tup) — cảnh chỉ KHAI "giây nào, tiếng gì", tiếng có sẵn trong kho dùng chung cả kênh:
//   const TIENG = [[12.2, 'cuoi:mama'], [13.0, 'nem'], [14.4, 'chai', 18.1] /* có giây kết = lặp tới đó */];
//   await dungKho(TIENG)                       → sinh tiếng còn thiếu (lần đầu), tập sau dùng lại 0đ
//   tronLop({ loi: [{tep, a}], tieng: TIENG, giay, ra })   → một rãnh wav: lời + tiếng động, mỗi tiếng đúng mức của nó
//   soatCam(CAM, LOI, TIENG)                   → kêu to chỗ nhân vật CƯỜI (cuoiLon) mà không nói, không có tiếng cười = đoạn câm
// Hai loại tiếng:
//   'cuoi:<nv>'  tiếng cười bằng GIỌNG ĐÃ CHỐT của nhân vật (nhan-vat/<nv>/cuoi-1..N.mp3, xoay vòng để không lặp y một tiếng)
//   '<key>'      tiếng hành động trong KHO (thuong-hieu/tieng/<key>.mp3), mô tả ở bảng KHO dưới — thêm hành động mới = thêm một dòng
import { existsSync, readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chayBe, taiVe } from './be.mjs';

const GOC = dirname(fileURLToPath(import.meta.url));
// db = mức so với lời thoại (lời đọc ~ 0 dB): tiếng ngắn -6..-10, tiếng lặp (chải) -14 để không đè câu nói
export const KHO = {
  cam:      { sfx: 'cartoon soft pop, small toy picked up and grabbed, cute kids show foley', giay: 0.6, db: -8 },
  nem:      { sfx: 'cartoon quick whoosh, small object tossed through the air, playful kids cartoon', giay: 0.7, db: -8 },
  roi:      { sfx: 'cartoon object falls and bonks on the floor with a little boing, kids cartoon', giay: 1.0, db: -6 },
  bat:      { sfx: 'cartoon catch, soft plastic thwip into hand, kids cartoon foley', giay: 0.5, db: -8 },
  chai:     { sfx: 'toothbrush scrubbing teeth, brisk brushing sound, close up foley, no voice', giay: 2.0, db: -14 },
  chai_toc: { sfx: 'hairbrush brushing through fur, scratchy brushing foley, no voice', giay: 2.0, db: -14 },
  phun:     { sfx: 'cartoon kid spits water out, funny pfft spit, no words', giay: 0.8, db: -6 },
  toe:      { sfx: 'small cartoon water splat on glass, wet splash', giay: 0.7, db: -6 },
  ting:     { sfx: 'cartoon sparkle shine ding, clean teeth twinkle, magical chime', giay: 1.0, db: -10 },
  buoc:     { sfx: 'cartoon tiny bouncy footsteps, kids cartoon', giay: 1.0, db: -12 },
};
// tiếng cười: câu đọc bằng giọng nhân vật (minimax / ElevenLabs v3 đều hiểu thẻ cười), 2 biến thể mỗi người
const CUOI = {
  mabel: ['(laughs) Hee hee hee!', '(giggles) Hehe!'],
  tup:   ['(laughs) Hahaha!', '(giggles) Hihihi!'],
  mama:  ['(laughs) Haha!', '(chuckles) Hehe.'],
  papa:  ['(laughs) Ho ho ho!', '(chuckles) Ha ha!'],
};
const DB_CUOI = -3;

const tepKho = (k) => join(GOC, 'thuong-hieu/tieng', `${k}.mp3`);
const tepCuoi = (nv, i) => join(GOC, 'nhan-vat', nv, `cuoi-${i + 1}.mp3`);
const giongNV = (nv) => JSON.parse(readFileSync(join(GOC, 'nhan-vat', nv, 'giong.json'), 'utf8'));
const theCuoi = (giong, s) => (giong.model.startsWith('elevenlabs') ? s.replace(/^\((\w+)\)/, '[$1]') : s);

/** Sinh mọi tiếng TIENG cần mà kho chưa có (cuoi:<nv> → đủ biến thể của người đó). Trả số tiếng vừa sinh. */
export async function dungKho(tieng) {
  const vao = [];
  for (const [, key] of tieng) {
    if (key.startsWith('cuoi:')) {
      const nv = key.slice(5), g = giongNV(nv);
      CUOI[nv].forEach((s, i) => { const tep = `cuoi-${nv}-${i}`; if (!existsSync(tepCuoi(nv, i)) && !vao.some((v) => v.tep === tep)) vao.push({ tep, nv, loi: theCuoi(g, s), giong: g }); });
    } else {
      const k = KHO[key]; if (!k) throw new Error(`Tiếng "${key}" chưa có trong KHO (tieng-dong.mjs) — thêm một dòng mô tả`);
      if (!existsSync(tepKho(key)) && !vao.some((v) => v.tep === key)) vao.push({ tep: key, sfx: k.sfx, giay: k.giay });
    }
  }
  if (!vao.length) return 0;
  const url = chayBe(vao);
  await Promise.all(vao.map((v) => taiVe(url[v.tep], v.sfx ? tepKho(v.tep) : tepCuoi(v.nv, Number(v.tep.split('-').pop())))));
  return vao.length;
}

/** Lịch tiếng: [{tep, a, b?, db}] — cười xoay vòng biến thể theo thứ tự xuất hiện của từng người. */
export function lichTieng(tieng) {
  const dem = {};
  return tieng.map(([a, key, b]) => {
    if (key.startsWith('cuoi:')) { const nv = key.slice(5), i = (dem[nv] = (dem[nv] ?? -1) + 1) % CUOI[nv].length; return { tep: tepCuoi(nv, i), a, db: DB_CUOI }; }
    return { tep: tepKho(key), a, b, db: KHO[key].db };
  });
}

/** Trộn lời + tiếng động thành một rãnh mono 48 kHz. loi: [{tep (đường dẫn mp3), a}]. */
export function tronLop({ loi, tieng = [], giay, ra }) {
  const ds = [...loi.map((l) => ({ tep: l.tep, a: l.a, db: 0 })), ...lichTieng(tieng)];
  const vao = ds.flatMap((d) => (d.b ? ['-stream_loop', '-1', '-i', d.tep] : ['-i', d.tep]));
  const ms = (s) => Math.round(s * 1000);
  const loc = ds.map((d, i) => `[${i}]${d.b ? `atrim=0:${(d.b - d.a).toFixed(3)},afade=t=out:st=${Math.max(0, d.b - d.a - 0.25).toFixed(3)}:d=0.25,` : ''}volume=${d.db}dB,adelay=${ms(d.a)}|${ms(d.a)}[a${i}]`).join(';')
    + ';' + ds.map((_, i) => `[a${i}]`).join('') + `amix=inputs=${ds.length}:normalize=0,apad=whole_dur=${giay},atrim=0:${giay}[o]`;
  execFileSync('ffmpeg', ['-v', 'error', '-y', ...vao, '-filter_complex', loc, '-map', '[o]', '-ac', '1', '-ar', '48000', ra]);
}

/** Đoạn câm: nhân vật chuyển sang cuoiLon mà trong 1,2 giây sau không nói và không có cuoi:<nv> → trả danh sách cảnh báo. */
export function soatCam(CAM, LOI, tieng) {
  const loi = [];
  for (const [nv, ds] of Object.entries(CAM)) for (const [t, cx] of ds) {
    if (cx !== 'cuoiLon') continue;
    const noi = LOI.some((l) => l.nv === nv && l.a < t + 1.2 && l.b > t);
    const cuoi = tieng.some(([a, k]) => k === `cuoi:${nv}` && Math.abs(a - t) <= 1.2);
    if (!noi && !cuoi) loi.push(`${nv} cười lớn ở ${t}s mà câm — thêm [${t}, 'cuoi:${nv}'] vào TIENG`);
  }
  return loi;
}
