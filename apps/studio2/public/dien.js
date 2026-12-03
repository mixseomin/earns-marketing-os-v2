// tra-repo-ok: dán keo nội bộ — đổi qua lại giữa bản diễn của CẢNH và bản xem của từng shot trên dữ liệu riêng Studio 2 (khuôn master scene của Unreal Sequencer / Blender marker-camera)
/** DIỄN MỘT LẦN CHO CẢ CẢNH (anh 03/12/2026 "đó là sửa chắp vá — làm cho đúng"): khuôn MASTER SCENE của ngành (Unreal Sequencer, Cine Tracer, Blender camera marker):
 *  người / đồ có MỘT đường diễn liên tục trên thời gian của cả cảnh (phan_doan), mỗi shot chỉ là máy quay + một khoảng [a, b] của thời gian đó.
 *  Nguồn gốc: xv_tap.mb_s2.dien[khoá cảnh].vi_tri = [SV]. Bản xem của shot (xv_canh.mb_s2.vi_tri, đúng khuôn cũ) là CẮT ra từ đây — mọi chỗ đọc shot giữ nguyên.
 *  SV = { ten, k: [{ u, p: [x, y, z], h?, noi? }]  khoá chỗ đứng theo thời gian cảnh (u 0..1), có độ cao (bay / nhảy), noi = cách đi tới khoá sau (cong / thang / dung / nhay)
 *         dg: [{ tu, xong, dang }]  dáng chuyển sang `dang` trong [tu, xong]      nh: [{ u, ai }]  từ u nhìn về ai ('' = thôi)
 *         doan: [...]  gắn cha–con (gan.js) theo thời gian cảnh      cam?, huong_tu_do?, bay? }
 *  Cắt shot ra rồi sửa rồi GHÉP lại: khoá ở mép shot là CHUNG cho hai shot liền nhau, nên cuối shot trước = đầu shot sau, luôn luôn. */
import { duongTai, huongTai } from './mb-chung.js?v=__BAN__';

// mốc thời gian giữ 5 số lẻ: mép shot tính tới 4 số lẻ (0,6667) — làm tròn 3 số (0,667) đẩy khoá / đoạn gắn lệch 0,1% shot, khung đầu shot vật rơi khỏi tay
const E = 2e-5, so = (x) => Math.round(+x || 0), r3 = (x) => Math.round(x * 100000) / 100000;
const ds3 = (sv) => sv.k.map((q) => [q.u, q.p, q.noi || 'cong']);
const pTai = (sv, u) => (sv.k.length ? duongTai(ds3(sv), u).map(so) : [0, 0, 0]);
/** hướng ở mốc u của bản diễn cảnh (thân theo đường đi; đứng yên thì hướng khoá gần nhất trước đó) */
function hTai(sv, u) { const v = svThanhVt(sv); return ((Math.round(huongTai(v, u)) % 360) + 360) % 360; }
/** bản diễn cảnh → một vi_tri khuôn shot phủ cả cảnh (để dùng chung choTai / huongTai) */
function svThanhVt(sv) { const k = sv.k; if (!k.length) return { ten: sv.ten, tam: [0, 0, 0] };
  const v = { ten: sv.ten, tam: k[0].p, huong: k[0].h ?? 0, ...(k[0].noi ? { noi: k[0].noi } : {}), ...(sv.huong_tu_do ? { huong_tu_do: true } : {}) };
  if (k.length > 1) { const cuoi = k[k.length - 1]; v.den = cuoi.p; if (cuoi.h != null) v.huong_den = cuoi.h; v.nhip = k.slice(1, -1).map((q) => ({ u: q.u, p: q.p, ...(q.noi ? { noi: q.noi } : {}), ...(q.h != null ? { h: q.h } : {}) }));
    if (cuoi.u < 1) { v.nhip.push({ u: cuoi.u, p: cuoi.p, noi: 'dung', ...(cuoi.h != null ? { h: cuoi.h } : {}) }); } if (k[0].u > 0) v.nhip.unshift({ u: k[0].u, p: k[0].p, ...(k[0].noi ? { noi: k[0].noi } : {}) }); }
  return v; }
const dangTaiK = (sv, u, truoc = false) => { let d = null; for (const q of sv.dg || []) if (truoc ? q.tu < u - E : q.xong <= u + E) d = q.dang; return d; };
const nhinTai = (sv, u, truoc = false) => { let a = ''; for (const q of sv.nh || []) if (truoc ? q.u < u - E : q.u <= u + E) a = q.ai; return a; };

/** CẮT: bản diễn cảnh → vi_tri khuôn shot cho khoảng [a, b] */
export function catShot(sv, a, b) {
  const L = b - a || 1, M = (u) => r3((u - a) / L), p0 = pTai(sv, a), p1 = pTai(sv, b), trong = sv.k.filter((q) => q.u > a + E && q.u < b - E);
  const noi0 = [...sv.k].reverse().find((q) => q.u <= a + E)?.noi, h0 = hTai(sv, a), h1 = hTai(sv, b);
  const di = trong.length || Math.hypot(p1[0] - p0[0], p1[1] - p0[1], (p1[2] ?? 0) - (p0[2] ?? 0)) > 0.5;
  const v = { ten: sv.ten, tam: p0, huong: h0, ...(di && noi0 && noi0 !== 'cong' ? { noi: noi0 } : {}) };
  if (di) { v.den = p1; if (h1 !== h0) v.huong_den = h1; if (trong.length) v.nhip = trong.map((q) => ({ u: M(q.u), p: q.p.map(so), ...(q.noi && q.noi !== 'cong' ? { noi: q.noi } : {}), ...(q.h != null ? { h: q.h } : {}) })); }
  // dáng: dáng đang có lúc mở shot + lần chuyển đầu tiên trong shot
  const d0 = dangTaiK(sv, a), ch = (sv.dg || []).find((q) => q.tu >= a - E && q.tu < b - E && q.xong > a + E);
  if (d0 || ch) { v.dang = d0 || ch.dang; v.dang_den = ch ? ch.dang : v.dang; if (ch) { v.dang_tu = Math.max(0, M(ch.tu)); v.dang_xong = Math.min(1, Math.max(v.dang_tu + 0.01, M(ch.xong))); } }
  const n0 = nhinTai(sv, a), n1 = nhinTai(sv, b - 2e-4); if (n0) v.nhin_ai = n0; if (n1 && n1 !== n0) v.nhin_ai_den = n1;
  const dn = (sv.doan || []).filter((d) => d.tu < b - E && d.den > a + E).map((d) => ({ ...d, tu: M(d.tu), den: M(d.den) })); if (dn.length) v.doan = dn;
  for (const k of ['cam', 'huong_tu_do', 'bay']) if (sv[k]) v[k] = sv[k];
  return v; }

/** GHÉP: vi_tri khuôn shot (đã sửa) → bản diễn cảnh mới, thay đúng khoảng [a, b]; khoá ở hai mép là khoá chung với shot liền kề */
export function ghepShot(sv0, v, a, b) {
  const sv = JSON.parse(JSON.stringify(sv0 || { ten: v.ten, k: [] })), L = b - a, M = (x) => r3(a + Math.max(0, Math.min(1, +x || 0)) * L), z = v.tam?.[2] ?? 0, P = (p) => [so(p[0]), so(p[1]), so(p[2] ?? z)];
  const noiB = sv.k.find((q) => Math.abs(q.u - b) < E)?.noi;
  sv.k = sv.k.filter((q) => q.u < a - E || q.u > b + E);
  const di = !!(v.den || v.nhip?.length), moi = [{ u: r3(a), p: P(v.tam), h: so(v.huong), ...(v.noi && !(di && v.noi === 'dung' && !v.nhip?.length) ? { noi: v.noi } : {}) }];
  for (const q of v.nhip || []) moi.push({ u: M(q.u), p: P(q.p), ...(q.h != null ? { h: so(q.h) } : {}), ...(q.noi ? { noi: q.noi } : {}) });
  moi.push({ u: r3(b), p: P(v.den || v.tam), h: so(v.huong_den ?? v.huong), ...(noiB ? { noi: noiB } : {}) });
  // shot đứng yên: khoá cuối = khoá đầu, cách đi 'dung' (không trượt)
  if (!di) moi[0].noi = 'dung';
  sv.k = [...sv.k, ...moi].sort((x, y) => x.u - y.u);
  // dáng
  const dTruoc = dangTaiK(sv, a, true); sv.dg = (sv.dg || []).filter((q) => q.tu < a - E || q.tu >= b - E);
  if (v.dang && v.dang !== dTruoc) sv.dg.push({ tu: r3(a), xong: r3(a), dang: v.dang });
  if (v.dang_den && v.dang_den !== (v.dang || dTruoc)) sv.dg.push({ tu: M(v.dang_tu ?? 0.2), xong: M(v.dang_xong ?? 0.8), dang: v.dang_den });
  sv.dg.sort((x, y) => x.tu - y.tu); if (!sv.dg.length) delete sv.dg;
  // nhìn ai
  const nTruoc = nhinTai(sv, a, true); sv.nh = (sv.nh || []).filter((q) => q.u < a - E || q.u >= b - E);
  if ((v.nhin_ai || '') !== nTruoc) sv.nh.push({ u: r3(a), ai: v.nhin_ai || '' });
  if (v.nhin_ai_den && v.nhin_ai_den !== (v.nhin_ai || '')) sv.nh.push({ u: r3(Math.max(a, b - 1e-3)), ai: v.nhin_ai_den });
  sv.nh.sort((x, y) => x.u - y.u); if (!sv.nh.length) delete sv.nh;
  // gắn cha–con: thay các đoạn chạm khoảng shot bằng đoạn của shot (giữ nguyên phần kéo dài ra ngoài shot)
  sv.doan = [...(sv.doan || []).filter((d) => d.tu >= b - E || d.den <= a + E), ...(v.doan || []).map((d) => ({ ...d, tu: r3(Math.max(0, a + d.tu * L)), den: r3(Math.min(1, a + d.den * L)) })).filter((d) => d.den > d.tu)].sort((x, y) => x.tu - y.tu);
  if (!sv.doan.length) delete sv.doan;
  for (const k of ['cam', 'huong_tu_do', 'bay']) { if (v[k]) sv[k] = v[k]; else delete sv[k]; }
  return sv; }

/** DỰNG BẢN DIỄN CẢNH từ các shot cũ (lần đầu): nối đuôi nhau — shot sau bắt đầu ĐÚNG chỗ shot trước kết (dời cả đường đi của shot sau theo),
 *  trả danh sách chỗ lệch đã nắn. shots = [{ a, b, vi_tri }] theo thứ tự phát. */
export function tuShots(shots) {
  const sv = {}, lech = [];
  for (const s of shots) for (const v0 of s.vi_tri || []) { if (!Array.isArray(v0.tam)) continue; let v = JSON.parse(JSON.stringify(v0));
    const cu = sv[v.ten];
    if (cu?.k.length && !v.cam && !v.doan?.length) { const q = pTai(cu, s.a), dx = q[0] - v.tam[0], dy = q[1] - v.tam[1], dz = (q[2] ?? 0) - (v.tam[2] ?? 0);
      if (Math.hypot(dx, dy) > 2) { lech.push({ ten: v.ten, a: s.a, cm: Math.round(Math.hypot(dx, dy)), d: [Math.round(dx), Math.round(dy)], tu: [...v.tam] });
        const doi = (p) => p && [p[0] + dx, p[1] + dy, (p[2] ?? v.tam[2] ?? 0) + dz]; v.tam = doi(v.tam); if (v.den) v.den = doi(v.den); if (v.nhip) v.nhip = v.nhip.map((q2) => ({ ...q2, p: doi(q2.p) })); } }
    sv[v.ten] = ghepShot(cu, v, s.a, s.b); }
  return { vi_tri: Object.values(sv), lech };
}
/** bản xem của MỘT shot: chỉ những tên đang có mặt trong shot đó */
export const xemShot = (dien, a, b, ten) => ten.map((t) => dien.vi_tri.find((x) => x.ten === t)).filter(Boolean).map((sv) => catShot(sv, a, b));
