// Đối chiếu đoạn trích với nguồn (thuần, có test trich-nguon.test.mjs) — lam-tap.mjs dùng cho kiểm + máy tự sửa.
import { boDau } from './dia-ly.mjs';

export const phang = (t) => boDau(t).toLowerCase().replace(/[‘’´`]/g, "'").replace(/[“”«»]/g, '"').replace(/\s+/g, ' ').trim();
// TRÍCH DIỄN ĐẠT LẠI → CÂU NGUỒN THẬT (05/12/2026, YNT 20261205-2): máy viết chép trich "The Zimmermann telegram was intercepted by British intelligence." trong khi
// nguồn ghi "…the Zimmermann Telegram intercepted by British intelligence…" → kiểm bắt "không có NGUYÊN VĂN", 3 lượt viết lại (cả bản) vẫn diễn đạt lại y như cũ,
// tập kẹt. Sự thật ĐÚNG, chỉ đoạn trích sai chữ — việc của máy (0đ): đoạn trích không khớp thì thay bằng CÂU NGUỒN có nhiều từ nội dung trùng nhất
// (≥ 3 từ và ≥ 60% từ nội dung của trich). Không câu nào đủ gần → để nguyên, kiểm vẫn báo (sự thật có thể không có trong nguồn thật).
const TU_RONG = new Set('that this with from were was have been their there which when what into also they them then than about after before over under while would could should other some such only very more most just upon where'.split(' '));
const tuNd = (t) => new Set(phang(t).replace(/[^a-z0-9' ]/g, ' ').split(' ').filter((w) => w.length >= 4 && !TU_RONG.has(w)));
export const khopNguon = (trich, nguonP) => { const tr = phang(trich).replace(/^["']|["']$/g, ''); if (nguonP.includes(tr)) return true;
  const w = tr.split(' '), sh = []; for (let i = 0; i + 6 <= w.length; i++) sh.push(w.slice(i, i + 6).join(' ')); return sh.length > 0 && sh.filter((x) => nguonP.includes(x)).length / sh.length >= 0.6; };
export function suaTrich(tap, nguonChu) { const ghi = [], nguonP = phang(nguonChu);
  const cauNguon = nguonChu.split(/(?<=[.!?])\s+|\n+/).map((x) => x.trim()).filter((x) => x.length >= 20 && x.length <= 320).map((x) => ({ x, w: tuNd(x) }));
  tap.cau.forEach((c, k) => { for (const s of c.su_that || []) { if (!s.trich || khopNguon(s.trich, nguonP)) continue;
    const can = tuNd(s.trich); if (can.size < 3) continue;
    let tot = null, diem = 0; for (const n of cauNguon) { let d = 0; for (const w of can) if (n.w.has(w)) d++; if (d > diem || (d === diem && tot && n.x.length < tot.length)) { diem = d; tot = n.x; } }
    if (tot && diem >= 3 && diem / can.size >= 0.6 && khopNguon(tot, nguonP)) { ghi.push(`câu ${k + 1}: trích "${s.trich.slice(0, 50)}" → câu nguồn`); s.trich = tot; } } });
  return ghi; }
