#!/usr/bin/env python3
# tra-repo-ok: dán keo nội bộ — đọc khoi trong chi-tiet.json, dựng khối đặc thật bằng build123d (Apache-2.0),
# dò chồng bằng giao khối chính xác (không lưới) + khe hở tối thiểu, xuất GLB.
# Chạy:  ~/.venvs/build123d/bin/python scripts-khop/dung-khoi.py            (exit 1 khi có lỗi)
#        ~/.venvs/build123d/bin/python scripts-khop/dung-khoi.py --pha      (phá thử: số cũ → phải ĐỎ)
# Venv:  uv venv --python 3.12 ~/.venvs/build123d && VIRTUAL_ENV=~/.venvs/build123d uv pip install build123d
#        (build123d chưa có bản cho Python 3.15 của Homebrew → venv 3.12)
import json, math, sys, copy
from pathlib import Path
from build123d import Box, Cylinder, Plane, Pos, Rot, Location, Compound, Color, export_gltf, Unit

DIR = Path(__file__).resolve().parent.parent
PHA = '--pha' in sys.argv
KHE_MIN = 10.0          # mm — hai chi tiết không ghép nhau mà sát hơn mức này = cảnh báo
CHONG_MIN = 1000.0      # mm³ (1 cm³) — dưới mức này là sai số dựng mặt, bỏ qua

d = json.loads((DIR / 'chi-tiet.json').read_text())
goc = []
for k, v in d.items():
    if not isinstance(v, list):
        continue
    for i, c in enumerate(v):
        if c.get('khoi'):
            goc.append({'id': f'{k}.{i+1}', 'ten': c.get('ten', ''), 'khoi': copy.deepcopy(c['khoi']),
                        'lap': set(c.get('lap') or []), 'nhan': c.get('nhan')})
tim = {m['id']: m for m in goc}

if PHA:  # cùng bộ số cũ như kiem-khop.mjs --pha
    tim['khung-xuong.1']['khoi'] = [{'hop': {'x': [2100, 3300], 'y': [600, 800], 'z': [550, 850]}}]
    tim['gam-cang.1']['khoi'] = [{'cang_a': {'x0': 2700, 'y': [730, 1430], 'z': [880, 970], 'rong': 380, 'chan': 80}}]
    tim['mam.1']['khoi'] = [{'ong': {'a': [2700, 1475, 700], 'b': [2700, 1635, 700], 'r': [60, 210]}}]
    tim['dong-co-banh.5']['khoi'] = [{'hop': {'x': [2570, 2830], 'y': [1430, 1550], 'z': [870, 1010]}}]

# NHÂN BẢN: khối khai ở GÓC TRƯỚC-TRÁI (T) / một bên trái → máy nhân ra các bản còn lại.
# T = gốc · G = cầu giữa (x − 2700) · S = cầu sau (soi gương x → −x) · hậu tố P = bên phải (y → −y)
NHAN = {'6goc': ['T', 'TP', 'G', 'GP', 'S', 'SP'], '4goc': ['T', 'TP', 'S', 'SP'],
        '3cau': ['T', 'G', 'S'], '2cau': ['T', 'S'], 'doi_y': ['T', 'TP'], None: ['T']}
CAU = {'T': 'truoc', 'G': 'giua', 'S': 'sau'}


def bien(ma):
    fx = (lambda x: x - 2700) if ma[0] == 'G' else (lambda x: -x) if ma[0] == 'S' else (lambda x: x)
    fy = (lambda y: -y) if ma.endswith('P') else (lambda y: y)
    def mot(h):
        if 'hop' in h:
            b = h['hop']
            return {'hop': {'x': sorted(map(fx, b['x'])), 'y': sorted(map(fy, b['y'])), 'z': b['z']}}
        if 'ong' in h:
            b = h['ong']
            return {'ong': {'a': [fx(b['a'][0]), fy(b['a'][1]), b['a'][2]], 'b': [fx(b['b'][0]), fy(b['b'][1]), b['b'][2]], 'r': b['r']}}
        b = h['cang_a']
        return {'cang_a': {**b, 'x0': fx(b['x0']), 'y': [fy(b['y'][0]), fy(b['y'][1])]}}
    return mot


ma = []
for g in goc:
    for c in NHAN[g['nhan']]:
        ma.append({'id': g['id'] if g['nhan'] is None else f"{g['id']}@{c}", 'goc': g['id'], 'ten': g['ten'], 'lap': g['lap'],
                   'khoi': [bien(c)(h) for h in g['khoi']], 'ma': c,
                   'cau': CAU[c[0]] if g['nhan'] in ('6goc', '4goc', '3cau', '2cau') else None,
                   'ben': ('phai' if c.endswith('P') else 'trai') if g['nhan'] in ('6goc', '4goc', 'doi_y') else None})


def hop_nhau(a, b):  # cùng cầu / cùng bên, hoặc một bên không phân cầu / bên
    return all(a[k] is None or b[k] is None or a[k] == b[k] for k in ('cau', 'ben'))


def ong(a, b, r):
    v = [b[i] - a[i] for i in range(3)]
    L = math.sqrt(sum(x * x for x in v))
    mid = tuple((a[i] + b[i]) / 2 for i in range(3))
    s = Cylinder(r[1], L)
    if r[0] > 0:
        s = s - Cylinder(r[0], L)
    return Plane(origin=mid, z_dir=tuple(v)).location * s


def hop(h):
    x, y, z = h['x'], h['y'], h['z']
    return Pos((x[0] + x[1]) / 2, (y[0] + y[1]) / 2, (z[0] + z[1]) / 2) * Box(x[1] - x[0], y[1] - y[0], z[1] - z[0])


def cang_a(c):
    # mỗi chân = dải phẳng từ chốt (x0 ± rong/2, y0) tới khớp cầu (x0, y1), bản 'chan', dày theo z — khớp kiem-khop.mjs
    x0, (y0, y1), (z0, z1), rong, chan = c['x0'], c['y'], c['z'], c['rong'], c['chan']
    out = None
    for s in (-1, 1):
        ax, ay = x0 + s * rong / 2, y0
        vx, vy = x0 - ax, y1 - ay
        L = math.hypot(vx, vy)
        goc = math.degrees(math.atan2(vy, vx))
        chan_ = Location(((ax + x0) / 2, (ay + y1) / 2, (z0 + z1) / 2)) * Rot(0, 0, goc) * Box(L, chan, z1 - z0)
        out = chan_ if out is None else out + chan_
    return out


def dung(m):
    s = None
    for h in m['khoi']:
        p = ong(**h['ong']) if 'ong' in h else hop(h['hop']) if 'hop' in h else cang_a(h['cang_a'])
        s = p if s is None else s + p
    return s


for m in ma:
    m['khoi_dac'] = dung(m)
    m['bb'] = m['khoi_dac'].bounding_box()

loi, canh = [], []
for i, A in enumerate(ma):
    for B in ma[i + 1:]:
        ghep = (B['goc'] in A['lap'] or A['goc'] in B['lap']) and hop_nhau(A, B)
        a, b = A['bb'], B['bb']
        xa = all(tuple(a.min)[k] - KHE_MIN <= tuple(b.max)[k] and tuple(b.min)[k] - KHE_MIN <= tuple(a.max)[k] for k in range(3))
        if not xa or ghep:
            continue
        giao = A['khoi_dac'] & B['khoi_dac']
        V = sum(s.volume for s in giao.solids()) if giao is not None else 0
        if V > CHONG_MIN:
            c = giao.bounding_box().center()
            loi.append(f"CHỒNG {A['id']} × {B['id']}: {V/1000:.0f} cm³ quanh ({c.X:.0f}, {c.Y:.0f}, {c.Z:.0f})")
            continue
        kc = A['khoi_dac'].distance_to(B['khoi_dac'])
        if kc < KHE_MIN:
            canh.append(f"SÁT {A['id']} ↔ {B['id']}: hở {kc:.1f} mm (< {KHE_MIN:.0f})")

print(f"dung-khoi{' (PHÁ THỬ — số cũ)' if PHA else ''}: {len(goc)} chi tiết → {len(ma)} khối đặc build123d (nhân góc), giao khối chính xác")
for s in loi:
    print('  ✗ ' + s)
for s in canh:
    print('  ! ' + s)

if not PHA:
    MAU = {'lop': (0.15, 0.15, 0.15), 'mam': (0.85, 0.85, 0.8), 'khung-xuong': (0.35, 0.4, 0.3), 'dong-co-banh': (0.55, 0.55, 0.6),
           'lai': (0.8, 0.5, 0.2), 'giam-xoc': (0.75, 0.2, 0.2), 'gam-cang': (0.3, 0.45, 0.6), 'pin': (0.2, 0.55, 0.35),
           'dong-co': (0.45, 0.35, 0.3), 'lam-mat': (0.3, 0.6, 0.75), 'ca-bin': (0.55, 0.6, 0.45), 'khoang-lai': (0.5, 0.4, 0.55),
           'cua-nap': (0.6, 0.55, 0.35), 'de-vu-khi': (0.4, 0.42, 0.45), 'ong-phong': (0.5, 0.52, 0.4), 'gian-den': (0.85, 0.6, 0.15),
           'dien-tu': (0.25, 0.3, 0.35), 'dau-xe': (0.6, 0.62, 0.5), 'duoi-xe': (0.58, 0.6, 0.48)}
    ra = DIR / '6-khoi-3d'
    ra.mkdir(exist_ok=True)

    def xuat(ten, cac):
        phan = []
        for m in cac:
            s = copy.copy(m['khoi_dac'])
            s.label = m['id']
            s.color = Color(*MAU.get(m['goc'].split('.')[0], (0.6, 0.6, 0.6)))
            phan.append(s)
        tep = ra / f'{ten}.glb'
        # lưới xuất: sai lệch 2 mm / 0,35 rad — đủ mịn cho khung xem web (mặc định 0,001 ra 12,5 MB cả xe)
        export_gltf(Compound(label=f'xr30-{ten}', children=phan), str(tep), unit=Unit.MM, binary=True, linear_deflection=2.0, angular_deflection=0.35)
        print(f'  → {tep} ({tep.stat().st_size // 1024} KB, {len(phan)} khối)')

    xuat('xe', ma)
    xuat('goc-truoc-trai', [m for m in ma if m['ma'] == 'T' and tim[m['goc']]['nhan'] in ('6goc', '4goc')])
    bb = Compound(children=[copy.copy(m['khoi_dac']) for m in ma]).bounding_box()
    print(f'  bao cả xe: dài {bb.size.X:.0f} · rộng {bb.size.Y:.0f} · cao {bb.size.Z:.0f} mm (Z {bb.min.Z:.0f}…{bb.max.Z:.0f})')
    # số kiểm đi kèm GLB — xuat-worlds.py chép sang cây worlds để ô 3D ghi đúng kết quả lần dựng này (không gõ tay)
    (ra / 'kiem.json').write_text(json.dumps({'chi_tiet': len(goc), 'khoi': len(ma), 'chong': loi, 'sat': len(canh), 'khe_min_mm': KHE_MIN,
        'bao_mm': [round(bb.size.X), round(bb.size.Y), round(bb.size.Z)]}, ensure_ascii=False, indent=1))

print(f'ĐỎ: {len(loi)} lỗi chồng' if loi else f'XANH: không chồng · {len(canh)} chỗ sát dưới {KHE_MIN:.0f} mm')
sys.exit(1 if loi else 0)
