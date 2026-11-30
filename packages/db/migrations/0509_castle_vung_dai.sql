-- castle.vung: thêm loại vùng 'dai' = một dải ngang của mặt tường (apps/castle/scripts/chia-dai.mjs, anh 30/11/2026:
-- "phải chia -> vùng nhỏ hơn rồi làm từng cái một thì mới chuẩn"). hinh.cha = id mặt cha, hinh.d0/d1 = độ cao dải.
ALTER TABLE castle.vung DROP CONSTRAINT IF EXISTS vung_loai_check;
ALTER TABLE castle.vung ADD CONSTRAINT vung_loai_check CHECK (loai IN ('mat', 'mai', 'dai'));
