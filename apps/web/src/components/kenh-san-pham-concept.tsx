'use client';
// 💡 Concept + cách xem khối của Store (anh 06/12/2026): "group Concept lưu các mẫu sinh từ nano… nút thêm thủ công từ ảnh, url, spy…
// group sản phẩm có option xem theo nhiều dạng như catalog, carousel". Khối có ảnh xem được 3 kiểu: Danh sách (cây) · Catalog (lưới thẻ) · Carousel (trượt ngang).
import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { ImageAttach } from '@/components/ui/image-attach';
import { THUT_MUC } from '@/components/ui/cay-bang';
import { Drawer, MediaOpen, ModalHeader, SearchInput, Segmented, type MediaViewerItem } from '@/components/ui';
import { extLinkProps } from '@/lib/external-url';
import { doiTrangThaiConcept, themConceptAnh, themConceptSpy, themConceptUrl, timSpy, type KetQuaSpy } from '@/lib/actions/store-concept';
import type { MucStore, TrangThaiConcept } from '@/lib/store/so-store';

export type CachXem = '' | 'luoi' | 'truot';
export const CACH_XEM: { value: CachXem; label: string; title: string }[] = [
  { value: '', label: 'Danh sách', title: 'mỗi mục một dòng trong cây' },
  { value: 'luoi', label: 'Catalog', title: 'lưới thẻ ảnh' },
  { value: 'truot', label: 'Carousel', title: 'một hàng thẻ lớn trượt ngang' },
];

const loiCss: React.CSSProperties = { marginTop: 8, padding: '8px 10px', borderRadius: 6, border: '1px solid var(--err)', color: 'var(--err)', fontSize: 12, whiteSpace: 'pre-wrap' };

/** Một thẻ mục (catalog / carousel): ảnh vuông bấm xem lớn · tên (↗ nếu có link) · dòng phụ · nút Chọn / Bỏ cho concept */
function TheMuc({ m, co, onXem }: { m: MucStore; co: number; onXem: (it: MediaViewerItem) => void }) {
  const router = useRouter(), [dang, chay] = useTransition(), [loi, datLoi] = useState('');
  const doi = (tt: TrangThaiConcept) => chay(async () => { const r = await doiTrangThaiConcept(m.concept!.id, tt); if (r.ok) { datLoi(''); router.refresh(); } else datLoi(r.loi); });
  const tt = m.concept?.trang_thai;
  const nut = (nhan: string, gt: TrangThaiConcept, mau: string) => <button type="button" disabled={dang} onClick={() => doi(tt === gt ? 'moi' : gt)}
    title={tt === gt ? 'bấm lần nữa để rút khỏi hàng (về "mới")' : gt === 'chon' ? 'máy iMac tự sản xuất mẫu này theo khuôn 9 bước rồi đăng lên các chợ — lượt kế, mỗi 30 phút một mẫu' : undefined}
    style={{ flex: 1, fontSize: 11, padding: '3px 0', borderRadius: 5, cursor: 'pointer', border: `1px solid ${tt === gt ? mau : 'var(--line)'}`, background: tt === gt ? mau : 'var(--bg-2)', color: tt === gt ? '#fff' : 'var(--fg-2)' }}>{nhan}</button>;
  return <div style={{ width: co, flex: 'none', scrollSnapAlign: 'start', border: `1px solid ${tt === 'loi' ? 'var(--err)' : tt === 'chon' || tt === 'dang_lam' || tt === 'xong' ? 'var(--ok)' : 'var(--line)'}`, borderRadius: 8, overflow: 'hidden', background: 'var(--bg-1)', opacity: tt === 'bo' ? 0.5 : 1, display: 'flex', flexDirection: 'column' }}>
    {m.anh ? <MediaOpen item={{ url: m.anh, label: m.ten }} onOpen={onXem} title={`${m.ten} — bấm xem lớn`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={m.anh} alt={m.ten} loading="lazy" style={{ display: 'block', width: co, height: co, objectFit: m.nen ? 'contain' : 'cover', background: m.nen ?? 'var(--bg-3)' }} /></MediaOpen>
      : <div style={{ width: co, height: co, display: 'grid', placeItems: 'center', background: 'var(--bg-3)', color: 'var(--fg-4)', fontSize: 11 }}>chưa có ảnh</div>}
    <div style={{ padding: '6px 8px', display: 'grid', gap: 3, fontFamily: 'var(--font-sans)' }}>
      {m.link ? <a {...extLinkProps(m.link)} title={m.ten} style={{ fontSize: 12, fontWeight: 600, color: 'var(--fg-1)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{m.ten} ↗</a>
        : <span title={m.ten} style={{ fontSize: 12, fontWeight: 600, color: 'var(--fg-1)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{m.ten}</span>}
      {(() => { const t = [...Object.values(m.so ?? {}).filter((x) => x != null && x !== ''), m.phu].filter(Boolean).join(' · ');
        return t ? <span title={t} style={{ fontSize: 11, color: 'var(--fg-3)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{t}</span> : null; })()}
      {/* chọn = xếp hàng cho máy iMac (xuong-3d/tu-lam.mjs) tự SX + đăng chợ; đang làm / xong thì khoá nút, lỗi thì cho xếp lại */}
      {m.concept && (tt === 'dang_lam' || tt === 'xong'
        ? <span style={{ fontSize: 11, marginTop: 2, color: tt === 'xong' ? 'var(--ok)' : 'var(--accent)' }}>{tt === 'xong' ? '✓ máy đã làm + đăng chợ' : '⚙ máy iMac đang sản xuất…'}</span>
        : <span style={{ display: 'flex', gap: 4, marginTop: 2 }}>{tt === 'loi' ? nut('↻ Làm lại', 'chon', 'var(--ok)') : nut(tt === 'chon' ? '⏳ Chờ máy' : '✓ Chọn làm', 'chon', 'var(--ok)')}{nut('✕ Bỏ', 'bo', 'var(--fg-3)')}</span>)}
      {tt === 'loi' && m.concept?.ket_qua && <span title={m.concept.ket_qua} style={{ fontSize: 11, color: 'var(--err)', whiteSpace: 'normal' }}>{m.concept.ket_qua.slice(0, 200)}</span>}
      {loi && <span style={{ fontSize: 11, color: 'var(--err)' }}>{loi}</span>}
    </div>
  </div>;
}

/** Ruột khối ở kiểu Catalog / Carousel (một dòng tràn cả bảng, thay cho các dòng mục) */
export function KhoiLuoi({ muc, kieu, onXem }: { muc: MucStore[]; kieu: 'luoi' | 'truot'; onXem: (it: MediaViewerItem) => void }) {
  const co = kieu === 'truot' ? 240 : 150;
  // thụt đúng mức dòng mục của cây + vạch nhánh bên trái: lưới nằm TRONG store, không trôi ra mép bảng (anh 06/12/2026)
  return <div style={{ marginLeft: THUT_MUC, borderLeft: '1px solid var(--line)', padding: '8px 12px 10px 12px', minWidth: 0 }}>
    <div style={{ display: kieu === 'truot' ? 'flex' : 'grid', gap: 10, whiteSpace: 'normal',
      ...(kieu === 'truot' ? { overflowX: 'auto', scrollSnapType: 'x mandatory', paddingBottom: 6 } : { gridTemplateColumns: `repeat(auto-fill, ${co}px)` }) }}>
      {muc.map((m, i) => <TheMuc key={`${m.ten}-${i}`} m={m} co={co} onXem={onXem} />)}
    </div>
  </div>;
}

/** Chọn cách xem — đặt trên dòng khối (ONhomCay them=…) */
export function ChonCachXem({ value, onChange }: { value: CachXem; onChange: (v: CachXem) => void }) {
  return <Segmented size="xs" options={CACH_XEM} value={value} onChange={onChange} />;
}

type Loi = 'anh' | 'url' | 'spy';
/** Ngăn kéo "+ Thêm concept": ảnh tải lên · dán URL · chọn từ spy */
export function ThemConcept({ store, tenStore, onClose }: { store: string; tenStore: string; onClose: () => void }) {
  const router = useRouter(), [dang, chay] = useTransition();
  const [loi, datLoi] = useState<Loi>('anh'), [ten, datTen] = useState(''), [anh, datAnh] = useState<string[]>([]), [url, datUrl] = useState('');
  const [q, datQ] = useState(''), [kq, datKq] = useState<KetQuaSpy[] | null>(null), [baoLoi, datBaoLoi] = useState(''), [bao, datBao] = useState('');
  const xong = (r: { ok: true; so: number } | { ok: false; loi: string }, sau?: () => void) => {
    if (!r.ok) { datBaoLoi(r.loi); return; }
    datBaoLoi(''); datBao(`✓ Đã thêm ${r.so} concept`); sau?.(); router.refresh();
  };
  const o: React.CSSProperties = { width: '100%', padding: '6px 8px', borderRadius: 6, border: '1px solid var(--line)', background: 'var(--bg-1)', color: 'var(--fg-1)', fontSize: 13 };
  return <Drawer onClose={onClose} width={640} dirty={anh.length > 0 || !!url}>
    <ModalHeader kind="generic" action="create" title="Thêm concept" subtitle={`${tenStore} · 💡 Concept`} onClose={onClose} />
    <div style={{ display: 'grid', gap: 12, marginTop: 12, fontFamily: 'var(--font-sans)' }}>
      <Segmented options={[{ value: 'anh' as Loi, label: 'Ảnh' }, { value: 'url' as Loi, label: 'URL' }, { value: 'spy' as Loi, label: 'Spy' }]} value={loi} onChange={(v) => { datLoi(v); datBaoLoi(''); datBao(''); }} />
      <label style={{ display: 'grid', gap: 4, fontSize: 12, color: 'var(--fg-3)' }}>Tên concept (để trống = tên tự đặt)
        <input value={ten} onChange={(e) => datTen(e.target.value)} placeholder="vd Seigaiha Wave Ring" style={o} /></label>

      {loi === 'anh' && <>
        <ImageAttach value={anh} onChange={datAnh} folder="store-concept" max={12} />
        <button type="button" className="btn primary" disabled={dang || !anh.length} onClick={() => chay(async () => xong(await themConceptAnh(store, anh, ten), () => datAnh([])))}>
          {dang ? 'Đang lưu…' : `Lưu ${anh.length || ''} ảnh thành concept`}</button></>}

      {loi === 'url' && <>
        <label style={{ display: 'grid', gap: 4, fontSize: 12, color: 'var(--fg-3)' }}>Link ảnh (máy tải ảnh về kho, link gốc giữ làm nguồn)
          <input value={url} onChange={(e) => datUrl(e.target.value)} placeholder="https://…/anh.jpg" style={o} /></label>
        <button type="button" className="btn primary" disabled={dang || !/^https?:\/\//.test(url.trim())} onClick={() => chay(async () => xong(await themConceptUrl(store, url, ten), () => datUrl('')))}>
          {dang ? 'Đang tải ảnh…' : 'Thêm từ URL'}</button></>}

      {loi === 'spy' && <>
        <form onSubmit={(e) => { e.preventDefault(); chay(async () => { const r = await timSpy(q); if (r.ok) { datKq(r.ds); datBaoLoi(''); } else datBaoLoi(r.loi); }); }} style={{ display: 'flex', gap: 8 }}>
          <SearchInput value={q} onChange={datQ} placeholder="từ khoá QC (vd filigree ring)" width={360} autoFocus />
          <button type="submit" className="btn" disabled={dang || !q.trim()}>{dang ? 'Đang tìm…' : 'Tìm trong spy'}</button>
        </form>
        {kq && (kq.length ? <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, 140px)', gap: 8 }}>
          {kq.map((x) => <button key={x.library_id + x.anh} type="button" disabled={dang} title={`${x.page_ten}\n${x.noi_dung}\n\nbấm để thêm thành concept`}
            onClick={() => chay(async () => xong(await themConceptSpy(store, x, ten)))}
            style={{ padding: 0, border: '1px solid var(--line)', borderRadius: 6, overflow: 'hidden', background: 'var(--bg-1)', cursor: 'pointer', textAlign: 'left' }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={x.anh} alt="" loading="lazy" style={{ display: 'block', width: 140, height: 140, objectFit: 'cover' }} />
            <span style={{ display: 'block', padding: '3px 6px', fontSize: 11, color: 'var(--fg-2)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{x.page_ten || '—'}</span>
          </button>)}</div>
          : <div style={{ fontSize: 12, color: 'var(--fg-3)' }}>spy không có QC nào còn ảnh xem được cho từ khoá này (ảnh Meta hết hạn sau vài ngày; chỉ QC mới cào mới còn)</div>)}</>}

      {bao && !baoLoi && <div style={{ fontSize: 12, color: 'var(--ok)' }}>{bao}</div>}
      {baoLoi && <div style={loiCss}>Không thêm được: {baoLoi}</div>}
    </div>
  </Drawer>;
}
