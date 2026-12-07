'use client';
// STORE trên Kênh sản phẩm (anh 04/12/2026): KHUÔN CHUẨN cây trong bảng — components/ui/cay-bang.tsx (tách từ 📺 Kênh nội dung, anh chốt "cây man=kenh là chuẩn").
// Một store một dòng → ▸ mở các khối (🛒 Sản phẩm, 📣 Kênh social, triết lý, nhận diện, mẫu sản xuất, khuôn…) ngay dưới dòng.
// Khối không vẽ mô tả dưới tên (góp ý #2055). Ở đây chỉ vẽ RUỘT riêng của store (ảnh mục, bảng màu, nút đọc); ▸/▾, thụt, URL ?store_mo / _gap / _trang, thanh trang, tiêu đề dính là của cay-bang.
import { useMemo, useRef, useState } from 'react';
import { DataTable, MediaOpen, Panel, useMediaViewer, type DataColumn, type MediaViewerItem } from '@/components/ui';
import { CSS_CAY_BANG, dongCay, duLieuDongCay, OChuCay, ODauCay, OMucCay, ONhomCay, OTrangCay, TieuDeCay, useCayBang } from '@/components/ui/cay-bang';
import { MenuBaCham } from '@/components/ui/menu-ba-cham';
import { SiteFavicon } from '@/components/ui/site-favicon';
import { extLinkProps } from '@/lib/external-url';
import { pkCua } from '@/lib/ho-nen';
import { nhomStore, shopChuaVaoSo, lechChuan, laDangSx, NHAN_TRANG_THAI, spCuaStore, type Concept, type MucStore, type NhomStore, type SpTrang, type Store } from '@/lib/store/so-store';
import { ChonCachXem, KhoiLuoi, ThemConcept, type CachXem } from './kenh-san-pham-concept';
import type { DongSp } from '@/lib/tai-san/loai-sp';

const so = (n: number | null | undefined) => (n == null ? '–' : n.toLocaleString('vi-VN'));
const mo: React.CSSProperties = { color: 'var(--fg-4)' };
/** cột số liệu của một khối = mọi khoá `so` có trong các mục, giữ thứ tự gặp đầu (góp ý #2083) */
const cotSo = (n: NhomStore) => [...new Set(n.muc.flatMap((m) => Object.keys(m.so ?? {})))];
/** ô số liệu bám mép phải, bề rộng cố định → tiêu đề và mọi dòng mục thẳng cột */
const oSo = (cot: string[], ve: (k: string) => React.ReactNode) => (cot.length ? <span style={{ marginLeft: 'auto', display: 'flex', flex: 'none' }}>
  {cot.map((k) => <span key={k} data-cot={k} data-cot-can="phai" style={{ width: 96, flex: 'none', textAlign: 'right', fontSize: 11, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{ve(k)}</span>)}</span> : null);
const MO_TA_PANEL = 'mỗi store một dòng · ▸ mở các khối · "–" = chưa đo';

type TomStore = { ma: string; ten: string; st: Store; nhom: NhomStore[]; sp: number; sx: number; don: number | null; social: number; muc: number };
type Dong = { loai: 'store'; s: TomStore }
  | { loai: 'nhom'; s: TomStore; n: NhomStore }
  | { loai: 'muc'; s: TomStore; n: NhomStore; m: MucStore; i: number }
  | { loai: 'chu'; s: TomStore; n: NhomStore; m: MucStore; i: number }
  | { loai: 'luoi'; s: TomStore; n: NhomStore; kieu: 'luoi' | 'truot' }
  | { loai: 'dau'; s: TomStore; n: NhomStore; cot: string[] }
  | { loai: 'trang'; s: TomStore; khoa: string; trang: number; soTrang: number; tong: number };

/** khối rỗng (nhomStore để một mục "Chưa có …") — không đếm là mục thật */
const laTrong = (n: NhomStore) => n.muc.length === 1 && !n.muc[0]!.link && !n.muc[0]!.anh && /^Chưa có/.test(n.muc[0]!.ten);
const khoaChu = (s: TomStore, n: NhomStore, i: number) => `chu|${s.ma}:${n.ma}|${i}`;

function tom(st: Store, dong: DongSp[], trang: SpTrang[], concept: Concept[]): TomStore {
  const nhom = nhomStore(st, dong, trang, concept), sp = nhom.find((n) => n.ma === 'san-pham')!, ds = spCuaStore(st, dong), sx = ds.filter(laDangSx).length;
  const don = ds.some((d) => d.x.don != null) ? ds.reduce((a, d) => a + (d.x.don ?? 0), 0) : null;
  return { ma: st.ma, ten: st.ten, st, nhom, sp: laTrong(sp) ? 0 : sp.muc.length, sx, don, social: st.social?.length ?? 0,
    muc: nhom.reduce((a, n) => a + (laTrong(n) ? 0 : n.muc.length), 0) };
}

/** Widget Store: mọi store trong sổ apps/web/src/lib/store/so-store.json. */
export function KenhSanPhamStore({ stores, dong, trang = {}, concept = [] }: { stores: Store[]; dong: DongSp[]; trang?: Record<string, SpTrang[]>; concept?: Concept[] }) {
  const v = useMediaViewer(), cay = useCayBang('store'), khung = useRef<HTMLDivElement>(null);
  const tomDs = useMemo(() => stores.map((st) => tom(st, dong, trang[st.ma] ?? [], concept)), [stores, dong, trang, concept]);
  const chuaSo = useMemo(() => shopChuaVaoSo(stores, dong), [stores, dong]);
  const lech = useMemo(() => stores.map((st) => ({ st, ...lechChuan(st) })).filter((x) => x.sai.length || x.thieu.length), [stores]);
  const [themO, datThemO] = useState<TomStore | null>(null);
  /** khối có ảnh mới cho đổi cách xem; kiểu đang chọn của khối (URL ?store_xem) */
  const coAnh = (n: NhomStore) => !laTrong(n) && n.muc.some((m) => m.anh);
  const kieuCua = (s: TomStore, n: NhomStore): CachXem => (coAnh(n) ? ((cay.xem.get(`${s.ma}:${n.ma}`) ?? '') as CachXem) : '');

  // cây của store đã mở: khối + mục qua dongCay (gập + trang), dòng chữ bung chèn SAU khi cắt trang (không đếm vào trang)
  const dongDs: Dong[] = tomDs.flatMap((s): Dong[] => [{ loai: 'store', s }, ...(!cay.moCay.has(s.ma) ? [] : dongCay<Dong>(cay,
    s.nhom.flatMap((n): Dong[] => { const k = kieuCua(s, n);
      return [{ loai: 'nhom', s, n }, ...(k ? [{ loai: 'luoi' as const, s, n, kieu: k }] : n.muc.map((m, i): Dong => ({ loai: 'muc', s, n, m, i })))]; }),
    (d) => (d.loai === 'nhom' ? `${s.ma}:${d.n.ma}` : null),
    (khoa, t, soTrang, tong) => ({ loai: 'trang', s, khoa, trang: t, soTrang, tong }),
  ).flatMap((d): Dong[] => {
    // góp ý #2083: khối có số liệu (Sản phẩm, Dây chuyền, Concept, Nhật ký SX) → dòng tiêu đề cột ngay dưới tên khối
    if (d.loai === 'nhom') { const c = cotSo(d.n); return c.length && !cay.gap.has(`${s.ma}:${d.n.ma}`) && !kieuCua(s, d.n) ? [d, { loai: 'dau', s, n: d.n, cot: c }] : [d]; }
    return d.loai === 'muc' && d.m.chu && cay.gap.has(khoaChu(s, d.n, d.i)) ? [d, { ...d, loai: 'chu' }] : [d]; }))]);
  // góp ý #2086: khối dài có thanh trang → nút cách xem dời xuống cạnh thanh trang (điều khiển xem nằm chung một chỗ)
  const coTrang = new Set(dongDs.flatMap((d) => (d.loai === 'trang' ? [d.khoa] : [])));
  const nutXem = (khoa: string) => { const d = dongDs.find((x): x is Extract<Dong, { loai: 'nhom' }> => x.loai === 'nhom' && `${x.s.ma}:${x.n.ma}` === khoa);
    return d && coAnh(d.n) ? <ChonCachXem value={kieuCua(d.s, d.n)} onChange={(x) => cay.datXem(khoa, x)} /> : null; };
  const laS = (d: Dong): d is Extract<Dong, { loai: 'store' }> => d.loai === 'store';
  const chiS = (f: (s: TomStore) => number | null) => (d: Dong) => (laS(d) ? f(d.s) : null);

  const anhNho = (m: MucStore) => m.anh ? <MediaOpen item={{ url: m.anh, label: m.ten } satisfies MediaViewerItem} onOpen={v.open} title={`${m.ten} — bấm xem ảnh`}>
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img src={m.anh} alt="" width={22} height={22} loading="lazy" style={{ display: 'block', width: 22, height: 22, borderRadius: 4, objectFit: m.nen ? 'contain' : 'cover', background: m.nen ?? 'var(--bg-3)', flex: 'none' }} /></MediaOpen> : null;

  const oMuc = (d: Extract<Dong, { loai: 'muc' }>) => {
    const m = d.m, khChu = khoaChu(d.s, d.n, d.i), phu = m.phu ?? (m.chu && !m.mau ? m.chu.replace(/\s+/g, ' ') : null);
    const tenSt: React.CSSProperties = { flex: 'none', maxWidth: 360, overflow: 'hidden', textOverflow: 'ellipsis' };
    return <OMucCay>
      {anhNho(m)}
      {m.link ? <a {...extLinkProps(m.link)} onClick={(e) => e.stopPropagation()} title={m.ten} style={{ ...tenSt, color: 'inherit', textDecoration: 'underline dotted var(--fg-4)' }}>{m.ten} ↗</a>
        : <span title={m.ten} style={{ ...tenSt, color: laTrong(d.n) ? 'var(--fg-3)' : undefined }}>{m.ten}</span>}
      {m.mau && <span style={{ display: 'inline-flex', gap: 3, flex: 'none' }}>{m.mau.map(([ten, hex]) => <span key={hex} title={`${ten} ${hex}`} style={{ width: 14, height: 14, borderRadius: 3, background: hex, border: '1px solid var(--line)' }} />)}</span>}
      {m.chu && <button type="button" onClick={(e) => { e.stopPropagation(); cay.doiGap(khChu); }} style={{ border: 'none', background: 'none', padding: 0, cursor: 'pointer', color: 'var(--accent)', fontSize: 11, flex: 'none' }}>{cay.gap.has(khChu) ? 'thu' : 'đọc'}</button>}
      {phu && <span style={{ color: 'var(--fg-3)', fontSize: 11, overflow: 'hidden', textOverflow: 'ellipsis', flex: '1 1 0', minWidth: 0 }} title={phu}>{phu}</span>}
      {oSo(cotSo(d.n), (k) => { const x = m.so?.[k]; return x == null || x === '' ? <span style={mo}>–</span> : typeof x === 'number' ? so(x) : x; })}
    </OMucCay>;
  };

  const oStore = (s: TomStore) => { const st = s.st, mo_ = cay.moCay.has(s.ma);
    return <ODauCay mo={mo_} onDoi={() => cay.doi(s.ma)} moTitle={`${mo_ ? 'ẩn' : 'hiện'} ${s.nhom.length} khối của store`} anh={st.logo}
      ten={st.ten} tenTitle={[st.ten, st.khau_hieu].filter(Boolean).join(' — ')}
      menu={<MenuBaCham tieuDe="Store" phu={st.ten} title={`Quản lý ${st.ten}`} groups={[
        { label: 'Store', items: [{ label: `Mở trang store (${st.nen})`, emoji: '🛒', href: st.url, external: true }] },
        { label: 'Cây', items: [{ label: `${mo_ ? 'Ẩn' : 'Hiện'} các khối (${s.nhom.length})`, emoji: '🌳', onClick: () => cay.doi(s.ma) }] },
        ...(st.social?.length ? [{ label: 'Kênh social', items: st.social.map((k) => ({ label: `${k.nen} · ${k.ten}`, emoji: '📣', href: k.url, external: true })) }] : []),
      ]} />}
      trangThai={<span style={{ color: st.trang_thai === 'dang_ban' && s.sp ? 'var(--ok)' : st.trang_thai === 'bi_khoa' ? 'var(--bad)' : 'var(--fg-4)' }}>{st.trang_thai === 'dang_ban' && !s.sp ? 'chưa có sản phẩm' : NHAN_TRANG_THAI[st.trang_thai]}</span>}
      icon={<><SiteFavicon platformKey={pkCua(st.nen.toLowerCase())} size={14} title={`${st.nen} · ${st.url}`} />
        {[...new Set((st.social ?? []).map((k) => pkCua(k.nen.toLowerCase())))].map((pk) => <SiteFavicon key={pk} platformKey={pk} size={14} title={pk} />)}</>} />; };

  const cot: DataColumn<Dong>[] = [
    { key: 'store', align: 'left', width: 440, sortValue: (d) => d.s.ten,
      header: <TieuDeCay nhan="Store" cay={cay} khung={khung} goc={tomDs} khoi={(s) => s.nhom.map((n) => ({ id: n.ma, chu: n.ten }))} />,
      cell: (d) => d.loai === 'trang' ? <OTrangCay cay={cay} khoa={d.khoa} trang={d.trang} soTrang={d.soTrang} tong={d.tong} them={nutXem(d.khoa)} />
        : d.loai === 'chu' ? <OChuCay>{d.m.chu}</OChuCay>
        : d.loai === 'dau' ? <OMucCay><span style={{ flex: '1 1 0' }} />{oSo(d.cot, (k) => <span style={{ color: 'var(--fg-3)', fontSize: 10, textTransform: 'uppercase', letterSpacing: 0.4 }}>{k}</span>)}</OMucCay>
        : d.loai === 'luoi' ? <KhoiLuoi muc={d.n.muc} kieu={d.kieu} onXem={v.open} />
        : d.loai === 'nhom' ? <ONhomCay gap={cay.gap.has(`${d.s.ma}:${d.n.ma}`)} onDoi={() => cay.doiGap(`${d.s.ma}:${d.n.ma}`)} ten={d.n.ten} so={laTrong(d.n) ? 0 : d.n.muc.length}
          them={<>{coAnh(d.n) && !coTrang.has(`${d.s.ma}:${d.n.ma}`) && <ChonCachXem value={kieuCua(d.s, d.n)} onChange={(x) => cay.datXem(`${d.s.ma}:${d.n.ma}`, x)} />}
            {d.n.ma === 'concept' && <button type="button" onClick={() => datThemO(d.s)} style={{ border: '1px solid var(--line)', borderRadius: 5, background: 'var(--bg-2)', color: 'var(--accent)', fontSize: 11, padding: '1px 8px', cursor: 'pointer' }}>+ Thêm</button>}</>} />
        : d.loai === 'muc' ? oMuc(d) : oStore(d.s) },
    { key: 'sp', header: 'Đang bán', width: 80, sortValue: chiS((s) => s.sp), cellTitle: (d) => (laS(d) ? 'món đang bán (sổ bán + trang công khai)' : undefined),
      cell: (d) => (!laS(d) ? null : d.s.sp ? <b style={{ fontVariantNumeric: 'tabular-nums' }}>{so(d.s.sp)}</b> : <span style={mo}>0</span>) },
    { key: 'sx', header: 'Đang sx', width: 76, sortValue: chiS((s) => s.sx), cellTitle: (d) => (laS(d) ? 'món dự kiến / đang làm / sẵn sàng / chờ duyệt — xem khối 🏭 Dây chuyền' : undefined),
      cell: (d) => (!laS(d) ? null : d.s.sx ? so(d.s.sx) : <span style={mo}>0</span>) },
    { key: 'don', header: 'Đơn', width: 64, sortValue: chiS((s) => s.don), cellTitle: (d) => (laS(d) ? '"–" = nền chưa có máy đọc đơn (khác 0)' : undefined),
      cell: (d) => (!laS(d) ? null : d.s.don == null ? <span style={mo}>–</span> : so(d.s.don)) },
    { key: 'social', header: 'Kênh social', width: 92, sortValue: chiS((s) => s.social), cell: (d) => (!laS(d) ? null : d.s.social ? so(d.s.social) : <span style={mo}>0</span>) },
    { key: 'nhom', header: 'Khối', width: 64, sortValue: chiS((s) => s.nhom.length), cell: (d) => (laS(d) ? so(d.s.nhom.length) : null) },
    { key: 'muc', header: 'Mục', width: 64, sortValue: chiS((s) => s.muc), cellTitle: (d) => (laS(d) ? 'tổng mục trong mọi khối (logo, mẫu, phân tích…)' : undefined), cell: (d) => (laS(d) ? so(d.s.muc) : null) },
  ];

  return (
    <Panel title="🏬 Store" subtitle={MO_TA_PANEL}>
      <style>{CSS_CAY_BANG}</style>
      {chuaSo.length > 0 && <div role="alert" style={{ fontSize: 12, padding: '8px 10px', marginBottom: 8, borderRadius: 6, border: '1px solid var(--warn)', background: 'color-mix(in srgb, var(--warn) 10%, transparent)' }}>
        ⚠ <b>{chuaSo.length} shop đang có sản phẩm nhưng chưa vào sổ Store</b> (sổ là nguồn duy nhất của kênh sản phẩm): {chuaSo.map((c) => `${c.ten} (${c.sp})`).join(', ')}.
        {' '}Thêm vào <code>apps/web/src/lib/store/so-store.json</code> (khoá <code>shop</code>: {chuaSo.map((c) => c.khoa).join(', ')}).</div>}
      {lech.length > 0 && <div role="alert" style={{ fontSize: 12, padding: '8px 10px', marginBottom: 8, borderRadius: 6, border: '1px solid var(--warn)', background: 'color-mix(in srgb, var(--warn) 10%, transparent)' }}>
        ⚠ <b>{lech.length} store lệch khuôn store</b> (KHUON_NHOM trong <code>apps/web/src/lib/store/so-store.ts</code>): {lech.map((x) => `${x.st.ten}: ${[...x.sai, ...x.thieu.map((m) => `chưa có ${m} (cần thiết kế)`)].join('; ')}`).join(' · ')}</div>}
      {tomDs.length ? <div ref={khung} className="cay-bang"><DataTable rows={dongDs} columns={cot}
        getRowKey={(d) => (d.loai === 'store' ? d.s.ma : d.loai === 'nhom' ? `${d.s.ma}/${d.n.ma}` : d.loai === 'trang' ? `${d.khoa}/trang` : d.loai === 'luoi' ? `${d.s.ma}/${d.n.ma}/luoi` : d.loai === 'dau' ? `${d.s.ma}/${d.n.ma}/dau` : `${d.s.ma}/${d.n.ma}/${d.loai}/${d.i}`)}
        rowData={(d) => duLieuDongCay(d.s.ma, d.loai === 'nhom' ? d.n.ma : null, d.loai === 'store')}
        persistKey="kenh-sp-store" fixedLayout fullRow={(d) => d.loai !== 'store'}
        minWidth={440 + 84 + 64 + 92 + 64 + 64} card /></div>
        : <div style={{ fontSize: 12, color: 'var(--fg-3)' }}>chưa có store nào — thêm vào apps/web/src/lib/store/so-store.json</div>}
      {v.node}
      {themO && <ThemConcept store={themO.ma} tenStore={themO.ten} onClose={() => datThemO(null)} />}
    </Panel>
  );
}
