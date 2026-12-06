// HỆ NHIỀU AGENT cho XR-30 — mô theo hệ MEP 6 agent (anh 06/12/2026 "build hệ agents như vậy"):
//   video: 5 agent dựng song song theo HỆ (HVAC, nước, PCCC, điện…) + 1 bộ kiểm va chạm XÁC ĐỊNH → đếm lỗi → vòng lặp tới 0 lỗi.
//   ở đây: 4 agent sửa song song theo BỘ PHẬN (cabin, mũi, thân, bệ phóng), mỗi con repo riêng + sổ tay riêng (kế thừa qua các vòng)
//          + THƯỚC KHOÁ: script đếm lỗi do máy chấm viết MỘT lần (pha 0), bộ điều phối tự kiểm rồi khoá — các vòng sau chạy thước $0, không gọi AI.
// Bộ này chỉ PHÂN VIỆC + KIỂM: đồng bộ repo, dựng Blender, chạy thước khoá, nhận/bỏ thay đổi từng nhóm, ghi sổ. Không tự sửa xe, không tự viết thước.
// Dừng khi: 0 lỗi · hoặc 2 vòng liền không nhóm nào giảm lỗi · hoặc tiền cổng cộng dồn chạm --tran-vnd (mặc định 5.000₫ — luật chi của anh).
// Chạy (iMac): ~/bin/han-chay 240 --im 40 -- 'node b2/vong/nhieu-agent.mjs [--vong-toi-da 6] [--tran-vnd 5000] [--may-sua sonnet] [--may-cham opus]'
// tra-repo-ok: bộ điều phối nội bộ, cùng cách chạy agent của hai-agent.mjs (claude -p + cổng donk).
import { spawn, spawnSync, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
// NGỪNG (06/12/2026): bộ này tự spawn claude ngoài cổng cty. Dùng theo-ban-ve.mjs (đi qua agent-chung.mjs → cổng cty /Users/htuan/Me/GitHub/cty/may/cong-agent.mjs).
throw new Error('NGỪNG: bộ điều phối này không qua cổng cty — dùng theo-ban-ve.mjs');

const T = path.dirname(fileURLToPath(import.meta.url));
const KY = '/Users/htuan/may-ky-su', CHAM = `${KY}/xr30-cham`, GOC = `${KY}/xr30-sua`, KHOA_DIR = `${KY}/xr30-thuoc-khoa`;
const BLENDER = '/Applications/Blender.app/Contents/MacOS/Blender', PY = `${KY}/.venv/bin/python3`;
const BOX = 'root@167.233.241.16';
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const VONG_MAX = Number(arg('--vong-toi-da', 6)), TRAN_VND = Number(arg('--tran-vnd', 5000)), VND_USD = 26000;
const MAY_SUA = arg('--may-sua', 'sonnet'), MAY_CHAM = arg('--may-cham', 'opus');
// Nhóm = bộ phận: mỗi agent chỉ được đổi đúng tham số của nhóm mình (bộ điều phối lọc khi gộp). Bánh KHOÁ.
const NHOM = {
  cabin: { vung: ['cabin'], ts: ['CABIN_X0', 'CABIN_X1', 'NOC0', 'NOC_DOC', 'DAI0', 'DAI_DOC', 'NOC_SAU'] },
  mui: { vung: ['mui'], ts: ['MUI_Z0', 'MUI_Z1', 'DEN_CAO', 'DEN_GIA_CAO', 'Z0'] },
  than: { vung: ['than'], ts: ['Z0S', 'Z1S', 'X_SAU', 'X_DUOI'] },
  be_phong: { vung: ['be_phong'], ts: ['BP_X0', 'BP_X1', 'BP_Z', 'BP_R', 'BP_Y'] },
};
const repoNhom = (n) => `${KY}/xr30-sua-${n.replace('_', '-')}`;
const ssh = (lenh) => execFileSync('ssh', ['-o', 'BatchMode=yes', '-o', 'ConnectTimeout=15', BOX, lenh], { encoding: 'utf8', maxBuffer: 64 << 20, timeout: 60000 });
const KHOA = ssh(`grep -h '^CONG_AI_KEY=' /root/.secrets/spy.env | cut -d= -f2- | tr -d "\\"'"`).trim();
if (!KHOA) throw new Error('không đọc được CONG_AI_KEY trên box3');
const tg = () => new Date(Date.now() + 7 * 3600e3).toISOString().slice(11, 19);
const log = (...a) => console.log(tg(), ...a);
const git = (repo, ...a) => execFileSync('git', ['-C', repo, ...a], { encoding: 'utf8' }).trim();
const docJ = (f, d = null) => (fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : d);
const ghiJ = (f, j) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, JSON.stringify(j, null, 1)); };
const SO = { bat_dau: new Date().toISOString(), may_sua: MAY_SUA, may_cham: MAY_CHAM, tran_vnd: TRAN_VND, pha0: null, vong: [], phien: [] };
const SO_F = path.join(T, `nhieu-agent-${new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 16).replace(/[-:T]/g, '')}.json`);
const luuSo = () => ghiJ(SO_F, SO);
const tienDaTieu = () => SO.phien.reduce((s, p) => s + (p.cong?.usd ?? 0), 0);

/* ---------- dựng + đo ---------- */
const P0 = (() => JSON.parse(execFileSync(PY, ['-I', '-c', `import importlib.util,json;s=importlib.util.spec_from_file_location('k','${GOC}/khoi.py');m=importlib.util.module_from_spec(s);s.loader.exec_module(m);print(json.dumps({k:list(v[:3]) for k,v in m.P0.items()}))`], { encoding: 'utf8' }).trim().split('\n').pop()))();
const kep = (k, v) => Math.max(P0[k][1], Math.min(P0[k][2], v));
const giaTri = (ts, k) => (k in ts ? kep(k, ts[k]) : P0[k][0]);
/** Dựng bộ tham số ts trong thư mục tạm → đường dẫn ảnh bóng phối cảnh */
function dung(ts, ten) {
  const d = `/tmp/xr30-dung-${ten}`; fs.mkdirSync(d, { recursive: true });
  for (const f of ['dung.py', 'khoi.py', 'camera-pc.json']) fs.copyFileSync(path.join(GOC, f), path.join(d, f));
  fs.writeFileSync(path.join(d, 'tham-so.json'), JSON.stringify(ts));
  const r = spawnSync(BLENDER, ['-b', '-P', path.join(d, 'dung.py')], { cwd: d, encoding: 'utf8', timeout: 300000 });
  const bong = path.join(d, 'bong-phoi-canh.png'), xem = path.join(d, 'xem-phoi-canh.png');
  if (r.status !== 0 || !fs.existsSync(bong)) throw new Error(`dựng hỏng (${ten}): ${String(r.stderr || r.stdout).slice(-600)}`);
  return { bong, xem };
}
/** Chạy thước (bản khoá hoặc bản đang thử) trên một ảnh bóng → {so_loi, vung, loi} */
function do_(thuoc, bong) {
  const ra = `/tmp/xr30-do-${crypto.randomBytes(3).toString('hex')}.json`;
  const r = spawnSync(PY, ['-I', thuoc, bong, '--ra', ra], { cwd: path.dirname(path.dirname(thuoc)), encoding: 'utf8', timeout: 120000 });
  if (r.status !== 0 || !fs.existsSync(ra)) throw new Error(`thước lỗi: ${String(r.stderr || r.stdout).slice(-600)}`);
  const j = docJ(ra); fs.unlinkSync(ra);
  if (typeof j.so_loi !== 'number' || !j.vung || !Array.isArray(j.loi)) throw new Error('thước ra sai mẫu (cần so_loi, vung, loi)');
  return j;
}
const vungLoi = (d, vs) => vs.reduce((s, v) => s + (d.vung[v] ?? 0), 0);

/* ---------- agent ---------- */
function tienCong(ten, t0) {
  try {
    const c = ssh(`journalctl -u spy-web --since '${new Date(t0 - 5000).toISOString().replace('T', ' ').slice(0, 19)} UTC' --no-pager -o cat`);
    const dong = c.split('\n').filter((l) => l.includes(`claude-code:${ten} `));
    return { goi: dong.length, usd: Math.round(dong.reduce((s, l) => s + Number(l.match(/\$([0-9.]+)/)?.[1] ?? 0), 0) * 1e4) / 1e4 };
  } catch { return null; }
}
const LUAT_LENH = 'Mỗi lệnh Bash chỉ MỘT lệnh đơn (không &&, ;, |, >, git -C). Lệnh bị chặn thì tách thành lệnh đơn rồi chạy lại ngay — KHÔNG dừng lượt, KHÔNG xin mở quyền. Câu trả lời cuối chỉ cần dòng KET, không cần khối kế hoạch / phạm vi. ';
/** Một phiên Claude Code (bất đồng bộ — để 4 agent sửa chạy song song) */
function chayAgent(ten, repo, model, loiGiao, { themQuyen = [], cam = '' } = {}) {
  const caiDat = `/tmp/xr30-cai-dat-${ten}.json`;
  fs.writeFileSync(caiDat, JSON.stringify({ hooks: { PreToolUse: [{ matcher: 'Write|Edit|MultiEdit|NotebookEdit', hooks: [{ type: 'command', command: path.join(T, 'gac-repo.sh') }] }, { matcher: 'Read', hooks: [{ type: 'command', command: path.join(T, 'gac-anh.sh') }] }, { matcher: 'Bash', hooks: [{ type: 'command', command: path.join(T, 'gac-lenh.sh') }] }] } }));
  const cho = ['Read', 'Write', 'Edit', 'Glob', 'Grep', 'Skill', 'Bash(python3:*)', 'Bash(ls:*)', 'Bash(mkdir:*)', 'Bash(git add:*)', 'Bash(git commit:*)', 'Bash(git status:*)', 'Bash(git log:*)', 'Bash(git diff:*)', 'Bash(git show:*)', ...themQuyen];
  const camT = ['WebFetch', 'WebSearch', 'Bash(curl:*)', 'Bash(rm:*)', 'Bash(git push:*)', 'Bash(git reset:*)', 'Bash(git checkout:*)', 'Bash(git revert:*)', 'Bash(git stash:*)', 'Bash(git clean:*)', 'Bash(cat:*)', 'Bash(printenv:*)', 'Bash(env:*)'];
  const env = { ...process.env, PATH: `${KY}/.venv/bin:${process.env.PATH}`, GAC_REPO: repo, GAC_CAM: cam, ANTHROPIC_BASE_URL: `https://spy.on.tc/api/ai/cc/${ten}`, ANTHROPIC_AUTH_TOKEN: KHOA, ANTHROPIC_API_KEY: '',
    ANTHROPIC_CUSTOM_HEADERS: 'x-cong-chi-donk: 1', CLAUDE_CODE_DISABLE_BACKGROUND_TASKS: '1', CLAUDE_CONFIG_DIR: `${KY}/.cau-hinh-claude` };
  const t0 = Date.now(); log(`▶ ${ten} (${model})`);
  return new Promise((ok) => {
    const c = spawn('claude', ['-p', loiGiao, '--model', model, '--output-format', 'json', '--permission-mode', 'dontAsk', '--setting-sources', 'project,local',
      '--settings', caiDat, '--strict-mcp-config', '--allowedTools', ...cho, '--disallowedTools', ...camT], { cwd: repo, env });
    let out = '', err = ''; c.stdout.on('data', (b) => { out += b; }); c.stderr.on('data', (b) => { err += b; });
    const hen = setTimeout(() => c.kill('SIGTERM'), 30 * 60e3);
    c.on('close', (st) => {
      clearTimeout(hen);
      let j = {}; try { j = JSON.parse(out.trim()); } catch { j = { result: out.slice(-1500), loi: err.slice(-1500) }; }
      const u = j.usage ?? {}, cong = tienCong(ten, t0);
      const kq = { ten, model, phut: Math.round((Date.now() - t0) / 6000) / 10, luot_goi: j.num_turns ?? null, loi: j.is_error || st ? (j.loi ?? j.result ?? `thoát ${st}`) : null,
        token: { vao: (u.input_tokens ?? 0) + (u.cache_read_input_tokens ?? 0) + (u.cache_creation_input_tokens ?? 0), ra: u.output_tokens ?? 0 }, cong,
        tu_choi: (j.permission_denials ?? []).map((d) => `${d.tool_name} ${JSON.stringify(d.tool_input).slice(0, 120)}`), ket: String(j.result ?? '').slice(-600) };
      log(`■ ${ten}: ${kq.phut} phút · ${kq.luot_goi} lượt · $${cong?.usd ?? '?'}${kq.loi ? ' · LỖI ' + String(kq.loi).slice(0, 160) : ''}`);
      SO.phien.push(kq); luuSo(); ok(kq);
    });
  });
}

/* ---------- PHA 0: máy chấm viết thước đếm lỗi → bộ điều phối kiểm → khoá ---------- */
const THUOC_THU = path.join(CHAM, 'cong-cu', 'do-loi.py'), THUOC_KHOA = path.join(KHOA_DIR, 'cong-cu', 'do-loi.py');
const HOP_DONG = `HỢP ĐỒNG THƯỚC (bộ điều phối sẽ tự kiểm, không đạt thì thước không được dùng):
- Tệp: cong-cu/do-loi.py. Chạy: python3 -I cong-cu/do-loi.py <ảnh bóng.png> --ra <tệp.json>  (cwd = repo). Chỉ đọc ảnh bóng đầu vào + de/phoi-canh.png (+ tệp trong de/ hoặc cong-cu/ mày tự lưu, ví dụ mặt nạ tờ).
- Ra JSON: {"so_loi": <int>, "vung": {"cabin": n, "mui": n, "than": n, "be_phong": n, "banh": n}, "loi": [{"vung": .., "x": px, "y": px, "mep": "tren|duoi|truoc|sau", "dx": px, "dy": px, "mo_ta": ".."}]}
  Một LỖI = một điểm lấy mẫu trên viền (mỗi 5 px dọc theo viền) mà viền bóng bản dựng lệch viền xe trên tờ quá 3 px. dx/dy = hướng BẢN DỰNG phải dời để khớp tờ. Giống bộ kiểm va chạm: đếm lỗi, không chấm điểm cảm tính.
- XÁC ĐỊNH: cùng ảnh chạy hai lần ra y hệt. Không ngẫu nhiên, không gọi mạng.
- NHẠY HAI CHIỀU: bộ điều phối dựng bản dời bệ phóng ±0,5 m theo x và mép trên mũi ±0,12 m; tổng lỗi vùng đó của (+) và (−) phải LỚN HƠN hai lần số lỗi của bản gốc (lệch lớn theo chiều nào cũng phải tăng lỗi).
- Có cong-cu/cham.py, cong-cu/tu-kiem.py, so-tay.md từ các lượt trước — tái dùng phần đo mép theo cột. Tự kiểm bằng ảnh trong vao/ trước khi nộp.`;
async function pha0() {
  if (fs.existsSync(THUOC_KHOA)) { log(`thước đã khoá: ${THUOC_KHOA}`); return true; }
  for (let lan = 1; lan <= 2; lan++) {
    // ảnh thử cho máy chấm: bản hiện tại (không nói bản nào là gì)
    const goc = dung(docJ(path.join(GOC, 'tham-so.json'), {}), 'goc');
    fs.mkdirSync(path.join(CHAM, 'vao'), { recursive: true }); fs.copyFileSync(goc.bong, path.join(CHAM, 'vao', 'thu-bong.png'));
    const lyDo = SO.pha0?.ly_do ? `LẦN TRƯỚC KHÔNG ĐẠT: ${SO.pha0.ly_do}. Sửa đúng chỗ đó. ` : '';
    await chayAgent('xr30-cham', CHAM, MAY_CHAM, LUAT_LENH + lyDo + `Pha 0 — viết THƯỚC ĐẾM LỖI dùng cho mọi vòng sau. Đọc CLAUDE.md, so-tay.md, skill cham-xr30, ke-thua/NGUON.md. Ảnh bóng thử: vao/thu-bong.png.\n${HOP_DONG}\nXong: ghi bài học vào so-tay.md, 'git add -A', rồi lệnh riêng 'git commit -m "pha 0: thước đếm lỗi"'. In dòng cuối: KET: <số lỗi trên vao/thu-bong.png theo vùng>.`);
    SO.pha0 = kiemThuoc(goc); luuSo();
    log(`pha 0 lần ${lan}: ${SO.pha0.dat ? 'ĐẠT' : 'HỎNG — ' + SO.pha0.ly_do}`);
    if (SO.pha0.dat) {
      fs.rmSync(KHOA_DIR, { recursive: true, force: true }); fs.mkdirSync(KHOA_DIR, { recursive: true });
      for (const d of ['cong-cu', 'de']) fs.cpSync(path.join(CHAM, d), path.join(KHOA_DIR, d), { recursive: true });
      SO.pha0.khoa = { commit: git(CHAM, 'rev-parse', '--short', 'HEAD'), sha: crypto.createHash('sha256').update(fs.readFileSync(THUOC_KHOA)).digest('hex').slice(0, 12) };
      luuSo(); return true;
    }
  }
  return false;
}
/** Bộ điều phối tự kiểm hợp đồng thước — không tin lời agent */
function kiemThuoc(goc) {
  if (!fs.existsSync(THUOC_THU)) return { dat: false, ly_do: 'không có cong-cu/do-loi.py' };
  try {
    const a = do_(THUOC_THU, goc.bong), b = do_(THUOC_THU, goc.bong);
    if (JSON.stringify(a) !== JSON.stringify(b)) return { dat: false, ly_do: 'chạy hai lần ra khác nhau' };
    const ts = docJ(path.join(GOC, 'tham-so.json'), {}), kq = { goc: { so_loi: a.so_loi, vung: a.vung } };
    const thu = [['be_phong', { BP_X0: 0.5, BP_X1: 0.5 }], ['mui', { MUI_Z1: 0.12 }]];
    for (const [v, lech] of thu) {
      const n = {};
      for (const dau of [1, -1]) {
        const t2 = { ...ts }; for (const [k, d] of Object.entries(lech)) t2[k] = giaTri(ts, k) + dau * d;
        n[dau > 0 ? 'cong' : 'tru'] = do_(THUOC_THU, dung(t2, `kiem-${v}-${dau}`).bong).vung[v] ?? 0;
      }
      kq[v] = { goc: a.vung[v] ?? 0, ...n };
      if (!(n.cong + n.tru > 2 * (a.vung[v] ?? 0))) return { dat: false, ly_do: `vùng ${v}: lỗi bản gốc ${a.vung[v]}, bản dời (+) ${n.cong}, (−) ${n.tru} — lệch lớn mà lỗi không tăng`, kq };
    }
    return { dat: true, kq };
  } catch (e) { return { dat: false, ly_do: String(e.message).slice(0, 300) }; }
}

/* ---------- repo từng nhóm ---------- */
function chuanBiNhom(n) {
  const r = repoNhom(n);
  if (!fs.existsSync(r)) {
    execFileSync('git', ['clone', '-q', GOC, r]);
    const cm = fs.readFileSync(path.join(r, 'CLAUDE.md'), 'utf8');
    fs.writeFileSync(path.join(r, 'CLAUDE.md'), `# NHÓM ${n.toUpperCase()} — mày là agent sửa bộ phận "${n}" (1 trong 4 agent sửa chạy song song)\n\n`
      + `- Chỉ đổi tham số của nhóm mày trong tham-so.json: ${NHOM[n].ts.join(', ')}. Tham số khác bộ điều phối BỎ khi gộp.\n`
      + `- Không sửa khoi.py / dung.py / camera-pc.json / thuoc/ (bị chặn): hình chung do bộ điều phối giữ, đồng bộ đầu mỗi vòng.\n`
      + `- Thước KHOÁ ở thuoc/cong-cu/do-loi.py — CHÍNH thước bộ điều phối dùng để nhận/bỏ thay đổi của mày. Tự đo được: dựng xong chạy 'python3 -I thuoc/cong-cu/do-loi.py bong-phoi-canh.png --ra /tmp/xr30-${n}-do.json' rồi Read tệp đó.\n`
      + `- Thay đổi của mày chỉ được NHẬN khi tổng lỗi (cả xe) giảm. Đọc vao/ket-qua.json (vòng trước nhận/bỏ gì, lỗi trước/sau) và ghi kết quả thật vào so-tay.md trước khi sửa tiếp.\n\n---\n\n${cm}`);
    fs.writeFileSync(path.join(r, 'so-tay.md'), `# Sổ tay agent nhóm ${n}\n\n(kế thừa từ máy sửa chung — đọc thêm phần dưới)\n\n` + fs.readFileSync(path.join(GOC, 'so-tay.md'), 'utf8'));
    git(r, 'add', '-A'); git(r, 'commit', '-q', '-m', `khởi tạo agent nhóm ${n}`);
  }
  return r;
}
function dongBoNhom(n, vong, loiNhom, ketTruoc, lichSu) {
  const r = repoNhom(n);
  for (const f of ['khoi.py', 'dung.py', 'camera-pc.json', 'tham-so.json']) fs.copyFileSync(path.join(GOC, f), path.join(r, f));
  fs.rmSync(path.join(r, 'thuoc'), { recursive: true, force: true }); fs.cpSync(KHOA_DIR, path.join(r, 'thuoc'), { recursive: true });
  ghiJ(path.join(r, 'vao', 'loi.json'), { vong, nhom: n, tham_so_cua_may: NHOM[n].ts, ...loiNhom });
  if (ketTruoc) ghiJ(path.join(r, 'vao', 'ket-qua.json'), ketTruoc);
  ghiJ(path.join(r, 'vao', 'lich-su.json'), lichSu);
  git(r, 'add', '-A'); try { git(r, 'commit', '-q', '-m', `đồng bộ vòng ${vong} từ bộ điều phối`); } catch { /* không có gì đổi */ }
}
/** Lấy đúng tham số nhóm từ repo agent, kẹp bước ≤25% khoảng và kẹp biên */
function deltaNhom(n, base) {
  const ts = docJ(path.join(repoNhom(n), 'tham-so.json'), {}), d = {};
  for (const k of NHOM[n].ts) {
    if (!(k in ts)) continue;
    const cu = giaTri(base, k), buoc = 0.25 * (P0[k][2] - P0[k][1]);
    const moi = kep(k, Math.max(cu - buoc, Math.min(cu + buoc, Number(ts[k]))));
    if (Math.abs(moi - cu) > 1e-6) d[k] = Math.round(moi * 1e4) / 1e4;
  }
  return d;
}

/* ---------- vòng lặp chính ---------- */
const tomLoi = (d, vs) => ({ so_loi: d.so_loi, vung: d.vung, loi: d.loi.filter((l) => !vs || vs.includes(l.vung)).slice(0, 40) });
if (!(await pha0())) { SO.dung = 'pha 0: thước không đạt hợp đồng sau 2 lần'; luuSo(); log(SO.dung); process.exit(1); }
for (const n of Object.keys(NHOM)) chuanBiNhom(n);
let base = docJ(path.join(GOC, 'tham-so.json'), {}), dungYen = 0, ketTruoc = {};
let doBase = do_(THUOC_KHOA, dung(base, 'base').bong);
const lichSu = [{ vong: 0, so_loi: doBase.so_loi, vung: doBase.vung }];
log(`bắt đầu: ${doBase.so_loi} lỗi`, JSON.stringify(doBase.vung));
for (let v = 1; v <= VONG_MAX; v++) {
  if (doBase.so_loi === 0) { SO.dung = '0 lỗi'; break; }
  if (tienDaTieu() * VND_USD >= TRAN_VND) { SO.dung = `chạm trần ${TRAN_VND}₫`; break; }
  const vong = { vong: v, loi_truoc: doBase.so_loi, vung_truoc: doBase.vung, nhom: {} };
  for (const n of Object.keys(NHOM)) dongBoNhom(n, v, tomLoi(doBase, NHOM[n].vung), ketTruoc[n], lichSu);
  // 4 agent sửa SONG SONG
  await Promise.all(Object.keys(NHOM).map((n) => chayAgent(`xr30-sua-${n.replace('_', '-')}`, repoNhom(n), MAY_SUA,
    LUAT_LENH + `Vòng ${v}, nhóm ${n}. Làm đúng CLAUDE.md: đọc so-tay.md, vao/ket-qua.json (nếu có), vao/loi.json (lỗi vùng của mày, đếm bằng thước khoá), vao/lich-su.json. `
    + `Đổi tham số nhóm mày trong tham-so.json để GIẢM lỗi, dựng lại bằng Blender, đo bằng thước khoá, lặp tới khi lỗi vùng mày giảm và không làm tăng lỗi vùng khác. Ghi so-tay.md rồi 'git add -A', rồi lệnh riêng 'git commit -m …'. In dòng cuối: KET: <tham số đã đổi> · lỗi vùng trước → sau.`,
    { themQuyen: [`Bash(${BLENDER}:*)`], cam: 'khoi.py:dung.py:camera-pc.json:thuoc/' })));
  // BỘ KIỂM (xác định, $0): thử từng nhóm riêng trên nền base
  const nhan = {};
  for (const n of Object.keys(NHOM)) {
    const d = deltaNhom(n, base);
    if (!Object.keys(d).length) { vong.nhom[n] = { doi: {}, ket: 'không đổi' }; continue; }
    const m = do_(THUOC_KHOA, dung({ ...base, ...d }, `thu-${n}`).bong);
    const ok = m.so_loi < doBase.so_loi;
    vong.nhom[n] = { doi: d, loi_sau: m.so_loi, vung_sau: m.vung, ket: ok ? 'NHẬN' : 'BỎ' };
    if (ok) nhan[n] = { d, so_loi: m.so_loi };
  }
  // gộp các nhóm được nhận; gộp mà kém hơn nhóm tốt nhất đơn lẻ thì lấy nhóm tốt nhất
  let moi = base, doMoi = doBase;
  if (Object.keys(nhan).length) {
    const gop = Object.assign({ ...base }, ...Object.values(nhan).map((x) => x.d));
    const doGop = do_(THUOC_KHOA, dung(gop, 'gop').bong);
    const tot = Object.entries(nhan).sort((a, b) => a[1].so_loi - b[1].so_loi)[0];
    if (doGop.so_loi <= tot[1].so_loi) { moi = gop; doMoi = doGop; vong.gop = 'gộp ' + Object.keys(nhan).join('+'); }
    else { moi = { ...base, ...tot[1].d }; doMoi = do_(THUOC_KHOA, dung(moi, 'tot').bong); vong.gop = `gộp kém hơn (${doGop.so_loi}) → chỉ lấy ${tot[0]}`; }
  }
  vong.loi_sau = doMoi.so_loi; vong.vung_sau = doMoi.vung;
  vong.tien_vnd_cong_don = Math.round(tienDaTieu() * VND_USD);
  ketTruoc = Object.fromEntries(Object.entries(vong.nhom).map(([n, x]) => [n, { vong: v, ...x, loi_xe_truoc: doBase.so_loi, loi_xe_sau_gop: doMoi.so_loi, gop: vong.gop ?? 'không nhóm nào giảm lỗi' }]));
  if (doMoi.so_loi < doBase.so_loi) {
    base = moi; doBase = doMoi; dungYen = 0;
    ghiJ(path.join(GOC, 'tham-so.json'), base);
    git(GOC, 'add', 'tham-so.json'); git(GOC, 'commit', '-q', '-m', `vòng ${v} hệ nhiều agent: ${vong.loi_truoc} → ${vong.loi_sau} lỗi (${vong.gop})`);
    vong.commit = git(GOC, 'rev-parse', '--short', 'HEAD');
  } else dungYen++;
  lichSu.push({ vong: v, so_loi: doBase.so_loi, vung: doBase.vung });
  SO.vong.push(vong); luuSo();
  log(`vòng ${v}: ${vong.loi_truoc} → ${doBase.so_loi} lỗi · ${vong.gop ?? 'không nhận nhóm nào'} · cộng dồn ${vong.tien_vnd_cong_don}₫`);
  if (dungYen >= 2) { SO.dung = '2 vòng liền không giảm lỗi'; break; }
}
SO.dung ??= `hết ${VONG_MAX} vòng`;
const cuoi = dung(base, 'cuoi'); fs.copyFileSync(cuoi.xem, SO_F.replace('.json', '-xem.png'));
SO.ket = { loi_dau: lichSu[0].so_loi, loi_cuoi: doBase.so_loi, vnd: Math.round(tienDaTieu() * VND_USD), usd: Math.round(tienDaTieu() * 1e4) / 1e4 };
luuSo(); log(`XONG (${SO.dung}): ${SO.ket.loi_dau} → ${SO.ket.loi_cuoi} lỗi · ${SO.ket.vnd}₫ · sổ ${SO_F}`);
