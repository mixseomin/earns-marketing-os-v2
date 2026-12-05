# BƯỚC 3 · ĐẶT TẤM lên khối thô: mở b2/xe-khoi.blend, mỗi tấm trong b3/tam.json thành một tấm mỏng bám mặt thân
# (bắn tia từ phía máy ảnh của hình đó — TOP từ trên xuống, REAR từ sau tới — chỉ trúng khối THÂN, không trúng bánh),
# rồi chụp:
#   cham-top.png / cham-rear.png  (nền trắng, sáng phẳng, viền từng vật thể — máy chấm đọc đường ghép + vùng tối)
#   xem-iso.png / xem-top.png / xem-rear.png / xem-side.png  (nền xám Blender cho anh xem)
# Ra b3/xe-tam.blend + b3/vi-tri-tam.json (mỗi tấm: tâm, pháp tuyến trung bình, gắn vào khối nào).
# Chạy (iMac): /Applications/Blender.app/Contents/MacOS/Blender -b -P b3/dung.py
# tra-repo-ok: keo dán bpy cho bảng tấm nội bộ.
import os, json, math
import bpy
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree

T = os.path.dirname(os.path.abspath(__file__)); B2 = os.path.join(T, '..', 'b2')
TAM = json.load(open(os.path.join(T, 'tam.json'))); O = TAM['o_luoi_m']; MIEN = TAM['mien']
bpy.ops.wm.open_mainfile(filepath=os.path.join(B2, 'xe-khoi.blend'))
sc = bpy.context.scene; dg = bpy.context.evaluated_depsgraph_get()

THAN = ('than', 'cabin', 'mui', 'duoi')               # khối thân: tấm chỉ bám vào đây
THEM = {'top': (), 'rear': ('bp-', 'den-noc')}       # REAR vẽ bệ phóng + đèn nóc → tấm sau bám cả chúng
AN_TOP = ('bp-', 'den-noc', 'ang-ten')               # TOP tờ gốc không vẽ bệ phóng / đèn / ăng-ten → ẩn khi chấm TOP
NHO = 0.01    # chừa khe giữa hai tấm kề nhau (m): khe 2 cm ≈ 2,4 px ở 120 px/m → đọc được thành nét (6 mm < 1 px thì mất)
NOI = {'tam': 0.012, 'toi': 0.024}   # nổi khỏi mặt (m) theo hướng máy ảnh
BUOC = 0.05


def bvh_cho(h):
    ra = []
    for ob in sc.objects:
        if ob.type != 'MESH' or not (ob.name.startswith(THAN) or ob.name.startswith(THEM[h] or ('§',))): continue
        ra.append((ob.name, BVHTree.FromObject(ob, dg)))
    return ra


def ban(bv, h, a, b):
    """bắn tia từ phía máy ảnh hình h vào điểm (a, b) → (điểm trúng, pháp tuyến, tên khối) hoặc None."""
    if h == 'top': o, d = Vector((a, b, 20.0)), Vector((0, 0, -1))
    else: o, d = Vector((20.0, b, a)), Vector((-1, 0, 0))
    best = None
    for ten, t in bv:
        p, n, i, s = t.ray_cast(o, d)
        if p is not None and (best is None or s < best[3]): best = (p, n, ten, s)
    return best, d


def tam_luoi(bv, h, A, B, noi):
    """lưới điểm trên khoảng A × B → (đỉnh, mặt, pháp tuyến TB, khối gắn nhiều nhất). Bỏ ô có góc trượt thân hoặc vắt qua bậc > 0,15 m."""
    vs, idx, dem, nn = [], {}, {}, Vector()
    for i, a in enumerate(A):
        for j, b in enumerate(B):
            r, d = ban(bv, h, a, b)
            if r is None: continue
            idx[i, j] = len(vs); vs.append(r[0] - d * noi); dem[r[2]] = dem.get(r[2], 0) + 1; nn += r[1]
            idx[i, j] = (idx[i, j], r[3])
    fs = []
    for i in range(len(A) - 1):
        for j in range(len(B) - 1):
            g = [idx.get(k) for k in ((i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1))]
            if None in g: continue
            s = [x[1] for x in g]
            if max(s) - min(s) > 0.15: continue
            fs.append([x[0] for x in g])
    gan = max(dem, key=dem.get) if dem else None
    return vs, fs, (nn.normalized() if nn.length else nn), gan


def mo(lo, hi, buoc):
    n = max(1, math.ceil((hi - lo) / buoc)); return [lo + (hi - lo) * k / n for k in range(n + 1)]


mats = {k: bpy.data.materials.get(k) for k in ('trang', 'den')}
# tấm tối = nắp lõm xám đậm trên tờ gốc (độ sáng ~100–140, ngưỡng tối 95) — KHÔNG đen kịt: đen kịt che mất viền nắp
MAU_TOI = (0.03, 0.031, 0.034, 1)   # ra ~48: dưới ngưỡng tối cả hai hình (TOP 95, REAR 65), vẫn sáng hơn khe đen 0 đủ 25
toi = bpy.data.materials.new('toi'); toi.diffuse_color = MAU_TOI; toi.use_nodes = True
next(n for n in toi.node_tree.nodes if n.type == 'BSDF_PRINCIPLED').inputs[0].default_value = MAU_TOI


def bien_tam(h):
    """mọi cạnh tấm thường của hình h: (trục, vị trí m, khoảng trục kia) — để cắt khe xuyên tấm tối đúng chỗ đường ghép."""
    ra = []
    for x in TAM['tam']:
        if x['hinh'] != h or x['loai'] != 'tam': continue
        for v in x['a']: ra.append(('a', v, x['b']))
        for v in x['b']: ra.append(('b', v, x['a']))
    return ra


def tren_khe(bien, a0, a1, b0, b1):
    """ô (a0..a1 × b0..b1) có nằm vắt qua một đường ghép (± NHO) không."""
    for tr, v, k in bien:
        if tr == 'a':
            if a0 - NHO < v < a1 + NHO and k[0] < (b0 + b1) / 2 < k[1]: return True
        elif b0 - NHO < v < b1 + NHO and k[0] < (a0 + a1) / 2 < k[1]: return True
    return False
col = bpy.data.collections.new('tam'); sc.collection.children.link(col)
vi_tri = []
for h in ('top', 'rear'):
    bv = bvh_cho(h); bien = bien_tam(h)
    a_o = [MIEN[h]['a'][0] + O / 2 + k * O for k in range(round((MIEN[h]['a'][1] - MIEN[h]['a'][0]) / O))]
    b_o = [MIEN[h]['b'][0] + O / 2 + k * O for k in range(round((MIEN[h]['b'][1] - MIEN[h]['b'][0]) / O))]
    for t in (x for x in TAM['tam'] if x['hinh'] == h):
        if t['loai'] == 'tam':
            A = mo(t['a'][0] + NHO, t['a'][1] - NHO, BUOC); B = mo(t['b'][0] + NHO, t['b'][1] - NHO, BUOC)
            vs, fs, n, gan = tam_luoi(bv, h, A, B, NOI['tam'])
        else:   # tấm tối: ghép ô lưới mét của mảng tối (cạnh ô chung đỉnh)
            vs, fs, dem, ns, idx = [], [], {}, [], {}
            def dinh(r, c):
                k = (r, c)
                if k not in idx:
                    rr, d = ban(bv, h, MIEN[h]['a'][0] + r * O, MIEN[h]['b'][0] + c * O)
                    idx[k] = None if rr is None else (len(vs), rr[3])
                    if rr is not None: vs.append(rr[0] - d * NOI['toi']); dem[rr[2]] = dem.get(rr[2], 0) + 1; ns.append(rr[1])
                return idx[k]
            for r, c in t['o']:
                a0 = MIEN[h]['a'][0] + r * O; b0 = MIEN[h]['b'][0] + c * O
                if tren_khe(bien, a0, a0 + O, b0, b0 + O): continue   # chừa khe → viền nắp vẫn hiện
                g = [dinh(r + dr, c + dc) for dr, dc in ((0, 0), (1, 0), (1, 1), (0, 1))]
                if None in g or max(x[1] for x in g) - min(x[1] for x in g) > 0.15: continue
                fs.append([x[0] for x in g])
            nn = sum(ns, Vector()); n = nn.normalized() if nn.length else nn; gan = max(dem, key=dem.get) if dem else None
        if not fs: continue
        me = bpy.data.meshes.new(t['ten']); me.from_pydata(vs, [], fs); me.validate(); me.update()
        ob = bpy.data.objects.new(t['ten'], me); col.objects.link(ob)
        me.materials.append(toi if t['loai'] == 'toi' else mats['trang'])
        ob['thanh_phan'] = 'tam'; ob['gan_vao'] = gan or ''; ob['hinh'] = h
        c = sum((Vector(v) for v in vs), Vector()) / len(vs)
        vi_tri.append({'ten': t['ten'], 'hinh': h, 'loai': t['loai'], 'gan_vao': gan, 'tam_m': [round(x, 3) for x in c],
                       'phap_tuyen': [round(x, 3) for x in n], 'so_mat': len(fs)})
json.dump({'he_toa_do': 'm · như b2/khoi.json', 'tam': vi_tri}, open(os.path.join(T, 'vi-tri-tam.json'), 'w'), ensure_ascii=False, indent=1)
print('tấm đặt được', len(vi_tri), '/', len(TAM['tam']), 'thiếu', sorted({x['ten'] for x in TAM['tam']} - {x['ten'] for x in vi_tri}))

cam = sc.camera; PX = 120; TAMX = Vector((4.1, 0, 1.6))


def chup(ten, x, y, rong, cao):
    x, y = Vector(x), Vector(y); z = x.cross(y)
    cam.rotation_euler = Matrix((x, y, z)).transposed().to_euler(); cam.location = TAMX + z * 30
    sc.render.resolution_x = round(rong * PX); sc.render.resolution_y = round(cao * PX); cam.data.ortho_scale = max(rong, cao)
    sc.render.filepath = os.path.join(T, ten); bpy.ops.render.render(write_still=True)


VIEW = {'top': ((0, 1, 0), (-1, 0, 0), 4.0, 8.6), 'rear': ((0, 1, 0), (0, 0, 1), 4.0, 3.6), 'side': ((-1, 0, 0), (0, 0, 1), 8.6, 3.6)}
sc.render.engine = 'BLENDER_WORKBENCH'; sh = sc.display.shading; sc.render.film_transparent = False
sh.color_type = 'MATERIAL'; sh.show_object_outline = True; sh.object_outline_color = (0, 0, 0); sh.background_type = 'VIEWPORT'
# 1. cho máy chấm: sáng phẳng, nền trắng, không hõm / bóng — chỉ còn màu tấm + viền
sh.light = 'FLAT'; sh.show_cavity = False; sh.show_shadows = False; sc.render.film_transparent = True   # nền trong suốt → máy chấm đặt lên trắng
# thân tô đen khi chấm → khe giữa hai tấm hiện thành nét tối như đường ghép trên tờ gốc
khe = bpy.data.materials.new('khe'); khe.diffuse_color = (0, 0, 0, 1)
than_ob = [ob for ob in sc.objects if ob.type == 'MESH' and ob.name.startswith(THAN + THEM['rear'])]
# vật liệu "den" (lốp, giảm chấn…) tô cùng tông tấm tối khi chấm — tờ gốc vẽ lốp tối; xám 0,12 ra ~97, trên ngưỡng tối REAR 65
den_ob = [ob for ob in sc.objects if ob.type == 'MESH' and ob not in than_ob and any(m and m.name == 'den' for m in ob.data.materials)]
cu = {ob.name: list(ob.data.materials) for ob in than_ob + den_ob}
for ob in than_ob:
    for i in range(len(ob.data.materials)): ob.data.materials[i] = khe
for ob in den_ob:
    for i, m in enumerate(ob.data.materials):
        if m and m.name == 'den': ob.data.materials[i] = toi
for h in ('top', 'rear'):
    an = [ob for ob in sc.objects if h == 'top' and ob.name.startswith(AN_TOP)]
    for ob in an: ob.hide_render = True
    x, y, r, c = VIEW[h]; chup(f'cham-{h}.png', x, y, r, c)
    for ob in an: ob.hide_render = False
for ob in than_ob + den_ob:
    for i, m in enumerate(cu[ob.name]): ob.data.materials[i] = m
# 2. cho anh xem: như B2 (nền xám Blender, studio, hõm tối, viền)
sc.render.film_transparent = False
sh.light = 'STUDIO'; sh.show_cavity = True; sh.cavity_type = 'WORLD'; sh.show_shadows = True; sh.shadow_intensity = 0.35
sh.background_color = (0.62, 0.66, 0.70); sh.object_outline_color = (0.05, 0.05, 0.06)
for v, (x, y, r, c) in VIEW.items(): chup(f'xem-{v}.png', x, y, r, c)
d = Vector((-1.0, 1.15, -0.75)).normalized(); xx = d.cross(Vector((0, 0, 1))).normalized(); yy = xx.cross(d)
chup('xem-iso.png', xx, yy, 10.0, 6.5)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(T, 'xe-tam.blend'))
print('xong →', T)
