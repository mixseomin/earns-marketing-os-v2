# Bước C: ghép CẢ XE từ 19 cụm đã lắp (lap-blender.py → <cụm>.glb, hệ xe-tâm, m).
# Chi tiết nào chưa có bản dựng AI (không có trong <cụm>.glb) → giữ khối số đo cũ từ 6-khoi-3d/xe.glb (tô xám để phân biệt).
# Ra: xe-ai.glb + xe-ai.json (chi tiết nào lấy từ đâu, điểm bao nhiêu) + chup/xe-ai-<góc>.png.
# Dùng: Blender -b -P ghep-xe.py
import bpy, json, os, glob, sys
from mathutils import Vector, Matrix
L = os.path.dirname(os.path.abspath(__file__)); B = os.path.abspath(os.path.join(L, '..', '..'))
sys.path.insert(0, L); from mau import to_blender, KHOI_CU
SO = json.load(open(os.path.join(B, 'chi-tiet.json'))); CUM = sorted(k for k, v in SO.items() if isinstance(v, list)); phong = {}
# Cụm đang lắp dở (xuat-stl.py đã ghi lại <cụm>.json, lap-blender.py chưa ghi <cụm>.glb) → json thiếu 'ban_sao' → ghép ra xe hụt
# chi tiết AI mà không kêu (07/12/2026 21:53: 137 → 119). Khoá Blender không che bước xuat-stl, nên chặn ở đây: dừng hẳn, báo cụm nào.
do = [c for c in CUM if os.path.exists(os.path.join(L, f'{c}.glb')) and os.path.getmtime(os.path.join(L, f'{c}.json')) > os.path.getmtime(os.path.join(L, f'{c}.glb')) + 2]
if do: raise SystemExit(f'DỪNG: cụm đang lắp dở (json mới hơn glb): {", ".join(do)} — chờ kỹ sư lắp xong rồi ghép lại')
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
bao = {}; ai = []; co_ai = set()
for c in CUM:
    g = os.path.join(L, f'{c}.glb')
    if not os.path.exists(g): continue
    cu = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=g)
    moi = [o for o in bpy.data.objects if o not in cu and o.type == 'MESH']; ai += moi
    j = json.load(open(os.path.join(L, f'{c}.json')))
    for i, v in j['chi_tiet'].items():
        if v.get('ban_sao'):
            co_ai.add(i); bao[i] = dict(nguon='ai', model=(v.get('chon') or {}).get('model'), diem=(v.get('chon') or {}).get('diem'), ban_sao=v['ban_sao'])
    # Bánh cầu TRƯỚC to hơn (sổ khoá _banh_truoc, anh 07/12/2026): sổ lop/mam chỉ khai một bánh nhân 6 góc → phóng riêng bản ở x≈+2,7 m,
    # co đều quanh tâm trục (z 0,7) + mặt trong lốp (|y| 1,08) để lốp chỉ nở ra ngoài, không ăn vào thân.
    if c in ('lop', 'mam') and SO.get('_banh_truoc'):
        k = SO['_banh_truoc']['ti']; bpy.context.view_layer.update()
        n = 0
        for o in moi:
            p = [o.matrix_world @ Vector(q) for q in o.bound_box]; t = sum(p, Vector()) / 8
            if t.x > 1.35:
                P = Vector((2.7, 1.08 if t.y > 0 else -1.08, 0.7)); n += 1
                o.matrix_world = Matrix.Translation(P) @ Matrix.Scale(k, 4) @ Matrix.Translation(-P) @ o.matrix_world
        phong[c] = n
        print('BANH TRUOC', c, 'phóng', n, 'mảnh ×', k)
cu = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=os.path.join(B, '6-khoi-3d', 'xe.glb'))
xe = [o for o in bpy.data.objects if o not in cu and o.type == 'MESH']
xam = bpy.data.materials.new('khoi-cu'); to_blender(xam, KHOI_CU)
giu = 0
for o in xe:
    i = str(o.get('ten_goc', o.name)).split('@')[0]
    if i in co_ai: bpy.data.objects.remove(o, do_unlink=True); continue
    o.data.materials.clear(); o.data.materials.append(xam); giu += 1
    bao.setdefault(i, dict(nguon='khoi-cu'))
bpy.context.view_layer.update()
RA = os.path.join(L, 'xe-ai.glb')
bpy.ops.export_scene.gltf(filepath=RA, export_format='GLB')
# bản NHẸ cho web (worlds): giảm lưới về ~TRAN tam giác cả xe + nén Draco
TRAN = 1_500_000
tg = sum(len(o.data.polygons) for o in bpy.data.objects if o.type == 'MESH')
if tg > TRAN:
    q = TRAN / tg
    for o in [o for o in bpy.data.objects if o.type == 'MESH' and len(o.data.polygons) > 200]:
        m = o.modifiers.new('giam', 'DECIMATE'); m.ratio = q
RA_NHE = os.path.join(L, 'xe-ai-nhe.glb')
bpy.ops.export_scene.gltf(filepath=RA_NHE, export_format='GLB', export_apply=True, export_extras=True)   # nén Meshopt ở glb_cay.py _nen khi chép sang worlds (worlds chỉ đọc Meshopt, không đọc Draco)
print('TAM GIAC', tg, '→ trần', TRAN)
dem = dict(ai=sum(1 for v in bao.values() if v['nguon'] == 'ai'), khoi_cu=sum(1 for v in bao.values() if v['nguon'] == 'khoi-cu'))
json.dump(dict(glb=RA, dem=dem, banh_truoc=dict(ti=(SO.get('_banh_truoc') or {}).get('ti'), manh=phong), chi_tiet=dict(sorted(bao.items()))), open(os.path.join(L, 'xe-ai.json'), 'w'), ensure_ascii=False, indent=1)
# ---- chụp 4 góc
ms = [o for o in bpy.data.objects if o.type == 'MESH']
p = [o.matrix_world @ Vector(c) for o in ms for c in o.bound_box]
lo = Vector([min(v[k] for v in p) for k in range(3)]); hi = Vector([max(v[k] for v in p) for k in range(3)]); tc = (lo + hi) / 2; R = max(hi - lo)
sc.render.engine = 'BLENDER_WORKBENCH'; sc.display.shading.light = 'STUDIO'; sc.display.shading.color_type = 'MATERIAL'
sc.display.shading.show_cavity = True; sc.render.resolution_x, sc.render.resolution_y = 1200, 800
w = bpy.data.worlds.new('w'); sc.world = w; w.color = (1, 1, 1)
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam; cam.data.type = 'ORTHO'
os.makedirs(os.path.join(L, 'chup'), exist_ok=True)
for ten, h in (('truoc-trai', (1, 1, .55)), ('sau-phai', (-1, -1, .5)), ('ben', (0, 1, .08)), ('tren', (0.001, 0, 1))):
    h = Vector(h).normalized(); cam.location = tc + h * R * 4; cam.rotation_euler = (-h).to_track_quat('-Z', 'Y').to_euler()
    cam.data.ortho_scale = R * 1.1; cam.data.clip_end = R * 20
    sc.render.filepath = os.path.join(L, 'chup', f'xe-ai-{ten}.png'); bpy.ops.render.render(write_still=True)
print('XONG', RA, dem, 'khối cũ giữ', giu)
