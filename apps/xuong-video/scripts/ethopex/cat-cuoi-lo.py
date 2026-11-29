#!/usr/bin/env python3
"""CẮT ĐOẠN CUỐI (sâu nhất lấy được) cho cả lô (anh 21/10/2026: phân tích lô 2110 — đoạn cắt càng sâu trong phim càng lãi, Number One cắt phút
19–24 lãi +99…+316% còn cắt đầu/giữa −7%). Mỗi phim (thư mục tai-tap.py: tap01.mp4…, poster.jpg): ghép các tập miễn phí (bỏ tập cụt ≤ 20s = khoá),
đọc chữ vùng cuối một lần (kiem-thoai) → khung 65–85s KẾT ĐÚNG CHỖ HẾT MỘT TẬP (cliffhanger của app), ưu tiên tập muộn nhất, không dính giây cấm (±2s)
→ cat-canh.py (nút CTA + giọng CTA + thẻ cuối poster). Nguồn 720p được phóng lanczos lên 1080x1920 trong cat-canh.
Dùng: cat-cuoi-lo.py <thư mục phim> <lo.tsv: id\\tlocale\\tnguon\\tten\\turl> <thư mục ra> [song_song=3] [so_ban=1]  → <ra>/lo.json
so_ban > 1 (anh 22/10/2026: phim âm "thêm góc khác, ko limit để còn tìm hướng sớm"): mỗi phim tới so_ban khung, kết ở các chỗ hết tập khác nhau."""
import csv, json, os, subprocess, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import cam_box3; cam_box3.cam()   # CẤM dựng video trên box3 (anh 03/11/2026)
from concurrent.futures import ThreadPoolExecutor
import importlib.util
D = os.path.dirname(os.path.abspath(__file__))
import importlib.util as _iu2
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import nen_video as NV   # bộ nén theo máy (Mac = VideoToolbox)
_c2 = _iu2.spec_from_file_location("cta_qc", os.path.join(D, "cta_qc.py")); CQ = _iu2.module_from_spec(_c2); _c2.loader.exec_module(CQ); A = os.path.join(D, "..", "..", "assets", "ethopex")
_s = importlib.util.spec_from_file_location("dl", os.path.join(D, "dung-lo-dai.py")); DL = importlib.util.module_from_spec(_s); _s.loader.exec_module(DL)
DAI_MIN, DAI_MAX, QUET = 65, 85, 420
DAI_SAN = 30   # đoạn ra (sau khi cắt bỏ giây cấm) ngắn nhất còn dùng — xem cat1
# KIỂU "TẬP NGUYÊN" (anh 28/10/2026 "thử thêm cách của Kiên"): ETP_KIEU=tap → mỗi khung là MỘT TẬP TRỌN (đầu tập → hết tập, 45–160s), không nút CTA giữa
# video, thẻ tên phim + WATCH MORE chỉ ở 3 giây cuối (cat-canh.py dung_tap). Mẫu đo từ creative thắng của Kim Kiên 22–27/10 (#54757, #53591, #54460: 53–150s)
KIEU = os.environ.get("ETP_KIEU", "")
TAP_MIN, TAP_MAX = 45, 160
CAM_PHIM = {}   # phim → giây cấm đã đọc (chon) — kiểu tập nguyên truyền sang cat-canh để bỏ
sys.path.insert(0, D); import loi_ky_thuat as LK; import cat_drive as CD; import tieng_goc as TG

def ghep_mo(tm):
    """ghép các tập còn mở (tập ≤ 20s là bản cụt của tập khoá — DramaBox trả 15s)"""
    CD.keo_thu_muc(tm, DL.TAP_MAU)   # tập đã cất lên Drive (cat_drive.py) → kéo về trước khi liệt kê
    taps = sorted(f for f in os.listdir(tm) if DL.la_tap(f))
    taps = [t for t in taps if DL.giay(os.path.join(tm, t)) > 20]
    ds = os.path.join(tm, "ds-cuoi.txt"); ra = os.path.join(tm, "ghep-cuoi.mp4")
    # ghép giữ mã chỉ khi mọi tập cùng thông số — 22/10/2026 DramaBox 156881 tập 6 là 720x1282 → concat cụt còn 215/392s, đoạn ra 3,6s.
    # Lệch thì chuẩn hoá TỪNG tập về 720x1280/30fps (bộ concat không qua được chỗ đổi luồng h264) rồi mới ghép.
    # SO ĐỦ THÔNG SỐ LUỒNG (25/10/2026, NetShort 166083: tập 6–7 mang cờ màu tv/bt709, tập 1–5 không → SPS khác → bộ giải mã PHÁT LẠI mọi khung
    # kể từ chỗ tua khi qua mối nối 562,5s: đoạn 477–562 ra video 173s / tiếng 89s, đồ thị ffmpeg kẹt sch_wait 0% CPU 3 lần). Chỉ so rộng/cao/codec là không đủ.
    tso = {subprocess.run(["ffprobe", "-v", "error", "-show_entries", "stream=codec_type,codec_name,profile,level,pix_fmt,width,height,r_frame_rate,time_base,sample_aspect_ratio,"
                           "color_range,color_space,color_transfer,color_primaries,field_order,sample_rate,channels,channel_layout", "-of", "csv=p=0", os.path.join(tm, t)],
                          capture_output=True, text=True).stdout.strip() for t in taps}
    vao = [os.path.join(tm, t) for t in taps]
    # tệp ghép còn mới hơn mọi TẬP GỐC và dài đúng tổng → dùng lại luôn, không chuẩn hoá lại (bản -chuan.mp4 bị dong_phim.don_dep bỏ sau khi ghép — 07/11/2026)
    tong_ = sum(DL.giay(f) for f in vao)
    if os.path.exists(ra) and os.path.getmtime(ra) >= max(os.path.getmtime(f) for f in vao) and abs(DL.giay(ra) - tong_) <= 3: tso = {"dung_lai"}
    if len(tso) > 1:
        def chuan(f):
            o = f[:-4] + "-chuan.mp4"
            if not os.path.exists(o):
                subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", f, "-vf", "scale=720:1280:force_original_aspect_ratio=decrease,pad=720:1280:(ow-iw)/2:(oh-ih)/2,fps=30,setsar=1",
                                *NV.nen_h264(crf=16, preset="veryfast", bit="8M"), "-c:a", "aac", "-ar", "44100", "-ac", "2", o], check=True, timeout=900)
            return o
        with ThreadPoolExecutor(4) as ex: vao = list(ex.map(chuan, vao))   # 4 tập cùng lúc (bộ nén phần cứng chạy nhiều phiên): #114 chuẩn hoá tuần tự 8 tập mất 11 phút (07/11/2026)
    # tệp ghép mới hơn mọi tập → dùng lại (box3 23/10/2026: chữ đã đọc sẵn <ghep-cuoi>.chu.json gắn với tệp này; ghép lại = đổi giờ tệp = bỏ bản đọc)
    moc, t = [], 0.0
    for x in taps: t += DL.giay(os.path.join(tm, x)); moc.append(round(t, 1))
    # dùng lại chỉ khi mới hơn mọi tập VÀ dài đúng tổng các tập (24/10/2026: tập tải lại / bớt tập mà vẫn dùng tệp ghép cũ → "tệp ghép ≠ tổng các tập")
    cu_dung = os.path.exists(ra) and os.path.getmtime(ra) >= max(os.path.getmtime(f) for f in vao) and abs(DL.giay(ra) - t) <= 3
    if not cu_dung:
        open(ds, "w").write("".join(f"file '{f}'\n" for f in vao))
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", ds, "-c", "copy", ra], check=True, timeout=900)
    if abs(DL.giay(ra) - t) > 3: raise ValueError(f"tệp ghép {DL.giay(ra):.1f}s ≠ tổng các tập {t:.1f}s")
    return ra, moc

def chon(src, moc, so_ban=1):
    """tới so_ban khung, mỗi khung kết ở một chỗ hết tập KHÁC nhau (muộn nhất trước), không chồng lên nhau.
    ĐỌC CHỮ CHỈ TRÊN KHUNG ỨNG VIÊN (anh 07/11/2026 "làm ngay lập tức"): trước đọc trọn QUET × so_ban giây cuối (840 khung ≈ 15 phút / phim) rồi mới chọn;
    nay mỗi khung ứng viên đọc đúng phần chưa đọc của nó (≈ 85 khung), sạch thì dừng — cat-canh còn đọc lại đoạn đã cắt nên cổng thoại không lỏng hơn."""
    tu0 = max(0.0, moc[-1] - QUET * so_ban)
    da, cam = set(), []
    def doc(a, b):
        moi = [g for g in range(int(max(tu0, a)), int(-(-b // 1))) if g not in da]
        if not moi: return
        x, y = min(moi), max(moi) + 1
        doc_ = DL.KT.doc(src, x, y); cam.extend(g for g, c in doc_ if DL.KT.soat(c)); da.update(range(x, y))
        # ghi chữ vừa đọc vào sổ đọc sẵn của nguồn (kiem-thoai.bo_doc_san) → cat-canh đọc lại đúng đoạn này lấy từ sổ, không chạy Vision lần hai (anh 07/11/2026 "sửa đi")
        f = os.path.splitext(src)[0] + ".chu.json"; san = DL.KT.bo_doc_san(src) or {}
        san.update({str(round(g)): c for g, c in doc_}); json.dump(san, open(f, "w"), ensure_ascii=False)
    sach = lambda a, b: not any(a - 2 <= g <= b + 2 for g in cam)
    ra = []
    if KIEU == "tap":   # một tập trọn: (mốc trước, mốc này), muộn nhất trước, sạch thoại cấm
        bd = [0.0] + moc
        for i in range(len(moc) - 1, -1, -1):
            s, e = bd[i], moc[i]
            if len(ra) >= so_ban: break
            if TAP_MIN <= e - s <= TAP_MAX and s >= tu0: doc(s, e); ra.append((s, e))   # chỉ trong QUET giây cuối; giây cấm trong tập → cat-canh BỎ những giây đó (anh 28/10/2026)
        return ra, sorted(cam)   # lô kiểu tập nguyên không lùi về kiểu cũ — phim không có tập vừa độ dài thì báo không có khung
    for e in reversed(moc):
        if e - DAI_MIN < tu0 or len(ra) >= so_ban: break
        if ra and e > ra[-1][0]: continue   # không chồng khung đã chọn
        doc(e - DAI_MAX - 2, e + 2)   # ±2 giây của luật sạch
        for d in range(DAI_MAX, DAI_MIN - 1, -5):
            s = round(e - d, 1)
            if s >= tu0 and (sach(s, e) or d == DAI_MIN): ra.append((s, e)); break   # không có khung sạch trọn → lấy khung ngắn nhất, cat-canh CẮT BỎ giây cấm (anh 03/11/2026 "ko cần liền mạch")
    return ra, cam

import threading
_LO, _KHOA_LO = {}, threading.Lock()
def ghi_lo(ra_dir, ds):
    """GHI lo.json SAU MỖI KHUNG (anh 07/11/2026 "lượt mới chưa": dòng #98 / #110 cắt xong 3 + 4 khung rồi bị tho.py chém quá hạn → lo.json chỉ ghi cuối lượt
    nên mất trắng cả 7, báo "0 đoạn"). tho.py đọc lo.json khi quá giờ để giữ đoạn đã cắt — giờ luôn có bản mới nhất."""
    with _KHOA_LO:
        _LO[id(ds)] = ds; tat = [k for v in _LO.values() for k in v]
        tam = os.path.join(ra_dir, "lo.json.tam"); json.dump(tat, open(tam, "w"), ensure_ascii=False, indent=1); os.replace(tam, os.path.join(ra_dir, "lo.json"))

LOGO_CC2 = {}   # cid → (ảnh lớp logo CC2, ₫ AI tách logo chưa tính)
def lam(p, goc, ra_dir, so_ban=1):
    cid, loc, ten = p[0], p[1], p[3]; tm = os.path.join(goc, cid)
    try:
        pst = os.path.join(tm, "poster-1080.png"); DL.poster(os.path.join(tm, "poster.jpg"), pst)
        src, moc = ghep_mo(tm)
        sai = TG.kiem(src, loc)   # phim ES mà tập nói tiếng Anh (134241, anh 28/11/2026) → bỏ trước khi đọc chữ / cắt / giọng
        if sai: return [{"content_id": int(cid), "ten": ten, "loi": sai}]
        khung, cam = chon(src, moc, so_ban)
        # giây người duyệt bảo cắt bỏ (anh 07/11/2026 topic 🔍 Duyệt creative, nút ✂️) — cat-canh bỏ như giây cấm của cổng thoại
        CAM_PHIM[cid] = sorted(set(cam) | {int(float(g)) for g in os.environ.get("ETP_CAM_THEM", "").split(",") if g.strip()})
        if not khung: return [{"content_id": int(cid), "ten": ten, "loi": f"không có khung cuối sạch (giây cấm {cam[:12]})"}]
        if os.environ.get("ETP_LOGO_CC2") == "1":   # CC2 (anh 26/11/2026): logo gốc + nút thay ô chữ tên phim — MỘT lớp / phim; không tách được logo → bỏ phim, không lùi về chữ
            lop = os.path.join(tm, f"lop-cc2-{loc}.png")
            r = subprocess.run([os.path.expanduser("~/.venvs/poster-mau/bin/python"), os.path.join(D, "lop-logo-cc2.py"), tm, cid, ten, loc, p[4] if len(p) > 4 else "", lop], capture_output=True, text=True, timeout=900)
            if r.returncode != 0: return [{"content_id": int(cid), "ten": ten, "loi": ("logo CC2: " + (r.stderr or r.stdout).strip())[-300:]}]
            j = json.loads(r.stdout.strip().splitlines()[-1]); LOGO_CC2[cid] = (lop, j.get("vnd") or 0)
        ra = []
        for tu, den in khung:   # lỗi kỹ thuật → cắt lại tại chỗ (loi_ky_thuat.py)
            ra.append(LK.thu(cat1, cid, loc, ten, src, moc, pst, tu, den, ra_dir)); ghi_lo(ra_dir, ra)
        return ra
    except Exception as e:
        return [{"content_id": int(cid), "ten": ten, "loi": str(e)[-300:]}]

def cat1(cid, loc, ten, src, moc, pst, tu, den, ra_dir):
    try:
        ra = os.path.join(ra_dir, f"{'t' if KIEU == 'tap' else 'c'}-{cid}-{int(tu)}.mp4")
        c = CQ.CTA["es" if loc == "es" else "en"]; args = [c["nut"], ra, c["giong"], c["hoi"]]   # CTA chung (cta_qc.py)
        r = subprocess.run(["python3", os.path.join(D, "cat-canh.py"), src, str(tu), str(den), pst, "-"] + args, capture_output=True, text=True, env={**os.environ, **({"ETP_LOGO": LOGO_CC2[cid][0]} if cid in LOGO_CC2 else {}), "ETP_TEN": ten, "ETP_CAM": ",".join(str(g) for g in CAM_PHIM.get(cid, []) if tu <= g <= den)})
        if r.returncode != 0: return {"content_id": int(cid), "ten": ten, "loi": (r.stdout + r.stderr)[-300:]}
        g = DL.giay(ra)
        # ĐOẠN NGẮN VẪN DÙNG (anh 07/11/2026 "thử khung ngắn 55… ảnh tĩnh 9s vẫn ok, cấm bỏ cuộc"): cắt bỏ giây cấm làm khung 65s còn 51–61s → trước bỏ cả phim.
        # Giờ chỉ bỏ khi còn dưới DAI_SAN giây.
        if g < ((den - tu) * 0.5 - 1 if KIEU == "tap" else DAI_SAN): return {"content_id": int(cid), "ten": ten, "loi": f"đoạn ra {g:.1f}s ngắn hơn khung {den - tu:.0f}s"}   # tập nguyên: không thẻ cuối + có thể đã bỏ giây cấm
        bien = {"nut_mau": os.environ.get("ETP_NUT_MAU", "do"), "the_cuoi": os.environ.get("ETP_THE_CUOI", "poster")}   # biến thể đo điểm chạm (cat-canh.py) → sổ diem_cham
        if cid in LOGO_CC2: bien["logo"] = "cc2"; bien["vnd_logo"] = LOGO_CC2[cid][1]; LOGO_CC2[cid] = (LOGO_CC2[cid][0], 0)   # tiền tách logo tính một lần / phim
        return {"content_id": int(cid), "lang": loc, "ten": ten, "tu": tu, "den": den, "het_tap": len(moc), "moc_tap": moc, "file": ra, "giay": round(DL.giay(ra), 1), "bien": bien}
    except Exception as e:
        return {"content_id": int(cid), "ten": ten, "loi": str(e)[-300:]}

if __name__ == "__main__":
    goc, tsv, ra_dir = sys.argv[1], sys.argv[2], sys.argv[3]; n = int(sys.argv[4]) if len(sys.argv) > 4 else 3
    so_ban = int(sys.argv[5]) if len(sys.argv) > 5 else 1
    os.makedirs(ra_dir, exist_ok=True)
    phim = [r for r in csv.reader(open(tsv), delimiter="\t") if len(r) >= 5]
    import xuong as XG; dem = [0]
    def lam_bao(p):
        k = lam(p, goc, ra_dir, so_ban); dem[0] += 1; XG.bao("cat", os.path.basename(ra_dir.rstrip("/")), p[3], dem[0], len(phim)); return k
    with ThreadPoolExecutor(n) as ex: kq = [k for ds in ex.map(lam_bao, phim) for k in ds]
    json.dump(kq, open(os.path.join(ra_dir, "lo.json"), "w"), ensure_ascii=False, indent=1)
    for k in kq: print(json.dumps({x: k[x] for x in k if x != "moc_tap"}, ensure_ascii=False)[:240])
