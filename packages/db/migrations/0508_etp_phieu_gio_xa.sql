-- PHIẾU LÊN CAMP KHÔNG ĐƯỢC LẶNG LẼ DỜI XA HƠN HAI KHUNG GẦN NHẤT (card #1989, anh 30/11/2026 "Sao lại ko đặt vào khung 7h sáng mai mà lại là 22h mai ?").
-- 30/11/2026 06:54 VN 21 phiếu (#153–#173) được ghi thẳng vào sổ ngoài nút Gửi của etp2 với giờ '2026-12-01 22:00', tu_do = false. Máy coi giờ khung trên phiếu là
-- "không sớm hơn" (nhan-ban.gio_len tu=…) nên 20 camp duyệt lúc 07:17–11:49 đều hẹn 22:00 01/12, bỏ qua khung 22:00 30/11 và 07:00 01/12.
-- Luật: giờ khung KHÔNG tự đặt (tu_do = false) chỉ được là một trong hai khung gần nhất lúc gửi — đúng hai nút chọn sẵn của ngăn Lên camp (etp-khung.haiKhung),
-- mà lần kế tiếp của mỗi khung luôn < bây giờ + 24 giờ + len_gio_cach_phut (10 phút). Giờ xa hơn = giờ anh tự đặt → phải mang tu_do = true (nút Gửi tự gắn),
-- không thì từ chối to ngay lúc ghi thay vì dời camp một ngày mà không ai biết. 'lich' (khung gần nhất lúc tạo camp) luôn hợp lệ.
CREATE OR REPLACE FUNCTION etp.phieu_gio_xa() RETURNS trigger LANGUAGE plpgsql AS $function$
begin
  if new.gio is not null and new.gio <> 'lich' and not coalesce(new.tu_do, false)
     and new.gio::timestamp >= (now() at time zone 'Asia/Ho_Chi_Minh') + interval '24 hours 10 minutes' then
    raise exception 'phiếu lên camp: giờ % xa hơn hai khung gần nhất (07:00 / 22:00 kế tiếp) — ghi gio = ''lich'' để lên khung gần nhất, hoặc tu_do = true nếu anh tự đặt đúng giờ này (#1989)', new.gio;
  end if;
  return new;
end $function$;
drop trigger if exists phieu_gio_xa on etp.phieu_len;
create trigger phieu_gio_xa before insert on etp.phieu_len for each row execute function etp.phieu_gio_xa();
