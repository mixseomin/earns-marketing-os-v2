# BƯỚC 4 · CỤM BÁNH: dựng MỘT bánh mẫu theo tờ phối cảnh (b1/cat/phoi-canh.png, bánh 1 gần máy ảnh nhìn rõ nhất), nhân 6.
#   Đọc từ tờ (06/12/2026):
#     - lốp bóng (vai tròn), gai = khối LỤC GIÁC nổi xếp so le, 4 hàng ngang mặt lốp, ~20 khối mỗi vòng, vai lốp gai ôm xuống hông
#     - hông ngoài lộ một vành giữa gai và đĩa, có bu lông tròn nằm giữa các gai
#     - mặt ngoài: ĐĨA TRẮNG phẳng gần hết bánh (≈ 0,8 R) có gờ mép, vòng trong ≈ 0,4 R, LÕI TỐI ≈ 0,33 R (hoa văn đỏ = decal B5)
#     - 6 KẸP chữ nhật ôm mép đĩa (tờ thấy 4 kẹp ở nửa trông thấy → chia đều 6 quanh vòng)
#   Kích thước theo khối B2 (b2/khoi.py): Ø 1,79 · rộng lốp 0,70 · mặt ngoài cùng ở |y| = W/2 (vệt 2,84) · trục 1,3 / 6,45 / 8,5.
#   Bánh trái = bánh phải xoay 180° quanh trục đứng (không lật âm → pháp tuyến giữ đúng).
# Ra: b4/xe-banh.blend · b4/banh.json (số đo mẫu + vị trí 6 bản) · b4/xem-phoi-canh.png · b4/xem-banh.png · b4/xem-iso.png
#     b4/doi-chieu-banh.png (cùng máy ảnh khớp: cắt tờ ↔ cắt ảnh dựng quanh bánh 1 và cặp bánh sau)
# Chạy (iMac): /Applications/Blender.app/Contents/MacOS/Blender -b -P b4/banh.py
# tra-repo-ok: keo dán bpy dựng lưới thủ tục cho một mẫu bánh nội bộ.
import os, json, math, importlib.util
import bpy
from mathutils import Vector, Matrix

T = os.path.dirname(os.path.abspath(__file__)); B2 = os.path.join(T, '..', 'b2'); B3 = os.path.join(T, '..', 'b3')
sp = importlib.util.spec_from_file_location('khoi', os.path.join(B2, 'khoi.py')); KH = importlib.util.module_from_spec(sp); sp.loader.exec_module(KH)
R = KH.R_BANH; RONG = KH.RONG_BANH; NGOAI = KH.W / 2 - KH.VET / 2   # mặt ngoài cùng của bánh tính từ tâm bánh (theo trục)

# --- số mẫu (m, hệ bánh: trục = +y ra NGOÀI, gốc = tâm bánh)
CAO_GAI = 0.06                   # gai nổi khỏi lốp (tờ: khối dẹt mặt phẳng, khe hẹp)
R_LOP = R - CAO_GAI - 0.007           # mặt lốp (đỉnh vòng tròn) dưới gai
VAI = 0.17                       # bán kính vai lốp bóng
NUA = RONG / 2
SO_GAI = 16                      # gai mỗi vòng (tờ: khối to, xếp khít)
HANG = [-0.27, -0.095, 0.095, 0.27]   # vị trí 4 hàng theo bề rộng (trên mặt lốp / vai)
R_DIA = 0.76                     # đĩa trắng ≈ 0,85 R (tờ: đĩa phủ gần sát gai)
R_VONG_TRONG = (0.30, 0.37)      # vòng trong
R_LOI = 0.30                     # lõi tối
SO_KEP = 6
R_BULONG = 0.80; SO_BULONG = 8

bpy.ops.wm.open_mainfile(filepath=os.path.join(B3, 'xe-tam.blend'))
sc = bpy.context.scene


def vat_lieu(ten, c):
    m = bpy.data.materials.get(ten) or bpy.data.materials.new(ten)
    m.diffuse_color = (*c, 1); m.use_nodes = True
    b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'); b.inputs[0].default_value = (*c, 1)
    return m


VL = {'lop': vat_lieu('b4-lop', (0.30, 0.31, 0.33)), 'gai': vat_lieu('b4-gai', (0.40, 0.41, 0.43)),
      'dia': vat_lieu('trang', (0.86, 0.86, 0.84)), 'loi': vat_lieu('b4-loi', (0.10, 0.10, 0.11)),
      'kim': vat_lieu('b4-kim', (0.55, 0.56, 0.58))}


def xoay_tron(profile, n=64):
    """xoay hồ sơ [(r, y)] quanh trục y → (đỉnh, mặt); hồ sơ mở, hai đầu nằm trên trục hoặc nối vòng."""
    v, f = [], []
    for i in range(n):
        t = 2 * math.pi * i / n
        for r, y in profile: v.append((r * math.cos(t), y, r * math.sin(t)))
    m = len(profile)
    for i in range(n):
        j = (i + 1) % n
        for k in range(m - 1): f.append((i * m + k, i * m + k + 1, j * m + k + 1, j * m + k))
    return v, f


def lang_tru(day_poly, tam, n, u, w, cao, co=0.82):
    """lăng trụ từ đa giác 2D (trong mặt u,w) đặt tại `tam`, mọc theo `n` cao `cao`, mặt trên co `co` (vát gai)."""
    v = [tuple(tam + u * a + w * b) for a, b in day_poly] + [tuple(tam + n * cao + (u * a + w * b) * co) for a, b in day_poly]
    k = len(day_poly)
    f = [tuple(range(k))[::-1], tuple(range(k, 2 * k))] + [(i, (i + 1) % k, k + (i + 1) % k, k + i) for i in range(k)]
    return v, f


def tru(r, y0, y1, n=48):
    return xoay_tron([(0, y0), (r, y0), (r, y1), (0, y1)], n)


def vanh(r0, r1, y0, y1, n=64):
    return xoay_tron([(r0, y0), (r1, y0), (r1, y1), (r0, y1), (r0, y0)], n)


def hop_xoay(cx, cy, cz, sx, sy, sz, goc):   # hộp quay quanh trục y một góc
    c, s = math.cos(goc), math.sin(goc); v = []
    for dx in (-sx / 2, sx / 2):
        for dy in (-sy / 2, sy / 2):
            for dz in (-sz / 2, sz / 2):
                x, z = cx + dx, cz + dz
                v.append((x * c - z * s, cy + dy, x * s + z * c))
    f = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
    return v, f


class Gop:   # gộp nhiều mảnh lưới thành một vật mỗi vật liệu
    def __init__(s): s.v, s.f = [], []
    def them(s, vf):
        o = len(s.v); s.v += list(vf[0]); s.f += [tuple(i + o for i in x) for x in vf[1]]


# --- hồ sơ lốp bóng (r, y): từ vành trong lên vai tròn → mặt lốp → vai → hông ngoài xuống tới dưới đĩa
def ho_so_lop():
    p = [(R_DIA - 0.06, -NUA + 0.02)]
    for i in range(9):   # vai trong
        a = math.pi + math.pi / 2 * i / 8
        p.append((R_LOP - VAI - VAI * math.sin(a) * -1 * 0 + VAI * math.sin(a - math.pi) * -1 + VAI, -NUA + VAI + VAI * math.cos(a)))
    for i in range(9):   # vai ngoài
        a = math.pi / 2 * i / 8
        p.append((R_LOP - VAI + VAI * math.cos(a), NUA - VAI + VAI * math.sin(a)))
    p.append((R_DIA - 0.06, NUA - 0.02))
    return p


def diem_ho_so(y):
    """điểm + pháp tuyến (trong mặt r–y) của mặt lốp tại vị trí bề rộng y: phần thẳng ở giữa, cung vai ở hai bên."""
    if abs(y) <= NUA - VAI: return R_LOP, y, 1.0, 0.0
    s = 1 if y > 0 else -1; d = min(abs(y) - (NUA - VAI), VAI * 0.95); a = math.asin(d / VAI)
    return R_LOP - VAI + VAI * math.cos(a), s * (NUA - VAI + VAI * math.sin(a)), math.cos(a), s * math.sin(a)


def dung_banh():
    lop, gai, dia, loi, kim = Gop(), Gop(), Gop(), Gop(), Gop()
    # vỏ lốp: hồ sơ vai tròn (vẽ lại gọn cho chắc: vai trong là gương vai ngoài)
    ngoai = [(R_LOP - VAI + VAI * math.cos(math.pi / 2 * i / 10), NUA - VAI + VAI * math.sin(math.pi / 2 * i / 10)) for i in range(11)]
    trong = [(r, -y) for r, y in reversed(ngoai)]
    lop.them(xoay_tron([(R_DIA - 0.08, -NUA)] + trong + ngoai + [(R_DIA - 0.08, NUA)], 80))
    # gai lục giác: 4 hàng so le, mỗi gai nằm theo pháp tuyến mặt lốp tại đó
    luc = [(0.15 * math.cos(math.pi / 3 * k), 0.095 * math.sin(math.pi / 3 * k)) for k in range(6)]   # lục giác dẹt, dài theo vòng lăn
    so_gai = 0
    for h, yh in enumerate(HANG):
        r0, y0, nr, ny = diem_ho_so(yh)
        for i in range(SO_GAI):
            t = 2 * math.pi * (i + (0.5 if h % 2 else 0)) / SO_GAI
            ct, st = math.cos(t), math.sin(t)
            tam = Vector((r0 * ct, y0, r0 * st)); n = Vector((nr * ct, ny, nr * st)).normalized()
            u = Vector((-st, 0, ct))            # tiếp tuyến theo vòng lăn
            w = n.cross(u).normalized()         # theo bề rộng
            gai.them(lang_tru(luc, tam - n * 0.01, n, u, w, CAO_GAI + 0.01, co=0.88)); so_gai += 1
    # hông ngoài: vành lộ giữa gai và đĩa + bu lông tròn
    lop.them(vanh(R_DIA - 0.02, R_LOP - 0.06, NUA - 0.03, NUA + 0.01, 80))
    for i in range(SO_BULONG):
        t = 2 * math.pi * (i + 0.5) / SO_BULONG; c = Vector((R_BULONG * math.cos(t), 0, R_BULONG * math.sin(t)))
        kim.them(lang_tru([(0.035 * math.cos(math.pi / 4 * k), 0.035 * math.sin(math.pi / 4 * k)) for k in range(8)],
                          c + Vector((0, NUA - 0.06, 0)), Vector((0, 1, 0)), Vector((1, 0, 0)) if abs(t) > 1e-6 else Vector((1, 0, 0)), Vector((0, 0, 1)), 0.11, co=0.7))
    # đĩa trắng: gờ mép + mặt đĩa + vòng trong (nhô ra tới mặt ngoài cùng NGOAI) + lõi tối lõm
    dia.them(vanh(R_DIA - 0.05, R_DIA, NUA - 0.06, NGOAI - 0.03, 96))      # gờ mép
    dia.them(vanh(R_VONG_TRONG[1], R_DIA - 0.05, NUA - 0.04, NGOAI - 0.05, 96))   # mặt đĩa
    dia.them(vanh(R_VONG_TRONG[0], R_VONG_TRONG[1], NUA - 0.04, NGOAI, 96))      # vòng trong nhô
    loi.them(tru(R_LOI, NUA - 0.04, NGOAI - 0.035, 64))                        # lõi tối lõm
    # mặt trong: đĩa vành xám (thấy qua gầm) + đùm trong nối tay đòn
    kim.them(vanh(0.18, R_DIA - 0.06, -NUA + 0.03, -NUA + 0.07, 64))
    kim.them(tru(0.2, -NUA - 0.12, -NUA + 0.05, 24))
    # 6 kẹp ôm mép đĩa
    for i in range(SO_KEP):
        g = 2 * math.pi * i / SO_KEP + math.radians(15)
        kim.them(hop_xoay(R_DIA - 0.03, NGOAI - 0.045, 0, 0.16, 0.08, 0.15, g))
        kim.them(hop_xoay(R_DIA + 0.025, NUA - 0.01, 0, 0.05, 0.12, 0.11, g))
    return {'lop': lop, 'gai': gai, 'dia': dia, 'loi': loi, 'kim': kim}, so_gai


manh, so_gai = dung_banh()
mau = bpy.data.collections.new('banh-mau')   # bộ mẫu, không nối vào cảnh — 6 bản sao là thể hiện của nó
for k, g in manh.items():
    me = bpy.data.meshes.new(f'banh-mau-{k}'); me.from_pydata(g.v, [], g.f); me.validate(); me.update()
    for p in me.polygons: p.use_smooth = k in ('lop',)
    ob = bpy.data.objects.new(f'banh-mau-{k}', me); me.materials.append(VL[k]); mau.objects.link(ob)

# --- bỏ bánh + đùm thô B2, đặt 6 bản
for ob in list(sc.objects):
    if ob.name.startswith(('banh-', 'dum-')): bpy.data.objects.remove(ob, do_unlink=True)
ban = []
for i, x in enumerate(KH.TRUC, 1):
    for s, ten in ((-1, 't'), (1, 'p')):
        ob = bpy.data.objects.new(f'banh-{i}{ten}', None); ob.instance_type = 'COLLECTION'; ob.instance_collection = mau
        ob.location = (x, s * KH.VET / 2, R); ob.rotation_euler = (0, 0, 0 if s > 0 else math.pi)
        ob['thanh_phan'] = 'banh-1'; ob['gan_vao'] = f'giam-chan-{i}{ten}'; sc.collection.objects.link(ob)
        ban.append({'ten': ob.name, 'tam': [round(v, 3) for v in ob.location], 'xoay_do': [0, 0, 0 if s > 0 else 180],
                    'gan': {'vao': f'giam-chan-{i}{ten}', 'mat': 'đầu dưới (đùm trong)', 'diem': [x, round(s * (KH.VET / 2 - NUA - 0.12), 3), R]}})

# --- số đo mẫu (đo trên lưới thật, không lấy số khai)
vs = [Vector(v) for g in manh.values() for v in g.v]
do = {'phi_m': round(2 * max(math.hypot(v.x, v.z) for v in vs), 3),
      'rong_lop_m': round(max(v[1] for v in manh['gai'].v) - min(v[1] for v in manh['gai'].v), 3),
      'mat_ngoai_m': round(max(v.y for v in vs), 3), 'mat_ngoai_can_m': round(NGOAI, 3),
      'so_gai': so_gai, 'so_kep': SO_KEP, 'so_bulong': SO_BULONG,
      'r_dia_tren_R': round(R_DIA / R, 2), 'r_loi_tren_R': round(R_LOI / R, 2)}
hop = [Vector(v) for b in ban for v in [(b['tam'][0], b['tam'][1], b['tam'][2])]]
do['vet_ngoai_m'] = round(2 * (KH.VET / 2 + do['mat_ngoai_m']), 3); do['W_khoi_m'] = KH.W
json.dump({'mau': do, 'ban': ban, 'nguon': 'tờ phối cảnh b1/cat/phoi-canh.png (bánh 1 gần) · kích thước b2/khoi.py'},
          open(os.path.join(T, 'banh.json'), 'w'), ensure_ascii=False, indent=1)
print('mẫu bánh', do)

# --- ảnh: Workbench nền xám như B2/B3
sc.render.engine = 'BLENDER_WORKBENCH'; sh = sc.display.shading
sh.light = 'STUDIO'; sh.color_type = 'MATERIAL'; sh.show_object_outline = True; sh.object_outline_color = (0.05, 0.05, 0.06)
sh.show_cavity = True; sh.cavity_type = 'WORLD'; sh.show_shadows = True; sh.shadow_intensity = 0.35
sc.world.color = (0.62, 0.66, 0.70); sc.render.film_transparent = False
cam = sc.camera
KHUNG = json.load(open(os.path.join(B2, 'khung-chup.json'))); PX = KHUNG['PX']; TAMX = Vector(KHUNG['TAM'])


def chup(ten, x, y, rong, cao, tam=TAMX, px=PX):
    cam.data.type = 'ORTHO'; cam.data.sensor_fit = 'AUTO'
    x, y = Vector(x), Vector(y); z = x.cross(y)
    cam.rotation_euler = Matrix((x, y, z)).transposed().to_euler(); cam.location = tam + z * 30
    sc.render.resolution_x = round(rong * px); sc.render.resolution_y = round(cao * px); cam.data.ortho_scale = max(rong, cao)
    sc.render.filepath = os.path.join(T, ten); bpy.ops.render.render(write_still=True)


def chup_pc(ten):
    c = json.load(open(os.path.join(B2, 'camera-pc.json')))['cam']; W_, H_ = 1090, 572
    C, Tg, cu, f = Vector(c[:3]), Vector(c[3:6]), c[6], c[7]
    fw = (Tg - C).normalized(); r = fw.cross(Vector((0, 0, 1))).normalized(); u = r.cross(fw)
    r2 = math.cos(cu) * r + math.sin(cu) * u; u2 = -math.sin(cu) * r + math.cos(cu) * u
    cam.data.type = 'PERSP'; cam.data.sensor_fit = 'HORIZONTAL'; cam.data.sensor_width = 36; cam.data.lens = f * 36 / W_
    cam.data.shift_x = cam.data.shift_y = 0
    cam.rotation_euler = Matrix((r2, u2, -fw)).transposed().to_euler(); cam.location = C
    sc.render.resolution_x, sc.render.resolution_y = W_ * 2, H_ * 2
    sc.render.filepath = os.path.join(T, ten); bpy.ops.render.render(write_still=True)


chup_pc('xem-phoi-canh.png')
d = Vector((-1.0, 1.15, -0.75)).normalized(); xx = d.cross(Vector((0, 0, 1))).normalized(); yy = xx.cross(d)
chup('xem-iso.png', xx, yy, 11.0, 7.0)
# cận cảnh bánh 1 phải: nhìn chéo từ ngoài–trước
d = Vector((0.55, -1.0, -0.35)).normalized(); xx = d.cross(Vector((0, 0, 1))).normalized(); yy = xx.cross(d)
chup('xem-banh.png', xx, yy, 2.6, 2.4, tam=Vector((KH.TRUC[0], KH.VET / 2, R)), px=300)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(T, 'xe-banh.blend'))
print('xong →', T)

# --- đối chiếu: tờ phối cảnh ↔ ảnh dựng cùng máy ảnh, cắt quanh bánh 1 gần và cặp bánh sau (khung px tờ 1090×572)
import subprocess
subprocess.run(['python3', os.path.join(T, 'doi_chieu.py')], check=True)
