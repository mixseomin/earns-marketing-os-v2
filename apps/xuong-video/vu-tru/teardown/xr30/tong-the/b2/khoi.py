# BƯỚC 2 · BẢNG KHỐI THÔ — một nguồn số cho Blender (dung.py), máy chấm (cham.py) và sổ tiến độ (vị trí + gắn vào).
# Mỗi khối: TÂM + KÍCH THƯỚC + XOAY (độ nghiêng, Euler XYZ độ; trụ có thêm trục hướng) + thành phần (nút cây), dạng (vòng = lăng trụ có vát theo các vòng mặt bằng; trụ = trụ đa giác từ p0 tới p1),
# và GẮN: gắn vào khối nào, ở mặt nào, tại điểm nào — để khi tách tấm / làm chi tiết (b3, b4) mỗi phần biết chỗ của nó.
#
# HỆ TOẠ ĐỘ XE (m): gốc = mặt đất, ngay dưới mũi xe, giữa bề ngang.
#   x: 0 ở mũi → 8,2 ở đuôi · y: + về bên PHẢI xe (đứng sau nhìn tới) · z: 0 mặt đất → lên.
# Quy đổi từ tờ B1 (b1/do.json): TOP x=(py-5)/51,71  y=(px-164)/86,11 · REAR y=(px-246,5)/134,72  z=(242-py)/75,62.
# Số chọn lấy ở b1/lech.json (Ø bánh 1,79 · thân 2,0 · vệt 2,65 · trục 2,13/2,03 · loe đuôi 2,52 · 10 ống phóng).
# tra-repo-ok: bảng số + hình học lăng trụ vài chục dòng, keo dán nội bộ.
import json, math, os

T = os.path.dirname(os.path.abspath(__file__))
L, W, H = 8.2, 3.6, 3.2
R_BANH, RONG_BANH, VET = 1.79 / 2, 0.70, 2.65
TRUC = [1.45, 1.45 + 2.13, 1.45 + 2.13 + 2.03]   # TOP: tâm bánh 1 ở py 80 → x 1,45
GAM = 0.49


def hcn(x0, x1, y0, y1):   # chữ nhật mặt bằng, ngược kim đồng hồ nhìn từ trên
    return [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]


def thang(x0, x1, r0, r1, vat=0.0):   # hình thang đối xứng: nửa rộng r0 ở x0, r1 ở x1; vat = cắt góc
    if not vat: return [(x0, -r0), (x1, -r1), (x1, r1), (x0, r0)]
    return [(x0 + vat, -r0), (x1 - vat, -r1), (x1, -r1 + vat), (x1, r1 - vat), (x1 - vat, r1), (x0 + vat, r0), (x0, r0 - vat), (x0, -r0 + vat)]


def vien(pts):   # viền đối xứng qua trục dọc từ các điểm (x, nửa rộng) tăng dần theo x
    return [(x, -r) for x, r in pts] + [(x, r) for x, r in reversed(pts)]


def V(ten, tp, vong, gan, mau='trang', ghi=''):
    return {'ten': ten, 'thanh_phan': tp, 'dang': 'vong', 'vong': [([list(map(float, p)) for p in poly], float(z)) for poly, z in vong],
            'gan': gan, 'mau': mau, 'ghi': ghi}


def TR(ten, tp, p0, p1, r, gan, n=16, mau='xam', ghi=''):
    return {'ten': ten, 'thanh_phan': tp, 'dang': 'tru', 'p0': list(map(float, p0)), 'p1': list(map(float, p1)), 'r': float(r), 'n': n,
            'gan': gan, 'mau': mau, 'ghi': ghi}


def G(vao, mat, diem):   # gắn vào khối `vao`, mặt `mat`, điểm tiếp xúc (x, y, z)
    return {'vao': vao, 'mat': mat, 'diem': [round(v, 3) for v in diem]}


def bang():
    K = []
    # --- thân: lõi + đáy + hai tấm hông (có loe ngang cụm đèn sau, REAR 2,52) + sàn nóc sau
    K.append(V('than-loi', 'than', [(hcn(0.87, 6.58, -0.8, 0.8), 0.9), (hcn(0.87, 6.58, -0.8, 0.8), 2.2)],
               G('', 'gốc', (3.7, 0, 0.9)), ghi='khối gốc: mọi khối khác gắn dần vào đây'))
    K.append(V('than-day', 'than-day', [(thang(0.75, 7.25, 0.6, 0.6, 0.1), GAM), (thang(0.6, 7.4, 0.78, 0.78, 0.15), 0.92)],
               G('than-loi', 'dưới', (3.7, 0, 0.9))))
    for s, ten in ((-1, 't'), (1, 'p')):
        k = lambda y: s * y
        K.append(V(f'than-hong-{ten}', f'than-hong-{ten}', [(hcn(0.87, 6.9, min(k(0.8), k(1.0)), max(k(0.8), k(1.0))), 0.95),
                                                             (hcn(0.87, 6.9, min(k(0.8), k(0.9)), max(k(0.8), k(0.9))), 2.18)],
                   G('than-loi', 'hông ' + ('trái' if s < 0 else 'phải'), (3.7, k(0.8), 1.5))))
        K.append(V(f'than-hong-{ten}-loe', f'than-hong-{ten}', [(hcn(5.0, 6.45, min(k(0.95), k(1.3)), max(k(0.95), k(1.3))), 1.85),
                                                                (hcn(5.0, 6.45, min(k(0.95), k(1.24)), max(k(0.95), k(1.24))), 2.15),
                                                                (hcn(5.1, 6.4, min(k(0.95), k(1.05)), max(k(0.95), k(1.05))), 2.45)],
                   G(f'than-hong-{ten}', 'mặt ngoài, trên bánh 3', (5.7, k(0.95), 2.1)),
                   ghi='hông loe trên bánh 3 (REAR ±1,3 ở z 1,75–2,15; TOP không lộ vì bánh che, sau bánh TOP chỉ ±0,99)'))
    K.append(V('than-noc', 'than-noc', [(thang(3.09, 8.12, 0.85, 0.62), 2.2), (thang(3.25, 8.05, 0.6, 0.45), 2.6)],
               G('than-loi', 'trên, sau cabin', (4.5, 0, 2.2)), ghi='sàn nóc sau + khối nổi giữa (REAR cao tới 2,6 ở bề ngang ~1 m)'))
    # --- cabin kính: đáy 2,22 × 1,71 (TOP), nóc hẹp + kính trước nghiêng
    K.append(V('cabin', 'cabin', [(thang(0.87, 3.09, 0.855, 0.855, 0.12), 2.2), (thang(1.35, 3.0, 0.62, 0.72, 0.1), 2.92)],
               G('than-loi', 'trên, trước', (2.0, 0, 2.2))))
    # --- mũi lục giác: rộng 1,30 ở mặt trước → 2,0 ở chỗ nối thân; mặt trước lục giác (hẹp đáy, hẹp đỉnh)
    K.append(V('mui', 'mui', [(thang(0.12, 0.87, 0.4, 0.95, 0.05), 0.75), (thang(0.0, 0.87, 0.36, 1.0, 0.05), 1.35),
                              (thang(0.18, 0.87, 0.42, 0.9, 0.05), 2.18)],
               G('than-loi', 'trước', (0.87, 0, 1.5))))
    # --- đuôi: 1,62 dài, thu từ 2,0 về 1,18 ở mút
    K.append(V('duoi', 'duoi', [(vien([(6.58, 0.9), (7.25, 0.8), (7.93, 0.6), (8.1, 0.42)]), 0.8),
                                (vien([(6.58, 1.0), (7.25, 0.89), (7.64, 0.78), (7.93, 0.67), (8.2, 0.47)]), 1.5),
                                (vien([(6.58, 0.9), (7.25, 0.8), (7.93, 0.6), (8.12, 0.45)]), 2.2)],
               G('than-loi', 'sau', (6.58, 0, 1.5))))
    K.append(V('duoi-cua', 'duoi-cua', [(hcn(8.12, 8.2, -0.45, 0.45), 1.28), (hcn(8.12, 8.2, -0.45, 0.45), 2.58)],
               G('duoi', 'mặt sau', (8.12, 0, 1.9)), mau='xam', ghi='cửa sau REAR 0,89 × 1,32'))
    # --- bệ phóng: lệch TRÁI (REAR px 104–182 → y −1,06…−0,48), dọc sau cabin; Ø hộp ~0,66, trục dọc xe
    yb = -0.72
    K.append(V('bp-de', 'bp-de', [(hcn(4.9, 5.6, yb - 0.17, yb + 0.17), 2.45), (hcn(5.0, 5.5, yb - 0.12, yb + 0.12), 2.6)],
               G('than-noc', 'trên, mép trái', (5.25, -0.57, 2.45)), mau='xam'))
    K.append(TR('bp-hop', 'bp-hop', (4.35, yb, 2.88), (6.05, yb, 2.88), 0.34, G('bp-de', 'trên', (5.25, yb, 2.6)), n=12,
                ghi='hộp 10 ống, mặt ống quay về sau (REAR thấy mặt ống)'))
    # --- dàn đèn nóc: REAR px 213–302 → y −0,25…+0,41, z 2,87–3,13; dọc đặt trên nóc cabin
    K.append(V('den-noc', 'den-noc', [(hcn(1.45, 1.75, -0.25, 0.41), 2.85), (hcn(1.45, 1.75, -0.25, 0.41), 3.15)],
               G('cabin', 'nóc', (1.6, 0.08, 2.85)), mau='vang'))
    # --- ăng-ten: REAR px 335–340 → y +0,68 và px 384–388 → y +1,03; đầu bị cắt nên lấy tới đỉnh 3,2
    K.append(TR('ang-ten-1', 'ang-ten', (6.3, 0.67, 2.4), (6.3, 0.67, 3.2), 0.025, G('than-noc', 'trên, mép phải', (6.3, 0.67, 2.4)), n=6))
    K.append(TR('ang-ten-2', 'ang-ten', (6.2, 1.03, 2.45), (6.2, 1.03, 3.15), 0.025, G('than-hong-p-loe', 'trên', (6.2, 1.03, 2.45)), n=6))
    # --- 6 bánh: Ø 1,79 × 0,70, vệt 2,65, trục 2,13 / 2,03 + đùm nhô 0,125 (rộng tổng 3,6 tính tới mép đùm)
    for i, x in enumerate(TRUC, 1):
        for s, ten in ((-1, 't'), (1, 'p')):
            yc = s * VET / 2
            K.append(TR(f'banh-{i}{ten}', 'banh-1', (x, yc - RONG_BANH / 2, R_BANH), (x, yc + RONG_BANH / 2, R_BANH), R_BANH,
                        G(f'giam-chan-{i}{ten}', 'đầu dưới (đùm)', (x, s * (VET / 2 - RONG_BANH / 2), R_BANH)), n=20, mau='den'))
            K.append(TR(f'dum-{i}{ten}', 'banh-1', (x, s * (VET / 2 + RONG_BANH / 2), R_BANH), (x, s * W / 2, R_BANH), 0.52,
                        G(f'banh-{i}{ten}', 'mặt ngoài', (x, s * (VET / 2 + RONG_BANH / 2), R_BANH)), n=16, mau='trang'))
            # giảm chấn: REAR lò xo Ø ~0,25 từ hông thân (y 0,72, z 1,95) chéo xuống tới đùm trong (y 0,96, z 0,6)
            K.append(TR(f'giam-chan-{i}{ten}', 'giam-chan', (x, s * 0.72, 1.95), (x, s * 0.96, 0.6), 0.12,
                        G('than-loi', 'hông ' + ('trái' if s < 0 else 'phải'), (x, s * 0.72, 1.95)), n=8, mau='do'))
            # tay đòn dưới: REAR dải z 0,3–0,6 kín từ đáy thân ra bánh
            K.append(TR(f'tay-duoi-{i}{ten}', 'giam-chan', (x, s * 0.55, 0.5), (x, s * 0.98, 0.72), 0.08,
                        G('than-day', 'đáy ' + ('trái' if s < 0 else 'phải'), (x, s * 0.55, 0.5)), n=8, mau='xam'))
    return K


def luoi(k):   # → (đỉnh, mặt) — dùng chung cho Blender và cho bộ đo hộp bao
    if k['dang'] == 'vong':
        vg = k['vong']; n = len(vg[0][0]); v = [(x, y, z) for poly, z in vg for x, y in poly]; f = []
        for r in range(len(vg) - 1):
            for i in range(n):
                a, b = r * n + i, r * n + (i + 1) % n
                f.append((a, b, b + n, a + n))
        f.append(tuple(range(n))[::-1]); f.append(tuple(range((len(vg) - 1) * n, len(vg) * n)))
        return v, f
    p0, p1, r, n = k['p0'], k['p1'], k['r'], k['n']
    d = [p1[i] - p0[i] for i in range(3)]; l = math.sqrt(sum(c * c for c in d)); d = [c / l for c in d]
    a = (1, 0, 0) if abs(d[0]) < 0.9 else (0, 1, 0)
    u = [a[1] * d[2] - a[2] * d[1], a[2] * d[0] - a[0] * d[2], a[0] * d[1] - a[1] * d[0]]; lu = math.sqrt(sum(c * c for c in u)); u = [c / lu for c in u]
    w = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]]
    v = []
    for p in (p0, p1):
        for i in range(n):
            t = 2 * math.pi * (i + 0.5) / n
            v.append(tuple(p[j] + r * (math.cos(t) * u[j] + math.sin(t) * w[j]) for j in range(3)))
    f = [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)] + [tuple(range(n))[::-1], tuple(range(n, 2 * n))]
    return v, f


def xoay(k):   # hướng khối (độ, Euler XYZ, Blender): khối vòng dựng thẳng theo trục xe = 0; trụ = quay trục Z cục bộ về p0→p1
    if k['dang'] == 'vong': return [0.0, 0.0, 0.0], [0.0, 0.0, 1.0]
    d = [k['p1'][i] - k['p0'][i] for i in range(3)]; l = math.sqrt(sum(c * c for c in d)); d = [c / l for c in d]
    a = -math.asin(max(-1, min(1, d[1]))); b = math.atan2(d[0], d[2])
    return [round(math.degrees(a), 2), round(math.degrees(b), 2), 0.0], [round(c, 4) for c in d]


def hop(k):
    v, _ = luoi(k); return [[round(min(p[i] for p in v), 3) for i in range(3)], [round(max(p[i] for p in v), 3) for i in range(3)]]


if __name__ == '__main__':
    K = bang(); ra = []
    for k in K:
        lo, hi = hop(k); xo, tr = xoay(k)
        ra.append({'ten': k['ten'], 'thanh_phan': k['thanh_phan'], 'dang': k['dang'], 'mau': k['mau'],
                   'tam': [round((lo[i] + hi[i]) / 2, 3) for i in range(3)], 'kt': [round(hi[i] - lo[i], 3) for i in range(3)],
                   'xoay_do': xo, 'truc': tr, 'dai_truc': round(math.dist(k['p0'], k['p1']), 3) if k['dang'] == 'tru' else None,
                   'hop': [lo, hi], 'gan': k['gan'], 'ghi': k['ghi']})
    lo = [min(r['hop'][0][i] for r in ra) for i in range(3)]; hi = [max(r['hop'][1][i] for r in ra) for i in range(3)]
    json.dump({'he_toa_do': 'm · gốc mặt đất dưới mũi xe, giữa ngang · x mũi→đuôi · y + bên phải · z lên',
               'hop_xe': [lo, hi], 'kt_xe': [round(hi[i] - lo[i], 3) for i in range(3)], 'khoi': ra},
              open(f'{T}/khoi.json', 'w'), ensure_ascii=False, indent=1)
    print(len(ra), 'khối ·', len({r['thanh_phan'] for r in ra}), 'thành phần · hộp xe', [round(hi[i] - lo[i], 2) for i in range(3)])
