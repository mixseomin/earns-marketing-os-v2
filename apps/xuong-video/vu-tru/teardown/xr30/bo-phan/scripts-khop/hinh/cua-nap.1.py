# Nắp cửa giáp cua-nap.1 — dựng theo bản vẽ 5-chi-tiet-ve/cua-nap.1.png (900 × 800 × 60).
# Toạ độ góc T như sổ: x 1010…1910 (bản lề ở mép x 1010), y −400…400, z 2580…2640.
# Phần: tấm đế bát giác vát 120 · vành viền nổi chia đoạn bằng rãnh (vạch đỏ ở bản vẽ) ·
# tấm giữa bát giác nổi mép vát · khối tay nắm có khe ở mép đối bản lề · bu lông trên vành.
from build123d import Box, Cylinder, Polygon, Pos, Rot, loft

CX, Z0 = 1460, 2580          # tâm nắp theo x, mặt dưới


def bat_giac(w, h, c):
    a, b = w / 2, h / 2
    return [(-a + c, -b), (a - c, -b), (a, -b + c), (a, b - c), (a - c, b), (-a + c, b), (-a, b - c), (-a, -b + c)]


def tang(w, h, c, z0, z1, vat):
    # khối bát giác mép trên vát vào 'vat' mm
    duoi = Pos(CX, 0, z0) * Polygon(*bat_giac(w, h, c), align=None)
    tren = Pos(CX, 0, z1) * Polygon(*bat_giac(w - 2 * vat, h - 2 * vat, max(c - vat * 0.4, 1)), align=None)
    return loft([duoi, tren])


def hinh():
    s = tang(900, 800, 120, Z0, Z0 + 38, 8)                        # tấm đế
    s += tang(880, 780, 114, Z0 + 38, Z0 + 52, 18)                 # vành viền nổi
    s -= tang(600, 540, 96, Z0 + 44, Z0 + 53, -4)                  # lòng vành (khoét để tấm giữa nổi riêng)
    s += tang(580, 520, 90, Z0 + 38, Z0 + 60, 22)                  # tấm giữa nổi
    # rãnh chia đoạn vành (8 rãnh ở hai đầu mỗi góc vát) — rộng 14, sâu 6
    for sx in (-1, 1):
        for sy in (-1, 1):
            for dx, dy, goc in ((300, 330, 0), (390, 255, 90)):
                s -= Pos(CX + sx * dx, sy * dy, Z0 + 49) * Rot(0, 0, goc) * Box(14, 130, 12)
    # khối tay nắm ở mép đối bản lề (x 1910) và khối gờ ở mép bản lề, cao tới 60
    for x, khe in ((1910 - 70, True), (1010 + 70, False)):
        s += Pos(x, 0, Z0 + 49) * Box(110, 300, 22)
        if khe:
            s -= Pos(x, 0, Z0 + 52) * Box(46, 170, 20)              # khe tay nắm
    # bu lông trên vành (đầu tròn Ø16, nhô 4)
    for x, y in ((1460 - 330, 340), (1460 + 330, 340), (1460 - 330, -340), (1460 + 330, -340),
                 (1460 - 410, 150), (1460 + 410, 150), (1460 - 410, -150), (1460 + 410, -150)):
        s += Pos(x, y, Z0 + 54) * Cylinder(8, 8)
    return s
