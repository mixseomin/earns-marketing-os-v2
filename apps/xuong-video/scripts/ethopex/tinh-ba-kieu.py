#!/usr/bin/env python3
"""BA KIỂU CREATIVE TĨNH MỚI — MẪU (anh 08/11/2026: "xem còn kiểu nào hay và ấn tượng giống ảnh tĩnh … làm trên phim khác mà đội đang lãi đi").
Dùng lại máy ảnh tĩnh (anh-tinh.py: tải 3 tập, khung AI chọn, tên phim từ poster, giọng, HD):
  tom_tat — video ảnh tĩnh như thường + CHỮ QC tóm tắt 3–4 câu kết bằng mốc xoay chuyển (kiểu Dramawave chạy 46 ngày trên spy)
  poster  — POSTER ĐỘNG: poster gốc của phim (đã vẽ để bán) phủ kín 9:16 (nền là chính poster làm mờ), phóng chậm + giọng
  slideshow — SLIDESHOW (dạng camp của Đội): poster + 4–7 khung chân dung đổi ~2 giây, mỗi khung một câu tóm tắt + giọng kể
  cau_soc — CÂU THOẠI SỐC: khung cảm xúc mạnh nhất + một câu thoại nguyên văn gắt nhất (phụ đề đọc từ tập) in to + giọng đọc đúng câu đó rồi câu mời xem
Chữ AI viết ở box3 (chu-qc-anh-tinh.py, ckey). Dùng (iMac): python3 tinh-ba-kieu.py <content_id> [--kieu tom_tat,poster,cau_soc] [--ban N] [--xem = chỉ dựng, không nạp]  → ~/.cache/ethopex/anh-tinh/<id>/tinh-tom-tat.mp4 · poster-dong.mp4 · cau-thoai-soc.mp4 (chỉ dựng, không nạp)"""
import importlib.util, json, os, re, subprocess, sys
import shlex
# TÊN CỐ ĐỊNH (anh 08/11/2026 "phải đặt tên cho rõ ràng phân biệt về sau") — dạng ghi vào etp.creative.dang + tên camp mang mã
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "..", "etp")); import so_dang as DG   # SỔ DẠNG một nơi (etp-dang.json)
KIEU = {k: (x["dang"], x["dong"]) for k, x in DG.KIEU.items() if x.get("tinh")}   # kiểu → (dạng, mã dòng)
from PIL import Image, ImageDraw, ImageFilter, ImageFont

D = os.path.dirname(os.path.abspath(__file__))
_s = importlib.util.spec_from_file_location("at", os.path.join(D, "anh-tinh.py")); AT = importlib.util.module_from_spec(_s); _s.loader.exec_module(AT)
_t = importlib.util.spec_from_file_location("tt", os.path.join(D, "tai-tap.py")); TT = importlib.util.module_from_spec(_t); _t.loader.exec_module(TT)
W, H = AT.W, AT.H

def thoai(tm):
    """phụ đề đọc được trên các khung đã trích (anh-tinh.khung) — mỗi dòng chữ dài ≥ 12 ký tự, không trùng"""
    kd = os.path.join(tm, "khung"); fs = sorted(os.path.join(kd, f) for f in os.listdir(kd) if f.endswith(".jpg"))[::2]
    # CHỈ PHỤ ĐỀ THẬT (20/11/2026: American Sniper lấy "SPECIAL FORCES DE OPPRESSO LIBER" — chữ trên phù hiệu áo — làm câu thoại sốc): phụ đề nằm GIỮA ngang, ở 58%+ chiều cao,
    # và đổi theo câu nói; chữ cảnh vật (phù hiệu, biển hiệu, nhãn nền tảng) lệch tâm hoặc đứng nguyên qua nhiều khung → bỏ dòng lệch tâm quá 20% và dòng lặp ở ≥ 5 khung
    ra, dem = [], {}
    for i in range(0, len(fs), 200):
        for l in subprocess.run([AT.may_doc(), *fs[i:i + 200]], capture_output=True, text=True, timeout=900).stdout.splitlines():
            thay = {}   # giữ thứ tự dòng trong khung (phụ đề hai dòng)
            for k in json.loads(l).get("khung") or []:
                t = re.sub(r"\s+", " ", k[0]).strip()
                if len(t) >= 12 and k[2] > 0.58 and abs(k[1] + k[3] / 2 - 0.5) <= 0.20: thay[t] = 1
            for t in thay:
                dem[t] = dem.get(t, 0) + 1
                if t not in ra: ra.append(t)
    return [t for t in ra if dem[t] < 5]

mo_ta = TT.mo_ta   # tóm tắt thật của phim — hàm nằm ở tai-tap.py (dùng chung với anh-tinh.py)

def giong_cau(cid, lang, cau, kieu, tm):
    """giọng đọc một câu tuỳ ý — cùng đường ckey của anh-tinh.doc_giong, giữ thẻ cách đọc đầu mẫu của kiểu"""
    v, mau = AT.KIEU_GIONG[kieu]; return AT.doc_giong(cid, lang, v, mau.split("{a}")[0] + cau, tm)

def poster_dong(tm, ra_nen, nen_khung=None):
    """poster 3:4 → 9:16: nền = poster phóng kín + mờ + tối nhẹ, poster rõ nét đặt giữa, rộng trọn khung"""
    p = Image.open(os.path.join(tm, "poster.jpg")).convert("RGB"); s = max(W / p.width, H / p.height)
    nen = p.resize((round(p.width * s), round(p.height * s)), Image.LANCZOS); x, y = (nen.width - W) // 2, (nen.height - H) // 2
    nen = nen.crop((x, y, x + W, y + H)).filter(ImageFilter.GaussianBlur(28)).point(lambda v: int(v * 0.55))
    if nen_khung:   # bản PO.1 thứ hai của cùng phim (20/11/2026: bản 2 và 3 trùng ảnh): nền sau poster = CẢNH PHIM của bản đó (mờ, tối) thay cho poster phóng mờ
        nen = _phu(Image.open(nen_khung).convert("RGB"), W, H, 0.5, 0.4).filter(ImageFilter.GaussianBlur(14)).point(lambda v: int(v * 0.6))
    rq = round(W * (0.86 if AT.CO_FREE else 1)); q = p.resize((rq, round(p.height * rq / p.width)), Image.LANCZOS).filter(ImageFilter.UnsharpMask(radius=2, percent=50, threshold=2))
    # lớp Free: poster thu 86%, đặt dưới nhãn tím (y ≈ 12% H) để đáy poster (tên phim) nằm trên nút xanh — nút không đè tên (09/11/2026)
    nen.paste(q, ((W - q.width) // 2, round(H * 0.12) if AT.CO_FREE else (H - q.height) // 2)); nen.save(ra_nen); return ra_nen

def chu_tinh(lop, lang, day=None):
    """LUẬT CHUNG DẠNG TĨNH: mọi lớp chữ đứng yên đi qua đây → lớp Free (AT.lop_free: nhãn "All Episodes Released" + nút "Watch For Free") khi bật (mặc định; --khong-free tắt)"""
    return AT.lop_free(lop, lang, day) if AT.CO_FREE else lop

def lop_cau(cau, tm, ra, mat_day, lang="en"):
    """câu thoại sốc: chữ trắng đậm trong ngoặc kép, viền đen, đặt dưới mặt; tên phim từ poster (nếu có) nhỏ bên dưới"""
    f, c = None, 96
    while True:
        f = ImageFont.truetype("/System/Library/Fonts/Supplemental/Arial Black.ttf", c); dong, cur = [], ""
        for w_ in f"“{cau}”".split():
            thu = f"{cur} {w_}".strip()
            if cur and f.getlength(thu) > W - 120: dong.append(cur); cur = w_
            else: cur = thu
        dong.append(cur)
        if len(dong) <= 4 or c <= 56: break
        c -= 6
    lh = int(c * 1.18); cao = lh * len(dong); y = int(min(max(H * 0.60 - cao / 2, mat_day + 50), H * (0.62 if AT.CO_FREE else 0.70) - cao)); day = y + cao   # có lớp Free: chừa chỗ tên + nút
    lop = Image.new("RGBA", (W, H)); d = ImageDraw.Draw(lop)
    for i, x in enumerate(dong):
        d.text(((W - f.getlength(x)) / 2, y + i * lh), x, font=f, fill=(255, 255, 255, 255), stroke_width=8, stroke_fill=(0, 0, 0, 255))
    tp = os.path.join(tm, "ten-poster.png")
    if os.path.exists(tp):
        # tên LUÔN dưới câu (09/11/2026: tên cao đè dòng cuối câu thoại): đáy tên ≤ day_max; chỗ trống dưới câu < 5% H thì đẩy câu lên, tên giữ ≥ 8% H
        day_max = int(H * (0.72 if AT.CO_FREE else 0.80)); cao_t = min(H * 0.11, day_max - (y + cao + 30))
        if cao_t < H * 0.05:
            cao_t = H * 0.08; lui = int(y + cao + 30 + cao_t - day_max); y -= lui
            lop = Image.new("RGBA", (W, H)); d = ImageDraw.Draw(lop)
            for i, x in enumerate(dong): d.text(((W - f.getlength(x)) / 2, y + i * lh), x, font=f, fill=(255, 255, 255, 255), stroke_width=8, stroke_fill=(0, 0, 0, 255))
        t_ = Image.open(tp); s_ = min(W * 0.62 / t_.width, cao_t / t_.height); t_ = t_.resize((round(t_.width * s_), round(t_.height * s_)), Image.LANCZOS)
        yt = y + cao + 30; lop.paste(t_, ((W - t_.width) // 2, yt), t_); day = yt + t_.height
    chu_tinh(lop, lang, day).save(ra); return ra

# SLIDESHOW (anh 30/11/2026 "Kiểu slideshare của tao đâu … dạng creative mới mà Đội đang dùng hiệu quả"): khung mẫu đo từ camp "Slideshow - …" của Đội (creative 114476,
# Ungrateful Daughter #211201 ROI +85%): 18 giây · poster phim mở đầu · rồi các khung chân dung đổi mỗi ~1,5–2,5 giây · mỗi khung MỘT câu kể chữ trắng dưới mặt · giọng kể · nút Watch Free.
# Câu = bản tóm tắt AI của đường chữ có sẵn (chu-qc-anh-tinh.py, như ATT) tách câu — không tự viết chữ. Khung = khung phim AI xếp hạng đã xoá phụ đề (AT.anh), mỗi câu một khung khác.
NOI_SS = {"and", "but", "only", "when", "while", "until", "as", "to", "that", "who", "because", "then", "y", "pero", "cuando", "que", "para", "hasta"}
DINH_SS = {"a", "an", "the", "her", "his", "my", "their", "your", "of", "for", "in", "on", "at", "with", "from", "el", "la", "los", "las", "un", "una", "de", "su", "sus", "en", "con"}   # chữ không được đứng CUỐI cụm
def cau_ss(doan, tran=40):
    """tóm tắt 3–4 câu → CỤM NGẮN 2–7 từ, mỗi khung một cụm (mẫu Đội: 'My own daughter' / 'just to make room for her in-laws', ~1,5 giây một khung).
    Tách ở dấu câu trước; cụm còn dài thì cắt ở chữ nối (and / when / only…) gần giữa nhất, không thì ở khoảng trắng gần giữa — đến khi ≤ tran ký tự."""
    def cat(s):
        s = s.strip()
        if len(s) <= tran: return [s] if s else []
        w = s.split(); giua = len(s) / 2; tot, i_tot = None, None
        for i in range(1, len(w)):
            vt = len(" ".join(w[:i])); diem = abs(vt - giua) - (12 if w[i].lower().strip(",") in NOI_SS or w[i - 1].endswith((",", "—", ";", ":")) else 0) + (40 if w[i - 1].lower() in DINH_SS or w[i - 1].lower() in NOI_SS else 0)
            if tot is None or diem < tot: tot, i_tot = diem, i
        return cat(" ".join(w[:i_tot])) + cat(" ".join(w[i_tot:]))
    ra = []
    for s in re.split(r"(?<=[.!?…])\s+|(?<=[,;:])\s+|\s*—\s*", doan):
        ra += cat(s)
    gop = []
    for x in (x for x in ra if x):
        if gop and len(gop[-1]) < 12 and len(gop[-1]) + len(x) < tran + 12: gop[-1] += " " + x   # "Instead," đứng một mình → gộp cụm sau
        else: gop.append(x)
    return gop[:12]

def khung_ss(uvk, n, b=0):
    """n khung KHÁC CẢNH, đi THEO DÒNG PHIM (mẫu Đội: mỗi khung một người / một cảnh, xếp theo truyện). Thứ hạng AI xếp nhân vật chính lên đầu nên lấy
    theo hạng thì ra n cận mặt một người (thử #200298 30/11/2026) → giữ nửa khung điểm cao (tối thiểu 2n), xếp theo tập + giây, rải đều; bản b lệch nửa bước."""
    if len(uvk) <= n: return [uvk[i % len(uvk)] for i in range(n)]
    tot = sorted(uvk, key=lambda k_: -float(k_.get("diem") or 0))[:max(2 * n, len(uvk) // 2)]
    tot.sort(key=lambda k_: (str(k_["tap"]), k_["so"])); buoc = len(tot) / n
    return [tot[min(len(tot) - 1, int(i * buoc + (b % 2) * buoc / 2))] for i in range(n)]

def lop_ss(cau, k, lang, ra):
    """một câu thoại: chữ trắng đậm viền đen ≤ 2 dòng, đặt dưới mặt; *từ đắt* (AI đánh dấu) tô vàng = điểm nhấn
    (anh 30/11/2026: "chữ kiểu text không liên quan, không có điểm nhấn"). Thân không nút, CTA là thẻ cuối AD (cta-logo.py)"""
    tu, nhan = [], False
    for w_ in cau.split():   # (từ, có nhấn) — dấu * có thể ôm một cụm nhiều từ
        bat = w_.startswith("*"); nhan = nhan or bat; tu.append((w_.strip("*"), nhan))
        if w_.rstrip(".,!?…\"'").endswith("*"): nhan = False
    if not any(n for _, n in tu) and tu:   # AI không đánh dấu → máy chọn: con số / tiền trước, rồi từ nặng nghĩa dài nhất (không nhấn hư từ cuối câu)
        tro = {"the", "and", "for", "you", "your", "this", "that", "with", "have", "just", "all", "was", "wasn't", "were", "will", "been", "from", "what", "they", "them", "her", "his", "she", "him", "but", "are", "not", "our", "una", "para", "que", "con", "los", "las", "por", "esta", "este"}
        tr = lambda w: w.strip(".,!?…\"'").lower()
        ung = [i for i, (w, _) in enumerate(tu) if any(ch.isdigit() for ch in w) or "$" in w] or sorted((i for i, (w, _) in enumerate(tu) if tr(w) not in tro), key=lambda i: -len(tr(tu[i][0])))[:1] or [len(tu) - 1]
        for i in ung[:2]: tu[i] = (tu[i][0], True)
        if ung and any(ch.isdigit() for ch in tu[ung[0]][0]) and ung[0] + 1 < len(tu) and tr(tu[ung[0] + 1][0]) in ("dollars", "dólares", "million", "thousand"): tu[ung[0] + 1] = (tu[ung[0] + 1][0], True)
    c = 84
    while True:
        f = ImageFont.truetype("/System/Library/Fonts/Supplemental/Arial Bold.ttf", c); sp = f.getlength(" "); dong, cur = [], []
        for x in tu:
            if cur and sum(f.getlength(a) for a, _ in cur + [x]) + sp * len(cur) > W - 150: dong.append(cur); cur = [x]
            else: cur.append(x)
        dong.append(cur)
        if len(dong) <= (2 if c > 70 else 3) or c <= 64: break   # câu dài: xuống 3 dòng, không thu chữ nhỏ tới khó đọc
        c -= 6
    lh = int(c * 1.22); cao = lh * len(dong); m = k.get("mat") or [0, 0.2, 0, 0.3]
    y = int(min(max((m[1] + m[3]) * H + 40, H * 0.56), H * 0.70 - cao))
    lop = Image.new("RGBA", (W, H)); d = ImageDraw.Draw(lop)
    for i, dg in enumerate(dong):
        x = (W - (sum(f.getlength(a) for a, _ in dg) + sp * (len(dg) - 1))) / 2
        for a, n in dg:
            d.text((x, y + i * lh), a, font=f, fill=(255, 214, 0, 255) if n else (255, 255, 255, 255), stroke_width=7, stroke_fill=(0, 0, 0, 255)); x += f.getlength(a) + sp
    lop.save(ra); return ra

def bo_mep_ss(nen):
    """bỏ dải 8% trên cùng (viền logo vàng còn sót sau bước xoá logo, thử #200298) → phóng lại kín 1080×1920"""
    im = Image.open(nen).convert("RGB"); c = round(H * 0.08); im = im.crop((round(W * 0.04), c, W - round(W * 0.04), H)); return im.resize((W, H), Image.LANCZOS)

def ghep_ss(anh, giay, mp3, ra):
    """các ảnh 1080×1920 (mỗi ảnh một khoảng giây) nối liền + phóng rất nhẹ từng khung + giọng → mp4
    mp3 = [(tệp, giây bắt đầu)]: mỗi câu giọng đặt đúng lúc khung của nó hiện (khớp chữ ↔ giọng)"""
    vao, loc = [], []
    for i, (a, g) in enumerate(zip(anh, giay)):
        n = max(2, int(g * 30)); vao += ["-loop", "1", "-t", f"{g:.2f}", "-i", a]
        loc.append(f"[{i}:v]scale={W * 2}:{H * 2}:flags=lanczos,zoompan=z='1+0.04*on/{n}':x='iw/2-iw/zoom/2':y='ih/2-ih/zoom/2':d=1:s={W}x{H}:fps=30,setsar=1,trim=end_frame={n}[v{i}]")
    L = sum(giay); n_ = len(anh)
    am = []
    for j, (f_, t0) in enumerate(mp3): vao += ["-i", f_]; am.append(f"[{n_ + j}:a]aresample=44100,adelay={int(t0 * 1000)}|{int(t0 * 1000)}[a{j}]")
    r = AT.sh("ffmpeg", "-v", "error", "-y", *vao, "-filter_complex", ";".join(loc + am) + ";" + "".join(f"[v{i}]" for i in range(n_)) + f"concat=n={n_}:v=1:a=0[v];"
              + "".join(f"[a{j}]" for j in range(len(mp3))) + f"amix=inputs={len(mp3)}:normalize=0:duration=longest,apad[a]",
              "-map", "[v]", "-map", "[a]", "-t", f"{L:.2f}", *AT.MA_HOA, ra)
    if r.returncode != 0: raise RuntimeError(f"ffmpeg: {r.stderr[-300:]}")
    return round(L, 1)

def cta_ad(than, cid, khung, ra, b=0):
    """nối THẺ CUỐI CHUẨN AD (cta-logo.py, venv poster-mau) sau thân → giây; ₫ thẻ cuối cộng vào _VND_AI[ra].
    khung = các cảnh sạch của thân, cuối trước — cta-logo tự thử lần lượt tới khung đặt được logo + nút không che mặt."""
    r = AT.sh(os.path.expanduser("~/.venvs/poster-mau/bin/python"), os.path.join(os.path.dirname(os.path.abspath(__file__)), "cta-logo.py"), than, str(cid), ",".join(khung), ra, "--so-cau", str(b), han=1800)
    dong = [x for x in (r.stdout or "").splitlines() if x.startswith("CTA_LOGO: ")]
    if r.returncode != 0 or not dong: raise RuntimeError(f"thẻ cuối AD: {((r.stderr or '') + (r.stdout or ''))[-300:]}")
    j = json.loads(dong[-1][10:]); _VND_AI[ra] = int(j.get("vnd") or 0); return round(j["giay"], 1)

def nap(cid, lang, f, dang, ghi, vnd, chu_dau=None):
    """một bản → thư viện etp (box3 thu-vien-them --them, mỗi bản một dòng) → id dòng thư viện"""
    xa = f"/var/tmp/anh-tinh/{cid}"; AT.sh("ssh", AT.B, f"mkdir -p {xa}"); AT.sh("rsync", "-a", f, f"{AT.B}:{xa}/", han=900)
    them = ""
    if chu_dau:
        t = f + ".chu.txt"; open(t, "w").write(chu_dau); AT.sh("scp", "-q", t, f"{AT.B}:{xa}/{os.path.basename(t)}"); them = f" --chu-dau-tep={xa}/{os.path.basename(t)}"
    free0 = AT.CO_FREE; AT.CO_FREE = free0 and not dang.lower().startswith('slideshow')   # SS không lớp Free (thẻ cuối AD)
    r = AT.sh("ssh", AT.B, f"{AT.XV} scripts/ethopex/thu-vien-them.mts 0 {xa}/{os.path.basename(f)} --content={cid} --dang='{dang}' --nguon=tinh_ba_kieu --lang={lang} --chi-vnd={vnd} --ghi={shlex.quote(ghi)} --them{them}{' --lop-free' if AT.CO_FREE else ''}", han=600); AT.CO_FREE = free0   # lớp Free là luật chung dạng tĩnh (chu_tinh) → dấu cho cổng chữ sau
    if r.returncode != 0: raise RuntimeError(f"thư viện: {(r.stderr or r.stdout)[-200:]}")
    tv = int(AT.sql(f"select id from etp.thu_vien where content_id = {cid} and dang = '{dang}' and nguon = 'tinh_ba_kieu' and creative_id is null order by id desc limit 1") or 0)
    AT.gan_vo(tv, cid)   # câu đọc hook của bản (AT.giong / doc_giong vừa đọc) → thu_vien.chu_qc.vo → Chờ lên (anh 27/11/2026 #1911; dung-mau / dung-lai-logo cũng qua đây)
    return tv

# MẪU POSTER ĐỘNG (anh 08/11/2026 "PO đang dùng poster của nhà sản xuất nên chỉ có 1 mẫu. Tự thiết kế mới hoặc thêm bớt chi tiết… nhưng là dạng poster"):
# --ban N xoay vòng các mẫu dưới, mỗi bản một mẫu (ghi vào sổ điểm chạm để đo từng mẫu). Chỉ dùng poster gốc + khung phim AI đã xếp hạng + tên phim tách từ poster — không sinh ảnh AI.
# TÊN THEO PHIÊN BẢN (anh 08/11/2026 "đặt tên mẫu PO theo phiên bản" → "kiểu gọn nhất PO.1, PO.2"): PO.1 gốc · PO.2 ghép · PO.3 thẻ — mẫu mới là PO.4, PO.5…,
# không đổi số mẫu cũ (sổ đo hiệu suất đọc theo số).
# "dien_anh" anh KHÔNG duyệt ("Nhìn lởm") — không có số, không xoay vào bản dựng.
# PO.5 "ai" (anh 08/11/2026 "Cách này ổn"): API ảnh AI vẽ BỐ CỤC MỚI với diễn viên THẬT (tham chiếu poster gốc + khung phim) + tên phim AI vẽ theo kiểu chữ poster gốc
# (ve-po-ai.py + box3 anh-po-ai.mts, ~111₫ / ảnh) — đứng đầu vòng xoay: bản 1 của mỗi phim là PO.5
MAU_PO = ["ai", "goc", "ghep", "the"]
BAN_PO = {"goc": "PO.1", "ghep": "PO.2", "the": "PO.3", "ai": "PO.5"}
_v = importlib.util.spec_from_file_location("ve_po_ai", os.path.join(os.path.dirname(os.path.abspath(__file__)), "ve-po-ai.py"))
_VND_AI = {}   # tiền ảnh AI theo tệp ra (poster_mau trả đường dẫn — main cộng vào vnd)   # PO.4 (mùa lễ) anh gạt 08/11/2026 "Xấu. Bỏ luôn" — đã gỡ mã, số PO.4 không dùng lại
def _phu(im, w, h, cx=0.5, cy=0.5):   # phóng ảnh phủ kín w×h, giữ tâm (cx, cy)
    s = max(w / im.width, h / im.height); im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
    x = min(max(0, round(cx * im.width - w / 2)), im.width - w); y = min(max(0, round(cy * im.height - h / 2)), im.height - h); return im.crop((x, y, x + w, y + h))
def poster_mau(mau, tm, nen_khung, ra, ban=0):
    """mẫu poster động → ảnh nền 1080×1920 (phóng chậm ở AT.dung). nen_khung = khung phim đã dựng 9:16 (AT.anh, mặt ở giữa ngang).
    Poster luôn hiện TRỌN (tên phim nằm sẵn trên poster — không chồng tên lần hai, không cắt chữ)."""
    if mau == "goc": return poster_dong(tm, ra, nen_khung)
    if mau == "ai":   # PO.5 — ảnh AI người thật + tên phim theo poster gốc; khung phim đã dựng (nen_khung, đã xoá phụ đề) làm tham chiếu thứ hai
        VP = importlib.util.module_from_spec(_v); _v.loader.exec_module(VP)
        jpg, v, mo = VP.anh_po(int(os.path.basename(tm)), nen_khung, ban, ra.replace(".png", ".jpg"))
        im = Image.open(jpg).convert("RGB").resize((W, H), Image.LANCZOS)
        if AT.CO_FREE:   # tên phim AI vẽ sát đáy ảnh: thu ảnh còn 78%, đặt sát trên → đáy ảnh (tên) ≤ 78% H, trên nút xanh; nền = chính ảnh phóng kín, mờ, tối (09/11/2026: đẩy lên 15% vẫn đè chân chữ)
            q_ = im.resize((round(W * 0.78), round(H * 0.78)), Image.LANCZOS); nen_ = im.filter(ImageFilter.GaussianBlur(30)).point(lambda v: int(v * 0.45)); nen_.paste(q_, ((W - q_.width) // 2, 0)); im = nen_
        im.save(ra); _VND_AI[ra] = v; print(f"PO.5: {mo} · {v}₫", flush=True); return ra
    p = Image.open(os.path.join(tm, "poster.jpg")).convert("RGB"); q = p.resize((W, round(p.height * W / p.width)), Image.LANCZOS)
    if mau == "ghep":   # poster trọn ở trên · dải khung phim (cảnh trong phim, AI xếp hạng) ở đáy · nối bằng dải chuyển mềm
        kh = Image.open(nen_khung).convert("RGB"); cao = max(H - q.height + 260, round(H * 0.34))
        nen = Image.new("RGB", (W, H)); nen.paste(_phu(kh, W, cao, 0.5, 0.36), (0, H - cao))
        mk = Image.new("L", (1, q.height)); mk.putdata([255 if i < q.height - 260 else max(0, 255 - (i - (q.height - 260)) * 255 // 260) for i in range(q.height)])
        nen.paste(q, (0, 0), mk.resize(q.size)); nen.save(ra); return ra
    if mau == "the":    # khung phim làm nền (mờ, tối) · poster thu nhỏ như tấm thẻ viền trắng, nghiêng, đổ bóng
        nen = Image.open(nen_khung).convert("RGB").filter(ImageFilter.GaussianBlur(8)).point(lambda v: int(v * 0.55))
        r = round(W * (0.74 if AT.CO_FREE else 0.82)); q2 = p.resize((r, round(p.height * r / p.width)), Image.LANCZOS); vien = 16
        the = Image.new("RGB", (q2.width + 2 * vien, q2.height + 2 * vien), (255, 255, 255)); the.paste(q2, (vien, vien)); the = the.convert("RGBA").rotate(-4, expand=True, resample=Image.BICUBIC)
        bong = Image.new("RGBA", the.size, (0, 0, 0, 0)); bong.putalpha(the.split()[3].point(lambda a: int(a * 0.75))); bong = bong.filter(ImageFilter.GaussianBlur(26))
        x, y = (W - the.width) // 2, (min((H - the.height) // 2, round(H * 0.77) - the.height) if AT.CO_FREE else (H - the.height) // 2)   # lớp Free: đáy thẻ ≤ 77% H, trên nút xanh
        nen.paste((0, 0, 0), (x + 20, y + 30), bong); nen.paste(the, (x, y), the); nen.save(ra); return ra
    if mau == "dien_anh":   # (anh 08/11/2026 "4 sửa lại": bản cũ quá giống gốc) nửa trên CẬN MẶT nhân vật (khung phim), chỉnh màu teal-orange, rõ nét ·
        # nửa dưới poster TRỌN thu nhỏ (tên phim đọc được) trên nền tối · hai vạch sáng mảnh kiểu khung phim chiếu rạp
        def mau_(im):
            r_, g_, b_ = im.split(); im = Image.merge("RGB", (r_.point(lambda v: min(255, int(v * 1.12 + 8))), g_.point(lambda v: int(v * 0.97)), b_.point(lambda v: min(255, int(v * 0.84 + 28)))))
            return Image.blend(im, Image.new("RGB", im.size, (6, 22, 30)), 0.08)
        cao = round(H * 0.56); tren = mau_(_phu(Image.open(nen_khung).convert("RGB"), W, cao, 0.5, 0.38))   # cận mặt = khung phim AI xếp hạng (đã xoá chữ) — cắt phần trên poster thì dính tên phim dở (poster tên nằm cao).filter(ImageFilter.UnsharpMask(radius=2, percent=70, threshold=2))
        nen = mau_(_phu(p, W, H)).filter(ImageFilter.GaussianBlur(34)).point(lambda v: int(v * 0.35)); nen.paste(tren, (0, 0))
        mk = Image.new("L", (1, 200)); mk.putdata([int(255 * i / 199) for i in range(200)])   # mép dưới cận mặt tan vào nền
        nen.paste(Image.new("RGB", (W, 200)), (0, cao - 200), mk.resize((W, 200)))
        con = (round(H * 0.77) - (cao - 30)) if AT.CO_FREE else H - cao - 70; r = round(con * p.width / p.height)   # lớp Free: poster dưới kết thúc ≤ 77% H; q2 = p.resize((r, con), Image.LANCZOS)
        x = (W - r) // 2; y = cao - 30; nen.paste((235, 235, 235), (x - 4, y - 4, x + r + 4, y + con + 4)); nen.paste(q2, (x, y))
        for yy in (cao - 46, H - 22): nen.paste((200, 170, 120), (60, yy, W - 60, yy + 3))
        nen.save(ra); return ra
    raise ValueError(f"mẫu poster lạ: {mau}")

def main(cid, kieu, ban=1, xem=False, mau_ep=None):
    p = AT.phim([cid])[0]; lang = "es" if str(p.get("locale")).startswith("es") else "en"; ten = AT.ten_sach(p["ten"])
    tm = os.path.join(AT.C, str(cid)); os.makedirs(tm, exist_ok=True); vnd = 0; kq = {"content_id": cid, "ban": []}
    uv = AT.khung(cid, p["url"], tm); uv, ly_ai, v_ai = AT.xep_ai(ten, uv, mo_ta(p["url"])) if len(uv) > 1 else (uv, "", 0); vnd += v_ai   # + tóm tắt phim: khung đúng móc câu chuyện (20/11/2026)
    ks = list(AT.KIEU_GIONG); kg0 = AT.xoay_giong([p], None)[cid]
    if "tom_tat" in kieu or "cau_soc" in kieu or "slideshow" in kieu:
        th = thoai(tm); md = mo_ta(p["url"])
        r = subprocess.run(["ssh", AT.B, f"{AT.ENV}; python3 apps/xuong-video/scripts/ethopex/chu-qc-anh-tinh.py"], input=json.dumps({"ten": ten, "lang": lang, "mo_ta": md, "thoai": th}),
                           capture_output=True, text=True, timeout=300)
        cq = json.loads(r.stdout.strip().splitlines()[-1]) if r.stdout.strip() else {"loi": r.stderr[-200:]}; vnd += int(cq.get("vnd") or 0)
        kq["chu"] = {**cq, "so_thoai": len(th)}
    tv = []
    for kk in kieu:
        dang, ma = KIEU[kk]
        uvk = AT.xoay_khung(tm, ma, uv); con = list(uvk); da_mau = []   # khung chưa dùng cho dạng này đứng trước (bản sau khác bản trước)
        for b in range(ban):
            kg = ks[(ks.index(kg0) + b) % len(ks)]; k = uvk[b % len(uvk)]; chu_dau = None; AT.FREE_BAN[0] = b   # mỗi bản một kiểu nhãn + nút của lớp Free
            try:
                if kk == "tom_tat":
                    ds = kq["chu"].get("tom_tat") or []
                    if not ds: raise RuntimeError("AI không viết được tóm tắt")
                    chu_dau = ds[b % len(ds)]
                    k, nen, chu = AT.khung_sach_mat(con, lambda k_: (k_.__setitem__("lang", lang), AT.anh(cid, ten, k_, tm, b))[1], uvk); mp3, v, _ = AT.giong(cid, lang, ten, kg, tm, b % len(AT.CAU[lang]))   # AT.anh vẽ lớp Free (luật chung dạng tĩnh) · cổng chữ che mặt
                elif kk == "poster":
                    if not os.path.exists(os.path.join(tm, "poster.jpg")): raise RuntimeError("không có poster")
                    mau = (mau_ep or MAU_PO)[b % len(mau_ep or MAU_PO)]; lap = mau in da_mau   # mẫu này đã có một bản trong lượt → bản này phải khác ảnh
                    nk = AT.anh(cid, ten, k, tm, b)[0] if mau != "goc" or lap else None   # khung phim + tên tách từ poster cho mẫu ghép · PO.1 bản lặp: cảnh phim làm nền sau poster
                    try: nen = poster_mau(mau, tm, nk, os.path.join(tm, f"nen-poster-{mau}{'-' + str(b) if lap else ''}.png"), b)
                    except Exception as e_:   # PO.5 ảnh AI hỏng (cổng hết số dư…) → không mất bản: lùi về PO.1 nền cảnh phim, ghi rõ
                        if mau != "ai": raise
                        print(f"PO.5 ảnh AI lỗi ({str(e_)[:120]}) — bản {b + 1} lùi về PO.1 nền cảnh phim", file=sys.stderr, flush=True); mau = "goc"
                        nen = poster_mau("goc", tm, nk, os.path.join(tm, f"nen-poster-goc-{b}.png"), b)
                    da_mau.append(mau); vnd += _VND_AI.pop(nen, 0); chu = os.path.join(tm, f"chu-po-{b}.png"); chu_tinh(Image.new("RGBA", (W, H)), lang).save(chu)   # poster đã có tên phim — lớp chữ chỉ còn lớp Free (luật chung dạng tĩnh)
                    mp3, v, _ = AT.giong(cid, lang, ten, kg, tm, b % len(AT.CAU[lang]))
                elif kk == "slideshow":
                    # khuôn Đội (114476): poster → mỗi khung MỘT cụm chữ, giọng đọc ĐÚNG cụm đó trong lúc khung hiện.
                    # CTA = THẺ CUỐI CHUẨN AD (cta-logo.py: logo gốc + nút động nảy đúng câu giọng mời) nối sau thân — anh 30/11/2026 "logo và CTA đéo khớp với voice" · "CTA phải dùng của AD"
                    ds = kq["chu"].get("tom_tat") or []
                    if not ds: raise RuntimeError("AI không viết được tóm tắt")
                    if not os.path.exists(os.path.join(tm, "poster.jpg")): raise RuntimeError("không có poster")
                    chu_dau = ds[b % len(ds)]
                    # chữ slide = CHUỖI THOẠI THẬT xếp theo mạch truyện (mẫu Đội: "My own daughter" / "You want to send me to a nursing home.") — anh 30/11/2026:
                    # cắt mẩu tóm tắt ra từng khung thì "toàn chữ không liên quan, không có điểm nhấn". Thiếu thoại (< 5 câu) mới lùi về cụm tóm tắt.
                    th_ss = kq["chu"].get("chuoi_ss") or []
                    cs = th_ss[:11] if len(th_ss) >= 5 else cau_ss(chu_dau)
                    if len(th_ss) < 5: print(f"⚠ slideshow: chỉ {len(th_ss)} câu thoại dùng được → lùi về cụm tóm tắt", file=sys.stderr, flush=True)
                    if len(cs) < 3: raise RuntimeError(f"slideshow chỉ có {len(cs)} câu")
                    free0 = AT.CO_FREE; AT.CO_FREE = False
                    try:
                        anh_ = [poster_dong(tm, os.path.join(tm, f"ss-{b}-0.png"))]
                        dk = khung_ss(uvk, len(cs), b); k = dk[0]; v = 0; sach_ds = []; am, giay_, t = [], [1.2], 1.2   # poster mở đầu 1,2 s im
                        for i, (s, kx) in enumerate(zip(cs, dk), 1):
                            kx["lang"] = lang; nen_i = AT.anh(cid, ten, kx, tm, 100 + b * 10 + i)[0]
                            ch = lop_ss(s, kx, lang, os.path.join(tm, f"ss-chu-{b}-{i}.png"))
                            if AT.che_mat(ch, kx) > AT.CHE_MAT_TOI_DA: print(f"⚠ slideshow khung {i} chữ phủ {AT.che_mat(ch, kx):.0%} mặt", file=sys.stderr, flush=True)
                            sach = bo_mep_ss(nen_i); sach.save(sach_p := os.path.join(tm, f"ss-sach-{b}-{i}.png")); sach_ds.insert(0, sach_p)
                            Image.alpha_composite(sach.convert("RGBA"), Image.open(ch)).convert("RGB").save(p_ := os.path.join(tm, f"ss-{b}-{i}.png")); anh_.append(p_)
                            f_, v_ = giong_cau(cid, lang, s.replace('*', ''), kg, tm); v += v_
                            d_ = float(AT.sh("ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f_).stdout)
                            am.append((f_, t + 0.1)); g = max(1.0, d_ + 0.25); giay_.append(g); t += g
                        mp3 = am
                    finally: AT.CO_FREE = free0
                else:
                    ds = kq["chu"].get("cau_soc") or []
                    if not ds: raise RuntimeError("AI không chọn được câu thoại sốc có trong phụ đề")
                    c = ds[b % len(ds)]; moi = (f"Mira {ten} gratis." if lang == "es" else f"Watch {ten} for free.")
                    k, nen, chu = AT.khung_sach_mat(con, lambda k_: (k_.__setitem__("lang", lang), AT.anh(cid, ten, k_, tm, b)[0], lop_cau(c, tm, os.path.join(tm, f"chu-cau-{b}.png"), (k_["mat"][1] + k_["mat"][3]) * H, lang))[1:], uvk)   # cổng chữ che mặt: câu thoại to là dạng dễ che nhất
                    mp3, v = giong_cau(cid, lang, f"{c} ... {moi}", kg, tm)
                vnd += v; out = os.path.join(tm, f"{BAN_PO[mau].lower().replace('.', '')}-{cid}-{b + 1}.mp4" if kk == "poster" else f"{ma.lower()}-{cid}-{b + 1}.mp4"); giay = cta_ad(ghep_ss(anh_, giay_, mp3, out + ".than.mp4") and out + ".than.mp4", cid, sach_ds, out, b) if kk == "slideshow" else AT.dung(nen, chu, mp3, out)
                if kk == "slideshow": c_ = _VND_AI.pop(out, 0); v += c_; vnd += c_   # ₫ thẻ cuối AD
                x = {"kieu": ma, "dang": dang, "ban": b + 1, "file": out, "giay": giay, "giong": kg, "vnd": v, "tap": k["tap"], "khung_so": k["so"], "ten_poster": bool(k.get("ten_poster")), "free": AT.CO_FREE and kk != "slideshow", **({"free_mau": AT.free_mau(b)} if AT.CO_FREE and kk != "slideshow" else {}),
                     **({"chu_dau": chu_dau} if chu_dau else {}), **({"cau": c} if kk == "cau_soc" else {}), **({"so_khung": len(anh_) - 1} if kk == "slideshow" else {}), **({"mau": BAN_PO[mau]} if kk == "poster" else {})}
                if not xem:
                    ghi = f"{dang} ({ma}){' ' + BAN_PO[mau] if kk == 'poster' else ''} bản {b + 1}/{ban} · giọng {kg} · khung {k['tap']}#{k['so']} AI xếp hạng · tên {'từ poster' if k.get('ten_poster') or kk == 'poster' else 'chữ vàng'}" + (f" · lớp Free kiểu {AT.free_mau(b)} (All Episodes Released + Watch For Free)" if AT.CO_FREE and kk != "slideshow" else " · giọng khớp từng khung · thẻ cuối CTA chuẩn AD (logo + nút động)" if kk == "slideshow" else "")
                    x["tv"] = nap(cid, lang, out, dang, ghi, v, chu_dau); tv.append(x)
                    if kk != "poster" or nk: AT.ghi_khung(tm, ma, k)
                kq["ban"].append(x)
            except Exception as e: kq["ban"].append({"kieu": ma, "ban": b + 1, "loi": str(e)[-300:]})
    kq["vnd"] = vnd; print(json.dumps(kq, ensure_ascii=False), flush=True)
    if tv:   # thư viện → creative (đẩy kho + chữ QC + Ethopex bulk-jobs) — dòng "→ creative #N" để máy dòng phim nhận
        subprocess.run(["python3", os.path.join(D, "thu-vien-len.py"), *[str(x["tv"]) for x in tv]])
        for x in tv:   # dấu kiểu / giọng / câu vào sổ điểm chạm (đo hiệu suất từng kiểu về sau)
            print(f"dấu {x['kieu']} tv{x['tv']} →", AT.danh_dau(x["tv"], x["giong"], lang, ten, 0, {**x, "ten_poster": x["ten_poster"]}) or "(chưa thành creative)")

if __name__ == "__main__":
    a = sys.argv[1:]; ki = a[a.index("--kieu") + 1].split(",") if "--kieu" in a else ["tom_tat", "poster", "cau_soc"]
    main(int(a[0]), ki, int(a[a.index("--ban") + 1]) if "--ban" in a else 1, "--xem" in a, a[a.index("--mau") + 1].split(",") if "--mau" in a else None)   # --mau le,ghep: dựng đúng các mẫu này (thử mẫu chưa vào vòng xoay)
