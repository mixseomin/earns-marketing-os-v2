// GỬI TELEGRAM của các máy kênh (lịch sử / Astrolas…) — MỘT đường: cổng chung scripts/tg-gui.mjs trên box3, có chống lặp
// (dòng lỗi đã báo trong 7 ngày thì không báo lại — anh 16/12/2026 "Sao tin tele cứ lặp đi lặp lại ?"). Cấm gửi thẳng tới Telegram ở máy kênh (lưới scripts/check-tg-cong.mjs).
// Trả message_id của tin (null khi hỏng hoặc khi cổng bỏ qua vì lặp). ep: báo lại kể cả đã báo.
import { execFileSync } from 'node:child_process';

export function guiTg(chu, { html = false, ep = false } = {}) {
  try {
    const ra = execFileSync('ssh', ['-o', 'BatchMode=yes', '-o', 'ConnectTimeout=15', 'root@167.233.241.16', `node /opt/earns-marketing-os-v2/scripts/tg-gui.mjs${html ? ' --html' : ''}${ep ? ' --ep' : ''}`], { input: chu, encoding: 'utf8' });
    const j = JSON.parse(ra || '{}'); if (j.bo_qua) console.log(`· Telegram: bỏ qua (${j.bo_qua})`);
    return j.result?.message_id ?? null;
  } catch (e) { console.log(`⚠ Telegram: ${String(e.stdout || e.message).trim().split('\n').pop()}`); return null; }
}
