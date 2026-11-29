// tra-repo-ok: dán keo nội bộ — đọc seeding.json + psql box3, dùng chung cho muc-tieu / sinh-bl / do-bl.
// SEEDING CHUẨN (anh 29/11/2026 "chuẩn hoá việc seeding này rồi áp dụng cho các nền đăng khác của mọi kênh nội dung"):
// mọi thứ riêng của một máy (chủ đề, từ khoá tìm, regex lọc, chữ cấm, vai người viết) nằm ở apps/xuong-video/seeding.json — mã không còn tên máy nào.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

export const SO_SEEDING = JSON.parse(readFileSync(new URL('../../seeding.json', import.meta.url), 'utf8'));
export const MAY_SEEDING = Object.keys(SO_SEEDING).filter((k) => !k.startsWith('_'));

const re = (s) => (s ? new RegExp(s, 'i') : null);
/** Cấu hình đã dịch regex của một máy; máy chưa có mục → thoát kèm hướng dẫn. */
export function cauHinh(may) {
  const c = SO_SEEDING[may];
  if (!c || may.startsWith('_')) { console.error(`✗ máy "${may}" chưa có mục seeding — thêm vào /Users/htuan/Me/GitHub/earns-marketing-os-v2/apps/xuong-video/seeding.json (có: ${MAY_SEEDING.join(', ')})`); process.exit(1); }
  const nhan = (c.nhan ?? []).map(([r, t]) => [re(r), t]);
  return { ...c, may, hop: re(c.hop), loc: re(c.loc), cam: re(c.cam),
    /** tiêu đề video thuộc chủ đề của máy (hop VÀ loc nếu có) */
    khop: (t = '') => (!c.hop || re(c.hop).test(t)) && (!c.loc || re(c.loc).test(t)) && !(c.bo && re(c.bo).test(t)),
    chuDe: (t = '') => nhan.find(([r]) => r.test(t))?.[1] ?? c.nhan_mac_dinh ?? null };
}

/** psql trên box3: SQL gửi base64 qua -f -, JSON qua stdin vào biến :'j'. */
export const sql = (q, j = '[]') => execFileSync('ssh', ['-o', 'BatchMode=yes', 'root@167.233.241.16',
  `cd /opt/earns-marketing-os-v2 && set -a; . ./.env.production; set +a; J=$(cat); echo ${Buffer.from(q).toString('base64')} | base64 -d | psql "$DATABASE_URL" -tA -v ON_ERROR_STOP=1 -v j="$J" -f -`],
  { input: j, encoding: 'utf8' }).trim();

/** Mọi tài khoản của nhà trên mọi nền (YouTube / Facebook / X) — không bao giờ chọn làm mục tiêu, không bình luận / trả lời bài của chính nhà. */
export const kenhNha = () => {
  const r = JSON.parse(sql(`SELECT coalesce(json_agg(DISTINCT jsonb_build_object('id', e->'br'->>'kenh_id', 'handle', lower(e->'br'->>'handle'), 'ten', lower(e->'br'->>'ten'))), '[]')
    FROM xv_may m, jsonb_array_elements(m.dang) e WHERE e->>'nen' IN ('youtube','yt_binh_luan','facebook','fb_binh_luan','x','x_binh_luan')`) || '[]');
  const s = (k) => new Set(r.map((x) => x[k]).filter(Boolean));
  return { id: s('id'), handle: s('handle'), ten: s('ten') };
};

/** Nền seeding → nền đăng bình luận trong nen-dang.json / xv_may.dang. */
export const NEN_BL = { youtube: 'yt_binh_luan', facebook: 'fb_binh_luan', x: 'x_binh_luan' };

/** handle tài khoản đăng bình luận của máy trên một nền (dòng <nen>_binh_luan trong xv_may.dang). */
export const handleMay = (may, nen = 'youtube') => sql(`SELECT lower(e->'br'->>'handle') FROM xv_may m, jsonb_array_elements(m.dang) e WHERE m.ma='${may.replace(/'/g, '')}' AND e->>'nen'='${NEN_BL[nen]}' LIMIT 1`);

/** br của tài khoản bình luận (dòng <nen>_binh_luan, thiếu thì dòng đăng bài cùng nền) — timBai đọc bằng chính tài khoản này. */
export const brNen = (may, nen) => JSON.parse(sql(`SELECT e->'br' FROM xv_may m, jsonb_array_elements(m.dang) e WHERE m.ma='${may.replace(/'/g, '')}' AND e->>'nen' IN ('${NEN_BL[nen]}','${nen}') AND e->'br'->>'profile' IS NOT NULL
  ORDER BY (e->>'nen'='${NEN_BL[nen]}') DESC LIMIT 1`) || 'null');
