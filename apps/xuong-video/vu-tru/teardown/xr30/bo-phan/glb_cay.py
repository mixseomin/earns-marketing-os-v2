# Gắn GLB 3D vào nút cây thiết kế worlds (dùng chung: xuat-worlds.py khi sinh cây, lam-moi-3d-worlds.sh khi chỉ vá cây sẵn có).
#   chi tiết đã đạt donk → 7-ai/lap/ct-glb/<id>.glb (xuat-glb-ct.py)  → thu-vien/3d/xr30/ct/<id>.glb, nút có 'glb'
#   bộ phận đã lắp cụm → 7-ai/lap/<id>.glb (lap-blender.py)          → thu-vien/3d/xr30/cum/<id>.glb, nút có 'glb'
# Trả về các id đạt mà cây không có nút tương ứng (không đoán).
import os, json, shutil
DIR = os.path.dirname(os.path.abspath(__file__)); LAP = os.path.join(DIR, '7-ai', 'lap')

def _chep(src, worlds, rel):
    ra = os.path.join(worlds, rel); os.makedirs(os.path.dirname(ra), exist_ok=True)
    if not os.path.exists(ra) or os.path.getsize(ra) != os.path.getsize(src) or os.path.getmtime(ra) < os.path.getmtime(src): shutil.copyfile(src, ra)
    return rel

def gan_glb(cay, worlds):
    ds = os.path.join(LAP, 'ct-glb', 'danh-sach.json'); ct = json.load(open(ds)) if os.path.exists(ds) else {}
    co = set()
    def di(n):
        n.pop('glb', None)
        if n.get('loai') == 'chi_tiet' and (ct.get(n['id']) or {}).get('glb'):
            n['glb'] = _chep(ct[n['id']]['glb'], worlds, f"3d/xr30/ct/{n['id']}.glb"); co.add(n['id'])
        elif n.get('loai') == 'bo_phan' and os.path.exists(os.path.join(LAP, f"{n['id']}.glb")):
            n['glb'] = _chep(os.path.join(LAP, f"{n['id']}.glb"), worlds, f"3d/xr30/cum/{n['id']}.glb")
        for c in n.get('con', []): di(c)
    di(cay)
    return sorted(i for i, v in ct.items() if v.get('glb') and i not in co)

if __name__ == '__main__':   # vá cây đã có: python3 glb_cay.py <thu-vien>
    import sys
    tv = sys.argv[1]; p = os.path.join(tv, 'cay', 'xe-scorpion-xr30.json'); d = json.load(open(p))
    lech = gan_glb(d['cay'], tv); json.dump(d, open(p, 'w'), ensure_ascii=False, indent=1)
    n = {'ct': 0, 'bp': 0}
    def dem(x):
        if x.get('glb'): n['ct' if x['loai'] == 'chi_tiet' else 'bp'] += 1
        for c in x.get('con', []): dem(c)
    dem(d['cay']); print(f"gắn GLB: {n['ct']} chi tiết · {n['bp']} cụm · id không khớp: {', '.join(lech) or 'không'}")
