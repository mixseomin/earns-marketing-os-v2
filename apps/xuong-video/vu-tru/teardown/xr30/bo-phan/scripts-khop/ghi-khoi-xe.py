# tra-repo-ok: dán keo nội bộ — ghi khối chiếm chỗ cho CẢ XE vào chi-tiet.json (chạy sau ghi-khoi.py), idempotent.
# Khối khai một lần; trường 'nhan' bảo dung-khoi.py nhân ra: 6goc · 4goc · 3cau · 2cau · doi_y (xem dung-khoi.py NHAN).
import json, os, math
p = os.path.join(os.path.dirname(__file__), '..', 'chi-tiet.json'); d = json.load(open(p))
def g(k, i): return d[k][i - 1]
H = lambda x, y, z: {'hop': {'x': x, 'y': y, 'z': z}}
O = lambda a, b, r: {'ong': {'a': a, 'b': b, 'r': r if isinstance(r, list) else [0, r]}}
W = lambda y, r: O([2700, y[0], 700], [2700, y[1], 700], r)        # đồng trục bánh trước-trái
S = lambda z, r: O([2700, 860, z[0]], [2700, 860, z[1]], r)        # trục giảm xóc
OX = lambda x, y, z, r: O([x[0], y, z], [x[1], y, z], r)           # ống dọc X
OY = lambda x, y, z, r: O([x, y[0], z], [x, y[1], z], r)           # ống ngang Y
OZ = lambda x, y, z, r: O([x, y, z[0]], [x, y, z[1]], r)           # ống đứng Z
hai = lambda f: [f(1), f(-1)]                                      # hai bên Y (khi không nhân doi_y)
def dat(k, i, kt=None, khop=None, khoi=None, lap=None, nhan=None, **kw):
    c = g(k, i)
    if kt: c['kich_thuoc'].update(kt)
    if khop: c['khop'] = khop
    if khoi is not None: c['khoi'] = khoi
    if lap is not None: c['lap'] = lap
    if nhan: c['nhan'] = nhan
    else: c.pop('nhan', None)
    c.update(kw)
def nhan(k, i, n): g(k, i)['nhan'] = n

# ── GÓC BÁNH: đã khai ở góc trước-trái (ghi-khoi.py) → nhân 6 góc
for k in ('lop', 'mam', 'dong-co-banh', 'giam-xoc', 'gam-cang'):
    for i in range(1, len(d[k]) + 1): nhan(k, i, '6goc')
nhan('khung-xuong', 3, '6goc'); nhan('khung-xuong', 4, '6goc')

# LỐP — các lớp còn lại
dat('lop', 3, khoi=[W([1080, 1120], [390, 640])], lap=['lop.5', 'lop.8', 'lop.7'], nhan='6goc')
dat('lop', 2, khoi=[W([1560, 1600], [390, 640])], lap=['lop.5', 'lop.8', 'lop.4', 'lop.7', 'mam.5'], nhan='6goc')
dat('lop', 4, khoi=[W([1600, 1625], [380, 420])], lap=['mam.5', 'lop.9', 'lop.8'], nhan='6goc')
dat('lop', 6, khoi=[W([1140, 1540], [400, 550])], lap=['lop.5', 'lop.7', 'lop.10'], nhan='6goc')
dat('lop', 7, khoi=[W([1100, 1580], [550, 620])], lap=['lop.5', 'lop.6'], nhan='6goc')
dat('lop', 8, khoi=[W([1080, 1110], [380, 410]), W([1570, 1600], [380, 410])], lap=['lop.5', 'lop.3', 'lop.2', 'mam.5', 'mam.11'], nhan='6goc')
dat('lop', 9, khoi=[O([2700 + 400 * math.cos(math.radians(a)), 1600, 700 + 400 * math.sin(math.radians(a))],
                      [2700 + 400 * math.cos(math.radians(a)), 1645, 700 + 400 * math.sin(math.radians(a))], 6) for a in (30, 120, 210, 300)],
    lap=['lop.4', 'mam.5'], nhan='6goc')
dat('lop', 10, khoi=[H([2670, 2730], [1300, 1340], [1080, 1100])], lap=['lop.5', 'lop.6'], nhan='6goc')
# MÂM — còn lại
dat('mam', 3, khoi=[W([1500, 1525], [247, 273])], nhan='6goc')
dat('mam', 6, khoi=[H([2655, 2745], [1640, 1680], [1080, 1140]), H([2655, 2745], [1640, 1680], [260, 320]),
                    H([3080, 3140], [1640, 1680], [655, 745]), H([2260, 2320], [1640, 1680], [655, 745])], lap=['mam.5', 'mam.4'], nhan='6goc')
dat('mam', 7, khoi=[W([1743, 1755], [0, 140])], lap=['mam.8'], nhan='6goc')
dat('mam', 8, khoi=[W([1740, 1755], [140, 160])], lap=['mam.4', 'mam.7'], nhan='6goc')
dat('mam', 9, khoi=[H([2700 + 265 * math.cos(math.radians(a)) - 55, 2700 + 265 * math.cos(math.radians(a)) + 55], [1755, 1760],
                      [700 + 265 * math.sin(math.radians(a)) - 45, 700 + 265 * math.sin(math.radians(a)) + 45]) for a in (90, 210, 330)],
    lap=['mam.4'], nhan='6goc')
dat('mam', 10, khoi=[O([2700 + 400 * math.cos(math.radians(a)), 1640, 700 + 400 * math.sin(math.radians(a))],
                       [2700 + 400 * math.cos(math.radians(a)), 1670, 700 + 400 * math.sin(math.radians(a))], 5) for a in (45, 135, 225, 315)],
    lap=['mam.5'], nhan='6goc')
# GIẢM XÓC / CÀNG — còn lại
dat('giam-xoc', 4, khoi=[O([2540, 860, 600], [2540, 860, 820], 35),
                         O([2575, 860, 650], [2660, 860, 650], 10)], lap=['giam-xoc.1'], nhan='6goc')
dat('giam-xoc', 7, kt={'dài': 180}, khoi=[S([1080, 1260], [16, 30])], lap=['giam-xoc.1', 'giam-xoc.2', 'giam-xoc.5', 'giam-xoc.6'], nhan='6goc')
CHOT = [(2410, 730, 925), (2990, 730, 925), (2475, 650, 480), (2925, 650, 480)]
dat('gam-cang', 4, khoi=[O([x - 35, y, z], [x + 35, y, z], [20, 40]) for x, y, z in CHOT],
    lap=['gam-cang.1', 'gam-cang.2', 'khung-xuong.3', 'khung-xuong.4', 'gam-cang.6'], nhan='6goc')
dat('gam-cang', 6, khoi=[O([x - 50, y, z], [x + 50, y, z], 10) for x, y, z in CHOT],
    lap=['gam-cang.1', 'gam-cang.2', 'khung-xuong.3', 'khung-xuong.4', 'gam-cang.4'], nhan='6goc')

# ── KHUNG
dat('khung-xuong', 1, khoi=[H([-3800, 3800], [400, 600], [550, 850])], lap=g('khung-xuong', 1).get('lap'), nhan='doi_y')
dat('khung-xuong', 2, so_luong=3, khoi=[H([2220, 2380], [-400, 400], [580, 820])], lap=['khung-xuong.1', 'lai.1', 'lai.6'], nhan='3cau')
dat('khung-xuong', 6, kt={'cao vách': 350},
    khop='khay giáp bụng Z 200–220 dưới cả xe; hai vách 20 mm bắt dưới dầm dọc (Y ±580–600, Z 220–550); lòng khay chứa khối pin',
    khoi=[H([-3400, 3400], [-600, 600], [200, 220]), H([-3400, 3400], [580, 600], [220, 550]), H([-3400, 3400], [-600, -580], [220, 550])],
    lap=['khung-xuong.1', 'khung-xuong.8'])
dat('khung-xuong', 7, khoi=[H([3300, 3800], [350, 650], [550, 850])], lap=['khung-xuong.1', 'dau-xe.6', 'dau-xe.7', 'duoi-xe.5', 'dong-co.7'], nhan='4goc')
dat('khung-xuong', 8, khoi=[OZ(x, 590, [500, 620], 8) for x in (-3000, -1800, -600, 600, 1800, 3000)], lap=['khung-xuong.6', 'khung-xuong.1'], nhan='doi_y')
L = []
for s in (1, -1):
    L += [OX([-200, 2200], 500 * s, 890, 40), OX([-200, 2200], 1200 * s, 2370, 40), OX([-200, 2200], 1200 * s, 1460, 40)]
    for x in (-200, 1000, 2200):
        L += [OZ(x, 500 * s, [890, 1460], 40), OY(x, [500 * s, 1200 * s], 1460, 40), OZ(x, 1200 * s, [1460, 2370], 40)]
for x in (575, 1100, 1700): L.append(OY(x, [-500, 500], 890, 40))
for x in (-200, 1000, 2200): L.append(OY(x, [-1200, 1200], 2370, 40))
dat('khung-xuong', 5, kt={'dài': 2480, 'rộng': 2480, 'cao': 1560},
    khop='ống Ø80: hai dọc dưới Y ±500 đứng trên dầm dọc (Z 890); 3 vòng cung ở X −200 / 1000 / 2200 — trụ dưới Y ±500, tay vươn Z 1460 ra Y ±1200, trụ trên tới nóc Z 2370; dọc giữa + dọc nóc Y ±1200; 3 ống ngang sàn đỡ ghế, hộp sống còn, máy tính',
    khoi=L, lap=['khung-xuong.1'])

# ── PIN (khay giữa sàn)
dat('pin', 1, khoi=[H([-600, 1800], [-550, 550], [220, 520])], lap=['khung-xuong.6', 'pin.2', 'pin.3', 'pin.7', 'pin.5'])
dat('pin', 2, khoi=[H(x, y, [260, 480]) for x in ([-520, 40], [40, 600], [600, 1160], [1160, 1720]) for y in ([-510, -170], [-170, 170], [170, 510])],
    lap=['pin.1', 'pin.3', 'pin.7'])
dat('pin', 3, khoi=[H([-550, 1750], [-525, 525], [235, 260])], lap=['pin.1', 'pin.2'])
dat('pin', 7, khoi=[H([-600, 1800], [-550, 550], [512, 520])], lap=['pin.1', 'pin.2'])
dat('pin', 5, khoi=[H([1800, 2200], [-250, 250], [300, 500])], lap=['pin.1', 'pin.6'])
dat('pin', 4, khoi=[H([1820, 2220], [600, 900], [850, 1000])], lap=['pin.6'], nhan='6goc')
dat('pin', 6, khoi=[OZ(2000, 200, [500, 1000], 17), OY(2000, [200, 640], 1000, 17)], lap=['pin.5', 'pin.4'])

# ── KHOANG LÁI + ĐIỆN TỬ TRONG CA-BIN
dat('khoang-lai', 1, khoi=[H([800, 1400], [-280, 280], [930, 2030])], lap=['khung-xuong.5', 'khoang-lai.2', 'khoang-lai.6'])
dat('khoang-lai', 2, khoi=[H([1400, 1420], [-200, 200], [1230, 1930])], lap=['khoang-lai.1'])
dat('khoang-lai', 3, khoi=[H([1740, 1860], [-210, 210], [1500, 1720])], lap=['khoang-lai.5'])
dat('khoang-lai', 4, khoi=hai(lambda s: H([1800, 1850], sorted([160 * s, 250 * s]), [930, 1190])))
dat('khoang-lai', 5, khoi=[H([1860, 2160], [-800, 800], [1650, 2010])], lap=['khoang-lai.3', 'khung-xuong.5'])
dat('khoang-lai', 6, khoi=[H([800, 920], [-130, 130], [2030, 2330])], lap=['khoang-lai.1'])
dat('khoang-lai', 7, khoi=[H([400, 750], [-250, 250], [930, 1330])], lap=['khung-xuong.5'])
dat('khoang-lai', 8, khoi=[H([450, 700], [-300, 300], [2350, 2410])], lap=['ca-bin.1'])
dat('dien-tu', 5, khoi=[H([1450, 1900], [-150, 150], [930, 1050])], lap=['khung-xuong.5'])
dat('cua-nap', 7, khoi=[H([1600, 1640], [-175, 175], [1400, 2400])])
dat('dien-tu', 6, khoi=[H([300, 600], [1140, 1240], [1500, 1700])], lap=['khung-xuong.5', 'ca-bin.2'])

# ── VỎ CA-BIN
dat('ca-bin', 1, khoi=[H([-800, 1100], [-1300, 1300], [2410, 2440]), H([1820, 2400], [-1300, 1300], [2410, 2440]),
                       H([1100, 1820], [350, 1300], [2410, 2440]), H([1100, 1820], [-1300, -350], [2410, 2440])],
    lap=['ca-bin.2', 'khung-xuong.5', 'cua-nap.2', 'gian-den.5', 'gian-den.6', 'de-vu-khi.3'])
dat('ca-bin', 2, khoi=hai(lambda s: H([-800, 2400], sorted([1240 * s, 1270 * s]), [1410, 2410])), lap=['khung-xuong.5', 'ca-bin.3'])
dat('ca-bin', 3, khoi=[H([2250, 2310], [-1100, 1100], [1600, 2300])], lap=['ca-bin.6'])
CUA = ([100, 900], [1200, 2000])
dat('ca-bin', 4, khoi=[H(x, sorted([1225 * s, 1285 * s]), [1800, 2250]) for s in (1, -1) for x in CUA], lap=['ca-bin.2', 'ca-bin.5'])
dat('ca-bin', 5, khoi=[H(x, sorted([1225 * s, 1285 * s]), z) for s in (1, -1) for x in CUA for z in ([1720, 1800], [2250, 2330])],
    lap=['ca-bin.2', 'ca-bin.4'])
dat('ca-bin', 6, khoi=[H([2310, 2330], [-1100, 1100], [2280, 2300]), H([2310, 2330], [-1100, 1100], [1600, 1620]),
                       H([2310, 2330], [1080, 1100], [1620, 2280]), H([2310, 2330], [-1100, -1080], [1620, 2280])], lap=['ca-bin.3'])
dat('ca-bin', 7, khoi=[OY(x, sorted([1270 * s, 1290 * s]), 2380, 6) for s in (1, -1) for x in range(-700, 2301, 300)], lap=['ca-bin.2'])

# ── BỆ VŨ KHÍ (nóc)
dat('de-vu-khi', 5, khoi=[H([-800, -400], [-400, 400], [2440, 2740])])
dat('de-vu-khi', 1, khoi=[O([300, 0, 2440], [300, 0, 2560], [600, 700])], lap=['de-vu-khi.2'])
dat('de-vu-khi', 2, kt={'rộng': 1200, 'cao': 740},
    khop='đế X 100–500 ngồi trên vành xoay (Z 2560–2680); hai tay Y ±480–600 cao tới Z 3300, mang ổ trục trống ở Z 3200',
    khoi=[H([100, 500], [-600, 600], [2560, 2680]), H([100, 500], [480, 600], [2680, 3300]), H([100, 500], [-600, -480], [2680, 3300])],
    lap=['de-vu-khi.1', 'de-vu-khi.3', 'ong-phong.5'])
dat('de-vu-khi', 4, khoi=[H([-800, 1600], [610, 910], [3070, 3330])])
dat('de-vu-khi', 3, khoi=[OY(300, [-600, -900], 2950, 110), OZ(300, -400, [2110, 2410], 110)], lap=['de-vu-khi.2', 'ca-bin.1'])
dat('de-vu-khi', 7, khoi=[H([150, 450], [-720, -470], [3300, 3550])], lap=['de-vu-khi.2'])
dat('de-vu-khi', 6, khoi=[OZ(x, 1150 * s, [2440, 2790], 40) for s in (1, -1) for x in (-500, -100, 300)])

# ── ỐNG PHÓNG (trống dọc X, Y 0, Z 3200)
dat('ong-phong', 3, khoi=[OX([-400, 1000], 0, 3200, 450)], lap=['ong-phong.2', 'ong-phong.7', 'ong-phong.5'])
dat('ong-phong', 1, khoi=[OX([1000, 1060], 0, 3200, 450)])
dat('ong-phong', 4, khoi=[OX([-520, -400], 0, 3200, 450)])
dat('ong-phong', 6, khoi=[OX([-770, -520], 0, 3200, 90)])
VONG = [(300 * math.cos(math.radians(30 * i)), 3200 + 300 * math.sin(math.radians(30 * i))) for i in range(12)]
dat('ong-phong', 2, khoi=[O([-400, y, z], [1000, y, z], 60) for y, z in VONG], lap=['ong-phong.3', 'ong-phong.7'])
dat('ong-phong', 7, khoi=[O([-350, y, z], [950, y, z], 55) for y, z in VONG], lap=['ong-phong.2', 'ong-phong.3'])
dat('ong-phong', 5, khoi=[OY(300, sorted([450 * s, 480 * s]), 3200, 100) for s in (1, -1)] + [OY(300, sorted([480 * s, 600 * s]), 3200, 60) for s in (1, -1)],
    lap=['ong-phong.3', 'de-vu-khi.2'])

# ── CỬA NẮP (lỗ nóc X 1100–1820, Y ±350)
dat('cua-nap', 2, khoi=[H([1010, 1100], [-500, 500], [2440, 2560]), H([1820, 1910], [-500, 500], [2440, 2560]),
                        H([1100, 1820], [350, 500], [2440, 2560]), H([1100, 1820], [-500, -350], [2440, 2560])], lap=['ca-bin.1', 'cua-nap.4'])
dat('cua-nap', 6, khoi=[H([1030, 1890], [360, 380], [2560, 2580]), H([1030, 1890], [-380, -360], [2560, 2580]),
                        H([1030, 1050], [-360, 360], [2560, 2580]), H([1870, 1890], [-360, 360], [2560, 2580])])
dat('cua-nap', 1, khoi=[H([1010, 1910], [-400, 400], [2580, 2640])], lap=['cua-nap.3', 'cua-nap.4'])
dat('cua-nap', 3, khoi=[OY(990, [180, 400], 2610, 20), OY(990, [-400, -180], 2610, 20)], lap=['cua-nap.1'])
dat('cua-nap', 4, khoi=[O([1105, 300 * s, 2470], [1540, 300 * s, 2580], 15) for s in (1, -1)], lap=['cua-nap.1', 'cua-nap.2'])
dat('cua-nap', 5, khoi=[OZ(1760, 0, [2640, 2680], 90)])
dat('cua-nap', 8, khoi=[H([1200, 1320], [-100, 100], [2640, 2890])])

# ── GIÁ ĐÈN
dat('gian-den', 3, khoi=[H([1920, 2420], [-900, 900], [2440, 2460])], lap=['gian-den.5', 'gian-den.6'])
dat('gian-den', 1, khoi=[H([1920, 2420], [-900, 900], [2460, 2760])])
dat('gian-den', 2, khoi=[H([2420, 2510], [-825 + 150 * i - 60, -825 + 150 * i + 60], [2550, 2670]) for i in range(12)])
dat('gian-den', 4, khoi=[OZ(1960, 850 * s, [2760, 4260], 6) for s in (1, -1)])
dat('gian-den', 5, khoi=[OZ(2100, 0, [2380, 2460], 10)])
dat('gian-den', 6, khoi=[OZ(x, y * sy, [2400, 2460], 5) for x in (1950, 2390) for y in (870,) for sy in (1, -1)], lap=['gian-den.3', 'ca-bin.1'])

# ── ĐIỆN TỬ NGOÀI
dat('dien-tu', 2, khoi=[OZ(x, 1240 * s, [2440, 2530], 60) for x in (-740, 2340) for s in (1, -1)])
dat('dien-tu', 3, khoi=[H(x, sorted([1270 * s, 1330 * s]), [2300, 2360]) for s in (1, -1) for x in ([-400, -320], [2200, 2280])]
    + [H(x, sorted([1300 * s, 1360 * s]), [2050, 2110]) for s in (1, -1) for x in ([4050, 4110], [-4110, -4050])])
dat('dien-tu', 4, khoi=[H([4050, 4090], [-75, 75], [800, 920])], nhan='2cau')
dat('dien-tu', 1, kt={'dài': 6560}, khop='chạy dọc mép ngoài dầm dọc trái (Y 620, Z 790) từ mũi tới đuôi, nhánh rẽ vào từng khoang',
    khoi=[OX([-3280, 3280], 620, 790, 20)])

# ── ĐỘNG CƠ (sau ca-bin, cầu giữa–sau)
dat('dong-co', 1, khoi=[H([-1750, -650], [-450, 450], [970, 1770])], lap=['dong-co.4', 'dong-co.2'])
dat('dong-co', 4, khoi=[H(x, sorted([425 * s, 575 * s]), [850, 970]) for x in ([-1650, -1450], [-950, -750]) for s in (1, -1)],
    lap=['dong-co.1', 'khung-xuong.1'])
dat('dong-co', 2, khoi=[OX([-2350, -1750], 0, 1370, 260)])
dat('dong-co', 3, khoi=[OY(-1900, [460, 780], 1550, 140)], lap=['dong-co.5'], nhan='doi_y')
dat('dong-co', 5, kt={'dài': 2260}, khop='từ cửa xả tăng áp trái lên Z 1800 rồi chạy dọc Y 700 ra ô thoát khí đuôi xe (X −4050)',
    khoi=[OZ(-1900, 700, [1690, 1800], 60), OX([-4050, -1900], 700, 1800, 60)], lap=['dong-co.3', 'duoi-xe.1', 'duoi-xe.7'])
dat('dong-co', 6, khoi=[OZ(-1300, -610, [1000, 1450], 150)])
dat('dong-co', 7, khoi=[H([-3800, -2400], [-450, 450], [850, 1250])], lap=['khung-xuong.1', 'khung-xuong.7', 'dong-co.8'])
dat('dong-co', 8, khoi=[OZ(-3100, 0, [1250, 1450], 45)])

# ── LÀM MÁT
dat('lam-mat', 1, khoi=[H([3900, 3980], [-600, 600], [950, 1550])], lap=['lam-mat.5'])
dat('lam-mat', 2, khoi=[OX([3770, 3890], 300 * s, 1360, 250) for s in (1, -1)])
dat('lam-mat', 3, khoi=[OX([-640, -440], 330, 1060, 60)], lap=['lam-mat.5'])
dat('lam-mat', 4, khoi=[H([3500, 3800], [700, 850], [1300, 1500])])
dat('lam-mat', 5, khoi=[OX([-440, 3900], 330, 1060, 25)], lap=['lam-mat.1', 'lam-mat.3'])
dat('lam-mat', 6, khoi=[H([3500, 3750], [-1000, -600], [1300, 1500])])

# ── ĐẦU XE
dat('dau-xe', 7, khoi=hai(lambda s: H([3410, 4010], sorted([1220 * s, 1300 * s]), [720, 1920]))
    + [H([3410, 4010], [-1300, 1300], [1860, 1920]), H([3410, 4010], [-1300, 1300], [720, 780])],
    lap=['khung-xuong.1', 'khung-xuong.7', 'dau-xe.4'])
dat('dau-xe', 1, khoi=[H([4010, 4050], [-1500, 1500], [750, 2150])], lap=['dau-xe.4'])
dat('dau-xe', 2, khoi=[H([4050, 4080], [-650, 650], [1000, 1500])])
dat('dau-xe', 4, khoi=hai(lambda s: H([3950, 4100], sorted([900 * s, 1300 * s]), [1300, 1700])), lap=['dau-xe.1', 'dau-xe.7'])
dat('dau-xe', 6, khoi=[H([3800, 4100], [-1400, 1400], [450, 700])], lap=['dau-xe.5'])
dat('dau-xe', 3, khoi=[H([4100, 4110], [-450, 450], [505, 645])])
dat('dau-xe', 5, khoi=hai(lambda s: H([3900, 4150], sorted([700 * s, 820 * s]), [500, 540])), lap=['dau-xe.6'])
# ── ĐUÔI XE
dat('duoi-xe', 1, khoi=[H([-4050, -4010], [-1500, 1500], [750, 2150])])
dat('duoi-xe', 3, khoi=[H([-4090, -4050], [-600, 600], [1100, 1900])])
dat('duoi-xe', 2, khoi=hai(lambda s: H([-4150, -4050], sorted([900 * s, 1400 * s]), [1500, 1620])))
dat('duoi-xe', 5, khoi=[H([-4100, -3800], [-1400, 1400], [450, 700])], lap=['duoi-xe.6'])
dat('duoi-xe', 4, khoi=[H([-4110, -4100], [-250, 250], [560, 680])])
dat('duoi-xe', 6, khoi=[H([-4150, -3900], [-60, 60], [500, 540])], lap=['duoi-xe.5'])
dat('duoi-xe', 7, khoi=[H([-4110, -4050], [700, 1100], [1700, 1900])])

# ── LÁI
nhan('lai', 1, '2cau')
for i in (2, 3, 4): nhan('lai', i, '4goc')
dat('lai', 5, khoi=[OZ(2450, 1040, [945, 975], 30)], lap=['dong-co-banh.6'], nhan='4goc')
dat('lai', 6, khoi=[H([2380, 2430], [-110, 110], [620, 780])])

d['_khoi'] = ('KHỐI CHIẾM CHỖ CẢ XE (scripts-khop/ghi-khoi.py + ghi-khoi-xe.py → dung-khoi.py, build123d), toạ độ xe mm. '
              'hop = hộp x/y/z; ong = ống thẳng a→b, bán kính [trong, ngoài]; cang_a = càng chữ A (chân ở y[0], khớp cầu ở y[1], rộng giữa hai chân, bản chân). '
              'nhan = máy nhân khối: 6goc (6 bánh), 4goc (cầu trước + sau, hai bên), 3cau / 2cau (theo cầu, khối đã đủ hai bên), doi_y (soi gương trái → phải); '
              'khối của chi tiết có nhan khai ở góc / cầu TRƯỚC, bên TRÁI. lap = chi tiết được phép chồng (lồng / bắt / xuyên có chủ ý), chỉ trong cùng góc. '
              'Mọi cặp chồng khác = lỗi số đo.')
d['_xe'] = ('TOẠ ĐỘ XE (mm): gốc = mặt đất dưới tâm cầu giữa; X tiến (+ mũi), Y trái, Z lên. '
           'Dài thân 8200 (mũi X=+4100, đuôi X=-4100), 8300 tính cả móc kéo; rộng 3520 tính cả nắp moay-ơ (thân 3000); '
           'cao 2440 tới nóc ca-bin, 3650 tới đỉnh trống ống phóng, 4260 tới đỉnh ăng-ten. '
           'Ba cầu ở X = +2700 / 0 / -2700, tâm bánh Z=700, tâm bánh Y=±1340 (lốp Ø1400 rộng 520). Hai dầm dọc tâm Y=±500. '
           'Động cơ trong bánh — không có cầu cứng, không bán trục. Số bao cả xe lấy từ dung-khoi.py (build123d).')
json.dump(d, open(p, 'w'), ensure_ascii=False, indent=1)
print('ghi xong:', sum(1 for k, v in d.items() if isinstance(v, list) for c in v if c.get('khoi')), 'chi tiết có khối /',
      sum(len(v) for v in d.values() if isinstance(v, list)))
