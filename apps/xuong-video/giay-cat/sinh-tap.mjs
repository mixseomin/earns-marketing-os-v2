#!/usr/bin/env node
// MÁY TỰ SOẠN TẬP Mabel & Tup (anh 07/12/2026 "sx luôn rồi lên lịch đăng dần"): chủ đề chưa dùng trong chu-de.json → mô hình rẻ qua cổng AI nhà viết lời
// đúng khuôn tap-du-lieu (loi.json) → máy kiểm khuôn → viết canh/tapN-<ma>.mjs + dòng playlist.json → doc-loi (giọng) → lam-tap --khong-dang (render, bìa, nạp, chấm).
// Đăng KHÔNG ở đây: tập nằm hàng đợi máy đăng momo-pip, dang-may tự rải theo trần kênh (3 bài/ngày, cách ≥ 3 giờ).
//   node sinh-tap.mjs [--chu-de <ma>] [--xem]          --xem: chỉ in kịch bản, không ghi gì, không tốn giọng
//   node sinh-tap.mjs [--chu-de <ma>] [--khong-lam]    ghi loi.json + canh + playlist, dừng trước giọng / render
//   node sinh-tap.mjs --lam-lai <tapN-ma> [--chu-bia "…"]  tập đã soạn mà hỏng giọng / bị trả SỬA LẠI: chạy lại giọng → render → bìa → nạp → chấm
// tra-repo-ok: dán keo nội bộ — gọi cổng AI nhà + tap-du-lieu / doc-loi / lam-tap có sẵn.
import { readFileSync, writeFileSync, mkdirSync, readdirSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join, dirname } from 'node:path';
import { homedir } from 'node:os';
import { fileURLToPath } from 'node:url';

const DIR = dirname(fileURLToPath(import.meta.url));
// Máy SX (sx-may.mjs, bản sao may-sx) gọi từ một clone không có tai/ (137M, gitignore) → chạy lại ở repo chính, chuyển nguyên đầu ra + mã thoát
const CHINH = `${homedir()}/Me/GitHub/earns-marketing-os-v2/apps/xuong-video/giay-cat`;
if (!existsSync(join(DIR, 'tai')) && existsSync(join(CHINH, 'tai'))) {
  try { execFileSync('node', [join(CHINH, 'sinh-tap.mjs'), ...process.argv.slice(2)], { cwd: CHINH, stdio: 'inherit' }); process.exit(0); } catch (e) { process.exit(e.status ?? 1); }
}
const arg = (k) => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? process.argv[i + 1] : null; }, co = (k) => process.argv.includes(`--${k}`);
const doc = (p) => JSON.parse(readFileSync(join(DIR, p), 'utf8'));
const KHO = doc('do-vat/kho.json'), CD = doc('chu-de.json').ds, PL = doc('playlist.json');
const NEN = { 'phong-khach': 'mabel/7/nen-phong-khach.jpg', bep: 'mabel/6/nen-bep.jpg', 'phong-tam': 'mabel/3/nen-phong-tam.jpg', 'phong-ngu': 'mabel/7/nen-phong-ngu.jpg' };
// kho đã đủ tập DUYỆT chưa đăng → ⏸ (sx-may dừng gọi tiếp). Trần 3 như YNT.
const TRAN_SAN = 3;
const NV = ['mama', 'papa', 'mabel', 'tup'], KIEU = ['hoi', 'dua', 'tuChoi', 'vui', 'buon', 'ngac', 'chi', 'xinLoi'];

if (arg('lam-lai')) { const m = arg('lam-lai'), a = `mabel/${m.match(/^tap\d+/)[0]}`, d = doc(`tai/${a}/dang.json`);
  if (arg('chu-bia')) { d.chu_bia = arg('chu-bia'); writeFileSync(join(DIR, 'tai', a, 'dang.json'), JSON.stringify(d, null, 1)); }
  await lamTiep(m, a, d); process.exit(0); }

// ── kho làm sẵn: đếm tập DUYỆT chưa đăng của momo-pip (box3) — lỗi đo thì cứ soạn tiếp ──
if (!co('xem') && !co('chu-de')) { try {
  const n = +execFileSync('ssh', ['-o', 'ConnectTimeout=8', 'root@167.233.241.16', `cd /opt/earns-marketing-os-v2 && set -a && . ./.env.production && set +a && psql "$DATABASE_URL" -tAc "SELECT count(*) FROM xv_may_video v JOIN xv_may m ON m.id=v.may_id WHERE m.ma='momo-pip' AND v.cham->>'ket'='DUYET' AND NOT coalesce(v.luu_tru,false) AND coalesce(v.da_dang,'{}'::jsonb)='{}'::jsonb"`], { encoding: 'utf8' }).trim();
  if (n >= TRAN_SAN) { console.log(`⏸ đã có ${n} tập DUYỆT chưa đăng (trần ${TRAN_SAN}) — chờ máy đăng rải bớt`); process.exit(0); }
} catch { /* không đo được → soạn tiếp */ } }

// ── chọn chủ đề + số tập ──
const daDung = new Set(Object.keys(PL.tap).map((s) => s.replace(/^tap\d+-/, '')));
const cd = arg('chu-de') ? CD.find((c) => c.ma === arg('chu-de')) : CD.find((c) => !daDung.has(c.ma));
if (!cd) { console.error(arg('chu-de') ? `✗ không có chủ đề ${arg('chu-de')} trong chu-de.json` : '✗ hết chủ đề chưa dùng — thêm vào chu-de.json'); process.exit(2); }
const so = Math.max(0, ...Object.keys(PL.tap).map((s) => +(s.match(/^tap(\d+)/) ?? [0, 0])[1]), ...readdirSync(join(DIR, 'canh')).map((f) => +(f.match(/^tap(\d+)-/) ?? [0, 0])[1])) + 1;
const ma = `tap${so}-${cd.ma}`, am = `mabel/tap${so}`;

// tập trước: đổi dàn vai / thứ tự đứng cho khác (docs/kenh-tieng-anh-be.md › đa dạng)
const truoc = (() => { const s = Object.keys(PL.tap).sort((a, b) => +b.match(/\d+/)[0] - +a.match(/\d+/)[0])[0]; try { return doc(`tai/mabel/${s.match(/^tap\d+/)[0]}/loi.json`); } catch { return []; } })();
const vaiTruoc = [...new Set(truoc.map((l) => l.nv))];

// ── gọi cổng AI nhà ──
const docKhoa = (t) => { try { return readFileSync(t, 'utf8').match(/^CONG_AI_KEY=(.*)$/m)?.[1]?.replace(/["']/g, '').trim() || null; } catch { return null; } };
const KHOA = process.env.CONG_AI_KEY || docKhoa('/root/.secrets/spy.env') || docKhoa(`${homedir()}/.secrets/cong-ai.env`);
const URL_CONG = process.env.CONG_AI_URL || (existsSync('/root/.secrets/spy.env') ? 'http://127.0.0.1:3850/api/ai' : 'https://spy.on.tc/api/ai');
const mau = (t) => JSON.stringify(doc(`tai/mabel/${t}/loi.json`).filter((l) => !l.on && !l.ket).map(({ giong, url, so: _s, ...r }) => r));
const SCHEMA = { type: 'object', required: ['vai', 'cau', 'on', 'tieu_de', 'mo_ta', 'chu_bia'], properties: {
  vai: { type: 'array', items: { enum: NV } },
  cau: { type: 'array', items: { type: 'object', required: ['nv', 'loi'], properties: { nv: { enum: NV }, loi: { type: 'string' }, kieu: { enum: KIEU }, dua: { type: 'object', properties: { do: { type: 'string' }, den: { enum: NV } } } } } },
  on: { type: 'array', items: { type: 'object', required: ['nv', 'loi'], properties: { nv: { enum: NV }, loi: { type: 'string' } } } },
  tieu_de: { type: 'string' }, mo_ta: { type: 'string' }, chu_bia: { type: 'string' } } };
const deBai = `Write one episode of "Mabel & Tup", a paper-cutout cartoon that teaches simple everyday English to toddlers (2-4 years old).
Family: mama, papa, mabel (big sister, 5), tup (little brother, 3). Situation: ${cd.y}.
Target phrases the child should learn: ${cd.cau.map((c) => `"${c}"`).join(', ')}.
Props available for handing over (use only these names): ${cd.dao.join(', ')}.
Last episode's cast was ${vaiTruoc.join(', ') || 'none'} — pick a DIFFERENT mix: tup and mabel always, plus one or both parents.

Rules:
- "cau": 10 to 13 spoken lines. Each line 2-7 words, very simple, natural, present tense. Use the target phrases word for word at least once each.
- A clear mini story: a small problem in the first 3 lines, a turn in the middle, a happy ending.
- Every line's "nv" must be in "vai". Every cast member speaks at least twice.
- "kieu" (optional): hoi = question, dua = handing a prop over (then also set "dua": {"do": <prop>, "den": <cast member receiving>}), tuChoi = saying no, vui = happy/laughing, buon = sad, ngac = surprised, chi = instructing/pointing, xinLoi = apologizing.
- 1 to 3 "dua" lines, each with a prop from the list; the giver says the line (e.g. "Here you are, Tup.").
- "on": exactly 4 short review lines (2-5 words) repeating the target phrases, spread over different speakers.
- Do NOT write the goodbye line; it is added automatically.
- Stay on THIS situation. Do not invent a different problem (no lost items, no extra plot) unless the situation says so.
- "tieu_de": YouTube title, 40-80 characters, curiosity + names, e.g. "No Park Today? Tup's Rainy Day Puddle Jump". It names the same central problem as the situation. Must not start with the cover text.
- "mo_ta": 2-3 sentences: what happens, which phrases toddlers practice, "then repeat after me at the end."
- "chu_bia": cover text, 2-3 words ONLY, ends with "!" or "?", e.g. "Wash Your Hands!". It is one of the target phrases (or its core), about the same moment the title describes.

Two finished episodes for style (lines only):
${mau('tap9')}
${mau('tap10')}`;

async function viet(boTuyen = []) {
  const r = await fetch(URL_CONG, { method: 'POST', headers: { authorization: `Bearer ${KHOA}`, 'content-type': 'application/json' },
    body: JSON.stringify({ viec: 'giay-cat:sinh-tap', ma, model: 'claude-sonnet-5-5', max_tokens: 2000, chi_re: true, schema: SCHEMA, bo_tuyen: boTuyen, noi_dung: [{ type: 'text', text: deBai }] }) });
  const j = await r.json(); if (j.loi || !j.kq) throw new Error(`cổng AI: ${j.loi ?? r.status}`);
  return j;
}

// ── kiểm khuôn: sai thì đi tuyến khác một lần ──
function kiem(k) {
  for (const c of k.cau) if (c.dua && !c.dua.do) delete c.dua;   // mô hình hay để dua rỗng {den} ở câu thường
  const loi = [], vai = new Set(k.vai);
  if (!vai.has('tup') || !vai.has('mabel') || vai.size < 3) loi.push(`vai ${k.vai} (cần tup + mabel + ít nhất 1 bố/mẹ)`);
  if (k.cau.length < 10 || k.cau.length > 13) loi.push(`${k.cau.length} câu (cần 10-13)`);
  if (k.on.length !== 4) loi.push(`${k.on.length} câu ôn (cần 4)`);
  for (const c of [...k.cau, ...k.on]) {
    if (!vai.has(c.nv)) loi.push(`"${c.loi}" của ${c.nv} ngoài vai`);
    const tu = c.loi.trim().split(/\s+/).length; if (tu > 8) loi.push(`"${c.loi}" dài ${tu} chữ`);
  }
  for (const n of vai) if (k.cau.filter((c) => c.nv === n).length < 2) loi.push(`${n} nói < 2 câu`);
  for (const c of k.cau) {
    if (c.kieu === 'dua' && !c.dua) loi.push(`"${c.loi}" kieu dua thiếu dua`);
    if (c.dua && (!KHO[c.dua.do] || !cd.dao.includes(c.dua.do))) loi.push(`đồ ${c.dua.do} không có`);
    if (c.dua && (!vai.has(c.dua.den) || c.dua.den === c.nv)) loi.push(`"${c.loi}" đưa cho ${c.dua.den}`);
  }
  if (!k.cau.some((c) => c.dua)) loi.push('không có câu đưa đồ');
  if (k.tieu_de.length > 100 || k.tieu_de.toLowerCase().startsWith(k.chu_bia.toLowerCase().replace(/[!?]$/, ''))) loi.push(`tiêu đề "${k.tieu_de}"`);
  // bìa còn thêm dòng "Episode N" → Phòng Nội dung đếm > 5 từ chữ to là trả (tap14 07/12/2026): chữ bìa tối đa 3 từ
  if (k.chu_bia.trim().split(/\s+/).length > 3) loi.push(`chữ bìa "${k.chu_bia}" quá 3 từ`);
  return loi;
}

let r = await viet(), sai = kiem(r.kq), chi = r.chi_usd ?? 0;
if (sai.length) { console.log(`· tuyến ${r.model} sai khuôn: ${sai.join('; ')} — viết lại tuyến khác`); r = await viet([r.model]); sai = kiem(r.kq); chi += r.chi_usd ?? 0; }
if (sai.length) { console.error(`✗ ${ma}: kịch bản sai khuôn sau 2 lượt — ${sai.join('; ')}`); process.exit(1); }
const k = r.kq;
for (const c of k.cau) { if (c.dua) c.kieu = 'dua'; else delete c.dua; if (!c.kieu) delete c.kieu; }
const loi = [...k.cau, ...k.on.map((c) => ({ nv: c.nv, loi: c.loi, on: true })), { nv: 'tup', loi: 'Yay! Bye-bye, see you!', ket: true }].map((c, i) => ({ so: i + 1, ...c }));
console.log(`▶ ${ma} · ${cd.y}\n  vai ${k.vai.join(', ')} · tuyến ${r.model} · $${chi.toFixed(4)}\n  "${k.tieu_de}" · bìa "${k.chu_bia}"\n${loi.map((l) => `  ${String(l.so).padStart(2)} ${l.nv.padEnd(5)} ${l.loi}${l.kieu ? ` [${l.kieu}${l.dua ? ` ${l.dua.do}→${l.dua.den}` : ''}]` : ''}${l.on ? ' [ôn]' : ''}`).join('\n')}`);
if (co('xem')) process.exit(0);

// ── ghi loi.json + canh + playlist ──
mkdirSync(join(DIR, 'tai', am), { recursive: true });
writeFileSync(join(DIR, 'tai', am, 'loi.json'), JSON.stringify(loi, null, 1));
// đứng: rải đều, đảo thứ tự so với tập trước để bố cục khác; đồ không trao tay đặt trên sàn giữa hai người
const vai = [...k.vai].sort((a, b) => (vaiTruoc.indexOf(a) - vaiTruoc.indexOf(b)) * (so % 2 ? -1 : 1));
const X = { 3: [300, 640, 980], 4: [230, 500, 760, 1050] }[vai.length];
const tinh = cd.dao.filter((d) => !loi.some((l) => l.dua?.do === d)).slice(0, 2).map((d, i) => `{ ten: '${d}', o: [${Math.round((X[i] + X[i + 1]) / 2)}, 690], co: 0.85 }`);
const ten = k.chu_bia.replace(/'/g, "\\'");
writeFileSync(join(DIR, 'canh', `${ma}.mjs`), `// TẬP ${so} — "${k.chu_bia}" (Mabel & Tup). MÁY SOẠN (sinh-tap.mjs, chủ đề ${cd.ma}): lời + nhãn ở tai/${am}/loi.json; mốc / tư thế / cảm xúc / tiếng động / đồ bay do ../tap-du-lieu.mjs tự tính.
// Chạy: node canh/${ma}.mjs [--moc=…]   · trọn tập: node lam-tap.mjs ${ma}
import { dungTuDuLieu } from '../tap-du-lieu.mjs';
const mama={ y: 690, cao: 520, mieng: 0.68, mat: 0.76, hat: 1 }, papa={ y: 696, cao: 540, mieng: 0.69, mat: 0.87, hat: 2 }, tup={ y: 712, cao: 300, mieng: 0.73, mat: 0.8, hat: 3 }, mabel={ y: 702, cao: 380, mieng: 0.67, mat: 0.75, hat: 4 };
await dungTuDuLieu({ ma: '${ma}', ten: '${ten}', nen: '${NEN[cd.nen]}', am: '${am}',
  CHO: { ${vai.map((n, i) => `${n}: { ...${n}, x: ${X[i]} }`).join(', ')} },
  dao: [${tinh.join(', ')}] });
`);
PL.tap[ma] = cd.pl; writeFileSync(join(DIR, 'playlist.json'), JSON.stringify(PL, null, 2) + '\n');
writeFileSync(join(DIR, 'tai', am, 'dang.json'), JSON.stringify({ tieu_de: k.tieu_de, mo_ta: k.mo_ta, chu_bia: k.chu_bia, chu_de: cd.ma, tuyen: r.model, chi_usd: chi }, null, 1));
console.log(`✓ ghi tai/${am}/loi.json · canh/${ma}.mjs · playlist "${cd.pl}"`);
if (co('khong-lam')) process.exit(0);

await lamTiep(ma, am, k);
// giao kèo Máy SX (sx-may docTap): ✓ tập mới + ~₫ — chữ AI theo $ cổng (×26.000₫) + giọng ~156₫ / 1.000 ký tự
console.log(`✓ tập mới ${ma} · ~${Math.round(chi * 26000 + loi.reduce((t, l) => t + l.loi.length, 0) * 0.156)}₫`);

// ── giọng → render + bìa + nạp + chấm (không đăng: máy đăng tự rải). Mỗi khâu hỏng được thử lại MỘT lần theo cách khác, hỏng lần 2 → bỏ tập (exit 1). ──
async function lamTiep(ma, am, k) {
  const chay = (a) => execFileSync('node', a, { cwd: DIR, stdio: ['ignore', 'inherit', 'pipe'] });
  const tepLoi = join(DIR, 'tai', am, 'loi.json');
  // giọng: máy kiểm nội dung bên sinh tiếng chặn cố định vài câu (tap12 "Ouch, gently please, Papa.") → bỏ tên gọi cuối câu + tiếng kêu đau đầu câu rồi thử lại
  // giọng đã đủ (mọi câu có url) → không đọc lại: --lam-lai chỉ để dựng lại bìa thì không tốn tiền giọng
  const duGiong = JSON.parse(readFileSync(tepLoi, 'utf8')).every((l) => l.url);
  for (let lan = 1; !duGiong; lan++) {
    try { chay(['doc-loi.mjs', `tai/${am}`]); break; } catch (e) {
      const tin = String(e.stderr ?? e.message); process.stderr.write(tin);
      const so = (tin.match(/Error: Sinh tiếng lỗi: (.*)/)?.[1] ?? '').split(' · ').map((x) => +x.slice(0, 2)).filter(Boolean);
      const L = JSON.parse(readFileSync(tepLoi, 'utf8'));
      const doi = L.filter((l) => so.includes(l.so)).map((l) => { const cu = l.loi;
        l.loi = l.loi.replace(/,\s*(Mama|Papa|Mabel|Tup)\s*([.!?]*)$/i, '$2').replace(/^(Ouch|Ow)[,!]\s*/i, '').trim() || cu;
        l.loi = l.loi[0].toUpperCase() + l.loi.slice(1); return [l.so, cu, l.loi]; });
      // LỖI TẠM của cổng giọng (không nêu câu nào bị chặn — mạng / cổng bận): thử lại tối đa 3 lần cách 20 giây; doc-loi đọc lại cả tập (~vài trăm ₫, dưới ngưỡng tự chạy).
      // Trước 19/12/2026 lỗi tạm cũng bỏ cả tập ngay lần đầu (momo-pip tap22-ve-tranh, tab Kênh báo 'lỗi sx sinh_imac').
      if (!so.length && lan < 3) { console.log(`· giọng hỏng tạm (lần ${lan}, không câu nào bị chặn) — chờ 20 giây thử lại`); await new Promise((ok) => setTimeout(ok, 20_000)); continue; }
      if (lan >= 2 || !so.length || doi.every(([, a, b]) => a === b)) { console.error(`✗ ${ma}: giọng hỏng ${lan} lần (${so.join(', ') || 'không rõ câu'}) — bỏ tập`); process.exit(1); }
      writeFileSync(tepLoi, JSON.stringify(L, null, 1));
      console.log(`· giọng bị chặn ${doi.map(([n, a, b]) => `${n} "${a}" → "${b}"`).join(' · ')} — thử lại`);
    }
  }
  const lam = (them = []) => { try { chay(['lam-tap.mjs', ma, '--tieu-de', k.tieu_de, '--mo-ta', k.mo_ta, '--chu-bia', k.chu_bia, '--khong-dang', ...them]); return true; } catch (e) { process.stderr.write(String(e.stderr ?? e.message).split('\n').filter((l) => !/^\s+at /.test(l)).slice(-8).join('\n') + '\n'); return false; } };  // lỗi phải kêu, không nuốt
  // bìa bị trả SỬA LẠI → lần 2 lấy khung cảnh rộng nhất (máy s≈1) đứng lâu nhất, khác khoảnh khắc gợi ý
  if (!lam()) {
    const KM = JSON.parse(readFileSync(join(DIR, 'ra', `${ma}-khung-may.json`), 'utf8')), goi = +readFileSync(join(DIR, 'ra', `${ma}-bia-goi-y.txt`), 'utf8');
    const ung = KM.map((q, i) => ({ ...q, dai: (KM[i + 1]?.t ?? q.t + 3) - q.t })).filter((q) => q.s <= 1.1 && q.t > 2 && q.dai > 1.5 && Math.abs(q.t - goi) > 2).sort((a, b) => b.dai - a.dai);
    if (!ung.length || !lam(['--bia-giay', String(+(ung[0].t + Math.min(1.5, ung[0].dai / 2)).toFixed(2))])) { console.error(`✗ ${ma}: chưa DUYỆT sau 2 lượt — bỏ tập`); process.exit(1); }
  }
  console.log(`✓ ${ma} đã nạp + DUYỆT — chờ máy đăng momo-pip rải lịch`);
}
