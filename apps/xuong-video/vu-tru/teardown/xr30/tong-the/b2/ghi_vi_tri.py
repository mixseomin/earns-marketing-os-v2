# BƯỚC 2 · GHI VỊ TRÍ vào cây thành phần: đọc b2/khoi.json (mỗi khối: tâm, kích thước, góc xoay, trục, hộp, điểm gắn)
# → gom theo thành phần → tien_do.py vi-tri <nút>. Hệ toạ độ xe (m): gốc = đất dưới mũi, x mũi→đuôi, y + về bên phải xe, z lên.
# Chạy: python3 b2/ghi_vi_tri.py   (sau b2/khoi.py; máy chấm 3D bước sau đọc lại nut['vi_tri'])
# tra-repo-ok: keo dán JSON nội bộ.
import os, json, subprocess, sys
T = os.path.dirname(os.path.abspath(__file__))
D = json.load(open(os.path.join(T, 'khoi.json')))
nhom = {}
for k in D['khoi']:
    nhom.setdefault(k['thanh_phan'], []).append({x: k[x] for x in ('ten', 'tam', 'kt', 'xoay_do', 'truc', 'gan') if x in k} | {'hop': k['hop']})
for nut, ds in nhom.items():
    lo = [round(min(b['hop'][0][i] for b in ds), 3) for i in range(3)]; hi = [round(max(b['hop'][1][i] for b in ds), 3) for i in range(3)]
    vt = {'he': D.get('he_toa_do'), 'hop': [lo, hi], 'khoi': ds}
    subprocess.run([sys.executable, os.path.join(T, '..', 'tien_do.py'), 'vi-tri', nut, '--vt', json.dumps(vt, ensure_ascii=False),
                    '--nguon', 'b2/khoi.py', '--khong-day'], check=True)
print(len(nhom), 'thành phần ·', len(D['khoi']), 'khối')
