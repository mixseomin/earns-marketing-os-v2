# b1-camera: khớp camera lỗ kim cho hình phối cảnh (b1/cat/phoi-canh.png) từ cặp điểm 2D↔3D chọn tay.
# Hệ toạ độ xe: x tiến (mũi +4,1), y sang trái = phía người xem thấy, z lên, gốc = tâm mặt đất.
# Khung 3D theo thông số 8,2 × 3,6 × 3,2 m + trục bánh đo ở TOP (kich-thuoc.json).
# Ra: b1/camera.json (camera tốt nhất + sai số từng điểm + kiểm nhất quán) + b1/camera-khop.png (ảnh chứng: đùm thật ↔ đùm 3 đúng ra).
# Kết quả 06/12/2026: ảnh vẽ tay KHÔNG theo một camera lỗ kim (bánh sau vẽ dồn) → không lấy số đo từ phối cảnh.
# Chạy: python3 b1/camera.py
# tra-repo-ok: bình phương tối thiểu scipy, keo dán nội bộ.
import json, os, math
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy.optimize import least_squares

D = os.path.dirname(os.path.abspath(__file__))
anh = Image.open(os.path.join(D, 'cat', 'phoi-canh.png')).convert('RGB')
W, H = anh.size
CX, CY = W / 2, H / 2

DAI, RONG, CAO = 8.2, 3.6, 3.2
TRUC = [4.1 - 1.45, 4.1 - 3.58, 4.1 - 5.61]   # x trục 1/2/3 = đúng chỗ B2 đặt (TOP: tâm bánh 1 cách mũi 1,45 m; khoảng 2,13 + 2,03). Bản cũ 2,08/−0,05/−2,08 lệch 0,57 m về đuôi
YB = 1.325                           # tâm lốp theo y (vệt bánh 2,65 đo TOP)
YM = 1.675                           # mặt ngoài đùm (rộng lốp 0,70)
R = 0.90                             # bán kính lốp (Ø TOP 1,93 / REAR 1,65 → giữa)

# (tên, điểm 3D, pixel trên phoi-canh.png, cách lấy)
DIEM = [
    ('đùm bánh 1 gần', (TRUC[0], YM, R), (596, 433), 'tâm cụm đỏ tự dò'),
    ('đùm bánh 2 gần', (TRUC[1], YM, R), (983, 379), 'tâm cụm đỏ tự dò'),
    ('đùm bánh 3 gần', (TRUC[2], YM, R), (1066, 368), 'tâm cụm đỏ tự dò'),
    ('chạm đất bánh 1 gần', (TRUC[0], YB, 0), (500, 566), 'mắt'),
    ('chạm đất bánh 2 gần', (TRUC[1], YB, 0), (900, 487), 'mắt'),
    ('đỉnh lốp bánh 1 gần', (TRUC[0], YB, 2 * R), (470, 255), 'mắt'),
    ('đỉnh lốp bánh 2 gần', (TRUC[1], YB, 2 * R), (900, 263), 'mắt'),
    ('chạm đất bánh 1 xa', (TRUC[0], -YB, 0), (70, 467), 'mắt'),
    ('biển SCORPION mũi', (DAI / 2, 0, 1.95), (140, 232), 'mắt'),
]


def nhin(C, T, cuon):
    f = np.array(T) - np.array(C); f /= np.linalg.norm(f)
    r = np.cross(f, [0, 0, 1]); r /= np.linalg.norm(r)
    u = np.cross(r, f)
    c, s = math.cos(cuon), math.sin(cuon)
    r, u = c * r + s * u, -s * r + c * u
    return np.stack([r, u, f])        # hàng: phải, lên, tới


def chieu(p, P):
    C, T, cuon, tc = P[:3], (P[3], P[4], 1.0), P[5], P[6]
    M = nhin(C, T, cuon); q = (np.atleast_2d(p) - C) @ M.T
    return np.stack([CX + tc * q[:, 0] / q[:, 2], CY - tc * q[:, 1] / q[:, 2]], 1)


P3 = np.array([d[1] for d in DIEM], float); P2 = np.array([d[2] for d in DIEM], float)
# nhiều điểm xuất phát (hướng nhìn × khoảng cách × tiêu cự) — ảnh phối cảnh gần, mặc một điểm đầu dễ trượt về nghiệm trực giao
tot = None
for goc_ngang in range(20, 90, 10):
    for xa in (8, 12, 18, 26):
        for cao in (0.5, 2.0, 4.0):
            for tc in (600, 1000, 1600):
                a = math.radians(goc_ngang)
                p0 = np.array([xa * math.cos(a), xa * math.sin(a), cao, 0, 0, 0, tc])
                try:
                    k = least_squares(lambda P: (chieu(P3, P) - P2).ravel(), p0, x_scale=[5, 5, 2, 2, 2, .1, 500],
                                      bounds=([-60, -60, -5, -10, -10, -.5, 200], [60, 60, 30, 10, 10, .5, 6000]))
                except Exception: continue
                if np.all(((P3 - k.x[:3]) @ nhin(k.x[:3], (k.x[3], k.x[4], 1), k.x[5])[2]) > 0.5) and (tot is None or k.cost < tot.cost):
                    tot = k
P = tot.x
du = chieu(P3, P) - P2; sai = np.hypot(du[:, 0], du[:, 1])
C = P[:3]; fov = 2 * math.degrees(math.atan(W / 2 / P[6]))
print(f'camera tại {np.round(C, 2)} m · nhìn tới ({P[3]:.2f}, {P[4]:.2f}, 1) · cuộn {math.degrees(P[5]):.1f}° · tiêu cự {P[6]:.0f} px (FOV ngang {fov:.1f}°)')
for (t, *_), e in zip(DIEM, sai): print(f'  {t:24s} lệch {e:5.1f} px')
print(f'  trung bình {sai.mean():.1f} px · lớn nhất {sai.max():.1f} px')

# ── kiểm nhất quán phối cảnh, không cần camera: ba đùm gần thẳng hàng trong 3D ──
# Khoảng trục 3D (2,13 · 2,03) + vị trí ảnh của 3 đùm → điểm tụ + tỉ lệ sâu (tỉ số kép). Tỉ lệ sâu đó phải khớp tỉ lệ cỡ bánh trên ảnh.
h = P2[:3]; t = np.r_[0, np.linalg.norm(h[1] - h[0]), np.linalg.norm(h[2] - h[0])]; s3 = np.r_[0, TRUC[0] - TRUC[1], TRUC[0] - TRUC[2]]
b_ = (s3[2] / s3[1] * t[1] - t[2]) / (s3[2] * (t[2] - t[1]))   # t = a·s / (1 + b·s)
a_ = t[1] * (1 + b_ * s3[1]) / s3[1]
sau = 1 + b_ * s3                      # độ sâu tương đối của đùm 1/2/3 theo khoảng trục
CO_BANH = {'bánh 1 gần': 316, 'bánh 2 gần': 225, 'bánh 3 gần': 205}   # chiều cao lốp trên ảnh (px, đo lưới luoi-pc)
ti_co = np.array([316 / v for v in CO_BANH.values()])                 # độ sâu tương đối suy từ cỡ bánh
print(f'kiểm phối cảnh: độ sâu theo khoảng trục {np.round(sau, 2)} · theo cỡ bánh {np.round(ti_co, 2)} · điểm tụ cách đùm 1 {a_ / b_:.0f} px')

# dự đoán: nếu độ sâu đúng theo cỡ bánh 2 (camera lỗ kim thật), đùm 3 phải nằm ở đâu
b2 = (ti_co[1] - 1) / s3[1]; a2 = t[1] * ti_co[1] / s3[1]
t3_du = a2 * s3[2] / (1 + b2 * s3[2]); huong = (h[1] - h[0]) / np.linalg.norm(h[1] - h[0])
h3_du = h[0] + huong * t3_du
print(f'nếu theo cỡ bánh: đùm 3 phải ở {np.round(h3_du).astype(int)} (ảnh vẽ ở {h[2].astype(int)}) → vẽ dồn {t3_du - t[2]:.0f} px')

# ── ảnh chứng ──
pad = 160
im = Image.new('RGB', (W + pad, H + 40), 'white'); im.paste(anh, (0, 0)); d = ImageDraw.Draw(im)
try: ft = ImageFont.truetype('/System/Library/Fonts/Supplemental/Arial Bold.ttf', 14)
except OSError: ft = ImageFont.load_default()
d.line([tuple(h[0] - huong * 80), tuple(h[0] + huong * (t3_du + 60))], fill=(0, 120, 255), width=2)
for k, (q, ten) in enumerate(zip(h, ('đùm 1', 'đùm 2', 'đùm 3'))):
    d.ellipse([q[0] - 8, q[1] - 8, q[0] + 8, q[1] + 8], outline=(0, 0, 0), width=4)
    d.ellipse([q[0] - 5, q[1] - 5, q[0] + 5, q[1] + 5], fill=(255, 230, 0))
    d.rectangle([q[0] - 24, q[1] + 12 + 16 * (k % 2), q[0] + 26, q[1] + 29 + 16 * (k % 2)], fill='white', outline='black')
    d.text((q[0] - 20, q[1] + 13 + 16 * (k % 2)), ten, fill=(0, 0, 0), font=ft)
d.ellipse([h3_du[0] - 7, h3_du[1] - 7, h3_du[0] + 7, h3_du[1] + 7], outline=(0, 120, 255), width=3)
d.text((h3_du[0] - 40, h3_du[1] + 10), 'đùm 3 đúng ra', fill=(0, 120, 255), font=ft)
d.text((6, H + 4), f'Khoảng trục TOP 2,13 / 2,03 m bằng nhau, trên ảnh 1→2 = {t[1]:.0f} px, 2→3 = {t[2]-t[1]:.0f} px. Cỡ bánh {list(CO_BANH.values())} px.', fill=(0, 0, 0), font=ft)
d.text((6, H + 21), f'Không camera lỗ kim nào khớp (tốt nhất lệch TB {sai.mean():.0f} px). Theo cỡ bánh, đùm 3 phải ở x≈{h3_du[0]:.0f} — ảnh vẽ dồn {t3_du - t[2]:.0f} px.', fill=(0, 0, 0), font=ft)
im.save(os.path.join(D, 'camera-khop.png'))
json.dump({'anh': 'b1/cat/phoi-canh.png', 'kich_anh': [W, H], 'he_toa_do': 'x tiến, y trái (phía thấy), z lên, gốc tâm mặt đất; m',
           'camera': {'vi_tri_m': np.round(C, 3).tolist(), 'nhin_toi_m': [round(P[3], 3), round(P[4], 3), 1.0],
                      'cuon_do': round(math.degrees(P[5]), 2), 'tieu_cu_px': round(P[6], 1), 'fov_ngang_do': round(fov, 2),
                      'tam_anh_px': [CX, CY]},
           'diem': [{'ten': t, 'p3': list(p3), 'px': list(p2), 'cach_lay': c, 'lech_px': round(float(e), 1)}
                    for (t, p3, p2, c), e in zip(DIEM, sai)],
           'kiem_phoi_canh': {'do_sau_theo_khoang_truc': np.round(sau, 2).tolist(), 'do_sau_theo_co_banh': np.round(ti_co, 2).tolist(),
                              'co_banh_px': CO_BANH, 'diem_tu_cach_dum1_px': round(float(a_ / b_)), 'dum3_dung_ra_px': np.round(h3_du, 1).tolist(), 'dum3_ve_don_px': round(float(t3_du - t[2])),
                              'ket_luan': 'hai cách đo độ sâu lệch nhau → hình phối cảnh vẽ tay không theo một camera lỗ kim; chỉ dùng làm nguồn chi tiết, số đo lấy TOP/REAR + thông số'},
           'lech_tb_px': round(float(sai.mean()), 1), 'lech_max_px': round(float(sai.max()), 1)},
          open(os.path.join(D, 'camera.json'), 'w'), ensure_ascii=False, indent=1)
