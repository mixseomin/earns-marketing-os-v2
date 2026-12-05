#!/usr/bin/env python3
# tra-repo-ok: dán keo nội bộ — khớp rig XR-30: đọc rig.json (trục, chốt, tầm), xoay / dời khối đặc build123d
# của chi-tiet.json theo từng tư thế (treo ±200 · lái 4 bánh · tháp hướng × tầm · nắp nóc), giao khối chính xác
# giữa phần động và mọi phần còn lại (bỏ cặp 'lap'), báo chỗ CHỒNG kèm tư thế.
# Chạy:  ~/.venvs/build123d/bin/python scripts-khop/khop-rig.py          (exit 1 khi có chồng)
#        ~/.venvs/build123d/bin/python scripts-khop/khop-rig.py --pha    (phá thử: lái 80° → phải ĐỎ)
#        ... --chi treo|thap|nap                                          (chỉ quét một nhóm rig)
import json, math, sys, os, multiprocessing as mp
from collections import defaultdict
from build123d import Axis
from khoi_chung import DIR, nap_goc, nhan_ban, dung, khoi1, ghep, diem, hinh_goc

PHA = '--pha' in sys.argv
CHI = sys.argv[sys.argv.index('--chi') + 1] if '--chi' in sys.argv else None
CHONG_MIN = 1000.0      # mm³ — cùng ngưỡng dung-khoi.py
R = json.loads((DIR / 'rig.json').read_text())

goc, tim = nap_goc()
ma = nhan_ban(goc)
for m in ma:
    m['khoi_dac'] = dung(m)
    m['bb'] = m['khoi_dac'].bounding_box()
theo_id = {m['id']: m for m in ma}


# ---------- phép biến: danh sách ('r', gốc, hướng, độ) | ('t', vec) ----------
def xoay_diem(p, o, d, deg):
    a = math.radians(deg)
    n = math.sqrt(sum(x * x for x in d)); k = [x / n for x in d]
    v = [p[i] - o[i] for i in range(3)]
    kv = [k[1] * v[2] - k[2] * v[1], k[2] * v[0] - k[0] * v[2], k[0] * v[1] - k[1] * v[0]]
    kd = sum(k[i] * v[i] for i in range(3))
    return tuple(o[i] + v[i] * math.cos(a) + kv[i] * math.sin(a) + k[i] * kd * (1 - math.cos(a)) for i in range(3))


def bien_diem(p, ops):
    for op in ops:
        p = xoay_diem(p, op[1], op[2], op[3]) if op[0] == 'r' else tuple(p[i] + op[1][i] for i in range(3))
    return p


def bien_khoi(s, ops):
    for op in ops:
        s = s.rotate(Axis(op[1], op[2]), op[3]) if op[0] == 'r' else s.translate(op[1])
    return s


def thanh(A, B, B2):  # thanh nối A (đứng yên) với B (đi theo phần động tới B2): xoay quanh A cho hướng A→B thành A→B2
    u = [B[i] - A[i] for i in range(3)]; v = [B2[i] - A[i] for i in range(3)]
    ax = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]
    nu, nv, na = (math.sqrt(sum(x * x for x in w)) for w in (u, v, ax))
    if na < 1e-6 * nu * nv:
        return []
    return [('r', A, tuple(ax), math.degrees(math.atan2(na, sum(u[i] * v[i] for i in range(3)))))]


# ---------- tư thế → chuyển động của từng bản chi tiết ----------
# mỗi mục: id → (khoá nhóm cứng, ops cả chi tiết)  hoặc  (None, [ops | None cho từng khối])
T = R['treo']; L = R['lai']; TH = R['thap']; N = R['nap']
GOC_TREO = sorted({m['ma'] for m in ma if m['ma'] and tim[m['goc']]['nhan'] == '6goc'})


def treo_lai(dz, the):
    mv = {}
    for c in GOC_TREO:
        sy = -1 if c.endswith('P') else 1
        xk = diem(c, (2700, 0, 0))[0]
        tc = 0 if c[0] == 'G' else (the if c[0] == 'T' else (-the if L['cau_sau_nguoc_chieu'] else the))
        if dz == 0 and tc == 0:
            continue
        cang = {}
        for ten, chot, khop in (('tren', T['chot_cang_tren'], T['khop_cau_tren']), ('duoi', T['chot_cang_duoi'], T['khop_cau_duoi'])):
            ly, lz = khop[0] - chot[0], khop[1] - chot[1]
            Lc = math.hypot(ly, lz)
            da = math.degrees(math.asin(max(-1, min(1, (lz + dz) / Lc))) - math.asin(lz / Lc))
            ops = [('r', (xk, sy * chot[0], chot[1]), (1, 0, 0), sy * da)] if dz else []
            k2 = bien_diem((xk, sy * khop[0], khop[1]), ops)
            cang[ten] = (ops, k2[1] - sy * khop[0])
        tru = ([('r', (xk, sy * L['tru_lai'][1], 0), (0, 0, 1), tc)] if tc else []) + \
              ([('t', (0, (cang['tren'][1] + cang['duoi'][1]) / 2, dz))] if dz else [])
        e = (xk, sy * T['mat_duoi_giam_xoc'][0], T['mat_duoi_giam_xoc'][1])
        e2 = bien_diem(e, cang['duoi'][0])
        de = tuple(e2[i] - e[i] for i in range(3))
        dgx, nua = [('t', de)], [('t', tuple(x / 2 for x in de))]
        for m in ma:
            if m['ma'] != c:
                continue
            g, bo = m['goc'], m['goc'].split('.')[0]
            if bo in T['theo_tru_dung'] or g in T['theo_tru_dung']:
                mv[m['id']] = (f'tru@{c}', tru)
            elif g == T['cang_tren'] and cang['tren'][0]:
                mv[m['id']] = (f'cangtren@{c}', cang['tren'][0])
            elif g == T['cang_duoi'] and cang['duoi'][0]:
                mv[m['id']] = (f'cangduoi@{c}', cang['duoi'][0])
            elif g == T['ong_cap']['id']:
                A, B = diem(c, T['ong_cap']['dau_trong']), diem(c, T['ong_cap']['dau_ngoai'])
                mv[m['id']] = (None, [thanh(A, B, bien_diem(B, tru))])
            elif g == L['thanh_giang']['id']:
                A, B = diem(c, L['thanh_giang']['dau_trong']), diem(c, L['thanh_giang']['dau_ngoai'])
                mv[m['id']] = (None, [thanh(A, B, bien_diem(B, tru))])
            elif bo == 'giam-xoc' and dz:
                cach = {'giam-xoc.1': [dgx], 'giam-xoc.4': [dgx, dgx], 'giam-xoc.5': [None, dgx],
                        'giam-xoc.6': [dgx, None], 'giam-xoc.3': [nua]}.get(g)
                if cach:
                    mv[m['id']] = (None, cach)
    return mv


def thap(psi, phi):
    Y = [('r', (TH['truc_huong'][0], TH['truc_huong'][1], 0), (0, 0, 1), psi)] if psi else []
    P = ([('r', (TH['truc_tam'][0], 0, TH['truc_tam'][1]), (0, 1, 0), -phi)] if phi else []) + Y   # tầm dương = mũi trống ngóc lên
    mv = {}
    for m in ma:
        g = m['goc']
        for q in TH['quay_huong']:
            if q == g and Y:
                mv[m['id']] = ('huong', Y)
            elif q.startswith(g + '#') and Y:
                k = int(q.split('#')[1])
                mv[m['id']] = (None, [Y if i == k else None for i in range(len(m['khoi']))])
        if P and any(g == q or g.split('.')[0] == q for q in TH['quay_tam']):
            mv[m['id']] = ('tam', P)
    return mv


def nap(beta):
    H = [('r', (N['ban_le'][0], 0, N['ban_le'][1]), (0, 1, 0), -beta)] if beta else []   # mép trước nhấc lên
    mv = {}
    if not H:
        return mv
    for q in N['quay']:
        mv[q] = ('nap', H)
    k = N['thanh_khi']
    m = theo_id[k['id']]
    cach = []
    for h in m['khoi']:
        sy = 1 if h['ong']['a'][1] > 0 else -1
        A = (k['dau_khung'][0], sy * k['dau_khung'][1], k['dau_khung'][2]); B = (k['dau_nap'][0], sy * k['dau_nap'][1], k['dau_nap'][2])
        cach.append(thanh(A, B, bien_diem(B, H)))
    mv[k['id']] = (None, cach)
    return mv


def gop(*mvs):
    out = {}
    for x in mvs:
        out.update(x)
    return out


# ---------- danh sách tư thế ----------
TU_THE = []   # (nhóm, nhãn, dict tham số)
if PHA:
    TU_THE.append(('pha', 'lái 80° (phá thử)', {'dz': 0, 'lai': 80}))
else:
    if CHI in (None, 'treo'):
        for dz in [0] + T['hanh_trinh_mm']:
            for th in [0] + L['goc_deg']:
                if dz or th:
                    TU_THE.append(('treo', f'treo {dz:+d} mm · lái {th:+d}°', {'dz': dz, 'lai': th}))
    if CHI in (None, 'thap'):
        for phi in TH['tam_deg']:
            for psi in TH['huong_deg']:
                if psi or phi:
                    TU_THE.append(('thap', f'tháp hướng {psi}° · tầm {phi:+d}°', {'huong': psi, 'tam': phi}))
    if CHI in (None, 'nap'):
        for b in N['goc_deg']:
            TU_THE.append(('nap', f'nắp mở {b}° (tháp ở 0°/0°)', {'nap': b}))
            for psi, phi in N.get('thap_khi_mo', ((0, 30), (0, -10))):   # khoá liên động: nắp chỉ mở khi tháp ở các tư thế này
                TU_THE.append(('nap', f'nắp mở {b}° · tháp hướng {psi}° tầm {phi:+d}°', {'nap': b, 'huong': psi, 'tam': phi}))


def chuyen_dong(p):
    return gop(treo_lai(p.get('dz', 0), p.get('lai', 0)) if ('dz' in p or 'lai' in p) else {},
               thap(p.get('huong', 0), p.get('tam', 0)) if ('huong' in p or 'tam' in p) else {},
               nap(p['nap']) if 'nap' in p else {})


def chong(bb1, bb2):
    return all(tuple(bb1.min)[k] <= tuple(bb2.max)[k] and tuple(bb2.min)[k] <= tuple(bb1.max)[k] for k in range(3))


def kiem(idx):
    nhom, nhan, p = TU_THE[idx]
    mv = chuyen_dong(p)
    dong = {}
    for i, (khoa, ops) in mv.items():
        m = theo_id[i]
        if khoa is not None:
            s = bien_khoi(m['khoi_dac'], ops)
        else:
            if hinh_goc(m['goc']) is not None:   # mỗi khối bao một chuyển động riêng thì hình thật phải tách theo khối — chưa có, kêu to
                raise SystemExit(f"{i}: có hình thật (hinh/{m['goc']}.py) nhưng rig chuyển từng khối riêng — tách hình thành nhiều chi tiết trước")
            s = None
            for h, o in zip(m['khoi'], ops):
                b = khoi1(h)
                b = bien_khoi(b, o) if o else b
                s = b if s is None else s + b
            khoa = f'rieng:{i}'
        dong[i] = (khoa, s, s.bounding_box())
    out, xong = [], set()
    for i, (ka, sa, ba) in dong.items():
        A = theo_id[i]
        for B in ma:
            j = B['id']
            if j == i or (j in dong and (dong[j][0] == ka or (j, i) in xong)) or ghep(A, B):
                continue
            sb, bb = (dong[j][1], dong[j][2]) if j in dong else (B['khoi_dac'], B['bb'])
            if not chong(ba, bb):
                continue
            xong.add((i, j))
            g = sa & sb
            V = sum(x.volume for x in g.solids()) if g is not None else 0
            if V > CHONG_MIN:
                c = g.bounding_box().center()
                out.append((i, j, round(V / 1000), (round(c.X), round(c.Y), round(c.Z))))
    return idx, len(dong), out


if __name__ == '__main__':
    n = len(TU_THE)
    print(f'khop-rig{" (PHÁ THỬ)" if PHA else ""}: {len(ma)} khối · {n} tư thế · song song {os.cpu_count()} nhân')
    ket = [None] * n
    with mp.get_context('spawn').Pool(min(os.cpu_count(), n)) as pool:
        for k, (idx, sodong, out) in enumerate(pool.imap_unordered(kiem, range(n))):
            ket[idx] = (sodong, out)
            if (k + 1) % 20 == 0:
                print(f'  … {k + 1}/{n}', flush=True)
    tong = 0
    bao = []
    for nhom in dict.fromkeys(t[0] for t in TU_THE):
        ds = [(TU_THE[i][1], TU_THE[i][2], ket[i]) for i in range(n) if TU_THE[i][0] == nhom]
        loi = [(nh, p, o) for nh, p, (sd, o) in ds if o]
        tong += sum(len(o) for _, _, o in loi)
        print(f'\n== {nhom}: {len(ds)} tư thế · {len(loi)} tư thế có chồng')
        # gom theo cặp chi tiết gốc (bỏ mã góc) để đọc được
        cap = defaultdict(list)
        for nh, p, o in loi:
            for i, j, V, c in o:
                cap[tuple(sorted((theo_id[i]['goc'], theo_id[j]['goc'])))].append((nh, V, c, i, j))
        for (a, b), xs in sorted(cap.items(), key=lambda kv: -max(x[1] for x in kv[1])):
            vmax = max(xs, key=lambda x: x[1])
            tt = sorted({x[0] for x in xs})
            print(f'  ✗ {a} ({tim[a]["ten"]}) × {b} ({tim[b]["ten"]}): {len(tt)} tư thế, lớn nhất {vmax[1]} cm³ ở «{vmax[0]}» quanh {vmax[2]} [{vmax[3]} × {vmax[4]}]')
            for t in tt[:6]:
                print(f'      · {t}')
            if len(tt) > 6:
                print(f'      · … và {len(tt) - 6} tư thế nữa')
        bao.append({'nhom': nhom, 'tu_the': [{'nhan': nh, 'tham_so': p, 'so_khoi_dong': sd, 'chong': [list(x) for x in o]} for nh, p, (sd, o) in ds]})
    if not PHA and CHI is None:
        (DIR / '6-khoi-3d' / 'rig-kiem.json').write_text(json.dumps({'chong_min_cm3': CHONG_MIN / 1000, 'nhom': bao}, ensure_ascii=False, indent=1))
    print(f'\n{"ĐỎ" if tong else "XANH"}: {tong} chỗ chồng trên {n} tư thế')
    sys.exit(1 if tong else 0)
