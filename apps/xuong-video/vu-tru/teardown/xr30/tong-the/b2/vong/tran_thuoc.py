# Trần của thước dáng: IoU tối đa một bản dựng ĐẶC có thể đạt với mặt nạ bản vẽ = điểm xe / bóng đặc (lấp mọi lỗ kín).
# Trần < cổng thì cổng không bao giờ qua dù xe đúng → bộ điều phối không cho dựng (anh 06/12/2026 "không tiến được thì dừng tìm giải pháp khác").
# Dùng: python3 tran_thuoc.py <thư mục có mask-ve-top.png / mask-ve-rear.png>  → JSON {"top": %, "rear": %}
import json, os, sys
from PIL import Image, ImageDraw
kq = {}
for v in ('top', 'rear'):
    m = Image.open(os.path.join(sys.argv[1], f'mask-ve-{v}.png')).convert('L').point(lambda p: 0 if p < 128 else 255)
    f = Image.new('L', (m.width + 2, m.height + 2), 255); f.paste(m, (1, 1)); ImageDraw.floodfill(f, (0, 0), 128)
    xe, dac = m.histogram()[0], f.width * f.height - f.histogram()[128]
    kq[v] = round(100 * xe / dac, 1) if dac else 0.0
print(json.dumps(kq))
