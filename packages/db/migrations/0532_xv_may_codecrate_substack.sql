-- codecrate: gắn kênh Substack (codecrate.substack.com, vault #763, hồ sơ .capture-profile-codecrate-kits trên iMac) và bật máy.
-- Bài nạp bằng puzzle-books scripts/nap-bai.mjs --may codecrate; Phòng Nội dung chấm rồi máy đăng mới lấy. Trần 1 bài/ngày (kênh mới).
UPDATE xv_may SET
  dang = '[{"br": {"acct": "763", "handle": "codecrate", "profile": "/Users/htuan/Me/Earns/courseforge-demo/.capture-profile-codecrate-kits"}, "tk": "codecrate", "kem": "bài hướng dẫn Claude Code / LLM tooling, dạy trước, một link về trang kit itch.io", "may": "iMac", "nen": "substack", "ten": "Substack bài viết", "tran": 1}]'::jsonb,
  chay = true
WHERE ma = 'codecrate';
