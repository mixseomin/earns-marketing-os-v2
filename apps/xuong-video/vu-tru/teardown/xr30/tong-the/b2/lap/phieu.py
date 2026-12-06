# Phiếu đặt chi tiết cho con THIẾT KẾ (06/12/2026): không chỉ 2–3 ảnh 2D — đủ cấu tạo để dựng.
# Mỗi phiếu = (1) hộp đích + điểm gắn từ khung.json (máy đo bản vẽ); (2) cấu tạo từng chi tiết con lấy từ sổ v1 bo-phan/chi-tiet.json
# (tên, số lượng, kích thước mm, mặt lắp ghép, mô tả hình, khối hình học) đã co sang cỡ bản vẽ; (3) việc thiết kế phải tự quyết;
# (4) toàn bộ ảnh tham chiếu (cắt bản vẽ top/rear, phối cảnh gốc, hình nổ v1, bản 2D, điểm nối, bản vẽ từng chi tiết con); (5) cổng nghiệm thu.
# Luật co: số theo hướng KÍNH (đường kính / vòng / bán kính) × k_kinh; số theo hướng TRỤC (rộng) × k_truc; bu-lông, khối gai, decal giữ cỡ thật
# (đổi SỐ LƯỢNG chứ không phình chi tiết). Hai đầu một mặt lắp ghép co cùng hệ số → số khớp vẫn trùng nhau.
# Dùng: python3 phieu.py <xr30 gốc> <khung.json> <bộ vào bong> <ra thư mục> <tên phiếu>  (hiện có: cum-banh)
import json, math, re, sys, os
from PIL import Image, ImageDraw
X, KH, B, RA, TEN = sys.argv[1:6]
ct = json.load(open(f'{X}/bo-phan/chi-tiet.json')); kh = json.load(open(KH))
gan = {g['ten']: g for g in kh['diem_gan']}
GIU = ('bu-lông', 'ren', 'đầu lục giác', 'cảm biến', 'decal', 'rộng qua cạnh', 'cao khối', 'số', 'lỗ bu-lông', 'lỗ bắt', 'tiết diện', 'dài × rộng')

def co_so(k, v, kk, kt):
    if not isinstance(v, (int, float)) or any(g in k for g in GIU): return v, 'giữ'
    if any(g in k for g in ('đường kính', 'bán kính', 'vòng', 'lỗ tâm', 'lỗ giữa', 'đáy cong')): return round(v * kk), f'×{kk:.2f} kính'
    if 'rộng' in k: return round(v * kt), f'×{kt:.2f} trục'
    return v, 'giữ'

if TEN == 'cum-banh':
    b = [g for g in gan.values() if g['loai'] == 'cum-banh']
    D = 1000 * sum(g['dich']['duong_kinh'] for g in b) / len(b); W = 1000 * sum(g['dich']['rong'] for g in b) / len(b)
    kk, kt = D / 1400, W / 520
    con = []
    for bp in ('lop', 'mam'):
        for c in ct[bp]:
            kt_moi, cach = {}, {}
            for k, v in c['kich_thuoc'].items(): kt_moi[k], cach[k] = co_so(k, v, kk, kt)
            r = {'bo_phan': bp, 'ten': c['ten'], 'en': c.get('en'), 'so_luong_v1': c.get('so_luong'), 'kich_thuoc_v1_mm': c['kich_thuoc'],
                 'kich_thuoc_dich_mm': kt_moi, 'cach_co': cach, 'khop': c['khop'], 'hinh': c.get('hinh'), 'khoi_v1': c.get('khoi'),
                 'ban_ve_rieng': sorted(f'bo-phan/5-chi-tiet-ve/{f}' for f in os.listdir(f'{X}/bo-phan/5-chi-tiet-ve')
                                        if f.startswith(bp + '.')) [:0]}
            if c['ten'].startswith('Khối gai'):
                hang = max(4, round(4 * kt)); vong = round(24 * kk)
                r['so_luong_dich'] = hang * vong; r['ghi'] = f'giữ cỡ khối, tăng hàng 4 → {hang}, mỗi hàng 24 → {vong} (đối chiếu số hàng gai trên ảnh cắt top)'
            con.append(r)
    phieu = {'phieu': 'cum-banh', 'dung_cho': [g['ten'] for g in b], 'so_ban': len(b),
             'dich': {'duong_kinh_mm': round(D), 'rong_mm': round(W), 'he_so': {'kinh': round(kk, 3), 'truc': round(kt, 3)}},
             'goc_toa_do': 'tâm trục bánh; trục X = trục quay; mặt ngoài mâm hướng +X (phía ngoài xe) — giống sổ v1',
             'diem_gan': {g['ten']: {'tam_m': g['tam'], 'mat_ngoai': '+y' if g['ten'].endswith('p') else '-y'} for g in b},
             'chi_tiet_con': con,
             'viec_thiet_ke_tu_quyet': [
                 'Hoa lốp theo ẢNH bản vẽ (khối gai to, xếp so le), không chép nguyên v1 — số hàng / số khối mỗi vòng đếm trên ảnh cắt top + phối cảnh',
                 'Vai lốp: bản vẽ lốp phình tròn (balloon) — bố thân rộng gấp ' + f'{kt:.1f}' + ' lần v1, mặt cắt phải tròn vai, không phải ống thẳng',
                 'Mâm: bản vẽ thấy mâm lõm sâu trong lốp ở hình rear — giữ cấu tạo v1, chỉnh độ lõm cho khớp ảnh'],
             'anh_tham_chieu': {
                 'ban_ve_cat': 'phieu/cum-banh.jpg (ô 1–2: cắt bánh trên top + rear)',
                 'phoi_canh_goc': 'goc/xr30-goc.jpeg',
                 'hinh_no_v1': ['bo-phan/2b-thanh-phan/lop.png', 'bo-phan/2b-thanh-phan/mam.png'],
                 'ban_2d_v1': ['bo-phan/3-ban-2d/lop.png', 'bo-phan/3-ban-2d/mam.png'],
                 'diem_noi_v1': ['bo-phan/4-diem-noi/lop.png', 'bo-phan/4-diem-noi/mam.png'],
                 'ban_ve_tung_chi_tiet_v1': sorted(f'bo-phan/5-chi-tiet-ve/{f}' for f in os.listdir(f'{X}/bo-phan/5-chi-tiet-ve') if re.match(r'(lop|mam)\.', f)),
                 'khoi_3d_v1': 'bo-phan/6-khoi-3d/xe.glb (khối lop.*@T, mam.*@T)'},
             'cong': {'duong_kinh_mm': [round(D * .98), round(D * 1.02)], 'rong_mm': [round(W * .98), round(W * 1.02)],
                      'bong_trung_mat_na_toi_thieu_pct': 95, 'mat_na': ['vong/module/mat-na/banh-1t-top.png', 'vong/module/mat-na/banh-1t-rear.png'],
                      'khop_noi': 'tanh lốp = vành mâm, khung lưới / ruột khí nằm trong bố thân — kiểm bằng giao khối = 0'},
             'nop': 'lap/kho/cum-banh.glb + lap/kho/cum-banh.json (kích thước đo lại từ khối đã dựng)'}
    for c in phieu['chi_tiet_con']: c.pop('ban_ve_rieng')
    json.dump(phieu, open(f'{RA}/phieu/cum-banh.json', 'w'), ensure_ascii=False, indent=1)
    # ảnh tham chiếu ghép
    th = kh_th = json.load(open(f'{B}/thuoc-top-rear.json')); g = gan['banh-1t']
    x0, y0, x1, y1 = th['top_px']; pm = th['top_px_m']; cx = x0 + (x1 - x0) / 2
    t = Image.open(f'{B}/top.png').convert('RGB')
    c0 = cx + (g['tam'][1] - .9) * pm; r0 = y0 + (g['tam'][0] - 1.1) * pm
    o1 = t.crop((int(c0), int(r0), int(c0 + 1.8 * pm), int(r0 + 2.2 * pm)))
    x0, y0, x1, y1 = th['rear_px']; o2 = Image.open(f'{B}/rear.png').convert('RGB').crop((x0, int(y1 - 1.8 * th['rear_px_m']), int(x0 + 2.2 * th['rear_px_m']), y1))
    o3 = Image.open(f'{X}/goc/xr30-goc.jpeg').convert('RGB')
    o4 = Image.open(f'{X}/bo-phan/2b-thanh-phan/lop.png').convert('RGB'); o5 = Image.open(f'{X}/bo-phan/2b-thanh-phan/mam.png').convert('RGB')
    o6 = Image.open(f'{X}/bo-phan/4-diem-noi/lop.png').convert('RGB')
    H = 360; anh = [(o1, '1 ban ve TOP banh-1t'), (o2, '2 ban ve REAR banh trai'), (o3, '3 phoi canh goc'), (o4, '4 hinh no v1 lop'), (o5, '5 hinh no v1 mam'), (o6, '6 diem noi v1 lop')]
    anh = [(a.resize((max(1, int(a.width * H / a.height)), H)), n) for a, n in anh]
    W2 = max(sum(a.width for a, _ in anh[:3]), sum(a.width for a, _ in anh[3:])) + 40
    o = Image.new('RGB', (W2, 2 * H + 60), 'white'); d = ImageDraw.Draw(o)
    for hang, ds in enumerate((anh[:3], anh[3:])):
        x = 0
        for a, n in ds: o.paste(a, (x, hang * (H + 30) + 20)); d.text((x + 4, hang * (H + 30) + 4), n, fill=(200, 0, 0)); x += a.width + 20
    o.save(f'{RA}/phieu/cum-banh.jpg', quality=85)
    print(json.dumps(phieu['dich'], ensure_ascii=False), len(con), 'chi tiết con')
    for c in con: print(' -', c['bo_phan'], c['ten'], c['kich_thuoc_dich_mm'], c.get('so_luong_dich', c['so_luong_v1']))
