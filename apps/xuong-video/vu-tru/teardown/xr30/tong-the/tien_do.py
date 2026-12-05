#!/usr/bin/env python3
# SỔ TIẾN ĐỘ DỰNG XR-30 bản 2 (anh 06/12/2026) — nguồn của ngăn "📈 Tiến độ dựng" trên worlds.on.tc (#thu-vien/xe-scorpion-xr30-v2).
# Tệp cục bộ: tong-the/tien-do/tien-do.json + tong-the/tien-do/anh/*.jpg (trong repo, không ở scratchpad).
# Mỗi lần ghi → chép ngay lên box3 /opt/worlds-du-lieu/thu-vien-3d/tien-do/xe-scorpion-xr30-v2/ (kho DỮ LIỆU, nginx no-cache,
# không phải mã → không qua deploy); trang hỏi lại mỗi 4 giây nên thấy gần như tức thì.
# Máy dựng chỉ ghi LÁ; % và trạng thái nút cha trang tự tính.
#   python3 tien_do.py khoi-tao                         # dựng sổ mẫu (từ chối nếu đã có)
#   python3 tien_do.py dang <nút> ["ghi chú"]           # bắt đầu làm: trạng thái dang, bat_dau, dang_lam
#   python3 tien_do.py dat <nút> <cho|dang|xong|loi|chan> [--tien 0.4] [--ket-qua "…"] [--anh "tên=đường/dẫn.png" …]
#                           [--diem "iou=91" …] [--mo-ta …] [--nguon …] [--kich-thuoc …] [--so-luong N] [--khop-voi …]
#   python3 tien_do.py ghi "chữ" [--nut <nút>]           # thêm dòng nhật ký
#   python3 tien_do.py vi-tri <nút> --vt <json> [--nguon …]  # toạ độ / xoay / điểm gắn theo thành phần (b2/ghi_vi_tri.py gọi)
#   python3 tien_do.py day                              # chép lại toàn bộ lên box3
#   python3 tien_do.py xem                              # in cây + % ra màn
# Cờ chung: --khong-day (chỉ ghi cục bộ).
# tra-repo-ok: keo dán JSON + scp nội bộ cho một trang theo dõi.
import sys, os, json, argparse, subprocess, datetime, shutil

THU = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'tien-do')
TEP = os.path.join(THU, 'tien-do.json')
BOX = 'root@167.233.241.16'
DICH = '/opt/worlds-du-lieu/thu-vien-3d/tien-do/xe-scorpion-xr30-v2/'
GOC_ANH = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'goc', 'xr30-goc.jpeg')
TT = ('cho', 'dang', 'xong', 'loi', 'chan')


def bay_gio():
    return datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=7))).isoformat(timespec='seconds')


def N(id, ten, con=None, **k):
    n = {'id': id, 'ten': ten, **k}
    if con: n['con'] = con
    else: n.setdefault('trang_thai', 'cho')
    return n


def so_mau():
    A = [{'ten': 'Tờ concept gốc', 'url': 'anh/goc.jpg'}]
    ke = N('kh', 'Dựng XR-30 từ tờ concept gốc', [
        N('b1', 'Bước 1 · Tờ tham chiếu', [
            N('b1-cat', 'Cắt 3 hình + bảng thông số khỏi tờ gốc', anh=A, mo_ta='Phối cảnh 3/4, nhìn trên (TOP), nhìn sau (REAR), bảng thông số.'),
            N('b1-ty-le', 'Đưa TOP / REAR về tỉ lệ 8,2 × 3,6 × 3,2 m', cong='Khung bao hai hình khớp số ghi ±1%'),
            N('b1-camera', 'Khớp camera hình phối cảnh', mo_ta='Tra thư viện khớp camera có sẵn trước khi tự viết.', cong='Khối hộp 8,2×3,6×3,2 chiếu lên phối cảnh trùng mép xe'),
            N('b1-lech', 'Bảng lệch giữa 3 hình', mo_ta='Số ghi thắng về kích thước; ống phóng theo hình vẽ (10 ống, bảng ghi 12).'),
        ], cong='3 hình cùng tỉ lệ, camera phối cảnh khớp, bảng lệch đã chốt'),
        N('b2', 'Bước 2 · Khối thô (15–20 khối)', [
            N('b2-khoi', 'Dựng 15–20 khối lớn'),
            N('b2-cong', 'Chấm bóng 3 hình', cong='Bóng khối trùng bóng xe ở cả phối cảnh, TOP, REAR'),
            N('b2-trinh', 'Ảnh đầu tiên cho anh xem'),
        ]),
        N('b3', 'Bước 3 · Tách tấm lớn', [
            N('b3-tach', 'Cắt khối thô thành tấm theo đường ghép'),
            N('b3-cong', 'Chấm đường ghép + vùng màu 3 hình', cong='Đường ghép và vùng màu trùng tờ gốc ở 3 hình'),
        ]),
        N('b4', 'Bước 4 · Chi tiết theo cụm', [
            N('b4-banh', 'Cụm bánh (dựng 1, nhân 6)', cong='Chấm trên ảnh cắt phóng to'),
            N('b4-giam-chan', 'Giảm chấn đỏ', cong='Chấm trên ảnh cắt phóng to'),
            N('b4-den', 'Đèn mũi + dàn đèn nóc + đèn sau', cong='Chấm trên ảnh cắt phóng to'),
            N('b4-ang-ten', 'Ăng-ten', cong='Chấm trên ảnh cắt phóng to'),
            N('b4-cap', 'Ống cáp đỏ', cong='Chấm trên ảnh cắt phóng to'),
            N('b4-be-phong', 'Bệ phóng tên lửa (10 ống)', cong='Chấm trên ảnh cắt phóng to'),
        ], mo_ta='Dò chi tiết trên ảnh cắt → chiếu ngược từ camera đã khớp xuống mặt tấm → khuôn tham số. Nét có độ dày/bóng = khối; nét mảnh = vân.'),
        N('b5', 'Bước 5 · Bề mặt', [
            N('b5-decal', 'Decal cắt từ tờ gốc: 30, SCORPION, sọc đỏ, hoa văn vành'),
            N('b5-bu-long', 'Bu lông + đường ghép thành vân'),
            N('b5-nhan', 'Gắn nhãn phần không thấy: tự thiết kế / suy ra'),
        ]),
        N('b6', 'Bước 6 · Chuyển động', [N('b6-rig', 'rig.json + khop-rig.py: bánh quay, giảm chấn, bệ phóng xoay')]),
        N('b7', 'Bước 7 · Xuất bản lên worlds', [
            N('b7-glb', 'Mô hình 3D xoay được'),
            N('b7-cay', 'Cây thành phần: ảnh cắt gốc · khối 3D · ảnh chồng + điểm'),
            N('b7-bang', 'Bảng tổng đạt / chưa đạt'),
        ]),
    ])
    tp = N('xe', 'Xe XR-30', [
        N('than', 'Thân giáp', [N('than-hong-t', 'Tấm hông trái'), N('than-hong-p', 'Tấm hông phải'), N('than-noc', 'Nóc'), N('than-day', 'Đáy')]),
        N('cabin', 'Cabin kính đa giác'),
        N('mui', 'Mũi lục giác', [N('mui-luoi', 'Lưới tản nhiệt'), N('mui-den', 'Cụm đèn mũi', so_luong=6)]),
        N('duoi', 'Đuôi', [N('duoi-cua', 'Cửa sau'), N('duoi-den', 'Đèn sau')]),
        N('be-phong', 'Bệ phóng tên lửa', [N('bp-hop', 'Hộp phóng'), N('bp-ong', 'Ống phóng', so_luong=10, nguon='theo bản vẽ (bảng ghi 12)'), N('bp-de', 'Đế xoay')]),
        N('den-noc', 'Dàn đèn nóc'),
        N('ang-ten', 'Ăng-ten'),
        N('cap', 'Ống cáp đỏ'),
        N('banh', 'Cụm bánh', [N('banh-1', 'Bánh', so_luong=6, con=None), N('giam-chan', 'Giảm chấn đỏ', so_luong=6)]),
    ], kich_thuoc='8,2 × 3,6 × 3,2 m', nguon='theo bản vẽ', anh=A)
    return {'id': 'xe-scorpion-xr30-v2', 'cap_nhat': bay_gio(), 'dang_lam': '', 'nhat_ky': [], 'ke_hoach': ke, 'thanh_phan': tp}


def doc():
    return json.load(open(TEP))


def ghi_tep(d):
    d['cap_nhat'] = bay_gio()
    tam = TEP + '.tam'
    json.dump(d, open(tam, 'w'), ensure_ascii=False, indent=1); os.replace(tam, TEP)


def tim(d, id):
    def di(n):
        if n.get('id') == id: return n
        for c in n.get('con', []):
            r = di(c)
            if r: return r
    r = di(d['ke_hoach']) or di(d['thanh_phan'])
    if not r: sys.exit(f'✗ không có nút "{id}" — xem: python3 tien_do.py xem')
    return r


def anh_jpg(src, ten):   # ảnh bằng chứng → jpg ≤1600 px (nginx kho dữ liệu chỉ khai jpg)
    from PIL import Image
    os.makedirs(os.path.join(THU, 'anh'), exist_ok=True)
    im = Image.open(src).convert('RGB'); im.thumbnail((1600, 1600))
    im.save(os.path.join(THU, 'anh', ten), quality=86)
    return 'anh/' + ten


def day():
    r = subprocess.run(['ssh', BOX, f'mkdir -p {DICH}'], capture_output=True, text=True)
    if r.returncode: sys.exit(f'✗ không tạo được {DICH} trên box3: {r.stderr.strip()}')
    r = subprocess.run(['rsync', '-a', THU + '/', f'{BOX}:{DICH}'], capture_output=True, text=True)
    if r.returncode: sys.exit(f'✗ chép lên box3 hỏng: {r.stderr.strip()}')
    print(f'→ box3 {DICH}')


def nk(d, chu, nut=''):
    d['nhat_ky'] = (d.get('nhat_ky', []) + [{'luc': bay_gio(), 'nut': nut, 'chu': chu}])[-50:]


def xem(d):
    def t(n):
        if n.get('con'): return sum(t(c) for c in n['con']) / len(n['con'])
        return 1.0 if n.get('trang_thai') == 'xong' else float(n.get('tien') or 0)
    def in_(n, s=0):
        print(f"{'  ' * s}{n['id']:<14} {round(t(n) * 100):>3}%  {n.get('trang_thai', '') if not n.get('con') else '':<5} {n['ten']}")
        for c in n.get('con', []): in_(c, s + 1)
    in_(d['ke_hoach']); print(); in_(d['thanh_phan']); print('đang làm:', d.get('dang_lam'))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('lenh'); ap.add_argument('thu', nargs='*')
    for k in ('--ket-qua', '--mo-ta', '--nguon', '--kich-thuoc', '--khop-voi', '--cong', '--nut'): ap.add_argument(k)
    ap.add_argument('--tien', type=float); ap.add_argument('--so-luong', type=int)
    ap.add_argument('--anh', action='append', default=[]); ap.add_argument('--diem', action='append', default=[])
    ap.add_argument('--khong-day', action='store_true'); ap.add_argument('--kt'); ap.add_argument('--vt')
    a = ap.parse_args()
    if a.lenh == 'khoi-tao':
        if os.path.exists(TEP): sys.exit(f'✗ đã có {TEP} — không ghi đè')
        os.makedirs(THU, exist_ok=True); d = so_mau()
        anh_jpg(GOC_ANH, 'goc.jpg'); nk(d, 'Mở sổ tiến độ: 7 bước, cây thành phần ban đầu (sẽ chỉnh ở bước 1).')
        ghi_tep(d)
    elif a.lenh == 'xem': xem(doc()); return
    elif a.lenh == 'day': day(); return
    elif a.lenh == 'ghi':
        d = doc(); nk(d, ' '.join(a.thu), a.nut or ''); ghi_tep(d)
    elif a.lenh == 'kich':   # chỉ ghi kích thước (mọi nút, cả nút cha), không đổi trạng thái
        d = doc(); n = tim(d, a.thu[0]); n['kich_thuoc'] = ' '.join(a.thu[1:])
        if a.kt: n['kt'] = json.loads(a.kt)   # số đo theo thành phần: {tên: {m, hinh, truc, px, px_m, dung_sai}} — máy chấm 3D đọc chỗ này
        if a.nguon: n['nguon_kich_thuoc'] = a.nguon
        nk(d, f"{n['ten']}: kích thước {n['kich_thuoc']}", n['id']); ghi_tep(d)
    elif a.lenh == 'vi-tri':   # toạ độ + góc xoay + điểm gắn theo thành phần (mọi nút), không đổi trạng thái
        d = doc(); n = tim(d, a.thu[0]); n['vi_tri'] = json.loads(a.vt)   # {hop, khoi:[{ten, tam, kt, xoay_do, truc, gan}]} — hệ xe, mét
        if a.nguon: n['nguon_vi_tri'] = a.nguon
        nk(d, f"{n['ten']}: vị trí {len(n['vi_tri'].get('khoi', []))} khối", n['id']); ghi_tep(d)
    elif a.lenh in ('dang', 'dat'):
        d = doc(); n = tim(d, a.thu[0])
        if n.get('con'): sys.exit('✗ chỉ ghi nút lá — nút cha tự tính')
        tt = 'dang' if a.lenh == 'dang' else a.thu[1]
        if tt not in TT: sys.exit(f'✗ trạng thái phải là một trong {TT}')
        n['trang_thai'] = tt
        if tt == 'dang':
            n.setdefault('bat_dau', bay_gio()); d['dang_lam'] = n['id']
        elif d.get('dang_lam') == n['id']: d['dang_lam'] = ''   # nút đang làm đã khép → ngăn kéo thôi báo "Đang làm" cũ
        if tt == 'xong': n['xong_luc'] = bay_gio(); n['tien'] = 1
        for k, v in (('ket_qua', a.ket_qua), ('mo_ta', a.mo_ta), ('nguon', a.nguon), ('kich_thuoc', a.kich_thuoc),
                     ('khop_voi', a.khop_voi), ('cong', a.cong), ('tien', a.tien), ('so_luong', a.so_luong)):
            if v is not None: n[k] = v
        for s in a.anh:
            ten, _, src = s.partition('=')
            url = anh_jpg(src, f"{n['id']}-{len(n.get('anh', []))}.jpg")
            n['anh'] = [x for x in n.get('anh', []) if x['ten'] != ten] + [{'ten': ten, 'url': url}]
        for s in a.diem:
            k, _, v = s.partition('=')
            n.setdefault('diem', {})[k] = float(v) if v.replace('.', '', 1).isdigit() else v
        chu = ' '.join(a.thu[1 if a.lenh == 'dang' else 2:]) or a.ket_qua
        nk(d, f"{n['ten']}: {dict(cho='chờ', dang='bắt đầu', xong='xong', loi='lỗi', chan='kẹt')[tt]}" + (f' — {chu}' if chu else ''), n['id'])
        ghi_tep(d)
    else: sys.exit(f'✗ lệnh lạ: {a.lenh}')
    if not a.khong_day: day()


if __name__ == '__main__':
    main()
