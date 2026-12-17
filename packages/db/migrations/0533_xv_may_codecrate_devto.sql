-- codecrate: thêm kênh DEV (dev.to, tài khoản codecratekits, vault #764). Đăng qua API chính thức (puzzle-books dang-br.mjs dangDevto),
-- khoá ở ~/.secrets/devto-codecrate.json trên iMac. Bài là bản đăng lại của Substack codecrate: canonical_url trỏ bài gốc, chưa có bài gốc thì máy dừng.
UPDATE xv_may SET dang = dang || '[{"br": {"acct": "764", "handle": "codecratekits", "khoa_tep": "~/.secrets/devto-codecrate.json", "substack": "codecrate", "the": ["claude", "ai", "python", "productivity"]}, "tk": "codecratekits", "kem": "đăng lại bài Substack codecrate (canonical về bài gốc), một link về trang kit", "may": "iMac", "nen": "devto", "ten": "DEV bài viết", "tran": 1}]'::jsonb
WHERE ma = 'codecrate' AND NOT dang @> '[{"nen": "devto"}]'::jsonb;
