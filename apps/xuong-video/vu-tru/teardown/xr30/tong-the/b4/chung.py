# BƯỚC 4 · đồ dùng chung cho các cụm (den.py, ang_ten.py, cap.py, be_phong.py …): lưới thủ tục + vật liệu + chụp Workbench nền xám.
#   Nạp trong Blender:  sp = importlib.util.spec_from_file_location('chung', os.path.join(T, 'chung.py')); CH = ...; CH.khoi_tao(sc)
# tra-repo-ok: keo dán bpy nội bộ cho mẫu xr30.
import os, json, math
import bpy
from mathutils import Vector, Matrix

T = os.path.dirname(os.path.abspath(__file__)); B2 = os.path.join(T, '..', 'b2')
NEN = (0.62, 0.66, 0.70)   # nền xám (anh 06/12/2026: không nền trắng)


def vat_lieu(ten, c):
    m = bpy.data.materials.get(ten) or bpy.data.materials.new(ten)
    m.diffuse_color = (*c, 1); m.use_nodes = True
    b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'); b.inputs[0].default_value = (*c, 1)
    return m


class Gop:
    """gom nhiều mảnh (v, f) vào một lưới"""
    def __init__(s): s.v, s.f = [], []
    def them(s, vf):
        o = len(s.v); s.v += [tuple(p) for p in vf[0]]; s.f += [tuple(i + o for i in x) for x in vf[1]]


def hop(c, sx, sy, sz):
    c = Vector(c); v = [c + Vector((dx * sx / 2, dy * sy / 2, dz * sz / 2)) for dx in (-1, 1) for dy in (-1, 1) for dz in (-1, 1)]
    return v, [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]


def ong(pts, r, n=10):
    """ống tròn quét theo đường gấp khúc pts, có nắp hai đầu (2 điểm = trụ)."""
    pts = [Vector(p) for p in pts]; v, f = [], []; k = len(pts)
    for i, p in enumerate(pts):
        t = (pts[min(i + 1, k - 1)] - pts[max(i - 1, 0)]).normalized()
        ref = Vector((0, 0, 1)) if abs(t.z) < 0.9 else Vector((1, 0, 0))
        a = t.cross(ref).normalized(); b = t.cross(a)
        for j in range(n):
            g = 2 * math.pi * j / n; v.append(p + r * (math.cos(g) * a + math.sin(g) * b))
    for i in range(k - 1):
        for j in range(n): f.append((i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j))
    f += [tuple(range(n))[::-1], tuple(range((k - 1) * n, k * n))]
    return v, f


def gan_vat(ten, g, vl, coll, **thuoc_tinh):
    """g = {khoá vật liệu: Gop} → mỗi vật liệu một object; gắn thuộc tính tuỳ chọn (thanh_phan, gan_vao…)"""
    out = []
    for k, gp in g.items():
        if not gp.v: continue
        me = bpy.data.meshes.new(f'{ten}-{k}'); me.from_pydata(gp.v, [], gp.f); me.validate(); me.update()
        ob = bpy.data.objects.new(f'{ten}-{k}', me); me.materials.append(vl[k]); coll.objects.link(ob)
        for a, b in thuoc_tinh.items(): ob[a] = b
        out.append(ob)
    return out


def do_hop(obs):
    """hộp bao (m) của các object trong hệ xe"""
    vs = [o.matrix_world @ Vector(c) for o in obs for c in o.bound_box]
    return [[round(min(v[i] for v in vs), 3) for i in range(3)], [round(max(v[i] for v in vs), 3) for i in range(3)]]


class May:
    """máy chụp Workbench nền xám dùng chung cho mọi cụm"""
    def __init__(s, sc):
        s.sc = sc; sc.render.engine = 'BLENDER_WORKBENCH'; sc.world.color = NEN; s.cam = sc.camera
        s.PX = json.load(open(os.path.join(B2, 'khung-chup.json')))['PX']

    def chup(s, ten, d, rong, cao, tam, px=None):
        """ortho nhìn theo hướng d (hệ xe) vào tâm tam, khung rong × cao m"""
        d = Vector(d).normalized(); xx = d.cross(Vector((0, 0, 1))).normalized(); yy = xx.cross(d); z = xx.cross(yy)
        cam, sc = s.cam, s.sc; cam.data.type = 'ORTHO'; cam.data.sensor_fit = 'AUTO'
        cam.rotation_euler = Matrix((xx, yy, z)).transposed().to_euler(); cam.location = Vector(tam) + z * 30
        px = px or s.PX; sc.render.resolution_x = round(rong * px); sc.render.resolution_y = round(cao * px); cam.data.ortho_scale = max(rong, cao)
        sc.render.filepath = os.path.join(T, ten); bpy.ops.render.render(write_still=True)

    def chup_pc(s, ten):
        """máy lỗ kim khớp tờ phối cảnh (b2/camera-pc.json), ảnh ×2"""
        c = json.load(open(os.path.join(B2, 'camera-pc.json')))['cam']; W_, H_ = 1090, 572
        C, Tg, cu_, f = Vector(c[:3]), Vector(c[3:6]), c[6], c[7]
        fw = (Tg - C).normalized(); r = fw.cross(Vector((0, 0, 1))).normalized(); u = r.cross(fw)
        r2 = math.cos(cu_) * r + math.sin(cu_) * u; u2 = -math.sin(cu_) * r + math.cos(cu_) * u
        cam, sc = s.cam, s.sc
        cam.data.type = 'PERSP'; cam.data.sensor_fit = 'HORIZONTAL'; cam.data.sensor_width = 36; cam.data.lens = f * 36 / W_
        cam.data.shift_x = cam.data.shift_y = 0
        cam.rotation_euler = Matrix((r2, u2, -fw)).transposed().to_euler(); cam.location = C
        sc.render.resolution_x, sc.render.resolution_y = W_ * 2, H_ * 2
        sc.render.filepath = os.path.join(T, ten); bpy.ops.render.render(write_still=True)
