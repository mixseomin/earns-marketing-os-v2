// MỘT cửa gọi Wikipedia / Wikimedia cho kênh lịch sử (05/12/2026). Trước đây lam-tap, viet-tap, viet-dai mỗi tệp tự viết một vòng thử lại; viet-tap / viet-dai
// gặp 429 chỉ chờ 3–15 s rồi dội lại 5 lần → IP box3 bị Wikipedia chặn ~1 phút là cả tập dài YNT hỏng (28/11 và 05/12, anh phải nhắc mãi).
// Luật một chỗ: 429 / 5xx / đứt kết nối → chờ đúng Retry-After của Wikipedia, tối thiểu 20 s × lần (429) — tổng ≥ 7 phút trước khi bỏ cuộc.
export const UA_WIKI = { 'User-Agent': 'studio-lich-su/1.0 (studio.on.tc)' };
const ngu = (ms) => new Promise((ok) => setTimeout(ok, ms));
/** fetch có thử lại; trả Response (r.ok có thể false với 4xx khác 429 — bên gọi tự xử) */
export async function taiWiki(url, { lan = 7, cho: choThu = ngu } = {}) {
  for (let i = 1; ; i++) {
    let doi = 0;
    try {
      const r = await fetch(url, { headers: UA_WIKI });
      if (r.status === 429 || r.status >= 500) { doi = r.status === 429 ? Math.max(Number(r.headers.get('retry-after')) || 0, 20 * i) * 1000 : Math.min(45000, 1500 * 2 ** (i - 1)); throw new Error(`Wikipedia ${r.status}: ${(await r.text()).slice(0, 120)}`); }
      return r;
    } catch (e) { if (i >= lan) throw e; await choThu(doi || Math.min(45000, 1500 * 2 ** (i - 1))); }
  }
}
/** taiWiki rồi đọc JSON; chữ không phải JSON (trang lỗi) tính như một lần hỏng */
export async function jsonWiki(url, opt = {}) {
  for (let i = 1; ; i++) {
    const r = await taiWiki(url, opt), t = await r.text();
    try { if (r.ok) return JSON.parse(t); } catch { /* thử lại */ }
    if (i >= 3) throw new Error(`Wikipedia ${r.status}: ${t.slice(0, 120)}`);
    await (opt.cho ?? ngu)(3000 * i);
  }
}
