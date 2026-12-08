# tra-repo-ok: dán keo nội bộ — hàm dựng chung cho các tệp hình thật hinh/<id>.py (build123d, mm, toạ độ góc T)
import math
from build123d import (Box, Cylinder, Polygon, Pos, Rot, Plane, Location, loft, extrude, sweep, Circle,
                       RectangleRounded, Sphere, Torus, Cone, RegularPolygon, Align, Compound, Solid, Part, Sketch, Vector, Axis, mirror, fillet, chamfer, Rectangle, Ellipse, Line, Polyline, Spline, make_face, revolve, Mode, Locations, GridLocations, PolarLocations)


def hop(x, y, z):  # hộp theo khoảng [x0,x1] [y0,y1] [z0,z1]
    return Pos((x[0] + x[1]) / 2, (y[0] + y[1]) / 2, (z[0] + z[1]) / 2) * Box(x[1] - x[0], y[1] - y[0], z[1] - z[0])


def truc(a, b):  # mặt phẳng gốc tại a, trục z hướng a→b; trả (plane, dài)
    v = [b[i] - a[i] for i in range(3)]
    L = math.sqrt(sum(t * t for t in v))
    return Plane(origin=tuple(a), z_dir=tuple(v)), L


def ong_doan(a, b, r, t0, t1, r_trong=0):
    # đoạn trụ dọc trục a→b từ t0 tới t1 (mm tính từ a)
    pl, L = truc(a, b)
    s = Cylinder(r, t1 - t0, align=None)
    if r_trong:
        s -= Cylinder(r_trong, t1 - t0, align=None)
    return pl.location * Pos(0, 0, t0) * s


def bat_giac(w, h, c):
    a, b = w / 2, h / 2
    return [(-a + c, -b), (a - c, -b), (a, -b + c), (a, b - c), (a - c, b), (-a + c, b), (-a, b - c), (-a, -b + c)]


def tang_vat(cx, cy, w, h, c, z0, z1, vat, mat=Plane.XY):
    # khối bát giác (vát góc c) từ z0 tới z1, mép trên thu vào 'vat' mm — mặt phẳng 'mat' (gốc tại cx, cy)
    duoi = mat.location * Pos(cx, cy, z0) * Polygon(*bat_giac(w, h, c), align=None)
    tren = mat.location * Pos(cx, cy, z1) * Polygon(*bat_giac(w - 2 * vat, h - 2 * vat, max(c - vat * 0.4, 1)), align=None)
    return loft([duoi, tren])


def lang_tru(mat, diem, day):
    # đa giác 'diem' (toạ độ trong mặt phẳng 'mat') đùn dày 'day' theo pháp tuyến z của mat (day âm = ngược lại).
    # Hướng đùn KHÔNG phụ thuộc chiều vẽ đa giác: để mặc định thì đa giác vẽ thuận chiều kim đồng hồ đùn ngược.
    return extrude(mat * Polygon(*diem, align=None), day, dir=mat.z_dir)


def vong_ong(path_wire, r):  # ống tròn bán kính r chạy theo đường path_wire
    p0 = path_wire @ 0
    t0 = path_wire % 0
    return sweep(Plane(origin=p0, z_dir=t0) * Circle(r), path_wire)


# ── CHI TIẾT NHỎ DÙNG CHUNG — mọi bu lông / ốc / đinh tán trên xe dựng bằng các hàm này, CẤM thay bằng trụ trơn ──
def _dat(diem, huong, s):  # đặt khối dựng quanh gốc, trục +z → tại 'diem' hướng 'huong' (vector pháp tuyến mặt bắt)
    return Plane(origin=tuple(diem), z_dir=tuple(huong)).location * s


def bu_long(diem, huong=(0, 0, 1), d=12, kieu='luc_giac', bich=True, cao=None):
    # đầu bu lông theo chuẩn ISO tỷ lệ với đường kính ren d:
    #   'luc_giac'   lục giác S = 1.5d, cao 0.65d, vát đỉnh, có bích đệm Ø2.2d (bich=True)
    #   'luc_giac_chim' đầu trụ Ø1.6d có lỗ lục giác chìm 0.5d (bu lông lục giác chìm)
    #   'ranh'       đầu tròn dẹt Ø1.8d có rãnh xẻ 0.2d (vít xẻ rãnh)
    #   'chu_thap'   đầu tròn dẹt có rãnh chữ thập
    s = None
    z = 0
    if bich and kieu == 'luc_giac':
        s = Cylinder(1.1 * d, 0.18 * d, align=(Align.CENTER, Align.CENTER, Align.MIN)); z = 0.18 * d
    if kieu == 'luc_giac':
        h = cao or 0.65 * d
        dau = extrude(RegularPolygon(0.75 * d / math.cos(math.pi / 6), 6), h)
        dau &= Cone(0.95 * d, 0.6 * d, h, align=(Align.CENTER, Align.CENTER, Align.MIN))   # vát đỉnh 30°
        dau = Pos(0, 0, z) * dau
    elif kieu == 'luc_giac_chim':
        h = cao or 0.9 * d
        dau = Cylinder(0.8 * d, h, align=(Align.CENTER, Align.CENTER, Align.MIN))
        dau -= Pos(0, 0, h - 0.4 * d) * extrude(RegularPolygon(0.25 * d / math.cos(math.pi / 6), 6), 0.5 * d)
    else:
        h = cao or 0.45 * d
        dau = Cylinder(0.9 * d, h * 0.6, align=(Align.CENTER, Align.CENTER, Align.MIN))
        dau += Pos(0, 0, h * 0.6) * Cone(0.9 * d, 0.6 * d, h * 0.4, align=(Align.CENTER, Align.CENTER, Align.MIN))
        dau -= Pos(0, 0, h * 0.75) * Box(2 * d, 0.2 * d, h)
        if kieu == 'chu_thap':
            dau -= Pos(0, 0, h * 0.75) * Box(0.2 * d, 2 * d, h)
    s = dau if s is None else s + dau
    return _dat(diem, huong, s)


def dinh_tan(diem, huong=(0, 0, 1), d=8):  # đinh tán đầu chỏm cầu Ø1.7d, cao 0.6d
    s = Sphere(0.85 * d) & Box(2 * d, 2 * d, 0.6 * d, align=(Align.CENTER, Align.CENTER, Align.MIN))
    return _dat(diem, huong, s)


def dai_oc(diem, huong=(0, 0, 1), d=12):  # đai ốc lục giác S = 1.5d cao 0.8d, vát hai đầu, lỗ ren d
    h = 0.8 * d
    s = extrude(RegularPolygon(0.75 * d / math.cos(math.pi / 6), 6), h)
    s &= Cone(0.95 * d, 0.6 * d, h / 2, align=(Align.CENTER, Align.CENTER, Align.MIN)).moved(Location((0, 0, h / 2))) + \
        Cone(0.6 * d, 0.95 * d, h / 2, align=(Align.CENTER, Align.CENTER, Align.MIN))
    s -= Cylinder(0.5 * d, h * 3)
    return _dat(diem, huong, s)


def lo_xo(diem, huong=(0, 0, 1), d_ngoai=176, d_day=28, cao=520, so_vong=7, vong_khep=1):
    # LÒ XO XOẮN — dùng hàm này, CẤM tự vẽ Spline hàng nghìn điểm rồi sweep (giam-xoc.3: dựng > 25 phút, bị khử, không có bản nào).
    # diem = tâm mặt đáy lò xo, huong = trục lò xo; d_ngoai = đường kính ngoài, d_day = đường kính dây; cao = dài phủ bì;
    # vong_khep = số vòng khép (bước = d_day) ở MỖI đầu, phần giữa chia đều. Dựng < 1 giây (Helix + sweep).
    from build123d import Helix, Compound
    r = (d_ngoai - d_day) / 2; rd = d_day / 2; H = cao - d_day; ph = []
    hk = d_day * vong_khep; hg = H - 2 * hk; ng = max(so_vong - 2 * vong_khep, 0.5)
    doan = [(d_day, hk, 0), (hg / ng, hg, hk), (d_day, hk, hk + hg)] if vong_khep and hg > 0 else [(H / so_vong, H, 0)]
    goc = 0.0
    for buoc, dai, z0 in doan:
        if dai <= 0: continue
        h = Rot(0, 0, goc) * Pos(0, 0, rd + z0) * Helix(buoc, dai, r)
        ph.append(sweep(Plane(origin=h @ 0, z_dir=h % 0) * Circle(rd), h, is_frenet=True)); goc += 360 * dai / buoc
    return _dat(diem, huong, Compound(children=ph) if len(ph) > 1 else ph[0])

# xuất cả hàm tên _x (vd _dat) qua "from _chung import *": mã AI đọc thư viện rồi gọi _dat → NameError (07/12/2026)
__all__ = [k for k in list(globals()) if not k.startswith("__")]
