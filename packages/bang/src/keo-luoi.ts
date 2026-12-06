// KÉO THẢ của lưới widget dùng chung (mos2 /home Bang.tsx + worlds cây thiết kế) — DOM thuần, không React.
// Nhấn ở thanh tiêu đề .hm-od = dời ô, ở tay .hm-tay[data-h] = đổi cỡ; lúc kéo chỉ đổi biến CSS --x/--y/--w/--h của đúng ô đó,
// thả vào thanh tiêu đề ô khác = gộp thành tab (nếu bật), thả ra mới tính bố cục mới bằng luoi.ts (tha: đè / đẩy / chặn) rồi báo lên.
// Tách nguyên văn từ apps/web/src/components/home/bang.tsx (batDau) 07/12/2026 để mọi app gọi CÙNG một mã.
import { CX, CY, buocCua, gop, keo, tha, type CheDoCham, type O, type Tay } from './luoi';

export type KeoLuoi = {
  /** phần tử .hm-luoi */
  khung: HTMLElement;
  ds: O[];
  /** lưới bắt dính người dùng chọn (12 = 12×18…; 0 = thả tự do) */
  luoi: number;
  cham: CheDoCham;
  onDoi: (moi: O[]) => void;
  onBao: (chu: string) => void;
  /** cho gộp hai ô thành tab khi thả lên thanh tiêu đề ô khác (mặc định có) */
  gopTab?: boolean;
};

/** Đặt toạ độ ô lên phần tử .hm-o (biến CSS, luoi.css tự tính chỗ) */
export const datViTri = (el: HTMLElement, c: Pick<O, 'x' | 'y' | 'w' | 'h'>) => { for (const k of ['x', 'y', 'w', 'h'] as const) el.style.setProperty(`--${k}`, String(c[k])); };

/** Gọi trong pointerdown của .hm-luoi (đang ở chế độ sửa). Trả true khi đã bắt đầu một lượt kéo. */
export function batDauKeo(e: PointerEvent, { khung, ds, luoi, cham, onDoi, onBao, gopTab = true }: KeoLuoi): boolean {
  if (e.button !== 0) return false;
  const t = e.target as HTMLElement;
  if (t.closest('button, a, input, select, textarea, summary')) return false;
  const tay = t.closest<HTMLElement>('.hm-tay'), dau = t.closest('.hm-od'); if (!tay && !dau) return false;
  const el = t.closest<HTMLElement>('.hm-o'); if (!el || !khung.contains(el)) return false;
  const i = Number(el.dataset.i), goc = ds[i]; if (!goc) return false;
  if (goc.k) { onBao('Widget đang khoá. Bấm "mở" trên tiêu đề rồi mới dời được.'); return false; }
  if (window.matchMedia('(max-width: 768px)').matches) return false;
  e.preventDefault();
  const r = khung.getBoundingClientRect(), ux = r.width / CX, uy = r.height / CY, x0 = e.clientX, y0 = e.clientY;
  const h = (tay?.dataset.h ?? '') as Tay | '', buoc = buocCua(luoi);
  let moi = goc, nhan: HTMLElement | null = null;
  // ô khác đang nằm dưới con trỏ ở đúng thanh tiêu đề → thả vào đó là gộp thành tab
  const duoi = (ev: PointerEvent): HTMLElement | null => {
    if (h || !gopTab) return null;
    const d = document.elementsFromPoint(ev.clientX, ev.clientY).map((x) => (x as HTMLElement).closest?.('.hm-od')).find((x) => x && x.parentElement !== el && khung.contains(x));
    return (d?.parentElement as HTMLElement | undefined) ?? null;
  };
  el.classList.add('hm-keo');
  const di = (ev: PointerEvent) => {
    moi = keo(goc, h, (ev.clientX - x0) / ux, (ev.clientY - y0) / uy, buoc); datViTri(el, moi);
    const n = duoi(ev);
    if (n !== nhan) { nhan?.classList.remove('hm-nhan'); nhan = n; nhan?.classList.add('hm-nhan'); }
  };
  const xong = () => {
    window.removeEventListener('pointermove', di); window.removeEventListener('pointerup', xong); window.removeEventListener('pointercancel', xong);
    el.classList.remove('hm-keo'); nhan?.classList.remove('hm-nhan');
    if (nhan) { datViTri(el, goc); const g = gop(ds, i, Number(nhan.dataset.i)); if (g === ds) { onBao('Ô đó đã có widget này — một ô không giữ hai bản cùng widget (để hai bản ở hai ô riêng, mỗi ô một kỳ).'); return; } onDoi(g); onBao('Đã gộp thành tab trong một ô. Ctrl+Z để hoàn tác, nút "tách" để tách ra.'); return; }
    if (moi.x === goc.x && moi.y === goc.y && moi.w === goc.w && moi.h === goc.h) { datViTri(el, goc); return; }   // chỉ bấm, không kéo
    const kq = tha(ds, i, moi, cham);
    if ('loi' in kq) { datViTri(el, goc); onBao(kq.loi); return; }
    onDoi(kq);
  };
  window.addEventListener('pointermove', di); window.addEventListener('pointerup', xong); window.addEventListener('pointercancel', xong);
  return true;
}
