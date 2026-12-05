# BƯỚC 5 · BU LÔNG + ĐƯỜNG GHÉP: trên mỗi tấm B3 (collection 'tam', 307 tấm) dựng
#   - đường ghép: dải tối 12 mm chạy theo MÉP NGOÀI của mặt ngoài tấm (cạnh thuộc đúng một mặt ngoài → bỏ cạnh tam giác bên trong);
#   - bu lông: đầu lục giác Ø32 mm cao 10 mm, lùi vào trong mép 35 mm, rải đều ~0,28 m theo chu vi mỗi vòng viền (≥ 4 cái), tấm ≥ 0,05 m², chu vi ≥ 0,6 m.
#   Tờ phối cảnh b1/cat/phoi-canh.png: tấm thân viền rãnh tối, hàng đinh tán dọc mép tấm lớn (hông, nóc, mũi).
#   Không đặt bu lông dưới decal (b5/decal.json, trừ vành) cho chữ đọc rõ.
#   Mặt ngoài tấm: pháp tuyến hướng ra khỏi trục thân (đường x 1→8 tại y 0, z 1,6).
# Ra: b5/xe-bu-long.blend · b5/bu-long.json · b5/xem-phoi-canh-bl.png · b5/xem-bl-hong.png · b5/xem-bl-mui.png · b5/xem-bl-noc.png
# Chạy (iMac): /Applications/Blender.app/Contents/MacOS/Blender -b -P b5/bu_long.py
# tra-repo-ok: keo dán bpy rải chi tiết thủ tục lên tấm B3 nội bộ.
import os, json, math, importlib.util
import bpy
from mathutils import Vector

T = os.path.dirname(os.path.abspath(__file__)); B4 = os.path.join(T, '..', 'b4')
sp = importlib.util.spec_from_file_location('chung', os.path.join(B4, 'chung.py')); CH = importlib.util.module_from_spec(sp); sp.loader.exec_module(CH)
CH.T = T

bpy.ops.wm.open_mainfile(filepath=os.path.join(T, 'xe-decal.blend'))
sc = bpy.context.scene
VL = {'bl': CH.vat_lieu('b5-bu-long', (0.42, 0.43, 0.45)), 'ghep': CH.vat_lieu('b5-duong-ghep', (0.12, 0.12, 0.13))}
GOC = bpy.data.collections.new('bu-long'); sc.collection.children.link(GOC)
R_BL, H_BL, LUI, BUOC, RONG_GHEP = 0.016, 0.010, 0.035, 0.28, 0.012
DECAL = [d for d in json.load(open(os.path.join(T, 'decal.json')))['decal'] if 'vanh' not in d['ten']]


def duoi_decal(p):
    for d in DECAL:
        c = Vector(d['tam'])
        if (p - c).length < max(d['kt']) / 2 + 0.06: return True
    return False


def luc_giac(p, n):
    a = n.cross(Vector((0, 0, 1)) if abs(n.z) < 0.9 else Vector((1, 0, 0))).normalized(); b = n.cross(a)
    v = [p + (math.cos(k * math.pi / 3) * a + math.sin(k * math.pi / 3) * b) * R_BL + n * h for h in (0, H_BL) for k in range(6)]
    return v, [tuple(range(6))[::-1], tuple(range(6, 12))] + [(k, (k + 1) % 6, 6 + (k + 1) % 6, 6 + k) for k in range(6)]


def dai(p, q, n):
    """dải tối phẳng nằm trên mặt (nhích 1,5 mm) dọc cạnh p→q"""
    s = (q - p).normalized().cross(n) * RONG_GHEP / 2; o = n * 0.0015
    return [p - s + o, q - s + o, q + s + o, p + s + o], [(0, 1, 2, 3)]


NHOM = {}   # gan_vao → {'g': {bl, ghep}, 'bl': n, 'ghep': m}
for ob in bpy.data.collections['tam'].objects:
    M = ob.matrix_world; N3 = M.to_3x3().inverted().transposed(); me = ob.data
    ngoai = []
    for f in me.polygons:
        c = M @ f.center; n = (N3 @ f.normal).normalized()
        ref = Vector((min(max(c.x, 1.0), 8.0), 0, 1.6))
        if n.dot(c - ref) > 0 and f.area > 1e-6: ngoai.append(f)
    if not ngoai: continue
    dem = {}
    for f in ngoai:
        for e in f.edge_keys: dem[e] = dem.get(e, 0) + 1
    vien = [e for e, k in dem.items() if k == 1]
    n_tb = sum(((N3 @ f.normal).normalized() * f.area for f in ngoai), Vector()).normalized()
    dien_tich = sum(f.area for f in ngoai) * (M.to_scale()[0] ** 2)
    tam_tam = sum((M @ f.center for f in ngoai), Vector()) / len(ngoai)
    gan = ob.get('gan_vao', '?')
    nh = NHOM.setdefault(gan, {'g': {k: CH.Gop() for k in VL}, 'bl': 0, 'ghep': 0.0, 'tam': 0})
    nh['tam'] += 1
    for a, b in vien:
        p, q = M @ me.vertices[a].co, M @ me.vertices[b].co; L = (q - p).length
        if L < 1e-4: continue
        nh['g']['ghep'].them(dai(p, q, n_tb)); nh['ghep'] += L
    if dien_tich < 0.05: continue
    # bu lông: nối cạnh viền thành vòng, rải theo chiều dài cung (tấm cong bị chia nhiều cạnh ngắn)
    ke = {}
    for a, b in vien: ke.setdefault(a, []).append(b); ke.setdefault(b, []).append(a)
    con = set(ke)
    while con:
        v0 = con.pop(); vong = [v0]; trc = None; cur = v0
        while True:
            nx = [w for w in ke[cur] if w != trc and (w in con or (w == v0 and len(vong) > 2))]
            if not nx or nx[0] == v0: break
            trc, cur = cur, nx[0]; con.discard(cur); vong.append(cur)
        P = [M @ me.vertices[i].co for i in vong] + [M @ me.vertices[vong[0]].co]
        chu_vi = sum((P[i + 1] - P[i]).length for i in range(len(P) - 1))
        if chu_vi < 0.6: continue
        k = max(4, round(chu_vi / BUOC)); s_buoc = chu_vi / k; s_can = s_buoc / 2; s_da = 0.0
        for i in range(len(P) - 1):
            p, q = P[i], P[i + 1]; L = (q - p).length
            if L < 1e-6: continue
            while s_can <= s_da + L:
                x = p + (q - p) * ((s_can - s_da) / L)
                vao = (q - p).normalized().cross(n_tb)
                if vao.dot(tam_tam - x) < 0: vao = -vao
                x = x + vao * LUI
                if not duoi_decal(x): nh['g']['bl'].them(luc_giac(x, n_tb)); nh['bl'] += 1
                s_can += s_buoc
            s_da += L

DS = []
for gan, nh in sorted(NHOM.items()):
    obs = CH.gan_vat(f'bu-long·{gan}', nh['g'], VL, GOC, thanh_phan='bu-long', gan_vao=gan)
    if not obs: continue
    hb = CH.do_hop(obs)
    DS.append({'ten': f'bu-long·{gan}', 'tam': [round((a + b) / 2, 3) for a, b in zip(*hb)], 'kt': [round(b - a, 3) for a, b in zip(*hb)],
               'xoay_do': [0, 0, 0], 'so_bu_long': nh['bl'], 'duong_ghep_m': round(nh['ghep'], 2), 'so_tam': nh['tam'],
               'gan': {'vao': gan, 'mat': 'mép ngoài các tấm B3 trên khối này', 'diem': [round((a + b) / 2, 3) for a, b in zip(*hb)]}})
    print(f"{DS[-1]['ten']:28s} bu lông {nh['bl']:4d} · ghép {nh['ghep']:6.1f} m · {nh['tam']} tấm")

TONG = {'so_bu_long': sum(d['so_bu_long'] for d in DS), 'duong_ghep_m': round(sum(d['duong_ghep_m'] for d in DS), 1)}
json.dump({**TONG, 'bu_long': {'dang': 'lục giác', 'r_m': R_BL, 'cao_m': H_BL, 'lui_mep_m': LUI, 'buoc_m': BUOC},
           'duong_ghep': {'rong_m': RONG_GHEP, 'mau': 'tối'}, 'nhom': DS,
           'nguon': 'tấm B3 (b3/tam.json) · tờ phối cảnh b1/cat/phoi-canh.png · tránh decal b5/decal.json'},
          open(os.path.join(T, 'bu-long.json'), 'w'), ensure_ascii=False, indent=1)
print('tổng', TONG)

M_ = CH.May(sc)
M_.chup_pc('xem-phoi-canh-bl.png')
M_.chup('xem-bl-hong.png', (0, 1, 0), 3.2, 1.8, (3.0, 0, 1.7), px=300)
M_.chup('xem-bl-mui.png', (1.0, 0.55, -0.25), 2.6, 1.6, (0.1, 0, 1.75), px=300)
M_.chup('xem-bl-noc.png', (0.6, 0.3, -1.0), 3.4, 2.2, (5.5, 0, 2.8), px=260)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(T, 'xe-bu-long.blend'))
print('xong →', T)
