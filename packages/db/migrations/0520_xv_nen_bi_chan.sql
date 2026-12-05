-- Ảnh / video nền bị Phòng Nội dung chặn (logo, watermark, lệch chủ đề) — sổ VĨNH VIỄN, máy chọn ảnh (may.ts › nenKhongLay) không bao giờ lấy lại.
-- Trước đây chỉ có cham.nen_bo trên từng video, lượt chấm sau ghi đè mất → ảnh logo bỏ ở #2088 bị #2086 nhặt lại (05/12/2026).
CREATE TABLE IF NOT EXISTS xv_nen_bi_chan (
  url text PRIMARY KEY,
  ly_do text,
  video_id integer,
  luc timestamptz NOT NULL DEFAULT now()
);
INSERT INTO xv_nen_bi_chan (url, ly_do, video_id)
  SELECT cham->>'nen_bo', 'nạp từ cham.nen_bo', id FROM xv_may_video WHERE coalesce(cham->>'nen_bo', '') <> ''
  ON CONFLICT (url) DO NOTHING;
