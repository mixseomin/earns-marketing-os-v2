'use client';

// AnchoredPopover — nội dung neo ngay dưới một nút, đặt bằng toạ độ viewport (getBoundingClientRect)
// + position:fixed, và LUÔN portal ra <body>.
//
// Vì sao BẮT BUỘC portal: position:fixed neo theo ancestor gần nhất có `transform` hoặc `filter`
// (không phải viewport). Panel Drawer khi có drawer khác chồng lên sẽ mang `transform` (cascade) +
// `filter: brightness` → mọi popover fixed dựng BÊN TRONG panel bị neo theo panel, lệch chỗ + kẹt
// z-index. Portal ra <body> đưa popover về đúng viewport. Đây là chỗ 7 popover tự chế cùng lặp một
// khuôn (rect + fixed + backdrop + reposition); 3 cái quên portal nên vỡ trong Drawer/modal. Primitive
// này là NGUỒN chuẩn — popover mới dùng nó, không tự dựng fixed nữa. Xem drawer portal cùng gốc.
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import { createPortal } from 'react-dom';

export interface AnchoredPopoverProps {
  anchorRef: RefObject<HTMLElement | null>;
  open: boolean;
  onClose: () => void;
  children: ReactNode;
  /** Căn mép TRÁI (mặc định) hay mép PHẢI của nút neo. */
  align?: 'left' | 'right';
  /** Khoảng cách px dưới nút neo (mặc định 4). */
  gap?: number;
  /** z của backdrop; panel = z+1 (mặc định 1100). */
  zIndex?: number;
  /** Lớp phủ bắt click-ngoài để đóng (mặc định true). false = hover-card: KHÔNG chặn click, để click
   *  xuyên xuống hàng/thẻ bên dưới; caller tự đóng (vd onMouseLeave). */
  backdrop?: boolean;
  /**
   * Chế độ HOVER-CARD: tự đóng khi con trỏ rời khỏi CẢ nút neo LẪN panel (theo dõi mousemove ở document
   * + đóng khi cuộn). Vì sao cần: hover-card tự chế đóng bằng onMouseLeave + timer rất dễ KẸT-MỞ — chỉ
   * cần một mouseleave bị nuốt (portal re-render / con trỏ lướt nhanh / hàng đổi filter giữa chừng) là
   * popover nằm lì che mất ô/hàng bên dưới → chỗ đó không hover/không click được. mousemove ở document
   * bắn liên tục nên KHÔNG THỂ kẹt. Dùng kèm backdrop=false; caller chỉ cần onMouseEnter=mở, khỏi timer.
   */
  closeOnPointerOutside?: boolean;
}

/** XẾP DỌC lớp nổi neo vào nút (thuần — tự kiểm anchored-popover.test.mts): cao = chiều cao THẬT của panel, a = rect nút, H = cao khung nhìn.
 *  {} = mở xuống (mặc định) · { top } = lật lên, đáy sát nút · { maxHeight } = cả hai phía thiếu, xuống dưới cuộn · { top: 8, maxHeight } = phía trên rộng hơn, cuộn.
 *  Không bao giờ trả vị trí đè lên nút. */
export function xepDocNoi(cao: number, a: { top: number; bottom: number }, gap: number, H: number): { top?: number; maxHeight?: number } {
  const M = 8, duoi = H - M - (a.bottom + gap), tren = a.top - gap - M;
  return cao <= duoi ? {} : cao <= tren ? { top: a.top - gap - cao } : duoi >= tren ? { maxHeight: duoi } : { top: M, maxHeight: tren };
}

/** KẸP NGANG lớp nổi trong màn — MỘT NHỊP, không lặp (thuần — tự kiểm anchored-popover.test.mts). r = rect panel vừa vẽ, W = rộng khung nhìn.
 *  Tràn phải → neo mép PHẢI cách lề 8 (right: 8); tràn trái → left: 8; kèm maxWidth = W − 16 nên vẽ lại là nằm gọn, lần đo sau trả null.
 *  Gốc #1796 (React #185 "Maximum update depth"): bản cũ dời left = W − 8 − r.width, nhưng panel không đặt bề rộng co theo chỗ trống
 *  (rộng = min(nội dung, W − left)) → dời trái là panel nở thêm đúng chừng đó, lại tràn, lại dời 8px — hơn 50 nhịp setPos liền nhau thì React giết trang. */
export function kepNgang(r: { left: number; right: number }, W: number): { left?: number; right?: number; maxWidth: number } | null {
  const M = 8, maxWidth = Math.max(0, W - 2 * M);
  if (r.right > W - M + 0.5) return { left: undefined, right: M, maxWidth };
  if (r.left < M - 0.5) return { left: M, right: undefined, maxWidth };
  return null;
}

export function AnchoredPopover({ anchorRef, open, onClose, children, align = 'left', gap = 4, zIndex = 1100, backdrop = true, closeOnPointerOutside = false }: AnchoredPopoverProps) {
  const [pos, setPos] = useState<{ top: number; left?: number; right?: number; maxHeight?: number; maxWidth?: number; lat?: boolean } | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);
  // Chỉ portal sau mount (SSR không có document; popover luôn mở do tương tác client).
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  // Hover-card guard: đóng khi con trỏ ra ngoài (nút neo ∪ panel) hoặc khi cuộn. Chống kẹt-mở tận gốc.
  useEffect(() => {
    if (!open || !closeOnPointerOutside) return;
    const M = 14; // dung sai: phủ khoảng hở gap giữa nút↔panel + rìa, để lướt qua khe không bị đóng nhầm
    const near = (r: DOMRect | undefined, x: number, y: number) =>
      !!r && x >= r.left - M && x <= r.right + M && y >= r.top - M && y <= r.bottom + M;
    const onMove = (e: MouseEvent) => {
      const a = anchorRef.current?.getBoundingClientRect();
      const p = panelRef.current?.getBoundingClientRect();
      if (!near(a, e.clientX, e.clientY) && !near(p, e.clientX, e.clientY)) onClose();
    };
    const onScroll = () => onClose();
    document.addEventListener('mousemove', onMove);
    window.addEventListener('scroll', onScroll, true);
    return () => { document.removeEventListener('mousemove', onMove); window.removeEventListener('scroll', onScroll, true); };
  }, [open, closeOnPointerOutside, anchorRef, onClose]);

  // useLayoutEffect (KHÔNG useEffect): đo rect + setPos phải commit TRƯỚC khi trình duyệt vẽ, nếu không
  // popover mở trễ 1 frame (render null vì chưa có pos → vẽ trắng → effect passive chạy sau paint → mới hiện).
  // 4 popover cũ tính vị trí ngay trong onClick nên hiện tức thì; giữ nguyên độ mượt đó. Chuẩn nhà: Popover
  // (backlinks-page), orders-blotter đều useLayoutEffect cho đo-rồi-đặt.
  useLayoutEffect(() => {
    if (!open) { setPos(null); return; }
    const recompute = () => {
      const r = anchorRef.current?.getBoundingClientRect();
      if (!r) return;
      setPos(align === 'right'
        ? { top: r.bottom + gap, right: window.innerWidth - r.right }
        : { top: r.bottom + gap, left: r.left });
    };
    recompute();
    // cuộn BÊN TRONG panel (panel có maxHeight tự cuộn) không phải nút neo dời chỗ — đặt lại pos lúc đó xoá maxHeight, panel giật về đầu, không cuộn được
    const h = (e: Event) => { if (e.target instanceof Node && panelRef.current?.contains(e.target)) return; recompute(); };
    window.addEventListener('scroll', h, true);   // capture: bắt scroll của mọi container cha
    window.addEventListener('resize', h);
    return () => { window.removeEventListener('scroll', h, true); window.removeEventListener('resize', h); };
  }, [open, align, gap, anchorRef]);
  // KẸP TRONG MÀN (etp 26/10/2026: popup lọc cột ở cột cuối bị mép phải cắt mất ô giá trị): vẽ xong mới biết bề rộng panel →
  // tràn mép phải thì neo mép phải cách lề 8px, tràn mép trái thì left 8px, kèm maxWidth — một nhịp là gọn (kepNgang; #1796 bản cũ dời từng 8px tới React #185).
  // LẬT LÊN khi dưới thiếu chỗ (YDNI lớp nổi neo vào nút — anh 31/10 + 02/11/2026 "bấm một đằng đi một nẻo"): đo chiều cao THẬT của panel; dưới không đủ mà
  // trên đủ → đáy panel sát nút (không hở khoảng như khi đặt theo chiều cao ước); cả hai phía đều thiếu → phía rộng hơn + maxHeight, panel tự cuộn,
  // KHÔNG BAO GIỜ đè lên chính nút neo (đè lên thì bấm lại nút trúng nội dung panel). `lat` đánh dấu đã xếp dọc để không lặp vô hạn.
  useLayoutEffect(() => {
    const el = panelRef.current; if (!pos || !el) return;
    const r = el.getBoundingClientRect(), H = window.innerHeight;
    type Vt = NonNullable<typeof pos>;
    const ngang = kepNgang(r, window.innerWidth);
    let moi: Vt | null = ngang ? { ...pos, ...ngang } : null;
    const a = anchorRef.current?.getBoundingClientRect();
    if (a && !pos.lat) {
      const doc: Partial<Vt> = xepDocNoi(el.scrollHeight, a, gap, H);
      moi = { ...(moi ?? pos), ...doc, lat: true };
    }
    if (moi) setPos(moi);
  }, [pos, gap, anchorRef]);

  if (!open || !mounted || !pos) return null;
  return createPortal(
    // stopPropagation: click từ nội dung PORTAL vẫn nổi bọt theo CÂY REACT (không phải DOM) lên tổ tiên
    // — popover khai báo trong 1 hàng/thẻ có onClick thì click backdrop/panel sẽ kích luôn onClick đó
    // (vd mở drawer ngoài ý muốn). Chặn tại đây để overlay không rò click ra ngoài.
    <>
      {backdrop && <div onClick={(e) => { e.stopPropagation(); onClose(); }} style={{ position: 'fixed', inset: 0, zIndex }} />}
      {/* CAO BỊ KẸP (etp2 #1979 "Ko thể chọn bên dưới trên mobile"): panel có maxHeight mà con có danh sách TỰ CUỘN bên trong (Chon2: maxHeight 340 + overscroll contain)
          → hai lớp cuộn lồng nhau, ngón tay chỉ cuộn được lớp trong, đáy danh sách nằm dưới mép cắt của lớp ngoài, không bao giờ tới được. Gốc sửa: panel là CỘT FLEX
          → con có overflow ≠ visible (min-height tự về 0) CO lại cho vừa, danh sách bên trong cuộn tới mục cuối; con không co được thì panel vẫn tự cuộn như cũ. */}
      <div ref={panelRef} data-k="noi-panel" onClick={(e) => e.stopPropagation()} style={{ position: 'fixed', top: pos.top, left: pos.left, right: pos.right, maxWidth: pos.maxWidth, zIndex: zIndex + 1, ...(pos.maxHeight ? { maxHeight: pos.maxHeight, overflowY: 'auto' as const, display: 'flex', flexDirection: 'column' as const } : {}) }}>
        {children}
      </div>
    </>,
    document.body,
  );
}
