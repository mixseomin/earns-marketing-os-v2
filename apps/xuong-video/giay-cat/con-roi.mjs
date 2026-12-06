// CON RỐI GIẤY — ráp một nhân vật từ mảnh (khung.json) + đầu có mặt vẽ bằng mã (mat.mjs). Build một lần, mọi tập gọi lại:
//   const nv = await napNV('mabel');
//   veNV(ctx, nv, { x, y /* mặt đất */, cao, than: 'truoc'|'nghieng', dau: 'truoc'|'34'|'nghieng'|'sau', lat, tay: ['thuong'|'danh'|..., ...],
//                   gocTay: [độ, độ], ngoi, cui /* nghiêng người, độ */, nhun /* 0..1 */, buoc /* pha đi bộ, giây×nhịp */, s /* trạng thái mặt */, t, xoayDau })
// Tư thế thay mảnh: vay (vẫy) · chi (chỉ) · nam (nắm tay) · danh (tay đưa lên mặt — đánh răng / che miệng) · khoanh (khoanh tay, thay cả hai tay) · ngoi (ngồi).
import { loadImage } from '@napi-rs/canvas';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { veDau, neoGoc } from './mat.mjs';

const GOC = dirname(fileURLToPath(import.meta.url));

export async function napNV(ten) {
  const thu = join(GOC, 'nhan-vat', ten);
  const bo = JSON.parse(readFileSync(join(thu, 'neo.json'), 'utf8')), k = JSON.parse(readFileSync(join(thu, 'khung.json'), 'utf8'));
  const tep = new Set();
  const gom = (v) => { if (!v || typeof v !== 'object') return; if (typeof v.f === 'string') tep.add(v.f); for (const x of Object.values(v)) gom(x); };
  gom(k); if (typeof k.truoc?.minh === 'string') tep.add(k.truoc.minh); if (typeof k.nghieng?.minh === 'string') tep.add(k.nghieng.minh);
  for (const g of Object.values(bo.goc)) tep.add(g.dau);
  const anh = {};
  await Promise.all([...tep].map(async (f) => { anh[f] = await loadImage(join(thu, f)); }));
  return { ten, bo, k, anh, do: await napDo(thu, k, anh) };
}

// BỘ THỜI TRANG (Bước 4, 07/12/2026): mỗi thư mục do-<bộ>/ là một tờ 5 mảnh (thân · 2 tay · 2 chân) tách từ tờ nền xanh.
// Tự nhận mảnh: lớn nhất = thân; 4 mảnh kế xếp theo mép trên → 2 cao nhất là tay, 2 thấp là chân; trong cặp, trái tờ = bên 0.
// Co cả tờ một hệ số = trung vị (rộng thân, dài tay, dài chân) so với mảnh gốc → khớp cỡ con rối, gắn vào đúng vai / hông gốc.
async function napDo(thu, k, anh) {
  const kq = {}, kh = k.truoc, minh = anh[kh.minh];
  for (const d of readdirSync(thu).filter((x) => x.startsWith('do-'))) {
    const tj = join(thu, d, 'manh.json'); if (!existsSync(tj)) continue;
    const m = JSON.parse(readFileSync(tj, 'utf8')).manh.sort((a, b) => b.diem - a.diem);
    const than = m[0], con = m.slice(1, 5).sort((a, b) => a.khung[1] - b.khung[1]);
    if (con.length < 4) continue;
    const theoX = (a, b) => a.khung[0] - b.khung[0], tay = con.slice(0, 2).sort(theoX), chan = con.slice(2, 4).sort(theoX);
    const img = {}; for (const x of [than, ...tay, ...chan]) img[x.ten] = await loadImage(join(thu, d, x.ten));
    const tb = (ds, goc) => ds.reduce((s, x, i) => s + anh[goc[i].f].height / x.h, 0) / ds.length;
    const ty = [minh.width / than.w, tb(tay, kh.tay), tb(chan, kh.chan)].sort((a, b) => a - b)[1];
    kq[d.slice(3)] = { ty, minh: img[than.ten], tay: tay.map((x) => img[x.ten]), chan: chan.map((x) => img[x.ten]) };
  }
  return kq;
}

function dat(ctx, img, x, y, neo, xoay = 0, { toi = 0, lat = false, ty = 1 } = {}) {
  ctx.save(); ctx.translate(x, y); ctx.rotate((xoay * Math.PI) / 180); ctx.scale(lat ? -ty : ty, ty);
  ctx.shadowColor = 'rgba(40,25,10,0.28)'; ctx.shadowBlur = 5; ctx.shadowOffsetX = 2; ctx.shadowOffsetY = 3;
  if (toi) ctx.filter = `brightness(${1 - toi})`;
  ctx.drawImage(img, -neo[0] * img.width, -neo[1] * img.height);
  ctx.restore();
}

export function veNV(ctx, nv, p) {
  const { k, anh } = nv, kieu = p.than ?? 'truoc', kh = k[kieu];
  const minh = anh[kh.minh], t = p.t ?? 0;
  const bo = kieu === 'truoc' && p.do ? nv.do?.[p.do] : null;   // bộ thời trang: chỉ thân trước (nghiêng / ngồi / khoanh vẫn áo thường)
  const chanAnh = (c, i) => (bo ? bo.chan[i] : anh[c.f]), tyDo = bo ? bo.ty : 1;
  // chân bám mép dưới áo của bộ (giữ đúng khoảng chồng mép như áo gốc) — áo mới ngắn / dài hơn thì chân lên / xuống theo, không hở eo
  const chanY = (c) => (bo ? c.o[1] - minh.height + bo.minh.height * bo.ty : c.o[1]);
  const chanDai = Math.max(...kh.chan.map((c, i) => chanY(c) + (1 - c.neo[1]) * chanAnh(c, i).height * tyDo));
  const goc = p.dau ?? (kieu === 'nghieng' ? 'nghieng' : 'truoc'), neo = neoGoc(nv.bo, goc), anhDau = anh[neo.dau];
  const caoDau = kh.dau.rong * (anhDau.height / anhDau.width) * 0.95, tuNhien = chanDai - kh.dau.o[1] + caoDau;
  const co = (p.cao ?? k.cao) / tuNhien, ngoi = p.ngoi && k.thay.ngoi && kieu === 'truoc' && !bo;
  const buoc = p.buoc, vung = buoc != null ? Math.sin(buoc * Math.PI * 2) : 0;
  const nhun = (p.nhun ?? 0) * 14 + (buoc != null ? Math.abs(Math.cos(buoc * Math.PI * 2)) * 8 : 0);
  ctx.save();
  ctx.translate(p.x, p.y - nhun); ctx.scale((p.lat ? -1 : 1) * co, co); ctx.rotate(((p.cui ?? 0) * Math.PI) / 180);
  // gốc toạ độ: giữa bàn chân; ngồi thì hạ thân xuống chỗ mảnh ngồi
  const ngoiM = ngoi ? anh[k.thay.ngoi.f] : null;
  const ty = k.tyThay ?? 1;   // mảnh thay vẽ ở tờ khác → cỡ lệch tờ thân
  const haNgoi = ngoi ? chanDai - (k.thay.ngoi.o[1] + (1 - k.thay.ngoi.neo[1]) * ngoiM.height * ty) : 0;
  ctx.translate(-minh.width / 2, -chanDai + haNgoi);
  const tho = Math.sin(t * 2.4) * 0.012;   // thở: ngực phồng nhẹ
  if (kh.duoi && kieu === 'nghieng') dat(ctx, anh[kh.duoi.f], kh.duoi.o[0], kh.duoi.o[1], [0.5, 0.5]);
  const [tayXa, ...tayGan] = kieu === 'nghieng' ? kh.tay : [null];
  if (kieu === 'nghieng') {   // chân xa + tay xa (tối hơn) sau thân
    const [c0, c1] = kh.chan;
    dat(ctx, anh[c1.f], c1.o[0], c1.o[1], c1.neo, -22 * vung, { toi: 0.18 });
    dat(ctx, anh[tayXa.f], tayXa.o[0] + 14, tayXa.o[1], tayXa.neo, 20 * vung + (p.gocTay?.[0] ?? 0), { toi: 0.18 });
    dat(ctx, anh[c0.f], c0.o[0], c0.o[1], c0.neo, 22 * vung);
  } else if (ngoi) {
    dat(ctx, ngoiM, k.thay.ngoi.o[0], k.thay.ngoi.o[1], k.thay.ngoi.neo, 0, { ty });
  } else kh.chan.forEach((c, i) => dat(ctx, chanAnh(c, i), c.o[0], chanY(c), c.neo, 0, { ty: tyDo }));
  ctx.save(); ctx.translate(minh.width / 2, minh.height); ctx.scale(1 + tho, 1 - tho); ctx.translate(-minh.width / 2, -minh.height);
  if (bo) dat(ctx, bo.minh, minh.width / 2, 0, [0.5, 0], 0, { ty: bo.ty }); else dat(ctx, minh, 0, 0, [0, 0]);
  ctx.restore();
  if (kh.duoi && goc === 'sau') dat(ctx, anh[kh.duoi.f], kh.duoi.o[0], kh.duoi.o[1], [0.5, 0.5]);   // quay lưng: đuôi nằm trên lưng
  // TAY: khoanh thay cả hai; còn lại mỗi bên thường (xoay quanh vai) hoặc mảnh thay gắn vào vai bên đó
  // bộ thời trang chưa có mảnh tay thay → tư thế tay quy về tay thường xoay quanh vai (danh / vẫy / chỉ = giơ tay)
  const GIO = { danh: -118, vay: 118, chi: 80, nam: 20 };
  const tay = p.tay ?? ['thuong', 'thuong'], khoanh = tay[0] === 'khoanh' && kieu === 'truoc' && !bo;
  if (kieu === 'nghieng') {
    const c = kh.tay[0];
    dat(ctx, anh[c.f], c.o[0], c.o[1], c.neo, -20 * vung + (p.gocTay?.[1] ?? 0));
  } else if (khoanh) {
    const v = k.thay.khoanh; dat(ctx, anh[v.f], v.o[0], v.o[1], v.neo, 0, { ty });
  } else for (const ben of [0, 1]) {
    const c = kh.tay[ben], loai = tay[ben] ?? 'thuong', v = k.thay[loai], g = p.gocTay?.[ben] ?? 0;
    if (bo) { const gio = (GIO[loai] ?? 0) * (ben === 0 ? 1 : -1); dat(ctx, bo.tay[ben], c.o[0], c.o[1], c.neo, g + gio, { ty: bo.ty }); continue; }
    if (loai === 'thuong' || !v) { dat(ctx, anh[c.f], c.o[0], c.o[1], c.neo, g); continue; }
    const lat = v.ben !== ben;   // mảnh vẽ cho bên kia → lật để dùng bên này
    dat(ctx, anh[v.f], c.o[0], c.o[1], v.neo, g, { lat, ty });
  }
  // ĐẦU (+ mặt): gắn ở cổ, gật / nghiêng theo xoayDau
  veDau(ctx, anhDau, neo, p.s ?? {}, { x: kh.dau.o[0], y: kh.dau.o[1] + 6, co: kh.dau.rong / anhDau.width, xoay: p.xoayDau ?? 0, t, neoDau: [0.5, 0.95] });
  ctx.restore();
}
