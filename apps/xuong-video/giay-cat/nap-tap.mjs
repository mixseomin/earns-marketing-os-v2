#!/usr/bin/env node
// NẠP TẬP GIẤY CẮT VÀO MÁY ĐĂNG (kênh Mabel & Tup, máy momo-pip) — chỉ NẠP, không đăng. Cùng đường với lich-su/nap-tap.mjs:
// đẩy MP4 + khung + bìa lên R2 (day-demo.mts nhánh tap) → may-dung.mts --nap (mẫu video-ngoai) → --xuat. Phòng Nội dung chấm, máy đăng chung (dang-may.mjs) tự đăng.
//   node nap-tap.mjs --video ra/tap1-danh-rang.mp4 --slug tap1-danh-rang --tieu-de "…" --mo-ta "…" [--bia <giây> | --bia-anh <bia.jpg> (bia-tap.mjs)] [--phim <mã phim Studio>] [--playlist "<tên>" (mặc định playlist.json)] [--may momo-pip]
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync, copyFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const BOX = 'root@167.233.241.16', GOC_BOX = '/opt/earns-marketing-os-v2/apps/xuong-video';
const arg = (k) => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? process.argv[i + 1] : null; };
const video = arg('video'), slug = arg('slug'), tieuDe = arg('tieu-de'), moTa = arg('mo-ta') ?? '', may = arg('may') ?? 'momo-pip';
// CHỈ THAY BÌA tập đã nạp/đã đăng (07/12/2026 bìa mảng màu đặc tap4/tap9): --slug s --chi-bia <bia.jpg> → R2 + de.thumb.url + anh; video giữ nguyên.
// Rồi đặt lên YouTube: cd ~/puzzle-books && node scripts/dang-may.mjs --dat-thumb --may momo-pip --slug s
if (arg('chi-bia')) {
  const b = readFileSync(resolve(arg('chi-bia'))), t = `${slug}-bia-${createHash("md5").update(b).digest("hex").slice(0, 10)}`, bt = `/var/tmp/nap-bia-${slug}`;
  execFileSync('ssh', [BOX, `rm -rf ${bt} && mkdir -p ${bt}/f`]); execFileSync('ssh', [BOX, `cat > ${bt}/f/${t}.jpg`], { input: b });
  const u = JSON.parse(execFileSync('ssh', [BOX, `cd ${GOC_BOX} && set -a && . ../../.env.production && set +a && NODE_OPTIONS=--conditions=react-server timeout 120s ../../node_modules/.bin/tsx scripts/lich-su/day-demo.mts ${may} ${bt}/f tap`], { encoding: 'utf8' }).trim().split('\n').pop())[t];
  if (!u) { console.error('✗ không đẩy được bìa lên R2'); process.exit(1); }
  const q = `UPDATE xv_may_video v SET de = jsonb_set(v.de, '{thumb,url}', to_jsonb('${u}'::text)), anh = jsonb_build_array('${u}'), updated_at = now() FROM xv_may m WHERE v.may_id = m.id AND m.ma = '${may}' AND v.slug = '${slug.replace(/'/g, '')}' RETURNING v.id`;
  const id = execFileSync('ssh', [BOX, `cd /opt/earns-marketing-os-v2 && set -a && . ./.env.production && set +a && psql "$DATABASE_URL" -tAc "${q}"; rm -rf ${bt}`], { encoding: 'utf8' }).trim().split('\n')[0];
  if (!id) { console.error(`✗ không thấy tập ${slug} của máy ${may}`); process.exit(1); }
  console.log(`✓ ${slug} (#${id}) bìa → ${u}`); process.exit(0);
}
if (!video || !slug || !tieuDe) { console.error('dùng: --video <mp4> --slug <slug> --tieu-de "…" [--mo-ta "…"] [--bia giây]'); process.exit(2); }
if (tieuDe.length > 100) { console.error(`✗ tiêu đề ${tieuDe.length} ký tự > 100 (YouTube cắt)`); process.exit(2); }

const dau = (b) => createHash('md5').update(b).digest('hex').slice(0, 10), bMp4 = readFileSync(resolve(video)), TAM = mkdtempSync(join(tmpdir(), 'nap-gc-')), ten = `${slug}-${dau(bMp4)}`;
copyFileSync(resolve(video), join(TAM, `${ten}.mp4`));
const giay = Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', resolve(video)], { encoding: 'utf8' }));
// ảnh cắt mang dấu của chính ảnh (CDN giữ bản cũ khi tên trùng)
const anh = (g, dat, rong) => { const t = join(TAM, `tam-${dat}.jpg`);
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-ss', String(g), '-i', resolve(video), '-frames:v', '1', '-vf', `scale=${rong}:-2`, '-q:v', '3', t]);
  const moi = `${slug}-${dat}-${dau(readFileSync(t))}`; renameSync(t, join(TAM, `${moi}.jpg`)); return moi; };
// né khoảng chữ đang hiện/tắt dần (khuôn tập ghi ra/<ma>-chuyen.json): khung soát rơi vào chữ mờ = Phòng Nội dung trả "chữ khó đọc"
const tepChuyen = resolve(video).replace(/\.mp4$/, '-chuyen.json'), CHUYEN = existsSync(tepChuyen) ? JSON.parse(readFileSync(tepChuyen, 'utf8')) : [];
const ne = (g) => { for (let k = 0; k < 5; k++) { const c = CHUYEN.find(([u, v]) => g >= u && g <= v); if (!c) break; g = c[1] + 0.05; } return +Math.min(g, giay - 0.1).toFixed(2); };
const deu = (n) => Array.from({ length: n }, (_, i) => ne(giay * (i + 0.5) / n));
const tenK = deu(3).map((g, i) => anh(g, `k${i}`, 540)), tenS = deu(8).map((g, i) => anh(g, `s${i}`, 540)), tenB = arg('bia-anh') ? (() => { const b = readFileSync(resolve(arg('bia-anh'))), t = `${slug}-bia-${dau(b)}`; writeFileSync(join(TAM, `${t}.jpg`), b); return t; })() : anh(Number(arg('bia') ?? giay / 2), 'bia', 1280);
// cảnh phim hoạt hình nhà dựng (không phải ảnh kho): nen_url bỏ trống + dang.phim = mã phim Studio → Phòng Nội dung nhận là cảnh phim thật (cham-dang canhPhim)
const phim = Number(arg('phim')) || null;
// PLAYLIST (playlist.json): mỗi tập một playlist theo tình huống; --playlist đè. Thiếu thì dừng: tập không playlist là lỗi, không phải mặc định.
const PL = JSON.parse(readFileSync(new URL('./playlist.json', import.meta.url), 'utf8')), plTen = arg('playlist') ?? PL.tap[slug] ?? null;
if (!plTen || !PL.ds.includes(plTen)) { console.error(`✗ ${slug}: chưa có playlist hợp lệ (playlist.json › tap, hoặc --playlist một tên trong: ${PL.ds.join(' | ')})`); process.exit(2); }

const bt = `/var/tmp/nap-gc-${slug}`, tsx = (lenh) => execFileSync('ssh', [BOX, `cd ${GOC_BOX} && set -a && . ../../.env.production && set +a && NODE_OPTIONS=--conditions=react-server timeout 300s ../../node_modules/.bin/tsx ${lenh}`], { encoding: 'utf8', maxBuffer: 16 << 20 });
try {
  execFileSync('ssh', [BOX, `rm -rf ${bt} && mkdir -p ${bt}/f`]); execFileSync('sh', ['-c', `scp -q ${TAM}/*.mp4 ${TAM}/*.jpg ${BOX}:${bt}/f/`]);
  const u = JSON.parse(tsx(`scripts/lich-su/day-demo.mts ${may} ${bt}/f tap`).trim().split('\n').pop());
  const nap = [{ slug, chu_de: tieuDe, mau: 'video-ngoai', nen_url: phim ? null : u[tenB],
    de: { loai: 'video-ngoai', video_url: u[ten], giay: Math.round(giay * 100) / 100, khung: tenK.map((x) => u[x]), soat: tenS.map((x) => u[x]), tom_tat: tieuDe, thumb: { url: u[tenB], chu: arg('chu-bia'), nguon: null } },
    dang: { title: tieuDe, description: moTa, link: null, loai: 'thuong', goc: null, hook: null, playlist: plTen, playlist_ten: [plTen, PL.chung].filter(Boolean).join(' | '), mau: null, y_tuong: slug, ...(phim ? { phim } : {}) } }];
  writeFileSync(join(TAM, 'nap.json'), JSON.stringify(nap)); execFileSync('scp', ['-q', join(TAM, 'nap.json'), `${BOX}:${bt}/nap.json`]);
  console.log(tsx(`scripts/may-dung.mts --may ${may} --nap < ${bt}/nap.json`).trim().split('\n').pop());
  console.log(tsx(`scripts/may-dung.mts --may ${may} --xuat ${slug}`).trim().split('\n').pop());
  console.log(`✓ nạp ${slug} · "${tieuDe}" · ${(bMp4.length / 1e6).toFixed(1)} MB · bìa ${u[tenB]}`);
} finally { try { execFileSync('ssh', [BOX, `rm -rf ${bt}`]); } catch { /* đã xong */ } rmSync(TAM, { recursive: true, force: true }); }
