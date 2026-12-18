-- SỔ ĐỔI TRẠNG THÁI CAMP ĐỘI (anh 18/12/2026 "Phần logs của mọi người sao có ít số liệu vậy?"): Logs vai người chỉ đọc etp.bac_ngoai — trigger
-- etp_camp_ngoai_bac chỉ bắt INSERT / đổi ngân sách, nên camp tắt / bật lại của đội không để lại dấu nào (Kiên 24 giờ: 58 camp mới, 0 lần tắt).
-- Trigger này ghi mỗi lần trạng thái camp_ngoai đổi (đồng bộ ghi đè trang_thai mỗi lượt — chỉ ghi khi giá trị thật sự khác).
create table if not exists etp.camp_tt_ngoai (
  id bigserial primary key,
  camp_id integer not null,
  luc timestamptz not null default now(),
  nguoi_id integer,
  truoc text,
  sau text,
  ngan_sach numeric
);
create index if not exists camp_tt_ngoai_nguoi_luc on etp.camp_tt_ngoai (nguoi_id, luc desc);
create index if not exists camp_tt_ngoai_camp on etp.camp_tt_ngoai (camp_id, luc);

create or replace function etp.ghi_tt_ngoai() returns trigger language plpgsql as $$
begin
  if new.trang_thai is distinct from old.trang_thai and old.trang_thai is not null and new.trang_thai is not null then
    insert into etp.camp_tt_ngoai (camp_id, nguoi_id, truoc, sau, ngan_sach)
    values (new.camp_id, (select nguoi_id from etp.tai_khoan where ad_account_id = new.ad_account_id), old.trang_thai, new.trang_thai, new.ngan_sach);
  end if;
  return new;
end $$;

drop trigger if exists etp_camp_ngoai_tt on etp.camp_ngoai;
create trigger etp_camp_ngoai_tt after update of trang_thai on etp.camp_ngoai for each row execute function etp.ghi_tt_ngoai();
