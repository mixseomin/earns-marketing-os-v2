# BƯỚC 4 · CỤM ĐÈN: đèn mũi + dàn đèn nóc + đèn hậu, dựng trên b4/xe-giam-chan.blend.
#   Đọc từ tờ (06/12/2026):
#     - phối cảnh b1/cat/phoi-canh.png: mặt mũi có 4 đèn TRÒN vàng (2 chồng đứng mỗi bên lưới tản nhiệt, ngang giữa lưới);
#       góc trên nắp mũi một cụm đèn nhỏ 2 bóng; nóc trước một hàng 6 đèn nhỏ; giá đèn sau nó 2 tầng (trên 4, dưới 5) đèn vuông vàng;
#       trước giá một thanh 3 đèn đỏ nhỏ.
#     - sau b1/cat/rear.png (thước dọc theo bánh, 1,79 m = 140 px; ngang 128 px/m): 2 đèn hậu ĐỎ chữ nhật |y| 0,9 z ≈ 2,0;
#       2 đèn đỏ đứng nhỏ |y| ≈ 0,5 thấp hơn; một thanh vàng ngắn giữa đỉnh đuôi.
#   Chỗ khuất lấy đối xứng bên thấy (anh chốt). Gắn vào khối B2 giữ nguyên: mui (mặt trước x≈0, |y| ≤ 0,61), den-noc (x 1,5–2,7, nóc z 2,92),
#     den-noc-gia (x 2,8–3,8, z 2,78–3,25, |y| ≤ 0,45), than-hong-*-sau (đuôi x 8,95), duoi (x 9,06, z 1,72–2,6).
# Ra: b4/xe-den.blend · b4/den.json · b4/xem-phoi-canh-den.png · b4/xem-den-mui.png · b4/xem-den-noc.png · b4/xem-den-hau.png · b4/doi-chieu-den.png
# Chạy (iMac): /Applications/Blender.app/Contents/MacOS/Blender -b -P b4/den.py
# tra-repo-ok: keo dán bpy dựng lưới thủ tục cho cụm đèn nội bộ.
import os, json, importlib.util, subprocess
import bpy
from mathutils import Vector

T = os.path.dirname(os.path.abspath(__file__))
sp = importlib.util.spec_from_file_location('chung', os.path.join(T, 'chung.py')); CH = importlib.util.module_from_spec(sp); sp.loader.exec_module(CH)

bpy.ops.wm.open_mainfile(filepath=os.path.join(T, 'xe-giam-chan.blend'))
sc = bpy.context.scene
VL = {'vo': CH.vat_lieu('b4-den-vo', (0.14, 0.14, 0.15)), 'vang': CH.vat_lieu('b4-den-vang', (1.0, 0.80, 0.32)),
      'do': CH.vat_lieu('b4-den-do', (0.88, 0.07, 0.05)), 'vien': CH.vat_lieu('b4-kim', (0.55, 0.56, 0.58))}
GOC = bpy.data.collections.new('den'); sc.collection.children.link(GOC)
DS = []


def den_tron(g, tam, nx, r, sau=0.08, kinh='vang'):
    """đèn tròn: vỏ trụ dọc x (mặt kính hướng nx = ±1), viền kim + kính lõm nhẹ"""
    t = Vector(tam); n = Vector((nx, 0, 0))
    g['vo'].them(CH.ong([t - n * sau, t], r, 20))
    g['vien'].them(CH.ong([t, t + n * 0.012], r, 20))
    g[kinh].them(CH.ong([t + n * 0.004, t + n * 0.016], r * 0.78, 20))


def den_vuong(g, tam, nx, rong, cao, sau=0.09, kinh='vang'):
    """đèn vuông / chữ nhật: hộp vỏ + kính phẳng lồi 1 cm ở mặt nx"""
    t = Vector(tam)
    g['vo'].them(CH.hop(t - Vector((nx * sau / 2, 0, 0)), sau, rong, cao))
    g[kinh].them(CH.hop(t + Vector((nx * 0.006, 0, 0)), 0.012, rong * 0.8, cao * 0.74))


def cum(ten, gan, mat, dung):
    """dựng một cụm → object theo vật liệu + dòng vị trí"""
    g = {k: CH.Gop() for k in VL}; ds = dung(g)
    obs = CH.gan_vat(ten, g, VL, GOC, thanh_phan='den', gan_vao=gan)
    hb = CH.do_hop(obs)
    DS.append({'ten': ten, 'tam': [round((a + b) / 2, 3) for a, b in zip(*hb)], 'kt': [round(b - a, 3) for a, b in zip(*hb)],
               'xoay_do': [0, 0, 0], 'so_bong': ds['so'], 'gan': {'vao': gan, 'mat': mat, 'diem': ds['diem']}})


DG = bpy.context.evaluated_depsgraph_get()


def x_mat_mui(y, z):
    """tia từ trước mũi (x = -2) đi +x → x chạm mặt khối mui thật (B2), để đèn ngồi đúng mặt nghiêng"""
    ok, p, *_ , ob, _m = sc.ray_cast(DG, Vector((-2, y, z)), Vector((1, 0, 0)))
    assert ok, f'tia mũi trượt ở y={y} z={z}'
    return round(p.x, 3)


def z_noc(x, y):
    """tia từ trên (z = 6) đi xuống → z mặt trên thân thật tại (x, y)"""
    ok, p, *_ = sc.ray_cast(DG, Vector((x, y, 6)), Vector((0, 0, -1)))
    assert ok, f'tia nóc trượt ở x={x} y={y}'
    return round(p.z, 3)


ZG_MUI = z_noc(0.42, -0.62)   # đo một lần trước khi dựng (bên thấy = trái), phải đối xứng
for s, ts in ((-1, 't'), (1, 'p')):
    # mũi: 2 đèn tròn chồng sát nhau hai bên lưới tản nhiệt (tờ: hai bóng gần chạm), ngồi trên mặt mũi thật
    YM, ZM = s * 0.36, (1.665, 1.455)
    cum(f'den-mui-{ts}', 'mui', 'mặt trước, hai bên lưới tản nhiệt',
        lambda g, s=s, YM=YM: [den_tron(g, (x_mat_mui(YM, z) - 0.012, YM, z), -1, 0.1) for z in ZM] and {'so': 2, 'diem': [x_mat_mui(YM, 1.56), YM, 1.56]})
    # góc nắp mũi: cụm 2 bóng nhỏ trên nóc mũi, chĩa tới
    cum(f'den-goc-mui-{ts}', 'mui', 'nóc mũi, góc trước',
        lambda g, s=s, ZG=ZG_MUI: (g['vo'].them(CH.hop((0.42, s * 0.62, ZG + 0.05), 0.14, 0.32, 0.1)),
                        [den_vuong(g, (0.35, s * 0.62 + dy, ZG + 0.05), -1, 0.13, 0.08, 0.02) for dy in (-0.075, 0.075)]) and {'so': 2, 'diem': [0.42, s * 0.62, ZG]})
    # đèn hậu đỏ chữ nhật trên mặt đuôi hông sau
    cum(f'den-hau-{ts}', 'than-hong-' + ts + '-sau', 'mặt sau đuôi hông',
        lambda g, s=s: den_vuong(g, (8.975, s * 0.9, 2.02), 1, 0.23, 0.14, 0.06, 'do') or {'so': 1, 'diem': [8.955, s * 0.9, 2.02]})
    # đèn đỏ đứng nhỏ cạnh cửa đuôi
    cum(f'den-hau-nho-{ts}', 'duoi', 'mặt sau đuôi, cạnh cửa',
        lambda g, s=s: den_vuong(g, (9.075, s * 0.53, 1.98), 1, 0.08, 0.28, 0.04, 'do') or {'so': 1, 'diem': [9.06, s * 0.53, 1.98]})

# nóc trước: hàng 6 đèn nhỏ trên den-noc, mép trước x 1,5
cum('den-noc-hang', 'den-noc', 'nóc giá đèn trước, mép trước',
    lambda g: (g['vo'].them(CH.hop((1.62, 0, 2.95), 0.12, 1.16, 0.06)),
               [den_vuong(g, (1.56, -0.5 + 0.2 * k, 3.04), -1, 0.15, 0.12, 0.1) for k in range(6)]) and {'so': 6, 'diem': [1.62, 0.0, 2.92]})
# giá đèn 2 tầng trên den-noc-gia, mặt trước x 2,8: trên 4, dưới 5
cum('den-noc-gia-bang', 'den-noc-gia', 'mặt trước giá đèn',
    lambda g: ([den_vuong(g, (2.795, -0.33 + 0.22 * k, 3.16), -1, 0.17, 0.15, 0.1) for k in range(4)],
               [den_vuong(g, (2.795, -0.36 + 0.18 * k, 2.96), -1, 0.15, 0.15, 0.1) for k in range(5)]) and {'so': 9, 'diem': [2.8, 0.0, 3.06]})
# thanh 3 đèn đỏ trước giá
cum('den-noc-do', 'den-noc', 'nóc giá đèn trước, sát giá 2 tầng',
    lambda g: (g['vo'].them(CH.hop((2.55, 0, 2.96), 0.1, 0.4, 0.08)),
               [den_vuong(g, (2.495, -0.12 + 0.12 * k, 3.04), -1, 0.1, 0.08, 0.06, 'do') for k in range(3)]) and {'so': 3, 'diem': [2.55, 0.0, 2.92]})
# đỉnh đuôi: thanh vàng ngắn giữa
cum('den-hau-noc', 'duoi', 'đỉnh mặt sau đuôi, giữa',
    lambda g: den_vuong(g, (9.0, 0, 2.66), 1, 0.34, 0.07, 0.08) or {'so': 1, 'diem': [8.96, 0.0, 2.6]})

json.dump({'so_cum': len(DS), 'so_bong': sum(d['so_bong'] for d in DS), 'den': DS,
           'nguon': 'tờ phối cảnh b1/cat/phoi-canh.png (mũi, nóc) · tờ sau b1/cat/rear.png (đèn hậu) · chỗ khuất đối xứng'},
          open(os.path.join(T, 'den.json'), 'w'), ensure_ascii=False, indent=1)
print('đèn', len(DS), 'cụm', sum(d['so_bong'] for d in DS), 'bóng')

M = CH.May(sc)
M.chup_pc('xem-phoi-canh-den.png')
M.chup('xem-den-mui.png', (1.0, 0.55, -0.25), 2.6, 1.6, (0.1, 0, 1.75), px=300)
M.chup('xem-den-noc.png', (1.0, 0.45, -0.5), 3.0, 1.4, (2.3, 0, 2.95), px=300)
M.chup('xem-den-hau.png', (-1.0, 0, 0), 2.8, 1.4, (9.0, 0, 2.05), px=300)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(T, 'xe-den.blend'))
subprocess.run(['python3', os.path.join(T, 'doi_chieu.py'), 'xem-phoi-canh-den.png', 'doi-chieu-den.png', 'den'], check=True)
print('xong →', T)
