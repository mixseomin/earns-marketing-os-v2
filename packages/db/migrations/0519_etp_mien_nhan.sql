-- Miền được nhận khi lên / nhân bản camp (anh 04/12/2026 "lỗi khi lên camp clone do domain mới applodo.com. Hãy accept domain đó và mở rộng thêm ra").
-- mien_len vẫn là miền mặc định cho bài mới; bài cũ / ad mang miền trong mien_nhan cũng lên được. Thêm miền = thêm phần tử vào mảng này.
insert into etp.cau_hinh (khoa, gia_tri, ghi) values ('mien_nhan', '["marcusbeilby.com", "applodo.com"]'::jsonb,
  'miền được nhận cho bài cũ / ad khi lên + nhân bản camp (ethopex_api.mien_nhan, nhan-ban.MIEN_NHAN) — anh 04/12/2026')
on conflict (khoa) do nothing;
