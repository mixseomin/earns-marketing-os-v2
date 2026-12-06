'use client';
// LƯỚI WIDGET của /home — vẽ các ô theo bố cục (lib/home/luoi.ts) và cho kéo, đổi cỡ từ mọi cạnh / góc, gộp tab, khoá, phóng to.
// Kéo thả + CSS lưới nằm ở gói chung @mos2/bang (keo-luoi.ts, luoi.css) — worlds dùng cùng mã. Lúc đang kéo chỉ đổi biến CSS của đúng một ô (không vẽ lại cây React) → mượt và nhẹ; thả tay mới báo bố cục mới lên khung (trang.tsx) để lưu.
// Ruột từng widget do máy chủ vẽ sẵn (prop `noi`), lưới không biết và không đụng tới dữ liệu.
// tra-repo-ok: đã tra react-grid-layout, gridstack, dockview, FlexLayout (20/11/2026) — tự viết vì cần thả tự do + tab trong ô + không thêm thư viện.
import { Component, useMemo, useRef, type CSSProperties, type ReactNode } from 'react';
import { CAC_TAY, boTab, datKy, khoa, khoaNoi, khoaO, kyTab, moTab, tabsCua, type CheDoCham, type O } from '@/lib/home/luoi';
import { batDauKeo } from '@mos2/bang/keo-luoi';
import '@mos2/bang/luoi.css';
import { BO_SO, kieuKy, macCuaBo, widgetCuaBo, type BoSoId } from '@/lib/luoi-trang/bo-so';
import { KhungO } from './khung-o';
import { ChonKyO } from './chon-ky-o';

/** Một widget lỗi (đọc dữ liệu hỏng, khối vỡ) không được kéo sập cả màn: báo ngay trong ô đó, kèm câu máy nói + nút thử lại. */
class LoiWidget extends Component<{ ten: string; onThuLai: () => void; children: ReactNode }, { loi: string | null }> {
  override state = { loi: null as string | null };
  static getDerivedStateFromError(e: unknown) { return { loi: e instanceof Error ? e.message : String(e) }; }
  override render() {
    if (this.state.loi == null) return this.props.children;
    return (
      <div className="hm-loi" role="alert">
        <b>{this.props.ten} không đọc được</b>
        <span>{this.state.loi || 'Máy chủ không trả lý do.'}</span>
        <button type="button" onClick={() => { this.setState({ loi: null }); this.props.onThuLai(); }}>Thử lại</button>
      </div>
    );
  }
}

export function Bang({ so = 'home', ds, noi, sua, luoi, cham, to, kyChung = 30, onDoi, onTo, onBao, onThuLai }: {
  /** bộ sổ của trang (lib/luoi-trang/bo-so.ts) */
  so?: BoSoId;
  ds: O[]; noi: Record<string, ReactNode>; sua: boolean; luoi: number; cham: CheDoCham; to: string;
  /** kỳ chung của trang (ngày) — widget kỳ 'ngay' chưa đặt kỳ riêng thì theo nó */
  kyChung?: number;
  /** bố cục mới; nho = false khi không cần đưa vào lịch sử hoàn tác (đổi tab) */
  onDoi: (moi: O[], nho?: boolean) => void; onTo: (ma: string) => void; onBao: (chu: string) => void; onThuLai: () => void;
}) {
  const S = BO_SO[so], widgetCua = (ma: string) => widgetCuaBo(S, ma), macCua = (ma: string) => macCuaBo(S, ma);
  const ref = useRef<HTMLDivElement>(null);
  // thứ tự DOM = trên → dưới, trái → phải (điện thoại xếp một cột theo đúng thứ tự đọc); ô nào nằm trên khi đè nhau thì theo thứ tự mảng (zIndex)
  const thuTu = useMemo(() => ds.map((_, i) => i).sort((a, b) => ds[a]!.y - ds[b]!.y || ds[a]!.x - ds[b]!.x), [ds]);
  const cot = luoi ? Math.min(24, luoi) : 0;

  // kéo / đổi cỡ / gộp tab: mã chung @mos2/bang/keo-luoi (worlds dùng cùng hàm)
  const batDau = (e: React.PointerEvent<HTMLDivElement>) => { if (sua && ref.current) batDauKeo(e.nativeEvent, { khung: ref.current, ds, luoi, cham, onDoi, onBao }); };

  return (
    <div ref={ref} className={`hm-luoi${sua ? ' hm-sua' : ''}${sua && cot ? ' hm-co-luoi' : ''}`} onPointerDown={batDau}
      style={cot ? { '--ox': `${100 / cot}%`, '--oy': `${100 / (cot * 1.5)}%` } as CSSProperties : undefined}
      onDoubleClick={(e) => { const d = (e.target as HTMLElement).closest('.hm-od'); if (!d || (e.target as HTMLElement).closest('button')) return; const j = Number((d.parentElement as HTMLElement).dataset.i); if (ds[j]) { const k = khoaO(ds, j); onTo(to === k ? '' : k); } }}>
      {thuTu.map((i) => {
        const c = ds[i]!, w = widgetCua(c.ma), ts = tabsCua(c), ten = w?.ten ?? c.ma, kO = khoaO(ds, i), laTo = to === kO, kieu = kieuKy(w), v = kyTab(c);
        // ô chọn kỳ riêng của tab đang mở (chỉ widget có kỳ, lib/luoi-trang/bo-so.ts kieuKy) — đổi kỳ là đổi bố cục, Ctrl+Z trả kỳ cũ
        const chonKy = kieu ? <ChonKyO kieu={kieu} v={v} chung={kyChung} onDoi={(x) => onDoi(datKy(ds, i, c.ma, x))} /> : null;
        const coDau = !w?.tuDe || ts.length > 1;   // KHÔNG phụ thuộc sua (góp ý #1722): bật sửa mà thêm thanh tiêu đề cho ô tự có tiêu đề là đẩy ruột xuống, widget lệch so với lúc xem — ô đó dùng thanh nổi góc phải
        return (
          <section key={kO} data-i={i} data-ma={c.ma} className={`hm-o${c.k ? ' hm-khoa' : ''}${laTo ? ' hm-to' : ''}${coDau ? '' : ' hm-tran'}`}
            style={{ '--x': c.x, '--y': c.y, '--w': c.w, '--h': c.h, zIndex: i + 1 } as CSSProperties} aria-label={ten}>
            {coDau || sua ? (
              <div className={`hm-od${coDau ? '' : ' hm-od-noi'}`}>
                {sua && <i className="hm-nam" aria-hidden="true">⋮⋮</i>}
                {ts.length > 1
                  ? ts.map((t) => <button key={t} type="button" className="hm-tb" aria-pressed={t === c.ma} title={widgetCua(t)?.moTa} onClick={() => { if (t !== c.ma) { const m = moTab(ds, i, t); if (laTo) onTo(khoaO(m, i)); onDoi(m, false); } }}>{widgetCua(t)?.ten ?? t}</button>)
                  : <b title={w?.moTa}>{ten}</b>}
                <span className="hm-on">
                  {chonKy}
                  {c.k ? <em>khoá</em> : null}
                  <button type="button" className="hm-ic" title="Phóng to hoặc thu lại (bấm đúp tiêu đề)" aria-label={`Phóng to ${ten}`} onClick={() => onTo(laTo ? '' : kO)}>⤢</button>
                  {sua && <button type="button" className="hm-ic" title="Khoá vị trí và cỡ" onClick={() => onDoi(khoa(ds, i))}>{c.k ? 'mở' : 'khoá'}</button>}
                  {sua && ts.length > 1 && <button type="button" className="hm-ic" title="Tách tab đang mở ra ô riêng" onClick={() => onDoi(boTab(ds, i, true, macCua))}>tách</button>}
                  {sua && <button type="button" className="hm-ic" title="Bỏ khỏi màn (vẫn thêm lại được từ Kho widget)" aria-label={`Bỏ ${ten}`} onClick={() => onDoi(boTab(ds, i, false, macCua))}>×</button>}
                </span>
              </div>
            ) : <span className="hm-noi-to">{chonKy}<button type="button" className="hm-ic" title={`${ten} · phóng to hoặc thu lại`} aria-label={`Phóng to ${ten}`} onClick={() => onTo(laTo ? '' : kO)}>⤢</button></span>}
            <div className="hm-ob">
              <LoiWidget ten={ten} onThuLai={onThuLai}><KhungO>{noi[khoaNoi(c.ma, v)] ?? <div className="hm-cho">đang đọc…</div>}</KhungO></LoiWidget>
            </div>
            {sua && !c.k && CAC_TAY.map((t) => <i key={t} className="hm-tay" data-h={t} />)}
          </section>
        );
      })}
    </div>
  );
}
