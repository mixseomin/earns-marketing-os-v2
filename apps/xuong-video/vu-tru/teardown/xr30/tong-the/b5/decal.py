# BƯỚC 5 · DECAL: chữ + hình dán theo tờ, dựng trên b4/xe-be-phong.blend.
#   Cách đặt: chiếu tia từ đúng máy ảnh phối cảnh (b2/camera-pc.json) qua khung điểm ảnh của decal trên tờ b1/cat/phoi-canh.png
#   → điểm chạm thân thật cho VỊ TRÍ + PHÁP TUYẾN + CỠ (đo hai mép trái/phải, trên/dưới). Mỗi đỉnh decal chiếu xuống mặt thân
#   theo pháp tuyến rồi nhích ra 6–12 mm, nên decal ôm mặt cong / gãy. Bên khuất = đối xứng bên thấy (anh chốt).
#   Khung điểm ảnh (tờ 1090×572), đọc 06/12/2026:
#     "30" đỏ hông sau (700,180)–(781,251) · "SCORPION" nghiêng hông (622,279)–(695,301)
#     "SCORPION" trắng trên tấm tối mũi: chữ (112,226)–(169,239), tấm (100,218)–(183,247) · nhãn đỏ "Z-3" cạnh đèn mũi (246,270)–(277,291)
#   Tờ sau b1/cat/rear.png: biển "XR-30" giữa đuôi giữa hai đèn đỏ nhỏ. Tờ trên b1/cat/top.png: "30" đỏ trên nóc đuôi (đọc khi mũi ở trên).
#   Vành bánh (tờ phối cảnh, bánh 1 gần): lõi đỏ có hoa 8 cánh tối, chữ đỏ "XR-30" dưới lõi, 2 cụm vạch đỏ — dựng một lần trong hệ
#   bánh rồi làm con của 6 EMPTY bánh (quay theo bánh).
#   Sọc đỏ trên nóc của tờ trên KHÔNG đặt: tờ trên vẽ 3 trục bánh cách đều, lệch tờ phối cảnh (anh chốt phối cảnh), và vùng sọc nằm dưới bệ phóng.
# Ra: b5/xe-decal.blend · b5/decal.json · b5/xem-phoi-canh-decal.png · b5/xem-decal-hong.png · b5/xem-decal-mui.png
#     b5/xem-decal-duoi.png · b5/xem-decal-noc.png · b5/xem-decal-vanh.png · b5/doi-chieu-decal.png
# Chạy (iMac): /Applications/Blender.app/Contents/MacOS/Blender -b -P b5/decal.py
# tra-repo-ok: keo dán bpy chiếu decal thủ tục cho mẫu xr30 nội bộ.
import os, json, math, importlib.util, subprocess
import bpy
from mathutils import Vector, Matrix

T = os.path.dirname(os.path.abspath(__file__)); B4 = os.path.join(T, '..', 'b4'); B2 = os.path.join(T, '..', 'b2')
sp = importlib.util.spec_from_file_location('chung', os.path.join(B4, 'chung.py')); CH = importlib.util.module_from_spec(sp); sp.loader.exec_module(CH)
CH.T = T   # ảnh chụp ra b5/

bpy.ops.wm.open_mainfile(filepath=os.path.join(B4, 'xe-be-phong.blend'))
sc = bpy.context.scene; VLY = bpy.context.view_layer
VL = {'do': CH.vat_lieu('b5-decal-do', (0.86, 0.07, 0.05)), 'toi': CH.vat_lieu('b5-decal-toi', (0.07, 0.07, 0.08)),
      'trang': CH.vat_lieu('b5-decal-trang', (0.92, 0.92, 0.9))}
FONT = {k: bpy.data.fonts.load(f'/System/Library/Fonts/Supplemental/{f}', check_existing=True)
        for k, f in (('so', 'Impact.ttf'), ('nghieng', 'Arial Bold Italic.ttf'), ('khoi', 'Arial Black.ttf'), ('dam', 'Arial Bold.ttf'))}
W_, H_ = 1090, 572
CAM = json.load(open(os.path.join(B2, 'camera-pc.json')))['cam']
C0, TG, CU, F = Vector(CAM[:3]), Vector(CAM[3:6]), CAM[6], CAM[7]
FW = (TG - C0).normalized(); _r = FW.cross(Vector((0, 0, 1))).normalized(); _u = _r.cross(FW)
R2 = math.cos(CU) * _r + math.sin(CU) * _u; U2 = -math.sin(CU) * _r + math.cos(CU) * _u
DG = None


def dg_moi():
    global DG
    VLY.update(); DG = bpy.context.evaluated_depsgraph_get()


def tia(o, d):
    ok, p, n, _i, ob, _m = sc.ray_cast(DG, Vector(o), Vector(d).normalized())
    return (p, n.normalized(), ob.name) if ok else None


def tia_to(u, v):
    """tia từ máy phối cảnh qua điểm ảnh (u, v) của tờ → (điểm, pháp tuyến hướng về máy, tên vật)"""
    d = (FW + R2 * ((u - W_ / 2) / F) - U2 * ((v - H_ / 2) / F)).normalized()
    h = tia(C0, d); assert h, f'tia tờ trượt ở ({u},{v})'
    p, n, ob = h
    return p, (n if n.dot(d) < 0 else -n), ob


def he(n, len_=None):
    """hệ trục decal tại pháp tuyến n: phải, lên, n. Mặt nằm ngang → lên = về mũi (-x), như tờ trên."""
    up = Vector((-1, 0, 0)) if abs(n.z) > 0.9 else (Vector((0, 0, 1)) - n * n.z).normalized()
    return up.cross(n).normalized(), up, n


def chu(body, font):
    """chữ → (đỉnh 2D giữa tâm, mặt, rộng, cao)"""
    cu = bpy.data.curves.new('tam-chu', 'FONT'); cu.body = body; cu.font = FONT[font]; cu.align_x = 'CENTER'; cu.align_y = 'CENTER'
    ob = bpy.data.objects.new('tam-chu', cu); sc.collection.objects.link(ob); VLY.update()
    me = bpy.data.meshes.new_from_object(ob.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    v = [Vector((p.co.x, p.co.y)) for p in me.vertices]; f = [tuple(p.vertices) for p in me.polygons]
    bpy.data.objects.remove(ob); bpy.data.curves.remove(cu); bpy.data.meshes.remove(me)
    x0, x1 = min(p.x for p in v), max(p.x for p in v); y0, y1 = min(p.y for p in v), max(p.y for p in v)
    c = Vector(((x0 + x1) / 2, (y0 + y1) / 2))
    return [p - c for p in v], f, x1 - x0, y1 - y0


def luoi(w, h, nx=8, ny=4, c=(0, 0)):
    """chữ nhật chia lưới (để chiếu ôm mặt cong)"""
    v = [Vector((c[0] - w / 2 + w * i / nx, c[1] - h / 2 + h * j / ny)) for j in range(ny + 1) for i in range(nx + 1)]
    f = [(j * (nx + 1) + i, j * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i) for j in range(ny) for i in range(nx)]
    return v, f


def vien(w, h, t):
    """khung chữ nhật rỗng dày t"""
    out = ([], [])
    for c, ww, hh in (((0, (h - t) / 2), w, t), ((0, -(h - t) / 2), w, t), ((-(w - t) / 2, 0), t, h - 2 * t), (((w - t) / 2, 0), t, h - 2 * t)):
        v, f = luoi(ww, hh, 2, 1, c); o = len(out[0]); out[0].extend(v); out[1].extend(tuple(i + o for i in x) for x in f)
    return out


def dan(g, k, vf, p0, khung, sx=1.0, sy=1.0, nhich=0.006, chieu=True):
    """dán hình 2D vf lên mặt tại p0 theo khung (phải, lên, n); chiếu từng đỉnh xuống mặt thân rồi nhích ra theo pháp tuyến"""
    r, u, n = khung; vs = []
    for q in vf[0]:
        w = p0 + r * (q.x * sx) + u * (q.y * sy)
        if chieu:
            h = tia(w + n * 0.35, -n)
            if h and (h[0] - w).length < 0.3: w = h[0] + (h[1] if h[1].dot(n) > 0 else -h[1]) * nhich
            else: w = w + n * nhich
        else: w = w + n * nhich
        vs.append(w)
    g[k].them((vs, vf[1]))


def do_khung(box):
    """đo một decal trên tờ: tâm, pháp tuyến, rộng, cao (m) theo hệ decal"""
    u0, v0, u1, v1 = box; uc, vc = (u0 + u1) / 2, (v0 + v1) / 2
    p, n, ob = tia_to(uc, vc); r, up, _ = he(n)
    # mép: cắt tia mép với MẶT PHẲNG tiếp xúc tại tâm (không bắn vào thân — tia sượt mép trúng mặt khác, phình kích thước)
    def mp(u, v):
        d = (FW + R2 * ((u - W_ / 2) / F) - U2 * ((v - H_ / 2) / F)).normalized()
        return C0 + d * ((p - C0).dot(n) / d.dot(n))
    pl, pr, pt, pb = mp(u0, vc), mp(u1, vc), mp(uc, v0), mp(uc, v1)
    return {'p': p, 'n': n, 'vao': ob, 'rong': abs((pr - pl).dot(r)), 'cao': abs((pt - pb).dot(up))}


def doi_xung(m):
    """bên khuất: lấy đối xứng y rồi tìm lại mặt thật"""
    p = Vector((m['p'].x, -m['p'].y, m['p'].z)); n = Vector((m['n'].x, -m['n'].y, m['n'].z))
    h = tia(p + n * 0.5, -n); assert h, 'tia đối xứng trượt'
    return dict(m, p=h[0], n=n, vao=h[2])


DS = []; VAT = []   # VAT: (tên, gop, cha) — tạo object SAU khi đo hết, để tia không chạm decal vừa dựng
GOC = bpy.data.collections.new('decal'); sc.collection.children.link(GOC)


def ghi(ten, g, m, noi_dung, font, mau, mat, cha=None, kt=None):
    r, u, n = he(m['n']) if cha is None else (Vector((-1, 0, 0)), Vector((0, 0, 1)), Vector((0, 1, 0)))
    xo = Matrix((r, u, n)).transposed().to_euler()
    VAT.append((ten, g, cha))
    DS.append({'ten': ten, 'noi_dung': noi_dung, 'font': font, 'mau': mau,
               'tam': [round(c, 3) for c in m['p']], 'kt': kt or [round(m['rong'], 3), round(m['cao'], 3)],
               'phap_tuyen': [round(c, 3) for c in m['n']], 'xoay_do': [round(math.degrees(a), 1) for a in xo],
               'gan': {'vao': cha or m['vao'], 'mat': mat, 'diem': [round(c, 3) for c in m['p']]}})


# ── 1. vành bánh: đo mặt đĩa + mặt lõi trên bánh phải 1 (xoay 0 → hệ bánh = hệ xe), lúc bánh còn hiện
dg_moi()
BX, BY, BZ = 1.3, 1.42, 0.895
Y_DIA = tia((BX, 4, BZ + 0.55), (0, -1, 0))[0].y - BY
Y_LOI = tia((BX + 0.15, 4, BZ), (0, -1, 0))[0].y - BY
print('vành: mặt đĩa y', round(Y_DIA, 3), '· mặt lõi y', round(Y_LOI, 3))

# ── tắt các cụm B4 khi đo thân (tia chỉ chạm thân B2)
TAT = ['ang-ten', 'be-phong', 'cap', 'den', 'giam-chan']
for lc in VLY.layer_collection.children:
    if lc.name in TAT: lc.exclude = True
dg_moi()

# ── 2. "30" đỏ hông sau (Impact), hai bên
m30 = do_khung((700, 180, 781, 251)); V30 = chu('30', 'so')
# mặt hông ở đây gần như song song tia nhìn → bề ngang đo được rất nhạy; giữ tỉ lệ chữ Impact, lấy theo chiều CAO (đo chắc)
#   tờ vẽ "30" khối bè (rộng ≈ 1,65 × cao); thân B2 lệch phối cảnh nên đo ngang ra 1,1 m (kéo dãn), đo cao chắc → rộng = 1,65 × cao.
#   Tờ: bó cáp cắt qua phần dưới chữ, không qua giữa → nâng 5 cm.
m30['rong'] = m30['cao'] * 1.65; m30['p'] = m30['p'] + Vector((0, 0, 0.05))
for ts, m in (('t', m30), ('p', doi_xung(m30))):
    g = {k: CH.Gop() for k in VL}; dan(g, 'do', V30[:2], m['p'], he(m['n']), m['rong'] / V30[2], m['cao'] / V30[3])
    ghi(f'decal-30-{ts}', g, m, '30', 'Impact', 'đỏ', 'hông sau, trên bó cáp')

# ── 3. "SCORPION" nghiêng hông (đen), hai bên
msc = do_khung((622, 279, 695, 301)); VSC = chu('SCORPION', 'nghieng')
for ts, m in (('t', msc), ('p', doi_xung(msc))):
    g = {k: CH.Gop() for k in VL}; dan(g, 'toi', VSC[:2], m['p'], he(m['n']), m['rong'] / VSC[2], m['cao'] / VSC[3])
    ghi(f'decal-scorpion-hong-{ts}', g, m, 'SCORPION', 'Arial Bold Italic', 'đen', 'hông dưới, dưới chữ 30')

# ── 4. mũi: tấm tối + "SCORPION" trắng (giữa, một cái)
mtam = do_khung((100, 218, 183, 247)); mchu = do_khung((112, 226, 169, 239)); VM = chu('SCORPION', 'khoi')
# tấm nằm giữa mũi: ép y = 0, giữ x/z đo được, tìm lại mặt thật
h = tia((mtam['p'].x - 1.0, 0, mtam['p'].z), (1, 0, 0)); mtam = dict(mtam, p=h[0], n=-h[1] if h[1].x > 0 else h[1], vao=h[2])
g = {k: CH.Gop() for k in VL}; kh = he(mtam['n'])
dan(g, 'toi', luoi(mtam['rong'], mtam['cao'], 10, 4), mtam['p'], kh, nhich=0.008)
dan(g, 'trang', VM[:2], mtam['p'] + kh[1] * 0.0, kh, mchu['rong'] / VM[2], mchu['cao'] / VM[3], nhich=0.014)
ghi('decal-scorpion-mui', g, mtam, 'SCORPION (tấm tối)', 'Arial Black', 'trắng trên tấm đen', 'mặt mũi, trên lưới tản nhiệt')

# ── 5. nhãn "Z-3" cạnh đèn mũi: khung đỏ + chữ đỏ, hai bên
mz = do_khung((246, 270, 277, 291)); VZ = chu('Z-3', 'khoi')
for ts, m in (('t', mz), ('p', doi_xung(mz))):
    g = {k: CH.Gop() for k in VL}; kh = he(m['n'])
    dan(g, 'trang', luoi(m['rong'], m['cao'], 3, 2), m['p'], kh, nhich=0.006)
    dan(g, 'do', vien(m['rong'], m['cao'], 0.018), m['p'], kh, nhich=0.009)
    dan(g, 'do', VZ[:2], m['p'], kh, m['rong'] * 0.72 / VZ[2], m['cao'] * 0.6 / VZ[3], nhich=0.011)
    ghi(f'decal-z3-{ts}', g, m, 'Z-3 (khung đỏ)', 'Arial Black', 'đỏ trên trắng', 'hông mũi, cạnh cụm đèn')

# ── 6. biển "XR-30" giữa đuôi (tờ sau): giữa hai đèn đỏ nhỏ |y| 0,53, thấp hơn đèn hậu
h = tia((12, 0, 1.86), (-1, 0, 0)); md = {'p': h[0], 'n': Vector((1, 0, 0)), 'vao': h[2], 'rong': 0.6, 'cao': 0.17}
VX = chu('XR-30', 'dam'); g = {k: CH.Gop() for k in VL}; kh = he(md['n'])
dan(g, 'trang', luoi(0.6, 0.17, 4, 2), md['p'], kh, nhich=0.01)
dan(g, 'toi', vien(0.6, 0.17, 0.015), md['p'], kh, nhich=0.013)
dan(g, 'toi', VX[:2], md['p'], kh, 0.44 / VX[2], 0.1 / VX[3], nhich=0.015)
ghi('decal-xr30-duoi', g, md, 'XR-30 (biển)', 'Arial Bold', 'đen trên trắng', 'mặt sau đuôi, giữa hai đèn đỏ nhỏ')

# ── 7. "30" đỏ trên nóc đuôi (tờ trên), giữa, sau đuôi bệ phóng
h = tia((8.62, 0, 8), (0, 0, -1)); mn = {'p': h[0], 'n': Vector((0, 0, 1)), 'vao': h[2], 'rong': 0.5, 'cao': 0.34}
g = {k: CH.Gop() for k in VL}; dan(g, 'do', V30[:2], mn['p'], he(mn['n']), 0.5 / V30[2], 0.34 / V30[3])
ghi('decal-30-noc', g, mn, '30', 'Impact', 'đỏ', 'nóc đuôi, giữa (đọc từ trên, mũi phía trước)')

# ── 8. vành bánh: dựng một lần trong hệ bánh (mặt ngoài = +y), con của 6 EMPTY bánh
VB = chu('XR-30', 'dam')
for b in [o for o in bpy.data.objects if o.type == 'EMPTY' and o.name.startswith('banh-')]:
    g = {k: CH.Gop() for k in VL}; khb = (Vector((-1, 0, 0)), Vector((0, 0, 1)), Vector((0, 1, 0)))
    o_loi, o_dia = Vector((0, Y_LOI, 0)), Vector((0, Y_DIA, 0))
    dia = ([Vector((0.27 * math.cos(2 * math.pi * i / 40), 0.27 * math.sin(2 * math.pi * i / 40))) for i in range(40)], [tuple(range(40))])
    dan(g, 'do', dia, o_loi, khb, nhich=0.004, chieu=False)
    for k in range(8):                                              # hoa 8 cánh tối
        a = math.pi * k / 4; ca, sa = math.cos(a), math.sin(a)
        canh = [Vector((0.115 + 0.095 * math.cos(t) , 0.032 * math.sin(t))) for t in [2 * math.pi * i / 16 for i in range(16)]]
        dan(g, 'toi', ([Vector((q.x * ca - q.y * sa, q.x * sa + q.y * ca)) for q in canh], [tuple(range(16))]), o_loi, khb, nhich=0.007, chieu=False)
    nhuy = ([Vector((0.045 * math.cos(2 * math.pi * i / 16), 0.045 * math.sin(2 * math.pi * i / 16))) for i in range(16)], [tuple(range(16))])
    dan(g, 'do', nhuy, o_loi, khb, nhich=0.009, chieu=False)
    dan(g, 'do', (VB[0], VB[1]), o_dia + Vector((0, 0, -0.56)), khb, 0.3 / VB[2], 0.075 / VB[3], nhich=0.004, chieu=False)
    for gc in (150, 35):                                            # 2 cụm vạch đỏ trên đĩa
        a = math.radians(gc); c = Vector((0.5 * math.cos(a), 0.5 * math.sin(a)))
        for j in range(3):
            vv, ff = luoi(0.035, 0.11, 1, 1, (c.x + (j - 1) * 0.05, c.y))
            dan(g, 'do', (vv, ff), o_dia, khb, nhich=0.004, chieu=False)
    m = {'p': b.matrix_world @ Vector((0, Y_LOI, 0)), 'n': (b.matrix_world.to_3x3() @ Vector((0, 1, 0))).normalized(), 'vao': b.name, 'rong': 0.76, 'cao': 0.76}
    ghi(f'decal-vanh-{b.name}', g, m, 'hoa 8 cánh trên lõi đỏ + XR-30 + 2 cụm vạch', 'Arial Bold', 'đỏ / đen', 'mặt ngoài vành (quay theo bánh)', cha=b.name, kt=[0.76, 0.76])

# ── tạo object, bật lại các cụm B4
for ten, g, cha in VAT:
    obs = CH.gan_vat(ten, g, VL, GOC, thanh_phan='decal', gan_vao=cha or '')
    if cha:
        for o in obs: o.parent = bpy.data.objects[cha]; o.matrix_parent_inverse = Matrix.Identity(4)
for lc in VLY.layer_collection.children:
    if lc.name in TAT: lc.exclude = False
dg_moi()
for d in DS: print(f"{d['ten']:28s} tâm {d['tam']} kt {d['kt']} vào {d['gan']['vao']}")

json.dump({'so_decal': len(DS), 'decal': DS, 'mat_vanh': {'y_dia': round(Y_DIA, 3), 'y_loi': round(Y_LOI, 3)},
           'chua_dat': 'sọc đỏ nóc ở tờ trên: tờ trên vẽ trục bánh cách đều lệch tờ phối cảnh, vùng sọc nằm dưới bệ phóng',
           'nguon': 'chiếu tia máy phối cảnh b2/camera-pc.json qua khung điểm ảnh tờ b1/cat/phoi-canh.png · tờ sau rear.png · tờ trên top.png · bên khuất đối xứng'},
          open(os.path.join(T, 'decal.json'), 'w'), ensure_ascii=False, indent=1)
print('decal', len(DS))

M = CH.May(sc)
M.chup_pc('xem-phoi-canh-decal.png')
M.chup('xem-decal-hong.png', (0, 1, 0), 9.8, 3.6, (4.55, 0, 1.75), px=130)
M.chup('xem-decal-mui.png', (1.0, 0.45, -0.15), 2.8, 1.6, (0.15, 0, 1.75), px=300)
M.chup('xem-decal-duoi.png', (-1.0, 0, 0), 2.8, 1.6, (9.0, 0, 1.9), px=260)
M.chup('xem-decal-noc.png', (0.02, 0, -1), 3.2, 2.6, (8.0, 0, 2.8), px=200)
M.chup('xem-decal-vanh.png', (0, 1, 0), 2.2, 2.2, (1.3, -1.42, 0.895), px=260)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(T, 'xe-decal.blend'))
subprocess.run(['python3', os.path.join(B4, 'doi_chieu.py'), '../b5/xem-phoi-canh-decal.png', '../b5/doi-chieu-decal.png', 'decal'], check=True)
print('xong →', T)
