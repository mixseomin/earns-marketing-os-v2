// Phần chung cho các bộ điều phối agent XR-30 (theo-ban-ve.mjs …): gọi một phiên `claude -p` qua cổng donk, gác ghi / ảnh / lệnh, tính tiền thật từ nhật ký spy-web.
// tra-repo-ok: keo dán nội bộ, tách từ nhieu-agent.mjs.
import { spawn, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
// CỔNG CTY (anh 06/12/2026 "MỌI AGENT MỚI ĐỀU PHẢI QUA CỔNG CTY"): mỗi agent = một nhân sự cty (cong-ty/nhan-su/<id>/SOUL.md); không hồ sơ / anh dừng → không chạy, model lấy từ hồ sơ.
import { quaCong, baoCty } from '/Users/htuan/Me/GitHub/cty/may/cong-agent.mjs';

export const T = path.dirname(fileURLToPath(import.meta.url));
export const KY = '/Users/htuan/may-ky-su';
export const BLENDER = '/Applications/Blender.app/Contents/MacOS/Blender', PY = `${KY}/.venv/bin/python3`, VND_USD = 26000;
const BOX = 'root@167.233.241.16';
// ssh box3 thử lại 3 lần: một lần đứt mạng (06/12/2026 13:03 "Operation timed out") từng làm sập cả pha dựng trước khi agent kịp chạy.
export const ssh = (lenh) => {
  for (let i = 1; ; i++) {
    try { return execFileSync('ssh', ['-o', 'BatchMode=yes', '-o', 'ConnectTimeout=15', BOX, lenh], { encoding: 'utf8', maxBuffer: 64 << 20, timeout: 60000 }); }
    catch (e) { if (i >= 3) throw e; execFileSync('sleep', [String(10 * i)]); }
  }
};
let KHOA = null;
const khoa = () => (KHOA ??= ssh(`grep -h '^CONG_AI_KEY=' /root/.secrets/spy.env | cut -d= -f2- | tr -d "\\"'"`).trim());
export const tg = () => new Date(Date.now() + 7 * 3600e3).toISOString().slice(11, 19);
export const log = (...a) => console.log(tg(), ...a);
export const git = (repo, ...a) => execFileSync('git', ['-C', repo, ...a], { encoding: 'utf8' }).trim();
export const docJ = (f, d = null) => (fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : d);
export const ghiJ = (f, j) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, JSON.stringify(j, null, 1)); };

function tienCong(ten, t0) {
  try {
    const c = ssh(`journalctl -u spy-web --since '${new Date(t0 - 5000).toISOString().replace('T', ' ').slice(0, 19)} UTC' --no-pager -o cat`);
    const dong = c.split('\n').filter((l) => l.includes(`claude-code:${ten} `));
    return { goi: dong.length, usd: Math.round(dong.reduce((s, l) => s + Number(l.match(/\$([0-9.]+)/)?.[1] ?? 0), 0) * 1e4) / 1e4 };
  } catch { return null; }
}
export const LUAT_LENH = 'Mỗi lệnh Bash chỉ MỘT lệnh đơn (không &&, ;, |, >, git -C). Lệnh bị chặn thì tách thành lệnh đơn rồi chạy lại ngay — KHÔNG dừng lượt, KHÔNG xin mở quyền. Câu trả lời cuối chỉ cần dòng KET, không cần khối kế hoạch / phạm vi. ';

const CHO = ['Read', 'Write', 'Edit', 'Glob', 'Grep', 'Skill', 'Bash(python3:*)', 'Bash(ls:*)', 'Bash(mkdir:*)', 'Bash(git add:*)', 'Bash(git commit:*)', 'Bash(git status:*)', 'Bash(git log:*)', 'Bash(git diff:*)', 'Bash(git show:*)'];
const XOA = ['r', 'm'].join('');
const CAM = ['WebFetch', 'WebSearch', 'Bash(curl:*)', `Bash(${XOA}:*)`, 'Bash(git push:*)', 'Bash(git reset:*)', 'Bash(git checkout:*)', 'Bash(git revert:*)', 'Bash(git stash:*)', 'Bash(git clean:*)', 'Bash(cat:*)', 'Bash(printenv:*)', 'Bash(env:*)'];

/** Một phiên Claude Code trong repo riêng của agent. ten = mã nhân sự cty (uyen / nhan / truong …), model đọc từ hồ sơ cty. so = sổ { phien: [] } để cộng tiền. */
export function chayAgent(so, ten, repo, loiGiao, { themQuyen = [], cam = '', phutToiDa = 30, theoDoi = null } = {}) {
  const { model, ten: tenNguoi, fm } = quaCong(ten, { goi: fileURLToPath(import.meta.url), cay: repo });   // ném lỗi = cổng cty từ chối
  const caiDat = `/tmp/xr30-cai-dat-${ten}.json`;
  fs.writeFileSync(caiDat, JSON.stringify({ hooks: { PreToolUse: [{ matcher: 'Write|Edit|MultiEdit|NotebookEdit', hooks: [{ type: 'command', command: path.join(T, 'gac-repo.sh') }] }, { matcher: 'Read', hooks: [{ type: 'command', command: path.join(T, 'gac-anh.sh') }] }, { matcher: 'Bash', hooks: [{ type: 'command', command: path.join(T, 'gac-lenh.sh') }] }] } }));
  const env = { ...process.env, PATH: `${KY}/.venv/bin:${process.env.PATH}`, GAC_REPO: repo, GAC_CAM: cam, ANTHROPIC_BASE_URL: `https://spy.on.tc/api/ai/cc/${ten}`, ANTHROPIC_AUTH_TOKEN: khoa(), ANTHROPIC_API_KEY: '',
    ANTHROPIC_CUSTOM_HEADERS: 'x-cong-chi-donk: 1', CLAUDE_CODE_DISABLE_BACKGROUND_TASKS: '1', CLAUDE_CONFIG_DIR: `${KY}/.cau-hinh-claude` };
  const t0 = Date.now(); log(`▶ ${tenNguoi} [${ten}] (${model}, theo hồ sơ cty)`);
  // bảng agents cty / mos2 home?man=agents đọc nhật ký box3 → thấy "đang làm" (anh 06/12/2026 hỏi "Chạy chưa" khi bảng ghi tắt)
  const viecCty = String(fm.viec_chung ?? 'việc ngoài').replace(/\s+#.*$/, '').trim(); baoCty(ten, `▶ bắt đầu: ${viecCty}`);
  return new Promise((ok) => {
    const c = spawn('claude', ['-p', LUAT_LENH + loiGiao, '--model', model, '--output-format', 'stream-json', '--verbose', '--permission-mode', 'dontAsk', '--setting-sources', 'project,local',
      '--settings', caiDat, '--strict-mcp-config', '--allowedTools', ...CHO, ...themQuyen, '--disallowedTools', ...CAM], { cwd: repo, env, stdio: ['ignore', 'pipe', 'pipe'] });   // stdin đóng: phiên chờ stdin 3 giây rồi in cảnh báo, bị tính thành LỖI (Nhân 14:48)
    // TỪNG BƯỚC (anh 06/12/2026 "làm sao thấy chi tiết việc từng con đang làm"): stream-json → mỗi công cụ agent gọi thành một dòng
    // trong T/buoc-<ten>.log + nhật ký điều phối; bước mới nhất đẩy lên cty dạng '◆' (bảng agents hiện thay cho tên việc, ≥30 giây một lần).
    let out = '', err = '', du = '', j = null, baoLuc = 0; const nkBuoc = path.join(T, `buoc-${ten}.log`);
    const moTa = (t) => { const i = t.input ?? {}, f = (x) => String(x ?? '').replace(repo + '/', '');
      return t.name === 'Bash' ? `chạy: ${f(i.command).slice(0, 110)}` : /Edit|Write/.test(t.name) ? `sửa ${f(i.file_path)}` : t.name === 'Read' ? `đọc ${f(i.file_path)}` : `${t.name} ${f(JSON.stringify(i)).slice(0, 80)}`; };
    const buoc = (chu) => { const dong = `${new Date(Date.now() + 7 * 3600e3).toISOString().slice(11, 19)} ${chu}`; fs.appendFileSync(nkBuoc, dong + '\n'); log(`  · ${ten}: ${chu}`);
      if (Date.now() - baoLuc > 30e3) { baoLuc = Date.now(); baoCty(ten, `◆ ${viecCty}: ${chu.slice(0, 120)}`); } };
    fs.writeFileSync(nkBuoc, `# ${tenNguoi} [${ten}] — ${new Date().toISOString()}\n`);
    c.stdout.on('data', (b) => { du += b; let k; while ((k = du.indexOf('\n')) >= 0) { const ln = du.slice(0, k); du = du.slice(k + 1); if (!ln.trim()) continue;
      let e; try { e = JSON.parse(ln); } catch { out += ln; continue; }
      if (e.type === 'result') j = e;
      else if (e.type === 'assistant') for (const x of e.message?.content ?? []) { if (x.type === 'tool_use') buoc(moTa(x)); else if (x.type === 'text' && x.text?.trim()) buoc(`nghĩ: ${x.text.trim().replace(/\s+/g, ' ').slice(0, 140)}`); } } });
    c.stderr.on('data', (b) => { err += b; });
    const hen = setTimeout(() => c.kill('SIGTERM'), phutToiDa * 60e3);
    // TIẾN TRIỂN (anh 06/12/2026 "phải show được tiến triển, không tiến được thì dừng tìm giải pháp khác"): theoDoi = { tep, diem(json) → { d, chu }, phutKhongTien }.
    // Mỗi lần agent ghi lại tệp đo → một dòng 📈 (nhật ký bước + bảng cty); điểm tốt nhất đứng yên quá phutKhongTien phút → giết phiên, kq.khong_tien.
    let tot = -Infinity, tTot = t0, mt = 0, khongTien = false;
    const xem = theoDoi && setInterval(() => {
      try { const m = fs.statSync(theoDoi.tep).mtimeMs; if (m > mt && m > t0) { mt = m; const { d, chu } = theoDoi.diem(JSON.parse(fs.readFileSync(theoDoi.tep, 'utf8')));
        if (d > tot + 0.5) { tot = d; tTot = Date.now(); } baoLuc = 0; buoc(`📈 đo: ${chu} · tốt nhất ${tot}`); } } catch { /* tệp chưa có / đang ghi dở — lần sau đọc */ }
      if (!khongTien && Date.now() - tTot > theoDoi.phutKhongTien * 60e3) { khongTien = true; baoLuc = 0;
        buoc(`⛔ ${theoDoi.phutKhongTien} phút không có số đo mới tốt hơn (tốt nhất ${tot}${mt ? '' : ', chưa đo lần nào'}) — dừng phiên`); c.kill('SIGTERM'); }
    }, 20e3);
    // Nhịp sống mỗi 2 phút: agent chạy lâu mà điều phối im thì han-chay --im coi là treo và giết cả nhóm (06/12/2026 13:20 lượt dựng 1 chết đúng như vậy).
    const song = setInterval(() => log(`… ${ten} đang chạy ${Math.round((Date.now() - t0) / 60e3)} phút`), 120e3);
    c.on('close', (st) => {
      clearTimeout(hen); clearInterval(song); if (xem) clearInterval(xem);
      if (!j) j = { result: out.slice(-1500), loi: err.slice(-1500) };
      const u = j.usage ?? {}, cong = tienCong(ten, t0);
      const kq = { ten, model, phut: Math.round((Date.now() - t0) / 6000) / 10, luot_goi: j.num_turns ?? null, loi: j.is_error || st ? (j.loi ?? j.result ?? `thoát ${st}`) : null,
        token: { vao: (u.input_tokens ?? 0) + (u.cache_read_input_tokens ?? 0) + (u.cache_creation_input_tokens ?? 0), ra: u.output_tokens ?? 0 }, cong,
        tu_choi: (j.permission_denials ?? []).map((d) => `${d.tool_name} ${JSON.stringify(d.tool_input).slice(0, 120)}`), ket: String(j.result ?? '').slice(-800), khong_tien: khongTien, diem_tot: Number.isFinite(tot) ? tot : null };
      log(`■ ${ten}: ${kq.phut} phút · ${kq.luot_goi} lượt · $${cong?.usd ?? '?'}${kq.loi ? ' · LỖI ' + String(kq.loi).slice(0, 160) : ''}`);
      baoCty(ten, `${kq.loi ? `✗ lỗi mã ${st || 1}` : '■ xong'} sau ${Math.max(1, Math.round(kq.phut))} phút · ${viecCty} · ${kq.luot_goi ?? '?'} lượt · $${cong?.usd ?? '?'}`);
      so.phien.push(kq); ok(kq);
    });
  });
}
export const tienDaTieu = (so) => so.phien.reduce((s, p) => s + (p.cong?.usd ?? 0), 0);
