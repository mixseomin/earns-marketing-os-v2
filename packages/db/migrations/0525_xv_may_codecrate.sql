-- MÁY CODECRATE (17/12/2026): cửa hàng kit cho lập trình viên dùng AI (Claude Code, Cursor, MCP) — 12 kit trên itch.io,
-- Gumroad, Polar. Việc đầu: bài hướng dẫn giải nỗi đau "giải thích lại bối cảnh mỗi phiên" dẫn tới Project Context Kit.
-- Sự thật: apps/xuong-video/su-that/codecrate.md. Đích: codecratekits.itch.io (đủ 12 kit). Chưa kênh, chưa bật.
INSERT INTO xv_may (ma, ten, du_an, muc_dich, mau, nguon, luat, dang, chay, site_dich, ngach) VALUES (
  'codecrate', 'codecrate', 'codecrate',
  'Developer kits for AI-assisted coding (Claude Code hooks and skills, Cursor rules, MCP templates, LLM cost tracking). One-time zip downloads, $12-$39. codecratekits.itch.io',
  'canh-dong', '{}'::jsonb,
  '["Chỉ dùng sự thật trong su-that/codecrate.md (giá, số test, tính năng đã kiểm)", "Không bịa doanh số, đánh giá, số người dùng, thời gian tiết kiệm đo được", "Bài phải dạy được việc thật (lệnh, cấu hình chạy được) trước khi nhắc kit; tối đa một link", "Link đích https://codecratekits.itch.io/<kit> (gắn UTM theo nền)"]'::jsonb,
  '[]'::jsonb, false, 'codecratekits.itch.io', '{san-pham}'
) ON CONFLICT (ma) DO NOTHING;
