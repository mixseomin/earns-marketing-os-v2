#!/usr/bin/env python3
"""CỔNG THOẠI NHẠY CẢM cho creative cảnh thật (bài học 20/10/2026, anh: "phải học để rút kn lần sau"):
Meta từ chối #65717 (Number One 1136–1200s) + #65719 (1280–1352s) vì "Adult Sexual Exploitation — suggested sexual threat or violence".
Gốc: phụ đề in cứng của app gốc nói thẳng chuyện mua bán dâm / quan hệ ("banged", "prostitute yourself", "manwhore", "dirty prostitute
money", "sells himself") + đe doạ lột đồ trước đám đông ("Let's strip this fraud down"). Các đoạn cùng phim không có những chữ đó thì qua.
Máy duyệt Meta không nhất quán (đoạn có "gigolo" vẫn qua) → không trông may rủi: đoạn nào phụ đề dính từ dưới đây thì KHÔNG cắt.
Đọc phụ đề: mỗi giây một khung → doc-chu.swift (Vision macOS, 0đ) · Linux (box3): tesseract hai lượt (doc_linux).
Dùng:  kiem-thoai.py <video> <tu_giay> <den_giay>   → "THOAI OK" (mã 0) hoặc "THOAI CHAN: <giây> <câu>" (mã 2)
Tự kiểm: kiem-thoai.py --tu-kiem"""
import json, os, re, subprocess, sys, tempfile

D = os.path.dirname(os.path.abspath(__file__))
# EN + ES. Mỗi mẫu là một lớp nội dung Meta xếp vào "Adult Sexual Exploitation" / "Adult Sexual Solicitation".
CAM = [
    r"prostitut", r"\bman ?whore", r"\bwhore", r"\bhooker", r"\bslut", r"\bescort(s|ing)?\b", r"\bgigolo", r"\bgigoló",
    r"\bsex ?work", r"\bsells? (him|her)sel(f|ves)", r"\bsold (him|her)self", r"\bbang(ed|ing)? (out|her|him|you)|\bbanged\b",
    r"\brap(e|ed|ist)\b", r"\bmolest(ed|ing|er|ers|ation|s)?\b", r"\bgrop(e|ed|ing)\b",
    r"\bstrip\w*\b.{0,25}\b(down|naked|off|him|her|you|them|this)\b", r"\b(take|took) off (your|his|her) clothes", r"\bnaked\b",
    r"\bputa\b", r"\bputo\b", r"\bviol(ar|ación|ó|aron)\b", r"\bdesn[uú]d", r"\bacost(arte|arse|ó) con", r"\bvende su cuerpo",
]
# Nhóm BẠO LỰC / CHẾT CHÓC (Dol Dang 21/10/2026: "mấy từ 'dead',… cũng có thể bị meta quét") — chặn khi cắt đoạn MỚI, camp đang chạy không động
CAM += [r"\bdead\b", r"\bkill(s|ed|ing|er)?\b", r"\bmurder", r"\bsuicid", r"\bbehead", r"\bslaughter",
        r"\bmuert[oa]s?\b", r"\bmat(ar|aré|arte|arlo|arla|ó)\b", r"\basesin", r"\bsuicid"]
# Ám chỉ tình dục trong chữ QC / phụ đề (21/10/2026: QC spy "Basketball 1 vs 5" — omegaverse "drugged, triggering his heat… ruts";
# "The Godfather's Secret Lover" — "slept with … her boyfriend's father")
CAM += [r"\bdrugg(ed|ing)\b", r"\b(his|her|in) heat\b", r"\bruts\b", r"\bslept with\b", r"\bsleep(s|ing)? with\b", r"\bin (my|his|her|their) bed\b", r"\bseduc", r"\bone[- ]night stand"]
# CHỬI TỤC + ĐÁNH ĐẬP (21/10/2026 lô cắt cuối: phụ đề app gốc "who in the flying fuck are you?", "teach this bitch a lesson!", "Beat up that fat pig!"
# — Meta cấm ngôn từ tục tĩu trong QC; bạo lực thể xác cùng lớp với nhóm trên)
CAM += [r"\bf+u+c+k", r"\bshit", r"\bbitch", r"\bbastards?\b", r"\bass ?hole", r"\bmotherf", r"\bbeat(s|ing)? (\w+ ){0,2}up\b", r"\bstab(bed|bing|s)?\b",
        r"\bmierda", r"\bpendej", r"\bcabr[oó]n", r"\bperra\b", r"\bjoder\b", r"\bco[ñn]o\b", r"\bhijo de p"]
# CTA DỤ NHẤP (Support Ads 22/10/2026: "tránh không dùng những từ CTA dụ nhấp như Click, Tap… hoặc các icon, mũi tên") — chữ nút cũ
# "WATCH FREE · TAP LEARN MORE" / "TOCA MÁS INFORMACIÓN" in trên video bị chặn ở đây; nguồn mẫu: cta_qc.MAU_CTA
import importlib.util as _iu
_c = _iu.spec_from_file_location("cta_qc", os.path.join(D, "cta_qc.py")); CQ = _iu.module_from_spec(_c); _c.loader.exec_module(CQ)
CAM += [CQ.MAU_CTA.pattern]
# BÌNH PHẨM THÂN THỂ / GỢI DỤC (anh 22/10/2026 "câu thoại nhạy cảm thì làm méo giống TV": El gran y poderoso genio "Tu esposa tiene un cuerpazo")
CAM += [r"\bcuerpaz", r"\bqu[eé] cuerpo\b", r"\b(hot|nice|sexy) body\b", r"\bhorny\b", r"\bsexy\b"]
MAU = re.compile("|".join(CAM), re.I)

def mau_js():
    """luật thoại cấm dạng JS cho Worker chấm creative (anh 25/10/2026: một nguồn luật — danh sách CAM ở trên là gốc) → {thoai, thoai_hoa, cta…}"""
    t, th = CQ.tach_hoa("|".join(x for x in CAM if x != CQ.MAU_CTA.pattern))
    return {"thoai": t, "thoai_hoa": th, **CQ.mau_js()}

# LỚP FREE CỦA NHÀ (anh 09/11/2026 "Dựng free", theo Dol / Ethopex: chữ "Free" trên creative cho CPC rẻ hơn): nhãn + nút anh-tinh.py tự vẽ (anh-tinh.FREE) —
# gỡ ĐÚNG các câu này khỏi chữ đọc được trước khi soát; "Watch for free" / cụm giục gấp khác (lớp phủ in sẵn của QC app gốc) vẫn chặn như luật 22/10/2026; chữ FREE trần thì qua (anh 03/12/2026 #2024).
# + nút "WATCH FREE" / "VER GRATIS" của mẫu ảnh động logo + CC2 (dung-mau.py, lop-logo-cc2.py — anh 27/11/2026 "phải có phần chữ Free trong video"): 27/11/2026 thiếu ở đây
#   nên cổng chặn chính nút nhà vẽ (cho_len #34 "Ungrateful Daughter" 18 khung), creative anh đã duyệt không lên được
CHO_FREE = sorted({x for v in CQ.LOP_FREE.values() for x in v} | set(CQ.NUT_FREE.values()), key=len, reverse=True)   # nguồn chung cta_qc (không chép tay)
_MAU_CHO = re.compile(r"\s*\|?\s*(" + "|".join(re.escape(x) for x in CHO_FREE) + r")\s*\|?", re.I)
# HOA VĂN HAI BÊN NHÃN "All Episodes Released" (mẫu ảnh động logo vàng vẽ "–■ ALL EPISODES RELEASED ■–"): Vision đọc thành "→ … I" → cổng chặn "→" như mũi tên CTA,
# creative anh đã duyệt kẹt mãi ở Chờ lên (cho_len 105–107, 28/11/2026). Gỡ tối đa 3 ký tự không phải chữ/số (hoặc một "I/l/1" đứng một mình) DÍNH LIỀN nhãn —
# chỉ ở NHÃN, không ở nút: mũi tên cạnh nút "Watch For Free" vẫn là mũi tên chỉ trỏ, vẫn chặn.
_NHAN_FREE = sorted({v[0] for v in CQ.LOP_FREE.values()}, key=len, reverse=True)
# HOA VĂN RƠI SANG DÒNG TÊN PHIM (anh 05/12/2026 "chúng mày ko tự sửa với nhau hiện ra đây làm gì" — cho_len 394 / 409 / 416): Vision tách hoa văn bên phải nhãn thành
# "ALL EPISODES RELEASED | → 1995:4 | Picked Up a…" — mũi tên nằm SAU dấu ngăn nên mẫu cũ không gỡ, creative đã duyệt kẹt ở Chờ lên. Gỡ thêm hoa văn ngay sau "nhãn |"
# khi thứ đứng sau nó KHÔNG phải nút / lời kêu gọi (mũi tên trước "WATCH FREE", "Watch For Free", "Tap…" vẫn là mũi tên chỉ trỏ → vẫn chặn).
_SAU_HOA_VAN = "|".join(re.escape(x) for x in CHO_FREE) + r"|watch|ver\b|m[ií]ra|tap\b|toca|clic|learn|m[aá]s\b|download|descarga"
_MAU_NHAN = re.compile(r"\s*\|?\s*(?:[^\w\s|]{1,3}\s*)?(" + "|".join(re.escape(x) for x in _NHAN_FREE) + r")(?:\s*\|\s*[^\w\s|]{1,3}(?=\s*[^\s|])(?!\s*(?:" + _SAU_HOA_VAN + r"))|\s*[^\w\s|]{1,3}|\s+[Il1](?=\s*(?:\||$)))?\s*\|?", re.I)
# OCR ĐỌC SAI MỘT HAI CHỮ của chính câu Free nhà vẽ ("NATCH FREE" — cho_len 123 "Step Back", 28/11/2026: 24 khung đúng, 1 khung sai → cả bản kẹt).
# Đoạn chữ (tách theo "|") dài lệch ≤ 1 chữ VÀ giống câu Free nhà ≥ 85% (so chữ + số, bỏ cách / dấu) thì coi là câu đó. Đoạn có mũi tên KHÔNG gỡ (mũi tên cạnh nút vẫn chặn);
# đoạn dài hơn / có thêm chữ ("WATCH FREE · TAP LEARN MORE", "Watch for free for a limited time") giống thấp → vẫn chặn.
import difflib as _dl
_MUI_TEN = re.compile(r"[▼▲►◄▶◀↓↑→←⬇⬆➡⬅👇👆👉👈⏬🔽]")
_CHUAN = lambda x: re.sub(r"[\W_]+", "", x).upper()
_FREE_CHUAN = [_CHUAN(x) for x in CHO_FREE]
def _bo_gan_free(cau):
    giu = [d for d in cau.split("|") if not (d.strip() and not _MUI_TEN.search(d)
           and any(abs(len(_CHUAN(d)) - len(f)) <= 1 and _dl.SequenceMatcher(None, _CHUAN(d), f).ratio() >= 0.85 for f in _FREE_CHUAN))]
    return "|".join(giu)

def soat(cau, cho_free=False):
    """→ từ khớp đầu tiên hoặc None (thoại cấm · CTA dụ nhấp · lớp phủ CTA kích thích của QC app gốc — cta_qc.phu_kich_thich).
    cho_free: video có lớp Free của nhà (anh-tinh.py --free) → gỡ đúng câu nhãn / nút đó trước khi soát"""
    if cho_free: cau = _bo_gan_free(_MAU_CHO.sub(" | ", _MAU_NHAN.sub(" | ", cau or "")))
    m = MAU.search(cau or "")
    return m.group(0) if m else CQ.phu_kich_thich(cau)

def may_doc():
    """doc-chu.swift biên dịch MỘT lần thành ~/.cache/ethopex/doc-chu (dịch lại khi tệp nguồn mới hơn). 20/10/2026: chạy `swift doc-chu.swift`
    (thông dịch) 4 lượt song song thì treo nhau hơn 1 giờ ở khoá module cache → luôn dùng bản đã biên dịch."""
    src = os.path.join(D, "doc-chu.swift"); bin_ = os.path.expanduser("~/.cache/ethopex/doc-chu")
    if not os.path.exists(bin_) or os.path.getmtime(bin_) < os.path.getmtime(src):
        os.makedirs(os.path.dirname(bin_), exist_ok=True); tmp = bin_ + ".%d" % os.getpid()
        subprocess.run(["swiftc", "-O", src, "-o", tmp], check=True, capture_output=True, timeout=600); os.replace(tmp, bin_)
    return bin_

def bo_doc_san(video):
    """chữ đã đọc sẵn của một nguồn: {giây nguyên: chữ} ở <nguồn bỏ đuôi>.chu.json (doc-khung.py ghi — box3 cắt, iMac đọc bằng Vision, 23/10/2026)"""
    f = os.path.splitext(video)[0] + ".chu.json"
    try: return json.load(open(f)) if os.path.exists(f) and os.path.getmtime(f) >= os.path.getmtime(video) - 5 else None
    except Exception: return None

# ĐỌC CHỮ TRÊN LINUX (anh 31/10/2026 "sao vẫn có tiến trình dựng phim ffmpeg trên iMac" → chọn đưa dựng lên box3): tesseract eng+spa, HAI lượt mỗi khung
# — ngưỡng 185 (giữ chữ phụ đề trắng, nền thành trắng) + ảnh xám thô — rồi hợp chữ. Đo 31/10/2026 trên 5 phim box3 đã có bản Vision (<nguồn>.chu.json):
# một lượt xám thô bắt 45% từ Vision · ngưỡng 185 bắt 67–98% · hợp hai lượt 81–91%; giây bị cổng thoại chặn khớp Vision (xem tu_kiem_linux). ~0,22s/khung, 4 luồng.
NGUONG = (185, 0)
def _tess(anh):
    from PIL import Image, ImageFilter
    ra = []
    for ng in NGUONG:
        im = Image.open(anh).convert("L")
        if ng: im = im.point(lambda p: 0 if p > ng else 255).filter(ImageFilter.MedianFilter(3))
        f = f"{anh}.{ng}.png"; im.resize((im.width * 2, im.height * 2), Image.LANCZOS).save(f)
        r = subprocess.run(["tesseract", f, "-", "-l", "eng+spa", "--psm", "11", "--oem", "1"], capture_output=True, text=True, timeout=120, env={**os.environ, "OMP_THREAD_LIMIT": "1"})
        if r.returncode: raise RuntimeError(f"tesseract lỗi {r.stderr.strip()[-150:]}")
        ra += [l.strip() for l in r.stdout.splitlines() if len(l.strip()) > 2]
    return " | ".join(dict.fromkeys(ra))

def doc_linux(anhs):
    from concurrent.futures import ThreadPoolExecutor
    with ThreadPoolExecutor(int(os.environ.get("ETP_OCR_LUONG", "4"))) as ex: return list(ex.map(_tess, anhs))

def doc(video, tu, den):
    san = bo_doc_san(video)
    if san is not None:
        ks = [str(round(tu + i)) for i in range(max(1, int(-(-(den - tu) // 1))))]
        thieu = [k for k in ks if k not in san]
        if not thieu: return [(tu + i, san[k]) for i, k in enumerate(ks)]
    with tempfile.TemporaryDirectory(dir="/var/tmp" if sys.platform != "darwin" else None) as t:
        subprocess.run(["ffmpeg", "-v", "error", "-ss", str(tu), "-t", str(den - tu), "-i", video, "-vf", "fps=1,scale=540:-2", f"{t}/k%04d.png"], check=True)
        anh = [f"{t}/{a}" for a in sorted(os.listdir(t))]
        if sys.platform != "darwin": return [(tu + i, c) for i, c in enumerate(doc_linux(anh))]   # box3: không có Vision → tesseract
        # hạn theo số khung (03/11/2026: lô kiểu tập đọc cả phim 169553 = 2242 khung, hạn cứng 600s cắt ngang → lô ra 0 đoạn); ~0,5s/khung, tối thiểu 600s
        # LỖI ĐỌC CHỮ PHẢI ĐỌC ĐƯỢC (15/11/2026 #1608): CalledProcessError / TimeoutExpired in nguyên lệnh = hàng trăm đường dẫn khung, người gọi cắt đuôi 300 ký tự
        # → chỉ còn tên ảnh, mất câu lỗi thật của doc-chu (stderr). Gói lại: số khung + mã thoát + đuôi stderr; giữ chữ "Timeout" để loi_ky_thuat coi là kỹ thuật
        han = max(600, int(0.6 * len(anh)) + 300)   # +300 s: doc-chu đợi ANE ấm tới 3 phút
        try: r = subprocess.run([may_doc()] + anh, capture_output=True, text=True, check=True, timeout=han)
        except subprocess.TimeoutExpired: raise RuntimeError(f"đọc chữ Vision Timeout sau {han}s ({len(anh)} khung, giây {tu:.0f}–{den:.0f})") from None
        except subprocess.CalledProcessError as e: raise RuntimeError(f"đọc chữ Vision lỗi mã {e.returncode} ({len(anh)} khung, giây {tu:.0f}–{den:.0f}): {re.sub(r'/[^ ]*/', '', (e.stderr or '').strip())[-200:] or 'không có stderr'}") from None
        return [(tu + i, json.loads(l)["chu"]) for i, l in enumerate(r.stdout.splitlines())]


def tu_kiem():
    chan = ["Lord knows how many old grannies you banged out there.", "You really thought you could just run off and prostitute yourself,",
            "is that you're a *** manwhore!", "How could you afford them if not with your dirty prostitute money?", "from those old women he sells himself to.",
            "Let's strip this fraud down and donate his gear to the church!", "Everyone knows he got locked up for doing sex work for old hags.",
            "Malik— you're just a cheap gigolo.", "¡Eres una puta!", "Quítale la ropa, desnúdalo", "You're dead to me!", "I'll kill you", "Lo voy a matar", "Zane quits but is drugged, triggering his heat.", "she slept with the man who rules the underworld", "As ruts near, they obsess over him.", "Ponle un dedo encima y estás muerto."]
    chan += ["WATCH FREE · TAP LEARN MORE", "MÍRALA GRATIS · TOCA MÁS INFORMACIÓN", "Tap to watch more episodes!", "Click the link below", "Watch now 👇",
             "Click.", "Tap", "click", "WATCH NOW", "WATCH NOW!", "Watch More Now!", "Watch The Heiress for Free Now.", "for free now.",
             "VER AHORA", "¡VER AHORA!", "¡Mira más ahora!", "¡Mira La Heredera gratis ahora!", "Clic aquí"]
    chan += ["00:43 Limited time offer", "11:30 Watch for free for a limited time", "Download now", "Continue Watching"]
    # anh 03/12/2026 góp ý etp2 #2024 "Ko được chặn key này !!" — chữ FREE / GRATIS đứng riêng (nút nhà, OCR đọc lẻ một khung) không còn bị cổng chặn
    qua_free = ["FREE", "Gratis", "X | FREE", "X | STREAM FREE", "X | FREE TODAY", "ALL EPISODES RELEASED | Ungrateful Daughter | WATCH FREE", "X | NATCH FREE", "GET OUT OF MY | BUGATTI | FREE"]
    qua_cta = ["parents are like. | WÂTCH FREE • LEARN MORE", "WATCH FREE • LEARN MORÉ", "Little girl | WATCH FREE • LEARN MORE", "WATCH FREE - LEARN MORE", "MIRALA GRATIS • MAS INFORMACION", "WATCH FREE · LEARN MORE", "MÍRALA GRATIS · MÁS INFORMACIÓN", "WHAT HAPPENS NEXT? | WATCH FREE · LEARN MORE", "You're free to go.", "Ella es libre y gratis no hay nada.", "Minker taP the people closest to you.", "Ahora te toca a ti.", "No me presiones.", "He tapped the glass.",
               "Full series now available", "Where are you now?", "Ahora mismo voy.", "All episodes are available.", "Todos los episodios ya disponibles."]
    chan += ["Tu esposa tiene un cuerpazo.", "bunch of horny bastards like you!"]
    chan += ["By the way, who in the flying fuck are you?", "Neil, get over here and teach this bitch a lesson!", "Beat up that fat pig!", "¡Eres una perra!", "Qué mierda"]
    qua = ["You've humiliated this whole town!", "Kneel before the Lord and beg forgiveness for your sins!", "The top pick in the mba Draft Combine",
           "His clothes are drenched in sin!", "stripped of his title", "No money, no help, no nothing.", "¿De verdad me acabas de golpear?",
           "sé que estás molesto.", "deadline is tomorrow", "Matarazzo", "skilled player", "the heat of the game", "stuck in a rut", "go to bed early", "Your stepbrother is a bully", "beautiful assessment", "a classic passage", "Watch Mr. Bastardo", "the beat goes on", "Hitchcock"] + qua_cta + qua_free
    for c in chan: assert soat(c), "phải chặn: " + c
    for c in qua: assert not soat(c), "không được chặn: %s (khớp %s)" % (c, soat(c))
    # lớp Free của nhà: qua khi bật cho_free, chặn khi không; cụm giục gấp có chữ Free vẫn chặn kể cả khi bật (chữ FREE trần thì qua — #2024)
    assert soat("All Episodes Released | VENGEANCE | OF THE | DRAGON PRINCESS | Watch For Free"), "lớp Free không cờ phải chặn"
    for c in ("All Episodes Released | VENGEANCE | OF THE | DRAGON PRINCESS | Watch For Free", "Todos los episodios ya disponibles | LA HEREDERA | Míralo gratis"):
        assert not soat(c, True), "lớp Free nhà phải qua: %s (khớp %s)" % (c, soat(c, True))
    for c in ("11:30 Watch for free for a limited time", "All Episodes Released | WATCH FREE · TAP LEARN MORE"): assert soat(c, True), "cụm giục gấp / CTA dụ nhấp vẫn chặn: " + c
    for c in qua_free: assert not soat(c, True), "chữ FREE không được chặn (#2024): %s (khớp %s)" % (c, soat(c, True))
    for c in ("ALL EPISODES RELEASED | Shattering the Scheme of | Ungrateful Daughter | WATCH FREE", "Todos los episodios ya disponibles | LA HEREDERA | VER GRATIS"):   # nút mẫu ảnh động logo / CC2
        assert not soat(c, True), "nút Free nhà phải qua: %s (khớp %s)" % (c, soat(c, True))
    # hoa văn nhãn mẫu ảnh động logo (cho_len 105–107, 28/11/2026): OCR "→ ALL EPISODES RELEASED I" qua khi có cờ; mũi tên cạnh NÚT / chữ khác vẫn chặn
    for c in ("→ ALL EPISODES RELEASED I | MY SISTER IS THE | WARLORD QUEEN | WATCH MORE", "-■ ALL EPISODES RELEASED ■- | X | WATCH FREE", "→ Todos los episodios ya disponibles ← | X"):
        assert not soat(c, True), "hoa văn nhãn Free nhà phải qua: %s (khớp %s)" % (c, soat(c, True))
    for c in ("→ ALL EPISODES RELEASED I | X | → WATCH FREE", "ALL EPISODES RELEASED | WATCH MORE →", "→ X | ALL EPISODES RELEASED"): assert soat(c, True), "mũi tên ngoài nhãn vẫn chặn: " + c
    assert soat("→ ALL EPISODES RELEASED I | X"), "không cờ --free thì hoa văn vẫn chặn"
    # hoa văn rơi sang dòng tên phim (cho_len 394 / 409 / 416, 05/12/2026): qua khi có cờ; mũi tên ngay trước nút / lời kêu gọi vẫn chặn
    for c in ("ALL EPISODES RELEASED | → 1995:4 | Picked Up a | BILLONARE HUSBAND | Son Christmas Eves | WATCH FREE", "ALL EPISODES RELEASED | →A Understand Animals, | I Saved My Aquarium's | WATCH FREE", "Todos los episodios ya disponibles | → X | VER GRATIS"):
        assert not soat(c, True), "hoa văn rơi sang tên phim phải qua: %s (khớp %s)" % (c, soat(c, True))
    for c in ("ALL EPISODES RELEASED | → WATCH FREE", "ALL EPISODES RELEASED | → Watch For Free", "ALL EPISODES RELEASED | X | → WATCH FREE", "ALL EPISODES RELEASED | → Download now", "ALL EPISODES RELEASED | →"): assert soat(c, True), "mũi tên trước nút vẫn chặn: " + c
    assert soat("ALL EPISODES RELEASED | → 1995:4 | X"), "không cờ --free thì hoa văn rơi dòng vẫn chặn"
    # OCR sai một hai chữ của câu Free nhà (cho_len 123, 28/11/2026): qua khi có cờ; thêm chữ / mũi tên / không cờ vẫn chặn
    for c in ("ALL EPISODES RELEASED | Step Back! | That Homeless | Man Is Not to be Messed with | NATCH FREE", "ALL EPISODES RELEASFD | X | WATCH FRFE", "X | VER GRATlS"):
        assert not soat(c, True), "câu Free nhà OCR lệch phải qua: %s (khớp %s)" % (c, soat(c, True))
    for c in ("X | NATCH FREE →", "X | → NATCH FREE", "X | NATCH FREE · TAP LEARN MORE"): assert soat(c, True), "có mũi tên / chữ chạm vẫn chặn: " + c
    # mọi chữ nút Free trong thư viện mẫu (etp2 etp-mau-cr.json thu_vien.nut.chu — dung-mau.cta chọn từ đây) phải qua cổng khi có cờ --free
    sys.path.insert(0, os.path.join(D, "..", "..", "..", "etp")); from goc_etp2 import tep as _t
    nut = [y.strip() for v in json.load(open(_t("src", "lib", "etp-mau-cr.json"), encoding="utf-8"))["thu_vien"]["nut"]["chu"].values() for y in v]   # nguyên chữ nút (nút đôi "· LEARN MORE" gỡ bằng NUT_CHUAN)
    for c in [y for y in nut if re.search(r"\bfree\b|\bgratis\b", y, re.I)]: assert not soat("Ungrateful Daughter | " + c, True), "nút sổ mẫu bị cổng chặn: %s (khớp %s)" % (c, soat("x | " + c, True))
    print("tự kiểm: %d/%d đạt" % (len(chan) + len(qua), len(chan) + len(qua)))

if __name__ == "__main__":
    if "--tu-kiem" in sys.argv: tu_kiem(); sys.exit(0)
    video, tu, den = sys.argv[1], float(sys.argv[2]), float(sys.argv[3]); cf = "--free" in sys.argv
    loi = [(g, c, soat(c, cf)) for g, c in doc(video, tu, den) if soat(c, cf)]
    for g, c, k in loi: print("THOAI CHAN: %ds «%s» (từ: %s)" % (g, c[:120], k))
    # nhãn nói đúng thứ chặn: đây là CỔNG CHỮ CỦA NHÀ (danh sách CAM + CTA), không phải Meta từ chối (27/11/2026 anh đọc "(Meta: …)" tưởng Meta chặn)
    print("THOAI OK" if not loi else "THOAI CHAN: %d khung — đoạn %s–%ss không cắt (cổng chữ nhà chặn từ: %s)" % (len(loi), tu, den, ", ".join(dict.fromkeys(k for _, _, k in loi))[:80]))
    sys.exit(2 if loi else 0)
