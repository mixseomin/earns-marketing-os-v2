# BƯỚC 3 · CHẤM TẤM: cùng bộ đọc (b3/doc_to.py) đọc tờ gốc và ảnh dựng (b3/cham-*.png), so trong hệ mét:
#   - đường ghép: mỗi dải tấm (b3/tam.json) — đường ghép ngang a của tờ có trúng đường của ảnh dựng trong ±SAI m không
#     (độ phủ = tờ có mà dựng trúng; độ đúng = dựng có mà tờ có thật); cộng đường ghép dọc b toàn chiều dài
#   - vùng tối: IoU mặt nạ tối trên lưới 0,02 m trong miền thân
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
from tam import NG_DOC, NG_NGANG


def khop(to, dung):
    phu = sum(any(abs(a - b) <= SAI for b in dung) for a in to)
    dung_ = sum(any(abs(a - b) <= SAI for b in to) for a in dung)
    return phu, dung_


def cham(h, tam):
    To, Du = Hinh('to', h), Hinh('dung', h); M = MIEN[h]; dai = tam['doc'][h]['dai']
    tong = {'to': 0, 'dung': 0, 'phu': 0, 'dung_dan': 0}; ct = []
    duong = [('b', M['a'], [m for m, _ in To.dinh('b', M['a'], nguong=NG_DOC)], [m for m, _ in Du.dinh('b', M['a'], nguong=NG_DOC)])]
    for d in dai:
        duong.append(('a', d['b'], [m for m, _ in To.dinh('a', d['b'], nguong=NG_NGANG)], [m for m, _ in Du.dinh('a', d['b'], nguong=NG_NGANG)]))
    for truc, k, a, b in duong:
        p, q = khop(a, b)
        tong['to'] += len(a); tong['dung'] += len(b); tong['phu'] += p; tong['dung_dan'] += q
        ct.append({'truc': truc, 'trong': [round(x, 3) for x in k], 'to': a, 'dung': b, 'phu': f'{p}/{len(a)}', 'dung_dan': f'{q}/{len(b)}'})
    phu = tong['phu'] / max(1, tong['to']); dd = tong['dung_dan'] / max(1, tong['dung'])
    mt, md = To.toi(), Du.toi(); iou = (mt & md).sum() / max(1, (mt | md).sum())
    # ảnh đối chiếu: lưới mét, a xuống dưới, phóng 4 lần
    an = np.full((*mt.shape, 3), 255, np.uint8); an[mt & md] = (40, 40, 40); an[mt & ~md] = (220, 40, 40); an[md & ~mt] = (40, 110, 230)
    if h == 'rear': an = an[::-1]
    k = 4; im = Image.fromarray(an).resize((an.shape[1] * k, an.shape[0] * k), Image.NEAREST); dr = ImageDraw.Draw(im)
    A0, B0 = M['a'][0], M['b'][0]; ha = lambda a: ((a - A0) / O if h == 'top' else (M['a'][1] - a) / O) * k; cb = lambda b: (b - B0) / O * k
    for truc, kk, a, b in duong:
        for v, mau, lech in [(x, (230, 30, 30), 0) for x in a] + [(x, (30, 140, 255), 2) for x in b]:
            if truc == 'a': dr.line([(cb(kk[0]), ha(v) + lech), (cb(kk[1]), ha(v) + lech)], fill=mau, width=2)
            else: dr.line([(cb(v) + lech, ha(M['a'][0])), (cb(v) + lech, ha(M['a'][1]))], fill=mau, width=1)
    im.save(os.path.join(T, f'doi-chieu-{h}.png'))
    return {'duong_ghep': {'phu': round(phu, 3), 'dung': round(dd, 3), **tong, 'chi_tiet': ct}, 'iou_toi': round(float(iou), 3),
            'anh': f'b3/doi-chieu-{h}.png', 'dat': bool(phu >= NG_PHU and dd >= NG_DUNG and iou >= NG_TOI)}


if __name__ == '__main__':
    tam = json.load(open(os.path.join(T, 'tam.json')))
    kq = {h: cham(h, tam) for h in ('top', 'rear')}
    kq['nguong'] = {'sai_m': SAI, 'phu': NG_PHU, 'dung': NG_DUNG, 'iou_toi': NG_TOI}; kq['dat'] = all(kq[h]['dat'] for h in ('top', 'rear'))
    json.dump(kq, open(os.path.join(T, 'diem.json'), 'w'), ensure_ascii=False, indent=1)
    for h in ('top', 'rear'):
        g = kq[h]['duong_ghep']; print(h, 'đường ghép phủ', g['phu'], f"({g['phu']}/{g['to']})", 'đúng', g['dung'], f"({g['dung_dan']}/{g['dung']})", '· IoU tối', kq[h]['iou_toi'])
        for c in g['chi_tiet']:
            if c['phu'].split('/')[0] != c['phu'].split('/')[1] or c['dung_dan'].split('/')[0] != c['dung_dan'].split('/')[1]:
                print('   ', c['truc'], c['trong'], 'tờ', c['to'], 'dựng', c['dung'])
    print('ĐẠT' if kq['dat'] else 'CHƯA ĐẠT')
