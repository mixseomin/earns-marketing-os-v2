-- KÊNH / PHIM YOUTUBE DÍNH BẢN QUYỀN → CẤM (anh 15/12/2026: "Nhiều phim họ lấy từ nguồn trả phí rồi đăng lên thì ko được phép chạy theo mô hình này !!
-- Phải block + cấm để ko dùng đến chúng"). Cấm ở tầng KÊNH: etp.kenh_youtube.cam = lý do (null = không cấm) → mọi phim của kênh chuyển trang_thai 'cam',
-- máy quét (apps/etp/phim_youtube.py) không quét lại kênh cấm và không đề xuất phim mới của nó; etp2 không cho duyệt / nhập phim 'cam'.
alter table etp.kenh_youtube add column if not exists cam text, add column if not exists cam_luc timestamptz;
comment on column etp.kenh_youtube.cam is 'lý do cấm kênh (bản quyền: phim lấy từ nguồn trả phí) — null = không cấm';
comment on column etp.phim_youtube.trang_thai is 'moi (chờ anh duyệt ở etp2) · duyet · bo · da_nhap (đã nhập lên Etho) · loi · cam (kênh dính bản quyền — không duyệt / nhập được)';
