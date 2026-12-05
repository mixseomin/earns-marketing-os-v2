# BƯỚC 3 · CHẤM TẤM: cùng bộ đọc (b3/doc_to.py) đọc tờ gốc và ảnh dựng (b3/cham-*.png), so trong hệ mét:
#   - đường ghép: mỗi dải tấm (b3/tam.json) — đường ghép ngang a của tờ có trúng đường của ảnh dựng trong ±SAI m không
#     (độ phủ = tờ có mà dựng trúng; độ đúng = dựng có mà tờ có thật); cộng đường ghép dọc b toàn chiều dài
#   - vùng tối: IoU mặt nạ tối trên lưới 0,02 m trong miền thân
#   - CHỈ chấm trong vùng hình nguồn nhìn rõ (b3/thay-*.npy: mặt khối ≤ 60° so hướng nhìn, dung.py dò bằng tia):
#     vách dốc hơn thế bị ép dẹt trên tờ chiếu thẳng — không đặt tấm theo nó thì cũng không chấm theo nó; số bị loại ghi rõ
#   - vi-tri-tam.json: tấm phải nằm trên mặt khối (lệch pháp tuyến ≤ NG_LECH°), tấm tối chỉ đặt lên mặt hình nguồn nhìn ≤ NG_NHIN°
# Ra b3/diem.json + b3/doi-chieu-top.png / doi-chieu-rear.png (đen = tối khớp, đỏ = tờ tối mà dựng không, xanh = dựng thừa;
#   vạch đỏ = đường ghép tờ, vạch xanh = đường ghép dựng).
# Chạy: python3 b3/cham.py   (cổng: độ phủ ≥ NG_PHU, độ đúng ≥ NG_DUNG, IoU tối ≥ NG_TOI ở cả TOP lẫn REAR)
# tra-repo-ok: so nội bộ, numpy + scipy.
import os, sys, json
import numpy as np
from PIL import Image, ImageDraw
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from doc_to import Hinh, MIEN, O, T

SAI, NG_PHU, NG_DUNG, NG_TOI = 0.1, 0.8, 0.7, 0.7
NG_LECH, NG_NHIN, NG_THAY = 10.0, 60.0, 0.5   # độ · độ · tỉ lệ đường ghép nằm trong vùng nhìn rõ
from tam import NG_DOC, NG_NGANG


def khop(to, dung):
    phu = sum(any(abs(a - b) <= SAI for b in dung) for a in to)
    dung_ = sum(any(abs(a - b) <= SAI for b in to) for a in dung)
    return phu, dung_


def cham(h, tam):
    To, Du = Hinh('to', h), Hinh('dung', h); M = MIEN[h]; dai = tam['doc'][h]['dai']
    th = np.load(os.path.join(T, f'thay-{h}.npy'))
    ia = lambda m: int(np.clip(np.floor((m - M['a'][0]) / O), 0, th.shape[0] - 1)); ib = lambda m: int(np.clip(np.floor((m - M['b'][0]) / O), 0, th.shape[1] - 1))
    def ro(truc, k, m):   # đường ghép tại m (trục truc), trải trong khoảng k của trục kia: nằm trong vùng nhìn rõ không
        if truc == 'a': return th[ia(m), ib(k[0]):ib(k[1]) + 1].mean() >= NG_THAY
        return th[ia(k[0]):ia(k[1]) + 1, ib(m)].mean() >= NG_THAY
    loai = 0
    tong = {'to': 0, 'dung': 0, 'phu': 0, 'dung_dan': 0}; ct = []
    duong = [('b', M['a'], [m for m, _ in To.dinh('b', M['a'], nguong=NG_DOC)], [m for m, _ in Du.dinh('b', M['a'], nguong=NG_DOC)])]
    for d in dai:
        duong.append(('a', d['b'], [m for m, _ in To.dinh('a', d['b'], nguong=NG_NGANG)], [m for m, _ in Du.dinh('a', d['b'], nguong=NG_NGANG)]))
    loc = []
    for truc, k, a, b in duong:
        a2 = [m for m in a if ro(truc, k, m)]; b2 = [m for m in b if ro(truc, k, m)]; loai += len(a) - len(a2); loc.append((truc, k, a2, b2))
    duong = loc
    for truc, k, a, b in duong:
        p, q = khop(a, b)
        tong['to'] += len(a); tong['dung'] += len(b); tong['phu'] += p; tong['dung_dan'] += q
        ct.append({'truc': truc, 'trong': [round(x, 3) for x in k], 'to': a, 'dung': b, 'phu': f'{p}/{len(a)}', 'dung_dan': f'{q}/{len(b)}'})
    phu = tong['phu'] / max(1, tong['to']); dd = tong['dung_dan'] / max(1, tong['dung'])
    mt, md = To.toi(), Du.toi(); mt0 = mt.copy(); mt, md = mt & th, md & th; iou = (mt & md).sum() / max(1, (mt | md).sum())
    # ảnh đối chiếu: lưới mét, a xuống dưới, phóng 4 lần
    an = np.full((*mt.shape, 3), 255, np.uint8); an[~th] = (200, 200, 200); an[mt0 & ~th] = (150, 150, 150); an[mt & md] = (40, 40, 40); an[mt & ~md] = (220, 40, 40); an[md & ~mt] = (40, 110, 230)
    if h == 'rear': an = an[::-1]
    k = 4; im = Image.fromarray(an).resize((an.shape[1] * k, an.shape[0] * k), Image.NEAREST); dr = ImageDraw.Draw(im)
    A0, B0 = M['a'][0], M['b'][0]; ha = lambda a: ((a - A0) / O if h == 'top' else (M['a'][1] - a) / O) * k; cb = lambda b: (b - B0) / O * k
    for truc, kk, a, b in duong:
        for v, mau, lech in [(x, (230, 30, 30), 0) for x in a] + [(x, (30, 140, 255), 2) for x in b]:
            if truc == 'a': dr.line([(cb(kk[0]), ha(v) + lech), (cb(kk[1]), ha(v) + lech)], fill=mau, width=2)
            else: dr.line([(cb(v) + lech, ha(M['a'][0])), (cb(v) + lech, ha(M['a'][1]))], fill=mau, width=1)
    im.save(os.path.join(T, f'doi-chieu-{h}.png'))
    return {'duong_ghep': {'phu': round(phu, 3), 'dung': round(dd, 3), **tong, 'chi_tiet': ct}, 'iou_toi': round(float(iou), 3),
            'vung_nhin_ro': round(float(th.mean()), 3), 'duong_ghep_to_bi_loai': loai,
            'toi_to_ngoai_vung_m2': round(float((mt0 & ~th).sum() * O * O), 2),
            'anh': f'b3/doi-chieu-{h}.png', 'dat': bool(phu >= NG_PHU and dd >= NG_DUNG and iou >= NG_TOI)}


if __name__ == '__main__':
    tam = json.load(open(os.path.join(T, 'tam.json')))
    kq = {h: cham(h, tam) for h in ('top', 'rear')}
    vt = json.load(open(os.path.join(T, 'vi-tri-tam.json')))['tam']
    lech = max(x['lech_phap_tuyen_do'] for x in vt); nhin = max(x['goc_nhin_do'] for x in vt if x['loai'] == 'toi')
    goc = {x['ten'] for x in tam['tam']}; co = {t for x in vt for t in x['tam_goc']}
    kq['tam'] = {'vat': len(vt), 'tam_to_co_mat': f'{len(goc & co)}/{len(goc)}', 'thieu': sorted(goc - co),
                 'lech_phap_tuyen_max_do': lech, 'goc_nhin_toi_max_do': nhin, 'dat': bool(lech <= NG_LECH and nhin <= NG_NHIN)}
    kq['phoi_canh'] = {'anh': 'b3/doi-chieu-phoi-canh.png', 'cham': False, 'ly_do': 'B1 đo được: tờ phối cảnh không phải máy ảnh lỗ kim (bánh sau vẽ nén) → chỉ để nhìn'}
    kq['nguong'] = {'sai_m': SAI, 'phu': NG_PHU, 'dung': NG_DUNG, 'iou_toi': NG_TOI, 'lech_do': NG_LECH, 'nhin_do': NG_NHIN, 'thay': NG_THAY}
    kq['dat'] = all(kq[h]['dat'] for h in ('top', 'rear')) and kq['tam']['dat']
    json.dump(kq, open(os.path.join(T, 'diem.json'), 'w'), ensure_ascii=False, indent=1)
    for h in ('top', 'rear'):
        g = kq[h]['duong_ghep']; print(h, 'đường ghép phủ', g['phu'], f"({g['phu']}/{g['to']})", 'đúng', g['dung'], f"({g['dung_dan']}/{g['dung']})", '· IoU tối', kq[h]['iou_toi'],
              '· nhìn rõ', kq[h]['vung_nhin_ro'], '· loại', kq[h]['duong_ghep_to_bi_loai'], 'đường tờ,', kq[h]['toi_to_ngoai_vung_m2'], 'm² tối tờ')
        for c in g['chi_tiet']:
            if c['phu'].split('/')[0] != c['phu'].split('/')[1] or c['dung_dan'].split('/')[0] != c['dung_dan'].split('/')[1]:
                print('   ', c['truc'], c['trong'], 'tờ', c['to'], 'dựng', c['dung'])
    print('tấm', kq['tam']); print('ĐẠT' if kq['dat'] else 'CHƯA ĐẠT')
