# Ảnh CỔNG cho anh duyệt sau mỗi pha dựng: bản vẽ (trái) ↔ bản dựng (phải), TOP + REAR, kèm số dòng bảng đạt.
# python3 cong_anh.py <repo xr30-dung> <tệp đo json> <ảnh ra .jpg> [<tệp đo trước json>] [<do-bong.json>]
import json, sys
from PIL import Image, ImageDraw, ImageFont

R, DO, RA = sys.argv[1:4]
TRUOC = sys.argv[4] if len(sys.argv) > 4 else None
H = 320


def mo(p, mau=None):
    a = Image.open(p).convert('RGB')
    return a.resize((round(a.width * H / a.height), H))


try:
    F = ImageFont.truetype('/System/Library/Fonts/Supplemental/Arial Unicode.ttf', 20)
except OSError:
    F = ImageFont.load_default()

BONG = json.load(open(sys.argv[5])) if len(sys.argv) > 5 else None


def trung(v):
    # IoU theo bộ đo dáng của máy đo (cong-cu/do_bong.py, cùng thang mét, không kéo giãn) — không tự đo ở đây
    return f"{BONG[v]['iou_pct']:.1f}" if BONG else '?'


hang = []
for v in ('top', 'rear'):
    g = Image.open(f'{R}/de/{v}.png')
    hang.append((v.upper(), mo(f'{R}/de/{v}.png'), mo(f'{R}/xem-{v}.png', g)))
d = json.load(open(DO))
t = json.load(open(TRUOC)) if TRUOC and TRUOC != DO else None

W = max(a.width + b.width for _, a, b in hang) + 60
anh = Image.new('RGB', (W, len(hang) * (H + 40) + 170), (235, 235, 235))
ve = ImageDraw.Draw(anh)
y = 10
for ten, a, b in hang:
    ve.text((10, y), f'{ten} — trái: bản vẽ · phải: bản dựng · bóng trùng {trung(ten.lower())}%', fill=(0, 0, 0), font=F)
    y += 30
    anh.paste(a, (10, y))
    anh.paste(b, (a.width + 40, y))
    y += H + 10
dong = f"Bảng kích thước: ĐẠT {d['dat']}/{d['tong']}" + (f"  (trước: {t['dat']}/{t['tong']})" if t else '')
ve.text((10, y), dong, fill=(0, 100, 0) if d['dat'] == d['tong'] else (160, 0, 0), font=F)
dong, y = [], y + 30
for id_ in d['truot']:
    if not dong or len(dong[-1]) > 90: dong.append('')
    dong[-1] += id_ + ', '
for i, s_ in enumerate(dong[:4]):
    ve.text((10, y + i * 26), ('Còn trượt: ' if i == 0 else '   ') + s_.rstrip(', ') + (' …' if i == 3 and len(dong) > 4 else ''), fill=(0, 0, 0), font=F)
anh.save(RA, quality=85)
print(RA)
