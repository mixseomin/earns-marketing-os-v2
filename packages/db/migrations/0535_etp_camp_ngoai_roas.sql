-- Mức ROAS (ROAS goal Ad Set) của camp ĐỘI (anh 18/12/2026 "sao các camp của thành viên đội ko lấy được ROAS level"):
-- trước đây chỉ etp.camp (nhà) có cột roas; dong-bo.py đọc chi tiết camp đội nhưng bỏ source_payload → etp2 trả null cho mọi camp đội.
-- roas_doc = lúc đã đọc chi tiết có payload (camp bid ROAS chưa đọc thì máy lấp ngược tối đa 300 camp / lượt).
alter table etp.camp_ngoai add column if not exists roas numeric;
alter table etp.camp_ngoai add column if not exists roas_doc timestamptz;
