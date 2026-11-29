-- LOGO LỖI (anh 29/11/2026, thẻ Chờ lên #149 "They Turned In Their Savior": "Creative này lỗi logo. Tao cần thêm option để báo sửa lại logo. Bấm xong thì chúng mày tự fix lại"):
-- một dòng / phim. nguon 'anh' = nút 🔧 Logo lỗi ở etp2 Chờ lên · 'may' = cổng logo của dung-mau.py (phòng nội dung) chặn logo kiểu dải poster.
-- xu_ly null = chưa sửa → dung-mau.logo_goc bỏ logo đã nhớ (đổi tên, không xoá), tách lại từ đầu, cấm dải poster; tách sạch thì ghi xu_ly + kieu_moi.
create table if not exists etp.logo_loi (
  content_id integer primary key,
  nguon text not null default 'anh',
  cho_len_id integer,
  ai text,
  luc timestamptz not null default now(),
  huong_dan text,
  xu_ly timestamptz,
  kieu_moi text
);
