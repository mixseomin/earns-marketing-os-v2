# BƯỚC 4 · CỤM BỆ PHÓNG: thay 4 khối giữ chỗ B2 (bp-hop-t/p, bp-de-t/p) bằng 2 bệ phóng tên lửa chi tiết, dựng trên b4/xe-cap.blend.
#   Đọc từ tờ phối cảnh b1/cat/phoi-canh.png (06/12/2026, phóng to vùng "MISSILE BARRAGE SYSTEM"):
#     - đầu phóng: lăng trụ BÁT GIÁC, mặt trước viền ĐỎ, tấm tối bên trong, 10 ống xếp 3-4-3 (vòng ống tối + lõi đỏ);
#     - sau đầu: cổ trụ có gân vòng + một đĩa tròn (mắt dò) ở mặt hông;
#     - thân sau: trụ tròn dài có 2 vạch tấm + hộp ốp hông, cuối là vành đuôi to hơn + nắp tối;
#     - dưới: nôi đỡ (2 càng chữ A) ngồi trên mâm xoay đặt trên nóc.
#   Hai bệ (anh chốt "sẽ có 2 súng"): bên phải thấy trên tờ, bên trái đối xứng. Giữ đúng vỏ bao B2 của mỗi bệ:
#     x 4,64–7,87 · tâm |y| 0,72 · z 2,91–3,53 (Ø 0,62); mâm xoay ở tâm bp-de (x 6,25, z 2,78–2,92).
#   Trục cho B6 (rig): xoay ngang quanh z tại tâm mâm, ngóc quanh y tại chốt càng (x 6,25, z 3,0).
# Ra: b4/xe-be-phong.blend · b4/be-phong.json · b4/xem-phoi-canh-bp.png · b4/xem-bp-truoc.png · b4/xem-bp-hong.png · b4/doi-chieu-bp.png
# Chạy (iMac): /Applications/Blender.app/Contents/MacOS/Blender -b -P b4/be_phong.py
# tra-repo-ok: keo dán bpy dựng lưới thủ tục cho cụm bệ phóng nội bộ.
import os, json, math, importlib.util, subprocess
import bpy
from mathutils import Vector

T = os.path.dirname(os.path.abspath(__file__))
sp = importlib.util.spec_from_file_location('chung', os.path.join(T, 'chung.py')); CH = importlib.util.module_from_spec(sp); sp.loader.exec_module(CH)

bpy.ops.wm.open_mainfile(filepath=os.path.join(T, 'xe-cap.blend'))
sc = bpy.context.scene
cu = [o.name for o in bpy.data.objects if o.name.startswith(('bp-hop-', 'bp-de-'))]
for n in cu: bpy.data.objects.remove(bpy.data.objects[n], do_unlink=True)     # khối giữ chỗ B2 (tệp B2 giữ nguyên)
# tấm B3 dán trên đế giữ chỗ bp-de (mặt sau khối cũ, cao tới z 2,94) không còn mặt đỡ: đế mới chỉ cao 2,84 → tấm lơ lửng, chạm bụng ống (B6 đo ra).
# Mâm xoay mới có chi tiết riêng nên gỡ; tấm của bp-hop (mặt đuôi ống x 7,88) vẫn nằm trên nắp đuôi nên giữ.
go_tam = [o.name for o in bpy.data.objects if str(o.get('gan_vao', '')).startswith('bp-de-')]
for n in go_tam: bpy.data.objects.remove(bpy.data.objects[n], do_unlink=True)
VL = {'than': CH.vat_lieu('b4-bp-than', (0.70, 0.71, 0.73)), 'toi': CH.vat_lieu('b4-bp-toi', (0.11, 0.11, 0.12)),
      'do': CH.vat_lieu('b4-bp-do', (0.85, 0.07, 0.05)), 'kim': CH.vat_lieu('b4-kim', (0.55, 0.56, 0.58))}
GOC = bpy.data.collections.new('be-phong'); sc.collection.children.link(GOC)
DS = []

X0, X1, R = 4.64, 7.87, 0.31          # mặt trước, đuôi, nửa bề ngang (vỏ bao B2)
ZT = 2.91 + R                          # tâm trục bệ
XM, ZM0, ZM1 = 6.25, 2.78, 2.92        # mâm xoay


def lang_tru(x0, x1, yc, zc, r, n=8, lech=math.pi / 8):
    """lăng trụ n cạnh dọc trục x, r = bán kính đỉnh; lech = π/8 → bát giác mặt phẳng trên/dưới"""
    v = [(x, yc + r * math.cos(lech + 2 * math.pi * j / n), zc + r * math.sin(lech + 2 * math.pi * j / n)) for x in (x0, x1) for j in range(n)]
    f = [(j, (j + 1) % n, n + (j + 1) % n, n + j) for j in range(n)] + [tuple(range(n))[::-1], tuple(range(n, 2 * n))]
    return v, f


def tru_x(x0, x1, yc, zc, r, n=24): return CH.ong([(x0, yc, zc), (x1, yc, zc)], r, n)


def be(g, yc):
    rb = R / math.cos(math.pi / 8)                                    # bát giác: cạnh phẳng cách tâm đúng R
    # đầu phóng bát giác
    g['than'].them(lang_tru(X0 + 0.05, 5.5, yc, ZT, rb))
    g['do'].them(lang_tru(X0 + 0.015, X0 + 0.05, yc, ZT, rb * 1.02))         # viền đỏ mặt trước
    g['toi'].them(lang_tru(X0, X0 + 0.015, yc, ZT, rb * 0.86))               # tấm tối trong viền
    ong = [(dy, dz) for dz, ys in ((0.15, (-0.13, 0, 0.13)), (0.0, (-0.195, -0.065, 0.065, 0.195)), (-0.15, (-0.13, 0, 0.13))) for dy in ys]
    for dy, dz in ong:                                                       # 10 ống 3-4-3
        g['toi'].them(tru_x(X0 - 0.03, X0 + 0.01, yc + dy, ZT + dz, 0.06, 20))
        g['do'].them(tru_x(X0 - 0.036, X0 - 0.03, yc + dy, ZT + dz, 0.044, 20))
    # cổ có gân + mắt dò ở hông ngoài
    g['than'].them(tru_x(5.5, 5.88, yc, ZT, R * 0.93))
    for x in (5.56, 5.64, 5.72, 5.80): g['kim'].them(tru_x(x, x + 0.03, yc, ZT, R * 0.97))
    s = 1 if yc > 0 else -1
    g['kim'].them(CH.ong([(5.62, yc + s * R * 0.9, ZT + 0.02), (5.62, yc + s * (R * 0.9 + 0.05), ZT + 0.02)], 0.1, 24))
    g['toi'].them(CH.ong([(5.62, yc + s * (R * 0.9 + 0.05), ZT + 0.02), (5.62, yc + s * (R * 0.9 + 0.065), ZT + 0.02)], 0.055, 20))
    # thân sau + vạch tấm + hộp ốp hông
    g['than'].them(tru_x(5.88, 7.62, yc, ZT, R * 0.92))
    for x in (6.5, 7.1): g['kim'].them(tru_x(x, x + 0.025, yc, ZT, R * 0.94))
    g['kim'].them(CH.hop((6.75, yc + s * R * 0.9, ZT - 0.08), 0.6, 0.06, 0.14))
    # vành đuôi + nắp
    g['than'].them(tru_x(7.62, X1 - 0.03, yc, ZT, R)); g['toi'].them(tru_x(X1 - 0.03, X1, yc, ZT, R * 0.8))
    # nôi đỡ: 2 càng chữ A + chốt ngóc, ngồi trên mâm xoay
    for dx in (-0.35, 0.35):
        for dy in (-0.16, 0.16):
            g['kim'].them(CH.ong([(XM + dx * 0.6, yc + dy, ZM1), (XM + dx * 0.25, yc + dy * 0.7, ZT - R * 0.7)], 0.03, 8))
    g['toi'].them(CH.ong([(XM, yc - 0.2, 3.0), (XM, yc + 0.2, 3.0)], 0.035, 12))      # chốt ngóc
    g['kim'].them(CH.hop((XM, yc, 2.97), 0.6, 0.28, 0.06))                              # bản đỡ dưới bụng
    # mâm xoay (bp-de): đế vuông + đĩa tròn
    g['toi'].them(CH.hop((XM, yc, ZM0 + 0.03), 1.3, 0.4, 0.06))
    g['kim'].them(CH.ong([(XM, yc, ZM0 + 0.06), (XM, yc, ZM1)], 0.2, 24))   # đỉnh đĩa 2,92: hở 1,5 cm dưới bụng ống (2,935) cho ngóc (B6 đo ra lún 5 mm khi đỉnh 2,94)
    return len(ong)


for s, ts in ((-1, 't'), (1, 'p')):
    yc = s * 0.72
    g = {k: CH.Gop() for k in VL}; so = be(g, yc)
    obs = CH.gan_vat(f'be-phong-{ts}', g, VL, GOC, thanh_phan='be-phong', gan_vao='than-noc')
    hb = CH.do_hop(obs)
    DS.append({'ten': f'be-phong-{ts}', 'tam': [round((a + b) / 2, 3) for a, b in zip(*hb)], 'kt': [round(b - a, 3) for a, b in zip(*hb)],
               'xoay_do': [0, 0, 0], 'so_ong': so,
               'truc': {'xoay_ngang': {'diem': [XM, yc, ZM1], 'huong': [0, 0, 1]}, 'ngoc': {'diem': [XM, yc, 3.0], 'huong': [0, 1, 0]}},
               'phan': {'dau_bat_giac': [X0, 5.5], 'co_gan': [5.5, 5.88], 'than_sau': [5.88, 7.62], 'vanh_duoi': [7.62, X1],
                        'ong': '10 ống 3-4-3, Ø vòng 0,12 · lõi đỏ Ø 0,088, mặt trước x 4,61', 'mam_xoay': [ZM0, ZM1]},
               'gan': {'vao': 'than-noc', 'mat': 'nóc sau, ' + ('trái' if s < 0 else 'phải'), 'diem': [XM, yc, ZM0]}})

json.dump({'so_be': len(DS), 'so_ong': sum(d['so_ong'] for d in DS), 'thay_khoi_b2': cu, 'go_tam_b3_tren_de_cu': go_tam, 'be_phong': DS,
           'nguon': 'tờ phối cảnh b1/cat/phoi-canh.png (phóng to bệ phải) · bệ trái đối xứng · vỏ bao B2 giữ nguyên'},
          open(os.path.join(T, 'be-phong.json'), 'w'), ensure_ascii=False, indent=1)
print('bệ phóng', len(DS), 'bệ', sum(d['so_ong'] for d in DS), 'ống · gỡ giữ chỗ', cu)

M = CH.May(sc)
M.chup_pc('xem-phoi-canh-bp.png')
M.chup('xem-bp-truoc.png', (1.0, 0.25, -0.2), 2.6, 1.3, (4.8, 0, 3.15), px=300)
M.chup('xem-bp-hong.png', (0.15, -1.0, -0.2), 4.2, 1.3, (6.25, 0, 3.1), px=260)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(T, 'xe-be-phong.blend'))
subprocess.run(['python3', os.path.join(T, 'doi_chieu.py'), 'xem-phoi-canh-bp.png', 'doi-chieu-bp.png', 'bp'], check=True)
print('xong →', T)
