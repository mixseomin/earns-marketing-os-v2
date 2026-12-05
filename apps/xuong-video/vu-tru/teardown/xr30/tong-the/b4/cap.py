# BƯỚC 4 · CỤM CÁP ĐỎ: dây cáp đỏ chạy dọc hông + hộp nối + bó cáp sau, dựng trên b4/xe-ang-ten.blend.
#   Đọc từ tờ phối cảnh b1/cat/phoi-canh.png (06/12/2026):
#     - một cáp đỏ đơn đi từ sau cụm đèn góc nắp mũi, vắt qua mép nắp xuống hông, võng nhẹ dọc hông trước
#       (dưới mép kính) tới một hộp nối nhỏ trước tấm hông sau;
#     - từ hộp nối một bó 4 cáp đi thấp dưới chữ "30" (mặt hông sau), rồi vòng lên một hộp đầu nối đỏ-xám
#       trên mặt hông sau loe, sau chữ 30 (tờ: hộp ở ~5/6 chiều dài, ngang mép kính).
#   Màu đỏ trên tờ còn ở ống tên lửa, chữ "30", đèn đỏ, lò xo giảm chấn — không phải cáp, đã loại.
#   Chỗ khuất (bên phải) lấy đối xứng bên trái (anh chốt). Mọi điểm neo đo bằng tia vào mặt thân thật B2,
#   đo hết TRƯỚC khi dựng, rồi đẩy ra theo pháp tuyến một khoảng = bán kính cáp + 8 mm.
#   Hông B2 (đo 06/12): thân trước |y| 0,96 (x 1–5,5, z 1,8–2,4); thân sau |y| 1,0 dưới z 1,95, loe ra 1,29 trên z 1,95 (x ≥ 6).
# Ra: b4/xe-cap.blend · b4/cap.json · b4/xem-phoi-canh-cap.png · b4/xem-cap-hong.png · b4/xem-cap-sau.png · b4/doi-chieu-cap.png
# Chạy (iMac): /Applications/Blender.app/Contents/MacOS/Blender -b -P b4/cap.py
# tra-repo-ok: keo dán bpy dựng lưới thủ tục cho cụm cáp nội bộ.
import os, json, importlib.util, subprocess
import bpy
from mathutils import Vector

T = os.path.dirname(os.path.abspath(__file__))
sp = importlib.util.spec_from_file_location('chung', os.path.join(T, 'chung.py')); CH = importlib.util.module_from_spec(sp); sp.loader.exec_module(CH)

bpy.ops.wm.open_mainfile(filepath=os.path.join(T, 'xe-ang-ten.blend'))
sc = bpy.context.scene
VL = {'do': CH.vat_lieu('b4-cap-do', (0.80, 0.06, 0.05)), 'hop': CH.vat_lieu('b4-cap-hop', (0.24, 0.24, 0.26)),
      'kep': CH.vat_lieu('b4-kim', (0.55, 0.56, 0.58))}
GOC = bpy.data.collections.new('cap'); sc.collection.children.link(GOC)
DG = bpy.context.evaluated_depsgraph_get()
DS = []

R1, R4 = 0.024, 0.016      # cáp đơn / cáp trong bó


def neo(x, z, s, r, y=None, xuong=False):
    """điểm neo cáp: tia từ ngoài vào mặt thân (ngang theo ∓y, hoặc thẳng xuống nếu xuong) → điểm + pháp tuyến·(r + 8 mm)"""
    if xuong: o, d = Vector((x, s * y, 6)), Vector((0, 0, -1))
    else: o, d = Vector((x, s * 3, z)), Vector((0, -s, 0))
    ok, p, n, *_ = sc.ray_cast(DG, o, d)
    assert ok, f'tia cáp trượt x={x} z={z} y={y}'
    return p + n.normalized() * (r + 0.008)


def tron(pts, k=4):
    """làm mượt gấp khúc (Chaikin) để cáp võng mềm"""
    for _ in range(k):
        q = [pts[0]]
        for a, b in zip(pts, pts[1:]): q += [a * 0.75 + b * 0.25, a * 0.25 + b * 0.75]
        pts = q + [pts[-1]]
    return pts


# ---- đo mọi neo bên trái (bên thấy) TRƯỚC khi dựng; bên phải = soi gương y
ZG = sc.ray_cast(DG, Vector((0.5, -0.62, 6)), Vector((0, 0, -1)))[1].z     # nóc mũi sau đèn góc
DON = [Vector((0.56, -0.62, ZG + R1 + 0.008)), neo(0.78, 0, -1, R1, y=0.78, xuong=True)] + \
      [neo(x, z, -1, R1) for x, z in ((1.0, 2.2), (1.6, 2.17), (2.6, 2.1), (3.6, 2.03), (4.5, 1.98), (5.2, 1.95))]
HOP_NOI = neo(5.36, 1.93, -1, 0.04)                                          # hộp nối trên hông trước
BO = []
for k in range(4):                                                         # bó 4 cáp, cách nhau 3,6 cm theo z
    dz = -0.054 + 0.036 * k
    pts = [neo(x, z + dz, -1, R4) for x, z in ((5.5, 1.88), (5.9, 1.85), (6.35, 1.84), (6.7, 1.86))]
    g = neo(6.7, 1.9, -1, R4)                                                # gờ dưới phần loe: vòng ra ngoài rồi leo mặt loe
    pts += [Vector((6.86 + 0.02 * k, g.y - 0.31 - 0.012 * k, 1.93 + dz * 0.3))] + \
           [neo(x + 0.02 * k, z + dz * 0.6, -1, R4) for x, z in ((7.0, 2.02), (7.25, 2.12), (7.45, 2.17))]
    BO.append(pts)
HOP_SAU = neo(7.66, 2.22, -1, 0.06)


def guong(v): return Vector((v.x, -v.y, v.z))


def cum(ten, gan, mat, dung):
    g = {k: CH.Gop() for k in VL}; ds = dung(g)
    obs = CH.gan_vat(ten, g, VL, GOC, thanh_phan='cap', gan_vao=gan)
    hb = CH.do_hop(obs)
    DS.append({'ten': ten, 'tam': [round((a + b) / 2, 3) for a, b in zip(*hb)], 'kt': [round(b - a, 3) for a, b in zip(*hb)],
               'xoay_do': [0, 0, 0], 'so_day': ds['so'], 'dai_m': ds.get('dai', 0), 'r_m': ds.get('r', 0),
               'gan': {'vao': gan, 'mat': mat, 'diem': [round(v, 3) for v in ds['diem']]}})


def dai(p): return round(sum((b - a).length for a, b in zip(p, p[1:])), 2)


for s, ts in ((-1, 't'), (1, 'p')):
    m = (lambda v: v) if s < 0 else guong
    don = tron([m(v) for v in DON]); bo = [tron([m(v) for v in p]) for p in BO]
    hn, hs = m(HOP_NOI), m(HOP_SAU)

    def d_don(g, don=don):
        g['do'].them(CH.ong(don, R1, 10))
        for t in (0.25, 0.5, 0.75):                                         # 3 kẹp giữ cáp trên hông
            v = don[int(len(don) * t)]; g['kep'].them(CH.hop(v, 0.04, 0.03, 0.06))
        return {'so': 1, 'dai': dai(don), 'r': R1, 'diem': list(don[0])}
    cum(f'cap-hong-{ts}', 'than-hong-' + ts, 'nóc mũi sau đèn góc → mép nắp → võng dọc hông trước', d_don)

    def d_hop_noi(g, hn=hn, s=s):
        g['hop'].them(CH.hop(hn, 0.24, 0.08, 0.15)); g['do'].them(CH.hop(hn + Vector((0, s * 0.045, 0.03)), 0.16, 0.012, 0.04))
        return {'so': 0, 'diem': list(hn)}
    cum(f'cap-hop-noi-{ts}', 'than-hong-' + ts, 'hông trước, sát mép tấm hông sau', d_hop_noi)

    def d_bo(g, bo=bo):
        for p in bo: g['do'].them(CH.ong(p, R4, 8))
        for v in (bo[1][len(bo[1]) // 3], bo[1][2 * len(bo[1]) // 3]):     # 2 đai bó
            g['kep'].them(CH.hop(v, 0.05, 0.05, 0.18))
        return {'so': len(bo), 'dai': dai(bo[0]), 'r': R4, 'diem': list(bo[0][0])}
    cum(f'cap-bo-sau-{ts}', 'than-hong-' + ts + '-sau', 'hộp nối → thấp dưới chữ 30 → vòng gờ loe → leo mặt loe → hộp đầu nối sau', d_bo)

    def d_hop_sau(g, hs=hs, s=s):
        g['hop'].them(CH.hop(hs, 0.3, 0.1, 0.28))
        for k in range(4): g['do'].them(CH.ong([hs + Vector((-0.09 + 0.06 * k, s * 0.05, -0.08)), hs + Vector((-0.09 + 0.06 * k, s * 0.075, -0.08))], 0.022, 10))
        return {'so': 0, 'diem': list(hs)}
    cum(f'cap-hop-sau-{ts}', 'than-hong-' + ts + '-loe', 'mặt hông sau loe, sau chữ 30', d_hop_sau)

json.dump({'so_cum': len(DS), 'so_day': sum(d['so_day'] for d in DS), 'cap': DS,
           'nguon': 'tờ phối cảnh b1/cat/phoi-canh.png (cáp đơn hông trước, hộp nối, bó 4 dây dưới chữ 30, hộp đầu nối sau) · chỗ khuất đối xứng'},
          open(os.path.join(T, 'cap.json'), 'w'), ensure_ascii=False, indent=1)
print('cáp', len(DS), 'cụm', sum(d['so_day'] for d in DS), 'dây')

M = CH.May(sc)
M.chup_pc('xem-phoi-canh-cap.png')
M.chup('xem-cap-hong.png', (0.05, 1.0, -0.12), 9.6, 1.6, (4.6, 0, 2.05), px=200)
M.chup('xem-cap-sau.png', (0.35, 1.0, -0.2), 3.6, 1.4, (6.9, 0, 2.0), px=300)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(T, 'xe-cap.blend'))
subprocess.run(['python3', os.path.join(T, 'doi_chieu.py'), 'xem-phoi-canh-cap.png', 'doi-chieu-cap.png', 'cap'], check=True)
print('xong →', T)
