-- Hàng đợi phiếu chặn nhầm phim nhóm 'da_mau' và phim anh đã bấm ⚡ Vượt chặn: hàm vẫn so nhom <> 'au_my' trong khi cổng lên camp (cong.NHOM_DUOC, anh 05/12/2026
-- "da_mau ko bị chặn. Sửa lại") và nút vượt (etp.phim.vuot_au_my_luc, anh 01/12/2026) đã cho qua. 14/12/2026 phiếu #554 phim 216076 (da_mau) của Plan Tạo mới chết oan.
-- Thân hàm = bản đang chạy trên box3 (15/12/2026), chỉ đổi đúng dòng điều kiện nhóm gốc.
CREATE OR REPLACE FUNCTION etp.day_hang_phieu()
 RETURNS integer
 LANGUAGE plpgsql
AS $function$
declare
  p record; tc jsonb; o jsonb; ban int; ten_phim text; nhom text; so int := 0;
begin
  perform pg_advisory_xact_lock(hashtext('etp.day_hang_phieu'));   -- hai lời gọi cùng lúc (gửi phiếu + nhịp 10 phút) không khởi trùng một phiếu
  -- QUÉT PHIẾU CHẾT trước vòng xếp (anh 29/11/2026 "sao vẫn còn 8 camp đang sản xuất"): việc dựng phía sau đã dừng mà phiếu vẫn 'dung'
  -- → treo mãi ở "Đang sản xuất" và chặn phiếu cùng phim + dạng xếp sau. Đóng theo trạng thái THẬT của việc dựng, chỉ khi việc đó cập nhật sau lần cuối phiếu đổi.
  update etp.phieu_len ph set trang_thai = 'loi', cap_nhat = now(),
      loi = 'máy dựng AD dừng ở bước ' || m.buoc || ': ' || left(coalesce(m.ghi, m.trang_thai), 200)
    from etp.mau_dung m
    where ph.trang_thai = 'dung' and ph.dang = 'AD' and m.mau = 'dt_anh_dong_logo' and m.content_id = ph.content_id
      and coalesce(m.tuy_chon ->> 'phieu', ph.id::text) = ph.id::text and m.trang_thai in ('loi', 'dung') and m.cap_nhat >= ph.cap_nhat - interval '5 minutes';
  update etp.phieu_len ph set cap_nhat = now(),
      trang_thai = case when d.trang_thai = 'huy' then 'huy' else 'loi' end,
      loi = 'dòng dựng #' || d.id || ' ' || case d.trang_thai when 'huy' then 'đã huỷ' when 'dung' then 'đã dừng' else 'lỗi' end
        || coalesce(': ' || left(d.ly_do, 200), '')
    from (select distinct on (x.phieu_id) x.* from etp.dong_phim x where x.phieu_id is not null order by x.phieu_id, x.id desc) d
    where ph.trang_thai = 'dung' and ph.dang <> 'AD' and d.phieu_id = ph.id and d.trang_thai in ('huy', 'dung', 'loi');
  for p in
    select distinct on (x.content_id, x.dang) x.* from etp.phieu_len x
    where x.trang_thai = 'xep' order by x.content_id, x.dang, x.gio nulls last, x.id
  loop
    -- phiếu trước cùng phim + dạng còn đang dựng → chờ tiếp
    if exists (select 1 from etp.phieu_len y where y.content_id = p.content_id and y.dang = p.dang and y.trang_thai = 'dung' and y.tao > now() - interval '2 days') then continue; end if;
    -- phim trong sổ cấm (xv_khoa_ngoai ethopex_phim_cam, anh 20/11/2026 "phim cấm là ko đc bật"): không khởi dựng dạng nào — 28/11/2026 phiếu AD #44 phim 105244 xếp lại vẫn được khởi
    if coalesce((select k.gia_tri ? p.content_id::text from xv_khoa_ngoai k where k.ten = 'ethopex_phim_cam'), false) then
      update etp.phieu_len set trang_thai = 'loi', loi = 'phim trong sổ cấm (ethopex_phim_cam) — không dựng', cap_nhat = now() where id = p.id;
      continue;
    end if;
    -- chỉ phim Âu-Mỹ, MỌI dạng kể cả AD (anh 29/11/2026 "Ko phải ÂU MỸ VẪN CẤM" — 0502 chỉ chặn ở nhánh dạng khác, phiếu AD lọt)
    select coalesce(f.ten, v.ten), f.nhom_goc into ten_phim, nhom
      from (select p.content_id) k left join etp.phim f using (content_id) left join etp.thu_vien_phim v using (content_id);
    if nhom is not null and nhom not in ('au_my', 'da_mau') and not exists (select 1 from etp.phim z where z.content_id = p.content_id and z.vuot_au_my_luc is not null) then
      update etp.phieu_len set trang_thai = 'loi', loi = 'phim nhóm gốc ''' || nhom || ''' — chỉ chạy phim Âu-Mỹ', cap_nhat = now() where id = p.id;
      continue;
    end if;
    tc := coalesce(p.tuy_chon, '{}'::jsonb);
    if p.dang = 'AD' then
      if exists (select 1 from etp.mau_dung m where m.mau = 'dt_anh_dong_logo' and m.content_id = p.content_id
                 and m.trang_thai in ('dang', 'cho', 'cho_nang_cap') and (m.tuy_chon is not null or m.trang_thai = 'dang')) then continue; end if;
      ban := greatest(1, coalesce(array_length(p.roas_ds, 1), 1));
      o := jsonb_strip_nulls(jsonb_build_object(
        'giong', case when tc ? 'giong' or tc ? 'cau' then jsonb_strip_nulls(jsonb_build_object('id', tc ->> 'cau', 'kieu', tc ->> 'giong')) end,
        'cta', case when tc ? 'cta' then jsonb_build_object('id', tc ->> 'cta') end));
      insert into etp.mau_dung (mau, content_id, buoc, trang_thai, ghi, ten_mau, tuy_chon)
        values ('dt_anh_dong_logo', p.content_id, 'cho', 'cho', 'camp đang sản xuất #' || p.id || ' — chờ máy dựng ' || ban || ' bản AD (iMac) nhận', 'Ảnh động logo gốc + CTA',
          jsonb_build_object('phieu', p.id, 'ban', ban) || case when o <> '{}'::jsonb then jsonb_build_object('o', o) else '{}'::jsonb end)
        on conflict (mau, content_id) do update set buoc = 'cho', trang_thai = 'cho', tuy_chon = excluded.tuy_chon, cap_nhat = now(), ghi = excluded.ghi
        where etp.mau_dung.trang_thai in ('loi', 'cho', 'xong', 'dung');
      if not found then continue; end if;   -- máy dựng AD đang ở trạng thái không nhận bản mới → chờ lượt sau
    else
      if exists (select 1 from etp.dong_phim d where d.content_id = p.content_id and d.loai = p.dang and d.trang_thai = 'chay') then continue; end if;
      insert into etp.dong_phim (content_id, ten, the_loai, loai, ai, so_camp, bo, phieu_id) values (p.content_id, ten_phim, null, p.dang, p.ai, null, null, p.id);
    end if;
    update etp.phieu_len set trang_thai = 'dung', cap_nhat = now() where id = p.id and trang_thai = 'xep';
    so := so + 1;
  end loop;
  return so;
end $function$;
