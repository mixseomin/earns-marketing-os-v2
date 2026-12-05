# BƯỚC 2 · CHỒNG bản dựng lên tờ phối cảnh: viền bóng b2/bong-phoi-canh.png (xanh) vẽ lên b1/cat/phoi-canh.png,
#   kèm ảnh màu b2/xem-phoi-canh.png ghép cạnh → b2/doi-chieu-phoi-canh.png. Chạy sau b2/dung.py.
# tra-repo-ok: chồng ảnh nội bộ, numpy + scipy + PIL.
import os
import numpy as np
from PIL import Image
from scipy import ndimage as nd
T = os.path.dirname(os.path.abspath(__file__))
to = Image.open(os.path.join(T, '..', 'b1', 'cat', 'phoi-canh.png')).convert('RGB')
bong = np.asarray(Image.open(os.path.join(T, 'bong-phoi-canh.png')).convert('L').resize(to.size)) < 128
vien = bong & ~nd.binary_erosion(bong, iterations=2)
a = np.asarray(to).copy(); a[bong] = (a[bong] * 0.75 + np.array([40, 110, 230]) * 0.25).astype(np.uint8); a[vien] = (30, 90, 255)
xem = Image.open(os.path.join(T, 'xem-phoi-canh.png')).convert('RGB').resize(to.size)
ra = Image.new('RGB', (to.width, to.height * 2 + 8), (150, 160, 170)); ra.paste(Image.fromarray(a), (0, 0)); ra.paste(xem, (0, to.height + 8))
ra.save(os.path.join(T, 'doi-chieu-phoi-canh.png')); print('→ b2/doi-chieu-phoi-canh.png')
