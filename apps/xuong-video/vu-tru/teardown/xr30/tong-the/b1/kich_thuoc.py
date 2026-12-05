# BƯỚC 1 · KÍCH THƯỚC THÀNH PHẦN đo trên TOP / REAR (px trong b1/cat/*.png), quy ra mét theo tỉ lệ RIÊNG từng trục
# lấy từ b1/do.json (thông số 8,2 × 3,6 × 3,2 m thắng hình vẽ). Ra b1/kich-thuoc.json + b1/kt-top.png + b1/kt-rear.png
# (đường kích thước vẽ chồng) rồi ghi `kich_thuoc` vào cây thành phần qua tien_do.py — một nguồn số cho ảnh, sổ và 3D.
# Số đo ở đây là bản đầu; khớp camera hình phối cảnh (b1-camera) sẽ chốt lại các mục ghi "lệch".
import os, json, subprocess, sys
from PIL import Image, ImageDraw, ImageFont
F = ImageFont.truetype('/System/Library/Fonts/Supplemental/Arial Bold.ttf', 17)
T = os.path.dirname(os.path.abspath(__file__))
D = json.load(open(f'{T}/do.json'))
S = {'top_doc': D['top_px_m_dai'], 'top_ngang': D['top_px_m_rong'], 'rear_ngang': D['rear_px_m_rong'], 'rear_cao': D['rear_px_m_cao']}

# (hình, trục, a, b, vị trí vẽ) — a..b là toạ độ px dọc theo trục; vị trí = toạ độ px trục kia để đặt đường kích thước
DO = {
    'xe_dai':        ('top', 'doc', 5, 429, 335),
    'xe_rong':       ('top', 'ngang', 9, 319, 8),
    'xe_cao':        ('rear', 'cao', 5, 242, 492),
    'than_rong_top': ('top', 'ngang', 78, 250, 175),
    'than_rong_rear': ('rear', 'ngang', 75, 415, 70),
    'than_cao':      ('rear', 'cao', 75, 205, 440),
    'gam_cao':       ('rear', 'cao', 205, 242, 200),
    'banh_dk_top':   ('top', 'doc', 30, 130, 4),
    'banh_dk_rear':  ('rear', 'cao', 118, 243, 2),
    'banh_rong_top': ('top', 'ngang', 22, 82, 26),
    'banh_rong_rear': ('rear', 'ngang', 5, 100, 238),
    'truc_1_2':      ('top', 'doc', 80, 190, 300),
    'truc_2_3':      ('top', 'doc', 190, 295, 300),
    'vet_banh':      ('top', 'ngang', 52, 280, 190),
    'giam_chan':     ('rear', 'cao', 120, 215, 135),
    'be_phong_rong': ('rear', 'ngang', 105, 180, 62),
    # đợt 2 (06/12/2026): phối cảnh không theo camera thật (b1/camera.py) → các phần còn lại cũng đo trên TOP / REAR
    'cabin_dai':     ('top', 'doc', 50, 165, 252),
    'cabin_rong':    ('top', 'ngang', 93, 240, 150),
    'mui_dai':       ('top', 'doc', 5, 50, 100),
    'mui_rong':      ('top', 'ngang', 113, 225, 22),
    'duoi_dai':      ('top', 'doc', 345, 429, 252),
    'duoi_rong':     ('top', 'ngang', 120, 222, 418),
    'den_noc_rong':  ('rear', 'ngang', 213, 302, 10),
    'cua_sau_rong':  ('rear', 'ngang', 190, 310, 150),
    'cua_sau_cao':   ('rear', 'cao', 45, 145, 322),
    'ang_ten_cao':   ('rear', 'cao', 0, 58, 345),   # đầu ăng-ten chạm mép cắt REAR → chỉ là chiều cao TỐI THIỂU
}
m = {}
for k, (h, truc, a, b, _) in DO.items():
    tl = S[f'{h}_ngang'] if truc == 'ngang' else S[f'{h}_doc' if h == 'top' else f'{h}_cao']
    m[k] = round((b - a) / tl, 2)


def ve(h):
    im = Image.open(f'{T}/cat/{h}.png').convert('RGB'); im = im.resize((im.width * 2, im.height * 2)); n = Image.new('RGB', (im.width + 90, im.height + 30), 'white'); n.paste(im, (0, 15)); im = n; d = ImageDraw.Draw(im)
    for k, (hh, truc, a, b, o) in DO.items():
        if hh != h: continue
        a, b, o = a * 2, b * 2, o * 2; c = (220, 30, 30)
        if truc == 'ngang': o += 15
        else: a, b = a + 15, b + 15
        if truc == 'ngang': d.line([(a, o), (b, o)], fill=c, width=2); d.line([(a, o - 6), (a, o + 6)], fill=c, width=2); d.line([(b, o - 6), (b, o + 6)], fill=c, width=2); xy = ((a + b) / 2 - 24, o - 22)
        else: d.line([(o, a), (o, b)], fill=c, width=2); d.line([(o - 6, a), (o + 6, a)], fill=c, width=2); d.line([(o - 6, b), (o + 6, b)], fill=c, width=2); xy = (o + 5, (a + b) / 2 - 6)
        t = f'{m[k]:.2f} m'.replace('.', ','); bb = d.textbbox(xy, t, font=F); d.rectangle([bb[0] - 2, bb[1] - 1, bb[2] + 2, bb[3] + 1], fill=(255, 255, 255)); d.text(xy, t, fill=c, font=F)
    im.save(f'{T}/kt-{h}.png')


ve('top'); ve('rear')
DUNG_SAI = 0.05   # ±5 % — trần mặc định khi máy chấm khối 3D với số đo này


def so(k, ten=None):   # một số đo, đủ để kiểm lại: đo ở hình nào, trục nào, px nào, tỉ lệ nào
    h, truc, a, b, _ = DO[k]
    return {'m': m[k], 'hinh': h, 'truc': truc, 'px': [a, b], 'px_m': S[f'{h}_ngang'] if truc == 'ngang' else S[f'{h}_doc' if h == 'top' else f'{h}_cao'],
            'dung_sai': DUNG_SAI, 'anh': f'b1/kt-{h}.png'}


TS = lambda v: {'m': v, 'hinh': 'thong_so', 'dung_sai': 0.02}
KT = {   # nút cây thành phần → số đo (m). Khoá = tên số đo máy chấm sẽ đo lại trên khối 3D.
    'xe': {'dai': TS(8.2), 'rong': TS(3.6), 'cao': TS(3.2), 'cao_do_rear': so('xe_cao')},
    'than': {'rong_top': so('than_rong_top'), 'rong_rear': so('than_rong_rear'), 'cao_than': so('than_cao'), 'gam': so('gam_cao')},
    'banh': {'vet_banh': so('vet_banh'), 'truc_1_2': so('truc_1_2'), 'truc_2_3': so('truc_2_3')},
    'banh-1': {'duong_kinh_top': so('banh_dk_top'), 'duong_kinh_rear': so('banh_dk_rear'), 'rong_top': so('banh_rong_top'), 'rong_rear': so('banh_rong_rear')},
    'giam-chan': {'dai': so('giam_chan')},
    'be-phong': {'rong_rear': so('be_phong_rong')},
    'cabin': {'dai_top': so('cabin_dai'), 'rong_top': so('cabin_rong')},
    'mui': {'dai_top': so('mui_dai'), 'rong_top': so('mui_rong')},
    'duoi': {'dai_top': so('duoi_dai'), 'rong_top': so('duoi_rong')},
    'duoi-cua': {'rong_rear': so('cua_sau_rong'), 'cao_rear': so('cua_sau_cao')},
    'den-noc': {'rong_rear': so('den_noc_rong')},
    'ang-ten': {'cao_toi_thieu': {**so('ang_ten_cao'), 'ghi_chu': 'đầu bị mép cắt REAR cắt mất; chiều cao thật lớn hơn'}},
}
v = lambda x: f'{x:.2f}'.replace('.', ',')
GHI = {   # nút cây thành phần → chữ kích thước (m)
    'than': f'rộng {v(m["than_rong_top"])}–{v(m["than_rong_rear"])} · cao thân {v(m["than_cao"])} · gầm {v(m["gam_cao"])} m',
    'banh': f'vệt bánh {v(m["vet_banh"])} · trục 1–2 {v(m["truc_1_2"])} · 2–3 {v(m["truc_2_3"])} m',
    'banh-1': f'Ø {v(m["banh_dk_rear"])}–{v(m["banh_dk_top"])} × rộng {v(m["banh_rong_top"])} m',
    'giam-chan': f'dài ~{v(m["giam_chan"])} m',
    'be-phong': f'rộng ~{v(m["be_phong_rong"])} m (REAR; TOP không vẽ bệ)',
    'cabin': f'dài {v(m["cabin_dai"])} × rộng {v(m["cabin_rong"])} m (TOP)',
    'mui': f'dài {v(m["mui_dai"])} × rộng {v(m["mui_rong"])} m (TOP)',
    'duoi': f'dài {v(m["duoi_dai"])} × rộng {v(m["duoi_rong"])} m (TOP)',
    'duoi-cua': f'rộng {v(m["cua_sau_rong"])} × cao {v(m["cua_sau_cao"])} m (REAR)',
    'den-noc': f'rộng {v(m["den_noc_rong"])} m (REAR)',
    'ang-ten': f'cao ≥ {v(m["ang_ten_cao"])} m (REAR cắt mất đầu)',
}
json.dump({'ti_le_px_m': S, 'do_px': DO, 'm': m, 'theo_thanh_phan': KT}, open(f'{T}/kich-thuoc.json', 'w'), ensure_ascii=False, indent=1)
GHI['xe'] = '8,2 × 3,6 × 3,2 m'
for nut, chu in GHI.items():
    subprocess.run([sys.executable, f'{T}/../tien_do.py', 'kich', nut, chu, '--nguon', 'b1/kich_thuoc.py', '--kt', json.dumps(KT[nut], ensure_ascii=False), '--khong-day'], check=True)
print(json.dumps(m, ensure_ascii=False))
