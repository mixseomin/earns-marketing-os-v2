# Ghép ảnh từng chi tiết (kho/chi-tiet/*.png) thành một bảng có tên tiếng Việt + cỡ đo lại (kho/cum-banh.json) → kho/cum-banh-chi-tiet.jpg
import json, sys
from PIL import Image, ImageDraw, ImageFont
K = sys.argv[1]; ten = json.load(open(f'{K}/chi-tiet/ten.json')); do = json.load(open(f'{K}/cum-banh.json'))['chi_tiet']
f = ImageFont.truetype('/System/Library/Fonts/Supplemental/Arial.ttf', 22); f2 = ImageFont.truetype('/System/Library/Fonts/Supplemental/Arial.ttf', 17)
C, W, H = 6, 340, 400; ds = list(ten); R = (len(ds) + C - 1) // C
o = Image.new('RGB', (C * W, R * H), 'white'); d = ImageDraw.Draw(o)
for i, t in enumerate(ds):
    x, y = i % C * W, i // C * H; a = Image.open(f'{K}/chi-tiet/{t}.png').convert('RGB').resize((W - 20, W - 20)); o.paste(a, (x + 10, y + 5))
    lo, hi = do[t]['hop_m']; c = [round(1000 * (hi[k] - lo[k])) for k in range(3)]
    d.text((x + W / 2, y + W - 8), ten[t], fill='black', font=f, anchor='ma')
    d.text((x + W / 2, y + W + 20), f'{c[0]} × {c[1]} × {c[2]} mm', fill=(90, 90, 90), font=f2, anchor='ma')
o.save(f'{K}/cum-banh-chi-tiet.jpg', quality=88); print(o.size)
