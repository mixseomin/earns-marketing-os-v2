-- 💡 Concept → máy TỰ LÀM (anh 06/12/2026: "Chọn thì sẽ có agents sx toàn bộ … ko phụ thuộc vào chat này … SX xong đăng lên các nơi luôn").
-- Bấm "Chọn làm" = xếp hàng (chon). Máy iMac (xuong-3d/tu-lam.mjs, việc nền "Xưởng 3D - tự làm mẫu") nhận một concept → dang_lam,
-- sản xuất theo khuôn 9 bước + đăng lên các chợ → xong, hoặc loi kèm câu lỗi. ket_qua = câu máy báo (mã mẫu Kênh, link chợ / lỗi).
ALTER TABLE store_concept DROP CONSTRAINT IF EXISTS store_concept_trang_thai_check;
ALTER TABLE store_concept ADD CONSTRAINT store_concept_trang_thai_check CHECK (trang_thai IN ('moi', 'chon', 'dang_lam', 'xong', 'loi', 'bo'));
ALTER TABLE store_concept ADD COLUMN IF NOT EXISTS ket_qua text;
ALTER TABLE store_concept ADD COLUMN IF NOT EXISTS doi_luc timestamptz;
