# Dựng THÂN XE từ phiếu lap/phieu/than.json (06/12/2026) — thư viện chi tiết thật, không mượn khối v1.
# Mỗi chi tiết = một object (tên = mã chi tiết). Dựng trong hệ bản vẽ (x mũi → đuôi, y+ phải, z lên) rồi dời gốc về điểm gắn 'than'
# (khung.json: tâm [4.1, 0, 0] = giữa chiều dài, tim xe, mặt đất) — lắp không xoay.
# Hình thân đo từ mặt nạ bản vẽ (vong/module/mat-na/than-{top,rear}.png): nửa rộng vỏ trên theo x (bảng W), nóc 2,138, thùng dưới
# kẹp giữa hai hàng bánh (±1,05, bánh trong nhất mép −1,29). Càng + giảm xóc nối thẳng vào khớp cầu trụ đứng của cụm bánh (kho/cum-banh.glb),
# nên trước khi xuất máy đặt 6 cụm bánh vào chỗ rồi kiểm giao khối tam giác thân × bánh và thân × thân — phải bằng 0.
# Dùng: Blender -b -P than.py -- <thư mục lap>  → kho/than.glb + kho/than.json + kho/than-{lap,duoi}.png + kho/chi-tiet-than/*.png
import bpy, bmesh, sys, json, math, os
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree
L = sys.argv[sys.argv.index('--') + 1]
kh = json.load(open(f'{L}/khung.json')); gan = {g['ten']: g for g in kh['diem_gan']}
GOC = Vector(gan['than']['tam'])
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
goc = bpy.data.objects.new('than', None); sc.collection.objects.link(goc)
MAU = {'trang': (0.86, 0.87, 0.88), 'xam': (0.45, 0.47, 0.5), 'thep': (0.3, 0.31, 0.33), 'do': (0.8, 0.06, 0.05),
       'den': (0.03, 0.03, 0.035), 'vang': (0.95, 0.7, 0.15), 'kinh': (0.16, 0.22, 0.27)}
def vat(ten):
    m = bpy.data.materials.get(ten)
    if not m:
        m = bpy.data.materials.new(ten); m.use_nodes = True; c = MAU[ten]
        next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED').inputs['Base Color'].default_value = (*c, 1)
        m.diffuse_color = (*c, 1)
    return m
def xong(bm, ten, mau, vn):
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(ten); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(ten, me); o.parent = goc; o['vn'] = vn; me.materials.append(vat(mau)); sc.collection.objects.link(o)
    return o

# --- khối hình học (hệ bản vẽ)
def loft(bm, vong):
    """Nối các vòng kín cùng số đỉnh (list Vector) thành vỏ kín, bịt hai đầu."""
    vs = [[bm.verts.new(p) for p in v] for v in vong]; m = len(vs[0])
    for A, B in zip(vs, vs[1:]):
        for j in range(m): bm.faces.new((A[j], A[(j + 1) % m], B[(j + 1) % m], B[j]))
    bm.faces.new(vs[0]); bm.faces.new(vs[-1][::-1])
def lang_tru_x(bm, yz, x0, x1): loft(bm, [[Vector((x0, y, z)) for y, z in yz], [Vector((x1, y, z)) for y, z in yz]])
def hop(bm, a, b):
    g = bmesh.ops.create_cube(bm, size=1.0)['verts']; c = [(a[i] + b[i]) / 2 for i in range(3)]; d = [b[i] - a[i] for i in range(3)]
    bmesh.ops.transform(bm, matrix=Matrix.Translation(c) @ Matrix.Diagonal((*d, 1)), verts=g)
def ong(bm, a, b, r, n=16):
    a, b = Vector(a), Vector(b); d = b - a
    g = bmesh.ops.create_cone(bm, cap_ends=True, segments=n, radius1=r, radius2=r, depth=d.length)['verts']
    bmesh.ops.transform(bm, matrix=Matrix.Translation((a + b) / 2) @ d.to_track_quat('Z', 'Y').to_matrix().to_4x4(), verts=g)
def cau(bm, c, r):
    g = bmesh.ops.create_uvsphere(bm, u_segments=20, v_segments=10, radius=r)['verts']; bmesh.ops.translate(bm, vec=c, verts=g)
def ong_xoan(bm, c, r, z0, z1, vong, rt, n=8, k=14):
    """Lò xo: ống tiết diện rt quấn quanh trục đứng tại c (x, y), bán kính r, từ z0 tới z1."""
    N = int(vong * k); diem = [Vector((c[0] + r * math.cos(2 * math.pi * i / k), c[1] + r * math.sin(2 * math.pi * i / k), z0 + (z1 - z0) * i / N)) for i in range(N + 1)]
    vong_ = []
    for i, p in enumerate(diem):
        t = (diem[min(i + 1, N)] - diem[max(i - 1, 0)]).normalized(); u = t.cross(Vector((0, 0, 1))).normalized(); v = t.cross(u)
        vong_.append([p + rt * (u * math.cos(2 * math.pi * j / n) + v * math.sin(2 * math.pi * j / n)) for j in range(n)])
    loft(bm, vong_)
def noi(kn, x):
    for (x0, v0), (x1, v1) in zip(kn, kn[1:]):
        if x0 <= x <= x1: return v0 + (v1 - v0) * (x - x0) / (x1 - x0)
    return kn[0][1] if x < kn[0][0] else kn[-1][1]

# --- dáng vỏ (đo mặt nạ TOP / REAR bản vẽ)
W = [(0.25, 1.05), (0.7, 1.28), (1.2, 1.38), (2.6, 1.48), (5.6, 1.52), (7.2, 1.42), (7.95, 1.10)]   # nửa rộng vỏ trên
T = [(0.25, 1.90), (1.6, 2.138), (7.3, 2.138), (7.95, 1.98)]                                        # cao nóc
Z_VAI, VAT = 1.60, 0.32                    # đáy vai vỏ trên (trên đỉnh lốp 1,561); vát cạnh nóc
TRAM = sorted({x for x, _ in W} | {x for x, _ in T})
def mc_tren(x):
    w, t = noi(W, x), noi(T, x)
    return [(-(w - .08), Z_VAI), (-w, 1.70), (-w, 1.85), (-(w - VAT), t), (w - VAT, t), (w, 1.85), (w, 1.70), (w - .08, Z_VAI)]
B_THUNG = 1.05
MC_THUNG = [(-0.70, 0.34), (-B_THUNG, 0.46), (-B_THUNG, 1.598), (B_THUNG, 1.598), (B_THUNG, 0.46), (0.70, 0.34)]
BAT_GIAC = [(-1.05, .75), (-1.05, 1.65), (-.80, 1.90), (.80, 1.90), (1.05, 1.65), (1.05, .75), (.80, .50), (-.80, .50)]

# 1. vỏ trên (giáp nóc + vai che bánh)
bm = bmesh.new(); loft(bm, [[Vector((x, y, z)) for y, z in mc_tren(x)] for x in TRAM])
xong(bm, 'vo-tren', 'trang', 'Vỏ giáp trên (nóc + vai)')
# 2. thùng dưới (khoang lái + động cơ + pin, đáy chữ V bằng)
bm = bmesh.new(); lang_tru_x(bm, MC_THUNG, 0.40, 7.80); xong(bm, 'thung-duoi', 'xam', 'Thùng thân dưới')
# 3. sàn giáp bụng
bm = bmesh.new(); hop(bm, (0.9, -0.66, 0.300), (7.3, 0.66, 0.335)); xong(bm, 'san-giap-bung', 'thep', 'Sàn giáp bụng')
# 4–5. khung đỡ mũi / đuôi (lấp khe giữa mặt giáp và thùng)
bm = bmesh.new(); hop(bm, (0.245, -0.95, 0.50), (0.395, 0.95, 1.595)); xong(bm, 'khung-do-mui', 'thep', 'Khung đỡ mũi')
bm = bmesh.new(); hop(bm, (7.805, -0.95, 0.50), (7.952, 0.95, 1.595)); xong(bm, 'khung-do-duoi', 'thep', 'Khung đỡ đuôi')
# 6. mặt giáp bát giác trước + 7. sau
bm = bmesh.new(); lang_tru_x(bm, BAT_GIAC, 0.18, 0.24); xong(bm, 'giap-mui', 'trang', 'Mặt giáp bát giác trước')
bm = bmesh.new(); lang_tru_x(bm, BAT_GIAC, 7.957, 8.02); xong(bm, 'giap-duoi', 'trang', 'Mặt giáp sau')
# 8. lưới tản nhiệt: khung + 9 nan đứng + 3 nan ngang
bm = bmesh.new(); hop(bm, (0.15, -0.50, 0.95), (0.175, 0.50, 0.99)); hop(bm, (0.15, -0.50, 1.36), (0.175, 0.50, 1.40))
hop(bm, (0.15, -0.50, 0.99), (0.175, -0.46, 1.36)); hop(bm, (0.15, 0.46, 0.99), (0.175, 0.50, 1.36))
for k in range(9): y = -0.40 + 0.1 * k; hop(bm, (0.156, y - .012, 0.99), (0.172, y + .012, 1.36))
for z in (1.08, 1.175, 1.27): hop(bm, (0.158, -0.46, z - .008), (0.17, 0.46, z + .008))
xong(bm, 'luoi-tan-nhiet', 'den', 'Lưới tản nhiệt')
# 10. biển SCORPION
bm = bmesh.new(); hop(bm, (0.16, -0.45, 1.45), (0.175, 0.45, 1.58)); xong(bm, 'bien-scorpion', 'den', 'Biển SCORPION')
# 11. hộp đèn 2 × 2 (hai bên lưới) + 12. đèn hổ phách
bm = bmesh.new()
for s in (-1, 1): hop(bm, (0.12, min(s * .60, s * 1.0), 1.00), (0.175, max(s * .60, s * 1.0), 1.40))
xong(bm, 'hop-den-mui', 'xam', 'Hộp cụm đèn 2 × 2')
bm = bmesh.new()
for s in (-1, 1):
    for yc in (.70, .90):
        for zc in (1.10, 1.30): hop(bm, (0.10, s * yc - .08, zc - .08), (0.119, s * yc + .08, zc + .08))
xong(bm, 'den-mui', 'vang', 'Đèn vuông hổ phách (8)')
# 13. dầm cản trước + 14. móc kéo trước
bm = bmesh.new(); lang_tru_x(bm, [(-1.10, .40), (-1.10, .62), (-1.0, .68), (1.0, .68), (1.10, .62), (1.10, .40)], 0.02, 0.17)
xong(bm, 'can-truoc', 'xam', 'Dầm cản trước')
bm = bmesh.new()
for s in (-1, 1): hop(bm, (0.0, s * .76 - .06, .48), (0.018, s * .76 + .06, .60))
xong(bm, 'moc-keo-truoc', 'do', 'Móc kéo trước (2)')
# 15. đuôi: cửa khoang, đèn hậu, biển XR-30, cản sau, móc kéo sau
bm = bmesh.new(); hop(bm, (8.025, -0.55, 0.95), (8.045, 0.55, 1.55)); hop(bm, (8.045, -0.12, 1.22), (8.065, 0.12, 1.26))
xong(bm, 'cua-khoang-sau', 'den', 'Cửa khoang sau + tay nắm')
bm = bmesh.new()
for s in (-1, 1): hop(bm, (8.025, min(s * .65, s * .95), 1.62), (8.06, max(s * .65, s * .95), 1.74))
xong(bm, 'den-hau', 'do', 'Đèn hậu (2)')
bm = bmesh.new(); hop(bm, (8.025, -0.25, 0.72), (8.035, 0.25, 0.82)); xong(bm, 'bien-xr30', 'den', 'Biển XR-30')
bm = bmesh.new(); lang_tru_x(bm, [(-1.10, .40), (-1.10, .62), (-1.0, .68), (1.0, .68), (1.10, .62), (1.10, .40)], 8.03, 8.18)
xong(bm, 'can-sau', 'xam', 'Dầm cản sau')
bm = bmesh.new()
for s in (-1, 1): hop(bm, (8.182, s * .76 - .06, .48), (8.20, s * .76 + .06, .60))
xong(bm, 'moc-keo-sau', 'do', 'Móc kéo sau (2)')

# 16. kính chắn gió: tấm mỏng nằm trên mặt nóc dốc (x 0,40–1,50, nóc tuyến tính giữa hai mốc T) cách 4 mm
bm = bmesh.new(); vg = []
for x in (0.40, 1.50):
    t = noi(T, x); vg.append([Vector((x, y, t + dz)) for y, dz in ((-0.70, .004), (0.70, .004), (0.70, .016), (-0.70, .016))])
loft(bm, vg); xong(bm, 'kinh-chan-gio', 'kinh', 'Kính chắn gió')
# 17. kính hông (4): trên mặt vát hông, đoạn x 2,6–5,6 nửa rộng tuyến tính → mặt phẳng; dời theo pháp tuyến 4 mm
bm = bmesh.new()
for s in (-1, 1):
    for x0, x1 in ((2.75, 3.85), (4.00, 5.10)):
        vg = []
        for x in (x0, x1):
            w, t = noi(W, x), noi(T, x); p2, p3 = Vector((s * w, 1.85)), Vector((s * (w - VAT), t))
            nrm = Vector((s * (t - 1.85), VAT)).normalized(); vv = []
            for u, d in ((0.15, .004), (0.85, .004), (0.85, .016), (0.15, .016)):
                q = p2 + (p3 - p2) * u + nrm * d; vv.append(Vector((x, q.x, q.y)))
            vg.append(vv)
        loft(bm, vg)
xong(bm, 'kinh-hong', 'kinh', 'Kính hông (4)')
# 18. cáp đỏ chạy dọc vai (mặt đứng 1,70–1,85)
bm = bmesh.new()
for s in (-1, 1):
    xs = [1.0, 1.2, 2.6, 5.6, 6.6]; pts = [Vector((x, s * (noi(W, x) + .016), 1.83)) for x in xs]   # sát mép trên dải đứng, chừa chỗ chữ SCORPION
    for a, b in zip(pts, pts[1:]): ong(bm, a, b, 0.012, 10)
    for p in pts[1:-1]: cau(bm, p, 0.012)
xong(bm, 'cap-do', 'do', 'Bó cáp đỏ dọc vai (2)')
# 19. giá đèn nóc + 20. đèn nóc 12 chiếc
bm = bmesh.new()
for x in (1.35, 1.85):
    for s in (-1, 1): ong(bm, (x, s * .85, noi(T, x) + .008), (x, s * .85, 2.30), 0.02, 12)
    hop(bm, (x - .03, -0.90, 2.30), (x + .03, 0.90, 2.34))
xong(bm, 'gia-den-noc', 'xam', 'Giá khung đèn nóc')
bm = bmesh.new()
for x in (1.35, 1.85):
    for k in range(6): y = -0.75 + 0.3 * k; hop(bm, (x - .07, y - .08, 2.342), (x + .07, y + .08, 2.46))
xong(bm, 'den-noc', 'vang', 'Đèn vuông hổ phách nóc (12)')
# 21. cửa nắp nóc: khung viền + nắp
bm = bmesh.new()
hop(bm, (5.60, -0.45, 2.140), (6.40, -0.39, 2.20)); hop(bm, (5.60, 0.39, 2.140), (6.40, 0.45, 2.20))
hop(bm, (5.60, -0.39, 2.140), (5.66, 0.39, 2.20)); hop(bm, (6.34, -0.39, 2.140), (6.40, 0.39, 2.20))
xong(bm, 'khung-cua-noc', 'xam', 'Khung viền cửa nóc')
bm = bmesh.new(); hop(bm, (5.63, -0.42, 2.202), (6.37, 0.42, 2.25)); hop(bm, (5.70, -0.06, 2.25), (6.30, 0.06, 2.265))
xong(bm, 'nap-cua-noc', 'trang', 'Nắp cửa giáp nóc')

# 21b. nóc: nắp kỹ thuật tối dọc tim (TOP vẽ dãy ô tối) + đường chia tấm (gờ mảnh 4 mm)
bm = bmesh.new()
for xc in (2.30, 3.00, 3.70, 4.40, 5.10): hop(bm, (xc - .25, -0.275, 2.141), (xc + .25, 0.275, 2.158))
xong(bm, 'nap-ky-thuat', 'thep', 'Nắp kỹ thuật nóc (5)')
bm = bmesh.new()
for s in (-1, 1): hop(bm, (1.94, s * .62 - .01, 2.141), (7.26, s * .62 + .01, 2.145))
for x in (1.95, 5.48, 6.50, 7.25): hop(bm, (x - .01, -0.61, 2.141), (x + .01, 0.61, 2.145))
xong(bm, 'duong-chia-tam', 'thep', 'Đường chia tấm nóc')

# 21c. chữ + số sơn nổi (Arial Black, dày 3 mm, cách mặt 4 mm) — số 30 đỏ hai hông + nóc đuôi, SCORPION hông + mũi, XR-30 biển sau
FONT = bpy.data.fonts.load('/System/Library/Fonts/Supplemental/Arial Black.ttf')
def chu(bm, txt, size, M, e=.0015):
    """Chữ đặc: hệ cục bộ X = chiều đọc, Y = lên, Z = pháp tuyến ra ngoài; gốc = tâm chữ trên mặt phẳng mặt sau."""
    cu = bpy.data.curves.new('t', 'FONT'); cu.body = txt; cu.font = FONT; cu.size = size; cu.extrude = e; cu.resolution_u = 3
    o = bpy.data.objects.new('t', cu); sc.collection.objects.link(o); bpy.context.view_layer.update()
    me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    v = [p.co for p in me.vertices]; c = Vector(((min(p.x for p in v) + max(p.x for p in v)) / 2, (min(p.y for p in v) + max(p.y for p in v)) / 2, -e))
    me.transform(M @ Matrix.Translation(-c)); bm.from_mesh(me)
    bpy.data.objects.remove(o); bpy.data.curves.remove(cu); bpy.data.meshes.remove(me)
def khung(X, Y, goc_):
    X, Y = Vector(X).normalized(), Vector(Y).normalized(); Z = X.cross(Y)
    return Matrix.Translation(goc_) @ Matrix((X, Y, Z)).transposed().to_4x4()
GAP = .004
bm_so, bm_chu_den, bm_chu_trang = bmesh.new(), bmesh.new(), bmesh.new()
for s in (-1, 1):
    # số 30 trên mặt vát hông, sau kính hông (x 5,2–5,8)
    x = 5.50; w, t = noi(W, x), noi(T, x); p2, p3 = Vector((s * w, 1.85)), Vector((s * (w - VAT), t))
    up = (p3 - p2).normalized(); nrm = Vector((s * (t - 1.85), VAT)).normalized(); m = (p2 + p3) / 2 + nrm * GAP
    chu(bm_so, '30', 0.40, khung((-s, 0, 0), (0, up.x, up.y), Vector((x, m.x, m.y))))
    # SCORPION trên dải đứng của vai, dưới bó cáp
    x = 4.30; w = noi(W, x)
    chu(bm_chu_den, 'SCORPION', 0.085, khung((-s, 0, 0), (0, 0, 1), Vector((x, s * (w + GAP), 1.757))))
# số 30 nóc đuôi (TOP: đọc thẳng khi mũi hướng lên)
chu(bm_so, '30', 0.62, khung((0, 1, 0), (-1, 0, 0), Vector((6.95, 0, 2.138 + GAP))))
xong(bm_so, 'so-30', 'do', 'Số 30 đỏ (2 hông + nóc)')
xong(bm_chu_den, 'chu-scorpion-hong', 'den', 'Chữ SCORPION hông (2)')
chu(bm_chu_trang, 'SCORPION', 0.10, khung((0, -1, 0), (0, 0, 1), Vector((0.16 - GAP, 0, 1.515))))   # mặt biển mũi x 0,16 nhìn về −x
chu(bm_chu_trang, 'XR-30', 0.075, khung((0, 1, 0), (0, 0, 1), Vector((8.035 + GAP, 0, 0.77))))     # mặt biển sau x 8,035 nhìn về +x
xong(bm_chu_trang, 'chu-bien', 'trang', 'Chữ trên biển SCORPION + XR-30')

# 22–25. treo mỗi góc: giá càng (trên thùng), càng trên, càng dưới (+ đế lò xo), giảm xóc (thân + ty) + lò xo đỏ
GOC_BANH = [g for g in kh['diem_gan'] if g['loai'] == 'cum-banh']
bm_gia, bm_ct, bm_cd, bm_gx, bm_lx = (bmesh.new() for _ in range(5))
Y_GIA, Y_GX = B_THUNG + 0.052, 1.17
for g in GOC_BANH:
    tx, ty, tz = g['tam']; s = 1 if ty > 0 else -1
    yk = s * (abs(ty) - 0.60 - 0.046)          # đầu càng: cách tâm khớp cầu trụ đứng (X −0,60 trong cụm bánh) 46 mm
    for dz, bmc in ((0.30, bm_ct), (-0.30, bm_cd)):
        z = tz + dz
        for dx in (-0.30, 0.30):
            hop(bm_gia, (tx + dx - .045, min(s * (B_THUNG + .002), s * Y_GIA), z - .05), (tx + dx + .045, max(s * (B_THUNG + .002), s * Y_GIA), z + .05))
            ong(bmc, (tx + dx, s * (Y_GIA + .002), z), (tx + dx, s * (Y_GIA + .05), z), 0.028, 12)   # chốt vào giá: thẳng trục y, mặt phẳng áp giá
            ong(bmc, (tx + dx, s * (Y_GIA + .04), z), (tx, yk - s * .04, z), 0.028, 12)       # thanh chéo: hai đầu chìm trong chốt / mắt
        ong(bmc, (tx, yk - s * .05, z), (tx, yk, z), 0.032, 16)   # mắt càng: mặt cách khớp cầu 6 mm, r 32 mm hở thân trụ (đỉnh z ±0,26)
    z0 = tz - 0.30
    hop(bm_cd, (tx - .15, s * (Y_GX - .04) - .0, z0 - .012), (tx + .15, s * (Y_GX + .04), z0 + .012)) if s > 0 else \
        hop(bm_cd, (tx - .15, -(Y_GX + .04), z0 - .012), (tx + .15, -(Y_GX - .04), z0 + .012))
    zb, zt = z0 + .014, Z_VAI - .004
    ong(bm_gx, (tx, s * Y_GX, zb), (tx, s * Y_GX, zb + .45), 0.045, 16)          # thân giảm chấn
    ong(bm_gx, (tx, s * Y_GX, zb + .45), (tx, s * Y_GX, zt - .04), 0.02, 12)     # ty
    ong(bm_gx, (tx, s * Y_GX, zt - .04), (tx, s * Y_GX, zt), 0.05, 16)           # mắt trên
    ong(bm_gx, (tx, s * Y_GX, zb + .06), (tx, s * Y_GX, zb + .075), 0.095, 20)   # đế lò xo dưới
    ong(bm_gx, (tx, s * Y_GX, zt - .075), (tx, s * Y_GX, zt - .06), 0.095, 20)   # đế lò xo trên
    ong_xoan(bm_lx, (tx, s * Y_GX), 0.072, zb + .089, zt - .089, 7, 0.012)
xong(bm_gia, 'gia-cang', 'thep', 'Giá càng treo (24)')
xong(bm_ct, 'cang-tren', 'xam', 'Càng trên chữ A (6)')
xong(bm_cd, 'cang-duoi', 'xam', 'Càng dưới chữ A + đế giảm xóc (6)')
xong(bm_gx, 'giam-xoc', 'thep', 'Giảm xóc: thân + ty + đế lò xo (6)')
xong(bm_lx, 'lo-xo', 'do', 'Lò xo đỏ (6)')

# ---------- lắp thử 6 cụm bánh từ kho → kiểm giao khối thân × thân và thân × bánh
bpy.context.view_layer.update()
ds = list(goc.children)
cu = set(sc.objects); bpy.ops.import_scene.gltf(filepath=f'{L}/kho/cum-banh.glb')
nhap = [o for o in sc.objects if o not in cu]; mb = [o for o in nhap if o.type == 'MESH']; banh = []
for g in GOC_BANH:
    s = -1 if g['ten'].endswith('t') else 1; M = Matrix(((0, -s, 0, 0), (s, 0, 0, 0), (0, 0, 1, 0), (0, 0, 0, 1)))
    for o in mb:
        c = o.copy(); c.name = f"{g['ten']}:{o.name}"; c.parent = None; sc.collection.objects.link(c)
        c.matrix_world = Matrix.Translation(Vector(g['tam'])) @ M @ o.matrix_world; banh.append(c)
for o in nhap: bpy.data.objects.remove(o, do_unlink=True)
bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get()
def cay(o):
    me = o.data; mw = o.matrix_world
    return BVHTree.FromPolygons([mw @ v.co for v in me.vertices], [p.vertices[:] for p in me.polygons])
ct = {o.name: cay(o) for o in ds}; cb = {o.name: cay(o) for o in banh}
giao = []
for i, a in enumerate(ds):
    for b in ds[i + 1:]:
        n = len(ct[a.name].overlap(ct[b.name]))
        if n: giao.append(f'{a.name} × {b.name}: {n} cặp tam giác')
    for b in banh:
        n = len(ct[a.name].overlap(cb[b.name]))
        if n: giao.append(f'{a.name} × {b.name}: {n} cặp tam giác')
def bb(os_):
    p = [o.matrix_world @ Vector(c) for o in os_ for c in o.bound_box]
    return [round(min(v[i] for v in p), 4) for i in range(3)], [round(max(v[i] for v in p), 4) for i in range(3)]
lo, hi = bb(ds)
print('HOP', lo, hi, 'giao', len(giao)); [print('  ', g) for g in giao[:40]]

# ---------- chụp lắp (có bánh) trước khi dời gốc
sh = sc.display.shading; sc.render.engine = 'BLENDER_WORKBENCH'; sc.render.resolution_x, sc.render.resolution_y = 1400, 900
sh.light = 'STUDIO'; sh.color_type = 'MATERIAL'; sh.show_cavity = True; sh.show_object_outline = True
sc.world = bpy.data.worlds.new('w'); sc.world.color = (1, 1, 1)
cd = bpy.data.cameras.new('c'); cam = bpy.data.objects.new('c', cd); sc.collection.objects.link(cam); sc.camera = cam
def chup(tep, vi, nhin, ortho, ds_hien=None):
    for o in sc.objects:
        if o.type == 'MESH': o.hide_render = ds_hien is not None and o not in ds_hien
    cam.location = vi; d = Vector(nhin) - Vector(vi); cam.rotation_euler = d.to_track_quat('-Z', 'Y' if abs(d.normalized().z) < .99 else 'X').to_euler()
    cd.type = 'ORTHO'; cd.ortho_scale = ortho; cd.clip_end = 200
    sc.render.filepath = tep; bpy.ops.render.render(write_still=True)
C = Vector((4.1, 0, 1.0))
chup(f'{L}/kho/than-lap.png', C + Vector((-9, -8, 5.5)), C, 10.5)
chup(f'{L}/kho/than-duoi.png', C + Vector((-6, -9, -2.2)), C, 10.5)          # nhìn từ dưới-trái: càng + giảm xóc
chup(f'{L}/kho/than-tran.png', C + Vector((-9, -8, 5.5)), C, 10.5, set(ds))   # thân không bánh
for o in banh: bpy.data.objects.remove(o, do_unlink=True)

# ---------- dời gốc về điểm gắn, ghi + xuất
for o in ds: o.data.transform(Matrix.Translation(-GOC))
bpy.context.view_layer.update(); lo2, hi2 = bb(ds)
ra = {'phieu': 'than', 'goc': 'điểm gắn than ' + str(list(GOC)) + ' (hệ bản vẽ); lắp không xoay', 'hop_ban_ve_m': [lo, hi],
      'dai_m': round(hi[0] - lo[0], 3), 'rong_m': round(hi[1] - lo[1], 3), 'noc_vo_z': max(v for _, v in T),
      'giao_khoi': giao, 'chi_tiet': {o.name: {'vn': o['vn'], 'tam_giac': len(o.data.polygons), 'hop_m': bb([o])} for o in ds},
      'lech_phieu': [
          'thùng dưới ±1,05 (bản vẽ REAR ±1,33): bánh trong nhất (1t) mép −1,29 + giảm xóc / càng cần chỗ — ±1,33 sẽ ăn vào lốp',
          'vai che bánh REAR rộng tới ±2,2 không dựng: TOP vẽ bánh lộ hẳn (vỏ chỉ ±1,5) — chọn theo TOP, vỏ trên ±1,05–1,52',
          'càng ngắn 0,32–0,49 m: bánh bản vẽ nằm sát thân (tâm ±2,05–2,23) nên khớp cầu trụ đứng chỉ cách thùng 0,4 m',
          'giảm xóc đứng thẳng giữa hai thanh càng chữ A (đế trên càng dưới, mắt trên dưới vai) thay vì nghiêng như v1 — tránh lốp',
          'tên lửa + ăng-ten là module riêng (bước 3), thân chưa có đế ống phóng',
          'số 30 hông đặt trên mặt vát nóc (cao 0,29 m) vì thân dựng thấp hơn tranh phối cảnh; chữ SCORPION hông nằm dải đứng của vai, cáp đỏ dời lên 1,83']}
os.makedirs(f'{L}/kho/chi-tiet-than', exist_ok=True)
json.dump(ra, open(f'{L}/kho/than.json', 'w'), ensure_ascii=False, indent=1)
bpy.ops.object.select_all(action='DESELECT')
for o in [goc] + ds: o.select_set(True)
bpy.ops.export_scene.gltf(filepath=f'{L}/kho/than.glb', use_selection=True, export_apply=True)
# ảnh từng chi tiết
huong = Vector((-1, -0.75, 0.6)).normalized(); sc.render.resolution_x = sc.render.resolution_y = 520
for o in ds:
    l_, h_ = bb([o]); c = (Vector(l_) + Vector(h_)) / 2; r = (Vector(h_) - Vector(l_)).length
    chup(f'{L}/kho/chi-tiet-than/{o.name}.png', c + huong * 30, c, r * 1.05, {o})
json.dump({o.name: o['vn'] for o in ds}, open(f'{L}/kho/chi-tiet-than/ten.json', 'w'), ensure_ascii=False)
print('XONG', len(ds), 'chi tiết; dài', ra['dai_m'], 'rộng', ra['rong_m'])
