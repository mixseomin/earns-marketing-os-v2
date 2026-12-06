# Cổng LẮP GHÉP XR-30 (06/12/2026, anh bỏ hẳn cách chấm chồng bóng lên bản vẽ — chỉ còn luật lắp ghép).
#   chi-tiet: glb con thiết kế nộp (gốc = tâm trục, X = trục quay, mặt ngoài +X) → máy đo lại kích thước từ khối, so phiếu ±2%;
#             gốc phải nằm ở tâm khối (lệch ≤ 1% cỡ) — gốc lệch thì đặt vào điểm gắn sẽ lệch.
#   ca-xe:    lap.json {"dat":[{"glb":…, "gan":"banh-1t"}, …]} → mọi điểm gắn trong khung.json phải có chi tiết, đặt từng chi tiết
#             vào điểm gắn (x_bv = tâm_x + Y_ct; y_bv = tâm_y + dấu·X_ct, dấu −1 bên 't' / +1 bên 'p'; z_bv = tâm_z + Z_ct),
#             hai chi tiết khác điểm gắn không được chồng hộp bao, rồi ghép ra xe.glb (lap/xe-lap.glb).
# Dùng: python3 cong.py chi-tiet <phieu.json> <ct.glb>   |   python3 cong.py ca-xe <lap.json>   → JSON, exit 1 khi trượt.
import json, os, subprocess, sys, numpy as np
D = os.path.dirname(os.path.abspath(__file__)); BL = '/Applications/Blender.app/Contents/MacOS/Blender'
gan = {g['ten']: g for g in json.load(open(f'{D}/khung.json'))['diem_gan']}

def tam_giac(glb):
    ra = glb + '.tg.npy'
    subprocess.run([BL, '-b', '-P', f'{D}/tam_giac.py', '--', glb, ra], check=True, capture_output=True)
    return np.load(ra)

def dat(tg, g):
    t = np.array(g['tam']); dau = -1 if g['ten'].endswith('t') else 1
    return np.stack([t[0] + tg[..., 1], t[1] + dau * tg[..., 0], t[2] + tg[..., 2]], -1)

loi = []
if sys.argv[1] == 'chi-tiet':
    ph, glb = json.load(open(sys.argv[2])), sys.argv[3]; cg = ph['cong']
    v = tam_giac(glb).reshape(-1, 3); lo, hi = v.min(0), v.max(0); co = hi - lo
    dk, rg = 1000 * max(co[1], co[2]), 1000 * co[0]
    if not cg['duong_kinh_mm'][0] <= dk <= cg['duong_kinh_mm'][1]: loi.append(f'đường kính {dk:.0f} ngoài {cg["duong_kinh_mm"]}')
    if not cg['rong_mm'][0] <= rg <= cg['rong_mm'][1]: loi.append(f'rộng {rg:.0f} ngoài {cg["rong_mm"]}')
    lech = np.abs((lo + hi) / 2)
    if (lech[1:] > 0.01 * co[1:]).any(): loi.append(f'gốc lệch tâm trục {np.round(1000 * lech, 0).tolist()} mm')
    kq = {'duong_kinh_mm': round(dk), 'rong_mm': round(rg), 'tam_lech_mm': np.round(1000 * lech).tolist()}
else:
    lp = json.load(open(sys.argv[2])); nho, hop = {}, []
    thieu = sorted(set(gan) - {d['gan'] for d in lp['dat']})
    if thieu: loi.append('điểm gắn chưa có chi tiết: ' + ', '.join(thieu))
    for d in lp['dat']:
        w = dat(nho.setdefault(d['glb'], tam_giac(d['glb'])), gan[d['gan']]).reshape(-1, 3); hop.append((d['gan'], w.min(0), w.max(0)))
    for i in range(len(hop)):
        for j in range(i + 1, len(hop)):
            a, b = hop[i], hop[j]; c = np.minimum(a[2], b[2]) - np.maximum(a[1], b[1])
            if (c > 0.01).all(): loi.append(f'{a[0]} chồng {b[0]} {np.round(c, 3).tolist()} m')
    kq = {'chi_tiet': len(lp['dat']), 'diem_gan': len(gan)}
kq['dat'] = not loi; kq['loi'] = loi
print(json.dumps(kq, ensure_ascii=False)); sys.exit(0 if not loi else 1)
