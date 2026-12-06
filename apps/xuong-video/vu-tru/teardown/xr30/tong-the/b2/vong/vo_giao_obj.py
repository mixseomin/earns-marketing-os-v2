# Xuất khối vỏ giao (vo_giao.py → npz) thành OBJ: chỉ mặt voxel lộ ra ngoài, gộp đỉnh trùng. Dùng: python3 vo_giao_obj.py <vo.npz> <ra.obj> [gộp=2]
import sys, numpy as np
d = np.load(sys.argv[1]); V = d['v']; g0 = d['goc']; B = float(d['buoc']); k = int(sys.argv[3]) if len(sys.argv) > 3 else 2
if k > 1:  # thô hoá k×k×k (ô có ≥ nửa voxel đặc thì đặc) cho lưới gọn
    s = [n // k * k for n in V.shape]; V = V[:s[0], :s[1], :s[2]].reshape(s[0]//k, k, s[1]//k, k, s[2]//k, k).mean((1, 3, 5)) >= 0.5
    g0 = g0 - B / 2 + B * k / 2; B *= k
P = np.pad(V, 1); faces = []; vid = {}; verts = []
def v(p):
    t = tuple(p)
    if t not in vid: vid[t] = len(verts) + 1; verts.append(t)
    return vid[t]
O = {0: [(0,0,0),(0,1,0),(0,1,1),(0,0,1)], 1: [(0,0,0),(0,0,1),(1,0,1),(1,0,0)], 2: [(0,0,0),(1,0,0),(1,1,0),(0,1,0)]}
for ax in range(3):
    for sg in (-1, 1):
        nb = np.roll(P, -sg, axis=ax)
        idx = np.argwhere(P & ~nb)
        for c in idx:
            c = c - 1; base = c.copy()
            if sg == 1: base[ax] += 1
            q = [v(base + np.array(o)) for o in O[ax]]
            faces.append(q if sg == 1 else q[::-1])
with open(sys.argv[2], 'w') as f:
    for a, b, c in verts: f.write(f'v {g0[0]-B/2+a*B:.4f} {g0[1]-B/2+b*B:.4f} {g0[2]-B/2+c*B:.4f}\n')
    for q in faces: f.write('f ' + ' '.join(map(str, q)) + '\n')
print(len(verts), 'đỉnh', len(faces), 'mặt', 'bước', B)
