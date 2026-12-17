'use client';
// WIDGET C7 "Chi AI theo nền tảng" (anh 17/12/2026: "thống kê số tiền AI đang sử dụng theo từng nền tảng API, model… có chart sử dụng theo từng ngày").
// Dải số → biểu đồ cột chồng theo ngày (mỗi màu một nền tảng) → hai bảng: nền tảng · mô hình. Số đọc từ sổ ai_luot của cổng AI chung (lib/home/chi-ai-nen.ts).
import { ComboChart, type ChuoiCombo } from '@/components/combo-chart';
import { useKhungO } from '@/components/home/khung-o';
import { DataTable, StatsStrip, type DataColumn } from '@/components/ui';
import { VND_USD, vnd, type DongMo, type DongNen, type GomChiAi } from '@/lib/chi-ai-gom';

// bảng màu phân loại cố định theo thứ hạng (nền đắt nhất luôn màu đầu) — 'khác' xám
const MAU = ['#2563eb', '#f97316', '#16a34a', '#9333ea', '#dc2626', '#0891b2'];
const usd = (v: number) => (v > 0 && v < 0.01 ? '<$0.01' : `$${v.toFixed(2)}`);
const phan = (v: number, tong: number) => (tong > 0 ? `${((v / tong) * 100).toLocaleString('vi-VN', { maximumFractionDigits: 1 })}%` : '—');
const nhoXam = { color: 'var(--fg-3)', fontSize: 11 } as const;

export function ChiAiNen({ du, soNgay, luc }: { du: GomChiAi; soNgay: number; luc: string }) {
  const rong = useKhungO();
  // Ô NHỎ (anh 17/12/2026: "chỉ là cái nhỏ nhất để bên cạnh"): mặc định widget là ô 12 cột đứng cạnh — bản gọn; người kéo ô rộng ≥ 700px thì hiện đủ biểu đồ + bảng
  if (rong > 0 && rong < 700) return <ChiAiGon du={du} soNgay={soNgay} luc={luc} />;
  const t = du.tong;
  const series: ChuoiCombo[] = [...du.nenChinh.map((k, i) => ({ key: k, nhan: k, mau: MAU[i % MAU.length]!, kieu: 'cot' as const, truc: 'trai' as const })),
    ...(du.theoNgay.some((r) => r.khac > 0) ? [{ key: 'khac', nhan: 'nền khác', mau: '#9ca3af', kieu: 'cot' as const, truc: 'trai' as const }] : [])];
  // biểu đồ vẽ bằng ₫ (không phải $) để vạch chia trục là số tròn tiền Việt
  const data = du.theoNgay.map((r) => ({ x: `${r.d.slice(8, 10)}/${r.d.slice(5, 7)}`, ...Object.fromEntries(Object.entries(r).filter(([k]) => k !== 'd').map(([k, v]) => [k, Number(v) * VND_USD])) }));
  const cotNen: DataColumn<DongNen>[] = [
    { key: 'nen', header: 'Nền tảng API', align: 'left', sortValue: (r) => r.nen, cell: (r) => <b>{r.nen}</b> },
    { key: 'vnd', header: 'Chi', sortValue: (r) => r.usd, cell: (r) => <span title={usd(r.usd)}>{vnd(r.usd)}</span>, total: (rs) => vnd(rs.reduce((s, r) => s + r.usd, 0)) },
    { key: 'pt', header: '%', sortValue: (r) => r.usd, cell: (r) => phan(r.usd, t.usd) },
    { key: 'n', header: 'Lượt', sortValue: (r) => r.n, cell: (r) => r.n.toLocaleString('vi-VN'), total: (rs) => rs.reduce((s, r) => s + r.n, 0).toLocaleString('vi-VN') },
    { key: 'loi', header: 'Lỗi', sortValue: (r) => r.loi, cell: (r) => (r.loi ? <span style={{ color: 'var(--danger, #dc2626)' }} title={phan(r.loi, r.n) + ' lượt lỗi'}>{r.loi.toLocaleString('vi-VN')}</span> : '0') },
    { key: 'mo', header: 'Mô hình tốn nhất', align: 'left', cell: (r) => <span style={nhoXam}>{r.mo.slice(0, 3).map((m) => `${m.mo} ${vnd(m.usd)}`).join(' · ')}</span> },
  ];
  const cotMo: DataColumn<DongMo>[] = [
    { key: 'mo', header: 'Mô hình', align: 'left', sortValue: (r) => r.mo, cell: (r) => <b>{r.mo}</b> },
    { key: 'vnd', header: 'Chi', sortValue: (r) => r.usd, cell: (r) => <span title={usd(r.usd)}>{vnd(r.usd)}</span>, total: (rs) => vnd(rs.reduce((s, r) => s + r.usd, 0)) },
    { key: 'pt', header: '%', sortValue: (r) => r.usd, cell: (r) => phan(r.usd, t.usd) },
    { key: 'n', header: 'Lượt', sortValue: (r) => r.n, cell: (r) => r.n.toLocaleString('vi-VN'), total: (rs) => rs.reduce((s, r) => s + r.n, 0).toLocaleString('vi-VN') },
    { key: 'tb', header: '₫ / lượt', sortValue: (r) => (r.n ? r.usd / r.n : 0), cell: (r) => (r.n ? `${Math.round((r.usd / r.n) * VND_USD).toLocaleString('vi-VN')}₫` : '—') },
    { key: 'loi', header: 'Lỗi', sortValue: (r) => r.loi, cell: (r) => (r.loi ? <span style={{ color: 'var(--danger, #dc2626)' }}>{r.loi.toLocaleString('vi-VN')}</span> : '0') },
    { key: 'nen', header: 'Qua nền', align: 'left', cell: (r) => <span style={nhoXam}>{r.nen.map((n) => `${n.nen} ${vnd(n.usd)}`).join(' · ')}</span> },
  ];
  const dat = du.nen[0];
  return (
    <div style={{ display: 'grid', gap: 10 }}>
      <StatsStrip minColWidth={130} cards={[
        { key: 'ky', label: `${soNgay} ngày`, value: vnd(t.usd), sub: usd(t.usd) },
        { key: 'hn', label: 'Hôm nay', value: vnd(t.homNay), sub: `hôm qua ${vnd(t.homQua)}` },
        { key: 'tb', label: 'TB / ngày', value: vnd(t.usd / Math.max(1, soNgay)) },
        { key: 'n', label: 'Lượt gọi', value: t.n.toLocaleString('vi-VN'), sub: t.loi ? `${t.loi.toLocaleString('vi-VN')} lỗi (${phan(t.loi, t.n)})` : 'không lỗi', color: t.loi / Math.max(1, t.n) > 0.2 ? '#dc2626' : undefined },
        { key: 'dat', label: 'Nền tốn nhất', value: dat ? dat.nen : '—', sub: dat ? `${vnd(dat.usd)} · ${phan(dat.usd, t.usd)}` : undefined },
      ]} />
      {t.n === 0
        ? <div style={nhoXam}>Chưa có lượt gọi AI nào trong {soNgay} ngày qua.</div>
        : <ComboChart chong height={200} data={data} series={series} dinhDang={(_k, v) => vnd(v / VND_USD)} />}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(420px, 1fr))', gap: 10, alignItems: 'start' }}>
        <DataTable persistKey="home-c7-nen" rows={du.nen} columns={cotNen} getRowKey={(r) => r.nen} defaultSort={[{ key: 'vnd', dir: 'desc' }]} minWidth={420} />
        <DataTable persistKey="home-c7-mo" rows={du.mo} columns={cotMo} getRowKey={(r) => r.mo} defaultSort={[{ key: 'vnd', dir: 'desc' }]} minWidth={460} pageSize={15} />
      </div>
      <div style={nhoXam}>Nguồn: sổ ai_luot của cổng AI chung (mọi app, kể cả lượt lỗi) · ₫ quy theo {VND_USD.toLocaleString('vi-VN')}₫/$ như sổ ghi · đọc lúc {luc}</div>
    </div>
  );
}

/** bản gọn cho ô hẹp: tổng kỳ + hôm nay · cột chồng mini từng ngày (rê chuột xem số) · 5 nền tảng + 3 mô hình tốn nhất */
function ChiAiGon({ du, soNgay, luc }: { du: GomChiAi; soNgay: number; luc: string }) {
  const t = du.tong, max = Math.max(...du.theoNgay.map((r) => r.tong), 1e-9);
  const mauNen = (k: string) => { const i = du.nenChinh.indexOf(k); return i >= 0 ? MAU[i % MAU.length]! : '#9ca3af'; };
  const dong = (ten: string, v: number, mau?: string) => (
    <div key={ten} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, lineHeight: '16px' }}>
      {mau && <span style={{ width: 8, height: 8, borderRadius: 2, background: mau, flex: 'none' }} />}
      <span style={{ flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{ten}</span>
      <b style={{ fontVariantNumeric: 'tabular-nums' }}>{vnd(v)}</b>
      <span style={{ ...nhoXam, width: 34, textAlign: 'right' }}>{phan(v, t.usd)}</span>
    </div>
  );
  return (
    <div style={{ display: 'grid', gap: 6 }} title={`Sổ ai_luot cổng AI chung · ₫ quy ${VND_USD.toLocaleString('vi-VN')}₫/$ · đọc lúc ${luc}`}>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, flexWrap: 'wrap' }}>
        <b style={{ fontSize: 17, fontVariantNumeric: 'tabular-nums' }}>{vnd(t.usd)}</b>
        <span style={nhoXam}>{soNgay} ngày · hôm nay {vnd(t.homNay)}{t.loi ? ` · ${phan(t.loi, t.n)} lỗi` : ''}</span>
      </div>
      <div style={{ display: 'flex', alignItems: 'flex-end', gap: 2, height: 48 }}>
        {du.theoNgay.map((r) => (
          <div key={r.d} title={`${r.d.slice(8, 10)}/${r.d.slice(5, 7)}: ${vnd(r.tong)}\n${[...du.nenChinh, 'khac'].filter((k) => r[k]).map((k) => `${k === 'khac' ? 'nền khác' : k} ${vnd(r[k]!)}`).join('\n')}`}
            style={{ flex: 1, height: `${Math.max(2, (r.tong / max) * 100)}%`, display: 'flex', flexDirection: 'column-reverse', borderRadius: 2, overflow: 'hidden', background: r.tong ? undefined : 'var(--line)' }}>
            {[...du.nenChinh, 'khac'].map((k) => (r[k] ? <div key={k} style={{ height: `${(r[k]! / r.tong) * 100}%`, background: mauNen(k) }} /> : null))}
          </div>
        ))}
      </div>
      <div style={{ display: 'grid', gap: 1 }}>{du.nen.slice(0, 5).map((x) => dong(x.nen, x.usd, mauNen(x.nen)))}</div>
      <div style={{ ...nhoXam, marginTop: 2 }}>Mô hình tốn nhất</div>
      <div style={{ display: 'grid', gap: 1 }}>{du.mo.slice(0, 3).map((x) => dong(x.mo, x.usd))}</div>
    </div>
  );
}
