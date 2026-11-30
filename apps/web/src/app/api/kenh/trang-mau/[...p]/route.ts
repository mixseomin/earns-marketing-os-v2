// TRANG DỰNG SẴN của mẫu kênh (góp ý #1997): phát trang HTML máy vật lý (apps/xuong-video/scripts/vat-ly/*.html) ngay trong ngăn Mẫu.
// Trang gốc chỉ vẽ lại bản ghi (window.CAU) do dung.mjs nạp qua Playwright; ở đây ta tự chạy mô phỏng NGAY TRONG TRÌNH DUYỆT
// (tran.mjs / mo-phong.mjs, matter-js qua esm.sh, node:fs thay bằng hàm rỗng) rồi phát lặp bằng window.__seek — 0đ, không ghi gì.
// Chỉ phát tệp trong thư mục vat-ly, đuôi nằm trong danh sách, không cho ../ — phiên mos2 bắt buộc (middleware).
import { readFile } from 'node:fs/promises';
import { join, normalize, extname } from 'node:path';

export const dynamic = 'force-dynamic';

const LOAI: Record<string, string> = { '.html': 'text/html; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.ttf': 'font/ttf', '.svg': 'image/svg+xml' };
/** trang → module mô phỏng + cách gọi (khớp lam.mjs: --luat tran → tran.html + tran(seed, DOI); còn lại vat-ly.html + moPhong(seed)) */
const MO_PHONG: Record<string, string> = {
  'tran.html': `const { tran, LUAT_TRAN } = await import('./tran.mjs'); const doi = await (await fetch('./tran-doi.json')).json(); const g = tran(SEED, doi, LUAT_TRAN);`,
  'vat-ly.html': `const { moPhong, LUAT } = await import('./mo-phong.mjs'); const g = moPhong(SEED, LUAT);`,
};

async function docGoc(tep: string): Promise<Buffer | null> {
  for (const goc of [process.cwd(), join(process.cwd(), '..'), join(process.cwd(), '../..')]) {
    try { return await readFile(join(goc, 'apps/xuong-video/scripts/vat-ly', tep)); } catch { /* thử gốc khác */ }
  }
  return null;
}

function bocTrang(html: string, tep: string, seed: number): string {
  const chay = MO_PHONG[tep];
  if (!chay) return html;
  const dau = `<script>window.process = { argv: [] };</script>
<script type="importmap">{"imports":{"matter-js":"https://esm.sh/matter-js@0.20.0","node:fs":"data:text/javascript,export const readFileSync=()=>{throw new Error('fs')};export const writeFileSync=()=>{};"}}</script>
<style>canvas{width:100vw!important;height:auto!important;max-height:100vh;object-fit:contain}#bao-mau{position:fixed;inset:0;display:flex;align-items:center;justify-content:center;color:#9aa;font:14px system-ui}</style>`;
  const cuoi = `<div id="bao-mau">đang mô phỏng hạt giống ${seed}…</div>
<script type="module">
const SEED = ${seed};
const bao = document.getElementById('bao-mau');
try {
  ${chay}
  window.CAU = g; await window.__dung(); bao.remove();
  const dai = g.DAI ?? 60; let t0 = performance.now();
  const ve = (n) => { const t = ((n - t0) / 1000) % dai; window.__seek(t); requestAnimationFrame(ve); };
  requestAnimationFrame(ve);
} catch (e) { bao.textContent = 'Không dựng được trang mẫu: ' + (e?.message ?? e); bao.style.color = '#f77'; }
</script>`;
  return html.replace('<head>', `<head>${dau}`).replace('</body>', `${cuoi}</body>`).replace(/node_modules\/flag-icons\//g, 'https://cdn.jsdelivr.net/npm/flag-icons@7.2.3/');
}

export async function GET(req: Request, { params }: { params: Promise<{ p: string[] }> }) {
  const tep = normalize((await params).p.join('/'));
  const loai = LOAI[extname(tep)];
  if (!loai || tep.startsWith('..') || tep.includes('/../') || tep.includes('node_modules')) return new Response('không phát tệp này', { status: 404 });
  const b = await docGoc(tep);
  if (!b) return new Response(`không thấy ${tep}`, { status: 404 });
  if (extname(tep) === '.html') {
    const seed = Math.max(1, Math.floor(Number(new URL(req.url).searchParams.get('seed')) || 1));
    return new Response(bocTrang(b.toString('utf8'), tep, seed), { headers: { 'content-type': loai, 'cache-control': 'no-store' } });
  }
  return new Response(new Uint8Array(b), { headers: { 'content-type': loai, 'cache-control': 'private, max-age=300' } });
}
