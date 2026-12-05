# BƯỚC 4 · ghép đôi tờ phối cảnh ↔ ảnh dựng (cùng máy ảnh b2/camera-pc.json) quanh các bánh → b4/doi-chieu-banh.png
# Chạy: python3 b4/doi_chieu.py [ảnh dựng] [ảnh ra] [banh|gc|den|cap|bp|decal] (banh.py / giam_chan.py / den.py tự gọi sau khi chụp)
import os, sys
from PIL import Image, ImageDraw
T = os.path.dirname(os.path.abspath(__file__))
to = Image.open(os.path.join(T, '..', 'b1', 'cat', 'phoi-canh.png')).convert('RGB')
VAO, RA, BO = (sys.argv[1:4] + ['xem-phoi-canh.png', 'doi-chieu-banh.png', 'banh'][len(sys.argv[1:4]):])
dung = Image.open(os.path.join(T, VAO)).convert('RGB').resize(to.size, Image.LANCZOS)
KHUNG = {'banh': {'bánh 1 trái (gần)': (0, 330, 700, 572), 'bánh 2–3 trái': (640, 230, 1090, 520)},
         'gc': {'giảm chấn sau bánh 1': (520, 200, 820, 470), 'giảm chấn trước bánh 2': (700, 170, 960, 420)},
         'den': {'đèn mũi': (40, 140, 300, 340), 'dàn đèn nóc': (340, 10, 680, 130)},
         'cap': {'cáp hông trước': (150, 130, 640, 300), 'bó cáp sau': (560, 140, 1010, 320)},
         'bp': {'bệ phóng': (690, 0, 1000, 170)},
         'decal': {'30 + SCORPION hông': (600, 160, 820, 320), 'mũi SCORPION + Z-3': (80, 200, 300, 310), 'vành bánh 1': (440, 300, 660, 560)}}[BO]
hang = []
for ten, k in KHUNG.items():
    a, b = to.crop(k), dung.crop(k); w, h = a.size
    o = Image.new('RGB', (w * 2 + 10, h + 26), (40, 42, 46)); o.paste(a, (0, 26)); o.paste(b, (w + 10, 26))
    d = ImageDraw.Draw(o); d.text((6, 6), f'TỜ · {ten}', fill=(255, 255, 255)); d.text((w + 16, 6), f'DỰNG · {ten}', fill=(255, 255, 255))
    hang.append(o)
W = max(o.width for o in hang); out = Image.new('RGB', (W, sum(o.height for o in hang)), (40, 42, 46)); y = 0
for o in hang: out.paste(o, (0, y)); y += o.height
out.save(os.path.join(T, RA)); print('→', os.path.join(T, RA))
