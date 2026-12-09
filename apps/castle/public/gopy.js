// GÓP Ý castle = HÒM CHUẨN MOS2 (anh 17/11/2026: "gửi tasks, ảnh phản biện… phải có chỗ xem, follow, update như góp ý chuẩn ở mos2, không phải gửi lên
// xong không biết đang ở đâu"). Trước đây castle chạy một hộp tự viết chỉ gửi được; nay nút 💬 mở hòm dùng chung của mos2 (/nhung/gop-y trong khung phủ màn,
// nạp bằng script https://mos2.on.tc/api/gop-y-ngoai/nut): GỬI · CỦA TÔI (trạng thái từng thẻ, luồng trả lời, làm lại, duyệt xong) · HỎI ĐÁP.
// Thẻ 🔍 báo lệch (baolech.js), thẻ máy quét và thẻ Claude tạo theo lệnh anh cũng hiện trong "Của tôi".
// ganGopY({ nut, nguCanh: () => string, anhNgoai: () => [dataURL] }) → { mo(), dangMo }
const NUT_HOM = 'https://mos2.on.tc/api/gop-y-ngoai/nut';

// BẤM 💬 = MỞ THẲNG HÒM, KHÔNG MENU, KHÔNG ẢNH CHỤP MÀN (anh 10/12/2026: xoá hẳn lựa chọn kèm ảnh / không kèm ảnh). Ảnh thật đã chọn ở 📷 (anhNgoai) vẫn đi kèm.
export function ganGopY({ nut, nguCanh = () => '', anhNgoai = () => [] }) {
  window.__nguCanhTrang = () => nguCanh();   // hòm đọc lúc mở: vị trí thật / chế độ / mã ảnh thật đã chọn (📷)
  window.__anhNgoaiTrang = () => anhNgoai();  // ảnh thật đã chọn ở 📷 → hiện thành ảnh đính kèm trong hòm (thấy / bỏ được trước khi gửi)
  nut.removeAttribute('data-gop-y-mo');       // nút tự mở qua onclick dưới — để script hòm tự mở nữa thì bấm một lần mở hai lần
  nut.setAttribute('data-gop-y-nut', '');     // vẫn là nút hòm: script hòm tô sáng nhấp nhô (AI đang làm) + chấm đỏ (việc kẹt) — chuẩn packages/gop-y/src/nut.ts
  nut.title = 'Góp ý / báo lỗi — tab thứ hai của hòm xem trạng thái + trả lời mọi thẻ đã gửi';
  if (!document.querySelector(`script[src="${NUT_HOM}"]`)) { const s = document.createElement('script'); s.src = NUT_HOM; s.defer = true; s.onerror = () => console.error('[castle] không nạp được hòm góp ý mos2', NUT_HOM); document.head.append(s); }
  const dai = document.createElement('div'); dai.setAttribute('data-gy-dang-lam', ''); dai.style.cssText = 'position:fixed;left:12px;right:12px;bottom:12px;z-index:12;display:none;padding:7px 10px;border:1px solid var(--vien,rgba(255,255,255,.18));border-radius:8px;background:var(--o,rgba(14,20,30,.92));color:var(--chu,#eee);font:12px system-ui,sans-serif;text-align:center;pointer-events:none'; document.body.append(dai);
  const hienDai = () => { try { const f = document.querySelector('iframe[title="Góp ý / báo lỗi"]'); const d = f && f.contentDocument.querySelector('[data-gy-dang-lam]'); if (!d) return; dai.textContent = d.textContent.trim(); if (d.dataset.kySu) dai.dataset.kySu = d.dataset.kySu; dai.style.display = dai.textContent ? 'block' : 'none'; } catch {} };
  const theoDoi = new MutationObserver(hienDai);
  const timHom = new MutationObserver(() => { const f = document.querySelector('iframe[title="Góp ý / báo lỗi"]'); if (f && !f.dataset.theoDoi) { f.dataset.theoDoi = '1'; f.addEventListener('load', () => { try { theoDoi.observe(f.contentDocument.body, { childList: true, subtree: true, characterData: true }); hienDai(); } catch {} }); } if (!f) dai.style.display = 'none'; });
  timHom.observe(document.body, { childList: true });
  const mo = () => window.moGopYMos2?.();
  nut.onclick = (e) => { e.stopPropagation(); mo(); };
  const dangMo = () => !!document.querySelector('iframe[title="Góp ý / báo lỗi"]');
  return { mo, dangMo };
}

// ảnh khung hình hiện tại: gọi ve() rồi đọc canvas NGAY trong cùng nhịp (không cần preserveDrawingBuffer), thu về cạnh dài 1280 px
export function chupCanvas(src, ve) {
  ve();
  const k = Math.min(1, 1280 / src.width), c = document.createElement('canvas');
  c.width = Math.round(src.width * k); c.height = Math.round(src.height * k); c.getContext('2d').drawImage(src, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', 0.82);
}
