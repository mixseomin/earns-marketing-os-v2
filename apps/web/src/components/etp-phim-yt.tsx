'use client';
// 📺 KHỐI "PHIM YOUTUBE CHƯA CÓ Ở ETHO" — tab Camp › Theo phim, dưới khối phim Đội / Spy (anh 13/12/2026: "phim mới thì sẽ cần show ra etp2 trước để tao review trước").
// Máy tìm (apps/etp/phim_youtube.py) → anh xem ở đây: ảnh, tên (bấm mở YouTube), kênh, thời lượng, lượt xem, xem/ngày, ngày đăng, đã soát Etho chưa → ✓ Duyệt / ✗ Bỏ.
// Bản etp.on.tc (anh 16/12/2026 "Show danh sách Film Youtube này sang etp.on"): CHỈ XEM — chép khối etp2, bỏ nút ✓ Duyệt / ✗ Bỏ / 🚀 Lên camp (duyệt vẫn chỉ ở etp2).
// Panel phụ → mặc định GẬP (YDNI luật 5), mở / gập nhớ theo máy.
// cay-tu-ve-ok: ▾/▸ chỉ là nút gập cả khối (cùng kiểu khối PhimDoiChuaCo ngay trên), bảng bên trong phẳng, không có cây.
import { useEffect, useMemo, useState } from 'react';
import { DataTable, type DataColumn } from '@/components/ui';
import { docPhimYt, type DuPhimYt, type PhimYt } from '@/lib/actions/etp-phim-yt';
import { MO_SO, Dem } from '@/components/etp-so';

const KHOA = 'etp-phim-yt.mo';
const ngoai = (u: string) => `https://href.li/?${u}`;   // link ra ngoài che referrer
const TT: Record<PhimYt['tt'], { dau: string; chu: string; mau?: string }> = { moi: { dau: '•', chu: 'chờ anh duyệt ở etp2', mau: MO_SO }, duyet: { dau: '✓', chu: 'đã duyệt — đang nhập lên Etho', mau: '#22c55e' },
  bo: { dau: '✗', chu: 'đã bỏ', mau: MO_SO }, da_nhap: { dau: '📥', chu: 'đã nhập lên Etho', mau: '#60a5fa' }, loi: { dau: '⚠', chu: 'nhập lên Etho lỗi', mau: '#ef4444' },
  cam: { dau: '⛔', chu: 'CẤM — kênh dính bản quyền (phim lấy từ nguồn trả phí), không duyệt / nhập được', mau: '#ef4444' } };   // anh 15/12/2026 "Phải block + cấm để ko dùng đến chúng"
const xemGon = (v: number | null) => (v == null ? '—' : v >= 1e6 ? `${(v / 1e6).toFixed(1)}M` : v >= 1e3 ? `${Math.round(v / 1e3)}K` : String(v));
const ngayVn = (s: string | null) => (s ? `${s.slice(8, 10)}/${s.slice(5, 7)}` : '—');
const tuoi = (s: string | null) => (s ? Math.max(1, Math.round((Date.now() - new Date(s).getTime()) / 86_400_000)) : null);
const xemNgay = (r: PhimYt) => { const t = tuoi(r.dang); return t && r.xem != null ? r.xem / t : null; };
type Loc = 'moi' | 'duyet' | 'tat';
const hop = (r: PhimYt, t: Loc) => (t === 'tat' ? true : t === 'moi' ? r.tt === 'moi' : r.tt === 'duyet' || r.tt === 'da_nhap' || r.tt === 'loi');
const roiChu = (chi: number, thu: number) => (chi > 0 ? `${Math.round(((thu - chi) / chi) * 100)}%` : '—');
const mauRoi = (chi: number, thu: number) => (chi <= 0 ? MO_SO : thu >= chi ? '#22c55e' : '#ef4444');
const NUT = { fontSize: 11.5, padding: '2px 8px', borderRadius: 6, border: '1px solid var(--line-2)', background: 'var(--bg-2)', cursor: 'pointer' } as const;
const HOP_LOI = { padding: '6px 10px', borderRadius: 6, background: 'rgba(220,38,38,.12)', color: 'var(--neon-red, #f87171)', fontSize: 12 } as const;

export function PhimYoutube() {
  const [du, setDu] = useState<DuPhimYt | null>(null);
  const [loi, setLoi] = useState<string | null>(null);
  const [mo, setMo] = useState(false);
  const [loc, setLoc] = useState<Loc>('moi');
  useEffect(() => { try { if (localStorage.getItem(KHOA) === '1') setMo(true); } catch { /* giữ mặc định gập */ } }, []);
  const doc = () => docPhimYt().then((r) => { if ('loi' in r) setLoi(r.loi); else { setDu(r); setLoi(null); } }).catch((e) => setLoi(String(e?.message ?? e)));
  useEffect(() => { void doc(); }, []);
  const ds = useMemo(() => (du?.ds ?? []).filter((r) => hop(r, loc)), [du, loc]);
  const dem = (t: Loc) => (du?.ds ?? []).filter((r) => hop(r, t)).length;
  const cot: DataColumn<PhimYt>[] = [
    { key: 'tt', header: '', title: 'trạng thái — rê chuột xem', align: 'center', width: 34, sortValue: (r) => r.tt,
      cell: (r) => <span data-phim-yt-tt={r.tt} title={TT[r.tt].chu + (r.duyet_ai && r.tt !== 'moi' ? ` · bởi ${r.duyet_ai}` : '') + (r.ly ? ` · ${r.ly}` : '')} style={{ color: TT[r.tt].mau, cursor: 'help' }}>{TT[r.tt].dau}</span> },
    { key: 'phim', header: 'Phim YouTube', align: 'left', width: 380, sortValue: (r) => r.ten, cell: (r) => <span style={{ display: 'flex', gap: 8, alignItems: 'center', minWidth: 0 }}>
      <img src={`https://i.ytimg.com/vi/${r.id}/mqdefault.jpg`} alt="" loading="lazy" style={{ width: 64, height: 36, objectFit: 'cover', borderRadius: 3, flex: 'none' }} />
      <a href={ngoai(`https://www.youtube.com/watch?v=${r.id}`)} target="_blank" rel="noreferrer" title={`mở trên YouTube — ${r.ten}`}
        style={{ minWidth: 0, color: 'inherit', lineHeight: 1.25, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden', wordBreak: 'break-word' }}>{r.ten}</a></span> },
    { key: 'duyet', header: '', align: 'left', width: 110, cell: (r) => r.tt === 'cam'
      ? <span data-phim-yt-cam={r.id} title={r.ly ?? TT.cam.chu} style={{ color: '#ef4444', fontSize: 11.5, cursor: 'help' }}>⛔ cấm — bản quyền</span>
      : r.tt === 'da_nhap' && r.cid ? <span style={{ fontSize: 11.5, color: '#60a5fa' }} title="mã phim trên Etho">Etho #{r.cid}</span> : null },
    { key: 'hs', header: 'Camp · Chi · ROI', title: 'phim đã nhập: số camp nhà · tiền chi · ROI % trọn đời camp của phim', width: 140, sortValue: (r) => r.chi,
      cell: (r) => r.tt !== 'da_nhap' ? <span style={{ color: MO_SO }}>—</span> : !r.camp ? <span style={{ color: MO_SO }} title="chưa có camp">0 camp</span>
        : <span title={`${r.camp} camp · chi $${r.chi.toFixed(2)} · thu $${r.thu.toFixed(2)}`}>{r.camp} · ${Math.round(r.chi)} · <b style={{ color: mauRoi(r.chi, r.thu) }}>{roiChu(r.chi, r.thu)}</b></span> },
    { key: 'kenh', header: 'Kênh', align: 'left', width: 150, sortValue: (r) => r.kenh ?? '', cell: (r) => r.kenh_url
      ? <a href={ngoai(r.kenh_url)} target="_blank" rel="noreferrer" style={{ color: 'inherit', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', display: 'block' }} title={r.kenh ?? ''}>{r.kenh ?? '—'}</a> : <span>{r.kenh ?? '—'}</span> },
    { key: 'giay', header: 'Dài', title: 'thời lượng video (phút)', width: 56, sortValue: (r) => r.giay ?? 0, cell: (r) => <span>{r.giay ? `${Math.round(r.giay / 60)}p` : '—'}</span> },
    { key: 'xem', header: 'Lượt xem', width: 80, sortValue: (r) => r.xem ?? -1, cell: (r) => <b title={r.xem != null ? r.xem.toLocaleString('vi-VN') : ''}>{xemGon(r.xem)}</b> },
    { key: 'xn', header: 'Xem / ngày', title: 'lượt xem chia số ngày từ lúc đăng — phim đang lên nhanh', width: 84, sortValue: (r) => xemNgay(r) ?? -1,
      cell: (r) => { const v = xemNgay(r); return <span style={{ color: v == null ? MO_SO : undefined }}>{v == null ? '—' : xemGon(Math.round(v))}</span>; } },
    { key: 'dang', header: 'Đăng', title: 'ngày đăng trên YouTube (— = chưa đọc được ngày)', width: 60, sortValue: (r) => r.dang ?? '', cell: (r) => <span style={{ color: r.dang ? undefined : MO_SO }}>{ngayVn(r.dang)}</span> },
    { key: 'etho', header: 'Soát Etho', title: '✓ = đã hỏi Crawl movie của Etho, Etho báo chưa có · — = mới lọc theo mã video + tên trong kho', align: 'center', width: 70,
      sortValue: (r) => (r.soat_etho ? 1 : 0), cell: (r) => r.soat_etho ? <span style={{ color: '#22c55e' }} title="Crawl movie của Etho báo chưa có phim này">✓</span> : <span style={{ color: MO_SO }} title="chưa hỏi Crawl movie — mới lọc theo mã + tên">—</span> },
  ];
  const doi = () => setMo((v) => { try { localStorage.setItem(KHOA, v ? '0' : '1'); } catch { /* bỏ qua */ } return !v; });
  const nut = (t: Loc, chu: string) => <button key={t} data-phim-yt-loc={t} onClick={() => setLoc(t)} style={{ ...NUT, background: loc === t ? 'var(--bg-3)' : 'var(--bg-2)', fontWeight: loc === t ? 700 : 400 }}>{chu} <Dem v={dem(t)} /></button>;
  return <section data-phim-yt style={{ border: '1px solid var(--line-2)', borderRadius: 8, marginBottom: 10, background: 'var(--bg-1)' }}>
    <button onClick={doi} style={{ display: 'flex', width: '100%', alignItems: 'center', gap: 8, padding: '7px 10px', background: 'none', border: 0, cursor: 'pointer', color: 'inherit', textAlign: 'left' }}>
      <span style={{ fontSize: 11, color: MO_SO }}>{mo ? '▾' : '▸'}</span>
      <b style={{ fontSize: 12.5 }}>📺 Phim YouTube chưa có ở Etho</b>
      <span style={{ fontSize: 11.5, color: MO_SO }} title={du ? `máy quét ${du.so_kenh} kênh · đã loại ${du.trung} phim Etho có rồi` : ''}>{du ? `${dem('moi')} chờ duyệt · ${du.so_kenh} kênh` : loi ? '' : 'đang đọc…'}</span>
      {du?.quet ? <span style={{ marginLeft: 'auto', fontSize: 11, color: MO_SO }} title="lần máy quét YouTube gần nhất">quét {du.quet}</span> : null}
    </button>
    {loi ? <div style={{ ...HOP_LOI, margin: '0 10px 8px' }}>Không đọc được danh sách phim YouTube: {loi}</div> : null}
    {mo && du ? <div style={{ padding: '0 6px 6px' }}>
      <div style={{ display: 'flex', gap: 6, alignItems: 'center', padding: '0 4px 6px', fontSize: 11.5, color: MO_SO }}>
        {nut('moi', 'Chờ duyệt')}{nut('duyet', 'Đã duyệt')}{nut('tat', 'Tất cả')}
        <span style={{ cursor: 'help' }} title="chỉ xem — duyệt / bỏ / nhập lên Etho làm ở etp2">ℹ</span>
        <span data-phim-yt-hs style={{ marginLeft: 'auto' }} title={`camp nhà, ${du.hs.ky} ngày gần nhất (ngày chưa khép tới 7h sáng) — phim YouTube đã nhập so với cả nhà`}>
          Phim YouTube {du.hs.ky} ngày: {du.hs.yt.camp} camp · chi ${Math.round(du.hs.yt.chi)} · ROI <b style={{ color: mauRoi(du.hs.yt.chi, du.hs.yt.thu) }}>{roiChu(du.hs.yt.chi, du.hs.yt.thu)}</b>
          {' '}· cả nhà <b style={{ color: mauRoi(du.hs.nha.chi, du.hs.nha.thu) }}>{roiChu(du.hs.nha.chi, du.hs.nha.thu)}</b></span>
      </div>
      {ds.length ? <DataTable rows={ds} columns={cot} getRowKey={(r) => r.id} persistKey="etp-phim-yt" minWidth={1000} cuonNgang pageSize={10} defaultSort={[{ key: 'xn', dir: 'desc' }]}
        searchText={(r) => `${r.id} ${r.ten} ${r.kenh ?? ''}`} searchPlaceholder="Tìm phim, kênh…" />
        : <div style={{ padding: '0 4px 6px', fontSize: 12, color: MO_SO }}>Không có phim nào ở mục này.</div>}
    </div> : null}
  </section>;
}
