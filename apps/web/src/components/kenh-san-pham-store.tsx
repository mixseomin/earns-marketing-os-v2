'use client';
// STORE trên Kênh sản phẩm (anh 04/12/2026): mỗi store tổ chức như một kênh nội dung — cây store → nhóm (triết lý, mô tả, nhận diện, phân tích,
// mẫu sản xuất, khuôn…) → lưới mục phân trang trong từng nhóm. Ảnh của mình mở tại chỗ bằng MediaViewer (không target=_blank).
// Mở/gập ở URL: ?st=<mã store> · ?stn=<mã store>/<mã nhóm> (một nhóm mở một lúc, giống cây kênh nội dung).
import { useMemo } from 'react';
import { MediaOpen, NutCay, Pager, Pill, useMediaViewer, usePaged, type MediaViewerItem } from '@/components/ui';
import { useShallowParam } from '@/lib/url-shallow';
import { extLinkProps } from '@/lib/external-url';
import { nhomStore, type MucStore, type NhomStore, type SpTrang, type Store } from '@/lib/store/so-store';
import type { DongSp } from '@/lib/tai-san/loai-sp';

const phu: React.CSSProperties = { color: 'var(--fg-3)' };
const KHO = 8;   // mục mỗi trang của một nhóm

function The({ m, mo }: { m: MucStore; mo: (it: MediaViewerItem) => void }) {
  const khung: React.CSSProperties = { display: 'grid', gap: 6, alignContent: 'start', border: '1px solid var(--line)', borderRadius: 8, padding: 8, background: 'var(--bg-1)', minWidth: 0 };
  const tieuDe = <div style={{ fontSize: 13, fontWeight: 600 }}>{m.link ? <a {...extLinkProps(m.link)} style={{ color: 'var(--fg-1)', textDecoration: 'none' }}>{m.ten} <span style={phu}>↗</span></a> : m.ten}</div>;
  return (
    <div style={{ ...khung, gridColumn: (m.chu || m.mau) && !m.anh ? '1 / -1' : undefined }}>
      {m.anh && (
        <MediaOpen item={{ url: m.anh, label: m.ten }} onOpen={mo}>
          <div style={{ aspectRatio: '1 / 1', borderRadius: 6, overflow: 'hidden', background: m.nen ?? 'var(--bg-2)', display: 'grid', placeItems: 'center' }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={m.anh} alt={m.ten} loading="lazy" style={{ width: '100%', height: '100%', objectFit: m.nen ? 'contain' : 'cover', padding: m.nen ? '12%' : 0 }} />
          </div>
        </MediaOpen>
      )}
      {tieuDe}
      {m.phu && <div style={{ fontSize: 12, ...phu }}>{m.phu}</div>}
      {m.mau && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(110px, 1fr))', gap: 6 }}>
          {m.mau.map(([ten, hex]) => (
            <div key={hex} style={{ display: 'grid', gap: 3 }}>
              <div style={{ height: 34, borderRadius: 6, background: hex, border: '1px solid var(--line)' }} />
              <div style={{ fontSize: 11.5 }}>{ten} <span style={{ ...phu, fontFamily: 'var(--font-mono)' }}>{hex}</span></div>
            </div>))}
        </div>)}
      {m.chu && <div style={{ fontSize: 12.5, lineHeight: 1.55, color: 'var(--fg-2)', whiteSpace: 'pre-wrap' }}>{m.chu}</div>}
    </div>
  );
}

function LuoiNhom({ n, mo }: { n: NhomStore; mo: (it: MediaViewerItem) => void }) {
  const p = usePaged(n.muc, KHO);
  return (
    <div style={{ padding: '4px 0 10px' }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(190px, 1fr))', gap: 8 }}>
        {p.pageItems.map((m, i) => <The key={`${p.page}-${i}`} m={m} mo={mo} />)}
      </div>
      <Pager page={p.page} pageCount={p.pageCount} total={p.total} pageSize={p.pageSize} onPage={p.setPage} />
    </div>
  );
}

function CayStore({ st, dong, trang, mo }: { st: Store; dong: DongSp[]; trang: SpTrang[]; mo: (it: MediaViewerItem) => void }) {
  const [moSt, datSt] = useShallowParam('st', '');
  const [moN, datN] = useShallowParam('stn', '');
  const nhom = useMemo(() => nhomStore(st, dong, trang), [st, dong, trang]);
  const dangMo = moSt === st.ma || moSt === '';   // chưa chọn store nào → mở store đầu (thường chỉ một)
  return (
    <NutCay mo={dangMo} onDoi={() => datSt(dangMo ? '-' : st.ma)}
      dau={<img src={st.logo} alt={st.ten} width={36} height={36} style={{ borderRadius: 8, flex: 'none' }} />}
      ten={<><b style={{ fontWeight: 600 }}>{st.ten}</b><Pill color="var(--fg-3)" label={st.nen} size="xs" tone="soft" uppercase={false} mono={false} />
        <a {...extLinkProps(st.url)} onClick={(e) => e.stopPropagation()} style={{ fontSize: 12, ...phu }}>{st.url.replace(/^https?:\/\//, '')} ↗</a></>}
      phu={[st.khau_hieu, st.tk ? `tài khoản vault #${st.tk}` : null, `${nhom.length} nhóm`].filter(Boolean).join(' · ')}>
      {nhom.map((n) => {
        const khoa = `${st.ma}/${n.ma}`;
        const mo1 = moN === khoa || (moN === '' && n.ma === 'san-pham');   // chưa chọn nhóm → mở sẵn Sản phẩm
        // Gập ghi '-' (không phải ''): '' = "chưa chọn" → Sản phẩm mở lại ngay, bấm gập không ăn (góp ý #2055 "nút đóng mở rất chậm").
        // Không vẽ mo_ta dưới tên nhóm (anh #2055 "bỏ các mô tả ở dưới chân").
        return (
          <NutCay key={khoa} mo={mo1} onDoi={() => datN(mo1 ? '-' : khoa)}
            ten={<><span style={{ fontWeight: 600 }}>{n.ten}</span><span style={{ ...phu, fontSize: 12 }}>{n.muc.length}</span></>}>
            {mo1 ? <LuoiNhom n={n} mo={mo} /> : <span />}
          </NutCay>);
      })}
    </NutCay>
  );
}

/** Widget Store: mọi store trong sổ apps/web/src/lib/store/so-store.json. */
export function KenhSanPhamStore({ stores, dong, trang = {} }: { stores: Store[]; dong: DongSp[]; trang?: Record<string, SpTrang[]> }) {
  const v = useMediaViewer();
  return (
    <div role="tree" style={{ minWidth: 0 }}>
      {stores.length ? stores.map((st) => <CayStore key={st.ma} st={st} dong={dong} trang={trang[st.ma] ?? []} mo={v.open} />)
        : <div style={{ fontSize: 12, ...phu }}>chưa có store nào — thêm vào apps/web/src/lib/store/so-store.json</div>}
      {v.node}
    </div>
  );
}
