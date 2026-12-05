'use client';

import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode, type CSSProperties, type PointerEvent as ReactPointerEvent, type MouseEvent as ReactMouseEvent, type DragEvent as ReactDragEvent } from 'react';
import { flushSync } from 'react-dom';
import { batDauKeo, docRongCot, ghiRongCot } from './keo-rong';
import { useTableSort, type SortSpec, type ThSort } from './use-table-sort';
import { AnchoredPopover } from './anchored-popover';
import { ChonTim } from './chon-tim';
import { COL_FILTER_OPS, isNullaryOp, isRangeOp, khoangTach, khoangGhep, matchColFilter } from './col-filter';
import { usePaged, Pager } from './phan-trang';
import { useKhoaLuu, useTablePref, writeTablePref } from './table-prefs';
import { readShallowParam, writeShallowParam } from './url-shallow';
import { cotDanhMuc, chuoiTim, gomNhom, locChon, docChon, type CotLoc } from './loc-tu-dong';
import { LocChonNhieu, ChonGomNhom } from './thanh-loc';
import { useKhungO } from './khung-o';
import { xepCot, thuTuNhom, doiCho } from './thu-tu-cot';

// DataTable — the house pattern for "a LOT of columns without overflowing the layout".
// Lifted from the SEO Sites Overview table (the reference): dense mono cells + optional
// column GROUPS the user can show/hide (so a wide table only paints what's needed) + the
// whole thing scrolls horizontally INSIDE its own container (never blows out page width).
//
// Generic over the row type. You describe columns (+ which group each belongs to); the
// primitive renders the ⚙ column-toggle popover, the scroll box, header/body, optional
// totals row. NOT a data-fetching or sorting engine — just the containment + grouping skin.
//
// Persistence: pass `persistKey` → cột/sort/lọc-cột/view lưu vào cookie `tbl.<persistKey>`, mà
// app/layout đọc SẴN trên server (xem ui/table-prefs) → lần sơn đầu đã đúng, không nháy. Không
// trang nào phải nối dây gì thêm.

export interface DataColumn<T> {
  key: string;
  group?: string;                       // group key (matches a DataGroup.key). Omit = always shown.
  header: ReactNode;
  title?: string;                       // th tooltip
  align?: 'left' | 'right' | 'center';  // default right (numbers); use 'left' for the label column
  headerAlign?: 'left' | 'right' | 'center'; // th alignment if it differs from the cell (e.g. a centred status dot)
  width?: number | string;
  cell: (row: T, index: number) => ReactNode;
  cellTitle?: (row: T, index: number) => string | undefined; // per-cell tooltip
  cellRowStyle?: (row: T, index: number, truoc?: T) => CSSProperties | undefined; // kiểu riêng ô này theo dòng (vd làm mờ ô của dòng chờ giờ chạy mà ô trạng thái vẫn rõ — etp2 #1881); truoc = dòng vẽ NGAY TRÊN trong cùng nhóm (etp2: chỉ mờ khi chung bài post với dòng trên)
  onCellClick?: (row: T, index: number) => void;             // click THIS cell (stops row propagation)
  total?: (rows: T[], o?: { tong?: boolean }) => ReactNode;     // if ANY column sets this, a totals row renders · o.tong = dòng Tổng cuối bảng (không phải dòng nhóm)
  // DÒNG NHÓM: ô tổng của cột này KHÔNG chặn tên nhóm tràn sang — tên gộp luôn cột này, ô tổng (vd nút ＋) đứng sát mép phải ô gộp = mép phải cột này,
  // vẫn thẳng cột với ô của dòng con; cột này là cột CUỐI ô gộp (etp2 #2059 anh 05/12/2026 "Tận dụng khoảng trống này": ô TT dòng phim chỉ có nút ＋ mà chặn tên phim)
  totalVaoTen?: boolean;
  // Sort: set this → header becomes clickable, cycles ↑asc → ↓desc → off. Return the comparable
  // value for a row (number sorts numerically, string via localeCompare; null/undefined sort last).
  // Omit → column not sortable (e.g. action/icon columns). Sort is client-side + uncontrolled.
  sortValue?: (row: T) => string | number | null | undefined;
  /** kiểu lọc 🔍 mặc định: 'so' = KHOẢNG từ–đến · 'chu' = chứa (LIKE %%). Không khai → cột canh trái (chữ, mã: Camp, Creative…) là 'chu', cột canh phải có giá trị số là 'so' */
  loc?: 'so' | 'chu';
}

export interface DataGroup {
  key: string;
  label: string;
  color?: string;        // 6-digit hex accent (#rrggbb) — tints the chip, header band + column
  defaultOn?: boolean;   // default true
  title?: string;        // câu đầy đủ hiện khi hover (dải tiêu đề + chip menu Columns) — label giữ ngắn một dòng
}

// Cùng dữ liệu — hai cách nhìn: bảng dày (nhiều cột) hoặc lưới THẺ (glanceable, mỗi dòng 1 card).
export type DataView = 'table' | 'card';

export interface DataCard<T> {
  // Vẽ 1 thẻ (đầy đủ khung). BỎ TRỐNG → DataTable tự dựng thẻ từ CỘT: cột đầu = tiêu đề, các cột còn
  // lại = hàng nhãn:giá-trị. Nhờ vậy card là cơ chế CHUNG của mọi DataTable, không cần viết tay từng bảng.
  render?: (row: T, index: number) => ReactNode;
  minWidth?: number;                                // bề rộng tối thiểu 1 thẻ trước khi xuống hàng (default 260)
}

interface DataTableProps<T> {
  rows: T[];
  columns: DataColumn<T>[];
  getRowKey: (row: T, index: number) => string;
  groups?: DataGroup[];
  persistKey?: string;                  // khoá lưu cột/sort/lọc/view (cookie `tbl.<key>` — server đọc sẵn)
  onRowClick?: (row: T, index: number) => void;
  minWidth?: number;                    // table min width before it starts scrolling (default 640)
  rowTitle?: (row: T) => string | undefined;
  /** Tô cả dòng theo tín hiệu thật (trạng thái) — như conditional formatting; không dùng để trang trí. */
  rowStyle?: (row: T, index: number) => CSSProperties | undefined;
  /** DÒNG TRÀN NGANG (mos2 Kênh nội dung 04/11/2026: dòng sổ kênh / luật / mẫu dài bị cột đầu cắt giữa câu): true → chỉ ô cột đầu, colSpan hết các cột đang hiện */
  fullRow?: (row: T, index: number) => boolean;
  /** Trả nội dung ≠ null → thêm một dòng full-width ngay dưới dòng đó (bảng con mở tại chỗ, YDNI: mặc định đóng). */
  renderExpanded?: (row: T, index: number) => ReactNode;
  /**
   * Ô lọc RIÊNG của bảng. Trả về phần chữ đại diện cho một dòng; gõ gì thì lọc trên chuỗi đó.
   * Bảng 18 dòng × 9 nhóm cột thì mắt không quét được — mà ô tìm ở thanh trên cùng là tìm TOÀN hệ
   * (task/agent/card), không lọc bảng. Hai việc khác nhau, nên bảng phải có ô của chính nó.
   * Bỏ trống = không hiện ô lọc.
   */
  searchText?: (row: T) => string;
  searchPlaceholder?: string;
  /**
   * Bật chế độ THẺ. Có `card` → DataTable vẽ được cả lưới thẻ lẫn bảng.
   * - Uncontrolled: không truyền `view` → DataTable tự giữ trạng thái (nút chuyển ▪ Thẻ / ≡ Bảng
   *   hiện sẵn, nhớ theo `persistKey`). `defaultView` chọn mặc định.
   * - Controlled: truyền `view` (+ `onViewChange` nếu muốn nút nội bộ báo ra) → caller tự làm nút
   *   chuyển; DataTable KHÔNG hiện nút riêng (tránh 2 nút khi 1 trang có nhiều bảng cùng 1 toggle).
   */
  card?: DataCard<T> | boolean;           // true = bật thẻ auto (dựng từ cột); object = tuỳ biến/minWidth
  view?: DataView;
  onViewChange?: (v: DataView) => void;
  defaultView?: DataView;                 // uncontrolled default view (default 'table' — thêm `card` KHÔNG tự lật sang thẻ)
  hideHeader?: boolean;                    // bỏ <thead> — cho ranked-list vốn không có hàng tiêu đề
  /** Hàng NHÃN NHÓM trên hàng tiêu đề: mỗi dải cột liền nhau cùng `group` gộp một ô ghi `DataGroup.label`. Dùng khi nhiều nhóm có cột trùng tên
   *  (Hôm nay / Hôm qua / 7 ngày đều ROI · Lãi · Chi) — tên kỳ nằm một lần trên nhóm, không nhét vào từng cột. */
  groupHeader?: boolean;
  defaultSort?: SortSpec[];             // thứ tự khi người xem chưa bấm sắp xếp lần nào (vd [{ key: 'tao', dir: 'desc' }] = mới nhất trên đầu)
  /** GHIM ĐẦU bất kể sắp xếp người xem chọn (anh 24/11/2026 etp2: "camp mới lên hoặc mới tạo thì luôn ở trên cùng"): dòng trả số → lên đầu, số lớn trước;
   *  null / undefined → theo sắp xếp thường bên dưới. */
  ghimDau?: (row: T) => number | null | undefined;
  /** GIỮ CẠNH NHAU (anh 26/11/2026 etp2: "các camp cùng bài post sẽ để cạnh nhau"): dòng cùng khoá đứng liền một cụm, cụm đặt ở chỗ dòng đứng đầu của nó
   *  theo sắp xếp hiện tại (các dòng trong cụm giữ thứ tự đã sắp). null / undefined → đứng riêng như thường. */
  cum?: (row: T) => string | null | undefined;
  /**
   * Cắt trang NGAY TRONG bảng, sau khi đã lọc và sắp xếp. Bắt buộc phải ở đây chứ không phải chỗ
   * gọi: bảng còn có ô tìm + LỌC THEO CỘT của riêng nó, nên nếu bên ngoài cắt trang trước rồi mới
   * đưa vào thì bộ lọc trong bảng chỉ ăn trên trang hiện tại — thanh trang ghi "51-75 / 159" mà
   * thân bảng rỗng (dính /communities 14/08). Có persistKey mà tự cắt trang bên ngoài là sai.
   */
  pageSize?: number;
  /**
   * GHIM cột đầu khi bảng cuộn ngang. Bảng nhà toàn 15-25 cột: cuộn sang phải một quãng là mất cột
   * tên, còn lại một mớ số không biết của hàng nào. Mặc định BẬT — cột đầu luôn là nhãn/định danh
   * (quy ước của mọi bảng đang có). Truyền false nếu bảng nào không hợp.
   */
  stickyFirst?: boolean;
  /** GHIM N cột đầu (mặc định 1 khi stickyFirst) — vd bảng Soát creative etp ghim Creative · Chạy · Duyệt (anh 26/10/2026 "Sticky cột Duyệt").
   *  Cột thứ 2 trở đi lấy mép trái = tổng bề rộng đo được của các cột ghim trước (chế độ cuộn theo trang). */
  stickyCols?: number;
  /**
   * table-layout: fixed — bề rộng cột lấy THEO `width` khai báo, không theo nội dung. Dùng khi NHIỀU bảng cùng bộ cột xếp chồng
   * (cây Tài sản: mỗi shop một bảng) mà cột phải thẳng hàng giữa các bảng. Cột không có `width` chia phần còn lại; ô tràn tự cắt.
   */
  fixedLayout?: boolean;
  /** bảng NHIỀU CỘT để đọc (vd etp2 Camp › Thiết lập ~95 cột): giữ đúng bề ngang từng cột (`width` / đã kéo), KHÔNG co theo tỉ lệ cho vừa khung —
   *  kéo cột nào chỉ đổi cột đó, phần dư cuộn ngang (anh 24/11/2026: "các cột ko được để dồn… thu nhỏ cột = chuột") */
  cuonNgang?: boolean;
  /**
   * `rows` chỉ là MỘT TRANG do server cắt (vd /offers: 50 dòng trên 1.200, lọc chạy ở server). Khi
   * đó lọc/sắp xếp trong bảng chỉ ăn trên trang này = nói dối, nên tắt hẳn — lọc bằng thanh trên.
   * Dùng khi tập dữ liệu quá lớn để đẩy hết xuống trình duyệt; còn lại thì đưa ĐỦ dòng + `pageSize`.
   */
  sliced?: boolean;
  /** bên gọi đã có ô tìm riêng (vd thanh lọc mỏng của ô widget /home — components/home/khung-o.tsx ThanhO) → bảng KHÔNG vẽ ô "lọc bảng…" thứ hai (anh 20/11/2026: hai hàng lọc chồng nhau trong một ô) */
  timNgoai?: boolean;
  /** bên gọi tự chọn cột theo cỡ ô (cotTheoRong của khung-o.tsx) → trong ô widget bảng KHÔNG tự ẩn thêm cột */
  giuCot?: boolean;
  /**
   * `sliced` một mình = tắt sort/tìm, vì bảng chỉ cầm 1 trang. Nhưng người dùng vẫn mong bấm được
   * tiêu đề cột như mọi bảng khác (đúng phản hồi 14/08 ở /offers). Đưa 2 cái này vào thì bảng
   * server-paged sort/tìm ĐÚNG CHUẨN — chỉ khác là việc sắp/lọc chạy ở SERVER trên toàn tập, rồi
   * trả về đúng một trang. Bảng vẫn vẽ mũi tên, ô tìm, nút ↕ y hệt bảng thường.
   * Không truyền = giữ nguyên hành vi cũ (tắt hẳn), nên bảng sliced khác không đổi gì.
   */
  serverSort?: { spec: SortSpec[]; onChange: (next: SortSpec[]) => void };
  /**
   * Lọc-cột chạy ở SERVER — song song `serverSort`, cho bảng `sliced` (client chỉ cầm 1 trang nên lọc
   * tại chỗ là nói dối, đã tắt). Truyền vào thì popup 🔍 mỗi cột GHI thẳng ra caller (thường là URL
   * `?flt=`), server áp trên TOÀN tập rồi trả đúng trang — cùng `matchColFilter` với client nên hành vi
   * toán tử (=/LIKE/REGEXP/IN…) khớp hệt. Không truyền = giữ nguyên (lọc client, hoặc tắt nếu `sliced`).
   */
  serverFilter?: { filters: Record<string, { op: string; val: string }>; onChange: (next: Record<string, { op: string; val: string }>) => void };
  /**
   * HỘP CUỘN RIÊNG (kiểu cũ): bảng cuộn dọc trong hộp cao tối đa 78vh, tiêu đề dính trong hộp. Mặc định TẮT — bảng cuộn THEO TRANG
   * (một thanh cuộn duy nhất), hàng tiêu đề dính mép trên khung cuộn, thanh trang dính mép dưới (học bảng Content của Ethopex, anh 22/10/2026:
   * "học cách scroll của họ khi full màn hình"). Bật lại cho bảng nhỏ nằm giữa các khối khác cần giới hạn chiều cao.
   */
  hopCuon?: boolean;
  /**
   * CÂY (etp Camp › Cây, anh 29/10/2026 "dùng lại DataTable để có bộ filter full chi tiết hơn"): dòng con lồng dưới dòng cha — `parent` trả getRowKey
   * của cha. Lọc / tìm / sắp xếp chạy trên MỌI dòng như bảng thường, rồi mới xếp lại theo cây (anh em giữ thứ tự đã sắp); cha bị lọc mất thì con
   * nổi lên làm gốc. Mở / gập do người gọi giữ (`open` = key dòng đang mở, kèm 'g:<nhóm>' khi có groupBy) — để đưa vào nút "Mở hết" / lưu máy.
   */
  tree?: { parent: (row: T) => string | null | undefined; open: Set<string>; onOpen: (keys: string[], open: boolean) => void };
  /** GOM CỐ ĐỊNH theo một giá trị (không qua ô "nhóm theo", không trần số nhóm): `label` = ô đầu dòng nhóm. Có `tree` thì nhóm mở / gập theo tree.open 'g:<v>' (mặc định gập). */
  groupBy?: { value: (row: T) => string; label?: (v: string, rows: T[]) => ReactNode };
  /** thuộc tính data-* gắn lên <tr> của dòng (vd etp `data-camp-dong` để rê mã camp ở chỗ khác tô sáng đúng dòng) */
  rowData?: (row: T) => Record<string, string | number>;
  /** nút riêng của trang đứng ĐẦU thanh lọc (vd etp cây camp: Mở hết · Chú giải) — gộp một hàng thay vì hàng nút riêng nằm trên thanh tìm */
  dauThanh?: ReactNode;
  /** thanh lọc DÍNH khi cuộn, cách mép trên bằng giá trị này (vd 'var(--etp-dinh, 0px)'); tiêu đề bảng tự dính ngay dưới thanh */
  thanhDinh?: string;
  /** false = bỏ ô lọc danh mục tự sinh theo cột (TT / Luật / Loại…) khi trang đã có bộ lọc riêng cùng nghĩa — tránh hai bộ lọc trùng */
  locTuDong?: boolean;
  /** báo chữ đang tìm ra ngoài (trang tự giải thích vì sao 0 dòng — etp 02/11/2026: bộ lọc nào ẩn, camp của người khác) */
  onTimDoi?: (q: string) => void;
  /** dòng giải thích thêm dưới "Không dòng nào khớp …" khi ô tìm ra 0 dòng */
  khiTimTrong?: ReactNode;
}

/** cụm cùng khoá đứng liền nhau tại vị trí dòng đầu của cụm — dùng cho prop `cum` */
export function giuCum<T>(rows: T[], khoa: (r: T) => string | null | undefined): T[] {
  const nhom = new Map<string, T[]>(); for (const r of rows) { const k = khoa(r); if (k != null) nhom.set(k, [...(nhom.get(k) ?? []), r]); }
  const ra: T[] = [], da = new Set<string>();
  for (const r of rows) { const k = khoa(r); if (k == null) { ra.push(r); continue; } if (da.has(k)) continue; da.add(k); ra.push(...nhom.get(k)!); }
  return ra;
}
const baseCell: CSSProperties = { padding: '3px 5px', fontSize: 12, fontFamily: 'var(--font-mono)', borderBottom: '1px solid var(--line)', whiteSpace: 'nowrap' };
// Tiêu đề: chữ HOA + giãn chữ + padding 5px → hai cột cạnh nhau đọc thành một cụm dài
// ("BÀI/NGÀY KIỂU BÀI × HIỆU QUẢ TƯƠNG TÁC/1K TV"). Nới padding ngang, và headStyle vẽ thêm vạch
// ngăn mảnh giữa các cột.
const baseHead: CSSProperties = { ...baseCell, padding: '3px 10px', color: 'var(--fg-3)', fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.04em', fontWeight: 500 };
// Cột ghim (sticky đầu) không được rộng quá 1/3 màn — trên mobile nó tràn rồi che sạch cột bên phải.
// vw = theo bề rộng MÀN, không theo bảng (bảng có thể rộng gấp mấy lần màn) → đúng cái user cần.
const STICKY_MAX = '33vw';
const TRAN_GHIM = 0.4;   // tổng bề ngang vùng cột ghim ≤ 40% khung cuộn
// màn hẹp (điện thoại): 33vw chỉ ~129px — tên phim cụt, kéo không rộng ra được (anh 28/11/2026 "Mobile bị mất tên phim, kéo cột cũng ko đc")
const STICKY_MAX_HEP = '55vw';
const TRAN_GHIM_HEP = 0.6;

// hex + alpha (8-digit) — matches the SEO table's per-group band shades (header ~0.22, body ~0.06).
const band = (hex: string | undefined) => (hex ? `${hex}38` : undefined);
const bandSoft = (hex: string | undefined) => (hex ? `${hex}0f` : undefined);

// nền ĐẶC cho khối dính (dòng tổng): chuỗi biến có sẵn ở cả mos2 (--bg-2) lẫn cty (--bg-2 → --surface), cuối cùng mã màu — không bao giờ trong suốt
const NEN_DAC = 'var(--bg-2, var(--surface, #16181d))';
const TONG_BG = `color-mix(in srgb, var(--accent, #60a5fa) 14%, ${NEN_DAC})`;   // nền dòng tổng (pha trên nền đặc → vẫn đặc)
const KHUNG_DINH_MIN = 420;   // px — khung cuộn thấp hơn mức này thì tiêu đề / chân bảng không dính (góp ý #1721)
const RONG_MAC_DINH = 96;   // px — bề ngang cột chưa khai width khi bảng ở chế độ fixed
// SÀN co theo khung (anh 24/11/2026, mos2 Tài sản + etp2 Thiết lập: "các cột ko được để dồn"): co tỉ lệ cho vừa khung KHÔNG ép cột hẹp hơn
// 64px (cột người kéo hẹp hơn thế thì giữ đúng bề người kéo) — hết chỗ thì bảng rộng hơn khung và cuộn ngang, không co dồn tới mất chữ
const SAN_CO = 64;   // px — sàn co theo khung
/** Neo khối nút hover (.dt-th-actions, position:fixed) NGAY DƯỚI mép phải ô tiêu đề — không đè tên cột (anh 24/11/2026).
 *  Tự chỉnh theo vị trí ĐO THẬT: tổ tiên có transform / filter (ngăn kéo trượt) làm khung chứa của fixed lệch khỏi màn hình,
 *  nên đặt toạ độ màn rồi đo lại, bù phần lệch — đúng ở mọi khung chứa. */
export function neoNutDuoi(th: HTMLElement) {
  const n = th.querySelector<HTMLElement>('.dt-th-actions'); if (!n) return;
  const r = th.getBoundingClientRect(), muonX = r.right - 2, muonY = r.bottom - 1;
  const cs = getComputedStyle(n), x0 = parseFloat(cs.left) || 0, y0 = parseFloat(cs.top) || 0, a = n.getBoundingClientRect();
  th.style.setProperty('--dt-act-x', `${Math.round(x0 + muonX - a.right)}px`); th.style.setProperty('--dt-act-y', `${Math.round(y0 + muonY - a.top)}px`);
}
export function DataTable<T>({
  rows, columns, getRowKey, groups, groupHeader, defaultSort, persistKey: persistKeyGoc, onRowClick, minWidth = 640, rowTitle, rowStyle, fullRow, renderExpanded,
  searchText, searchPlaceholder, card, view, onViewChange, defaultView, hideHeader, pageSize, sliced, timNgoai, giuCot,
  stickyFirst = true, stickyCols, fixedLayout = false, cuonNgang = false,
  serverSort, serverFilter, hopCuon = false, tree, ghimDau, cum, groupBy, rowData, dauThanh, thanhDinh, locTuDong = true, onTimDoi, khiTimTrong,
}: DataTableProps<T>) {
  const persistKey = useKhoaLuu(persistKeyGoc);   // + phạm vi lưu của trang (PhamViLuu) — mỗi phạm vi một bộ cột / sort / lọc / ô tìm riêng
  const pref = useTablePref(persistKey);   // server đọc cookie sẵn → khởi tạo ĐÚNG ngay lần render đầu
  // KÉO GIÃN CỘT (keo-rong.ts — 17/10/2026, anh: "dùng DataTable mà không resize được"): mép phải mỗi tiêu đề có tay nắm; bề ngang nhớ theo
  // persistKey (localStorage, đọc sau khi gắn để không lệch SSR); có cột đã kéo → bảng chuyển table-layout fixed để bề ngang được tôn trọng.
  // MÀN HẸP (điện thoại ≤ 768px — anh 28/11/2026 etp2 Phim đội "Mobile bị mất tên phim, kéo cột cũng ko đc"): KHÔNG co cột theo tỉ lệ cho vừa khung
  // (13 cột ép còn ~76px, tên phim còn 3 chữ; kéo một cột thì các cột khác co bù nên kéo như không) — giữ đúng `width` / bề ngang đã kéo, phần dư CUỘN NGANG
  // như cuonNgang. Bề ngang kéo trên màn hẹp lưu khoá riêng (tbl-rong-hep.*): bản bị co dồn đã lưu trước đây không đè lên, máy tính không lẫn với điện thoại.
  // Đọc ngay lúc khởi tạo (không lệch SSR: rong chỉ nạp trong effect, lần vẽ đầu luôn {}).
  const [hep, setHep] = useState(() => typeof window !== 'undefined' && window.matchMedia('(max-width: 768px)').matches);
  useEffect(() => { const m = window.matchMedia('(max-width: 768px)'); const f = () => setHep(m.matches); f(); m.addEventListener('change', f); return () => m.removeEventListener('change', f); }, []);
  const khoaRong = persistKey ? `tbl-rong${hep ? '-hep' : ''}.${persistKey}` : null;
  const [rong, setRong] = useState<Record<string, number>>({});
  const [dangKeo, setDangKeo] = useState<string | null>(null);   // khoá cột đang kéo
  const tuChotRef = useRef<string | null>(null);   // chuỗi khoá cột lúc tự chốt (KHOÁ BỀ RỘNG LÀM MẶC ĐỊNH, dưới); null = chưa tự chốt / người đã kéo tay
  const [khung, setKhung] = useState(0);   // bề ngang khung chứa bảng — khung hẹp hơn tổng bề ngang đã lưu thì co các cột theo tỉ lệ
  useEffect(() => { if (khoaRong) setRong(docRongCot(khoaRong)); }, [khoaRong]);
  const keoCot = (e: ReactPointerEvent<HTMLSpanElement>, key: string) => {
    e.stopPropagation();
    const th = e.currentTarget.parentElement as HTMLElement | null; const hang = th?.parentElement; if (!th || !hang) return;
    // chốt bề ngang HIỆN TẠI của mọi cột trước khi chuyển sang fixed — không thì các cột chưa khai width nhảy lung tung lúc bắt đầu kéo
    // Bề ngang GIỮ SỐ LẺ (2 chữ số): tổng các cột = đúng bề ngang bảng. Trước đây Math.ceil từng cột → lố ~1px/cột, 9 cột lố ~10px → bảng cuộn ngang, hết co theo màn (góp ý #giao-20261118T2101-chuyen-tz5p).
    const chot: Record<string, number> = {}; Array.from(hang.children).forEach((x, i) => { const k = visibleKeys[i]; if (k) chot[k] = Math.round((x as HTMLElement).getBoundingClientRect().width * 100) / 100; });
    tuChotRef.current = null;   // người kéo tay → bề ngang thành của người, đổi bộ cột không xoá
    setRong((r) => ({ ...r, ...chot })); setDangKeo(key);
    batDauKeo(e, { dau: th.getBoundingClientRect().width, min: 36, max: () => 1600,
      doi: (v) => setRong((r) => ({ ...r, [key]: v })),
      // thả: ghi bề ngang ĐANG HIỆN của mọi cột (tổng = khung) → sau khi thả không co thêm lần nữa, tay nắm không giật
      xong: (v) => { setDangKeo(null); setRong((r) => { const g = { ...chot, ...r, [key]: v }; const n = { ...g, ...hienRef.current(g, key) }; if (khoaRong) ghiRongCot(khoaRong, n); return n; }); } });
  };
  // đặt bề ngang MỘT cột từ ô số trong menu ⚙ Columns — như kéo mép: lần đầu chốt bề ngang đang hiện của mọi cột (đo cotDo) để bảng chuyển fixed không nhảy
  const datRong = (key: string, v: number) => {
    const chot: Record<string, number> = {}; if (!Object.keys(rong).length) visibleKeys.forEach((k, i) => { const x = cotDo.w[i]; if (x) chot[k] = Math.round(x * 100) / 100; });
    tuChotRef.current = null;
    setRong((r) => { const g = { ...chot, ...r, [key]: v }; const n = { ...g, ...hienRef.current(g, key) }; if (khoaRong) ghiRongCot(khoaRong, n); return n; });
  };
  // về bề ngang mặc định: một cột (nhấp đúp mép cột) hoặc MỌI cột (không truyền key — nút ↺ trên tiêu đề)
  const veMacDinh = (key?: string) => { if (key == null) tuChotRef.current = null;
    setRong((r) => { const n: Record<string, number> = key == null ? {} : { ...r }; if (key != null) delete n[key]; if (khoaRong) ghiRongCot(khoaRong, n); return n; }); };
  // Ô tìm/lọc chung — persist như sort/lọc-cột (cookie server đọc sẵn + URL để share/F5). Trước đây
  // useState('') nên F5 xoá sạch ô tìm dù sort/lọc-cột vẫn sống → nhìn ra như "lọc bị reset".
  const searchUrlKey = persistKey ? `${persistKey}.q` : undefined;
  const [q, setQ] = useState(() => pref.q ?? '');
  useEffect(() => {
    if (!searchUrlKey) return;
    const fromUrl = readShallowParam(searchUrlKey);
    if (fromUrl != null) setQ(fromUrl);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchUrlKey]);
  useEffect(() => {
    if (!persistKey) return;                         // ghi có trễ: gõ liên tục không đập cookie/URL mỗi phím
    const t = setTimeout(() => {
      writeTablePref(persistKey, { q: q || undefined });
      if (searchUrlKey) writeShallowParam(searchUrlKey, q || null);
    }, 400);
    return () => clearTimeout(t);
  }, [q, persistKey, searchUrlKey]);
  useEffect(() => { onTimDoi?.(q); }, [q]);   // eslint-disable-line react-hooks/exhaustive-deps

  // Lọc theo TỪNG CỘT (kiểu Adminer): mỗi cột 1 toán tử (=/</LIKE/REGEXP/IN…) + giá trị, áp trên
  // sortValue của cột. Popup lọc mở từ nút 🔍 hiện khi hover header. Nhớ theo persistKey như sort/cột.
  const filterKey = persistKey ? `${persistKey}::colfilters` : undefined;
  const urlFilterKey = persistKey ? `${persistKey}.flt` : undefined;   // lọc-cột sống qua F5 + share qua link
  const [filters, setFilters] = useState<Record<string, { op: string; val: string }>>(() => pref.f ?? {});
  // Link người khác gửi (có `.flt` trên URL) mới cần đọc sau khi mount — F5 của chính mình đã có
  // cookie lo, nên không đổi gì và không nháy.
  useEffect(() => {
    const fromUrl = urlFilterKey ? readShallowParam(urlFilterKey) : null;
    if (fromUrl) { try { const f = JSON.parse(fromUrl); if (f && typeof f === 'object') { setFilters(f); return; } } catch { /* ignore */ } }
    if (!pref.f && filterKey) { try { const raw = localStorage.getItem(filterKey); if (raw) { const f = JSON.parse(raw); setFilters(f); writeTablePref(persistKey, { f }); } } catch { /* ignore */ } }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filterKey, urlFilterKey]);
  // Bản đồ lọc HIỆU LỰC: `serverFilter` (bảng server-paged) thì caller cầm state (URL), ngược lại state cục bộ.
  const colFilters = serverFilter ? serverFilter.filters : filters;
  const activeColFilters = Object.entries(colFilters).filter(([, f]) => f && (isNullaryOp(f.op) || f.val.trim() !== ''));
  const anyColFilter = activeColFilters.length > 0;
  // Xoá TẤT CẢ lọc-cột 1 phát — khỏi mở từng cột bấm "Xoá lọc". Server-paged thì báo caller (xoá ?flt=),
  // ngược lại xoá state cục bộ + cookie + url.
  const clearColFilters = () => {
    if (serverFilter) { serverFilter.onChange({}); return; }
    setFilters({});
    writeTablePref(persistKey, { f: {} });
    if (urlFilterKey) writeShallowParam(urlFilterKey, null);
  };
  const setColFilter = (key: string, f: { op: string; val: string } | null) => {
    if (serverFilter) {   // server-paged: chỉ báo caller (nó ghi URL + re-query), KHÔNG đụng cookie/localStorage cục bộ
      const next = { ...serverFilter.filters }; if (f) next[key] = f; else delete next[key];
      serverFilter.onChange(next);
      return;
    }
    setFilters((prev) => {
      const next = { ...prev }; if (f) next[key] = f; else delete next[key];
      writeTablePref(persistKey, { f: next });
      if (urlFilterKey) writeShallowParam(urlFilterKey, Object.keys(next).length ? JSON.stringify(next) : null);
      return next;
    });
  };
  const [searchCol, setSearchCol] = useState<string | null>(null);   // cột đang mở popup lọc
  const searchAnchor = useRef<HTMLButtonElement | null>(null);
  // ô 🔍 đang mở → nút hover (position:fixed) phải bám ô tiêu đề khi trang / khung cuộn, không thì đứng giữa màn cùng ô lọc
  useEffect(() => {
    if (searchCol == null) return;
    const h = () => { const th = searchAnchor.current?.closest('th'); if (th) neoNutDuoi(th as HTMLElement); };
    h(); window.addEventListener('scroll', h, true); window.addEventListener('resize', h);
    return () => { window.removeEventListener('scroll', h, true); window.removeEventListener('resize', h); };
  }, [searchCol]);

  // Thẻ: `card` có thể là true (auto từ cột) hoặc object (render tuỳ biến / minWidth). Chuẩn hoá 1 lần.
  const cardOn = !!card;
  const cardCfg: DataCard<T> = card && card !== true ? card : {};
  // Chế độ nhìn (thẻ/bảng). Controlled khi caller truyền `view`; nếu không, tự giữ + nhớ theo persistKey.
  const viewKey = persistKey ? `${persistKey}:view` : undefined;
  const [internalView, setInternalView] = useState<DataView>(() => pref.v ?? defaultView ?? 'table');   // thêm `card` KHÔNG tự lật sang thẻ — bảng vẫn là mặc định, người dùng bấm mới sang thẻ
  useEffect(() => {
    if (view !== undefined || pref.v) return;   // pref.v = cookie đã seed từ server → khỏi đọc lại
    try { const v = viewKey && localStorage.getItem(viewKey); if (v === 'card' || v === 'table') { setInternalView(v); writeTablePref(persistKey, { v }); return; } } catch { /* ignore */ }
    // Điện thoại chưa chọn chế độ → THẺ: bảng 8-10 cột trên 375px là cuộn ngang mù (anh bắt 05/10/2026, tab Tài sản).
    // Chỉ khi bảng có `card`; bấm ≡ Bảng thì lựa chọn được nhớ như thường.
    if (cardOn && window.matchMedia('(max-width: 768px)').matches) setInternalView('card');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [viewKey, view]);
  const effView: DataView = cardOn ? (view ?? internalView) : 'table';   // không có `card` → luôn bảng (hành vi cũ)
  const setView = (v: DataView) => {
    setInternalView(v); onViewChange?.(v);
    writeTablePref(persistKey, { v });
  };
  const showViewToggle = cardOn && view === undefined;   // controlled → caller tự làm nút
  const colsRef = useRef<HTMLDetailsElement>(null);
  const groupMeta = new Map((groups ?? []).map((g) => [g.key, g]));
  const defaults = () => Object.fromEntries((groups ?? []).map((g) => [g.key, g.defaultOn ?? true])) as Record<string, boolean>;
  const [shown, setShown] = useState<Record<string, boolean>>(() => ({ ...defaults(), ...(pref.c ?? {}) }));

  // Chỉ còn đường DI TRÚ: máy nào từng lưu ở localStorage mà chưa có cookie mới thì đọc lại một lần
  // rồi ghi cookie — F5 sau đó là server lo, không nháy nữa.
  useEffect(() => {
    if (!persistKey || pref.c) return;
    try {
      const raw = localStorage.getItem(persistKey);
      if (raw) { const c = JSON.parse(raw); setShown((prev) => ({ ...prev, ...c })); writeTablePref(persistKey, { c }); }
    } catch { /* ignore */ }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [persistKey]);

  const toggle = (k: string) =>
    setShown((prev) => {
      const next = { ...prev, [k]: !prev[k] };
      writeTablePref(persistKey, { c: next });
      return next;
    });

  // Bấm ra NGOÀI thì đóng popover. <details> gốc chỉ đóng khi bấm lại đúng chữ "⚙ Columns" — mở
  // xong đi làm việc khác là nó nằm đè lên bảng mãi. Esc cũng đóng, cho bàn phím.
  useEffect(() => {
    const el = colsRef.current;
    if (!el) return;
    const away = (e: MouseEvent) => { if (el.open && !el.contains(e.target as Node)) el.open = false; };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape' && el.open) el.open = false; };
    document.addEventListener('mousedown', away);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('mousedown', away); document.removeEventListener('keydown', esc); };
  }, []);

  // THANH LỌC TỰ ĐỘNG (#1416, loc-tu-dong.ts): ô tìm trên mọi cột khi bảng không khai searchText · lọc chọn nhiều mỗi cột danh mục ·
  // gom nhóm theo một cột. Bảng không phải khai gì. Bảng `sliced` (chỉ cầm một trang) không có — danh mục của một trang là nói dối.
  const timCuaDong = useMemo(() => searchText ?? ((r: T) => chuoiTim(r, columns)), [searchText, columns]);
  const coTim = !sliced && !timNgoai && (!!searchText || rows.length >= 6);
  const danhMuc = useMemo(() => (sliced || !locTuDong ? [] : cotDanhMuc(rows, columns)), [rows, columns, sliced, locTuDong]);
  const gUrlKey = persistKey ? `${persistKey}.g` : undefined;
  const [gom, setGomTho] = useState(() => pref.g ?? '');
  useEffect(() => { const u = gUrlKey ? readShallowParam(gUrlKey) : null; if (u != null) setGomTho(u); }, [gUrlKey]);
  const setGom = (k: string) => { setGomTho(k); writeTablePref(persistKey, { g: k || undefined }); if (gUrlKey) writeShallowParam(gUrlKey, k || null); };
  const cotGom: CotLoc | undefined = groupBy ? { key: '__nhom', header: '', sortValue: groupBy.value } as CotLoc : danhMuc.some((c) => c.key === gom) ? columns.find((c) => c.key === gom) : undefined;
  const [dongNhom, setDongNhom] = useState<string[]>([]);   // nhóm đang gập (chỉ là cách xem)

  // Cột đang lọc thật sự (có sortValue + có giá trị hoặc là toán tử IS NULL/IS NOT NULL).
  // `sliced` = chỉ cầm một trang do server cắt → lọc/sắp xếp trong bảng sẽ chỉ ăn trên trang đó, tức
  // là nói dối. Tắt hẳn thay vì để nó chạy sai.
  const activeFilters = useMemo(() =>
    sliced ? [] : Object.entries(filters).filter(([k, f]) =>
      columns.some((c) => c.key === k && c.sortValue) && (isNullaryOp(f.op) || f.val.trim() !== '')),
    [filters, columns, sliced]);

  // Lọc TRƯỚC khi sắp xếp: sắp xếp trên tập đã lọc mới đúng, và hàng tổng cũng phải cộng theo tập
  // đang nhìn — cộng cả dòng đã lọc đi thì con số tổng nói dối. Ô lọc chung (searchText) + lọc từng cột
  // cùng thu hẹp.
  const shownRows = useMemo(() => {
    let out = rows;
    const needle = q.trim().toLowerCase();
    if (needle) out = out.filter((r) => timCuaDong(r).toLowerCase().includes(needle));
    if (activeFilters.length) {
      const colMap = new Map(columns.map((c) => [c.key, c] as const));
      out = out.filter((r) => activeFilters.every(([k, f]) => {
        const sv = colMap.get(k)?.sortValue; if (!sv) return true;
        return matchColFilter(sv(r), f.op, f.val);
      }));
    }
    return out;
  }, [rows, q, timCuaDong, activeFilters, columns]);

  // THỨ TỰ nhóm + cột (thu-tu-cot.ts, etp2 #1817): bảng và menu ⚙ cột cùng đọc MỘT thứ tự — đổi trong menu là bảng đổi theo, lưu theo persistKey.
  const [thuTu, setThuTuTho] = useState<{ n?: string[]; c?: string[] }>(() => ({ n: pref.o, c: pref.oc }));
  const setThuTu = (n: { n?: string[]; c?: string[] }) => { setThuTuTho(n); writeTablePref(persistKey, { o: n.n, oc: n.c }); };
  const colsXep = useMemo(() => xepCot(columns, thuTu.n, thuTu.c), [columns, thuTu]);
  const nhomXep = thuTuNhom(columns, (groups ?? []).map((g) => g.key), thuTu.n);
  // ẨN / GHIM TỪNG CỘT trong menu ⚙ Columns (anh 24/11/2026 "Cho phép ẩn hiện, sticky, resize cột ở đây"): nhớ theo persistKey như thứ tự cột.
  // ghimCot undefined = ghim mặc định của bảng (logic soGhim cũ); đã chọn = các cột đó dồn về trái theo thứ tự bảng và dính khi cuộn ngang.
  const [anCot, setAnCotTho] = useState<string[]>(() => pref.ac ?? []);
  const [ghimCot, setGhimCotTho] = useState<string[] | undefined>(() => pref.gc);
  const setAnCot = (v: string[]) => { setAnCotTho(v); writeTablePref(persistKey, { ac: v.length ? v : undefined }); };
  const setGhimCot = (v: string[] | undefined) => { setGhimCotTho(v); writeTablePref(persistKey, { gc: v }); };
  const anSet = new Set(anCot);
  const ghimSet = ghimCot ? new Set(ghimCot) : null;
  // sort ổn định: cột ghim lên trước, giữ nguyên thứ tự bảng trong từng phần
  const visibleDu = colsXep.filter((c) => (!c.group || shown[c.group] !== false) && !anSet.has(c.key))
    .sort((a, b) => (ghimSet ? Number(ghimSet.has(b.key)) - Number(ghimSet.has(a.key)) : 0));
  // TRONG Ô WIDGET /home (khung-o.tsx KhungO — anh 20/11/2026 "màn hình đã bé lại mà show hết ra thì xem được à"): cột không vừa ô thì tự ẩn từ phải
  // sang (giữ tối thiểu 2 cột đầu), chip "+n cột" trên thanh công cụ bật lại cả bảng (khi đó cuộn ngang trong khung). Ngoài ô (trang thường) không đổi gì.
  const rongO = useKhungO(), trongO = rongO > 0;
  const [anTu, setAnTu] = useState(0), [hienHet, setHienHet] = useState(false);
  const visible = trongO && !hienHet && anTu > 0 ? visibleDu.slice(0, Math.max(2, visibleDu.length - anTu)) : visibleDu;
  const visibleKeys = visible.map((c) => c.key);   // thứ tự ô tiêu đề — keoCot chốt bề ngang theo đúng cột
  // Hàng tổng chỉ vẽ khi CÒN dòng: lọc ra rỗng mà vẫn hiện "TỔNG (0) · $0" cạnh dòng báo
  // không khớp là hai câu nói cùng một chuyện, cái sau còn trông như số liệu thật.
  const hasTotals = visible.some((c) => c.total);
  const onCount = (groups ?? []).filter((g) => shown[g.key] !== false).length;

  // MENU ⚙ CỘT — MỘT khối cho cả thanh gọn lẫn thanh đủ (trước đây chép hai bản, cùng liệt kê theo mảng `groups` nên lệch thứ tự bảng).
  // Nhóm xếp theo đúng thứ tự trên bảng; ⠿ kéo thả hoặc ↑↓ để đổi; ▸ mở danh sách cột của nhóm để đổi thứ tự cột.
  const [moNhomCot, setMoNhomCot] = useState('');
  const [keoMuc, setKeoMuc] = useState<{ loai: 'n' | 'c'; k: string; g?: string } | null>(null);
  const cotCuaNhom = (g: string) => colsXep.filter((c) => c.group === g).map((c) => c.key);
  const doiViTri = (loai: 'n' | 'c', k: string, toi: string | -1 | 1, g?: string) => {
    if (loai === 'n') { const n = doiCho(nhomXep, k, toi); if (n !== nhomXep) setThuTu({ ...thuTu, n }); return; }
    const ds = cotCuaNhom(g!); const moi = doiCho(ds, k, toi); if (moi === ds) return;
    const bo = new Set(ds); setThuTu({ ...thuTu, c: [...(thuTu.c ?? []).filter((x) => !bo.has(x)), ...moi] });
  };
  const nutNho: CSSProperties = { background: 'transparent', border: 0, color: 'var(--fg-3)', cursor: 'pointer', fontSize: 11, padding: '0 3px', lineHeight: 1 };
  const keoProps = (loai: 'n' | 'c', k: string, g?: string) => ({
    draggable: true,
    onDragStart: (e: ReactDragEvent) => { e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', k); setKeoMuc({ loai, k, g }); },
    onDragEnd: () => setKeoMuc(null),
    onDragOver: (e: ReactDragEvent) => { if (keoMuc && keoMuc.loai === loai && keoMuc.g === g) e.preventDefault(); },
    onDrop: (e: ReactDragEvent) => { e.preventDefault(); if (keoMuc && keoMuc.loai === loai && keoMuc.g === g) doiViTri(loai, keoMuc.k, k, g); setKeoMuc(null); },
  });
  const coThuTuRieng = !!(thuTu.n?.length || thuTu.c?.length);
  // GHIM TIÊU ĐỀ BẬT / TẮT (etp2 #1824 anh 24/11/2026 "Sao nhóm cột này lại sticky? Phải có option bật/tắt nó"): khối tiêu đề (nhãn nhóm + tên cột) mặc định
  // dính mép trên khi cuộn; công tắc trong menu ⚙ Columns tắt được, nhớ theo persistKey (cookie, server đọc sẵn nên F5 không nháy)
  const [dinhDau, setDinhDauTho] = useState(pref.dd !== false);
  const setDinhDau = (v: boolean) => { setDinhDauTho(v); writeTablePref(persistKey, { dd: v ? undefined : false }); };
  const menuCot = (gs: DataGroup[]) => {
    const theoKhoa = new Map(gs.map((g) => [g.key, g] as const));
    const colTheoKhoa = new Map(columns.map((c) => [c.key, c] as const));
    return (
      <details ref={colsRef} className="dt-cols" style={{ position: 'relative' }}>
        <summary style={{ fontFamily: 'var(--font-mono)', fontSize: 11, padding: '3px 9px', borderRadius: 5, border: '1px solid var(--line)', background: 'var(--bg-2)', color: 'var(--fg-2)', cursor: 'pointer', userSelect: 'none' }}>
          ⚙ Columns <span style={{ color: 'var(--fg-3)' }}>{onCount}/{gs.length}</span>
        </summary>
        <div data-comp="ui.MenuCot" style={{ position: 'absolute', right: 0, top: 'calc(100% + 4px)', zIndex: 20, background: 'var(--bg-2)', border: '1px solid var(--line)', borderRadius: 8, padding: 6, display: 'flex', flexDirection: 'column', gap: 4, minWidth: 220, maxHeight: '70vh', overflowY: 'auto', boxShadow: '0 6px 20px rgba(0,0,0,.35)' }}>
          {nhomXep.map((k, i) => {
            const g = theoKhoa.get(k); if (!g) return null;
            const on = shown[g.key] !== false;
            const cots = cotCuaNhom(g.key);
            const mo = moNhomCot === g.key;
            const dangKeoToi = keoMuc?.loai === 'n' && keoMuc.k !== g.key;
            return (
              <div key={g.key} data-nhom-cot={g.key}>
                <div {...keoProps('n', g.key)} style={{ display: 'flex', alignItems: 'center', gap: 2, borderRadius: 4, outline: dangKeoToi ? '1px dashed var(--line)' : undefined, opacity: keoMuc?.loai === 'n' && keoMuc.k === g.key ? 0.4 : 1 }}>
                  <span title="Kéo để đổi thứ tự nhóm" style={{ cursor: 'grab', color: 'var(--fg-3)', fontSize: 12, padding: '0 2px', userSelect: 'none' }}>⠿</span>
                  <button type="button" onClick={() => toggle(g.key)} title={g.title ?? (on ? 'Bấm để ẩn nhóm' : 'Bấm để hiện nhóm')}
                    style={{
                      flex: 1, padding: '4px 9px', borderRadius: 4, textAlign: 'left',
                      background: on ? band(g.color) ?? 'var(--bg-1)' : 'transparent',
                      border: `1px solid ${on ? g.color ?? 'var(--line)' : 'transparent'}`,
                      color: on ? g.color ?? 'var(--fg-1)' : 'var(--fg-3)',
                      cursor: 'pointer', fontSize: 11, fontFamily: 'var(--font-mono)',
                      textTransform: 'uppercase', letterSpacing: '0.04em', fontWeight: on ? 600 : 400, whiteSpace: 'nowrap',
                    }}>
                    {on ? '✓ ' : '  '}{g.label}
                  </button>
                  {cots.length > 0 && <button type="button" onClick={() => setMoNhomCot(mo ? '' : g.key)} aria-expanded={mo} title={`${cots.length} cột — bấm để ẩn/hiện, ghim, đổi bề ngang, đổi thứ tự từng cột`} style={{ ...nutNho, fontSize: 10, whiteSpace: 'nowrap' }}>{mo ? '▾' : '▸'} {cots.length}</button>}
                  <button type="button" disabled={i === 0} onClick={() => doiViTri('n', g.key, -1)} title="Đưa nhóm lên trước" style={{ ...nutNho, opacity: i === 0 ? 0.3 : 1 }}>↑</button>
                  <button type="button" disabled={i === nhomXep.length - 1} onClick={() => doiViTri('n', g.key, 1)} title="Đưa nhóm ra sau" style={{ ...nutNho, opacity: i === nhomXep.length - 1 ? 0.3 : 1 }}>↓</button>
                </div>
                {mo && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 1, margin: '3px 0 4px 18px', paddingLeft: 6, borderLeft: `2px solid ${g.color ?? 'var(--line)'}` }}>
                    {cots.map((ck, j) => {
                      const c = colTheoKhoa.get(ck)!;
                      return (
                        <div key={ck} data-cot-menu={ck} {...keoProps('c', ck, g.key)} style={{ display: 'flex', alignItems: 'center', gap: 2, fontSize: 11, color: on ? 'var(--fg-2)' : 'var(--fg-3)', opacity: keoMuc?.loai === 'c' && keoMuc.k === ck ? 0.4 : 1 }}>
                          <span title="Kéo để đổi thứ tự cột" style={{ cursor: 'grab', color: 'var(--fg-3)', fontSize: 12, padding: '0 2px', userSelect: 'none' }}>⠿</span>
                          <button type="button" data-nut="an-cot" aria-pressed={!anSet.has(ck)} onClick={() => setAnCot(anSet.has(ck) ? anCot.filter((x) => x !== ck) : [...anCot, ck])}
                            title={anSet.has(ck) ? 'Cột đang ẩn — bấm để hiện' : 'Cột đang hiện — bấm để ẩn'} style={{ ...nutNho, fontSize: 12, color: anSet.has(ck) ? 'var(--fg-3)' : 'var(--fg-1)' }}>{anSet.has(ck) ? '☐' : '☑'}</button>
                          <span title={c.title} style={{ flex: 1, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: 220, textDecoration: anSet.has(ck) ? 'line-through' : undefined, opacity: anSet.has(ck) ? 0.6 : 1 }}>{c.header}</span>
                          {(() => { const dangGhim = visible.slice(0, soGhim).some((x) => x.key === ck);
                            return <button type="button" data-nut="ghim-cot" aria-pressed={dangGhim} disabled={anSet.has(ck)}
                              onClick={() => { const nen = ghimCot ?? visible.slice(0, soGhim).map((x) => x.key); setGhimCot(dangGhim ? nen.filter((x) => x !== ck) : [...nen, ck]); }}
                              title={dangGhim ? 'Cột đang ghim trái (dính khi cuộn ngang) — bấm để thôi ghim' : 'Bấm để ghim cột này sang trái, dính khi cuộn ngang'}
                              style={{ ...nutNho, fontSize: 10, opacity: dangGhim ? 1 : 0.3, filter: dangGhim ? undefined : 'grayscale(1)' }}>📌</button>; })()}
                          {(() => { const vi = visibleKeys.indexOf(ck); const w = rongCot(ck) ?? (vi >= 0 ? cotDo.w[vi] : undefined) ?? (typeof c.width === 'number' ? c.width : undefined);
                            const ghi = (el: HTMLInputElement) => { const v = Math.round(Number(el.value)); if (!v || Math.abs(v - Math.round(w ?? 0)) < 1) return; datRong(ck, Math.max(36, Math.min(1600, v))); };
                            return <input key={`${ck}:${Math.round(w ?? 0)}`} data-nut="rong-cot" type="number" min={36} max={1600} step={10} disabled={vi < 0} defaultValue={w ? Math.round(w) : ''} placeholder="auto"
                              onBlur={(e) => ghi(e.currentTarget)} onKeyDown={(e) => { if (e.key === 'Enter') ghi(e.currentTarget); }} onDoubleClick={() => veMacDinh(ck)}
                              title="Bề ngang cột (px) — gõ số rồi Enter · nhấp đúp để về mặc định"
                              style={{ width: 52, fontSize: 10, fontFamily: 'var(--font-mono)', padding: '1px 3px', background: 'var(--bg-1)', border: '1px solid var(--line)', borderRadius: 3, color: 'var(--fg-2)' }} />; })()}
                          <button type="button" disabled={j === 0} onClick={() => doiViTri('c', ck, -1, g.key)} title="Đưa cột sang trái" style={{ ...nutNho, opacity: j === 0 ? 0.3 : 1 }}>↑</button>
                          <button type="button" disabled={j === cots.length - 1} onClick={() => doiViTri('c', ck, 1, g.key)} title="Đưa cột sang phải" style={{ ...nutNho, opacity: j === cots.length - 1 ? 0.3 : 1 }}>↓</button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
          {(anCot.length > 0 || ghimCot) && <button type="button" data-nut="bo-an-ghim" onClick={() => { setAnCot([]); setGhimCot(undefined); }} title="Hiện lại mọi cột đã ẩn, ghim về mặc định của bảng"
            style={{ marginTop: 2, padding: '3px 9px', borderRadius: 4, border: '1px dashed var(--line)', background: 'transparent', color: 'var(--fg-3)', cursor: 'pointer', fontSize: 11, fontFamily: 'var(--font-mono)', textAlign: 'left' }}>↺ Hiện hết cột · ghim mặc định</button>}
          {coThuTuRieng && <button type="button" onClick={() => setThuTu({})} title="Bỏ thứ tự đã đổi, về thứ tự gốc của bảng"
            style={{ marginTop: 2, padding: '3px 9px', borderRadius: 4, border: '1px dashed var(--line)', background: 'transparent', color: 'var(--fg-3)', cursor: 'pointer', fontSize: 11, fontFamily: 'var(--font-mono)', textAlign: 'left' }}>↺ Thứ tự mặc định</button>}
          {theoTrang && <button type="button" data-nut="ghim-tieu-de" aria-pressed={dinhDau} onClick={() => setDinhDau(!dinhDau)}
            title={dinhDau ? 'Đang ghim: nhãn nhóm + tên cột dính trên cùng khi cuộn xuống — bấm để thôi ghim' : 'Đang thôi ghim: tiêu đề trôi theo bảng — bấm để ghim lại'}
            style={{ marginTop: 4, padding: '6px 9px 3px', borderRadius: 4, border: 0, borderTop: '1px solid var(--line)', background: 'transparent', color: dinhDau ? 'var(--fg-1)' : 'var(--fg-3)', cursor: 'pointer', fontSize: 11, fontFamily: 'var(--font-mono)', textAlign: 'left', whiteSpace: 'nowrap' }}>
            {dinhDau ? '☑' : '☐'} Ghim tiêu đề khi cuộn
          </button>}
        </div>
      </details>
    );
  };

  // Sort — shared multi-column engine (plain click = 1 cột ↑/↓/tắt · Shift+click = thêm cột phụ;
  // persist theo persistKey). Một implementation duy nhất cho mọi bảng — xem useTableSort / SortArrow.
  // Server-side sort: dựng ĐÚNG hình dạng ThSort mà useTableSort trả về, nhưng đọc/ghi qua caller
  // (thường là URL ?sort=key.dir). Nhờ vậy phần vẽ header không phải biết bảng đang sort ở đâu —
  // cùng một mũi tên, cùng một vòng ↑ → ↓ → tắt, cùng Shift+bấm để thêm cột phụ.
  const srvTh = (key: string): ThSort => {
    const spec = serverSort!.spec;
    const idx = spec.findIndex((x) => x.key === key);
    const cur = idx >= 0 ? spec[idx]!.dir : undefined;
    const next = cur === undefined ? 'asc' : cur === 'asc' ? 'desc' : null;
    return {
      idx, dir: idx >= 0 ? spec[idx]!.dir : null, count: spec.length,
      onClick: (e) => {
        if (e.shiftKey) {
          const rest = spec.filter((x) => x.key !== key);
          serverSort!.onChange(next ? [...rest, { key, dir: next }] : rest);
        } else {
          const solo = spec.length === 1 && spec[0]!.key === key;
          const d = solo ? next : 'asc';
          serverSort!.onChange(d ? [{ key, dir: d }] : []);
        }
      },
    };
  };

  const { sorted: sortedGoc, thProps } = useTableSort(shownRows, columns, sliced ? undefined : persistKey, defaultSort);
  const sortedGhim = useMemo(() => {
    if (!ghimDau) return sortedGoc;
    const dau: [T, number][] = [], sau: T[] = [];
    for (const r of sortedGoc) { const v = ghimDau(r); if (v != null && Number.isFinite(v)) dau.push([r, v]); else sau.push(r); }
    return dau.length ? [...dau.sort((a, b) => b[1] - a[1]).map(([r]) => r), ...sau] : sortedGoc;
  }, [sortedGoc, ghimDau]);
  const sortedRows = useMemo(() => (cum ? giuCum(sortedGhim, cum) : sortedGhim), [sortedGhim, cum]);
  // Cắt trang sau cùng: lọc → sắp xếp → cắt. Đổi bộ lọc thì về trang 1, không thì đứng ở trang 5 của
  // tập cũ rồi thấy rỗng.
  const paged = usePaged(sortedRows, pageSize ?? Math.max(sortedRows.length, 1));
  const { setPage } = paged;
  useEffect(() => { setPage((o) => (o === 0 ? o : 0)); }, [q, activeFilters.length, rows.length, setPage]);
  const pageRows = pageSize ? paged.pageItems : sortedRows;
  const viTriDong = useMemo(() => new Map(pageRows.map((r, i) => [r, i] as const)), [pageRows]);   // chỉ số gốc của dòng khi vẽ theo nhóm
  // xếp một tập dòng (đã lọc + sắp) thành cây: { dòng, cấp, số dòng con cháu } theo thứ tự duyệt sâu, chỉ đi vào nhánh đang mở
  const cayHoa = (rs: T[]): { row: T; sau: number; con: number }[] => {
    if (!tree) return rs.map((row) => ({ row, sau: 0, con: 0 }));
    const khoa = (r: T) => getRowKey(r, viTriDong.get(r) ?? 0);
    const co = new Set(rs.map(khoa)), conCua = new Map<string, T[]>(), goc: T[] = [];
    for (const r of rs) { const p = tree.parent(r); if (p != null && p !== khoa(r) && co.has(p)) { const a = conCua.get(p); if (a) a.push(r); else conCua.set(p, [r]); } else goc.push(r); }
    const daDi = new Set<string>(), out: { row: T; sau: number; con: number }[] = [];
    const dem = (k: string, seen = new Set<string>()): number => (seen.has(k) ? 0 : (seen.add(k), (conCua.get(k) ?? []).reduce((a, x) => a + 1 + dem(khoa(x), seen), 0)));
    const di = (r: T, sau: number) => { const k = khoa(r); if (daDi.has(k)) return; daDi.add(k); const ds = conCua.get(k) ?? [];
      out.push({ row: r, sau, con: ds.length ? dem(k) : 0 }); if (ds.length && tree.open.has(k)) ds.forEach((x) => di(x, sau + 1)); };
    goc.forEach((r) => di(r, 0));
    return out;
  };

  // Ô ghim phải có nền ĐỤC, không thì cột cuộn phía dưới nhìn xuyên qua thành chữ chồng chữ.
  // ghim(i): cột i có ghim không + mép trái. Cột ≥ 2 cần bề rộng đo (cotDo) — chưa đo xong thì chỉ ghim cột đầu.
  // Ghim theo CỘT chứ không theo số: người đổi thứ tự nhóm thì chỉ ghim phần đầu còn là cột ghim gốc (không ghim nhầm cột vừa kéo lên).
  const soGhimGoc = stickyCols ?? (stickyFirst ? 1 : 0);
  const soGhim = useMemo(() => {
    if (ghimCot) { let n = 0; while (n < visible.length && ghimCot.includes(visible[n]!.key)) n++; return n; }
    if (colsXep === columns && !anCot.length) return soGhimGoc;
    const goc = new Set(columns.filter((c) => !c.group || shown[c.group] !== false).slice(0, soGhimGoc).map((c) => c.key));
    let n = 0; while (n < visible.length && goc.has(visible[n]!.key)) n++;
    return Math.max(Math.min(1, soGhimGoc), n);
  }, [colsXep, columns, soGhimGoc, shown, visible, ghimCot, anCot.length]);
  // TRẦN VÙNG GHIM (anh 24/11/2026, etp2 Thiết lập ghim Camp + Vấn đề + 7 ngày: "sticky hết các khối này thì xem được à?"): tổng bề ngang các cột ghim
  // không quá TRAN_GHIM khung cuộn — cột ghim nào vượt trần thì trôi như cột thường (bên gọi đặt stickyCols lớn, hay người ghim thêm trong menu, đều qua đây)
  // HÀM chứ không phải hằng: thanRef / cotDo khai ở dưới (đọc ngay lúc này = lỗi TDZ "Cannot access before initialization", trang vỡ 24/11/2026)
  const soGhimThat = () => {
    const rongKhungCuon = thanRef.current?.clientWidth || (typeof window !== 'undefined' ? window.innerWidth : 0);
    if (soGhim <= 1 || cotDo.w.length < soGhim || !rongKhungCuon) return soGhim;
    let n = 1, tong = cotDo.w[0]!;
    while (n < soGhim && tong + cotDo.w[n]! <= rongKhungCuon * (hep ? TRAN_GHIM_HEP : TRAN_GHIM)) { tong += cotDo.w[n]!; n++; }
    return n;
  };
  const ghim = (i: number): { left: number; cuoi: boolean } | null => {
    const soGhimHien = soGhimThat();
    if (i < 0 || i >= soGhimHien) return null;
    if (i === 0) return { left: 0, cuoi: soGhimHien === 1 || cotDo.w.length < soGhimHien };
    if (cotDo.w.length < soGhimHien) return null;
    let left = 0; for (let k = 0; k < i; k++) left += cotDo.w[k]!;
    return { left, cuoi: i === soGhimHien - 1 };
  };
  const stick = (i: number, head: boolean): CSSProperties => {
    const g = ghim(i);
    // ô ghim thân bảng: nền đặc lấy từ biến --dt-row-bg nếu rowStyle của dòng đặt (dòng đang được tô), không thì nền thường
    return g ? { position: 'sticky', left: g.left, zIndex: head ? 3 : 2, background: head ? 'var(--bg-2)' : 'var(--dt-row-bg, var(--bg-1))',
        boxShadow: g.cuoi ? '1px 0 0 var(--line)' : undefined, ...(i === 0 ? { maxWidth: hep ? STICKY_MAX_HEP : STICKY_MAX } : {}), overflow: 'hidden', textOverflow: 'ellipsis' } : {};
  };
  // bảng bề rộng cố định (table-layout:fixed — đã kéo cột / fixedLayout): ô nào cũng cắt phần tràn, không thì chữ dài đè sang cột bên cạnh (anh 26/10/2026)
  // TRONG Ô WIDGET (chưa bấm "+n cột", bảng không giuCot): bỏ bề ngang đã lưu / tự chốt, chia cột theo nội dung (table-layout:auto, ô nowrap) → bảng
  // không vừa thì TRÀN, và hiệu ứng đo bên dưới ẩn bớt cột cho tới khi vừa. Trước đây bề ngang chốt + co theo tỉ lệ ép mọi cột còn 1-2 ký tự mà
  // không tràn, nên không cột nào bị ẩn (bảng Website ô 827 px, anh 20/11/2026).
  const oGon = trongO && !giuCot && !hienHet;
  const coDinh = !oGon && (!!fixedLayout || Object.keys(rong).length > 0);
  // co theo tỉ lệ: tổng bề ngang cột (đã lưu + mặc định) lớn hơn khung → nhân mọi bề ngang đã lưu với khung/tổng; lúc đang kéo thì không co (tay nắm phải theo chuột)
  // Đang kéo: cột đang kéo giữ đúng v, các cột khác co theo (khung − tongKhac − v) / (tongLuu − v) — bảng không bung quá khung, tay nắm theo chuột (góp ý #giao-20261119T0858-chuyen-8zd2)
  const hienRef = useRef<(r: Record<string, number>, keo: string | null) => Record<string, number>>(() => ({}));
  hienRef.current = (r, keo) => {
    const tongLuu = visible.reduce((s, c) => s + (r[c.key] ?? 0), 0);   // phần co được (cột đã lưu bề ngang)
    const tongKhac = visible.reduce((s, c) => s + (r[c.key] != null ? 0 : typeof c.width === 'number' ? c.width : RONG_MAC_DINH), 0);
    const v = keo != null && r[keo] != null ? r[keo] : 0;
    const coDuoc = tongLuu - v;
    const heSo = !cuonNgang && !hep && khung > 0 && coDuoc > 0 && tongLuu + tongKhac > khung ? Math.max(0.1, (khung - tongKhac - v) / coDuoc) : 1;
    const out: Record<string, number> = {};
    for (const c of visible) { const x = r[c.key]; if (x != null) out[c.key] = c.key === keo ? x : Math.max(Math.floor(x * heSo * 100) / 100, Math.min(x, SAN_CO)); }
    return out;
  };
  const hien = hienRef.current(rong, dangKeo);
  // người ĐÃ kéo cột (bản tự chốt lúc vẽ đầu không tính) → mới có gì để ↺ đưa về
  const daKeoTay = Object.keys(rong).length > 0 && tuChotRef.current == null;
  const rongCot = (k: string): number | undefined => (oGon ? undefined : hien[k]);
  // bề ngang VẼ của một cột — MỘT chỗ cho ô thân, ô tiêu đề và <colgroup>: bảng fixed mà cột không khai width → RONG_MAC_DINH.
  // Trước chỉ ô thân có mặc định; colgroup (hàng nhãn nhóm) để trống → table-layout:fixed ép cột về 0px, chữ nhóm đè lên nhau (etp2 #1814, Thiết lập: nhóm Hôm nay / Hôm qua)
  const rongVe = (c: DataColumn<T>): number | string | undefined => rongCot(c.key) ?? c.width ?? (coDinh ? RONG_MAC_DINH : undefined);
  const cellStyle = (c: DataColumn<T>, extra?: CSSProperties, i = -1): CSSProperties => {
    const g = c.group ? groupMeta.get(c.group) : undefined;
    // bảng đã chuyển fixed (đã kéo cột) mà cột này chưa có bề ngang (cột MỚI thêm sau lần kéo) → bề ngang mặc định, không thì table-layout:fixed
    // dồn hết chỗ cho các cột đã chốt và cột mới bị ép còn 0px — biến mất (etp cột Luật, anh 27/10/2026 "ko có cột Luật nào")
    return { ...baseCell, textAlign: c.align ?? 'right', width: rongVe(c), ...(rong[c.key] && !oGon ? { maxWidth: rongCot(c.key) } : {}), ...(coDinh ? { overflow: 'hidden', textOverflow: 'ellipsis' } : {}), background: bandSoft(g?.color), ...stick(i, false), ...extra };
  };
  const headStyle = (c: DataColumn<T>, i = 0): CSSProperties => {
    const g = c.group ? groupMeta.get(c.group) : undefined;
    return { ...baseHead, textAlign: c.headerAlign ?? c.align ?? 'right', width: rongVe(c),
      color: g?.color ?? 'var(--fg-3)',
      // nền = lớp ĐỤC + lớp màu nhóm (trong suốt) chồng lên, để hàng cuộn qua không lộ xuyên
      backgroundColor: 'var(--bg-2)',
      backgroundImage: g?.color ? `linear-gradient(${band(g.color)}, ${band(g.color)})` : undefined,
      borderLeft: i ? '1px solid var(--line)' : undefined,
      position: 'sticky', top: 0, zIndex: ghim(i) ? 4 : 3,
      ...(ghim(i) ? { left: ghim(i)!.left, ...(i === 0 ? { maxWidth: hep ? STICKY_MAX_HEP : STICKY_MAX } : {}), overflow: 'hidden', boxShadow: ghim(i)!.cuoi ? '1px 0 0 var(--line), 0 1px 0 var(--line)' : '0 1px 0 var(--line)' } : { boxShadow: '0 1px 0 var(--line)' }) };
  };

  const pager = pageSize ? (
    <Pager page={paged.page} pageCount={paged.pageCount} total={paged.total} pageSize={paged.pageSize} onPage={paged.setPage} />
  ) : null;

  // ── CUỘN THEO TRANG (mặc định, hopCuon=false) ── học bảng Content của Ethopex (22/10/2026): một thanh cuộn (khung cuộn của trang), hàng tiêu đề
  // là bảng RIÊNG nằm trong khối dính mép trên (position:sticky không dính theo trang được khi nằm trong hộp overflow-x của thân bảng), cuộn ngang
  // đồng bộ với thân bảng; bề rộng cột lấy từ hàng tiêu đề ẩn trong thân bảng (đo bằng ResizeObserver) → hai bảng luôn thẳng cột.
  // DÒNG NHÓM (groupBy / cột gom): một hàm vẽ cho cả thân bảng lẫn bản DÍNH trong khối tiêu đề (anh 29/10/2026 etp #1485 "sticky dòng phim khi scroll xuống")
  const cacNhom = cotGom ? gomNhom(pageRows, cotGom) : [{ v: '', rows: pageRows }];
  const gapNhom = (v: string) => (tree && groupBy ? !tree.open.has(`g:${v}`) : dongNhom.includes(v));
  const dongNhomTr = (nh: { v: string; rows: T[] }, dinh = false) => {
    const gap = gapNhom(nh.v);
    // TÊN NHÓM TRÀN SANG các cột liền sau không có số tổng (anh 29/10/2026 etp "dòng tên phim thì gộp với cột trạng thái + tuổi cho rộng ra"): ô đầu colSpan tới cột có total đầu tiên
    // tên được nới ba cột gộp tới 600px rồi mới cắt … (thử width:0 thì cột Phim co về bề rộng mã camp → tên còn hẹp hơn trước, 29/10/2026)
    // cột CÓ hàm tổng nhưng trả trống cho đúng nhóm này cũng là chỗ trống → tên tràn qua luôn (etp2 #1823 anh 24/11/2026 "tận dụng không gian này để mở rộng tên phim": ô TT dòng phim trống vì đồng hồ sản xuất tạm ẩn mà tên vẫn bị cắt)
    const tongNhom = visible.map((c, ci) => (ci > 0 && c.total ? c.total(nh.rows) : null));
    let gop = 1; while (gop < visible.length && (tongNhom[gop] == null || tongNhom[gop] === false)) gop++;
    // cột totalVaoTen: gộp nốt cột đó vào ô tên, ô tổng của nó đứng mép phải ô gộp (etp2 #2059)
    const duoi = gop < visible.length && visible[gop]!.totalVaoTen ? tongNhom[gop++] : null;
    const doiNhom = () => (tree && groupBy ? tree.onOpen([`g:${nh.v}`], gap) : setDongNhom((d) => (gap ? d.filter((x) => x !== nh.v) : [...d, nh.v])));
    return <tr key={`g:${nh.v}`} className={dinh ? 'dt-nhom dt-nhom-dinh' : 'dt-nhom'} data-nhom={dinh ? undefined : nh.v} onClick={doiNhom} style={{ cursor: 'pointer', background: 'var(--bg-2)' }}>
      {visible.map((c, ci) => (ci > 0 && ci < gop ? null :
        <td key={c.key} colSpan={ci === 0 && gop > 1 ? gop : undefined} style={{ ...cellStyle(c, { fontWeight: 700, background: 'var(--bg-2)', ...(ci === 0 ? { textAlign: 'left', color: 'var(--fg-1)' } : {}) }, ci), ...(ci === 0 && gop > 1 ? { width: undefined, maxWidth: undefined } : {}) }}>
          {ci === 0 ? ((x: ReactNode) => (duoi != null ? <div data-nhom-duoi style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }}><div style={{ flex: 1, minWidth: 0, maxWidth: 600, overflow: 'hidden', display: 'flex' }}>{x}</div><div style={{ flex: 'none', marginLeft: 'auto' }}>{duoi}</div></div>
            : gop > 1 ? <div style={{ maxWidth: 600, overflow: 'hidden' }}>{x}</div> : x))(groupBy?.label ? <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, maxWidth: '100%', flex: 1, minWidth: 0 }}><span style={{ width: 12, flex: 'none', color: 'var(--fg-3)' }}>{gap ? '▸' : '▾'}</span>{groupBy.label(nh.v, nh.rows)}</span>
            : <>{gap ? '▸' : '▾'} {nh.v} <span style={{ color: 'var(--fg-3)', fontWeight: 400 }}>· {nh.rows.length}</span></>) : tongNhom[ci]}
        </td>
      ))}
    </tr>;
  };
  const theoTrang = !hopCuon && !hideHeader;
  const thanRef = useRef<HTMLDivElement>(null), dauRef = useRef<HTMLDivElement>(null), bangRef = useRef<HTMLTableElement>(null), doRef = useRef<HTMLTableSectionElement>(null);
  const [cotDo, setCotDo] = useState<{ w: number[]; bang: number; cao: number }>({ w: [], bang: 0, cao: 0 });
  const [dinhTren, setDinhTren] = useState(0);
  const [leDuoi, setLeDuoi] = useState(0);   // lề dưới của khung cuộn (main.main 56px máy tính) — thanh trang dính sát MÉP, không nổi giữa chừng
  // KHUNG THẤP (góp ý #1721): bảng nằm trong khung cuộn thấp (widget nhúng trên /home cao ~250px) — tiêu đề dính trên + chân dính dưới (dòng tổng + thanh trang) chiếm gần hết
  // khung, đè lên chính các dòng dữ liệu. Khung cuộn thấp hơn KHUNG_DINH_MIN thì KHÔNG dính: tiêu đề, dòng tổng, thanh trang nằm đúng chỗ trong dòng chảy của bảng.
  const [khungThap, setKhungThap] = useState(false);
  useEffect(() => {
    if (!theoTrang || effView !== 'table') return;
    const doNgay = () => {
      const th = doRef.current ? Array.from(doRef.current.querySelectorAll('tr:last-child > th')) : [];   // hàng tiêu đề cột (hàng nhãn nhóm nếu có nằm trên, ô gộp — không đo)
      const w = th.map((x) => x.getBoundingClientRect().width), bang = bangRef.current?.getBoundingClientRect().width ?? 0, cao = doRef.current?.getBoundingClientRect().height ?? 0;
      setCotDo((o) => (o.bang === bang && o.cao === cao && o.w.length === w.length && o.w.every((v, i) => Math.abs(v - w[i]!) < 0.5) ? o : { w, bang, cao }));
      // thanh tab / thanh dính của TRANG (cùng khung cuộn, nằm trên bảng) đang dính mép trên → tiêu đề bảng dính ngay dưới nó, không chui xuống dưới
      let sc: HTMLElement | null = thanRef.current?.parentElement ?? null;
      while (sc && !/(auto|scroll)/.test(getComputedStyle(sc).overflowY)) sc = sc.parentElement;
      let tren = 0;
      if (sc && thanRef.current) for (const el of Array.from(sc.querySelectorAll<HTMLElement>('[data-comp="ui.Tabs"],[data-comp="ui.StickyBar"]'))) {
        const cs = getComputedStyle(el); if (!dinhDo.has(el)) { dinhDo.add(el); ro.observe(el); }   // thanh dính đổi cao (etp: dải số gọn hiện khi cuộn qua hero) → đo lại
        if (cs.position === 'sticky' && !el.contains(thanRef.current) && (el.compareDocumentPosition(thanRef.current) & Node.DOCUMENT_POSITION_FOLLOWING)) tren = Math.max(tren, (parseFloat(cs.top) || 0) + el.getBoundingClientRect().height);
      }
      // không có thanh dính nào phía trên: sticky tính từ mép trong lề đệm của khung cuộn → top:0 chừa một dải paddingTop lộ thân bảng; kéo ngược đúng bằng lề cho tiêu đề sát mép (#1658)
      if (tren === 0 && sc) tren = -(parseFloat(getComputedStyle(sc).paddingTop) || 0);
      setDinhTren((o) => (Math.abs(o - tren) < 0.5 ? o : tren));
      const le = sc ? parseFloat(getComputedStyle(sc).paddingBottom) || 0 : 0;
      setLeDuoi((o) => (Math.abs(o - le) < 0.5 ? o : le));
      const caoKhung = sc ? sc.clientHeight : window.innerHeight;
      // NHÚNG (iframe, vd widget Lượt chạy kỹ sư trên mos2 /home — góp ý #giao-20261120T0708-chuyen-gdp4): khung nhúng cao theo nội dung, trang ngoài mới là chỗ cuộn
      // → đo innerHeight ra "cao" nhưng người xem chỉ thấy một khe thấp; không có khung cuộn riêng trong trang nhúng thì coi là khung thấp, thôi dính.
      let nhung = false; try { nhung = window.self !== window.top; } catch { nhung = true; }
      // chỉ đặt khi đổi: đặt trần lúc hydrate để lại cập nhật kẹt làn Idle, treo lệnh chuyển màn (góp ý #giao-20261120T1231-chuyen-oaoy)
      const thap = (nhung && !sc) || (caoKhung > 0 && caoKhung < KHUNG_DINH_MIN);
      setKhungThap((o) => (o === thap ? o : thap));
    };
    const ro = new ResizeObserver(() => doNgay()), dinhDo = new Set<HTMLElement>();
    doNgay();
    if (bangRef.current) ro.observe(bangRef.current);
    if (doRef.current) ro.observe(doRef.current);
    { let k: HTMLElement | null = thanRef.current?.parentElement ?? null; while (k && !/(auto|scroll)/.test(getComputedStyle(k).overflowY)) k = k.parentElement; if (k) ro.observe(k); }   // khung cuộn đổi cao (kéo giãn widget) → đo lại khungThap
    window.addEventListener('resize', doNgay);
    return () => { ro.disconnect(); window.removeEventListener('resize', doNgay); };
  }, [theoTrang, effView, visible.length, rong, pageRows.length]);
  // khung chứa bảng (cha của <table>) — đo bề ngang để co cột đã lưu theo tỉ lệ khi màn hẹp hơn tổng (rongCot)
  useEffect(() => {
    const cha = bangRef.current?.parentElement; if (!cha || !coDinh) return;
    const doKhung = () => { const w = cha.clientWidth; setKhung((o) => (Math.abs(o - w) < 0.5 ? o : w)); };
    const ro = new ResizeObserver(doKhung); ro.observe(cha); doKhung();
    return () => ro.disconnect();
  }, [coDinh, effView]);
  // KHOÁ BỀ RỘNG LÀM MẶC ĐỊNH (góp ý #giao-20261119T1724-chuyen-e09q; trước đó #giao-20261119T0917-chuyen-n7dt chỉ chốt khi bảng tràn khung):
  // chưa kéo cột lần nào → table-layout auto chia cột theo NỘI DUNG → mỗi lần vẽ lại (sang trang, lọc, dữ liệu làm tươi) các cột nhảy bề ngang.
  // Lần vẽ đầu CÓ DỮ LIỆU: chốt bề ngang đang hiện của mọi cột vào `rong` (KHÔNG ghi localStorage) → bảng chuyển fixed, bề ngang đứng yên; bảng
  // tràn khung thì hienRef co theo tỉ lệ như sau khi kéo. Đổi bộ cột (ẩn / hiện / thêm cột) mà bề ngang là bản TỰ CHỐT → bỏ chốt, đo lại theo bộ mới.
  // Bản đã lưu từ lần kéo tay (docRongCot) luôn thắng: setRong dạng hàm chỉ ghi khi `rong` còn trống.
  const boCot = visibleKeys.join('|');
  useEffect(() => {
    if (tuChotRef.current != null && tuChotRef.current !== boCot && !dangKeo) { tuChotRef.current = null; setRong((r) => (Object.keys(r).length ? {} : r)); return; }
    if (coDinh || oGon || effView !== 'table' || pageRows.length === 0) return;
    const bang = bangRef.current; if (!bang) return;
    const hangs = bang.querySelectorAll('thead tr'); const hang = hangs[hangs.length - 1]; if (!hang) return;
    const chot: Record<string, number> = {};
    Array.from(hang.children).forEach((x, i) => { const k = visibleKeys[i]; if (k) chot[k] = Math.round((x as HTMLElement).getBoundingClientRect().width * 100) / 100; });
    if (!Object.values(chot).some((v) => v > 0)) return;   // bảng đang ẩn (tab khác, display:none) → chưa đo được, đợi lần vẽ sau
    tuChotRef.current = boCot;
    setRong((r) => { if (Object.keys(r).length) { tuChotRef.current = null; return r; } const ks = Object.keys(chot); return ks.length === Object.keys(r).length && ks.every((k) => r[k] === chot[k]) ? r : chot; });   // r có sẵn = bản kéo tay đã lưu → không phải tự chốt
    // KHAI ĐIỀU KIỆN CHẠY (góp ý #giao-20261120T1141-chuyen-ie76): trước đây chạy sau MỌI lần vẽ → đo + đặt lại trạng thái liên tục, bỏ đói lệnh chuyển trang
  }, [boCot, coDinh, oGon, effView, pageRows.length, dangKeo]);   // eslint-disable-line react-hooks/exhaustive-deps
  // NHÓM DÍNH: dòng nhóm đã cuộn qua mép dưới khối tiêu đề mà nhóm vẫn còn dòng dưới → chép dòng nhóm đó vào khối tiêu đề dính (thân bảng nằm trong
  // hộp overflow-x nên position:sticky của chính <tr> không dính theo trang được — cùng lý do tiêu đề là bảng riêng)
  const [nhomDinh, setNhomDinh] = useState<string | null>(null);
  const nhomDinhRef = useRef<string | null>(null); nhomDinhRef.current = nhomDinh;
  const gapNhomRef = useRef(gapNhom); gapNhomRef.current = gapNhom;
  const coGom = !!cotGom;
  useEffect(() => {
    if (!theoTrang || effView !== 'table' || !coGom || !dinhDau) { setNhomDinh((o) => (o === null ? o : null)); return; }
    const gapNhom = (v: string) => gapNhomRef.current(v);
    let sc: HTMLElement | null = thanRef.current?.parentElement ?? null;
    while (sc && !/(auto|scroll)/.test(getComputedStyle(sc).overflowY)) sc = sc.parentElement;
    const nguon: HTMLElement | Window = sc ?? window;
    let hen = 0;
    const xet = () => {
      hen = 0;
      const day = dauRef.current?.querySelector('thead')?.getBoundingClientRect().bottom, bang = bangRef.current;   // đo mép dưới hàng tiêu đề (không tính dòng nhóm đang dính)
      if (day == null || !bang) return;
      let v: string | null = null, cuoi: HTMLTableRowElement | null = null, truoc: HTMLTableRowElement | null = null;
      // ngưỡng = mép dưới tiêu đề + NỬA cao dòng nhóm: bản dính tự che dải [day, day + cao dòng] → dòng nhóm kế chui quá nửa dưới bản dính thì đổi sang nó,
      // không để bản dính ghi phim cũ trong khi camp bên dưới đã là của phim mới (etp #1485 rà lại 19/11/2026: cuộn vào Atravesando mà trên đầu vẫn ghi "#0")
      // CHỐNG GIẬT (anh 19/11/2026 "Màn hình cứ giật giật" · etp2 #1713 20/11/2026 "sticky của phim cứ giật giật hiện/ẩn liên tục"): bản dính KHÔNG chiếm chỗ trong
      // dòng chảy nữa — useLayoutEffect "BẢN DÍNH KHÔNG CHIẾM CHỖ" bên dưới kéo thân bảng lên đúng cao bản dính → thân không xê dịch khi bản dính hiện/ẩn, đo thẳng không trừ gì.
      const lech = 0;
      for (const tr of Array.from(bang.querySelectorAll<HTMLTableRowElement>('tr.dt-nhom[data-nhom]'))) { const r = tr.getBoundingClientRect(); if (r.top - lech < day + r.height / 2) { truoc = cuoi; v = tr.dataset.nhom ?? null; cuoi = tr; } else break; }
      // KHÔNG TẮT GIỮA HAI PHIM (etp2 #1860): dòng phim kế qua ngưỡng nửa dòng nhưng chưa chạm mép tiêu đề → giữ PHIM TRƯỚC (đo trước sửa: scroll 1590–1614 bản dính tắt hẳn
      // rồi hiện lại = giật mỗi lần qua ranh giới phim); chỉ phim ĐẦU (không có phim trước) mới để trống như luật "không hiện 2 dải nhóm" bên dưới
      if (cuoi && truoc && cuoi.getBoundingClientRect().top - lech >= day - 1) { v = truoc.dataset.nhom ?? null; cuoi = truoc; }
      if (v != null && (gapNhom(v) || bang.getBoundingClientRect().bottom - lech <= day + (cuoi?.getBoundingClientRect().height ?? 0))) v = null;   // nhóm gập hoặc bảng đã cuộn hết
      // KHÔNG HIỆN 2 DẢI NHÓM (anh 19/11/2026 "sao lại có 2 nhóm?!"): dòng nhóm thật vẫn nằm NGUYÊN dưới tiêu đề (chưa bị cuộn khuất) thì không chép lên khối dính —
      // trước đây dòng nhóm đầu ngay dưới tiêu đề (top = mép dưới tiêu đề) vẫn qua ngưỡng + nửa dòng → bản dính + dòng thật = hai dải giống hệt nhau
      if (v != null && cuoi && cuoi.getBoundingClientRect().top - lech >= day - 1) v = null;
      // DÍNH CÙNG KHUNG (etp2 #1860 anh 25/11/2026 "Sticky tên phim cứ giật giật khi kéo xuống"): trước đây xét hoãn sang requestAnimationFrame rồi setState để React vẽ
      // ở khung SAU → dòng phim thật đã chui dưới tiêu đề một khung, bản dính mới bật về (đo: dòng thật top 215, bản dính bật về 219 dưới mép 220) — mỗi lần đổi phim là một cú giật.
      // Gốc là TRỄ KHUNG: xét ngay trong sự kiện cuộn (trình duyệt phát scroll đúng một lần mỗi khung) và flushSync để bản dính vẽ cùng khung với vị trí cuộn mới.
      if (nhomDinhRef.current !== v) { nhomDinhRef.current = v; flushSync(() => setNhomDinh(v)); }
    };
    const nghe = () => { if (hen) { cancelAnimationFrame(hen); hen = 0; } xet(); };
    nguon.addEventListener('scroll', nghe, { passive: true }); window.addEventListener('resize', nghe); hen = requestAnimationFrame(xet);   // lần đầu ngoài effect (flushSync không gọi được trong effect)
    return () => { nguon.removeEventListener('scroll', nghe); window.removeEventListener('resize', nghe); if (hen) cancelAnimationFrame(hen); };
  }, [theoTrang, effView, coGom, pageRows, visible.length, dinhDau]);   // chỉ gắn lại khi bảng / dòng đổi — cuộn đã có bộ nghe riêng (góp ý #giao-20261120T1141-chuyen-ie76)
  const nhDinh = nhomDinh != null ? cacNhom.find((x) => x.v === nhomDinh) : undefined;
  // BẢN DÍNH KHÔNG CHIẾM CHỖ (etp2 #1713 anh 20/11/2026, đáy Cây camp): bản dính dòng nhóm nằm trong khối tiêu đề .dt-dau (phần tử sticky vẫn chiếm chỗ) → hiện là đẩy
  // thân bảng xuống một dòng. Hai hệ quả cùng gốc: (1) trang dài/ngắn một dòng → ở đáy trình duyệt kẹp vị trí cuộn; (2) neo cuộn (scroll anchoring) của trình duyệt
  // bù đúng một dòng vào vị trí cuộn → đo lại thấy khác → gỡ/hiện… (đo: scrollTop 4952 ↔ 5006 mỗi khung, 36 lần đổi / giây khi đứng yên ở đáy). Gốc là CHIẾM CHỖ:
  // kéo thân bảng lên đúng cao bản dính (cùng chỗ đã kéo lên cao hàng tiêu đề) trước khi trình duyệt vẽ → thân và tổng chiều cao trang không đổi, bản dính phủ lên dòng dưới nó.
  useLayoutEffect(() => {
    const b = bangRef.current;
    if (!b || !theoTrang) return;
    const h = dauRef.current?.querySelector<HTMLTableRowElement>('tr.dt-nhom-dinh')?.getBoundingClientRect().height ?? 0;
    const mt = `${-(cotDo.cao || 0) - h}px`;
    if (b.style.marginTop !== mt) b.style.marginTop = mt;
  });
  // hàng tiêu đề: dao=true là bản bấm được (sort / lọc / kéo giãn); dao=false là bản ĐO bề rộng nằm ẩn trong thân bảng (cùng nội dung, không tay cầm)
  // hàng nhãn nhóm (groupHeader): dải cột liền nhau cùng group → một ô colSpan; cột không nhóm → ô trống
  const hangNhom = () => {
    if (!groupHeader) return null;
    // NHÃN NHÓM CHỒNG NHAU (etp2 Thiết lập, anh 24/11/2026): (1) dải nhóm vắt qua ranh cột ghim → tách đôi tại ranh, phần trong vùng ghim dính theo cột của nó
    // (trước chỉ ô đầu dính → cuộn ngang, nhãn nhóm của cột ghim trôi đi còn nhãn nhóm sau chui vào trên cột ghim); (2) nhãn dài hơn dải → cắt … trong dải, hover đọc đủ
    // (trước nowrap tràn đè lên nhãn dải bên cạnh: "HÔM NAY (ĐANG CHẠY)" đè "HÔM QUA")
    const dai: { g?: string; n: number; i: number }[] = [];
    const soGhimHien = soGhimThat();
    visible.forEach((c, i) => { const d = dai[dai.length - 1]; if (d && d.g === c.group && (i < soGhimHien) === (d.i < soGhimHien)) d.n++; else dai.push({ g: c.group, n: 1, i }); });
    return (
      <tr>
        {dai.map((d) => { const g = d.g ? groupMeta.get(d.g) : undefined, gh = ghim(d.i), cuoi = gh && d.i + d.n >= soGhimHien; return (
          <th key={`${d.g ?? '-'}:${d.i}`} colSpan={d.n} style={{ ...baseHead, textAlign: 'center', color: g?.color ?? 'var(--fg-2)', fontWeight: 700, backgroundColor: 'var(--bg-2)',
            backgroundImage: g?.color ? `linear-gradient(${band(g.color)}, ${band(g.color)})` : undefined, borderLeft: d.i ? '1px solid var(--line)' : undefined,
            borderBottom: g ? `2px solid ${g.color ?? 'var(--line)'}` : undefined, overflow: 'hidden', textOverflow: 'ellipsis',
            ...(gh ? { position: 'sticky', left: gh.left, zIndex: 4, ...(cuoi ? { boxShadow: '1px 0 0 var(--line)' } : {}) } : {}) }} title={[g?.label, g?.title].filter(Boolean).join(' — ') || undefined}>{g?.label ?? ''}</th>
        ); })}
      </tr>
    );
  };
  const hangDau = (dao: boolean) => (
<tr aria-hidden={dao ? undefined : true}>
              {visible.map((c, ci) => {
                // sliced + serverSort = vẫn sắp xếp được, chỉ là việc sắp chạy ở server trên TOÀN tập.
                const sortable = !!c.sortValue && (!sliced || !!serverSort);
                const ts = !sortable ? null : (serverSort ? srvTh(c.key) : thProps(c.key));
                const dir = ts && ts.idx >= 0 ? ts.dir : null;   // CHỈ in mũi tên khi đang asc/desc; tắt = không in gì (yêu cầu)
                const cf = colFilters[c.key];
                const filtering = !!cf && (isNullaryOp(cf.op) || cf.val.trim() !== '');
                const searchOpen = searchCol === c.key;
                // nút hover neo DƯỚI ô tiêu đề (bang.css .dt-th-actions fixed) — không đè tên cột
                const datNutDuoi = (e: ReactMouseEvent<HTMLTableCellElement>) => neoNutDuoi(e.currentTarget);
                // Header kiểu Adminer: hover tên cột → hiện 2 nút (sắp xếp + lọc). Mũi tên sort chỉ hiện khi
                // đang bật; cột đang lọc có cờ ⚑. Nút nằm trong .dt-th-actions (CSS ẩn, hover mới hiện).
                return (
                  <th key={c.key} className="dt-th" style={{ ...headStyle(c, ci), userSelect: 'none', ...(dao && theoTrang && cotDo.w[ci] ? { width: cotDo.w[ci], minWidth: cotDo.w[ci], maxWidth: cotDo.w[ci], boxSizing: 'border-box' } : {}) }}   /* KHÔNG đặt position ở đây: headStyle đang cho sticky (ghim tiêu đề + cột đầu), ghi relative sau spread là vứt sạch. */ title={c.title}
                      onMouseEnter={datNutDuoi} onMouseMove={datNutDuoi}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3, maxWidth: '100%' }}>
                      <span className="dt-th-name" onClick={dao && ts ? ts.onClick : undefined}
                            title={sortable ? `${c.title ? c.title + ' · ' : ''}bấm để sắp xếp (↑/↓/tắt) · Shift+bấm = thêm cột phụ` : undefined}
                            style={{ cursor: sortable ? 'pointer' : 'default', overflow: 'hidden', textOverflow: 'ellipsis', minWidth: 0 }}>
                        {c.header}
                      </span>
                      {dir && (
                        <span aria-hidden style={{ color: 'var(--accent)', fontSize: 9, whiteSpace: 'nowrap' }}>
                          {dir === 'asc' ? '▲' : '▼'}{ts!.count > 1 && <sup style={{ fontSize: 7, fontWeight: 700 }}>{ts!.idx + 1}</sup>}
                        </span>
                      )}
                      {filtering && <span aria-hidden title="đang lọc cột này" style={{ fontSize: 9, color: 'var(--accent)' }}>⚑</span>}
                      {dao && sortable && (
                        <span className="dt-th-actions" style={searchOpen ? { opacity: 1, pointerEvents: 'auto' } : undefined}>
                          <button type="button" title="Sắp xếp (↑ / ↓ / tắt)" onClick={ts!.onClick}>↕</button>
                          <button type="button" title="Lọc cột" aria-label="Lọc cột"
                                  ref={searchOpen ? searchAnchor : undefined}
                                  onClick={() => setSearchCol(searchOpen ? null : c.key)}
                                  style={filtering ? { color: 'var(--accent)', borderColor: 'var(--accent)' } : undefined}>🔍</button>
                          {/* đã kéo cột → ↺ đưa MỌI cột về bề ngang gọn mặc định (anh 24/11/2026 "kéo nó về lại kích thước gọn"; "↺ thôi, hover vào tên mới hiện") */}
                          {daKeoTay && <button type="button" title="Mọi cột về bề ngang gọn mặc định (nhấp đúp mép cột = một cột)"
                                  onClick={(e) => { e.stopPropagation(); veMacDinh(); }}>↺</button>}
                        </span>
                      )}
                    </span>
                    {dao && !oGon && <span className="dt-keo" aria-hidden title="Kéo để đổi bề ngang cột · nhấp đúp để về mặc định"
                          onPointerDown={(e) => keoCot(e, c.key)} onClick={(e) => e.stopPropagation()} onDoubleClick={(e) => { e.stopPropagation(); veMacDinh(c.key); }} />}
                  </th>
                );
              })}
            </tr>
  );
  // DÒNG TỔNG — MỘT cách dựng (anh 29/10/2026 etp "thiếu 1 dòng tổng của table ở dưới chân"): trước nằm cuối thân bảng, không nhãn, phải cuộn hết mới
  // thấy và trông như một dòng dữ liệu. Giờ ô đầu ghi "Tổng · N dòng" (khi cột đầu không có total riêng) và — bảng cuộn theo trang — dính MÉP DƯỚI
  // màn như tiêu đề dính mép trên: bảng riêng cùng bề rộng cột đo được, cuộn ngang đồng bộ với thân bảng
  const hangTong = () => (
    // nền riêng (anh 29/10/2026 "dòng tổng cần có bg khác"): pha màu nhấn vào nền + viền trên — không lẫn với dòng dữ liệu / dòng nhóm
    <tr className="dt-tong" style={{ background: TONG_BG }}>
      {visible.map((c, ci) => (
        <td key={c.key} style={cellStyle(c, { fontWeight: 700, background: TONG_BG, borderTop: '2px solid color-mix(in srgb, var(--accent, #60a5fa) 55%, transparent)', color: c.group ? groupMeta.get(c.group)?.color : undefined, ...(ci === 0 && !c.total ? { textAlign: 'left', color: 'var(--fg-1)' } : {}) }, ci)}>
          {c.total ? c.total(shownRows, { tong: true }) : ci === 0 ? <>Tổng <span style={{ color: 'var(--fg-3)', fontWeight: 400 }}>· {shownRows.length} dòng</span></> : null}
        </td>
      ))}
    </tr>
  );
  const chanRef = useRef<HTMLDivElement>(null);
  const dongCuon = (tu: 'than' | 'dau') => () => {
    const a = tu === 'than' ? thanRef.current : dauRef.current, b = tu === 'than' ? dauRef.current : thanRef.current;
    if (a && b && Math.abs(b.scrollLeft - a.scrollLeft) > 0.5) b.scrollLeft = a.scrollLeft;
    if (tu === 'than' && a && chanRef.current) chanRef.current.scrollLeft = a.scrollLeft;
  };

  // đo sau khi vẽ: bảng còn tràn khung → ẩn thêm một cột (lặp tới khi vừa); ô rộng ra / đổi bộ cột → tính lại từ đầu
  const soCotDu = visibleDu.length;
  useEffect(() => { setAnTu((n) => (n === 0 ? n : 0)); }, [rongO, soCotDu]);
  useLayoutEffect(() => {
    if (!trongO || giuCot || hienHet || effView !== 'table') return;
    const k = thanRef.current, b = bangRef.current; if (!k || !b) return;
    if (b.scrollWidth > k.clientWidth + 2 && soCotDu - anTu > 2) setAnTu((n) => n + 1);
  }, [trongO, giuCot, hienHet, effView, anTu, soCotDu, rongO, pageRows, rong]);   // lặp nhờ anTu trong điều kiện; không chạy sau mọi lần vẽ (góp ý #giao-20261120T1141-chuyen-ie76)
  const [moTim, setMoTim] = useState(false), [moLoc, setMoLoc] = useState(false); const nutLocRef = useRef<HTMLButtonElement | null>(null);
  return (
    // minWidth 0: bảng thường là con của grid/flex — min-width:auto mặc định làm khối giãn theo bề rộng bảng (minWidth cột), tràn khỏi ngăn
    // kéo thay vì cuộn ngang trong .dt-scroll; thanh lọc phía trên rơi ra ngoài màn (#1416).
    <div data-comp="ui.DataTable" style={{ minWidth: 0, maxWidth: '100%', ...(trongO ? { position: 'relative' } : {}) }}>
      {(coTim || danhMuc.length > 0 || (groups && groups.length > 0) || showViewToggle || anyColFilter || dauThanh || anTu > 0 || hienHet) && (trongO ? (
        // TRONG Ô: MỘT hàng — tìm thu thành 🔍, lọc cột / gom nhóm / Columns / Thẻ-Bảng gập trong nút "Lọc", chip "+n cột" khi đã ẩn cột cho vừa ô
        // chỉ còn ⚙ / "+n cột" (không tìm, không lọc riêng) → không chiếm một hàng: nổi ở góc phải hàng tiêu đề bảng
        <div data-comp="ui.ThanhBangO" style={!coTim && !dauThanh && !anyColFilter
          ? { position: 'absolute', top: 2, right: 2, zIndex: 9, display: 'flex', gap: 4, alignItems: 'center', opacity: 0.92 }
          : { display: 'flex', flexWrap: 'nowrap', alignItems: 'center', gap: 4, marginBottom: 6, minWidth: 0, overflow: 'hidden' }}>
          {dauThanh}
          {anyColFilter && (
            <button type="button" onClick={clearColFilters} title="Xoá tất cả lọc-cột đang bật"
              style={{ fontFamily: 'var(--font-mono)', fontSize: 11, padding: '3px 9px', borderRadius: 5, border: '1px solid var(--accent)', background: 'transparent', color: 'var(--accent)', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              ✕ Xoá lọc cột <span style={{ opacity: 0.7 }}>{activeColFilters.length}</span>
            </button>
          )}
          {coTim && (moTim || q.trim() ? <>
              <>
                <input
                  value={q} onChange={(e) => setQ(e.target.value)}
                  placeholder={searchPlaceholder ?? 'lọc bảng…'}
                  // Ô TÌM CÓ CHỮ = ĐANG LỌC → sáng viền + nền như ô lọc đang chọn (Chon2 coLoc) — anh 02/11/2026 "highlight khi search có giá trị giống bộ lọc"; 0 dòng thì đỏ
                  data-dang-loc={q.trim() ? (sortedRows.length ? '1' : '0') : undefined}
                  style={{ fontFamily: 'var(--font-mono)', fontSize: 11, padding: '3px 9px', borderRadius: 5, color: 'var(--fg-1)', width: 190,
                    ...(!q.trim() ? { border: '1px solid var(--line)', background: 'var(--bg-2)' }
                      : sortedRows.length ? { border: '1px solid var(--accent, #60a5fa)', background: 'var(--accent-soft, rgba(59,130,246,.15))' }
                      : { border: '1px solid #f87171', background: 'rgba(248,113,113,.15)', boxShadow: '0 0 0 2px rgba(248,113,113,.35)' }) }}
                />
                {/* Đang lọc thì phải nói rõ đang nhìn bao nhiêu trên tổng bao nhiêu — không thì bảng
                    ngắn đi trông như mất dữ liệu. */}
                {q.trim() && (
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--fg-3)' }}>
                    {shownRows.length}/{rows.length}
                    <button type="button" onClick={() => setQ('')} title="bỏ lọc"
                      style={{ marginLeft: 6, background: 'transparent', border: 0, color: 'var(--fg-3)', cursor: 'pointer', fontSize: 12 }}>✕</button>
                  </span>
                )}
              </>
          </> : <button type="button" onClick={() => setMoTim(true)} title={searchPlaceholder ?? 'lọc bảng…'} style={{ fontFamily: 'var(--font-mono)', fontSize: 11, padding: '3px 9px', borderRadius: 5, border: '1px solid var(--line)', background: 'var(--bg-2)', color: 'var(--fg-2)', cursor: 'pointer', whiteSpace: 'nowrap', flex: 'none' }}>🔍</button>)}
          {(danhMuc.length > 0 || (effView === 'table' && groups && groups.length > 0) || showViewToggle) && <>
            <button ref={nutLocRef} type="button" onClick={() => setMoLoc((m) => !m)} aria-expanded={moLoc} title="Lọc theo cột · gom nhóm · ẩn hiện cột · thẻ / bảng" style={{ fontFamily: 'var(--font-mono)', fontSize: 11, padding: '3px 9px', borderRadius: 5, border: `1px solid ${anyColFilter ? 'var(--accent)' : 'var(--line)'}`, background: 'var(--bg-2)', color: 'var(--fg-2)', cursor: 'pointer', whiteSpace: 'nowrap', flex: 'none' }}>⚙ ▾</button>
            <AnchoredPopover anchorRef={nutLocRef} open={moLoc} onClose={() => setMoLoc(false)}>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center', padding: 10, maxWidth: 420, background: 'var(--bg-2)', border: '1px solid var(--line)', borderRadius: 8, boxShadow: '0 8px 24px rgba(0,0,0,.35)' }}>
          {danhMuc.map((c) => <LocChonNhieu key={c.key} cot={c} chon={docChon(colFilters[c.key])} onDoi={(ds) => setColFilter(c.key, locChon(ds))} />)}
          {danhMuc.length > 0 && !groupBy && <ChonGomNhom ds={danhMuc} value={cotGom ? gom : ''} onDoi={setGom} />}
          {effView === 'table' && groups && groups.length > 0 && (
          // ⚙ Columns — collapsed by default (YDNI). <details> cho phần mở/đóng; bấm ra ngoài đóng
          // bằng listener ở trên. Right-aligned so it sits where controls conventionally live. Chế độ THẺ
          // không có cột nên ẩn nút này (cột là khái niệm của bảng).
          menuCot(groups)
          )}
          {/* Chuyển ▪ Thẻ / ≡ Bảng — chỉ khi uncontrolled (controlled thì caller tự làm nút chung). */}
          {showViewToggle && (
            <div style={{ display: 'flex', gap: 2, border: '1px solid var(--line)', borderRadius: 6, padding: 2, background: 'var(--bg-2)' }}>
              {(['card', 'table'] as const).map((v) => (
                <button key={v} type="button" onClick={() => setView(v)}
                  title={v === 'card' ? 'Xem dạng thẻ' : 'Xem dạng bảng dày'}
                  style={{ fontFamily: 'var(--font-mono)', fontSize: 11, padding: '2px 9px', borderRadius: 4, cursor: 'pointer', border: 'none',
                    background: effView === v ? 'var(--accent)' : 'transparent', color: effView === v ? 'var(--bg-0, #0b0d12)' : 'var(--fg-3)', fontWeight: effView === v ? 600 : 400 }}>
                  {v === 'card' ? '▪ Thẻ' : '≡ Bảng'}
                </button>
              ))}
            </div>
          )}
              </div>
            </AnchoredPopover>
          </>}
          {(coTim || dauThanh || anyColFilter) && <span style={{ flex: 1 }} />}
          {(anTu > 0 || hienHet) && <button type="button" onClick={() => setHienHet((h) => !h)} title={hienHet ? 'Thu gọn lại cho vừa ô' : `Đang ẩn ${anTu} cột cho vừa ô — bấm để hiện đủ (cuộn ngang trong ô)`}
            style={{ fontFamily: 'var(--font-mono)', fontSize: 11, padding: '3px 9px', borderRadius: 5, border: '1px solid var(--line)', background: 'var(--bg-2)', color: 'var(--fg-2)', cursor: 'pointer', whiteSpace: 'nowrap', flex: 'none' }}>{hienHet ? 'Gọn lại' : `+${anTu} cột`}</button>}
        </div>
      ) : (
        <div data-comp={thanhDinh ? 'ui.StickyBar' : undefined} style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6, marginBottom: 6,
          ...(thanhDinh ? { position: 'sticky', top: thanhDinh, zIndex: 7, background: 'var(--bg-0, #0b0b0c)', padding: '4px 0' } : {}) }}>
          {dauThanh}
          {anyColFilter && (
            <button type="button" onClick={clearColFilters} title="Xoá tất cả lọc-cột đang bật"
              style={{ fontFamily: 'var(--font-mono)', fontSize: 11, padding: '3px 9px', borderRadius: 5, border: '1px solid var(--accent)', background: 'transparent', color: 'var(--accent)', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              ✕ Xoá lọc cột <span style={{ opacity: 0.7 }}>{activeColFilters.length}</span>
            </button>
          )}
          {coTim && (
            <>
              <input
                value={q} onChange={(e) => setQ(e.target.value)}
                placeholder={searchPlaceholder ?? 'lọc bảng…'}
                // Ô TÌM CÓ CHỮ = ĐANG LỌC → sáng viền + nền như ô lọc đang chọn (Chon2 coLoc) — anh 02/11/2026 "highlight khi search có giá trị giống bộ lọc"; 0 dòng thì đỏ
                data-dang-loc={q.trim() ? (sortedRows.length ? '1' : '0') : undefined}
                style={{ fontFamily: 'var(--font-mono)', fontSize: 11, padding: '3px 9px', borderRadius: 5, color: 'var(--fg-1)', width: 190,
                  ...(!q.trim() ? { border: '1px solid var(--line)', background: 'var(--bg-2)' }
                    : sortedRows.length ? { border: '1px solid var(--accent, #60a5fa)', background: 'var(--accent-soft, rgba(59,130,246,.15))' }
                    : { border: '1px solid #f87171', background: 'rgba(248,113,113,.15)', boxShadow: '0 0 0 2px rgba(248,113,113,.35)' }) }}
              />
              {/* Đang lọc thì phải nói rõ đang nhìn bao nhiêu trên tổng bao nhiêu — không thì bảng
                  ngắn đi trông như mất dữ liệu. */}
              {q.trim() && (
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--fg-3)' }}>
                  {shownRows.length}/{rows.length}
                  <button type="button" onClick={() => setQ('')} title="bỏ lọc"
                    style={{ marginLeft: 6, background: 'transparent', border: 0, color: 'var(--fg-3)', cursor: 'pointer', fontSize: 12 }}>✕</button>
                </span>
              )}
            </>
          )}
          {danhMuc.map((c) => <LocChonNhieu key={c.key} cot={c} chon={docChon(colFilters[c.key])} onDoi={(ds) => setColFilter(c.key, locChon(ds))} />)}
          {danhMuc.length > 0 && !groupBy && <ChonGomNhom ds={danhMuc} value={cotGom ? gom : ''} onDoi={setGom} />}
          {/* Lọc · tìm · nhóm bên TRÁI (chỗ mắt đọc trước); cột / thẻ-bảng (chỉnh cách vẽ) dạt PHẢI. */}
          <span style={{ flex: 1 }} />
          {effView === 'table' && groups && groups.length > 0 && (
          // ⚙ Columns — collapsed by default (YDNI). <details> cho phần mở/đóng; bấm ra ngoài đóng
          // bằng listener ở trên. Right-aligned so it sits where controls conventionally live. Chế độ THẺ
          // không có cột nên ẩn nút này (cột là khái niệm của bảng).
          menuCot(groups)
          )}
          {/* Chuyển ▪ Thẻ / ≡ Bảng — chỉ khi uncontrolled (controlled thì caller tự làm nút chung). */}
          {showViewToggle && (
            <div style={{ display: 'flex', gap: 2, border: '1px solid var(--line)', borderRadius: 6, padding: 2, background: 'var(--bg-2)' }}>
              {(['card', 'table'] as const).map((v) => (
                <button key={v} type="button" onClick={() => setView(v)}
                  title={v === 'card' ? 'Xem dạng thẻ' : 'Xem dạng bảng dày'}
                  style={{ fontFamily: 'var(--font-mono)', fontSize: 11, padding: '2px 9px', borderRadius: 4, cursor: 'pointer', border: 'none',
                    background: effView === v ? 'var(--accent)' : 'transparent', color: effView === v ? 'var(--bg-0, #0b0d12)' : 'var(--fg-3)', fontWeight: effView === v ? 600 : 400 }}>
                  {v === 'card' ? '▪ Thẻ' : '≡ Bảng'}
                </button>
              ))}
            </div>
          )}
        </div>
      ))}

      {effView === 'card' && cardOn ? (
        <div className="dt-cards" style={{ display: 'grid', gridTemplateColumns: `repeat(auto-fill, minmax(${cardCfg.minWidth ?? 260}px, 1fr))`, gap: 12 }}>
          {gomNhom(pageRows, cotGom).flatMap((nh) => [
            ...(cotGom ? [<div key={`g:${nh.v}`} style={{ gridColumn: '1 / -1', fontFamily: 'var(--font-mono)', fontSize: 11, fontWeight: 700, color: 'var(--fg-2)', marginTop: 4 }}>{nh.v} <span style={{ color: 'var(--fg-3)', fontWeight: 400 }}>· {nh.rows.length}</span></div>] : []),
            ...nh.rows.map((row) => { const i = viTriDong.get(row) ?? 0; return (
            <div key={getRowKey(row, i)} title={rowTitle?.(row)}
                 onClick={onRowClick ? () => onRowClick(row, i) : undefined}
                 style={onRowClick ? { cursor: 'pointer' } : undefined}>
              {cardCfg.render ? cardCfg.render(row, i) : (
                // Thẻ AUTO từ cột: cột đầu = tiêu đề (thường là nhãn/tên), phần còn lại = hàng nhãn:giá-trị.
                <div style={{ border: '1px solid var(--line)', borderRadius: 10, background: 'var(--bg-1)', padding: '10px 12px', height: '100%', boxSizing: 'border-box' }}>
                  {visible[0] && <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--fg-0)', marginBottom: visible.length > 1 ? 7 : 0, minWidth: 0 }}>{visible[0].cell(row, i)}</div>}
                  {visible.length > 1 && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                      {visible.slice(1).map((c) => (
                        <div key={c.key} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 10 }}>
                          <span style={{ fontSize: 9.5, color: 'var(--fg-3)', textTransform: 'uppercase', letterSpacing: '0.05em', fontFamily: 'var(--font-mono)', whiteSpace: 'nowrap' }}>{c.header}</span>
                          <span style={{ fontSize: 12, color: 'var(--fg-1)', fontFamily: 'var(--font-mono)', textAlign: 'right', minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis' }}>{c.cell(row, i)}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
              {/* Nội dung bung ra (renderExpanded) hiện cả ở chế độ thẻ — trước đây chỉ bảng có, sang điện thoại là mất */}
              {((x) => (x != null && x !== false ? <div onClick={(e) => e.stopPropagation()} style={{ marginTop: 6, padding: '6px 8px', border: '1px solid var(--line)', borderRadius: 8, background: 'var(--bg-2)' }}>{x}</div> : null))(renderExpanded?.(row, i))}
            </div>
          ); })])}
          {!sortedRows.length && (
            <div style={{ gridColumn: '1 / -1', textAlign: 'center', color: 'var(--fg-3)', fontSize: 12, padding: '20px 5px', fontFamily: 'var(--font-mono)' }}>
              {q.trim() ? <>Không dòng nào khớp &quot;{q.trim()}&quot;.{khiTimTrong ? <div style={{ marginTop: 6, fontFamily: 'var(--font-sans, inherit)', fontSize: 12, color: 'var(--fg-2)' }}>{khiTimTrong}</div> : null}</> : anyColFilter ? 'Không dòng nào khớp bộ lọc — sửa/xoá ở thanh lọc trên bảng hoặc nút 🔍 trên tiêu đề cột.' : 'Không có dữ liệu.'}
            </div>
          )}
        </div>
      ) : (
      <>
      {theoTrang && (
        <div ref={dauRef} className="dt-dau" onScroll={dongCuon('dau')}
             style={{ position: khungThap || !dinhDau ? 'relative' : 'sticky', top: khungThap || !dinhDau ? 0 : dinhTren, zIndex: 6, overflowX: 'auto', margin: '0 -8px', background: 'var(--bg-2)', boxShadow: '0 1px 0 var(--line)' }}>
          <table style={{ borderCollapse: 'collapse', tableLayout: 'fixed', width: cotDo.bang || '100%', minWidth: cotDo.bang ? undefined : minWidth }}>
            {cotDo.w.length ? <colgroup>{cotDo.w.map((w, i) => <col key={i} style={{ width: w }} />)}</colgroup> : null}{/* bảng tiêu đề dính và bảng thân là HAI <table>: luôn khai bề rộng đo từ thân bằng colgroup (có hay không hàng nhãn nhóm) để cột tiêu đề luôn khớp cột thân */}
            <thead>{hangNhom()}{hangDau(true)}</thead>
            {nhDinh ? <tbody>{dongNhomTr(nhDinh, true)}</tbody> : null}
          </table>
        </div>
      )}
      <div ref={thanRef} className={`dt-scroll${theoTrang ? '' : ' dt-hop'}`} onScroll={theoTrang ? dongCuon('than') : undefined} style={{ overflowX: 'auto', WebkitOverflowScrolling: 'touch', margin: '0 -8px' }}>
        <table ref={bangRef} style={{ width: '100%', borderCollapse: 'collapse', tableLayout: coDinh ? 'fixed' : 'auto', minWidth: trongO && !hienHet ? 0 : minWidth, ...(theoTrang && cotDo.cao ? { marginTop: -cotDo.cao } : {}) }}>
          {groupHeader ? <colgroup>{visible.map((c) => <col key={c.key} style={{ width: rongVe(c) }} />)}</colgroup> : null}{/* hàng nhãn nhóm (ô gộp) đứng ĐẦU thead → table-layout:fixed bỏ qua bề rộng ở hàng cột → kéo giãn cột bị chia đều; khai bề rộng bằng colgroup */}
          {!hideHeader && (theoTrang
            ? <thead ref={doRef} style={{ visibility: 'hidden' }}>{hangNhom()}{hangDau(false)}</thead>
            : <thead>{hangNhom()}{hangDau(true)}</thead>)}
          <tbody>
            {cacNhom.flatMap((nh) => {
              const gap = gapNhom(nh.v);
              const dau = cotGom ? [dongNhomTr(nh)] : [];
              return [...dau, ...(gap ? [] : cayHoa(nh.rows).map(({ row, sau, con }, j, dsVe) => {
              const i = viTriDong.get(row) ?? 0, truoc = dsVe[j - 1]?.row;
              const k = getRowKey(row, i), mo = !!tree?.open.has(k);
              const extra = renderExpanded?.(row, i);
              return [
                <tr key={k} className="dt-row" {...(rowData ? Object.fromEntries(Object.entries(rowData(row)).map(([a, v]) => [`data-${a}`, v])) : {})}
                    style={{ ...(onRowClick ? { cursor: 'pointer' } : undefined), ...rowStyle?.(row, i) }}
                    onClick={onRowClick ? () => onRowClick(row, i) : undefined}
                    title={rowTitle?.(row)}>
                  {(fullRow?.(row, i) ? visible.slice(0, 1) : visible).map((c, ci) => (
                    <td key={c.key} colSpan={ci === 0 && fullRow?.(row, i) ? visible.length : undefined}
                        style={cellStyle(c, c.onCellClick || c.cellRowStyle ? { ...(c.onCellClick ? { cursor: 'pointer' } : {}), ...c.cellRowStyle?.(row, i, truoc) } : undefined, ci)}
                        title={c.cellTitle?.(row, i)}
                        onClick={c.onCellClick ? (e) => { e.stopPropagation(); c.onCellClick!(row, i); } : undefined}>
                      {tree && ci === 0 ? (
                        <span style={{ display: 'flex', alignItems: 'center', paddingLeft: sau * 14, width: '100%', boxSizing: 'border-box' }}>{/* giãn đủ ô: nội dung muốn dạt phải (marginLeft auto) thì được — etp #1493 */}
                          <span className="dt-cay-mui" title={con ? `${mo ? 'gập' : 'mở'} ${con} dòng con` : undefined} onClick={con ? (e) => { e.stopPropagation(); tree.onOpen([k], !mo); } : undefined}
                            style={{ width: 14, flex: 'none', textAlign: 'center', color: 'var(--fg-3)', cursor: con ? 'pointer' : undefined }}>{con ? (mo ? '▾' : '▸') : ''}</span>
                          {c.cell(row, i)}
                        </span>) : c.cell(row, i)}
                    </td>
                  ))}
                </tr>,
                extra != null && extra !== false ? (
                  <tr key={getRowKey(row, i) + ':x'}>
                    <td colSpan={visible.length} style={{ ...baseCell, whiteSpace: 'normal', padding: '4px 8px 12px 28px', background: 'var(--bg-2)' }}>{extra}</td>
                  </tr>
                ) : null,
              ];
            }))]; })}
            {!sortedRows.length && (
              <tr><td colSpan={visible.length} style={{ ...baseCell, textAlign: 'center', color: 'var(--fg-3)', whiteSpace: 'normal', padding: '10px 5px' }}>
                {q.trim() ? <>Không dòng nào khớp &quot;{q.trim()}&quot;.{khiTimTrong ? <div style={{ marginTop: 6, fontFamily: 'var(--font-sans, inherit)', fontSize: 12, color: 'var(--fg-2)' }}>{khiTimTrong}</div> : null}</> : anyColFilter ? 'Không dòng nào khớp bộ lọc — sửa/xoá ở thanh lọc trên bảng hoặc nút 🔍 trên tiêu đề cột.' : 'Không có dữ liệu.'}
              </td></tr>
            )}
            {hasTotals && sortedRows.length > 0 && theoTrang && !cotDo.w.length && hangTong()}
          </tbody>
          {/* hộp cuộn (hopCuon): dòng tổng ở tfoot DÍNH ĐÁY vùng cuộn, nền đặc — không nằm cuối tbody bị cuộn mất, không nổi đè (#1721) */}
          {hasTotals && sortedRows.length > 0 && !theoTrang ? <tfoot className="dt-chan-tf" style={{ position: 'sticky', bottom: 0, zIndex: 3, background: NEN_DAC }}>{hangTong()}</tfoot> : null}
        </table>
      </div>
      </>
      )}

      {(() => {
        const key = searchCol;
        if (key == null) return null;                 // narrow: searchCol string trong nhánh này
        const col = columns.find((c) => c.key === key);
        // mặc định theo LOẠI cột: cột số (đa số ô là số) → KHOẢNG từ–đến; cột chữ → "chứa"
        // anh 29/10/2026: "cột dạng text thì không chọn Khoảng là default, chọn Like %" — cột canh trái (tên, mã camp / creative sắp theo số) là cột chữ
        const laSo = col?.loc ? col.loc === 'so' : (col?.align ?? 'right') !== 'left' && (() => { const sv = col?.sortValue; if (!sv) return false; let so = 0, co = 0; for (const r of rows) { const x = sv(r); if (x == null || x === '') continue; co++; if (typeof x === 'number') so++; if (co >= 200) break; } return co === 0 || so > co / 2; })();   // cột số đo toàn ô trống (ROI ngày chưa chi) vẫn là cột số
        const cur = colFilters[key] ?? { op: laSo ? 'KHOẢNG' : 'LIKE %%', val: '' };
        return (
          <AnchoredPopover anchorRef={searchAnchor} open onClose={() => setSearchCol(null)} align="left" zIndex={1100}>
            <ColFilterBox colLabel={col?.header ?? key} value={cur}
              onApply={(f) => { setColFilter(key, f); setSearchCol(null); }}
              onClear={() => { setColFilter(key, null); setSearchCol(null); }}
              onCancel={() => setSearchCol(null)} />
          </AnchoredPopover>
        );
      })()}
      {(() => { const chan = hasTotals && sortedRows.length > 0 && theoTrang && effView === 'table' && cotDo.w.length > 0;
        // (#1721) CHỈ dòng tổng dính đáy khung cuộn của trang (nền đặc); thanh trang là một hàng RIÊNG theo dòng chảy dưới bảng, KHÔNG dính.
        // Trước: dòng tổng + thanh trang gộp một khối dính, nền var(--bg-0) mà trang cty không khai → khối trong suốt, cao gấp đôi, đè giữa khung
        // nhúng thấp (widget Lượt chạy kỹ sư ở mos2 /home). Dòng tổng là bảng riêng (thân bảng là hộp overflow-x nên tfoot trong đó không dính theo trang được).
        // Khung cuộn thấp (khungThap) thì dòng tổng cũng thôi dính, nằm đúng chỗ cuối bảng.
        return <>
          {chan ? <div ref={chanRef} className="dt-chan" style={{ position: khungThap ? 'relative' : 'sticky', bottom: khungThap ? 0 : -leDuoi, zIndex: 6, overflowX: 'hidden', margin: '0 -8px', background: NEN_DAC, boxShadow: '0 -1px 0 var(--line)' }}>
            <table style={{ borderCollapse: 'collapse', tableLayout: 'fixed', width: cotDo.bang || '100%' }}>
              <colgroup>{cotDo.w.map((w, i) => <col key={i} style={{ width: w }} />)}</colgroup>
              <tfoot>{hangTong()}</tfoot>
            </table>
          </div> : null}
          {pager ? <div className="dt-trang" style={{ position: 'relative', zIndex: 0 }}>{pager}</div> : null}</>; })()}
    </div>
  );
}

// Popup lọc 1 cột (nội dung AnchoredPopover): chọn toán tử MySQL + gõ giá trị → Lọc / Xoá lọc.
// Enter = Lọc, Escape = đóng (stopPropagation để không đụng ESC của drawer/stack bên ngoài).
function ColFilterBox({ colLabel, value, onApply, onClear, onCancel }: {
  colLabel: ReactNode;
  value: { op: string; val: string };
  onApply: (f: { op: string; val: string }) => void;
  onClear: () => void;
  onCancel: () => void;
}) {
  const [op, setOp] = useState(value.op);
  const [val, setVal] = useState(value.val);
  const nullary = isNullaryOp(op);
  const ctrl: CSSProperties = { fontFamily: 'var(--font-mono)', fontSize: 11, padding: '4px 6px', borderRadius: 5, border: '1px solid var(--line)', background: 'var(--bg-2)', color: 'var(--fg-1)', outline: 'none' };
  return (
    <div onKeyDown={(e) => { if (e.key === 'Escape') { e.stopPropagation(); onCancel(); } }}
         style={{ background: 'var(--bg-1)', border: '1px solid var(--line-2)', borderRadius: 8, padding: 8, boxShadow: '0 12px 32px rgba(0,0,0,.5)', minWidth: 236, display: 'flex', flexDirection: 'column', gap: 6 }}>
      <div style={{ fontFamily: 'var(--font-mono)', fontSize: 9.5, color: 'var(--fg-3)', textTransform: 'uppercase', letterSpacing: '.05em' }}>
        Lọc cột: <span style={{ color: 'var(--fg-1)' }}>{colLabel}</span>
      </div>
      <div style={{ display: 'flex', gap: 5 }}>
        <ChonTim value={op} onChange={setOp} ds={COL_FILTER_OPS.map((o) => ({ v: o }))} title="Toán tử lọc" style={{ ...ctrl, flexShrink: 0 }} />
        {isRangeOp(op) ? (() => { const [tu, den] = khoangTach(val); const o = (t: string, d: string) => setVal(khoangGhep(t, d));
          return <span style={{ display: 'flex', gap: 4, alignItems: 'center', flex: 1, minWidth: 0 }}>
            <input autoFocus value={tu} onChange={(e) => o(e.target.value, den)} placeholder="từ" inputMode="decimal" autoComplete="off"
                   onKeyDown={(e) => { if (e.key === 'Enter') onApply({ op, val }); }} style={{ ...ctrl, flex: 1, minWidth: 0, width: 60 }} />
            <span style={{ color: 'var(--fg-3)', fontSize: 11 }}>–</span>
            <input value={den} onChange={(e) => o(tu, e.target.value)} placeholder="đến" inputMode="decimal" autoComplete="off"
                   onKeyDown={(e) => { if (e.key === 'Enter') onApply({ op, val }); }} style={{ ...ctrl, flex: 1, minWidth: 0, width: 60 }} />
          </span>; })() : !nullary && (
          <input autoFocus value={val} onChange={(e) => setVal(e.target.value)} placeholder="giá trị…"
                 autoComplete="off" spellCheck={false}
                 onKeyDown={(e) => { if (e.key === 'Enter') onApply({ op, val }); }}
                 style={{ ...ctrl, flex: 1, minWidth: 0 }} />
        )}
      </div>
      <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
        <button type="button" onClick={onClear} style={{ ...ctrl, cursor: 'pointer', color: 'var(--fg-3)' }}>Xoá lọc</button>
        <button type="button" onClick={() => onApply({ op, val })} style={{ ...ctrl, cursor: 'pointer', background: 'var(--accent)', color: 'var(--bg-0, #0b0d12)', border: '1px solid var(--accent)', fontWeight: 600 }}>Lọc</button>
      </div>
    </div>
  );
}
