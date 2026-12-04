-- Tăng đã chốt, chưa chạy (anh 04/12/2026): máy luật luat-ethopex.py ghi mỗi lượt --json; etp2 Logs hiện mờ ở cột Tăng tại giờ chốt, ẩn khi nhật ký có lượt tăng thật.
create table if not exists etp.cho_tang (camp_id integer primary key, viec text not null, chu text, luc_chot timestamptz not null default now(), luc timestamptz not null default now());
