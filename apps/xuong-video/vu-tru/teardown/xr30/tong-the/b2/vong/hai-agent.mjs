// HAI AGENT ĐỘC LẬP cho XR-30 (anh 06/12/2026 "2 con agents độc lập, repo riêng, tự kế thừa, nâng cấp repo sau mỗi lần làm, mỗi con có skill riêng").
//   máy chấm: /Users/htuan/may-ky-su/xr30-cham (CLAUDE.md + skill cham-xr30 + so-tay.md + cong-cu/ nó tự viết)
//   máy sửa : /Users/htuan/may-ky-su/xr30-sua  (khoi.py + tham-so.json + dung.py + skill sua-xr30 + so-tay.md)
// Bộ này chỉ PHÂN VIỆC: dựng ảnh, chuyển kết quả giữa hai repo, chạy từng phiên Claude Code, ghi sổ. Không tự sửa xe, không tự chấm.
// Mỗi vòng: dựng bản hiện tại + bản ĐỐI CHỨNG (bệ phóng lùi 30 cm, mũi hạ 10 cm) → máy chấm chấm mù cả hai (đối chứng phải thấp hơn, không thì thước hỏng)
//   → máy sửa sửa theo lệch → dựng lại → máy chấm chấm mù bản mới + bản cũ → ghi b2/vong/hai-agent-<n>.json (điểm, token, tiền thật cổng).
// Claude Code đi cổng AI chỉ-donk (như kỹ sư cty/may: ANTHROPIC_BASE_URL spy.on.tc/api/ai/cc/<tên>, --setting-sources project,local).
// Chạy: ~/bin/han-chay 120 --im 30 -- 'node b2/vong/hai-agent.mjs --vong 1 [--so 1] [--may-cham opus] [--may-sua sonnet]'
// tra-repo-ok: bộ điều phối nội bộ, dùng lại cách chạy kỹ sư Claude Code của /Users/htuan/Me/GitHub/cty/may (claude -p + cổng donk).
import { spawnSync, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
// NGỪNG (06/12/2026): bộ này tự spawn claude ngoài cổng cty. Dùng theo-ban-ve.mjs (đi qua agent-chung.mjs → cổng cty /Users/htuan/Me/GitHub/cty/may/cong-agent.mjs).
throw new Error('NGỪNG: bộ điều phối này không qua cổng cty — dùng theo-ban-ve.mjs');

const T = path.dirname(fileURLToPath(import.meta.url));
const CHAM = '/Users/htuan/may-ky-su/xr30-cham', SUA = '/Users/htuan/may-ky-su/xr30-sua';
const BLENDER = '/Applications/Blender.app/Contents/MacOS/Blender', GAC = path.join(T, 'gac-repo.sh');
const BOX = 'root@167.233.241.16';
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const VONG0 = Number(arg('--vong', 1)), SO = Number(arg('--so', 1));
const MAY_CHAM = arg('--may-cham', 'opus'), MAY_SUA = arg('--may-sua', 'sonnet');
const DOI_CHUNG = { BP_X0: 0.3, BP_X1: 0.3, MUI_Z1: -0.1 };   // lệch cố ý: thước nào không trừ điểm bản này là thước hỏng
const ssh = (lenh) => execFileSync('ssh', ['-o', 'BatchMode=yes', '-o', 'ConnectTimeout=15', BOX, lenh], { encoding: 'utf8', maxBuffer: 64 << 20, timeout: 60000 });
const KHOA = ssh(`grep -h '^CONG_AI_KEY=' /root/.secrets/spy.env | cut -d= -f2- | tr -d "\\"'"`).trim();
if (!KHOA) throw new Error('không đọc được CONG_AI_KEY trên box3');
const tg = () => new Date(Date.now() + 7 * 3600e3).toISOString().slice(11, 19);
const log = (...a) => console.log(tg(), ...a);
const chu = () => Math.random().toString(36).slice(2, 5).toUpperCase();

/** Dựng thư mục có dung.py → trả đường dẫn hai ảnh phối cảnh */
function dung(dir) {
  const r = spawnSync(BLENDER, ['-b', '-P', path.join(dir, 'dung.py')], { cwd: dir, encoding: 'utf8', timeout: 300000 });
  const xem = path.join(dir, 'xem-phoi-canh.png'), bong = path.join(dir, 'bong-phoi-canh.png');
  if (r.status !== 0 || !fs.existsSync(xem)) throw new Error(`dựng hỏng ở ${dir}: ${String(r.stderr || r.stdout).slice(-800)}`);
  return { xem, bong };
}
/** Bản đối chứng: chép repo sửa ra /tmp, cộng DOI_CHUNG vào tham số đang dùng */
function dungDoiChung() {
  const d = '/tmp/xr30-doi-chung'; fs.mkdirSync(d, { recursive: true });
  for (const f of ['dung.py', 'khoi.py', 'camera-pc.json']) fs.copyFileSync(path.join(SUA, f), path.join(d, f));
  const ts = JSON.parse(fs.readFileSync(path.join(SUA, 'tham-so.json'), 'utf8'));
  const p0 = JSON.parse(execFileSync('python3', ['-c', `import importlib.util,json;s=importlib.util.spec_from_file_location('k','${SUA}/khoi.py');m=importlib.util.module_from_spec(s);s.loader.exec_module(m);print(json.dumps({k:m.P[k] for k in m.P}))`], { encoding: 'utf8' }).trim().split('\n').pop());
  for (const [k, v] of Object.entries(DOI_CHUNG)) ts[k] = Math.round((p0[k] + v) * 1e4) / 1e4;
  fs.writeFileSync(path.join(d, 'tham-so.json'), JSON.stringify(ts));
  return dung(d);
}
/** Chép ảnh các bản vào vao/ của máy chấm với tên MÙ, ghi lenh.json → {ten → nhãn thật} */
function giaoCham(luot, ban) {
  const vao = path.join(CHAM, 'vao'); for (const f of fs.readdirSync(vao)) if (f.endsWith('.png')) fs.unlinkSync(path.join(vao, f));
  const ds = [], map = {};
  for (const [nhan, b] of Object.entries(ban).sort(() => Math.random() - 0.5)) {
    let ten = chu(); while (map[ten]) ten = chu(); map[ten] = nhan;
    fs.copyFileSync(b.xem, path.join(vao, `${ten}-xem.png`)); fs.copyFileSync(b.bong, path.join(vao, `${ten}-bong.png`));
    ds.push({ ten, xem: `vao/${ten}-xem.png`, bong: `vao/${ten}-bong.png` });
  }
  fs.writeFileSync(path.join(vao, 'lenh.json'), JSON.stringify({ luot, ban: ds }, null, 1));
  const ra = path.join(CHAM, 'ra', 'cham.json'); if (fs.existsSync(ra)) fs.unlinkSync(ra);
  return map;
}
/** Tiền THẬT cổng thu cho phiên <ten> từ mốc t0 (nhật ký spy-web box3, như tienCong của cty/may) */
function tienCong(ten, t0) {
  try {
    const c = ssh(`journalctl -u spy-web --since '${new Date(t0 - 5000).toISOString().replace('T', ' ').slice(0, 19)} UTC' --no-pager -o cat`);
    const dong = c.split('\n').filter((l) => l.includes(`claude-code:${ten} `));
    return { goi: dong.length, usd: Math.round(dong.reduce((s, l) => s + Number(l.match(/\$([0-9.]+)/)?.[1] ?? 0), 0) * 1e4) / 1e4 };
  } catch { return null; }
}
/** Một phiên Claude Code trong repo của agent */
function chayAgent(ten, repo, model, loiGiao, themQuyen = []) {
  const caiDat = `/tmp/xr30-cai-dat-${ten}.json`;
  fs.writeFileSync(caiDat, JSON.stringify({ hooks: { PreToolUse: [{ matcher: 'Write|Edit|MultiEdit|NotebookEdit', hooks: [{ type: 'command', command: GAC }] }, { matcher: 'Read', hooks: [{ type: 'command', command: path.join(T, 'gac-anh.sh') }] }, { matcher: 'Bash', hooks: [{ type: 'command', command: path.join(T, 'gac-lenh.sh') }] }] } }));
  const cho = ['Read', 'Write', 'Edit', 'Glob', 'Grep', 'Skill', 'Bash(python3:*)', 'Bash(ls:*)', 'Bash(mkdir:*)', 'Bash(git add:*)', 'Bash(git commit:*)', 'Bash(git status:*)', 'Bash(git log:*)', 'Bash(git diff:*)', 'Bash(git show:*)', ...themQuyen];
  const cam = ['WebFetch', 'WebSearch', 'Bash(curl:*)', 'Bash(rm:*)', 'Bash(git push:*)', 'Bash(git reset:*)', 'Bash(git checkout:*)', 'Bash(git revert:*)', 'Bash(git stash:*)', 'Bash(git clean:*)', 'Bash(cat:*)', 'Bash(printenv:*)', 'Bash(env:*)'];
  const env = { ...process.env, PATH: `/Users/htuan/may-ky-su/.venv/bin:${process.env.PATH}`, GAC_REPO: repo, ANTHROPIC_BASE_URL: `https://spy.on.tc/api/ai/cc/${ten}`, ANTHROPIC_AUTH_TOKEN: KHOA, ANTHROPIC_API_KEY: '',
    ANTHROPIC_CUSTOM_HEADERS: 'x-cong-chi-donk: 1', CLAUDE_CODE_DISABLE_BACKGROUND_TASKS: '1', CLAUDE_CONFIG_DIR: '/Users/htuan/may-ky-su/.cau-hinh-claude' };
  const t0 = Date.now(); log(`▶ ${ten} (${model}) bắt đầu`);
  const r = spawnSync('claude', ['-p', loiGiao, '--model', model, '--output-format', 'json', '--permission-mode', 'dontAsk', '--setting-sources', 'project,local',
    '--settings', caiDat, '--strict-mcp-config', '--allowedTools', ...cho, '--disallowedTools', ...cam], { cwd: repo, env, encoding: 'utf8', maxBuffer: 64 << 20, timeout: 45 * 60e3 });
  let j = {}; try { j = JSON.parse(String(r.stdout).trim()); } catch { j = { result: String(r.stdout).slice(-1500), loi: String(r.stderr).slice(-1500) }; }
  const u = j.usage ?? {}, cong = tienCong(ten, t0);
  const kq = { ten, model, phut: Math.round((Date.now() - t0) / 6000) / 10, luot_goi: j.num_turns ?? null, loi: j.is_error || r.status ? (j.loi ?? j.result ?? `thoát ${r.status}`) : null,
    token: { vao: u.input_tokens ?? 0, doc_cache: u.cache_read_input_tokens ?? 0, ghi_cache: u.cache_creation_input_tokens ?? 0, ra: u.output_tokens ?? 0 },
    usd_niem_yet: j.total_cost_usd ?? null, cong, tu_choi: (j.permission_denials ?? []).map((d) => `${d.tool_name} ${JSON.stringify(d.tool_input).slice(0, 120)}`),
    ket: String(j.result ?? '').slice(-1200) };
  log(`■ ${ten}: ${kq.phut} phút · ${kq.luot_goi} lượt gọi · cổng $${cong?.usd ?? '?'} (${cong?.goi ?? '?'} lời gọi)${kq.loi ? ' · LỖI ' + String(kq.loi).slice(0, 200) : ''}`);
  return kq;
}
const docCham = (map) => {
  const f = path.join(CHAM, 'ra', 'cham.json'); if (!fs.existsSync(f)) return null;
  const j = JSON.parse(fs.readFileSync(f, 'utf8')), ban = {};
  for (const [ten, v] of Object.entries(j.ban ?? {})) if (map[ten]) ban[map[ten]] = v;
  return { ...j, ban };
};
const head = (repo) => execFileSync('git', ['-C', repo, 'rev-parse', '--short', 'HEAD'], { encoding: 'utf8' }).trim();
/** Phản hồi về thước cho máy chấm (không lộ bản nào là đối chứng) — để nó tự nâng thước ở lượt sau */
const PHAN_HOI = path.join(CHAM, 'vao', 'phan-hoi.json');
function phanHoi(luot, diem) {
  const ds = fs.existsSync(PHAN_HOI) ? JSON.parse(fs.readFileSync(PHAN_HOI, 'utf8')) : [];
  ds.push({ luot, diem_ban: diem, ket: 'THƯỚC CHƯA ĐẠT: các bản trong lệnh này khác nhau thật về hình (một bản có bệ phóng dời ~30 cm dọc xe và mép trên mũi thấp ~10 cm) nhưng thước cho điểm không tách được. Thước phải đo được lệch cỡ này (vài px tới vài chục px ở bệ phóng / mũi) — đo theo viền / mép từng cột, không theo hộp hay độ phủ thô.' });
  fs.writeFileSync(PHAN_HOI, JSON.stringify(ds, null, 1));
}
const phanHoiChu = () => { if (!fs.existsSync(PHAN_HOI)) return ''; const ds = JSON.parse(fs.readFileSync(PHAN_HOI, 'utf8'));
  return ds.length ? `PHẢN HỒI CỦA BỘ ĐIỀU PHỐI (vao/phan-hoi.json, ${ds.length} lần): ${ds.at(-1).ket} Lượt này BẮT BUỘC nâng thước trước khi chấm: viết cong-cu/tu-kiem.py tự dời/xén vùng bóng bệ phóng ~10–20 px và mép trên mũi ~5 px trên một ảnh rồi chấm — điểm (tổng và vùng đó) phải tụt rõ; chưa tụt thì chưa được ghi ra/cham.json. Đọc ke-thua/NGUON.md để lấy cách đo viền. ` : ''; };
const LUAT_LENH = 'Mỗi lệnh Bash chỉ MỘT lệnh đơn (không &&, ;, |, >, git -C). Lệnh bị chặn thì tách thành các lệnh đơn rồi chạy lại ngay — KHÔNG dừng lượt, KHÔNG xin mở quyền. ';
const LOI_CHAM = (n, lan) => phanHoiChu() + `` + LUAT_LENH + `Lượt chấm ${n}.${lan}. Làm đúng CLAUDE.md: đọc so-tay.md + skill cham-xr30 + vao/lenh.json, chấm MỌI bản trong lenh.json theo cùng một thước, ghi ra/cham.json đúng mẫu. `
  + `Thước chưa có hoặc chưa lặp lại được thì dựng/nâng trong cong-cu/ trước (kiểm: chạy hai lần ra cùng số). Cuối lượt ghi bài học vào so-tay.md rồi 'git add -A', rồi lệnh riêng 'git commit -m …'. In dòng cuối: KET: <điểm từng bản> · <thước đã dùng>.`;

const lichSu = path.join(SUA, 'vao', 'lich-su.json');
for (let n = VONG0; n < VONG0 + SO; n++) {
  const so = { vong: n, bat_dau: new Date().toISOString(), may_cham: MAY_CHAM, may_sua: MAY_SUA, repo: {} , phien: [] };
  so.repo.cham_truoc = head(CHAM); so.repo.sua_truoc = head(SUA);
  // 1. dựng bản hiện tại + đối chứng → chấm mù
  const cu = dung(SUA), luuCu = { xem: `/tmp/xr30-cu-${n}-xem.png`, bong: `/tmp/xr30-cu-${n}-bong.png` };
  fs.copyFileSync(cu.xem, luuCu.xem); fs.copyFileSync(cu.bong, luuCu.bong);
  const dc = dungDoiChung();
  let map = giaoCham(`${n}.1`, { hien_tai: luuCu, doi_chung: dc });
  so.phien.push(chayAgent('xr30-cham', CHAM, MAY_CHAM, LOI_CHAM(n, 1)));
  const c1 = docCham(map); so.cham1 = c1 && Object.fromEntries(Object.entries(c1.ban).map(([k, v]) => [k, { diem: v.diem, vung: v.vung }]));
  so.thuoc_dat = !!(c1?.ban?.hien_tai && c1?.ban?.doi_chung && c1.ban.doi_chung.diem < c1.ban.hien_tai.diem);
  log(`chấm 1: hiện tại ${c1?.ban?.hien_tai?.diem} · đối chứng ${c1?.ban?.doi_chung?.diem} → thước ${so.thuoc_dat ? 'ĐẠT' : 'HỎNG'}`);
  if (!c1?.ban?.hien_tai) { so.dung = 'máy chấm không ra cham.json'; fs.writeFileSync(path.join(T, `hai-agent-${n}.json`), JSON.stringify(so, null, 1)); break; }
  if (!so.thuoc_dat) { phanHoi(`${n}.1`, Object.values(c1.ban).map((v) => v.diem)); so.dung = 'thước không trừ điểm bản đối chứng — không giao sửa theo thước hỏng'; fs.writeFileSync(path.join(T, `hai-agent-${n}.json`), JSON.stringify(so, null, 1)); break; }
  // 2. giao máy sửa: chỉ phần chấm của bản hiện tại + lịch sử điểm
  const ls = fs.existsSync(lichSu) ? JSON.parse(fs.readFileSync(lichSu, 'utf8')) : [];
  ls.push({ vong: n, diem_truoc_sua: c1.ban.hien_tai.diem, vung: c1.ban.hien_tai.vung, commit: so.repo.sua_truoc });
  fs.writeFileSync(lichSu, JSON.stringify(ls, null, 1));
  fs.writeFileSync(path.join(SUA, 'vao', 'cham.json'), JSON.stringify({ vong: n, ...c1.ban.hien_tai, cach_tinh: c1.cach_tinh }, null, 1));
  so.phien.push(chayAgent('xr30-sua', SUA, MAY_SUA,
    LUAT_LENH + `Lượt sửa ${n}. Làm đúng CLAUDE.md: đọc so-tay.md + skill sua-xr30 + vao/cham.json (chấm bản hiện tại) + vao/lich-su.json (điểm các vòng). Ghi kết quả thật của lượt trước vào so-tay.md nếu có, `
    + `sửa những lệch nặng và chắc, dựng lại bằng Blender, tự xem ảnh ghép, ghi so-tay.md rồi 'git add -A', rồi lệnh riêng 'git commit -m …'. In dòng cuối: KET: <đã sửa gì>.`, [`Bash(${BLENDER}:*)`]));
  so.repo.sua_sau = head(SUA);
  // 3. dựng bản mới → chấm mù bản mới + bản cũ
  const moi = dung(SUA);
  map = giaoCham(`${n}.2`, { moi, cu: luuCu });
  so.phien.push(chayAgent('xr30-cham', CHAM, MAY_CHAM, LOI_CHAM(n, 2)));
  const c2 = docCham(map); so.cham2 = c2 && Object.fromEntries(Object.entries(c2.ban).map(([k, v]) => [k, { diem: v.diem, vung: v.vung }]));
  so.ket_qua = c2?.ban?.moi && c2?.ban?.cu ? (c2.ban.moi.diem > c2.ban.cu.diem ? 'lên' : c2.ban.moi.diem < c2.ban.cu.diem ? 'tụt' : 'bằng') : 'không đọc được';
  ls[ls.length - 1].diem_sau_sua = c2?.ban?.moi?.diem ?? null; ls[ls.length - 1].diem_cu_cham_lai = c2?.ban?.cu?.diem ?? null; ls[ls.length - 1].ket_qua = so.ket_qua;
  fs.writeFileSync(lichSu, JSON.stringify(ls, null, 1));
  so.repo.cham_sau = head(CHAM);
  const tong = so.phien.reduce((s, p) => ({ usd: s.usd + (p.cong?.usd ?? 0), vao: s.vao + p.token.vao + p.token.doc_cache + p.token.ghi_cache, ra: s.ra + p.token.ra }), { usd: 0, vao: 0, ra: 0 });
  so.tong = { ...tong, vnd: Math.round(tong.usd * 26000) };
  log(`vòng ${n}: cũ ${c2?.ban?.cu?.diem} → mới ${c2?.ban?.moi?.diem} (${so.ket_qua}) · token vào ${tong.vao} ra ${tong.ra} · cổng $${tong.usd.toFixed(4)} ≈ ${so.tong.vnd}₫`);
  fs.copyFileSync(moi.xem, path.join(T, `hai-agent-${n}-xem.png`));
  fs.writeFileSync(path.join(T, `hai-agent-${n}.json`), JSON.stringify(so, null, 1));
}
