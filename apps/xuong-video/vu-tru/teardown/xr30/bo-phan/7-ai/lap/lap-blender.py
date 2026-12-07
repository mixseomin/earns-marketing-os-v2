# Bước B lắp cụm (Blender): đọc tam/<cụm>/dat.json + STL của xuat-stl.py → đặt bản sao (dời / soi gương / co về đúng cỡ khối),
# đo đâm xuyên (BVH, bỏ cặp 'lap'), so tâm với bản khối số đo 6-khoi-3d/xe.glb, xuất <cụm>.glb (m, hệ xe-tâm như xe.glb) + <cụm>.json + ảnh chụp.
# Dùng: Blender -b -P lap-blender.py -- <cụm>
# Hàm đo giao chép từ tong-the/b2/lap/dung/dong-nhat.py (không sửa tệp gốc).
import bpy, bmesh, sys, json, os, math
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree
CUM = sys.argv[sys.argv.index('--') + 1]
L = os.path.dirname(os.path.abspath(__file__)); B = os.path.abspath(os.path.join(L, '..', '..'))
sys.path.insert(0, L); from mau import to_blender, vat_lieu_cua   # màu thật theo ảnh gốc (mau.py), không phải màu dò lỗi
T = os.path.join(L, 'tam', CUM); info = json.load(open(os.path.join(T, 'dat.json')))
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
goc = bpy.data.objects.new(f'xr30-{CUM}', None); sc.collection.objects.link(goc)
tam = lambda b: Vector([(b[k] + b[k + 3]) / 2 for k in range(3)]); co = lambda b: [b[k + 3] - b[k] for k in range(3)]
def co_deu(q, kh):
    """Hệ số co: q[k] = cỡ khối / cỡ bản dựng theo trục k, kh = cỡ khối. Trục CHÍNH (khối > 20 mm và ≥ 15% trục dài nhất) co ĐỀU theo
    hệ số nhỏ nhất → giữ đường cong vỏ / kính. Trục MỎNG của tấm (mái 30 mm, dựng dày 58) co riêng trục đó: chỉ ép bề dày, hình tấm giữ
    nguyên — nếu tính chung thì cả mái ca-bin bị thu còn một nửa. Lệch trong 0,8–1,25 để nguyên."""
    m = max(kh); chinh = [k for k in range(3) if kh[k] > 20 and kh[k] >= 0.15 * m]
    s = min(q[k] for k in chinh) if chinh else 1
    he = [s if (k in chinh and not 0.8 <= s <= 1.25) else 1 for k in range(3)]
    for k in range(3):
        if k not in chinh and kh[k] > 20 and not 0.8 <= q[k] / he[k] <= 1.25: he[k] = q[k]
    return he


# CHI TIẾT VỎ (scripts-khop/vo-bao.json): khối sổ là tấm phẳng, chỉ dùng làm cỡ bao → đích co đều = 'bao'.
VO = json.load(open(os.path.join(B, 'scripts-khop', 'vo-bao.json')))


def xoay_truc(hb, kh):
    """Bản dựng nằm sai trục (de-vu-khi.6: ống dựng dọc x 350 × 80 × 98, khối dọc z 80 × 80 × 350): cỡ sắp xếp khớp nhưng từng trục lệch
    → ma trận hoán trục (det +1) đưa trục dài nhất bản dựng về trục dài nhất khối. Trả None nếu không cần xoay."""
    a, b = co(hb), kh
    if max(a) < 1 or max(b) < 1: return None
    ia, ib = max(range(3), key=lambda k: a[k]), max(range(3), key=lambda k: b[k])
    if ia == ib or a[ia] < 1.8 * sorted(a)[1] or b[ib] < 1.8 * sorted(b)[1]:   # chỉ khi cả hai đều có một trục dài rõ rệt
        # hoặc ĐĨA / VÒNG nằm sai mặt phẳng (lop.1: vòng gai dựng trục x 486 × 1464 × 1464, khối trục y 1400 × 520 × 1400): trục NGẮN rõ rệt khác nhau
        ia, ib = min(range(3), key=lambda k: a[k]), min(range(3), key=lambda k: b[k])
        if ia == ib or a[ia] > 0.6 * sorted(a)[1] or b[ib] > 0.6 * sorted(b)[1]: return None
    M = Matrix.Identity(3); M.zero()
    k3 = 3 - ia - ib; M[ib][ia] = 1; M[ia][ib] = 1; M[k3][k3] = -1   # đổi hai trục + lật trục còn lại để det = +1
    return M.to_4x4()


MAU = [(.85, .35, .25), (.25, .55, .85), (.95, .75, .2), (.35, .75, .4), (.7, .4, .85), (.2, .8, .8), (.9, .5, .6), (.6, .6, .3), (.5, .5, .55)]
bao = {}; objs = []
for n, (i, v) in enumerate(sorted(info.items(), key=lambda x: int(x[0].rsplit('.', 1)[1]))):
    r = bao[i] = dict(ten=v['ten'], chon=v['chon'] and {k: v['chon'][k] for k in ('model', 'diem', 'nguon', 'py')}, loi=v.get('loi'), so_luong=v.get('so_luong'))
    if not v.get('stl'): continue
    bpy.ops.wm.stl_import(filepath=v['stl']); src = bpy.context.selected_objects[0]; me0 = src.data
    d = v['dat']; hb = v['hop_dung']; S = Matrix.Identity(4); he = [1, 1, 1]
    if i in VO and d['kieu'] in ('mot', 'nguyen'):
        d = dict(d, nguon=VO[i]['bao'], dich=[dict(hop=VO[i]['bao'], guong=[1, 1, 1])]); r['vo_bao'] = VO[i]['bao']
    X = xoay_truc(hb, co(d['nguon']))
    if X:   # hoán trục quanh tâm bản dựng, rồi tính lại hộp bản dựng
        th0 = tam(hb); me0.transform(Matrix.Translation(th0) @ X @ Matrix.Translation(-th0))
        vs = [v_.co for v_ in me0.vertices]; hb = [min(p[k] for p in vs) for k in range(3)] + [max(p[k] for p in vs) for k in range(3)]; r['xoay_truc'] = True
    if d['kieu'] in ('mot', 'nguyen'):
        u = d['nguon']
        # CO ĐỀU 3 trục (07/12/2026, điều phối): lấy hệ số nhỏ nhất trong các trục khối > 20 mm để bản dựng nằm gọn trong khối mà giữ nguyên
        # đường cong vỏ / kính (trước: co từng trục về đúng cỡ khối → ca-bin bẹp thành hộp vuông). Lệch trong 0,8–1,25 thì để nguyên.
        he = co_deu([co(u)[k] / max(co(hb)[k], 1e-6) for k in range(3)], co(u))
        S = Matrix.Diagonal(Vector(he + [1]))
        cs = tam(hb)
    else:
        q = [co(hb)[k] / max(co(d['nguon'])[k], 1) for k in range(3)]; r['ti_co_ban_mau'] = [round(x, 2) for x in q]
        # cùng luật co như 'mot' (co đều, hệ số nhỏ nhất); trước đây chỉ 'mot' được co → mam.11 dài 1,46× đâm 148 mm vào mam.4
        he = co_deu([1 / q[k] for k in range(3)], co(d['nguon']))   # co ĐỀU như 'mot'
        S = Matrix.Diagonal(Vector(he + [1]))
        cs = tam(d['nguon'])   # co quanh tâm khối nguồn (giữ độ lệch bản dựng so khối như cũ)
        # tâm bản dựng nằm NGOÀI khối nguồn theo trục nào → model dựng sai chỗ (khung-xuong.4 lệch 225 mm về tâm bánh) → đặt giữa khối theo trục đó
        th = tam(hb); cs = Vector([th[k] if abs(th[k] - cs[k]) > co(d['nguon'])[k] / 2 + 10 else cs[k] for k in range(3)])
        r['dat_giua'] = [k for k in range(3) if cs[k] == th[k] and th[k] != tam(d['nguon'])[k]]
    r['he_co'] = [round(x, 3) for x in he]; r['ban_sao'] = len(d['dich']); r['kieu'] = d['kieu']
    mat = bpy.data.materials.new(i); to_blender(mat, vat_lieu_cua(i) or 'giap_trang')   # trước: chỉ diffuse_color MAU → glTF trắng
    for k, dd in enumerate(d['dich']):
        G = Matrix.Diagonal(Vector(dd['guong'] + [1]))
        M = Matrix.Scale(0.001, 4) @ Matrix.Translation(tam(dd['hop'])) @ G @ S @ Matrix.Translation(-cs)
        me = me0.copy(); me.transform(M)
        if M.determinant() < 0: me.flip_normals()
        me.materials.clear(); me.materials.append(mat)
        o = bpy.data.objects.new(f"{CUM}_{i.replace('.', '-')}_{k + 1}", me); sc.collection.objects.link(o); o.parent = goc
        o['ma'] = i; objs.append(o)
    bpy.data.objects.remove(src, do_unlink=True)
bpy.context.view_layer.update()
# ---- đo đâm xuyên (chép dong-nhat.py)
def hop(os_):
    p = [o.matrix_world @ Vector(c) for o in os_ for c in o.bound_box]
    return Vector([min(v[i] for v in p) for i in range(3)]), Vector([max(v[i] for v in p) for i in range(3)])
def bvh(o):
    bm = bmesh.new(); bm.from_mesh(o.data); bm.transform(o.matrix_world); t = BVHTree.FromBMesh(bm); bm.free(); return t
HUONG = [Vector((0.0123, 0.0071, 1)).normalized(), Vector((0.71, -0.0137, -0.7)).normalized()]
def trong(t, p):
    for h in HUONG:
        n, q = 0, p.copy()
        for _ in range(40):
            loc, _n, _i, _d = t.ray_cast(q, h)
            if loc is None: break
            n += 1; q = loc + h * 1e-5
        if n % 2 == 0: return False
    return True
def lun(o, t):
    M = o.matrix_world; vs = o.data.vertices; buoc = max(1, len(vs) // 400); d = 0
    for i in range(0, len(vs), buoc):
        p = M @ vs[i].co
        if trong(t, p):
            loc, _n, _i, kc = t.find_nearest(p)
            if kc is not None: d = max(d, kc)
    return d
lap = {i: set(info[i]['lap']) for i in info}
hb_ = {o.name: hop([o]) for o in objs}; cay = {}; giao = {}
for a in range(len(objs)):
    A = objs[a]; la, ha = hb_[A.name]
    for Bo in objs[a + 1:]:
        if A['ma'] == Bo['ma']: continue
        if Bo['ma'] in lap[A['ma']] or A['ma'] in lap[Bo['ma']]: continue
        lb, hbb = hb_[Bo.name]
        if any(la[k] > hbb[k] or lb[k] > ha[k] for k in range(3)): continue
        ta = cay.setdefault(A.name, bvh(A)); tb = cay.setdefault(Bo.name, bvh(Bo))
        if not ta.overlap(tb): continue
        dd = round(max(lun(A, tb), lun(Bo, ta)) * 1000)
        if dd > 5:
            key = ' × '.join(sorted((A['ma'], Bo['ma']))); giao[key] = max(giao.get(key, 0), dd)
# ---- so với bản khối số đo (khung xe) 6-khoi-3d/xe.glb
cu = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=os.path.join(B, '6-khoi-3d', 'xe.glb'))
xe = [o for o in bpy.data.objects if o not in cu and o.type == 'MESH']; bpy.context.view_layer.update()
lech = {}
for i in info:
    mine = [o for o in objs if o['ma'] == i]
    ref = [o for o in xe if str(o.get('ten_goc', o.name)).split('@')[0] == i]
    if mine and ref:
        a, b = hop(mine), hop(ref); lech[i] = round(((a[0] + a[1]) / 2 - (b[0] + b[1]) / 2).length * 1000)
        bao[i]['lech_tam_vs_xe_mm'] = lech[i]
ghost = bpy.data.materials.new('khung'); ghost.diffuse_color = (.8, .8, .82, .12); ghost.blend_method = 'BLEND' if hasattr(ghost, 'blend_method') else None
for o in xe:
    o.data.materials.clear(); o.data.materials.append(ghost)
    if str(o.get('ten_goc', o.name)).split('@')[0].rsplit('.', 1)[0] == CUM: o.hide_render = True
for o in [o for o in bpy.data.objects if o not in cu and o.type != 'MESH']: pass
# ---- xuất glb (chỉ cụm)
for o in bpy.data.objects: o.select_set(False)
goc.select_set(True); [o.select_set(True) for o in objs]
RA = os.path.join(L, f'{CUM}.glb')
bpy.ops.export_scene.gltf(filepath=RA, export_format='GLB', use_selection=True)
json.dump(dict(cum=CUM, glb=RA, chi_tiet=bao, dam_xuyen_mm=giao, so_ban_sao=len(objs)), open(os.path.join(L, f'{CUM}.json'), 'w'), ensure_ascii=False, indent=1)
# ---- chụp: chéo 3/4 trong khung xe mờ + cận cụm
sc.render.engine = 'BLENDER_WORKBENCH'; sc.display.shading.light = 'STUDIO'; sc.display.shading.color_type = 'MATERIAL'
sc.display.shading.show_cavity = True; sc.render.resolution_x, sc.render.resolution_y = 900, 700; sc.render.film_transparent = False
w = bpy.data.worlds.new('w'); sc.world = w; w.color = (1, 1, 1)
try: sc.display.shading.show_xray = False
except: pass
c = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(c); sc.camera = c; c.data.type = 'ORTHO'
lo, hi = hop(objs); tc = (lo + hi) / 2; R = max(hi - lo)
def chup(h, ten, tam_, Rr, an_xe):
    for o in xe: o.hide_render = an_xe or str(o.get('ten_goc', o.name)).split('@')[0].rsplit('.', 1)[0] == CUM
    c.location = tam_ + h.normalized() * Rr * 4; c.rotation_euler = (-h).to_track_quat('-Z', 'Y').to_euler(); c.data.ortho_scale = Rr * 1.2; c.data.clip_end = Rr * 20
    sc.render.filepath = os.path.join(T, ten); bpy.ops.render.render(write_still=True)
lx, hx = hop(xe); tx = (lx + hx) / 2; Rx = max(hx - lx)
chup(Vector((1, 1, .7)), 'cum-a.png', tc, R, True)
chup(Vector((-1, -1, .6)), 'cum-b.png', tc, R, True)
chup(Vector((1, 1, .7)), 'trong-xe.png', tx, Rx, False)
print('XONG', RA, len(objs), giao)
