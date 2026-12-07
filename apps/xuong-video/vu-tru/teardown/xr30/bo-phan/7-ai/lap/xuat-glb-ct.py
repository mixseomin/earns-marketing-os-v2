# Xuất GLB RIÊNG từng chi tiết ĐÃ ĐẠT (donk) cho ngăn Cây thiết kế worlds (tab 3D của chi tiết).
# Đạt = đúng tiêu chí scripts-khop/tien-do-donk.py: điểm ảnh tốt nhất trong hinh-donk/so-model.md ≥ 6.
# Bản dựng = chon.tot_nhat (cùng bản xuat-stl.py dùng để lắp cụm: tot/<id>/ trước, không có thì bản điểm cao nhất).
# Nạp mã bằng xuat-stl.nap (dùng lại), xuất glTF nhị phân bằng build123d (mm → m, đặt tâm hộp bao về gốc).
# Ra: ct-glb/<id>.glb + ct-glb/danh-sach.json. Chỉ dựng lại khi .py mới hơn .glb.
# Dùng: ~/.venvs/build123d/bin/python xuat-glb-ct.py [--lai]
import os, sys, re, json, glob, collections, multiprocessing as mp
L = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, L)
import chon
B = chon.B; H = chon.H; RA = os.path.join(L, 'ct-glb')

def dat():
    """id → điểm ảnh tốt nhất, chỉ các id ≥ 6 (chép đúng tien-do-donk.py)"""
    ids = {os.path.basename(p)[:-4] for p in glob.glob(os.path.join(B, '5-chi-tiet-ve', '*.png'))}
    ids = {i for i in ids if re.fullmatch(r'[a-z-]+\.\d+', i)}
    best = collections.defaultdict(int)
    for l in open(os.path.join(H, 'so-model.md')):
        m = re.match(r'\| ([a-z-]+\.\d+) \| (\w+) \|[^|]*\| (\d+) ', l)
        if m: best[m[1]] = max(best[m[1]], int(m[3]))
    return {i: best[i] for i in sorted(ids) if best.get(i, 0) >= 6}

def mot(a):
    i, py, ra = a
    try:
        import xuat_stl
        from build123d import export_gltf, Location
        h = xuat_stl.nap(py); bb = h.bounding_box()
        if max(bb.size.X, bb.size.Y, bb.size.Z) > 1e6 or bb.size.X <= 0: return i, 'hộp bao hỏng'
        c = bb.center(); h = h.moved(Location((-c.X, -c.Y, -c.Z)))
        export_gltf(h, ra, binary=True, linear_deflection=0.5, angular_deflection=0.3)
        return i, None
    except Exception as e: return i, f'lỗi: {e}'

if __name__ == '__main__':
    import importlib.util, shutil
    # xuat-stl.py có gạch nối → nạp làm module tên xuat_stl cho tiến trình con
    sp = importlib.util.spec_from_file_location('xuat_stl', os.path.join(L, 'xuat-stl.py')); sys.modules['xuat_stl'] = importlib.util.module_from_spec(sp); sp.loader.exec_module(sys.modules['xuat_stl'])
    os.makedirs(RA, exist_ok=True); lai = '--lai' in sys.argv
    b = chon.bang(); D = dat(); ds = []; ghi = {}
    for i, d in D.items():
        t = chon.tot_nhat(i, b)
        if not t: ghi[i] = dict(diem=d, loi='không tìm thấy mã bản dựng'); continue
        ra = os.path.join(RA, i + '.glb'); ghi[i] = dict(diem=d, model=t['model'], diem_ban=t['diem'], nguon=t['nguon'], py=t['py'], glb=ra)
        if lai or not os.path.exists(ra) or os.path.getmtime(ra) < os.path.getmtime(t['py']): ds.append((i, t['py'], ra))
    mp.set_start_method('fork', force=True)
    with mp.Pool(6) as p:
        for i, loi in p.imap_unordered(mot, ds):
            print(i, loi or 'ok', flush=True)
            if loi: ghi[i]['loi'] = loi; ghi[i]['glb'] = None
    for i, v in ghi.items():
        if v.get('glb') and not os.path.exists(v['glb']): v['glb'] = None
    # build123d xuất GLB không vật liệu → worlds "Ảnh thật" trắng bệch; tô màu thật theo mau.py cho bản vừa dựng
    sp2 = importlib.util.spec_from_file_location('to_mau_glb', os.path.join(L, 'to-mau-glb.py')); tm = importlib.util.module_from_spec(sp2); sp2.loader.exec_module(tm)
    for i, _, ra in ds:
        if ghi[i].get('glb'): tm.to(ra)
    json.dump(ghi, open(os.path.join(RA, 'danh-sach.json'), 'w'), ensure_ascii=False, indent=1)
    print(f"đạt {len(D)} · có GLB {sum(1 for v in ghi.values() if v.get('glb'))} · dựng lại {len(ds)}")
