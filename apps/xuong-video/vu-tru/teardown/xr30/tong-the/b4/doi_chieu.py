# BƯỚC 4 · ghép đôi tờ phối cảnh ↔ ảnh dựng (cùng máy ảnh b2/camera-pc.json) quanh các bánh → b4/doi-chieu-banh.png
# Chạy: python3 b4/doi_chieu.py (banh.py tự gọi sau khi chụp)
import os
from PIL import Image, ImageDraw
T = os.path.dirname(os.path.abspath(__file__))
to = Image.open(os.path.join(T, '..', 'b1', 'cat', 'phoi-canh.png')).convert('RGB')
dung = Image.open(os.path.join(T, 'xem-phoi-canh.png')).convert('RGB').resize(to.size, Image.LANCZOS)
KHUNG = {'bánh 1 trái (gần)': (0, 330, 700, 572), 'bánh 2–3 trái': (640, 230, 1090, 520)}
hang = []
for ten, k in KHUNG.items():
    a, b = to.crop(k), dung.crop(k); w, h = a.size
    o = Image.new('RGB', (w * 2 + 10, h + 26), (40, 42, 46)); o.paste(a, (0, 26)); o.paste(b, (w + 10, 26))
    d = ImageDraw.Draw(o); d.text((6, 6), f'TỜ · {ten}', fill=(255, 255, 255)); d.text((w + 16, 6), f'DỰNG · {ten}', fill=(255, 255, 255))
    hang.append(o)
W = max(o.width for o in hang); out = Image.new('RGB', (W, sum(o.height for o in hang)), (40, 42, 46)); y = 0
for o in hang: out.paste(o, (0, y)); y += o.height
out.save(os.path.join(T, 'doi-chieu-banh.png')); print('→', os.path.join(T, 'doi-chieu-banh.png'))
