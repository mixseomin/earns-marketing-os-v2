# BƯỚC 4 · CỤM ĂNG-TEN: thay 4 cột giữ chỗ B2 (ang-ten-1/2 hai bên) bằng ăng-ten chi tiết, dựng trên b4/xe-den.blend.
#   Đọc từ tờ phối cảnh b1/cat/phoi-canh.png (06/12/2026):
#     - nóc trước, sau hàng 6 đèn: 2 cần roi mảnh cao (một mỗi bên) → đặt x 1,85, |y| 0,52;
#     - sau giá đèn 2 tầng: 1 cột giữa to hơn, cao nhất (vượt mép trên tờ) → x 4,25, y 0;
#     - cuối nóc, cạnh đuôi bệ phóng: chùm 3 cần roi nghiêng ra sau ~8°; tờ sau b1/cat/rear.png cũng thấy chùm cần sau.
#       Chùm sau dựng mỗi bên một chùm (bên khuất đối xứng bên thấy — anh chốt), giữ đúng chỗ gốc của 2 cột B2 (x 8,4 / 8,6).
#   Mỗi cột: đế hộp + chân lò xo (ống to ngắn) + cần thon 3 đoạn + núm đầu. z chân đo bằng tia dò xuống mặt thân thật.
# Ra: b4/xe-ang-ten.blend · b4/ang-ten.json · b4/xem-phoi-canh-at.png · b4/xem-ang-ten-noc.png · b4/xem-ang-ten-sau.png
# Chạy (iMac): /Applications/Blender.app/Contents/MacOS/Blender -b -P b4/ang_ten.py
# tra-repo-ok: keo dán bpy dựng lưới thủ tục cho cụm ăng-ten nội bộ.
import os, json, math, importlib.util
import bpy
from mathutils import Vector

T = os.path.dirname(os.path.abspath(__file__))
sp = importlib.util.spec_from_file_location('chung', os.path.join(T, 'chung.py')); CH = importlib.util.module_from_spec(sp); sp.loader.exec_module(CH)

bpy.ops.wm.open_mainfile(filepath=os.path.join(T, 'xe-den.blend'))
sc = bpy.context.scene
cu = [o.name for o in bpy.data.objects if o.name.startswith('ang-ten-')]
for n in cu: bpy.data.objects.remove(bpy.data.objects[n], do_unlink=True)   # khối giữ chỗ B2 (tệp B2 giữ nguyên)
VL = {'de': CH.vat_lieu('b4-at-de', (0.2, 0.2, 0.22)), 'can': CH.vat_lieu('b4-at-can', (0.1, 0.1, 0.11)),
      'do': CH.vat_lieu('b4-at-num', (0.85, 0.08, 0.06))}
GOC = bpy.data.collections.new('ang-ten'); sc.collection.children.link(GOC)
DG = bpy.context.evaluated_depsgraph_get()
DS = []


def z_noc(x, y):
    ok, p, *_ = sc.ray_cast(DG, Vector((x, y, 8)), Vector((0, 0, -1)))
    assert ok, f'tia nóc trượt ở x={x} y={y}'
    return round(p.z, 3)


def cot(g, goc, cao, nghieng_do=0.0, r0=0.016, de=True):
    """một ăng-ten: chân tại goc, cao m, nghiêng về sau (+x) nghieng_do độ. Trả đỉnh."""
    a = math.radians(nghieng_do); u = Vector((math.sin(a), 0, math.cos(a))); p = Vector(goc)
    if de: g['de'].them(CH.hop(p + Vector((0, 0, 0.03)), 0.12, 0.1, 0.06))
    lx = p + u * 0.06; g['de'].them(CH.ong([lx, lx + u * 0.12], r0 * 1.9, 12))          # chân lò xo
    q = lx + u * 0.12; L = cao - 0.18
    for k, (f, r) in enumerate(((0.4, r0), (0.35, r0 * 0.7), (0.25, r0 * 0.45))):      # cần thon 3 đoạn
        g['can'].them(CH.ong([q, q + u * L * f], r, 8)); q = q + u * L * f
    g['do'].them(CH.ong([q, q + u * 0.025], r0 * 0.9, 8))                                 # núm đầu
    return [round(v, 3) for v in q + u * 0.025]


def cum(ten, gan, mat, dung):
    g = {k: CH.Gop() for k in VL}; ds = dung(g)
    obs = CH.gan_vat(ten, g, VL, GOC, thanh_phan='ang-ten', gan_vao=gan)
    hb = CH.do_hop(obs)
    DS.append({'ten': ten, 'tam': [round((a + b) / 2, 3) for a, b in zip(*hb)], 'kt': [round(b - a, 3) for a, b in zip(*hb)],
               'xoay_do': [0, ds.get('nghieng', 0), 0], 'so_can': ds['so'], 'dinh': ds['dinh'],
               'gan': {'vao': gan, 'mat': mat, 'diem': ds['diem']}})


# đo chân TRƯỚC khi dựng (tia không chạm vào ăng-ten vừa dựng); bên khuất = đối xứng bên trái
Z_TRUOC = z_noc(1.85, -0.52); Z_GIUA = z_noc(4.25, 0.0)
Z_SAU = {x: z_noc(x, -y) for x, y in ((8.4, 0.55), (8.55, 0.65), (8.7, 0.75))}
for s, ts in ((-1, 't'), (1, 'p')):
    cum(f'ang-ten-truoc-{ts}', 'den-noc', 'nóc trước, sau hàng 6 đèn',
        lambda g, s=s: (lambda d: {'so': 1, 'dinh': [d], 'diem': [1.85, s * 0.52, Z_TRUOC]})(cot(g, (1.85, s * 0.52, Z_TRUOC), 1.35)))
    cum(f'ang-ten-sau-{ts}', 'than-noc', 'cuối nóc, mép ' + ('trái' if s < 0 else 'phải') + ', cạnh đuôi bệ phóng',
        lambda g, s=s: {'so': 3, 'nghieng': 8,
                        'dinh': [cot(g, (x, s * y, Z_SAU[x]), h, 8, 0.013) for (x, y), h in zip(((8.4, 0.55), (8.55, 0.65), (8.7, 0.75)), (1.15, 0.95, 0.8))],
                        'diem': [8.55, s * 0.65, Z_SAU[8.55]]})
cum('ang-ten-giua', 'den-noc-gia', 'nóc sau giá đèn 2 tầng, giữa',
    lambda g: {'so': 1, 'dinh': [cot(g, (4.25, 0.0, Z_GIUA), 1.7, 0, 0.024)], 'diem': [4.25, 0.0, Z_GIUA]})

json.dump({'so_cum': len(DS), 'so_can': sum(d['so_can'] for d in DS), 'thay_khoi_b2': cu, 'ang_ten': DS,
           'nguon': 'tờ phối cảnh b1/cat/phoi-canh.png (2 roi trước, cột giữa, chùm 3 sau) · tờ sau b1/cat/rear.png · chỗ khuất đối xứng'},
          open(os.path.join(T, 'ang-ten.json'), 'w'), ensure_ascii=False, indent=1)
print('ăng-ten', len(DS), 'cụm', sum(d['so_can'] for d in DS), 'cần · gỡ giữ chỗ', cu)

M = CH.May(sc)
M.chup_pc('xem-phoi-canh-at.png')
M.chup('xem-ang-ten-noc.png', (0.6, 1.0, -0.35), 9.4, 3.4, (4.6, 0, 3.6), px=200)
M.chup('xem-ang-ten-sau.png', (-1.0, 0, 0), 3.0, 2.4, (8.6, 0, 3.4), px=260)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(T, 'xe-ang-ten.blend'))
print('xong →', T)
