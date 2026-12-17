"""LUẬT TÊN PHIM — MỘT NƠI cho mọi bộ chấm phim (anh 17/12/2026 "bộ chấm phim Youtube cần chạy để review trước khi đẩy lên").
Dùng: xuong-video/scripts/ethopex/chon-phim-moi.py (phim thư viện Etho → Có thể test / 200 phim) · apps/etp/cham_youtube.py (phim YouTube CHƯA nhập Etho, trước khi anh duyệt).
Số đo gốc (02/11/2026, 357 phim cả đội test 19/10–30/10): xem khối CHẤM ĐIỂM trong chon-phim-moi.py."""
import re

# tên gợi dục / quan hệ cấm kỵ (anh 22/10/2026 cấm phim kiểu SIMP NO MORE; Meta "Adult Sexual Exploitation")
TU_18 = re.compile(r"(\bsex|sexy|naked|nude|lust|seduc|bed ?mate|one night|mistress|stripper|escort|hooker|horny|kinky|erotic|virgin|pregnan|spicy|desire|obsess"
                   r"|plaything|fling|\bbed\b|step-?(uncle|dad|father|brother|son|mom)|nights? with|share his|claimed by|mated to .* and|forbidden|taboo|affair"
                   r"|boyfriend's (dad|father)|bestie's (dad|father)|husband's (brother|boss)|playboy|toy\b|slave|owns? (me|my)|amante|desnud|sexo|seducci|lujuria"
                   r"|noche de pasi|cuerpo|cama|prohibid|padrastro|t[ií]o pol[ií]tico)", re.I)

TIENG = {"en": 20, "es": 0}
THE_LOAI = [   # (mã, điểm, mẫu tên) — đoán thể loại từ tên phim (phim chưa test chưa có etp.phim.the_loai)
    ("vo_danh", 45, r"nobody|homeless|beggar|\bbum\b|\bpoor\b|underdog|janitor|loser|nobod|unwanted|outcast|vagabund|mendig|\bnadie\b|pobre|desprecia"),
    ("hoi_han", 35, r"regret|too late|remorse|grovel|beg(s|ging)? (for|me)|arrepent|demasiado tarde|se arrepient"),
    ("fantasy", 25, r"dragon|goddess|\bgods?\b|immortal|magic|sorcer|sword|realm|deity|divine|celestial|dios|diosa|inmortal|mag[ií]a"),
    ("mafia", 15, r"mafia|\bdon\b|mob boss|cartel|capo"),
    ("ty_phu", 15, r"billionaire|heir|\bceo\b|tycoon|millionaire|magnate|multimillon|millonari|heredero|magnate"),
    ("me_con", -25, r"single mom|runaway mom|mommy|twins|triplets|quintuplet|madre soltera|gemelos|trillizos"),
    ("tinh_cam", -15, r"\bmarry|marriage|bride|contract (wife|marriage)|divorce|ex-wife|ex-husband|esposa|boda|divorcio|matrimonio"),
]
SOI = re.compile(r"alpha|\bluna\b|wolf|lycan|\bmat(e|es|ed)\b|\blobo|\balfa\b", re.I)   # sói 3% → loại (cả "Wolf God", "Female Mates")
# TIẾNG ĐOÁN TỪ TÊN (phim YouTube chưa nhập không có locale của Etho): tên có từ Tây Ban Nha thường gặp → es, còn lại en
ES = re.compile(r"pel[ií]cula|completa|\b(el|la|los|las|del|una|su|mi|que|con|por|para|y)\b|esposa|venganza|millonari|yerno|ñ", re.I)

def cham_ten(ten, locale=None):
    """→ (lý do LOẠI | None, điểm, bảng điểm [[tiêu chí, điểm]…], thể loại đầu) — cùng luật TU_18 / SOI / THE_LOAI / TIENG của chon-phim-moi"""
    ten = ten or ""
    m = TU_18.search(ten)
    if m: return f"tên gợi dục / cấm kỵ (“{m.group(0)}”)", None, [], None
    m = SOI.search(ten)
    if m: return f"phim sói (“{m.group(0)}”) — tỷ lệ thắng 3%", None, [], None
    loc = locale or ("es" if ES.search(ten) else "en")
    tl = [(ma, d) for ma, d, mau in THE_LOAI if re.search(mau, ten, re.I)]
    ct = [[f"tiếng {loc}" + ("" if locale else " (đoán theo tên)"), TIENG.get(loc, 0)]] + [[f"thể loại {ma}", d] for ma, d in tl]
    return None, sum(d for _, d in ct), ct, (tl[0][0] if tl else "khac")

if __name__ == "__main__":   # tự kiểm: python3 apps/etp/luat_ten_phim.py
    assert cham_ten("The Pregnant Bride")[0].startswith("tên gợi dục")
    assert cham_ten("Alpha's Rejected Luna")[0].startswith("phim sói")
    ly, d, ct, tl = cham_ten("The Homeless Billionaire's Regret")
    assert ly is None and d == 20 + 45 + 35 + 15 and tl == "vo_danh", (d, ct)
    assert cham_ten("La Venganza de la Esposa")[2][0][0].startswith("tiếng es")
    print("ok")
