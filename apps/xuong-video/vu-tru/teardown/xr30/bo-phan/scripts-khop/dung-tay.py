#!/usr/bin/env python3
# Dựng + chụp chi tiết VIẾT TAY (không gọi AI): hinh-donk/<id>-<model>-anh.py → .png (chup-stl.py, 2 góc) + .kq.json đúng khuôn donk-hinh.py,
# để chấm chung bằng: donk-hinh.py <id,…> --models <model> --anh --chi-cham --cham sonnet   (bản tốt hơn tự vào tot/<id>/).
# Chạy (iMac): ~/.venvs/build123d/bin/python dung-tay.py <id1,id2,…> [--model claude]
import os, sys, json, importlib.util, subprocess, multiprocessing as mp
D = os.path.dirname(os.path.abspath(__file__)); H = os.path.join(D, 'hinh'); OUT = os.path.join(D, 'hinh-donk')
sys.path[:0] = [H, D, OUT]


def nap(p):
    s = importlib.util.spec_from_file_location(f'm{abs(hash(p))}', p); m = importlib.util.module_from_spec(s); s.loader.exec_module(m)
    r = m.hinh() if hasattr(m, 'hinh') else m.mau() if hasattr(m, 'mau') else tu_so(m, p)   # tệp gốc chỉ có hinh_khoi(h) (sổ nhiều bản): như donk-hinh.tu_so
    if isinstance(r, (tuple, list)):
        from build123d import Compound; r = Compound(children=[x for x in r if x is not None])
    from khoi_chung import lam_sach; return lam_sach(r)


def tu_so(m, p):
    from khoi_chung import nap_goc
    return [m.hinh_khoi(k) for k in nap_goc()[1][os.path.basename(p)[:-3]]['khoi']]


def truc_nhin(i):  # tệp hình gốc khai TRUC_NHIN = '-x' … → chup-stl nhìn thẳng theo đúng trục FRONT của bản vẽ (07/12/2026)
    import re
    p = os.path.join(H, f'{i}.py'); m = os.path.exists(p) and re.search(r"^TRUC_NHIN\s*=\s*'([+-][xyz])'", open(p).read(), re.M)
    return [m[1]] if m else []


def hop(s): b = s.bounding_box(); return [round(v) for v in (*b.min, *b.max)]


def mot(args):
    i, model = args; py = os.path.join(OUT, f'{i}-{model}-anh.py'); kq = {'id': i, 'model': model, 'py': py, 'png': None, 'tong_usd': 0}
    try:
        from build123d import export_stl
        s = nap(py); b = hop(s); VO = json.load(open(os.path.join(D, 'vo-bao.json'))).get(i); HB = list(VO['bao']) if VO else hop(nap(os.path.join(H, f'{i}.py')))  # chi tiết vỏ: đích = bao ngoài vo-bao.json
        stl = py[:-3] + '.stl'; png = py[:-3] + '.png'; export_stl(s, stl, tolerance=0.3, angular_tolerance=0.2)
        from khoi_chung import xuat_son; son = xuat_son(py)   # vùng sơn → ảnh chấm có màu (07/12/2026)
        subprocess.run(['/Applications/Blender.app/Contents/MacOS/Blender', '-b', '-P', os.path.join(D, 'chup-stl.py'), '--', stl, png] + truc_nhin(i), capture_output=True, env={**os.environ, 'CHUP_SON': son}); os.unlink(stl)
        for x in filter(None, son.split(';')): os.unlink(x.split('=', 1)[1])
        cg = [HB[3] - HB[0], HB[4] - HB[1], HB[5] - HB[2]]; cd = [b[3] - b[0], b[4] - b[1], b[5] - b[2]]; tam = [(HB[k] + HB[k + 3]) / 2 for k in range(3)]
        kq.update(png=png if os.path.exists(png) else None, hop=b, lech_tam=round(max(abs((b[k] + b[k + 3]) / 2 - tam[k]) for k in range(3)) / max(cg), 4),
                  ti_co=round((cd[0] * cd[1] * cd[2] / max(1, cg[0] * cg[1] * cg[2])) ** (1 / 3), 3), so_phan=len(s.solids()), tach=False)
        print(i, 'hộp', b, 'đích', HB, 'lệch tâm', kq['lech_tam'], 'tỉ cỡ', kq['ti_co'], 'phần', kq['so_phan'], flush=True)
    except Exception as e:
        import traceback; kq['loi'] = str(e)[:200]; print(i, 'LỖI', traceback.format_exc()[-800:], flush=True)
    json.dump(kq, open(py[:-3] + '.kq.json', 'w'), ensure_ascii=False, indent=1)
    return kq


if __name__ == '__main__':
    a = sys.argv[1:]; model = a[a.index('--model') + 1] if '--model' in a else 'claude'
    with mp.Pool(4) as p: p.map(mot, [(i, model) for i in a[0].split(',')])
