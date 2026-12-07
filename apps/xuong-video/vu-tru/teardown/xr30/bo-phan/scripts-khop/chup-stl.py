# Chụp một tệp STL hai góc (nhìn thẳng mặt mỏng nhất + chéo 3/4) ghép ngang thành một ảnh — mắt cho vòng soát của donk-hinh.py.
# Chạy: Blender -b -P chup-stl.py -- <vao.stl> <ra.png>
import bpy, sys, math
from mathutils import Vector
vao, ra = sys.argv[sys.argv.index('--') + 1:][:2]
# Tham số thứ ba (tuỳ chọn) '+x' / '-y'…: tệp hình khai TRUC_NHIN khi mặt FRONT bản vẽ không phải mặt máy đo được nhiều biên nhất
# (dầm cản sau duoi-xe.5: nhìn từ trên nhiều biên hơn nhưng FRONT bản vẽ là mặt sau −x có tai móc) — dung-tay.py truyền vào (07/12/2026).
TRUC = (sys.argv[sys.argv.index('--') + 1:] + [None, None, None])[2]
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
bpy.ops.wm.stl_import(filepath=vao); o = bpy.context.selected_objects[0]
import os as _os
sys.path.insert(0, _os.path.join(_os.path.dirname(_os.path.abspath(__file__)), '..', '7-ai', 'lap'))
def _sang(rgba): t = max(0, .3 - max(rgba[:3])); return tuple(x + t for x in rgba[:3]) + (1,)   # chỉ nâng màu TỐI lên mức 0,3 (đen / kính còn thấy gờ), giữ nguyên sắc đỏ / trắng
# MÀU THẬT theo mã chi tiết (tên ảnh ra hinh-donk/<cụm>.<số>[...]-anh.png → mau.py, cùng sổ màu với lắp cụm / worlds): trước 07/12/2026 mọi bản
# tô một màu xám → giám khảo không thấy chi tiết đỏ / kính / đen (duoi-xe.2 đèn đỏ, giam-xoc.4) và chấm lệch với ảnh mẫu có màu.
# Màu tối nâng lên mức 0,3 (_sang) để chi tiết đen / kính vẫn hiện gờ bằng bóng + hốc.
m = bpy.data.materials.new('m'); m.diffuse_color = (.75, .75, .78, 1)
try:
    from mau import vl, vat_lieu_cua
    _vl = vat_lieu_cua(_os.path.basename(ra))
    if _vl: m.diffuse_color = _sang(vl(_vl)[0]); print('màu chụp:', _vl)
except Exception as ex: print('màu chụp lỗi, giữ xám', ex)
o.data.materials.append(m)
# VÙNG SƠN (CHUP_SON='do=<stl>;kinh=<stl>', khoi_chung.xuat_son): mỗi màu một lưới, tô màu riêng rồi nhập vào lưới chính TRƯỚC khi gom đảo
# (vùng sơn chạm thân nên gom chung một đảo, không bị dời đi). Tên màu theo BANG_MAU của khoi_chung → vật liệu mau.py.
_DOI = {'do': 'do', 'vang': 'den_vang', 'kinh': 'kinh', 'den': 'den', 'toi': 'den', 'xam': 'kim_loai_toi', 'trang': 'giap_trang'}
for _k, _f in (x.split('=', 1) for x in filter(None, _os.environ.get('CHUP_SON', '').split(';'))):
    try:
        from mau import vl
        bpy.ops.object.select_all(action='DESELECT'); bpy.ops.wm.stl_import(filepath=_f); _p = bpy.context.selected_objects[0]
        _m = bpy.data.materials.new('son-' + _k); _m.diffuse_color = _sang(vl(_DOI.get(_k, 'do'))[0]); _p.data.materials.append(_m)
        for _v in _p.data.vertices: _v.co += _v.normal * 0.6   # nổi 0,6 mm khỏi mặt thân → không nhấp nháy z với mặt trùng
        bpy.ops.object.select_all(action='DESELECT'); _p.select_set(True); o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.join()
        print('vùng sơn:', _k)
    except Exception as ex: print('vùng sơn lỗi', _k, ex)
def _gom_dao(o):
    # Chi tiết nhiều bản đặt theo tư thế xe (lop.10: hộp cảm biến 60 mm cách decal 600 mm; gam-cang.6: 4 chốt rải khắp gầm) → ảnh khung cả hộp bao
    # nên từng mảnh chỉ còn vài điểm ảnh, chấm "hộp trơn thiếu chi tiết" (07/12/2026). Chỉ để CHỤP: gom các đảo rời (cụm mảnh nối/sát nhau) xếp sát
    # thành một hàng, bỏ đảo trùng hệt (bản sao), giữ nguyên hướng từng đảo. Không động tệp STL / vị trí lắp.
    import bmesh
    bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-3); bm.to_mesh(o.data); bm.free()
    me = o.data; n = len(me.vertices); cha = list(range(n))
    def goc(i):
        while cha[i] != i: cha[i] = cha[cha[i]]; i = cha[i]
        return i
    for e in me.edges:
        a_, b_ = goc(e.vertices[0]), goc(e.vertices[1])
        if a_ != b_: cha[a_] = b_
    nhan = [goc(i) for i in range(n)]; tp = {}
    for i, l in enumerate(nhan): tp.setdefault(l, []).append(i)
    if len(tp) < 2 or len(tp) > 3000: return
    def hb(ids):
        ps = [me.vertices[i].co for i in ids]; return [min(p[k] for p in ps) for k in range(3)], [max(p[k] for p in ps) for k in range(3)]
    dao = [dict(ids=v, hb=hb(v)) for v in tp.values()]
    tong = max(max(d['hb'][1][k] for d in dao) - min(d['hb'][0][k] for d in dao) for k in range(3))
    khe = max(5.0, 0.03 * tong); doi = True
    while doi:   # nối các đảo có hộp bao cách nhau ≤ khe (vít / gờ là solid rời chạm thân)
        doi = False
        for i in range(len(dao)):
            for j in range(i + 1, len(dao)):
                A, B = dao[i]['hb'], dao[j]['hb']
                if all(A[0][k] - khe <= B[1][k] and B[0][k] - khe <= A[1][k] for k in range(3)):
                    dao[i] = dict(ids=dao[i]['ids'] + dao[j]['ids'], hb=([min(A[0][k], B[0][k]) for k in range(3)], [max(A[1][k], B[1][k]) for k in range(3)]))
                    del dao[j]; doi = True; break
            if doi: break
    if len(dao) < 2: return
    co_ = lambda d: [d['hb'][1][k] - d['hb'][0][k] for k in range(3)]
    lon = max(max(co_(d)) for d in dao)
    if tong < 2.5 * lon: return   # các mảnh vốn nằm sát nhau (khung, giá) → giữ nguyên bố cục thật
    giu = []
    for d in sorted(dao, key=lambda d: -max(co_(d))):
        if any(len(g['ids']) == len(d['ids']) and all(abs(x - y) <= 0.02 * max(max(co_(g)), 1) for x, y in zip(sorted(co_(g)), sorted(co_(d)))) for g in giu): continue
        giu.append(d)
    x = 0.0; dich = {}
    for d in giu:
        c0 = [(d['hb'][0][k] + d['hb'][1][k]) / 2 for k in range(3)]; w = co_(d)[0]
        for i in d['ids']: dich[i] = (x + w / 2 - c0[0], -c0[1], -c0[2])
        x += w + 0.25 * lon
    bm = bmesh.new(); bm.from_mesh(me); bm.verts.ensure_lookup_table()
    bo = [v for v in bm.verts if v.index not in dich]
    for v in bm.verts:
        if v.index in dich: t = dich[v.index]; v.co.x += t[0]; v.co.y += t[1]; v.co.z += t[2]
    if bo: bmesh.ops.delete(bm, geom=bo, context='VERTS')
    bm.to_mesh(me); bm.free(); me.update()
    print('gom đảo:', len(dao), 'đảo →', len(giu), 'mảnh chụp (bỏ', len(dao) - len(giu), 'bản trùng)')
try: _gom_dao(o)
except Exception as ex: print('gom đảo lỗi', ex)
bb = [o.matrix_world @ v.co for v in o.data.vertices];   # đọc thẳng đỉnh: bound_box không tự cập nhật sau khi gom đảo sửa lưới
lo = Vector([min(v[i] for v in bb) for i in range(3)]); hi = Vector([max(v[i] for v in bb) for i in range(3)])
tam, co = (lo + hi) / 2, hi - lo; R = max(co)

c = bpy.data.objects.new('c', bpy.data.cameras.new('c')); sc.collection.objects.link(c); sc.camera = c; c.data.type = 'ORTHO'; c.data.clip_end = R * 20
sc.render.engine = 'BLENDER_WORKBENCH'; sc.display.shading.light = 'STUDIO'; sc.display.shading.show_cavity = True
# Nhìn thẳng trực giao thì mọi mặt phẳng song song tấm phim tô CÙNG một màu → gờ / ổ cắm nhiều bậc biến mất (khoang-lai.6: mặt trơn, 07/12/2026).
# Bật bóng đổ + hốc cả hai kiểu để bậc / gờ hiện ra bằng bóng.
sc.display.shading.show_shadows = True; sc.display.shading.shadow_intensity = 0.35; sc.display.shadow_shift = 0.1; sc.display.light_direction = (0.45, 0.35, 0.82)
sc.display.shading.cavity_type = 'BOTH'
# Gờ / rãnh vài mm trên mặt lớn (lop.2: gờ vòng 9 mm trên vành Ø1280) chỉ rộng 3–5 px → đẩy hệ số hốc + cong lên trần để mép gờ thành nét tối / sáng như bản vẽ nét (07/12/2026).
sc.display.shading.cavity_ridge_factor = 2.0; sc.display.shading.cavity_valley_factor = 2.0
sc.display.shading.curvature_ridge_factor = 2.0; sc.display.shading.curvature_valley_factor = 2.0
sc.display.shading.color_type = 'MATERIAL'; sc.render.resolution_x = sc.render.resolution_y = 700
w = bpy.data.worlds.new('w'); sc.world = w; w.color = (1, 1, 1)
mong = min(range(3), key=lambda i: co[i])
hg = [Vector([1 if i == mong else 0 for i in range(3)]) * -1 if mong == 0 else Vector([1 if i == mong else 0 for i in range(3)])]
hg.append(Vector((-1, -1, .8)).normalized() if mong != 0 else Vector((1, -1, .8)).normalized())
# MẶT CHÍNH: chi tiết hay dồn về một phía của trục mỏng (bảng công tắc trần quay xuống −z, màn hình quay về −x) → chụp thử thẳng cả hai phía,
# đo độ chi tiết ảnh (số điểm biên gắt, numpy), phía nào nhiều chi tiết hơn ≥ 15% thì nhìn từ phía đó (cả góc 3/4). Trước 07/12/2026 luôn nhìn phía +.
def _chup(h, f):
    c.location = tam + h * R * 3; c.rotation_euler = (-h).to_track_quat('-Z', 'Y').to_euler(); c.data.ortho_scale = R * 1.25
    sc.render.filepath = f; bpy.ops.render.render(write_still=True); return f
def _chi_tiet(f):
    import numpy as np; im = bpy.data.images.load(f); a = np.array(im.pixels[:]).reshape(im.size[1], im.size[0], 4)[:, :, :3].mean(2); bpy.data.images.remove(im)
    return float((np.abs(np.diff(a, axis=0)) > 0.05).sum() + (np.abs(np.diff(a, axis=1)) > 0.05).sum())   # đếm điểm biên GẮT (mặt cong tô bóng mượt không tính)
# TRỤC NHÌN THẲNG: chi tiết dài có hai trục ngắn gần bằng nhau (dầm cản dau-xe.6 2800 × 300 × 250: mỏng nhất là z → nhìn từ trên thấy lưng trơn,
# còn đai / tai kéo / ô nhãn nằm ở mặt trước +x) → thử cả các trục ngắn khác (≤ ½ cạnh dài), trục nào nhiều biên gắt hơn ≥ 15% thì nhìn thẳng dọc trục đó (07/12/2026).
try:
    _ung = [k for k in range(3) if k != mong and co[k] <= 0.5 * R]
    if _ung:
        def _do(k):
            e_ = Vector([1 if i == k else 0 for i in range(3)]); r_ = [_chi_tiet(_chup(sg * e_, ra.replace('.png', f'-t{k}{n}.png'))) for n, sg in enumerate((1, -1))]
            [__import__('os').unlink(ra.replace('.png', f'-t{k}{n}.png')) for n in range(2)]; return max(r_)
        _tot = (_do(mong), mong)
        for k in _ung:
            dk = _do(k)
            if dk > 1.15 * _tot[0]: _tot = (dk, k)
        if _tot[1] != mong:
            mong = _tot[1]
            hg = [Vector([1 if i == mong else 0 for i in range(3)]) * -1 if mong == 0 else Vector([1 if i == mong else 0 for i in range(3)])]
            hg.append(Vector((-1, -1, .8)).normalized() if mong != 0 else Vector((1, -1, .8)).normalized())
            print('trục nhìn thẳng đổi sang', 'xyz'[mong])
except Exception as ex: print('đo trục nhìn lỗi', ex)
if TRUC:
    mong = 'xyz'.index(TRUC[-1])
    hg = [Vector([1 if i == mong else 0 for i in range(3)]) * -1 if mong == 0 else Vector([1 if i == mong else 0 for i in range(3)])]
    hg.append(Vector((-1, -1, .8)).normalized() if mong != 0 else Vector((1, -1, .8)).normalized())
    print('trục nhìn thẳng theo tệp hình', TRUC)
lat = False   # đã lật sang phía − chưa
try:
    e = Vector([1 if i == mong else 0 for i in range(3)]); d = [_chi_tiet(_chup(sg * e, ra.replace('.png', f'-thu{n}.png'))) for n, sg in enumerate((1, -1))]
    [__import__('os').unlink(ra.replace('.png', f'-thu{n}.png')) for n in range(2)]
    if (d[1] > 1.15 * d[0]) if not TRUC else TRUC[0] == '-':
        lat = True; hg = [-e, Vector([(-abs(v) if i == mong else v) for i, v in enumerate(hg[1])]).normalized()]
    # góc 3/4: thử đủ 8 góc chéo (±x, ±y, ±z), lấy góc nhiều biên gắt nhất nếu hơn góc mặc định ≥ 15% (vd hộp có ống + lưới ở mặt +x, cổ cần lái nhô về +x)
    # phía mặt chính THẬT (trục x chưa lật thì ô thẳng chụp từ +x — xem vòng chụp dưới); góc 3/4 mặc định phải cùng phía đó,
    # không thì đổi trục nhìn thẳng sang y xong góc 3/4 vẫn chụp lưng (khung-xuong.1: bệ đỡ ở +y, góc 3/4 cũ nhìn từ −y) (07/12/2026)
    _duong = True if (mong == 0 and not lat) else hg[0][mong] > 0
    g0 = hg[1]
    if (g0[mong] > 0) != _duong: g0 = Vector([(-v if i == mong else v) for i, v in enumerate(g0)]); hg[1] = g0
    gs = [Vector((sx * abs(g0[0]), sy * abs(g0[1]), sz * abs(g0[2]))).normalized() for sx in (1, -1) for sy in (1, -1) for sz in (1, -1)]
    gs = [g for g in gs if (g[mong] > 0) == _duong] or gs   # cùng phía mặt chính đã chọn
    dg = [_chi_tiet(_chup(g, ra.replace('.png', f'-g{n}.png'))) for n, g in enumerate(gs)]; [__import__('os').unlink(ra.replace('.png', f'-g{n}.png')) for n in range(len(gs))]
    d0 = _chi_tiet(_chup(g0, ra.replace('.png', '-g0x.png'))); __import__('os').unlink(ra.replace('.png', '-g0x.png'))
    n = max(range(len(gs)), key=lambda n: dg[n])
    if dg[n] > 1.15 * d0: hg[1] = gs[n]
except Exception as ex: print('đo mặt chính lỗi', ex)
print('mặt chính', 'lật −' if lat else '+', d if 'd' in dir() else '', 'góc 3/4', tuple(round(v, 2) for v in hg[1]))
anh = []
for k, h in enumerate(hg):
    if mong == 0 and k == 0 and not lat: h = Vector((1, 0, 0))
    c.location = tam + h * R * 3; q = (-h).to_track_quat('-Z', 'Y'); c.data.ortho_scale = R * 1.25
    if k == 0 and abs(h[2]) > 0.9:   # nhìn thẳng DỌC z: trục dài của chi tiết nằm NGANG khung (nhìn dọc z với up Y thì chi tiết dài theo y đứng dọc — khoang-lai.8)
        m3 = q.to_matrix(); ngang = sum(abs(m3[i][0]) * co[i] for i in range(3)); doc = sum(abs(m3[i][1]) * co[i] for i in range(3))
        if doc > 1.5 * ngang: q = __import__('mathutils').Quaternion(-h, math.pi / 2) @ q
    c.rotation_euler = q.to_euler()
    # KHUNG theo hình chiếu thật: ortho R × 1.25 chỉ đủ cho nhìn thẳng — nhìn chéo 3/4 chi tiết bẹt hai cạnh dài gần bằng nhau
    # (càng chữ A gam-cang.1: 530 × 500 → chéo ~730) bị cắt mất một mắt ở mép ảnh (07/12/2026). Chiếu đỉnh lên hai trục phim, căn giữa + 8% lề.
    try:
        m3 = q.to_matrix(); ux, uy = m3.col[0], m3.col[1]; vw = [o.matrix_world @ v.co for v in o.data.vertices]
        px = [v.dot(ux) for v in vw]; py = [v.dot(uy) for v in vw]
        cx_, cy_ = (min(px) + max(px)) / 2, (min(py) + max(py)) / 2; tam_ = tam + ux * (cx_ - tam.dot(ux)) + uy * (cy_ - tam.dot(uy))
        c.location = tam_ + h * R * 3; c.data.ortho_scale = max(max(px) - min(px), max(py) - min(py)) * 1.08
    except Exception as ex: print('khung chiếu lỗi', ex)
    f = ra.replace('.png', f'-{k}.png'); sc.render.filepath = f; bpy.ops.render.render(write_still=True); anh.append(f)
# CẬN cho chi tiết mảnh dài (ăng-ten gian-den.4: 1500 × Ø14 → cả cây chỉ còn một nét, lò xo / chân kẹp không thấy; 07/12/2026):
# cạnh dài ≥ 25 × cạnh giữa → thêm ô thứ ba chụp cận đoạn nhiều đỉnh nhất (chỗ dồn chi tiết) theo góc 3/4, khung = 1/5 chiều dài.
_xep = sorted(range(3), key=lambda i: co[i])
if co[_xep[2]] >= 25 * max(co[_xep[1]], 1e-6):
    try:
        k_ = _xep[2]; vs_ = [(o.matrix_world @ v.co)[k_] for v in o.data.vertices]; nb = 10; dem = [0] * nb
        for x_ in vs_: dem[min(nb - 1, int((x_ - lo[k_]) / co[k_] * nb))] += 1
        b_ = max(range(nb), key=lambda i: dem[i]); t_ = tam.copy(); t_[k_] = lo[k_] + (b_ + 0.5) * co[k_] / nb
        h = hg[1]; c.location = t_ + h * R * 3; c.rotation_euler = (-h).to_track_quat('-Z', 'Y').to_euler(); c.data.ortho_scale = R * 0.2
        f = ra.replace('.png', '-can.png'); sc.render.filepath = f; bpy.ops.render.render(write_still=True); anh.append(f); print('thêm ô cận đoạn', b_)
    except Exception as ex: print('chụp cận lỗi', ex)
import subprocess; subprocess.run(['magick', *anh, '+append', ra]); [__import__('os').unlink(f) for f in anh]
