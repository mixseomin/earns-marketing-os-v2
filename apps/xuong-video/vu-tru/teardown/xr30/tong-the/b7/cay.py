# BƯỚC 7 · CÂY THÀNH PHẦN: dựng lại nhánh thanh_phan của sổ tiến độ (tien-do/tien-do.json) từ dữ liệu dựng THẬT B2–B6,
#   thay cây nháp mở sổ (mọi lá "chờ 0%"). Mỗi lá: kích thước · tâm · góc xoay · gắn vào đâu (mặt + điểm) · số lượng · số tấm/bu lông
#   + một ảnh ghép "TỜ GỐC | DỰNG" cắt đúng hộp bao của nó (chiếu bằng máy ảnh phối cảnh b2/camera-pc.json lên b1/cat/phoi-canh.png
#   và ảnh dựng b6/xem-phoi-canh-rig.png). Tờ phối cảnh nhìn từ bên TRÁI (y−): chi tiết bên phải lấy hộp đối xứng bên trái, ghi "đối xứng".
# Nguồn: b2/khoi.json · b3/vi-tri-tam.json · b4/{banh,giam-chan,den,ang-ten,cap,be-phong}.json · b5/{decal,bu-long}.json · b6/rig.json
# Chạy (iMac, sau b6/khop_rig.py — mắt xích CUỐI của chuỗi dựng): python3 b7/cay.py [--khong-day]
import os, sys, json, subprocess
import numpy as np
from PIL import Image, ImageDraw, ImageFont
PHONG = ImageFont.truetype('/System/Library/Fonts/Supplemental/Arial.ttf', 14)   # phông mặc định PIL không có dấu tiếng Việt

T = os.path.dirname(os.path.abspath(__file__)); G = os.path.dirname(T)
J = lambda p: json.load(open(os.path.join(G, p)))
TD = os.path.join(G, 'tien-do'); ANH = os.path.join(TD, 'anh', 'cay'); os.makedirs(ANH, exist_ok=True)

# ---------- máy ảnh phối cảnh ----------
CAM = J('b2/camera-pc.json')['cam']; TO = Image.open(os.path.join(G, 'b1/cat/phoi-canh.png')).convert('RGB'); W, H = TO.size
DUNG = Image.open(os.path.join(G, 'b6/xem-phoi-canh-rig.png')).convert('RGB').resize(TO.size, Image.LANCZOS)


def chieu(Q):
    C = np.array(CAM[:3]); Tg = np.array(CAM[3:6]); cu, f = CAM[6], CAM[7]
    fw = Tg - C; fw /= np.linalg.norm(fw); r = np.cross(fw, [0, 0, 1]); r /= np.linalg.norm(r); u = np.cross(r, fw)
    a, b = np.cos(cu), np.sin(cu); r2, u2 = a * r + b * u, -b * r + a * u
    d = np.atleast_2d(Q) - C; z = d @ fw
    return np.stack([W / 2 + f * (d @ r2) / z, H / 2 - f * (d @ u2) / z], 1)


def anh_cat(id, hop, ten):
    """hop = [[x0,y0,z0],[x1,y1,z1]] → ảnh ghép tờ | dựng; bên phải (y>0) lật sang trái"""
    (x0, y0, z0), (x1, y1, z1) = hop; doi = y0 > 0.05
    if doi: y0, y1 = -y1, -y0
    P = chieu(np.array([[x, y, z] for x in (x0, x1) for y in (y0, y1) for z in (z0, z1)]))
    (a, b), (c, d) = P.min(0), P.max(0); cx, cy = (a + c) / 2, (b + d) / 2
    w = max(c - a, 60) * 1.35; h = max(d - b, 60) * 1.35
    k = [int(max(0, cx - w / 2)), int(max(0, cy - h / 2)), int(min(W, cx + w / 2)), int(min(H, cy + h / 2))]
    if k[2] - k[0] < 20 or k[3] - k[1] < 20: return None
    A, B = TO.crop(k), DUNG.crop(k); s = 260 / A.height
    A = A.resize((max(1, int(A.width * s)), 260), Image.LANCZOS); B = B.resize(A.size, Image.LANCZOS)
    o = Image.new('RGB', (A.width * 2 + 8, 260 + 22), (40, 42, 46)); o.paste(A, (0, 22)); o.paste(B, (A.width + 8, 22))
    dr = ImageDraw.Draw(o); dr.text((5, 3), 'TỜ GỐC', fill=(255, 255, 255), font=PHONG); dr.text((A.width + 13, 3), 'DỰNG' + (' · đối xứng bên trái' if doi else ''), fill=(255, 255, 255), font=PHONG)
    o.save(os.path.join(ANH, id + '.jpg'), quality=85)
    return [{'ten': ten + (' (đối xứng)' if doi else ''), 'url': f'anh/cay/{id}.jpg'}]


# ---------- chữ ----------
def so(v, n=2): return f'{v:.{n}f}'.rstrip('0').rstrip('.').replace('.', ',') if isinstance(v, (int, float)) else str(v)
def bo(v): return '(' + '; '.join(so(x) for x in v) + ')'
def kt(v): return ' × '.join(so(x) for x in v) + ' m'
def hop_tk(tam, k): return [[t - a / 2 for t, a in zip(tam, k)], [t + a / 2 for t, a in zip(tam, k)]]
def gan_chu(g): return f"gắn vào {g['vao']} · {g['mat']} · điểm {bo(g['diem'])} m" if g else ''
HE = 'm · gốc mặt đất dưới mũi xe, giữa ngang · x mũi→đuôi · y + bên phải · z lên'


def la(id, ten, tam, k, xoay, gan, nguon, hop=None, so_luong=None, diem=None, them='', trang_thai='xong', ket_qua='', anh=True):
    hop = hop or hop_tk(tam, k)
    n = {'id': id, 'ten': ten, 'trang_thai': trang_thai, 'kich_thuoc': kt(k),
         'mo_ta': f'Tâm {bo(tam)} m · xoay {bo(xoay)}°' + (f' · {them}' if them else ''),
         'khop_voi': gan_chu(gan), 'nguon': nguon,
         'vi_tri': {'he': HE, 'tam': tam, 'kt': k, 'xoay_do': xoay, 'gan': gan, 'hop': hop}}
    if so_luong: n['so_luong'] = so_luong
    if diem: n['diem'] = diem
    if ket_qua: n['ket_qua'] = ket_qua
    if anh:
        a = anh_cat(id, hop, ten)
        if a: n['anh'] = a
    return n


def nhom(id, ten, con, **k): return {'id': id, 'ten': ten, **k, 'con': con}


# ---------- dữ liệu ----------
K = J('b2/khoi.json'); TAM = J('b3/vi-tri-tam.json')['tam']; BL = J('b5/bu-long.json'); RIG = J('b6/rig.json')
BANH = {b['ten']: b for b in J('b4/banh.json')['ban']}; GC = J('b4/giam-chan.json')
DEN = J('b4/den.json'); AT = J('b4/ang-ten.json'); CAP = J('b4/cap.json'); BP = J('b4/be-phong.json'); DC = J('b5/decal.json')
BLN = {n['gan']['vao']: n for n in BL['nhom']}
so_tam = {}
for t in TAM: so_tam[t['gan_vao']] = so_tam.get(t['gan_vao'], 0) + 1
TEN_KHOI = {'than-loi': 'Lõi thân', 'than-day': 'Đáy thân', 'than-hong-t': 'Hông trái trước', 'than-hong-t-sau': 'Hông trái sau',
            'than-hoc-gc-t': 'Hốc giảm chấn trái', 'than-hong-t-loe': 'Loe hông trái', 'than-hong-p': 'Hông phải trước',
            'than-hong-p-sau': 'Hông phải sau', 'than-hoc-gc-p': 'Hốc giảm chấn phải', 'than-hong-p-loe': 'Loe hông phải',
            'than-noc': 'Nóc', 'cabin': 'Cabin', 'mui': 'Mũi', 'duoi': 'Đuôi', 'duoi-cua': 'Cửa đuôi',
            'den-noc': 'Giá đèn nóc', 'den-noc-gia': 'Gờ giá đèn nóc'}

# Thân giáp: khối B2 còn giữ ở bản cuối (bệ phóng / ăng-ten / bánh / treo đã thay ở B4)
than = []
for k in K['khoi']:
    if k['ten'] not in TEN_KHOI: continue
    b = BLN.get(k['ten'], {}); nt = so_tam.get(k['ten'], 0)
    than.append(la('k-' + k['ten'], TEN_KHOI[k['ten']], k['tam'], k['kt'], k['xoay_do'], k['gan'],
                   'B2 b2/khoi.json · tấm B3 b3/vi-tri-tam.json · bu lông B5 b5/bu-long.json', hop=k['hop'],
                   diem={'tấm giáp': nt, 'bu lông': b.get('so_bu_long', 0), 'đường ghép (m)': b.get('duong_ghep_m', 0)},
                   them=f"dạng {k['dang']}" + (f" · {k['ghi']}" if k.get('ghi') else '')))
THAN = nhom('than', 'Thân giáp', than)

# Treo & bánh: mỗi bánh một nhóm
treo = []
for v in ('1t', '2t', '3t', '1p', '2p', '3p'):
    r = RIG['treo'][v]; tm = r['tam']; b = BANH['banh-' + v]
    kb = next(k for k in K['khoi'] if k['ten'] == 'banh-' + v)
    td = next(x for x in GC['tay_don'] if x['ten'] == 'tay-don-' + v)
    tt_len = 'loi' if tm['len_do'] < 4 else 'xong'
    con = [la('banh-' + v, 'Bánh ' + v, b['tam'], kb['kt'], b['xoay_do'], b['gan'], 'B4 b4/banh.json (cỡ từ B2)', hop=kb['hop']),
           la('tay-don-' + v, 'Tay đòn ' + v, td['tam'], [abs(td['gan_ngoai']['diem'][1] - td['gan']['diem'][1]) + 0.1, 0.25, 0.2],
              td['xoay_do'], td['gan'], 'B4 b4/giam-chan.json · khớp B6 b6/rig.json', trang_thai=tt_len,
              them=f"đầu ngoài {gan_chu(td['gan_ngoai'])}",
              diem={'lên (°)': tm['len_do'], 'xuống (°)': tm['xuong_do'], 'bánh lên (m)': tm['banh_len_m'], 'bánh xuống (m)': tm['banh_xuong_m']},
              ket_qua=(f"Khớp {r['khop']} quanh trục {bo(r['truc'])} tại {bo(r['diem'])} · lên {so(tm['len_do'])}° chặn bởi {tm['chan_boi']['len']}"
                       + (' — HÀNH TRÌNH LÊN QUÁ NGẮN, cần nới' if tt_len == 'loi' else '') + f" · xuống {so(tm['xuong_do'])}° chặn bởi {tm['chan_boi']['xuong']}"))]
    for c in [x for x in GC['coilover'] if x['ten'].startswith('giam-chan-' + v + '-')]:
        con.append(la(c['ten'], 'Giảm chấn ' + c['ten'][-4:], c['tam'], [0.14, 0.14, c['dai_m']], c['xoay_do'], c['gan'],
                      'B4 b4/giam-chan.json', them=f"dài nghỉ {so(c['dai_m'], 3)} m · chân {gan_chu(c['gan_duoi'])}"))
    treo.append(nhom('treo-' + v, 'Cụm treo ' + v, con, so_luong=1))
TREO = nhom('treo', 'Treo & bánh', treo, so_luong=6)

# Bệ phóng
bp = []
xn = RIG['xoay_ngang_chung']
for x in BP['be_phong']:
    s = x['ten'][-1]; ng = RIG['be_phong'][s]['ngoc']['tam']; tr = x['truc']
    bp.append(la(x['ten'], 'Bệ phóng ' + ('trái' if s == 't' else 'phải'), x['tam'], x['kt'], x['xoay_do'], x['gan'], 'B4 b4/be-phong.json · khớp B6 b6/rig.json',
                 so_luong=1, diem={'ống phóng': x['so_ong'], 'xoay trái (°)': xn['trai_do'], 'xoay phải (°)': xn['phai_do'], 'ngóc lên (°)': ng['len_do'], 'chúc xuống (°)': ng['xuong_do']},
                 them=f"xoay ngang quanh {bo(tr['xoay_ngang']['huong'])} tại {bo(tr['xoay_ngang']['diem'])} · ngóc quanh {bo(tr['ngoc']['huong'])} tại {bo(tr['ngoc']['diem'])}",
                 ket_qua=f"{x['phan']['ong']}"))
BEP = nhom('be-phong', 'Bệ phóng tên lửa', bp, so_luong=2)

TEN_DEN = {'den-mui': 'Đèn mũi', 'den-goc-mui': 'Đèn góc mũi', 'den-hau': 'Đèn hậu', 'den-hau-nho': 'Đèn hậu nhỏ',
           'den-noc-hang': 'Hàng đèn nóc', 'den-noc-gia-bang': 'Đèn gờ nóc', 'den-noc-do': 'Đèn đỏ nóc', 'den-hau-noc': 'Đèn hậu nóc'}
def ten_ben(t, bang):
    for s, chu in (('-t', ' trái'), ('-p', ' phải')):
        if t.endswith(s) and t[:-2] in bang: return bang[t[:-2]] + chu
    return bang.get(t, t)
DENN = nhom('den', 'Đèn', [la(d['ten'], ten_ben(d['ten'], TEN_DEN), d['tam'], d['kt'], d['xoay_do'], d['gan'], 'B4 b4/den.json',
                             so_luong=d['so_bong'], diem={'bóng': d['so_bong']}) for d in DEN['den']])
ATN = nhom('ang-ten', 'Ăng-ten', [la(a['ten'], 'Ăng-ten ' + a['ten'][8:].replace('truoc', 'trước').replace('-t', ' trái').replace('-p', ' phải').replace('giua', 'giữa'),
                                    a['tam'], a['kt'], a['xoay_do'], a['gan'], 'B4 b4/ang-ten.json', so_luong=a['so_can'],
                                    them='đỉnh ' + ', '.join(bo(p) for p in a['dinh'])) for a in AT['ang_ten']])
TEN_CAP = {'cap-hong': 'Cáp hông', 'hop-noi': 'Hộp nối cáp', 'bo-sau': 'Bó cáp sau', 'hop-sau': 'Hộp cáp sau'}
CAPN = nhom('cap', 'Cáp & hộp nối', [la(c['ten'], ten_ben(c['ten'], {**TEN_CAP, **{'cap-' + k: v for k, v in TEN_CAP.items()}}), c['tam'], c['kt'], c['xoay_do'], c['gan'], 'B4 b4/cap.json',
                                       so_luong=c.get('so_day'), diem={'dài (m)': c['dai_m'], 'bán kính (m)': c['r_m']}) for c in CAP['cap']])
dc = [la(d['ten'], f"Decal “{d['noi_dung']}” · {d['ten'][6:]}", d['tam'], d['kt'] + [0.002], d['xoay_do'], d['gan'], 'B5 b5/decal.json',
         them=f"chữ {d.get('font', '')} màu {d.get('mau', '')} · pháp tuyến {bo(d['phap_tuyen'])}") for d in DC['decal']]
dc.append({'id': 'decal-soc-noc', 'ten': 'Sọc đỏ nóc', 'trang_thai': 'loi', 'nguon': 'B5 b5/decal.json (chua_dat)',
           'ket_qua': 'CHƯA ĐẶT: ' + DC['chua_dat']})
DCN = nhom('decal', 'Decal & chữ', dc)
BLT = {'id': 'bu-long', 'ten': 'Bu lông & đường ghép', 'trang_thai': 'xong', 'nguon': 'B5 b5/bu-long.json', 'so_luong': BL['so_bu_long'],
       'kich_thuoc': f"lục giác Ø{so(BL['bu_long']['r_m'] * 2000, 0)} mm cao {so(BL['bu_long']['cao_m'] * 1000, 0)} mm · bước {so(BL['bu_long']['buoc_m'])} m",
       'mo_ta': f"rải trên {len(TAM)} tấm giáp B3, lùi mép {so(BL['bu_long']['lui_mep_m'] * 1000, 0)} mm, tránh decal; số theo từng khối ở mục Thân giáp",
       'diem': {'bu lông': BL['so_bu_long'], 'đường ghép (m)': BL['duong_ghep_m'], 'tấm giáp': len(TAM)}}

xe = {'id': 'xe', 'ten': 'Xe XR-30 Scorpion', 'kich_thuoc': kt(K['kt_xe']), 'nguon': 'dựng Blender từ tờ gốc · b2–b6',
      'mo_ta': f"hộp bao {bo(K['hop_xe'][0])} → {bo(K['hop_xe'][1])} m · {HE}",
      'anh': [{'ten': 'Tờ concept gốc', 'url': 'anh/goc.jpg'}],
      'con': [THAN, TREO, BEP, DENN, ATN, CAPN, DCN, BLT]}
a = anh_cat('xe', K['hop_xe'], 'Toàn xe')
if a: xe['anh'] += a


# ---------- ghi sổ ----------
def dem(n):
    if n.get('con'): return [x for c in n['con'] for x in dem(c)]
    return [n]
ds = dem(xe)
sys.path.insert(0, G); import tien_do as TDM   # noqa: E402
d = TDM.doc(); d['thanh_phan'] = xe
loi = [n['ten'] for n in ds if n['trang_thai'] == 'loi']
b7 = TDM.tim(d, 'b7-cay')
b7.update(trang_thai='xong', ket_qua=f"{len(ds)} lá từ dữ liệu B2–B6 · mỗi lá kích thước/tâm/xoay/gắn + ảnh tờ|dựng · lỗi: {', '.join(loi) or 'không'}")
TDM.nk(d, f'Dựng lại cây thành phần từ dữ liệu thật: {len(ds)} lá, {sum(1 for n in ds if n.get("anh"))} ảnh cắt, {len(loi)} lá lỗi ({", ".join(loi)}).', 'b7-cay')
TDM.ghi_tep(d)
print(f'cây: {len(ds)} lá · ảnh {sum(1 for n in ds if n.get("anh"))} · lỗi {loi}')
if '--khong-day' not in sys.argv: TDM.day()
