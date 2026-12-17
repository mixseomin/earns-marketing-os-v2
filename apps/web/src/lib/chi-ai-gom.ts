// GOM SỔ CHI AI (anh 17/12/2026: "widget thống kê số tiền AI đang sử dụng theo từng nền tảng API, model… có chart theo từng ngày").
// Hàm THUẦN — đọc dòng sổ ai_luot của cổng AI chung (DB spy, mọi lượt gọi mô hình của mọi app đều ghi ở đó) đã gộp theo (ngày VN, model),
// trả số theo nền tảng / mô hình / ngày. Tiền sổ ghi USD; tuyến bán bằng VNĐ ghi usd = vnd / 26.000 (spy VND_USD) → đổi về ₫ bằng đúng tỉ giá đó.
// Tự kiểm: node_modules/.bin/tsx apps/web/src/lib/chi-ai-gom.test.mts

export const VND_USD = 26000;   // cùng tỉ giá ghi sổ với spy-on-tc server/phan-tich.mjs
export type DongSo = { d: string; model: string | null; n: number; loi: number; usd: number };

/** Nền tảng API = tiền tố trước ':' của model sổ (fal:, ckey:, donk:…); model trần là gọi thẳng hãng. */
export function nenCua(model: string | null): string {
  const m = String(model ?? '').trim();
  if (!m) return 'không rõ';
  const i = m.indexOf(':');
  if (i > 0) return m.slice(0, i).toLowerCase();
  if (/^claude/i.test(m)) return 'anthropic';
  if (/^(gpt|o\d|text-embedding|dall-e)/i.test(m)) return 'openai';
  if (/^(gemini|imagen|veo)/i.test(m)) return 'google';
  return 'không rõ';
}

// đoạn đầu đường dẫn là NGƯỜI BÁN (ckey) hoặc HÃNG (fal: anthropic/…, fal-ai/…) — bỏ để cùng một mô hình ở hai nền gộp một dòng
const HANG = new Set(['fal-ai', 'anthropic', 'openai', 'google', 'x-ai', 'meta-llama', 'deepseek', 'mistralai', 'qwen', 'moonshotai', 'bytedance']);
/** Mô hình chuẩn hoá: bỏ nền tảng + người bán / hãng, chữ thường, '.' và '_' thành '-' (claude-sonnet-5.5 = claude-sonnet-5-5, eleven_v3 = eleven-v3). */
export function moCua(model: string | null): string {
  const m = String(model ?? '').trim();
  if (!m) return 'không rõ';
  const nen = nenCua(m), than = m.includes(':') ? m.slice(m.indexOf(':') + 1) : m;
  const doan = than.split('/').filter(Boolean);
  if (doan.length > 1 && (nen === 'ckey' || HANG.has(doan[0]!.toLowerCase()))) doan.shift();
  return doan.join('/').toLowerCase().replace(/[._]/g, '-') || 'không rõ';
}

export type DongNen = { nen: string; n: number; loi: number; usd: number; mo: { mo: string; usd: number }[] };
export type DongMo = { mo: string; n: number; loi: number; usd: number; nen: { nen: string; usd: number }[] };
export type GomChiAi = {
  ngay: string[];                                   // mọi ngày trong kỳ (kể cả ngày 0đ), tăng dần
  nenChinh: string[];                               // nền vẽ riêng trên biểu đồ (đắt nhất), còn lại gộp 'khác'
  theoNgay: Array<{ d: string; tong: number; khac: number } & Record<string, number>>;   // usd theo nền chính + 'khac'
  nen: DongNen[]; mo: DongMo[];
  tong: { usd: number; n: number; loi: number; homNay: number; homQua: number };
};

const congNgay = (d: string, k: number) => new Date(Date.parse(`${d}T00:00:00Z`) + k * 864e5).toISOString().slice(0, 10);

/** dong: sổ đã gộp (ngày VN, model) · homNay: 'YYYY-MM-DD' giờ VN · soNgay: độ dài kỳ (tính cả hôm nay) · chinh: số nền vẽ riêng */
export function gomChiAi(dong: DongSo[], homNay: string, soNgay: number, chinh = 6): GomChiAi {
  const ngay = Array.from({ length: soNgay }, (_, i) => congNgay(homNay, i - soNgay + 1));
  const trong = new Set(ngay);
  const ds = dong.filter((r) => trong.has(r.d));
  const nenM = new Map<string, { n: number; loi: number; usd: number; mo: Map<string, number> }>();
  const moM = new Map<string, { n: number; loi: number; usd: number; nen: Map<string, number> }>();
  for (const r of ds) {
    const nen = nenCua(r.model), mo = moCua(r.model), usd = Number(r.usd) || 0;
    const a = nenM.get(nen) ?? { n: 0, loi: 0, usd: 0, mo: new Map() }; a.n += r.n; a.loi += r.loi; a.usd += usd; a.mo.set(mo, (a.mo.get(mo) ?? 0) + usd); nenM.set(nen, a);
    const b = moM.get(mo) ?? { n: 0, loi: 0, usd: 0, nen: new Map() }; b.n += r.n; b.loi += r.loi; b.usd += usd; b.nen.set(nen, (b.nen.get(nen) ?? 0) + usd); moM.set(mo, b);
  }
  const xep = <T extends { usd: number; n: number }>(x: T[]) => x.sort((p, q) => q.usd - p.usd || q.n - p.n);
  const nen = xep([...nenM].map(([k, v]) => ({ nen: k, n: v.n, loi: v.loi, usd: v.usd, mo: [...v.mo].map(([mo, usd]) => ({ mo, usd })).sort((p, q) => q.usd - p.usd) })));
  const mo = xep([...moM].map(([k, v]) => ({ mo: k, n: v.n, loi: v.loi, usd: v.usd, nen: [...v.nen].map(([n, usd]) => ({ nen: n, usd })).sort((p, q) => q.usd - p.usd) })));
  const nenChinh = nen.filter((x) => x.usd > 0).slice(0, chinh).map((x) => x.nen);
  const laChinh = new Set(nenChinh);
  const theoNgay = ngay.map((d) => {
    const o: { d: string; tong: number; khac: number } & Record<string, number> = Object.assign({ d, tong: 0, khac: 0 }, Object.fromEntries(nenChinh.map((k) => [k, 0])));
    for (const r of ds) if (r.d === d) { const k = nenCua(r.model), usd = Number(r.usd) || 0; o.tong += usd; if (laChinh.has(k)) o[k] = (o[k] ?? 0) + usd; else o.khac += usd; }
    return o;
  });
  const tongNgay = (d: string) => theoNgay.find((x) => x.d === d)?.tong ?? 0;
  return { ngay, nenChinh, theoNgay, nen, mo,
    tong: { usd: nen.reduce((s, x) => s + x.usd, 0), n: nen.reduce((s, x) => s + x.n, 0), loi: nen.reduce((s, x) => s + x.loi, 0), homNay: tongNgay(homNay), homQua: tongNgay(congNgay(homNay, -1)) } };
}

/** ₫ gọn: 1,2 tr₫ · 35.400₫ · <100₫ */
export function vnd(usd: number): string {
  const v = usd * VND_USD;
  if (v > 0 && v < 100) return '<100₫';
  if (v >= 1e6) return `${(v / 1e6).toLocaleString('vi-VN', { maximumFractionDigits: v >= 1e7 ? 1 : 2 })} tr₫`;
  return `${Math.round(v / 100) * 100 === 0 ? 0 : (Math.round(v / 100) * 100).toLocaleString('vi-VN')}₫`;
}
