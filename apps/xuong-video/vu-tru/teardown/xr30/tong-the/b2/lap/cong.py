# Hai cổng máy cho lắp ghép XR-30 (06/12/2026). Không ai tự khai số — máy đo khối đã dựng rồi chiếu lên chính mặt nạ bản vẽ.
#   chi-tiet: glb của con thiết kế (gốc = tâm trục, X = trục quay, mặt ngoài +X) → kích thước đo lại (mm) so cổng phiếu ±2%;
#             đặt vào điểm gắn đầu tiên của phiếu, chiếu TOP + REAR, IoU với mặt nạ module của đúng điểm đó (≥ ngưỡng phiếu).
#   ca-xe:    lap.json {"dat":[{"glb":…, "gan":"banh-1t"}, …]} → đặt từng chi tiết vào điểm gắn, chiếu cả xe, IoU với mặt nạ cả xe.
# Hệ đổi (chi tiết → bản vẽ): x_bv = tâm_x + Y_ct; y_bv = tâm_y + dấu·X_ct (dấu −1 bên trái 't', +1 bên phải 'p'); z_bv = tâm_z + Z_ct.
# Chiếu: TOP cột = giữa + y·px/m, hàng = x·px/m; REAR cột = giữa + y·px/m, hàng = đáy − z·px/m (khung cắt của thuoc-top-rear.json).
# Ra: JSON kết quả + ảnh chồng (đen = trùng, lam = thiếu so bản vẽ, đỏ = thừa). exit 1 khi trượt.
# Dùng: python3 cong.py chi-tiet <phieu.json> <ct.glb> <ra tiền tố>   |   python3 cong.py ca-xe <lap.json> <ra tiền tố>
import json, os, subprocess, sys, numpy as np
from PIL import Image, ImageDraw
D = os.path.dirname(os.path.abspath(__file__)); BONG = '/Users/htuan/may-ky-su/xr30-do'
BL = '/Applications/Blender.app/Contents/MacOS/Blender'
th = json.load(open(f'{BONG}/vao/bong/thuoc-top-rear.json'))
gan = {g['ten']: g for g in json.load(open(f'{D}/khung.json'))['diem_gan']}

def tam_giac(glb):
    ra = glb + '.tg.npy'
    subprocess.run([BL, '-b', '-P', f'{D}/tam_giac.py', '--', glb, ra], check=True, capture_output=True)
    return np.load(ra)

def dat(tg, g):
    t = np.array(g['tam']); dau = -1 if g['ten'].endswith('t') else 1
    return np.stack([t[0] + tg[..., 1], t[1] + dau * tg[..., 0], t[2] + tg[..., 2]], -1)

def chieu(tgs, v, co):
    pm = th[f'{v}_px_m']; W, H = co; im = Image.new('L', co, 0); d = ImageDraw.Draw(im)
    for tg in tgs:
        c = W / 2 + tg[..., 1] * pm
        r = tg[..., 0] * pm if v == 'top' else H - tg[..., 2] * pm
        for cc, rr in zip(c, r): d.polygon(list(zip(cc, rr)), fill=255)
    return np.asarray(im) > 0

def so(tgs, nap_mn, ra):
    kq, anh = {}, []
    for v in ('top', 'rear'):
        mn = nap_mn(v); p = chieu(tgs, v, (mn.shape[1], mn.shape[0]))
        kq[v] = round(100 * (p & mn).sum() / max((p | mn).sum(), 1), 1)
        o = np.full(mn.shape + (3,), 255, np.uint8); o[mn & p] = (30, 30, 30); o[mn & ~p] = (170, 190, 230); o[p & ~mn] = (220, 40, 40)
        anh.append(Image.fromarray(o))
    c = Image.new('RGB', (anh[0].width + anh[1].width + 10, max(a.height for a in anh)), 'white')
    c.paste(anh[0], (0, 0)); c.paste(anh[1], (anh[0].width + 10, 0)); c.save(ra + '.jpg', quality=90)
    return kq

mn_file = lambda f: np.asarray(Image.open(f).convert('L')) < 128
if sys.argv[1] == 'chi-tiet':
    ph, glb, ra = json.load(open(sys.argv[2])), sys.argv[3], sys.argv[4]; cg = ph['cong']
    tg = tam_giac(glb); lo, hi = tg.reshape(-1, 3).min(0), tg.reshape(-1, 3).max(0)
    dk = 1000 * max(hi[1] - lo[1], hi[2] - lo[2]); rg = 1000 * (hi[0] - lo[0])
    g = gan[ph['dung_cho'][0]]
    kq = so([dat(tg, g)], lambda v: mn_file(f'{D}/../vong/module/mat-na/{g["ten"]}-{v}.png'), ra)
    kq.update(duong_kinh_mm=round(dk), rong_mm=round(rg), diem_gan=g['ten'], tam_giac=len(tg))
    loi = []
    if not cg['duong_kinh_mm'][0] <= dk <= cg['duong_kinh_mm'][1]: loi.append(f'đường kính {dk:.0f} ngoài {cg["duong_kinh_mm"]}')
    if not cg['rong_mm'][0] <= rg <= cg['rong_mm'][1]: loi.append(f'rộng {rg:.0f} ngoài {cg["rong_mm"]}')
    for v in ('top', 'rear'):
        if kq[v] < cg['bong_trung_mat_na_toi_thieu_pct']: loi.append(f'bóng {v} {kq[v]}% < {cg["bong_trung_mat_na_toi_thieu_pct"]}%')
else:
    lp, ra = json.load(open(sys.argv[2])), sys.argv[3]; nho = {}
    tgs = [dat(nho.setdefault(d['glb'], tam_giac(d['glb'])), gan[d['gan']]) for d in lp['dat']]
    kq = so(tgs, lambda v: mn_file(f'{BONG}/ra/bong/mask-ve-{v}.png'), ra); loi = [f'{v} {kq[v]}% < 95%' for v in ('top', 'rear') if kq[v] < 95]
kq['dat'] = not loi; kq['loi'] = loi; kq['anh'] = ra + '.jpg'
json.dump(kq, open(ra + '.json', 'w'), ensure_ascii=False, indent=1); print(json.dumps(kq, ensure_ascii=False)); sys.exit(0 if not loi else 1)
