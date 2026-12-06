# Chiếu BẢNG lên bản vẽ (06/12/2026 17:40): dựng hộp từng khối từ chính các dòng bảng, chiếu xuống TOP / REAR, so IoU với mặt nạ bản vẽ.
# Gốc: kiem_bang chỉ soát giá trị = px / thước — nhưng số px do người đo tự khai. Lượt 5 khai tâm bánh 68,5 px (±1,32 m) trong khi hình vẽ
# bánh nằm ±2,2 m; cửa đuôi z1 = 3,09 m cao hơn cả xe 2,99 m — phép chia vẫn đúng nên cổng xanh, Trường dựng theo, rear tụt 74,6 → 67,7.
# Cổng này đo bảng bằng chính hình: bảng chiếu ra phải trùng bản vẽ ≥ ngưỡng ở cả hai hình thì mới cho dựng.
# Luật dựng hộp:
#   - Mỗi khối (tên trong cột khoi) gom x0/x1/cx/dx, y…, z… từ các dòng; thiếu trục thì suy: dx + cx → x0/x1; dy không có cy → giữa (cy = 0).
#   - Khối đuôi -t / -p thiếu trục thì lấy từ khối đối xứng (cy đổi dấu). Khối banh-<N><t|p> thiếu trục thì lấy từ banh-1<t|p>.
#   - Không đủ một trục cho hình nào thì khối đó không chiếu được ở hình đó (liệt kê thieu_truc).
# Dùng: python3 chieu_bang.py <bang.json> <thuoc-top-rear.json> <mask-ve-top.png> <mask-ve-rear.png> [ảnh so.jpg] [ngưỡng %]
#   → JSON {top, rear, dat, hop_ngoai (khối ≥ 15% nằm ngoài hình vẽ), thieu_truc}; exit 1 khi không đạt.
import json, re, sys
from PIL import Image, ImageDraw
bang, thuoc = json.load(open(sys.argv[1])), json.load(open(sys.argv[2]))
NG = float(sys.argv[6]) if len(sys.argv) > 6 else 95.0
k = {}
for h in bang['hang']:
    v = h.get('gia_tri')
    if not isinstance(v, (int, float)): continue
    for kh in h.get('khoi', []):
        if kh != '*': k.setdefault(kh, {})[h['do']] = float(v)

def truc(d, a):
    if f'{a}0' in d and f'{a}1' in d: return d[f'{a}0'], d[f'{a}1']
    c, s = d.get(f'c{a}'), d.get(f'd{a}')
    if a == 'y' and c is None and s is not None: c = 0.0
    if c is not None and s is not None: return c - s / 2, c + s / 2
    if f'{a}0' in d and s is not None: return d[f'{a}0'], d[f'{a}0'] + s
    if f'{a}1' in d and s is not None: return d[f'{a}1'] - s, d[f'{a}1']
    return None

def nguon(ten):  # khối dự phòng để mượn trục thiếu
    m = re.match(r'(.*)-(t|p)$', ten); ra = []
    if m: ra.append((m[1] + '-' + ('p' if m[2] == 't' else 't'), True))
    m = re.match(r'banh-(\d+)(t|p)$', ten)
    if m:
        ra.append((f'banh-1{m[2]}', False))
        if m[2] == 'p': ra.append(('banh-1t', True))
    return ra

hop, thieu = {}, {}
for ten, d in k.items():
    d = dict(d)
    for src, lat in nguon(ten):
        for kk, vv in k.get(src, {}).items():
            if kk in d: continue
            if lat and kk in ('cy', 'y0', 'y1'): vv = -vv if kk == 'cy' else vv
            if lat and kk in ('y0', 'y1'): continue
            if kk == 'cx' and not lat and src.startswith('banh-1') and 'cx' in d: continue
            d[kk] = vv
    # banh-Nx mượn x0/x1 của banh-1 thì sai trục x — dời theo cx riêng
    if re.match(r'banh-\d+[tp]$', ten) and 'cx' in k.get(ten, {}):
        for a in ('x0', 'x1'): d.pop(a, None)
        if 'dx' not in d:
            b1 = k.get('banh-1t', {})
            if 'x0' in b1 and 'x1' in b1: d['dx'] = b1['x1'] - b1['x0']
    if re.match(r'.*-p$', ten) and 'cy' in d and 'cy' not in k.get(ten, {}) and ('cy' in k.get(ten[:-1] + 't', {})):
        d['cy'] = -k[ten[:-1] + 't']['cy']
    b = {a: truc(d, a) for a in 'xyz'}
    hop[ten] = b
    thieu[ten] = [a for a in 'xyz' if b[a] is None]

kq, ngoai, anh = {}, [], []
for v, (a1, a2) in (('top', ('y', 'x')), ('rear', ('y', 'z'))):
    m = Image.open(sys.argv[3] if v == 'top' else sys.argv[4]).convert('L').point(lambda p: 255 if p < 128 else 0)
    x0, y0, x1, y1 = thuoc[f'{v}_px']; pm = thuoc[f'{v}_px_m']; cx = (x0 + x1) / 2
    bv = Image.new('L', m.size, 0); dr = ImageDraw.Draw(bv)
    for ten, b in hop.items():
        if b[a1] is None or b[a2] is None: continue
        c0, c1 = cx + b['y'][0] * pm, cx + b['y'][1] * pm
        r0, r1 = (y0 + b['x'][0] * pm, y0 + b['x'][1] * pm) if v == 'top' else (y1 - b['z'][1] * pm, y1 - b['z'][0] * pm)
        mot = Image.new('L', m.size, 0); ImageDraw.Draw(mot).rectangle([c0, r0, c1, r1], fill=255); dr.rectangle([c0, r0, c1, r1], fill=255)
        tong = mot.histogram()[255]
        if tong:
            trong = Image.composite(m, Image.new('L', m.size, 0), mot).histogram()[255]
            if 1 - trong / tong > 0.15: ngoai.append(f'{ten} ({v}): {round(100 * (1 - trong / tong))}% nằm ngoài hình vẽ')
    giao = Image.composite(bv, Image.new('L', m.size, 0), m).histogram()[255]
    hopn = bv.histogram()[255] + m.histogram()[255] - giao
    kq[v] = round(100 * giao / hopn, 1) if hopn else 0.0
    # ảnh so: xám = chỉ bản vẽ, đỏ = chỉ bảng, đen = trùng
    rgb = Image.new('RGB', m.size, (255, 255, 255)); px = rgb.load(); mm, bb = m.load(), bv.load()
    for yy in range(m.height):
        for xx in range(m.width):
            if mm[xx, yy] and bb[xx, yy]: px[xx, yy] = (30, 30, 30)
            elif mm[xx, yy]: px[xx, yy] = (170, 190, 230)
            elif bb[xx, yy]: px[xx, yy] = (220, 40, 40)
    anh.append(rgb)
if len(sys.argv) > 5 and sys.argv[5] != '-':
    W = sum(a.width for a in anh) + 10; H = max(a.height for a in anh); o = Image.new('RGB', (W, H), (255, 255, 255)); x = 0
    for a in anh: o.paste(a, (x, 0)); x += a.width + 10
    o.save(sys.argv[5], quality=90)
kq['dat'] = kq['top'] >= NG and kq['rear'] >= NG and not ngoai
kq['nguong'] = NG; kq['hop_ngoai'] = ngoai; kq['thieu_truc'] = {t: a for t, a in thieu.items() if a}
print(json.dumps(kq, ensure_ascii=False))
sys.exit(0 if kq['dat'] else 1)
