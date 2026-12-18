-- Mã bài post của ad camp ĐỘI (anh 18/12/2026 "Fix phim chưa có ảnh" #153563): bản "Dup by <tên phim>…" của Ethopex dùng lại bài cũ,
-- ad trả creative 0 và tên không ghi mã camp gốc → creative trống. dong-bo.py lưu effective_object_story_id rồi thừa hưởng creative / phim từ camp cùng bài.
alter table etp.camp_ngoai add column if not exists bai_viet text;
create index if not exists camp_ngoai_bai_viet on etp.camp_ngoai (bai_viet) where bai_viet is not null;
