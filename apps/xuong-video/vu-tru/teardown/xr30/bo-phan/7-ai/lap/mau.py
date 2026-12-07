# Màu THẬT từng chi tiết XR-30 theo ảnh gốc (goc/xr30-goc.jpeg): giáp trắng, lốp xám đen, điểm nhấn đỏ (lò xo, tâm mâm,
# mặt ống phóng, dây), kính tối, đèn hổ phách. Một sổ dùng chung cho lap-blender.py (lúc dựng), ghep-xe.py và to-mau-glb.py.
# Vì sao có tệp này (anh 07/12/2026 "sao ảnh thật lại ko có màu"): trước đây chỉ đặt mat.diffuse_color = màu dò lỗi của
# khung nhìn Blender → glTF không mang màu đó, mọi vật liệu ra baseColor mặc định 0,8 xám → worlds "Ảnh thật" trắng bệch.
# Giá trị viết theo sRGB (mắt nhìn), hàm vl() đổi sang tuyến tính cho baseColorFactor / Principled BSDF.
import re

# tên: (sRGB hex, metallic, roughness)
VAT_LIEU = {
    'giap_trang':   ('#E4E4DF', 0.05, 0.55),
    'cao_su':       ('#3A3A3C', 0.0, 0.92),
    'do':           ('#D21E1E', 0.05, 0.45),
    'den_do':       ('#FF2A1A', 0.0, 0.25),
    'den_vang':     ('#FFC35A', 0.0, 0.25),
    'kim_loai':     ('#A3A6AB', 0.85, 0.35),
    'kim_loai_toi': ('#55585E', 0.7, 0.45),
    'den':          ('#1C1C1E', 0.0, 0.6),
    'kinh':         ('#1E2A33', 0.0, 0.08),
}
# màu mặc định mỗi cụm + chi tiết khác màu cụm (mã theo chi-tiet.json: <cụm>.<thứ tự từ 1>)
CUM = {
    'lop': 'cao_su', 'mam': 'giap_trang', 'khung-xuong': 'kim_loai_toi', 'khoang-lai': 'den', 'cua-nap': 'giap_trang',
    'dong-co': 'kim_loai_toi', 'pin': 'kim_loai_toi', 'dong-co-banh': 'kim_loai_toi', 'lam-mat': 'kim_loai', 'lai': 'kim_loai_toi',
    'de-vu-khi': 'giap_trang', 'dien-tu': 'den', 'giam-xoc': 'kim_loai', 'gam-cang': 'kim_loai_toi', 'dau-xe': 'giap_trang',
    'ca-bin': 'giap_trang', 'gian-den': 'kim_loai_toi', 'ong-phong': 'giap_trang', 'duoi-xe': 'giap_trang',
}
CT = {
    'lop.9': 'kim_loai', 'lop.10': 'do',
    'mam.1': 'kim_loai_toi', 'mam.2': 'kim_loai_toi', 'mam.3': 'do', 'mam.6': 'kim_loai', 'mam.7': 'do', 'mam.8': 'kim_loai_toi',
    'mam.9': 'do', 'mam.10': 'kim_loai', 'mam.11': 'kim_loai_toi',
    'khoang-lai.5': 'kinh',
    'cua-nap.2': 'kim_loai_toi', 'cua-nap.3': 'kim_loai', 'cua-nap.4': 'kim_loai', 'cua-nap.5': 'do', 'cua-nap.6': 'den',
    'cua-nap.7': 'kim_loai_toi', 'cua-nap.8': 'kinh',
    'dong-co.5': 'kim_loai', 'pin.6': 'do',
    'dong-co-banh.4': 'kim_loai', 'dong-co-banh.5': 'do', 'dong-co-banh.7': 'den',
    'lam-mat.2': 'den', 'lam-mat.5': 'den', 'lai.4': 'den',
    'de-vu-khi.3': 'kim_loai_toi', 'de-vu-khi.4': 'kim_loai_toi', 'de-vu-khi.5': 'kim_loai_toi', 'de-vu-khi.7': 'kinh',
    'dien-tu.1': 'do', 'dien-tu.3': 'kinh',
    'giam-xoc.1': 'kim_loai_toi', 'giam-xoc.3': 'do', 'giam-xoc.4': 'kim_loai_toi', 'giam-xoc.5': 'kim_loai_toi',
    'giam-xoc.6': 'kim_loai_toi', 'giam-xoc.7': 'den',
    'gam-cang.3': 'kim_loai', 'gam-cang.4': 'den', 'gam-cang.5': 'den',
    'dau-xe.2': 'den', 'dau-xe.3': 'den', 'dau-xe.4': 'den_vang', 'dau-xe.5': 'kim_loai_toi', 'dau-xe.6': 'kim_loai_toi',
    'dau-xe.7': 'kim_loai_toi',
    'ca-bin.3': 'kinh', 'ca-bin.4': 'kinh', 'ca-bin.5': 'kim_loai_toi', 'ca-bin.6': 'den', 'ca-bin.7': 'kim_loai',
    'gian-den.2': 'den_vang', 'gian-den.3': 'do', 'gian-den.4': 'den', 'gian-den.5': 'den', 'gian-den.6': 'kim_loai',
    'ong-phong.1': 'do', 'ong-phong.2': 'den', 'ong-phong.4': 'kim_loai_toi', 'ong-phong.5': 'kim_loai_toi',
    'ong-phong.6': 'kim_loai_toi', 'ong-phong.7': 'do',
    'duoi-xe.2': 'den_do', 'duoi-xe.5': 'kim_loai_toi', 'duoi-xe.6': 'kim_loai_toi', 'duoi-xe.7': 'den',
}
KHOI_CU = 'kim_loai_toi'   # khối số đo cũ (chưa có bản dựng AI) trong ghep-xe


def _tt(c):
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def vl(ten):
    """tên vật liệu → (rgba tuyến tính, metallic, roughness)"""
    h, me, ro = VAT_LIEU[ten]
    return tuple(round(_tt(int(h[k:k + 2], 16) / 255), 4) for k in (1, 3, 5)) + (1.0,), me, ro


def vat_lieu_cua(ma):
    """mã chi tiết ('dau-xe.4', 'dau-xe.4.001', 'dau-xe.4.a') → tên vật liệu; None nếu không nhận ra cụm"""
    m = re.match(r'([a-z-]+)\.(\d+)', ma or '')
    if not m or m[1] not in CUM: return None
    return CT.get(f'{m[1]}.{m[2]}', CUM[m[1]])


def to_blender(mat, ten):
    """đặt màu thật lên Principled BSDF (cái glTF xuất ra) + diffuse_color (khung nhìn)"""
    rgba, me, ro = vl(ten)
    mat.use_nodes = True
    p = next(n for n in mat.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    p.inputs['Base Color'].default_value = rgba; p.inputs['Metallic'].default_value = me; p.inputs['Roughness'].default_value = ro
    mat.diffuse_color = rgba; mat.metallic = me; mat.roughness = ro


if __name__ == '__main__':   # tự kiểm: mọi mã ngoại lệ thuộc cụm đã khai + vật liệu có thật
    for k, v in {**CT, **{c + '.1': v for c, v in CUM.items()}}.items():
        assert vat_lieu_cua(k) and v in VAT_LIEU, k
    assert vat_lieu_cua('dau-xe.4.001') == 'den_vang' and vat_lieu_cua('khung') is None
    print('mau.py ok', len(CUM), 'cụm,', len(CT), 'ngoại lệ')
