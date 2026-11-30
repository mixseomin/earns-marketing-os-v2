-- Mặt bằng RIÊNG của Studio 2 (anh 30/11/2026: 2D / 3D của studio2 không phụ thuộc studio): xv_canh.mb_s2 = máy + chỗ đứng của shot, xv_tap.mb_s2 = { set: { vat } } bộ set của tập.
-- Không đụng may_3d / xv_bo_set của studio (cổng keyframe studio đòi khung xám Blender khi shot thuộc bộ set studio).
ALTER TABLE xv_canh ADD COLUMN IF NOT EXISTS mb_s2 jsonb;
ALTER TABLE xv_tap ADD COLUMN IF NOT EXISTS mb_s2 jsonb;
