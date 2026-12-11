'use client';
// Kênh Sản Phẩm (anh 04/12/2026): khuôn Dashboard (MAU-CHUAN — https://ui.shadcn.com/examples/dashboard): hàng thẻ số theo LOẠI ở trên,
// bấm thẻ = lọc; dưới là bảng dữ liệu (https://ui.shadcn.com/examples/tasks) mọi sản phẩm của loại đang chọn, bấm dòng = drawer chi tiết
// dùng chung với tab Tài sản (ChiTietSp). Lọc ở URL: ?loai= (loại), ?tt= (trạng thái), ?m=sp&mId=<khoa> (drawer).
import { useMemo } from 'react';
import { DataTable, FilterChips, ListToolbar, MultiSelect, Pill, StatsStrip, type DataColumn } from '@/components/ui';
import { useShallowParam } from '@/lib/url-shallow';
import { useModalParam } from '@/lib/use-modal-param';
import { extLinkProps } from '@/lib/external-url';
import { TT_SP, type TrangThaiSp } from '@/lib/tai-san/kieu';
import { LOAI_SP, type DongSp, type LoaiSp } from '@/lib/tai-san/loai-sp';
import { ChiTietSp } from './tai-san-view';

const phu: React.CSSProperties = { color: 'var(--fg-3)' };
const catChu: React.CSSProperties = { display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' };
const chuaDo = <span style={{ color: 'var(--fg-4)' }} title="chưa có nguồn đo — không phải 0">—</span>;
const tienTe = (n: number, ma = 'USD') => new Intl.NumberFormat('en-US', { style: 'currency', currency: ma, maximumFractionDigits: n >= 1000 || ma !== 'USD' ? 0 : 2 }).format(n);
const tt = (k: TrangThaiSp) => TT_SP.find((x) => x.key === k)!;
const chuLoai = (k: LoaiSp) => LOAI_SP.find((x) => x.key === k)!.chu;
const NhanTt = ({ k }: { k: TrangThaiSp }) => <Pill label={tt(k).chu} color={tt(k).mau} size="xs" tone="soft" uppercase={false} mono={false} />;
const dangBan = (ds: DongSp[]) => ds.filter((d) => d.x.trangThai === 'dang_ban').length;
const NHAN = '#7c8cff';   // accent duy nhất của màn: thẻ đang chọn

/** Hàng thẻ số: mỗi loại một thẻ (số sản phẩm · dòng phụ = số đang bán). Loại 0 sản phẩm vẫn hiện để thấy chỗ trống. */
export function KenhSanPhamSo({ dong, boQua }: { dong: DongSp[]; boQua: number }) {
  const [loai, datLoai] = useShallowParam('loai', 'all');
  const cards = [
    { key: 'all', label: 'Tất cả', value: dong.length, sub: `${dangBan(dong)} đang bán`, active: loai === 'all', color: loai === 'all' ? NHAN : undefined,
      title: `${boQua} dòng không phải sản phẩm nhà làm ra (hàng shop MOS, nội dung, affiliate) không tính ở đây — vẫn ở tab Tài sản`, onClick: () => datLoai('all') },
    ...LOAI_SP.filter((l) => l.key !== 'khac' || dong.some((d) => d.loai === 'khac')).map((l) => {
      const ds = dong.filter((d) => d.loai === l.key);
      return { key: l.key, label: l.chu, value: ds.length, active: loai === l.key, color: loai === l.key ? NHAN : ds.length ? undefined : 'var(--fg-4)', title: l.moTa,
        sub: ds.length ? `${dangBan(ds)} đang bán` : 'chưa có trong sổ cái', onClick: () => datLoai(loai === l.key ? 'all' : l.key) };
    }),
  ];
  return <StatsStrip cards={cards} minColWidth={128} />;
}

const COT: DataColumn<DongSp>[] = [
  { key: 'ten', header: 'Sản phẩm', align: 'left', sortValue: (d) => d.x.ten, cellTitle: (d) => (d.x.url ? `${d.x.ten}\n${d.x.url}` : d.x.ten),
    cell: (d) => <span style={catChu}>{d.x.url
      ? <a {...extLinkProps(d.x.url)} onClick={(e) => e.stopPropagation()} style={{ color: 'var(--fg-1)', textDecoration: 'none' }}>{d.x.ten} <span style={phu}>↗</span></a> : d.x.ten}</span> },
  { key: 'loai', header: 'Loại', align: 'left', width: 130, sortValue: (d) => LOAI_SP.findIndex((l) => l.key === d.loai), cell: (d) => <span style={phu}>{chuLoai(d.loai)}</span> },
  { key: 'nen', header: 'Nền tảng · shop', align: 'left', width: 190, sortValue: (d) => d.s.ten, cellTitle: (d) => d.s.ten, cell: (d) => <span style={catChu}>{d.s.ten}</span> },
  { key: 'dinh_dang', header: 'Định dạng', align: 'left', width: 110, sortValue: (d) => d.x.phu, cellTitle: (d) => d.x.phu ?? '',
    cell: (d) => <span style={{ ...phu, ...catChu }}>{d.x.phu ?? '—'}</span> },
  { key: 'tt', header: 'Trạng thái', align: 'left', width: 130, sortValue: (d) => TT_SP.findIndex((t) => t.key === d.x.trangThai), cell: (d) => <NhanTt k={d.x.trangThai} /> },
  { key: 'gia', header: 'Giá', width: 76, sortValue: (d) => d.x.gia, cell: (d) => (d.x.gia == null ? chuaDo : d.x.gia > 0 ? tienTe(d.x.gia, d.x.tienTe) : <span style={phu}>free</span>) },
  { key: 'don', header: 'Đơn', width: 56, sortValue: (d) => d.x.don, cell: (d) => (d.x.don == null ? chuaDo : <span style={d.x.don ? { color: 'var(--ok)' } : phu}>{d.x.don}</span>) },
  { key: 'thu', header: 'Thu', title: 'Tiền thu về — Gumroad trọn đời, nền tảng khác 30 ngày', width: 76, sortValue: (d) => d.x.tien,
    cell: (d) => (d.x.tien == null ? chuaDo : <span style={{ color: d.x.tien > 0 ? 'var(--ok)' : 'var(--fg-3)' }}>{tienTe(d.x.tien)}</span>) },
  { key: 'ghi_chu', header: 'Ghi chú', align: 'left', width: 150, cellTitle: (d) => [d.x.canhBao, d.x.ghiChu].filter(Boolean).join(' · '),
    cell: (d) => <span style={{ fontSize: 11.5, ...catChu }}>{d.x.canhBao ? <span style={{ color: 'var(--warn)' }}>⚠ {d.x.canhBao}</span> : <span style={phu}>{d.x.ghiChu ?? ''}</span>}</span> },
];

const The = (d: DongSp) => (
  <div style={{ display: 'grid', gap: 4, border: '1px solid var(--line)', borderRadius: 8, padding: 8, background: 'var(--bg-1)' }}>
    <div style={{ fontSize: 13, fontWeight: 600, ...catChu }}>{d.x.ten}</div>
    <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap', fontSize: 11.5 }}>
      <NhanTt k={d.x.trangThai} />
      <span style={phu}>{chuLoai(d.loai)} · {d.s.ten}</span>
      <span style={{ marginLeft: 'auto', fontFamily: 'var(--font-mono)' }}>{d.x.gia == null ? '' : d.x.gia > 0 ? tienTe(d.x.gia, d.x.tienTe) : 'free'}</span>
    </div>
  </div>);

// Bộ lọc của D9 (anh 12/12/2026: "widget chỉ show danh sách sản phẩm… bộ lọc chi tiết theo store, tên… đa dạng"). Mọi lọc nằm ở URL
// (luật "mọi state trong URL"): ?q= tên · ?shop= store (nhiều, phẩy) · ?nen= nền tảng · ?loai= loại (nhiều; thẻ D8 ghi một) · ?tt= trạng thái
// · ?gia= free|tra_phi|chua_gia · ?don= co|khong. Hàm lọc thuần ở dưới để thẻ đếm và bảng dùng cùng một luật.
const tach = (v: string) => (v === 'all' || !v ? [] : v.split(',').filter(Boolean));
const noi = (ds: string[]) => (ds.length ? ds.join(',') : 'all');
const boDau = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').toLowerCase();
const GIA = [{ value: 'tra_phi', label: 'Trả phí' }, { value: 'free', label: 'Free' }, { value: 'chua_gia', label: 'Chưa có giá' }] as const;
const DON = [{ value: 'co', label: 'Có đơn' }, { value: 'khong', label: 'Chưa đơn' }] as const;
type Loc = { q: string; shop: string[]; nen: string[]; loai: string[]; gia: string; don: string };
function khop(d: DongSp, l: Loc, bo?: keyof Loc) {
  if (bo !== 'q' && l.q && !boDau(`${d.x.ten} ${d.x.phu ?? ''} ${d.s.ten}`).includes(boDau(l.q))) return false;
  if (bo !== 'shop' && l.shop.length && !l.shop.includes(d.s.khoa)) return false;
  if (bo !== 'nen' && l.nen.length && !l.nen.includes(d.nen)) return false;
  if (bo !== 'loai' && l.loai.length && !l.loai.includes(d.loai)) return false;
  if (bo !== 'gia' && l.gia !== 'all' && (l.gia === 'chua_gia' ? d.x.gia != null : l.gia === 'free' ? d.x.gia !== 0 : !(d.x.gia != null && d.x.gia > 0))) return false;
  if (bo !== 'don' && l.don !== 'all' && (l.don === 'co' ? !(d.x.don && d.x.don > 0) : !!(d.x.don && d.x.don > 0))) return false;
  return true;
}
/** Đếm theo một trục, áp mọi lọc KHÁC (thấy được chọn thêm thì còn bao nhiêu). */
function dem<K extends string>(ds: DongSp[], l: Loc, truc: keyof Loc, khoa: (d: DongSp) => K) {
  const c = new Map<K, number>(); for (const d of ds) if (khop(d, l, truc)) c.set(khoa(d), (c.get(khoa(d)) ?? 0) + 1); return c;
}

/** Danh sách sản phẩm + lọc tên / store / nền tảng / loại / trạng thái / giá / đơn. Bấm dòng → drawer chi tiết của tab Tài sản. */
export function KenhSanPhamBang({ dong, loi }: { dong: DongSp[]; loi: string[] }) {
  const [q, datQ] = useShallowParam('q', '');
  const [shopP, datShop] = useShallowParam('shop', 'all');
  const [nenP, datNen] = useShallowParam('nen', 'all');
  const [loaiP, datLoai] = useShallowParam('loai', 'all');
  const [gia, datGia] = useShallowParam('gia', 'all');
  const [don, datDon] = useShallowParam('don', 'all');
  const [loc, datLoc] = useShallowParam('tt', 'all');
  const modal = useModalParam('m');
  const l: Loc = useMemo(() => ({ q: q.trim(), shop: tach(shopP), nen: tach(nenP), loai: tach(loaiP), gia, don }), [q, shopP, nenP, loaiP, gia, don]);
  const daLoc = useMemo(() => dong.filter((d) => khop(d, l)), [dong, l]);
  const rows = useMemo(() => daLoc.filter((d) => loc === 'all' || d.x.trangThai === loc), [daLoc, loc]);
  const counts = useMemo(() => { const c: Record<string, number> = { all: daLoc.length }; for (const d of daLoc) c[d.x.trangThai] = (c[d.x.trangThai] ?? 0) + 1; return c; }, [daLoc]);
  const opt = useMemo(() => {
    const shops = new Map<string, string>(), nens = new Set<string>();
    for (const d of dong) { shops.set(d.s.khoa, d.s.ten); nens.add(d.nen); }
    const cShop = dem(dong, l, 'shop', (d) => d.s.khoa), cNen = dem(dong, l, 'nen', (d) => d.nen), cLoai = dem(dong, l, 'loai', (d) => d.loai);
    return {
      shop: [...shops].sort((a, b) => a[1].localeCompare(b[1])).map(([v, t]) => ({ value: v, label: t, count: cShop.get(v) ?? 0 })),
      nen: [...nens].sort().map((v) => ({ value: v, label: v, count: cNen.get(v) ?? 0 })),
      loai: LOAI_SP.filter((x) => dong.some((d) => d.loai === x.key)).map((x) => ({ value: x.key as string, label: x.chu, count: cLoai.get(x.key) ?? 0 })),
    };
  }, [dong, l]);
  const coLoc = !!(l.q || l.shop.length || l.nen.length || l.loai.length || gia !== 'all' || don !== 'all' || loc !== 'all');
  const xoaLoc = () => { datQ(''); datShop('all'); datNen('all'); datLoai('all'); datGia('all'); datDon('all'); datLoc('all'); };
  const chon = modal.is('sp') ? dong.find((d) => d.x.khoa === modal.id) : undefined;
  return (
    <div style={{ display: 'grid', gap: 8, minWidth: 0 }}>
      {loi.length > 0 && <div style={{ color: 'var(--bad)', fontSize: 12, border: '1px solid var(--bad)', borderRadius: 6, padding: '4px 8px' }}>{loi.join(' · ')}</div>}
      <ListToolbar search={q} onSearch={datQ} searchPlaceholder="Tìm tên sản phẩm / store…"
        right={<span style={{ fontSize: 12, ...phu }}>{rows.length}/{dong.length} sản phẩm{coLoc && <> · <button type="button" onClick={xoaLoc} style={{ background: 'none', border: 0, padding: 0, color: 'var(--fg-2)', cursor: 'pointer', textDecoration: 'underline', fontSize: 12 }}>bỏ lọc</button></>}</span>}>
        <MultiSelect variant="chip" label="Store" options={opt.shop} selected={l.shop} onChange={(v) => datShop(noi(v))} />
        <MultiSelect variant="chip" label="Nền tảng" options={opt.nen} selected={l.nen} onChange={(v) => datNen(noi(v))} />
        <MultiSelect variant="chip" label="Loại" options={opt.loai} selected={l.loai} onChange={(v) => datLoai(noi(v))} />
        {/* 'all' = chưa lọc → không tính là một lựa chọn (trước hiện "1 đã chọn" khi chưa lọc gì) */}
        <MultiSelect variant="chip" single label="Giá" options={GIA.map((x) => ({ ...x }))} selected={gia === 'all' ? [] : [gia]} onChange={(v) => datGia(v[0] ?? 'all')} />
        <MultiSelect variant="chip" single label="Đơn" options={DON.map((x) => ({ ...x }))} selected={don === 'all' ? [] : [don]} onChange={(v) => datDon(v[0] ?? 'all')} />
      </ListToolbar>
      <FilterChips urlKey="tt" value={loc} onChange={datLoc} counts={counts}
        options={[{ value: 'all', label: 'Tất cả' }, ...TT_SP.filter((t) => counts[t.key]).map((t) => ({ value: t.key, label: t.chu }))]} />
      {rows.length
        ? <DataTable rows={rows} columns={COT} getRowKey={(d) => d.x.khoa} persistKey="kenh-san-pham" minWidth={1000} pageSize={50} fixedLayout card={{ render: The, minWidth: 280 }}
            onRowClick={(d) => modal.open('sp', d.x.khoa)} rowTitle={() => 'bấm để xem chi tiết'} />
        : <div style={{ padding: '6px 0', fontSize: 12, ...phu }}>{coLoc ? 'không sản phẩm nào khớp bộ lọc' : <>chưa có sản phẩm nào trong sổ cái — ghi bằng <code>sanpham add</code></>}</div>}
      {chon && <ChiTietSp key={chon.x.khoa} s={chon.s} x={chon.x} onClose={modal.close} />}
    </div>
  );
}
