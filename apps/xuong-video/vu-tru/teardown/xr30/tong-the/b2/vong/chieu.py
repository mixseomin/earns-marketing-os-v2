# VÒNG CHẤM/SỬA · bảng cho máy sửa: tham số hiện tại + khoảng cho phép + điểm mốc chiếu lên ảnh 1090×572 (máy ảnh b2/camera-pc.json)
#   + "1 m dịch bao nhiêu px" theo x / y / z ở vài chỗ trên xe — để máy sửa đổi lệch px của máy chấm ra mét.
# Chạy: python3 b2/vong/chieu.py  → JSON ra stdout
# tra-repo-ok: bảng số nội bộ.
import os, sys, json, importlib.util
import numpy as np
T = os.path.dirname(os.path.abspath(__file__)); B2 = os.path.dirname(T)
sys.path.insert(0, B2)
sp = importlib.util.spec_from_file_location('khoi', os.path.join(B2, 'khoi.py')); KH = importlib.util.module_from_spec(sp); sp.loader.exec_module(KH)
c = np.array(json.load(open(os.path.join(B2, 'camera-pc.json')))['cam'])
W, H = 1090, 572


def chieu(Q):
    C = c[:3]; Tg = c[3:6]; cu = c[6]; f = c[7]
    fw = Tg - C; fw = fw / np.linalg.norm(fw); r = np.cross(fw, [0, 0, 1]); r /= np.linalg.norm(r); u = np.cross(r, fw)
    a, b = np.cos(cu), np.sin(cu); r2, u2 = a * r + b * u, -b * r + a * u
    d = np.atleast_2d(Q) - C; z = d @ fw
    return np.stack([W / 2 + f * (d @ r2) / z, H / 2 - f * (d @ u2) / z], 1)


P = KH.P
y0 = -1.0   # hông gần máy ảnh
moc = {
    'tâm bánh 1 (gần)': (P['TRUC1'], -P['VET'] / 2, P['D_BANH'] / 2), 'tâm bánh 2 (gần)': (P['TRUC2'], -P['VET'] / 2, P['D_BANH'] / 2),
    'tâm bánh 3 (gần)': (P['TRUC3'], -P['VET'] / 2, P['D_BANH'] / 2),
    'mép trên mặt mũi (x 0)': (0.12, -0.5, P['MUI_Z1']), 'mép dưới cản mũi': (0.15, -0.48, P['MUI_Z0']),
    'gầm hông trước (x 3)': (3.0, y0, P['Z0']), 'đai kính ở mép trước cabin': (P['CABIN_X0'], y0 + 0.1, KH.z_dai(P['CABIN_X0'])),
    'đai kính ở x 5': (5.0, y0, KH.z_dai(5.0)), 'nóc cabin mép trước': (P['CABIN_X0'] + 0.3, -0.72, KH.z_noc(P['CABIN_X0'] + 0.3)),
    'nóc cabin mép sau': (P['CABIN_X1'] - 0.1, -0.78, KH.z_noc(P['CABIN_X1'] - 0.1)),
    'gầm hông sau (x 7,5)': (7.5, y0, P['Z0S']), 'vai hông sau (x 7,5)': (7.5, y0, P['Z1S']), 'sàn nóc sau (x 7)': (7.0, -0.6, P['NOC_SAU']),
    'mút đuôi trên': (P['X_DUOI'], -0.55, P['Z1S']),
    'bệ phóng GẦN: tâm mặt ống': (P['BP_X0'], -P['BP_Y'], P['BP_Z']), 'bệ phóng GẦN: tâm đuôi': (P['BP_X1'], -P['BP_Y'], P['BP_Z']),
    'bệ phóng XA: tâm mặt ống': (P['BP_X0'], P['BP_Y'], P['BP_Z']),
    'đỉnh giá đèn': (3.3, 0, KH.z_noc(3.3) + P['DEN_GIA_CAO']),
}
px = chieu(np.array(list(moc.values())))
dao = {}
for ten, p in (('mũi', (0.5, -1.0, 1.6)), ('giữa xe', (4.5, -1.0, 2.2)), ('đuôi', (8.5, -1.0, 2.2)), ('bệ phóng', (6.0, -0.72, 3.2))):
    p = np.array(p); b = chieu(p)[0]
    dao[ten] = {k: [round(v, 1) for v in (chieu(p + d)[0] - b)] for k, d in (('+1m x (về đuôi)', [1, 0, 0]), ('+1m y (sang phải xe)', [0, 1, 0]), ('+1m z (lên)', [0, 0, 1]))}
print(json.dumps({'tham_so': {k: {'gia_tri': round(P[k], 4), 'thap': v[1], 'cao': v[2], 'nghia': v[3]} for k, v in KH.P0.items()},
                  'moc_px': {k: [round(float(a)), round(float(b))] for k, (a, b) in zip(moc, px)}, 'px_moi_met': dao}, ensure_ascii=False))
