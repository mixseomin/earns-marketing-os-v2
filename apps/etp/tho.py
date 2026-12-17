#!/usr/bin/env python3
"""THỢ DÂY CHUYỀN CREATIVE (etp.on.tc bước 5, anh 24/10/2026). Chạy trên MÁY CÓ macOS (cổng chữ dùng Vision) — iMac, MacBook, Mac mini thêm sau.
Nhận việc từ hàng đợi etp.viec trên box3 (for update skip locked → nhiều thợ / nhiều máy không giành nhau), làm, ghi kết quả, nhận việc kế; HẾT việc thì THOÁT
(không phải tiến trình nền — phim-moi.py cat bật thợ theo lô).
  loai = cat: tải tập (tai-tap.py) → cat-cuoi-lo.py một phim (so_ban góc, kèm tờ soát) → máy khác iMac thì rsync đoạn cắt + tờ soát về iMac ~/.cache/ethopex/ra/<lô>/
Lỗi kỹ thuật (loi_ky_thuat.py) → trả việc về hàng chờ, tối đa 3 lần; lỗi nội dung → xong kèm lỗi.
Dùng: tho.py [--so-tho 2] [--lo <mã lô>]"""
import json, os, re, socket, subprocess, sys, threading, time
from concurrent.futures import ThreadPoolExecutor
R = os.path.dirname(os.path.abspath(__file__)); E = os.path.join(R, "..", "xuong-video", "scripts", "ethopex")
sys.path.insert(0, E); import loi_ky_thuat as LK
B = "root@167.233.241.16"; ENV = "cd /opt/earns-marketing-os-v2 && set -a; . ./.env.production; set +a"
C = os.path.expanduser("~/.cache/ethopex"); N = os.path.join(C, "nguon")
MAY = socket.gethostname().split(".")[0]; TRUNG_TAM = "Tuans-iMac"; IMAC = "htuan@100.98.66.49"
if sys.platform == "darwin":   # gỡ tầng nền macOS nếu nơi gọi bật bằng taskpolicy -b (dồn sang nhân E + bóp đĩa — 07/11/2026), xem dong_phim.main
    import ctypes; ctypes.CDLL(None).setpriority(4, 0, 0)

# TẢI HẾT TẬP MIỄN PHÍ (anh 04/11/2026 "mỗi film có 10 tập free đã dùng chưa"): trần cũ 8 tập bỏ sót tập free cuối — #80386 El gran y poderoso genio mở 9 tập,
# máy chỉ tải 8 rồi báo "hết khung mới". tai-tap.py tự dừng ở tập khoá / tập trả phí đầu tiên, nên trần này chỉ là chặn trên cho phim mở bất thường nhiều tập.
TAP_TOI_DA = 20

# TRẦN GIỜ CẮT THEO KHỐI VIỆC (07/11/2026): trần cố định 45 phút đặt khi mỗi phim cắt 2 bản; nay 5–8 bản, iMac đo 8–44 phút / phim → HP quá giờ lặp lại.
# Mỗi bản ~8 phút (đo 07/11: iMac 40 phút / 5 bản, HP 42 phút / 5 bản). Dòng LT (kieu=tap) đọc chữ cả phim: giữ 100 phút. Một công thức cho cả lúc cắt lẫn quet_chet (bản SQL ngay dưới).
def tran_phut(d): return 100 if d.get("kieu") == "tap" else 15 + 8 * int(d.get("so_ban") or 2)
TRAN_SQL = "(case when du_lieu->>'kieu' = 'tap' then 100 else 15 + 8 * coalesce((du_lieu->>'so_ban')::int, 2) end)"
# NHỊP SỐNG (07/11/2026): thợ đang làm ghi du_lieu.nhip = now() mỗi phút (giu_nhip). Việc 'dang' mà nhịp im quá 10 phút = thợ chết → xếp lại ngay,
# không phải chờ trần giờ (115 phút). Việc chưa có nhịp (thợ chạy mã cũ) vẫn theo trần giờ. MỘT điều kiện cho quet_chet + Mạnh (manh.py mục 4).
CHET_SQL = (f"(case when du_lieu->>'nhip' is null then bat_dau < now() - interval '1 minute' * ({TRAN_SQL} + 60)"
            " else (du_lieu->>'nhip')::timestamptz < now() - interval '10 minutes' end)")
BO_NHIP = "du_lieu = du_lieu - 'nhip'"   # mọi lần trả việc về hàng chờ xoá nhịp cũ, thợ nhận sau không bị coi là chết

def sql(cau):
    r = subprocess.run(["ssh", "-o", "ConnectTimeout=15", B, f'{ENV}; psql "$DATABASE_URL" -qtA -v ON_ERROR_STOP=1 -f -'], input=cau, capture_output=True, text=True, timeout=120)
    if r.returncode: raise RuntimeError(r.stderr.strip()[-300:])
    return r.stdout.strip()

def quet_chet():
    """việc 'dang' của máy này mà thợ đã chết (CHET_SQL: nhịp im 10 phút, hoặc chưa có nhịp thì quá trần cắt + 1 giờ) → trả về hàng chờ, không nằm kẹt mãi"""
    r = sql(f"update etp.viec set trang_thai = 'cho', may = null, {BO_NHIP}, loi = coalesce(loi, '') || ' | thợ chết giữa chừng, xếp lại' where trang_thai = 'dang' and may = '{MAY}' and {CHET_SQL} returning id")
    if r: print(f"[{MAY}] xếp lại việc kẹt: {r.replace(chr(10), ' ')}", flush=True)
# MÁY CHẬM (07/11/2026 anh "sửa luôn thợ vps và hp máy"): Linux đọc chữ bằng tesseract ~0,8s/khung → một lô 26–53 phút, iMac (Vision) 1–2 phút.
# Linux chỉ nhận khi hàng chờ ≥ HANG_LINUX (iMac chưa kịp tới) và lấy việc MỚI NHẤT (iMac giữ đầu hàng); trần giờ ×3 nhưng ≤ 65 phút (dòng phim chờ bước cắt 70 phút, dong_phim.BUOC) để không bỏ phí lô đang dở.
CHAM = sys.platform != "darwin"; HANG_LINUX = 4
def tran_giay(d): return min(tran_phut(d) * 3, 65) * 60 if CHAM else tran_phut(d) * 60
# CC2 CẦN ĐỒ TÁCH LOGO (anh 26/11/2026 "Cc2 phải dùng logo nguyên bản giống AD"): HP may-cao-nha nhận việc cắt CC2 khi chưa có venv poster-mau / lop-logo-cc2.py
# → cắt ra đoạn ô chữ vẽ (dòng 7081 7085). Máy thiếu đồ thì KHÔNG nhận việc có cờ logo; iMac nhận.
DU_LOGO = os.path.exists(os.path.expanduser("~/.venvs/poster-mau/bin/python")) and os.path.exists(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "xuong-video", "scripts", "ethopex", "lop-logo-cc2.py"))
# CỔNG TIẾNG GỐC (tieng_goc.py, 28/11/2026) chạy mlx_whisper — chỉ Mac có ~/.venvs/whisper. Máy thiếu thì KHÔNG nhận việc cắt (anh 17/12/2026 "fix đi":
# HP may-cao-nha nhận rồi trả mọi lô "không ra đoạn nào" sau 30 giây — cat-cuoi-lo dừng ở "thiếu … whisper", lô treo chờ máy khác).
DU_TIENG = os.path.exists(os.path.expanduser("~/.venvs/whisper/bin/python"))
def nhan(lo):
    if not DU_TIENG: return None
    dk = (f"and lo = '{lo}'" if lo else "") + ("" if DU_LOGO else " and not coalesce((du_lieu->>'logo')::boolean, false)")
    # PHIM YOUTUBE chỉ máy Mac nhà tải được (13/12/2026 #244575: may-cao-nha nhận việc cắt 2 lần, cả 2 "không tải được tập miễn phí" — YouTube chặn bot
    # ở máy chủ / VPS) → máy khác Mac không nhận, việc chờ iMac
    if sys.platform != "darwin": dk += " and coalesce(du_lieu->>'url', '') !~ '(youtube[.]com|youtu[.]be)/'"
    # ...và vì chỉ Mac nhận, Mac lỗi một lần KHÔNG được tự loại mình (may_hong) — không thì việc treo vĩnh viễn "chờ máy khác" (13/12 viec 1742);
    # trần vẫn là lan_thu < 3 ở ket_thuc
    yt_mac = " or coalesce(du_lieu->>'url', '') ~ '(youtube[.]com|youtu[.]be)/'" if sys.platform == "darwin" else ""
    if CHAM and int(sql(f"select count(*) from etp.viec where trang_thai = 'cho' {dk}") or 0) < HANG_LINUX: return None
    j = sql(f"""update etp.viec set trang_thai = 'dang', may = '{MAY}', bat_dau = now(), lan_thu = lan_thu + 1, du_lieu = du_lieu || jsonb_build_object('nhip', now())
               where id = (select id from etp.viec where trang_thai = 'cho' {dk} and (not coalesce(du_lieu->'may_hong', '[]'::jsonb) ? '{MAY}'{yt_mac}) order by id {'desc' if CHAM else ''} for update skip locked limit 1)
               returning json_build_object('id', id, 'loai', loai, 'lo', lo, 'content_id', content_id, 'du_lieu', du_lieu, 'lan_thu', lan_thu)""")
    return json.loads(j) if j else None

# CÒN MÁY NHẬN KHÔNG (anh 17/12/2026 "sửa đi"): "≤ số máy thợ → luôn còn máy nhận" sai từ khi bỏ VPS — 52 lô 16–17/12 HP trả lại, iMac đã hỏng / đang chờ
# → lô đứng 'cho' không máy nào được nhận, dòng phim chờ tới hạn 70 phút rồi Mạnh huỷ.
# MÁY CẮT ĐƯỢC = đã cắt XONG một lô trong 2 ngày — MỘT định nghĩa cho tho.xong (còn máy nhận lô trả về?) và dong_phim.co_tho_ngoai (có xếp cắt ngoài?).
# Không lấy "đã NHẬN việc" (bản đầu 17/12): HP nhận rồi trả mọi lô vẫn tính là máy sống → lô trả về chờ một máy không bao giờ cắt được.
MAY_CAT_SQL = "select coalesce(string_agg(distinct may, ' '), '') from etp.viec where loai = 'cat' and trang_thai = 'xong' and may is not null and xong > now() - interval '2 days'"
def con_may(hong, song, may):
    """hàm thuần: máy đã hỏng lô này (kể cả máy đang trả) · máy thợ đang sống → còn máy nào nhận được lô không"""
    return bool(set(song) - set(hong) - {may})

def xong(v, ket_qua, loi=None):
    kq = json.dumps(ket_qua, ensure_ascii=False).replace("$K$", "")
    yt = bool(re.search(r"(youtube\.com|youtu\.be)/", (v.get("du_lieu") or {}).get("url") or ""))   # phim YouTube: Mac nhận lại kể cả đã hỏng (tho.nhan)
    if loi and LK.ky_thuat(loi) is True and v["lan_thu"] < 3 and (yt or con_may((v.get("du_lieu") or {}).get("may_hong") or [], sql(MAY_CAT_SQL).split(), MAY)):   # lỗi kỹ thuật → về hàng chờ cho MÁY KHÁC: máy này ghi vào may_hong, nhan() không đưa lại cho nó
        # (07/11/2026: phim 92980 quá giờ 3 lần liền cùng trên HP, 45 phút mất trắng mỗi lần). Tối đa 3 lần thử ≤ số máy thợ (iMac, HP, VPS) → luôn còn máy nhận.
        sql(f"update etp.viec set trang_thai = 'cho', may = null, loi = $L${str(loi)[:300]}$L$, du_lieu = jsonb_set(coalesce(du_lieu, '{{}}'::jsonb) - 'nhip', '{{may_hong}}', coalesce(du_lieu->'may_hong', '[]'::jsonb) || to_jsonb('{MAY}'::text)) where id = {v['id']}"); return "tra_lai"
    # 'loi' khi KHÔNG có đoạn dùng được (07/11/2026: #270 #273 ra 0 đoạn, ket_qua chỉ chứa dòng lỗi mà vẫn ghi 'xong' → bảng máy thợ đếm như việc đạt)
    dat = any(x.get("file") and not x.get("loi") for x in ket_qua)
    sql(f"update etp.viec set trang_thai = '{'loi' if loi and not dat else 'xong'}', xong = now(), ket_qua = $K${kq}$K$::jsonb, loi = {('$L$' + str(loi)[:300] + '$L$') if loi else 'null'} where id = {v['id']}")
    return "xong"

def cat(v):
    d, cid, lo = v["du_lieu"], str(v["content_id"]), v["lo"]
    tm = os.path.join(N, cid); ra = os.path.join(C, "ra", lo, f"p-{cid}"); os.makedirs(ra, exist_ok=True)
    # luôn gọi tai-tap: tự dùng lại tập có sẵn, tải tập thiếu, đã dò hết (dấu tap-het) thì trả ngay — luật nằm MỘT chỗ ở tai-tap.da_het
    os.makedirs(tm, exist_ok=True); rt = subprocess.run(["python3", os.path.join(E, "tai-tap.py"), d.get("url", ""), tm, str(TAP_TOI_DA)], capture_output=True, text=True, timeout=1500)   # tải HẾT tập miễn phí (tai-tap dừng ở tập khoá đầu tiên)
    # phim NetShort không phải tiếng Anh mà chưa gắn được phụ đề (#1899, 27/11/2026) → KHÔNG cắt từ tập tiếng Anh trơn, kêu đúng câu tai-tap nói
    if rt.returncode and "phụ đề" in rt.stderr: return [], "tải tập: " + [x for x in rt.stderr.strip().splitlines() if "phụ đề" in x][-1][-250:]
    if not any(f.startswith("tap") and f.endswith(".mp4") for f in os.listdir(tm)): return [], "không tải được tập miễn phí"
    # thiếu poster thì cat-cuoi-lo đổ Errno 2 sau khi đã tốn công ghép phim (07/11/2026 VPS #270 #273) → dừng sớm, lỗi kỹ thuật → máy khác làm
    if not (os.path.exists(os.path.join(tm, "poster.jpg")) and os.path.getsize(os.path.join(tm, "poster.jpg")) > 2000): return [], "không tải được poster"
    tsv = os.path.join(ra, "lo.tsv"); open(tsv, "w").write(f"{cid}\t{d.get('locale', 'en')}\t{d.get('nguon', '')}\t{d.get('ten', '')}\t{d.get('url', '')}\n")
    # nice 10 cả ngày (anh 07/11/2026 "sửa đi"): trước ban ngày dùng taskpolicy -b → macOS dồn thợ cắt sang nhân tiết kiệm (nhân E) của chip M, một khung cắt 3–10 phút
    uu = ["nice", "-n", "10"]
    # cả nhóm tiến trình: quá giờ thì giết luôn cat-canh / ffmpeg con cháu (25/10/2026: 3 ffmpeg treo mồ côi 8 giờ sau khi thợ bỏ việc)
    pr = subprocess.Popen([*uu, "python3", os.path.join(E, "cat-cuoi-lo.py"), N, tsv, ra, "1", str(d.get("so_ban", 2))], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, start_new_session=True,
                          env={**os.environ, **({"ETP_KIEU": d["kieu"]} if d.get("kieu") else {}), **({"ETP_LOGO_CC2": "1"} if d.get("logo") else {}), **({"ETP_CAM_THEM": ",".join(str(g) for g in d["cam_them"])} if d.get("cam_them") else {})})   # giây người duyệt bảo cắt bỏ (topic 🔍 Duyệt creative)   # kieu=tap: mỗi tập một đoạn (dòng phim LT, anh 03/11/2026)
    try: pr.wait(timeout=tran_giay(d))   # trần theo số bản (tran_phut); trần cũ 3 giờ làm lô kẹt cả buổi (02/11/2026)
    except subprocess.TimeoutExpired:
        try: os.killpg(pr.pid, 9)
        except Exception: pass
        pr.wait(); qua_gio = True
    else: qua_gio = False
    lo_json = os.path.join(ra, "lo.json")
    kq = json.load(open(lo_json)) if os.path.exists(lo_json) else []
    if qua_gio:   # QUÁ GIỜ VẪN GIỮ ĐOẠN ĐÃ CẮT XONG (05/11/2026 dòng #51: 5/8 đoạn xong mà bỏ hết, báo 0 khung)
        kq = [x for x in kq if x.get("file") and os.path.exists(x["file"]) and os.path.getsize(x["file"]) > 50_000]
        if not kq: raise subprocess.TimeoutExpired(pr.args, 0)
    for x in kq: x.pop("moc_tap", None)
    if MAY != TRUNG_TAM:   # gửi đoạn cắt về máy trung tâm, đường tệp đổi sang đường trên iMac
        dich = f"/Users/htuan/.cache/ethopex/ra/{lo}/p-{cid}/"
        subprocess.run(["ssh", IMAC, f"mkdir -p '{dich}'"], check=True, timeout=60)
        subprocess.run(["rsync", "-a", ra + "/", f"{IMAC}:{dich}"], check=True, timeout=1800)
        for x in kq:
            if x.get("file"): x["file"] = dich + os.path.basename(x["file"])
        json.dump(kq, open(lo_json, "w"), ensure_ascii=False)
    ok = [x for x in kq if x.get("file") and not x.get("loi")]
    return kq, (None if ok else (" ".join(str(x.get("loi")) for x in kq)[:300] or "không ra đoạn nào"))

# DỌN MÁY THỢ (15/11/2026, VPS may-cao-vn đầy 92%: 15 GB nguon/ + ra/ tích từ 06/11, ~9 GB/ngày). Máy KHÁC iMac chỉ là chỗ cắt tạm: đoạn cắt đã rsync về
# iMac, tập phim tải lại được → xong việc (bất kể đạt / lỗi / trả lại) là xoá nguon/<phim> + ra/<lô>/p-<phim> của việc đó. iMac giữ nguyên (don-kho.py lo).
# DUNG = phim luồng khác trong tiến trình đang cắt → không xoá dưới chân nó. don_ton() lúc khởi động dọn phần sót (thợ bị giết, mã cũ), chừa thư mục mới hơn 3 giờ.
DUNG = {}; KHOA = threading.Lock()
def _xoa(d):
    import shutil; shutil.rmtree(d, ignore_errors=True)
    cha = os.path.dirname(d)
    if os.path.basename(os.path.dirname(cha)) == "ra":
        try: os.rmdir(cha)   # ra/<lô>/ rỗng thì bỏ luôn
        except OSError: pass
def don_viec(v):
    if MAY == TRUNG_TAM: return
    cid = str(v["content_id"])
    with KHOA:
        DUNG[cid] -= 1
        if DUNG[cid] > 0: return
        del DUNG[cid]
    _xoa(os.path.join(N, cid)); _xoa(os.path.join(C, "ra", v["lo"], f"p-{cid}"))
def moi_nhat(d):
    t = os.path.getmtime(d)
    for g, _, ts in os.walk(d):
        for f in ts:
            try: t = max(t, os.path.getmtime(os.path.join(g, f)))
            except OSError: pass
    return t
def don_ton(goc=C, gio=3):
    if MAY == TRUNG_TAM and goc == C: return 0, 0
    han = time.time() - gio * 3600; so = n = 0
    ds = [os.path.join(goc, "nguon", x) for x in (os.listdir(os.path.join(goc, "nguon")) if os.path.isdir(os.path.join(goc, "nguon")) else [])]
    r = os.path.join(goc, "ra")
    for lo in (os.listdir(r) if os.path.isdir(r) else []):
        if os.path.isdir(os.path.join(r, lo)): ds += [os.path.join(r, lo, x) for x in os.listdir(os.path.join(r, lo))]
    for d in ds:
        if os.path.isdir(d) and moi_nhat(d) < han:
            n += sum(os.path.getsize(os.path.join(g, f)) for g, _, ts in os.walk(d) for f in ts if os.path.isfile(os.path.join(g, f))); _xoa(d); so += 1
    return so, n
def tu_kiem():
    assert con_may([], ["Tuans-iMac", "may-cao-nha"], "may-cao-nha") and not con_may(["Tuans-iMac"], ["Tuans-iMac", "may-cao-nha"], "may-cao-nha")
    assert not con_may([], ["may-cao-nha"], "may-cao-nha") and con_may(["may-cao-vn"], ["Tuans-iMac", "may-cao-nha"], "may-cao-nha")
    import tempfile
    with tempfile.TemporaryDirectory() as g:
        cu = time.time() - 5 * 3600
        def tao(p, cu_=True):
            p = os.path.join(g, p); os.makedirs(os.path.dirname(p), exist_ok=True); open(p, "wb").write(b"x" * 10)
            for x in (p, os.path.dirname(p)):
                if cu_: os.utime(x, (cu, cu))
            return p
        a = tao("nguon/11/tap1.mp4"); b = tao("ra/dp1/p-11/c-1.mp4"); c = tao("nguon/12/tap1.mp4", False); e = tao("ra/dp2/p-12/c-1.mp4", False)
        assert don_ton(g) == (2, 20), "đếm sai"
        assert not os.path.exists(a) and not os.path.exists(b) and not os.path.isdir(os.path.join(g, "ra", "dp1")), "còn sót thư mục cũ"
        assert os.path.exists(c) and os.path.exists(e), "xoá nhầm việc đang chạy"
        assert don_ton(g) == (0, 0), "lần hai phải rỗng"
        assert don_ton(os.path.join(g, "khong-co")) == (0, 0), "thư mục không có phải im"
    print("tự kiểm 5/5")

def giu_nhip(vid, dung):
    """ghi nhịp sống mỗi phút tới khi việc xong (dung.set); mạng hỏng một nhịp thì bỏ qua — 10 nhịp liền mới bị coi là chết"""
    while not dung.wait(60):
        try: sql(f"update etp.viec set du_lieu = du_lieu || jsonb_build_object('nhip', now()) where id = {vid} and trang_thai = 'dang' and may = '{MAY}'")
        except Exception: pass

DANG = [0]   # số luồng trong tiến trình này đang làm việc
def tho(lo):
    n = 0
    while True:
        try: v = nhan(lo)
        except Exception as e: print("không nhận được việc:", e, flush=True); time.sleep(10); continue
        if not v:
            # HÀNG TRỐNG nhưng luồng khác còn đang làm → chờ chứ không thoát (25/10/2026: 12 việc lỗi được xếp lại hàng mà chỉ còn 1 luồng,
            # luồng kia đã thoát từ lúc hàng trống → 10 phim nằm chờ sau một việc treo). Mọi luồng đều rỗi mới thoát.
            if DANG[0] > 0: time.sleep(30); continue
            return n
        DANG[0] += 1
        with KHOA: DUNG[str(v["content_id"])] = DUNG.get(str(v["content_id"]), 0) + 1
        t0 = time.time(); dung = threading.Event(); threading.Thread(target=giu_nhip, args=(v["id"], dung), daemon=True).start()
        try: kq, loi = cat(v) if v["loai"] == "cat" else ([], f"loại việc lạ {v['loai']}")
        except Exception as e: kq, loi = [], f"{type(e).__name__}: {str(e)[:200]}"
        finally: dung.set()
        r = xong(v, kq, loi); n += 1; DANG[0] -= 1
        try: don_viec(v)
        except Exception as e: print(f"[{MAY}] dọn phim {v['content_id']} lỗi: {e}", flush=True)
        print(f"[{MAY}] #{v['id']} {v['loai']} phim {v['content_id']}: {r} · {sum(1 for x in kq if x.get('file') and not x.get('loi'))} đoạn · {time.time() - t0:.0f}s{(' · ' + str(loi)[:100]) if loi else ''}", flush=True)

if __name__ == "__main__":
    a = sys.argv[1:]; so = int(a[a.index("--so-tho") + 1]) if "--so-tho" in a else 2; lo = a[a.index("--lo") + 1] if "--lo" in a else None
    if "--tu-kiem" in a: tu_kiem(); sys.exit()
    try:
        so_d, n_d = don_ton()
        if so_d: print(f"[{MAY}] dọn tồn: {so_d} thư mục · {n_d / 1e9:.1f} GB", flush=True)
    except Exception as e: print("dọn tồn lỗi:", e, flush=True)
    try: quet_chet()
    except Exception as e: print("quét việc kẹt lỗi:", e, flush=True)
    with ThreadPoolExecutor(so) as ex: tong = sum(ex.map(lambda _: tho(lo), range(so)))
    print(f"[{MAY}] hết việc — đã làm {tong} việc" + ("" if DU_TIENG else " (máy thiếu ~/.venvs/whisper cho cổng tiếng gốc — không nhận việc cắt)"), flush=True)
