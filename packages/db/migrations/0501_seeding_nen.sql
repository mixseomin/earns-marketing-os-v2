-- Seeding nhiều nền (anh 29/11/2026 "chuẩn hoá việc seeding này rồi áp dụng cho các nền đăng khác của mọi kênh nội dung"):
-- một dòng xv_seeding_bl = một bình luận của máy dưới bài người khác trên MỘT nền (youtube | facebook | x).
-- nen: nền của bài đích; url: link bài đích (FB / X không dựng được link từ video_id như YouTube); goc_chu (đã có từ 0500) giữ chữ bài đích để kiểm số.
-- kenh_id với FB / X = tác giả bài (handle X / tên Page FB) — không có sổ kênh mục tiêu, bài tìm thẳng theo từ khoá.
ALTER TABLE xv_seeding_bl ADD COLUMN IF NOT EXISTS nen text NOT NULL DEFAULT 'youtube', ADD COLUMN IF NOT EXISTS url text;
DROP INDEX IF EXISTS xv_seeding_bl_uq;
CREATE UNIQUE INDEX IF NOT EXISTS xv_seeding_bl_uq ON xv_seeding_bl (may, nen, video_id, coalesce(tra_loi_cho, ''));
CREATE INDEX IF NOT EXISTS xv_seeding_bl_nen ON xv_seeding_bl (may, nen, trang_thai);
