# Dựng CỤM BÁNH từ phiếu lap/phieu/cum-banh.json (06/12/2026) — thư viện chi tiết THẬT, không mượn khối v1.
# Mỗi chi tiết con của phiếu = một object riêng (tên = mã chi tiết), cùng gốc: tâm trục, trục X = trục quay, mặt ngoài mâm +X.
# Phiếu co cỡ v1 theo hai hệ số (kính ×1,108, trục ×2,882) nên vài cỡ con chồng nhau (vành phân đoạn Ø842–931 trùng vòng khoá tanh,
# ruột khí rộng 1383 lòi khỏi vai bố thân…). Chỗ đó người dựng tự quyết để KHÔNG giao khối, ghi vào cum-banh.json › lech_phieu.
# Dùng: Blender -b -P cum-banh.py -- <thư mục lap>  → kho/cum-banh.glb + kho/cum-banh.json + kho/cum-banh-{lap,no}.png
import bpy, bmesh, sys, json, math
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree
L = sys.argv[sys.argv.index('--') + 1]
ph = json.load(open(f'{L}/phieu/cum-banh.json'))
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
goc = bpy.data.objects.new('cum-banh', None); sc.collection.objects.link(goc)
MAU = {'cao-su': (0.06, 0.06, 0.065), 'trang': (0.86, 0.87, 0.88), 'xam': (0.45, 0.47, 0.5), 'thep': (0.3, 0.31, 0.33),
       'do': (0.8, 0.06, 0.05), 'den': (0.02, 0.02, 0.02), 'vang': (0.85, 0.65, 0.1)}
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

# --- khối hình học (gốc tâm trục, X = trục)
def xoay(bm, pf, n=96, a0=0.0, a1=2 * math.pi):
    """Quay đa giác kín pf [(x, r)] quanh trục X. a1 − a0 < 2π thì bịt hai đầu."""
    tron = abs(a1 - a0 - 2 * math.pi) < 1e-6; k = n if tron else n + 1
    vs = [[bm.verts.new((x, r * math.cos(a0 + (a1 - a0) * i / n), r * math.sin(a0 + (a1 - a0) * i / n))) for x, r in pf] for i in range(k)]
    m = len(pf)
    for i in range(n):
        A, B = vs[i], vs[(i + 1) % k]
        for j in range(m): bm.faces.new((A[j], A[(j + 1) % m], B[(j + 1) % m], B[j]))
    if not tron: bm.faces.new(vs[0]); bm.faces.new(vs[-1][::-1])
def khung_tai(x, r, th, nghieng=0.0):
    """Hệ trục cục bộ tại (x, r, góc th): cột 0 = dọc trục (đã nghiêng), cột 1 = pháp tuyến ra ngoài, cột 2 = tiếp tuyến."""
    R = Vector((0, math.cos(th), math.sin(th))); T = Vector((0, -math.sin(th), math.cos(th))); A = Vector((1, 0, 0))
    N = R * math.cos(nghieng) + A * math.sin(nghieng); A2 = A * math.cos(nghieng) - R * math.sin(nghieng)
    M = Matrix((A2, N, T)).transposed().to_4x4(); M.translation = Vector((x, 0, 0)) + R * r
    return M
def hop(bm, M, sx, sy, sz, oy=0.0):
    """Hộp cỡ sx (dọc trục) × sy (pháp tuyến, đáy tại oy) × sz (tiếp tuyến) theo hệ M."""
    g = bmesh.ops.create_cube(bm, size=1.0)['verts']
    bmesh.ops.transform(bm, matrix=M @ Matrix.Translation((0, oy + sy / 2, 0)) @ Matrix.Diagonal((sx, sy, sz, 1)), verts=g)
def luc_giac(bm, M, rong, cao, vom=0.0, oy=0.0):
    """Lăng trụ lục giác (rộng qua cạnh), đứng theo trục y cục bộ, mặt trên nhô thêm vom."""
    g = bmesh.ops.create_cone(bm, cap_ends=True, segments=6, radius1=rong / math.sqrt(3), radius2=rong / math.sqrt(3), depth=cao)['verts']
    bmesh.ops.transform(bm, matrix=M @ Matrix.Translation((0, oy + cao / 2, 0)) @ Matrix.Rotation(-math.pi / 2, 4, 'X'), verts=g)
    if vom:
        tren = [v for v in g if (M.inverted() @ v.co).y > oy + cao - 1e-6]; tam = sum((v.co for v in tren), Vector()) / len(tren)
        top = bmesh.ops.extrude_face_region(bm, geom=[f for f in bm.faces if all(v in tren for v in f.verts)])['geom']
        tv = [v for v in top if isinstance(v, bmesh.types.BMVert)]
        bmesh.ops.scale(bm, vec=(0.7, 0.7, 0.7), space=Matrix.Translation(-tam), verts=tv)
        bmesh.ops.translate(bm, vec=(M.to_3x3() @ Vector((0, vom, 0))), verts=tv)
def tru(bm, M, r, cao, n=12, oy=0.0):
    g = bmesh.ops.create_cone(bm, cap_ends=True, segments=n, radius1=r, radius2=r, depth=cao)['verts']
    bmesh.ops.transform(bm, matrix=M @ Matrix.Translation((0, oy + cao / 2, 0)) @ Matrix.Rotation(-math.pi / 2, 4, 'X'), verts=g)
def vanh(x0, x1, r0, r1): return [(x0, r0), (x1, r0), (x1, r1), (x0, r1)]
def mat_x(x, r, th):  # hệ trục pháp tuyến = +X (mặt phẳng đứng của bánh)
    M = Matrix(((0, 1, 0), (math.cos(th), 0, -math.sin(th)), (math.sin(th), 0, math.cos(th)))).to_4x4()
    M.translation = (x, r * math.cos(th), r * math.sin(th)); return M

# --- cỡ (m). Ghi chú lệch phiếu ở cuối.
RW = 0.749                       # nửa bề rộng lốp (1498)
RC, TB = 0.709, 0.02             # bố thân: bán kính đỉnh (Ø1418), dày
RB = 0.421                       # tanh / mặt ngoài lòng vành (Ø842)
VAI = 0.16                       # bán kính vai lốp (balloon)
XV = RC - VAI                    # tâm cung vai (x = ±XV, r = XV)
def cung(R_, x_s, r_s, a0, a1, n=16): return [(x_s + R_ * math.cos(a0 + (a1 - a0) * i / n), r_s + R_ * math.sin(a0 + (a1 - a0) * i / n)) for i in range(n + 1)]
def bien_bo(d):  # đường biên bố thân lệch vào trong d: từ tanh phải → vai phải → đỉnh → vai trái → tanh trái
    R_ = VAI - d; xs = RC - d
    return [(xs, RB)] + cung(R_, XV, XV, 0, math.pi / 2) + cung(R_, -XV, XV, math.pi / 2, math.pi) + [(-xs, RB)]
def r_bo(x):  # bán kính mặt ngoài bố thân tại x, và độ nghiêng pháp tuyến
    ax = abs(x)
    if ax <= XV: return RC, 0.0
    dx = ax - XV; return XV + math.sqrt(VAI ** 2 - dx ** 2), math.copysign(math.asin(dx / VAI), x)

# 1. Bố thân + lớp đai (vỏ cong vai tròn, dày 20)
bm = bmesh.new(); xoay(bm, bien_bo(0) + bien_bo(TB)[::-1], 128)
for i in range(1, 6):  # gờ lớp đai trên đỉnh
    xoay(bm, vanh(-XV + i * 2 * XV / 6 - 0.006, -XV + i * 2 * XV / 6 + 0.006, RC - 0.001, RC + 0.0015), 128)
xong(bm, 'bo-than', 'cao-su', 'Bố thân + lớp đai')
# 2. Khối gai lục giác — 10 hàng × 27 khối, so le, nghiêng theo vai
HANG, MOI = 10, 27; buoc = 0.125; bm = bmesh.new(); dem = 0
for h in range(HANG):
    x = -buoc * (HANG - 1) / 2 + h * buoc; r, ng = r_bo(x)
    for k in range(MOI):
        th = 2 * math.pi * (k + 0.5 * (h % 2)) / MOI
        luc_giac(bm, khung_tai(x, r + 0.003, th, ng), 0.105, 0.06, vom=0.008)
        dem += 1
xong(bm, 'khoi-gai', 'cao-su', f'Khối gai lục giác ({dem})')
# 3. Giáp hông ngoài — vành phẳng dày 40 + 12 mặt lục giác nổi + 24 núm bu-lông
RP0 = 0.4655
bm = bmesh.new(); xoay(bm, vanh(RC + 0.001, RW, RP0 + 0.001, RC), 128)
for k in range(12): luc_giac(bm, mat_x(RW, 0.6, 2 * math.pi * k / 12), 0.1, 0.012)
for k in range(24): tru(bm, mat_x(RW, 0.505, 2 * math.pi * (k + .5) / 24), 0.014, 0.012, 8)
xong(bm, 'giap-hong-ngoai', 'trang', 'Giáp hông lốp ngoài')
# 4. Vỏ hông trong — vành phẳng + 24 gân hướng tâm (nằm mặt phía xe)
bm = bmesh.new(); xoay(bm, vanh(-RW, -RC - 0.001, RP0, RC), 128)
for k in range(24):
    th = 2 * math.pi * k / 24
    hop(bm, khung_tai(-RW - 0.004, 0, th), 0.008, RC - RP0 - 0.04, 0.012, oy=RP0 + 0.02)
xong(bm, 'vo-hong-trong', 'xam', 'Vỏ hông lốp trong')
# 5. Vòng khoá tanh + 24 bu-lông M12
bm = bmesh.new(); xoay(bm, vanh(RC + 0.001, RC + 0.026, RB, RP0), 128); xong(bm, 'vong-khoa-tanh', 'thep', 'Vòng khoá tanh gia cường')
bm = bmesh.new()
for k in range(24):
    M = mat_x(RC + 0.026, 0.443, 2 * math.pi * k / 24); tru(bm, M, 0.013, 0.002, 12, oy=0.001); luc_giac(bm, M, 0.018, 0.008, oy=0.003)
xong(bm, 'bulong-lop', 'thep', 'Bu-lông, ốc lốp (24)')
# 6. Vòng giữ tanh × 2
bm = bmesh.new(); xoay(bm, vanh(RC - TB - 0.087, RC - TB - 0.001, RB, RB + 0.015), 96); xoay(bm, vanh(-RC + TB + 0.001, -RC + TB + 0.087, RB, RB + 0.015), 96)
xong(bm, 'vong-giu-tanh', 'thep', 'Vòng giữ tanh (2)')
# 7. Khung lưới chạy khi xẹp — 2 băng + 5 vòng ngăn + 60 vách = ô lưới hở
LX, LR0, LR1 = 0.5765, 0.443, 0.6085
bm = bmesh.new(); xoay(bm, vanh(-LX, LX, LR0, LR0 + 0.012), 96); xoay(bm, vanh(-LX, LX, LR1 - 0.012, LR1), 96)
for i in range(5): xc = -LX + 0.01 + i * (2 * LX - 0.02) / 4; xoay(bm, vanh(xc - 0.005, xc + 0.005, LR0 + 0.012, LR1 - 0.012), 96)
for k in range(60): hop(bm, khung_tai(0, 0, 2 * math.pi * k / 60), 2 * LX, LR1 - LR0 - 0.024, 0.01, oy=LR0 + 0.012)
xong(bm, 'khung-luoi', 'vang', 'Khung lưới chạy khi xẹp')
# 8. Ruột khí — ống dẹt rộng, mặt ngoài ôm lòng bố thân (cách 2 mm), mặt trong r = 0,6095
RT0 = 0.6095; R_ = VAI - TB - 0.002; a0 = math.asin((RT0 - XV) / R_)
pf = cung(R_, XV, XV, a0, math.pi / 2) + cung(R_, -XV, XV, math.pi / 2, math.pi - a0)
xong((lambda b: (xoay(b, pf, 128), b)[1])(bmesh.new()), 'ruot-khi', 'den', 'Ruột khí trong')
# 9. Cảm biến áp suất + decal
bm = bmesh.new(); hop(bm, khung_tai(0.55, 0, 0.3), 0.06, 0.02, 0.04, oy=RB + 0.0005); xong(bm, 'cam-bien', 'xam', 'Cảm biến áp suất')
bm = bmesh.new(); g = bmesh.ops.create_cube(bm, size=1)['verts']
bmesh.ops.transform(bm, matrix=Matrix.Rotation(math.radians(15), 4, 'X') @ Matrix.Translation((RW + 0.003, 0, 0.66)) @ Matrix.Diagonal((0.002, 0.15, 0.08, 1)), verts=g)
xong(bm, 'decal', 'do', 'Decal hông lốp')

# ---------- MÂM
RL0 = 0.399
bm = bmesh.new(); xoay(bm, vanh(-0.70, 0.70, RL0, RB - 0.0005), 128); xong(bm, 'long-vanh', 'thep', 'Lòng vành (tang trống)')
# Khung trong: vành ngoài + bầu giữa + 10 nan
bm = bmesh.new(); xoay(bm, vanh(0.351, 0.44, 0.36, RL0 - 0.0005), 96); xoay(bm, vanh(0.351, 0.44, 0.0665, 0.17), 64)
for k in range(10): hop(bm, khung_tai(0.395, 0, 2 * math.pi * k / 10), 0.05, 0.19, 0.05, oy=0.17)
xong(bm, 'khung-trong', 'xam', 'Khung trong gia cường')
# Moay-ơ: bích Ø421 + thân + vòng bi
bm = bmesh.new(); xoay(bm, vanh(0.28, 0.35, 0.0665, 0.2105), 64); xoay(bm, vanh(0.15, 0.28, 0.0665, 0.12), 48)
xong(bm, 'moay-o', 'thep', 'Ổ bi + moay-ơ dẫn động')
bm = bmesh.new(); xoay(bm, vanh(0.16, 0.34, 0.045, 0.0655), 48); xong(bm, 'o-bi', 'vang', 'Vòng bi')
# Bó dây: vòng Ø576 + 8 giắc
bm = bmesh.new(); xoay(bm, [(0.30 + 0.0125 * math.cos(a), 0.288 + 0.0125 * math.sin(a)) for a in [2 * math.pi * i / 10 for i in range(10)]], 96)
for k in range(8): hop(bm, khung_tai(0.30, 0, 2 * math.pi * k / 8 + 0.2), 0.03, 0.03, 0.02, oy=0.2995)
xong(bm, 'bo-day', 'do', 'Bó dây điện trong')
# Vành ngoài phân đoạn × 2 (nửa vòng)
bm = bmesh.new(); xoay(bm, vanh(0.469, 0.70, 0.37, RL0 - 0.0005), 48, 0.01, math.pi - 0.01); xoay(bm, vanh(0.469, 0.70, 0.37, RL0 - 0.0005), 48, math.pi + 0.01, 2 * math.pi - 0.01)
xong(bm, 'vanh-phan-doan', 'trang', 'Vành ngoài phân đoạn (2)')
# Vỏ giáp ngoài — chỏm cầu cao 120, đáy r .37 tại x .5, lỗ giữa Ø332
RS = (0.37 ** 2 + 0.12 ** 2) / (2 * 0.12); X0 = 0.5
xd = lambda r: X0 + math.sqrt(RS ** 2 - r ** 2) - (RS - 0.12)
rr = [0.166 + (0.3695 - 0.166) * i / 20 for i in range(21)]
bm = bmesh.new(); xoay(bm, [(xd(r), r) for r in rr] + [(xd(r) - 0.015, r) for r in rr[::-1]], 128)
xong(bm, 'vo-giap', 'trang', 'Vỏ giáp ngoài (chỏm cầu)')
def tren_vom(r, th, len_=0.0):  # hệ trục trên mặt vỏ giáp: y cục bộ = pháp tuyến mặt cầu
    p = Vector((xd(r), r * math.cos(th), r * math.sin(th))); c = Vector((X0 - (RS - 0.12), 0, 0)); n = (p - c).normalized()
    t = Vector((0, -math.sin(th), math.cos(th))); a = t.cross(n)
    M = Matrix((a, n, t)).transposed().to_4x4(); M.translation = p + n * len_; return M
# Kẹp giữ vành × 8
bm = bmesh.new()
for k in range(8): hop(bm, khung_tai(0.655, 0, 2 * math.pi * (k + .5) / 8), 0.09, 0.04, 0.06, oy=0.325)
xong(bm, 'kep-vanh', 'xam', 'Kẹp giữ vành (8)')
# Tấm biểu tượng + sao đỏ + viền khoá
bm = bmesh.new(); xoay(bm, vanh(xd(0.166) - 0.027, xd(0.166) - 0.015, 0, 0.155), 64)
sao = [((0.11 if i % 2 == 0 else 0.045) * math.cos(math.pi / 2 + i * math.pi / 5), (0.11 if i % 2 == 0 else 0.045) * math.sin(math.pi / 2 + i * math.pi / 5)) for i in range(10)]
xe = xd(0.166) - 0.015
v0 = [bm.verts.new((xe, a, b)) for a, b in sao]; v1 = [bm.verts.new((xe + 0.006, a, b)) for a, b in sao]
bm.faces.new(v0[::-1]); bm.faces.new(v1)
for i in range(10): bm.faces.new((v0[i], v0[(i + 1) % 10], v1[(i + 1) % 10], v1[i]))
xong(bm, 'tam-bieu-tuong', 'do', 'Tấm biểu tượng giữa')
bm = bmesh.new(); xoay(bm, vanh(xd(0.166) + 0.0005, xd(0.166) + 0.0155, 0.155, 0.1775), 64); xong(bm, 'vien-khoa', 'thep', 'Viền khoá tấm biểu tượng')
# Tấm ký hiệu đỏ × 6 trên vỏ giáp
bm = bmesh.new()
for k in range(6): hop(bm, tren_vom(0.27, 2 * math.pi * k / 6 + math.pi / 6), 0.09, 0.005, 0.11, oy=0.001)
xong(bm, 'ky-hieu-do', 'do', 'Tấm ký hiệu đỏ (6)')
# Bu-lông mâm × 32: 16 trên vỏ giáp, 8 trên kẹp, 8 trên viền khoá
bm = bmesh.new()
for k in range(16): luc_giac(bm, tren_vom(0.345, 2 * math.pi * k / 16), 0.016, 0.008, oy=0.0005)
for k in range(8): luc_giac(bm, mat_x(0.70, 0.345, 2 * math.pi * (k + .5) / 8), 0.016, 0.008, oy=0.001)
for k in range(8): luc_giac(bm, mat_x(xd(0.166) + 0.0155, 0.166, 2 * math.pi * k / 8), 0.012, 0.005, oy=0.001)
xong(bm, 'bulong-mam', 'thep', 'Bu-lông, ốc mâm (32)')

# ---------- ĐỘNG CƠ TRONG BÁNH (bo-phan/chi-tiet.json › dong-co-banh) — nằm trong lòng vành phía thân xe (−X), x −0.69…0.149, r < 0.3985
def hop_xyz(bm, a, b):  # hộp thẳng trục từ góc a tới góc b
    g = bmesh.ops.create_cube(bm, size=1.0)['verts']; c = [(a[i] + b[i]) / 2 for i in range(3)]; d = [b[i] - a[i] for i in range(3)]
    bmesh.ops.transform(bm, matrix=Matrix.Translation(c) @ Matrix.Diagonal((*d, 1)), verts=g)
TH_PHANH = 0.75 * math.pi   # góc đặt cùm phanh
# Vỏ động cơ: ống r .27–.30 dài 500 + nắp hai đầu + 32 cánh tản nhiệt + hộp đấu dây + tai ngàm phanh
bm = bmesh.new(); xoay(bm, vanh(-0.43, 0.03, 0.27, 0.30), 96); xoay(bm, vanh(-0.45, -0.43, 0.0, 0.30), 96); xoay(bm, vanh(0.03, 0.05, 0.04, 0.30), 96)
for k in range(36):
    th = 2 * math.pi * k / 36
    if abs(math.remainder(th - math.pi / 2, 2 * math.pi)) < 0.3: continue
    hop(bm, khung_tai(-0.2, 0, th), 0.40, 0.035, 0.008, oy=0.299)
hop(bm, khung_tai(-0.225, 0, math.pi / 2), 0.15, 0.06, 0.12, oy=0.299)
hop(bm, khung_tai(0.067, 0, TH_PHANH), 0.034, 0.04, 0.06, oy=0.25)
xong(bm, 'vo-dong-co', 'xam', 'Vỏ động cơ trong bánh')
# Rô-to: lõi r .04–.245 trong khoang vỏ + 16 đoạn nam châm
bm = bmesh.new(); xoay(bm, vanh(-0.41, 0.02, 0.04, 0.245), 96)
for k in range(16): hop(bm, khung_tai(-0.195, 0, 2 * math.pi * k / 16), 0.39, 0.017, 0.07, oy=0.2445)
xong(bm, 'ro-to', 'vang', 'Rô-to nam châm')
# Trục ra: trục bậc r .034 → vai r .05 giữa vỏ và đĩa → then hoa 12 răng lồng vào moay-ơ
bm = bmesh.new(); xoay(bm, vanh(-0.425, 0.34, 0.0, 0.034), 32); xoay(bm, vanh(0.052, 0.095, 0.0, 0.05), 48)
for k in range(12): hop(bm, khung_tai(0.25, 0, 2 * math.pi * k / 12), 0.16, 0.0065, 0.008, oy=0.0335)
xong(bm, 'truc-ra', 'thep', 'Trục ra then hoa')
# Đĩa phanh thông gió: hai đĩa + 30 cánh giữa + lỗ khoan 2 vòng × 18
# (khoan trên riêng hai đĩa — hai vỏ kín rời nhau — rồi mới thêm moay-ơ đĩa + cánh, để boolean không lẫn các vỏ chồng nhau)
bm = bmesh.new(); xoay(bm, vanh(0.10, 0.111, 0.06, 0.24), 96); xoay(bm, vanh(0.121, 0.132, 0.06, 0.24), 96)
o = xong(bm, 'dia-phanh', 'thep', 'Đĩa phanh thông gió')
bm = bmesh.new()
for k in range(18):
    for r_, lech in ((0.165, 0), (0.205, 0.5)): tru(bm, mat_x(0.09, r_, 2 * math.pi * (k + lech) / 18), 0.008, 0.06, 12)
me = bpy.data.meshes.new('dao'); bm.to_mesh(me); bm.free(); dao = bpy.data.objects.new('dao', me); sc.collection.objects.link(dao)
md = o.modifiers.new('khoan', 'BOOLEAN'); md.operation = 'DIFFERENCE'; md.object = dao
bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_apply(modifier=md.name); bpy.data.objects.remove(dao, do_unlink=True)
bm = bmesh.new(); bm.from_mesh(o.data); xoay(bm, vanh(0.1105, 0.1215, 0.06, 0.09), 64)
for k in range(30): hop(bm, khung_tai(0.116, 0, 2 * math.pi * k / 30), 0.0105, 0.15, 0.008, oy=0.09)
bm.to_mesh(o.data); bm.free()
# Cùm phanh: hai má ôm mép đĩa (r .20–.29) + cầu nối ngoài mép + 3 piston mặt ngoài
bm = bmesh.new(); M = khung_tai(0, 0, TH_PHANH)
for xc in (0.0915, 0.1405): hop(bm, khung_tai(xc, 0, TH_PHANH), 0.013, 0.09, 0.18, oy=0.2)
hop(bm, khung_tai(0.116, 0, TH_PHANH), 0.062, 0.04, 0.18, oy=0.25)
for d in (-0.055, 0, 0.055): tru(bm, mat_x(0.147, 0.255, TH_PHANH + d / 0.255), 0.02, 0.0025, 16)
xong(bm, 'cum-phanh', 'do', 'Cùm phanh nhiều piston')
# Trụ đứng: thân 160 × 260 × 520 sát mép trong + 2 mắt khớp cầu Ø80 + tai lái + 4 vấu bắt vào nắp vỏ
bm = bmesh.new(); hop_xyz(bm, (-0.68, -0.13, -0.26), (-0.52, 0.13, 0.26))
for z in (-0.30, 0.30):
    g = bmesh.ops.create_uvsphere(bm, u_segments=24, v_segments=12, radius=0.04)['verts']; bmesh.ops.translate(bm, vec=(-0.60, 0, z), verts=g)
hop_xyz(bm, (-0.68, 0.13, -0.20), (-0.65, 0.33, -0.16))
for k in range(4): tru(bm, mat_x(-0.52, 0.09, math.pi / 4 + k * math.pi / 2), 0.02, 0.069, 16)
xong(bm, 'tru-dung', 'xam', 'Trụ đứng (khớp cầu + tai lái)')
# Giắc cáp động cơ: ống Ø60 dài 49 trên nắp trong, lệch tâm 180
bm = bmesh.new(); tru(bm, mat_x(-0.50, 0.18, 0), 0.03, 0.049, 16); tru(bm, mat_x(-0.52, 0.18, 0), 0.018, 0.02, 12)
xong(bm, 'giac-cap', 'den', 'Giắc cáp động cơ')

# ---------- đo + kiểm giao khối
bpy.context.view_layer.update()
ds = [o for o in goc.children]
def bb(os_):
    p = [o.matrix_world @ Vector(c) for o in os_ for c in o.bound_box]
    return [round(min(v[i] for v in p), 4) for i in range(3)], [round(max(v[i] for v in p), 4) for i in range(3)]
cay = {o.name: BVHTree.FromObject(o, bpy.context.evaluated_depsgraph_get()) for o in ds}
giao = []
for i, a in enumerate(ds):
    for b in ds[i + 1:]:
        n = len(cay[a.name].overlap(cay[b.name]))
        if n: giao.append(f'{a.name} × {b.name}: {n} cặp tam giác')
lo, hi = bb(ds)
ra = {'phieu': 'cum-banh', 'duong_kinh_mm': round(1000 * max(hi[1] - lo[1], hi[2] - lo[2])), 'rong_mm': round(1000 * (hi[0] - lo[0])),
      'hop_m': [lo, hi], 'giao_khoi': giao,
      'chi_tiet': {o.name: {'vn': o['vn'], 'tam_giac': len(o.data.polygons), 'hop_m': bb([o])} for o in ds},
      'lech_phieu': [
          'khối gai: 10 hàng × 27 = 270 (phiếu ước 12 × 27) — 12 hàng 120 mm không vừa đỉnh + vai mà không chồng khối / đâm giáp hông',
          'giáp hông / vỏ hông: mép trong Ø931 (phiếu Ø864) — nhường chỗ vòng khoá tanh Ø842–931',
          'vành ngoài phân đoạn: Ø740–798 nằm TRONG lòng vành (phiếu Ø842–931 trùng vòng khoá tanh)',
          'ruột khí: mặt ngoài ôm lòng bố thân cách 2 mm, bo theo vai (phiếu rộng 1383 thẳng sẽ lòi khỏi vai)',
          'khung lưới: Ø886–1217, rộng 1153 như phiếu; vòng bu-lông lốp Ø886 (phiếu Ø800 nằm trong lòng vành, không bắt được)',
          'lòng vành rộng 1400 (phiếu 1498) — hai mép nhường tanh bố thân',
          'động cơ trong bánh: vỏ Ø600 dài 500 (bản tách Ø560 × 200 — trục co ×2,5 như cả cụm), nằm hẳn trong lòng vành phía thân xe',
          'rô-to Ø490 + nam châm tới Ø524 (bản tách Ø500) — chừa khe 8 mm với vỏ',
          'trục ra Ø68 (bản tách Ø120): vòng bi moay-ơ trong Ø90 không chứa nổi Ø120; vai Ø100 nằm giữa vỏ và đĩa',
          'đĩa phanh Ø480 × 32, lỗ giữa Ø120 như bản tách; lỗ khoan 36 lỗ Ø16',
          'trụ đứng đặt trong lòng vành (x ≥ −0,69) thay vì lòi ra ngoài lốp — giữ bề rộng cụm 1518']}
json.dump(ra, open(f'{L}/kho/cum-banh.json', 'w'), ensure_ascii=False, indent=1)
print('DO', ra['duong_kinh_mm'], ra['rong_mm'], 'giao', len(giao)); [print('  ', g) for g in giao]
bpy.ops.object.select_all(action='DESELECT')
for o in [goc] + ds: o.select_set(True)
bpy.ops.export_scene.gltf(filepath=f'{L}/kho/cum-banh.glb', use_selection=True, export_apply=True)

# ---------- chụp: lắp + nổ (dời từng chi tiết theo trục X)
sh = sc.display.shading; sc.render.engine = 'BLENDER_WORKBENCH'; sc.render.resolution_x, sc.render.resolution_y = 1100, 900
sh.light = 'STUDIO'; sh.color_type = 'MATERIAL'; sh.show_cavity = True; sh.show_object_outline = True
sc.world = bpy.data.worlds.new('w'); sc.world.color = (1, 1, 1)
cd = bpy.data.cameras.new('c'); cam = bpy.data.objects.new('c', cd); sc.collection.objects.link(cam); sc.camera = cam
sun = bpy.data.objects.new('s', bpy.data.lights.new('s', 'SUN')); sc.collection.objects.link(sun)
def chup(ten, vi, nhin, ortho):
    cam.location = vi; d = Vector(nhin) - Vector(vi); cam.rotation_euler = d.to_track_quat('-Z', 'Z').to_euler()
    cd.type = 'ORTHO'; cd.ortho_scale = ortho; cd.clip_end = 100
    sc.render.filepath = f'{L}/kho/cum-banh-{ten}.png'; bpy.ops.render.render(write_still=True)
chup('lap', (5, 3.2, 1.6), (0, 0, 0), 2.6)
LOP = {'bo-than', 'khoi-gai', 'giap-hong-ngoai', 'vo-hong-trong', 'vong-khoa-tanh', 'bulong-lop', 'vong-giu-tanh', 'khung-luoi', 'ruot-khi', 'cam-bien', 'decal'}
for o in ds: o.hide_render = o.name in LOP or o.name == 'long-vanh'
chup('trong', (-5, 3.2, 1.6), (0, 0, 0), 1.6)   # bỏ lốp + lòng vành, nhìn từ phía thân xe: thấy động cơ, phanh, trụ đứng
for o in ds: o.hide_render = False
# phiếu từng chi tiết: mỗi chi tiết một ảnh riêng (ẩn phần còn lại, camera ôm hộp), ghép bảng bằng PIL ở ghep_kho.py
import os; os.makedirs(f'{L}/kho/chi-tiet', exist_ok=True)
huong = Vector((1, 0.55, 0.35)).normalized(); sc.render.resolution_x = sc.render.resolution_y = 520
for o in ds:
    for k in ds: k.hide_render = k is not o
    lo, hi = bb([o]); c = (Vector(lo) + Vector(hi)) / 2; r = (Vector(hi) - Vector(lo)).length
    cam.location = c + huong * 20; cam.rotation_euler = (-huong).to_track_quat('-Z', 'Z').to_euler()
    cd.type = 'ORTHO'; cd.ortho_scale = r * 1.05; cd.clip_end = 100
    sc.render.filepath = f'{L}/kho/chi-tiet/{o.name}.png'; bpy.ops.render.render(write_still=True)
json.dump({o.name: o['vn'] for o in ds}, open(f'{L}/kho/chi-tiet/ten.json', 'w'), ensure_ascii=False)
