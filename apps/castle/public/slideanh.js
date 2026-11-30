// XEM ẢNH KIỂU SLIDE dùng chung (anh 30/11/2026: "bấm vào từng mặt thì show thêm danh sách thư viện ảnh thật của mặt đó… trình bày kiểu slide đã có"):
// cùng dáng bảng 📷 Ảnh thật quanh đây (anhquanh.js): ảnh lớn chiếm gần hết bảng, ‹ › + số "n / N", dòng thông tin dưới ảnh, dải ảnh nhỏ (giữ chỗ cuộn,
// chỉ kéo ảnh đang xem vào tầm nhìn khi đổi ảnh), bấm ảnh lớn = toàn màn hình, ← → đổi ảnh, Esc đóng (bắt trước điều khiển game).
// moSlide({ tieuDe, ds: [{ src, nho?, chu (HTML đã thoát) }], dang? }) — anhquanh.js còn bản riêng (có chọn ảnh / lọc hướng), chưa chuyển sang đây.
// tra-repo-ok: bảng xem ảnh nhỏ của trang, theo đúng dáng anhquanh.js có sẵn.
const CSS = `
#sa { position: fixed; right: 12px; top: 12px; bottom: 64px; width: min(880px, calc(100vw - 24px)); display: none; flex-direction: column; gap: 8px; padding: 12px; z-index: 13; }
#sa .dau { display: flex; align-items: center; gap: 6px; } #sa .dau b { font-size: 15px; flex: 1; }
#sa button { font: 600 13px system-ui, sans-serif; color: var(--chu); background: rgba(255,255,255,.08); border: 1px solid var(--vien); border-radius: 8px; padding: 6px 11px; cursor: pointer; }
#sa button:disabled { opacity: .45; cursor: default; }
#sa .lon { flex: 1; min-height: 0; position: relative; background: #000; border-radius: 10px; overflow: hidden; display: grid; place-items: center; }
#sa .lon img { width: 100%; height: 100%; object-fit: contain; cursor: zoom-in; }
#sa .lon .mui { position: absolute; top: 50%; transform: translateY(-50%); font-size: 26px; padding: 10px 14px; background: rgba(0,0,0,.55); border: 0; }
#sa .lon .trai { left: 8px; } #sa .lon .phai { right: 8px; }
#sa .lon .so { position: absolute; top: 8px; left: 8px; background: rgba(0,0,0,.6); color: #fff; font: 600 12px system-ui, sans-serif; padding: 4px 8px; border-radius: 6px; }
#sa .tt-anh { font-size: 13px; line-height: 1.45; } #sa .tt-anh a { color: #ffd9a8; }
#sa .dai { display: flex; gap: 6px; overflow-x: auto; padding-bottom: 4px; flex: none; }
#sa .dai img { height: 84px; aspect-ratio: 4 / 3; object-fit: cover; border-radius: 6px; border: 3px solid transparent; cursor: pointer; flex: none; opacity: .75; }
#sa .dai img.dang { border-color: #fff; opacity: 1; }
#sa-lon { position: fixed; inset: 0; z-index: 30; background: rgba(0,0,0,.92); display: none; align-items: center; justify-content: center; cursor: zoom-out; }
#sa-lon img { max-width: 100%; max-height: 100%; object-fit: contain; }
@media (max-width: 640px) { #sa { top: 8px; right: 8px; width: calc(100vw - 16px); } #sa .dai img { height: 64px; } }`;
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
let bang = null, lon = null, tieuDe = '', ds = [], dang = 0, dangVe = -1;

function dung() {
  if (bang) return;
  const st = document.createElement('style'); st.textContent = CSS; document.head.append(st);
  bang = document.createElement('div'); bang.id = 'sa'; bang.className = 'o';
  lon = document.createElement('div'); lon.id = 'sa-lon'; lon.onclick = () => { lon.style.display = 'none'; };
  document.body.append(bang, lon);
  addEventListener('keydown', (e) => { if (bang.style.display !== 'flex' || /INPUT|TEXTAREA/.test(document.activeElement?.tagName || '')) return;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.stopImmediatePropagation(); e.preventDefault(); doi(e.key === 'ArrowLeft' ? -1 : 1); }
    else if (e.key === 'Escape') { e.stopImmediatePropagation(); if (lon.style.display === 'flex') lon.style.display = 'none'; else dongSlide(); } }, true);
}
const doi = (b) => { const m = Math.max(0, Math.min(ds.length - 1, dang + b)); if (m !== dang) { dang = m; ve(); } };
export function dongSlide() { if (!bang) return; bang.style.display = 'none'; lon.style.display = 'none'; }
function ve() {
  const a = ds[dang], cuonCu = bang.querySelector('.dai')?.scrollLeft ?? 0, doiAnh = dang !== dangVe; dangVe = dang;
  bang.innerHTML = `<div class="dau"><b>${esc(tieuDe)}</b><button class="dong">✕</button></div>` + (a
    ? `<div class="lon"><img src="${esc(a.src)}" alt="" title="Bấm để xem toàn màn hình"><span class="so">${dang + 1} / ${ds.length}</span>
        <button class="mui trai" ${dang ? '' : 'disabled'}>‹</button><button class="mui phai" ${dang < ds.length - 1 ? '' : 'disabled'}>›</button></div>
      <div class="tt-anh">${a.chu || ''}</div>
      <div class="dai">${ds.map((x, i) => `<img loading="lazy" data-i="${i}" src="${esc(x.nho || x.src)}" alt="" class="${i === dang ? 'dang' : ''}">`).join('')}</div>`
    : '<div class="mo">Không có ảnh</div>');
  bang.querySelector('.dong').onclick = dongSlide;
  if (!a) return;
  bang.querySelector('.lon img').onclick = () => { lon.innerHTML = `<img src="${esc(a.src)}" alt="">`; lon.style.display = 'flex'; };
  bang.querySelector('.trai').onclick = () => doi(-1); bang.querySelector('.phai').onclick = () => doi(1);
  bang.querySelectorAll('.dai img').forEach((im) => { im.onclick = () => { dang = +im.dataset.i; ve(); }; });
  const dai = bang.querySelector('.dai'), im = dai.querySelector('img.dang');
  dai.scrollLeft = cuonCu; if (doiAnh && im) { const tr = im.offsetLeft - dai.offsetLeft, ph = tr + im.offsetWidth;
    if (tr < dai.scrollLeft) dai.scrollLeft = tr; else if (ph > dai.scrollLeft + dai.clientWidth) dai.scrollLeft = ph - dai.clientWidth; }
}
export function moSlide({ tieuDe: t, ds: d, dang: i = 0 }) {
  dung(); tieuDe = t; ds = d || []; dang = Math.max(0, Math.min(ds.length - 1, i)); dangVe = -1; bang.style.display = 'flex'; ve();
}
