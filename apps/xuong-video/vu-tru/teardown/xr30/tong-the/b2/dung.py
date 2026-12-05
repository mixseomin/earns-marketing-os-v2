# BƯỚC 2 · DỰNG KHỐI THÔ trong Blender từ b2/khoi.py → b2/xe-khoi.blend + ảnh:
#   bong-top.png / bong-rear.png / bong-side.png (bóng đen trên trắng, chiếu thẳng — máy chấm đọc)
#   xem-iso.png / xem-side.png / xem-top.png / xem-rear.png (màu khối, cho anh xem)
# Chạy (iMac): /Applications/Blender.app/Contents/MacOS/Blender -b -P b2/dung.py
# tra-repo-ok: keo dán bpy cho bảng khối nội bộ.
import sys, os, math, importlib.util
import bpy
from mathutils import Vector, Matrix

T = os.path.dirname(os.path.abspath(__file__))
sp = importlib.util.spec_from_file_location('khoi', os.path.join(T, 'khoi.py')); KH = importlib.util.module_from_spec(sp); sp.loader.exec_module(KH)
MAU = {'trang': (0.86, 0.86, 0.84), 'xam': (0.45, 0.46, 0.48), 'den': (0.12, 0.12, 0.13), 'do': (0.8, 0.1, 0.08), 'vang': (0.95, 0.8, 0.3)}

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
mats = {}
for k, c in MAU.items():
    m = bpy.data.materials.new(k); m.diffuse_color = (*c, 1); m.use_nodes = True
    b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'); b.inputs[0].default_value = (*c, 1)
    mats[k] = m
den = bpy.data.materials.new('bong'); den.use_nodes = True; nt = den.node_tree; nt.nodes.clear()
e = nt.nodes.new('ShaderNodeEmission'); e.inputs[0].default_value = (0, 0, 0, 1)
o = nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(e.outputs[0], o.inputs[0])

for k in KH.bang():
    v, f = KH.luoi(k)
    me = bpy.data.meshes.new(k['ten']); me.from_pydata(v, [], f); me.validate(); me.update()
    ob = bpy.data.objects.new(k['ten'], me); sc.collection.objects.link(ob)
    ob['thanh_phan'] = k['thanh_phan']; ob['gan_vao'] = k['gan']['vao']
    me.materials.append(mats[k['mau']])

for ten in ('BLENDER_EEVEE_NEXT', 'BLENDER_EEVEE'):
    try: sc.render.engine = ten; break
    except TypeError: pass
sc.view_settings.view_transform = 'Standard'
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True
bg = next(n for n in w.node_tree.nodes if n.type == 'BACKGROUND'); bg.inputs[0].default_value = (1, 1, 1, 1); bg.inputs[1].default_value = 1.0
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam
cam.data.type = 'ORTHO'; cam.data.clip_end = 200
TAM = Vector((KH.L / 2, 0, KH.H / 2)); PX = 120   # px / m


def chup(ten, x, y, rong, cao, persp=None):
    x, y = Vector(x), Vector(y); z = x.cross(y)
    cam.rotation_euler = Matrix((x, y, z)).transposed().to_euler()
    cam.location = TAM + z * 30
    sc.render.resolution_x = round(rong * PX); sc.render.resolution_y = round(cao * PX)
    cam.data.ortho_scale = max(rong, cao)
    sc.render.filepath = os.path.join(T, ten); bpy.ops.render.render(write_still=True)


VIEW = {   # (trục phải của ảnh, trục lên của ảnh) theo hệ xe; khớp cách vẽ tờ gốc
    'top': ((0, 1, 0), (-1, 0, 0), 4.0, 8.6),     # nhìn từ trên, mũi lên trên, bên trái xe ở trái ảnh
    'rear': ((0, 1, 0), (0, 0, 1), 4.0, 3.6),     # đứng sau nhìn tới, bên trái xe ở trái ảnh
    'side': ((-1, 0, 0), (0, 0, 1), 8.6, 3.6),    # đứng bên PHẢI xe nhìn vào, mũi bên phải ảnh
}
# 1. ảnh màu cho người xem: Workbench có viền vật thể + hõm tối + nền xám — khối trắng trên nền trắng không đọc được (anh 06/12/2026 "ko xem nổi")
eng = sc.render.engine
sc.render.engine = 'BLENDER_WORKBENCH'; sh = sc.display.shading
sh.light = 'STUDIO'; sh.color_type = 'MATERIAL'; sh.show_object_outline = True; sh.object_outline_color = (0.05, 0.05, 0.06)
sh.show_cavity = True; sh.cavity_type = 'WORLD'; sh.show_shadows = True; sh.shadow_intensity = 0.35
sh.background_type = 'VIEWPORT'; sh.background_color = (0.62, 0.66, 0.70)
sc.render.film_transparent = False
for v, (x, y, r, c) in VIEW.items(): chup(f'xem-{v}.png', x, y, r, c)
d = Vector((-1.0, 1.15, -0.75)).normalized()   # nhìn chéo trước–phải từ trên: mũi gần máy ảnh, thấy nóc + hông + 3 bánh
xx = d.cross(Vector((0, 0, 1))).normalized(); yy = xx.cross(d)
chup('xem-iso.png', xx, yy, 10.0, 6.5)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(T, 'xe-khoi.blend'))
# 2. bóng đen cho máy chấm (EEVEE, nền trắng, vật liệu phát đen) — không đổi
sc.render.engine = eng
for ob in sc.objects:
    if ob.type == 'MESH': ob.data.materials.clear(); ob.data.materials.append(den)
bg.inputs[1].default_value = 1.0
for v, (x, y, r, c) in VIEW.items(): chup(f'bong-{v}.png', x, y, r, c)
print('xong →', T)
