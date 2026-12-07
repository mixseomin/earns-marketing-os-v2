# Tô màu thật (mau.py) lên các GLB đã dựng mà KHÔNG dựng lại: sửa baseColorFactor / metallic / roughness ngay trong khối JSON
# của GLB theo tên vật liệu (lap-blender đặt tên vật liệu = mã chi tiết, ghep-xe giữ tên, có thể thêm đuôi .001).
# Dùng: python3 to-mau-glb.py [tệp.glb ...]   (không tham số = mọi *.glb cạnh tệp này + ct-glb/*.glb)
import glob, json, os, struct, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from mau import vl, vat_lieu_cua, KHOI_CU


def to(f):
    d = open(f, 'rb').read()
    n = struct.unpack('<I', d[12:16])[0]; j = json.loads(d[20:20 + n]); bin_ = d[20 + n:]
    dem = {}
    # GLB chi tiết riêng (xuat-glb-ct.py, build123d) không có vật liệu nào → thêm một vật liệu tên = mã chi tiết lấy từ tên tệp, gán mọi lưới
    ma = os.path.basename(f)[:-4]
    if not j.get('materials') and vat_lieu_cua(ma):
        j['materials'] = [dict(name=ma)]
        for me in j.get('meshes', []):
            for p in me.get('primitives', []): p['material'] = 0
    for m in j.get('materials', []):
        ten = vat_lieu_cua(m.get('name')) or (KHOI_CU if m.get('name', '').startswith('khoi-cu') else None) or vat_lieu_cua(ma)   # tệp một chi tiết: vật liệu tên lạ theo mã tệp
        if not ten: continue
        rgba, me, ro = vl(ten); p = m.setdefault('pbrMetallicRoughness', {})
        p['baseColorFactor'] = list(rgba); p['metallicFactor'] = me; p['roughnessFactor'] = ro
        dem[ten] = dem.get(ten, 0) + 1
    s = json.dumps(j, separators=(',', ':')).encode(); s += b' ' * (-len(s) % 4)
    ra = struct.pack('<III', 0x46546C67, 2, 12 + 8 + len(s) + len(bin_)) + struct.pack('<II', len(s), 0x4E4F534A) + s + bin_
    open(f + '.tam', 'wb').write(ra); os.replace(f + '.tam', f)
    return len(j.get('materials', [])), dem


if __name__ == '__main__':
    L = os.path.dirname(os.path.abspath(__file__))
    ds = sys.argv[1:] or sorted(glob.glob(os.path.join(L, '*.glb')) + glob.glob(os.path.join(L, 'ct-glb', '*.glb')))
    for f in ds:
        tong, dem = to(f)
        print(f'{os.path.basename(f):18} {sum(dem.values()):4}/{tong} vật liệu tô ·', ', '.join(f'{k} {v}' for k, v in sorted(dem.items())))
