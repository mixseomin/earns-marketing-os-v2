# Kiểm kê thư viện chi tiết v1 (06/12/2026): mở bo-phan/6-khoi-3d/xe.glb, mỗi khối → tên chi tiết + vị trí (@T/@TP…) + hộp bao thế giới (m).
# Dùng: Blender -b -P kiem_ke_v1.py -- <xe.glb> <ra.json>
import bpy, sys, json
from mathutils import Vector
a = sys.argv[sys.argv.index('--') + 1:]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=a[0])
ra = []
for o in bpy.context.scene.objects:
    if o.type != 'MESH': continue
    p = [o.matrix_world @ Vector(c) for c in o.bound_box]
    lo = [min(v[i] for v in p) for i in range(3)]; hi = [max(v[i] for v in p) for i in range(3)]
    ten, _, vt = o.name.partition('@')
    ra.append({'khoi': o.name, 'chi_tiet': ten, 'vi_tri': vt or None, 'dinh': len(o.data.vertices),
               'lo': [round(x, 3) for x in lo], 'hi': [round(x, 3) for x in hi]})
lo = [min(r['lo'][i] for r in ra) for i in range(3)]; hi = [max(r['hi'][i] for r in ra) for i in range(3)]
json.dump({'xe_lo': lo, 'xe_hi': hi, 'khoi': ra}, open(a[1], 'w'), ensure_ascii=False, indent=1)
print('KHOI', len(ra), 'XE', [round(h - l, 3) for l, h in zip(lo, hi)])
