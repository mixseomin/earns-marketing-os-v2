#!/usr/bin/env python3
# CHẤM LẠI bản đã chọn (hinh-donk/tot/<id>/) bằng GIÁM KHẢO KHÁC (mặc định sol = GPT, khác họ với sonnet đã chấm) — chỉ ĐỌC tot/,
# ghi kết quả ra hinh-donk/cham-lai-<gk>.md + .json, KHÔNG đổi bản chọn / so-model.md. Mục đích (anh 07/12/2026: "còn nhiều cái như vậy.
# Chấm lại = 1 con donk khác xem"): lộ chi tiết sonnet cho ĐẠT mà nhìn không giống bản vẽ (vd ca-bin).
# Luật chấm giữ ĐÚNG luật trần của donk-hinh.py (_cham_id) để chỉ khác giám khảo; thêm một câu bắt so ĐƯỜNG BAO tổng thể trước chi tiết.
# Chạy (iMac): python3 cham-lai.py [--gk sol|luna|opus] [--song 6] [id1,id2,…]   (không id = mọi chi tiết gốc có trong tot/)
#   --ghi: ghi điểm giám khảo mới vào tot/<id>/diem.txt + model.txt (bản cũ giữ ở diem-<gk cũ>.txt / model-<gk cũ>.txt) để donk-hinh
#          so lượt sau với điểm THẬT, không với điểm sonnet thổi phồng. --tu-json: không gọi AI, lấy kết quả từ cham-lai-<gk>.json đã có.
import os, sys, json, re, glob, base64, subprocess, tempfile, urllib.request, datetime
from concurrent.futures import ThreadPoolExecutor
D = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(D, 'hinh-donk'); TOT = os.path.join(OUT, 'tot')
a = sys.argv[1:]; GK = a[a.index('--gk') + 1] if '--gk' in a else 'sol'; SONG = int(a[a.index('--song') + 1]) if '--song' in a else 6
BI_DANH = {'luna': 'gpt-6-luna', 'sol': 'gpt-5.4'}
SO_TIEN = os.path.join(OUT, 'so-tien.tsv'); TRAN = 50000
KEY = dict(l.strip().split('=', 1) for l in open(os.path.expanduser('~/.secrets/cong-ai.env')) if '=' in l)['CONG_AI_KEY'].strip().strip('"')
ids_arg = [x for i, x in enumerate(a) if not x.startswith('--') and (i == 0 or a[i - 1] not in ('--gk', '--song'))]
GHI = '--ghi' in a; TU_JSON = '--tu-json' in a
IDS = ids_arg[0].split(',') if ids_arg else sorted((d for d in os.listdir(TOT) if re.fullmatch(r'[a-z-]+\.\d+', d)), key=lambda s: (s.rsplit('.', 1)[0], int(s.rsplit('.', 1)[1])))


def da_tieu():
    t = 0.0
    for l in open(SO_TIEN):
        try: t += float(l.split('\t')[4])
        except Exception: pass
    return t


def ghi_tien(viec, usd):
    open(SO_TIEN, 'a').write(f"{datetime.datetime.now():%H:%M:%S %d/%m}\t{viec}\t{GK}\t{usd:.6f}\t{usd * 26000:.2f}\n")


def b64(f):
    t = tempfile.mktemp(suffix='.jpg'); subprocess.run(['sips', '-Z', '1000', '-s', 'format', 'jpeg', f, '--out', t], capture_output=True)
    d = base64.b64encode(open(t, 'rb').read()).decode(); os.unlink(t); return d


def ban_chon(i):
    """bản đang chọn trong tot/<id>/: (model, điểm cũ, png, kq)"""
    thu = os.path.join(TOT, i); mt = open(os.path.join(thu, 'model.txt')).read() if os.path.exists(os.path.join(thu, 'model.txt')) else ''
    m = mt.split(' ·')[0].strip(); d = re.search(r'điểm ảnh (\d+(?:\.\d+)?)', mt)
    hau = f"{'-' + m if m and m != 'sonnet' else ''}-anh"
    png = os.path.join(thu, f'{i}{hau}.png'); kq = os.path.join(thu, f'{i}{hau}.kq.json')
    return m, float(d[1]) if d else None, png if os.path.exists(png) else None, json.load(open(kq)) if os.path.exists(kq) else {}


def mau(i):
    return next((p for th in ('5-chi-tiet-ve', '5-chi-tiet-cat') for p in [os.path.join(D, '..', th, f'{i}.png')] if os.path.exists(p)), None)


def dat(diem, kq):
    return diem is not None and diem >= 7 and kq.get('lech_tam', 1) <= 0.05 and 0.8 <= kq.get('ti_co', 0) <= 1.25


def cham(i):
    m, cu, png, kq = ban_chon(i); mp = mau(i)
    r = dict(id=i, model=m, diem_cu=cu, dat_cu=dat(cu, kq), png=png)
    if not png or not mp: return dict(r, loi='thiếu ảnh bản chọn hoặc ảnh mẫu')
    if da_tieu() >= TRAN: return dict(r, loi=f'chạm trần {TRAN:,}₫')
    noi = os.path.join(OUT, f'{i}.noi.txt')
    nd = (f"Ảnh 1 = bản vẽ mẫu chi tiết '{i}' (CHUẨN). Ảnh 2 = bản dựng 3D (trái nhìn thẳng mặt mỏng, phải chéo 3/4; chi tiết mảnh dài có thêm ô cận; "
          "nhiều mảnh rời được xếp sát nhau chỉ để chụp; bản dựng đặt theo hướng lắp trên xe nên có thể XOAY 90°/180° hoặc LẬT GƯƠNG — không trừ vì hướng). "
          "BƯỚC 1: so ĐƯỜNG BAO TỔNG THỂ (hình chiếu ngoài cùng, tỉ lệ dài/rộng/cao, phần nhô, mặt vát/gấp mép). Đường bao khác bản vẽ → TỐI ĐA 3, dù chi tiết nhỏ đủ. "
          "BƯỚC 2: liệt kê chi tiết nổi của ảnh 1 (lỗ/lưới lỗ, chữ nổi, đèn/ô, khung ống, gân, tai, móc, viền, độ khối 3D) rồi soát bản dựng có đủ từng mục. "
          "LUẬT TRẦN: tấm phẳng / hộp trơn / thanh trơn thay vật có cấu trúc → TỐI ĐA 2. Thiếu chi tiết CHÍNH → TỐI ĐA 3. Vật 3D dựng thành 2D → TỐI ĐA 2. "
          "Hình chiếu sai hình học (bình hành/thang thành chữ nhật, vòm thành phẳng, tam giác thành vuông) → TỐI ĐA 3. Thiếu tấm/khối phụ có trên ảnh → trừ ít nhất 2. "
          "7+ chỉ khi đủ mọi chi tiết chính, đúng đường bao và tỉ lệ. "
          + ("Danh sách chi tiết nổi đã đọc trước (tham khảo): " + open(noi).read()[:1500] + ". " if os.path.exists(noi) else '')
          + "Trả DUY NHẤT ```json``` {\"diem\": n, \"duong_bao\": \"khớp|lệch\", \"ly_do\": \"≤30 từ, nêu chỗ khác bản vẽ\"}.")
    body = {'messages': [{'role': 'user', 'content': [{'type': 'image', 'source': {'type': 'base64', 'media_type': 'image/jpeg', 'data': b64(f)}} for f in (mp, png)] + [{'type': 'text', 'text': nd}]}]}
    for lan in range(3):
        try:
            x = json.load(urllib.request.urlopen(urllib.request.Request('https://spy.on.tc/api/ai', method='POST',
                headers={'authorization': f'Bearer {KEY}', 'content-type': 'application/json', 'user-agent': 'Mozilla/5.0 cham-lai'},
                data=json.dumps({'viec': 'xr30:cham-lai', 'model': BI_DANH.get(GK, GK), 'max_tokens': 3000, **body, 'bo_chinh_hang': True}).encode()), timeout=400))
            usd = float(x.get('chi_usd') or 0); ghi_tien(i + ':cham-lai', usd)
            d = json.loads((re.search(r'```json\s*(.*?)```', x['kq'], re.S) or re.search(r'(\{.*\})', x['kq'], re.S)).group(1))
            moi = float(d.get('diem')); return dict(r, diem_moi=moi, dat_moi=dat(moi, kq), duong_bao=d.get('duong_bao', ''), ly_do=d.get('ly_do', ''), vnd=usd * 26000)
        except Exception as e: err = str(e)[:150]
    return dict(r, loi=err)


def ghi_tot(k):
    """điểm giám khảo mới → tot/<id>/diem.txt (tong_diem cùng công thức donk-hinh) + model.txt; giữ bản cũ một lần."""
    import math, shutil
    if k.get('loi') or k.get('diem_moi') is None: return False
    thu = os.path.join(TOT, k['id']); m, _, _, kq = ban_chon(k['id'])
    if m != k.get('model') or (k.get('png') and os.path.getmtime(k['png']) > os.path.getmtime(JF) + 1): return False   # bản chọn đã đổi sau lượt chấm → phải chấm lại
    for t in ('diem', 'model'):
        f = os.path.join(thu, f'{t}.txt'); bk = os.path.join(thu, f'{t}-sonnet.txt')
        if os.path.exists(f) and not os.path.exists(bk): shutil.copy2(f, bk)
    td = round(k['diem_moi'] - 20 * kq.get('lech_tam', 1) - 5 * abs(math.log(max(1e-3, kq.get('ti_co', 1)))), 2)
    open(os.path.join(thu, 'diem.txt'), 'w').write(str(td))
    open(os.path.join(thu, 'model.txt'), 'w').write(f"{m} · điểm ảnh {k['diem_moi']:g} · [{GK}] {k.get('ly_do', '')}")
    return True


if __name__ == '__main__':
    JF = os.path.join(OUT, f'cham-lai-{GK}.json')
    if TU_JSON:
        cu = {k['id']: k for k in json.load(open(JF))}; kqs = [cu[i] for i in IDS if i in cu]
    else:
        with ThreadPoolExecutor(SONG) as ex: kqs = list(ex.map(cham, IDS))
        if ids_arg and os.path.exists(JF):   # chấm lại một phần: gộp vào kết quả cũ, không xoá các id khác
            cu = {k['id']: k for k in json.load(open(JF))}; cu.update({k['id']: k for k in kqs}); kqs_all = list(cu.values())
        else: kqs_all = kqs
        json.dump(kqs_all, open(JF, 'w'), ensure_ascii=False, indent=1)
    if GHI:
        ok = [k['id'] for k in kqs if ghi_tot(k)]
        print('ghi tot/:', len(ok), '/', len(kqs), '· chưa ghi (lỗi / bản chọn đã đổi → chấm lại):', ','.join(k['id'] for k in kqs if k['id'] not in ok))
    rot = [k for k in kqs if k.get('dat_cu') and k.get('dat_moi') is False]
    L = [f"# Chấm lại bản đã chọn bằng giám khảo {GK} ({datetime.datetime.now():%H:%M %d/%m/%Y} giờ VN)\n",
         f"Cũ = sonnet (lúc chọn). Đạt = điểm ≥ 7 + lệch tâm ≤ 5% + tỉ cỡ 0,8–1,25. {len(kqs)} chi tiết · đạt cũ {sum(1 for k in kqs if k.get('dat_cu'))} · đạt mới {sum(1 for k in kqs if k.get('dat_moi'))} · RỚT (cũ đạt, mới chưa) {len(rot)} · tiền {sum(k.get('vnd', 0) for k in kqs):,.0f}₫\n",
         '| chi tiết | model | điểm cũ | điểm mới | đường bao | cũ → mới | lý do (giám khảo mới) | ảnh |', '|---|---|---|---|---|---|---|---|']
    for k in kqs:
        tt = 'LỖI ' + k['loi'] if k.get('loi') else f"{'ĐẠT' if k['dat_cu'] else 'chưa'} → {'ĐẠT' if k['dat_moi'] else 'chưa'}{' ⚠ RỚT' if k in rot else ''}"
        L.append(f"| {k['id']} | {k['model']} | {k.get('diem_cu', '–')} | {k.get('diem_moi', '–')} | {k.get('duong_bao', '')} | {tt} | {k.get('ly_do', '')} | {k.get('png') or ''} |")
    open(os.path.join(OUT, f'cham-lai-{GK}.md'), 'w').write('\n'.join(L) + '\n')
    print(L[1]); print('\n'.join(f"RỚT {k['id']} {k['diem_cu']}→{k['diem_moi']} {k['ly_do']}" for k in rot))
