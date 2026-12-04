-- A/B RK ba nhóm cố định (anh 04/12/2026: "AB.RK.3 (đối chứng = 3 ngày), AB.RK.2, AB.RK.1 — tên phải có ý nghĩa ngay, gọn";
-- "set cho các camp tham gia tương ứng để nhìn. Ko để tự do"). Đổi tên AB10 / AB11 (chưa có camp nào), thêm nhóm đối chứng,
-- gán sẵn 10 camp / nhóm: 30 camp ★ ROAS $5 lô 01–03/12 có chi hôm 03/12 ≥ $4, xếp theo số ngày liền đạt rồi ROI 03/12, chia lần lượt 1-2-3.
update etp.ab set ma = 'AB.RK.1', kieu = 'rk_1', ten = 'RK tăng khi đạt 1 ngày', bat_dau = '2026-12-04',
  cach_chia = 'gán tay 04/12: 30 camp xếp theo ROI 03/12, chia lần lượt vào 3 nhóm, 10 camp / nhóm',
  nhanh = '{"thu": {"ten": "tăng khi đạt 1 ngày", "cach": "tang"}, "doi": {"ten": "—", "cach": "giu"}}'::jsonb where ma = 'AB10';
update etp.ab set ma = 'AB.RK.2', kieu = 'rk_2', ten = 'RK tăng khi đạt 2 ngày liền', bat_dau = '2026-12-04',
  cach_chia = 'gán tay 04/12: 30 camp xếp theo ROI 03/12, chia lần lượt vào 3 nhóm, 10 camp / nhóm',
  nhanh = '{"thu": {"ten": "tăng khi đạt 2 ngày liền", "cach": "tang"}, "doi": {"ten": "—", "cach": "giu"}}'::jsonb where ma = 'AB11';
insert into etp.ab (ma, kieu, ten, gia_thuyet, bat_dau, ket_thuc, cach_chia, nhanh, trang_thai, mau)
values ('AB.RK.3', 'rk_3', 'Đối chứng: RK đủ 3 ngày', 'Nhóm đối chứng của AB.RK.1 / AB.RK.2: camp theo luật RK thường (đủ 3 ngày đã khép liền ROI ≥ 50% mới tăng).',
  '2026-12-04', '2026-12-25', 'gán tay 04/12: 30 camp xếp theo ROI 03/12, chia lần lượt vào 3 nhóm, 10 camp / nhóm',
  '{"thu": {"ten": "—", "cach": "tang"}, "doi": {"ten": "đối chứng, đủ 3 ngày", "cach": "giu"}}'::jsonb, 'dang', '{"chi": 100, "camp": 10, "ngay": 4}'::jsonb)
on conflict (ma) do nothing;
insert into etp.camp_ab (camp_id, ab, nhanh)
select x.camp_id, x.ab, case when x.ab = 'AB.RK.3' then 'doi' else 'thu' end
from (values
  (120511,'AB.RK.1'),(120529,'AB.RK.1'),(120512,'AB.RK.1'),(120495,'AB.RK.1'),(120563,'AB.RK.1'),(120484,'AB.RK.1'),(120519,'AB.RK.1'),(120533,'AB.RK.1'),(116010,'AB.RK.1'),(120497,'AB.RK.1'),
  (120510,'AB.RK.2'),(118464,'AB.RK.2'),(120509,'AB.RK.2'),(117762,'AB.RK.2'),(118467,'AB.RK.2'),(118463,'AB.RK.2'),(120508,'AB.RK.2'),(120785,'AB.RK.2'),(120560,'AB.RK.2'),(120514,'AB.RK.2'),
  (118465,'AB.RK.3'),(120638,'AB.RK.3'),(120566,'AB.RK.3'),(120490,'AB.RK.3'),(120501,'AB.RK.3'),(120503,'AB.RK.3'),(120567,'AB.RK.3'),(120153,'AB.RK.3'),(118091,'AB.RK.3'),(118917,'AB.RK.3')
) as x(camp_id, ab)
where exists (select 1 from etp.camp c where c.camp_id = x.camp_id)
on conflict (camp_id) do nothing;
