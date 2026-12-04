-- SỐ NHƯ MÁY THẤY LÚC ĐÓ (#2046, anh 04/12/2026 "Số đo cùng giờ phải tính đến việc data bên etho về trễ").
-- etp.so_gio_camp bị ghi đè mỗi lượt đồng bộ bằng số đã về đủ → hôm qua ≤ 9h luôn đủ doanh thu, còn hôm nay ≤ 9h thì doanh thu mấy giờ gần nhất chưa về:
-- so "cùng giờ" bằng so_gio_camp làm hôm qua đẹp giả, hôm nay xấu giả. Bảng này chụp số cộng dồn TRONG NGÀY của từng camp ĐÚNG như máy thấy lúc chụp
-- (apps/etp/dong-bo.py, mỗi lượt 10 phút; mỗi giờ UTC một hàng, lượt sau trong cùng giờ ghi đè → hàng giờ H = lần chụp cuối của giờ H) —
-- so cùng giờ đọc etp.so_cung_luc(ngay): số của ngày đó như máy thấy lúc cùng giờ-phút hôm đó (nội suy giữa hai lần chụp kề nhau), cùng độ trễ với hôm nay.
create table if not exists etp.chup_camp_gio (
  camp_id bigint      not null,
  ngay    date        not null,   -- ngày số (UTC, như so_gio_camp)
  gio     smallint    not null,   -- giờ UTC lúc chụp
  chi     numeric     not null default 0,
  thu     numeric     not null default 0,
  luc     timestamptz not null default now(),
  primary key (camp_id, ngay, gio)
);
create index if not exists etp_chup_camp_gio_ngay on etp.chup_camp_gio (ngay, gio);

-- số ngày p_ngay của từng camp như máy thấy lúc cùng giờ-phút (UTC) với p_moc trên ngày đó. Trước lần chụp đầu ngày coi như 0 lúc 00:00 UTC.
create or replace function etp.so_cung_luc(p_ngay date, p_moc timestamptz default now())
returns table (camp_id bigint, chi numeric, thu numeric) language sql stable as $f$
  with t as (select ((p_ngay::timestamp + ((p_moc at time zone 'UTC') - (p_moc at time zone 'UTC')::date::timestamp)) at time zone 'UTC') moc,
                    (p_ngay::timestamp at time zone 'UTC') dau),
  ab as (
    select c.camp_id, t.moc, t.dau,
      (array_agg(c.luc order by c.luc desc) filter (where c.luc <= t.moc))[1] la,
      (array_agg(c.chi order by c.luc desc) filter (where c.luc <= t.moc))[1] ca,
      (array_agg(c.thu order by c.luc desc) filter (where c.luc <= t.moc))[1] ta,
      (array_agg(c.luc order by c.luc) filter (where c.luc > t.moc))[1] lb,
      (array_agg(c.chi order by c.luc) filter (where c.luc > t.moc))[1] cb,
      (array_agg(c.thu order by c.luc) filter (where c.luc > t.moc))[1] tb
    from etp.chup_camp_gio c cross join t where c.ngay = p_ngay group by c.camp_id, t.moc, t.dau),
  w as (select camp_id, coalesce(ca, 0) ca, coalesce(ta, 0) ta, cb, tb,
      case when lb is null then 0 else greatest(0, least(1, extract(epoch from moc - coalesce(la, dau)) / nullif(extract(epoch from lb - coalesce(la, dau)), 0))) end k
    from ab)
  select camp_id, ca + coalesce(cb - ca, 0) * k, ta + coalesce(tb - ta, 0) * k from w
$f$;
