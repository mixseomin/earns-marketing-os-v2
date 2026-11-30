-- Bộ set Studio 2 theo BỐI CẢNH (anh 30/11/2026): xv_nhan_vat.mb_s2 = { vat } của anchor bối cảnh — shot gắn bối cảnh nào đứng trong bộ set đó. Không đụng xv_bo_set của studio.
ALTER TABLE xv_nhan_vat ADD COLUMN IF NOT EXISTS mb_s2 jsonb;
