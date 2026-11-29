-- #1977 (anh 29/11/2026): số tương tác bài post của camp (cảm xúc / bình luận / chia sẻ) — tín hiệu camp ổn hay không.
-- Ethopex API cấm cột tương tác (403 column not allowed), Page thuộc Ethopex nên khoá FB nhà không đọc được → máy đọc trang bài
-- bằng br KHÔNG ĐĂNG NHẬP (apps/xuong-video/scripts/ethopex/doc-tuong-tac.py, iMac). Một dòng mỗi bài mỗi ngày VN.
create table if not exists etp.bai_tuong_tac (
  bai text not null,                 -- mã bài như etp.camp.bai_viet (page_post)
  ngay date not null,                -- ngày VN của lượt đọc
  cam_xuc int,                       -- "All reactions"
  binh_luan int,                     -- "N comments" (không hiện = 0)
  chia_se int,                       -- "N shares" (không hiện = 0)
  trang_thai text not null default 'ok',   -- ok | chan (Facebook bắt đăng nhập) | loi (không mở được / bài đã xoá)
  ghi text,
  doc_luc timestamptz not null default now(),
  primary key (bai, ngay)
);
