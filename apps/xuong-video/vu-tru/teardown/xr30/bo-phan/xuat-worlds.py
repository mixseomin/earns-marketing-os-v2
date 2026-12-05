#!/usr/bin/env python3
# Xuất CÂY THIẾT KẾ XR-30 sang Thư viện worlds.on.tc (repo /Users/htuan/Me/GitHub/worlds, mục xe-scorpion-xr30).
# Đọc ảnh các tầng do ve-lai.mjs sinh (1-tach, 2-ve-lai, 2b-thanh-phan, 2c-vi-tri, 3-ban-2d, 4-diem-noi) → webp
# vào public/thu-vien/anh/xr30/<tầng>/<mã>.webp + ghi public/thu-vien/cay/xe-scorpion-xr30.json (cây: hệ thống → tổng thành → bộ phận → chi tiết).
# Bộ phận chưa vẽ tầng nào thì tầng đó để trống — ngăn cây trên worlds tự ghi "chưa vẽ". Chạy lại sau mỗi lượt ve-lai.mjs.
#   python3 xuat-worlds.py
import json, os
from PIL import Image

DIR = os.path.dirname(os.path.abspath(__file__))
WORLDS = os.environ.get('WORLDS_THU_VIEN', '/Users/htuan/Me/GitHub/worlds/public/thu-vien')
ID = 'xe-scorpion-xr30'
TANG = [('tach', '1-tach'), ('ve', '2-ve-lai'), ('tp', '2b-thanh-phan'), ('vt', '2c-vi-tri'), ('b2d', '3-ban-2d'), ('noi', '4-diem-noi')]

def webp(src, ra, rong=1600):
    os.makedirs(os.path.dirname(ra), exist_ok=True)
    im = Image.open(src).convert('RGB')
    if im.width > rong: im = im.resize((rong, round(im.height * rong / im.width)), Image.LANCZOS)
    im.save(ra, 'WEBP', quality=82, method=6)

def anh(ma, cat):
    """các tầng có ảnh của bộ phận `ma`; cat = tên ảnh cắt ở 1-tach"""
    ra = {}
    for c in cat:
        p = os.path.join(DIR, '1-tach', f'{c}.png')
        if os.path.exists(p):
            webp(p, f'{WORLDS}/anh/xr30/1-tach/{c}.webp', 900); ra.setdefault('tach', []).append(f'anh/xr30/1-tach/{c}.webp')
    for k, thu in TANG[1:]:
        p = os.path.join(DIR, thu, f'{ma}.png')
        if os.path.exists(p):
            webp(p, f'{WORLDS}/anh/xr30/{thu}/{ma}.webp'); ra[k] = f'anh/xr30/{thu}/{ma}.webp'
    return ra

CHI_TIET = json.load(open(os.path.join(DIR, 'chi-tiet.json')))   # sổ chi tiết con: tên, khung cắt, số đo mm, mặt lắp ghép

def anh_chi_tiet(ma, c):
    """chi tiết c của bộ phận ma: ảnh cắt khỏi hình nổ (+ toạ độ % để khoanh) và bản vẽ riêng có số đo (ve-lai.mjs ct) nếu đã vẽ"""
    k = c.pop('khung', None); p = os.path.join(DIR, '2b-thanh-phan', f'{ma}.png'); a = {}
    if k and os.path.exists(p):
        im = Image.open(p).convert('RGB'); W, H = im.size; x, y, w, h = k
        ra = f'{WORLDS}/anh/xr30/5-chi-tiet/{c["id"]}.webp'; os.makedirs(os.path.dirname(ra), exist_ok=True)
        cat = im.crop((x, y, x + w, y + h)); cat.save(ra, 'WEBP', quality=86, method=6)
        os.makedirs(os.path.join(DIR, '5-chi-tiet-cat'), exist_ok=True); cat.save(os.path.join(DIR, '5-chi-tiet-cat', f'{c["id"]}.png'))   # tham chiếu cho ve-lai.mjs ct
        a['cat'] = f'anh/xr30/5-chi-tiet/{c["id"]}.webp'; a['khung'] = [round(x / W * 100, 2), round(y / H * 100, 2), round(w / W * 100, 2), round(h / H * 100, 2)]
    v = os.path.join(DIR, '5-chi-tiet-ve', f'{c["id"]}.png')
    if os.path.exists(v): webp(v, f'{WORLDS}/anh/xr30/5-chi-tiet-ve/{c["id"]}.webp'); a['ve'] = f'anh/xr30/5-chi-tiet-ve/{c["id"]}.webp'
    if a: c['anh'] = a

def ct(ma):   # chi tiết (cấp 3) của bộ phận ma, lấy từ sổ
    return [{'loai': 'chi_tiet', **x} for x in CHI_TIET[ma]]

def bp(ma, ten, cat, chuc_nang, noi=None, con=()):
    n = {'id': ma, 'loai': 'bo_phan', 'ten': ten, 'chuc_nang': chuc_nang, 'anh': anh(ma, cat), 'con': list(con)}
    if noi: n['noi'] = noi
    for i, c in enumerate(n['con']): c['id'] = f'{ma}.{i + 1}'; anh_chi_tiet(ma, c)
    return n

def tt(ma, ten, chuc_nang, con, so_luong=1):
    return {'id': ma, 'loai': 'tong_thanh', 'ten': ten, 'chuc_nang': chuc_nang, 'so_luong': so_luong, 'con': con}

goc = {'tach': ['anh/xe-scorpion-xr30-bang.webp']}
for c, k in (('12-top', 'tren'), ('13-sau-toan', 'sau')):
    webp(os.path.join(DIR, '1-tach', f'{c}.png'), f'{WORLDS}/anh/xr30/1-tach/{c}.webp', 1200); goc[k] = f'anh/xr30/1-tach/{c}.webp'

cay = {'id': 'xe', 'loai': 'he_thong', 'ten': 'Xe Scorpion XR-30', 'chuc_nang': 'Xe 6x6 trinh sát / tấn công, dẫn động lai xăng – điện, mỗi bánh một động cơ.', 'anh': goc, 'con': [
  tt('di-chuyen', 'Hệ di chuyển', 'Bánh, giảm chấn, càng treo — 6 góc giống nhau.', [
    tt('banh', 'Cụm bánh xe', 'Một bánh hoàn chỉnh: lốp + mâm, bắt vào động cơ trong bánh.', [
      bp('lop', 'Lốp', ['01-lop', '02-mam'], 'Lốp bóng to, gai khối lục giác trùm qua vai lốp.',
         'Tanh lốp kẹp vào mép mâm bằng vòng khoá tanh + một vòng bu-lông; mâm bắt vào bích động cơ trong bánh trên trụ đứng treo.', ct('lop')),
      bp('mam', 'Mâm / ốp vành', ['02-mam'], 'Đĩa giáp trắng lồi, vành phân đoạn, chữ XR-30 + ký hiệu đỏ, tâm đen hoa thị đỏ.',
         'Lỗ tâm lồng vào trục động cơ trong bánh, vòng bu-lông vào bích động cơ, vành ngoài giữ vòng khoá tanh, bó dây cắm vào giắc động cơ.', ct('mam')),
    ], 6),
    bp('giam-xoc', 'Giảm xóc lò xo', ['03-giam-xoc', '03b-giam-xoc-sau'], 'Ống giảm chấn thép tối, ty mạ, lò xo đỏ dày, bình dầu phụ.'),
    bp('gam-cang', 'Càng treo + bán trục', ['10-gam-cang', '10b-gam-sau'], 'Càng trên / dưới dạng hộp có lỗ, cam lái, bán trục có chụp bụi.'),
  ]),
  tt('than', 'Thân và vỏ', 'Khung vỏ giáp mặt vát, khoang lái, mũi và đuôi.', [
    bp('dau-xe', 'Đầu xe / lưới tản nhiệt', ['04-dau-xe'], 'Mặt trước bát giác, lưới đen, biển SCORPION, 2x2 đèn hổ phách mỗi bên, móc kéo.'),
    bp('ca-bin', 'Ca-bin + khung kính', ['05-ca-bin', '09-than-ben'], 'Ca-bin dài thấp nhiều mặt vát, kính tối đa giác, khung dày, đường ghép tấm + đinh tán.'),
    bp('duoi-xe', 'Đuôi xe', ['08-duoi-xe', '13-sau-toan'], 'Mặt sau: đèn hậu đỏ ngang vai, khoang giữa tối, biển XR-30, cản sau + móc kéo.'),
  ]),
  tt('noc', 'Trang bị trên nóc', 'Đèn, ăng-ten, vũ khí đặt trên mái.', [
    bp('gian-den', 'Giàn đèn nóc', ['06-gian-den'], 'Các hàng đèn vuông hổ phách xếp bậc trên giá tối đế đỏ, hai ăng-ten roi.'),
    bp('ong-phong', 'Bệ phóng tên lửa 12 ống', ['07-ong-phong'], 'Mặt trước bát giác đỏ có ống, trống trụ trắng có gân, nắp sau, chạc đỡ bên dưới.'),
  ]),
]}

json.dump({'id': ID, 'cap': ['Hệ thống', 'Tổng thành', 'Bộ phận', 'Chi tiết'], 'cay': cay, 'cap_nhat': '2026-12-05'},
          open(f'{WORLDS}/cay/{ID}.json' if os.makedirs(f'{WORLDS}/cay', exist_ok=True) is None else '', 'w'), ensure_ascii=False, indent=1)
print('xong', f'{WORLDS}/cay/{ID}.json')
