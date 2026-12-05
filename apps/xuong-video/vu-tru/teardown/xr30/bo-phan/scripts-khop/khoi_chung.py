# tra-repo-ok: dán keo nội bộ — phần dùng chung của dung-khoi.py và khop-rig.py:
# đọc khoi trong chi-tiet.json, nhân bản góc, dựng khối đặc build123d.
import json, math, copy
from pathlib import Path
from build123d import Box, Cylinder, Plane, Pos, Rot, Location

DIR = Path(__file__).resolve().parent.parent

# NHÂN BẢN: khối khai ở GÓC TRƯỚC-TRÁI (T) / một bên trái → máy nhân ra các bản còn lại.
# T = gốc · G = cầu giữa (x − 2700) · S = cầu sau (soi gương x → −x) · hậu tố P = bên phải (y → −y)
NHAN = {'6goc': ['T', 'TP', 'G', 'GP', 'S', 'SP'], '4goc': ['T', 'TP', 'S', 'SP'],
        '3cau': ['T', 'G', 'S'], '2cau': ['T', 'S'], 'doi_y': ['T', 'TP'], None: ['T']}
CAU = {'T': 'truoc', 'G': 'giua', 'S': 'sau'}


def nap_goc():
    d = json.loads((DIR / 'chi-tiet.json').read_text())
    goc = []
    for k, v in d.items():
        if not isinstance(v, list):
            continue
        for i, c in enumerate(v):
            if c.get('khoi'):
                goc.append({'id': f'{k}.{i+1}', 'ten': c.get('ten', ''), 'khoi': copy.deepcopy(c['khoi']),
                            'lap': set(c.get('lap') or []), 'nhan': c.get('nhan')})
    return goc, {m['id']: m for m in goc}


def ham_ma(ma):
    fx = (lambda x: x - 2700) if ma[0] == 'G' else (lambda x: -x) if ma[0] == 'S' else (lambda x: x)
    fy = (lambda y: -y) if ma.endswith('P') else (lambda y: y)
    return fx, fy


def diem(ma, p):  # một điểm khai ở góc T → toạ độ ở bản 'ma'
    fx, fy = ham_ma(ma)
    return (fx(p[0]), fy(p[1]), p[2])


def bien(ma):
    fx, fy = ham_ma(ma)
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


def nhan_ban(goc):
    ma = []
    for g in goc:
        for c in NHAN[g['nhan']]:
            ma.append({'id': g['id'] if g['nhan'] is None else f"{g['id']}@{c}", 'goc': g['id'], 'ten': g['ten'], 'lap': g['lap'],
                       'khoi': [bien(c)(h) for h in g['khoi']], 'ma': c,
                       'cau': CAU[c[0]] if g['nhan'] in ('6goc', '4goc', '3cau', '2cau') else None,
                       'ben': ('phai' if c.endswith('P') else 'trai') if g['nhan'] in ('6goc', '4goc', 'doi_y') else None})
    return ma


def hop_nhau(a, b):  # cùng cầu / cùng bên, hoặc một bên không phân cầu / bên
    return all(a[k] is None or b[k] is None or a[k] == b[k] for k in ('cau', 'ben'))


def ghep(A, B):  # cặp được phép chồng (khai trong 'lap')
    return (B['goc'] in A['lap'] or A['goc'] in B['lap']) and hop_nhau(A, B)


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
        g = math.degrees(math.atan2(vy, vx))
        chan_ = Location(((ax + x0) / 2, (ay + y1) / 2, (z0 + z1) / 2)) * Rot(0, 0, g) * Box(L, chan, z1 - z0)
        out = chan_ if out is None else out + chan_
    return out


def khoi1(h):
    return ong(**h['ong']) if 'ong' in h else hop(h['hop']) if 'hop' in h else cang_a(h['cang_a'])


def dung(m):
    s = None
    for h in m['khoi']:
        p = khoi1(h)
        s = p if s is None else s + p
    return s
