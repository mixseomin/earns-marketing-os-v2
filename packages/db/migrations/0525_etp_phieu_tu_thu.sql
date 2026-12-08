-- phiếu lỗi tạm thời tự xếp lại (apps/etp/hang_phieu.py SQL_XEP_LAI) — đếm lượt để không lặp vô hạn
alter table etp.phieu_len add column if not exists lan_tu_thu int not null default 0;
