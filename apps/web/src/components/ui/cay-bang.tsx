'use client';
// CÂY TRONG BẢNG — KHUÔN CHUẨN (anh chốt 04/12/2026: "cây man=kenh là chuẩn", "sử dụng lại chuẩn đang có, cần nâng thì nâng chính component đó").
// Tách từ 📺 Kênh nội dung (components/tai-san-kenh-sp.tsx): DataTable một GỐC một dòng → ▸ mở cây ngay dưới dòng: KHỐI thụt THUT_NHOM, MỤC thụt THUT_MUC,
// khối dài CO_TRANG_CAY dòng một trang (thanh trang ngay dưới dòng khối), mở / gập / trang nằm trên URL (F5 mở đúng như đang thấy),
// tiêu đề cột đầu dính mép trên: tên gốc đang xem + pill các khối (khối đang xem sáng) + mở hết / gập hết / thu.
// Widget nào có tầng cha → con trong bảng DÙNG CÁI NÀY — không tự vẽ ▸/▾, thụt, URL, thanh trang (hook chuan-thiet-ke.py LUẬT 4 chặn).
// Thiếu gì thì NÂNG Ở ĐÂY cho mọi widget cùng có.
import { useEffect, useState, type CSSProperties, type ReactNode, type RefObject } from 'react';
import { useShallowParam } from '@/lib/url-shallow';
import { locGap, phanTrangNhom } from '@/lib/tai-san/kenh-sp-tinh';
import { Pager } from './list-view';

/** ▾ của khối đứng thẳng dưới ẢNH gốc (nút 16 + khe 6); mục thụt thêm một nấc (└ dưới chữ của khối) — ba tầng nhìn là ra */
export const THUT_NHOM = 22, THUT_MUC = 44;
/** tên gốc một ô rộng cố định ("…" khi dài) → ⋯ và trạng thái thẳng một cột (góp ý #1568) */
export const O_TEN_CAY = 180;
/** số dòng con mỗi trang của một khối */
export const CO_TRANG_CAY = 10;
/** bề rộng ô tên + số của dòng khối; COT_DIEU_KHIEN = mép trái cột điều khiển (nút mở 14 + 2 khoảng 8) */
export const RONG_TEN_NHOM = 190, COT_DIEU_KHIEN = THUT_NHOM + 14 + 8 + RONG_TEN_NHOM + 8;

const nutTron: CSSProperties = { border: 'none', background: 'none', padding: 0, cursor: 'pointer', color: 'var(--fg-2)' };
const nutTd: CSSProperties = { border: '1px solid var(--line)', borderRadius: 4, background: 'var(--bg-1)', color: 'var(--fg-2)', cursor: 'pointer', padding: '0 5px', fontSize: 10, textTransform: 'none', letterSpacing: 0, flex: 'none', whiteSpace: 'nowrap' };
const tachDs = (s: string) => s.split(',').filter(Boolean);

/** Trạng thái cây trên URL: ?<p>_mo=<gốc>,… · ?<p>_gap=<gốc>:<khối>,… · ?<p>_trang=<gốc>:<khối>:<trang từ 1>,… */
export function useCayBang(p: string) {
  const [moUrl, datMo] = useShallowParam(`${p}_mo`, '');
  const [gapUrl, datGap] = useShallowParam(`${p}_gap`, '');
  const [trangUrl, datTrangUrl] = useShallowParam(`${p}_trang`, '');
  const [xemUrl, datXemUrl] = useShallowParam(`${p}_xem`, '');
  const moCay = new Set(tachDs(moUrl)), gap = new Set(tachDs(gapUrl));
  const trangCua = new Map(tachDs(trangUrl).map((x) => { const i = x.lastIndexOf(':'); return [x.slice(0, i), Math.max(0, Number(x.slice(i + 1)) - 1 || 0)] as const; }));
  /** cách xem từng khối: khoá khối → 'luoi' | 'truot' (không có = danh sách) */
  const xem = new Map(tachDs(xemUrl).map((x) => { const i = x.lastIndexOf(':'); return [x.slice(0, i), x.slice(i + 1)] as const; }));
  const lat = (s: Set<string>, k: string) => { const n = new Set(s); if (n.has(k)) n.delete(k); else n.add(k); return [...n].join(','); };
  return {
    moCay, gap, trangCua, xem, khoaUrl: moUrl + '|' + gapUrl + '|' + trangUrl + '|' + xemUrl,
    /** đổi cách xem một khối ('' = danh sách) */ datXem: (kh: string, v: string) => { const n = new Map(xem); if (v) n.set(kh, v); else n.delete(kh); datXemUrl([...n].map(([k, x]) => `${k}:${x}`).join(',')); },
    /** mở / thu cây của một gốc */ doi: (ma: string) => datMo(lat(moCay, ma)),
    /** mở / gập một khối (hoặc một dòng chữ bung: khoá tuỳ ý) */ doiGap: (kh: string) => datGap(lat(gap, kh)),
    datTrang: (kh: string, t: number) => { const n = new Map(trangCua); if (t > 0) n.set(kh, t); else n.delete(kh); datTrangUrl([...n].map(([k, v]) => `${k}:${v + 1}`).join(',')); },
    /** mở hết (mo = true) / gập hết các khối có khoá trong ds */
    moHet: (ds: string[], mo: boolean) => { const n = new Set(gap); for (const kh of ds) { if (mo) n.delete(kh); else n.add(kh); } datGap([...n].join(',')); },
  };
}
export type CayBang = ReturnType<typeof useCayBang>;

/** Dòng con của MỘT gốc đã mở: bỏ con của khối đang gập + cắt trang khối dài. khoaNhom(r) = "<gốc>:<khối>" nếu r là dòng khối, null nếu dòng con. */
export function dongCay<T>(cay: CayBang, rows: T[], khoaNhom: (r: T) => string | null,
  taoTrang: (khoa: string, trang: number, soTrang: number, tong: number) => T, co = CO_TRANG_CAY): T[] {
  return phanTrangNhom(locGap(rows, khoaNhom, cay.gap), khoaNhom, (k) => cay.trangCua.get(k) ?? 0, co, taoTrang);
}

/** ▸ / ▾ */
export function NutMoCay({ mo, onDoi, title, rong = 16 }: { mo: boolean; onDoi: () => void; title?: string; rong?: number }) {
  return <button type="button" onClick={(e) => { e.stopPropagation(); onDoi(); }} title={title} style={{ ...nutTron, width: rong, flex: 'none' }}>{mo ? '▾' : '▸'}</button>;
}

/** DÒNG GỐC (cột đầu): ▸ · ảnh tròn 22 · tên ô O_TEN_CAY · ⋯ · trạng thái (co + "…") · icon nền */
export function ODauCay({ mo, onDoi, moTitle, anh, ten, tenTitle, onTen, menu, trangThai, icon }: {
  mo: boolean; onDoi: () => void; moTitle?: string; anh?: string | null; ten: string; tenTitle?: string; onTen?: () => void;
  menu?: ReactNode; trangThai?: ReactNode; icon?: ReactNode;
}) {
  return <span style={{ display: 'flex', alignItems: 'center', gap: 6, width: '100%', minWidth: 0, overflow: 'hidden', fontFamily: 'var(--font-sans)' }}>
    <NutMoCay mo={mo} onDoi={onDoi} title={moTitle} />
    {/* eslint-disable-next-line @next/next/no-img-element */}
    {anh ? <img src={anh} alt="" width={22} height={22} style={{ borderRadius: '50%', flex: 'none', objectFit: 'cover' }} /> : <span style={{ width: 22, height: 22, borderRadius: '50%', background: 'var(--bg-3)', flex: 'none' }} />}
    <button type="button" onClick={(e) => { e.stopPropagation(); (onTen ?? onDoi)(); }} title={tenTitle ?? ten}
      style={{ ...nutTron, color: 'inherit', font: 'inherit', fontWeight: 700, width: O_TEN_CAY, flex: 'none', textAlign: 'left', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{ten}</button>
    {menu}
    {trangThai != null && <span style={{ fontSize: 11, whiteSpace: 'nowrap', minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis' }}>{trangThai}</span>}
    {icon && <span style={{ display: 'inline-flex', gap: 3, alignItems: 'center', flex: 'none' }}>{icon}</span>}</span>;
}

/** DÒNG KHỐI: ▾/▸ · tên đậm · số mục · mô tả (co + "…") */
export function ONhomCay({ gap: dong_, onDoi, ten, so, phu, them }: { gap: boolean; onDoi: () => void; ten: ReactNode; so?: number; phu?: string;
  /** điều khiển riêng của khối (chọn cách xem, nút thêm…) — nằm cuối dòng, sau phu */ them?: ReactNode }) {
  return <span style={{ display: 'flex', alignItems: 'baseline', gap: 8, paddingLeft: THUT_NHOM, fontFamily: 'var(--font-sans)', minWidth: 0, whiteSpace: 'nowrap' }}>
    <NutMoCay mo={!dong_} onDoi={onDoi} title={dong_ ? 'mở khối' : 'gập khối'} rong={14} />
    {/* góp ý #2086: tên + số trong ô rộng cố định → điều khiển (cách xem…) của mọi khối thẳng một cột */}
    <span style={{ display: 'inline-flex', alignItems: 'baseline', gap: 8, width: RONG_TEN_NHOM, flex: 'none', overflow: 'hidden' }}>
      <span style={{ fontWeight: 700, color: 'var(--fg-1)', overflow: 'hidden', textOverflow: 'ellipsis' }}>{ten}</span>
      {so != null && <span style={{ color: 'var(--fg-3)', fontSize: 11, fontVariantNumeric: 'tabular-nums' }}>{so}</span>}</span>
    {phu && <span style={{ color: 'var(--fg-3)', fontSize: 11, overflow: 'hidden', textOverflow: 'ellipsis', flex: '1 1 0', minWidth: 0 }} title={phu}>{phu}</span>}
    {them && <span onClick={(e) => e.stopPropagation()} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, marginLeft: 0 }}>{them}</span>}</span>;
}

/** DÒNG MỤC: └ rồi nội dung (một dòng, co + "…") */
export function OMucCay({ children, thut = THUT_MUC }: { children: ReactNode; thut?: number }) {
  return <span style={{ display: 'flex', alignItems: 'center', gap: 8, paddingLeft: thut, fontFamily: 'var(--font-sans)', minWidth: 0, whiteSpace: 'nowrap', fontSize: 12 }}>
    <span style={{ color: 'var(--fg-4)' }}>└</span>{children}</span>;
}

/** DÒNG CHỮ BUNG dưới một mục (đoạn dài: bấm "đọc" trên mục) */
export function OChuCay({ children }: { children: ReactNode }) {
  return <div style={{ paddingLeft: THUT_MUC + 18, paddingRight: 12, fontFamily: 'var(--font-sans)', fontSize: 12, lineHeight: 1.55, color: 'var(--fg-2)', whiteSpace: 'pre-wrap', maxWidth: 900 }}>{children}</div>;
}

/** THANH TRANG của khối dài — Pager chung, kéo lên nằm gọn trong dòng, canh dưới chữ của khối */
export function OTrangCay({ cay, khoa, trang, soTrang, tong, co = CO_TRANG_CAY, them }: { cay: CayBang; khoa: string; trang: number; soTrang: number; tong: number; co?: number;
  /** điều khiển của khối (cách xem…) đứng cạnh thanh trang, đúng cột với điều khiển trên dòng khối khác — góp ý #2086 */ them?: ReactNode }) {
  return <span style={{ display: 'flex', alignItems: 'center', marginLeft: THUT_MUC, marginTop: -12 }}>
    <span style={{ width: COT_DIEU_KHIEN - THUT_MUC, flex: 'none' }}><Pager page={trang} pageCount={soTrang} total={tong} pageSize={co} onPage={(t) => cay.datTrang(khoa, t)} /></span>
    {them && <span onClick={(e) => e.stopPropagation()} style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>{them}</span>}</span>;
}

/** rowData chuẩn cho DataTable: gốc của dòng + khối (dòng khối) — TieuDeCay dò theo hai thuộc tính này */
export const duLieuDongCay = (goc: string, khoi?: string | null, dau?: boolean) => ({ 'cay-goc': goc, 'cay-dau': dau ? 1 : 0, ...(khoi ? { 'cay-khoi': khoi } : {}) });

/** CSS để tiêu đề cột đầu tràn được pill sang dòng trên của các cột khác — đặt className="cay-bang" lên khung bọc DataTable */
export const CSS_CAY_BANG = '.cay-bang th.dt-th{vertical-align:bottom}.cay-bang th.dt-th:has([data-cay-tieu-de]),.cay-bang th.dt-th :has(> [data-cay-tieu-de]){overflow:visible!important;z-index:6!important}';

/** Gốc + khối nằm ngay dưới tiêu đề dính (cuộn xuống vẫn biết đang xem gì) — góp ý #1591/#1592 */
function useDangXem(khung: RefObject<HTMLElement | null>, phu: string) {
  const [x, datX] = useState<{ goc: string; khoi: string | null } | null>(null);
  useEffect(() => {
    let raf = 0;
    const do_ = () => { raf = 0; const el = khung.current; if (!el) return;
      const tds = Array.from(el.querySelectorAll<HTMLElement>('[data-cay-tieu-de]')).map((e) => e.getBoundingClientRect()).filter((r) => r.height > 0);
      if (!tds.length) return datX(null);
      const moc = Math.max(...tds.map((r) => r.bottom));
      let goc: string | null = null, khoi: string | null = null;
      for (const tr of Array.from(el.querySelectorAll<HTMLElement>('tr[data-cay-goc]'))) { const r = tr.getBoundingClientRect(); if (!r.height) continue;
        if (r.top > moc + 4) break;
        if (tr.dataset.cayGoc !== goc) khoi = null;
        goc = tr.dataset.cayGoc ?? null; if (tr.dataset.cayKhoi) khoi = tr.dataset.cayKhoi; }
      datX((c) => (c?.goc === goc && c?.khoi === khoi ? c : goc ? { goc, khoi } : null)); };
    const hen = () => { if (!raf) raf = requestAnimationFrame(do_); };
    window.addEventListener('scroll', hen, true); window.addEventListener('resize', hen); hen();
    return () => { window.removeEventListener('scroll', hen, true); window.removeEventListener('resize', hen); if (raf) cancelAnimationFrame(raf); };
  }, [khung, phu]);
  return x;
}

/** TIÊU ĐỀ cột đầu: "<nhãn> · tên gốc đang xem" + mở hết / gập hết / thu, dòng trên là pill các khối (bấm = tới khối). */
export function TieuDeCay<G extends { ma: string; ten: string }>({ nhan, cay, khung, goc, khoi }: {
  nhan: string; cay: CayBang; khung: RefObject<HTMLElement | null>; goc: G[];
  /** các khối của một gốc: id + chữ trên pill */ khoi: (g: G) => { id: string; chu: string }[];
}) {
  const dx = useDangXem(khung, cay.khoaUrl);
  const g = (dx && cay.moCay.has(dx.goc) ? goc.find((x) => x.ma === dx.goc) : null) ?? goc.find((x) => cay.moCay.has(x.ma)) ?? null;
  const ds = g ? khoi(g) : [];
  // góp ý #2082: khối đang gập thì mở trước, đợi bảng vẽ lại rồi cuộn KHUNG CUỘN GẦN NHẤT (widget có thanh cuộn riêng) — không có mới cuộn cửa sổ
  const toi = (id: string) => { if (!g || !khung.current) return; const kh = `${g.ma}:${id}`; if (cay.gap.has(kh)) cay.doiGap(kh);
    // bảng dàn lại sau khi mở khối (ảnh, dòng mới) → cuộn rồi chỉnh lại lúc 450ms khi đã ổn định
    const cuon = (muot = true) => { const k = khung.current; if (!k) return;
      const tr = k.querySelector<HTMLElement>(`tr[data-cay-goc="${CSS.escape(g.ma)}"][data-cay-khoi="${CSS.escape(id)}"]`); if (!tr) return;
      let cha: HTMLElement | null = tr.parentElement;
      while (cha && !(/(auto|scroll)/.test(getComputedStyle(cha).overflowY) && cha.scrollHeight > cha.clientHeight + 1)) cha = cha.parentElement;
      // mép trên vùng nhìn = đỉnh khung cuộn (hoặc 0 nếu là cửa sổ), cộng tiêu đề dính nào đang nằm trong vùng đó
      const dinh = cha ? cha.getBoundingClientRect().top : 0;
      const td = Array.from(k.querySelectorAll<HTMLElement>('[data-cay-tieu-de]')).map((e) => e.getBoundingClientRect()).filter((r) => r.bottom > dinh && r.top >= dinh - 1).map((r) => r.bottom);
      const lech = tr.getBoundingClientRect().top - (td.length ? Math.max(...td) : dinh) - 2;
      if (Math.abs(lech) > 1) (cha ?? window).scrollBy({ top: lech, behavior: muot ? 'smooth' : 'auto' }); };
    // cuộn thẳng (không 'smooth'): cuộn mượt còn đang chạy thì nhịp chỉnh sau đo sai → khối mở từ gập bị lệch tên khối lên trên mép
    requestAnimationFrame(() => requestAnimationFrame(() => cuon(false))); for (const ms of [200, 500, 1000]) setTimeout(() => cuon(false), ms); };
  return <span data-cay-tieu-de style={{ display: 'flex', flexDirection: 'column', gap: 3, minWidth: 0 }}>
    <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>{nhan}
      {g && <><span style={{ color: 'var(--accent)', fontWeight: 700, textTransform: 'none', letterSpacing: 0, fontSize: 11, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>· {g.ten}</span>
        <span style={{ marginLeft: 'auto', display: 'flex', gap: 4 }}>
          <button type="button" style={nutTd} title={`mở hết các khối của ${g.ten}`} onClick={(e) => { e.stopPropagation(); cay.moHet(ds.map((d) => `${g.ma}:${d.id}`), true); }}>▾ mở hết</button>
          <button type="button" style={nutTd} title={`gập hết các khối của ${g.ten}`} onClick={(e) => { e.stopPropagation(); cay.moHet(ds.map((d) => `${g.ma}:${d.id}`), false); }}>▸ gập hết</button>
          <button type="button" style={nutTd} title={`thu ${g.ten} về một dòng`} onClick={(e) => { e.stopPropagation(); cay.doi(g.ma); }}>✕ thu</button></span></>}</span>
    {g && <span style={{ display: 'flex', flexWrap: 'nowrap', gap: 4, width: 'max-content', position: 'relative', zIndex: 6, textTransform: 'none', letterSpacing: 0 }}>
      {ds.map((d) => { const dang = dx?.goc === g.ma && dx.khoi === d.id, dong_ = cay.gap.has(`${g.ma}:${d.id}`);
        return <button key={d.id} type="button" title={`tới khối ${d.chu}${dong_ ? ' (đang gập)' : ''}`} onClick={(e) => { e.stopPropagation(); toi(d.id); }}
          style={{ ...nutTd, fontSize: 11, padding: '1px 6px', ...(dang ? { borderColor: 'var(--accent)', color: 'var(--accent)', fontWeight: 700 } : {}), ...(dong_ ? { opacity: 0.6 } : {}) }}>{d.chu}</button>; })}</span>}</span>;
}
