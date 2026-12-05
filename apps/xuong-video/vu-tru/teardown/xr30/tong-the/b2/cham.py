# BƯỚC 2 · CHẤM BÓNG: bóng khối (b2/bong-*.png, Blender chiếu thẳng) so với bóng xe trên tờ gốc (b1/cat/top.png, rear.png).
# Mỗi trục giãn riêng (tờ gốc tỉ lệ dọc ≠ ngang): kéo hộp bóng khối khớp hộp bóng xe rồi đo IoU + phần thiếu / thừa.
# Ra b2/diem.json + b2/doi-chieu-top.png / doi-chieu-rear.png (đen = khớp, đỏ = tờ có mà khối thiếu, xanh = khối thừa).
# Chạy: python3 b2/cham.py   (cổng: IoU ≥ NGUONG ở cả TOP lẫn REAR)
# tra-repo-ok: so mặt nạ nội bộ, numpy + scipy.
import os, json
import numpy as np
from PIL import Image
from scipy import ndimage as nd

T = os.path.dirname(os.path.abspath(__file__)); B1 = os.path.join(T, '..', 'b1', 'cat')
NGUONG = 0.85
HOP = {'top': (9, 5, 319, 429), 'rear': (4, 0, 489, 242)}   # hộp bóng xe trên tờ (x0, y0, x1, y1), đo ở B1
DAT = {'rear': 22}   # REAR: dải sát đất (px dưới cùng, ~0,29 m) là sỏi nền nối hai bánh → lấp lỗ sẽ tô kín gầm; không chấm dải này


def mat_na_to(h):
    im = np.asarray(Image.open(os.path.join(B1, f'{h}.png')).convert('L'), dtype=np.float32)
    x0, y0, x1, y1 = HOP[h]
    m = np.zeros(im.shape, bool); m[y0:y1 + 1, x0:x1 + 1] = im[y0:y1 + 1, x0:x1 + 1] < 235
    if h in DAT: m[y1 + 1 - DAT[h]:] = False
    m = nd.binary_closing(m, np.ones((3, 3)))   # chỉ vá nét đứt; khe giữa bánh (~10 px) phải còn
    m = nd.binary_fill_holes(m)
    lab, n = nd.label(m)
    if n > 1:   # bỏ vụn rời (chữ, sỏi nền) — giữ mảng lớn chứa thân + bánh
        s = nd.sum(m, lab, range(1, n + 1)); m = np.isin(lab, [i + 1 for i, v in enumerate(s) if v > 0.02 * s.max()])
    return m[y0:y1 + 1, x0:x1 + 1]


def mat_na_khoi(h, kich):
    im = np.asarray(Image.open(os.path.join(T, f'bong-{h}.png')).convert('L')) < 128
    ys, xs = np.where(im); c = im[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
    return np.asarray(Image.fromarray(c.astype(np.uint8) * 255).resize((kich[1], kich[0]), Image.NEAREST)) > 127, (xs.min(), ys.min(), xs.max(), ys.max())


def cham(h):
    a = mat_na_to(h); k, hop_khoi = mat_na_khoi(h, a.shape)
    if h in DAT: k[-DAT[h]:] = False
    giao = (a & k).sum(); hop = (a | k).sum()
    anh = np.full((*a.shape, 3), 255, np.uint8)
    anh[a & k] = (40, 40, 40); anh[a & ~k] = (220, 40, 40); anh[k & ~a] = (40, 110, 230)
    to = np.asarray(Image.open(os.path.join(B1, f'{h}.png')).convert('RGB'))
    x0, y0, x1, y1 = HOP[h]; nen = to[y0:y1 + 1, x0:x1 + 1].astype(np.float32)
    tron = (0.55 * anh + 0.45 * nen).astype(np.uint8)
    Image.fromarray(np.concatenate([anh, tron], 1)).resize((a.shape[1] * 4, a.shape[0] * 2)).save(os.path.join(T, f'doi-chieu-{h}.png'))
    # thiếu / thừa theo từng dải ngang → biết lệch ở đoạn nào của xe
    dai = []
    for i, r0 in enumerate(np.array_split(np.arange(a.shape[0]), 10)):
        r = slice(r0[0], r0[-1] + 1)
        dai.append({'dai': i, 'thieu': int((a[r] & ~k[r]).sum()), 'thua': int((k[r] & ~a[r]).sum())})
    return {'iou': round(giao / hop, 3), 'thieu_px': int((a & ~k).sum()), 'thua_px': int((k & ~a).sum()), 'dien_tich_to': int(a.sum()),
            'theo_dai': dai, 'anh': f'b2/doi-chieu-{h}.png', 'dat': bool(giao / hop >= NGUONG)}


if __name__ == '__main__':
    kq = {h: cham(h) for h in ('top', 'rear')}
    kq['nguong'] = NGUONG; kq['dat'] = all(kq[h]['dat'] for h in ('top', 'rear'))
    json.dump(kq, open(os.path.join(T, 'diem.json'), 'w'), ensure_ascii=False, indent=1)
    for h in ('top', 'rear'):
        print(h, kq[h]['iou'], 'thiếu', kq[h]['thieu_px'], 'thừa', kq[h]['thua_px'], [(d['dai'], d['thieu'], d['thua']) for d in kq[h]['theo_dai']])
    print('ĐẠT' if kq['dat'] else 'CHƯA ĐẠT', 'ngưỡng', NGUONG)
