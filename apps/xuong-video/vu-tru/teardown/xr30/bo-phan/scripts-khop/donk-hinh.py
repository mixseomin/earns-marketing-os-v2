#!/usr/bin/env python3
# THỬ: viết hinh/<id>.py bằng AI rẻ qua cổng spy /api/ai (donk/fal), máy build123d cục bộ dựng + so hộp bao với bản gốc.
# Chạy (iMac): ~/.venvs/build123d/bin/python donk-hinh.py <id> [--model sonnet|opus] [--anh] [--soat N]  (--soat: chụp khối dựng ra, gửi kèm ảnh mẫu cho model tự soát + sửa N vòng; --anh: gửi kèm 5-chi-tiet-ve/<id>.png)
# TỰ TÁCH (mặc định bật, --khong-tach để tắt): trước khi viết, model xem ảnh + đặc tả → chi tiết có ≥4 cụm hình riêng thì chia thành <id>.a/.b/… (mỗi phần: mô tả, hộp con trong hộp tổng, vùng cắt ảnh), mỗi phần dựng riêng bằng đúng vòng dựng/soát dưới đây (phần con lại tự tách được, sâu tối đa 2 tầng), rồi tệp <id>.py ghép các phần thành Compound — mỗi phần giữ là một khối riêng (để lắp ghép / rig sau).
# Vào AI: chú thích đầu tệp gốc (đặc tả) + mục chi-tiet.json + mã _chung.py/_ong_phong.py. Ra: hinh-donk/<id>.py. Lỗi dựng → gửi lại lỗi, tối đa 3 vòng.
import json, os, sys, re, math, importlib.util, traceback, urllib.request, urllib.error
D = os.path.dirname(os.path.abspath(__file__)); H = os.path.join(D, 'hinh'); sys.path.insert(0, H); sys.path.insert(0, D)
a = sys.argv[1:]; ID = a[0]; MODEL = a[a.index('--model') + 1] if '--model' in a else 'sonnet'
# Tên ngắn → tên cổng /api/ai (thử 07/12/2026: cổng nhận opus, sonnet, haiku, gpt-6-luna, gpt-5.4 → donkg:gpt-6.2-sol; KHÔNG nhận gemini/gpt-5/codex)
BI_DANH = {'luna': 'gpt-6-luna', 'sol': 'gpt-5.4'}
MODEL_CONG = BI_DANH.get(MODEL, MODEL)
SO_TIEN = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'hinh-donk', 'so-tien.tsv')
def ghi_tien(viec, mo_hinh, usd):   # sổ tiền chỉ ghi thêm: MỖI lượt gọi AI ghi ngay khi trả về (trần cả phiên đọc sổ này)
    import datetime; open(SO_TIEN, 'a').write(f"{datetime.datetime.now():%H:%M:%S %d/%m}\t{viec}\t{mo_hinh}\t{usd:.6f}\t{usd * 26000:.2f}\n")
TRAN = 50000   # trần tự chi cộng dồn so-tien.tsv (anh duyệt 07/12/2026)
def da_tieu():   # dòng hỏng trong sổ bỏ qua, không bao giờ làm chết lượt
    t = 0.0
    if os.path.exists(SO_TIEN):
        for l in open(SO_TIEN):
            try: t += float(l.split('\t')[4])
            except Exception: pass
    return t
# CHẠY SONG SONG: donk-hinh.py <id1,id2,…> --models opus,sonnet,luna [--song N] [các cờ khác]
#   → mỗi cặp (chi tiết × model) một tiến trình con (tối đa N=4 cùng lúc), rồi chấm (hop-cu so bản gốc, số phần, tiền, + giám khảo ảnh nếu --cham <model>) và ghi hinh-donk/so-model.md
if '--models' in a or ',' in ID:
    import subprocess, time
    D0 = os.path.dirname(os.path.abspath(__file__))
    ids = ID.split(','); mods = (a[a.index('--models') + 1] if '--models' in a else MODEL).split(',')
    song = int(a[a.index('--song') + 1]) if '--song' in a else 4
    bo = {'--models', '--song', '--cham', '--model', '--han-con', '--lap', '--models-lap'}; a_ = [x for x in a if x != '--chi-cham']; con = [x for i, x in enumerate(a_[1:], 1) if x not in bo and a_[i - 1] not in bo]
    da_cham = set(); viec = [] if '--chi-cham' in a else [(i, m) for i in ids for m in mods]; chay = {}; xong = []; bd = {}; nhip = time.time()
    HAN_CON = 60 * (int(a[a.index('--han-con') + 1]) if '--han-con' in a else 25)   # tiến trình con kẹt (cổng 524 liên tục) quá hạn → giết, chấm phần đã có
    os.makedirs(os.path.join(D0, 'hinh-donk', 'log'), exist_ok=True)
    GK = a[a.index('--cham') + 1] if '--cham' in a else None
    if GK == 'sonnet': GK = 'sol'   # sonnet chấm dễ: 07/12/2026 chấm lại 129 bản chọn bằng sol, đạt 29 → 14, 73 bản đường bao lệch (cham-lai-sol.md) → giám khảo luôn là sol
    OUT0 = os.path.join(D0, 'hinh-donk'); dong = []; cum = []; rot = []; tien_cham = 0.0; tong_luot = 0.0
    def _so_ban(i):   # chi tiết nhiều cái (so_luong > 1, vd 96 khối gai xếp vòng): ảnh mẫu vẽ MỘT cái, bản dựng có thể là cả bộ theo sổ → chấm hình từng cái, không trừ vì số bản sao
        try:
            c_, n_ = i.rsplit('.', 1); n = int(json.load(open(os.path.join(D0, '..', 'chi-tiet.json')))[c_][int(n_) - 1].get('so_luong') or 1)
        except Exception: n = 1
        return (f"CHI TIẾT NÀY CÓ {n} CÁI GIỐNG NHAU: ảnh 1 vẽ MỘT cái; bản dựng có thể là một cái hoặc cả {n} cái xếp theo sổ (vòng/hàng). Chấm hình dáng TỪNG cái so với ảnh 1; KHÔNG trừ điểm vì nhiều bản sao hay vì chỉ có một cái. ") if n > 1 else ''
    def _3d():   # 3d.on.tc xem trực tiếp: đẩy trạng thái tách rời (xr30.py tự gom lần gọi dồn, lỗi không ảnh hưởng lượt dựng)
        f = '/Users/htuan/Me/GitHub/3d/scripts/xr30.py'
        if os.path.exists(f):
            try: subprocess.Popen([sys.executable, f], start_new_session=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
            except Exception: pass
    def cham_id(i):   # bọc: một chi tiết lỗi chỉ ghi LỖI cho nó, không làm chết cả cụm
        try: _cham_id(i); _3d()
        except Exception as e:
            import traceback; traceback.print_exc(); rot.append(i); print(f'chấm {i} LỖI: {e} — bỏ qua, chấm tiếp', flush=True)
            open(os.path.join(OUT0, 'so-model.md'), 'a').write(f'| {i} | – | LỖI CHẤM: {e} | – | – | – | – | – | – | – | – | |\n')
    def _cham_id(i):   # chấm + ghi bảng MỘT chi tiết ngay khi mọi model của nó xong
        global tien_cham, tong_luot
        kqs = []
        for m in mods:
            f = os.path.join(OUT0, f"{i}{'-' + m if m != 'sonnet' else ''}{'-anh' if '--anh' in a else ''}.kq.json")
            k = json.load(open(f)) if os.path.exists(f) else {'loi': 'không có kq (xem log)'}
            k['model'] = m; kqs.append(k); tong_luot += k.get('tong_usd', 0)
        tot = [k for k in kqs if k.get('png') and os.path.exists(k['png'])]
        mau = next((os.path.join(D0, '..', th, f'{i}.png') for th in ('5-chi-tiet-ve', '5-chi-tiet-cat') if os.path.exists(os.path.join(D0, '..', th, f'{i}.png'))), None)
        if GK and mau and tot:   # giám khảo ảnh: MỘT lượt, ảnh mẫu + mọi bản dựng, chấm 0..10 khớp hình học
            import base64, tempfile
            def _b(f):
                t = tempfile.mktemp(suffix='.jpg'); subprocess.run(['sips', '-Z', '1000', '-s', 'format', 'jpeg', f, '--out', t], capture_output=True); d = base64.b64encode(open(t, 'rb').read()).decode(); os.unlink(t); return d
            KEY0 = dict(l.strip().split('=', 1) for l in open(os.path.expanduser('~/.secrets/cong-ai.env')) if '=' in l)['CONG_AI_KEY'].strip().strip('"')
            nd = (f"Ảnh 1 = bản vẽ mẫu chi tiết '{i}' (CHUẨN). Ảnh 2..{len(tot)+1} = các bản dựng 3D (mỗi ảnh: trái nhìn thẳng mặt mỏng, phải chéo 3/4, chưa màu; chi tiết mảnh dài có thêm ô thứ ba chụp cận đoạn nhiều chi tiết nhất; chi tiết nhiều mảnh rời được xếp sát nhau chỉ để chụp; bản dựng đặt theo hướng lắp trên xe nên có thể bị XOAY 90°/180° hoặc LẬT GƯƠNG so với bản vẽ — chỉ so hình dạng, KHÔNG trừ điểm vì hướng đặt) theo thứ tự: "
                  + ', '.join(f'ảnh {n+2}={k["model"]}' for n, k in enumerate(tot)) + ".\nCHẤM NGHIÊM 0..10: trước hết liệt kê các chi tiết nổi của ảnh 1 (lỗ/lưới lỗ, chữ nổi, đèn/ô, khung ống, gân, tai, móc, viền, độ khối 3D/chiều sâu), rồi soát từng bản có đủ từng mục không. "
                  "LUẬT TRẦN: một tấm phẳng / hộp trơn / thanh trơn thay cho vật có cấu trúc → TỐI ĐA 2. Thiếu bất kỳ chi tiết CHÍNH nào (vd lưới lỗ, chữ, ô đèn, khung ống, khối đầu) → TỐI ĐA 3. Vật 3D bị dựng thành 2D phẳng → TỐI ĐA 2. HÌNH CHIẾU SAI HÌNH HỌC (bình hành/thang dựng thành chữ nhật, vòm/cong dựng thành phẳng, mũ tròn vồng dựng thành trụ phẳng, tam giác thành vuông) → TỐI ĐA 3. "
                  "Thiếu một tấm/khối phụ có trên ảnh (vd tấm kính tam giác bên dưới) → trừ ít nhất 2. "
                  "7+ chỉ khi đủ mọi chi tiết chính, đúng đường bao và tỉ lệ. " + _so_ban(i) + "Danh sách chi tiết nổi đã đọc trước (tham khảo): " + (open(os.path.join(OUT0, f'{i}.noi.txt')).read()[:1500] if os.path.exists(os.path.join(OUT0, f'{i}.noi.txt')) else 'không có') + ". "
                  "Trả DUY NHẤT ```json``` {\"<model>\": {\"diem\": n, \"ly_do\": \"≤25 từ, nêu chi tiết thiếu\"}}.")
            body = {'messages': [{'role': 'user', 'content': [{'type': 'image', 'source': {'type': 'base64', 'media_type': 'image/jpeg', 'data': _b(f)}} for f in [mau] + [k['png'] for k in tot]] + [{'type': 'text', 'text': nd}]}]}
            try:
                r = json.load(urllib.request.urlopen(urllib.request.Request('https://spy.on.tc/api/ai', method='POST', headers={'authorization': f'Bearer {KEY0}', 'content-type': 'application/json', 'user-agent': 'Mozilla/5.0 donk-hinh'},
                    data=json.dumps({'viec': 'xr30:donk-cham', 'model': BI_DANH.get(GK, GK), 'max_tokens': 3000, **body, 'bo_chinh_hang': True}).encode()), timeout=400))
                tien_cham += float(r.get('chi_usd') or 0); ghi_tien(i + ':cham', GK, float(r.get('chi_usd') or 0))
                d = json.loads((re.search(r'```json\s*(.*?)```', r['kq'], re.S) or re.search(r'(\{.*\})', r['kq'], re.S)).group(1))
                for k in tot: k['diem'] = (d.get(k['model']) or {}).get('diem'); k['ly_do'] = (d.get(k['model']) or {}).get('ly_do', '')
            except Exception as e: print('giám khảo lỗi', e)
        for k in kqs:   # điểm tổng: ảnh (0..10) trừ lệch tâm/cỡ; không dựng được = 0
            hinh = k.get('diem') if k.get('diem') is not None else 5
            k['tong_diem'] = 0 if k.get('loi') else round(hinh - 20 * k.get('lech_tam', 1) - 5 * abs(math.log(max(1e-3, k.get('ti_co', 1)))), 2)
        tot_nhat = max(kqs, key=lambda k: k['tong_diem'])
        dat = not tot_nhat.get('loi') and (tot_nhat.get('diem') or 0) >= 7 and tot_nhat.get('lech_tam', 1) <= 0.05 and 0.8 <= tot_nhat.get('ti_co', 0) <= 1.25
        if not dat: rot.append(i)
        _tf = os.path.join(OUT0, f'{i}.thieu.txt'); _anh = [l for l in open(_tf) if 'GHI CHÚ ANH' in l] if os.path.exists(_tf) else []   # ghi chú của anh giữ qua mọi lượt
        open(_tf, 'w').write(''.join(_anh) + '\n'.join(f"- bản {k['model']} ({k.get('diem', '–')}/10): {k.get('ly_do', k.get('loi', ''))}" for k in kqs))   # lượt dựng sau đọc để sửa đúng chỗ thiếu
        # giữ BẢN TỐT NHẤT từng có ở hinh-donk/tot/<id>/ (lượt chạy lại ghi đè tệp cùng model)
        import glob, shutil
        thu = os.path.join(OUT0, 'tot', i); cu_d = float(open(os.path.join(thu, 'diem.txt')).read()) if os.path.exists(os.path.join(thu, 'diem.txt')) else -99
        if GK and tot_nhat.get('diem') is not None and not tot_nhat.get('loi') and tot_nhat['tong_diem'] > cu_d:
            os.makedirs(thu, exist_ok=True); m = tot_nhat['model']; hau = f"{'-' + m if m != 'sonnet' else ''}{'-anh' if '--anh' in a else ''}"
            for f_ in glob.glob(os.path.join(OUT0, f'{i}*{hau}.*')):
                if m == 'sonnet' and re.search(r'-(luna|opus|sol|haiku)-', os.path.basename(f_)): continue
                shutil.copy2(f_, thu)
            open(os.path.join(thu, 'diem.txt'), 'w').write(str(tot_nhat['tong_diem'])); open(os.path.join(thu, 'model.txt'), 'w').write(f"{m} · điểm ảnh {tot_nhat.get('diem')} · {tot_nhat.get('ly_do', '')}")
        elif cu_d > -99: tot_nhat = dict(tot_nhat, model=open(os.path.join(thu, 'model.txt')).read().split(' ·')[0] + ' (bản cũ)', png=next(iter(glob.glob(os.path.join(thu, f'{i}-*.png')) + glob.glob(os.path.join(thu, f'{i}-anh.png'))), ''))
        cum.append(f"| {i} | {tot_nhat['model']} | {tot_nhat.get('png', '')} | {'ĐẠT' if dat else 'CHƯA'} | điểm {tot_nhat.get('diem', '–')}, lệch {round(100 * tot_nhat.get('lech_tam', 0), 1)}%, tỉ cỡ {tot_nhat.get('ti_co', '–')}; {tot_nhat.get('ly_do', tot_nhat.get('loi', ''))} |")
        import datetime
        f = os.path.join(OUT0, 'so-model.md'); fc = os.path.join(OUT0, 'theo-cum.md')
        if not os.path.exists(f): open(f, 'w').write('# So model × chi tiết (donk-hinh.py --models)\n\nĐiểm ảnh = giám khảo so bản dựng với bản vẽ mẫu (0..10). Tổng điểm = điểm ảnh − 20×lệch tâm − 5×|ln tỉ cỡ|. ★ = bản chọn.\n')
        if not os.path.exists(fc): open(fc, 'w').write('# Kết quả theo cụm (bản tốt nhất mỗi chi tiết)\n\nĐẠT = điểm ảnh ≥ 7/10 + lệch tâm ≤ 5% + tỉ cỡ 0,8–1,25.\n')
        if not dong:   # đầu lượt: tiêu đề bảng; mỗi chi tiết chấm xong ghi dòng ngay
            open(f, 'a').write(f"\n## Lượt {datetime.datetime.now():%H:%M %d/%m/%Y} (giờ VN) · cờ: {' '.join(con)} · giám khảo: {GK or 'không'}\n\n| chi tiết | model | dựng | điểm ảnh | lệch tâm | tỉ cỡ (dựng/gốc) | số khối | tách | tiền | tổng điểm | lý do | ảnh |\n|---|---|---|---|---|---|---|---|---|---|---|---|\n")
            open(fc, 'a').write(f"\n## {ids[0].rsplit('.', 1)[0]} ({datetime.datetime.now():%H:%M %d/%m})\n\n| chi tiết | model thắng | ảnh | đạt/chưa | lý do |\n|---|---|---|---|---|\n")
        open(fc, 'a').write(cum[-1] + '\n')
        for k in kqs:
            open(f, 'a').write(f"| {i} | {k['model']} | {'LỖI: ' + k['loi'] if k.get('loi') else 'dựng được'} | {k.get('diem', '–')} | {round(100 * k.get('lech_tam', 0), 1)}% | {k.get('ti_co', '–')} | {k.get('so_phan', '–')} | {k.get('tach', '–')} | {round(k.get('tong_usd', 0) * 26000):,}₫ | {k['tong_diem']}{' ★' if k is tot_nhat else ''} | {k.get('ly_do', '')} | {k.get('png', '')} |\n")
            dong.append(f"| {i} | {k['model']} | {'LỖI: ' + k['loi'] if k.get('loi') else 'dựng được'} | {k.get('diem', '–')} | {round(100 * k.get('lech_tam', 0), 1)}% | {k.get('ti_co', '–')} | {k.get('so_phan', '–')} | {k.get('tach', '–')} | {round(k.get('tong_usd', 0) * 26000):,}₫ | {k['tong_diem']}{' ★' if k is tot_nhat else ''} | {k.get('ly_do', '')} | {k.get('png', '')} |")
    while viec or chay:
        dt = da_tieu()
        if viec and dt >= TRAN: print(f"DỪNG: sổ tiền {dt:,.0f}₫ ≥ {TRAN:,}₫ — bỏ {len(viec)} lượt chờ", flush=True); viec = []   # trần anh duyệt 50.000₫ (07/12/2026)
        while viec and len(chay) < song:
            i, m = viec.pop(0); lg = os.path.join(D0, 'hinh-donk', 'log', f'{i}-{m}.log')
            chay[(i, m)] = subprocess.Popen([sys.executable, '-u', __file__, i, '--model', m, *con], stdout=open(lg, 'w'), stderr=subprocess.STDOUT, cwd=D0); bd[(i, m)] = time.time()
            print(f'chạy {i} × {m}', flush=True); _3d()
        time.sleep(5)
        if time.time() - nhip > 60: nhip = time.time(); print(f'  … đang chạy {len(chay)}, chờ {len(viec)}, xong {len(xong)}', flush=True)
        for k, p in list(chay.items()):
            if p.poll() is None and time.time() - bd[k] > HAN_CON: p.kill(); p.wait(); print(f'quá hạn {k[0]} × {k[1]} → bỏ', flush=True)
            if p.poll() is not None:
                print(f'xong {k[0]} × {k[1]} (mã {p.returncode})', flush=True); xong.append(k); del chay[k]
                try: _lg = open(os.path.join(D0, 'hinh-donk', 'log', f'{k[0]}-{k[1]}.log')).read()
                except Exception: _lg = ''
                if ('QUÁ TẢI' in _lg or 'Error 429' in _lg) and song > 1:
                    song -= 1; _m = f'{time.strftime("%H:%M %d/%m")} QUÁ TẢI cổng ({k[0]} × {k[1]}) → hạ --song còn {song}'; print(_m, flush=True)
                    open(os.path.join(D0, 'hinh-donk', 'log', 'qua-tai.log'), 'a').write(_m + ' · luồng ' + ID[:60] + '\n')
                if not any(x[0] == k[0] for x in list(chay) + viec): cham_id(k[0]); da_cham.add(k[0])
    # ---- CHẤM: đọc hinh-donk/<id>-<model>[-anh].kq.json do từng tiến trình con ghi
    for i in ids:
        if i not in da_cham: cham_id(i)
    print('\n'.join(dong))
    print(f"TỔNG cả lượt (dựng + chấm) ${tong_luot + tien_cham:.4f} ≈ {(tong_luot + tien_cham) * 26000:,.0f}₫")
    lap = int(a[a.index('--lap') + 1]) if '--lap' in a else 0
    if lap > 0 and rot:   # LẶP: dựng lại chi tiết chưa đạt (đọc <id>.thieu.txt), model lượt lặp theo --models-lap
        ml = a[a.index('--models-lap') + 1] if '--models-lap' in a else ','.join(mods)
        print(f'LẶP còn {lap}: dựng lại {rot} bằng {ml}', flush=True)
        ng = [x for i_, x in enumerate(a_[1:], 1) if x not in ('--lap', '--models') and a_[i_ - 1] not in ('--lap', '--models')]
        os.execv(sys.executable, [sys.executable, '-u', __file__, ','.join(rot), '--models', ml, '--lap', str(lap - 1), *ng])
    sys.exit(0)
goc = open(os.path.join(H, f'{ID}.py')).read()
dau = '\n'.join(l for l in goc.splitlines() if l.startswith('#') or l.startswith('DAC_DIEM') or l.startswith('from') or l.startswith('import'))
ct = json.load(open(os.path.join(D, '..', 'chi-tiet.json')))
_m = re.fullmatch(r'([a-z-]+)\.(\d+)', ID)   # sổ là {cụm: [mục…]} — trước đây dò isinstance(v, dict) nên muc luôn rỗng, model không nhận số đo / so_luong / khớp
muc = ct[_m[1]][int(_m[2]) - 1] if _m and isinstance(ct.get(_m[1]), list) and int(_m[2]) <= len(ct[_m[1]]) else {}
api = open(os.path.join(H, '_chung.py')).read() + '\n# ---- _ong_phong.py\n' + open(os.path.join(H, '_ong_phong.py')).read()
KEY = dict(l.strip().split('=', 1) for l in open(os.path.expanduser('~/.secrets/cong-ai.env')) if '=' in l)['CONG_AI_KEY'].strip().strip('"')
tong = 0.0
ANH = None
DOI_DE = '--doi-de' in a   # điểm 3/10 lặp lại: ảnh mẫu góc khác (5-chi-tiet-cat trước), ép tách nhỏ, đòi số đo/hình khối cụ thể
for th in (('5-chi-tiet-cat', '5-chi-tiet-ve') if DOI_DE else ('5-chi-tiet-ve', '5-chi-tiet-cat')):
    f = os.path.join(D, '..', th, f'{ID}.png')
    if '--anh' in a and os.path.exists(f):
        ANH = 'cho'; MAU = f; print('ảnh mẫu', th); break
def b64(f, z=1280):
    import subprocess, base64, tempfile; t = tempfile.mktemp(suffix='.jpg'); subprocess.run(['sips', '-Z', str(z), '-s', 'format', 'jpeg', f, '--out', t], capture_output=True)
    d = base64.b64encode(open(t, 'rb').read()).decode(); os.unlink(t); return d
def hoi(nd, them=()):
    global tong
    body={'noi_dung': nd}
    anh = ([ANH] if ANH else []) + list(them)
    if anh: body={'messages':[{'role':'user','content':[*({'type':'image','source':{'type':'base64','media_type':'image/jpeg','data':x}} for x in anh),{'type':'text','text':nd}]}]}
    import time
    for th in range(4):
      try:
        r = json.load(urllib.request.urlopen(urllib.request.Request('https://spy.on.tc/api/ai', method='POST',
        headers={'authorization': f'Bearer {KEY}', 'content-type': 'application/json', 'user-agent': 'Mozilla/5.0 donk-hinh'},
        data=json.dumps({'viec': 'xr30:donk-hinh', 'model': MODEL_CONG, 'max_tokens': 8000, **body, 'bo_chinh_hang': True}).encode()), timeout=400)); break
      except urllib.error.HTTPError as e:
        if e.code not in (429, 500, 502, 503, 504, 520, 521, 522, 523, 524, 529) or th == 3: raise
        if e.code in (429, 529): print('  QUÁ TẢI cổng', e.code, flush=True); time.sleep(30 * (th + 1)); continue
        print(f'  cổng {e.code}, thử lại'); time.sleep(10 * (th + 1))
    tong += float(r.get('chi_usd') or 0); ghi_tien(ID, MODEL, float(r.get('chi_usd') or 0)); print(f"  model={r.get('model')} chi=${r.get('chi_usd')}")
    k = [b for b in re.findall(r'```[a-zA-Z]*\n(.*?)```', r['kq'], re.S) if 'def hinh' in b]
    return max(k, key=len) if k else r['kq']
def tu_so(m, p):   # tệp chỉ có hinh_khoi(h) (dựng theo khối của sổ chi-tiet.json): lấy mọi khối của chi tiết đó ở tư thế gốc
    from khoi_chung import nap_goc
    t = nap_goc()[1][os.path.basename(p)[:-3]]
    return [m.hinh_khoi(k) for k in t['khoi']]
def nap(p):
    s = importlib.util.spec_from_file_location(f'm{abs(hash(p))}', p); m = importlib.util.module_from_spec(s); s.loader.exec_module(m); r = m.hinh() if hasattr(m, 'hinh') else m.mau() if hasattr(m, 'mau') else tu_so(m, p)   # tệp gốc kiểu hinh_khoi(h) (sổ nhiều bản) chỉ có mau()
    if isinstance(r, (tuple, list)):   # mau() trả nhiều khối (vd thân, đỏ) → gộp một Compound
        from build123d import Compound; r = Compound(children=[x for x in r if x is not None])
    from khoi_chung import lam_sach; return lam_sach(r)   # bỏ solid rỗng / hộp bao vô hạn (07/12/2026); rỗng hết → lỗi → vòng dựng gửi lại model
if ANH: ANH = b64(MAU)
def hop(s): b = s.bounding_box(); return [round(v) for v in (*b.min, *b.max)], round(s.volume / 1e3)
g = nap(os.path.join(H, f'{ID}.py')); HB = hop(g)[0]
TAM = [(HB[i]+HB[i+3])/2 for i in range(3)]
# CHI TIẾT VỎ (vo-bao.json, 07/12/2026): sổ khai tấm phẳng dày 30 nhưng bản vẽ là vỏ 3D gập / vát → khối sổ chỉ là CỠ BAO NGOÀI, không phải hình.
# Bỏ ép: tâm + cỡ tham khảo lấy từ 'bao', bỏ dòng "Sổ: tấm phẳng" + danh sách khối khỏi đề, thêm lời dặn dựng vỏ theo ảnh.
VO = json.load(open(os.path.join(D, 'vo-bao.json'))).get(ID)
if VO: HB = list(VO['bao']); TAM = [(HB[i]+HB[i+3])/2 for i in range(3)]; print('VỎ: bỏ ép tấm phẳng, bao', HB)

SOAT = int(a[a.index('--soat') + 1]) if '--soat' in a else 0
OUT = os.path.join(D, 'hinh-donk'); HAU = f'{"-" + MODEL if MODEL != "sonnet" else ""}{"-anh" if ANH else ""}'
def chup(p):
    import subprocess; from build123d import export_stl
    stl = p[:-3] + '.stl'; png = p[:-3] + '.png'; export_stl(nap(p), stl)
    from khoi_chung import xuat_son; son = xuat_son(p)   # vùng đỏ / kính / đèn → chup-stl tô đúng màu trên ảnh chấm
    subprocess.run(['/Applications/Blender.app/Contents/MacOS/Blender', '-b', '-P', os.path.join(D, 'chup-stl.py'), '--', stl, png], capture_output=True, env={**os.environ, 'CHUP_SON': son}); os.unlink(stl)
    for x in filter(None, son.split(';')): os.unlink(x.split('=', 1)[1])
    return png
def lech_ve(s, tam, co_ref):
    b = hop(s)[0]; co = max(co_ref + [b[3]-b[0], b[4]-b[1], b[5]-b[2]])
    return max(abs((b[i]+b[i+3])/2 - tam[i]) for i in range(3)) / co > 0.05, b
def dung(ten, mo_ta, anh, tam, co_ref, ra):
    """Vòng dựng (3 lượt sửa lỗi/vị trí) + soát bằng ảnh (SOAT lượt) cho MỘT khối. anh = base64 ảnh mẫu của khối (None = không ảnh)."""
    global ANH
    ANH = anh
    de = (f"Viết tệp Python build123d cho chi tiết '{ten}' của xe XR-30. Đơn vị mm. Tệp phải có hàm hinh() trả về một khối (Part/Compound).\n"
          f"Được import 'from _chung import *' và 'from _ong_phong import *' (mã bên dưới). Chỉ trả MỘT khối ```python```.\n"
          f"build123d 0.14: đùn mặt phẳng dùng HÀM extrude(mat, amount=..., dir=...), KHÔNG dùng phương thức .extrude() của Face/Sketch (đòi direction → lỗi).\n"
          f"MÀU: chỗ trên ảnh có sơn ĐỎ / đèn đỏ-vàng / ô kính (khác màu thân) thì thêm hàm son() trả dict {{'do' | 'vang' | 'kinh' | 'den': khối}} — khối bao đúng vùng đó (sẽ cắt với thân để tô màu ảnh chấm). Không có thì bỏ qua.\n"
          f"ĐẶC TẢ (ảnh kèm theo là bản vẽ mẫu. ẢNH LÀ CHUẨN: chỗ nào chữ khác ảnh thì theo ẢNH; đếm kỹ từng lỗ, hàng trên ảnh trước khi viết):\n{mo_ta}\n"
          f"THƯ VIỆN:\n```python\n{api}\n```\nVỊ TRÍ BẮT BUỘC: tâm hộp bao của khối ở toạ độ tuyệt đối {[round(t,1) for t in tam]} mm trên xe (không dựng quanh gốc). "
          f"KÍCH THƯỚC: theo số ghi trên ảnh (mm) nếu có; cỡ tham khảo theo trục x,y,z của xe ≈ {[round(c) for c in co_ref]} mm.")
    for v in range(3):
        ma = hoi(de); open(ra, 'w').write(ma)
        try:
            s = nap(ra); l, b = lech_ve(s, tam, co_ref); print(f'  [{ten}] vòng {v+1}: dựng được', *hop(s))
            if not l: break
            de += f"\n\nBản trước:\n```python\n{ma}\n```\nSAI VỊ TRÍ: hộp bao ra {b}, tâm phải ở {tam}. Dời khối, giữ cỡ theo ảnh."
        except Exception: e = traceback.format_exc()[-1500:]; print(f'  [{ten}] vòng {v+1}: lỗi', e.splitlines()[-1]); de += f"\n\nBản trước:\n```python\n{ma}\n```\nLỗi:\n{e}\nSửa lại."
    for v in range(SOAT if anh else 0):
        try: nap(ra)
        except Exception: break
        png = chup(ra)
        nd = (f"Ảnh 1 = bản vẽ mẫu '{ten}' (CHUẨN). Ảnh 2 = khối do mã dưới đây dựng ra (trái: nhìn thẳng mặt mỏng nhất, phải: chéo 3/4), chưa có màu.\n"
              f"Bước 1: đi qua DANH SÁCH CHI TIẾT NỔI trong đặc tả (nếu có) và liệt kê từng mục ảnh 2 còn thiếu/sai, cùng mọi sai khác hình học khác (khối phẳng thay vật 3D, số lỗ, xếp lỗ, ống lót/gờ, viền, vát, tai, rãnh, tỉ lệ, độ dày). Bước 2: viết lại TOÀN tệp sửa hết sai khác, giữ tâm hộp bao ở {tam} mm, cỡ theo số trên ảnh 1.\n"
              f"ĐẶC TẢ (đuôi):\n{mo_ta[-3000:]}\nMã hiện tại:\n```python\n{open(ra).read()}\n```\nTHƯ VIỆN như trước:\n```python\n{api}\n```")
        try: ma = hoi(nd, [b64(png, 1000)])
        except Exception as e: print(f'  soát lỗi cổng ({e}) — giữ bản hiện có'); break
        cu = open(ra).read(); open(ra, 'w').write(ma)
        try:
            s2 = nap(ra); l, b = lech_ve(s2, tam, co_ref); print(f'  [{ten}] soát {v+1}: dựng được', *hop(s2))
            if l: raise ValueError(f'SAI VỊ TRÍ: hộp bao ra {b}, tâm phải ở {tam}')
        except Exception as e:
            print(f'  [{ten}] soát {v+1}: lỗi {e}, nhờ sửa')
            try:
                ma = hoi(f"Mã này lỗi khi chạy:\n```python\n{ma}\n```\nLỗi: {traceback.format_exc()[-1200:]}\nTrả lại TOÀN tệp đã sửa.\nTHƯ VIỆN:\n```python\n{api}\n```"); open(ra, 'w').write(ma); s3 = nap(ra); l3, b3 = lech_ve(s3, tam, co_ref)
                if l3: raise ValueError(f'bản sửa lệch vị trí {b3}')
                print('  sửa lỗi:', *hop(s3))
            except Exception as e2: print('  vẫn lỗi', e2, '→ giữ bản trước'); open(ra, 'w').write(cu)
    return ra
def ke_hoach(ten, mo_ta, anh, co_ref, tam=None, sau_kh=0):
    """Model xem ảnh + đặc tả, quyết có tách không. Trả dict {tach, co:[dx,dy,dz], phan:[{ten,mo_ta,hop:[6 tỉ lệ 0..1],vung:[4 tỉ lệ ảnh]}]}"""
    global ANH
    ANH = anh
    nd = (f"Chi tiết '{ten}' của xe XR-30 (ảnh kèm = bản vẽ mẫu). Đặc tả:\n{mo_ta}\nCỡ tham khảo theo trục x,y,z của xe ≈ {[round(c) for c in co_ref]} mm (có thể sai; số ghi trên ảnh là chuẩn).\n"
          + (f"Toạ độ TUYỆT ĐỐI của xe (mm): chi tiết nằm quanh tâm {[round(t) for t in tam]}, tức x {round(tam[0]-co_ref[0]/2)}..{round(tam[0]+co_ref[0]/2)}, y {round(tam[1]-co_ref[1]/2)}..{round(tam[1]+co_ref[1]/2)}, z {round(tam[2]-co_ref[2]/2)}..{round(tam[2]+co_ref[2]/2)}.\n" if tam else '') +
          "Quyết định có TÁCH chi tiết thành các phần con để dựng riêng không. TÁCH khi có từ 4 cụm hình riêng biệt trở lên (vd khung chính + tấm ốp xiên + lồng ống + tai/bản lề + hộp gắn), "
          "hoặc một mã dựng một lần sẽ dài quá ~150 dòng, hoặc có từ 3 chi tiết nổi CHÍNH trở lên (lưới lỗ, chữ nổi, ô đèn, khung ống, khối đầu, móc…) — mỗi chi tiết nổi chính phải nằm trong đúng một phần và ghi vào \"noi\" của phần đó.  KHÔNG tách tấm/giá/ống đơn giản. Mỗi phần con phải là một khối liền (sau này lắp ghép + rig riêng), 2–6 phần.\n"
          + ("BẮT BUỘC TÁCH (lượt trước dựng cả khối bị chấm 3/10): tach=true, 3–6 phần, mỗi phần mo_ta ghi rõ HÌNH KHỐI (trụ/vòm/ống uốn/hộp vát/vỏ tròn…) và đủ số đo mm (dài, rộng, cao, bán kính, độ dày thành). Cấm mô tả 'tấm phẳng'/'hộp lưới' trừ khi ảnh đúng là vậy.\n" if DOI_DE and sau_kh == 0 else '') +
          "Trả về DUY NHẤT một khối ```json``` dạng: {\"tach\": true|false, \"ly_do\": \"...\", \"co\": [dx,dy,dz] (cỡ TỔNG mm theo trục x,y,z của xe, đọc từ số trên ảnh), "
          "\"phan\": [{\"ten\": \"khung\", \"guong\": null (hoặc số thứ tự 0-based của phần mà phần này là ẢNH GƯƠNG qua mặt giữa xe — cặp trái/phải PHẢI khai guong, phần gương không cần mo_ta/vung), \"mo_ta\": \"mô tả hình học chi tiết của phần, kèm số đo\", \"noi\": \"các chi tiết nổi phần này phải có (lỗ, chữ, đèn, ống…)\", \"mm\": [x0,y0,z0,x1,y1,z1] (hộp của phần theo TOẠ ĐỘ TUYỆT ĐỐI mm của xe như trên, mỗi chiều dày tối thiểu đúng như bản vẽ — cùng hệ với số ghi trong mo_ta), \"vung\": [l,t,r,b] (tỉ lệ 0..1 trên ẢNH, khung chứa phần này ở hình chiếu rõ nhất)}]}")
    import time
    body = {'messages': [{'role': 'user', 'content': ([{'type': 'image', 'source': {'type': 'base64', 'media_type': 'image/jpeg', 'data': anh}}] if anh else []) + [{'type': 'text', 'text': nd}]}]}
    for th in range(4):
        try:
            r = json.load(urllib.request.urlopen(urllib.request.Request('https://spy.on.tc/api/ai', method='POST',
                headers={'authorization': f'Bearer {KEY}', 'content-type': 'application/json', 'user-agent': 'Mozilla/5.0 donk-hinh'},
                data=json.dumps({'viec': 'xr30:donk-tach', 'model': MODEL_CONG, 'max_tokens': 3000, **body, 'bo_chinh_hang': True}).encode()), timeout=400)); break
        except urllib.error.HTTPError as e:
            if e.code not in (429, 500, 502, 503, 504, 520, 521, 522, 523, 524, 529) or th == 3: raise
            if e.code in (429, 529): print('  QUÁ TẢI cổng', e.code, flush=True); time.sleep(30 * (th + 1)); continue
            time.sleep(10 * (th + 1))
    global tong; tong += float(r.get('chi_usd') or 0); ghi_tien(ID + ':tach', MODEL, float(r.get('chi_usd') or 0))
    m = re.search(r'```json\s*(.*?)```', r['kq'], re.S) or re.search(r'(\{.*\})', r['kq'], re.S)
    return json.loads(m.group(1))
def cat_anh(png, vung, ra):
    """Ảnh mẫu cho MỘT phần con. Không cắt rời nữa (07/12/2026: model đoán "vung" hay lệch — cắt vào khay trống, nhiều phần
    nhận cùng một mảnh → mẫu sai thì dựng sai). Giờ: TOÀN bản vẽ gốc + KHUNG ĐỎ quanh vùng của phần, ghép cạnh ảnh phóng vùng đó.
    Vùng sai thì model vẫn còn cả bản vẽ để tự nhìn; anh mở .mau.png thấy ngay khung đặt đúng chỗ chưa."""
    import subprocess
    w, h = (int(x) for x in subprocess.run(['magick', 'identify', '-format', '%w %h', png], capture_output=True, text=True).stdout.split()[:2])
    v = [min(1, max(0, float(x))) for x in vung]; l, t, r_, b = min(v[0], v[2]), min(v[1], v[3]), max(v[0], v[2]), max(v[1], v[3])
    x0, y0, x1, y1 = int(l * w), int(t * h), max(int(l * w) + 16, int(r_ * w)), max(int(t * h) + 16, int(b * h))
    nen = ['magick', png, '-fill', 'none', '-stroke', 'red', '-strokewidth', str(max(4, w // 200)), '-draw', f'rectangle {x0},{y0},{x1},{y1}']
    subprocess.run(nen + [ra[:-8] + '.khung.png'], check=True)   # bản chỉ có khung (toạ độ = bản vẽ gốc): tầng tách kế tiếp đọc "vung" trên ảnh này
    if (r_ - l) * (b - t) > 0.8:   # khung gần cả ảnh: phóng vô nghĩa, chỉ cần ảnh có khung
        subprocess.run(nen + [ra], check=True); return ra
    pho = ['(', png, '-crop', f'{x1 - x0}x{y1 - y0}+{x0}+{y0}', '+repage', '-resize', f'x{h}', ')']
    subprocess.run(nen + pho + ['-background', 'white', '-gravity', 'center', '+append', '+repage', ra], check=True); return ra
def xu(ten, mo_ta, anh_png, tam, co_ref, sau=0):
    """Dựng một chi tiết: tự tách nếu phức tạp (đệ quy ≤2 tầng), không thì dựng thẳng. Trả đường dẫn tệp .py."""
    ra = os.path.join(OUT, f'{ten}{HAU}.py'); anh = b64(anh_png) if anh_png else None
    if DOI_DE and sau == 0: mo_ta = ("CÁCH ĐỀ MỚI: bản trước sai hình khối. Trước khi viết mã, liệt kê hình khối chính + số đo mm từng khối đọc từ ảnh; dựng đúng các khối đó (vỏ tròn ra vỏ tròn, lồng vòm ra ống uốn), không thay bằng tấm/hộp.\n") + mo_ta
    if '--khong-tach' not in a and sau < 2:
        kf = anh_png[:-8] + '.khung.png' if anh_png and anh_png.endswith('.mau.png') else None   # tầng con: kế hoạch nhìn bản vẽ gốc + khung (không có ảnh phóng) để "vung" mới cùng hệ toạ độ bản vẽ gốc
        try: kh = ke_hoach(ten, mo_ta, b64(kf) if kf and os.path.exists(kf) else anh, co_ref, tam, sau)
        except Exception as e: print(f'[{ten}] kế hoạch lỗi {e} → dựng thẳng'); kh = {'tach': False}
        print(f'[{ten}] tách={kh.get("tach")} · {kh.get("ly_do", "")[:120]}')
        if kh.get('tach') and len(kh.get('phan') or []) >= 2:
            co = (kh.get('co') if sau == 0 else None) or co_ref;   # tầng con: cỡ do cha giao, không tin cỡ model đọc lại
            goc0 = [tam[i] - co[i] / 2 for i in range(3)]; json.dump(kh, open(ra[:-3] + '.tach.json', 'w'), ensure_ascii=False, indent=1)
            P = kh['phan']
            for ph in P:   # hộp mm tuyệt đối (model đọc thẳng từ số bản vẽ, không lẫn hệ tỉ lệ) → đổi sang tỉ lệ trong hộp tổng
                m_ = ph.get('mm')
                if isinstance(m_, list) and len(m_) == 6: ph['hop'] = [(float(m_[i]) - goc0[i % 3]) / co[i % 3] for i in range(6)]
            for ph in P:   # model hay viết hộp ngược (y0 > y1) → sắp lại min/max, kẹp vào 0..1
                h = [min(1, max(0, float(x))) for x in (ph.get('hop') or [0, 0, 0, 1, 1, 1])]
                ph['hop'] = [min(h[i], h[i + 3]) for i in range(3)] + [max(h[i], h[i + 3]) for i in range(3)]
                if isinstance(ph.get('guong'), int) and not (0 <= ph['guong'] < P.index(ph)): ph['guong'] = None   # chỉ gương về phần ĐỨNG TRƯỚC (cặp khai hai chiều → phần đầu dựng, phần sau lấy gương)
            for j, ph in enumerate(P):   # máy tự nhận cặp gương: hộp phần j là ảnh gương theo y của hộp phần k (model hay quên khai)
                for k in range(j):
                    hj, hk = ph.get('hop') or [], P[k].get('hop') or []
                    if len(hj) == 6 == len(hk) and not isinstance(P[k].get('guong'), int) and all(abs(x - y) < 0.06 for x, y in ((hj[0], hk[0]), (hj[3], hk[3]), (hj[2], hk[2]), (hj[5], hk[5]), (hj[1], 1 - hk[4]), (hj[4], 1 - hk[1]))):
                        ph['guong'] = k; break
            con = []
            for j, ph in enumerate(kh['phan']):
                if sau == 0 and isinstance(ph.get('guong'), int) and ph['guong'] != j and ph['guong'] < len(kh['phan']) and not isinstance(kh['phan'][ph['guong']].get('guong'), int):
                    con.append(('guong', ph['guong'])); print(f'  [{ten}.{chr(97 + j)}] = gương của .{chr(97 + ph["guong"])}'); continue
                h = ph['hop']; tc = [goc0[i] + (h[i] + h[i + 3]) / 2 * co[i] for i in range(3)]; cc = [max(10, 0.03 * co[i], (h[i + 3] - h[i]) * co[i]) for i in range(3)]
                trung = [chr(97 + k) for k in range(j) if kh['phan'][k].get('vung') == ph.get('vung')] if ph.get('vung') else []
                anh_con = cat_anh(MAU, ph['vung'], os.path.join(OUT, f'{ten}.{chr(97 + j)}{HAU}.mau.png')) if anh_png and ph.get('vung') else anh_png
                mt = ("ẢNH: bên trái là TOÀN bản vẽ, phần cần dựng nằm trong KHUNG ĐỎ (khung chỉ gần đúng — tự đối chiếu với tên + mô tả phần để tìm đúng chỗ trên bản vẽ); bên phải là ảnh phóng vùng khung.\n"
                      + (f"Khung này trùng khung phần .{', .'.join(trung)} — phần này là MỘT cái khác trong cụm đó, theo mô tả.\n" if trung else '') if anh_con and anh_con != anh_png else '') + f"Đây là PHẦN '{ph['ten']}' của chi tiết '{ten}' (chi tiết tổng: {mo_ta[:1500]}). Chỉ dựng đúng phần này:\n{ph['mo_ta']}" + (f"\nChi tiết nổi của phần (phải đủ): {ph['noi']}" if ph.get('noi') else '')
                con.append(xu(f'{ten}.{chr(97 + j)}', mt, anh_con, tc, cc, sau + 1))
            con = [os.path.basename(c) if isinstance(c, str) else c for c in con]
            con = [(c if isinstance(c, str) else ('guong', con[c[1]])) for c in con]
            open(ra, 'w').write("# GHÉP tự sinh bởi donk-hinh.py (tự tách) — mỗi phần con là một khối riêng để lắp ghép / rig.\nimport importlib.util, os\nfrom build123d import Compound, Plane, mirror\nY0 = " + repr(round(tam[1], 3)) + "  # mặt gương (giữa xe theo y)\nD = os.path.dirname(os.path.abspath(__file__))\nPHAN = "
                                + repr(con) + "\ndef _nap(f):\n    s = importlib.util.spec_from_file_location(f.replace('.', '_'), os.path.join(D, f)); m = importlib.util.module_from_spec(s); s.loader.exec_module(m); return m.hinh()\n"
                                "def hinh():\n    k = []\n    for f in PHAN:\n        try: k.append(mirror(_nap(f[1]), Plane.XZ.offset(-Y0)) if isinstance(f, tuple) else _nap(f))\n        except Exception as e: print('phần lỗi', f, e)\n    return Compound(children=k)\n")
            print(f'[{ten}] ghép {len(con)} phần:', *hop(nap(ra))); return ra
    return dung(ten, mo_ta, anh, tam, co_ref, ra)
sys.path.insert(0, OUT)
mo_ta0 = f"{dau}\nMỤC chi-tiet.json:\n{json.dumps(muc, ensure_ascii=False)[:3000]}"
if VO:
    dau_vo = '\n'.join(l for l in dau.splitlines() if not re.search(r'Sổ:|tấm phẳng|dày 30|nới khối', l))
    muc_vo = {k: v for k, v in muc.items() if k not in ('khoi', 'kich_thuoc')}
    mo_ta0 = (f"{dau_vo}\nMỤC chi-tiet.json (bỏ khối/độ dày — sổ chỉ ghi tấm phẳng, SAI hình):\n{json.dumps(muc_vo, ensure_ascii=False)[:2000]}\n"
              f"CHI TIẾT VỎ — HÌNH THEO ẢNH MẪU, KHÔNG phải tấm phẳng: {VO['hinh']}. Hộp bao ngoài cho phép {VO['bao']} mm (chỉ là cỡ bao, không phải hình). "
              "Dựng vỏ dày 25–40 mm theo đúng các mặt gãy / vát của ảnh (dùng loft/đùn đa giác rồi khoét rỗng, hoặc ghép nhiều tấm nghiêng), "
              "ô kính / đèn là đa giác có khung, mọi cạnh ngoài vát. Cấm một tấm phẳng hay hộp trơn thay vỏ.")
# CHI TIẾT NỔI: đọc từ ảnh mẫu một lần (gpt-6-luna, rẻ), lưu hinh-donk/<id>.noi.txt, dùng chung mọi model + giám khảo — model dựng hay bỏ lưới lỗ / chữ nổi / ô đèn / khung ống, còn dựng tấm phẳng thay vật 3D
fn = os.path.join(OUT, f'{ID}.noi.txt')
if ANH and not os.path.exists(fn):
    M_ = MODEL_CONG; MODEL_CONG = 'gpt-6-luna'
    try:
        r_ = hoi(f"Ảnh = bản vẽ mẫu chi tiết '{ID}' của xe XR-30 (có hình 3/4 và các hình chiếu kèm số đo). Đặc tả chữ:\n{mo_ta0[:2500]}\n"
                 "Liệt kê MỌI chi tiết hình học nổi nhìn thấy trên ảnh, mỗi dòng một mục, dạng '- <tên>: <số lượng, xếp ra sao, vị trí, cỡ mm ước theo số đo>'. Bắt buộc có: dạng khối tổng (tấm phẳng hay vật 3D có chiều sâu/vòng/hộp rỗng), "
                 "lỗ/lưới lỗ (hình lỗ, số hàng × cột), chữ nổi (nội dung chữ, nổi hay chìm), ô đèn/kính, khung ống, gân, viền, tai/giá/móc, bu lông. Không viết mã, không lời dẫn.")
        open(fn, 'w').write(r_.strip())
    except Exception as e: print('đọc chi tiết nổi lỗi', e)
    MODEL_CONG = M_
ft = os.path.join(OUT, f'{ID}.thieu.txt')
if os.path.exists(ft): mo_ta0 += f"\nCÁC BẢN DỰNG TRƯỚC BỊ GIÁM KHẢO CHÊ (lần này PHẢI sửa đúng các chỗ thiếu này):\n{open(ft).read()[:1500]}"
if os.path.exists(fn):
    mo_ta0 += f"\nDANH SÁCH CHI TIẾT NỔI ĐỌC TỪ ẢNH (PHẢI dựng đủ từng mục; vật 3D thì dựng đủ chiều sâu, không dựng tấm phẳng thay):\n{open(fn).read()[:2500]}"
print('gốc', *hop(g))
kq = xu(ID, mo_ta0, MAU if ANH else None, TAM, [HB[3]-HB[0], HB[4]-HB[1], HB[5]-HB[2]])
png = None
try: png = chup(kq); print('ảnh cuối', png)
except Exception as e: print('chụp lỗi', e)
# Kết quả máy đọc (cho chế độ --models chấm): lệch tâm/cỡ so bản gốc, số khối, có tách không, tiền
kqj = {'id': ID, 'model': MODEL, 'py': kq, 'png': png, 'tong_usd': tong}
try:
    s_ = nap(kq); b_ = hop(s_)[0]; co_g = [HB[3]-HB[0], HB[4]-HB[1], HB[5]-HB[2]]; co_d = [b_[3]-b_[0], b_[4]-b_[1], b_[5]-b_[2]]
    kqj.update(hop=b_, lech_tam=round(max(abs((b_[i]+b_[i+3])/2 - TAM[i]) for i in range(3)) / max(co_g), 4),
               ti_co=round((co_d[0]*co_d[1]*co_d[2] / max(1, co_g[0]*co_g[1]*co_g[2])) ** (1/3), 3), so_phan=len(s_.solids()), tach=os.path.exists(kq[:-3] + '.tach.json'))
except Exception as e: kqj['loi'] = str(e)[:200]
json.dump(kqj, open(kq[:-3] + '.kq.json', 'w'), ensure_ascii=False, indent=1)
# xong một lượt → đẩy ngay dữ liệu lên 3d.on.tc (một lần ~9 s, theo sự kiện; trước chỉ đẩy khi lắp cụm nên trang đứng yên hàng giờ)
try:
    import subprocess as _sp
    _sp.Popen(['python3', '/Users/htuan/Me/GitHub/3d/scripts/xr30.py'], start_new_session=True, stdout=_sp.DEVNULL, stderr=_sp.DEVNULL)
except Exception as _e: print('⚠ không đẩy được 3d.on.tc:', _e)
print(f'TỔNG ${tong:.4f} ≈ {tong*26000:,.0f}₫')
