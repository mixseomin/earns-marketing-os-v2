-- CHỈ SỐ QUAN TÂM CỦA PHIM trên nền tảng gốc (anh 03/12/2026: "lấy và lưu các chỉ số lượt xem, lượt like … làm cơ sở chọn tiếp phim để lên camp").
-- apps/etp/chi_so_phim.py đọc trang phim (ReelShort / DramaBox / NetShort) mỗi ngày một lần / phim, mỗi ngày một hàng → xem được đà tăng.
-- Cột trống = nền tảng đó không công bố số ấy (ReelShort: lưu + điểm; DramaBox: lượt xem + theo dõi; NetShort: thích + theo dõi).
create table if not exists etp.chi_so_phim (
  content_id  bigint not null,
  ngay        date   not null default (now() at time zone 'Asia/Ho_Chi_Minh')::date,
  nguon       text,
  url         text,
  luot_xem    bigint,
  thich       bigint,
  theo_doi    bigint,
  luu         bigint,
  diem        numeric(3,1),
  so_danh_gia bigint,
  loi         text,
  luc         timestamptz not null default now(),
  primary key (content_id, ngay)
);
create index if not exists chi_so_phim_luc on etp.chi_so_phim (luc);

-- bản mới nhất mỗi phim + mức tăng so với lần đọc ≥ 6 ngày trước (đà quan tâm)
create or replace view etp.chi_so_phim_moi as
select m.*,
       m.luot_xem - c.luot_xem as tang_xem_7n,
       m.thich    - c.thich    as tang_thich_7n,
       m.theo_doi - c.theo_doi as tang_theo_doi_7n,
       m.luu      - c.luu      as tang_luu_7n
  from (select distinct on (content_id) * from etp.chi_so_phim where loi is null order by content_id, ngay desc) m
  left join lateral (select * from etp.chi_so_phim c where c.content_id = m.content_id and c.loi is null and c.ngay <= m.ngay - 6
                      order by c.ngay desc limit 1) c on true;
