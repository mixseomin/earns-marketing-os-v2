# BƯỚC 6 · ghép 4 ảnh tư thế (khop_rig.py chụp _tt*.png, nhãn trong _tu-the.json) thành tờ b6/xem-rig-tu-the.png nền xám, rồi xoá ảnh lẻ.
import os, json
from PIL import Image, ImageDraw
T = os.path.dirname(os.path.abspath(__file__))
ds = json.load(open(os.path.join(T, '_tu-the.json')))
im = [Image.open(os.path.join(T, f)).convert('RGB') for f, _ in ds]
w, h = im[0].size; out = Image.new('RGB', (w * 2 + 10, (h + 30) * 2 + 10), (40, 42, 46)); d = ImageDraw.Draw(out)
for i, (a, (f, nhan)) in enumerate(zip(im, ds)):
    x, y = (i % 2) * (w + 10), (i // 2) * (h + 40)
    out.paste(a, (x, y + 30)); d.text((x + 8, y + 8), nhan, fill=(255, 255, 255))
out.save(os.path.join(T, 'xem-rig-tu-the.png'))
for f, _ in ds: os.remove(os.path.join(T, f))
os.remove(os.path.join(T, '_tu-the.json'))
print('→', os.path.join(T, 'xem-rig-tu-the.png'))
