# BƯỚC 3 · ĐẶT TẤM bằng CẮT CHÍNH MẶT KHỐI (làm lại 06/12/2026 — bản chiếu lưới cũ trát tấm tối lên vách nghiêng):
#   1. mở b2/xe-khoi.blend; mọi tam giác của khối thân xếp theo PHÁP TUYẾN vào hình nhìn thấy nó rõ nhất:
#        nóc / dốc (n.z ≥ 0,5)  → TOP      · mặt sau (n.x ≥ 0,5) → REAR
#        hông (|n.y| ≥ 0,5)     → HÔNG: chưa có hình hông → cắt theo đường ghép x của dải ngoài TOP (suy, ghi rõ nguồn)
#        mặt trước (n.x ≤ −0,5) → một tấm mỗi mặt · đáy (n.z ≤ −0,5) → bỏ (không nhìn thấy)
#      → mặt nào nghiêng quá 60° so với hướng nhìn của hình thì hình đó KHÔNG được đặt tấm lên mặt ấy.
#   2. mỗi tam giác cắt (trong mặt phẳng chiếu của hình nguồn) theo hình chữ nhật tấm của b3/tam.json, co NHO để chừa khe,
#      rồi NÂNG ngược về đúng mặt phẳng tam giác → tấm nằm trên mặt khối thật: dốc theo kính, gãy theo mũi lục giác, cong theo đuôi.
#   3. chỉ giữ phần NHÌN THẤY từ hình nguồn (bắn tia theo ô 5 cm, trúng đúng chỗ đó mới giữ) → không có tấm chìm trong khối khác.
#   4. tấm = mỗi (tấm, khối, cụm mặt cùng hướng ±10°) một vật; nổi khỏi mặt theo pháp tuyến + dày (Solidify).
# Ra: b3/xe-tam.blend · b3/vi-tri-tam.json (tấm: tâm, pháp tuyến, lệch pháp tuyến so mặt khối, góc nhìn của hình nguồn)
#     cham-top.png / cham-rear.png (máy chấm) · xem-*.png (anh xem, nền xám) · xem-phoi-canh.png (máy ảnh khớp phối cảnh ở B2)
# Chạy (iMac): /Applications/Blender.app/Contents/MacOS/Blender -b -P b3/dung.py
# tra-repo-ok: keo dán bpy cho bảng tấm nội bộ; cắt đa giác Sutherland–Hodgman vài dòng.
import os, json, math
import bpy
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree

T = os.path.dirname(os.path.abspath(__file__)); B1 = os.path.join(T, '..', 'b1'); B2 = os.path.join(T, '..', 'b2')
TAM = json.load(open(os.path.join(T, 'tam.json'))); O = TAM['o_luoi_m']; MIEN = TAM['mien']
bpy.ops.wm.open_mainfile(filepath=os.path.join(B2, 'xe-khoi.blend'))
sc = bpy.context.scene

THAN = ('than', 'cabin', 'mui', 'duoi')               # khối thân: tấm bám vào đây
THEM = {'top': (), 'rear': ('bp-', 'den-noc'), 'hong': (), 'truoc': ()}   # REAR vẽ cả bệ phóng + đèn nóc
AN_TOP = ('bp-', 'den-noc', 'ang-ten')               # TOP tờ gốc không vẽ bệ phóng / đèn / ăng-ten → ẩn khi chấm TOP
NHO = 0.01                       # co mỗi cạnh tấm (m) → khe 2 cm, ≈ 2,4 px ở 120 px/m
NOI = {'tam': 0.012, 'toi': 0.024}
DAY = 0.008                      # dày tấm (Solidify, lùi vào trong)
O_THAY = 0.05                    # ô kiểm nhìn thấy (m)
COS_NHIN = 0.5                   # ≤ 60° so hướng nhìn của hình nguồn
GOC_CUM = 10.0                   # gộp mặt cùng hướng trong ±10° thành một tấm
VO = 1e3

# hình nguồn: hướng tia (từ máy ảnh vào xe) + trục (a, b) của mặt phẳng chiếu
HINH = {
    'top':  dict(tia=Vector((0, 0, -1)), ab=lambda p: (p.x, p.y), len3=lambda a, b: Vector((a, b, 0))),
    'rear': dict(tia=Vector((-1, 0, 0)), ab=lambda p: (p.z, p.y), len3=lambda a, b: Vector((0, b, a))),
    'hong-p': dict(tia=Vector((0, -1, 0)), ab=lambda p: (p.x, p.z), len3=lambda a, b: Vector((a, 0, b))),
    'hong-t': dict(tia=Vector((0, 1, 0)), ab=lambda p: (p.x, p.z), len3=lambda a, b: Vector((a, 0, b))),
    'truoc': dict(tia=Vector((1, 0, 0)), ab=lambda p: (p.z, p.y), len3=lambda a, b: Vector((0, b, a))),
}


def phan_loai(n):
    if n.z >= COS_NHIN and n.z >= n.x: return 'top'
    if n.x >= COS_NHIN: return 'rear'
    if n.y >= COS_NHIN: return 'hong-p'
    if n.y <= -COS_NHIN: return 'hong-t'
    if n.x <= -COS_NHIN: return 'truoc'
    return None   # đáy hoặc chéo xuống


def cat(poly, a0, a1, b0, b1):
    """Sutherland–Hodgman: đa giác 2D ∩ chữ nhật [a0,a1]×[b0,b1]."""
    for k, v, s in ((0, a0, 1), (0, a1, -1), (1, b0, 1), (1, b1, -1)):
        if not poly: return []
        ra = []
        for i in range(len(poly)):
            p, q = poly[i - 1], poly[i]; tp, tq = s * (p[k] - v) >= 0, s * (q[k] - v) >= 0
            if tq:
                if not tp: t = (v - p[k]) / (q[k] - p[k]); ra.append((p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])))
                ra.append(q)
            elif tp: t = (v - p[k]) / (q[k] - p[k]); ra.append((p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])))
        poly = ra
    return poly if len(poly) >= 3 else []


def dien_tich(poly):
    return 0.5 * abs(sum(poly[i - 1][0] * poly[i][1] - poly[i][0] * poly[i - 1][1] for i in range(len(poly))))


def khoi_cho(h):
    pre = THAN + THEM.get(h, ())
    return [ob for ob in sc.objects if ob.type == 'MESH' and ob.name.startswith(pre)]


def bvh_cho(obs):
    vs, fs = [], []
    for ob in obs:
        M = ob.matrix_world; k = len(vs); vs += [M @ v.co for v in ob.data.vertices]; fs += [[k + i for i in p.vertices] for p in ob.data.polygons]
    return BVHTree.FromPolygons(vs, fs)


def tam_giac(ob):
    """→ [(3 đỉnh thế giới, pháp tuyến, chỉ số mặt gốc)]"""
    me = ob.data; me.calc_loop_triangles(); M = ob.matrix_world; N = M.to_3x3().inverted().transposed(); ra = []
    for t in me.loop_triangles:
        p = [M @ me.vertices[i].co for i in t.vertices]; n = (p[1] - p[0]).cross(p[2] - p[0])
        if n.length < 1e-9: continue
        ra.append((p, n.normalized(), t.polygon_index))
    return ra


def nang(h, ab, p0, n):
    """điểm (a, b) trên mặt phẳng chiếu của hình h → giao đường nhìn với mặt phẳng tam giác (p0, n)."""
    q = HINH[h]['len3'](*ab); e = HINH[h]['tia']; d = n.dot(e)
    return q + e * (n.dot(p0 - q) / d)


def hcn_cua(h):
    """các hình chữ nhật tấm (a0, a1, b0, b1, tên, loại, nguồn) của hình nguồn h (đã co NHO)."""
    bien = []
    if h in ('top', 'rear'):
        for x in TAM['tam']:
            if x['hinh'] != h: continue
            if x['loai'] == 'tam':
                bien.append((x['a'][0] + NHO, x['a'][1] - NHO, x['b'][0] + NHO, x['b'][1] - NHO, x['ten'], 'tam', 'đường ghép tờ gốc ' + h.upper()))
        return bien
    if h.startswith('hong'):   # chưa có hình hông: đường ghép x của dải ngoài TOP kéo xuống hông
        dai = TAM['doc']['top']['dai'][-1]; moc = [-VO] + dai['duong_ghep_a'] + [VO]
        return [(moc[i] + (NHO if i else 0), moc[i + 1] - (NHO if i < len(moc) - 2 else 0), -VO, VO, f'tam-{h}-{i}', 'tam',
                 'SUY: đường ghép x dải ngoài TOP kéo xuống hông (tờ không có hình hông)') for i in range(len(moc) - 1)]
    return [(-VO, VO, -VO, VO, 'tam-truoc', 'tam', 'một tấm mỗi mặt trước (tờ không có hình trước)')]


def toi_cua(h):
    """tấm tối của hình h → các hình chữ nhật theo dòng ô lưới (bỏ ô vắt qua đường ghép để viền nắp vẫn hiện)."""
    if h not in ('top', 'rear'): return []
    duong = []
    for x in TAM['tam']:
        if x['hinh'] == h and x['loai'] == 'tam':
            duong += [('a', v, x['b']) for v in x['a']] + [('b', v, x['a']) for v in x['b']]

    def tren_khe(a0, a1, b0, b1):
        for tr, v, k in duong:
            if tr == 'a' and a0 - NHO < v < a1 + NHO and k[0] < (b0 + b1) / 2 < k[1]: return True
            if tr == 'b' and b0 - NHO < v < b1 + NHO and k[0] < (a0 + a1) / 2 < k[1]: return True
        return False
    ra = []
    for x in TAM['tam']:
        if x['hinh'] != h or x['loai'] != 'toi': continue
        dong = {}
        for r, c in x['o']: dong.setdefault(r, []).append(c)
        for r, cs in dong.items():
            cs.sort(); a0 = MIEN[h]['a'][0] + r * O; chuoi = []
            for c in cs:
                b0 = MIEN[h]['b'][0] + c * O
                if tren_khe(a0, a0 + O, b0, b0 + O): chuoi.append(None); continue
                if chuoi and chuoi[-1] and abs(chuoi[-1][1] - b0) < 1e-6: chuoi[-1][1] = b0 + O
                else: chuoi.append([b0, b0 + O])
            ra += [(a0, a0 + O, b0, b1, x['ten'], 'toi', 'vùng tối tờ gốc ' + h.upper()) for b0, b1 in (c for c in chuoi if c)]
    return ra


def o_luoi(poly):
    """chia đa giác 2D theo lưới O_THAY (bám lưới thế giới) → các mảnh con."""
    A = [p[0] for p in poly]; B = [p[1] for p in poly]; ra = []
    for i in range(math.floor(min(A) / O_THAY), math.ceil(max(A) / O_THAY)):
        for j in range(math.floor(min(B) / O_THAY), math.ceil(max(B) / O_THAY)):
            m = cat(poly, i * O_THAY, (i + 1) * O_THAY, j * O_THAY, (j + 1) * O_THAY)
            if m and dien_tich(m) > 1e-7: ra.append(m)
    return ra


# ── 1–3: cắt, nâng, lọc nhìn thấy ──
#   mặt nhìn rõ (≤ 60°) từ CẢ TOP lẫn REAR (dốc sau, vát góc) → cắt theo đường ghép của CẢ HAI tờ: hình nhìn thẳng hơn cắt trước,
#   hình kia cắt tiếp những mảnh nó thấy được trong miền của nó. Tấm tối: hình nào nhìn rõ mặt đó thì đặt vùng tối của hình đó.
# vật che: bánh, giảm chấn, tay đòn, dè bánh không mang tấm nhưng che mặt thân sau chúng (B6 đo: tấm tối REAR dán lên mặt x 5,6 sau giảm chấn 2t-1 → bánh 2 kẹt 0°)
CHE = ('banh', 'giam-chan', 'tay-duoi', 'dum')
BV = {h: bvh_cho(khoi_cho(h) + [ob for ob in sc.objects if ob.type == 'MESH' and ob.name.startswith(CHE)]) for h in HINH}
SANG = {h: hcn_cua(h) for h in HINH}; TOI = {h: toi_cua(h) for h in ('top', 'rear')}


def trong_mien(h, ab):
    return h in MIEN and MIEN[h]['a'][0] <= ab[0] <= MIEN[h]['a'][1] and MIEN[h]['b'][0] <= ab[1] <= MIEN[h]['b'][1]


def thay_tu(h, c3):
    e = HINH[h]['tia']; t = BV[h].ray_cast(c3 - e * 30, e)
    return t[0] is not None and (t[0] - c3).length < 0.004


def cat3(h, q3, rects, p0, n):
    p2 = [HINH[h]['ab'](p) for p in q3]
    for r in rects:
        m = cat(p2, *r[:4])
        if m: yield r, [nang(h, x, p0, n) for x in m]


def giu_thay(h, q3, p0, n):
    """chia mảnh theo ô lưới của hình h, chỉ giữ ô hình h nhìn thấy đúng chỗ."""
    ra = []
    for con in o_luoi([HINH[h]['ab'](p) for p in q3]):
        c2 = (sum(x[0] for x in con) / len(con), sum(x[1] for x in con) / len(con))
        if thay_tu(h, nang(h, c2, p0, n)): ra.append([nang(h, x, p0, n) for x in con])
    return ra


nhom = {}   # (tên tấm, khối, cụm) → {'poly': [[3D]], 'n': [...], 'loai', 'nguon', 'hinh', 'mat'}
cum = {}    # (tên tấm, khối) → [(pháp tuyến đại diện, chỉ số cụm)]
for ob in khoi_cho('rear'):
    la_them = ob.name.startswith(THEM['rear'])
    for p3, n, pi in tam_giac(ob):
        goc = sorted(((-n.dot(HINH[h]['tia']), h) for h in ('top', 'rear') if not (la_them and h != 'rear')), reverse=True)
        views = [h for c, h in goc if c >= COS_NHIN]
        if not views:
            h = phan_loai(n)
            if la_them or h not in ('hong-p', 'hong-t', 'truoc') or -n.dot(HINH[h]['tia']) < COS_NHIN: continue
            views = [h]
        h1 = views[0]; manh = [((r,), q) for r, q in cat3(h1, p3, SANG[h1], p3[0], n)]
        for h2 in views[1:]:
            moi = []
            for rs, q in manh:
                c3 = sum(q, Vector()) / len(q)
                if not (trong_mien(h2, HINH[h2]['ab'](c3)) and thay_tu(h2, c3)): moi.append((rs, q)); continue
                moi += [(rs + (r,), q2) for r, q2 in cat3(h2, q, SANG[h2], p3[0], n)]
            manh = moi
        ds_manh = [(rs, q, h1, views) for rs, q in manh]
        for h in views:
            ds_manh += [((r,), q, h, [h]) for r, q in cat3(h, p3, TOI.get(h, []), p3[0], n)]
        for rs, q, hv, vs in ds_manh:
            giu = giu_thay(hv, q, p3[0], n)
            if not giu: continue
            ten = '+'.join(r[4] for r in rs); loai = rs[0][5]
            k = (ten, ob.name); ds = cum.setdefault(k, []); ci = next((i for nr, i in ds if math.degrees(nr.angle(n)) <= GOC_CUM), None)
            if ci is None: ci = len(ds); ds.append((n.copy(), ci))
            g = nhom.setdefault((ten, ob.name, ci), {'poly': [], 'n': [], 'loai': loai, 'nguon': ' + '.join(dict.fromkeys(r[6] for r in rs)),
                                                     'hinh': hv, 'hinh_cat': list(vs) if loai == 'tam' else [hv], 'tam_goc': [r[4] for r in rs], 'mat': set()})
            for con in giu:
                g['poly'].append([x + n * NOI[loai] for x in con]); g['n'].append(n.copy())
            g['mat'].add(pi)

# ── 4: dựng vật + Solidify ──
mats = {k: bpy.data.materials.get(k) for k in ('trang', 'den')}
MAU_TOI = (0.03, 0.031, 0.034, 1)   # ra ~48: dưới ngưỡng tối cả hai hình (TOP 95, REAR 65), vẫn sáng hơn khe đen 0 đủ 25
toi = bpy.data.materials.new('toi'); toi.diffuse_color = MAU_TOI; toi.use_nodes = True
next(n for n in toi.node_tree.nodes if n.type == 'BSDF_PRINCIPLED').inputs[0].default_value = MAU_TOI
col = bpy.data.collections.new('tam'); sc.collection.children.link(col)
khoi_n = {}   # pháp tuyến mặt khối gốc (để đo lệch)
vi_tri = []
for (ten, khoi, ci), g in sorted(nhom.items()):
    vs, fs, idx = [], [], {}
    for poly, n in zip(g['poly'], g['n']):
        f = []
        for p in poly:
            k = tuple(round(c, 5) for c in p)
            if k not in idx: idx[k] = len(vs); vs.append(p)
            if not f or f[-1] != idx[k]: f.append(idx[k])
        if len(f) > 2 and f[0] == f[-1]: f.pop()
        if len(set(f)) < 3: continue
        q = [vs[i] for i in f]; nf = (q[1] - q[0]).cross(q[2] - q[0])
        fs.append(f if nf.dot(n) >= 0 else f[::-1])
    if not fs: continue
    tn = f'{ten}·{khoi}·{ci}'
    me = bpy.data.meshes.new(tn); me.from_pydata(vs, [], fs); me.validate(); me.update()
    ob = bpy.data.objects.new(tn, me); col.objects.link(ob)
    me.materials.append(toi if g['loai'] == 'toi' else mats['trang'])
    md = ob.modifiers.new('day', 'SOLIDIFY'); md.thickness = DAY; md.offset = -1
    ob['thanh_phan'] = 'tam'; ob['gan_vao'] = khoi; ob['hinh'] = g['hinh']
    nn = sum(g['n'], Vector()).normalized()
    nm = sum((p.normal for p in me.polygons), Vector()); nm = nm.normalized() if nm.length else nm   # pháp tuyến tấm đo từ lưới đã dựng
    goc_lech = max(math.degrees(p.normal.angle(n)) for p, n in zip(me.polygons, g['n'])) if len(me.polygons) == len(g['n']) else math.degrees(nm.angle(nn))
    c = sum((Vector(v) for v in vs), Vector()) / len(vs)
    vi_tri.append({'ten': tn, 'tam_goc': g['tam_goc'], 'hinh': g['hinh'], 'hinh_cat': g['hinh_cat'], 'loai': g['loai'], 'gan_vao': khoi, 'mat_khoi': sorted(g['mat']),
                   'tam_m': [round(x, 3) for x in c], 'phap_tuyen': [round(x, 3) for x in nn],
                   'lech_phap_tuyen_do': round(goc_lech, 2), 'goc_nhin_do': round(math.degrees(math.acos(max(-1, min(1, -nn.dot(HINH[g['hinh']]['tia']))))), 1),
                   'dien_tich_m2': round(sum(me.polygons[i].area for i in range(len(me.polygons))), 4), 'so_mat': len(fs), 'nguon': g['nguon']})
json.dump({'he_toa_do': 'm · như b2/khoi.json', 'cach': 'cắt mặt khối theo hình nguồn chọn bằng pháp tuyến (b3/dung.py)',
           'tam': vi_tri}, open(os.path.join(T, 'vi-tri-tam.json'), 'w'), ensure_ascii=False, indent=1)
goc = {x['ten'] for x in TAM['tam']}; co = {t for x in vi_tri for t in x['tam_goc']}
print('vật tấm', len(vi_tri), '· tấm tờ gốc có mặt', len(goc & co), '/', len(goc), '· thiếu', sorted(goc - co))

# ── vùng hình nguồn NHÌN RÕ (mặt ≤ 60° so hướng nhìn): máy chấm chỉ chấm trong vùng này ──
#    vách dốc hơn 60° trên tờ TOP / REAR là hình bị ép dẹt — đặt tấm theo đó là trát, chấm theo đó là chấm sai
import numpy as np
for h in ('top', 'rear'):
    obs = [ob for ob in sc.objects if ob.type == 'MESH' and ob.name not in col.objects and not (h == 'top' and ob.name.startswith(AN_TOP))]
    bv = bvh_cho(obs); e = HINH[h]['tia']; M_ = MIEN[h]
    A = np.arange(M_['a'][0] + O / 2, M_['a'][1], O); B = np.arange(M_['b'][0] + O / 2, M_['b'][1], O)
    thay = np.ones((len(A), len(B)), bool)
    for i, a in enumerate(A):
        for j, b in enumerate(B):
            q = HINH[h]['len3'](a, b) - e * 30; t = bv.ray_cast(q, e)
            if t[0] is not None: thay[i, j] = abs(t[1].dot(e)) >= COS_NHIN
    np.save(os.path.join(T, f'thay-{h}.npy'), thay); print(h, 'vùng nhìn rõ', round(float(thay.mean()), 3))

# ── chụp ──
KHUNG = json.load(open(os.path.join(B2, 'khung-chup.json')))
cam = sc.camera; PX = KHUNG['PX']; TAMX = Vector(KHUNG['TAM'])   # cùng khung với B2 → thước doc_to đọc từ b2/khung-chup.json


def chup(ten, x, y, rong, cao):
    cam.data.type = 'ORTHO'
    cam.data.sensor_fit = 'AUTO'   # máy phối cảnh đặt HORIZONTAL → để sót thì ortho_scale tính theo bề ngang, thước px/m sai
    x, y = Vector(x), Vector(y); z = x.cross(y)
    cam.rotation_euler = Matrix((x, y, z)).transposed().to_euler(); cam.location = TAMX + z * 30
    sc.render.resolution_x = round(rong * PX); sc.render.resolution_y = round(cao * PX); cam.data.ortho_scale = max(rong, cao)
    sc.render.filepath = os.path.join(T, ten); bpy.ops.render.render(write_still=True)


def chup_phoi_canh(ten):
    """máy ảnh khớp tờ phối cảnh ở B2 (b2/camera-pc.json, hệ xe; anh chốt 06/12/2026 phối cảnh làm chuẩn) — cùng quy ước b2/khop_pc.py cam()"""
    c = json.load(open(os.path.join(B2, 'camera-pc.json')))['cam']; W, H = 1090, 572
    C, Tg, cu, f = Vector(c[:3]), Vector(c[3:6]), c[6], c[7]
    fw = (Tg - C).normalized(); r = fw.cross(Vector((0, 0, 1))).normalized(); u = r.cross(fw)
    r, u = math.cos(cu) * r + math.sin(cu) * u, -math.sin(cu) * r + math.cos(cu) * u
    cam.data.type = 'PERSP'; cam.data.sensor_fit = 'HORIZONTAL'; cam.data.sensor_width = 36; cam.data.lens = f / W * 36
    cam.data.shift_x = cam.data.shift_y = 0
    cam.location = C; cam.rotation_euler = Matrix((r, u, -fw)).transposed().to_euler()
    sc.render.resolution_x, sc.render.resolution_y = W, H
    sc.render.filepath = os.path.join(T, ten); bpy.ops.render.render(write_still=True)


VIEW = KHUNG['VIEW']
sc.render.engine = 'BLENDER_WORKBENCH'; sh = sc.display.shading
sh.color_type = 'MATERIAL'; sh.show_object_outline = True; sh.object_outline_color = (0, 0, 0); sh.background_type = 'VIEWPORT'
# 1. cho máy chấm: sáng phẳng, nền trong suốt, thân đen (khe giữa hai tấm = nét tối), vật liệu "den" tô tông tấm tối
sh.light = 'FLAT'; sh.show_cavity = False; sh.show_shadows = False; sc.render.film_transparent = True
khe = bpy.data.materials.new('khe'); khe.diffuse_color = (0, 0, 0, 1)
than_ob = [ob for ob in sc.objects if ob.type == 'MESH' and ob.name.startswith(THAN + THEM['rear'])]
VL_TOI = ('den', 'do-sam')   # vật liệu sẫm của B2 (bánh đen, lò xo đỏ sẫm): tờ gốc vẽ chúng thành vùng tối → máy chấm tô tông tấm tối
den_ob = [ob for ob in sc.objects if ob.type == 'MESH' and ob not in than_ob and any(m and m.name in VL_TOI for m in ob.data.materials)]
cu = {ob.name: list(ob.data.materials) for ob in than_ob + den_ob}
for ob in than_ob:
    for i in range(len(ob.data.materials)): ob.data.materials[i] = khe
for ob in den_ob:
    for i, m in enumerate(ob.data.materials):
        if m and m.name in VL_TOI: ob.data.materials[i] = toi
for h in ('top', 'rear'):
    an = [ob for ob in sc.objects if h == 'top' and ob.name.startswith(AN_TOP)]
    for ob in an: ob.hide_render = True
    x, y, r, c = VIEW[h]; chup(f'cham-{h}.png', x, y, r, c)
    for ob in an: ob.hide_render = False
for ob in than_ob + den_ob:
    for i, m in enumerate(cu[ob.name]): ob.data.materials[i] = m
# 2. cho anh xem: nền xám Blender, studio, hõm tối, viền
sc.render.film_transparent = False; sc.world.color = (0.62, 0.66, 0.70)   # Workbench render lấy nền từ world.color, không từ shading
sh.light = 'STUDIO'; sh.show_cavity = True; sh.cavity_type = 'WORLD'; sh.show_shadows = True; sh.shadow_intensity = 0.35
sh.background_color = (0.62, 0.66, 0.70); sh.object_outline_color = (0.05, 0.05, 0.06)
for v, (x, y, r, c) in VIEW.items(): chup(f'xem-{v}.png', x, y, r, c)
d = Vector((-1.0, 1.15, -0.75)).normalized(); xx = d.cross(Vector((0, 0, 1))).normalized(); yy = xx.cross(d)
chup('xem-iso.png', xx, yy, 11.0, 7.0)
chup_phoi_canh('xem-phoi-canh.png')
cam.data.type = 'ORTHO'
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(T, 'xe-tam.blend'))
print('xong →', T)
