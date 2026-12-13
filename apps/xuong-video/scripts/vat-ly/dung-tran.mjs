#!/usr/bin/env node
// tra-repo-ok: dán keo nội bộ — lịch ESPN (API công khai, không khoá) → tran.mjs/lam.mjs có sẵn → tai-len.mts / may-dung.mts / cham-dang.mjs có sẵn trên box3.
// MÁY DỰNG TRẬN BÓNG ORBIBALL TỰ ĐỘNG (anh 28/11/2026 "lên plan sx và đăng định kỳ… trận MU, đội nhiều fan, derby, siêu kinh điển, giải lớn" → chọn (b): gắn vào
// lượt 10 phút dang-lien-tuc.mjs của iMac, một lần mỗi ngày, không tiến trình mới). Một vòng:
//   1. lịch 14 ngày tới của 6 giải (ESPN) → chấm độ hot: MU 100 · derby / siêu kinh điển 90 · cúp C1 lớn gặp lớn 85 · lớn gặp lớn 70 (dựng khi ≥ 60)
//   2. xếp ngày đăng theo trần kênh (YouTube 1/2/3 bài mỗi ngày theo tuổi kênh, cặp ngang + reel tính một): từ 48 giờ trước giờ bóng lăn tới 3 giờ trước, ưu tiên ngày sát trận
//      → dang.dang_tu / dang.dang_den (máy đăng puzzle-books nhip-an-toan › trongHan giữ cửa)
//   3. trận có ngày đăng ≤ mai mà chưa có trong sổ → dựng bản ngang + reel (lam.mjs, hạt điểm kịch tính cao nhất trong 1-200), khung soát, ảnh bìa = ảnh thật của chính sân nhà (Wikipedia/Commons, không có thì Pexels)
//      → tải lên img.on.tc → nạp máy orbiball (hook spy trong kenh-orbiball/hook.json) → xuất → Phòng Nội dung chấm (cty cham-dang.mjs) → máy đăng tự lấy khi tới ngày.
//   node dung-tran.mjs --xem                 in lịch + ngày đăng đã xếp, không dựng
//   node dung-tran.mjs --tu-dong [--toi-da 2]  dựng + nạp các trận tới hạn (dang-lien-tuc gọi)
//   node dung-tran.mjs --espn <id> [--ngay YYYY-MM-DD]   dựng đúng một trận ESPN (ép ngày đăng nếu cần)
//   node dung-tran.mjs --lam-bia <gốc>      dựng lại ảnh bìa trận đã nạp (bìa bị Phòng Nội dung trả), vd laz-roma-2026-12-13
//   node dung-tran.mjs --tu-kiem             tự kiểm phần chấm + xếp ngày
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync, readFileSync, existsSync, rmSync, readdirSync, openSync, closeSync, statSync, unlinkSync, writeSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { layDoiHinh, chonXi } from './doi-hinh.mjs';
import { sinhTieuDe, khoHook } from './tieu-de-ai.mjs';

const DIR = dirname(fileURLToPath(import.meta.url)), KENH = join(DIR, 'kenh-orbiball');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const BOX = 'root@167.233.241.16', MAY = 'orbiball', NGAY_DAU = '2026-11-28';   // ngày kênh đăng bài đầu (tuổi kênh → trần)
const ESPN = 'https://site.api.espn.com/apis/site/v2/sports/soccer', ESPN_BXH = 'https://site.api.espn.com/apis/v2/sports/soccer';
const GIAI = { 'eng.1': 'Premier League', 'esp.1': 'LaLiga', 'ita.1': 'Serie A', 'ger.1': 'Bundesliga', 'fra.1': 'Ligue 1', 'uefa.champions': 'Champions League' };
const LON = new Set(['Manchester United', 'Manchester City', 'Arsenal', 'Liverpool', 'Chelsea', 'Tottenham Hotspur', 'Newcastle United', 'Real Madrid', 'Barcelona', 'Atlético Madrid',
  'Bayern Munich', 'Borussia Dortmund', 'Paris Saint-Germain', 'Internazionale', 'AC Milan', 'Juventus', 'Napoli', 'AS Roma']);
const DERBY = [['Arsenal', 'Tottenham Hotspur'], ['Manchester United', 'Manchester City'], ['Liverpool', 'Everton'], ['Liverpool', 'Manchester United'], ['Real Madrid', 'Barcelona'],
  ['Real Madrid', 'Atlético Madrid'], ['AC Milan', 'Internazionale'], ['Internazionale', 'Juventus'], ['AS Roma', 'Lazio'], ['Bayern Munich', 'Borussia Dortmund'],
  ['Paris Saint-Germain', 'Marseille'], ['Arsenal', 'Chelsea'], ['Chelsea', 'Tottenham Hotspur'], ['Newcastle United', 'Sunderland']];
const NGUONG = 60;
const BS = JSON.parse(readFileSync(join(KENH, 'doi.json'), 'utf8')), HOOK = JSON.parse(readFileSync(join(KENH, 'hook.json'), 'utf8'));

const vnNgay = (t) => new Date(t + 7 * 3600_000).toISOString().slice(0, 10);
const vnGio = (t) => new Date(t + 7 * 3600_000).toISOString().slice(11, 16);
const congNgay = (d, n) => new Date(Date.parse(d + 'T00:00:00Z') + n * 86400_000).toISOString().slice(0, 10);
const ngayGiua = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 86400_000);

/** Độ hot của một trận (tên đội theo displayName ESPN). */
export function diemTran(nha, khach, giai) {
  const co = (x) => nha === x || khach === x, lon = [nha, khach].filter((x) => LON.has(x)).length;
  if (co('Manchester United')) return 100;
  if (DERBY.some(([a, b]) => co(a) && co(b))) return 90;
  if (giai === 'uefa.champions' && lon === 2) return 85;
  if (lon === 2) return 70;
  if (giai === 'uefa.champions' && lon === 1) return 40;
  return 0;
}
/** Trần bài/ngày của kênh YouTube theo tuổi (nhip-an-toan: <14 ngày 1, <28 ngày 2, còn lại 3). */
export const tranNgay = (ngay) => { const tuoi = ngayGiua(NGAY_DAU, ngay); return tuoi < 14 ? 1 : tuoi < 28 ? 2 : 3; };
/** Ngày VN có thể đăng trước trận: khung đăng 00:00–10:00 và 19:00–24:00 giờ VN, sau `tu` (ms) và trước giờ bóng lăn − 3 giờ. */
export function ngayDangDuoc(ko, tu) {
  const den = ko - 3 * 3600_000, ra = [];
  for (let d = vnNgay(Math.max(tu, ko - 48 * 3600_000)); d <= vnNgay(den); d = congNgay(d, 1)) {
    const goc = Date.parse(d + 'T00:00:00+07:00'), khung = [[goc, goc + 10 * 3600_000], [goc + 19 * 3600_000, goc + 24 * 3600_000]];
    if (khung.some(([a, b]) => Math.max(a, tu) < Math.min(b, den))) ra.push(d);
  }
  return ra;
}
/** Xếp ngày đăng: trận hot trước, mỗi trận lấy ngày sát giờ bóng lăn nhất còn chỗ trong trần. dung = Map ngày → số bài đã chiếm. */
export function xepNgay(tran, dung, tu) {
  const ds = [...tran].sort((a, b) => b.diem - a.diem || a.ko - b.ko), chiem = new Map(dung);
  for (const t of ds) {
    if (t.ngay) continue;   // đã nằm trong sổ
    const d = ngayDangDuoc(t.ko, tu).reverse().find((x) => (chiem.get(x) ?? 0) < tranNgay(x));
    if (d) { t.ngay = d; chiem.set(d, (chiem.get(d) ?? 0) + 1); }
  }
  return ds;
}

// ESPN 05/12/2026: site.api.espn.com trả 403 (Akamai) cho IP iMac; site.web.api.espn.com (API chính trang espn.com dùng) cùng dữ liệu, cùng dạng → 403 thì đọc lại qua host web.
async function json(url) {
  const lay = (u) => fetch(u, { headers: { 'user-agent': 'Mozilla/5.0' }, signal: AbortSignal.timeout(30_000) });
  let r = await lay(url);
  if (r.status === 403 && url.includes('//site.api.espn.com/')) r = await lay(url.replace('//site.api.espn.com/', '//site.web.api.espn.com/'));
  if (!r.ok) throw new Error(`${url}: HTTP ${r.status}`); return r.json();
}
const doiTu = (c) => ({ id: c.team.id, ten: c.team.displayName, ngan: c.team.shortDisplayName, ma: c.team.abbreviation, mau: c.team.color, mau2: c.team.alternateColor, form: c.form ?? '' });
/** Lịch 6 giải × n ngày tới (ESPN trả mỗi lần một ngày). */
async function layLich(n = 14) {
  const hom = vnNgay(Date.now()), viec = [];
  for (const g of Object.keys(GIAI)) for (let i = 0; i < n; i++) viec.push([g, congNgay(hom, i).replace(/-/g, '')]);
  const ra = new Map();
  for (let i = 0; i < viec.length; i += 12) await Promise.all(viec.slice(i, i + 12).map(async ([g, d]) => {
    try {
      for (const e of (await json(`${ESPN}/${g}/scoreboard?dates=${d}`)).events ?? []) {
        const c = e.competitions?.[0], nha = c?.competitors?.find((x) => x.homeAway === 'home'), khach = c?.competitors?.find((x) => x.homeAway === 'away');
        if (!nha || !khach || e.status?.type?.state !== 'pre') continue;
        const t = { id: e.id, giai: g, ko: Date.parse(e.date), san: c.venue?.fullName ?? null, nha: doiTu(nha), khach: doiTu(khach) };
        t.diem = diemTran(t.nha.ten, t.khach.ten, g); ra.set(e.id, t);
      }
    } catch (e) { console.warn(`⚠ ESPN ${g} ${d}: ${e.message}`); }
  }));
  return [...ra.values()];
}
const slugGoc = (t) => `${BS[t.nha.ten]?.ma ?? t.nha.ma}-${BS[t.khach.ten]?.ma ?? t.khach.ma}-${vnNgay(t.ko)}`.toLowerCase();   // doi.json ma: mã slug khi mã ESPN mơ hồ (MU = MAN)

const ssh = (lenh, input) => execFileSync('ssh', ['-o', 'BatchMode=yes', '-o', 'ConnectTimeout=20', BOX, lenh], { encoding: 'utf8', input, maxBuffer: 64 << 20, timeout: 20 * 60_000 });
const ENV = 'cd /opt/earns-marketing-os-v2 && set -a; . ./.env.production; set +a';
const TSX = 'cd apps/xuong-video && env NODE_OPTIONS=--conditions=react-server ../../node_modules/.bin/tsx';
// Phòng Nội dung chấm: cùng lệnh với dang-lien-tuc / sx-may (nạp .env.production + CTY_DATA_DIR). Bản cũ gọi trần `node worker/cham-dang.mjs` → chết vì thiếu
// DATABASE_URL, lại nuốt lỗi bằng >/dev/null → trận dựng xong mà không bao giờ được chấm, máy chỉ báo "chưa duyệt" rỗng (05/12/2026). Hỏng thì in đuôi lỗi.
function chamDang() {
  try { ssh(`cd /opt/cty && set -a; . /opt/earns-marketing-os-v2/.env.production; set +a; CTY_DATA_DIR=/var/lib/cty node worker/cham-dang.mjs --chay 2>&1 | tail -5`); }
  catch (e) { console.warn(`⚠ Phòng Nội dung chấm hỏng: ${String(e.stdout || e.message).trim().slice(-300)}`); }
}
/** Sổ máy orbiball trên box3: slug → { ngay đăng/đã đăng } (bản reel bỏ qua — cặp tính một bài). */
function laySo() {
  const ra = ssh(`${ENV}; psql "$DATABASE_URL" -tAc "select v.slug, coalesce(v.da_dang->'youtube'->>'ngay', v.dang->>'dang_tu', to_char(v.created_at at time zone 'Asia/Ho_Chi_Minh','YYYY-MM-DD')) from xv_may_video v join xv_may m on m.id=v.may_id where m.ma='${MAY}' and not coalesce(v.luu_tru,false)"`);
  return ra.trim().split('\n').filter(Boolean).map((l) => l.split('|')).filter(([s]) => !s.endsWith('-reel')).map(([slug, ngay]) => ({ slug, ngay }));
}

// ---------- dựng một trận ----------
const hex = (x) => (x ? '#' + String(x).replace('#', '').padStart(6, '0') : null);
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const sang = (h) => { const [r, g, b] = rgb(h); return (0.299 * r + 0.587 * g + 0.114 * b) / 255; };
// Chữ bìa trên nền sân đêm: màu đội tối (Everton #0606fa sáng 0,13) chìm hẳn — Phòng Nội dung chặn 28/11/2026. Pha trắng dần tới độ sáng ≥ 0,4, giữ sắc đội.
const sangLen = (h, nguong = 0.4) => { let c = rgb(h); for (let i = 0; i < 20 && (0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]) / 255 < nguong; i++) c = c.map((x) => Math.round(x + (255 - x) * 0.15)); return '#' + c.map((x) => x.toString(16).padStart(2, '0')).join(''); };
const xa = (a, b) => Math.hypot(...rgb(a).map((x, i) => x - rgb(b)[i]));
async function timWiki(ten) {
  const j = await json(`https://en.wikipedia.org/w/api.php?action=query&list=search&format=json&srlimit=1&srsearch=${encodeURIComponent(ten + ' football club')}`);
  const tt = j.query?.search?.[0]?.title; if (!tt) return null;
  return { trang: tt.replace(/ /g, '_'), khung: `Template:${tt.replace(/ /g, '_')}_squad` };
}
async function doiCua(t, nha, san) {
  const bs = BS[t.ten] ?? {}, mau = bs.mau ?? [hex(t.mau) ?? '#444444', hex(t.mau2) ?? '#ffffff'];
  const wiki = bs.wiki ?? (await timWiki(t.ten).catch(() => null));
  let cauthu = null;
  if (wiki) try { cauthu = await layDoiHinh(wiki); chonXi(cauthu); } catch (e) { console.warn(`⚠ ${t.ten}: đội hình Wikipedia hỏng (${e.message.slice(0, 120)}) → bi chỉ mang số áo`); cauthu = null; }
  return { ten: t.ten, ngan: t.ma, kieu: bs.kieu ?? 'tron', mau, chu: sang(mau[0]) > 0.62 ? '#111111' : '#ffffff', tm: nha ? ['#1fa34a', '#0b3d1c'] : ['#f2c200', '#3a2f00'], wiki, ...(nha && san ? { san } : {}), ...(cauthu ? { cauthu } : {}), _biet: bs.biet };
}
async function bangXepHang(giai) {
  if (giai === 'uefa.champions') return new Map();
  try {
    const j = await json(`${ESPN_BXH}/${giai}/standings`), ra = new Map();
    for (const e of j.children?.[0]?.standings?.entries ?? []) {
      const s = (k) => e.stats?.find((x) => x.name === k)?.displayValue;
      ra.set(e.team.displayName, { hang: s('rank'), diem: s('points'), hs: s('pointDifferential') });
    }
    return ra;
  } catch (e) { console.warn(`⚠ bảng xếp hạng ${giai}: ${e.message}`); return new Map(); }
}
const thu = (n) => { const m = n % 100; return n + (m >= 11 && m <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'); };
// Ảnh nền thật: Pexels thử lần lượt 5 cụm (bắt đầu từ cụm theo slug), mỗi cụm chọn ảnh theo số ảnh THẬT trả về; Pexels hỏng / rỗng / giới hạn
// → Pixabay cùng cụm. Cả hai hỏng mới throw (vòng 28/11/2026: Pexels trả rỗng một lần lẻ làm hỏng cả trận Everton–Liverpool).
async function pexels(slug, dir) {
  const skill = readFileSync(`${process.env.HOME}/.claude/skills/design/stock-photo-apis/SKILL.md`, 'utf8');
  const kPx = skill.match(/\| Pexels \| `([^`]+)`/)?.[1], kPb = skill.match(/\| Pixabay \| `([^`]+)`/)?.[1];
  if (!kPx && !kPb) throw new Error('không thấy khoá Pexels / Pixabay trong skill stock-photo-apis');
  const h = [...slug].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7), CUM = ['football stadium night', 'soccer stadium crowd', 'football pitch grass', 'soccer stadium floodlights', 'football fans stadium'];
  const UA = { 'user-agent': 'Mozilla/5.0' }, loi = [];
  const lay = async (url, opt) => { const r = await fetch(url, { ...opt, signal: AbortSignal.timeout(30_000) }); if (!r.ok) throw new Error(`HTTP ${r.status}`); return r; };
  for (let i = 0; i < CUM.length; i++) {
    const q = CUM[(h + i) % CUM.length];
    if (kPx) try {
      const ds = (await (await lay(`https://api.pexels.com/v1/search?query=${encodeURIComponent(q)}&per_page=15&orientation=landscape`, { headers: { Authorization: kPx, ...UA } })).json()).photos ?? [];
      // Ảnh của một sân CÓ TÊN khác (Kigali, Rwanda) bị Phòng Nội dung chặn "lệch chuyện" (eve-liv 28/11/2026): bỏ ảnh mà alt có danh từ riêng (chữ hoa giữa câu) hoặc không nói tới sân / bóng.
      const chung = ds.filter((p) => !/\s[A-Z][a-z]/.test(p.alt ?? '') && /\b(?:soccer|football|stadium|pitch)\b/i.test(p.alt ?? ''));   // và phải đúng chủ đề: "aerial view of a vast city" lọt vào cụm stadium night
      if (chung.length) {
        const p = chung[(h >>> 3) % chung.length];
        writeFileSync(join(dir, 'nen.jpg'), Buffer.from(await (await lay(p.src.large2x, { headers: UA })).arrayBuffer()));
        return { trang: p.url, nen: p.src.original + '?auto=compress&cs=tinysrgb&w=1920' };
      }
      loi.push(`Pexels "${q}": ${ds.length ? 'toàn ảnh sân có tên' : 'rỗng'}`);
    } catch (e) { loi.push(`Pexels "${q}": ${e.message}`); }
    if (kPb) try {
      const ds = (await (await lay(`https://pixabay.com/api/?key=${kPb}&q=${encodeURIComponent(q)}&image_type=photo&orientation=horizontal&per_page=20&safesearch=true`, { headers: UA })).json()).hits ?? [];
      if (ds.length) {
        const p = ds[(h >>> 3) % ds.length];
        writeFileSync(join(dir, 'nen.jpg'), Buffer.from(await (await lay(p.largeImageURL, { headers: UA })).arrayBuffer()));
        return { trang: p.pageURL, nen: p.largeImageURL };
      }
      loi.push(`Pixabay "${q}": rỗng`);
    } catch (e) { loi.push(`Pixabay "${q}": ${e.message}`); }
  }
  throw new Error(`không lấy được ảnh nền thật: ${loi.slice(0, 4).join(' · ')}`);
}
// Ảnh nền = ảnh thật của CHÍNH SÂN NHÀ (ảnh đầu trang Wikipedia của sân, nằm trên Commons, giấy phép tự do). Ảnh sân chung chung Pexels bị Phòng Nội dung
// trả SỬA_LAI "lệch tiêu đề / chuyện" 4/7 bản ngày 12/12/2026 (sân Série D Brazil cho Selhurst Park, bóng đá phong trào cho Lazio–Roma). Không có trang sân → Pexels như cũ.
async function anhSan(san, slug, dir) {
  if (san) try {
    const UA = { 'user-agent': 'physics-sim-research/1.0' };
    const j = await (await fetch(`https://en.wikipedia.org/w/api.php?action=query&format=json&formatversion=2&redirects=1&prop=pageimages&piprop=original|thumbnail|name&pithumbsize=1920&titles=${encodeURIComponent(san)}`, { headers: UA, signal: AbortSignal.timeout(30_000) })).json();
    const p = j.query?.pages?.[0], o = p?.original;
    if (p && !p.missing && o && /\.jpe?g$/i.test(p.pageimage ?? '') && o.width >= 1000 && o.width > o.height) {
      const r = await fetch(p.thumbnail?.source ?? o.source, { headers: UA, signal: AbortSignal.timeout(60_000) });
      // Phòng Nội dung chặn ảnh Commons khi chữ đăng chưa ghi công tác giả + giấy phép (cham-dang.mjs) → đọc Artist + LicenseShortName thật của tệp.
      const m = (await (await fetch(`https://commons.wikimedia.org/w/api.php?action=query&format=json&formatversion=2&prop=imageinfo&iiprop=extmetadata&titles=${encodeURIComponent('File:' + p.pageimage)}`, { headers: UA, signal: AbortSignal.timeout(30_000) })).json()).query?.pages?.[0]?.imageinfo?.[0]?.extmetadata ?? {};
      const tacGia = String(m.Artist?.value ?? '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim(), phep = String(m.LicenseShortName?.value ?? '').trim();
      if (r.ok && tacGia && phep) {
        writeFileSync(join(dir, 'nen.jpg'), Buffer.from(await r.arrayBuffer()));
        const trang = `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(p.pageimage)}`;
        return { trang, nen: o.source.split('?')[0], cong: `Thumbnail background: ${san} photo by ${tacGia.slice(0, 80)}, ${phep}, via Wikimedia Commons.` };   // không link: Phòng Nội dung chặn link trong bài thường
      }
    }
    console.log(`  · ${san}: Wikipedia không có ảnh sân ngang ≥ 1000px — lùi về Pexels`);
  } catch (e) { console.log(`  · ${san}: Wikipedia hỏng (${e.message}) — lùi về Pexels`); }
  return pexels(slug, dir);
}
const giayCua = (f) => Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f], { encoding: 'utf8' }).trim());
const chup = (mp4, t, ra) => execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-ss', String(t), '-i', mp4, '-frames:v', '1', '-q:v', '3', ra]);
function veBia(dir, ten, { d1, vs, d2, mau1, khung }) {
  const co = (s) => (s.length <= 9 ? 96 : s.length <= 13 ? 78 : s.length <= 17 ? 60 : 46);   // tên sân dài (HILL DICKINSON STADIUM 22 ký tự) ở 60px đè lên khung trận bên phải
  const html = readFileSync(join(KENH, 'thumb.html'), 'utf8').replace('{{NEN}}', 'nen.jpg').replace('{{KHUNG}}', khung).replace('{{D1}}', d1).replace('{{VS}}', vs).replace('{{D2}}', d2)
    .replace('{{MAU1}}', mau1).replace('{{CO1}}', co(d1)).replace('{{CO2}}', co(d2));
  writeFileSync(join(dir, `${ten}.html`), html);
  execFileSync('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--window-size=1280,720', '--virtual-time-budget=4000', `--screenshot=${join(dir, ten + '.png')}`, `file://${join(dir, ten + '.html')}`], { stdio: 'ignore', timeout: 60_000 });
  execFileSync('magick', [join(dir, ten + '.png'), '-quality', '90', join(dir, ten + '.jpg')]);
  return `${ten}.jpg`;
}

// Khung bìa = CẬN cảnh pha bóng: mốc 45% từng rơi đúng màn thống kê nghỉ giữa hiệp, cắt cả sân thì bi nhỏ vụn → Phòng Nội dung trả bìa new-mun hai lần (28/11/2026);
// cắt sát 400x250 quanh cụm bi dày nhất trên sân thì duyệt 10 điểm. Thử nhiều mốc, mỗi mốc tìm ô 400x250 trong vùng sân nhiều bi nhất (điểm = số ô không xanh, ô đen/chữ phủ bị trừ).
const catSan = (dir, mp4, g, [sx, sy, sw, sh], ra) => { let tot = null; const f = join(dir, '_thu.jpg'), N = 10, W = 40, H = 25;
  // 14 mốc 15%–85% (bỏ quanh nghỉ giữa hiệp): 6 mốc cũ để cry-mun ra khung 3 bi lẻ, phòng trả 13/12/2026
  for (const x of Array.from({ length: 15 }, (_, i) => +(0.15 + i * 0.05).toFixed(2)).filter((x) => Math.abs(x - 0.5) > 0.04)) { chup(mp4, +(g * x).toFixed(2), f);
    const cw = Math.floor(sw / N), ch = Math.floor(sh / N);
    const px = execFileSync('magick', [f, '-crop', `${sw}x${sh}+${sx}+${sy}`, '+repage', '-resize', `${cw}x${ch}!`, '-depth', '8', 'rgb:-'], { maxBuffer: 1 << 26 });
    const o = new Float32Array(cw * ch); for (let i = 0; i < cw * ch; i++) { const r = px[3 * i], gr = px[3 * i + 1], bl = px[3 * i + 2];
      o[i] = Math.max(r, gr, bl) < 40 ? -1 : gr - Math.max(r, bl) > 25 || Math.min(r, gr, bl) > 170 ? 0 : 1; }   // tối = nền/lớp phủ (trừ), xanh = cỏ, trắng = vạch vôi (tính như cỏ: cry-mun 13/12 khung toàn vạch vòng cấm + 3 bi), còn lại = bi
    for (let y = 0; y + H <= ch; y += 2) for (let xx = 0; xx + W <= cw; xx += 2) { let d = 0, co = 0; for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const v = o[(y + j) * cw + xx + i]; d += v; co += v === 0; }
      if (co < 0.75 * W * H) continue;
      const mep = (j0) => { let c = 0; for (let j = j0; j < j0 + 3; j++) for (let i = 0; i < W; i++) c += o[(y + j) * cw + xx + i] === 0; return c / (3 * W); };
      if (mep(0) < 0.4 || mep(H - 3) < 0.4) continue;   // mép trên/dưới chạm băng chữ   // ít cỏ = băng chữ GOAL / bảng phủ đang che, không phải pha bóng
      if (!tot || d > tot.d) tot = { d, t: x, x: sx + xx * N, y: sy + y * N }; } }
  chup(mp4, +(g * tot.t).toFixed(2), f); execFileSync('magick', [f, '-crop', `400x250+${tot.x}+${tot.y}`, '+repage', '-resize', '1120x700', ra]); };
/** Hai khung bìa (ngang + reel) cắt từ chính video trận. */
const catBia = (dir, NG, gN, RL, gR) => {
  catSan(dir, NG, gN, [520, 140, 880, 820], join(dir, 'cat-n.jpg'));   // vùng sân trong khung ngang 1920x1080
  catSan(dir, RL, gR, [100, 560, 880, 820], join(dir, 'cat-r.jpg'));   // vùng sân trong khung dọc 1080x1920 (ước theo vùng cắt cũ)
};
/** Tải các tệp trong dir lên img.on.tc (box3, tai-len.mts), thử lại 2 vòng → { tên tệp: url }. */
function taiLen(dir, tep, slug) {
  const xa_ = `/tmp/dung-tran/${slug}`;
  ssh(`mkdir -p ${xa_}`);
  execFileSync('scp', ['-q', ...tep.map((f) => join(dir, f)), `${BOX}:${xa_}/`], { timeout: 20 * 60_000 });
  const len = ssh(`${ENV}; cd apps/xuong-video; for f in ${tep.join(' ')}; do ( u=$(env NODE_OPTIONS=--conditions=react-server ../../node_modules/.bin/tsx scripts/tai-len.mts ${xa_}/$f ${MAY} 2>&1 | tail -1); echo "$f $u" ) & done; wait`);
  const url = Object.fromEntries(len.trim().split('\n').map((l) => l.split(' ')).filter(([, u]) => /^https:\/\/img\.on\.tc\//.test(u ?? '')));
  for (let lan = 0; lan < 2; lan++) for (const f of tep.filter((x) => !url[x])) {
    const u = ssh(`${ENV}; cd apps/xuong-video; env NODE_OPTIONS=--conditions=react-server ../../node_modules/.bin/tsx scripts/tai-len.mts ${xa_}/${f} ${MAY} 2>&1 | tail -1`).trim();
    if (/^https:\/\/img\.on\.tc\//.test(u)) url[f] = u;
  }
  const thieu = tep.filter((f) => !url[f]); if (thieu.length) throw new Error(`tải lên hỏng sau 3 lần: ${thieu.join(', ')} — ${len.slice(-300)}`);
  ssh(`rm -rf ${xa_}`);
  return url;
}

/** Dựng lại ẢNH BÌA một trận đã nạp (video giữ nguyên): ảnh sân thật mới → tải lên → ghi de.thumb + nen_url cho bản CHƯA DUYỆT và chưa đăng.
 *  Phòng Nội dung tự chấm lại vì cham.thumb ≠ de.thumb.url (cham-dang.mjs). Cần cat-n.jpg / cat-r.jpg còn trong ~/.cache/dung-tran/<gốc>. */
async function lamBia(goc) {
  const dir = join(process.env.HOME, '.cache', 'dung-tran', goc);
  const doi = JSON.parse(readFileSync(join(dir, 'doi.json'), 'utf8')), nap = JSON.parse(readFileSync(join(dir, 'nap.json'), 'utf8'));
  // Cắt lại khung theo luật cắt mới nhất: video còn trong bộ nhớ đệm thì dùng, đã dọn thì tải bản trên img.on.tc (nap.json de.video_url) rồi xoá sau khi cắt.
  let mp4 = readdirSync(dir).find((f) => /^tran-\d+\.mp4$/.test(f)), taiVe = [];
  if (!mp4) {
    mp4 = `tran-${nap[0].slug.split('-s').pop()}.mp4`;
    for (const [x, f] of [[nap[0], mp4], [nap[1], mp4.replace('.mp4', '-reel.mp4')]]) {
      const r = await fetch(x.de.video_url, { signal: AbortSignal.timeout(10 * 60_000) }); if (!r.ok) throw new Error(`tải ${x.de.video_url}: HTTP ${r.status}`);
      writeFileSync(join(dir, f), Buffer.from(await r.arrayBuffer())); taiVe.push(join(dir, f));
    }
  }
  const NG = join(dir, mp4), RL = NG.replace('.mp4', '-reel.mp4');
  if (existsSync(RL)) catBia(dir, NG, giayCua(NG), RL, giayCua(RL));
  for (const f of taiVe) rmSync(f, { force: true });
  for (const k of ['cat-n.jpg', 'cat-r.jpg']) if (!existsSync(join(dir, k))) throw new Error(`thiếu ${k} trong ${dir} (bản dựng đã dọn) — dựng lại cả trận bằng --espn`);
  const slug = nap[0].slug, san = doi.phu_de.split(' · ')[1];
  const anh = await anhSan(san, slug, dir), mau1 = sangLen(doi.doi[0].mau[0]);
  const [d1, d2] = nap[0].de.thumb.chu.replace(/ \?$/, '').split(' OR ');
  const bia = [veBia(dir, 'bia-n', { d1, vs: 'OR', d2, mau1, khung: 'cat-n.jpg' }), veBia(dir, 'bia-r', { d1, vs: 'OR', d2, mau1, khung: 'cat-r.jpg' })];
  const url = taiLen(dir, bia, `${slug}-bia`);
  for (const [i, x] of nap.entries()) {
    x.nen_url = anh.nen; x.de.thumb = { ...x.de.thumb, url: url[bia[i]], nguon: anh.trang };
    const moTa = String(x.dang.description).split('\n').filter((l) => !l.startsWith('Thumbnail background: ')), iTb = moTa.findIndex((l) => l.startsWith('This is a fan-made'));
    if (anh.cong) moTa.splice(iTb < 0 ? moTa.length : iTb, 0, anh.cong);
    x.dang.description = moTa.join('\n');
    const q = (s) => `'${String(s).replace(/'/g, "''")}'`;
    const sql = `update xv_may_video set nen_url = ${q(anh.nen)}, de = jsonb_set(jsonb_set(de, '{thumb,url}', to_jsonb(${q(url[bia[i]])}::text)), '{thumb,nguon}', to_jsonb(${q(anh.trang)}::text)),
      dang = jsonb_set(dang, '{description}', to_jsonb(${q(x.dang.description)}::text)), updated_at = now()
      where slug = ${q(x.slug)} and da_dang->'youtube' is null and coalesce(cham->>'ket', '') <> 'DUYET' returning slug`;
    const doi_ = ssh(`${ENV}; psql "$DATABASE_URL" -tAq`, sql).trim();
    console.log(`  ${doi_ ? '✓ đổi bìa' : '· giữ (đã duyệt / đã đăng)'} ${x.slug}`);
  }
  writeFileSync(join(dir, 'nap.json'), JSON.stringify(nap, null, 1));
  chamDang();
  const kq = ssh(`${ENV}; psql "$DATABASE_URL" -tAc "select slug, cham->>'ket', coalesce(cham->>'chan_cung','') from xv_may_video where slug in ('${slug}','${slug}-reel') order by slug"`).trim();
  console.log(`  chấm: ${kq.replace(/\n/g, ' ; ')}`);
  if (!/SUA_LAI|KHONG_DUYET/.test(kq)) for (const f of readdirSync(dir)) if (!/\.(json|mp4)$/.test(f)) rmSync(join(dir, f), { force: true });   // iMac đầy ổ: duyệt xong thì dọn ảnh tạm (giữ json + video cho lần cắt lại)
}

async function dungTran(t, ngayDang) {
  const goc = slugGoc(t), dir = join(process.env.HOME, '.cache', 'dung-tran', goc), giaiTen = GIAI[t.giai];
  mkdirSync(dir, { recursive: true });
  const [nha, khach] = await Promise.all([doiCua(t.nha, true, t.san), doiCua(t.khach, false)]);
  if (xa(nha.mau[0], khach.mau[0]) < 110) khach.mau = xa(nha.mau[0], khach.mau[1]) >= 110 ? [khach.mau[1], khach.mau[0]] : ['#ffffff', '#111111'];   // trùng màu áo → đội khách mặc áo phụ
  khach.chu = sang(khach.mau[0]) > 0.62 ? '#111111' : '#ffffff';
  const H = t.nha.ngan, A = t.khach.ngan, bH = nha._biet ?? H.toUpperCase(), bA = khach._biet ?? A.toUpperCase(); delete nha._biet; delete khach._biet;
  const doi = { tieu_de: `${H.toUpperCase()} vs ${A.toUpperCase()}`, phu_de: [giaiTen, t.san].filter(Boolean).join(' · '), nguon: `ESPN (lịch) + Wikipedia (đội hình), lấy ${vnNgay(Date.now())}`, doi: [nha, khach] };
  writeFileSync(join(dir, 'doi.json'), JSON.stringify(doi, null, 2));
  const dai = 1 + ([...goc].reduce((x, c) => (x * 31 + c.charCodeAt(0)) >>> 0, 11) % 50) * 200;   // dải hạt riêng mỗi trận → không hai trận cùng một kịch bản
  console.log(`▶ dựng ${H} vs ${A} (${giaiTen}, ${vnGio(t.ko)} ${vnNgay(t.ko)} giờ VN) → ${dir}`);
  const ra = execFileSync('node', [join(DIR, 'lam.mjs'), '--luat', 'tran', '--doi', join(dir, 'doi.json'), '--do', `${dai}-${dai + 199}`, '--top', '1', '--ra', dir], { cwd: DIR, encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'], maxBuffer: 64 << 20, timeout: 40 * 60_000 });
  const m = ra.match(/✓ seed (\d+) · \d+ s · (\d+)-(\d+) · điểm/); if (!m) throw new Error(`lam.mjs không in dòng ✓: ${ra.slice(-300)}`);
  const [seed, a, b] = [m[1], m[2], m[3]], slug = `${goc}-s${seed}`;
  const NG = join(dir, `tran-${seed}.mp4`), RL = join(dir, `tran-${seed}-reel.mp4`), gN = giayCua(NG), gR = giayCua(RL);
  const tep = [`tran-${seed}.mp4`, `tran-${seed}-reel.mp4`];
  for (const [mp4, g, k] of [[NG, gN, 'n'], [RL, gR, 'r']]) [0.1, 0.45, 0.97].forEach((x, i) => { chup(mp4, +(g * x).toFixed(2), join(dir, `k${k}${i}.jpg`)); tep.push(`k${k}${i}.jpg`); });
  catBia(dir, NG, gN, RL, gR);
  const anh = await anhSan(t.san, slug, dir), mau1 = sangLen(nha.mau[0]);
  // Bìa reel dùng chung chữ ngắn của bản ngang: 'WHO WINS AT <SÂN>' quá 5 từ → Phòng Nội dung chặn reel eve-liv 28/11/2026.
  const chuN = { d1: bH, vs: 'OR', d2: bA }, chuR = chuN;
  tep.push(veBia(dir, 'bia-n', { ...chuN, mau1, khung: 'cat-n.jpg' }), veBia(dir, 'bia-r', { ...chuR, mau1, khung: 'cat-r.jpg' }));

  const url = taiLen(dir, tep, slug);

  // chữ bài đăng (tiếng Anh, chỉ sự thật lấy từ ESPN / Wikipedia)
  const bxh = await bangXepHang(t.giai), ko = new Date(t.ko);
  const ngayEn = ko.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }), gioUtc = ko.toISOString().slice(11, 16);
  const dong = (x, ten) => { const r = bxh.get(ten); return r?.hang ? `${x} ${thu(Number(r.hang))} (${r.diem} pts, GD ${r.hs})` : null; };
  const bang = [dong(H, t.nha.ten), dong(A, t.khach.ten)].filter(Boolean);
  const form = (x, f) => (f ? `- ${x} recent form: ${f.split('').join(' ')}` : null);
  const coTen = !!(nha.cauthu && khach.cauthu);
  const moTa = [
    `${H} host ${A}${t.san ? ` at ${t.san}` : ''} on ${ngayEn} (kick-off ${gioUtc} UTC), ${giaiTen}. Before the real game, we let physics play it: 22 marbles, one circular pitch, a full 90 minutes. Final score in the simulation: ${H} ${a}-${b} ${A}.`,
    '',
    'Match facts',
    `- Competition: ${giaiTen}`,
    ...(t.san ? [`- Venue: ${t.san}`] : []),
    `- Kick-off: ${ngayEn}, ${gioUtc} UTC`,
    ...(bang.length === 2 ? [`- Table before kick-off: ${bang.join(', ')}`] : []),
    ...[form(H, t.nha.form), form(A, t.khach.form)].filter(Boolean),
    '',
    `How it works: ${coTen ? 'every marble carries a real squad name and shirt number' : 'every marble carries a shirt number'}. Nothing is scripted and the score is never edited: the result comes only from collisions and the random seed (trial ${seed}).${coTen ? " Starting XI here is picked by shirt number, not the manager's actual line-up." : ''}`,
    '',
    'Would your team survive? Drop your real score prediction in the comments.',
    '',
    `Sources: fixture, venue, table and form from ESPN${coTen ? '; squads from Wikipedia' : ''} (checked ${ngayEn.replace(/^\w+, /, '').replace(/ \d{4}$/, '')} ${vnNgay(Date.now()).slice(0, 4)}).`,
    ...(anh.cong ? [anh.cong] : []),
    `This is a fan-made physics simulation. Not affiliated with ${t.giai === 'uefa.champions' ? 'UEFA' : `the ${giaiTen}`} or either club.`,
    '',
    `#MarbleFootball #${H.replace(/[^A-Za-z0-9]/g, '')} #${A.replace(/[^A-Za-z0-9]/g, '')}`,
  ].join('\n');
  // TÊN = AI SINH THEO SỰ THẬT TRẬN (anh 28/11/2026: "cấm dùng tên theo form", "tên phải đa dạng, dùng AI sinh để có tính thời điểm") — bỏ khuôn '{H} vs {A}' của hook.json.
  // tieu-de-ai.mjs: giữ câu móc spy thật (luật Phòng Nội dung), cấm trùng khung tên gần đây của kênh, cấm chữ số, cấm nói sai phong độ. Chi ~10₫/trận.
  const khac = ssh(`${ENV}; psql "$DATABASE_URL" -tAc "select v.dang->>'title' from xv_may_video v join xv_may m on m.id = v.may_id where m.ma = '${MAY}' and v.dang->>'title' is not null order by v.id desc limit 40"`).split('\n').map((x) => x.trim()).filter(Boolean).reverse();
  const tdAi = await sinhTieuDe({ su_that: moTa, ban: ['ngang', 'reel'], kho: khoHook(HOOK), khac });
  const { title: tdN, hook: hookN } = tdAi.ten.ngang, { title: tdR, hook: hookR } = tdAi.ten.reel;
  console.log(`· tiêu đề AI: ngang "${tdN}" · reel "${tdR}" ($${tdAi.chi_usd.toFixed(4)} ≈ ${Math.round(tdAi.chi_usd * 26000)}₫)`);
  if (!(gR > 10 && gR <= 59.5)) throw new Error(`reel ${gR.toFixed(1)} s ngoài 10–59,5 s: YouTube không xếp vào Shorts (lam.mjs phải cắt highlight)`);
  const han = { dang_tu: ngayDang, dang_den: vnNgay(t.ko - 3 * 3600_000) };
  const de = (mp4, g, k, bia, chu, duoi) => ({ loai: 'video-ngoai', video_url: url[mp4], giay: +g.toFixed(2), khung: [0, 1, 2].map((i) => url[`k${k}${i}.jpg`]), soat: [],
    thumb: { url: url[bia], chu: `${chu.d1} ${chu.vs} ${chu.d2} ?`, nguon: anh.trang }, tom_tat: `${H} ${a}-${b} ${A}, marble physics simulation, seed ${seed}${duoi}` });
  const chuDe = `${H} vs ${A}, ${giaiTen}, ${vnNgay(t.ko).split('-').reverse().join('/')}`;
  const nap = [
    { slug, chu_de: chuDe, mau: 'video-ngoai', nen_url: anh.nen, de: de(`tran-${seed}.mp4`, gN, 'n', 'bia-n.jpg', chuN, ''),
      dang: { title: tdN, description: moTa, link: null, loai: 'thuong', playlist_ten: 'Marble Football', goc: HOOK.goc, hook: hookN, ...han } },
    { slug: `${slug}-reel`, chu_de: `${chuDe} (reel dọc)`, mau: 'video-ngoai', nen_url: anh.nen, de: de(`tran-${seed}-reel.mp4`, gR, 'r', 'bia-r.jpg', chuR, ', vertical 1080x1920'),
      dang: { title: tdR, description: moTa.replace('\n\nMatch facts', ' Short: every goal of the simulated 90 minutes, then the final whistle.\n\nMatch facts'), link: null, loai: 'thuong', playlist_ten: 'Marble Football', goc: HOOK.goc, hook: hookR, ...han } },
  ];
  writeFileSync(join(dir, 'nap.json'), JSON.stringify(nap, null, 1));
  const T = `${TSX} scripts/may-dung.mts --may ${MAY}`;
  console.log(ssh(`${ENV}; ${T} --nap`, JSON.stringify(nap)).trim().split('\n').pop());
  // Xuất từng bản riêng rồi soát xuat_luc: chuỗi `--xuat A && --xuat B` cũ để reel eve-liv-2026-11-29-s6607 không xuất mà không ai biết (28/11/2026) → reel không bao giờ được chấm.
  for (const s_ of [slug, `${slug}-reel`]) { const r = ssh(`${ENV}; ${T} --xuat ${s_} 2>&1 | tail -3; true`); if (!r.includes(`✓ ${s_}`)) { console.log(`  ! xuất ${s_} lần 1: ${r.trim().slice(-200)} — thử lại`); ssh(`${ENV}; ${T} --xuat ${s_} >/dev/null 2>&1; true`); } }
  const chuaXuat = ssh(`${ENV}; psql "$DATABASE_URL" -tAc "select slug from xv_may_video where slug in ('${slug}','${slug}-reel') and xuat_luc is null"`).trim();
  if (chuaXuat) throw new Error(`may-dung --xuat không ghi xuat_luc cho: ${chuaXuat.replace(/\n/g, ', ')}`);
  chamDang();
  const kq = ssh(`${ENV}; psql "$DATABASE_URL" -tAc "select slug, cham->>'ket', cham->>'diem', coalesce(cham->>'chan_cung','') from xv_may_video where slug in ('${slug}','${slug}-reel') order by slug"`).trim();
  const ket = Object.fromEntries(kq.split('\n').map((l) => l.split('|')).map(([s_, k, d, c]) => [s_, { k, d, c }]));
  console.log(`  ${H} ${a}-${b} ${A} · đăng ${han.dang_tu} → ${han.dang_den} · chấm: ${kq.replace(/\n/g, ' ; ')}`);
  const xau = [slug, `${slug}-reel`].filter((x) => ket[x]?.k !== 'DUYET');
  if (xau.length) throw new Error(`Phòng Nội dung chưa duyệt ${xau.map((x) => `${x}=${ket[x]?.k ?? 'chưa chấm'} ${ket[x]?.c ?? ''}`).join(' · ')}`);
  for (const f of readdirSync(dir)) if (!/\.json$/.test(f)) rmSync(join(dir, f), { force: true });   // iMac đầy ổ: bản dựng đã nằm img.on.tc, giữ doi/nap.json
  console.log(`✓ ${MAY} dung-tran ${slug} → ${url[`tran-${seed}.mp4`]}`);
  return { slug, kq };
}

// ---------- chạy ----------
if (process.argv.includes('--tu-kiem')) {
  const { strict: t } = await import('node:assert');
  t.equal(diemTran('Arsenal', 'Manchester United', 'eng.1'), 100); t.equal(diemTran('Everton', 'Liverpool', 'eng.1'), 90); t.equal(diemTran('Arsenal', 'Manchester City', 'eng.1'), 70);
  t.equal(diemTran('Bayern Munich', 'Arsenal', 'uefa.champions'), 85); t.equal(diemTran('Brentford', 'Fulham', 'eng.1'), 0);
  t.equal(tranNgay('2026-11-29'), 1); t.equal(tranNgay('2026-12-12'), 2); t.equal(tranNgay('2026-12-26'), 3);
  const ko = Date.parse('2026-11-29T12:00:00Z'), luc = Date.parse('2026-11-28T07:00:00Z');   // bóng lăn 19:00 29/11 VN, giờ 14:00 28/11 VN
  t.deepEqual(ngayDangDuoc(ko, luc), ['2026-11-28', '2026-11-29'], 'tối 28 + sáng 29');
  t.deepEqual(ngayDangDuoc(ko, Date.parse('2026-11-29T04:00:00Z')), [], '11:00 ngày đá, trận 19:00 → hết khung');
  const ds = xepNgay([{ id: 'a', diem: 70, ko }, { id: 'b', diem: 90, ko }], new Map([['2026-11-28', 1]]), luc);
  t.equal(ds.find((x) => x.id === 'b').ngay, '2026-11-29'); t.equal(ds.find((x) => x.id === 'a').ngay, undefined, 'trần 1 bài/ngày → trận kém hot rớt');
  console.log('dung-tran: tự kiểm ok'); process.exit(0);
}

const KHOA = join(process.env.HOME, '.cache', 'dung-tran.khoa'); mkdirSync(dirname(KHOA), { recursive: true });
// Khoá ghi pid: lượt bị giết (timeout, Ctrl-C) không chạy được 'exit' nên để khoá lại — 28/11/2026 khoá mồ côi 14:14 làm vòng ghi "ok" cả ngày mà không dựng gì.
// Pid chết → lấy lại khoá. Khoá thật sự bận → thoát 75 (thử lại sau), KHÔNG thoát 0: dang-lien-tuc coi mã 0 là đã xong việc trong ngày.
const giuKhoa = () => { const fd = openSync(KHOA, 'wx'); writeSync(fd, String(process.pid)); closeSync(fd); };
const conSong = (pid) => { try { process.kill(pid, 0); return true; } catch (e) { return e.code === 'EPERM'; } };
if (!process.argv.includes('--xem')) try { giuKhoa(); } catch {
  const pid = Number(readFileSync(KHOA, 'utf8').trim()), tre = Date.now() - statSync(KHOA).mtimeMs;
  if (pid && conSong(pid) && tre < 120 * 60_000) { console.log(`· ${MAY} dung-tran: lượt dựng khác đang chạy (pid ${pid}) — thử lại lượt sau`); process.exit(75); }
  console.log(`· ${MAY} dung-tran: gỡ khoá mồ côi (${pid ? `pid ${pid} đã chết` : 'không có pid'}, ${Math.round(tre / 60_000)} phút)`); unlinkSync(KHOA); giuKhoa();
}
if (!process.argv.includes('--xem')) process.on('exit', () => { try { unlinkSync(KHOA); } catch { /* đã gỡ */ } });
const thieuCu = ['ffmpeg', 'ffprobe', 'magick', 'ssh', 'scp'].filter((c) => { try { execFileSync('which', [c], { stdio: 'ignore' }); return false; } catch { return true; } });
if (!existsSync('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome')) thieuCu.push('Google Chrome');
if (!existsSync(join(DIR, 'node_modules', 'matter-js'))) try { execFileSync('npm', ['ci', '--no-audit', '--no-fund'], { cwd: DIR, stdio: 'ignore', timeout: 10 * 60_000 }); } catch { thieuCu.push('node_modules (npm ci hỏng)'); }   // máy mới clone repo
if (thieuCu.length) { console.log(`✗ ${MAY} dung-tran: thiếu công cụ ${thieuCu.join(', ')}`); process.exit(1); }
if (arg('lam-bia')) { await lamBia(arg('lam-bia')); process.exit(0); }
const bay = Date.now(), homNay = vnNgay(bay), mai = congNgay(homNay, 1);
const so = laySo(), daCo = (t) => so.find((x) => x.slug.startsWith(slugGoc(t) + '-s'));
const dung = new Map(); for (const x of so) dung.set(x.ngay, (dung.get(x.ngay) ?? 0) + 1);
let lich = await layLich();
if (!lich.length) { console.log(`✗ ${MAY} dung-tran: ESPN không trả trận nào trong 14 ngày của 6 giải — API đổi dạng hoặc bị chặn`); process.exit(1); }
// bài đã nạp mà chấm dở (lượt trước đứt giữa chừng) → chấm lại, chưa DUYET thì kêu
const dangDo = ssh(`${ENV}; psql "$DATABASE_URL" -tAc "select v.slug||'|'||coalesce(v.cham->>'ket','') from xv_may_video v join xv_may m on m.id=v.may_id where m.ma='${MAY}' and not coalesce(v.luu_tru,false) and v.da_dang->'youtube' is null and coalesce(v.cham->>'ket','')<>'DUYET'"`).trim();
if (dangDo && !process.argv.includes('--xem')) {
  chamDang();
  console.log(`✗ ${MAY} dung-tran: bài chưa duyệt trong sổ: ${dangDo.replace(/\n/g, ' ; ')} (đã chấm lại)`);
}
if (arg('espn')) {
  const t = lich.find((x) => x.id === arg('espn')); if (!t) { console.error(`không thấy trận ESPN ${arg('espn')} trong 14 ngày tới`); process.exit(1); }
  if (daCo(t)) { console.log(`· ${slugGoc(t)} đã có trong sổ (${daCo(t).slug})`); process.exit(0); }
  const d = arg('ngay') ?? ngayDangDuoc(t.ko, bay + 30 * 60_000).reverse().find((x) => (dung.get(x) ?? 0) < tranNgay(x));
  if (!d) { console.error('trận này không còn ngày đăng nào trong trần — thêm --ngay YYYY-MM-DD để ép'); process.exit(1); }
  await dungTran(t, d); process.exit(0);
}
lich = lich.filter((t) => t.diem >= NGUONG);
for (const t of lich) { const c = daCo(t); if (c) t.ngay = c.ngay, t.daCo = c.slug; }
xepNgay(lich, dung, bay + 40 * 60_000);
for (const t of lich.sort((a, b) => a.ko - b.ko)) console.log(`  ${t.daCo ? 'có' : t.ngay ? '->' : '--'} ${String(t.diem).padStart(3)} [espn ${t.id}] ${t.nha.ten} vs ${t.khach.ten} (${GIAI[t.giai]}) · bóng lăn ${vnGio(t.ko)} ${vnNgay(t.ko)} VN · ${t.daCo ? `đã có ${t.daCo}` : t.ngay ? `đăng ${t.ngay}` : 'hết chỗ trong trần'}`);
if (process.argv.includes('--xem')) process.exit(0);
const toi = lich.filter((t) => !t.daCo && t.ngay && t.ngay <= mai).sort((a, b) => a.ngay.localeCompare(b.ngay) || b.diem - a.diem).slice(0, Number(arg('toi-da', 2)));
if (!toi.length) { console.log(`· ${MAY} dung-tran: không trận nào tới hạn dựng (ngày đăng ≤ mai)`); process.exit(0); }
let hong = 0;
for (const t of toi) try { await dungTran(t, t.ngay); } catch (e) { hong++; console.log(`✗ ${MAY} dung-tran: ${slugGoc(t)} ${String(e.message).split('\n')[0].slice(0, 280)}`); }
process.exit(hong ? 1 : 0);
