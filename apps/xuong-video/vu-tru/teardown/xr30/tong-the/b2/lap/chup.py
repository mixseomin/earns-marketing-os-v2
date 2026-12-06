# Chụp bản LẮP hiện tại (06/12/2026): ghép chi tiết vào điểm gắn khung.json rồi render 3 góc (phối cảnh, trên, sau) — không chồng bóng.
# Chi tiết đã nộp ở lap/kho/<loại>.glb thì dùng; chưa có thì lấy TẠM từ thư viện v1 (cụm bánh = lop+mam @T co theo phiếu; bệ tên lửa = ong-phong co theo khung),
# thân lấy từ lap/kho/than.glb (dung/than.py); chỉ khi chưa có kho mới dùng thân v1 đổi trục.
# Hệ bản vẽ: x từ mũi về đuôi, y+ bên phải, z lên (tay phải). v1: x_bv = (4,15 − x)·8,2/8,3; y_bv = −y.
# Dùng: Blender -b -P chup.py -- <xr30 gốc>  → lap/chup/{phoi-canh,tren,sau}.png + lap/chup/lap.jpg (ghép 3 góc + ảnh gốc)
import bpy, sys, json, os, math
from mathutils import Vector, Matrix
X = sys.argv[sys.argv.index('--') + 1]; L = f'{X}/tong-the/b2/lap'
kh = json.load(open(f'{L}/khung.json')); gan = kh['diem_gan']; ph = json.load(open(f'{L}/phieu/cum-banh.json'))
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=f'{X}/bo-phan/6-khoi-3d/xe.glb')
ms = [o for o in bpy.context.scene.objects if o.type == 'MESH']
for o in ms: o.select_set(True)
bpy.context.view_layer.objects.active = ms[0]; bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
nhom = lambda f: [o for o in bpy.context.scene.objects if o.type == 'MESH' and '#' not in o.name and f(o.name.split('@')[0].split('.')[0], o.name.split('@')[-1])]
def hop(os_):
    p = [o.matrix_world @ Vector(c) for o in os_ for c in o.bound_box]
    return Vector([min(v[i] for v in p) for i in range(3)]), Vector([max(v[i] for v in p) for i in range(3)])
V1 = Matrix(((-8.2 / 8.3, 0, 0, 4.15 * 8.2 / 8.3), (0, -1, 0, 0), (0, 0, 1, 0), (0, 0, 0, 1)))  # v1 → bản vẽ
def bo(os_):
    for o in os_: bpy.data.objects.remove(o, do_unlink=True)
def nhan(os_, tam_v1, M_local, dich):
    # bản sao: dời tâm v1 về gốc → ma trận cục bộ → đặt tại điểm gắn (hệ bản vẽ)
    for o in os_:
        c = o.copy(); c.data = o.data.copy(); c.name = o.name + '#'; bpy.context.scene.collection.objects.link(c)
        c.matrix_world = Matrix.Translation(Vector(dich)) @ M_local @ Matrix.Translation(-tam_v1)
# --- cụm bánh
kk, kt = ph['dich']['he_so']['kinh'], ph['dich']['he_so']['truc']
mau = nhom(lambda b, v: b in ('lop', 'mam') and v == 'T'); lo, hi = hop(mau); tam = (lo + hi) / 2
kho_banh = f'{L}/kho/cum-banh.glb'
co_kho = os.path.exists(kho_banh)
if not co_kho:
    for g in gan:
        if g['loai'] != 'cum-banh': continue
        s = -1 if g['ten'].endswith('t') else 1   # v1 mặt ngoài +y (trái) → bản vẽ trái −y
        nhan(mau, tam, Matrix(((-kk, 0, 0, 0), (0, s * kt, 0, 0), (0, 0, kk, 0), (0, 0, 0, 1))), g['tam'])
bo(nhom(lambda b, v: b in ('lop', 'mam')))
# --- bệ tên lửa
tl = [g for g in gan if g['ten'] == 'ten-lua'][0]; op = nhom(lambda b, v: b == 'ong-phong')
if op:
    lo, hi = hop(op); c = tl['co']
    nhan(op, (lo + hi) / 2, Matrix(((-8.2 / 8.3, 0, 0, 0), (0, -c['rong'], 0, 0), (0, 0, c['cao'], 0), (0, 0, 0, 1))), tl['tam']); bo(op)
# --- thân: kho/than.glb (gốc = điểm gắn 'than', lắp không xoay) thay toàn bộ khối thân v1; chưa có kho thì lấy v1 đổi trục
kho_than = f'{L}/kho/than.glb'
if os.path.exists(kho_than):
    bo(nhom(lambda b, v: True))
    cu = set(bpy.context.scene.objects); bpy.ops.import_scene.gltf(filepath=kho_than)
    g_than = [g for g in gan if g['ten'] == 'than'][0]
    for o in [o for o in bpy.context.scene.objects if o not in cu and o.parent is None]:
        o.matrix_world = Matrix.Translation(Vector(g_than['tam'])) @ o.matrix_world
else:
    for o in nhom(lambda b, v: True): o.matrix_world = V1 @ o.matrix_world
# --- cụm bánh từ kho (gốc chi tiết: tâm trục, X = trục quay, mặt ngoài +X) → quay về điểm gắn: mặt ngoài ra phía ngoài xe
if co_kho:
    cu = set(bpy.context.scene.objects); bpy.ops.import_scene.gltf(filepath=kho_banh)
    nhap = [o for o in bpy.context.scene.objects if o not in cu]; moi = [o for o in nhap if o.type == 'MESH']
    for g in gan:
        if g['loai'] != 'cum-banh': continue
        s = -1 if g['ten'].endswith('t') else 1   # bánh trái (t): mặt ngoài −y; phải (p): +y
        M = Matrix(((0, -s, 0, 0), (s, 0, 0, 0), (0, 0, 1, 0), (0, 0, 0, 1)))
        for o in moi:
            c = o.copy(); c.name = o.name + '#'; c.parent = None; bpy.context.scene.collection.objects.link(c)
            c.matrix_world = Matrix.Translation(Vector(g['tam'])) @ M @ o.matrix_world
    for o in nhap: bpy.data.objects.remove(o, do_unlink=True)
# --- render
sc = bpy.context.scene; sc.render.engine = 'BLENDER_WORKBENCH'; sc.render.resolution_x, sc.render.resolution_y = 1200, 900
sh = sc.display.shading; sh.light = 'STUDIO'; sh.color_type = 'MATERIAL'; sh.show_cavity = True; sh.show_object_outline = True
sc.world = bpy.data.worlds.new('w'); sc.world.color = (1, 1, 1)
lo, hi = hop([o for o in sc.objects if o.type == 'MESH']); C = (lo + hi) / 2; R = (hi - lo).length
def cam(ten, vi, ortho=None):
    cd = bpy.data.cameras.new(ten); o = bpy.data.objects.new(ten, cd); sc.collection.objects.link(o)
    o.location = C + Vector(vi) * R; d = C - o.location; o.rotation_euler = d.to_track_quat('-Z', 'Y' if abs(d.normalized().z) < .99 else 'X').to_euler()
    if ortho: cd.type = 'ORTHO'; cd.ortho_scale = ortho
    cd.clip_end = 100; sc.camera = o; sc.render.filepath = f'{L}/chup/{ten}.png'; bpy.ops.render.render(write_still=True)
cam('phoi-canh', (-1.0, -0.9, 0.6))          # trước-trái, trên cao
cam('tren', (0, 0, 2), ortho=max(hi.x - lo.x, hi.y - lo.y) * 1.1)
cam('sau', (2, 0, 0), ortho=max(hi.y - lo.y, hi.z - lo.z) * 1.15)
print('HOP', [round(v, 3) for v in lo], [round(v, 3) for v in hi])
