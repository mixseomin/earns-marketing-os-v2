# BƯỚC 3 · BỘ ĐỌC CHUNG cho tờ gốc (b1/cat/top.png, rear.png) VÀ ảnh dựng (b3/cham-*.png):
#   - đường ghép = nét mảnh tối hơn cả hai bên (±3 px) → hồ sơ theo hàng / cột → đỉnh → quy ra mét
#   - vùng tối (kính, nắp, khe) = mặt nạ trên lưới mét chung (0,02 m) để so IoU
# Cùng một hàm đọc cả hai phía → máy chấm so táo với táo. Không cv2 / skimage: numpy + scipy.
# tra-repo-ok: bộ đọc nét nội bộ cho tờ gốc của mẫu này, numpy + scipy.
import os, json
import numpy as np
from PIL import Image
from scipy import ndimage as nd

T = os.path.dirname(os.path.abspath(__file__)); B1 = os.path.join(T, '..', 'b1', 'cat')
O = 0.02   # ô lưới mét

# mỗi hình: trục a = theo hàng ảnh (TOP: x mũi→đuôi; REAR: z), trục b = theo cột ảnh (y)
#   hang(a) = h0 + sh·a, cot(b) = c0 + sc·b
# Ảnh dựng: thước do b2/dung.py ghi ra b2/khung-chup.json (không gõ tay).
# Tờ gốc: thước đo ở B1 theo thông số tờ (dài 8,2 · rộng 3,6 · cao 3,2). Anh chốt 06/12/2026 "phối cảnh làm chuẩn" → kích thước tổng
#   lấy theo khối B2 khớp phối cảnh; tờ TOP/REAR chỉ cho chi tiết tấm → co giãn tờ quanh gốc (mũi x=0 / đất z=0 / tâm y=0) cho khớp L/W/H khối.
KHUNG = json.load(open(os.path.join(T, '..', 'b2', 'khung-chup.json')))
TO_TS = dict(L=8.2, W=3.6, H=3.2)
kL, kW = TO_TS['L'] / KHUNG['L'], TO_TS['W'] / KHUNG['W']
HINH = {
    ('to', 'top'): dict(h0=5.0, sh=51.71 * kL, c0=164.0, sc=86.11 * kW),
    # REAR: tờ vẽ hơi phối cảnh, giãn theo H tổng thì đỉnh đèn lên 3,5 (tia phối cảnh chỉ ≈ 3,1) → thước dọc lấy theo BÁNH gần:
    #   đỉnh bánh hàng 118, chân hàng 258 trên b1/cat/rear.png = Ø 1,79 m (đo 06/12/2026)
    ('to', 'rear'): dict(h0=258.0, sh=-(258.0 - 118.0) / 1.79, c0=246.5, sc=134.72 * kW),
    ('dung', 'top'): KHUNG['top'],
    ('dung', 'rear'): KHUNG['rear'],
}
# miền thân (m) để đọc — bỏ bánh hai bên và gầm; giãn cùng tỉ lệ tờ
NGUONG_TOI = {'top': 95, 'rear': 65}   # REAR tô xám đậm hơn TOP: 95 nuốt cả thân, 65 tách kính / bệ phóng / hốc giảm chấn
MIEN = {'top': dict(a=(0.0, round(KHUNG['L'], 3)), b=(round(-0.95 / kW, 3), round(0.95 / kW, 3))),
        'rear': dict(a=(round((258.0 - 151.3) / ((258.0 - 118.0) / 1.79), 3), round(258.0 / ((258.0 - 118.0) / 1.79), 3)),   # cùng hàng ảnh 151,3→0 như miền B1
                     b=(round(-1.26 / kW, 3), round(1.26 / kW, 3)))}


class Hinh:
    def __init__(self, phia, h, im=None):
        self.h = h; self.p = HINH[(phia, h)]
        if im is None:
            im = Image.open(os.path.join(B1, f'{h}.png')) if phia == 'to' else Image.open(os.path.join(T, f'cham-{h}.png'))
        if im.mode in ('RGBA', 'LA'):   # ảnh dựng nền trong suốt → đặt lên trắng như giấy tờ gốc
            n = Image.new('RGBA', im.size, (255, 255, 255, 255)); n.alpha_composite(im.convert('RGBA')); im = n
        self.im = np.asarray(im.convert('L'), dtype=np.float32)
        self.phia = phia

    def hang(self, a): return self.p['h0'] + self.p['sh'] * a
    def cot(self, b): return self.p['c0'] + self.p['sc'] * b
    def a(self, r): return (r - self.p['h0']) / self.p['sh']
    def b(self, c): return (c - self.p['c0']) / self.p['sc']

    def net(self, truc, buoc=3, chenh=25):
        """nét mảnh: tối hơn cả hai phía ±buoc px theo trục vuông góc. truc='a' → nét nằm ngang (a không đổi)."""
        im = self.im; ax = 0 if truc == 'a' else 1
        hai = np.minimum(np.roll(im, buoc, ax), np.roll(im, -buoc, ax))
        return (hai - im) > chenh

    def dinh(self, truc, khoang_kia, nguong=0.35, cua_m=0.06, mien=None):
        """đường ghép ngang trục `truc` (m) đọc trong dải `khoang_kia` (m) của trục kia. Trả [(m, độ phủ)]."""
        ln = self.net(truc)
        mien = mien or MIEN[self.h][truc]
        if truc == 'a':
            c0, c1 = sorted((self.cot(khoang_kia[0]), self.cot(khoang_kia[1])))
            sub = ln[:, int(round(c0)):int(round(c1)) + 1]; hs = sub.mean(1); doi = self.a; sc = abs(self.p['sh'])
        else:
            r0, r1 = sorted((self.hang(khoang_kia[0]), self.hang(khoang_kia[1])))
            sub = ln[int(round(r0)):int(round(r1)) + 1, :]; hs = sub.mean(0); doi = self.b; sc = abs(self.p['sc'])
        hs = nd.uniform_filter1d(hs, 3)
        w = max(2, int(round(cua_m * sc)))
        mx = nd.maximum_filter1d(hs, 2 * w + 1)
        ra = []
        for i in np.where((hs >= nguong) & (hs == mx))[0]:
            m = float(doi(i))
            if mien[0] - 0.02 <= m <= mien[1] + 0.02 and not (ra and abs(ra[-1][0] - m) < cua_m):
                ra.append((round(m, 3), round(float(hs[i]), 2)))
        return sorted(ra)

    def toi(self, nguong=None):
        """mặt nạ vùng tối trên lưới mét (a × b, ô O). Tờ gốc: lọc như đã dò ở B3 (mở 2, đóng 7, lấp, mở 5, bỏ mảng < 250 px).
        Ảnh dựng: bỏ đen tuyệt đối (thân lộ qua khe = đường ghép), đóng 5 lấp khe trong tấm tối, mở 5 xoá viền vật thể."""
        d = self.im < (nguong or NGUONG_TOI[self.h])
        if self.phia == 'to':
            d = nd.binary_opening(d, np.ones((2, 2))); d = nd.binary_closing(d, np.ones((7, 7))); d = nd.binary_fill_holes(d)
            d = nd.binary_opening(d, np.ones((5, 5)))
        else:   # ảnh dựng: đen tuyệt đối (< 20) là thân lộ qua khe / mép = ĐƯỜNG GHÉP, không phải vùng tối;
                # vùng tối = tấm tối xám đậm (~48). Đóng 5 lấp khe cắt xuyên tấm tối, mở 5 xoá viền vật thể.
            #   Nét đen NẰM SÁT tấm tối (≤ 3 px) = khe giữa hai tấm tối → tính là tối, như bộ đọc tờ gốc nuốt nét trong vùng tối
            #   (đóng 7 + lấp lỗ); không vậy thì dải tấm tối mỏng bị khe cắt còn < 5 px, phép mở xoá mất (REAR giữa đuôi z 2,12–2,2, 06/12/2026).
            den = self.im < 20; d &= ~den
            d |= den & nd.binary_dilation(d, np.ones((7, 7)))
            d = nd.binary_closing(d, np.ones((5, 5))); d = nd.binary_opening(d, np.ones((5, 5)))
        lab, n = nd.label(d)
        if n:
            s = nd.sum(d, lab, range(1, n + 1)); px_m2 = abs(self.p['sh'] * self.p['sc'])
            d = np.isin(lab, [i + 1 for i, v in enumerate(s) if v / px_m2 >= 250 / abs(HINH[('to', 'top')]['sh'] * HINH[('to', 'top')]['sc'])])   # cùng ngưỡng diện tích tính bằng m²
        return self.luoi(d)

    def luoi(self, m):
        """lấy mẫu mặt nạ ảnh sang lưới mét của miền thân."""
        A, B = self.truc_luoi()
        r = np.clip(np.round(self.hang(A)).astype(int), 0, m.shape[0] - 1)
        c = np.clip(np.round(self.cot(B)).astype(int), 0, m.shape[1] - 1)
        return m[r[:, None], c[None, :]]

    def truc_luoi(self):
        M = MIEN[self.h]
        return np.arange(M['a'][0] + O / 2, M['a'][1], O), np.arange(M['b'][0] + O / 2, M['b'][1], O)


def manh_toi(m, h, dien_tich_m2=0.02):
    """mặt nạ lưới mét → các mảng tối: hộp (m) + ô (chỉ số lưới)."""
    A, B = Hinh.truc_luoi(type('x', (), {'h': h})())
    lab, n = nd.label(m); ra = []
    for i, sl in enumerate(nd.find_objects(lab), 1):
        o = lab[sl] == i
        if o.sum() * O * O < dien_tich_m2: continue
        ra.append({'a': [round(A[sl[0].start] - O / 2, 3), round(A[sl[0].stop - 1] + O / 2, 3)],
                   'b': [round(B[sl[1].start] - O / 2, 3), round(B[sl[1].stop - 1] + O / 2, 3)],
                   'dien_tich_m2': round(float(o.sum() * O * O), 3), 'lap_day': round(float(o.mean()), 2),
                   'goc': [int(sl[0].start), int(sl[1].start)], 'o': o})
    return ra


if __name__ == '__main__':
    for h in ('top', 'rear'):
        H = Hinh('to', h); M = MIEN[h]
        print(h, 'nét dọc (b):', H.dinh('b', M['a'], nguong=0.25))
        m = H.toi(); print(h, 'tối', [(x['a'], x['b'], x['dien_tich_m2'], x['lap_day']) for x in manh_toi(m, h)])
