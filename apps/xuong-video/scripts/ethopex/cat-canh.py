#!/usr/bin/env python3
"""BẢN B "CẢNH PHIM THẬT" (cách A, anh duyệt 19/10/2026) — 0đ, không sinh AI: cắt một đoạn kịch tính từ chính video QC / tập phim của
app gốc (spy.on.tc · qc_meta.video_hd, NetShort/ReelShort/DramaBox), giữ nguyên bố cục của họ (tên phim trên đầu, phụ đề thoại giữa,
tóm tắt cốt truyện dưới đáy), thêm NÚT ĐỎ CTA nhún nhẹ từ giây 3 tới hết, kết bằng THẺ CUỐI = poster SẠCH (logo thật của phim, không vẽ
thêm tên phim) + dòng vàng "WHAT HAPPENS NEXT?" (KHÔNG mũi tên / icon chỉ trỏ, KHÔNG chữ "Tap/Click" — luật CTA cta_qc.py, Support Ads 22/10/2026).
- GIỌNG CTA (anh 20/10/2026: "đoạn CTA cuối cần thêm điểm chạm về voice, kích thích bấm và rõ ràng hơn"): câu đọc ElevenLabs v3
  (assets/ethopex/cta-<lang>-<giọng>.mp3, sinh MỘT lần dùng lại) nhanh 1.15×, vào trước cú cắt 1s (tiếng phim lặng dần dưới giọng),
  thẻ cuối kéo dài theo câu đọc.
- Cắt ở đầu một cảnh và ngay sau khoảnh khắc treo (cliffhanger); tiếng mờ hai đầu để không cụt thoại.
- Phóng lên 1080x1920 (lanczos, 0đ) khi nguồn < 1080p — báo rõ nguồn gốc trong ghi chú lô. Phim THẮNG: nâng nguồn bằng Topaz trước (nang-hd.py, chặn phim chưa thắng).
- Mọi chữ (nút, dòng hỏi) qua luật chữ studio (ghep-b.chu_studio).
Dùng: python3 cat-canh.py <nguon.mp4> <tu_giay> <den_giay> <poster.png> <font.json|-> <CTA> <ra.mp4> [giong.mp3|-] [cau_hoi]"""
import json, os, re, sys, importlib.util
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import cam_box3; cam_box3.cam()   # CẤM dựng video trên box3 (anh 03/11/2026)
from PIL import Image, ImageDraw
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import nen_video as NV   # bộ nén theo máy (Mac = VideoToolbox)

D = os.path.dirname(os.path.abspath(__file__))
def nap(ten, tep):
    s = importlib.util.spec_from_file_location(ten, os.path.join(D, tep)); m = importlib.util.module_from_spec(s); s.loader.exec_module(m); return m
gb = nap("gb", "ghep-b.py"); gx = gb.gx; CQ = nap("cta_qc", "cta_qc.py")
W, H = gx.W, gx.H
# MÃ HOÁ (23/10/2026): Mac dùng bộ mã hoá phần cứng (đo 85s: libx264 23,4s → videotoolbox 11,4s, SSIM 0,9935); box3 không có → libx264 như cũ
# 3 Mbps (26/10/2026): 6M ra ~66 MB/đoạn 85s, đường đẩy iMac → box3 chỉ ~1 Mbit/s → lô 70 đoạn mất >10 giờ (phim-moi len pm-26101408 gãy giữa chừng). FB tự nén lại, 3M 1080p đủ nét
MA_HOA = NV.nen_h264(crf=23, bit="3M", maxrate="4500k")
TOC_GIONG, VAO_TRUOC, Y_NUT = 1.15, 1.0, 1600

def the_cuoi_anh(poster, hoi, ra):
    """poster sạch + dòng hỏi vàng (nút chồng riêng để nhún). 22/10/2026 bỏ 2 mũi tên vàng chỉ xuống nút — Meta coi là icon dụ nhấp."""
    goc = Image.open(poster).convert("RGBA")
    if abs(goc.width / goc.height - W / H) <= 0.03 * W / H: im = goc.resize((W, H))
    else:
        # POSTER KHÁC 9:16 (anh 29/10/2026 "ảnh thì méo… mất cả tên phim": poster 3:4 bị kéo thẳng về 9:16, tên phim rơi vào dải tối): GIỮ TỈ LỆ —
        # nền = chính poster phủ kín + mờ + tối, trên = cả poster vừa khung phía trên (đủ tên phim), câu hỏi + nút ở phần dưới như cũ
        from PIL import ImageFilter, ImageEnhance
        k = max(W / goc.width, H / goc.height); nen = goc.resize((round(goc.width * k), round(goc.height * k)))
        nen = nen.crop(((nen.width - W) // 2, (nen.height - H) // 2, (nen.width - W) // 2 + W, (nen.height - H) // 2 + H)).filter(ImageFilter.GaussianBlur(28))
        im = ImageEnhance.Brightness(nen).enhance(0.45)
        k = min(W / goc.width, 1420 / goc.height); tren = goc.resize((round(goc.width * k), round(goc.height * k)))
        im.alpha_composite(tren, ((W - tren.width) // 2, 1420 - tren.height))
    d = ImageDraw.Draw(im, "RGBA")
    for i in range(120): d.line([(0, 1430 + i), (W, 1430 + i)], fill=(0, 0, 0, int(150 * i / 120)))   # dải tối mờ dần, không che logo poster
    d.rectangle([0, 1550, W, H], fill=(0, 0, 0, 150))
    f = gx.ImageFont.truetype(gx.FA, 72); y = 1470
    for dong in gx.ngat_can(hoi, 22): gx.ve_dong(d, y, dong, f, True, 8, mau=gx.VANG); y += 84
    im.convert("RGB").save(ra)

# CTA MẪU KIÊN LÀ MẶC ĐỊNH CHO MỌI CREATIVE (anh 02/11/2026: "CTA hãy học cách của phim của Kiên" → "Tại sao vẫn là CTA cũ": KT / camp thay thế máy tự sinh
# vẫn ra nút suốt video + thẻ poster + giọng). Mọi đường dựng (cat-cuoi-lo, dung-lo-dai, vx-ke-chuyen KT, kieu-moi, sua-cta…) đều qua dung() → ở đây rẽ sang
# dung_tap: video sạch, ô tên phim + WATCH MORE 5 giây cuối, không thẻ cuối, không giọng. ETP_CTA=cu chỉ khi anh bảo dựng lại kiểu cũ.
MAU_CTA = os.environ.get("ETP_CTA", "kien")
NUT_KIEN = {"en": "WATCH MORE", "es": "VER MÁS"}   # anh 29/11/2026 cấm "… now / ahora" (AdSense dụ nhấp) — cta_qc.MAU_CTA chặn
def dung(nguon, tu, den, poster, cfg, cta, out, giong=None, hoi="WHAT HAPPENS NEXT?"):
    if MAU_CTA == "kien":
        ten = os.environ.get("ETP_TEN", "").strip()
        if not ten: raise SystemExit("CTA mẫu Kiên cần tên phim (env ETP_TEN) — người gọi cat-canh phải truyền")
        es = bool(re.search(r"M[IÍ]RALA|GRATIS|M[AÁ]S INFO", cta or "", re.I))
        return dung_tap(nguon, tu, den, ten, out, nut=NUT_KIEN["es" if es else "en"])
    for chu in (cta, hoi):
        if CQ.sai_luat(chu): raise SystemExit(f"CTA CHAN: chữ '{chu}' dính '{CQ.sai_luat(chu)}' — luật CTA (cta_qc.py): không Tap/Click/Toca, không mũi tên")
    tmp = os.path.splitext(out)[0]; cta, hoi = [x.replace("\n", " ") for x in gb.chu_studio(cta, hoi)]
    # BIẾN THỂ ĐO ĐIỂM CHẠM (anh 28/10/2026): ETP_NUT_MAU = do | xanh · ETP_THE_CUOI = poster | canh (khung cuối cảnh phim thay poster) — cat-cuoi-lo ghi vào lo.json, diem_cham.py ghi sổ
    the = os.environ.get("ETP_THE_CUOI", "poster")
    if the == "canh":   # khung ngay trước cú cắt (cảnh treo) làm nền thẻ cuối, cùng dải tối + câu hỏi vàng
        gx.sh("ffmpeg", "-v", "error", "-y", "-ss", f"{max(0.0, den - 0.15)}", "-i", nguon, "-frames:v", "1", "-vf", f"scale={W}:{H}:force_original_aspect_ratio=increase,crop={W}:{H}", tmp + "-khung-cuoi.png")
        poster = tmp + "-khung-cuoi.png"
    gb.lop_nut(cta, cfg, tmp + "-nut.png", os.environ.get("ETP_NUT_MAU", "do")); the_cuoi_anh(poster, hoi, tmp + "-the-cuoi.png")
    try: _dung1(nguon, tu, den, tmp, cta, out, giong)
    except gx.Treo as e:
        # TREO (25/10/2026, phim 166083 đoạn 477: ffmpeg 9 kẹt sch_wait 0% CPU, 3 lần): người gác giết rồi dựng lại HAI LƯỢT —
        # lượt 1 cắt đoạn + phóng 1080x1920 ra tệp riêng, lượt 2 ghép nút + thẻ cuối + giọng trên tệp ngắn đó (đồ thị khác, không trim trên nguồn dài)
        print(f"TREO: {e} → dựng hai lượt", file=sys.stderr, flush=True)
        L = den - tu; doan = tmp + "-doan.mp4"
        gx.sh("ffmpeg", "-v", "error", "-y", "-ss", f"{tu}", "-t", f"{L}", "-i", nguon, "-vf", f"scale={W}:{H}:flags=lanczos:force_original_aspect_ratio=increase,crop={W}:{H},fps=30,setsar=1",
              *MA_HOA, "-pix_fmt", "yuv420p", "-r", "30", "-c:a", "aac", "-ar", "44100", doan, han=1800)
        _dung1(doan, 0.0, gx.dur(doan), tmp, cta, out, giong)
        os.remove(doan)

# KIỂU "TẬP NGUYÊN" (anh 28/10/2026 "thử thêm cách của Kiên"): một tập trọn, KHÔNG nút CTA giữa video, KHÔNG giọng CTA; 3 giây cuối hiện ô tên phim (vàng)
# + nút đỏ "WATCH MORE" góc dưới phải — đúng mẫu creative thắng của Kim Kiên (#54757 / #53591 / #54460 / #53830, xem tờ khung 28/10/2026). Chữ qua luật CTA.
O_CUOI = 5.0   # đo lại 02/11/2026 trên 6 creative thắng của Kiên (#54757 #54755 #53591 #60982…): ô tên phim + WATCH MORE hiện ~5 giây cuối, giữa đáy khung
def the_ten(ten, nut, ra):
    from PIL import ImageFont
    im = Image.new("RGBA", (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(im, "RGBA")
    # MẪU KIÊN đo 02/11/2026 (anh "CTA hãy học cách của phim của Kiên"): ô tối rộng ~86% khung sát đáy, tên phim vàng 1 dòng to, nút đỏ WATCH MORE giữa
    ft, fn = ImageFont.truetype(gx.FA, 60), ImageFont.truetype(gx.FA, 44)
    rong = round(W * 0.86); dong = gx.ngat_can(ten, 26)[:2]
    while max(d.textlength(x, font=ft) for x in dong) > rong - 60 and ft.size > 36: ft = ImageFont.truetype(gx.FA, ft.size - 4)
    cao = 36 + 70 * len(dong) + 104; x0, y0 = (W - rong) / 2, H - 110 - cao
    d.rounded_rectangle([x0, y0, x0 + rong, y0 + cao], 26, fill=(20, 20, 20, 205))
    y = y0 + 30
    for x in dong: d.text((x0 + rong / 2, y), x, font=ft, fill=gx.VANG, anchor="ma"); y += 70
    bw = d.textlength(nut, font=fn) + 120; bx = x0 + (rong - bw) / 2
    d.rounded_rectangle([bx, y + 8, bx + bw, y + 84], 38, fill=(229, 57, 53, 255)); d.text((bx + bw / 2, y + 46), nut, font=fn, fill=(255, 255, 255), anchor="mm")
    im.save(ra)

# TUA THẲNG TỚI ĐOẠN CẮT (anh 07/11/2026 "follow kỹ vào"): trước dùng -i nguồn + trim={tu}:{den} → ffmpeg GIẢI MÃ từ giây 0 tới tu (khung 540s = giải 9 phút phim
# bỏ đi) mỗi khung; -ss trước -i tua theo khung khoá rồi giải chính xác từ đó, mốc thời gian đoạn bắt đầu từ 0 → trim / atrim dùng 0:{độ dài}
def TUA(nguon, tu, den): return ["-ss", f"{tu}", "-t", f"{den - tu + 0.5}", "-i", nguon]

def dung_tap(nguon, tu, den, ten, out, nut="WATCH MORE", cam=()):
    """cam = các giây (trên nguồn) dính thoại / khung cấm → bỏ cửa sổ ±1,5s quanh mỗi giây, phần còn lại nối liền (anh 28/10/2026: "đoạn nào vi phạm
    chủ động cắt bỏ luôn. Ko cần phải liền mạch") — không bỏ cả tập như trước"""
    if CQ.sai_luat(nut): raise SystemExit(f"CTA CHAN: chữ '{nut}' dính '{CQ.sai_luat(nut)}'")
    tmp = os.path.splitext(out)[0]
    # CC2 (anh 26/11/2026): ETP_LOGO = lớp logo gốc + nút (lop-logo-cc2.py) thay ô chữ tên phim — không caption nào khác; tệp của cat-cuoi-lo, không xoá ở đây
    lop = os.environ.get("ETP_LOGO") or ""
    if lop and not os.path.exists(lop): raise SystemExit(f"thiếu lớp logo CC2 {lop}")
    if not lop: the_ten(ten, nut, tmp + "-the-ten.png")
    lop = lop or tmp + "-the-ten.png"
    kh = []
    for g in sorted(float(x) for x in cam if tu <= float(x) <= den):
        a_, z_ = max(tu, g - 1.5), min(den, g + 1.5)
        if kh and a_ <= kh[-1][1]: kh[-1][1] = max(kh[-1][1], z_)
        else: kh.append([a_, z_])
    bo = "+".join(f"between(t,{a_ - tu:.2f},{z_ - tu:.2f})" for a_, z_ in kh)
    L = (den - tu) - sum(z_ - a_ for a_, z_ in kh)
    # SÀN ĐỘ DÀI theo loại (04/11/2026: 72 phim kể chuyện bị bỏ trong 2 ngày — video kể chuyện chỉ ~33s, bỏ giây cấm còn 19–28s, sàn 30s của tập thật
    # chặn hết, sau khi đã trả tiền sinh đủ 6 clip): kể chuyện (ETP_LOI_DAN) sàn 15s · tập phim thật 30s
    SAN = 15 if os.environ.get("ETP_LOI_DAN") else 30
    if L < SAN: raise SystemExit(f"bỏ giây cấm xong còn {L:.0f}s — dưới sàn {SAN}s, bỏ tập")
    cv = f"select='not({bo})',setpts=N/FRAME_RATE/TB," if bo else ""; ca = f"aselect='not({bo})',asetpts=N/SR/TB," if bo else ""
    loc = (f"[0:v]trim=0:{den - tu},setpts=PTS-STARTPTS,fps=30,{cv}scale={W}:{H}:flags=lanczos:force_original_aspect_ratio=increase,crop={W}:{H},setsar=1[c];"
           f"[1:v]format=rgba,fade=in:st={L - O_CUOI}:d=0.3:alpha=1[o];[c][o]overlay=0:0:enable='gte(t,{L - O_CUOI})'[v];"
           f"[0:a]atrim=0:{den - tu},asetpts=PTS-STARTPTS,{ca}afade=in:d=0.2,afade=out:st={L - 0.6}:d=0.6[a]")
    if kh: print("bỏ giây cấm:", ", ".join(f"{a_:.1f}–{z_:.1f}s" for a_, z_ in kh), file=sys.stderr)
    if os.environ.get("ETP_LOGO"):
        # CC2 (anh 26/11/2026 #116269 "CTA quá ngắn và cụt"): cắt đoạn SẠCH (không lớp phủ, dư DC.DUNG giây tiếng sau cú cắt) → đuôi chung duoi_cc2.ghep
        # (logo gốc + nút nảy form AD, giữ khung cuối, tiếng mờ dần) — cùng một hàm với ghep-lai-cc2.py ghép lại thành phẩm cũ
        import duoi_cc2 as DC
        den2 = den + DC.DUNG + 0.5; sach = tmp + "-sach.mp4"
        loc2 = (f"[0:v]trim=0:{den2 - tu},setpts=PTS-STARTPTS,fps=30,{cv}scale={W}:{H}:flags=lanczos:force_original_aspect_ratio=increase,crop={W}:{H},setsar=1[v];"
                f"[0:a]atrim=0:{den2 - tu},asetpts=PTS-STARTPTS,{ca}afade=in:d=0.2[a]")
        gx.sh("ffmpeg", "-v", "error", "-y", *TUA(nguon, tu, den2), "-filter_complex", loc2, "-map", "[v]", "-map", "[a]",
              *MA_HOA, "-pix_fmt", "yuv420p", "-r", "30", "-c:a", "aac", "-ar", "44100", sach, han=3600)
        if gx.dur_luong(sach)[0] < L - 1.5: raise RuntimeError(f"đoạn sạch ngắn hơn {L:.1f}s — nguồn lỗi mối nối, bỏ đoạn")
        DC.ghep(sach, L, lop, out); os.remove(sach); L = L + DC.DUNG
    else:
        gx.sh("ffmpeg", "-v", "error", "-y", *TUA(nguon, tu, den), "-loop", "1", "-t", f"{L}", "-i", lop, "-filter_complex", loc, "-map", "[v]", "-map", "[a]", "-t", f"{L}",
              *MA_HOA, "-pix_fmt", "yuv420p", "-r", "30", "-c:a", "aac", "-ar", "44100", "-movflags", "+faststart", out, han=3600)
    dv, da = gx.dur_luong(out)
    if abs(dv - L) > 1.5 or abs(da - L) > 1.5: raise RuntimeError(f"đoạn ra hình {dv:.1f}s / tiếng {da:.1f}s khác độ dài tính {L:.1f}s — nguồn lỗi mối nối, bỏ đoạn")
    for p in (tmp + "-the-ten.png",):
        try: os.remove(p)
        except OSError: pass
    print(out, round(dv, 1))

def _dung1(nguon, tu, den, tmp, cta, out, giong):
    L = den - tu
    # THÂN PHIM CÓ LỜI DẪN (ETP_LOI_DAN=1 — phim kể chuyện, anh 29/10/2026 "voice thì đè cả lên giọng chính"): giọng CTA vào SAU cú cắt, không chen 1s vào câu kể cuối
    VAO_TRUOC = 0.0 if os.environ.get("ETP_LOI_DAN") else globals()["VAO_TRUOC"]
    V = gx.dur(giong) / TOC_GIONG if giong else 0
    TC = max(2.5, V - VAO_TRUOC + 0.5); T = L + TC
    # NÚT TỪ GIÂY NÀO (ETP_NUT_TU, 29/10/2026 — KT #62014 El gran: chấm AFS / Meta coi nút "MÍRALA GRATIS" gắn suốt thân phim là NÚT GIẢ, chấm lại vẫn 4):
    # mặc định "cuoi" = nút chỉ hiện ở THẺ CUỐI (từ cú cắt sang poster) cho MỌI kiểu (anh 02/11/2026 "Bỏ ngay nút đè giây 3 cho mọi kiểu": đo 25/10–02/11 cùng phim,
    # bản nút đè từ giây 3 −7% ROI vs bản CTA cũ +33%, thua 9/10 phim; Kiên không nút giữa video); số = giây cụ thể (chỉ khi anh bảo thử)
    _nt = os.environ.get("ETP_NUT_TU", "cuoi"); nut_tu = L if _nt == "cuoi" else float(_nt)
    vao = [*TUA(nguon, tu, den), "-loop", "1", "-t", f"{T}", "-i", tmp + "-nut.png", "-loop", "1", "-t", f"{TC}", "-i", tmp + "-the-cuoi.png"]
    am = f"[0:a]atrim=0:{L},asetpts=PTS-STARTPTS,afade=in:d=0.3,afade=out:st={L - VAO_TRUOC - 0.2 if giong else L - 0.3}:d={VAO_TRUOC + 0.2 if giong else 0.3},apad=pad_dur={TC}[nen]"
    if giong:
        vao += ["-i", giong]
        am += f";[3:a]atempo={TOC_GIONG},volume=1.8,adelay={int((L - VAO_TRUOC) * 1000)}|{int((L - VAO_TRUOC) * 1000)}[g];[nen][g]amix=inputs=2:duration=first:normalize=0[a]"
    else: am = am.replace("[nen]", "[a]")
    loc = (f"[0:v]trim=0:{L},setpts=PTS-STARTPTS,scale={W}:{H}:flags=lanczos:force_original_aspect_ratio=increase,crop={W}:{H},fps=30,setsar=1[c];"
           f"[2:v]scale={W}:{H},zoompan=z='1+0.03*on/{int(TC * 30)}':d=1:s={W}x{H}:fps=30,setsar=1,trim=0:{TC}[tc];"
           f"[c][tc]concat=n=2:v=1:a=0[cv];"
           f"[1:v]format=rgba,fade=in:st={nut_tu:.2f}:d=0.4:alpha=1[nut];[cv][nut]overlay=0:'{Y_NUT}+8*sin(2*PI*1.6*t)':enable='gte(t,{nut_tu:.2f})':shortest=1[v];" + am)
    gx.sh("ffmpeg", "-v", "error", "-y", *vao, "-filter_complex", loc, "-map", "[v]", "-map", "[a]", "-t", f"{T}",
          *MA_HOA, "-pix_fmt", "yuv420p", "-r", "30", "-c:a", "aac", "-ar", "44100", "-movflags", "+faststart", out, han=3600)
    # KIỂM ĐỘ DÀI (25/10/2026, phim 166083: nguồn lỗi mốc khung → video 173s trên 89s tiếng mà vẫn ra tệp): lệch > 1,5s với độ dài tính = tệp hỏng, không cho lên
    # so TỪNG LUỒNG (25/10/2026, phim 165802 đoạn 800: hình 3,6s / tiếng 89s mà độ dài tệp = 89s nên lọt): hình và tiếng đều phải sát T
    dv, da = gx.dur_luong(out)
    if abs(dv - T) > 1.5 or abs(da - T) > 1.5: raise RuntimeError(f"đoạn ra hình {dv:.1f}s / tiếng {da:.1f}s khác độ dài tính {T:.1f}s — nguồn lỗi mối nối / mốc khung, bỏ đoạn")
    print(out, round(dv, 1))

if __name__ == "__main__":
    a = sys.argv[1:]
    # CỔNG THOẠI (20/10/2026, Meta từ chối #65717/#65719 "Adult Sexual Exploitation"): phụ đề/chữ trong đoạn dính mua bán dâm, quan hệ,
    # đe doạ lột đồ → KHÔNG cắt (kiem-thoai.py đọc chữ mỗi giây bằng Vision macOS)
    k = __import__("subprocess").run(["python3", os.path.join(D, "kiem-thoai.py"), a[0], a[1], a[2]], capture_output=True, text=True)
    if os.environ.get("ETP_KIEU") == "tap" or MAU_CTA == "kien":   # CẮT BỎ GIÂY NHẠY CẢM, không bỏ cả đoạn (anh 03/11/2026 "cảnh nào nhạy cảm, vi phạm rule thì cứ cắt bỏ, ko cần liền mạch") · kiểu tập nguyên: giây thoại cấm (kiem-thoai) + giây cấm cat-cuoi-lo đã đọc (ETP_CAM) → BỎ những giây đó, không bỏ cả tập
        import re as _re
        cam = [float(x) for x in _re.findall(r"THOAI CHAN: (\d+(?:\.\d+)?)s «", k.stdout)] + [float(x) for x in os.environ.get("ETP_CAM", "").split(",") if x.strip()]
        if k.returncode != 0 and not cam: sys.exit(k.stdout.strip() or k.stderr.strip() or "THOAI CHAN: không đọc được phụ đề")
        dung_tap(a[0], float(a[1]), float(a[2]), os.environ.get("ETP_TEN") or "Watch the full story", a[6], nut=NUT_KIEN["es" if re.search(r"M[IÍ]RALA|GRATIS", a[5] if len(a) > 5 else "", re.I) else "en"], cam=cam); sys.exit(0)
    if k.returncode != 0: sys.exit(k.stdout.strip() or k.stderr.strip() or "THOAI CHAN: không đọc được phụ đề")
    dung(a[0], float(a[1]), float(a[2]), a[3], json.load(open(a[4])) if a[4] != "-" else None, a[5], a[6],
         a[7] if len(a) > 7 and a[7] != "-" else None, a[8] if len(a) > 8 else "WHAT HAPPENS NEXT?")
