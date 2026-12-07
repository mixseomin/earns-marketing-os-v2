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


HINH = DIR / 'scripts-khop' / 'hinh'
_MOD, _HINH = {}, {}


def mo_hinh(goc_id):
    # HÌNH THẬT theo bản vẽ (5-chi-tiet-ve/<id>.png): scripts-khop/hinh/<id>.py có
    #   hinh()        → khối đặc cố định ở toạ độ góc T (máy nhân ra G/S/P bằng phép gương), hoặc
    #   hinh_khoi(h)  → dựng theo TỪNG khối của sổ (thanh / ống nối hai đầu đổi theo tư thế rig).
    # Có tệp này thì 3D + kiểm va chạm + rig dùng nó; 'khoi' trong sổ còn là khối bao để đối chiếu (kiem_bao).
    if goc_id not in _MOD:
        p = HINH / f'{goc_id}.py'
        if p.exists():
            import importlib.util, sys
            if str(HINH) not in sys.path:
                sys.path.insert(0, str(HINH))   # cho tệp hình import _chung
            spec = importlib.util.spec_from_file_location('hinh_' + goc_id.replace('.', '_').replace('-', '_'), p)
            mod = importlib.util.module_from_spec(spec)
            spec.loader.exec_module(mod)
            _MOD[goc_id] = mod
        else:
            _MOD[goc_id] = None
    return _MOD[goc_id]


def hinh_goc(goc_id):  # khối cố định (kiểu hinh()) hoặc None
    mod = mo_hinh(goc_id)
    if mod is None or not hasattr(mod, 'hinh'):
        return None
    if goc_id not in _HINH:
        _HINH[goc_id] = mod.hinh()
    return _HINH[goc_id]


def khoi1_that(goc_id, h):  # một khối của sổ → hình thật nếu chi tiết dựng theo khối, không thì khối bao
    mod = mo_hinh(goc_id)
    return mod.hinh_khoi(h) if mod is not None and hasattr(mod, 'hinh_khoi') else khoi1(h)


def dat_ma(s, ma):  # đưa khối khai ở góc T sang bản 'ma' — đúng phép biến của ham_ma
    if ma[0] == 'G':
        s = Pos(-2700, 0, 0) * s
    elif ma[0] == 'S':
        s = s.mirror(Plane.YZ)
    if ma.endswith('P'):
        s = s.mirror(Plane.XZ)
    return s


def kiem_bao(m, s, sai=2.0, hut=12.0):
    # hình thật phải nằm trong khối bao số đo của sổ: thòi ra > sai mm là đỏ; hụt vào > hut mm cũng đỏ (sai kích thước)
    bb = s.bounding_box()
    hs = [khoi1(h).bounding_box() for h in m['khoi']]
    lo = [min(tuple(b.min)[k] for b in hs) for k in range(3)]
    hi = [max(tuple(b.max)[k] for b in hs) for k in range(3)]
    return [f"{'xyz'[k]} {tuple(bb.min)[k]:.0f}…{tuple(bb.max)[k]:.0f} ≠ sổ {lo[k]:.0f}…{hi[k]:.0f}"
            for k in range(3) if not (-sai <= tuple(bb.min)[k] - lo[k] <= hut and -sai <= hi[k] - tuple(bb.max)[k] <= hut)]


def dung(m):
    h = hinh_goc(m['goc'])
    if h is not None:
        return dat_ma(h, m['ma'])
    s = None
    for h in m['khoi']:
        p = khoi1_that(m['goc'], h)
        s = p if s is None else s + p
    return s


# ── MÀU THEO BẢN VẼ — một đường cho cả GLB worlds (dung-khoi.py) lẫn ảnh soát (soat-hinh.py) ──
# Tệp hình khai:
#   MAU_THAN = 'trang'                        màu thân (tên bảng dưới hoặc (r,g,b) tuyến tính); thiếu = màu nhóm của dung-khoi
#   def son(): return {'do': khối, 'toi': khối, 'xam': khối}   vùng sơn ở toạ độ góc T; phần thân NẰM TRONG vùng mang màu đó
#   (cũ) def phan_do(): khối đỏ — coi như lớp dán đỏ đặt nguyên khối, thân trừ chỗ đó
# Vùng khai trước giữ phần chồng; thân = phần còn lại.
BANG_MAU = {'trang': (0.80, 0.80, 0.78), 'do': (0.40, 0.03, 0.03), 'toi': (0.02, 0.02, 0.022), 'xam': (0.25, 0.25, 0.27),
            'den': (0.012, 0.012, 0.012), 'vang': (0.75, 0.45, 0.04), 'kinh': (0.05, 0.09, 0.12)}
_SON = {}


def rgb(c):
    return None if c is None else BANG_MAU[c] if isinstance(c, str) else tuple(c)


def vung_son(goc_id):  # (màu thân | None, [(tên màu, khối, là lớp dán)])
    mod = mo_hinh(goc_id)
    if mod is None or not hasattr(mod, 'hinh'):
        return None, []
    if goc_id not in _SON:
        if hasattr(mod, 'son'):
            _SON[goc_id] = [(k, v, False) for k, v in mod.son().items()]
        elif hasattr(mod, 'phan_do'):
            _SON[goc_id] = [('do', mod.phan_do(), True)]
        else:
            _SON[goc_id] = []
    return rgb(getattr(mod, 'MAU_THAN', None)), _SON[goc_id]


def _the_tich(s):
    try:
        return s.volume if s is not None else 0
    except Exception:
        return 0


def dung_mau(m, s=None):
    # khối của bản m tách theo vùng sơn → [(khối, rgb | None, tên)]; rgb None = màu nhóm (bên gọi quyết)
    s = dung(m) if s is None else s
    than, vung = vung_son(m['goc'])
    if not vung:
        return [(s, than, 'than')]
    ra, con, da = [], s, None
    for ten, v, dan in vung:
        v = dat_ma(v, m['ma'])
        p = v if dan else s & v
        if da is not None:
            p = p - da
        if _the_tich(p) > 1e-3:
            ra.append((p, rgb(ten), f'son-{ten}'))
        con = con - v
        da = v if da is None else da + v
    return [(con, than, 'than')] + ra


def dac_diem(goc_id):
    # BẢNG ĐẶC ĐIỂM BẮT BUỘC của mỗi tệp hình: DAC_DIEM = [('tên đặc điểm đọc từ bản vẽ', số lượng, 'co' | 'thieu'), …]
    # Lập bảng TRƯỚC khi dựng: soi bản vẽ (cả hình chéo, FRONT, SIDE), liệt kê MỌI thứ nhìn thấy — khối, gờ, rãnh, lỗ,
    # bu lông (kiểu đầu), chữ/khe, vát mép — kèm số lượng. Một mục 'thieu' hoặc thiếu bảng = chi tiết CHƯA ĐẠT.
    mod = mo_hinh(goc_id)
    if mod is None:
        return [], ['chưa có tệp hình']
    dd = getattr(mod, 'DAC_DIEM', None)
    if not dd:
        return [], ['THIẾU BẢNG DAC_DIEM']
    loi = []
    for d in dd:
        if not (isinstance(d, tuple) and len(d) == 3 and d[2] in ('co', 'thieu')):
            loi.append(f'mục sai khuôn: {d!r}'[:60])
    loi += [f'thiếu: {d[0]}' for d in dd if len(d) == 3 and d[2] == 'thieu']
    return list(dd), loi


def lam_sach(r):
    """Bỏ solid rỗng (thể tích 0, hộp bao vô hạn ±1e101) khỏi khối AI dựng — thường do phép cắt xoá hết một phần.
    Một solid hỏng làm cả hộp bao chi tiết vô hạn → xuat-stl coi cả chi tiết hỏng (ca-bin.1, khoang-lai.6 07/12/2026).
    Giữ cấu trúc Compound (mỗi phần tách một con). Không còn gì → báo lỗi để vòng dựng gửi lại cho model."""
    from build123d import Compound

    def tot(s):
        try:
            b = s.bounding_box()
            return s.volume > 1e-6 and max(abs(v) for v in (*b.min, *b.max)) < 1e6
        except Exception:
            return False

    def sach(x):
        con = list(getattr(x, 'children', ()) or ())
        if con:
            c2 = [y for y in (sach(z) for z in con) if y is not None]
            return Compound(children=c2) if c2 else None
        so = x.solids() if hasattr(x, 'solids') else []
        if not so:
            return x if tot(x) else None
        g = [s for s in so if tot(s)]
        if len(g) == len(so):
            return x
        return (g[0] if len(g) == 1 else Compound(children=g)) if g else None

    k = sach(r)
    if k is None:
        raise ValueError('khối rỗng: mọi solid thể tích 0 / hộp bao vô hạn (phép cắt xoá hết khối?)')
    return k


def xuat_son(p, than=None):
    """Vùng sơn của tệp hình p (son() → {màu: khối} cắt với thân; phan_do() → lớp dán đỏ) → mỗi màu một STL cạnh p, cho chup-stl.py tô màu
    ảnh chấm (07/12/2026: ảnh chấm một màu xám → bình dầu giam-xoc.4 / đèn hậu duoi-xe.2 khác mẫu chỉ ở ô đỏ mà giám khảo không thấy).
    Tệp GHÉP tự tách (có PHAN) → gom vùng sơn của từng phần con, phần gương lật theo Y0. Trả 'màu=đường;…' (rỗng nếu không có vùng nào)."""
    import importlib.util, os
    from build123d import Compound, Plane, mirror, export_stl

    def mo(f):
        s_ = importlib.util.spec_from_file_location('son_' + os.path.basename(f).replace('.', '_').replace('-', '_'), f)
        m_ = importlib.util.module_from_spec(s_); s_.loader.exec_module(m_); return m_

    def gop(x):
        return Compound(children=[k for k in x if k is not None]) if isinstance(x, (list, tuple)) else x

    def vung(f, guong=None):
        m_ = mo(f); ra = []
        if hasattr(m_, 'PHAN'):
            d = os.path.dirname(f)
            for c in m_.PHAN:
                ra += vung(os.path.join(d, c[1]), getattr(m_, 'Y0', 0)) if isinstance(c, tuple) else vung(os.path.join(d, c))
        else:
            try:
                if hasattr(m_, 'son'):
                    t = gop(m_.hinh())
                    ra = [(k, t & gop(v)) for k, v in m_.son().items()]
                elif hasattr(m_, 'phan_do'):
                    ra = [('do', gop(m_.phan_do()))]
            except Exception as e:
                print('vùng sơn lỗi', os.path.basename(f), e)
        return [(k, mirror(v, Plane.XZ.offset(-guong))) for k, v in ra] if guong is not None else ra

    theo = {}
    for k, v in vung(p):
        try:
            if v is not None and v.volume > 1e-3: theo.setdefault(k, []).append(v)
        except Exception:
            pass
    ra = []
    for k, ds in theo.items():
        f = f'{p[:-3]}.son-{k}.stl'; export_stl(Compound(children=ds), f, tolerance=0.3, angular_tolerance=0.2); ra.append(f'{k}={f}')
    return ';'.join(ra)
