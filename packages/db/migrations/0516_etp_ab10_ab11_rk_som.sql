-- AB10 / AB11 — RK TĂNG SỚM (anh 04/12/2026: "làm cái ab để tăng sớm hơn 1 ngày và cái nữa sớm hơn 2 ngày so với RK … Mỗi mẫu 10 camp").
-- RK chờ 3 ngày đã khép liền đều ROI ≥ 50% mới tăng ★ ROAS một bậc ($5 → $10 → $15 → $20). Camp đủ mọi điều kiện RK (hôm qua chi ≥ 80% ngân sách + ROI ≥ 50%,
-- ngân sách yên, hôm nay chưa đổi) nhưng mới đạt 1 ngày liền → AB10 (sớm 2 ngày), đạt 2 ngày liền → AB11 (sớm 1 ngày).
-- thu = tăng MỘT bậc ngay (một lần / camp, sau đó theo RK) · doi = giữ, chờ đủ 3 ngày như RK. Camp vào nhánh đang ít camp hơn (cặp), mỗi nhánh tối đa 10 camp.
-- Máy luật (luat-ethopex.py, khối RK) chia nhánh + ghi etp.camp_ab lúc camp chạm điều kiện; lệnh tăng đi đường tang_roas của worker như RK.
insert into etp.ab (ma, kieu, ten, gia_thuyet, bat_dau, ket_thuc, cach_chia, nhanh, mau) values
 ('AB10', 'rk_som2', 'RK tăng sớm 2 ngày (đạt 1 ngày)',
  '★ ROAS mới đạt 1 ngày đã khép (chi ≥ 80% ngân sách + ROI ≥ 50%): tăng một bậc ngay có hơn chờ đủ 3 ngày như RK? Số nhà 14 ngày: đạt RK 19 lượt → hôm sau ROI +32%; tăng ngay ngày đầu 6 lượt → +10% (mỏng).',
  '2026-12-05', '2026-12-25', 'camp chạm điều kiện vào nhánh đang ít camp hơn (cặp), mỗi nhánh tối đa 10 camp', jsonb_build_object(
    'thu', jsonb_build_object('ten', 'tăng một bậc ngay', 'cach', 'tang'),
    'doi', jsonb_build_object('ten', 'chờ đủ 3 ngày như RK', 'cach', 'giu')), '{"camp": 10, "chi": 100, "ngay": 4}'),
 ('AB11', 'rk_som1', 'RK tăng sớm 1 ngày (đạt 2 ngày liền)',
  '★ ROAS đạt 2 ngày đã khép liền (ROI ≥ 50%, hôm qua chi ≥ 80% ngân sách): tăng một bậc ngay có hơn chờ ngày thứ 3 như RK?',
  '2026-12-05', '2026-12-25', 'camp chạm điều kiện vào nhánh đang ít camp hơn (cặp), mỗi nhánh tối đa 10 camp', jsonb_build_object(
    'thu', jsonb_build_object('ten', 'tăng một bậc ngay', 'cach', 'tang'),
    'doi', jsonb_build_object('ten', 'chờ đủ 3 ngày như RK', 'cach', 'giu')), '{"camp": 10, "chi": 100, "ngay": 4}')
on conflict (ma) do nothing;
