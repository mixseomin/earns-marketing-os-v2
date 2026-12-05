# BƯỚC 6 · KHỚP + RIG: gắn khớp cử động cho xe hoàn chỉnh B5 (b5/xe-bu-long.blend), đo tầm cử động bằng kiểm va chạm thật.
#   Khớp:
#     - treo: mỗi bánh một khớp quay quanh trục DỌC x qua chân tay đòn trên đáy thân (x, ±0,68, 1,02);
#       con của khớp: tay đòn chữ V + đòn gánh + khớp đùm, rỗng bánh (kèm decal vành), chân 2 coilover.
#       Giá treo đỉnh coilover (hộp bám mép hông) tách ra, đứng yên theo thân.
#     - coilover: rỗng đỉnh cố định ở giá treo; thân coilover Damped Track trục Z về đỉnh + driver scale z = khoảng cách / dài nghỉ → ống co giãn theo treo.
#     - bánh: quay quanh trục y cục bộ của rỗng bánh (trục lăn).
#     - bệ phóng (2 bệ): khớp XOAY NGANG quanh z tại tâm mâm (6,25, ±0,72, 2,92) → con: đế + mâm + càng A + bản đỡ + chốt;
#       khớp NGÓC quanh y tại chốt (6,25, ±0,72, 3,0), con của khớp xoay → con: ống phóng (đầu bát giác, cổ, thân sau, đuôi). Dương = ngóc mũi.
#       Hai bệ xoay ngang CHUNG một góc (tháp đôi), ngóc riêng từng bệ.
#   Tầm cử động = góc lớn nhất trước va chạm lưới thật (BVH, mọi tam giác) với phần đứng yên + bệ còn lại; cặp đã chạm sẵn ở tư thế nghỉ
#     (chân tay đòn ↔ đáy thân, mâm ↔ nóc, càng ↔ ống) là chỗ gắn, không tính va chạm.
#   --pha: tư thế cố ý sai (treo nâng 40°, ngóc -30°, xoay ngang 90° chỉ một bệ) → kiểm phải báo va chạm, không thì thoát mã 1.
# Ra: b6/xe-rig.blend · b6/rig.json · b6/xem-rig-tu-the.png (tờ tư thế) · b6/xem-phoi-canh-rig.png · b6/xem-rig-*.png
# Chạy (iMac): /Applications/Blender.app/Contents/MacOS/Blender -b -P b6/khop_rig.py [-- --pha]
# tra-repo-ok: keo dán bpy gắn khớp + kiểm va chạm cho mẫu xr30 nội bộ.
import os, sys, json, math, importlib.util
import bpy, bmesh
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree

T = os.path.dirname(os.path.abspath(__file__)); B4 = os.path.join(T, '..', 'b4')
sp = importlib.util.spec_from_file_location('chung', os.path.join(B4, 'chung.py')); CH = importlib.util.module_from_spec(sp); sp.loader.exec_module(CH)
CH.T = T
PHA = '--pha' in sys.argv

bpy.ops.wm.open_mainfile(filepath=os.path.join(T, '..', 'b5', 'xe-bu-long.blend'))
sc = bpy.context.scene
RIG = bpy.data.collections.new('rig'); sc.collection.children.link(RIG)
TRUC = [1.3, 6.45, 8.5]; Y_KHOP, Z_KHOP = 0.68, 1.02
XM, YB, Z_MAM, Z_CHOT = 6.25, 0.72, 2.92, 3.0


def rong(ten, loc, cha=None, kieu='PLAIN_AXES', co=0.25):
    e = bpy.data.objects.new(ten, None); e.empty_display_type = kieu; e.empty_display_size = co
    RIG.objects.link(e); e.location = loc
    if cha: gan_cha(e, cha)
    return e


def gan_cha(ob, cha):
    """đặt cha giữ nguyên vị trí thế giới"""
    bpy.context.view_layer.update()
    mw = ob.matrix_world.copy(); ob.parent = cha; ob.matrix_parent_inverse = cha.matrix_world.inverted(); ob.matrix_world = mw


def tach_dao(ob, chon, ten_moi):
    """tách các đảo lưới (phần rời) mà chon(tâm, hộp) = True sang object mới cùng vật liệu → trả object mới (hoặc None)"""
    bm = bmesh.new(); bm.from_mesh(ob.data); bm.verts.ensure_lookup_table()
    da, dao = set(), []
    for v in bm.verts:
        if v.index in da: continue
        st, cum = [v], []
        da.add(v.index)
        while st:
            u = st.pop(); cum.append(u)
            for e in u.link_edges:
                w = e.other_vert(u)
                if w.index not in da: da.add(w.index); st.append(w)
        dao.append(cum)
    lay = set()
    for cum in dao:
        ps = [ob.matrix_world @ u.co for u in cum]
        lo = Vector([min(p[i] for p in ps) for i in range(3)]); hi = Vector([max(p[i] for p in ps) for i in range(3)])
        if chon((lo + hi) / 2, lo, hi): lay |= {u.index for u in cum}
    if not lay: bm.free(); return None
    bm2 = bm.copy()
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.index in lay], context='VERTS')
    bm2.verts.ensure_lookup_table()
    bmesh.ops.delete(bm2, geom=[v for v in bm2.verts if v.index not in lay], context='VERTS')
    bm.to_mesh(ob.data); bm.free()
    me = bpy.data.meshes.new(ten_moi); bm2.to_mesh(me); bm2.free()
    for m in ob.data.materials: me.materials.append(m)
    o2 = bpy.data.objects.new(ten_moi, me); o2.matrix_world = ob.matrix_world.copy()
    for c in ob.users_collection: c.objects.link(o2)
    for k in ob.keys(): o2[k] = ob[k]
    return o2


# ---------------------------------------------------------------- treo
KHOP = {}; TREO = {}
for i, x in enumerate(TRUC, 1):
    for s, ts in ((-1, 't'), (1, 'p')):
        k = f'{i}{ts}'
        kh = rong(f'khop-treo-{k}', (x, s * Y_KHOP, Z_KHOP), kieu='ARROWS', co=0.3); kh.rotation_mode = 'XYZ'; KHOP[k] = kh
        dong = []
        for o in [o for o in bpy.data.objects if o.name.startswith(f'tay-don-{k}-')]:
            # hộp giá treo đỉnh coilover (bám hông, tâm z > 1,2) đứng yên theo thân
            g = tach_dao(o, lambda c, lo, hi: c.z > 1.2 and (hi - lo).length < 0.4, o.name.replace('tay-don', 'gia-treo'))
            if g: g['gan_vao'] = f'than-hong-{ts}'
            gan_cha(o, kh); dong.append(o.name)
        b = bpy.data.objects[f'banh-{k}']; gan_cha(b, kh); dong.append(b.name)
        cl = []
        for j in (1, 2):
            gc = bpy.data.objects[f'giam-chan-{k}-{j}']
            L = float(gc.instance_collection.name.split('-L')[1])
            mw = gc.matrix_world.copy(); p0 = mw.translation.copy(); dz = mw.to_3x3() @ Vector((0, 0, 1))
            p1 = p0 + dz.normalized() * L
            dinh = rong(f'{gc.name}-dinh', p1, kieu='SPHERE', co=0.06)
            chan = rong(f'{gc.name}-chan', p0, kh, kieu='SPHERE', co=0.06)
            gc.rotation_mode = 'QUATERNION'; gan_cha(gc, chan)
            ct = gc.constraints.new('DAMPED_TRACK'); ct.target = dinh; ct.track_axis = 'TRACK_Z'
            fc = gc.driver_add('scale', 2); dr = fc.driver; dr.type = 'SCRIPTED'
            v = dr.variables.new(); v.name = 'd'; v.type = 'LOC_DIFF'
            v.targets[0].id = chan; v.targets[1].id = dinh
            dr.expression = f'd / {L}'
            cl.append({'ten': gc.name, 'dai_nghi_m': L, 'chan': [round(c, 3) for c in p0], 'dinh': [round(c, 3) for c in p1]})
            dong.append(gc.name)
        TREO[k] = {'khop': kh.name, 'diem': [x, s * Y_KHOP, Z_KHOP], 'truc': [1, 0, 0], 'con': dong, 'coilover': cl,
                   'banh': {'ten': b.name, 'truc_lan': 'y cục bộ của rỗng bánh', 'tam': [round(c, 3) for c in b.location]}}

# ---------------------------------------------------------------- bệ phóng
BE = {}
for s, ts in ((-1, 't'), (1, 'p')):
    yc = s * YB
    xo = rong(f'khop-be-xoay-{ts}', (XM, yc, Z_MAM), kieu='ARROWS', co=0.4)
    ng = rong(f'khop-be-ngoc-{ts}', (XM, yc, Z_CHOT), xo, kieu='ARROWS', co=0.35)
    ong_, nen, noi = [], [], []
    for o in [o for o in bpy.data.objects if o.name.startswith(f'be-phong-{ts}-')]:
        # ống phóng: phần rời có tâm z > 3,04 (mọi mảnh của ống quanh trục z 3,22 ± 0,15); còn lại (đế, mâm, càng, bản đỡ, chốt) thuộc khớp xoay
        g = tach_dao(o, lambda c, lo, hi: c.z > 3.04, o.name.replace(f'be-phong-{ts}', f'be-phong-{ts}-ong'))
        if g: gan_cha(g, ng); ong_.append(g.name)
        # nôi ngóc (2 càng A + chốt + bản đỡ, tâm z 2,95–3,04) = ổ bản lề ôm ống: tách riêng để chỉ cặp ống ↔ nôi được coi là chỗ gắn
        n_ = tach_dao(o, lambda c, lo, hi: 2.95 < c.z <= 3.04, o.name.replace(f'be-phong-{ts}', f'be-phong-{ts}-noi'))
        if n_: gan_cha(n_, xo); noi.append(n_.name)
        gan_cha(o, xo); nen.append(o.name)
    # tấm + bu lông B3/B5 dán trên khối giữ chỗ B2: bp-de (đế) theo khớp xoay, bp-hop (ống) theo khớp ngóc
    for o in bpy.data.objects:
        if o.get('gan_vao') == f'bp-de-{ts}': gan_cha(o, xo); nen.append(o.name)
        elif o.get('gan_vao') == f'bp-hop-{ts}': gan_cha(o, ng); ong_.append(o.name)
    BE[ts] = {'xoay_ngang': {'khop': xo.name, 'diem': [XM, yc, Z_MAM], 'truc': [0, 0, 1], 'con': nen + noi},
              'ngoc': {'khop': ng.name, 'diem': [XM, yc, Z_CHOT], 'truc': [0, 1, 0], 'duong': 'ngóc mũi lên', 'con': ong_}}

bpy.context.view_layer.update()

# ---------------------------------------------------------------- kiểm va chạm
NHOM_DONG = {}   # tên nhóm → [object] (gồm cả hậu duệ, kể cả rỗng bánh / coilover dạng instance)
for k, kh in KHOP.items(): NHOM_DONG[f'treo-{k}'] = kh


def hau_due(o):
    out = [o]
    for c in o.children: out += hau_due(c)
    return out


DONG = {n: {x.name for x in hau_due(r)} for n, r in NHOM_DONG.items()}
for ts in 'tp':   # bệ tách hai nhóm: phần chỉ xoay ngang (đế, mâm, nôi) và ống (ngóc)
    DONG[f'be-{ts}-ong'] = {x.name for x in hau_due(bpy.data.objects[f'khop-be-ngoc-{ts}'])}
    DONG[f'be-{ts}-xoay'] = {x.name for x in hau_due(bpy.data.objects[f'khop-be-xoay-{ts}'])} - DONG[f'be-{ts}-ong']
BE_T, BE_P = ['be-t-xoay', 'be-t-ong'], ['be-p-xoay', 'be-p-ong']

# chỗ GẮN thật (cả cặp object, mọi tư thế): chân tay đòn ↔ đáy thân; coilover ↔ giá treo đỉnh; đế bệ ↔ nóc; ống ↔ nôi bản lề.
# Mọi chồng lấn khác lúc nghỉ chỉ được bỏ qua theo ĐÚNG cặp mặt (tam giác) đang chồng — mặt khác chạm vào vẫn tính va chạm —
# và được ghi vào rig.json làm lỗi mẫu (chong_lan_luc_nghi) cho bảng B7.
def cho_gan(n, chu):
    if n.startswith('treo-'):
        k = n[5:]; return chu.startswith('than-day') or chu.startswith(f'gia-treo-{k}')
    if n.endswith('-xoay'):   # ống cùng xoay với đế (cử động tương đối = ngóc, kiểm từ phía ống); đế ngồi trên nóc + tấm/bu lông của nóc
        return chu.startswith((f'be-phong-{n[3]}-ong', 'than-noc', 'bu-long·than-noc')) or '·than-noc·' in chu
    if n.endswith('-ong'): return chu.startswith(f'be-phong-{n[3]}-noi')
    return False
TAT_DONG = set().union(*DONG.values())


def tam_giac(names):
    """tam giác thế giới (đã qua depsgraph, kể cả instance bộ sưu tập) của các object tên trong names → (verts, polys, chủ)"""
    dg = bpy.context.evaluated_depsgraph_get(); V, P, CHU = [], [], []
    for inst in dg.object_instances:
        goc = inst.parent if inst.is_instance else inst.object
        ten = goc.name if goc else None
        if ten not in names or inst.object.type != 'MESH': continue
        me = inst.object.data; M = inst.matrix_world; o = len(V)
        V += [M @ v.co for v in me.vertices]
        for p in me.polygons:
            P.append([o + i for i in p.vertices]); CHU.append((ten, inst.object.name, p.index))
    return V, P, CHU


def bvh(names):
    V, P, CHU = tam_giac(names)
    return (BVHTree.FromPolygons(V, P, epsilon=0.0), CHU) if P else (None, [])


TINH = {o.name for o in bpy.data.objects if o.type in ('MESH', 'EMPTY') and o.name not in TAT_DONG and o.visible_get()}
CHAM_NGHI = None


def va_cham(nhom_ktra):
    """cặp (nhóm động, chủ bị chạm) đang giao nhau, trừ cặp đã chạm sẵn lúc nghỉ"""
    bpy.context.view_layer.update()
    out = set()
    for n in nhom_ktra:
        t1, c1 = bvh(DONG[n])
        if not t1: continue
        khac = TINH | set().union(*(DONG[m] for m in DONG if m != n))
        t2, c2 = bvh(khac)
        for a, b in t1.overlap(t2):
            if cho_gan(n, c2[b][0]): continue
            if CHAM_NGHI is not None and (n, c1[a], c2[b]) in CHAM_NGHI: continue
            out.add((n, c1[a][0], c2[b][0]) if CHAM_NGHI is not None else (n, c1[a], c2[b]))
    return out


TAT = list(DONG)
CHAM_NGHI = va_cham(TAT)
LOI_NGHI = sorted({f'{n} · {a[0]} ↔ {b[0]}' for n, a, b in CHAM_NGHI})
print('chồng lấn lúc nghỉ (lỗi mẫu, bỏ qua theo cặp mặt):', len(CHAM_NGHI), 'cặp mặt ·', len(LOI_NGHI), 'cặp object')
for l in LOI_NGHI: print('   ', l)


def dat_treo(k, goc): KHOP[k].rotation_euler = (math.radians(goc), 0, 0)
def dat_be(ts, xoay=None, ngoc=None):
    if xoay is not None: bpy.data.objects[f'khop-be-xoay-{ts}'].rotation_euler = (0, 0, math.radians(xoay))
    if ngoc is not None: bpy.data.objects[f'khop-be-ngoc-{ts}'].rotation_euler = (0, math.radians(ngoc), 0)
def nghi():
    for k in KHOP: dat_treo(k, 0)
    for ts in 'tp': dat_be(ts, 0, 0)


def quet(dat, nhom, buoc, tran):
    """tăng góc từ 0 theo buoc tới tran; trả (góc sạch cuối, va chạm đầu tiên hoặc None)"""
    sach, g = 0.0, 0.0
    while abs(g + buoc) <= abs(tran) + 1e-9:
        g += buoc; dat(g); vc = va_cham(nhom)
        if vc: dat(0); return sach, sorted(vc)[:3]
        sach = g
    dat(0); return sach, None


if PHA:
    nghi(); loi = []
    dat_treo('1p', 40); vc = va_cham(['treo-1p']); loi.append(('treo 1p nâng 40°', vc)); dat_treo('1p', 0)
    dat_be('t', ngoc=-30); vc = va_cham(BE_T); loi.append(('bệ trái ngóc -30°', vc)); dat_be('t', ngoc=0)
    dat_be('t', xoay=-90); vc = va_cham(BE_T + BE_P); loi.append(('chỉ bệ trái xoay 90°', vc)); dat_be('t', xoay=0)
    hong = False
    for ten, vc in loi:
        print(('ĐỎ (đúng) ' if vc else 'XANH (SAI — kiểm không thấy) ') + ten, sorted(vc)[:2])
        hong |= not vc
    sys.exit(1 if hong else 0)

# treo: đo dịch tâm bánh theo góc khớp (dương = quay quanh +x)
TAM_TREO = {}
for k in KHOP:
    s = 1 if k.endswith('p') else -1
    len_ = quet(lambda g, k=k: dat_treo(k, s * g), [f'treo-{k}'], 0.5, 25)     # bánh đi LÊN
    xuong = quet(lambda g, k=k: dat_treo(k, -s * g), [f'treo-{k}'], 0.5, 25)   # bánh đi XUỐNG
    r = math.hypot(1.42 - Y_KHOP, 0.895 - Z_KHOP)
    def dz(goc): return round(r * (math.sin(math.radians(goc) + math.atan2(0.895 - Z_KHOP, 1.42 - Y_KHOP)) - math.sin(math.atan2(0.895 - Z_KHOP, 1.42 - Y_KHOP))), 3)
    # coilover: giữ thân trong khoảng co 0,80 – giãn 1,15 dài nghỉ (hành trình ty thật)
    def ty_le(goc):
        dat_treo(k, goc); bpy.context.view_layer.update()
        out = [round((bpy.data.objects[c['ten'] + '-chan'].matrix_world.translation - Vector(c['dinh'])).length / c['dai_nghi_m'], 3) for c in TREO[k]['coilover']]
        dat_treo(k, 0); return out
    gl, gx = len_[0], xuong[0]
    while gl > 0 and min(ty_le(s * gl)) < 0.80: gl -= 0.5
    while gx > 0 and max(ty_le(-s * gx)) > 1.15: gx -= 0.5
    TREO[k]['tam'] = {'len_do': gl, 'xuong_do': gx, 'dau_len': s,
                      'banh_len_m': dz(gl), 'banh_xuong_m': -dz(-gx),
                      'chan_boi': {'len': 'va chạm ' + str(len_[1][0][2]) if len_[1] and gl == len_[0] else ('coilover co 0,80' if gl < len_[0] else 'trần quét 25°'),
                                   'xuong': 'va chạm ' + str(xuong[1][0][2]) if xuong[1] and gx == xuong[0] else ('coilover giãn 1,15' if gx < xuong[0] else 'trần quét 25°')},
                      'ty_le_coilover': {'len': ty_le(s * gl), 'xuong': ty_le(-s * gx)}}
    print(f'treo {k}: lên {gl}° ({dz(gl)} m) · xuống {gx}° · {TREO[k]["tam"]["chan_boi"]}')

# bệ: xoay ngang chung (hai bệ cùng góc), rồi ngóc từng bệ tại góc 0
def xoay_chung(g): dat_be('t', xoay=g); dat_be('p', xoay=g)
xt = quet(xoay_chung, BE_T + BE_P, 2, 180); xp = quet(xoay_chung, BE_T + BE_P, -2, 180)
TAM_BE = {'xoay_ngang_chung': {'trai_do': xt[0], 'phai_do': -xp[0], 'chan_boi': [str(xt[1][:1]) if xt[1] else 'quay tròn', str(xp[1][:1]) if xp[1] else 'quay tròn']}}
for ts in 'tp':
    nl = quet(lambda g, ts=ts: dat_be(ts, ngoc=g), [f'be-{ts}-ong'], 1, 75); nx = quet(lambda g, ts=ts: dat_be(ts, ngoc=g), [f'be-{ts}-ong'], -1, 30)
    # độc lập: chỉ một bệ xoay vào trong
    vao = quet(lambda g, ts=ts: dat_be(ts, xoay=g), [f'be-{ts}-xoay', f'be-{ts}-ong'], 1 if ts == 't' else -1, 60)
    BE[ts]['ngoc']['tam'] = {'len_do': nl[0], 'xuong_do': nx[0], 'chan_boi': [str(nl[1][:1]) if nl[1] else 'trần 75°', str(nx[1][:1]) if nx[1] else 'trần -30°']}
    BE[ts]['xoay_ngang']['mot_minh_vao_trong_do'] = abs(vao[0])
    print(f'bệ {ts}: ngóc {nx[0]}…{nl[0]}° · một mình xoay vào trong {abs(vao[0])}°')
print('xoay ngang chung:', TAM_BE)

# lưới tổ hợp: xoay chung × ngóc (cả hai bệ) tại mép tầm → phải sạch
LUOI = []
for gx_ in (TAM_BE['xoay_ngang_chung']['trai_do'], 0, -TAM_BE['xoay_ngang_chung']['phai_do']):
    for gn in (BE['t']['ngoc']['tam']['xuong_do'], 0, min(BE['t']['ngoc']['tam']['len_do'], BE['p']['ngoc']['tam']['len_do'])):
        xoay_chung(gx_); dat_be('t', ngoc=gn); dat_be('p', ngoc=gn)
        vc = va_cham(BE_T + BE_P); LUOI.append({'xoay_do': gx_, 'ngoc_do': gn, 'sach': not vc, 'cham': [list(c) for c in sorted(vc)[:2]]})
nghi()
print('lưới tổ hợp bệ:', sum(l['sach'] for l in LUOI), '/', len(LUOI), 'sạch')

# ---------------------------------------------------------------- ghi + chụp
json.dump({'treo': TREO, 'be_phong': BE, 'xoay_ngang_chung': TAM_BE['xoay_ngang_chung'], 'luoi_to_hop_be': LUOI,
           'chong_lan_luc_nghi': LOI_NGHI,
           'cho_gan': 'chân tay đòn ↔ than-day · coilover ↔ gia-treo · đế bệ ↔ nóc (than-noc + tấm/bu lông của nó) · ống ↔ nôi bản lề',
           'cach_do': 'BVH mọi tam giác (instance bánh/coilover qua depsgraph); bước treo 0,5°, xoay 2°, ngóc 1°; chỗ gắn bỏ qua theo cặp object, chồng lấn khác lúc nghỉ bỏ qua theo cặp mặt; '
                      'coilover giữ 0,80–1,15 dài nghỉ',
           'nguon': 'b5/xe-bu-long.blend · trục khớp từ b4/giam-chan.json (chân tay đòn, đùm) và b4/be-phong.json (mâm, chốt ngóc)'},
          open(os.path.join(T, 'rig.json'), 'w'), ensure_ascii=False, indent=1)

M_ = CH.May(sc)
TU_THE = [('nghỉ', {}),
          ('treo: bánh 1 lên, bánh 3 xuống', {'treo': {'1t': 1, '1p': 1, '3t': -1, '3p': -1}}),
          ('bệ: xoay trái + ngóc tối đa', {'xoay': 'trai', 'ngoc': 'len'}),
          ('bệ: xoay phải + ngóc giữa', {'xoay': 'phai', 'ngoc': 'giua'})]


def dat_tu_the(tt):
    nghi()
    for k, h in tt.get('treo', {}).items():
        t = TREO[k]['tam']; dat_treo(k, t['dau_len'] * (t['len_do'] if h > 0 else -t['xuong_do']))
    if 'xoay' in tt:
        xoay_chung(TAM_BE['xoay_ngang_chung']['trai_do'] if tt['xoay'] == 'trai' else -TAM_BE['xoay_ngang_chung']['phai_do'])
        for ts in 'tp':
            n = BE[ts]['ngoc']['tam']['len_do']; dat_be(ts, ngoc=n if tt['ngoc'] == 'len' else n / 2)
    bpy.context.view_layer.update()


anh = []
for i, (ten, tt) in enumerate(TU_THE):
    dat_tu_the(tt)
    vc = va_cham(TAT)
    M_.chup(f'_tt{i}.png', (0.55, 0.75, -0.38), 10.4, 4.6, (4.6, 0, 1.9), px=110)
    anh.append((f'_tt{i}.png', ten + ('' if not vc else f' · VA CHẠM {len(vc)}')))
dat_tu_the(TU_THE[2][1]); M_.chup_pc('xem-phoi-canh-rig.png')
M_.chup('xem-rig-be-noc.png', (0.0, 0.0, -1.0), 5.0, 3.0, (6.2, 0, 3.0), px=160)
dat_tu_the(TU_THE[1][1]); M_.chup('xem-rig-treo-hong.png', (0, 1, 0), 10.2, 3.4, (4.9, 0, 1.4), px=120)
nghi()
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(T, 'xe-rig.blend'))

json.dump(anh, open(os.path.join(T, '_tu-the.json'), 'w'), ensure_ascii=False)
import subprocess   # noqa: E402  PIL nằm ở python3 ngoài Blender
subprocess.run(['python3', os.path.join(T, 'ghep_tu_the.py')], check=True)
print('xong →', T)
