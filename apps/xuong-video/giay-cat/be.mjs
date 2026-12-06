// Gọi máy sinh tiếng trên box3 (scripts/doc-loi-be.mts) — MỘT cửa cho lời thoại (doc-loi.mjs) và tiếng động / tiếng cười (tieng-dong.mjs).
//   const url = chayBe([{ tep, nv, loi, giong } | { tep, sfx, giay }])  → { tep: url }; mục lỗi → ném lỗi kêu to
import { writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const GOC = dirname(fileURLToPath(import.meta.url)), BOX = 'root@167.233.241.16';
export function chayBe(vao) {
  const tam = `/tmp/doc-loi-${Date.now()}`, tep = `${tam}.json`;
  writeFileSync(tep, JSON.stringify(vao));
  execFileSync('ssh', [BOX, `mkdir -p ${tam}`]);
  execFileSync('scp', ['-q', tep, join(GOC, '..', 'scripts/doc-loi-be.mts'), `${BOX}:${tam}/`]);
  const ra = execFileSync('ssh', [BOX, `cd /opt/earns-marketing-os-v2/apps/xuong-video && cp ${tam}/doc-loi-be.mts scripts/_doc-loi-tam.mts && set -a && . ../../.env.production && set +a && NODE_OPTIONS=--conditions=react-server ../../node_modules/.bin/tsx scripts/_doc-loi-tam.mts ${tam}/${tep.split('/').pop()}; rm -f scripts/_doc-loi-tam.mts; rm -rf ${tam}`], { encoding: 'utf8', maxBuffer: 1 << 24 });
  const url = Object.fromEntries(ra.trim().split('\n').filter((d) => d.includes('\t')).map((d) => d.split('\t')));
  const hong = vao.filter((v) => !url[v.tep]?.startsWith('http'));
  if (hong.length) throw new Error('Sinh tiếng lỗi: ' + hong.map((v) => `${v.tep} ${url[v.tep] ?? '(không trả)'}`).join(' · '));
  return url;
}
export const taiVe = async (url, ra) => writeFileSync(ra, Buffer.from(await (await fetch(url)).arrayBuffer()));
