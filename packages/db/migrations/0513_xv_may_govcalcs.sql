-- MÁY GOVCALCS (anh 02/12/2026 "Mở thêm kênh cho site govcalcs đang lên"; anh chọn ĐĂNG CHUNG Page Military Markdown — không đổi tên / tạo Page mới).
-- Site govcalcs.com: máy tính trợ cấp + thuế Mỹ (Social Security, RMD, capital gains, child tax credit, paycheck). Nhóm góc spy #11310 "GovCalcs: US benefits & tax".
-- Sự thật: apps/xuong-video/su-that/govcalcs.md (số liệu site tự công bố, năm thuế 2026). Ba nền Facebook = đúng Page/acct của militarycalc (graph 104688682357504, acct 63):
-- nhịp an toàn tính theo TÀI KHOẢN nên hai máy chia chung trần của Page, không thêm bài quá trần.
INSERT INTO xv_may (ma, ten, du_an, muc_dich, mau, nguon, luat, dang, chay, goc_sp, site_dich, ngach)
SELECT 'govcalcs', 'GovCalcs', 'govcalcs', 'Máy tính trợ cấp + thuế Mỹ miễn phí (Social Security, RMD, thuế lãi vốn, child tax credit, lương thực nhận) · govcalcs.com',
  'canh-dong', '{}'::jsonb,
  '["Chỉ dùng sự thật trong su-that/govcalcs.md (số năm thuế 2026 site tự công bố)", "Chỉ quảng bá công cụ LIVE; công cụ ghi soon (IRMAA, hộ chiếu, overtime, SNAP, Medicaid) không hứa", "Link đích https://govcalcs.com/ (gắn UTM theo nền)"]'::jsonb,
  (SELECT jsonb_agg(jsonb_set(e, '{kem}', to_jsonb('link govcalcs.com trong bình luận · Graph API (box3)'::text)) ORDER BY o)
     FROM xv_may m, jsonb_array_elements(m.dang) WITH ORDINALITY x(e, o) WHERE m.ma = 'militarycalc' AND e->>'nen' IN ('facebook', 'fb_anh', 'fb_link')),
  true, '{11310}', 'govcalcs.com', '{san-pham,moi}'
WHERE EXISTS (SELECT 1 FROM xv_may WHERE ma = 'militarycalc')
ON CONFLICT (ma) DO NOTHING;
