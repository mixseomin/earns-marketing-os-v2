# BƯỚC 1 · đo khung bao của xe trên TOP và REAR (điểm tối < 200 trên nền trắng), quy ra px/m theo thông số 8,2 × 3,6 × 3,2 m.
# Chạy: python3 b1/do.py → in số + b1/do.json + b1/do-*.png (khung đỏ vẽ chồng)
import os, json
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
T = os.path.dirname(os.path.abspath(__file__))
DAI, RONG, CAO = 8.2, 3.6, 3.2


def khung(ten, bo_tren=0, bo_duoi=0):
    g = Image.open(f'{T}/cat/{ten}.png').convert('L').point(lambda v: 255 if v < 200 else 0)
    g = g.filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.MinFilter(9)).filter(ImageFilter.MaxFilter(7))   # bỏ nét mảnh: ăng-ten, đường khung trang
    m = np.asarray(g) > 0
    m[:bo_tren] = False
    if bo_duoi: m[-bo_duoi:] = False
    cot = np.where(m.sum(0) > 3)[0]; hang = np.where(m.sum(1) > 3)[0]
    return [int(cot[0]), int(hang[0]), int(cot[-1]), int(hang[-1])]


def ve(ten, k, ra):
    im = Image.open(f'{T}/cat/{ten}.png').convert('RGB'); d = ImageDraw.Draw(im)
    d.rectangle(k, outline=(230, 30, 30), width=2); im.save(f'{T}/{ra}')


top = khung('top')
rear = khung('rear', bo_duoi=22)     # bỏ dải đất dưới bánh
tw, tl = top[2] - top[0], top[3] - top[1]
rw, rh = rear[2] - rear[0], rear[3] - rear[1]
kq = {
    'top_px': top, 'rear_px': rear,
    'top_px_m_dai': round(tl / DAI, 2), 'top_px_m_rong': round(tw / RONG, 2),
    'rear_px_m_rong': round(rw / RONG, 2), 'rear_px_m_cao': round(rh / CAO, 2),
    'top_ti_le_dai_rong': round(tl / tw, 3), 'thong_so_dai_rong': round(DAI / RONG, 3),
    'rear_ti_le_rong_cao': round(rw / rh, 3), 'thong_so_rong_cao': round(RONG / CAO, 3),
}
kq['lech_top_%'] = round(100 * (kq['top_ti_le_dai_rong'] / kq['thong_so_dai_rong'] - 1), 1)
kq['lech_rear_%'] = round(100 * (kq['rear_ti_le_rong_cao'] / kq['thong_so_rong_cao'] - 1), 1)
ve('top', top, 'do-top.png'); ve('rear', rear, 'do-rear.png')
json.dump(kq, open(f'{T}/do.json', 'w'), indent=1); print(json.dumps(kq, indent=1))
