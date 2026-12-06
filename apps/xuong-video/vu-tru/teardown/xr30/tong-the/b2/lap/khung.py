# Bộ xương + điểm gắn (06/12/2026): đọc module.json (máy đo từ bản vẽ) + kho-v1.json (hộp bao từng khối v1) → khung.json.
# Mỗi điểm gắn: tâm (x từ mũi, y phải +, z từ đất, mét) + kích thước đích + chi tiết v1 cắm vào + hệ số co từng trục (v1 → đích).
# Luật: bánh lấy tâm x/y từ TOP, đường kính = cao lốp REAR (TOP dài hơn vì lẫn chắn bùn); bề rộng lốp = bề ngang TOP.
#       Tên lửa: y/z từ REAR, x mượn v1 (TOP không vẽ) → đánh dấu 'x_muon_v1'. Nóc thân = noc_vo_z.
# v1: trục x dương = mũi, gốc giữa xe → đổi x_banve = (x_hi_v1 − x_v1) · (dài bản vẽ / dài v1).
# Dùng: python3 khung.py <module.json> <kho-v1.json> <thư mục xr30-do/vao/bong> <ra thư mục>
import json, sys
from PIL import Image, ImageDraw
M, K, B, RA = sys.argv[1:5]
mod = json.load(open(M)); kho = json.load(open(K)); th = mod['thuoc']; md = mod['module']
L = th['ve_m']['dai']; xh = kho['xe_hi'][0]; sx = L / (xh - kho['xe_lo'][0])
def v1(ten, vt=None):
    r = [k for k in kho['khoi'] if k['chi_tiet'].split('.')[0] == ten and (vt is None or k['vi_tri'] == vt)]
    lo = [min(k['lo'][i] for k in r) for i in range(3)]; hi = [max(k['hi'][i] for k in r) for i in range(3)]
    return {'x': [round((xh - hi[0]) * sx, 3), round((xh - lo[0]) * sx, 3)], 'y': [-hi[1], -lo[1]], 'z': [lo[2], hi[2]]}  # v1 y+ = trái
c = lambda a: (a[0] + a[1]) / 2; d = lambda a: a[1] - a[0]
gan = []
vt = {'1': 'T', '2': 'G', '3': 'S'}
for ten in sorted(k for k in md if k.startswith('banh-')):
    t, r = md[ten]['top'], md[ten]['rear']; dk = d(r['z']); rong = d(t['y'])
    p = vt[ten[5]] + ('P' if ten[-1] == 'p' else '')
    l = v1('lop', p); dv1, rv1 = d(l['z']), d(l['y'])
    gan.append({'ten': ten, 'loai': 'cum-banh', 'tam': [round(c(t['x']), 3), round(c(t['y']), 3), round(dk / 2, 3)],
                'dich': {'duong_kinh': round(dk, 3), 'rong': round(rong, 3), 'dai_top': round(d(t['x']), 3)},
                'v1': {'khoi': f'lop.*@{p}', 'tam': [round(c(l['x']), 3), round(c(l['y']), 3), round(c(l['z']), 3)], 'duong_kinh': dv1, 'rong': round(rv1, 3)},
                'co': {'duong_kinh': round(dk / dv1, 2), 'rong': round(rong / rv1, 2)}})
tl = md['ten-lua']['rear']; o = v1('ong-phong')
gan.append({'ten': 'ten-lua', 'loai': 'be-ten-lua', 'tam': [round(c(o['x']), 3), round(c(tl['y']), 3), round(c(tl['z']), 3)],
            'dich': {'rong': round(d(tl['y']), 3), 'cao': round(d(tl['z']), 3)}, 'x_muon_v1': True,
            'v1': {'khoi': 'ong-phong.*', 'rong': round(d(o['y']), 3), 'cao': round(d(o['z']), 3)},
            'co': {'rong': round(d(tl['y']) / d(o['y']), 2), 'cao': round(d(tl['z']) / d(o['z']), 2)}})
at = md['ang-ten']['rear']
gan.append({'ten': 'ang-ten', 'loai': 'ang-ten', 'tam': [None, round(c(at['y']), 3), round(at['z'][0], 3)], 'dich': {'cao': round(d(at['z']), 3)}, 'x_thieu': True})
than = md['than']; kv = v1('khung-xuong')
khung = {'xe': {'dai': L, 'rong': th['ve_m']['rong'], 'cao': th['ve_m']['cao'], 'noc_vo_z': mod['noc_vo_z'],
                'than_rong_rear': than['rear']['y']},
         'v1_xe': {'dai': round(xh - kho['xe_lo'][0], 3), 'rong': round(kho['xe_hi'][1] - kho['xe_lo'][1], 3), 'cao': kho['xe_hi'][2]},
         'khung_xuong': {'v1': kv, 'dich_rong': round(min(g['tam'][1] + g['dich']['rong'] / 2 for g in gan if g['ten'].endswith('p') and 'banh' in g['ten']) -
                                                       max(g['tam'][1] - g['dich']['rong'] / 2 for g in gan if g['ten'].endswith('t') and 'banh' in g['ten']), 3)},
         'diem_gan': gan}
json.dump(khung, open(f'{RA}/khung.json', 'w'), ensure_ascii=False, indent=1)
# ảnh: xanh = điểm gắn đích (bản vẽ), đỏ = vị trí chi tiết v1 nếu chỉ co theo chiều dài
im = []
for v in ('top', 'rear'):
    x0, y0, x1, y1 = th[f'{v}_px']; pm = th[f'{v}_px_m']; cx = (x1 - x0) / 2
    a = Image.open(f'{B}/{v}.png').convert('RGB').crop((x0, y0, x1, y1)); a = a.resize((a.width * 2, a.height * 2)); dr = ImageDraw.Draw(a)
    def hop(yy, aa, mau):  # yy = [y0,y1] mét, aa = [x0,x1] (top) hoặc [z0,z1] (rear)
        c0, c1 = 2 * (cx + yy[0] * pm), 2 * (cx + yy[1] * pm)
        r0, r1 = (2 * aa[0] * pm, 2 * aa[1] * pm) if v == 'top' else (2 * (y1 - y0 - aa[1] * pm), 2 * (y1 - y0 - aa[0] * pm))
        dr.rectangle([c0, r0, c1, r1], outline=mau, width=3)
    for g in gan:
        if g['loai'] == 'cum-banh':
            t = g['tam']; dd = g['dich']; w = g['v1']
            yy = [t[1] - dd['rong'] / 2, t[1] + dd['rong'] / 2]
            hop(yy, [t[0] - dd['duong_kinh'] / 2, t[0] + dd['duong_kinh'] / 2] if v == 'top' else [0, dd['duong_kinh']], (0, 200, 0))
            yv = [w['tam'][1] - w['rong'] / 2, w['tam'][1] + w['rong'] / 2]
            hop(yv, [w['tam'][0] - w['duong_kinh'] / 2, w['tam'][0] + w['duong_kinh'] / 2] if v == 'top' else [0, w['duong_kinh']], (230, 0, 0))
        elif g['loai'] == 'be-ten-lua' and v == 'rear':
            hop([g['tam'][1] - g['dich']['rong'] / 2, g['tam'][1] + g['dich']['rong'] / 2], [g['tam'][2] - g['dich']['cao'] / 2, g['tam'][2] + g['dich']['cao'] / 2], (0, 200, 0))
            o = v1('ong-phong'); hop(o['y'], o['z'], (230, 0, 0))
    if v == 'rear':
        z = mod['noc_vo_z']; dr.line([0, 2 * (y1 - y0 - z * pm), a.width, 2 * (y1 - y0 - z * pm)], fill=(0, 160, 255), width=2)
    im.append(a)
o = Image.new('RGB', (im[0].width + im[1].width + 20, max(i.height for i in im)), 'white'); o.paste(im[0], (0, 0)); o.paste(im[1], (im[0].width + 20, 0))
ImageDraw.Draw(o).text((10, o.height - 20), 'xanh = diem gan do tu ban ve   do = chi tiet v1 (chi co theo chieu dai)   lam = noc vo', fill=(0, 0, 0))
o.save(f'{RA}/khung.jpg', quality=90)
for g in gan: print(g['ten'], g['tam'], g.get('co'))
print('xe v1', khung['v1_xe'], '| ban ve', khung['xe'])
