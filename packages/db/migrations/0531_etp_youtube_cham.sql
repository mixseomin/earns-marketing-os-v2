-- BỘ CHẤM PHIM YOUTUBE TRƯỚC KHI NHẬP ETHO (anh 17/12/2026 "bộ chấm phim Youtube cần chạy để review trước khi đẩy lên"):
-- apps/etp/cham_youtube.py chấm mỗi phim chờ duyệt bằng đúng luật tên phim (apps/etp/luat_ten_phim.py) + nhóm gốc AI (apps/etp/nhom_goc.cham_anh) trên poster + 3 khung YouTube.
-- cham = {ket: dat|loai|loi, ly, diem, diem_ct, the_loai, nhom, nhom_ly, chi}; etp2 chỉ cho ✓ Duyệt phim ket = dat.
alter table etp.phim_youtube add column if not exists cham jsonb, add column if not exists cham_luc timestamptz;
