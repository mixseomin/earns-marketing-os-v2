-- LƯỢT 2 THÊM NGUỒN NC (anh 09/12/2026 23:18 VN: "thay đổi việc bật lại camp cũ mà sẽ dùng creative camp đó để lên vào camp mới"):
-- rs = creative camp bị luật RS tắt (như cũ) · nc = creative camp đang nghỉ luật NC — lich-gio.py không bật lại nữa, apps/etp/luot2.py lên camp ★ ROAS mới.
alter table etp.luot2 add column if not exists nguon text not null default 'rs';
