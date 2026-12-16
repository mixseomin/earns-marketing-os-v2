#!/usr/bin/env node
// LƯỚI CỔNG TELEGRAM (anh 16/12/2026 "Sao tin tele cứ lặp đi lặp lại ?" → "Sửa gốc"): tin báo lặp vì mỗi máy tự gửi thẳng Telegram, không nơi nào nhớ đã báo gì.
// Đường chuẩn = scripts/tg-gui.mjs trên box3 (chống lặp dòng lỗi 7 ngày); máy Mac gọi qua ssh, máy kênh dùng apps/xuong-video/scripts/lich-su/tg.mjs.
// Tệp nào trong repo gọi thẳng api.telegram.org mà KHÔNG nằm trong danh sách dưới (kèm lý do) → deploy dừng. Thêm ngoại lệ = thêm một dòng có lý do.
import { execFileSync } from 'node:child_process';

export const NGOAI_LE = {
  'scripts/tg-gui.mjs': 'chính là cổng',
  'scripts/bao-sp-telegram.mjs': 'tin sản phẩm có nút + xoá tin + thả tim, tự giữ sổ đã báo (/var/lib/mine-tg)',
  'scripts/canh-treo/canh-treo.py': 'bộ chống treo ĐỘC LẬP (không dùng node / mã app) — phải báo được cả khi node / app chết',
  'scripts/theo-doi-duyet.mjs': 'chỉ báo khi trạng thái sản phẩm ĐỔI, bot đọc từ vault',
  'apps/castle/server/kenh.mjs': 'kênh trò chuyện hai chiều của castle (tạo chủ đề, nhận lệnh), không phải tin báo',
  'apps/etp/lich-gio.py': 'tin có nút + sửa tin (editMessageText), tự báo một lần mỗi lần chuyển khung',
  'apps/web/src/lib/platform-syncers/telegram.ts': 'đồng bộ số liệu kênh Telegram (đọc), không gửi tin báo',
  'apps/xuong-video/src/lib/xuong-video/bao-het-tien.ts': 'tin hết tiền có nút, tự chống báo dồn 6 giờ mỗi cổng (bảng xv_bao_het_tien)',
  'apps/xuong-video/scripts/lich-su/tg-duyet.mjs': 'chỉ còn sendPhoto (ảnh duyệt có chú thích); tin chữ đã qua cổng',
};
const tep = execFileSync('git', ['grep', '-l', 'api.telegram.org', '--', '.', ':!scripts/check-tg-cong.mjs'], { encoding: 'utf8' }).split('\n').filter(Boolean);
const sai = tep.filter((f) => !(f in NGOAI_LE));
if (sai.length) {
  console.error(`✗ ${sai.length} tệp gửi thẳng Telegram, không qua cổng chống lặp scripts/tg-gui.mjs:\n${sai.map((f) => '   ' + f).join('\n')}\n` +
    '  Sửa: máy Mac → ssh root@167.233.241.16 node /opt/earns-marketing-os-v2/scripts/tg-gui.mjs [--html] [--topic N] (chữ qua stdin); máy kênh → lich-su/tg.mjs guiTg().\n' +
    '  Thật sự cần gửi thẳng (nút / sửa tin / độc lập) → thêm vào NGOAI_LE trong scripts/check-tg-cong.mjs kèm lý do.');
  process.exit(1);
}
// cổng mos2 nạp luật chống lặp từ repo cty trên box3 — thiếu tệp thì cổng gửi không lọc → dừng deploy ngay (chỉ kiểm trên máy có /opt/cty, tức box3)
import { existsSync } from 'node:fs';
if (existsSync('/opt/cty') && !existsSync('/opt/cty/worker/chong-lap.mjs')) { console.error('✗ thiếu /opt/cty/worker/chong-lap.mjs — cổng scripts/tg-gui.mjs không có luật chống lặp (deploy cty trước)'); process.exit(1); }
const thua = Object.keys(NGOAI_LE).filter((f) => !tep.includes(f));
console.log(`✓ Telegram: ${tep.length} tệp gọi thẳng, đều có lý do${thua.length ? ` · ngoại lệ không còn dùng: ${thua.join(', ')}` : ''}`);
