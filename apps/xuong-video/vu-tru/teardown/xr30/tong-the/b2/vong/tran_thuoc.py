# Trần của thước dáng: IoU tối đa một bản dựng ĐẶC có thể đạt với mặt nạ bản vẽ = điểm xe / bóng đặc (lấp mọi lỗ kín).
# Trần < cổng thì cổng không bao giờ qua dù xe đúng → bộ điều phối không cho dựng (anh 06/12/2026 "không tiến được thì dừng tìm giải pháp khác").
# Thêm KHUNG (06/12/2026 16:15): mặt nạ phải phủ đúng khung xe của thước (±3 px mỗi chiều). Mặt nạ đặc nhưng cụt
# (do_bong cắt dải 1/18 đáy ở cả top → mất đuôi 0,45 m) vẫn cho trần 100% — đo độ đặc không thấy được mặt nạ thiếu.
# Dùng: python3 tran_thuoc.py <thư mục có mask-ve-top.png / mask-ve-rear.png> [thuoc-top-rear.json]
#   → JSON {"top": %, "rear": %, "khe_gam": bool (cột giữa rear, 12 px đáy là nền), "khung": {...}, "khung_dat": bool (khung ±3 px VÀ khe gầm)}
import json, os, sys
from PIL import Image, ImageDraw
kq, khung = {}, {}
thuoc = json.load(open(sys.argv[2])) if len(sys.argv) > 2 else None
for v in ('top', 'rear'):
    m = Image.open(os.path.join(sys.argv[1], f'mask-ve-{v}.png')).convert('L').point(lambda p: 0 if p < 128 else 255)
    f = Image.new('L', (m.width + 2, m.height + 2), 255); f.paste(m, (1, 1)); ImageDraw.floodfill(f, (0, 0), 128)
    xe, dac = m.histogram()[0], f.width * f.height - f.histogram()[128]
    kq[v] = round(100 * xe / dac, 1) if dac else 0.0
    if thuoc:
        x0, y0, x1, y1 = thuoc[f'{v}_px']; b = m.point(lambda p: 255 - p).getbbox() or (0, 0, 0, 0)
        khung[v] = [(b[2] - b[0]) - (x1 - x0), (b[3] - b[1]) - (y1 - y0)]
        if v == 'rear':  # KHE GẦM (06/12/2026 16:40): rear nhìn thấy đất dưới giữa xe; mặt nạ lấp dải đất giữa hai bánh vẫn đặc + đủ khung
            cx = (b[0] + b[2]) // 2; gam = [m.getpixel((cx, y)) for y in range(b[3] - 12, b[3])]
            kq['khe_gam'] = all(p == 255 for p in gam)
if thuoc:
    kq['khung'] = khung; kq['khung_dat'] = all(abs(d) <= 3 for l in khung.values() for d in l) and kq.get('khe_gam', True)
print(json.dumps(kq))
