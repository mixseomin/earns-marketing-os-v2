# Phóng cỡ cả bánh (lốp + mâm) trong sổ chi-tiet.json — anh 07/12/2026: "Bánh trc to hơn"; ảnh mẫu nhìn từ trên bánh ~Ø1,9 m, sổ cũ Ø1,40 m.
# Co ĐỀU 3 trục quanh điểm tựa (tâm trục x=2700, z=700; mặt TRONG lốp y=1080): tâm trục giữ nguyên nên giảm xóc / càng / mô-tơ bánh
# không phải dời; lốp chỉ nở ra ngoài (y) và xuống dưới (mặt đất). lap-blender co bản dựng ĐỀU theo khối sổ, nên phải co cả 3 trục.
# Dùng: python3 phong-banh.py <đường kính lốp ngoài mới, mm>   (in số cũ → mới; chạy lại với số hiện tại là không đổi gì)
import json, sys, re, os, shutil, time
B = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')); F = os.path.join(B, 'chi-tiet.json')
d = json.load(open(F)); M = re.search(r'Lốp ngoài Ø(\d+)', d['_ghi'])
cu = int(M[1]); moi = int(sys.argv[1]); s = moi / cu; P = (2700, 1080, 700)
if abs(s - 1) < 1e-6: sys.exit(f'đã là Ø{cu}, không đổi')
shutil.copy(F, os.path.join(B, f'chi-tiet.truoc-phong-banh-{time.strftime("%m%d-%H%M")}.json'))   # bản sao trước khi ghi
diem = lambda p: [round(P[k] + s * (p[k] - P[k]), 1) for k in range(3)]
def so(v):   # số đo trong kich_thuoc: nhân theo tỉ lệ, chữ có số (vd '24 × Ø13 trên vòng Ø800') thì nhân số đứng sau Ø
    if isinstance(v, (int, float)): return round(v * s)
    return re.sub(r'Ø(\d+)', lambda m: f'Ø{round(int(m[1]) * s)}', v) if isinstance(v, str) else v
for cum in ('lop', 'mam'):
    for c in d[cum]:
        for h in c.get('khoi') or []:
            if 'ong' in h: o = h['ong']; o['a'], o['b'] = diem(o['a']), diem(o['b']); o['r'] = [round(x * s, 1) for x in o['r']]
            if 'hop' in h:
                b = h['hop']; lo, hi = diem([b['x'][0], b['y'][0], b['z'][0]]), diem([b['x'][1], b['y'][1], b['z'][1]])
                b['x'], b['y'], b['z'] = [lo[0], hi[0]], [lo[1], hi[1]], [lo[2], hi[2]]
        kt = c.get('kich_thuoc') or {}
        for k in kt:
            if not k.startswith('số') and k != 'ren': kt[k] = so(kt[k])
        for k in ('khop',):
            if c.get(k): c[k] = re.sub(r'Ø(\d+)', lambda m: f'Ø{round(int(m[1]) * s)}', c[k])
d['_ghi'] = d['_ghi'].replace(f'Lốp ngoài Ø{cu}', f'Lốp ngoài Ø{moi}')
json.dump(d, open(F, 'w'), ensure_ascii=False, indent=1)
print(f'Ø{cu} → Ø{moi} (×{s:.4f}) — điểm tựa {P}; mặt đất lốp z = {round(700 - moi / 2)} mm')
