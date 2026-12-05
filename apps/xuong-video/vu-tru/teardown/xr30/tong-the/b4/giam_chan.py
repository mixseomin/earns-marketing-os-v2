# BƯỚC 4 · CỤM GIẢM CHẤN: thay 12 trụ thô B2 (giam-chan-* / tay-duoi-*) bằng coilover + tay đòn thủ tục, dựng trên b4/xe-banh.blend.
#   Đọc từ tờ phối cảnh (b1/cat/phoi-canh.png, 06/12/2026):
#     - mỗi bánh một CẶP coilover đứng sát nhau, nằm phía bánh hướng vào giữa xe (bánh 1: sau bánh · bánh 2: trước bánh)
#       → bánh 3 lấy theo bánh 2 (phía trước, đối xứng chỗ khuất theo luật anh chốt)
#     - coilover: lò xo ĐỎ quấn giữa, ống dưới tối, nắp trên xám to có gờ, mắt treo hai đầu; nằm DƯỚI mép hông thân, ngang nóc lốp,
#       khuất sau lốp, đỉnh nghiêng vào trong
#     - dưới: tay đòn xám chữ V từ đáy thân ra đùm trong + đòn gánh nối chân hai coilover qua đùm
#   Ràng buộc đo trên khối (b4/xe-banh.blend): hông thân |y| 1,01 (trước z ≥ 1,35 · sau z ≥ 1,72, loe 1,31 từ z 1,95),
#     đáy thân |y| ≤ 0,72, lõi sau |y| 0,81, mặt trong bánh |y| 1,07 → coilover nằm TRONG mặt bánh: chân |y| 0,98 z 0,72 (đòn gánh qua đùm),
#     đỉnh |y| 0,91 treo dưới mép hông (trước z 1,33 · sau z 1,70 trong khe lõi 0,81 ↔ hông 1,01).
#   Trái = phải lật y (dựng theo tham số s, không lật lưới → pháp tuyến đúng).
# Ra: b4/xe-giam-chan.blend · b4/giam-chan.json · b4/xem-giam-chan.png · b4/xem-phoi-canh-gc.png · b4/doi-chieu-giam-chan.png
# Chạy (iMac): /Applications/Blender.app/Contents/MacOS/Blender -b -P b4/giam_chan.py
# tra-repo-ok: keo dán bpy dựng lưới thủ tục cho cụm giảm chấn nội bộ.
import os, json, math, importlib.util, subprocess
import bpy
from mathutils import Vector, Matrix

T = os.path.dirname(os.path.abspath(__file__)); B2 = os.path.join(T, '..', 'b2')
sp = importlib.util.spec_from_file_location('khoi', os.path.join(B2, 'khoi.py')); KH = importlib.util.module_from_spec(sp); sp.loader.exec_module(KH)
R = KH.R_BANH

# --- số mẫu coilover (m, hệ cục bộ: trục +z từ mắt dưới lên mắt trên)
CO = dict(r_mat=0.05, r_ong=0.055, r_ty=0.028, r_nap=0.085, r_go=0.095, r_de=0.118,
          r_xoan=0.098, r_day=0.021, vong=6, xoan=(0.21, 0.61))
# đặt cặp: lệch dọc trục so với tâm bánh (chân / đỉnh) — phía hướng vào giữa xe
CAP = [(0.75, 0.75), (1.00, 1.00)]
Y_CHAN, Y_DINH, Z_CHAN = 0.98, 0.91, 0.72
Z_DINH_TRUOC, Z_DINH_SAU = 1.33, 1.70   # dưới mép hông: trước z 1,35 · sau z 1,72

bpy.ops.wm.open_mainfile(filepath=os.path.join(T, 'xe-banh.blend'))
sc = bpy.context.scene


def vat_lieu(ten, c):
    m = bpy.data.materials.get(ten) or bpy.data.materials.new(ten)
    m.diffuse_color = (*c, 1); m.use_nodes = True
    b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'); b.inputs[0].default_value = (*c, 1)
    return m


VL = {'xoan': vat_lieu('b4-xoan-do', (0.78, 0.08, 0.06)), 'ong': vat_lieu('b4-loi', (0.10, 0.10, 0.11)),
      'kim': vat_lieu('b4-kim', (0.55, 0.56, 0.58)), 'don': vat_lieu('b4-don', (0.42, 0.43, 0.45))}


class Gop:
    def __init__(s): s.v, s.f = [], []
    def them(s, vf):
        o = len(s.v); s.v += [tuple(p) for p in vf[0]]; s.f += [tuple(i + o for i in x) for x in vf[1]]


def tru_z(r, z0, z1, n=24):
    v = [(r * math.cos(2 * math.pi * i / n), r * math.sin(2 * math.pi * i / n), z) for z in (z0, z1) for i in range(n)]
    f = [tuple(range(n))[::-1], tuple(range(n, 2 * n))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
    return v, f


def ong(pts, r, n=10):
    """ống tròn quét theo đường gấp khúc pts (Vector), có nắp hai đầu."""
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


def hop(c, sx, sy, sz):
    c = Vector(c); v = [c + Vector((dx * sx / 2, dy * sy / 2, dz * sz / 2)) for dx in (-1, 1) for dy in (-1, 1) for dz in (-1, 1)]
    return v, [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]


def dung_coilover(L):
    """một coilover dài L dọc +z cục bộ → {vật liệu: Gop}"""
    g = {k: Gop() for k in VL}
    for z in (0, L):   # mắt treo: ống ngang theo x cục bộ
        g['kim'].them(ong([Vector((-0.045, 0, z)), Vector((0.045, 0, z))], CO['r_mat'], 16))
    g['ong'].them(tru_z(CO['r_ong'], 0.04, 0.5 * L))
    g['kim'].them(tru_z(CO['r_ty'], 0.49 * L, 0.62 * L, 16))
    g['kim'].them(tru_z(CO['r_nap'], 0.61 * L, L - 0.04))
    for q in (0.68, 0.76, 0.84):   # gờ nắp trên
        g['kim'].them(tru_z(CO['r_go'], q * L, q * L + 0.022))
    for q in CO['xoan']:   # đế lò xo
        g['kim'].them(tru_z(CO['r_de'], q * L - 0.015, q * L + 0.012))
    z0, z1 = CO['xoan'][0] * L + 0.02, CO['xoan'][1] * L - 0.02; m = 24 * CO['vong']
    g['xoan'].them(ong([Vector((CO['r_xoan'] * math.cos(2 * math.pi * CO['vong'] * i / m), CO['r_xoan'] * math.sin(2 * math.pi * CO['vong'] * i / m),
                                z0 + (z1 - z0) * i / m)) for i in range(m + 1)], CO['r_day'], 8))
    return g


def gan_vat(ten, g, coll):
    out = []
    for k, gp in g.items():
        if not gp.v: continue
        me = bpy.data.meshes.new(f'{ten}-{k}'); me.from_pydata(gp.v, [], gp.f); me.validate(); me.update()
        if k in ('xoan',):
            for p in me.polygons: p.use_smooth = True
        ob = bpy.data.objects.new(f'{ten}-{k}', me); me.materials.append(VL[k]); coll.objects.link(ob); out.append(ob)
    return out


# --- bỏ trụ thô B2
cu = [ob.name for ob in sc.objects if ob.name.startswith(('giam-chan-', 'tay-duoi-'))]
for n in cu: bpy.data.objects.remove(bpy.data.objects[n], do_unlink=True)
print('bỏ khối thô B2:', len(cu))

GOC = bpy.data.collections.new('giam-chan'); sc.collection.children.link(GOC)
mau_cache = {}; ds = []; tay = []
X_GIUA = sum(KH.TRUC) / len(KH.TRUC)
for i, x in enumerate(KH.TRUC, 1):
    huong = 1 if x < X_GIUA else -1          # phía hướng vào giữa xe
    for s, ts in ((-1, 't'), (1, 'p')):
        chan = []
        for j, (dc, dd) in enumerate(CAP, 1):
            xd = x + huong * dd
            zd = Z_DINH_SAU if xd > 5.6 else Z_DINH_TRUOC
            p0 = Vector((x + huong * dc, s * Y_CHAN, Z_CHAN)); p1 = Vector((xd, s * Y_DINH, zd))
            L = round((p1 - p0).length, 3)
            if L not in mau_cache:   # mẫu theo chiều dài (trước / sau) — các bản cùng L dùng chung lưới
                c = bpy.data.collections.new(f'coilover-mau-L{L}')
                gan_vat(f'coilover-mau-L{L}', dung_coilover(L), c); mau_cache[L] = c
            d = (p1 - p0).normalized()
            q = Vector((0, 0, 1)).rotation_difference(d)
            ob = bpy.data.objects.new(f'giam-chan-{i}{ts}-{j}', None); ob.instance_type = 'COLLECTION'; ob.instance_collection = mau_cache[L]
            ob.location = p0; ob.rotation_mode = 'QUATERNION'; ob.rotation_quaternion = q; GOC.objects.link(ob)
            ob['thanh_phan'] = 'giam-chan'; ob['gan_vao'] = f'than-hong-{ts}'
            e = q.to_euler()
            ds.append({'ten': ob.name, 'tam': [round(v, 3) for v in (p0 + p1) / 2], 'dai_m': L,
                       'xoay_do': [round(math.degrees(a), 1) for a in e],
                       'gan': {'vao': f'than-hong-{ts}', 'mat': 'giá treo hông (đỉnh)', 'diem': [round(v, 3) for v in p1]},
                       'gan_duoi': {'vao': f'tay-don-{i}{ts}', 'mat': 'mắt đòn gánh (chân)', 'diem': [round(v, 3) for v in p0]}})
            chan.append((p0, p1))
        # tay đòn + đòn gánh + giá treo (dựng thẳng trong hệ xe)
        g = {k: Gop() for k in VL}
        hub = Vector((x, s * 0.98, R))
        g['don'].them(ong([chan[0][0], hub, chan[1][0]], 0.045, 10))                         # đòn gánh: chân 2 coilover ↔ đùm
        a0, a1, dinh = Vector((x - 0.42, s * 0.68, 1.02)), Vector((x + 0.42, s * 0.68, 1.02)), Vector((x, s * 0.96, 0.82))
        g['don'].them(ong([a0, dinh, a1], 0.04, 10))                                         # tay đòn chữ V dưới
        g['kim'].them(ong([Vector((x, s * 0.9, R)), Vector((x, s * 1.0, R))], 0.11, 16))    # khớp đùm
        for p0, p1 in chan:   # giá treo đỉnh: bám mép dưới hông thân
            g['don'].them(hop((p1.x, s * 0.91, p1.z + 0.05), 0.16, 0.18, 0.1))
        for o in gan_vat(f'tay-don-{i}{ts}', g, GOC):
            o['thanh_phan'] = 'giam-chan'; o['gan_vao'] = 'than-day'
        tay.append({'ten': f'tay-don-{i}{ts}', 'tam': [x, round(s * 0.82, 3), round((R + 1.02) / 2, 3)], 'xoay_do': [0, 0, 0],
                    'gan': {'vao': 'than-day', 'mat': 'đáy ' + ('trái' if s < 0 else 'phải'), 'diem': [x, round(s * 0.68, 3), 1.02]},
                    'gan_ngoai': {'vao': f'banh-{i}{ts}', 'mat': 'đùm trong', 'diem': [x, round(s * 0.98, 3), R]}})

# --- đo trên lưới thật
mau_do = {}
for L, c in mau_cache.items():
    vs = [Vector(v.co) for o in c.objects for v in o.data.vertices]
    mau_do[f'L{L}'] = {'dai_m': round(max(v.z for v in vs) - min(v.z for v in vs), 3),
                       'phi_lon_nhat_m': round(2 * max(math.hypot(v.x, v.y) for v in vs), 3), 'vong_xoan': CO['vong']}
json.dump({'mau': mau_do, 'so_coilover': len(ds), 'coilover': ds, 'tay_don': tay, 'thong_so': CO, 'cap_lech_m': CAP,
           'nguon': 'tờ phối cảnh b1/cat/phoi-canh.png (sau bánh 1, trước bánh 2) · khe hông thân ↔ bánh đo trên b4/xe-banh.blend'},
          open(os.path.join(T, 'giam-chan.json'), 'w'), ensure_ascii=False, indent=1)
print('coilover', len(ds), mau_do)

# --- ảnh (Workbench nền xám, cùng khung với banh.py)
sh = sc.display.shading; sc.render.engine = 'BLENDER_WORKBENCH'; sc.world.color = (0.62, 0.66, 0.70)
cam = sc.camera
KHUNG = json.load(open(os.path.join(B2, 'khung-chup.json'))); PX = KHUNG['PX']


def chup(ten, x, y, rong, cao, tam, px=PX):
    cam.data.type = 'ORTHO'; cam.data.sensor_fit = 'AUTO'
    x, y = Vector(x), Vector(y); z = x.cross(y)
    cam.rotation_euler = Matrix((x, y, z)).transposed().to_euler(); cam.location = tam + z * 30
    sc.render.resolution_x = round(rong * px); sc.render.resolution_y = round(cao * px); cam.data.ortho_scale = max(rong, cao)
    sc.render.filepath = os.path.join(T, ten); bpy.ops.render.render(write_still=True)


def chup_pc(ten):
    c = json.load(open(os.path.join(B2, 'camera-pc.json')))['cam']; W_, H_ = 1090, 572
    C, Tg, cu_, f = Vector(c[:3]), Vector(c[3:6]), c[6], c[7]
    fw = (Tg - C).normalized(); r = fw.cross(Vector((0, 0, 1))).normalized(); u = r.cross(fw)
    r2 = math.cos(cu_) * r + math.sin(cu_) * u; u2 = -math.sin(cu_) * r + math.cos(cu_) * u
    cam.data.type = 'PERSP'; cam.data.sensor_fit = 'HORIZONTAL'; cam.data.sensor_width = 36; cam.data.lens = f * 36 / W_
    cam.data.shift_x = cam.data.shift_y = 0
    cam.rotation_euler = Matrix((r2, u2, -fw)).transposed().to_euler(); cam.location = C
    sc.render.resolution_x, sc.render.resolution_y = W_ * 2, H_ * 2
    sc.render.filepath = os.path.join(T, ten); bpy.ops.render.render(write_still=True)


chup_pc('xem-phoi-canh-gc.png')
# cận cảnh giữa bánh 1 và 2 bên trái (phía máy ảnh tờ), nhìn chéo từ ngoài–trên
d = Vector((0.35, 1.0, -0.45)).normalized(); xx = d.cross(Vector((0, 0, 1))).normalized(); yy = xx.cross(d)
chup('xem-giam-chan.png', xx, yy, 6.4, 3.4, tam=Vector((3.9, -1.2, 1.3)), px=220)
# cận một cặp, ẩn bánh để thấy rõ
for ob in sc.objects:
    if ob.name.startswith('banh-'): ob.hide_render = True
chup('xem-giam-chan-tran.png', xx, yy, 2.6, 2.2, tam=Vector((1.3 + 0.75, -0.95, 1.05)), px=360)
for ob in sc.objects:
    if ob.name.startswith('banh-'): ob.hide_render = False
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(T, 'xe-giam-chan.blend'))
subprocess.run(['python3', os.path.join(T, 'doi_chieu.py'), 'xem-phoi-canh-gc.png', 'doi-chieu-giam-chan.png', 'gc'], check=True)
print('xong →', T)
