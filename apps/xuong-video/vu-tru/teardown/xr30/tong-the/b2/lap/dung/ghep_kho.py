# Ghép ảnh từng chi tiết của một module thành bảng có tên tiếng Việt + cỡ đo lại.
# Dùng: python3 ghep_kho.py <kho> [module=cum-banh]  → ảnh lấy ở kho/<thư mục ảnh>/ (cum-banh: chi-tiet, module khác: chi-tiet-<module>), số đo ở kho/<module>.json → kho/<module>-chi-tiet.jpg
import json, sys
from PIL import Image, ImageDraw, ImageFont
K = sys.argv[1]; MD = sys.argv[2] if len(sys.argv) > 2 else 'cum-banh'; TM = 'chi-tiet' if MD == 'cum-banh' else f'chi-tiet-{MD}'
ten = json.load(open(f'{K}/{TM}/ten.json')); do = json.load(open(f'{K}/{MD}.json'))['chi_tiet']
f = ImageFont.truetype('/System/Library/Fonts/Supplemental/Arial.ttf', 22); f2 = ImageFont.truetype('/System/Library/Fonts/Supplemental/Arial.ttf', 17)
C, W, H = 6, 340, 400; ds = list(ten); R = (len(ds) + C - 1) // C
o = Image.new('RGB', (C * W, R * H), 'white'); d = ImageDraw.Draw(o)
for i, t in enumerate(ds):
    x, y = i % C * W, i // C * H; a = Image.open(f'{K}/{TM}/{t}.png').convert('RGB').resize((W - 20, W - 20)); o.paste(a, (x + 10, y + 5))
    lo, hi = do[t]['hop_m']; c = [round(1000 * (hi[k] - lo[k])) for k in range(3)]
    d.text((x + W / 2, y + W - 8), ten[t], fill='black', font=f, anchor='ma')
    d.text((x + W / 2, y + W + 20), f'{c[0]} × {c[1]} × {c[2]} mm', fill=(90, 90, 90), font=f2, anchor='ma')
o.save(f'{K}/{MD}-chi-tiet.jpg', quality=88); print(o.size)
