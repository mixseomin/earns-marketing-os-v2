# b1-lech: bảng lệch giữa 3 hình (TOP · REAR · phối cảnh) + thông số, mỗi dòng một QUYẾT ĐỊNH số dùng cho bước 2.
# Đọc b1/kich-thuoc.json + b1/camera.json → ghi b1/lech.json + ghi vào sổ tiến độ (b1-lech).
# Chạy: python3 b1/lech.py
import json, os, subprocess, sys
D = os.path.dirname(os.path.abspath(__file__))
m = json.load(open(f'{D}/kich-thuoc.json'))['m']; cam = json.load(open(f'{D}/camera.json'))
pt = lambda a, b: round(abs(a - b) / min(a, b) * 100)
BANG = [   # (mục, nguồn A, nguồn B, lệch %, chọn, lý do)
    ('Ø bánh', f'TOP {m["banh_dk_top"]}', f'REAR {m["banh_dk_rear"]}', pt(m['banh_dk_top'], m['banh_dk_rear']),
     round((m['banh_dk_top'] + m['banh_dk_rear']) / 2, 2), 'trung bình hai hình; b2-cong chấm bóng cả TOP lẫn REAR với số này'),
    ('Rộng thân', f'TOP {m["than_rong_top"]}', f'REAR {m["than_rong_rear"]}', pt(m['than_rong_top'], m['than_rong_rear']),
     m['than_rong_top'], f'TOP đo lòng thân giữa xe; REAR {m["than_rong_rear"]} là hông loe ngang cụm đèn sau → dựng loe riêng'),
    ('Cao tổng', 'thông số 3,2', f'REAR {m["xe_cao"]}', pt(3.2, m['xe_cao']), 3.2,
     'thông số thắng; REAR cắt mất đầu ăng-ten và nóc bệ phóng nên thấp hơn'),
    ('Rộng tổng ↔ vệt bánh', 'thông số 3,6', f'vệt {m["vet_banh"]} + rộng lốp {m["banh_rong_top"]} = {round(m["vet_banh"] + m["banh_rong_top"], 2)}',
     pt(3.6, m['vet_banh'] + m['banh_rong_top']), 3.6, 'rộng tổng tính tới mép đùm/chắn bùn ngoài lốp; vệt bánh giữ 2,65'),
    ('Khoảng trục', f'TOP {m["truc_1_2"]} / {m["truc_2_3"]}', 'phối cảnh 391 px / 84 px', None, f'{m["truc_1_2"]} / {m["truc_2_3"]}',
     f'phối cảnh vẽ dồn bánh sau {cam["kiem_phoi_canh"]["dum3_ve_don_px"]} px, không camera nào khớp → bỏ phối cảnh cho số đo'),
    ('Bệ phóng', 'TOP: không vẽ', f'REAR rộng {m["be_phong_rong"]}, nghiêng trái', None, m['be_phong_rong'],
     'vị trí ngang lấy REAR, vị trí dọc (sau cabin) lấy phối cảnh — chỉ làm vị trí, không làm số'),
    ('Ăng-ten', f'REAR ≥ {m["ang_ten_cao"]} (cắt)', 'phối cảnh: thấy trọn', None, f'≥ {m["ang_ten_cao"]}',
     'chiều cao lấy theo tỉ lệ với cao thân trên phối cảnh khi dựng b4, ghi nhãn "suy ra"'),
    ('Ống phóng', 'hình vẽ 10', 'chữ trên tờ 12', None, 10, 'anh chốt theo hình vẽ (10)'),
]
ra = [dict(zip(('muc', 'nguon_a', 'nguon_b', 'lech_phan_tram', 'chon', 'ly_do'), r)) for r in BANG]
json.dump({'bang': ra, 'nguon': ['b1/kich-thuoc.json', 'b1/camera.json']}, open(f'{D}/lech.json', 'w'), ensure_ascii=False, indent=1)
for r in ra: print(f"{r['muc']:22s} {r['nguon_a']:22s} | {r['nguon_b']:34s} | {str(r['lech_phan_tram'] or '—'):>3s}% → {r['chon']}")
kq = ' · '.join(f"{r['muc']}: {r['chon']}" for r in ra)
subprocess.run([sys.executable, f'{D}/../tien_do.py', 'dat', 'b1-lech', 'xong', '--ket-qua', f'{len(ra)} mục lệch, đã chốt số dùng cho b2 — {kq}. Chi tiết + lý do: b1/lech.json.',
                '--diem', f'so_muc={len(ra)}', '--diem', f'lech_lon_nhat_pt={max(r["lech_phan_tram"] or 0 for r in ra)}', '--nguon', 'b1/lech.py'], check=True)
