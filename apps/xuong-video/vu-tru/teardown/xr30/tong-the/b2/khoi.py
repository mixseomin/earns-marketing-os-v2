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
# LÀM LẠI 06/12/2026 — anh chốt "phối cảnh làm chuẩn": số đọc từ tờ phối cảnh qua máy ảnh khớp bánh (b2/khop_pc.py → b2/camera-pc.json),
#   chiếu ngược nét thân lên mặt hông y=−1 (gầm hông 1,34 → 1,73 ở đuôi · đai kính 2,4–2,6 · nóc cabin 2,73 · đuôi tới 9,06),
#   mặt mũi x=0 nửa rộng 0,6 z 1,15–1,86, bệ phóng 4,64 → 7,87 ở z ~3,2. TOP/REAR chỉ còn dùng cho chi tiết tấm (b3).
#   Phần tờ không thấy (bên PHẢI xe) = ĐỐI XỨNG bên trái (anh 06/12/2026), kể cả bệ phóng: HAI súng y ±0,72 (anh 06/12/2026).
L, W, H = 9.1, 3.79, 3.55
R_BANH, RONG_BANH, VET = 1.79 / 2, 0.70, 2.84
TRUC = [1.3, 6.45, 8.5]   # khop_pc: 1,29 / 6,44 / 8,52 — cặp sau sát nhau (2,05 = Ø + 0,26) như tờ vẽ
GAM = 0.95
Z0, Z1 = 1.35, 2.42       # gầm hông / đai kính ở nửa trước
Z0S, Z1S = 1.72, 2.6      # nửa sau (sau x 5,6): gầm + vai nâng lên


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
    # --- thân: lõi + khung gầm (thấy tay đòn bên dưới) + hai tấm hông (nửa trước thấp, nửa sau cao) + loe trên cặp bánh sau + sàn nóc sau
    K.append(V('than-loi', 'than', [(hcn(0.95, 8.75, -0.8, 0.8), Z0), (hcn(0.95, 8.75, -0.8, 0.8), Z1)],
               G('', 'gốc', (4.8, 0, Z0)), ghi='khối gốc: mọi khối khác gắn dần vào đây'))
    K.append(V('than-day', 'than-day', [(thang(1.0, 8.7, 0.5, 0.5, 0.1), GAM), (thang(0.9, 8.8, 0.72, 0.72, 0.15), Z0 + 0.03)],
               G('than-loi', 'dưới', (4.8, 0, Z0)), mau='xam', ghi='khung gầm: tờ phối cảnh thấy tay đòn + lò xo dưới thân'))
    for s, ten in ((-1, 't'), (1, 'p')):
        k = lambda y: s * y
        bt = 'trái' if s < 0 else 'phải'
        K.append(V(f'than-hong-{ten}', f'than-hong-{ten}', [(hcn(0.95, 5.6, min(k(0.8), k(1.0)), max(k(0.8), k(1.0))), Z0),
                                                             (hcn(0.95, 5.6, min(k(0.8), k(0.92)), max(k(0.8), k(0.92))), Z1)],
                   G('than-loi', 'hông ' + bt, (3.2, k(0.8), 1.9)), ghi='nửa trước: gầm 1,34 · đai 2,4 (chiếu ngược tờ phối cảnh)'))
        K.append(V(f'than-hong-{ten}-sau', f'than-hong-{ten}', [(hcn(5.6, 8.95, min(k(0.8), k(1.0)), max(k(0.8), k(1.0))), Z0S),
                                                                (hcn(5.6, 8.95, min(k(0.8), k(0.92)), max(k(0.8), k(0.92))), Z1S)],
                   G('than-loi', 'hông ' + bt + ', sau', (7.3, k(0.8), 2.1)), ghi='nửa sau: gầm 1,73 · vai 2,6'))
        # hốc giảm chấn sau: tờ REAR tối kín |y| 0,54–1,32 · z 1,37–2,05 (lò xo đỏ sẫm trong hốc); thiếu khối này tia từ sau xuyên tới mũi (06/12/2026)
        # |y| ngoài 0,86 (trước 1,06): mặt trong lốp bánh 3 ở |y| 0,945, tay đòn xoay quanh trục x nên nhún lên 6° mép trên lốp vào trong ~7 cm → chừa 8,5 cm (B6 đo: vách cũ lấn lốp 0,45 m, bánh 3 kẹt 0°)
        K.append(V(f'than-hoc-gc-{ten}', f'than-hong-{ten}', [(hcn(8.0, 8.3, min(k(0.72), k(0.86)), max(k(0.72), k(0.86))), 1.3),
                                                              (hcn(8.0, 8.3, min(k(0.72), k(0.86)), max(k(0.72), k(0.86))), Z0S)],
                   G(f'than-hong-{ten}-sau', 'dưới, trước bánh 3', (8.15, k(0.79), Z0S)), mau='den', ghi='vách hốc giảm chấn sau, nằm sau lò xo bánh 3'))
        K.append(V(f'than-hong-{ten}-loe', f'than-hong-{ten}', [(hcn(5.7, 8.9, min(k(0.95), k(1.3)), max(k(0.95), k(1.3))), 1.95),
                                                                (hcn(5.7, 8.9, min(k(0.95), k(1.24)), max(k(0.95), k(1.24))), 2.4),
                                                                (hcn(5.8, 8.85, min(k(0.95), k(1.05)), max(k(0.95), k(1.05))), 2.62)],
                   G(f'than-hong-{ten}-sau', 'mặt ngoài, trên cặp bánh sau', (7.3, k(0.95), 2.2)),
                   ghi='hông loe trên cặp bánh 2–3 (REAR ±1,3)'))
    K.append(V('than-noc', 'than-noc', [(thang(3.9, 9.0, 0.85, 0.75), Z1S), (thang(4.05, 8.9, 0.62, 0.55), 2.78)],
               G('than-loi', 'trên, sau cabin', (6.0, 0, Z1)), ghi='sàn nóc sau + khối nổi giữa'))
    # --- cabin kính thấp: đai 2,42 → nóc 2,78 (tờ: kính chỉ một dải hẹp dưới nóc)
    K.append(V('cabin', 'cabin', [(thang(0.95, 3.95, 0.9, 0.9, 0.12), Z1), (thang(1.25, 3.85, 0.72, 0.78, 0.1), 2.78)],
               G('than-loi', 'trên, trước', (2.4, 0, Z1))))
    # --- mũi: mặt trước bát giác x=0 nửa rộng 0,6 (z 1,15–1,86 là khung biển SCORPION) + cản dưới tới 0,85; loe về 1,0 ở chỗ nối thân
    K.append(V('mui', 'mui', [(thang(0.15, 0.95, 0.48, 0.85, 0.05), 0.85), (thang(0.0, 0.95, 0.6, 1.0, 0.05), 1.5),
                              (thang(0.12, 0.95, 0.5, 0.95, 0.05), 1.95), (thang(0.6, 0.95, 0.6, 0.9, 0.05), Z1)],
               G('than-loi', 'trước', (0.95, 0, 1.6))))
    # --- đuôi: mút sau 9,06 (mép trên) / 8,6 (mép dưới), thu dần
    K.append(V('duoi', 'duoi', [(vien([(8.75, 0.85), (8.6, 0.82)][:1] + [(8.95, 0.7)]), Z0S),
                                (vien([(8.75, 1.0), (9.05, 0.6)]), 2.2),
                                (vien([(8.75, 0.9), (9.06, 0.55)]), Z1S)],
               G('than-loi', 'sau', (8.75, 0, 2.1))))
    K.append(V('duoi-cua', 'duoi-cua', [(hcn(9.02, 9.1, -0.42, 0.42), 1.85), (hcn(9.02, 9.1, -0.42, 0.42), 2.5)],
               G('duoi', 'mặt sau', (9.04, 0, 2.15)), mau='xam', ghi='cửa sau'))
    # --- bệ phóng: HAI súng đối xứng y ±0,72 (anh 06/12/2026 "sẽ có 2 súng"); tờ phối cảnh: mặt ống ở x 4,64, đuôi hộp 7,87, tâm z ~3,2, Ø ~0,64
    for s, ten in ((-1, 't'), (1, 'p')):
        yb = s * 0.72
        K.append(V(f'bp-de-{ten}', 'bp-de', [(hcn(5.6, 6.9, yb - 0.2, yb + 0.2), 2.78), (hcn(5.75, 6.75, yb - 0.14, yb + 0.14), 2.92)],
                   G('than-noc', 'trên, mép ' + ('trái' if s < 0 else 'phải'), (6.25, yb, 2.78)), mau='xam'))
        K.append(TR(f'bp-hop-{ten}', 'bp-hop', (4.64, yb, 3.22), (7.87, yb, 3.22), 0.32, G(f'bp-de-{ten}', 'trên', (6.25, yb, 2.92)), n=12,
                    ghi='hộp 10 ống, mặt ống quay về TRƯỚC (tờ phối cảnh thấy mặt ống đỏ phía trước)'))
    # --- đèn nóc (chiếu ngược phối cảnh b2/camera-pc.json, 06/12/2026): dãy đèn thấp mép trước nóc cabin (px 380–500 → x 1,5–2,7)
    #     + giá đèn cao hai tầng giữa nóc (px 515–610 → x 2,8–3,8; đỉnh ≈ 3,1–3,3: tia phối cảnh trên trục giữa + tờ REAR thước bánh)
    K.append(V('den-noc', 'den-noc', [(hcn(1.5, 2.7, -0.6, 0.6), 2.78), (hcn(1.5, 2.7, -0.6, 0.6), 2.92)],
               G('cabin', 'nóc', (2.1, 0, 2.78)), mau='vang'))
    K.append(V('den-noc-gia', 'den-noc', [(hcn(2.8, 3.8, -0.45, 0.45), 2.78), (hcn(2.8, 3.8, -0.45, 0.45), 3.25)],
               G('cabin', 'nóc', (3.3, 0, 2.78)), mau='vang', ghi='giá đèn cao hai tầng; tờ REAR thấy 4 đèn tròn + thanh đèn'))
    # --- ăng-ten: hai cần mỗi bên sau bệ phóng (REAR thấy cả hai bên) — đối xứng
    for s, ten in ((-1, 't'), (1, 'p')):
        K.append(TR(f'ang-ten-1{ten}', 'ang-ten', (8.4, s * 0.55, 2.78), (8.4, s * 0.55, 3.7), 0.025, G('than-noc', 'trên, mép ' + ('trái' if s < 0 else 'phải'), (8.4, s * 0.55, 2.78)), n=6))
        K.append(TR(f'ang-ten-2{ten}', 'ang-ten', (8.6, s * 0.75, 2.62), (8.6, s * 0.75, 3.5), 0.025, G(f'than-hong-{ten}-loe', 'trên', (8.6, s * 0.75, 2.62)), n=6))
    # --- 6 bánh Ø 1,79 × 0,70, vệt 2,84, trục 1,3 / 6,45 / 8,5 + đùm nhô 0,125
    for i, x in enumerate(TRUC, 1):
        for s, ten in ((-1, 't'), (1, 'p')):
            yc = s * VET / 2
            K.append(TR(f'banh-{i}{ten}', 'banh-1', (x, yc - RONG_BANH / 2, R_BANH), (x, yc + RONG_BANH / 2, R_BANH), R_BANH,
                        G(f'giam-chan-{i}{ten}', 'đầu dưới (đùm)', (x, s * (VET / 2 - RONG_BANH / 2), R_BANH)), n=20, mau='den'))
            K.append(TR(f'dum-{i}{ten}', 'banh-1', (x, s * (VET / 2 + RONG_BANH / 2), R_BANH), (x, s * W / 2, R_BANH), 0.52,
                        G(f'banh-{i}{ten}', 'mặt ngoài', (x, s * (VET / 2 + RONG_BANH / 2), R_BANH)), n=16, mau='trang'))
            # giảm chấn: lò xo đỏ sẫm (tờ REAR: đọc như vùng tối) từ hông thân xuống đùm trong (tờ phối cảnh thấy rõ sau bánh 1 và trước bánh 2)
            ztr = Z0S if x > 5.6 else Z0
            K.append(TR(f'giam-chan-{i}{ten}', 'giam-chan', (x, s * 0.75, ztr + 0.45), (x, s * 1.0, R_BANH + 0.1), 0.12,
                        G('than-loi', 'hông ' + ('trái' if s < 0 else 'phải'), (x, s * 0.75, ztr + 0.45)), n=8, mau='do-sam'))
            K.append(TR(f'tay-duoi-{i}{ten}', 'giam-chan', (x, s * 0.5, 1.05), (x, s * 1.0, R_BANH), 0.08,
                        G('than-day', 'đáy ' + ('trái' if s < 0 else 'phải'), (x, s * 0.5, 1.05)), n=8, mau='xam'))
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
