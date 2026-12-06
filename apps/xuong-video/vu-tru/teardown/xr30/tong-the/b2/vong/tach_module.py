# Tách bản vẽ thành MODULE độc lập (06/12/2026): mỗi module có mặt nạ TOP + REAR riêng và toạ độ mét do máy đo — agent chỉ dựng, không đo.
# Gốc: agent đọc pixel bằng mắt ra số mỗi lượt một khác (lốp 1,16 → 0,45 m); máy tách theo độ sáng / màu ảnh gốc thì lặp lại y hệt.
# Luật:
#   - Bánh (TOP): lõi tối (trung bình 15 px < 140) trong mặt nạ, chỉ trong hai dải ngoài (|cột − giữa| > 0,225 bề rộng), mảng ≥ 2500 px
#     → lấp + nở 8 px lấy viền lốp → mở 7 px + giữ mảng lớn nhất + bỏ hàng hẹp hơn nửa bánh (cắt đuôi chắn bùn / viền đỏ). Phải ra đúng 6.
#   - Bánh (REAR): ba bánh một bên chồng nhau → một mặt nạ mỗi bên: cột ngoài mép trong bánh TOP (đổi mét → px rear), hàng từ đỉnh lốp
#     (hàng đầu có mặt nạ trong 40 cột sát mép) xuống đất.
#   - Trên nóc (REAR): nóc vỏ = hàng đầu (từ trên xuống) mà thân đặc (bỏ cột mảnh < 6 px) rộng ≥ 62% hình.
#     Tên lửa = cụm chấm đỏ trên nóc vỏ ở nửa trái, nở 12 px lấy vỏ ống, giao mặt nạ. Ăng-ten = cột mảnh (< 6 px) trên nóc vỏ.
#     Hình TOP không vẽ tên lửa / ăng-ten → hai module này chỉ có rear. Cabin, đèn nóc thuộc thân.
#   - Thân = mặt nạ − bánh − tên lửa − ăng-ten.
# Dùng: python3 tach_module.py <thư mục xr30-do> <thư mục ra> → module.json + mat-na/<ten>-{top,rear}.png + tach-module.jpg
import json, os, sys, numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
D, RA = sys.argv[1], sys.argv[2]
os.makedirs(f'{RA}/mat-na', exist_ok=True)
t = json.load(open(f'{D}/vao/bong/thuoc-top-rear.json'))

def nap(v):
    b = t[f'{v}_px']
    a = np.asarray(Image.open(f'{D}/vao/bong/{v}.png').convert('RGB')).astype(int)[b[1]:b[3], b[0]:b[2]]
    return a, a.mean(2), np.asarray(Image.open(f'{D}/ra/bong/mask-ve-{v}.png').convert('L')) < 128

aT, gT, MT = nap('top'); aR, gR, MR = nap('rear')
pT, pR = t['top_px_m'], t['rear_px_m']; cT, cR = MT.shape[1] / 2, MR.shape[1] / 2

# --- bánh trên TOP
cot = np.abs(np.arange(MT.shape[1]) - cT)
ngoai_T = np.broadcast_to((cot > 0.225 * MT.shape[1])[None, :], MT.shape)
toi = (nd.uniform_filter(gT, 15) < 140) & MT & ngoai_T
lab, n = nd.label(toi); ob = nd.find_objects(lab); banh = []
for i in range(n):
    s = ob[i]; m = lab[s] == i + 1
    if m.sum() < 2500: continue
    full = np.zeros_like(MT); full[s] = nd.binary_fill_holes(nd.binary_closing(m, iterations=4))
    full = nd.binary_dilation(full, iterations=8) & ngoai_T & MT          # lõi tối là gai lốp; nở 8 px lấy cả viền lốp
    full = nd.binary_opening(full, iterations=7); lb, k = nd.label(full)  # cắt phần mảnh dính vào
    if k: full = lb == 1 + np.argmax(nd.sum(full, lb, range(1, k + 1)))
    rong = full.sum(1); full[rong < 0.5 * rong.max()] = False             # hàng hẹp hơn nửa bánh = đuôi, không phải lốp
    banh.append(full)
tam = lambda m: np.argwhere(m).mean(0)
banh.sort(key=lambda m: (round(tam(m)[0] / 60), tam(m)[1]))
assert len(banh) == 6, f'tách được {len(banh)} bánh, không phải 6'

mod = {}
def mo(ten, top, rear):
    rec = {'ten': ten}
    for v, m, pm, c, H in (('top', top, pT, cT, 0), ('rear', rear, pR, cR, MR.shape[0])):
        if m is None or not m.any(): rec[v] = None; continue
        Image.fromarray(np.where(m, 0, 255).astype(np.uint8)).save(f'{RA}/mat-na/{ten}-{v}.png')
        r, cc = np.argwhere(m).T
        rec[v] = {'px': int(m.sum()), 'y': [round((cc.min() - c) / pm, 3), round((cc.max() + 1 - c) / pm, 3)]}
        if v == 'top': rec[v]['x'] = [round(r.min() / pm, 3), round((r.max() + 1) / pm, 3)]
        else: rec[v]['z'] = [round((H - r.max() - 1) / pm, 3), round((H - r.min()) / pm, 3)]
    mod[ten] = rec

# --- bánh trên REAR
rearB = {}
for ben in ('t', 'p'):
    ds = [b for b in banh if (tam(b)[1] < cT) == (ben == 't')]
    cols = np.concatenate([np.argwhere(b)[:, 1] for b in ds])
    yin = ((cols.max() + 1 - cT) if ben == 't' else (cols.min() - cT)) / pT   # mép trong bánh, mét
    cin = int(round(cR + yin * pR))
    bien = slice(0, 40) if ben == 't' else slice(MR.shape[1] - 40, MR.shape[1])
    hb = np.where(MR[:, bien].any(1))[0]; dinh = int(hb.min()) if len(hb) else MR.shape[0] // 2
    m = np.zeros_like(MR)
    if ben == 't': m[dinh:, :cin] = True
    else: m[dinh:, cin:] = True
    rearB[ben] = m & MR
for i, b in enumerate(banh):
    ben = 't' if tam(b)[1] < cT else 'p'
    mo(f'banh-{i // 2 + 1}{ben}', b, rearB[ben])
thanT = MT & ~np.any(banh, 0); thanR = MR & ~(rearB['t'] | rearB['p'])

# --- trên nóc REAR
day = nd.binary_opening(MR, structure=np.ones((1, 6)))
hang = np.where(day.sum(1) >= 0.62 * MR.shape[1])[0]; noc_r = int(hang.min()) if len(hang) else 0
do = (aR[..., 0] > 150) & (aR[..., 1] < 90) & (aR[..., 2] < 90); do[noc_r:] = False; do[:, int(cR):] = False
tl = np.zeros_like(MR)
if do.any():
    r, c = np.argwhere(do).T; tl[max(r.min() - 12, 0):r.max() + 13, max(c.min() - 12, 0):c.max() + 13] = True
tl = nd.binary_fill_holes(tl & thanR)
at = thanR & ~day & ~tl; at[noc_r:] = False; at = nd.binary_opening(at, structure=np.ones((5, 1)))
thanR &= ~tl & ~at
mo('ten-lua', None, tl); mo('ang-ten', None, at); mo('than', thanT, thanR)
json.dump({'thuoc': t, 'noc_vo_z': round((MR.shape[0] - noc_r) / pR, 3), 'module': mod},
          open(f'{RA}/module.json', 'w'), ensure_ascii=False, indent=1)

# --- ảnh tách: phủ màu module lên bản vẽ, ghi tên
mau = {'than': (150, 150, 150)}
pal = [(200, 40, 40), (40, 120, 200), (40, 160, 80), (160, 60, 180), (220, 180, 30), (30, 170, 170), (230, 120, 20), (90, 90, 220)]
anh = []
for v, M, g in (('top', MT, gT), ('rear', MR, gR)):
    o = np.repeat(g[..., None], 3, 2).astype(float); nhan = []
    for k, (ten, r) in enumerate(sorted(mod.items(), key=lambda a: a[0] != 'than')):
        if r[v] is None: continue
        m = np.asarray(Image.open(f'{RA}/mat-na/{ten}-{v}.png').convert('L')) < 128
        o[m] = 0.45 * o[m] + 0.55 * np.array(mau.get(ten, pal[k % len(pal)]))
        if ten != 'than': rr, cc = np.argwhere(m).T; nhan.append((ten, int(cc.mean()), int(rr.mean())))
    im = Image.fromarray(o.clip(0, 255).astype(np.uint8)).resize((M.shape[1] * 2, M.shape[0] * 2)); d = ImageDraw.Draw(im)
    for ten, x, y in nhan: d.text((2 * x - 18, 2 * y - 6), ten, fill=(0, 0, 0), stroke_width=2, stroke_fill=(255, 255, 255))
    anh.append(im)
c = Image.new('RGB', (anh[0].width + anh[1].width + 20, max(a.height for a in anh)), 'white')
c.paste(anh[0], (0, 0)); c.paste(anh[1], (anh[0].width + 20, 0)); c.save(f'{RA}/tach-module.jpg', quality=90)
for ten, r in mod.items(): print(ten, json.dumps({v: r[v] for v in ('top', 'rear')}, ensure_ascii=False))
