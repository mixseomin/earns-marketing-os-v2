# VÒNG CHẤM/SỬA · ghép ảnh cho máy chấm: tờ phối cảnh (b1/cat/phoi-canh.png) với bản dựng B2 cùng máy ảnh (b2/xem-phoi-canh.png + bong-phoi-canh.png).
#   <ra>-chong.png : tờ mờ 55% + bản dựng 45%, viền bóng bản dựng màu XANH, lưới 50 px có số → máy chấm nói lệch bằng px
#   <ra>-cap.png   : tờ trên, bản dựng dưới, cùng lưới
# Chạy: python3 b2/vong/ghep.py <tiền tố ra>     (sau b2/dung.py)
# tra-repo-ok: ghép ảnh nội bộ, numpy + scipy + PIL.
import os, sys
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd

T = os.path.dirname(os.path.abspath(__file__)); B2 = os.path.dirname(T)
ra = sys.argv[1]
to = Image.open(os.path.join(B2, '..', 'b1', 'cat', 'phoi-canh.png')).convert('RGB')
xem = Image.open(os.path.join(B2, 'xem-phoi-canh.png')).convert('RGB').resize(to.size)
bong = np.asarray(Image.open(os.path.join(B2, 'bong-phoi-canh.png')).convert('L').resize(to.size)) < 128
vien = bong & ~nd.binary_erosion(bong, iterations=2)


def luoi(im):
    d = ImageDraw.Draw(im)
    for x in range(0, im.width, 50):
        d.line([(x, 0), (x, im.height)], fill=(255, 150, 0) if x % 100 == 0 else (255, 210, 150), width=1)
        if x % 100 == 0: d.text((x + 2, 2), str(x), fill=(200, 80, 0))
    for y in range(0, im.height, 50):
        d.line([(0, y), (im.width, y)], fill=(255, 150, 0) if y % 100 == 0 else (255, 210, 150), width=1)
        if y % 100 == 0: d.text((2, y + 2), str(y), fill=(200, 80, 0))
    return im


# chồng: tờ để RÕ (nhạt 15% cho nét xanh nổi), vẽ CẠNH khối bản dựng (gradient ảnh xám) màu xanh lơ + viền bóng xanh đậm.
#   (bản cũ trộn 55/45 làm tờ lẫn vào khối xám — vòng 1 máy chấm đọc ngược hướng nóc cabin)
g = np.asarray(xem.convert('L'), dtype=np.float32)
canh = np.hypot(nd.sobel(g, 0), nd.sobel(g, 1)) > 40
a = (np.asarray(to, dtype=np.float32) * 0.85 + 255 * 0.15).astype(np.uint8)
a[canh & ~bong] = a[canh & ~bong]
a[canh & bong] = (0, 190, 230)
a[vien] = (20, 60, 255)
ch = luoi(Image.fromarray(a)); ch.save(f'{ra}-chong.png'); ch.save(f'{ra}-chong.jpg', quality=82)
cap = Image.new('RGB', (to.width, to.height * 2 + 6), (255, 255, 255))
cap.paste(luoi(to.copy()), (0, 0)); cap.paste(luoi(xem.copy()), (0, to.height + 6))
cap.save(f'{ra}-cap.png'); cap.save(f'{ra}-cap.jpg', quality=82)
print('→', f'{ra}-chong.png', f'{ra}-cap.png')
