-- KHO Ý TƯỞNG BỐ CỤC THUMBNAIL / POSTER (anh 07/12/2026: "có nhiều kiểu bố cục làm poster, thumbnail… có thư viện git… Dùng git nào thì lưu vào Kênh").
-- Ghi nguồn vào Thư viện thiết kế (nhánh anh-bia) + gắn vào máy kênh Mabel & Tup (xv_may.nguon.thu_vien) để kênh biết bìa lấy bố cục từ đâu.
INSERT INTO thu_vien (ten, nhanh, mo_ta, cach_dung, nguon_url, tac_gia, giay_phep, the) VALUES (
  'Crello — kho bố cục thiết kế thật (cyberagent/crello)',
  '{anh-bia}',
  'Khoảng 23.000 mẫu thiết kế thật của Crello/VistaCreate do CyberAgent AI Lab công bố. Mỗi mẫu ghi từng phần tử: loại (ảnh / chữ / hình SVG / nền màu), toạ độ, góc xoay, độ mờ, cỡ chữ, canh lề, màu. Có các mẫu khổ 16:9 đúng khổ thumbnail YouTube.',
  'Lấy kho: node apps/xuong-video/scripts/bo-cuc/lay-crello.mjs → apps/xuong-video/src/lib/xuong-video/bo-cuc/crello-16x9.json (toạ độ chuẩn hoá 0..1) + ảnh xem trước bo-cuc/xem/<id>.png. Bìa tập chọn một mẫu chưa dùng ở tập gần đây, đặt khung phim vào ô ảnh lớn nhất, tiêu đề vào khối chữ lớn nhất, hình/nền tô màu thương hiệu kênh.',
  'https://huggingface.co/datasets/cyberagent/crello', 'CyberAgent AI Lab', 'CDLA-Permissive-2.0',
  '{thumbnail,poster,bố cục,layout,crello,16:9}'
) ON CONFLICT DO NOTHING;

UPDATE xv_may SET nguon = coalesce(nguon, '{}'::jsonb) || jsonb_build_object('thu_vien', jsonb_build_array(jsonb_build_object(
  'ten', 'Crello bố cục 16:9', 'url', 'https://huggingface.co/datasets/cyberagent/crello', 'dung_cho', 'bìa tập (giay-cat/bia-tap.mjs)')))
WHERE ma = 'momo-pip';
