-- NGUỒN PHIM YOUTUBE (anh 13/12/2026: "tìm nguồn phim mới trên youtube" — Etho cho lên camp phim lấy từ YouTube, kho Etho đã có 193 phim YouTube).
-- apps/etp/phim_youtube.py ghi: kênh phim ngắn (gốc = kênh của phim YouTube đã vào kho Etho + kênh tìm thấy qua tìm kiếm) → phim dài (bản full)
-- kèm lượt xem / ngày đăng, đánh dấu trùng kho Etho (cùng mã video hoặc cùng tên phim) để chỉ chọn phim CHƯA có ở Etho.
create table if not exists etp.kenh_youtube (
  url text primary key,              -- https://www.youtube.com/@handle (hoặc /channel/UC…)
  ten text,
  kenh_id text,                      -- UC… (đọc RSS lượt xem / ngày đăng)
  nguon text not null,               -- 'etho' = kênh có phim trong kho Etho · 'tim' = tìm thấy qua từ khoá
  so_phim_etho int not null default 0,
  quet_luc timestamptz,
  loi text,
  tao timestamptz not null default now()
);

create table if not exists etp.phim_youtube (
  video_id text primary key,
  ten text not null,
  kenh text,
  kenh_url text,
  thoi_luong int,                    -- giây
  luot_xem bigint,
  xem_dau bigint,                    -- lượt xem lần đầu thấy → tốc độ tăng giữa các lượt quét
  dang_luc timestamptz,              -- ngày đăng (RSS kênh — chỉ có cho ~15 video mới nhất mỗi kênh)
  nguon text,                        -- 'kenh' | 'tim'
  trung_etho bigint,                 -- content_id kho Etho trùng (null = chưa có ở Etho)
  trung_kieu text,                   -- 'ma' (cùng mã video) | 'ten' (cùng tên phim, nguồn khác)
  etho_kiem_luc timestamptz,         -- đã hỏi Crawl movie của Etho (POST /api/v2/movie/contents/crawl — CHỈ xem trước) xem phim đã có chưa
  trang_thai text not null default 'moi',   -- moi (chờ anh duyệt ở etp2) · duyet · bo · da_nhap (đã nhập lên Etho) · loi
  duyet_ai text, duyet_luc timestamptz, ly text,
  tim_thay timestamptz not null default now(),
  cap_nhat timestamptz not null default now()
);
create index if not exists phim_youtube_chua_co on etp.phim_youtube (luot_xem desc) where trung_etho is null;
