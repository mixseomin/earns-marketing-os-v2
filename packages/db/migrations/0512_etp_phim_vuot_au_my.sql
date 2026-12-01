-- VƯỢT CHẶN ÂU-MỸ (anh 01/12/2026 "Cần option vượt chặn"): anh bấm ⚡ Vượt chặn trên thẻ Chờ lên etp2 → phim này miễn luật chỉ-Âu-Mỹ ở cổng lên camp
-- (apps/etp/cong.py phim_mien_au_my). nhom_goc giữ nguyên (vẫn hiện đúng nhóm), chỉ ghi lúc + ai vượt.
ALTER TABLE etp.phim ADD COLUMN IF NOT EXISTS vuot_au_my_luc timestamptz;
ALTER TABLE etp.phim ADD COLUMN IF NOT EXISTS vuot_au_my_ai text;
