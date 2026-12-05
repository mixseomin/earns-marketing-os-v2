# BƯỚC 1 · cắt tờ concept gốc (goc/xr30-goc.jpeg, 1122×1402) thành từng hình riêng — khung đo bằng mắt trên tờ gốc.
# Chạy: python3 b1/cat.py   → b1/cat/<tên>.png
import os
from PIL import Image
GOC = os.path.join(os.path.dirname(__file__), '..', '..', 'goc', 'xr30-goc.jpeg')
RA = os.path.join(os.path.dirname(__file__), 'cat')
KHUNG = {
    'phoi-canh': (20, 90, 1110, 662),    # hình 3/4 lớn
    'top': (258, 695, 598, 1125),        # TOP VIEW
    'rear': (612, 700, 1110, 965),       # REAR VIEW
    'thong-so': (20, 1128, 590, 1362),   # bảng SPECIFICATIONS
    'nguoi-lai': (25, 690, 222, 1030),   # người lái — thước người để kiểm tỉ lệ
}
os.makedirs(RA, exist_ok=True)
im = Image.open(GOC).convert('RGB')
for ten, k in KHUNG.items():
    im.crop(k).save(os.path.join(RA, ten + '.png')); print(ten, k, (k[2] - k[0], k[3] - k[1]))
