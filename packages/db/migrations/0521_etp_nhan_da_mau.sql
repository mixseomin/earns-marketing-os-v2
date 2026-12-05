-- NHẬN PHIM: nhóm gốc da_mau được nhận / chạy như Âu-Mỹ (anh 05/12/2026 "da_mau ko bị chặn. Sửa lại") — cùng tập với cong.NHOM_DUOC (apps/etp/cong.py).
-- Thay thân hàm của trigger etp_phim_nhan_au_my (0410); trigger giữ nguyên.
create or replace function etp.chan_nhan_ngoai_au_my() returns trigger language plpgsql as $$
declare g text;
begin
  select nhom_goc into g from etp.phim where content_id = new.content_id;
  if coalesce(g, '') not in ('au_my', 'da_mau') then
    raise exception 'phim % chưa xác định nhóm gốc Âu-Mỹ (nhóm gốc: %) — không nhận (chỉ chạy phim Âu-Mỹ + da_mau, anh 29/10 + 02/11 + 05/12/2026)', new.content_id, coalesce(g, 'chưa chấm');
  end if;
  return new;
end $$;
