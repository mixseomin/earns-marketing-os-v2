# Khối vỏ GIAO từ hai mặt nạ bản vẽ (06/12/2026): đùn hình TOP theo chiều cao × đùn hình REAR theo chiều dài, lấy phần giao.
# Gốc: 3 lượt LLM đọc pixel ghi bảng không tiến (62 → 74,6 → 67,7 → 58,4) — viền ngoài phải lấy THẲNG từ hình, không qua người đo.
# Toạ độ như bảng: x mũi→đuôi, y+ phải, z lên; TOP row = y0 + x·pm, col = cx + y·pm; REAR row = y1 − z·pm, col = cx + y·pm.
# Dùng: python3 vo_giao.py <thuoc.json> <mask-top> <mask-rear> <ra.npz> [ảnh so.jpg] [buoc_m=0.02]
#   → JSON {top, rear} IoU % của khối chiếu lại so với mặt nạ; npz giữ lưới voxel (x,y,z) + gốc + bước để Blender dựng.
import json, sys, numpy as np
from PIL import Image
t = json.load(open(sys.argv[1])); B = float(sys.argv[6]) if len(sys.argv) > 6 else 0.02
def mask(p): return np.asarray(Image.open(p).convert('L')) < 128
MT, MR = mask(sys.argv[2]), mask(sys.argv[3])
tx0, ty0, tx1, ty1 = t['top_px']; pt = t['top_px_m']; tcx = (tx0 + tx1) / 2
rx0, ry0, rx1, ry1 = t['rear_px']; pr = t['rear_px_m']; rcx = (rx0 + rx1) / 2
L, W, H = t['ve_m']['dai'], t['ve_m']['rong'], t['ve_m']['cao']
xs = np.arange(B / 2, L, B); ys = np.arange(-W / 2 + B / 2, W / 2, B); zs = np.arange(B / 2, H + B, B)
def lay(m, r, c):
    r, c = np.round(r).astype(int), np.round(c).astype(int)
    ok = (r >= 0) & (r < m.shape[0]) & (c >= 0) & (c < m.shape[1])
    o = np.zeros(r.shape, bool); o[ok] = m[r[ok], c[ok]]; return o
X, Y = np.meshgrid(xs, ys, indexing='ij'); top = lay(MT, ty0 + X * pt, tcx + Y * pt)          # (x,y)
Y2, Z = np.meshgrid(ys, zs, indexing='ij'); rear = lay(MR, ry1 - Z * pr, rcx + Y2 * pr)      # (y,z)
V = top[:, :, None] & rear[None, :, :]                                                       # (x,y,z)
np.savez_compressed(sys.argv[4], v=V, goc=np.array([xs[0], ys[0], zs[0]]), buoc=B)
kq, anh = {}, []
for ten, m, chieu, r_of, c_of, pm in (('top', MT, V.any(2), lambda a, b: ty0 + a * pt, lambda a, b: tcx + b * pt, pt),
                                      ('rear', MR, V.any(0), None, None, pr)):
    hh, ww = m.shape; rr, cc = np.mgrid[0:hh, 0:ww]
    if ten == 'top': i = np.round((rr - ty0) / pt / B - 0.5).astype(int); j = np.round(((cc - tcx) / pt + W / 2) / B - 0.5).astype(int)
    else: i = np.round(((cc - rcx) / pr + W / 2) / B - 0.5).astype(int); j = np.round((ry1 - rr) / pr / B - 0.5).astype(int)
    ok = (i >= 0) & (i < chieu.shape[0]) & (j >= 0) & (j < chieu.shape[1])
    p = np.zeros_like(m); p[ok] = chieu[i[ok], j[ok]]
    kq[ten] = round(100 * (m & p).sum() / (m | p).sum(), 1)
    o = np.full(m.shape + (3,), 255, np.uint8); o[m & p] = (30, 30, 30); o[m & ~p] = (170, 190, 230); o[~m & p] = (220, 40, 40)
    anh.append(Image.fromarray(o))
if len(sys.argv) > 5 and sys.argv[5] != '-':
    o = Image.new('RGB', (sum(a.width for a in anh) + 10, max(a.height for a in anh)), (255, 255, 255)); x = 0
    for a in anh: o.paste(a, (x, 0)); x += a.width + 10
    o.save(sys.argv[5], quality=90)
kq['voxel'] = int(V.sum()); kq['luoi'] = list(V.shape); kq['buoc_m'] = B
print(json.dumps(kq, ensure_ascii=False))
