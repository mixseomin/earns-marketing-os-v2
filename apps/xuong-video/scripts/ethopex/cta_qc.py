"""CTA CHUẨN CHO MỌI CREATIVE ETHOPEX — một nguồn duy nhất (cat-canh · cat-cuoi-lo · dung-lo-dai · ghep-xem; bản TS: khuon-qc-phim.ts).
Luật (nhóm Support Ads 22/10/2026, anh chuyển + lệnh "thêm rule khi lên creative"): KHÔNG dùng chữ CTA dụ nhấp (Click, Tap, Toca, Pulsa…),
KHÔNG icon / mũi tên / biểu tượng chỉ trỏ — chỉ để thông tin nhẹ nhàng "Watch Free - Learn More". Cổng: kiem-thoai.py (MAU_CTA, đọc chữ trên video
+ chữ QC) và cat-canh.py (từ chối dựng khi chữ nút sai luật)."""
import os, re
A = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "assets", "ethopex")
CTA = {
    # giọng v2: EN cắt chữ "Tap" khỏi bản cũ (0đ) · ES đọc lại không có "Toca" (ElevenLabs v3 Aria, ~$0,007)
    "en": {"nut": "WATCH FREE · LEARN MORE", "hoi": "WHAT HAPPENS NEXT?", "giong": os.path.join(A, "cta-en-george-v2.mp3"),
           "loi_giong": "Want to know what happens next? Learn More and watch the full series for free!"},
    "es": {"nut": "MÍRALA GRATIS · MÁS INFORMACIÓN", "hoi": "¿QUÉ PASA DESPUÉS?", "giong": os.path.join(A, "cta-es-aria-v2.mp3"),
           "loi_giong": "¿Quieres saber qué pasa después? Mira la serie completa gratis. Más información."},
}
# CHỮ FREE CỦA NHÀ — một nguồn (audit 28/11/2026: trước khai tay ở dung-mau.co_free · lop-logo-cc2.NUT_CC2 · anh-tinh.FREE · kiem-thoai.CHO_FREE;
# 27/11/2026 kiem-thoai thiếu "Watch Free" nên chặn chính nút nhà vẽ, cho_len #34). Thêm chữ Free mới = sửa ở đây, cổng kiem-thoai tự nhận.
NUT_FREE = {"en": "WATCH FREE", "es": "VER GRATIS"}   # nút Free của AD / CC2 (dung-mau, lop-logo-cc2)
LOP_FREE = {"en": ("All Episodes Released", "Watch For Free"), "es": ("Todos los episodios ya disponibles", "Míralo gratis")}   # nhãn + nút lớp Free ảnh tĩnh (anh-tinh)
# chữ dụ nhấp + ký tự mũi tên/chỉ trỏ (dùng chung cho chữ trên video, chữ QC, chữ nút, lời giọng)
# anh 29/11/2026 ("Click, tab,... là vớ vẩn, cấm" · "Cấm tuyệt đối kêu gọi như vậy trong dự án này"): Click / Tap / Clic CẤM ở MỌI ngữ cảnh,
# không còn cửa "chỉ khi đi cùng to/here". Chỉ nhận ba kiểu viết thật (tap · Tap · TAP) — OCR nhiễu "taP" (22/10/2026 Number One 1760s) không tính.
# Kêu gọi gấp "… now" / "… ahora" (Watch More Now!, VER AHORA, for free now) cũng cấm: AdSense (traffic về AFS) coi là dụ nhấp.
# Giục gấp kiểu "Hurry up, it's free" / "Apúrate, es gratis" cũng cấm (cho_len #157/#160 29/11/2026); "hurry" trong lời thoại phim (Hurry up, the police…) vẫn qua.
# ES "te toca" (tới lượt) vẫn qua: toca chỉ bắt khi viết HOA như nút hoặc đi cùng ngữ cảnh CTA.
MAU_CTA = re.compile(r"(?-i:\b(?:tap|Tap|TAP|taps|Taps|TAPS|click|Click|CLICK|clicks|Clicks|CLICKS|clic|Clic|CLIC)\b)|\bhaz clic|\bclick(?:ea|a) |"
                     r"\btoca (?:m[aá]s|aqu[ií]|el bot[oó]n|para ver)|(?-i:\bTOCA\b)|\bpulsa (?:aqu[ií]|el|m[aá]s)|\bpresiona (?:aqu[ií]|el bot)|"
                     r"\b(?:watch|stream|binge|view|download|install|enjoy|discover)\b[^.!?\n|]{0,25}\bnow\b|\b(?:free|more) now\b|(?-i:\bNOW\b\s*!)|"
                     r"\b(?:mira|m[ií]ral[ao]|ver(?:la|lo)?|v[eé]el[ao]|disfruta|descubre|descarga)\b[^.!?\n|]{0,25}\bahora\b|\b(?:gratis|m[aá]s) ahora\b|(?-i:\bAHORA\b\s*!)|"
                     r"\bhurry(?: up)?\W{1,3}(?:it'?s |the |and )?(?:free|watch|stream|binge|see)|\b(?:date prisa|ap[uú]rate)\W{1,3}(?:es |la |y )?(?:gratis|mira|ver|disfruta)|"
                     r"[▼▲►◄▶◀↓↑→←⬇⬆➡⬅👇👆👉👈⏬🔽]", re.I)

# LỚP PHỦ CTA KÍCH THÍCH của QC app gốc (anh 22/10/2026: "bỏ hết các mũi tên, các CTA kích thích quá mức… traffic về AFS nên phải tuân thủ rule triệt để"):
# đồng hồ đếm ngược, "limited time", download / install. Nút chuẩn của mình (CTA[*]["nut"]) được gỡ ra trước khi xét.
# TỪ KHOÁ FREE / GRATIS ĐỨNG RIÊNG KHÔNG CHẶN NỮA (anh 03/12/2026 góp ý etp2 #2024 "Ko được chặn key này !!": cho_len #339 "Get Out of My Bugatti"
# đã duyệt mà kẹt Chờ lên vì một khung OCR đọc chữ "FREE" của chính nút nhà) — chữ Free là thứ Dol / Ethopex bảo đặt lên creative (CPC rẻ hơn).
# Vẫn chặn cụm giục gấp có chữ free: "free now", "for free … limited time", đồng hồ đếm ngược cạnh free, "watch for free" của lớp phủ app gốc.
MAU_PHU = re.compile(r"limited[- ]time|tiempo limitado|por tiempo limitado|oferta limitada|\bwatch (?:it )?for free\b|\bfree for (?:a )?limited|"
                     r"\bdownload\b|\bdescarga|\binstall\b|\binstala|\bcontinue watching\b|\bsigue viendo\b|"
                     r"\b\d{2}:\d{2}\b(?=.{0,40}(?:free|gratis|limit))", re.I)
# 26/10/2026: nút xuống dòng giữa hai vế (tên phim ES dài) → OCR " • | " / " P | " — chặn oan creative kể chuyện Atravesando; nới phần nối giữa hai vế.
# nút chuẩn khi OCR đọc lại: dấu "·" ra "•" / "-" / "." / mất — gỡ bằng mẫu nới (22/10/2026 chặn oan cả lô cta3 vì "WATCH FREE • LEARN MORE")
NUT_CHUAN = re.compile(r"WATCH\W{0,4}FREE(?:[\W_]{0,8}\w?[\W_]{0,8})LEARN\W{0,4}MORE|M[IÍ]RALA\W{0,4}GRATIS(?:[\W_]{0,8}\w?[\W_]{0,8})M[AÁ]S\W{0,4}INFORMACI[OÓ]N|WHAT HAPPENS NEXT\W?|\W?QU[EÉ] PASA DESPU[EÉ]S\W?", re.I)

def tach_hoa(mau):
    """mẫu Python → (mẫu không phân biệt hoa/thường, [mẫu phân biệt hoa]) cho máy không hiểu (?-i:…) — Worker chấm creative (JS) đọc qua kho (anh 25/10/2026: một nguồn luật)"""
    # tách theo NGOẶC CÂN (29/11/2026: nhóm (?-i:\b(?:tap|…)\b) có ngoặc lồng — bản regex `.*?` cắt ở ")" đầu tiên, xuất ra mẫu JS hỏng "\b)|…")
    hoa, con, i = [], [], 0
    while i < len(mau):
        if mau.startswith("(?-i:", i):
            j, sau = i + 5, 1
            while sau:
                if mau[j] == "\\": j += 2; continue
                sau += {"(": 1, ")": -1}.get(mau[j], 0); j += 1
            hoa.append(mau[i + 5:j - 1]); con.append("|"); i = j
        else: con.append(mau[i]); i += 1
    c = "".join(con)
    while "||" in c: c = c.replace("||", "|")
    return c.strip("|"), hoa

assert tach_hoa(r"(?-i:\b(?:a|B)\b)|x(?:y)|(?-i:\bZ\b)") == (r"x(?:y)", [r"\b(?:a|B)\b", r"\bZ\b"]), "tach_hoa cắt sai ngoặc lồng"

def mau_js():
    """luật CTA dạng JS: {cta, cta_hoa, phu, phu_hoa, nut_chuan} (nguồn: MAU_CTA / MAU_PHU / NUT_CHUAN ở trên)"""
    c, ch = tach_hoa(MAU_CTA.pattern); p, ph = tach_hoa(MAU_PHU.pattern)
    return {"cta": c, "cta_hoa": ch, "phu": p, "phu_hoa": ph, "nut_chuan": NUT_CHUAN.pattern}

def _bo_dau(t):
    import unicodedata
    return "".join(c for c in unicodedata.normalize("NFKD", t) if not unicodedata.combining(c))

def phu_kich_thich(chu):
    t = NUT_CHUAN.sub(" ", _bo_dau(chu or ""))   # OCR đọc nút đang nhún ra "WÂTCH" / "MORÉ" → bỏ dấu trước khi gỡ
    m = MAU_PHU.search(t)
    return m.group(0) if m else None

def sai_luat(chu):
    m = MAU_CTA.search(chu or "")
    return m.group(0) if m else None
