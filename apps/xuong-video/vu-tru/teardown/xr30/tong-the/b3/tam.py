# BƯỚC 3 · BẢNG TẤM từ tờ gốc: đường ghép (b3/doc_to.py) cắt khối thô thành tấm; vùng tối thành tấm tối.
#   TOP: dải dọc theo y (đường ghép dọc, lấy đối xứng vì xe đối xứng trái–phải), trong mỗi dải cắt theo đường ghép ngang (x)
#   REAR: dải theo y (đường ghép đứng đọc được, xe KHÔNG đối xứng vì bệ phóng), trong mỗi dải cắt theo đường ghép ngang (z)
# Ra b3/tam.json — mỗi tấm: tên, hình, loại (tam | toi), khoảng a × b (m), nguồn (đỉnh đường ghép nào cắt nó).
# Chạy: python3 b3/tam.py
# tra-repo-ok: bảng tấm nội bộ từ bộ đọc nét của mẫu này.
import os, sys, json
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from doc_to import Hinh, MIEN, manh_toi, O, T

NG_DOC, NG_NGANG = 0.25, 0.3   # độ phủ tối thiểu của một đỉnh đường ghép


def ranh_dai(h, H):
    pk = [m for m, _ in H.dinh('b', MIEN[h]['a'], nguong=NG_DOC)]
    if h == 'top':   # đối xứng: gộp |y|, giữ các mốc cách nhau ≥ 0,1 m
        g = []
        for v in sorted(abs(m) for m in pk):
            if not g or v - g[-1][-1] > 0.1: g.append([v])
            else: g[-1].append(v)
        pk = sorted({s * round(float(np.mean(x)), 3) for x in g for s in (-1, 1)})
    b0, b1 = MIEN[h]['b']
    return [b0] + [m for m in pk if b0 + 0.08 < m < b1 - 0.08] + [b1], pk


def bang(h):
    H = Hinh('to', h); ranh, pk_doc = ranh_dai(h, H); a0, a1 = MIEN[h]['a']; ra = []; dai = []
    for i in range(len(ranh) - 1):
        b = (ranh[i], ranh[i + 1])
        cat = [m for m, _ in H.dinh('a', b, nguong=NG_NGANG)]
        dai.append({'b': [round(b[0], 3), round(b[1], 3)], 'duong_ghep_a': cat})
        moc = [a0] + [m for m in cat if a0 + 0.06 < m < a1 - 0.06] + [a1]
        for j in range(len(moc) - 1):
            ra.append({'ten': f'tam-{h}-{i}-{j}', 'hinh': h, 'loai': 'tam', 'a': [round(moc[j], 3), round(moc[j + 1], 3)],
                       'b': [round(b[0], 3), round(b[1], 3)], 'nguon': 'đường ghép đọc trên tờ gốc (b3/doc_to.py)'})
    for k, t in enumerate(manh_toi(H.toi(), h)):
        o = t.pop('o'); r0, c0 = t.pop('goc')
        ra.append({'ten': f'toi-{h}-{k}', 'hinh': h, 'loai': 'toi', **t,
                   'o': [[int(r0 + r), int(c0 + c)] for r, c in zip(*np.where(o))], 'nguon': 'vùng tối tờ gốc (b3/doc_to.py)'})
    return ra, {'duong_ghep_doc_b': pk_doc, 'ranh_dai_b': [round(x, 3) for x in ranh], 'dai': dai}


if __name__ == '__main__':
    kq = {'he_toa_do': 'm · như b2/khoi.json; TOP: a = x, b = y · REAR: a = z, b = y', 'o_luoi_m': O, 'mien': MIEN, 'tam': [], 'doc': {}}
    for h in ('top', 'rear'):
        t, d = bang(h); kq['tam'] += t; kq['doc'][h] = d
        print(h, 'dải', d['ranh_dai_b'], '·', sum(x['loai'] == 'tam' for x in t), 'tấm,', sum(x['loai'] == 'toi' for x in t), 'tấm tối')
        for x in d['dai']: print('  ', x['b'], x['duong_ghep_a'])
    json.dump(kq, open(os.path.join(T, 'tam.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
