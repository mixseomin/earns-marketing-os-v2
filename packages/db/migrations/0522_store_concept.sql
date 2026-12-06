-- 💡 CONCEPT của Store (Kênh sản phẩm, anh 06/12/2026): ảnh ý tưởng mẫu mới — sinh từ Nano Banana (xuong-3d/_y-tuong/sinh.mjs),
-- hoặc thêm tay trên mos2 (tải ảnh lên / dán URL / chọn quảng cáo từ spy). Ảnh luôn chép về R2 (link ngoài như fbcdn hết hạn).
CREATE TABLE IF NOT EXISTS store_concept (
  id serial PRIMARY KEY,
  store_ma text NOT NULL,
  ten text NOT NULL,
  anh text NOT NULL,
  nguon text NOT NULL CHECK (nguon IN ('nano', 'anh', 'url', 'spy')),
  nguon_url text,
  ma text,
  prompt text,
  ghi text,
  trang_thai text NOT NULL DEFAULT 'moi' CHECK (trang_thai IN ('moi', 'chon', 'bo')),
  tao_luc timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS store_concept_store ON store_concept (store_ma, tao_luc DESC);
-- một mã ý tưởng (vd "2026-12-06/zellige-cuff") chỉ vào một lần — chạy lại sinh.mjs không đẻ bản trùng
CREATE UNIQUE INDEX IF NOT EXISTS store_concept_ma ON store_concept (store_ma, ma) WHERE ma IS NOT NULL;
