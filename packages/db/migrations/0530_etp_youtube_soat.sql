-- KÊNH YOUTUBE: CHỈ ĐỀ XUẤT PHIM CỦA KÊNH ĐÃ SOÁT (anh 15/12/2026: "Phải block + cấm để ko dùng đến chúng" + "vẫn giữ bộ lọc như chỉ làm phim Âu Mỹ").
-- Kín theo mặc định: kênh chưa soát bản quyền (soat_luc null) hoặc nhóm gốc ngoài nhóm được chạy (cong.NHOM_DUOC) thì phim của nó không vào danh sách chờ duyệt.
-- soat_luc = lúc soát bản quyền đạt · nhom_goc = nhóm diễn viên của kênh (au_my · da_mau · trung · an · latin · dong_a · hoat_hinh — cùng bộ etp.phim.nhom_goc).
alter table etp.kenh_youtube add column if not exists soat_luc timestamptz, add column if not exists nhom_goc text;
