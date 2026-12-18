#!/usr/bin/env python3
"""LUẬT ETHOPEX — MỘT chỗ chấm mọi luật vận hành camp (kb #261 mục 8–8g) trên box3 (đọc API Report + chi tiết camp, khoá ở studio xv_khoa_ngoai).
Ai dùng: kiem-ngan-sach.sh (gọi tay từ Mac qua ssh) · phòng Ethopex của cty (theo dõi định kỳ, báo Telegram). CHỈ ĐỌC + BÁO — không sửa camp.
Dùng (trên box3, đã nạp .env.production):  python3 luat-ethopex.py [roi_toi_thieu=20] [spending_toi_thieu=50] [--json]
  --tong: chỉ tổng số (hôm nay / hôm qua / tháng / từ đầu + camp lãi / lỗ nhất) cho bảng ghim, không chấm luật.
  --json: in một đối tượng {luc, tang, dau_phien, giam, tat, moc30, tu_choi, gan} — mỗi mục {id, ten, chu} để máy theo dõi so trùng."""
import json, math, os, re, subprocess, sys, urllib.request, datetime as dt
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "..", "etp")); import ethopex_api as EA   # cổng chung: chỉ tài khoản nhà (anh 28/10/2026)
ARGS = [a for a in sys.argv[1:] if not a.startswith('--')]
# XEM NGƯỜI (ETP_XEM_NGUOI, anh 30/10/2026 "chỉ đề xuất, ko tự ý update"): cùng luật chấm camp của một người trong team — kho đọc bảng *_ngoai,
# xét luật ghi etp.xet_luat_ngoai, cổng chung chặn mọi lệnh ghi. apps/etp/de-xuat-ngoai.py gọi chế độ này; worker cty KHÔNG BAO GIỜ gọi.
K_CAMP, K_SO = ("etp.camp_ngoai", "etp.so_ngay_ngoai") if EA.XEM else ("etp.camp", "etp.so_ngay")
# TĂNG BẬC chỉ khi ROI tháng > 50% (Support Dol 21/10/2026: "a chỉ tăng budget những camp rois > 50% nhé") — roi_min (20) còn dùng cho luật giảm / theo dõi
ROI_TANG = 50
HQ_NHO, HQ_NHO_MIN = 0.5, 2.0   # sàn $2 (anh 28/10/2026 "cấm viết chung chung, chi nhỏ là bao nhiêu — set tối thiểu $2"): chi nhỏ = chi hôm qua < max($2, 50% ngân sách) · luật B1: chi hôm qua dưới tỷ lệ này của ngân sách hiện tại thì ROI hôm qua âm không chặn tăng trong ngày
roi_min = float(ARGS[0]) if ARGS else 20; sp_min = float(ARGS[1]) if len(ARGS) > 1 else 50; JSON = '--json' in sys.argv
BANG_LUAT = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "..", "web", "src", "lib", "etp-bang-luat.json")))   # sổ luật chung (anh 01/11/2026)
KD = BANG_LUAT["khung_doi"]   # khung máy tự đổi camp (anh 04/11/2026; 05/11 đảo: tang 21–07h · giam 15–21h · sang 07–15h) — mốc giờ luật GB / đuôi đọc từ đây, cùng worker ethopex.mjs + trang etp
TN = BANG_LUAT["tang_ngay"]   # TĂNG TRONG NGÀY (anh 12/11/2026, sổ luật chung tang_ngay): chi ≥ 30% + ROI hôm nay ≥ 50%; chi còn dưới 50% ngân sách thì ROI ≥ 100%
def tn_roi(chi, ns): return NT.tn_roi(chi, ns)   # MỘT công thức (nhip_tang.tn_roi) — cổng tăng ngoài khung sáng đọc cùng hàm
# NHỊP TĂNG (nhip_tang.py) nạp NGAY sau sổ luật: vòng xét tăng (khung tăng nhanh NT.trong_nhanh, 10/11/2026) chạy trước chỗ nạp cũ → NameError làm máy luật dừng
import importlib.util as _iu
_s = _iu.spec_from_file_location("nhip_tang", os.path.join(os.path.dirname(os.path.abspath(__file__)), "nhip_tang.py")); NT = _iu.module_from_spec(_s); _s.loader.exec_module(NT)
q = lambda s: subprocess.run(["psql", os.environ["DATABASE_URL"], "-tAc", s], capture_output=True, text=True).stdout.strip()
# API Ethopex chậm / quá giờ (23/10/2026 21:49 "The read operation timed out" thành tin báo động giả) → mọi lượt gọi tự thử lại 3 lần, nghỉ 5–10s.
# Lỗi 4xx không thử lại. Còn lỗi sau 3 lần mới vào nhóm loi_may (báo nhanh, tự xoá) — KHÔNG bao giờ nhét vào nhóm bị Meta từ chối.
import time, urllib.error
import importlib.util as _iuc   # cong nạp sớm: luật tat_tv (SQL) cần CONG.sql_roas_luat
_sc = _iuc.spec_from_file_location("etp_cong", os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "..", "etp", "cong.py")); CONG = _iuc.module_from_spec(_sc); _sc.loader.exec_module(CONG)
_goc_mo = urllib.request.urlopen
def _mo(*a, **k):
    for i in range(3):
        try: return _goc_mo(*a, **k)
        except OSError as e:
            if (isinstance(e, urllib.error.HTTPError) and e.code < 500) or i == 2: raise
            time.sleep(5 * (i + 1))
urllib.request.urlopen = _mo
T = q("select gia_tri->>'access_token' from xv_khoa_ngoai where ten='ethopex'")
BC = lambda body, t=90: EA.api("/api/v1/report", json.loads(body), t)["rows"]   # report qua cổng chung: ĐỦ MỌI TRANG + lọc tài khoản nhà (29/10/2026)
def bc(tu, den):
    body = json.dumps({"columns": ["campaign_name", "daily_budget", "spending", "roi", "profit", "cost", "revenue"], "filters": {}, "metric_conditions": [], "limit": 1000, "page": 1, "page_size": 1000, "date_from": tu, "date_to": den}).encode()
    g = {}
    for x in BC(body, 60):   # report tách dòng theo content → cộng theo camp
        a = g.setdefault(x["campaign_id"], {"ten": x["campaign_name"], "budget": float(x.get("daily_budget") or 0), "chi": 0.0, "thu": 0.0})
        a["chi"] += float(x.get("cost") or 0); a["thu"] += float(x.get("revenue") or 0); a["budget"] = max(a["budget"], float(x.get("daily_budget") or 0))
    return g
# LUẬT ĐỔI THEO DUYỆT TRÊN TELEGRAM (cty ethopex.mjs nút el:, tệp DATA/ethopex-luat-duyet.json) — mỗi khoá anh duyệt mới có hiệu lực
try: DUYET = json.load(open(os.path.join(os.environ.get("CTY_DATA_DIR", "/var/lib/cty"), "ethopex-luat-duyet.json")))
except Exception: DUYET = {}
TANG_CHOT, CHOT_GIAM, GB_9H, HIEN_CHOT = (bool(DUYET.get(k)) for k in ("tang_chot", "chot_giam", "gb_9h", "hien_chot"))
vn = dt.datetime.now(dt.timezone.utc).replace(tzinfo=None) + dt.timedelta(hours=7)
# NGÀY ETHOPEX = NGÀY UTC (07:00 → 07:00 giờ VN; Report mặc định timezone utc+00:00, đo 22/10/2026). Hỏi theo ngày VN thì 0–7h sáng VN hỏi một
# ngày UTC chưa bắt đầu → số "hôm nay" = 0 (gốc của khung đêm cũ). tang_chot duyệt → dùng ngày UTC.
nay = dt.datetime.now(dt.timezone.utc).date() if (TANG_CHOT or HIEN_CHOT) else vn.date()
d = lambda n: (nay - dt.timedelta(days=n)).isoformat()
def chot_chi():
    """SỐ HÔM NAY ĐÃ CHỐT CHI: Ethopex ghi tiền chi theo ĐỢT (giờ 14 UTC 22/10: chi $0 thu $55, giờ 15: chi $46) còn doanh thu ghi liên tục → chỉ cộng
    các giờ tới giờ cuối cùng đã có đợt chi (toàn tài khoản). → (giờ chốt UTC | None, {camp: {chi, thu}})"""
    body = json.dumps({"columns": ["hour", "campaign_name", "cost", "revenue"], "filters": {}, "metric_conditions": [], "limit": 10000, "page": 1, "page_size": 10000, "date_from": d(0), "date_to": d(0)}).encode()
    rows = BC(body, 90)
    co = [int(x.get("hour") or 0) for x in rows if float(x.get("cost") or 0) > 0]
    if not co: return None, {}
    H = max(co); g = {}
    for x in rows:
        if int(x.get("hour") or 0) > H: continue
        a = g.setdefault(x["campaign_id"], {"chi": 0.0, "thu": 0.0}); a["chi"] += float(x.get("cost") or 0); a["thu"] += float(x.get("revenue") or 0)
    return H, g
if '--tong' in sys.argv:   # bảng số rút gọn (cty ethopex.mjs bangEthopex — tin ghim phòng Ethopex): tổng hôm nay / tháng / từ đầu + camp lãi / lỗ nhất hôm nay
    def tong(g):
        chi = sum(a["chi"] for a in g.values()); thu = sum(a["thu"] for a in g.values())
        return {"chi": round(chi, 2), "thu": round(thu, 2), "lai": round(thu - chi, 2), "roi": round((thu - chi) / chi * 100, 1) if chi else None, "camp": sum(1 for a in g.values() if a["chi"] > 0)}
    h = bc(d(0), d(0)); co = [dict(id=k, ten=a["ten"][:40], lai=round(a["thu"] - a["chi"], 2), roi=round((a["thu"] - a["chi"]) / a["chi"] * 100) if a["chi"] else None, budget=a["budget"]) for k, a in h.items() if a["chi"] > 0]
    co.sort(key=lambda x: -x["lai"])
    # bảng theo NỘI DUNG (phim) như màn Report Ethopex nhóm "Content": group_by content_name, xếp ROI giảm dần (anh 21/10/2026: "trình bày được kiểu này không")
    body = json.dumps({"columns": ["content_name", "roi", "profit", "cost", "revenue"], "group_by": ["content_name"], "filters": {}, "metric_conditions": [], "limit": 1000, "page": 1, "page_size": 1000, "date_from": d(0), "date_to": d(0)}).encode()
    nd = BC(body, 60)
    nd = sorted([dict(ten=x.get("content_group_name") or "?", roi=round(x["roi"]) if x.get("roi") is not None else None, lai=round(float(x.get("profit") or 0), 2), chi=round(float(x.get("cost") or 0), 2)) for x in nd if float(x.get("cost") or 0) > 0], key=lambda x: -(x["roi"] if x["roi"] is not None else -1e9))
    if HIEN_CHOT:
        try: _H, _ = chot_chi()
        except Exception: _H = None
    print(json.dumps({"luc": f"{vn:%H:%M %d/%m}", **({"chot_toi": f"{(_H + 1 + 7) % 24:02d}:00", "ngay_tu": "07:00"} if HIEN_CHOT and _H is not None else {}), "hom": {**tong(h), "budget": round(sum(x["budget"] for x in co), 2)}, "qua": tong(bc(d(1), d(1))), "thang": tong(bc(nay.replace(day=1).isoformat(), d(0))), "tron": tong(bc("2026-01-01", d(0))),
                      "top": co[:3], "day": [x for x in co[::-1] if x["lai"] < 0][:2], "noi_dung": nd}, ensure_ascii=False)); sys.exit(0)
# KHUNG DÀI = 30 NGÀY TRƯỢT, không phải tháng lịch (anh 24/10/2026: "camp mới chạy lại tính là tháng thì không hợp lý"): tháng lịch về 1 ngày dữ liệu mỗi
# mùng 1 → luật tăng / nhân bản chấm trên một ngày. Tên biến giữ 'thang' (nhiều chỗ dùng) nhưng nghĩa = 30 ngày gần nhất; camp trẻ hơn 30 ngày thì
# đó là ROI TỪ LÚC LÊN — chữ báo ghi đúng số ngày có dữ liệu (ROI 6 ngày), không gọi là "tháng".
hom = bc(d(0), d(0)); thang = bc(d(29), d(0))
try: _tao_kho = {int(l.split("|")[0]): dt.date.fromisoformat(l.split("|")[1][:10]) for l in q(f"select camp_id, (tao at time zone 'UTC')::date from {K_CAMP} where tao is not null").splitlines() if "|" in l}
except Exception: _tao_kho = {}
def rd(cid):
    """nhãn khung dài của camp: 'ROI 6 ngày' (camp < 30 ngày: từ lúc lên) / 'ROI 30 ngày'"""
    t = _tao_kho.get(int(cid)); n = min(30, (nay - t).days + 1) if t else 30
    return f"ROI {max(n, 1)} ngày"
# chot_giam duyệt: luật giảm / tắt / so xu hướng chỉ dùng NGÀY ĐÃ KHÉP (bỏ hôm nay đang chạy, chi chưa ghi đủ): 3 ngày gần = D−3..D−1, 4 ngày trước = D−7..D−4, cộng dồn tới D−1
gan, truoc, tron = (bc(d(3), d(1)), bc(d(7), d(4)), bc("2026-01-01", d(1))) if CHOT_GIAM else (bc(d(2), d(0)), bc(d(6), d(3)), bc("2026-01-01", d(0)))
_H = None
if TANG_CHOT:   # luật tăng đọc số hôm nay ĐÃ CHỐT CHI (giữ ngân sách từ Report ngày)
    try:
        _H, _ch = chot_chi()
        hom = {cid: {**a, "chi": _ch.get(cid, {}).get("chi", 0.0), "thu": _ch.get(cid, {}).get("thu", 0.0)} for cid, a in hom.items()}
    except Exception as e: print(f"chot_chi lỗi: {e}", file=sys.stderr)
roi = lambda a: (a["thu"] - a["chi"]) / a["chi"] * 100 if a["chi"] else None
# NHÃN SỐ HÔM NAY CỦA BẢNG XÉT (anh 06/11/2026 "sao lại biểu thị khác nhau?" — #83467 ô 'nay' +188% mà thẻ luật −88%): luật tăng đọc số ĐÃ CHỐT CHI (chỉ tới giờ cuối có
# đợt chi; doanh thu giờ sau chưa có chi bị bỏ), ô 'nay' của bảng cộng cả ngày. Nhãn phải nói đó là số chốt tới mấy giờ VN, không gọi trơn "ROI hôm nay"
NHAN_HN = f"ROI hôm nay đã chốt chi (tới {(_H + 8) % 24:02d}:00 VN)" if _H is not None else "ROI hôm nay"
BAC = [x for x in BANG_LUAT["thang"] if x <= 20]   # THANG BẬC = sổ luật chung (anh 05/11/2026 duyệt: mọi bước ≤ ×1,5 — số toàn đội tăng ×>1,5 ROI +47% → −15%, 74% lần 24h sau âm; $1→$2 chấp nhận); $30 chỉ qua T30
ke = lambda b: next((x for x in BAC if x > b + 1e-9), None)
# NẮP NGÂN SÁCH THEO ROI 3 NGÀY KHÉP (Dol 09/11/2026 "30–50% ~$10 · 50–80% ~$15 · >80% ~$20, không chạy budget cao"; anh duyệt: chỉ lần TĂNG mới, camp đang chạy để yên).
# Sổ luật chung nap_tang.bac = [[ROI ≥ %, trần $ theo bậc thang]]; ROI dưới bậc thấp nhất (hoặc chưa có số 3 ngày) → trần = bậc ngay dưới. Cổng cong.kiem("tang") chặn cùng số — mọi đường tăng.
NAP_TANG = sorted((float(m), float(n)) for m, n in BANG_LUAT["nap_tang"]["bac"])
NAP_DUOI = max([x for x in BAC if x < NAP_TANG[0][1]] or [BAC[0]])
def nap_tang(r3): return max([n for m, n in NAP_TANG if r3 is not None and r3 >= m], default=NAP_DUOI)
# NẮP CAMP TRẺ (thang phiên, anh duyệt 22/11/2026; một số với cong.nap_camp): camp < nap_tre.ngay ngày khép có chi → trần theo ROI HÔM NAY
# (≥50% $9 · ≥80% $13 · ≥100% + lãi ≥ $10 → $20), lấy cao hơn nắp 3 ngày; đủ ngày khép / không đọc được → nắp 3 ngày như cũ
NAP_TRE = sorted((float(m), float(n)) for m, n in BANG_LUAT["nap_tre"]["bac"]); NAP_TRE_LAI20 = float(BANG_LUAT["nap_tre"]["lai_20"]); NAP_TRE_NGAY = int(BANG_LUAT["nap_tre"]["ngay"])
def nap_tre(r, lai): return max([n for m, n in NAP_TRE if r is not None and r >= m and (n < 20 or (lai or 0) >= NAP_TRE_LAI20)], default=None)
assert nap_tre(49, 0) is None and nap_tre(50, 0) == 9 and nap_tre(80, 0) == 13 and nap_tre(120, 9) == 13 and nap_tre(120, 10) == 20
try: NGAY_CHI = {int(a): int(b) for a, b in (l.split("|") for l in q("select camp_id, count(*) from etp.so_ngay where chi > 0 and ngay < (now() at time zone 'utc')::date group by 1").splitlines() if "|" in l)}
except Exception: NGAY_CHI = None   # đọc hỏng → không camp nào là trẻ (nắp cũ)
def la_tre(cid): return NGAY_CHI is not None and NGAY_CHI.get(int(cid), 0) < NAP_TRE_NGAY
assert nap_tang(None) == 6 and nap_tang(10) == 6 and nap_tang(30) == 9 and nap_tang(49) == 9 and nap_tang(50) == 13 and nap_tang(80) == 20 and nap_tang(300) == 20   # đổi sổ thì sửa dòng kiểm này cùng lúc
dat, theo, giam, dau_phien, moc30 = [], [], [], [], []
# LÝ DO KHÔNG TĂNG (anh 11/11/2026 "kiểm tra lại 1 loạt các camp với các điều kiện rule có bị lỗi nào nữa"): 5 camp thẻ Tăng ✓ hết mà máy không tăng, không một dòng
# nói vì sao — danh sách tăng đi qua ~10 bộ lọc (nắp ROI 3 ngày, cổng tiêu, sau lần giảm, TS, L0/H3, G10, sắp tắt) không bộ nào để lại dấu. MỌI bộ lọc tăng đi qua
# _ly_tang(cid) (cạnh _xet_luat) hỏi lại ĐÚNG các hàm lọc đó; thẻ xét luật Tăng bậc / Tăng trong ngày thêm dòng ✗ "Máy xếp tăng nhịp này" đọc lý do. Dòng lọc giữ nguyên (gác).
_KHONG_TANG = {}
# KHUNG 0–5h VN (anh 22/10/2026: "giờ đang là giờ tối ưu tốt (21h–5h sáng VN) thì phải check xem tăng được không"): qua 0h số HÔM NAY về 0 nên
# "Spending hôm nay > 50%" không bao giờ đạt đúng lúc Mỹ đang mua → trong khung này xét chi tiêu + ROI của NGÀY HÔM QUA (trọn ngày) thay cho hôm nay;
# thêm điều kiện ROI hôm qua ≥ 0% (không tăng camp vừa có một ngày lỗ).
KHUNG_DEM = 0 <= vn.hour < 5 and not TANG_CHOT   # ngày UTC (tang_chot) thì 0–5h VN số hôm nay đã có thật, không cần mượn hôm qua
LD_SIET = bool(DUYET.get("ld_siet"))
hqua = bc(d(1), d(1))
ROAS_LAI = 75; assert ROAS_LAI == BANG_LUAT["roas_lai"], "ROAS_LAI lệch sổ luật chung roas_lai (popup đồng hồ phim đọc sổ)"; _ngay3 = {1: hqua, 2: bc(d(2), d(2)), 3: bc(d(3), d(3))}   # lãi 30 ngày tối thiểu để lên ROAS (anh 29/10/2026) · ngày trọn D−1..D−3 chỉ để hiện
ROAS_LEN = BANG_LUAT["roas_len"]; ROAS_CHI, ROAS_ROI = float(ROAS_LEN["chi"]), float(ROAS_LEN["roi"])   # LÊN ROAS SỚM (Dol 09/11/2026, anh duyệt): chi 30 ngày ≥ $20 & ROI 3 ngày đã khép ≥ 50% (anh 10/11) — HOẶC với lãi ≥ $75
# CHIA NHÁNH A/B DÙNG CHUNG (AB02 G10 hồi · AB06 / AB07 tăng — gom 12/11/2026): lần A/B kiểu `kieu` đang chạy hôm nay → hàm chọn(cid) → (mã, nhánh, tên nhánh) | None.
# Camp đã mang mã A/B khác (etp.camp_ab một camp một mã) → None. Camp mới vào nhánh đang ÍT camp hơn (anh 05/11/2026 "AB phải cùng điểm xuất phát") — hai nhánh vào thành cặp.
_AB_CO = {int(x.split("|")[0]): x.split("|", 1)[1] for x in q("select camp_id || '|' || ab || '|' || nhanh from etp.camp_ab").splitlines() if x}
def _ab_lan(kieu):
    so = json.loads(q(f"select row_to_json(a)::text from etp.ab a where trang_thai = 'dang' and kieu = '{kieu}' and '{vn.date()}'::date between bat_dau and coalesce(ket_thuc, bat_dau) order by ma limit 1") or "null")
    dem = {n: sum(1 for v in _AB_CO.values() if v == f"{so['ma']}|{n}") for n in ("thu", "doi")} if so else {}
    def chon(cid):
        if not so: return None
        co = _AB_CO.get(cid)
        if co and not co.startswith(so["ma"] + "|"): return None
        if co: nh = co.split("|")[1]
        else: nh = "thu" if dem["thu"] <= dem["doi"] else "doi"; dem[nh] += 1; _AB_CO[cid] = f"{so['ma']}|{nh}"
        return so["ma"], nh, so["nhanh"][nh]["ten"]
    chon.dang = bool(so)
    # chỉ ĐỌC nhánh camp đã mang (không chia, không đổi _AB_CO) — thẻ xét luật ghi trước lúc _dat_ab chia nhánh
    chon.xem = lambda cid: (lambda co: (so["ma"], co.split("|")[1], so["nhanh"][co.split("|")[1]]["ten"]) if co and co.startswith(so["ma"] + "|") else (so["ma"], None, None))(_AB_CO.get(cid)) if so else None
    return chon
# A/B TĂNG (anh 12/11/2026 "làm theo đề xuất" — đo có đối chứng apps/etp/phan-tich/bac-doi-chung.py; hai chỗ số còn mỏng nên THỬ thay vì đổi luật thẳng):
#   tang_khung_giam (AB06): 15–21h VN (khung chỉ giảm / tắt), camp ĐÃ đủ luật tăng + đã tiêu 50–75% ngân sách + ROI hôm nay ≥ 100% → nhánh thử tăng ngay, đối chứng chờ 21h như luật
#   tang_duoi25 (AB07): khung tăng 21–07h, camp đủ mọi điều kiện Tăng bậc TRỪ spending — mới tiêu < 25% ngân sách + ROI hôm nay ≥ 100% → nhánh thử tăng, đối chứng giữ
# Luật đánh dấu ứng viên (_AB_UNG) trong vòng xét; nhánh chia ở đầu ra SAU mọi bộ lọc (nhịp, sau giảm, TS, tắt, H3) — camp bị lọc không chiếm chỗ nhánh.
# Worker (ethopex.mjs) đọc m.ab: thử → tăng, đối chứng → không tăng; ghi etp.camp_ab → sổ etp.ab_so đo.
_AB_TANG, _AB_UNG = {k: _ab_lan(k) for k in ("tang_khung_giam", "tang_duoi25")}, {}
_GIAM_NAY = KD["giam"][0] <= vn.hour < KD["giam"][1]
_TANG_NAY = (KD["tang"][0] <= vn.hour < KD["tang"][1]) if KD["tang"][0] <= KD["tang"][1] else (vn.hour >= KD["tang"][0] or vn.hour < KD["tang"][1])
for cid, a in sorted(thang.items()):
    h = hom.get(cid, {"chi": 0.0, "budget": a["budget"]}); r = roi(a)
    if KHUNG_DEM:
        y = hqua.get(cid, {"chi": 0.0, "thu": 0.0}); sp = y["chi"] / a["budget"] * 100 if a["budget"] else 0; ry = roi(y)
        nhan, them_dk = "spending hôm qua", (ry is not None and ry >= 0)
    else:
        sp = h["chi"] / a["budget"] * 100 if a["budget"] else 0; ry = None; nhan, them_dk = "spending hôm nay", True
    dong = f"#{a['ten'][:70]} · ${a['budget']:g}" + (f" → ${ke(a['budget']):g}" if ke(a['budget']) else " (trần $20)") + f" · {nhan} {sp:.0f}%" + (f" · ROI hôm qua {ry:+.0f}%" if ry is not None else "") + f" · {rd(cid)} {r:+.0f}% · lãi ${a['thu'] - a['chi']:+.2f}" if r is not None else ""
    if not dong: continue
    # TĂNG TRONG NGÀY (tang_chot duyệt, anh 22/10/2026 "nếu không tăng sẽ lỡ nhịp tối ưu và trend"): ROI hôm nay đã chốt chi ≥ 50%, đã chi ≥ 30% ngân sách,
    # ROI hôm qua ≥ 0% (camp chưa có hôm qua thì bỏ qua điều kiện này) → một bậc; nhịp ≥ 3 giờ giữa hai lần tăng vẫn do nhip_tang chặn
    # NỚI B1 (anh 26/10/2026 "theo B1"): hôm qua âm mà chi hôm qua < 50% ngân sách HIỆN TẠI (mẫu nhỏ — vừa lên bậc / mới chạy) thì bỏ qua điều kiện hôm qua.
    # Chạy lại 19–24/10: nhóm này hôm sau ROI +74% (4/6 lãi); hôm qua âm với chi ≥ 50% ngân sách hôm sau −4% (16/24 lỗ) → vẫn chặn.
    _yq = hqua.get(cid); _ryq = roi(_yq) if _yq and _yq["chi"] >= 0.3 else None; _rh = roi(h) if h.get("chi", 0) >= 0.3 else None
    _hq_nho = _ryq is not None and _ryq < 0 and _yq["chi"] < max(HQ_NHO_MIN, HQ_NHO * a["budget"])
    # + ROI KHUNG DÀI ≥ 0% (anh 29/10/2026 "OK", bản luật: 11/523 lần tăng khi ROI khung dài đang âm → sau đó ROI −34%): chỉ nhờ ROI hôm nay thì không tăng
    tb_ngay = TANG_CHOT and _rh is not None and _rh >= tn_roi(h["chi"], a["budget"]) and h["chi"] >= TN["chi"] * a["budget"] and (_ryq is None or _ryq >= 0 or _hq_nho) and r is not None and r >= 0
    if tb_ngay and not (r >= ROI_TANG and sp > sp_min and them_dk): dong += f" · ROI hôm nay (chốt chi) {_rh:+.0f}%, chi {h['chi'] / a['budget'] * 100:.0f}% ngân sách"
    if tb_ngay and _hq_nho: dong += f" · hôm qua {_ryq:+.0f}% nhưng chi ${_yq['chi']:.2f} < ${max(HQ_NHO_MIN, HQ_NHO * a['budget']):g} (max $2, 50% ngân sách) → bỏ qua (luật B1)"
    # KHÔNG TĂNG KHI HÔM NAY ĐANG LỖ (anh duyệt 23/10/2026 sau Step Back: #66055 −31% hôm nay vẫn được tăng $10 → $15 nhờ ROI tháng): ROI hôm nay
    # (số đã chốt chi, chi ≥ $0,3) < 0 → không vào danh sách tăng, kể cả máy tự tăng; ROI tháng chỉ còn là điều kiện cần.
    lo_nay = _rh is not None and _rh < 0
    _g3 = roi(gan.get(cid) or {"chi": 0.0, "thu": 0.0}); _nap = nap_tang(_g3); _ke = ke(a["budget"])   # nắp ROI 3 ngày (Dol 09/11/2026)
    _tre = la_tre(cid); _nt = nap_tre(_rh, h.get("thu", 0) - h.get("chi", 0)) if _tre else None
    if _nt and _nt > _nap: _nap = _nt   # nắp camp trẻ theo ROI hôm nay (thang phiên 22/11/2026)
    _chu_nap = (f"nắp camp trẻ ({NGAY_CHI.get(int(cid), 0)} ngày khép · ROI hôm nay {'—' if _rh is None else f'{_rh:+.0f}%'})" if _tre and _nap == (_nt or 0)
                else f"nắp ROI 3 ngày {'—' if _g3 is None else f'{_g3:+.0f}%'}")
    if _ke and _ke > _nap: dong += f" · {_chu_nap} → trần ${_nap:g}, không lên ${_ke:g}"
    # KHUNG TĂNG NHANH (anh 10/11/2026, sổ luật chung khung_doi.nhanh 21–06h; anh 19/11/2026 bỏ 08–12h vì nằm trong khung sáng): đạt NT.qua_cong (ngoài sáng = luật tang_ngay 12/11, anh 19/11/2026) → tăng, không xét ROI khung dài / hôm qua
    tb_nhanh = NT.trong_nhanh() and _rh is not None and NT.qua_cong(h["chi"], h.get("thu", 0), a["budget"])   # cổng theo giờ (21–06h = luật 12/11 tang_ngay)
    if tb_nhanh and not ((r >= ROI_TANG and sp > sp_min and them_dk) or tb_ngay): dong += f" · khung tăng nhanh: ROI hôm nay {_rh:+.0f}%, chi {h['chi'] / a['budget'] * 100:.0f}% ngân sách"
    if ((r >= ROI_TANG and sp > sp_min and them_dk) or tb_ngay or tb_nhanh) and not (_ke and _ke <= _nap and not lo_nay):
        _KHONG_TANG.setdefault(int(cid), "đã ở trần $20" if not _ke else "hôm nay đang lỗ" if lo_nay else f"{_chu_nap} → trần ${_nap:g}, không lên ${_ke:g}" + ("" if _tre else " (Dol 09/11)"))
    if ((r >= ROI_TANG and sp > sp_min and them_dk) or tb_ngay or tb_nhanh) and _ke and _ke <= _nap and not lo_nay: dat.append((cid, dong))
    _vao, _ti = bool(dat) and dat[-1][0] == cid, (h["chi"] / a["budget"] if a["budget"] else 0)   # A/B tăng — xem _AB_TANG
    if _rh is not None and _rh >= 100 and not lo_nay:
        if _vao and _GIAM_NAY and 0.5 <= _ti < 0.75 and _AB_TANG["tang_khung_giam"].dang: _AB_UNG[int(cid)] = "tang_khung_giam"
        elif not _vao and _TANG_NAY and _ti < 0.25 and r >= ROI_TANG and them_dk and _ke and _ke <= _nap and _AB_TANG["tang_duoi25"].dang:
            _AB_UNG[int(cid)] = "tang_duoi25"; dat.append((cid, dong + f" · A/B tăng sớm: mới tiêu {_ti:.0%} ngân sách, ROI hôm nay {_rh:+.0f}%"))
    elif r >= roi_min or sp > sp_min * 0.8: theo.append((cid, dong))
    # LD SIẾT (khi anh duyệt trên Telegram — DATA/ethopex-luat-duyet.json "ld_siet"): camp vừa lỗ hôm qua / lỗ cả tháng thì không tăng vì vài chục cent
    # lãi đầu phiên (22/10/2026: #65115 lên $2 nhờ lãi $0,36 buổi sáng trong khi hôm qua −86%, tháng −62%)
    _y = hqua.get(cid); _ry = roi(_y) if _y and _y["chi"] >= 0.3 else None
    ld_chan = LD_SIET and ((_ry is not None and _ry < 0) or (r is not None and r < 0))
    if h["chi"] >= (1.5 if TANG_CHOT else 0.5) and a["budget"] < 3 and not ld_chan:
        rh = (h.get("thu", 0) - h["chi"]) / h["chi"] * 100
        dich = ke(a["budget"]) or a["budget"]   # bậc KẾ trên thang (anh 05/11/2026: không nhảy $1 → $3)
        if rh > 50 and dich > a["budget"]: dau_phien.append((cid, f"#{a['ten'][:70]} · ${a['budget']:g} → ${dich} · ROI hôm nay {rh:+.0f}% · lãi hôm nay ${h.get('thu', 0) - h['chi']:+.2f}"))
    # ĐỦ TIÊU CHÍ LÊN ROAS — anh 29/10/2026: "Các camp đủ điều kiện lên roas thì lên luôn. Nới điều kiện lên roas là ROI >= 75$": MỘT điều kiện, lãi 30 ngày
    # (camp mới: từ lúc lên) ≥ $75. Thay chuẩn Support 24/10 (chi ≥ $100 · ROI ≥ 50% · ổn định 2–3 ngày trọn). Worker tự lên ROAS (cty ethopex.mjs, khối ★ LÊN ROAS);
    # gốc đã có camp ★ thì không vào lại (lọc dưới luật ROAS). 3 ngày trọn gần nhất chỉ để hiện.
    _co = [(n, x) for n, x in ((n, (_ngay3[n].get(cid) or {"chi": 0.0, "thu": 0.0})) for n in (1, 2, 3)) if x["chi"] >= 1]
    if a["thu"] - a["chi"] >= ROAS_LAI:
        _du_roas = f"lãi ≥ ${ROAS_LAI}"
    # ROI tính trên 3 NGÀY ĐÃ KHÉP gần nhất (anh 10/11/2026 "3 ngày gần nhất") — cùng số `gan` của luật NB / nắp tăng; chi = tổng 30 ngày
    elif a["chi"] >= ROAS_CHI and (_r3r := roi(gan.get(cid) or {"chi": 0.0, "thu": 0.0})) is not None and _r3r >= ROAS_ROI: _du_roas = f"chi ≥ ${ROAS_CHI:g} & ROI 3 ngày {_r3r:+.0f}% ≥ {ROAS_ROI:g}% (Dol 09/11)"
    else: _du_roas = None
    if _du_roas:
        moc30.append((cid, f"#{a['ten'][:70]} · ${a['budget']:g}/ngày · chi ${a['chi']:.2f}, lãi ${a['thu'] - a['chi']:+.2f}, {rd(cid)} {r:+.0f}% · " + " · ".join(f"{d(n)[8:10]}/{d(n)[5:7]} {roi(x):+.0f}%" for n, x in _co) + f" → {_du_roas}: lên ROAS"))
    g2, t2 = gan.get(cid), truoc.get(cid)
    if g2 and t2 and g2["chi"] >= 1.5 and t2["chi"] >= 1.5 and (g2["chi"] + t2["chi"]) >= 3:
        rg, rt = roi(g2), roi(t2)
        if rt is not None and rg is not None and ((rt >= roi_min and rg < 0) or rt - rg >= 30):
            giam.append((cid, f"#{a['ten'][:70]} · ROI 4 ngày trước {rt:+.0f}% → 3 ngày gần {rg:+.0f}% (chi ${g2['chi']:.2f})"))

def api(p):
    return json.load(urllib.request.urlopen(urllib.request.Request("https://api.ethopex.dev" + p, headers={"authorization": "Bearer " + T, "user-agent": "mos2-kiem"}), timeout=30))
api = lambda p, b=None: EA.api(p, b)   # mọi lệnh Ethopex qua cổng chung apps/etp/ethopex_api.py: danh sách đủ mọi trang + chỉ camp tài khoản nhà, lệnh ghi vào camp ngoài bị chặn (anh 28/10/2026)
_NK = None
def nhat_ky_tat(cid, luc_utc):
    """dòng nhật ký luật (studio ethopex_nhat_ky) của lệnh tắt camp này gần mốc luc_utc nhất (±20 phút)"""
    global _NK
    if _NK is None:
        _NK = json.loads(subprocess.run(["psql", os.environ["DATABASE_URL"], "-tAc", "select gia_tri::text from xv_khoa_ngoai where ten='ethopex_nhat_ky'"], capture_output=True, text=True).stdout.strip() or "[]")
    best = None
    for x in _NK:
        if x.get("viec") != "tat" or not (x.get("ok") or "đọc lại" in (x.get("loi") or "")) or int(x.get("id") or 0) != int(cid): continue   # lệnh gửi mà Ethopex áp chậm cũng là lệnh của máy (#73533)
        try: t = dt.datetime.strptime(x["luc"], "%H:%M %d/%m/%Y").replace(tzinfo=dt.timezone(dt.timedelta(hours=7)))
        except Exception: continue
        d = abs((t - luc_utc).total_seconds())
        if d <= 1200 and (best is None or d < best[0]): best = (d, x)
    return best[1] if best else None

_DG = None
def doi_gio(cid, luc_utc):
    """camp cũ nhan-ban.thay_cho tạm dừng vì đã lên lại thành camp mới (nút etp2 ▶ Lên ngay / 🕒 đổi giờ) — sổ etp.cau_hinh 'camp_doi_gio' {cũ: {moi, gio, luc}}, khớp ±20 phút"""
    global _DG
    if _DG is None:
        _DG = json.loads(subprocess.run(["psql", os.environ["DATABASE_URL"], "-tAc", "select gia_tri::text from etp.cau_hinh where khoa='camp_doi_gio'"], capture_output=True, text=True).stdout.strip() or "{}")
    x = _DG.get(str(int(cid)))
    try: return x if x and abs((dt.datetime.fromisoformat(x["luc"]) - luc_utc).total_seconds()) <= 1200 else None
    except Exception: return None

def ly_do_dong(c):
    """LÝ DO camp bị đóng (anh 21/10/2026: "lý do đóng là gì phải ghi rõ"). API Ethopex không có trường lý do → đọc lịch sử camp
    (/campaigns/<id>/history: ai đổi state → PAUSED, qua đường nào, kèm metadata) + đối chiếu luật của mình (OFF, ad bị từ chối).
    → (câu lý do | None nếu chưa từng có lệnh tắt, giờ dừng VN | None)"""
    try: ls = api(f"/api/v1/campaigns/{c['id']}/history").get("data") or []
    except Exception as e: ls = []
    h = next((x for x in ls if any(ch.get("field") == "state" and ch.get("new") == "PAUSED" for ch in x.get("changes") or [])), None)
    if not h: return (None, None)
    luc = (dt.datetime.fromisoformat(str(h["created_at"]).replace("Z", "+00:00")) + dt.timedelta(hours=7)).strftime("%H:%M %d/%m")
    md = {k: v for k, v in (h.get("metadata") or {}).items() if not k.startswith("control_") and v not in (None, "", [], {})}
    ai = h.get("actor_type") or ""
    if ai == "user":
        cau = f"tắt tay — {h.get('actor_name') or 'người dùng'} qua {h.get('source_label') or h.get('source') or '?'}"
        # tắt qua API = lệnh của mình → LUẬT + AI DUYỆT lấy từ nhật ký luật (anh 22/10/2026: "phải ghi rõ lý do tắt camp thuộc rule nào")
        if h.get("source") == "api":
            nk = nhat_ky_tat(c["id"], dt.datetime.fromisoformat(str(h["created_at"]).replace("Z", "+00:00")))
            dg = None if nk else doi_gio(c["id"], dt.datetime.fromisoformat(str(h["created_at"]).replace("Z", "+00:00")))
            # không khớp dòng nhật ký: lệnh API bằng khoá Ethopex nhà nhưng không phải lệnh máy luật đã ghi — KHÔNG phải tắt tay trên web (nguồn web thì source = web);
            # trước 02/11/2026 lệnh máy luật Ethopex áp chậm > 60 giây cũng không được ghi (#73533 L3) — nói đúng hai khả năng, không gán "tắt tay"
            cau = (f"tắt qua API — luật: {nk['luat']} · duyệt: {nk.get('ai') or '?'}" if nk else
                   f"tạm dừng vì đã lên lại thành camp #{dg['moi']} ({'hẹn ' + dg['gio'] + ' giờ VN' if dg.get('gio') else 'chạy ngay'}) theo lệnh ▶ Lên trên etp2 — camp không mất" if dg else
                   f"lệnh API bằng khoá Ethopex của {h.get('actor_name') or '?'} — không có dòng nhật ký luật khớp (script ngoài máy luật, hoặc lệnh máy luật Ethopex áp chậm chưa được ghi trước 02/11)")
    else: cau = f"{h.get('actor_type_label') or ai or 'hệ thống'} Ethopex tự tắt" + (f" ({h.get('actor_name')})" if h.get("actor_name") else "")
    if md: cau += " · " + ", ".join(f"{k}={str(v)[:40]}" for k, v in list(md.items())[:3])
    t = tron.get(c["id"]) or tron.get(str(c["id"]))
    if t and t["chi"] > 10 and roi(t) is not None and roi(t) < -50: cau += f" · khớp luật OFF (tiêu ${t['chi']:.2f}, ROI {roi(t):+.0f}%)"
    return (cau, luc)
# NHỊP TĂNG (nhip_tang.py): camp vừa tăng < 3 giờ thì KHÔNG hiện nút tăng / đầu phiên nữa — NT nạp ở đầu tệp (cạnh KD)
def _loc(ds):
    ra = []
    for cid, chu in ds:
        h_ = hom.get(cid) or hom.get(str(cid)) or {}; a_ = thang.get(cid) or thang.get(str(cid)) or {}
        _ns = a_.get("budget") or h_.get("budget")
        try: ly = NT.chan_tang(api, cid, du=NT.du_so(h_.get("chi"), h_.get("thu"), _ns), so=(h_.get("chi"), h_.get("thu"), _ns))   # thang phiên 22/11/2026: cổng hôm nay + số từ lần tăng + cặp mạnh 30'
        except Exception: ly = None
        if not ly: ra.append((cid, chu))
        else: _KHONG_TANG.setdefault(int(cid), f"nhịp tăng: {ly}")
    return ra
dat, dau_phien = _loc(dat), _loc(dau_phien)
# TĂNG LẠI sau một lần giảm: ROI phải ≥ 50% trên số TỪ NGÀY SAU lần giảm (không dùng ROI tháng cũ — tránh vòng tăng–giảm, anh 21/10/2026)
_sau = {}
def _sau_giam_ok(cid):
    g = NT.lan_giam(api, cid)
    if not g: return True
    # số TỪ NGÀY GIẢM (kể cả ngày giảm), không đợi sang hôm sau — anh 24/10/2026: hồi lại thì lên lại không mất nhịp (khoá 6 giờ ở nhip_tang)
    tu = (g[0] if (TANG_CHOT or HIEN_CHOT) else g[0] + dt.timedelta(hours=7)).date().isoformat()
    if tu > d(0): return False
    if tu not in _sau: _sau[tu] = bc(tu, d(0))
    a = _sau[tu].get(cid) or _sau[tu].get(str(cid))
    return bool(a and a["chi"] > 0 and roi(a) >= ROI_TANG)
dat = [(cid, chu) for cid, chu in dat if _sau_giam_ok(cid)]
dau_phien = [(cid, chu) for cid, chu in dau_phien if _sau_giam_ok(cid)]
# TS — SIẾT TĂNG BẬC (anh 02/11/2026 "Ok áp dụng", sau phân tích cách Kim Kiên tăng: chỉ tăng khi hôm qua + hôm nay cùng lãi đậm, xét cuối ngày). Đo 742 lần
# tăng của Nhà 19/10–01/11, ROI NGÀY KẾ TIẾP: hôm qua lãi 0–50% → +9% (185 lần, chi $1.899 — mọi khung giờ); tăng lúc 07:00–14:59 VN (ngày Ethopex chạy
# < 8 giờ) → +26%, ngoài khung → +42–45%; camp chưa có hôm qua tăng trong khung đó +2% (ngoài khung +59%). Hôm qua LỖ (luật B1 / chi nhỏ) vẫn +18–38% → không chặn.
# Chỉ áp danh sách tăng bậc (tang / tăng trong ngày / thang bộ 2); lãi đầu phiên ($1 → $2–3, đo +47–132%) và T30 giữ nguyên.
# NẠP SÁNG (anh 05/11/2026): giờ chặn TS = khung 'sang' của sổ luật chung; camp hôm nay đạt cổng NT.qua_cong (sáng: sang_nap) thì
# KHÔNG bị chặn giờ (đi được $1 → $3 → $5 trong buổi sáng, nhịp tăng ≥ 3 giờ vẫn giữ) — cùng điều kiện worker dùng để cho tăng (ethopex.mjs napDuoc)
# NỚI 11/11/2026 (Dol "ROIS > 30% là vừa" — anh "làm thế đi, cả 3 phần"): hôm qua 30–50% KHÔNG còn chặn tăng (đo 20/10–07/11: camp ROI 7 ngày ≥ 30% được tăng bậc
# → 3 ngày sau +30%, 3% lần lỗ); nắp ROI 3 ngày (nap_tang) vẫn giữ trần theo ROI. Camp 0–20% đã khoá riêng bằng H3 bên dưới.
TS_GIO, TS_HQ = tuple(KD.get("sang") or (7, 15)), 30
def _nap_sang(cid):
    h = hom.get(cid) or {}; ns = float((thang.get(cid) or {}).get("budget") or 0); ch, th = float(h.get("chi") or 0), float(h.get("thu") or 0)
    return NT.qua_cong(ch, th, ns)   # khung sáng: tiêu 50–75% + ROI hôm nay ≥ 0 (anh 12/11/2026, sổ luật khung_doi.sang_nap) — ngoài sáng: luật tang_ngay (anh 19/11/2026)
def _ts_ly(cid):
    if NT.trong_nhanh() and _nap_sang(cid): return None   # khung tăng nhanh: camp đạt cổng không bị Siết TS (anh 10/11/2026)
    if TS_GIO[0] <= vn.hour < TS_GIO[1] and not _nap_sang(cid): return f"{vn:%H:%M} — ngày Ethopex mới chạy < 8 giờ, tăng từ {TS_GIO[1]}:00 (trừ camp {NT.chu_cong()})"
    y = hqua.get(cid); ry = roi(y) if y and y["chi"] >= 0.3 else None
    if ry is not None and 0 <= ry < TS_HQ: return f"hôm qua {ry:+.0f}% (0–{TS_HQ}%)"
    return None
# MỐC SỚM NHẤT TS THÔI CHẶN (anh 10/11/2026 "phải show thời gian sẽ áp dụng sau bao lâu"): thẻ tăng bị TS chặn mang {luc (UTC ISO), can} → trang etp ghi ⏳ giờ + điều kiện.
# Chặn giờ sáng → 15:00 hôm nay (nếu hôm qua cũng 0–50% thì xét tiếp như dưới). Chặn hôm qua 0–50% → khung tăng nhanh kế (hoặc ngay nhịp tới nếu đang trong khung) khi đạt nạp sáng;
# không có khung nhanh → 07:00 hôm sau (ngày mới, "hôm qua" đổi). can = điều kiện còn phải đạt lúc đó (None = chỉ chờ giờ).
def _h3_mo(cid):   # khoá L0 / H3 chỉ đổi khi có ngày đã khép mới → sớm nhất 07:00 VN hôm sau
    t = (vn + dt.timedelta(days=1 if vn.hour >= 7 else 0)).replace(hour=7, minute=0, second=0, microsecond=0)
    return {"luc": (t - dt.timedelta(hours=7)).replace(tzinfo=dt.timezone.utc).isoformat(), "can": f"ROI 3 và 7 ngày đã khép (chi > ${DOL_CHI:g}) lên ≥ {H3_ROI}%"}
def _khoa_dol(the, cid):   # thẻ tăng của camp đang khoá L0 / H3: thêm dòng khoá, tính lại Đạt / Gần, mốc ⏳ = ngày đã khép kế
    ly = _h3_ly(cid)
    if not ly: return
    the["dk"].append([f"Khoá L0 / H3 (Dol 11/11): 3 / 7 ngày đã khép chi > ${DOL_CHI:g} mà ROI < {H3_ROI}%", ly[:40], "không chặn", False]); the["vao"] = None; the["mo"] = _h3_mo(cid)
    if the["ket"] != "khong_ap": th = sum(1 for x in the["dk"] if not x[3]); the["ket"] = "dat" if th == 0 else "gan" if th == 1 else "xa"
def _ts_mo(cid):
    can_ = lambda t=None: NT.chu_cong(None if t is None else (t - dt.timedelta(hours=7)).replace(tzinfo=dt.timezone.utc)); can = can_()   # cổng theo giờ của mốc (sáng khác đêm)
    y = hqua.get(cid); ry = roi(y) if y and y["chi"] >= 0.3 else None; hq = ry is not None and 0 <= ry < TS_HQ
    goc = vn.replace(minute=0, second=0, microsecond=0)
    utc = lambda t: (t - dt.timedelta(hours=7)).replace(tzinfo=dt.timezone.utc).isoformat()
    if TS_GIO[0] <= vn.hour < TS_GIO[1] and not hq: return {"luc": utc(goc.replace(hour=TS_GIO[1])), "can": None}
    if NT.trong_nhanh(): return {"luc": utc(vn), "can": can}
    for i in range(1, 25):
        t = goc + dt.timedelta(hours=i)
        if NT.trong_nhanh(t - dt.timedelta(hours=7)): return {"luc": utc(t), "can": can_(t)}
    return {"luc": utc((goc + dt.timedelta(days=1)).replace(hour=7)), "can": f"hôm nay chốt ROI ngoài 0–{TS_HQ}%"}
dat = [(cid, chu) for cid, chu in dat if not _ts_ly(cid)]
# LUẬT DOL (Dol 11/11/2026 "last 3, last 7 day có Cost > 10$ and ROIS < 20% là có thể Off" — anh duyệt bản chia ba phần: "làm thế đi, cả 3 phần").
# Đo 20/10–07/11 (3 ngày sau khi chạm): ROI < 0% → −1% (63% lần lỗ) · 0–20% → +13% (44% lỗ) · 20–30% → +20% · ≥ 30% → +38%. Nên KHÔNG tắt cả nhóm < 20%:
#   L0 — chi > $10 và ROI < 0% (3 HOẶC 7 ngày đã khép) → tắt hẳn (đường luật tắt chung: khung 15–21h, báo trước một nhịp, THA HÔM NAY ROI > 50%).
#   H3 — chi > $10 và ROI 0–20% → KHOÁ TĂNG (tăng bậc, lãi đầu phiên, bản thang bộ 2) + hạ về $3 khi qua cổng "không giảm camp đang lãi" (05/11/2026).
# Không áp ★ ROAS (camp ROAS có RL / R0 / G10 / L4 riêng). Số 3 / 7 ngày lấy thẳng kho etp (ngày Ethopex UTC đã khép).
DOL_CHI, L0_ROI, H3_ROI, H3_DICH = 10.0, 0, 20, 3
_dol = {}
for _l in q(f"select camp_id, coalesce(sum(chi) filter (where ngay >= '{d(3)}'), 0), coalesce(sum(thu) filter (where ngay >= '{d(3)}'), 0), sum(chi), sum(thu) from {K_SO} where ngay between '{d(7)}' and '{d(1)}' group by 1").splitlines():
    _a = _l.split("|")
    if len(_a) == 5 and _a[0].isdigit():
        _c3, _t3, _c7, _t7 = (float(x or 0) for x in _a[1:])
        _dol[int(_a[0])] = {"3": (_c3, _t3 - _c3, (_t3 - _c3) / _c3 * 100 if _c3 else None), "7": (_c7, _t7 - _c7, (_t7 - _c7) / _c7 * 100 if _c7 else None)}
def _dol_ket(cid):   # 'l0' | 'h3' | None + khung tệ nhất (số ngày, chi, lãi, ROI) — một nguồn cho danh sách máy, thẻ xét luật và khoá tăng
    k = [(n, *v) for n, v in (_dol.get(int(cid or 0)) or {}).items() if v[0] > DOL_CHI and v[2] is not None]
    if not k: return None, None
    w = min(k, key=lambda x: x[3])
    return ("l0" if w[3] < L0_ROI else "h3" if w[3] < H3_ROI else None), w
def _h3_ly(cid):
    ket, w = _dol_ket(cid)
    return f"{w[0]} ngày đã khép chi ${w[1]:.2f} · ROI {w[3]:+.0f}% (< {H3_ROI}%)" if ket else None
dat, dau_phien = ([x for x in ds if not _h3_ly(x[0])] for ds in (dat, dau_phien))   # khoá tăng L0 / H3 — trước khối bộ 2 (bản thang đọc dat + dau_phien)
# GIẢM BẬC (luật GB): chỉ trong KHUNG GIẢM / TẮT (KD.giam, 15–21h VN — anh 05/11/2026 đảo khung: tăng 21–07h, giảm/tắt 15–21h; trước: phiên sáng 6/9–13h), trên số TRỌN ngày hôm qua: ngân sách > $1, hôm qua đã tiêu ≥ 50% ngân sách, ROI hôm qua < 0% và ROI 3 ngày < 20%
# → xuống một bậc; lỗ nặng (ROI hôm qua < −50% và tiêu đủ ngân sách) → hai bậc. ROI 0–50% là VÙNG GIỮ (không tăng, không giảm).
# Camp vừa tăng mà ngày trọn kế tiếp âm → giảm luôn, không xét ROI 3 ngày (anh 24/10/2026), từng bậc một: $20 → $15 → $10.
ha = []
if KD["giam"][0] <= vn.hour < KD["giam"][1]:   # khung giảm / tắt (sổ luật chung): máy chỉ tự giảm trong khung này → GB chấm đúng lúc đó (số hôm qua đã khép từ ~9h, gb_9h không còn cần)
    for cid, a in thang.items():
        ns = a["budget"]; y = hqua.get(cid)
        if ns <= 1 or not y or y["chi"] < 0.5 * ns: continue
        ry = roi(y); g3 = gan.get(cid); r3 = roi(g3) if g3 else ry
        if ry is None or ry >= 0: continue
        # GIẢM SAU KHI TĂNG (anh 24/10/2026: "camp sau khi tăng thì hôm sau bị âm thì áp dụng rule giảm theo bậc… lên $20 nhưng hôm nay âm thì phải giảm
        # xuống $10" → "tạo thêm 1 bậc về $15 trước rồi mới về $10"): lần tăng gần nhất rơi vào 48 giờ trước đầu hôm nay → bỏ điều kiện ROI 3 ngày; xuống từng bậc.
        try: _lt = max(NT.lan_tang(api, cid) or [None], key=lambda t: t or dt.datetime.min.replace(tzinfo=dt.timezone.utc))
        except Exception: _lt = None
        _dau = dt.datetime.combine(nay, dt.time(), tzinfo=dt.timezone.utc) - (dt.timedelta(hours=7) if not (TANG_CHOT or HIEN_CHOT) else dt.timedelta(0))
        sau_tang = _lt is not None and _dau - dt.timedelta(hours=48) <= _lt < _dau - dt.timedelta(hours=12)
        if not sau_tang and r3 is not None and r3 >= 20: continue
        buoc = 2 if ry < -50 and y["chi"] >= ns else 1; dich = NT.xuong(ns, buoc)
        try: ly = NT.chan_giam(api, cid)
        except Exception: ly = None
        if dich and not ly: ha.append((cid, f"#{a['ten'][:70]} · ${ns:g} → ${dich:g} · ROI hôm qua {ry:+.0f}% (chi ${y['chi']:.2f}) · ROI 3 ngày {r3:+.0f}%" + (" · lỗ nặng: xuống 2 bậc" if buoc == 2 and not sau_tang else "") + (f" · ngày đầu sau lần tăng lúc {(_lt + dt.timedelta(hours=7)):%H:%M %d/%m} đã âm" if sau_tang else "")))
# GIẢM SỚM CAMP LỚN ROI MỎNG (Support Dol 24/10/2026, anh chuyển + "phải áp dụng sớm nhất nếu có thể để giảm chi phí"): camp ngân sách ≥ $15 tiêu đều
# (hôm qua + hôm nay đã chốt chi ≥ 1 ngày ngân sách) mà ROI gộp 1–2 ngày đó < 30% → giảm ngay trong nhịp, không chờ phiên sáng. Vừa tăng (48 giờ) mà
# hôm nay âm mà đang $20 → giảm dù ROI gộp ≥ 30%; luôn xuống MỘT bậc ($20 → $15 → $10, anh 24/10/2026). Đổi ngân sách < 6 giờ vẫn bị chan_giam chặn. Mốc an toàn giữ ROI > 50% (luật tăng).
ROI_GIAM_SOM = 30
_da_ha = {cid for cid, _ in ha}
for cid, a in thang.items():
    ns = a["budget"]
    if ns < 15 or cid in _da_ha: continue
    y, h = hqua.get(cid, {"chi": 0.0, "thu": 0.0}), hom.get(cid, {"chi": 0.0, "thu": 0.0})
    g2 = {"chi": y["chi"] + h.get("chi", 0.0), "thu": y["thu"] + h.get("thu", 0.0)}
    if g2["chi"] < ns: continue
    r2 = roi(g2); rh = roi(h) if h.get("chi", 0) >= 0.3 else None
    if r2 is None or (r2 >= ROI_GIAM_SOM and not (ns >= 20 and rh is not None and rh < 0)): continue
    try: _lt = max(NT.lan_tang(api, cid) or [None], key=lambda t: t or dt.datetime.min.replace(tzinfo=dt.timezone.utc))
    except Exception: _lt = None
    vua_tang = _lt is not None and (dt.datetime.now(dt.timezone.utc) - _lt).total_seconds() < 48 * 3600
    am = vua_tang and ns >= 20 and ((rh is not None and rh < 0) or r2 < 0)   # anh: $20 vừa tăng mà hôm nay âm → giảm, TỪNG BẬC: $15 trước rồi mới $10
    dich = NT.xuong(ns, 1)
    try: ly = NT.chan_giam(api, cid)
    except Exception: ly = None
    if dich and not ly: ha.append((cid, f"#{a['ten'][:70]} · ${ns:g} → ${dich:g} · ROI hôm qua + hôm nay {r2:+.0f}%" + (f" · hôm nay {rh:+.0f}%" if rh is not None else "") + f" (chi ${g2['chi']:.2f})" + (" · vừa tăng lên $20 mà hôm nay âm" if am else f" < {ROI_GIAM_SOM}%") + " · giảm sớm (Support)"))
# GIẢM TRONG NGÀY — ĐỐI XỨNG VỚI TĂNG TRONG NGÀY (anh 25/10/2026: "các camp âm phải có cơ chế giảm bậc giống với camp dương"): trước đây camp dương
# được tăng từng bậc ngay trong ngày, còn camp âm chỉ giảm mỗi sáng (GB, số trọn hôm qua) hoặc GIẢM SỚM (chỉ camp ≥ $15) → camp $10 / $7 / $5 âm
# cả ngày vẫn tiêu đủ. Gương của tăng trong ngày: ROI hôm nay (đã chốt chi) ≤ −5% · đã chi ≥ 30% ngân sách · ROI hôm qua < 50% (camp vừa lãi đậm
# không bị cắt vì doanh thu hôm nay về trễ) → xuống MỘT bậc, mọi mức ngân sách > $1; giảm tiếp sau lần giảm cách ≥ 3 giờ, vừa tăng mà âm thì giảm ngay (nhip_tang.chan_giam).
ROI_HQ_GIU, ROI_NAY_GIAM = 50, -5   # hôm nay phải âm rõ (≤ −5%): −0% / −2% giữa ngày thường chỉ là doanh thu về trễ
_da_ha = {cid for cid, _ in ha}
if TANG_CHOT:   # cần số hôm nay đã chốt chi (giống tăng trong ngày)
    for cid, a in thang.items():
        ns = a["budget"]
        if ns <= 1 or cid in _da_ha: continue
        h = hom.get(cid, {"chi": 0.0, "thu": 0.0})
        if h.get("chi", 0) < max(0.3 * ns, 0.3): continue
        rh = roi(h)
        if rh is None or rh > ROI_NAY_GIAM: continue
        _yq = hqua.get(cid); _ryq = roi(_yq) if _yq and _yq["chi"] >= 0.3 else None
        if _ryq is not None and _ryq >= ROI_HQ_GIU: continue
        dich = NT.xuong(ns, 1)
        try: ly = NT.chan_giam(api, cid)
        except Exception: ly = None
        if dich and not ly: ha.append((cid, f"#{a['ten'][:70]} · ${ns:g} → ${dich:g} · ROI hôm nay {rh:+.0f}% (chi ${h['chi']:.2f} = {h['chi'] / ns * 100:.0f}% ngân sách)"
                                          + (f" · ROI hôm qua {_ryq:+.0f}%" if _ryq is not None else "") + " · giảm trong ngày (đối xứng tăng trong ngày)"))
tu_choi, dong_l, loi_may = [], [], []
phim_cua, ds_camp = {}, []   # camp → content_id (camp đang chạy / đang đồng bộ) · danh sách camp (luật NB)
# camp bị Meta từ chối thì Ethopex chuyển PAUSED — trước 24/10/2026 nhánh PAUSED nuốt mất, máy thay creative không bao giờ thấy (#68876 Step Back).
# Kho etp (đồng bộ 10 phút, giao = delivery_status của ad) cho biết camp nào đang DISAPPROVED mà không phải gọi chi tiết từng camp tắt.
tc_kho = set() if EA.XEM else set(q("select camp_id from etp.camp where giao = 'DISAPPROVED' and coalesce(trang_thai, '') <> 'ARCHIVED'").split())   # camp ngoài: kho không giữ trạng thái duyệt
lich_tat = set(q("select camp_id from etp.lich_tat").split())   # camp tạm dừng vì LỊCH GIỜ (apps/etp/lich-gio.py) — không phải bị đóng, không báo
# ĐỌC SONG SONG (28/10/2026: đọc đủ 703 camp nhà → 765 lượt gọi API nối đuôi × 0,33s = 4m48s, vượt giới hạn nhịp 240s → cả nhịp Ethopex gãy 57 lượt):
# lịch sử camp đóng + chi tiết camp đang chạy nạp trước bằng 12 luồng vào _NAP; vòng dưới đọc từ đó (thiếu thì gọi như cũ)
_NAP = {}
def _nap_truoc(ds):
    from concurrent.futures import ThreadPoolExecutor
    can = []
    for c in ds:
        if c.get("state") == "ARCHIVED" or (c.get("state") == "PAUSED" and c.get("sync_status") == "error"): continue
        if c.get("state") == "PAUSED":
            if str(c["id"]) in tc_kho or str(c["id"]) in lich_tat or (c.get("sync_status") or "done") not in ("done", "synced"): continue
            can.append(f"/api/v1/campaigns/{c['id']}/history")
        else: can.append(f"/api/v1/campaigns/{c['id']}")
    def lay(p):
        try: return p, api(p)
        except Exception as e: return p, None
    with ThreadPoolExecutor(12) as ex:
        for p, d in ex.map(lay, can):
            if d is not None: _NAP[p] = d
_api_goc = api
api = lambda p, b=None: _NAP.pop(p) if b is None and p in _NAP else _api_goc(p, b)
try:
    _ds = api("/api/v1/campaigns?page_size=500")["data"]
    _cu20 = EA.camp_cu() if not EA.XEM else set()   # camp tạo trước 20/11 dừng triệt để (anh 23/11/2026): máy luật không xét, không báo, không nhân bản từ chúng
    _ds = [c for c in _ds if int(c["id"]) not in _cu20]; _nap_truoc(_ds)
    for c in _ds:
        ds_camp.append(c)
        if c.get("state") == "ARCHIVED": continue
        # sync_status 'error' KHÔNG phải "đang đồng bộ": Ethopex dừng camp kèm lỗi (Meta từ chối, lỗi đẩy FB). Trước 24/10/2026 nhánh dưới coi mọi
        # trạng thái khác done là camp mới đang đồng bộ → #68876 (PAUSED · error · DISAPPROVED lúc 07:40) bị bỏ qua im lặng, không Telegram, không tự thay.
        if c.get("state") == "PAUSED" and c.get("sync_status") == "error":
            if "DISAPPROVED" in str(c.get("error") or "").upper() or str(c["id"]) in tc_kho:
                tu_choi.append((c["id"], f"#{c['id']}: {c['name'][:60]} · ad bị Meta từ chối (camp đã bị dừng) → máy thay creative sạch cùng phim rồi bật lại"))
            else: dong_l.append((c["id"], f"#{c['id']}: {c['name'][:60]} · Ethopex dừng vì lỗi: {str(c.get('error') or '?')[:120]}"))
            continue
        if c.get("state") == "PAUSED" and str(c["id"]) in tc_kho:
            tu_choi.append((c["id"], f"#{c['id']}: {c['name'][:60]} · ad bị Meta từ chối (camp đã bị dừng) → máy thay creative sạch cùng phim")); continue
        if c.get("state") == "PAUSED" and str(c["id"]) in lich_tat: continue   # tạm dừng theo lịch giờ, máy tự bật lại khi tới khung BẬT
        if c.get("state") == "PAUSED":   # camp đã bị đóng (rule Ethopex / tay) — anh 21/10/2026: "các camp chạm rule đóng cũng gửi lên telegram"
            # camp MỚI đang đồng bộ lên FB (sync_status checking_video / checking_ads…) Ethopex để PAUSED tạm — không phải bị đóng (21/10/2026 báo nhầm #66054/#66055)
            if (c.get("sync_status") or "done") not in ("done", "synced"): continue
            a = thang.get(c["id"]) or thang.get(str(c["id"])) or {}; r = roi(a) if a else None
            ly, luc = ly_do_dong(c), None
            luc = ly[1] or ((dt.datetime.fromisoformat(str(c.get("updated_at", "")).replace("Z", "+00:00")) + dt.timedelta(hours=7)).strftime("%H:%M %d/%m") if c.get("updated_at") else "?")
            if ly[0] is None: continue   # chưa từng chạy mà cũng chưa ai tắt (đang chờ lịch / đồng bộ) — không báo
            dong_l.append((c["id"], f"#{c['id']}: {c['name'][:60]} · dừng lúc {luc} · lý do: {ly[0]}" + (f" · tháng này chi ${a['chi']:.2f}, thu ${a.get('thu', 0):.2f}" + (f", ROI {r:+.0f}%" if r is not None else "") if a else "")))
            continue
        dct = api(f"/api/v1/campaigns/{c['id']}"); ad = ((dct.get("ad_groups") or [{}])[0].get("ads") or [{}])[0]
        if ad.get("content_id"): phim_cua[c["id"]] = ad["content_id"]
        if "DISAPPROVED" in str(ad.get("error") or "") or ad.get("delivery_status") == "DISAPPROVED":
            tu_choi.append((c["id"], f"#{c['id']}: {c['name'][:60]} · ad bị Meta từ chối → Edit camp, thay creative sạch đã duyệt cùng phim (soat-camp-api.py gợi ý)"))
except Exception as e:
    loi_may.append((0, f"không đọc được chi tiết camp: {str(e)[:80]}"))
# camp bị từ chối mà thay-tu-choi.py ĐÃ XỬ XONG (sổ ethopex_tu_choi_thay_moi = đã lên camp mới thay thế; ethopex_tu_choi_bo_qua = đã báo một lần, không thay được)
# không đưa vào tu_choi nữa: trước 23/11/2026 #88925 #81616 #68850 (thay bằng camp mới 12/11) vẫn vào ⛔ mỗi nhịp → THAY bị gọi lại hoài + tin ⛔ lặp mỗi 00:xx (anh: "Cái của nợ gì đây ?")
_tc_xong = set(q("select k from xv_khoa_ngoai, jsonb_object_keys(gia_tri) k where ten in ('ethopex_tu_choi_thay_moi', 'ethopex_tu_choi_bo_qua')").split())
tu_choi = [x for x in tu_choi if str(x[0]) not in _tc_xong]
# LUẬT NB — NHÂN BẢN CAMP THẮNG (anh 22/10/2026: tự động, báo Telegram, mỗi phim tối đa 30 camp ĐANG CHẠY — camp thua tắt thì nhường chỗ cho creative mới).
# Camp đang bật, ROI tháng ≥ 100%, đã tiêu ≥ $10, ROI 3 ngày ≥ 50% (còn đang thắng) → 1 bản $1; mỗi camp gốc tối đa 1 bản / 24 giờ, mỗi phim tối đa
# 3 bản / ngày. Bản nhân bản do nhan-ban.py tạo (tên "(nhan ban N cua <gốc>)"), Phòng Ethopex tự chạy + báo 🧬.
# NỚI (anh 23/10/2026: "còn nhiều camp thắng mà sao không tự clone… tất cả chỗ này lên full là có $1000"): ROI tháng ≥ 50%, tiêu ≥ $3, ROI 3 ngày ≥ 20%,
# mỗi phim 6 bản/ngày, mỗi camp gốc 1 bản / 6 giờ (cũ 100% · $10 · 50% · 3/ngày · 24 giờ — Step Back +206% tiêu $6 không được nhân bản)
NB_ROI, NB_CHI, NB_ROI3, NB_PHIM_NGAY = 50, 3, int(BANG_LUAT["nhan_ban"]["roi3"]), int(BANG_LUAT["nhan_ban"]["phim_ngay"])   # roi3 / phim_ngay: sổ luật chung
# HAI NẤC THEO CÁCH KIÊN (anh 07/11/2026 "Áp cả 2 cho cả các phim khác", đo 07–30 ngày: gốc đạt $10/+50% chạy tiếp ROI +36%, 86% còn dương; $45/+100% → +38%, 100%):
# camp gốc tiêu ≥ $10 & ROI ≥ +50% → đủ 2 bản · tiêu ≥ $45 & ROI ≥ +100% → đủ 6 bản. Số bản = TỔNG bản đã nhân của gốc (mọi thời), thiếu bao nhiêu đề xuất bấy nhiêu
# trong MỘT nhịp (Kiên nhân 5 bản cùng phút) — bỏ nhịp "1 bản / 6 giờ" và bỏ mốc ngân sách gốc nb_ns_goc cho đường này (nhan-ban.py --nac). Vẫn giữ: ROI 3 ngày ≥ NB_ROI3, trần phim/tài khoản, NB_PHIM_NGAY, nghỉ sau lỗi.
NB_NAC = [(float(c), m, int(n)) for c, m, n in sorted(BANG_LUAT["nhan_ban"]["nac"], key=lambda x: -x[0])]   # (tiêu ≥ $, ROI ≥ %, tổng bản) — sổ luật chung
def nb_muc(chi, r): return next((n for c, m, n in NB_NAC if chi >= c and r is not None and r >= m), 0)
assert NB_NAC == [(45.0, 100, 6), (10.0, 50, 2), (3.0, 50, 1)] and nb_muc(50, 120) == 6 and nb_muc(50, 60) == 2 and nb_muc(12, 55) == 2 and nb_muc(9.9, 300) == 1 and nb_muc(3, 50) == 1 and nb_muc(2.9, 300) == 0 and nb_muc(12, 49) == 0 and nb_muc(12, None) == 0   # đổi nấc trong sổ thì sửa dòng kiểm này cùng lúc
TRAN_PHIM_CHAY = (10**6 if EA.XEM else int(float(q("select coalesce((select gia_tri::text from etp.cau_hinh where khoa = 'tran_phim'), '0')") or 0)) or 10**6)   # trần 30 camp/phim chỉ tài khoản nhà (anh 02/11/2026, đặt lại sau lần bỏ 28/10) — cùng khoá với nhan-ban.py
TRAN_NB = float(q("select coalesce((select gia_tri::text::numeric from etp.cau_hinh where khoa = 'nb_ns_goc'), (select gia_tri::text::numeric from etp.cau_hinh where khoa = 'tran_camp'), 20)") or 20)   # = nhan-ban.py: gốc ≥ nb_ns_goc ($9, anh 06/11/2026 — trước = chạm trần tran_camp $20)
nb = []
try:
    gio24 = dt.datetime.now(dt.timezone.utc) - dt.timedelta(hours=6)   # mỗi camp gốc 1 bản / 6 giờ (tên biến giữ nguyên)
    tao = lambda c: dt.datetime.fromisoformat(str(c.get("created_at")).replace("Z", "+00:00")) if c.get("created_at") else gio24 - dt.timedelta(days=1)
    goc_moi = {int(m.group(1)) for c in ds_camp if tao(c) > gio24 for m in [re.search(r"\(nhan ban \d+ cua (\d+)\)$", c.get("name", ""))] if m}   # không còn chặn (hai nấc 07/11/2026) — giữ để tin báo
    ban_tong = {}   # gốc → tổng bản đã nhân (mọi thời, mọi trạng thái) — nấc tính trên tổng này
    for c in ds_camp:
        m = re.search(r"\(nhan ban \d+ cua (\d+)\)$", c.get("name", ""))
        if m: ban_tong[int(m.group(1))] = ban_tong.get(int(m.group(1)), 0) + 1
    dang_chay, tk_cua = {}, {c["id"]: c.get("ad_account_id") for c in ds_camp}   # trần đếm theo (phim, tài khoản) — anh 02/11/2026 "theo từng tk"
    for cid, p in phim_cua.items(): dang_chay[(p, tk_cua.get(cid))] = dang_chay.get((p, tk_cua.get(cid)), 0) + 1
    ban_phim = {}   # bản đã nhân của mỗi phim trong 24 giờ — trần NB_PHIM_NGAY (anh 07/11/2026: trước đếm cửa sổ 6 giờ gio24 nên một phim ra được 24 bản/ngày)
    ngay24 = dt.datetime.now(dt.timezone.utc) - dt.timedelta(hours=24)
    for c in ds_camp:
        m = re.search(r"\(nhan ban \d+ cua (\d+)\)$", c.get("name", ""))
        if m and tao(c) > ngay24 and phim_cua.get(int(m.group(1))): ban_phim[phim_cua[int(m.group(1))]] = ban_phim.get(phim_cua[int(m.group(1))], 0) + 1
    bat = {c["id"] for c in ds_camp if c.get("state") == "ACTIVE"}
    # CỔNG BÃO HOÀ PHIM: BỎ (anh 06/11/2026 "bỏ tiêu chí ko lên camp phim bão hoà. Phim bão hoà chỉ cảnh báo") — etp.phim_bao_hoa chỉ để cảnh báo (canh-bao.py), không chặn nhân bản / thang
    # NGHỈ SAU LỖI (25/10/2026: 16.751 lần nhân bản thất bại trong nhật ký — luật đề xuất lại cùng camp bị chặn ở MỖI nhịp, #67663 3 lần / phút):
    # camp gốc nhân bản lỗi trong 6 giờ qua thì bỏ qua lượt này
    # lỗi CẤU HÌNH WORKSPACE Ethopex (tên miền chưa bật — 10/11/2026) không phải lỗi của camp → không tính nghỉ, bật lại là nhân bản ngay
    try: loi6 = {int(x) for x in q("select distinct camp_id from etp.nhat_ky where viec = 'nhan_ban' and ok is not true and luc > now() - interval '6 hours' and camp_id is not null and coalesce(loi, '') not like '%is not enabled for this traffic source%'").split()}
    except Exception: loi6 = set()
    for cid, a in sorted(thang.items(), key=lambda z: -(roi(z[1]) or 0)):
        r, g3, p = roi(a), roi(gan.get(cid) or {"chi": 0, "thu": 0}), phim_cua.get(cid)
        if cid not in bat or not p or r is None or g3 is None or g3 < NB_ROI3 or cid in loi6: continue
        if re.search(r"\(nhan ban \d+ cua \d+\)$", a["ten"]): continue   # bản nhân không làm gốc nhân tiếp — nấc tính trên camp gốc
        muc = nb_muc(a["chi"], r); thieu = muc - ban_tong.get(cid, 0)
        for _ in range(max(0, thieu)):
            if dang_chay.get((p, tk_cua.get(cid)), 0) >= TRAN_PHIM_CHAY or ban_phim.get(p, 0) >= NB_PHIM_NGAY: break
            dang_chay[(p, tk_cua.get(cid))] = dang_chay.get((p, tk_cua.get(cid)), 0) + 1; ban_phim[p] = ban_phim.get(p, 0) + 1
            nb.append((cid, f"#{a['ten'][:70]} · {rd(cid)} {r:+.0f}% · tiêu ${a['chi']:.2f} · ROI 3 ngày {g3:+.0f}% → nấc đủ {muc} bản, đã {ban_tong.get(cid, 0)} → nhân 1 bản used post (dùng lại bài đăng camp gốc) (phim {p}: {dang_chay[(p, tk_cua.get(cid))]}/{TRAN_PHIM_CHAY} camp chạy ở tài khoản này)"))
except Exception as e:
    loi_may.append((0, f"luật NB lỗi: {str(e)[:80]}"))
# CHỈ CAMP ĐANG BẬT mới vào danh sách tăng / giảm (22/10/2026: bảng đề xuất tăng #65648 SIMP NO MORE đã tắt vì phim cấm — máy tự tăng vẫn từ chối camp PAUSED,
# nhưng bảng không được đưa camp đã tắt cho anh duyệt). Không đọc được danh sách camp thì giữ nguyên (đường tăng thật vẫn tự kiểm trạng thái).
_bat = {c["id"] for c in ds_camp if c.get("state") == "ACTIVE"}
if ds_camp: dat, dau_phien, theo, giam, moc30, ha = ([x for x in ds if x[0] in _bat] for ds in (dat, dau_phien, theo, giam, moc30, ha))
# BỘ TÀI KHOẢN của từng camp (anh 23/10/2026: tên trên Telegram ghi [1]/[2] = bộ TK) — theo ad_account_id ↔ studio ethopex_bo_tk
_bo = {int(v["tk"]): k for k, v in json.loads(q("select coalesce(gia_tri, '{}'::jsonb)::text from xv_khoa_ngoai where ten='ethopex_bo_tk'") or "{}").items()}
_bo_c = {int(c["id"]): _bo.get(int(c.get("ad_account_id") or 0)) for c in ds_camp}
# THANG NHÂN BẢN — CHỈ BỘ 2 (anh 25/10/2026: "áp dụng chiến lược này cho bộ tk số 2 trước. Bộ 1 vẫn giữ nguyên"): đổi ngân sách lớn (> ~20%) là chỉnh
# sửa đáng kể → camp học lại. Bộ 2 KHÔNG tăng ngân sách camp đang chạy (không tăng bậc / đầu phiên / T30 / nhân bản $1 NB) mà mở BẢN MỚI ở bậc kế
# THANG_NB, GIỮ creative camp gốc (nhan-ban.py: như mọi clone từ 28/10/2026 — đoạn đủ trần tran_trung mới sang creative khác cùng phim; qua cổng chấm).
# Điều kiện (anh 25/10/2026 "áp dụng cho hôm nay"): camp bộ 2 chạm ĐÚNG luật tăng của bộ 1 (tăng bậc / tăng trong ngày / lãi đầu phiên — cùng mọi cổng:
# hôm nay không lỗ, tăng lại sau giảm, LD siết) → thay vì đổi ngân sách, mở một bản ở bậc kế; mỗi camp tối đa THANG_CON bản con, bản trước còn chạy thì
# không mở thêm. (Bản đầu đòi 2 ngày trọn ROI ≥ 50%: đo 25/10 bộ 2 có 0 camp đạt — không áp được hôm nay.) Bản thang chi ≥ 1 ngày ngân sách mà ROI ≤ −30% → đề xuất TẮT (anh bấm nút — luật cấm tự tắt).
# Bản thang không đi đường giảm bậc (giữ ngân sách lúc mở); camp bộ 2 cũ vẫn giảm như bộ 1. Không biết bộ (API lỗi) thì đọc kho etp — chặn tăng cho chắc.
_ch = lambda k, mac: json.loads(q(f"select gia_tri::text from etp.cau_hinh where khoa = '{k}'") or json.dumps(mac))   # một sổ với nhan-ban.py (migration 0333)
BO_THANG, THANG_NB, THANG_CON, THANG_TAT = [str(x) for x in _ch("thang_bo", ["2"])], sorted(float(x) for x in _ch("thang_muc", [1, 3, 7, 15, 30])), 2, -30
la_thang = lambda c: re.search(r"\(thang \$\d+ cua (\d+)\)$", c.get("name") or "")
bo2 = {cid for cid, b in _bo_c.items() if b in BO_THANG} | {int(x) for x in q("select camp_id from etp.camp where bo in (" + ",".join(f"'{b}'" for b in BO_THANG) + ")").split() if x.isdigit()}
_tang_bo2 = {int(x[0]) for x in dat + dau_phien if int(x[0] or 0) in bo2}
dat, dau_phien, nb = ([x for x in ds if int(x[0] or 0) not in bo2] for ds in (dat, dau_phien, nb))
_id_thang = {int(c["id"]) for c in ds_camp if la_thang(c)}
ha = [x for x in ha if int(x[0] or 0) not in _id_thang]
thang_nb, thang_tat = [], []
_thang_ly = {}   # cổng mở bản thang chặn camp nào, vì sao — hiện trong bảng xét (anh 28/10/2026 "camp này phải đủ tăng trong ngày chứ?": trước cổng chặn ngầm)
_bo_chan = {b: q(f"select etp.bo_chan_mo('{b}')") for b in BO_THANG}
# CỔNG CHI GỐC (anh 29/10/2026 "làm đi"): 13/14 bản thang mở từ camp gốc tiêu < $6/ngày → ROI −27% (so-luat 14 ngày) → chỉ mở bản thang khi camp gốc
# tiêu TRUNG BÌNH ≥ THANG_CHI_GOC $/ngày trong 3 ngày đã khép (ngày thiếu số tính $0 — camp chưa đủ 3 ngày thì chưa đủ để nhân)
THANG_CHI_GOC = float(_ch("thang_chi_goc", 6))
_chi3 = {int(l.split("|")[0]): float(l.split("|")[1]) for l in (q(f"select camp_id, sum(chi) / 3 from {K_SO} where ngay between '{d(3)}' and '{d(1)}' group by 1") or "").split("\n") if "|" in l}
try:
    _con = {}
    _la_ban_thang = lambda cid: int(cid) in _id_thang   # _id_thang: camp mang tên "(thang $N cua <gốc>)" (khai phía trên)
    for c in ds_camp:
        mt = la_thang(c)
        if mt: _con.setdefault(int(mt.group(1)), []).append(c)
    _loi6 = locals().get("loi6") or set()
    for cid, a in thang.items():
        if int(cid) not in _tang_bo2 or cid not in _bat: continue
        _bc = q(f"select etp.bo_chan_mo_camp('{_bo_c.get(int(cid)) or '2'}', {int(cid)})") if _bo_chan.get(str(_bo_c.get(int(cid)) or "2")) else ""   # bộ lỗ 3 ngày khép → không mở bản thang (0339); camp tự thắng 3 ngày khép ROI ≥ 30% thì miễn (0372, anh 30/10/2026)
        if _bc: _thang_ly[int(cid)] = f"bộ {_bo_c.get(int(cid)) or '2'} đang chặn mở bản mới: {str(_bc)[:60]}"; continue
        # THANG ĐI TỪ ĐÁY (anh 27/10/2026: "nhân bản này sai rule rồi. Phải nhân từ $1 - $3... lên cơ mà?" — #68835 $10 mở thẳng bản $15 #71957):
        # camp gốc THƯỜNG (đã được tăng bậc kiểu cũ tới $5–$20) → bản thang đầu tiên tối đa bậc thứ hai ($3); chỉ bản nhân của chính một BẢN THANG
        # mới lên bậc kế ($3 → $7 → $15 → $30)
        ns = a["budget"]; dich = next((b for b in THANG_NB if b > ns + 1e-9), None)
        if dich and not _la_ban_thang(cid): dich = min(dich, THANG_NB[1] if len(THANG_NB) > 1 else THANG_NB[0])
        if not dich: _thang_ly[int(cid)] = "hết bậc thang trên"; continue
        con = _con.get(int(cid), [])
        if len(con) >= THANG_CON: _thang_ly[int(cid)] = f"đã có {len(con)} bản thang (trần {THANG_CON})"; continue
        # bản Ethopex dựng hỏng (EA.dung_hong: tải video FB lỗi, treo 'pending' mãi) không phải "đang dựng" — trước 14/12/2026 chặn gốc vĩnh viễn
        _dang = [x for x in con if x.get("state") == "ACTIVE" or ((x.get("sync_status") or "done") not in ("done", "synced", "error") and not EA.dung_hong(x))]
        if _dang: _thang_ly[int(cid)] = "bản thang #" + ", #".join(str(x.get("id")) for x in _dang) + " đang chạy / đang dựng — chờ nó xong"; continue
        h = hom.get(cid, {"chi": 0.0, "thu": 0.0}); y = hqua.get(cid) or {"chi": 0.0, "thu": 0.0}
        if cid in _loi6: _thang_ly[int(cid)] = "nhân bản camp này lỗi gần đây"; continue
        if _chi3.get(int(cid), 0.0) < THANG_CHI_GOC: _thang_ly[int(cid)] = f"camp gốc tiêu TB ${_chi3.get(int(cid), 0.0):.2f}/ngày 3 ngày đã khép (< ${THANG_CHI_GOC:g})"; continue
        thang_nb.append((cid, f"#{a['ten'][:70]} · ${ns:g} đủ luật tăng · ROI hôm nay {(roi(h) if h.get('chi', 0) >= 0.3 else 0):+.0f}% (chi ${h.get('chi', 0):.2f})" + (f" · hôm qua {roi(y):+.0f}%" if y["chi"] >= 0.3 else "") + f" · {rd(cid)} {roi(a):+.0f}% → ${dich:g} bản mới (cùng creative gốc, đoạn đủ trần mới đổi; camp này giữ nguyên ngân sách)" + (f" · bản con thứ {len(con) + 1}" if con else "")))
    for c in ds_camp:
        if not la_thang(c) or c.get("state") != "ACTIVE": continue
        cid = c["id"]; a = tron.get(cid) or tron.get(str(cid)); ns = float((thang.get(cid) or {}).get("budget") or c.get("budget_daily") or 0)
        if a and ns and a["chi"] >= ns and roi(a) is not None and roi(a) <= THANG_TAT:
            thang_tat.append((cid, f"#{c['name'][:70]} · bản thang ${ns:g} · chi ${a['chi']:.2f} (≥ 1 ngày ngân sách) · ROI {roi(a):+.0f}% ≤ {THANG_TAT}% → TẮT"))
except Exception as e:
    loi_may.append((0, f"luật thang nhân bản lỗi: {str(e)[:80]}"))
# TẮT CHỈ XÉT CAMP ĐỦ 7 NGÀY (anh 22/10/2026: "ít nhất 7 ngày sẽ review tắt camp, chứ không tắt sớm") — camp trẻ hơn mà lỗ thì đi đường giảm bậc (GB)
TUOI_TAT = 7
_tao = {c["id"]: dt.datetime.fromisoformat(str(c["created_at"]).replace("Z", "+00:00")) for c in ds_camp if c.get("created_at")}
du_tuoi = lambda cid: cid in _tao and (dt.datetime.now(dt.timezone.utc) - _tao[cid]).days >= TUOI_TAT
tat_l = [(cid, f"#{a['ten'][:70]} · {(dt.datetime.now(dt.timezone.utc) - _tao[cid]).days} ngày · tiêu ${a['chi']:.2f} từ trước tới nay · ROI {roi(a):+.0f}% → TẮT") for cid, a in tron.items() if a["chi"] > 10 and roi(a) is not None and roi(a) < -50 and du_tuoi(cid)]
# T7 — LUẬT TẮT CỦA SUPPORT (Dol 26/10/2026: "Last 7 day, profit < 0, active day > 3, cost > $5 — những camp như này có thể off"; anh: "thêm và áp dụng rule này"):
# lấy THẲNG Report Ethopex 7 ngày ĐÃ KHÉP D−7..D−1 (thu hôm nay còn về trễ) với cột active_day của Ethopex = số ngày camp được BẬT trong kỳ — KHÔNG phải số ngày
# có chi (bản đầu đếm ngày có chi từ kho etp → 22 camp, Report của anh ra 57; anh 26/10/2026 "mày phải check lại rule"). Chỉ tắt camp đang chạy / đang tạm dừng vì lịch giờ.
T7_LAI = -1   # tắt khi lãi 7 ngày đã khép < −$1 (anh 26/10/2026: "T7 đổi là lãi 7N < -$1")
def _bc7():
    body = json.dumps({"columns": ["campaign_name", "active_day", "cost", "revenue", "profit"], "filters": {}, "metric_conditions": [], "limit": 2000, "page": 1, "page_size": 2000,
                       "date_from": (dt.datetime.now(dt.timezone.utc).date() - dt.timedelta(days=7)).isoformat(), "date_to": (dt.datetime.now(dt.timezone.utc).date() - dt.timedelta(days=1)).isoformat()}).encode()
    g = {}
    for x in BC(body, 90):
        a = g.setdefault(int(x["campaign_id"]), {"ten": x.get("campaign_name") or "", "chi": 0.0, "lai": 0.0, "ad": 0})
        a["chi"] += float(x.get("cost") or 0); a["lai"] += float(x.get("profit") or 0); a["ad"] = max(a["ad"], int(x.get("active_day") or 0))
    return g
_dc = _bat | {int(c) for c in q("select camp_id from etp.lich_tat").split() if c.isdigit()}   # trạng thái THẬT từ API (kho etp chậm 10 phút) + camp tạm dừng vì lịch
try:
    # anh 26/10/2026: "T7 đổi là lãi 7N < -$1" (bản Support: lãi < 0)
    _r7 = _bc7(); T7_DAT = {c: a for c, a in _r7.items() if a["lai"] < T7_LAI and a["chi"] > 5 and a["ad"] > 3}
except Exception as e:
    _r7 = {}; T7_DAT = {}; loi_may.append((0, f"luật T7 không đọc được Report: {str(e)[:80]}"))
# GẦN CHẠM T7 (anh 27/10/2026: etp.on.tc "cần show được camp đang chạm luật nào (chưa chạy), chuẩn bị chạm"): camp đang chạy, 7 ngày đã khép
# đã âm nhưng chưa đủ điều kiện T7 (lãi chưa < −$1, hoặc chi chưa > $5, hoặc ≤ 3 ngày bật) — chỉ báo trên etp, không làm gì
gan_t7 = [(c, f"#{a['ten'][:70]} · gần T7: 7 ngày đã khép lãi ${a['lai']:+.2f} (tắt khi < −$1) · chi ${a['chi']:.2f} (> $5) · {a['ad']} ngày bật (> 3)")
          for c, a in sorted(_r7.items(), key=lambda x: x[1]["lai"]) if c in _dc and c not in T7_DAT and a["lai"] < 0 and a["chi"] > 3]
tat7 = [(c, f"#{a['ten'][:70]} · 7 ngày đã khép: chi ${a['chi']:.2f} · lãi ${a['lai']:+.2f} · ROI {a['lai'] / a['chi'] * 100:+.0f}% · {a['ad']} ngày bật → TẮT (luật T7: lãi 7 ngày < −$1)")
        for c, a in sorted(T7_DAT.items(), key=lambda x: x[1]["lai"]) if c in _dc]
# DỪNG T7 (anh 27/10/2026: "Đặt 1 cái mới … Sau đó dừng T7") — thay bằng T2 bên dưới; giữ mã tính T7 để bật lại được, nhưng không đưa vào danh sách tắt / gần chạm
tat7, gan_t7 = [], []
# BÙ GIÁ ADSENSE CHO CAMP MỚI (anh 13/11/2026 "nếu mai thị trường hồi lại, cú sụt giảm này khiến các camp dò đường $1 có được đánh giá đúng ko?"):
# T2 · T1 · T1 24 giờ · T8 chia thu ngày đó cho hệ số giá AdSense cả chợ (apps/etp/gia_adsense.py he_so → etp.cau_hinh 'he_so_rpm', chỉ ngày giá tụt, kẹp ≥ 0,6).
# Đo 12/11/2026 (hệ số 0,80): 12 / 106 camp mới chạm T8 / T1 24 giờ chỉ vì giá tụt. Camp dò đường chỉ có 1–2 ngày số nên không bỏ ngày xấu được như camp chín (NGAY_XAU).
import gia_adsense as GA
_HS_S = GA.hs_sql("s.ngay")
try: _HS = json.loads(q("select coalesce((select gia_tri::text from etp.cau_hinh where khoa = 'he_so_rpm'), '{}')") or "{}")
except Exception: _HS = {}
CHU_BU = " ROI tính trên thu đã bù giá AdSense ngày giá cả chợ tụt (etp.cau_hinh he_so_rpm, apps/etp/gia_adsense.py — anh 13/11/2026)."
# T2 — CẮT SAU 2 NGÀY ĐẦU (anh 27/10/2026, chọn "2 ngày đầu ROI < −20%" và đặt tên T2): tín hiệu đo trên 255 camp 20–26/10 (apps/etp/phan-tich/som.py) —
# ROI gộp 2 ngày có chi ĐẦU TIÊN < −20% → chỉ 6–12% thành lãi thực về sau (đúng ở cả hai nửa thời gian), 103 camp như vậy lỗ thêm $99 nếu để chạy.
# Xét trên kho etp.so_ngay, CHỈ ngày đã khép (trước hôm nay): camp có 2–3 ngày đã khép có chi (vừa hết 2 ngày đầu — không quét lại camp già đã hồi),
# 2 ngày đầu chi ≥ T2_CHI và ROI < −20%, ROI mọi ngày đã khép vẫn < −20% → TẮT HẲN (bỏ khỏi sổ lịch, không luật nào bật lại). Camp ROAS không áp.
T2_ROI, T2_CHI = -20, 2.5   # chi 2 ngày đầu tối thiểu $2.5 (anh 27/10/2026: $1 → $5 → "hạ xuống 2.5")
# NGƯỠNG THEO NGÂN SÁCH (anh 01/11/2026 "bộ tk 2 đang lỗ khá nặng" → chọn "sửa T2 theo ngân sách"): camp $1 chi tối đa $2 trong 2 ngày → không bao giờ chạm $2.5,
# lỗ mãi không bị tắt (đo 29–31/10: bộ 2 có 45 camp $1 ROI < −30%, −$54 / 3 ngày). Ngưỡng = min($2.5, 80% ngân sách 2 ngày) — camp ≥ $2 giữ nguyên $2.5.
# CỬA SỔ 2–5 ngày đã khép có chi (trước 2–3): camp $1 già hơn 3 ngày là đúng đám đã lọt luật cũ; vẫn đòi ROI MỌI ngày đã khép < −20% nên camp đã hồi không bị đụng
T2_PHAN, T2_NGAY = 0.8, 5
t2_chi = lambda ns: min(T2_CHI, round(T2_PHAN * 2 * float(ns or 0), 2)) if ns else T2_CHI
tat2 = []
try:
    _n2 = {}
    _ns2 = {}
    for _l in q(f"select s.camp_id, s.chi, s.thu / {_HS_S}, coalesce(c.ngan_sach, 0), coalesce(c.ten, '') from {K_SO} s left join {K_CAMP} c using (camp_id) where s.ngay < '{d(0)}' and s.chi > 0 order by s.camp_id, s.ngay").splitlines():
        _p = _l.split("|", 4)
        if len(_p) == 5 and _p[0].isdigit(): _n2.setdefault(int(_p[0]), [_p[4], []])[1].append((float(_p[1]), float(_p[2]))); _ns2[int(_p[0])] = float(_p[3] or 0)
    for _c, (_ten, _ds) in _n2.items():
        if _c not in _dc or not 2 <= len(_ds) <= T2_NGAY: continue
        _c2, _t2 = _ds[0][0] + _ds[1][0], _ds[0][1] + _ds[1][1]; _ca, _ta = sum(x[0] for x in _ds), sum(x[1] for x in _ds)
        _r2, _ra = (_t2 - _c2) / _c2 * 100, (_ta - _ca) / _ca * 100
        _ng2 = t2_chi(_ns2.get(_c))
        if _c2 >= _ng2 and _r2 < T2_ROI and _ra < T2_ROI:
            tat2.append((_c, f"#{_ten[:70]} · 2 ngày đầu: chi ${_c2:.2f} · lãi ${_t2 - _c2:+.2f} · ROI {_r2:+.0f}%" + (f" · cả {len(_ds)} ngày ROI {_ra:+.0f}%" if len(_ds) > 2 else "") + f" → TẮT (luật T2: 2 ngày đầu ROI < −20%, chi ≥ ${_ng2:g})"))
    tat2.sort(key=lambda x: float(x[1].split("lãi $")[1].split(" ")[0]))
except Exception as e:
    loi_may.append((0, f"luật T2 lỗi: {str(e)[:80]}"))
# T1 — CẮT SAU NGÀY ĐẦU (anh 02/11/2026 "Thêm luật T1", sau phân tích cách Kim Kiên đóng camp: ngày đầu lỗ > 30% thì Kiên tắt 91%, Nhà giữ 99%).
# Đo 19/10–01/11: 484 camp Nhà ngày đầu ROI < −30% được chạy tiếp → chi thêm $2.817, lãi −$445 (ROI −16%), chỉ 2 camp thành camp thắng (+$134).
# Ngày có chi ĐẦU TIÊN đã khép (kho etp.so_ngay, như T2), chi ≥ min($1, 80% ngân sách), ROI < −30% (không có thu = −100%), mọi ngày đã khép vẫn < −30%;
# xét khi camp có 1–2 ngày đã khép có chi (camp già để T2 / L3 / L4). Tắt hẳn, báo trước một nhịp, cùng đường T2. Camp ROAS không áp (_bo_roas).
T1_ROI, T1_CHI, T1_PHAN = -30, 1.0, 0.8
t1_chi = lambda ns: min(T1_CHI, round(T1_PHAN * float(ns or 0), 2)) if ns else T1_CHI
# CHỜ 6 GIỜ ĐẦU NGÀY MỚI + THA CAMP HÔM NAY LÃI (anh 02/11/2026 "delay T1 khoảng 4-6 tiếng đầu ngày mới để review" → "ok. Làm luôn"; #74078 ngày đầu −34%, hôm nay +52%):
# đo 367 camp Nhà ngày đầu lỗ > 30%: ngày 2 lãi ≥ 30% (40 camp) → ngày 2 +$46, từ ngày 3 +$51 (ROI +11%); ngày 2 lãi 0–30% / lỗ → về sau −12% / −23%.
# Ngày Ethopex mới (07:00 VN) chạy chưa đủ T1_CHO giờ → chưa xét (số hôm nay còn mỏng, doanh thu về trễ); đủ giờ mà ROI hôm nay ≥ T1_THA% (chi ≥ $0.3) → tha hôm nay
T1_CHO, T1_THA = 6, 30
_gio_ngay = (vn.hour - 7) % 24
def _t1_nay(c):
    h = hom.get(c) or hom.get(str(c)) or {}
    return roi({**h, "thu": float(h.get("thu") or 0) / float(_HS.get(d(0)) or 1)}) if h.get("chi", 0) >= 0.3 else None   # hôm nay cũng bù giá AdSense
# T1 ĐÃ NHẬN (anh 05/11/2026 "T1 đến 3h chiều áp dụng thì cũng show để biết là có tiếp nhận, chỉ là chưa đến lúc"): trước T1_CHO giờ ngày mới camp đủ mọi
# điều kiện ngày đầu → danh sách t1_cho (không có 'tat' ở sổ luật → worker không làm), tab Camp hiện chip; đủ giờ thì sang tat1 như cũ (tha nếu hôm nay lãi)
T1_XET, T1_KHUNG = (7 + T1_CHO) % 24, BANG_LUAT["khung_doi"]["giam"]
tat1, t1_cho = [], []
try:
    _t2s = {x[0] for x in tat2}   # đã chạm T2 thì để T2 (một camp một luật)
    for _c, (_ten, _ds) in _n2.items():
        if _c not in _dc or _c in _t2s or not 1 <= len(_ds) <= 2: continue
        _cho = _gio_ngay < T1_CHO
        _rn = _t1_nay(_c)
        if not _cho and _rn is not None and _rn >= T1_THA: continue
        _c1, _t1 = _ds[0]; _ca, _ta = sum(x[0] for x in _ds), sum(x[1] for x in _ds)
        _r1, _ra = (_t1 - _c1) / _c1 * 100, (_ta - _ca) / _ca * 100
        _ng1 = t1_chi(_ns2.get(_c))
        if _c1 >= _ng1 and _r1 < T1_ROI and _ra < T1_ROI:
            _so1 = f"#{_ten[:70]} · ngày đầu: chi ${_c1:.2f} · lãi ${_t1 - _c1:+.2f} · ROI {_r1:+.0f}%" + (f" · cả {len(_ds)} ngày ROI {_ra:+.0f}%" if len(_ds) > 1 else "")
            if _cho: t1_cho.append((_c, _so1 + f" → T1 ĐÃ NHẬN: {T1_XET}:00 VN xét lại (hôm nay ROI ≥ {T1_THA}% thì tha), máy tắt trong khung {T1_KHUNG[0]}–{T1_KHUNG[1]}h"))
            else: tat1.append((_c, _so1 + f" → TẮT (luật T1: ngày đầu ROI < −30%, chi ≥ ${_ng1:g})"))
    for _l1 in (tat1, t1_cho): _l1.sort(key=lambda x: float(x[1].split("lãi $")[1].split(" ")[0]))
except Exception as e:
    loi_may.append((0, f"luật T1 lỗi: {str(e)[:80]}"))
# T1 THEO 24 GIỜ CHẠY (anh 05/11/2026 duyệt plan bước 5 — số toàn đội 20/10–03/11, apps/etp/phan-tich-gio.py mục A: 978 camp ROI 24 giờ chạy đầu < −50%
# → 92% lỗ triền miên, 1% hồi về ROI ≥ 30%, lãi 96h −$1,57/camp): đo trên 24 GIỜ kể từ giờ có chi đầu (etp.so_gio_camp), KHÔNG theo ngày lịch — 68% camp
# lên sau 13h nên "ngày đầu" theo lịch chỉ còn ~8 giờ và camp phải chờ 2–4 ngày mới bị xử. Camp đủ T1_24_TUOI giờ tuổi (số 24 giờ đầu đã đồng bộ trọn),
# chi 24h đầu ≥ T1_24_PHAN × ngân sách, ROI < T1_24_ROI% → tắt hẳn, cùng đường T1 (báo trước một nhịp, chỉ trong khung giảm/tắt). Không tha theo hôm nay.
T1_24_ROI, T1_24_PHAN, T1_24_TUOI = -50, 0.5, BANG_LUAT["khung_doi"]["hoc_gio"] + 1   # đủ hết giai đoạn học (sổ luật hoc_gio) + 1 giờ khép
_t24 = {}
try:
    _t1_co = {int(x[0]) for x in tat1} | {int(x[0]) for x in tat2}
    def _q_ktra(cau):   # q() nuốt lỗi SQL (stdout rỗng, không ném) → 05/11/2026 join using (camp_id) sai mà T1 24h im lặng ra 0; khối này đòi psql thoát 0
        r = subprocess.run(["psql", os.environ["DATABASE_URL"], "-v", "ON_ERROR_STOP=1", "-tAc", cau], capture_output=True, text=True)   # -v trước -c: "-tAc" lấy đối số kế làm lệnh
        if r.returncode != 0: raise RuntimeError(r.stderr.strip()[:160])
        return r.stdout.strip()
    for _l24 in _q_ktra(f"""with d as (select camp_id, min(ngay::timestamp + (gio || ' hours')::interval) t0 from etp.so_gio_camp where chi > 0 group by 1)
        select s.camp_id, extract(epoch from (now() at time zone 'utc' - d.t0)) / 3600, sum(s.chi), sum(s.thu / {_HS_S}), coalesce(c.ngan_sach, 0), coalesce(c.ten, '')
        from d join etp.so_gio_camp s on s.camp_id = d.camp_id and (s.ngay::timestamp + (s.gio || ' hours')::interval) < d.t0 + interval '24 hours'
        join etp.camp c on c.camp_id = s.camp_id where d.t0 >= now() - interval '4 days' group by 1, 2, 5, 6""").splitlines():
        _p24 = _l24.split("|", 5)
        if len(_p24) < 6: continue
        _c24, _tuoi24, _ch24, _th24, _ns24, _ten24 = int(_p24[0]), float(_p24[1]), float(_p24[2]), float(_p24[3]), float(_p24[4]), _p24[5]
        _t24[_c24] = (_tuoi24, _ch24, _th24, _ns24)
        if _tuoi24 < T1_24_TUOI or _c24 not in _dc or _c24 in _t1_co or _ch24 < max(0.3, T1_24_PHAN * _ns24): continue
        _r24 = (_th24 - _ch24) / _ch24 * 100
        if _r24 < T1_24_ROI:
            tat1.append((_c24, f"#{_ten24[:70]} · 24 giờ chạy đầu: chi ${_ch24:.2f} · lãi ${_th24 - _ch24:+.2f} · ROI {_r24:+.0f}% → TẮT (luật T1: 24 giờ chạy đầu ROI < {T1_24_ROI}%, chi ≥ {T1_24_PHAN:.0%} ngân sách)"))
except Exception as e:
    loi_may.append((0, f"luật T1 (24 giờ chạy) lỗi: {str(e)[:80]}"))
def _t24_dong(cid):
    """hàng 'T1 theo 24 giờ chạy' cho thẻ xét luật"""
    x = _t24.get(int(cid))
    if not x or x[1] < 0.3: return ["24 giờ chạy đầu (T1 theo giờ)", "chưa có số giờ", f"< {T1_24_ROI}%, chi ≥ {T1_24_PHAN:.0%} NS, tuổi ≥ {T1_24_TUOI}h", False]
    r_ = (x[2] - x[1]) / x[1] * 100
    return ["24 giờ chạy đầu (T1 theo giờ)", f"ROI {r_:+.0f}% · chi ${x[1]:.2f} · tuổi {x[0]:.0f}h", f"< {T1_24_ROI}%, chi ≥ {T1_24_PHAN:.0%} NS, tuổi ≥ {T1_24_TUOI}h", x[0] >= T1_24_TUOI and x[1] >= max(0.3, T1_24_PHAN * x[3]) and r_ < T1_24_ROI]
# T8 — CẮT SỚM 8 GIỜ CHẠY ĐẦU (anh 06/11/2026 "Áp thêm 2 luật mới luôn" — review kế hoạch scale: đóng nhanh camp âm để dành tiền cho camp mới): 8 giờ chạy đầu
# (từ giờ có chi đầu, etp.so_gio_camp) chi ≥ T8_CHI mà KHÔNG có thu hoặc ROI < T8_ROI% → tắt, KHÔNG chờ khung giảm / tắt 15–21h (sổ luật tat.moi_khung).
# Số camp Nhà ≥ 7 ngày tuổi (so_gio_camp, 06/11/2026): 115 camp chạm → về sau 0 camp thắng (chi ≥ $5, thu > 1,2 × chi), phần chạy sau 8 giờ chi $442 · lãi −$201.
# Mốc −80% KHÔNG dùng: 207 camp, 2 camp về sau thắng (#67656 cả đời lãi +$39). Xét ở tuổi ≥ T8_TUOI giờ (2 giờ đệm: thu ghi dồn theo đợt đồng bộ) và chỉ khi
# ROI từ giờ đầu tới nay vẫn < T8_ROI_NAY% (thu về muộn sau cửa sổ thì tha). Camp > 48 giờ tuổi để T1 / T2. Camp ★ ROAS không áp (_bo_roas).
# T8_ROI −95 → −80 (anh 08/11/2026 "Ok. Đổi đi", đo apps/etp/phan-tich/t8-mo-rong.py trên 445 camp nhà 20–31/10 chạy ≥ 72h: cắt 89 thay 50, tiết kiệm thêm
# so với T1 $48,6 thay $30,3, 0 camp thắng bị cắt nhầm, 2 camp hoà; KHÔNG xuống −60%: bắt nhầm 1 camp thắng). Điều kiện giờ 10 (T8_ROI_NAY) giữ — #67656 −89% ở 8h, +60% ở 10h, về sau lãi +$39.
T8_CUA, T8_TUOI, T8_CHI, T8_ROI, T8_ROI_NAY = 8, 10, 0.5, -80, -50
tat_t8, _t8 = [], {}
try:
    _t1_co = {int(x[0]) for x in tat1} | {int(x[0]) for x in tat2}
    for _l8 in _q_ktra(f"""with d as (select camp_id, min(ngay::timestamp + (gio || ' hours')::interval) t0 from etp.so_gio_camp where chi > 0 group by 1),
        s as (select s.camp_id, (s.ngay::timestamp + (s.gio || ' hours')::interval) < d.t0 + interval '{T8_CUA} hours' cua, s.chi, s.thu / {_HS_S} thu, d.t0 from d join etp.so_gio_camp s on s.camp_id = d.camp_id
              where d.t0 >= (now() at time zone 'utc') - interval '48 hours')
        select s.camp_id, extract(epoch from (now() at time zone 'utc' - s.t0)) / 3600, sum(s.chi) filter (where cua), coalesce(sum(s.thu) filter (where cua), 0), sum(s.chi), sum(s.thu), coalesce(c.ten, '')
        from s join etp.camp c on c.camp_id = s.camp_id group by 1, 2, 7""").splitlines():
        _p8 = _l8.split("|", 6)
        if len(_p8) < 7 or not _p8[2]: continue
        _c8, _tuoi8, _ch8, _th8, _cn8, _tn8, _ten8 = int(_p8[0]), float(_p8[1]), float(_p8[2]), float(_p8[3]), float(_p8[4]), float(_p8[5]), _p8[6]
        _r8, _rn8 = (_th8 - _ch8) / _ch8 * 100 if _ch8 else None, (_tn8 - _cn8) / _cn8 * 100 if _cn8 else None
        _t8[_c8] = (_tuoi8, _ch8, _th8, _r8, _rn8)
        if _tuoi8 < T8_TUOI or _c8 not in _dc or _c8 in _t1_co or _ch8 < T8_CHI or _rn8 is None or _rn8 >= T8_ROI_NAY: continue
        if _th8 == 0 or _r8 < T8_ROI:
            tat_t8.append((_c8, f"#{_ten8[:70]} · {T8_CUA} giờ chạy đầu: chi ${_ch8:.2f} · lãi ${_th8 - _ch8:+.2f} · ROI {_r8:+.0f}%" + (" (chưa có thu)" if _th8 == 0 else "") + f" · tới nay ROI {_rn8:+.0f}% → TẮT (luật T8: {T8_CUA} giờ đầu chi ≥ ${T8_CHI:g}, 0 thu hoặc ROI < {T8_ROI}%)"))
    tat_t8.sort(key=lambda x: float(x[1].split("lãi $")[1].split(" ")[0]))
except Exception as e:
    loi_may.append((0, f"luật T8 lỗi: {str(e)[:80]}"))
# LUẬT TV — TIÊU VỐNG (Dol / Ethopex 16:00 09/11/2026: mùa Ads đội Ecom lớn chạy, "camp của mình bị tiêu vống trong thời gian ngắn hoặc phân phối không đều là hỏng camp";
# anh 09/11: "tắt luôn, không cần chờ"). Đo kho 02–08/11 (467 camp-ngày thường NS ≥ $3): ngày tiêu ≥ 60% NS trước 12h UTC → ROI −2%, ngày tiêu đều → +24%.
# Camp nhà thường đang chạy, NS ≥ TV_NS, 2 ngày đã khép liền (ngày Ethopex UTC) đều tiêu sớm ≥ TV_PHAN × NS và lỗ → tắt luôn nhịp này, mọi khung giờ (sổ luật tat_tv: ngay + moi_khung). ★ ROAS không áp (_bo_roas).
TV_PHAN, TV_GIO, TV_NGAY, TV_NS = 0.6, 12, 2, 3
tat_tv, _tv = [], {}
try:
    for _lv in _q_ktra(f"""with g as (select camp_id, ngay, sum(chi) filter (where gio < {TV_GIO}) som, sum(chi) chi, sum(thu) thu from etp.so_gio_camp
                            where ngay between (now() at time zone 'utc')::date - {TV_NGAY} and (now() at time zone 'utc')::date - 1 group by 1, 2),
        x as (select g.*, k.ten, k.ngan_sach ns from g join etp.camp k using (camp_id) where not {CONG.sql_roas_luat('k')} and k.ngan_sach >= {TV_NS})
        select camp_id, min(ten), min(ns), count(*) filter (where som >= {TV_PHAN} * ns and thu < chi), sum(chi), sum(thu),
               string_agg(to_char(ngay, 'DD/MM') || ': trước 19h VN chi $' || round(coalesce(som, 0)::numeric, 2) || ' = ' || round(100 * coalesce(som, 0) / ns) || '% NS $' || ns || ' · cả ngày ROI ' || coalesce(round(100 * (thu - chi) / nullif(chi, 0))::text, '—') || '%', ' · ' order by ngay)
        from x group by 1""").splitlines():
        _pv = _lv.split("|", 6)
        if len(_pv) < 7: continue
        _cv, _tenv, _nsv, _nv, _chv, _thv, _chuv = int(_pv[0]), _pv[1], float(_pv[2] or 0), int(_pv[3] or 0), float(_pv[4] or 0), float(_pv[5] or 0), _pv[6]
        _tv[_cv] = (_nv, _chv, _thv, _chuv)
        if _cv not in _dc or _nv < TV_NGAY: continue
        tat_tv.append((_cv, f"#{_tenv[:70]} · ${_nsv:g}/ngày · {TV_NGAY} ngày khép liền tiêu ≥ {TV_PHAN:.0%} NS trước {TV_GIO}h UTC mà lỗ ({_chuv}) · chi ${_chv:.2f} · lãi ${_thv - _chv:+.2f} · ROI {((_thv - _chv) / _chv * 100) if _chv else 0:+.0f}% → TẮT (luật TV: Meta phân phối lệch mùa Ads)"))
except Exception as e:
    loi_may.append((0, f"luật TV lỗi: {str(e)[:80]}"))
def _tv_the(cid):
    """thẻ xét luật TV — cùng số với danh sách tat_tv"""
    # khuôn thẻ = DANH SÁCH dòng [tên, số, ngưỡng, đạt] như _t8_the (09/11/2026 trả một dòng → _xet_luat chết "'bool' object is not subscriptable",
    # etp.xet_luat ngừng ghi 16:08 09/11 → 10/11 trang hiện chip tăng / tắt theo số cũ gần 20 giờ); lo = đúng / sai (camp có đang lỗ trong khung luật)
    x = _tv.get(int(cid)); nguong = f"chi trước {(TV_GIO + 7) % 24}h VN ({TV_GIO}h UTC) ≥ {TV_PHAN:.0%} ngân sách & ngày đó lỗ · NS ≥ ${TV_NS:g}"
    # ngưỡng ghi THẲNG trong tên điều kiện (anh 10/11/2026 "có ngưỡng thì phải ghi cụ thể vào đây"): bảng hover hẹp hay mất cột Ngưỡng
    dk = [[f"{TV_NGAY} ngày đã khép liền: chi trước {(TV_GIO + 7) % 24}h VN ≥ {TV_PHAN:.0%} ngân sách VÀ ngày đó lỗ (camp ≥ ${TV_NS:g})", "chưa có số giờ" if not x else f"{x[0]}/{TV_NGAY} ngày", f"{TV_NGAY}/{TV_NGAY} ngày", bool(x) and x[0] >= TV_NGAY]]
    if x: dk.append(["Từng ngày", (x[3] or "—")[:90], nguong, x[0] >= TV_NGAY])
    return dk, ((x[2] - x[1]) < 0 if x and x[1] else False)   # chưa có số giờ → không phải "gần" (10/11/2026: TV hiện Gần cho camp chưa có số)

def _t8_the(cid):
    """thẻ xét luật T8 — cùng số với danh sách tat_t8"""
    x = _t8.get(int(cid))
    dk = [["Tuổi từ giờ có chi đầu", "—" if not x else f"{x[0]:.0f} giờ", f"{T8_TUOI}–48 giờ", bool(x) and T8_TUOI <= x[0] <= 48],
          [f"Chi {T8_CUA} giờ đầu", "—" if not x else f"${x[1]:.2f}", f"≥ ${T8_CHI:g}", bool(x) and x[1] >= T8_CHI],
          [f"Thu / ROI {T8_CUA} giờ đầu", "—" if not x else ("0 thu" if x[2] == 0 else f"{x[3]:+.0f}%"), f"0 thu hoặc < {T8_ROI}%", bool(x) and (x[2] == 0 or (x[3] is not None and x[3] < T8_ROI))],
          ["ROI từ giờ đầu tới nay", "—" if not x or x[4] is None else f"{x[4]:+.0f}%", f"< {T8_ROI_NAY}%", bool(x) and x[4] is not None and x[4] < T8_ROI_NAY]]
    return dk, (x[4] < 0 if x and x[4] is not None else None)
# D24 — CAMP CÓ KHOẢNG DỪNG > 24 GIỜ → TẮT NGAY (anh 29/10/2026 "camp bị 1 khoảng dừng > 24h cũng dừng ngay lập tức"): từ ngày chi đầu tiên tới hôm qua
# (ngày đã khép, kho etp.so_ngay) có ít nhất MỘT ngày trọn không chi = camp đã đứng ≥ 24 giờ (tắt rồi bật lại, hoặc Meta ngừng phân phối) → tắt hẳn như T2,
# không xét lãi lỗ (anh lệnh). Đo 29/10: 11/326 camp đang chạy dính, cùng nghỉ 23–25/10. Camp ROAS không áp (_bo_roas).
tat_d24 = []
_D24_TH = {}   # camp → (số ngày có chi, ngày trọn không chi) TÍNH TRƯỚC khi bỏ ngày thị trường xấu — thẻ xét D24 đọc đúng số này (11/11/2026: thẻ đọc _ng đã cắt 28–30/10 → 10 camp lãi hiện ✕ D24 giả)
try:
    _hq = dt.date.fromisoformat(d(1)); _ng = {}
    # ngày camp nghỉ theo LUẬT NC (lich-gio.py, sổ etp.cau_hinh 'nc') không tính là khoảng dừng — NC tự bật lại hôm sau rồi tự xét tắt
    _nc = {int(k): {dt.date.fromisoformat(x) for x in (v.get("ngay") or [])} for k, v in json.loads(q("select coalesce((select gia_tri::text from etp.cau_hinh where khoa = 'nc'), '{}')") or "{}").items()}
    for _l in q(f"select s.camp_id, s.ngay, s.chi, s.thu, coalesce(s.ngan_sach, 0), coalesce(c.ten, '') from {K_SO} s left join {K_CAMP} c using (camp_id) where s.ngay < '{d(0)}' and s.chi > 0 order by s.camp_id, s.ngay").splitlines():
        _p = _l.split("|", 5)   # (ngày, chi, thu, ngân sách ngày đó — L3 đo ngưỡng chi theo nó)
        if len(_p) == 6 and _p[0].isdigit(): _ng.setdefault(int(_p[0]), [_p[5], []])[1].append((dt.date.fromisoformat(_p[1]), float(_p[2]), float(_p[3]), float(_p[4] or 0)))
    for _c, (_ten, _ds) in _ng.items():
        _co = {x[0] for x in _ds}; _thieu = [_ds[0][0] + dt.timedelta(days=i) for i in range((_hq - _ds[0][0]).days + 1)]; _thieu = [x for x in _thieu if x not in _co and x not in _nc.get(_c, ())]
        _D24_TH[_c] = (len(_ds), _thieu)
        if _c not in _dc or not _thieu: continue
        _ca, _ta = sum(x[1] for x in _ds), sum(x[2] for x in _ds)
        tat_d24.append((_c, f"#{_ten[:70]} · không chi {len(_thieu)} ngày ({', '.join(f'{x:%d/%m}' for x in _thieu[:4])}{'…' if len(_thieu) > 4 else ''}) · cả {len(_ds)} ngày có chi: chi ${_ca:.2f} · lãi ${_ta - _ca:+.2f} · ROI {(_ta - _ca) / _ca * 100:+.0f}% → TẮT (luật D24: có khoảng dừng > 24 giờ)"))
    tat_d24.sort(key=lambda x: float(x[1].split("lãi $")[1].split(" ")[0]))
except Exception as e:
    loi_may.append((0, f"luật D24 lỗi: {str(e)[:80]}"))
_D24 = {x[0]: x for x in tat_d24}
# NGÀY THỊ TRƯỜNG XẤU (anh 09/11/2026, apps/etp/cong.py ngay_xau): camp ngân sách ≥ $10 hoặc ★ ROAS → bỏ các ngày đó khỏi số ngày (_ng) trước khi L3 / L4 / G10 xét;
# L3 lấy 3 ngày khép gần nhất KHÔNG xấu thay vì 3 ngày lịch. Camp nhỏ hơn giữ nguyên.
NGAY_XAU, _CHIN = set(), set()
try:
    import importlib.util as _iux
    _sx = _iux.spec_from_file_location("etp_cong_x", os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "..", "etp", "cong.py")); _CX = _iux.module_from_spec(_sx); _sx.loader.exec_module(_CX)
    NGAY_XAU = {dt.date.fromisoformat(k) for k in _CX.ngay_xau(q)}
    _roas_x = {int(x) for x in q(f"select c.camp_id from etp.camp c where {_CX.sql_roas_luat('c')}").split() if x.isdigit()}
    _CHIN = {c for c in _ng if float((thang.get(c) or thang.get(str(c)) or {}).get("budget") or 0) >= _CX.NGAY_XAU_NS or c in _roas_x}
    for c in _CHIN: _ng[c][1] = [x for x in _ng[c][1] if x[0] not in NGAY_XAU]
except Exception as e:
    loi_may.append((0, f"ngày thị trường xấu lỗi: {str(e)[:80]}"))
def _d3_cua(c):
    """3 ngày khép gần nhất cho L3: camp chín bỏ qua ngày xấu (lùi thêm), camp khác đúng D−1..D−3"""
    if c not in _CHIN or not NGAY_XAU: return _d3
    return [x for x in (dt.date.fromisoformat(d(i)) for i in range(1, 10)) if x not in NGAY_XAU][:3]
# L3 — LỖ 3 NGÀY ĐÃ KHÉP LIỀN → TẮT (anh 29/10/2026: "theo hướng dẫn Ethopex không có điều kiện giảm; ROI âm liên tục thì tắt camp luôn" → "làm 1+2"):
# 3 ngày đã khép gần nhất (D−1..D−3) NGÀY NÀO cũng chi ≥ L3_CHI và thu < chi → tắt hẳn như T2 / D24. Đo 29/10 (21 ngày): sau 3 ngày lỗ liền, 2 ngày kế
# cộng lãi $0 (hoà) → tắt không mất gì, giải phóng ngân sách; mốc 2 ngày KHÔNG dùng vì 25% camp lỗ 2 ngày liền hồi lại lãi. Camp ROAS không áp (_bo_roas).
# Ngưỡng chi mỗi ngày = min($1, 60% ngân sách ngày đó) (anh 01/11/2026 #69314: camp $1 chi $0.7–0.98/ngày lỗ 5 ngày liền mà không tắt — $1 cứng không bao giờ chạm).
# Đo 21 ngày: 116 camp lọt $1 cứng nhưng dính ngưỡng mới, 3 ngày KẾ chi $84 · lãi −$27 · ROI −32%.
L3_CHI, L3_PHAN = 1.0, 0.6
# ĐUÔI NGÀY KẾ (anh 03/11/2026, chọn "Cả hai": #65714 / #65736 / #72920 / #73282 bị G10 tắt 07:48 khi ngày mới vừa mở — "thêm đoạn đuôi trong ngày tiếp theo"):
# L3 / G10 tới ngưỡng thì CHƯA tắt ngay — cho chạy phần đầu ngày đang chạy tới khi chi ≥ DUOI_PHAN ngân sách hoặc tới DUOI_GIO giờ VN; đoạn đuôi đó
# cũng dưới ngưỡng của luật thì mới tắt, có lãi đạt ngưỡng thì giữ (ngày đó khép xong luật xét lại với số mới).
DUOI_PHAN, DUOI_GIO = 0.5, KD["giam"][0]   # mốc đuôi = đầu khung giảm / tắt (anh 05/11/2026; trước 19h → chỉ còn 19–21h để xử, đuôi dính giờ xấu 15–19h)
cho_duoi = []
def duoi(c, ns, nguong, ten_, luat_):
    """→ True = được tắt; False = chờ đuôi / đuôi đạt ngưỡng (đã ghi cho_duoi)"""
    h = hom.get(c) or hom.get(str(c)) or hom.get(int(c)) or {}
    ch, th = float(h.get("chi") or 0), float(h.get("thu") or 0)
    du = ch >= DUOI_PHAN * float(ns or 0) or vn.hour >= DUOI_GIO
    r = (th - ch) / ch * 100 if ch else None
    if not du:
        cho_duoi.append((c, f"#{ten_[:70]} · {luat_} tới ngưỡng — chờ đuôi ngày đang chạy: chi ${ch:.2f}/{DUOI_PHAN:.0%} × ${float(ns or 0):g}, tới {DUOI_GIO}:00 VN mới xét")); return False
    if r is not None and r >= nguong:
        cho_duoi.append((c, f"#{ten_[:70]} · {luat_} tới ngưỡng nhưng đuôi ngày đang chạy lãi: chi ${ch:.2f} · ROI {r:+.0f}% ≥ {nguong}% → GIỮ")); return False
    return True
l3_chi = lambda ns: min(L3_CHI, round(L3_PHAN * float(ns), 2)) if ns else L3_CHI
tat_l3 = []
try:
    _d3 = [dt.date.fromisoformat(d(i)) for i in (1, 2, 3)]
    for _c, (_ten, _ds) in _ng.items():
        if _c not in _dc or _c in _D24: continue
        _m = {x[0]: x for x in _ds}
        _d3c = _d3_cua(_c)
        if not all(k in _m and _m[k][1] >= l3_chi(_m[k][3]) and _m[k][2] < _m[k][1] for k in _d3c): continue
        _ca, _ta = sum(_m[k][1] for k in _d3c), sum(_m[k][2] for k in _d3c)
        if not duoi(_c, _m[_d3c[0]][3], 0, _ten, "L3"): continue
        tat_l3.append((_c, f"#{_ten[:70]} · 3 ngày đã khép lỗ liền: chi ${_ca:.2f} · lãi ${_ta - _ca:+.2f} · ROI {(_ta - _ca) / _ca * 100:+.0f}% → TẮT (luật L3: lỗ 3 ngày đã khép liền, mỗi ngày chi ≥ min(${L3_CHI:g}, {L3_PHAN:.0%} ngân sách))"))
    tat_l3.sort(key=lambda x: float(x[1].split("lãi $")[1].split(" ")[0]))
except Exception as e:
    loi_may.append((0, f"luật L3 lỗi: {str(e)[:80]}"))
# L7 — LỖ ĐỀU 7 NGÀY → TẮT (anh 29/10/2026 "làm luôn đi", sau #68738: $1/ngày lỗ 5/6 ngày, ROI −51%, lọt mọi luật — L3 đòi chi ≥ $1 mỗi ngày,
# T2 đòi 2 ngày đầu ≥ $2.5, OFF đòi tiêu > $10): 7 ngày đã khép (D−1..D−7) chi ≥ L7_CHI, ≥ L7_NGAY ngày có chi, ROI < L7_ROI% → tắt hẳn.
# Đo 29/10: 26 camp đang chạy dính, 7 ngày chi $164 · lãi −$75 · ROI −46%. Camp ROAS không áp (_bo_roas).
# L7 ĐANG DỪNG từ 29/10/2026 (anh "Sao ko thêm L4, tắt L7?") — thay bằng L4 bên dưới; L7 chỉ còn trong bảng xét để đối chiếu, không xếp camp nào.
L7_CHI, L7_NGAY, L7_ROI = 5.0, 5, -30
tat_l7 = []
# L4 — LỖ ĐỀU ≥ 4 NGÀY → TẮT (anh 29/10/2026 "L4 bật đi", sau #68970 lọt L7 ở −29%): 7 ngày đã khép, ≥ L4_NGAY ngày có chi, chi ≥ L4_CHI, ROI < L4_ROI% → tắt hẳn.
# Đo camp $1: 130 camp lỗ < −20% sau 4 ngày có chi, phần chạy tiếp chi $149 lãi −$38 (ROI −25%), 12 camp gỡ được cộng chỉ +$9.5, không camp nào thành camp thắng.
# ĐỔI 30/11/2026 (anh, etp2 #1998 "phải là cả 4 ngày gần nhất đều có ROI âm chứ ko phải ROI tổng"): bỏ ROI cộng 7 ngày < −20%; nay 4 ngày có chi GẦN NHẤT
# trong 7 ngày đã khép phải TỪNG ngày ROI < L4_ROI% (âm). Một ngày lãi trong 4 ngày đó = không chạm. Giữ ≥ L4_NGAY ngày có chi + chi 7 ngày ≥ L4_CHI.
L4_CHI, L4_NGAY, L4_ROI = 5.0, 4, 0
def _l4_gan(ds, d7):   # 4 ngày có chi gần nhất trong 7 ngày đã khép — DÙNG CHUNG luật tắt + thẻ xét luật (không lệch hai đầu)
    return sorted(x for x in ds if x[0] in d7)[-L4_NGAY:]
def _l4_lo(x): return x[1] > 0 and (x[2] - x[1]) / x[1] * 100 < L4_ROI
try: _ROAS = (CONG.camp_roas() | {int(c["id"]) for c in ds_camp if CONG.la_roas(c)}) - CONG.camp_clone_doi()   # clone camp đội = camp thường (anh 23/11/2026, cong.sql_clone_doi)
except Exception as e: _ROAS = {int(c["id"]) for c in ds_camp if CONG.la_roas(c)}; loi_may.append((0, f"không đọc được danh sách camp ROAS trong kho: {str(e)[:80]}"))
# L4 ÁP CẢ ★ ROAS (anh 03/11/2026 "set rule thế nào để nó tự xử lý": 11 camp ROAS Number One tiêu $3–9/ngày, lỗ dồn −13%, lọt RL / R0 / G10 — RL đòi
# 2 ngày chi > $20, G10 đòi 3 ngày chi ≥ 1 ngày ngân sách; camp ROAS tiêu ít mà lỗ đều không luật nào xử). Cùng ngưỡng L4 đã đo trên camp thường.
tat_l4 = []
try:
    _d7 = {dt.date.fromisoformat(d(i)) for i in range(1, 8)}
    _l3id = {x[0] for x in tat_l3}
    for _c, (_ten, _ds) in _ng.items():
        if _c not in _dc or _c in _D24 or (_c in _l3id and _c not in _ROAS): continue   # camp ROAS: L3 / D24 không áp (_bo_roas) → L4 xét luôn
        _x = [x for x in _ds if x[0] in _d7]
        _ca, _ta = sum(x[1] for x in _x), sum(x[2] for x in _x)
        _g4 = _l4_gan(_ds, _d7)
        if len(_x) < L4_NGAY or _ca < L4_CHI or not all(_l4_lo(x) for x in _g4): continue
        if not duoi(_c, max(_ds)[3], L4_ROI, _ten, "L4"): continue   # chờ đuôi ngày đang chạy (anh 01/12/2026 #110797: "đang chuẩn bị cắt thì lại dựng ngược lên")
        tat_l4.append((_c, f"#{_ten[:70]} · 4 ngày có chi gần nhất ĐỀU lỗ: {', '.join(f'{x[0]:%d/%m} {(x[2] - x[1]) / x[1] * 100:+.0f}%' for x in _g4)} · 7 ngày đã khép: {len(_x)} ngày có chi · chi ${_ca:.2f} · lãi ${_ta - _ca:+.2f} · ROI {(_ta - _ca) / _ca * 100:+.0f}% → TẮT (luật L4: cả {L4_NGAY} ngày có chi gần nhất ROI < {L4_ROI}%, chi 7 ngày ≥ ${L4_CHI:g})"))
    tat_l4.sort(key=lambda x: float(x[1].split("lãi $")[1].split(" ")[0]))
except Exception as e:
    loi_may.append((0, f"luật L4 lỗi: {str(e)[:80]}"))
tat_l0 = []   # L0 — luật Dol phần 1 (xem khối LUẬT DOL ở trên)
try:
    _da_l = {x[0] for v in (tat_l3, tat_l4, tat_d24) for x in v}
    for _c, (_ten, _ds) in _ng.items():
        if _c not in _dc or _c in _ROAS or _c in _da_l: continue
        _k, _w = _dol_ket(_c)
        if _k == "l0" and duoi(_c, max(_ds)[3] if _ds else 0, L0_ROI, _ten, "L0"): tat_l0.append((_c, f"#{_ten[:70]} · {_w[0]} ngày đã khép: chi ${_w[1]:.2f} · lãi ${_w[2]:+.2f} · ROI {_w[3]:+.0f}% → TẮT (luật L0: 3 hoặc 7 ngày đã khép chi > ${DOL_CHI:g} mà ROI < {L0_ROI}%)"))
    tat_l0.sort(key=lambda x: float(x[1].split("lãi $")[1].split(" ")[0]))
except Exception as e:
    loi_may.append((0, f"luật L0 lỗi: {str(e)[:80]}"))
# PL — PHIM LỖ → TẮT CAMP NHỎ CỦA PHIM (anh 02/11/2026 "bộ 2 vẫn âm" → chọn "luật máy: tắt theo phim"; đo 26/10–01/11 bộ 2: 160 phim, 13 phim lãi +$92,
# 147 phim lỗ −$599 trên $1.782 chi): bộ trong etp.cau_hinh.bo_tat_phim_lo — phim có 7 ngày đã khép Ở BỘ ĐÓ chi ≥ PL_CHI và ROI < PL_ROI% → tắt mọi camp
# ngân sách ≤ PL_NS của phim ở bộ đó, trừ camp tự lãi 3 ngày đã khép (ROI ≥ 0%, chi ≥ $0.3). Camp ROAS không áp (_bo_roas). Không áp tài khoản team (EA.XEM).
PL_CHI, PL_ROI, PL_NS = 10.0, -20, 3.0
BO_PL = [] if EA.XEM else [str(x) for x in _ch("bo_tat_phim_lo", [])]
tat_pl, _pl_phim, _pl_xet = [], {}, {}
try:
    for _b in BO_PL:
        for _l in q(f"select c.content_id, sum(s.chi), sum(s.thu) from {K_SO} s join {K_CAMP} c using (camp_id) where c.bo = '{_b}' and c.content_id is not null and s.ngay between '{d(7)}' and '{d(1)}' group by 1").splitlines():
            _p = _l.split("|")
            if len(_p) == 3 and _p[0].isdigit(): _pl_phim[(_b, int(_p[0]))] = (float(_p[1] or 0), float(_p[2] or 0))
    _da_tat = {x[0] for v in (tat_l3, tat_l4, tat_d24) for x in v}
    for c in ds_camp:
        _c, _b, _f = int(c["id"]), _bo_c.get(int(c["id"])), phim_cua.get(c["id"])
        if c["id"] not in _bat or _b not in BO_PL or not _f: continue
        _pc, _pt = _pl_phim.get((_b, int(_f)), (0.0, 0.0)); _pr = (_pt - _pc) / _pc * 100 if _pc > 0 else None
        _ns = float(c.get("budget_daily") or 0)
        _m = {x[0]: x for x in (_ng.get(_c) or [None, []])[1]}
        _c3, _t3 = sum(_m[k][1] for k in _d3 if k in _m), sum(_m[k][2] for k in _d3 if k in _m); _r3 = (_t3 - _c3) / _c3 * 100 if _c3 >= 0.3 else None
        # TUỔI CAMP (góp ý #1527 anh 04/11/2026 "camp này vừa lên thì rule này ko hợp lý"): camp chưa chạy đủ 3 ngày đã khép thì "chưa đủ số" là do MỚI LÊN, không phải
        # do chi không ra — trước đây vẫn tính đạt → phim đang lỗ thì máy tắt luôn camp vừa lên. Camp tạo trước ngày khép đầu tiên của cửa sổ 3 ngày mới xét.
        _t0 = _tao.get(c["id"]); _du3 = _t0 is not None and _t0.date() < min(_d3)
        _pl_xet[_c] = [["Tuổi camp", "—" if _t0 is None else f"{(dt.datetime.now(dt.timezone.utc) - _t0).days} ngày", "chạy qua đủ 3 ngày đã khép", _du3], [f"Phim {_f} · chi 7 ngày ở bộ {_b}", f"${_pc:.2f}", f"≥ ${PL_CHI:g}", _pc >= PL_CHI], ["ROI phim 7 ngày", "—" if _pr is None else f"{_pr:+.0f}%", f"< {PL_ROI}%", _pr is not None and _pr < PL_ROI],
                       ["Ngân sách camp", f"${_ns:g}", f"≤ ${PL_NS:g}", 0 < _ns <= PL_NS], ["ROI camp 3 ngày đã khép", "—" if _r3 is None else f"{_r3:+.0f}%", "< 0% hoặc chưa đủ số", _r3 is None or _r3 < 0]]
        if _c in _da_tat or not all(x[3] for x in _pl_xet[_c]): continue
        _x = [x for x in (_ng.get(_c) or [None, []])[1] if x[0] in _d7]; _ca, _ta = sum(x[1] for x in _x), sum(x[2] for x in _x)
        tat_pl.append((_c, f"#{(c.get('name') or '')[:70]} · camp 7 ngày: chi ${_ca:.2f} · lãi ${_ta - _ca:+.2f} · ROI {((_ta - _ca) / _ca * 100) if _ca else 0:+.0f}% · phim {_f} ở bộ {_b} 7 ngày chi ${_pc:.2f} ROI {_pr:+.0f}% → TẮT (luật PL: phim lỗ 7 ngày < {PL_ROI}%, chi ≥ ${PL_CHI:g}, camp ≤ ${PL_NS:g})"))
    tat_pl.sort(key=lambda x: float(x[1].split("lãi $")[1].split(" ")[0]))
except Exception as e:
    loi_may.append((0, f"luật PL lỗi: {str(e)[:80]}"))
# ROI TỤT chỉ đi đường GIẢM BẬC (anh 26/10/2026 "ds này chỉ cần giảm bậc"): kèm "$ns → $đích" một bậc để Telegram ra nút giảm thay nút tắt; camp $1 (đáy thang) chỉ báo
_dich_tut = lambda cid: (lambda ns: (ns, NT.xuong(ns, 1)) if ns else (None, None))(float((thang.get(cid) or {}).get("budget") or 0))
giam = [(cid, s + (lambda nd: f" · ${nd[0]:g} → ${nd[1]:g}" if nd[1] else " · đang ở đáy thang $1, không giảm được nữa")(_dich_tut(cid))) for cid, s in giam]
# BỎ HẲN LUẬT GIẢM BẬC (anh 29/10/2026 "làm 1+2"): GB · giảm trong ngày · giảm sớm · ROI tụt không đề xuất / báo / ra nút ↓ nữa — số 14 ngày: camp bị giảm đang lãi,
# giảm làm mất ≈ $1.350; camp lỗ liền đi luật L3 (tắt). Danh sách để rỗng (worker vẫn đọc khoá ha / giam, chỉ là không còn gì).
ha, giam = [], []
# LUẬT T30 (Support 23/10/2026: "$20 mà 2, 3 ngày spending > 80% và ROI vẫn cao > 80% thì tăng lên"; anh: "thêm rule này để có điều kiện tăng camp lên $30"):
# camp đang bật ở trần $20, trong 3 ngày ĐÃ KHÉP gần nhất (D−1..D−3) có ≥ 2 ngày tiêu > 80% ngân sách, ROI cộng các ngày đó > 80% → đề xuất $20 → $30, anh duyệt nút.
T30_SP, T30_ROI, T30_NGAY = 80, 50, 2   # nay CHỈ còn cho ★ ROAS thắng → $30 · ROI 80 → 50% (anh 30/10/2026 "vậy điều chỉnh đi": 80% không camp ★ nào qua; 50% = ngang luật nới camp thường T30N_ROI)
# NỚI T30 CHO CAMP THƯỜNG (anh 29/10/2026 "ok. Nới đi", sau khi so tk Nguyễn Sơn: 9 camp $30 tiêu 40–80% ngân sách, ROI 37–84% — luật cũ không
# camp nào của Sơn qua được): camp thường $20, 5 ngày đã khép (D−1..D−5) ROI ≥ T30N_ROI% và chi TB ≥ T30N_SP% ngân sách ($12/ngày) → máy lên $30.
T30N_ROI, T30N_SP, T30N_NGAY = 50, 60, 5
TRAN_DOAN_ = int(float(q("select coalesce((select gia_tri::text from etp.cau_hinh where khoa = 'tran_trung'), '20')") or 20))   # trần camp trùng một đoạn của nhan-ban.py (mô tả luật NB)
tang30, _tang30_goc = [], []   # tang30 = camp thường (ngưỡng nới) · _tang30_goc = ngưỡng cũ, camp ★ ROAS thắng dùng lại (xem dưới luật ROAS)
ngay5 = {}
try:
    ngay3 = [bc(d(k), d(k)) for k in (1, 2, 3)]
    ngay5 = bc(d(T30N_NGAY), d(1))
    bat30 = {c["id"] for c in ds_camp if c.get("state") == "ACTIVE"} if ds_camp else set(thang)
    for cid, a in thang.items():
        if cid not in bat30 or round(a["budget"]) != 20: continue
        if not _sau_giam_ok(cid): continue   # đã giảm → T30 cũng phải qua cổng tăng lại (anh 24/10/2026)
        du = [n[cid] for n in ngay3 if cid in n and n[cid]["chi"] > T30_SP / 100 * 20]
        g = {"chi": sum(x["chi"] for x in du), "thu": sum(x["thu"] for x in du)}; r = roi(g)
        if len(du) >= T30_NGAY and r is not None and r > T30_ROI:
            _tang30_goc.append((cid, f"#{a['ten'][:70]} · $20 → $30 · {len(du)}/3 ngày tiêu > {T30_SP}% ngân sách · ROI các ngày đó {r:+.0f}% · {rd(cid)} {roi(a):+.0f}%"))
        g5 = ngay5.get(cid); r5 = roi(g5) if g5 and g5["chi"] else None
        if g5 and g5["chi"] >= T30N_SP / 100 * 20 * T30N_NGAY and r5 is not None and r5 >= T30N_ROI:
            tang30.append((cid, f"#{a['ten'][:70]} · $20 → $30 · {T30N_NGAY} ngày đã khép: chi ${g5['chi']:.2f} (TB ${g5['chi'] / T30N_NGAY:.2f}/ngày) · lãi ${g5['thu'] - g5['chi']:+.2f} · ROI {r5:+.0f}%"))
except Exception as e:
    loi_may.append((0, f"luật T30 lỗi: {str(e)[:80]}"))
tang30 = [x for x in tang30 if int(x[0] or 0) not in bo2]
# DỪNG ĐÊM — ĐÃ BỎ (anh 29/10/2026 "bỏ luôn luật dừng đêm đó"): từ 25/10 tới 29/10 chưa tắt được camp nào (cổng tuổi 7 ngày chặn 45.098 lần); mã cũ xem git log.
dung_dem = []
# CAMP ROAS — DẠNG RIÊNG (tài liệu Support 26/10/2026; anh: "Camp ROAS là 1 dạng riêng, miễn hết các luật"): camp ★ … duplicate by <gốc> (nhan-ban.py --roas)
# ra khỏi MỌI danh sách luật ở trên (tắt / T7 / tăng / giảm / hạ / nhân bản / thang / dừng đêm / T30 / thay creative) — chỉ còn luật tắt ROAS của Support:
# LUẬT RL (ROAS lỗ): 2 ngày đã khép ĐỀU có chi và ĐỀU lỗ, cộng 2 ngày chi > min($20, một ngày ngân sách), ROI < 0% → báo trước một nhịp rồi MÁY TỰ TẮT, cùng đường T2 / L3 / L4 / OFF
# (anh 30/10/2026: "Thêm luật tắt cho khớp mọi thứ để nhìn rõ trên màn hình. Ko đc để luật ngầm nào" — trước đó chỉ báo Telegram chờ anh bấm, thẻ xét luật không có điều kiện nào).
ROAS_CHI, ROAS_ROI = 20, 0   # anh 28/10/2026: "camp lãi sao lại đòi tắt" — chỉ báo khi LỖ (ROI < 0%); bản Support 26/10 là < 30% báo cả camp đang lãi
# NGƯỠNG CHI RL THEO NGÂN SÁCH (anh 01/12/2026 "Rule ngu kiểu này đã sửa rồi sao vẫn ko thấy đúng ?" — #1988 chỉ đổi nhãn Gần/Xa, luật vẫn $20 cố định nên camp ★ $5
# (2 ngày tiêu tối đa $10) lỗ −51% không bao giờ bị RL chạm): chi 2 ngày phải > min($20, MỘT ngày ngân sách) — camp ≥ $20 giữ nguyên $20, camp nhỏ chạm sau một ngày ngân sách.
rl_chi = lambda ns: min(float(ROAS_CHI), float(ns)) if ns and float(ns) > 0 else float(ROAS_CHI)
_bo_roas = lambda ds: [x for x in ds if int(x[0] or 0) not in _ROAS]
# CX — CHỢ ÂM: CẮT CAMP TỆ NHẤT TRƯỚC (anh 12/11/2026 duyệt "Cắt camp tệ nhất trước khi chợ âm", sau ngày cả chợ −23%): dây báo động chợ đứt
# (apps/etp/tu_van.py du_bao — cả đội + nhà cộng dồn từ 07:00 ≤ −15% trên chi ≥ $200, 2 giờ gần nhất chưa về mức thường) → camp thường nhà hôm nay chi ≥ $CX_CHI,
# ROI hôm nay kém chợ ≥ CX_LECH điểm và 3 ngày đã khép ROI < CX_ROI3% (camp đã chứng minh lãi không cắt vì một ngày xấu) → lỗ nhiều nhất trước, tối đa CX_TOI_DA camp
# mỗi nhịp; báo trước một nhịp rồi máy tắt, mọi khung giờ (sổ luật tat_cx). Chợ hồi → dây gỡ → không cắt nữa. ★ ROAS không áp (_bo_roas). Chưa có luật HOÃN tăng (anh: chỉ khuyên).
CX_LECH, CX_CHI, CX_ROI3, CX_TOI_DA = 30, 3, 50, 10
tat_cx, _cx, CX_CHO = [], {}, None
# RÚT KHỎI CHỢ (anh 17/11/2026 "Áp dụng đi" — sổ luật phanh_cho.rut, apps/etp/gia_adsense.xet_som chốt 13h VN: giá 07–13h < 75% nền VÀ ROI nhà 07–13h < −10%):
# trong ngày rút, CX cắt MỌI camp thường đang âm hôm nay có chi ≥ rut.chi_min — bỏ điều kiện kém chợ / 3 ngày khép, bỏ trần CX_TOI_DA. Hết ngày Ethopex tự nhả. ★ ROAS không áp.
try: _RUT = (json.loads(q("select coalesce((select gia_tri->'rut' from etp.cau_hinh where khoa = 'phanh_cho'), 'null')::text") or "null") or {})
except Exception as e: _RUT = {}; loi_may.append((0, f"không đọc được trạng thái rút khỏi chợ: {str(e)[:80]}"))
_RUT = _RUT if CONG.PC_CHAN and (_RUT.get("den") or "") > dt.datetime.now(dt.timezone.utc).isoformat() else {}   # phanh chợ chỉ cảnh báo (anh 22/11/2026) → không rút
_RUT_CHI = float(BANG_LUAT["phanh_cho"]["rut"]["chi_min"])
try:
    import importlib.util as _iuc
    _sc = _iuc.spec_from_file_location("etp_tu_van_cx", os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "..", "etp", "tu_van.py")); _TVX = _iuc.module_from_spec(_sc); _sc.loader.exec_module(_TVX)
    _db = _TVX.du_bao(dt.datetime.now(dt.timezone.utc)); CX_CHO = (_db or {}).get("bao_dong")
    _d3c = {dt.date.fromisoformat(d(i)) for i in (1, 2, 3)}
    for _k, _h in hom.items():
        _c = int(_k); _chc, _th = float(_h.get("chi") or 0), float(_h.get("thu") or 0)
        if _c not in _bat or _chc < (_RUT_CHI if _RUT else CX_CHI): continue
        _x3 = [x for x in (_ng.get(_c) or [None, []])[1] if x[0] in _d3c]; _c3, _t3 = sum(x[1] for x in _x3), sum(x[2] for x in _x3)
        _r3 = (_t3 - _c3) / _c3 * 100 if _c3 >= 0.3 else None; _rn = (_th - _chc) / _chc * 100
        _cx[_c] = (_chc, _th, _rn, _r3)
        if _RUT and _rn < 0:
            tat_cx.append((_c, f"#{str(_h.get('ten') or '')[:70]} · hôm nay chi ${_chc:.2f} · lãi ${_th - _chc:+.2f} · ROI {_rn:+.0f}% → TẮT (luật CX · RÚT KHỎI CHỢ: giá sáng {float(_RUT.get('gia') or 0) * 100:.0f}% nền, ROI sáng nhà {float(_RUT.get('roi') or 0):+.0f}% — cắt mọi camp thường đang âm)"))
        elif CX_CHO and not CX_CHO.get("hoi") and _rn <= CX_CHO["roi"] - CX_LECH and (_r3 is None or _r3 < CX_ROI3):
            tat_cx.append((_c, f"#{str(_h.get('ten') or '')[:70]} · hôm nay chi ${_chc:.2f} · lãi ${_th - _chc:+.2f} · ROI {_rn:+.0f}% (chợ {CX_CHO['roi']:+d}%) · 3 ngày khép {'—' if _r3 is None else f'{_r3:+.0f}%'} → TẮT (luật CX: chợ âm, cắt camp tệ nhất trước)"))
    tat_cx = sorted(tat_cx, key=lambda x: float(x[1].split("lãi $")[1].split(" ")[0]))[:None if _RUT else CX_TOI_DA]
except Exception as e:
    loi_may.append((0, f"luật CX lỗi: {str(e)[:80]}"))
def _cx_the(cid):
    """thẻ xét luật CX — cùng số với danh sách tat_cx"""
    x = _cx.get(int(cid)); b = CX_CHO or {}
    if _RUT: return [["Đang RÚT KHỎI CHỢ (giá sáng < 75% nền + ROI sáng nhà < −10%, hết ngày tự nhả)", f"giá {float(_RUT.get('gia') or 0) * 100:.0f}% · ROI {float(_RUT.get('roi') or 0):+.0f}%", "đang rút", True],
                     ["Chi hôm nay", "—" if not x else f"${x[0]:.2f}", f"≥ ${_RUT_CHI:g}", bool(x)], ["ROI hôm nay", "—" if not x else f"{x[2]:+.0f}%", "< 0%", bool(x) and x[2] < 0]], (x[2] < 0 if x else None)
    cho = "chưa đứt" if not b else "chợ đã hồi" if b.get("hoi") else f"{b['roi']:+d}% trên ${b['chi']}"
    dk = [["Dây báo động chợ đứt (cả đội từ 07:00 ≤ −15% trên chi ≥ $200, chưa hồi)", cho, "đứt, chưa hồi", bool(b) and not b.get("hoi")],
          [f"Chi hôm nay", "—" if not x else f"${x[0]:.2f}", f"≥ ${CX_CHI:g}", bool(x) and x[0] >= CX_CHI],
          [f"ROI hôm nay kém chợ ≥ {CX_LECH} điểm", "—" if not x else f"{x[2]:+.0f}%", "—" if not b else f"≤ {b['roi'] - CX_LECH:+d}%", bool(x) and bool(b) and x[2] <= b["roi"] - CX_LECH],
          ["ROI 3 ngày đã khép", "—" if not x or x[3] is None else f"{x[3]:+.0f}%", f"< {CX_ROI3}% (hoặc chưa có)", bool(x) and (x[3] is None or x[3] < CX_ROI3)]]
    return dk, (x[2] < 0 if x else None)
tat_pl, tat_l3, tat_d24, tat_l, tat7, tat2, tat1, tat_t8, tat_tv, tat_cx, t1_cho, tu_choi, dau_phien, dat, giam, ha, nb, thang_nb, thang_tat, dung_dem, moc30, tang30, theo, gan_t7 = map(_bo_roas, (tat_pl, tat_l3, tat_d24, tat_l, tat7, tat2, tat1, tat_t8, tat_tv, tat_cx, t1_cho, tu_choi, dau_phien, dat, giam, ha, nb, thang_nb, thang_tat, dung_dem, moc30, tang30, theo, gan_t7))
# gốc đã có camp ★ ROAS (đọc thẳng danh sách camp Ethopex — camp vừa tạo chưa cần chờ kho) → không lên ROAS lại. Mọi kiểu tên: nhà "duplicate by <gốc>",
# team "_D<gốc>_ROAS1" / "Dup by <gốc> ROAS 1.1" / "<tên gốc>_D2 (ROAS)" (31/10/2026: Luật tự động của Sơn — trước chỉ nhận kiểu nhà, gốc Sơn đã có ROAS vẫn vào moc30)
_goc_roas = CONG.goc_roas(ds_camp)
# BÀI ĐĂNG ĐÃ BỊ META TỪ CHỐI KHI LÊN ROAS (apps/etp/doc_lai_roas.py ghi, 10/11/2026: 4 camp ROAS #72910 bị "Spam") → không lên ROAS lại từ gốc đó
try: _bai_tc = {int(k) for k in json.loads(q("select coalesce((select gia_tri::text from xv_khoa_ngoai where ten = 'ethopex_bai_roas_tu_choi'), '{}')") or "{}")}
except Exception: _bai_tc = set()
moc30 = [x for x in moc30 if int(x[0] or 0) not in _bai_tc]
moc30 = [x for x in moc30 if int(x[0] or 0) not in _goc_roas]
# ROAS TRƯỚC NHÂN BẢN (anh 02/11/2026 duyệt review luật: 7 ngày camp ROAS +18%, clone thường −7%): camp gốc đủ lên ROAS mà chưa có camp ★ → lượt này
# chỉ lên ROAS, không nhân bản thường; có ROAS rồi mới tới lượt luật NB.
_roas_truoc = {int(x[0] or 0) for x in moc30}; nb = [x for x in nb if int(x[0] or 0) not in _roas_truoc]
# SCALE BẰNG ROAS, KHÔNG CLONE THƯỜNG (Dol 09/11/2026 "Scale thì nhân ra các camp mới duplicate chạy lại bài viết cũ và bid ROAS"; anh duyệt. Đo 02–08/11: clone thường 404 camp
# chi $1.442 ROI +1%, camp ★ ROAS $3.788 ROI +32%): gốc đã có camp ★ → không nhân bản thường nữa, scale tiếp bằng nhân ROAS (AB03 nhân đôi). Gốc chưa tới ngưỡng ROAS vẫn đi luật NB.
nb = [x for x in nb if int(x[0] or 0) not in _goc_roas]
# LUẬT TẮT THẮNG MỌI LUẬT KHÁC — xếp ở NGUỒN (anh 29/10/2026 "các luật khác thì sao? đã fix triệt để chưa?"): #65656 chạm D24 mà không tắt vì
# cùng lúc nằm trong danh sách giảm bậc, bước giảm của nhịp chạy trước giành camp. Một camp chỉ mang MỘT quyết định: camp trong danh sách tắt
# (tự tắt, báo trước một nhịp: T2 · D24 · L3 · OFF · bản thang lỗ — 29/10/2026 không còn luật chờ anh tắt) bị gỡ khỏi mọi danh sách tăng / giảm / nhân bản / thay creative — worker,
# Telegram, thẻ etp đều đọc cùng một quyết định, không còn phụ thuộc thứ tự bước trong nhịp.
# THA HÔM NAY — CỔNG CHUNG MỌI LUẬT TẮT THEO SỐ LỖ QUÁ KHỨ (anh 10/11/2026 "loại camp này sắp tắt thì nó lại lãi thì làm thế nào": #83581 T2 sắp tắt mà hôm nay +143%).
# Trước chỉ T1 có điều tha (T1_THA); T2 / L3 / L4 / OFF / TV chấm trên ngày ĐÃ KHÉP nên hẹn tắt cả camp đang lãi. Hôm nay ROI ≥ THA_NAY_ROI% (chi ≥ $THA_NAY_CHI)
# → tha HÔM NAY (không vào danh sách tắt, không chip "sắp tắt"); mai lỗ lại thì luật xét lại như thường. Máy chỉ tắt trong khung 15–21h nên đúng lúc tới giờ tắt mà hôm nay lãi > 50% thì được thêm một cơ hội.
THA_NAY_ROI, THA_NAY_CHI = 50, 0.3   # anh 10/11/2026: "đến giờ set để tắt (15h) mà lãi > 50% thì tha cho thêm 1 cơ hội"
def _roi_nay(cid):
    h = hom.get(cid) or hom.get(str(cid)) or {}; c, t = float(h.get("chi") or 0), float(h.get("thu") or 0)
    return (t - c) / c * 100 if c >= THA_NAY_CHI else None
tha_nay = []
def _tha(ds, ten):
    ra = []
    for x in ds:
        r = _roi_nay(int(x[0] or 0))
        if r is not None and r > THA_NAY_ROI: tha_nay.append((x[0], f"{str(x[1])[:110]} · hôm nay ROI {r:+.0f}% > {THA_NAY_ROI}% → THA hôm nay (luật {ten})"))
        else: ra.append(x)
    return ra
tat2, tat_l3, tat_l4, tat_l, tat_tv = _tha(tat2, "T2"), _tha(tat_l3, "L3"), _tha(tat_l4, "L4"), _tha(tat_l, "OFF"), _tha(tat_tv, "TV")
tat_l0 = _tha(tat_l0, "L0")
_SE_TAT = {int(x[0] or 0) for v in (tat2, tat1, tat_d24, tat_l3, tat_l4, tat_l0, tat_tv, tat_cx, tat_pl, dung_dem, tat_l, thang_tat, tat_t8) for x in v}   # RL (tat_roas) gỡ tang30 ở dưới, sau khi xét
tu_choi, dau_phien, dat, giam, ha, nb, thang_nb, tang30, moc30 = ([x for x in v if int(x[0] or 0) not in _SE_TAT] for v in (tu_choi, dau_phien, dat, giam, ha, nb, thang_nb, tang30, moc30))
# ★ ROAS THẮNG → $30 (anh 28/10/2026 "thêm rule tăng roas thắng lên $30"): camp ROAS vẫn miễn mọi luật khác, riêng T30 áp cùng ngưỡng —
# đang $20, ≥ 2/3 ngày đã khép tiêu > 80% ngân sách, ROI các ngày đó > 80% → máy tự tăng $20 → $30 (cùng đường tang30 của worker)
# T30 THEO SỐ ĐO CÓ ĐỐI CHỨNG (anh 02/11/2026 "dừng T30 cho camp thường, theo dõi kỹ cho ROAS vì chưa có đủ data"): so với camp $20 cùng ngày, đang lãi,
# không bị tăng — camp thường lên $30 mất $8.99/ngày mỗi lần (10 lần) → DỪNG; ★ ROAS +$1.80/ngày (3 lần, chưa đủ) → CHẠY, so-luat tách dòng t30_roas
# theo dõi tới ≥ 10 lần (etp ?t=luat). Đổi lại = sửa hai cờ dưới. tang30 tới đây chỉ còn camp thường (camp ROAS đã ra ở _bo_roas).
T30_THUONG_DUNG, T30_ROAS_DUNG = True, False
if T30_THUONG_DUNG: tang30 = []
tang30 += [] if T30_ROAS_DUNG else [(cid, "★ ROAS thắng · " + s_) for cid, s_ in _tang30_goc if int(cid or 0) in _ROAS]
tat_roas = []
_rl1, _rl2 = [x for x in (d(i) for i in range(1, 10)) if dt.date.fromisoformat(x) not in NGAY_XAU][:2]   # 2 ngày đã khép gần nhất không xấu cho RL (thẻ xét luật dùng chung)
try:
    if _ROAS & _bat:
        # anh 28/10/2026 (góp ý #1460 "mới chạy 1 hôm bị âm đã đòi tắt. Hôm sau lại dương"): bỏ nhánh MỘT ngày — chỉ báo khi 2 ngày đã khép
        # ĐỀU có chi và ĐỀU lỗ, cộng 2 ngày chi > $20 mà ROI < 0%. Một ngày âm rồi ngày sau dương = không báo.
        # (Mốc $20 chỉ còn là TRẦN — camp ngân sách < $20 dùng một ngày ngân sách, anh 01/12/2026, xem rl_chi.) Không thêm nhánh 3 ngày lỗ liền (đo 15/11/2026, 189 camp ROAS 26/10–14/11: camp lỗ 2 ngày chi < $20 thì 7 ngày sau lãi
        # +11…+32%, lỗ 3 ngày liền +27% — tắt sớm mất ~$360 lãi; anh chốt xoá RL3).
        # BỎ NGÀY THỊ TRƯỜNG XẤU (anh 15/11/2026 "Sao camp ROAS này bị tắt?" #87792 7 ngày +18%: RL tắt 15:56 14/11 bằng 12/11 — ngày xấu, giá AdSense tụt — cộng 13/11;
        # cùng lượt tắt #93812 7 ngày trước +87% và #96184): luật 09/11 "★ ROAS bỏ ngày xấu" đã áp L3 / L4 / G10 mà RL sót → RL lấy 2 ngày đã khép gần nhất KHÔNG xấu.
        _r1, _r2 = bc(_rl1, _rl1), bc(_rl2, _rl2)
        _rg = {k: {"ten": v["ten"], "budget": v["budget"], "chi": v["chi"] + (_r2.get(k) or {}).get("chi", 0.0), "thu": v["thu"] + (_r2.get(k) or {}).get("thu", 0.0)} for k, v in _r1.items()}
        for k, v in _r2.items(): _rg.setdefault(k, dict(v))
        for cid in sorted(_ROAS & _bat):
            a1, a2, a = (x.get(cid) or x.get(str(cid)) for x in (_r1, _r2, _rg))
            # CHỜ ĐUÔI NGÀY ĐANG CHẠY (anh 01/12/2026 #110797 ★ ROAS: 2 ngày đã khép lỗ −12% / −2% → RL xếp tắt, hôm nay đang +66% "đang chuẩn bị cắt thì lại dựng ngược lên"):
            # RL / L4 / L0 cùng đường duoi() với L3 / G10 — trước 15h VN mà chi hôm nay < 50% ngân sách thì chờ; ngày đang chạy ROI ≥ ngưỡng thì GIỮ, ngày mai xét lại
            # bằng ngày đã khép mới (ngày lãi đó làm RL / L4 tự rơi).
            if a and a1 and a2 and a1["chi"] > 0 and a2["chi"] > 0 and a["chi"] > rl_chi(a["budget"]) and roi(a) < ROAS_ROI and roi(a1) < 0 and roi(a2) < 0 and duoi(int(cid), a["budget"], ROAS_ROI, a["ten"], "RL"):
                tat_roas.append((cid, f"#{a['ten'][:80]} · 2 ngày đã khép không xấu ({_rl2[8:10]}/{_rl2[5:7]} {roi(a2):+.0f}% · {_rl1[8:10]}/{_rl1[5:7]} {roi(a1):+.0f}%): chi ${a['chi']:.2f} · thu ${a['thu']:.2f} · lãi ${a['thu'] - a['chi']:+.2f} · ROI {roi(a):+.0f}% → TẮT (luật RL)"))
except Exception as e:
    loi_may.append((0, f"luật RL (ROAS lỗ) không đọc được Report: {str(e)[:80]}"))
# RL HOÃN KHI HÔM NAY ĐANG LÃI (anh 02/12/2026 "camp dính RL nhưng hôm nay đến giờ này lại lãi"): RL chỉ đọc 2 ngày đã khép → camp lãi hôm nay
# vẫn bị tắt. Hôm nay ROI > 0% với chi ≥ $RL_HOAN_CHI → giữ tới khi ngày khép (07:00), rồi RL chấm lại bằng chính ngày hôm nay: khép lãi thì RL tự hết.
RL_HOAN_ROI, RL_HOAN_CHI = 0, 5
def _hoan_rl(ds):
    ra = []
    for x in ds:
        h = hom.get(x[0]) or hom.get(str(x[0])) or {}; c, t = float(h.get("chi") or 0), float(h.get("thu") or 0)
        if c >= RL_HOAN_CHI and (t - c) / c * 100 > RL_HOAN_ROI: tha_nay.append((x[0], f"{str(x[1])[:110]} · hôm nay chi ${c:.2f} ROI {(t - c) / c * 100:+.0f}% > {RL_HOAN_ROI}% → HOÃN RL tới khi ngày khép (07:00)"))
        else: ra.append(x)
    return ra
tat_roas = _hoan_rl(tat_roas)
# R0 — ★ ROAS KHÔNG TIÊU (anh 02/11/2026 #72924: "camp ROAS này đang âm mà lại có 3 ngày liên tiếp ko tiêu tiền. Cần có cơ chế xử lý để dồn ngân sách sang việc khác"):
# camp ROAS bật, đã lên > R0_NGAY + 1 ngày, R0_NGAY ngày đã khép gần nhất cộng chi < $R0_CHI (thầu ROAS không thắng phiên nào) → báo trước một nhịp rồi máy tắt, cùng
# đường RL. D24 (khoảng dừng > 24 giờ) miễn camp ROAS và RL đòi có chi → trước đây camp ROAS đứng không luật nào xử, vẫn giữ ngân sách trong trần ngày.
R0_NGAY, R0_CHI, R0_PHAN = 7, 0.5, 0.05   # 3 → 7 ngày (anh 16/11/2026 "làm cả 2" — giữ camp không chi để chợ qua cơn, có hạn: đợt xấu 12–15/11 kéo ~4 ngày; mốc chi vẫn 5% ngân sách mỗi ngày)
# mốc chi THEO NGÂN SÁCH (02/11/2026: #72924 $20/ngày tiêu $0.85 trong 3 ngày — lọt mốc cứng $0.5): < max($0.5, 5% ngân sách × R0_NGAY ngày) — 7 ngày: camp $20 = $7, camp $1 = $0.5
r0_chi = lambda ns: max(R0_CHI, round(R0_PHAN * R0_NGAY * float(ns or 0), 2))
tat_r0 = []
try:
    if _ROAS & _bat:
        _g0 = bc(d(R0_NGAY), d(1)); _cm = {c["id"]: c for c in ds_camp}
        for cid in sorted(_ROAS & _bat):
            if int(cid) in {int(x[0] or 0) for x in tat_roas}: continue
            t = _tao.get(cid)
            if not t or (dt.datetime.now(dt.timezone.utc) - t).days < R0_NGAY + 1: continue
            a = _g0.get(cid) or _g0.get(str(cid)) or {"chi": 0.0, "thu": 0.0}; c = _cm.get(cid) or {}
            if a["chi"] >= r0_chi(c.get("budget_daily")): continue
            tr = tron.get(cid) or tron.get(str(cid)) or {"chi": 0.0, "thu": 0.0}
            tat_r0.append((cid, f"#{(c.get('name') or '')[:80]} · {R0_NGAY} ngày đã khép chi ${a['chi']:.2f} · lãi ${a['thu'] - a['chi']:+.2f} · đang giữ ${float(c.get('budget_daily') or 0):g}/ngày · cả chặng lãi ${tr['thu'] - tr['chi']:+.2f} → TẮT (luật R0: ★ ROAS {R0_NGAY} ngày chi < ${r0_chi(c.get('budget_daily')):g})"))
except Exception as e:
    loi_may.append((0, f"luật R0 (ROAS không tiêu) lỗi: {str(e)[:80]}"))
_rl = {int(x[0] or 0) for x in tat_roas + tat_r0}; tang30 = [x for x in tang30 if int(x[0] or 0) not in _rl]   # một camp một quyết định: RL thắng ★ ROAS thắng → $30
# RG — ★ ROAS NHỎ GIỌT LỖ (anh 10/12/2026, ảnh #124433 / #123945 / #123351 "loại camp này phải có rule để xử lý"): camp ★ ROAS tiêu mỗi ngày dưới 40% ngân sách
# mà vẫn lỗ lọt mọi luật — RL đòi 2 ngày chi > min($20, 1 ngày ngân sách), L4 đòi chi ≥ $5, R0 đòi 7 ngày gần như không chi, D24 miễn ★ ROAS.
# Đo cả đội ★ ROAS 01/11–08/12 (etp.so_ngay, camp đang bật, tuổi ≥ 3 ngày, ROI 3 ngày SAU lúc xét):
#   2 ngày khép mỗi ngày chi < 40% ngân sách, cộng lỗ → −12% (723 lượt, 338 camp, lỗ $272; 16% lượt về lãi, 7% về tiêu ≥ 40% ngân sách)
#   3 ngày như thế → −16% (641 lượt) · đối chứng: nhỏ giọt mà lãi 2 ngày +4% · tiêu bình thường +21%.
# Luật: camp ★ ROAS đang bật, lên ≥ RG_TUOI ngày; xét 2 rồi 3 ngày đã khép gần nhất KHÔNG XẤU (cùng cách RL bỏ ngày thị trường xấu): MỌI ngày chi < RG_PHAN × ngân sách,
# cộng chi > 0 và thu < chi, HOẶC 2 ngày gần như không tiêu mà CẢ CHẶNG lỗ (camp đứng mà cả chặng lãi để R0 lo) → báo trước một nhịp rồi máy tắt (đường RL / R0). Camp RL / R0 đã bắt thì thôi. rg_xet là MỘT chỗ giữ luật — vòng tắt + thẻ xét luật đọc chung.
RG_PHAN, RG_TUOI, RG_NGAY, RG_DUNG = 0.4, 3, (2, 3), 0.1   # RG_DUNG: cộng 2 ngày dưới mức này = coi như không tiêu (cùng mốc RS_CHI anh chốt 26/11)
_rg_tr = lambda cid: tron.get(cid) or tron.get(str(cid)) or {}
_rg_ngay = [x for x in (d(i) for i in range(1, 12)) if dt.date.fromisoformat(x) not in NGAY_XAU][:max(RG_NGAY)]
def rg_xet(so, ns, tr=None):
    """so = [(ngày, chi, thu)] mới → cũ · ns = ngân sách ngày · tr = {chi, thu} cả chặng → None (không chạm) | (số ngày, chi, thu, cả_chặng?)"""
    if not ns or float(ns) <= 0: return None
    for n in RG_NGAY:
        x = so[:n]
        if len(x) < n or any(v[1] >= RG_PHAN * float(ns) for v in x): break   # có ngày tiêu bình thường → không phải nhỏ giọt (cửa sổ dài hơn cũng chứa ngày đó)
        c, t = sum(v[1] for v in x), sum(v[2] for v in x)
        if c > 0 and t < c: return (n, c, t, False)
    # ĐÃ LỖ RỒI ĐỨNG (anh 10/12/2026 #122666: 04–05/12 lỗ −92% / −90% rồi 4 ngày $0 — ngày lỗ trôi khỏi cửa sổ, R0 đòi 7 ngày): RG_NGAY[0] ngày gần nhất coi như không tiêu → xét lỗ CẢ CHẶNG
    x = so[:RG_NGAY[0]]; c, t = float((tr or {}).get("chi") or 0), float((tr or {}).get("thu") or 0)
    if len(x) == RG_NGAY[0] and sum(v[1] for v in x) < RG_DUNG and c > 0 and t < c: return (RG_NGAY[0], c, t, True)
    return None
tat_rg, _rg_so = [], {}
try:
    if _ROAS & _bat:
        _rg_bc = [(_r1 if x == _rl1 and isinstance(globals().get("_r1"), dict) else _r2 if x == _rl2 and isinstance(globals().get("_r2"), dict) else bc(x, x)) for x in _rg_ngay]
        _cmg = {c["id"]: c for c in ds_camp}
        _rg_bd = {int(k): v for k, v in (x.split("|") for x in q("select camp_id || '|' || to_char(greatest(tao, coalesce(lich, tao)) at time zone 'Asia/Ho_Chi_Minh', 'YYYY-MM-DD') from etp.camp where tao is not null").splitlines() if "|" in x)}
        for cid in sorted(_ROAS & _bat):
            c = _cmg.get(cid) or {}
            # chỉ xét NGÀY TRỌN sau ngày camp BẮT ĐẦU CHẠY (anh 13/12/2026 #137834 "ngày bắt đầu camp tính đéo gì": tạo 17:43 12/12 mà thẻ tính 11/12 chi $0 → RG "Đạt").
            # Bắt đầu = muộn hơn giữa giờ tạo và giờ hẹn chạy (etp.camp.lich = start_time ad set) theo ngày VN; ngày bắt đầu chạy dở (lên 22h / 07h) cũng không tính là ngày nhỏ giọt
            _ngt = _rg_bd.get(int(cid)) or ((_tao[cid] + dt.timedelta(hours=7)).date().isoformat() if _tao.get(cid) else "")
            _rg_so[int(cid)] = [(x, float((g.get(cid) or g.get(str(cid)) or {}).get("chi") or 0), float((g.get(cid) or g.get(str(cid)) or {}).get("thu") or 0)) for x, g in zip(_rg_ngay, _rg_bc) if x > _ngt]
            if int(cid) in _rl: continue
            t = _tao.get(cid)
            if not t or (dt.datetime.now(dt.timezone.utc) - t).days < RG_TUOI: continue
            ns = float(c.get("budget_daily") or 0); k = rg_xet(_rg_so[int(cid)], ns, _rg_tr(cid))
            if not k: continue
            n, ch, th, ca = k
            _ct = " · ".join(f"{x[8:10]}/{x[5:7]} ${a:.2f}/${b:.2f}" for x, a, b in _rg_so[int(cid)][:n])
            tat_rg.append((cid, f"#{(c.get('name') or '')[:80]} · {n} ngày đã khép không xấu (chi/thu {_ct}) mỗi ngày chi < {RG_PHAN:.0%} ngân sách ${ns:g} · {'gần như không tiêu, CẢ CHẶNG' if ca else 'cộng'} chi ${ch:.2f} · thu ${th:.2f} · lãi ${th - ch:+.2f} → TẮT (luật RG: ★ ROAS {'đã lỗ rồi đứng' if ca else 'nhỏ giọt lỗ'})"))
except Exception as e:
    loi_may.append((0, f"luật RG (ROAS nhỏ giọt lỗ) lỗi: {str(e)[:80]}"))
tat_rg = _hoan_rl(tat_rg)
_rl |= {int(x[0] or 0) for x in tat_rg}; tang30 = [x for x in tang30 if int(x[0] or 0) not in _rl]
# RS — ★ ROAS LÊN KHUNG 22H, SÁNG ĐẦU ÂM HOẶC CHƯA TIÊU (anh 26/11/2026: "Camp roas lên ở khung 22h (như hqua) đến 7h sáng tới mà âm hoặc chưa tiêu tắt luôn";
# đo cả đội 21/10–24/11: ★ ROAS không chi 2 ngày đầu 257 camp, chỉ 3 camp về sau có chi; âm ngày đầu thì ngày kế −16%): camp ★ ROAS đang bật, giờ hẹn chạy
# (etp.camp.lich) rơi vào khung tối (≥ RS_GIO giờ UTC = 22h VN) của ngày Ethopex VỪA KHÉP → xét đúng số ngày đó (22h → 07:00 VN): rs_tat (chi < $RS_CHI hoặc ROI < RS_ROI%)
# → máy tắt luôn mọi khung giờ, không báo trước (sổ luật: ngay + moi_khung). Chỉ xét MỘT lần — trong ngày ngay sau đêm lên; qua ngày đó camp về RL / R0 / L4.
# KHÔNG đi qua AB08 (lệnh "tắt luôn"). Camp hẹn 07:00 sáng không thuộc luật này.
# Ngưỡng anh đổi 26/11/2026 (#1877 "Luật này phải đổi là chi < 0.1$ hoặc 0.1%"): chi < $0.1 hoặc ROI < 0.1% (trước: chi < $0.5 hoặc thu < chi).
# rs_tat(a) là MỘT chỗ giữ luật — vòng tắt, dòng luật trên trang (Ngưỡng / Đạt) và chữ in đều đọc từ đây.
RS_GIO, RS_CHI, RS_ROI = 15, 0.1, 0.1
# CÁCH CHẠY KIÊN (sổ luật roas_kien, anh 01/12/2026): bật thì RS / R15 / RĐ / RN ngừng — tắt chỉ còn RL (âm 2 ngày đã khép) · R0 · G cửa; tăng = RK, hạ = HK (khối sau RĐ)
RK = BANG_LUAT.get("roas_kien") or {}; RK_BAT = bool(RK) and not RK.get("tat")
rs_tat = lambda a: a["chi"] < RS_CHI or (a["thu"] - a["chi"]) < a["chi"] * RS_ROI / 100
RS_NGUONG = f"chi < ${RS_CHI:g} hoặc ROI < {RS_ROI:g}%"
tat_rs = []
try:
    if _ROAS & _bat and not RK_BAT:
        _rs_ngay = (dt.datetime.now(dt.timezone.utc).date() - dt.timedelta(days=1)).isoformat()
        _rs_camp = {int(x) for x in q(f"select camp_id from etp.camp where (lich at time zone 'utc')::date = '{_rs_ngay}' and extract(hour from lich at time zone 'utc') >= {RS_GIO}").split() if x.strip().isdigit()}
        _rs_so = bc(_rs_ngay, _rs_ngay) if _rs_camp & _ROAS & _bat else {}; _cmr = {c["id"]: c for c in ds_camp}
        for cid in sorted(_rs_camp & _ROAS & _bat):
            if int(cid) in _rl: continue
            a = _rs_so.get(cid) or _rs_so.get(str(cid)) or {"chi": 0.0, "thu": 0.0}; c = _cmr.get(cid) or {}
            if not rs_tat(a): continue
            _ly = f"chưa tiêu (chi ${a['chi']:.2f} < ${RS_CHI:g})" if a["chi"] < RS_CHI else f"ROI {roi(a):+.1f}% < {RS_ROI:g}%"
            tat_rs.append((cid, f"#{(c.get('name') or '')[:80]} · lên khung 22h {_rs_ngay[8:10]}/{_rs_ngay[5:7]}, tới 07:00: chi ${a['chi']:.2f} · thu ${a['thu']:.2f} · lãi ${a['thu'] - a['chi']:+.2f} · {_ly} → TẮT (luật RS: ★ ROAS lên 22h, sáng đầu âm hoặc chưa tiêu)"))
except Exception as e:
    loi_may.append((0, f"luật RS (ROAS lên 22h sáng đầu âm / chưa tiêu) lỗi: {str(e)[:80]}"))
_rl |= {int(x[0] or 0) for x in tat_rs}; tang30 = [x for x in tang30 if int(x[0] or 0) not in _rl]
# R15 — ★ ROAS LÊN KHUNG 07H, TỚI 15H VẪN ÂM (anh 26/11/2026: "Giờ là mốc 15h. Vậy thêm rule để làm việc đó và áp dụng luôn bây giờ cho ngày hôm nay";
# đo cả đội 20–24/11, 41 camp ★ ROAS lên khung 07h: 24 camp âm lúc 15h → phần còn lại của ngày ROI −25%, chỉ 1/24 về lãi cuối ngày, cắt lúc 15h tránh lỗ $14.8;
# âm lúc 17h / 19h / 22h → 0/26, 0/29, 0/30 về lãi; camp không âm lúc 15h thì phần sau −1…−3% → giữ). Camp ★ ROAS đang bật, lên khung sáng HÔM NAY
# (etp.camp.lich hôm nay giờ UTC < RS_GIO, hoặc giờ đầu có chi trong etp.so_gio_camp là hôm nay giờ ≤ R15_DAU UTC) → từ R15_GIO UTC (15h VN) tới hết ngày Ethopex,
# số hôm nay chi ≥ $R15_CHI mà thu < chi → máy tắt luôn, không báo trước (sổ luật: ngay + moi_khung). Chỉ xét trong ngày lên; qua ngày camp về RL / R0 / L4.
# KHÔNG đi qua AB08 (lệnh tắt thẳng). r15_tat(a) là MỘT chỗ giữ luật — vòng tắt, dòng luật trên trang và chữ in đều đọc từ đây.
R15_GIO, R15_DAU, R15_CHI = 8, 2, 1.0
r15_tat = lambda a: a["chi"] >= R15_CHI and a["thu"] < a["chi"]
R15_NGUONG = f"chi ≥ ${R15_CHI:g} và thu < chi"
tat_r15 = []
try:
    _r15_bay = dt.datetime.now(dt.timezone.utc)
    if _ROAS & _bat and _r15_bay.hour >= R15_GIO and not RK_BAT:
        _r15_ngay = _r15_bay.date().isoformat()
        _r15_camp = {int(x) for x in q(f"""select camp_id from etp.camp where (lich at time zone 'utc')::date = '{_r15_ngay}' and extract(hour from lich at time zone 'utc') < {RS_GIO}
            union select camp_id from (select camp_id, min(ngay + gio * interval '1 hour') t0 from etp.so_gio_camp where chi > 0 group by 1) z
            where t0::date = '{_r15_ngay}' and extract(hour from t0) <= {R15_DAU}""").split() if x.strip().isdigit()}
        _r15_so = bc(_r15_ngay, _r15_ngay) if _r15_camp & _ROAS & _bat else {}; _cmr = {c["id"]: c for c in ds_camp}
        for cid in sorted(_r15_camp & _ROAS & _bat):
            if int(cid) in _rl: continue
            a = _r15_so.get(cid) or _r15_so.get(str(cid)) or {"chi": 0.0, "thu": 0.0}; c = _cmr.get(cid) or {}
            if not r15_tat(a): continue
            tat_r15.append((cid, f"#{(c.get('name') or '')[:80]} · lên khung 07h {_r15_ngay[8:10]}/{_r15_ngay[5:7]}, tới {vn:%H:%M}: chi ${a['chi']:.2f} · thu ${a['thu']:.2f} · lãi ${a['thu'] - a['chi']:+.2f} · ROI {roi(a):+.0f}% → TẮT (luật R15: ★ ROAS lên 07h, từ 15h vẫn âm)"))
except Exception as e:
    loi_may.append((0, f"luật R15 (ROAS lên 07h, 15h vẫn âm) lỗi: {str(e)[:80]}"))
_rl |= {int(x[0] or 0) for x in tat_r15}; tang30 = [x for x in tang30 if int(x[0] or 0) not in _rl]
# C85 — BỘ LUẬT GIAI ĐOẠN CHỢ ≤ 85% (anh 05/12/2026 "Các camp $5 thì dừng. Còn camp đang ngân sách cao mà âm thì giảm hay ngừng luôn. Coi là 1 bộ luật trong
# giai đoạn <= 85% này"): giai đoạn = báo sớm phanh chợ đang giữ (etp.cau_hinh phanh_cho.gia6: giá chợ 6 giờ < phanh_cho.truot.nguong mức thường, gia_adsense.xet_som)
# — KHÔNG theo cờ phanh_cho.chan (cờ đó chỉ chặn tăng / lên camp; C85 là luật cắt). Xét trên NGÀY ĐÃ KHÉP gần nhất (số trong ngày đầu ngày nói thấp),
# áp cả camp thường lẫn ★ ROAS, tắt luôn mọi khung giờ (sổ luật: ngay + moi_khung), lỗ nhiều nhất trước, tối đa cat85.toi_da / nhịp. Hết giai đoạn → luật ngừng; camp đã tắt không tự bật.
#   · ngân sách ≤ ns_thap ($5): chi ≥ chi_min mà thu < chi → TẮT
#   · ngân sách > ns_cao ($15): chi ≥ chi_min mà thu < chi → TẮT (đo 30 ngày, ngày chợ giảm: hôm sau âm nặng −29%, âm nhẹ −9% — hạ không cứu)
#   · ngân sách giữa: chỉ tắt khi ROI < roi_nang (−20%); âm nhẹ giữ (hôm sau +7%)
#   · camp hôm nay đã gỡ lại (chi ≥ chi_min, thu ≥ chi) thì giữ. c85_xet(ns, chi, thu) là MỘT chỗ giữ luật — vòng tắt, thẻ trên trang và chữ in đều đọc từ đây.
C85 = (BANG_LUAT.get("phanh_cho") or {}).get("cat85") or {}
C85_CHI, C85_THAP, C85_CAO, C85_NANG, C85_TOI_DA = float(C85.get("chi_min", 2)), float(C85.get("ns_thap", 5)), float(C85.get("ns_cao", 15)), float(C85.get("roi_nang", -20)), int(C85.get("toi_da", 50))
def c85_xet(ns, chi, thu):
    """None = không chạm · chuỗi = lý do tắt"""
    if chi < C85_CHI or thu >= chi: return None
    if ns <= C85_THAP: return f"ngân sách ≤ ${C85_THAP:g} mà âm"
    if ns > C85_CAO: return f"ngân sách > ${C85_CAO:g} mà âm"
    return f"ngân sách ${C85_THAP:g}–${C85_CAO:g} âm nặng < {C85_NANG:g}%" if (thu - chi) / chi * 100 < C85_NANG else None
tat_c85, _c85_so, C85_TI = [], {}, None
try:
    _g6 = (json.loads(q("select coalesce((select gia_tri::text from etp.cau_hinh where khoa = 'phanh_cho'), '{}')") or "{}").get("gia6")) or {}
    if C85 and not EA.XEM and str(_g6.get("den") or "") > dt.datetime.now(dt.timezone.utc).isoformat():
        C85_TI = float(_g6.get("ti") or 0)
        _c85_ngay = dt.datetime.now(dt.timezone.utc).date() - dt.timedelta(days=1)
        _c85_tt = CONG.camp_truc_tiep_24h() or set()
        for _l in q(f"select camp_id, chi, thu, coalesce(ngan_sach, 0) from {K_SO} where ngay = '{_c85_ngay}' and chi > 0").splitlines():
            _p = _l.split("|")
            if len(_p) != 4 or not _p[0].isdigit() or int(_p[0]) not in _bat: continue
            _c = int(_p[0]); _h = hom.get(_c) or hom.get(str(_c)) or {}; _t = thang.get(_c) or thang.get(str(_c)) or {}
            _ns = float(_h.get("budget") or _t.get("budget") or _p[3] or 0); _chi, _thu = float(_p[1]), float(_p[2])
            _c85_so[_c] = {"ns": _ns, "chi": _chi, "thu": _thu, "nay": (float(_h.get("chi") or 0), float(_h.get("thu") or 0))}
            _ly = c85_xet(_ns, _chi, _thu)
            if not _ly or _c in _c85_tt or _c in _rl: continue
            _cn, _tn = _c85_so[_c]["nay"]
            if _cn >= C85_CHI and _tn >= _cn: continue   # hôm nay đã gỡ lại
            tat_c85.append((_c, f"#{str(_t.get('ten') or _h.get('ten') or '')[:70]} · ${_ns:g}{' ★' if _c in _ROAS else ''} · ngày khép {_c85_ngay:%d/%m} chi ${_chi:.2f} · lãi ${_thu - _chi:+.2f} · ROI {(_thu - _chi) / _chi * 100:+.0f}% → TẮT (luật C85: chợ {C85_TI * 100:.0f}% mức thường, {_ly})"))
        tat_c85 = sorted(tat_c85, key=lambda x: float(x[1].split("lãi $")[1].split(" ")[0]))[:C85_TOI_DA]
except Exception as e:
    loi_may.append((0, f"luật C85 (giai đoạn chợ ≤ 85%) lỗi: {str(e)[:80]}"))
_rl |= {int(x[0] or 0) for x in tat_c85}; tang30 = [x for x in tang30 if int(x[0] or 0) not in _rl]
# CH — CHỢ NGUY HIỂM: TẮT HẾT (anh 05/12/2026 "Đảm bảo khi thị trường rơi xuống ngưỡng nguy hiểm thì ko còn camp nào live"): báo sớm phanh chợ đang giữ
# (etp.cau_hinh phanh_cho.gia6 còn hạn) VÀ giá chợ 6 giờ < phanh_cho.cat_het.gia mức thường (số đo lượt này gia6_nay; mất số đo thì lấy số lúc vào phanh — không đo được
# giá thì coi như còn nguy hiểm) → MỌI camp đang bật vào danh sách tắt: camp thường lẫn ★ ROAS, lãi hay lỗ, không trần số camp, không giữ camp cảm biến (sổ luật tat.bo_cam_bien).
# KHÔNG theo cờ phanh_cho.chan. Chỉ chừa camp anh lệnh trực tiếp trong 24 giờ (lệnh trực tiếp vượt mọi phanh của máy). Camp đã tắt không tự bật lại.
# Danh sách = camp ACTIVE của Ethopex (_bat) HỢP camp ACTIVE trong kho etp.camp (đồng bộ 10 phút) — camp máy luật bỏ không xét (tạo trước 20/11) cũng không được sót.
CH_GIA = float(((BANG_LUAT.get("phanh_cho") or {}).get("cat_het") or {}).get("gia") or 0)
def ch_xet(g6, g6_nay, bay):
    """hàm thuần: trạng thái gia6 {ti, den} + số đo lượt này + giờ ISO → tỉ lệ giá đang nguy hiểm | None (không nguy hiểm / luật tắt)"""
    if not CH_GIA or str((g6 or {}).get("den") or "") <= bay: return None
    ti = g6_nay if g6_nay is not None else (g6 or {}).get("ti")
    return float(ti) if ti is not None and float(ti) < CH_GIA else None
tat_ch, CH_TI = [], None
try:
    _pc_ch = json.loads(q("select coalesce((select gia_tri::text from etp.cau_hinh where khoa = 'phanh_cho'), '{}')") or "{}")
    CH_TI = None if EA.XEM else ch_xet(_pc_ch.get("gia6"), _pc_ch.get("gia6_nay"), dt.datetime.now(dt.timezone.utc).isoformat())
    if CH_TI is not None:
        _ch_tt = CONG.camp_truc_tiep_24h() or set()
        _ch_ten = {int(c["id"]): str(c.get("name") or "") for c in ds_camp}
        _ch_kho = {int(x) for x in q("select camp_id from etp.camp where trang_thai = 'ACTIVE'").split() if x.isdigit()}
        for _c in sorted({int(x) for x in _bat} | _ch_kho):
            if _c in _ch_tt: continue
            _h = hom.get(_c) or hom.get(str(_c)) or {}
            tat_ch.append((_c, f"#{(_ch_ten.get(_c) or str(_h.get('ten') or ''))[:70]}{' ★' if _c in _ROAS else ''} · hôm nay chi ${float(_h.get('chi') or 0):.2f} thu ${float(_h.get('thu') or 0):.2f} → TẮT (luật CH: giá chợ 6 giờ {CH_TI * 100:.0f}% mức thường, dưới ngưỡng nguy hiểm {CH_GIA * 100:.0f}% — tắt hết camp)"))
except Exception as e:
    loi_may.append((0, f"luật CH (chợ nguy hiểm: tắt hết camp) lỗi: {str(e)[:80]}"))
_rl |= {int(x[0] or 0) for x in tat_ch}; tang30 = [x for x in tang30 if int(x[0] or 0) not in _rl]
# RN — ★ ROAS NUÔI DẦN (Dol 22/11/2026 "camp mới $5, lãi thì nuôi dần lên"; anh "Ok. Làm theo đề xuất"): camp ★ ROAS đang bật, ngân sách $5–$15 — từ lần đổi
# ngân sách gần nhất (tăng / giảm thành công trong etp.nhat_ky; chưa đổi thì từ lúc lên camp) chi > roas_nuoi.chi và ROI > roas_nuoi.roi% → máy tăng bậc kế trong
# roas_nuoi.bac ($5 → $10 → $15 → $20, sổ luật chung). Từ $20 đi tiếp qua T30. Một camp một quyết định: RL / R0 / sắp tắt thắng RN. Khung giờ / nhịp / rào chắn ở worker + lam-ethopex + cong.kiem.
RN = BANG_LUAT["roas_nuoi"]; RN_CHI, RN_ROI, RN_BAC = float(RN["chi"]), float(RN["roi"]), sorted(int(x) for x in RN["bac"])
# NGƯỠNG CHI THEO NGÂN SÁCH (anh 30/11/2026 chi_ns 0.2: "trong ngày roi > 50% và chi > 20% là tăng luôn"; trước đó 26/11/2026 "sửa hết chỗ hở": camp $5 phải tiêu 2 ngày mới qua $10 → tăng muộn): chi ≥ min($RN_CHI, chi_ns × ngân sách).
# Đo cả đội ★ ROAS $5 lên từ 18/11: ngày đầu chi ≥ $4 & ROI > 50% → các ngày sau ROI +42% (8 camp, chi $28.69); đối chứng ngày đầu ROI 0–50% → +19% (18 camp).
RN_NS = float(RN.get("chi_ns") or 0); _rn_ng = lambda ns: min(RN_CHI, RN_NS * ns) if RN_NS and ns > 0 else RN_CHI
tang_roas, _rn_so = [], {}
try:
    _rn_cm = {int(c["id"]): c for c in ds_camp}
    _rn_ns = {c: float((_rn_cm.get(c) or {}).get("budget_daily") or 0) for c in (_ROAS & {int(x) for x in _bat}) if c not in _rl and c not in {int(x) for x in _SE_TAT}}
    _rn_ds = sorted(c for c, n in _rn_ns.items() if RN_BAC[0] <= n < RN_BAC[-1])
    _rn_tao = {int(k): v for k, v in _tao.items()}
    if _rn_ds and not RN.get("tat"):   # RN TẮT (anh 01/12/2026 "tắt RN": trùng RĐ) — tang_roas chỉ còn lệnh RĐ
        _v = ",".join(f"({int(c)}, " + (f"'{_rn_tao[c].isoformat()}'" if _rn_tao.get(c) else "NULL") + "::timestamptz)" for c in _rn_ds)
        for l in q(f"""with v(c, t0) as (values {_v}),
              m as (select c, greatest(coalesce(t0, now() - interval '30 days'), coalesce((select max(k.luc) from etp.nhat_ky k where k.ok and k.viec in ('tang', 'giam') and k.camp_id = v.c), '-infinity'), coalesce((select max(to_timestamp(x->>'luc', 'HH24:MI DD/MM/YYYY')::timestamp at time zone 'Asia/Ho_Chi_Minh') from xv_khoa_ngoai n, jsonb_array_elements(n.gia_tri) x where n.ten = 'ethopex_nhat_ky' and x->>'ok' = 'true' and x->>'viec' in ('tang', 'giam') and x->>'id' = v.c::text and x->>'luc' ~ '^\\d\\d:\\d\\d \\d\\d/\\d\\d/\\d{{4}}$'), '-infinity')) t from v)   -- + nhật ký gốc studio (etp.nhat_ky chép trễ 10–20 phút qua dong-bo: 30/11/2026 #114907 vừa tăng $5→$10 lúc 15:43 mà RN vẫn tính từ 29/11 → đòi $10→$15)
            select m.c, to_char(m.t at time zone 'Asia/Ho_Chi_Minh', 'HH24:MI DD/MM'), coalesce(sum(s.chi), 0), coalesce(sum(s.thu / {_HS_S}), 0)
            from m left join etp.so_gio_camp s on s.camp_id = m.c and s.ngay::timestamp + make_interval(hours => s.gio::int) >= date_trunc('hour', m.t at time zone 'UTC')
            group by 1, 2""").splitlines():
            p = l.split("|")
            if len(p) < 4: continue
            c, moc, chi_, thu_ = int(p[0]), p[1], float(p[2]), float(p[3]); ns_ = _rn_ns[c]; _rn_ke = min(b for b in RN_BAC if b > ns_)   # KHÔNG đặt tên ke: đè hàm ke() dòng 104 → thẻ xét luật 'int' object is not callable (22/11/2026)
            r_ = (thu_ - chi_) / chi_ * 100 if chi_ > 0 else None
            _rn_so[c] = {"moc": moc, "chi": chi_, "thu": thu_, "roi": r_, "ns": ns_, "ke": _rn_ke}
            if chi_ >= _rn_ng(ns_) and r_ is not None and r_ > RN_ROI:
                tang_roas.append((c, f"#{(_rn_cm[c].get('name') or '')[:80]} · từ {moc} VN: chi ${chi_:.2f} · thu ${thu_:.2f} · ROI {r_:+.0f}% · ${ns_:g} → ${_rn_ke}"))
except Exception as e:
    loi_may.append((0, f"luật RN (★ ROAS nuôi dần) lỗi: {str(e)[:80]}"))
# RĐ — ★ ROAS LÃI KHUNG ĐÊM + SÁNG TỰ TĂNG ×1,5 (anh 30/11/2026: "tăng bậc tự động cho cam ROAS có lãi ở khung 22h đến 7h sáng. Nếu ROI > 10% + chi > 80% ngân sách
# thì tăng lên bậc tiếp theo tự động. Tối đa 30$" + "mở rộng thêm cả khung từ 8h sáng đến 12h trưa" + "cái nào trùng thì chủ động gộp lại, ko chạy trùng. Bậc thì tăng theo 1.5x
# … Ko dùng bậc của nơi khác !! Ngân sách hiện tại bao nhiêu thì cứ 1.5x"): camp ★ ROAS đang bật, giờ VN trong 22–07h hoặc 08–12h, số HÔM NAY (ngày Ethopex)
# chi > RD_SP% ngân sách và ROI > RD_ROI% → ⌊ngân sách × 1,5⌋, trần $30 (KHÔNG dùng thang BANG_LUAT). GỘP: trong khung RĐ, RĐ là luật tăng DUY NHẤT của camp ★ ROAS —
# bỏ RN (★ ROAS nuôi dần) và T30 ★ ROAS thắng của camp ★ ROAS ra khỏi danh sách, không hai luật cùng tăng một camp. Ngoài khung, RN / T30 ★ chạy như cũ.
# Đi chung đường tang_roas của worker (08–12h nằm khung sáng → cờ qua_cong để worker nạp). RL / R0 / RS / sắp tắt thắng RĐ.
RD_ROI, RD_SP, RD_TRAN, RD_HS = 10, 80, 30, 1.5
RD_KHUNG = ((22, 24), (0, 7), (8, 12))
_rd_so = {}   # camp → ngân sách đích của RĐ (tang_roas chung đường RN / RĐ: thẻ phải biết lệnh tăng đến từ luật nào)
try:
    _rd_gio = (dt.datetime.now(dt.timezone.utc) + dt.timedelta(hours=7)).hour
    if not RK_BAT and any(a <= _rd_gio < b for a, b in RD_KHUNG):
        tang_roas = [x for x in tang_roas if int(x[0] or 0) not in _ROAS]   # gộp: RN nhường RĐ
        tang30 = [x for x in tang30 if int(x[0] or 0) not in _ROAS]         # gộp: T30 ★ ROAS thắng nhường RĐ
        _rd_co = _rl | {int(x) for x in _SE_TAT}
        _rd_cm = {int(c["id"]): c for c in ds_camp}
        for c in sorted(_ROAS & {int(x) for x in _bat}):
            if c in _rd_co: continue
            ns_ = float((_rd_cm.get(c) or {}).get("budget_daily") or 0)
            if ns_ <= 0 or ns_ >= RD_TRAN: continue
            h = hom.get(c) or hom.get(str(c)) or {}; chi_, thu_ = float(h.get("chi") or 0), float(h.get("thu") or 0)
            if chi_ <= 0 or chi_ <= ns_ * RD_SP / 100: continue
            r_ = (thu_ - chi_) / chi_ * 100
            if r_ <= RD_ROI: continue
            moi = int(min(math.floor(ns_ * RD_HS), RD_TRAN))
            if moi <= ns_: continue
            _rd_so[c] = moi   # thẻ RN đọc bậc đích RĐ từ đây — camp RĐ có thể không có _rn_so (vd $20 ngoài thang RN → KeyError 'ke' #112099, 01/12/2026)
            tang_roas.append((c, f"#{((_rd_cm.get(c) or {}).get('name') or '')[:80]} · hôm nay {_rd_gio:02d}h VN: chi ${chi_:.2f} ({chi_ / ns_ * 100:.0f}% ngân sách) · thu ${thu_:.2f} · ROI {r_:+.0f}% · ${ns_:g} → ${moi} (luật RĐ: ★ ROAS lãi khung 22–07h / 08–12h, ROI > {RD_ROI}% + chi > {RD_SP}% → ×1,5 làm tròn xuống, trần ${RD_TRAN})", {"qua_cong": True}))
except Exception as e:
    loi_may.append((0, f"luật RĐ (★ ROAS lãi khung đêm / sáng) lỗi: {str(e)[:80]}"))
# RK / HK — ★ ROAS TĂNG / HẠ THEO BẬC KIÊN (anh 01/12/2026 "2. Tăng theo bậc của K. 3. Hạ theo bậc đó"; số đo ở sổ luật _roas_kien). Cả hai đọc NGÀY ĐÃ KHÉP HÔM QUA
# (ngày Ethopex, khép 07:00 VN), mỗi ngày một camp tối đa MỘT lần đổi: ngân sách hôm qua (etp.so_ngay) phải bằng ngân sách đang chạy và hôm nay (UTC) chưa có lần tăng / giảm nào.
# RK: camp đã qua ngày chạy đầu (ngày đầu có chi < hôm qua, đủ RK tuoi ngày), hôm qua chi ≥ sp% ngân sách + ROI ≥ roi% → bậc kế trong bac; ngân sách lệch thang lên bậc gần nhất phía trên.
# HK: ngân sách trên bậc đầu, hôm qua chi ≥ ha_sp% ngân sách + ROI ≤ ha_roi% → bậc dưới gần nhất; chờ đuôi ngày đang chạy như RL (duoi: hôm nay gỡ về ≥ 0% thì GIỮ).
# Một camp một quyết định: RL / R0 / sắp tắt / G cửa thắng; HK thắng RK. Từ $20 đi tiếp chỉ qua T30 ★.
RK_BAC = sorted(int(x) for x in RK.get("bac") or [5, 10, 15, 20]); RK_NGAY = int(RK.get("ngay") or 3)   # anh 02/12/2026 "mức 2": N ngày đã khép gần nhất đều có chi + ROI ≥ RK_ROI mới tăng
RK_TUOI, RK_SP, RK_ROI, HK_SP, HK_ROI = int(RK.get("tuoi") or 2), float(RK.get("sp") or 80), float(RK.get("roi") or 50), float(RK.get("ha_sp") or 50), float(RK.get("ha_roi") or -20)
ha_rk, _rk_so = [], {}
# RLU / HLU — ★ ROAS TĂNG / HẠ KIỂU LỰU (anh 15/12/2026 "Đặt 1 rule mới là RLU để tách với RK để backup nếu cần"; sổ luật roas_luu, số đo ở _roas_luu).
# RLU: MỘT ngày đã khép hôm qua chi ≥ sp% ngân sách + ROI ≥ roi% → bậc kế trên cùng thang RK_BAC, không chờ đủ RK_NGAY ngày liền. HLU: hôm qua chi ≥ ha_sp% + ROI < ha_roi% → lùi một bậc
# (chờ đuôi ngày đang chạy: hôm nay gỡ về ≥ ha_roi% thì GIỮ). RK / HK giữ nguyên bên dưới làm dự phòng: roas_luu.tat = true là về đúng RK / HK.
RLU = BANG_LUAT.get("roas_luu") or {}; RLU_BAT = RK_BAT and bool(RLU) and not RLU.get("tat")
RLU_TUOI, RLU_SP, RLU_ROI, HLU_SP, HLU_ROI = int(RLU.get("tuoi") or 2), float(RLU.get("sp") or 80), float(RLU.get("roi") or 50), float(RLU.get("ha_sp") or 50), float(RLU.get("ha_roi") or 20)
# AB10 / AB11 — RK TĂNG SỚM (anh 04/12/2026 "làm cái ab để tăng sớm hơn 1 ngày và cái nữa sớm hơn 2 ngày so với RK … Mỗi mẫu 10 camp", migration 0516):
# A/B RK BA NHÓM CỐ ĐỊNH (anh 04/12/2026: "AB.RK.3 (đối chứng = 3 ngày), AB.RK.2, AB.RK.1 … set cho các camp tham gia tương ứng để nhìn. Ko để tự do"):
# camp được GÁN SẴN vào etp.camp_ab (migration 0517), máy luật không tự nhận camp. AB.RK.1 = tăng khi đạt 1 ngày đã khép, AB.RK.2 = 2 ngày liền,
# AB.RK.3 = đối chứng, đủ RK_NGAY ngày như RK. Tăng sớm MỘT lần / camp (_ab_rk_da), sau đó theo RK.
AB_RK_CAN = {"AB.RK.1": 1, "AB.RK.2": 2}
_ab_rk_chay = set(q(f"select ma from etp.ab where trang_thai = 'dang' and kieu like 'rk_%' and '{vn.date()}'::date between bat_dau and coalesce(ket_thuc, bat_dau)").split())
_ab_rk_da = {int(x) for x in q("select a.camp_id from etp.camp_ab a where a.ab in ('AB.RK.1', 'AB.RK.2') and exists (select 1 from etp.nhat_ky n where n.camp_id = a.camp_id and n.ok and n.viec = 'tang' and n.luc >= a.tao)").split() if x.strip().isdigit()} if _ab_rk_chay else set()
try:
    if RK_BAT:
        _rk_cm = {int(c["id"]): c for c in ds_camp}
        _rk_ds = sorted(c for c in (_ROAS & {int(x) for x in _bat}) if c not in _rl and c not in {int(x) for x in _SE_TAT})
        _rk_nay = dt.datetime.now(dt.timezone.utc).date(); _rk_q = (_rk_nay - dt.timedelta(days=1)).isoformat()   # ngày Ethopex = ngày UTC: 00–07h VN biến nay đã sang ngày VN mới, d(1) lúc đó là ngày CHƯA khép
        _rk_hq = bc(_rk_q, _rk_q) if _rk_ds else {}
        _rk_dau, _rk_nsq, _rk_doi, _rk_3 = {}, {}, set(), {}
        if _rk_ds:
            _v = ",".join(str(c) for c in _rk_ds)
            for l in q(f"select camp_id, min(ngay) filter (where chi > 0), max(ngan_sach) filter (where ngay = '{_rk_q}') from etp.so_ngay where camp_id in ({_v}) group by 1").splitlines():
                p = l.split("|")
                if len(p) >= 3 and p[0].strip().isdigit():
                    if p[1].strip(): _rk_dau[int(p[0])] = p[1].strip()[:10]
                    if p[2].strip(): _rk_nsq[int(p[0])] = float(p[2])
            _rk_tu = (_rk_nay - dt.timedelta(days=RK_NGAY)).isoformat()
            for l in q(f"select camp_id, ngay, chi, thu from etp.so_ngay where camp_id in ({_v}) and ngay >= '{_rk_tu}' and ngay <= '{_rk_q}' and chi > 0").splitlines():
                p = l.split("|")
                if len(p) >= 4 and p[0].strip().isdigit() and float(p[2]) > 0: _rk_3.setdefault(int(p[0]), {})[p[1].strip()[:10]] = (float(p[3]) - float(p[2])) / float(p[2]) * 100
            _rk_doi = {int(x) for x in q(f"select distinct camp_id from etp.nhat_ky where ok and viec in ('tang', 'giam') and camp_id in ({_v}) and luc >= (date_trunc('day', now() at time zone 'utc') at time zone 'utc')").split() if x.strip().isdigit()}
        for c in _rk_ds:
            ns_ = float((_rk_cm.get(c) or {}).get("budget_daily") or 0); ten_ = ((_rk_cm.get(c) or {}).get("name") or "")
            a = _rk_hq.get(c) or _rk_hq.get(str(c)) or {"chi": 0.0, "thu": 0.0}; chi_, thu_ = float(a.get("chi") or 0), float(a.get("thu") or 0)
            r_ = (thu_ - chi_) / chi_ * 100 if chi_ > 0 else None
            _tuoi = (_rk_nay - dt.date.fromisoformat(_rk_dau[c])).days if _rk_dau.get(c) else None
            _yen = c not in _rk_doi and _rk_nsq.get(c) is not None and round(_rk_nsq[c]) == round(ns_)
            _len = next((b for b in RK_BAC if b > ns_), None); _xuong = next((b for b in reversed(RK_BAC) if b < ns_), None)
            _r3 = _rk_3.get(c) or {}; _du3 = len(_r3) >= RK_NGAY and all(v >= RK_ROI for v in _r3.values())
            _rk_so[c] = {"r3": _r3, "du3": _du3, "ns": ns_, "chi": chi_, "thu": thu_, "roi": r_, "tuoi": _tuoi, "yen": _yen, "len": _len, "xuong": _xuong, "doi": c in _rk_doi, "nsq": _rk_nsq.get(c)}
            if ns_ <= 0 or not _yen or r_ is None: continue
            _so = f"#{ten_[:80]} · hôm qua {_rk_q[8:10]}/{_rk_q[5:7]}: chi ${chi_:.2f} ({chi_ / ns_ * 100:.0f}% ngân sách) · thu ${thu_:.2f} · ROI {r_:+.0f}%"
            if _xuong is not None and chi_ >= ns_ * HK_SP / 100 and r_ <= HK_ROI:
                if duoi(c, ns_, 0, ten_, "HK"): ha_rk.append((c, f"{_so} · luật HK: ★ ROAS hôm qua chi ≥ {HK_SP:g}% ngân sách, ROI ≤ {HK_ROI:g}%, lùi một bậc · ${ns_:g} → ${_xuong}"))
            elif RLU_BAT and _xuong is not None and chi_ >= ns_ * HLU_SP / 100 and r_ < HLU_ROI:
                if duoi(c, ns_, HLU_ROI, ten_, "HLU"): ha_rk.append((c, f"{_so} · luật HLU: ★ ROAS hôm qua chi ≥ {HLU_SP:g}% ngân sách, ROI < {HLU_ROI:g}%, lùi một bậc · ${ns_:g} → ${_xuong}"))
            elif RLU_BAT and _len is not None and _tuoi is not None and _tuoi >= RLU_TUOI and chi_ >= ns_ * RLU_SP / 100 and r_ >= RLU_ROI:
                tang_roas.append((c, f"{_so} · camp ngày thứ {_tuoi + 1} · luật RLU: ★ ROAS kiểu Lựu, một ngày đã khép ROI ≥ {RLU_ROI:g}% + chi ≥ {RLU_SP:g}% ngân sách · ${ns_:g} → ${_len}", {"qua_cong": True}))
            elif _len is not None and _tuoi is not None and chi_ >= ns_ * RK_SP / 100 and r_ >= RK_ROI:
                if _tuoi >= RK_TUOI and chi_ >= ns_ * RK_SP / 100 and r_ >= RK_ROI and _du3:   # luật RK nguyên như cũ (check-etp-gop-y giữ nguyên chuỗi điều kiện này)
                    tang_roas.append((c, f"{_so} · camp ngày thứ {_tuoi + 1} · luật RK: ★ ROAS bậc Kiên, {RK_NGAY} ngày đã khép đều ROI ≥ {RK_ROI:g}% ({" · ".join(f"{v:+.0f}%" for _, v in sorted(_r3.items()))}) + hôm qua chi ≥ {RK_SP:g}% ngân sách · ${ns_:g} → ${_len}", {"qua_cong": True}))
                else:   # AB.RK.1 / AB.RK.2: camp đã gán nhóm, chưa đủ ngày liền cho RK → tăng sớm theo số ngày của nhóm
                    _ma = (_AB_CO.get(c) or "").split("|")[0]; _can = AB_RK_CAN.get(_ma) if _ma in _ab_rk_chay else None
                    _k, _dk = 0, _rk_nay - dt.timedelta(days=1)
                    while _r3.get(_dk.isoformat(), RK_ROI - 1) >= RK_ROI: _k += 1; _dk -= dt.timedelta(days=1)
                    if _can and _k >= _can and c not in _ab_rk_da:
                        tang_roas.append((c, f"{_so} · camp ngày thứ {_tuoi + 1} · {_ma}: đạt {_k} ngày đã khép liền ROI ≥ {RK_ROI:g}% + hôm qua chi ≥ {RK_SP:g}% ngân sách, tăng sớm hơn RK {RK_NGAY - _k} ngày · ${ns_:g} → ${_len}", {"qua_cong": True}))
except Exception as e:
    loi_may.append((0, f"luật RK / HK (★ ROAS bậc Kiên) lỗi: {str(e)[:80]}"))
# G10 — HẠ VỀ $10 RỒI TẮT (hướng dẫn team 31/10/2026: "ngân sách lên $30 mà camp rois giảm là mình giảm luôn budget về ~ 10$ sau đó theo dõi 1,2 ngày mà rois
# vẫn kém, mình off đi"; anh: "Có áp dụng g10 cho roas") — MỌI camp đang bật, kể cả ★ ROAS (xét SAU _bo_roas). Bước 1: ngân sách > G10_NS, 3 ngày đã khép
# (D−1..D−3) chi ≥ 1 ngày ngân sách mà ROI < G10_ROI% → máy hạ THẲNG về $10. Ngưỡng ngân sách đúng bộ lọc team gửi trên Ethopex (anh 31/10/2026 ảnh:
# "Campaign Status: Active · Budget Daily: > 15 · ROI: < 15") — ngân sách > $15, tức camp $20 / $30 (không đi từng bậc). Bước 2: camp G10 đã hạ (etp.cau_hinh 'g10' = {camp: ngày hạ},
# worker ghi khi hạ xong) có G10_THEO ngày đã khép SAU ngày hạ mà ROI vẫn < G10_ROI% → báo trước một nhịp rồi máy tắt (cùng đường L3 / RL).
# Đang theo dõi thì khoá tăng / nhân bản / lên ROAS; qua được thì hết theo dõi, kém lại thì hạ lại.
G10_NS, G10_DICH, G10_ROI, G10_THEO = 15, 10, 0, 2   # G10_ROI 15 → 0 (anh 05/11/2026 "không giảm camp đang lãi": giảm khi ROI 24h trước ≥ 0 → −$1,59/camp so đối chứng +$0,04)
assert G10_DICH == BANG_LUAT["g10_dich"], "đích G10 lệch sổ luật chung (g10_dich) — máy làm mở cổng giảm theo sổ, lệch là lệnh hạ bị chặn như 16/11/2026"
# NHÁNH KÉM ĐI (anh 02/11/2026 "có, thêm luôn" — team: "những camp mà last 5 day có tín hiệu rois kém đi … giảm budget theo dõi 2 ngày tiếp, vẫn kém thì off"):
# Nhánh "kém đi" (ROI còn dương mà tụt so 4 ngày trước → hạ $10) ĐÃ BỎ 05/11/2026: không giảm camp đang lãi (số toàn đội: −$1,59/camp so đối chứng +$0,04).
# G10 HỒI (anh 04/11/2026 "Camp ROAS về $10 theo dõi thì chưa có rule để tăng trở lại" → "ok"): camp G10 đã hạ, đủ G10_THEO ngày đã khép sau ngày hạ, ROI ≥ G10_HOI%
# và chi ≥ 1 ngày ngân sách → nâng thẳng về ngân sách TRƯỚC lúc hạ (nhật ký G10 'truoc'), gỡ khỏi sổ G10 (worker). Áp cả ★ ROAS — đường tăng duy nhất của camp ROAS
# (_bo_roas gạt ROAS khỏi mọi luật tăng). Tụt lại thì G10 hạ như cũ. Ngưỡng 30% (cao hơn ngưỡng tắt 15%) để không giật lên xuống.
G10_HOI = 30
# G25 — NGÂN SÁCH LỚN, HÔM QUA KÉM (anh 01/12/2026: "camp mà có ngân sách > $25, mà ROI hqua <10% … cho về $10 và theo dõi thêm 1 hôm rồi off", "áp dụng luôn"):
# ngân sách > G25_NS, ngày đã khép HÔM QUA (D−1, ngày thật — không bỏ ngày thị trường xấu) chi ≥ G25_CHI mà ROI < G25_ROI% → hạ THẲNG về $G10_DICH, cùng đường G10
# (worker ghi sổ 'g10' khi hạ xong). Sổ etp.cau_hinh 'g25' {camp: ngày xét} đánh dấu camp vào bằng cửa này → bước theo dõi chỉ G25_THEO ngày đã khép, ROI vẫn < G25_ROI% thì tắt
# (G10 hồi giữ nguyên: ROI ≥ G10_HOI% thì lên lại theo thang). Áp mọi camp đang bật như G10, kể cả ★ ROAS.
G25_NS, G25_ROI, G25_CHI, G25_THEO = 25, 10, 1.0, 1
# G20 (anh 01/12/2026: "Thêm G20 với ngân sách >= 20 mà ROI < 5 thì phải giảm để theo dõi"): cùng cửa G25, bậc dưới, xét SAU G25. Sổ 'g25' ghi "ngày G20" cho camp vào bằng cửa này.
# NGƯỠNG CHỐT SAU PHÂN TÍCH 30 NGÀY (anh 01/12/2026 "Ok. Làm theo đề xuất"): một ngày kém chưa đủ — camp > $25 hôm qua < 10% thì hôm sau vẫn ROI +14%, camp $20–25 hôm qua < 5% hôm sau +6%.
# Chỉ khi có xác nhận nhiều ngày hôm sau mới lỗ thật: > $25 hôm qua < 10% VÀ 3 ngày đã khép < 10% → hôm sau −6%; $20–25 hôm qua < 0% VÀ 7 ngày đã khép < 10% → hôm sau −9%.
# Ngưỡng tắt sau 1 ngày theo dõi = ngưỡng hôm qua của chính cửa (G25 10%, G20 0%).
G20_NS, G20_ROI, G25_DAI, G20_DAI, G_DAI_ROI = 20, 0, 3, 7, 10
# (tên, điều kiện ngân sách, ngưỡng ROI hôm qua, chữ ngân sách, số ngày đã khép xác nhận, ngưỡng ROI các ngày đó)
CUA_LON = [("G25", lambda n: n > G25_NS, G25_ROI, f"> ${G25_NS}", G25_DAI, G_DAI_ROI), ("G20", lambda n: n >= G20_NS, G20_ROI, f"≥ ${G20_NS}", G20_DAI, G_DAI_ROI)]
g10, tat_g10, _g10_theo, hoi_g10 = [], [], {}, []
# A/B G10 hồi (AB02, migration 0429): lần A/B kieu g10_hoi đang chạy hôm nay → (mã, nhánh, tên nhánh) của camp; camp đã mang mã A/B khác (etp.camp_ab một camp một mã) → None = theo thang
_ab_g10 = _ab_lan("g10_hoi")   # chia nhánh dùng chung _ab_lan (khai trước vòng xét camp)
_d3s = {dt.date.fromisoformat(d(i)) for i in (1, 2, 3)}
_d4s = {dt.date.fromisoformat(d(i)) for i in (4, 5, 6, 7)}
try:
    try: _g10 = {int(k): dt.date.fromisoformat(v) for k, v in json.loads(q("select gia_tri::text from etp.cau_hinh where khoa = 'g10'") or "{}").items()}
    except Exception: _g10 = {}
    # LỘ TRÌNH G10 HỒI (anh 07/11/2026 "mới từ $10 -> $13, mục tiêu là $20 thì vẫn phải theo đúng lộ trình đó"): bước đầu gỡ camp khỏi sổ g10 nên camp ★ ROAS (không có luật tăng nào khác) kẹt mãi ở $13.
    # Sổ etp.cau_hinh 'g10_lo_trinh' {camp: {dich, luc}}: mỗi bước sau cùng điều kiện bước đầu (đủ G10_THEO ngày đã khép sau bước trước, chi ≥ ngân sách, ROI ≥ G10_HOI) → bậc kế trên thang tới đích.
    try: _g10_lt = json.loads(q("select gia_tri::text from etp.cau_hinh where khoa = 'g10_lo_trinh'") or "{}")
    except Exception: _g10_lt = {}
    try: _g25 = {int(k): v for k, v in json.loads(q("select gia_tri::text from etp.cau_hinh where khoa = 'g25'") or "{}").items()}
    except Exception: _g25 = {}
    _g25_moi = {}
    for cid in sorted(_bat):
        if int(cid) in _SE_TAT or int(cid) in _rl: continue
        _ds = (_ng.get(int(cid)) or [None, []])[1]; a = thang.get(cid) or {}; ten_ = (a.get("ten") or (_ng.get(int(cid)) or [""])[0] or "")[:70]
        ns = float(a.get("budget") or 0)
        lt_ = _g10_lt.get(str(int(cid)))
        if lt_ and G10_DICH < ns < float(lt_["dich"]) and int(cid) not in _g10:
            sau = sorted(x for x in _ds if x[0] > dt.date.fromisoformat(lt_["luc"]))[:G10_THEO]
            cs, ts = sum(x[1] for x in sau), sum(x[2] for x in sau)
            ve = min((b for b in BAC if ns < b <= float(lt_["dich"])), default=None)
            if ve and len(sau) >= G10_THEO and cs >= ns and (ts - cs) / cs * 100 >= G10_HOI:
                hoi_g10.append((cid, f"#{ten_} · lộ trình G10 hồi tới ${lt_['dich']:g}, {G10_THEO} ngày đã khép sau bước trước: chi ${cs:.2f} · lãi ${ts - cs:+.2f} · ROI {(ts - cs) / cs * 100:+.0f}% ≥ {G10_HOI}% · ${ns:.0f} → ${ve} (luật G10 hồi: bậc kế trên thang)", {"dich": lt_["dich"]})); continue
        ngay_ha = _g10.get(int(cid)) if ns <= G10_DICH else None   # sổ ghi theo lệnh đã gửi — ngân sách thật chưa về $10 thì coi như chưa hạ, xét hạ lại
        _la25 = int(cid) in _g25   # vào bằng cửa G25: theo dõi G25_THEO ngày, ngưỡng tắt G25_ROI
        _la20 = _la25 and "G20" in str(_g25[int(cid)])
        _theo, _ngt, _ten_l = (G25_THEO, G20_ROI, "G20") if _la20 else (G25_THEO, G25_ROI, "G25") if _la25 else (G10_THEO, G10_ROI, "G10")
        if ngay_ha:
            sau = sorted(x for x in _ds if x[0] > ngay_ha)[:_theo]
            if len(sau) < _theo: _g10_theo[int(cid)] = ngay_ha; continue
            cs, ts = sum(x[1] for x in sau), sum(x[2] for x in sau)
            if cs >= ns and (ts - cs) / cs * 100 >= G10_HOI:
                # ngân sách TRƯỚC lúc hạ = ngân sách thật cao nhất 7 ngày trước ngày hạ (etp.so_ngay.ngan_sach) — không đọc nhật ký lệnh (04/11/2026: #66666 lệnh G10 ghi thất bại mà ngân sách vẫn về $10)
                truoc_ = q(f"select max(ngan_sach) from etp.so_ngay where camp_id = {int(cid)} and ngay between '{ngay_ha - dt.timedelta(days=7)}' and '{ngay_ha}'")
                cu_ = float(truoc_) if truoc_ and truoc_.replace('.', '', 1).isdigit() else 0
                # A/B AB02 (sổ etp.ab kieu g10_hoi): nhánh thu = theo THANG (anh 05/11/2026 mọi bước ≤ ×1,5: bậc cao nhất ≤ min(ngân sách cũ, ns × 1,5), $10 → $13)
                # · nhánh doi = về ngân sách cũ (luật 04/11/2026), làm tròn xuống bậc thang gần nhất (MUC của lam-ethopex chỉ nhận mức trên thang). Không có lần A/B đang chạy = theo thang.
                nh_ = _ab_g10(int(cid))
                tran_ = cu_ if nh_ and nh_[1] == "doi" else min(cu_, ns * 1.5)
                ve = max((b for b in BAC + [30] if ns < b <= tran_), default=None)
                if ve: hoi_g10.append((cid, f"#{ten_} · hạ về ${G10_DICH} ngày {ngay_ha:%d/%m}, {G10_THEO} ngày đã khép sau đó: chi ${cs:.2f} · lãi ${ts - cs:+.2f} · ROI {(ts - cs) / cs * 100:+.0f}% ≥ {G10_HOI}% · trước lúc hạ ${cu_:.0f}"
                                      f"{f' · {nh_[0]} {nh_[2]}' if nh_ else ''} · ${ns:.0f} → ${ve} (luật G10 hồi{': về ngân sách cũ' if nh_ and nh_[1] == 'doi' else ': lên lại theo thang, mỗi bước ≤ ×1,5'})", {**({"ab": nh_[:2]} if nh_ else {}), **({} if nh_ and nh_[1] == "doi" else {"dich": min(cu_, 20)})})); continue
            if cs > 0 and (ts - cs) / cs * 100 < _ngt and duoi(int(cid), ns, _ngt, ten_, _ten_l):
                tat_g10.append((cid, f"#{ten_} · hạ về ${G10_DICH} ngày {ngay_ha:%d/%m}, {_theo} ngày đã khép sau đó: chi ${cs:.2f} · lãi ${ts - cs:+.2f} · ROI {(ts - cs) / cs * 100:+.0f}% → TẮT (luật {_ten_l}: vẫn < {_ngt}%)"))
                continue
        _cua = next((c for c in CUA_LON if c[1](ns)), None)
        if _cua:
            _h25 = (q(f"select chi, thu from {K_SO} where camp_id = {int(cid)} and ngay = '{d(1)}'") or "").split("|")
            _hd = (q(f"select coalesce(sum(chi), 0), coalesce(sum(thu), 0) from {K_SO} where camp_id = {int(cid)} and ngay between '{d(_cua[4])}' and '{d(1)}'") or "").split("|")
            if len(_h25) == 2 and len(_hd) == 2 and float(_h25[0] or 0) >= G25_CHI and float(_hd[0] or 0) > 0:
                c1_, t1_ = float(_h25[0]), float(_h25[1] or 0); r1_ = (t1_ - c1_) / c1_ * 100
                cd_, td_ = float(_hd[0]), float(_hd[1] or 0); rd_ = (td_ - cd_) / cd_ * 100
                if r1_ < _cua[2] and rd_ < _cua[5]:
                    try: ly = NT.chan_giam(api, cid)
                    except Exception: ly = None
                    if not ly:
                        g10.append((cid, f"#{ten_} · ${ns:g} → ${G10_DICH} · hôm qua chi ${c1_:.2f} · lãi ${t1_ - c1_:+.2f} · ROI {r1_:+.1f}% < {_cua[2]}% · {_cua[4]} ngày đã khép ROI {rd_:+.1f}% < {_cua[5]}% (luật {_cua[0]}: ngân sách {_cua[3]}, theo dõi {G25_THEO} ngày rồi tắt)"))
                        _g25_moi[str(int(cid))] = d(1) if _cua[0] == "G25" else f"{d(1)} {_cua[0]}"
                    continue
        if ns <= G10_NS: continue
        x3 = [x for x in _ds if x[0] in _d3s]; c3, t3 = sum(x[1] for x in x3), sum(x[2] for x in x3)
        if len(x3) < 3 or c3 < ns: continue   # chạy đủ 3 ngày: cả 3 ngày đã khép đều có chi (anh 31/10/2026 "ROI 3 ngày và phải chạy từ 3 ngày trở lên")
        r3_ = (t3 - c3) / c3 * 100
        x4 = [x for x in _ds if x[0] in _d4s]; c4, t4 = sum(x[1] for x in x4), sum(x[2] for x in x4); r4_ = (t4 - c4) / c4 * 100 if c4 else None
        if r3_ >= G10_ROI: continue   # nhánh "kém đi" (ROI còn dương mà tụt) đã bỏ 05/11/2026 — không giảm camp đang lãi
        try: ly = NT.chan_giam(api, cid)
        except Exception: ly = None
        if not ly: g10.append((cid, f"#{ten_} · ${ns:g} → ${G10_DICH} · 3 ngày đã khép chi ${c3:.2f} · lãi ${t3 - c3:+.2f} · ROI {r3_:+.1f}%" + (
            f" < {G10_ROI}% (luật G10 — hướng dẫn team)")))
    # sổ G25: thêm camp vừa vào cửa G25; bỏ camp đã rời G10 (không còn trong sổ g10, cũng không vừa xét hạ) — vào lại G10 bằng cửa thường thì theo luật G10
    _g25_giu = {str(k): v for k, v in _g25.items() if k in _g10 or str(k) in _g25_moi}
    _g25_giu.update(_g25_moi)
    if _g25_giu != {str(k): v for k, v in _g25.items()} and not EA.XEM:
        q(f"insert into etp.cau_hinh (khoa, gia_tri, ghi, ai) values ('g25', '{json.dumps(_g25_giu)}'::jsonb, 'camp vào G10 bằng cửa G25 (ngân sách > $25, ROI hôm qua < 10% và 3 ngày < 10%) / G20 (≥ $20, hôm qua < 0% và 7 ngày < 10%): theo dõi 1 ngày rồi tắt — anh 01/12/2026', 'luat-ethopex.py') on conflict (khoa) do update set gia_tri = excluded.gia_tri")
except Exception as e:
    loi_may.append((0, f"luật G10 lỗi: {str(e)[:80]}"))
# AB08 GIỮ $10 HAY TẮT (anh 16/11/2026 "làm cả 2" — review luật tắt ★ ROAS: RL / G10 bước 2 chưa từng có đối chứng, mọi camp chạm điều kiện đều bị tắt; 30 ngày tới 16/11
# RL tắt 15 camp cả đời +$70, G10 tắt 13 camp +$59, camp ROAS lỗ 2 ngày chi < $20 để chạy tiếp 7 ngày sau +17…+27%): camp ★ ROAS chạm RL hoặc G10 bước 2 (không dính luật
# tắt khác, chưa thuộc A/B khác) → nhánh đang ít camp hơn. thu = KHÔNG tắt, ngân sách > $G10_DICH thì hạ về $G10_DICH (đường g10 của worker, ghi sổ 'g10' như G10 bước 1),
# khoá tăng như G10 đang theo dõi (G10 hồi vẫn nâng lại được); doi = tắt như luật. L4 vẫn tắt cả hai nhánh. Nhánh ghi etp.camp_ab NGAY lúc chạm (đo từ lúc vào, etp.ab_so).
_ab_giu, _ab_giu_cam, ab_giu = _ab_lan("roas_giu"), set(), []
try:
    if _ab_giu.dang:
        _cm8 = {int(c["id"]): c for c in ds_camp}
        for _ds8, _luat8 in ((tat_roas, "RL"), (tat_g10, "G10")):
            for x in list(_ds8):
                c8 = int(x[0] or 0)
                if c8 not in _ROAS or c8 in _SE_TAT: continue
                nh8 = _ab_giu(c8)
                if not nh8: continue
                q(f"insert into etp.camp_ab (camp_id, ab, nhanh) values ({c8}, '{nh8[0]}', '{nh8[1]}') on conflict (camp_id) do nothing")
                if nh8[1] != "thu": continue
                _ds8.remove(x); _ab_giu_cam.add(c8)
                ns8 = float((_cm8.get(c8) or {}).get("budget_daily") or 0)
                ab_giu.append((c8, f"{x[1].split(' → TẮT')[0]} → GIỮ ({nh8[0]} {nh8[2]}: luật {_luat8} không tắt{f', hạ ${ns8:g} → ${G10_DICH}' if ns8 > G10_DICH else ''})"))
                if ns8 > G10_DICH: g10.append((c8, f"{x[1].split(' → TẮT')[0]} · ${ns8:g} → ${G10_DICH} ({nh8[0]} {nh8[2]}: luật {_luat8} hạ thay vì tắt)"))
except Exception as e:
    loi_may.append((0, f"A/B AB08 (giữ $10 thay tắt ROAS) lỗi: {str(e)[:80]}"))
_g10_cam = {int(x[0]) for x in g10 + tat_g10} | set(_g10_theo) | _ab_giu_cam
# H2 — TĂNG BẬC RỒI LỖ 2 NGÀY ĐÃ KHÉP → HẠ VỀ $1 (anh 04/11/2026 "Đc. Làm đi và áp dụng", sau #68815 $1→$7 rồi −33% / −56% mà không luật nào kéo về):
# lần tăng gần nhất trong 5 ngày, từ đó tới nay KHÔNG tăng thêm, và 2 ngày đã khép sau lần tăng (D−1, D−2) đều lỗ (chi ≥ $0.5, thu < chi) → hạ thẳng về $1, KHÔNG tắt
# (L3 vẫn tắt nếu lỗ ngày thứ 3). Đo 22–31/10: 102 lần, 3 ngày kế để nguyên −$35.77 · hạ về $1 −$4.66 · tắt $0 nhưng mất +$31.91 của 28% camp hồi. Không áp ★ ROAS (luật RL riêng).
H2_DICH = 1
assert {G10_DICH, H3_DICH, H2_DICH} <= set(BANG_LUAT["thang"]) | {BANG_LUAT["g10_dich"]}, "đích của luật hạ phải là mức máy làm nhận ở đường giảm (thang + g10_dich) — lệch thì mọi lệnh hạ bị chặn như G10 16/11/2026"
h2 = []
try:
    _tang = {}
    for _l in q("select camp_id, max(luc at time zone 'UTC')::date from etp.nhat_ky where viec = 'tang' and ok and luc > now() - interval '6 days' and camp_id is not null group by 1").splitlines():
        _a = _l.split("|")
        if len(_a) == 2 and _a[0].isdigit(): _tang[int(_a[0])] = dt.date.fromisoformat(_a[1])
    _dd1, _dd2 = dt.date.fromisoformat(d(1)), dt.date.fromisoformat(d(2))
    for cid in sorted(_bat):
        c_ = int(cid)
        if c_ in _SE_TAT or c_ in _rl or c_ in _g10_cam or c_ in _ROAS or c_ not in _tang: continue
        if _tang[c_] >= _dd2: continue   # lần tăng phải TRƯỚC 2 ngày đã khép đang xét
        ns = float((thang.get(cid) or {}).get("budget") or 0)
        if ns <= H2_DICH: continue
        _m = {x[0]: x for x in (_ng.get(c_) or [None, []])[1]}
        lo2 = [_m.get(k) for k in (_dd2, _dd1)]
        if not all(x and x[1] >= 0.5 and x[2] < x[1] for x in lo2): continue
        cs_, ts_ = sum(x[1] for x in lo2), sum(x[2] for x in lo2)
        h2.append((cid, f"#{((thang.get(cid) or {}).get('ten') or '')[:70]} · tăng bậc ngày {_tang[c_]:%d/%m}, 2 ngày đã khép sau đó lỗ: chi ${cs_:.2f} · lãi ${ts_ - cs_:+.2f} · ROI {(ts_ - cs_) / cs_ * 100:+.0f}% · ${ns:g} → ${H2_DICH} (luật H2)"))
except Exception as e:
    loi_may.append((0, f"luật H2 lỗi: {str(e)[:80]}"))
h3 = []   # H3 — luật Dol phần 2: chi > $10, ROI 3 / 7 ngày đã khép 0–20% → hạ về $3 (khoá tăng ở khối LUẬT DOL); qua cổng giữ lãi bên dưới
try:
    for cid in sorted(_bat):
        c_ = int(cid)
        if c_ in _SE_TAT or c_ in _g10_cam or c_ in _ROAS or c_ in {int(x[0]) for x in h2}: continue
        _k, _w = _dol_ket(c_)
        ns = float((thang.get(cid) or thang.get(c_) or {}).get("budget") or 0)
        if _k == "h3" and ns > H3_DICH: h3.append((cid, f"#{((thang.get(cid) or thang.get(c_) or {}).get('ten') or '')[:70]} · {_w[0]} ngày đã khép: chi ${_w[1]:.2f} · lãi ${_w[2]:+.2f} · ROI {_w[3]:+.0f}% (0–{H3_ROI}%) · ${ns:g} → ${H3_DICH} (luật H3)"))
except Exception as e:
    loi_may.append((0, f"luật H3 lỗi: {str(e)[:80]}"))
# LN — LÙI NHANH (thang phiên, anh duyệt 22/11/2026): sau lần tăng, chi từ đó ≥ 30% ngân sách mới mà ROI < 0 → lùi một bậc NGAY, mọi giờ, rồi khoá tăng 6 giờ
# (khoá sau giảm). Điều kiện + số = nhip_tang.lui_nhanh (một chỗ). Không đi qua cổng giữ lãi (_giu_lai): lùi vì số SAU lần tăng đang lỗ, không xét lãi hôm qua.
lui = []
try:
    _da_ha = {int(x[0] or 0) for x in h2 + h3}
    for cid in sorted(_bat):
        c_ = int(cid)
        if c_ in _SE_TAT or c_ in _g10_cam or c_ in _ROAS or c_ in _da_ha: continue
        ns = float((thang.get(cid) or thang.get(c_) or {}).get("budget") or 0)
        if ns <= 1: continue
        _l = NT.lui_nhanh(api, c_, ns)
        if _l: lui.append((cid, f"#{((thang.get(cid) or thang.get(c_) or {}).get('ten') or '')[:70]} · {_l[1]} · ${ns:g} → ${_l[0]:g} (lùi nhanh)"))
except Exception as e:
    loi_may.append((0, f"luật LN lỗi: {str(e)[:80]}"))
# KHÔNG GIẢM CAMP ĐANG LÃI — MỘT CỔNG Ở NGUỒN (anh 05/11/2026 duyệt; số toàn đội phan-tich-gio.py mục C: giảm khi ROI 24h trước ≥ 0 → lãi 24h sau −$1,59/camp,
# đối chứng +$0,04; giảm khi đang lỗ +$1,47 ≈ đối chứng): mọi lệnh giảm (GB `ha` · ROI tụt `giam` · G10 hạ `g10` · H2 `h2`) phải có lãi hôm qua + hôm nay < 0.
# Worker / Telegram / thẻ etp đọc cùng danh sách; máy đề xuất đội (de-xuat-ngoai.py) chạy cùng mã nên cùng cổng.
def _lai_gan(c):
    y = hqua.get(c) or hqua.get(str(c)) or {}; h_ = hom.get(c) or hom.get(str(c)) or {}
    return float(y.get("thu") or 0) + float(h_.get("thu") or 0) - float(y.get("chi") or 0) - float(h_.get("chi") or 0)
_giu_lai = lambda ds: [x for x in ds if _lai_gan(int(x[0] or 0)) < 0]
ha, giam, g10, h2 = map(_giu_lai, (ha, giam, g10, h2))
h3 = _giu_lai(h3)
# MỘT CỔNG cho mọi luật tăng (tăng bậc · tăng trong ngày · lãi đầu phiên), mọi khung = nhip_tang.du_so: khung sáng sang_nap (12/11), ngoài sáng = luật tăng
# trong ngày tang_ngay 12/11 (chi ≥ 50% NS → ROI hôm nay ≥ 50%; chi 30–50% → ROI ≥ 100%). Anh 19/11/2026 18:15 bỏ cổng chung nap_chi 40% + sang_roi 100% (05/11)
# — ca #105577 chi 74% ROI +70% đủ ✓ trên thẻ mà máy không tăng vì cổng 100% đè luật tang_ngay.
# TIÊU DỒN (anh 05/11/2026): chi tới 13h VN hôm nay + ngân sách lúc 13h (trước lần máy tăng đầu tiên trong ngày) của mọi camp — nhip_tang.tieu_don quyết, một chỗ
_CHI13 = {int(l.split("|")[0]): float(l.split("|")[1]) for l in q(f"select camp_id, sum(chi) from etp.so_gio_camp where ngay = '{d(0)}' and gio < {NT.DON_GIO} group by 1").splitlines() if "|" in l}
_NS13 = {int(l.split("|")[0]): float(l.split("|")[1]) for l in q(f"select camp_id, min(nullif(regexp_replace(truoc, '[^0-9.]', '', 'g'), '')::numeric) from etp.nhat_ky where ok and viec = 'tang' and (luc at time zone 'utc')::date = '{d(0)}' group by 1").splitlines() if "|" in l and l.split("|")[1]}
def _ns_tang(c):
    h_ = hom.get(c) or hom.get(str(c)) or {}; a_ = thang.get(c) or thang.get(str(c)) or {}
    return h_, a_.get("budget") or h_.get("budget")
def _du_tang(c):
    h_, ns_ = _ns_tang(c)
    return NT.du_so(h_.get("chi"), h_.get("thu"), ns_, chi_13h=_CHI13.get(c), ns_13h=_NS13.get(c, ns_))   # MỘT công thức cổng tăng (nhip_tang.du_so) cho máy luật + nhịp tăng + máy làm
def _don_dk(c, ns):
    """hàng 'tiêu dồn' cho thẻ xét luật Tăng bậc"""
    c13, n13 = _CHI13.get(int(c)), _NS13.get(int(c), ns)
    pct = c13 / n13 * 100 if c13 is not None and n13 else None
    return [f"Chi tới {7 + NT.DON_GIO}h VN / ngân sách lúc đó (tiêu dồn → hoãn tăng tối nay)", "—" if pct is None else f"{pct:.0f}% (${c13:.2f} / ${n13:g})", f"< {NT.DON_13H:.0%}" + (" · bỏ trong phiên 21–15h" if NT.trong_phien() else ""), NT.trong_phien() or not NT.tieu_don(c13, n13)]   # thang phiên 22/11/2026: trong phiên không xét tiêu dồn
dat, dau_phien = ([x for x in ds if _du_tang(int(x[0] or 0))] for ds in (dat, dau_phien))
# camp đã hạ, đang trong 2 ngày theo dõi — có danh sách riêng để trang etp / bộ lọc thấy (anh 01/11/2026 "Thiếu luật G10 vừa áp dụng?": trước đó camp đang theo dõi rơi khỏi mọi danh sách)
g10_theo = [(cid, f"#{(thang.get(cid) or {}).get('ten', '')[:70]} · đã hạ về ${G10_DICH} ngày {ngay:%d/%m} — theo dõi {G10_THEO} ngày đã khép, ROI vẫn < {G10_ROI}% thì tắt; đang khoá tăng") for cid, ngay in sorted(_g10_theo.items())]
dat, dau_phien, tang30, thang_nb, nb, moc30, tang_roas, ha_rk = ([x for x in v if int(x[0] or 0) not in _g10_cam] for v in (dat, dau_phien, tang30, thang_nb, nb, moc30, tang_roas, ha_rk))
_hk_cam = {int(x[0]) for x in ha_rk}; tang30 = [x for x in tang30 if int(x[0] or 0) not in _hk_cam]   # HK thắng T30 ★: camp vừa âm nặng hôm qua không lên $30
if CONG.LUAT_CU_DUNG: thang_nb, nb, moc30 = [], [], []   # LUẬT CŨ DỪNG (anh 22/11/2026): NB 25/10 · THANG · ★ lên ROAS tự động 29/10 là luật trước 20/11 — worker không nhân bản / lên ROAS nữa
# GIỮ CAMP CUỐI CỦA PHIM — CHỈ CAMP LÃI (anh 05/11/2026 sau đó: "cam lỗ vẫn phải cắt nhưng thay bằng = camp test duy nhất !!! Thử các hướng creative khác nhau") (anh 05/11/2026: "nếu phim ko có camp thay thế thì sẽ bị mất dấu vết. Ít nhất vẫn phải có 1 camp lãi duy trì, trừ trường hợp bị bão hoà
# + lỗ quá theo luật"): mọi camp đang bật của phim đều nằm trong danh sách tắt mà phim chưa có camp nối (camp đã tạo, hẹn lịch chưa tới giờ chạy) → gỡ camp tốt nhất
# (ROI cả đời cao nhất) khỏi mọi danh sách tắt, vào danh sách giu_cuoi. Ngoại lệ = luật cất phim đã có: phim đã cất (thu_vong 'cat' — cat_phim) hoặc bão hoà
# (etp.phim_bao_hoa.bao_hoa) mà ROI phim cả hệ ngày đã khép gần nhất < 0. Có camp nối thì máy tắt như thường; thay-the.py vẫn thấy camp sắp tắt và tiếp tục lên camp thay.
giu_cuoi = []
try:
    _DS_TAT = (tat2, tat1, tat_t8, tat_tv, tat_cx, t1_cho, tat_d24, tat_l3, tat_l4, tat_l0, tat_pl, tat_l, thang_tat, tat_roas, tat_r0, tat_rg, tat_rs, tat_r15, tat_c85, tat_ch, tat_g10)   # dừng đêm không tính (tạm dừng, bật lại theo lịch) · t1_cho: sáng đã biết camp nào được giữ
    _chet = {int(x[0] or 0) for v in _DS_TAT for x in v}
    _ch_het = {int(x[0] or 0) for x in tat_ch}
    if _chet and _bat:
        _pc = {}
        for _l in q(f"select camp_id, content_id from etp.camp where camp_id in ({','.join(str(int(c)) for c in _bat)}) and content_id > 0").splitlines():
            _a, _b = _l.split("|"); _pc.setdefault(int(_b), []).append(int(_a))
        _noi = {int(x) for x in q("select distinct content_id from etp.camp where trang_thai <> 'ACTIVE' and lich > now() and tao > now() - interval '3 days' and content_id > 0").split()}
        _bo_giu = {int(x) for x in q("select content_id from etp.phim where thu_vong = 'cat'").split()}
        for _l in q("select content_id, roi->-1->>'roi' from etp.phim_bao_hoa where bao_hoa is not null").splitlines():
            _a, _b = _l.split("|")
            if _b and float(_b) < 0: _bo_giu.add(int(_a))
        _roi_doi = {}
        for _l in q(f"select camp_id, sum(chi), sum(thu) from {K_SO} where camp_id in ({','.join(str(c) for c in _chet)}) group by 1").splitlines():
            _a, _c, _t = _l.split("|"); _roi_doi[int(_a)] = (float(_t) - float(_c)) / float(_c) * 100 if float(_c) > 0 else -100.0
        for _ph, _cs in _pc.items():
            if _ph in _noi or _ph in _bo_giu or not all(c in _chet for c in _cs): continue
            _g = max(_cs, key=lambda c: (_roi_doi.get(c, -100.0), c))
            if _g in _ch_het: continue   # luật CH (chợ nguy hiểm, anh 05/12/2026 "không còn camp nào live"): không giữ camp cuối của phim
            if _roi_doi.get(_g, -100.0) < 0: continue   # anh 05/11/2026 "cam lỗ vẫn phải cắt nhưng thay bằng 1 camp test duy nhất": chỉ giữ camp LÃI; lỗ thì tắt, thay-the.py lên camp test
            _luat = [v[[int(x[0] or 0) for x in v].index(_g)][1].split("→")[-1].strip()[:60] for v in _DS_TAT if any(int(x[0] or 0) == _g for x in v)]
            for v in _DS_TAT: v[:] = [x for x in v if int(x[0] or 0) != _g]
            giu_cuoi.append((_g, f"#{(thang.get(_g) or thang.get(str(_g)) or {}).get('ten', '')[:70]} · camp cuối của phim {_ph} (ROI cả đời {_roi_doi.get(_g, -100):+.0f}%) · chạm {' | '.join(_luat)} → GIỮ, chưa có camp thay; tắt khi phim có camp nối hoặc phim bị cất (bão hoà + lỗ / cat_phim)"))
except Exception as e:
    loi_may.append((0, f"giữ camp cuối lỗi: {str(e)[:80]}"))
# XÉT LUẬT TỪNG CAMP (anh 28/10/2026: "Cần xem mức độ liên quan của từng camp với các luật khi hover vào … để biết tính có đúng không + hiểu rõ hơn
# về từng luật"): với mỗi camp đang chạy, từng luật → điều kiện [tên, giá trị thật, ngưỡng, đạt?] trên CHÍNH các bảng số + ngưỡng máy vừa dùng ở trên;
# kết: 'dat' (đủ mọi điều kiện) · 'gan' (thiếu đúng một) · 'xa'; 'vao' = máy có xếp camp vào danh sách làm ở nhịp này không (khác 'dat' thì do cổng phụ:
# nhịp tăng 3 giờ, đổi < 6 giờ, khung giờ, bộ…). Ghi etp.xet_luat (migration 0350) ở lượt --json; trang etp hiện khi rê vào camp.
_LOI_THE = []   # lỗi dựng thẻ từng camp — gom báo một dòng loi_may
def _ly_tang(c):
    """vì sao camp KHÔNG trong danh sách tăng nhịp này — hỏi lại đúng các hàm lọc danh sách tăng (không chép điều kiện); None = không rõ"""
    c = int(c)
    if c in _KHONG_TANG: return _KHONG_TANG[c]   # bước đầu (nắp ROI 3 ngày / hôm nay lỗ / trần) + nhịp tăng (_loc)
    if c in _SE_TAT: return "camp nằm trong danh sách tắt nhịp này"
    if c in _g10_cam: return "G10 đang khoá tăng"
    if not _du_tang(c):   # câu số THẬT + ngưỡng của chính camp (anh 19/11/2026 #105577: câu cổng chung cắt [:90] mất phần ngưỡng ROI)
        h_, ns_ = _ns_tang(c)
        if not NT.trong_nhanh() and NT.tieu_don(_CHI13.get(c), _NS13.get(c, ns_)): return f"tiêu dồn: chi tới {7 + NT.DON_GIO}h VN ≥ {NT.DON_13H:.0%} ngân sách lúc đó → hoãn tăng (nhip_tang.tieu_don)"
        return f"cổng tiêu chưa qua: {NT.chu_so(h_.get('chi'), h_.get('thu'), ns_)} (nhip_tang.du_so)"
    if not _sau_giam_ok(c): return f"sau lần giảm: ROI từ ngày giảm chưa ≥ {ROI_TANG}%"
    if _ts_ly(c): return f"Siết TS: {_ts_ly(c)}"
    return None
# PHANH CHỢ (anh 16/11/2026, sổ luật phanh_cho — apps/etp/gia_adsense.py chốt, cong.kiem chặn): đang phanh thì camp thường KHÔNG vào danh sách tăng (worker không gửi lệnh
# để cổng từ chối mỗi nhịp), thẻ xét luật ghi lý do. Camp ★ ROAS cũng bị phanh (anh 18/11/2026, cong.chan_cua chỉ miễn khi có vé) — trước đây
# danh sách vẫn giữ ★ ROAS nên trang hứa tăng mà cổng chặn (xung đột 4, ra-xung-dot-luat-1911).
try: _PHANH_TT = json.loads(q("select coalesce((select gia_tri::text from etp.cau_hinh where khoa = 'phanh_cho'), '{}')") or "{}")
except Exception as e: _PHANH_TT = {}; loi_may.append((0, f"không đọc được trạng thái phanh chợ: {str(e)[:80]}"))
_LY_PHANH = CONG.phanh_cho(_PHANH_TT, "tang") if CONG.PC_CHAN else None   # chỉ cảnh báo (anh 22/11/2026): trang vẫn hiện biển, máy vẫn tăng
if _LY_PHANH:
    def _bo_phanh(ds):
        for x in ds: _KHONG_TANG[int(x[0] or 0)] = _LY_PHANH
        return []
    dat, dau_phien, tang30, hoi_g10 = _bo_phanh(dat), _bo_phanh(dau_phien), _bo_phanh(tang30), _bo_phanh(hoi_g10)
    tang_roas = _bo_phanh(tang_roas)   # RN ★ ROAS nuôi dần cũng phanh như T30 ★ (anh 18/11/2026)
if tat_ch:   # CH: camp sắp bị tắt hết thì máy không tăng / nuôi nó nữa (một camp một quyết định)
    _ch_ids = {int(x[0] or 0) for x in tat_ch}
    def _bo_ch(ds):
        for x in ds:
            if int(x[0] or 0) in _ch_ids: _KHONG_TANG[int(x[0] or 0)] = f"chợ nguy hiểm (luật CH: giá 6 giờ {CH_TI * 100:.0f}% < {CH_GIA * 100:.0f}%) — máy đang tắt hết camp"
        return [x for x in ds if int(x[0] or 0) not in _ch_ids]
    dat, dau_phien, tang30, hoi_g10, tang_roas = _bo_ch(dat), _bo_ch(dau_phien), _bo_ch(tang30), _bo_ch(hoi_g10), _bo_ch(tang_roas)
def _xet_luat():
    vao = {k: {int(x[0] or 0) for x in v} for k, v in (("tat_l3", tat_l3), ("tat_l4", tat_l4), ("tat_pl", tat_pl), ("tat_d24", tat_d24), ("tat2", tat2), ("tat1", tat1), ("tat_t8", tat_t8), ("tat_tv", tat_tv), ("tat_cx", tat_cx), ("tat", tat_l), ("tang", dat), ("dau_phien", dau_phien), ("ha", ha), ("giam", giam), ("nb", nb),
           ("thang_nb", thang_nb), ("thang_tat", thang_tat), ("tang30", tang30), ("tang_roas", tang_roas), ("tat_l0", tat_l0), ("h3", h3), ("lui", lui), ("ha_rk", ha_rk), ("dung_dem", dung_dem), ("tat_roas", tat_roas), ("tat_r0", tat_r0), ("tat_rg", tat_rg), ("tat_rs", tat_rs), ("tat_r15", tat_r15), ("tat_c85", tat_c85), ("tat_ch", tat_ch), ("g10", g10), ("tat_g10", tat_g10), ("hoi_g10", hoi_g10), ("moc30", moc30))}
    # THẺ LÊN ROAS (anh 11/11/2026 "nhìn vào đây đéo biết bao giờ mày sẽ lên camp ROAS. Các chỉ số thì viết hết ra ngoài"): điều kiện + cổng chặn thật của lần lên
    # (worker ethopex.mjs ★ LÊN ROAS → nhan-ban.py --roas → cong.kiem) vào bảng, lần thử gần nhất bị chặn ghi ở dòng cam, trần camp mới / ngày chặn → mốc 00:00 VN
    try: _roas_thu = {int(x["c"]): x for x in json.loads(q("""select coalesce(json_agg(t), '[]') from (select distinct on (camp_id) camp_id c, to_char(luc at time zone 'Asia/Ho_Chi_Minh', 'HH24:MI') g, ok, loi
        from etp.nhat_ky where viec = 'roas' and camp_id is not null and (luc at time zone 'Asia/Ho_Chi_Minh')::date = (now() at time zone 'Asia/Ho_Chi_Minh')::date order by camp_id, luc desc) t""") or "[]")}
    except Exception: _roas_thu = {}
    def L_roas(cid, a, rg):
        lai = a.get("thu", 0) - a.get("chi", 0); chi_, roi_ = float(ROAS_LEN["chi"]), float(ROAS_LEN["roi"])
        # 2 dòng TIỀN ĐỀ (tien=2): gốc đã có ★ / bài đã bị từ chối → 'không áp', không gọi là "gần" (rà 12/11/2026: 13 camp đã có ★ hiện "gần lên ROAS")
        dk = [["Gốc chưa có camp ★ ROAS", "đã có" if int(cid) in _goc_roas else "chưa có", "chưa có", int(cid) not in _goc_roas],
              ["Bài đăng chưa bị Meta từ chối khi lên ROAS", "đã bị từ chối" if int(cid) in _bai_tc else "chưa", "chưa", int(cid) not in _bai_tc]]
        dk += ([["Lãi 30 ngày", f"${lai:.2f}", f"≥ ${ROAS_LAI}", True]] if lai >= ROAS_LAI else
               [["Chi 30 ngày", f"${a.get('chi', 0):.2f}", f"≥ ${chi_:g} (nhánh kia: lãi ≥ ${ROAS_LAI}, đang ${lai:.0f})", a.get("chi", 0) >= chi_], ["ROI 3 ngày đã khép", f(rg, "%"), f"≥ {roi_:g}%", rg is not None and rg >= roi_]])
        # trần camp mới / ngày KHÔNG áp camp ★ ROAS (cong.kiem roas=True miễn, anh 12/11/2026) — bỏ điều kiện khỏi thẻ Lên ROAS
        t = _roas_thu.get(int(cid)); ghi = f"{t['g']} máy thử lên ROAS bị chặn: {str(t['loi'])[:160]}" if t and t.get("loi") else f"{t['g']} đã lên ROAS" if t and t.get("ok") else None
        o = L("roas", f"★ Lên ROAS ({len(ROAS_LEN['muc'])} mức · ${ROAS_LEN['ns']:g})", f"Lãi 30 ngày ≥ ${ROAS_LAI} (anh 29/10/2026) HOẶC chi 30 ngày ≥ ${chi_:g} & ROI 3 ngày đã khép ≥ {roi_:g}% (Dol 09/11/2026) → cuối nhịp kế máy tạo {len(ROAS_LEN['muc'])} camp ★ ROAS ${ROAS_LEN['ns']:g} (mức {' · '.join(f'{x:g}' for x in ROAS_LEN['muc'])}) từ camp này (giờ chạy theo lịch lên); gốc đã có camp ★ thì không lên lại.",
              dk, "moc30" if int(cid) in vao["moc30"] else None, ghi=ghi, tien=2)
        return o
    giam_tu = q("select gia_tri::text from etp.cau_hinh where khoa = 'giam_tu_dong'") != "false"
    f = lambda v, dv="": "—" if v is None else (f"{v:+.0f}%" if dv == "%" else f"${v:.2f}" if dv == "$" else f"{v:g}{dv}")
    def fh(x, r, hs=1.0):
        # ô ROI một ngày (hôm nay / hôm qua) LUÔN ghi số thật: ROI + lãi + chi + thu. Chi dưới $0.3 luật không tính (r = None) nhưng vẫn hiện số,
        # kèm chữ "chưa tính" — anh 23/11/2026 #1776: #108663 hôm nay chi $0.18 thu $0.31 (+72%) mà ô ghi "—", "đang có lãi thì phải ghi số cụ thể"
        c = float((x or {}).get("chi") or 0); t = float((x or {}).get("thu") or 0) / float(hs or 1)
        if not c: return "chưa chi"
        so = f"lãi {'+' if t >= c else '−'}${abs(t - c):.2f} (chi ${c:.2f} · thu ${t:.2f})"
        return f"{r:+.0f}% · {so}" if r is not None else f"{(t - c) / c * 100:+.0f}% · {so} · chi < $0.3 nên luật chưa tính"
    def L(ma, ten, mo_ta, dk, vao_ds=None, ghi=None, ap=True, tien=0, lo=None, voi_toi=True):
        # tien = số điều kiện TIỀN ĐỀ đứng đầu dk (camp có thuộc diện luật không: đáy $1 không giảm được, đã qua 2 ngày đầu…) — hỏng một cái là 'khong_ap', không gọi là 'gần'
        if not (isinstance(dk, list) and all(isinstance(x, list) and len(x) == 4 for x in dk)): raise ValueError(f"thẻ {ma}: dk sai khuôn (cần danh sách [tên, số, ngưỡng, đạt])")   # lỗi nói đúng thẻ nào (09/11/2026 TV)
        ap = ap and all(x[3] for x in dk[:tien]); thieu = sum(1 for x in dk if not x[3])
        # lo = camp có đang LỖ trong khung của luật tắt không (anh 29/10/2026 sau L4: camp lãi +177% hiện thẻ "L4 gần chạm" vì đủ ngày + đủ chi, chỉ thiếu điều kiện ROI
        # — rồi máy thay camp coi là sắp tắt). Luật tắt: camp đang lãi thì KHÔNG bao giờ là 'gần', chỉ 'xa'
        # 'gần' = thiếu đúng một điều kiện VÀ còn ít nhất một điều kiện thật (ngoài tiền đề) đã đạt — thẻ chỉ một điều kiện mà hỏng nó là 'xa' (anh 27/11/2026:
        # R15 gộp "chi ≥ $1 và thu < chi" một dòng, camp lãi chi $2.91 thu $4.03 vẫn hiện Gần)
        if len(dk) <= tien + 1: lo = False
        # voi_toi = False: điều kiện còn thiếu KHÔNG BAO GIỜ đạt được với ngân sách hiện tại (anh 30/11/2026 #1988: #111384 ★ ROAS $3 hiện "RL Gần" chỉ thiếu
        # "chi 2 ngày > $20" — 2 ngày tối đa $6, RL không bao giờ chạm) → 'xa', không gọi là 'gần'
        if not voi_toi: lo = False
        # LUẬT TĂNG, chiều ngược của 'lo' (anh 30/11/2026: #110910 ROI −20% / #114186 ROI −94% hiện "↑ ★ RN gần" chỉ vì thiếu đúng điều kiện ROI > 50%):
        # camp đang LỖ trong khung của luật tăng (dòng ROI còn hỏng mà số ≤ 0%) KHÔNG BAO GIỜ là 'gần' tăng, chỉ 'xa' — áp mọi thẻ hướng 'tang' trong sổ luật chung
        if ((BANG_LUAT["the"].get(ma) or [None] * 3) + [None] * 3)[2] == "tang" and any(not x[3] and str(x[0]).startswith("ROI") and (m_ := re.match(r"\s*([+\-−]?\d+(?:\.\d+)?)\s*%", str(x[1]))) and float(m_.group(1).replace("−", "-")) <= 0 for x in dk): lo = False
        ket = "khong_ap" if not ap else "dat" if thieu == 0 else "gan" if thieu == 1 and lo is not False else "xa"
        return {"ma": ma, "ten": ten, "mo_ta": mo_ta, "dk": dk, "ket": ket, "vao": vao_ds, "ghi": ghi}
    def L_g10(cid, ns):
        _x = [x for x in (_ng.get(int(cid)) or [None, []])[1] if x[0] in _d3s]; c3, t3 = sum(x[1] for x in _x), sum(x[2] for x in _x); r3 = (t3 - c3) / c3 * 100 if c3 >= 0.3 else None
        theo_ = _g10_theo.get(int(cid))
        return L("g10", f"G10 · ROI 3 ngày < {G10_ROI}% → ${G10_DICH}, rồi tắt", f"G10 chỉ còn cho ★ ROAS — camp thường đã có L0 xét trước cùng điều kiện nên tắt luôn, không qua bước hạ (7 ngày tới 19/11/2026: L0 tắt 34, G10 hạ 0). Hướng dẫn team 31/10/2026: ngân sách > ${G10_NS}, chạy đủ 3 ngày (3 ngày đã khép đều có chi), chi 3 ngày ≥ 1 ngày ngân sách mà ROI < {G10_ROI}% → máy hạ thẳng về ${G10_DICH}; {G10_THEO} ngày đã khép sau đó ROI vẫn < {G10_ROI}% → báo trước một nhịp rồi máy tắt. Đang theo dõi thì khoá tăng.",
            [["Ngân sách", f"${ns:g}", f"> ${G10_NS}", ns > G10_NS], ["Ngày có chi (3 ngày đã khép)", f"{len(_x)}/3", "đủ 3 ngày", len(_x) >= 3], ["Chi 3 ngày đã khép", f(c3, "$"), f"≥ 1 ngày ngân sách", bool(ns) and c3 >= ns], ["ROI 3 ngày đã khép", f(r3, "%"), f"< {G10_ROI}%", r3 is not None and r3 < G10_ROI]],
            "g10" if int(cid) in vao["g10"] else "tat_g10" if int(cid) in vao["tat_g10"] else None,
            (f"AB08 nhánh thử: chạm luật nhưng GIỮ ở ${G10_DICH}, không tắt (L4 vẫn tắt)" if int(cid) in _ab_giu_cam else None) or (f"đã hạ về ${G10_DICH} ngày {theo_:%d/%m} — đang theo dõi {G10_THEO} ngày đã khép, khoá tăng" if theo_ else None), tien=2, lo=None if r3 is None else r3 < G10_ROI)
    # thẻ "G10 kém đi" (g10k) đã gỡ 05/11/2026 cùng nhánh kém đi — không giảm camp đang lãi
    ra = {}; _giu = {int(x[0] or 0) for x in giu_cuoi}
    _MA_TAT_THE = {k for k, v in BANG_LUAT["the"].items() if len(v) > 2 and v[2] == "tat"} | {"g10"}   # thẻ luật TẮT theo sổ luật chung (+ G10: bước cuối là tắt) — GIỮ camp cuối + HOÃN dùng chung
    _hoan_tat = {int(x[0] or 0): re.sub(r"^#[^·]*·\s*", "", str(x[1]))[:200] for x in (cho_duoi + tha_nay) if int(x[0] or 0)}
    for cid in sorted(_dc):
        try:   # MỖI CAMP MỘT VÒNG BẢO VỆ (10/11/2026: một thẻ TV sai khuôn làm chết cả bộ thẻ 229 camp ~20 giờ) — camp lỗi chỉ thiếu thẻ của nó, lỗi báo đích danh
            a = thang.get(cid) or thang.get(str(cid)) or {"chi": 0.0, "thu": 0.0, "budget": 0.0}
            ns = float(a.get("budget") or 0); r = roi(a) if a.get("chi") else None
            h = hom.get(cid) or {"chi": 0.0, "thu": 0.0}; rh = roi(h) if h.get("chi", 0) >= 0.3 else None
            y = hqua.get(cid); ry = roi(y) if y and y["chi"] >= 0.3 else None
            g3 = gan.get(cid); rg = roi(g3) if g3 and g3["chi"] else None; t4 = truoc.get(cid); rt = roi(t4) if t4 and t4["chi"] else None
            tr = tron.get(cid) or tron.get(str(cid)); rtr = roi(tr) if tr and tr["chi"] else None
            tuoi = (dt.datetime.now(dt.timezone.utc) - _tao[cid]).days if cid in _tao else None
            b2 = int(cid) in bo2; ls = []
            def _the_l4(cid):   # thẻ L4 dùng chung camp thường + ★ ROAS (anh 03/11/2026: L4 áp cả ROAS — "chưa thấy L4 lên à ?": nhánh ROAS trước chỉ dựng RL / R0 / T30 / G10)
                _gl = _ng.get(int(cid), [None, []])[1] if "_ng" in globals() else []
                _x7 = [x for x in _gl if x[0] in _d7] if "_d7" in globals() else []; _c7, _t7_ = sum(x[1] for x in _x7), sum(x[2] for x in _x7); _r7 = (_t7_ - _c7) / _c7 * 100 if _c7 >= 0.3 else None
                _g4 = _l4_gan(_gl, _d7) if "_d7" in globals() else []; _n4 = sum(1 for x in _g4 if _l4_lo(x))
                return L("l4", "L4 · lỗ đều ≥ 4 ngày", f"7 ngày đã khép: ≥ {L4_NGAY} ngày có chi, chi ≥ ${L4_CHI:g}, và CẢ {L4_NGAY} ngày có chi gần nhất đều ROI < {L4_ROI}% (một ngày lãi là không chạm) → máy tắt hẳn (anh 29/10/2026, thay L7; áp cả ★ ROAS từ 03/11/2026; đổi từ ROI cộng 7 ngày sang từng ngày 30/11/2026 #1998).",
                    # mỗi ngày trong 4 ngày gần nhất là MỘT dòng điều kiện → thẻ 'gần' = thiếu đúng một (3/4 ngày lỗ, hoặc đủ 4 ngày lỗ mà chỉ thiếu ngày / chi)
                    [["Ngày có chi (7 ngày đã khép)", f"{len(_x7)} ngày", f"≥ {L4_NGAY}", len(_x7) >= L4_NGAY], ["Chi 7 ngày", f(_c7, "$"), f"≥ ${L4_CHI:g}", _c7 >= L4_CHI]]
                    + [[f"ROI ngày {x[0]:%d/%m}", f((x[2] - x[1]) / x[1] * 100, "%"), f"< {L4_ROI}%", _l4_lo(x)] for x in reversed(_g4)],
                    "tat_l4" if int(cid) in vao["tat_l4"] else None, lo=_n4 > 0)
            if int(cid) in _ROAS:
                # RL — điều kiện hiện đủ trên thẻ xét luật (trước đây dk rỗng → thẻ ghi "Đạt" mà không nói đạt cái gì)
                _g = lambda t: (globals().get(t) or {}).get(cid) or (globals().get(t) or {}).get(str(cid))
                a1_, a2_, ag_ = _g("_r1"), _g("_r2"), _g("_rg")
                r1_, r2_, rg_ = (roi(x) if x and x["chi"] > 0 else None for x in (a1_, a2_, ag_))
                _rl_c = rl_chi(ns)   # cùng ngưỡng với lúc xét tắt (rl_chi) — không còn ca 'không với tới'
                ls.append(L("rl", "RL · ROAS lỗ 2 ngày", f"Camp ★ ROAS (miễn luật camp thường, trừ L4 — 03/11/2026): 2 ngày đã khép ĐỀU có chi và ĐỀU lỗ, cộng 2 ngày chi > min(${ROAS_CHI}, một ngày ngân sách) mà ROI < {ROAS_ROI}% (bỏ ngày thị trường xấu, 15/11/2026; ngưỡng theo ngân sách 01/12/2026) → báo trước một nhịp rồi máy tự tắt.",
                    [[f"ROI ngày {_rl2[8:10]}/{_rl2[5:7]}", f(r2_, "%"), "< 0%", r2_ is not None and r2_ < 0], [f"ROI ngày {_rl1[8:10]}/{_rl1[5:7]}", f(r1_, "%"), "< 0%", r1_ is not None and r1_ < 0],
                     ["Chi 2 ngày", f((ag_ or {}).get("chi"), "$"), f"> ${_rl_c:g}" + ("" if _rl_c >= ROAS_CHI else f" (= 1 ngày NS ${float(ns or 0):g})"), bool(ag_) and ag_["chi"] > _rl_c], ["ROI 2 ngày", f(rg_, "%"), f"< {ROAS_ROI}%", rg_ is not None and rg_ < ROAS_ROI]],
                    "tat_roas" if int(cid) in vao["tat_roas"] else None, (f"AB08 nhánh thử: chạm luật nhưng GIỮ ở ${G10_DICH}, không tắt (L4 vẫn tắt)" if int(cid) in _ab_giu_cam else None), lo=None if rg_ is None else rg_ < 0,
                    ))
                _a0 = _g("_g0"); _t0 = _tao.get(cid); _tu0 = (dt.datetime.now(dt.timezone.utc) - _t0).days if _t0 else None
                ls.append(L("r0", "R0 · ROAS không tiêu", f"Camp ★ ROAS đã lên > {R0_NGAY + 1} ngày, {R0_NGAY} ngày đã khép gần nhất cộng chi < max(${R0_CHI:g}, {R0_PHAN:.0%} ngân sách {R0_NGAY} ngày) (thầu ROAS không thắng) → báo trước một nhịp rồi máy tắt, trả ngân sách cho việc khác (anh 02/11/2026).",
                    [["Tuổi camp", "—" if _tu0 is None else f"{_tu0} ngày", f"> {R0_NGAY} ngày", _tu0 is not None and _tu0 >= R0_NGAY + 1], [f"Chi {R0_NGAY} ngày đã khép", f((_a0 or {}).get("chi", 0.0), "$"), f"< ${r0_chi(ns):g}", (_a0 or {}).get("chi", 0.0) < r0_chi(ns)]],
                    "tat_r0" if int(cid) in vao["tat_r0"] else None, tien=1))
                _sg = (globals().get("_rg_so") or {}).get(int(cid)) or []; _ns_g = float(ns or 0); _kg = rg_xet(_sg, _ns_g, _rg_tr(int(cid))) if _sg else None; _n_g = _kg[0] if _kg else RG_NGAY[0]
                _cg, _tg = sum(x[1] for x in _sg[:_n_g]), sum(x[2] for x in _sg[:_n_g]); _dg = len(_sg) >= RG_NGAY[0] and _cg < RG_DUNG   # _dg: gần như không tiêu → xét lãi cả chặng
                if _dg: _trg = _rg_tr(int(cid)); _cg, _tg = float(_trg.get("chi") or 0), float(_trg.get("thu") or 0)
                ls.append(L("rg", "RG · ROAS nhỏ giọt lỗ", f"Camp ★ ROAS lên ≥ {RG_TUOI} ngày: {RG_NGAY[0]} (hoặc {RG_NGAY[-1]}) ngày đã khép gần nhất không xấu MỖI ngày chi < {RG_PHAN:.0%} ngân sách, cộng có chi mà thu < chi; hoặc {RG_NGAY[0]} ngày gần như không tiêu (< ${RG_DUNG:g}) mà cả chặng đang lỗ → báo trước một nhịp rồi máy tắt (anh 10/12/2026; đo 01/11–08/12: 3 ngày sau ROI −12%, chỉ 16% lượt về lãi).",
                    [["Tuổi camp", "—" if _tu0 is None else f"{_tu0} ngày", f"≥ {RG_TUOI} ngày", _tu0 is not None and _tu0 >= RG_TUOI],   # cùng cổng tuổi với vòng tắt — thẻ không được "Đạt" khi máy không tắt
                     ["Ngày trọn đã chạy", f"{len(_sg)} ngày", f"≥ {RG_NGAY[0]} ngày", len(_sg) >= RG_NGAY[0]]]   # rg_xet đòi đủ RG_NGAY[0] ngày (sau ngày bắt đầu chạy) — camp mới chạy 1 ngày trọn không "Đạt"
                    + [[f"Chi ngày {x[0][8:10]}/{x[0][5:7]}", f(x[1], "$"), f"< ${RG_PHAN * _ns_g:.2f}", x[1] < RG_PHAN * _ns_g] for x in _sg[:_n_g]]
                    + [["Lãi cả chặng (không tiêu)" if _dg else f"Lãi {_n_g} ngày", f(_tg - _cg, "$"), "< $0 (có chi)", _cg > 0 and _tg < _cg]],
                    "tat_rg" if int(cid) in vao["tat_rg"] else None, tien=2, lo=_cg > 0 and _tg < _cg))
                if int(cid) in globals().get("_rs_camp", set()):
                    _as = (globals().get("_rs_so") or {}).get(cid) or (globals().get("_rs_so") or {}).get(str(cid)) or {"chi": 0.0, "thu": 0.0}
                    ls.append(L("rs", "RS · ROAS lên 22h, sáng đầu", f"Camp ★ ROAS hẹn chạy khung 22h VN: tới 07:00 sáng (ngày Ethopex đầu vừa khép) {RS_NGUONG} → máy tắt luôn mọi khung giờ (anh 26/11/2026). Chỉ xét trong ngày ngay sau đêm lên.",
                        [["Đêm đầu chi / thu", f"${_as['chi']:.2f} / ${_as['thu']:.2f}", RS_NGUONG, rs_tat(_as)]],
                        "tat_rs" if int(cid) in vao["tat_rs"] else None))
                if int(cid) in _c85_so and C85_TI is not None:
                    _a85 = _c85_so[int(cid)]; _r85 = (_a85["thu"] - _a85["chi"]) / _a85["chi"] * 100 if _a85["chi"] else None; _giua = C85_THAP < _a85["ns"] <= C85_CAO
                    ls.append(L("c85", "C85 · chợ ≤ 85%, camp âm", f"Bộ luật giai đoạn chợ ≤ 85% (anh 05/12/2026): giá chợ 6 giờ đang {C85_TI * 100:.0f}% mức thường. Ngày đã khép gần nhất chi ≥ ${C85_CHI:g} mà thu < chi → máy tắt luôn mọi khung giờ, cả ★ ROAS; riêng ngân sách ${C85_THAP:g}–${C85_CAO:g} chỉ tắt khi ROI < {C85_NANG:g}%. Hôm nay đã gỡ lại (thu ≥ chi) thì giữ. Tối đa {C85_TOI_DA} camp / nhịp, lỗ nhiều nhất trước.",
                        [["Ngày khép chi", f"${_a85['chi']:.2f}", f"≥ ${C85_CHI:g}", _a85["chi"] >= C85_CHI], ["ROI ngày khép", f(_r85, "%"), f"< {C85_NANG:g}%" if _giua else "< 0%", _r85 is not None and _r85 < (C85_NANG if _giua else 0)],
                         ["Hôm nay", f"${_a85['nay'][0]:.2f} / ${_a85['nay'][1]:.2f}", "chưa gỡ lại (thu < chi)", not (_a85["nay"][0] >= C85_CHI and _a85["nay"][1] >= _a85["nay"][0])]],
                        "tat_c85" if int(cid) in vao["tat_c85"] else None, lo=bool(c85_xet(_a85["ns"], _a85["chi"], _a85["thu"]))))
                if int(cid) in vao["tat_ch"]:
                    ls.append(L("ch", "CH · chợ nguy hiểm, tắt hết", f"Luật CH (anh 05/12/2026: chợ rơi xuống ngưỡng nguy hiểm thì không còn camp nào live): giá chợ 6 giờ đang {CH_TI * 100:.0f}% mức thường, dưới ngưỡng {CH_GIA * 100:.0f}% (sổ luật phanh_cho.cat_het) → máy tắt MỌI camp đang bật, cả ★ ROAS và camp đang lãi, không giữ camp cảm biến. Chỉ chừa camp anh lệnh trực tiếp trong 24 giờ. Camp đã tắt không tự bật lại.",
                        [["Giá chợ 6 giờ", f"{CH_TI * 100:.0f}%", f"< {CH_GIA * 100:.0f}% mức thường", True]], "tat_ch", lo=True))
                if int(cid) in globals().get("_r15_camp", set()):
                    _a15 = (globals().get("_r15_so") or {}).get(cid) or (globals().get("_r15_so") or {}).get(str(cid)) or {"chi": 0.0, "thu": 0.0}
                    ls.append(L("r15", "R15 · ROAS lên 07h, 15h vẫn âm", f"Camp ★ ROAS lên khung 07h VN: từ 15h VN tới hết ngày Ethopex, số hôm nay {R15_NGUONG} → máy tắt luôn (anh 26/11/2026; đo cả đội 20–24/11: âm lúc 15h thì 1/24 camp về lãi, phần sau ROI −25%). Chỉ xét trong ngày lên.",
                        [["Hôm nay chi", f"${_a15['chi']:.2f}", f"≥ ${R15_CHI:g}", _a15["chi"] >= R15_CHI], ["Hôm nay thu", f"${_a15['thu']:.2f}", f"< chi (${_a15['chi']:.2f})", _a15["thu"] < _a15["chi"]]],
                        "tat_r15" if int(cid) in vao["tat_r15"] else None, lo=_a15["thu"] < _a15["chi"]))
                ns = float(a.get("budget") or 0); du30 = [n[cid] for n in (ngay3 if "ngay3" in globals() else []) if cid in n and n[cid]["chi"] > T30_SP / 100 * 20]
                r30 = roi({"chi": sum(x["chi"] for x in du30), "thu": sum(x["thu"] for x in du30)}) if du30 else None
                _rn = _rn_so.get(int(cid)) or {}
                # Thẻ RN nói thẳng (anh 30/11/2026 "trình bày thế kia thì hiểu thế nào cho đúng"): ngưỡng chi ghi rõ phép tính 20% × ngân sách, ngân sách ghi "dưới $20" (camp $8 / $12 cũng thuộc diện), dòng kết luận ghi máy làm gì
                _rn_ng_ = _rn_ng(ns); _rn_kd = globals().get("_rd_gio") is not None and any(a_ <= _rd_gio < b_ for a_, b_ in RD_KHUNG)
                _rn_ph = f"{RN_NS * 100:g}% × ${ns:g}" if RN_NS and ns > 0 and RN_NS * ns < RN_CHI else f"trần ${RN_CHI:g}"
                _rk = _rk_so.get(int(cid)) or {}
                if RK_BAT:
                    _rk_dk = [["Một lần đổi mỗi ngày", "hôm nay đã đổi ngân sách" if _rk.get("doi") else "—" if _rk.get("nsq") is None else f"hôm qua ${_rk['nsq']:g} · đang ${ns:g}", "hôm nay chưa đổi, ngân sách hôm qua = đang chạy", bool(_rk.get("yen"))]]
                    if RLU_BAT:
                        ls.append(L("rn", f"RLU · ★ ROAS tăng bậc kiểu Lựu {' → '.join(f'${b}' for b in RK_BAC)}", f"Camp ★ ROAS dưới ${RK_BAC[-1]}, đã qua ngày chạy đầu: ngày đã khép hôm qua chi ≥ {RLU_SP:g}% ngân sách và ROI ≥ {RLU_ROI:g}% → máy tăng một bậc, mỗi ngày tối đa một lần, không chờ {RK_NGAY} ngày liền như RK (anh 15/12/2026, cách chạy Lựu; RK giữ làm dự phòng). Từ ${RK_BAC[-1]} đi tiếp qua T30.",
                            [["Ngân sách", f"${ns:g}", f"dưới ${RK_BAC[-1]}", 0 < ns < RK_BAC[-1]], ["Camp đang ở ngày thứ", "—" if _rk.get("tuoi") is None else f"{_rk['tuoi'] + 1}", f"≥ {RLU_TUOI + 1}", _rk.get("tuoi") is not None and _rk["tuoi"] >= RLU_TUOI]] + _rk_dk
                            + [["Hôm qua chi", f(_rk.get("chi"), "$"), f"≥ ${ns * RLU_SP / 100:.2f} ({RLU_SP:g}% × ${ns:g})", (_rk.get("chi") or 0) >= ns * RLU_SP / 100 > 0], ["ROI hôm qua", f(_rk.get("roi"), "%"), f"≥ {RLU_ROI:g}%", _rk.get("roi") is not None and _rk["roi"] >= RLU_ROI]],
                            "tang_roas" if int(cid) in vao["tang_roas"] else None, (f"đạt → máy tăng ${ns:g} → ${_rk['len']} ở nhịp kế (~35 phút)" if int(cid) in vao["tang_roas"] and _rk.get("len") else f"bậc kế ${_rk['len']}" if _rk.get("len") else None), tien=3))
                        ls.append(L("hk", "HLU · ★ ROAS lùi một bậc kiểu Lựu", f"Camp ★ ROAS trên ${RK_BAC[0]}: ngày đã khép hôm qua chi ≥ {HLU_SP:g}% ngân sách mà ROI < {HLU_ROI:g}% → máy lùi một bậc trong khung giảm, chưa tắt (anh 15/12/2026, cách chạy Lựu); hôm nay gỡ về ≥ {HLU_ROI:g}% thì giữ. Âm 2 ngày đã khép liền thì RL tắt.",
                            [["Ngân sách", f"${ns:g}", f"trên ${RK_BAC[0]}", ns > RK_BAC[0]]] + _rk_dk + [["Hôm qua chi", f(_rk.get("chi"), "$"), f"≥ ${ns * HLU_SP / 100:.2f} ({HLU_SP:g}% × ${ns:g})", (_rk.get("chi") or 0) >= ns * HLU_SP / 100 > 0], ["ROI hôm qua", f(_rk.get("roi"), "%"), f"< {HLU_ROI:g}%", _rk.get("roi") is not None and _rk["roi"] < HLU_ROI]],
                            "ha_rk" if int(cid) in vao["ha_rk"] else None, (f"đạt → máy hạ ${ns:g} → ${_rk['xuong']} trong khung giảm" if int(cid) in vao["ha_rk"] and _rk.get("xuong") else None), tien=2, lo=_rk.get("roi") is not None and _rk["roi"] < 0))
                    else:
                        ls.append(L("rn", f"RK · ★ ROAS tăng bậc Kiên {' → '.join(f'${b}' for b in RK_BAC)}", f"Camp ★ ROAS dưới ${RK_BAC[-1]}, đã qua ngày chạy đầu: {RK_NGAY} ngày đã khép gần nhất ngày nào cũng ROI ≥ {RK_ROI:g}%, hôm qua chi ≥ {RK_SP:g}% ngân sách → máy tăng một bậc, mỗi ngày tối đa một lần (anh 01/12/2026, cách chạy Kiên). Từ ${RK_BAC[-1]} đi tiếp qua T30.",
                            [["Ngân sách", f"${ns:g}", f"dưới ${RK_BAC[-1]}", 0 < ns < RK_BAC[-1]], ["Camp đang ở ngày thứ", "—" if _rk.get("tuoi") is None else f"{_rk['tuoi'] + 1}", f"≥ {RK_TUOI + 1}", _rk.get("tuoi") is not None and _rk["tuoi"] >= RK_TUOI]] + _rk_dk
                            + [["Hôm qua chi", f(_rk.get("chi"), "$"), f"≥ ${ns * RK_SP / 100:.2f} ({RK_SP:g}% × ${ns:g})", (_rk.get("chi") or 0) >= ns * RK_SP / 100 > 0], ["ROI hôm qua", f(_rk.get("roi"), "%"), f"≥ {RK_ROI:g}%", _rk.get("roi") is not None and _rk["roi"] >= RK_ROI], [f"ROI {RK_NGAY} ngày đã khép", " · ".join(f"{v:+.0f}%" for _, v in sorted((_rk.get("r3") or {}).items())) or "—", f"đủ {RK_NGAY} ngày, ngày nào cũng ≥ {RK_ROI:g}%", bool(_rk.get("du3"))]],
                            "tang_roas" if int(cid) in vao["tang_roas"] else None, (f"đạt → máy tăng ${ns:g} → ${_rk['len']} ở nhịp kế (~35 phút)" if int(cid) in vao["tang_roas"] and _rk.get("len") else f"bậc kế ${_rk['len']}" if _rk.get("len") else None), tien=3))
                        ls.append(L("hk", "HK · ★ ROAS lùi một bậc", f"Camp ★ ROAS trên ${RK_BAC[0]}: ngày đã khép hôm qua chi ≥ {HK_SP:g}% ngân sách mà ROI ≤ {HK_ROI:g}% → máy lùi một bậc trong khung giảm, chưa tắt (anh 01/12/2026, cách chạy Kiên); hôm nay gỡ về ≥ 0% thì giữ. Âm 2 ngày đã khép liền thì RL tắt.",
                            [["Ngân sách", f"${ns:g}", f"trên ${RK_BAC[0]}", ns > RK_BAC[0]]] + _rk_dk + [["Hôm qua chi", f(_rk.get("chi"), "$"), f"≥ ${ns * HK_SP / 100:.2f} ({HK_SP:g}% × ${ns:g})", (_rk.get("chi") or 0) >= ns * HK_SP / 100 > 0], ["ROI hôm qua", f(_rk.get("roi"), "%"), f"≤ {HK_ROI:g}%", _rk.get("roi") is not None and _rk["roi"] <= HK_ROI]],
                            "ha_rk" if int(cid) in vao["ha_rk"] else None, (f"đạt → máy hạ ${ns:g} → ${_rk['xuong']} trong khung giảm" if int(cid) in vao["ha_rk"] and _rk.get("xuong") else None), tien=2, lo=_rk.get("roi") is not None and _rk["roi"] < 0))
                else:
                    ls.append(L("rn", f"RN · ★ ROAS nuôi dần {' → '.join(f'${b}' for b in RN_BAC)}", f"Camp ★ ROAS ngân sách dưới ${RN_BAC[-1]}: tính từ lần đổi ngân sách gần nhất (chưa đổi thì từ lúc lên camp), chi ≥ {RN_NS * 100:g}% ngân sách (tối đa ${RN_CHI:g}) và ROI > {RN_ROI:g}% → máy tăng ngay lên bậc kế, mọi giờ trong ngày (anh 30/11/2026). Trong khung 22–07h / 08–12h VN luật RĐ (×1,5) thay RN. Từ ${RN_BAC[-1]} đi tiếp qua T30.",
                        [["Ngân sách", f"${ns:g}", f"dưới ${RN_BAC[-1]}", RN_BAC[0] <= ns < RN_BAC[-1]], [f"Chi từ {_rn.get('moc') or 'lần đổi gần nhất'} VN", f(_rn.get("chi"), "$"), f"≥ ${_rn_ng_:.2f} ({_rn_ph})", (_rn.get("chi") or 0) >= _rn_ng_],
                         ["ROI cùng khoảng", f(_rn.get("roi"), "%"), f"> {RN_ROI:g}%", _rn.get("roi") is not None and _rn["roi"] > RN_ROI]]
                        + ([["Phanh chợ", f"đang phanh — {_LY_PHANH[:200]}", "không phanh (★ ROAS cũng bị phanh, anh 18/11/2026)", False]] if _LY_PHANH else []),
                        "tang_roas" if int(cid) in vao["tang_roas"] else None,
                        (f"đạt luật RĐ (×1,5) → máy tăng ${ns:g} → ${_rd_so[int(cid)]} ở nhịp kế (~35 phút)" if int(cid) in vao["tang_roas"] and int(cid) in _rd_so else f"đạt → máy tăng ${ns:g} → ${_rn['ke']} ở nhịp kế (~35 phút)" if int(cid) in vao["tang_roas"] and _rn.get("ke") else "máy tăng ở nhịp kế (~35 phút)" if int(cid) in vao["tang_roas"] else f"đang khung RĐ — RĐ xét thay RN" if _rn_kd and _rn.get("ke") else f"bậc kế ${_rn['ke']}" if _rn.get("ke") else None), tien=1))
                ls.append(L("t30", "★ ROAS thắng · $20 → $30", ("Đang tạm dừng — máy không tăng. " if T30_ROAS_DUNG else "Đang theo dõi (02/11/2026: mới 3 lần đo, +$1.80/ngày so với đối chứng; sổ luật dòng t30_roas). ") + f"Camp ROAS đang $20, ≥ {T30_NGAY}/3 ngày đã khép tiêu > {T30_SP}% ngân sách ($16), ROI các ngày đó > {T30_ROI}% → máy tự tăng $30.",
                    [["Ngân sách", f"${ns:g}", "= $20", round(ns) == 20], ["Ngày tiêu > $16", f"{len(du30)}/3", f"≥ {T30_NGAY}", len(du30) >= T30_NGAY], ["ROI các ngày đó", f(r30, "%"), f"> {T30_ROI}%", r30 is not None and r30 > T30_ROI]]
                    + ([["Phanh chợ", f"đang phanh — {_LY_PHANH[:200]}", "không phanh (★ ROAS cũng bị phanh, anh 18/11/2026)", False]] if _LY_PHANH else []),
                    "tang30" if int(cid) in vao["tang30"] else None, tien=1))
                ls.append(_the_l4(cid)); ls.append(L_g10(cid, ns)); ra[int(cid)] = ls; continue
            # T2 — tắt sau 2 ngày có chi đầu tiên
            ds2 = _n2.get(int(cid), [None, []])[1] if "_n2" in globals() else []
            # T1 — tắt sau ngày có chi đầu tiên (02/11/2026)
            c1 = ds2[0][0] if ds2 else 0.0; r1 = (ds2[0][1] - c1) / c1 * 100 if c1 else None; ng1 = t1_chi(ns)
            ca1 = sum(x[0] for x in ds2[:2]); ra1 = (sum(x[1] for x in ds2[:2]) - ca1) / ca1 * 100 if ca1 else None
            rn1 = _t1_nay(cid)
            _the1 = L("t1", "T1 · tắt sau ngày đầu", f"Camp có 1–2 ngày đã khép có chi, ngày đầu chi ≥ min(${T1_CHI:g}, {T1_PHAN:.0%} ngân sách) và ROI < {T1_ROI}% (không có thu = −100%), mọi ngày đã khép vẫn < {T1_ROI}% → máy tắt hẳn (cách Kim Kiên đóng camp — anh 02/11/2026); HOẶC 24 giờ chạy đầu (từ giờ có chi đầu, etp.so_gio_camp) ROI < {T1_24_ROI}% với chi ≥ {T1_24_PHAN:.0%} ngân sách → tắt ngay khi đủ {T1_24_TUOI} giờ tuổi, không chờ ngày khép (anh 05/11/2026). Xét từ {(7 + T1_CHO) % 24}:00 VN (ngày mới chạy đủ {T1_CHO} giờ); hôm nay ROI ≥ {T1_THA}% thì tha hôm đó." + CHU_BU,
                [["Số ngày đã khép có chi", f"{len(ds2)} ngày", "1–2 ngày", 1 <= len(ds2) <= 2], ["Chi ngày đầu", f(c1, "$"), f"≥ ${ng1:g}", c1 >= ng1],
                 ["ROI ngày đầu", f(r1, "%"), f"< {T1_ROI}%", r1 is not None and r1 < T1_ROI], ["ROI mọi ngày đã khép", f(ra1, "%"), f"< {T1_ROI}%", ra1 is not None and ra1 < T1_ROI],
                 ["ROI hôm nay (chi ≥ $0.3)", fh(hom.get(cid) or hom.get(str(cid)), rn1, _HS.get(d(0))),f"< {T1_THA}% (≥ {T1_THA}% thì tha hôm nay)", rn1 is None or rn1 < T1_THA]],
                "tat1" if int(cid) in vao["tat1"] else None, tien=1, lo=(r1 is not None and r1 < 0) or (ra1 is not None and ra1 < 0))
            # GIỜ CHỜ + NHÁNH 24 GIỜ không phải điều kiện AND (05/11/2026: thẻ đếm cả "ngày mới đủ 6 giờ" lẫn hàng 24 giờ → camp đủ T1 bị ghi 'xa' trước 13:00,
            # thay-the.py không thấy phim sắp mất hết camp → không chuẩn bị camp thay). Giờ chờ chỉ hiện; 24 giờ chạy đạt = đạt T1 (HOẶC)
            _d24 = _t24_dong(cid)
            if _d24[3]: _the1["ket"] = "dat"
            if _the1["ket"] == "dat" and not _the1["vao"] and _gio_ngay < T1_CHO: _the1["ghi"] = f"đã nhận — {T1_XET}:00 VN xét lại (hôm nay ROI ≥ {T1_THA}% thì tha), máy tắt trong khung {T1_KHUNG[0]}–{T1_KHUNG[1]}h"
            _the1["dk"] += [["Ngày mới đã chạy (giờ chờ, không tính điều kiện)", f"{_gio_ngay} giờ", f"≥ {T1_CHO} giờ ({T1_XET}:00 VN)", _gio_ngay >= T1_CHO], _d24]
            ls.append(_the1)
            _dk8, _lo8 = _t8_the(cid)
            ls.append(L("t8", f"T8 · cắt sớm {T8_CUA} giờ đầu", f"{T8_CUA} giờ chạy đầu (từ giờ có chi đầu, etp.so_gio_camp) chi ≥ ${T8_CHI:g} mà không có thu hoặc ROI < {T8_ROI}%, ROI từ giờ đầu tới nay vẫn < {T8_ROI_NAY}% → báo trước một nhịp rồi máy tắt, KHÔNG chờ khung giảm / tắt (anh 06/11/2026: đóng nhanh camp âm để dành tiền cho camp mới — 115 camp lịch sử chạm luật, 0 camp về sau thắng). Xét ở tuổi {T8_TUOI}–48 giờ." + CHU_BU,
                _dk8, "tat_t8" if int(cid) in vao["tat_t8"] else None, lo=_lo8))
            _dkv, _lov = _tv_the(cid)
            ls.append(L("tv", f"TV · tiêu vống {TV_NGAY} ngày", f"{TV_NGAY} ngày đã khép liền (ngày Ethopex UTC) chi ≥ {TV_PHAN:.0%} ngân sách trước {TV_GIO}h UTC mà ngày đó lỗ → máy tắt luôn, mọi khung giờ (Dol 09/11/2026: mùa Ads đội Ecom lớn chạy, Meta phân phối lệch là hỏng camp; đo 02–08/11 nhóm tiêu sớm ROI −2%, tiêu đều +24%; anh: tắt luôn không chờ)",
                _dkv, "tat_tv" if int(cid) in vao["tat_tv"] else None, lo=_lov))
            _dkc, _loc_ = _cx_the(cid)
            ls.append(L("cx", "CX · chợ âm, cắt camp tệ nhất", f"Dây báo động chợ đứt (cả đội + nhà từ 07:00 ≤ −15% trên chi ≥ $200, 2 giờ gần nhất chưa về mức thường) → camp thường hôm nay chi ≥ ${CX_CHI:g}, ROI kém chợ ≥ {CX_LECH} điểm, 3 ngày đã khép ROI < {CX_ROI3}% → lỗ nhiều nhất trước, tối đa {CX_TOI_DA} camp / nhịp, báo trước một nhịp rồi máy tắt, mọi khung giờ (anh 12/11/2026)",
                _dkc, "tat_cx" if int(cid) in vao["tat_cx"] else None, lo=_loc_, tien=1))
            c2 = sum(x[0] for x in ds2[:2]); t2_ = sum(x[1] for x in ds2[:2]); r2 = (t2_ - c2) / c2 * 100 if c2 else None
            ca = sum(x[0] for x in ds2); ra_ = (sum(x[1] for x in ds2) - ca) / ca * 100 if ca else None
            ng2 = t2_chi(ns)
            ls.append(L("t2", "T2 · tắt sau 2 ngày đầu", f"Camp có 2–{T2_NGAY} ngày đã khép có chi, 2 ngày đầu chi ≥ min(${T2_CHI:g}, {T2_PHAN:.0%} ngân sách 2 ngày) và ROI < {T2_ROI}%, mọi ngày đã khép vẫn < {T2_ROI}% → máy tắt hẳn." + CHU_BU,
                [["Số ngày đã khép có chi", f"{len(ds2)} ngày", f"2–{T2_NGAY} ngày", 2 <= len(ds2) <= T2_NGAY], ["Chi 2 ngày đầu", f(c2, "$"), f"≥ ${ng2:g}", c2 >= ng2],
                 ["ROI 2 ngày đầu", f(r2, "%"), f"< {T2_ROI}%", r2 is not None and r2 < T2_ROI], ["ROI mọi ngày đã khép", f(ra_, "%"), f"< {T2_ROI}%", ra_ is not None and ra_ < T2_ROI]],
                "tat2" if int(cid) in vao["tat2"] else None, tien=1, lo=(r2 is not None and r2 < 0) or (ra_ is not None and ra_ < 0)))
            # D24 — khoảng dừng > 24 giờ
            _g = _ng.get(int(cid), [None, []])[1] if "_ng" in globals() else []
            _n24, _th = _D24_TH.get(int(cid), (0, []))   # CÙNG số với danh sách tắt D24 (trước khi cắt ngày xấu cho L3 / L4 / G10)
            ls.append(L("d24", "D24 · dừng > 24 giờ", "Từ ngày chi đầu tiên tới hôm qua có một ngày trọn không chi (camp đã đứng ≥ 24 giờ: tắt rồi bật lại, hoặc Meta ngừng phân phối) → máy tắt hẳn, không xét lãi lỗ.",
                [["Ngày có chi (đã khép)", f"{_n24} ngày", "≥ 1", bool(_n24)], ["Ngày trọn không chi sau ngày chi đầu", ", ".join(f"{x:%d/%m}" for x in _th[:4]) or "không", "≥ 1 ngày", bool(_th)]],
                "tat_d24" if int(cid) in vao["tat_d24"] else None, tien=2))   # cả hai là tiền đề: chưa có khoảng nghỉ = KHÔNG ÁP, không có "sắp chạm D24" (anh 29/10/2026: thẻ D24 nét đứt trên camp chưa từng nghỉ)
            # L3 — lỗ 3 ngày đã khép liền
            _m3 = {x[0]: x for x in _g}; _l3 = [_m3.get(k) for k in _d3] if "_d3" in globals() else []
            ls.append(L("l3", "L3 · lỗ 3 ngày liền", f"3 ngày đã khép gần nhất ngày nào cũng chi ≥ min(${L3_CHI:g}, {L3_PHAN:.0%} ngân sách ngày đó) và lỗ → máy tắt hẳn (thay cho giảm bậc — anh 29/10/2026; ngưỡng theo ngân sách 01/11/2026).",
                [[f"Ngày {k:%d/%m}", (f"chi ${x[1]:.2f} · lãi ${x[2] - x[1]:+.2f}" if x else "không chi"), (f"chi ≥ ${l3_chi(x[3]):g} và lỗ" if x else f"chi ≥ ${L3_CHI:g} và lỗ"), bool(x and x[1] >= l3_chi(x[3]) and x[2] < x[1])] for k, x in zip(_d3 if "_d3" in globals() else [], _l3)],
                "tat_l3" if int(cid) in vao["tat_l3"] else None))
            # L4 — lỗ đều ≥ 4 ngày trong 7 ngày đã khép (thẻ _the_l4, chung với nhánh ★ ROAS)
            _x7 = [x for x in _g if x[0] in _d7] if "_d7" in globals() else []; _c7 = sum(x[1] for x in _x7)   # L7 đối chiếu bên dưới dùng lại
            _r7 = (sum(x[2] for x in _x7) - _c7) / _c7 * 100 if _c7 >= 0.3 else None
            ls.append(_the_l4(cid))
            # L0 + H3 — luật Dol (11/11/2026): một nguồn _dol_ket, thẻ ghi khung tệ nhất trong 3 / 7 ngày đã khép
            _dk_, _dw = _dol_ket(cid); _dv = _dol.get(int(cid)) or {}
            _dso = lambda n: (lambda v: f"chi ${v[0]:.2f} · ROI {f(v[2], '%')}" if v else "không chi")(_dv.get(n))
            _dchi = any(v[0] > DOL_CHI for v in _dv.values())
            ls.append(L("l0", "L0 · chi > $10 mà lỗ (Dol)", f"3 ngày HOẶC 7 ngày đã khép: chi > ${DOL_CHI:g} và ROI < {L0_ROI}% → máy tắt hẳn (Dol 11/11/2026, anh duyệt). Không áp ★ ROAS; hôm nay ROI > {THA_NAY_ROI}% thì tha hôm đó.",
                [["Chi > $10 (3 hoặc 7 ngày đã khép)", f"3n {_dso('3')} · 7n {_dso('7')}", f"> ${DOL_CHI:g}", _dchi], ["ROI khung chi > $10 tệ nhất", f"{_dw[0]} ngày {f(_dw[3], '%')}" if _dw else "—", f"< {L0_ROI}%", _dk_ == "l0"]],
                "tat_l0" if int(cid) in vao["tat_l0"] else None, tien=1, lo=_dk_ == "l0"))
            _lg = _lai_gan(int(cid))
            ls.append(L("h3", "H3 · ROI 0–20% → khoá tăng, về $3 (Dol)", f"3 hoặc 7 ngày đã khép chi > ${DOL_CHI:g} mà ROI {L0_ROI}–{H3_ROI}% → khoá mọi đường tăng; ngân sách > ${H3_DICH} thì máy hạ về ${H3_DICH} trong khung giảm, chỉ khi lãi hôm qua + hôm nay < $0 (không giảm camp đang lãi — 05/11/2026). Không áp ★ ROAS.",
                [["Chi > $10 (3 hoặc 7 ngày đã khép)", f"3n {_dso('3')} · 7n {_dso('7')}", f"> ${DOL_CHI:g}", _dchi], ["ROI khung chi > $10 tệ nhất", f"{_dw[0]} ngày {f(_dw[3], '%')}" if _dw else "—", f"{L0_ROI}–{H3_ROI}%", _dk_ == "h3"],
                 ["Ngân sách", f"${ns:g}", f"> ${H3_DICH}", ns > H3_DICH], ["Lãi hôm qua + hôm nay", f(_lg, "$"), "< $0", _lg < 0]],
                "h3" if int(cid) in vao["h3"] else None, f"đang khoá tăng ({_h3_ly(cid)})" if _dk_ == "h3" else None, tien=1))
            # PL — phim lỗ 7 ngày → tắt camp nhỏ của phim (chỉ bộ trong etp.cau_hinh.bo_tat_phim_lo)
            if int(cid) in _pl_xet:
                ls.append(L("pl", "PL · phim lỗ 7 ngày", f"Bộ {', '.join(BO_PL)}: phim có 7 ngày đã khép ở bộ đó chi ≥ ${PL_CHI:g} và ROI < {PL_ROI}% → máy tắt camp ≤ ${PL_NS:g} của phim, trừ camp tự lãi 3 ngày (anh 02/11/2026).",
                    _pl_xet[int(cid)], "tat_pl" if int(cid) in vao["tat_pl"] else None))
            # L7 (dừng 29/10, thay bằng L4) + T7 (dừng 27/10, thay bằng T2): thẻ "ĐANG DỪNG" gỡ 20/11/2026 cùng mục ở sổ luật chung (etp:xung-dot-luat-b2-2011)
            # OFF — tắt camp lỗ lâu
            ls.append(L("off", "OFF · tắt camp lỗ lâu", "Camp đủ 7 ngày tuổi, tiêu > $10 từ trước tới nay mà ROI < −50% → máy tắt (báo Telegram trước một nhịp).",
                [["Tuổi", f"{tuoi} ngày" if tuoi is not None else "—", f"≥ {TUOI_TAT} ngày", tuoi is not None and tuoi >= TUOI_TAT], ["Chi từ trước tới nay", f(tr["chi"] if tr else 0, "$"), "> $10", bool(tr and tr["chi"] > 10)],
                 ["ROI từ trước tới nay", f(rtr, "%"), "< −50%", rtr is not None and rtr < -50]], "tat" if int(cid) in vao["tat"] else None, lo=rtr is not None and rtr < 0))
            # TĂNG BẬC / THANG NHÂN BẢN (bộ 2 không đổi ngân sách, mở bản thang)
            spv = (y["chi"] if (KHUNG_DEM and y) else h.get("chi", 0)) / ns * 100 if ns else 0
            dk_tang = [["ROI " + rd(cid).replace("ROI ", ""), f(r, "%"), f"≥ {ROI_TANG}%", r is not None and r >= ROI_TANG],
                       ["Spending " + ("hôm qua" if KHUNG_DEM else "hôm nay"), f"{spv:.0f}%", f"> {sp_min:g}%", spv > sp_min],
                       [f"{NHAN_HN} · chi ≥ $0.3", fh(h, rh), "≥ 0%", rh is None or rh >= 0], ["Còn bậc trên", f"${ns:g}", "< $20", bool(ke(ns))]]
            cong_b2 = ["Cổng mở bản thang (bộ 2)", _thang_ly.get(int(cid), "mở được"), "mở được", int(cid) not in _thang_ly]
            if b2: dk_tang = dk_tang + [cong_b2]
            _ts = _ts_ly(cid); dk_ts = [f"Siết tăng TS (02/11): sau {TS_GIO[1]}:00 (nạp sáng: {NT.chu_cong(NT.SANG_MAU)} thì được) · hôm qua không lãi 0–50%", _ts or "qua", "không chặn", _ts is None]; dk_ts[0] = dk_ts[0].replace("0–50%", f"0–{TS_HQ}%")
            dk_tang = dk_tang + [dk_ts] + ([] if b2 else [_don_dk(cid, ns)])
            _don_ghi = None if b2 or _don_dk(cid, ns)[3] else f"tiêu dồn (≥ {NT.DON_13H:.0%} ngân sách tới {7 + NT.DON_GIO}h) — hoãn tăng tối nay, hôm sau tiêu đều thì tăng như thường"
            # NHỊP TĂNG (anh 06/11/2026 "camp có thể tăng bậc thì ghi thêm bao lâu nữa sẽ thực sự tăng"): đúng cổng lệnh tăng dùng (nhip_tang.cho_tang — lịch sử ngân sách
            # Ethopex, gồm cả lần đổi ngoài máy luật). Thẻ Tăng bậc + Tăng trong ngày cùng một dòng (cùng lệnh tăng); chỉ đọc khi mọi điều kiện khác của thẻ đã đạt.
            # cho_toi → trang etp tính mốc máy thực sự tăng
            _nhip_o = {}
            def _nhip():
                if "d" not in _nhip_o:
                    _ns_n = a.get("budget") or h.get("budget")
                    try: _ly_n, _mo_n = NT.cho_tang(api, int(cid), du=NT.du_so(h.get("chi"), h.get("thu"), _ns_n), so=(h.get("chi"), h.get("thu"), _ns_n))   # cùng cổng với _loc (bộ lọc ứng viên tăng)
                    except Exception as e: _ly_n, _mo_n = f"không đọc được lịch sử ngân sách: {str(e)[:60]}", None
                    # giá trị NGẮN (ô bảng hẹp — lý do dài làm thẻ tràn ngang, mất cột Giá trị / Ngưỡng 06/11/2026): luật đã ở tên dòng
                    _gt_n = "qua" if _ly_n is None else f"được từ {_mo_n + dt.timedelta(hours=7):%H:%M %d/%m}" if _mo_n else _ly_n[:40]
                    _nhip_o["d"] = ([f"Nhịp tăng — thang phiên {NT.PHIEN[0]:02d}–{NT.PHIEN[1]:02d}h: nghỉ {NT.NGHI_PHUT} phút, lần tăng trước chi ≥ {NT.MOI['chi']:.0%} ngân sách mới + ROI ≥ {NT.MOI['roi']:g}% · tín hiệu mạnh (chi ≥ {NT.MANH['chi']:.0%}, ROI ≥ {NT.MANH['roi']:g}%, lãi ≥ ${NT.MANH['lai']:g}) thêm một bậc sau {NT.MANH['nghi_phut']} phút · sau giảm {NT.KHOA_SAU_GIAM_GIO} giờ", _gt_n, "không chặn", _ly_n is None],
                                    _mo_n.isoformat() if _mo_n else None)
                return _nhip_o["d"]
            _cho_toi = None
            if not b2 and all(x[3] for x in dk_tang): dk_tang = dk_tang + [_nhip()[0]]; _cho_toi = _nhip()[1]
            # đủ hết điều kiện thẻ mà máy KHÔNG xếp tăng → dòng ✗ nói đúng bộ lọc đã loại (không để thẻ ✓ hết rồi im lặng)
            _kt = (lambda dk: dk + [["Máy xếp tăng nhịp này", f"không — {(_ly_tang(cid) or 'chưa rõ bộ lọc nào loại (thêm vào _ly_tang)')[:240]}", "có", False]]
                   if not b2 and all(x[3] for x in dk) and int(cid) not in vao["tang"] and not _h3_ly(cid) else
                   # KHUNG 15–21h GIỮ không tăng (anh 19/11/2026 xung đột 2, ca #105577): đạt hết mà đang khung giảm → nói giờ máy tăng, không ✓ rồi im; phanh chợ đã loại khỏi vao["tang"] → nhánh trên ghi lý do phanh, không hứa giờ
                   dk + [["Máy xếp tăng nhịp này", _chu_kg(cid), "có", True]]
                   if not b2 and all(x[3] for x in dk) and _GIAM_NAY else dk)   # _ly_tang None = bộ lọc mới chưa khai ở _ly_tang → dòng kêu, không im   # khoá L0 / H3 có dòng riêng (_khoa_dol)
            dk_tang = _kt(dk_tang)
            ls.append(L("thang_nb" if b2 else "tang", "Thang nhân bản (bộ 2)" if b2 else "Tăng bậc",
                ("Bộ 2: đủ luật tăng thì KHÔNG đổi ngân sách mà mở bản mới ở bậc kế (creative khác cùng phim). " if b2 else "") + f"ROI khung dài ≥ {ROI_TANG}%, spending > {sp_min:g}% ngân sách, hôm nay không lỗ, chưa ở trần. Cổng phụ (thang phiên 22/11/2026): chỉ tăng trong phiên {NT.PHIEN[0]:02d}–{NT.PHIEN[1]:02d}h, nghỉ {NT.NGHI_PHUT} phút giữa hai lần tăng, sau lần giảm phải ROI ≥ 50% lại." + (f" Bộ 2: camp gốc tiêu TB ≥ ${THANG_CHI_GOC:g}/ngày 3 ngày đã khép mới mở bản thang (29/10)." if b2 else ""),
                dk_tang, ("thang_nb" if int(cid) in vao["thang_nb"] else None) if b2 else ("tang" if int(cid) in vao["tang"] and all(x[3] for x in dk_tang) else None), ghi=_don_ghi))   # "máy đã xếp làm" chỉ trên khối tự đạt (11/11: #88408 xếp qua Tăng trong ngày, khối Tăng bậc ✗ vẫn ghi đã xếp)
            if not b2: ls[-1]["chan"] = _chan_tang(cid)   # luật đang chặn tăng theo khoá uu_tien → etp2 luatThang
            if _cho_toi: ls[-1]["cho_toi"] = _cho_toi
            if _ts: ls[-1]["mo"] = _ts_mo(cid)   # TS chặn → mốc sớm nhất thôi chặn (trang etp ghi ⏳)
            _khoa_dol(ls[-1], cid)
            # bộ 2 KHÔNG tăng ngân sách — đủ luật thì mở bản thang, nên cổng mở bản thang mới nằm trong bảng (anh 28/10/2026 #1464 "tăng trong ngày sao lại liên quan đến mở bản thang?": tên luật không nói điều đó)
            _tnr = tn_roi(h.get("chi", 0), ns)   # chi < 50% ngân sách → ROI hôm nay ≥ 100% (anh 12/11/2026)
            dk_ngay = [[NHAN_HN, fh(h, rh), f"≥ {_tnr:g}%" + (f" (chi < {TN['duoi']:.0%} ngân sách)" if _tnr != TN["roi"] else ""), rh is not None and rh >= _tnr], ["Chi hôm nay", f"{(h.get('chi', 0) / ns * 100 if ns else 0):.0f}% ngân sách", f"≥ {TN['chi']:.0%}", bool(ns and h.get("chi", 0) >= TN["chi"] * ns)],
                 ["ROI hôm qua", fh(y, ry),f"≥ 0% · bỏ qua khi chi < ${max(HQ_NHO_MIN, HQ_NHO * ns):g}", bool(ry is None or ry >= 0 or (y and y["chi"] < max(HQ_NHO_MIN, HQ_NHO * ns)))],
                 ["ROI " + rd(cid).replace("ROI ", ""), f(r, "%"), "≥ 0%", r is not None and r >= 0], dk_ts] + ([cong_b2] if b2 else [])
            if not b2 and all(x[3] for x in dk_ngay): dk_ngay = dk_ngay + [_nhip()[0]]   # cùng cổng nhịp với Tăng bậc (cùng lệnh tăng)
            dk_ngay = _kt(dk_ngay)
            ls.append(L("tang_ngay", "Tăng trong ngày → mở bản thang (bộ 2)" if b2 else "Tăng trong ngày", ("Bộ 2 không tăng ngân sách: đủ luật này thì máy MỞ BẢN MỚI ở bậc kế (creative khác cùng phim), nên phải qua cổng mở bản thang. " if b2 else "") + f"ROI hôm nay (chỉ cộng các giờ tới đợt chi gần nhất) ≥ {TN['roi']}% (chi còn dưới {TN['duoi']:.0%} ngân sách thì ≥ {TN['roi_duoi']}% — đo 12/11/2026), đã chi ≥ {TN['chi']:.0%} ngân sách, hôm qua không âm (hôm qua âm mà chi hôm qua < max($2, 50% ngân sách) thì bỏ qua — luật B1), ROI khung dài ≥ 0% (29/10). ROI chỉ tính khi chi ≥ $0.3.",
                dk_ngay, ("thang_nb" if int(cid) in vao["thang_nb"] else None) if b2 else ("tang" if int(cid) in vao["tang"] and (all(x[3] for x in dk_ngay) or NT.trong_nhanh()) else None)))
            if "d" in _nhip_o and _nhip_o["d"][1] and _nhip_o["d"][0] in dk_ngay: ls[-1]["cho_toi"] = _nhip_o["d"][1]
            if _ts: ls[-1]["mo"] = _ts_mo(cid)
            _khoa_dol(ls[-1], cid)
            if not b2 and NT.trong_nhanh() and rh is not None and NT.qua_cong(h.get("chi", 0), h.get("thu", 0), ns):   # khung tăng nhanh (anh 10/11/2026) — cổng theo giờ
                ls[-1]["ghi"] = f"khung tăng nhanh ({NT.chu_nhanh()}):{NT.chu_cong()} → máy tăng bậc kế ngay nhịp tới"
            # GIẢM BẬC — đã bỏ (anh 29/10/2026 "làm 1+2"): không còn trong bản xét; camp lỗ liền xem luật L3
            ls.append(L_roas(cid, a, rg))
            if not b2:
                ls.append(L("nb", "Nhân bản camp thắng (NB)", f"Nấc theo cách Kiên (anh 07/11/2026) + nấc sớm $3 (anh 16/11/2026): " + " · ".join(f"tiêu ≥ ${c:g} & ROI ≥ +{m}% → đủ {n} bản" for c, m, n in reversed(NB_NAC)) + f"; mỗi phim tối đa {NB_PHIM_NGAY} bản / 24 giờ; cần ROI 3 ngày gần ≥ {NB_ROI3}%; không đòi ngân sách gốc (mốc ${TRAN_NB:g} chỉ còn cho nhân bản tay) → bản USED POST (nhan-ban.py: ad dùng lại bài đăng của camp gốc, giữ tương tác — luật Ethopex 11/11/2026, ${CONG.NS_MOI:g}/ngày); chỉ khi đoạn đã đủ {TRAN_DOAN_} camp chạy phải đổi creative khác cùng phim mới đăng bài mới ${CONG.NS_MOI:g}.",
                    [[f"Nấc {i}: chi ≥ ${c:g} & ROI ≥ +{m}%", f"${a.get('chi', 0):.2f} · " + f(r, "%"), f"đủ {n} bản", nb_muc(a.get("chi", 0), r) >= n] for i, (c, m, n) in enumerate(reversed(NB_NAC), 1)] + [
                     ["ROI 3 ngày gần", f(rg, "%"), f"≥ {NB_ROI3}%", rg is not None and rg >= NB_ROI3]],
                    "nb" if int(cid) in vao["nb"] else None))
                g5 = ngay5.get(cid) if "ngay5" in globals() else None; r5 = roi(g5) if g5 and g5["chi"] else None
                # mô tả luật hiện ở cột Luật của MỌI người trong team (etp vai người) → không ghi tên người (nới 29/10/2026 theo cách một tk team chạy; anh 31/10/2026 Kiên không thấy phần người khác)
                ls.append(L("t30", "T30 · $20 → $30", ("Đang tạm dừng (02/11/2026: so với camp $20 cùng ngày không tăng, mỗi lần lên $30 mất $8.99/ngày) — máy không tăng. " if T30_THUONG_DUNG else "") + f"Camp đang $20, {T30N_NGAY} ngày đã khép: chi TB ≥ {T30N_SP}% ngân sách (${T30N_SP / 100 * 20:g}/ngày), ROI ≥ {T30N_ROI}% → máy tự lên $30.",
                    [["Ngân sách", f"${ns:g}", "= $20", round(ns) == 20], [f"Chi TB {T30N_NGAY} ngày", f((g5["chi"] / T30N_NGAY) if g5 else None, "$"), f"≥ ${T30N_SP / 100 * 20:g}", bool(g5 and g5["chi"] >= T30N_SP / 100 * 20 * T30N_NGAY)], [f"ROI {T30N_NGAY} ngày", f(r5, "%"), f"≥ {T30N_ROI}%", r5 is not None and r5 >= T30N_ROI]],
                    "tang30" if int(cid) in vao["tang30"] else None, tien=1))
            # G10 chỉ còn cho ★ ROAS (ra-xung-dot-luat-1911): camp thường chỉ hiện thẻ khi máy thật đang hạ / theo dõi nó theo G10 (sổ g10 cũ)
            if int(cid) in _g10_cam: ls.append(L_g10(cid, ns))
            if int(cid) in _giu:   # camp cuối của phim: luật tắt đạt nhưng máy giữ (giu_cuoi) — thẻ nói thẳng, không hứa "máy tắt"
                for l_ in ls:
                    if l_["ket"] == "dat" and l_["ma"] in _MA_TAT_THE: l_["ghi"] = "GIỮ — camp cuối của phim, chưa có camp thay (tắt khi phim có camp nối hoặc phim bị cất)"
            # luật tắt ĐẠT nhưng máy HOÃN (chờ đuôi ngày / tha hôm nay ROI cao) — thẻ nói đúng lý do hoãn thay vì ✓ hết rồi im (rà 11/11/2026: #81633 #87861 L3 đạt, đang chờ đuôi)
            if int(cid) in _hoan_tat and int(cid) not in _giu:
                for l_ in ls:
                    if l_["ket"] == "dat" and l_["ma"] in _MA_TAT_THE and not l_["ghi"]: l_["ghi"] = "HOÃN — " + _hoan_tat[int(cid)]
            ra[int(cid)] = ls
        except Exception as e:
            _LOI_THE.append(f"#{cid}: {type(e).__name__}: {str(e)[:120]}")
    return ra
# A/B TĂNG TRONG KHUNG GIẢM (AB06) — chữ thẻ Tăng bậc 15–21h (etp:xung-dot-luat-b2-2011 ý 3): camp ứng viên AB06 không ghi "máy tăng lúc 21:00" chung mà ghi đúng nhánh — thử tăng ngay, đối chứng chờ 21h. Chỉ chữ; luật A/B giữ nguyên.
def _ab_kg(cid):
    return _AB_TANG["tang_khung_giam"].xem(int(cid)) if _AB_UNG.get(int(cid)) == "tang_khung_giam" else None
def _chu_kg(cid):
    h_, k_, ab = f"{int(KD['giam'][1]):02d}:00", f"{int(KD['giam'][0]):02d}–{int(KD['giam'][1]):02d}h", _ab_kg(cid)
    if not ab: return f"đạt — máy tăng lúc {h_} VN (khung {k_} chỉ giảm / tắt)"
    if ab[1] == "thu": return f"đạt — A/B {ab[0]} nhánh {ab[2]}: máy tăng ngay nhịp này (thử tăng trong khung {k_} khi đã tiêu 50–75% ngân sách)"
    if ab[1] == "doi": return f"đạt — A/B {ab[0]} nhánh {ab[2]}: giữ như luật, máy tăng lúc {h_} VN"
    return f"đạt — A/B {ab[0]} thử tăng trong khung {k_}: nhịp này máy chia nhánh — nhánh thử tăng ngay, nhánh đối chứng chờ {h_} VN"
# LUẬT ĐANG CHẶN TĂNG của một camp theo khoá sổ uu_tien (ý 2): máy ghi cờ ở thẻ Tăng bậc (chan), trang etp2 etp-khung.luatThang chọn luật đứng trước — trang không đoán lại.
# phim_cam / dung_khan_bao_tri không ghi ở đây: camp phim cấm đã khoá riêng (nhãn CẤM), dừng khẩn chặn cả máy.
def _chan_tang(cid):
    c = int(cid); ab = _ab_kg(c); ke_ = ke(float((thang.get(c) or {}).get("budget") or 0))
    return {"phanh_cho": bool(_LY_PHANH), "khung_gio": bool(_GIAM_NAY and not (ab and ab[1] == "thu")),
            "nap_roi3": bool(ke_ and ke_ > nap_tang(roi(gan.get(c) or {"chi": 0.0, "thu": 0.0}))), "cong_tang_ngay": not _nap_sang(c)}
def _dat_ab():
    """danh sách tăng cho worker: camp ứng viên A/B tăng (_AB_UNG) còn lại sau mọi bộ lọc → chia nhánh lúc này, mang {"ab": [mã, nhánh]}"""
    ra = []
    for c, s_ in dat:
        k_ = _AB_UNG.get(int(c)); nh_ = _AB_TANG[k_](int(c)) if k_ else None
        if k_ == "tang_duoi25" and not nh_: continue   # chỉ vào danh sách nhờ A/B — camp đã ở A/B khác thì không tăng
        ra.append((c, s_ + f" · {nh_[0]} {nh_[2]}", {"ab": list(nh_[:2])}) if nh_ else (c, s_))
    return ra
if JSON:
    # qua_cong = MỘT hàm quyết định cổng tăng (NT.qua_cong theo giờ VN, chi, thu, ngân sách) — worker ethopex.mjs đọc cờ này, không tự tính lại cổng bằng SQL riêng (anh 19/11/2026 xung đột 1)
    m = lambda ds: [{"id": i, "chu": s, **({"bo": _bo_c[int(i)]} if _bo_c.get(int(i or 0)) else {}), **({"qua_cong": bool(_nap_sang(int(i)))} if i and int(i) in thang else {}), **(x[0] if x else {})} for i, s, *x in ds]   # phần tử thứ ba (tuỳ chọn) = trường thêm, vd G10 hồi {"ab": [mã, nhánh]}
    try:   # XÉT LUẬT TỪNG CAMP → etp.xet_luat (đi qua stdin psql: chuỗi lớn vượt giới hạn một tham số dòng lệnh)
        _x = _xet_luat()
        _sai = sorted({l_["ma"] for ls_ in _x.values() for l_ in ls_ if not (isinstance(l_.get("dk"), list) and all(isinstance(r_, list) and len(r_) == 4 and isinstance(r_[3], bool) for r_ in l_["dk"]))})
        if _LOI_THE: loi_may.append((0, f"thẻ xét luật lỗi {len(_LOI_THE)} camp (các camp khác vẫn ghi): " + " · ".join(_LOI_THE[:3])))
        if _sai: loi_may.append((0, f"thẻ xét luật sai khuôn dk (cần danh sách [tên, số, ngưỡng, đạt]): {', '.join(_sai)}"))
        _sql = "begin; create temp table _x (j jsonb); insert into _x values ('" + json.dumps([{"c": k, "x": v} for k, v in _x.items()], ensure_ascii=False).replace("'", "''") + "'::jsonb);" + \
               (f" insert into etp.xet_luat_ngoai (camp_id, nguoi_id, luc, xet) select (e->>'c')::int, {EA.XEM}, now(), e->'x' from _x, jsonb_array_elements(j) e"
                f" where (e->>'c')::int in (select k.camp_id from etp.camp_ngoai k join etp.tai_khoan t on t.ad_account_id = k.ad_account_id where t.nguoi_id = {EA.XEM} and not t.nha)"   # chỉ camp của chính người đó — rà 17/12/2026: lẫn 49 camp nhà vào bảng của Sơn
                f" on conflict (camp_id) do update set nguoi_id = excluded.nguoi_id, luc = excluded.luc, xet = excluded.xet;"
                f" delete from etp.xet_luat_ngoai where nguoi_id = {EA.XEM} and (luc < now() - interval '3 hours' or camp_id in (select camp_id from etp.camp)); commit;" if EA.XEM else
                " insert into etp.xet_luat (camp_id, luc, xet) select (e->>'c')::int, now(), e->'x' from _x, jsonb_array_elements(j) e on conflict (camp_id) do update set luc = excluded.luc, xet = excluded.xet;"
                " delete from etp.xet_luat where luc < now() - interval '3 hours'; commit;"
                # LỊCH SỬ VÌ SAO KHÔNG TĂNG (anh 16/11/2026: camp trẻ ROI cao đứng $4–6 hai đêm, xet_luat chỉ giữ lượt mới nhất nên không truy được cổng nào chặn):
                # thẻ tăng CHƯA đạt của mỗi camp, chỉ điều kiện còn thiếu, giữ 7 ngày. Giao dịch riêng sau commit trên — bảng này hỏng không làm mất xet_luat.
                " create table if not exists etp.xet_tang_ls (camp_id integer not null, luc timestamptz not null default now(), ma text not null, ket text not null,"
                " thieu jsonb not null default '[]'::jsonb, primary key (camp_id, luc, ma));"
                " insert into etp.xet_tang_ls (camp_id, luc, ma, ket, thieu) select (e->>'c')::int, now(), t->>'ma', t->>'ket',"
                " coalesce((select jsonb_agg(d) from jsonb_array_elements(t->'dk') d where d->>3 = 'false'), '[]'::jsonb)"
                " from _x, jsonb_array_elements(j) e, jsonb_array_elements(e->'x') t where t->>'ma' in ('tang', 'tang_ngay', 'thang_nb', 'dau_phien') and t->>'ket' in ('gan', 'xa')"
                " on conflict do nothing; delete from etp.xet_tang_ls where luc < now() - interval '7 days';")
        _p = subprocess.run(["psql", os.environ["DATABASE_URL"], "-qtA", "-v", "ON_ERROR_STOP=1"], input=_sql, capture_output=True, text=True, timeout=60)
        if _p.returncode: loi_may.append((0, f"ghi xét luật lỗi: {_p.stderr.strip()[:80]}"))
    except Exception as e:
        loi_may.append((0, f"xét luật lỗi: {str(e)[:80]}"))
    # LỆNH TRỰC TIẾP của anh (anh 20/11/2026 09:35): camp anh vừa lệnh (vé truc_tiep đã dùng < 24 giờ) — máy luật KHÔNG hạ / tắt trong 24 giờ.
    # Phim cấm không đi qua các danh sách này (khoá riêng, xem dòng phim_cam) nên vẫn chặn.
    giu_tt, _TT = [], CONG.camp_truc_tiep_24h()
    if _TT:
        for _L in (tat_d24, tat_l3, tat_l4, tat_l0, tat_pl, tat_l, tat2, tat1, tat_t8, tat_tv, tat_cx, tat_roas, tat_r0, tat_rg, tat_rs, tat_r15, tat_c85, tat_ch, tat_g10, giam, ha, lui, ha_rk, dung_dem):
            if not isinstance(_L, list): continue
            _bo = [x for x in _L if isinstance(x, (tuple, list)) and x and str(x[0]).isdigit() and int(x[0]) in _TT]
            giu_tt += [(int(x[0]), f"TRỰC TIẾP — anh lệnh trong 24 giờ, máy luật không hạ / tắt (bỏ: {str(x[1] if len(x) > 1 else '')[:80]})") for x in _bo]
            _L[:] = [x for x in _L if x not in _bo]
    ra_ = {"luc":f"{vn:%H:%M %d/%m}", "tat_d24": m(tat_d24), "tat_l3": m(tat_l3), "tat_l4": m(tat_l4), "tat_l0": m(tat_l0), "tat_pl": m(tat_pl), "tat": m(tat_l), "tat2": m(tat2), "tat1": m(tat1), "tat_t8": m(tat_t8), "tat_tv": m(tat_tv), "tat_cx": m(tat_cx), "t1_cho": m(t1_cho), "giu_cuoi": m(giu_cuoi), "tat_roas": m(tat_roas), "tat_r0": m(tat_r0), "tat_rg": m(tat_rg), "tat_rs": m(tat_rs), "tat_r15": m(tat_r15), "tat_c85": m(tat_c85), "tat_ch": m(tat_ch), "g10": m(g10), "h2": m(h2), "h3": m(h3), "lui": m(lui), "ha_rk": m(ha_rk), "tat_g10": m(tat_g10), "g10_theo": m(g10_theo), "cho_duoi": m(cho_duoi), "tu_choi": m(tu_choi), "loi_may": m(loi_may), "dau_phien": m(dau_phien), "tang": m(_dat_ab()), "giam": m(giam), "ha": m(ha), "nb": m(nb), "thang_nb": m(thang_nb), "thang_tat": m(thang_tat), "dung_dem": m(dung_dem), "moc30": m(moc30), "tang30": m(tang30), "tang_roas": m(tang_roas), "dong": m(dong_l), "gan": m(theo), "hoi_g10": m(hoi_g10), "giu_truc_tiep": m(giu_tt)}
    # TĂNG ĐÃ CHỐT, CHƯA CHẠY (anh 04/12/2026 "nếu chạy ở nhịp kế thì lúc bắt đầu chốt phải show ra (mờ), đến khi tăng thật thì ẩn cái mờ"):
    # mỗi lượt ghi lại danh sách tăng máy vừa chốt vào etp.cho_tang (luc_chot giữ từ lần chốt đầu); camp rời danh sách thì xoá dòng.
    # etp2 Logs hiện dòng này mờ ở cột Tăng tại giờ chốt, ẩn khi etp.nhat_ky có lượt tăng ok sau luc_chot.
    if not EA.XEM:
        try:
            _ct = {}
            # TRẦN TỰ TĂNG (anh 03/11/2026 "trần $20 thôi vì lên $30 lại bị giảm ROI" — /var/lib/cty/ethopex-tu-tang.json, worker bỏ mọi đích > trần):
            # T30 ($20 → $30) vượt trần thì worker không bao giờ chạy → không ghi "đã chốt, chờ nhịp kế" (19/12/2026: #121948 treo từ 16/12, #137771 từ 18/12)
            try:
                _tt = json.load(open(os.path.join(os.environ.get("CTY_DATA_DIR", "/var/lib/cty"), "ethopex-tu-tang.json")))
                _tran = float(_tt.get("tran") or 0) if dt.datetime.now(dt.timezone.utc).isoformat() < str(_tt.get("den") or "") else 0.0
            except Exception: _tran = 0.0
            for k_ in ("hoi_g10", "dau_phien", "tang", "tang30", "tang_roas"):
                if k_ == "tang30" and _tran < 30: continue
                for d_ in ra_[k_]:
                    if d_.get("id") and int(d_["id"]) not in _ct: _ct[int(d_["id"])] = {"c": int(d_["id"]), "k": k_, "chu": str(d_.get("chu") or "")}
            _j = json.dumps(list(_ct.values()), ensure_ascii=False).replace("'", "''")
            _p = subprocess.run(["psql", os.environ["DATABASE_URL"], "-qtA", "-v", "ON_ERROR_STOP=1"], capture_output=True, text=True, timeout=30, input=
                "begin; create table if not exists etp.cho_tang (camp_id integer primary key, viec text not null, chu text, luc_chot timestamptz not null default now(), luc timestamptz not null default now());"
                f" create temp table _c on commit drop as select (e->>'c')::int c, e->>'k' k, e->>'chu' chu from jsonb_array_elements('{_j}'::jsonb) e;"
                " delete from etp.cho_tang where camp_id not in (select c from _c);"
                " insert into etp.cho_tang (camp_id, viec, chu) select c, k, chu from _c on conflict (camp_id) do update set viec = excluded.viec, chu = excluded.chu, luc = now(),"
                " luc_chot = case when exists (select 1 from etp.nhat_ky n where n.camp_id = etp.cho_tang.camp_id and n.viec = 'tang' and n.ok and n.luc >= etp.cho_tang.luc_chot) then now() else etp.cho_tang.luc_chot end; commit;")
            if _p.returncode: loi_may.append((0, f"ghi chờ tăng lỗi: {_p.stderr.strip()[:80]}"))
        except Exception as e:
            loi_may.append((0, f"chờ tăng lỗi: {str(e)[:80]}"))
    # SỔ LUẬT CHUNG (apps/web/src/lib/etp-bang-luat.json): mọi danh sách máy luật xuất ra phải có mục ở sổ — thiếu là trang etp / bộ lọc / worker không biết luật đó (gốc vụ G10 01/11/2026)
    _thieu = sorted(k for k in ra_ if k != "luc" and k not in BANG_LUAT["khoa"])
    if _thieu: ra_["loi_may"] = ra_.get("loi_may", []) + [{"id": 0, "chu": f"luật chưa có trong sổ luật chung etp-bang-luat.json: {', '.join(_thieu)}"}]
    print(json.dumps(ra_, ensure_ascii=False))
    sys.exit(0)
gio = vn.hour + vn.minute / 60
moc = min([21, 24, 32], key=lambda m: (m - gio) % 24)   # 21h · 24h · 8h (=32 ⇒ 8h sáng hôm sau)
trong = any(abs(((gio - m + 12) % 24) - 12) <= 1 for m in (21, 0, 8))
in_ = lambda tieu, ds, rong="(không)": (print(tieu), print("\n".join("  " + s for _, s in ds) or "  " + rong))
print(f"Giờ VN {vn:%H:%M %d/%m} · khung tăng ngân sách ~21h / ~24h / 8h: " + ("ĐANG TRONG KHUNG" if trong else f"mốc kế ~{int(moc) % 24}h") + " (ngân sách còn thấp $1–3 thì chưa cần canh giờ; không thu lại sau khung)")
in_("CẦN TẮT — OFF (camp ≥ 7 ngày, tiêu > $10 từ trước tới nay, ROI < −50%) — MÁY TẮT (báo trước một nhịp):", tat_l)
in_(f"LUẬT RL (camp ★ ROAS, 2 ngày đã khép đều lỗ, cộng chi > min(${ROAS_CHI}, 1 ngày ngân sách) mà ROI < {ROAS_ROI}%) — BÁO TRƯỚC MỘT NHỊP RỒI MÁY TỰ TẮT:", tat_roas, "(không)")
in_(f"LUẬT RG (camp ★ ROAS {RG_NGAY[0]}–{RG_NGAY[-1]} ngày đã khép mỗi ngày chi < {RG_PHAN:.0%} ngân sách mà cộng lỗ, hoặc {RG_NGAY[0]} ngày không tiêu mà cả chặng lỗ) — BÁO TRƯỚC MỘT NHỊP RỒI MÁY TỰ TẮT:", tat_rg, "(không)")
in_(f"LUẬT RS (camp ★ ROAS hẹn chạy khung 22h VN, tới 07:00 sáng {RS_NGUONG}) — MÁY TẮT LUÔN, mọi khung giờ:", tat_rs, "(không)")
in_(f"LUẬT R15 (camp ★ ROAS lên khung 07h VN, từ 15h VN số hôm nay {R15_NGUONG}) — MÁY TẮT LUÔN:", tat_r15, "(không)")
in_(f"LUẬT C85 (giai đoạn chợ ≤ 85%{'' if C85_TI is None else f' — đang {C85_TI * 100:.0f}%'}: ngày đã khép chi ≥ ${C85_CHI:g} mà âm; ≤ ${C85_THAP:g} và > ${C85_CAO:g} tắt, giữa thì ROI < {C85_NANG:g}%; cả ★ ROAS) — MÁY TẮT LUÔN, mọi khung giờ:", tat_c85, "(giai đoạn không bật)" if C85_TI is None else "(không)")
in_(f"LUẬT CH (chợ nguy hiểm: giá chợ 6 giờ < {CH_GIA * 100:.0f}% mức thường{'' if CH_TI is None else f' — đang {CH_TI * 100:.0f}%'} → tắt HẾT camp đang bật, cả ★ ROAS và camp lãi, không giữ cảm biến; chừa camp anh lệnh trực tiếp 24 giờ) — MÁY TẮT LUÔN, mọi khung giờ:", tat_ch, "(chợ chưa tới ngưỡng nguy hiểm)" if CH_TI is None else "(không)")
in_(f"LUẬT G10 (chỉ còn cho ★ ROAS, camp thường L0 tắt trước — ngân sách > ${G10_NS}, 3 ngày đã khép ROI < {G10_ROI}%) — MÁY HẠ THẲNG VỀ ${G10_DICH}:", g10, "(không)")
in_(f"LUẬT G10 — ĐÃ HẠ VỀ ${G10_DICH}, {G10_THEO} NGÀY SAU VẪN ROI < {G10_ROI}% — BÁO TRƯỚC MỘT NHỊP RỒI MÁY TỰ TẮT:", tat_g10, "(không)")
in_(f"A/B AB08 — ★ ROAS chạm RL / G10 bước 2, nhánh thử GIỮ ở ${G10_DICH} (không tắt):", ab_giu, "(không)")
in_("LUẬT H2 (tăng bậc rồi 2 ngày đã khép lỗ liền) — MÁY HẠ VỀ $1:", h2, "(không)")
in_("LUẬT L0 (Dol: 3 / 7 ngày đã khép chi > $10 mà ROI < 0%) — MÁY TẮT (báo trước một nhịp):", tat_l0, "(không)")
in_("LUẬT H3 (Dol: 3 / 7 ngày đã khép chi > $10, ROI 0–20%) — KHOÁ TĂNG + MÁY HẠ VỀ $3:", h3, "(không)")
in_(f"ĐUÔI NGÀY KẾ (L3 / G10 tới ngưỡng — chờ đoạn đuôi ngày đang chạy: chi ≥ {DUOI_PHAN:.0%} ngân sách hoặc {DUOI_GIO}:00 VN; đuôi đạt ngưỡng thì giữ):", cho_duoi, "(không)")
in_(f"LUẬT T8 ({T8_CUA} giờ chạy đầu chi ≥ ${T8_CHI:g}, 0 thu hoặc ROI < {T8_ROI}%) — BÁO TRƯỚC MỘT NHỊP RỒI MÁY TẮT, MỌI KHUNG GIỜ:", tat_t8, "(không)")
in_(f"LUẬT CX (chợ âm: camp kém chợ ≥ {CX_LECH} điểm, chi ≥ ${CX_CHI:g}, 3 ngày khép < {CX_ROI3}%) — BÁO TRƯỚC MỘT NHỊP RỒI MÁY TẮT, MỌI KHUNG GIỜ" + (f" · chợ {CX_CHO['roi']:+d}%" if CX_CHO else " · dây chưa đứt") + ":", tat_cx, "(không)")
in_("AD BỊ META TỪ CHỐI — thay creative sạch:", tu_choi)
in_("LÃI ĐẦU PHIÊN — TĂNG LUÔN $2/$3 (ROI hôm nay > 50%, chi ≥ $0,5):", dau_phien, "(chưa có)")
in_("THANG NHÂN BẢN BỘ 2 — MỞ BẢN MỚI Ở BẬC KẾ (không đổi ngân sách camp đang chạy):", thang_nb, "(chưa có)")
in_("BẢN THANG LỖ (chi ≥ 1 ngày ngân sách, ROI ≤ −30%) — MÁY TẮT (báo trước một nhịp):", thang_tat, "(không)")
in_("T30 — CAMP $20, 5 NGÀY ĐÃ KHÉP CHI TB ≥ $12 + ROI ≥ 50% → LÊN $30 (MÁY TỰ TĂNG — nới 29/10/2026):", tang30, "(chưa có)")
if RLU_BAT:
    in_(f"RLU — ★ ROAS TĂNG BẬC KIỂU LỰU {' → '.join(f'${b}' for b in RK_BAC)} (camp từ ngày thứ {RLU_TUOI + 1}, hôm qua ROI ≥ {RLU_ROI:g}% + chi ≥ {RLU_SP:g}% ngân sách, mỗi ngày một bậc — MÁY TỰ TĂNG; RK dự phòng):", tang_roas, "(chưa có)")
    in_(f"HLU / HK — ★ ROAS LÙI MỘT BẬC (hôm qua chi ≥ {HLU_SP:g}% ngân sách + ROI < {HLU_ROI:g}%, hôm nay chưa gỡ lại — MÁY TỰ HẠ khung giảm):", ha_rk, "(không)")
elif RK_BAT:
    in_(f"RK — ★ ROAS TĂNG BẬC KIÊN {' → '.join(f'${b}' for b in RK_BAC)} (camp từ ngày thứ {RK_TUOI + 1}, {RK_NGAY} ngày đã khép đều ROI ≥ {RK_ROI:g}% + hôm qua chi ≥ {RK_SP:g}% ngân sách, mỗi ngày một bậc — MÁY TỰ TĂNG):", tang_roas, "(chưa có)")
    in_(f"HK — ★ ROAS LÙI MỘT BẬC (hôm qua chi ≥ {HK_SP:g}% ngân sách + ROI ≤ {HK_ROI:g}%, hôm nay chưa gỡ lại — MÁY TỰ HẠ khung giảm):", ha_rk, "(không)")
else: in_("RN — ★ ROAS NUÔI DẦN: ĐÃ TẮT (anh 01/12/2026, trùng RĐ) — lệnh tăng ★ ROAS bên dưới đều của RĐ:", tang_roas, "(chưa có)") if RN.get("tat") else in_(f"RN — ★ ROAS NUÔI {' → '.join(f'${b}' for b in RN_BAC)} (từ lần đổi ngân sách gần nhất chi ≥ min(${RN_CHI:g}, {RN_NS:g} × ngân sách), ROI > {RN_ROI:g}% — Dol 22/11/2026, MÁY TỰ TĂNG):", tang_roas, "(chưa có)")
in_(f"ĐỦ TIÊU CHÍ LÊN ROAS (lãi 30 ngày ≥ ${ROAS_LAI}, chưa có camp ★) — MÁY TỰ LÊN:", moc30, "(chưa có)")
in_(f"ĐỦ ĐIỀU KIỆN TĂNG (ROI 30 ngày / từ lúc lên ≥ {roi_min:g}% và spending hôm nay > {sp_min:g}%) — CHỜ ANH DUYỆT:", dat, "(chưa có)")
in_("THA HÔM NAY — luật tắt (T2 / L3 / L4 / L0 / OFF / TV) chạm nhưng hôm nay ROI > 50%, không tắt hôm nay:", tha_nay, "(không)")
in_("CẦN XEM GIẢM / TẮT (ROI tụt — phim down trend hoặc creative bão hoà, CPC/CPA tăng) — CHỜ ANH QUYẾT:", giam)
in_("GẦN ĐẠT (theo dõi tiếp):", theo)
