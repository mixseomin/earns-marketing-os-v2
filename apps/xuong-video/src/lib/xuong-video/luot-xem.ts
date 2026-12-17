// LƯỢT XEM THẬT của video đã đăng (anh 31/10/2026: "các video dạng game mini như front porch cũng khá hiệu quả" — duyệt dùng video THẮNG của chính kênh
// làm hook đã chứng minh, cạnh QC spy). Đọc số công khai trên trang YouTube Shorts (box3 đọc được, không cần khoá API). Không đọc được → null, không đoán.

const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36';

/** Số trong `"viewCount":"1234"` đầu tiên của trang (lượt xem của chính video đó). Thuần. */
export const docLuotXem = (html: string): number | null => { const m = html.match(/"viewCount":"(\d+)"/); return m ? Number(m[1]) : null; };

export async function luotXemYoutube(url: string): Promise<number | null> {
  try {
    const r = await fetch(url, { headers: { 'User-Agent': UA, 'Accept-Language': 'en' }, signal: AbortSignal.timeout(20_000) });
    return r.ok ? docLuotXem(await r.text()) : null;
  } catch { return null; }
}

/** Số người đăng ký trên trang kênh ("1.2K subscribers" / "6 subscribers" / "No subscribers") → số. Thuần. */
export const docNguoiDangKy = (html: string): number | null => {
  if (/"No subscribers"|>No subscribers</.test(html)) return 0;
  // kênh 0 người đăng ký: nhãn đầu trang chỉ còn "94 videos", bỏ hẳn phần "N subscribers" (đo 18/12/2026 — Studio Hotel Scam Alerts ghi Current subscribers = 0;
  // Studio không còn ô ẩn số đăng ký). Kênh có người thì là "2 subscribers, 113 videos".
  if (/"accessibilityLabel":"[\d.,]+[KMB]? videos?"/.test(html) && !/subscribers?/.test(html.replace(/subscribe[^r]/g, ''))) return 0;
  const m = html.match(/([\d.,]+)([KMB]?) subscribers?/); if (!m) return null;
  const he = m[2] === 'K' ? 1e3 : m[2] === 'M' ? 1e6 : m[2] === 'B' ? 1e9 : 1, so = Number((m[1] ?? '').replace(/,/g, ''));
  return Number.isFinite(so) ? Math.round(so * he) : null;
};
/** Ảnh đại diện kênh (thẻ og:image của trang kênh, cỡ s900) → cỡ s176 cho bảng. Thuần. */
export const docAnhKenh = (html: string): string | null => { const m = html.match(/<meta property="og:image" content="([^"]+)"/); return m ? m[1]!.replace(/=s\d+-/, '=s176-') : null; };
/** TRANG KÊNH YouTube (kenh_id UC…) một lượt tải → người đăng ký + ảnh đại diện — trang công khai, cookie đồng ý để box3 không bị đẩy sang trang consent
 *  (đo 02/11/2026). Kênh thêm vào Tài sản tự có ảnh qua lượt này (may-dung.mts --so-kenh), không ai dán tay. */
export async function trangKenhYoutube(kenhId: string): Promise<{ nguoiDk: number | null; anh: string | null }> {
  try {
    const r = await fetch(`https://www.youtube.com/channel/${kenhId}`, { headers: { 'User-Agent': UA, 'Accept-Language': 'en', Cookie: 'CONSENT=YES+1; SOCS=CAI' }, signal: AbortSignal.timeout(20_000) });
    if (!r.ok) return { nguoiDk: null, anh: null };
    const h = await r.text(); return { nguoiDk: docNguoiDangKy(h), anh: docAnhKenh(h) };
  } catch { return { nguoiDk: null, anh: null }; }
}
/** Người theo dõi hồ sơ Pinterest: trang hồ sơ công khai mang `"follower_count":N` cạnh `"username":"<tk>"` (box3 đọc được, đo 18/12/2026). Thuần. */
export const docTheoDoiPinterest = (html: string, tk: string): number | null => {
  const i = html.indexOf(`"username":"${tk}"`); if (i < 0) return null;
  const quanh = html.slice(Math.max(0, i - 3000), i + 3000), m = [...quanh.matchAll(/"follower_count":(\d+)/g)];
  if (!m.length) return null;
  const gan = m.reduce((a, b) => (Math.abs(b.index! - 3000) < Math.abs(a.index! - 3000) ? b : a)); return Number(gan[1]);
};
export async function nguoiTheoDoiPinterest(tk: string): Promise<number | null> {
  try { const r = await fetch(`https://www.pinterest.com/${tk}/`, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(20_000) }); return r.ok ? docTheoDoiPinterest(await r.text(), tk) : null; } catch { return null; }
}
/** Mã video Facebook: link reel / video (facebook.com/reel/<id>/, /videos/<id>) hoặc mã hẹn giờ của máy đăng (`fb-hen-api:<id>:<giờ>`, `fb-hen:<id>:…` —
 *  bài đăng qua API giữ mã video, đo 17/12/2026). Mã bài ảnh `<page>_<bài>` không có lượt xem → null. Thuần. */
export const maFacebook = (url: string): string | null => (url.match(/\/(?:reel|videos)\/(\d+)/) ?? url.match(/^fb-hen(?:-api)?:(\d+):/) ?? [])[1] ?? null;
/** Tài khoản + mã bài X trong link x.com/<tk>/status/<id>. Thuần. */
export const maX = (url: string): { tk: string; id: string } | null => { const m = url.match(/(?:x|twitter)\.com\/([A-Za-z0-9_]+)\/status\/(\d+)/); return m ? { tk: m[1]!, id: m[2]! } : null; };
/** X không có API đọc miễn phí: đọc qua api.fxtwitter.com (bản công khai, không khoá, box3 đọc được — đo 17/12/2026). views null = X không công bố → null, không đoán. */
async function fxJson(duong: string): Promise<Record<string, unknown> | null> {
  try { const r = await fetch(`https://api.fxtwitter.com/${duong}`, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(20_000) }); return r.ok ? ((await r.json()) as Record<string, unknown>) : null; } catch { return null; }
}
export async function luotXemX(url: string): Promise<number | null> {
  const m = maX(url); if (!m) return null;
  const v = ((await fxJson(`${m.tk}/status/${m.id}`))?.tweet as { views?: unknown } | undefined)?.views; return typeof v === 'number' ? v : null;
}
/** Người theo dõi tài khoản X, đọc qua MỘT BÀI của chính tài khoản đó (tweet.author.followers) — đường hồ sơ `api.fxtwitter.com/<tk>` trả 404 "User not found"
 *  cho mọi tài khoản từ 18/12/2026 trong khi đường bài vẫn chạy; hồ sơ chỉ còn là đường lùi. */
export async function nguoiTheoDoiX(urlBai: string): Promise<number | null> {
  const m = maX(urlBai); if (!m) return null;
  const a = ((await fxJson(`${m.tk}/status/${m.id}`))?.tweet as { author?: { followers?: unknown } } | undefined)?.author?.followers;
  if (typeof a === 'number') return a;
  const v = ((await fxJson(m.tk))?.user as { followers?: unknown } | undefined)?.followers; return typeof v === 'number' ? v : null;
}
/** Người theo dõi Page Facebook (graph_id trong xv_may.dang) — token của chính Page trong /root/.secrets/fb-pages.json (box3). */
export async function nguoiTheoDoiFacebook(graphId: string): Promise<number | null> {
  try {
    const tk = (JSON.parse((await import('node:fs')).readFileSync('/root/.secrets/fb-pages.json', 'utf8')) as Record<string, { token?: string }>)[graphId]?.token; if (!tk) return null;
    const r = await fetch(`https://graph.facebook.com/v21.0/${graphId}?fields=followers_count&access_token=${encodeURIComponent(tk)}`, { signal: AbortSignal.timeout(20_000) });
    const j = (await r.json()) as { followers_count?: number }; return r.ok && typeof j.followers_count === 'number' ? j.followers_count : null;
  } catch { return null; }
}
/** Lượt xem Facebook qua Graph (`<id>?fields=views`) — token Page bất kỳ đã opt-in app đọc được (đo 31/10/2026). */
export async function luotXemFacebook(url: string, token: string): Promise<number | null> {
  const id = maFacebook(url); if (!id || !token) return null;
  try {
    const r = await fetch(`https://graph.facebook.com/v21.0/${id}?fields=views&access_token=${encodeURIComponent(token)}`, { signal: AbortSignal.timeout(20_000) });
    const j = (await r.json()) as { views?: number }; return r.ok && typeof j.views === 'number' ? j.views : null;
  } catch { return null; }
}
/** Token Page đầu tiên trong /root/.secrets/fb-pages.json (box3) — chỉ đọc số. */
export async function tokenFacebook(): Promise<string | null> {
  try { const d = JSON.parse((await import('node:fs')).readFileSync('/root/.secrets/fb-pages.json', 'utf8')) as Record<string, { token?: string }>; return Object.values(d).find((x) => x.token)?.token ?? null; } catch { return null; }
}
/** Khoá da_dang đo được lượt xem → nền đọc. `facebook:<tk>` = Page phụ cùng máy; x_anh / x_poll / x_link = bài X dạng khác (X đếm lượt xem mọi bài).
 *  Khoá bình luận (yt_binh_luan, fb_binh_luan, x_binh_luan) là bài của NGƯỜI KHÁC → không tính. Instagram / TikTok / Pinterest chặn đọc công khai từ box3 (đo 17/12/2026). */
export const nenDoDuoc = (khoa: string): 'youtube' | 'facebook' | 'x' | null =>
  khoa === 'youtube' ? 'youtube' : khoa === 'facebook' || khoa.startsWith('facebook:') ? 'facebook' : ['x', 'x_anh', 'x_poll', 'x_link'].includes(khoa) ? 'x' : null;
export const KHOA_DO_DUOC = ['youtube', 'facebook', 'x', 'x_anh', 'x_poll', 'x_link'];
/** Đọc lượt xem mọi nền có link của một video → { khoá da_dang: số } (nền đọc hỏng thì bỏ qua). */
export async function luotXemCacNen(daDang: Record<string, { url?: string | null } | undefined>, tokenFb: string | null): Promise<Record<string, number>> {
  const ra: Record<string, number> = {};
  for (const [k, v] of Object.entries(daDang)) {
    const nen = nenDoDuoc(k), url = v?.url; if (!nen || !url) continue;
    const n = nen === 'youtube' ? await luotXemYoutube(url) : nen === 'facebook' ? (tokenFb ? await luotXemFacebook(url, tokenFb) : null) : await luotXemX(url);
    if (n != null) ra[k] = n;
  }
  return ra;
}

/** Ngưỡng "video thắng": ≥ 500 lượt xem sau ≥ 7 ngày (kênh mới — Front Porch trung bình ~650, cao nhất 1.209, đo 31/10/2026). */
export const THANG_LUOT_XEM = 500, THANG_SAU_NGAY = 7;

if (process.argv[1]?.endsWith('luot-xem.ts') && process.argv.includes('--tu-kiem')) {
  const t: typeof import('node:assert').strict = (await import('node:assert')).strict;
  t.equal(docLuotXem('x "viewCount":"1209" y "viewCount":"5"'), 1209, 'lấy số đầu tiên');
  t.equal(docLuotXem('không có số'), null, 'không có thì null, không đoán 0');
  t.equal(maFacebook('https://www.facebook.com/reel/1003764759414194/'), '1003764759414194'); t.equal(maFacebook('https://x.com/a'), null);
  t.equal(maFacebook('fb-hen-api:1020957520599484:2026-12-17T06:00:00.000Z'), '1020957520599484', 'bài hẹn giờ qua API giữ mã video');
  t.equal(maFacebook('fb-hen-api:116951604617361_1197225903260777:2026-12-17T01:00:00.000Z'), null, 'bài ảnh không có lượt xem');
  t.deepEqual(maX('https://x.com/beforeyouland/status/2111742737716265006'), { tk: 'beforeyouland', id: '2111742737716265006' }); t.equal(maX('https://x.com/beforeyouland'), null);
  t.equal(nenDoDuoc('facebook:625'), 'facebook'); t.equal(nenDoDuoc('x_poll'), 'x'); t.equal(nenDoDuoc('x_binh_luan'), null, 'bình luận trên bài người khác không tính'); t.equal(nenDoDuoc('instagram'), null);
  t.equal(docNguoiDangKy('"accessibilityLabel":"94 videos" web_remove_broken_subscribe_endscreen'), 0, 'kênh 0 người: chỉ còn N videos');
  t.equal(docNguoiDangKy('"accessibilityLabel":"2 subscribers, 113 videos"'), 2); t.equal(docNguoiDangKy('trang lỗi'), null, 'không tải được trang ≠ 0');
  t.equal(docTheoDoiPinterest('{"follower_count":99,"x":1,"username":"abc","follower_count":7}', 'abc'), 7, 'lấy số gần tên nhất');
  t.equal(docTheoDoiPinterest('{"username":"khac","follower_count":7}', 'abc'), null, 'không có hồ sơ thì null');
  console.log('luot-xem: 17 ca đạt');
}
